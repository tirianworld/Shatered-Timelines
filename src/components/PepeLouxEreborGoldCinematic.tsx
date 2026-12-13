import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import pepeEreborMinesBgJpg from '../assets/images/pepe_erebor_mines_bg_1795866535285.jpg';
import pepePoseStandPng from '../assets/images/pepe_ult_pose_stand.webp';
import pepePoseSignalPng from '../assets/images/pepe_ult_pose_signal.webp';
import pepePoseCloseupPng from '../assets/images/pepe_ult_pose_closeup.webp';
import pepePoseOrderPng from '../assets/images/pepe_ult_pose_order.webp';
import pepeCruciblePng from '../assets/images/pepe_ult_crucible.webp';
import pepeGoldCascadePng from '../assets/images/pepe_ult_gold_cascade.webp';
import pepeGoldSplashPng from '../assets/images/pepe_ult_gold_splash.webp';
import pepeGoldDropsAtlasPng from '../assets/images/pepe_ult_gold_drops_atlas.webp';

interface PepeLouxEreborGoldCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface MoltenDropParticle {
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

interface ForgeCinder {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

const DROP_POOL_SIZE = 38;
const CINDER_POOL_SIZE = 36;
const DROP_CELL = 128; // 384x384 3x3 atlas -> 128px per cell

const PRELOAD_URLS = [
  pepeEreborMinesBgJpg,
  pepePoseStandPng,
  pepePoseSignalPng,
  pepePoseCloseupPng,
  pepePoseOrderPng,
  pepeCruciblePng,
  pepeGoldCascadePng,
  pepeGoldSplashPng,
  pepeGoldDropsAtlasPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/**
 * Fluid 4-Pose Erebor Dwarven Mines + Foundry Command + Molten Gold Deluge Ultimate for Pepe Loux.
 *
 * Zero-lag 60fps architecture:
 *  - cutin:    Monumental Erebor-style dwarven mine foundry; smooth GPU cross-fade Pose 1 (stand) -> Pose 2 (fist-up signal).
 *  - truename: Giant suspended runed dwarven crucible enters overhead brimming with liquid gold + unboxed FGO Calligraphy.
 *  - smashcut: Extreme anime waist-up close-up roaring the foundry release command.
 *  - barrage/climax: Pepe Loux smoothly cross-fades Pose 2 (signal) -> Pose 4 (commanding point) on the left forge floor
 *              while the colossal suspended crucible tilts sharply above the enemy, unleashing a heavy vertical torrent
 *              of incandescent molten gold and exploding liquid gold splash waves + 60fps spraying molten droplets,
 *              followed by a pure-white impact flash showing total damage -> smooth fade straight back into combat.
 */
export const PepeLouxEreborGoldCinematic: React.FC<PepeLouxEreborGoldCinematicProps> = ({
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
  const poseSignalRef = useRef<HTMLImageElement | null>(null);
  const poseOrderRef = useRef<HTMLImageElement | null>(null);
  const crucibleRef = useRef<HTMLImageElement | null>(null);
  const cascadeRef = useRef<HTMLImageElement | null>(null);
  const cascadeFlow2Ref = useRef<HTMLImageElement | null>(null);
  const splashRef = useRef<HTMLImageElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const goldCoatRef = useRef<HTMLDivElement | null>(null);

  const dropsAtlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastHitProcessed: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  // Pre-decode all sprites once on mount so rapid molten deluge animation never drops frames
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === pepeGoldDropsAtlasPng) dropsAtlasRef.current = img;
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

  // Unified 60FPS Zero-GC Engine: Molten Gold Splashes, Forge Embers, Crucible Tilt & Torrent Choreographer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let dropsImg = dropsAtlasRef.current;
    if (!dropsImg) {
      dropsImg = new Image();
      dropsImg.decoding = 'async';
      dropsImg.src = pepeGoldDropsAtlasPng;
      dropsAtlasRef.current = dropsImg;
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

    const drops: MoltenDropParticle[] = Array.from({ length: DROP_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 48,
      grow: 0.4,
      life: 0,
      maxLife: 0.55,
      cellX: 0,
      cellY: 0,
      rot: 0,
      vRot: 0,
      alphaPeak: 0.95,
      gravity: 420,
    }));
    let dropCursor = 0;

    const cinders: ForgeCinder[] = Array.from({ length: CINDER_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3.5,
      life: 0,
      maxLife: 0.7,
    }));
    let cinderCursor = 0;

    const spawnDrop = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      gravity: number,
    ) => {
      const d = drops[dropCursor];
      dropCursor = (dropCursor + 1) % DROP_POOL_SIZE;
      const cellIdx = Math.floor(Math.random() * 9);
      d.active = true;
      d.x = x;
      d.y = y;
      d.vx = vx;
      d.vy = vy;
      d.size = size;
      d.grow = rand(0.25, 0.65);
      d.life = 0;
      d.maxLife = maxLife;
      d.cellX = (cellIdx % 3) * DROP_CELL;
      d.cellY = Math.floor(cellIdx / 3) * DROP_CELL;
      d.rot = rand(-Math.PI, Math.PI);
      d.vRot = rand(-3.4, 3.4);
      d.alphaPeak = rand(0.84, 0.98);
      d.gravity = gravity;
    };

