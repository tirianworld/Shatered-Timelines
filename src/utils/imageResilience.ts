import {
  buildFallbackCandidates,
  getResolvedImageUrl,
  isImageReady,
  markImageLoaded,
  preloadImage,
  registerResolvedImageUrl,
} from './imageLoader';

const GITHUB_RAW_MAIN = 'https://raw.githubusercontent.com/tirianworld/Shatered-Timelines/main/';

interface RecoveryState {
  originalSrc: string;
  queue: string[];
  attempt: number;
  timerId: number | null;
  startedAt: number;
}

const recoveryStates = new WeakMap<HTMLImageElement, RecoveryState>();
const loadStartTimes = new WeakMap<HTMLImageElement, number>();
let initialized = false;

const stripRetryQuery = (src: string): string => {
  const idx = src.indexOf('?img_retry=');
  if (idx >= 0) return src.slice(0, idx);
  const ampIdx = src.indexOf('&img_retry=');
  if (ampIdx >= 0) return src.slice(0, ampIdx);
  return src;
};

const toPathname = (rawSrc: string): string | null => {
  try {
    const u = new URL(rawSrc, window.location.origin);
    if (u.origin !== window.location.origin) return null;
    return u.pathname;
  } catch {
    return rawSrc.startsWith('/') ? rawSrc : null;
  }
};

const buildFullRecoveryQueue = (rawSrc: string): string[] => {
  const clean = stripRetryQuery(rawSrc);
  if (!clean || clean.startsWith('data:') || clean.startsWith('blob:')) {
    return [];
  }

  const queue: string[] = [];
  const pushUnique = (u: string) => {
    if (u && u !== clean && !queue.includes(u)) {
      queue.push(u);
    }
  };

  // 1. Extension & case fallbacks (.png/.jpg <-> .webp, lowercase filename)
  for (const cand of buildFallbackCandidates(clean)) {
    pushUnique(cand);
  }

  // 2. Clean cache-busted retries of the original URL (handles transient hiccups/aborts)
  const sep = clean.includes('?') ? '&' : '?';
  pushUnique(`${clean}${sep}img_retry=1`);
  pushUnique(`${clean}${sep}img_retry=2`);

  // 3. GitHub raw fallback for local game paths (works in web/dev preview if a local file is missing)
  const pathname = toPathname(clean);
  if (
    pathname &&
    (pathname.startsWith('/assets/') ||
      pathname.startsWith('/src/assets/') ||
      pathname.startsWith('/items/'))
  ) {
    let decoded = pathname;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      // keep raw
    }
    const trimmed = decoded.replace(/^\/+/, '');
    const encodeRepoPath = (p: string) =>
      p
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
    const repoPath = trimmed.startsWith('src/assets/') ? trimmed : `public/${trimmed}`;
    pushUnique(GITHUB_RAW_MAIN + encodeRepoPath(repoPath));
    if (/\.(png|jpe?g)$/i.test(repoPath)) {
      pushUnique(GITHUB_RAW_MAIN + encodeRepoPath(repoPath.replace(/\.(png|jpe?g)$/i, '.webp')));
    } else if (/\.webp$/i.test(repoPath)) {
      pushUnique(GITHUB_RAW_MAIN + encodeRepoPath(repoPath.replace(/\.webp$/i, '.png')));
    }
  }

  return queue;
};

const clearStateTimer = (state: RecoveryState | undefined) => {
  if (state && state.timerId !== null) {
    window.clearTimeout(state.timerId);
    state.timerId = null;
  }
};

const attemptRecovery = (img: HTMLImageElement, event?: Event): boolean => {
  const attrSrc = img.getAttribute('src') || '';
  if (!attrSrc || attrSrc.startsWith('data:') || attrSrc.startsWith('blob:')) {
    return false;
  }

  const cleanCurrent = stripRetryQuery(attrSrc);
  let state = recoveryStates.get(img);

  // Reset state if React assigned a genuinely new original src
  if (
    !state ||
    (state.originalSrc !== cleanCurrent &&
      !state.queue.includes(attrSrc) &&
      !state.queue.includes(cleanCurrent) &&
      img.dataset.resilienceSrc !== attrSrc)
  ) {
    clearStateTimer(state);
    state = {
      originalSrc: cleanCurrent,
      queue: buildFullRecoveryQueue(cleanCurrent),
      attempt: 0,
      timerId: null,
      startedAt: performance.now(),
    };
    recoveryStates.set(img, state);
  }

  if (state.attempt >= state.queue.length) {
    return false;
  }

  // Intercept error so component onError handlers don't hide/replace the image prematurely
  if (event) {
    event.stopImmediatePropagation();
  }

  const nextUrl = state.queue[state.attempt++];
  const delayMs = nextUrl.includes('img_retry=2')
    ? 650
    : nextUrl.includes('img_retry=1')
    ? 180
    : 0;

  clearStateTimer(state);
  const applyNext = () => {
    if (!img.isConnected) return;
    img.dataset.resilienceSrc = nextUrl;
    loadStartTimes.set(img, performance.now());
    img.src = nextUrl;
  };

  if (delayMs > 0) {
    state.timerId = window.setTimeout(applyNext, delayMs);
  } else {
    applyNext();
  }
  return true;
};

