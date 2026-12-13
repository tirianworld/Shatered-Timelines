import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import magorditoDesertBgJpg from '../assets/images/magordito_black_desert_bg_1795858917440.jpg';
import magorditoPoseStandPng from '../assets/images/magordito_ult_pose_stand.webp';
import magorditoPoseSlamPng from '../assets/images/magordito_ult_pose_slam.webp';
import magorditoPoseCastPng from '../assets/images/magordito_ult_pose_cast.webp';
import magorditoPoseCloseupPng from '../assets/images/magordito_ult_pose_closeup.webp';
import magorditoPoseDragPng from '../assets/images/magordito_ult_pose_drag.webp';
import magorditoPoseSealPng from '../assets/images/magordito_ult_pose_seal.webp';
import magorditoRiftPng from '../assets/images/magordito_ult_rift.webp';
import magorditoHand0Png from '../assets/images/magordito_ult_hand_0.webp';
import magorditoHand1Png from '../assets/images/magordito_ult_hand_1.webp';
import magorditoHand2Png from '../assets/images/magordito_ult_hand_2.webp';
import magorditoHand3Png from '../assets/images/magordito_ult_hand_3.webp';
import magorditoSoulsAtlasPng from '../assets/images/magordito_ult_souls_atlas.webp';

interface MagorditoAbyssRiftCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface SpectralSoulParticle {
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
  alphaPeak: number;
  rot: number;
  vRot: number;
  suckToRift: boolean;
}

const POOL_SIZE = 40;
const ATLAS_CELL = 128; // 384x384 3x3 sprite atlas -> 128px per cell

