import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import { HeroCinematicShaderOverlay } from './HeroCinematicShaderOverlay';

import smurphStormBgJpg from '../assets/images/smurph_draco_storm_peaks_bg_1795912675848.jpg';
import smurphPoseStandPng from '../assets/images/smurph_ult_pose_stand.webp';
import smurphPoseDrawPng from '../assets/images/smurph_ult_pose_draw.webp';
import smurphPoseFireballPng from '../assets/images/smurph_ult_pose_fireball.webp';
import smurphPoseBreathPng from '../assets/images/smurph_ult_pose_breath.webp';
import smurphPoseCloseupPng from '../assets/images/smurph_ult_pose_closeup.webp';
import smurphPoseFinisherPng from '../assets/images/smurph_ult_pose_finisher.webp';
import smurphEmbersAtlasPng from '../assets/images/smurph_ult_embers_atlas.webp';
import smurphFireballPng from '../assets/images/smurph_ult_fireball.webp';
import smurphLightningPng from '../assets/images/smurph_ult_lightning.webp';
import smurphImpactPng from '../assets/images/smurph_ult_impact.webp';

interface SmurphDracoStormCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FloatingStormParticle {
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

interface DragonStrikeEvent {
  active: boolean;
  hitIndex: number; // 1..5
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  mode: 'fireball' | 'breath' | 'finisher';
  angle: number;
}

interface StormSpark {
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

interface StormBrillo {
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
const STRIKE_POOL_SIZE = 10;
const SPARK_POOL_SIZE = 72;
const BRILLO_POOL_SIZE = 34;
const ATLAS_CELL = 128;

const STORM_SPARK_COLORS = ['#38bdf8', '#7dd3fc', '#fb923c', '#fde047', '#f0f9ff'];
const STORM_BRILLO_COLORS = ['#e0f2fe', '#38bdf8', '#fed7aa', '#fb923c'];

const HIT_OFFSETS: ReadonlyArray<{ dx: number; dy: number; ang: number }> = [
  { dx: -16, dy: -22, ang: -0.22 }, // Hit 1: aerial fireball volley
  { dx: 14, dy: -8, ang: 0.08 },    // Hit 2: thunder breath stream
  { dx: -12, dy: 14, ang: 0.25 },   // Hit 3: blazing fireball meteor dive
  { dx: 18, dy: -16, ang: -0.10 },  // Hit 4: full-jaw lightning torrent
  { dx: 0, dy: 4, ang: 0 },         // Hit 5: superhero thunder-fire ground smash
];

const PRELOAD_URLS = [
  smurphStormBgJpg,
  smurphPoseStandPng,
  smurphPoseDrawPng,
  smurphPoseFireballPng,
  smurphPoseBreathPng,
  smurphPoseCloseupPng,
  smurphPoseFinisherPng,
  smurphEmbersAtlasPng,
  smurphFireballPng,
  smurphLightningPng,
  smurphImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function drawStormBrillo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01 || size <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.18);
  halo.addColorStop(0, 'rgba(240,249,255,0.88)');
  halo.addColorStop(0.35, color);
  halo.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.globalAlpha = alpha * 0.72;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.18, 0, Math.PI * 2);
  ctx.fill();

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

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, size * 0.14), 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-size * 1.4, -0.7, size * 2.8, 1.4);
  ctx.restore();
}

/**
 * Fluid 6-Pose Draconic Storm & Dragonfire Cinematic for Smurph Draco (5 Hits).
 * Features WebGL storm/dragonfire shader, seamless phase cross-fades, fireball meteors,
 * jaw-lightning torrents, heroic slam climax, and shimmering star brillos.
 */
