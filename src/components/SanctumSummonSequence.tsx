import React, { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'motion/react';
import { SanctumShaderCanvas } from './SanctumShaderCanvas';
import { sound } from '../services/soundService';
import sanctumGateChamberImg from '../assets/images/sanctum_gate_chamber_1795780370738.jpg';
import sanctumSpiritOrbImg from '../assets/images/sanctum_spirit_orb_alpha.webp';
import sanctumPortalCoreImg from '../assets/images/sanctum_portal_core_alpha.webp';
import sanctumMandalaRingImg from '../assets/images/sanctum_mandala_ring_alpha.webp';
import sanctumHeroRevealBgImg from '../assets/images/sanctum_hero_reveal_bg_1795780376278.jpg';
import { preloadFireSprite, useRecoloredFireSprite } from '../utils/recolorSprite';

void preloadFireSprite(sanctumSpiritOrbImg);
void preloadFireSprite(sanctumPortalCoreImg);

export type SanctumPullRarity = 'R' | 'SR' | 'SSR' | 'UR';
type CenterCorePhase = 'idle' | 'charging' | 'burst';

/** Posiciones exactas (%) de los 11 huecos exteriores sobre sanctum_gate_chamber (768x1376), sin luz en el centro. */
export const SANCTUM_ORB_SLOTS: ReadonlyArray<{ id: number; xPct: number; yPct: number; sizePct: number }> = [
  { id: 0, xPct: 50.35, yPct: 25.85, sizePct: 12.4 },  // 12:00 (cúspide superior)
  { id: 1, xPct: 62.89, yPct: 27.76, sizePct: 12.2 },  // 1:00
  { id: 2, xPct: 71.22, yPct: 32.63, sizePct: 12.2 },  // 2:00
  { id: 3, xPct: 74.35, yPct: 38.74, sizePct: 12.2 },  // 3:00
  { id: 4, xPct: 71.48, yPct: 44.99, sizePct: 12.2 },  // 4:00
  { id: 5, xPct: 63.93, yPct: 49.93, sizePct: 12.2 },  // 5:00
  { id: 6, xPct: 36.6, yPct: 49.95, sizePct: 12.2 },   // 7:00
  { id: 7, xPct: 29.04, yPct: 44.99, sizePct: 12.2 },  // 8:00
  { id: 8, xPct: 26.04, yPct: 38.88, sizePct: 12.2 },  // 9:00
  { id: 9, xPct: 29.56, yPct: 32.56, sizePct: 12.2 },  // 10:00
  { id: 10, xPct: 38.15, yPct: 27.69, sizePct: 12.2 }, // 11:00
];

export const SANCTUM_BOTTOM_PORTAL_POS = { xPct: 50.13, yPct: 58.9, sizePct: 20.4 };

export const SANCTUM_PRELOAD_ASSETS = [
  sanctumGateChamberImg,
  sanctumSpiritOrbImg,
  sanctumPortalCoreImg,
  sanctumMandalaRingImg,
  sanctumHeroRevealBgImg,
];

const ORB_STEP_MS = 110;
const ORB_SSR_STEP_MS = 1000;
const CENTER_IGNITE_DELAY_MS = 1340;
const CENTER_BURST_DELAY_MS = 1880;
const REVEAL_TRIGGER_DELAY_MS = 2240;

export interface SanctumSummonSequenceProps {
  rarity: SanctumPullRarity | string;
  pullLabel?: string;
  skipLabel?: string;
  onComplete: () => void;
  onSkip?: () => void;
}

export const SanctumSummonSequence: React.FC<SanctumSummonSequenceProps> = ({
  rarity,
  pullLabel,
  skipLabel = 'Toca para omitir',
  onComplete,
  onSkip,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const orbShakeControls = useAnimationControls();

  const [litOrbCount, setLitOrbCount] = useState(0);
  const [overloadOrbIndex, setOverloadOrbIndex] = useState<number | null>(null);
  const [overloadPulseKey, setOverloadPulseKey] = useState(0);
  const [centerCorePhase, setCenterCorePhase] = useState<CenterCorePhase>('idle');

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isUR = rarity === 'UR';
  const isHighTier = rarity === 'SSR' || isUR;
  const urOrbSprite = useRecoloredFireSprite(sanctumSpiritOrbImg, isUR);
  const urPortalSprite = useRecoloredFireSprite(sanctumPortalCoreImg, isUR);

  useEffect(() => {
    setLitOrbCount(0);
    setOverloadOrbIndex(null);
    setCenterCorePhase('idle');
    orbShakeControls.set({ x: 0, y: 0, scale: 1, rotate: 0 });
    const timers: number[] = [];

    if (prefersReducedMotion) {
      setLitOrbCount(SANCTUM_ORB_SLOTS.length);
      setCenterCorePhase('charging');
      sound.playSanctumPortal('ignite', isHighTier);
      const revealTimer = window.setTimeout(() => {
        onCompleteRef.current();
      }, 360);
      timers.push(revealTimer);
      return () => {
        timers.forEach((id) => window.clearTimeout(id));
      };
    }

    if (isHighTier) {
      const initialOrbDelay = 180;
      SANCTUM_ORB_SLOTS.forEach((_, idx) => {
        const t = window.setTimeout(() => {
          setLitOrbCount(idx + 1);
          setOverloadOrbIndex(idx);
          setOverloadPulseKey((k) => k + 1);
          sound.playSummonOrbOverload(idx, SANCTUM_ORB_SLOTS.length);
          void orbShakeControls.start({
            x: [0, -7, 7, -5, 5, -2.5, 2, 0],
            y: [0, 5, -5, 4, -3, 2, -1, 0],
            scale: [1, 1.032, 1.012, 1],
            rotate: [0, -0.55, 0.5, -0.25, 0],
            transition: { duration: 0.44, ease: 'easeOut' },
          });
        }, initialOrbDelay + idx * ORB_SSR_STEP_MS);
        timers.push(t);
      });

      const igniteAt = initialOrbDelay + SANCTUM_ORB_SLOTS.length * ORB_SSR_STEP_MS;
      const igniteTimer = window.setTimeout(() => {
        setOverloadOrbIndex(null);
        setCenterCorePhase('charging');
        sound.playSanctumPortal('ignite', true);
        void orbShakeControls.start({
          x: [0, -5, 5, -4, 4, -2, 0],
          y: [0, 4, -4, 3, -3, 1, 0],
          scale: [1, 1.025, 1.01],
          transition: { duration: 0.52, ease: 'easeInOut' },
        });
      }, igniteAt);
      timers.push(igniteTimer);

      const burstAt = igniteAt + 580;
      const burstTimer = window.setTimeout(() => {
        setCenterCorePhase('burst');
        sound.playSanctumPortal('enter', true);
      }, burstAt);
      timers.push(burstTimer);

      const revealTimer = window.setTimeout(() => {
        onCompleteRef.current();
      }, burstAt + 380);
      timers.push(revealTimer);
    } else {
      SANCTUM_ORB_SLOTS.forEach((_, idx) => {
        const t = window.setTimeout(() => {
          setLitOrbCount(idx + 1);
          sound.playSummonOrbStep(idx);
        }, (idx + 1) * ORB_STEP_MS);
        timers.push(t);
      });

      const igniteTimer = window.setTimeout(() => {
        setCenterCorePhase('charging');
        sound.playSanctumPortal('ignite', false);
      }, CENTER_IGNITE_DELAY_MS);
      timers.push(igniteTimer);

      const burstTimer = window.setTimeout(() => {
        setCenterCorePhase('burst');
        sound.playSanctumPortal('enter', false);
      }, CENTER_BURST_DELAY_MS);
      timers.push(burstTimer);

      const revealTimer = window.setTimeout(() => {
        onCompleteRef.current();
      }, REVEAL_TRIGGER_DELAY_MS);
      timers.push(revealTimer);
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [rarity, isHighTier, prefersReducedMotion, orbShakeControls]);

  const isBursting = centerCorePhase === 'burst';
  const isCharging = centerCorePhase === 'charging' || isBursting;
  const orbProgress = litOrbCount / SANCTUM_ORB_SLOTS.length;
  const chamberBrightness =
    1.04 +
    orbProgress * 0.18 +
    (isCharging ? (isHighTier ? 0.22 : 0.08) : 0) +
    (isBursting && isHighTier ? 0.18 : 0);

  const activeOverloadSlot =
    isHighTier && overloadOrbIndex !== null
      ? SANCTUM_ORB_SLOTS[overloadOrbIndex] ?? null
      : null;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (onSkip) {
          onSkip();
        } else {
          onCompleteRef.current();
        }
      }}
      className="relative z-10 w-full h-full overflow-hidden cursor-pointer bg-[#051b20]"
    >
      {/* Contenedor 768:1376 (442x792 centrado) con screenshake por cada orbe SSR/UR */}
      <div
        style={{ width: 442, height: 792 }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      >
        <motion.div animate={orbShakeControls} className="relative w-full h-full">
          <motion.div
            initial={prefersReducedMotion ? { scale: 1, opacity: 1 } : { scale: 1.04, opacity: 0.82 }}
            animate={
              prefersReducedMotion
                ? { scale: 1, opacity: 1 }
                : isBursting
                  ? isHighTier
                    ? {
                        scale: [1.04, 1.18, 1.15],
                        x: [0, -9, 9, -7, 6, -4, 3, 0],
                        y: [0, 7, -7, 5, -4, 3, -2, 0],
                        rotate: [0, -0.75, 0.75, -0.45, 0.3, 0],
                        opacity: 1,
                        transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                      }
                    : {
                        scale: 1.12,
                        opacity: 1,
                        transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                      }
                  : centerCorePhase === 'charging'
                    ? isHighTier
                      ? {
                          scale: [1, 1.04, 1.03],
                          x: [0, -3.5, 3.5, -4.5, 4.5, -2.5, 2.5, -1.5, 0],
                          y: [0, 2.5, -2.5, 3, -3, 2, -2, 1, 0],
                          opacity: 1,
                          transition: { duration: 0.52, ease: 'easeInOut' },
                        }
                      : {
                          scale: 1.02,
                          opacity: 1,
                          transition: { duration: 0.48, ease: [0.16, 1, 0.3, 1] },
                        }
                    : {
                        scale: 1,
                        x: 0,
                        y: 0,
                        rotate: 0,
                        opacity: 1,
                        transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
                      }
            }
            style={{ transformOrigin: '50.13% 58.65%' }}
            className="relative w-full h-full"
          >
            {/* Cámara de piedra del santuario con iluminación progresiva al encender los orbes */}
            <img
              src={sanctumGateChamberImg}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              style={{
                filter: `brightness(${chamberBrightness.toFixed(2)}) contrast(1.06) saturate(1.1)`,
                transition: 'filter 180ms ease-out',
              }}
              className="w-full h-full object-fill select-none"
            />

            {/* Aro rúnico exterior y sobrecalentamiento limpio del Reloj Astral (solo UR) */}
            <div
              style={{
                left: '50.19%',
                top: '38.81%',
                width: '75%',
                aspectRatio: '1 / 1',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              {isUR && litOrbCount > 0 && !prefersReducedMotion && (
                <motion.div
                  key={`astral-clock-overheat-${overloadPulseKey}`}
                  aria-hidden="true"
                  initial={{
                    opacity: Math.min(0.42, 0.12 + orbProgress * 0.26),
                    scale: 1.01,
                    rotate: litOrbCount * 15,
                  }}
                  animate={{
                    opacity: isBursting
                      ? [0.44, 0.2, 0]
                      : [
                          Math.min(0.48, 0.16 + orbProgress * 0.28),
                          Math.min(0.32, 0.1 + orbProgress * 0.2),
                        ],
                    scale: isBursting ? [1.01, 1.06] : [1.015, 1.0],
                    rotate: litOrbCount * 15 + 24,
                  }}
                  transition={{ duration: 0.78, ease: 'easeOut' }}
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(circle, transparent 0%, transparent 48%, rgba(0,0,0,0.28) 56%, rgba(0,0,0,0.82) 63%, rgba(0,0,0,0.28) 69%, transparent 74%)',
                    maskImage:
                      'radial-gradient(circle, transparent 0%, transparent 48%, rgba(0,0,0,0.28) 56%, rgba(0,0,0,0.82) 63%, rgba(0,0,0,0.28) 69%, transparent 74%)',
                    background:
                      'conic-gradient(from 0deg, rgba(225,29,72,0.72), rgba(234,88,12,0.78), rgba(245,158,11,0.58), rgba(159,18,57,0.75), rgba(234,88,12,0.78), rgba(225,29,72,0.72))',
                  }}
                  className="pointer-events-none absolute -inset-1 rounded-full mix-blend-screen blur-[2.5px]"
                />
              )}
              <motion.img
                src={sanctumMandalaRingImg}
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.38 }
                    : {
                        rotate: isBursting
                          ? isHighTier
                            ? 168
                            : 96
                          : isCharging
                            ? isHighTier
                              ? 118
                              : 72
                            : 24 + litOrbCount * (isHighTier ? 8.5 : 2.4),
                        opacity: isBursting
                          ? 0.28
                          : isCharging
                            ? isHighTier
                              ? 0.86
                              : 0.58
                            : 0.14 + orbProgress * (isHighTier ? 0.62 : 0.36),
                        scale: isBursting
                          ? 1.09
                          : isCharging
                            ? isHighTier
                              ? 1.05
                              : 1.03
                            : 0.98 + orbProgress * (isHighTier ? 0.048 : 0.03),
                      }
                }
                transition={{ duration: 0.38, ease: 'easeOut' }}
                style={{
                  WebkitMaskImage:
                    'radial-gradient(circle, transparent 0%, transparent 44%, rgba(0,0,0,0.5) 56%, #000 68%)',
                  maskImage:
                    'radial-gradient(circle, transparent 0%, transparent 44%, rgba(0,0,0,0.5) 56%, #000 68%)',
                  filter:
                    isHighTier && litOrbCount > 0
                      ? isUR
                        ? `drop-shadow(0 0 ${8 + Math.round(orbProgress * 14)}px rgba(249, 115, 22, 0.88)) drop-shadow(0 0 ${12 + Math.round(orbProgress * 16)}px rgba(225, 29, 72, 0.72)) brightness(${(1.12 + orbProgress * 0.42).toFixed(2)})`
                        : `drop-shadow(0 0 ${8 + Math.round(orbProgress * 14)}px rgba(103, 232, 249, 0.86)) drop-shadow(0 0 ${12 + Math.round(orbProgress * 16)}px rgba(244, 114, 182, 0.72)) brightness(${(1.12 + orbProgress * 0.42).toFixed(2)})`
                      : 'drop-shadow(0 0 8px rgba(94, 234, 212, 0.55)) brightness(1.08)',
                }}
                className="w-full h-full object-contain select-none"
              />
            </div>

            {/* Luces espirituales exteriores llenándose secuencialmente */}
            {SANCTUM_ORB_SLOTS.map((slot, idx) => {
              const isLit = idx < litOrbCount;
              const isOverloadingThis = isHighTier && overloadOrbIndex === idx;
              return (
                <div
                  key={`sanctum-orb-${slot.id}`}
                  style={{
                    left: `${slot.xPct}%`,
                    top: `${slot.yPct}%`,
                    width: `${slot.sizePct}%`,
                    aspectRatio: '1 / 1',
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  {isOverloadingThis && !prefersReducedMotion && (
                    <>
                      <motion.div
                        key={`orb-ov-ring-${overloadPulseKey}`}
                        aria-hidden="true"
                        initial={{ opacity: 0.98, scale: 0.45 }}
                        animate={{ opacity: [0.98, 0.72, 0], scale: [0.45, 2.05, 2.75] }}
                        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                        className={`pointer-events-none absolute -inset-1 rounded-full border-2 z-20 ${
                          rarity === 'UR'
                            ? 'border-[#fb923c] shadow-[0_0_18px_rgba(225,29,72,0.92),0_0_26px_rgba(249,115,22,0.82)]'
                            : 'border-[#67e8f9] shadow-[0_0_18px_rgba(56,189,248,0.88),0_0_26px_rgba(244,114,182,0.78)]'
                        }`}
                      />
                      <motion.div
                        key={`orb-ov-flare-${overloadPulseKey}`}
                        aria-hidden="true"
                        initial={{ opacity: 0.95, scale: 0.5 }}
                        animate={{ opacity: [0.95, 0.55, 0.15], scale: [0.5, 1.85, 1.3] }}
                        transition={{ duration: 0.78, ease: 'easeOut' }}
                        style={{
                          background:
                            isUR
                              ? 'radial-gradient(circle, rgba(255,140,24,0.88) 0%, rgba(249,115,22,0.76) 34%, rgba(220,38,38,0.62) 58%, rgba(185,28,28,0.3) 72%, transparent 84%)'
                              : 'radial-gradient(circle, rgba(255,255,255,0.94) 0%, rgba(103,232,249,0.74) 30%, rgba(244,114,182,0.58) 52%, rgba(192,132,252,0.36) 68%, transparent 82%)',
                        }}
                        className="pointer-events-none absolute -inset-4 rounded-full mix-blend-screen z-10"
                      />
                    </>
                  )}
                  <motion.img
                    src={isUR ? urOrbSprite.src : sanctumSpiritOrbImg}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    initial={{ opacity: 0, scale: 0.2 }}
                    animate={
                      isLit
                        ? prefersReducedMotion
                          ? { opacity: 1, scale: 1 }
                          : isBursting
                            ? {
                                opacity: 0.96,
                                scale: isHighTier ? 1.24 : 1.08,
                                rotate: isHighTier ? 85 : 54,
                              }
                            : centerCorePhase === 'charging'
                              ? {
                                  opacity: 1,
                                  scale: isHighTier ? [1.05, 1.32, 1.16] : [1.02, 1.15, 1.05],
                                  rotate: isHighTier ? 68 : 42,
                                }
                              : isOverloadingThis
                                ? {
                                    opacity: [0.4, 1, 0.98, 1],
                                    scale: [0.25, 1.48, 1.14, 1.24, 1.08],
                                    rotate: [0, 58],
                                  }
                                : {
                                    opacity: [0, 1, 0.96],
                                    scale: [0.2, 1.24, 1.02],
                                    rotate: [0, 28],
                                  }
                        : { opacity: 0, scale: 0.2 }
                    }
                    transition={
                      isLit
                        ? {
                            opacity: { duration: 0.2 },
                            scale: { duration: isOverloadingThis ? 0.62 : 0.36, ease: [0.16, 1, 0.3, 1] },
                            rotate: { duration: 1.4, ease: 'easeOut' },
                          }
                        : { duration: 0.15 }
                    }
                    style={{
                      filter: isUR
                        ? urOrbSprite.isRecolored
                          ? isOverloadingThis
                            ? 'drop-shadow(0 0 12px rgba(255, 138, 30, 0.96)) drop-shadow(0 0 22px rgba(239, 68, 68, 0.92)) drop-shadow(0 0 30px rgba(185, 28, 28, 0.84))'
                            : 'drop-shadow(0 0 8px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 16px rgba(220, 38, 38, 0.82))'
                          : 'brightness(0.72) sepia(1) saturate(8) hue-rotate(-24deg) drop-shadow(0 0 8px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 16px rgba(220, 38, 38, 0.82))'
                        : isOverloadingThis
                          ? 'drop-shadow(0 0 14px rgba(255, 255, 255, 0.96)) drop-shadow(0 0 24px rgba(153, 246, 228, 0.92)) brightness(1.52)'
                          : 'drop-shadow(0 0 8px rgba(153, 246, 228, 0.88)) drop-shadow(0 0 18px rgba(45, 212, 191, 0.62)) brightness(1.18)',
                    }}
                    className="w-full h-full object-contain select-none"
                  />
                </div>
              );
            })}

            {/* Portal central inferior */}
            <div
              style={{
                left: `${SANCTUM_BOTTOM_PORTAL_POS.xPct}%`,
                top: `${SANCTUM_BOTTOM_PORTAL_POS.yPct}%`,
                width: `${SANCTUM_BOTTOM_PORTAL_POS.sizePct}%`,
                aspectRatio: '1 / 1',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <motion.img
                src={isUR ? urPortalSprite.src : sanctumPortalCoreImg}
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                initial={{ opacity: 0, scale: 0.16, rotate: 0 }}
                animate={
                  centerCorePhase === 'idle'
                    ? { opacity: 0, scale: 0.16, rotate: 0 }
                    : centerCorePhase === 'charging'
                      ? prefersReducedMotion
                        ? { opacity: 1, scale: 1 }
                        : {
                            opacity: [0, 1],
                            scale: [0.16, 1.04],
                            rotate: [0, 75],
                          }
                      : prefersReducedMotion
                        ? { opacity: 0, scale: 1.5 }
                        : {
                            opacity: [1, 0.9, 0],
                            scale: [1.04, 1.55, 1.95],
                            rotate: [75, 145],
                          }
                }
                transition={
                  centerCorePhase === 'charging'
                    ? { duration: 0.48, ease: [0.16, 1, 0.3, 1] }
                    : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
                }
                style={{
                  filter: isUR
                    ? urPortalSprite.isRecolored
                      ? 'drop-shadow(0 0 16px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 30px rgba(220, 38, 38, 0.82))'
                      : 'brightness(0.72) sepia(1) saturate(8) hue-rotate(-24deg) drop-shadow(0 0 16px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 30px rgba(220, 38, 38, 0.82))'
                    : 'drop-shadow(0 0 18px rgba(153, 246, 228, 0.92)) drop-shadow(0 0 32px rgba(45, 212, 191, 0.72)) brightness(1.24)',
                }}
                className="w-full h-full object-contain select-none"
              />
            </div>

            {/* Shader WebGL GLSL dentro del mismo marco 768:1376 para bloqueo 1:1 con la rueda y el portal */}
            <SanctumShaderCanvas
              mode="summoning"
              litOrbCount={litOrbCount}
              totalOrbs={SANCTUM_ORB_SLOTS.length}
              corePhase={centerCorePhase}
              rarity={rarity}
              overloadTrigger={isHighTier ? overloadPulseKey : 0}
              overloadOrbPos={activeOverloadSlot}
              className="absolute inset-0 z-10 w-full h-full"
            />
          </motion.div>
        </motion.div>
      </div>

      {/* Barras sutiles de encuadre cinematográfico AAA */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-6 bg-gradient-to-b from-black/80 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-black/85 to-transparent"
      />

      {/* Rayos de luz y sobrecarga eléctrica SSR/UR al abrir el portal */}
      {isHighTier && isCharging && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          style={{ left: '50.13%', top: '58.65%' }}
          className="pointer-events-none absolute z-15 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] mix-blend-screen"
        >
          {[0, 30, 60, 90, 120, 150].map((deg, idx) => (
            <motion.div
              key={`portal-godray-${deg}`}
              initial={{ opacity: 0, scaleX: 0.4, scaleY: 0.7 }}
              animate={{
                opacity: isBursting ? [0.65, 1, 0.4] : [0, 0.72, 0.45, 0.8],
                scaleX: isBursting ? [0.8, 1.65] : [0.5, 1.1],
                scaleY: isBursting ? [0.9, 1.35] : [0.75, 1.05],
              }}
              transition={{
                duration: isBursting ? 0.32 : 0.48,
                delay: idx * 0.02,
                ease: 'easeOut',
              }}
              style={{
                transform: `rotate(${deg}deg)`,
                background:
                  isUR
                    ? idx % 2 === 0
                      ? 'linear-gradient(90deg, transparent 0%, rgba(225,29,72,0.62) 34%, rgba(255,244,214,0.95) 50%, rgba(249,115,22,0.68) 66%, transparent 100%)'
                      : 'linear-gradient(90deg, transparent 0%, rgba(249,115,22,0.62) 34%, rgba(255,244,214,0.95) 50%, rgba(251,191,36,0.58) 66%, transparent 100%)'
                    : idx % 3 === 0
                      ? 'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.6) 34%, rgba(255,255,255,0.95) 50%, rgba(244,114,182,0.62) 66%, transparent 100%)'
                      : idx % 3 === 1
                        ? 'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.58) 34%, rgba(255,255,255,0.95) 50%, rgba(103,232,249,0.62) 66%, transparent 100%)'
                        : 'linear-gradient(90deg, transparent 0%, rgba(244,114,182,0.58) 34%, rgba(255,255,255,0.95) 50%, rgba(253,230,138,0.58) 66%, transparent 100%)',
              }}
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[14px] blur-[2px]"
            />
          ))}
        </div>
      )}

      {/* Anillo de runas expansivo al abrirse el portal inferior */}
      {isBursting && !prefersReducedMotion && (
        <div
          style={{ left: '50.13%', top: '58.65%' }}
          className="pointer-events-none absolute z-15 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px]"
        >
          <motion.img
            src={sanctumMandalaRingImg}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            initial={{ opacity: 0.72, scale: 0.35, rotate: 0 }}
            animate={{
              opacity: isHighTier ? [0.95, 0.75, 0] : [0.72, 0.55, 0],
              scale: isHighTier ? [0.35, 1.55, 2.1] : [0.35, 1.3, 1.75],
              rotate: 95,
            }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            style={{
              WebkitMaskImage:
                'radial-gradient(circle, transparent 0%, transparent 48%, rgba(0,0,0,0.5) 60%, #000 72%)',
              maskImage:
                'radial-gradient(circle, transparent 0%, transparent 48%, rgba(0,0,0,0.5) 60%, #000 72%)',
              filter: isHighTier
                ? rarity === 'UR'
                  ? 'drop-shadow(0 0 18px rgba(249, 115, 22, 0.96)) brightness(1.42)'
                  : 'drop-shadow(0 0 18px rgba(244, 114, 182, 0.92)) drop-shadow(0 0 22px rgba(56, 189, 248, 0.85)) brightness(1.42)'
                : 'drop-shadow(0 0 14px rgba(153, 246, 228, 0.9)) brightness(1.25)',
            }}
            className="w-full h-full object-contain select-none"
          />
        </div>
      )}

      {/* Transición luminosa limpia desde el portal */}
      {isBursting && !prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: isHighTier ? [0, 0.88, 1] : [0, 0.65, 0.92] }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          style={{
            background: isHighTier
              ? isUR
                ? 'radial-gradient(circle at 50.13% 58.65%, rgba(255,244,214,1) 0%, rgba(249,115,22,0.82) 34%, rgba(225,29,72,0.48) 64%, rgba(5,27,32,0.22) 100%)'
                : 'radial-gradient(circle at 50.13% 58.65%, rgba(255,255,255,1) 0%, rgba(103,232,249,0.82) 32%, rgba(244,114,182,0.52) 60%, rgba(5,27,32,0.22) 100%)'
              : 'radial-gradient(circle at 50.13% 58.65%, rgba(255,255,255,0.96) 0%, rgba(204,251,241,0.68) 32%, rgba(45,212,191,0.32) 62%, rgba(5,27,32,0.18) 100%)',
          }}
          className="pointer-events-none absolute inset-0 z-15"
        />
      )}

      {/* Indicador discreto de progreso / omitir */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-1">
        {pullLabel && (
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-teal-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            {pullLabel}
          </span>
        )}
        <span className="text-[9.5px] font-semibold tracking-[0.22em] uppercase text-teal-100/70 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
          {skipLabel}
        </span>
      </div>
    </div>
  );
};
