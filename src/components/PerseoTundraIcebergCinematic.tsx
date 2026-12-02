import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import perseoTundraBgJpg from '../assets/images/perseo_tundra_bg_1795853175461.jpg';
import perseoIcebergPng from '../assets/images/perseo_ult_iceberg.webp';
import perseoPoseStandPng from '../assets/images/perseo_ult_pose_stand.webp';
import perseoPoseRaisePng from '../assets/images/perseo_ult_pose_raise.webp';
import perseoPoseDropPng from '../assets/images/perseo_ult_pose_drop.webp';
import perseoReentryBowshockPng from '../assets/images/perseo_ult_reentry_bowshock.webp';
import perseoFireVfxAtlasPng from '../assets/images/perseo_ult_fire_vfx_atlas.webp';
import vfxPerseoSpikesPng from '../assets/images/vfx_np_perseo.webp';

interface PerseoTundraIcebergCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  totalHits: number;
  damageTally: number;
  finalTotalDamage: number;
  lastHitDamage: number;
  isOverkill: boolean;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface FireVfxParticle {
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
  spin: number;
  angleOffset: number;
}

const POOL_SIZE = 44;
const ATLAS_CELL = 128; // 384x384 3x3 sprite atlas -> 128px per cell
const SPRITE_TAIL_OFFSET = Math.PI * 0.25; // Natural flame tail in atlas points at -45deg (top-right)

