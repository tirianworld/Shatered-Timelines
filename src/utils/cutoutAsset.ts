import { useEffect, useState } from 'react';

export type CutoutMode = 'dark-bg' | 'white-bg' | 'white-bg-and-center';

const cutoutCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

const isDarkPixel = (r: number, g: number, b: number) =>
  r < 34 && g < 34 && b < 34 && r + g + b < 84;

const isWhitePixel = (r: number, g: number, b: number) =>
  r > 225 && g > 225 && b > 225 && Math.max(r, g, b) - Math.min(r, g, b) < 28;

export const removeAssetBackground = (src: string, mode: CutoutMode): Promise<string> => {
  const cacheKey = `${mode}:${src}`;
  const cached = cutoutCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(cacheKey);
  if (pending) return pending;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(src);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const visited = new Uint8Array(w * h);
        const stack: number[] = [];

        const matches = (idx: number) => {
          const p = idx * 4;
          return mode === 'dark-bg'
            ? isDarkPixel(data[p], data[p + 1], data[p + 2])
            : isWhitePixel(data[p], data[p + 1], data[p + 2]);
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx] || !matches(idx)) return;
          visited[idx] = 1;
          stack.push(idx);
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        if (mode === 'white-bg-and-center') {
          const cx = Math.floor(w / 2);
          const cy = Math.floor(h / 2);
          for (let dy = -6; dy <= 6; dy++) {
            for (let dx = -6; dx <= 6; dx++) {
              enqueue(cx + dx, cy + dy);
            }
          }
        }

        while (stack.length > 0) {
          const idx = stack.pop()!;
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Feather 1px boundary slightly to eliminate halo pixels
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const hasTransparentNeighbor =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (!hasTransparentNeighbor) continue;
            const p = idx * 4;
            if (mode === 'dark-bg') {
              const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
              if (lum < 60) {
                data[p + 3] = Math.round(data[p + 3] * Math.min(1, lum / 60));
              }
            } else {
              const minC = Math.min(data[p], data[p + 1], data[p + 2]);
              if (minC > 195) {
                data[p + 3] = Math.round(data[p + 3] * Math.max(0.15, (255 - minC) / 60));
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const result = canvas.toDataURL('image/png');
        cutoutCache.set(cacheKey, result);
        resolve(result);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    inFlight.delete(cacheKey);
  });

  inFlight.set(cacheKey, job);
  return job;
};

export const useCutoutAsset = (src: string, mode: CutoutMode): string => {
  const cacheKey = `${mode}:${src}`;
  const [resolved, setResolved] = useState<string>(() => cutoutCache.get(cacheKey) || src);

  useEffect(() => {
    let active = true;
    const cached = cutoutCache.get(`${mode}:${src}`);
    if (cached) {
      setResolved(cached);
      return;
    }
    removeAssetBackground(src, mode).then((out) => {
      if (active) setResolved(out);
    });
    return () => {
      active = false;
    };
  }, [src, mode]);

  return resolved;
};

