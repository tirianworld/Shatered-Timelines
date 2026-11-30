import {
  getEnemyDomPositionStyle,
  getHeroToEnemyVectorPx,
  resolveEnemyVfxFrame,
  useVfxContainerSize,
  type EnemyVfxFrame,
} from '../utils/enemyVfxFrame';
import {
  getHeroAuraScaleStyle,
  getHeroScaledImpactStyle,
  resolveHeroVfxFrame,
  type HeroVfxFrame,
} from '../utils/heroVfxFrame';
import React, { useEffect, useRef, useState } from 'react';

export interface LymeirSkillVfxOverlayProps {
  skillType: string | null;
  tier?: 1 | 2 | 3;
  vfxKey?: number;
  enemyFrame?: EnemyVfxFrame;
  heroFrame?: HeroVfxFrame;
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  trail: boolean;
  shape?: 'circle' | 'star' | 'diamond';
}

interface BoltSpec {
  delayMs: number;
  startBottomPct: number;
  arcY: number;
  scale: number;
  widthPx: number;
}

const BOLTS_TIER1: readonly BoltSpec[] = [
  { delayMs: 0, startBottomPct: 40, arcY: -10, scale: 0.96, widthPx: 118 },
  { delayMs: 110, startBottomPct: 35, arcY: 12, scale: 1.02, widthPx: 124 },
];

const BOLTS_TIER2: readonly BoltSpec[] = [
  { delayMs: 0, startBottomPct: 43, arcY: -18, scale: 0.95, widthPx: 116 },
  { delayMs: 85, startBottomPct: 37, arcY: 4, scale: 1.04, widthPx: 126 },
  { delayMs: 170, startBottomPct: 32, arcY: 20, scale: 1.0, widthPx: 122 },
];

const BOLTS_TIER3: readonly BoltSpec[] = [
  { delayMs: 0, startBottomPct: 44, arcY: -22, scale: 0.96, widthPx: 118 },
  { delayMs: 65, startBottomPct: 39, arcY: -6, scale: 1.04, widthPx: 126 },
  { delayMs: 130, startBottomPct: 34, arcY: 10, scale: 1.02, widthPx: 124 },
  { delayMs: 195, startBottomPct: 30, arcY: 24, scale: 1.08, widthPx: 130 },
  { delayMs: 260, startBottomPct: 38, arcY: 0, scale: 1.16, widthPx: 138 },
];

