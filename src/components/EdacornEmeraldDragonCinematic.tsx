import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import edacornBgJpg from '../assets/images/edacorn_emerald_sky_bg_1795867835101.jpg';
import edacornPoseStandPng from '../assets/images/edacorn_ult_pose_stand.webp';
import edacornPoseWingsPng from '../assets/images/edacorn_ult_pose_wings.webp';
import edacornPoseCloseupPng from '../assets/images/edacorn_ult_pose_closeup.webp';
import edacornPoseCommandPng from '../assets/images/edacorn_ult_pose_command.webp';
import edacornDragonPng from '../assets/images/edacorn_ult_dragon.webp';
import edacornClawPng from '../assets/images/edacorn_ult_claw.webp';
import edacornBurstPng from '../assets/images/edacorn_ult_burst.webp';
import edacornVfxAtlasPng from '../assets/images/edacorn_ult_vfx_atlas.webp';

interface EdacornEmeraldDragonCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface DragonFireParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  sizeStart: number;
  sizeEnd: number;
  life: number;
  maxLife: number;
  isCore: boolean;
  cellX: number;
  cellY: number;
  rot: number;
  vRot: number;
  alphaPeak: number;
  turbFreq: number;
  turbPhase: number;
  turbAmp: number;
  drag: number;
}

interface SpectralFeather {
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
  swayPhase: number;
}

interface EmeraldEmber {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const FIRE_POOL_SIZE = 76;
const FEATHER_POOL_SIZE = 26;
const EMBER_POOL_SIZE = 44;
const VFX_CELL = 128; // 384x384 3x3 atlas -> 128px per cell

// Exact normalized mouth coordinates inside semi-cartoony edacorn_ult_dragon.png (aspect 0.973)
const DRAGON_MOUTH_NORM_X = 0.881;
const DRAGON_MOUTH_NORM_Y = 0.506;
const DRAGON_W = 304;
const DRAGON_H = 312;

// Flame-only cells in edacorn_ult_vfx_atlas.png (skipping claw-slash cells 3 & 4 for fire stream)
const FLAME_CELLS = [0, 1, 2, 5, 6, 7, 8];

const PRELOAD_URLS = [
  edacornBgJpg,
  edacornPoseStandPng,
  edacornPoseWingsPng,
  edacornPoseCloseupPng,
  edacornPoseCommandPng,
  edacornDragonPng,
  edacornClawPng,
  edacornBurstPng,
  edacornVfxAtlasPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/**
 * Pre-renders a crisp glowing spectral emerald feather sprite once onto a 48x48 offscreen canvas.
 */
function createCachedEmeraldFeatherSprite(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const g = c.getContext('2d');
  if (!g) return null;

  const grad = g.createLinearGradient(8, 40, 40, 8);
  grad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  grad.addColorStop(0.35, 'rgba(52, 211, 153, 0.92)');
  grad.addColorStop(0.72, 'rgba(167, 243, 208, 0.98)');
  grad.addColorStop(1, 'rgba(236, 253, 245, 0.96)');

  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(8, 40);
  g.quadraticCurveTo(14, 16, 40, 8);
  g.quadraticCurveTo(32, 34, 8, 40);
  g.closePath();
  g.fill();

  g.strokeStyle = 'rgba(236, 253, 245, 0.95)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(9, 39);
  g.quadraticCurveTo(22, 24, 38, 10);
  g.stroke();

  return c;
}

/**
 * Pre-renders an incandescent white-emerald radial spirit-flame core puff onto a 64x64 offscreen canvas
 * so the 60fps dragon flamethrower achieves volumetric glowing fire with zero shadowBlur overhead.
 */
function createCachedEmeraldFlameCoreSprite(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;

  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(240, 253, 244, 1)');
  grad.addColorStop(0.24, 'rgba(167, 243, 208, 0.94)');
  grad.addColorStop(0.52, 'rgba(16, 185, 129, 0.62)');
  grad.addColorStop(0.8, 'rgba(5, 150, 105, 0.22)');
  grad.addColorStop(1, 'rgba(4, 120, 87, 0)');

  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * Fluid 4-Pose Spectral Emerald Wings Awakening + European Spectral Emerald Dragon Ultimate for Edacorn.
 *
 * Zero-lag 60fps architecture:
 *  - cutin:    Moonlit gothic citadel ruins bathed in emerald mist; smooth GPU cross-fade Pose 1 (coiled stance, no wings)
 *              -> Pose 2 (rising aloft bursting immense luminous spectral emerald feathered wings) + fluttering feathers.
 *  - truename: Edacorn hovers aloft with wings spread wide while the colossal European spectral emerald dragon
 *              materializes behind him, breathing live animated spectral emerald wisps from its open jaws.
 *  - smashcut: Intense anime close-up of Edacorn's horned helmet with blazing spectral emerald eyes & flaring wings.
 *  - barrage/climax: Edacorn smoothly cross-fades Pose 2 (wings) -> Pose 4 (commanding mid-air dagger thrust) on the left
 *              while the colossal European spectral emerald dragon lunges fiercely across the battlefield, raking triple
 *              emerald claws (hits 1-3) and roaring a continuous 60FPS ANIMATED PARTICLE TORRENT of spectral emerald
 *              spirit fire directly from its live jaw coordinates into the enemy (hits 4-6), closing with a pure-white
 *              impact flash -> smooth fade back to combat.
 */
export const EdacornEmeraldDragonCinematic: React.FC<EdacornEmeraldDragonCinematicProps> = ({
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
  const poseWingsRef = useRef<HTMLImageElement | null>(null);
  const poseCommandRef = useRef<HTMLImageElement | null>(null);
  const dragonWrapRef = useRef<HTMLDivElement | null>(null);
  const dragonMainRef = useRef<HTMLImageElement | null>(null);
  const dragonEchoRef = useRef<HTMLImageElement | null>(null);
  const clawRef = useRef<HTMLImageElement | null>(null);
  const burstRef = useRef<HTMLImageElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const emeraldBurnRef = useRef<HTMLDivElement | null>(null);

  const vfxAtlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastHitProcessed: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  // Pre-decode all sprites once on mount so rapid dragon strikes never drop frames
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === edacornVfxAtlasPng) vfxAtlasRef.current = img;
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

  // Unified 60FPS Zero-GC Engine: Live Volumetric Particle Dragon Fire, Spectral Feathers, Claws & Lunge Choreographer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let atlasImg = vfxAtlasRef.current;
    if (!atlasImg) {
      atlasImg = new Image();
      atlasImg.decoding = 'async';
      atlasImg.src = edacornVfxAtlasPng;
      vfxAtlasRef.current = atlasImg;
    }
    const featherSprite = createCachedEmeraldFeatherSprite();
    const flameCoreSprite = createCachedEmeraldFlameCoreSprite();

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

    const firePool: DragonFireParticle[] = Array.from({ length: FIRE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      sizeStart: 32,
      sizeEnd: 96,
      life: 0,
      maxLife: 0.45,
      isCore: false,
      cellX: 0,
      cellY: 0,
      rot: 0,
      vRot: 0,
      alphaPeak: 0.92,
      turbFreq: 10,
      turbPhase: 0,
      turbAmp: 24,
      drag: 1.4,
    }));
    let fireCursor = 0;

    const feathers: SpectralFeather[] = Array.from({ length: FEATHER_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 24,
      life: 0,
      maxLife: 1.1,
      rot: 0,
      vRot: 0,
      swayPhase: 0,
    }));
    let featherCursor = 0;

    const embers: EmeraldEmber[] = Array.from({ length: EMBER_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3.2,
      life: 0,
      maxLife: 0.85,
    }));
    let emberCursor = 0;

