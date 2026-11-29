import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type SteamParticleVariant = 'steam' | 'smoke' | 'mixed' | 'subtle';
export type SteamCookingPhase = 'drop' | 'toss' | 'cloche' | 'burst';

interface CookingSteamParticlesProps {
  active: boolean;
  variant?: SteamParticleVariant;
  phase?: SteamCookingPhase;
  originY?: number;
  spreadX?: number;
  className?: string;
  reducedMotion?: boolean;
}

interface SteamWispConfig {
  id: number;
  baseX: number;
  swayA: number;
  swayB: number;
  rise: number;
  size: number;
  duration: number;
  delay: number;
  rotateStart: number;
  rotateEnd: number;
  kind: 'steam' | 'smoke';
}

const STEAM_WISPS: SteamWispConfig[] = [
  { id: 0, baseX: -54, swayA: -14, swayB: 10, rise: 132, size: 36, duration: 1.55, delay: 0.0, rotateStart: -18, rotateEnd: 24, kind: 'smoke' },
  { id: 1, baseX: -32, swayA: 12, swayB: -14, rise: 154, size: 44, duration: 1.45, delay: 0.18, rotateStart: 12, rotateEnd: -22, kind: 'steam' },
  { id: 2, baseX: -12, swayA: -10, swayB: 16, rise: 168, size: 50, duration: 1.62, delay: 0.08, rotateStart: -10, rotateEnd: 18, kind: 'steam' },
  { id: 3, baseX: 8, swayA: 15, swayB: -11, rise: 160, size: 46, duration: 1.5, delay: 0.34, rotateStart: 16, rotateEnd: -20, kind: 'smoke' },
  { id: 4, baseX: 28, swayA: -13, swayB: 12, rise: 148, size: 42, duration: 1.4, delay: 0.24, rotateStart: -14, rotateEnd: 26, kind: 'steam' },
  { id: 5, baseX: 52, swayA: 14, swayB: -12, rise: 128, size: 34, duration: 1.58, delay: 0.42, rotateStart: 8, rotateEnd: -28, kind: 'smoke' },
  { id: 6, baseX: -42, swayA: 11, swayB: -13, rise: 142, size: 38, duration: 1.72, delay: 0.62, rotateStart: -22, rotateEnd: 14, kind: 'steam' },
  { id: 7, baseX: -4, swayA: -16, swayB: 14, rise: 174, size: 52, duration: 1.66, delay: 0.78, rotateStart: 6, rotateEnd: -16, kind: 'steam' },
  { id: 8, baseX: 20, swayA: 12, swayB: -15, rise: 152, size: 40, duration: 1.6, delay: 0.54, rotateStart: -16, rotateEnd: 20, kind: 'smoke' },
  { id: 9, baseX: 40, swayA: -11, swayB: 13, rise: 136, size: 36, duration: 1.68, delay: 0.88, rotateStart: 14, rotateEnd: -24, kind: 'steam' },
];

const MICRO_TENDRILS = [
  { id: 0, baseX: -24, drift: -22, rise: 118, width: 18, height: 28, duration: 1.18, delay: 0.12 },
  { id: 1, baseX: -4, drift: 16, rise: 134, width: 20, height: 32, duration: 1.24, delay: 0.36 },
  { id: 2, baseX: 18, drift: -14, rise: 126, width: 18, height: 30, duration: 1.15, delay: 0.58 },
  { id: 3, baseX: 34, drift: 20, rise: 112, width: 16, height: 26, duration: 1.28, delay: 0.22 },
];

