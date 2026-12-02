import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import mongraalColosseumBgJpg from '../assets/images/mongraal_dwarven_colosseum_bg_1795887219619.jpg';
import mongraalPoseStandPng from '../assets/images/mongraal_ult_pose_stand.webp';
import mongraalPoseDrawPng from '../assets/images/mongraal_ult_pose_draw.webp';
import mongraalPoseShootAPng from '../assets/images/mongraal_ult_pose_shoot_a.webp';
import mongraalPoseShootBPng from '../assets/images/mongraal_ult_pose_shoot_b.webp';
import mongraalPoseCloseupPng from '../assets/images/mongraal_ult_pose_closeup.webp';
import mongraalPoseFinisherPng from '../assets/images/mongraal_ult_pose_finisher.webp';
import mongraalEmbersAtlasPng from '../assets/images/mongraal_ult_embers_atlas.webp';
import mongraalMuzzlePng from '../assets/images/mongraal_ult_muzzle.webp';
import mongraalTracerPng from '../assets/images/mongraal_ult_tracer.webp';
import mongraalImpactPng from '../assets/images/mongraal_ult_impact.webp';

interface MongraalDwarvenColosseumCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FloatingBallisticParticle {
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

interface SpentBrassCasing {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  life: number;
  maxLife: number;
}

interface RevolverShotEvent {
  active: boolean;
  hitIndex: number; // 1..6
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  isFinisher: boolean;
  isFanShot: boolean;
}

interface GunpowderSpark {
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

const EMBER_COUNT = 34;
const CASING_POOL_SIZE = 14;
const SHOT_POOL_SIZE = 7;
const SPARK_POOL_SIZE = 60;
const ATLAS_CELL = 128; // 256x256 2x2 atlas -> 128px per cell

const BALLISTIC_COLORS = ['#fde047', '#fb923c', '#f97316', '#ef4444', '#fff7ed'];

const SHOT_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -16, dy: -22 }, // Shot 1: upper-left shoulder stagger
  { dx: 18, dy: -8 },   // Shot 2: fan-shot right chest
  { dx: -12, dy: 16 },  // Shot 3: braced low rib punch
  { dx: 14, dy: -24 },  // Shot 4: fan-shot temple graze
  { dx: -6, dy: 4 },    // Shot 5: dead-ahead torso blast
  { dx: 0, dy: -4 },    // Shot 6: point-blank execution caliber finisher
];