export const LymeirSkillVfxOverlay: React.FC<LymeirSkillVfxOverlayProps> = ({
  enemyFrame,
  heroFrame,
  skillType,
  tier = 1,
  vfxKey = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const containerSize = useVfxContainerSize(containerRef, `${skillType}-${tier}-${vfxKey}`);
  const [triggeredBolts, setTriggeredBolts] = useState<number[]>([]);

  const isActiveSkill =
    skillType === 'lymeir_saeta_farol' ||
    skillType === 'lymeir_grimorio_tricolor' ||
    skillType === 'lymeir_luz_vigilante';

  const activeBolts: readonly BoltSpec[] =
    tier === 3 ? BOLTS_TIER3 : tier === 2 ? BOLTS_TIER2 : BOLTS_TIER1;

  useEffect(() => {
    setTriggeredBolts([]);
    if (!isActiveSkill || !skillType) return;

    const timers: number[] = [];
    if (skillType === 'lymeir_saeta_farol') {
      activeBolts.forEach((b, idx) => {
        const id = window.setTimeout(() => {
          setTriggeredBolts((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        }, b.delayMs);
        timers.push(id);
      });
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActiveSkill, skillType, tier, vfxKey]);

  // 60fps Canvas Shader Engine: Saetas Cian, Runas Tricolor & Motas Doradas del Farol
  useEffect(() => {
    if (!isActiveSkill || !skillType) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 407;
    const height = container.clientHeight || 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { heroX, heroY, heroScale } = resolveHeroVfxFrame(heroFrame, width, height, 0.255, 0.62);
    const { enemyX, enemyY } = resolveEnemyVfxFrame(enemyFrame, width, height);
    const speedScale = 0.4 + 0.6 * heroScale;
    const countMult = tier === 3 ? 1.5 : tier === 2 ? 1.25 : 1.0;

    const particles: CanvasParticle[] = [];

    if (skillType === 'lymeir_saeta_farol') {
      const palette = ['#22d3ee', '#38bdf8', '#a5f3fc', '#fde68a'];
      const count = Math.round(24 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = (2.8 + Math.random() * (4.4 + tier * 0.8)) * speedScale;
        particles.push({
          x: enemyX - 8 * heroScale + (Math.random() - 0.5) * 44 * heroScale,
          y: enemyY + (Math.random() - 0.5) * 62 * heroScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.78,
          size: (2.2 + Math.random() * 2.8) * heroScale,
          life: -Math.random() * (tier === 3 ? 18 : 11),
          maxLife: 18 + Math.random() * 14,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 2 === 0 ? 'diamond' : 'star',
        });
      }
    } else if (skillType === 'lymeir_grimorio_tricolor') {
      const triPalette = ['#34d399', '#fbbf24', '#22d3ee', '#a7f3d0'];
      const count = Math.round(26 * countMult);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 76 * heroScale,
          y: enemyY + 34 * heroScale + (Math.random() - 0.5) * 34 * heroScale,
          vx: (Math.random() - 0.5) * 1.7 * speedScale,
          vy: -(2.1 + Math.random() * (3.1 + tier * 0.55)) * speedScale,
          size: (2.2 + Math.random() * 3.1) * heroScale,
          life: -Math.random() * 10,
          maxLife: 26 + Math.random() * 16,
          color: triPalette[i % triPalette.length],
          trail: true,
          shape: i % 2 === 0 ? 'star' : 'diamond',
        });
      }
    } else if (skillType === 'lymeir_luz_vigilante') {
      const lanternPalette = ['#fde047', '#fbbf24', '#fef9c3', '#38bdf8'];
      const count = Math.round(26 * countMult);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: heroX + (Math.random() - 0.5) * 86 * heroScale,
          y: heroY + 46 * heroScale + (Math.random() - 0.5) * 44 * heroScale,
          vx: (Math.random() - 0.5) * 0.95 * heroScale,
          vy: -(1.8 + Math.random() * (2.6 + tier * 0.45)) * speedScale,
          size: (2.1 + Math.random() * 3.0) * heroScale,
          life: -Math.random() * 12,
          maxLife: 28 + Math.random() * 16,
          color: lanternPalette[i % lanternPalette.length],
          trail: true,
          shape: i % 3 === 0 ? 'star' : 'circle',
        });
      }
    }

    let frameId = 0;
    const startTime = performance.now();
    const totalDurationMs = 960;

    const drawFourPointStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r * 1.45 : r * 0.36;
        const a = (i * Math.PI) / 4;
        const sx = cx + Math.cos(a) * rad;
        const sy = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDurationMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      if (skillType === 'lymeir_saeta_farol') {
        if (progress > 0.08 && progress < 0.8) {
          const fp = (progress - 0.08) / 0.72;
          const flashAlpha = Math.sin(fp * Math.PI) * (0.62 + tier * 0.1);
          const impactX = enemyX - 6 * heroScale;
          const impactY = enemyY - 4 * heroScale;
          const radius = (44 + tier * 14) * heroScale;

          ctx.save();
          const grad = ctx.createRadialGradient(impactX, impactY, 2 * heroScale, impactX, impactY, radius);
          grad.addColorStop(0, `rgba(224, 242, 254, ${flashAlpha})`);
          grad.addColorStop(0.45, `rgba(34, 211, 238, ${flashAlpha * 0.7})`);
          grad.addColorStop(1, 'rgba(14, 116, 144, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(impactX, impactY, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (skillType === 'lymeir_grimorio_tricolor') {
        if (progress < 0.88) {
          const p = progress / 0.88;
          const ringAlpha = Math.sin(p * Math.PI) * (0.76 + tier * 0.08);
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(
            enemyX,
            enemyY + 50 * heroScale,
            (26 + tier * 12 + p * 28) * heroScale,
            (9 + tier * 3 + p * 8) * heroScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = `rgba(52, 211, 153, ${ringAlpha})`;
          ctx.lineWidth = Math.max(1, 2.8 * heroScale);
          ctx.shadowColor = '#10b981';
          ctx.shadowBlur = 16 * heroScale;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(
            enemyX,
            enemyY + 50 * heroScale,
            (18 + tier * 8 + p * 18) * heroScale,
            (6 + tier * 2 + p * 5) * heroScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.setLineDash([7 * heroScale, 5 * heroScale]);
          ctx.lineDashOffset = -p * 48 * heroScale;
          ctx.strokeStyle = `rgba(251, 191, 36, ${ringAlpha * 0.92})`;
          ctx.lineWidth = Math.max(1, 1.9 * heroScale);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      } else if (skillType === 'lymeir_luz_vigilante') {
        const floorRings = tier === 3 ? 3 : tier === 2 ? 2 : 1;
        for (let r = 0; r < floorRings; r++) {
          const start = 0.04 + r * 0.13;
          const span = 0.76;
          if (progress > start && progress < start + span) {
            const p = (progress - start) / span;
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              heroX,
              heroY + 76 * heroScale,
              (24 + p * (58 + tier * 10)) * heroScale,
              (7 + p * (17 + tier * 3)) * heroScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.strokeStyle =
              r % 2 === 0
                ? `rgba(251, 191, 36, ${(1 - p) * 0.85})`
                : `rgba(56, 189, 248, ${(1 - p) * 0.72})`;
            ctx.lineWidth = Math.max(1, (2.8 - r * 0.35) * heroScale * (1 - p * 0.4));
            ctx.shadowColor = r % 2 === 0 ? '#f59e0b' : '#38bdf8';
            ctx.shadowBlur = 14 * heroScale;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      for (const pt of particles) {
        pt.life += 1;
        if (pt.life < 0 || pt.life > pt.maxLife) continue;
        const prevX = pt.x;
        const prevY = pt.y;
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (skillType === 'lymeir_grimorio_tricolor' || skillType === 'lymeir_luz_vigilante') {
          pt.x += Math.sin(pt.life * 0.24) * 0.55 * heroScale;
        } else {
          pt.vx *= 0.94;
          pt.vy *= 0.94;
        }

        const lifeFrac = pt.life / pt.maxLife;
        const pAlpha = Math.sin(lifeFrac * Math.PI);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pAlpha * 0.95));
        ctx.strokeStyle = pt.color;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 10 * heroScale;

        if (pt.trail) {
          ctx.beginPath();
          ctx.moveTo(prevX - pt.vx * 1.4, prevY - pt.vy * 1.4);
          ctx.lineTo(pt.x, pt.y);
          ctx.lineWidth = Math.max(0.8, pt.size * 0.66);
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        if (pt.shape === 'star') {
          drawFourPointStar(pt.x, pt.y, pt.size * 0.9);
        } else if (pt.shape === 'diamond') {
          const r = pt.size * 0.9;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - r * 1.35);
          ctx.lineTo(pt.x + r * 0.78, pt.y);
          ctx.lineTo(pt.x, pt.y + r * 1.35);
          ctx.lineTo(pt.x - r * 0.78, pt.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < totalDurationMs) {
        frameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [enemyFrame, heroFrame, isActiveSkill, skillType, tier, vfxKey]);

  const heroScale = heroFrame?.scaleMul ?? 1;
  const isHeroScaled = heroScale < 0.99;
  const heroFeetXPct = heroFrame?.feetXPct ?? 24.8;
  const heroBottomPct = heroFrame?.bottomPct ?? 5;
  const impactScaleStyle = getHeroScaledImpactStyle(heroFrame);
  const auraScaleStyle = getHeroAuraScaleStyle(heroFrame, 210, -1);

  return (
    <>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="lymeir-saeta-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#22d3ee" floodOpacity="0.95" result="cyanGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fef08a" floodOpacity="0.82" result="goldRim" />
            <feMerge>
              <feMergeNode in="cyanGlow" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="lymeir-runas-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.6" floodColor="#34d399" floodOpacity="0.92" result="emeraldGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#fbbf24" floodOpacity="0.85" result="amberRim" />
            <feMerge>
              <feMergeNode in="emeraldGlow" />
              <feMergeNode in="amberRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="lymeir-farol-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.8" floodColor="#fbbf24" floodOpacity="0.95" result="goldGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#38bdf8" floodOpacity="0.75" result="cyanRim" />
            <feMerge>
              <feMergeNode in="goldGlow" />
              <feMergeNode in="cyanRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {isActiveSkill && (
        <div
          ref={containerRef}
          key={`lymeir-vfx-${skillType}-${tier}-${vfxKey}`}
          className="absolute inset-0 pointer-events-none z-[25] overflow-visible select-none"
        >
          <style>{`
            @keyframes lymeirSaetaFly {
              0% {
                transform: translate(0px, 0px) scale(0.55);
                opacity: 0;
              }
              16% {
                transform: translate(calc(var(--fly-x, 224px) * 0.16), calc(var(--fly-y, 0px) * 0.16)) scale(1.06);
                opacity: 1;
              }
              74% {
                transform: translate(calc(var(--fly-x, 224px) * 0.86), calc(var(--fly-y, 0px) * 0.86)) scale(1.0);
                opacity: 1;
              }
              100% {
                transform: translate(var(--fly-x, 224px), var(--fly-y, 0px)) scale(0.84);
                opacity: 0;
              }
            }

            @keyframes lymeirRunasErupt {
              0% {
                transform: translateY(20px) scale(0.45) rotate(-18deg);
                opacity: 0;
              }
              24% {
                transform: translateY(-4px) scale(1.1) rotate(6deg);
                opacity: 1;
              }
              68% {
                transform: translateY(-10px) scale(1.0) rotate(14deg);
                opacity: 0.94;
              }
              100% {
                transform: translateY(-20px) scale(0.9) rotate(24deg);
                opacity: 0;
              }
            }

            @keyframes lymeirFarolBloom {
              0% {
                transform: translateY(18px) scale(0.5);
                opacity: 0;
              }
              26% {
                transform: translateY(-4px) scale(1.08);
                opacity: 1;
              }
              70% {
                transform: translateY(-10px) scale(1.0);
                opacity: 0.95;
              }
              100% {
                transform: translateY(-20px) scale(1.14);
                opacity: 0;
              }
            }

            @keyframes lymeirAuraBloom {
              0% { transform: scaleX(0.55) scaleY(0.45); opacity: 0; }
              24% { transform: scaleX(1.08) scaleY(1.05); opacity: 0.95; }
              62% { transform: scaleX(1.0) scaleY(1.0); opacity: 0.86; }
              100% { transform: scaleX(1.18) scaleY(1.08); opacity: 0; }
            }
          `}</style>

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          {/* 1. SAETA DEL FAROL: Ráfaga de saetas arcanas cian hacia el enemigo */}
          {skillType === 'lymeir_saeta_farol' &&
            triggeredBolts.map((idx) => {
              const b = activeBolts[idx];
              if (!b) return null;
              const handBottomPct = isHeroScaled
                ? heroBottomPct + Math.max(4, (b.startBottomPct - 5) * heroScale)
                : b.startBottomPct;
              const handLeftPct = isHeroScaled
                ? Math.max(4, heroFeetXPct + (22 - 24.8) * heroScale)
                : 22;
              const elemW = Math.round(b.widthPx * heroScale);
              const elemH = Math.round(b.widthPx * 0.42 * heroScale);
              const vec = getHeroToEnemyVectorPx(
                handLeftPct,
                handBottomPct,
                enemyFrame,
                containerSize.w,
                containerSize.h,
                {
                  elemWidthPx: elemW,
                  elemHeightPx: elemH,
                  arcYPx: b.arcY * heroScale,
                  overshootMult: 1.12,
                }
              );
              return (
                <div
                  key={`lymeir-saeta-${vfxKey}-${idx}`}
                  className="absolute pointer-events-none z-20 overflow-visible"
                  style={
                    {
                      left: `${handLeftPct.toFixed(2)}%`,
                      bottom: `${handBottomPct.toFixed(2)}%`,
                      width: `${elemW}px`,
                      height: `${elemH}px`,
                      '--fly-x': `${vec.flyX.toFixed(1)}px`,
                      '--fly-y': `${vec.flyY.toFixed(1)}px`,
                      animation: 'lymeirSaetaFly 0.44s cubic-bezier(0.18,0.9,0.3,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  <img
                    src="/assets/combat/lymeir_vfx_saeta.webp"
                    alt="Saeta del Farol"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    style={{
                      transform: `rotate(${vec.angleDeg.toFixed(2)}deg) scale(${b.scale})`,
                      filter: 'url(#lymeir-saeta-shader)',
                    }}
                  />
                </div>
              );
            })}

          {/* 2. GRIMORIO DE TRES GEMAS: Vórtice de runas esmeralda/ámbar/cian sobre el enemigo */}
          {skillType === 'lymeir_grimorio_tricolor' && (
            <>
              <div
                className="absolute left-[4.5%] bottom-[4%] w-[210px] h-[290px] pointer-events-none z-0 flex items-end justify-center"
                style={{ mixBlendMode: 'screen', ...auraScaleStyle }}
              >
                <div
                  className="w-full h-full rounded-full origin-bottom animate-[lymeirAuraBloom_0.92s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 62%, rgba(167,243,208,0.44) 0%, rgba(34,211,238,0.28) 44%, transparent 74%)',
                  }}
                />
              </div>

              <div
                className={`absolute flex items-center justify-center pointer-events-none z-15 overflow-visible ${
                  tier === 3
                    ? 'w-[196px] h-[196px]'
                    : tier === 2
                    ? 'w-[168px] h-[168px]'
                    : 'w-[144px] h-[144px]'
                }`}
                style={{
                  ...getEnemyDomPositionStyle(
                    enemyFrame,
                    tier === 3 ? 5.5 : tier === 2 ? 6.5 : 7.5,
                    tier === 3 ? 17 : tier === 2 ? 18 : 19,
                    'body'
                  ),
                  ...impactScaleStyle,
                }}
              >
                <img
                  src="/assets/combat/lymeir_vfx_runas.webp"
                  alt="Runas del Grimorio Tricolor"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[lymeirRunasErupt_0.86s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: 'url(#lymeir-runas-shader)' }}
                />
              </div>
            </>
          )}

          {/* 3. LUZ DEL FAROL VIGILANTE: Aura dorada purificadora alrededor de Lymeir */}
          {skillType === 'lymeir_luz_vigilante' && (
            <>
              <div
                className="absolute left-[4.5%] bottom-[4%] w-[210px] h-[290px] pointer-events-none z-0 flex items-end justify-center"
                style={{ mixBlendMode: 'screen', ...auraScaleStyle }}
              >
                <div
                  className="w-full h-full rounded-full origin-bottom animate-[lymeirAuraBloom_0.96s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 62%, rgba(254,240,138,0.55) 0%, rgba(251,191,36,0.34) 42%, rgba(56,189,248,0.16) 66%, transparent 78%)',
                  }}
                />
              </div>
              <div
                className="absolute pointer-events-none z-20 flex items-center justify-center"
                style={{
                  left: `${(isHeroScaled ? heroFeetXPct - 7 * heroScale : 14).toFixed(2)}%`,
                  bottom: `${(isHeroScaled ? heroBottomPct + 12 * heroScale : 16).toFixed(2)}%`,
                  width: `${Math.round((tier === 3 ? 156 : tier === 2 ? 136 : 118) * heroScale)}px`,
                  height: `${Math.round((tier === 3 ? 156 : tier === 2 ? 136 : 118) * heroScale)}px`,
                }}
              >
                <img
                  src="/assets/combat/lymeir_vfx_farol.webp"
                  alt="Luz del Farol Vigilante"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[lymeirFarolBloom_0.92s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                  style={{ filter: 'url(#lymeir-farol-shader)' }}
                />
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};
