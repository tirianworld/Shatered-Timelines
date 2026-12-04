import { useEffect, useState } from 'react';

export interface ModularCropRect {
  /** Source pixel or normalized (0..1 if <= 1) X offset */
  x: number;
  /** Source pixel or normalized (0..1 if <= 1) Y offset */
  y: number;
  /** Source pixel or normalized (0..1 if <= 1) width */
  w: number;
  /** Source pixel or normalized (0..1 if <= 1) height */
  h: number;
}

export interface ModularPunchZone {
  /** Normalized 0..1 bounds inside the cropped image */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ModularCutoutOptions {
  /**
   * Whether to punch out enclosed white background pockets inside the sprite
   * (e.g. railing balusters, table legs, herb leaf gaps, lantern panes).
   * Defaults to true; set false for solid blocks like the bar counter or chimney.
   */
  punchInteriorPockets?: boolean;
  /**
   * Optional normalized vertical threshold (0..1) below which enclosed interior
   * white pockets are punched out (e.g. 0.58 punches stool/bench leg gaps while
   * keeping white shirts, cravats, and beer foam intact).
   */
  punchInteriorMinYRatio?: number;
  /**
   * Protects white eyes, teeth, shaded white cravats/shirts, and frothy beer
   * foam while still punching pure-white enclosed background gaps.
   */
  protectFaceWhites?: boolean;
  /**
   * Optional normalized pockets (0..1) to always punch even when
   * punchInteriorPockets is false (e.g. gaps between white feathers and legs).
   */
  punchZones?: readonly ModularPunchZone[];
  /**
   * Keeps only the largest connected non-transparent pixel island, discarding
   * stray edge fragments from neighboring sprite-sheet cells.
   */
  keepLargestComponent?: boolean;
}

export interface ModularPropCutoutResult {
  url: string;
  width: number;
  height: number;
  ready: boolean;
}

const propCutoutCache = new Map<string, ModularPropCutoutResult>();
const propCutoutInFlight = new Map<string, Promise<ModularPropCutoutResult>>();

const buildCacheKey = (
  src: string,
  crop?: ModularCropRect,
  options?: ModularCutoutOptions
): string => {
  const cropPart = crop ? `#${crop.x},${crop.y},${crop.w},${crop.h}` : '';
  const optPart = options?.punchInteriorPockets === false ? '|solid' : '|holes';
  const yPart =
    options?.punchInteriorMinYRatio !== undefined ? `|miny:${options.punchInteriorMinYRatio}` : '';
  const facePart = options?.protectFaceWhites ? '|face' : '';
  const zonesPart = options?.punchZones?.length
    ? `|pz:${options.punchZones.map((z) => `${z.x0},${z.y0},${z.x1},${z.y1}`).join(';')}`
    : '';
  const compPart = options?.keepLargestComponent ? '|largest' : '';
  return `${src}${cropPart}${optPart}${yPart}${facePart}${zonesPart}${compPart}`;
};

/**
 * Extracts a clean transparent PNG from a white-background modular prop image
 * (optionally cropping a sub-region from a modular prop sheet), punching out
 * both exterior white margins and enclosed white gap fragments (even 1-11px
 * gaps inside herb clusters, railing balusters, table legs, chain links, and
 * lantern glass panes) while running a 3-pass anti-halo color decontamination
 * that eliminates bright white dots/fringes along outer dark ink outlines.
 */
export const prepareModularPropCutout = (
  src: string,
  crop?: ModularCropRect,
  options?: ModularCutoutOptions
): Promise<ModularPropCutoutResult> => {
  const key = buildCacheKey(src, crop, options);
  const cached = propCutoutCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = propCutoutInFlight.get(key);
  if (pending) return pending;

  const punchInteriorPockets = options?.punchInteriorPockets !== false;
  const punchInteriorMinYRatio = options?.punchInteriorMinYRatio ?? 0;
  const protectFaceWhites = options?.protectFaceWhites === true;
  const punchZones = options?.punchZones;
  const keepLargestComponent = options?.keepLargestComponent === true;

  const job = new Promise<ModularPropCutoutResult>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      try {
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          resolve({ url: src, width: 1, height: 1, ready: true });
          return;
        }

        const sx = crop ? (crop.x <= 1 ? Math.round(crop.x * natW) : Math.round(crop.x)) : 0;
        const sy = crop ? (crop.y <= 1 ? Math.round(crop.y * natH) : Math.round(crop.y)) : 0;
        const sw = crop
          ? Math.max(1, crop.w <= 1 ? Math.round(crop.w * natW) : Math.round(crop.w))
          : natW;
        const sh = crop
          ? Math.max(1, crop.h <= 1 ? Math.round(crop.h * natH) : Math.round(crop.h))
          : natH;

        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(sw, sh));
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ url: src, width: sw, height: sh, ready: true });
          return;
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const n = w * h;

        const bg = new Uint8Array(n);
        const queue = new Int32Array(n);
        let qHead = 0;
        let qTail = 0;

        const isOuterWhite = (idx: number) => {
          const p = idx * 4;
          if (data[p + 3] <= 24) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
          const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
          const sat = mx - mn;
          return (mn >= 200 && sat <= 42) || (r + g + b >= 672 && sat <= 48);
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (bg[idx] || !isOuterWhite(idx)) return;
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

        // Punch out ALL enclosed white gap fragments (balusters, table legs, chain links,
        // hair/arm/robe gaps, and tiny 1-11px pockets) while preserving eyes, teeth, and shaded whites.
        if (punchInteriorPockets || (punchZones && punchZones.length > 0)) {
          const seen = new Uint8Array(n);
          const compQueue = new Int32Array(n);

          const isPocketWhite = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
            const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
            const sat = mx - mn;
            return (mn >= 202 && sat <= 40) || (r + g + b >= 676 && sat <= 46);
          };

          const isPocketEdge = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
            const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
            return mn >= 180 && mx - mn <= 46;
          };

          const isPureBgWhite = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
            const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
            return mn >= 236 && mx - mn <= 16;
          };

          const isWarmGlowBorder = (idx: number) => {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            return r >= 225 && g >= 145 && r - b >= 45;
          };

          for (let start = 0; start < n; start++) {
            if (bg[start] || seen[start] || !isPocketWhite(start)) continue;
            let cHead = 0;
            let cTail = 0;
            seen[start] = 1;
            compQueue[cTail++] = start;

            while (cHead < cTail) {
              const idx = compQueue[cHead++];
              const x = idx % w;
              const y = (idx - x) / w;
              if (x + 1 < w) {
                const ni = idx + 1;
                if (!bg[ni] && !seen[ni] && isPocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (x > 0) {
                const ni = idx - 1;
                if (!bg[ni] && !seen[ni] && isPocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (y + 1 < h) {
                const ni = idx + w;
                if (!bg[ni] && !seen[ni] && isPocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
              if (y > 0) {
                const ni = idx - w;
                if (!bg[ni] && !seen[ni] && isPocketWhite(ni)) {
                  seen[ni] = 1;
                  compQueue[cTail++] = ni;
                }
              }
            }

            let sumX = 0;
            let sumY = 0;
            let pureCount = 0;
            for (let i = 0; i < cTail; i++) {
              const idx = compQueue[i];
              const x = idx % w;
              sumX += x;
              sumY += (idx - x) / w;
              if (isPureBgWhite(idx)) pureCount++;
            }
            const meanXRatio = sumX / Math.max(1, cTail) / w;
            const meanYRatio = sumY / Math.max(1, cTail) / h;
            const pureFraction = pureCount / Math.max(1, cTail);

            const inPunchZone = Boolean(
              punchZones?.some(
                (z) =>
                  meanXRatio >= z.x0 &&
                  meanXRatio <= z.x1 &&
                  meanYRatio >= z.y0 &&
                  meanYRatio <= z.y1
              )
            );

            if (!inPunchZone) {
              if (!punchInteriorPockets) continue;

              // Skip enclosed white pockets above punchInteriorMinYRatio
              if (punchInteriorMinYRatio > 0 && meanYRatio < punchInteriorMinYRatio) {
                continue;
              }

              if (protectFaceWhites) {
                // Keep small white features inside the character's head/face (eyes, teeth, sclera)
                if (
                  cTail < 220 &&
                  meanYRatio < 0.34 &&
                  meanXRatio >= 0.28 &&
                  meanXRatio <= 0.72
                ) {
                  continue;
                }
                // Keep shaded white garments, beards, jabots, and creamy foam (not solid #FFFFFF background)
                if (pureFraction < 0.22) {
                  continue;
                }
              }
            }

            // Preserve small white-hot cores inside glowing candle flames
            if (cTail <= 220 && !inPunchZone) {
              let borderTotal = 0;
              let warmBorder = 0;
              for (let i = 0; i < cTail; i++) {
                const idx = compQueue[i];
                const x = idx % w;
                const y = (idx - x) / w;
                const neighbors = [
                  x + 1 < w ? idx + 1 : -1,
                  x > 0 ? idx - 1 : -1,
                  y + 1 < h ? idx + w : -1,
                  y > 0 ? idx - w : -1,
                ];
                for (let k = 0; k < 4; k++) {
                  const ni = neighbors[k];
                  if (ni >= 0 && !seen[ni] && !bg[ni]) {
                    borderTotal++;
                    if (isWarmGlowBorder(ni)) warmBorder++;
                  }
                }
              }
              if (borderTotal > 0 && warmBorder / borderTotal > 0.45) {
                continue;
              }
            }

            for (let i = 0; i < cTail; i++) {
              bg[compQueue[i]] = 1;
            }
            // Eat 2px of near-white transition pixels along the interior pocket boundary
            const ringA: number[] = [];
            for (let i = 0; i < cTail; i++) {
              const idx = compQueue[i];
              const x = idx % w;
              const y = (idx - x) / w;
              if (x + 1 < w && !bg[idx + 1] && isPocketEdge(idx + 1)) {
                bg[idx + 1] = 1;
                ringA.push(idx + 1);
              }
              if (x > 0 && !bg[idx - 1] && isPocketEdge(idx - 1)) {
                bg[idx - 1] = 1;
                ringA.push(idx - 1);
              }
              if (y + 1 < h && !bg[idx + w] && isPocketEdge(idx + w)) {
                bg[idx + w] = 1;
                ringA.push(idx + w);
              }
              if (y > 0 && !bg[idx - w] && isPocketEdge(idx - w)) {
                bg[idx - w] = 1;
                ringA.push(idx - w);
              }
            }
            for (let i = 0; i < ringA.length; i++) {
              const idx = ringA[i];
              const x = idx % w;
              const y = (idx - x) / w;
              if (x + 1 < w && !bg[idx + 1] && isPocketEdge(idx + 1)) bg[idx + 1] = 1;
              if (x > 0 && !bg[idx - 1] && isPocketEdge(idx - 1)) bg[idx - 1] = 1;
              if (y + 1 < h && !bg[idx + w] && isPocketEdge(idx + w)) bg[idx + w] = 1;
              if (y > 0 && !bg[idx - w] && isPocketEdge(idx - w)) bg[idx - w] = 1;
            }
          }
        }

        for (let idx = 0; idx < n; idx++) {
          if (bg[idx]) data[idx * 4 + 3] = 0;
        }

        // 3-pass anti-halo color decontamination along crisp cartoon ink lines:
        // completely eliminates white specks & pale gray fringes on outer/inner strokes
        const edgeBg = new Uint8Array(bg);
        for (let pass = 0; pass < 3; pass++) {
          const newlyBg: number[] = [];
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
              const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
              const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
              const sat = mx - mn;

              if (mn >= 188 && sat <= 48) {
                // Bright pale/white fringe pixel touching transparent edge -> drop cleanly
                data[p + 3] = 0;
                edgeBg[idx] = 1;
                newlyBg.push(idx);
              } else if (mn >= 122 && sat <= 50) {
                // Neutral anti-aliased gray/beige pixel blended between dark ink and white bg:
                // convert to dark ink color with attenuated alpha so no white dot appears on dark wood
                const alphaFactor = Math.max(0, Math.min(1, (192 - mn) / 74));
                const nextAlpha = Math.round(a * alphaFactor);
                if (nextAlpha < 48) {
                  data[p + 3] = 0;
                  newlyBg.push(idx);
                } else {
                  data[p + 3] = nextAlpha;
                  data[p] = Math.round(r * 0.22);
                  data[p + 1] = Math.round(g * 0.18);
                  data[p + 2] = Math.round(b * 0.14);
                }
              } else if (mn >= 165 && pass === 0) {
                // Saturated light edge pixel (e.g. pale green herb edge blended with white bg)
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
          for (let i = 0; i < newlyBg.length; i++) {
            edgeBg[newlyBg[i]] = 1;
          }
        }

        // Prune isolated 1-2px pale dust specks floating around the exterior outline
        for (let y = 1; y < h - 1; y++) {
          const row = y * w;
          for (let x = 1; x < w - 1; x++) {
            const idx = row + x;
            const p = idx * 4;
            if (data[p + 3] === 0) continue;
            let opaqueNeighbors = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                if (data[((y + dy) * w + (x + dx)) * 4 + 3] > 60) {
                  opaqueNeighbors++;
                }
              }
            }
            const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
            if (opaqueNeighbors <= 1 || (opaqueNeighbors <= 2 && lum > 145)) {
              data[p + 3] = 0;
            }
          }
        }

        // Optionally keep only the largest opaque island (drops stray corner bits from adjacent cells)
        if (keepLargestComponent) {
          const compLabel = new Int32Array(n);
          const bfsQueue = new Int32Array(n);
          let bestLabel = 0;
          let bestCount = 0;
          let curLabel = 0;
          for (let start = 0; start < n; start++) {
            if (compLabel[start] !== 0 || data[start * 4 + 3] <= 24) continue;
            curLabel++;
            let cHead = 0;
            let cTail = 0;
            compLabel[start] = curLabel;
            bfsQueue[cTail++] = start;
            while (cHead < cTail) {
              const idx = bfsQueue[cHead++];
              const x = idx % w;
              const y = (idx - x) / w;
              if (x + 1 < w && compLabel[idx + 1] === 0 && data[(idx + 1) * 4 + 3] > 24) {
                compLabel[idx + 1] = curLabel;
                bfsQueue[cTail++] = idx + 1;
              }
              if (x > 0 && compLabel[idx - 1] === 0 && data[(idx - 1) * 4 + 3] > 24) {
                compLabel[idx - 1] = curLabel;
                bfsQueue[cTail++] = idx - 1;
              }
              if (y + 1 < h && compLabel[idx + w] === 0 && data[(idx + w) * 4 + 3] > 24) {
                compLabel[idx + w] = curLabel;
                bfsQueue[cTail++] = idx + w;
              }
              if (y > 0 && compLabel[idx - w] === 0 && data[(idx - w) * 4 + 3] > 24) {
                compLabel[idx - w] = curLabel;
                bfsQueue[cTail++] = idx - w;
              }
            }
            if (cTail > bestCount) {
              bestCount = cTail;
              bestLabel = curLabel;
            }
          }
          if (bestLabel > 0) {
            for (let idx = 0; idx < n; idx++) {
              if (compLabel[idx] !== bestLabel) {
                data[idx * 4 + 3] = 0;
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        // Tight trim transparent margins
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 24) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX < minX || maxY < minY) {
          const fallback = { url: src, width: w, height: h, ready: true };
          resolve(fallback);
          return;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = trimW;
        outCanvas.height = trimH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          const fallback = { url: src, width: w, height: h, ready: true };
          resolve(fallback);
          return;
        }
        outCtx.drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
        const result: ModularPropCutoutResult = {
          url: outCanvas.toDataURL('image/png'),
          width: trimW,
          height: trimH,
          ready: true,
        };
        propCutoutCache.set(key, result);
        resolve(result);
      } catch {
        resolve({ url: src, width: 1, height: 1, ready: true });
      }
    };

    img.onerror = () => resolve({ url: src, width: 1, height: 1, ready: true });
    img.src = src;
  }).finally(() => {
    propCutoutInFlight.delete(key);
  });

  propCutoutInFlight.set(key, job);
  return job;
};

const TRANSPARENT_PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const useModularPropCutout = (
  src: string,
  crop?: ModularCropRect,
  options?: ModularCutoutOptions
): ModularPropCutoutResult => {
  const key = buildCacheKey(src, crop, options);
  const [state, setState] = useState<ModularPropCutoutResult>(
    () =>
      propCutoutCache.get(key) || {
        url: TRANSPARENT_PLACEHOLDER,
        width: 1,
        height: 1,
        ready: false,
      }
  );

  useEffect(() => {
    let active = true;
    const cached = propCutoutCache.get(key);
    if (cached) {
      setState(cached);
      return;
    }
    prepareModularPropCutout(src, crop, options).then((res) => {
      if (active) setState(res);
    });
    return () => {
      active = false;
    };
  }, [key, src, crop, options]);

  return state;
};
