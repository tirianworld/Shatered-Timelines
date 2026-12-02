import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import roxanneNocturneBgJpg from '../assets/images/roxanne_nocturne_bg_1795885079621.jpg';
import roxannePoseStandPng from '../assets/images/roxanne_ult_pose_stand.webp';
import roxannePoseDrawPng from '../assets/images/roxanne_ult_pose_draw.webp';
import roxannePoseStrikeRPng from '../assets/images/roxanne_ult_pose_strike_r.webp';
import roxannePoseStrikeLPng from '../assets/images/roxanne_ult_pose_strike_l.webp';
import roxannePoseCloseupPng from '../assets/images/roxanne_ult_pose_closeup.webp';
import roxannePoseFinisherPng from '../assets/images/roxanne_ult_pose_finisher.webp';
import roxannePetalsAtlasPng from '../assets/images/roxanne_ult_petals_atlas.webp';
import roxanneImpactPng from '../assets/images/roxanne_ult_impact.webp';

interface RoxanneNocturneOperaCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface RoseNoteMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  flutter: number;
  vFlutter: number;
  cellX: number;
  cellY: number;
  alpha: number;
  depth: number;
}

interface HarmonicThrustEffect {
  active: boolean;
  chordIndex: number; // 1..5
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  lyreX: number;
  lyreY: number;
  targetX: number;
  targetY: number;
  isFinisher: boolean;
  isFlourish: boolean;
}

interface RoseSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  magenta: boolean;
}

const MOTE_COUNT = 34;
const THRUST_POOL_SIZE = 6;
const SPARK_POOL_SIZE = 44;
const ATLAS_CELL = 128; // 256x256 2x2 atlas -> 128px per cell

const CHORD_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -24, dy: -26 }, // Chord 1: upper-left piercing thrust
  { dx: 28, dy: 16 },   // Chord 2: lower-right crescent sweep
  { dx: 24, dy: -24 },  // Chord 3: upper-right estocada
  { dx: -22, dy: 20 },  // Chord 4: lower-left harmonic flourish
  { dx: 0, dy: -4 },    // Chord 5: final crescendo execution
];

