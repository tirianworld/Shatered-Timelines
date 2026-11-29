import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import type { HeroBespokeCinematicSpec } from '../data/heroBespokeCinematics';

interface HeroRosterBespokeCinematicProps {
  spec: HeroBespokeCinematicSpec;
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
}

type ParticleShape =
  | 'orb'
  | 'feather'
  | 'slash'
  | 'note'
  | 'petal'
  | 'chain'
  | 'shard'
  | 'casing'
  | 'scroll'
  | 'bubble';

interface PoolParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: ParticleShape;
  gravity: number;
}

interface PoolRing {
  active: boolean;
  x: number;
  y: number;
  rStart: number;
  rEnd: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface PoolSlash {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor: string;
}

interface PoolBolt {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
  seed: number;
}

interface PoolProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  size: number;
  life: number;
  maxLife: number;
}

const PARTICLE_POOL = 54;
const RING_POOL = 14;
const SLASH_POOL = 14;
const BOLT_POOL = 10;
const PROJ_POOL = 8;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/**
 * Unified 60FPS Zero-GC Bespoke Stage Cinematic Engine for the 14 remaining Heroes-tab characters.
 * Every hero runs their own painted fantasy stage, real transparent poses, signature VFX art,
 * tailored choreography, and custom canvas particle/lightning/chain/web/note/bullet FX.
 */
