import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import arlemFertonStableBgJpg from '../assets/images/arlem_ferton_stable_bg_1795863948177.jpg';
import arlemPoseTunePng from '../assets/images/arlem_ult_pose_tune.webp';
import arlemPoseStrumPng from '../assets/images/arlem_ult_pose_strum.webp';
import arlemPoseCloseupPng from '../assets/images/arlem_ult_pose_closeup.webp';
import arlemPoseCommandPng from '../assets/images/arlem_ult_pose_command.webp';
import arlemElementalPng from '../assets/images/arlem_ult_elemental.webp';
import arlemNotesAtlasPng from '../assets/images/arlem_ult_notes_atlas.webp';
import arlemMusicWavePng from '../assets/images/arlem_ult_music_wave.webp';
import arlemFireBurstPng from '../assets/images/arlem_ult_fire_burst.webp';

interface ArlemFertonIllusionCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface BurningNoteParticle {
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
  swayPhase: number;
  alphaPeak: number;
}

interface FireBurstFx {
  active: boolean;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  scale: number;
  rot: number;
}

interface EmberSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const NOTE_POOL_SIZE = 34;
const BURST_POOL_SIZE = 6;
const EMBER_POOL_SIZE = 38;
const NOTE_CELL = 128; // 384x384 3x3 atlas -> 128px per cell

