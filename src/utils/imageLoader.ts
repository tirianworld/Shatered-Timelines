// Cola de precarga, cache LRU de bitmaps decodificados en RAM y recuperacion automatica de imagenes.
type Priority = 'high' | 'low';

const MAX_DECODED_CACHE = 280;
const MAX_LOW_CONCURRENCY = 8;
const MAX_HIGH_CONCURRENCY = 16;
const LOAD_TIMEOUT_MS = 7000;

// Mantiene referencias vivas a HTMLImageElement ya decodificados para que WebView/Chrome
// no desaloje los bitmaps de RAM/GPU entre pestañas (pintado instantaneo en 0ms).
const decodedBitmapCache = new Map<string, HTMLImageElement>();
const loadedUrls = new Set<string>();
const resolvedUrlMap = new Map<string, string>();
const inFlight = new Map<string, Promise<boolean>>();

const highQueue: Array<() => void> = [];
const lowQueue: Array<() => void> = [];
let activeHighCount = 0;
let activeLowCount = 0;

const normalizeKey = (src: string): string => {
  if (!src) return '';
  try {
    const idx = src.indexOf('?img_retry=');
    return idx >= 0 ? src.slice(0, idx) : src;
  } catch {
    return src;
  }
};

const touchDecodedCache = (key: string, img: HTMLImageElement) => {
  if (!key) return;
  if (decodedBitmapCache.has(key)) {
    decodedBitmapCache.delete(key);
  }
  decodedBitmapCache.set(key, img);
  while (decodedBitmapCache.size > MAX_DECODED_CACHE) {
    const oldestKey = decodedBitmapCache.keys().next().value;
    if (!oldestKey) break;
    decodedBitmapCache.delete(oldestKey);
  }
};

export const markImageLoaded = (src: string, img?: HTMLImageElement | null) => {
  const key = normalizeKey(src);
  if (!key) return;
  loadedUrls.add(key);
  if (img && img.naturalWidth > 0) {
    touchDecodedCache(key, img);
  }
};

export const isImageReady = (src: string): boolean => {
  const key = normalizeKey(src);
  if (!key) return false;
  if (decodedBitmapCache.has(key)) {
    const cached = decodedBitmapCache.get(key)!;
    // Touch LRU
    decodedBitmapCache.delete(key);
    decodedBitmapCache.set(key, cached);
    return cached.complete && cached.naturalWidth > 0;
  }
  return loadedUrls.has(key);
};

export const getResolvedImageUrl = (src: string): string => {
  const key = normalizeKey(src);
  return resolvedUrlMap.get(key) || src;
};

export const registerResolvedImageUrl = (originalSrc: string, workingSrc: string) => {
  const key = normalizeKey(originalSrc);
  const cleanWorking = normalizeKey(workingSrc);
  if (key && cleanWorking && key !== cleanWorking) {
    resolvedUrlMap.set(key, cleanWorking);
  }
};

export const buildFallbackCandidates = (src: string): string[] => {
  const clean = normalizeKey(src);
  if (!clean || clean.startsWith('data:') || clean.startsWith('blob:')) {
    return [];
  }

  const candidates: string[] = [];
  const pushUnique = (u: string) => {
    if (u && u !== clean && !candidates.includes(u)) {
      candidates.push(u);
    }
  };

  const remembered = resolvedUrlMap.get(clean);
  if (remembered) pushUnique(remembered);

  const qIdx = clean.indexOf('?');
  const pathPart = qIdx >= 0 ? clean.slice(0, qIdx) : clean;
  const queryPart = qIdx >= 0 ? clean.slice(qIdx) : '';

  // 1. Extension swap (.png/.jpg/.jpeg <-> .webp)
  if (/\.(png|jpe?g)$/i.test(pathPart)) {
    pushUnique(pathPart.replace(/\.(png|jpe?g)$/i, '.webp') + queryPart);
  } else if (/\.webp$/i.test(pathPart)) {
    pushUnique(pathPart.replace(/\.webp$/i, '.png') + queryPart);
  }

  // 2. Lowercase filename variant
  const slash = pathPart.lastIndexOf('/');
  if (slash >= 0) {
    const dir = pathPart.slice(0, slash + 1);
    const file = pathPart.slice(slash + 1);
    const lowerFile = file.toLowerCase();
    if (lowerFile !== file) {
      pushUnique(dir + lowerFile + queryPart);
      if (/\.(png|jpe?g)$/i.test(lowerFile)) {
        pushUnique(dir + lowerFile.replace(/\.(png|jpe?g)$/i, '.webp') + queryPart);
      }
    }
  }

  return candidates;
};

