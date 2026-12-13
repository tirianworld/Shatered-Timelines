import { useEffect, useState } from 'react';
import type { EquipmentItem, Hero } from '../types/game';
import { useDragonBoneWeaponSprite } from './dragonBoneSprite';
import { hasDragonBoneBondWeaponEquipped } from '../data/heroBondWeapons';
import { canHeroEquipWeapon } from '../data/heroWeaponTypes';

type PoseKey = 'idle' | 'hurt' | 'attack' | 'cast_estocada';

interface WeaponMountPoint {
  gripX: number;
  gripY: number;
  targetAngleDeg: number;
  lengthScaleW: number;
  gripFraction?: number;
  flipY?: boolean;
}

interface HeroPoseWeaponConfig {
  /** Sprite base limpio SIN arma (si existe, evita el borrado/inpainting y elimina cualquier artefacto) */
  weaponlessBaseUrl?: string;
  /** Sprite base de parpadeo SIN arma (alineado al píxel con weaponlessBaseUrl) */
  weaponlessBlinkUrl?: string;
  eraseSegments: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    radiusW: number;
    guardRadiusW?: number;
    guardEndT?: number;
  }>;
  handBoxes: Array<{
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
    isHandPixel: (r: number, g: number, b: number, lum: number) => boolean;
  }>;
  isOriginalWeaponPixel: (r: number, g: number, b: number, sat: number, lum: number) => boolean;
  mounts: WeaponMountPoint[];
}

// Solo los dedos/mano naranja van encima de la empuñadura (la espada queda por encima del guante rojo)
const isArlemHand = (r: number, g: number, b: number) => r > 180 && g > 78 && b < 68;
const isArlemSteel = (r: number, _g: number, b: number, sat: number, lum: number) =>
  r - b <= 14 && sat <= 0.38 && lum >= 0.16 && lum <= 1.0;

const isEdacornHand = (r: number, _g: number, b: number, lum: number) =>
  lum >= 0.14 && lum <= 0.42 && Math.abs(r - b) < 22;
const isEdacornSteel = (r: number, _g: number, b: number, sat: number, lum: number) =>
  sat <= 0.18 && r - b <= 10 && lum >= 0.36 && lum <= 0.96;

const isPepeHand = (_r: number, _g: number, _b: number, lum: number) => lum < 0.36;
const isPepeSteel = (r: number, _g: number, b: number, sat: number, lum: number) =>
  r - b <= 10 && sat <= 0.30 && lum >= 0.32 && lum <= 0.96;

const isChispoHand = (r: number, g: number, b: number) => r > 90 && r - b > 25 && g < 120;
const isChispoSteel = (r: number, _g: number, b: number, sat: number, lum: number) =>
  sat <= 0.26 && Math.abs(r - b) <= 24 && lum >= 0.20 && lum <= 0.88;

