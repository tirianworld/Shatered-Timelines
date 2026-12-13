import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';
import type { FgoNoblePhantasmConfig } from '../data/fgoNoblePhantasms';
import { HeroCinematicShaderOverlay } from './HeroCinematicShaderOverlay';

import midasRoseGardenBgJpg from '../assets/images/midas_rose_garden_bg_1795942379939.jpg';
import midasRosePoseStandPng from '../assets/images/midas_rose_pose_stand.webp';
import midasRosePoseBlessPng from '../assets/images/midas_rose_pose_bless.webp';
import midasRosePoseCloseupPng from '../assets/images/midas_rose_pose_closeup.webp';
import midasRosePoseTouchPng from '../assets/images/midas_rose_pose_touch.webp';
import midasRosePoseRaisePng from '../assets/images/midas_rose_pose_raise.webp';
import midasRosePoseClimaxPng from '../assets/images/midas_rose_pose_climax.webp';
import midasRoseBudPng from '../assets/images/midas_rose_bud.webp';
import midasRoseHalfPng from '../assets/images/midas_rose_half.webp';
import midasRoseGoldPng from '../assets/images/midas_rose_gold.webp';
import midasRosePetalsAtlasPng from '../assets/images/midas_rose_petals_atlas.webp';
import midasRoseShieldDomePng from '../assets/images/midas_rose_shield_dome.webp';

interface MidasGoldenSoulCinematicProps {
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  ultimateLevel: number;
  hitCount: number;
  damageTally: number;
  lastHitDamage: number;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
  shieldAmount?: number;
  cleansedDebuffs?: number;
}

interface FloatingPetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  sway: number;
  vSway: number;
  seedType: number; // 0: crimson, 1: half-gold, 2: gold, 3: 4-pt star
  transmuteThreshold: number; // 0..1 progress at which crimson becomes gold
  alpha: number;
  depth: number;
}

interface GardenRoseNode {
  xFrac: number;
  yFrac: number;
  baseScale: number;
  bloomDelay: number; // 0..0.48
  goldDelay: number;  // 0.34..0.82
  rotOffset: number;
  transmutedBurstDone: boolean;
}