export const HeroRosterBespokeCinematic: React.FC<HeroRosterBespokeCinematicProps> = ({
  spec,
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
  const cameraRef = useRef<HTMLDivElement | null>(null);
  const heroRigRef = useRef<HTMLDivElement | null>(null);
  const vfxMainRef = useRef<HTMLImageElement | null>(null);
  const vfxSubRef = useRef<HTMLImageElement | null>(null);
  const enemyRef = useRef<HTMLDivElement | null>(null);
  const enemyGlowRef = useRef<HTMLDivElement | null>(null);
  const projImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    spec,
    phase,
    hitCount,
    lastHitProcessed: 0,
    phaseEnteredAt: performance.now(),
    pendingHits: [] as number[],
  });

  // Preload hero's bespoke images immediately on mount
  useEffect(() => {
    const urls = [
      spec.backgroundImg,
      spec.poseReady,
      spec.poseUlt,
      spec.poseAction,
      spec.vfxSprite,
      spec.secondaryVfxSprite,
      spec.projectileSprite,
    ].filter((u): u is string => Boolean(u));

    urls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (url === spec.projectileSprite) projImgRef.current = img;
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
  }, [spec]);

  useEffect(() => {
    const prev = stateRef.current;
    prev.spec = spec;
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
  }, [spec, phase, hitCount]);

  // Unified 60FPS Zero-GC Canvas + DOM Rig Choreographer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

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

    const particles: PoolParticle[] = Array.from({ length: PARTICLE_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      rot: 0,
      vRot: 0,
      life: 0,
      maxLife: 0.7,
      color: '#ffffff',
      shape: 'orb',
      gravity: 0,
    }));
    let pCur = 0;

    const rings: PoolRing[] = Array.from({ length: RING_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      rStart: 12,
      rEnd: 160,
      life: 0,
      maxLife: 0.45,
      color: '#ffffff',
      lineWidth: 4,
    }));
    let rCur = 0;

    const slashes: PoolSlash[] = Array.from({ length: SLASH_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      length: 140,
      width: 14,
      life: 0,
      maxLife: 0.28,
      color: '#ffffff',
      coreColor: '#ffffff',
    }));
    let sCur = 0;

    const bolts: PoolBolt[] = Array.from({ length: BOLT_POOL }, () => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      life: 0,
      maxLife: 0.2,
      color: '#38bdf8',
      seed: 1,
    }));
    let bCur = 0;

    const projs: PoolProjectile[] = Array.from({ length: PROJ_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      size: 56,
      life: 0,
      maxLife: 0.22,
    }));
    let prCur = 0;

    const spawnParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      color: string,
      shape: ParticleShape,
      gravity = 0,
    ) => {
      const p = particles[pCur];
      pCur = (pCur + 1) % PARTICLE_POOL;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.size = size;
      p.rot = rand(0, Math.PI * 2);
      p.vRot = rand(-7, 7);
      p.life = 0;
      p.maxLife = maxLife;
      p.color = color;
      p.shape = shape;
      p.gravity = gravity;
    };

    const spawnRing = (
      x: number,
      y: number,
      rStart: number,
      rEnd: number,
      maxLife: number,
      color: string,
      lineWidth: number,
    ) => {
      const r = rings[rCur];
      rCur = (rCur + 1) % RING_POOL;
      r.active = true;
      r.x = x;
      r.y = y;
      r.rStart = rStart;
      r.rEnd = rEnd;
      r.life = 0;
      r.maxLife = maxLife;
      r.color = color;
      r.lineWidth = lineWidth;
    };

    const spawnSlash = (
      x: number,
      y: number,
      angle: number,
      length: number,
      width: number,
      maxLife: number,
      color: string,
      coreColor = '#ffffff',
    ) => {
      const s = slashes[sCur];
      sCur = (sCur + 1) % SLASH_POOL;
      s.active = true;
      s.x = x;
      s.y = y;
      s.angle = angle;
      s.length = length;
      s.width = width;
      s.life = 0;
      s.maxLife = maxLife;
      s.color = color;
      s.coreColor = coreColor;
    };

    const spawnBolt = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      maxLife: number,
      color: string,
    ) => {
      const b = bolts[bCur];
      bCur = (bCur + 1) % BOLT_POOL;
      b.active = true;
      b.x1 = x1;
      b.y1 = y1;
      b.x2 = x2;
      b.y2 = y2;
      b.life = 0;
      b.maxLife = maxLife;
      b.color = color;
      b.seed = Math.random() * 1000;
    };

    const spawnProj = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
    ) => {
      const pr = projs[prCur];
      prCur = (prCur + 1) % PROJ_POOL;
      pr.active = true;
      pr.x = x;
      pr.y = y;
      pr.vx = vx;
      pr.vy = vy;
      pr.rot = Math.atan2(vy, vx);
      pr.size = size;
      pr.life = 0;
      pr.maxLife = maxLife;
    };

    let rafId = 0;
    let lastTs = performance.now();
    let totalTime = 0;
    let ambientAccum = 0;
    let breathAccum = 0;
    let cutinBurstDone = false;

    let heroStrikePulse = 0;
    let vfxPulse = 0;
    let enemyRecoil = 0;
    let camShakeX = 0;
    let camShakeY = 0;
    let camZoom = 0;
    let activeHitIdx = 0;

    const getAmbientShape = (chType: HeroBespokeCinematicSpec['choreography']): ParticleShape => {
      switch (chType) {
        case 'sky_hammer_judgment':
          return 'feather';
        case 'shadow_feather_barrage':
        case 'blizzard_twin_daggers':
          return 'feather';
        case 'neon_oud_crescendo':
          return 'note';
        case 'rose_lyre_estocada':
          return 'petal';
        case 'hexblade_chains_verdict':
          return 'chain';
        case 'debt_vortex_execution':
          return 'scroll';
        case 'chieftain_toxic_cleave':
        case 'venom_web_ambush':
          return 'bubble';
        case 'heavy_lead_barrage':
          return 'casing';
        default:
          return 'orb';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      totalTime += dt;
      syncSize();

      const st = stateRef.current;
      const sp = st.spec;
      const chType = sp.choreography;
      const inBarrage = st.phase === 'barrage' || st.phase === 'climax';
      const phaseElapsed = (now - st.phaseEnteredAt) / 1000;

      const heroX = cw * 0.25;
      const heroY = ch * 0.62;
      const enemyX = cw * 0.72;
      const enemyY = ch * 0.48;

      // Cutin aura surge burst (triggers once when ready pose -> ultimate aura pose)
      if (st.phase === 'cutin') {
        if (!cutinBurstDone && phaseElapsed > 0.26) {
          cutinBurstDone = true;
          spawnRing(cw * 0.5, ch * 0.58, 20, 210, 0.44, sp.colors.primary, 5);
          spawnRing(cw * 0.5, ch * 0.58, 12, 165, 0.36, sp.colors.secondary, 4);
          if (chType === 'hexblade_chains_verdict') {
            // Raxxar shatters his slave chains in the cut-in!
            for (let i = 0; i < 14; i++) {
              const ang = rand(-Math.PI, Math.PI);
              const spd = rand(140, 320);
              spawnParticle(
                cw * 0.5 + rand(-34, 34),
                ch * 0.56 + rand(-34, 34),
                Math.cos(ang) * spd,
                Math.sin(ang) * spd - 60,
                rand(10, 17),
                rand(0.45, 0.8),
                i % 3 === 0 ? '#cbd5e1' : i % 2 === 0 ? sp.colors.primary : sp.colors.secondary,
                'chain',
                340,
              );
            }
          } else {
            const shape = getAmbientShape(chType);
            for (let i = 0; i < 12; i++) {
              const ang = rand(-Math.PI, Math.PI);
              const spd = rand(100, 260);
              spawnParticle(
                cw * 0.5 + rand(-24, 24),
                ch * 0.56 + rand(-24, 24),
                Math.cos(ang) * spd,
                Math.sin(ang) * spd - 35,
                rand(7, 13),
                rand(0.4, 0.75),
                i % 2 === 0 ? sp.colors.particleA : sp.colors.particleB,
                shape,
                shape === 'casing' ? 280 : 0,
              );
            }
          }
        }
      } else {
        cutinBurstDone = false;
      }

      // Process each barrage / climax hit with hero-bespoke FX choreography
      while (st.pendingHits.length > 0) {
        const h = st.pendingHits.shift()!;
        activeHitIdx = h;
        const isFinal = h >= 5;
        const isHeavy = h >= 3;

        heroStrikePulse = isFinal ? 1.65 : isHeavy ? 1.15 : 0.78;
        vfxPulse = isFinal ? 1.8 : isHeavy ? 1.2 : 0.82;
        enemyRecoil = isFinal ? 1.75 : isHeavy ? 1.15 : 0.72;
        camShakeX = (h % 2 === 0 ? 1 : -1) * (isFinal ? 13 : isHeavy ? 8 : 5);
        camShakeY = isFinal ? -9 : 5;
        camZoom = isFinal ? 0.075 : 0.032;

        // Primary shockwave ring at enemy
        spawnRing(
          enemyX + rand(-16, 16),
          enemyY + rand(-18, 18),
          16,
          isFinal ? 245 : 165,
          isFinal ? 0.44 : 0.32,
          isFinal ? sp.colors.secondary : sp.colors.primary,
          isFinal ? 7 : 4.5,
        );

        // Bespoke per-hero hit spectacle
        if (chType === 'sky_hammer_judgment') {
          // Chispo Deez: vertical golden hammer slam + divine light pillar + rising golden feathers
          spawnSlash(enemyX, enemyY - 40, Math.PI * 0.5, isFinal ? 360 : 260, isFinal ? 36 : 22, 0.32, sp.colors.primary, '#ffffff');
          spawnRing(enemyX, enemyY + 52, 18, isFinal ? 250 : 170, 0.42, '#fef08a', 6);
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            spawnParticle(
              enemyX + rand(-50, 50),
              enemyY + rand(-40, 40),
              rand(-180, 180),
              rand(-260, -40),
              rand(8, 15),
              rand(0.45, 0.85),
              i % 2 === 0 ? '#fef08a' : '#f59e0b',
              'feather',
              40,
            );
          }
        } else if (chType === 'glacier_claw_blitz') {
          // Kurogame: triple parallel electric glacier claw slashes + blue-gold lightning bolts
          const baseAng = h % 2 === 0 ? -0.62 : 0.62;
          for (let c = -1; c <= 1; c++) {
            spawnSlash(
              enemyX + c * 18,
              enemyY + c * 14,
              baseAng,
              isFinal ? 250 : 195,
              isFinal ? 16 : 11,
              0.28,
              c === 0 ? '#fde047' : '#38bdf8',
              '#ffffff',
            );
          }
          spawnBolt(heroX + 30, heroY - 40, enemyX + rand(-24, 24), enemyY + rand(-24, 24), 0.22, '#38bdf8');
          spawnBolt(enemyX - 50, enemyY - 80, enemyX + 45, enemyY + 75, 0.24, '#fde047');
        } else if (chType === 'chieftain_toxic_cleave') {
          // Gromock: savage crimson bone-cleave + acid-green toxic splash bubbles
          spawnSlash(enemyX, enemyY, (h % 2 === 0 ? -0.45 : 0.5), isFinal ? 265 : 210, isFinal ? 26 : 18, 0.3, '#ef4444', '#a3e635');
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            const ang = rand(-Math.PI, Math.PI);
            const spd = rand(90, 290);
            spawnParticle(
              enemyX + rand(-24, 24),
              enemyY + rand(-24, 24),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 30,
              rand(7, 15),
              rand(0.4, 0.8),
              i % 2 === 0 ? '#84cc16' : '#ef4444',
              i % 3 === 0 ? 'shard' : 'bubble',
              110,
            );
          }
        } else if (chType === 'shadow_feather_barrage') {
          // Giovani: volley of dark violet razor feathers converging from shadow arcs
          for (let i = 0; i < (isFinal ? 18 : 10); i++) {
            const ang = rand(-Math.PI, Math.PI);
            spawnParticle(
              enemyX - Math.cos(ang) * 140,
              enemyY - Math.sin(ang) * 120,
              Math.cos(ang) * rand(320, 520),
              Math.sin(ang) * rand(320, 520),
              rand(10, 16),
              rand(0.28, 0.52),
              i % 2 === 0 ? '#c084fc' : '#e879f9',
              'feather',
              0,
            );
          }
          spawnSlash(enemyX, enemyY, rand(-1.2, 1.2), 220, 13, 0.26, '#a855f7', '#faf5ff');
        } else if (chType === 'debt_vortex_execution') {
          // El Barón: dark-market purple-crimson vortex rings + burning gilded debt scrolls
          spawnRing(enemyX, enemyY, 190, 18, 0.36, '#db2777', 5);
          spawnRing(enemyX, enemyY, 140, 10, 0.3, '#fbbf24', 3.5);
          for (let i = 0; i < (isFinal ? 14 : 8); i++) {
            const ang = rand(-Math.PI, Math.PI);
            const spd = rand(110, 260);
            spawnParticle(
              enemyX + rand(-30, 30),
              enemyY + rand(-30, 30),
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 45,
              rand(9, 15),
              rand(0.48, 0.85),
              i % 3 === 0 ? '#fbbf24' : i % 2 === 0 ? '#c084fc' : '#f43f5e',
              'scroll',
              -20,
            );
          }
        } else if (chType === 'venom_web_ambush') {
          // Widow: venomous emerald twin-dagger cross slashes + dripping acid globules
          spawnSlash(enemyX, enemyY, -0.72, isFinal ? 250 : 195, 13, 0.26, '#22c55e', '#f0fdf4');
          spawnSlash(enemyX, enemyY, 0.72, isFinal ? 250 : 195, 13, 0.26, '#4ade80', '#f0fdf4');
          for (let i = 0; i < (isFinal ? 14 : 8); i++) {
            spawnParticle(
              enemyX + rand(-32, 32),
              enemyY + rand(-32, 32),
              rand(-180, 180),
              rand(-160, 120),
              rand(5, 11),
              rand(0.4, 0.78),
              i % 2 === 0 ? '#4ade80' : '#22c55e',
              'bubble',
              220,
            );
          }
        } else if (chType === 'neon_oud_crescendo') {
          // Barled: vibrant neon magenta-cyan musical shockwaves + dancing neon notes
          spawnRing(heroX + 30, heroY - 30, 18, 280, 0.42, '#ec4899', 5);
          spawnRing(enemyX, enemyY, 16, 210, 0.36, '#22d3ee', 5);
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            spawnParticle(
              heroX + 40 + rand(-20, 20),
              heroY - 35 + rand(-30, 30),
              rand(180, 420),
              rand(-140, 80),
              rand(11, 17),
              rand(0.45, 0.8),
              i % 2 === 0 ? '#f472b6' : '#22d3ee',
              'note',
              -35,
            );
          }
          if (isFinal) {
            spawnSlash(enemyX, enemyY, -0.32, 280, 18, 0.3, '#22d3ee', '#ffffff');
          }
        } else if (chType === 'dragon_storm_breath') {
          // Smurph Draco: forked electric blue lightning arcs + roaring orange fire orbs
          for (let b = 0; b < (isFinal ? 4 : 2); b++) {
            spawnBolt(
              heroX + 48,
              heroY - 58,
              enemyX + rand(-36, 36),
              enemyY + rand(-42, 42),
              0.24,
              b % 2 === 0 ? '#38bdf8' : '#fef08a',
            );
          }
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            spawnParticle(
              enemyX + rand(-28, 28),
              enemyY + rand(-28, 28),
              rand(-140, 240),
              rand(-220, 100),
              rand(7, 15),
              rand(0.36, 0.72),
              i % 2 === 0 ? '#f97316' : '#38bdf8',
              'orb',
              -40,
            );
          }
        } else if (chType === 'blizzard_twin_daggers') {
          // Alma Fellas: ultra-fast mint blizzard cross-slashes + swirling snow & owl feathers
          const ang = -0.9 + (h % 3) * 0.65;
          spawnSlash(enemyX + rand(-18, 18), enemyY + rand(-18, 18), ang, isFinal ? 260 : 200, 14, 0.25, '#2dd4bf', '#ffffff');
          spawnSlash(enemyX + rand(-18, 18), enemyY + rand(-18, 18), ang + 1.35, isFinal ? 240 : 185, 12, 0.25, '#a7f3d0', '#ffffff');
          for (let i = 0; i < (isFinal ? 14 : 8); i++) {
            spawnParticle(
              enemyX + rand(-30, 30),
              enemyY + rand(-30, 30),
              rand(-240, 260),
              rand(-180, 160),
              rand(7, 13),
              rand(0.38, 0.7),
              i % 2 === 0 ? '#5eead4' : '#ffffff',
              i % 3 === 0 ? 'feather' : 'shard',
              0,
            );
          }
        } else if (chType === 'rose_lyre_estocada') {
          // Roxanne: hypnotic pink sonic waves + rose petals + razor-bright rapier beam
          spawnRing(enemyX, enemyY, 18, 215, 0.4, '#f472b6', 5);
          spawnSlash(enemyX, enemyY, -0.18 + (h % 2 === 0 ? 0.14 : -0.14), isFinal ? 330 : 240, isFinal ? 20 : 12, 0.28, '#ec4899', '#fef08a');
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            spawnParticle(
              enemyX + rand(-36, 36),
              enemyY + rand(-36, 36),
              rand(-190, 190),
              rand(-210, 90),
              rand(8, 14),
              rand(0.46, 0.88),
              i % 3 === 0 ? '#fde047' : '#f472b6',
              i % 4 === 0 ? 'note' : 'petal',
              45,
            );
          }
        } else if (chType === 'hexblade_chains_verdict') {
          // Raxxar (Escaped Slave Gladiator & Hexblade Warlock — ZERO POTIONS!):
          // Giant cursed crimson-emerald Hexblade greatsword cleave + shattering slave chain links + Shadowfell pact lightning!
          const ang = h % 2 === 0 ? -0.58 : 0.64;
          spawnSlash(enemyX, enemyY, ang, isFinal ? 310 : 240, isFinal ? 32 : 21, 0.32, '#ef4444', '#6ee7b7');
          if (isFinal) {
            spawnSlash(enemyX, enemyY, -ang, 300, 28, 0.34, '#10b981', '#fef2f2');
          }
          spawnBolt(heroX + 42, heroY - 36, enemyX + rand(-28, 28), enemyY + rand(-32, 32), 0.24, '#ef4444');
          spawnBolt(heroX + 36, heroY - 12, enemyX + rand(-24, 24), enemyY + rand(-24, 24), 0.22, '#34d399');
          for (let i = 0; i < (isFinal ? 18 : 10); i++) {
            const a = rand(-Math.PI, Math.PI);
            const spd = rand(140, 360);
            spawnParticle(
              enemyX + rand(-26, 26),
              enemyY + rand(-26, 26),
              Math.cos(a) * spd,
              Math.sin(a) * spd - 70,
              rand(9, 16),
              rand(0.42, 0.82),
              i % 3 === 0 ? '#cbd5e1' : i % 2 === 0 ? '#ef4444' : '#34d399',
              i % 2 === 0 ? 'chain' : 'shard',
              320,
            );
          }
        } else if (chType === 'golden_soul_blade') {
          // Midas Niña: radiant golden divine sword sweeping arcs + purifying gold dust
          const ang = h % 2 === 0 ? -0.78 : 0.78;
          spawnSlash(enemyX, enemyY, ang, isFinal ? 305 : 230, isFinal ? 26 : 16, 0.32, '#facc15', '#ffffff');
          spawnRing(enemyX, enemyY, 14, isFinal ? 235 : 165, 0.42, '#fef08a', 5.5);
          for (let i = 0; i < (isFinal ? 18 : 10); i++) {
            spawnParticle(
              enemyX + rand(-40, 40),
              enemyY + rand(-40, 40),
              rand(-180, 180),
              rand(-230, 80),
              rand(5, 11),
              rand(0.45, 0.9),
              i % 2 === 0 ? '#fef08a' : '#eab308',
              'orb',
              -20,
            );
          }
        } else if (chType === 'abyss_pirouette_flurry') {
          // Stariax: rapid crisscrossing abyssal crimson-magenta twin-dagger slashes
          const ang = -1.1 + (h * 0.72) % 2.2;
          spawnSlash(enemyX + rand(-24, 24), enemyY + rand(-24, 24), ang, isFinal ? 275 : 210, isFinal ? 18 : 13, 0.25, '#e11d48', '#ffffff');
          spawnSlash(enemyX + rand(-20, 20), enemyY + rand(-20, 20), ang + 1.45, isFinal ? 255 : 190, 12, 0.25, '#e879f9', '#fff1f2');
          for (let i = 0; i < (isFinal ? 14 : 8); i++) {
            spawnParticle(
              enemyX + rand(-28, 28),
              enemyY + rand(-28, 28),
              rand(-240, 240),
              rand(-220, 140),
              rand(6, 12),
              rand(0.32, 0.65),
              i % 2 === 0 ? '#fb7185' : '#e879f9',
              'shard',
              60,
            );
          }
        } else if (chType === 'heavy_lead_barrage') {
          // Mongraal: heavy-caliber blazing bullet projectile + ejecting brass shell casings + orange infernal blast
          const muzzleX = heroX + 68;
          const muzzleY = heroY - 38;
          const tx = enemyX + rand(-24, 24);
          const ty = enemyY + rand(-30, 28);
          const dx = tx - muzzleX;
          const dy = ty - muzzleY;
          spawnProj(muzzleX, muzzleY, dx * 6.2, dy * 6.2, isFinal ? 84 : 62, 0.2);
          spawnSlash(enemyX, enemyY, Math.atan2(dy, dx), isFinal ? 240 : 175, isFinal ? 24 : 15, 0.24, '#f97316', '#fef08a');
          // Eject spinning brass casing behind revolver
          spawnParticle(muzzleX - 18, muzzleY - 8, rand(-160, -70), rand(-240, -140), 10, 0.65, '#facc15', 'casing', 520);
          for (let i = 0; i < (isFinal ? 16 : 9); i++) {
            spawnParticle(
              tx + rand(-22, 22),
              ty + rand(-22, 22),
              rand(-120, 320),
              rand(-240, 140),
              rand(5, 11),
              rand(0.32, 0.7),
              i % 2 === 0 ? '#fb923c' : '#ef4444',
              'orb',
              120,
            );
          }
        }
      }

      // Continuous draconic breath / aura stream during Smurph Draco barrage
      if (inBarrage && chType === 'dragon_storm_breath') {
        breathAccum += dt * 16;
        while (breathAccum >= 1) {
          breathAccum -= 1;
          spawnParticle(
            heroX + 54 + rand(-14, 14),
            heroY - 64 + rand(-18, 18),
            rand(260, 440),
            rand(-90, 35),
            rand(8, 16),
            rand(0.32, 0.56),
            Math.random() < 0.5 ? '#f97316' : '#38bdf8',
            'orb',
            -18,
          );
        }
      }

      // Ambient drifting particles matched to each hero's identity across ALL phases
      const ambShape = getAmbientShape(chType);
      ambientAccum += dt * (inBarrage ? 22 : 12);
      while (ambientAccum >= 1) {
        ambientAccum -= 1;
        const col =
          Math.random() < 0.45
            ? sp.colors.particleA
            : Math.random() < 0.8
              ? sp.colors.particleB
              : sp.colors.particleC;
        spawnParticle(
          rand(14, cw - 14),
          chType === 'blizzard_twin_daggers' || chType === 'sky_hammer_judgment'
            ? rand(-12, ch * 0.45)
            : ch + rand(0, 12),
          chType === 'blizzard_twin_daggers' ? rand(90, 210) : rand(-45, 45),
          chType === 'blizzard_twin_daggers' || chType === 'sky_hammer_judgment'
            ? rand(95, 220)
            : rand(-180, -65),
          rand(5, 11),
          rand(0.75, 1.45),
          col,
          ambShape,
          0,
        );
      }

      // Smooth exponential damping
      const dampFast = Math.exp(-11 * dt);
      const dampMed = Math.exp(-7.5 * dt);
      heroStrikePulse *= dampMed;
      vfxPulse *= Math.exp(-6.8 * dt);
      enemyRecoil *= dampFast;
      camShakeX *= dampFast;
      camShakeY *= dampFast;
      camZoom *= dampMed;

      // 60FPS GPU DOM Rig Choreography during Barrage/Climax
      if (inBarrage) {
        if (heroRigRef.current) {
          let hx = 0;
          let hy = 0;
          let hrot = 0;
          let hscale = 1;

          if (chType === 'sky_hammer_judgment' || chType === 'golden_soul_blade' || chType === 'dragon_storm_breath') {
            hy = -18 + Math.sin(totalTime * 6) * 8 - heroStrikePulse * 14;
            hx = heroStrikePulse * 18;
            hrot = heroStrikePulse * 4;
            hscale = 1 + heroStrikePulse * 0.08;
          } else if (chType === 'abyss_pirouette_flurry' || chType === 'blizzard_twin_daggers' || chType === 'glacier_claw_blitz') {
            // Fast dashing zigzag lunge!
            hx = heroStrikePulse * 56;
            hy = Math.sin(totalTime * 16) * 10 - heroStrikePulse * 16;
            hrot = (activeHitIdx % 2 === 0 ? 8 : -6) * heroStrikePulse;
            hscale = 1 + heroStrikePulse * 0.1;
          } else if (chType === 'heavy_lead_barrage') {
            // Heavy revolver recoil kickback on each shot!
            hx = -heroStrikePulse * 20;
            hy = heroStrikePulse * 4;
            hrot = -heroStrikePulse * 6.5;
            hscale = 1 + heroStrikePulse * 0.06;
          } else {
            hx = heroStrikePulse * 34;
            hy = -heroStrikePulse * 10 + Math.sin(totalTime * 7) * 4;
            hrot = heroStrikePulse * 5;
            hscale = 1 + heroStrikePulse * 0.09;
          }
          heroRigRef.current.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0) rotate(${hrot.toFixed(1)}deg) scale(${hscale.toFixed(3)})`;
        }

        // Primary VFX Sprite animation per hero choreography
        if (vfxMainRef.current) {
          const a = clamp01(0.28 + vfxPulse * 0.85);
          if (chType === 'sky_hammer_judgment') {
            // Warhammer slams vertically from sky down onto enemy!
            const dropY = -120 * Math.max(0, 1 - vfxPulse * 0.9);
            const s = 0.72 + vfxPulse * 0.44;
            vfxMainRef.current.style.opacity = a.toFixed(3);
            vfxMainRef.current.style.transform = `translate3d(-50%, calc(-50% + ${dropY.toFixed(1)}px), 0) scale(${s.toFixed(3)})`;
          } else if (chType === 'debt_vortex_execution' || chType === 'venom_web_ambush' || chType === 'neon_oud_crescendo' || chType === 'rose_lyre_estocada') {
            const spin = totalTime * (chType === 'debt_vortex_execution' ? 140 : 48);
            const s = 0.74 + vfxPulse * 0.38;
            vfxMainRef.current.style.opacity = a.toFixed(3);
            vfxMainRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${spin.toFixed(1)}deg) scale(${s.toFixed(3)})`;
          } else if (chType === 'dragon_storm_breath') {
            const s = 0.88 + vfxPulse * 0.28;
            vfxMainRef.current.style.opacity = clamp01(0.75 + vfxPulse * 0.25).toFixed(3);
            vfxMainRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${s.toFixed(3)})`;
          } else {
            const rot = (activeHitIdx % 2 === 0 ? 12 : -14) + Math.sin(totalTime * 14) * 6;
            const s = 0.68 + vfxPulse * 0.48;
            vfxMainRef.current.style.opacity = a.toFixed(3);
            vfxMainRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`;
          }
        }

        if (vfxSubRef.current) {
          const a = clamp01(vfxPulse * 0.96);
          const s = 0.65 + vfxPulse * 0.55;
          vfxSubRef.current.style.opacity = a.toFixed(3);
          vfxSubRef.current.style.transform = `translate3d(-50%, -50%, 0) rotate(${(activeHitIdx * 28).toFixed(0)}deg) scale(${s.toFixed(3)})`;
        }

        if (enemyRef.current) {
          const rx = enemyRecoil * 22 + Math.sin(totalTime * 46) * enemyRecoil * 3.5;
          const ry = -enemyRecoil * 12;
          const rrot = enemyRecoil * 13;
          const sx = 1 - enemyRecoil * 0.11;
          const sy = 1 + enemyRecoil * 0.08;
          enemyRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) rotate(${rrot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        }
        if (enemyGlowRef.current) {
          enemyGlowRef.current.style.opacity = clamp01(vfxPulse * 0.72).toFixed(3);
        }
        if (cameraRef.current) {
          const z = 1.02 + camZoom;
          cameraRef.current.style.transform = `translate3d(${camShakeX.toFixed(1)}px, ${camShakeY.toFixed(1)}px, 0) scale(${z.toFixed(4)})`;
        }
      } else if (cameraRef.current) {
        cameraRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      }

      // CLEAR & RENDER 60FPS ADDITIVE CANVAS EFFECTS
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      // Special live canvas stage props during barrage for Widow (luminous emerald web) & Raxxar (shattering gladiator chains)
      if (inBarrage && chType === 'venom_web_ambush') {
        const webAlpha = clamp01(0.32 + vfxPulse * 0.4);
        const webR = 115 + Math.sin(totalTime * 6) * 6;
        ctx.globalAlpha = webAlpha;
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(enemyX, enemyY);
          ctx.lineTo(enemyX + Math.cos(a) * webR, enemyY + Math.sin(a) * webR);
          ctx.stroke();
        }
        for (let ring = 1; ring <= 3; ring++) {
          const rr = (ring / 3) * webR;
          ctx.beginPath();
          for (let k = 0; k <= 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const px = enemyX + Math.cos(a) * rr;
            const py = enemyY + Math.sin(a) * rr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      } else if (inBarrage && chType === 'hexblade_chains_verdict') {
        // Glowing Hexblade spectral seal & crimson-emerald arena chains tightening around enemy
        const sigilR = 92 + vfxPulse * 18;
        ctx.globalAlpha = clamp01(0.34 + vfxPulse * 0.42);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(enemyX, enemyY, sigilR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const a = totalTime * 1.4 + (k / 6) * Math.PI * 2;
          const px = enemyX + Math.cos(a) * sigilR;
          const py = enemyY + Math.sin(a) * sigilR;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (inBarrage && (chType === 'sky_hammer_judgment' || chType === 'golden_soul_blade')) {
        // Radiant descending celestial beam behind enemy
        const beamW = 76 + vfxPulse * 48;
        const grad = ctx.createLinearGradient(enemyX - beamW * 0.5, 0, enemyX + beamW * 0.5, 0);
        grad.addColorStop(0, 'rgba(254,240,138,0)');
        grad.addColorStop(0.5, 'rgba(254,240,138,0.42)');
        grad.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.globalAlpha = clamp01(0.45 + vfxPulse * 0.5);
        ctx.fillStyle = grad;
        ctx.fillRect(enemyX - beamW * 0.5, 0, beamW, enemyY + 95);
      }

      // Draw expanding shockwave rings
      for (let i = 0; i < RING_POOL; i++) {
        const r = rings[i];
        if (!r.active) continue;
        r.life += dt;
        if (r.life >= r.maxLife) {
          r.active = false;
          continue;
        }
        const t = r.life / r.maxLife;
        const rad = r.rStart + (r.rEnd - r.rStart) * easeOutCubic(t);
        ctx.globalAlpha = Math.pow(1 - t, 1.35) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.5, r.lineWidth * (1 - t * 0.65));
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw jagged lightning / Hexblade pact bolts
      for (let i = 0; i < BOLT_POOL; i++) {
        const b = bolts[i];
        if (!b.active) continue;
        b.life += dt;
        if (b.life >= b.maxLife) {
          b.active = false;
          continue;
        }
        const t = b.life / b.maxLife;
        ctx.globalAlpha = (1 - t) * 0.95;
        const segs = 7;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass === 0 ? b.color : '#ffffff';
          ctx.lineWidth = pass === 0 ? 6 * (1 - t * 0.4) : 2.2 * (1 - t * 0.4);
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          for (let s = 1; s < segs; s++) {
            const frac = s / segs;
            const jitter = Math.sin(b.seed + s * 19.3 + totalTime * 30) * 24;
            const bx = b.x1 + (b.x2 - b.x1) * frac + jitter;
            const by = b.y1 + (b.y2 - b.y1) * frac + Math.cos(b.seed + s * 11.7) * 18;
            ctx.lineTo(bx, by);
          }
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
        }
      }

      // Draw crescent / razor slash arcs
      for (let i = 0; i < SLASH_POOL; i++) {
        const s = slashes[i];
        if (!s.active) continue;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          continue;
        }
        const t = s.life / s.maxLife;
        const cosA = Math.cos(s.angle);
        const sinA = Math.sin(s.angle);
        const halfL = s.length * (0.45 + easeOutCubic(t) * 0.6) * 0.5;
        const curW = s.width * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5) * (1 - t * 0.72);
        ctx.setTransform(cosA, sinA, -sinA, cosA, s.x, s.y);
        ctx.globalAlpha = (1 - t) * 0.94;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(-halfL, 0);
        ctx.quadraticCurveTo(0, -curW, halfL, 0);
        ctx.quadraticCurveTo(0, curW * 0.55, -halfL, 0);
        ctx.fill();
        ctx.fillStyle = s.coreColor;
        ctx.beginPath();
        ctx.moveTo(-halfL * 0.82, 0);
        ctx.quadraticCurveTo(0, -curW * 0.42, halfL * 0.82, 0);
        ctx.quadraticCurveTo(0, curW * 0.2, -halfL * 0.82, 0);
        ctx.fill();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Draw flying heavy-caliber bullet sprites (Mongraal)
      const pImg = projImgRef.current;
      if (pImg && pImg.complete && pImg.naturalWidth > 0) {
        for (let i = 0; i < PROJ_POOL; i++) {
          const pr = projs[i];
          if (!pr.active) continue;
          pr.life += dt;
          if (pr.life >= pr.maxLife) {
            pr.active = false;
            continue;
          }
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          const cosR = Math.cos(pr.rot);
          const sinR = Math.sin(pr.rot);
          ctx.globalAlpha = 0.96;
          ctx.setTransform(cosR, sinR, -sinR, cosR, pr.x, pr.y);
          ctx.drawImage(pImg, -pr.size * 0.5, -pr.size * 0.3, pr.size, pr.size * 0.6);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      // Draw shaped particles (feathers, notes, petals, broken chains, scrolls, shells, shards, bubbles, orbs)
      for (let i = 0; i < PARTICLE_POOL; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        const t = p.life / p.maxLife;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        const alpha = t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.15);
        ctx.globalAlpha = clamp01(alpha * 0.92);
        const cosR = Math.cos(p.rot);
        const sinR = Math.sin(p.rot);
        ctx.setTransform(cosR, sinR, -sinR, cosR, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;

        if (p.shape === 'feather' || p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.85, p.size * 0.34, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'chain') {
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.58, p.size * 0.32, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'note') {
          ctx.beginPath();
          ctx.arc(-p.size * 0.2, p.size * 0.25, p.size * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(0, -p.size * 0.65, 2.2, p.size * 0.9);
          ctx.fillRect(0, -p.size * 0.65, p.size * 0.45, 2.8);
        } else if (p.shape === 'scroll') {
          ctx.fillRect(-p.size * 0.45, -p.size * 0.32, p.size * 0.9, p.size * 0.64);
        } else if (p.shape === 'casing') {
          ctx.fillRect(-p.size * 0.55, -p.size * 0.22, p.size * 1.1, p.size * 0.44);
        } else if (p.shape === 'shard') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.75);
          ctx.lineTo(p.size * 0.35, 0);
          ctx.lineTo(0, p.size * 0.75);
          ctx.lineTo(-p.size * 0.35, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'bubble') {
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.44 * (1 - t * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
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
      ref={cameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. BESPOKE HERO STAGE BACKGROUND */}
      <img
        src={spec.backgroundImg}
        alt={spec.stageAlt}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          filter: spec.bgFilter,
          transform:
            phase === 'smashcut'
              ? 'scale(1.18) translate3d(0, -10px, 0)'
              : inBarrage
                ? 'scale(1.1) translate3d(-6px, -4px, 0)'
                : phase === 'truename'
                  ? 'scale(1.06) translate3d(0, -4px, 0)'
                  : 'scale(1.02)',
        }}
      />

      {/* Atmospheric magic tint matching the hero's exact magic palette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background: inBarrage
            ? spec.washBarrage
            : phase === 'smashcut'
              ? spec.washSmashcut
              : spec.washCutin,
        }}
      />

      {/* 2. BEAT 1 (CUTIN): READY POSE -> MAGIC AURA SURGE INTO ULTIMATE POSE */}
      {phase === 'cutin' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end pb-[42px]">
          <div className="absolute top-6 inset-x-0 text-center z-30 px-4">
            <div
              className="text-[10px] font-black tracking-[0.3em] uppercase"
              style={{
                color: spec.colors.secondary,
                textShadow: '0 2px 10px rgba(0,0,0,0.96)',
              }}
            >
              {spec.cutinTag}
            </div>
            <div
              className="mx-auto mt-1.5 w-32 h-[1.5px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${spec.colors.primary}, ${spec.colors.secondary}, ${spec.colors.primary}, transparent)`,
              }}
            />
          </div>

          {/* Radiant magic surge halo behind hero */}
          <div
            aria-hidden="true"
            className="absolute bottom-[94px] w-[305px] h-[305px] rounded-full pointer-events-none z-[8] mix-blend-screen roster-ult-emerge"
            style={{
              background: `radial-gradient(circle, ${spec.colors.secondary}99 0%, ${spec.colors.primary}55 46%, transparent 72%)`,
            }}
          />

          <div className="relative w-[340px] h-[370px] flex items-end justify-center">
            <img
              src={spec.poseReady}
              alt={`${config.heroName} preparándose`}
              referrerPolicy="no-referrer"
              className="absolute bottom-[8px] z-10 w-[290px] h-[335px] object-contain roster-ready-fade"
            />
            <img
              src={spec.poseUlt}
              alt={`${config.heroName} desatando su poder`}
              referrerPolicy="no-referrer"
              className="absolute bottom-[8px] z-20 w-[320px] h-[360px] object-contain roster-ult-emerge"
            />
          </div>
        </div>
      )}

      {/* 3. BEAT 2 (TRUENAME): HERO UNLEASHED + UNBOXED FGO CALLIGRAPHY */}
      {phase === 'truename' && (
        <div className="relative z-20 w-full h-full flex flex-col items-center justify-end">
          <div
            aria-hidden="true"
            className="absolute bottom-[155px] w-[300px] h-[300px] rounded-full pointer-events-none z-[8] mix-blend-screen opacity-75"
            style={{
              background: `radial-gradient(circle, ${spec.colors.primary}77 0%, ${spec.colors.deep}44 50%, transparent 74%)`,
            }}
          />
          <img
            src={spec.poseUlt}
            alt={config.heroName}
            referrerPolicy="no-referrer"
            className={`relative bottom-[124px] z-20 w-[325px] h-[355px] object-contain ${
              spec.levitates ? 'roster-hero-levitate' : 'roster-hero-surge'
            }`}
          />

          {/* Unboxed FGO True Name Calligraphy */}
          <div className="absolute inset-x-0 bottom-[26px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(8,10,16,0.84) 18%, rgba(8,8,14,0.94) 50%, rgba(8,10,16,0.84) 82%, transparent 100%)',
              }}
            />
            <div
              className="w-[82%] h-[1.5px] mb-2.5"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${spec.colors.primary} 26%, ${spec.colors.secondary} 50%, ${spec.colors.primary} 74%, transparent 100%)`,
              }}
            />
            <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
              <span style={{ color: spec.colors.secondary }}>{config.epithet}</span>
              <span className="text-white/40" aria-hidden="true">
                ·
              </span>
              <span style={{ color: spec.colors.accent }}>{spec.truenameSubTag}</span>
            </div>
            <h2
              className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
              style={{
                backgroundImage: `linear-gradient(180deg, ${spec.colors.accent} 8%, ${spec.colors.secondary} 48%, ${spec.colors.primary} 96%)`,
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
                background: `linear-gradient(90deg, transparent 0%, ${spec.colors.deep} 20%, ${spec.colors.secondary} 50%, ${spec.colors.deep} 80%, transparent 100%)`,
              }}
            />
            <div
              className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
              style={{ color: spec.colors.accent }}
            >
              Overcharge {overchargePct}%
            </div>
          </div>
        </div>
      )}

      {/* 4. BEAT 3 (SMASHCUT): HIGH-IMPACT ANIME CLOSE-UP */}
      {phase === 'smashcut' && (
        <div className="relative z-20 w-full h-full flex items-center justify-center overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-80 pointer-events-none"
            style={{ background: spec.colors.smashBand }}
          />
          <img
            src={spec.poseUlt}
            alt={`${config.heroName} primer plano`}
            referrerPolicy="no-referrer"
            className="relative z-10 w-[410px] h-[440px] object-cover roster-closeup-punch"
            style={{ objectPosition: spec.closeupObjectPosition }}
          />
        </div>
      )}

      {/* 5. BEAT 4 & 5 (BARRAGE & CLIMAX): HERO SIGNATURE ASSAULT VS TARGET ENEMY */}
      {inBarrage && (
        <div className="relative z-20 w-full h-full">
          {/* HERO ACTION RIG ON LEFT */}
          <div
            ref={heroRigRef}
            className="absolute left-[-18px] bottom-[56px] z-[24] w-[245px] h-[285px] pointer-events-none will-change-transform"
          >
            <img
              src={spec.poseAction}
              alt={config.heroName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>

          {/* TARGET ENEMY ON RIGHT RECEIVING BESPOKE ASSAULT */}
          {targetEnemySpriteUrl && (
            <div className="absolute right-[8px] top-[34%] z-[22] w-[198px] h-[220px] flex items-center justify-center pointer-events-none">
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
                <div
                  ref={enemyGlowRef}
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none rounded-full mix-blend-screen"
                  style={{
                    opacity: 0,
                    background: `radial-gradient(circle at 46% 50%, ${spec.colors.secondary}ee 0%, ${spec.colors.primary}99 48%, transparent 74%)`,
                  }}
                />
              </div>

              {hitCount > 0 && lastHitDamage > 0 && (
                <div
                  key={`roster-hit-pop-${hitCount}`}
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
                      color: hitCount >= 5 ? spec.colors.accent : spec.colors.secondary,
                      textShadow: `0 2px 0 ${spec.colors.deep}, 0 0 16px ${spec.colors.primary}`,
                    }}
                  >
                    {lastHitDamage.toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* HERO SIGNATURE PAINTED VFX LAYER (when applicable) */}
          {spec.vfxSprite && (
            <img
              ref={vfxMainRef}
              src={spec.vfxSprite}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`absolute z-[26] object-contain pointer-events-none will-change-transform ${
                spec.choreography === 'dragon_storm_breath'
                  ? 'left-[42%] top-[44%] w-[210px] h-[210px]'
                  : 'left-[71%] top-[49%] w-[250px] h-[250px]'
              }`}
              style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
            />
          )}

          {/* SECONDARY PAINTED VFX LAYER (Stariax slash / Mongraal muzzle flash) */}
          {spec.secondaryVfxSprite && (
            <img
              ref={vfxSubRef}
              src={spec.secondaryVfxSprite}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`absolute z-[27] object-contain pointer-events-none will-change-transform ${
                spec.choreography === 'heavy_lead_barrage'
                  ? 'left-[44%] top-[57%] w-[150px] h-[150px]'
                  : 'left-[72%] top-[48%] w-[235px] h-[235px]'
              }`}
              style={{ opacity: 0, transform: 'translate3d(-50%, -50%, 0)' }}
            />
          )}

          {/* Top-Left Minimalist Hero Signature Callout (zero pills/boxes) */}
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.24em] uppercase"
              style={{
                color: spec.colors.secondary,
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              {spec.barrageTag}
            </div>
            <div
              className="mt-1 w-[132px] h-[2px] -skew-x-12"
              style={{
                background: `linear-gradient(90deg, ${spec.colors.secondary} 0%, ${spec.colors.primary} 58%, transparent 100%)`,
              }}
            />
          </div>

          {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
          {hitCount > 0 && (
            <div
              key={`roster-fgo-counter-${hitCount}`}
              className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
            >
              <div className="flex items-baseline justify-end gap-1.5">
                <span
                  className="text-[38px] leading-none font-black italic tabular-nums"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: spec.colors.accent,
                    textShadow: `0 2px 0 ${spec.colors.deep}, 0 0 14px ${spec.colors.primary}`,
                  }}
                >
                  {hitCount}
                </span>
                <span
                  className="text-[13px] font-black italic uppercase tracking-wider"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    color: spec.colors.secondary,
                    textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                  }}
                >
                  {hitCount === 1 ? 'HIT' : 'HITS'}
                </span>
              </div>

              <div
                className="ml-auto w-[144px] h-[2px] my-1 -skew-x-12"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${spec.colors.primary} 34%, ${spec.colors.secondary} 100%)`,
                }}
              />

              <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/80">
                DAÑO TOTAL
              </div>
              <div
                className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: spec.colors.accent,
                  textShadow: `0 2px 0 ${spec.colors.deep}, 0 0 14px ${spec.colors.primary}`,
                }}
              >
                {damageTally.toLocaleString('es-ES')}
              </div>
              {lastHitDamage > 0 && (
                <div
                  className="text-[11px] font-bold italic tabular-nums mt-0.5"
                  style={{ color: spec.colors.secondary }}
                >
                  +{lastHitDamage.toLocaleString('es-ES')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. UNIFIED 60FPS CANVAS LAYER (LIGHTNING, SLASHES, CHAINS, WEBS, NOTES, PETALS, BULLETS) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
