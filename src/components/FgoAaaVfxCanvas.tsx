import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import type { FgoStageLayout } from '../data/fgoNoblePhantasms';
import { getHeroAaaVfxRecipe, type HeroAaaVfxMode, type HeroAaaVfxRecipe } from '../data/heroAaaVfxRecipes';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';

interface FgoAaaVfxCanvasProps {
  heroId: string;
  phase: FgoCinematicPhase;
  stageLayout: FgoStageLayout;
  hitCount: number;
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  shape: 'dot' | 'diamond' | 'streak' | 'drop' | 'coin' | 'shard' | 'bone' | 'rock' | 'petal' | 'feather' | 'page' | 'snowflake' | 'casing';
  rot: number;
  vRot: number;
  stroke?: string;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
  color2: string;
  lineWidth: number;
  style: 'ring' | 'hex' | 'rune' | 'equalizer' | 'jagged' | 'heart' | 'reticle';
  rot: number;
}

interface SlashArc {
  x: number;
  y: number;
  radius: number;
  angle: number;
  sweep: number;
  thickness: number;
  life: number;
  maxLife: number;
  color: string;
  core: string;
  ink: string;
  dir: number;
}

interface SoulWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  turnSpeed: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  hi: string;
  ink: string;
  trail: Pt[];
  isSkull: boolean;
  phaseOffset: number;
}

interface BulletStreak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  width: number;
  life: number;
  maxLife: number;
  color: string;
  hi: string;
  ink: string;
  heavy: boolean;
}

interface FlamePlume {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  inner: string;
  ink: string;
  wobble: number;
}

interface IceSpike {
  x: number;
  y: number;
  angle: number;
  len: number;
  maxLen: number;
  width: number;
  life: number;
  maxLife: number;
  c1: string;
  c2: string;
  hi: string;
  ink: string;
}

interface MusicNoteEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  hi: string;
  ink: string;
  kind: 'eighth' | 'beamed' | 'clef';
  wobble: number;
  rot: number;
}

interface LightningBolt {
  points: Pt[];
  branches: Pt[][];
  life: number;
  maxLife: number;
  color: string;
  hi: string;
  width: number;
}

interface EnergyLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: string;
  hi: string;
  width: number;
  style: 'chain' | 'web' | 'lance' | 'pillar' | 'constellation';
}

interface CometEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  hi: string;
  ink: string;
  trail: Pt[];
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function buildLightningPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  steps: number
): Pt[] {
  let pts: Pt[] = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let curDisp = displace;
  for (let s = 0; s < steps; s++) {
    const next: Pt[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * curDisp;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(b);
    }
    pts = next;
    curDisp *= 0.55;
  }
  return pts;
}

function getImpactPoint(w: number, h: number, layout: FgoStageLayout): Pt {
  if (layout === 'sky_descent') return { x: w * 0.50, y: h * 0.63 };
  if (layout === 'center_stage') return { x: w * 0.50, y: h * 0.37 };
  if (layout === 'encircle') return { x: w * 0.52, y: h * 0.49 };
  return { x: w * 0.56, y: h * 0.47 };
}

function getOriginPoint(w: number, h: number, layout: FgoStageLayout): Pt {
  if (layout === 'sky_descent') return { x: w * 0.50, y: h * 0.16 };
  if (layout === 'center_stage') return { x: w * 0.50, y: h * 0.84 };
  if (layout === 'encircle') return { x: w * 0.22, y: h * 0.52 };
  return { x: w * 0.18, y: h * 0.78 };
}

