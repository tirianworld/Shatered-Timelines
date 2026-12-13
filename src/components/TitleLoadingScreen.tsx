import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isMobileGpu } from '../utils/canvasDpr';
import { motion, useReducedMotion } from 'motion/react';
import { preloadBootAssets } from '../utils/assetPreloader';
import { sound } from '../services/soundService';
import {
  appUpdater,
  type UpdateCheckResult,
  type UpdateDownloadProgress,
} from '../services/appUpdaterService';

import magorditoActionImg from '../assets/images/title_action_magordito_1795797364437.jpg';
import edacornActionImg from '../assets/images/title_action_edacorn_1795797362801.jpg';
import pepeActionImg from '../assets/images/title_action_pepe_1795797366986.jpg';
import arlemActionImg from '../assets/images/title_action_arlem_1795797368336.jpg';
import dragonUpperHeadImg from '../assets/images/title_dragon_upper_head.webp';
import dragonLowerJawImg from '../assets/images/title_dragon_lower_jaw.webp';
import realityRiftBgImg from '../assets/images/title_reality_rift_bg.webp';
import prometeoCharredBg from '../assets/images/prometeo_charred_village_bg_1795856509132.jpg';
import kaironEdoBg from '../assets/images/kairon_edo_village_bg_1795862419629.jpg';
import pepeEreborBg from '../assets/images/pepe_erebor_mines_bg_1795866535285.jpg';
import perseoTundraBg from '../assets/images/perseo_tundra_bg_1795853175461.jpg';
import magorditoDesertBg from '../assets/images/magordito_black_desert_bg_1795858917440.jpg';
import arlemStableBg from '../assets/images/arlem_ferton_stable_bg_1795863948177.jpg';

interface TitleLoadingScreenProps {
  onEnterGame: () => void;
}

interface TimelineShardSpec {
  id: number;
  xPct: number;
  yPct: number;
  width: number;
  height: number;
  rotate: number;
  driftY: number;
  driftX: number;
  rotDelta: number;
  duration: number;
  delay: number;
  depth: 'far' | 'mid' | 'near';
  variant: 0 | 1 | 2 | 3 | 4;
  timelineSrc: string;
  objectPosition?: string;
  rimGlow: string;
  /** 'sway' keeps the timeline face mostly visible with 3D depth; 'flip' turns 360° revealing the crystal-mirror back face */
  spinMode: 'sway' | 'flip';
  spinDuration: number;
}

interface IceMoteSpec {
  id: number;
  xPct: number;
  yPct: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
}

type HeroKey = 'magordito' | 'edacorn' | 'pepe' | 'arlem';

const TITLE_HERO_SOURCES: Record<HeroKey, string> = {
  magordito: magorditoActionImg,
  edacorn: edacornActionImg,
  pepe: pepeActionImg,
  arlem: arlemActionImg,
};

const actionCutoutCache = new Map<string, string>();

/**
 * Fast, downscaled white-background flood-fill cutout + tight bounding-box trim
 * tuned specifically for bold black-ink cartoon sprites on solid white backgrounds.
 * Preserves enclosed white details (like Pepe Loux's beard & Arlem's cream cloak).
 */
