import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import kaironEdoVillageBgJpg from '../assets/images/kairon_edo_village_bg_1795862419629.jpg';
import kaironPoseStandPng from '../assets/images/kairon_ult_pose_stand.webp';
import kaironPoseDrawPng from '../assets/images/kairon_ult_pose_draw.webp';
import kaironPoseFireRPng from '../assets/images/kairon_ult_pose_fire_r.webp';
import kaironPoseFireLPng from '../assets/images/kairon_ult_pose_fire_l.webp';
import kaironPoseCloseupPng from '../assets/images/kairon_ult_pose_closeup.webp';
import kaironPoseFinisherPng from '../assets/images/kairon_ult_pose_finisher.webp';
import kaironSakuraAtlasPng from '../assets/images/kairon_ult_sakura_atlas.webp';
import kaironMuzzlePng from '../assets/images/kairon_ult_muzzle.webp';
import kaironImpactPng from '../assets/images/kairon_ult_impact.webp';

interface KaironEdoSakuraCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface SakuraPetal {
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

interface GunshotEffect {
  active: boolean;
  shotIndex: number; // 1..5
  age: number;
  maxAge: number;
  muzzleX: number;
  muzzleY: number;
  muzzle2X: number;
  muzzle2Y: number;
  isDual: boolean;
  targetX: number;
  targetY: number;
}

interface GunSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  warm: boolean;
}

const PETAL_COUNT = 34;
const SHOT_POOL_SIZE = 6;
const SPARK_POOL_SIZE = 44;
const SAKURA_CELL = 128; // 384x384 3x3 atlas -> 128px per cell

// Choreographed impact offsets around the enemy center for each of the 5 shots
const SHOT_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -26, dy: -28 }, // Shot 1: upper-left
  { dx: 28, dy: 18 },   // Shot 2: lower-right
  { dx: 24, dy: -26 },  // Shot 3: upper-right
  { dx: -24, dy: 20 },  // Shot 4: lower-left
  { dx: 0, dy: -4 },    // Shot 5: dead-center execution finisher
];