const trimmedCache = new Map<string, string>();
const trimmedInFlight = new Map<string, Promise<string>>();

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const isLikelyOpaqueJpeg = (src: string) => /\.jpe?g(\?|$|#)/i.test(src);

export const prepareCleanTrimmedSprite = (src: string): Promise<string> => {
  const cached = trimmedCache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = trimmedInFlight.get(src);
  if (pending) return pending;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve(src);
          return;
        }

        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const n = w * h;

        const sampleBorderIndices = [
          0,
          Math.floor(w / 2),
          w - 1,
          Math.floor(h / 2) * w,
          Math.floor(h / 2) * w + (w - 1),
          (h - 1) * w,
          (h - 1) * w + Math.floor(w / 2),
          (h - 1) * w + (w - 1),
        ];
        const hasOpaqueWhiteCorners = sampleBorderIndices.some((idx) => {
          const p = idx * 4;
          return data[p + 3] > 200 && isWhitePixel(data[p], data[p + 1], data[p + 2]);
        });

        // Fast-path: already-transparent PNG/WebP sprites that are already tightly framed
        if (!hasOpaqueWhiteCorners && !isLikelyOpaqueJpeg(src)) {
          let hasTopEdge = false;
          let hasBottomEdge = false;
          for (let x = 0; x < w; x++) {
            if (data[x * 4 + 3] > 20) hasTopEdge = true;
            if (data[((h - 1) * w + x) * 4 + 3] > 20) hasBottomEdge = true;
          }
          if (hasTopEdge && hasBottomEdge) {
            // Still apply lightweight anti-halo cleanup along existing semi-transparent edges
            const existingEdgeBg = new Uint8Array(n);
            for (let idx = 0; idx < n; idx++) {
              if (data[idx * 4 + 3] <= 24) {
                existingEdgeBg[idx] = 1;
                data[idx * 4 + 3] = 0;
              }
            }
            for (let y = 1; y < h - 1; y++) {
              const row = y * w;
              for (let x = 1; x < w - 1; x++) {
                const idx = row + x;
                if (existingEdgeBg[idx]) continue;
                const touchesBg =
                  existingEdgeBg[idx - 1] ||
                  existingEdgeBg[idx + 1] ||
                  existingEdgeBg[idx - w] ||
                  existingEdgeBg[idx + w];
                if (!touchesBg) continue;
                const p = idx * 4;
                const r = data[p];
                const g = data[p + 1];
                const b = data[p + 2];
                const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
                const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
                if (mn >= 215 && mx - mn <= 32) {
                  data[p + 3] = 0;
                }
              }
            }
            ctx.putImageData(imgData, 0, 0);
            const cleanedUrl = canvas.toDataURL('image/png');
            trimmedCache.set(src, cleanedUrl);
            resolve(cleanedUrl);
            return;
          }
        }

        if (hasOpaqueWhiteCorners) {
          const bg = new Uint8Array(n);
          const queue = new Int32Array(n);
          let qHead = 0;
          let qTail = 0;

          const isOuterBgWhite = (idx: number) => {
            const p = idx * 4;
            if (data[p + 3] <= 24) return true;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const sat = mx - mn;
            return (mn >= 206 && sat <= 38) || (r + g + b >= 686 && sat <= 44);
          };

          const enqueue = (x: number, y: number) => {
            if (x < 0 || x >= w || y < 0 || y >= h) return;
            const idx = y * w + x;
            if (bg[idx] || !isOuterBgWhite(idx)) return;
            bg[idx] = 1;
            queue[qTail++] = idx;
          };

          for (let x = 0; x < w; x++) {
            enqueue(x, 0);
            enqueue(x, h - 1);
          }
          for (let y = 0; y < h; y++) {
            enqueue(0, y);
            enqueue(w - 1, y);
          }

          while (qHead < qTail) {
            const idx = queue[qHead++];
            const x = idx % w;
            const y = (idx - x) / w;
            if (x + 1 < w) enqueue(x + 1, y);
            if (x > 0) enqueue(x - 1, y);
            if (y + 1 < h) enqueue(x, y + 1);
            if (y > 0) enqueue(x, y - 1);
          }

          // Pass 2: Punch out enclosed pure-white background fragments (between legs, arms, capes, flames)
          // while preserving character white features (eyes, teeth, Pepe's beard, Giovani's white feathers).
          const lowerSrc = src.toLowerCase();
          const hasLargeWhiteBody =
            lowerSrc.includes('pepe_loux') ||
            lowerSrc.includes('giovani') ||
            lowerSrc.includes('edacorn') ||
            lowerSrc.includes('lymeir');

          const seen = new Uint8Array(n);
          const compQueue = new Int32Array(n);
          const isPurePocketWhite = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            return mn >= 224 && mx - mn <= 26;
          };
          const isPocketEdgeWhite = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            return mn >= 198 && mx - mn <= 40;
          };

          for (let start = 0; start < n; start++) {
            if (bg[start] || seen[start] || !isPurePocketWhite(start)) continue;
            let cHead = 0;
            let cTail = 0;
            seen[start] = 1;
            compQueue[cTail++] = start;
            let sumX = 0;
            let sumY = 0;

            while (cHead < cTail) {
              const idx = compQueue[cHead++];
              const x = idx % w;
              const y = (idx - x) / w;
              sumX += x;
              sumY += y;
              if (x + 1 < w) {
                const ni = idx + 1;
                if (!bg[ni] && !seen[ni] && isPurePocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (x > 0) {
                const ni = idx - 1;
                if (!bg[ni] && !seen[ni] && isPurePocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (y + 1 < h) {
                const ni = idx + w;
                if (!bg[ni] && !seen[ni] && isPurePocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (y > 0) {
                const ni = idx - w;
                if (!bg[ni] && !seen[ni] && isPurePocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
            }

            const area = cTail;
            if (area < 2) continue;
            const cxNorm = sumX / area / w;
            const cyNorm = sumY / area / h;

            // Protect small eyes/teeth in upper-middle head zone without skipping armpit/elbow gaps
            if (area < 260 && cxNorm > 0.36 && cxNorm < 0.64 && cyNorm > 0.12 && cyNorm < 0.34) {
              continue;
            }
            // Protect Pepe's beard / Giovani's feathers / Edacorn's pale aura
            if (hasLargeWhiteBody && cyNorm < 0.72 && cxNorm > 0.14 && cxNorm < 0.86) {
              continue;
            }

            for (let i = 0; i < cTail; i++) {
              bg[compQueue[i]] = 1;
            }
            // Expand 1px into near-white transition pixels around the pocket
            for (let i = 0; i < cTail; i++) {
              const idx = compQueue[i];
              const x = idx % w;
              const y = (idx - x) / w;
              if (x + 1 < w && !bg[idx + 1] && isPocketEdgeWhite(idx + 1)) bg[idx + 1] = 1;
              if (x > 0 && !bg[idx - 1] && isPocketEdgeWhite(idx - 1)) bg[idx - 1] = 1;
              if (y + 1 < h && !bg[idx + w] && isPocketEdgeWhite(idx + w)) bg[idx + w] = 1;
              if (y > 0 && !bg[idx - w] && isPocketEdgeWhite(idx - w)) bg[idx - w] = 1;
            }
          }

          for (let idx = 0; idx < n; idx++) {
            if (bg[idx]) data[idx * 4 + 3] = 0;
          }

          // Pass 3: 3-pass anti-halo color decontamination on edge pixels
          const edgeBg = new Uint8Array(bg);
          for (let pass = 0; pass < 3; pass++) {
            const newlySoft: number[] = [];
            for (let y = 1; y < h - 1; y++) {
              const row = y * w;
              for (let x = 1; x < w - 1; x++) {
                const idx = row + x;
                if (edgeBg[idx]) continue;
                const touchesBg =
                  edgeBg[idx - 1] || edgeBg[idx + 1] || edgeBg[idx - w] || edgeBg[idx + w];
                if (!touchesBg) continue;
                const p = idx * 4;
                const r = data[p];
                const g = data[p + 1];
                const b = data[p + 2];
                const a = data[p + 3];
                if (a === 0) continue;
                const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
                const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
                const sat = mx - mn;

                if (mn >= 190 && sat <= 46) {
                  data[p + 3] = 0;
                  edgeBg[idx] = 1;
                  newlySoft.push(idx);
                } else if (mn >= 126 && sat <= 48) {
                  const alphaFactor = Math.max(0, Math.min(1, (194 - mn) / 72));
                  const nextAlpha = Math.round(a * alphaFactor);
                  if (nextAlpha < 48) {
                    data[p + 3] = 0;
                    newlySoft.push(idx);
                  } else {
                    data[p + 3] = nextAlpha;
                    data[p] = Math.round(r * 0.22);
                    data[p + 1] = Math.round(g * 0.19);
                    data[p + 2] = Math.round(b * 0.16);
                  }
                } else if (mn >= 168 && pass === 0) {
                  const alphaEst = Math.min(1, Math.max(0.08, (242 - mn) / 86));
                  if (alphaEst < 0.94) {
                    data[p + 3] = Math.round(a * alphaEst);
                    const invA = 1 / Math.max(0.2, alphaEst);
                    const whitePart = 255 * (1 - alphaEst);
                    data[p] = Math.max(0, Math.min(255, Math.round((r - whitePart) * invA)));
                    data[p + 1] = Math.max(0, Math.min(255, Math.round((g - whitePart) * invA)));
                    data[p + 2] = Math.max(0, Math.min(255, Math.round((b - whitePart) * invA)));
                  }
                }
              }
            }
            for (let i = 0; i < newlySoft.length; i++) {
              edgeBg[newlySoft[i]] = 1;
            }
          }

          ctx.putImageData(imgData, 0, 0);
        }

        // Trim transparent outer margins so the top of the character aligns flush with y=0
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX < minX || maxY < minY) {
          resolve(src);
          return;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = trimW;
        outCanvas.height = trimH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(src);
          return;
        }
        outCtx.drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        const result = outCanvas.toDataURL('image/png');
        trimmedCache.set(src, result);
        resolve(result);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    trimmedInFlight.delete(src);
  });

  trimmedInFlight.set(src, job);
  return job;
};

export const useCleanTrimmedSprite = (src: string): string => {
  const [resolved, setResolved] = useState<string>(
    () => trimmedCache.get(src) || (isLikelyOpaqueJpeg(src) ? TRANSPARENT_PIXEL : src)
  );

  useEffect(() => {
    let active = true;
    const cached = trimmedCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }
    if (isLikelyOpaqueJpeg(src)) {
      setResolved(TRANSPARENT_PIXEL);
    } else {
      setResolved(src);
    }
    prepareCleanTrimmedSprite(src).then((out) => {
      if (active) setResolved(out);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return resolved;
};