const HERO_POSE_WEAPON_CONFIGS: Record<string, Partial<Record<PoseKey, HeroPoseWeaponConfig>>> = {
  arlem_diaz: {
    idle: {
      weaponlessBaseUrl: '/assets/combat/arlem_idle_noweapon.webp',
      weaponlessBlinkUrl: '/assets/combat/arlem_idle_blink_noweapon.webp',
      eraseSegments: [],
      handBoxes: [
        { xMin: 0.10, xMax: 0.245, yMin: 0.34, yMax: 0.465, isHandPixel: isArlemHand },
      ],
      isOriginalWeaponPixel: isArlemSteel,
      mounts: [
        { gripX: 0.175, gripY: 0.415, targetAngleDeg: -32.2, lengthScaleW: 0.78, gripFraction: 0.21 },
      ],
    },
    hurt: {
      weaponlessBaseUrl: '/assets/combat/arlem_hurt_noweapon.webp',
      eraseSegments: [],
      handBoxes: [
        { xMin: 0.11, xMax: 0.25, yMin: 0.38, yMax: 0.52, isHandPixel: isArlemHand },
      ],
      isOriginalWeaponPixel: isArlemSteel,
      mounts: [
        { gripX: 0.18, gripY: 0.455, targetAngleDeg: 58, lengthScaleW: 0.58, gripFraction: 0.21 },
      ],
    },
    attack: {
      weaponlessBaseUrl: '/assets/combat/arlem_attack_noweapon.webp',
      eraseSegments: [],
      handBoxes: [
        { xMin: 0.12, xMax: 0.26, yMin: 0.34, yMax: 0.46, isHandPixel: isArlemHand },
        { xMin: 0.52, xMax: 0.66, yMin: 0.18, yMax: 0.29, isHandPixel: isArlemHand },
      ],
      isOriginalWeaponPixel: isArlemSteel,
      mounts: [
        { gripX: 0.19, gripY: 0.405, targetAngleDeg: -31.5, lengthScaleW: 0.76, gripFraction: 0.21 },
      ],
    },
    cast_estocada: {
      weaponlessBaseUrl: '/assets/combat/arlem_cast_estocada_noweapon.webp?v=2',
      eraseSegments: [],
      handBoxes: [
        { xMin: 0.37, xMax: 0.50, yMin: 0.34, yMax: 0.48, isHandPixel: isArlemHand },
      ],
      isOriginalWeaponPixel: isArlemSteel,
      mounts: [
        { gripX: 0.435, gripY: 0.41, targetAngleDeg: 174, lengthScaleW: 0.56, gripFraction: 0.21, flipY: true },
      ],
    },
  },

  edacorn: {
    idle: {
      eraseSegments: [
        { x1: 0.42, y1: 0.50, x2: 0.05, y2: 0.56, radiusW: 0.05 },
        { x1: 0.58, y1: 0.50, x2: 0.96, y2: 0.55, radiusW: 0.05 },
      ],
      handBoxes: [
        { xMin: 0.35, xMax: 0.65, yMin: 0.44, yMax: 0.55, isHandPixel: isEdacornHand },
      ],
      isOriginalWeaponPixel: isEdacornSteel,
      mounts: [
        { gripX: 0.41, gripY: 0.505, targetAngleDeg: 165, lengthScaleW: 0.35, gripFraction: 0.22, flipY: true },
        { gripX: 0.59, gripY: 0.505, targetAngleDeg: 15, lengthScaleW: 0.35, gripFraction: 0.22 },
      ],
    },
    hurt: {
      eraseSegments: [
        { x1: 0.57, y1: 0.31, x2: 0.95, y2: 0.49, radiusW: 0.052 },
        { x1: 0.60, y1: 0.46, x2: 0.20, y2: 0.56, radiusW: 0.052 },
      ],
      handBoxes: [
        { xMin: 0.50, xMax: 0.72, yMin: 0.28, yMax: 0.54, isHandPixel: isEdacornHand },
      ],
      isOriginalWeaponPixel: isEdacornSteel,
      mounts: [
        { gripX: 0.62, gripY: 0.35, targetAngleDeg: 46, lengthScaleW: 0.33, gripFraction: 0.22 },
        { gripX: 0.57, gripY: 0.48, targetAngleDeg: 156, lengthScaleW: 0.34, gripFraction: 0.22, flipY: true },
      ],
    },
    attack: {
      eraseSegments: [
        { x1: 0.58, y1: 0.32, x2: 0.98, y2: 0.52, radiusW: 0.052 },
        { x1: 0.74, y1: 0.50, x2: 0.36, y2: 0.59, radiusW: 0.052 },
      ],
      handBoxes: [
        { xMin: 0.54, xMax: 0.78, yMin: 0.30, yMax: 0.56, isHandPixel: isEdacornHand },
      ],
      isOriginalWeaponPixel: isEdacornSteel,
      mounts: [
        { gripX: 0.64, gripY: 0.36, targetAngleDeg: 34, lengthScaleW: 0.35, gripFraction: 0.22 },
        { gripX: 0.68, gripY: 0.51, targetAngleDeg: 165, lengthScaleW: 0.35, gripFraction: 0.22, flipY: true },
      ],
    },
  },

  pepe_loux: {
    idle: {
      eraseSegments: [{ x1: 0.42, y1: 0.62, x2: 0.80, y2: 0.78, radiusW: 0.125 }],
      handBoxes: [
        { xMin: 0.18, xMax: 0.38, yMin: 0.60, yMax: 0.74, isHandPixel: isPepeHand },
        { xMin: 0.72, xMax: 0.92, yMin: 0.60, yMax: 0.74, isHandPixel: isPepeHand },
      ],
      isOriginalWeaponPixel: isPepeSteel,
      mounts: [
        { gripX: 0.36, gripY: 0.65, targetAngleDeg: 24, lengthScaleW: 0.54, gripFraction: 0.26 },
      ],
    },
    hurt: {
      eraseSegments: [{ x1: 0.42, y1: 0.62, x2: 0.80, y2: 0.79, radiusW: 0.125 }],
      handBoxes: [
        { xMin: 0.18, xMax: 0.38, yMin: 0.60, yMax: 0.74, isHandPixel: isPepeHand },
        { xMin: 0.72, xMax: 0.92, yMin: 0.60, yMax: 0.74, isHandPixel: isPepeHand },
      ],
      isOriginalWeaponPixel: isPepeSteel,
      mounts: [
        { gripX: 0.36, gripY: 0.65, targetAngleDeg: 24, lengthScaleW: 0.54, gripFraction: 0.26 },
      ],
    },
    attack: {
      eraseSegments: [{ x1: 0.84, y1: 0.21, x2: 0.12, y2: 0.17, radiusW: 0.14 }],
      handBoxes: [
        { xMin: 0.45, xMax: 0.78, yMin: 0.14, yMax: 0.28, isHandPixel: isPepeHand },
      ],
      isOriginalWeaponPixel: isPepeSteel,
      mounts: [
        { gripX: 0.60, gripY: 0.20, targetAngleDeg: 183, lengthScaleW: 0.56, gripFraction: 0.26, flipY: true },
      ],
    },
  },

  chispo_deez: {
    idle: {
      eraseSegments: [{ x1: 0.21, y1: 0.15, x2: 0.23, y2: 0.94, radiusW: 0.18 }],
      handBoxes: [
        { xMin: 0.12, xMax: 0.28, yMin: 0.30, yMax: 0.44, isHandPixel: isChispoHand },
      ],
      isOriginalWeaponPixel: isChispoSteel,
      mounts: [
        { gripX: 0.20, gripY: 0.37, targetAngleDeg: 88, lengthScaleW: 0.62, gripFraction: 0.28 },
      ],
    },
    hurt: {
      eraseSegments: [{ x1: 0.16, y1: 0.06, x2: 0.24, y2: 0.96, radiusW: 0.18 }],
      handBoxes: [
        { xMin: 0.11, xMax: 0.27, yMin: 0.31, yMax: 0.45, isHandPixel: isChispoHand },
      ],
      isOriginalWeaponPixel: isChispoSteel,
      mounts: [
        { gripX: 0.19, gripY: 0.38, targetAngleDeg: 87, lengthScaleW: 0.64, gripFraction: 0.28 },
      ],
    },
    attack: {
      eraseSegments: [{ x1: 0.28, y1: 0.53, x2: 0.72, y2: 0.06, radiusW: 0.16 }],
      handBoxes: [
        { xMin: 0.31, xMax: 0.54, yMin: 0.24, yMax: 0.47, isHandPixel: isChispoHand },
      ],
      isOriginalWeaponPixel: isChispoSteel,
      mounts: [
        { gripX: 0.42, gripY: 0.36, targetAngleDeg: -48, lengthScaleW: 0.54, gripFraction: 0.28 },
      ],
    },
  },
};