export const FgoAaaVfxCanvas: React.FC<FgoAaaVfxCanvasProps> = ({
  heroId,
  phase,
  stageLayout,
  hitCount,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    heroId,
    phase,
    stageLayout,
    hitCount,
    pendingBursts: 0,
    prevHitCount: hitCount,
    prevPhase: phase,
  });

  if (stateRef.current.prevHitCount !== hitCount) {
    stateRef.current.prevHitCount = hitCount;
    if (hitCount > 0) {
      stateRef.current.pendingBursts += 1;
    }
  }
  if (stateRef.current.prevPhase !== phase) {
    stateRef.current.prevPhase = phase;
    if (phase === 'climax') {
      stateRef.current.pendingBursts += 2;
    }
  }
  stateRef.current.heroId = heroId;
  stateRef.current.phase = phase;
  stateRef.current.stageLayout = stageLayout;
  stateRef.current.hitCount = hitCount;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sparks: Spark[] = [];
    const shockwaves: Shockwave[] = [];
    const slashes: SlashArc[] = [];
    const souls: SoulWisp[] = [];
    const bullets: BulletStreak[] = [];
    const flames: FlamePlume[] = [];
    const iceSpikes: IceSpike[] = [];
    const notes: MusicNoteEntity[] = [];
    const bolts: LightningBolt[] = [];
    const lines: EnergyLine[] = [];
    const comets: CometEntity[] = [];

    let emitAccum = 0;
    let ambientAccum = 0;
    let totalTime = 0;
    let lastMs = performance.now();
    let rafId = 0;
    let isDisposed = false;

    const spawnRadialSparks = (
      cx: number,
      cy: number,
      count: number,
      recipe: HeroAaaVfxRecipe,
      shape: Spark['shape'] = 'streak',
      speedMin = 120,
      speedMax = 440,
      gravity = 120
    ) => {
      for (let i = 0; i < count; i++) {
        if (sparks.length > 260) break;
        const a = rand(0, Math.PI * 2);
        const spd = rand(speedMin, speedMax);
        const col = i % 3 === 0 ? recipe.hi : i % 2 === 0 ? recipe.c1 : recipe.c2;
        sparks.push({
          x: cx + rand(-18, 18),
          y: cy + rand(-18, 18),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: rand(0.32, 0.72),
          size: rand(4, 11),
          color: col,
          gravity,
          drag: 0.94,
          shape,
          rot: a,
          vRot: rand(-9, 9),
          stroke: recipe.ink,
        });
      }
    };

    const spawnHeroBurst = (
      w: number,
      h: number,
      mode: HeroAaaVfxMode,
      recipe: HeroAaaVfxRecipe,
      layout: FgoStageLayout,
      isClimax: boolean
    ) => {
      const imp = getImpactPoint(w, h, layout);
      const orig = getOriginPoint(w, h, layout);
      const mult = isClimax ? 1.55 : 1.0;

      // Mode-specific AAA impact burst!
      switch (mode) {
        case 'soul_tempest': {
          // MAGORDITO: Swirling aquamarine screaming souls, skulls & spectral chains!
          const count = Math.round(9 * mult);
          for (let i = 0; i < count; i++) {
            const ang = rand(0, Math.PI * 2);
            const dist = rand(125, 220);
            const sx = imp.x + Math.cos(ang) * dist;
            const sy = imp.y + Math.sin(ang) * dist;
            const toCenter = Math.atan2(imp.y - sy, imp.x - sx) + rand(-0.65, 0.65);
            const spd = rand(210, 360);
            souls.push({
              x: sx,
              y: sy,
              vx: Math.cos(toCenter) * spd,
              vy: Math.sin(toCenter) * spd,
              angle: toCenter,
              turnSpeed: (i % 2 === 0 ? 1 : -1) * rand(2.2, 4.4),
              size: rand(12, 22),
              life: 0,
              maxLife: rand(0.58, 0.96),
              color: i % 2 === 0 ? recipe.c2 : recipe.c1,
              hi: recipe.hi,
              ink: recipe.ink,
              trail: [{ x: sx, y: sy }],
              isSkull: i % 3 === 0,
              phaseOffset: rand(0, Math.PI * 2),
            });
          }
          // Spectral aquamarine chains lashing across target
          for (let k = 0; k < 2; k++) {
            const a = rand(0, Math.PI * 2);
            lines.push({
              x1: imp.x + Math.cos(a) * 240,
              y1: imp.y + Math.sin(a) * 240,
              x2: imp.x - Math.cos(a) * 240,
              y2: imp.y - Math.sin(a) * 240,
              life: 0,
              maxLife: 0.45,
              color: recipe.c1,
              hi: recipe.c2,
              width: 9,
              style: 'chain',
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 18,
            maxR: 165 * mult,
            life: 0,
            maxLife: 0.48,
            color: recipe.c2,
            color2: recipe.c1,
            lineWidth: 6,
            style: 'ring',
            rot: 0,
          });
          spawnRadialSparks(imp.x, imp.y, 18, recipe, 'diamond', 90, 340, -60);
          break;
        }

        case 'gunfire_barrage':
        case 'heavy_gatling': {
          // KAIRON & MONGRAAL: Supersonic gunfire bullet barrage, tracers, brass casings, muzzle smoke & reticles!
          const heavy = mode === 'heavy_gatling';
          const count = Math.round((heavy ? 6 : 9) * mult);
          for (let i = 0; i < count; i++) {
            const sx = orig.x + rand(-24, 34);
            const sy = orig.y + rand(-28, 22);
            const tx = imp.x + rand(-48, 48);
            const ty = imp.y + rand(-54, 54);
            const ang = Math.atan2(ty - sy, tx - sx);
            const spd = rand(heavy ? 760 : 980, heavy ? 1120 : 1480);
            bullets.push({
              x: sx,
              y: sy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              len: heavy ? rand(54, 88) : rand(42, 76),
              width: heavy ? rand(7, 11) : rand(4.5, 7.5),
              life: 0,
              maxLife: rand(0.24, 0.40),
              color: i % 2 === 0 ? recipe.c1 : recipe.c2,
              hi: recipe.hi,
              ink: recipe.ink,
              heavy,
            });
            // Eject gleaming spinning brass casing near gun
            sparks.push({
              x: sx + rand(8, 26),
              y: sy - rand(6, 18),
              vx: rand(-140, -35),
              vy: rand(-260, -130),
              life: 0,
              maxLife: rand(0.55, 0.9),
              size: heavy ? 9 : 6.5,
              color: '#fbbf24',
              gravity: 780,
              drag: 0.985,
              shape: 'casing',
              rot: rand(0, Math.PI * 2),
              vRot: rand(-18, 18),
              stroke: recipe.ink,
            });
          }
          // Animated fiery gunfire muzzle-flash starburst right at hero's weapon!
          shockwaves.push({
            x: orig.x + 18,
            y: orig.y - 6,
            r: 8,
            maxR: heavy ? 74 : 58,
            life: 0,
            maxLife: 0.16,
            color: recipe.hi,
            color2: recipe.c1,
            lineWidth: heavy ? 6 : 4.5,
            style: 'jagged',
            rot: rand(0, Math.PI * 2),
          });
          for (let m = 0; m < 2; m++) {
            flames.push({
              x: orig.x + rand(10, 32),
              y: orig.y + rand(-18, 8),
              vx: rand(120, 260),
              vy: rand(-90, 40),
              radius: rand(heavy ? 18 : 13, heavy ? 30 : 22),
              life: 0,
              maxLife: rand(0.14, 0.22),
              color: recipe.c1,
              inner: recipe.hi,
              ink: recipe.ink,
              wobble: rand(0, 6),
            });
          }
          spawnRadialSparks(orig.x + 20, orig.y - 6, 8, recipe, 'streak', 180, 460, 80);

          // Gunpowder explosion puffs at enemy impact
          for (let f = 0; f < (heavy ? 5 : 3); f++) {
            flames.push({
              x: imp.x + rand(-42, 42),
              y: imp.y + rand(-42, 42),
              vx: rand(-70, 70),
              vy: rand(-110, -25),
              radius: rand(heavy ? 24 : 16, heavy ? 46 : 30),
              life: 0,
              maxLife: rand(0.28, 0.48),
              color: recipe.c1,
              inner: recipe.c2,
              ink: recipe.ink,
              wobble: rand(0, 6),
            });
          }
          if (heavy) {
            shockwaves.push({
              x: imp.x + rand(-28, 28),
              y: imp.y + rand(-28, 28),
              r: 62,
              maxR: 26,
              life: 0,
              maxLife: 0.36,
              color: '#ef4444',
              color2: '#fbbf24',
              lineWidth: 3.5,
              style: 'reticle',
              rot: rand(-0.3, 0.3),
            });
          } else if (isClimax || stateRef.current.hitCount % 3 === 0) {
            // Kairon's signature steel-fire katana cleave finish!
            slashes.push({
              x: imp.x,
              y: imp.y,
              radius: 138,
              angle: rand(-0.6, 0.6),
              sweep: 2.35,
              thickness: 26,
              life: 0,
              maxLife: 0.36,
              color: recipe.c1,
              core: recipe.hi,
              ink: recipe.ink,
              dir: stateRef.current.hitCount % 2 === 0 ? 1 : -1,
            });
          }
          shockwaves.push({
            x: imp.x + rand(-18, 18),
            y: imp.y + rand(-18, 18),
            r: 12,
            maxR: (heavy ? 160 : 125) * mult,
            life: 0,
            maxLife: 0.34,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 5,
            style: 'jagged',
            rot: rand(0, 6),
          });
          spawnRadialSparks(imp.x, imp.y, 24, recipe, 'streak', 180, 560, 240);
          break;
        }

        case 'dual_inferno': {
          // PROMETEO: Intertwined roaring CRIMSON-ORANGE & CURSED EMERALD-GREEN hellfire!
          const count = Math.round(14 * mult);
          for (let i = 0; i < count; i++) {
            const isGreen = i % 2 === 1;
            const ang = rand(0, Math.PI * 2);
            const spd = rand(40, 175);
            flames.push({
              x: imp.x + rand(-58, 58),
              y: imp.y + rand(-34, 62),
              vx: Math.cos(ang) * spd * 0.65,
              vy: -rand(110, 270),
              radius: rand(22, 46) * (isClimax ? 1.2 : 1),
              life: 0,
              maxLife: rand(0.42, 0.78),
              color: isGreen ? '#10b981' : '#ef4444',
              inner: isGreen ? '#6ee7b7' : '#f97316',
              ink: recipe.ink,
              wobble: rand(0, Math.PI * 2),
            });
          }
          // Cascading fireballs from solar sky
          for (let c = 0; c < 3; c++) {
            const isGreen = c === 1;
            const sx = imp.x + rand(-110, 110);
            const sy = orig.y - 20;
            const ang = Math.atan2(imp.y - sy, imp.x - sx);
            comets.push({
              x: sx,
              y: sy,
              vx: Math.cos(ang) * rand(540, 740),
              vy: Math.sin(ang) * rand(540, 740),
              size: rand(14, 22),
              life: 0,
              maxLife: 0.44,
              color: isGreen ? '#10b981' : '#f97316',
              hi: isGreen ? '#a7f3d0' : '#fde047',
              ink: recipe.ink,
              trail: [{ x: sx, y: sy }],
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 18,
            maxR: 180 * mult,
            life: 0,
            maxLife: 0.46,
            color: '#f97316',
            color2: '#10b981',
            lineWidth: 7,
            style: 'ring',
            rot: 0,
          });
          spawnRadialSparks(imp.x, imp.y, 26, recipe, 'diamond', 120, 440, -140);
          break;
        }

        case 'glacial_shatter': {
          // PERSEO: Erupting faceted cyan ice crystal spikes, snowflakes & 360 shatter!
          const count = Math.round(9 * mult);
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + rand(-0.22, 0.22);
            iceSpikes.push({
              x: imp.x + Math.cos(ang) * rand(8, 28),
              y: imp.y + Math.sin(ang) * rand(8, 28),
              angle: ang,
              len: 14,
              maxLen: rand(76, 152) * mult,
              width: rand(14, 26),
              life: 0,
              maxLife: rand(0.45, 0.72),
              c1: recipe.c1,
              c2: recipe.c3,
              hi: recipe.hi,
              ink: recipe.ink,
            });
          }
          // Spinning geometric snowflakes + ice shards
          spawnRadialSparks(imp.x, imp.y, 14, recipe, 'shard', 140, 460, 180);
          spawnRadialSparks(imp.x, imp.y, 8, recipe, 'snowflake', 60, 220, 40);
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 16,
            maxR: 170 * mult,
            life: 0,
            maxLife: 0.44,
            color: recipe.c1,
            color2: recipe.hi,
            lineWidth: 5,
            style: 'hex',
            rot: rand(0, Math.PI),
          });
          break;
        }

        case 'musical_symphony':
        case 'musical_rapier':
        case 'musical_rose': {
          // BARLED, ARLEM DIAZ, ROXANNE: Launching glowing musical notes, clefs, equalizer rings + petals/rapiers!
          const count = Math.round(10 * mult);
          const kinds: MusicNoteEntity['kind'][] = ['eighth', 'beamed', 'clef'];
          for (let i = 0; i < count; i++) {
            const a = rand(0, Math.PI * 2);
            const spd = rand(140, 340);
            notes.push({
              x: imp.x + rand(-34, 34),
              y: imp.y + rand(-34, 34),
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - 45,
              life: 0,
              maxLife: rand(0.55, 0.95),
              size: rand(15, 25),
              color: i % 3 === 0 ? recipe.c3 : i % 2 === 0 ? recipe.c1 : recipe.c2,
              hi: recipe.hi,
              ink: recipe.ink,
              kind: kinds[i % kinds.length],
              wobble: rand(0, Math.PI * 2),
              rot: rand(-0.3, 0.3),
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 22,
            maxR: 175 * mult,
            life: 0,
            maxLife: 0.52,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 4.5,
            style: mode === 'musical_rose' ? 'heart' : 'equalizer',
            rot: rand(0, Math.PI * 2),
          });
          if (mode === 'musical_rapier') {
            for (let s = 0; s < 3; s++) {
              const a = rand(-0.7, 0.7) + (s - 1) * 0.45;
              lines.push({
                x1: orig.x + rand(-40, 40),
                y1: orig.y + rand(-20, 20),
                x2: imp.x + Math.cos(a) * 165,
                y2: imp.y + Math.sin(a) * 165,
                life: 0,
                maxLife: 0.34,
                color: s % 2 === 0 ? recipe.c1 : recipe.c2,
                hi: recipe.hi,
                width: 8,
                style: 'lance',
              });
            }
          }
          if (mode === 'musical_rose') {
            spawnRadialSparks(imp.x, imp.y, 18, recipe, 'petal', 80, 290, 75);
          }
          spawnRadialSparks(imp.x, imp.y, 14, recipe, 'diamond', 110, 360, -20);
          break;
        }

        case 'dragon_lightning_fire':
        case 'nordic_thunder': {
          // SMURPH DRACO & SVEN: Recursive forked sky-to-target lightning bolts + dragonfire/runes!
          const boltCount = isClimax ? 4 : 3;
          for (let b = 0; b < boltCount; b++) {
            const sx = imp.x + rand(-140, 140);
            const sy = 24;
            const ex = imp.x + rand(-40, 40);
            const ey = imp.y + rand(-24, 34);
            const mainPts = buildLightningPoints(sx, sy, ex, ey, 68, 4);
            const branches: Pt[][] = [];
            for (let br = 0; br < 2; br++) {
              const idx = Math.floor(mainPts.length * rand(0.28, 0.68));
              const bp = mainPts[idx];
              if (bp) {
                branches.push(
                  buildLightningPoints(
                    bp.x,
                    bp.y,
                    bp.x + rand(-95, 95),
                    bp.y + rand(45, 115),
                    28,
                    3
                  )
                );
              }
            }
            bolts.push({
              points: mainPts,
              branches,
              life: 0,
              maxLife: rand(0.26, 0.42),
              color: b % 2 === 0 ? recipe.c1 : recipe.c2,
              hi: recipe.hi,
              width: rand(4.5, 7.5),
            });
          }
          if (mode === 'dragon_lightning_fire') {
            for (let f = 0; f < 9; f++) {
              flames.push({
                x: imp.x + rand(-55, 55),
                y: imp.y + rand(-30, 40),
                vx: rand(-120, 120),
                vy: rand(-190, -50),
                radius: rand(20, 40),
                life: 0,
                maxLife: rand(0.38, 0.65),
                color: '#f97316',
                inner: '#fde047',
                ink: recipe.ink,
                wobble: rand(0, 6),
              });
            }
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 20,
            maxR: 180 * mult,
            life: 0,
            maxLife: 0.46,
            color: recipe.c2,
            color2: recipe.c1,
            lineWidth: 5.5,
            style: mode === 'nordic_thunder' ? 'rune' : 'jagged',
            rot: rand(0, Math.PI),
          });
          spawnRadialSparks(imp.x, imp.y, 24, recipe, 'streak', 180, 540, 120);
          break;
        }

        case 'beast_claw_thunder': {
          // KUROGAME: Triple parallel ferocious electric beast-claw slashes + crackling bolts!
          const baseAngle = rand(-0.65, 0.25);
          for (let c = -1; c <= 1; c++) {
            slashes.push({
              x: imp.x + c * 26,
              y: imp.y + c * 22,
              radius: 132 + Math.abs(c) * 10,
              angle: baseAngle,
              sweep: 1.9,
              thickness: 22,
              life: 0,
              maxLife: 0.36,
              color: recipe.c1,
              core: recipe.hi,
              ink: recipe.ink,
              dir: 1,
            });
          }
          const bPts = buildLightningPoints(imp.x - 120, imp.y - 90, imp.x + 120, imp.y + 90, 44, 4);
          bolts.push({
            points: bPts,
            branches: [],
            life: 0,
            maxLife: 0.32,
            color: recipe.c2,
            hi: recipe.hi,
            width: 5,
          });
          spawnRadialSparks(imp.x, imp.y, 16, recipe, 'rock', 140, 420, 480);
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 18,
            maxR: 170 * mult,
            life: 0,
            maxLife: 0.42,
            color: recipe.c2,
            color2: recipe.c1,
            lineWidth: 6,
            style: 'jagged',
            rot: rand(0, 6),
          });
          break;
        }

        case 'starfall_cosmos':
        case 'arcane_codex': {
          // AELIANA & WHISKY: Diagonal shooting-star comets, constellation lines & orbiting grimoire pages!
          const count = Math.round(6 * mult);
          for (let i = 0; i < count; i++) {
            const sx = rand(w * 0.12, w * 0.96);
            const sy = rand(-20, h * 0.14);
            const tx = imp.x + rand(-75, 75);
            const ty = imp.y + rand(-60, 60);
            const ang = Math.atan2(ty - sy, tx - sx);
            const spd = rand(620, 920);
            comets.push({
              x: sx,
              y: sy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              size: rand(12, 20),
              life: 0,
              maxLife: rand(0.36, 0.54),
              color: i % 2 === 0 ? recipe.c1 : recipe.c3,
              hi: recipe.hi,
              ink: recipe.ink,
              trail: [{ x: sx, y: sy }],
            });
          }
          // Glowing constellation star-map links
          for (let k = 0; k < 4; k++) {
            const a1 = rand(0, Math.PI * 2);
            const a2 = a1 + rand(0.9, 2.2);
            const r1 = rand(45, 130);
            const r2 = rand(45, 130);
            lines.push({
              x1: imp.x + Math.cos(a1) * r1,
              y1: imp.y + Math.sin(a1) * r1,
              x2: imp.x + Math.cos(a2) * r2,
              y2: imp.y + Math.sin(a2) * r2,
              life: 0,
              maxLife: 0.56,
              color: recipe.c2,
              hi: recipe.hi,
              width: 3.5,
              style: 'constellation',
            });
          }
          if (mode === 'arcane_codex') {
            spawnRadialSparks(imp.x, imp.y, 12, recipe, 'page', 90, 260, -25);
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 22,
            maxR: 185 * mult,
            life: 0,
            maxLife: 0.5,
            color: recipe.c1,
            color2: recipe.c3,
            lineWidth: 4.5,
            style: 'rune',
            rot: rand(0, Math.PI),
          });
          spawnRadialSparks(imp.x, imp.y, 22, recipe, 'diamond', 110, 420, 30);
          break;
        }

        case 'divine_hammer_wings':
        case 'liquid_gold_rain':
        case 'royal_bastion': {
          // CHISPO DEEZ, MIDAS NINA, ARTHORIUS: Heavenly gold light shafts, angel feathers, molten gold & hex shields!
          for (let p = -1; p <= 1; p++) {
            lines.push({
              x1: imp.x + p * 44,
              y1: 0,
              x2: imp.x + p * 36,
              y2: imp.y + 90,
              life: 0,
              maxLife: 0.44,
              color: p === 0 ? recipe.c1 : recipe.c2,
              hi: recipe.hi,
              width: p === 0 ? 36 : 16,
              style: 'pillar',
            });
          }
          if (mode === 'divine_hammer_wings') {
            spawnRadialSparks(imp.x, imp.y - 20, 18, recipe, 'feather', 90, 320, 55);
          } else {
            spawnRadialSparks(imp.x, imp.y, 24, recipe, 'diamond', 120, 390, 60);
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 18,
            maxR: 190 * mult,
            life: 0,
            maxLife: 0.5,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 6.5,
            style: mode === 'royal_bastion' ? 'hex' : 'rune',
            rot: 0,
          });
          break;
        }

        case 'cursed_chains': {
          // EL BARON: Lashing purple spectral chains + vampiric crimson soul orbs drained back!
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI + rand(-0.35, 0.35);
            lines.push({
              x1: imp.x + Math.cos(a) * 260,
              y1: imp.y + Math.sin(a) * 260,
              x2: imp.x - Math.cos(a) * 260,
              y2: imp.y - Math.sin(a) * 260,
              life: 0,
              maxLife: 0.5,
              color: recipe.c1,
              hi: recipe.c2,
              width: 10,
              style: 'chain',
            });
          }
          // Crimson vampiric soul orbs streaming out of enemy
          for (let s = 0; s < 7; s++) {
            const ang = rand(0, Math.PI * 2);
            souls.push({
              x: imp.x + rand(-36, 36),
              y: imp.y + rand(-36, 36),
              vx: Math.cos(ang) * rand(140, 260),
              vy: Math.sin(ang) * rand(140, 260),
              angle: ang,
              turnSpeed: rand(-3.5, 3.5),
              size: rand(9, 15),
              life: 0,
              maxLife: rand(0.55, 0.85),
              color: recipe.c2,
              hi: recipe.hi,
              ink: recipe.ink,
              trail: [{ x: imp.x, y: imp.y }],
              isSkull: false,
              phaseOffset: rand(0, 6),
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 18,
            maxR: 165 * mult,
            life: 0,
            maxLife: 0.45,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 5,
            style: 'rune',
            rot: rand(0, 6),
          });
          spawnRadialSparks(imp.x, imp.y, 16, recipe, 'page', 100, 310, -40);
          break;
        }

        case 'shadow_feathers': {
          // GIOVANI: Dark-violet razor eagle feathers, shadow dagger cuts & spinning rogue gold coins!
          spawnRadialSparks(imp.x, imp.y, 20, recipe, 'feather', 140, 440, 65);
          spawnRadialSparks(imp.x, imp.y, 10, recipe, 'coin', 110, 340, 380);
          for (let s = 0; s < 2; s++) {
            slashes.push({
              x: imp.x + rand(-24, 24),
              y: imp.y + rand(-24, 24),
              radius: rand(95, 138),
              angle: rand(0, Math.PI * 2),
              sweep: 2.1,
              thickness: 20,
              life: 0,
              maxLife: 0.3,
              color: recipe.c1,
              core: recipe.hi,
              ink: recipe.ink,
              dir: s % 2 === 0 ? 1 : -1,
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 16,
            maxR: 155 * mult,
            life: 0,
            maxLife: 0.38,
            color: recipe.c1,
            color2: recipe.c3,
            lineWidth: 5,
            style: 'ring',
            rot: 0,
          });
          break;
        }

        case 'venom_web': {
          // WIDOW: Snapping glowing neon-emerald spider-web laser strands + venom darts & poison drops!
          for (let wIdx = 0; wIdx < 6; wIdx++) {
            const a = (wIdx / 6) * Math.PI * 2 + rand(-0.18, 0.18);
            lines.push({
              x1: imp.x + Math.cos(a) * 230,
              y1: imp.y + Math.sin(a) * 230,
              x2: imp.x + Math.cos(a + Math.PI) * 230,
              y2: imp.y + Math.sin(a + Math.PI) * 230,
              life: 0,
              maxLife: 0.55,
              color: recipe.c1,
              hi: recipe.c3,
              width: 3.8,
              style: 'web',
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 20,
            maxR: 168 * mult,
            life: 0,
            maxLife: 0.46,
            color: recipe.c2,
            color2: recipe.c3,
            lineWidth: 4.5,
            style: 'hex',
            rot: rand(0, Math.PI),
          });
          spawnRadialSparks(imp.x, imp.y, 18, recipe, 'drop', 100, 360, 420);
          spawnRadialSparks(imp.x, imp.y, 12, recipe, 'streak', 240, 560, 0);
          break;
        }

        case 'alchemy_hexblade': {
          // RAXXAR: Bubbling corrosive emerald acid clouds cleaved by scarlet crimson hexblade slashes!
          for (let f = 0; f < 9; f++) {
            flames.push({
              x: imp.x + rand(-56, 56),
              y: imp.y + rand(-24, 56),
              vx: rand(-75, 75),
              vy: -rand(80, 190),
              radius: rand(22, 42),
              life: 0,
              maxLife: rand(0.45, 0.78),
              color: '#10b981',
              inner: '#a3e635',
              ink: recipe.ink,
              wobble: rand(0, 6),
            });
          }
          // Blazing crimson hexblade slash tearing right through the acid cloud!
          slashes.push({
            x: imp.x,
            y: imp.y,
            radius: 146 * mult,
            angle: rand(-0.7, 0.7),
            sweep: 2.5,
            thickness: 28,
            life: 0,
            maxLife: 0.36,
            color: '#ef4444',
            core: '#fecdd3',
            ink: '#1a0406',
            dir: stateRef.current.hitCount % 2 === 0 ? 1 : -1,
          });
          spawnRadialSparks(imp.x, imp.y, 16, recipe, 'drop', 120, 380, 420);
          spawnRadialSparks(imp.x, imp.y, 10, recipe, 'shard', 140, 380, 320);
          break;
        }

        case 'toxic_war_roar': {
          // GROMOCK: Brutal jagged crimson roar shockwaves, flying jagged bone spikes & splashing lime acid!
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 20,
            maxR: 195 * mult,
            life: 0,
            maxLife: 0.42,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 8,
            style: 'jagged',
            rot: rand(0, 6),
          });
          spawnRadialSparks(imp.x, imp.y, 14, recipe, 'bone', 140, 440, 320);
          spawnRadialSparks(imp.x, imp.y, 18, recipe, 'drop', 120, 420, 440);
          break;
        }

        case 'volcanic_cleave':
        case 'quarry_landslide': {
          // PEPE LOUX & BORROCO: Fiery axe cleave / crushing boulders + erupting molten lava plumes!
          if (mode === 'volcanic_cleave') {
            slashes.push({
              x: imp.x,
              y: imp.y,
              radius: 148 * mult,
              angle: -Math.PI * 0.45 + rand(-0.4, 0.4),
              sweep: 2.2,
              thickness: 30,
              life: 0,
              maxLife: 0.38,
              color: recipe.c1,
              core: recipe.hi,
              ink: recipe.ink,
              dir: 1,
            });
          }
          for (let f = 0; f < 8; f++) {
            flames.push({
              x: imp.x + rand(-64, 64),
              y: imp.y + rand(15, 65),
              vx: rand(-80, 80),
              vy: -rand(160, 310),
              radius: rand(22, 42),
              life: 0,
              maxLife: rand(0.4, 0.7),
              color: recipe.c1,
              inner: recipe.c2,
              ink: recipe.ink,
              wobble: rand(0, 6),
            });
          }
          spawnRadialSparks(imp.x, imp.y, 18, recipe, 'rock', 130, 440, 560);
          shockwaves.push({
            x: imp.x,
            y: imp.y + 24,
            r: 20,
            maxR: 185 * mult,
            life: 0,
            maxLife: 0.44,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 7,
            style: 'jagged',
            rot: rand(0, 6),
          });
          break;
        }

        case 'frost_greatsword':
        case 'crimson_blade_dance':
        case 'blizzard_daggers':
        case 'twin_ice_rage_spears': {
          // EDACORN, STARIAX, ALMA FELLAS, RAGNAVALDR: Multi-angle Sakuga anime blade slashes + hero elemental bursts!
          const slashCount = mode === 'crimson_blade_dance' ? 4 : mode === 'blizzard_daggers' ? 3 : 2;
          for (let s = 0; s < slashCount; s++) {
            slashes.push({
              x: imp.x + rand(-28, 28),
              y: imp.y + rand(-28, 28),
              radius: rand(105, 152) * mult,
              angle: rand(0, Math.PI * 2),
              sweep: rand(1.9, 2.7),
              thickness: mode === 'frost_greatsword' ? 32 : rand(16, 24),
              life: 0,
              maxLife: rand(0.28, 0.42),
              color: s % 2 === 0 ? recipe.c1 : recipe.c2,
              core: recipe.hi,
              ink: recipe.ink,
              dir: s % 2 === 0 ? 1 : -1,
            });
          }
          if (mode === 'twin_ice_rage_spears') {
            // Twin crossed cyan ice spears + crimson blood-rage fire!
            for (const dir of [-1, 1]) {
              lines.push({
                x1: imp.x - dir * 185,
                y1: imp.y - 165,
                x2: imp.x + dir * 185,
                y2: imp.y + 165,
                life: 0,
                maxLife: 0.42,
                color: '#06b6d4',
                hi: '#cffafe',
                width: 14,
                style: 'lance',
              });
            }
            for (let f = 0; f < 7; f++) {
              flames.push({
                x: imp.x + rand(-48, 48),
                y: imp.y + rand(-25, 45),
                vx: rand(-90, 90),
                vy: -rand(110, 220),
                radius: rand(18, 34),
                life: 0,
                maxLife: rand(0.36, 0.6),
                color: '#dc2626',
                inner: '#fb7185',
                ink: recipe.ink,
                wobble: rand(0, 6),
              });
            }
          }
          if (mode === 'frost_greatsword') {
            spawnRadialSparks(imp.x, imp.y, 16, recipe, 'shard', 140, 440, 180);
          } else if (mode === 'blizzard_daggers') {
            spawnRadialSparks(imp.x, imp.y, 16, recipe, 'feather', 120, 380, 40);
          } else {
            spawnRadialSparks(imp.x, imp.y, 22, recipe, 'streak', 180, 520, 60);
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 14,
            maxR: 162 * mult,
            life: 0,
            maxLife: 0.36,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 5,
            style: 'ring',
            rot: 0,
          });
          break;
        }

        case 'stormlight_cyclone': {
          // KALADIN: Swirling cyan stormlight wind-ribbons, piercing spear thrusts & wind-spren!
          for (let s = 0; s < 3; s++) {
            slashes.push({
              x: imp.x,
              y: imp.y + (s - 1) * 38,
              radius: 120 + s * 18,
              angle: rand(0, Math.PI * 2),
              sweep: 3.6,
              thickness: 15,
              life: 0,
              maxLife: 0.46,
              color: s % 2 === 0 ? recipe.c1 : recipe.c2,
              core: recipe.hi,
              ink: recipe.ink,
              dir: 1,
            });
          }
          lines.push({
            x1: orig.x,
            y1: orig.y,
            x2: imp.x + rand(-25, 25),
            y2: imp.y + rand(-25, 25),
            life: 0,
            maxLife: 0.38,
            color: recipe.c1,
            hi: recipe.hi,
            width: 14,
            style: 'lance',
          });
          spawnRadialSparks(imp.x, imp.y, 20, recipe, 'diamond', 120, 380, -90);
          break;
        }

        case 'shadow_bastion': {
          // ONAN: Rising twilight-indigo monolith pillars, heavy gravity shockwaves & shadow chains!
          for (let p = -2; p <= 2; p++) {
            lines.push({
              x1: imp.x + p * 46,
              y1: h,
              x2: imp.x + p * 42,
              y2: imp.y - rand(60, 145),
              life: 0,
              maxLife: 0.48,
              color: p % 2 === 0 ? recipe.c1 : recipe.c3,
              hi: recipe.c2,
              width: p === 0 ? 34 : 20,
              style: 'pillar',
            });
          }
          shockwaves.push({
            x: imp.x,
            y: imp.y,
            r: 20,
            maxR: 185 * mult,
            life: 0,
            maxLife: 0.48,
            color: recipe.c1,
            color2: recipe.c2,
            lineWidth: 7,
            style: 'hex',
            rot: 0,
          });
          spawnRadialSparks(imp.x, imp.y, 20, recipe, 'shard', 120, 400, 120);
          break;
        }
      }
    };

    const spawnAmbientHeroParticle = (
      w: number,
      h: number,
      mode: HeroAaaVfxMode,
      recipe: HeroAaaVfxRecipe
    ) => {
      if (mode === 'soul_tempest') {
        const sx = rand(24, w - 24);
        const sy = h + 16;
        souls.push({
          x: sx,
          y: sy,
          vx: rand(-38, 38),
          vy: -rand(95, 175),
          angle: -Math.PI * 0.5,
          turnSpeed: rand(-1.4, 1.4),
          size: rand(9, 14),
          life: 0,
          maxLife: rand(1.1, 1.6),
          color: recipe.c2,
          hi: recipe.hi,
          ink: recipe.ink,
          trail: [{ x: sx, y: sy }],
          isSkull: Math.random() < 0.25,
          phaseOffset: rand(0, 6),
        });
      } else if (mode === 'musical_symphony' || mode === 'musical_rapier' || mode === 'musical_rose') {
        notes.push({
          x: rand(30, w - 30),
          y: h - rand(20, 120),
          vx: rand(-45, 45),
          vy: -rand(90, 165),
          life: 0,
          maxLife: rand(1.0, 1.5),
          size: rand(14, 21),
          color: Math.random() < 0.5 ? recipe.c1 : recipe.c2,
          hi: recipe.hi,
          ink: recipe.ink,
          kind: Math.random() < 0.4 ? 'beamed' : 'eighth',
          wobble: rand(0, 6),
          rot: rand(-0.25, 0.25),
        });
      } else if (mode === 'glacial_shatter') {
        sparks.push({
          x: rand(10, w - 10),
          y: -12,
          vx: rand(-55, 55),
          vy: rand(120, 220),
          life: 0,
          maxLife: rand(1.2, 1.8),
          size: rand(7, 13),
          color: recipe.hi,
          gravity: 10,
          drag: 0.99,
          shape: 'snowflake',
          rot: rand(0, 6),
          vRot: rand(-4, 4),
          stroke: recipe.ink,
        });
      } else if (mode === 'dual_inferno' || mode === 'volcanic_cleave') {
        const col = mode === 'dual_inferno' && Math.random() < 0.45 ? '#10b981' : recipe.c1;
        sparks.push({
          x: rand(16, w - 16),
          y: h + 8,
          vx: rand(-45, 45),
          vy: -rand(110, 240),
          life: 0,
          maxLife: rand(0.9, 1.5),
          size: rand(4, 9),
          color: col,
          gravity: -50,
          drag: 0.98,
          shape: 'diamond',
          rot: 0,
          vRot: rand(-5, 5),
          stroke: recipe.ink,
        });
      } else {
        const shape: Spark['shape'] =
          mode === 'divine_hammer_wings' || mode === 'shadow_feathers' || mode === 'blizzard_daggers'
            ? 'feather'
            : mode === 'arcane_codex'
              ? 'page'
              : 'diamond';
        sparks.push({
          x: rand(16, w - 16),
          y: shape === 'feather' ? -12 : h + 10,
          vx: rand(-45, 45),
          vy: shape === 'feather' ? rand(70, 145) : -rand(95, 195),
          life: 0,
          maxLife: rand(1.0, 1.6),
          size: rand(6, 11),
          color: Math.random() < 0.5 ? recipe.c1 : recipe.c2,
          gravity: shape === 'feather' ? 12 : -25,
          drag: 0.985,
          shape,
          rot: rand(0, 6),
          vRot: rand(-4, 4),
          stroke: recipe.ink,
        });
      }
    };

    const drawContinuousModeEffects = (
      c: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number,
      mode: HeroAaaVfxMode,
      recipe: HeroAaaVfxRecipe,
      imp: Pt
    ) => {
      // Flowing musical 5-line glowing staff ribbons across stage for musical heroes
      if (mode === 'musical_symphony' || mode === 'musical_rapier' || mode === 'musical_rose') {
        c.save();
        for (let staff = 0; staff < 2; staff++) {
          const baseY = staff === 0 ? imp.y - 36 : imp.y + 44;
          const dir = staff === 0 ? 1 : -1;
          for (let line = -2; line <= 2; line++) {
            c.beginPath();
            for (let x = 0; x <= w; x += 14) {
              const wave = Math.sin(x * 0.018 + t * 5.2 * dir + staff * 2.1) * 26;
              const y = baseY + line * 7.5 + wave;
              if (x === 0) c.moveTo(x, y);
              else c.lineTo(x, y);
            }
            c.strokeStyle = staff === 0 ? recipe.c1 : recipe.c2;
            c.globalAlpha = line === 0 ? 0.65 : 0.34;
            c.lineWidth = line === 0 ? 2.5 : 1.3;
            c.stroke();
          }
        }
        c.restore();
      }

      // 3D spiraling cyan tornado wind-ribbons around target for Kaladin
      if (mode === 'stormlight_cyclone') {
        c.save();
        for (let rIdx = 0; rIdx < 5; rIdx++) {
          const progress = ((t * 1.45 + rIdx * 0.2) % 1);
          const y = imp.y + 135 - progress * 270;
          const rx = 38 + progress * 98;
          const ry = 16 + progress * 18;
          c.beginPath();
          c.ellipse(imp.x, y, rx, ry, Math.sin(t * 4 + rIdx) * 0.14, 0, Math.PI * 1.55);
          c.strokeStyle = rIdx % 2 === 0 ? recipe.c1 : recipe.hi;
          c.globalAlpha = Math.sin(progress * Math.PI) * 0.78;
          c.lineWidth = 4.5 - progress * 2.2;
          c.lineCap = 'round';
          c.stroke();
        }
        c.restore();
      }

      // Molten liquid gold flowing sine ribbons for Midas Nina
      if (mode === 'liquid_gold_rain') {
        c.save();
        for (let g = 0; g < 3; g++) {
          c.beginPath();
          for (let x = -20; x <= w + 20; x += 16) {
            const y = imp.y + (g - 1) * 58 + Math.sin(x * 0.022 + t * 6.0 + g * 1.9) * 34;
            if (x === -20) c.moveTo(x, y);
            else c.lineTo(x, y);
          }
          c.strokeStyle = recipe.ink;
          c.globalAlpha = 0.65;
          c.lineWidth = 10;
          c.stroke();
          c.strokeStyle = g === 1 ? recipe.hi : recipe.c1;
          c.globalAlpha = 0.85;
          c.lineWidth = 5;
          c.stroke();
        }
        c.restore();
      }
    };

    const renderFrame = (nowMs: number) => {
      if (isDisposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) * 0.001));
      lastMs = nowMs;
      totalTime += dt;

      const dpr = getVfxCanvasDpr();
      const cssW = Math.max(1, canvas.clientWidth);
      const cssH = Math.max(1, canvas.clientHeight);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const st = stateRef.current;
      const recipe = getHeroAaaVfxRecipe(st.heroId);
      const mode = recipe.mode;
      const imp = getImpactPoint(cssW, cssH, st.stageLayout);
      const isBarrage = st.phase === 'barrage' || st.phase === 'climax';
      const isAmbientPhase = st.phase === 'cutin' || st.phase === 'truename' || st.phase === 'total';

      // Process pending hit bursts
      while (st.pendingBursts > 0) {
        st.pendingBursts -= 1;
        if (isBarrage) {
          spawnHeroBurst(cssW, cssH, mode, recipe, st.stageLayout, st.phase === 'climax');
        }
      }

      // Continuous high-energy emission during barrage/climax so animation NEVER stalls between hits!
      if (isBarrage) {
        emitAccum += dt;
        const interval = st.phase === 'climax' ? 0.09 : 0.14;
        if (emitAccum >= interval) {
          emitAccum = 0;
          spawnHeroBurst(cssW, cssH, mode, recipe, st.stageLayout, false);
        }
      } else if (isAmbientPhase) {
        ambientAccum += dt;
        if (ambientAccum >= 0.12) {
          ambientAccum = 0;
          spawnAmbientHeroParticle(cssW, cssH, mode, recipe);
        }
      }

      // 1. CONTINUOUS MODE RIBBONS (Musical Staves, Wind Tornado, Liquid Gold)
      if (isBarrage) {
        drawContinuousModeEffects(ctx, cssW, cssH, totalTime, mode, recipe, imp);
      }

      // 2. ENERGY LINES (Chains, Spider Webs, Pillars, Lances, Constellations)
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i];
        l.life += dt;
        if (l.life >= l.maxLife) {
          lines.splice(i, 1);
          continue;
        }
        const p = l.life / l.maxLife;
        const alpha = Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * (1 - p);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.lineCap = 'round';
        if (l.style === 'chain') {
          ctx.setLineDash([16, 10]);
          ctx.strokeStyle = recipe.ink;
          ctx.lineWidth = l.width + 6;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();

          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.width;
          ctx.stroke();

          ctx.strokeStyle = l.hi;
          ctx.lineWidth = l.width * 0.38;
          ctx.stroke();
        } else if (l.style === 'pillar') {
          const curW = l.width * (1.25 - p * 0.7);
          const grad = ctx.createLinearGradient(l.x1 - curW, 0, l.x1 + curW, 0);
          grad.addColorStop(0, 'transparent');
          grad.addColorStop(0.25, l.color);
          grad.addColorStop(0.5, l.hi);
          grad.addColorStop(0.75, l.color);
          grad.addColorStop(1, 'transparent');
          ctx.strokeStyle = grad;
          ctx.lineWidth = curW * 2;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
        } else if (l.style === 'lance') {
          ctx.strokeStyle = recipe.ink;
          ctx.lineWidth = l.width + 5;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.width;
          ctx.stroke();
          ctx.strokeStyle = l.hi;
          ctx.lineWidth = l.width * 0.36;
          ctx.stroke();
        } else if (l.style === 'web' || l.style === 'constellation') {
          ctx.strokeStyle = l.color;
          ctx.lineWidth = l.width;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
          if (l.style === 'constellation') {
            ctx.fillStyle = l.hi;
            ctx.beginPath();
            ctx.arc(l.x1, l.y1, 4.5, 0, Math.PI * 2);
            ctx.arc(l.x2, l.y2, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // 3. BILLOWING CURLING FLAME PLUMES (Prometeo Crimson + Emerald, Pepe, Raxxar Acid Cloud)
      for (let i = flames.length - 1; i >= 0; i--) {
        const f = flames[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          flames.splice(i, 1);
          continue;
        }
        const p = f.life / f.maxLife;
        f.x += (f.vx + Math.sin(totalTime * 11 + f.wobble) * 48) * dt;
        f.y += f.vy * dt;
        f.vy *= 0.97;
        const rad = f.radius * (0.65 + Math.sin(p * Math.PI) * 0.72) * (1 - p * 0.38);

        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.94);
        ctx.translate(f.x, f.y);
        // Teardrop curling flame tongue silhouette with crisp comic ink outline
        ctx.beginPath();
        ctx.moveTo(0, -rad * 1.45);
        ctx.bezierCurveTo(rad * 1.1, -rad * 0.4, rad * 1.15, rad * 0.85, 0, rad);
        ctx.bezierCurveTo(-rad * 1.15, rad * 0.85, -rad * 1.1, -rad * 0.4, 0, -rad * 1.45);
        ctx.closePath();
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = f.ink;
        ctx.stroke();

        // Inner hot colored core tongue
        ctx.beginPath();
        ctx.moveTo(0, -rad * 0.82);
        ctx.bezierCurveTo(rad * 0.56, -rad * 0.15, rad * 0.56, rad * 0.52, 0, rad * 0.62);
        ctx.bezierCurveTo(-rad * 0.56, rad * 0.52, -rad * 0.56, -rad * 0.15, 0, -rad * 0.82);
        ctx.closePath();
        ctx.fillStyle = f.inner;
        ctx.fill();
        ctx.restore();
      }

      // 4. FACETED GLACIAL ICE SPIKES (Perseo)
      for (let i = iceSpikes.length - 1; i >= 0; i--) {
        const sp = iceSpikes[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          iceSpikes.splice(i, 1);
          continue;
        }
        const p = sp.life / sp.maxLife;
        const grow = Math.min(1, p * 4.5);
        const curLen = sp.maxLen * grow;
        const alpha = p < 0.72 ? 0.95 : (1 - p) / 0.28;

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.angle);
        // Main crystal dagger facet
        ctx.beginPath();
        ctx.moveTo(0, -sp.width * 0.5);
        ctx.lineTo(curLen, 0);
        ctx.lineTo(0, sp.width * 0.5);
        ctx.lineTo(-sp.width * 0.35, 0);
        ctx.closePath();
        ctx.fillStyle = sp.c1;
        ctx.fill();
        // Dark sapphire lower facet
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(curLen, 0);
        ctx.lineTo(0, sp.width * 0.5);
        ctx.closePath();
        ctx.fillStyle = sp.c2;
        ctx.fill();
        // Bright cyan upper highlight ridge
        ctx.beginPath();
        ctx.moveTo(4, -sp.width * 0.25);
        ctx.lineTo(curLen * 0.86, 0);
        ctx.lineTo(4, 0);
        ctx.closePath();
        ctx.fillStyle = sp.hi;
        ctx.fill();
        // Crisp bold comic ink outline
        ctx.beginPath();
        ctx.moveTo(0, -sp.width * 0.5);
        ctx.lineTo(curLen, 0);
        ctx.lineTo(0, sp.width * 0.5);
        ctx.lineTo(-sp.width * 0.35, 0);
        ctx.closePath();
        ctx.lineWidth = 3;
        ctx.strokeStyle = sp.ink;
        ctx.stroke();
        ctx.restore();
      }

      // 5. SHOCKWAVES (Ring, Hex Shield, Viking/Arcane Rune, Musical Equalizer, Jagged, Reticle, Heart)
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          shockwaves.splice(i, 1);
          continue;
        }
        const p = sw.life / sw.maxLife;
        const ease = 1 - Math.pow(1 - p, 2.5);
        const curR = sw.r + (sw.maxR - sw.r) * ease;
        const alpha = Math.max(0, 1 - p);

        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 14;
        ctx.translate(sw.x, sw.y);
        ctx.rotate(sw.rot + p * 0.65);

        if (sw.style === 'ring') {
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth * (1 - p * 0.55);
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, curR), 0, Math.PI * 2);
          ctx.stroke();
        } else if (sw.style === 'hex') {
          ctx.beginPath();
          for (let v = 0; v < 6; v++) {
            const a = (v / 6) * Math.PI * 2;
            const px = Math.cos(a) * curR;
            const py = Math.sin(a) * curR;
            if (v === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth;
          ctx.stroke();
          ctx.strokeStyle = sw.color2;
          ctx.lineWidth = sw.lineWidth * 0.42;
          ctx.stroke();
        } else if (sw.style === 'jagged') {
          ctx.beginPath();
          const pts = 18;
          for (let v = 0; v <= pts; v++) {
            const a = (v / pts) * Math.PI * 2;
            const rr = curR * (v % 2 === 0 ? 1.18 : 0.78);
            const px = Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (v === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth;
          ctx.stroke();
          ctx.strokeStyle = sw.color2;
          ctx.lineWidth = sw.lineWidth * 0.4;
          ctx.stroke();
        } else if (sw.style === 'equalizer') {
          const bars = 24;
          for (let b = 0; b < bars; b++) {
            const a = (b / bars) * Math.PI * 2;
            const hBar = 10 + Math.abs(Math.sin(b * 1.9 + totalTime * 14)) * 24 * (1 - p);
            ctx.strokeStyle = b % 2 === 0 ? sw.color : sw.color2;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (curR - hBar * 0.4), Math.sin(a) * (curR - hBar * 0.4));
            ctx.lineTo(Math.cos(a) * (curR + hBar), Math.sin(a) * (curR + hBar));
            ctx.stroke();
          }
        } else if (sw.style === 'rune') {
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth * 0.75;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, curR), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([12, 8]);
          ctx.strokeStyle = sw.color2;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(2, curR * 0.78), 0, Math.PI * 2);
          ctx.stroke();
        } else if (sw.style === 'reticle') {
          const rr = Math.max(12, curR);
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-rr * 1.35, 0);
          ctx.lineTo(-rr * 0.55, 0);
          ctx.moveTo(rr * 0.55, 0);
          ctx.lineTo(rr * 1.35, 0);
          ctx.moveTo(0, -rr * 1.35);
          ctx.lineTo(0, -rr * 0.55);
          ctx.moveTo(0, rr * 0.55);
          ctx.lineTo(0, rr * 1.35);
          ctx.stroke();
        } else if (sw.style === 'heart') {
          const s = curR * 0.055;
          ctx.beginPath();
          ctx.moveTo(0, 6 * s);
          ctx.bezierCurveTo(-18 * s, -8 * s, -12 * s, -22 * s, 0, -10 * s);
          ctx.bezierCurveTo(12 * s, -22 * s, 18 * s, -8 * s, 0, 6 * s);
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. SWIRLING AQUAMARINE SOULS & SPECTRAL WISPS (Magordito, El Baron)
      for (let i = souls.length - 1; i >= 0; i--) {
        const s = souls[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          souls.splice(i, 1);
          continue;
        }
        const p = s.life / s.maxLife;
        // Swirl organically toward impact center!
        const toImp = Math.atan2(imp.y - s.y, imp.x - s.x);
        const speed = Math.hypot(s.vx, s.vy);
        s.angle += Math.sin(toImp - s.angle) * 3.2 * dt + Math.sin(totalTime * 11 + s.phaseOffset) * 2.4 * dt;
        s.vx = Math.cos(s.angle) * speed;
        s.vy = Math.sin(s.angle) * speed;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 11) s.trail.shift();

        const alpha = Math.min(1, p * 4.5) * (1 - p);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 14;
        // Tapering wavy ectoplasm ribbon tail
        if (s.trail.length > 2) {
          for (let tIdx = 1; tIdx < s.trail.length; tIdx++) {
            const frac = tIdx / s.trail.length;
            ctx.beginPath();
            ctx.moveTo(s.trail[tIdx - 1].x, s.trail[tIdx - 1].y);
            ctx.lineTo(s.trail[tIdx].x, s.trail[tIdx].y);
            ctx.strokeStyle = s.ink;
            ctx.lineWidth = s.size * frac * 1.15 + 4;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.strokeStyle = frac > 0.65 ? s.hi : s.color;
            ctx.lineWidth = s.size * frac * 0.92;
            ctx.stroke();
          }
        }
        // Ghostly spirit / screaming skull head with bold comic outline & hollow glowing eyes
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle + Math.PI * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, s.size * 0.68, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = s.ink;
        ctx.stroke();
        // Hollow spirit eyes
        ctx.fillStyle = s.ink;
        ctx.beginPath();
        ctx.ellipse(-s.size * 0.24, -s.size * 0.08, s.size * 0.14, s.size * 0.2, -0.2, 0, Math.PI * 2);
        ctx.ellipse(s.size * 0.24, -s.size * 0.08, s.size * 0.14, s.size * 0.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Glowing eye slits
        ctx.fillStyle = s.hi;
        ctx.beginPath();
        ctx.arc(-s.size * 0.24, -s.size * 0.08, s.size * 0.055, 0, Math.PI * 2);
        ctx.arc(s.size * 0.24, -s.size * 0.08, s.size * 0.055, 0, Math.PI * 2);
        ctx.fill();
        if (s.isSkull) {
          ctx.fillStyle = s.ink;
          ctx.beginPath();
          ctx.ellipse(0, s.size * 0.28, s.size * 0.18, s.size * 0.22, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. SUPERSONIC GUNFIRE BULLET STREAKS (Kairon, Mongraal)
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bullets.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const p = b.life / b.maxLife;
        const ang = Math.atan2(b.vy, b.vx);
        const tx = b.x - Math.cos(ang) * b.len;
        const ty = b.y - Math.sin(ang) * b.len;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 0.85);
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        // Incandescent tracer ribbon
        const grad = ctx.createLinearGradient(tx, ty, b.x, b.y);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.55, b.color);
        grad.addColorStop(1, b.hi);
        ctx.strokeStyle = grad;
        ctx.lineWidth = b.width * 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Crisp comic-inked bullet warhead
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(b.width * 1.9, 0);
        ctx.lineTo(-b.width * 1.2, -b.width * 0.65);
        ctx.lineTo(-b.width * 1.2, b.width * 0.65);
        ctx.closePath();
        ctx.fillStyle = b.hi;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = b.ink;
        ctx.stroke();
        ctx.restore();
      }

      // 8. SAKUGA ANIME TAPERING SLASH ARCS (Edacorn, Stariax, Kurogame, Raxxar, Kairon, Pepe, Kaladin)
      for (let i = slashes.length - 1; i >= 0; i--) {
        const sl = slashes[i];
        sl.life += dt;
        if (sl.life >= sl.maxLife) {
          slashes.splice(i, 1);
          continue;
        }
        const p = sl.life / sl.maxLife;
        const alpha = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5) * (1 - p);
        const curAngle = sl.angle + sl.dir * p * 0.72;
        const startA = curAngle - sl.sweep * 0.5;
        const endA = curAngle + sl.sweep * 0.5;
        const outerR = sl.radius * (0.92 + p * 0.24);
        const innerR = Math.max(8, outerR - sl.thickness * (1 - p * 0.55));

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 16;
        ctx.translate(sl.x, sl.y);
        // Outer crescent blade polygon
        ctx.beginPath();
        const segs = 18;
        for (let k = 0; k <= segs; k++) {
          const frac = k / segs;
          const a = startA + (endA - startA) * frac;
          const rOff = Math.sin(frac * Math.PI) * (outerR - innerR);
          const px = Math.cos(a) * (innerR + rOff);
          const py = Math.sin(a) * (innerR + rOff);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let k = segs; k >= 0; k--) {
          const frac = k / segs;
          const a = startA + (endA - startA) * frac;
          const px = Math.cos(a) * innerR;
          const py = Math.sin(a) * innerR;
          ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = sl.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = sl.ink;
        ctx.stroke();

        // Razor luminous core edge
        ctx.beginPath();
        ctx.arc(0, 0, innerR + (outerR - innerR) * 0.55, startA + 0.2, endA - 0.2);
        ctx.strokeStyle = sl.core;
        ctx.lineWidth = Math.max(2, sl.thickness * 0.24 * (1 - p));
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // 9. SHOOTING-STAR COMETS & FIREBALLS (Aeliana, Whisky, Prometeo)
      for (let i = comets.length - 1; i >= 0; i--) {
        const cm = comets[i];
        cm.life += dt;
        if (cm.life >= cm.maxLife) {
          comets.splice(i, 1);
          continue;
        }
        cm.x += cm.vx * dt;
        cm.y += cm.vy * dt;
        cm.trail.push({ x: cm.x, y: cm.y });
        if (cm.trail.length > 9) cm.trail.shift();
        const p = cm.life / cm.maxLife;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p * 0.8);
        ctx.shadowColor = cm.color;
        ctx.shadowBlur = 14;
        for (let k = 1; k < cm.trail.length; k++) {
          const frac = k / cm.trail.length;
          ctx.beginPath();
          ctx.moveTo(cm.trail[k - 1].x, cm.trail[k - 1].y);
          ctx.lineTo(cm.trail[k].x, cm.trail[k].y);
          ctx.strokeStyle = frac > 0.65 ? cm.hi : cm.color;
          ctx.lineWidth = cm.size * frac * 0.9;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        // 4-point star comet head
        ctx.translate(cm.x, cm.y);
        ctx.beginPath();
        for (let v = 0; v < 8; v++) {
          const a = (v / 8) * Math.PI * 2;
          const r = v % 2 === 0 ? cm.size : cm.size * 0.36;
          if (v === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = cm.hi;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = cm.ink;
        ctx.stroke();
        ctx.restore();
      }

      // 10. RECURSIVE BRANCHING LIGHTNING BOLTS (Smurph Draco, Sven, Kurogame)
      for (let i = bolts.length - 1; i >= 0; i--) {
        const lb = bolts[i];
        lb.life += dt;
        if (lb.life >= lb.maxLife) {
          bolts.splice(i, 1);
          continue;
        }
        const p = lb.life / lb.maxLife;
        const alpha = (1 - p) * (0.75 + 0.25 * Math.sin(totalTime * 60));

        const drawPath = (pts: Pt[], wLine: number) => {
          if (pts.length < 2) return;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
          ctx.strokeStyle = recipe.ink;
          ctx.lineWidth = wLine + 5;
          ctx.stroke();
          ctx.strokeStyle = lb.color;
          ctx.lineWidth = wLine;
          ctx.stroke();
          ctx.strokeStyle = lb.hi;
          ctx.lineWidth = wLine * 0.38;
          ctx.stroke();
        };

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.shadowColor = lb.color;
        ctx.shadowBlur = 16;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        drawPath(lb.points, lb.width);
        for (const br of lb.branches) {
          drawPath(br, lb.width * 0.52);
        }
        ctx.restore();
      }

      // 11. LAUNCHING GLOWING MUSICAL NOTES & TREBLE CLEFS (Barled, Arlem Diaz, Roxanne)
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        n.life += dt;
        if (n.life >= n.maxLife) {
          notes.splice(i, 1);
          continue;
        }
        const p = n.life / n.maxLife;
        n.x += (n.vx + Math.sin(totalTime * 8 + n.wobble) * 32) * dt;
        n.y += n.vy * dt;
        n.vx *= 0.97;
        n.vy *= 0.97;

        const alpha = Math.min(1, p * 4) * (1 - p);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.shadowColor = n.color;
        ctx.shadowBlur = 14;
        ctx.translate(n.x, n.y);
        ctx.rotate(n.rot + Math.sin(totalTime * 6 + n.wobble) * 0.16);
        const s = n.size * (0.85 + Math.sin(p * Math.PI) * 0.25);

        ctx.strokeStyle = n.ink;
        ctx.fillStyle = n.color;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (n.kind === 'beamed') {
          // Beamed eighth note pair ♫
          ctx.beginPath();
          ctx.ellipse(-s * 0.45, s * 0.42, s * 0.28, s * 0.2, -0.35, 0, Math.PI * 2);
          ctx.ellipse(s * 0.42, s * 0.32, s * 0.28, s * 0.2, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-s * 0.22, s * 0.36);
          ctx.lineTo(-s * 0.22, -s * 0.56);
          ctx.lineTo(s * 0.65, -s * 0.68);
          ctx.lineTo(s * 0.65, s * 0.26);
          ctx.strokeStyle = n.ink;
          ctx.lineWidth = 6.5;
          ctx.stroke();
          ctx.strokeStyle = n.hi;
          ctx.lineWidth = 3.2;
          ctx.stroke();
        } else {
          // Single eighth note ♪
          ctx.beginPath();
          ctx.ellipse(0, s * 0.38, s * 0.32, s * 0.22, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(s * 0.22, s * 0.32);
          ctx.lineTo(s * 0.22, -s * 0.65);
          ctx.quadraticCurveTo(s * 0.78, -s * 0.48, s * 0.58, -s * 0.05);
          ctx.strokeStyle = n.ink;
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 12. HERO-SPECIFIC PARTICLES (Feathers, Petals, Coins, Casings, Snowflakes, Rocks, Bones, Acid Drops, Shards, Pages, Streaks)
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const p = sp.life / sp.maxLife;
        sp.vy += sp.gravity * dt;
        sp.vx *= sp.drag;
        sp.vy *= sp.drag;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vRot * dt;

        const alpha = Math.max(0, 1 - p);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.shape === 'streak' ? Math.atan2(sp.vy, sp.vx) : sp.rot);

        const sz = sp.size * (1 - p * 0.28);
        ctx.fillStyle = sp.color;
        ctx.strokeStyle = sp.stroke || '#09060d';
        ctx.lineWidth = 2;

        if (sp.shape === 'streak') {
          ctx.beginPath();
          ctx.moveTo(sz * 2.2, 0);
          ctx.lineTo(-sz * 2.0, -sz * 0.32);
          ctx.lineTo(-sz * 2.0, sz * 0.32);
          ctx.closePath();
          ctx.fill();
        } else if (sp.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.25);
          ctx.lineTo(sz * 0.68, 0);
          ctx.lineTo(0, sz * 1.25);
          ctx.lineTo(-sz * 0.68, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'feather') {
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.9);
          ctx.quadraticCurveTo(sz * 0.9, -sz * 0.2, 0, sz * 1.7);
          ctx.quadraticCurveTo(-sz * 0.9, -sz * 0.2, 0, -sz * 1.9);
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.15, sz * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'snowflake') {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 2.2;
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * -sz * 1.2, Math.sin(a) * -sz * 1.2);
            ctx.lineTo(Math.cos(a) * sz * 1.2, Math.sin(a) * sz * 1.2);
            ctx.stroke();
          }
        } else if (sp.shape === 'casing') {
          ctx.fillRect(-sz * 0.85, -sz * 0.36, sz * 1.7, sz * 0.72);
          ctx.strokeRect(-sz * 0.85, -sz * 0.36, sz * 1.7, sz * 0.72);
        } else if (sp.shape === 'coin') {
          const sx = Math.max(0.25, Math.abs(Math.cos(totalTime * 14 + i)));
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * sx, sz, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'drop') {
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.3);
          ctx.quadraticCurveTo(sz, sz * 0.4, 0, sz * 1.1);
          ctx.quadraticCurveTo(-sz, sz * 0.4, 0, -sz * 1.3);
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'rock' || sp.shape === 'shard') {
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.3);
          ctx.lineTo(sz * 1.1, -sz * 0.2);
          ctx.lineTo(sz * 0.5, sz * 1.1);
          ctx.lineTo(-sz * 0.9, sz * 0.7);
          ctx.lineTo(-sz * 1.0, -sz * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'bone') {
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.moveTo(0, -sz * 1.8);
          ctx.lineTo(sz * 0.55, sz * 1.4);
          ctx.lineTo(-sz * 0.55, sz * 1.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (sp.shape === 'page') {
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(-sz * 0.8, -sz * 1.1, sz * 1.6, sz * 2.2);
          ctx.strokeRect(-sz * 0.8, -sz * 1.1, sz * 1.6, sz * 2.2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, sz, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
};
