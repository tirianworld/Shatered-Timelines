import { ClanData, ClanMember, GitHubSyncStatus } from '../types/clan';
import { safeStorage } from '../utils/storage';
import { apiUrl } from '../utils/api';
import {
  directJoinOrder,
  directLeaveOrder,
  directLoadOrders,
  directSaveOrder,
  directSyncOrders,
  shouldUseDirectGitHub,
} from './directGitHubClient';

const STATUS_STORAGE_KEY = 'cdd_orders_sync_status_v2';
const REQUEST_TIMEOUT_MS = 12000;

export interface OrdersSnapshot {
  orders: ClanData[];
  source: 'github' | 'local';
  syncedAt: number | null;
}

export interface OrderMutationResult {
  success: boolean;
  synced: boolean;
  order?: ClanData;
  sha: string | null;
  url: string | null;
  message: string;
}

export interface OrdersSyncResult extends OrdersSnapshot {
  success: boolean;
  synced: boolean;
  sha: string | null;
  url: string | null;
  message: string;
}

interface OrdersApiResponse {
  success?: boolean;
  orders?: ClanData[];
  order?: ClanData;
  orderCount?: number;
  source?: 'github' | 'local';
  updatedAt?: number;
  synced?: boolean;
  sha?: string | null;
  url?: string | null;
  message?: string;
  repo?: {
    url?: string;
    path?: string;
    tokenConfigured?: boolean;
  };
}

const REPO_URL = 'https://github.com/tirianworld/CddGachaDatos';

type StatusListener = (status: GitHubSyncStatus) => void;

const fetchWithTimeout = async (input: string, init?: RequestInit): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const formatSyncTime = () =>
  new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/**
 * Cliente de la base de órdenes alojada en GitHub.
 * No guarda ningún token en el navegador: el servidor es quien comitea con sus credenciales.
 */
class GitHubClanService {
  private status: GitHubSyncStatus = {
    lastSyncTime: null,
    lastCommitSha: null,
    lastSyncStatus: 'idle',
    errorMessage: null,
    remoteUrl: REPO_URL,
    source: null,
    orderCount: 0,
  };
  private listeners: Set<StatusListener> = new Set();

  constructor() {
    try {
      const raw = safeStorage.getItem(STATUS_STORAGE_KEY);
      if (raw) {
        this.status = { ...this.status, ...JSON.parse(raw) };
      }
    } catch {
      // Estado por defecto si la caché está corrupta
    }
  }

