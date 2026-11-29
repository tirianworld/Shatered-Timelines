import React, { useEffect, useRef, useState } from 'react';
import {
  getEnemyDomPositionStyle,
  getHeroToEnemyVectorPx,
  resolveEnemyVfxFrame,
  useVfxContainerSize,
  type EnemyVfxFrame,
} from '../utils/enemyVfxFrame';
import {
  getHeroScaledImpactStyle,
  resolveHeroVfxFrame,
  type HeroVfxFrame,
} from '../utils/heroVfxFrame';

export interface MongraalSkillVfxOverlayProps {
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
  shape?: 'circle' | 'spark' | 'smoke' | 'casing';
  gravity?: number;
  rotation?: number;
  vr?: number;
}

interface BulletSpec {
  delayMs: number;
  startLeftPct: number;
  startBottomPct: number;
  arcY: number;
  angleDeg: number;
  scale: number;
  widthPx: number;
}

interface MuzzleBlastSpec {
  delayMs: number;
  leftPct?: number;
  rightPct?: number;
  bottomPct: number;
  sizePx: number;
  rotateDeg: number;
}

interface ComicPopupSpec {
  delayMs: number;
  rightPct: number;
  bottomPct: number;
  widthPx: number;
  rotateDeg: number;
}

const TIRO_NORMAL_T1: readonly BulletSpec[] = [
  { delayMs: 0, startLeftPct: 24, startBottomPct: 43, arcY: -2, angleDeg: 0, scale: 1.04, widthPx: 142 },
];

const TIRO_NORMAL_T2: readonly BulletSpec[] = [
  { delayMs: 0, startLeftPct: 24, startBottomPct: 45, arcY: -10, angleDeg: -3, scale: 1.0, widthPx: 138 },
  { delayMs: 115, startLeftPct: 23, startBottomPct: 40, arcY: 8, angleDeg: 3, scale: 1.08, widthPx: 148 },
];

const TIRO_NORMAL_T3: readonly BulletSpec[] = [
  { delayMs: 0, startLeftPct: 24, startBottomPct: 46, arcY: -16, angleDeg: -5, scale: 0.98, widthPx: 136 },
  { delayMs: 85, startLeftPct: 23, startBottomPct: 42, arcY: 2, angleDeg: 1, scale: 1.06, widthPx: 146 },
  { delayMs: 170, startLeftPct: 24, startBottomPct: 38, arcY: 14, angleDeg: 4, scale: 1.16, widthPx: 158 },
];

const CARGAR_DISPARAR_T1: readonly BulletSpec[] = [
  { delayMs: 240, startLeftPct: 24, startBottomPct: 43, arcY: 0, angleDeg: 0, scale: 1.14, widthPx: 156 },
];

const CARGAR_DISPARAR_T2: readonly BulletSpec[] = [
  { delayMs: 235, startLeftPct: 24, startBottomPct: 45, arcY: -10, angleDeg: -3, scale: 1.1, widthPx: 152 },
  { delayMs: 345, startLeftPct: 23, startBottomPct: 40, arcY: 8, angleDeg: 2, scale: 1.2, widthPx: 164 },
];

const CARGAR_DISPARAR_T3: readonly BulletSpec[] = [
  { delayMs: 240, startLeftPct: 24, startBottomPct: 47, arcY: -18, angleDeg: -5, scale: 1.08, widthPx: 152 },
  { delayMs: 325, startLeftPct: 23, startBottomPct: 42, arcY: 0, angleDeg: 0, scale: 1.16, widthPx: 162 },
  { delayMs: 410, startLeftPct: 24, startBottomPct: 38, arcY: 14, angleDeg: 4, scale: 1.28, widthPx: 176 },
];

const MUZZLES_TIRO_T1: readonly MuzzleBlastSpec[] = [
  { delayMs: 0, leftPct: 21, bottomPct: 41, sizePx: 88, rotateDeg: -10 },
  { delayMs: 120, rightPct: 8, bottomPct: 33, sizePx: 98, rotateDeg: 12 },
];

