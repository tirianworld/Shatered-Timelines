import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const IMAGE_MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

const fastDevImageAccelerator = (): Plugin => {
  const rootDir = __dirname;
  const publicDir = path.resolve(rootDir, 'public');
  const distDir = path.resolve(rootDir, 'dist');

  const resolveFastFile = (decodedPath: string): { filePath: string; mime: string } | null => {
    const rel = decodedPath.replace(/^\/+/, '');
    if (!rel || rel.includes('..')) return null;

    const ext = path.extname(rel).toLowerCase();
    if (!IMAGE_MIME[ext]) return null;

    const isSrcAsset = rel.startsWith('src/assets/');
    const sourcePath = isSrcAsset ? path.resolve(rootDir, rel) : path.resolve(publicDir, rel);
    const sourceStat = fs.existsSync(sourcePath) ? fs.statSync(sourcePath) : null;

    // 1. Prefer already-optimized WebP/resized image in dist/ when present and up-to-date
    const distExact = path.resolve(distDir, rel);
    const distWebp =
      ext === '.png' || ext === '.jpg' || ext === '.jpeg'
        ? path.resolve(distDir, rel.slice(0, -ext.length) + '.webp')
        : null;

    const tryDist = (candidate: string | null) => {
      if (!candidate || !fs.existsSync(candidate)) return null;
      const dStat = fs.statSync(candidate);
      if (!dStat.isFile()) return null;
      if (sourceStat && sourceStat.mtimeMs > dStat.mtimeMs + 1000) return null;
      const cExt = path.extname(candidate).toLowerCase();
      return { filePath: candidate, mime: IMAGE_MIME[cExt] || 'application/octet-stream' };
    };

    const optHit = tryDist(distWebp) || tryDist(distExact);
    if (optHit) return optHit;

    // 2. Exact source file in public/ or src/assets/
    if (sourceStat && sourceStat.isFile()) {
      return { filePath: sourcePath, mime: IMAGE_MIME[ext] };
    }

    // 3. Extension / lowercase fallback in source dir
    const parsed = path.parse(sourcePath);
    const fallbacks = [
      path.join(parsed.dir, parsed.name + '.webp'),
      path.join(parsed.dir, parsed.name + '.png'),
      path.join(parsed.dir, parsed.base.toLowerCase()),
      path.join(parsed.dir, parsed.name.toLowerCase() + '.webp'),
    ];
    for (const fb of fallbacks) {
      if (fs.existsSync(fb) && fs.statSync(fb).isFile()) {
        const fbExt = path.extname(fb).toLowerCase();
        return { filePath: fb, mime: IMAGE_MIME[fbExt] || 'application/octet-stream' };
      }
    }

    return null;
  };

  return {
    name: 'fast-dev-image-accelerator',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' || !req.url) return next();
        // Never intercept Vite ES module asset queries (?import, ?url, ?raw, ?inline) or script requests
        if (
          req.url.includes('?import') ||
          req.url.includes('&import') ||
          req.url.includes('?url') ||
          req.url.includes('?raw') ||
          req.url.includes('?inline') ||
          req.headers['sec-fetch-dest'] === 'script'
        ) {
          return next();
        }
        const qIdx = req.url.indexOf('?');
        const rawPath = qIdx >= 0 ? req.url.slice(0, qIdx) : req.url;

        if (
          !rawPath.startsWith('/assets/') &&
          !rawPath.startsWith('/src/assets/') &&
          !rawPath.startsWith('/items/')
        ) {
          return next();
        }

        let decodedPath = rawPath;
        try {
          decodedPath = decodeURIComponent(rawPath);
        } catch {
          // keep rawPath
        }

        const hit = resolveFastFile(decodedPath);
        if (!hit) return next();

        try {
          const stat = fs.statSync(hit.filePath);
          const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
          if (req.headers['if-none-match'] === etag) {
            res.statusCode = 304;
            res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
            res.setHeader('ETag', etag);
            res.end();
            return;
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', hit.mime);
          res.setHeader('Content-Length', stat.size);
          res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
          res.setHeader('ETag', etag);
          res.setHeader('Access-Control-Allow-Origin', '*');
          fs.createReadStream(hit.filePath).pipe(res);
        } catch {
          next();
        }
      });
    },
  };
};

export default defineConfig(() => {
  return {
    plugins: [
      fastDevImageAccelerator(),
      react(),
      tailwindcss(),
      // Copies ONLY referenced /src/assets/... files into dist/ so root-relative URLs
      // still resolve in production builds without duplicating ES-imported assets (~280 MB saved).
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcDir = path.resolve(__dirname, 'src');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          if (!fs.existsSync(distDir) || !fs.existsSync(srcAssets)) {
            return;
          }
          const needed = new Set<string>();
          const allCodeChunks: string[] = [];
          const scanFile = (filePath: string) => {
            const text = fs.readFileSync(filePath, 'utf8');
            allCodeChunks.push(text);
            const matches = text.match(/\/src\/assets\/[^\s"'`)\}?]+/g);
            if (!matches) return;
            for (const m of matches) {
              const rel = m.replace(/^\/+/, '');
              if (rel.includes('..') || rel.endsWith('/')) continue;
              needed.add(rel);
              // cookingData.ts can rewrite /src/assets/images/*.png|jpg -> .webp at runtime
              if (rel.startsWith('src/assets/images/') && /\.(png|jpg|jpeg)$/i.test(rel)) {
                needed.add(rel.replace(/\.(png|jpg|jpeg)$/i, '.webp'));
              }
            }
          };
          const walkCode = (dir: string) => {
            for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
              const full = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                if (entry.name === 'assets') continue;
                walkCode(full);
              } else if (/\.(ts|tsx|js|jsx|css|html)$/i.test(entry.name)) {
                scanFile(full);
              }
            }
          };
          walkCode(srcDir);
          const indexHtml = path.resolve(__dirname, 'index.html');
          if (fs.existsSync(indexHtml)) scanFile(indexHtml);
          const serverTs = path.resolve(__dirname, 'server.ts');
          if (fs.existsSync(serverTs)) scanFile(serverTs);

          for (const rel of needed) {
            const from = path.resolve(__dirname, rel);
            if (!fs.existsSync(from) || !fs.statSync(from).isFile()) continue;
            const to = path.resolve(distDir, rel);
            fs.mkdirSync(path.dirname(to), {recursive: true});
            fs.copyFileSync(from, to);
          }

          // Prune unreferenced hashed orphan files in dist/assets/aistudio (~70 MB saved)
          const distAistudio = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAistudio)) {
            const combinedCode = allCodeChunks.join('\n');
            for (const entry of fs.readdirSync(distAistudio, {withFileTypes: true})) {
              if (!entry.isFile()) continue;
              if (!combinedCode.includes(entry.name)) {
                fs.rmSync(path.join(distAistudio, entry.name), {force: true});
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      target: 'es2020',
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react') || id.includes('react-dom')) {
                return 'vendor-react';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              return 'vendor-libs';
            }
          },
        },
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'motion/react',
        '@capacitor/core',
        'canvas-confetti',
        'three',
        'three/examples/jsm/loaders/GLTFLoader.js',
      ],
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      ws: process.env.DISABLE_HMR === 'true' ? false : undefined,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