const PRELOAD_URLS = [
  roxanneNocturneBgJpg,
  roxannePoseStandPng,
  roxannePoseDrawPng,
  roxannePoseStrikeRPng,
  roxannePoseStrikeLPng,
  roxannePoseCloseupPng,
  roxannePoseFinisherPng,
  roxannePetalsAtlasPng,
  roxanneImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Fluid 6-Pose Nocturnal Rose Amphitheater + Crimson Petals & Musical Notes + 5-Chord Lyre/Rapier Ultimate for Roxanne.
 * Styled directly on Kairon's zero-lag 60fps FGO cinematic architecture.
 */
export const RoxanneNocturneOperaCinematic: React.FC<
  RoxanneNocturneOperaCinematicProps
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
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const poseStrikeRRef = useRef<HTMLImageElement | null>(null);
  const poseStrikeLRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const petalsAtlasRef = useRef<HTMLImageElement | null>(null);
  const impactImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastPlayedChord: 0,
    phaseEnteredAt: performance.now(),
    pendingChords: [] as number[],
  });

  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === roxannePetalsAtlasPng) petalsAtlasRef.current = img;
      if (url === roxanneImpactPng) impactImgRef.current = img;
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
        prev.lastPlayedChord = 0;
        prev.pendingChords.length = 0;
      }
    }
    if (hitCount > prev.lastPlayedChord && (phase === 'barrage' || phase === 'climax')) {
      for (let c = prev.lastPlayedChord + 1; c <= Math.min(5, hitCount); c++) {
        prev.pendingChords.push(c);
      }
      prev.lastPlayedChord = hitCount;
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

    const petalsImg = ensureImg(petalsAtlasRef, roxannePetalsAtlasPng);
    const impactImg = ensureImg(impactImgRef, roxanneImpactPng);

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

    // Pre-allocate 34 drifting crimson rose petals & glowing musical runes
    const motes: RoseNoteMote[] = Array.from({ length: MOTE_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.58, 1.32);
      return {
        x: rand(-20, cw + 40),
        y: rand(-40, ch + 20),
        vx: rand(-105, -38) * depth,
        vy: rand(40, 96) * depth,
        size: rand(16, 30) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.4, 2.4),
        flutter: rand(0, Math.PI * 2),
        vFlutter: rand(3.0, 6.0),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.7, 0.96),
        depth,
      };
    });

    const thrusts: HarmonicThrustEffect[] = Array.from({ length: THRUST_POOL_SIZE }, () => ({
      active: false,
      chordIndex: 1,
      age: 0,
      maxAge: 0.34,
      originX: 0,
      originY: 0,
      lyreX: 0,
      lyreY: 0,
      targetX: 0,
      targetY: 0,
      isFinisher: false,
      isFlourish: false,
    }));
    let thrustCursor = 0;

    const sparks: RoseSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.22,
      magenta: true,
    }));
    let sparkCursor = 0;

    const spawnSparks = (x: number, y: number, count: number, speedScale: number, dirBiasX: number) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(180, 540) * speedScale;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(ang) * spd + dirBiasX;
        s.vy = Math.sin(ang) * spd - rand(15, 95);
        s.len = rand(11, 26) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.14, 0.32);
        s.magenta = Math.random() > 0.28;
      }
    };

    let wStrikeR = 1;
    let wStrikeL = 0;
    let wFinisher = 0;
    let lungeKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let activePoseTarget: 'r' | 'l' | 'finisher' = 'r';
    let advanceSteps = 0;

    const triggerChord = (chordNum: number) => {
      const isFinisher = chordNum >= 5;
      const isFlourish = chordNum === 2 || chordNum === 4;
      activePoseTarget = isFinisher ? 'finisher' : isFlourish ? 'l' : 'r';
      advanceSteps = Math.min(4, chordNum - 1);

      const advanceX = advanceSteps * 7;
      const baseOriginX = cw * 0.42 + advanceX;
      const baseOriginY = isFinisher
        ? ch * 0.49
        : isFlourish
          ? ch * 0.56
          : ch * 0.53;

      const offset = CHORD_OFFSETS[Math.min(CHORD_OFFSETS.length - 1, Math.max(0, chordNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.47;

      const slot = thrusts[thrustCursor];
      thrustCursor = (thrustCursor + 1) % THRUST_POOL_SIZE;
      slot.active = true;
      slot.chordIndex = chordNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.45 : 0.3;
      slot.originX = baseOriginX;
      slot.originY = baseOriginY;
      slot.lyreX = cw * 0.24 + advanceX;
      slot.lyreY = ch * 0.56;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.isFinisher = isFinisher;
      slot.isFlourish = isFlourish;

      lungeKick = isFinisher ? 1.45 : 1.0;
      enemyKnock = isFinisher ? 1.58 : 1.02;
      camImpulseX = isFinisher ? -10 : -5.5;
      camImpulseY = isFinisher ? -6 : chordNum % 2 === 0 ? 3.5 : -3.5;
      camZoomPulse = isFinisher ? 0.068 : 0.028;
      windGust = isFinisher ? 2.45 : 1.2;

      spawnSparks(slot.originX, slot.originY, isFinisher ? 9 : 5, isFinisher ? 1.2 : 0.85, 210);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 16 : 9, isFinisher ? 1.35 : 0.95, 50);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      syncSize();

      const st = stateRef.current;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';

      while (st.pendingChords.length > 0) {
        triggerChord(st.pendingChords.shift()!);
      }

      const dampFast = Math.exp(-13 * dt);
      const dampMed = Math.exp(-9.5 * dt);
      lungeKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-4.2 * dt);

      if (inBarrage) {
        const blendRate = 1 - Math.exp(-22 * dt);
        const tR = activePoseTarget === 'r' ? 1 : 0;
        const tL = activePoseTarget === 'l' ? 1 : 0;
        const tF = activePoseTarget === 'finisher' ? 1 : 0;
        wStrikeR += (tR - wStrikeR) * blendRate;
        wStrikeL += (tL - wStrikeL) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 7 + lungeKick * 12;
        const tilt = lungeKick * 2.2;

        if (poseStrikeRRef.current) {
          poseStrikeRRef.current.style.opacity = wStrikeR.toFixed(3);
          poseStrikeRRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(lungeKick * 2).toFixed(1)}px, 0) scale(${(1 + lungeKick * 0.025).toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
        }
        if (poseStrikeLRef.current) {
          poseStrikeLRef.current.style.opacity = wStrikeL.toFixed(3);
          poseStrikeLRef.current.style.transform = `translate3d(${(advX + 4).toFixed(1)}px, ${(lungeKick * 2).toFixed(1)}px, 0) scale(${(1 + lungeKick * 0.025).toFixed(3)}) rotate(${(-tilt * 0.9).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 8).toFixed(1)}px, ${(-14 + lungeKick * 3).toFixed(1)}px, 0) scale(${(1.06 + lungeKick * 0.045).toFixed(3)}) rotate(${(tilt * 0.6).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 18;
          const flinchY = -enemyKnock * 7;
          const flinchRot = enemyKnock * 7;
          const flinchScale = 1 - enemyKnock * 0.06;
          enemyRef.current.style.transform = `translate3d(${flinchX.toFixed(1)}px, ${flinchY.toFixed(1)}px, 0) rotate(${flinchRot.toFixed(2)}deg) scale(${flinchScale.toFixed(3)})`;
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + advanceSteps * 0.012 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      ctx.clearRect(0, 0, cw, ch);

      // PASS 1: TRUE-ALPHA CRIMSON ROSE PETALS & MUSICAL NOTES (all phases)
      ctx.globalCompositeOperation = 'source-over';
      const petalsReady = petalsImg.complete && petalsImg.naturalWidth > 0;
      const phaseWindBoost =
        st.phase === 'smashcut' ? 2.2 : st.phase === 'barrage' || st.phase === 'climax' ? 1.35 : 0.9;
      const totalWind = phaseWindBoost + windGust;

      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = motes[i];
        m.flutter += m.vFlutter * dt;
        m.rot += m.vRot * dt * (1 + windGust * 0.75);
        m.x += (m.vx * totalWind + Math.sin(m.flutter) * 28) * dt;
        m.y += (m.vy * (0.85 + totalWind * 0.25) + Math.cos(m.flutter * 0.8) * 18) * dt;

        if (m.x < -38) {
          m.x = cw + rand(8, 36);
          m.y = rand(-30, ch * 0.8);
        }
        if (m.y > ch + 38) {
          m.y = rand(-38, -10);
          m.x = rand(cw * 0.15, cw + 50);
        }

        if (petalsReady) {
          const tumbleScaleY = 0.46 + 0.54 * Math.abs(Math.cos(m.flutter));
          const cosR = Math.cos(m.rot);
          const sinR = Math.sin(m.rot);
          const half = m.size * 0.5;
          ctx.globalAlpha = m.alpha;
          ctx.setTransform(cosR, sinR, -sinR * tumbleScaleY, cosR * tumbleScaleY, m.x, m.y);
          ctx.drawImage(
            petalsImg,
            m.cellX,
            m.cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -half,
            -half,
            m.size,
            m.size,
          );
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE 5-CHORD HARMONIC RAPIER LANCES + SONIC WAVES + IMPACT STARBURSTS
      if (inBarrage) {
        ctx.globalCompositeOperation = 'lighter';
        const impactReady = impactImg.complete && impactImg.naturalWidth > 0;

        for (let i = 0; i < THRUST_POOL_SIZE; i++) {
          const s = thrusts[i];
          if (!s.active) continue;
          s.age += dt;
          if (s.age >= s.maxAge) {
            s.active = false;
            continue;
          }
          const t = clamp01(s.age / s.maxAge);
          const dx = s.targetX - s.originX;
          const dy = s.targetY - s.originY;

          // 2A. Piercing Rose-Gold Rapier Estocada Beam + Harmonic Sine Wave
          const streakAlpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.52);
          if (streakAlpha > 0.01) {
            const leadFrac = Math.min(1, t / 0.12);
            const tailFrac = Math.max(0, (t - 0.09) / 0.52);
            const sx = s.originX + dx * tailFrac;
            const sy = s.originY + dy * tailFrac;
            const ex = s.originX + dx * leadFrac;
            const ey = s.originY + dy * leadFrac;

            // Outer rose-magenta harmonic beam
            ctx.globalAlpha = streakAlpha * 0.78;
            ctx.strokeStyle = s.isFinisher ? '#ec4899' : '#f43f5e';
            ctx.lineWidth = s.isFinisher ? 16 : 9.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Inner champagne-white rapier core
            ctx.globalAlpha = streakAlpha * 0.98;
            ctx.strokeStyle = '#fff1f2';
            ctx.lineWidth = s.isFinisher ? 6.5 : 3.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Golden musical harmonic sine-wave ribbon from lyre to target
            ctx.globalAlpha = streakAlpha * (s.isFinisher ? 0.92 : 0.72);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = s.isFinisher ? 3.2 : 2.2;
            ctx.beginPath();
            const segs = 18;
            for (let k = 0; k <= segs; k++) {
              const f = k / segs;
              const wx = s.originX + dx * f;
              const wy =
                s.originY +
                dy * f +
                Math.sin(f * Math.PI * (s.isFlourish ? 3 : 2) + t * 14) *
                  (s.isFinisher ? 22 : 14) *
                  Math.sin(f * Math.PI);
              if (k === 0) ctx.moveTo(wx, wy);
              else ctx.lineTo(wx, wy);
            }
            ctx.stroke();

            // Expanding golden sonic rings radiating from her lyre
            if (t < 0.55) {
              const lyreR = 46 * (t / 0.55);
              ctx.globalAlpha = (1 - t / 0.55) * 0.65;
              ctx.strokeStyle = '#fbcfe8';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(s.lyreX, s.lyreY, lyreR, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // 2B. Crimson-Gold Harmonic Impact Starburst at Enemy
          const impactT = (t - 0.05) / 0.85;
          if (impactReady && impactT > 0 && impactT < 1) {
            const impAlpha =
              impactT < 0.16 ? impactT / 0.16 : Math.pow(1 - (impactT - 0.16) / 0.84, 1.35);
            const impSize = (s.isFinisher ? 235 : 138) * (0.65 + impactT * 0.72);
            const impRot = s.chordIndex * 0.64 + impactT * 0.28;
            const cosI = Math.cos(impRot);
            const sinI = Math.sin(impRot);
            ctx.globalAlpha = clamp01(impAlpha);
            ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
            ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2C. Horizontal Resonant Slash Line on Chord 5 Finisher
          if (s.isFinisher && t < 0.38) {
            ctx.globalAlpha = (1 - t / 0.38) * 0.58;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(s.targetX - 140, s.targetY);
            ctx.lineTo(s.targetX + 140, s.targetY);
            ctx.stroke();
          }
        }

        // 2D. Rose-Magenta & Golden Chord Sparks
        for (let i = 0; i < SPARK_POOL_SIZE; i++) {
          const sp = sparks[i];
          if (!sp.active) continue;
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sp.active = false;
            continue;
          }
          const stFrac = sp.life / sp.maxLife;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= Math.exp(-5.5 * dt);
          sp.vy += 240 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

          ctx.globalAlpha = (1 - stFrac) * 0.92;
          ctx.strokeStyle = sp.magenta ? '#f472b6' : '#fde047';
          ctx.lineWidth = sp.magenta ? 2.4 : 1.8;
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
  const inBarrage = phase === 'barrage' || phase === 'climax';
  const chordsPlayed = Math.min(5, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE NOCTURNAL GOTHIC ROSE-GARDEN AMPHITHEATER BACKGROUND */}
      <img
        src={roxanneNocturneBgJpg}
        alt="Anfiteatro gótico nocturno cubierto de rosas carmesí bajo la luna"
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

      {/* Crimson Moonlight & Rose-Magenta Opera Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4]"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 42%, rgba(244,114,182,0.26) 0%, rgba(157,23,77,0.36) 55%, rgba(14,4,12,0.8) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(244,114,182,0.12) 0%, rgba(20,6,18,0.3) 64%, rgba(10,3,10,0.74) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): DUELIST-BARD POISE -> ENCHANTED LYRE AWAKENING */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fbcfe8',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              NOCTURNO EN EL ANFITEATRO · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-28 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #ec4899, #fde047, #ec4899, transparent)',
              }}
            />
          </div>

          <div className="relative w-[320px] h-[380px] flex items-end justify-center">
            <img
              src={roxannePoseStandPng}
              alt="Roxanne en guardia con su lira y estoque"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[268px] h-[355px] object-contain kairon-stand-to-draw"
            />
            <img
              src={roxannePoseDrawPng}
              alt="Roxanne tañendo las cuerdas encantadas de su lira"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[295px] h-[360px] object-contain kairon-draw-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): LYRE RESONANCE STANCE + UNBOXED FGO CALLIGRAPHY VEIL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[126px] z-20 flex items-end justify-center kairon-draw-hold">
            <img
              src={roxannePoseDrawPng}
              alt="Roxanne preparando la sinfonía de cinco acordes"
              referrerPolicy="no-referrer"
              className="w-[300px] h-[365px] object-contain"
            />
          </div>

          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(18,5,14,0.82) 18%, rgba(24,6,18,0.92) 50%, rgba(18,5,14,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #ec4899 26%, #fde047 50%, #ec4899 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fbcfe8' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-200/90">5 ACORDES</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fff1f2 8%, #f9a8d4 48%, #f43f5e 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #831843 20%, #fde047 50%, #831843 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#fce7f3' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): EXTREME ANIME CLOSE-UP WITH RAPIER & LYRE */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-68 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(190,24,93,0.82) 28%, rgba(250,204,21,0.62) 62%, transparent 100%)',
            }}
          />
          <img
            src={roxannePoseCloseupPng}
            alt="Primer plano de Roxanne empuñando su estoque y lira"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[395px] h-[440px] object-contain kairon-closeup-aim"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): 5-CHORD ROSE ESTOCADA BARRAGE */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* ROXANNE FLUID 3-POSE STRIKE RIG ON LEFT */}
          <div className="absolute left-[-16px] bottom-[34px] z-20 w-[265px] h-[345px] pointer-events-none">
            <img
              ref={poseStrikeRRef}
              src={roxannePoseStrikeRPng}
              alt="Roxanne lanzando una estocada veloz"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseStrikeLRef}
              src={roxannePoseStrikeLPng}
              alt="Roxanne trazando un arco armónico carmesí"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseFinisherRef}
              src={roxannePoseFinisherPng}
              alt="Roxanne saltando para el acorde final de su sinfonía"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY RECOILING ON RIGHT */}
          {targetEnemySpriteUrl && (
            <div className="absolute right-[10px] top-[27%] z-20 w-[196px] h-[220px] flex items-center justify-center pointer-events-none">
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
                  key={`roxanne-hit-pop-${hitCount}`}
                  className="absolute z-40 pointer-events-none fgo-hit-punch"
                  style={{
                    top: `${10 + ((hitCount * 19) % 34)}%`,
                    left: `${6 + ((hitCount * 21) % 38)}%`,
                  }}
                >
                  <span
                    className="block text-[32px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: hitCount >= 5 ? '#fef08a' : '#fff1f2',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #831843, 0 0 18px rgba(236,72,153,0.96)'
                          : '0 2px 0 #500724, 0 0 12px rgba(244,114,182,0.9)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left 5-Chord Tally Indicator */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#fbcfe8',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              ACORDE {chordsPlayed} / 5
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const played = chordsPlayed >= n;
                const isLatest = chordsPlayed === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '22px' : '14px',
                      backgroundColor: played
                        ? isLatest
                          ? '#fef08a'
                          : '#ec4899'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: played ? '0 0 10px rgba(236,72,153,0.95)' : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`roxanne-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fce7f3',
                    textShadow: '0 2px 0 #831843, 0 0 14px rgba(236,72,153,0.92)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fbcfe8',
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
                    'linear-gradient(90deg, transparent 0%, #ec4899 34%, #fde047 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO PSÍQUICO
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fff1f2',
                  textShadow: '0 2px 0 #831843, 0 0 14px rgba(236,72,153,0.9)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#f9a8d4' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS ROSE PETALS & MUSICAL NOTES + 5-CHORD ESTOCADA VFX FOREGROUND CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