const MUZZLES_TIRO_T2: readonly MuzzleBlastSpec[] = [
  { delayMs: 0, leftPct: 21, bottomPct: 43, sizePx: 92, rotateDeg: -12 },
  { delayMs: 115, leftPct: 20, bottomPct: 39, sizePx: 96, rotateDeg: 14 },
  { delayMs: 235, rightPct: 8, bottomPct: 34, sizePx: 112, rotateDeg: -8 },
];

const MUZZLES_TIRO_T3: readonly MuzzleBlastSpec[] = [
  { delayMs: 0, leftPct: 21, bottomPct: 44, sizePx: 96, rotateDeg: -14 },
  { delayMs: 140, leftPct: 20, bottomPct: 38, sizePx: 102, rotateDeg: 16 },
  { delayMs: 195, rightPct: 10, bottomPct: 36, sizePx: 116, rotateDeg: 10 },
  { delayMs: 300, rightPct: 6, bottomPct: 28, sizePx: 132, rotateDeg: -16 },
];

const MUZZLES_CARGAR_T1: readonly MuzzleBlastSpec[] = [
  { delayMs: 240, leftPct: 21, bottomPct: 42, sizePx: 106, rotateDeg: -12 },
  { delayMs: 355, rightPct: 8, bottomPct: 33, sizePx: 118, rotateDeg: 14 },
];

const MUZZLES_CARGAR_T2: readonly MuzzleBlastSpec[] = [
  { delayMs: 235, leftPct: 21, bottomPct: 43, sizePx: 110, rotateDeg: -14 },
  { delayMs: 355, rightPct: 10, bottomPct: 35, sizePx: 120, rotateDeg: 16 },
  { delayMs: 470, rightPct: 6, bottomPct: 29, sizePx: 132, rotateDeg: -12 },
];

const MUZZLES_CARGAR_T3: readonly MuzzleBlastSpec[] = [
  { delayMs: 240, leftPct: 21, bottomPct: 44, sizePx: 118, rotateDeg: -16 },
  { delayMs: 335, rightPct: 11, bottomPct: 37, sizePx: 126, rotateDeg: 18 },
  { delayMs: 445, rightPct: 6, bottomPct: 30, sizePx: 138, rotateDeg: -10 },
  { delayMs: 545, rightPct: 8, bottomPct: 34, sizePx: 152, rotateDeg: 22 },
];

const BANG_TIRO_T1: readonly ComicPopupSpec[] = [
  { delayMs: 125, rightPct: 7, bottomPct: 49, widthPx: 114, rotateDeg: -9 },
];

const BANG_TIRO_T2: readonly ComicPopupSpec[] = [
  { delayMs: 115, rightPct: 14, bottomPct: 55, widthPx: 112, rotateDeg: -12 },
  { delayMs: 255, rightPct: 3.5, bottomPct: 43, widthPx: 122, rotateDeg: 8 },
];

const BANG_TIRO_T3: readonly ComicPopupSpec[] = [
  { delayMs: 105, rightPct: 15, bottomPct: 58, widthPx: 114, rotateDeg: -13 },
  { delayMs: 225, rightPct: 3, bottomPct: 48, widthPx: 120, rotateDeg: 9 },
  { delayMs: 335, rightPct: 8, bottomPct: 36, widthPx: 132, rotateDeg: -6 },
];

const BANG_CARGAR_T1: readonly ComicPopupSpec[] = [
  { delayMs: 360, rightPct: 7, bottomPct: 50, widthPx: 126, rotateDeg: -8 },
];

const BANG_CARGAR_T2: readonly ComicPopupSpec[] = [
  { delayMs: 350, rightPct: 14, bottomPct: 56, widthPx: 122, rotateDeg: -12 },
  { delayMs: 480, rightPct: 3.5, bottomPct: 43, widthPx: 132, rotateDeg: 9 },
];

