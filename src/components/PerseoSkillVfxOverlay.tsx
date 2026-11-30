import {
  getEnemyDomPositionStyle,
  getHeroToEnemyVectorPx,
  resolveEnemyVfxFrame,
  useVfxContainerSize,
  type EnemyVfxFrame,
} from '../utils/enemyVfxFrame';
import {
  resolveHeroVfxFrame,
  getHeroAuraScaleStyle,
  getHeroScaledImpactStyle,
  type HeroVfxFrame,
} from '../utils/heroVfxFrame';
import React, { useEffect, useRef, useState } from 'react';
import { SevenDsStatusCallout } from './SevenDsDamageOverlay';

export interface PerseoSkillVfxOverlayProps {
  skillType: string | null;
  tier?: 1 | 2 | 3;
  vfxKey?: number;
  detonationKey?: number;
  enemyFrame?: EnemyVfxFrame;
  heroFrame?: HeroVfxFrame;
}

interface CartoonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  outline: string;
  shape: 'diamond' | 'star' | 'bubble';
  gravity: number;
  spin: number;
  angle: number;
}

interface IceBoltSpec {
  delayMs: number;
  startBottomPct: number;
  arcY: number;
  scale: number;
  widthPx: number;
}

interface IceSlashSpec {
  delayMs: number;
  rightPct: number;
  bottomPct: number;
  widthPx: number;
  rotateDeg: number;
  flipX?: boolean;
  flipY?: boolean;
}

interface StatusCalloutSpec {
  label: string;
  fontSize: number;
  rightPct: number;
  bottomPct: number;
  rotateDeg: number;
}

const ICE_BOLTS_T1: readonly IceBoltSpec[] = [
  { delayMs: 0, startBottomPct: 40, arcY: -6, scale: 1.04, widthPx: 148 },
];

const ICE_BOLTS_T2: readonly IceBoltSpec[] = [
  { delayMs: 0, startBottomPct: 44, arcY: -22, scale: 0.96, widthPx: 138 },
  { delayMs: 85, startBottomPct: 38, arcY: 4, scale: 1.06, widthPx: 150 },
  { delayMs: 170, startBottomPct: 33, arcY: 20, scale: 1.0, widthPx: 142 },
];

const ICE_BOLTS_T3: readonly IceBoltSpec[] = [
  { delayMs: 0, startBottomPct: 45, arcY: -28, scale: 0.94, widthPx: 134 },
  { delayMs: 60, startBottomPct: 40, arcY: -10, scale: 1.02, widthPx: 144 },
  { delayMs: 120, startBottomPct: 35, arcY: 14, scale: 0.98, widthPx: 140 },
  { delayMs: 180, startBottomPct: 43, arcY: -16, scale: 1.08, widthPx: 152 },
  { delayMs: 240, startBottomPct: 37, arcY: 6, scale: 1.15, widthPx: 164 },
];

const ICE_SLASHES_T1: readonly IceSlashSpec[] = [
  { delayMs: 0, rightPct: 8, bottomPct: 24, widthPx: 154, rotateDeg: -18 },
  { delayMs: 110, rightPct: 7, bottomPct: 27, widthPx: 146, rotateDeg: 26, flipX: true },
];

const ICE_SLASHES_T2: readonly IceSlashSpec[] = [
  { delayMs: 0, rightPct: 9, bottomPct: 25, widthPx: 154, rotateDeg: -22 },
  { delayMs: 75, rightPct: 6.5, bottomPct: 28, widthPx: 148, rotateDeg: 26, flipX: true },
  { delayMs: 150, rightPct: 8.5, bottomPct: 21, widthPx: 158, rotateDeg: -8, flipY: true },
  { delayMs: 225, rightPct: 7, bottomPct: 30, widthPx: 164, rotateDeg: 14 },
];

const ICE_SLASHES_T3: readonly IceSlashSpec[] = [
  { delayMs: 0, rightPct: 9.5, bottomPct: 26, widthPx: 154, rotateDeg: -26 },
  { delayMs: 55, rightPct: 6.5, bottomPct: 29, widthPx: 150, rotateDeg: 28, flipX: true },
  { delayMs: 110, rightPct: 8.5, bottomPct: 21, widthPx: 158, rotateDeg: -10, flipY: true },
  { delayMs: 165, rightPct: 6, bottomPct: 24, widthPx: 156, rotateDeg: 16 },
  { delayMs: 220, rightPct: 9, bottomPct: 32, widthPx: 162, rotateDeg: -36, flipX: true },
  { delayMs: 280, rightPct: 7, bottomPct: 25, widthPx: 174, rotateDeg: 8 },
];

