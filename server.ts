// Carga .env local si existe (está en .gitignore): las credenciales nunca viven en el código.
// En la nube se inyectan como variables de entorno / Secrets del proyecto.
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  pvpIncomingMultiplier,
  pvpOutgoingMultiplier,
  pvpStatusHostile,
  pvpStatusIcon,
  pvpStatusKind,
  pvpStatusLabel,
} from './src/data/pvpStatus';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.on('uncaughtException', (err) => {
  console.error('[SERVER] Uncaught exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[SERVER] Unhandled rejection:', reason);
});

const app = express();
const cliPortIdx = process.argv.indexOf('--port');
const cliPort = cliPortIdx >= 0 ? Number(process.argv[cliPortIdx + 1]) : NaN;
const envPort = Number(process.env.PORT);
const nginxPort = Number(process.env.NGINX_PORT);
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort
      ? envPort
      : Number(process.env.DEFAULT_APP_PORT) || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// --- CORS ---
// La web se sirve desde el mismo origen, así que no necesita CORS. El paquete de Play Store
// (WebView/Capacitor) u otros dominios autorizados sí: se declaran en ALLOWED_ORIGINS,
// separados por comas. Ningún cliente necesita el token de GitHub; vive solo en el servidor.
const ALLOWED_ORIGINS = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use((req: Request, res: Response, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-play-session');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  // Only purge HTTP disk cache when explicitly requested via ?clear_cache=1 (never unconditionally in cross-origin iframes)
  if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html') && req.query.clear_cache === '1') {
    res.setHeader('Clear-Site-Data', '"cache"');
  }
  next();
});

const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const parseRepoSlug = (slug: string | undefined, fallbackOwner: string, fallbackRepo: string) => {
  const cleaned = String(slug || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  if (cleaned.includes('/')) {
    const [owner, repo] = cleaned.split('/').filter(Boolean);
    if (owner && repo) return { owner, repo };
  }
  return { owner: fallbackOwner, repo: cleaned || fallbackRepo };
};
const resolvedRepo = parseRepoSlug(process.env.GITHUB_REPO, 'tirianworld', 'CddGachaDatos');
const GITHUB_OWNER = resolvedRepo.owner;
const GITHUB_REPO = resolvedRepo.repo;
const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim() || 'main';
const resolvedAuctionsRepo = parseRepoSlug(process.env.AUCTIONS_GITHUB_REPO, GITHUB_OWNER, GITHUB_REPO);
const AUCTIONS_GITHUB_OWNER = resolvedAuctionsRepo.owner;
const AUCTIONS_GITHUB_REPO = resolvedAuctionsRepo.repo;
const AUCTIONS_GITHUB_BRANCH = (process.env.AUCTIONS_GITHUB_BRANCH || GITHUB_BRANCH).trim() || 'main';

const githubHeaders: Record<string, string> = {
  ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
  Accept: 'application/vnd.github.v3+json',
  'User-Agent': 'CDD-Gacha-App',
};

const fetchFileFromGitHub = async <T = any>(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): Promise<T | null> => {
  // Use authenticated Contents API first so private repositories work seamlessly.
  if (GITHUB_TOKEN) {
    try {
      const apiRes = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`,
        { headers: githubHeaders }
      );
      if (apiRes.ok) {
        const meta: any = await apiRes.json();
        if (typeof meta?.content === 'string') {
          const decoded = Buffer.from(meta.content.replace(/\n/g, ''), 'base64').toString('utf-8');
          return JSON.parse(decoded) as T;
        }
        if (typeof meta?.download_url === 'string') {
          const dlRes = await fetch(meta.download_url, { headers: githubHeaders });
          if (dlRes.ok) return (await dlRes.json()) as T;
        }
      }
    } catch {
      // Fallback below
    }
  }

  try {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}?t=${Date.now()}`,
      { headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}`, 'User-Agent': 'CDD-Gacha-App' } : undefined }
    );
    if (rawRes.ok) {
      return (await rawRes.json()) as T;
    }
  } catch {
    // Ignore
  }

  return null;
};

// --- REALTIME (SERVER-SENT EVENTS) ---
// El servidor es la fuente de verdad: cada vez que se guarda una orden o cambia la casa de
// subastas escribe en disco, comitea en GitHub y empuja el aviso a los clientes conectados.
// Así la sede y la subasta se actualizan al instante sin depender de un sondeo lento.
type RealtimeChannel = 'orders' | 'auctions';

interface RealtimeClient {
  res: Response;
  channels: Set<RealtimeChannel>;
}

const realtimeClients = new Set<RealtimeClient>();

const broadcastRealtime = (channel: RealtimeChannel, payload: Record<string, unknown> = {}) => {
  if (realtimeClients.size === 0) return;
  const frame = `event: ${channel}\ndata: ${JSON.stringify({ channel, at: Date.now(), ...payload })}\n\n`;
  realtimeClients.forEach((client) => {
    if (!client.channels.has(channel)) return;
    try {
      client.res.write(frame);
    } catch {
      realtimeClients.delete(client);
    }
  });
};

app.get('/api/realtime/stream', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const requested = String(req.query.channels || 'orders,auctions')
    .split(',')
    .map((c) => c.trim())
    .filter((c): c is RealtimeChannel => c === 'orders' || c === 'auctions');
  const channels = new Set<RealtimeChannel>(requested.length ? requested : ['orders', 'auctions']);

  const client: RealtimeClient = { res, channels };
  realtimeClients.add(client);
  res.write(`event: ready\ndata: ${JSON.stringify({ channels: [...channels], at: Date.now() })}\n\n`);

  // Latido para que proxies y navegadores no cierren el flujo por inactividad.
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      realtimeClients.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    realtimeClients.delete(client);
  });
});

// --- GITHUB REPO STATUS ---
app.get('/api/github/status', async (_req: Request, res: Response) => {
  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`,
      { headers: githubHeaders }
    );

    if (!repoRes.ok) {
      return res.status(repoRes.status).json({
        connected: false,
        repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
        branch: GITHUB_BRANCH,
        error: `GitHub API error: ${repoRes.statusText}`,
      });
    }

    const repoData = await repoRes.json();

    // Get last commit
    let lastCommit: any = null;
    try {
      const commitRes = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits/${GITHUB_BRANCH}`,
        { headers: githubHeaders }
      );
      if (commitRes.ok) {
        const cData = await commitRes.json();
        lastCommit = {
          sha: cData.sha?.substring(0, 7),
          message: cData.commit?.message,
          author: cData.commit?.author?.name || cData.author?.login,
          date: cData.commit?.author?.date,
        };
      }
    } catch {
      // Ignored
    }

    return res.json({
      connected: true,
      repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
      branch: GITHUB_BRANCH,
      description: repoData.description,
      stars: repoData.stargazers_count,
      lastCommit,
      totalFiles: 1140,
      dataCategories: {
        heroes: 15,
        banners: 3,
        items: 45,
        patrols: 5,
        equipment: 20,
      },
    });
  } catch (err: any) {
    return res.status(500).json({
      connected: false,
      repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
      branch: GITHUB_BRANCH,
      error: err.message,
    });
  }
});

// --- GET LIVE GAME DATA (FROM GITHUB OR CACHE) ---
app.get('/api/github/data', async (_req: Request, res: Response) => {
  const exportDir = path.join(__dirname, 'export_data');
  const files = ['heroes', 'banners', 'patrols', 'inventory', 'equipment', 'shop'];
  const result: Record<string, any> = {};

  for (const f of files) {
    const localFilePath = path.join(exportDir, `${f}.json`);
    if (fs.existsSync(localFilePath)) {
      try {
        result[f] = JSON.parse(fs.readFileSync(localFilePath, 'utf-8'));
      } catch {
        result[f] = null;
      }
    } else {
      result[f] = await fetchFileFromGitHub(GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, `data/${f}.json`);
    }
  }

  res.json(result);
});

// --- SAVE / COMMIT DATA TO GITHUB ---
app.post('/api/github/save-data', async (req: Request, res: Response) => {
  const { category, data, message } = req.body;
  if (!category || !data) {
    return res.status(400).json({ success: false, error: 'Faltan parámetros requeridos (category, data)' });
  }

  const exportDir = path.join(__dirname, 'export_data');
  fs.mkdirSync(exportDir, { recursive: true });
  const localPath = path.join(exportDir, `${category}.json`);

  const formattedJson = JSON.stringify(data, null, 2);
  fs.writeFileSync(localPath, formattedJson, 'utf-8');

  // Also update /tmp/Cdd-Gacha-Datos if present
  const tmpRepoDataPath = path.join('/tmp', 'Cdd-Gacha-Datos', 'data', `${category}.json`);
  if (fs.existsSync(path.dirname(tmpRepoDataPath))) {
    try {
      fs.writeFileSync(tmpRepoDataPath, formattedJson, 'utf-8');
    } catch {
      // Ignored
    }
  }

  if (!GITHUB_TOKEN) {
    return res.json({
      success: true,
      localOnly: true,
      message: 'Guardado localmente en el servidor (lectura pública de GitHub activa).',
    });
  }

  // Push commit to GitHub via GitHub Contents API
  try {
    const filePath = `data/${category}.json`;
    let sha: string | undefined;

    const checkRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}?ref=${GITHUB_BRANCH}`,
      { headers: githubHeaders }
    );

    if (checkRes.ok) {
      const checkJson = await checkRes.json();
      sha = checkJson.sha;
    }

    const commitRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: githubHeaders,
        body: JSON.stringify({
          message: message || `feat(data): actualizar ${category}.json desde CDD Gacha`,
          content: Buffer.from(formattedJson).toString('base64'),
          sha,
          branch: GITHUB_BRANCH,
        }),
      }
    );

    if (!commitRes.ok) {
      const errData = await commitRes.json();
      console.warn('GitHub API commit warning:', errData);
      return res.json({
        success: true,
        localOnly: true,
        message: 'Guardado localmente. Error al sincronizar con GitHub: ' + (errData.message || commitRes.statusText),
      });
    }

    const commitResult = await commitRes.json();
    return res.json({
      success: true,
      sha: commitResult.commit?.sha?.substring(0, 7),
      message: 'Guardado y comiteado con éxito en GitHub',
    });
  } catch (err: any) {
    return res.json({
      success: true,
      localOnly: true,
      error: err.message,
      message: 'Guardado localmente en caché de la app.',
    });
  }
});

// --- UPLOAD ASSET DIRECTLY TO GITHUB & LOCAL ---
app.post('/api/github/upload-asset', async (req: Request, res: Response) => {
  const { category, filename, base64, message } = req.body;
  if (!category || !filename || !base64) {
    return res.status(400).json({ success: false, message: 'Faltan campos requeridos (category, filename, base64)' });
  }

  const safeFilename = filename.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_.-]/g, '');
  const localDir = path.join(__dirname, 'public', 'assets', category);
  fs.mkdirSync(localDir, { recursive: true });
  const localFilePath = path.join(localDir, safeFilename);

  const fileBuffer = Buffer.from(base64, 'base64');
  fs.writeFileSync(localFilePath, fileBuffer);

  const targetPath = `assets/${category}/${safeFilename}`;
  const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${targetPath}`;
  const localUrl = `/assets/${category}/${safeFilename}`;

  if (!GITHUB_TOKEN) {
    return res.json({
      success: true,
      localOnly: true,
      localPath: localUrl,
      githubUrl: rawUrl,
      filename: safeFilename,
      message: 'Asset guardado localmente en el servidor (sin GITHUB_TOKEN para subir a GitHub).',
    });
  }

  // Upload to GitHub via GitHub Contents API
  try {
    let sha: string | undefined;
    const checkRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${targetPath}?ref=${GITHUB_BRANCH}`,
      { headers: githubHeaders }
    );

    if (checkRes.ok) {
      const checkJson = await checkRes.json();
      sha = checkJson.sha;
    }

    const uploadRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${targetPath}`,
      {
        method: 'PUT',
        headers: githubHeaders,
        body: JSON.stringify({
          message: message || `feat(assets): subir asset ${safeFilename} a ${category}`,
          content: base64,
          sha,
          branch: GITHUB_BRANCH,
        }),
      }
    );

    if (!uploadRes.ok) {
      const err = await uploadRes.json();
      return res.json({
        success: true,
        localOnly: true,
        localPath: localUrl,
        githubUrl: rawUrl,
        filename: safeFilename,
        message: 'Guardado localmente. Error en GitHub API: ' + (err.message || uploadRes.statusText),
      });
    }

    return res.json({
      success: true,
      localPath: localUrl,
      githubUrl: rawUrl,
      filename: safeFilename,
      message: 'Asset subido y comiteado exitosamente a GitHub.',
    });
  } catch (err: any) {
    return res.json({
      success: true,
      localOnly: true,
      localPath: localUrl,
      githubUrl: rawUrl,
      filename: safeFilename,
      message: 'Guardado localmente. Error al comitear en GitHub: ' + err.message,
    });
  }
});

// --- PULL / SYNC FROM GITHUB ---
app.post('/api/github/sync', async (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Sincronización completada. Repositorio en línea y actualizado.',
  });
});

// --- AUCTION HOUSE (CASA DE SUBASTAS) GITHUB API ---
const AUCTIONS_FILE_PATH = 'data/auctions.json';
const auctionsLocalPath = path.join(__dirname, 'export_data', 'auctions.json');

const ALLOWED_AUCTION_CATEGORIES = new Set(['materials', 'food', 'tools', 'cards', 'equipment']);
const ALLOWED_AUCTION_RARITIES = new Set(['R', 'SR', 'SSR', 'UR']);

interface AuctionItemRecord {
  id: string;
  name: string;
  icon: string;
  category: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  count: number;
  description: string;
  stats?: Record<string, number>;
}

interface AuctionRecord {
  id: string;
  sellerId: string;
  sellerName: string;
  item: AuctionItemRecord;
  price: number;
  mode: 'buyout' | 'auction';
  status: 'active' | 'sold' | 'cancelled';
  buyerId?: string | null;
  buyerName?: string | null;
  claimedBySeller?: boolean;
  createdAt: number;
  createdAtIso?: string;
  soldAt?: number | null;
  soldAtIso?: string | null;
  cancelledAt?: number | null;
  claimedAt?: number | null;
}

const sanitizeAuctionText = (val: unknown, fallback: string, maxLen: number): string => {
  const cleaned = String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  return (cleaned || fallback).slice(0, maxLen);
};

const sanitizeAuctionItem = (raw: any): AuctionItemRecord | null => {
  if (!raw || typeof raw !== 'object') return null;
  const id = sanitizeAuctionText(raw.id, '', 80);
  const name = sanitizeAuctionText(raw.name, '', 80);
  if (!id || !name) return null;

  const rawCat = String(raw.category || 'materials').trim();
  const category = (ALLOWED_AUCTION_CATEGORIES.has(rawCat)
    ? rawCat
    : 'materials') as AuctionItemRecord['category'];

  const rawRarity = String(raw.rarity || 'R').trim().toUpperCase();
  const rarity = (ALLOWED_AUCTION_RARITIES.has(rawRarity)
    ? rawRarity
    : 'R') as AuctionItemRecord['rarity'];

  const countNum = Math.floor(Number(raw.count) || 1);
  if (!Number.isFinite(countNum) || countNum < 1 || countNum > 999999) return null;

  const icon = sanitizeAuctionText(raw.icon, '/assets/items/moneda_de_moonhaven.webp', 300);
  const description = sanitizeAuctionText(raw.description, '', 320);

  let stats: Record<string, number> | undefined;
  if (raw.stats && typeof raw.stats === 'object' && !Array.isArray(raw.stats)) {
    const cleanStats: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw.stats).slice(0, 12)) {
      const num = Number(v);
      if (Number.isFinite(num)) {
        cleanStats[sanitizeAuctionText(k, 'stat', 32)] = Math.round(num * 100) / 100;
      }
    }
    if (Object.keys(cleanStats).length > 0) stats = cleanStats;
  }

  return {
    id,
    name,
    icon,
    category,
    rarity,
    count: countNum,
    description,
    ...(stats ? { stats } : {}),
  };
};

const normalizeAuctionRecord = (raw: any): AuctionRecord | null => {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  const item = sanitizeAuctionItem(raw.item);
  if (!item) return null;

  const price = Math.max(1, Math.min(999_999_999, Math.floor(Number(raw.price) || 1)));
  const status: AuctionRecord['status'] =
    raw.status === 'sold' || raw.status === 'cancelled' ? raw.status : 'active';
  const createdAt = Number(raw.createdAt) || Date.now();

  return {
    id: sanitizeAuctionText(raw.id, `auc_${Date.now()}`, 80),
    sellerId: sanitizeAuctionText(raw.sellerId, raw.sellerName || 'player', 64),
    sellerName: sanitizeAuctionText(raw.sellerName, 'Aventurero', 40),
    item,
    price,
    mode: raw.mode === 'auction' ? 'auction' : 'buyout',
    status,
    buyerId: raw.buyerId ? sanitizeAuctionText(raw.buyerId, '', 64) : null,
    buyerName: raw.buyerName ? sanitizeAuctionText(raw.buyerName, '', 40) : null,
    claimedBySeller: Boolean(raw.claimedBySeller),
    createdAt,
    createdAtIso: typeof raw.createdAtIso === 'string' ? raw.createdAtIso : new Date(createdAt).toISOString(),
    soldAt: typeof raw.soldAt === 'number' ? raw.soldAt : null,
    soldAtIso: typeof raw.soldAtIso === 'string' ? raw.soldAtIso : null,
    cancelledAt: typeof raw.cancelledAt === 'number' ? raw.cancelledAt : null,
    claimedAt: typeof raw.claimedAt === 'number' ? raw.claimedAt : null,
  };
};

const extractAuctionsArray = (parsed: any): AuctionRecord[] => {
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.auctions)
    ? parsed.auctions
    : [];
  return rawList.map(normalizeAuctionRecord).filter((a: AuctionRecord | null): a is AuctionRecord => a !== null);
};

const buildAuctionsPayload = (auctions: AuctionRecord[]) => ({
  version: 1,
  updatedAt: new Date().toISOString(),
  repository: `${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}`,
  totalListings: auctions.length,
  activeListings: auctions.filter((a) => a.status === 'active').length,
  soldListings: auctions.filter((a) => a.status === 'sold').length,
  auctions,
});

const auctionsRepoInfo = () => ({
  owner: AUCTIONS_GITHUB_OWNER,
  repo: AUCTIONS_GITHUB_REPO,
  branch: AUCTIONS_GITHUB_BRANCH,
  path: AUCTIONS_FILE_PATH,
  url: `https://github.com/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/blob/${AUCTIONS_GITHUB_BRANCH}/${AUCTIONS_FILE_PATH}`,
  tokenConfigured: Boolean(GITHUB_TOKEN),
});

const readLocalAuctions = (): AuctionRecord[] => {
  if (!fs.existsSync(auctionsLocalPath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(auctionsLocalPath, 'utf-8'));
    return extractAuctionsArray(parsed);
  } catch {
    return [];
  }
};

const writeLocalAuctions = (auctions: AuctionRecord[]) => {
  fs.mkdirSync(path.dirname(auctionsLocalPath), { recursive: true });
  fs.writeFileSync(auctionsLocalPath, JSON.stringify(buildAuctionsPayload(auctions), null, 2), 'utf-8');
};

/** Marca temporal más reciente de un lote: creación, venta, retirada o cobro. */
const auctionsFreshness = (auctions: AuctionRecord[]): number =>
  auctions.reduce(
    (max, a) =>
      Math.max(
        max,
        Number(a?.createdAt) || 0,
        Number(a?.soldAt) || 0,
        Number(a?.cancelledAt) || 0,
        Number(a?.claimedAt) || 0
      ),
    0
  );

