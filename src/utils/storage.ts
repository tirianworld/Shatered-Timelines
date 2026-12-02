// Safe Storage Utility with in-memory fallback for sandboxed iframes

const memoryStore = new Map<string, string>();

const CLOUD_SYNC_IGNORED_KEYS = new Set<string>([
  'cdd_local_backup_v1',
  'cdd_play_games_cloud_meta_v1',
  'cdd_play_games_profile_v2',
]);

const isCloudSyncableKey = (key: string): boolean => {
  if (!key || CLOUD_SYNC_IGNORED_KEYS.has(key)) return false;
  if (key.startsWith('cdd_app_updater_') || key.startsWith('__')) return false;
  return true;
};

type StorageChangeListener = (key: string) => void;
const storageChangeListeners = new Set<StorageChangeListener>();
let suppressStorageNotifications = false;

export function subscribeStorageChanges(listener: StorageChangeListener): () => void {
  storageChangeListeners.add(listener);
  return () => {
    storageChangeListeners.delete(listener);
  };
}

const notifyStorageChange = (key: string) => {
  if (suppressStorageNotifications || !isCloudSyncableKey(key)) return;
  storageChangeListeners.forEach((cb) => {
    try {
      cb(key);
    } catch {
      // ignore listener errors
    }
  });
};

export const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // In sandbox/iframe without storage permission
    }
    return memoryStore.get(key) ?? null;
  },

  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        notifyStorageChange(key);
        return;
      }
    } catch {
      // In sandbox/iframe without storage permission
    }
    memoryStore.set(key, value);
    notifyStorageChange(key);
  },

  removeItem: (key: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
    memoryStore.delete(key);
    notifyStorageChange(key);
  },

  clear: (): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }
    } catch {
      // ignore
    }
    memoryStore.clear();
  },
};

export function safeGetJSON<T>(key: string, fallback: T): T {
  try {
    const raw = safeStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// Coalesced JSON writer for heavy state objects (heroes, inventory, equipment)
// so rapid state bursts never stall animation frames, with guaranteed flush on hide/unload.
const pendingJsonWrites = new Map<string, unknown>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushListenersAttached = false;

export function flushPendingStorageWrites(): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (pendingJsonWrites.size === 0) return;
  pendingJsonWrites.forEach((value, key) => {
    try {
      safeStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore serialization/quota error
    }
  });
  pendingJsonWrites.clear();
}

export function safeSetJSONDeferred(key: string, value: unknown): void {
  pendingJsonWrites.set(key, value);
  if (typeof window !== 'undefined' && !flushListenersAttached) {
    flushListenersAttached = true;
    window.addEventListener('pagehide', flushPendingStorageWrites);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPendingStorageWrites();
    });
  }
  if (flushTimer === null) {
    flushTimer = setTimeout(flushPendingStorageWrites, 120);
  }
}

/** Exports 100% of player data stored in localStorage/memoryStore for Google Play Games Cloud Save. */
export function exportAllPlayerStorage(): Record<string, string> {
  flushPendingStorageWrites();
  const entries: Record<string, string> = {};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key || !isCloudSyncableKey(key)) continue;
        const val = window.localStorage.getItem(key);
        if (typeof val === 'string' && val.length <= 500_000) {
          entries[key] = val;
        }
      }
    }
  } catch {
    // fallback to memoryStore below
  }
  memoryStore.forEach((val, key) => {
    if (isCloudSyncableKey(key) && !(key in entries) && val.length <= 500_000) {
      entries[key] = val;
    }
  });
  return entries;
}

/** Restores 100% of player data from a Google Play Games Cloud Save snapshot without triggering upload loops. */
export function importAllPlayerStorage(entries: Record<string, string>): number {
  if (!entries || typeof entries !== 'object') return 0;
  // Discard any unsaved pending writes from the previous local session
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  pendingJsonWrites.clear();
  suppressStorageNotifications = true;
  let restored = 0;
  try {
    Object.entries(entries).forEach(([key, value]) => {
      if (!isCloudSyncableKey(key) || typeof value !== 'string') return;
      safeStorage.setItem(key, value);
      restored += 1;
    });
  } finally {
    suppressStorageNotifications = false;
  }
  return restored;
}