const getSkillStatusCallout = (skillType: string | null, tier: 1 | 2 | 3): StatusCalloutSpec | null => {
  if (skillType === 'perseo_proyectil_hielo') {
    return {
      label: tier >= 2 ? 'ESCARCHA' : 'FRÍO',
      fontSize: tier === 3 ? 28 : tier === 2 ? 25 : 22,
      rightPct: 5,
      bottomPct: 52,
      rotateDeg: -6,
    };
  }
  if (skillType === 'perseo_espada_hielo') {
    return {
      label: 'ESCALOFRÍO',
      fontSize: tier === 3 ? 27 : tier === 2 ? 24 : 22,
      rightPct: 5,
      bottomPct: 52,
      rotateDeg: 4,
    };
  }
  if (skillType === 'perseo_bola_hielo') {
    return {
      label: 'CONGELADO',
      fontSize: tier === 3 ? 30 : tier === 2 ? 27 : 24,
      rightPct: 4.5,
      bottomPct: 54,
      rotateDeg: -4,
    };
  }
  return null;
};

export const PerseoSkillVfxOverlay: React.FC<PerseoSkillVfxOverlayProps> = ({
  enemyFrame,
  heroFrame,
  skillType,
  tier = 1,
  vfxKey = 0,
  detonationKey = 0,
}) => {
  const { heroScale, feetXPct: heroFeetXPct, heroBottomPct, isHeroScaled } = resolveHeroVfxFrame(
    heroFrame,
    407,
    380,
    0.255,
    0.62
  );
  const impactScaleStyle = getHeroScaledImpactStyle(heroFrame);
  const heroAuraScaleStyle = getHeroAuraScaleStyle(heroFrame, 205, -1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const containerSize = useVfxContainerSize(containerRef, `${skillType}-${tier}-${vfxKey}-${detonationKey}`);
  const [triggeredBolts, setTriggeredBolts] = useState<number[]>([]);
  const [triggeredSlashes, setTriggeredSlashes] = useState<number[]>([]);
  const [showComicBadge, setShowComicBadge] = useState(false);
  const [activeDetonationKey, setActiveDetonationKey] = useState(0);

  const isActiveSkill =
    skillType === 'perseo_proyectil_hielo' ||
    skillType === 'perseo_espada_hielo' ||
    skillType === 'perseo_bola_hielo';

  const activeBolts: readonly IceBoltSpec[] =
    tier === 3 ? ICE_BOLTS_T3 : tier === 2 ? ICE_BOLTS_T2 : ICE_BOLTS_T1;

  const activeSlashes: readonly IceSlashSpec[] =
    tier === 3 ? ICE_SLASHES_T3 : tier === 2 ? ICE_SLASHES_T2 : ICE_SLASHES_T1;

  useEffect(() => {
    if (detonationKey <= 0) return;
    setActiveDetonationKey(detonationKey);
    const clearId = window.setTimeout(() => {
      setActiveDetonationKey((prev) => (prev === detonationKey ? 0 : prev));
    }, 950);
    return () => window.clearTimeout(clearId);
  }, [detonationKey]);

  useEffect(() => {
    setTriggeredBolts([]);
    setTriggeredSlashes([]);
    setShowComicBadge(false);
    if (!isActiveSkill || !skillType) return;

    const timers: number[] = [];

    if (skillType === 'perseo_proyectil_hielo') {
      activeBolts.forEach((b, idx) => {
        const id = window.setTimeout(() => {
          setTriggeredBolts((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        }, b.delayMs);
        timers.push(id);
      });
    }

    if (skillType === 'perseo_espada_hielo') {
      activeSlashes.forEach((s, idx) => {
        const id = window.setTimeout(() => {
          setTriggeredSlashes((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        }, s.delayMs);
        timers.push(id);
      });
    }

    const popDelay = skillType === 'perseo_espada_hielo' ? 85 : 155;
    timers.push(window.setTimeout(() => setShowComicBadge(true), popDelay));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isActiveSkill, skillType, tier, vfxKey]);

  // 60fps Cartoony Cel-Shaded Particle Engine (bold ink outlines, comic stars & ice diamonds)
  useEffect(() => {
    const isDetonating = activeDetonationKey > 0;
    if ((!isActiveSkill || !skillType) && !isDetonating) return;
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

    const { heroX, heroY, heroScale: hScale } = resolveHeroVfxFrame(heroFrame, width, height, 0.255, 0.62);
    const { enemyX, enemyY } = resolveEnemyVfxFrame(enemyFrame, width, height);
    const countMult = tier === 3 ? 1.45 : tier === 2 ? 1.2 : 1.0;
    const speedScale = 0.45 + 0.58 * hScale;

    const particles: CartoonParticle[] = [];
    const comicCyan = ['#ffffff', '#bae6fd', '#38bdf8', '#22d3ee'];

    if (isActiveSkill && skillType) {
      if (skillType === 'perseo_bola_hielo') {
        // Phase 1: Gathering frost sparkles + rising crystalline shield shards around Perseo
        const shieldCount = tier === 3 ? 18 : tier === 2 ? 14 : 10;
        for (let i = 0; i < shieldCount; i++) {
          const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
          const speed = (1.6 + Math.random() * 2.5) * speedScale;
          particles.push({
            x: heroX + (Math.random() - 0.5) * 68 * hScale,
            y: heroY + (Math.random() - 0.25) * 58 * hScale,
            vx: Math.cos(angle) * speed * 0.52,
            vy: Math.sin(angle) * speed - 0.55 * speedScale,
            size: (4.2 + Math.random() * 3.8) * hScale,
            life: -Math.random() * 6,
            maxLife: 28 + Math.random() * 14,
            color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
            outline: '#082f49',
            shape: i % 3 === 0 ? 'star' : 'diamond',
            gravity: -0.025 * speedScale,
            spin: (Math.random() - 0.5) * 0.16,
            angle: Math.random() * Math.PI,
          });
        }

        // Phase 2: Comet wake ice shards along hero -> enemy trajectory
        const trailCount = tier === 3 ? 18 : tier === 2 ? 14 : 10;
        for (let i = 0; i < trailCount; i++) {
          const t = (i + 0.5) / trailCount;
          const sx = heroX + 26 * hScale + (enemyX - heroX - 20 * hScale) * t;
          const sy = heroY - 12 * hScale + (enemyY - heroY + 6 * hScale) * t + Math.sin(t * Math.PI) * -14 * hScale;
          particles.push({
            x: sx + (Math.random() - 0.5) * 18 * hScale,
            y: sy + (Math.random() - 0.5) * 18 * hScale,
            vx: (Math.random() - 0.65) * 1.4 * speedScale,
            vy: (Math.random() - 0.55) * 1.4 * speedScale,
            size: (3.6 + Math.random() * 3.6) * hScale,
            life: -(2 + t * 14),
            maxLife: 16 + Math.random() * 8,
            color: comicCyan[i % comicCyan.length],
            outline: '#082f49',
            shape: i % 2 === 0 ? 'diamond' : 'bubble',
            gravity: 0.03 * speedScale,
            spin: (Math.random() - 0.5) * 0.24,
            angle: Math.random() * Math.PI * 2,
          });
        }

        // Phase 3: Radial cryogenic impact burst on enemy
        const impactCount = Math.round(28 * countMult);
        for (let i = 0; i < impactCount; i++) {
          const angle = (i / impactCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
          const speed = (3.4 + Math.random() * (4.8 + tier * 0.7)) * speedScale;
          particles.push({
            x: enemyX + (Math.random() - 0.5) * 24 * hScale,
            y: enemyY + (Math.random() - 0.5) * 28 * hScale,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.86 - 0.65 * speedScale,
            size: (4.6 + Math.random() * 4.8) * hScale,
            life: -(16 + Math.random() * 4),
            maxLife: 22 + Math.random() * 12,
            color: comicCyan[i % comicCyan.length],
            outline: '#041426',
            shape: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'diamond' : 'bubble',
            gravity: 0.085 * speedScale,
            spin: (Math.random() - 0.5) * 0.25,
            angle: Math.random() * Math.PI * 2,
          });
        }
      } else {
        const count = Math.round(18 * countMult);
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (2.6 + Math.random() * (4.2 + tier * 0.7)) * speedScale;
          particles.push({
            x: enemyX + (Math.random() - 0.5) * 44 * hScale,
            y: enemyY + (Math.random() - 0.5) * 52 * hScale,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.85 - 0.7 * speedScale,
            size: (4.2 + Math.random() * 4.5) * hScale,
            life: -Math.random() * 10,
            maxLife: 20 + Math.random() * 12,
            color: comicCyan[i % comicCyan.length],
            outline: '#082f49',
            shape: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'diamond' : 'bubble',
            gravity: 0.08 * speedScale,
            spin: (Math.random() - 0.5) * 0.22,
            angle: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    if (isDetonating) {
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const speed = (4.0 + Math.random() * 5.2) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 24 * hScale,
          y: enemyY + (Math.random() - 0.5) * 24 * hScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.88 - 0.8 * speedScale,
          size: (5.2 + Math.random() * 5.6) * hScale,
          life: -Math.random() * 4,
          maxLife: 24 + Math.random() * 14,
          color: comicCyan[i % comicCyan.length],
          outline: '#041426',
          shape: i % 2 === 0 ? 'diamond' : 'star',
          gravity: 0.1 * speedScale,
          spin: (Math.random() - 0.5) * 0.26,
          angle: Math.random() * Math.PI * 2,
        });
      }
    }

    let frameId = 0;
    const startTime = performance.now();
    const totalDurationMs = 920;

    const drawFourPointStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r * 1.25 : r * 0.38;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      ctx.closePath();
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDurationMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      // Cartoony comic impact shockwave ring with crisp dark ink outline
      if (isDetonating || skillType === 'perseo_bola_hielo') {
        const rings = isDetonating ? 2 : tier === 3 ? 3 : 2;
        for (let r = 0; r < rings; r++) {
          const start = (isDetonating ? 0.08 : 0.28) + r * 0.12;
          const span = 0.55;
          if (progress > start && progress < start + span) {
            const p = (progress - start) / span;
            const rx = (22 + p * (isDetonating ? 94 : 74 + tier * 12)) * hScale;
            const ry = (8 + p * (isDetonating ? 27 : 21 + tier * 3.5)) * hScale;
            const cy = enemyY + 46 * hScale;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.beginPath();
            ctx.ellipse(enemyX, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.strokeStyle = '#082f49';
            ctx.lineWidth = Math.max(2.5, 5.2 * hScale);
            ctx.stroke();
            ctx.strokeStyle = r % 2 === 0 ? '#38bdf8' : '#e0f2fe';
            ctx.lineWidth = Math.max(1.5, 2.8 * hScale);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      for (const pt of particles) {
        pt.life += 1;
        if (pt.life < 0 || pt.life > pt.maxLife) continue;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.93;
        pt.vy = pt.vy * 0.93 + pt.gravity;
        pt.angle += pt.spin;

        const lifeFrac = pt.life / pt.maxLife;
        const pScale = lifeFrac < 0.25 ? 0.5 + (lifeFrac / 0.25) * 0.5 : 1 - (lifeFrac - 0.25) * 0.85;
        const r = Math.max(1.2, pt.size * pScale);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, 1 - Math.pow(lifeFrac, 2)));
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = pt.outline;
        ctx.lineWidth = Math.max(1.3, 1.8 * hScale);
        ctx.lineJoin = 'round';

        if (pt.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -r * 1.35);
          ctx.lineTo(r * 0.72, 0);
          ctx.lineTo(0, r * 1.35);
          ctx.lineTo(-r * 0.72, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pt.shape === 'star') {
          drawFourPointStar(0, 0, r);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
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
  }, [activeDetonationKey, enemyFrame, heroFrame, isActiveSkill, skillType, tier, vfxKey]);

  const comicShaderFilter =
    tier === 3
      ? 'url(#perseo-cartoon-t3-shader)'
      : tier === 2
      ? 'url(#perseo-cartoon-t2-shader)'
      : 'url(#perseo-cartoon-t1-shader)';

  const comicBadge = getSkillStatusCallout(skillType, tier);

  return (
    <>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="perseo-cartoon-t1-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="1.5" dy="2" stdDeviation="0.4" floodColor="#041528" floodOpacity="0.9" />
          </filter>

          <filter id="perseo-cartoon-t2-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#38bdf8" floodOpacity="0.88" result="cyanPop" />
            <feDropShadow dx="1.5" dy="2" stdDeviation="0.4" floodColor="#041528" floodOpacity="0.92" result="ink" />
            <feMerge>
              <feMergeNode in="cyanPop" />
              <feMergeNode in="ink" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="perseo-cartoon-t3-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#22d3ee" floodOpacity="0.98" result="cyanPop" />
            <feDropShadow dx="1.5" dy="2.5" stdDeviation="0.5" floodColor="#041528" floodOpacity="0.95" result="ink" />
            <feMerge>
              <feMergeNode in="cyanPop" />
              <feMergeNode in="ink" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {(isActiveSkill || activeDetonationKey > 0) && (
        <div
          ref={containerRef}
          key={`perseo-vfx-${skillType || 'det'}-${tier}-${vfxKey}-${activeDetonationKey}`}
          className="absolute inset-0 pointer-events-none z-[25] overflow-visible select-none"
        >
          <style>{`
            @keyframes perseoIceBoltFly {
              0% {
                transform: translate(0px, 0px) scale(0.5);
                opacity: 0;
              }
              16% {
                transform: translate(calc(var(--fly-x, 224px) * 0.16), calc(var(--fly-y, 0px) * 0.16)) scale(1.1);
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

            @keyframes perseoIceSlashArc {
              0% {
                transform: scaleX(0.38) scaleY(0.45) rotate(var(--slash-rot, -18deg));
                opacity: 0;
              }
              22% {
                transform: scaleX(1.14) scaleY(1.1) rotate(calc(var(--slash-rot, -18deg) + 6deg));
                opacity: 1;
              }
              62% {
                transform: scaleX(1.02) scaleY(1.0) rotate(calc(var(--slash-rot, -18deg) + 10deg));
                opacity: 0.98;
              }
              100% {
                transform: scaleX(1.12) scaleY(0.9) rotate(calc(var(--slash-rot, -18deg) + 16deg));
                opacity: 0;
              }
            }

            @keyframes perseoIceOrbFlight {
              0% {
                transform: translate(0px, 6px) scale(0.32);
                opacity: 0;
              }
              14% {
                transform: translate(calc(var(--fly-x, 224px) * 0.12), calc(var(--fly-y, 0px) * 0.12 - 12px)) scale(0.86);
                opacity: 1;
              }
              42% {
                transform: translate(var(--fly-x, 224px), var(--fly-y, 0px)) scale(1.16);
                opacity: 1;
              }
              68% {
                transform: translate(var(--fly-x, 224px), calc(var(--fly-y, 0px) - 3px)) scale(1.04);
                opacity: 1;
              }
              100% {
                transform: translate(var(--fly-x, 224px), calc(var(--fly-y, 0px) - 8px)) scale(1.38);
                opacity: 0;
              }
            }

            @keyframes perseoIceOrbCoreSpin {
              0% { transform: rotate(-25deg) scale(0.92); }
              50% { transform: rotate(155deg) scale(1.06); }
              100% { transform: rotate(340deg) scale(1.18); }
            }

            @keyframes perseoIceOrbRingCounter {
              0% { transform: rotate(20deg) scale(0.75); opacity: 0.75; }
              50% { transform: rotate(-160deg) scale(1.12); opacity: 1; }
              100% { transform: rotate(-340deg) scale(1.32); opacity: 0; }
            }

            @keyframes perseoCastSealPop {
              0% { transform: scale(0.2) rotate(-45deg); opacity: 0; }
              25% { transform: scale(1.1) rotate(25deg); opacity: 0.98; }
              70% { transform: scale(1.0) rotate(95deg); opacity: 0.78; }
              100% { transform: scale(1.3) rotate(145deg); opacity: 0; }
            }

            @keyframes perseoFrostDomeShield {
              0% { transform: scale(0.55); opacity: 0; }
              24% { transform: scale(1.06); opacity: 0.95; }
              72% { transform: scale(1.0); opacity: 0.85; }
              100% { transform: scale(1.08); opacity: 0; }
            }

            @keyframes perseoOrbImpactMandala {
              0% { transform: scale(0.22) rotate(-25deg); opacity: 0; }
              32% { transform: scale(0.28) rotate(0deg); opacity: 0; }
              46% { transform: scale(1.16) rotate(22deg); opacity: 1; }
              75% { transform: scale(1.24) rotate(52deg); opacity: 0.88; }
              100% { transform: scale(1.42) rotate(82deg); opacity: 0; }
            }

            @keyframes perseoCometTrailStreak {
              0% { transform: scaleX(0.15) scaleY(0.5); opacity: 0; }
              22% { transform: scaleX(1.05) scaleY(1.0); opacity: 0.92; }
              48% { transform: scaleX(0.85) scaleY(0.85); opacity: 0.55; }
              70% { transform: scaleX(0.3) scaleY(0.4); opacity: 0; }
              100% { transform: scaleX(0.1) scaleY(0.2); opacity: 0; }
            }

            @keyframes perseoCartoonPop {
              0% {
                transform: scale(0.22) rotate(-14deg);
                opacity: 0;
              }
              25% {
                transform: scale(1.2) rotate(4deg);
                opacity: 1;
              }
              45% {
                transform: scale(0.95) rotate(-2deg);
                opacity: 1;
              }
              78% {
                transform: scale(1.04) rotate(1deg);
                opacity: 0.96;
              }
              100% {
                transform: translateY(-10px) scale(1.12) rotate(4deg);
                opacity: 0;
              }
            }

            @keyframes perseoShatterBurst {
              0% {
                transform: scale(0.2) rotate(-12deg);
                opacity: 0;
              }
              22% {
                transform: scale(1.22) rotate(5deg);
                opacity: 1;
              }
              55% {
                transform: scale(1.06) rotate(-2deg);
                opacity: 1;
              }
              100% {
                transform: scale(1.32) rotate(8deg);
                opacity: 0;
              }
            }

            @keyframes perseoCartoonHaloPop {
              0% { transform: scale(0.55); opacity: 0; }
              26% { transform: scale(1.08); opacity: 0.9; }
              68% { transform: scale(1.0); opacity: 0.72; }
              100% { transform: scale(1.16); opacity: 0; }
            }
          `}</style>

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          />

          {/* Halo cartoony bajo Perseo al lanzar hechizos a distancia */}
          {isActiveSkill && skillType !== 'perseo_espada_hielo' && (
            <div
              className="absolute left-[4.5%] bottom-[4%] w-[205px] h-[290px] pointer-events-none z-0 flex items-end justify-center"
              style={heroAuraScaleStyle}
            >
              <div
                className="w-full h-full rounded-full origin-bottom animate-[perseoCartoonHaloPop_0.86s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                style={{
                  border: '3px dashed rgba(56, 189, 248, 0.75)',
                  background:
                    'radial-gradient(ellipse at 50% 62%, rgba(186,230,253,0.35) 0%, rgba(56,189,248,0.22) 48%, transparent 74%)',
                }}
              />
            </div>
          )}

          {/* 1. PROYECTILES DE HIELO (perseo_proyectil_hielo): 1 / 3 / 5 lanzas cartoony */}
          {skillType === 'perseo_proyectil_hielo' &&
            triggeredBolts.map((idx) => {
              const b = activeBolts[idx];
              if (!b) return null;
              const handLeftPct = isHeroScaled
                ? Math.max(4, heroFeetXPct + (21 - 24.8) * heroScale)
                : 21;
              const handBottomPct = isHeroScaled
                ? heroBottomPct + Math.max(4, (b.startBottomPct - 5) * heroScale)
                : b.startBottomPct;
              const elemW = Math.round(b.widthPx * heroScale);
              const elemH = Math.round(b.widthPx * 0.32 * heroScale);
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
                  key={`perseo-ice-bolt-${vfxKey}-${idx}`}
                  className="absolute pointer-events-none z-20 overflow-visible"
                  style={
                    {
                      left: `${handLeftPct.toFixed(2)}%`,
                      bottom: `${handBottomPct.toFixed(2)}%`,
                      width: `${elemW}px`,
                      height: `${elemH}px`,
                      '--fly-x': `${vec.flyX.toFixed(1)}px`,
                      '--fly-y': `${vec.flyY.toFixed(1)}px`,
                      animation: 'perseoIceBoltFly 0.44s cubic-bezier(0.18,0.9,0.3,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  <img
                    src="/assets/combat/perseo_vfx_ice_bolt.webp"
                    alt="Proyectil de Hielo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    style={{
                      transform: `rotate(${vec.angleDeg.toFixed(2)}deg) scale(${b.scale})`,
                      filter: comicShaderFilter,
                    }}
                  />
                </div>
              );
            })}

          {/* 2. ESPADA DE HIELO (perseo_espada_hielo): 2 / 4 / 6 tajos cartoony */}
          {skillType === 'perseo_espada_hielo' &&
            triggeredSlashes.map((idx) => {
              const s = activeSlashes[idx];
              if (!s) return null;
              const flipScaleX = s.flipX ? -1 : 1;
              const flipScaleY = s.flipY ? -1 : 1;
              return (
                <div
                  key={`perseo-ice-slash-${vfxKey}-${idx}`}
                  className="absolute pointer-events-none z-20 overflow-visible flex items-center justify-center"
                  style={{
                    ...getEnemyDomPositionStyle(enemyFrame, s.rightPct, s.bottomPct, 'body'),
                    width: `${s.widthPx}px`,
                    height: `${Math.round(s.widthPx * 0.72)}px`,
                    transform: `scale(${flipScaleX}, ${flipScaleY})`,
                    ...getHeroScaledImpactStyle(heroFrame, `scale(${flipScaleX}, ${flipScaleY})`),
                  }}
                >
                  <img
                    src="/assets/combat/perseo_vfx_ice_slash.webp"
                    alt="Tajo de Espada de Hielo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    style={
                      {
                        '--slash-rot': `${s.rotateDeg}deg`,
                        filter: comicShaderFilter,
                        animation: 'perseoIceSlashArc 0.46s cubic-bezier(0.16,1,0.3,1) forwards',
                      } as React.CSSProperties
                    }
                  />
                </div>
              );
            })}

          {/* 3. BOLA DE HIELO (perseo_bola_hielo): Sello nórdico + cúpula glacial en Perseo + cometa criogénico con cristales orbitantes + mandala de impacto */}
          {skillType === 'perseo_bola_hielo' && (() => {
            const handLeftPct = isHeroScaled
              ? Math.max(4, heroFeetXPct + (21 - 24.8) * heroScale)
              : 21;
            const handBottomPct = isHeroScaled
              ? heroBottomPct + Math.max(4, (40 - 5) * heroScale)
              : 40;
            const orbSize = tier === 3 ? 176 : tier === 2 ? 152 : 132;
            const scaledOrbSize = Math.round(orbSize * heroScale);
            const vec = getHeroToEnemyVectorPx(
              handLeftPct,
              handBottomPct,
              enemyFrame,
              containerSize.w,
              containerSize.h,
              {
                elemWidthPx: scaledOrbSize,
                elemHeightPx: scaledOrbSize,
                arcYPx: -10 * heroScale,
                overshootMult: 1.0,
              }
            );
            const trailLenPx = Math.max(96, Math.hypot(vec.flyX, vec.flyY) * 0.92);
            const shardCount = tier === 3 ? 7 : tier === 2 ? 5 : 3;
            return (
              <>
                {/* 3a. Cúpula de cristal protectora sobre Perseo (auto-congelación 0 daño) */}
                <div
                  className="absolute left-[4.5%] bottom-[4%] w-[205px] h-[290px] pointer-events-none z-15 flex items-center justify-center"
                  style={heroAuraScaleStyle}
                >
                  <svg
                    viewBox="0 0 180 220"
                    className="w-[172px] h-[212px] overflow-visible animate-[perseoFrostDomeShield_0.96s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    style={{
                      filter: 'drop-shadow(0 0 12px rgba(56,189,248,0.85)) drop-shadow(0 2px 3px rgba(4,21,40,0.9))',
                    }}
                  >
                    <defs>
                      <linearGradient id="perseoDomeFill" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="rgba(224,242,254,0.46)" />
                        <stop offset="50%" stopColor="rgba(56,189,248,0.22)" />
                        <stop offset="100%" stopColor="rgba(14,116,144,0.38)" />
                      </linearGradient>
                    </defs>
                    <polygon
                      points="90,10 156,54 166,146 128,204 52,204 14,146 24,54"
                      fill="url(#perseoDomeFill)"
                      stroke="#bae6fd"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points="24,54 90,72 156,54 M90,10 90,204 M14,146 90,124 166,146"
                      fill="none"
                      stroke="rgba(224,242,254,0.65)"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* 3b. Sello Rúnico Nórdico en la mano de lanzamiento de Perseo */}
                <div
                  className="absolute pointer-events-none z-20 flex items-center justify-center"
                  style={{
                    left: `${handLeftPct.toFixed(2)}%`,
                    bottom: `${handBottomPct.toFixed(2)}%`,
                    width: `${Math.round(88 * heroScale)}px`,
                    height: `${Math.round(88 * heroScale)}px`,
                    transform: 'translate(-35%, 25%)',
                  }}
                >
                  <svg
                    viewBox="0 0 100 100"
                    className="w-full h-full overflow-visible animate-[perseoCastSealPop_0.75s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      filter: 'drop-shadow(0 0 10px rgba(56,189,248,0.95))',
                    }}
                  >
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#38bdf8" strokeWidth="2.8" strokeDasharray="8 5" />
                    <circle cx="50" cy="50" r="30" fill="rgba(56,189,248,0.16)" stroke="#e0f2fe" strokeWidth="1.8" />
                    <polygon points="50,12 83,68 17,68" fill="none" stroke="#bae6fd" strokeWidth="2" />
                    <polygon points="50,88 17,32 83,32" fill="none" stroke="#bae6fd" strokeWidth="2" />
                    <path d="M50 26 V74 M42 36 L50 44 L58 36 M42 64 L50 56 L58 64" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
                  </svg>
                </div>

                {/* 3c. Estela de cometa glacial orientada hacia el objetivo */}
                <div
                  className="absolute pointer-events-none z-15 origin-left"
                  style={{
                    left: `${handLeftPct.toFixed(2)}%`,
                    bottom: `${handBottomPct.toFixed(2)}%`,
                    width: `${trailLenPx.toFixed(1)}px`,
                    height: `${Math.round(34 * heroScale)}px`,
                    transform: `translate(0px, ${Math.round(-12 * heroScale)}px) rotate(${vec.angleDeg.toFixed(2)}deg)`,
                  }}
                >
                  <div
                    className="w-full h-full rounded-full origin-left animate-[perseoCometTrailStreak_0.68s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(224,242,254,0.12) 0%, rgba(56,189,248,0.72) 55%, rgba(255,255,255,0.95) 100%)',
                      boxShadow: '0 0 18px rgba(34,211,238,0.8)',
                      clipPath: 'polygon(0% 50%, 94% 8%, 100% 50%, 94% 92%)',
                    }}
                  />
                </div>

                {/* 3d. Bola de Hielo principal con anillo rúnico contrarrotatorio y cristales orbitantes */}
                <div
                  className="absolute flex items-center justify-center pointer-events-none z-25 overflow-visible"
                  style={
                    {
                      left: `${handLeftPct.toFixed(2)}%`,
                      bottom: `${handBottomPct.toFixed(2)}%`,
                      width: `${scaledOrbSize}px`,
                      height: `${scaledOrbSize}px`,
                      '--fly-x': `${vec.flyX.toFixed(1)}px`,
                      '--fly-y': `${vec.flyY.toFixed(1)}px`,
                      animation: 'perseoIceOrbFlight 0.92s cubic-bezier(0.2,0.88,0.28,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  {/* Anillo rúnico contrarrotatorio + cristales diamante orbitantes */}
                  <svg
                    viewBox="0 0 140 140"
                    className="absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] overflow-visible animate-[perseoIceOrbRingCounter_0.92s_linear_forwards]"
                    style={{
                      filter: 'drop-shadow(0 0 9px rgba(34,211,238,0.9))',
                    }}
                  >
                    <circle
                      cx="70"
                      cy="70"
                      r="56"
                      fill="none"
                      stroke="#bae6fd"
                      strokeWidth="2"
                      strokeDasharray="12 6 3 6"
                    />
                    {Array.from({ length: shardCount }).map((_, sIdx) => {
                      const deg = (360 / shardCount) * sIdx;
                      return (
                        <g key={sIdx} transform={`rotate(${deg} 70 70)`}>
                          <polygon
                            points="70,4 75,14 70,22 65,14"
                            fill="#e0f2fe"
                            stroke="#082f49"
                            strokeWidth="1.8"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <img
                    src="/assets/combat/perseo_vfx_ice_orb.webp"
                    alt="Bola de Hielo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain animate-[perseoIceOrbCoreSpin_0.92s_ease-out_forwards]"
                    style={{
                      filter: comicShaderFilter,
                    }}
                  />
                </div>

                {/* 3e. Mandala radial de impacto glacial sobre el enemigo */}
                <div
                  className="absolute pointer-events-none z-20 flex items-center justify-center overflow-visible"
                  style={{
                    ...getEnemyDomPositionStyle(
                      enemyFrame,
                      tier === 3 ? 4.5 : tier === 2 ? 6 : 7,
                      tier === 3 ? 16 : tier === 2 ? 18 : 20,
                      'body'
                    ),
                    width: `${tier === 3 ? 236 : tier === 2 ? 204 : 176}px`,
                    height: `${tier === 3 ? 236 : tier === 2 ? 204 : 176}px`,
                    ...impactScaleStyle,
                  }}
                >
                  <svg
                    viewBox="0 0 180 180"
                    className="w-full h-full overflow-visible animate-[perseoOrbImpactMandala_0.92s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      filter: 'drop-shadow(0 0 14px rgba(56,189,248,0.95))',
                    }}
                  >
                    <circle cx="90" cy="90" r="68" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="3" strokeDasharray="14 8" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
                      <g key={ang} transform={`rotate(${ang} 90 90)`}>
                        <polygon
                          points="90,8 96,42 90,54 84,42"
                          fill="#e0f2fe"
                          stroke="#041426"
                          strokeWidth="2.2"
                        />
                      </g>
                    ))}
                    <circle cx="90" cy="90" r="24" fill="rgba(255,255,255,0.55)" stroke="#082f49" strokeWidth="2.5" />
                  </svg>
                </div>
              </>
            );
          })()}

          {/* 4. EXPLOSIÓN DE 5 CARGAS DE HIELO (perseo_vfx_ice_shatter) */}
          {activeDetonationKey > 0 && (
            <div
              key={`perseo-ice-shatter-${activeDetonationKey}`}
              className="absolute w-[238px] h-[238px] flex items-center justify-center pointer-events-none z-30 overflow-visible"
              style={{
                ...getEnemyDomPositionStyle(enemyFrame, 4, 15, 'body'),
                ...impactScaleStyle,
              }}
            >
              <img
                src="/assets/combat/perseo_vfx_ice_shatter.webp"
                alt="¡Estallido de 5 Cargas de Hielo!"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
                style={{
                  filter: 'url(#perseo-cartoon-t3-shader)',
                  animation: 'perseoShatterBurst 0.88s cubic-bezier(0.16,1,0.3,1) forwards',
                }}
              />
              <div
                className="absolute -top-6 -right-3 pointer-events-none"
                style={{
                  animation: 'perseoCartoonPop 0.82s cubic-bezier(0.175,0.885,0.32,1.275) forwards',
                }}
              >
                <SevenDsStatusCallout
                  id={`perseo-shatter-${activeDetonationKey}`}
                  text="¡ESTALLIDO!"
                  statusKey="frozen"
                  fontSize={30}
                  tiltDeg={-6}
                />
              </div>
            </div>
          )}

          {/* Callout de estado estilo texto de daño 7DS en azul hielo */}
          {showComicBadge && comicBadge && activeDetonationKey === 0 && (
            <div
              className="absolute pointer-events-none z-30 overflow-visible"
              style={{
                ...getEnemyDomPositionStyle(enemyFrame, comicBadge.rightPct, comicBadge.bottomPct, 'head'),
                ...getHeroScaledImpactStyle(heroFrame),
              }}
            >
              <div
                style={{
                  animation: 'perseoCartoonPop 0.62s cubic-bezier(0.175,0.885,0.32,1.275) forwards',
                }}
              >
                <SevenDsStatusCallout
                  id={`perseo-status-${vfxKey}-${skillType ?? 'ice'}`}
                  text={comicBadge.label}
                  statusKey="frozen"
                  fontSize={comicBadge.fontSize}
                  tiltDeg={comicBadge.rotateDeg}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
