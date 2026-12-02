import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import { HeroCinematicShaderOverlay } from './HeroCinematicShaderOverlay';

import stariaxAbyssBgJpg from '../assets/images/stariax_abyss_sanctuary_bg_1795888730469.jpg';
import stariaxPoseStandPng from '../assets/images/stariax_ult_pose_stand.webp';
import stariaxPoseDrawPng from '../assets/images/stariax_ult_pose_draw.webp';
import stariaxPoseSpinPng from '../assets/images/stariax_ult_pose_spin.webp';
import stariaxPoseLungePng from '../assets/images/stariax_ult_pose_lunge.webp';
import stariaxPoseCloseupPng from '../assets/images/stariax_ult_pose_closeup.webp';
import stariaxPoseFinisherPng from '../assets/images/stariax_ult_pose_finisher.webp';
import stariaxEmbersAtlasPng from '../assets/images/stariax_ult_embers_atlas.webp';
import stariaxSlashPng from '../assets/images/stariax_ult_slash.webp';
import stariaxVortexPng from '../assets/images/stariax_ult_vortex.webp';
import stariaxImpactPng from '../assets/images/stariax_ult_impact.webp';

interface StariaxAbyssExecutionCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FloatingAbyssParticle {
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

interface DaggerSlashEvent {
  active: boolean;
  hitIndex: number; // 1..7
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  isFinisher: boolean;
  isLunge: boolean;
  slashAngle: number;
}

interface AbyssSpark {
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

interface AbyssBrillo {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vRot: number;
  color: string;
}

const EMBER_COUNT = 38;
const SLASH_POOL_SIZE = 10;
const SPARK_POOL_SIZE = 72;
const BRILLO_POOL_SIZE = 34;
const ATLAS_CELL = 128;

const ABYSS_SPARK_COLORS = ['#fb7185', '#f43f5e', '#e879f9', '#f0abfc', '#fff1f2'];
const ABYSS_BRILLO_COLORS = ['#fff1f2', '#f0abfc', '#fb7185', '#f9a8d4'];

const HIT_OFFSETS: ReadonlyArray<{ dx: number; dy: number; ang: number }> = [
  { dx: -18, dy: -24, ang: -0.45 }, // Hit 1: pirouette high left slice
  { dx: 20, dy: -10, ang: 0.42 },   // Hit 2: low lunge rising cut
  { dx: -14, dy: 16, ang: -0.28 },  // Hit 3: spinning mid sweep
  { dx: 16, dy: -22, ang: 0.55 },   // Hit 4: cross-dagger lunge
  { dx: -10, dy: 6, ang: -0.62 },   // Hit 5: tight vortex spin slice
  { dx: 12, dy: 14, ang: 0.34 },    // Hit 6: twin-fang flash step
  { dx: 0, dy: -4, ang: 0 },        // Hit 7: aerial crimson-magenta X execution
];

const PRELOAD_URLS = [
  stariaxAbyssBgJpg,
  stariaxPoseStandPng,
  stariaxPoseDrawPng,
  stariaxPoseSpinPng,
  stariaxPoseLungePng,
  stariaxPoseCloseupPng,
  stariaxPoseFinisherPng,
  stariaxEmbersAtlasPng,
  stariaxSlashPng,
  stariaxVortexPng,
  stariaxImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function drawStarBrillo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01 || size <= 0.5) return;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Soft radial bloom halo
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.15);
  halo.addColorStop(0, 'rgba(255,241,242,0.85)');
  halo.addColorStop(0.35, color);
  halo.addColorStop(1, 'rgba(225,29,72,0)');
  ctx.globalAlpha = alpha * 0.7;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 4-point diamond star flare
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const rLong = size;
  const rShort = size * 0.16;
  ctx.moveTo(0, -rLong);
  ctx.lineTo(rShort, -rShort);
  ctx.lineTo(rLong, 0);
  ctx.lineTo(rShort, rShort);
  ctx.lineTo(0, rLong);
  ctx.lineTo(-rShort, rShort);
  ctx.lineTo(-rLong, 0);
  ctx.lineTo(-rShort, -rShort);
  ctx.closePath();
  ctx.fill();

  // Pure white-hot core cross
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, size * 0.14), 0, Math.PI * 2);
  ctx.fill();

  // Subtle anamorphic streak
  if (cosR + sinR > -2) {
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = '#fdf2f8';
    ctx.fillRect(-size * 1.45, -0.75, size * 2.9, 1.5);
  }
  ctx.restore();
}

