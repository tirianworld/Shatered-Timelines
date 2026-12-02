import { Capacitor } from '@capacitor/core';
import type { ClanData, ClanMember } from '../types/clan';

export interface DirectAuctionListing {
  id: string;
  sellerId: string;
  sellerName: string;
  item: {
    id: string;
    name: string;
    icon: string;
    category: string;
    rarity: string;
    count: number;
    description?: string;
  };
  price: number;
  mode: 'buyout' | 'auction';
  status: 'active' | 'sold' | 'cancelled';
  buyerId?: string | null;
  buyerName?: string | null;
  claimedBySeller: boolean;
  createdAt: number;
}

export const DIRECT_GITHUB_OWNER = 'tirianworld';
export const DIRECT_GITHUB_REPO = 'CddGachaDatos';
export const DIRECT_GITHUB_BRANCH = 'main';
export const DIRECT_GITHUB_REPO_URL = `https://github.com/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`;
export const DIRECT_GITHUB_TOKEN = String(
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GITHUB_TOKEN) || ''
).trim();

const ORDERS_FILE_PATH = 'data/orders.json';
const AUCTIONS_FILE_PATH = 'data/auctions.json';
const SUPPORTS_FILE_PATH = 'data/supports.json';
const SOCIAL_FILE_PATH = 'data/social.json';
const MAX_ORDER_MEMBERS = 30;

export const shouldUseDirectGitHub = (): boolean => {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window !== 'undefined' && window.location?.protocol === 'file:') return true;
  return false;
};

const apiHeaders = (withJson = false): Record<string, string> => ({
  Authorization: `Bearer ${DIRECT_GITHUB_TOKEN}`,
  Accept: 'application/vnd.github.v3+json',
  ...(withJson ? { 'Content-Type': 'application/json' } : {}),
});

const utf8ToBase64 = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
};

const base64ToUtf8 = (b64: string): string => {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
};

interface GitHubFileRead<T> {
  data: T | null;
  sha: string | null;
  htmlUrl: string | null;
}

const readJsonFile = async <T = any>(filePath: string): Promise<GitHubFileRead<T>> => {
  const url = `https://api.github.com/repos/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}/contents/${filePath}?ref=${encodeURIComponent(
    DIRECT_GITHUB_BRANCH
  )}&t=${Date.now()}`;
  const res = await fetch(url, { headers: apiHeaders(), cache: 'no-store' });
  if (res.status === 404) {
    return { data: null, sha: null, htmlUrl: null };
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || `GitHub respondió ${res.status}`);
  }
  const meta = await res.json();
  let parsed: T | null = null;
  if (typeof meta?.content === 'string') {
    parsed = JSON.parse(base64ToUtf8(meta.content)) as T;
  } else if (typeof meta?.download_url === 'string') {
    const dl = await fetch(`${meta.download_url}?t=${Date.now()}`, { cache: 'no-store' });
    if (dl.ok) parsed = (await dl.json()) as T;
  }
  return {
    data: parsed,
    sha: typeof meta?.sha === 'string' ? meta.sha : null,
    htmlUrl: typeof meta?.html_url === 'string' ? meta.html_url : null,
  };
};

