import { isImageReady, markImageLoaded, preloadImage } from './imageLoader';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 16);
    }
  });

const extractCssUrls = (value: string): string[] => {
  if (!value || value === 'none') return [];
  const urls: string[] = [];
  const regex = /url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    const raw = match[1]?.trim();
    if (raw && !raw.startsWith('data:') && !raw.startsWith('blob:')) {
      urls.push(raw);
    }
  }
  return urls;
};

const isRectVisibleInCanvas = (rect: DOMRect, canvasRect: DOMRect): boolean => {
  if (rect.width <= 0 || rect.height <= 0) return false;
  return (
    rect.bottom >= canvasRect.top - 260 &&
    rect.top <= canvasRect.bottom + 260 &&
    rect.right >= canvasRect.left - 120 &&
    rect.left <= canvasRect.right + 120
  );
};

const waitForSingleImg = (img: HTMLImageElement): Promise<void> => {
  const srcAttr = img.getAttribute('src');
  if (!srcAttr) return Promise.resolve();

  // Force eager loading so nothing waits behind scroll boundaries
  if (img.loading === 'lazy') {
    img.loading = 'eager';
  }

  // Instant fast-path when already decoded in RAM cache
  if (img.complete && img.naturalWidth > 0 && isImageReady(srcAttr)) {
    img.decoding = 'sync';
    return Promise.resolve();
  }

  const tryDecode = () => {
    if (img.naturalWidth > 0) {
      markImageLoaded(srcAttr, img);
      if (typeof img.decode === 'function') {
        return Promise.race([img.decode().catch(() => undefined), delay(280)]);
      }
    }
    return Promise.resolve();
  };

  if (img.complete && img.naturalWidth > 0) {
    return tryDecode();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const safety = window.setTimeout(() => finish(), 2400);
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(safety);
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
      resolve();
    };
    const onLoad = () => {
      tryDecode().finally(finish);
    };
    const onError = () => {
      // Allow self-healing resilience engine a brief moment to swap fallback URL
      window.setTimeout(() => {
        if (img.complete && img.naturalWidth > 0) {
          tryDecode().finally(finish);
        } else {
          finish();
        }
      }, 250);
    };

    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
  });
};

const collectPendingAssets = (canvasEl: HTMLElement): { imgs: HTMLImageElement[]; bgUrls: string[] } => {
  const canvasRect = canvasEl.getBoundingClientRect();
  const allImgs = Array.from(canvasEl.querySelectorAll('img'));
  const imgs: HTMLImageElement[] = [];

  for (const img of allImgs) {
    if (img.closest('[data-curtain-overlay="true"]')) continue;
    if (!img.getAttribute('src')) continue;
    // Wait for all images inside or near the viewport (even if originally marked lazy)
    const rect = img.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && !isRectVisibleInCanvas(rect, canvasRect)) {
      // Still warm offscreen list images in background without blocking curtain opening
      const offscreenSrc = img.getAttribute('src');
      if (offscreenSrc && !isImageReady(offscreenSrc)) {
        void preloadImage(offscreenSrc, { priority: 'low', decode: true });
      }
      continue;
    }
    imgs.push(img);
  }

  const bgUrlSet = new Set<string>();
  const bgNodes = Array.from(canvasEl.querySelectorAll<HTMLElement>('[style*="background"]'));
  for (const el of bgNodes) {
    if (el.closest('[data-curtain-overlay="true"]')) continue;
    if (!isRectVisibleInCanvas(el.getBoundingClientRect(), canvasRect)) continue;
    const inlineBg = el.style.backgroundImage || el.style.background;
    for (const url of extractCssUrls(inlineBg)) {
      bgUrlSet.add(url);
    }
  }

  return { imgs, bgUrls: Array.from(bgUrlSet) };
};

/**
 * Waits until React Suspense lazy views and all visible images inside `#game-canvas`
 * have finished loading and decoding, bounded by a safe hard timeout so navigation never stalls.
 */
export const waitForCanvasMenuReady = async (
  canvasEl: HTMLElement | null,
  isCancelled: () => boolean,
  options?: { maxWaitMs?: number }
): Promise<void> => {
  if (!canvasEl) return;

  const maxWaitMs = options?.maxWaitMs ?? 3500;
  const deadline = performance.now() + maxWaitMs;

  const waitBody = async () => {
    await nextFrame();
    if (isCancelled()) return;
    await nextFrame();
    if (isCancelled()) return;

    // Wait for React.lazy route JS chunk to finish mounting
    while (
      !isCancelled() &&
      performance.now() < deadline &&
      canvasEl.querySelector('[data-curtain-suspense-pending="true"]')
    ) {
      await nextFrame();
    }
    if (isCancelled()) return;

    await nextFrame();
    if (isCancelled()) return;

    const checkedImgs = new WeakSet<HTMLImageElement>();
    const checkedUrls = new Set<string>();

    for (let pass = 0; pass < 3; pass++) {
      if (isCancelled() || performance.now() >= deadline) break;

      const { imgs, bgUrls } = collectPendingAssets(canvasEl);
      const promises: Promise<void>[] = [];

      for (const img of imgs) {
        if (!checkedImgs.has(img)) {
          checkedImgs.add(img);
          promises.push(waitForSingleImg(img));
        }
      }

      for (const url of bgUrls) {
        if (!checkedUrls.has(url)) {
          checkedUrls.add(url);
          promises.push(preloadImage(url, { priority: 'high', decode: true }));
        }
      }

      if (promises.length === 0) {
        if (pass > 0) break;
      } else {
        const remainingMs = Math.max(0, deadline - performance.now());
        await Promise.race([Promise.all(promises), delay(remainingMs)]);
      }

      if (isCancelled() || performance.now() >= deadline) break;
      await nextFrame();

      const nextCheck = collectPendingAssets(canvasEl);
      const hasNewAssets =
        nextCheck.imgs.some((img) => !checkedImgs.has(img)) ||
        nextCheck.bgUrls.some((url) => !checkedUrls.has(url));
      if (!hasNewAssets) break;
    }
  };

  await Promise.race([waitBody(), delay(maxWaitMs)]);
};