const PRELOAD_URLS = [
  perseoTundraBgJpg,
  perseoIcebergPng,
  perseoPoseStandPng,
  perseoPoseRaisePng,
  perseoPoseDropPng,
  perseoReentryBowshockPng,
  perseoFireVfxAtlasPng,
  vfxPerseoSpikesPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Lightweight GPU-only Giant Iceberg + AAA Generated Fire Bow-Shock VFX Prop.
 * Zero CSS filter: drop-shadow() chains and zero SVG paths so 60fps transforms never stutter.
 */
const GiantIcebergProp: React.FC<{
  showReentryFire: boolean;
}> = React.memo(({ showReentryFire }) => (
  <div className="relative w-[290px] h-[360px] select-none pointer-events-none flex items-center justify-center">
    {/* Soft zero-cost radial glow backing (replaces expensive drop-shadow filter) */}
    <div
      className="absolute inset-4 rounded-full pointer-events-none"
      style={{
        background: showReentryFire
          ? 'radial-gradient(circle at 50% 62%, rgba(251,146,60,0.48) 0%, rgba(234,88,12,0.22) 48%, transparent 72%)'
          : 'radial-gradient(circle at 50% 50%, rgba(34,211,238,0.34) 0%, rgba(14,165,233,0.12) 48%, transparent 72%)',
      }}
    />

    {/* Generated Isolated Giant Iceberg Sprite */}
    <img
      src={perseoIcebergPng}
      alt="Iceberg gigante de Perseo"
      referrerPolicy="no-referrer"
      decoding="async"
      className="relative z-10 w-[262px] h-[338px] object-contain"
    />

    {/* Generated AAA Atmospheric Re-Entry Bow-Shock Fire VFX Shield */}
    {showReentryFire && (
      <img
        src={perseoReentryBowshockPng}
        alt=""
        referrerPolicy="no-referrer"
        decoding="async"
        className="absolute -inset-6 z-20 w-[calc(100%+48px)] h-[calc(100%+48px)] object-contain perseo-reentry-flicker"
        style={{ mixBlendMode: 'screen' }}
      />
    )}
  </div>
));
GiantIcebergProp.displayName = 'GiantIcebergProp';

/**
 * High-Performance Bespoke Frozen Tundra + Giant Floating Iceberg + Atmospheric Re-Entry Fire VFX Ultimate for Perseo.
 *
 * Performance Architecture (locked 60fps, zero lag):
 *  - Zero ice/snow/cartoon bezier particle clutter; ONLY generated AAA Fire VFX particles for atmospheric re-entry.
 *  - Zero ctx.shadowBlur, zero per-particle createLinearGradient, zero ctx.save()/restore(), zero CSS drop-shadow filters.
 *  - Canvas rAF loop mounts & runs ONLY during the active atmospheric re-entry phases ('barrage' & 'climax').
 *  - Single 384x384 3x3 fire VFX sprite atlas drawn via additive ('lighter') blending with a 44-slot zero-GC object pool at 1x resolution.
 */
export const PerseoTundraIcebergCinematic: React.FC<PerseoTundraIcebergCinematicProps> = ({
  phase,
  config,
  ultimateLevel,
  hitCount,
  totalHits,
  damageTally,
  finalTotalDamage,
  lastHitDamage,
  isOverkill,
  targetEnemySpriteUrl,
  targetEnemyName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const icebergWrapperRef = useRef<HTMLDivElement | null>(null);
  const groundShadowRef = useRef<HTMLDivElement | null>(null);
  const fireAtlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    phaseEnteredAt: performance.now(),
    pendingHitBurst: 0,
  });

  // Pre-decode every Perseo sprite once on mount so phase transitions never stutter decoding PNGs
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === perseoFireVfxAtlasPng) {
        fireAtlasRef.current = img;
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

  const isReentryActive = phase === 'barrage' || phase === 'climax';

  // Ultra-fast 60fps Object-Pooled AAA Fire VFX Atmospheric Re-Entry Engine (ONLY active during barrage & climax)
  useEffect(() => {
    if (!isReentryActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let atlasImg = fireAtlasRef.current;
    if (!atlasImg) {
      atlasImg = new Image();
      atlasImg.decoding = 'async';
      atlasImg.src = perseoFireVfxAtlasPng;
      fireAtlasRef.current = atlasImg;
    }

    // Pre-allocated zero-GC particle pool
    const pool: FireVfxParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 64,
      grow: 0.45,
      life: 0,
      maxLife: 0.35,
      cellX: 0,
      cellY: 0,
      alphaPeak: 0.95,
      spin: 0,
      angleOffset: 0,
    }));
    let poolCursor = 0;

    const spawnFireParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      alphaPeak: number,
      grow = 0.55,
      preferredSpark = false,
    ) => {
      // Pick next inactive slot or overwrite oldest round-robin (O(1), zero allocation)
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

      // Cell 4 (row 1, col 1) is the crisp supersonic spark-ember streak; others are roaring flame plumes
      const cellIdx = preferredSpark
        ? 4
        : Math.random() < 0.2
          ? 4
          : Math.floor(Math.random() * 9);

      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = vx;
      slot.vy = vy;
      slot.size = size;
      slot.grow = grow;
      slot.life = 0;
      slot.maxLife = maxLife;
      slot.cellX = (cellIdx % 3) * ATLAS_CELL;
      slot.cellY = Math.floor(cellIdx / 3) * ATLAS_CELL;
      slot.alphaPeak = alphaPeak;
      slot.spin = rand(-0.6, 0.6);
      slot.angleOffset = rand(-0.14, 0.14);
    };

    const spawnImpactFireBurst = (cx: number, cy: number, heavy: boolean) => {
      const count = heavy ? 16 : 7;
      for (let i = 0; i < count; i++) {
        const ang = rand(-Math.PI * 0.95, -Math.PI * 0.05);
        const spd = rand(heavy ? 220 : 150, heavy ? 540 : 380);
        spawnFireParticle(
          cx + rand(-55, 55),
          cy + rand(-24, 24),
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 60,
          rand(heavy ? 76 : 54, heavy ? 132 : 96),
          rand(0.28, heavy ? 0.56 : 0.42),
          heavy ? 1.0 : 0.9,
          0.75,
          i % 4 === 0,
        );
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastMs = performance.now();
    let elapsed = 0;
    let emitAccum = 0;

    // Lock canvas resolution to 1x CSS pixels — soft additive fire looks identical at 1/4th the GPU fill cost!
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

      // 1. Drive Iceberg Plunge Trajectory & Ground Shadow via pure GPU transform3d
      const icebergEl = icebergWrapperRef.current;
      const shadowEl = groundShadowRef.current;
      let noseX = w * 0.54;
      let noseY = h * 0.3;
      let currentScale = 1;

      if (curPhase === 'barrage') {
        const p = Math.min(1, phaseAge / 0.86);
        const accel = p * p * (1.85 - 0.85 * p);
        const xShift = -14 + accel * 46;
        const yPx = -120 + accel * (h * 0.56);
        currentScale = 0.76 + accel * 0.6;
        const jitterX = Math.sin(elapsed * 64) * (2 + accel * 4.5);
        const jitterY = Math.cos(elapsed * 52) * (1.2 + accel * 3);

        if (icebergEl) {
          icebergEl.style.transform = `translate3d(calc(-50% + ${(xShift + jitterX).toFixed(1)}px), ${(yPx + jitterY).toFixed(1)}px, 0) rotate(${(-7 + accel * 4).toFixed(1)}deg) scale(${currentScale.toFixed(3)})`;
          icebergEl.style.opacity = '1';
        }
        if (shadowEl) {
          shadowEl.style.transform = `translate3d(-50%, 0, 0) scale(${(0.9 + p * 0.8).toFixed(3)})`;
          shadowEl.style.opacity = `${(0.62 + p * 0.32).toFixed(3)}`;
        }
        noseX = w * 0.5 + xShift;
        noseY = Math.min(h * 0.76, 180 + yPx + 145 * currentScale);
      } else if (curPhase === 'climax') {
        const p = Math.min(1, phaseAge / 0.34);
        const yPx = h * 0.42 + p * 22;
        currentScale = 1.36 + p * 0.14;
        if (icebergEl) {
          icebergEl.style.transform = `translate3d(calc(-50% + 32px), ${yPx.toFixed(1)}px, 0) rotate(-3deg) scale(${currentScale.toFixed(3)})`;
          icebergEl.style.opacity = `${Math.max(0.2, 1 - p * 0.7).toFixed(3)}`;
        }
        noseX = w * 0.56;
        noseY = h * 0.62;
      }

      // 2. Emit Atmospheric Re-Entry Fire VFX Particles streaming off the plunging iceberg's bow-shock & flanks
      if (st.pendingHitBurst > 0) {
        st.pendingHitBurst = 0;
        spawnImpactFireBurst(w * 0.56, h * 0.58, curPhase === 'climax');
      }

      emitAccum += dt;
      if (curPhase === 'barrage' && emitAccum >= 0.026) {
        emitAccum = 0;
        const spreadX = 86 * currentScale;

        // Twin flank bow-shock fire plumes tearing upward past the iceberg edges
        for (let k = 0; k < 2; k++) {
          const flank = k === 0 ? -1 : 1;
          const arcRatio = rand(0.18, 1.0);
          const spawnX = noseX + flank * spreadX * arcRatio + rand(-14, 14);
          const spawnY = noseY - arcRatio * arcRatio * 68 * currentScale + rand(-12, 16);
          const vx = flank * rand(55, 195) + rand(-25, 25);
          const vy = -rand(380, 760);
          spawnFireParticle(
            spawnX,
            spawnY,
            vx,
            vy,
            rand(56, 108) * (0.8 + currentScale * 0.25),
            rand(0.24, 0.44),
            rand(0.82, 1.0),
            0.55,
            false,
          );
        }

        // Supersonic incandescent ember/spark streak peeling off the leading edge
        if (Math.random() < 0.72) {
          const side = rand(-1, 1);
          spawnFireParticle(
            noseX + side * spreadX * 0.9,
            noseY + rand(-34, 10),
            side * rand(80, 210),
            -rand(540, 960),
            rand(48, 86),
            rand(0.22, 0.36),
            0.95,
            0.35,
            true,
          );
        }
      } else if (curPhase === 'climax' && emitAccum >= 0.055) {
        emitAccum = 0;
        spawnImpactFireBurst(w * 0.56 + rand(-28, 28), h * 0.6 + rand(-16, 16), false);
      }

      // 3. Render Fire VFX Particle Pool in ONE fast additive pass (ZERO shadowBlur, ZERO save/restore)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (atlasImg && atlasImg.complete && atlasImg.naturalWidth > 0) {
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < POOL_SIZE; i++) {
          const p = pool[i];
          if (!p.active) continue;

          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          // Aerodynamic drag slows trailing embers smoothly
          const drag = 1 - 1.35 * dt;
          p.vx *= drag;
          p.vy *= drag;

          const t = p.life / p.maxLife;
          // Fast bright ignition -> smooth fiery fade
          const fadeIn = t < 0.16 ? t / 0.16 : 1;
          const fadeOut = 1 - t * t;
          const alpha = p.alphaPeak * fadeIn * fadeOut;
          if (alpha <= 0.01) continue;

          const drawSize = p.size * (0.72 + t * p.grow);
          const half = drawSize * 0.5;
          const rot = Math.atan2(p.vy, p.vx) + SPRITE_TAIL_OFFSET + p.angleOffset + p.spin * p.life;
          const cos = Math.cos(rot);
          const sin = Math.sin(rot);

          ctx.globalAlpha = alpha;
          ctx.setTransform(cos, sin, -sin, cos, p.x, p.y);
          ctx.drawImage(
            atlasImg,
            p.cellX,
            p.cellY,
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
  }, [isReentryActive]);

  const palette = config.palette;
  const npLv = Math.max(1, ultimateLevel);
  const overchargePct = Math.min(500, 100 + (npLv - 1) * 50);

  return (
    <div
      className="relative flex-1 w-full overflow-hidden select-none"
      style={{ contain: 'layout style paint' }}
    >
      {/* 1. COMBAT-STYLE FROZEN TUNDRA BACKGROUND (zero CSS filter cost, pure GPU transform parallax) */}
      <div
        className={`absolute inset-0 z-[1] transition-transform duration-700 ease-out will-change-transform ${
          phase === 'truename'
            ? 'scale-[1.07] translate-y-2'
            : phase === 'barrage'
              ? 'scale-[1.11] -translate-y-2'
              : phase === 'climax'
                ? 'scale-[1.16]'
                : 'scale-[1.02]'
        }`}
      >
        <img
          src={perseoTundraBgJpg}
          alt="Tundra helada de Perseo"
          referrerPolicy="no-referrer"
          decoding="async"
          className="w-full h-full object-cover"
        />

        {/* Atmospheric Fiery Orange-Amber Re-Entry Sky Glow during Iceberg Plunge */}
        {isReentryActive && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 56% 30%, rgba(251,146,60,0.46) 0%, rgba(234,88,12,0.22) 44%, rgba(6,18,38,0.24) 100%)',
            }}
          />
        )}

        {/* Soft cinematic edge vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, transparent 44%, rgba(2,8,20,0.56) 100%)',
          }}
        />

        {/* Growing Colossal Iceberg Shadow on the Tundra Plain */}
        {phase === 'truename' && (
          <div
            className="absolute left-[54%] bottom-[15%] w-[260px] h-[68px] rounded-full pointer-events-none perseo-shadow-grow"
            style={{
              background:
                'radial-gradient(ellipse, rgba(2,10,24,0.82) 0%, rgba(2,10,24,0.48) 55%, transparent 76%)',
            }}
          />
        )}
        {phase === 'barrage' && (
          <div
            ref={groundShadowRef}
            className="absolute left-[54%] bottom-[15%] w-[270px] h-[72px] rounded-full pointer-events-none will-change-transform"
            style={{
              background:
                'radial-gradient(ellipse, rgba(234,88,12,0.54) 0%, rgba(4,12,26,0.86) 54%, transparent 76%)',
              transform: 'translate3d(-50%, 0, 0) scale(0.9)',
              opacity: 0.62,
            }}
          />
        )}
      </div>

      {/* 2. ACT 1 (CUT-IN): PERSEO STANDING SOLO IN THE FROZEN TUNDRA (Pose 1) */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[66px]">
          <div className="absolute top-6 inset-x-0 text-center px-4 z-30">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: palette.secondary,
                textShadow: '0 2px 8px rgba(0,0,0,0.95)',
              }}
            >
              TUNDRA DEL CERO ABSOLUTO · {config.npClassification}
            </div>
            <div
              className="mt-1 text-[23px] font-black italic tracking-wide leading-none"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: palette.accent,
                textShadow: `0 0 14px ${palette.primary}, 0 2px 8px rgba(0,0,0,0.96)`,
              }}
            >
              QUICK · {config.epithet}
            </div>
          </div>

          <div className="relative flex items-end justify-center perseo-solo-zoom">
            <div
              className="absolute bottom-2 w-[210px] h-[48px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(34,211,238,0.5) 0%, rgba(2,132,199,0.2) 52%, transparent 74%)',
              }}
            />
            <img
              src={perseoPoseStandPng}
              alt="Perseo solo en la tundra helada"
              referrerPolicy="no-referrer"
              decoding="async"
              className="relative z-10 w-[235px] h-[325px] object-contain"
            />
          </div>
        </div>
      )}

      {/* 3. ACT 2 (TRUENAME): PERSEO RAISES HIS HAND (Pose 2) -> GIANT ICEBERG FLOATS ABOVE */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-between">
          {/* Pure GPU CSS Animated Floating Giant Iceberg (0 JS loop cost!) */}
          <div className="absolute left-1/2 top-[1%] z-20 pointer-events-none perseo-iceberg-summon">
            <GiantIcebergProp showReentryFire={false} />
          </div>

          {/* PERSEO POSE 2: RAISING HIS HAND HIGH TOWARD THE SKY */}
          <div className="absolute bottom-[98px] left-1/2 z-20 flex items-end justify-center perseo-raise-pose">
            <div
              className="absolute bottom-1 w-[230px] h-[52px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(56,189,248,0.6) 0%, rgba(14,165,233,0.24) 54%, transparent 74%)',
              }}
            />
            <img
              src={perseoPoseRaisePng}
              alt="Perseo levanta la mano invocando el iceberg gigante"
              referrerPolicy="no-referrer"
              decoding="async"
              className="relative z-10 w-[250px] h-[290px] object-contain"
            />
          </div>

          {/* Unboxed FGO True Name Calligraphy Veil */}
          <div className="absolute inset-x-0 bottom-[16px] z-30 flex flex-col items-center text-center px-5 py-3 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(2,8,20,0.82) 18%, rgba(2,8,20,0.92) 50%, rgba(2,8,20,0.82) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 28%, ${palette.secondary} 50%, ${palette.primary} 72%, transparent 100%)`,
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: palette.secondary }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-white/80">{config.npClassification}</span>
            </div>
            <h2
              className="mt-1 text-[26px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                color: palette.accent,
                textShadow: `0 2px 0 rgba(0,0,0,0.98), 0 0 16px ${palette.glowRgba}`,
              }}
            >
              {config.trueName}
            </h2>
            <div
              className="mt-1 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: palette.accent }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. ACT 3 (SMASHCUT): PERSEO SLAMS HIS HAND SHARPLY DOWNWARD (Pose 3) */}
      {phase === 'smashcut' && (
        <div className="relative z-30 w-full h-full flex items-center justify-center overflow-hidden fgo-smashcut-flash">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, #67e8f9 0%, #0284c7 46%, #082f49 82%, #020617 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                'repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(207,250,254,0.38) 16px, transparent 20px)',
            }}
          />
          <img
            src={perseoPoseDropPng}
            alt="Perseo baja la mano ordenando caer al iceberg"
            referrerPolicy="no-referrer"
            decoding="async"
            className="relative z-10 w-[345px] h-[410px] object-contain perseo-hand-drop-slam"
          />
          <div
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0) 15%, rgba(103,232,249,0.35) 58%, rgba(251,146,60,0.38) 100%)',
            }}
          />
        </div>
      )}

      {/* 5. ACT 4 & 5 (BARRAGE & CLIMAX): GIANT ICEBERG PLUNGING WITH AAA FIRE VFX RE-ENTRY */}
      {isReentryActive && (
        <div
          className={`relative z-20 w-full h-full flex items-center justify-center ${
            phase === 'climax' ? 'perseo-impact-quake' : ''
          }`}
        >
          {/* PERSEO POSE 3 HELD ON LEFT TUNDRA RIDGE COMMANDING THE DROP */}
          <img
            src={perseoPoseDropPng}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            className="absolute -left-5 bottom-1 w-[205px] h-[250px] object-contain z-20 pointer-events-none perseo-drop-hold"
          />

          {/* TARGET ENEMY RECOILING ON THE TUNDRA BELOW THE FALLING ICEBERG */}
          {targetEnemySpriteUrl && (
            <div
              key={`perseo-enemy-recoil-${hitCount}`}
              className="absolute right-[10%] bottom-[16%] z-10 w-[205px] h-[205px] flex items-center justify-center fgo-enemy-flinch"
            >
              <img
                src={targetEnemySpriteUrl}
                alt={targetEnemyName || 'Enemigo'}
                referrerPolicy="no-referrer"
                decoding="async"
                className="relative w-full h-full object-contain"
              />
              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`perseo-hit-pop-${hitCount}`}
                  className="absolute z-40 pointer-events-none fgo-hit-punch"
                  style={{
                    top: `${12 + ((hitCount * 17) % 34)}%`,
                    left: `${12 + ((hitCount * 23) % 42)}%`,
                  }}
                >
                  <span
                    className="block text-[30px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: '#ecfeff',
                      textShadow:
                        '0 2px 0 rgba(0,0,0,0.98), 0 0 12px rgba(34,211,238,0.95)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* COLOSSAL GENERATED ICEBERG WRAPPED IN AAA FIRE BOW-SHOCK RE-ENTRY VFX */}
          <div
            ref={icebergWrapperRef}
            className="absolute left-1/2 top-0 z-30 pointer-events-none will-change-transform"
            style={{ transform: 'translate3d(-50%, -120px, 0) scale(0.76)' }}
          >
            <GiantIcebergProp showReentryFire />
          </div>

          {/* CLIMAX IMPACT ERUPTION AT GROUND ZERO (underneath full-screen white impact flash) */}
          {phase === 'climax' && (
            <img
              src={vfxPerseoSpikesPng}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              className="absolute bottom-[4%] left-1/2 w-[380px] h-[340px] object-contain z-30 pointer-events-none perseo-climax-spikes"
            />
          )}

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`perseo-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[36px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: palette.accent,
                    textShadow: `0 2px 0 rgba(0,0,0,0.95), 0 0 12px ${palette.glowRgba}`,
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: palette.accent,
                    textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                  }}
                >
                  {hitCount === 1 ? 'HIT' : 'HITS'}
                </span>
              </div>

              <div
                className="ml-auto w-[142px] h-[2px] my-1 -skew-x-12"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 35%, ${palette.secondary} 100%)`,
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/75">
                TOTAL DAMAGE
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: palette.accent,
                  textShadow: `0 2px 0 rgba(0,0,0,0.98), 0 0 12px ${palette.glowRgba}`,
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: palette.secondary }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. ACT 6 (TOTAL): AFTERMATH + TOTAL DAMAGE */}
      {phase === 'total' && (
        <div className="relative z-30 w-full h-full flex flex-col items-center justify-center text-center px-6 fgo-total-reveal">
          <img
            src={vfxPerseoSpikesPng}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            className="absolute bottom-[-18px] left-1/2 -translate-x-1/2 w-[360px] h-[280px] object-contain opacity-65 pointer-events-none"
          />

          <div
            className="absolute w-[310px] h-[310px] rounded-full -z-10 opacity-85"
            style={{
              background: `radial-gradient(circle, ${palette.primary}66 0%, ${palette.deep}52 48%, transparent 72%)`,
            }}
          />

          {isOverkill && (
            <div
              className="mb-1 text-[16px] font-black italic tracking-[0.26em] uppercase"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#fca5a5',
                textShadow:
                  '0 2px 0 #7f1d1d, 0 0 16px rgba(239,68,68,0.95)',
              }}
            >
              OVERKILL
            </div>
          )}

          <div
            className="text-[11px] font-bold tracking-[0.32em] uppercase"
            style={{ color: palette.secondary }}
          >
            {config.trueName}
          </div>

          <div
            className="w-[210px] h-[2px] my-2"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 25%, ${palette.secondary} 50%, ${palette.primary} 75%, transparent 100%)`,
            }}
          />

          <div
            className="text-[10px] font-bold tracking-[0.28em] uppercase"
            style={{ color: palette.accent }}
          >
            TOTAL DAMAGE · {totalHits} HITS
          </div>
          <div
            className="text-[54px] leading-none font-black italic tabular-nums mt-1"
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              color: palette.accent,
              textShadow: `0 3px 0 rgba(0,0,0,0.98), 0 0 22px ${palette.glowRgba}`,
            }}
          >
            {finalTotalDamage.toLocaleString('es-ES')}
          </div>
        </div>
      )}

      {/* 7. ZERO-LAG ADDITIVE FIRE VFX RE-ENTRY PARTICLE CANVAS (mounted ONLY during barrage/climax) */}
      {isReentryActive && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-[36] pointer-events-none"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
