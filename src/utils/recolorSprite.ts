import { useEffect, useState } from 'react';

const recoloredCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Remaps cyan/white spirit sprites into a rich red-to-orange fire palette
 * without white washout, preserving the original alpha channel and swirl contrast.
 */
function mapIntensityToFireRgb(s: number): [number, number, number] {
  if (s < 0.35) {
    const t = s / 0.35;
    return [
      Math.round(lerp(196, 236, t)),
      Math.round(lerp(18, 48, t)),
      Math.round(lerp(16, 12, t)),
    ];
  }
  if (s < 0.7) {
    const t = (s - 0.35) / 0.35;
    return [
      Math.round(lerp(236, 255, t)),
      Math.round(lerp(48, 108, t)),
      Math.round(lerp(12, 10, t)),
    ];
  }
  const t = (s - 0.7) / 0.3;
  return [
    255,
    Math.round(lerp(108, 166, t)),
    Math.round(lerp(10, 26, t)),
  ];
}

export function getCachedFireSprite(src: string): string | null {
  return recoloredCache.get(src) ?? null;
}

export function preloadFireSprite(src: string): Promise<string> {
  const cached = recoloredCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightCache.get(src);
  if (existing) return existing;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(src);
  }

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
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a === 0) continue;

          const r = data[i] / 255;
          const g = data[i + 1] / 255;
          const b = data[i + 2] / 255;
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          const minCh = Math.min(r, g, b);
          const rawIntensity = 0.35 * lum + 0.65 * minCh;
          const s = Math.max(0, Math.min(1, (rawIntensity - 0.32) / 0.68));

          const [nr, ng, nb] = mapIntensityToFireRgb(s);
          data[i] = nr;
          data[i + 1] = ng;
          data[i + 2] = nb;
        }

        ctx.putImageData(imgData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        recoloredCache.set(src, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  inFlightCache.set(src, promise);
  return promise;
}

export function useRecoloredFireSprite(src: string, enabled: boolean): { src: string; isRecolored: boolean } {
  const [resolved, setResolved] = useState<string | null>(() =>
    enabled ? getCachedFireSprite(src) : null
  );

  useEffect(() => {
    if (!enabled) {
      setResolved(null);
      return;
    }
    const cached = getCachedFireSprite(src);
    if (cached) {
      setResolved(cached);
      return;
    }
    let cancelled = false;
    void preloadFireSprite(src).then((out) => {
      if (!cancelled && out !== src) {
        setResolved(out);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src, enabled]);

  if (!enabled) {
    return { src, isRecolored: false };
  }
  return resolved ? { src: resolved, isRecolored: true } : { src, isRecolored: false };
}

const iceCrestCache = new Map<string, string>();
const iceCrestInFlight = new Map<string, Promise<string>>();

export function preloadIceCrestSprite(src: string): Promise<string> {
  const cached = iceCrestCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = iceCrestInFlight.get(src);
  if (existing) return existing;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(src);
  }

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
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Sample guaranteed inner-circle white background pixel
        const bgIdx = (Math.round(h * 0.5) * w + Math.round(w * 0.22)) * 4;
        const bgR = data[bgIdx] ?? 244;
        const bgG = data[bgIdx + 1] ?? 245;
        const bgB = data[bgIdx + 2] ?? 244;

        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.min(w, h) * 0.365;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const dist = Math.hypot(x - cx, y - cy);
            if (dist >= maxR) {
              data[idx + 3] = 0;
              continue;
            }

            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            const bgDiff = Math.max(Math.abs(r - bgR), Math.abs(g - bgG), Math.abs(b - bgB));
            const chroma = Math.max(0, (g + b) * 0.5 - r);
            const signal = Math.max(bgDiff, chroma * 1.15);

            if (signal <= 7) {
              data[idx + 3] = 0;
              continue;
            }

            const alphaFactor = Math.min(1, (signal - 7) / 9);
            const edgeT = Math.max(0, Math.min(1, (204 - r) / 46));

            data[idx] = Math.round(lerp(188, 10, edgeT));
            data[idx + 1] = Math.round(lerp(234, 72, edgeT));
            data[idx + 2] = Math.round(lerp(255, 112, edgeT));
            data[idx + 3] = Math.round(255 * alphaFactor);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        iceCrestCache.set(src, outUrl);
        resolve(outUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  iceCrestInFlight.set(src, promise);
  return promise;
}

export function useIceCrestSprite(src: string, enabled: boolean): { src: string; isProcessed: boolean } {
  const [resolved, setResolved] = useState<string | null>(() =>
    enabled ? iceCrestCache.get(src) ?? null : null
  );

  useEffect(() => {
    if (!enabled) return;
    const cached = iceCrestCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }
    let cancelled = false;
    void preloadIceCrestSprite(src).then((out) => {
      if (!cancelled && out !== src) {
        setResolved(out);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src, enabled]);

  if (!enabled) return { src, isProcessed: false };
  return resolved ? { src: resolved, isProcessed: true } : { src, isProcessed: false };
}