const prepareFastActionCutout = (
  src: string,
  options?: { removeLowerWhitePocketsFromYRatio?: number }
): Promise<string> => {
  const cacheKey = `v2:${src}:${options?.removeLowerWhitePocketsFromYRatio ?? ''}`;
  const cached = actionCutoutCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  return new Promise<string>((resolve) => {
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

        // Downscale to max 560px (380px on mobile) so cutout runs fast without main-thread hitching
        const maxDim = isMobileGpu() ? 380 : 560;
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

        const visited = new Uint8Array(w * h);
        const stack = new Int32Array(w * h);
        let stackLen = 0;

        const isBgWhite = (idx: number) => {
          const p = idx * 4;
          if (data[p + 3] <= 24) return true;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          return minC > 195 && maxC - minC < 44;
        };

        const pushIfBg = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx] || !isBgWhite(idx)) return;
          visited[idx] = 1;
          stack[stackLen++] = idx;
        };

        // Seed flood-fill from all 4 outer edges
        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfBg(0, y);
          pushIfBg(w - 1, y);
        }

        while (stackLen > 0) {
          const idx = stack[--stackLen];
          data[idx * 4 + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          if (x + 1 < w) pushIfBg(x + 1, y);
          if (x - 1 >= 0) pushIfBg(x - 1, y);
          if (y + 1 < h) pushIfBg(x, y + 1);
          if (y - 1 >= 0) pushIfBg(x, y - 1);
        }

        // Optional: punch out small enclosed pure-white gaps in lower half (e.g. between Magordito's chain & arm)
        if (options?.removeLowerWhitePocketsFromYRatio !== undefined) {
          const startY = Math.floor(h * options.removeLowerWhitePocketsFromYRatio);
          for (let y = startY; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = y * w + x;
              if (visited[idx]) continue;
              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
              const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
              if (minC > 228 && maxC - minC < 24) {
                visited[idx] = 1;
                data[p + 3] = 0;
              }
            }
          }
        }

        // Multi-pass 8-neighbor outer fringe & white-dot cleanup (eliminates JPEG halo speckles outside black ink)
        const toErase = new Int32Array(w * h);
        for (let pass = 0; pass < 3; pass++) {
          let eraseCount = 0;
          for (let y = 1; y < h - 1; y++) {
            const row = y * w;
            for (let x = 1; x < w - 1; x++) {
              const idx = row + x;
              if (visited[idx]) continue;
              const touchesBg =
                visited[idx - 1] ||
                visited[idx + 1] ||
                visited[idx - w] ||
                visited[idx + w] ||
                visited[idx - w - 1] ||
                visited[idx - w + 1] ||
                visited[idx + w - 1] ||
                visited[idx + w + 1];
              if (!touchesBg) continue;

              const p = idx * 4;
              const r = data[p];
              const g = data[p + 1];
              const b = data[p + 2];
              const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
              const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
              const spread = maxC - minC;

              // Erase bright/off-white JPEG speckles touching transparent background
              if ((minC > 142 && spread < 54) || (maxC > 195 && minC > 120 && spread < 85)) {
                toErase[eraseCount++] = idx;
              } else if (pass === 2 && minC > 82 && spread < 48) {
                // Convert final 1px greyish anti-aliased ink fringe cleanly into dark ink outline
                const alphaFactor = Math.max(0.15, Math.min(1, (152 - minC) / 70));
                data[p] = Math.round(r * 0.14);
                data[p + 1] = Math.round(g * 0.16);
                data[p + 2] = Math.round(b * 0.22);
                data[p + 3] = Math.round(data[p + 3] * alphaFactor);
              }
            }
          }
          for (let i = 0; i < eraseCount; i++) {
            const idx = toErase[i];
            visited[idx] = 1;
            data[idx * 4 + 3] = 0;
          }
        }

        // Remove tiny 1-2px isolated stray speckles floating outside the outline
        for (let y = 1; y < h - 1; y++) {
          const row = y * w;
          for (let x = 1; x < w - 1; x++) {
            const idx = row + x;
            if (visited[idx]) continue;
            let opaqueNeighbors = 0;
            if (!visited[idx - 1]) opaqueNeighbors++;
            if (!visited[idx + 1]) opaqueNeighbors++;
            if (!visited[idx - w]) opaqueNeighbors++;
            if (!visited[idx + w]) opaqueNeighbors++;
            if (!visited[idx - w - 1]) opaqueNeighbors++;
            if (!visited[idx - w + 1]) opaqueNeighbors++;
            if (!visited[idx + w - 1]) opaqueNeighbors++;
            if (!visited[idx + w + 1]) opaqueNeighbors++;
            if (opaqueNeighbors <= 2) {
              visited[idx] = 1;
              data[idx * 4 + 3] = 0;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        // Tight bounding-box crop
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 28) {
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
        const result = isMobileGpu()
          ? outCanvas.toDataURL('image/webp', 0.9)
          : outCanvas.toDataURL('image/png');
        actionCutoutCache.set(cacheKey, result);
        resolve(result);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
};

// 12 floating shattered-reality shards: each shows a REAL alternate timeline (combat arena or cinematic)
// masked inside a jagged crystal-mirror fragment on its front face, and fractured ice-glass on its back face.
const TIMELINE_SHARDS: ReadonlyArray<TimelineShardSpec> = [
  // Top & Upper-Flank Timelines radiating outward from the dimensional rift
  {
    id: 1,
    xPct: 14,
    yPct: 9,
    width: 82,
    height: 112,
    rotate: -22,
    driftY: -10,
    driftX: 5,
    rotDelta: 5,
    duration: 9.6,
    delay: 0.1,
    depth: 'mid',
    variant: 0,
    timelineSrc: prometeoCharredBg,
    objectPosition: 'center center',
    rimGlow: 'rgba(251,146,60,0.68)',
    spinMode: 'sway',
    spinDuration: 8.4,
  },
  {
    id: 2,
    xPct: 86,
    yPct: 10,
    width: 84,
    height: 116,
    rotate: 24,
    driftY: -12,
    driftX: -5,
    rotDelta: -6,
    duration: 10.2,
    delay: 0.5,
    depth: 'mid',
    variant: 2,
    timelineSrc: kaironEdoBg,
    objectPosition: 'center center',
    rimGlow: 'rgba(244,114,182,0.62)',
    spinMode: 'sway',
    spinDuration: 9.2,
  },
  {
    id: 3,
    xPct: 34,
    yPct: 6,
    width: 64,
    height: 84,
    rotate: -9,
    driftY: -9,
    driftX: 3,
    rotDelta: 4,
    duration: 11.0,
    delay: 0.8,
    depth: 'far',
    variant: 4,
    timelineSrc: '/assets/backgrounds/boveda_midas_nucleo.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(250,204,21,0.6)',
    spinMode: 'flip',
    spinDuration: 11.5,
  },
  {
    id: 4,
    xPct: 67,
    yPct: 7,
    width: 66,
    height: 86,
    rotate: 11,
    driftY: -8,
    driftX: -3,
    rotDelta: -5,
    duration: 10.6,
    delay: 0.3,
    depth: 'far',
    variant: 1,
    timelineSrc: perseoTundraBg,
    objectPosition: 'center center',
    rimGlow: 'rgba(125,211,252,0.72)',
    spinMode: 'flip',
    spinDuration: 12.2,
  },

  // Mid-Left & Mid-Right Outer Rift Timelines (clearly framing the grouped heroes)
  {
    id: 5,
    xPct: 9,
    yPct: 26,
    width: 78,
    height: 114,
    rotate: -30,
    driftY: -14,
    driftX: 6,
    rotDelta: 7,
    duration: 8.8,
    delay: 0.4,
    depth: 'mid',
    variant: 1,
    timelineSrc: '/assets/backgrounds/boveda_midas_feerico.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(167,139,250,0.66)',
    spinMode: 'sway',
    spinDuration: 7.8,
  },
  {
    id: 6,
    xPct: 91,
    yPct: 25,
    width: 78,
    height: 116,
    rotate: 28,
    driftY: -15,
    driftX: -6,
    rotDelta: -7,
    duration: 9.2,
    delay: 0.9,
    depth: 'mid',
    variant: 3,
    timelineSrc: pepeEreborBg,
    objectPosition: 'center center',
    rimGlow: 'rgba(251,191,36,0.66)',
    spinMode: 'sway',
    spinDuration: 8.6,
  },
  {
    id: 7,
    xPct: 8,
    yPct: 44,
    width: 72,
    height: 102,
    rotate: -18,
    driftY: -13,
    driftX: 5,
    rotDelta: 6,
    duration: 9.4,
    delay: 1.1,
    depth: 'mid',
    variant: 3,
    timelineSrc: '/assets/backgrounds/asalto_orco_combate.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(248,113,113,0.62)',
    spinMode: 'flip',
    spinDuration: 10.4,
  },
  {
    id: 8,
    xPct: 92,
    yPct: 43,
    width: 72,
    height: 104,
    rotate: 19,
    driftY: -14,
    driftX: -5,
    rotDelta: -6,
    duration: 9.0,
    delay: 0.6,
    depth: 'mid',
    variant: 0,
    timelineSrc: '/assets/backgrounds/boveda_midas_jungla.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(52,211,153,0.64)',
    spinMode: 'flip',
    spinDuration: 11.2,
  },

  // Lower-Flank Floating Reality Shards bridging the squad & dragon title
  {
    id: 9,
    xPct: 12,
    yPct: 60,
    width: 68,
    height: 94,
    rotate: -34,
    driftY: -12,
    driftX: 4,
    rotDelta: 8,
    duration: 8.6,
    delay: 1.3,
    depth: 'far',
    variant: 2,
    timelineSrc: '/assets/backgrounds/bosque_icespear.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(125,211,252,0.65)',
    spinMode: 'sway',
    spinDuration: 9.0,
  },
  {
    id: 10,
    xPct: 88,
    yPct: 59,
    width: 70,
    height: 96,
    rotate: 32,
    driftY: -12,
    driftX: -4,
    rotDelta: -8,
    duration: 8.9,
    delay: 0.7,
    depth: 'far',
    variant: 4,
    timelineSrc: magorditoDesertBg,
    objectPosition: 'center center',
    rimGlow: 'rgba(56,189,248,0.6)',
    spinMode: 'sway',
    spinDuration: 8.2,
  },
  {
    id: 11,
    xPct: 24,
    yPct: 16,
    width: 54,
    height: 72,
    rotate: -14,
    driftY: -11,
    driftX: 4,
    rotDelta: 7,
    duration: 7.8,
    delay: 1.0,
    depth: 'far',
    variant: 4,
    timelineSrc: '/assets/backgrounds/aldea_enana_glimmerstone.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(251,191,36,0.55)',
    spinMode: 'flip',
    spinDuration: 9.8,
  },
  {
    id: 12,
    xPct: 76,
    yPct: 17,
    width: 54,
    height: 74,
    rotate: 16,
    driftY: -11,
    driftX: -4,
    rotDelta: -7,
    duration: 8.0,
    delay: 0.2,
    depth: 'far',
    variant: 1,
    timelineSrc: '/assets/backgrounds/boveda_midas_savana.webp',
    objectPosition: 'center center',
    rimGlow: 'rgba(253,186,116,0.58)',
    spinMode: 'flip',
    spinDuration: 10.6,
  },
];

const FOREGROUND_SHARDS: ReadonlyArray<TimelineShardSpec> = [
  // Crisp near-camera tumbling timeline splinters framing the outer edges for 3D depth
  {
    id: 21,
    xPct: 5,
    yPct: 35,
    width: 44,
    height: 68,
    rotate: -40,
    driftY: -18,
    driftX: 5,
    rotDelta: 11,
    duration: 6.4,
    delay: 0.3,
    depth: 'near',
    variant: 2,
    timelineSrc: '/assets/backgrounds/boveda_midas_veneno.webp',
    rimGlow: 'rgba(132,204,22,0.65)',
    spinMode: 'flip',
    spinDuration: 8.2,
  },
  {
    id: 22,
    xPct: 95,
    yPct: 33,
    width: 46,
    height: 70,
    rotate: 38,
    driftY: -19,
    driftX: -5,
    rotDelta: -11,
    duration: 6.8,
    delay: 0.9,
    depth: 'near',
    variant: 1,
    timelineSrc: arlemStableBg,
    rimGlow: 'rgba(186,230,253,0.72)',
    spinMode: 'flip',
    spinDuration: 8.8,
  },
  {
    id: 23,
    xPct: 7,
    yPct: 74,
    width: 38,
    height: 56,
    rotate: 22,
    driftY: -15,
    driftX: 4,
    rotDelta: -9,
    duration: 6.0,
    delay: 0.6,
    depth: 'near',
    variant: 3,
    timelineSrc: prometeoCharredBg,
    rimGlow: 'rgba(251,146,60,0.65)',
    spinMode: 'sway',
    spinDuration: 7.2,
  },
  {
    id: 24,
    xPct: 93,
    yPct: 73,
    width: 40,
    height: 58,
    rotate: -26,
    driftY: -16,
    driftX: -4,
    rotDelta: 10,
    duration: 6.2,
    delay: 0.2,
    depth: 'near',
    variant: 0,
    timelineSrc: perseoTundraBg,
    rimGlow: 'rgba(125,211,252,0.72)',
    spinMode: 'sway',
    spinDuration: 7.6,
  },
  {
    id: 25,
    xPct: 16,
    yPct: 86,
    width: 28,
    height: 44,
    rotate: -30,
    driftY: -12,
    driftX: 3,
    rotDelta: 9,
    duration: 5.6,
    delay: 1.1,
    depth: 'near',
    variant: 4,
    timelineSrc: '/assets/backgrounds/boveda_midas_nucleo.webp',
    rimGlow: 'rgba(250,204,21,0.6)',
    spinMode: 'flip',
    spinDuration: 7.4,
  },
  {
    id: 26,
    xPct: 84,
    yPct: 87,
    width: 30,
    height: 46,
    rotate: 28,
    driftY: -13,
    driftX: -3,
    rotDelta: -9,
    duration: 5.8,
    delay: 0.4,
    depth: 'near',
    variant: 2,
    timelineSrc: kaironEdoBg,
    rimGlow: 'rgba(244,114,182,0.62)',
    spinMode: 'flip',
    spinDuration: 7.9,
  },
];

const ICE_MOTES: ReadonlyArray<IceMoteSpec> = Array.from({ length: 28 }, (_, idx) => ({
  id: idx,
  xPct: ((idx * 37 + 11) % 92) + 4,
  yPct: ((idx * 29 + 17) % 86) + 6,
  size: (idx % 3) + 2,
  duration: 4.5 + (idx % 5) * 0.85,
  delay: (idx % 7) * 0.45,
  driftX: (idx % 2 === 0 ? 1 : -1) * (6 + (idx % 4) * 3),
}));

const SHARD_SHAPES: ReadonlyArray<{
  clipPath: string;
  outer: string;
  crack: string;
  facet: string;
}> = [
  {
    clipPath: 'polygon(50% 2%, 86% 26%, 76% 80%, 44% 98%, 14% 70%, 18% 24%)',
    outer: '50,2 86,26 76,80 44,98 14,70 18,24',
    crack: 'M50,2 L52,48 L44,98 M18,24 L52,48 L86,26',
    facet: '50,2 86,26 52,48 18,24',
  },
  {
    clipPath: 'polygon(56% 2%, 90% 34%, 68% 97%, 20% 84%, 10% 36%)',
    outer: '56,2 90,34 68,97 20,84 10,36',
    crack: 'M56,2 L48,48 L20,84 M10,36 L48,48 L68,97',
    facet: '56,2 90,34 48,48 10,36',
  },
  {
    clipPath: 'polygon(44% 2%, 84% 20%, 92% 66%, 52% 98%, 12% 68%, 20% 22%)',
    outer: '44,2 84,20 92,66 52,98 12,68 20,22',
    crack: 'M44,2 L50,46 L52,98 M20,22 L50,46 L92,66',
    facet: '44,2 84,20 50,46 20,22',
  },
  {
    clipPath: 'polygon(50% 3%, 84% 38%, 64% 97%, 32% 94%, 14% 42%)',
    outer: '50,3 84,38 64,97 32,94 14,42',
    crack: 'M50,3 L48,54 L64,97 M14,42 L48,54 L84,38',
    facet: '50,3 84,38 48,54 14,42',
  },
  {
    clipPath: 'polygon(34% 4%, 88% 18%, 78% 76%, 48% 98%, 12% 58%)',
    outer: '34,4 88,18 78,76 48,98 12,58',
    crack: 'M34,4 L52,50 L48,98 M12,58 L52,50 L88,18',
    facet: '34,4 88,18 52,50 12,58',
  },
];

/**
 * 3D Reality Shard showing the exact same masked alternate timeline (combat background / cinematic)
 * on BOTH faces as it floats and rotates in 3D space.
 */
const TimelineRealityShard: React.FC<{
  shard: TimelineShardSpec;
  shouldReduceMotion: boolean | null;
}> = React.memo(({ shard, shouldReduceMotion }) => {
  const geom = SHARD_SHAPES[shard.variant];
  const isFar = shard.depth === 'far';
  const isNear = shard.depth === 'near';

  const rotateYAnim = useMemo(
    () =>
      shouldReduceMotion
        ? 0
        : shard.spinMode === 'flip'
          ? [0, 75, 180, 285, 360]
          : shard.id % 2 === 0
            ? [-36, 32, -36]
            : [34, -38, 34],
    [shouldReduceMotion, shard.spinMode, shard.id]
  );

  const spinTransition = useMemo(
    () =>
      shouldReduceMotion
        ? { duration: 0.2 }
        : {
            duration: shard.spinDuration,
            delay: shard.delay,
            repeat: Infinity,
            ease: (shard.spinMode === 'flip' ? 'linear' : 'easeInOut') as 'linear' | 'easeInOut',
          },
    [shouldReduceMotion, shard.spinDuration, shard.delay, shard.spinMode]
  );

  return (
    <div className="w-full h-full" style={{ perspective: '1400px' }}>
      <motion.div
        animate={shouldReduceMotion ? { rotateY: 0 } : { rotateY: rotateYAnim }}
        transition={spinTransition}
        className="relative w-full h-full will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* DOUBLE-SIDED MASKED TIMELINE WINDOW (Same Combat / Cinematic Scene Visible on Both Faces) */}
        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'visible',
            WebkitBackfaceVisibility: 'visible',
          }}
        >
          <div
            className="relative w-full h-full overflow-hidden bg-[#06152c]"
            style={{ clipPath: geom.clipPath }}
          >
            <img
              src={shard.timelineSrc}
              alt=""
              draggable={false}
              className="w-full h-full object-cover scale-[1.18]"
              style={{
                objectPosition: shard.objectPosition || 'center center',
                filter: isFar
                  ? 'saturate(1.18) contrast(1.06) brightness(0.92)'
                  : 'saturate(1.3) contrast(1.1) brightness(1.02)',
              }}
            />
            {/* Glossy prismatic crystal-glass reflection glaze over the timeline scene */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(128deg, rgba(255,255,255,0.44) 0%, rgba(186,230,253,0.14) 26%, transparent 48%, rgba(56,189,248,0.16) 76%, rgba(255,255,255,0.28) 100%)',
              }}
            />
          </div>

          {/* Razor-sharp luminous crystal rim + subtle fracture vein hugging the mask */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          >
            <polygon
              points={geom.outer}
              fill="none"
              stroke={isNear ? '#ffffff' : '#e0f2fe'}
              strokeOpacity={isFar ? 0.72 : 0.94}
              strokeWidth={isNear ? 2.8 : 2.1}
              strokeLinejoin="round"
            />
            <path
              d={geom.crack}
              fill="none"
              stroke="#ffffff"
              strokeOpacity={isFar ? 0.22 : 0.36}
              strokeWidth="0.95"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </motion.div>
    </div>
  );
});

