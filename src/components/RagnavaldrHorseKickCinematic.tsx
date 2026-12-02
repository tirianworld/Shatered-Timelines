import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import ragnavaldrBgJpg from '../assets/images/ragnavaldr_ash_desert_bg_1795872546539.jpg';
import ragnavaldrHumanPng from '../assets/images/hero_ult_ragnavaldr.webp';
import ragnavaldrHorseRearPng from '../assets/images/ragnavaldr_ult_horse_rear.webp';
import ragnavaldrHorseCloseupPng from '../assets/images/ragnavaldr_ult_horse_closeup.webp';
import ragnavaldrHorseKickPng from '../assets/images/ragnavaldr_ult_horse_kick.webp';
import ragnavaldrImpactPng from '../assets/images/ragnavaldr_ult_impact.webp';
import ragnavaldrShatterPng from '../assets/images/ragnavaldr_ult_shatter.webp';
import ragnavaldrVfxAtlasPng from '../assets/images/ragnavaldr_ult_vfx_atlas.webp';

interface RagnavaldrHorseKickCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface KineticParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  life: number;
  maxLife: number;
  cellX: number;
  cellY: number;
  rot: number;
  vRot: number;
  alphaPeak: number;
  gravity: number;
}

interface SonicRing {
  active: boolean;
  x: number;
  y: number;
  rStart: number;
  rEnd: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface PrimalSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  isCrimson: boolean;
}

const VFX_POOL_SIZE = 34;
const RING_POOL_SIZE = 12;
const SPARK_POOL_SIZE = 40;
const VFX_CELL = 128; // 384x384 3x3 atlas -> 128px per cell