const enhanceImgNode = (img: HTMLImageElement) => {
  const src = img.getAttribute('src');
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) {
    return;
  }

  // Upgrade lazy loading inside the game canvas so images never pop in bit-by-bit
  if (img.loading === 'lazy') {
    img.loading = 'eager';
  }

  // Apply previously discovered working fallback URL immediately
  const resolved = getResolvedImageUrl(src);
  if (resolved && resolved !== src) {
    img.dataset.resilienceSrc = resolved;
    img.setAttribute('src', resolved);
  }

  // If bitmap is already decoded in RAM cache, paint synchronously on frame 0 (zero blank flash)
  if (isImageReady(resolved || src)) {
    img.decoding = 'sync';
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    } catch {
      // ignore
    }
  } else {
    img.decoding = 'async';
    try {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
    } catch {
      // ignore
    }
    if (!loadStartTimes.has(img)) {
      loadStartTimes.set(img, performance.now());
    }
  }

  // Already loaded cleanly -> pin in RAM LRU cache
  if (img.complete && img.naturalWidth > 0) {
    markImageLoaded(resolved || src, img);
    return;
  }

  // Already failed before our error listener caught it -> recover immediately
  if (img.complete && img.naturalWidth === 0) {
    attemptRecovery(img);
  }
};

const scanSubtree = (node: Node) => {
  if (node instanceof HTMLImageElement) {
    enhanceImgNode(node);
    return;
  }
  if (node instanceof HTMLElement) {
    const imgs = node.querySelectorAll('img');
    for (let i = 0; i < imgs.length; i++) {
      enhanceImgNode(imgs[i]);
    }
  }
};

/**
 * Installs global self-healing + instant-paint orchestration for every <img> in the app.
 * Safe to call once at startup before React mounts.
 */
export const initImageResilience = () => {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  initialized = true;

  // 1. Capture-phase LOAD listener: pin every successfully loaded image in our decoded RAM cache
  window.addEventListener(
    'load',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      if (target.naturalWidth <= 0) return;

      const attrSrc = target.getAttribute('src') || target.currentSrc || '';
      const state = recoveryStates.get(target);
      if (state) {
        clearStateTimer(state);
        registerResolvedImageUrl(state.originalSrc, attrSrc);
        markImageLoaded(state.originalSrc, target);
        recoveryStates.delete(target);
      }
      if (attrSrc) {
        markImageLoaded(attrSrc, target);
      }
      loadStartTimes.delete(target);
    },
    true
  );

  // 2. Capture-phase ERROR listener: automatically recover ANY broken image before UI hides it
  window.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      attemptRecovery(target, event);
    },
    true
  );

  // 3. MutationObserver: eagerly upgrade every new/updated <img> for instant zero-flash painting
  const startObserver = () => {
    const root = document.body || document.documentElement;
    if (!root) return;
    scanSubtree(root);

    const observer = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'childList') {
          for (let j = 0; j < m.addedNodes.length; j++) {
            scanSubtree(m.addedNodes[j]);
          }
        } else if (m.type === 'attributes' && m.target instanceof HTMLImageElement) {
          enhanceImgNode(m.target);
        }
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'loading'],
    });
  };

  if (document.body) {
    startObserver();
  } else {
    window.addEventListener('DOMContentLoaded', startObserver, { once: true });
  }

  // 4. Lightweight watchdog: heals any broken/stalled visible images so nothing EVER stays blank
  window.setInterval(() => {
    const container = document.getElementById('game-canvas') || document.body;
    if (!container) return;
    const now = performance.now();
    const imgs = container.querySelectorAll('img');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:') || src.startsWith('blob:')) continue;

      if (img.complete && img.naturalWidth === 0) {
        attemptRecovery(img);
      } else if (!img.complete) {
        const started = loadStartTimes.get(img);
        if (started === undefined) {
          loadStartTimes.set(img, now);
        } else if (now - started > 7500) {
          // Stalled request -> force recovery retry
          loadStartTimes.set(img, now);
          attemptRecovery(img);
        }
      } else if (img.naturalWidth > 0 && !isImageReady(src)) {
        markImageLoaded(src, img);
      }
    }
  }, 3000);

  // 5. Re-warm when coming back online after a brief drop
  window.addEventListener('online', () => {
    const imgs = document.querySelectorAll('img');
    imgs.forEach((img) => {
      const src = img.getAttribute('src');
      if (src && img.complete && img.naturalWidth === 0) {
        recoveryStates.delete(img);
        attemptRecovery(img);
        void preloadImage(src, { priority: 'high', decode: true });
      }
    });
  });
};
