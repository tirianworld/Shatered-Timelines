/**
 * Mobile-aware DPR cap for WebGL2 / Canvas 2D VFX & shader overlays.
 * On high-DPI Android phones (DPR 2.6-3.5), rendering full-screen particle/shader
 * canvases at DPR 2 shades 4x as many pixels per frame and causes frame drops.
 * Capping mobile VFX canvases at 1.25x cuts GPU fill-rate by ~2.56x while keeping
 * glowing trails, particles, and shaders visually identical at locked 60fps.
 */
const isTouchMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  try {
    return Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  } catch {
    return false;
  }
};

let cachedIsMobile: boolean | null = null;

export const isMobileGpu = (): boolean => {
  if (cachedIsMobile === null) {
    cachedIsMobile = isTouchMobileDevice();
  }
  return cachedIsMobile;
};

export const getVfxCanvasDpr = (maxDesktop = 2, maxMobile = 1.25): number => {
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio || 1;
  return Math.min(raw, isMobileGpu() ? maxMobile : maxDesktop);
};
