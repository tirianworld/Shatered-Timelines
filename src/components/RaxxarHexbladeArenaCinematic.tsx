import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import { HeroCinematicShaderOverlay } from './HeroCinematicShaderOverlay';

import raxxarRomanColosseumBgJpg from '../assets/images/raxxar_roman_colosseum_bg_1796298204767.jpg';
import raxxarInfernalPointArmPng from '../assets/images/raxxar_infernal_pose_point_arm.webp';
import raxxarInfernalCloseupPng from '../assets/images/raxxar_infernal_pose_closeup.webp';
import raxxarInfernalPointSidePng from '../assets/images/raxxar_infernal_pose_pointing_side.webp';
import raxxarInfernalFlamesPng from '../assets/images/raxxar_infernal_crimson_flames.webp';
import raxxarInfernalFlamesVfxWebp from '../assets/images/raxxar_infernal_flames_vfx.webp';
import raxxarInfernalSigilWebp from '../assets/images/raxxar_infernal_sigil.webp';

interface RaxxarHexbladeArenaCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface CrimsonEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  sway: number;
  vSway: number;
  alpha: number;
  hot: boolean;
}

interface FlameBurst {
  active: boolean;
  hitIndex: number;
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
}

interface FlameSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  hot: boolean;
}

const EMBER_COUNT = 44;
const BURST_POOL_SIZE = 6;
const SPARK_POOL_SIZE = 72;

const PRELOAD_URLS = [
  raxxarRomanColosseumBgJpg,
  raxxarInfernalPointArmPng,
  raxxarInfernalCloseupPng,
  raxxarInfernalPointSidePng,
  raxxarInfernalFlamesPng,
  raxxarInfernalFlamesVfxWebp,
  raxxarInfernalSigilWebp,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Cinemática Definitiva de Contraataque para Raxxar — «Ira de Represión Infernal»:
 * 1) Al invocarse como contraataque, Raxxar señala con el dedo al enemigo agresor.
 * 2) El sello de juicio carmesí marca al objetivo y un torbellino de llamas rojo intenso
 *    lo envuelve por completo mientras las explosiones ígneas consumen el campo.
 */
export const RaxxarHexbladeArenaCinematic: React.FC<
  RaxxarHexbladeArenaCinematicProps