export const detectSpritePoseKey = (url: string): PoseKey | null => {
  const lower = (url || '').toLowerCase();
  if (!lower) return null;
  if (lower.includes('cast_estocada')) return 'cast_estocada';
  if (lower.includes('_hurt')) return 'hurt';
  if (lower.includes('_attack') || lower.includes('cast_hacha') || lower.includes('cast_mandoble')) {
    return 'attack';
  }
  if (
    lower.includes('_idle') ||
    lower.includes('arte_arlem') ||
    lower.includes('arte_edacorn') ||
    lower.includes('arte_pepe_loux')
  ) {
    return 'idle';
  }
  return null;
};

const compositeCache = new Map<string, string>();
const inFlightComposite = new Map<string, Promise<string>>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getOpaqueBounds(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return { bx: 0, by: 0, bw: w, bh: h };
  return { bx: minX, by: minY, bw: maxX - minX + 1, bh: maxY - minY + 1 };
}

function distToSegment(
  x: number,
  y: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { dist: number; t: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
  const px = x1 + t * dx;
  const py = y1 + t * dy;
  return { dist: Math.hypot(x - px, y - py), t };
}

async function buildDynamicEquippedSpriteAsync(
  baseSrc: string,
  heroId: string,
  poseKey: PoseKey,
  weaponIconSrc: string
): Promise<string> {
  const cacheKey = `${heroId}::${poseKey}::${baseSrc}::${weaponIconSrc}`;
  const cached = compositeCache.get(cacheKey);
  if (cached) return cached;
  const inflight = inFlightComposite.get(cacheKey);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const cfg = HERO_POSE_WEAPON_CONFIGS[heroId]?.[poseKey];
      if (!cfg) return baseSrc;

      const isBlinkFrame = baseSrc.toLowerCase().includes('_blink');
      const isClassicSkin =
        !baseSrc.toLowerCase().includes('_monje') && !baseSrc.toLowerCase().includes('_orco');
      const effectiveBaseSrc =
        isClassicSkin && cfg.weaponlessBaseUrl
          ? isBlinkFrame && cfg.weaponlessBlinkUrl
            ? cfg.weaponlessBlinkUrl
            : cfg.weaponlessBaseUrl
          : baseSrc;
      const skipErase = effectiveBaseSrc !== baseSrc;

      const [baseImg, weaponImg] = await Promise.all([
        loadImage(effectiveBaseSrc),
        loadImage(weaponIconSrc),
      ]);
      if (!baseImg || !weaponImg) return baseSrc;

      const w = baseImg.naturalWidth || baseImg.width;
      const h = baseImg.naturalHeight || baseImg.height;
      if (!w || !h) return baseSrc;

      const wCanvas = document.createElement('canvas');
      const ww = weaponImg.naturalWidth || weaponImg.width;
      const wh = weaponImg.naturalHeight || weaponImg.height;
      wCanvas.width = ww;
      wCanvas.height = wh;
      const wCtx = wCanvas.getContext('2d', { willReadFrequently: true });
      if (!wCtx) return baseSrc;
      wCtx.drawImage(weaponImg, 0, 0, ww, wh);
      const { bx, by, bw, bh } = getOpaqueBounds(wCtx, ww, wh);

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return baseSrc;
      ctx.drawImage(baseImg, 0, 0, w, h);

      const origData = ctx.getImageData(0, 0, w, h);
      const src = origData.data;
      const outData = ctx.createImageData(w, h);
      const dst = outData.data;
      dst.set(src);

      const total = w * h;
      const handSkin = new Uint8Array(total);
      const isHand = new Uint8Array(total);
      const isBlade = new Uint8Array(total);
      const bladeMask = new Uint8Array(total);

      for (const box of cfg.handBoxes) {
        const x0 = Math.max(0, Math.floor(box.xMin * w));
        const x1 = Math.min(w - 1, Math.ceil(box.xMax * w));
        const y0 = Math.max(0, Math.floor(box.yMin * h));
        const y1 = Math.min(h - 1, Math.ceil(box.yMax * h));
        for (let y = y0; y <= y1; y += 1) {
          for (let x = x0; x <= x1; x += 1) {
            const p = y * w + x;
            const i = p * 4;
            if (src[i + 3] < 40) continue;
            const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
            if (box.isHandPixel(src[i], src[i + 1], src[i + 2], lum)) {
              handSkin[p] = 1;
              isHand[p] = 1;
            }
          }
        }
      }
      for (let y = 2; y < h - 2; y += 1) {
        for (let x = 2; x < w - 2; x += 1) {
          const p = y * w + x;
          if (handSkin[p]) continue;
          const i = p * 4;
          if (src[i + 3] < 40) continue;
          const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
          if (lum < 0.28) {
            let nearHand = false;
            for (let oy = -2; oy <= 2 && !nearHand; oy += 1) {
              for (let ox = -2; ox <= 2; ox += 1) {
                if (handSkin[(y + oy) * w + (x + ox)]) {
                  nearHand = true;
                  break;
                }
              }
            }
            if (nearHand) isHand[p] = 1;
          }
        }
      }

      if (!skipErase && cfg.eraseSegments.length > 0) {
        const pxSegments = cfg.eraseSegments.map((s) => ({
          x1: s.x1 * w,
          y1: s.y1 * h,
          x2: s.x2 * w,
          y2: s.y2 * h,
          radius: s.radiusW * w,
          guardRadius: (s.guardRadiusW ?? s.radiusW) * w,
          guardEndT: s.guardEndT ?? 0,
        }));

        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            const p = y * w + x;
            if (isHand[p]) continue;
            const i = p * 4;
            if (src[i + 3] < 20) continue;

            let inSeg = false;
            for (const seg of pxSegments) {
              const { dist, t } = distToSegment(x, y, seg.x1, seg.y1, seg.x2, seg.y2);
              const maxR = t < seg.guardEndT ? seg.guardRadius : seg.radius;
              if (dist <= maxR) {
                inSeg = true;
                break;
              }
            }
            if (!inSeg) continue;

            const r = src[i];
            const g = src[i + 1];
            const b = src[i + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            if (cfg.isOriginalWeaponPixel(r, g, b, sat, lum)) {
              isBlade[p] = 1;
              bladeMask[p] = 1;
            }
          }
        }

        for (let y = 3; y < h - 3; y += 1) {
          for (let x = 3; x < w - 3; x += 1) {
            const p = y * w + x;
            if (isHand[p] || isBlade[p]) continue;
            const i = p * 4;
            if (src[i + 3] < 20) continue;
            const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
            if (lum > 0.42) continue;
            let nearBlade = false;
            for (let oy = -3; oy <= 3 && !nearBlade; oy += 1) {
              for (let ox = -3; ox <= 3; ox += 1) {
                if (isBlade[(y + oy) * w + (x + ox)]) {
                  nearBlade = true;
                  break;
                }
              }
            }
            if (nearBlade) bladeMask[p] = 1;
          }
        }

        // Dilatación extra 2px + muestreo de color puro + suavizado 3x3 sin cicatriz
        const expandedMask = new Uint8Array(bladeMask);
        for (let y = 2; y < h - 2; y += 1) {
          for (let x = 2; x < w - 2; x += 1) {
            const p = y * w + x;
            if (isHand[p] || bladeMask[p]) continue;
            let near = false;
            for (let oy = -2; oy <= 2 && !near; oy += 1) {
              for (let ox = -2; ox <= 2; ox += 1) {
                if (bladeMask[(y + oy) * w + (x + ox)]) {
                  near = true;
                  break;
                }
              }
            }
            if (near) expandedMask[p] = 1;
          }
        }

        for (let x = 0; x < w; x += 1) {
          for (let y = 0; y < h; y += 1) {
            const p = y * w + x;
            if (!expandedMask[p]) continue;

            let upD = 999;
            let upI = -1;
            for (let d = 1; d <= 42; d += 1) {
              const yy = y - d;
              if (yy < 0) {
                upD = d;
                upI = -2;
                break;
              }
              const pp = yy * w + x;
              if (!expandedMask[pp] && !isHand[pp]) {
                const safeY = Math.max(0, yy - 2);
                const safeP = safeY * w + x;
                const useP = !expandedMask[safeP] && !isHand[safeP] && src[safeP * 4 + 3] >= 20 ? safeP : pp;
                upD = d;
                upI = useP * 4;
                break;
              }
            }

            let dnD = 999;
            let dnI = -1;
            for (let d = 1; d <= 42; d += 1) {
              const yy = y + d;
              if (yy >= h) {
                dnD = d;
                dnI = -2;
                break;
              }
              const pp = yy * w + x;
              if (!expandedMask[pp] && !isHand[pp]) {
                const safeY = Math.min(h - 1, yy + 2);
                const safeP = safeY * w + x;
                const useP = !expandedMask[safeP] && !isHand[safeP] && src[safeP * 4 + 3] >= 20 ? safeP : pp;
                dnD = d;
                dnI = useP * 4;
                break;
              }
            }

            const upAlpha = upI >= 0 ? src[upI + 3] : 0;
            const dnAlpha = dnI >= 0 ? src[dnI + 3] : 0;
            const di = p * 4;

            if (upAlpha < 20 && dnAlpha < 20) {
              dst[di] = dst[di + 1] = dst[di + 2] = dst[di + 3] = 0;
            } else if (upAlpha < 20) {
              let leftOpaqueI = -1;
              for (let lx = 1; lx <= 24 && x - lx >= 0; lx += 1) {
                const lp = y * w + (x - lx);
                if (!expandedMask[lp] && !isHand[lp]) {
                  if (src[lp * 4 + 3] >= 40) leftOpaqueI = lp * 4;
                  break;
                }
              }
              let rightOpaqueI = -1;
              for (let rx = 1; rx <= 24 && x + rx < w; rx += 1) {
                const rp = y * w + (x + rx);
                if (!expandedMask[rp] && !isHand[rp]) {
                  if (src[rp * 4 + 3] >= 40) rightOpaqueI = rp * 4;
                  break;
                }
              }
              const hasSideBody = leftOpaqueI >= 0 || rightOpaqueI >= 0;
              if ((hasSideBody && dnD <= 18 && dnI >= 0) || (upD > dnD && dnI >= 0)) {
                const pickI = dnD <= 8 || leftOpaqueI < 0 ? dnI : leftOpaqueI;
                dst[di] = src[pickI];
                dst[di + 1] = src[pickI + 1];
                dst[di + 2] = src[pickI + 2];
                dst[di + 3] = src[pickI + 3];
              } else {
                dst[di] = dst[di + 1] = dst[di + 2] = dst[di + 3] = 0;
              }
            } else if (dnAlpha < 20) {
              if (dnD <= upD || upI < 0) {
                dst[di] = dst[di + 1] = dst[di + 2] = dst[di + 3] = 0;
              } else {
                dst[di] = src[upI];
                dst[di + 1] = src[upI + 1];
                dst[di + 2] = src[upI + 2];
                dst[di + 3] = src[upI + 3];
              }
            } else {
              const pick = upD <= dnD ? upI : dnI;
              dst[di] = src[pick];
              dst[di + 1] = src[pick + 1];
              dst[di + 2] = src[pick + 2];
              dst[di + 3] = src[pick + 3];
            }
          }
        }

        const smoothCopy = new Uint8ClampedArray(dst);
        for (let y = 1; y < h - 1; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const p = y * w + x;
            if (!expandedMask[p]) continue;
            const di = p * 4;
            if (smoothCopy[di + 3] < 200) continue;
            let sr = 0;
            let sg = 0;
            let sb = 0;
            let cnt = 0;
            for (let oy = -1; oy <= 1; oy += 1) {
              for (let ox = -1; ox <= 1; ox += 1) {
                const ni = ((y + oy) * w + (x + ox)) * 4;
                if (smoothCopy[ni + 3] >= 200) {
                  sr += smoothCopy[ni];
                  sg += smoothCopy[ni + 1];
                  sb += smoothCopy[ni + 2];
                  cnt += 1;
                }
              }
            }
            if (cnt > 0) {
              dst[di] = Math.round(sr / cnt);
              dst[di + 1] = Math.round(sg / cnt);
              dst[di + 2] = Math.round(sb / cnt);
            }
          }
        }

        const alphaSnap = new Uint8Array(total);
        for (let p = 0; p < total; p += 1) {
          alphaSnap[p] = dst[p * 4 + 3];
        }
        for (let y = 2; y < h - 2; y += 1) {
          for (let x = 2; x < w - 2; x += 1) {
            const p = y * w + x;
            if (!expandedMask[p] || alphaSnap[p] < 180) continue;
            let touchesTransparent = false;
            for (let oy = -2; oy <= 2 && !touchesTransparent; oy += 1) {
              for (let ox = -2; ox <= 2; ox += 1) {
                if (ox * ox + oy * oy <= 5 && alphaSnap[(y + oy) * w + (x + ox)] < 40) {
                  touchesTransparent = true;
                  break;
                }
              }
            }
            if (touchesTransparent) {
              const di = p * 4;
              dst[di] = 20;
              dst[di + 1] = 13;
              dst[di + 2] = 9;
              dst[di + 3] = 255;
            }
          }
        }

        ctx.putImageData(outData, 0, 0);
      }

      // 6. Dibujar el sprite del arma en una capa dedicada con delineado negro grueso estilo cartoon
      const weaponLayer = document.createElement('canvas');
      weaponLayer.width = w;
      weaponLayer.height = h;
      const wlCtx = weaponLayer.getContext('2d');
      if (wlCtx) {
        const nativeAngleRad = Math.atan2(-bh, bw);
        const nativeLen = Math.hypot(bw, bh) || 1;

        for (const mount of cfg.mounts) {
          const gf = mount.gripFraction ?? 0.21;
          const gx = bx + bw * gf;
          const gy = by + bh * (1 - gf);
          const targetRad = (mount.targetAngleDeg * Math.PI) / 180;
          const scale = (mount.lengthScaleW * w) / nativeLen;

          wlCtx.save();
          wlCtx.translate(mount.gripX * w, mount.gripY * h);
          wlCtx.rotate(targetRad - nativeAngleRad);
          if (mount.flipY) {
            wlCtx.scale(scale, -scale);
          } else {
            wlCtx.scale(scale, scale);
          }
          // Tamaño explícito: con ctx.scale() muchos navegadores no rasterizan SVG con drawImage de 3 argumentos
          wlCtx.drawImage(weaponImg, -gx, -gy, ww, wh);
          wlCtx.restore();
        }

        // Generar silueta sólida de tinta negra (#120B07) para el delineado cartoon del arma
        const silhouetteCanvas = document.createElement('canvas');
        silhouetteCanvas.width = w;
        silhouetteCanvas.height = h;
        const silCtx = silhouetteCanvas.getContext('2d');
        if (silCtx) {
          silCtx.drawImage(weaponLayer, 0, 0);
          silCtx.globalCompositeOperation = 'source-in';
          silCtx.fillStyle = '#120B07';
          silCtx.fillRect(0, 0, w, h);

          // Estampar contorno de ~2.4px en 12 ángulos alrededor del arma (igual que los sprites de héroe)
          const outlineR = Math.max(1.8, Math.min(3.0, w * 0.0055));
          const steps = 12;
          for (let s = 0; s < steps; s += 1) {
            const ang = (s / steps) * Math.PI * 2;
            ctx.drawImage(
              silhouetteCanvas,
              Math.cos(ang) * outlineR,
              Math.sin(ang) * outlineR
            );
          }
        }

        // Dibujar el arma nítida encima de su delineado negro
        ctx.drawImage(weaponLayer, 0, 0);
      }

      const finalData = ctx.getImageData(0, 0, w, h);
      const fdst = finalData.data;
      for (let p = 0; p < total; p += 1) {
        if (isHand[p]) {
          const i = p * 4;
          fdst[i] = src[i];
          fdst[i + 1] = src[i + 1];
          fdst[i + 2] = src[i + 2];
          fdst[i + 3] = src[i + 3];
        }
      }
      ctx.putImageData(finalData, 0, 0);

      const resultUrl = canvas.toDataURL('image/png');
      compositeCache.set(cacheKey, resultUrl);
      return resultUrl;
    } catch {
      return baseSrc;
    } finally {
      inFlightComposite.delete(cacheKey);
    }
  })();

  inFlightComposite.set(cacheKey, task);
  return task;
}