export const CookingSteamParticles: React.FC<CookingSteamParticlesProps> = ({
  active,
  variant = 'mixed',
  phase = 'toss',
  originY = 8,
  spreadX = 1,
  className = '',
  reducedMotion = false,
}) => {
  if (reducedMotion) return null;

  const isBurst = phase === 'burst';
  const phaseOpacityFactor =
    phase === 'toss' ? 1 : phase === 'cloche' ? 0.74 : phase === 'drop' ? 0.54 : 0.45;
  const variantOpacityFactor = variant === 'subtle' ? 0.42 : 1;
  const basePeakOpacity = phaseOpacityFactor * variantOpacityFactor;
  const speedFactor = phase === 'toss' ? 0.88 : phase === 'cloche' ? 1.05 : 1.0;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="cooking-steam-emitter"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: 'easeOut' } }}
          className={`pointer-events-none absolute inset-0 flex items-center justify-center ${className}`}
        >
          {STEAM_WISPS.map((wisp) => {
            const renderAsSmoke =
              variant === 'smoke' || (variant === 'mixed' && wisp.kind === 'smoke');
            const x0 = wisp.baseX * spreadX;
            const x1 = x0 + wisp.swayA * (isBurst ? 1.55 : 1);
            const x2 = x0 + wisp.swayB * (isBurst ? 1.65 : 1);
            const x3 = x0 + wisp.swayA * (isBurst ? 1.9 : 0.65);

            const y0 = originY + (wisp.kind === 'smoke' ? 4 : 0);
            const yEnd = originY - wisp.rise * (phase === 'drop' ? 0.78 : isBurst ? 1.15 : 1);
            const peakOpacity = Math.min(0.82, (renderAsSmoke ? 0.56 : 0.68) * basePeakOpacity);

            return (
              <motion.div
                key={`wisp-${wisp.id}`}
                initial={{
                  x: x0,
                  y: y0,
                  scale: 0.3,
                  opacity: 0,
                  rotate: wisp.rotateStart,
                }}
                animate={{
                  x: [x0, x1, x2, x3],
                  y: [y0, y0 - wisp.rise * 0.32, y0 - wisp.rise * 0.68, yEnd],
                  scale: isBurst ? [0.4, 1.1, 1.55, 1.85] : [0.3, 0.84, 1.28, 1.58],
                  opacity: [0, peakOpacity, peakOpacity * 0.62, 0],
                  rotate: [wisp.rotateStart, wisp.rotateEnd],
                }}
                transition={{
                  duration: isBurst ? 0.68 : wisp.duration * speedFactor,
                  delay: isBurst ? wisp.delay * 0.25 : wisp.delay,
                  repeat: isBurst ? 0 : Infinity,
                  repeatType: 'loop',
                  ease: 'easeOut',
                }}
                style={{
                  width: wisp.size,
                  height: wisp.size * 0.92,
                  willChange: 'transform, opacity',
                  background: renderAsSmoke
                    ? 'radial-gradient(ellipse at 50% 45%, rgba(231,229,228,0.58) 0%, rgba(168,162,158,0.28) 46%, rgba(120,113,108,0.08) 68%, transparent 78%)'
                    : 'radial-gradient(ellipse at 50% 45%, rgba(255,251,235,0.78) 0%, rgba(254,243,199,0.34) 48%, rgba(253,230,138,0.08) 68%, transparent 78%)',
                }}
                className="absolute rounded-full"
              />
            );
          })}

          {variant !== 'subtle' &&
            !isBurst &&
            MICRO_TENDRILS.map((tendril) => {
              const x0 = tendril.baseX * spreadX;
              const peakOpacity = Math.min(0.75, 0.55 * basePeakOpacity);
              return (
                <motion.span
                  key={`tendril-${tendril.id}`}
                  initial={{
                    x: x0,
                    y: originY - 2,
                    scaleX: 0.6,
                    scaleY: 0.45,
                    opacity: 0,
                  }}
                  animate={{
                    x: [x0, x0 + tendril.drift * 0.6, x0 - tendril.drift * 0.45, x0 + tendril.drift],
                    y: [originY - 2, originY - tendril.rise * 0.45, originY - tendril.rise],
                    scaleX: [0.6, 1.15, 1.5],
                    scaleY: [0.45, 1.2, 0.95],
                    opacity: [0, peakOpacity, 0],
                  }}
                  transition={{
                    duration: tendril.duration * speedFactor,
                    delay: tendril.delay,
                    repeat: Infinity,
                    repeatType: 'loop',
                    ease: 'easeOut',
                  }}
                  style={{
                    width: tendril.width,
                    height: tendril.height,
                    willChange: 'transform, opacity',
                    background:
                      'radial-gradient(ellipse at center, rgba(255,251,235,0.72) 0%, rgba(254,243,199,0.22) 55%, transparent 78%)',
                  }}
                  className="absolute rounded-full"
                />
              );
            })}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
