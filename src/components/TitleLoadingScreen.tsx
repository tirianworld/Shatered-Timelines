import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { preloadImageBatch } from '../utils/imageLoader';
import { PRIORITY_CURTAIN_ASSETS } from '../data/curtainThemes';
import { sound } from '../services/soundService';

import magorditoActionImg from '../assets/images/title_action_magordito_1795797364437.jpg';
import edacornActionImg from '../assets/images/title_action_edacorn_1795797362801.jpg';
import pepeActionImg from '../assets/images/title_action_pepe_1795797366986.jpg';
import arlemActionImg from '../assets/images/title_action_arlem_1795797368336.jpg';

interface TitleLoadingScreenProps {
  onEnterGame: () => void;
}

interface CrystalShardSpec {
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
  variant: 0 | 1 | 2 | 3;
  hasTimelineEcho?: boolean;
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
  const cacheKey = `${src}:${options?.removeLowerWhitePocketsFromYRatio ?? ''}`;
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

        // Downscale to max 560px so cutout runs in ~8ms per sprite while staying retina-sharp
        const maxDim = 560;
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
          return minC > 214 && maxC - minC < 36;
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

        // Crisp 1px anti-halo defringe on edge pixels touching transparent background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const touchesBg =
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w];
            if (!touchesBg) continue;
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
            if (minC > 165 && maxC - minC < 40) {
              const alphaFactor = Math.max(0, (225 - minC) / 60);
              data[p + 3] = Math.round(data[p + 3] * alphaFactor);
              // Darken white fringe slightly toward the black ink outline
              data[p] = Math.round(r * 0.35);
              data[p + 1] = Math.round(g * 0.35);
              data[p + 2] = Math.round(b * 0.4);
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
        const result = outCanvas.toDataURL('image/png');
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

const CRYSTAL_SHARDS: ReadonlyArray<CrystalShardSpec> = [
  // Far layer (large monolithic panes of crystallized reality drifting behind the sky & heroes)
  { id: 1, xPct: 12, yPct: 11, width: 56, height: 102, rotate: -24, driftY: -12, driftX: 4, rotDelta: 6, duration: 10.5, delay: 0.1, depth: 'far', variant: 0, hasTimelineEcho: true },
  { id: 2, xPct: 87, yPct: 10, width: 60, height: 108, rotate: 26, driftY: -11, driftX: -5, rotDelta: -7, duration: 11.2, delay: 0.6, depth: 'far', variant: 2, hasTimelineEcho: true },
  { id: 3, xPct: 50, yPct: 12, width: 76, height: 132, rotate: -4, driftY: -9, driftX: 2, rotDelta: 4, duration: 12.6, delay: 0.3, depth: 'far', variant: 1, hasTimelineEcho: true },
  { id: 4, xPct: 15, yPct: 36, width: 68, height: 120, rotate: -16, driftY: -14, driftX: 3, rotDelta: 6, duration: 11.4, delay: 0.9, depth: 'far', variant: 3, hasTimelineEcho: true },
  { id: 5, xPct: 85, yPct: 34, width: 64, height: 114, rotate: 20, driftY: -15, driftX: -4, rotDelta: -6, duration: 10.8, delay: 1.2, depth: 'far', variant: 0, hasTimelineEcho: true },
  { id: 6, xPct: 10, yPct: 62, width: 52, height: 92, rotate: -34, driftY: -11, driftX: 5, rotDelta: 9, duration: 9.8, delay: 1.6, depth: 'far', variant: 2 },
  { id: 7, xPct: 90, yPct: 60, width: 54, height: 96, rotate: 32, driftY: -13, driftX: -4, rotDelta: -8, duration: 10.4, delay: 0.8, depth: 'far', variant: 1 },

  // Mid layer (sharp, luminous crystallized reality fragments radiating directly behind the 4-hero squad & logo)
  { id: 8, xPct: 7, yPct: 22, width: 38, height: 74, rotate: -36, driftY: -16, driftX: 5, rotDelta: 10, duration: 7.6, delay: 0.2, depth: 'mid', variant: 1, hasTimelineEcho: true },
  { id: 9, xPct: 93, yPct: 21, width: 40, height: 78, rotate: 33, driftY: -18, driftX: -5, rotDelta: -10, duration: 8.1, delay: 0.7, depth: 'mid', variant: 0, hasTimelineEcho: true },
  { id: 10, xPct: 30, yPct: 16, width: 30, height: 60, rotate: -14, driftY: -13, driftX: 4, rotDelta: 8, duration: 7.0, delay: 1.1, depth: 'mid', variant: 2 },
  { id: 11, xPct: 71, yPct: 15, width: 32, height: 62, rotate: 19, driftY: -14, driftX: -4, rotDelta: -9, duration: 7.3, delay: 0.4, depth: 'mid', variant: 3 },
  { id: 12, xPct: 50, yPct: 37, width: 52, height: 98, rotate: 6, driftY: -16, driftX: 2, rotDelta: 6, duration: 8.8, delay: 0.5, depth: 'mid', variant: 0, hasTimelineEcho: true },
  { id: 13, xPct: 12, yPct: 48, width: 34, height: 68, rotate: -28, driftY: -15, driftX: 5, rotDelta: 11, duration: 7.8, delay: 1.4, depth: 'mid', variant: 3 },
  { id: 14, xPct: 88, yPct: 47, width: 36, height: 72, rotate: 26, driftY: -17, driftX: -5, rotDelta: -11, duration: 8.2, delay: 0.3, depth: 'mid', variant: 2, hasTimelineEcho: true },
  { id: 15, xPct: 22, yPct: 71, width: 30, height: 58, rotate: -22, driftY: -12, driftX: 3, rotDelta: 8, duration: 6.9, delay: 1.5, depth: 'mid', variant: 1 },
  { id: 16, xPct: 78, yPct: 70, width: 32, height: 60, rotate: 24, driftY: -13, driftX: -3, rotDelta: -9, duration: 7.1, delay: 0.9, depth: 'mid', variant: 0 },
];

const FOREGROUND_SHARDS: ReadonlyArray<CrystalShardSpec> = [
  // Crisp near-camera crystal splinters framing the outer edges for 3D key-visual depth
  { id: 21, xPct: 4, yPct: 31, width: 22, height: 46, rotate: -42, driftY: -20, driftX: 5, rotDelta: 14, duration: 6.0, delay: 0.3, depth: 'near', variant: 2 },
  { id: 22, xPct: 96, yPct: 29, width: 24, height: 48, rotate: 40, driftY: -22, driftX: -5, rotDelta: -13, duration: 6.4, delay: 1.0, depth: 'near', variant: 1 },
  { id: 23, xPct: 6, yPct: 66, width: 20, height: 40, rotate: 24, driftY: -18, driftX: 4, rotDelta: -12, duration: 5.8, delay: 0.7, depth: 'near', variant: 3 },
  { id: 24, xPct: 94, yPct: 64, width: 21, height: 42, rotate: -28, driftY: -19, driftX: -4, rotDelta: 12, duration: 6.2, delay: 0.2, depth: 'near', variant: 0 },
  { id: 25, xPct: 17, yPct: 83, width: 15, height: 30, rotate: -32, driftY: -14, driftX: 3, rotDelta: 10, duration: 5.4, delay: 1.2, depth: 'near', variant: 1 },
  { id: 26, xPct: 83, yPct: 84, width: 16, height: 32, rotate: 30, driftY: -15, driftX: -3, rotDelta: -11, duration: 5.6, delay: 0.5, depth: 'near', variant: 2 },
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

const SHARD_PATHS: ReadonlyArray<{ outer: string; facetA: string; facetB: string; crack: string }> = [
  {
    outer: '50,2 84,28 74,78 46,98 18,72 16,26',
    facetA: '50,2 84,28 52,52 16,26',
    facetB: '52,52 74,78 46,98 18,72',
    crack: 'M50,2 L52,52 L46,98 M16,26 L52,52 L84,28',
  },
  {
    outer: '54,3 88,34 68,96 24,86 12,38',
    facetA: '54,3 88,34 48,48 12,38',
    facetB: '48,48 68,96 24,86',
    crack: 'M54,3 L48,48 L24,86 M12,38 L48,48 L68,96',
  },
  {
    outer: '46,2 82,22 90,64 52,98 14,68 20,24',
    facetA: '46,2 82,22 50,46 20,24',
    facetB: '50,46 90,64 52,98 14,68',
    crack: 'M46,2 L50,46 L52,98 M20,24 L50,46 L90,64',
  },
  {
    outer: '50,4 80,40 62,96 34,94 16,44',
    facetA: '50,4 80,40 48,54 16,44',
    facetB: '48,54 62,96 34,94',
    crack: 'M50,4 L48,54 L62,96 M16,44 L48,54 L80,40',
  },
];

const CrystalShardSvg: React.FC<{ shard: CrystalShardSpec }> = ({ shard }) => {
  const geom = SHARD_PATHS[shard.variant];
  const gradId = `crystal-grad-${shard.id}`;
  const isFar = shard.depth === 'far';
  const isNear = shard.depth === 'near';

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="w-full h-full block overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={isFar ? 0.55 : 0.92} />
          <stop offset="38%" stopColor="#bae6fd" stopOpacity={isFar ? 0.36 : 0.68} />
          <stop offset="76%" stopColor="#38bdf8" stopOpacity={isFar ? 0.24 : 0.48} />
          <stop offset="100%" stopColor="#0369a1" stopOpacity={isFar ? 0.18 : 0.38} />
        </linearGradient>
      </defs>

      <polygon
        points={geom.outer}
        fill={`url(#${gradId})`}
        stroke={isNear ? '#f0f9ff' : '#bae6fd'}
        strokeOpacity={isFar ? 0.38 : 0.85}
        strokeWidth={isNear ? 2.4 : 1.7}
        strokeLinejoin="round"
      />

      <polygon
        points={geom.facetA}
        fill="#ffffff"
        fillOpacity={isFar ? 0.12 : 0.28}
      />

      <polygon
        points={geom.facetB}
        fill="#0c4a6e"
        fillOpacity={isFar ? 0.16 : 0.3}
      />

      <path
        d={geom.crack}
        fill="none"
        stroke="#e0f2fe"
        strokeOpacity={isFar ? 0.28 : 0.62}
        strokeWidth={1.1}
        strokeLinecap="round"
      />

      {shard.hasTimelineEcho && (
        <g opacity={isFar ? 0.35 : 0.65}>
          <line x1="34" y1="36" x2="66" y2="44" stroke="#ffffff" strokeWidth="0.9" strokeDasharray="3 2" />
          <circle cx="50" cy="48" r="3.2" fill="#f0f9ff" fillOpacity="0.85" />
          <path d="M40,64 L52,58 L62,67" fill="none" stroke="#7dd3fc" strokeWidth="1.1" />
        </g>
      )}
    </svg>
  );
};

export const TitleLoadingScreen: React.FC<TitleLoadingScreenProps> = ({ onEnterGame }) => {
  const shouldReduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [trimmedSprites, setTrimmedSprites] = useState<Record<HeroKey, string> | null>(null);
  const spritesReadyRef = useRef(false);
  const enteredRef = useRef(false);

  // Fast cutout & trim of all 4 action-pose sprites + non-blocking preload + hard safety timeout
  useEffect(() => {
    let active = true;
    const minShowcaseMs = shouldReduceMotion ? 180 : 900;
    const maxWaitMs = 2400;
    const startTime = performance.now();

    let cancelCurtainPreload: (() => void) | null = null;
    try {
      cancelCurtainPreload = preloadImageBatch(PRIORITY_CURTAIN_ASSETS, {
        priority: 'high',
        decode: true,
      });
    } catch {
      cancelCurtainPreload = null;
    }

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

    const progressTimer = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const timeRatio = Math.min(1, elapsed / minShowcaseMs);
      setProgress((prev) => {
        const cap = spritesReadyRef.current ? 100 : 90;
        const target = Math.min(cap, Math.round(timeRatio * 100));
        return Math.max(prev, target);
      });
    }, 32);

    const minDelay = new Promise<void>((resolve) => window.setTimeout(resolve, minShowcaseMs));
    const safetyTimeout = new Promise<void>((resolve) => window.setTimeout(resolve, maxWaitMs));

    Promise.race([Promise.all([loadSprites, minDelay]), safetyTimeout]).then(() => {
      if (!active) return;
      window.clearInterval(progressTimer);
      setTrimmedSprites((prev) => prev ?? TITLE_HERO_SOURCES);
      setProgress(100);
      setIsReady(true);
    });

    return () => {
      active = false;
      window.clearInterval(progressTimer);
      if (cancelCurtainPreload) cancelCurtainPreload();
    };
  }, [shouldReduceMotion]);

  const handleTapToStart = useCallback(() => {
    if (!isReady || isExiting || enteredRef.current) return;
    enteredRef.current = true;
    setIsExiting(true);

    try {
      sound.playSFX('crystal', { volume: 0.72, rate: 1.08 });
      sound.playSFX('portal', { volume: 0.36, rate: 1.15 });
      sound.playBGM();
    } catch {
      // Ignore audio errors in restricted browsers
    }

    window.setTimeout(() => {
      onEnterGame();
    }, shouldReduceMotion ? 160 : 400);
  }, [isReady, isExiting, onEnterGame, shouldReduceMotion]);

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
    if (progress < 42) return 'Sincronizando líneas temporales...';
    if (progress < 85) return 'Cristalizando fragmentos de realidad...';
    return 'Invocando héroes de Caldo de Dragón...';
  }, [progress]);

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
      {/* 1. Full-Bleed Celestial Glacial Sky, Descending Light Pillar & Shattered Reality Rift */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-[1]">
        {/* Descending heavenly/glacial light shaft from top center behind the hero ensemble */}
        <div
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-[310px] h-[540px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(240,249,255,0.42) 0%, rgba(125,211,252,0.22) 38%, rgba(14,165,233,0.06) 72%, transparent 100%)',
          }}
        />
        <div
          className="absolute -top-20 left-[44%] -translate-x-1/2 w-[150px] h-[520px] rotate-[-14deg] opacity-40"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(186,230,253,0.12) 55%, transparent 100%)',
          }}
        />
        <div
          className="absolute -top-20 left-[57%] -translate-x-1/2 w-[135px] h-[500px] rotate-[15deg] opacity-35"
          style={{
            background:
              'linear-gradient(180deg, rgba(224,242,254,0.34) 0%, rgba(56,189,248,0.1) 55%, transparent 100%)',
          }}
        />

        {/* Radiant icy aura core positioned directly behind the grouped heroes */}
        <div
          className="absolute left-1/2 top-[37%] -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(240,249,255,0.38) 0%, rgba(125,211,252,0.26) 30%, rgba(2,132,199,0.1) 58%, transparent 76%)',
          }}
        />

        {/* Shattered timeline fracture web radiating from the center of the 4-hero formation */}
        <svg
          viewBox="0 0 407 792"
          className="absolute inset-0 w-full h-full opacity-60"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="rift-line" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g stroke="url(#rift-line)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M204,295 L134,162 L94,64 L62,-10" strokeWidth="1.6" />
            <path d="M204,295 L278,158 L324,58 L366,-8" strokeWidth="1.5" />
            <path d="M204,295 L88,248 L22,220 L-12,204" strokeWidth="1.3" />
            <path d="M204,295 L322,244 L384,216 L420,198" strokeWidth="1.3" />
            <path d="M204,295 L98,412 L42,504 L-8,596" strokeWidth="1.3" />
            <path d="M204,295 L314,408 L368,502 L416,594" strokeWidth="1.3" />
            <path d="M204,295 L168,488 L142,642" strokeWidth="1.0" strokeOpacity="0.52" />
            <path d="M204,295 L246,486 L272,640" strokeWidth="1.0" strokeOpacity="0.52" />
            <path d="M134,162 L182,102 L204,24" strokeWidth="0.95" strokeOpacity="0.65" />
            <path d="M278,158 L232,96 L210,18" strokeWidth="0.95" strokeOpacity="0.65" />
          </g>
        </svg>
      </div>

      {/* 2. Far & Mid Floating Crystallized Reality Shards (Behind the Heroes & Logo) */}
      <motion.div
        aria-hidden="true"
        animate={
          isExiting
            ? { scale: 1.24, opacity: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
            : { scale: 1, opacity: 1 }
        }
        className="absolute inset-0 pointer-events-none overflow-hidden z-[6]"
      >
        {CRYSTAL_SHARDS.map((shard) => {
          const baseOpacity = shard.depth === 'far' ? 0.42 : 0.84;
          return (
            <motion.div
              key={shard.id}
              initial={{
                x: 0,
                y: 0,
                rotate: shard.rotate,
                opacity: 0,
                scale: 0.9,
              }}
              animate={
                shouldReduceMotion
                  ? { opacity: baseOpacity, rotate: shard.rotate, scale: 1 }
                  : {
                      y: [0, shard.driftY, 0],
                      x: [0, shard.driftX, 0],
                      rotate: [shard.rotate, shard.rotate + shard.rotDelta, shard.rotate],
                      opacity: [baseOpacity * 0.78, baseOpacity, baseOpacity * 0.78],
                      scale: 1,
                    }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.3 }
                  : {
                      duration: shard.duration,
                      delay: shard.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              style={{
                left: `${shard.xPct}%`,
                top: `${shard.yPct}%`,
                width: shard.width,
                height: shard.height,
                filter:
                  shard.depth === 'far'
                    ? 'blur(0.7px) drop-shadow(0 0 10px rgba(56,189,248,0.34))'
                    : 'drop-shadow(0 0 14px rgba(186,230,253,0.55))',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <CrystalShardSvg shard={shard} />
            </motion.div>
          );
        })}

        {/* Drifting luminous ice motes */}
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
          {/* Radiant crystalline shockwave & angular shatter ring directly behind the grouped squad */}
          <svg
            viewBox="0 0 420 420"
            className="absolute left-1/2 top-[47%] -translate-x-1/2 -translate-y-1/2 w-[396px] h-[396px] opacity-85 z-[1]"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="squad-crystal-core" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
                <stop offset="30%" stopColor="#bae6fd" stopOpacity="0.34" />
                <stop offset="65%" stopColor="#0284c7" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="210" cy="210" r="192" fill="url(#squad-crystal-core)" />
            <polygon
              points="210,16 314,72 390,178 360,304 252,390 128,366 40,262 66,120"
              fill="rgba(224,242,254,0.06)"
              stroke="#e0f2fe"
              strokeOpacity="0.48"
              strokeWidth="1.6"
            />
            <polygon
              points="210,54 294,108 346,204 302,312 206,354 110,306 76,204 122,102"
              fill="none"
              stroke="#bae6fd"
              strokeOpacity="0.36"
              strokeWidth="1.2"
              strokeDasharray="7 4"
            />
            <g stroke="#f0f9ff" strokeOpacity="0.52" strokeLinecap="round">
              <line x1="210" y1="210" x2="42" y2="54" strokeWidth="1.7" />
              <line x1="210" y1="210" x2="378" y2="52" strokeWidth="1.7" />
              <line x1="210" y1="210" x2="14" y2="212" strokeWidth="1.4" />
              <line x1="210" y1="210" x2="406" y2="216" strokeWidth="1.4" />
              <line x1="210" y1="210" x2="48" y2="372" strokeWidth="1.5" />
              <line x1="210" y1="210" x2="372" y2="368" strokeWidth="1.5" />
              <line x1="210" y1="210" x2="210" y2="8" strokeWidth="1.3" strokeOpacity="0.6" />
            </g>
          </svg>

          {trimmedSprites && (
            <>
              {/* Back-Upper-Left Center: Magordito roaring in powerhouse combat stance */}
              <motion.div
                initial={{ opacity: 0, x: -28, y: -14, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -4.5, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5 },
                          x: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 4.1, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-[4px] top-[34px] w-[256px] h-[306px] z-[12] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.magordito}
                  alt="Magordito en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(125,211,252,0.46)) drop-shadow(0 12px 18px rgba(2,6,23,0.92))',
                  }}
                />
              </motion.div>

              {/* Back-Upper-Right Center: Edacorn mid-leap dual-blade slash */}
              <motion.div
                initial={{ opacity: 0, x: 28, y: -16, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -5.5, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.06 },
                          x: { duration: 0.62, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 4.4, delay: 0.35, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute right-[-6px] top-[56px] w-[262px] h-[302px] z-[15] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.edacorn}
                  alt="Edacorn en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(125,211,252,0.5)) drop-shadow(0 12px 18px rgba(2,6,23,0.92))',
                  }}
                />
              </motion.div>

              {/* Front-Center-Right: Arlem Díaz leaping dynamically forward */}
              <motion.div
                initial={{ opacity: 0, x: 26, y: 20, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -4.5, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.12 },
                          x: { duration: 0.62, delay: 0.12, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, delay: 0.12, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 3.7, delay: 0.55, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute right-[6px] top-[238px] w-[248px] h-[284px] z-[22] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.arlem}
                  alt="Arlem Díaz en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(186,230,253,0.52)) drop-shadow(0 14px 18px rgba(2,6,23,0.95))',
                  }}
                />
              </motion.div>

              {/* Front-Center-Left (Lead Vanguard): Pepe Loux charging forward with billowing red cape */}
              <motion.div
                initial={{ opacity: 0, x: -26, y: 20, scale: 0.9 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : {
                        opacity: 1,
                        x: 0,
                        y: [0, -3.8, 0],
                        scale: 1,
                        transition: {
                          opacity: { duration: 0.5, delay: 0.16 },
                          x: { duration: 0.62, delay: 0.16, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.62, delay: 0.16, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 3.5, delay: 0.2, repeat: Infinity, ease: 'easeInOut' },
                        },
                      }
                }
                className="absolute left-[14px] top-[256px] w-[230px] h-[262px] z-[25] flex items-center justify-center"
              >
                <img
                  src={trimmedSprites.pepe}
                  alt="Pepe Loux en pose de acción"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    filter:
                      'drop-shadow(0 0 16px rgba(186,230,253,0.54)) drop-shadow(0 14px 20px rgba(2,6,23,0.96))',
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
          <motion.div
            key={shard.id}
            initial={{ x: 0, y: 0, rotate: shard.rotate, opacity: 0, scale: 0.85 }}
            animate={
              shouldReduceMotion
                ? { opacity: 0.9, rotate: shard.rotate, scale: 1 }
                : {
                    y: [0, shard.driftY, 0],
                    x: [0, shard.driftX, 0],
                    rotate: [shard.rotate, shard.rotate + shard.rotDelta, shard.rotate],
                    opacity: [0.76, 0.95, 0.76],
                    scale: 1,
                  }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.3 }
                : {
                    duration: shard.duration,
                    delay: shard.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{
              left: `${shard.xPct}%`,
              top: `${shard.yPct}%`,
              width: shard.width,
              height: shard.height,
              filter: 'drop-shadow(0 0 12px rgba(186,230,253,0.65))',
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            <CrystalShardSvg shard={shard} />
          </motion.div>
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
        className="absolute inset-x-0 bottom-[106px] z-[35] px-4 flex flex-col items-center text-center pointer-events-none"
      >
        <div className="relative flex flex-col items-center">
          {/* Luminous crystalline aura behind the logo emblem */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[116px] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(125,211,252,0.34) 0%, rgba(14,165,233,0.14) 52%, transparent 78%)',
            }}
          />

          {/* Crystalline Winged Crest & Shattered Cross Emblem */}
          <svg
            viewBox="0 0 320 62"
            className="relative w-[276px] h-[50px] -mb-4 drop-shadow-[0_0_16px_rgba(125,211,252,0.75)]"
            aria-hidden="true"
          >
            {/* Central icy diamond prism */}
            <path
              d="M160,3 L174,25 L160,50 L146,25 Z"
              fill="#ffffff"
              stroke="#38bdf8"
              strokeWidth="2.2"
            />
            <path
              d="M160,9 L168,25 L160,42 L152,25 Z"
              fill="#7dd3fc"
              fillOpacity="0.72"
            />
            {/* Horizontal crystalline spear accents */}
            <path
              d="M140,26 L92,13 L110,27 L58,25 L102,35 L136,30 Z"
              fill="#f0f9ff"
              fillOpacity="0.92"
              stroke="#0ea5e9"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M180,26 L228,13 L210,27 L262,25 L218,35 L184,30 Z"
              fill="#f0f9ff"
              fillOpacity="0.92"
              stroke="#0ea5e9"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {/* Outer delicate frost shards flanking the crest */}
            <polygon points="44,25 56,21 52,29" fill="#bae6fd" fillOpacity="0.85" />
            <polygon points="276,25 264,21 268,29" fill="#bae6fd" fillOpacity="0.85" />
          </svg>

          {/* Main Sculpted White & Ice-Blue Wordmark */}
          <div className="relative overflow-hidden px-2">
            <h1
              className="relative font-black uppercase tracking-[0.065em] leading-[0.96]"
              style={{
                fontFamily: "'Cinzel', Georgia, serif",
                fontSize: '36px',
                filter:
                  'drop-shadow(0 3px 0 #05152e) drop-shadow(0 6px 14px rgba(2,132,199,0.72)) drop-shadow(0 0 22px rgba(186,230,253,0.45))',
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
            </h1>

            {/* Subtle periodic crystalline sheen across the title */}
            {!shouldReduceMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: ['140%', '-140%'] }}
                transition={{
                  duration: 3.2,
                  repeat: Infinity,
                  repeatDelay: 3.4,
                  ease: 'easeInOut',
                }}
                className="pointer-events-none absolute inset-y-0 w-[64px] -skew-x-[24deg]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.42) 50%, transparent 100%)',
                }}
              />
            )}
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
        </div>
      </motion.header>

      {/* 7. Bottom Loading Strip -> Pulsing "Toca la pantalla" Prompt */}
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
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={
              shouldReduceMotion
                ? { opacity: 1, y: 0 }
                : {
                    opacity: [0.68, 1, 0.68],
                    y: 0,
                    scale: [0.985, 1.025, 0.985],
                    transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            className="flex flex-col items-center text-center gap-1"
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
          </motion.div>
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