interface GoldSpark {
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

interface GoldBrillo {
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

interface TransmutePulseRing {
  active: boolean;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRadius: number;
  color: string;
}

const PETAL_COUNT = 46;
const SPARK_POOL_SIZE = 72;
const BRILLO_POOL_SIZE = 38;
const PULSE_POOL_SIZE = 16;
const ATLAS_CELL = 128;

const GOLD_SPARK_COLORS = ['#fef08a', '#facc15', '#f59e0b', '#fefce8', '#fda4af'];
const GOLD_BRILLO_COLORS = ['#fefce8', '#fef08a', '#facc15', '#fbbf24'];

const RITUAL_STAGE_LABELS = [
  'Brotan los Capullos',
  'Rosas Se Abren',
  'Transmutación en Oro',
  'Purificación Total',
  'Escudo de Rosas Áureas',
];

const ROSE_GARDEN_LAYOUT: ReadonlyArray<Omit<GardenRoseNode, 'transmutedBurstDone'>> = [
  { xFrac: 0.14, yFrac: 0.78, baseScale: 0.24, bloomDelay: 0.00, goldDelay: 0.36, rotOffset: -0.18 },
  { xFrac: 0.86, yFrac: 0.77, baseScale: 0.25, bloomDelay: 0.04, goldDelay: 0.40, rotOffset: 0.16 },
  { xFrac: 0.24, yFrac: 0.87, baseScale: 0.28, bloomDelay: 0.08, goldDelay: 0.44, rotOffset: 0.11 },
  { xFrac: 0.76, yFrac: 0.86, baseScale: 0.29, bloomDelay: 0.11, goldDelay: 0.48, rotOffset: -0.12 },
  { xFrac: 0.11, yFrac: 0.56, baseScale: 0.21, bloomDelay: 0.15, goldDelay: 0.54, rotOffset: -0.22 },
  { xFrac: 0.89, yFrac: 0.55, baseScale: 0.22, bloomDelay: 0.18, goldDelay: 0.58, rotOffset: 0.20 },
  { xFrac: 0.36, yFrac: 0.91, baseScale: 0.31, bloomDelay: 0.22, goldDelay: 0.64, rotOffset: -0.08 },
  { xFrac: 0.64, yFrac: 0.90, baseScale: 0.31, bloomDelay: 0.25, goldDelay: 0.68, rotOffset: 0.09 },
  { xFrac: 0.27, yFrac: 0.40, baseScale: 0.18, bloomDelay: 0.28, goldDelay: 0.73, rotOffset: -0.14 },
  { xFrac: 0.73, yFrac: 0.39, baseScale: 0.18, bloomDelay: 0.31, goldDelay: 0.77, rotOffset: 0.14 },
];

const PRELOAD_URLS = [
  midasRoseGardenBgJpg,
  midasRosePoseStandPng,
  midasRosePoseBlessPng,
  midasRosePoseCloseupPng,
  midasRosePoseTouchPng,
  midasRosePoseRaisePng,
  midasRosePoseClimaxPng,
  midasRoseBudPng,
  midasRoseHalfPng,
  midasRoseGoldPng,
  midasRosePetalsAtlasPng,
  midasRoseShieldDomePng,
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function drawGoldBrillo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.01 || size <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp01(alpha);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.45);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.32, color);
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  const arm = size * 1.65;
  const waist = size * 0.22;
  ctx.moveTo(0, -arm);
  ctx.quadraticCurveTo(waist * 0.65, -waist * 0.65, arm, 0);
  ctx.quadraticCurveTo(waist * 0.65, waist * 0.65, 0, arm);
  ctx.quadraticCurveTo(-waist * 0.65, waist * 0.65, -arm, 0);
  ctx.quadraticCurveTo(-waist * 0.65, -waist * 0.65, 0, -arm);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const MidasGoldenSoulCinematic: React.FC<MidasGoldenSoulCinematicProps> = ({
  phase,
  config,
  ultimateLevel,
  hitCount,
  shieldAmount = 0,
  cleansedDebuffs = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageCameraRef = useRef<HTMLDivElement | null>(null);
  const poseTouchRef = useRef<HTMLImageElement | null>(null);
  const poseRaiseRef = useRef<HTMLImageElement | null>(null);
  const poseClimaxRef = useRef<HTMLImageElement | null>(null);
  const shieldDomeWrapRef = useRef<HTMLDivElement | null>(null);

  const phaseRef = useRef<FgoCinematicPhase>(phase);
  const hitCountRef = useRef<number>(hitCount);
  const prevHitCountRef = useRef<number>(0);

  phaseRef.current = phase;
  hitCountRef.current = hitCount;

  useEffect(() => {
    PRELOAD_URLS.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };

    const atlasImg = loadImg(midasRosePetalsAtlasPng);
    const budImg = loadImg(midasRoseBudPng);
    const halfImg = loadImg(midasRoseHalfPng);
    const goldImg = loadImg(midasRoseGoldPng);

    const petals: FloatingPetalParticle[] = Array.from({ length: PETAL_COUNT }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: rand(-14, 16),
      vy: rand(-48, -18),
      size: rand(14, 29),
      rot: rand(0, Math.PI * 2),
      vRot: rand(-2.2, 2.2),
      sway: rand(0, Math.PI * 2),
      vSway: rand(1.4, 3.4),
      seedType: i % 4 === 3 ? 3 : 0,
      transmuteThreshold: 0.22 + (i / PETAL_COUNT) * 0.68,
      alpha: rand(0.55, 0.94),
      depth: rand(0.55, 1.3),
    }));

    const roseNodes: GardenRoseNode[] = ROSE_GARDEN_LAYOUT.map((n) => ({
      ...n,
      transmutedBurstDone: false,
    }));

    const sparks: GoldSpark[] = Array.from({ length: SPARK_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      len: 14,
      life: 0,
      maxLife: 0.4,
      color: GOLD_SPARK_COLORS[0],
    }));

