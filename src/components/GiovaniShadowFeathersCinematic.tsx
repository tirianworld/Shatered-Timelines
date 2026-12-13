import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import { HeroCinematicShaderOverlay } from './HeroCinematicShaderOverlay';

import giovaniRooftopsBgJpg from '../assets/images/giovani_gothic_rooftops_bg_1795912679282.jpg';
import giovaniPoseStandPng from '../assets/images/giovani_ult_pose_stand.webp';
import giovaniPoseDrawPng from '../assets/images/giovani_ult_pose_draw.webp';
import giovaniPoseFeathersPng from '../assets/images/giovani_ult_pose_feathers.webp';
import giovaniPoseLungePng from '../assets/images/giovani_ult_pose_lunge.webp';
import giovaniPoseCloseupPng from '../assets/images/giovani_ult_pose_closeup.webp';
import giovaniPoseFinisherPng from '../assets/images/giovani_ult_pose_finisher.webp';
import giovaniEmbersAtlasPng from '../assets/images/giovani_ult_embers_atlas.webp';
import giovaniSlashPng from '../assets/images/giovani_ult_slash.webp';
import giovaniVortexPng from '../assets/images/giovani_ult_vortex.webp';
import giovaniImpactPng from '../assets/images/giovani_ult_impact.webp';

interface GiovaniShadowFeathersCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FloatingShadowParticle {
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

interface ShadowStrikeEvent {
  active: boolean;
  hitIndex: number; // 1..5
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  mode: 'feathers' | 'lunge' | 'finisher';
  angle: number;
}

interface ShadowSpark {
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

interface ShadowBrillo {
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

const SHADOW_SPARK_COLORS = ['#c084fc', '#e879f9', '#fbbf24', '#a855f7', '#faf5ff'];
const SHADOW_BRILLO_COLORS = ['#faf5ff', '#e879f9', '#fde047', '#c084fc'];

const HIT_OFFSETS: ReadonlyArray<{ dx: number; dy: number; ang: number }> = [
  { dx: -16, dy: -22, ang: -0.35 }, // Hit 1: shadow feather & gold coin volley
  { dx: 18, dy: -10, ang: 0.42 },   // Hit 2: crescent dagger slash
  { dx: -12, dy: 16, ang: -0.25 },  // Hit 3: swirling trickster feather vortex
  { dx: 16, dy: -18, ang: 0.50 },   // Hit 4: profane shadow lunge
  { dx: 0, dy: -4, ang: 0 },        // Hit 5: Pacto del Tomo Violeta eruption
];

const PRELOAD_URLS = [
  giovaniRooftopsBgJpg,
  giovaniPoseStandPng,
  giovaniPoseDrawPng,
  giovaniPoseFeathersPng,
  giovaniPoseLungePng,
  giovaniPoseCloseupPng,
  giovaniPoseFinisherPng,
  giovaniEmbersAtlasPng,
  giovaniSlashPng,
  giovaniVortexPng,
  giovaniImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function drawShadowBrillo(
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
  halo.addColorStop(0, 'rgba(250,245,255,0.86)');
  halo.addColorStop(0.35, color);
  halo.addColorStop(1, 'rgba(168,85,247,0)');
  ctx.globalAlpha = alpha * 0.7;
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

  ctx.globalAlpha = alpha * 0.52;
  ctx.fillStyle = '#f3e8ff';
  ctx.fillRect(-size * 1.4, -0.7, size * 2.8, 1.4);
  ctx.restore();
}

/**
 * Fluid 6-Pose Gothic Rooftops & Violet Grimoire FGO Ultimate for Giovanni Vázquez (5 Hits).
 * Features WebGL shadow-violet shader, continuous non-clipping auras, razor feather & coin
 * volleys, crescent shadow slashes, grimoire climax eruption, and shimmering star brillos.
 */
export const GiovaniShadowFeathersCinematic: React.FC<
  GiovaniShadowFeathersCinematicProps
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
  const poseFeathersRef = useRef<HTMLImageElement | null>(null);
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
      if (url === giovaniEmbersAtlasPng) embersAtlasRef.current = img;
      if (url === giovaniSlashPng) slashImgRef.current = img;
      if (url === giovaniVortexPng) vortexImgRef.current = img;
      if (url === giovaniImpactPng) impactImgRef.current = img;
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

    const embersImg = ensureImg(embersAtlasRef, giovaniEmbersAtlasPng);
    const slashImg = ensureImg(slashImgRef, giovaniSlashPng);
    const vortexImg = ensureImg(vortexImgRef, giovaniVortexPng);
    const impactImg = ensureImg(impactImgRef, giovaniImpactPng);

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

    const particles: FloatingShadowParticle[] = Array.from({ length: EMBER_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.62, 1.35);
      return {
        x: rand(-20, cw + 30),
        y: rand(-30, ch + 30),
        vx: rand(24, 72) * depth,
        vy: rand(-78, -22) * depth,
        size: rand(16, 29) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.6, 2.6),
        sway: rand(0, Math.PI * 2),
        vSway: rand(2.5, 5.2),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.7, 0.96),
        depth,
      };
    });