const BANG_CARGAR_T3: readonly ComicPopupSpec[] = [
  { delayMs: 345, rightPct: 15, bottomPct: 58, widthPx: 124, rotateDeg: -14 },
  { delayMs: 455, rightPct: 3, bottomPct: 48, widthPx: 130, rotateDeg: 10 },
  { delayMs: 565, rightPct: 8, bottomPct: 36, widthPx: 142, rotateDeg: -6 },
];

export const MongraalSkillVfxOverlay: React.FC<MongraalSkillVfxOverlayProps> = ({
  skillType,
  tier = 1,
  vfxKey = 0,
  enemyFrame,
  heroFrame,
}) => {
  const { heroScale, feetXPct: heroFeetXPct, heroBottomPct, isHeroScaled } = resolveHeroVfxFrame(
    heroFrame,
    407,
    380,
    0.255,
    0.62
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const containerSize = useVfxContainerSize(containerRef, `${skillType}-${tier}-${vfxKey}`);
  const [triggeredBullets, setTriggeredBullets] = useState<number[]>([]);
  const [triggeredMuzzles, setTriggeredMuzzles] = useState<number[]>([]);
  const [triggeredPopups, setTriggeredPopups] = useState<number[]>([]);

  const isSupported =
    skillType === 'mongraal_tiro_normal' || skillType === 'mongraal_cargar_y_disparar';
  const isChargedShot = skillType === 'mongraal_cargar_y_disparar';

  const activeBullets: readonly BulletSpec[] = isChargedShot
    ? tier === 3
      ? CARGAR_DISPARAR_T3
      : tier === 2
      ? CARGAR_DISPARAR_T2
      : CARGAR_DISPARAR_T1
    : tier === 3
    ? TIRO_NORMAL_T3
    : tier === 2
    ? TIRO_NORMAL_T2
    : TIRO_NORMAL_T1;

  const activeMuzzles: readonly MuzzleBlastSpec[] = isChargedShot
    ? tier === 3
      ? MUZZLES_CARGAR_T3
      : tier === 2
      ? MUZZLES_CARGAR_T2
      : MUZZLES_CARGAR_T1
    : tier === 3
    ? MUZZLES_TIRO_T3
    : tier === 2
    ? MUZZLES_TIRO_T2
    : MUZZLES_TIRO_T1;

  const activePopups: readonly ComicPopupSpec[] = isChargedShot
    ? tier === 3
      ? BANG_CARGAR_T3
      : tier === 2
      ? BANG_CARGAR_T2
      : BANG_CARGAR_T1
    : tier === 3
    ? BANG_TIRO_T3
    : tier === 2
    ? BANG_TIRO_T2
    : BANG_TIRO_T1;

  useEffect(() => {
    setTriggeredBullets([]);
    setTriggeredMuzzles([]);
    setTriggeredPopups([]);

    if (!isSupported || !skillType) return;

    const timers: number[] = [];

    activeBullets.forEach((b, idx) => {
      timers.push(window.setTimeout(() => setTriggeredBullets((prev) => [...prev, idx]), b.delayMs));
    });

    activeMuzzles.forEach((m, idx) => {
      timers.push(window.setTimeout(() => setTriggeredMuzzles((prev) => [...prev, idx]), m.delayMs));
    });

    activePopups.forEach((p, idx) => {
      timers.push(window.setTimeout(() => setTriggeredPopups((prev) => [...prev, idx]), p.delayMs));
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [skillType, tier, vfxKey, isSupported]);

  useEffect(() => {
    if (!isSupported || !skillType || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 380;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { enemyX, enemyY } = resolveEnemyVfxFrame(enemyFrame, width, height);
    resolveHeroVfxFrame(heroFrame, width, height);

    const gunStartX = isHeroScaled
      ? Math.max(width * 0.05, width * (heroFeetXPct / 100) - width * 0.01 * heroScale)
      : width * 0.24;
    const gunStartY = isHeroScaled
      ? height * (1 - (heroBottomPct + Math.max(4, 37 * heroScale)) / 100)
      : height * 0.56;

    const particles: CanvasParticle[] = [];
    let rafId = 0;
    const startTime = performance.now();

    const spawnReloadBurst = () => {
      const count = 18 + tier * 6;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.28;
        const speed = 1.6 + Math.random() * 3.6;
        particles.push({
          x: gunStartX - 8,
          y: gunStartY + 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          size: 2.6 + Math.random() * 2.4,
          life: 0,
          maxLife: 18 + Math.random() * 12,
          color: i % 2 === 0 ? '#fde047' : '#ef4444',
          trail: true,
          shape: 'spark',
        });
      }
      particles.push({
        x: gunStartX - 10,
        y: gunStartY,
        vx: -2.4 - Math.random() * 1.4,
        vy: -5.4 - Math.random() * 1.6,
        size: 6,
        life: 0,
        maxLife: 34,
        color: '#f59e0b',
        trail: false,
        shape: 'casing',
        gravity: 0.28,
        rotation: 0.1,
        vr: 0.36,
      });
    };

    const spawnShotBurst = (originY: number, isHeavy: boolean) => {
      const smokeCount = isHeavy ? 12 + tier * 3 : 8 + tier * 2;
      for (let i = 0; i < smokeCount; i++) {
        particles.push({
          x: gunStartX + 10,
          y: originY,
          vx: 1.8 + Math.random() * 4.4,
          vy: (Math.random() - 0.5) * 3.0,
          size: (isHeavy ? 9 : 7) + Math.random() * 10,
          life: 0,
          maxLife: 22 + Math.random() * 14,
          color: i % 3 === 0 ? '#fdba74' : '#78716c',
          trail: false,
          shape: 'smoke',
        });
      }
      particles.push({
        x: gunStartX - 4,
        y: originY - 4,
        vx: -2.6 - Math.random() * 1.4,
        vy: -5.0 - Math.random() * 1.6,
        size: isHeavy ? 7 : 6,
        life: 0,
        maxLife: 32,
        color: '#fbbf24',
        trail: false,
        shape: 'casing',
        gravity: 0.25,
        rotation: 0.2,
        vr: -0.4,
      });
    };

    const spawnBulletImpactBurst = (impactY: number, isHeavy: boolean) => {
      const sparkCount = isHeavy ? 28 + tier * 8 : 20 + tier * 6;
      for (let i = 0; i < sparkCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * (6.2 + tier * 1.5);
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 24,
          y: impactY + (Math.random() - 0.5) * 26,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2.8 + Math.random() * (3.6 + tier * 0.7),
          life: 0,
          maxLife: 20 + Math.random() * 14,
          color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#ef4444' : '#fb923c',
          trail: true,
          shape: 'spark',
          gravity: 0.08,
        });
      }
    };

    const timers: number[] = [];

    if (isChargedShot) {
      spawnReloadBurst();
    }

    activeBullets.forEach((b, idx) => {
      timers.push(
        window.setTimeout(() => {
          const shotY = gunStartY + (idx % 2 === 0 ? -6 : 6);
          spawnShotBurst(shotY, isChargedShot);
        }, b.delayMs)
      );
      timers.push(
        window.setTimeout(() => {
          spawnBulletImpactBurst(enemyY + (idx - 0.5) * 14, isChargedShot);
        }, b.delayMs + 165)
      );
    });

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        if (p.gravity) p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        if (p.vr && p.rotation !== undefined) p.rotation += p.vr;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = p.shape === 'smoke' ? alpha * 0.42 : alpha;

        if (p.shape === 'casing') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation ?? 0);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
          ctx.strokeRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8);
        } else if (p.shape === 'spark' && p.trail) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, p.size * 0.72);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(
            p.x,
            p.y,
            p.size * (p.shape === 'smoke' ? 1 + (p.life / p.maxLife) * 0.9 : 1),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < 1250 || particles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [skillType, tier, vfxKey, isSupported, isChargedShot, enemyFrame, heroFrame, heroScale, heroFeetXPct, heroBottomPct, isHeroScaled]);

  const bulletShaderFilter =
    tier === 3
      ? 'url(#mongraal-bullet-t3-shader)'
      : tier === 2
      ? 'url(#mongraal-bullet-t2-shader)'
      : 'url(#mongraal-bullet-t1-shader)';

  return (
    <>
      {/* Motor de Shaders SVG de Mongraal (Pistola Pesada Carmesí & Plomo Demoníaco) */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="mongraal-bullet-t1-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#f97316" floodOpacity="0.94" result="amberGlow" />
            <feMerge>
              <feMergeNode in="amberGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mongraal-bullet-t2-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03 0.09" numOctaves="1" seed="11" result="heatNoise">
              <animate attributeName="baseFrequency" values="0.025 0.08; 0.055 0.16; 0.025 0.08" dur="0.2s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="heatNoise" scale="1.9" xChannelSelector="R" yChannelSelector="G" result="livingTracer" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#ef4444" floodOpacity="0.96" result="crimsonGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fde047" floodOpacity="0.9" result="goldRim" />
            <feMerge>
              <feMergeNode in="crimsonGlow" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="livingTracer" />
            </feMerge>
          </filter>

          <filter id="mongraal-bullet-t3-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.036 0.11" numOctaves="2" seed="19" result="heatNoise">
              <animate attributeName="baseFrequency" values="0.028 0.085; 0.068 0.18; 0.028 0.085" dur="0.16s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="heatNoise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="livingTracer" />
            <feDropShadow dx="0" dy="0" stdDeviation="4.4" floodColor="#dc2626" floodOpacity="0.98" result="crimsonCorona" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#fef08a" floodOpacity="0.96" result="goldOverdrive" />
            <feMerge>
              <feMergeNode in="crimsonCorona" />
              <feMergeNode in="goldOverdrive" />
              <feMergeNode in="livingTracer" />
            </feMerge>
          </filter>

          <filter id="mongraal-muzzle-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.6" floodColor="#ef4444" floodOpacity="0.95" result="crimsonGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#fef08a" floodOpacity="0.9" result="yellowRim" />
            <feMerge>
              <feMergeNode in="crimsonGlow" />
              <feMergeNode in="yellowRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mongraal-bang-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#dc2626" floodOpacity="0.95" result="fireGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#fde047" floodOpacity="0.94" result="goldRim" />
            <feMerge>
              <feMergeNode in="fireGlow" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* SHADERS DEL SPRITE DE MONGRAAL: Aura Infernal Carmesí & Plomo Ámbar */}
          <filter id="mongraal-hero-shader-t1" x="-25%" y="-25%" width="150%" height="150%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="dilated" />
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.075" numOctaves="2" seed="7" result="hellNoise">
              <animate attributeName="baseFrequency" values="0.02 0.06; 0.045 0.12; 0.02 0.06" dur="0.32s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="dilated" in2="hellNoise" scale="3.8" xChannelSelector="R" yChannelSelector="G" result="wavyAura" />
            <feFlood floodColor="#f97316" floodOpacity="0.92" result="amberColor" />
            <feComposite in="amberColor" in2="wavyAura" operator="in" result="amberAura" />
            <feGaussianBlur in="amberAura" stdDeviation="3.4" result="amberCorona" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#fef08a" floodOpacity="0.8" result="crispRim" />
            <feMerge>
              <feMergeNode in="amberCorona" />
              <feMergeNode in="crispRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mongraal-hero-shader-t2" x="-30%" y="-30%" width="160%" height="160%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="3.4" result="dilated" />
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.082" numOctaves="2" seed="12" result="hellNoise">
              <animate attributeName="baseFrequency" values="0.024 0.07; 0.054 0.135; 0.024 0.07" dur="0.26s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="dilated" in2="hellNoise" scale="5.2" xChannelSelector="R" yChannelSelector="G" result="wavyAura" />
            <feFlood floodColor="#ef4444" floodOpacity="0.96" result="crimsonColor" />
            <feComposite in="crimsonColor" in2="wavyAura" operator="in" result="crimsonAura" />
            <feGaussianBlur in="crimsonAura" stdDeviation="4.6" result="crimsonCorona" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#fde047" floodOpacity="0.88" result="goldRim" />
            <feMerge>
              <feMergeNode in="crimsonCorona" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mongraal-hero-shader-t3" x="-35%" y="-35%" width="170%" height="170%">
            <feMorphology in="SourceAlpha" operator="dilate" radius="4.6" result="dilated" />
            <feTurbulence type="fractalNoise" baseFrequency="0.034 0.092" numOctaves="3" seed="17" result="hellNoise">
              <animate attributeName="baseFrequency" values="0.028 0.08; 0.066 0.16; 0.028 0.08" dur="0.2s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="dilated" in2="hellNoise" scale="6.8" xChannelSelector="R" yChannelSelector="G" result="wavyAura" />
            <feFlood floodColor="#dc2626" floodOpacity="1" result="deepCrimson" />
            <feComposite in="deepCrimson" in2="wavyAura" operator="in" result="crimsonAura" />
            <feGaussianBlur in="crimsonAura" stdDeviation="6.2" result="outerCorona" />
            <feFlood floodColor="#fef08a" floodOpacity="0.96" result="goldOverdrive" />
            <feComposite in="goldOverdrive" in2="dilated" operator="in" result="goldRim" />
            <feGaussianBlur in="goldRim" stdDeviation="1.6" result="goldRimGlow" />
            <feMerge>
              <feMergeNode in="outerCorona" />
              <feMergeNode in="goldRimGlow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="mongraal-hero-oversprite-shader" x="-20%" y="-20%" width="140%" height="140%">
            <feMorphology in="SourceAlpha" operator="erode" radius="3.2" result="innerCore" />
            <feComposite in="SourceAlpha" in2="innerCore" operator="out" result="fresnelRim" />
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.14" numOctaves="2" seed="25" result="shimmerNoise">
              <animate attributeName="baseFrequency" values="0.02 0.12; 0.045 0.22; 0.02 0.12" dur="0.28s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="fresnelRim" in2="shimmerNoise" scale="4.0" xChannelSelector="R" yChannelSelector="G" result="rippledRim" />
            <feFlood floodColor="#fef08a" floodOpacity="0.96" result="amberFlood" />
            <feComposite in="amberFlood" in2="rippledRim" operator="in" result="amberRim" />
            <feGaussianBlur in="amberRim" stdDeviation="1.6" result="amberBloom" />
            <feMerge>
              <feMergeNode in="amberBloom" />
              <feMergeNode in="amberRim" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {isSupported && (
        <div
          ref={containerRef}
          key={`mongraal-vfx-${skillType}-${tier}-${vfxKey}`}
          className="absolute inset-0 pointer-events-none z-[25] overflow-visible select-none"
        >
          <style>{`
            @keyframes mongraalBulletFly {
              0% {
                transform: translate(0px, 0px) scale(0.55);
                opacity: 0;
              }
              14% {
                transform: translate(calc(var(--fly-x, 240px) * 0.16), calc(var(--fly-y, 0px) * 0.16)) scale(1.08);
                opacity: 1;
              }
              76% {
                transform: translate(calc(var(--fly-x, 240px) * 0.88), calc(var(--fly-y, 0px) * 0.88)) scale(1.0);
                opacity: 1;
              }
              100% {
                transform: translate(var(--fly-x, 240px), var(--fly-y, 0px)) scale(0.84);
                opacity: 0;
              }
            }

            @keyframes mongraalMuzzleBurst {
              0% {
                transform: scale(0.22) rotate(var(--blast-rot, 0deg));
                opacity: 0;
              }
              24% {
                transform: scale(1.18) rotate(calc(var(--blast-rot, 0deg) + 12deg));
                opacity: 1;
              }
              68% {
                transform: scale(0.96) rotate(calc(var(--blast-rot, 0deg) + 18deg));
                opacity: 0.9;
              }
              100% {
                transform: scale(1.26) rotate(calc(var(--blast-rot, 0deg) + 28deg));
                opacity: 0;
              }
            }

            @keyframes mongraalReloadSpin {
              0% { transform: translate(-50%, 50%) scale(0.45) rotate(0deg); opacity: 0; }
              32% { transform: translate(-50%, 50%) scale(1.15) rotate(145deg); opacity: 1; }
              84% { transform: translate(-50%, 50%) scale(0.96) rotate(320deg); opacity: 0.92; }
              100% { transform: translate(-50%, 50%) scale(1.35) rotate(360deg); opacity: 0; }
            }

            @keyframes mongraalComicPop {
              0% {
                transform: scale(0.24) rotate(-14deg);
                opacity: 0;
              }
              24% {
                transform: scale(1.2) rotate(4deg);
                opacity: 1;
              }
              44% {
                transform: scale(0.95) rotate(-2deg);
                opacity: 1;
              }
              76% {
                transform: scale(1.05) rotate(1deg);
                opacity: 0.96;
              }
              100% {
                transform: translateY(-10px) scale(1.14) rotate(5deg);
                opacity: 0;
              }
            }
          `}</style>

          {/* Motor de partículas 60fps: chispas, humo de pólvora y casquillos giratorios */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          {/* Aro dorado giratorio de recarga de tambor (Cargar y Disparar) */}
          {isChargedShot && (
            <div
              style={{
                left: `${(isHeroScaled ? Math.max(4, heroFeetXPct + (21 - 24.8) * heroScale) : 21).toFixed(2)}%`,
                bottom: `${(isHeroScaled ? heroBottomPct + Math.max(4, 37 * heroScale) : 42).toFixed(2)}%`,
                animation: 'mongraalReloadSpin 0.28s cubic-bezier(0.22,1,0.36,1) forwards',
              }}
              className="absolute z-20 pointer-events-none"
            >
              <svg viewBox="0 0 80 80" className="w-16 h-16 drop-shadow-[0_0_14px_rgba(250,204,21,0.95)]">
                <circle cx="40" cy="40" r="30" fill="none" stroke="#fde047" strokeWidth="5" strokeDasharray="14 8" />
                <circle cx="40" cy="40" r="18" fill="#450a0a" stroke="#ef4444" strokeWidth="3.5" />
                <circle cx="40" cy="27" r="4" fill="#fef08a" />
                <circle cx="51" cy="34" r="4" fill="#fef08a" />
                <circle cx="51" cy="46" r="4" fill="#fef08a" />
                <circle cx="40" cy="53" r="4" fill="#fef08a" />
                <circle cx="29" cy="46" r="4" fill="#fef08a" />
                <circle cx="29" cy="34" r="4" fill="#fef08a" />
              </svg>
            </div>
          )}

          {/* Fogonazos en cañón y explosiones de pólvora en impacto */}
          {triggeredMuzzles.map((idx) => {
            const m = activeMuzzles[idx];
            if (!m) return null;
            const isEnemyBlast = m.rightPct !== undefined;
            const muzzleLeftPct =
              m.leftPct !== undefined
                ? isHeroScaled
                  ? Math.max(4, heroFeetXPct + (m.leftPct - 24.8) * heroScale)
                  : m.leftPct
                : undefined;
            const muzzleBottomPct =
              m.leftPct !== undefined && isHeroScaled
                ? heroBottomPct + Math.max(3, (m.bottomPct - 5) * heroScale)
                : m.bottomPct;
            const scaledSizePx = Math.round(m.sizePx * heroScale);
            return (
              <div
                key={`mongraal-muzzle-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-20 overflow-visible flex items-center justify-center"
                style={{
                  ...(isEnemyBlast
                    ? getEnemyDomPositionStyle(enemyFrame, m.rightPct!, m.bottomPct, 'body')
                    : {
                        left: muzzleLeftPct !== undefined ? `${muzzleLeftPct.toFixed(2)}%` : undefined,
                        bottom: `${muzzleBottomPct.toFixed(2)}%`,
                      }),
                  width: `${scaledSizePx}px`,
                  height: `${scaledSizePx}px`,
                }}
              >
                <img
                  src="/assets/combat/mongraal_vfx_muzzle.webp"
                  alt="Fogonazo de Revólver Pesado"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  style={
                    {
                      '--blast-rot': `${m.rotateDeg}deg`,
                      filter: 'url(#mongraal-muzzle-shader)',
                      animation: 'mongraalMuzzleBurst 0.36s cubic-bezier(0.16,1,0.3,1) forwards',
                    } as React.CSSProperties
                  }
                />
              </div>
            );
          })}

          {/* Proyectiles pesados supersónicos vectorizados del cañón al rival */}
          {triggeredBullets.map((idx) => {
            const b = activeBullets[idx];
            if (!b) return null;
            const handLeftPct = isHeroScaled
              ? Math.max(4, heroFeetXPct + (b.startLeftPct - 24.8) * heroScale)
              : b.startLeftPct;
            const handBottomPct = isHeroScaled
              ? heroBottomPct + Math.max(4, (b.startBottomPct - 5) * heroScale)
              : b.startBottomPct;
            const elemW = Math.round(b.widthPx * heroScale);
            const elemH = Math.round(b.widthPx * 0.45 * heroScale);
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
                key={`mongraal-bullet-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-20 overflow-visible"
                style={
                  {
                    left: `${handLeftPct.toFixed(2)}%`,
                    bottom: `${handBottomPct.toFixed(2)}%`,
                    width: `${elemW}px`,
                    height: `${elemH}px`,
                    '--fly-x': `${vec.flyX.toFixed(1)}px`,
                    '--fly-y': `${vec.flyY.toFixed(1)}px`,
                    animation: `${isChargedShot ? '0.32s' : '0.35s'} cubic-bezier(0.16,0.9,0.28,1) forwards mongraalBulletFly`,
                  } as React.CSSProperties
                }
              >
                <img
                  src="/assets/combat/mongraal_vfx_bullet.webp"
                  alt="Bala Pesada"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  style={{
                    transform: `rotate(${(vec.angleDeg + b.angleDeg).toFixed(2)}deg) scale(${b.scale})`,
                    filter: bulletShaderFilter,
                  }}
                />
              </div>
            );
          })}

          {/* Onomatopeyas cómic BANG! sobre el enemigo */}
          {triggeredPopups.map((idx) => {
            const p = activePopups[idx];
            if (!p) return null;
            return (
              <div
                key={`mongraal-popup-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-30 overflow-visible"
                style={{
                  ...getEnemyDomPositionStyle(enemyFrame, p.rightPct, p.bottomPct, 'head'),
                  width: `${p.widthPx}px`,
                  height: `${Math.round(p.widthPx * 0.72)}px`,
                  transform: `rotate(${p.rotateDeg}deg)`,
                  ...getHeroScaledImpactStyle(heroFrame, `rotate(${p.rotateDeg}deg)`),
                }}
              >
                <img
                  src="/assets/combat/mongraal_vfx_bang.webp"
                  alt="BANG!"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  style={{
                    filter: 'url(#mongraal-bang-shader)',
                    animation: 'mongraalComicPop 0.54s cubic-bezier(0.175,0.885,0.32,1.275) forwards',
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
