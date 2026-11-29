import { preloadImage } from './imageLoader';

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
    rect.bottom >= canvasRect.top - 120 &&
    rect.top <= canvasRect.bottom + 120 &&
    rect.right >= canvasRect.left - 80 &&
    rect.left <= canvasRect.right + 80
  );
};

const waitForSingleImg = (img: HTMLImageElement): Promise<void> => {
  const srcAttr = img.getAttribute('src');
  if (!srcAttr) return Promise.resolve();

  const tryDecode = () => {
    if (img.naturalWidth > 0 && typeof img.decode === 'function') {
      return Promise.race([img.decode().catch(() => undefined), delay(260)]);
    }
    return Promise.resolve();
  };

  if (img.complete) {
    return tryDecode();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
      resolve();
    };
    const onLoad = () => {
      tryDecode().finally(finish);
    };
    const onError = () => finish();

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
    const isLazy = img.loading === 'lazy';
    if (isLazy && !isRectVisibleInCanvas(img.getBoundingClientRect(), canvasRect)) {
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
 * Waits until React Suspense lazy views and all visible/eager images inside `#game-canvas`
 * have finished loading and decoding, bounded by a safe hard timeout so navigation never stalls.
 */
export const waitForCanvasMenuReady = async (
  canvasEl: HTMLElement | null,
  isCancelled: () => boolean,
  options?: { maxWaitMs?: number }
): Promise<void> => {
  if (!canvasEl) return;

  const maxWaitMs = options?.maxWaitMs ?? 3200;
  const deadline = performance.now() + maxWaitMs;

  const waitBody = async () => {
    // Allow React commit + initial child effects to mount
    await nextFrame();
    if (isCancelled()) return;
    await nextFrame();
    if (isCancelled()) return;

    // If a React.lazy route (e.g. TavernKitchenView) is still loading its JS chunk, wait for fallback to unmount
    while (
      !isCancelled() &&
      performance.now() < deadline &&
      canvasEl.querySelector('[data-curtain-suspense-pending="true"]')
    ) {
      await nextFrame();
    }
    if (isCancelled()) return;

    // One extra frame for newly mounted lazy content to render its <img> nodes
    await nextFrame();
    if (isCancelled()) return;

    const checkedImgs = new WeakSet<HTMLImageElement>();
    const checkedUrls = new Set<string>();

    // Up to 2 stability passes to catch images added in mount effects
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