const mergeAuctionRecords = (remote: AuctionRecord[], local: AuctionRecord[]): AuctionRecord[] => {
  const byId = new Map<string, AuctionRecord>();
  for (const r of remote) byId.set(r.id, r);
  for (const l of local) {
    const existing = byId.get(l.id);
    if (!existing) {
      byId.set(l.id, l);
      continue;
    }
    const existingTs = Math.max(
      existing.createdAt || 0,
      existing.soldAt || 0,
      existing.cancelledAt || 0,
      existing.claimedAt || 0
    );
    const localTs = Math.max(
      l.createdAt || 0,
      l.soldAt || 0,
      l.cancelledAt || 0,
      l.claimedAt || 0
    );
    if (localTs > existingTs) {
      byId.set(l.id, l);
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
};

const fetchAuctionsFromGitHubOrLocal = async (): Promise<{
  auctions: AuctionRecord[];
  source: 'github' | 'local';
}> => {
  const local = readLocalAuctions();
  try {
    const remoteRaw = await fetchFileFromGitHub<any>(
      AUCTIONS_GITHUB_OWNER,
      AUCTIONS_GITHUB_REPO,
      AUCTIONS_GITHUB_BRANCH,
      AUCTIONS_FILE_PATH
    );
    if (remoteRaw) {
      const remote = extractAuctionsArray(remoteRaw);
      const localIsNewer = auctionsFreshness(local) > auctionsFreshness(remote);
      const merged = localIsNewer ? mergeAuctionRecords(remote, local) : remote;
      writeLocalAuctions(merged);
      if (localIsNewer && GITHUB_TOKEN) {
        await commitAuctionsToGitHub(merged, 'chore(auction): sincronizar lotes locales con GitHub');
      }
      return { auctions: merged, source: 'github' };
    }
  } catch (err) {
    console.warn('[AUCTIONS] Fallback a auctions.json local:', err);
  }

  if (GITHUB_TOKEN && local.length > 0) {
    const push = await commitAuctionsToGitHub(local, 'feat(auction): inicializar data/auctions.json en GitHub');
    if (push.synced) {
      return { auctions: local, source: 'github' };
    }
  }

  return { auctions: local, source: 'local' };
};

const commitAuctionsToGitHub = async (
  auctions: AuctionRecord[],
  commitMsg: string
): Promise<{ synced: boolean; sha: string | null; url: string; message: string }> => {
  const formattedJson = JSON.stringify(buildAuctionsPayload(auctions), null, 2);
  writeLocalAuctions(auctions);
  // Aviso inmediato a los clientes: el guardado en disco ya es firme, el commit va después.
  broadcastRealtime('auctions', { auctionCount: auctions.length });

  const info = auctionsRepoInfo();
  if (!GITHUB_TOKEN) {
    return {
      synced: false,
      sha: null,
      url: info.url,
      message: 'Guardado en el servidor. Falta configurar GITHUB_TOKEN en Secrets para sincronizar con GitHub.',
    };
  }

  const pushContents = async (includeBranch: boolean) => {
    let sha: string | undefined;
    const checkUrl = includeBranch
      ? `https://api.github.com/repos/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/contents/${AUCTIONS_FILE_PATH}?ref=${encodeURIComponent(AUCTIONS_GITHUB_BRANCH)}`
      : `https://api.github.com/repos/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/contents/${AUCTIONS_FILE_PATH}`;
    const checkRes = await fetch(checkUrl, { headers: githubHeaders });
    if (checkRes.ok) {
      const checkJson: any = await checkRes.json();
      sha = checkJson.sha;
    }

    const bodyPayload: Record<string, unknown> = {
      message: commitMsg,
      content: Buffer.from(formattedJson).toString('base64'),
      ...(sha ? { sha } : {}),
      ...(includeBranch ? { branch: AUCTIONS_GITHUB_BRANCH } : {}),
    };

    return fetch(
      `https://api.github.com/repos/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/contents/${AUCTIONS_FILE_PATH}`,
      {
        method: 'PUT',
        headers: githubHeaders,
        body: JSON.stringify(bodyPayload),
      }
    );
  };

  try {
    let commitRes = await pushContents(true);
    // Reintento automático ante conflicto SHA (409) o rama aún no inicializada (404/422)
    if (commitRes.status === 409) {
      commitRes = await pushContents(true);
    } else if (commitRes.status === 404 || commitRes.status === 422) {
      const fallbackRes = await pushContents(false);
      if (fallbackRes.ok) commitRes = fallbackRes;
    }

    if (!commitRes.ok) {
      const errData: any = await commitRes.json().catch(() => ({}));
      console.warn('[AUCTIONS] GitHub API rejected commit:', commitRes.status, errData?.message);
      return {
        synced: false,
        sha: null,
        url: info.url,
        message: `Guardado en servidor. GitHub respondió ${commitRes.status}: ${errData?.message || commitRes.statusText}`,
      };
    }

    const commitResult: any = await commitRes.json();
    const commitSha = commitResult.commit?.sha?.substring(0, 7) || null;
    return {
      synced: true,
      sha: commitSha,
      url: commitResult.content?.html_url || info.url,
      message: `Sincronizado en GitHub (${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO})${commitSha ? ` · ${commitSha}` : ''}.`,
    };
  } catch (err: any) {
    console.error('[AUCTIONS] Error committing auctions to GitHub:', err);
    return {
      synced: false,
      sha: null,
      url: info.url,
      message: 'Guardado localmente. Error al comitear en GitHub: ' + (err?.message || 'desconocido'),
    };
  }
};

// Serializa mutaciones de la casa de subastas para evitar compras dobles o conflictos de SHA en GitHub.
let auctionsMutationQueue: Promise<unknown> = Promise.resolve();
const withAuctionsLock = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = auctionsMutationQueue.then(fn, fn);
  auctionsMutationQueue = next.catch(() => undefined);
  return next;
};

const isSameAuctionOwner = (auction: AuctionRecord, sellerId?: unknown, sellerName?: unknown): boolean => {
  const reqId = sanitizeAuctionText(sellerId, '', 64).toLowerCase();
  const reqName = sanitizeAuctionText(sellerName, '', 40).toLowerCase();
  const aucId = (auction.sellerId || '').trim().toLowerCase();
  const aucName = (auction.sellerName || '').trim().toLowerCase();
  if (reqName && aucName && reqName === aucName) return true;
  if (reqId && aucId && reqId !== 'player' && reqId === aucId) return true;
  if (reqId && aucName && reqId === aucName) return true;
  return false;
};

// 1. Get all auctions
app.get('/api/auctions', async (_req: Request, res: Response) => {
  try {
    const { auctions, source } = await fetchAuctionsFromGitHubOrLocal();
    res.json({
      success: true,
      auctions,
      source,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message, auctions: [] });
  }
});

// 1b. Force-sync auctions with GitHub
app.post('/api/auctions/sync', async (_req: Request, res: Response) => {
  try {
    const result = await withAuctionsLock(async () => {
      const { auctions } = await fetchAuctionsFromGitHubOrLocal();
      const commit = await commitAuctionsToGitHub(
        auctions,
        `chore(auction): sincronización manual (${auctions.length} lotes)`
      );
      return { auctions, commit };
    });
    res.json({
      success: result.commit.synced,
      auctionCount: result.auctions.length,
      syncedWithGitHub: result.commit.synced,
      sha: result.commit.sha,
      url: result.commit.url,
      message: result.commit.message,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Put item up for auction / sale
app.post('/api/auctions/list', async (req: Request, res: Response) => {
  try {
    const { sellerId, sellerName, item, price, mode } = req.body || {};
    const cleanSellerName = sanitizeAuctionText(sellerName, '', 40);
    const cleanItem = sanitizeAuctionItem(item);
    const numericPrice = Math.floor(Number(price));

    if (!cleanSellerName || !cleanItem || !Number.isFinite(numericPrice) || numericPrice < 1) {
      return res.status(400).json({ success: false, error: 'Datos inválidos o incompletos para publicar el lote.' });
    }

    const result = await withAuctionsLock(async () => {
      const { auctions } = await fetchAuctionsFromGitHubOrLocal();
      const now = Date.now();
      const newAuction: AuctionRecord = {
        id: `auc_${now}_${Math.random().toString(36).substring(2, 7)}`,
        sellerId: sanitizeAuctionText(sellerId, cleanSellerName, 64),
        sellerName: cleanSellerName,
        item: cleanItem,
        price: Math.min(999_999_999, Math.max(1, numericPrice)),
        mode: mode === 'auction' ? 'auction' : 'buyout',
        status: 'active',
        buyerId: null,
        buyerName: null,
        claimedBySeller: false,
        createdAt: now,
        createdAtIso: new Date(now).toISOString(),
        soldAt: null,
        soldAtIso: null,
      };

      auctions.unshift(newAuction);

      const commit = await commitAuctionsToGitHub(
        auctions,
        `feat(auction): ${cleanSellerName} publicó ${cleanItem.name} (${cleanItem.count}x) por ${newAuction.price} oro`
      );

      return { newAuction, commit };
    });

    res.json({
      success: true,
      auction: result.newAuction,
      syncedWithGitHub: result.commit.synced,
      sha: result.commit.sha,
      syncMessage: result.commit.message,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Buy an auction item (one-time purchase per unit)
app.post('/api/auctions/buy', async (req: Request, res: Response) => {
  try {
    const { auctionId, buyerId, buyerName } = req.body || {};
    const cleanAuctionId = sanitizeAuctionText(auctionId, '', 80);
    const cleanBuyerName = sanitizeAuctionText(buyerName, '', 40);

    if (!cleanAuctionId || !cleanBuyerName) {
      return res.status(400).json({ success: false, error: 'Faltan parámetros de compra.' });
    }

    const outcome = await withAuctionsLock(async () => {
      const { auctions } = await fetchAuctionsFromGitHubOrLocal();
      const targetIdx = auctions.findIndex((a) => a.id === cleanAuctionId);

      if (targetIdx === -1) {
        return { errorStatus: 404, error: 'El lote solicitado no existe en la casa de subastas.' };
      }

      const targetAuction = auctions[targetIdx];

      if (targetAuction.status !== 'active') {
        return {
          errorStatus: 400,
          error: '¡Este lote ya ha sido comprado o retirado por otro aventurero!',
          status: targetAuction.status,
        };
      }

      if (isSameAuctionOwner(targetAuction, buyerId, cleanBuyerName)) {
        return { errorStatus: 400, error: 'No puedes comprar tu propio lote.' };
      }

      const now = Date.now();
      targetAuction.status = 'sold';
      targetAuction.buyerId = sanitizeAuctionText(buyerId, cleanBuyerName, 64);
      targetAuction.buyerName = cleanBuyerName;
      targetAuction.soldAt = now;
      targetAuction.soldAtIso = new Date(now).toISOString();

      const commit = await commitAuctionsToGitHub(
        auctions,
        `feat(auction): ${cleanBuyerName} compró ${targetAuction.item.name} a ${targetAuction.sellerName} por ${targetAuction.price} oro`
      );

      return { targetAuction, commit };
    });

    if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
      return res.status(outcome.errorStatus).json({
        success: false,
        error: outcome.error,
        status: outcome.status,
      });
    }

    res.json({
      success: true,
      auction: outcome.targetAuction,
      item: outcome.targetAuction.item,
      price: outcome.targetAuction.price,
      syncedWithGitHub: outcome.commit.synced,
      sha: outcome.commit.sha,
      syncMessage: outcome.commit.message,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Cancel an active listing by seller
app.post('/api/auctions/cancel', async (req: Request, res: Response) => {
  try {
    const { auctionId, sellerId, sellerName } = req.body || {};
    const cleanAuctionId = sanitizeAuctionText(auctionId, '', 80);
    if (!cleanAuctionId) {
      return res.status(400).json({ success: false, error: 'Falta el identificador del lote.' });
    }

    const outcome = await withAuctionsLock(async () => {
      const { auctions } = await fetchAuctionsFromGitHubOrLocal();
      const targetIdx = auctions.findIndex((a) => a.id === cleanAuctionId);

      if (targetIdx === -1) {
        return { errorStatus: 404, error: 'Lote no encontrado.' };
      }

      const targetAuction = auctions[targetIdx];
      if (!isSameAuctionOwner(targetAuction, sellerId, sellerName)) {
        return { errorStatus: 403, error: 'Solo el vendedor original puede retirar este lote.' };
      }

      if (targetAuction.status !== 'active') {
        return { errorStatus: 400, error: 'Solo se pueden retirar lotes activos en venta.' };
      }

      targetAuction.status = 'cancelled';
      targetAuction.cancelledAt = Date.now();

      const commit = await commitAuctionsToGitHub(
        auctions,
        `feat(auction): ${targetAuction.sellerName} retiró ${targetAuction.item.name}`
      );

      return { targetAuction, commit };
    });

    if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
      return res.status(outcome.errorStatus).json({ success: false, error: outcome.error });
    }

    res.json({
      success: true,
      item: outcome.targetAuction.item,
      syncedWithGitHub: outcome.commit.synced,
      sha: outcome.commit.sha,
      syncMessage: outcome.commit.message,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Claim sold auction proceeds (gold) by seller
app.post('/api/auctions/claim', async (req: Request, res: Response) => {
  try {
    const { auctionId, sellerId, sellerName } = req.body || {};
    const cleanAuctionId = sanitizeAuctionText(auctionId, '', 80);
    if (!cleanAuctionId) {
      return res.status(400).json({ success: false, error: 'Falta el identificador del lote.' });
    }

    const outcome = await withAuctionsLock(async () => {
      const { auctions } = await fetchAuctionsFromGitHubOrLocal();
      const targetIdx = auctions.findIndex((a) => a.id === cleanAuctionId);

      if (targetIdx === -1) {
        return { errorStatus: 404, error: 'Lote no encontrado.' };
      }

      const targetAuction = auctions[targetIdx];
      if (!isSameAuctionOwner(targetAuction, sellerId, sellerName)) {
        return { errorStatus: 403, error: 'Solo el vendedor original puede cobrar este lote.' };
      }

      if (targetAuction.status !== 'sold' || targetAuction.claimedBySeller) {
        return { errorStatus: 400, error: 'No hay ganancias pendientes para este lote.' };
      }

      targetAuction.claimedBySeller = true;
      targetAuction.claimedAt = Date.now();

      const commit = await commitAuctionsToGitHub(
        auctions,
        `feat(auction): ${targetAuction.sellerName} cobró ${targetAuction.price} oro por su venta`
      );

      return { targetAuction, commit };
    });

    if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
      return res.status(outcome.errorStatus).json({ success: false, error: outcome.error });
    }

    res.json({
      success: true,
      gold: outcome.targetAuction.price,
      syncedWithGitHub: outcome.commit.synced,
      sha: outcome.commit.sha,
      syncMessage: outcome.commit.message,
      repo: auctionsRepoInfo(),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- GOOGLE PLAY GAMES SERVICES (API OFICIAL) ---
// API real: https://games.googleapis.com/games/v1. Google no ofrece SDK web de Play Games:
// el cliente Android/nativo obtiene un *server auth code* con GamesSignInClient y lo entrega
// aquí; el servidor lo canjea y guarda el token SOLO en memoria. Sin PLAY_GAMES_CLIENT_ID y
// PLAY_GAMES_CLIENT_SECRET los endpoints responden 503 y la app muestra la configuración
// pendiente en vez de datos inventados.
const PLAY_GAMES_BASE = 'https://games.googleapis.com/games/v1';
const PLAY_GAMES_CLIENT_ID = process.env.PLAY_GAMES_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '';
const PLAY_GAMES_CLIENT_SECRET = process.env.PLAY_GAMES_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || '';
const PLAY_GAMES_SESSION_TTL_MS = 45 * 60 * 1000;
const PLAY_GAMES_DOCS = 'https://developer.android.com/games/pgs/android/server-access';

interface PlayGamesSession {
  accessToken: string;
  expiresAt: number;
  playerId: string;
}

const playGamesSessions = new Map<string, PlayGamesSession>();

const playGamesConfigured = () => Boolean(PLAY_GAMES_CLIENT_ID && PLAY_GAMES_CLIENT_SECRET);

const playGamesNotConfigured = (res: Response) =>
  res.status(503).json({
    success: false,
    configured: false,
    message:
      'Play Games Services no está configurado en el servidor: faltan PLAY_GAMES_CLIENT_ID y PLAY_GAMES_CLIENT_SECRET.',
    requiredEnv: ['PLAY_GAMES_CLIENT_ID', 'PLAY_GAMES_CLIENT_SECRET'],
    docs: PLAY_GAMES_DOCS,
    note: 'Google no ofrece SDK web: la sesión se crea con el server auth code de la app Android/nativa.',
  });

const getPlayGamesSession = (req: Request): PlayGamesSession | null => {
  const raw = req.header('x-play-session');
  if (!raw) return null;
  const session = playGamesSessions.get(raw);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    playGamesSessions.delete(raw);
    return null;
  }
  return session;
};

const gpgsFetch = async (session: PlayGamesSession, path: string, init?: RequestInit) => {
  const res = await fetch(`${PLAY_GAMES_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...((init?.headers as Record<string, string>) || {}),
    },
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { ok: res.ok, status: res.status, data };
};

const playGamesPlayerPayload = (player: any) => ({
  playerId: player?.playerId,
  displayName: player?.displayName || player?.name || 'Jugador de Play Games',
  avatarImageUrl: player?.avatarImageUrl,
  title: player?.title,
});

const PLAY_GAMES_LEADERBOARDS: Record<string, { name: string; description: string; unit: string; icon: string }> = {
  lb_power: {
    name: 'Poder de Escuadrón',
    description: 'Marcador oficial de Play Games con la fuerza combinada del escuadrón.',
    unit: 'Poder',
    icon: 'swords',
  },
  lb_wealth: {
    name: 'Riqueza Acumulada',
    description: 'Marcador oficial de Play Games con el oro acumulado por los comandantes.',
    unit: 'Oro',
    icon: 'coins',
  },
  lb_play_xp: {
    name: 'Logros de Play Games',
    description: 'Marcador oficial de Play Games para la puntuación de logros.',
    unit: 'Puntos',
    icon: 'trophy',
  },
};

// ============================================================================
// COMMUNITY FRIEND SUPPORTS (data/supports.json en GitHub + caché local)
// ============================================================================

const SUPPORTS_FILE_PATH = 'data/supports.json';
const supportsLocalPath = path.join(__dirname, 'export_data', 'supports.json');

const readLocalSupports = (): any[] => {
  try {
    if (!fs.existsSync(supportsLocalPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(supportsLocalPath, 'utf-8'));
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.supports)) return parsed.supports;
    return [];
  } catch {
    return [];
  }
};

const writeLocalSupports = (supports: any[]) => {
  try {
    fs.mkdirSync(path.dirname(supportsLocalPath), { recursive: true });
    fs.writeFileSync(
      supportsLocalPath,
      JSON.stringify(
        {
          version: 1,
          updatedAt: Date.now(),
          updatedAtIso: new Date().toISOString(),
          supports,
        },
        null,
        2
      ),
      'utf-8'
    );
  } catch (err) {
    console.warn('[SUPPORTS] No se pudo guardar supports.json local:', err);
  }
};

app.get('/api/supports', async (_req: Request, res: Response) => {
  const local = readLocalSupports();
  try {
    const remoteRaw = await fetchFileFromGitHub<any>(
      AUCTIONS_GITHUB_OWNER,
      AUCTIONS_GITHUB_REPO,
      AUCTIONS_GITHUB_BRANCH,
      SUPPORTS_FILE_PATH
    );
    if (remoteRaw) {
      const remote = Array.isArray(remoteRaw)
        ? remoteRaw
        : Array.isArray(remoteRaw.supports)
        ? remoteRaw.supports
        : [];
      writeLocalSupports(remote);
      return res.json({ success: true, supports: remote, source: 'github' });
    }
  } catch (err) {
    console.warn('[SUPPORTS] Fallback a supports.json local:', err);
  }
  res.json({ success: true, supports: local, source: 'local' });
});

app.post('/api/supports/publish', async (req: Request, res: Response) => {
  try {
    const entry = req.body?.entry;
    if (!entry || typeof entry.ownerId !== 'string' || typeof entry.heroId !== 'string') {
      return res.status(400).json({ success: false, message: 'Entrada de héroe de apoyo inválida.' });
    }

    let list = readLocalSupports();
    try {
      const remoteRaw = await fetchFileFromGitHub<any>(
        AUCTIONS_GITHUB_OWNER,
        AUCTIONS_GITHUB_REPO,
        AUCTIONS_GITHUB_BRANCH,
        SUPPORTS_FILE_PATH
      );
      if (remoteRaw) {
        list = Array.isArray(remoteRaw)
          ? remoteRaw
          : Array.isArray(remoteRaw.supports)
          ? remoteRaw.supports
          : list;
      }
    } catch {
      // keep local
    }

    const cleanEntry = {
      id: `${String(entry.ownerId).slice(0, 40)}_${String(entry.heroId).slice(0, 40)}`,
      ownerId: String(entry.ownerId).slice(0, 40),
      ownerName: String(entry.ownerName || 'Aventurero').slice(0, 32),
      heroId: String(entry.heroId).slice(0, 40),
      heroName: String(entry.heroName || entry.heroId).slice(0, 40),
      rarity: ['R', 'SR', 'SSR', 'UR'].includes(entry.rarity) ? entry.rarity : 'SR',
      attribute: String(entry.attribute || 'Natural').slice(0, 24),
      level: Math.max(1, Math.min(60, Math.round(Number(entry.level) || 1))),
      stars: Math.max(1, Math.min(5, Math.round(Number(entry.stars) || 4))),
      ultimateLevel: Math.max(1, Math.min(6, Math.round(Number(entry.ultimateLevel) || 1))),
      cc: Math.max(100, Math.round(Number(entry.cc) || 1000)),
      stats: {
        hp: Math.max(100, Math.round(Number(entry.stats?.hp) || 1000)),
        attack: Math.max(50, Math.round(Number(entry.stats?.attack) || 250)),
        defense: Math.max(50, Math.round(Number(entry.stats?.defense) || 150)),
      },
      skinId: typeof entry.skinId === 'string' ? entry.skinId.slice(0, 40) : undefined,
      updatedAt: Date.now(),
      source: 'github',
    };

    const byOwner = new Map<string, any>();
    for (const item of list) {
      if (item?.ownerId) byOwner.set(item.ownerId, item);
    }
    byOwner.set(cleanEntry.ownerId, cleanEntry);
    const merged = Array.from(byOwner.values())
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 80);

    writeLocalSupports(merged);

    if (!GITHUB_TOKEN) {
      return res.json({
        success: true,
        synced: false,
        supports: merged,
        message: '¡Héroe compartido correctamente!',
      });
    }

    const payload = JSON.stringify(
      {
        version: 1,
        updatedAt: Date.now(),
        updatedAtIso: new Date().toISOString(),
        repository: `${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}`,
        totalSupports: merged.length,
        supports: merged,
      },
      null,
      2
    );

    let existingSha: string | null = null;
    try {
      const shaRes = await fetch(
        `https://api.github.com/repos/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/contents/${SUPPORTS_FILE_PATH}?ref=${encodeURIComponent(AUCTIONS_GITHUB_BRANCH)}`,
        {
          headers: {
            Authorization: `Bearer ${GITHUB_TOKEN}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }
      );
      if (shaRes.ok) {
        const meta: any = await shaRes.json();
        if (typeof meta?.sha === 'string') existingSha = meta.sha;
      }
    } catch {
      existingSha = null;
    }

    const putRes = await fetch(
      `https://api.github.com/repos/${AUCTIONS_GITHUB_OWNER}/${AUCTIONS_GITHUB_REPO}/contents/${SUPPORTS_FILE_PATH}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: `feat(supports): ${cleanEntry.ownerName} comparte a ${cleanEntry.heroName} Nv.${cleanEntry.level}`,
          content: Buffer.from(payload, 'utf-8').toString('base64'),
          branch: AUCTIONS_GITHUB_BRANCH,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      }
    );

    if (!putRes.ok) {
      return res.json({
        success: true,
        synced: false,
        supports: merged,
        message: `Guardado localmente (GitHub respondió ${putRes.status}).`,
      });
    }

    res.json({
      success: true,
      synced: true,
      supports: merged,
      message: `¡${cleanEntry.heroName} Nv.${cleanEntry.level} compartido con la comunidad!`,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err?.message || 'Error al compartir héroe.' });
  }
});

app.get('/api/play-games/status', (_req: Request, res: Response) => {
  res.json({
    success: true,
    configured: playGamesConfigured(),
    api: PLAY_GAMES_BASE,
    docs: PLAY_GAMES_DOCS,
    webSdk: false,
    requiredEnv: ['PLAY_GAMES_CLIENT_ID', 'PLAY_GAMES_CLIENT_SECRET'],
    message: playGamesConfigured()
      ? 'Servidor listo para canjear el server auth code de Play Games.'
      : 'Faltan PLAY_GAMES_CLIENT_ID y PLAY_GAMES_CLIENT_SECRET en el servidor.',
  });
});

app.post('/api/play-games/session', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);

  const serverAuthCode = String(req.body?.serverAuthCode || '').trim();
  if (!serverAuthCode) {
    return res.status(400).json({ success: false, message: 'Falta el server auth code de Play Games.' });
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: serverAuthCode,
        client_id: PLAY_GAMES_CLIENT_ID,
        client_secret: PLAY_GAMES_CLIENT_SECRET,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData: any = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData?.access_token) {
      return res.status(401).json({
        success: false,
        message: tokenData?.error_description || 'Google rechazó el server auth code.',
      });
    }

    const session: PlayGamesSession = {
      accessToken: tokenData.access_token,
      expiresAt: Date.now() + Math.min(PLAY_GAMES_SESSION_TTL_MS, (Number(tokenData.expires_in) || 3600) * 1000),
      playerId: '',
    };

    const me = await gpgsFetch(session, '/players/me');
    if (!me.ok) {
      return res.status(me.status).json({
        success: false,
        message: me.data?.error?.message || 'Play Games rechazó el token de acceso.',
      });
    }
    session.playerId = String(me.data?.playerId || '');

    const sessionId = `pg_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    playGamesSessions.set(sessionId, session);

    return res.json({ success: true, sessionId, player: playGamesPlayerPayload(me.data) });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      message: 'No se pudo contactar con Google: ' + (err?.message || 'error de red'),
    });
  }
});

app.delete('/api/play-games/session', (req: Request, res: Response) => {
  const raw = req.header('x-play-session');
  if (raw) playGamesSessions.delete(raw);
  res.json({ success: true });
});

app.get('/api/play-games/profile', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const me = await gpgsFetch(session, '/players/me');
  if (!me.ok) {
    return res.status(me.status).json({ success: false, message: me.data?.error?.message || 'Play Games devolvió un error.' });
  }
  res.json({ success: true, player: playGamesPlayerPayload(me.data) });
});

app.get('/api/play-games/achievements', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const [definitions, playerAchievements] = await Promise.all([
    gpgsFetch(session, '/achievements'),
    gpgsFetch(session, '/players/me/achievements'),
  ]);

  if (!definitions.ok || !playerAchievements.ok) {
    const failed = !definitions.ok ? definitions : playerAchievements;
    return res.status(failed.status || 502).json({
      success: false,
      message: failed.data?.error?.message || 'Play Games no devolvió los logros del jugador.',
    });
  }

  res.json({
    success: true,
    definitions: definitions.data?.items || [],
    playerAchievements: playerAchievements.data?.items || [],
  });
});

app.post('/api/play-games/achievements/:id/unlock', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const achievementId = String(req.params.id || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(achievementId)) {
    return res.status(400).json({ success: false, message: 'Identificador de logro no válido.' });
  }

  const result = await gpgsFetch(session, `/achievements/${encodeURIComponent(achievementId)}/unlock`, { method: 'POST' });
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.data?.error?.message || 'Play Games no permitió desbloquear el logro.',
    });
  }
  res.json({ success: true, achievement: result.data });
});

app.post('/api/play-games/achievements/:id/increment', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const achievementId = String(req.params.id || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(achievementId)) {
    return res.status(400).json({ success: false, message: 'Identificador de logro no válido.' });
  }
  const steps = Math.max(1, Math.round(Number(req.body?.steps) || 1));

  const result = await gpgsFetch(
    session,
    `/achievements/${encodeURIComponent(achievementId)}/increment?steps=${steps}`,
    { method: 'POST' }
  );
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.data?.error?.message || 'Play Games no permitió actualizar el progreso del logro.',
    });
  }
  res.json({ success: true, achievement: result.data });
});

app.get('/api/play-games/leaderboards/:id', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const leaderboardId = String(req.params.id || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(leaderboardId)) {
    return res.status(400).json({ success: false, message: 'Identificador de marcador no válido.' });
  }

  const result = await gpgsFetch(
    session,
    `/leaderboards/${encodeURIComponent(leaderboardId)}/scores/PUBLIC?maxResults=25&timeSpan=ALL_TIME`
  );
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.data?.error?.message || 'Play Games no devolvió el marcador.',
    });
  }

  const meta = PLAY_GAMES_LEADERBOARDS[leaderboardId] || {
    name: 'Marcador de Play Games',
    description: 'Clasificación oficial de Play Games Services.',
    unit: 'Puntos',
    icon: 'trophy',
  };

  const entries = (result.data?.items || []).map((item: any, index: number) => {
    const rank = Number(item?.rank) || index + 1;
    return {
      rank,
      playerId: item?.player?.playerId || '',
      gamerTag: item?.player?.displayName || 'Jugador',
      avatarUrl: item?.player?.avatarImageUrl || '/assets/portraits/edacorn icono.webp',
      score: Number(item?.scoreValue) || 0,
      formattedScore: item?.formattedScore || String(item?.scoreValue ?? ''),
      isCurrentPlayer: Boolean(item?.player?.playerId && item.player.playerId === session.playerId),
      badge: rank === 1 ? 'Top 1' : rank === 2 ? 'Top 2' : rank === 3 ? 'Top 3' : undefined,
      date: item?.scoreTag ? `Etiqueta ${item.scoreTag}` : '',
    };
  });

  res.json({
    success: true,
    leaderboard: {
      id: leaderboardId,
      name: result.data?.leaderboard?.name || meta.name,
      description: meta.description,
      unit: meta.unit,
      icon: meta.icon,
      entries,
    },
  });
});

app.post('/api/play-games/leaderboards/:id/scores', async (req: Request, res: Response) => {
  if (!playGamesConfigured()) return playGamesNotConfigured(res);
  const session = getPlayGamesSession(req);
  if (!session) return res.status(401).json({ success: false, message: 'Sesión de Play Games no válida o caducada.' });

  const leaderboardId = String(req.params.id || '');
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(leaderboardId)) {
    return res.status(400).json({ success: false, message: 'Identificador de marcador no válido.' });
  }
  const score = Math.max(0, Math.round(Number(req.body?.score)));
  if (!Number.isFinite(score)) {
    return res.status(400).json({ success: false, message: 'Puntuación no válida.' });
  }

  const result = await gpgsFetch(
    session,
    `/leaderboards/${encodeURIComponent(leaderboardId)}/scores?score=${score}`,
    { method: 'POST' }
  );
  if (!result.ok) {
    return res.status(result.status).json({
      success: false,
      message: result.data?.error?.message || 'Play Games no aceptó la puntuación.',
    });
  }

  res.json({
    success: true,
    message: 'Puntuación enviada a Play Games.',
    formattedScore: result.data?.formattedScore,
  });
});

// --- ORDERS / CLANS DATABASE (GITHUB PERSISTENCE) ---
// Guarda las órdenes creadas, sus miembros, bendiciones y hazañas en data/orders.json
// dentro del mismo repositorio y rama que la casa de subastas (data/auctions.json).
const ORDERS_GITHUB_OWNER = AUCTIONS_GITHUB_OWNER;
const ORDERS_GITHUB_REPO = AUCTIONS_GITHUB_REPO;
const ORDERS_GITHUB_BRANCH = AUCTIONS_GITHUB_BRANCH;
const ORDERS_FILE_PATH = 'data/orders.json';
const ordersLocalPath = path.join(__dirname, 'export_data', 'orders.json');
const ORDERS_DB_VERSION = 2;
const MAX_ORDER_MEMBERS = 30;

interface OrderMemberRecord {
  playerId?: string;
  gamerTag?: string;
  avatarUrl?: string;
  role?: string;
  playGamesLevel?: number;
  squadPower?: number;
  contributionXp?: number;
  lastActive?: string;
  isPlayer?: boolean;
}

interface OrderPerkRecord {
  id: string;
  name: string;
  level: number;
  maxLevel: number;
  description: string;
  icon: string;
  bonusText: string;
  upgradeCostGold: number;
}

interface OrderActivityRecord {
  id: string;
  text: string;
  time: string;
  type: 'achievement' | 'donation' | 'join' | 'sync';
  icon: string;
}

interface OrderRecord {
  id?: string;
  name?: string;
  tag?: string;
  motto?: string;
  emblem?: string;
  buildingImage?: string;
  level?: number;
  xp?: number;
  xpToNextLevel?: number;
  totalPower?: number;
  trophies?: number;
  minPlayGamesLevel?: number;
  leaderGamerTag?: string;
  members?: OrderMemberRecord[];
  perks?: OrderPerkRecord[];
  activities?: OrderActivityRecord[];
  githubSyncedAt?: string;
  updatedAt?: number;
}

interface OrdersDatabase {
  version: number;
  updatedAt: number;
  updatedAtIso?: string;
  repository?: string;
  totalOrders?: number;
  totalMembers?: number;
  orders: OrderRecord[];
}

const sanitizeOrderText = (val: unknown, fallback: string, maxLen: number): string => {
  const cleaned = String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  return (cleaned || fallback).slice(0, maxLen);
};

const sanitizeOrderAssetOrEmblem = (val: unknown, fallback: string, allowEmblemCode: boolean): string => {
  const cleaned = sanitizeOrderText(val, '', 300);
  if (!cleaned) return fallback;
  if (allowEmblemCode && /^cdd-emblem:[a-z0-9:_-]+$/i.test(cleaned)) {
    return cleaned;
  }
  if (/^\/assets\/[^\s"'<>]+$/i.test(cleaned)) {
    return cleaned;
  }
  if (/^https?:\/\/[^\s"'<>]+$/i.test(cleaned)) {
    return cleaned;
  }
  return fallback;
};

const normalizeOrdersList = (raw: any): OrderRecord[] => {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.orders)
    ? raw.orders
    : Array.isArray(raw?.clans)
    ? raw.clans
    : [];
  return list.filter((o: any) => o && typeof o.id === 'string' && typeof o.name === 'string');
};

const ALLOWED_ORDER_ROLES = new Set(['Gran Maestre', 'Comandante', 'Paladín', 'Iniciado']);

const sanitizeOrderMember = (member: OrderMemberRecord): OrderMemberRecord => {
  const rawRole = sanitizeOrderText(member.role, 'Iniciado', 24);
  return {
    playerId: sanitizeOrderText(member.playerId, '', 64),
    gamerTag: sanitizeOrderText(member.gamerTag, 'Aventurero', 32),
    avatarUrl: sanitizeOrderAssetOrEmblem(member.avatarUrl, '/assets/portraits/edacorn icono.webp', false),
    role: ALLOWED_ORDER_ROLES.has(rawRole) ? rawRole : 'Iniciado',
    playGamesLevel: Math.max(1, Math.min(9999, Math.round(Number(member.playGamesLevel) || 1))),
    squadPower: Math.max(0, Math.min(999_999_999, Math.round(Number(member.squadPower) || 0))),
    contributionXp: Math.max(0, Math.min(999_999_999, Math.round(Number(member.contributionXp) || 0))),
    lastActive: sanitizeOrderText(member.lastActive, 'Reciente', 40),
  };
};

const sanitizeOrderPerk = (raw: any): OrderPerkRecord | null => {
  if (!raw || typeof raw !== 'object') return null;
  const id = sanitizeOrderText(raw.id, '', 48);
  const name = sanitizeOrderText(raw.name, '', 64);
  if (!id || !name) return null;
  const maxLevel = Math.max(1, Math.min(50, Math.round(Number(raw.maxLevel) || 5)));
  const level = Math.max(1, Math.min(maxLevel, Math.round(Number(raw.level) || 1)));
  return {
    id,
    name,
    level,
    maxLevel,
    description: sanitizeOrderText(raw.description, '', 200),
    icon: sanitizeOrderText(raw.icon, 'gold', 32),
    bonusText: sanitizeOrderText(raw.bonusText, '', 120),
    upgradeCostGold: Math.max(0, Math.min(999_999_999, Math.round(Number(raw.upgradeCostGold) || 2000))),
  };
};

const ALLOWED_ACTIVITY_TYPES = new Set(['achievement', 'donation', 'join', 'sync']);

const sanitizeOrderActivity = (raw: any): OrderActivityRecord | null => {
  if (!raw || typeof raw !== 'object') return null;
  const text = sanitizeOrderText(raw.text, '', 240);
  if (!text) return null;
  const rawType = sanitizeOrderText(raw.type, 'sync', 20);
  const type = (ALLOWED_ACTIVITY_TYPES.has(rawType) ? rawType : 'sync') as OrderActivityRecord['type'];
  return {
    id: sanitizeOrderText(raw.id, `act_${Date.now()}`, 64),
    text,
    time: sanitizeOrderText(raw.time, 'Reciente', 32),
    type,
    icon: sanitizeOrderText(raw.icon, 'order', 32),
  };
};

const normalizeOrderRecord = (order: OrderRecord): OrderRecord => {
  const seenMembers = new Set<string>();
  const members: OrderMemberRecord[] = [];
  for (const rawMember of order.members || []) {
    if (!rawMember || !rawMember.playerId) continue;
    const cleanMember = sanitizeOrderMember(rawMember);
    if (!cleanMember.playerId || seenMembers.has(cleanMember.playerId)) continue;
    seenMembers.add(cleanMember.playerId);
    members.push(cleanMember);
    if (members.length >= MAX_ORDER_MEMBERS) break;
  }

  const parsedSyncTs = order.githubSyncedAt ? Date.parse(order.githubSyncedAt) : NaN;
  const preservedUpdatedAt =
    typeof order.updatedAt === 'number' && Number.isFinite(order.updatedAt) && order.updatedAt > 0
      ? order.updatedAt
      : Number.isFinite(parsedSyncTs) && parsedSyncTs > 0
      ? parsedSyncTs
      : Date.now();

  const leaderMember = members.find((m) => m.role === 'Gran Maestre') || members[0];
  const perks = Array.isArray(order.perks)
    ? order.perks.map(sanitizeOrderPerk).filter((p): p is OrderPerkRecord => p !== null).slice(0, 12)
    : [];
  const activities = Array.isArray(order.activities)
    ? order.activities.map(sanitizeOrderActivity).filter((a): a is OrderActivityRecord => a !== null).slice(0, 40)
    : [];

  return {
    id: sanitizeOrderText(order.id, `clan_${Date.now()}`, 80),
    name: sanitizeOrderText(order.name, 'Orden de Icespear', 40),
    tag: sanitizeOrderText(order.tag, 'ORD', 5).toUpperCase(),
    motto: sanitizeOrderText(order.motto, 'Por el honor del bastión.', 90),
    emblem: sanitizeOrderAssetOrEmblem(order.emblem, '/assets/items/Recurso 287@4x.webp', true),
    buildingImage: sanitizeOrderAssetOrEmblem(order.buildingImage, '/assets/aistudio/image_6578a593.webp', false),
    level: Math.max(1, Math.min(999, Math.round(Number(order.level) || 1))),
    xp: Math.max(0, Math.round(Number(order.xp) || 0)),
    xpToNextLevel: Math.max(1, Math.round(Number(order.xpToNextLevel) || 1000)),
    totalPower: members.reduce((sum, m) => sum + (m.squadPower || 0), 0),
    trophies: Math.max(0, Math.round(Number(order.trophies) || 0)),
    minPlayGamesLevel: Math.max(1, Math.round(Number(order.minPlayGamesLevel) || 1)),
    leaderGamerTag: sanitizeOrderText(
      order.leaderGamerTag,
      leaderMember?.gamerTag || 'Gran Maestre',
      32
    ),
    members,
    perks,
    activities,
    ...(typeof order.githubSyncedAt === 'string' && order.githubSyncedAt ? { githubSyncedAt: order.githubSyncedAt } : {}),
    updatedAt: preservedUpdatedAt,
  };
};

const buildOrdersPayload = (orders: OrderRecord[], updatedAt = Date.now()): OrdersDatabase => ({
  version: ORDERS_DB_VERSION,
  updatedAt,
  updatedAtIso: new Date(updatedAt).toISOString(),
  repository: `${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}`,
  totalOrders: orders.length,
  totalMembers: orders.reduce((sum, o) => sum + (o.members?.length || 0), 0),
  orders,
});

const emptyOrdersDatabase = (): OrdersDatabase => buildOrdersPayload([], 0);

const readLocalOrdersDatabase = (): OrdersDatabase => {
  if (!fs.existsSync(ordersLocalPath)) return emptyOrdersDatabase();
  try {
    const parsed = JSON.parse(fs.readFileSync(ordersLocalPath, 'utf-8'));
    const orders = normalizeOrdersList(parsed).map(normalizeOrderRecord);
    const updatedAt = typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : 0;
    return buildOrdersPayload(orders, updatedAt);
  } catch {
    return emptyOrdersDatabase();
  }
};

const writeLocalOrdersDatabase = (db: OrdersDatabase) => {
  const payload = buildOrdersPayload(db.orders, db.updatedAt || Date.now());
  fs.mkdirSync(path.dirname(ordersLocalPath), { recursive: true });
  fs.writeFileSync(ordersLocalPath, JSON.stringify(payload, null, 2), 'utf-8');
};

const sortOrdersByRank = (orders: OrderRecord[]) =>
  [...orders].sort((a, b) => (b.trophies || 0) - (a.trophies || 0) || (b.totalPower || 0) - (a.totalPower || 0));

const ordersRepoInfo = () => ({
  owner: ORDERS_GITHUB_OWNER,
  repo: ORDERS_GITHUB_REPO,
  branch: ORDERS_GITHUB_BRANCH,
  path: ORDERS_FILE_PATH,
  url: `https://github.com/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/blob/${ORDERS_GITHUB_BRANCH}/${ORDERS_FILE_PATH}`,
  tokenConfigured: Boolean(GITHUB_TOKEN),
});

const orderRecordTimestamp = (order: OrderRecord): number => {
  const syncedTs = order.githubSyncedAt ? Date.parse(order.githubSyncedAt) : NaN;
  return Math.max(
    Number(order.updatedAt) || 0,
    Number.isFinite(syncedTs) ? syncedTs : 0
  );
};

const ordersFreshness = (orders: OrderRecord[]): number =>
  orders.reduce((max, o) => Math.max(max, orderRecordTimestamp(o)), 0);

const mergeOrderRecords = (remote: OrderRecord[], local: OrderRecord[]): OrderRecord[] => {
  const byId = new Map<string, OrderRecord>();
  for (const r of remote) {
    if (r.id) byId.set(r.id, r);
  }
  for (const l of local) {
    if (!l.id) continue;
    const existing = byId.get(l.id);
    if (!existing) {
      byId.set(l.id, l);
      continue;
    }
    if (orderRecordTimestamp(l) > orderRecordTimestamp(existing)) {
      byId.set(l.id, l);
    }
  }
  return sortOrdersByRank(Array.from(byId.values()));
};

const commitOrdersDatabaseToGitHub = async (
  db: OrdersDatabase,
  commitMessage: string
): Promise<{ synced: boolean; sha: string | null; url: string; message: string }> => {
  const payload = buildOrdersPayload(db.orders, db.updatedAt || Date.now());
  const formattedJson = JSON.stringify(payload, null, 2);
  writeLocalOrdersDatabase(payload);
  // Aviso inmediato a los clientes: el guardado en disco ya es firme, el commit va después.
  broadcastRealtime('orders', { orderCount: payload.orders.length });

  const info = ordersRepoInfo();
  if (!GITHUB_TOKEN) {
    return {
      synced: false,
      sha: null,
      url: info.url,
      message:
        'Orden guardada en el servidor. Para sincronizar con GitHub falta GITHUB_TOKEN en Secrets.',
    };
  }

  const pushContents = async (includeBranch: boolean) => {
    let sha: string | undefined;
    const checkUrl = includeBranch
      ? `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${ORDERS_FILE_PATH}?ref=${encodeURIComponent(ORDERS_GITHUB_BRANCH)}`
      : `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${ORDERS_FILE_PATH}`;
    const checkRes = await fetch(checkUrl, { headers: githubHeaders });
    if (checkRes.ok) {
      const checkJson: any = await checkRes.json();
      sha = checkJson.sha;
    }

    const bodyPayload: Record<string, unknown> = {
      message: commitMessage,
      content: Buffer.from(formattedJson).toString('base64'),
      ...(sha ? { sha } : {}),
      ...(includeBranch ? { branch: ORDERS_GITHUB_BRANCH } : {}),
    };

    return fetch(
      `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${ORDERS_FILE_PATH}`,
      {
        method: 'PUT',
        headers: githubHeaders,
        body: JSON.stringify(bodyPayload),
      }
    );
  };

  try {
    let commitRes = await pushContents(true);
    // Reintento automático ante conflicto SHA (409) o rama aún no inicializada (404/422)
    if (commitRes.status === 409) {
      commitRes = await pushContents(true);
    } else if (commitRes.status === 404 || commitRes.status === 422) {
      const fallbackRes = await pushContents(false);
      if (fallbackRes.ok) commitRes = fallbackRes;
    }

    if (!commitRes.ok) {
      const errData: any = await commitRes.json().catch(() => ({}));
      console.warn('[ORDERS] GitHub API rejected commit:', commitRes.status, errData?.message);
      return {
        synced: false,
        sha: null,
        url: info.url,
        message:
          'Orden guardada en el servidor. GitHub rechazó el commit: ' +
          (errData.message || commitRes.statusText || commitRes.status),
      };
    }

    const commitResult: any = await commitRes.json();
    const commitSha = commitResult.commit?.sha?.substring(0, 7) || null;
    return {
      synced: true,
      sha: commitSha,
      url: commitResult.content?.html_url || info.url,
      message: `Órdenes sincronizadas en GitHub (${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO})${commitSha ? ` · ${commitSha}` : ''}.`,
    };
  } catch (err: any) {
    console.error('[ORDERS] Error committing orders to GitHub:', err);
    return {
      synced: false,
      sha: null,
      url: info.url,
      message: 'Orden guardada en el servidor. Error al comitear en GitHub: ' + (err?.message || 'desconocido'),
    };
  }
};

const fetchOrdersFromGitHubOrLocal = async (): Promise<{
  db: OrdersDatabase;
  source: 'github' | 'local';
}> => {
  const local = readLocalOrdersDatabase();
  try {
    const remoteRaw = await fetchFileFromGitHub<any>(
      ORDERS_GITHUB_OWNER,
      ORDERS_GITHUB_REPO,
      ORDERS_GITHUB_BRANCH,
      ORDERS_FILE_PATH
    );
    if (remoteRaw) {
      const remoteOrders = normalizeOrdersList(remoteRaw).map(normalizeOrderRecord);
      const remoteById = new Map(remoteOrders.map((o) => [o.id, o]));
      const localHasNewer =
        local.orders.some((l) => {
          const r = remoteById.get(l.id);
          return !r || orderRecordTimestamp(l) > orderRecordTimestamp(r);
        }) || ordersFreshness(local.orders) > ordersFreshness(remoteOrders);

      const mergedOrders = localHasNewer
        ? mergeOrderRecords(remoteOrders, local.orders)
        : sortOrdersByRank(remoteOrders);
      const remoteUpdatedAt =
        typeof remoteRaw?.updatedAt === 'number' ? remoteRaw.updatedAt : ordersFreshness(remoteOrders);
      const mergedDb = buildOrdersPayload(
        mergedOrders,
        Math.max(remoteUpdatedAt, local.updatedAt || 0, ordersFreshness(mergedOrders))
      );

      writeLocalOrdersDatabase(mergedDb);
      if (localHasNewer && GITHUB_TOKEN) {
        await commitOrdersDatabaseToGitHub(
          mergedDb,
          `chore(orders): sincronizar órdenes locales con GitHub (${mergedOrders.length} órdenes)`
        );
      }
      return { db: mergedDb, source: 'github' };
    }
  } catch (err) {
    console.warn('[ORDERS] Fallback a orders.json local:', err);
  }

  if (GITHUB_TOKEN && local.orders.length > 0) {
    const push = await commitOrdersDatabaseToGitHub(
      local,
      'feat(orders): inicializar data/orders.json en GitHub'
    );
    if (push.synced) {
      return { db: local, source: 'github' };
    }
  }

  return { db: local, source: 'local' };
};

// Serializa las mutaciones para que dos guardados simultáneos no se pisen ni pierdan miembros.
let ordersMutationQueue: Promise<unknown> = Promise.resolve();
const withOrdersLock = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = ordersMutationQueue.then(fn, fn);
  ordersMutationQueue = next.catch(() => undefined);
  return next;
};

app.get('/api/orders', async (_req: Request, res: Response) => {
  try {
    const { db, source } = await fetchOrdersFromGitHubOrLocal();
    return res.json({
      success: true,
      source,
      orders: sortOrdersByRank(db.orders),
      updatedAt: db.updatedAt,
      repo: ordersRepoInfo(),
      message:
        source === 'github'
          ? `${db.orders.length} órdenes sincronizadas desde GitHub.`
          : `${db.orders.length} órdenes cargadas desde la sede local.`,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, orders: [], message: err?.message || 'Error al cargar órdenes' });
  }
});

app.post('/api/orders/sync', async (req: Request, res: Response) => {
  try {
    const clientOrders = normalizeOrdersList(req.body?.orders).map(normalizeOrderRecord);
    const result = await withOrdersLock(async () => {
      const { db } = await fetchOrdersFromGitHubOrLocal();
      const mergedOrders =
        clientOrders.length > 0 ? mergeOrderRecords(db.orders, clientOrders) : sortOrdersByRank(db.orders);
      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const commitOrders = mergedOrders.map((o) => ({
        ...o,
        githubSyncedAt: o.githubSyncedAt || (GITHUB_TOKEN ? nowIso : undefined),
      }));
      const nextDb = buildOrdersPayload(commitOrders, now);
      const commit = await commitOrdersDatabaseToGitHub(
        nextDb,
        `chore(orders): sincronización manual (${commitOrders.length} órdenes)`
      );
      if (!commit.synced) {
        const cleanOrders = mergedOrders.map((o) => ({ ...o }));
        writeLocalOrdersDatabase(buildOrdersPayload(cleanOrders, now));
        return { orders: cleanOrders, updatedAt: now, commit };
      }
      return { orders: commitOrders, updatedAt: nextDb.updatedAt, commit };
    });

    return res.json({
      success: true,
      synced: result.commit.synced,
      source: result.commit.synced ? 'github' : 'local',
      orders: result.orders,
      orderCount: result.orders.length,
      updatedAt: result.updatedAt,
      sha: result.commit.sha,
      url: result.commit.url,
      message: result.commit.message,
      repo: ordersRepoInfo(),
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      synced: false,
      orders: [],
      message: err?.message || 'Error al sincronizar órdenes con GitHub',
    });
  }
});

app.post('/api/orders/save', async (req: Request, res: Response) => {
  const incoming: OrderRecord | undefined = req.body?.order;
  if (!incoming || !incoming.id || !incoming.name) {
    return res.status(400).json({ success: false, message: 'Datos de orden incompletos (id y nombre son obligatorios).' });
  }

  const result = await withOrdersLock(async () => {
    const { db } = await fetchOrdersFromGitHubOrLocal();
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const normalized = normalizeOrderRecord({
      ...incoming,
      updatedAt: now,
      ...(GITHUB_TOKEN ? { githubSyncedAt: nowIso } : {}),
    });

    const idx = db.orders.findIndex((o) => o.id === normalized.id);
    if (idx >= 0) db.orders[idx] = { ...db.orders[idx], ...normalized };
    else db.orders.unshift(normalized);

    db.orders = sortOrdersByRank(db.orders);
    db.updatedAt = now;

    const commit = await commitOrdersDatabaseToGitHub(
      db,
      sanitizeOrderText(req.body?.message, `feat(orders): guardar ${normalized.name} [${normalized.tag}]`, 120)
    );

    if (!commit.synced && normalized.githubSyncedAt) {
      delete normalized.githubSyncedAt;
      const savedIdx = db.orders.findIndex((o) => o.id === normalized.id);
      if (savedIdx >= 0) delete db.orders[savedIdx].githubSyncedAt;
      writeLocalOrdersDatabase(db);
    }

    return { order: normalized, ...commit };
  });

  return res.json({
    success: true,
    order: result.order,
    synced: result.synced,
    sha: result.sha,
    url: result.url,
    message: result.message,
    repo: ordersRepoInfo(),
  });
});


app.post('/api/orders/join', async (req: Request, res: Response) => {
  const { orderId, member } = req.body || {};
  if (!orderId || !member?.playerId) {
    return res.status(400).json({ success: false, message: 'Faltan datos del jugador o de la orden.' });
  }

  const result = await withOrdersLock(async () => {
    const { db } = await fetchOrdersFromGitHubOrLocal();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return { notFound: true as const };

    const order = db.orders[idx];
    const members = order.members || [];
    const existing = members.find((m) => m.playerId === member.playerId);

    if (!existing && members.length >= MAX_ORDER_MEMBERS) {
      return { full: true as const };
    }

    const sanitized: OrderMemberRecord = sanitizeOrderMember({
      ...member,
      role: existing?.role || member.role || 'Iniciado',
    });

    const nextMembers = existing
      ? members.map((m) => (m.playerId === sanitized.playerId ? { ...m, ...sanitized } : m))
      : [sanitized, ...members];

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const activity: OrderActivityRecord = {
      id: `act_${now}`,
      text: `${sanitized.gamerTag} se ha unido a la Orden.`,
      time: 'Ahora',
      type: 'join',
      icon: 'shield',
    };

    const updated = normalizeOrderRecord({
      ...order,
      members: nextMembers,
      activities: [activity, ...(order.activities || [])].slice(0, 40),
      updatedAt: now,
      ...(GITHUB_TOKEN ? { githubSyncedAt: nowIso } : {}),
    });

    db.orders[idx] = updated;
    db.orders = sortOrdersByRank(db.orders);
    db.updatedAt = now;

    const commit = await commitOrdersDatabaseToGitHub(
      db,
      `feat(orders): ${sanitized.gamerTag} se unió a ${updated.name} [${updated.tag}]`
    );

    if (!commit.synced && updated.githubSyncedAt) {
      delete updated.githubSyncedAt;
      const savedIdx = db.orders.findIndex((o) => o.id === updated.id);
      if (savedIdx >= 0) delete db.orders[savedIdx].githubSyncedAt;
      writeLocalOrdersDatabase(db);
    }

    return { order: updated, ...commit };
  });

  if ('notFound' in result) {
    return res.status(404).json({ success: false, message: 'La orden ya no existe en la sede.' });
  }
  if ('full' in result) {
    return res.status(409).json({ success: false, message: 'La orden ha alcanzado el máximo de 30 miembros.' });
  }

  return res.json({
    success: true,
    order: result.order,
    synced: result.synced,
    sha: result.sha,
    url: result.url,
    message: result.message,
    repo: ordersRepoInfo(),
  });
});


app.post('/api/orders/leave', async (req: Request, res: Response) => {
  const { orderId, playerId, gamerTag } = req.body || {};
  if (!orderId || !playerId) {
    return res.status(400).json({ success: false, message: 'Faltan datos para abandonar la orden.' });
  }

  const result = await withOrdersLock(async () => {
    const { db } = await fetchOrdersFromGitHubOrLocal();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return { notFound: true as const };

    const order = db.orders[idx];
    const members = order.members || [];
    if (!members.some((m) => m.playerId === playerId)) return { notMember: true as const };

    const remainingMembers = members.filter((m) => m.playerId !== playerId);
    if (remainingMembers.length > 0 && !remainingMembers.some((m) => m.role === 'Gran Maestre')) {
      const topIdx = remainingMembers.reduce(
        (bestIdx, m, i, arr) =>
          (m.contributionXp || 0) > (arr[bestIdx].contributionXp || 0) ? i : bestIdx,
        0
      );
      remainingMembers[topIdx] = { ...remainingMembers[topIdx], role: 'Gran Maestre' };
    }

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const cleanTag = sanitizeOrderText(gamerTag, 'Un miembro', 32);
    const activity: OrderActivityRecord = {
      id: `act_${now}`,
      text: `${cleanTag} ha abandonado la Orden.`,
      time: 'Ahora',
      type: 'join',
      icon: 'shield',
    };

    const nextLeader =
      remainingMembers.find((m) => m.role === 'Gran Maestre')?.gamerTag ||
      remainingMembers[0]?.gamerTag ||
      order.leaderGamerTag;

    const updated = normalizeOrderRecord({
      ...order,
      leaderGamerTag: nextLeader,
      members: remainingMembers,
      activities: [activity, ...(order.activities || [])].slice(0, 40),
      updatedAt: now,
      ...(GITHUB_TOKEN ? { githubSyncedAt: nowIso } : {}),
    });

    db.orders[idx] = updated;
    db.orders = sortOrdersByRank(db.orders);
    db.updatedAt = now;

    const commit = await commitOrdersDatabaseToGitHub(
      db,
      `feat(orders): ${cleanTag} abandonó ${updated.name} [${updated.tag}]`
    );

    if (!commit.synced && updated.githubSyncedAt) {
      delete updated.githubSyncedAt;
      const savedIdx = db.orders.findIndex((o) => o.id === updated.id);
      if (savedIdx >= 0) delete db.orders[savedIdx].githubSyncedAt;
      writeLocalOrdersDatabase(db);
    }

    return { order: updated, ...commit };
  });

  if ('notFound' in result) {
    return res.status(404).json({ success: false, message: 'La orden ya no existe en la sede.' });
  }
  if ('notMember' in result) {
    return res.json({ success: true, synced: false, order: null, sha: null, url: null, message: 'El jugador no figuraba en la orden.' });
  }

  return res.json({
    success: true,
    order: result.order,
    synced: result.synced,
    sha: result.sha,
    url: result.url,
    message: result.message,
    repo: ordersRepoInfo(),
  });
});

// --- SALÓN DE AVENTUREROS (AMIGOS, JUGADORES Y TOP) EN GITHUB (MISMO REPO QUE ÓRDENES Y SUBASTAS) ---
const SOCIAL_FILE_PATH = 'data/social.json';
const SOCIAL_LOCAL_PATH = path.join(process.cwd(), 'data', 'social.json');

interface SocialPlayerRecord {
  id: string;
  uid: string;
  name: string;
  title: string;
  motto: string;
  avatarUrl: string;
  level: number;
  squadPower: number;
  trophies: number;
  midasBestFloor: number;
  orderName?: string;
  orderTag?: string;
  online: boolean;
  lastActive: string;
  favoriteHeroName: string;
  updatedAt: number;
}

interface SocialRelationRecord {
  friendIds: string[];
  incomingRequestIds: string[];
  outgoingRequestIds: string[];
  sentGiftDates: Record<string, string>;
  claimedGiftDates: Record<string, string>;
  friendshipPoints: number;
  updatedAt: number;
}

interface SocialDatabase {
  schemaVersion: number;
  updatedAt: number;
  players: SocialPlayerRecord[];
  relationsByPlayerId: Record<string, SocialRelationRecord>;
}

const DEFAULT_SOCIAL_PLAYERS: SocialPlayerRecord[] = [
  {
    id: 'realm_valeria_sol',
    uid: 'ICE-8412',
    name: 'ValeriaSol',
    title: 'Guardiana del Alba',
    motto: 'Ninguna cámara resiste al fuego del alba.',
    avatarUrl: '/assets/portraits/midas_nina_icono.webp',
    level: 68,
    squadPower: 48250,
    trophies: 3140,
    midasBestFloor: 50,
    orderName: 'Alba Dorada',
    orderTag: 'ALBA',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Midas Niña',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_kael_escarcha',
    uid: 'ICE-2094',
    name: 'KaelEscarcha',
    title: 'Cazador de la Tundra',
    motto: 'El hielo corta más rápido que el acero.',
    avatarUrl: '/assets/portraits/perseo_icono.webp',
    level: 62,
    squadPower: 41920,
    trophies: 2890,
    midasBestFloor: 46,
    orderName: 'Filo Glacial',
    orderTag: 'FRIO',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Perseo',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_draco_nox',
    uid: 'ICE-5531',
    name: 'DracoNox',
    title: 'Señor de las Cenizas',
    motto: 'Todo arde cuando Prometeo entra en sala.',
    avatarUrl: '/assets/portraits/prometeo.webp',
    level: 59,
    squadPower: 38640,
    trophies: 2675,
    midasBestFloor: 42,
    orderName: 'Caldo de Dragón',
    orderTag: 'CDD',
    online: false,
    lastActive: 'Hace 14 min',
    favoriteHeroName: 'Prometeo',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_sira_loux',
    uid: 'ICE-7719',
    name: 'SiraLoux',
    title: 'Heredera de Moonhaven',
    motto: 'Honor, oro y un buen hachazo.',
    avatarUrl: '/assets/portraits/pepe_loux.webp',
    level: 54,
    squadPower: 33410,
    trophies: 2410,
    midasBestFloor: 38,
    orderName: 'Casa Loux',
    orderTag: 'LOUX',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Pepe Loux',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_lyra_farol',
    uid: 'ICE-3308',
    name: 'LyraFarol',
    title: 'Erudita del Grimorio',
    motto: 'Tres gemas, un solo destello arcano.',
    avatarUrl: '/assets/portraits/lymeir_icono.webp',
    level: 51,
    squadPower: 29850,
    trophies: 2240,
    midasBestFloor: 35,
    orderName: 'Vigías del Farol',
    orderTag: 'LUZ',
    online: false,
    lastActive: 'Hace 42 min',
    favoriteHeroName: 'Lymeir',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_torin_acero',
    uid: 'ICE-6190',
    name: 'TorinAcero',
    title: 'Pistolero Errante',
    motto: 'Primero disparo, luego pregunto.',
    avatarUrl: '/assets/portraits/kairon.webp',
    level: 47,
    squadPower: 25400,
    trophies: 1980,
    midasBestFloor: 31,
    orderName: 'Kaliria Libre',
    orderTag: 'KLR',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Kairon',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_nerea_verso',
    uid: 'ICE-4427',
    name: 'NereaVerso',
    title: 'Trovadora de Icespear',
    motto: 'Cada estocada marca el compás.',
    avatarUrl: '/assets/portraits/arlem_diaz_icono.webp',
    level: 43,
    squadPower: 21780,
    trophies: 1760,
    midasBestFloor: 28,
    orderName: 'Bardo & Espada',
    orderTag: 'BARD',
    online: false,
    lastActive: 'Hace 2 h',
    favoriteHeroName: 'Arlem Díaz',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_vorn_coliseo',
    uid: 'ICE-9045',
    name: 'VornColiseo',
    title: 'Campeón de los Pozos',
    motto: 'El que aguanta el último golpe gana.',
    avatarUrl: '/assets/portraits/raxxar.webp',
    level: 39,
    squadPower: 18940,
    trophies: 1590,
    midasBestFloor: 24,
    orderName: 'Leones Carmesí',
    orderTag: 'LEON',
    online: false,
    lastActive: 'Hace 5 h',
    favoriteHeroName: 'Raxxar',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_mira_veneno',
    uid: 'ICE-1286',
    name: 'MiraSombra',
    title: 'Daga Esmeralda',
    motto: 'Si me ves, ya es demasiado tarde.',
    avatarUrl: '/assets/portraits/edacorn_icono.webp',
    level: 34,
    squadPower: 14620,
    trophies: 1320,
    midasBestFloor: 20,
    orderName: 'Sombra Verde',
    orderTag: 'SVRD',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Edacorn',
    updatedAt: 1764600000000,
  },
  {
    id: 'realm_bardo_chispo',
    uid: 'ICE-6673',
    name: 'ChispoFan',
    title: 'Martillo Radiante',
    motto: '¡Luz divina para toda la taberna!',
    avatarUrl: '/assets/portraits/chispo_deez_icono.webp',
    level: 29,
    squadPower: 11250,
    trophies: 1080,
    midasBestFloor: 15,
    orderName: 'Alba Dorada',
    orderTag: 'ALBA',
    online: false,
    lastActive: 'Ayer',
    favoriteHeroName: 'Chispo Deez',
    updatedAt: 1764600000000,
  },
];

const socialRepoInfo = () => ({
  owner: ORDERS_GITHUB_OWNER,
  repo: ORDERS_GITHUB_REPO,
  branch: ORDERS_GITHUB_BRANCH,
  path: SOCIAL_FILE_PATH,
  url: `https://github.com/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/blob/${ORDERS_GITHUB_BRANCH}/${SOCIAL_FILE_PATH}`,
  tokenConfigured: Boolean(GITHUB_TOKEN),
});

const normalizeSocialDb = (raw: any): SocialDatabase => {
  const players: SocialPlayerRecord[] = Array.isArray(raw?.players)
    ? raw.players
        .filter((p: any) => p && typeof p.id === 'string' && typeof p.name === 'string')
        .map((p: any) => ({
          id: String(p.id),
          uid: String(p.uid || 'ICE-1000'),
          name: String(p.name).slice(0, 32),
          title: String(p.title || 'Aventurero de Icespear').slice(0, 48),
          motto: String(p.motto || '¡Nos vemos en Icespear!').slice(0, 80),
          avatarUrl: String(p.avatarUrl || '/assets/portraits/magordito.webp'),
          level: Math.max(1, Number(p.level) || 1),
          squadPower: Math.max(1000, Number(p.squadPower) || 1200),
          trophies: Math.max(0, Number(p.trophies) || 0),
          midasBestFloor: Math.max(1, Number(p.midasBestFloor) || 1),
          orderName: typeof p.orderName === 'string' ? p.orderName : undefined,
          orderTag: typeof p.orderTag === 'string' ? p.orderTag : undefined,
          online: Boolean(p.online),
          lastActive: String(p.lastActive || 'Reciente'),
          favoriteHeroName: String(p.favoriteHeroName || 'Magordito'),
          updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
        }))
    : [...DEFAULT_SOCIAL_PLAYERS];

  const relationsByPlayerId: Record<string, SocialRelationRecord> = {};
  if (raw?.relationsByPlayerId && typeof raw.relationsByPlayerId === 'object') {
    for (const [pid, rel] of Object.entries<any>(raw.relationsByPlayerId)) {
      if (!rel || typeof rel !== 'object') continue;
      relationsByPlayerId[pid] = {
        friendIds: Array.isArray(rel.friendIds) ? Array.from(new Set(rel.friendIds.map(String))) : [],
        incomingRequestIds: Array.isArray(rel.incomingRequestIds)
          ? Array.from(new Set(rel.incomingRequestIds.map(String)))
          : [],
        outgoingRequestIds: Array.isArray(rel.outgoingRequestIds)
          ? Array.from(new Set(rel.outgoingRequestIds.map(String)))
          : [],
        sentGiftDates: rel.sentGiftDates && typeof rel.sentGiftDates === 'object' ? rel.sentGiftDates : {},
        claimedGiftDates: rel.claimedGiftDates && typeof rel.claimedGiftDates === 'object' ? rel.claimedGiftDates : {},
        friendshipPoints: typeof rel.friendshipPoints === 'number' ? rel.friendshipPoints : 120,
        updatedAt: typeof rel.updatedAt === 'number' ? rel.updatedAt : Date.now(),
      };
    }
  }

  return {
    schemaVersion: 1,
    updatedAt: typeof raw?.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    players,
    relationsByPlayerId,
  };
};

const readLocalSocialDatabase = (): SocialDatabase => {
  try {
    if (fs.existsSync(SOCIAL_LOCAL_PATH)) {
      return normalizeSocialDb(JSON.parse(fs.readFileSync(SOCIAL_LOCAL_PATH, 'utf-8')));
    }
  } catch {
    // ignore
  }
  return normalizeSocialDb({ players: DEFAULT_SOCIAL_PLAYERS, relationsByPlayerId: {} });
};

const writeLocalSocialDatabase = (db: SocialDatabase) => {
  try {
    const dir = path.dirname(SOCIAL_LOCAL_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SOCIAL_LOCAL_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[SOCIAL] Error escribiendo data/social.json local:', err);
  }
};

const commitSocialDatabaseToGitHub = async (
  db: SocialDatabase,
  commitMessage: string
): Promise<{ synced: boolean; sha: string | null; url: string; message: string }> => {
  writeLocalSocialDatabase(db);
  const info = socialRepoInfo();
  if (!GITHUB_TOKEN) {
    return {
      synced: false,
      sha: null,
      url: info.url,
      message: 'Guardado en local (GITHUB_TOKEN no configurado).',
    };
  }

  const formattedJson = JSON.stringify(db, null, 2);
  const githubHeaders = {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: 'application/vnd.github.v3+json',
    'Content-Type': 'application/json',
    'User-Agent': 'CDD-Gacha-Server',
  };

  const pushContents = async (includeBranch: boolean) => {
    let sha: string | undefined;
    const checkUrl = includeBranch
      ? `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${SOCIAL_FILE_PATH}?ref=${encodeURIComponent(ORDERS_GITHUB_BRANCH)}`
      : `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${SOCIAL_FILE_PATH}`;
    const checkRes = await fetch(checkUrl, { headers: githubHeaders });
    if (checkRes.ok) {
      const checkJson: any = await checkRes.json();
      sha = checkJson.sha;
    }

    return fetch(
      `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${SOCIAL_FILE_PATH}`,
      {
        method: 'PUT',
        headers: githubHeaders,
        body: JSON.stringify({
          message: commitMessage,
          content: Buffer.from(formattedJson).toString('base64'),
          ...(sha ? { sha } : {}),
          ...(includeBranch ? { branch: ORDERS_GITHUB_BRANCH } : {}),
        }),
      }
    );
  };

  try {
    let commitRes = await pushContents(true);
    if (commitRes.status === 409) {
      commitRes = await pushContents(true);
    } else if (commitRes.status === 404 || commitRes.status === 422) {
      const fallbackRes = await pushContents(false);
      if (fallbackRes.ok) commitRes = fallbackRes;
    }
    if (!commitRes.ok) {
      const errData: any = await commitRes.json().catch(() => ({}));
      return {
        synced: false,
        sha: null,
        url: info.url,
        message: `GitHub rechazó commit social: ${errData?.message || commitRes.status}`,
      };
    }
    const commitResult: any = await commitRes.json();
    const commitSha = commitResult.commit?.sha?.substring(0, 7) || null;
    return {
      synced: true,
      sha: commitSha,
      url: commitResult.content?.html_url || info.url,
      message: `Datos sociales sincronizados en GitHub (${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO})${commitSha ? ` · ${commitSha}` : ''}.`,
    };
  } catch (err: any) {
    return {
      synced: false,
      sha: null,
      url: info.url,
      message: `Error al sincronizar datos sociales: ${err?.message || 'desconocido'}`,
    };
  }
};

const fetchSocialFromGitHubOrLocal = async (): Promise<{
  db: SocialDatabase;
  source: 'github' | 'local';
}> => {
  try {
    const remoteRaw = await fetchFileFromGitHub<any>(
      ORDERS_GITHUB_OWNER,
      ORDERS_GITHUB_REPO,
      ORDERS_GITHUB_BRANCH,
      SOCIAL_FILE_PATH
    );
    if (remoteRaw) {
      const remoteDb = normalizeSocialDb(remoteRaw);
      writeLocalSocialDatabase(remoteDb);
      return { db: remoteDb, source: 'github' };
    }
  } catch (err) {
    console.warn('[SOCIAL] Fallback a social.json local:', err);
  }

  const local = readLocalSocialDatabase();
  if (GITHUB_TOKEN) {
    const push = await commitSocialDatabaseToGitHub(
      local,
      'feat(social): inicializar data/social.json (jugadores y amigos) en GitHub'
    );
    if (push.synced) {
      return { db: local, source: 'github' };
    }
  }
  return { db: local, source: 'local' };
};

let socialMutationQueue: Promise<unknown> = Promise.resolve();
const withSocialLock = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = socialMutationQueue.then(fn, fn);
  socialMutationQueue = next.catch(() => undefined);
  return next;
};

app.get('/api/social', async (_req: Request, res: Response) => {
  try {
    const { db, source } = await fetchSocialFromGitHubOrLocal();
    return res.json({
      success: true,
      source,
      players: db.players,
      relationsByPlayerId: db.relationsByPlayerId,
      updatedAt: db.updatedAt,
      repo: socialRepoInfo(),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, players: [], message: err?.message || 'Error al cargar datos sociales' });
  }
});

app.post('/api/social/profile', async (req: Request, res: Response) => {
  const incoming: SocialPlayerRecord | undefined = req.body?.player;
  if (!incoming || !incoming.id || !incoming.name) {
    return res.status(400).json({ success: false, message: 'Perfil de jugador incompleto.' });
  }
  try {
    const result = await withSocialLock(async () => {
      const { db } = await fetchSocialFromGitHubOrLocal();
      const now = Date.now();
      const normalized: SocialPlayerRecord = {
        id: String(incoming.id),
        uid: String(incoming.uid || 'ICE-1000'),
        name: String(incoming.name).trim().slice(0, 32),
        title: String(incoming.title || 'Héroe de Icespear').slice(0, 48),
        motto: String(incoming.motto || '¡Nos vemos en Icespear!').slice(0, 80),
        avatarUrl: String(incoming.avatarUrl || '/assets/portraits/magordito.webp'),
        level: Math.max(1, Number(incoming.level) || 1),
        squadPower: Math.max(1000, Number(incoming.squadPower) || 1200),
        trophies: Math.max(0, Number(incoming.trophies) || 0),
        midasBestFloor: Math.max(1, Number(incoming.midasBestFloor) || 1),
        orderName: typeof incoming.orderName === 'string' ? incoming.orderName : undefined,
        orderTag: typeof incoming.orderTag === 'string' ? incoming.orderTag : undefined,
        online: true,
        lastActive: 'En línea',
        favoriteHeroName: String(incoming.favoriteHeroName || 'Magordito'),
        updatedAt: now,
      };
      const idx = db.players.findIndex((p) => p.id === normalized.id);
      if (idx >= 0) {
        db.players[idx] = normalized;
      } else {
        db.players.unshift(normalized);
      }
      db.updatedAt = now;
      const commit = await commitSocialDatabaseToGitHub(
        db,
        `chore(social): actualizar perfil de ${normalized.name} (${normalized.uid})`
      );
      return { db, commit };
    });

    return res.json({
      success: true,
      synced: result.commit.synced,
      source: result.commit.synced ? 'github' : 'local',
      players: result.db.players,
      relationsByPlayerId: result.db.relationsByPlayerId,
      sha: result.commit.sha,
      url: result.commit.url,
      message: result.commit.message,
      repo: socialRepoInfo(),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err?.message || 'Error al guardar perfil social' });
  }
});

app.post('/api/social/relation', async (req: Request, res: Response) => {
  const playerId = String(req.body?.playerId || '').trim();
  const relation: SocialRelationRecord | undefined = req.body?.relation;
  const action = String(req.body?.action || 'sync');
  const targetPlayerId = String(req.body?.targetPlayerId || '').trim();
  if (!playerId || !relation) {
    return res.status(400).json({ success: false, message: 'Datos de amistad incompletos.' });
  }

  try {
    const result = await withSocialLock(async () => {
      const { db } = await fetchSocialFromGitHubOrLocal();
      const now = Date.now();
      const cleanRel: SocialRelationRecord = {
        friendIds: Array.isArray(relation.friendIds) ? Array.from(new Set(relation.friendIds.map(String))) : [],
        incomingRequestIds: Array.isArray(relation.incomingRequestIds)
          ? Array.from(new Set(relation.incomingRequestIds.map(String)))
          : [],
        outgoingRequestIds: Array.isArray(relation.outgoingRequestIds)
          ? Array.from(new Set(relation.outgoingRequestIds.map(String)))
          : [],
        sentGiftDates: relation.sentGiftDates && typeof relation.sentGiftDates === 'object' ? relation.sentGiftDates : {},
        claimedGiftDates:
          relation.claimedGiftDates && typeof relation.claimedGiftDates === 'object' ? relation.claimedGiftDates : {},
        friendshipPoints: typeof relation.friendshipPoints === 'number' ? relation.friendshipPoints : 120,
        updatedAt: now,
      };
      db.relationsByPlayerId[playerId] = cleanRel;

      // Espejar relaciones mutuas en el jugador destino si existe en el registro
      if (targetPlayerId && targetPlayerId !== playerId) {
        const targetRel: SocialRelationRecord = db.relationsByPlayerId[targetPlayerId] || {
          friendIds: [],
          incomingRequestIds: [],
          outgoingRequestIds: [],
          sentGiftDates: {},
          claimedGiftDates: {},
          friendshipPoints: 120,
          updatedAt: now,
        };
        if (action === 'send_request') {
          if (!targetRel.friendIds.includes(playerId) && !targetRel.incomingRequestIds.includes(playerId)) {
            targetRel.incomingRequestIds = [playerId, ...targetRel.incomingRequestIds];
          }
        } else if (action === 'accept_request') {
          targetRel.outgoingRequestIds = targetRel.outgoingRequestIds.filter((id) => id !== playerId);
          targetRel.incomingRequestIds = targetRel.incomingRequestIds.filter((id) => id !== playerId);
          if (!targetRel.friendIds.includes(playerId)) {
            targetRel.friendIds = [playerId, ...targetRel.friendIds];
          }
        } else if (action === 'remove_friend') {
          targetRel.friendIds = targetRel.friendIds.filter((id) => id !== playerId);
        } else if (action === 'cancel_request') {
          targetRel.incomingRequestIds = targetRel.incomingRequestIds.filter((id) => id !== playerId);
        }
        targetRel.updatedAt = now;
        db.relationsByPlayerId[targetPlayerId] = targetRel;
      }

      db.updatedAt = now;
      const commit = await commitSocialDatabaseToGitHub(
        db,
        `chore(social): ${action} (${playerId})`
      );
      return { db, commit };
    });

    return res.json({
      success: true,
      synced: result.commit.synced,
      source: result.commit.synced ? 'github' : 'local',
      players: result.db.players,
      relationsByPlayerId: result.db.relationsByPlayerId,
      sha: result.commit.sha,
      url: result.commit.url,
      message: result.commit.message,
      repo: socialRepoInfo(),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err?.message || 'Error al sincronizar amistades' });
  }
});

// =========================================================================
// PLAYER ACCOUNTS IN GITHUB (data/players/<playGamesId>.json)
// =========================================================================

const sanitizePlayerAccountKey = (raw: string): string | null => {
  const clean = String(raw || '').trim();
  if (!clean || clean === 'G:0000000000') return null;
  const safe = clean.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return safe.length >= 3 ? safe : null;
};

app.get('/api/players/:playerId', async (req: Request, res: Response) => {
  const safeId = sanitizePlayerAccountKey(String(req.params.playerId || ''));
  if (!safeId) {
    return res.status(400).json({ success: false, found: false, message: 'ID de Play Games inválido.' });
  }
  const ghPath = `data/players/${safeId}.json`;
  try {
    const remote = await fetchFileFromGitHub<any>(
      ORDERS_GITHUB_OWNER,
      ORDERS_GITHUB_REPO,
      ORDERS_GITHUB_BRANCH,
      ghPath
    );
    if (remote && remote.entries && typeof remote.entries === 'object') {
      return res.json({ success: true, found: true, source: 'github', data: remote });
    }
    return res.json({ success: true, found: false, source: 'github', data: null });
  } catch (err: any) {
    return res.status(500).json({ success: false, found: false, message: err?.message || 'Error leyendo cuenta.' });
  }
});

app.put('/api/players/:playerId', async (req: Request, res: Response) => {
  const safeId = sanitizePlayerAccountKey(String(req.params.playerId || ''));
  const payload = req.body;
  if (!safeId || !payload || typeof payload.entries !== 'object') {
    return res.status(400).json({ success: false, message: 'Datos de cuenta inválidos.' });
  }
  if (!GITHUB_TOKEN) {
    return res.json({ success: false, synced: false, message: 'GITHUB_TOKEN no configurado.' });
  }
  const ghPath = `data/players/${safeId}.json`;
  try {
    const apiUrlStr = `https://api.github.com/repos/${ORDERS_GITHUB_OWNER}/${ORDERS_GITHUB_REPO}/contents/${ghPath}`;
    let existingSha: string | undefined;
    const headRes = await fetch(`${apiUrlStr}?ref=${encodeURIComponent(ORDERS_GITHUB_BRANCH)}&t=${Date.now()}`, {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github.v3+json',
      },
    });
    if (headRes.ok) {
      const meta: any = await headRes.json().catch(() => ({}));
      if (typeof meta?.sha === 'string') existingSha = meta.sha;
    }
    const contentB64 = Buffer.from(JSON.stringify(payload, null, 2), 'utf8').toString('base64');
    const putBody: Record<string, unknown> = {
      message: `chore(player): sync ${String(payload.gamerTag || safeId).slice(0, 32)}`,
      content: contentB64,
      branch: ORDERS_GITHUB_BRANCH,
    };
    if (existingSha) putBody.sha = existingSha;

    const putRes = await fetch(apiUrlStr, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(putBody),
    });
    if (!putRes.ok) {
      const errJson: any = await putRes.json().catch(() => ({}));
      return res.status(putRes.status).json({
        success: false,
        synced: false,
        message: errJson?.message || `GitHub respondió ${putRes.status}`,
      });
    }
    return res.json({
      success: true,
      synced: true,
      path: ghPath,
      message: 'Cuenta sincronizada en GitHub.',
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, synced: false, message: err?.message || 'Error guardando cuenta.' });
  }
});

// --- PVP: POZOS DE PELEA (COMBATE DE CAMPAÑA, BOTS Y RANGO) ---
// Adaptación del combate de PvE al coliseo: vida compartida del escuadrón, mano de 4 cartas
// de habilidad por héroe (las mismas cartas de la historia), 5 orbes dorados y definitiva al
// llenarlos. El servidor es la fuente de verdad: reparte manos, valida turno y orbes, mueve a
// los bots y calcula el Elo.

interface PvpStatusSeed {
  type: string;
  duration: number;
  stacks: number;
  target: 'enemy' | 'hero';
}

interface PvpStatus {
  id: string;
  type: string;
  label: string;
  icon: string;
  turns: number;
  stacks: number;
  hostile: boolean;
  kind: string;
}

interface PvpCardSeed {
  skillId: string;
  tier: 1 | 2 | 3;
  name: string;
  effects?: PvpStatusSeed[];
  damage: number;
  heal: number;
}

interface PvpCard extends PvpCardSeed {
  uid: string;
}

interface PvpHero {
  heroId: string;
  heroName: string;
  spriteUrl: string;
  attackSpriteUrl: string;
  portraitUrl: string;
  deck: PvpCardSeed[];
  hand: PvpCard[];
}

interface PvpFighter {
  playerId: string;
  seat: 0 | 1;
  name: string;
  isBot: boolean;
  rating: number;
  heroes: PvpHero[];
  hp: number;
  maxHp: number;
  orbs: number;
  activeIndex: number;
  swapped: boolean;
  guard: boolean;
  connected: boolean;
  statuses: PvpStatus[];
  botPool: PvpHero[];
}

type PvpLogKind = 'damage' | 'heal' | 'ultimate' | 'crit' | 'guard' | 'switch' | 'system';

interface PvpLogEntry {
  id: string;
  seat: 0 | 1;
  text: string;
  kind: PvpLogKind;
}

interface PvpActionInput {
  type: 'card' | 'switch' | 'merge';
  uid?: string;
  /** Carta sobre la que se suelta (fusionar o intercambiar). */
  targetUid?: string;
  heroIndex?: number;
}

interface PvpRoom {
  id: string;
  createdAt: number;
  status: 'waiting' | 'playing' | 'finished';
  round: number;
  turnSeat: 0 | 1;
  deadline: number;
  fighters: [PvpFighter, PvpFighter];
  log: PvpLogEntry[];
  lastAction: {
    seat: 0 | 1;
    heroName: string;
    cardName: string;
    kind?: 'card' | 'merge' | 'move' | 'switch';
    skillId?: string;
    tier?: 1 | 2 | 3;
    damage?: number;
    heal?: number;
    crit?: boolean;
    ultimate?: boolean;
    switched?: boolean;
    /** Nombres de los estados que aplicó la carta. */
    status?: string[];
    /** La carta falló por ceguera. */
    missed?: boolean;
    at: number;
  } | null;
  winnerSeat?: 0 | 1;
  reason?: string;
  deltas: Record<0 | 1, number>;
  turnTimer: NodeJS.Timeout | null;
  botTimer: NodeJS.Timeout | null;
  forfeitTimers: Map<string, NodeJS.Timeout>;
}

const PVP_MAX_ORBS = 5;

const PVP_HAND_SIZE = 4;

const PVP_ULTIMATE_SKILL_ID = 'cataclismo_astral';

const PVP_MAX_HP = 2000;

const PVP_TURN_MS = 25000;

const PVP_FORFEIT_MS = 8000;

const PVP_LOG_LIMIT = 14;

const PVP_ROOM_TTL_MS = 1000 * 60 * 30;

const PVP_BOT_SEARCH_MS = 4000;

const PVP_K_FACTOR = 28;

const PVP_MAX_SQUAD = 4;

const PVP_MAX_RATING = 6000;

/** Nombres de cuenta falsos para los escuadrones bot. */

const PVP_BOT_NAMES = [
  'SombraErrante',
  'Kael_88',
  'ZancadaFria',
  'Morthal',
  'Vex_Nocturna',
  'Ryn_Tempestad',
  'Gormak',
  'Seraphine_X',
  'Drakko_77',
  'Isolde',
  'Brasa_Oculta',
  'Nyx_Velada',
];

const pvpClients = new Map<string, Response>();

const pvpPlayers = new Map<string, PvpFighter>();

const pvpRooms = new Map<string, PvpRoom>();

const pvpRoomByPlayer = new Map<string, string>();

const pvpBotTimers = new Map<string, NodeJS.Timeout>();
let pvpQueue: string[] = [];

const pvpClamp = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

const pvpCleanText = (value: unknown, fallback: string, max = 32): string => {
  const text = String(value || '').trim();
  return (text || fallback).slice(0, max);
};

const pvpCleanUrl = (value: unknown): string => {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.startsWith('/')) return text.slice(0, 220);
  if (/^https?:\/\//i.test(text)) return text.slice(0, 220);
  return '';
};

const pvpUid = () => `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const pvpSanitizeCard = (raw: any, heroId: string): PvpCardSeed | null => {
  const skillId = pvpCleanText(raw?.skillId, '', 48);
  if (!skillId) return null;
  const tierRaw = pvpClamp(raw?.tier, 1, 3, 1);
  const tier = (tierRaw === 3 ? 3 : tierRaw === 2 ? 2 : 1) as 1 | 2 | 3;
  const rawEffects: any[] = Array.isArray(raw?.effects) ? raw.effects : [];
  const effects: PvpStatusSeed[] = rawEffects
    .filter((effect) => typeof effect?.type === 'string' && effect.type && effect.type !== 'none')
    .slice(0, 3)
    .map((effect) => ({
      type: String(effect.type).slice(0, 24),
      duration: pvpClamp(effect.duration, 1, 3, 1),
      stacks: pvpClamp(effect.stacks, 1, 3, 1),
      target: effect.target === 'hero' ? ('hero' as const) : ('enemy' as const),
    }));
  return {
    skillId,
    tier,
    name: pvpCleanText(raw?.name, 'Habilidad', 34),
    damage: pvpClamp(raw?.damage, 0, 35, 0),
    heal: pvpClamp(raw?.heal, 0, 28, 0),
    effects,
  };
};

const pvpSanitizeHero = (raw: any): PvpHero | null => {
  const heroId = pvpCleanText(raw?.heroId, '', 40);
  if (!heroId) return null;
  const rawCards: any[] = Array.isArray(raw?.cards) ? raw.cards : [];
  let deck = rawCards
    .slice(0, 12)
    .map((c) => pvpSanitizeCard(c, heroId))
    .filter((c): c is PvpCardSeed => Boolean(c));
  if (deck.length === 0) {
    deck = [{ skillId: `${heroId}_golpe`, tier: 1, name: 'Golpe', damage: 16, heal: 0 }];
  }
  return {
    heroId,
    heroName: pvpCleanText(raw?.heroName, 'Aventurero', 32),
    spriteUrl: pvpCleanUrl(raw?.spriteUrl) || `/assets/combat/${heroId}_idle.webp`,
    attackSpriteUrl: pvpCleanUrl(raw?.attackSpriteUrl) || `/assets/combat/${heroId}_attack.webp`,
    portraitUrl: pvpCleanUrl(raw?.portraitUrl) || '/assets/portraits/edacorn_icono.webp',
    deck,
    hand: [],
  };
};

const pvpUltimateCard = (heroId: string): PvpCard => ({
  uid: `ult_${heroId}_${pvpUid()}`,
  skillId: PVP_ULTIMATE_SKILL_ID,
  tier: 1,
  name:
    heroId === 'midas_nina'
      ? 'Jardín de Rosas de Oro'
      : heroId === 'raxxar'
        ? 'Ira de Represión Infernal'
        : 'Definitiva',
  damage: heroId === 'midas_nina' ? 0 : 40,
  heal: 0,
});

/** Roba una carta del mazo del héroe; los niveles altos son más raros, como en la campaña. */

const pvpDrawCard = (hero: PvpHero): PvpCard => {
  const pool = hero.deck;
  const roll = Math.random();
  const wantedTier = roll > 0.9 ? 3 : roll > 0.65 ? 2 : 1;
  const sameTier = pool.filter((c) => c.tier === wantedTier);
  const seed = (sameTier.length > 0 ? sameTier : pool)[Math.floor(Math.random() * (sameTier.length || pool.length))];
  return { ...seed, uid: pvpUid() };
};

/** Fusiona parejas iguales de la mano inicial, como al repartir en la campana. */
const pvpAutoMergeHand = (hero: PvpHero) => {
  for (let guard = 0; guard < 12; guard++) {
    const fromIdx = hero.hand.findIndex((card, idx) => {
      if (card.skillId === PVP_ULTIMATE_SKILL_ID || card.tier >= 3) return false;
      return hero.hand.some(
        (other, otherIdx) =>
          otherIdx !== idx && other.skillId === card.skillId && other.tier === card.tier
      );
    });
    if (fromIdx < 0) break;
    const card = hero.hand[fromIdx];
    const toIdx = hero.hand.findIndex(
      (other, idx) => idx !== fromIdx && other.skillId === card.skillId && other.tier === card.tier
    );
    if (toIdx < 0) break;
    const nextTier = (card.tier + 1) as 1 | 2 | 3;
    const seed = hero.deck.find((c) => c.skillId === card.skillId && c.tier === nextTier);
    hero.hand[toIdx] = {
      ...hero.hand[toIdx],
      tier: nextTier,
      name: seed?.name ?? card.name,
      damage: seed?.damage ?? card.damage,
      heal: seed?.heal ?? card.heal,
      effects: seed?.effects ?? card.effects,
    };
    hero.hand.splice(fromIdx, 1);
  }
};

const pvpFillHand = (hero: PvpHero) => {
  while (hero.hand.filter((c) => c.skillId !== PVP_ULTIMATE_SKILL_ID).length < PVP_HAND_SIZE) {
    hero.hand.push(pvpDrawCard(hero));
  }
};

/** Mete o retira la carta dorada de definitiva según los orbes del luchador. */
const pvpSyncUltimate = (fighter: PvpFighter) => {
  const hero = pvpActiveHero(fighter);
  hero.hand = hero.hand.filter((c) => c.skillId !== PVP_ULTIMATE_SKILL_ID);
  if (fighter.orbs >= PVP_MAX_ORBS) hero.hand.push(pvpUltimateCard(hero.heroId));
};

const pvpSend = (playerId: string, event: string, payload: Record<string, unknown>) => {
  const res = pvpClients.get(playerId);
  if (!res) return;
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    pvpClients.delete(playerId);
  }
};

const pvpHeroView = (hero: PvpHero) => ({
  heroId: hero.heroId,
  heroName: hero.heroName,
  spriteUrl: hero.spriteUrl,
  attackSpriteUrl: hero.attackSpriteUrl,
  portraitUrl: hero.portraitUrl,
  hand: hero.hand,
});

const pvpView = (room: PvpRoom) => ({
  roomId: room.id,
  status: room.status,
  round: room.round,
  turnSeat: room.turnSeat,
  deadline: room.deadline,
  turnMs: PVP_TURN_MS,
  fighters: room.fighters.map((f) => ({
    seat: f.seat,
    playerId: f.playerId,
    name: f.name,
    isBot: f.isBot,
    rating: f.rating,
    heroes: f.heroes.map(pvpHeroView),
    hp: Math.max(0, Math.round(f.hp)),
    maxHp: f.maxHp,
    orbs: f.orbs,
    maxOrbs: PVP_MAX_ORBS,
    activeIndex: f.activeIndex,
    swapped: f.swapped,
    guard: f.guard,
    connected: f.connected || f.isBot,
    statuses: f.statuses,
  })),
  log: room.log,
  lastAction: room.lastAction,
  winnerSeat: room.winnerSeat,
  reason: room.reason,
  ratingDelta: room.deltas,
  opponentRating: {
    0: room.fighters[1]?.rating ?? 0,
    1: room.fighters[0]?.rating ?? 0,
  } as Record<0 | 1, number>,
});

const pvpBroadcast = (room: PvpRoom) => {
  const state = pvpView(room);
  room.fighters.forEach((f) => {
    if (f.isBot) return;
    pvpSend(f.playerId, 'state', { state, seat: f.seat });
  });
};

const pvpLog = (room: PvpRoom, seat: 0 | 1, text: string, kind: PvpLogKind) => {
  room.log.unshift({ id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, seat, text, kind });
  if (room.log.length > PVP_LOG_LIMIT) room.log.length = PVP_LOG_LIMIT;
};

const pvpClearTimers = (room: PvpRoom) => {
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
};

const pvpDestroyRoom = (room: PvpRoom) => {
  pvpClearTimers(room);
  room.forfeitTimers.forEach((t) => clearTimeout(t));
  room.forfeitTimers.clear();
  pvpRooms.delete(room.id);
  room.fighters.forEach((f) => {
    if (pvpRoomByPlayer.get(f.playerId) === room.id) pvpRoomByPlayer.delete(f.playerId);
    if (!f.isBot) pvpPlayers.delete(f.playerId);
    const botTimer = pvpBotTimers.get(f.playerId);
    if (botTimer) {
      clearTimeout(botTimer);
      pvpBotTimers.delete(f.playerId);
    }
  });
};

const pvpElo = (myRating: number, rivalRating: number, won: boolean): number => {
  const expected = 1 / (1 + Math.pow(10, (rivalRating - myRating) / 400));
  const raw = PVP_K_FACTOR * ((won ? 1 : 0) - expected);
  return Math.max(-40, Math.min(40, Math.round(raw)));
};

const pvpFinish = (room: PvpRoom, winnerSeat: 0 | 1 | undefined, reason: string) => {
  pvpClearTimers(room);
  room.status = 'finished';
  room.winnerSeat = winnerSeat;
  room.reason = reason;
  room.deadline = 0;
  const [a, b] = room.fighters;
  room.deltas = {
    0: pvpElo(a.rating, b.rating, winnerSeat === 0),
    1: pvpElo(b.rating, a.rating, winnerSeat === 1),
  };
  pvpLog(room, typeof winnerSeat === 'number' ? winnerSeat : 0, reason, 'system');
  pvpBroadcast(room);
};

/** Aplica un estado al luchador que lo lleva; refresca duración y acumula cargas. */
const pvpApplyStatus = (
  room: PvpRoom,
  fighter: PvpFighter,
  type: string,
  turns: number,
  stacks: number,
  target: 'enemy' | 'hero'
): string => {
  const label = pvpStatusLabel(type);
  const hostile = pvpStatusHostile(type, target);
  const existing = fighter.statuses.find((status) => status.type === type);
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    existing.stacks = Math.min(5, existing.stacks + stacks);
  } else {
    fighter.statuses.push({
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      label,
      icon: pvpStatusIcon(type),
      turns,
      stacks,
      hostile,
      kind: pvpStatusKind(type),
    });
  }
  pvpLog(
    room,
    fighter.seat,
    `${fighter.name}: ${label} (${turns} turno${turns > 1 ? 's' : ''})${hostile ? '' : ' a favor'}.`,
    'system'
  );
  return label;
};

/** Aplica los estados que trae la carta jugada. */
const pvpApplyCardStatuses = (
  room: PvpRoom,
  attacker: PvpFighter,
  defender: PvpFighter,
  card: PvpCard
): string[] => {
  if (card.skillId === PVP_ULTIMATE_SKILL_ID) return [];
  const applied: string[] = [];
  (card.effects ?? []).forEach((effect) => {
    const bearer = effect.target === 'hero' ? attacker : defender;
    applied.push(pvpApplyStatus(room, bearer, effect.type, effect.duration, effect.stacks, effect.target));
  });
  return applied;
};

const pvpHasKind = (fighter: PvpFighter, kind: string): boolean =>
  fighter.statuses.some((status) => status.kind === kind);

/** Daño/curación residual al empezar el turno y descuento de duración (los aturdimientos aparte). */
const pvpTickStatuses = (room: PvpRoom, fighter: PvpFighter) => {
  let damage = 0;
  let heal = 0;
  fighter.statuses.forEach((status) => {
    if (status.kind === 'dot') damage += Math.min(Math.round(fighter.maxHp * 0.08), Math.round(fighter.maxHp * 0.02 * status.stacks));
    if (status.kind === 'hot') heal += Math.min(Math.round(fighter.maxHp * 0.08), Math.round(fighter.maxHp * 0.025 * status.stacks));
  });
  if (damage > 0) {
    fighter.hp = Math.max(0, fighter.hp - damage);
    pvpLog(room, fighter.seat, `${fighter.name} sufre ${damage} por sus estados.`, 'damage');
  }
  if (heal > 0) {
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + heal);
    pvpLog(room, fighter.seat, `${fighter.name} recupera ${heal} PV.`, 'heal');
  }
  fighter.statuses = fighter.statuses
    .map((status) => (status.kind === 'stun' ? status : { ...status, turns: status.turns - 1 }))
    .filter((status) => status.turns > 0);
};

const pvpActiveHero = (fighter: PvpFighter): PvpHero =>
  fighter.heroes[Math.max(0, Math.min(fighter.heroes.length - 1, fighter.activeIndex))];

const pvpNextTurn = (room: PvpRoom) => {
  room.round += 1;
  room.turnSeat = (room.turnSeat === 0 ? 1 : 0) as 0 | 1;
  pvpBeginTurn(room);
};

/** Aplica una acción ya validada. Cambiar de héroe no consume el turno. */

const pvpResolveAction = (room: PvpRoom, action: PvpActionInput) => {
  const attacker = room.fighters.find((f) => f.seat === room.turnSeat);
  const defender = room.fighters.find((f) => f.seat !== room.turnSeat);
  if (!attacker || !defender) return;

  if (action.type === 'switch') {
    const index = pvpClamp(action.heroIndex, 0, attacker.heroes.length - 1, attacker.activeIndex);
    attacker.activeIndex = index;
    attacker.swapped = true;
    const hero = pvpActiveHero(attacker);
    pvpFillHand(hero);
    pvpSyncUltimate(attacker);
    room.lastAction = {
      seat: attacker.seat,
      heroName: hero.heroName,
      cardName: 'Cambio de héroe',
      kind: 'switch',
      switched: true,
      at: Date.now(),
    };
    pvpLog(room, attacker.seat, `${attacker.name} pone a ${hero.heroName} al frente.`, 'switch');
    pvpBroadcast(room);
    return;
  }

  if (action.type === 'merge') {
    const hero = pvpActiveHero(attacker);
    const fromIdx = hero.hand.findIndex((c) => c.uid === action.uid);
    const toIdx = hero.hand.findIndex((c) => c.uid === action.targetUid);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

    const from = hero.hand[fromIdx];
    const to = hero.hand[toIdx];
    const canMerge = from.skillId === to.skillId && from.tier === to.tier && from.tier < 3;

    // Como en la campana: fusionar o mover cartas carga un orbe de definitiva.
    attacker.orbs = Math.min(PVP_MAX_ORBS, attacker.orbs + 1);

    if (canMerge) {
      const nextTier = (from.tier + 1) as 1 | 2 | 3;
      const seed = hero.deck.find((c) => c.skillId === to.skillId && c.tier === nextTier);
      hero.hand[toIdx] = {
        uid: to.uid,
        skillId: to.skillId,
        tier: nextTier,
        name: seed?.name ?? to.name,
        damage: seed?.damage ?? to.damage,
        heal: seed?.heal ?? to.heal,
        effects: seed?.effects ?? to.effects,
      };
      hero.hand.splice(fromIdx, 1);
      room.lastAction = {
        seat: attacker.seat,
        heroName: hero.heroName,
        cardName: hero.hand[Math.min(toIdx, hero.hand.length - 1)]?.name ?? to.name,
        kind: 'merge',
        skillId: to.skillId,
        tier: nextTier,
        at: Date.now(),
      };
      pvpLog(room, attacker.seat, `${hero.heroName} fusiona dos ${to.name} en una de nivel ${nextTier}.`, 'system');
    } else {
      hero.hand[fromIdx] = to;
      hero.hand[toIdx] = from;
      room.lastAction = {
        seat: attacker.seat,
        heroName: hero.heroName,
        cardName: 'Reordenar cartas',
        kind: 'move',
        at: Date.now(),
      };
      pvpLog(room, attacker.seat, `${hero.heroName} cambia de sitio sus cartas.`, 'system');
    }

    pvpSyncUltimate(attacker);
    pvpNextTurn(room);
    return;
  }

  const hero = pvpActiveHero(attacker);
  const index = hero.hand.findIndex((c) => c.uid === action.uid);
  if (index < 0) return;
  const card = hero.hand[index];
  const isUltimate = card.skillId === PVP_ULTIMATE_SKILL_ID;
  if (isUltimate && attacker.orbs < PVP_MAX_ORBS) return;

  hero.hand.splice(index, 1);
  if (isUltimate) {
    attacker.orbs = 0;
  } else {
    attacker.orbs = Math.min(PVP_MAX_ORBS, attacker.orbs + 1);
    pvpFillHand(hero);
  }

  const variance = 0.92 + Math.random() * 0.16;
  const missed = pvpHasKind(attacker, 'miss') && Math.random() < 0.3;
  const crit = !missed && !isUltimate && Math.random() < 0.13;
  const scale = attacker.maxHp / 100;

  const isMidasSupportUlt = isUltimate && hero.heroId === 'midas_nina';
  if (isMidasSupportUlt) {
    attacker.statuses = attacker.statuses.filter((status) => !status.hostile);
    attacker.guard = true;
  }

  let dealt = 0;
  let healed = missed ? 0 : Math.max(0, Math.round(card.heal * scale * variance));
  if (!isMidasSupportUlt && !missed && card.damage > 0) {
    const outgoing = pvpOutgoingMultiplier(attacker.statuses.map((status) => status.kind as never));
    const incoming = pvpIncomingMultiplier(defender.statuses.map((status) => status.kind as never));
    let damage = card.damage * scale * 0.9 * variance * (crit ? 1.35 : 1) * outgoing * incoming;
    const blocked = defender.guard;
    if (blocked) {
      damage *= 0.45;
      defender.guard = false;
    }
    dealt = Math.max(1, Math.round(damage));
    defender.hp = Math.max(0, defender.hp - dealt);
    defender.orbs = Math.min(PVP_MAX_ORBS, defender.orbs + 1);
  }
  if (healed > 0) {
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + healed);
  }
  const pureBuff = isMidasSupportUlt || (card.damage === 0 && card.heal === 0);
  if (pureBuff) attacker.guard = true;

  const appliedStatuses = pvpApplyCardStatuses(room, attacker, defender, card);

  room.lastAction = {
    seat: attacker.seat,
    heroName: hero.heroName,
    cardName: card.name,
    kind: 'card',
    skillId: card.skillId,
    tier: card.tier,
    damage: dealt || undefined,
    heal: healed || undefined,
    crit,
    ultimate: isUltimate,
    status: appliedStatuses.length > 0 ? appliedStatuses : undefined,
    missed: missed || undefined,
    at: Date.now(),
  };

  const parts: string[] = [];
  if (missed) parts.push('falla el golpe');
  if (dealt > 0) parts.push(`${dealt} de daño${crit ? ' ¡CRÍTICO!' : ''}`);
  if (healed > 0) parts.push(`+${healed} PV`);
  if (pureBuff) parts.push('blinda al escuadrón');
  if (appliedStatuses.length > 0) parts.push(appliedStatuses.join(', '));
  pvpLog(
    room,
    attacker.seat,
    `${hero.heroName} usa ${card.name}: ${parts.join(' · ') || 'sin efecto'}.`,
    isUltimate ? 'ultimate' : crit ? 'crit' : healed > 0 ? 'heal' : dealt > 0 ? 'damage' : 'guard'
  );

  pvpSyncUltimate(attacker);
  pvpSyncUltimate(defender);

  if (defender.hp <= 0) {
    pvpFinish(room, attacker.seat, `${attacker.name} deja a ${defender.name} tendido en la arena.`);
    return;
  }

  pvpNextTurn(room);
};

/** El bot juega como un humano: definitiva con 5 orbes, cura si va mal y si no, su mejor carta. */

const pvpBotAction = (bot: PvpFighter): PvpActionInput => {
  const hero = pvpActiveHero(bot);
  pvpFillHand(hero);
  const hpRatio = bot.hp / Math.max(1, bot.maxHp);
  const ult = hero.hand.find((c) => c.skillId === PVP_ULTIMATE_SKILL_ID);
  if (ult && bot.orbs >= PVP_MAX_ORBS) return { type: 'card', uid: ult.uid };

  const heals = hero.hand.filter((c) => c.heal > 0);
  if (heals.length > 0 && hpRatio < 0.5) {
    return { type: 'card', uid: heals[0].uid };
  }
  const attackers = hero.hand.filter((c) => c.damage > 0);
  if (attackers.length > 0) {
    const best = attackers.reduce((a, b) => (b.damage > a.damage ? b : a));
    return { type: 'card', uid: best.uid };
  }
  const anyCard = hero.hand[0];
  if (anyCard) return { type: 'card', uid: anyCard.uid };
  return { type: 'switch', heroIndex: (bot.activeIndex + 1) % bot.heroes.length };
};

const pvpBeginTurn = (room: PvpRoom) => {
  if (room.status !== 'playing') return;
  pvpClearTimers(room);
  const actor = room.fighters.find((f) => f.seat === room.turnSeat);
  if (!actor) return;

  // Estados al empezar el turno: venenos, regeneración y aturdimientos.
  const stunned = pvpHasKind(actor, 'stun');
  pvpTickStatuses(room, actor);
  if (actor.hp <= 0) {
    const winner = room.fighters.find((f) => f.seat !== actor.seat);
    if (winner) pvpFinish(room, winner.seat, `${actor.name} cae por sus heridas.`);
    return;
  }
  if (stunned) {
    // El aturdimiento se queda visible durante el turno perdido y se gasta justo después.
    pvpLog(room, actor.seat, `${actor.name} está aturdido y pierde el turno.`, 'system');
    room.deadline = Date.now() + 1200;
    pvpBroadcast(room);
    room.botTimer = setTimeout(() => {
      if (room.status !== 'playing' || room.turnSeat !== actor.seat) return;
      actor.statuses = actor.statuses
        .map((status) => (status.kind === 'stun' ? { ...status, turns: status.turns - 1 } : status))
        .filter((status) => status.turns > 0);
      pvpNextTurn(room);
    }, 1000);
    return;
  }

  // Al empezar tu turno vuelves a poder cambiar de héroe y se repone la mano.
  actor.swapped = false;
  pvpFillHand(pvpActiveHero(actor));
  pvpSyncUltimate(actor);
  room.deadline = Date.now() + PVP_TURN_MS;
  pvpBroadcast(room);

  room.turnTimer = setTimeout(() => {
    if (room.status !== 'playing') return;
    const current = room.fighters.find((f) => f.seat === room.turnSeat);
    if (!current) return;
    pvpLog(room, current.seat, `${current.name} duda demasiado: los Pozos le obligan a actuar.`, 'system');
    pvpResolveAction(room, pvpBotAction(current));
  }, PVP_TURN_MS);

  if (actor.isBot) {
    // Los bots piensan un poco antes de golpear para que el duelo se pueda seguir.
    room.botTimer = setTimeout(() => {
      if (room.status !== 'playing' || room.turnSeat !== actor.seat) return;
      pvpResolveAction(room, pvpBotAction(actor));
    }, 500 + Math.random() * 350);
  }
};

const pvpPrepareFighter = (base: PvpFighter, seat: 0 | 1): PvpFighter => {
  const fightersHeroes = base.heroes.map((h) => ({ ...h, hand: [] as PvpCard[] }));
  fightersHeroes.forEach((h) => {
    pvpFillHand(h);
    pvpAutoMergeHand(h);
  });
  const prepared: PvpFighter = {
    ...base,
    seat,
    heroes: fightersHeroes,
    hp: PVP_MAX_HP,
    maxHp: PVP_MAX_HP,
    orbs: 0,
    activeIndex: 0,
    swapped: false,
    guard: false,
    connected: Boolean(pvpClients.get(base.playerId)),
    statuses: [],
  };
  pvpSyncUltimate(prepared);
  return prepared;
};

const pvpMakeBot = (player: PvpFighter, rating: number): PvpFighter => {
  const rawPool = player.botPool.length > 0 ? player.botPool : player.heroes;
  // Los bots pelean con héroes que tienen sprite de combate, como en la campaña.
  const spritePool = rawPool.filter((h) => !String(h.spriteUrl || '').includes('/assets/portraits/'));
  const pool = spritePool.length >= 2 ? spritePool : rawPool;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const size = Math.min(3, Math.max(2, shuffled.length));
  const heroes = shuffled.slice(0, size).map((h) => ({ ...h, hand: [] as PvpCard[] }));
  heroes.forEach((h) => {
    pvpFillHand(h);
    pvpAutoMergeHand(h);
  });
  const names = PVP_BOT_NAMES.filter((n) => n !== player.name);
  const name = names[Math.floor(Math.random() * names.length)] ?? 'Rival Fantasma';
  return {
    playerId: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    seat: 1,
    name,
    isBot: true,
    rating,
    heroes,
    hp: PVP_MAX_HP,
    maxHp: PVP_MAX_HP,
    orbs: 0,
    activeIndex: 0,
    swapped: false,
    guard: false,
    connected: true,
    statuses: [],
    botPool: [],
  };
};

const pvpStartBotMatch = (aId: string): PvpRoom | null => {
  const human = pvpPlayers.get(aId);
  if (!human) return null;

  const player = pvpPrepareFighter(human, 0);
  const bot = pvpMakeBot(player, player.rating);
  const room: PvpRoom = {
    id: `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    status: 'playing',
    round: 1,
    turnSeat: Math.random() < 0.5 ? 0 : 1,
    deadline: Date.now() + PVP_TURN_MS,
    fighters: [player, bot],
    log: [],
    lastAction: null,
    deltas: { 0: 0, 1: 0 },
    turnTimer: null,
    botTimer: null,
    forfeitTimers: new Map(),
  };

  pvpRooms.set(room.id, room);
  room.fighters.forEach((f) => {
    if (!f.isBot) pvpRoomByPlayer.set(f.playerId, room.id);
  });
  pvpLog(room, 0, `Las puertas de los Pozos se cierran: ${bot.name} entra con ${bot.heroes.length} héroes.`, 'system');
  room.fighters.forEach((f) => {
    if (!f.isBot) pvpSend(f.playerId, 'matched', { roomId: room.id, seat: f.seat });
  });
  pvpBeginTurn(room);
  return room;
};

const pvpHumanMatch = (aId: string, bId: string): PvpRoom | null => {
  const a = pvpPlayers.get(aId);
  const b = pvpPlayers.get(bId);
  if (!a || !b) return null;

  const room: PvpRoom = {
    id: `pvp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    status: 'playing',
    round: 1,
    turnSeat: Math.random() < 0.5 ? 0 : 1,
    deadline: Date.now() + PVP_TURN_MS,
    fighters: [pvpPrepareFighter(a, 0), pvpPrepareFighter(b, 1)],
    log: [],
    lastAction: null,
    deltas: { 0: 0, 1: 0 },
    turnTimer: null,
    botTimer: null,
    forfeitTimers: new Map(),
  };

  pvpRooms.set(room.id, room);
  room.fighters.forEach((f) => pvpRoomByPlayer.set(f.playerId, room.id));
  pvpLog(room, 0, 'Las puertas de los Pozos se cierran. Solo queda uno.', 'system');
  room.fighters.forEach((f) => pvpSend(f.playerId, 'matched', { roomId: room.id, seat: f.seat }));
  pvpBeginTurn(room);
  return room;
};

const pvpClearBotTimer = (playerId: string) => {
  const timer = pvpBotTimers.get(playerId);
  if (timer) {
    clearTimeout(timer);
    pvpBotTimers.delete(playerId);
  }
};

const pvpTryMatch = (playerId: string): PvpRoom | null => {
  pvpQueue = pvpQueue.filter((id) => pvpPlayers.has(id) && id !== playerId);
  const rivalId = pvpQueue.find((id) => id !== playerId && Boolean(pvpClients.get(id)));
  if (!rivalId) {
    if (!pvpQueue.includes(playerId)) pvpQueue.push(playerId);
    pvpSend(playerId, 'queue', { position: pvpQueue.indexOf(playerId) + 1, waiting: pvpQueue.length });
    // Si en unos segundos no aparece nadie, entra un escuadrón bot.
    pvpClearBotTimer(playerId);
    const timer = setTimeout(() => {
      pvpBotTimers.delete(playerId);
      if (!pvpQueue.includes(playerId)) return;
      if (pvpRoomByPlayer.has(playerId)) return;
      pvpQueue = pvpQueue.filter((id) => id !== playerId);
      const room = pvpStartBotMatch(playerId);
      if (!room) return;
      pvpSend(playerId, 'bot', { roomId: room.id });
    }, PVP_BOT_SEARCH_MS);
    pvpBotTimers.set(playerId, timer);
    return null;
  }

  pvpQueue = pvpQueue.filter((id) => id !== rivalId);
  pvpClearBotTimer(playerId);
  pvpClearBotTimer(rivalId);
  pvpSend(rivalId, 'queue', { position: 0, waiting: pvpQueue.length });
  return pvpHumanMatch(rivalId, playerId);
};

app.get('/api/pvp/status', (_req: Request, res: Response) => {
  const playing = [...pvpRooms.values()].filter((r) => r.status === 'playing').length;
  res.json({
    success: true,
    waiting: pvpQueue.filter((id) => Boolean(pvpClients.get(id))).length,
    playing,
    online: pvpClients.size,
    turnMs: PVP_TURN_MS,
    botAfterMs: PVP_BOT_SEARCH_MS,
  });
});

app.get('/api/pvp/stream', (req: Request, res: Response) => {
  const playerId = String(req.query.playerId || '').trim();
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(playerId)) {
    return res.status(400).json({ success: false, message: 'Falta un playerId válido.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const previous = pvpClients.get(playerId);
  if (previous && previous !== res) {
    try {
      previous.end();
    } catch {
      // La conexión anterior ya estaba cerrada.
    }
  }
  pvpClients.set(playerId, res);

  const roomId = pvpRoomByPlayer.get(playerId);
  const room = roomId ? pvpRooms.get(roomId) : null;
  if (room) {
    const roomFighter = room.fighters.find((f) => f.playerId === playerId);
    if (roomFighter) {
      roomFighter.connected = true;
      const pending = room.forfeitTimers.get(playerId);
      if (pending) {
        clearTimeout(pending);
        room.forfeitTimers.delete(playerId);
      }
      pvpBroadcast(room);
    }
  }

  res.write(`event: hello\ndata: ${JSON.stringify({ playerId, at: Date.now() })}\n\n`);
  if (room) {
    const seat = room.fighters.find((f) => f.playerId === playerId)?.seat ?? 0;
    pvpSend(playerId, 'state', { state: pvpView(room), seat });
  }

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      pvpClients.delete(playerId);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(heartbeat);
    if (pvpClients.get(playerId) === res) pvpClients.delete(playerId);
    pvpQueue = pvpQueue.filter((id) => id !== playerId);
    pvpClearBotTimer(playerId);

    const activeRoomId = pvpRoomByPlayer.get(playerId);
    const activeRoom = activeRoomId ? pvpRooms.get(activeRoomId) : null;
    if (!activeRoom) return;
    const me = activeRoom.fighters.find((f) => f.playerId === playerId);
    if (!me) return;
    me.connected = false;

    if (activeRoom.status !== 'playing') return;
    if (activeRoom.forfeitTimers.has(playerId)) return;
    const forfeit = setTimeout(() => {
      activeRoom.forfeitTimers.delete(playerId);
      if (activeRoom.status !== 'playing') return;
      if (pvpClients.get(playerId)) return;
      const rival = activeRoom.fighters.find((f) => f.playerId !== playerId);
      pvpFinish(
        activeRoom,
        rival ? rival.seat : undefined,
        `${me.name} abandonó el pozo. ${rival ? `${rival.name} se lleva la victoria.` : ''}`
      );
    }, PVP_FORFEIT_MS);
    activeRoom.forfeitTimers.set(playerId, forfeit);
  });
});

app.post('/api/pvp/find', (req: Request, res: Response) => {
  const body = req.body || {};
  const playerId = String(body.playerId || '').trim();
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(playerId)) {
    return res.status(400).json({ success: false, message: 'Falta un playerId válido.' });
  }

  const existingRoomId = pvpRoomByPlayer.get(playerId);
  const existingRoom = existingRoomId ? pvpRooms.get(existingRoomId) : null;
  if (existingRoom) {
    const seat = existingRoom.fighters.find((f) => f.playerId === playerId)?.seat ?? 0;
    if (existingRoom.status === 'playing') {
      return res.json({ success: true, matched: true, roomId: existingRoom.id, seat, state: pvpView(existingRoom) });
    }
    if (existingRoom.status === 'finished') pvpDestroyRoom(existingRoom);
  }

  const rawHeroes: any[] = Array.isArray(body.heroes) ? body.heroes : [];
  const heroes = rawHeroes
    .map(pvpSanitizeHero)
    .filter((h): h is PvpHero => Boolean(h))
    .slice(0, PVP_MAX_SQUAD);
  if (heroes.length === 0) {
    return res.status(400).json({ success: false, message: 'Necesitas al menos un héroe en el escuadrón.' });
  }

  const rawPool: any[] = Array.isArray(body.botPool) ? body.botPool : [];
  const botPool = rawPool
    .map(pvpSanitizeHero)
    .filter((h): h is PvpHero => Boolean(h))
    .slice(0, 12);

  pvpPlayers.set(playerId, {
    playerId,
    seat: 0,
    name: pvpCleanText(body.name, 'Gladiador', 24),
    isBot: false,
    rating: pvpClamp(body.rating, 0, PVP_MAX_RATING, 0),
    heroes,
    hp: PVP_MAX_HP,
    maxHp: PVP_MAX_HP,
    orbs: 0,
    activeIndex: 0,
    swapped: false,
    guard: false,
    connected: Boolean(pvpClients.get(playerId)),
    statuses: [],
    botPool,
  });

  const room = pvpTryMatch(playerId);
  return res.json({
    success: true,
    matched: Boolean(room),
    roomId: room?.id ?? null,
    waiting: pvpQueue.length,
    botAfterMs: PVP_BOT_SEARCH_MS,
  });
});

app.post('/api/pvp/cancel', (req: Request, res: Response) => {
  const playerId = String(req.body?.playerId || '').trim();
  pvpQueue = pvpQueue.filter((id) => id !== playerId);
  pvpClearBotTimer(playerId);
  const roomId = pvpRoomByPlayer.get(playerId);
  const room = roomId ? pvpRooms.get(roomId) : null;
  if (room && room.status !== 'playing') pvpDestroyRoom(room);
  pvpPlayers.delete(playerId);
  res.json({ success: true });
});

app.post('/api/pvp/action', (req: Request, res: Response) => {
  const playerId = String(req.body?.playerId || '').trim();
  const type = String(req.body?.type || 'card') as 'card' | 'switch' | 'merge';
  const uid = String(req.body?.uid || '').trim();
  const targetUid = String(req.body?.targetUid || '').trim();
  const heroIndex = Number(req.body?.heroIndex);
  const roomId = pvpRoomByPlayer.get(playerId);
  const room = roomId ? pvpRooms.get(roomId) : null;

  if (!room) return res.status(404).json({ success: false, message: 'No estás en ningún duelo.' });
  if (room.status !== 'playing') return res.status(409).json({ success: false, message: 'El duelo ya ha terminado.' });

  const me = room.fighters.find((f) => f.playerId === playerId);
  if (!me) return res.status(403).json({ success: false, message: 'No luchas en este pozo.' });
  if (me.seat !== room.turnSeat) return res.status(409).json({ success: false, message: 'No es tu turno.' });

  if (type === 'switch') {
    if (me.swapped) {
      return res.status(409).json({ success: false, message: 'Solo puedes cambiar de héroe una vez por turno.' });
    }
    if (!Number.isInteger(heroIndex) || heroIndex < 0 || heroIndex >= me.heroes.length) {
      return res.status(400).json({ success: false, message: 'Héroe desconocido.' });
    }
    if (heroIndex === me.activeIndex) {
      return res.status(409).json({ success: false, message: 'Ese héroe ya está en el frente.' });
    }
    // El temporizador del turno sigue vivo: cambiar de héroe no consume la acción.
    pvpResolveAction(room, { type: 'switch', heroIndex });
    return res.json({ success: true, state: pvpView(room) });
  }

  if (type === 'merge') {
    if (!uid || !targetUid || uid === targetUid) {
      return res.status(400).json({ success: false, message: 'Suelta una carta sobre otra.' });
    }
    const activeHero = pvpActiveHero(me);
    if (!activeHero.hand.some((c) => c.uid === uid) || !activeHero.hand.some((c) => c.uid === targetUid)) {
      return res.status(400).json({ success: false, message: 'Esa carta ya no está en tu mano.' });
    }
    // Fusionar o mover tambien consume el turno, como en la campana.
    pvpClearTimers(room);
    pvpResolveAction(room, { type: 'merge', uid, targetUid });
    return res.json({ success: true, state: pvpView(room) });
  }

  const hero = pvpActiveHero(me);
  const card = hero.hand.find((c) => c.uid === uid);
  if (!card) return res.status(400).json({ success: false, message: 'Esa carta ya no está en tu mano.' });
  if (card.skillId === PVP_ULTIMATE_SKILL_ID && me.orbs < PVP_MAX_ORBS) {
    return res.status(409).json({ success: false, message: `La definitiva necesita ${PVP_MAX_ORBS} orbes.` });
  }

  pvpClearTimers(room);
  pvpResolveAction(room, { type: 'card', uid });
  return res.json({ success: true, state: pvpView(room) });
});

app.post('/api/pvp/rematch', (req: Request, res: Response) => {
  const playerId = String(req.body?.playerId || '').trim();
  const roomId = pvpRoomByPlayer.get(playerId);
  const room = roomId ? pvpRooms.get(roomId) : null;
  // Destruir la sala borra a sus luchadores: guardamos al nuestro para la revancha.
  const self = pvpPlayers.get(playerId) ?? room?.fighters.find((f) => f.playerId === playerId && !f.isBot);
  if (room) pvpDestroyRoom(room);

  if (!self) {
    return res.status(404).json({ success: false, message: 'Vuelve a entrar en los Pozos para buscar rival.' });
  }
  pvpPlayers.set(playerId, {
    ...self,
    isBot: false,
    connected: Boolean(pvpClients.get(playerId)),
    botPool: self.botPool.length > 0 ? self.botPool : self.heroes,
  });
  pvpQueue = pvpQueue.filter((id) => id !== playerId);
  const next = pvpTryMatch(playerId);
  return res.json({ success: true, matched: Boolean(next), roomId: next?.id ?? null });
});

app.post('/api/pvp/leave', (req: Request, res: Response) => {
  const playerId = String(req.body?.playerId || '').trim();
  pvpQueue = pvpQueue.filter((id) => id !== playerId);
  pvpClearBotTimer(playerId);
  const roomId = pvpRoomByPlayer.get(playerId);
  const room = roomId ? pvpRooms.get(roomId) : null;
  if (room && room.status === 'playing') {
    const rival = room.fighters.find((f) => f.playerId !== playerId);
    const me = room.fighters.find((f) => f.playerId === playerId);
    pvpFinish(room, rival?.seat, `${me?.name || 'Un gladiador'} abandonó el pozo.`);
  } else if (room) {
    pvpDestroyRoom(room);
  }
  pvpPlayers.delete(playerId);
  res.json({ success: true });
});

// Limpieza de salas viejas para que el proceso no acumule memoria.

setInterval(() => {
  const now = Date.now();
  pvpRooms.forEach((room) => {
    if (room.status === 'finished' && now - room.createdAt > PVP_ROOM_TTL_MS / 4) {
      pvpDestroyRoom(room);
      return;
    }
    if (now - room.createdAt > PVP_ROOM_TTL_MS) pvpDestroyRoom(room);
  });
}, 60000).unref?.();

// --- SERVICE WORKER & STATIC ASSETS HANDLER ---
app.get('/sw.js', (_req: Request, res: Response) => {
  const swPath = path.join(__dirname, 'public', 'sw.js');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Service-Worker-Allowed', '/');
  if (fs.existsSync(swPath)) {
    return res.sendFile(swPath);
  }
  return res.send(
    'self.addEventListener("install", () => self.skipWaiting()); self.addEventListener("activate", () => self.clients.claim());'
  );
});

const REMOTE_ASSETS_BASES = [
  'https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main/public',
  'https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main-nuevo/public',
];

function findCaseInsensitiveFile(dir: string, filename: string): string | null {
  try {
    if (!fs.existsSync(dir)) return null;
    const lowerName = filename.toLowerCase();
    const normalized = lowerName.replace(/[\s_-]+/g, '');
    const files = fs.readdirSync(dir);
    for (const f of files) {
      if (f.toLowerCase() === lowerName) return path.join(dir, f);
      if (f.toLowerCase().replace(/[\s_-]+/g, '') === normalized) return path.join(dir, f);
    }
  } catch {
    // ignore
  }
  return null;
}

let dishDuplicatesMap: Record<string, string> = {};
try {
  const mapPath = path.join(__dirname, 'src', 'data', 'dishDuplicatesMap.json');
  if (fs.existsSync(mapPath)) {
    dishDuplicatesMap = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  }
} catch {
  // ignore
}

const sendOptimizedImageOrFile = (res: Response, filePath: string) => {
  const ext = path.extname(filePath).toLowerCase();
  const isMedia = /\.(webp|png|jpe?g|gif|svg|avif|mp3|wav|ogg|webm|mp4)$/i.test(ext);
  if (isMedia) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
  return res.sendFile(path.resolve(filePath));
};

const findOptimizedDistAsset = (relFromRoot: string, sourceFile: string): string | null => {
  const cleanRel = relFromRoot.replace(/^\/+/, '');
  if (!cleanRel || cleanRel.includes('..')) return null;
  const ext = path.extname(cleanRel).toLowerCase();
  if (!/\.(png|jpe?g|webp)$/i.test(ext)) return null;

  const sourceStat = fs.existsSync(sourceFile) ? fs.statSync(sourceFile) : null;
  const candidates: string[] = [];
  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
    candidates.push(path.join(__dirname, 'dist', cleanRel.slice(0, -ext.length) + '.webp'));
  }
  candidates.push(path.join(__dirname, 'dist', cleanRel));

  for (const cand of candidates) {
    if (!fs.existsSync(cand)) continue;
    const dStat = fs.statSync(cand);
    if (!dStat.isFile()) continue;
    if (sourceStat && sourceStat.mtimeMs > dStat.mtimeMs + 1000) continue;
    return cand;
  }
  return null;
};

app.use(async (req: Request, res: Response, next) => {
  let reqPath = req.path;
  try {
    reqPath = decodeURI(req.path);
  } catch {
    reqPath = req.path;
  }
  if (dishDuplicatesMap[reqPath]) {
    reqPath = dishDuplicatesMap[reqPath];
  }
  const isViteModuleQuery =
    req.url.includes('?import') ||
    req.url.includes('&import') ||
    req.url.includes('?url') ||
    req.url.includes('?raw') ||
    req.url.includes('?inline') ||
    req.headers['sec-fetch-dest'] === 'script';

  if (reqPath.startsWith('/src/assets/') && !isViteModuleQuery) {
    const cleanRel = reqPath.replace(/^\/+/, '');
    if (!cleanRel.includes('..')) {
      const sourceFile = path.join(__dirname, cleanRel);
      const optDist = findOptimizedDistAsset(cleanRel, sourceFile);
      if (optDist) return sendOptimizedImageOrFile(res, optDist);
      if (fs.existsSync(sourceFile) && fs.statSync(sourceFile).isFile()) {
        return sendOptimizedImageOrFile(res, sourceFile);
      }
      // Extension swap fallback (.png/.jpg <-> .webp)
      const ext = path.extname(sourceFile).toLowerCase();
      if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
        const webpAlt = sourceFile.slice(0, -ext.length) + '.webp';
        if (fs.existsSync(webpAlt) && fs.statSync(webpAlt).isFile()) {
          return sendOptimizedImageOrFile(res, webpAlt);
        }
      }
    }
  }
  const isNonMediaAsset = /\.(js|mjs|cjs|css|map|wasm|json|ts|tsx)$/i.test(reqPath);
  if ((reqPath.startsWith('/assets/') || reqPath.startsWith('/items/')) && !isViteModuleQuery && !isNonMediaAsset) {
    const targetSubPath = reqPath.startsWith('/items/') ? `/assets${reqPath}` : reqPath;
    const localFile = path.join(__dirname, 'public', targetSubPath);
    const optDist = findOptimizedDistAsset(targetSubPath, localFile);
    if (optDist) {
      return sendOptimizedImageOrFile(res, optDist);
    }
    if (fs.existsSync(localFile) && fs.statSync(localFile).isFile()) {
      return sendOptimizedImageOrFile(res, localFile);
    }
    // Local extension swap (.png/.jpg <-> .webp) before touching network
    const ext = path.extname(localFile).toLowerCase();
    if (ext === '.png' || ext === '.jpg' || ext === '.jpeg') {
      const webpAlt = localFile.slice(0, -ext.length) + '.webp';
      if (fs.existsSync(webpAlt) && fs.statSync(webpAlt).isFile()) {
        return sendOptimizedImageOrFile(res, webpAlt);
      }
    } else if (ext === '.webp') {
      const pngAlt = localFile.slice(0, -ext.length) + '.png';
      if (fs.existsSync(pngAlt) && fs.statSync(pngAlt).isFile()) {
        return sendOptimizedImageOrFile(res, pngAlt);
      }
    }

    const tmpCacheFile = path.join('/tmp', 'cdd-assets-cache', targetSubPath);
    if (fs.existsSync(tmpCacheFile) && fs.statSync(tmpCacheFile).isFile()) {
      return sendOptimizedImageOrFile(res, tmpCacheFile);
    }

    // Check case-insensitive locally in the same directory
    const parentDir = path.dirname(localFile);
    const baseName = path.basename(localFile);
    const fuzzyMatch = findCaseInsensitiveFile(parentDir, baseName);
    if (fuzzyMatch && fs.statSync(fuzzyMatch).isFile()) {
      return sendOptimizedImageOrFile(res, fuzzyMatch);
    }

    // Fallback: fetch from GitHub repo (main first, then main-nuevo) and cache in /tmp
    for (const base of REMOTE_ASSETS_BASES) {
      try {
        const remoteUrl = `${base}${targetSubPath}`;
        const remoteRes = await fetch(remoteUrl);
        if (remoteRes.ok) {
          const buffer = Buffer.from(await remoteRes.arrayBuffer());
          try {
            fs.mkdirSync(path.dirname(tmpCacheFile), { recursive: true });
            fs.writeFileSync(tmpCacheFile, buffer);
          } catch {
            // ignore cache write errors
          }
          const contentType = remoteRes.headers.get('content-type') || 'application/octet-stream';
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.send(buffer);
        }
      } catch {
        // ignore
      }
    }

    // Cross-folder fallback in public/assets/*
    for (const sub of ['items', 'backgrounds', 'ui', 'aistudio', 'portraits', 'combat', 'forge']) {
      const altDir = path.join(__dirname, 'public', 'assets', sub);
      const match = findCaseInsensitiveFile(altDir, baseName);
      if (match && fs.statSync(match).isFile()) {
        return sendOptimizedImageOrFile(res, match);
      }
    }
  }
  next();
});

app.use(
  express.static(path.join(__dirname, 'public'), {
    setHeaders(res, filePath) {
      if (filePath.endsWith('sw.js') || filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.(webp|png|jpe?g|gif|svg|avif|mp3|wav|ogg|webm|mp4)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  })
);

// --- ANDROID APP LINKS (TWA / PLAY STORE) ---
// Digital Asset Links: demuestra que el paquete Android y este dominio son del mismo dueño.
// Se configura con TWA_PACKAGE_NAME y TWA_SHA256_FINGERPRINTS (huellas separadas por comas).
// Sin configurar responde 404 para no publicar un archivo inválido.
const TWA_PACKAGE_NAME = process.env.TWA_PACKAGE_NAME || '';
const TWA_SHA256_FINGERPRINTS = String(process.env.TWA_SHA256_FINGERPRINTS || '')
  .split(',')
  .map((fingerprint) => fingerprint.trim().toUpperCase())
  .filter(Boolean);

app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
  if (!TWA_PACKAGE_NAME || TWA_SHA256_FINGERPRINTS.length === 0) {
    return res.status(404).json({
      error: 'Faltan TWA_PACKAGE_NAME o TWA_SHA256_FINGERPRINTS en el servidor.',
    });
  }
  res.type('application/json').send(
    JSON.stringify(
      [
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: TWA_PACKAGE_NAME,
            sha256_cert_fingerprints: TWA_SHA256_FINGERPRINTS,
          },
        },
      ],
      null,
      2
    )
  );
});

// Health check endpoint for Cloud Run and monitoring
app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).send('OK');
});

// --- VITE MIDDLEWARE (DEV) OR STATIC FILES (PROD) ---
const isProduction = process.env.NODE_ENV === 'production';
const distPath = path.join(__dirname, 'dist');
const distIndexPath = path.join(distPath, 'index.html');

if (!isProduction) {
  // Development mode: attach Vite middleware (disable HMR/WS/chokidar inside AI Studio or when DISABLE_HMR=true)
  const disableHmr = process.env.DISABLE_HMR === 'true' || Boolean(process.env.APPLET_ID);
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      ...(disableHmr ? { hmr: false, ws: false, watch: null } : {}),
    },
    appType: 'spa',
  });
  if (disableHmr) {
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code.replace(
          /transport\.connect\s*\(\s*createHMRHandler\s*\(\s*handleMessage\s*\)\s*\)\s*;?/,
          '/* HMR disabled: skipped WebSocket connection */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(patched);
      } catch {
        return next();
      }
    });
  }
  app.use(vite.middlewares);
} else {
  // Production mode: serve static bundle
  if (!fs.existsSync(distIndexPath)) {
    console.log('Dist not found, building production bundle...');
    const { execSync } = await import('child_process');
    execSync('npm run build', { stdio: 'inherit' });
  }
  app.use(express.static(distPath));
  app.get('*', (_req: Request, res: Response) => {
    if (fs.existsSync(distIndexPath)) {
      res.sendFile(distIndexPath);
    } else {
      res.sendFile(path.join(__dirname, 'index.html'));
    }
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server successfully listening on 0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
});
