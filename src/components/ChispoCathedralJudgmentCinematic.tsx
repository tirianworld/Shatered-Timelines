import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import chispoCathedralBgJpg from '../assets/images/chispo_cathedral_bg_1795873673358.jpg';
import chispoPoseStandPng from '../assets/images/chispo_ult_pose_stand.webp';
import chispoPoseDrawPng from '../assets/images/chispo_ult_pose_draw.webp';
import chispoPoseStrikeRPng from '../assets/images/chispo_ult_pose_strike_r.webp';
import chispoPoseStrikeLPng from '../assets/images/chispo_ult_pose_strike_l.webp';
import chispoPoseCloseupPng from '../assets/images/chispo_ult_pose_closeup.webp';
import chispoPoseFinisherPng from '../assets/images/chispo_ult_pose_finisher.webp';
import chispoFeathersAtlasPng from '../assets/images/chispo_ult_feathers_atlas.webp';
import chispoImpactPng from '../assets/images/chispo_ult_impact.webp';

interface ChispoCathedralJudgmentCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface SacredFeather {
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

interface HammerJudgmentEffect {
  active: boolean;
  hitIndex: number; // 1..5
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  isFinisher: boolean;
  isLeftSweep: boolean;
}

interface RadiantSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  gold: boolean;
}

const FEATHER_COUNT = 32;
const STRIKE_POOL_SIZE = 6;
const SPARK_POOL_SIZE = 44;
const ATLAS_CELL = 128; // 256x256 2x2 atlas -> 128px per cell

const HIT_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -24, dy: -26 }, // Hit 1: upper-left smash
  { dx: 26, dy: 16 },   // Hit 2: lower-right cleave
  { dx: 22, dy: -24 },  // Hit 3: upper-right smash
  { dx: -22, dy: 18 },  // Hit 4: lower-left sweep
  { dx: 0, dy: -6 },    // Hit 5: celestial execution center slam
];

