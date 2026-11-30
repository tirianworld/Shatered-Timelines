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
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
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
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