const writeJsonFile = async (
  filePath: string,
  payload: unknown,
  commitMessage: string,
  knownSha?: string | null
): Promise<{ synced: boolean; sha: string | null; url: string; message: string }> => {
  const formattedJson = JSON.stringify(payload, null, 2);
  const contentB64 = utf8ToBase64(formattedJson);

  const attemptPut = async (shaOverride?: string | null) => {
    let sha = shaOverride;
    if (sha === undefined) {
      const current = await readJsonFile(filePath).catch(() => ({ data: null, sha: null, htmlUrl: null }));
      sha = current.sha;
    }
    const body: Record<string, unknown> = {
      message: commitMessage,
      content: contentB64,
      branch: DIRECT_GITHUB_BRANCH,
      ...(sha ? { sha } : {}),
    };
    return fetch(
      `https://api.github.com/repos/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: apiHeaders(true),
        body: JSON.stringify(body),
      }
    );
  };

  let res = await attemptPut(knownSha);
  if (res.status === 409 || res.status === 422) {
    // Refresh SHA once and retry
    res = await attemptPut(undefined);
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    return {
      synced: false,
      sha: null,
      url: DIRECT_GITHUB_REPO_URL,
      message: `GitHub respondió ${res.status}: ${errData?.message || res.statusText}`,
    };
  }

  const json = await res.json();
  const commitSha = typeof json?.commit?.sha === 'string' ? json.commit.sha.substring(0, 7) : null;
  return {
    synced: true,
    sha: commitSha,
    url: json?.content?.html_url || DIRECT_GITHUB_REPO_URL,
    message: `Sincronizado en GitHub (${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO})${commitSha ? ` · ${commitSha}` : ''}.`,
  };
};

// ============================================================================
// ORDERS / CLANS (data/orders.json)
// ============================================================================

const normalizeOrdersList = (raw: any): ClanData[] => {
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.orders)) return raw.orders;
  return [];
};

const sortOrdersByRank = (orders: ClanData[]): ClanData[] =>
  [...orders].sort((a, b) => {
    const scoreA = (a.trophies || 0) * 10 + (a.level || 1) * 500 + (a.totalPower || 0) / 100;
    const scoreB = (b.trophies || 0) * 10 + (b.level || 1) * 500 + (b.totalPower || 0) / 100;
    return scoreB - scoreA;
  });

const buildOrdersPayload = (orders: ClanData[], updatedAt = Date.now()) => {
  const sorted = sortOrdersByRank(orders);
  const totalMembers = sorted.reduce((acc, o) => acc + (Array.isArray(o.members) ? o.members.length : 0), 0);
  return {
    version: 2,
    updatedAt,
    updatedAtIso: new Date(updatedAt).toISOString(),
    repository: `${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`,
    totalOrders: sorted.length,
    totalMembers,
    orders: sorted,
  };
};

const mergeOrderRecords = (remoteOrders: ClanData[], localOrders: ClanData[]): ClanData[] => {
  const byId = new Map<string, ClanData>();
  for (const o of remoteOrders) {
    if (o?.id) byId.set(o.id, o);
  }
  for (const l of localOrders) {
    if (!l?.id) continue;
    const r = byId.get(l.id);
    if (!r) {
      byId.set(l.id, l);
    } else {
      const lTs = (l as any).updatedAt || 0;
      const rTs = (r as any).updatedAt || 0;
      if (lTs >= rTs) byId.set(l.id, { ...r, ...l });
    }
  }
  return sortOrdersByRank(Array.from(byId.values()));
};

export const directLoadOrders = async () => {
  const { data, htmlUrl } = await readJsonFile<any>(ORDERS_FILE_PATH);
  const orders = sortOrdersByRank(normalizeOrdersList(data));
  const updatedAt = typeof data?.updatedAt === 'number' ? data.updatedAt : Date.now();
  return {
    orders,
    source: 'github' as const,
    syncedAt: updatedAt,
    repoUrl: htmlUrl || DIRECT_GITHUB_REPO_URL,
  };
};

export const directSyncOrders = async (localOrders?: ClanData[]) => {
  const { data, sha } = await readJsonFile<any>(ORDERS_FILE_PATH);
  const remoteOrders = normalizeOrdersList(data);
  const merged =
    localOrders && localOrders.length > 0
      ? mergeOrderRecords(remoteOrders, localOrders)
      : sortOrdersByRank(remoteOrders);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const stamped = merged.map((o) => ({
    ...o,
    githubSyncedAt: o.githubSyncedAt || nowIso,
  }));
  const payload = buildOrdersPayload(stamped, now);
  const commit = await writeJsonFile(
    ORDERS_FILE_PATH,
    payload,
    `chore(orders): sincronización (${stamped.length} órdenes)`,
    sha
  );
  return {
    success: true,
    synced: commit.synced,
    orders: stamped,
    source: commit.synced ? ('github' as const) : ('local' as const),
    syncedAt: now,
    sha: commit.sha,
    url: commit.url,
    message: commit.message,
  };
};

export const directSaveOrder = async (order: ClanData, message?: string) => {
  const { data, sha } = await readJsonFile<any>(ORDERS_FILE_PATH);
  const orders = normalizeOrdersList(data);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const updatedOrder: ClanData = {
    ...order,
    githubSyncedAt: nowIso,
  };
  (updatedOrder as any).updatedAt = now;

  const idx = orders.findIndex((o) => o.id === updatedOrder.id);
  if (idx >= 0) orders[idx] = { ...orders[idx], ...updatedOrder };
  else orders.unshift(updatedOrder);

  const payload = buildOrdersPayload(orders, now);
  const commit = await writeJsonFile(
    ORDERS_FILE_PATH,
    payload,
    message || `feat(orders): guardar ${updatedOrder.name} [${updatedOrder.tag}]`,
    sha
  );
  return {
    success: commit.synced,
    synced: commit.synced,
    order: updatedOrder,
    orderCount: payload.orders.length,
    sha: commit.sha,
    url: commit.url,
    message: commit.message,
  };
};

export const directJoinOrder = async (orderId: string, member: ClanMember) => {
  const { data, sha } = await readJsonFile<any>(ORDERS_FILE_PATH);
  const orders = normalizeOrdersList(data);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx < 0) {
    return {
      success: false,
      synced: false,
      sha: null,
      url: null,
      message: 'La orden ya no existe en la sede.',
    };
  }
  const order = orders[idx];
  const members = Array.isArray(order.members) ? [...order.members] : [];
  const existing = members.find((m) => m.playerId === member.playerId);
  if (!existing && members.length >= MAX_ORDER_MEMBERS) {
    return {
      success: false,
      synced: false,
      sha: null,
      url: null,
      message: 'La orden ha alcanzado el máximo de 30 miembros.',
    };
  }

  const cleanMember: ClanMember = {
    ...member,
    role: existing?.role || member.role || 'Iniciado',
  };
  const nextMembers = existing
    ? members.map((m) => (m.playerId === cleanMember.playerId ? { ...m, ...cleanMember } : m))
    : [cleanMember, ...members];

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const updatedOrder: ClanData = {
    ...order,
    members: nextMembers,
    activities: [
      {
        id: `act_${now}`,
        text: `${cleanMember.gamerTag} se ha unido a la Orden.`,
        time: 'Ahora',
        type: 'join' as const,
        icon: 'shield',
      },
      ...(order.activities || []),
    ].slice(0, 40),
    githubSyncedAt: nowIso,
  };
  (updatedOrder as any).updatedAt = now;
  orders[idx] = updatedOrder;

  const payload = buildOrdersPayload(orders, now);
  const commit = await writeJsonFile(
    ORDERS_FILE_PATH,
    payload,
    `feat(orders): ${cleanMember.gamerTag} se unió a ${updatedOrder.name} [${updatedOrder.tag}]`,
    sha
  );
  return {
    success: commit.synced,
    synced: commit.synced,
    order: updatedOrder,
    orderCount: payload.orders.length,
    sha: commit.sha,
    url: commit.url,
    message: commit.message,
  };
};

export const directLeaveOrder = async (orderId: string, playerId: string, gamerTag?: string) => {
  const { data, sha } = await readJsonFile<any>(ORDERS_FILE_PATH);
  const orders = normalizeOrdersList(data);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx < 0) {
    return { success: false, synced: false, sha: null, url: null, message: 'La orden ya no existe.' };
  }

  const order = orders[idx];
  const members = Array.isArray(order.members) ? [...order.members] : [];
  if (!members.some((m) => m.playerId === playerId)) {
    return { success: false, synced: false, sha: null, url: null, message: 'No perteneces a esta orden.' };
  }

  const remaining = members.filter((m) => m.playerId !== playerId);
  if (remaining.length > 0 && !remaining.some((m) => m.role === 'Gran Maestre')) {
    const topIdx = remaining.reduce(
      (best, m, i, arr) => ((m.contributionXp || 0) > (arr[best].contributionXp || 0) ? i : best),
      0
    );
    remaining[topIdx] = { ...remaining[topIdx], role: 'Gran Maestre' };
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const cleanTag = (gamerTag || 'Un miembro').trim() || 'Un miembro';
  const nextLeader =
    remaining.find((m) => m.role === 'Gran Maestre')?.gamerTag ||
    remaining[0]?.gamerTag ||
    order.leaderGamerTag;

  const updatedOrder: ClanData = {
    ...order,
    leaderGamerTag: nextLeader,
    members: remaining,
    activities: [
      {
        id: `act_${now}`,
        text: `${cleanTag} ha abandonado la Orden.`,
        time: 'Ahora',
        type: 'join' as const,
        icon: 'shield',
      },
      ...(order.activities || []),
    ].slice(0, 40),
    githubSyncedAt: nowIso,
  };
  (updatedOrder as any).updatedAt = now;
  orders[idx] = updatedOrder;

  const payload = buildOrdersPayload(orders, now);
  const commit = await writeJsonFile(
    ORDERS_FILE_PATH,
    payload,
    `feat(orders): ${cleanTag} abandonó ${updatedOrder.name} [${updatedOrder.tag}]`,
    sha
  );
  return {
    success: commit.synced,
    synced: commit.synced,
    order: updatedOrder,
    orderCount: payload.orders.length,
    sha: commit.sha,
    url: commit.url,
    message: commit.message,
  };
};

// ============================================================================
// AUCTION HOUSE (data/auctions.json)
// ============================================================================

const extractAuctionsArray = (raw: any): DirectAuctionListing[] => {
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.auctions)) return raw.auctions;
  return [];
};

const buildAuctionsPayload = (auctions: DirectAuctionListing[]) => {
  const activeListings = auctions.filter((a) => a.status === 'active').length;
  const soldListings = auctions.filter((a) => a.status === 'sold').length;
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    repository: `${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`,
    totalListings: auctions.length,
    activeListings,
    soldListings,
    auctions,
  };
};

const isSameOwner = (auction: DirectAuctionListing, sellerId?: string, sellerName?: string): boolean => {
  const reqId = (sellerId || '').trim().toLowerCase();
  const reqName = (sellerName || '').trim().toLowerCase();
  const aucId = (auction.sellerId || '').trim().toLowerCase();
  const aucName = (auction.sellerName || '').trim().toLowerCase();
  if (reqName && aucName && reqName === aucName) return true;
  if (reqId && aucId && reqId !== 'player' && reqId === aucId) return true;
  if (reqId && aucName && reqId === aucName) return true;
  return false;
};

export const directLoadAuctions = async (): Promise<{ success: boolean; auctions: DirectAuctionListing[] }> => {
  const { data } = await readJsonFile<any>(AUCTIONS_FILE_PATH);
  return { success: true, auctions: extractAuctionsArray(data) };
};

export const directListAuction = async (params: {
  sellerId: string;
  sellerName: string;
  item: DirectAuctionListing['item'];
  price: number;
  mode?: 'buyout' | 'auction';
}) => {
  const { data, sha } = await readJsonFile<any>(AUCTIONS_FILE_PATH);
  const auctions = extractAuctionsArray(data);
  const now = Date.now();
  const newAuction: DirectAuctionListing & { createdAtIso?: string; soldAt?: number | null; soldAtIso?: string | null } = {
    id: `auc_${now}_${Math.random().toString(36).substring(2, 7)}`,
    sellerId: params.sellerId || params.sellerName,
    sellerName: params.sellerName,
    item: params.item,
    price: Math.min(999_999_999, Math.max(1, Math.floor(params.price))),
    mode: params.mode === 'auction' ? 'auction' : 'buyout',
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
  const commit = await writeJsonFile(
    AUCTIONS_FILE_PATH,
    buildAuctionsPayload(auctions),
    `feat(auction): ${params.sellerName} publicó ${params.item.name} (${params.item.count || 1}x) por ${newAuction.price} oro`,
    sha
  );
  if (!commit.synced) {
    return { success: false, error: commit.message };
  }
  return {
    success: true,
    auction: newAuction,
    syncedWithGitHub: true,
    sha: commit.sha,
    syncMessage: commit.message,
  };
};

export const directBuyAuction = async (params: { auctionId: string; buyerId: string; buyerName: string }) => {
  const { data, sha } = await readJsonFile<any>(AUCTIONS_FILE_PATH);
  const auctions = extractAuctionsArray(data);
  const target = auctions.find((a) => a.id === params.auctionId);
  if (!target) {
    return { success: false, error: 'El lote solicitado no existe en la casa de subastas.' };
  }
  if (target.status !== 'active') {
    return { success: false, error: '¡Este lote ya ha sido comprado o retirado por otro aventurero!' };
  }
  if (isSameOwner(target, params.buyerId, params.buyerName)) {
    return { success: false, error: 'No puedes comprar tu propio lote.' };
  }

  const now = Date.now();
  target.status = 'sold';
  target.buyerId = params.buyerId || params.buyerName;
  target.buyerName = params.buyerName;
  (target as any).soldAt = now;
  (target as any).soldAtIso = new Date(now).toISOString();

  const commit = await writeJsonFile(
    AUCTIONS_FILE_PATH,
    buildAuctionsPayload(auctions),
    `feat(auction): ${params.buyerName} compró ${target.item.name} a ${target.sellerName} por ${target.price} oro`,
    sha
  );
  if (!commit.synced) {
    return { success: false, error: commit.message };
  }
  return {
    success: true,
    auction: target,
    item: target.item,
    price: target.price,
    syncedWithGitHub: true,
    sha: commit.sha,
  };
};

export const directCancelAuction = async (params: { auctionId: string; sellerId: string; sellerName: string }) => {
  const { data, sha } = await readJsonFile<any>(AUCTIONS_FILE_PATH);
  const auctions = extractAuctionsArray(data);
  const target = auctions.find((a) => a.id === params.auctionId);
  if (!target) {
    return { success: false, error: 'Lote no encontrado.' };
  }
  if (!isSameOwner(target, params.sellerId, params.sellerName)) {
    return { success: false, error: 'Solo el vendedor original puede retirar este lote.' };
  }
  if (target.status !== 'active') {
    return { success: false, error: 'Solo se pueden retirar lotes activos en venta.' };
  }

  target.status = 'cancelled';
  (target as any).cancelledAt = Date.now();

  const commit = await writeJsonFile(
    AUCTIONS_FILE_PATH,
    buildAuctionsPayload(auctions),
    `feat(auction): ${target.sellerName} retiró ${target.item.name}`,
    sha
  );
  if (!commit.synced) {
    return { success: false, error: commit.message };
  }
  return {
    success: true,
    item: target.item,
    syncedWithGitHub: true,
    sha: commit.sha,
  };
};

export const directClaimAuction = async (params: { auctionId: string; sellerId: string; sellerName: string }) => {
  const { data, sha } = await readJsonFile<any>(AUCTIONS_FILE_PATH);
  const auctions = extractAuctionsArray(data);
  const target = auctions.find((a) => a.id === params.auctionId);
  if (!target) {
    return { success: false, error: 'Lote no encontrado.' };
  }
  if (!isSameOwner(target, params.sellerId, params.sellerName)) {
    return { success: false, error: 'Solo el vendedor original puede cobrar este lote.' };
  }
  if (target.status !== 'sold' || target.claimedBySeller) {
    return { success: false, error: 'No hay ganancias pendientes para este lote.' };
  }

  target.claimedBySeller = true;
  (target as any).claimedAt = Date.now();

  const commit = await writeJsonFile(
    AUCTIONS_FILE_PATH,
    buildAuctionsPayload(auctions),
    `feat(auction): ${target.sellerName} cobró ${target.price} oro por su venta`,
    sha
  );
  if (!commit.synced) {
    return { success: false, error: commit.message };
  }
  return {
    success: true,
    gold: target.price,
    syncedWithGitHub: true,
    sha: commit.sha,
  };
};

// ============================================================================
// GITHUB DATA MANAGER (status / data / save-data / upload-asset)
// ============================================================================

export const directGetRepoStatus = async () => {
  const repoRes = await fetch(
    `https://api.github.com/repos/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`,
    { headers: apiHeaders(), cache: 'no-store' }
  );
  if (!repoRes.ok) {
    throw new Error(`GitHub respondió ${repoRes.status}`);
  }
  const commitsRes = await fetch(
    `https://api.github.com/repos/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}/commits?sha=${encodeURIComponent(
      DIRECT_GITHUB_BRANCH
    )}&per_page=1`,
    { headers: apiHeaders(), cache: 'no-store' }
  );
  const commits = commitsRes.ok ? await commitsRes.json() : [];
  const latest = Array.isArray(commits) && commits[0] ? commits[0] : null;
  return {
    connected: true,
    repo: `${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`,
    branch: DIRECT_GITHUB_BRANCH,
    lastCommit: latest
      ? {
          sha: String(latest.sha || '').substring(0, 7),
          message: latest.commit?.message || '',
          author: latest.commit?.author?.name || 'GitHub',
          date: latest.commit?.author?.date || '',
        }
      : undefined,
  };
};

export const directFetchGameData = async () => {
  const categories = ['heroes', 'banners', 'patrols', 'inventory', 'equipment', 'shop'] as const;
  const result: Record<string, any[]> = {};
  await Promise.all(
    categories.map(async (cat) => {
      try {
        const { data } = await readJsonFile<any>(`data/${cat}.json`);
        if (Array.isArray(data)) result[cat] = data;
      } catch {
        // Ignorado si no existe
      }
    })
  );
  return result;
};

export const directSaveGameData = async (
  category: 'heroes' | 'banners' | 'patrols' | 'inventory' | 'equipment' | 'shop',
  payload: any,
  message?: string
) => {
  const commit = await writeJsonFile(
    `data/${category}.json`,
    payload,
    message || `chore(data): actualizar ${category} desde la app`
  );
  return {
    success: commit.synced,
    sha: commit.sha || undefined,
    error: commit.synced ? undefined : commit.message,
  };
};

export const directUploadAsset = async (
  category: 'portraits' | 'skills' | 'items' | 'backgrounds' | 'ui' | 'forge',
  filename: string,
  fileBase64: string,
  commitMessage?: string
) => {
  const cleanB64 = fileBase64.replace(/^data:[^;]+;base64,/, '');
  const filePath = `assets/${category}/${filename}`;
  const current = await readJsonFile(filePath).catch(() => ({ data: null, sha: null, htmlUrl: null }));
  const res = await fetch(
    `https://api.github.com/repos/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}/contents/${filePath}`,
    {
      method: 'PUT',
      headers: apiHeaders(true),
      body: JSON.stringify({
        message: commitMessage || `feat(assets): subir ${filename} a ${category}`,
        content: cleanB64,
        branch: DIRECT_GITHUB_BRANCH,
        ...(current.sha ? { sha: current.sha } : {}),
      }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return {
      success: false,
      localPath: '',
      githubUrl: '',
      filename,
      message: err?.message || `GitHub respondió ${res.status}`,
    };
  }
  const json = await res.json();
  return {
    success: true,
    localPath: `/assets/${category}/${filename}`,
    githubUrl: json?.content?.download_url || DIRECT_GITHUB_REPO_URL,
    filename,
    message: 'Asset subido a GitHub.',
  };
};

// ============================================================================
// COMMUNITY FRIEND SUPPORTS (data/supports.json)
// ============================================================================

export interface DirectCommunitySupportEntry {
  id: string;
  ownerId: string;
  ownerName: string;
  heroId: string;
  heroName: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  attribute: string;
  level: number;
  stars: number;
  ultimateLevel: number;
  cc: number;
  stats: {
    hp: number;
    attack: number;
    defense: number;
  };
  skinId?: string;
  updatedAt: number;
  source?: 'github' | 'guest';
  greeting?: string;
}

const normalizeSupportsList = (raw: any): DirectCommunitySupportEntry[] => {
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.supports)) return raw.supports;
  return [];
};

export const directLoadCommunitySupports = async (): Promise<{
  supports: DirectCommunitySupportEntry[];
  source: 'github' | 'local';
}> => {
  try {
    if (DIRECT_GITHUB_TOKEN) {
      const { data } = await readJsonFile<any>(SUPPORTS_FILE_PATH);
      if (data) {
        return { supports: normalizeSupportsList(data), source: 'github' };
      }
    }
    const rawUrl = `https://raw.githubusercontent.com/${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}/${DIRECT_GITHUB_BRANCH}/${SUPPORTS_FILE_PATH}?t=${Date.now()}`;
    const res = await fetch(rawUrl, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      return { supports: normalizeSupportsList(data), source: 'github' };
    }
  } catch {
    // Fallback to empty/local cache handled by caller
  }
  return { supports: [], source: 'local' };
};

export const directPublishCommunitySupport = async (
  entry: DirectCommunitySupportEntry
): Promise<{
  synced: boolean;
  supports: DirectCommunitySupportEntry[];
  sha: string | null;
  url: string;
  message: string;
}> => {
  const existing = await readJsonFile<any>(SUPPORTS_FILE_PATH).catch(() => ({
    data: null,
    sha: null,
    htmlUrl: null,
  }));
  const currentList = normalizeSupportsList(existing.data);
  const byOwnerHero = new Map<string, DirectCommunitySupportEntry>();
  for (const item of currentList) {
    if (item?.id) byOwnerHero.set(item.id, item);
  }
  byOwnerHero.set(entry.id, { ...entry, source: 'github', updatedAt: Date.now() });
  const merged = Array.from(byOwnerHero.values())
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 80);

  if (!DIRECT_GITHUB_TOKEN) {
    return {
      synced: false,
      supports: merged,
      sha: null,
      url: DIRECT_GITHUB_REPO_URL,
      message: 'Héroe compartido localmente.',
    };
  }

  const payload = {
    version: 1,
    updatedAt: Date.now(),
    updatedAtIso: new Date().toISOString(),
    repository: `${DIRECT_GITHUB_OWNER}/${DIRECT_GITHUB_REPO}`,
    totalSupports: merged.length,
    supports: merged,
  };
  const commit = await writeJsonFile(
    SUPPORTS_FILE_PATH,
    payload,
    `feat(supports): ${entry.ownerName} comparte a ${entry.heroName} Nv.${entry.level}`,
    existing.sha
  );
  return {
    synced: commit.synced,
    supports: merged,
    sha: commit.sha,
    url: commit.url,
    message: commit.message,
  };
};

// --- SALÓN DE AVENTUREROS (data/social.json en tirianworld/CddGachaDatos) ---
export interface DirectSocialPlayer {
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
  updatedAt?: number;
}

export interface DirectSocialRelation {
  friendIds: string[];
  incomingRequestIds: string[];
  outgoingRequestIds: string[];
  sentGiftDates: Record<string, string>;
  claimedGiftDates: Record<string, string>;
  friendshipPoints: number;
  updatedAt?: number;
}

export interface DirectSocialDatabase {
  schemaVersion: number;
  updatedAt: number;
  players: DirectSocialPlayer[];
  relationsByPlayerId: Record<string, DirectSocialRelation>;
}

export const directLoadSocial = async (): Promise<{
  players: DirectSocialPlayer[];
  relationsByPlayerId: Record<string, DirectSocialRelation>;
  updatedAt: number;
  repoUrl: string;
}> => {
  const { data } = await readJsonFile<DirectSocialDatabase>(SOCIAL_FILE_PATH);
  return {
    players: Array.isArray(data?.players) ? data!.players : [],
    relationsByPlayerId:
      data?.relationsByPlayerId && typeof data.relationsByPlayerId === 'object'
        ? data.relationsByPlayerId
        : {},
    updatedAt: typeof data?.updatedAt === 'number' ? data.updatedAt : Date.now(),
    repoUrl: `${DIRECT_GITHUB_REPO_URL}/blob/${DIRECT_GITHUB_BRANCH}/${SOCIAL_FILE_PATH}`,
  };
};

export const directUpsertSocialProfile = async (
  player: DirectSocialPlayer
): Promise<{ synced: boolean; players: DirectSocialPlayer[] }> => {
  const existing = await readJsonFile<DirectSocialDatabase>(SOCIAL_FILE_PATH).catch(() => ({
    data: null,
    sha: null,
    htmlUrl: null,
  }));
  const db: DirectSocialDatabase = {
    schemaVersion: 1,
    updatedAt: Date.now(),
    players: Array.isArray(existing.data?.players) ? [...existing.data!.players] : [],
    relationsByPlayerId:
      existing.data?.relationsByPlayerId && typeof existing.data.relationsByPlayerId === 'object'
        ? { ...existing.data.relationsByPlayerId }
        : {},
  };
  const nextPlayer = { ...player, online: true, lastActive: 'En línea', updatedAt: Date.now() };
  const idx = db.players.findIndex((p) => p.id === nextPlayer.id);
  if (idx >= 0) db.players[idx] = nextPlayer;
  else db.players.unshift(nextPlayer);

  if (!DIRECT_GITHUB_TOKEN) return { synced: false, players: db.players };
  const commit = await writeJsonFile(
    SOCIAL_FILE_PATH,
    db,
    `chore(social): actualizar perfil de ${nextPlayer.name} (${nextPlayer.uid})`,
    existing.sha
  );
  return { synced: commit.synced, players: db.players };
};

export const directSyncSocialRelation = async (
  playerId: string,
  relation: DirectSocialRelation,
  action = 'sync',
  targetPlayerId?: string
): Promise<{ synced: boolean; relationsByPlayerId: Record<string, DirectSocialRelation> }> => {
  const existing = await readJsonFile<DirectSocialDatabase>(SOCIAL_FILE_PATH).catch(() => ({
    data: null,
    sha: null,
    htmlUrl: null,
  }));
  const db: DirectSocialDatabase = {
    schemaVersion: 1,
    updatedAt: Date.now(),
    players: Array.isArray(existing.data?.players) ? [...existing.data!.players] : [],
    relationsByPlayerId:
      existing.data?.relationsByPlayerId && typeof existing.data.relationsByPlayerId === 'object'
        ? { ...existing.data.relationsByPlayerId }
        : {},
  };
  db.relationsByPlayerId[playerId] = { ...relation, updatedAt: Date.now() };
  if (targetPlayerId && targetPlayerId !== playerId) {
    const tRel: DirectSocialRelation = db.relationsByPlayerId[targetPlayerId] || {
      friendIds: [],
      incomingRequestIds: [],
      outgoingRequestIds: [],
      sentGiftDates: {},
      claimedGiftDates: {},
      friendshipPoints: 120,
      updatedAt: Date.now(),
    };
    if (action === 'send_request' && !tRel.friendIds.includes(playerId) && !tRel.incomingRequestIds.includes(playerId)) {
      tRel.incomingRequestIds = [playerId, ...tRel.incomingRequestIds];
    } else if (action === 'accept_request') {
      tRel.outgoingRequestIds = tRel.outgoingRequestIds.filter((id) => id !== playerId);
      tRel.incomingRequestIds = tRel.incomingRequestIds.filter((id) => id !== playerId);
      if (!tRel.friendIds.includes(playerId)) tRel.friendIds = [playerId, ...tRel.friendIds];
    } else if (action === 'remove_friend') {
      tRel.friendIds = tRel.friendIds.filter((id) => id !== playerId);
    } else if (action === 'cancel_request') {
      tRel.incomingRequestIds = tRel.incomingRequestIds.filter((id) => id !== playerId);
    }
    db.relationsByPlayerId[targetPlayerId] = { ...tRel, updatedAt: Date.now() };
  }
  if (!DIRECT_GITHUB_TOKEN) return { synced: false, relationsByPlayerId: db.relationsByPlayerId };
  const commit = await writeJsonFile(
    SOCIAL_FILE_PATH,
    db,
    `chore(social): ${action} (${playerId})`,
    existing.sha
  );
  return { synced: commit.synced, relationsByPlayerId: db.relationsByPlayerId };
};

// =========================================================================
// PLAYER ACCOUNTS (1 archivo por cuenta de Google Play Games en data/players/)
// =========================================================================

export interface DirectPlayerAccountPayload {
  schemaVersion: 2;
  savedAt: number;
  playerId: string;
  gamerTag: string;
  keyCount: number;
  summary?: {
    playerName?: string;
    clanId?: string | null;
    clanName?: string | null;
    gold?: number;
    heroCount?: number;
    chapter?: number;
  };
  entries: Record<string, string>;
}

const GUEST_PLAY_GAMES_ID = 'G:0000000000';

export const sanitizeGitHubPlayerId = (playerId: string): string | null => {
  const raw = String(playerId || '').trim();
  if (!raw || raw === GUEST_PLAY_GAMES_ID) return null;
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  return safe.length >= 3 ? safe : null;
};

export const directLoadPlayerAccount = async (
  playerId: string
): Promise<{ found: boolean; data: DirectPlayerAccountPayload | null; sha: string | null }> => {
  const safeId = sanitizeGitHubPlayerId(playerId);
  if (!safeId) return { found: false, data: null, sha: null };
  const filePath = `data/players/${safeId}.json`;
  const existing = await readJsonFile<DirectPlayerAccountPayload>(filePath).catch(() => ({
    data: null,
    sha: null,
    htmlUrl: null,
  }));
  if (!existing.data || !existing.data.entries || typeof existing.data.entries !== 'object') {
    return { found: false, data: null, sha: existing.sha };
  }
  return { found: true, data: existing.data, sha: existing.sha };
};

export const directSavePlayerAccount = async (
  playerId: string,
  payload: DirectPlayerAccountPayload
): Promise<{ synced: boolean; url: string; message: string }> => {
  const safeId = sanitizeGitHubPlayerId(playerId);
  if (!safeId) {
    return { synced: false, url: DIRECT_GITHUB_REPO_URL, message: 'Se requiere cuenta de Google Play Games.' };
  }
  if (!DIRECT_GITHUB_TOKEN) {
    return { synced: false, url: DIRECT_GITHUB_REPO_URL, message: 'Token de GitHub no configurado.' };
  }
  const filePath = `data/players/${safeId}.json`;
  const commit = await writeJsonFile(
    filePath,
    payload,
    `chore(player): sync ${payload.gamerTag || safeId} (${payload.keyCount} claves)`
  );
  return { synced: commit.synced, url: commit.url, message: commit.message };
};