const PRELOAD_URLS = [
  chispoCathedralBgJpg,
  chispoPoseStandPng,
  chispoPoseDrawPng,
  chispoPoseStrikeRPng,
  chispoPoseStrikeLPng,
  chispoPoseCloseupPng,
  chispoPoseFinisherPng,
  chispoFeathersAtlasPng,
  chispoImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Fluid 6-Pose Dwarven Cathedral + Falling Angel Feathers + 5-Hit Holy Warhammer Judgment for Chispo Deez.
 * Styled directly on Kairon's zero-lag 60fps FGO cinematic architecture.
 */
export const ChispoCathedralJudgmentCinematic: React.FC<
  ChispoCathedralJudgmentCinematicProps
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

  const feathersAtlasRef = useRef<HTMLImageElement | null>(null);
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
      if (url === chispoFeathersAtlasPng) feathersAtlasRef.current = img;
      if (url === chispoImpactPng) impactImgRef.current = img;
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

    const feathersImg = ensureImg(feathersAtlasRef, chispoFeathersAtlasPng);
    const impactImg = ensureImg(impactImgRef, chispoImpactPng);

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

    // Pre-allocate 32 golden angel feathers drifting gently through cathedral shafts of light
    const feathers: SacredFeather[] = Array.from({ length: FEATHER_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 4);
      const depth = rand(0.6, 1.32);
      return {
        x: rand(-20, cw + 40),
        y: rand(-40, ch + 20),
        vx: rand(-55, 35) * depth,
        vy: rand(42, 92) * depth,
        size: rand(18, 34) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-1.9, 1.9),
        flutter: rand(0, Math.PI * 2),
        vFlutter: rand(2.6, 5.2),
        cellX: (cellIdx % 2) * ATLAS_CELL,
        cellY: Math.floor(cellIdx / 2) * ATLAS_CELL,
        alpha: rand(0.7, 0.96),
        depth,
      };
    });

    const strikes: HammerJudgmentEffect[] = Array.from({ length: STRIKE_POOL_SIZE }, () => ({
      active: false,
      hitIndex: 1,
      age: 0,
      maxAge: 0.36,
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
      isFinisher: false,
      isLeftSweep: false,
    }));
    let strikeCursor = 0;

    const sparks: RadiantSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.24,
      gold: true,
    }));
    let sparkCursor = 0;

    const spawnSparks = (x: number, y: number, count: number, speedScale: number, dirBiasX: number) => {
      for (let i = 0; i < count; i++) {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
        const ang = rand(-Math.PI, Math.PI);
        const spd = rand(170, 520) * speedScale;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(ang) * spd + dirBiasX;
        s.vy = Math.sin(ang) * spd - rand(25, 110);
        s.len = rand(12, 28) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.16, 0.34);
        s.gold = Math.random() > 0.22;
      }
    };

    let wStrikeR = 1;
    let wStrikeL = 0;
    let wFinisher = 0;
    let swingKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let activePoseTarget: 'r' | 'l' | 'finisher' = 'r';
    let advanceSteps = 0;

    const triggerHit = (hitNum: number) => {
      const isFinisher = hitNum >= 5;
      const isLeftSweep = hitNum === 2 || hitNum === 4;
      activePoseTarget = isFinisher ? 'finisher' : isLeftSweep ? 'l' : 'r';
      advanceSteps = Math.min(4, hitNum - 1);

      const advanceX = advanceSteps * 7;
      const baseOriginX = cw * 0.38 + advanceX;
      const baseOriginY = isFinisher
        ? ch * 0.44
        : isLeftSweep
          ? ch * 0.56
          : ch * 0.49;

      const offset = HIT_OFFSETS[Math.min(HIT_OFFSETS.length - 1, Math.max(0, hitNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.47;

      const slot = strikes[strikeCursor];
      strikeCursor = (strikeCursor + 1) % STRIKE_POOL_SIZE;
      slot.active = true;
      slot.hitIndex = hitNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.46 : 0.31;
      slot.originX = baseOriginX;
      slot.originY = baseOriginY;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;
      slot.isFinisher = isFinisher;
      slot.isLeftSweep = isLeftSweep;

      swingKick = isFinisher ? 1.48 : 1.05;
      enemyKnock = isFinisher ? 1.6 : 1.05;
      camImpulseX = isFinisher ? -11 : -6;
      camImpulseY = isFinisher ? 8 : hitNum % 2 === 0 ? 4 : -4;
      camZoomPulse = isFinisher ? 0.07 : 0.03;
      windGust = isFinisher ? 2.5 : 1.25;

      spawnSparks(slot.originX, slot.originY, isFinisher ? 10 : 5, isFinisher ? 1.2 : 0.85, 190);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 18 : 9, isFinisher ? 1.4 : 0.95, 40);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      syncSize();

      const st = stateRef.current;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';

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
        const blendRate = 1 - Math.exp(-22 * dt);
        const tR = activePoseTarget === 'r' ? 1 : 0;
        const tL = activePoseTarget === 'l' ? 1 : 0;
        const tF = activePoseTarget === 'finisher' ? 1 : 0;
        wStrikeR += (tR - wStrikeR) * blendRate;
        wStrikeL += (tL - wStrikeL) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 7 + swingKick * 12;
        const tilt = swingKick * 2.4;

        if (poseStrikeRRef.current) {
          poseStrikeRRef.current.style.opacity = wStrikeR.toFixed(3);
          poseStrikeRRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(swingKick * 2).toFixed(1)}px, 0) scale(${(1 + swingKick * 0.03).toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
        }
        if (poseStrikeLRef.current) {
          poseStrikeLRef.current.style.opacity = wStrikeL.toFixed(3);
          poseStrikeLRef.current.style.transform = `translate3d(${(advX + 4).toFixed(1)}px, ${(swingKick * 2).toFixed(1)}px, 0) scale(${(1 + swingKick * 0.03).toFixed(3)}) rotate(${(-tilt * 0.8).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 8).toFixed(1)}px, ${(-18 + swingKick * 5).toFixed(1)}px, 0) scale(${(1.08 + swingKick * 0.05).toFixed(3)}) rotate(${(tilt * 0.6).toFixed(2)}deg)`;
        }

        if (enemyRef.current) {
          const flinchX = enemyKnock * 17;
          const flinchY = enemyKnock * 6;
          const flinchRot = enemyKnock * 7;
          const flinchScale = 1 - enemyKnock * 0.065;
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

      // PASS 1: TRUE-ALPHA GOLDEN ANGEL FEATHERS (all phases)
      ctx.globalCompositeOperation = 'source-over';
      const feathersReady = feathersImg.complete && feathersImg.naturalWidth > 0;
      const phaseWindBoost =
        st.phase === 'smashcut' ? 2.1 : st.phase === 'barrage' || st.phase === 'climax' ? 1.35 : 0.9;
      const totalWind = phaseWindBoost + windGust;

      for (let i = 0; i < FEATHER_COUNT; i++) {
        const f = feathers[i];
        f.flutter += f.vFlutter * dt;
        f.rot += f.vRot * dt * (1 + windGust * 0.65);
        f.x += (f.vx * totalWind + Math.sin(f.flutter) * 32) * dt;
        f.y += (f.vy * (0.85 + totalWind * 0.22) + Math.cos(f.flutter * 0.8) * 14) * dt;

        if (f.x < -40) f.x = cw + rand(8, 36);
        if (f.x > cw + 40) f.x = rand(-36, -8);
        if (f.y > ch + 40) {
          f.y = rand(-40, -10);
          f.x = rand(0, cw);
        }

        if (feathersReady) {
          const tumbleScaleY = 0.48 + 0.52 * Math.abs(Math.cos(f.flutter));
          const cosR = Math.cos(f.rot);
          const sinR = Math.sin(f.rot);
          const half = f.size * 0.5;
          ctx.globalAlpha = f.alpha;
          ctx.setTransform(cosR, sinR, -sinR * tumbleScaleY, cosR * tumbleScaleY, f.x, f.y);
          ctx.drawImage(
            feathersImg,
            f.cellX,
            f.cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -half,
            -half,
            f.size,
            f.size,
          );
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE 5-HIT HOLY WARHAMMER SHOCKWAVES + CELESTIAL PILLAR + RUNE STARBURSTS
      if (inBarrage) {
        ctx.globalCompositeOperation = 'lighter';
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

          // 2A. Golden Holy Warhammer Shockwave Crescent / Lance
          const arcAlpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.55);
          if (arcAlpha > 0.01) {
            const leadFrac = Math.min(1, t / 0.14);
            const ex = s.originX + dx * leadFrac;
            const ey = s.originY + dy * leadFrac;
            const ctrlX = (s.originX + s.targetX) * 0.5 + (s.isLeftSweep ? 24 : -18);
            const ctrlY = (s.originY + s.targetY) * 0.5 + (s.isLeftSweep ? 58 : -64);

            // Outer blazing gold aura
            ctx.globalAlpha = arcAlpha * 0.78;
            ctx.strokeStyle = s.isFinisher ? '#f59e0b' : '#fbbf24';
            ctx.lineWidth = s.isFinisher ? 20 : 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(s.originX, s.originY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
            ctx.stroke();

            // Inner pure white-gold solar core
            ctx.globalAlpha = arcAlpha * 0.98;
            ctx.strokeStyle = '#fef9c3';
            ctx.lineWidth = s.isFinisher ? 7.5 : 4.2;
            ctx.beginPath();
            ctx.moveTo(s.originX, s.originY);
            ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
            ctx.stroke();

            // Celestial Divine Pillar descending from heaven on Hit 5 Finisher
            if (s.isFinisher) {
              const colW = 76 * (1 - t * 0.45);
              const grad = ctx.createLinearGradient(s.targetX - colW, 0, s.targetX + colW, 0);
              grad.addColorStop(0, 'rgba(245,158,11,0)');
              grad.addColorStop(0.32, 'rgba(251,191,36,0.52)');
              grad.addColorStop(0.5, 'rgba(255,251,235,0.92)');
              grad.addColorStop(0.68, 'rgba(251,191,36,0.52)');
              grad.addColorStop(1, 'rgba(245,158,11,0)');
              ctx.globalAlpha = arcAlpha * 0.85;
              ctx.fillStyle = grad;
              ctx.fillRect(s.targetX - colW, 0, colW * 2, s.targetY + 80);
            }
          }

          // 2B. Golden Rune Impact Starburst at Enemy
          const impactT = (t - 0.05) / 0.88;
          if (impactReady && impactT > 0 && impactT < 1) {
            const impAlpha =
              impactT < 0.16 ? impactT / 0.16 : Math.pow(1 - (impactT - 0.16) / 0.84, 1.3);
            const impSize = (s.isFinisher ? 245 : 146) * (0.65 + impactT * 0.72);
            const impRot = s.hitIndex * 0.58 + impactT * 0.3;
            const cosI = Math.cos(impRot);
            const sinI = Math.sin(impRot);
            ctx.globalAlpha = clamp01(impAlpha);
            ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
            ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2C. Expanding Golden Shockwave Ring
          if (t < 0.75) {
            const ringR = (s.isFinisher ? 155 : 92) * (t / 0.75);
            ctx.globalAlpha = (1 - t / 0.75) * (s.isFinisher ? 0.75 : 0.52);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = s.isFinisher ? 4 : 2.5;
            ctx.beginPath();
            ctx.ellipse(s.targetX, s.targetY, ringR, ringR * 0.55, -0.2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // 2D. Radiant Forge & Celestial Sparks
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
          sp.vy += 240 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

          ctx.globalAlpha = (1 - stFrac) * 0.94;
          ctx.strokeStyle = sp.gold ? '#fef08a' : '#f59e0b';
          ctx.lineWidth = sp.gold ? 2.5 : 1.9;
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
      {/* 1. BESPOKE DWARVEN CELESTIAL CATHEDRAL-FORGE BACKGROUND */}
      <img
        src={chispoCathedralBgJpg}
        alt="Catedral-forja celestial enana iluminada por luz solar sagrada"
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

      {/* Sacred Golden Cathedral Atmosphere & Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4]"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 42%, rgba(253,224,71,0.28) 0%, rgba(180,83,9,0.34) 55%, rgba(12,7,3,0.78) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(254,240,138,0.12) 0%, rgba(18,10,4,0.3) 64%, rgba(10,6,2,0.74) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): CATHEDRAL STANCE -> GOLDEN ANGELIC WINGS UNFURL */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fef08a',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              JUICIO EN LA CATEDRAL · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-28 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #f59e0b, #fef08a, #f59e0b, transparent)',
              }}
            />
          </div>

          <div className="relative w-[320px] h-[380px] flex items-end justify-center">
            <img
              src={chispoPoseStandPng}
              alt="Chispo Deez preparando su martillo sagrado"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[275px] h-[350px] object-contain kairon-stand-to-draw"
            />
            <img
              src={chispoPoseDrawPng}
              alt="Chispo Deez desplegando sus alas doradas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[310px] h-[365px] object-contain kairon-draw-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): ANGELIC AWAKENING STANCE + UNBOXED FGO CALLIGRAPHY VEIL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[126px] z-20 flex items-end justify-center kairon-draw-hold">
            <img
              src={chispoPoseDrawPng}
              alt="Chispo Deez invocando la sentencia del martillo celestial"
              referrerPolicy="no-referrer"
              className="w-[315px] h-[365px] object-contain"
            />
          </div>

          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(16,10,4,0.82) 18%, rgba(20,12,4,0.92) 50%, rgba(16,10,4,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #f59e0b 26%, #fef08a 50%, #f59e0b 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fef08a' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-200/90">5 SENTENCIAS</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fffbeb 8%, #fef08a 48%, #f59e0b 96%)',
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

      {/* 4. BEAT 3 (SMASHCUT): EXTREME ANIME CLOSE-UP WITH RADIANT GOLDEN EYES */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-70 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(180,83,9,0.82) 28%, rgba(250,204,21,0.72) 62%, transparent 100%)',
            }}
          />
          <img
            src={chispoPoseCloseupPng}
            alt="Primer plano de Chispo Deez alzando su martillo sagrado"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[395px] h-[440px] object-contain kairon-closeup-aim"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): 5-HIT HOLY WARHAMMER BARRAGE */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* CHISPO FLUID 3-POSE STRIKE RIG ON LEFT */}
          <div className="absolute left-[-16px] bottom-[34px] z-20 w-[265px] h-[345px] pointer-events-none">
            <img
              ref={poseStrikeRRef}
              src={chispoPoseStrikeRPng}
              alt="Chispo Deez descargando un martillazo frontal"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseStrikeLRef}
              src={chispoPoseStrikeLPng}
              alt="Chispo Deez barriendo con su martillo sagrado"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseFinisherRef}
              src={chispoPoseFinisherPng}
              alt="Chispo Deez descendiendo con alas doradas para el golpe final"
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
                  key={`chispo-hit-pop-${hitCount}`}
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
                      color: hitCount >= 5 ? '#fef08a' : '#fffbeb',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #78350f, 0 0 18px rgba(250,204,21,0.98)'
                          : '0 2px 0 #451a03, 0 0 12px rgba(245,158,11,0.9)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left 5-Strike Tally Indicator */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#fef08a',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              SENTENCIA {hitsLanded} / 5
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const struck = hitsLanded >= n;
                const isLatest = hitsLanded === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '22px' : '14px',
                      backgroundColor: struck
                        ? isLatest
                          ? '#fffbeb'
                          : '#f59e0b'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: struck ? '0 0 10px rgba(250,204,21,0.95)' : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`chispo-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef08a',
                    textShadow: '0 2px 0 #78350f, 0 0 14px rgba(245,158,11,0.92)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fde68a',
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
                DAÑO RADIANTE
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
                  style={{ color: '#fde68a' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS FEATHERS + 5-HIT HOLY HAMMER VFX FOREGROUND CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