export const SmurphDracoStormCinematic: React.FC<SmurphDracoStormCinematicProps> = ({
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
  const poseFireballRef = useRef<HTMLImageElement | null>(null);
  const poseBreathRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const embersAtlasRef = useRef<HTMLImageElement | null>(null);
  const fireballImgRef = useRef<HTMLImageElement | null>(null);
  const lightningImgRef = useRef<HTMLImageElement | null>(null);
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
      if (url === smurphEmbersAtlasPng) embersAtlasRef.current = img;
      if (url === smurphFireballPng) fireballImgRef.current = img;
      if (url === smurphLightningPng) lightningImgRef.current = img;
      if (url === smurphImpactPng) impactImgRef.current = img;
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

    const embersImg = ensureImg(embersAtlasRef, smurphEmbersAtlasPng);
    const fireballImg = ensureImg(fireballImgRef, smurphFireballPng);
    const lightningImg = ensureImg(lightningImgRef, smurphLightningPng);
    const impactImg = ensureImg(impactImgRef, smurphImpactPng);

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

    const particles: FloatingStormParticle[] = Array.from({ length: EMBER_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.62, 1.35);
      return {
        x: rand(-20, cw + 30),
        y: rand(-30, ch + 30),
        vx: rand(22, 68) * depth,
        vy: rand(-82, -26) * depth,
        size: rand(16, 30) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.4, 2.4),
        sway: rand(0, Math.PI * 2),
        vSway: rand(2.5, 5.2),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.7, 0.96),
        depth,
      };
    });

    const strikes: DragonStrikeEvent[] = Array.from({ length: STRIKE_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.52,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      mode: 'fireball',
      angle: 0,
    }));
    let strikeCursor = 0;

    const sparks: StormSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.3,
      color: '#38bdf8',
    }));
    let sparkCursor = 0;

    const brillos: StormBrillo[] = Array.from({ length: BRILLO_POOL_SIZE }, () => ({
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
      color: '#38bdf8',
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
        s.vy = Math.sin(ang) * spd - rand(25, 110);
        s.len = rand(14, 34) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.24, 0.5);
        s.color = STORM_SPARK_COLORS[Math.floor(Math.random() * STORM_SPARK_COLORS.length)];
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
        b.vx = rand(-32, 46);
        b.vy = rand(-66, -16);
        b.size = rand(sizeMax * 0.44, sizeMax);
        b.life = 0;
        b.maxLife = rand(0.38, 0.74);
        b.rot = rand(0, Math.PI * 0.5);
        b.vRot = rand(-2.3, 2.3);
        b.color = STORM_BRILLO_COLORS[Math.floor(Math.random() * STORM_BRILLO_COLORS.length)];
      }
    };

    let wFireball = 1;
    let wBreath = 0;
    let wFinisher = 0;
    let dashKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let auraPulse = 0;
    let activePose: 'fireball' | 'breath' | 'finisher' = 'fireball';
    let advanceSteps = 0;
    let ambientTimer = 0;

    const triggerStrike = (hitNum: number) => {
      const mode: 'fireball' | 'breath' | 'finisher' =
        hitNum >= 5 ? 'finisher' : hitNum % 2 === 0 ? 'breath' : 'fireball';
      activePose = mode;
      advanceSteps = Math.min(4, hitNum - 1);

      const advX = advanceSteps * 5.0;
      const originX =
        mode === 'finisher'
          ? cw * 0.66
          : mode === 'breath'
            ? cw * 0.42 + advX
            : cw * 0.44 + advX;
      const originY =
        mode === 'finisher'
          ? ch * 0.34
          : mode === 'breath'
            ? ch * 0.45
            : ch * 0.39;

      const offset = HIT_OFFSETS[Math.min(HIT_OFFSETS.length - 1, Math.max(0, hitNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.48;

      const slot = strikes[strikeCursor];
      strikeCursor = (strikeCursor + 1) % STRIKE_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = mode === 'finisher' ? 1.04 : 0.62;
      slot.originX = originX;
      slot.originY = originY;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.mode = mode;
      slot.angle = offset.ang;

      const isFinisher = mode === 'finisher';
      dashKick = isFinisher ? 1.55 : 1.05;
      enemyKnock = isFinisher ? 1.78 : 1.08;
      camImpulseX = isFinisher ? -9 : -5;
      camImpulseY = isFinisher ? 11 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isFinisher ? 0.085 : 0.032;
      windGust = isFinisher ? 3.1 : 1.5;
      auraPulse = isFinisher ? 1.55 : 1.05;

      spawnSparks(originX, originY, isFinisher ? 14 : 8, isFinisher ? 1.25 : 0.92, 180);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 30 : 14, isFinisher ? 1.6 : 1.1, 40);
      spawnBrillos(originX, originY, isFinisher ? 5 : 2, 26, isFinisher ? 22 : 14);
      spawnBrillos(slot.targetX, slot.targetY, isFinisher ? 11 : 4, isFinisher ? 72 : 44, isFinisher ? 28 : 18);
    };

    let smoothAuraX = cw * 0.5;
    let smoothAuraY = ch * 0.57;
    let smoothAuraR = 190;
    let smoothAuraAlpha = 0.72;
    let smoothCamScale = 1.0;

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
        activePose = 'fireball';
        wFireball = 1;
        wBreath = 0;
        wFinisher = 0;
        advanceSteps = 0;
      }

      while (st.pendingHits.length > 0) {
        triggerStrike(st.pendingHits.shift()!);
      }

      const dampFast = Math.exp(-13.0 * dt);
      const dampMed = Math.exp(-9.0 * dt);
      dashKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-3.8 * dt);
      auraPulse *= Math.exp(-4.4 * dt);

      ambientTimer += dt;
      if (ambientTimer > 0.14) {
        ambientTimer = 0;
        if (st.phase === 'cutin' || st.phase === 'truename') {
          spawnBrillos(cw * 0.5 + rand(-95, 95), ch * 0.54 + rand(-110, 75), 1, 14, 15);
        } else if (st.phase === 'smashcut') {
          spawnBrillos(cw * 0.5 + rand(-55, 55), ch * 0.45 + rand(-40, 40), 2, 18, 20);
        } else if (inBarrage) {
          spawnBrillos(cw * 0.30 + rand(-55, 55), ch * 0.54 + rand(-65, 60), 1, 18, 13);
        }
      }

      if (inBarrageOrTotal) {
        const blendRate = 1 - Math.exp(-(activePose === 'finisher' ? 17 : 15) * dt);
        const tFb = activePose === 'fireball' ? 1 : 0;
        const tBr = activePose === 'breath' ? 1 : 0;
        const tFn = activePose === 'finisher' ? 1 : 0;
        wFireball += (tFb - wFireball) * blendRate;
        wBreath += (tBr - wBreath) * blendRate;
        wFinisher += (tFn - wFinisher) * blendRate;

        const advX = advanceSteps * 5.0 + dashKick * 12;
        const hoverY = Math.sin(now * 0.008) * 5;

        if (poseFireballRef.current) {
          poseFireballRef.current.style.opacity = wFireball.toFixed(3);
          poseFireballRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(-14 + hoverY + dashKick * 4).toFixed(1)}px, 0) scale(${(1.03 + dashKick * 0.04).toFixed(3)}) rotate(${(dashKick * 2.5).toFixed(2)}deg)`;
        }
        if (poseBreathRef.current) {
          poseBreathRef.current.style.opacity = wBreath.toFixed(3);
          poseBreathRef.current.style.transform = `translate3d(${(advX + 6).toFixed(1)}px, ${(dashKick * 2).toFixed(1)}px, 0) scale(${(1.04 + dashKick * 0.04).toFixed(3)})`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 18).toFixed(1)}px, ${(6 + dashKick * 8).toFixed(1)}px, 0) scale(${(1.08 + dashKick * 0.05).toFixed(3)})`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 17;
          const flinchY = Math.sin(now * 0.055) * enemyKnock * 6;
          const flinchRot = enemyKnock * 7.5;
          const flinchScale = 1 - enemyKnock * 0.068;
          enemyRef.current.style.transform = `translate3d(${flinchX.toFixed(1)}px, ${flinchY.toFixed(1)}px, 0) rotate(${flinchRot.toFixed(2)}deg) scale(${flinchScale.toFixed(3)})`;
        }
      }

      const camLerp = 1 - Math.exp(-8.0 * dt);
      const targetCamScale = inBarrageOrTotal ? 1.02 + advanceSteps * 0.012 + camZoomPulse : 1.0;
      smoothCamScale += (targetCamScale - smoothCamScale) * camLerp;
      if (stageCameraRef.current) {
        const cx = inBarrageOrTotal ? camImpulseX : 0;
        const cy = inBarrageOrTotal ? camImpulseY : 0;
        stageCameraRef.current.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${smoothCamScale.toFixed(4)})`;
      }

      ctx.clearRect(0, 0, cw, ch);

      // PASS 0: CONTINUOUS SMOOTHLY-LERPED DRAGONFIRE & STORM PLASMA AURA
      const auraLerp = 1 - Math.exp(-7.5 * dt);
      const targetAuraX = inBarrageOrTotal ? cw * 0.31 + advanceSteps * 4 : cw * 0.5;
      const targetAuraY = st.phase === 'truename' ? ch * 0.44 : inBarrageOrTotal ? ch * 0.56 : ch * 0.57;
      const targetAuraR = (st.phase === 'smashcut' ? 245 : 205) + Math.sin(now * 0.008) * 14 + auraPulse * 42;
      const targetAuraAlpha = st.phase === 'total' ? 0.36 : 0.88;
      smoothAuraX += (targetAuraX - smoothAuraX) * auraLerp;
      smoothAuraY += (targetAuraY - smoothAuraY) * auraLerp;
      smoothAuraR += (targetAuraR - smoothAuraR) * auraLerp;
      smoothAuraAlpha += (targetAuraAlpha - smoothAuraAlpha) * auraLerp;

      ctx.globalCompositeOperation = 'lighter';
      const outerGrad = ctx.createRadialGradient(
        smoothAuraX,
        smoothAuraY,
        10,
        smoothAuraX,
        smoothAuraY,
        smoothAuraR * 1.32
      );
      outerGrad.addColorStop(0, 'rgba(56,189,248,0.28)');
      outerGrad.addColorStop(0.42, 'rgba(249,115,22,0.18)');
      outerGrad.addColorStop(0.78, 'rgba(14,165,233,0.06)');
      outerGrad.addColorStop(1, 'rgba(14,165,233,0)');
      ctx.globalAlpha = smoothAuraAlpha;
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(smoothAuraX, smoothAuraY, smoothAuraR * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // PASS 1: TRUE-ALPHA FLAME EMBERS, LIGHTNING SPARKS & DRACONIC RUNES
      ctx.globalCompositeOperation = 'source-over';
      const embersReady = embersImg.complete && embersImg.naturalWidth > 0;
      const phaseWindBoost = st.phase === 'smashcut' ? 2.2 : inBarrage ? 1.55 : 0.95;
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

      // PASS 2: ADDITIVE DRAGON FIREBALL COMETS, LIGHTNING TORRENTS, IMPACTS & BRILLOS
      ctx.globalCompositeOperation = 'lighter';
      const fireballReady = fireballImg.complete && fireballImg.naturalWidth > 0;
      const lightningReady = lightningImg.complete && lightningImg.naturalWidth > 0;
      const impactReady = impactImg.complete && impactImg.naturalWidth > 0;

      for (let i = 0; i < STRIKE_POOL_SIZE; i++) {
        const s = strikes[i];
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.maxAge) {
          s.active = false;
          continue;
        }

        const t = clamp01(s.age / s.maxAge);
        const dx = s.targetX - s.originX;
        const dy = s.targetY - s.originY;
        const arcAlpha = t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.8);

        if (arcAlpha > 0.008) {
          if (s.mode === 'fireball') {
            // Flight of 2-3 blazing dragon fireball meteors from Smurph's palms into the enemy
            const flyT = Math.min(1, t / 0.34);
            const curX = s.originX + dx * flyT;
            const curY = s.originY + dy * flyT;
            const rot = Math.atan2(dy, dx) + Math.PI * 0.25;
            const cosF = Math.cos(rot);
            const sinF = Math.sin(rot);

            if (fireballReady) {
              const sz = 148 * (0.82 + t * 0.32);
              ctx.globalAlpha = arcAlpha * 0.95;
              ctx.setTransform(cosF, sinF, -sinF, cosF, curX, curY);
              ctx.drawImage(fireballImg, -sz * 0.5, -sz * 0.5, sz, sz);

              // Secondary twin orb trailing slightly behind
              const sz2 = sz * 0.65;
              ctx.globalAlpha = arcAlpha * 0.72;
              ctx.setTransform(cosF, sinF, -sinF, cosF, curX - dx * 0.16, curY - dy * 0.16 - 24);
              ctx.drawImage(fireballImg, -sz2 * 0.5, -sz2 * 0.5, sz2, sz2);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }
          } else if (s.mode === 'breath') {
            // Concentrated jagged cyan lightning breath torrent stretching from jaws to enemy
            const midX = (s.originX + s.targetX) * 0.5;
            const midY = (s.originY + s.targetY) * 0.5;
            const span = Math.hypot(dx, dy);
            const rot = Math.atan2(dy, dx) - Math.PI * 0.25;
            const cosL = Math.cos(rot);
            const sinL = Math.sin(rot);

            if (lightningReady) {
              const bw = span * 1.15 * Math.min(1, t / 0.16);
              const bh = 135 * (0.85 + Math.sin(t * 16) * 0.08);
              ctx.globalAlpha = arcAlpha * 0.96;
              ctx.setTransform(cosL, sinL, -sinL, cosL, midX, midY);
              ctx.drawImage(lightningImg, -bw * 0.5, -bh * 0.5, bw, bh);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }

            // Extra jagged electric core bolt
            ctx.save();
            ctx.shadowBlur = 18;
            ctx.shadowColor = '#38bdf8';
            ctx.globalAlpha = arcAlpha;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(s.originX, s.originY);
            for (let seg = 1; seg <= 4; seg++) {
              const frac = seg / 5;
              const jx = s.originX + dx * frac;
              const jy = s.originY + dy * frac + Math.sin(now * 0.08 + seg * 2.1) * 14;
              ctx.lineTo(jx, jy);
            }
            ctx.lineTo(s.targetX, s.targetY);
            ctx.stroke();
            ctx.restore();
          } else {
            // Finisher Hit 5: Softly feathered vertical sky-to-ground storm bloom + lightning strike
            const colW = 155 * (0.78 + t * 0.45);
            const colTop = -40;
            const colBot = s.targetY + 125;
            const colH = colBot - colTop;
            const skyHoriz = ctx.createLinearGradient(
              s.targetX - colW * 0.5,
              0,
              s.targetX + colW * 0.5,
              0
            );
            skyHoriz.addColorStop(0, 'rgba(56,189,248,0)');
            skyHoriz.addColorStop(0.5, 'rgba(224,242,254,0.82)');
            skyHoriz.addColorStop(1, 'rgba(249,115,22,0)');
            ctx.globalAlpha = arcAlpha * 0.72;
            ctx.fillStyle = skyHoriz;
            ctx.fillRect(s.targetX - colW * 0.5, colTop, colW, colH);

            // Soft radial ground bloom so bottom of pillar dissolves seamlessly instead of clipping flat
            const groundBloom = ctx.createRadialGradient(
              s.targetX,
              s.targetY + 18,
              8,
              s.targetX,
              s.targetY + 18,
              155
            );
            groundBloom.addColorStop(0, 'rgba(224,242,254,0.85)');
            groundBloom.addColorStop(0.45, 'rgba(249,115,22,0.42)');
            groundBloom.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.globalAlpha = arcAlpha * 0.9;
            ctx.fillStyle = groundBloom;
            ctx.beginPath();
            ctx.arc(s.targetX, s.targetY + 18, 155, 0, Math.PI * 2);
            ctx.fill();

            if (lightningReady) {
              const cosF = Math.cos(-Math.PI * 0.25);
              const sinF = Math.sin(-Math.PI * 0.25);
              ctx.globalAlpha = arcAlpha * 0.9;
              ctx.setTransform(cosF, sinF, -sinF, cosF, s.targetX, s.targetY - 70);
              ctx.drawImage(lightningImg, -150, -90, 300, 180);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }
          }
        }

        // Starburst explosion impact at enemy
        const impT = (t - 0.06) / 0.94;
        if (impactReady && impT > 0 && impT < 1) {
          const impAlpha =
            impT < 0.14 ? impT / 0.14 : Math.pow(1 - (impT - 0.14) / 0.86, 1.45);
          const impSize = (s.mode === 'finisher' ? 300 : 170) * (0.65 + impT * 0.72);
          const impRot = s.hitIndex * 0.62 + impT * 0.24;
          const cosI = Math.cos(impRot);
          const sinI = Math.sin(impRot);
          ctx.globalAlpha = clamp01(impAlpha);
          ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
          ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        // Expanding electric cyan & orange shockwave ring
        const ringAlpha = Math.pow(1 - t, 1.65) * (s.mode === 'finisher' ? 0.88 : 0.64);
        if (ringAlpha > 0.01) {
          const ringR = (s.mode === 'finisher' ? 205 : 118) * Math.pow(t, 0.72);
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = s.mode === 'breath' ? '#38bdf8' : s.mode === 'finisher' ? '#fef08a' : '#fb923c';
          ctx.lineWidth = (s.mode === 'finisher' ? 4.4 : 2.8) * (1 - t * 0.6);
          ctx.beginPath();
          ctx.ellipse(s.targetX, s.targetY, ringR, ringR * 0.56, -0.18, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Sparks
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

      // Twinkling 4-point star brillos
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
        drawStormBrillo(ctx, b.x, b.y, b.size * bScale, b.rot, b.color, bAlpha);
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
  const hitsLanded = Math.min(5, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE DRACONIC STORM & VOLCANIC PEAKS BACKGROUND */}
      <img
        src={smurphStormBgJpg}
        alt="Cumbres volcánicas y tormenta de relámpagos azules de Smurph Draco"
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

      {/* Storm & Dragonfire Atmospheric Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 48% 42%, rgba(56,189,248,0.36) 0%, rgba(234,88,12,0.3) 56%, rgba(4,10,22,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.16) 0%, rgba(8,14,28,0.34) 64%, rgba(3,7,16,0.78) 100%)',
        }}
      />

      {/* GPU WEBGL VOLUMETRIC DRACONIC STORM SHADER */}
      <HeroCinematicShaderOverlay
        variant="smurph_draco_storm"
        phase={phase}
        hitCount={hitCount}
        className="absolute inset-0 w-full h-full z-[10]"
      />

      {/* 2 & 3. CONTINUOUS BEAT 1 -> BEAT 2 (CUTIN -> TRUENAME) */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex flex-col items-center justify-end pointer-events-none transition-opacity duration-500 ease-in-out"
        style={{ opacity: inCutinOrTruename ? 1 : 0 }}
      >
        <div
          className="absolute top-6 inset-x-0 text-center z-30 px-4 transition-opacity duration-300"
          style={{ opacity: inCutin ? 1 : 0 }}
        >
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: '#7dd3fc',
              textShadow: '0 2px 10px rgba(0,0,0,0.96)',
            }}
          >
            TEMPESTAD DRACÓNICA · {config.npClassification}
          </div>
          <div
            className="mx-auto mt-1.5 w-28 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #38bdf8, #fb923c, #38bdf8, transparent)',
            }}
          />
        </div>

        {/* Continuous Smurph Draco & Dragonfire Lightning Aura */}
        <div
          className="relative w-[348px] h-[392px] flex items-end justify-center transition-transform duration-500 ease-out"
          style={{
            transform: inTruename || inSmashcut
              ? 'translate3d(0, -118px, 0) scale(1.03)'
              : 'translate3d(0, -44px, 0) scale(1)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-2 bottom-2 h-[330px] rounded-full blur-2xl pointer-events-none transition-opacity duration-500"
            style={{
              opacity: inTruename ? 0.94 : 0.72,
              background:
                'radial-gradient(ellipse at 50% 58%, rgba(56,189,248,0.52) 0%, rgba(249,115,22,0.34) 48%, transparent 78%)',
            }}
          />
          {inCutinOrTruename && (
            <img
              src={smurphPoseStandPng}
              alt="Smurph Draco en guardia canalizando chispas eléctricas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[290px] h-[350px] object-contain kairon-stand-to-draw"
              style={{
                filter: 'drop-shadow(0 0 18px rgba(56,189,248,0.62))',
              }}
            />
          )}
          <div className="absolute bottom-0 z-20 w-[344px] h-[386px] animate-[heroIdleFloat_2.4s_ease-in-out_infinite]">
            <img
              src={smurphPoseDrawPng}
              alt="Smurph Draco ascendiendo envuelto en llamas dracónicas y relámpagos"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain kairon-draw-follow"
              style={{
                filter:
                  'drop-shadow(0 0 22px rgba(249,115,22,0.72)) drop-shadow(0 0 10px rgba(56,189,248,0.65))',
                WebkitMaskImage:
                  'linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
                maskImage:
                  'linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
              }}
            />
          </div>
        </div>

        {/* Unboxed FGO True Name Calligraphy Veil */}
        <div
          className={`absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 transition-all duration-300 ${
            inTruename ? 'opacity-100 translate-y-0 fgo-truename-veil' : 'opacity-0 translate-y-3'
          }`}
        >
          <div
            className="absolute inset-0 -z-10"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(7,15,29,0.86) 18%, rgba(12,24,46,0.92) 50%, rgba(7,15,29,0.86) 82%, transparent 100%)',
            }}
          />
          <div
            className="w-[82%] h-[1.5px] mb-2.5"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #38bdf8 26%, #fb923c 50%, #38bdf8 74%, transparent 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
            <span style={{ color: '#7dd3fc' }}>{config.epithet}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-orange-300/95">5 IMPACTOS</span>
          </div>
          <h2
            className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #f0f9ff 8%, #7dd3fc 48%, #fb923c 96%)',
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
                'linear-gradient(90deg, transparent 0%, #0369a1 20%, #fb923c 50%, #0369a1 80%, transparent 100%)',
            }}
          />
          <div
            className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
            style={{ color: '#e0f2fe' }}
          >
            Overcharge {overchargePct}%
          </div>
        </div>
      </div>

      {/* 4. BEAT 3 (SMASHCUT): DRACONIC CLOSE-UP */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex items-end justify-center overflow-hidden pointer-events-none transition-all duration-300 ease-out"
        style={{
          opacity: inSmashcut ? 1 : 0,
          transform: inSmashcut
            ? 'scale(1)'
            : inBarrageOrTotal
              ? 'scale(1.12)'
              : 'scale(0.94)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-78 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(14,165,233,0.88) 28%, rgba(249,115,22,0.78) 64%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          }}
        />
        <img
          src={smurphPoseCloseupPng}
          alt="Primer plano de Smurph Draco con ojos dorados y relámpagos azules"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-[404px] h-[440px] object-contain ${
            inSmashcut || inBarrageOrTotal ? 'kairon-closeup-aim' : ''
          }`}
          style={{
            filter:
              'drop-shadow(0 0 24px rgba(56,189,248,0.78)) drop-shadow(0 0 10px rgba(249,115,22,0.52))',
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 80% at 50% 48%, #000 52%, rgba(0,0,0,0.42) 78%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 84% 80% at 50% 48%, #000 52%, rgba(0,0,0,0.42) 78%, transparent 100%)',
          }}
        />
      </div>

      {/* 5. BEAT 4 & 5 (BARRAGE, CLIMAX & TOTAL): 5-HIT DRAGONFIRE & LIGHTNING ASSAULT */}
      <div
        className="relative z-20 w-full h-full transition-opacity duration-300 ease-out"
        style={{ opacity: inBarrageOrTotal ? 1 : 0 }}
      >
        {/* SMURPH FLUID 3-POSE STORM SORCERER RIG */}
        <div className="absolute left-[4px] bottom-[28px] z-20 w-[294px] h-[364px] pointer-events-none">
          <img
            ref={poseFireballRef}
            src={smurphPoseFireballPng}
            alt="Smurph Draco descendiendo y lanzando bolas de fuego dracónicas"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 1,
              filter: 'drop-shadow(0 0 18px rgba(249,115,22,0.72))',
            }}
          />
          <img
            ref={poseBreathRef}
            src={smurphPoseBreathPng}
            alt="Smurph Draco exhalando un torrente de relámpagos dracónicos"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter: 'drop-shadow(0 0 20px rgba(56,189,248,0.78))',
            }}
          />
          <img
            ref={poseFinisherRef}
            src={smurphPoseFinisherPng}
            alt="Smurph Draco ejecutando su aterrizaje superheroico demoledor"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter:
                'drop-shadow(0 0 26px rgba(56,189,248,0.9)) drop-shadow(0 0 10px rgba(249,115,22,0.78))',
              WebkitMaskImage:
                'linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
              maskImage:
                'linear-gradient(to top, transparent 0%, #000 10%, #000 100%)',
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
                key={`smurph-hit-pop-${hitCount}`}
                className="absolute z-40 pointer-events-none fgo-hit-punch"
                style={{
                  top: `${10 + ((hitCount * 19) % 36)}%`,
                  left: `${6 + ((hitCount * 23) % 40)}%`,
                }}
              >
                <span
                  className="block text-[32px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: hitCount >= 5 ? '#7dd3fc' : '#fff7ed',
                    textShadow:
                      hitCount >= 5
                        ? '0 2px 0 #0c4a6e, 0 0 18px rgba(56,189,248,0.98)'
                        : '0 2px 0 #9a3412, 0 0 12px rgba(249,115,22,0.92)',
                  }}
                >
                  {lastHitDamage.toLocaleString('es-ES')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top-Left 5-Hit Draconic Storm Tally */}
        {inBarrage && (
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: hitsLanded >= 5 ? '#7dd3fc' : '#fdba74',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              TORMENTA {hitsLanded} / 5
            </div>
            <div className="mt-1.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => {
                const struck = hitsLanded >= n;
                const isLatest = hitsLanded === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '20px' : '13px',
                      backgroundColor: struck
                        ? isLatest
                          ? '#f0f9ff'
                          : n % 2 === 0
                            ? '#38bdf8'
                            : '#f97316'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: struck
                        ? `0 0 10px ${n % 2 === 0 ? '#38bdf8' : '#f97316'}`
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
            key={`smurph-fgo-counter-${hitCount}`}
            className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
          >
            <div className="flex items-baseline justify-end gap-1.5">
              <span
                className="text-[38px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#7dd3fc',
                  textShadow: '0 2px 0 #0c4a6e, 0 0 14px rgba(56,189,248,0.95)',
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
                  'linear-gradient(90deg, transparent 0%, #38bdf8 34%, #fb923c 100%)',
              }}
            />

            <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
              DAÑO DE RAYO
            </div>
            <div
              className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#f0f9ff',
                textShadow: '0 2px 0 #0c4a6e, 0 0 14px rgba(56,189,248,0.92)',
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

      {/* 6. UNIFIED 60FPS STORM EMBERS, FIREBALLS, LIGHTNING & BRILLOS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