const PRELOAD_URLS = [
  arlemFertonStableBgJpg,
  arlemPoseTunePng,
  arlemPoseStrumPng,
  arlemPoseCloseupPng,
  arlemPoseCommandPng,
  arlemElementalPng,
  arlemNotesAtlasPng,
  arlemMusicWavePng,
  arlemFireBurstPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Fluid 4-Pose Ferton Mansion Stable + Burning Music + Illusory Fire Elemental Ultimate for Arlem Díaz.
 *
 * Zero-lag 60fps architecture:
 *  - cutin:    Nocturnal Ferton Mansion horse stable; smooth GPU cross-fade Pose 1 (tune) -> Pose 2 (passionate lute strum)
 *              as glowing musical notes ignite into flames off his lute strings.
 *  - truename: Pose 2 held as the burning musical staff ribbon coils up behind Arlem, awakening the shimmering
 *              translucent silhouette of the illusory Fire Elemental + unboxed FGO Calligraphy.
 *  - smashcut: Pose 3 extreme anime close-up grinning fiercely while shredding the climax chord.
 *  - barrage/climax: Arlem smoothly cross-fades Pose 2 (strum) -> Pose 4 (maestro summon command) on the left of the stable
 *              while the colossal translucent illusory Fire Elemental (with shimmering heat-mirage ghost double-layer)
 *              materializes from the burning music wave and unleashes 5 roaring fire-damage strikes on the enemy,
 *              followed by a pure-white impact flash displaying total fire damage -> smooth fade into combat.
 */
export const ArlemFertonIllusionCinematic: React.FC<ArlemFertonIllusionCinematicProps> = ({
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
  const poseStrumRef = useRef<HTMLImageElement | null>(null);
  const poseCommandRef = useRef<HTMLImageElement | null>(null);
  const musicWaveRef = useRef<HTMLImageElement | null>(null);
  const elementalMainRef = useRef<HTMLImageElement | null>(null);
  const elementalGhostRef = useRef<HTMLImageElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);

  const notesAtlasRef = useRef<HTMLImageElement | null>(null);
  const fireBurstRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastHitProcessed: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  // Pre-decode all sprites once on mount so pose cross-fades and illusion shimmers stay locked at 60fps
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === arlemNotesAtlasPng) notesAtlasRef.current = img;
      if (url === arlemFireBurstPng) fireBurstRef.current = img;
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

  // Unified 60FPS Zero-GC Engine: Burning Musical Notes + Illusory Fire Elemental Lunge & Mirage Shimmer + Fire Bursts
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

    const notesImg = ensureImg(notesAtlasRef, arlemNotesAtlasPng);
    const burstImg = ensureImg(fireBurstRef, arlemFireBurstPng);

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

    const notes: BurningNoteParticle[] = Array.from({ length: NOTE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 40,
      grow: 0.35,
      life: 0,
      maxLife: 0.9,
      cellX: 0,
      cellY: 0,
      rot: 0,
      vRot: 0,
      swayPhase: 0,
      alphaPeak: 0.95,
    }));
    let noteCursor = 0;

    const bursts: FireBurstFx[] = Array.from({ length: BURST_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      age: 0,
      maxAge: 0.36,
      scale: 1,
      rot: 0,
    }));
    let burstCursor = 0;

    const embers: EmberSpark[] = Array.from({ length: EMBER_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      life: 0,
      maxLife: 0.5,
    }));
    let emberCursor = 0;

    const spawnNote = (x: number, y: number, vx: number, vy: number, size: number, maxLife: number) => {
      const n = notes[noteCursor];
      noteCursor = (noteCursor + 1) % NOTE_POOL_SIZE;
      const cellIdx = Math.floor(Math.random() * 9);
      n.active = true;
      n.x = x;
      n.y = y;
      n.vx = vx;
      n.vy = vy;
      n.size = size;
      n.grow = rand(0.22, 0.52);
      n.life = 0;
      n.maxLife = maxLife;
      n.cellX = (cellIdx % 3) * NOTE_CELL;
      n.cellY = Math.floor(cellIdx / 3) * NOTE_CELL;
      n.rot = rand(-0.35, 0.35);
      n.vRot = rand(-1.4, 1.4);
      n.swayPhase = rand(0, Math.PI * 2);
      n.alphaPeak = rand(0.78, 0.98);
    };

    const spawnEmbers = (x: number, y: number, count: number, spread: number) => {
      for (let i = 0; i < count; i++) {
        const e = embers[emberCursor];
        emberCursor = (emberCursor + 1) % EMBER_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(70, 290) * spread;
        e.active = true;
        e.x = x + rand(-18, 18);
        e.y = y + rand(-18, 18);
        e.vx = Math.cos(ang) * spd;
        e.vy = Math.sin(ang) * spd - rand(60, 160);
        e.size = rand(2.2, 5.2);
        e.life = 0;
        e.maxLife = rand(0.28, 0.62);
      }
    };

    const spawnFireBurst = (x: number, y: number, scale: number) => {
      const b = bursts[burstCursor];
      burstCursor = (burstCursor + 1) % BURST_POOL_SIZE;
      b.active = true;
      b.x = x;
      b.y = y;
      b.age = 0;
      b.maxAge = scale > 1.25 ? 0.44 : 0.32;
      b.scale = scale;
      b.rot = rand(-0.45, 0.45);
    };

    let noteEmitAccum = 0;
    let emberEmitAccum = 0;
    let elemLunge = 0;
    let enemyFlinch = 0;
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

      // Process hits from the illusory Fire Elemental
      while (st.pendingHits.length > 0) {
        const h = st.pendingHits.shift()!;
        const isFinal = h >= 5;
        elemLunge = isFinal ? 1.55 : 1.0;
        enemyFlinch = isFinal ? 1.6 : 1.05;
        camImpulseX = isFinal ? -10 : -5.5;
        camImpulseY = isFinal ? -6 : (h % 2 === 0 ? 4 : -4);
        camZoomPulse = isFinal ? 0.07 : 0.032;

        const targetX = cw * 0.74 + rand(-22, 22);
        const targetY = ch * 0.46 + rand(-26, 20);
        spawnFireBurst(targetX, targetY, isFinal ? 1.55 : 1.02);
        spawnEmbers(targetX, targetY, isFinal ? 16 : 8, isFinal ? 1.35 : 0.95);
        for (let i = 0; i < (isFinal ? 5 : 3); i++) {
          spawnNote(
            cw * 0.34 + rand(-20, 40),
            ch * 0.56 + rand(-30, 20),
            rand(150, 320),
            rand(-150, -40),
            rand(32, 54),
            rand(0.45, 0.75),
          );
        }
      }

      // Smooth exponential damping (zero harsh jitter)
      const dampFast = Math.exp(-11 * dt);
      const dampMed = Math.exp(-8.5 * dt);
      elemLunge *= dampMed;
      enemyFlinch *= dampFast;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;

      // Continuous phase-aware emission of burning musical notes & embers
      const noteRate =
        st.phase === 'cutin'
          ? phaseElapsed > 0.36
            ? 24
            : 8
          : st.phase === 'truename'
            ? 26
            : st.phase === 'smashcut'
              ? 36
              : 22;

      noteEmitAccum += dt * noteRate;
      while (noteEmitAccum >= 1) {
        noteEmitAccum -= 1;
        if (st.phase === 'cutin' || st.phase === 'truename') {
          // Spiral burning notes up off Arlem's lute across the Ferton stable
          const fromX = cw * 0.5 + rand(-46, 46);
          const fromY = ch * 0.62 + rand(-26, 26);
          spawnNote(fromX, fromY, rand(-110, 130), rand(-210, -90), rand(28, 52), rand(0.55, 0.92));
        } else if (st.phase === 'smashcut') {
          spawnNote(
            cw * 0.36 + rand(-50, 80),
            ch * 0.68 + rand(-40, 40),
            rand(120, 340),
            rand(-260, -110),
            rand(36, 62),
            rand(0.32, 0.55),
          );
        } else {
          // Stream burning notes from Arlem's lute on the left into the illusory Fire Elemental
          spawnNote(
            cw * 0.25 + rand(-24, 30),
            ch * 0.64 + rand(-24, 24),
            rand(130, 290),
            rand(-170, -55),
            rand(26, 46),
            rand(0.5, 0.82),
          );
        }
      }

      emberEmitAccum += dt * (inBarrage ? 28 : 14);
      while (emberEmitAccum >= 1) {
        emberEmitAccum -= 1;
        spawnEmbers(
          inBarrage ? cw * 0.58 + rand(-60, 60) : cw * 0.5 + rand(-90, 90),
          inBarrage ? ch * 0.52 + rand(-60, 60) : ch * 0.68 + rand(-30, 40),
          1,
          0.7,
        );
      }

      // 60FPS Fluid Choreographer for Barrage/Climax (Arlem 2-Pose Cross-Fade + Illusory Fire Elemental Mirage)
      if (inBarrage) {
        const p = clamp01(phaseElapsed / 1.15);
        // Smoothly transition Arlem from passionate strum -> commanding summon pose
        const toCommand = smoothstep(0.14, 0.34, p);
        if (poseStrumRef.current) {
          poseStrumRef.current.style.opacity = (1 - toCommand).toFixed(3);
          poseStrumRef.current.style.transform = `translate3d(${(-toCommand * 10).toFixed(1)}px, 0, 0) scale(${(1 - toCommand * 0.04).toFixed(3)})`;
        }
        if (poseCommandRef.current) {
          poseCommandRef.current.style.opacity = toCommand.toFixed(3);
          poseCommandRef.current.style.transform = `translate3d(${((1 - toCommand) * -14 + elemLunge * 5).toFixed(1)}px, 0, 0) scale(${(0.96 + toCommand * 0.06).toFixed(3)})`;
        }

        // Burning musical staff ribbon sweeps out from Arlem's lute to birth the Fire Elemental
        if (musicWaveRef.current) {
          const waveIn = smoothstep(0.0, 0.16, p);
          const waveFade = 1 - smoothstep(0.65, 0.96, p) * 0.45;
          const waveScale = 0.72 + waveIn * 0.36 + Math.sin(totalTime * 11) * 0.03;
          musicWaveRef.current.style.opacity = (waveIn * waveFade * 0.92).toFixed(3);
          musicWaveRef.current.style.transform = `translate3d(${(-36 + waveIn * 44).toFixed(1)}px, ${(Math.sin(totalTime * 7) * 5).toFixed(1)}px, 0) scale(${waveScale.toFixed(3)}) rotate(${(-8 + waveIn * 6).toFixed(2)}deg)`;
        }

        // Colossal Illusory Fire Elemental materializes & lunges relentlessly with translucent mirage ghost!
        const elemAppear = smoothstep(0.03, 0.22, p);
        const hoverY = Math.sin(totalTime * 9.5) * 7;
        const lungeX = elemLunge * 36;
        const lungeY = -elemLunge * 12;
        const lungeScale = 0.56 + elemAppear * 0.48 + elemLunge * 0.14;
        const mirageFlicker = 0.82 + 0.12 * Math.sin(totalTime * 28);

        if (elementalMainRef.current) {
          elementalMainRef.current.style.opacity = (elemAppear * mirageFlicker).toFixed(3);
          elementalMainRef.current.style.transform = `translate3d(${(-48 + elemAppear * 48 + lungeX).toFixed(1)}px, ${(36 - elemAppear * 36 + hoverY + lungeY).toFixed(1)}px, 0) scale(${lungeScale.toFixed(3)}) rotate(${(elemLunge * 5.5).toFixed(2)}deg)`;
        }
        // Shimmering phase-shifted spectral illusion echo behind the elemental so it unmistakably reads as a conjured illusion!
        if (elementalGhostRef.current) {
          const ghostShiftX = Math.sin(totalTime * 22) * 9 - 8;
          const ghostShiftY = Math.cos(totalTime * 17) * 5 - 4;
          const ghostOpacity = elemAppear * (0.34 + 0.14 * Math.sin(totalTime * 31));
          elementalGhostRef.current.style.opacity = ghostOpacity.toFixed(3);
          elementalGhostRef.current.style.transform = `translate3d(${(-48 + elemAppear * 48 + lungeX + ghostShiftX).toFixed(1)}px, ${(36 - elemAppear * 36 + hoverY + lungeY + ghostShiftY).toFixed(1)}px, 0) scale(${(lungeScale * 1.07).toFixed(3)}) rotate(${(elemLunge * 7.5 - 2).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const fx = enemyFlinch * 18;
          const fy = -enemyFlinch * 8;
          const fr = enemyFlinch * 8;
          enemyRef.current.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) rotate(${fr.toFixed(2)}deg) scale(${(1 - enemyFlinch * 0.07).toFixed(3)})`;
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + elemAppear * 0.04 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      // CLEAR & DRAW ADDITIVE FIERY MUSIC + ELEMENTAL BURST VFX
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      // 1. Burning Musical Notes (3x3 atlas)
      const notesReady = notesImg.complete && notesImg.naturalWidth > 0;
      if (notesReady) {
        for (let i = 0; i < NOTE_POOL_SIZE; i++) {
          const n = notes[i];
          if (!n.active) continue;
          n.life += dt;
          if (n.life >= n.maxLife) {
            n.active = false;
            continue;
          }
          const t = n.life / n.maxLife;
          n.swayPhase += dt * 7;
          n.x += (n.vx + Math.sin(n.swayPhase) * 34) * dt;
          n.y += n.vy * dt;
          n.rot += n.vRot * dt;

          const alpha =
            t < 0.16
              ? (t / 0.16) * n.alphaPeak
              : (1 - (t - 0.16) / 0.84) * n.alphaPeak;
          const curSize = n.size * (0.78 + t * n.grow);
          const half = curSize * 0.5;
          const cosR = Math.cos(n.rot);
          const sinR = Math.sin(n.rot);

          ctx.globalAlpha = clamp01(alpha);
          ctx.setTransform(cosR, sinR, -sinR, cosR, n.x, n.y);
          ctx.drawImage(
            notesImg,
            n.cellX,
            n.cellY,
            NOTE_CELL,
            NOTE_CELL,
            -half,
            -half,
            curSize,
            curSize,
          );
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      // 2. Illusory Inferno Impact Bursts on enemy
      const burstReady = burstImg.complete && burstImg.naturalWidth > 0;
      if (burstReady) {
        for (let i = 0; i < BURST_POOL_SIZE; i++) {
          const b = bursts[i];
          if (!b.active) continue;
          b.age += dt;
          if (b.age >= b.maxAge) {
            b.active = false;
            continue;
          }
          const t = b.age / b.maxAge;
          const alpha = t < 0.18 ? t / 0.18 : Math.pow(1 - (t - 0.18) / 0.82, 1.3);
          const sz = 165 * b.scale * (0.62 + t * 0.78);
          const cosR = Math.cos(b.rot + t * 0.3);
          const sinR = Math.sin(b.rot + t * 0.3);

          ctx.globalAlpha = clamp01(alpha);
          ctx.setTransform(cosR, sinR, -sinR, cosR, b.x, b.y);
          ctx.drawImage(burstImg, -sz * 0.5, -sz * 0.5, sz, sz);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      // 3. Hot Rising Embers
      for (let i = 0; i < EMBER_POOL_SIZE; i++) {
        const e = embers[i];
        if (!e.active) continue;
        e.life += dt;
        if (e.life >= e.maxLife) {
          e.active = false;
          continue;
        }
        const t = e.life / e.maxLife;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= Math.exp(-3.2 * dt);
        e.vy -= 90 * dt;

        ctx.globalAlpha = (1 - t) * 0.92;
        ctx.fillStyle = t < 0.35 ? '#fef08a' : '#fb923c';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (1 - t * 0.5), 0, Math.PI * 2);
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
      {/* 1. BESPOKE MANSIÓN FERTON STABLE BACKGROUND */}
      <img
        src={arlemFertonStableBgJpg}
        alt="Establo nocturno de la Mansión Ferton"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          transform:
            phase === 'smashcut'
              ? 'scale(1.18) translate3d(0, -10px, 0)'
              : inBarrage
                ? 'scale(1.1) translate3d(-4px, -6px, 0)'
                : phase === 'truename'
                  ? 'scale(1.06) translate3d(0, -4px, 0)'
                  : 'scale(1.02)',
        }}
      />

      {/* Dynamic warm firelight glow illuminating the stable as Arlem's music catches fire */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            inBarrage
              ? 'radial-gradient(circle at 56% 48%, rgba(251,146,60,0.34) 0%, rgba(185,28,28,0.28) 48%, rgba(10,6,14,0.74) 100%)'
              : phase === 'smashcut'
                ? 'radial-gradient(circle at 48% 44%, rgba(251,191,36,0.3) 0%, rgba(154,52,18,0.36) 52%, rgba(10,6,14,0.82) 100%)'
                : phase === 'truename'
                  ? 'radial-gradient(circle at 50% 48%, rgba(249,115,22,0.26) 0%, rgba(124,45,18,0.24) 50%, rgba(10,6,14,0.72) 100%)'
                  : 'radial-gradient(circle at 50% 52%, rgba(245,158,11,0.12) 0%, rgba(12,10,18,0.34) 62%, rgba(8,6,14,0.72) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): ARLEM BEGINS PLAYING HIS LUTE -> MUSIC IGNITES INTO FIRE */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fed7aa',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              ESTABLO DE LA MANSIÓN FERTON · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-32 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #f97316, #fde047, #f97316, transparent)',
              }}
            />
          </div>

          {/* Burning musical staff igniting behind Arlem on the strum beat */}
          <img
            src={arlemMusicWavePng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute bottom-[108px] left-1/2 w-[340px] h-[300px] object-contain z-[8] pointer-events-none mix-blend-screen arlem-music-ignite"
          />

          {/* Synchronized 2-Pose Cross-Fade: Tune -> Explosive Fire Strum */}
          <div className="relative w-[330px] h-[380px] flex items-end justify-center">
            <img
              src={arlemPoseTunePng}
              alt="Arlem Díaz afinando su laúd en el establo de la Mansión Ferton"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[250px] h-[355px] object-contain arlem-tune-to-strum"
            />
            <img
              src={arlemPoseStrumPng}
              alt="Arlem Díaz tocando un acorde ardiente"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[305px] h-[360px] object-contain arlem-strum-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): BURNING MUSIC COILS UP TO AWAKEN THE ILLUSORY FIRE ELEMENTAL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          {/* Translucent awakening phantasm of the illusory Fire Elemental rising behind Arlem */}
          <img
            src={arlemElementalPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute top-[16px] left-1/2 w-[310px] h-[310px] object-contain z-[10] pointer-events-none mix-blend-screen arlem-illusion-awaken"
          />

          {/* Coiling burning musical staff ribbon */}
          <img
            src={arlemMusicWavePng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute bottom-[168px] left-1/2 w-[350px] h-[310px] object-contain z-[14] pointer-events-none mix-blend-screen arlem-wave-swirl"
          />

          {/* Arlem shredding his lute below the awakening illusion */}
          <div className="relative bottom-[122px] z-20 flex items-end justify-center arlem-strum-hold">
            <img
              src={arlemPoseStrumPng}
              alt="Arlem Díaz invocando la ilusión del elemental de fuego"
              referrerPolicy="no-referrer"
              className="w-[295px] h-[345px] object-contain"
            />
          </div>

          {/* Unboxed FGO True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(18,7,5,0.82) 18%, rgba(24,8,5,0.92) 50%, rgba(18,7,5,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #f97316 26%, #fef08a 50%, #f97316 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fed7aa' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-orange-300">DAÑO DE FUEGO</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fffbeb 8%, #fde047 46%, #f97316 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #9a3412 20%, #fef08a 50%, #9a3412 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#fef3c7' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): DRAMATIC ANIME CLOSE-UP SHREDDING THE CLIMAX CHORD */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-70 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(194,65,12,0.82) 28%, rgba(251,191,36,0.68) 62%, transparent 100%)',
            }}
          />
          <img
            src={arlemPoseCloseupPng}
            alt="Primer plano de Arlem tocando el acorde ardiente"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[400px] h-[440px] object-contain arlem-closeup-chord"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): BURNING MUSIC SUMMONS THE ILLUSORY FIRE ELEMENTAL */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* ARLEM 2-POSE FLUID RIG ON LEFT SIDE OF STABLE */}
          <div className="absolute left-[-18px] bottom-[30px] z-20 w-[235px] h-[315px] pointer-events-none">
            <img
              ref={poseStrumRef}
              src={arlemPoseStrumPng}
              alt="Arlem tocando su laúd en llamas"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseCommandRef}
              src={arlemPoseCommandPng}
              alt="Arlem ordenando atacar a la ilusión del elemental de fuego"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* BURNING MUSICAL STAFF RIBBON STREAMING FROM ARLEM'S LUTE INTO THE ELEMENTAL */}
          <img
            ref={musicWaveRef}
            src={arlemMusicWavePng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute left-[14%] bottom-[130px] z-[18] w-[280px] h-[250px] object-contain pointer-events-none mix-blend-screen will-change-transform"
            style={{ opacity: 0 }}
          />

          {/* COLOSSAL ILLUSORY FIRE ELEMENTAL (translucent fiery phantasm + shimmering mirage echo) */}
          <div className="absolute left-[22%] top-[14%] z-[24] w-[290px] h-[310px] pointer-events-none">
            {/* Ghostly mirage afterimage (makes it unmistakably read as a magical fire illusion!) */}
            <img
              ref={elementalGhostRef}
              src={arlemElementalPng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain mix-blend-screen will-change-transform"
              style={{ opacity: 0 }}
            />
            {/* Main roaring semi-translucent illusory Fire Elemental */}
            <img
              ref={elementalMainRef}
              src={arlemElementalPng}
              alt="Elemental de fuego ilusorio invocado por la música de Arlem"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain mix-blend-screen will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY ENGULFED BY THE ILLUSORY FIRE ELEMENTAL ON RIGHT SIDE OF STABLE */}
          {targetEnemySpriteUrl && (
            <div className="absolute right-[8px] top-[27%] z-20 w-[196px] h-[220px] flex items-center justify-center pointer-events-none">
              <div
                ref={enemyRef}
                className="relative w-full h-full flex items-center justify-center will-change-transform"
              >
                <img
                  src={targetEnemySpriteUrl}
                  alt={targetEnemyName || 'Enemigo'}
                  referrerPolicy="no-referrer"
                  className="w-[186px] h-[196px] object-contain"
                />
              </div>

              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`arlem-hit-pop-${hitCount}`}
                  className="absolute z-40 pointer-events-none fgo-hit-punch"
                  style={{
                    top: `${10 + ((hitCount * 17) % 34)}%`,
                    left: `${6 + ((hitCount * 23) % 38)}%`,
                  }}
                >
                  <span
                    className="block text-[32px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: hitCount >= 5 ? '#fef08a' : '#ffedd5',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #7c2d12, 0 0 16px rgba(249,115,22,0.95)'
                          : '0 2px 0 #431407, 0 0 12px rgba(251,146,60,0.9)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left Minimalist Fire Illusion Callout (no pills/boxes) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#fed7aa',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              ILUSIÓN · ELEMENTAL DE FUEGO
            </div>
            <div
              className="mt-1 w-[126px] h-[2px] -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, #fde047 0%, #f97316 58%, transparent 100%)',
              }}
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`arlem-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef3c7',
                    textShadow: '0 2px 0 #7c2d12, 0 0 14px rgba(249,115,22,0.92)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fdba74',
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
                    'linear-gradient(90deg, transparent 0%, #f97316 34%, #fef08a 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO DE FUEGO
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fffbeb',
                  textShadow: '0 2px 0 #7c2d12, 0 0 14px rgba(249,115,22,0.88)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#fdba74' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS BURNING MUSICAL NOTES + INFERNO IMPACT CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
