import { useEffect, useState } from 'react';

export type PotionVesselKind =
  | 'pocion_redonda'
  | 'tonico_hoja'
  | 'elixir_reloj'
  | 'caliz_astral'
  | 'pergamino_runa'
  | 'talismán_runa'
  | 'aceite_daga'
  | 'aceite_cuero'
  | 'veneno_calavera';

export const POTION_VESSEL_SPRITES: Record<PotionVesselKind, string> = {
  pocion_redonda: '/src/assets/images/potion_cat_pociones.webp',
  tonico_hoja: '/src/assets/images/potion_res_tonic_round_1795627302098.jpg',
  elixir_reloj: '/src/assets/images/potion_res_elixir_tall_1795627300183.jpg',
  caliz_astral: '/src/assets/images/potion_res_astral_chalice_1795627303497.jpg',
  pergamino_runa: '/src/assets/images/potion_cat_encantamientos.webp',
  talismán_runa: '/src/assets/images/potion_res_rune_tablet_1795627302389.jpg',
  aceite_daga: '/src/assets/images/potion_cat_aceites.webp',
  aceite_cuero: '/src/assets/images/potion_res_oil_flask_1795627303239.jpg',
  veneno_calavera: '/src/assets/images/potion_res_venom_skull_1795627302017.jpg',
};

export interface PotionRgb {
  r: number;
  g: number;
  b: number;
}

const MATERIAL_PIGMENTS: Record<string, PotionRgb & { weight: number }> = {
  frost_lotus: { r: 72, g: 204, b: 252, weight: 1.55 },
  silverleaf: { r: 88, g: 218, b: 158, weight: 1.45 },
  kingsblood: { r: 224, g: 36, b: 64, weight: 1.75 },
  nether_wart: { r: 192, g: 32, b: 102, weight: 1.5 },
  blaze_powder: { r: 252, g: 132, b: 22, weight: 1.7 },
  magma_cream: { r: 242, g: 76, b: 28, weight: 1.65 },
  ghast_tear: { r: 192, g: 240, b: 255, weight: 1.25 },
  fermented_eye: { r: 146, g: 224, b: 42, weight: 1.75 },
  glowstone_dust: { r: 252, g: 208, b: 48, weight: 1.5 },
  moon_dew: { r: 86, g: 158, b: 252, weight: 1.6 },
  primordial_resin: { r: 245, g: 168, b: 32, weight: 1.55 },
  astral_core: { r: 194, g: 76, b: 252, weight: 1.85 },
  crystal_vial: { r: 136, g: 214, b: 246, weight: 0.45 },
  glistering_melon: { r: 248, g: 98, b: 118, weight: 1.5 },
  dragon_breath: { r: 168, g: 52, b: 235, weight: 1.8 },
};

const ELEMENT_ACCENTS: Record<string, PotionRgb> = {
  Natural: { r: 64, g: 220, b: 130 },
  Divino: { r: 255, g: 214, b: 84 },
  Arcano: { r: 78, g: 192, b: 255 },
  Profano: { r: 204, g: 72, b: 236 },
};

export interface ParsedPotionSpriteSpec {
  fallbackSrc: string;
  materialKeys: string[];
  vessel: PotionVesselKind;
  element: string;
  stars: number;
}