    const strikes: ShadowStrikeEvent[] = Array.from({ length: STRIKE_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.48,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      mode: 'feathers',
      angle: 0,
    }));
    let strikeCursor = 0;

    const sparks: ShadowSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.3,
      color: '#c084fc',
    }));
    let sparkCursor = 0;

    const brillos: ShadowBrillo[] = Array.from({ length: BRILLO_POOL_SIZE }, () => ({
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
      color: '#e879f9',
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
        s.vy = Math.sin(ang) * spd - rand(22, 105);
        s.len = rand(14, 34) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.24, 0.48);
        s.color = SHADOW_SPARK_COLORS[Math.floor(Math.random() * SHADOW_SPARK_COLORS.length)];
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
        b.vx = rand(-34, 46);
        b.vy = rand(-64, -14);
        b.size = rand(sizeMax * 0.42, sizeMax);
        b.life = 0;
        b.maxLife = rand(0.36, 0.72);
        b.rot = rand(0, Math.PI * 0.5);
        b.vRot = rand(-2.2, 2.2);
        b.color = SHADOW_BRILLO_COLORS[Math.floor(Math.random() * SHADOW_BRILLO_COLORS.length)];
      }
    };

    let wFeathers = 1;
    let wLunge = 0;
    let wFinisher = 0;
    let dashKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let auraPulse = 0;
    let activePose: 'feathers' | 'lunge' | 'finisher' = 'feathers';
    let advanceSteps = 0;
    let ambientTimer = 0;

    const triggerStrike = (hitNum: number) => {
      const mode: 'feathers' | 'lunge' | 'finisher' =
        hitNum >= 5 ? 'finisher' : hitNum % 2 === 0 ? 'lunge' : 'feathers';
      activePose = mode;
      advanceSteps = Math.min(4, hitNum - 1);

      const advX = advanceSteps * 5.0;
      const originX =
        mode === 'finisher'
          ? cw * 0.38 + advX
          : mode === 'lunge'
            ? cw * 0.45 + advX
            : cw * 0.41 + advX;
      const originY =
        mode === 'finisher'
          ? ch * 0.38
          : mode === 'lunge'
            ? ch * 0.49
            : ch * 0.42;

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
      dashKick = isFinisher ? 1.5 : 1.05;
      enemyKnock = isFinisher ? 1.75 : 1.06;
      camImpulseX = isFinisher ? -9.5 : -5;
      camImpulseY = isFinisher ? 8 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isFinisher ? 0.08 : 0.032;
      windGust = isFinisher ? 3.0 : 1.5;
      auraPulse = isFinisher ? 1.5 : 1.05;

      spawnSparks(originX, originY, isFinisher ? 14 : 7, isFinisher ? 1.25 : 0.92, 180);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 28 : 13, isFinisher ? 1.55 : 1.08, 45);
      spawnBrillos(originX, originY, isFinisher ? 5 : 2, 26, isFinisher ? 22 : 14);
      spawnBrillos(slot.targetX, slot.targetY, isFinisher ? 10 : 4, isFinisher ? 70 : 42, isFinisher ? 28 : 18);
    };

    let smoothAuraX = cw * 0.5;
    let smoothAuraY = ch * 0.57;
    let smoothAuraR = 188;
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
        activePose = 'feathers';
        wFeathers = 1;
        wLunge = 0;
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
          spawnBrillos(cw * 0.62 + rand(-30, 30), ch * 0.55 + rand(-34, 24), 2, 16, 20);
        } else if (inBarrage) {
          spawnBrillos(cw * 0.30 + rand(-55, 55), ch * 0.55 + rand(-65, 60), 1, 18, 13);
        }
      }

      if (inBarrageOrTotal) {
        const blendRate = 1 - Math.exp(-(activePose === 'finisher' ? 17 : 15) * dt);
        const tFe = activePose === 'feathers' ? 1 : 0;
        const tLu = activePose === 'lunge' ? 1 : 0;
        const tFn = activePose === 'finisher' ? 1 : 0;
        wFeathers += (tFe - wFeathers) * blendRate;
        wLunge += (tLu - wLunge) * blendRate;
        wFinisher += (tFn - wFinisher) * blendRate;

        const advX = advanceSteps * 5.0 + dashKick * 12;
        const hoverY = Math.sin(now * 0.009) * 4.5;

        if (poseFeathersRef.current) {
          poseFeathersRef.current.style.opacity = wFeathers.toFixed(3);
          poseFeathersRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(-10 + hoverY + dashKick * 4).toFixed(1)}px, 0) scale(${(1.03 + dashKick * 0.04).toFixed(3)}) rotate(${(dashKick * 2.4).toFixed(2)}deg)`;
        }
        if (poseLungeRef.current) {
          poseLungeRef.current.style.opacity = wLunge.toFixed(3);
          poseLungeRef.current.style.transform = `translate3d(${(advX + 8).toFixed(1)}px, ${(dashKick * 3).toFixed(1)}px, 0) scale(${(1.04 + dashKick * 0.04).toFixed(3)}) rotate(${(dashKick * 2.8).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 6).toFixed(1)}px, ${(-8 + dashKick * 4).toFixed(1)}px, 0) scale(${(1.08 + dashKick * 0.05).toFixed(3)})`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 17;
          const flinchY = Math.sin(now * 0.055) * enemyKnock * 5.5;
          const flinchRot = enemyKnock * 7.2;
          const flinchScale = 1 - enemyKnock * 0.065;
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

      // PASS 0: CONTINUOUS SMOOTHLY-LERPED PROFANE SHADOW-VIOLET HERO AURA
      const auraLerp = 1 - Math.exp(-7.5 * dt);
      const targetAuraX = inBarrageOrTotal ? cw * 0.31 + advanceSteps * 4 : cw * 0.5;
      const targetAuraY = st.phase === 'truename' ? ch * 0.44 : inBarrageOrTotal ? ch * 0.56 : ch * 0.57;
      const targetAuraR = (st.phase === 'smashcut' ? 245 : 204) + Math.sin(now * 0.008) * 14 + auraPulse * 42;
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
      outerGrad.addColorStop(0, 'rgba(168,85,247,0.32)');
      outerGrad.addColorStop(0.42, 'rgba(232,121,249,0.18)');
      outerGrad.addColorStop(0.78, 'rgba(88,28,135,0.06)');
      outerGrad.addColorStop(1, 'rgba(88,28,135,0)');
      ctx.globalAlpha = smoothAuraAlpha;
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(smoothAuraX, smoothAuraY, smoothAuraR * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // PASS 1: TRUE-ALPHA SHADOW FEATHERS, VIOLET FLAMES, GOLD COINS & RUNES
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

      // PASS 2: ADDITIVE FEATHER/COIN PROJECTILES, SHADOW SLASHES, VORTEX, IMPACTS & BRILLOS
      ctx.globalCompositeOperation = 'lighter';
      const slashReady = slashImg.complete && slashImg.naturalWidth > 0;
      const vortexReady = vortexImg.complete && vortexImg.naturalWidth > 0;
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
          if (s.mode === 'feathers') {
            // Feather + gold coin dart barrage from Giovanni to enemy + feather vortex
            if (embersReady) {
              const flyT = Math.min(1, t / 0.34);
              for (let k = -1; k <= 1; k++) {
                const fanY = k * 24 * flyT;
                const px = s.originX + dx * flyT - k * 14;
                const py = s.originY + dy * flyT + fanY;
                const cellX = k === 0 ? ATLAS_CELL : 0;
                const cellY = k === 0 ? ATLAS_CELL : 0;
                const rot = Math.atan2(dy, dx) + k * 0.25 + t * 5.0;
                const cosF = Math.cos(rot);
                const sinF = Math.sin(rot);
                ctx.globalAlpha = arcAlpha * 0.96;
                ctx.setTransform(cosF, sinF, -sinF, cosF, px, py);
                ctx.drawImage(embersImg, cellX, cellY, ATLAS_CELL, ATLAS_CELL, -28, -28, 56, 56);
              }
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }

            if (vortexReady) {
              const vRot = s.age * 7.2 + s.hitIndex;
              const cosV = Math.cos(vRot);
              const sinV = Math.sin(vRot);
              const vw = 210 * (0.78 + t * 0.35);
              const vh = vw * 0.58;
              ctx.globalAlpha = arcAlpha * 0.88;
              ctx.setTransform(cosV, sinV, -sinV, cosV, s.targetX, s.targetY);
              ctx.drawImage(vortexImg, -vw * 0.5, -vh * 0.5, vw, vh);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }
          } else if (s.mode === 'lunge') {
            // Whipping crescent shadow-violet blade arc
            if (slashReady) {
              const midX = s.originX + dx * 0.66;
              const midY = s.originY + dy * 0.66;
              const rot = Math.atan2(dy, dx) + s.angle;
              const cosS = Math.cos(rot);
              const sinS = Math.sin(rot);
              const flipY = s.hitIndex % 2 === 0 ? -1 : 1;
              const w = 240 * (0.76 + t * 0.42);
              const h = 165 * (0.76 + t * 0.34);
              ctx.globalAlpha = arcAlpha * 0.94;
              ctx.setTransform(cosS, sinS, -sinS * flipY, cosS * flipY, midX, midY);
              ctx.drawImage(slashImg, -w * 0.5, -h * 0.5, w, h);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }

            // Neon violet streak
            const leadFrac = Math.min(1, t / 0.15);
            const ex = s.originX + dx * leadFrac;
            const ey = s.originY + dy * leadFrac;
            const ctrlX = (s.originX + s.targetX) * 0.5 + 22;
            const ctrlY = (s.originY + s.targetY) * 0.5 - 56;
            ctx.save();
            ctx.shadowBlur = 18;
            ctx.shadowColor = '#e879f9';
            ctx.globalAlpha = arcAlpha * 0.9;
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 11;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s.originX, s.originY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
            ctx.stroke();

            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ffffff';
            ctx.globalAlpha = arcAlpha;
            ctx.strokeStyle = '#faf5ff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(s.originX, s.originY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
            ctx.stroke();
            ctx.restore();
          } else {
            // Hit 5 Climax: Pacto del Tomo Violeta — softly feathered grimoire pillar + radial bloom + spinning rune vortex
            const colW = 155 * (0.78 + t * 0.44);
            const colGrad = ctx.createLinearGradient(s.targetX - colW * 0.5, 0, s.targetX + colW * 0.5, 0);
            colGrad.addColorStop(0, 'rgba(168,85,247,0)');
            colGrad.addColorStop(0.5, 'rgba(243,232,255,0.82)');
            colGrad.addColorStop(1, 'rgba(232,121,249,0)');
            ctx.globalAlpha = arcAlpha * 0.72;
            ctx.fillStyle = colGrad;
            ctx.fillRect(s.targetX - colW * 0.5, -50, colW, ch + 100);

            const pactBloom = ctx.createRadialGradient(
              s.targetX,
              s.targetY,
              10,
              s.targetX,
              s.targetY,
              160
            );
            pactBloom.addColorStop(0, 'rgba(250,245,255,0.85)');
            pactBloom.addColorStop(0.42, 'rgba(232,121,249,0.42)');
            pactBloom.addColorStop(1, 'rgba(88,28,135,0)');
            ctx.globalAlpha = arcAlpha * 0.9;
            ctx.fillStyle = pactBloom;
            ctx.beginPath();
            ctx.arc(s.targetX, s.targetY, 160, 0, Math.PI * 2);
            ctx.fill();

            if (vortexReady) {
              const vRot = s.age * -8.5;
              const cosV = Math.cos(vRot);
              const sinV = Math.sin(vRot);
              const vw = 275 * (0.8 + t * 0.35);
              const vh = vw * 0.62;
              ctx.globalAlpha = arcAlpha * 0.94;
              ctx.setTransform(cosV, sinV, -sinV, cosV, s.targetX, s.targetY);
              ctx.drawImage(vortexImg, -vw * 0.5, -vh * 0.5, vw, vh);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
            }
          }
        }

        // Profane violet starburst impact at target
        const impT = (t - 0.05) / 0.95;
        if (impactReady && impT > 0 && impT < 1) {
          const impAlpha =
            impT < 0.14 ? impT / 0.14 : Math.pow(1 - (impT - 0.14) / 0.86, 1.45);
          const impSize = (s.mode === 'finisher' ? 295 : 168) * (0.66 + impT * 0.72);
          const impRot = s.hitIndex * 0.58 + impT * 0.25;
          const cosI = Math.cos(impRot);
          const sinI = Math.sin(impRot);
          ctx.globalAlpha = clamp01(impAlpha);
          ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
          ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }

        // Expanding violet-gold shockwave ring
        const ringAlpha = Math.pow(1 - t, 1.65) * (s.mode === 'finisher' ? 0.88 : 0.64);
        if (ringAlpha > 0.01) {
          const ringR = (s.mode === 'finisher' ? 200 : 114) * Math.pow(t, 0.72);
          ctx.globalAlpha = ringAlpha;
          ctx.strokeStyle = s.mode === 'finisher' ? '#fde047' : s.hitIndex % 2 === 0 ? '#e879f9' : '#a855f7';
          ctx.lineWidth = (s.mode === 'finisher' ? 4.4 : 2.7) * (1 - t * 0.6);
          ctx.beginPath();
          ctx.ellipse(s.targetX, s.targetY, ringR, ringR * 0.56, -0.22, 0, Math.PI * 2);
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
        drawShadowBrillo(ctx, b.x, b.y, b.size * bScale, b.rot, b.color, bAlpha);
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
      {/* 1. BESPOKE GOTHIC ROOFTOPS & VIOLET FULL MOON BACKGROUND */}
      <img
        src={giovaniRooftopsBgJpg}
        alt="Tejados góticos bajo la luna llena violeta de Giovani Vázquez"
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

      {/* Nocturnal Violet Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 48% 42%, rgba(168,85,247,0.38) 0%, rgba(107,33,168,0.34) 56%, rgba(8,3,16,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(168,85,247,0.16) 0%, rgba(18,6,30,0.34) 64%, rgba(6,2,12,0.78) 100%)',
        }}
      />

      {/* GPU WEBGL VOLUMETRIC PROFANE VIOLET SHADER */}
      <HeroCinematicShaderOverlay
        variant="giovani_shadow_violet"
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
              color: '#e879f9',
              textShadow: '0 2px 10px rgba(0,0,0,0.96)',
            }}
          >
            PACTO DEL TOMO VIOLETA · {config.npClassification}
          </div>
          <div
            className="mx-auto mt-1.5 w-28 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #a855f7, #fde047, #a855f7, transparent)',
            }}
          />
        </div>

        {/* Continuous Giovanni Vázquez & Violet Grimoire Aura */}
        <div
          className="relative w-[344px] h-[392px] flex items-end justify-center transition-transform duration-500 ease-out"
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
                'radial-gradient(ellipse at 50% 58%, rgba(168,85,247,0.56) 0%, rgba(232,121,249,0.32) 48%, transparent 78%)',
            }}
          />
          {inCutinOrTruename && (
            <img
              src={giovaniPoseStandPng}
              alt="Giovani Vázquez en guardia con su daga y fuego sombrío"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[285px] h-[350px] object-contain kairon-stand-to-draw"
              style={{
                filter: 'drop-shadow(0 0 18px rgba(168,85,247,0.64))',
              }}
            />
          )}
          <div className="absolute bottom-0 z-20 w-[338px] h-[386px] animate-[heroIdleFloat_2.4s_ease-in-out_infinite]">
            <img
              src={giovaniPoseDrawPng}
              alt="Giovani Vázquez invocando runas arcanas del tomo violeta"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain kairon-draw-follow"
              style={{
                filter:
                  'drop-shadow(0 0 22px rgba(168,85,247,0.74)) drop-shadow(0 0 10px rgba(232,121,249,0.58))',
                WebkitMaskImage:
                  'linear-gradient(to top, transparent 0%, #000 8%, #000 100%)',
                maskImage:
                  'linear-gradient(to top, transparent 0%, #000 8%, #000 100%)',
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
                'linear-gradient(90deg, transparent 0%, rgba(14,4,26,0.86) 18%, rgba(26,8,44,0.92) 50%, rgba(14,4,26,0.86) 82%, transparent 100%)',
            }}
          />
          <div
            className="w-[82%] h-[1.5px] mb-2.5"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #a855f7 26%, #fde047 50%, #a855f7 74%, transparent 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
            <span style={{ color: '#e879f9' }}>{config.epithet}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-300/95">5 IMPACTOS</span>
          </div>
          <h2
            className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #faf5ff 8%, #e879f9 48%, #a855f7 96%)',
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
                'linear-gradient(90deg, transparent 0%, #581c87 20%, #e879f9 50%, #581c87 80%, transparent 100%)',
            }}
          />
          <div
            className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
            style={{ color: '#f3e8ff' }}
          >
            Overcharge {overchargePct}%
          </div>
        </div>
      </div>

      {/* 4. BEAT 3 (SMASHCUT): HOODED EAGLE CLOSE-UP */}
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
              'linear-gradient(90deg, transparent 0%, rgba(126,34,206,0.88) 28%, rgba(232,121,249,0.78) 64%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          }}
        />
        <img
          src={giovaniPoseCloseupPng}
          alt="Primer plano de Giovani Vázquez con capucha violeta y mirada rapaz dorada"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-[404px] h-[440px] object-contain ${
            inSmashcut || inBarrageOrTotal ? 'kairon-closeup-aim' : ''
          }`}
          style={{
            filter:
              'drop-shadow(0 0 24px rgba(168,85,247,0.78)) drop-shadow(0 0 10px rgba(232,121,249,0.52))',
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 80% at 50% 48%, #000 52%, rgba(0,0,0,0.42) 78%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 84% 80% at 50% 48%, #000 52%, rgba(0,0,0,0.42) 78%, transparent 100%)',
          }}
        />
      </div>

      {/* 5. BEAT 4 & 5 (BARRAGE, CLIMAX & TOTAL): 5-HIT SHADOW FEATHER & GRIMOIRE EXECUTION */}
      <div
        className="relative z-20 w-full h-full transition-opacity duration-300 ease-out"
        style={{ opacity: inBarrageOrTotal ? 1 : 0 }}
      >
        {/* SHADOW MIRAGE CLONE BEHIND ENEMY DURING BARRAGE (fades smoothly instead of snapping off) */}
        <div
          className="absolute right-[2px] bottom-[88px] w-[190px] h-[235px] pointer-events-none z-10 transition-opacity duration-300 ease-out"
          style={{
            opacity: inBarrage && hitCount >= 2 && hitCount < 5 ? 0.38 : 0,
          }}
        >
          <img
            key={`giovani-mirage-${Math.min(4, Math.max(2, hitCount))}`}
            src={hitCount % 2 === 0 ? giovaniPoseLungePng : giovaniPoseFeathersPng}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain fgo-clone-right"
            style={{
              transform: 'scaleX(-1)',
              filter:
                'hue-rotate(-10deg) saturate(1.55) drop-shadow(0 0 22px rgba(168,85,247,0.9))',
            }}
          />
        </div>

        {/* GIOVANNI FLUID 3-POSE ROGUE SORCERER RIG */}
        <div className="absolute left-[4px] bottom-[28px] z-20 w-[294px] h-[364px] pointer-events-none">
          <img
            ref={poseFeathersRef}
            src={giovaniPoseFeathersPng}
            alt="Giovani Vázquez lanzando plumas sombrías y monedas doradas en el aire"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 1,
              filter: 'drop-shadow(0 0 18px rgba(168,85,247,0.72))',
            }}
          />
          <img
            ref={poseLungeRef}
            src={giovaniPoseLungePng}
            alt="Giovani Vázquez lanzando un tajo sombrío veloz"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter: 'drop-shadow(0 0 18px rgba(232,121,249,0.74))',
            }}
          />
          <img
            ref={poseFinisherRef}
            src={giovaniPoseFinisherPng}
            alt="Giovani Vázquez alzando su tomo violeta entre llamaradas profanas"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter:
                'drop-shadow(0 0 26px rgba(168,85,247,0.92)) drop-shadow(0 0 10px rgba(232,121,249,0.78))',
              WebkitMaskImage:
                'linear-gradient(to top, transparent 0%, #000 11%, #000 100%)',
              maskImage:
                'linear-gradient(to top, transparent 0%, #000 11%, #000 100%)',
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
                key={`giovani-hit-pop-${hitCount}`}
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
                    color: hitCount >= 5 ? '#fde047' : '#faf5ff',
                    textShadow:
                      hitCount >= 5
                        ? '0 2px 0 #581c87, 0 0 18px rgba(232,121,249,0.98)'
                        : '0 2px 0 #581c87, 0 0 12px rgba(168,85,247,0.92)',
                  }}
                >
                  {lastHitDamage.toLocaleString('es-ES')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top-Left 5-Hit Shadow Pact Tally */}
        {inBarrage && (
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: hitsLanded >= 5 ? '#fde047' : '#e879f9',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              PLUMAS {hitsLanded} / 5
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
                          ? '#faf5ff'
                          : n >= 4
                            ? '#e879f9'
                            : '#a855f7'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: struck
                        ? `0 0 10px ${n >= 4 ? '#e879f9' : '#a855f7'}`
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
            key={`giovani-fgo-counter-${hitCount}`}
            className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
          >
            <div className="flex items-baseline justify-end gap-1.5">
              <span
                className="text-[38px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#e879f9',
                  textShadow: '0 2px 0 #581c87, 0 0 14px rgba(168,85,247,0.95)',
                }}
              >
                {hitCount}
              </span>
              <span
                className="text-[13px] font-black italic uppercase tracking-wider"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#c084fc',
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
                  'linear-gradient(90deg, transparent 0%, #a855f7 34%, #e879f9 100%)',
              }}
            />

            <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
              DAÑO NECRÓTICO
            </div>
            <div
              className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#faf5ff',
                textShadow: '0 2px 0 #581c87, 0 0 14px rgba(168,85,247,0.92)',
              }}
            >
              {damageTally.toLocaleString('es-ES')}
            </div>
            {lastHitDamage > 0 && (
              <div
                className="text-[11px] font-bold italic tabular-nums mt-0.5"
                style={{ color: '#e879f9' }}
              >
                +{lastHitDamage.toLocaleString('es-ES')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. UNIFIED 60FPS SHADOW FEATHERS, SLASHES, VORTEX & BRILLOS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