const pumpQueues = () => {
  while (activeHighCount < MAX_HIGH_CONCURRENCY && highQueue.length > 0) {
    const next = highQueue.shift();
    if (next) next();
  }
  while (activeLowCount < MAX_LOW_CONCURRENCY && lowQueue.length > 0) {
    const next = lowQueue.shift();
    if (next) next();
  }
};

const attemptSingleLoad = (
  url: string,
  shouldDecode: boolean,
  priority: Priority
): Promise<HTMLImageElement | null> => {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority =
        priority === 'high' ? 'high' : 'low';
    } catch {
      // fetchPriority unsupported
    }

    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, LOAD_TIMEOUT_MS);

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(ok && img.naturalWidth > 0 ? img : null);
    };

    img.onload = () => {
      if (shouldDecode && typeof img.decode === 'function') {
        Promise.race([
          img.decode().catch(() => undefined),
          new Promise<void>((r) => window.setTimeout(r, 450)),
        ]).finally(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
};

const loadAndDecodeWithRecovery = async (
  src: string,
  shouldDecode: boolean,
  priority: Priority
): Promise<boolean> => {
  const key = normalizeKey(src);
  const initialUrl = getResolvedImageUrl(key);

  const first = await attemptSingleLoad(initialUrl, shouldDecode, priority);
  if (first) {
    loadedUrls.add(key);
    touchDecodedCache(key, first);
    inFlight.delete(key);
    return true;
  }

  // Try extension/case fallbacks + 1 clean cache-busted retry
  const candidates = buildFallbackCandidates(key);
  const sep = key.includes('?') ? '&' : '?';
  candidates.push(`${key}${sep}img_retry=1`);

  for (const candidate of candidates) {
    const recovered = await attemptSingleLoad(candidate, shouldDecode, priority);
    if (recovered) {
      loadedUrls.add(key);
      registerResolvedImageUrl(key, candidate);
      touchDecodedCache(key, recovered);
      inFlight.delete(key);
      return true;
    }
  }

  inFlight.delete(key);
  return false;
};

export const preloadImage = (
  src: string,
  options: { priority?: Priority; decode?: boolean } = {}
): Promise<void> => {
  const key = normalizeKey(src);
  if (!key) return Promise.resolve();
  if (isImageReady(key)) return Promise.resolve();

  const existing = inFlight.get(key);
  if (existing) return existing.then(() => undefined);

  const { priority = 'low', decode = true } = options;

  const p = new Promise<boolean>((resolve) => {
    const run = () => {
      if (priority === 'high') {
        activeHighCount++;
      } else {
        activeLowCount++;
      }
      loadAndDecodeWithRecovery(key, decode, priority).then((ok) => {
        if (priority === 'high') {
          activeHighCount = Math.max(0, activeHighCount - 1);
        } else {
          activeLowCount = Math.max(0, activeLowCount - 1);
        }
        pumpQueues();
        resolve(ok);
      });
    };

    if (priority === 'high') {
      highQueue.push(run);
    } else {
      lowQueue.push(run);
    }
    pumpQueues();
  });

  inFlight.set(key, p);
  return p.then(() => undefined);
};

export const preloadImageUrls = async (
  urls: string[],
  options: { priority?: Priority; decode?: boolean; timeoutMs?: number } = {}
): Promise<void> => {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return;

  const all = Promise.all(
    unique.map((u) => preloadImage(u, { priority: options.priority ?? 'high', decode: options.decode ?? true }))
  ).then(() => undefined);

  if (options.timeoutMs && options.timeoutMs > 0) {
    await Promise.race([
      all,
      new Promise<void>((resolve) => window.setTimeout(resolve, options.timeoutMs)),
    ]);
  } else {
    await all;
  }
};

export const preloadImageBatch = (
  urls: string[],
  options: { priority?: Priority; decode?: boolean } = {}
): (() => void) => {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return () => undefined;

  if (options.priority === 'high') {
    unique.forEach((u) => {
      void preloadImage(u, options);
    });
    return () => undefined;
  }

  let cancelled = false;
  const schedule = () => {
    if (cancelled) return;
    unique.forEach((u) => {
      void preloadImage(u, options);
    });
  };

  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    const id = (
      window as unknown as {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback(schedule, { timeout: 250 });
    return () => {
      cancelled = true;
      (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
    };
  }
  const timer = setTimeout(schedule, 50);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
};