    const brillos: GoldBrillo[] = Array.from({ length: BRILLO_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 10,
      life: 0,
      maxLife: 0.55,
      rot: 0,
      vRot: 0,
      color: GOLD_BRILLO_COLORS[0],
    }));

    const pulses: TransmutePulseRing[] = Array.from({ length: PULSE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      age: 0,
      maxAge: 0.55,
      maxRadius: 90,
      color: '#facc15',
    }));

    const spawnPulse = (x: number, y: number, maxRadius: number, color = '#fde047') => {
      const slot = pulses.find((p) => !p.active) || pulses[0];
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.age = 0;
      slot.maxAge = 0.52;
      slot.maxRadius = maxRadius;
      slot.color = color;
    };

    const spawnSparkBurst = (cx: number, cy: number, count: number, colorOverride?: string) => {
      let spawned = 0;
      for (let i = 0; i < SPARK_POOL_SIZE && spawned < count; i++) {
        const sp = sparks[i];
        if (!sp.active) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(80, 290);
          sp.active = true;
          sp.x = cx + rand(-10, 10);
          sp.y = cy + rand(-10, 10);
          sp.vx = Math.cos(ang) * spd;
          sp.vy = Math.sin(ang) * spd - 40;
          sp.len = rand(12, 30);
          sp.life = 0;
          sp.maxLife = rand(0.26, 0.55);
          sp.color = colorOverride || GOLD_SPARK_COLORS[(Math.random() * GOLD_SPARK_COLORS.length) | 0];
          spawned++;
        }
      }
    };

    const spawnBrilloBurst = (cx: number, cy: number, count: number) => {
      let spawned = 0;
      for (let i = 0; i < BRILLO_POOL_SIZE && spawned < count; i++) {
        const b = brillos[i];
        if (!b.active) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(32, 170);
          b.active = true;
          b.x = cx + rand(-20, 20);
          b.y = cy + rand(-20, 20);
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd - 26;
          b.size = rand(8, 17);
          b.life = 0;
          b.maxLife = rand(0.38, 0.72);
          b.rot = rand(0, Math.PI);
          b.vRot = rand(-3.0, 3.0);
          b.color = GOLD_BRILLO_COLORS[(Math.random() * GOLD_BRILLO_COLORS.length) | 0];
          spawned++;
        }
      }
    };

    let barrageAge = 0;
    let totalTransmuteProgress = 0;
    let shieldDomeAlpha = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const triggerRitualBeat = (beatIndex: number, w: number, h: number) => {
      const cx = w * 0.5;
      const cy = h * 0.54;
      if (beatIndex <= 2) {
        spawnPulse(cx, cy + 40, Math.min(w, h) * 0.42, '#fb7185');
        spawnBrilloBurst(cx, cy, 6);
      } else if (beatIndex === 3) {
        spawnPulse(cx, cy, Math.min(w, h) * 0.58, '#facc15');
        spawnSparkBurst(cx, cy, 18);
        spawnBrilloBurst(cx, cy, 10);
      } else if (beatIndex === 4) {
        // Cleansing golden radiance burst dissolving dark debuff wisps
        spawnPulse(cx, cy, Math.min(w, h) * 0.68, '#fef08a');
        spawnSparkBurst(cx, cy, 22, '#fef08a');
        spawnBrilloBurst(cx, cy, 12);
      } else {
        // Stage 5: Shield mandala lock-in
        spawnPulse(cx, cy, Math.min(w, h) * 0.82, '#fefce8');
        spawnSparkBurst(cx, cy, 28, '#facc15');
        spawnBrilloBurst(cx, cy, 16);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const dpr = getVfxCanvasDpr();
      const w = canvas.clientWidth || 390;
      const h = canvas.clientHeight || 580;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const curPhase = phaseRef.current;
      const curBeat = hitCountRef.current;
      const isRitualActive = curPhase === 'barrage' || curPhase === 'climax' || curPhase === 'total';

      if (curPhase === 'cutin' || curPhase === 'truename') {
        barrageAge = 0;
        totalTransmuteProgress = 0;
        shieldDomeAlpha = 0;
        prevHitCountRef.current = 0;
        for (const n of roseNodes) n.transmutedBurstDone = false;
      }

      if (isRitualActive) {
        barrageAge += dt;
        const targetTransmute = clamp01(Math.max(barrageAge / 1.42, (curBeat - 0.3) / 4.2));
        totalTransmuteProgress += (targetTransmute - totalTransmuteProgress) * Math.min(1, dt * 8);
      }

      if (curBeat > prevHitCountRef.current && curBeat > 0) {
        for (let b = prevHitCountRef.current + 1; b <= curBeat; b++) {
          triggerRitualBeat(b, w, h);
        }
        prevHitCountRef.current = curBeat;
      }

      // Smooth 3-pose choreography during barrage -> climax -> total:
      // 0..0.46s: touch (hand reaching out gently transforming the garden roses)
      // 0.46..1.05s: raise (arms lifted summoning blooms & purification)
      // 1.05s+: climax (hands in golden prayer inside sacred rose shield mandala)
      const poseTouchEl = poseTouchRef.current;
      const poseRaiseEl = poseRaiseRef.current;
      const poseClimaxEl = poseClimaxRef.current;
      if (poseTouchEl && poseRaiseEl && poseClimaxEl && isRitualActive) {
        const wTouch = 1 - smoothstep(0.38, 0.56, barrageAge);
        const wRaise =
          smoothstep(0.36, 0.54, barrageAge) * (1 - smoothstep(0.95, 1.18, barrageAge));
        const wClimax = smoothstep(0.92, 1.16, barrageAge);

        const floatY = Math.sin(now * 0.0036) * 5;
        poseTouchEl.style.opacity = wTouch.toFixed(3);
        poseTouchEl.style.transform = `translate3d(0, ${(floatY * 0.7).toFixed(1)}px, 0) scale(${(1 + (1 - wTouch) * 0.03).toFixed(3)})`;

        poseRaiseEl.style.opacity = wRaise.toFixed(3);
        poseRaiseEl.style.transform = `translate3d(0, ${(floatY - 6 * wRaise).toFixed(1)}px, 0) scale(${(0.98 + 0.04 * wRaise).toFixed(3)})`;

        poseClimaxEl.style.opacity = wClimax.toFixed(3);
        poseClimaxEl.style.transform = `translate3d(0, ${(floatY - 8 * wClimax).toFixed(1)}px, 0) scale(${(0.99 + 0.05 * wClimax).toFixed(3)})`;
      }

      // Smooth Mandala Shield Dome entrance from Beat 3.5 onward
      const targetShieldAlpha =
        curPhase === 'climax' || curPhase === 'total'
          ? 0.96
          : isRitualActive
            ? smoothstep(0.58, 0.95, totalTransmuteProgress) * 0.86
            : 0;
      shieldDomeAlpha += (targetShieldAlpha - shieldDomeAlpha) * Math.min(1, dt * 7);
      if (shieldDomeWrapRef.current) {
        const domeScale = 0.72 + shieldDomeAlpha * 0.30 + Math.sin(now * 0.004) * 0.015;
        shieldDomeWrapRef.current.style.opacity = shieldDomeAlpha.toFixed(3);
        shieldDomeWrapRef.current.style.transform = `translate(-50%, -50%) scale(${domeScale.toFixed(3)}) rotate(${((now * 0.014) % 360).toFixed(1)}deg)`;
      }

      // Gentle camera drift (breathing sanctuary sway, zero violent hit shake)
      if (stageCameraRef.current) {
        const swayX = Math.sin(now * 0.0018) * (isRitualActive ? 3.0 : 1.5);
        const swayY = Math.cos(now * 0.0022) * (isRitualActive ? 2.5 : 1.2);
        stageCameraRef.current.style.transform = `translate3d(${swayX.toFixed(1)}px, ${swayY.toFixed(1)}px, 0)`;
      }

      const atlasReady = atlasImg.complete && atlasImg.naturalWidth > 0;
      const budReady = budImg.complete && budImg.naturalWidth > 0;
      const halfReady = halfImg.complete && halfImg.naturalWidth > 0;
      const goldReady = goldImg.complete && goldImg.naturalWidth > 0;

      // 1. GARDEN ROSES OPENING & TRANSMUTING INTO 24K GOLD DURING RITUAL
      if (isRitualActive && budReady && halfReady && goldReady) {
        const p = totalTransmuteProgress;
        for (let i = 0; i < roseNodes.length; i++) {
          const rn = roseNodes[i];
          const sproutT = smoothstep(rn.bloomDelay, rn.bloomDelay + 0.22, p);
          if (sproutT <= 0.01) continue;

          const openT = smoothstep(rn.bloomDelay + 0.14, rn.goldDelay, p);
          const goldT = smoothstep(rn.goldDelay, Math.min(1, rn.goldDelay + 0.20), p);

          const rx = rn.xFrac * w;
          const ry = rn.yFrac * h + (1 - sproutT) * 26 + Math.sin(now * 0.0026 + i) * 3.5;

          if (goldT >= 0.72 && !rn.transmutedBurstDone) {
            rn.transmutedBurstDone = true;
            spawnPulse(rx, ry, 58, '#facc15');
            spawnSparkBurst(rx, ry, 6, '#fef08a');
            spawnBrilloBurst(rx, ry, 3);
          }

          const baseW = Math.min(w, h) * rn.baseScale * (0.55 + 0.45 * sproutT) * (1 + goldT * 0.12);
          const rot = rn.rotOffset + Math.sin(now * 0.002 + i * 1.1) * 0.05;

          // Subtle radiant gold under-glow as the rose turns gold
          if (goldT > 0.08) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowR = baseW * (0.65 + goldT * 0.35);
            const gGrad = ctx.createRadialGradient(rx, ry, 2, rx, ry, glowR);
            gGrad.addColorStop(0, `rgba(254, 240, 138, ${(goldT * 0.46).toFixed(3)})`);
            gGrad.addColorStop(0.55, `rgba(250, 204, 21, ${(goldT * 0.22).toFixed(3)})`);
            gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = gGrad;
            ctx.beginPath();
            ctx.arc(rx, ry, glowR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const drawRoseStage = (img: HTMLImageElement, alphaMul: number, scaleMul: number) => {
            if (alphaMul <= 0.01) return;
            const rw = baseW * scaleMul;
            const rh = (rw * img.naturalHeight) / Math.max(1, img.naturalWidth);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(rot);
            ctx.globalAlpha = clamp01(sproutT * alphaMul);
            ctx.drawImage(img, -rw * 0.5, -rh * 0.5, rw, rh);
            ctx.restore();
          };

          // Smooth morph: bud -> half-opened crimson/gold -> pure 24k gold rose
          const budW = 1 - smoothstep(0.15, 0.55, openT);
          const halfW = smoothstep(0.10, 0.45, openT) * (1 - goldT);
          const goldW = goldT;

          drawRoseStage(budImg, budW, 0.88 + 0.12 * openT);
          drawRoseStage(halfImg, halfW, 0.94 + 0.08 * openT);
          drawRoseStage(goldImg, goldW, 0.96 + 0.08 * goldT);
        }
      }

      // 2. FLOATING ROSE PETALS (CRIMSON -> HALF-GOLD -> 24K GOLD) & 4-PT STARS
      const petalOpacity = curPhase === 'smashcut' ? 0.22 : 1;
      for (let i = 0; i < PETAL_COUNT; i++) {
        const pt = petals[i];
        pt.x += (pt.vx * pt.depth + Math.sin(pt.sway) * 20) * (dt / w);
        pt.y += pt.vy * pt.depth * (dt / h);
        pt.rot += pt.vRot * dt;
        pt.sway += pt.vSway * dt;

        if (pt.y < -0.1) {
          pt.y = 1.08;
          pt.x = Math.random();
        }
        if (pt.x < -0.08) pt.x = 1.06;
        if (pt.x > 1.08) pt.x = -0.06;

        const px = pt.x * w;
        const py = pt.y * h;

        if (atlasReady) {
          let cellIdx = pt.seedType;
          if (pt.seedType !== 3) {
            if (totalTransmuteProgress >= pt.transmuteThreshold + 0.16) {
              cellIdx = 2; // Pure gold petal
            } else if (totalTransmuteProgress >= pt.transmuteThreshold) {
              cellIdx = 1; // Half crimson / half gold petal
            } else {
              cellIdx = 0; // Crimson petal
            }
          }
          const cellX = (cellIdx % 2) * ATLAS_CELL;
          const cellY = Math.floor(cellIdx / 2) * ATLAS_CELL;
          const drawSz = pt.size * pt.depth * (0.85 + 0.2 * Math.sin(pt.sway * 1.4));

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pt.rot);
          ctx.globalCompositeOperation = cellIdx === 3 ? 'lighter' : 'source-over';
          ctx.globalAlpha = pt.alpha * petalOpacity;
          ctx.drawImage(
            atlasImg,
            cellX,
            cellY,
            ATLAS_CELL,
            ATLAS_CELL,
            -drawSz * 0.5,
            -drawSz * 0.5,
            drawSz,
            drawSz
          );
          ctx.restore();
        }
      }

      // 3. ADDITIVE GOLDEN PURIFICATION RINGS, SPARKS & DIAMOND BRILLOS
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < PULSE_POOL_SIZE; i++) {
        const pr = pulses[i];
        if (!pr.active) continue;
        pr.age += dt;
        if (pr.age >= pr.maxAge) {
          pr.active = false;
          continue;
        }
        const t = pr.age / pr.maxAge;
        const alpha = Math.pow(1 - t, 1.55) * 0.85;
        const rad = 10 + pr.maxRadius * Math.pow(t, 0.72);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 3.2 * (1 - t * 0.6);
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, rad, rad * 0.62, -0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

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
        sp.vx *= Math.exp(-4.2 * dt);
        sp.vy += 120 * dt;
        const spd = Math.hypot(sp.vx, sp.vy) || 1;
        const tx = sp.x - (sp.vx / spd) * sp.len * (1 - stFrac * 0.45);
        const ty = sp.y - (sp.vy / spd) * sp.len * (1 - stFrac * 0.45);

        ctx.globalAlpha = Math.pow(1 - stFrac, 1.35) * 0.94;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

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
        drawGoldBrillo(ctx, b.x, b.y, b.size * bScale, b.rot, b.color, bAlpha);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const npLv = Math.max(1, ultimateLevel);
  const shieldDefMultiplier = 5 + (npLv - 1);
  const inCutin = phase === 'cutin';
  const inTruename = phase === 'truename';
  const inCutinOrTruename = inCutin || inTruename;
  const inSmashcut = phase === 'smashcut';
  const inBarrage = phase === 'barrage' || phase === 'climax';
  const inBarrageOrTotal = inBarrage || phase === 'total';
  const ritualStage = Math.min(5, Math.max(1, hitCount || 1));

  return (
    <div
      ref={stageCameraRef}
      className="relative z-20 flex-1 w-full h-full overflow-hidden flex items-center justify-center will-change-transform"
    >
      {/* 1. SUNLIT MARBLE TERRACE ROSE GARDEN BACKGROUND */}
      <img
        src={midasRoseGardenBgJpg}
        alt="Jardín celestial de rosas bajo luz dorada"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out"
        style={{
          transform:
            phase === 'smashcut'
              ? 'scale(1.16) translate3d(0, -8px, 0)'
              : inBarrage
                ? 'scale(1.09) translate3d(0, -4px, 0)'
                : phase === 'truename'
                  ? 'scale(1.05) translate3d(0, -3px, 0)'
                  : 'scale(1.01)',
        }}
      />

      {/* Warm Rose-Gold Sunlit Vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[4] transition-opacity duration-500"
        style={{
          background:
            phase === 'smashcut'
              ? 'radial-gradient(circle at 50% 45%, rgba(254,240,138,0.34) 0%, rgba(225,29,72,0.22) 52%, rgba(22,12,8,0.72) 100%)'
              : 'radial-gradient(circle at 50% 46%, rgba(254,249,195,0.18) 0%, rgba(251,113,133,0.10) 48%, rgba(16,10,6,0.68) 100%)',
        }}
      />

      {/* GPU WEBGL ROSE-GARDEN TO GOLDEN SANCTUARY SHADER */}
      <HeroCinematicShaderOverlay
        variant="midas_gold"
        phase={phase}
        hitCount={hitCount}
        className="absolute inset-0 w-full h-full z-[10]"
      />

      {/* 2 & 3. CONTINUOUS BEAT 1 -> BEAT 2 (CUTIN -> TRUENAME) */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex flex-col items-center justify-end pointer-events-none transition-opacity duration-300 ease-out"
        style={{ opacity: inCutinOrTruename ? 1 : 0 }}
      >
        <div
          className="absolute top-6 inset-x-0 text-center z-30 px-4 transition-opacity duration-300"
          style={{ opacity: inCutin ? 1 : 0 }}
        >
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: '#fef08a',
              textShadow: '0 2px 10px rgba(0,0,0,0.96)',
            }}
          >
            SANTUARIO DE ROSAS ÁUREAS · {config.npClassification}
          </div>
          <div
            className="mx-auto mt-1.5 w-28 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #fb7185, #fef08a, #eab308, transparent)',
            }}
          />
        </div>

        {/* Continuous Midas Stand -> Levitating Open-Arms Blessing */}
        <div
          className="relative w-[340px] h-[392px] flex items-end justify-center transition-transform duration-500 ease-out"
          style={{
            transform: inTruename
              ? 'translate3d(0, -116px, 0) scale(1.03)'
              : 'translate3d(0, -40px, 0) scale(1)',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-2 bottom-2 h-[335px] rounded-full blur-2xl pointer-events-none transition-opacity duration-500"
            style={{
              opacity: inTruename ? 0.92 : 0.72,
              background:
                'radial-gradient(ellipse at 50% 56%, rgba(254,240,138,0.56) 0%, rgba(244,63,94,0.22) 48%, transparent 78%)',
            }}
          />
          {inCutin && (
            <img
              src={midasRosePoseStandPng}
              alt="Midas Niña en oración rodeada por el jardín de rosas"
              referrerPolicy="no-referrer"
              className="absolute bottom-0 z-10 w-[260px] h-[350px] object-contain kairon-stand-to-draw"
              style={{
                filter: 'drop-shadow(0 0 18px rgba(234,179,8,0.62))',
              }}
            />
          )}
          <img
            src={midasRosePoseBlessPng}
            alt="Midas Niña abriendo los brazos para bendecir el jardín"
            referrerPolicy="no-referrer"
            className={`absolute bottom-0 z-20 w-[332px] h-[386px] object-contain ${
              inCutin ? 'kairon-draw-follow' : 'animate-[heroIdleFloat_2.1s_ease-in-out_infinite]'
            }`}
            style={{
              filter:
                'drop-shadow(0 0 22px rgba(250,204,21,0.78)) drop-shadow(0 0 8px rgba(254,249,195,0.55))',
            }}
          />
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
                'linear-gradient(90deg, transparent 0%, rgba(22,12,6,0.82) 18%, rgba(30,16,8,0.92) 50%, rgba(22,12,6,0.82) 82%, transparent 100%)',
            }}
          />
          <div
            className="w-[82%] h-[1.5px] mb-2.5"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, #f43f5e 22%, #fef08a 50%, #eab308 78%, transparent 100%)',
            }}
          />
          <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
            <span style={{ color: '#fef08a' }}>{config.epithet}</span>
            <span className="text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-200/95">PURIFICACIÓN Y ESCUDO</span>
          </div>
          <h2
            className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
            style={{
              backgroundImage:
                'linear-gradient(180deg, #fefce8 8%, #fef08a 48%, #eab308 96%)',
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
                'linear-gradient(90deg, transparent 0%, #854d0e 20%, #fef08a 50%, #854d0e 80%, transparent 100%)',
            }}
          />
          <div
            className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
            style={{ color: '#fef9c3' }}
          >
            Escudo Áureo {shieldDefMultiplier}x DEF Equipo · 0% Daño
          </div>
        </div>
      </div>

      {/* 4. BEAT 3 (SMASHCUT): LUMINOUS GOLDEN-EYED ANIME CLOSE-UP WITH SMOOTH RADIAL MASK */}
      <div
        className="absolute inset-0 z-20 w-full h-full flex items-end justify-center overflow-hidden pointer-events-none transition-all duration-200 ease-out"
        style={{
          opacity: inSmashcut ? 1 : 0,
          transform: inSmashcut ? 'scale(1)' : 'scale(1.06)',
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-[-10%] top-[24%] h-[230px] -rotate-[6deg] opacity-75 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(244,63,94,0.75) 20%, rgba(254,240,138,0.88) 54%, rgba(234,179,8,0.75) 82%, transparent 100%)',
          }}
        />
        <img
          src={midasRosePoseCloseupPng}
          alt="Primer plano de Midas Niña con ojos dorados brillantes"
          referrerPolicy="no-referrer"
          className={`relative z-10 w-[404px] h-[440px] object-contain ${
            inSmashcut ? 'kairon-closeup-aim' : ''
          }`}
          style={{
            filter:
              'drop-shadow(0 0 24px rgba(250,204,21,0.78)) drop-shadow(0 0 10px rgba(254,249,195,0.52))',
            WebkitMaskImage:
              'radial-gradient(ellipse 95% 94% at 50% 52%, #000 72%, rgba(0,0,0,0.45) 90%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 95% 94% at 50% 52%, #000 72%, rgba(0,0,0,0.45) 90%, transparent 100%)',
          }}
        />
      </div>

      {/* 5. BEAT 4 & 5: ROSE GARDEN BLOOM -> GOLDEN TRANSMUTATION -> MANDALA SHIELD BARRIER */}
      <div
        className="relative z-20 w-full h-full transition-opacity duration-200 ease-out"
        style={{ opacity: inBarrageOrTotal ? 1 : 0 }}
      >
        {/* Sacred Rotating Golden Rose Mandala Shield Behind/Around Midas */}
        <div
          ref={shieldDomeWrapRef}
          aria-hidden="true"
          className="absolute left-1/2 top-[54%] z-[14] w-[356px] h-[356px] pointer-events-none will-change-transform"
          style={{ opacity: 0, transform: 'translate(-50%, -50%) scale(0.72)' }}
        >
          <div
            className="absolute inset-2 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.28) 0%, rgba(250,204,21,0.16) 52%, transparent 74%)',
            }}
          />
          <img
            src={midasRoseShieldDomePng}
            alt="Mandala sagrada de rosas doradas del Escudo Áureo"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
            style={{
              filter:
                'drop-shadow(0 0 22px rgba(250,204,21,0.85)) drop-shadow(0 0 8px rgba(254,252,232,0.55))',
            }}
          />
        </div>

        {/* Centered Midas 3-Pose Support Rig */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[38px] z-20 w-[300px] h-[380px] pointer-events-none">
          <img
            ref={poseTouchRef}
            src={midasRosePoseTouchPng}
            alt="Midas Niña invocando una rosa dorada sobre su palma"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 1,
              filter: 'drop-shadow(0 0 18px rgba(250,204,21,0.72))',
            }}
          />
          <img
            ref={poseRaiseRef}
            src={midasRosePoseRaisePng}
            alt="Midas Niña alzando sus manos para purificar y transmutar las rosas en oro"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter:
                'drop-shadow(0 0 22px rgba(254,240,138,0.85)) drop-shadow(0 0 8px rgba(234,179,8,0.6))',
            }}
          />
          <img
            ref={poseClimaxRef}
            src={midasRosePoseClimaxPng}
            alt="Midas Niña en oración radiante sellando el Escudo Áureo"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-contain will-change-transform"
            style={{
              opacity: 0,
              filter:
                'drop-shadow(0 0 26px rgba(250,204,21,0.92)) drop-shadow(0 0 10px rgba(254,252,232,0.72))',
            }}
          />
        </div>

        {/* Top-Left Ritual Stage Indicator (Non-damage support ritual) */}
        {inBarrage && (
          <div className="absolute top-4 left-4 z-40 pointer-events-none">
            <div
              className="text-[9px] font-black tracking-[0.22em] uppercase"
              style={{
                color: '#fef08a',
                textShadow: '0 2px 6px rgba(0,0,0,0.95)',
              }}
            >
              {RITUAL_STAGE_LABELS[ritualStage - 1]}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const reached = ritualStage >= n;
                const isLatest = ritualStage === n;
                return (
                  <span
                    key={n}
                    className="block h-[4px] -skew-x-12 transition-all duration-150"
                    style={{
                      width: n === 5 ? '22px' : '14px',
                      backgroundColor: reached
                        ? isLatest
                          ? '#fefce8'
                          : '#eab308'
                        : 'rgba(255,255,255,0.22)',
                      boxShadow: reached ? '0 0 10px rgba(250,204,21,0.95)' : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Top-Right Support Shield & Purification Counter (Zero Damage Counter!) */}
        {inBarrage && (
          <div
            key={`midas-shield-counter-${ritualStage}`}
            className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
          >
            <div className="text-[9px] font-black tracking-[0.22em] uppercase text-emerald-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {cleansedDebuffs > 0
                ? `PURIFICADO (${cleansedDebuffs} DESVENTAJA${cleansedDebuffs === 1 ? '' : 'S'})`
                : 'PUREZA TOTAL · 0 DESVENTAJAS'}
            </div>
            <div
              className="ml-auto w-[158px] h-[2px] my-1 -skew-x-12"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #eab308 34%, #fef08a 100%)',
              }}
            />
            <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-amber-200/90">
              ESCUDO ÁUREO ({shieldDefMultiplier}x DEF EQUIPO)
            </div>
            <div
              className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#fefce8',
                textShadow: '0 2px 0 #854d0e, 0 0 14px rgba(250,204,21,0.92)',
              }}
            >
              +{shieldAmount.toLocaleString('es-ES')}
            </div>
          </div>
        )}
      </div>

      {/* 6. UNIFIED 60FPS BLOOMING ROSES, GOLD TRANSMUTATION, PETALS & BRILLOS CANVAS */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full z-30 pointer-events-none"
      />
    </div>
  );
};