    const spawnCinder = (x: number, y: number, vx: number, vy: number, size: number, maxLife: number) => {
      const c = cinders[cinderCursor];
      cinderCursor = (cinderCursor + 1) % CINDER_POOL_SIZE;
      c.active = true;
      c.x = x;
      c.y = y;
      c.vx = vx;
      c.vy = vy;
      c.size = size;
      c.life = 0;
      c.maxLife = maxLife;
    };

    let splashEmitAccum = 0;
    let cinderEmitAccum = 0;
    let splashPulse = 0;
    let enemyWeight = 0;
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

      // Target pour focal point directly on the shared crucible-spout & enemy vertical axis
      const pourX = cw * 0.67;
      const impactY = Math.max(ch * 0.56, ch - 150);

      // Process each molten deluge surge hit (1..5)
      while (st.pendingHits.length > 0) {
        const h = st.pendingHits.shift()!;
        const isFinal = h >= 5;
        splashPulse = isFinal ? 1.65 : 1.05;
        enemyWeight = isFinal ? 1.55 : 1.0;
        camImpulseX = (h % 2 === 0 ? 1 : -1) * (isFinal ? 8 : 4.5);
        camImpulseY = isFinal ? 11 : 6.5;
        camZoomPulse = isFinal ? 0.068 : 0.028;

        const burstCount = isFinal ? 11 : 6;
        for (let i = 0; i < burstCount; i++) {
          const ang = rand(-Math.PI * 0.92, -Math.PI * 0.08);
          const spd = rand(140, isFinal ? 460 : 340);
          spawnDrop(
            pourX + rand(-28, 28),
            impactY + rand(-34, 14),
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - rand(40, 140),
            rand(38, isFinal ? 84 : 66),
            rand(0.32, 0.56),
            580,
          );
        }
        for (let i = 0; i < (isFinal ? 14 : 7); i++) {
          spawnCinder(
            pourX + rand(-40, 40),
            impactY + rand(-50, 20),
            rand(-220, 220),
            rand(-320, -90),
            rand(2.4, 5.4),
            rand(0.35, 0.72),
          );
        }
      }

      // Smooth exponential damping
      const dampFast = Math.exp(-11.5 * dt);
      const dampMed = Math.exp(-8.2 * dt);
      splashPulse *= dampMed;
      enemyWeight *= dampFast;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;

      // Ambient dwarven furnace cinders across ALL phases
      cinderEmitAccum += dt * (inBarrage ? 30 : 14);
      while (cinderEmitAccum >= 1) {
        cinderEmitAccum -= 1;
        spawnCinder(
          inBarrage ? pourX + rand(-70, 70) : rand(20, cw - 20),
          inBarrage ? impactY + rand(-90, 30) : ch + rand(0, 15),
          rand(-45, 45),
          rand(-210, -85),
          rand(2, 4.4),
          rand(0.55, 1.15),
        );
      }