const PRELOAD_URLS = [
  kaironEdoVillageBgJpg,
  kaironPoseStandPng,
  kaironPoseDrawPng,
  kaironPoseFireRPng,
  kaironPoseFireLPng,
  kaironPoseCloseupPng,
  kaironPoseFinisherPng,
  kaironSakuraAtlasPng,
  kaironMuzzlePng,
  kaironImpactPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Fluid 6-Pose Edo-Period Japanese Village + Falling Sakura Petals + 5-Shot Gunslinger Ultimate for Kairon.
 *
 * Zero-lag 60fps architecture:
 *  - cutin:    Edo village sunset street + drifting cherry blossoms; fluid GPU cross-fade Pose 1 (standoff) -> Pose 2 (twin revolver quick-draw).
 *  - truename: Pose 2 held with subtle poise & sakura wind drift + unboxed FGO True Name Calligraphy.
 *  - smashcut: Pose 5 extreme anime waist-up close-up aiming down the revolver barrel with glowing golden eyes.
 *  - barrage/climax: 5 distinct choreographed gunshots synchronized 1-to-1 with hitCount 1..5:
 *      Shot 1 -> Pose 3 (right-hand lunge fire)
 *      Shot 2 -> Pose 4 (left-hand side-step fire)
 *      Shot 3 -> Pose 3 (advancing right-hand fire)
 *      Shot 4 -> Pose 4 (advancing left-hand fire)
 *      Shot 5 -> Pose 6 (twin-barrel deadeye execution finisher!) -> pure-white impact flash + damage -> smooth fade to combat.
 */
export const KaironEdoSakuraCinematic: React.FC<KaironEdoSakuraCinematicProps> = ({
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
  const poseFireRRef = useRef<HTMLImageElement | null>(null);
  const poseFireLRef = useRef<HTMLImageElement | null>(null);
  const poseFinisherRef = useRef<HTMLImageElement | null>(null);

  const sakuraAtlasRef = useRef<HTMLImageElement | null>(null);
  const muzzleImgRef = useRef<HTMLImageElement | null>(null);
  const impactImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    lastFiredShot: 0,
    phaseEnteredAt: performance.now(),
    pendingShots: [] as number[],
  });

  // Pre-decode all sprites once on mount so rapid 5-shot pose cross-fades never drop frames
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === kaironSakuraAtlasPng) sakuraAtlasRef.current = img;
      if (url === kaironMuzzlePng) muzzleImgRef.current = img;
      if (url === kaironImpactPng) impactImgRef.current = img;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
  }, []);

  // Track phase transitions and queue every exact gunshot 1..5
  useEffect(() => {
    const prev = stateRef.current;
    if (prev.phase !== phase) {
      prev.phase = phase;
      prev.phaseEnteredAt = performance.now();
      if (phase === 'cutin') {
        prev.lastFiredShot = 0;
        prev.pendingShots.length = 0;
      }
    }
    if (hitCount > prev.lastFiredShot && (phase === 'barrage' || phase === 'climax')) {
      for (let s = prev.lastFiredShot + 1; s <= Math.min(5, hitCount); s++) {
        prev.pendingShots.push(s);
      }
      prev.lastFiredShot = hitCount;
    }
    prev.hitCount = hitCount;
  }, [phase, hitCount]);

  // Unified 60fps Zero-GC Canvas Engine: Drifting Edo Sakura Petals (all phases) + 5-Shot Gunfire VFX & Smooth Pose Rig (barrage/climax)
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

    const sakuraImg = ensureImg(sakuraAtlasRef, kaironSakuraAtlasPng);
    const muzzleImg = ensureImg(muzzleImgRef, kaironMuzzlePng);
    const impactImg = ensureImg(impactImgRef, kaironImpactPng);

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

    // Pre-allocate 34 cherry blossom petals distributed naturally across the Edo street
    const petals: SakuraPetal[] = Array.from({ length: PETAL_COUNT }, () => {
      const cellIdx = Math.floor(Math.random() * 9);
      const depth = rand(0.55, 1.35);
      return {
        x: rand(-20, cw + 40),
        y: rand(-40, ch + 20),
        vx: rand(-115, -48) * depth,
        vy: rand(44, 108) * depth,
        size: rand(14, 28) * depth,
        rot: rand(0, Math.PI * 2),
        vRot: rand(-2.8, 2.8),
        flutter: rand(0, Math.PI * 2),
        vFlutter: rand(3.2, 6.4),
        cellX: (cellIdx % 3) * SAKURA_CELL,
        cellY: Math.floor(cellIdx / 3) * SAKURA_CELL,
        alpha: rand(0.68, 0.96),
        depth,
      };
    });

    // Pre-allocate gunshot & spark pools (zero runtime allocations)
    const shots: GunshotEffect[] = Array.from({ length: SHOT_POOL_SIZE }, () => ({
      active: false,
      shotIndex: 1,
      age: 0,
      maxAge: 0.34,
      muzzleX: 0,
      muzzleY: 0,
      muzzle2X: 0,
      muzzle2Y: 0,
      isDual: false,
      targetX: 0,
      targetY: 0,
    }));
    let shotCursor = 0;

    const sparks: GunSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 16,
      life: 0,
      maxLife: 0.22,
      warm: true,
    }));
    let sparkCursor = 0;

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
        s.vy = Math.sin(ang) * spd - rand(10, 90);
        s.len = rand(10, 26) * speedScale;
        s.life = 0;
        s.maxLife = rand(0.14, 0.32);
        s.warm = Math.random() > 0.25;
      }
    };

    // Smooth spring-damped gunslinger pose & camera state
    let wFireR = 1;
    let wFireL = 0;
    let wFinisher = 0;
    let recoilKick = 0;
    let enemyKnock = 0;
    let camImpulseX = 0;
    let camImpulseY = 0;
    let camZoomPulse = 0;
    let windGust = 0;
    let activePoseTarget: 'r' | 'l' | 'finisher' = 'r';
    let advanceSteps = 0;

    const triggerShot = (shotNum: number) => {
      const isFinisher = shotNum >= 5;
      const isLeftHand = shotNum === 2 || shotNum === 4;
      activePoseTarget = isFinisher ? 'finisher' : isLeftHand ? 'l' : 'r';
      advanceSteps = Math.min(4, shotNum - 1);

      const advanceX = advanceSteps * 7;
      // Muzzle coordinates aligned with Kairon's extended revolver barrels on the left side of the Edo street
      const baseMuzzleX = cw * 0.41 + advanceX;
      const baseMuzzleY = isFinisher
        ? ch * 0.56
        : isLeftHand
          ? ch * 0.585
          : ch * 0.545;

      const offset = SHOT_OFFSETS[Math.min(SHOT_OFFSETS.length - 1, Math.max(0, shotNum - 1))];
      const enemyCenterX = cw * 0.75;
      const enemyCenterY = ch * 0.47;

      const slot = shots[shotCursor];
      shotCursor = (shotCursor + 1) % SHOT_POOL_SIZE;
      slot.active = true;
      slot.shotIndex = shotNum;
      slot.age = 0;
      slot.maxAge = isFinisher ? 0.44 : 0.29;
      slot.muzzleX = baseMuzzleX;
      slot.muzzleY = baseMuzzleY;
      slot.muzzle2X = baseMuzzleX - 24;
      slot.muzzle2Y = baseMuzzleY - 4;
      slot.isDual = isFinisher;
      slot.targetX = enemyCenterX + offset.dx;
      slot.targetY = enemyCenterY + offset.dy;

      // Visceral recoil, enemy flinch, sakura wind gust, and sparks
      recoilKick = isFinisher ? 1.45 : 1.0;
      enemyKnock = isFinisher ? 1.55 : 1.0;
      camImpulseX = isFinisher ? -10 : -5.5;
      camImpulseY = isFinisher ? -6 : (shotNum % 2 === 0 ? 3.5 : -3.5);
      camZoomPulse = isFinisher ? 0.065 : 0.028;
      windGust = isFinisher ? 2.4 : 1.15;

      spawnSparks(slot.muzzleX, slot.muzzleY, isFinisher ? 10 : 5, isFinisher ? 1.2 : 0.85, 220);
      spawnSparks(slot.targetX, slot.targetY, isFinisher ? 16 : 8, isFinisher ? 1.35 : 0.95, 60);
    };

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      syncSize();

      const st = stateRef.current;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';

      // Process any newly triggered shots 1..5
      while (st.pendingShots.length > 0) {
        const nextShot = st.pendingShots.shift()!;
        triggerShot(nextShot);
      }

      // Exponentially damp kinetic impulses (smooth, zero jitter)
      const dampFast = Math.exp(-13 * dt);
      const dampMed = Math.exp(-9.5 * dt);
      recoilKick *= dampFast;
      enemyKnock *= dampMed;
      camImpulseX *= dampFast;
      camImpulseY *= dampFast;
      camZoomPulse *= dampMed;
      windGust *= Math.exp(-4.2 * dt);

      // Update 60fps fluid pose cross-fade weights & transforms during barrage/climax
      if (inBarrage) {
        const blendRate = 1 - Math.exp(-22 * dt);
        const tR = activePoseTarget === 'r' ? 1 : 0;
        const tL = activePoseTarget === 'l' ? 1 : 0;
        const tF = activePoseTarget === 'finisher' ? 1 : 0;
        wFireR += (tR - wFireR) * blendRate;
        wFireL += (tL - wFireL) * blendRate;
        wFinisher += (tF - wFinisher) * blendRate;

        const advX = advanceSteps * 7 - recoilKick * 11;
        const tilt = -recoilKick * 2.8;

        if (poseFireRRef.current) {
          poseFireRRef.current.style.opacity = wFireR.toFixed(3);
          poseFireRRef.current.style.transform = `translate3d(${advX.toFixed(1)}px, ${(recoilKick * 3).toFixed(1)}px, 0) scale(${(1 + recoilKick * 0.025).toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
        }
        if (poseFireLRef.current) {
          poseFireLRef.current.style.opacity = wFireL.toFixed(3);
          poseFireLRef.current.style.transform = `translate3d(${(advX + 4).toFixed(1)}px, ${(recoilKick * 2).toFixed(1)}px, 0) scale(${(1 + recoilKick * 0.025).toFixed(3)}) rotate(${(tilt * 0.85).toFixed(2)}deg)`;
        }
        if (poseFinisherRef.current) {
          poseFinisherRef.current.style.opacity = wFinisher.toFixed(3);
          poseFinisherRef.current.style.transform = `translate3d(${(advX + 8).toFixed(1)}px, ${(-4 + recoilKick * 4).toFixed(1)}px, 0) scale(${(1.04 + recoilKick * 0.04).toFixed(3)}) rotate(${(tilt * 0.7).toFixed(2)}deg)`;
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

      // CLEAR CANVAS
      ctx.clearRect(0, 0, cw, ch);

      // PASS 1: TRUE-ALPHA EDO SAKURA CHERRY BLOSSOM PETALS (all phases)
      ctx.globalCompositeOperation = 'source-over';
      const sakuraReady = sakuraImg.complete && sakuraImg.naturalWidth > 0;
      const phaseWindBoost =
        st.phase === 'smashcut' ? 2.2 : st.phase === 'barrage' || st.phase === 'climax' ? 1.35 : 0.9;
      const totalWind = phaseWindBoost + windGust;

      for (let i = 0; i < PETAL_COUNT; i++) {
        const p = petals[i];
        p.flutter += p.vFlutter * dt;
        p.rot += p.vRot * dt * (1 + windGust * 0.8);
        p.x += (p.vx * totalWind + Math.sin(p.flutter) * 28) * dt;
        p.y += (p.vy * (0.85 + totalWind * 0.28) + Math.cos(p.flutter * 0.8) * 18) * dt;

        // Wrap smoothly around viewport edges
        if (p.x < -36) {
          p.x = cw + rand(8, 36);
          p.y = rand(-30, ch * 0.78);
        }
        if (p.y > ch + 36) {
          p.y = rand(-38, -10);
          p.x = rand(cw * 0.15, cw + 50);
        }

        if (sakuraReady) {
          const tumbleScaleY = 0.42 + 0.58 * Math.abs(Math.cos(p.flutter));
          const cosR = Math.cos(p.rot);
          const sinR = Math.sin(p.rot);
          const half = p.size * 0.5;
          ctx.globalAlpha = p.alpha;
          ctx.setTransform(cosR, sinR, -sinR * tumbleScaleY, cosR * tumbleScaleY, p.x, p.y);
          ctx.drawImage(
            sakuraImg,
            p.cellX,
            p.cellY,
            SAKURA_CELL,
            SAKURA_CELL,
            -half,
            -half,
            p.size,
            p.size,
          );
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // PASS 2: ADDITIVE 5-SHOT GUNFIRE VFX (muzzle flashes + bullet tracer lances + impact starbursts + hot sparks)
      if (inBarrage) {
        ctx.globalCompositeOperation = 'lighter';
        const muzzleReady = muzzleImg.complete && muzzleImg.naturalWidth > 0;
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
          const dx = s.targetX - s.muzzleX;
          const dy = s.targetY - s.muzzleY;
          const ang = Math.atan2(dy, dx);
          const dist = Math.hypot(dx, dy);

          // 2A. High-velocity incandescent bullet tracer streak (peaks in first 45% of shot life)
          const streakAlpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.52);
          if (streakAlpha > 0.01) {
            const leadFrac = Math.min(1, t / 0.12);
            const tailFrac = Math.max(0, (t - 0.08) / 0.52);
            const sx = s.muzzleX + dx * tailFrac;
            const sy = s.muzzleY + dy * tailFrac;
            const ex = s.muzzleX + dx * leadFrac;
            const ey = s.muzzleY + dy * leadFrac;

            // Outer fiery crimson-amber plasma wake
            ctx.globalAlpha = streakAlpha * 0.78;
            ctx.strokeStyle = s.isDual ? '#f97316' : '#fb923c';
            ctx.lineWidth = s.isDual ? 16 : 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Inner white-gold piercing core
            ctx.globalAlpha = streakAlpha * 0.98;
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = s.isDual ? 6.5 : 3.6;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Parallel twin barrel tracer on 5th finisher shot
            if (s.isDual) {
              const s2x = s.muzzle2X + (s.targetX - s.muzzle2X) * tailFrac;
              const s2y = s.muzzle2Y + (s.targetY - s.muzzle2Y) * tailFrac;
              const e2x = s.muzzle2X + (s.targetX - s.muzzle2X) * leadFrac;
              const e2y = s.muzzle2Y + (s.targetY - s.muzzle2Y) * leadFrac;
              ctx.globalAlpha = streakAlpha * 0.85;
              ctx.strokeStyle = '#fde68a';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(s2x, s2y);
              ctx.lineTo(e2x, e2y);
              ctx.stroke();
            }
          }

          // 2B. Generated Muzzle Flash Sprite at revolver barrel tip(s)
          const muzzleAlpha = t < 0.08 ? t / 0.08 : Math.max(0, 1 - (t - 0.08) / 0.42);
          if (muzzleReady && muzzleAlpha > 0.02) {
            const mScale = (s.isDual ? 1.25 : 0.86) * (0.7 + t * 0.9);
            const mw = 112 * mScale;
            const mh = 96 * mScale;
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            ctx.globalAlpha = muzzleAlpha;
            ctx.setTransform(cosA, sinA, -sinA, cosA, s.muzzleX, s.muzzleY);
            ctx.drawImage(muzzleImg, -mw * 0.16, -mh * 0.5, mw, mh);

            if (s.isDual) {
              ctx.setTransform(cosA, sinA, -sinA, cosA, s.muzzle2X, s.muzzle2Y);
              ctx.drawImage(muzzleImg, -mw * 0.16, -mh * 0.5, mw * 0.92, mh * 0.92);
            }
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // 2C. Generated Bullet Impact Starburst on the enemy
          const impactT = (t - 0.05) / 0.85;
          if (impactReady && impactT > 0 && impactT < 1) {
            const impAlpha = impactT < 0.16 ? impactT / 0.16 : Math.pow(1 - (impactT - 0.16) / 0.84, 1.35);
            const impSize = (s.isDual ? 225 : 132) * (0.65 + impactT * 0.72);
            const impRot = (s.shotIndex * 0.62) + impactT * 0.25;
            const cosI = Math.cos(impRot);
            const sinI = Math.sin(impRot);
            ctx.globalAlpha = clamp01(impAlpha);
            ctx.setTransform(cosI, sinI, -sinI, cosI, s.targetX, s.targetY);
            ctx.drawImage(impactImg, -impSize * 0.5, -impSize * 0.5, impSize, impSize);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          // Subtle horizontal muzzle-to-target pressure flash line on Shot 5 finisher
          if (s.isDual && t < 0.35 && dist > 10) {
            ctx.globalAlpha = (1 - t / 0.35) * 0.45;
            ctx.strokeStyle = '#fecdd3';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(s.targetX - 130, s.targetY);
            ctx.lineTo(s.targetX + 130, s.targetY);
            ctx.stroke();
          }
        }

        // 2D. Flying gunpowder & impact sparks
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
          sp.vy += 260 * dt;

          const spd = Math.hypot(sp.vx, sp.vy) || 1;
          const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.5);
          const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.5);

          ctx.globalAlpha = (1 - stFrac) * 0.92;
          ctx.strokeStyle = sp.warm ? '#fde047' : '#fb7185';
          ctx.lineWidth = sp.warm ? 2.4 : 1.8;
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
  const shotsFired = Math.min(5, Math.max(0, hitCount));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE EDO-PERIOD JAPANESE VILLAGE AT SUNSET BACKGROUND */}
      <img
        src={kaironEdoVillageBgJpg}
        alt="Aldea japonesa del periodo Edo al atardecer con cerezos en flor"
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

      {/* Warm Edo dusk sunset atmosphere & subtle edge vignette (no heavy blurs) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4]"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 46% 42%, rgba(251,146,60,0.22) 0%, rgba(153,27,27,0.34) 55%, rgba(12,6,14,0.78) 100%)'
              : 'radial-gradient(circle at 50% 42%, rgba(251,191,36,0.08) 0%, rgba(15,8,16,0.28) 64%, rgba(10,5,12,0.72) 100%)',
        }}
      />

      {/* 2. BEAT 1 (CUTIN): EDO DUEL STANDOFF -> FLUID TWIN-REVOLVER QUICK-DRAW */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[46px]">
          {/* Subtle top-left Edo Duel Header */}
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fecdd3',
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              DUELO EN LA ALDEA EDO · {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1.5 w-28 h-[1.5px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent, #fb7185, #fbbf24, #fb7185, transparent)',
              }}
            />
          </div>

          {/* Synchronized 2-Pose Cross-Fade Rig: Stand -> Quick-Draw */}
          <div className="relative w-[320px] h-[380px] flex items-end justify-center">
            <img
              src={kaironPoseStandPng}
              alt="Kairon en la calle de la aldea japonesa"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[260px] h-[355px] object-contain kairon-stand-to-draw"
            />
            <img
              src={kaironPoseDrawPng}
              alt="Kairon desenfundando sus dos revólveres"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-20 w-[295px] h-[360px] object-contain kairon-draw-follow"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): TWIN-DRAW STANCE + UNBOXED FGO CALLIGRAPHY VEIL */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[126px] z-20 flex items-end justify-center kairon-draw-hold">
            <img
              src={kaironPoseDrawPng}
              alt="Kairon preparando los cinco disparos"
              referrerPolicy="no-referrer"
              className="w-[300px] h-[365px] object-contain"
            />
          </div>

          {/* Unboxed True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(16,6,10,0.8) 18%, rgba(20,7,12,0.9) 50%, rgba(16,6,10,0.8) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #f43f5e 26%, #fde047 50%, #f43f5e 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fecdd3' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-200/90">5 DISPAROS</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage:
                  'linear-gradient(180deg, #fffbeb 8%, #fda4af 46%, #f97316 96%)',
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
                  'linear-gradient(90deg, transparent 0%, #9f1239 20%, #fde047 50%, #9f1239 80%, transparent 100%)',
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

      {/* 4. BEAT 3 (SMASHCUT): EXTREME ANIME CLOSE-UP AIMING DOWN THE REVOLVER SIGHTS */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-end justify-center overflow-hidden">
          {/* Warm crimson-gold diagonal anime focus slash behind close-up */}
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-65 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(159,18,57,0.78) 28%, rgba(249,115,22,0.66) 62%, transparent 100%)',
            }}
          />
          <img
            src={kaironPoseCloseupPng}
            alt="Primer plano de Kairon apuntando su revólver"
            referrerPolicy="no-referrer"
            className="relative z-10 w-[395px] h-[440px] object-contain kairon-closeup-aim"
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): 5-SHOT GUNSLINGER DUEL ON THE EDO STREET */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* KAIRON FLUID 3-POSE SHOOTING RIG ON LEFT OF EDO STREET */}
          <div className="absolute left-[-16px] bottom-[34px] z-20 w-[260px] h-[340px] pointer-events-none">
            <img
              ref={poseFireRRef}
              src={kaironPoseFireRPng}
              alt="Kairon disparando con la mano derecha"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseFireLRef}
              src={kaironPoseFireLPng}
              alt="Kairon disparando con la mano izquierda"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseFinisherRef}
              src={kaironPoseFinisherPng}
              alt="Kairon disparando ambos revólveres en el quinto disparo final"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* TARGET ENEMY RECOILING FROM EACH OF THE 5 SHOTS ON RIGHT OF EDO STREET */}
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

              {/* Per-shot floating damage pop */}
              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`kairon-hit-pop-${hitCount}`}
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
                      color: hitCount >= 5 ? '#fef08a' : '#fff7ed',
                      textShadow:
                        hitCount >= 5
                          ? '0 2px 0 #7f1d1d, 0 0 16px rgba(249,115,22,0.95)'
                          : '0 2px 0 #450a0a, 0 0 12px rgba(251,146,60,0.88)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Top-Left 5-Shot Tally Indicator (clean minimalist slanted marks, zero pills) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.26em] uppercase"
              style={{
                color: '#fecdd3',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              DISPARO {shotsFired} / 5
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const fired = shotsFired >= n;
                const isLatest = shotsFired === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '22px' : '14px',
                      backgroundColor: fired
                        ? isLatest
                          ? '#fef08a'
                          : '#f97316'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: fired ? '0 0 10px rgba(249,115,22,0.9)' : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`kairon-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef3c7',
                    textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(249,115,22,0.9)',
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
                    'linear-gradient(90deg, transparent 0%, #f43f5e 34%, #fde047 100%)',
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
                  textShadow: '0 2px 0 #7f1d1d, 0 0 14px rgba(249,115,22,0.88)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#fda4af' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS SAKURA PETALS + 5-SHOT GUNFIRE VFX FOREGROUND CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