/**
 * Memoized floating reality shard wrapper: keeps constant scale (1) and fixed polygon shape
 * across the entire lifecycle while preserving the smooth float & rotation animations.
 */
const FloatingRealityShardItem: React.FC<{
  shard: TimelineShardSpec;
  shouldReduceMotion: boolean | null;
  isForeground?: boolean;
}> = React.memo(({ shard, shouldReduceMotion, isForeground = false }) => {
  const baseOpacity = isForeground ? 0.95 : shard.depth === 'far' ? 0.78 : 0.96;
  const minOpacity = isForeground ? 0.76 : baseOpacity * 0.88;

  const animateProps = useMemo(
    () =>
      shouldReduceMotion
        ? { opacity: isForeground ? 0.9 : baseOpacity, rotate: shard.rotate }
        : {
            y: [0, shard.driftY, 0],
            x: [0, shard.driftX, 0],
            rotate: [shard.rotate, shard.rotate + shard.rotDelta, shard.rotate],
            opacity: [minOpacity, baseOpacity, minOpacity],
          },
    [shouldReduceMotion, isForeground, baseOpacity, minOpacity, shard.rotate, shard.driftY, shard.driftX, shard.rotDelta]
  );

  const transitionProps = useMemo(
    () =>
      shouldReduceMotion
        ? { duration: 0.3 }
        : {
            duration: shard.duration,
            delay: shard.delay,
            repeat: Infinity,
            ease: 'easeInOut' as const,
          },
    [shouldReduceMotion, shard.duration, shard.delay]
  );

  const filterStyle = isForeground
    ? `drop-shadow(0 0 12px ${shard.rimGlow}) drop-shadow(0 6px 12px rgba(2,6,23,0.72))`
    : shard.depth === 'far'
      ? `drop-shadow(0 0 10px ${shard.rimGlow})`
      : `drop-shadow(0 0 14px ${shard.rimGlow}) drop-shadow(0 8px 16px rgba(2,6,23,0.75))`;

  return (
    <motion.div
      initial={{
        x: 0,
        y: 0,
        rotate: shard.rotate,
        opacity: minOpacity,
      }}
      animate={animateProps}
      transition={transitionProps}
      style={{
        left: `${shard.xPct}%`,
        top: `${shard.yPct}%`,
        width: shard.width,
        height: shard.height,
        filter: filterStyle,
      }}
      className="absolute -translate-x-1/2 -translate-y-1/2"
    >
      <TimelineRealityShard shard={shard} shouldReduceMotion={shouldReduceMotion} />
    </motion.div>
  );
});