      // Continuous roaring molten gold spray during the pour
      if (inBarrage && phaseElapsed > 0.06) {
        splashEmitAccum += dt * 26;
        while (splashEmitAccum >= 1) {
          splashEmitAccum -= 1;
          const isStreamDrop = Math.random() < 0.36;
          if (isStreamDrop) {
            // Heavy molten gold globules plunging straight out of the crucible spout down the waterfall column
            spawnDrop(
              pourX + rand(-24, 24),
              162 + rand(0, Math.max(80, impactY - 220)),
              rand(-26, 26),
              rand(340, 580),
              rand(26, 50),
              rand(0.28, 0.44),
              480,
            );
          } else {
            // Sizzling liquid gold splashes erupting off the enemy
            const ang = rand(-Math.PI * 0.94, -Math.PI * 0.06);
            const spd = rand(110, 290);
            spawnDrop(
              pourX + rand(-34, 34),
              impactY + rand(-42, 16),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 40,
              rand(32, 60),
              rand(0.3, 0.52),
              560,
            );
          }
        }
      }

      // 60FPS Fluid Choreographer for Barrage/Climax
      if (inBarrage) {
        const p = clamp01(phaseElapsed / 1.15);
        // Smooth cross-fade Pepe Loux from fist-up signal -> commanding point order
        const toOrder = smoothstep(0.06, 0.24, p);
        if (poseSignalRef.current) {
          poseSignalRef.current.style.opacity = (1 - toOrder).toFixed(3);
          poseSignalRef.current.style.transform = `translate3d(${(-toOrder * 8).toFixed(1)}px, 0, 0) scale(${(1 - toOrder * 0.04).toFixed(3)})`;
        }
        if (poseOrderRef.current) {
          poseOrderRef.current.style.opacity = toOrder.toFixed(3);
          poseOrderRef.current.style.transform = `translate3d(${((1 - toOrder) * -12 + splashPulse * 3).toFixed(1)}px, 0, 0) scale(${(0.96 + toOrder * 0.06).toFixed(3)})`;
        }

        // Giant Erebor crucible pivots right on its pouring spout lip so the bucket tips while the gold stream stays 100% locked to the waterfall
        const tipEase = easeOutCubic(clamp01(p / 0.24));
        const sway = Math.sin(totalTime * 7.2) * 1.15;
        if (crucibleRef.current) {
          const rotDeg = 5.5 - tipEase * 7.5 + sway;
          crucibleRef.current.style.transform = `translate3d(0, ${(-6 + tipEase * 6).toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;
        }

        // Heavy vertical molten gold waterfall plunges seamlessly straight out of the crucible spout without squashing its neck
        const pourDrop = easeOutCubic(clamp01(p / 0.16));
        const streamWidth = 0.94 + 0.08 * Math.sin(totalTime * 19) + splashPulse * 0.1;
        const clipBottomPct = Math.max(0, (1 - pourDrop) * 76);
        if (cascadeRef.current) {
          cascadeRef.current.style.opacity = '1';
          cascadeRef.current.style.clipPath = `inset(0 0 ${clipBottomPct.toFixed(1)}% 0)`;
          cascadeRef.current.style.transform = `translate3d(-50%, 0, 0) scaleX(${streamWidth.toFixed(3)})`;
        }
        // Secondary faster-flowing glowing liquid gold highlight rushing downward inside the masked waterfall channel
        if (cascadeFlow2Ref.current) {
          const flowCycle = (totalTime * 3.1) % 1;
          const flowAlpha = pourDrop * (0.42 + 0.34 * Math.sin(flowCycle * Math.PI));
          cascadeFlow2Ref.current.style.opacity = clamp01(flowAlpha).toFixed(3);
          cascadeFlow2Ref.current.style.transform = `translate3d(-50%, ${(-56 + flowCycle * 112).toFixed(1)}px, 0) scaleX(${(streamWidth * 0.88).toFixed(3)})`;
        }

        // Massive molten gold splash crown erupts at the enemy as the torrent strikes
        const splashIn = easeOutCubic(clamp01((p - 0.08) / 0.18));
        if (splashRef.current) {
          const sx = 0.68 + splashIn * 0.42 + splashPulse * 0.24;
          const sy = 0.58 + splashIn * 0.46 + splashPulse * 0.3;
          splashRef.current.style.opacity = clamp01(splashIn * 0.98).toFixed(3);
          splashRef.current.style.transform = `translate3d(-50%, ${(14 - splashIn * 14 - splashPulse * 8).toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        }

        // Enemy crushed downward under the sheer weight & scorching heat of the molten gold
        if (enemyRef.current) {
          const crushY = splashIn * 14 + enemyWeight * 16;
          const squashX = 1 + enemyWeight * 0.09;
          const squashY = 1 - enemyWeight * 0.11;
          const shakeX = Math.sin(totalTime * 42) * enemyWeight * 4.5;
          enemyRef.current.style.transform = `translate3d(${shakeX.toFixed(1)}px, ${crushY.toFixed(1)}px, 0) scale(${squashX.toFixed(3)}, ${squashY.toFixed(3)})`;
        }

        // Scorching golden immersion glow coating the enemy as the deluge builds
        if (goldCoatRef.current) {
          const coatAlpha = clamp01(splashIn * 0.45 + p * 0.38 + splashPulse * 0.22);
          goldCoatRef.current.style.opacity = coatAlpha.toFixed(3);
        }

        if (stageCameraRef.current) {
          const baseZoom = 1.02 + splashIn * 0.035 + camZoomPulse;
          stageCameraRef.current.style.transform = `translate3d(${camImpulseX.toFixed(1)}px, ${camImpulseY.toFixed(1)}px, 0) scale(${baseZoom.toFixed(4)})`;
        }
      } else if (stageCameraRef.current) {
        stageCameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      // CLEAR & DRAW ADDITIVE MOLTEN GOLD DROPLETS + FORGE CINDERS
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      const dropsReady = dropsImg.complete && dropsImg.naturalWidth > 0;
      if (dropsReady) {
        for (let i = 0; i < DROP_POOL_SIZE; i++) {
          const d = drops[i];
          if (!d.active) continue;
          d.life += dt;
          if (d.life >= d.maxLife) {
            d.active = false;
            continue;
          }
          const t = d.life / d.maxLife;
          d.vy += d.gravity * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.rot += d.vRot * dt;

          const alpha =
            t < 0.14 ? (t / 0.14) * d.alphaPeak : Math.pow(1 - (t - 0.14) / 0.86, 1.25) * d.alphaPeak;
          const sz = d.size * (0.7 + t * d.grow);
          const half = sz * 0.5;
          const cosR = Math.cos(d.rot);
          const sinR = Math.sin(d.rot);

          ctx.globalAlpha = clamp01(alpha);
          ctx.setTransform(cosR, sinR, -sinR, cosR, d.x, d.y);
          ctx.drawImage(dropsImg, d.cellX, d.cellY, DROP_CELL, DROP_CELL, -half, -half, sz, sz);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      for (let i = 0; i < CINDER_POOL_SIZE; i++) {
        const c = cinders[i];
        if (!c.active) continue;
        c.life += dt;
        if (c.life >= c.maxLife) {
          c.active = false;
          continue;
        }
        const t = c.life / c.maxLife;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= Math.exp(-2.8 * dt);

        ctx.globalAlpha = (1 - t) * 0.92;
        ctx.fillStyle = t < 0.4 ? '#fef08a' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size * (1 - t * 0.45), 0, Math.PI * 2);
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
      {/* 1. BESPOKE EREBOR-INSPIRED DWARVEN MINES & GRAND GOLD FOUNDRY BACKGROUND */}
      <img
        src={pepeEreborMinesBgJpg}
        alt="Minas enanas y gran fundición de oro de Pepe Loux"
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

      {/* Warm golden furnace glow intensifying across the dwarven hall */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            inBarrage
              ? 'radial-gradient(circle at 68% 46%, rgba(251,191,36,0.42) 0%, rgba(217,119,6,0.28) 46%, rgba(12,8,5,0.74) 100%)'
              : phase === 'smashcut'
                ? 'radial-gradient(circle at 48% 42%, rgba(250,204,21,0.34) 0%, rgba(180,83,9,0.34) 52%, rgba(12,8,5,0.82) 100%)'
                : 'radial-gradient(circle at 50% 42%, rgba(245,158,11,0.16) 0%, rgba(16,12,10,0.32) 60%, rgba(8,6,5,0.72) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): PEPE LOUX PLANTS HIS STANCE -> RAISES FIST TO SIGNAL THE FOUNDRY */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[48px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fde68a',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              GRAN FUNDICIÓN ENANA · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-32 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #f59e0b, #fef08a, #f59e0b, transparent)',
              }}
            />
          </div>

          <div className="relative w-[330px] h-[365px] flex items-end justify-center">
            <img
              src={pepePoseStandPng}
              alt="Pepe Loux en las minas enanas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[265px] h-[330px] object-contain pepe-stand-to-signal"
            />
            <img
              src={pepePoseSignalPng}
              alt="Pepe Loux alzando el puño para dar la señal a la fundición"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[300px] h-[345px] object-contain pepe-signal-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): SUSPENDED DWARVEN CRUCIBLE DESCENDS OVERHEAD BRIMMING WITH MOLTEN GOLD */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          {/* Colossal runed dwarven crucible lowering overhead with an unbroken molten gold cascade running continuously into the foundry depths */}
          <div className="absolute left-[72%] inset-y-0 w-0 z-[14] pointer-events-none pepe-crucible-lower">
            <img
              src={pepeGoldCascadePng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute left-0 top-[116px] bottom-[-24px] w-[144px] max-w-none -translate-x-1/2 object-fill opacity-90"
            />
            <img
              src={pepeCruciblePng}
              alt="Crisol enano vertiendo oro fundido"
              referrerPolicy="no-referrer"
              className="absolute -top-[30px] -left-[28px] w-[202px] h-[284px] max-w-none object-fill"
            />
          </div>

          {/* Pepe Loux holding his commanding signal below */}
          <div className="relative bottom-[124px] z-20 flex items-end justify-center pepe-signal-hold">
            <img
              src={pepePoseSignalPng}
              alt="Pepe Loux ordenando preparar el oro fundido"
              referrerPolicy="no-referrer"
              className="w-[290px] h-[330px] object-contain"
            />
          </div>

          {/* Unboxed Molten-Gold FGO True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(18,10,4,0.82) 18%, rgba(24,13,4,0.92) 50%, rgba(18,10,4,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #d97706 26%, #fef08a 50%, #d97706 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fde68a' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-300">ORO FUNDIDO</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fffbeb 8%, #fde047 46%, #d97706 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #92400e 20%, #fef08a 50%, #92400e 80%, transparent 100%)',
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

      {/* 4. BEAT 3 (SMASHCUT): THUNDEROUS ANIME CLOSE-UP SHOUTING THE RELEASE ORDER */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-72 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(180,83,9,0.84) 28%, rgba(250,204,21,0.72) 62%, transparent 100%)',
            }}
          />
          <img
            src={pepePoseCloseupPng}
            alt="Primer plano de Pepe Loux gritando la orden de soltar el oro fundido"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[405px] h-[430px] object-contain pepe-closeup-roar"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): PEPE GIVES THE ORDER -> MOLTEN GOLD POURS OVER THE ENEMY */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* PEPE LOUX FLUID 2-POSE COMMANDER RIG ON LEFT FORGE FLOOR */}
          <div className="absolute left-[-16px] bottom-[30px] z-20 w-[228px] h-[290px] pointer-events-none">
            <img
              ref={poseSignalRef}
              src={pepePoseSignalPng}
              alt="Pepe Loux dando la señal"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseOrderRef}
              src={pepePoseOrderPng}
              alt="Pepe Loux señalando al enemigo para derramar el oro fundido"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* UNIFIED POUR ASSEMBLY ANCHORED ON ONE EXACT VERTICAL POUR AXIS (CRUCIBLE SPOUT -> WATERFALL -> ENEMY -> SPLASH) */}
          <div className="absolute left-[67%] inset-y-0 w-0 pointer-events-none">
            {/* TARGET ENEMY BENEATH THE MOLTEN GOLD DELUGE */}
            {targetEnemySpriteUrl && (
              <div className="absolute left-0 bottom-[74px] -translate-x-1/2 z-[22] w-[198px] h-[218px] flex items-center justify-center pointer-events-none">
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
                  {/* Scorching golden glow engulfing the enemy as the molten metal pours over them */}
                  <div
                    ref={goldCoatRef}
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none rounded-full mix-blend-screen"
                    style={{
                      opacity: 0,
                      background:
                        'radial-gradient(circle at 50% 45%, rgba(254,240,138,0.95) 0%, rgba(245,158,11,0.75) 45%, transparent 74%)',
                    }}
                  />
                </div>

                {hitCount > 0 && lastHitDamage > 0 && (
                  <div
                    key={`pepe-hit-pop-${hitCount}`}
                    className="absolute z-40 pointer-events-none fgo-hit-punch"
                    style={{
                      top: `${6 + ((hitCount * 17) % 32)}%`,
                      left: `${6 + ((hitCount * 23) % 36)}%`,
                    }}
                  >
                    <span
                      className="block text-[32px] leading-none font-black italic tabular-nums"
                      style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        color: hitCount >= 5 ? '#fef9c3' : '#fef08a',
                        textShadow:
                          hitCount >= 5
                            ? '0 2px 0 #78350f, 0 0 18px rgba(250,204,21,0.98)'
                            : '0 2px 0 #451a03, 0 0 12px rgba(245,158,11,0.92)',
                      }}
                    >
                      {lastHitDamage.toLocaleString('es-ES')}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ROARING VERTICAL MOLTEN GOLD WATERFALL TORRENT SEAMLESSLY INTEGRATED WITH THE CRUCIBLE SPOUT */}
            <img
              ref={cascadeRef}
              src={pepeGoldCascadePng}
              alt="Cascada de oro fundido derramándose sobre el enemigo"
              referrerPolicy="no-referrer"
              className="absolute left-0 top-[128px] bottom-[56px] z-[24] w-[154px] max-w-none object-fill pointer-events-none origin-top will-change-transform"
              style={{
                opacity: 1,
                transform: 'translate3d(-50%, 0, 0)',
                clipPath: 'inset(0 0 76% 0)',
              }}
            />

            {/* CONTINUOUS RUSHING MOLTEN-GOLD HIGHLIGHT CHANNEL (MASKED SO IT NEVER CLIPS HARD ABOVE OR BELOW) */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-[134px] bottom-[62px] z-[25] w-[154px] -translate-x-1/2 overflow-hidden pointer-events-none"
              style={{
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
              }}
            >
              <img
                ref={cascadeFlow2Ref}
                src={pepeGoldCascadePng}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute left-1/2 -top-[48px] w-[142px] h-[calc(100%+96px)] max-w-none object-fill pointer-events-none mix-blend-screen will-change-transform"
                style={{ opacity: 0, transform: 'translate3d(-50%, 0, 0)' }}
              />
            </div>

            {/* GIANT SUSPENDED DWARVEN CRUCIBLE PIVOTED AT ITS SPOUT LIP SO THE STREAM STAYS LOCKED TO THE WATERFALL */}
            <img
              ref={crucibleRef}
              src={pepeCruciblePng}
              alt="Crisol enano vertiendo oro fundido"
              referrerPolicy="no-referrer"
              className="absolute -top-[34px] -left-[30px] z-[26] w-[216px] h-[304px] max-w-none object-fill pointer-events-none will-change-transform"
              style={{ transformOrigin: '30px 186px' }}
            />

            {/* EXPLODING LIQUID MOLTEN GOLD SPLASH CROWN AT THE ENEMY'S IMPACT ZONE */}
            <img
              ref={splashRef}
              src={pepeGoldSplashPng}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute left-0 bottom-[22px] z-[27] w-[262px] h-[212px] max-w-none object-contain pointer-events-none origin-bottom will-change-transform"
              style={{ opacity: 0, transform: 'translate3d(-50%, 14px, 0)' }}
            />
          </div>

          {/* Top-Left Minimalist Foundry Order Callout (no pills/boxes) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#fde68a',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              ORDEN REAL · ORO FUNDIDO
            </div>
            <div
              className="mt-1 w-[124px] h-[2px] -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, #fef08a 0%, #f59e0b 58%, transparent 100%)',
              }}
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`pepe-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef9c3',
                    textShadow: '0 2px 0 #78350f, 0 0 14px rgba(250,204,21,0.95)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fcd34d',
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
                    'linear-gradient(90deg, transparent 0%, #f59e0b 34%, #fef08a 100%)',
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO TOTAL
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fffbeb',
                  textShadow: '0 2px 0 #78350f, 0 0 14px rgba(245,158,11,0.9)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#fcd34d' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS MOLTEN GOLD DROPLETS + FORGE CINDERS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