    const spawnFire = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      sizeStart: number,
      sizeEnd: number,
      maxLife: number,
      isCore: boolean,
      alphaPeak: number,
      drag = 1.4,
      cellOverride?: number,
    ) => {
      const p = firePool[fireCursor];
      fireCursor = (fireCursor + 1) % FIRE_POOL_SIZE;
      const cellIdx =
        cellOverride !== undefined
          ? cellOverride
          : FLAME_CELLS[Math.floor(Math.random() * FLAME_CELLS.length)];
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.sizeStart = sizeStart;
      p.sizeEnd = sizeEnd;
      p.life = 0;
      p.maxLife = maxLife;
      p.isCore = isCore;
      p.cellX = (cellIdx % 3) * VFX_CELL;
      p.cellY = Math.floor(cellIdx / 3) * VFX_CELL;
      p.rot = Math.atan2(vy, vx) + rand(-0.45, 0.45);
      p.vRot = rand(-3.6, 3.6);
      p.alphaPeak = alphaPeak;
      p.turbFreq = rand(10, 18);
      p.turbPhase = rand(0, Math.PI * 2);
      p.turbAmp = rand(16, 48);
      p.drag = drag;
    };

    const spawnFeather = (x: number, y: number, vx: number, vy: number, size: number, maxLife: number) => {
      const f = feathers[featherCursor];
      featherCursor = (featherCursor + 1) % FEATHER_POOL_SIZE;
      f.active = true;
      f.x = x;
      f.y = y;
      f.vx = vx;
      f.vy = vy;
      f.size = size;
      f.life = 0;
      f.maxLife = maxLife;
      f.rot = rand(-Math.PI, Math.PI);
      f.vRot = rand(-2.8, 2.8);
      f.swayPhase = rand(0, Math.PI * 2);
    };

    const spawnEmber = (x: number, y: number, vx: number, vy: number, size: number, maxLife: number) => {
      const e = embers[emberCursor];
      emberCursor = (emberCursor + 1) % EMBER_POOL_SIZE;
      e.active = true;
      e.x = x;
      e.y = y;
      e.vx = vx;
      e.vy = vy;
      e.size = size;
      e.life = 0;
      e.maxLife = maxLife;
    };

    let featherAccum = 0;
    let emberAccum = 0;
    let breathEmitAccum = 0;
    let truenameWispAccum = 0;
    let dragonLunge = 0;
    let clawFlash = 0;
    let clawAngle = -14;
    let clawFlip = 1;
    let breathIntensity = 0;
    let burstPulse = 0;
    let enemyRecoil = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let totalTime = 0;
    let wingBurstSpawned = false;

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

      // Enemy impact center on the right side
      const impactX = cw * 0.75;
      const impactY = ch * 0.56;

      // Burst spectral emerald feathers radially when Edacorn unfurls his wings in cutin
      if (st.phase === 'cutin') {
        if (!wingBurstSpawned && phaseElapsed > 0.28) {
          wingBurstSpawned = true;
          for (let i = 0; i < 16; i++) {
            const ang = rand(-Math.PI, 0.25);
            const spd = rand(110, 290);
            spawnFeather(
              cw * 0.5 + rand(-36, 36),
              ch * 0.58 + rand(-28, 28),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 35,
              rand(18, 34),
              rand(0.65, 1.25),
            );
          }
        }
      } else {
        wingBurstSpawned = false;
      }

      // Gentle live animated emerald spirit-fire wisps curling out of the dragon's jaws during truename
      if (st.phase === 'truename' && phaseElapsed > 0.22) {
        truenameWispAccum += dt * 18;
        const tnMouthX = cw * 0.5 + (DRAGON_MOUTH_NORM_X - 0.5) * 370;
        const tnMouthY = ch * 0.03 + DRAGON_MOUTH_NORM_Y * 347;
        while (truenameWispAccum >= 1) {
          truenameWispAccum -= 1;
          const isCore = Math.random() < 0.45;
          spawnFire(
            tnMouthX + rand(-6, 6),
            tnMouthY + rand(-6, 6),
            rand(45, 120),
            rand(-55, 25),
            isCore ? rand(18, 28) : rand(24, 38),
            isCore ? rand(36, 54) : rand(54, 82),
            rand(0.32, 0.58),
            isCore,
            isCore ? 0.65 : 0.72,
            2.2,
          );
        }
      }

      // Process each Spectral Emerald Dragon strike hit (1..6)
      while (st.pendingHits.length > 0) {
        const h = st.pendingHits.shift()!;
        const isFinal = h >= 6;
        const isBreathHit = h >= 3;

        dragonLunge = isFinal ? 1.55 : isBreathHit ? 1.15 : 1.0;
        enemyRecoil = isFinal ? 1.6 : 1.0;
        camImpulseX = (h % 2 === 0 ? 1 : -1) * (isFinal ? 9.5 : 5.5);
        camImpulseY = isFinal ? 9 : 4.5;
        camZoomPulse = isFinal ? 0.072 : 0.032;

        if (h <= 3) {
          // Hits 1-3: Ferocious triple spectral emerald claw rends
          clawFlash = 1.15;
          clawFlip = h % 2 === 0 ? -1 : 1;
          clawAngle = h === 1 ? -18 : h === 2 ? 16 : -6;
          for (let i = 0; i < 6; i++) {
            spawnFire(
              impactX + rand(-44, 44),
              impactY + rand(-52, 44),
              rand(-150, 190),
              rand(-170, 120),
              rand(36, 56),
              rand(74, 118),
              rand(0.28, 0.48),
              false,
              0.92,
              2.6,
              3 + (i % 2),
            );
          }
        }
        if (isBreathHit) {
          // Hits 3-6: Escalating roaring spectral emerald dragon-fire torrent + impact burst
          breathIntensity = Math.min(1.8, Math.max(breathIntensity, isFinal ? 1.7 : 1.25));
          burstPulse = isFinal ? 1.65 : 1.05;
          const cnt = isFinal ? 14 : 8;
          for (let i = 0; i < cnt; i++) {
            const ang = rand(-Math.PI, Math.PI);
            const spd = rand(110, isFinal ? 360 : 250);
            spawnFire(
              impactX + rand(-36, 36),
              impactY + rand(-44, 36),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              rand(34, 58),
              rand(82, isFinal ? 142 : 112),
              rand(0.32, 0.56),
              i % 3 === 0,
              0.94,
              2.4,
            );
          }
        }

        // Spray glowing emerald feathers + spirit sparks on every strike
        for (let i = 0; i < (isFinal ? 10 : 4); i++) {
          spawnFeather(
            cw * 0.25 + rand(-36, 72),
            ch * 0.54 + rand(-68, 48),
            rand(70, 240),
            rand(-160, 40),
            rand(18, 32),
            rand(0.55, 1.05),
          );
        }
        for (let i = 0; i < (isFinal ? 18 : 9); i++) {
          spawnEmber(
            impactX + rand(-46, 46),
            impactY + rand(-54, 46),
            rand(-250, 250),
            rand(-290, 110),
            rand(2.4, 5.4),
            rand(0.35, 0.78),
          );
        }
      }

      // Smooth exponential damping
      const dampFast = Math.exp(-11 * dt);
      const dampMed = Math.exp(-7.6 * dt);
      dragonLunge *= dampMed;
      clawFlash *= Math.exp(-9.5 * dt);
      breathIntensity *= Math.exp(-2.8 * dt);
      burstPulse *= dampMed;
      enemyRecoil *= dampFast;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;

      // Ambient drifting spectral emerald feathers
      featherAccum += dt * (st.phase === 'truename' ? 14 : inBarrage ? 15 : 7);
      while (featherAccum >= 1) {
        featherAccum -= 1;
        spawnFeather(
          inBarrage ? rand(cw * 0.04, cw * 0.52) : rand(20, cw - 20),
          inBarrage ? rand(ch * 0.25, ch * 0.85) : rand(ch * 0.2, ch * 0.9),
          rand(25, 95),
          rand(-95, -25),
          rand(15, 28),
          rand(0.75, 1.4),
        );
      }

      // Ambient rising spectral emerald spirit embers across ALL phases
      emberAccum += dt * (inBarrage ? 34 : 15);
      while (emberAccum >= 1) {
        emberAccum -= 1;
        spawnEmber(
          inBarrage ? impactX + rand(-110, 50) : rand(16, cw - 16),
          inBarrage ? impactY + rand(-90, 70) : ch + rand(0, 14),
          rand(-36, 60),
          rand(-210, -75),
          rand(2, 4.4),
          rand(0.55, 1.2),
        );
      }

      // 60FPS Fluid Choreographer + Live Jaw-Locked Volumetric Dragon Fire for Barrage/Climax
      if (inBarrage) {
        const p = clamp01(phaseElapsed / 1.15);

        // Smooth GPU cross-fade Edacorn from Pose 2 (wings unfurled) -> Pose 4 (commanding mid-air thrust)
        const toCmd = smoothstep(0.05, 0.22, p);
        const hoverY = Math.sin(totalTime * 5.6) * 5.5;
        if (poseWingsRef.current) {
          poseWingsRef.current.style.opacity = (1 - toCmd).toFixed(3);
          poseWingsRef.current.style.transform = `translate3d(${(-toCmd * 10).toFixed(1)}px, ${hoverY.toFixed(1)}px, 0) scale(${(1 - toCmd * 0.04).toFixed(3)})`;
        }
        if (poseCommandRef.current) {
          poseCommandRef.current.style.opacity = toCmd.toFixed(3);
          poseCommandRef.current.style.transform = `translate3d(${((1 - toCmd) * -14 + dragonLunge * 5).toFixed(1)}px, ${(hoverY - toCmd * 4).toFixed(1)}px, 0) scale(${(0.95 + toCmd * 0.07).toFixed(3)})`;
        }

        // Colossal European Spectral Emerald Dragon swoops in from upper-left & lunges fiercely on every strike
        const dragonIn = easeOutCubic(clamp01(p / 0.22));
        const dBaseX = -56 + dragonIn * 56 + dragonLunge * 30;
        const dBaseY = -32 + dragonIn * 32 + dragonLunge * 12 + Math.sin(totalTime * 6.4) * 5;
        const dScale = 0.86 + dragonIn * 0.17 + dragonLunge * 0.08;
        const dRot = -4 + dragonLunge * 5.2;
        if (dragonMainRef.current) {
          dragonMainRef.current.style.opacity = clamp01(dragonIn * 0.94).toFixed(3);
          dragonMainRef.current.style.transform = `translate3d(${dBaseX.toFixed(1)}px, ${dBaseY.toFixed(1)}px, 0) rotate(${dRot.toFixed(2)}deg) scale(${dScale.toFixed(3)})`;
        }
        // Ghostly shimmering spectral double-image mirage trailing the European emerald dragon
        if (dragonEchoRef.current) {
          const shimmer = 0.34 + 0.22 * Math.sin(totalTime * 15);
          const echoX = dBaseX - 9 + Math.sin(totalTime * 11) * 6.5;
          const echoY = dBaseY - 7 + Math.cos(totalTime * 9) * 5;
          dragonEchoRef.current.style.opacity = clamp01(dragonIn * (shimmer + dragonLunge * 0.28)).toFixed(3);
          dragonEchoRef.current.style.transform = `translate3d(${echoX.toFixed(1)}px, ${echoY.toFixed(1)}px, 0) rotate(${(dRot - 1.5).toFixed(2)}deg) scale(${(dScale * 1.05).toFixed(3)})`;
        }

        // Compute EXACT live canvas-space coordinates of the dragon's open jaws on this frame!
        const wrapLeft = dragonWrapRef.current ? dragonWrapRef.current.offsetLeft : -24;
        const wrapTop = dragonWrapRef.current ? dragonWrapRef.current.offsetTop : ch * 0.07;
        const localMouthDx = (DRAGON_MOUTH_NORM_X - 0.5) * DRAGON_W;
        const localMouthDy = (DRAGON_MOUTH_NORM_Y - 0.5) * DRAGON_H;
        const rad = (dRot * Math.PI) / 180;
        const cosD = Math.cos(rad);
        const sinD = Math.sin(rad);
        const mouthX = wrapLeft + DRAGON_W * 0.5 + dBaseX + (localMouthDx * cosD - localMouthDy * sinD) * dScale;
        const mouthY = wrapTop + DRAGON_H * 0.5 + dBaseY + (localMouthDx * sinD + localMouthDy * cosD) * dScale;

        // Live 60fps Volumetric Particle Dragon-Fire Flamethrower aimed directly from (mouthX, mouthY) -> (impactX, impactY)!
        // Ramp smoothly from snarling jaw embers (early barrage) -> roaring full-throttle dragon-breath torrent (p >= 0.20 / hit >= 2)
        const streamRamp = smoothstep(0.12, 0.34, p);
        const activeFirePower = Math.max(streamRamp, clamp01(breathIntensity));
        const dirX = impactX - mouthX;
        const dirY = impactY - mouthY;
        const distToEnemy = Math.max(80, Math.hypot(dirX, dirY));
        const ux = dirX / distToEnemy;
        const uy = dirY / distToEnemy;
        const perpX = -uy;
        const perpY = ux;

        // Emit roaring animated spectral emerald flame particles directly out of the dragon's open jaws!
        const emitRate = 28 + activeFirePower * 88;
        breathEmitAccum += dt * emitRate;
        while (breathEmitAccum >= 1) {
          breathEmitAccum -= 1;
          const isFullTorrent = activeFirePower > 0.35;
          const isCore = Math.random() < (isFullTorrent ? 0.44 : 0.5);
          // Flight speed scaled so flames reach past the enemy organically and billow outward without any hard end
          const travelTime = isFullTorrent ? rand(0.32, 0.52) : rand(0.22, 0.38);
          const speed = (distToEnemy * (isFullTorrent ? rand(1.18, 1.55) : rand(0.45, 0.8))) / travelTime;
          const spread = (isCore ? 0.14 : 0.28) * (isFullTorrent ? 1 : 0.7);
          const lat = rand(-spread, spread) * speed;

          spawnFire(
            mouthX + rand(-5, 5),
            mouthY + rand(-5, 5),
            ux * speed + perpX * lat,
            uy * speed + perpY * lat,
            isCore ? rand(20, 34) : rand(26, 42),
            isFullTorrent ? (isCore ? rand(58, 92) : rand(84, 134)) : rand(42, 68),
            travelTime,
            isCore,
            isCore ? rand(0.84, 0.98) : rand(0.78, 0.96),
            isFullTorrent ? rand(0.65, 1.25) : 2.1,
          );

          // Fast incandescent sparks racing ahead inside the dragon's fire breath
          if (isFullTorrent && Math.random() < 0.48) {
            const sparkSpd = speed * rand(1.05, 1.38);
            const sparkLat = rand(-0.34, 0.34) * sparkSpd;
            spawnEmber(
              mouthX + rand(-4, 4),
              mouthY + rand(-4, 4),
              ux * sparkSpd + perpX * sparkLat,
              uy * sparkSpd + perpY * sparkLat,
              rand(2.2, 4.8),
              rand(0.24, 0.48),
            );
          }
        }

        // Triple Spectral Emerald Claw Slash raking across the enemy (hits 1-3)
        if (clawRef.current) {
          const cAlpha = clamp01(clawFlash);
          const cScale = 0.72 + (1 - clamp01(clawFlash * 0.7)) * 0.48;
          clawRef.current.style.opacity = cAlpha.toFixed(3);
          clawRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${clawAngle}deg) scale(${(cScale * clawFlip).toFixed(3)}, ${cScale.toFixed(3)})`;
        }

        // Explosive Emerald Spirit-Fire Starburst engulfing the enemy on dragon breath impacts
        if (burstRef.current) {
          const bAlpha = clamp01(burstPulse * 0.92);
          const bScale = 0.62 + burstPulse * 0.5;
          burstRef.current.style.opacity = bAlpha.toFixed(3);
          burstRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${(totalTime * 28).toFixed(1)}deg) scale(${bScale.toFixed(3)})`;
        }

        // Enemy staggering & recoiling under the spectral emerald dragon's claws and animated spirit fire
        if (enemyRef.current) {
          const pushX = enemyRecoil * 14 + Math.sin(totalTime * 46) * enemyRecoil * 5;
          const pushY = -enemyRecoil * 6;
          const sqX = 1 - enemyRecoil * 0.08;
          const sqY = 1 + enemyRecoil * 0.06;
          enemyRef.current.style.transform = `translate3d(${pushX.toFixed(1)}px, ${pushY.toFixed(1)}px, 0) scale(${sqX.toFixed(3)}, ${sqY.toFixed(3)})`;
        }

        if (emeraldBurnRef.current) {
          const burnAlpha = clamp01(dragonIn * 0.22 + activeFirePower * 0.42 + enemyRecoil * 0.34);
          emeraldBurnRef.current.style.opacity = burnAlpha.toFixed(3);
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + dragonIn * 0.032 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      // CLEAR & DRAW ADDITIVE ANIMATED DRAGON FIRE, SPECTRAL FEATHERS & SPIRIT EMBERS
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      const atlasReady = atlasImg.complete && atlasImg.naturalWidth > 0;
      for (let i = 0; i < FIRE_POOL_SIZE; i++) {
        const p = firePool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        const t = p.life / p.maxLife;
        const dragMul = Math.exp(-p.drag * dt);
        p.vx *= dragMul;
        p.vy *= dragMul;
        // Organic flickering flame curl turbulence
        const turb = Math.sin(totalTime * p.turbFreq + p.turbPhase) * p.turbAmp * t;
        p.x += p.vx * dt;
        p.y += (p.vy + turb - 26 * t) * dt;
        p.rot += p.vRot * dt;

        // Smooth fade-in right inside the jaws & natural organic flame-tip fadeout (zero hard cut!)
        const alpha =
          t < 0.14
            ? (t / 0.14) * p.alphaPeak
            : Math.pow(1 - (t - 0.14) / 0.86, 1.35) * p.alphaPeak;
        const sz = p.sizeStart + (p.sizeEnd - p.sizeStart) * easeOutCubic(t);
        const half = sz * 0.5;
        const cosR = Math.cos(p.rot);
        const sinR = Math.sin(p.rot);

        ctx.globalAlpha = clamp01(alpha);
        if (p.isCore && flameCoreSprite) {
          // Elongate glowing core puff slightly along its velocity direction for sizzling jet energy
          const stretch = 1.28;
          ctx.setTransform(cosR * stretch, sinR * stretch, -sinR * 0.85, cosR * 0.85, p.x, p.y);
          ctx.drawImage(flameCoreSprite, -half, -half, sz, sz);
        } else if (atlasReady) {
          ctx.setTransform(cosR, sinR, -sinR, cosR, p.x, p.y);
          ctx.drawImage(atlasImg, p.cellX, p.cellY, VFX_CELL, VFX_CELL, -half, -half, sz, sz);
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Fluttering glowing spectral emerald wing feathers (zero path allocations via cached sprite)
      if (featherSprite) {
        for (let i = 0; i < FEATHER_POOL_SIZE; i++) {
          const f = feathers[i];
          if (!f.active) continue;
          f.life += dt;
          if (f.life >= f.maxLife) {
            f.active = false;
            continue;
          }
          const t = f.life / f.maxLife;
          f.x += (f.vx + Math.sin(totalTime * 6 + f.swayPhase) * 28) * dt;
          f.y += f.vy * dt;
          f.vx *= Math.exp(-1.6 * dt);
          f.rot += f.vRot * dt;

          const alpha = t < 0.15 ? t / 0.15 : Math.pow(1 - (t - 0.15) / 0.85, 1.15);
          const half = f.size * 0.5;
          const cosR = Math.cos(f.rot);
          const sinR = Math.sin(f.rot);

          ctx.globalAlpha = clamp01(alpha * 0.92);
          ctx.setTransform(cosR, sinR, -sinR, cosR, f.x, f.y);
          ctx.drawImage(featherSprite, -half, -half, f.size, f.size);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      // Luminous emerald spirit embers & fire sparks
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
        e.vx *= Math.exp(-2.2 * dt);

        ctx.globalAlpha = (1 - t) * 0.95;
        ctx.fillStyle = t < 0.35 ? '#ecfdf5' : '#34d399';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * (1 - t * 0.45), 0, Math.PI * 2);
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
      {/* 1. BESPOKE GOTHIC EMERALD-MOONLIT CITADEL RUINS BACKGROUND */}
      <img
        src={edacornBgJpg}
        alt="Ruinas góticas bajo la luna esmeralda de Edacorn"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          transform:
            phase === 'smashcut'
              ? 'scale(1.18) translate3d(0, -10px, 0)'
              : inBarrage
                ? 'scale(1.1) translate3d(-6px, -6px, 0)'
                : phase === 'truename'
                  ? 'scale(1.06) translate3d(0, -4px, 0)'
                  : 'scale(1.02)',
        }}
      />

      {/* Atmospheric emerald spectral moonlight wash */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background: inBarrage
            ? 'radial-gradient(circle at 64% 46%, rgba(16,185,129,0.34) 0%, rgba(5,150,105,0.22) 48%, rgba(2,12,10,0.74) 100%)'
            : phase === 'smashcut'
              ? 'radial-gradient(circle at 48% 42%, rgba(52,211,153,0.34) 0%, rgba(4,120,87,0.32) 52%, rgba(2,12,10,0.82) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(16,185,129,0.18) 0%, rgba(4,24,20,0.34) 58%, rgba(2,10,8,0.74) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): EDACORN COILS HIS STANCE -> UNLEASHES MASSIVE SPECTRAL EMERALD WINGS */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[42px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#a7f3d0',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              DESPERTAR ALADO · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-32 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #10b981, #d1fae5, #10b981, transparent)',
              }}
            />
          </div>

          {/* Radial emerald wing-awakening flash behind Edacorn */}
          <div
            aria-hidden="true"
            className="absolute bottom-[95px] w-[340px] h-[340px] rounded-full pointer-events-none z-[8] mix-blend-screen edacorn-wings-unfurl"
            style={{
              background:
                'radial-gradient(circle, rgba(167,243,208,0.68) 0%, rgba(16,185,129,0.38) 42%, transparent 72%)',
            }}
          />

          <div className="relative w-[370px] h-[385px] flex items-end justify-center">
            <img
              src={edacornPoseStandPng}
              alt="Edacorn adoptando postura de invocación"
              referrerPolicy="no-referrer"
              className="absolute bottom-[6px] z-10 w-[265px] h-[290px] object-contain edacorn-stand-to-wings"
            />
            <img
              src={edacornPoseWingsPng}
              alt="Edacorn desplegando sus inmensas alas espectrales esmeralda"
              referrerPolicy="no-referrer"
              className="absolute bottom-[10px] z-20 w-[370px] h-[375px] object-contain edacorn-wings-unfurl"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): WINGED EDACORN SUMMONS THE COLOSSAL EUROPEAN SPECTRAL EMERALD DRAGON BEHIND HIM */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          {/* Colossal European Spectral Emerald Dragon materializing in ghostly double-image behind Edacorn */}
          <div className="absolute inset-x-0 top-[3%] z-[12] flex items-center justify-center pointer-events-none edacorn-dragon-manifest">
            <img
              src={edacornDragonPng}
              alt="Dragón europeo espectral esmeralda invocado por Edacorn"
              referrerPolicy="no-referrer"
              className="w-[370px] h-[347px] object-fill opacity-90"
            />
            <img
              src={edacornDragonPng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute w-[390px] h-[366px] object-fill opacity-44 mix-blend-screen translate-x-2 -translate-y-1.5"
            />
          </div>

          {/* Winged Edacorn hovering aloft in the foreground */}
          <div className="relative bottom-[122px] z-20 flex items-end justify-center edacorn-wings-hover">
            <img
              src={edacornPoseWingsPng}
              alt="Edacorn con sus alas espectrales esmeralda desplegadas"
              referrerPolicy="no-referrer"
              className="w-[335px] h-[335px] object-contain"
            />
          </div>

          {/* Unboxed Spectral-Emerald FGO True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(2,18,14,0.84) 18%, rgba(4,24,18,0.94) 50%, rgba(2,18,14,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #10b981 26%, #d1fae5 50%, #10b981 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#a7f3d0' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-emerald-300">DRAGÓN ESPECTRAL</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #ecfdf5 8%, #6ee7b7 46%, #059669 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #065f46 20%, #a7f3d0 50%, #065f46 80%, transparent 100%)',
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#d1fae5' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): BLAZING EMERALD VISOR ANIME CLOSE-UP */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-74 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(5,150,105,0.84) 28%, rgba(110,231,183,0.75) 62%, transparent 100%)',
            }}
          />
          <img
            src={edacornPoseCloseupPng}
            alt="Primer plano de Edacorn con ojos esmeralda ardientes invocando al dragón"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[410px] h-[430px] object-contain edacorn-closeup-glare"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): WINGED EDACORN UNLEASHES THE EUROPEAN SPECTRAL EMERALD DRAGON + LIVE PARTICLE FIRE */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* WINGED EDACORN FLUID 2-POSE AERIAL SUMMONER RIG ON LEFT */}
          <div className="absolute left-[-28px] bottom-[34px] z-[24] w-[245px] h-[295px] pointer-events-none">
            <img
              ref={poseWingsRef}
              src={edacornPoseWingsPng}
              alt="Edacorn con alas espectrales esmeralda"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseCommandRef}
              src={edacornPoseCommandPng}
              alt="Edacorn ordenando el ataque del dragón espectral esmeralda"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* COLOSSAL EUROPEAN SPECTRAL EMERALD DRAGON LUNGING FIERCELY (EXACT ASPECT RATIO SO JAW-LOCKED PARTICLE FIRE IS PIXEL-EXACT) */}
          <div
            ref={dragonWrapRef}
            className="absolute left-[-24px] top-[7%] z-[21] pointer-events-none"
            style={{ width: `${DRAGON_W}px`, height: `${DRAGON_H}px` }}
          >
            <img
              ref={dragonEchoRef}
              src={edacornDragonPng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill mix-blend-screen will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={dragonMainRef}
              src={edacornDragonPng}
              alt="Dragón europeo espectral esmeralda atacando al enemigo"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY RECOILING UNDER SPECTRAL CLAWS & LIVE ANIMATED EMERALD DRAGON FIRE */}
          {targetEnemySpriteUrl && (
            <div className="absolute right-[4px] top-[36%] z-[22] w-[198px] h-[220px] flex items-center justify-center pointer-events-none">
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
                {/* Spectral emerald spirit-fire burn glow enveloping the enemy */}
                <div
                  ref={emeraldBurnRef}
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full mix-blend-screen"
                  style={{
                    opacity: 0,
                    background:
                      'radial-gradient(circle at 50% 48%, rgba(167,243,208,0.92) 0%, rgba(16,185,129,0.72) 45%, transparent 74%)',
                  }}
                />
              </div>

              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`edacorn-hit-pop-${hitCount}`}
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
                      color: hitCount >= 6 ? '#ecfdf5' : '#a7f3d0',
                      textShadow:
                        hitCount >= 6
                          ? '0 2px 0 #064e3b, 0 0 18px rgba(52,211,153,0.98)'
                          : '0 2px 0 #022c22, 0 0 12px rgba(16,185,129,0.94)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TRIPLE SPECTRAL EMERALD DRAGON CLAW SLASH OVER ENEMY (HITS 1-3) */}
          <img
            ref={clawRef}
            src={edacornClawPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute left-[75%] top-[55%] z-[27] w-[225px] h-[225px] object-contain pointer-events-none mix-blend-screen will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          />

          {/* EXPLOSIVE SPECTRAL EMERALD DRAGON SPIRIT-FIRE IMPACT STARBURST (HITS 3-6) */}
          <img
            ref={burstRef}
            src={edacornBurstPng}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute left-[75%] top-[56%] z-[28] w-[285px] h-[285px] object-contain pointer-events-none mix-blend-screen will-change-transform"
            style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
          />

          {/* Top-Left Minimalist Callout (zero pills/boxes) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#a7f3d0',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              ALAS ESMERALDA · DRAGÓN ESPECTRAL
            </div>
            <div
              className="mt-1 w-[132px] h-[2px] -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, #a7f3d0 0%, #10b981 58%, transparent 100%)',
              }}
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`edacorn-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#ecfdf5',
                    textShadow: '0 2px 0 #064e3b, 0 0 14px rgba(52,211,153,0.95)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#6ee7b7',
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
                    'linear-gradient(90deg, transparent 0%, #10b981 34%, #a7f3d0 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO TOTAL
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#ecfdf5',
                  textShadow: '0 2px 0 #064e3b, 0 0 14px rgba(16,185,129,0.92)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#6ee7b7' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS VOLUMETRIC DRAGON FIRE, SPECTRAL FEATHERS & SPIRIT EMBERS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