export function useDynamicEquippedWeaponSpriteState(
  baseSrc: string,
  heroId: string,
  hero: Hero | null | undefined,
  equippedWeapon?: EquipmentItem | null
): { url: string; isReady: boolean } {
  const weapon = equippedWeapon ?? hero?.equipped?.weapon ?? null;
  const weaponIcon = weapon?.icon ?? '';
  const isCompatible = weapon ? canHeroEquipWeapon(heroId, weapon).allowed : false;
  const poseKey = detectSpritePoseKey(baseSrc);
  const canSwapSprite = Boolean(
    baseSrc &&
      weaponIcon &&
      isCompatible &&
      poseKey &&
      HERO_POSE_WEAPON_CONFIGS[heroId]?.[poseKey]
  );
  const hasDragonBone = hasDragonBoneBondWeaponEquipped(hero);

  const boneTintedUrl = useDragonBoneWeaponSprite(
    baseSrc,
    heroId,
    Boolean(!canSwapSprite && hasDragonBone)
  );

  const cacheKey = canSwapSprite ? `${heroId}::${poseKey}::${baseSrc}::${weaponIcon}` : '';
  const [swappedUrl, setSwappedUrl] = useState<string | null>(() =>
    canSwapSprite ? compositeCache.get(cacheKey) ?? null : null
  );

  useEffect(() => {
    if (!canSwapSprite || !poseKey) {
      setSwappedUrl(null);
      return;
    }
    const cached = compositeCache.get(cacheKey);
    if (cached) {
      setSwappedUrl(cached);
      return;
    }
    let cancelled = false;
    setSwappedUrl(null);
    buildDynamicEquippedSpriteAsync(baseSrc, heroId, poseKey, weaponIcon).then((url) => {
      if (!cancelled) setSwappedUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [baseSrc, heroId, poseKey, weaponIcon, canSwapSprite, cacheKey]);

  if (canSwapSprite) {
    return {
      url: swappedUrl ?? baseSrc,
      isReady: swappedUrl !== null,
    };
  }
  return {
    url: boneTintedUrl,
    isReady: true,
  };
}

export function useDynamicEquippedWeaponSprite(
  baseSrc: string,
  heroId: string,
  hero: Hero | null | undefined,
  equippedWeapon?: EquipmentItem | null
): string {
  return useDynamicEquippedWeaponSpriteState(baseSrc, heroId, hero, equippedWeapon).url;
}
