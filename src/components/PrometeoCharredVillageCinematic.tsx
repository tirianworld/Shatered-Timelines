import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';

import prometeoVillageBgJpg from '../assets/images/prometeo_charred_village_bg_1795856509132.jpg';
import prometeoPoseStandPng from '../assets/images/prometeo_ult_pose_stand.webp';
import prometeoPoseSnapPng from '../assets/images/prometeo_ult_pose_snap.webp';
import prometeoPoseAfterPng from '../assets/images/prometeo_ult_pose_after.webp';
import prometeoExplosionPng from '../assets/images/prometeo_ult_explosion.webp';
import prometeoFireAtlasPng from '../assets/images/prometeo_ult_fire_atlas.webp';
import prometeoSnapSparkPng from '../assets/images/prometeo_ult_snap_spark.webp';

interface PrometeoCharredVillageCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

interface BlastFireParticle {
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
}

const POOL_SIZE = 40;
const ATLAS_CELL = 128; // 384x384 3x3 sprite atlas -> 128px per cell

const PRELOAD_URLS = [
  prometeoVillageBgJpg,
  prometeoPoseStandPng,
  prometeoPoseSnapPng,
  prometeoPoseAfterPng,
  prometeoExplosionPng,
  prometeoFireAtlasPng,
  prometeoSnapSparkPng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Bespoke High-Performance Charred Village + Finger Snap + Colossal Background Fire Explosion Ultimate for Prometeo.
 *
 * Choreography:
 *  - cutin:    Prometeo standing solo in the scorched medieval village (prometeo_ult_pose_stand.png)
 *  - truename: Prometeo raises his hand poised to SNAP his fingers with an igniting spark (prometeo_ult_pose_snap.png)
 *  - smashcut: Extreme anime close-up on the finger snap with blinding golden ignition flare
 *  - barrage:  Colossal fire explosion erupts violently BEHIND Prometeo (prometeo_ult_explosion.png + 60fps additive fire VFX particles)
 *              while Prometeo stands coolly in the foreground post-snap with his coat whipping forward (prometeo_ult_pose_after.png)
 *  - climax/total: Handled seamlessly by the full-screen pure white impact flash showing total damage -> fading back to normal combat.
 *
 * Performance:
 *  - Zero ctx.shadowBlur, zero createLinearGradient per frame, zero CSS filter: drop-shadow() on animated sprites.
 *  - Pre-decoded lightweight sprites + 40-slot zero-GC particle pool on a 1x canvas active ONLY during barrage/climax.
 */
export const PrometeoCharredVillageCinematic: React.FC<PrometeoCharredVillageCinematicProps> = ({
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
  const explosionRef = useRef<HTMLDivElement | null>(null);
  const atlasRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    phase,
    hitCount,
    phaseEnteredAt: performance.now(),
    pendingHitBurst: 0,
  });

  // Pre-decode all Prometeo sprites once on mount to prevent any phase-switch decode stutter
  useEffect(() => {
    PRELOAD_URLS.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === prometeoFireAtlasPng) {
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

  const isExplosionActive = phase === 'barrage' || phase === 'climax';

  // Ultra-Fast 60FPS Additive Fire Explosion VFX Engine (mounts & runs ONLY during barrage & climax)
  useEffect(() => {
    if (!isExplosionActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let atlasImg = atlasRef.current;
    if (!atlasImg) {
      atlasImg = new Image();
      atlasImg.decoding = 'async';
      atlasImg.src = prometeoFireAtlasPng;
      atlasRef.current = atlasImg;
    }

    const pool: BlastFireParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 90,
      grow: 0.9,
      life: 0,
      maxLife: 0.45,
      cellX: 0,
      cellY: 0,
      alphaPeak: 0.95,
      rot: 0,
      vRot: 0,
    }));
    let poolCursor = 0;

    const spawnBlastParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      alphaPeak: number,
      grow: number,
      preferredCell?: number,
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

      const cellIdx =
        preferredCell !== undefined ? preferredCell : Math.floor(Math.random() * 9);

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
      slot.rot = rand(0, Math.PI * 2);
      slot.vRot = rand(-2.8, 2.8);
    };

    const spawnDetonationWave = (cx: number, cy: number, intense: boolean) => {
      // Central shockwave ring (cell 8) + blazing starburst (cell 2)
      spawnBlastParticle(cx, cy, 0, -25, intense ? 175 : 130, 0.36, 0.96, 1.25, 8);
      spawnBlastParticle(cx + rand(-25, 25), cy + rand(-20, 20), 0, -40, intense ? 150 : 110, 0.28, 1.0, 0.95, 2);

      // Radial billowing fireballs & flame bursts erupting outward behind Prometeo
      const count = intense ? 10 : 6;
      for (let i = 0; i < count; i++) {
        const ang = rand(-Math.PI * 0.96, -Math.PI * 0.04);
        const spd = rand(intense ? 170 : 115, intense ? 420 : 300);
        // Prefer explosive fireball & flame cells (0, 1, 3, 4, 5, 7)
        const cells = [0, 1, 3, 4, 5, 6, 7];
        const cell = cells[Math.floor(Math.random() * cells.length)];
        spawnBlastParticle(
          cx + rand(-48, 48),
          cy + rand(-34, 24),
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 55,
          rand(intense ? 82 : 64, intense ? 142 : 112),
          rand(0.32, intense ? 0.62 : 0.5),
          rand(0.84, 1.0),
          0.95,
          cell,
        );
      }
    };

    let rafId = 0;
    let disposed = false;
    let lastMs = performance.now();
    let elapsed = 0;
    let emitAccum = 0;
    let initialBoomFired = false;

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

      // Explosion epicenter sits right behind Prometeo in the village street
      const epiX = w * 0.5;
      const epiY = h * 0.52;

      if (!initialBoomFired) {
        initialBoomFired = true;
        spawnDetonationWave(epiX, epiY, true);
      }

      // 1. Animate the colossal background explosion mushroom pillar erupting upward behind Prometeo
      const expEl = explosionRef.current;
      if (expEl) {
        const p = Math.min(1, phaseAge / 0.82);
        const easeOut = 1 - Math.pow(1 - p, 3);
        const scale = curPhase === 'climax' ? 1.44 + Math.min(0.2, phaseAge * 0.6) : 0.24 + easeOut * 1.16;
        const yRise = 72 - easeOut * 88;
        const shakeX = Math.sin(elapsed * 58) * (curPhase === 'climax' ? 5 : 3);
        const shakeY = Math.cos(elapsed * 46) * (curPhase === 'climax' ? 4 : 2);
        expEl.style.transform = `translate3d(calc(-50% + ${shakeX.toFixed(1)}px), ${(yRise + shakeY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        expEl.style.opacity = `${Math.min(1, p * 4.5).toFixed(3)}`;
      }

      // 2. Emit continuous roaring fireballs & blast waves behind Prometeo
      if (st.pendingHitBurst > 0) {
        st.pendingHitBurst = 0;
        spawnDetonationWave(epiX + rand(-36, 36), epiY + rand(-28, 20), curPhase === 'climax');
      }

      emitAccum += dt;
      if (emitAccum >= 0.036) {
        emitAccum = 0;
        const side = Math.random() < 0.5 ? -1 : 1;
        const spawnX = epiX + side * rand(18, 125);
        const spawnY = epiY + rand(-75, 45);
        spawnBlastParticle(
          spawnX,
          spawnY,
          side * rand(80, 240),
          -rand(140, 360),
          rand(68, 122),
          rand(0.32, 0.54),
          rand(0.8, 0.98),
          0.85,
        );
      }

      // 3. Single additive draw pass (ZERO shadowBlur, ZERO save/restore)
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
          const drag = 1 - 1.6 * dt;
          p.vx *= drag;
          p.vy *= drag;
          p.rot += p.vRot * dt;

          const t = p.life / p.maxLife;
          const fadeIn = t < 0.14 ? t / 0.14 : 1;
          const fadeOut = 1 - t * t;
          const alpha = p.alphaPeak * fadeIn * fadeOut;
          if (alpha <= 0.01) continue;

          const drawSize = p.size * (0.68 + t * p.grow);
          const half = drawSize * 0.5;
          const cos = Math.cos(p.rot);
          const sin = Math.sin(p.rot);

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
  }, [isExplosionActive]);

  const palette = config.palette;
  const npLv = Math.max(1, ultimateLevel);
  const overchargePct = Math.min(500, 100 + (npLv - 1) * 50);

  return (
    <div
      className="relative flex-1 w-full overflow-hidden select-none"
      style={{ contain: 'layout style paint' }}
    >
      {/* 1. COMBAT-STYLE CHARRED VILLAGE BACKGROUND (pure GPU transform parallax, zero CSS filter cost) */}
      <div
        className={`absolute inset-0 z-[1] transition-transform duration-700 ease-out will-change-transform ${
          phase === 'truename'
            ? 'scale-[1.08] translate-y-2'
            : phase === 'barrage'
              ? 'scale-[1.13] -translate-y-1'
              : phase === 'climax'
                ? 'scale-[1.18]'
                : 'scale-[1.02]'
        }`}
      >
        <img
          src={prometeoVillageBgJpg}
          alt="Aldea carbonizada de Prometeo"
          referrerPolicy="no-referrer"
          decoding="async"
          className="w-full h-full object-cover"
        />

        {/* Scorching orange-crimson detonation sky wash behind Prometeo during explosion */}
        {isExplosionActive && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(254,215,170,0.52) 0%, rgba(249,115,22,0.42) 38%, rgba(153,27,27,0.34) 72%, rgba(15,4,4,0.3) 100%)',
            }}
          />
        )}

        {/* Cinematic edge vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, transparent 40%, rgba(10,3,2,0.62) 100%)',
          }}
        />
      </div>

      {/* 2. ACT 1 (CUT-IN): PROMETEO STANDING SOLO IN THE CHARRED VILLAGE */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[58px]">
          <div className="absolute top-6 inset-x-0 text-center px-4 z-30">
            <div
              className="text-[10px] font-black tracking-[0.34em] uppercase"
              style={{
                color: '#fdba74',
                textShadow: '0 2px 8px rgba(0,0,0,0.96)',
              }}
            >
              ALDEA CARBONIZADA · {config.npClassification}
            </div>
            <div
              className="mt-1 text-[23px] font-black italic tracking-wide leading-none"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#fef3c7',
                textShadow: '0 0 14px #ea580c, 0 2px 8px rgba(0,0,0,0.96)',
              }}
            >
              BUSTER · {config.epithet}
            </div>
          </div>

          <div className="relative flex items-end justify-center perseo-solo-zoom">
            <div
              className="absolute bottom-2 w-[220px] h-[52px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(249,115,22,0.52) 0%, rgba(185,28,28,0.24) 52%, transparent 74%)',
              }}
            />
            <img
              src={prometeoPoseStandPng}
              alt="Prometeo en la aldea carbonizada"
              referrerPolicy="no-referrer"
              decoding="async"
              className="relative z-10 w-[250px] h-[340px] object-contain"
            />
          </div>
        </div>
      )}

      {/* 3. ACT 2 (TRUENAME): PROMETEO RAISES HIS HAND READY TO SNAP HIS FINGERS */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div className="relative bottom-[106px] z-20 flex items-end justify-center prometeo-snap-ready-in">
            <div
              className="absolute bottom-2 w-[250px] h-[56px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(249,115,22,0.62) 0%, rgba(185,28,28,0.26) 54%, transparent 74%)',
              }}
            />

            <div className="relative w-[290px] h-[345px] flex items-center justify-center">
              <img
                src={prometeoPoseSnapPng}
                alt="Prometeo a punto de chasquear los dedos"
                referrerPolicy="no-referrer"
                decoding="async"
                className="relative z-10 w-full h-full object-contain"
              />
              {/* Pulsing golden-orange ignition spark right at his snapping fingertips */}
              <img
                src={prometeoSnapSparkPng}
                alt=""
                referrerPolicy="no-referrer"
                decoding="async"
                className="absolute right-[10px] top-[14px] w-[108px] h-[108px] object-contain z-20 pointer-events-none prometeo-spark-charge"
                style={{ mixBlendMode: 'screen' }}
              />
            </div>
          </div>

          {/* Unboxed FGO True Name Calligraphy Veil */}
          <div className="absolute inset-x-0 bottom-[16px] z-30 flex flex-col items-center text-center px-5 py-3 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(20,5,3,0.84) 18%, rgba(20,5,3,0.94) 50%, rgba(20,5,3,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #ef4444 26%, #fde047 50%, #ef4444 74%, transparent 100%)',
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: '#fdba74' }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span className="text-white/80">{config.npClassification}</span>
            </div>
            <h2
              className="mt-1 text-[26px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                color: '#fef3c7',
                textShadow: '0 2px 0 rgba(0,0,0,0.98), 0 0 16px rgba(249,115,22,0.85)',
              }}
            >
              {config.trueName}
            </h2>
            <div
              className="mt-1 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: '#fde68a' }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. ACT 3 (SMASHCUT): EXTREME ANIME CLOSE-UP FINGER SNAP IGNITION! */}
      {phase === 'smashcut' && (
        <div className="relative z-30 w-full h-full flex items-center justify-center overflow-hidden fgo-smashcut-flash">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 64% 38%, #fef08a 0%, #f97316 34%, #991b1b 70%, #140302 100%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-55"
            style={{
              background:
                'repeating-linear-gradient(125deg, transparent 0px, transparent 14px, rgba(254,240,138,0.34) 16px, transparent 20px)',
            }}
          />
          {/* Dramatic zoom focused tightly on Prometeo's raised snapping hand & grin */}
          <img
            src={prometeoPoseSnapPng}
            alt="Chasquido de dedos de Prometeo"
            referrerPolicy="no-referrer"
            decoding="async"
            className="relative z-10 w-[440px] h-[520px] object-contain prometeo-snap-closeup"
          />
          {/* Blinding ignition spark bursting from his snapping fingers */}
          <img
            src={prometeoSnapSparkPng}
            alt=""
            referrerPolicy="no-referrer"
            decoding="async"
            className="absolute right-[4%] top-[14%] w-[260px] h-[260px] object-contain z-20 pointer-events-none prometeo-snap-flash"
            style={{ mixBlendMode: 'screen' }}
          />
        </div>
      )}

      {/* 5. ACT 4 & 5 (BARRAGE & CLIMAX): COLOSSAL FIRE EXPLOSION BEHIND PROMETEO! */}
      {isExplosionActive && (
        <div
          className={`relative z-20 w-full h-full flex items-center justify-center ${
            phase === 'climax' ? 'perseo-impact-quake' : 'prometeo-blast-rumble'
          }`}
        >
          {/* BACKGROUND LAYER (BEHIND PROMETEO): COLOSSAL VOLCANIC FIRE EXPLOSION PILLAR */}
          <div
            ref={explosionRef}
            className="absolute left-1/2 top-[2%] z-[12] w-[420px] h-[420px] pointer-events-none will-change-transform"
            style={{ transform: 'translate3d(-50%, 60px, 0) scale(0.24)', opacity: 0.2 }}
          >
            <img
              src={prometeoExplosionPng}
              alt="Explosión de fuego detrás de Prometeo"
              referrerPolicy="no-referrer"
              decoding="async"
              className="w-full h-full object-contain"
              style={{ mixBlendMode: 'screen' }}
            />
          </div>

          {/* 60FPS ADDITIVE FIRE EXPLOSION VFX PARTICLES (BEHIND PROMETEO, ENGULFING THE VILLAGE & ENEMY) */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full z-[16] pointer-events-none"
            aria-hidden="true"
          />

          {/* TARGET ENEMY CAUGHT IN THE EXPLOSION BEHIND PROMETEO */}
          {targetEnemySpriteUrl && (
            <div
              key={`prometeo-enemy-recoil-${hitCount}`}
              className="absolute right-[6%] top-[24%] z-[18] w-[178px] h-[178px] flex items-center justify-center fgo-enemy-flinch"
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
                  key={`prometeo-hit-pop-${hitCount}`}
                  className="absolute z-40 pointer-events-none fgo-hit-punch"
                  style={{
                    top: `${10 + ((hitCount * 17) % 34)}%`,
                    left: `${10 + ((hitCount * 23) % 40)}%`,
                  }}
                >
                  <span
                    className="block text-[29px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: '#fef08a',
                      textShadow:
                        '0 2px 0 rgba(0,0,0,0.98), 0 0 12px rgba(249,115,22,0.95)',
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* FOREGROUND HERO (IN FRONT OF THE EXPLOSION!): PROMETEO POST-SNAP WITH COAT BILLOWING */}
          <div className="absolute bottom-[-8px] left-1/2 z-[26] pointer-events-none prometeo-after-snap-pose">
            <div
              className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[260px] h-[54px] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse, rgba(251,146,60,0.58) 0%, rgba(185,28,28,0.28) 54%, transparent 76%)',
              }}
            />
            <img
              src={prometeoPoseAfterPng}
              alt="Prometeo tras chasquear los dedos con la explosión detrás"
              referrerPolicy="no-referrer"
              decoding="async"
              className="relative z-10 w-[290px] h-[335px] object-contain"
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`prometeo-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[36px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef3c7',
                    textShadow: '0 2px 0 rgba(0,0,0,0.95), 0 0 12px rgba(249,115,22,0.9)',
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: '#fef3c7',
                    textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                  }}
                >
                  {hitCount === 1 ? 'HIT' : 'HITS'}
                </span>
              </div>

              <div
                className="ml-auto w-[142px] h-[2px] my-1 -skew-x-12"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 35%, #fde047 100%)`,
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                TOTAL DAMAGE
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fef3c7',
                  textShadow: '0 2px 0 rgba(0,0,0,0.98), 0 0 12px rgba(249,115,22,0.9)',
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
      )}
    </div>
  );
};