const PRELOAD_URLS = [
  ragnavaldrBgJpg,
  ragnavaldrHumanPng,
  ragnavaldrHorseRearPng,
  ragnavaldrHorseCloseupPng,
  ragnavaldrHorseKickPng,
  ragnavaldrImpactPng,
  ragnavaldrShatterPng,
  ragnavaldrVfxAtlasPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/**
 * Fluid Wild-Shape Horse Transformation + Thunderous Neigh + Devastating Bucking Kick ("Coz")
 * bespoke 60fps cinematic for Ragnavaldr.
 *
 *  - cutin:    Northern Kalirian standing-stone highland moor; Ragnavaldr roars in primal human form ->
 *              explosive cyan/crimson Wild Shape vortex -> smooth GPU cross-fade into the colossal rearing warhorse.
 *  - truename: Rearing stallion throws its head back and NEIGHES ("RELINCHO") with expanding sonic frost-cyan
 *              soundwave rings + unboxed Ice-Blood FGO True Name Calligraphy.
 *  - smashcut: Fierce anime close-up of the transformed Ragnavaldr warhorse neighing with snorting vapor.
 *  - barrage/climax: The colossal warhorse rears on the left, pivots down onto its front hooves, and unleashes
 *              a thunderous bucking double hind-leg kick ("¡COZ!") straight into the enemy on the right, triggering
 *              shattering frost-cyan rocks, kinetic starburst impact, and launching the enemy backward before the
 *              pure-white damage flash returns smoothly to combat.
 */
export const RagnavaldrHorseKickCinematic: React.FC<RagnavaldrHorseKickCinematicProps> = ({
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
  const horseRearRef = useRef<HTMLImageElement | null>(null);
  const horseKickRef = useRef<HTMLImageElement | null>(null);
  const impactStarRef = useRef<HTMLImageElement | null>(null);
  const shatterRef = useRef<HTMLImageElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const enemyGlowRef = useRef<HTMLDivElement | null>(null);

  const vfxAtlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastHitProcessed: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === ragnavaldrVfxAtlasPng) vfxAtlasRef.current = img;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }, []);

  useEffect(() => {
    const prev = stateRef.current;
    if (prev.phase !== phase) {
      prev.phase = phase;
      prev.phaseEnteredAt = performance.now();
      if (phase === 'cutin') {
        prev.lastHitProcessed = 0;
        prev.pendingHits.length = 0;
      }
    }
    if (hitCount > prev.lastHitProcessed && (phase === 'barrage' || phase === 'climax')) {
      for (let h = prev.lastHitProcessed + 1; h <= hitCount; h++) {
        prev.pendingHits.push(h);
      }
      prev.lastHitProcessed = hitCount;
    }
    prev.hitCount = hitCount;
  }, [phase, hitCount]);

  // Unified 60FPS Zero-GC Engine: Sonic Neigh Rings, Hoof-Kick Shatter Debris, Dust & Buck Choreographer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let atlasImg = vfxAtlasRef.current;
    if (!atlasImg) {
      atlasImg = new Image();
      atlasImg.decoding = 'async';
      atlasImg.src = ragnavaldrVfxAtlasPng;
      vfxAtlasRef.current = atlasImg;
    }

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

    const vfxPool: KineticParticle[] = Array.from({ length: VFX_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 64,
      grow: 0.4,
      life: 0,
      maxLife: 0.5,
      cellX: 0,
      cellY: 0,
      rot: 0,
      vRot: 0,
      alphaPeak: 0.94,
      gravity: 0,
    }));
    let vfxCursor = 0;

    const rings: SonicRing[] = Array.from({ length: RING_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      rStart: 14,
      rEnd: 180,
      life: 0,
      maxLife: 0.55,
      color: '#67e8f9',
      lineWidth: 5,
    }));
    let ringCursor = 0;

    const sparks: PrimalSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3.4,
      life: 0,
      maxLife: 0.7,
      isCrimson: false,
    }));
    let sparkCursor = 0;

    const spawnVfx = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      cellIdx: number,
      gravity = 0,
    ) => {
      const p = vfxPool[vfxCursor];
      vfxCursor = (vfxCursor + 1) % VFX_POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.grow = rand(0.28, 0.72);
      p.life = 0;
      p.maxLife = maxLife;
      p.cellX = (cellIdx % 3) * VFX_CELL;
      p.cellY = Math.floor(cellIdx / 3) * VFX_CELL;
      p.rot = rand(-0.6, 0.6);
      p.vRot = rand(-2.8, 2.8);
      p.alphaPeak = rand(0.84, 0.98);
      p.gravity = gravity;
    };

    const spawnRing = (
      x: number,
      y: number,
      rStart: number,
      rEnd: number,
      maxLife: number,
      color: string,
      lineWidth: number,
    ) => {
      const r = rings[ringCursor];
      ringCursor = (ringCursor + 1) % RING_POOL_SIZE;
      r.active = true;
      r.x = x;
      r.y = y;
      r.rStart = rStart;
      r.rEnd = rEnd;
      r.life = 0;
      r.maxLife = maxLife;
      r.color = color;
      r.lineWidth = lineWidth;
    };

    const spawnSpark = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      isCrimson: boolean,
    ) => {
      const s = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
      s.active = true;
      s.x = x;
      s.y = y;
      s.vx = vx;
      s.vy = vy;
      s.size = size;
      s.life = 0;
      s.maxLife = maxLife;
      s.isCrimson = isCrimson;
    };

    let sparkAccum = 0;
    let neighRingAccum = 0;
    let morphBurstSpawned = false;
    let kickImpulse = 0;
    let impactPulse = 0;
    let enemyLaunch = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let totalTime = 0;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      totalTime += dt;
      syncSize();

      const st = stateRef.current;
      const phaseElapsed = (now - st.phaseEnteredAt) / 1000;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';

      // Hoof impact point right on the enemy's chest on the right side
      const impactX = cw * 0.72;
      const impactY = ch * 0.54;

      // Wild Shape transformation burst in cutin
      if (st.phase === 'cutin') {
        if (!morphBurstSpawned && phaseElapsed > 0.28) {
          morphBurstSpawned = true;
          spawnRing(cw * 0.5, ch * 0.62, 24, 210, 0.45, '#67e8f9', 6);
          spawnRing(cw * 0.5, ch * 0.62, 16, 170, 0.38, '#ef4444', 5);
          for (let i = 0; i < 10; i++) {
            const ang = rand(-Math.PI, Math.PI);
            const spd = rand(110, 290);
            spawnVfx(
              cw * 0.5 + rand(-30, 30),
              ch * 0.6 + rand(-40, 40),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 40,
              rand(48, 88),
              rand(0.32, 0.54),
              i % 2 === 0 ? 0 : 1,
            );
          }
        }
      } else {
        morphBurstSpawned = false;
      }

      // Expanding sonic NEIGH ("RELINCHO") rings radiating from the rearing warhorse's roaring mouth during truename & smashcut
      if (st.phase === 'truename' || st.phase === 'smashcut') {
        neighRingAccum += dt * (st.phase === 'smashcut' ? 6.5 : 4.2);
        while (neighRingAccum >= 1) {
          neighRingAccum -= 1;
          const rx = st.phase === 'smashcut' ? cw * 0.68 : cw * 0.61;
          const ry = st.phase === 'smashcut' ? ch * 0.56 : ch * 0.25;
          spawnRing(rx, ry, 16, 220, 0.52, Math.random() < 0.65 ? '#67e8f9' : '#fca5a5', 5);
        }
      }

      // Process each strike hit (1..5): windup hoof stomps -> MASSIVE DEVASTATING DOUBLE HIND-LEG KICK ("¡COZ!")
      while (st.pendingHits.length > 0) {
        const h = st.pendingHits.shift()!;
        const isFinalKick = h >= 5;
        const isHeavyKick = h >= 3;

        kickImpulse = isFinalKick ? 1.8 : isHeavyKick ? 1.25 : 0.72;
        impactPulse = isFinalKick ? 1.85 : isHeavyKick ? 1.15 : 0.65;
        enemyLaunch = isFinalKick ? 1.85 : isHeavyKick ? 1.1 : 0.65;
        camImpulseX = isFinalKick ? 14 : isHeavyKick ? 8.5 : 4.5;
        camImpulseY = isFinalKick ? -10 : 5;
        camZoomPulse = isFinalKick ? 0.085 : 0.036;

        // Kinetic hoof-strike shockwave rings
        spawnRing(
          impactX,
          impactY,
          20,
          isFinalKick ? 260 : 175,
          isFinalKick ? 0.46 : 0.34,
          isFinalKick ? '#fef08a' : '#67e8f9',
          isFinalKick ? 8 : 5,
        );
        if (isHeavyKick) {
          spawnRing(impactX, impactY, 12, 220, 0.42, '#ef4444', 6);
        }

        // Flying shattered rock chunks, kinetic starbursts, and wind dust clouds
        const burstCnt = isFinalKick ? 12 : 6;
        for (let i = 0; i < burstCnt; i++) {
          const ang = rand(-Math.PI * 0.68, Math.PI * 0.42);
          const spd = rand(140, isFinalKick ? 460 : 310);
          const cellChoice =
            i % 4 === 0 ? 2 : i % 4 === 1 ? 3 : i % 4 === 2 ? 7 : 5;
          spawnVfx(
            impactX + rand(-26, 26),
            impactY + rand(-34, 34),
            Math.cos(ang) * spd + (isFinalKick ? 90 : 30),
            Math.sin(ang) * spd - 40,
            rand(44, isFinalKick ? 104 : 74),
            rand(0.32, 0.58),
            cellChoice,
            cellChoice === 3 || cellChoice === 7 ? 260 : 0,
          );
        }

        for (let i = 0; i < (isFinalKick ? 18 : 8); i++) {
          spawnSpark(
            impactX + rand(-34, 34),
            impactY + rand(-44, 44),
            rand(-120, 360),
            rand(-260, 140),
            rand(2.6, 5.8),
            rand(0.32, 0.72),
            i % 2 === 0,
          );
        }
      }

      // Smooth exponential damping
      const dampFast = Math.exp(-11 * dt);
      const dampMed = Math.exp(-7.2 * dt);
      kickImpulse *= dampMed;
      impactPulse *= Math.exp(-8.2 * dt);
      enemyLaunch *= dampFast;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;

      // Ambient drifting northern frost-cyan & crimson rage embers across ALL phases
      sparkAccum += dt * (inBarrage ? 30 : 14);
      while (sparkAccum >= 1) {
        sparkAccum -= 1;
        spawnSpark(
          inBarrage ? rand(cw * 0.25, cw * 0.85) : rand(16, cw - 16),
          inBarrage ? ch * 0.68 + rand(-60, 40) : ch + rand(0, 12),
          rand(-45, 95),
          rand(-210, -75),
          rand(2, 4.4),
          rand(0.55, 1.15),
          Math.random() < 0.45,
        );
      }

      // 60FPS Fluid Choreographer for Barrage/Climax (Rear -> Pivot -> DEVASTATING BUCKING KICK!)
      if (inBarrage) {
        const p = clamp01(phaseElapsed / 1.15);
        // Smooth quick pivot from rearing warhorse -> full bucking hind-leg kick!
        const toKick = smoothstep(0.08, 0.25, p);

        if (horseRearRef.current) {
          horseRearRef.current.style.opacity = (1 - toKick).toFixed(3);
          horseRearRef.current.style.transform = `translate3d(${(-toKick * 16).toFixed(1)}px, ${(toKick * 12).toFixed(1)}px, 0) rotate(${(-toKick * 14).toFixed(1)}deg) scale(${(1 - toKick * 0.08).toFixed(3)})`;
        }
        if (horseKickRef.current) {
          // Explosive rearward kick thrust toward the enemy on every strike, snapping hard on the final Coz!
          const lungeX = -26 + toKick * 34 + kickImpulse * 28;
          const buckY = Math.sin(totalTime * 14) * 3 - kickImpulse * 12;
          const buckRot = -4 - kickImpulse * 6.5;
          const buckScale = 0.92 + toKick * 0.12 + kickImpulse * 0.08;
          horseKickRef.current.style.opacity = toKick.toFixed(3);
          horseKickRef.current.style.transform = `translate3d(${lungeX.toFixed(1)}px, ${buckY.toFixed(1)}px, 0) rotate(${buckRot.toFixed(2)}deg) scale(${buckScale.toFixed(3)})`;
        }

        // Explosive kinetic hoof-impact starburst & shattering frost-cyan rocks at enemy impact point
        if (impactStarRef.current) {
          const a = clamp01(impactPulse * 0.98);
          const s = 0.55 + impactPulse * 0.62;
          impactStarRef.current.style.opacity = a.toFixed(3);
          impactStarRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${(totalTime * 42).toFixed(1)}deg) scale(${s.toFixed(3)})`;
        }
        if (shatterRef.current) {
          const a = clamp01(impactPulse * 0.92);
          const s = 0.52 + impactPulse * 0.56;
          shatterRef.current.style.opacity = a.toFixed(3);
          shatterRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${s.toFixed(3)})`;
        }

        // Enemy violently sent flying back & tilted by the colossal horse kick!
        if (enemyRef.current) {
          const flyX = enemyLaunch * 28 + Math.sin(totalTime * 48) * enemyLaunch * 4;
          const flyY = -enemyLaunch * 16;
          const flyRot = enemyLaunch * 18;
          const sqX = 1 - enemyLaunch * 0.14;
          const sqY = 1 + enemyLaunch * 0.1;
          enemyRef.current.style.transform = `translate3d(${flyX.toFixed(1)}px, ${flyY.toFixed(1)}px, 0) rotate(${flyRot.toFixed(1)}deg) scale(${sqX.toFixed(3)}, ${sqY.toFixed(3)})`;
        }
        if (enemyGlowRef.current) {
          enemyGlowRef.current.style.opacity = clamp01(impactPulse * 0.72).toFixed(3);
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + toKick * 0.032 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      // CLEAR & DRAW ADDITIVE SONIC NEIGH RINGS, SHATTERING ROCKS & SPARKS
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      // Expanding sonic neigh & kinetic shockwave rings
      for (let i = 0; i < RING_POOL_SIZE; i++) {
        const r = rings[i];
        if (!r.active) continue;
        r.life += dt;
        if (r.life >= r.maxLife) {
          r.active = false;
          continue;
        }
        const t = r.life / r.maxLife;
        const rad = r.rStart + (r.rEnd - r.rStart) * easeOutCubic(t);
        ctx.globalAlpha = Math.pow(1 - t, 1.35) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.5, r.lineWidth * (1 - t * 0.7));
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      const atlasReady = atlasImg.complete && atlasImg.naturalWidth > 0;
      if (atlasReady) {
        for (let i = 0; i < VFX_POOL_SIZE; i++) {
          const p = vfxPool[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          const t = p.life / p.maxLife;
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.exp(-2.2 * dt);
          p.rot += p.vRot * dt;

          const alpha =
            t < 0.14 ? (t / 0.14) * p.alphaPeak : Math.pow(1 - (t - 0.14) / 0.86, 1.2) * p.alphaPeak;
          const sz = p.size * (0.7 + t * p.grow);
          const half = sz * 0.5;
          const cosR = Math.cos(p.rot);
          const sinR = Math.sin(p.rot);

          ctx.globalAlpha = clamp01(alpha);
          ctx.setTransform(cosR, sinR, -sinR, cosR, p.x, p.y);
          ctx.drawImage(atlasImg, p.cellX, p.cellY, VFX_CELL, VFX_CELL, -half, -half, sz, sz);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      for (let i = 0; i < SPARK_POOL_SIZE; i++) {
        const s = sparks[i];
        if (!s.active) continue;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          continue;
        }
        const t = s.life / s.maxLife;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.exp(-2.4 * dt);

        ctx.globalAlpha = (1 - t) * 0.94;
        ctx.fillStyle = s.isCrimson ? '#f87171' : '#67e8f9';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - t * 0.45), 0, Math.PI * 2);
        ctx.fill();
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
  const inBarrage = phase === 'barrage' || phase === 'climax';

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE GRAY ASH DESERT WITH DISTANT RUINS BACKGROUND */}
      <img
        src={ragnavaldrBgJpg}
        alt="Desierto de cenizas gris con ruinas en la lejanía"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          transform:
            phase === 'smashcut'
              ? 'scale(1.18) translate3d(0, -10px, 0)'
              : inBarrage
                ? 'scale(1.1) translate3d(-6px, -4px, 0)'
                : phase === 'truename'
                  ? 'scale(1.06) translate3d(0, -4px, 0)'
                  : 'scale(1.02)',
        }}
      />

      {/* Gray ash wasteland subtle depth vignette + kinetic battle flash tint */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background: inBarrage
            ? 'radial-gradient(circle at 68% 50%, rgba(103,232,249,0.2) 0%, rgba(220,38,38,0.16) 46%, rgba(12,14,18,0.58) 100%)'
            : phase === 'smashcut'
              ? 'radial-gradient(circle at 50% 42%, rgba(239,68,68,0.26) 0%, rgba(30,41,59,0.28) 54%, rgba(10,12,16,0.72) 100%)'
              : 'radial-gradient(circle at 50% 44%, rgba(226,232,240,0.04) 0%, rgba(15,17,22,0.22) 62%, rgba(8,10,14,0.62) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): RAGNAVALDR ROARS -> WILD SHAPE TRANSFORMATION INTO COLOSSAL WARHORSE */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[42px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#a5f3fc',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              FORMA SALVAJE · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-32 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #ef4444, #a5f3fc, #ef4444, transparent)',
              }}
            />
          </div>

          {/* Primal transformation flash behind Ragnavaldr */}
          <div
            aria-hidden="true"
            className="absolute bottom-[90px] w-[320px] h-[320px] rounded-full pointer-events-none z-[8] mix-blend-screen ragnavaldr-horse-emerge"
            style={{
              background:
                'radial-gradient(circle, rgba(165,243,252,0.68) 0%, rgba(239,68,68,0.36) 44%, transparent 72%)',
            }}
          />

          <div className="relative w-[360px] h-[380px] flex items-end justify-center">
            <img
              src={ragnavaldrHumanPng}
              alt="Ragnavaldr desatando su furia druídica"
              referrerPolicy="no-referrer"
              className="absolute bottom-[6px] z-10 w-[290px] h-[335px] object-contain ragnavaldr-human-morph"
            />
            <img
              src={ragnavaldrHorseRearPng}
              alt="Ragnavaldr transformado en caballo de guerra encabritado"
              referrerPolicy="no-referrer"
              className="absolute bottom-[6px] z-20 w-[325px] h-[365px] object-contain ragnavaldr-horse-emerge"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): TRANSFORMED WARHORSE REARS HIGH AND NEIGHES FURIOUSLY ("¡RELINCHO!") */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <img
            src={ragnavaldrHorseRearPng}
            alt="Ragnavaldr relinchando furiosamente"
            referrerPolicy="no-referrer"
            className="relative bottom-[126px] z-20 w-[325px] h-[360px] object-contain ragnavaldr-horse-neigh"
          />

          {/* Unboxed Ice-Blood FGO True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(10,16,24,0.84) 18%, rgba(16,10,14,0.94) 50%, rgba(10,16,24,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #ef4444 26%, #a5f3fc 50%, #ef4444 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#a5f3fc' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-red-300">RELINCHO Y COZ</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #ecfeff 8%, #67e8f9 46%, #dc2626 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #7f1d1d 20%, #a5f3fc 50%, #7f1d1d 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#cffafe' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): FIERCE ANIME CLOSE-UP OF THE WARHORSE NEIGHING ("¡¡HIII-AAAAGH!!") */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-76 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.82) 28%, rgba(103,232,249,0.74) 64%, transparent 100%)',
            }}
          />
          <img
            src={ragnavaldrHorseCloseupPng}
            alt="Primer plano del relincho feroz de Ragnavaldr"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[390px] h-[410px] object-contain ragnavaldr-closeup-neigh"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): WARHORSE PIVOTS AND DELIVERS A DEVASTATING DOUBLE HIND-LEG KICK ("¡COZ!") */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* RAGNAVALDR WARHORSE RIG ON LEFT: REARING -> BUCKING DOUBLE HIND-LEG KICK STRAIGHT AT THE ENEMY */}
          <div className="absolute left-[-18px] bottom-[56px] z-[24] w-[285px] h-[310px] pointer-events-none">
            <img
              ref={horseRearRef}
              src={ragnavaldrHorseRearPng}
              alt="Ragnavaldr encabritado"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={horseKickRef}
              src={ragnavaldrHorseKickPng}
              alt="Ragnavaldr lanzando una coz devastadora"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY LAUNCHED VIOLENTLY BACKWARD BY THE HORSE KICK */}
          {targetEnemySpriteUrl && (
            <div className="absolute right-[6px] top-[35%] z-[22] w-[198px] h-[220px] flex items-center justify-center pointer-events-none">
              <div
                ref={enemyRef}
                className="relative w-full h-full flex items-center justify-center will-change-transform"
              >
                <img
                  src={targetEnemySpriteUrl}
                  alt={targetEnemyName || 'Enemigo'}
                  referrerPolicy="no-referrer"
                  className="w-[184px] h-[196px] object-contain"
                />
                <div
                  ref={enemyGlowRef}
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full mix-blend-screen"
                  style={{
                    opacity: 0,
                    background:
                      'radial-gradient(circle at 42% 50%, rgba(254,240,138,0.92) 0%, rgba(239,68,68,0.68) 48%, transparent 74%)',
                  }}
                />
              </div>

              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`rag-hit-pop-${hitCount}`}
                  className="absolute z-40 pointer-events-none fgo-hit-punch"
                  style={{
                    top: `${6 + ((hitCount * 17) % 34)}%`,
                    left: `${6 + ((hitCount * 23) % 36)}%`,
                  }}
                >
                  <span
                    className="block text-[32px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: hitCount >= 5 ? '#fef9c3' : '#a5f3fc',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #7f1d1d, 0 0 18px rgba(239,68,68,0.98)'
                          : '0 2px 0 #083344, 0 0 12px rgba(34,211,238,0.92)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* SHATTERING FROST-CYAN ROCK SHOCKWAVE AT HOOF IMPACT */}
          <img
            ref={shatterRef}
            src={ragnavaldrShatterPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute left-[70%] top-[54%] z-[26] w-[275px] h-[275px] object-contain pointer-events-none mix-blend-screen will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          />

          {/* COLOSSAL KINETIC HOOF-KICK IMPACT STARBURST */}
          <img
            ref={impactStarRef}
            src={ragnavaldrImpactPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute left-[68%] top-[53%] z-[27] w-[290px] h-[290px] object-contain pointer-events-none mix-blend-screen will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          />

          {/* Top-Left Minimalist Callout (zero pills/boxes) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#a5f3fc',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              FORMA EQUINA · COZ DEVASTADORA
            </div>
            <div
              className="mt-1 w-[132px] h-[2px] -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, #a5f3fc 0%, #ef4444 58%, transparent 100%)',
              }}
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`rag-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#ecfeff',
                    textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(103,232,249,0.95)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fca5a5',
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
                    'linear-gradient(90deg, transparent 0%, #ef4444 34%, #a5f3fc 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO TOTAL
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#ecfeff',
                  textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(239,68,68,0.92)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#67e8f9' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS SONIC NEIGH RINGS, SHATTERING ROCKS & SPARKS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