interface TrimmedBitmap {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

const OUTPUT_SIZE = 224;
const composedPotionCache = new Map<string, string>();
const composedPotionInFlight = new Map<string, Promise<string>>();
const baseVesselCache = new Map<string, Promise<TrimmedBitmap | null>>();

function setBoundedCache<K, V>(map: Map<K, V>, key: K, value: V, max: number): void {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= max) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

export function normalizePotionMaterialKey(iconOrId: string): string {
  const lower = iconOrId.toLowerCase();
  for (const key of Object.keys(MATERIAL_PIGMENTS)) {
    if (lower.includes(key)) return key;
  }
  return lower.replace(/[^a-z0-9_]/g, '').slice(0, 16) || 'crystal_vial';
}

export function buildPotionSpriteSrc(params: {
  vessel: PotionVesselKind;
  materialKeys: string[];
  element: string;
  stars: number;
}): string {
  const base = POTION_VESSEL_SPRITES[params.vessel] || POTION_VESSEL_SPRITES.pocion_redonda;
  const sortedKeys = [...params.materialKeys].sort().join('__');
  const qs = new URLSearchParams({
    potion: sortedKeys,
    vessel: params.vessel,
    el: params.element,
    stars: String(params.stars),
  });
  return `${base}#${qs.toString()}`;
}

export function parsePotionSpriteSrc(src: string | undefined): ParsedPotionSpriteSpec | null {
  if (!src || !src.includes('#potion=')) return null;
  const hashIdx = src.indexOf('#');
  if (hashIdx === -1) return null;
  const fallbackSrc = src.slice(0, hashIdx);
  const params = new URLSearchParams(src.slice(hashIdx + 1));
  const rawMats = params.get('potion') || '';
  const materialKeys = rawMats
    .split('__')
    .map((s) => s.trim())
    .filter(Boolean);
  if (materialKeys.length === 0) return null;

  const vesselParam = (params.get('vessel') || 'pocion_redonda') as PotionVesselKind;
  const vessel: PotionVesselKind = POTION_VESSEL_SPRITES[vesselParam]
    ? vesselParam
    : 'pocion_redonda';

  return {
    fallbackSrc,
    materialKeys,
    vessel,
    element: params.get('el') || 'Natural',
    stars: Math.max(1, Math.min(5, Number(params.get('stars')) || 3)),
  };
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function createSeededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  return r > 224 && g > 224 && b > 224 && Math.max(r, g, b) - Math.min(r, g, b) < 28;
}

function stripWhiteBackgroundAndTrim(canvas: HTMLCanvasElement, isJpg: boolean): TrimmedBitmap {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, w, h };

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  if (isJpg) {
    const visited = new Uint8Array(w * h);
    const stack: number[] = [];

    const enqueue = (x: number, y: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (!isWhiteBgPixel(data[p], data[p + 1], data[p + 2])) return;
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

    // Soften 1px white edge fringe
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (visited[idx]) continue;
        if (!visited[idx - 1] && !visited[idx + 1] && !visited[idx - w] && !visited[idx + w]) {
          continue;
        }
        const p = idx * 4;
        const minC = Math.min(data[p], data[p + 1], data[p + 2]);
        if (minC > 190) {
          data[p + 3] = Math.round(data[p + 3] * Math.max(0.12, (255 - minC) / 65));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return { canvas, w, h };

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const outCtx = out.getContext('2d');
  if (!outCtx) return { canvas, w, h };
  outCtx.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return { canvas: out, w: tw, h: th };
}

function loadCleanVesselBitmap(src: string): Promise<TrimmedBitmap | null> {
  const cached = baseVesselCache.get(src);
  if (cached) return cached;

  const job = new Promise<TrimmedBitmap | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }
        // Normalize source size to ~256px max side for fast, crisp pixel operations
        const scale = Math.min(1, 256 / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        const isJpg = /\.jpe?g(\?|$)/i.test(src);
        resolve(stripWhiteBackgroundAndTrim(canvas, isJpg));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

  setBoundedCache(baseVesselCache, src, job, 16);
  return job;
}

function computePotionPigment(materialKeys: string[], element: string): {
  primary: PotionRgb;
  secondary: PotionRgb;
} {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumW = 0;

  const colors: PotionRgb[] = [];
  for (const key of materialKeys) {
    const pig = MATERIAL_PIGMENTS[key];
    if (!pig) continue;
    colors.push(pig);
    sumR += pig.r * pig.weight;
    sumG += pig.g * pig.weight;
    sumB += pig.b * pig.weight;
    sumW += pig.weight;
  }

  const elAccent = ELEMENT_ACCENTS[element] ?? ELEMENT_ACCENTS.Natural;
  if (sumW <= 0) {
    return { primary: elAccent, secondary: elAccent };
  }

  const primary = {
    r: clampByte(sumR / sumW),
    g: clampByte(sumG / sumW),
    b: clampByte(sumB / sumW),
  };

  // Blend slightly with element accent for secondary sparkle & rim glow
  const lastColor = colors[colors.length - 1] ?? elAccent;
  const secondary = {
    r: clampByte(lastColor.r * 0.65 + elAccent.r * 0.35),
    g: clampByte(lastColor.g * 0.65 + elAccent.g * 0.35),
    b: clampByte(lastColor.b * 0.65 + elAccent.b * 0.35),
  };

  return { primary, secondary };
}

function isLiquidOrRunePixel(
  vessel: PotionVesselKind,
  u: number,
  v: number,
  r: number,
  g: number,
  b: number
): boolean {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const sat = mx - mn;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  // Never overwrite dark comic ink outlines or pure specular glare
  if (lum < 56 || (lum > 244 && sat < 24)) return false;

  switch (vessel) {
    case 'elixir_reloj':
      return v > 0.36 && b > r + 14 && sat > 32;
    case 'veneno_calavera':
      return v > 0.38 && g > r + 14 && g > b + 12 && sat > 38;
    case 'tonico_hoja': {
      const isLeafCharm = u > 0.54 && v < 0.65 && g > r * 0.9;
      if (isLeafCharm) return false;
      return v > 0.36 && r > b + 36 && sat > 45;
    }
    case 'talismán_runa':
      return b > r + 24 && g > r + 18 && sat > 55;
    case 'aceite_cuero':
      return v > 0.40 && r > b + 38 && sat > 45;
    case 'caliz_astral':
      return v > 0.39 && r > g + 18 && b > g + 16 && sat > 36;
    case 'pocion_redonda':
      return v > 0.41 && r > g + 28 && r > b + 28 && sat > 44;
    case 'pergamino_runa':
      return b > r + 18 && sat > 40;
    case 'aceite_daga':
      return v > 0.34 && ((g > b + 24 && sat > 36) || (r > b + 36 && g > b + 24));
    default:
      return false;
  }
}

function recolorVesselLiquid(
  bmp: TrimmedBitmap,
  vessel: PotionVesselKind,
  pigment: PotionRgb,
  strength: number
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = bmp.w;
  out.height = bmp.h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return bmp.canvas;

  ctx.drawImage(bmp.canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, bmp.w, bmp.h);
  const data = imgData.data;

  const tr = pigment.r;
  const tg = pigment.g;
  const tb = pigment.b;
  const tLum = Math.max(24, 0.299 * tr + 0.587 * tg + 0.114 * tb);
  const maxChan = Math.max(tr, tg, tb, 1);

  for (let y = 0; y < bmp.h; y++) {
    const v = y / bmp.h;
    for (let x = 0; x < bmp.w; x++) {
      const i = (y * bmp.w + x) * 4;
      if (data[i + 3] < 25) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const u = x / bmp.w;

      if (!isLiquidOrRunePixel(vessel, u, v, r, g, b)) continue;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const lNorm = lum / 255;
      const mappedLum = lum * 0.58 + tLum * (0.48 + 0.62 * lNorm) * 0.42;
      const scale = mappedLum / tLum;

      let tintR: number;
      let tintG: number;
      let tintB: number;
      if (scale * maxChan > 255) {
        const k = 255 / maxChan;
        const wLift = Math.min(0.7, ((scale - k) * tLum) / 255);
        tintR = tr * k + (255 - tr * k) * wLift;
        tintG = tg * k + (255 - tg * k) * wLift;
        tintB = tb * k + (255 - tb * k) * wLift;
      } else {
        tintR = tr * scale;
        tintG = tg * scale;
        tintB = tb * scale;
      }

      const highlightFade = lum > 228 ? 0.48 : 1.0;
      const eff = strength * highlightFade;

      data[i] = clampByte(r * (1 - eff) + tintR * eff);
      data[i + 1] = clampByte(g * (1 - eff) + tintG * eff);
      data[i + 2] = clampByte(b * (1 - eff) + tintB * eff);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

async function renderPotionSpriteDataUrl(spec: ParsedPotionSpriteSpec): Promise<string> {
  const baseSrc = POTION_VESSEL_SPRITES[spec.vessel];
  const bmp = await loadCleanVesselBitmap(baseSrc);
  if (!bmp) return spec.fallbackSrc;

  const { primary, secondary } = computePotionPigment(spec.materialKeys, spec.element);
  const recolored = recolorVesselLiquid(bmp, spec.vessel, primary, 0.88);

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return spec.fallbackSrc;

  const cx = OUTPUT_SIZE / 2;
  const cy = OUTPUT_SIZE / 2;

  // Soft alchemical aura behind the flask/rune proportional to rarity & ingredients
  const auraAlpha = spec.stars >= 5 ? 0.44 : spec.stars >= 4 ? 0.32 : 0.2;
  const grad = ctx.createRadialGradient(cx, cy + 6, 10, cx, cy + 6, OUTPUT_SIZE * 0.44);
  grad.addColorStop(0, `rgba(${primary.r}, ${primary.g}, ${primary.b}, ${auraAlpha})`);
  grad.addColorStop(0.55, `rgba(${secondary.r}, ${secondary.g}, ${secondary.b}, ${auraAlpha * 0.45})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  // Draw the recolored vessel centered with breathing room for glow & motes
  const maxDraw = OUTPUT_SIZE * 0.86;
  const scale = Math.min(maxDraw / bmp.w, maxDraw / bmp.h);
  const dw = bmp.w * scale;
  const dh = bmp.h * scale;
  ctx.save();
  ctx.shadowColor = `rgba(${primary.r}, ${primary.g}, ${primary.b}, 0.55)`;
  ctx.shadowBlur = spec.stars >= 4 ? 12 : 6;
  ctx.drawImage(recolored, (OUTPUT_SIZE - dw) / 2, (OUTPUT_SIZE - dh) / 2, dw, dh);
  ctx.restore();

  // Add subtle deterministic alchemical sparkles / motes unique to the combo
  const rng = createSeededRandom(`${spec.vessel}:${spec.materialKeys.join('__')}:${spec.element}`);
  const moteCount = spec.stars >= 4 ? 7 : 4;
  for (let i = 0; i < moteCount; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = OUTPUT_SIZE * (0.24 + rng() * 0.19);
    const mx = cx + Math.cos(angle) * dist;
    const my = cy + Math.sin(angle) * dist;
    const radius = 1.8 + rng() * 2.2;
    const col = i % 2 === 0 ? primary : secondary;

    ctx.save();
    ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, 0.9)`;
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(mx, my, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  try {
    const webp = canvas.toDataURL('image/webp', 0.9);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/png');
  } catch {
    return spec.fallbackSrc;
  }
}

export function getPotionSpriteCacheKey(spec: ParsedPotionSpriteSpec): string {
  return `p1:${spec.vessel}:${spec.element}:${spec.stars}:${[...spec.materialKeys].sort().join('__')}`;
}

export function composePotionSprite(src: string): Promise<string> {
  const spec = parsePotionSpriteSrc(src);
  if (!spec) return Promise.resolve(src);

  const cacheKey = getPotionSpriteCacheKey(spec);
  const cached = composedPotionCache.get(cacheKey);
  if (cached) {
    setBoundedCache(composedPotionCache, cacheKey, cached, 120);
    return Promise.resolve(cached);
  }

  const pending = composedPotionInFlight.get(cacheKey);
  if (pending) return pending;

  const job = renderPotionSpriteDataUrl(spec)
    .then((url) => {
      setBoundedCache(composedPotionCache, cacheKey, url, 120);
      return url;
    })
    .catch(() => spec.fallbackSrc)
    .finally(() => {
      composedPotionInFlight.delete(cacheKey);
    });

  composedPotionInFlight.set(cacheKey, job);
  return job;
}

export function usePotionSpriteUrl(src: string | undefined): string {
  const safeSrc = src || '';
  const spec = parsePotionSpriteSrc(safeSrc);
  const cacheKey = spec ? getPotionSpriteCacheKey(spec) : null;

  const [resolved, setResolved] = useState<string>(() => {
    if (!spec || !cacheKey) return safeSrc;
    return composedPotionCache.get(cacheKey) || spec.fallbackSrc;
  });

  useEffect(() => {
    if (!spec || !cacheKey) {
      setResolved(safeSrc);
      return;
    }
    const cached = composedPotionCache.get(cacheKey);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    setResolved(spec.fallbackSrc);
    composePotionSprite(safeSrc).then((out) => {
      if (active) setResolved(out);
    });
    return () => {
      active = false;
    };
  }, [safeSrc, cacheKey]);

  return resolved;
}
