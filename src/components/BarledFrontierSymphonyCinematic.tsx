import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import barledStageBgJpg from '../assets/images/barled_frontier_stage_bg_1795886660986.jpg';
import barledPoseStandPng from '../assets/images/barled_ult_pose_stand.webp';
import barledPoseDrawPng from '../assets/images/barled_ult_pose_draw.webp';
import barledPoseTentaclesPng from '../assets/images/barled_ult_pose_tentacles.webp';
import barledPoseSweepPng from '../assets/images/barled_ult_pose_sweep.webp';
import barledPoseCloseupPng from '../assets/images/barled_ult_pose_closeup.webp';
import barledPoseFinisherPng from '../assets/images/barled_ult_pose_finisher.webp';
import barledNotesAtlasPng from '../assets/images/barled_ult_notes_atlas.webp';
import barledTentaclesPng from '../assets/images/barled_ult_tentacles.webp';
import barledStaffWavePng from '../assets/images/barled_ult_staff_wave.webp';
import barledImpactPng from '../assets/images/barled_ult_impact.webp';

interface BarledFrontierSymphonyCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FloatingScoreParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  sway: number;
  vSway: number;
  cellX: number;
  cellY: number;
  alpha: number;
  depth: number;
}

interface TentacleStrand {
  color: string;
  coreColor: string;
  ampA: number;
  ampB: number;
  freq: number;
  phaseShift: number;
  width: number;
  coilRadius: number;
}

interface TentacleRayVolley {
  active: boolean;
  hitIndex: number; // 1..5
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  isFinisher: boolean;
  isSweep: boolean;
  strands: TentacleStrand[];
}

interface SymphonySpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  color: string;
}

const NOTE_COUNT = 34;
const VOLLEY_POOL_SIZE = 6;
const SPARK_POOL_SIZE = 54;
const ATLAS_CELL = 128; // 256x256 2x2 atlas -> 128px per cell

const TENTACLE_PALETTE: ReadonlyArray<{ color: string; core: string }> = [
  { color: '#ec4899', core: '#fbcfe8' }, // Neon Magenta
  { color: '#22d3ee', core: '#cffafe' }, // Electric Cyan
  { color: '#a855f7', core: '#f3e8ff' }, // Arcane Violet
  { color: '#f59e0b', core: '#fef08a' }, // Musical Staff Gold
  { color: '#38bdf8', core: '#e0f2fe' }, // Sky Volt
  { color: '#f43f5e', core: '#ffe4e6' }, // Frontier Rose
];

const HIT_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -18, dy: -22 }, // Hit 1: upper-left tentacle lash
  { dx: 20, dy: 14 },   // Hit 2: lower-right staff wave sweep
  { dx: 16, dy: -20 },  // Hit 3: upper-right tentacle coil
  { dx: -16, dy: 18 },  // Hit 4: lower-left electric score surge
  { dx: 0, dy: -4 },    // Hit 5: apex overhead spear maelstrom convergence
];