const PRELOAD_URLS = [
  magorditoDesertBgJpg,
  magorditoPoseStandPng,
  magorditoPoseSlamPng,
  magorditoPoseCastPng,
  magorditoPoseCloseupPng,
  magorditoPoseDragPng,
  magorditoPoseSealPng,
  magorditoRiftPng,
  magorditoHand0Png,
  magorditoHand1Png,
  magorditoHand2Png,
  magorditoHand3Png,
  magorditoSoulsAtlasPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/**
 * Fluid 6-Pose Cinematic Black Sand Desert + Aquamarine Abyssal Ground Rift Ultimate for Magordito.
 *
 * Zero-jank smooth choreography:
 *  - cutin:    Pure CSS cross-faded 2-beat sequence (Pose 1 towering stand -> Pose 2 armored fist ground slam cracking the real rift sprite, zero capsules/primitives, zero mid-phase React re-renders).
 *  - truename: Pose 3 (cast) rising smoothly as the jagged aquamarine ground breach widens across the black sand.
 *  - smashcut: Pose 4 (extreme anime close-up) lunging smoothly toward camera with blazing aquamarine eyes & puppeteer hand.
 *  - barrage:  Silky 60fps rAF choreographer driving continuous cross-fades across Pose 3 (cast) -> Pose 5 (drag) -> Pose 6 (fist-clench seal),
 *              staggered organic skeletal hands rising & clamping the enemy, smooth pull-down into the clipped rift mouth,
 *              clean breach snap-shut, and 40-slot zero-GC additive aquamarine soul particles.
 *  - climax/total: Blinding pure white impact flash displaying total damage -> smooth fade directly into normal combat.
 */
export const MagorditoAbyssRiftCinematic: React.FC<MagorditoAbyssRiftCinematicProps> = ({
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
  const riftRef = useRef<HTMLDivElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const hand0Ref = useRef<HTMLImageElement | null>(null);
  const hand1Ref = useRef<HTMLImageElement | null>(null);
  const hand2Ref = useRef<HTMLImageElement | null>(null);
  const hand3Ref = useRef<HTMLImageElement | null>(null);
  const poseCastRef = useRef<HTMLImageElement | null>(null);
  const poseDragRef = useRef<HTMLImageElement | null>(null);
  const poseSealRef = useRef<HTMLImageElement | null>(null);
  const atlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    phaseEnteredAt: performance.now(),
    pendingHitBurst: 0,
  });

  // Pre-decode all sprites once on mount so rapid cross-faded pose switches stay locked at 60fps
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === magorditoSoulsAtlasPng) {
        atlasRef.current = img;
      }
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
    }
    if (hitCount > prev.hitCount) {
      prev.pendingHitBurst += hitCount - prev.hitCount;
    }
    prev.hitCount = hitCount;
  }, [phase, hitCount]);

  const isRiftSequenceActive = phase === 'barrage' || phase === 'climax';

  // Fluid 60FPS Zero-GC Aquamarine Spectral Souls Engine + Smooth Cross-Faded 3-Pose / Staggered Hands / Rift Choreographer
  useEffect(() => {
    if (!isRiftSequenceActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let atlasImg = atlasRef.current;
    if (!atlasImg) {
      atlasImg = new Image();
      atlasImg.decoding = 'async';
      atlasImg.src = magorditoSoulsAtlasPng;
      atlasRef.current = atlasImg;
    }

    const pool: SpectralSoulParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 64,
      grow: 0.45,
      life: 0,
      maxLife: 0.55,
      cellX: 0,
      cellY: 0,
      alphaPeak: 0.94,
      rot: 0,
      vRot: 0,
      suckToRift: false,
    }));
    let poolCursor = 0;

    const spawnSoul = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      alphaPeak: number,
      suckToRift: boolean,
    ) => {
      let slot = pool[poolCursor];
      for (let tries = 0; tries < POOL_SIZE; tries++) {
        const idx = (poolCursor + tries) % POOL_SIZE;
        if (!pool[idx].active) {
          slot = pool[idx];
          poolCursor = (idx + 1) % POOL_SIZE;
          break;
        }
      }
      if (slot.active) {
        poolCursor = (poolCursor + 1) % POOL_SIZE;
      }

      const cellIdx = Math.floor(Math.random() * 9);
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = vx;
      slot.vy = vy;
      slot.size = size;
      slot.grow = suckToRift ? -0.35 : 0.46;
      slot.life = 0;
      slot.maxLife = maxLife;
      slot.cellX = (cellIdx % 3) * ATLAS_CELL;
      slot.cellY = Math.floor(cellIdx / 3) * ATLAS_CELL;
      slot.alphaPeak = alphaPeak;
      slot.rot = rand(-0.4, 0.4);
      slot.vRot = rand(-1.3, 1.3);
      slot.suckToRift = suckToRift;
    };

    const spawnSoulSurge = (rx: number, ry: number, count: number, dragDown: boolean) => {
      for (let i = 0; i < count; i++) {
        if (dragDown) {
          const ang = rand(-Math.PI * 0.92, -Math.PI * 0.08);
          const dist = rand(72, 160);
          const sx = rx + Math.cos(ang) * dist;
          const sy = ry + Math.sin(ang) * dist * 1.08;
          spawnSoul(
            sx,
            sy,
            (rx - sx) * rand(2.3, 3.5),
            (ry - sy) * rand(2.3, 3.5),
            rand(44, 78),
            rand(0.28, 0.46),
            0.94,
            true,
          );
        } else {
          const sx = rx + rand(-84, 84);
          const sy = ry + rand(-10, 14);
          spawnSoul(
            sx,
            sy,
            rand(-120, 120),
            -rand(200, 410),
            rand(46, 86),
            rand(0.42, 0.68),
            rand(0.8, 0.98),
            false,
          );
        }
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastMs = performance.now();
    let elapsed = 0;
    let emitAccum = 0;
    let initialSurgeFired = false;
    let snapBurstFired = false;
    let cameraImpulse = 0;

    const syncCanvasSize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return { w, h };
    };

    let { w, h } = syncCanvasSize();

    const tick = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) * 0.001));
      lastMs = nowMs;
      elapsed += dt;

      if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
        const dims = syncCanvasSize();
        w = dims.w;
        h = dims.h;
      }

      const st = stateRef.current;
      const phaseAge = Math.max(0, (nowMs - st.phaseEnteredAt) * 0.001);
      const curPhase = st.phase;

      const riftX = w * 0.62;
      const riftY = h * 0.72;

      if (!initialSurgeFired) {
        initialSurgeFired = true;
        cameraImpulse = 3.5;
        spawnSoulSurge(riftX, riftY, 12, false);
      }

      // Smooth normalized barrage progress (0.84s synced cleanly to final climax hit)
      const p = curPhase === 'climax' ? 1 : clamp01(phaseAge / 0.84);

      // Smooth damped camera impulse ONLY on dramatic beats (no harsh constant CSS jitter)
      cameraImpulse *= Math.exp(-9.5 * dt);
      if (stageCameraRef.current) {
        const camX = Math.sin(elapsed * 44) * cameraImpulse;
        const camY = Math.cos(elapsed * 38) * cameraImpulse * 0.75;
        const camZoom = 1 + smoothstep(0.68, 0.98, p) * 0.035;
        stageCameraRef.current.style.transform = `translate3d(${camX.toFixed(1)}px, ${camY.toFixed(1)}px, 0) scale(${camZoom.toFixed(3)})`;
      }

      // 0. FLUID SMOOTHSTEP CROSS-FADE ACROSS ALL 3 BARRAGE POSES (cast -> drag -> seal)
      //    Zero hard 1-frame snap! Smooth ~90ms visual blend with continuous forward momentum.
      const toDrag = smoothstep(0.28, 0.4, p);
      const toSeal = smoothstep(0.66, 0.78, p);

      const castAlpha = 1 - toDrag;
      const dragAlpha = toDrag * (1 - toSeal);
      const sealAlpha = toSeal;

      const castEl = poseCastRef.current;
      const dragEl = poseDragRef.current;
      const sealEl = poseSealRef.current;

      if (castEl) {
        castEl.style.opacity = castAlpha.toFixed(3);
        const rise = easeOutCubic(p / 0.36);
        castEl.style.transform = `translate3d(${(toDrag * 8).toFixed(1)}px, ${(-rise * 6 + toDrag * 4).toFixed(1)}px, 0) scale(${(0.98 + rise * 0.04).toFixed(3)})`;
      }
      if (dragEl) {
        dragEl.style.opacity = dragAlpha.toFixed(3);
        const pullProg = smoothstep(0.28, 0.74, p);
        dragEl.style.transform = `translate3d(${(4 + pullProg * 14).toFixed(1)}px, ${(pullProg * 12).toFixed(1)}px, 0) scale(${(1.0 + pullProg * 0.07).toFixed(3)})`;
      }
      if (sealEl) {
        sealEl.style.opacity = sealAlpha.toFixed(3);
        const sealProg = easeOutCubic((p - 0.66) / 0.32);
        sealEl.style.transform = `translate3d(${(12 + sealProg * 12).toFixed(1)}px, ${(4 - sealProg * 10).toFixed(1)}px, 0) scale(${(1.04 + sealProg * 0.1).toFixed(3)})`;
      }

      // 1. FLUID ENEMY CAPTURE & PULL-DOWN INTO THE CLIPPED BREACH MOUTH
      const dragCurve = easeInOutCubic((p - 0.32) / 0.44);
      const enemyEl = enemyRef.current;
      if (enemyEl) {
        const grabStruggle =
          smoothstep(0.18, 0.3, p) * (1 - smoothstep(0.64, 0.76, p)) * Math.sin(elapsed * 48) * 3.8;
        const enemyY = dragCurve * 245;
        const enemyScale = 1 - dragCurve * 0.24;
        const enemyRot = dragCurve * -8 + grabStruggle * 0.6;
        const enemyFade = 1 - smoothstep(0.68, 0.78, p);
        enemyEl.style.transform = `translate3d(${grabStruggle.toFixed(1)}px, ${enemyY.toFixed(1)}px, 0) rotate(${enemyRot.toFixed(1)}deg) scale(${enemyScale.toFixed(3)})`;
        enemyEl.style.opacity = enemyFade.toFixed(3);
      }

      // 2. STAGGERED ORGANIC TRAJECTORIES FOR ALL 4 SPECTRAL SKELETAL HANDS
      const pullDownY = dragCurve * 260;

      // Hand 2 (back center hand bursts out FIRST!)
      const r2 = easeOutCubic(p / 0.28);
      if (hand2Ref.current) {
        const hy = 230 - r2 * 215 + pullDownY * 1.04;
        const rot = -9 + r2 * 7 + Math.sin(elapsed * 18) * 1.8;
        hand2Ref.current.style.transform = `translate3d(-10px, ${hy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      }
      // Hand 0 (left curving arm rises & clamps in)
      const r0 = easeOutCubic((p - 0.04) / 0.3);
      if (hand0Ref.current) {
        const hx = -68 + r0 * 52;
        const hy = 215 - r0 * 195 + pullDownY;
        const rot = -24 + r0 * 28 + dragCurve * 9;
        hand0Ref.current.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      }
      // Hand 1 (right curving arm rises & clamps in slightly staggered)
      const r1 = easeOutCubic((p - 0.08) / 0.3);
      if (hand1Ref.current) {
        const hx = 68 - r1 * 52;
        const hy = 225 - r1 * 200 + pullDownY;
        const rot = 26 - r1 * 30 - dragCurve * 11;
        hand1Ref.current.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      }
      // Hand 3 (foreground clutching claw clamps last and yanks down!)
      const r3 = easeOutCubic((p - 0.11) / 0.29);
      if (hand3Ref.current) {
        const hy = 240 - r3 * 190 + pullDownY * 1.08;
        const rot = 12 - r3 * 10 + dragCurve * 7;
        hand3Ref.current.style.transform = `translate3d(14px, ${hy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      }

      // 3. FLUID GROUND BREACH PULSE -> SLEEK ELASTIC SNAP-SHUT ON FIST CLENCH!
      const closeT = clamp01((p - 0.72) / 0.26);
      const closeEase = easeInOutCubic(closeT);
      const riftEl = riftRef.current;
      if (riftEl) {
        const breathe = 1.04 + Math.sin(elapsed * 16) * 0.03;
        const sx = breathe * (1 - closeEase * 0.88);
        const sy = breathe * (1 - closeEase * 0.97);
        const op = 1 - smoothstep(0.86, 1.0, closeT);
        riftEl.style.transform = `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        riftEl.style.opacity = op.toFixed(3);
      }

      // 4. EMIT SPECTRAL AQUAMARINE SOULS
      if (closeT > 0.04 && !snapBurstFired) {
        snapBurstFired = true;
        cameraImpulse = 5.5;
        spawnSoulSurge(riftX, riftY, 10, true);
      }

      if (st.pendingHitBurst > 0) {
        st.pendingHitBurst = 0;
        cameraImpulse = Math.max(cameraImpulse, 3.2);
        spawnSoulSurge(riftX, riftY, 6, p > 0.42);
      }

      emitAccum += dt;
      if (closeT < 0.76 && emitAccum >= 0.036) {
        emitAccum = 0;
        spawnSoulSurge(riftX, riftY, 2, p > 0.38);
      }

      // 5. RENDER SPECTRAL SOULS IN ONE SINGLE ADDITIVE PASS (ZERO shadowBlur, ZERO save/restore)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (atlasImg && atlasImg.complete && atlasImg.naturalWidth > 0) {
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < POOL_SIZE; i++) {
          const sp = pool[i];
          if (!sp.active) continue;

          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sp.active = false;
            continue;
          }

          if (sp.suckToRift) {
            sp.vx += (riftX - sp.x) * 6.8 * dt;
            sp.vy += (riftY - sp.y) * 6.8 * dt;
          } else {
            sp.vx += Math.sin(elapsed * 10 + i) * 78 * dt;
          }

          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.rot += sp.vRot * dt;

          const t = sp.life / sp.maxLife;
          const fadeIn = t < 0.16 ? t / 0.16 : 1;
          const fadeOut = 1 - t * t;
          const alpha = sp.alphaPeak * fadeIn * fadeOut;
          if (alpha <= 0.01) continue;

          const drawSize = Math.max(12, sp.size * (0.76 + t * sp.grow));
          const half = drawSize * 0.5;
          const cos = Math.cos(sp.rot);
          const sin = Math.sin(sp.rot);

          ctx.globalAlpha = alpha;
          ctx.setTransform(cos, sin, -sin, cos, sp.x, sp.y);
          ctx.drawImage(
            atlasImg,
            sp.cellX,
            sp.cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -half,
            -half,
            drawSize,
            drawSize,
          );
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [isRiftSequenceActive]);

  const palette = config.palette;
  const npLv = Math.max(1, ultimateLevel);
  const overchargePct = Math.min(500, 100 + (npLv - 1) * 50);

  return (
    <div
      className="relative flex-1 w-full overflow-hidden select-none"
      style={{ contain: 'layout style paint' }}
    >
      {/* 1. COMBAT-STYLE BLACK SAND DESERT BACKGROUND (silky GPU transform parallax) */}
      <div
        className={`absolute inset-0 z-[1] transition-transform duration-700 ease-out will-change-transform ${
          phase === 'truename'
            ? 'scale-[1.08] translate-y-2'
            : phase === 'barrage'
              ? 'scale-[1.13] -translate-y-1'
              : phase === 'climax'
                ? 'scale-[1.17]'
                : 'scale-[1.03]'
        }`}
      >
        <img
          src={magorditoDesertBgJpg}
          alt="Desierto de arena negra de Magordito"
          referrerPolicy="no-referrer"
          decoding="async"
          className="w-full h-full object-cover"
        />

        {/* Eerie spectral aquamarine ground illumination when the breach opens */}
        {(phase === 'truename' || isRiftSequenceActive) && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 58% 74%, rgba(45,212,191,0.38) 0%, rgba(13,148,136,0.18) 44%, rgba(2,12,14,0.32) 100%)',
            }}
          />
        )}

        {/* Cinematic edge vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, transparent 42%, rgba(2,10,12,0.62) 100%)',
          }}
        />
      </div>

      {/* 2. ACT 1 (CUT-IN): SILKY PURE-CSS CROSS-FADED 2-POSE INTRO (STAND -> FIST SLAM CRACKING THE REAL RIFT, ZERO CAPSULES!) */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[52px] magordito-cutin-stage">
          <div className="absolute top-6 inset-x-0 text-center px-4 z-30">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#5eead4',
                textShadow: '0 2px 8px rgba(0,0,0,0.96)',
              }}
            >
              DESIERTO DE ARENA NEGRA · {config.npClassification}
            </div>
            <div
              className="mt-1 text-[23px] font-black italic tracking-wide leading-none"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#ccfbf1',
                textShadow: '0 0 14px #14b8a6, 0 2px 8px rgba(0,0,0,0.96)',
              }}
            >
              BUSTER · {config.epithet}
            </div>
          </div>

          {/* Synchronized 2-Pose Cross-Fade Rig (zero React state swap, 100% GPU compositor smooth!) */}
          <div className="relative w-[310px] h-[350px] flex items-end justify-center">
            {/* Real generated jagged aquamarine rift cracking open beneath his armored fist impact (NO capsule/pill shape!) */}
            <img
              src={magorditoRiftPng}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute -bottom-8 left-1/2 w-[310px] h-[160px] object-contain z-[5] pointer-events-none magordito-slam-crack"
            />

            {/* POSE 1: Towering calm menace -> smoothly dips & cross-fades into fist slam */}
            <img
              src={magorditoPoseStandPng}
              alt="Magordito en el desierto de arena negra"
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-0 z-10 w-[265px] h-[345px] object-contain magordito-stand-to-slam"
            />

            {/* POSE 2: Crouched crushing fist slam landing straight into the black sand */}
            <img
              src={magorditoPoseSlamPng}
              alt="Magordito golpeando el suelo con su puño acorazado"
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-0 z-20 w-[300px] h-[325px] object-contain magordito-slam-follow"
            />
          </div>
        </div>
      )}

      {/* 3. ACT 2 (TRUENAME): POSE 3 (CAST) — RISING SMOOTHLY AS THE AQUAMARINE BREACH WIDENS */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          {/* Glowing Aquamarine Ground Rift widening seamlessly from the fist-slam crack */}
          <div className="absolute left-1/2 bottom-[90px] z-[14] w-[350px] h-[205px] pointer-events-none magordito-rift-open">
            <img
              src={magorditoRiftPng}
              alt="Brecha espectral abriéndose en la arena negra"
              referrerPolicy="no-referrer"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>

          {/* POSE 3: Magordito rising & roaring to command the souls */}
          <div className="relative bottom-[126px] z-20 flex items-end justify-center magordito-cast-rise">
            <img
              src={magorditoPoseCastPng}
              alt="Magordito abriendo la brecha en el suelo"
              referrerPolicy="no-referrer"
              decoding="async"
              className="relative z-10 w-[275px] h-[325px] object-contain"
            />
          </div>

          {/* Unboxed FGO True Name Calligraphy Veil */}
          <div className="absolute inset-x-0 bottom-[16px] z-30 flex flex-col items-center text-center px-5 py-3 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(3,16,18,0.84) 18%, rgba(3,16,18,0.94) 50%, rgba(3,16,18,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #14b8a6 26%, #99f6e4 50%, #14b8a6 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#5eead4' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-white/80">{config.npClassification}</span>
            </div>
            <h2
              className="mt-1 text-[26px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                color: '#ccfbf1',
                textShadow: '0 2px 0 rgba(0,0,0,0.98), 0 0 16px rgba(45,212,191,0.9)',
              }}
            >
              {config.trueName}
            </h2>
            <div
              className="mt-1 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#99f6e4' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. ACT 3 (SMASHCUT): POSE 4 (EXTREME ANIME CLOSE-UP — BLAZING EYES & PUPPETEER HAND!) */}
      {phase === 'smashcut' && (
        <div className="relative z-30 w-full h-full flex items-end justify-center overflow-hidden fgo-smashcut-flash">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, #5eead4 0%, #0d9488 40%, #042f2e 76%, #020a0c 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                'repeating-linear-gradient(115deg, transparent 0px, transparent 14px, rgba(153,246,228,0.38) 16px, transparent 20px)',
            }}
          />
          <img
            src={magorditoPoseCloseupPng}
            alt="Primer plano de Magordito ordenando atrapar al enemigo"
            referrerPolicy="no-referrer"
            decoding="async"
            className="relative z-10 w-[395px] h-[440px] object-contain magordito-closeup-lunge"
          />
        </div>
      )}

      {/* 5. ACT 4 & 5 (BARRAGE & CLIMAX): FLUID CROSS-FADED 3-POSE SEQUENCE (CAST -> DRAG -> SEAL!) */}
      {isRiftSequenceActive && (
        <div
          ref={stageCameraRef}
          className="relative z-20 w-full h-full flex items-center justify-center will-change-transform"
        >
          {/* MAGORDITO FLUID 3-POSE RIG ON LEFT DUNE (continuous smoothstep cross-fades at 60fps) */}
          <div className="absolute -left-5 bottom-0 w-[235px] h-[290px] z-[28] pointer-events-none">
            <img
              ref={poseCastRef}
              src={magorditoPoseCastPng}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 1 }}
            />
            <img
              ref={poseDragRef}
              src={magorditoPoseDragPng}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
            <img
              ref={poseSealRef}
              src={magorditoPoseSealPng}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute inset-0 w-full h-full object-contain will-change-transform"
              style={{ opacity: 0 }}
            />
          </div>

          {/* GLOWING AQUAMARINE GROUND BREACH (WIDE OPEN -> VIOLENTLY SNAPS SHUT ON FIST CLENCH!) */}
          <div
            ref={riftRef}
            className="absolute right-[2%] bottom-[13%] z-[12] w-[305px] h-[195px] pointer-events-none will-change-transform"
            style={{ transformOrigin: '50% 54%' }}
          >
            <img
              src={magorditoRiftPng}
              alt="Brecha espectral en la arena negra"
              referrerPolicy="no-referrer"
              decoding="async"
              className="w-full h-full object-contain"
            />
          </div>

          {/* RIFT-LIP CLIPPING PORTAL: ENEMY + 4 STAGGERED SKELETAL HANDS RISE OUT OF & SINK CLEANLY INSIDE THE BREACH! */}
          <div
            className="absolute right-[3%] z-[20] w-[285px] h-[320px] overflow-hidden pointer-events-none flex items-end justify-center"
            style={{ bottom: 'calc(13% + 86px)' }}
          >
            <img
              ref={hand2Ref}
              src={magorditoHand2Png}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-[6px] left-[30%] w-[112px] h-[155px] object-contain z-[10] will-change-transform"
              style={{
                transform: 'translate3d(-10px, 230px, 0)',
                mixBlendMode: 'screen',
              }}
            />

            {targetEnemySpriteUrl && (
              <div
                ref={enemyRef}
                className="relative z-[20] mb-[18px] w-[178px] h-[178px] flex items-center justify-center will-change-transform"
              >
                <img
                  src={targetEnemySpriteUrl}
                  alt={targetEnemyName || 'Enemigo'}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <img
              ref={hand0Ref}
              src={magorditoHand0Png}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-[18px] left-[4%] w-[132px] h-[145px] object-contain z-[30] will-change-transform"
              style={{
                transform: 'translate3d(-68px, 215px, 0)',
                mixBlendMode: 'screen',
              }}
            />

            <img
              ref={hand1Ref}
              src={magorditoHand1Png}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-[20px] right-[4%] w-[132px] h-[145px] object-contain z-[30] will-change-transform"
              style={{
                transform: 'translate3d(68px, 225px, 0)',
                mixBlendMode: 'screen',
              }}
            />

            <img
              ref={hand3Ref}
              src={magorditoHand3Png}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-[4px] right-[24%] w-[112px] h-[155px] object-contain z-[32] will-change-transform"
              style={{
                transform: 'translate3d(14px, 240px, 0)',
                mixBlendMode: 'screen',
              }}
            />
          </div>

          {/* 60FPS ADDITIVE SPECTRAL AQUAMARINE SOULS CANVAS */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-[34] pointer-events-none"
            aria-hidden="true"
          />

          {/* Floating hit pop near the rift */}
          {hitCount > 0 && lastHitDamage > 0 && (
            <div
              key={`magordito-hit-pop-${hitCount}`}
              className="absolute z-40 pointer-events-none fgo-hit-punch"
              style={{
                top: `${26 + ((hitCount * 15) % 24)}%`,
                right: `${16 + ((hitCount * 19) % 22)}%`,
              }}
            >
              <span
                className="block text-[30px] leading-none font-black italic tabular-nums"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#ccfbf1',
                  textShadow:
                    '0 2px 0 rgba(0,0,0,0.98), 0 0 12px rgba(45,212,191,0.95)',
                }}
              >
                {lastHitDamage.toLocaleString('es-ES')}
              </span>
            </div>
          )}

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`magordito-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[36px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#ccfbf1',
                    textShadow: '0 2px 0 rgba(0,0,0,0.95), 0 0 12px rgba(45,212,191,0.9)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#ccfbf1',
                    textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                  }}
                >
                  {hitCount === 1 ? 'HIT' : 'HITS'}
                </span>
              </div>

              <div
                className="ml-auto w-[142px] h-[2px] my-1 -skew-x-12"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 35%, #99f6e4 100%)`,
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                TOTAL DAMAGE
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#ccfbf1',
                  textShadow: '0 2px 0 rgba(0,0,0,0.98), 0 0 12px rgba(45,212,191,0.9)',
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: '#5eead4' }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