  private saveStatus() {
    try {
      safeStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(this.status));
    } catch {
      // Ignorado: la sincronización no depende de la caché
    }
    this.notify();
  }

  public subscribeStatus(cb: StatusListener): () => void {
    this.listeners.add(cb);
    cb(this.getStatus());
    return () => this.listeners.delete(cb);
  }

  private notify() {
    const snapshot = this.getStatus();
    this.listeners.forEach((cb) => {
      try {
        cb(snapshot);
      } catch (err) {
        console.error(err);
      }
    });
  }

  public getStatus(): GitHubSyncStatus {
    return { ...this.status };
  }

  public getRepoUrl(): string {
    return this.status.remoteUrl || REPO_URL;
  }

  private beginSync() {
    this.status.lastSyncStatus = 'syncing';
    this.status.errorMessage = null;
    this.notify();
  }

  private applySuccess(repoUrl?: string, sha?: string | null, orderCount?: number, source?: 'github' | 'local') {
    this.status.lastSyncStatus = 'success';
    this.status.lastSyncTime = formatSyncTime();
    this.status.errorMessage = null;
    if (sha) this.status.lastCommitSha = sha;
    if (repoUrl) this.status.remoteUrl = repoUrl;
    if (typeof orderCount === 'number') this.status.orderCount = orderCount;
    if (source) this.status.source = source;
    this.saveStatus();
  }

  private applyLocalOnly(message: string, orderCount?: number) {
    this.status.lastSyncStatus = 'local';
    this.status.lastSyncTime = formatSyncTime();
    this.status.errorMessage = message;
    this.status.source = 'local';
    if (typeof orderCount === 'number') this.status.orderCount = orderCount;
    this.saveStatus();
  }

  private applyError(message: string) {
    this.status.lastSyncStatus = 'error';
    this.status.errorMessage = message;
    this.saveStatus();
  }

  /** Descarga todas las órdenes (y sus jugadores) desde la base de GitHub. */
  public async loadOrders(): Promise<OrdersSnapshot | null> {
    this.beginSync();
    if (shouldUseDirectGitHub()) {
      try {
        const res = await directLoadOrders();
        this.applySuccess(res.repoUrl, null, res.orders.length, 'github');
        return { orders: res.orders, source: 'github', syncedAt: res.syncedAt };
      } catch (err: any) {
        this.applyError(err?.message || 'No se pudo conectar con GitHub.');
        return null;
      }
    }
    try {
      const res = await fetchWithTimeout(apiUrl('/api/orders'), { cache: 'no-store' });
      const data = (await res.json()) as OrdersApiResponse;
      if (!res.ok || !data.success) {
        throw new Error(data.message || `El servidor respondió ${res.status}`);
      }

      const orders = Array.isArray(data.orders) ? data.orders : [];
      const source = data.source || 'local';
      this.applySuccess(data.repo?.url, null, orders.length, source);
      return { orders, source, syncedAt: data.updatedAt ?? null };
    } catch {
      try {
        const fallback = await directLoadOrders();
        this.applySuccess(fallback.repoUrl, null, fallback.orders.length, 'github');
        return { orders: fallback.orders, source: 'github', syncedAt: fallback.syncedAt };
      } catch (err: any) {
        this.applyError(
          err?.name === 'AbortError'
            ? 'La sede tardó demasiado en responder.'
            : err?.message || 'No se pudo conectar con la sede remota.'
        );
        return null;
      }
    }
  }

  /** Fusiona y sincroniza explícitamente órdenes locales con GitHub (mismo repo que la casa de subastas). */
  public async syncOrders(localOrders?: ClanData[]): Promise<OrdersSyncResult> {
    this.beginSync();
    if (shouldUseDirectGitHub()) {
      try {
        const res = await directSyncOrders(localOrders);
        if (res.synced) {
          this.applySuccess(res.url || undefined, res.sha, res.orders.length, 'github');
        } else {
          this.applyError(res.message);
        }
        return res;
      } catch (err: any) {
        const message = err?.message || 'Error al sincronizar órdenes con GitHub.';
        this.applyError(message);
        return {
          success: false,
          synced: false,
          orders: [],
          source: 'local',
          syncedAt: null,
          sha: null,
          url: null,
          message,
        };
      }
    }
    try {
      const res = await fetchWithTimeout(apiUrl('/api/orders/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(localOrders && localOrders.length > 0 ? { orders: localOrders } : {}),
      });
      const data = (await res.json()) as OrdersApiResponse;
      if (!res.ok || !data.success) {
        const message = data.message || `El servidor respondió ${res.status}`;
        this.applyError(message);
        return {
          success: false,
          synced: false,
          orders: [],
          source: 'local',
          syncedAt: null,
          sha: null,
          url: null,
          message,
        };
      }

      const orders = Array.isArray(data.orders) ? data.orders : [];
      const synced = Boolean(data.synced);
      const source = data.source || (synced ? 'github' : 'local');
      if (synced) {
        this.applySuccess(data.url || data.repo?.url, data.sha ?? null, orders.length, 'github');
      } else {
        this.applyLocalOnly(data.message || 'Guardado en el servidor, pendiente de GitHub.', orders.length);
      }

      return {
        success: true,
        synced,
        orders,
        source,
        syncedAt: data.updatedAt ?? null,
        sha: data.sha ?? null,
        url: data.url ?? data.repo?.url ?? null,
        message: data.message || 'Órdenes sincronizadas.',
      };
    } catch {
      try {
        const fallback = await directSyncOrders(localOrders);
        if (fallback.synced) {
          this.applySuccess(fallback.url || undefined, fallback.sha, fallback.orders.length, 'github');
        } else {
          this.applyError(fallback.message);
        }
        return fallback;
      } catch (err: any) {
        const message =
          err?.name === 'AbortError' ? 'La sede tardó demasiado en responder.' : err?.message || 'Error de red.';
        this.applyError(message);
        return {
          success: false,
          synced: false,
          orders: [],
          source: 'local',
          syncedAt: null,
          sha: null,
          url: null,
          message,
        };
      }
    }
  }

  /** Crea o actualiza una orden completa, incluida su plantilla de jugadores. */
  public async saveOrder(order: ClanData, message?: string): Promise<OrderMutationResult> {
    if (shouldUseDirectGitHub()) {
      return this.runDirectMutation(() => directSaveOrder(order, message));
    }
    return this.mutate('/api/orders/save', { order, message }, () => directSaveOrder(order, message));
  }

  /** Añade o actualiza un jugador dentro de una orden existente. */
  public async joinOrder(orderId: string, member: ClanMember): Promise<OrderMutationResult> {
    if (shouldUseDirectGitHub()) {
      return this.runDirectMutation(() => directJoinOrder(orderId, member));
    }
    return this.mutate('/api/orders/join', { orderId, member }, () => directJoinOrder(orderId, member));
  }

  /** Elimina a un jugador de una orden existente. */
  public async leaveOrder(orderId: string, playerId: string, gamerTag?: string): Promise<OrderMutationResult> {
    if (shouldUseDirectGitHub()) {
      return this.runDirectMutation(() => directLeaveOrder(orderId, playerId, gamerTag));
    }
    return this.mutate('/api/orders/leave', { orderId, playerId, gamerTag }, () =>
      directLeaveOrder(orderId, playerId, gamerTag)
    );
  }

  private async runDirectMutation(
    fn: () => Promise<OrderMutationResult & { orderCount?: number }>
  ): Promise<OrderMutationResult> {
    this.beginSync();
    try {
      const res = await fn();
      if (res.success && res.synced) {
        this.applySuccess(res.url || undefined, res.sha, res.orderCount ?? this.status.orderCount, 'github');
      } else {
        this.applyError(res.message);
      }
      return res;
    } catch (err: any) {
      const message = err?.message || 'Error al guardar en GitHub.';
      this.applyError(message);
      return { success: false, synced: false, sha: null, url: null, message };
    }
  }

  private async mutate(
    path: string,
    body: Record<string, unknown>,
    directFallback?: () => Promise<OrderMutationResult & { orderCount?: number }>
  ): Promise<OrderMutationResult> {
    this.beginSync();
    try {
      const res = await fetchWithTimeout(apiUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as OrdersApiResponse;

      if (!res.ok || !data.success) {
        const message = data.message || `El servidor respondió ${res.status}`;
        this.applyError(message);
        return { success: false, synced: false, sha: null, url: null, message };
      }

      const synced = Boolean(data.synced);
      const nextCount = typeof data.orderCount === 'number' ? data.orderCount : this.status.orderCount;
      if (synced) {
        this.applySuccess(data.url || data.repo?.url || undefined, data.sha ?? null, nextCount, 'github');
      } else {
        this.applyLocalOnly(data.message || 'Guardado en el servidor, pendiente de GitHub.', nextCount);
      }

      return {
        success: true,
        synced,
        order: data.order,
        sha: data.sha ?? null,
        url: data.url ?? data.repo?.url ?? null,
        message: data.message || 'Orden guardada.',
      };
    } catch (err: any) {
      if (directFallback) {
        return this.runDirectMutation(directFallback);
      }
      const message =
        err?.name === 'AbortError' ? 'La sede tardó demasiado en responder.' : err?.message || 'Error de red.';
      this.applyError(message);
      return { success: false, synced: false, sha: null, url: null, message };
    }
  }
}

export const githubClanService = new GitHubClanService();