/**
 * Fluid 6-Pose Abyssal Sanctuary Twin-Dagger Pirouette Execution for Stariax (7 Hits).
 * Features dedicated WebGL GLSL Abyss Shader, continuous non-clipping auras, and crisp star brillos.
 */
export const StariaxAbyssExecutionCinematic: React.FC<
  StariaxAbyssExecutionCinematicProps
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
  const poseSpinRef = useRef<HTMLImageElement | null>(null);
  const poseLungeRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const embersAtlasRef = useRef<HTMLImageElement | null>(null);
  const slashImgRef = useRef<HTMLImageElement | null>(null);
  const vortexImgRef = useRef<HTMLImageElement | null>(null);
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
      if (url === stariaxEmbersAtlasPng) embersAtlasRef.current = img;
      if (url === stariaxSlashPng) slashImgRef.current = img;
      if (url === stariaxVortexPng) vortexImgRef.current = img;
      if (url === stariaxImpactPng) impactImgRef.current = img;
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
      if (phase === 'cutin' || phase === 'none') {
        prev.lastTriggeredHit = 0;
        prev.pendingHits.length = 0;
      }
    }
    if (hitCount > prev.lastTriggeredHit && (phase === 'barrage' || phase === 'climax')) {
      for (let h = prev.lastTriggeredHit + 1; h <= Math.min(7, hitCount); h++) {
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

    const embersImg = ensureImg(embersAtlasRef, stariaxEmbersAtlasPng);
    const slashImg = ensureImg(slashImgRef, stariaxSlashPng);
    const vortexImg = ensureImg(vortexImgRef, stariaxVortexPng);
    const impactImg = ensureImg(impactImgRef, stariaxImpactPng);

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

    const particles: FloatingAbyssParticle[] = Array.from({ length: EMBER_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.62, 1.35);
      return {
        x: rand(-20, cw + 30),
        y: rand(-30, ch + 30),
        vx: rand(26, 78) * depth,
        vy: rand(-76, -24) * depth,
        size: rand(15, 28) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.8, 2.8),
        sway: rand(0, Math.PI * 2),
        vSway: rand(2.5, 5.4),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.68, 0.96),
        depth,
      };
    });

    const slashes: DaggerSlashEvent[] = Array.from({ length: SLASH_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.46,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      isFinisher: false,
      isLunge: false,
      slashAngle: 0,
    }));
    let slashCursor = 0;

    const sparks: AbyssSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.28,
      color: '#fb7185',
    }));
    let sparkCursor = 0;

    const brillos: AbyssBrillo[] = Array.from({ length: BRILLO_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 10,
      life: 0,
      maxLife: 0.55,
      rot: 0,
      vRot: 2,
      color: '#f0abfc',
    }));
    let brilloCursor = 0;

    const spawnSparks = (x: number, y: number, count: number, speedScale: number, dirBiasX: number) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(180, 560) * speedScale;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(ang) * spd + dirBiasX;
        s.vy = Math.sin(ang) * spd - rand(20, 100);
        s.len = rand(14, 34) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.24, 0.48);
        s.color = ABYSS_SPARK_COLORS[Math.floor(Math.random() * ABYSS_SPARK_COLORS.length)];
      }
    };

    const spawnBrillos = (x: number, y: number, count: number, spread: number, sizeMax = 22) => {
      for (let i = 0; i < count; i++) {
        const b = brillos[brilloCursor];
        brilloCursor = (brilloCursor + 1) % BRILLO_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const rad = rand(0, spread);
        b.active = true;
        b.x = x + Math.cos(ang) * rad;
        b.y = y + Math.sin(ang) * rad;
        b.vx = rand(-34, 48);
        b.vy = rand(-64, -14);
        b.size = rand(sizeMax * 0.42, sizeMax);
        b.life = 0;
        b.maxLife = rand(0.36, 0.72);
        b.rot = rand(0, Math.PI * 0.5);
        b.vRot = rand(-2.2, 2.2);
        b.color = ABYSS_BRILLO_COLORS[Math.floor(Math.random() * ABYSS_BRILLO_COLORS.length)];
      }
    };

    let wSpin = 1;
    let wLunge = 0;
    let wFinisher = 0;
    let dashKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let auraPulse = 0;
    let activePose: 'spin' | 'lunge' | 'finisher' = 'spin';
    let advanceSteps = 0;
    let ambientTimer = 0;

    const triggerCut = (hitNum: number) => {
      const isFinisher = hitNum >= 7;
      const isLunge = hitNum % 2 === 0 && !isFinisher;
      activePose = isFinisher ? 'finisher' : isLunge ? 'lunge' : 'spin';
      advanceSteps = Math.min(6, hitNum - 1);

      const advX = advanceSteps * 4.5;
      const originX = isFinisher
        ? cw * 0.44 + advX
        : isLunge
          ? cw * 0.45 + advX
          : cw * 0.40 + advX;
      const originY = isFinisher
        ? ch * 0.34
        : isLunge
          ? ch * 0.51
          : ch * 0.44;

      const offset = HIT_OFFSETS[Math.min(HIT_OFFSETS.length - 1, Math.max(0, hitNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.47;

      const slot = slashes[slashCursor];
      slashCursor = (slashCursor + 1) % SLASH_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.82 : 0.46;
      slot.originX = originX;
      slot.originY = originY;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.isFinisher = isFinisher;
      slot.isLunge = isLunge;
      slot.slashAngle = offset.ang;

      dashKick = isFinisher ? 1.55 : 1.05;
      enemyKnock = isFinisher ? 1.72 : 1.06;
      camImpulseX = isFinisher ? -10 : -5.5;
      camImpulseY = isFinisher ? 7 : hitNum % 2 === 0 ? 4.2 : -4.2;
      camZoomPulse = isFinisher ? 0.08 : 0.032;
      windGust = isFinisher ? 3.0 : 1.45;
      auraPulse = isFinisher ? 1.5 : 1.0;

      spawnSparks(originX, originY, isFinisher ? 14 : 7, isFinisher ? 1.25 : 0.92, 185);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 28 : 13, isFinisher ? 1.55 : 1.08, 45);
      spawnBrillos(originX, originY, isFinisher ? 5 : 2, 26, isFinisher ? 20 : 14);
      spawnBrillos(slot.targetX, slot.targetY, isFinisher ? 10 : 4, isFinisher ? 68 : 42, isFinisher ? 28 : 18);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      syncSize();

      const st = stateRef.current;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';
      const inBarrageOrTotal = inBarrage || st.phase === 'total';

      if (st.phase === 'cutin' || st.phase === 'none') {
        activePose = 'spin';
        wSpin = 1;
        wLunge = 0;
        wFinisher = 0;
        advanceSteps = 0;
      }

      while (st.pendingHits.length > 0) {
        triggerCut(st.pendingHits.shift()!);
      }

      const dampFast = Math.exp(-13.0 * dt);
      const dampMed = Math.exp(-9.0 * dt);
      dashKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-3.8 * dt);
      auraPulse *= Math.exp(-4.5 * dt);

      // Periodic twinkling star brillos during cutin/truename/smashcut & barrage
      ambientTimer += dt;
      if (ambientTimer > 0.14) {
        ambientTimer = 0;
        if (st.phase === 'cutin' || st.phase === 'truename') {
          spawnBrillos(cw * 0.5 + rand(-95, 95), ch * 0.54 + rand(-110, 75), 1, 14, 15);
        } else if (st.phase === 'smashcut') {
          // Bright specular glints on Stariax's dagger blade during smashcut
          spawnBrillos(cw * 0.64 + rand(-18, 18), ch * 0.55 + rand(-34, 24), 2, 16, 20);
        } else if (inBarrage) {
          spawnBrillos(cw * 0.30 + rand(-55, 55), ch * 0.56 + rand(-70, 60), 1, 18, 13);
        }
      }

      if (inBarrageOrTotal) {
        const blendRate = 1 - Math.exp(-(activePose === 'finisher' ? 28 : 24) * dt);
        const tS = activePose === 'spin' ? 1 : 0;
        const tL = activePose === 'lunge' ? 1 : 0;
        const tF = activePose === 'finisher' ? 1 : 0;
        wSpin += (tS - wSpin) * blendRate;
        wLunge += (tL - wLunge) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 4.5 + dashKick * 14;
        const spinTilt = Math.sin(now * 0.018) * 3.2 + dashKick * 3.0;

        if (poseSpinRef.current) {
          poseSpinRef.current.style.opacity = wSpin.toFixed(3);
          poseSpinRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(-8 + dashKick * 4).toFixed(1)}px, 0) scale(${(1.02 + dashKick * 0.04).toFixed(3)}) rotate(${spinTilt.toFixed(2)}deg)`;
        }
        if (poseLungeRef.current) {
          poseLungeRef.current.style.opacity = wLunge.toFixed(3);
          poseLungeRef.current.style.transform = `translate3d(${(advX + 8).toFixed(1)}px, ${(dashKick * 3).toFixed(1)}px, 0) scale(${(1.03 + dashKick * 0.04).toFixed(3)}) rotate(${(dashKick * 2.5).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 10).toFixed(1)}px, ${(-18 + dashKick * 6).toFixed(1)}px, 0) scale(${(1.08 + dashKick * 0.05).toFixed(3)}) rotate(${(dashKick * 1.5).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 17;
          const flinchY = Math.sin(now * 0.055) * enemyKnock * 5.5;
          const flinchRot = enemyKnock * 7.2;
          const flinchScale = 1 - enemyKnock * 0.065;
          enemyRef.current.style.transform = `translate3d(${flinchX.toFixed(1)}px, ${flinchY.toFixed(1)}px, 0) rotate(${flinchRot.toFixed(2)}deg) scale(${flinchScale.toFixed(3)})`;
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + advanceSteps * 0.01 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      ctx.clearRect(0, 0, cw, ch);

      // PASS 0: CONTINUOUS ADDITIVE ABYSSAL HERO AURA HALO (never cuts off between phases!)
      ctx.globalCompositeOperation = 'lighter';
      const auraX = inBarrageOrTotal ? cw * 0.31 + advanceSteps * 4 : cw * 0.5;
      const auraY = st.phase === 'truename' ? ch * 0.44 : inBarrageOrTotal ? ch * 0.56 : ch * 0.57;
      const auraR = (st.phase === 'smashcut' ? 235 : 185) + Math.sin(now * 0.008) * 14 + auraPulse * 38;
      const auraGrad = ctx.createRadialGradient(auraX, auraY, 10, auraX, auraY, auraR);
      auraGrad.addColorStop(0, 'rgba(244,63,94,0.34)');
      auraGrad.addColorStop(0.45, 'rgba(217,70,239,0.18)');
      auraGrad.addColorStop(1, 'rgba(225,29,72,0)');
      ctx.globalAlpha = st.phase === 'total' ? 0.5 : 0.85;
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(auraX, auraY, auraR, 0, Math.PI * 2);
      ctx.fill();

      // PASS 1: TRUE-ALPHA BLOOD PETALS, ABYSS FLAMES, DAGGER SHARDS & RUNES (all phases)
      ctx.globalCompositeOperation = 'source-over';
      const embersReady = embersImg.complete && embersImg.naturalWidth > 0;
      const phaseWindBoost =
        st.phase === 'smashcut' ? 2.2 : inBarrage ? 1.55 : 0.95;
      const totalBoost = phaseWindBoost + windGust;

      for (let i = 0; i < EMBER_COUNT; i++) {
        const p = particles[i];
        p.sway += p.vSway * dt;
        p.rot += p.vRot * dt * (1 + windGust * 0.6);
        p.x += (p.vx * totalBoost + Math.sin(p.sway) * 26) * dt;
        p.y += (p.vy * (0.85 + totalBoost * 0.25) + Math.cos(p.sway * 0.8) * 14) * dt;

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
            p.size
          );
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE TWIN-DAGGER SLASH WAVES, VORTEX RINGS, SPARKS & BRILLOS
      // Note: Always run until active elements finish their full decay curve (never cut off abruptly!)
      ctx.globalCompositeOperation = 'lighter';
      const slashReady = slashImg.complete && slashImg.naturalWidth > 0;
      const vortexReady = vortexImg.complete && vortexImg.naturalWidth > 0;
      const impactReady = impactImg.complete && impactImg.naturalWidth > 0;

      for (let i = 0; i < SLASH_POOL_SIZE; i++) {
        const s = slashes[i];
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.maxAge) {
          s.active = false;
          continue;
        }

        const t = clamp01(s.age / s.maxAge);
        const dx = s.targetX - s.originX;
        const dy = s.targetY - s.originY;
        // Smooth full-lifetime fade all the way to t = 1.0 (zero sudden cutoff)
        const arcAlpha = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 1.55);

        if (arcAlpha > 0.008) {
          // 2A. Painted Crimson-Violet Razor Slash Crescent Whipping Across Enemy
          if (slashReady) {
            const midX = s.originX + dx * 0.68;
            const midY = s.originY + dy * 0.68;
            const rot = Math.atan2(dy, dx) + s.slashAngle;
            const cosS = Math.cos(rot);
            const sinS = Math.sin(rot);
            const flipY = s.hitIndex % 2 === 0 ? -1 : 1;
            const w = (s.isFinisher ? 290 : 220) * (0.76 + t * 0.42);
            const h = (s.isFinisher ? 195 : 145) * (0.76 + t * 0.34);
            ctx.globalAlpha = arcAlpha * 0.92;
            ctx.setTransform(cosS, sinS, -sinS * flipY, cosS * flipY, midX, midY);
            ctx.drawImage(slashImg, -w * 0.5, -h * 0.5, w, h);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2B. Spinning Abyssal Pirouette Vortex Ring Encircling Enemy
          if (vortexReady && (!s.isLunge || s.isFinisher)) {
            const vRot = s.age * (s.hitIndex % 2 === 0 ? 7.5 : -7.5) + s.hitIndex;
            const cosV = Math.cos(vRot);
            const sinV = Math.sin(vRot);
            const vw = (s.isFinisher ? 260 : 182) * (0.78 + t * 0.34);
            const vh = vw * 0.66;
            ctx.globalAlpha = arcAlpha * 0.88;
            ctx.setTransform(cosV, sinV, -sinV, cosV, s.targetX, s.targetY);
            ctx.drawImage(vortexImg, -vw * 0.5, -vh * 0.5, vw, vh);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2C. High-Velocity Twin Curved Blade Streaks (+ Full Cross-Screen X-Execution on Hit 7)
          const leadFrac = Math.min(1, t / 0.14);
          const ex = s.originX + dx * leadFrac;
          const ey = s.originY + dy * leadFrac;
          const ctrlX = (s.originX + s.targetX) * 0.5 + (s.isLunge ? 24 : -20);
          const ctrlY = (s.originY + s.targetY) * 0.5 + (s.isLunge ? 58 : -64);

          ctx.save();
          ctx.shadowBlur = s.isFinisher ? 26 : 16;
          ctx.shadowColor = '#ec4899';
          ctx.globalAlpha = arcAlpha * 0.85;
          ctx.strokeStyle = '#e11d48';
          ctx.lineWidth = s.isFinisher ? 20 : 12;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s.originX, s.originY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
          ctx.stroke();

          ctx.shadowBlur = 10;
          ctx.shadowColor = '#ffffff';
          ctx.globalAlpha = arcAlpha * 0.98;
          ctx.strokeStyle = '#fdf2f8';
          ctx.lineWidth = s.isFinisher ? 6 : 3.5;
          ctx.beginPath();
          ctx.moveTo(s.originX, s.originY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
          ctx.stroke();

          if (s.isFinisher) {
            const span = 165 * Math.min(1, t / 0.16);
            for (const sign of [-1, 1]) {
              ctx.shadowBlur = 24;
              ctx.shadowColor = '#f0abfc';
              ctx.globalAlpha = arcAlpha * 0.92;
              ctx.strokeStyle = '#ec4899';
              ctx.lineWidth = 17;
              ctx.beginPath();
              ctx.moveTo(s.targetX - span, s.targetY - span * sign * 0.9);
              ctx.lineTo(s.targetX + span, s.targetY + span * sign * 0.9);
              ctx.stroke();

              ctx.shadowBlur = 12;
              ctx.shadowColor = '#ffffff';
              ctx.globalAlpha = arcAlpha;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 5.5;
              ctx.beginPath();
              ctx.moveTo(s.targetX - span, s.targetY - span * sign * 0.9);
              ctx.lineTo(s.targetX + span, s.targetY + span * sign * 0.9);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // 2D. Abyssal X-Shaped Execution Starburst Impact on Enemy
        const impT = (t - 0.04) / 0.96;
        if (impactReady && impT > 0 && impT < 1) {
          const impAlpha =
            impT < 0.14 ? impT / 0.14 : Math.pow(1 - (impT - 0.14) / 0.86, 1.45);
          const impSize = (s.isFinisher ? 285 : 162) * (0.66 + impT * 0.72);
          const impRot = s.hitIndex * 0.56 + impT * 0.25;
          const cosI = Math.cos(impRot);
          const sinI = Math.sin(impRot);
          ctx.globalAlpha = clamp01(impAlpha);
          ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
          ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        // 2E. Expanding Crimson & Neon Magenta Double Shockwave Rings (smooth dissolve to t=1)
        const ringAlpha = Math.pow(1 - t, 1.65) * (s.isFinisher ? 0.85 : 0.62);
        if (ringAlpha > 0.01) {
          const ringR = (s.isFinisher ? 190 : 112) * Math.pow(t, 0.72);
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = s.hitIndex % 2 === 0 ? '#f0abfc' : '#e11d48';
          ctx.lineWidth = (s.isFinisher ? 4.2 : 2.6) * (1 - t * 0.6);
          ctx.beginPath();
          ctx.ellipse(s.targetX, s.targetY, ringR, ringR * 0.56, -0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 2F. Crimson & Violet Abyssal Sparks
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
        sp.vy += 190 * dt;

        const spd = Math.hypot(sp.vx, sp.vy) || 1;
        const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
        const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

        ctx.globalAlpha = Math.pow(1 - stFrac, 1.4) * 0.96;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      // 2G. Twinkling 4-Point Diamond Star Brillos & Weapon Glints
      for (let i = 0; i < BRILLO_POOL_SIZE; i++) {
        const b = brillos[i];
        if (!b.active) continue;
        b.life += dt;
        if (b.life >= b.maxLife) {
          b.active = false;
          continue;
        }
        const bf = b.life / b.maxLife;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vRot * dt;
        const bAlpha = bf < 0.22 ? bf / 0.22 : Math.pow(1 - (bf - 0.22) / 0.78, 1.35);
        const bScale = bf < 0.28 ? 0.65 + (bf / 0.28) * 0.45 : 1.1 - (bf - 0.28) * 0.35;
        drawStarBrillo(ctx, b.x, b.y, b.size * bScale, b.rot, b.color, bAlpha);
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
  const inCutin = phase === 'cutin';
  const inTruename = phase === 'truename';
  const inCutinOrTruename = inCutin || inTruename;
  const inSmashcut = phase === 'smashcut';
  const inBarrage = phase === 'barrage' || phase === 'climax';
  const inBarrageOrTotal = inBarrage || phase === 'total';
  const hitsLanded = Math.min(7, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE ABYSSAL CATHEDRAL BRIDGE & BLOOD MOON BACKGROUND */}
      <img
        src={stariaxAbyssBgJpg}
        alt="Puente gótico suspendido sobre el abismo carmesí bajo una luna sangrienta"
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

      {/* Crimson Blood Moon & Abyssal Magenta Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 42%, rgba(225,29,72,0.38) 0%, rgba(134,25,143,0.34) 56%, rgba(10,2,10,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(225,29,72,0.16) 0%, rgba(18,4,16,0.32) 64%, rgba(8,1,8,0.76) 100%)',
        }}
      />

      {/* GPU WEBGL VOLUMETRIC ABYSS SHADER (Flame mist, blood-moon rays, shockwaves & brillos) */}
      <HeroCinematicShaderOverlay
        variant="stariax_abyss"
        phase={phase}
        hitCount={hitCount}
        className="absolute inset-0 w-full h-full z-[10]"
      />

      {/* 2 & 3. CONTINUOUS BEAT 1 -> BEAT 2 (CUTIN -> TRUENAME): NO ABRUPT DISMOUNT OR AURA CUTOFF */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex flex-col items-center justify-end pointer-events-none transition-opacity duration-300 ease-out"
        style={{ opacity: inCutinOrTruename ? 1 : 0 }}
      >
        {/* Top Abyssal Header (fades smoothly into Truename) */}
        <div
          className="absolute top-6 inset-x-0 text-center z-30 px-4 transition-opacity duration-300"
          style={{ opacity: inCutin ? 1 : 0 }}
        >
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: '#fda4af',
              textShadow: '0 2px 10px rgba(0,0,0,0.96)',
            }}
          >
            SANTUARIO DEL ABISMO · {config.npClassification}
          </div>
          <div
            className="mx-auto mt-1.5 w-28 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #e11d48, #f0abfc, #e11d48, transparent)',
            }}
          />
        </div>

        {/* Continuous Stariax & Awakening Crimson Flame Aura (smoothly rises from cutin to truename) */}
        <div
          className="relative w-[340px] h-[392px] flex items-end justify-center transition-transform duration-500 ease-out"
          style={{
            transform: inTruename
              ? 'translate3d(0, -118px, 0) scale(1.03)'
              : 'translate3d(0, -44px, 0) scale(1)',
          }}
        >
          {/* Volumetric pulsing aura cushion behind flames so flames dissolve into stage */}
          <div
            aria-hidden="true"
            className="absolute inset-x-2 bottom-2 h-[330px] rounded-full blur-2xl pointer-events-none transition-opacity duration-500"
            style={{
              opacity: inTruename ? 0.92 : 0.72,
              background:
                'radial-gradient(ellipse at 50% 58%, rgba(244,63,94,0.58) 0%, rgba(192,38,211,0.34) 48%, transparent 78%)',
            }}
          />
          {inCutin && (
            <img
              src={stariaxPoseStandPng}
              alt="Stariax en guardia empuñando sus dagas curvas gemelas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[275px] h-[350px] object-contain kairon-stand-to-draw"
              style={{
                filter: 'drop-shadow(0 0 18px rgba(225,29,72,0.58))',
              }}
            />
          )}
          <img
            src={stariaxPoseDrawPng}
            alt="Stariax envuelta en llamas abisales carmesí"
            referrerPolicy="no-referrer"
            className={`absolute bottom-0 z-20 w-[332px] h-[386px] object-contain ${
              inCutin ? 'kairon-draw-follow' : ''
            }`}
            style={{
              filter:
                'drop-shadow(0 0 22px rgba(244,63,94,0.72)) drop-shadow(0 0 8px rgba(232,121,249,0.55))',
            }}
          />
        </div>

        {/* Unboxed FGO True Name Calligraphy Veil (fades in smoothly during Truename) */}
        <div
          className={`absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 transition-all duration-300 ${
            inTruename ? 'opacity-100 translate-y-0 fgo-truename-veil' : 'opacity-0 translate-y-3'
          }`}
        >
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(16,3,14,0.84) 18%, rgba(24,4,20,0.92) 50%, rgba(16,3,14,0.84) 82%, transparent 100%)',
            }}
          />
          <div
            className="w-[82%] h-[1.5px] mb-2.5"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #e11d48 26%, #f0abfc 50%, #e11d48 74%, transparent 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
            <span style={{ color: '#f0abfc' }}>{config.epithet}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-rose-300/95">7 CORTES</span>
          </div>
          <h2
            className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #fff1f2 8%, #f0abfc 48%, #e11d48 96%)',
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
                'linear-gradient(90deg, transparent 0%, #881337 20%, #f0abfc 50%, #881337 80%, transparent 100%)',
            }}
          />
          <div
            className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
            style={{ color: '#ffe4e6' }}
          >
            Overcharge {overchargePct}%
          </div>
        </div>
      </div>

      {/* 4. BEAT 3 (SMASHCUT): FIERCE ANIME CLOSE-UP WITH SMOOTH DISSOLVE & RIM SHADER */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex items-end justify-center overflow-hidden pointer-events-none transition-all duration-200 ease-out"
        style={{
          opacity: inSmashcut ? 1 : 0,
          transform: inSmashcut ? 'scale(1)' : 'scale(1.06)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-78 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(225,29,72,0.88) 28%, rgba(217,70,239,0.78) 64%, transparent 100%)',
          }}
        />
        <img
          src={stariaxPoseCloseupPng}
          alt="Primer plano de Stariax sonriendo con ojos carmesí y daga lista"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-[404px] h-[440px] object-contain ${
            inSmashcut ? 'kairon-closeup-aim' : ''
          }`}
          style={{
            filter:
              'drop-shadow(0 0 24px rgba(225,29,72,0.72)) drop-shadow(0 0 10px rgba(240,171,252,0.48))',
            WebkitMaskImage:
              'radial-gradient(ellipse 95% 94% at 50% 52%, #000 72%, rgba(0,0,0,0.45) 90%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 95% 94% at 50% 52%, #000 72%, rgba(0,0,0,0.45) 90%, transparent 100%)',
          }}
        />
      </div>

      {/* 5. BEAT 4 & 5 (BARRAGE, CLIMAX & TOTAL): 7-HIT PIROUETTE & DUAL DAGGER EXECUTION */}
      <div
        className="relative z-20 w-full h-full transition-opacity duration-200 ease-out"
        style={{ opacity: inBarrageOrTotal ? 1 : 0 }}
      >
        {/* MIRAGE SHADOW CLONE FLASHING BEHIND ENEMY DURING PIROUETTE */}
        {inBarrage && hitCount >= 2 && hitCount < 7 && (
          <img
            key={`stariax-mirage-${hitCount}`}
            src={hitCount % 2 === 0 ? stariaxPoseSpinPng : stariaxPoseLungePng}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute right-[2px] bottom-[88px] w-[190px] h-[235px] object-contain opacity-38 pointer-events-none z-10 fgo-clone-right"
            style={{
              transform: 'scaleX(-1)',
              filter:
                'hue-rotate(12deg) saturate(1.55) drop-shadow(0 0 22px rgba(225,29,72,0.9))',
            }}
          />
        )}

        {/* STARIAX FLUID 3-POSE ASSASSIN RIG (framed inside stage so blades/auras never clip) */}
        <div className="absolute left-[4px] bottom-[28px] z-20 w-[290px] h-[364px] pointer-events-none">
          <img
            ref={poseSpinRef}
            src={stariaxPoseSpinPng}
            alt="Stariax ejecutando una pirueta mortal con dagas gemelas"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 1,
              filter: 'drop-shadow(0 0 18px rgba(225,29,72,0.68))',
            }}
          />
          <img
            ref={poseLungeRef}
            src={stariaxPoseLungePng}
            alt="Stariax lanzando una estocada cruzada"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter: 'drop-shadow(0 0 18px rgba(217,70,239,0.68))',
            }}
          />
          <img
            ref={poseFinisherRef}
            src={stariaxPoseFinisherPng}
            alt="Stariax descargando el corte en X de ejecución final"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter:
                'drop-shadow(0 0 26px rgba(244,63,94,0.88)) drop-shadow(0 0 10px rgba(240,171,252,0.72))',
            }}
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
                key={`stariax-hit-pop-${hitCount}`}
                className="absolute z-40 pointer-events-none fgo-hit-punch"
                style={{
                  top: `${10 + ((hitCount * 17) % 36)}%`,
                  left: `${6 + ((hitCount * 23) % 40)}%`,
                }}
              >
                <span
                  className="block text-[32px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: hitCount >= 7 ? '#f0abfc' : '#fff1f2',
                    textShadow:
                      hitCount >= 7
                        ? '0 2px 0 #881337, 0 0 18px rgba(232,121,249,0.98)'
                        : '0 2px 0 #881337, 0 0 12px rgba(225,29,72,0.92)',
                  }}
                >
                  {lastHitDamage.toLocaleString('es-ES')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top-Left 7-Cut Abyssal Pirouette Tally */}
        {inBarrage && (
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: hitsLanded >= 7 ? '#f0abfc' : '#fda4af',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              PIRUETA {hitsLanded} / 7
            </div>
            <div className="mt-1.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                const struck = hitsLanded >= n;
                const isLatest = hitsLanded === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 7 ? '18px' : '11px',
                      backgroundColor: struck
                        ? isLatest
                          ? '#fff1f2'
                          : n >= 6
                            ? '#e879f9'
                            : '#e11d48'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: struck
                        ? `0 0 10px ${n >= 6 ? '#e879f9' : '#e11d48'}`
                        : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
        {inBarrage && hitCount > 0 && (
          <div
            key={`stariax-fgo-counter-${hitCount}`}
            className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
          >
            <div className="flex items-baseline justify-end gap-1.5">
              <span
                className="text-[38px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#f0abfc',
                  textShadow: '0 2px 0 #881337, 0 0 14px rgba(225,29,72,0.95)',
                }}
              >
                {hitCount}
              </span>
              <span
                className="text-[13px] font-black italic uppercase tracking-wider"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fda4af',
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
                  'linear-gradient(90deg, transparent 0%, #e11d48 34%, #f0abfc 100%)',
              }}
            />

            <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
              DAÑO CORTANTE
            </div>
            <div
              className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#fff1f2',
                textShadow: '0 2px 0 #881337, 0 0 14px rgba(225,29,72,0.92)',
              }}
            >
              {damageTally.toLocaleString('es-ES')}
            </div>
            {lastHitDamage > 0 && (
              <div
                className="text-[11px] font-bold italic tabular-nums mt-0.5"
                style={{ color: '#f0abfc' }}
              >
                +{lastHitDamage.toLocaleString('es-ES')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. UNIFIED 60FPS ABYSSAL PETALS, PIROUETTE VORTICES, X-SLASHES & BRILLOS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