> = ({
  phase,
  config,
  ultimateLevel,
  hitCount,
  damageTally,
  lastHitDamage,
  targetEnemySpriteUrl,
  targetEnemyName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageCameraRef = useRef<HTMLDivElement | null>(null);
  const raxxarSideRef = useRef<HTMLImageElement | null>(null);
  const enemyWrapRef = useRef<HTMLDivElement | null>(null);
  const flamesBackImgRef = useRef<HTMLImageElement | null>(null);
  const sigilImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastTriggeredHit: 0,
    pendingHits: [] as number[],
  });

  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === raxxarInfernalFlamesPng) flamesBackImgRef.current = img;
      if (url === raxxarInfernalSigilWebp) sigilImgRef.current = img;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }, []);

  useEffect(() => {
    const prev = stateRef.current;
    if (prev.phase !== phase) {
      prev.phase = phase;
      if (phase === 'cutin') {
        prev.lastTriggeredHit = 0;
        prev.pendingHits.length = 0;
      }
    }
    if (hitCount > prev.lastTriggeredHit && (phase === 'barrage' || phase === 'climax' || phase === 'total')) {
      for (let h = prev.lastTriggeredHit + 1; h <= Math.min(5, hitCount); h++) {
        prev.pendingHits.push(h);
      }
      prev.lastTriggeredHit = hitCount;
    }
    prev.hitCount = hitCount;
  }, [phase, hitCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const ensureImg = (ref: React.MutableRefObject<HTMLImageElement | null>, src: string) => {
      if (!ref.current) {
        const im = new Image();
        im.decoding = 'async';
        im.src = src;
        ref.current = im;
      }
      return ref.current;
    };

    const flamesImg = ensureImg(flamesBackImgRef, raxxarInfernalFlamesPng);

    let cw = Math.max(320, Math.floor(canvas.clientWidth || 390));
    let ch = Math.max(480, Math.floor(canvas.clientHeight || 620));
    canvas.width = cw;
    canvas.height = ch;

    const syncSize = () => {
      const nw = Math.max(320, Math.floor(canvas.clientWidth || 390));
      const nh = Math.max(480, Math.floor(canvas.clientHeight || 620));
      if (nw !== cw || nh !== ch) {
        cw = nw;
        ch = nh;
        canvas.width = cw;
        canvas.height = ch;
      }
    };

    const embers: CrimsonEmber[] = Array.from({ length: EMBER_COUNT }, () => ({
      x: rand(0, cw),
      y: rand(0, ch),
      vx: rand(-24, 34),
      vy: rand(-140, -55),
      size: rand(2.2, 5.8),
      sway: rand(0, Math.PI * 2),
      vSway: rand(2.5, 5.5),
      alpha: rand(0.45, 0.95),
      hot: Math.random() > 0.45,
    }));

    const bursts: FlameBurst[] = Array.from({ length: BURST_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.45,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
    }));
    let burstCursor = 0;

    const sparks: FlameSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 18,
      life: 0,
      maxLife: 0.3,
      hot: false,
    }));
    let sparkCursor = 0;

    const spawnSparks = (x: number, y: number, count: number, speedMul: number) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(140, 480) * speedMul;
        s.active = true;
        s.x = x + rand(-22, 22);
        s.y = y + rand(-34, 34);
        s.vx = Math.cos(ang) * spd;
        s.vy = Math.sin(ang) * spd - 140;
        s.len = rand(12, 32) * speedMul;
        s.life = 0;
        s.maxLife = rand(0.22, 0.44);
        s.hot = Math.random() > 0.52;
      }
    };

    let pointKick = 0;
    let enemyShake = 0;
    let infernoIntensity = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let totalAge = 0;

    const triggerHit = (hitNum: number) => {
      const originX = cw * 0.43;
      const originY = ch * 0.45;
      const targetX = cw * 0.72 + rand(-10, 10);
      const targetY = ch * 0.50 + rand(-16, 12);

      const slot = bursts[burstCursor];
      burstCursor = (burstCursor + 1) % BURST_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = hitNum >= 5 ? 0.65 : 0.42;
      slot.originX = originX;
      slot.originY = originY;
      slot.targetX = targetX;
      slot.targetY = targetY;

      const isClimax = hitNum >= 5;
      pointKick = isClimax ? 1.5 : 1.05;
      enemyShake = isClimax ? 1.85 : 1.15;
      infernoIntensity = Math.min(1.6, infernoIntensity + (isClimax ? 0.65 : 0.3));
      camImpulseX = isClimax ? -11 : -5;
      camImpulseY = isClimax ? 7 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isClimax ? 0.08 : 0.032;

      spawnSparks(targetX, targetY, isClimax ? 28 : 14, isClimax ? 1.45 : 1.0);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      totalAge += dt;
      syncSize();

      const st = stateRef.current;
      const inBarrage =
        st.phase === 'barrage' || st.phase === 'climax' || st.phase === 'total';

      if (!inBarrage) {
        infernoIntensity *= Math.exp(-6 * dt);
      }

      while (st.pendingHits.length > 0) {
        triggerHit(st.pendingHits.shift()!);
      }

      const dampFast = Math.exp(-11.5 * dt);
      const dampMed = Math.exp(-7.5 * dt);
      pointKick *= dampFast;
      enemyShake *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      infernoIntensity = Math.max(inBarrage ? 0.55 : 0, infernoIntensity * Math.exp(-1.8 * dt));

      if (inBarrage) {
        if (raxxarSideRef.current) {
          const lungeX = pointKick * 12;
          const lungeScale = 1 + pointKick * 0.035;
          raxxarSideRef.current.style.transform = `translate3d(${lungeX.toFixed(1)}px, ${(pointKick * -2).toFixed(1)}px, 0) scale(${lungeScale.toFixed(3)})`;
        }

        if (enemyWrapRef.current) {
          const sx = Math.sin(totalAge * 58) * enemyShake * 8;
          const sy = Math.cos(totalAge * 47) * enemyShake * 6;
          const flinchScale = 1 - enemyShake * 0.035;
          enemyWrapRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${flinchScale.toFixed(3)})`;
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.03 + clamp01(st.hitCount / 5) * 0.05 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      ctx.clearRect(0, 0, cw, ch);

      // PASS 1: RISING CRIMSON HELLFIRE EMBERS (ALL PHASES)
      ctx.globalCompositeOperation = 'lighter';
      const boost = st.phase === 'smashcut' ? 1.85 : inBarrage ? 1.55 + infernoIntensity * 0.45 : 1.0;
      for (let i = 0; i < EMBER_COUNT; i++) {
        const p = embers[i];
        p.sway += p.vSway * dt;
        p.x += (p.vx * boost + Math.sin(p.sway) * 24) * dt;
        p.y += p.vy * boost * dt;
        if (p.y < -20) {
          p.y = ch + rand(8, 32);
          p.x = rand(0, cw);
        }
        if (p.x < -20) p.x = cw + 12;
        if (p.x > cw + 20) p.x = -12;

        ctx.globalAlpha = p.alpha;
        const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, p.size * 2.1);
        grad.addColorStop(0, p.hot ? '#fed7aa' : '#fca5a5');
        grad.addColorStop(0.42, p.hot ? '#ef4444' : '#dc2626');
        grad.addColorStop(1, 'rgba(127,29,29,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // PASS 2: POINTING JUDGMENT BEAM & INTENSE CRIMSON HELLFIRE COLUMN AROUND TARGET
      if (inBarrage) {
        const fingerX = cw * 0.43;
        const fingerY = ch * 0.445;
        const targetX = cw * 0.72;
        const targetY = ch * 0.50;

        // Continuous glowing crimson verdict tether from Raxxar's pointing fingertip to enemy
        const beamAlpha = clamp01(0.32 + pointKick * 0.48);
        const beamGrad = ctx.createLinearGradient(fingerX, fingerY, targetX, targetY);
        beamGrad.addColorStop(0, 'rgba(254,202,202,0.95)');
        beamGrad.addColorStop(0.35, 'rgba(239,68,68,0.88)');
        beamGrad.addColorStop(1, 'rgba(185,28,28,0.12)');
        ctx.globalAlpha = beamAlpha;
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 4 + pointKick * 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fingerX, fingerY);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();

        // Roaring flame tongues rising over enemy via canvas sprite draw
        if (flamesImg.complete && flamesImg.naturalWidth > 0) {
          const pulse = 1 + Math.sin(totalAge * 13) * 0.06 + infernoIntensity * 0.14;
          const fw = 245 * pulse;
          const fh = 295 * pulse;
          ctx.globalAlpha = clamp01(0.55 + infernoIntensity * 0.25);
          ctx.drawImage(flamesImg, targetX - fw * 0.5, targetY - fh * 0.54, fw, fh);
        }

        // Per-Hit Infernal Flame Bursts & Shockwaves
        for (let i = 0; i < BURST_POOL_SIZE; i++) {
          const b = bursts[i];
          if (!b.active) continue;
          b.age += dt;
          if (b.age >= b.maxAge) {
            b.active = false;
            continue;
          }
          const t = clamp01(b.age / b.maxAge);
          const alpha = t < 0.18 ? t / 0.18 : Math.pow(1 - (t - 0.18) / 0.82, 1.3);
          const isClimax = b.hitIndex >= 5;

          // Crimson pointing lance bolt
          const lead = Math.min(1, t / 0.14);
          const bx = b.originX + (b.targetX - b.originX) * lead;
          const by = b.originY + (b.targetY - b.originY) * lead;
          ctx.globalAlpha = alpha * 0.92;
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = isClimax ? 18 : 11;
          ctx.beginPath();
          ctx.moveTo(b.originX, b.originY);
          ctx.lineTo(bx, by);
          ctx.stroke();

          ctx.strokeStyle = '#fecaca';
          ctx.lineWidth = isClimax ? 6 : 3.5;
          ctx.beginPath();
          ctx.moveTo(b.originX, b.originY);
          ctx.lineTo(bx, by);
          ctx.stroke();

          // Crimson fireball core bloom over enemy
          const bloomR = (isClimax ? 160 : 105) * (0.45 + t * 0.85);
          const bloom = ctx.createRadialGradient(b.targetX, b.targetY, 4, b.targetX, b.targetY, bloomR);
          bloom.addColorStop(0, 'rgba(254,226,226,0.92)');
          bloom.addColorStop(0.28, 'rgba(239,68,68,0.85)');
          bloom.addColorStop(0.65, 'rgba(185,28,28,0.42)');
          bloom.addColorStop(1, 'rgba(127,29,29,0)');
          ctx.globalAlpha = alpha * (isClimax ? 0.95 : 0.78);
          ctx.fillStyle = bloom;
          ctx.beginPath();
          ctx.arc(b.targetX, b.targetY, bloomR, 0, Math.PI * 2);
          ctx.fill();

          // Expanding crimson ring
          const ringR = (isClimax ? 175 : 105) * t;
          ctx.globalAlpha = alpha * 0.8;
          ctx.strokeStyle = isClimax ? '#fb923c' : '#f87171';
          ctx.lineWidth = isClimax ? 4.5 : 2.5;
          ctx.beginPath();
          ctx.ellipse(b.targetX, b.targetY, ringR, ringR * 0.56, -0.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Scorching flame sparks radiating off enemy
        for (let i = 0; i < SPARK_POOL_SIZE; i++) {
          const sp = sparks[i];
          if (!sp.active) continue;
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sp.active = false;
            continue;
          }
          const frac = sp.life / sp.maxLife;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= Math.exp(-3.8 * dt);
          sp.vy -= 120 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - frac * 0.45);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - frac * 0.45);

          ctx.globalAlpha = (1 - frac) * 0.95;
          ctx.strokeStyle = sp.hot ? '#fed7aa' : '#ef4444';
          ctx.lineWidth = sp.hot ? 2.6 : 2.2;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const npLv = Math.max(1, ultimateLevel);
  const overchargePct = Math.min(500, 100 + (npLv - 1) * 50);
  const inCutinOrTruename = phase === 'cutin' || phase === 'truename';
  const inTruename = phase === 'truename';
  const inSmashcut = phase === 'smashcut';
  const inBarrage = phase === 'barrage' || phase === 'climax' || phase === 'total';
  const hitsLanded = Math.min(5, Math.max(0, hitCount));
  const stageLabel =
    hitsLanded >= 5
      ? `¡INFIERNO CARMESÍ! 5 / 5`
      : hitsLanded >= 2
        ? `LLAMAS ROJO INTENSO · ${hitsLanded} / 5`
        : `SEÑALANDO AL AGRESOR · ${hitsLanded} / 5`;

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. ROMAN COLOSSEUM ARENA BACKDROP */}
      <img
        src={raxxarRomanColosseumBgJpg}
        alt="Coliseo romano iluminado por llamas carmesí en la definitiva de Raxxar"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          transform: inSmashcut
            ? 'scale(1.14) translate3d(0, -6px, 0)'
            : inBarrage
              ? 'scale(1.09) translate3d(-4px, -4px, 0)'
              : inTruename
                ? 'scale(1.05) translate3d(0, -3px, 0)'
                : 'scale(1.01)',
        }}
      />

      {/* Warm Crimson Arena Rim Vignette (keeps Colosseum clearly visible) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background: inSmashcut
            ? 'radial-gradient(circle at 46% 42%, rgba(239,68,68,0.22) 0%, rgba(127,29,29,0.28) 58%, rgba(12,4,4,0.58) 100%)'
            : 'radial-gradient(circle at 50% 42%, rgba(220,38,38,0.12) 0%, rgba(28,8,6,0.18) 65%, rgba(10,4,4,0.5) 100%)',
        }}
      />

      {/* GPU WebGL Shader: Crimson Hellfire Columns & Pointing Judgment Ray */}
      <HeroCinematicShaderOverlay
        variant="raxxar_infernal_flames"
        phase={phase}
        hitCount={hitCount}
        className="absolute inset-0 w-full h-full z-[6]"
      />

      {/* 2 & 3. CONTINUOUS BEAT 1 & 2 (CUTIN -> TRUENAME): SMOOTH CROSS-FADE & GLIDING POSE */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex flex-col items-center justify-end pointer-events-none transition-all duration-300 ease-out"
        style={{
          opacity: inCutinOrTruename ? 1 : 0,
          transform: inCutinOrTruename ? 'scale(1)' : 'scale(1.06)',
        }}
      >
        <div
          className="absolute top-6 inset-x-0 text-center z-30 px-4 transition-opacity duration-300"
          style={{ opacity: phase === 'cutin' ? 1 : 0 }}
        >
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: '#fca5a5',
              textShadow: '0 2px 10px rgba(0,0,0,0.96)',
            }}
          >
            CONTRAATAQUE ACTIVADO · {config.npClassification}
          </div>
          <div
            className="mx-auto mt-1.5 w-28 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #ef4444, #fb923c, #ef4444, transparent)',
            }}
          />
        </div>

        <img
          src={raxxarInfernalSigilWebp}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute bottom-[98px] w-[280px] h-[280px] object-contain animate-[celestialRuneSpin_10s_linear_infinite] pointer-events-none transition-opacity duration-500"
          style={{
            opacity: inTruename ? 0.72 : 0.9,
            filter: 'drop-shadow(0 0 22px rgba(239,68,68,0.85))',
          }}
        />

        <div
          className="relative w-[320px] h-[385px] flex items-end justify-center transition-transform duration-500 ease-out"
          style={{
            transform: inTruename
              ? 'translate3d(0, -118px, 0) scale(1.02)'
              : 'translate3d(0, -44px, 0) scale(1)',
          }}
        >
          <img
            src={raxxarInfernalPointArmPng}
            alt="Raxxar señalando con el dedo en el Coliseo romano"
            referrerPolicy="no-referrer"
            className="w-[305px] h-[375px] object-contain kairon-draw-follow"
            style={{
              filter: 'drop-shadow(0 8px 24px rgba(220,38,38,0.58))',
            }}
          />
        </div>

        {/* Unboxed True Name Calligraphy Veil fading smoothly during truename */}
        <div
          className={`absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 transition-all duration-300 ease-out ${
            inTruename
              ? 'opacity-100 translate-y-0 fgo-truename-veil'
              : 'opacity-0 translate-y-3'
          }`}
        >
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(20,3,3,0.84) 18%, rgba(28,4,4,0.92) 50%, rgba(20,3,3,0.84) 82%, transparent 100%)',
            }}
          />
          <div
            className="w-[82%] h-[1.5px] mb-2.5"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #dc2626 26%, #fb923c 50%, #dc2626 74%, transparent 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
            <span style={{ color: '#fca5a5' }}>{config.epithet}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-orange-300/95">CONTRAATAQUE · 5 GOLPES</span>
          </div>
          <h2
            className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #fff1f2 8%, #fca5a5 46%, #ef4444 96%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 2px 12px rgba(0,0,0,0.65)',
            }}
          >
            {config.trueName}
          </h2>
          <div
            className="w-[68%] h-[1.5px] mt-2.5 fgo-truename-shine"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #7f1d1d 20%, #fb923c 50%, #7f1d1d 80%, transparent 100%)',
            }}
          />
          <div
            className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
            style={{ color: '#fed7aa' }}
          >
            Overcharge {overchargePct}%
          </div>
        </div>
      </div>

      {/* 4. BEAT 3 (SMASHCUT): FIERCE ANIME CLOSE-UP WITH SMOOTH CROSS-FADE & EDGE FEATHER */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex items-end justify-center overflow-hidden pointer-events-none transition-all duration-300 ease-out"
        style={{
          opacity: inSmashcut ? 1 : 0,
          transform: inSmashcut
            ? 'scale(1)'
            : inBarrage
              ? 'scale(1.1)'
              : 'scale(0.95)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-80 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.88) 28%, rgba(249,115,22,0.72) 64%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          }}
        />
        <img
          src={raxxarInfernalCloseupPng}
          alt="Primer plano feroz de Raxxar señalando con el dedo envuelto en fuego carmesí"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-[395px] h-[440px] object-contain ${
            inSmashcut || inBarrage ? 'kairon-closeup-aim' : ''
          }`}
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 86% 84% at 50% 46%, #000 58%, rgba(0,0,0,0.45) 82%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 86% 84% at 50% 46%, #000 58%, rgba(0,0,0,0.45) 82%, transparent 100%)',
            filter: 'drop-shadow(0 0 24px rgba(239,68,68,0.65))',
          }}
        />
      </div>

      {/* 5. BEAT 4 & 5 (BARRAGE, CLIMAX & TOTAL): RAXXAR POINTS ON LEFT WHILE ENEMY IS ENGULFED IN CRIMSON FLAMES */}
      <div
        className="relative z-20 w-full h-full transition-all duration-[400ms] ease-out"
        style={{
          opacity: inBarrage ? 1 : 0,
          transform: inBarrage ? 'scale(1)' : 'scale(0.97)',
        }}
      >
        {/* RAXXAR ON LEFT SIDE FULLY FRAMED (NO EDGE CLIPPING) POINTING INDEX FINGER TOWARD ENEMY */}
        <div className="absolute left-[4px] bottom-[22px] z-20 w-[252px] h-[340px] pointer-events-none overflow-visible">
          <img
            ref={raxxarSideRef}
            src={raxxarInfernalPointSidePng}
            alt="Raxxar señalando con el dedo al enemigo mientras arde en llamas rojo intenso"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain will-change-transform"
            style={{
              filter: 'drop-shadow(0 6px 24px rgba(220,38,38,0.6))',
            }}
          />
        </div>

        {/* TARGET ENEMY ON RIGHT ENGULFED IN TOWERING INTENSE CRIMSON FLAMES */}
        {targetEnemySpriteUrl && (
          <div className="absolute right-[10px] top-[23%] z-20 w-[214px] h-[252px] flex items-center justify-center pointer-events-none overflow-visible">
            {/* Alpha-Transparent Crimson Judgment Seal behind the burning enemy */}
            <img
              src={raxxarInfernalSigilWebp}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute w-[230px] h-[230px] object-contain opacity-90 animate-[celestialRuneSpin_6s_linear_infinite]"
              style={{
                filter: 'drop-shadow(0 0 20px rgba(239,68,68,0.95))',
              }}
            />

            {/* Back layer of crimson hellfire pillar */}
            <img
              src={raxxarInfernalFlamesPng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute -bottom-3 w-[235px] h-[275px] object-contain opacity-95 transition-transform duration-300 ease-out"
              style={{
                transform:
                  phase === 'climax' || phase === 'total'
                    ? 'scale(1.24, 1.28)'
                    : 'scale(1.06, 1.1)',
                filter: 'saturate(1.35) drop-shadow(0 0 24px rgba(220,38,38,0.95))',
              }}
            />

            {/* Enemy Sprite being scorched inside the flames */}
            <div
              ref={enemyWrapRef}
              className="relative z-10 w-full h-full flex items-center justify-center will-change-transform"
            >
              <img
                src={targetEnemySpriteUrl}
                alt={targetEnemyName || 'Enemigo envuelto en llamas'}
                referrerPolicy="no-referrer"
                className="w-[178px] h-[188px] object-contain transition-all duration-300"
                style={{
                  filter:
                    phase === 'climax' || phase === 'total'
                      ? 'sepia(0.45) hue-rotate(-35deg) saturate(2.2) brightness(1.08) drop-shadow(0 0 22px rgba(239,68,68,0.98))'
                      : 'sepia(0.28) hue-rotate(-28deg) saturate(1.75) drop-shadow(0 0 16px rgba(220,38,38,0.92))',
                }}
              />
            </div>

            {/* Alpha-Transparent Front Swirling Crimson Hellfire Flames wrapping around enemy */}
            <img
              src={raxxarInfernalFlamesVfxWebp}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute z-20 -bottom-4 w-[245px] h-[280px] object-contain opacity-92 pointer-events-none transition-transform duration-300 ease-out"
              style={{
                transform:
                  phase === 'climax' || phase === 'total'
                    ? 'scale(1.26, 1.3) scaleX(-1)'
                    : 'scale(1.08, 1.12) scaleX(-1)',
                filter:
                  'saturate(1.35) drop-shadow(0 0 18px rgba(239,68,68,0.85))',
              }}
            />

            {/* Per-Hit Floating Burn/Fire Damage Numbers */}
            {hitCount > 0 && lastHitDamage > 0 && (
              <div
                key={`raxxar-hit-pop-${hitCount}`}
                className="absolute z-40 pointer-events-none fgo-hit-punch"
                style={{
                  top: `${8 + ((hitCount * 17) % 34)}%`,
                  left: `${8 + ((hitCount * 21) % 36)}%`,
                }}
              >
                <span
                  className="block text-[32px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: hitCount >= 5 ? '#fed7aa' : '#fee2e2',
                    textShadow:
                      hitCount >= 5
                        ? '0 2px 0 #7f1d1d, 0 0 20px rgba(239,68,68,0.98)'
                        : '0 2px 0 #7f1d1d, 0 0 14px rgba(220,38,38,0.95)',
                  }}
                >
                  {lastHitDamage.toLocaleString('es-ES')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top-Left 5-Wave Crimson Flame Counter */}
        <div className="absolute top-4 left-4 z-40 pointer-events-none">
          <div
            className="text-[9px] font-black tracking-[0.24em] uppercase"
            style={{
              color: hitsLanded >= 5 ? '#fed7aa' : '#fca5a5',
              textShadow: '0 2px 6px rgba(0,0,0,0.95)',
            }}
          >
            {stageLabel}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => {
              const struck = hitsLanded >= n;
              const isLatest = hitsLanded === n;
              return (
                <span
                  key={n}
                  className="block h-[4px] -skew-x-12 transition-all duration-150"
                  style={{
                    width: n === 5 ? '24px' : '14px',
                    backgroundColor: struck
                      ? isLatest
                        ? '#fed7aa'
                        : '#ef4444'
                      : 'rgba(255,255,255,0.22)',
                    boxShadow: struck
                      ? '0 0 10px rgba(239,68,68,0.95)'
                      : 'none',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
        {hitCount > 0 && (
          <div
            key={`raxxar-fgo-counter-${hitCount}`}
            className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
          >
            <div className="flex items-baseline justify-end gap-1.5">
              <span
                className="text-[38px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fca5a5',
                  textShadow: '0 2px 0 #7f1d1d, 0 0 16px rgba(239,68,68,0.95)',
                }}
              >
                {hitCount}
              </span>
              <span
                className="text-[13px] font-black italic uppercase tracking-wider"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fed7aa',
                  textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                }}
              >
                {hitCount === 1 ? 'HIT' : 'HITS'}
              </span>
            </div>

            <div
              className="ml-auto w-[144px] h-[2px] my-1 -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #ef4444 55%, #fed7aa 100%)',
              }}
            />

            <div className="flex items-baseline justify-end gap-1.5">
              <span
                className="text-[9px] font-bold tracking-[0.2em] uppercase"
                style={{
                  color: '#fecaca',
                  textShadow: '0 1px 4px rgba(0,0,0,0.95)',
                }}
              >
                TOTAL
              </span>
              <span
                className="text-[22px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#ffffff',
                  textShadow: '0 2px 0 #7f1d1d, 0 0 12px rgba(239,68,68,0.85)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 6. 60FPS ADDITIVE CANVAS OVERLAY: RISING EMBERS, POINTING RAY & HELLFIRE BURSTS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 z-30 w-full h-full pointer-events-none"
      />
    </div>
  );
};