const PRELOAD_URLS = [
  barledStageBgJpg,
  barledPoseStandPng,
  barledPoseDrawPng,
  barledPoseTentaclesPng,
  barledPoseSweepPng,
  barledPoseCloseupPng,
  barledPoseFinisherPng,
  barledNotesAtlasPng,
  barledTentaclesPng,
  barledStaffWavePng,
  barledImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const buildStrands = (count: number): TentacleStrand[] =>
  Array.from({ length: count }, (_, idx) => {
    const pal = TENTACLE_PALETTE[idx % TENTACLE_PALETTE.length];
    return {
      color: pal.color,
      coreColor: pal.core,
      ampA: rand(-58, 58) + (idx % 2 === 0 ? 22 : -22),
      ampB: rand(-54, 54) + (idx % 2 === 0 ? -24 : 24),
      freq: rand(3.2, 6.4),
      phaseShift: rand(0, Math.PI * 2),
      width: rand(5.5, 10.5),
      coilRadius: rand(26, 56),
    };
  });

/**
 * Fluid 6-Pose Frontier Concert Amphitheater + Raised Spear + Tentacle-Like Multicolored Magic Rays & Musical Scores for Barled.
 * Styled directly on Kairon's zero-lag 60fps FGO cinematic architecture.
 */
export const BarledFrontierSymphonyCinematic: React.FC<
  BarledFrontierSymphonyCinematicProps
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
  const poseTentaclesRef = useRef<HTMLImageElement | null>(null);
  const poseSweepRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const notesAtlasRef = useRef<HTMLImageElement | null>(null);
  const tentaclesImgRef = useRef<HTMLImageElement | null>(null);
  const staffWaveImgRef = useRef<HTMLImageElement | null>(null);
  const impactImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastTriggeredHit: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === barledNotesAtlasPng) notesAtlasRef.current = img;
      if (url === barledTentaclesPng) tentaclesImgRef.current = img;
      if (url === barledStaffWavePng) staffWaveImgRef.current = img;
      if (url === barledImpactPng) impactImgRef.current = img;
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
        prev.lastTriggeredHit = 0;
        prev.pendingHits.length = 0;
      }
    }
    if (hitCount > prev.lastTriggeredHit && (phase === 'barrage' || phase === 'climax')) {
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

    const notesImg = ensureImg(notesAtlasRef, barledNotesAtlasPng);
    const tentaclesImg = ensureImg(tentaclesImgRef, barledTentaclesPng);
    const staffWaveImg = ensureImg(staffWaveImgRef, barledStaffWavePng);
    const impactImg = ensureImg(impactImgRef, barledImpactPng);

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

    // 34 swirling notes, treble clefs, score curls, and electric bolts
    const notes: FloatingScoreParticle[] = Array.from({ length: NOTE_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.62, 1.32);
      return {
        x: rand(-20, cw + 30),
        y: rand(-30, ch + 30),
        vx: rand(22, 68) * depth,
        vy: rand(-78, -28) * depth,
        size: rand(16, 30) * depth,
        rot: rand(-0.6, 0.6),
        vRot: rand(-1.8, 1.8),
        sway: rand(0, Math.PI * 2),
        vSway: rand(2.4, 5.2),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.7, 0.96),
        depth,
      };
    });

    const volleys: TentacleRayVolley[] = Array.from({ length: VOLLEY_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.38,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      isFinisher: false,
      isSweep: false,
      strands: [],
    }));
    let volleyCursor = 0;

    const sparks: SymphonySpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.24,
      color: '#22d3ee',
    }));
    let sparkCursor = 0;

    const spawnSparks = (x: number, y: number, count: number, speedScale: number, dirBiasX: number) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(170, 520) * speedScale;
        const pal = TENTACLE_PALETTE[Math.floor(Math.random() * TENTACLE_PALETTE.length)];
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(ang) * spd + dirBiasX;
        s.vy = Math.sin(ang) * spd - rand(25, 105);
        s.len = rand(14, 32) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.18, 0.36);
        s.color = Math.random() > 0.3 ? pal.color : pal.core;
      }
    };

    let wTentacles = 1;
    let wSweep = 0;
    let wFinisher = 0;
    let swingKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let activePose: 'tentacles' | 'sweep' | 'finisher' = 'tentacles';
    let advanceSteps = 0;

    const triggerHit = (hitNum: number) => {
      const isFinisher = hitNum >= 5;
      const isSweep = hitNum === 2 || hitNum === 4;
      activePose = isFinisher ? 'finisher' : isSweep ? 'sweep' : 'tentacles';
      advanceSteps = Math.min(4, hitNum - 1);

      const advanceX = advanceSteps * 6;
      // Spear tip origins matching Barled's raised / thrusting / sweeping spear poses
      const originX = isFinisher
        ? cw * 0.38 + advanceX
        : isSweep
          ? cw * 0.28 + advanceX
          : cw * 0.44 + advanceX;
      const originY = isFinisher
        ? ch * 0.25
        : isSweep
          ? ch * 0.56
          : ch * 0.44;

      const offset = HIT_OFFSETS[Math.min(HIT_OFFSETS.length - 1, Math.max(0, hitNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.47;

      const slot = volleys[volleyCursor];
      volleyCursor = (volleyCursor + 1) % VOLLEY_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.52 : 0.36;
      slot.originX = originX;
      slot.originY = originY;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.isFinisher = isFinisher;
      slot.isSweep = isSweep;
      slot.strands = buildStrands(isFinisher ? 7 : 4);

      swingKick = isFinisher ? 1.48 : 1.05;
      enemyKnock = isFinisher ? 1.65 : 1.08;
      camImpulseX = isFinisher ? -11 : -6;
      camImpulseY = isFinisher ? 7 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isFinisher ? 0.075 : 0.032;
      windGust = isFinisher ? 2.8 : 1.35;

      spawnSparks(originX, originY, isFinisher ? 12 : 6, isFinisher ? 1.25 : 0.9, 170);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 22 : 11, isFinisher ? 1.45 : 1.0, 45);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      syncSize();

      const st = stateRef.current;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';

      if (!inBarrage) {
        activePose = 'tentacles';
        wTentacles = 1;
        wSweep = 0;
        wFinisher = 0;
      }

      while (st.pendingHits.length > 0) {
        triggerHit(st.pendingHits.shift()!);
      }

      const dampFast = Math.exp(-12.5 * dt);
      const dampMed = Math.exp(-9.0 * dt);
      swingKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-4.0 * dt);

      if (inBarrage) {
        const blendRate = 1 - Math.exp(-(activePose === 'finisher' ? 28 : 22) * dt);
        const tT = activePose === 'tentacles' ? 1 : 0;
        const tS = activePose === 'sweep' ? 1 : 0;
        const tF = activePose === 'finisher' ? 1 : 0;
        wTentacles += (tT - wTentacles) * blendRate;
        wSweep += (tS - wSweep) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 6 + swingKick * 11;
        const tilt = swingKick * 2.2;

        if (poseTentaclesRef.current) {
          poseTentaclesRef.current.style.opacity = wTentacles.toFixed(3);
          poseTentaclesRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(swingKick * 2).toFixed(1)}px, 0) scale(${(1 + swingKick * 0.035).toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
        }
        if (poseSweepRef.current) {
          poseSweepRef.current.style.opacity = wSweep.toFixed(3);
          poseSweepRef.current.style.transform = `translate3d(${(advX + 4).toFixed(1)}px, ${(swingKick * 2).toFixed(1)}px, 0) scale(${(1 + swingKick * 0.035).toFixed(3)}) rotate(${(-tilt * 0.85).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 6).toFixed(1)}px, ${(-14 + swingKick * 4).toFixed(1)}px, 0) scale(${(1.06 + swingKick * 0.05).toFixed(3)}) rotate(${(tilt * 0.5).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 16;
          const flinchY = Math.sin(now * 0.045) * enemyKnock * 5;
          const flinchRot = enemyKnock * 6.5;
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

      // PASS 1: TRUE-ALPHA FLOATING MUSICAL NOTES, TREBLE CLEFS & STAFF CURLS (all phases)
      ctx.globalCompositeOperation = 'source-over';
      const notesReady = notesImg.complete && notesImg.naturalWidth > 0;
      const phaseWindBoost =
        st.phase === 'smashcut' ? 2.1 : inBarrage ? 1.45 : 0.9;
      const totalBoost = phaseWindBoost + windGust;

      for (let i = 0; i < NOTE_COUNT; i++) {
        const n = notes[i];
        n.sway += n.vSway * dt;
        n.rot += n.vRot * dt * (1 + windGust * 0.5);
        n.x += (n.vx * totalBoost + Math.sin(n.sway) * 26) * dt;
        n.y += (n.vy * (0.85 + totalBoost * 0.25) + Math.cos(n.sway * 0.8) * 14) * dt;

        if (n.x > cw + 36) n.x = rand(-32, -8);
        if (n.x < -36) n.x = cw + rand(8, 32);
        if (n.y < -36) {
          n.y = ch + rand(8, 36);
          n.x = rand(0, cw);
        }

        if (notesReady) {
          const cosR = Math.cos(n.rot);
          const sinR = Math.sin(n.rot);
          const half = n.size * 0.5;
          ctx.globalAlpha = n.alpha;
          ctx.setTransform(cosR, sinR, -sinR, cosR, n.x, n.y);
          ctx.drawImage(
            notesImg,
            n.cellX,
            n.cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -half,
            -half,
            n.size,
            n.size,
          );
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE TENTACLE-LIKE COLORED MAGIC RAYS + SHEET-MUSIC STAVES + HARMONIC BURSTS
      if (inBarrage) {
        ctx.globalCompositeOperation = 'lighter';
        const tentaclesReady = tentaclesImg.complete && tentaclesImg.naturalWidth > 0;
        const staffReady = staffWaveImg.complete && staffWaveImg.naturalWidth > 0;
        const impactReady = impactImg.complete && impactImg.naturalWidth > 0;

        for (let i = 0; i < VOLLEY_POOL_SIZE; i++) {
          const v = volleys[i];
          if (!v.active) continue;
          v.age += dt;
          if (v.age >= v.maxAge) {
            v.active = false;
            continue;
          }
          const t = clamp01(v.age / v.maxAge);
          const dx = v.targetX - v.originX;
          const dy = v.targetY - v.originY;
          const dist = Math.hypot(dx, dy) || 1;
          const nx = -dy / dist;
          const ny = dx / dist;
          const arcAlpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.62);
          const reachFrac = Math.min(1, t / 0.22);

          if (arcAlpha > 0.01) {
            // 2A. Painted Sinuous Magic Tentacles & Sheet Music Staves erupting from the raised spear
            if (tentaclesReady) {
              const midX = v.originX + dx * 0.54;
              const midY = v.originY + dy * 0.54;
              const ang = Math.atan2(dy, dx) + (v.isSweep ? 0.2 : -0.1);
              const cosT = Math.cos(ang);
              const sinT = Math.sin(ang);
              const lenW = (v.isFinisher ? 265 : 210) * (0.65 + reachFrac * 0.45);
              const lenH = (v.isFinisher ? 195 : 145) * (0.75 + reachFrac * 0.35);
              ctx.globalAlpha = arcAlpha * 0.92;
              ctx.setTransform(cosT, sinT, -sinT, cosT, midX, midY);
              ctx.drawImage(tentaclesImg, -lenW * 0.5, -lenH * 0.5, lenW, lenH);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }

            if (staffReady && (v.isSweep || v.isFinisher || v.hitIndex % 2 === 1)) {
              const midX = v.originX + dx * 0.58;
              const midY = v.originY + dy * 0.58 + (v.isSweep ? 16 : -14);
              const rot = Math.atan2(dy, dx) * 0.6 + (v.isSweep ? 0.35 : -0.25);
              const cosS = Math.cos(rot);
              const sinS = Math.sin(rot);
              const szW = v.isFinisher ? 245 : 185;
              const szH = v.isFinisher ? 175 : 135;
              ctx.globalAlpha = arcAlpha * 0.78;
              ctx.setTransform(cosS, sinS, -sinS, cosS, midX, midY);
              ctx.drawImage(staffWaveImg, -szW * 0.5, -szH * 0.5, szW, szH);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }

            // 2B. Writhing, Undulating Tentacle-Rays + 5-Line Musical Score Arcs + Coiling Constriction at Enemy
            const segs = 14;
            for (let sIdx = 0; sIdx < v.strands.length; sIdx++) {
              const stn = v.strands[sIdx];
              const wobblePhase = v.age * 14 + stn.phaseShift;

              // Outer vivid neon tentacle ray
              ctx.globalAlpha = arcAlpha * 0.84;
              ctx.strokeStyle = stn.color;
              ctx.lineWidth = stn.width * (1 - t * 0.35);
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(v.originX, v.originY);
              for (let k = 1; k <= segs; k++) {
                const frac = (k / segs) * reachFrac;
                const env = Math.sin(frac * Math.PI);
                const wave =
                  Math.sin(frac * stn.freq + wobblePhase) * stn.ampA +
                  Math.cos(frac * (stn.freq * 1.6) - wobblePhase * 0.8) * stn.ampB * 0.45;
                const px = v.originX + dx * frac + nx * wave * env;
                const py = v.originY + dy * frac + ny * wave * env;
                ctx.lineTo(px, py);
              }
              ctx.stroke();

              // Inner bright white-tinted magic filament core
              ctx.globalAlpha = arcAlpha * 0.95;
              ctx.strokeStyle = stn.coreColor;
              ctx.lineWidth = Math.max(1.8, stn.width * 0.34);
              ctx.stroke();

              // Tentacle Tip Coiling & Whipping around the Enemy once rays reach target!
              if (reachFrac > 0.78) {
                const coilFrac = clamp01((reachFrac - 0.78) / 0.22);
                const coilAng0 = stn.phaseShift + v.age * 8;
                const coilAng1 = coilAng0 + Math.PI * (0.9 + coilFrac * 0.7);
                const r = stn.coilRadius * (1 - t * 0.32);
                ctx.globalAlpha = arcAlpha * 0.82;
                ctx.strokeStyle = stn.color;
                ctx.lineWidth = stn.width * 0.65;
                ctx.beginPath();
                ctx.ellipse(
                  v.targetX,
                  v.targetY,
                  r,
                  r * 0.62,
                  stn.phaseShift * 0.5,
                  coilAng0,
                  coilAng1,
                );
                ctx.stroke();
              }
            }

            // 2C. Glowing 5-Line Golden Musical Score Staff Ribbon + Traveling Notes from Spear to Enemy
            ctx.globalAlpha = arcAlpha * 0.62;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.4;
            for (let line = -2; line <= 2; line++) {
              const laneOff = line * 6.5;
              ctx.beginPath();
              ctx.moveTo(v.originX, v.originY + laneOff * 0.35);
              for (let k = 1; k <= 12; k++) {
                const frac = (k / 12) * reachFrac;
                const env = Math.sin(frac * Math.PI);
                const sWave = Math.sin(frac * 4.5 - v.age * 11 + v.hitIndex) * 32 * env;
                const px = v.originX + dx * frac + nx * (sWave + laneOff * (0.5 + env * 0.7));
                const py = v.originY + dy * frac + ny * (sWave + laneOff * (0.5 + env * 0.7));
                ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
          }

          // 2D. Harmonic Note-Studded Starburst Impact at Enemy
          const impactT = (t - 0.08) / 0.88;
          if (impactReady && impactT > 0 && impactT < 1) {
            const impAlpha =
              impactT < 0.16 ? impactT / 0.16 : Math.pow(1 - (impactT - 0.16) / 0.84, 1.3);
            const impSize = (v.isFinisher ? 265 : 158) * (0.65 + impactT * 0.72);
            const impRot = v.hitIndex * 0.54 + impactT * 0.35;
            const cosI = Math.cos(impRot);
            const sinI = Math.sin(impRot);
            ctx.globalAlpha = clamp01(impAlpha);
            ctx.setTransform(cosI, sinI, -sinI, cosI, v.targetX, v.targetY);
            ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2E. Expanding Dual Neon Magenta + Electric Cyan Shockwave Rings
          if (t < 0.78) {
            const ringR = (v.isFinisher ? 170 : 102) * (t / 0.78);
            ctx.globalAlpha = (1 - t / 0.78) * (v.isFinisher ? 0.82 : 0.58);
            ctx.strokeStyle = v.hitIndex % 2 === 0 ? '#22d3ee' : '#ec4899';
            ctx.lineWidth = v.isFinisher ? 4 : 2.6;
            ctx.beginPath();
            ctx.ellipse(v.targetX, v.targetY, ringR, ringR * 0.56, -0.25, 0, Math.PI * 2);
            ctx.stroke();

            if (v.isFinisher) {
              ctx.globalAlpha = (1 - t / 0.78) * 0.7;
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(v.targetX, v.targetY, ringR * 0.74, ringR * 0.9, 0.35, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        // 2F. Multicolored Frontier Symphony Sparks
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
          sp.vx *= Math.exp(-4.8 * dt);
          sp.vy += 195 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

          ctx.globalAlpha = (1 - stFrac) * 0.95;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2.4;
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
  const hitsLanded = Math.min(5, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE FRONTIER TWILIGHT CONCERT AMPHITHEATER BACKGROUND */}
      <img
        src={barledStageBgJpg}
        alt="Anfiteatro fronterizo nocturno iluminado por partituras mágicas de neón"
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

      {/* Neon Magenta & Electric Cyan Concert Atmosphere Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4]"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 42%, rgba(34,211,238,0.28) 0%, rgba(162,28,175,0.34) 55%, rgba(8,3,16,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(236,72,153,0.14) 0%, rgba(14,6,26,0.34) 64%, rgba(6,2,14,0.78) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): READY STANCE -> RAISING THE ARCANE SPEAR SKYWARD */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#67e8f9',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              SINFONÍA DE LA FRONTERA · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-28 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #ec4899, #22d3ee, #fde047, transparent)',
              }}
            />
          </div>

          <div className="relative w-[320px] h-[380px] flex items-end justify-center">
            <img
              src={barledPoseStandPng}
              alt="Barled preparando su lanza arcana"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[275px] h-[350px] object-contain kairon-stand-to-draw"
            />
            <img
              src={barledPoseDrawPng}
              alt="Barled alzando su lanza entre llamas magenta y cian"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[315px] h-[368px] object-contain kairon-draw-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): RAISED SPEAR AWAKENING + UNBOXED FGO CALLIGRAPHY VEIL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[126px] z-20 flex items-end justify-center kairon-draw-hold">
            <img
              src={barledPoseDrawPng}
              alt="Barled alzando la lanza mágica para desatar su partitura"
              referrerPolicy="no-referrer"
              className="w-[318px] h-[368px] object-contain"
            />
          </div>

          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(16,4,24,0.82) 18%, rgba(22,6,32,0.92) 50%, rgba(16,4,24,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #ec4899 26%, #22d3ee 50%, #ec4899 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#67e8f9' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-fuchsia-300/95">5 ACORDES</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fdf4ff 8%, #67e8f9 48%, #ec4899 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #831843 20%, #22d3ee 50%, #831843 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#fae8ff' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): WINKING ANIME CLOSE-UP WITH ELECTRIC CYAN EYE & CRACKLING SPEAR */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-75 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(236,72,153,0.84) 28%, rgba(34,211,238,0.78) 62%, transparent 100%)',
            }}
          />
          <img
            src={barledPoseCloseupPng}
            alt="Primer plano de Barled guiñando el ojo con su lanza eléctrica"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[395px] h-[440px] object-contain kairon-closeup-aim"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): SPEAR RAISED + TENTACLE MAGIC RAYS & SHEET MUSIC BARRAGE */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* BARLED FLUID 3-POSE SPEAR RIG ON LEFT */}
          <div className="absolute left-[-14px] bottom-[34px] z-20 w-[272px] h-[350px] pointer-events-none">
            <img
              ref={poseTentaclesRef}
              src={barledPoseTentaclesPng}
              alt="Barled proyectando rayos de magia desde su lanza"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseSweepRef}
              src={barledPoseSweepPng}
              alt="Barled dirigiendo ondas de partitura con su lanza"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseFinisherRef}
              src={barledPoseFinisherPng}
              alt="Barled alzando la lanza mientras brotan tentáculos de magia y partituras"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY ON RIGHT */}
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
                  key={`barled-hit-pop-${hitCount}`}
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
                      color: hitCount >= 5 ? '#67e8f9' : '#fdf4ff',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #831843, 0 0 18px rgba(34,211,238,0.98)'
                          : '0 2px 0 #831843, 0 0 12px rgba(236,72,153,0.92)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left 5-Chord Symphony Indicator */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: hitsLanded >= 5 ? '#67e8f9' : '#f5d0fe',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              PARTITURA {hitsLanded} / 5
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const struck = hitsLanded >= n;
                const isLatest = hitsLanded === n;
                const barColors = ['#ec4899', '#22d3ee', '#a855f7', '#fde047', '#22d3ee'];
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '22px' : '14px',
                      backgroundColor: struck
                        ? isLatest
                          ? '#fdf4ff'
                          : barColors[n - 1]
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: struck ? `0 0 10px ${barColors[n - 1]}` : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`barled-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#67e8f9',
                    textShadow: '0 2px 0 #831843, 0 0 14px rgba(236,72,153,0.92)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#f5d0fe',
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
                    'linear-gradient(90deg, transparent 0%, #ec4899 34%, #22d3ee 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO DE FUERZA
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fdf4ff',
                  textShadow: '0 2px 0 #831843, 0 0 14px rgba(34,211,238,0.9)',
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

      {/* 6. UNIFIED 60FPS NOTES + TENTACLE MAGIC RAYS & SHEET MUSIC VFX CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