export const TitleLoadingScreen: React.FC<TitleLoadingScreenProps> = ({ onEnterGame }) => {
  const shouldReduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [trimmedSprites, setTrimmedSprites] = useState<Record<HeroKey, string> | null>(null);
  const [updatePhase, setUpdatePhase] = useState<
    'idle' | 'checking' | 'downloading' | 'installing' | 'needs_permission'
  >('idle');
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateDownloadProgress | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const spritesReadyRef = useRef(false);
  const enteredRef = useRef(false);
  const updatingRef = useRef(false);

  const formatUpdateMb = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Escuchar el progreso real de descarga nativa del APK en Android
  useEffect(() => {
    if (!appUpdater.isAvailable()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    void appUpdater
      .onDownloadProgress((p) => {
        setUpdateProgress(p);
        if (updatingRef.current) {
          const pct = Math.max(0, Math.min(100, Math.round(p.percent ?? 0)));
          setProgress(pct);
        }
      })
      .then((h) => {
        handle = h;
      });
    return () => {
      if (handle) void handle.remove();
    };
  }, []);

  const triggerAndroidInstall = useCallback(async (info: UpdateCheckResult) => {
    updatingRef.current = true;
    setIsReady(false);
    setUpdateInfo(info);
    setUpdatePhase(info.alreadyDownloaded ? 'installing' : 'downloading');
    setUpdateMessage(null);
    setProgress(info.alreadyDownloaded ? 100 : 2);
    setUpdateProgress({
      downloadedBytes: 0,
      totalBytes: info.fileSize || 0,
      percent: info.alreadyDownloaded ? 100 : 0,
    });

    try {
      const res = await appUpdater.downloadAndInstall(info);
      if (res.needsInstallPermission) {
        setUpdatePhase('needs_permission');
        setProgress(100);
        setUpdateMessage(
          res.message || 'Activa "Permitir desde esta fuente" y toca la pantalla para instalar'
        );
        return;
      }
      if (res.installedLaunched) {
        setUpdatePhase('installing');
        setProgress(100);
        setUpdateMessage('Instalando nueva versión...');
        return;
      }
      // Si el usuario canceló la descarga, permitir continuar al juego
      updatingRef.current = false;
      setUpdatePhase('idle');
      setProgress(100);
      setIsReady(true);
    } catch {
      updatingRef.current = false;
      setUpdatePhase('idle');
      setProgress(100);
      setIsReady(true);
    }
  }, []);

  // Fast cutout & trim of all 4 action-pose sprites + non-blocking preload + automatic update check
  useEffect(() => {
    let active = true;
    const minShowcaseMs = shouldReduceMotion ? 180 : 900;
    const maxWaitMs = 2400;
    const startTime = performance.now();

    const preloadCore = preloadBootAssets(1800).catch(() => undefined);

    const loadSprites = Promise.all([
      prepareFastActionCutout(TITLE_HERO_SOURCES.magordito, {
        removeLowerWhitePocketsFromYRatio: 0.42,
      }),
      prepareFastActionCutout(TITLE_HERO_SOURCES.edacorn),
      prepareFastActionCutout(TITLE_HERO_SOURCES.pepe),
      prepareFastActionCutout(TITLE_HERO_SOURCES.arlem),
    ])
      .then(([magordito, edacorn, pepe, arlem]) => {
        if (!active) return;
        spritesReadyRef.current = true;
        setTrimmedSprites({ magordito, edacorn, pepe, arlem });
      })
      .catch(() => {
        if (!active) return;
        spritesReadyRef.current = true;
        setTrimmedSprites(TITLE_HERO_SOURCES);
      });

    // Comprobación automática de actualizaciones al iniciar (Android APK en Drive o PWA Service Worker)
    const checkStartupUpdate = async (): Promise<boolean> => {
      // 1) Android nativo: comprobar Google Drive con timeout para no bloquear si no hay red
      if (appUpdater.isAvailable()) {
        try {
          if (active) setUpdatePhase('checking');
          const res = await Promise.race<UpdateCheckResult | null>([
            appUpdater.checkForUpdate().catch(() => null),
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3200)),
          ]);
          if (!active) return false;
          if (res?.updateAvailable && res.foundApk) {
            void triggerAndroidInstall(res);
            return true;
          }
          setUpdatePhase('idle');
        } catch {
          if (active) setUpdatePhase('idle');
        }
        return false;
      }

      // 2) Web / PWA: detectar nueva versión del Service Worker y actualizar automáticamente con la barra (solo en producción)
      if (!import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          if (window.sessionStorage?.getItem('cdd_sw_reloaded_once') === '1') {
            return false;
          }
          const reg = await Promise.race([
            navigator.serviceWorker.getRegistration(),
            new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), 1500)),
          ]);
          if (!active || !reg) return false;

          const startSwReload = (worker: ServiceWorker | null) => {
            if (!active || updatingRef.current) return;
            updatingRef.current = true;
            setIsReady(false);
            setUpdatePhase('downloading');
            setProgress(25);

            let reloaded = false;
            const doReload = () => {
              if (reloaded) return;
              reloaded = true;
              try {
                window.sessionStorage?.setItem('cdd_sw_reloaded_once', '1');
              } catch {
                // ignore
              }
              setUpdatePhase('installing');
              setProgress(100);
              window.setTimeout(() => {
                window.location.reload();
              }, 350);
            };

            navigator.serviceWorker.addEventListener('controllerchange', doReload, { once: true });

            if (worker) {
              if (worker.state === 'installed') {
                setProgress(85);
                worker.postMessage({ type: 'SKIP_WAITING' });
                window.setTimeout(doReload, 900);
              } else {
                worker.addEventListener('statechange', () => {
                  if (worker.state === 'installed') {
                    setProgress(88);
                    worker.postMessage({ type: 'SKIP_WAITING' });
                    window.setTimeout(doReload, 700);
                  } else if (worker.state === 'activated') {
                    doReload();
                  }
                });
                window.setTimeout(doReload, 3200);
              }
            } else {
              window.setTimeout(doReload, 1200);
            }
          };

          if (reg.waiting) {
            startSwReload(reg.waiting);
            return true;
          }

          let foundNewWorker = false;
          const onUpdateFound = () => {
            const installing = reg.installing;
            if (!installing || !navigator.serviceWorker.controller) return;
            foundNewWorker = true;
            startSwReload(installing);
          };
          reg.addEventListener('updatefound', onUpdateFound, { once: true });
          await Promise.race([
            reg.update().catch(() => undefined),
            new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
          ]);
          if (foundNewWorker) return true;
        } catch {
          // Ignorar errores de SW en modos restringidos
        }
      }

      return false;
    };

    const progressTimer = window.setInterval(() => {
      if (updatingRef.current) return;
      const elapsed = performance.now() - startTime;
      const timeRatio = Math.min(1, elapsed / minShowcaseMs);
      setProgress((prev) => {
        const cap = spritesReadyRef.current ? 96 : 86;
        const target = Math.min(cap, Math.round(timeRatio * 96));
        return Math.max(prev, target);
      });
    }, 32);

    const minDelay = new Promise<void>((resolve) => window.setTimeout(resolve, minShowcaseMs));
    const safetyTimeout = new Promise<void>((resolve) => window.setTimeout(resolve, maxWaitMs));
    const updateCheckPromise = checkStartupUpdate();

    Promise.all([
      Promise.race([Promise.all([loadSprites, preloadCore, minDelay]), safetyTimeout]),
      updateCheckPromise,
    ]).then(([, startedUpdate]) => {
      if (!active) return;
      window.clearInterval(progressTimer);
      setTrimmedSprites((prev) => prev ?? TITLE_HERO_SOURCES);
      if (startedUpdate || updatingRef.current) {
        return;
      }
      setProgress(100);
      setIsReady(true);
    });

    return () => {
      active = false;
      window.clearInterval(progressTimer);
    };
  }, [shouldReduceMotion, triggerAndroidInstall]);

  const handleTapToStart = useCallback(() => {
    // Si Android pidió permiso para instalar desde esta fuente, tocar reintenta la instalación
    if (updatePhase === 'needs_permission' && updateInfo) {
      sound.playSFX('click');
      void triggerAndroidInstall({ ...updateInfo, alreadyDownloaded: true });
      return;
    }
    if (updatingRef.current || !isReady || isExiting || enteredRef.current) return;
    enteredRef.current = true;
    setIsExiting(true);

    try {
      sound.playSFX('crystal', { volume: 0.72, rate: 1.08 });
      sound.playSFX('portal', { volume: 0.36, rate: 1.15 });
    } catch {
      // Ignore audio errors in restricted browsers
    }

    window.setTimeout(() => {
      onEnterGame();
    }, shouldReduceMotion ? 160 : 400);
  }, [isReady, isExiting, onEnterGame, shouldReduceMotion, updatePhase, updateInfo, triggerAndroidInstall]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleTapToStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTapToStart]);

  const loadingLabel = useMemo(() => {
    if (updatePhase === 'needs_permission') {
      return updateMessage || 'Activa el permiso y toca para instalar...';
    }
    if (updatePhase === 'installing') {
      return updateMessage || 'Instalando actualización...';
    }
    if (updatePhase === 'downloading') {
      const ver = updateInfo?.remoteVersion ? ` v${updateInfo.remoteVersion}` : '';
      const dlMb = formatUpdateMb(updateProgress?.downloadedBytes);
      const totMb = formatUpdateMb(updateProgress?.totalBytes || updateInfo?.fileSize);
      if (dlMb && totMb) return `Descargando actualización${ver} (${dlMb} / ${totMb})`;
      return `Descargando actualización${ver}...`;
    }
    if (updatePhase === 'checking') return 'Comprobando actualizaciones...';
    if (progress < 42) return 'Sincronizando líneas temporales...';
    if (progress < 85) return 'Cristalizando fragmentos de realidad...';
    return 'Invocando héroes de Caldo de Dragón...';
  }, [progress, updatePhase, updateInfo, updateProgress, updateMessage]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={isReady ? 'Toca la pantalla para entrar al juego' : 'Cargando Dragon Broth: Shattered Timelines'}
      onClick={handleTapToStart}
      className={`absolute inset-0 z-[260] overflow-hidden select-none focus:outline-none ${
        isReady ? 'cursor-pointer' : 'cursor-wait'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 95% 70% at 50% 34%, #194d88 0%, #0d2b54 36%, #05132b 68%, #020714 100%)',
      }}
    >
      {/* 1. Full-Bleed Generated Shattered Reality Rift Backdrop (The Dimensional Hole Heroes Burst Out Of) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
        <motion.img
          src={realityRiftBgImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          animate={
            isExiting
              ? { scale: 1.18, opacity: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }
              : shouldReduceMotion
                ? { scale: 1.02 }
                : {
                    scale: [1.02, 1.065, 1.02],
                    transition: { duration: 11, repeat: Infinity, ease: 'easeInOut' },
                  }
          }
          className="absolute inset-0 w-full h-full object-cover object-top select-none will-change-transform"
        />

        {/* Living pulsing dimensional rift core glow directly behind the emerging heroes */}
        <motion.div
          aria-hidden="true"
          animate={
            shouldReduceMotion
              ? { opacity: 0.72 }
              : {
                  opacity: [0.58, 0.92, 0.58],
                  scale: [0.96, 1.06, 0.96],
                  transition: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
                }
          }
          className="absolute left-1/2 top-[32%] -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full mix-blend-screen"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.62) 0%, rgba(125,211,252,0.34) 28%, rgba(56,189,248,0.12) 56%, transparent 76%)',
          }}
        />
      </div>

      {/* 2. Floating 3D Shattered Reality Shards Showing Alternate Combat & Cinematic Timelines on One Face */}
      <motion.div
        aria-hidden="true"
        animate={
          isExiting
            ? { scale: 1.24, opacity: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
            : { scale: 1, opacity: 1 }
        }
        className="absolute inset-0 pointer-events-none overflow-hidden z-[6]"
      >
        {TIMELINE_SHARDS.map((shard) => (
          <FloatingRealityShardItem
            key={shard.id}
            shard={shard}
            shouldReduceMotion={shouldReduceMotion}
          />
        ))}

        {/* Drifting luminous reality dust motes */}
        {ICE_MOTES.map((mote) => (
          <motion.div
            key={mote.id}
            initial={{ y: 0, x: 0, opacity: 0 }}
            animate={
              shouldReduceMotion
                ? { opacity: 0.45 }
                : {
                    y: [0, -64, -124],
                    x: [0, mote.driftX, mote.driftX * 0.4],
                    opacity: [0, 0.9, 0],
                    scale: [0.6, 1.18, 0.5],
                  }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.2 }
                : {
                    duration: mote.duration,
                    delay: mote.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{
              left: `${mote.xPct}%`,
              top: `${mote.yPct}%`,
              width: mote.size,
              height: mote.size,
              boxShadow: '0 0 8px rgba(224,242,254,0.95)',
            }}
            className="absolute rotate-45 bg-sky-100"
          />
        ))}
      </motion.div>

      {/* 3. Full-Bleed Key-Visual 4-Hero Action Ensemble (7DS Grand Cross-style upper-to-center heroic pyramid) */}
      <motion.div
        animate={
          isExiting
            ? { scale: 1.09, opacity: 0, transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] } }
            : shouldReduceMotion
              ? { scale: 1, opacity: trimmedSprites ? 1 : 0, transition: { duration: 0.42 } }
              : {
                  scale: [1, 1.022, 1],
                  opacity: trimmedSprites ? 1 : 0,
                  transition: {
                    opacity: { duration: 0.45 },
                    scale: { duration: 9.5, repeat: Infinity, ease: 'easeInOut' },
                  },
                }
        }
        className="absolute inset-x-0 top-0 bottom-[132px] pointer-events-none z-[15] flex items-center justify-center"
      >
        <div className="relative w-[407px] h-[560px]">
          {/* Soft volumetric rift burst pouring forward right behind the emerging 4-hero ensemble */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full opacity-75 z-[1]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,0.48) 0%, rgba(186,230,253,0.24) 34%, rgba(14,165,233,0.08) 62%, transparent 78%)',
            }}
          />

          {trimmedSprites && (
            <>
              {/* 1. Back-Center Colossus (Largest Scale): Magordito towering behind the central cluster */}
              <motion.div
                initial={{ opacity: 0, y: -18, scale: 0.92 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        y: [0, -4, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5 },
                          scale: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 4.4, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-1/2 -translate-x-[50%] top-[6px] w-[356px] h-[408px] z-[12] flex items-center justify-center"
              >
                <div className="relative inline-flex max-h-full max-w-full">
                  <img
                    src={trimmedSprites.magordito}
                    alt="Magordito en pose de acción"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="block max-h-[408px] max-w-[356px] w-auto h-auto object-contain"
                    style={{
                      filter:
                        'brightness(0.95) drop-shadow(0 0 20px rgba(125,211,252,0.48)) drop-shadow(0 14px 20px rgba(2,6,23,0.92))',
                    }}
                  />
                </div>
              </motion.div>

              {/* 2. Mid-Left Cluster (Medium-Large Scale): Edacorn surging inward with dual blades */}
              <motion.div
                initial={{ opacity: 0, x: -24, y: -8, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -5, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.07 },
                          x: { duration: 0.62, delay: 0.07, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, delay: 0.07, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 4.1, delay: 0.3, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-1/2 -translate-x-[68%] top-[128px] w-[266px] h-[292px] z-[16] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.edacorn}
                  alt="Edacorn en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(125,211,252,0.52)) drop-shadow(0 12px 18px rgba(2,6,23,0.94))',
                  }}
                />
              </motion.div>

              {/* 3. Mid-Right Cluster (Medium-Small Agile Scale): Arlem Díaz lunging inward */}
              <motion.div
                initial={{ opacity: 0, x: 24, y: 8, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -4.5, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.13 },
                          x: { duration: 0.62, delay: 0.13, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, delay: 0.13, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 3.8, delay: 0.55, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-1/2 -translate-x-[26%] top-[146px] w-[228px] h-[254px] z-[20] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.arlem}
                  alt="Arlem Díaz en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(186,230,253,0.54)) drop-shadow(0 14px 18px rgba(2,6,23,0.95))',
                  }}
                />
              </motion.div>

              {/* 4. Dead-Center Foreground Vanguard (Punchy Compact Hero Scale): Pepe Loux leading the charge */}
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.88 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        y: [0, -3.8, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.18 },
                          scale: { duration: 0.62, delay: 0.18, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 3.4, delay: 0.2, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-1/2 -translate-x-[50%] top-[232px] w-[222px] h-[242px] z-[26] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.pepe}
                  alt="Pepe Loux en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'brightness(1.04) drop-shadow(0 0 18px rgba(224,242,254,0.62)) drop-shadow(0 14px 20px rgba(2,6,23,0.98))',
                  }}
                />
              </motion.div>
            </>
          )}
        </div>
      </motion.div>

      {/* 4. Near-Camera Foreground Crystal Splinters (Outer Edges Only for 3D Depth) */}
      <motion.div
        aria-hidden="true"
        animate={
          isExiting
            ? { scale: 1.32, opacity: 0, transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] } }
            : { scale: 1, opacity: 1 }
        }
        className="absolute inset-0 pointer-events-none overflow-hidden z-[28]"
      >
        {FOREGROUND_SHARDS.map((shard) => (
          <FloatingRealityShardItem
            key={shard.id}
            shard={shard}
            shouldReduceMotion={shouldReduceMotion}
            isForeground
          />
        ))}
      </motion.div>

      {/* 5. Deep Glacial Lower Atmospheric Vignette (Anchors Logo & Tap Prompt cleanly over hero legs) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[320px] pointer-events-none z-[30]"
        style={{
          background:
            'linear-gradient(180deg, rgba(2,7,20,0) 0%, rgba(3,12,30,0.64) 36%, rgba(2,8,22,0.92) 68%, rgba(2,6,17,0.99) 100%)',
        }}
      />

      {/* 6. Iconic Lower-Center Overlapping White & Ice-Blue Title Logo (7DS Grand Cross placement) */}
      <motion.header
        initial={{ opacity: 0, y: 18, scale: 0.94 }}
        animate={
          isExiting
            ? { opacity: 0, y: -14, scale: 1.07, transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] } }
            : { opacity: 1, y: 0, scale: 1, transition: { duration: 0.68, delay: 0.08, ease: [0.16, 1, 0.3, 1] } }
        }
        className="absolute inset-x-0 bottom-[66px] z-[35] px-4 flex flex-col items-center text-center pointer-events-none"
      >
        <div className="relative flex flex-col items-center">
          {/* Luminous crystalline aura behind the dragon maw logo */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[348px] h-[200px] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(125,211,252,0.34) 0%, rgba(14,165,233,0.14) 52%, transparent 78%)',
            }}
          />

          {/* Top Half: Detailed Un-Squashed Front-Facing Upper Dragon Head & Upper Fangs */}
          <div className="relative w-[306px] -mb-1.5">
            <img
              src={dragonUpperHeadImg}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="relative block w-full h-auto select-none object-contain"
              style={{
                filter:
                  'drop-shadow(0 0 14px rgba(56,189,248,0.68)) drop-shadow(0 4px 10px rgba(2,6,23,0.92))',
              }}
            />
          </div>

          {/* Main Sculpted White & Ice-Blue Wordmark (Inside the Open Dragon Mouth) */}
          <div className="relative px-2">
            <h1
              className="relative font-black uppercase tracking-[0.065em] leading-[0.96]"
              style={{
                fontFamily: "'Cinzel', Georgia, serif",
                fontSize: '36px',
                filter:
                  'drop-shadow(0 3px 0 #05152e) drop-shadow(0 4px 12px rgba(2,132,199,0.72)) drop-shadow(0 0 22px rgba(186,230,253,0.48))',
              }}
            >
              <span
                className="block bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, #ffffff 0%, #f0f9ff 38%, #bae6fd 68%, #7dd3fc 100%)',
                  WebkitTextStroke: '0.9px rgba(224,242,254,0.85)',
                }}
              >
                Dragon Broth
              </span>

              {/* Subtle periodic crystalline sheen clipped strictly inside the letters (zero rectangular box) */}
              {!shouldReduceMotion && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 block bg-clip-text text-transparent"
                  style={{
                    backgroundImage:
                      'linear-gradient(114deg, transparent 36%, rgba(255,255,255,0.72) 50%, transparent 64%)',
                    backgroundSize: '260% 100%',
                    backgroundRepeat: 'no-repeat',
                    animation: 'titleWordmarkSheen 6.6s ease-in-out infinite',
                  }}
                >
                  Dragon Broth
                </span>
              )}
            </h1>
          </div>

          {/* Crystalline Sword-Edge Divider */}
          <div className="mt-1.5 mb-1.5 flex items-center justify-center gap-2.5 w-[292px]">
            <div className="flex-1 h-[1.5px] bg-gradient-to-r from-transparent via-sky-200/85 to-white" />
            <span className="w-2.5 h-2.5 rotate-45 bg-white border border-sky-300 shadow-[0_0_10px_#7dd3fc]" />
            <div className="flex-1 h-[1.5px] bg-gradient-to-l from-transparent via-sky-200/85 to-white" />
          </div>

          {/* Subtitle: Shattered Timelines */}
          <p
            className="uppercase font-extrabold tracking-[0.28em] text-[13.5px] leading-tight"
            style={{
              fontFamily: "'Cinzel', Georgia, serif",
              color: '#f0f9ff',
              textShadow:
                '0 2px 0 #05162f, 0 0 16px rgba(56,189,248,0.95), 0 0 32px rgba(14,165,233,0.55)',
            }}
          >
            Shattered Timelines
          </p>

          {/* Bottom Half: Detailed Un-Squashed Front-Facing Lower Dragon Jaw (GPU-composited Silky Breathing) */}
          <img
            src={dragonLowerJawImg}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="relative w-[86px] h-auto -mt-0.5 select-none object-contain will-change-transform"
            style={{
              filter:
                'drop-shadow(0 0 12px rgba(56,189,248,0.65)) drop-shadow(0 4px 10px rgba(2,6,23,0.92))',
              animation: shouldReduceMotion
                ? undefined
                : 'titleDragonJawBreath 3.4s cubic-bezier(0.45, 0, 0.55, 1) infinite',
            }}
          />
        </div>
      </motion.header>

      {/* 7. Bottom Loading Strip -> Silky GPU-Composited "Toca la pantalla" Prompt */}
      <style>{`
        @keyframes titleWordmarkSheen {
          0%, 52% { background-position: 140% 0%; }
          100% { background-position: -40% 0%; }
        }
        @keyframes titleDragonJawBreath {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, 3px, 0); }
        }
        @keyframes titleTapPromptFadeIn {
          0% { opacity: 0; transform: translate3d(0, 4px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0px, 0); }
        }
        @keyframes titleTapPromptSilkyPulse {
          0%, 100% { opacity: 0.78; transform: translate3d(0, 0, 0) scale(0.996); }
          50% { opacity: 1; transform: translate3d(0, 0, 0) scale(1.007); }
        }
      `}</style>
      <div className="absolute inset-x-0 bottom-0 z-[40] pb-6 pt-3 px-6 flex flex-col items-center justify-end pointer-events-none">
        {!isReady ? (
          <div className="w-full max-w-[304px] flex flex-col items-center gap-2">
            <div className="w-full flex items-center justify-between text-[11px] font-semibold tracking-wide text-sky-100/90">
              <span className="truncate pr-2">{loadingLabel}</span>
              <span className="font-mono tabular-nums text-sky-200">{progress}%</span>
            </div>

            <div className="relative w-full h-[9px] rounded-sm bg-slate-950/90 border border-sky-300/50 overflow-hidden shadow-[0_0_16px_rgba(56,189,248,0.28)]">
              <div
                className="h-full transition-[width] duration-100 ease-out relative"
                style={{
                  width: `${progress}%`,
                  background:
                    'linear-gradient(90deg, #0284c7 0%, #38bdf8 45%, #bae6fd 80%, #ffffff 100%)',
                }}
              >
                <div className="absolute right-0 top-0 bottom-0 w-2 bg-white shadow-[0_0_8px_#ffffff]" />
              </div>
            </div>
          </div>
        ) : (
          <div
            className="flex flex-col items-center text-center gap-1"
            style={{
              animation: shouldReduceMotion
                ? undefined
                : 'titleTapPromptFadeIn 420ms cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          >
            <div
              className="flex flex-col items-center text-center gap-1"
              style={{
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitFontSmoothing: 'antialiased',
                animation: shouldReduceMotion
                  ? undefined
                  : 'titleTapPromptSilkyPulse 3.2s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-[1px] bg-gradient-to-r from-transparent to-sky-200/90" aria-hidden="true" />
                <span className="w-2 h-2 rotate-45 bg-white shadow-[0_0_10px_#7dd3fc]" aria-hidden="true" />
                <span
                  className="text-[15.5px] font-extrabold tracking-[0.18em] uppercase whitespace-nowrap"
                  style={{
                    fontFamily: "'Cinzel', Georgia, serif",
                    color: '#ffffff',
                    textShadow:
                      '0 2px 6px rgba(2,6,23,0.95), 0 0 16px rgba(125,211,252,0.88)',
                  }}
                >
                  Toca la pantalla
                </span>
                <span className="w-2 h-2 rotate-45 bg-white shadow-[0_0_10px_#7dd3fc]" aria-hidden="true" />
                <span className="w-8 h-[1px] bg-gradient-to-l from-transparent to-sky-200/90" aria-hidden="true" />
              </div>
              <span
                className="text-[11px] font-medium tracking-[0.06em] text-sky-200/80"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Pulsa en cualquier lugar para entrar
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 8. Crystallized Ice Flash on Tap Exit */}
      {isExiting && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.92, 0] }}
          transition={{ duration: shouldReduceMotion ? 0.16 : 0.4, times: [0, 0.35, 1] }}
          className="absolute inset-0 z-50 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #ffffff 0%, #bae6fd 42%, #0284c7 100%)',
          }}
        />
      )}
    </div>
  );
};