const PRELOAD_URLS = [
  mongraalColosseumBgJpg,
  mongraalPoseStandPng,
  mongraalPoseDrawPng,
  mongraalPoseShootAPng,
  mongraalPoseShootBPng,
  mongraalPoseCloseupPng,
  mongraalPoseFinisherPng,
  mongraalEmbersAtlasPng,
  mongraalMuzzlePng,
  mongraalTracerPng,
  mongraalImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Fluid 6-Pose Númenórean-Inspired Dwarven Colosseum Heavy Revolver Barrage for Mongraal.
 * Styled directly on Kairon's zero-lag 60fps FGO cinematic architecture.
 */
export const MongraalDwarvenColosseumCinematic: React.FC<
  MongraalDwarvenColosseumCinematicProps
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
  const poseShootARef = useRef<HTMLImageElement | null>(null);
  const poseShootBRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const embersAtlasRef = useRef<HTMLImageElement | null>(null);
  const muzzleImgRef = useRef<HTMLImageElement | null>(null);
  const tracerImgRef = useRef<HTMLImageElement | null>(null);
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
      if (url === mongraalEmbersAtlasPng) embersAtlasRef.current = img;
      if (url === mongraalMuzzlePng) muzzleImgRef.current = img;
      if (url === mongraalTracerPng) tracerImgRef.current = img;
      if (url === mongraalImpactPng) impactImgRef.current = img;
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
      for (let h = prev.lastTriggeredHit + 1; h <= Math.min(6, hitCount); h++) {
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

    const embersImg = ensureImg(embersAtlasRef, mongraalEmbersAtlasPng);
    const muzzleImg = ensureImg(muzzleImgRef, mongraalMuzzlePng);
    const tracerImg = ensureImg(tracerImgRef, mongraalTracerPng);
    const impactImg = ensureImg(impactImgRef, mongraalImpactPng);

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

    // 34 floating embers, shell casings, gunsmoke curls, and hot copper slugs
    const embers: FloatingBallisticParticle[] = Array.from({ length: EMBER_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.6, 1.3);
      return {
        x: rand(-20, cw + 30),
        y: rand(-30, ch + 30),
        vx: rand(20, 62) * depth,
        vy: rand(-74, -24) * depth,
        size: rand(14, 26) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.8, 2.8),
        sway: rand(0, Math.PI * 2),
        vSway: rand(2.2, 4.8),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.65, 0.94),
        depth,
      };
    });

    // Dedicated spinning spent brass shells kicked out of Mongraal's revolver on each shot
    const casings: SpentBrassCasing[] = Array.from({ length: CASING_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vRot: 0,
      size: 20,
      life: 0,
      maxLife: 0.72,
    }));
    let casingCursor = 0;

    const shots: RevolverShotEvent[] = Array.from({ length: SHOT_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.34,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      isFinisher: false,
      isFanShot: false,
    }));
    let shotCursor = 0;

    const sparks: GunpowderSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.24,
      color: '#fde047',
    }));
    let sparkCursor = 0;

    const spawnSparks = (
      x: number,
      y: number,
      count: number,
      speedScale: number,
      dirBiasX: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(180, 560) * speedScale;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(ang) * spd + dirBiasX;
        s.vy = Math.sin(ang) * spd - rand(20, 110);
        s.len = rand(14, 34) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.16, 0.34);
        s.color = BALLISTIC_COLORS[Math.floor(Math.random() * BALLISTIC_COLORS.length)];
      }
    };

    const spawnCasing = (x: number, y: number, isFinisher: boolean) => {
      const count = isFinisher ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const c = casings[casingCursor];
        casingCursor = (casingCursor + 1) % CASING_POOL_SIZE;
        c.active = true;
        c.x = x;
        c.y = y;
        c.vx = rand(-195, -85);
        c.vy = rand(-310, -180);
        c.rot = rand(0, Math.PI * 2);
        c.vRot = rand(-18, -9);
        c.size = rand(19, 25);
        c.life = 0;
        c.maxLife = rand(0.62, 0.88);
      }
    };

    let wShootA = 1;
    let wShootB = 0;
    let wFinisher = 0;
    let recoilKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let activePose: 'shootA' | 'shootB' | 'finisher' = 'shootA';
    let advanceSteps = 0;

    const triggerShot = (hitNum: number) => {
      const isFinisher = hitNum >= 6;
      const isFanShot = hitNum === 2 || hitNum === 4;
      activePose = isFinisher ? 'finisher' : isFanShot ? 'shootB' : 'shootA';
      advanceSteps = Math.min(5, hitNum - 1);

      const advX = advanceSteps * 4.5;
      // Muzzle barrel origins aligned with shoot_a, shoot_b, and finisher silhouettes on left stage
      const originX = isFinisher
        ? cw * 0.44 + advX
        : isFanShot
          ? cw * 0.43 + advX
          : cw * 0.46 + advX;
      const originY = isFinisher
        ? ch * 0.47
        : isFanShot
          ? ch * 0.50
          : ch * 0.48;

      const offset = SHOT_OFFSETS[Math.min(SHOT_OFFSETS.length - 1, Math.max(0, hitNum - 1))];
      const enemyCenterX = cw * 0.76;
      const enemyCenterY = ch * 0.47;

      const slot = shots[shotCursor];
      shotCursor = (shotCursor + 1) % SHOT_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.50 : 0.34;
      slot.originX = originX;
      slot.originY = originY;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.isFinisher = isFinisher;
      slot.isFanShot = isFanShot;

      recoilKick = isFinisher ? 1.55 : 1.08;
      enemyKnock = isFinisher ? 1.72 : 1.12;
      camImpulseX = isFinisher ? -12 : -6.5;
      camImpulseY = isFinisher ? 7 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isFinisher ? 0.08 : 0.036;
      windGust = isFinisher ? 2.9 : 1.45;

      // Eject brass shell from revolver chamber slightly behind muzzle
      spawnCasing(originX - 58, originY - 6, isFinisher);
      spawnSparks(originX, originY, isFinisher ? 14 : 7, isFinisher ? 1.25 : 0.95, 220);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 24 : 12, isFinisher ? 1.5 : 1.05, 55);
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
        activePose = 'shootA';
        wShootA = 1;
        wShootB = 0;
        wFinisher = 0;
      }

      while (st.pendingHits.length > 0) {
        triggerShot(st.pendingHits.shift()!);
      }

      const dampFast = Math.exp(-13.5 * dt);
      const dampMed = Math.exp(-9.5 * dt);
      recoilKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-4.2 * dt);

      if (inBarrage) {
        const blendRate = 1 - Math.exp(-(activePose === 'finisher' ? 30 : 24) * dt);
        const tA = activePose === 'shootA' ? 1 : 0;
        const tB = activePose === 'shootB' ? 1 : 0;
        const tF = activePose === 'finisher' ? 1 : 0;
        wShootA += (tA - wShootA) * blendRate;
        wShootB += (tB - wShootB) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 4.5 - recoilKick * 12;
        const muzzleClimb = -recoilKick * 3.4;

        if (poseShootARef.current) {
          poseShootARef.current.style.opacity = wShootA.toFixed(3);
          poseShootARef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(recoilKick * 3).toFixed(1)}px, 0) scale(${(1 + recoilKick * 0.035).toFixed(3)}) rotate(${muzzleClimb.toFixed(2)}deg)`;
        }
        if (poseShootBRef.current) {
          poseShootBRef.current.style.opacity = wShootB.toFixed(3);
          poseShootBRef.current.style.transform = `translate3d(${(advX + 2).toFixed(1)}px, ${(recoilKick * 2.5).toFixed(1)}px, 0) scale(${(1 + recoilKick * 0.035).toFixed(3)}) rotate(${(muzzleClimb * 1.15).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 4).toFixed(1)}px, ${(-6 + recoilKick * 4).toFixed(1)}px, 0) scale(${(1.06 + recoilKick * 0.05).toFixed(3)}) rotate(${(muzzleClimb * 0.8).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 18;
          const flinchY = Math.sin(now * 0.052) * enemyKnock * 5.5;
          const flinchRot = enemyKnock * 7.2;
          const flinchScale = 1 - enemyKnock * 0.065;
          enemyRef.current.style.transform = `translate3d(${flinchX.toFixed(1)}px, ${flinchY.toFixed(1)}px, 0) rotate(${flinchRot.toFixed(2)}deg) scale(${flinchScale.toFixed(3)})`;
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + advanceSteps * 0.011 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      ctx.clearRect(0, 0, cw, ch);

      // PASS 1: TRUE-ALPHA EMBERS, GUNSMOKE CURLS, COPPER SLUGS & EJECTED BRASS SHELLS
      ctx.globalCompositeOperation = 'source-over';
      const embersReady = embersImg.complete && embersImg.naturalWidth > 0;
      const phaseBoost = st.phase === 'smashcut' ? 2.1 : inBarrage ? 1.4 : 0.85;
      const totalBoost = phaseBoost + windGust;

      for (let i = 0; i < EMBER_COUNT; i++) {
        const p = embers[i];
        p.sway += p.vSway * dt;
        p.rot += p.vRot * dt * (1 + windGust * 0.55);
        p.x += (p.vx * totalBoost + Math.sin(p.sway) * 20) * dt;
        p.y += (p.vy * (0.85 + totalBoost * 0.25) + Math.cos(p.sway * 0.8) * 12) * dt;

        if (p.x > cw + 34) p.x = rand(-30, -8);
        if (p.x < -34) p.x = cw + rand(8, 30);
        if (p.y < -34) {
          p.y = ch + rand(8, 34);
          p.x = rand(0, cw);
        }

        if (embersReady) {
          const cosR = Math.cos(p.rot);
          const sinR = Math.sin(p.rot);
          const half = p.size * 0.5;
          ctx.globalAlpha = p.alpha;
          ctx.setTransform(cosR, sinR, -sinR, cosR, p.x, p.y);
          ctx.drawImage(
            embersImg,
            p.cellX,
            p.cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -half,
            -half,
            p.size,
            p.size,
          );
        }
      }

      // Render tumbling brass casings ejected from revolver chamber (cell 0,0)
      if (embersReady && inBarrage) {
        for (let i = 0; i < CASING_POOL_SIZE; i++) {
          const c = casings[i];
          if (!c.active) continue;
          c.life += dt;
          if (c.life >= c.maxLife) {
            c.active = false;
            continue;
          }
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 680 * dt;
          c.rot += c.vRot * dt;

          const cosC = Math.cos(c.rot);
          const sinC = Math.sin(c.rot);
          const half = c.size * 0.5;
          ctx.globalAlpha = clamp01(1 - c.life / c.maxLife);
          ctx.setTransform(cosC, sinC, -sinC, cosC, c.x, c.y);
          ctx.drawImage(embersImg, 0, 0, ATLAS_CELL, ATLAS_CELL, -half, -half, c.size, c.size);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE MUZZLE BLAST CONES, HIGH-VELOCITY TRACERS, STARBURST IMPACTS & SONIC RINGS
      if (inBarrage) {
        ctx.globalCompositeOperation = 'lighter';
        const muzzleReady = muzzleImg.complete && muzzleImg.naturalWidth > 0;
        const tracerReady = tracerImg.complete && tracerImg.naturalWidth > 0;
        const impactReady = impactImg.complete && impactImg.naturalWidth > 0;

        for (let i = 0; i < SHOT_POOL_SIZE; i++) {
          const s = shots[i];
          if (!s.active) continue;
          s.age += dt;
          if (s.age >= s.maxAge) {
            s.active = false;
            continue;
          }

          const t = clamp01(s.age / s.maxAge);
          const dx = s.targetX - s.originX;
          const dy = s.targetY - s.originY;
          const shotAng = Math.atan2(dy, dx);
          const cosA = Math.cos(shotAng);
          const sinA = Math.sin(shotAng);

          // 2A. Muzzle Blast Cone & Sonic Rings right at revolver barrel
          if (muzzleReady && t < 0.45) {
            const mFrac = t / 0.45;
            const mAlpha = mFrac < 0.18 ? mFrac / 0.18 : 1 - (mFrac - 0.18) / 0.82;
            const mW = (s.isFinisher ? 185 : 132) * (0.75 + mFrac * 0.45);
            const mH = (s.isFinisher ? 138 : 96) * (0.75 + mFrac * 0.45);
            ctx.globalAlpha = clamp01(mAlpha) * 0.96;
            ctx.setTransform(cosA, sinA, -sinA, cosA, s.originX + cosA * (mW * 0.34), s.originY + sinA * (mW * 0.34));
            ctx.drawImage(muzzleImg, -mW * 0.5, -mH * 0.5, mW, mH);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2B. High-Velocity Blazing Tracer Streak from barrel to enemy
          const tracerSpan = 0.28;
          if (t < tracerSpan) {
            const trFrac = t / tracerSpan;
            const headFrac = Math.min(1, trFrac * 1.35);
            const tailFrac = Math.max(0, trFrac * 0.55 - 0.12);
            const hx = s.originX + dx * headFrac;
            const hy = s.originY + dy * headFrac;
            const tx = s.originX + dx * tailFrac;
            const ty = s.originY + dy * tailFrac;
            const lineAlpha = 1 - Math.pow(trFrac, 1.8);

            // Glowing orange-gold ballistic beam
            ctx.globalAlpha = lineAlpha * 0.85;
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = s.isFinisher ? 10 : 6.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(hx, hy);
            ctx.stroke();

            ctx.globalAlpha = lineAlpha * 0.98;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = s.isFinisher ? 4.2 : 2.6;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(hx, hy);
            ctx.stroke();

            // Painted fiery bullet tracer sprite racing along the path
            if (tracerReady) {
              const bx = s.originX + dx * Math.min(0.96, 0.24 + trFrac * 0.78);
              const by = s.originY + dy * Math.min(0.96, 0.24 + trFrac * 0.78);
              const bW = s.isFinisher ? 195 : 145;
              const bH = s.isFinisher ? 56 : 40;
              ctx.globalAlpha = clamp01(lineAlpha * 1.15);
              ctx.setTransform(cosA, sinA, -sinA, cosA, bx, by);
              ctx.drawImage(tracerImg, -bW * 0.65, -bH * 0.5, bW, bH);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }
          }

          // 2C. Explosive Fiery Gunfire Starburst Impact on Enemy
          const impT = (t - 0.07) / 0.88;
          if (impactReady && impT > 0 && impT < 1) {
            const impAlpha =
              impT < 0.16 ? impT / 0.16 : Math.pow(1 - (impT - 0.16) / 0.84, 1.35);
            const impSize = (s.isFinisher ? 260 : 152) * (0.64 + impT * 0.76);
            const impRot = s.hitIndex * 0.62 + impT * 0.3;
            const cosI = Math.cos(impRot);
            const sinI = Math.sin(impRot);
            ctx.globalAlpha = clamp01(impAlpha);
            ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
            ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2D. Dual Ballistic Shockwave Rings (Molten Amber + Crimson Fire)
          if (t > 0.05 && t < 0.8) {
            const ringT = (t - 0.05) / 0.75;
            const ringR = (s.isFinisher ? 165 : 98) * ringT;
            ctx.globalAlpha = (1 - ringT) * (s.isFinisher ? 0.88 : 0.62);
            ctx.strokeStyle = s.hitIndex % 2 === 0 ? '#fde047' : '#f97316';
            ctx.lineWidth = s.isFinisher ? 4.2 : 2.6;
            ctx.beginPath();
            ctx.ellipse(s.targetX, s.targetY, ringR * 0.62, ringR, -0.18, 0, Math.PI * 2);
            ctx.stroke();

            if (s.isFinisher) {
              ctx.globalAlpha = (1 - ringT) * 0.72;
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 2.8;
              ctx.beginPath();
              ctx.ellipse(s.targetX, s.targetY, ringR, ringR * 0.72, 0.25, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        // 2E. Hot Brass & Gunpowder Sparks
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
          sp.vx *= Math.exp(-5.0 * dt);
          sp.vy += 220 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

          ctx.globalAlpha = (1 - stFrac) * 0.96;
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
  const hitsLanded = Math.min(6, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. NÚMENÓREAN-INSPIRED DWARVEN COLOSSEUM UNDER OPEN TWILIGHT SKY */}
      <img
        src={mongraalColosseumBgJpg}
        alt="Coliseo monumental enano bajo el cielo al atardecer"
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

      {/* Warm Amber-Crimson Furnace & Twilight Sky Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4]"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 44%, rgba(249,115,22,0.3) 0%, rgba(153,27,27,0.36) 56%, rgba(12,4,2,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(249,115,22,0.12) 0%, rgba(16,8,6,0.32) 64%, rgba(10,3,2,0.76) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): HOLSTERED READY STANCE -> FIERY REVOLVER DRAW */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fde047',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              COLISEO DE LOS REYES ENANOS · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-28 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #f97316, #fde047, #ef4444, transparent)',
              }}
            />
          </div>

          <div className="relative w-[320px] h-[380px] flex items-end justify-center">
            <img
              src={mongraalPoseStandPng}
              alt="Mongraal midiendo a su presa con la mano en el revólver"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[275px] h-[350px] object-contain kairon-stand-to-draw"
            />
            <img
              src={mongraalPoseDrawPng}
              alt="Mongraal desenfundando su revólver pesado entre llamas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[315px] h-[368px] object-contain kairon-draw-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): FIERY REVOLVER DRAW + UNBOXED FGO CALLIGRAPHY VEIL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[126px] z-20 flex items-end justify-center kairon-draw-hold">
            <img
              src={mongraalPoseDrawPng}
              alt="Mongraal cargando su revólver pesado en llamas"
              referrerPolicy="no-referrer"
              className="w-[318px] h-[368px] object-contain"
            />
          </div>

          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(20,6,3,0.84) 18%, rgba(28,8,4,0.92) 50%, rgba(20,6,3,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #f97316 26%, #fde047 50%, #ef4444 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fde047' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-orange-300/95">6 DISPAROS</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fff7ed 8%, #fde047 48%, #f97316 96%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 12px rgba(0,0,0,0.68)',
              }}
            >
              {config.trueName}
            </h2>
            <div
              className="w-[68%] h-[1.5px] mt-2.5 fgo-truename-shine"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #7f1d1d 20%, #fde047 50%, #7f1d1d 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#ffedd5' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): SNARLING GUNSLINGER CLOSE-UP WITH SMOKING HEAVY REVOLVER */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-78 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.86) 28%, rgba(249,115,22,0.84) 64%, transparent 100%)',
            }}
          />
          <img
            src={mongraalPoseCloseupPng}
            alt="Primer plano de Mongraal apuntando su revólver pesado humeante"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[395px] h-[440px] object-contain kairon-closeup-aim"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): 6-SHOT HEAVY REVOLVER BARRAGE IN THE DWARVEN COLOSSEUM */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* MONGRAAL FLUID 3-POSE GUNSLINGER RIG ON LEFT */}
          <div className="absolute left-[-12px] bottom-[36px] z-20 w-[274px] h-[346px] pointer-events-none">
            <img
              ref={poseShootARef}
              src={mongraalPoseShootAPng}
              alt="Mongraal disparando con su revólver pesado"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseShootBRef}
              src={mongraalPoseShootBPng}
              alt="Mongraal abriendo fuego rápido con casquillos saltando"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseFinisherRef}
              src={mongraalPoseFinisherPng}
              alt="Mongraal descargando el tiro de ejecución final"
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
                  key={`mongraal-hit-pop-${hitCount}`}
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
                      color: hitCount >= 6 ? '#fde047' : '#fff7ed',
                      textShadow:
                        hitCount >= 6
                          ? '0 2px 0 #7f1d1d, 0 0 18px rgba(249,115,22,0.98)'
                          : '0 2px 0 #7f1d1d, 0 0 12px rgba(239,68,68,0.92)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left 6-Chamber Revolver Tally */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: hitsLanded >= 6 ? '#fde047' : '#fed7aa',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              TAMBOR {hitsLanded} / 6
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((n) => {
                const fired = hitsLanded >= n;
                const isLatest = hitsLanded === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 6 ? '20px' : '12px',
                      backgroundColor: fired
                        ? isLatest
                          ? '#fff7ed'
                          : n >= 5
                            ? '#fde047'
                            : '#f97316'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: fired
                        ? `0 0 10px ${n >= 5 ? '#fde047' : '#ef4444'}`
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
              key={`mongraal-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fde047',
                    textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(249,115,22,0.95)',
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
                    'linear-gradient(90deg, transparent 0%, #ef4444 34%, #fde047 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO PERFORANTE
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fff7ed',
                  textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(249,115,22,0.92)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#fde047' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS BALLISTIC EMBERS, EJECTED BRASS SHELLS, MUZZLE BLASTS & TRACER VFX CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
