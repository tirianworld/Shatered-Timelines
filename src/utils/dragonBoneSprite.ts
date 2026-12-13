import { useEffect, useState } from 'react';
import { DRAGON_BONE_HERO_IDS } from '../data/heroBondWeapons';

const processedCache = new Map<string, string>();
const inFlightPromises = new Map<string, Promise<string>>();

/** Ruido determinista suave para veta fibrosa y micro-fisuras de hueso de dragón */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function boneGrainTexture(x: number, y: number): number {
  // Veta fibrosa alargada + porosidad fina de hueso tallado
  const streak = valueNoise2D(x * 0.14, y * 0.045);
  const fine = valueNoise2D(x * 0.34, y * 0.34);
  const crackRaw = Math.abs(valueNoise2D(x * 0.08 + 11.3, y * 0.08 + 5.7) - 0.5);
  const microCrack = crackRaw < 0.022 ? -0.18 : 0;
  return (streak * 0.65 + fine * 0.35 - 0.5) * 0.32 + microCrack;
}

/**
 * Devuelve un peso [0..1] indicando si el píxel pertenece al arma metálica/gris del héroe
 * (preservando cara, ropa, capa, barba y contornos negros de tinta).
 */
function getWeaponPixelWeight(
  heroId: string,
  r: number,
  g: number,
  b: number,
  xNorm: number,
  yNorm: number
): number {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

  // Nunca tocar contornos negros de tinta ni zonas casi negras
  if (lum < 0.16) return 0;

  if (heroId === 'arlem_diaz') {
    // Estoque de Arlem: acero gris-azulado frío (b >= r - 4, baja saturación).
    // Su capa es crema cálida (r > b + 14), su túnica es turquesa saturado (sat > 0.45), botas rojas, piel naranja.
    if (r - b > 8) return 0;
    if (sat > 0.34) return 0;
    if (lum < 0.24 || lum > 0.92) return 0;
    // Evitar el blanco puro de los ojos en la zona de la cabeza
    if (yNorm < 0.16 && xNorm > 0.38 && xNorm < 0.62 && lum > 0.82) return 0;
    return 1;
  }

  if (heroId === 'edacorn') {
    // Dagas gemelas de Edacorn: acero plateado claro y neutro (sat muy baja, lum media-alta).
    // Su armadura es ciruela/carbón oscuro (lum < 0.36 o r > b + 6).
    if (sat > 0.16) return 0;
    if (r - b > 7) return 0;
    if (lum < 0.39 || lum > 0.9) return 0;
    return 1;
  }

  if (heroId === 'pepe_loux') {
    // Hacha de Pepe Loux: hoja de acero gris-azulado claro (lum 0.34..0.90, b >= r - 4).
    // Su armadura es carbón oscuro (lum < 0.30), su barba es crema cálida (r > b + 18), capa roja.
    if (r - b > 6) return 0;
    if (sat > 0.26) return 0;
    if (lum < 0.34 || lum > 0.9) return 0;
    // Evitar brillos muy altos del casco en el tercio superior
    if (yNorm < 0.26 && lum < 0.52) return 0;
    return 1;
  }

  if (heroId === 'chispo_deez') {
    // Martillo de guerra de Chispo Deez: gris-piedra neutro en el costado del martillo (xNorm < 0.44).
    // Evita recolorear la armadura gris del pecho/piernas o las alas blancas del casco.
    if (xNorm > 0.44 || yNorm < 0.13) return 0;
    if (sat > 0.24) return 0;
    if (lum < 0.24 || lum > 0.82) return 0;
    return 1;
  }

  if (heroId === 'magordito') {
    // Guantelete / brazo escamado gigante de Magordito: gris pizarra frío (sat < 0.24, b >= r - 6).
    // Su túnica es negra (lum < 0.12), piel rojiza (r > b + 35), ojos cian (g > r + 35), calavera crema (r > b + 20).
    if (r - b > 8) return 0;
    if (g - r > 22) return 0;
    if (sat > 0.26) return 0;
    if (lum < 0.17 || lum > 0.72) return 0;
    return 1;
  }

  return 0;
}

/** Convierte luminancia metálica + grano orgánico en color marfil/hueso de dragón tallado */
function mapLuminanceToDragonBone(lum: number, grain: number): [number, number, number] {
  // Comprimimos suavemente a una curva ósea rica: sombras sepia-marfil y crestas marfil hueso
  const t = Math.max(0, Math.min(1, lum * 1.08 + 0.08 + grain));
  // Gradiente de 3 paradas: hueso sombreado (118,98,70) -> hueso medio (216,198,160) -> marfil claro (250,242,218)
  let r: number;
  let g: number;
  let b: number;
  if (t < 0.55) {
    const k = t / 0.55;
    r = 118 + (216 - 118) * k;
    g = 98 + (198 - 98) * k;
    b = 70 + (160 - 70) * k;
  } else {
    const k = (t - 0.55) / 0.45;
    r = 216 + (250 - 216) * k;
    g = 198 + (242 - 198) * k;
    b = 160 + (218 - 160) * k;
  }
  return [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b))),
  ];
}

function buildDragonBoneSpriteAsync(src: string, heroId: string): Promise<string> {
  const cacheKey = `${heroId}::${src}`;
  const cached = processedCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightPromises.get(cacheKey);
  if (existing) return existing;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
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
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let y = 0; y < h; y += 1) {
          const yNorm = y / h;
          for (let x = 0; x < w; x += 1) {
            const idx = (y * w + x) * 4;
            const a = data[idx + 3];
            if (a < 24) continue;

            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const weight = getWeaponPixelWeight(heroId, r, g, b, x / w, yNorm);
            if (weight <= 0) continue;

            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            const grain = boneGrainTexture(x, y);
            const [br, bg, bb] = mapLuminanceToDragonBone(lum, grain);

            data[idx] = Math.round(r * (1 - weight) + br * weight);
            data[idx + 1] = Math.round(g * (1 - weight) + bg * weight);
            data[idx + 2] = Math.round(b * (1 - weight) + bb * weight);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        processedCache.set(cacheKey, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(src);
      } finally {
        inFlightPromises.delete(cacheKey);
      }
    };
    img.onerror = () => {
      inFlightPromises.delete(cacheKey);
      resolve(src);
    };
    img.src = src;
  });

  inFlightPromises.set(cacheKey, promise);
  return promise;
}

/**
 * Recolorea y texturiza únicamente el arma del sprite de combate a Hueso de Dragón
 * cuando el héroe lleva equipada su Arma de Afinidad Nv.10.
 */
export function useDragonBoneWeaponSprite(
  src: string,
  heroId: string,
  enabled: boolean
): string {
  const isEligible = Boolean(enabled && src && DRAGON_BONE_HERO_IDS.has(heroId));
  const cacheKey = isEligible ? `${heroId}::${src}` : '';
  const [resolvedUrl, setResolvedUrl] = useState<string>(() =>
    isEligible ? processedCache.get(cacheKey) ?? src : src
  );

  useEffect(() => {
    if (!isEligible) {
      setResolvedUrl(src);
      return;
    }
    const cached = processedCache.get(cacheKey);
    if (cached) {
      setResolvedUrl(cached);
      return;
    }
    let cancelled = false;
    setResolvedUrl(src);
    buildDragonBoneSpriteAsync(src, heroId).then((url) => {
      if (!cancelled) setResolvedUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [src, heroId, isEligible, cacheKey]);

  return isEligible ? resolvedUrl : src;
}
