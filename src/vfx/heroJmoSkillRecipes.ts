import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { DEFAULT_ENEMY_FRAME } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { DEFAULT_HERO_FRAME } from '../utils/heroVfxFrame';
import type { JmoSpawnOptions } from './jmoCfxrTypes';

export interface SkillVfxContext {
  skillType: string;
  tier: 1 | 2 | 3;
  heroFrame?: HeroVfxFrame;
  enemyFrame?: EnemyVfxFrame;
}

export interface HeroSpriteCue {
  kind: 'projectile' | 'beam' | 'slash' | 'orb' | 'impact' | 'muzzle' | 'ono' | 'drop';
  src: string;
  frames?: string[];
  frameFps?: number;
  fromX: number;
  fromY: number;
  toX?: number;
  toY?: number;
  widthPx: number;
  /** When set (e.g. melee trails), sizes the sprite directly to the enemy's live bounding silhouette. */
  enemySizeRatio?: number;
  delayMs: number;
  durationMs: number;
  rotateDeg?: number;
  flipX?: boolean;
  flipY?: boolean;
  spinDeg?: number;
  arcPx?: number;
  glowColor?: string;
  blend?: 'normal' | 'screen';
  sweepMode?: 'arc-ccw' | 'arc-cw' | 'linear' | 'radial' | 'orb';
  sweepStartDeg?: number;
  sweepSpanDeg?: number;
  sweepCxPct?: number;
  sweepCyPct?: number;
  sweepDirDeg?: number;
  chargeFrac?: number;
  arcWorldY?: number;
}

/** Legacy static weapon trails cleared — rebuilt hero-by-hero using pure AAA CFXR 1-4 WebGL2 particles. */
export const ALL_WEAPON_TRAIL_SPRITES: string[] = [];

export interface HeroSkillVfxBundle {
  cfxr: JmoSpawnOptions[];
  sprites: HeroSpriteCue[];
}

/**
 * Exact normalized (u, v) launch origin measured on each redesigned hero's combat sprite
 * so projectiles & cast auras emerge straight from the character's hand/weapon.
 */
const HERO_SKILL_LAUNCH_UV: Record<string, [number, number]> = {
  // Perseo (raised glowing left hand in perseo_cast.webp)
  perseo_bola_hielo: [0.84, 0.13],
  perseo_proyectil_hielo: [0.84, 0.15],
  perseo_espada_hielo: [0.76, 0.28],
  // Prometeo (cupped flaming hands in prometeo_cast.webp)
  prometeo_fire_bolt: [0.78, 0.25],
  prometeo_bola_fuego: [0.78, 0.25],
  llamarada_infernal: [0.78, 0.25],
  prometeo_espada_verde: [0.74, 0.30],
  // Magordito (pointing armored gauntlet in magordito_cast_rayo.webp)
  rayo_necrotico: [0.76, 0.20],
  drenar_maldiciones: [0.76, 0.20],
  fortalecer_marioneta: [0.76, 0.24],
  // Kairon (extended revolver barrel in kairon_attack.webp / kairon_attack_dual.webp)
  kairon_tiro_doble: [0.84, 0.34],
  kairon_s1: [0.84, 0.34],
  kairon_disparo_dual: [0.84, 0.32],
  kairon_s2: [0.84, 0.32],
  kairon_espadazo_largo: [0.76, 0.30],
  kairon_ult: [0.76, 0.30],
  // Mongraal (heavy revolver barrel in mongraal_attack.webp)
  mongraal_tiro_normal: [0.92, 0.24],
  mongraal_cargar_y_disparar: [0.92, 0.24],
  // Smurph Draco (glowing dragon claw & dragon snout in smurph_cast.webp)
  smurph_bolas_fuego: [0.80, 0.31],
  smurph_aliento_rayo: [0.58, 0.19],
  // Barled (magic lute headstock & strumming hand in barled_cast.webp)
  barled_fuego_feerico: [0.76, 0.35],
  // Lymeir (glowing lantern & open tricolor grimoire in lymeir_cast.webp)
  lymeir_saeta_farol: [0.88, 0.26],
  lymeir_grimorio_tricolor: [0.28, 0.34],
  // Giovani (floating purple-flame open tome & raised hand in giovani_cast.webp)
  giovani_tomo: [0.62, 0.46],
  giovani_plumas: [0.86, 0.16],
  giovani_treta: [0.86, 0.16],
  // Stariax (mouth in stariax_cast_escupitajo.webp)
  stariax_escupitajo: [0.78, 0.18],
  lluvia_caustica: [0.78, 0.18],
  // Raxxar & Ragnavaldr (throwing arm)
  raxxar_lanza: [0.78, 0.24],
  ragnavaldr_doble_lanza: [0.78, 0.26],
  ragnavaldr_cuchillo_hielo: [0.80, 0.24],
};

function getAnchors(heroFrame?: HeroVfxFrame, enemyFrame?: EnemyVfxFrame, skillType?: string) {
  const hf = heroFrame ?? DEFAULT_HERO_FRAME;
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;

  const hScale = Math.min(1.15, Math.max(0.32, hf.scaleMul ?? 1));
  const eScale = Math.min(1.38, Math.max(0.65, (ef.height ?? 0.46) / 0.46));

  const hx = hf.x;
  const hy = hf.y;
  const launchUv = skillType ? HERO_SKILL_LAUNCH_UV[skillType] : undefined;
  const imgL = hf.imgLeft ?? hx - 0.12 * hScale;
  const imgT = hf.imgTop ?? hy - 0.28 * hScale;
  const imgW = hf.imgWidth ?? 0.24 * hScale;
  const imgH = hf.imgHeight ?? 0.54 * hScale;

  const handX = launchUv
    ? Math.min(0.48, Math.max(0.04, imgL + launchUv[0] * imgW))
    : Math.min(0.46, hx + 0.062 * hScale);
  const handY = launchUv
    ? Math.min(0.82, Math.max(0.12, imgT + launchUv[1] * imgH))
    : Math.max(0.2, hy - 0.022 * hScale);
  const heroFeetX = hf.feetXPct / 100;
  const heroFeetY = Math.min(0.86, hy + 0.16 * hScale);

  const ex = ef.x;
  const ey = ef.y;
  const headX = ef.headX;
  const headY = ef.headY;
  const enemyFeetX = ef.x;
  const enemyFeetY =
    ef.top !== undefined
      ? Math.min(0.94, ef.top + (ef.height ?? 0.46))
      : Math.min(0.92, ef.y + (ef.height ?? 0.46) * 0.5);
  // Sky-falling lightning bolts & divine pillars land 25% lower in Y on the enemy
  const skyStrikeY = Math.min(0.98, enemyFeetY * 1.25);

  const aimAngleUnityDeg = (Math.atan2(-(ey - handY), ex - handX) * 180) / Math.PI;
  const aimAngleCssDeg = (Math.atan2(ey - handY, ex - handX) * 180) / Math.PI;

  return {
    hx,
    hy,
    handX,
    handY,
    heroFeetX,
    heroFeetY,
    ex,
    ey,
    headX,
    headY,
    enemyFeetX,
    enemyFeetY,
    skyStrikeY,
    hScale,
    eScale,
    aimAngleUnityDeg,
    aimAngleCssDeg,
  };
}

/**
 * AAA 7DS Grand Cross-style Combat VFX Choreography built hero-by-hero with
 * pure multi-layered JMO Cartoon FX Remaster (CFXR 1-4) WebGL2 particles.
 *
 * Currently redesigned:
 *  1. PERSEO (Sangre de Escarcha): perseo_proyectil_hielo, perseo_espada_hielo, perseo_bola_hielo + 5-stack Detonation
 */
export function buildHeroJmoSkillBundle(ctx: SkillVfxContext): HeroSkillVfxBundle {
  const { skillType, tier, heroFrame, enemyFrame } = ctx;
  const a = getAnchors(heroFrame, enemyFrame, skillType);

  const tierMul = tier === 3 ? 1.18 : tier === 2 ? 1.09 : 1.0;
  const hFit = a.hScale * tierMul;
  const eFit = a.eScale * tierMul;

  const cfxr: JmoSpawnOptions[] = [];
  const sprites: HeroSpriteCue[] = [];

  const addOno = (
    src: string,
    delayMs: number,
    baseWidthPx = 88,
    rotateDeg = -9,
    dy = -0.21,
    dx = -0.03,
    durationMs = 580,
  ) => {
    sprites.push({
      kind: 'ono',
      src,
      fromX: Math.min(0.86, Math.max(0.14, a.ex + dx)),
      fromY: Math.max(0.14, Math.min(0.78, a.ey + dy)),
      widthPx: Math.min(176, Math.round(baseWidthPx * 1.38 * eFit)),
      delayMs,
      durationMs,
      rotateDeg,
    });
  };

  const addOnoAt = (
    src: string,
    x: number,
    y: number,
    delayMs: number,
    baseWidthPx = 74,
    rotateDeg = -10,
    durationMs = 520,
  ) => {
    sprites.push({
      kind: 'ono',
      src,
      fromX: Math.min(0.88, Math.max(0.12, x)),
      fromY: Math.max(0.12, Math.min(0.80, y)),
      widthPx: Math.min(164, Math.round(baseWidthPx * 1.32 * Math.max(hFit, eFit))),
      delayMs,
      durationMs,
      rotateDeg,
    });
  };

  // Pre-computed comic scatter patterns so multi-hit onomatopoeias pop cleanly in distinct spots
  const ONO_SCATTER: Array<[number, number, number]> = [
    [-0.11, -0.24, -14],
    [0.09, -0.18, 12],
    [-0.08, -0.08, -9],
    [0.11, -0.26, 16],
    [-0.02, -0.29, -6],
    [0.10, -0.07, 10],
    [-0.13, -0.15, -16],
    [0.03, -0.14, 7],
  ];

  /**
   * AAA 7DS-grade animated weapon trail using our pre-baked 4-frame hand-painted trails
   * (each pixel has its own subtle self-colored glow pre-baked offline into baked_trails/ —
   * ZERO real-time glow calculation and ZERO white blowout!).
   */
  const addMeleeTrail = (
    basePathNoExt: string,
    opts: {
      delayMs: number;
      durationMs?: number;
      widthPx?: number;
      rotateDeg?: number;
      dx?: number;
      dy?: number;
      flipX?: boolean;
      flipY?: boolean;
      sweepMode?: 'arc-ccw' | 'arc-cw' | 'linear';
      sweepStartDeg?: number;
      sweepDirDeg?: number;
      glowColor?: string;
      doubleGleam?: boolean;
    },
  ) => {
    const fileName = basePathNoExt.split('/').pop() ?? basePathNoExt;
    const bakedBase = `/assets/combat/baked_trails/${fileName}`;
    const frames = [
      `${bakedBase}.webp`,
      `${bakedBase}_a1.webp`,
      `${bakedBase}_a2.webp`,
      `${bakedBase}_a3.webp`,
    ];
    const fromX = Math.min(0.88, Math.max(0.14, a.ex + (opts.dx ?? -0.02)));
    const fromY = Math.min(0.84, Math.max(0.14, a.ey + (opts.dy ?? 0)));
    // Express trail size relative to the enemy's actual silhouette (~0.92x..1.14x of enemy height)
    // so slashes always fit small mobs, standard enemies, and giant bosses cleanly!
    const relMul = Math.min(1.16, Math.max(0.82, (opts.widthPx ?? 260) / 260));
    const widthPx = Math.round(168 * relMul * a.eScale);
    const durationMs = opts.durationMs ?? 275;

    sprites.push({
      kind: 'slash',
      src: frames[0],
      frames,
      frameFps: 20,
      fromX,
      fromY,
      widthPx,
      enemySizeRatio: 0.96 * relMul,
      delayMs: opts.delayMs,
      durationMs,
      rotateDeg: opts.rotateDeg ?? -8,
      flipX: opts.flipX,
      flipY: opts.flipY,
      blend: 'normal',
      sweepMode: opts.sweepMode ?? 'arc-ccw',
      sweepStartDeg: opts.sweepStartDeg ?? 36,
      sweepDirDeg: opts.sweepDirDeg ?? 135,
    });
  };

  switch (skillType) {
    // =========================================================================
    // 1. PERSEO — SANGRE DE ESCARCHA (7DS Grand Cross Style · Pure CFXR 1-4)
    // =========================================================================

    case 'perseo_proyectil_hielo': {
      // Staggered Crystalline Volley (T1: 2 shards, T2: 4 shards, T3: 6 rapid lances) — zero flat auras on Perseo
      const count = tier === 3 ? 6 : tier === 2 ? 4 : 2;
      const stepSec = tier === 3 ? 0.065 : 0.085;
      const flightSec = 0.23;

      for (let i = 0; i < count; i++) {
        const launchDelay = 0.05 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const arcLift = (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 3) * 0.03);

        // Primary CFXR3 Iceball B + Trail projectile
        cfxr.push({
          prefabId: 'iceball_b_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: (0.24 + (tier - 1) * 0.03) * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay,
          prewarmSec: 0.12,
          travelTo: {
            x: a.ex + ((i % 3) - 1) * 0.025,
            y: a.ey + spreadY * 0.7,
            durationSec: flightSec,
            arcY: arcLift,
          },
        });

        // High-speed crystalline streak companion
        cfxr.push({
          prefabId: 'plasma_shoot_blue',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.22 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay + 0.01,
          travelTo: {
            x: a.ex,
            y: a.ey + spreadY * 0.6,
            durationSec: flightSec * 0.9,
          },
        });

        // Per-shard rhythmic frost hit (7DS multi-hit feel)
        const hitTime = launchDelay + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno(
          i % 2 === 0 ? '/assets/combat/perseo_ono_frost.webp' : '/assets/combat/perseo_ono_crack.webp',
          Math.round(hitTime * 1000),
          64 + (i % 2) * 8,
          orot,
          oy,
          ox,
          490,
        );
        cfxr.push({
          prefabId: 'hit_ice_b',
          x: a.ex + ((i % 3) - 1) * 0.03,
          y: a.ey + spreadY * 0.7,
          scale: 0.30 * eFit,
          delaySec: hitTime,
        });
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex,
          y: a.ey + spreadY * 0.5,
          scale: 0.26 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 185,
          delaySec: hitTime,
        });
      }

      // Phase 3 — Finisher Glacial Shatter at final impact
      const finalHit = 0.05 + (count - 1) * stepSec + flightSec;
      cfxr.push({
        prefabId: 'hit_ice_debris',
        x: a.ex,
        y: a.ey,
        scale: 0.44 * eFit,
        delaySec: finalHit,
      });
      cfxr.push({
        prefabId: 'hit_ice_a_ground',
        x: a.enemyFeetX,
        y: a.enemyFeetY,
        scale: 0.42 * eFit,
        delaySec: finalHit + 0.02,
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.ex,
        y: a.ey,
        scale: 0.32 * eFit,
        hueShiftDeg: 185,
        delaySec: finalHit,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'sword_hit_ice_slash',
          x: a.ex,
          y: a.ey,
          scale: 0.42 * eFit,
          delaySec: finalHit + 0.03,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'wave_explosion_blue',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          delaySec: finalHit + 0.02,
        });
        cfxr.push({
          prefabId: 'disintegrate_cyan_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.46 * eFit,
          delaySec: finalHit + 0.05,
        });
      }
      break;
    }

    case 'perseo_espada_hielo': {
      // AAA Rebuilt Glacial Blade — sequential non-overlapping X-combo using Tier 1 trail
      addOno('/assets/combat/perseo_ono_slash.webp', 100, 90, -14);
      addMeleeTrail('/assets/combat/perseo_vfx_ice_slash', {
        delayMs: 20,
        durationMs: 190,
        widthPx: 256,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.34 * eFit, hueShiftDeg: 185, delaySec: 0.09 });

      // Tier 2 (Silver) — Clean X-Cross counter-slash right after Hit 1 clears
      if (tier >= 2) {
        addOno('/assets/combat/perseo_ono_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/perseo_vfx_ice_slash', {
          delayMs: 210,
          durationMs: 190,
          widthPx: 266,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'hit_ice_b', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: 0.28 });
      }

      // Tier 3 (Gold) — Sequential 3rd Finisher Cleave right after the X clears
      if (tier === 3) {
        addOno('/assets/combat/perseo_ono_crack.webp', 475, 98, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/perseo_vfx_ice_slash', {
          delayMs: 400,
          durationMs: 215,
          widthPx: 286,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.47 });
        cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey - 0.03, scale: 0.54 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.49 });
      }
      break;
    }

    case 'perseo_bola_hielo': {
      addOno('/assets/combat/perseo_ono_freeze.webp', 410, 94, -7);
      // Crisp hand-sparkle anticipation + Giant Dual-Layer Glacial Meteor Launch (zero flat auras on Perseo)
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.handX,
        y: a.handY,
        scale: 0.22 * hFit,
        hueShiftDeg: 185,
        delaySec: 0.06,
      });

      const launchSec = 0.14;
      const travelSec = 0.34;
      const impactSec = launchSec + travelSec;

      cfxr.push({
        prefabId: 'iceball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.48 + (tier - 1) * 0.06) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec,
        prewarmSec: 0.22,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: travelSec,
          arcY: 0.22,
        },
      });
      cfxr.push({
        prefabId: 'iceball_b_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.38 + (tier - 1) * 0.05) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec + 0.03,
        prewarmSec: 0.15,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: travelSec,
          arcY: 0.25,
        },
      });

      // Phase 3 — Cataclysmic Glacial Shatter Impact
      cfxr.push({
        prefabId: 'wave_explosion_blue',
        x: a.ex,
        y: a.ey,
        scale: 0.56 * eFit,
        delaySec: impactSec,
      });
      cfxr.push({
        prefabId: 'hit_ice_a',
        x: a.ex,
        y: a.ey,
        scale: 0.52 * eFit,
        delaySec: impactSec,
      });
      cfxr.push({
        prefabId: 'hit_ice_b',
        x: a.ex,
        y: a.ey - 0.03,
        scale: 0.46 * eFit,
        delaySec: impactSec + 0.03,
      });
      cfxr.push({
        prefabId: 'hit_ice_a_ground',
        x: a.enemyFeetX,
        y: a.enemyFeetY,
        scale: 0.54 * eFit,
        delaySec: impactSec + 0.02,
      });
      cfxr.push({
        prefabId: 'hit_ice_debris',
        x: a.ex,
        y: a.ey,
        scale: 0.56 * eFit,
        delaySec: impactSec + 0.02,
      });
      cfxr.push({
        prefabId: 'disintegrate_cyan_hdr',
        x: a.ex,
        y: a.ey,
        scale: 0.54 * eFit,
        delaySec: impactSec + 0.04,
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.ex,
        y: a.ey,
        scale: 0.38 * eFit,
        hueShiftDeg: 185,
        delaySec: impactSec,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'sword_hit_ice_cross',
          x: a.ex,
          y: a.ey,
          scale: 0.54 * eFit,
          delaySec: impactSec + 0.06,
        });
      }
      if (tier === 3) {
        // Delayed secondary crystal implosion (7DS Gold-card double-burst payoff!)
        cfxr.push({
          prefabId: 'laser_blue_impact',
          x: a.ex,
          y: a.ey,
          scale: 0.52 * eFit,
          delaySec: impactSec + 0.16,
        });
        cfxr.push({
          prefabId: 'hit_ice_debris',
          x: a.ex,
          y: a.ey - 0.04,
          scale: 0.58 * eFit,
          delaySec: impactSec + 0.16,
        });
        cfxr.push({
          prefabId: 'wave_explosion_blue',
          x: a.ex,
          y: a.ey,
          scale: 0.60 * eFit,
          delaySec: impactSec + 0.17,
        });
      }
      break;
    }

    // =========================================================================
    // 2. PROMETEO — CAZADOR DE SANGRE ÍGNEO (7DS Style · Dual Inferno CFXR 1-4)
    // =========================================================================

    case 'prometeo_fire_bolt': {
      // Crisp fiery hand spark (zero flat auras)
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.handX,
        y: a.handY,
        scale: 0.20 * hFit,
        hueShiftDeg: 14,
        delaySec: 0,
      });

      const bolts = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.095;
      const flightSec = 0.21;

      for (let i = 0; i < bolts; i++) {
        const launchDelay = 0.04 + i * stepSec;
        const spreadY = (i - (bolts - 1) / 2) * 0.032;
        const arcLift = (i % 2 === 0 ? 1 : -1) * 0.08;

        cfxr.push({
          prefabId: 'fireball_b_trail_nosmoke',
          x: a.handX,
          y: a.handY + spreadY,
          scale: (0.28 + (tier - 1) * 0.04) * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay,
          prewarmSec: 0.12,
          travelTo: {
            x: a.ex + ((i % 3) - 1) * 0.025,
            y: a.ey + spreadY * 0.65,
            durationSec: flightSec,
            arcY: arcLift,
          },
        });
        cfxr.push({
          prefabId: 'laser_orange_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.24 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay + 0.01,
          travelTo: {
            x: a.ex,
            y: a.ey + spreadY * 0.6,
            durationSec: flightSec * 0.88,
          },
        });

        const hitTime = launchDelay + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitTime * 1000), 68 + i * 5, orot, oy, ox, 520);
        cfxr.push({
          prefabId: 'hit_fire_a',
          x: a.ex + ((i % 3) - 1) * 0.025,
          y: a.ey + spreadY * 0.6,
          scale: 0.36 * eFit,
          delaySec: hitTime,
        });
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex,
          y: a.ey + spreadY * 0.5,
          scale: 0.28 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 12,
          delaySec: hitTime,
        });
      }

      const finalHit = 0.04 + (bolts - 1) * stepSec + flightSec;
      cfxr.push({
        prefabId: 'hit_fire_c',
        x: a.ex,
        y: a.ey,
        scale: 0.44 * eFit,
        delaySec: finalHit,
      });
      cfxr.push({
        prefabId: 'sparks_exp_straight_double',
        x: a.ex,
        y: a.ey,
        scale: 0.36 * eFit,
        delaySec: finalHit + 0.01,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'hit_fire_d_ground',
          x: a.enemyFeetX,
          y: a.enemyFeetY,
          scale: 0.44 * eFit,
          delaySec: finalHit + 0.02,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'fire_explosion_a',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          delaySec: finalHit + 0.02,
        });
        cfxr.push({
          prefabId: 'wave_explosion_red',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          delaySec: finalHit + 0.03,
        });
      }
      break;
    }

    case 'prometeo_espada_verde':
    case 'prometeo_s2': {
      // AAA Rebuilt Cursed Emerald Flame Blade — sequential non-overlapping X-combo using Tier 1 trail
      const emeraldIceHue = -52;
      addOno('/assets/combat/edacorn_vfx_slash.webp', 100, 90, -14);
      addMeleeTrail('/assets/combat/prometeo_vfx_tajo_verde', {
        delayMs: 20,
        durationMs: 190,
        widthPx: 258,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.10 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.32 * eFit, hueShiftDeg: 105, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/prometeo_vfx_tajo_verde', {
          delayMs: 210,
          durationMs: 190,
          widthPx: 268,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.28 });
        cfxr.push({ prefabId: 'hit_ice_b', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.28 });
      }

      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 475, 98, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/prometeo_vfx_tajo_verde', {
          delayMs: 400,
          durationMs: 215,
          widthPx: 288,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.47 });
        cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.48 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.49 });
      }
      break;
    }

    case 'prometeo_bola_fuego':
    case 'llamarada_infernal':
    case 'prometeo_ult': {
      addOno('/assets/combat/prometeo_vfx_boom.webp', 460, 94, -7);
      // Crisp ignition spark at Prometeo's hands (zero flat auras)
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.handX,
        y: a.handY,
        scale: 0.24 * hFit,
        hueShiftDeg: 14,
        delaySec: 0.04,
      });

      const launchSec = 0.14;
      const travelSec = 0.34;
      const impactSec = launchSec + travelSec;

      // Colossal Dual-Layer Fireball Meteor (parabolic arc maintained)
      cfxr.push({
        prefabId: 'fireball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.50 + (tier - 1) * 0.06) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec,
        prewarmSec: 0.22,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: travelSec,
          arcY: 0.22,
        },
      });
      cfxr.push({
        prefabId: 'fireball_b_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.40 + (tier - 1) * 0.05) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec + 0.03,
        prewarmSec: 0.15,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: travelSec,
          arcY: 0.25,
        },
      });

      // Cataclysmic Conflagration Impact
      cfxr.push({
        prefabId: 'fire_explosion_b',
        x: a.ex,
        y: a.ey,
        scale: 0.56 * eFit,
        delaySec: impactSec,
      });
      cfxr.push({
        prefabId: 'explosion_orange_hdr',
        x: a.ex,
        y: a.ey - 0.02,
        scale: 0.54 * eFit,
        delaySec: impactSec + 0.02,
      });
      cfxr.push({
        prefabId: 'wave_explosion_red',
        x: a.ex,
        y: a.ey,
        scale: 0.56 * eFit,
        delaySec: impactSec,
      });
      cfxr.push({
        prefabId: 'hit_fire_d_ground',
        x: a.enemyFeetX,
        y: a.enemyFeetY,
        scale: 0.54 * eFit,
        delaySec: impactSec + 0.02,
      });
      cfxr.push({
        prefabId: 'sparks_explosion_hdr',
        x: a.ex,
        y: a.ey,
        scale: 0.50 * eFit,
        delaySec: impactSec + 0.03,
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.ex,
        y: a.ey,
        scale: 0.36 * eFit,
        hueShiftDeg: 14,
        delaySec: impactSec,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'sword_hit_fire_cross',
          x: a.ex,
          y: a.ey,
          scale: 0.54 * eFit,
          delaySec: impactSec + 0.06,
        });
        cfxr.push({
          prefabId: 'fire_ring',
          x: a.enemyFeetX,
          y: a.enemyFeetY,
          scale: 0.48 * eFit,
          delaySec: impactSec + 0.05,
        });
      }
      if (tier === 3) {
        // Delayed Dual-Inferno Secondary Burst (Crimson + Cursed Emerald flash!)
        cfxr.push({
          prefabId: 'fire_explosion_a',
          x: a.ex,
          y: a.ey - 0.03,
          scale: 0.58 * eFit,
          delaySec: impactSec + 0.16,
        });
        cfxr.push({
          prefabId: 'explosion_green_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.50 * eFit,
          delaySec: impactSec + 0.17,
        });
        cfxr.push({
          prefabId: 'laser_orange_impact',
          x: a.ex,
          y: a.ey,
          scale: 0.52 * eFit,
          delaySec: impactSec + 0.16,
        });
      }
      break;
    }

    // =========================================================================
    // 3. MAGORDITO — NIGROMANTE OSCURO (7DS Style · Necrotic Soul CFXR 1-4)
    // =========================================================================

    case 'rayo_necrotico':
    case 'mago_s1': {
      // Strikes VERTICALLY DOWN FROM THE SKY directly onto the enemy!
      const necroAquaHue = -26;
      const strikes = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.09;
      const dropSec = 0.16;

      for (let i = 0; i < strikes; i++) {
        const launchDelay = 0.02 + i * stepSec;
        const offsetX = (i - (strikes - 1) / 2) * 0.045;
        const targetX = a.ex + offsetX;
        const groundY = a.skyStrikeY;

        // Vertical CFXR sky lightning bolt striking down onto the center of the enemy's ground shadow
        cfxr.push({
          prefabId: 'lightning_strike',
          x: targetX,
          y: groundY,
          scale: (0.48 + (tier - 1) * 0.06) * eFit,
          hueShiftDeg: necroAquaHue,
          delaySec: launchDelay,
        });
        // Vertical descending aquamarine beam from top of screen -> center of enemy ground shadow
        cfxr.push({
          prefabId: 'laser_blue_trail',
          x: targetX,
          y: 0.02,
          scale: (0.36 + (tier - 1) * 0.05) * eFit,
          eulerDeg: [0, 90, -90],
          hueShiftDeg: necroAquaHue,
          delaySec: launchDelay,
          travelTo: {
            x: targetX,
            y: groundY,
            durationSec: dropSec,
          },
        });
        cfxr.push({
          prefabId: 'laser_donut_blue_trail',
          x: targetX,
          y: 0.04,
          scale: 0.30 * eFit,
          eulerDeg: [0, 90, -90],
          hueShiftDeg: necroAquaHue,
          delaySec: launchDelay + 0.015,
          travelTo: {
            x: targetX,
            y: groundY,
            durationSec: dropSec,
          },
        });

        const hitTime = launchDelay + dropSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitTime * 1000), 72 + i * 6, orot, oy, ox, 520);
        cfxr.push({
          prefabId: 'lightning_impact',
          x: targetX,
          y: groundY,
          scale: 0.46 * eFit,
          hueShiftDeg: necroAquaHue,
          delaySec: hitTime,
        });
        cfxr.push({
          prefabId: 'laser_blue_impact',
          x: targetX,
          y: groundY,
          scale: 0.42 * eFit,
          hueShiftDeg: necroAquaHue,
          delaySec: hitTime,
        });
        cfxr.push({
          prefabId: 'sparks_hit_omni',
          x: targetX,
          y: groundY,
          scale: 0.32 * eFit,
          hueShiftDeg: 155,
          delaySec: hitTime,
        });
      }

      const finalHit = 0.02 + (strikes - 1) * stepSec + dropSec;
      cfxr.push({
        prefabId: 'skull_fire_blue',
        x: a.ex,
        y: a.enemyFeetY - 0.04,
        scale: 0.44 * eFit,
        hueShiftDeg: -22,
        delaySec: finalHit,
      });
      cfxr.push({
        prefabId: 'souls_escape',
        x: a.ex,
        y: a.enemyFeetY,
        scale: 0.44 * eFit,
        hueShiftDeg: -20,
        delaySec: finalHit + 0.02,
      });
      cfxr.push({
        prefabId: 'disintegrate_cyan_hdr',
        x: a.ex,
        y: a.enemyFeetY,
        scale: 0.48 * eFit,
        hueShiftDeg: -24,
        delaySec: finalHit + 0.01,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'skull_heads_burst',
          x: a.ex,
          y: a.enemyFeetY - 0.02,
          scale: 0.46 * eFit,
          hueShiftDeg: -20,
          delaySec: finalHit + 0.03,
        });
        cfxr.push({
          prefabId: 'wave_explosion_blue',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.52 * eFit,
          hueShiftDeg: -24,
          delaySec: finalHit + 0.02,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'skull_resonance',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.54 * eFit,
          hueShiftDeg: -20,
          delaySec: finalHit + 0.05,
        });
        cfxr.push({
          prefabId: 'explosion_purple_hdr',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.50 * eFit,
          delaySec: finalHit + 0.12,
        });
        cfxr.push({
          prefabId: 'disintegrate_cyan_hdr',
          x: a.ex,
          y: a.enemyFeetY - 0.03,
          scale: 0.54 * eFit,
          hueShiftDeg: -24,
          delaySec: finalHit + 0.14,
        });
      }
      break;
    }

    case 'drenar_maldiciones':
    case 'mago_s2': {
      addOno('/assets/combat/edacorn_vfx_slash.webp', 150, 88, -8);
      // Spectral Ghost Slash + Soul-Drain Return back to Magordito!
      const necroAquaHue = -22;
      cfxr.push({
        prefabId: 'sword_trail_ghost_180',
        x: a.ex - 0.03,
        y: a.ey,
        scale: 0.56 * eFit,
        eulerDeg: [16, 0, -26],
        hueShiftDeg: necroAquaHue,
        delaySec: 0.04,
      });
      cfxr.push({
        prefabId: 'sword_hit_ghost_slash',
        x: a.ex,
        y: a.ey,
        scale: 0.48 * eFit,
        hueShiftDeg: necroAquaHue,
        delaySec: 0.13,
      });
      cfxr.push({
        prefabId: 'skull_heads_burst',
        x: a.ex,
        y: a.ey - 0.02,
        scale: 0.44 * eFit,
        hueShiftDeg: necroAquaHue,
        delaySec: 0.14,
      });
      cfxr.push({
        prefabId: 'souls_escape',
        x: a.ex,
        y: a.ey,
        scale: 0.46 * eFit,
        hueShiftDeg: necroAquaHue,
        delaySec: 0.15,
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.ex,
        y: a.ey,
        scale: 0.32 * eFit,
        hueShiftDeg: 155,
        delaySec: 0.13,
      });

      // Reverse Soul-Drain essence flying BACK from Enemy -> Magordito!
      const reverseAngle = (Math.atan2(-(a.hy - a.ey), a.hx - a.ex) * 180) / Math.PI;
      cfxr.push({
        prefabId: 'plasma_shoot_blue',
        x: a.ex,
        y: a.ey,
        scale: 0.32 * eFit,
        eulerDeg: [0, 90, reverseAngle],
        hueShiftDeg: -26,
        delaySec: 0.22,
        travelTo: {
          x: a.hx,
          y: a.hy,
          durationSec: 0.30,
          arcY: 0.18,
        },
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.hx,
        y: a.hy,
        scale: 0.24 * hFit,
        hueShiftDeg: 155,
        delaySec: 0.52,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'sword_trail_ghost_180',
          x: a.ex - 0.02,
          y: a.ey,
          scale: 0.54 * eFit,
          eulerDeg: [-18, 0, 148],
          hueShiftDeg: necroAquaHue,
          delaySec: 0.16,
        });
        cfxr.push({
          prefabId: 'skull_resonance',
          x: a.ex,
          y: a.ey,
          scale: 0.50 * eFit,
          hueShiftDeg: necroAquaHue,
          delaySec: 0.24,
        });
        cfxr.push({
          prefabId: 'wave_explosion_purple',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          delaySec: 0.24,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'sword_trail_ghost_360',
          x: a.ex,
          y: a.ey,
          scale: 0.60 * eFit,
          eulerDeg: [12, 0, -10],
          hueShiftDeg: necroAquaHue,
          delaySec: 0.26,
        });
        cfxr.push({
          prefabId: 'monster_explosion_purple',
          x: a.ex,
          y: a.ey,
          scale: 0.54 * eFit,
          delaySec: 0.34,
        });
        cfxr.push({
          prefabId: 'poison_cloud_skulls',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          hueShiftDeg: -30,
          delaySec: 0.35,
        });
        cfxr.push({
          prefabId: 'disintegrate_cyan_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.52 * eFit,
          hueShiftDeg: -24,
          delaySec: 0.36,
        });
      }
      break;
    }

    case 'fortalecer_marioneta':
    case 'mago_ult': {
      addOno('/assets/combat/magordito_vfx_bonk.webp', 120, 86, -8, -0.18);
      // Titanic Heavy Blunt-Force Punch — Clean particle-only concussive aquamarine impact strictly ON THE ENEMY (zero quad artifacts!)
      const aquaHue = -24;
      const aquaWarmHue = 152;
      cfxr.push({
        prefabId: 'explosion_quick',
        x: a.ex,
        y: a.ey,
        scale: 0.48 * eFit,
        hueShiftDeg: aquaWarmHue,
        delaySec: 0.07,
      });
      cfxr.push({
        prefabId: 'hit_electric_a',
        x: a.ex,
        y: a.ey,
        scale: 0.46 * eFit,
        hueShiftDeg: aquaHue,
        delaySec: 0.07,
      });
      cfxr.push({
        prefabId: 'wave_explosion_blue',
        x: a.ex,
        y: a.ey,
        scale: 0.52 * eFit,
        hueShiftDeg: aquaHue,
        delaySec: 0.08,
      });
      cfxr.push({
        prefabId: 'sparks_exp_double',
        x: a.ex,
        y: a.ey,
        scale: 0.44 * eFit,
        hueShiftDeg: aquaWarmHue,
        delaySec: 0.08,
      });
      cfxr.push({
        prefabId: 'sparks_hit_dir',
        x: a.ex,
        y: a.ey,
        scale: 0.38 * eFit,
        eulerDeg: [0, 90, 0],
        hueShiftDeg: 155,
        delaySec: 0.08,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'explosion_projections',
          x: a.ex,
          y: a.ey,
          scale: 0.48 * eFit,
          hueShiftDeg: aquaWarmHue,
          delaySec: 0.09,
        });
        cfxr.push({
          prefabId: 'smoke_poof',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.46 * eFit,
          hueShiftDeg: aquaWarmHue,
          delaySec: 0.10,
        });
        cfxr.push({
          prefabId: 'hit_fire_a',
          x: a.ex,
          y: a.ey,
          scale: 0.46 * eFit,
          hueShiftDeg: aquaWarmHue,
          delaySec: 0.10,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'sparks_explosion_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.54 * eFit,
          hueShiftDeg: aquaWarmHue,
          delaySec: 0.12,
        });
        cfxr.push({
          prefabId: 'skull_resonance',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.56 * eFit,
          hueShiftDeg: aquaHue,
          delaySec: 0.14,
        });
        cfxr.push({
          prefabId: 'wave_explosion_blue',
          x: a.ex,
          y: a.enemyFeetY,
          scale: 0.62 * eFit,
          hueShiftDeg: aquaHue,
          delaySec: 0.17,
        });
      }
      break;
    }

    // =========================================================================
    // 4. PEPE LOUX — PATRIARCA DE LA MANSIÓN LOUX (7DS Style · Forged Axe + Aquatic Oar)
    // =========================================================================

    case 'pepe_ataque':
    case 'pepe_s1': {
      // AAA Rebuilt Dwarven Battle-Axe — sequential non-overlapping X-combo using Tier 1 trail
      const goldIceHue = -148;
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 90, -14);
      addMeleeTrail('/assets/combat/pepe_vfx_hachazo_t1', {
        delayMs: 20,
        durationMs: 195,
        widthPx: 260,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.40 * eFit, delaySec: 0.10 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.34 * eFit, hueShiftDeg: 22, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/pepe_vfx_hachazo_t1', {
          delayMs: 215,
          durationMs: 195,
          widthPx: 272,
          rotateDeg: 26,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.29 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.30 });
      }

      if (tier === 3) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 485, 98, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/pepe_vfx_hachazo_t1', {
          delayMs: 410,
          durationMs: 215,
          widthPx: 292,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.56 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.48 });
        cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.49 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.50 });
      }
      break;
    }

    case 'pepe_remo':
    case 'pepe_ult': {
      // AAA Rebuilt Aquatic Oar Smash — sequential non-overlapping X-combo using Tier 1 trail
      const oceanHue = 8;
      addOno('/assets/combat/magordito_vfx_bonk.webp', 100, 90, -12);
      addMeleeTrail('/assets/combat/pepe_vfx_remo_t1', {
        delayMs: 20,
        durationMs: 195,
        widthPx: 260,
        rotateDeg: -24,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'bubbles_hit', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.10 });
      cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: oceanHue, delaySec: 0.11 });
      cfxr.push({ prefabId: 'sparks_hit_dir', x: a.ex, y: a.ey, scale: 0.34 * eFit, eulerDeg: [0, 90, -10], hueShiftDeg: 158, delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/magordito_vfx_bonk.webp', 290, 86, 13, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/pepe_vfx_remo_t1', {
          delayMs: 215,
          durationMs: 195,
          widthPx: 272,
          rotateDeg: 24,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'bubbles_whirl', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.enemyFeetY, scale: 0.60 * eFit, delaySec: 0.29 });
        cfxr.push({ prefabId: 'hit_ice_b_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: oceanHue, delaySec: 0.30 });
      }
      if (tier === 3) {
        addOno('/assets/combat/magordito_vfx_bonk.webp', 485, 96, -5, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/pepe_vfx_remo_t1', {
          delayMs: 410,
          durationMs: 215,
          widthPx: 292,
          rotateDeg: -4,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey - 0.02, scale: 0.68 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'bubbles_whirl', x: a.ex, y: a.enemyFeetY, scale: 0.62 * eFit, delaySec: 0.49 });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.62 * eFit, hueShiftDeg: oceanHue, delaySec: 0.50 });
        cfxr.push({ prefabId: 'smoke_poof', x: a.ex, y: a.enemyFeetY, scale: 0.46 * eFit, delaySec: 0.51 });
      }
      break;
    }

    case 'pepe_escudo':
    case 'pepe_s2': {
      // Égida Familiar — Clean Golden Aristocratic Bastion Burst (zero flat body rings!)
      cfxr.push({
        prefabId: 'hit_light_a',
        x: a.hx,
        y: a.hy,
        scale: 0.38 * hFit,
        delaySec: 0.04,
      });
      cfxr.push({
        prefabId: 'shiny_treasure',
        x: a.hx,
        y: a.hy,
        scale: 0.42 * hFit,
        delaySec: 0.06,
      });
      cfxr.push({
        prefabId: 'sparks_hit_omni',
        x: a.hx,
        y: a.hy,
        scale: 0.34 * hFit,
        hueShiftDeg: 26,
        delaySec: 0.06,
      });
      cfxr.push({
        prefabId: 'sky_rays',
        x: a.heroFeetX,
        y: a.heroFeetY,
        scale: 0.36 * hFit,
        delaySec: 0.08,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'resurrection_light',
          x: a.heroFeetX,
          y: a.heroFeetY,
          scale: 0.38 * hFit,
          delaySec: 0.12,
        });
        cfxr.push({
          prefabId: 'shiny_star_field',
          x: a.hx,
          y: a.hy - 0.03,
          scale: 0.40 * hFit,
          delaySec: 0.14,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'magic_exp_red_yellow',
          x: a.hx,
          y: a.hy,
          scale: 0.44 * hFit,
          delaySec: 0.16,
        });
        cfxr.push({
          prefabId: 'hit_light_fireworks',
          x: a.hx,
          y: a.hy - 0.02,
          scale: 0.42 * hFit,
          delaySec: 0.18,
        });
      }
      break;
    }

    // =========================================================================
    // 5. KAIRON — PISTOLERO ERRANTE DE KALIRIA (7DS Style · Bullet Sprites + CFXR 1-4)
    // =========================================================================

    case 'kairon_tiro_doble':
    case 'kairon_s1': {
      // Rapid precision revolver shots using real kairon_vfx_bullet.webp + kairon_vfx_muzzle.webp + 1 comic BANG! per bullet
      const shots = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.15;

      for (let i = 0; i < shots; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.018;
        const hitSec = launchSec + flightSec;

        // One comic BANG! per shot popping at scattered points along the shot / above the barrel & enemy
        const bangSpots: Array<[number, number, number]> = [
          [a.handX + 0.08, a.handY - 0.13, -14],
          [a.ex - 0.08, a.ey - 0.21, 13],
          [a.handX + 0.14, a.handY - 0.04, -8],
          [a.ex + 0.07, a.ey - 0.16, 16],
        ];
        const [bx, by, brot] = bangSpots[i % bangSpots.length];
        addOnoAt('/assets/combat/kairon_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 25, 66 + (i % 2) * 8, brot, 480);

        // Muzzle flash sprite at revolver barrel
        sprites.push({
          kind: 'muzzle',
          src: '/assets/combat/kairon_vfx_muzzle.webp',
          fromX: a.handX + 0.012,
          fromY: a.handY + spreadY,
          widthPx: Math.round(78 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: 115,
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 195, 75, 0.85)',
          blend: 'screen',
        });

        // Flying bullet sprite
        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/kairon_vfx_bullet.webp',
          fromX: a.handX + 0.015,
          fromY: a.handY + spreadY,
          toX: a.ex + ((i % 3) - 1) * 0.018,
          toY: a.ey + spreadY * 1.4,
          widthPx: Math.round(62 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 185, 60, 0.9)',
        });

        // CFXR muzzle smoke & fiery bullet tracer
        cfxr.push({
          prefabId: 'smoke_poof',
          x: a.handX + 0.015,
          y: a.handY + spreadY,
          scale: 0.16 * hFit,
          delaySec: launchSec,
        });
        cfxr.push({
          prefabId: 'laser_orange_trail',
          x: a.handX + 0.015,
          y: a.handY + spreadY,
          scale: 0.22 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: {
            x: a.ex,
            y: a.ey + spreadY * 1.4,
            durationSec: flightSec * 0.9,
          },
        });

        // CFXR bullet impact on enemy
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex + ((i % 3) - 1) * 0.018,
          y: a.ey + spreadY * 1.4,
          scale: 0.34 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 12,
          delaySec: hitSec,
        });
        cfxr.push({
          prefabId: 'hit_fire_a',
          x: a.ex + ((i % 3) - 1) * 0.018,
          y: a.ey + spreadY * 1.4,
          scale: 0.34 * eFit,
          hueShiftDeg: 14,
          delaySec: hitSec,
        });
      }

      const finalHit = 0.03 + (shots - 1) * stepSec + flightSec;
      cfxr.push({
        prefabId: 'sparks_exp_straight_double',
        x: a.ex,
        y: a.ey,
        scale: 0.40 * eFit,
        delaySec: finalHit,
      });
      if (tier >= 2) {
        cfxr.push({
          prefabId: 'explosion_quick',
          x: a.ex,
          y: a.ey,
          scale: 0.42 * eFit,
          hueShiftDeg: 18,
          delaySec: finalHit + 0.01,
        });
        cfxr.push({
          prefabId: 'sparks_explosion_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.44 * eFit,
          delaySec: finalHit + 0.02,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'wave_explosion_red',
          x: a.ex,
          y: a.ey,
          scale: 0.50 * eFit,
          hueShiftDeg: 22,
          delaySec: finalHit + 0.02,
        });
      }
      break;
    }

    case 'kairon_disparo_dual':
    case 'kairon_s2': {
      // Twin-pistol high-tempo barrage firing alternating upper & lower barrels + 1 comic BANG! per bullet
      const shots = tier === 3 ? 8 : tier === 2 ? 6 : 4;
      const stepSec = 0.055;
      const flightSec = 0.14;

      for (let i = 0; i < shots; i++) {
        const launchSec = 0.02 + i * stepSec;
        const barrelOffsetY = i % 2 === 0 ? -0.026 : 0.024;
        const targetJitterX = ((i % 3) - 1) * 0.022;
        const targetJitterY = barrelOffsetY * 1.35 + ((i % 4) - 1.5) * 0.01;
        const hitSec = launchSec + flightSec;

        // One comic BANG! per bullet popping across varied spots (barrel, mid-air, around target)
        const dualBangSpots: Array<[number, number, number]> = [
          [a.handX + 0.06, a.handY - 0.15, -16],
          [a.handX + 0.13, a.handY + 0.03, 14],
          [a.ex - 0.11, a.ey - 0.22, -11],
          [a.ex + 0.09, a.ey - 0.16, 15],
          [a.handX + 0.10, a.handY - 0.08, -7],
          [a.ex - 0.04, a.ey - 0.27, 10],
          [a.ex + 0.11, a.ey - 0.07, -14],
          [a.ex - 0.09, a.ey - 0.11, 12],
        ];
        const [bx, by, brot] = dualBangSpots[i % dualBangSpots.length];
        addOnoAt('/assets/combat/kairon_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 20, 58 + (i % 3) * 7, brot, 450);

        sprites.push({
          kind: 'muzzle',
          src: '/assets/combat/kairon_vfx_muzzle.webp',
          fromX: a.handX + 0.014,
          fromY: a.handY + barrelOffsetY,
          widthPx: Math.round(86 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: 110,
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 165, 50, 0.9)',
          blend: 'screen',
        });

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/kairon_vfx_bullet.webp',
          fromX: a.handX + 0.018,
          fromY: a.handY + barrelOffsetY,
          toX: a.ex + targetJitterX,
          toY: a.ey + targetJitterY,
          widthPx: Math.round(66 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 150, 40, 0.95)',
        });

        if (i % 2 === 0) {
          cfxr.push({
            prefabId: 'smoke_poof',
            x: a.handX + 0.016,
            y: a.handY + barrelOffsetY,
            scale: 0.18 * hFit,
            delaySec: launchSec,
          });
        }
        cfxr.push({
          prefabId: 'laser_orange_trail',
          x: a.handX + 0.018,
          y: a.handY + barrelOffsetY,
          scale: 0.24 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: {
            x: a.ex + targetJitterX,
            y: a.ey + targetJitterY,
            durationSec: flightSec * 0.9,
          },
        });

        cfxr.push({
          prefabId: 'hit_fire_a',
          x: a.ex + targetJitterX,
          y: a.ey + targetJitterY,
          scale: 0.36 * eFit,
          delaySec: hitSec,
        });
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex + targetJitterX,
          y: a.ey + targetJitterY,
          scale: 0.34 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 10,
          delaySec: hitSec,
        });
      }

      const finalHit = 0.02 + (shots - 1) * stepSec + flightSec;
      cfxr.push({
        prefabId: 'hit_fire_c',
        x: a.ex,
        y: a.ey,
        scale: 0.46 * eFit,
        delaySec: finalHit,
      });
      cfxr.push({
        prefabId: 'sparks_exp_double',
        x: a.ex,
        y: a.ey,
        scale: 0.46 * eFit,
        delaySec: finalHit + 0.01,
      });

      if (tier >= 2) {
        cfxr.push({
          prefabId: 'fire_explosion_a',
          x: a.ex,
          y: a.ey,
          scale: 0.50 * eFit,
          delaySec: finalHit + 0.01,
        });
        cfxr.push({
          prefabId: 'hit_fire_d_ground',
          x: a.enemyFeetX,
          y: a.enemyFeetY,
          scale: 0.48 * eFit,
          delaySec: finalHit + 0.02,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'wave_explosion_red',
          x: a.ex,
          y: a.ey,
          scale: 0.56 * eFit,
          delaySec: finalHit + 0.02,
        });
        cfxr.push({
          prefabId: 'sparks_explosion_hdr',
          x: a.ex,
          y: a.ey,
          scale: 0.54 * eFit,
          delaySec: finalHit + 0.03,
        });
      }
      break;
    }

    case 'kairon_espadazo_largo':
    case 'kairon_ult': {
      // AAA Rebuilt Astral Steel Longsword — sequential non-overlapping X-combo using Tier 1 trail
      const steelAmberHue = -152;
      addOno('/assets/combat/arlem_vfx_slash.webp', 100, 90, -14);
      addMeleeTrail('/assets/combat/kairon_vfx_tajo_acero', {
        delayMs: 20,
        durationMs: 190,
        widthPx: 260,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, hueShiftDeg: steelAmberHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.34 * eFit, hueShiftDeg: 18, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/kairon_vfx_tajo_acero', {
          delayMs: 210,
          durationMs: 190,
          widthPx: 270,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'sparks_exp_straight_double', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.29 });
      }
      if (tier === 3) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 475, 98, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/kairon_vfx_tajo_acero', {
          delayMs: 400,
          durationMs: 215,
          widthPx: 288,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: 28, delaySec: 0.47 });
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: 24, delaySec: 0.48 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.48 });
      }
      break;
    }

    // =========================================================================
    // 6. MONGRAAL — ARTILLERO DE PÓLVORA PESADA (Bullet Sprites + Heavy CFXR)
    // =========================================================================

    case 'mongraal_tiro_normal': {
      const shots = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.12;
      const flightSec = 0.16;
      for (let i = 0; i < shots; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (shots - 1) / 2) * 0.022;
        const hitSec = launchSec + flightSec;

        const bangSpots: Array<[number, number, number]> = [
          [a.handX + 0.08, a.handY - 0.14, -14],
          [a.ex - 0.08, a.ey - 0.20, 12],
          [a.ex + 0.08, a.ey - 0.15, -9],
        ];
        const [bx, by, brot] = bangSpots[i % bangSpots.length];
        addOnoAt('/assets/combat/mongraal_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 25, 70 + i * 6, brot, 500);

        sprites.push({
          kind: 'muzzle',
          src: '/assets/combat/mongraal_vfx_muzzle.webp',
          fromX: a.handX + 0.015,
          fromY: a.handY + spreadY,
          widthPx: Math.round(92 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: 120,
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 170, 45, 0.9)',
          blend: 'screen',
        });
        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/mongraal_vfx_bullet.webp',
          fromX: a.handX + 0.018,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(74 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 145, 35, 0.92)',
        });

        cfxr.push({ prefabId: 'smoke_poof', x: a.handX + 0.018, y: a.handY + spreadY, scale: 0.22 * hFit, delaySec: launchSec });
        cfxr.push({
          prefabId: 'laser_orange_trail',
          x: a.handX + 0.018,
          y: a.handY + spreadY,
          scale: 0.28 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec * 0.9 },
        });
        cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex,
          y: a.ey + spreadY,
          scale: 0.38 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: hitSec,
        });
      }
      const finalHit = 0.03 + (shots - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: finalHit + 0.02 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    case 'mongraal_cargar_y_disparar': {
      // Heavy charged artillery blast — anticipation spark -> massive shell + seismic boom
      const launchSec = 0.16;
      const flightSec = 0.18;
      const hitSec = launchSec + flightSec;
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.handX, y: a.handY, scale: 0.28 * hFit, hueShiftDeg: 14, delaySec: 0.02 });

      addOnoAt('/assets/combat/mongraal_vfx_bang.webp', a.handX + 0.09, a.handY - 0.15, Math.round(launchSec * 1000) + 15, 86, -12, 540);
      addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 94, 8, -0.22, 0.04, 600);

      sprites.push({
        kind: 'muzzle',
        src: '/assets/combat/mongraal_vfx_muzzle.webp',
        fromX: a.handX + 0.015,
        fromY: a.handY,
        widthPx: Math.round(120 * hFit),
        delayMs: Math.round(launchSec * 1000),
        durationMs: 145,
        rotateDeg: a.aimAngleCssDeg,
        glowColor: 'rgba(255, 130, 30, 0.95)',
        blend: 'screen',
      });
      sprites.push({
        kind: 'projectile',
        src: '/assets/combat/mongraal_vfx_bullet.webp',
        fromX: a.handX + 0.02,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(98 * hFit),
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(flightSec * 1000),
        rotateDeg: a.aimAngleCssDeg,
        glowColor: 'rgba(255, 110, 20, 0.95)',
      });

      cfxr.push({ prefabId: 'smoke_poof', x: a.handX + 0.02, y: a.handY, scale: 0.30 * hFit, delaySec: launchSec });
      cfxr.push({
        prefabId: 'fireball_b_trail_nosmoke',
        x: a.handX + 0.02,
        y: a.handY,
        scale: 0.36 * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec,
        travelTo: { x: a.ex, y: a.ey, durationSec: flightSec },
      });
      cfxr.push({ prefabId: 'fire_explosion_b', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: hitSec });
      cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.58 * eFit, delaySec: hitSec + 0.02 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: hitSec + 0.01 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: hitSec + 0.03 });
        cfxr.push({ prefabId: 'explosion_projections', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: hitSec + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey - 0.03, scale: 0.62 * eFit, delaySec: hitSec + 0.14 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.60 * eFit, delaySec: hitSec + 0.14 });
      }
      break;
    }

    // =========================================================================
    // 7. RAXXAR — PALADÍN DRACÓNICO DEL RAYO CARMESÍ (7DS Crimson-Lightning CFXR)
    // =========================================================================

    case 'raxxar_espada': {
      // AAA Rebuilt Crimson-Lightning Blade — sequential non-overlapping X-combo using Tier 1 trail
      const crimsonIceHue = 165;
      addOno('/assets/combat/raxxar_vfx_zap.webp', 100, 88, -14);
      addMeleeTrail('/assets/combat/raxxar_vfx_tajo', {
        delayMs: 20,
        durationMs: 190,
        widthPx: 260,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_fire_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, hueShiftDeg: -14, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_electric_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: crimsonIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.34 * eFit, hueShiftDeg: -12, delaySec: 0.09 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/raxxar_vfx_tzzzk.webp', 285, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/raxxar_vfx_tajo', {
          delayMs: 210,
          durationMs: 190,
          widthPx: 270,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_fire_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: -14, delaySec: 0.28 });
        cfxr.push({ prefabId: 'hit_electric_b', x: a.ex, y: a.ey, scale: 0.46 * eFit, hueShiftDeg: crimsonIceHue, delaySec: 0.28 });
      }
      if (tier === 3) {
        addOno('/assets/combat/raxxar_vfx_zzzt.webp', 475, 96, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/raxxar_vfx_tajo', {
          delayMs: 400,
          durationMs: 215,
          widthPx: 288,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.47 });
        cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.enemyFeetY, scale: 0.52 * eFit, hueShiftDeg: crimsonIceHue, delaySec: 0.48 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.48 });
      }
      break;
    }

    case 'raxxar_escudo': {
      // Clean crimson-gold draconic shield bastion burst (zero flat rings!)
      cfxr.push({ prefabId: 'hit_light_a', x: a.hx, y: a.hy, scale: 0.40 * hFit, delaySec: 0.04 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.36 * hFit, hueShiftDeg: -10, delaySec: 0.05 });
      cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.08 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'shiny_treasure', x: a.hx, y: a.hy, scale: 0.42 * hFit, delaySec: 0.10 });
        cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.40 * hFit, delaySec: 0.12 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.14 });
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy - 0.02, scale: 0.44 * hFit, delaySec: 0.16 });
      }
      break;
    }

    case 'raxxar_lanza': {
      // Thrown crimson-lightning spear using real raxxar_vfx_lanza.webp + sky lightning finisher
      const count = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.11;
      const flightSec = 0.18;
      const crimsonHue = 165;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.025;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno(i % 2 === 0 ? '/assets/combat/raxxar_vfx_zap.webp' : '/assets/combat/raxxar_vfx_tzzzk.webp', Math.round(hitSec * 1000), 74, orot, oy, ox, 520);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/raxxar_vfx_lanza.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(115 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 65, 65, 0.92)',
        });
        cfxr.push({
          prefabId: 'laser_orange_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.28 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: -18,
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec * 0.9 },
        });
        cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.ey + spreadY, scale: 0.44 * eFit, hueShiftDeg: crimsonHue, delaySec: hitSec });
        cfxr.push({ prefabId: 'sparks_hit_dir', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, eulerDeg: [0, 90, a.aimAngleUnityDeg], hueShiftDeg: -16, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'lightning_strike', x: a.ex, y: a.skyStrikeY, scale: 0.54 * eFit, hueShiftDeg: crimsonHue, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'electric_explosion', x: a.ex, y: a.ey, scale: 0.56 * eFit, hueShiftDeg: crimsonHue, delaySec: finalHit + 0.03 });
      }
      break;
    }

    // =========================================================================
    // 8. RAGNAVALDR — LANZAS GEMELAS Y ESCARCHA NÓRDICA (7DS Nordic Spear + Ice)
    // =========================================================================

    case 'ragnavaldr_doble_lanza':
    case 'rag_s1': {
      // Twin-spear piercing thrusts using real ragnavaldr_vfx_lanza.webp
      const hits = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.14;
      for (let i = 0; i < hits; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/arlem_vfx_slash.webp', Math.round(hitSec * 1000), 68, orot, oy, ox, 480);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/ragnavaldr_vfx_lanza.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(110 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(130, 225, 255, 0.85)',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
        cfxr.push({ prefabId: 'sparks_hit_dir', x: a.ex, y: a.ey + spreadY, scale: 0.32 * eFit, eulerDeg: [0, 90, a.aimAngleUnityDeg], hueShiftDeg: 175, delaySec: hitSec });
        cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey + spreadY, scale: 0.22 * eFit, eulerDeg: [0, 90, -14], delaySec: hitSec + 0.01 });
      }
      const finalHit = 0.03 + (hits - 1) * stepSec + flightSec;
      if (tier >= 2) {
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: finalHit + 0.01 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: finalHit + 0.02 });
        cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'ragnavaldr_furia':
    case 'rag_s2': {
      // Primal Nordic Druidic Fury burst (clean vertical eruption, zero flat rings!)
      cfxr.push({ prefabId: 'hit_leaves_a', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.42 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.36 * hFit, hueShiftDeg: 85, delaySec: 0.05 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.42 * hFit, hueShiftDeg: 80, delaySec: 0.09 });
        cfxr.push({ prefabId: 'hit_leaves_b', x: a.hx, y: a.hy - 0.03, scale: 0.48 * hFit, delaySec: 0.10 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.hx, y: a.heroFeetY, scale: 0.48 * hFit, hueShiftDeg: -55, delaySec: 0.14 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.14 });
      }
      break;
    }

    case 'ragnavaldr_cuchillo_hielo':
    case 'rag_ult': {
      // Glacial Ice-Knife volley using real ragnavaldr_vfx_cuchillo_hielo.webp + shatter detonation
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.18;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.025;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno(i % 2 === 0 ? '/assets/combat/perseo_ono_frost.webp' : '/assets/combat/perseo_ono_crack.webp', Math.round(hitSec * 1000), 68, orot, oy, ox, 500);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/ragnavaldr_vfx_cuchillo_hielo.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(86 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(95, 220, 255, 0.92)',
        });
        cfxr.push({
          prefabId: 'iceball_b_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.24 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec },
        });
        cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: finalHit });
      cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, delaySec: finalHit + 0.02 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: finalHit + 0.04 });
      }
      break;
    }

    // =========================================================================
    // 9. SMURPH DRACO — HECHICERO DRACÓNICO (Aerial Slam, Fireballs & Lightning Breath)
    // =========================================================================

    case 'smurph_aterrizaje_heroico': {
      // Heroic Dragon Dive-Slam — seismic shockwave centered on enemy ground shadow
      addOno('/assets/combat/magordito_vfx_bonk.webp', 140, 92, -8);
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: 0.11 });
      cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.58 * eFit, hueShiftDeg: 18, delaySec: 0.12 });
      cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: 0.12 });
      cfxr.push({ prefabId: 'smoke_poof', x: a.ex, y: a.enemyFeetY, scale: 0.50 * eFit, delaySec: 0.13 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.12 });
      if (tier >= 2) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 240, 88, 10, -0.25, 0.08, 540);
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.21 });
        cfxr.push({ prefabId: 'explosion_projections', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.22 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'fire_explosion_b', x: a.ex, y: a.ey - 0.02, scale: 0.62 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: 0.29 });
      }
      break;
    }

    case 'smurph_bolas_fuego': {
      // Draconic Fireball Volley (parabolic arcs + 1 BOOM! per fireball!)
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.24;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.04 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 70 + i * 5, orot, oy, ox, 520);

        cfxr.push({
          prefabId: 'fireball_b_trail_nosmoke',
          x: a.handX,
          y: a.handY + spreadY,
          scale: (0.30 + (tier - 1) * 0.04) * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          prewarmSec: 0.12,
          travelTo: { x: a.ex + ((i % 3) - 1) * 0.025, y: a.ey + spreadY * 0.6, durationSec: flightSec, arcY: 0.14 + (i % 2) * 0.06 },
        });
        cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey + spreadY * 0.6, scale: 0.44 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.04 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.52 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.60 * eFit, delaySec: finalHit + 0.02 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    case 'smurph_aliento_rayo': {
      // Draconic Lightning Breath — rapid crackling lightning bolts from snout to enemy + multi ZAP!
      const pulses = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.15;
      for (let i = 0; i < pulses; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.022;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 70 + i * 5, orot, oy, ox, 500);

        cfxr.push({
          prefabId: 'laser_blue_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.34 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec },
        });
        cfxr.push({ prefabId: 'hit_electric_a', x: a.ex, y: a.ey + spreadY, scale: 0.44 * eFit, delaySec: hitSec });
        cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (pulses - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'electric_explosion', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'lightning_strike', x: a.ex, y: a.skyStrikeY, scale: 0.62 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    // =========================================================================
    // 10. EDACORN — PÍCARO DE SOMBRA Y VENENO (7DS Venom-Blade & Smoke Vanish)
    // =========================================================================

    case 'ataque_furtivo':
    case 'eda_s1': {
      // AAA Rebuilt Venom-Shadow Backstab — sequential non-overlapping X-combo using Tier 1 trail
      const emeraldIceHue = -52;
      addOno('/assets/combat/edacorn_vfx_slash.webp', 95, 88, -14);
      addMeleeTrail('/assets/combat/edacorn_vfx_corte_veneno', {
        delayMs: 20,
        durationMs: 185,
        widthPx: 256,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_poison_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.26 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });
      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slosh.webp', 275, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/edacorn_vfx_corte_veneno', {
          delayMs: 200,
          durationMs: 185,
          widthPx: 266,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_poison_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.27 });
        cfxr.push({ prefabId: 'poison_cloud', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.28 });
      }
      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 455, 96, -8, -0.27, -0.02, 560);
        addMeleeTrail('/assets/combat/edacorn_vfx_corte_veneno', {
          delayMs: 380,
          durationMs: 185,
          widthPx: 278,
          rotateDeg: -10,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        addMeleeTrail('/assets/combat/edacorn_vfx_corte_veneno', {
          delayMs: 560,
          durationMs: 205,
          widthPx: 292,
          rotateDeg: 18,
          dx: 0.01,
          dy: -0.01,
          flipX: true,
          flipY: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.58 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.59 });
      }
      break;
    }

    case 'contraataque':
    case 'eda_s2': {
      // Sharp Steel Counter-Stance flash (zero flat rings!)
      cfxr.push({ prefabId: 'sparks_exp_straight_double', x: a.hx, y: a.hy, scale: 0.38 * hFit, delaySec: 0.04 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.38 * hFit, delaySec: 0.05 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'sword_hit_poison_cross', x: a.hx + 0.04, y: a.hy, scale: 0.40 * hFit, delaySec: 0.08 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.11 });
      }
      break;
    }

    case 'sigilo':
    case 'eda_ult': {
      // Crisp Ninja Smoke-Bomb Vanish (zero flat rings!)
      cfxr.push({ prefabId: 'smoke_poof', x: a.hx, y: a.hy, scale: 0.48 * hFit, delaySec: 0.02 });
      cfxr.push({ prefabId: 'magic_poof', x: a.hx, y: a.heroFeetY, scale: 0.44 * hFit, delaySec: 0.04 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.30 * hFit, hueShiftDeg: 105, delaySec: 0.04 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_leaves_a', x: a.hx, y: a.hy - 0.02, scale: 0.42 * hFit, delaySec: 0.07 });
      }
      break;
    }

    // =========================================================================
    // 11. STARIAX — ASESINA TIEFLING DE ÁCIDO Y DAGAS (7DS Venom-Dagger & Acid)
    // =========================================================================

    case 'stariax_dagas_dobles': {
      // Sequential non-overlapping X-pattern twin dagger flurry (1 SLASH per strike!)
      const strikes = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepMs = 175;
      const xAngles: Array<[number, boolean, boolean, number, number]> = [
        [-28, false, false, -0.02, -0.02],
        [28, true, false, 0.02, 0.01],
        [-10, false, true, -0.01, 0.02],
        [20, true, true, 0.02, -0.01],
      ];
      for (let i = 0; i < strikes; i++) {
        const startMs = 20 + i * stepMs;
        const hitSec = (startMs + 75) / 1000;
        const [rot, fx, fy, dx, dy] = xAngles[i % xAngles.length];
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/edacorn_vfx_slash.webp', Math.round(hitSec * 1000), 68 + (i % 2) * 8, orot, oy, ox, 460);

        addMeleeTrail('/assets/combat/stariax_vfx_slash', {
          delayMs: startMs,
          durationMs: 175,
          widthPx: 242 + i * 10,
          rotateDeg: rot,
          dx,
          dy,
          flipX: fx,
          flipY: fy,
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        cfxr.push({ prefabId: i % 2 === 0 ? 'sword_hit_light_slash' : 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: hitSec });
        cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.22 * eFit, eulerDeg: [0, 90, i % 2 === 0 ? -18 : 20], delaySec: hitSec + 0.01 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: (20 + (strikes - 1) * stepMs + 85) / 1000 });
      }
      break;
    }

    case 'stariax_pirueta': {
      // Sequential non-overlapping X-spin whirlwind using Tier 1 pirueta trail
      addOno('/assets/combat/edacorn_vfx_slash.webp', 100, 88, -12);
      addMeleeTrail('/assets/combat/stariax_vfx_pirueta', {
        delayMs: 20,
        durationMs: 195,
        widthPx: 266,
        rotateDeg: -24,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 290, 86, 14, -0.16, 0.09, 500);
        addMeleeTrail('/assets/combat/stariax_vfx_pirueta', {
          delayMs: 215,
          durationMs: 195,
          widthPx: 278,
          rotateDeg: 24,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.29 });
      }
      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 485, 96, -5, -0.27, -0.02, 560);
        addMeleeTrail('/assets/combat/stariax_vfx_pirueta', {
          delayMs: 410,
          durationMs: 215,
          widthPx: 294,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.48 });
      }
      break;
    }

    case 'stariax_escupitajo':
    case 'lluvia_caustica': {
      // Normal Saliva Spit (NOT corrosive acid!) — real stariax_vfx_saliva.webp + clean water splash & bubbles
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.09;
      const flightSec = 0.20;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/edacorn_vfx_slosh.webp', Math.round(hitSec * 1000), 68, orot, oy, ox, 500);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/stariax_vfx_saliva.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(68 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          arcPx: -26,
          glowColor: 'rgba(215, 240, 255, 0.85)',
        });
        cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey + spreadY, scale: 0.44 * eFit, delaySec: hitSec });
        cfxr.push({ prefabId: 'bubbles_hit', x: a.ex, y: a.ey + spreadY, scale: 0.40 * eFit, delaySec: hitSec + 0.01 });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: finalHit });
      cfxr.push({ prefabId: 'smoke_poof', x: a.ex, y: a.ey, scale: 0.36 * eFit, delaySec: finalHit + 0.02 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'bubbles_whirl', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    // =========================================================================
    // 12. LYMEIR — GUARDIÁN DEL FAROL Y GRIMORIO TRICOLOR (Lantern Bolts + Tri-Elemental)
    // =========================================================================

    case 'lymeir_saeta_farol': {
      // Glowing Lantern Bolt volley using real lymeir_vfx_saeta.webp + golden-cyan sparks
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.19;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 480);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/lymeir_vfx_saeta.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(88 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 215, 110, 0.92)',
        });
        cfxr.push({
          prefabId: 'lightball_a_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.24 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec },
        });
        cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey + spreadY, scale: 0.40 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    case 'lymeir_grimorio_tricolor': {
      // Tri-elemental Grimoire Barrage: Fire + Ice + Lightning orbs in rapid succession!
      const elems: Array<{ trail: string; hit: string; ono: string }> = [
        { trail: 'fireball_b_trail_nosmoke', hit: 'hit_fire_a', ono: '/assets/combat/prometeo_vfx_boom.webp' },
        { trail: 'iceball_b_trail', hit: 'hit_ice_a', ono: '/assets/combat/perseo_ono_frost.webp' },
        { trail: 'lightball_b_trail', hit: 'hit_electric_a', ono: '/assets/combat/giovani_vfx_zap.webp' },
      ];
      const count = tier === 3 ? 6 : tier === 2 ? 4 : 3;
      const stepSec = 0.085;
      const flightSec = 0.22;
      for (let i = 0; i < count; i++) {
        const el = elems[i % 3];
        const launchSec = 0.03 + i * stepSec;
        const spreadY = ((i % 3) - 1) * 0.03;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno(el.ono, Math.round(hitSec * 1000), 66, orot, oy, ox, 480);

        cfxr.push({
          prefabId: el.trail,
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.28 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec, arcY: (i % 2 === 0 ? 1 : -1) * 0.09 },
        });
        cfxr.push({ prefabId: el.hit, x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'fire_explosion_rainbow', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'lymeir_luz_vigilante': {
      // Clean Vigilant Lantern Light Support Burst (zero flat rings!)
      cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.42 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.42 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy - 0.02, scale: 0.42 * hFit, delaySec: 0.07 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.11 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'shiny_treasure', x: a.hx, y: a.hy, scale: 0.48 * hFit, delaySec: 0.14 });
      }
      break;
    }

    // =========================================================================
    // 13. MIDAS — SOBERANO ÁUREO (7DS Sovereign Gold & Aureate Greatsword)
    // =========================================================================

    case 'midas_toque_dorado': {
      // Midas Touch — sovereign golden detonation
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 130, 90, -8);
      cfxr.push({ prefabId: 'shiny_treasure', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.06 });
      cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.10 });
      if (tier >= 2) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 220, 86, 11, -0.15, 0.09, 520);
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.18 });
        cfxr.push({ prefabId: 'sky_rays', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, delaySec: 0.19 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.60 * eFit, hueShiftDeg: 32, delaySec: 0.25 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: 0.26 });
      }
      break;
    }

    case 'midas_polvo_dorado': {
      // Golden Dust Shower — dazzling multi-burst aureate sparkles
      const bursts = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      for (let i = 0; i < bursts; i++) {
        const t = 0.05 + i * 0.09;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', Math.round(t * 1000) + 60, 68, orot, oy, ox, 480);
        cfxr.push({ prefabId: 'shiny_star_field', x: a.ex + ((i % 3) - 1) * 0.04, y: a.ey - 0.03, scale: 0.48 * eFit, delaySec: t });
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex + ((i % 3) - 1) * 0.04, y: a.ey, scale: 0.44 * eFit, delaySec: t + 0.03 });
      }
      cfxr.push({ prefabId: 'shiny_treasure', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: 0.18 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: 0.30 });
      }
      break;
    }

    case 'midas_espada_aurea': {
      // Sequential non-overlapping X-combo using Tier 1 Aureate Greatsword trail
      const goldIceHue = -148;
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 92, -14);
      addMeleeTrail('/assets/combat/midas_vfx_espada_aurea', {
        delayMs: 20,
        durationMs: 195,
        widthPx: 262,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'shiny_treasure', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/midas_vfx_espada_aurea', {
          delayMs: 215,
          durationMs: 195,
          widthPx: 274,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.29 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.30 });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 485, 98, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/midas_vfx_espada_aurea', {
          delayMs: 410,
          durationMs: 215,
          widthPx: 292,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.58 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.48 });
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.49 });
      }
      break;
    }

    // =========================================================================
    // 14. CHISPO DEEZ — PALADÍN DE LA FORJA SAGRADA (Holy Hammer & Sky Smite)
    // =========================================================================

    case 'chispo_martillo': {
      // Heavy Holy-Forge Hammer Slam
      addOno('/assets/combat/magordito_vfx_bonk.webp', 135, 92, -9);
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: 22, delaySec: 0.10 });
      cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.54 * eFit, hueShiftDeg: 28, delaySec: 0.11 });
      cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: 24, delaySec: 0.12 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.11 });
      if (tier >= 2) {
        addOno('/assets/combat/magordito_vfx_bonk.webp', 235, 88, 12, -0.15, 0.09, 520);
        cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.21 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.22 });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 330, 98, -6, -0.27, -0.02, 600);
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: 0.30 });
        cfxr.push({ prefabId: 'sky_rays', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: 0.31 });
      }
      break;
    }

    case 'chispo_luz_divina': {
      // Clean Divine Light Healing / Buff Burst (zero flat rings!)
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.44 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.44 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy - 0.02, scale: 0.42 * hFit, delaySec: 0.07 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.11 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'shiny_treasure', x: a.hx, y: a.hy, scale: 0.48 * hFit, delaySec: 0.14 });
      }
      break;
    }

    case 'chispo_castigo_divino': {
      // Divine Smite Pillar descending from the sky onto enemy ground shadow!
      const strikes = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      for (let i = 0; i < strikes; i++) {
        const t = 0.04 + i * 0.10;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(t * 1000) + 90, 78 + i * 6, orot, oy, ox, 540);
        cfxr.push({ prefabId: 'lightning_strike', x: a.ex + ((i % 3) - 1) * 0.03, y: a.skyStrikeY, scale: 0.56 * eFit, hueShiftDeg: -145, delaySec: t });
        cfxr.push({ prefabId: 'sky_rays', x: a.enemyFeetX, y: a.skyStrikeY, scale: 0.52 * eFit, delaySec: t + 0.02 });
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: t + 0.06 });
      }
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.54 * eFit, hueShiftDeg: 24, delaySec: 0.22 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex, y: a.ey, scale: 0.58 * eFit, delaySec: 0.30 });
      }
      break;
    }

    // =========================================================================
    // 15. GIOVANI — HECHICERO EMBAUCADOR DEL CUERVO (Feathers, Cards & Dark Tome)
    // =========================================================================

    case 'giovani_plumas': {
      // Razor Raven Feather Volley using real giovani_vfx_pluma.webp
      const count = tier === 3 ? 5 : tier === 2 ? 4 : 3;
      const stepSec = 0.075;
      const flightSec = 0.18;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/edacorn_vfx_slash.webp', Math.round(hitSec * 1000), 62, orot, oy, ox, 460);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/giovani_vfx_pluma.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(70 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(175, 95, 255, 0.9)',
        });
        cfxr.push({ prefabId: 'sword_hit_ghost_slash', x: a.ex, y: a.ey + spreadY, scale: 0.38 * eFit, hueShiftDeg: 95, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'giovani_treta': {
      // Spinning Arcane Trick Cards using real giovani_vfx_naipe.webp
      const count = tier === 3 ? 5 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.20;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 480);

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/giovani_vfx_naipe.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(64 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          spinDeg: 720,
          arcPx: (i % 2 === 0 ? -1 : 1) * 34,
          glowColor: 'rgba(195, 110, 255, 0.92)',
        });
        cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.ex, y: a.ey + spreadY, scale: 0.40 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'firework_glows_cyan_purple', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'giovani_tomo': {
      // Dark-Flame Grimoire Eruption
      const launchSec = 0.08;
      const travelSec = 0.24;
      const hitSec = launchSec + travelSec;
      addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 92, -8);
      cfxr.push({
        prefabId: 'fireball_b_trail_nosmoke',
        x: a.handX,
        y: a.handY,
        scale: 0.36 * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        hueShiftDeg: 255,
        delaySec: launchSec,
        travelTo: { x: a.ex, y: a.ey, durationSec: travelSec, arcY: 0.14 },
      });
      cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: hitSec });
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: hitSec });
      cfxr.push({ prefabId: 'skull_fire_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: 75, delaySec: hitSec + 0.02 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'firework_glows_cyan_purple', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: hitSec + 0.04 });
      }
      if (tier === 3) {
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round((hitSec + 0.14) * 1000), 86, 12, -0.26, 0.08, 540);
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.64 * eFit, delaySec: hitSec + 0.14 });
      }
      break;
    }

    // =========================================================================
    // 16. ROXANNE — BARDA DE LA LIRA Y EL RAPIER (Petals, Stars & Rapier Lunges)
    // =========================================================================

    case 'roxanne_inspiracion': {
      // Clean Bardic Inspiration burst (zero flat rings!)
      cfxr.push({ prefabId: 'hit_petals', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy - 0.02, scale: 0.44 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'hit_light_c_pink', x: a.hx, y: a.hy, scale: 0.40 * hFit, delaySec: 0.06 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.10 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.hx, y: a.hy - 0.03, scale: 0.48 * hFit, delaySec: 0.14 });
      }
      break;
    }

    case 'roxanne_velada': {
      // Enchanting Rose-Petal Sonata on enemy
      addOno('/assets/combat/roxanne_vfx_tshk.webp', 140, 84, -10);
      cfxr.push({ prefabId: 'hit_petals', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.06 });
      cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_light_c_pink', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.10 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.enemyFeetY, scale: 0.52 * eFit, hueShiftDeg: 35, delaySec: 0.16 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.22 });
      }
      break;
    }

    case 'roxanne_estocada': {
      // Sequential non-overlapping X-pattern rapier lunges (1 TSHK! per thrust!)
      const thrusts = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepMs = 175;
      const xAngles: Array<[number, boolean, boolean, number, number]> = [
        [-24, false, false, -0.02, -0.02],
        [24, true, false, 0.02, 0.01],
        [-8, false, true, -0.01, 0.02],
        [16, true, true, 0.02, -0.01],
      ];
      for (let i = 0; i < thrusts; i++) {
        const startMs = 20 + i * stepMs;
        const hitSec = (startMs + 75) / 1000;
        const [rot, fx, fy, dx, dy] = xAngles[i % xAngles.length];
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/roxanne_vfx_tshk.webp', Math.round(hitSec * 1000), 70, orot, oy, ox, 460);

        addMeleeTrail('/assets/combat/roxanne_vfx_estocada', {
          delayMs: startMs,
          durationMs: 175,
          widthPx: 244 + i * 10,
          rotateDeg: rot,
          dx,
          dy,
          flipX: fx,
          flipY: fy,
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        cfxr.push({ prefabId: i % 2 === 0 ? 'sword_hit_light_slash' : 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: hitSec });
        cfxr.push({ prefabId: 'hit_petals', x: a.ex, y: a.ey, scale: 0.38 * eFit, delaySec: hitSec + 0.01 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: (20 + (thrusts - 1) * stepMs + 85) / 1000 });
      }
      break;
    }

    // =========================================================================
    // 17. BARLED — BARDO FEÉRICO DEL LAÚD (Fey Leaves, Faerie Fire & Healing)
    // =========================================================================

    case 'barled_inspiracion': {
      // Clean Fey Inspiration burst (zero flat rings!)
      cfxr.push({ prefabId: 'hit_leaves_a', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.42 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy - 0.02, scale: 0.42 * hFit, delaySec: 0.07 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.11 });
      }
      break;
    }

    case 'barled_fuego_feerico': {
      // Faerie Fire Rainbow-Fey Volley (1 ZAP! per orb!)
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.09;
      const flightSec = 0.21;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 480);

        cfxr.push({
          prefabId: 'lightball_a_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: 0.26 * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 75 + i * 35,
          delaySec: launchSec,
          travelTo: { x: a.ex, y: a.ey + spreadY, durationSec: flightSec, arcY: 0.10 },
        });
        cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.ex, y: a.ey + spreadY, scale: 0.42 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'fire_explosion_rainbow', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_leaves_b', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'barled_curacion': {
      // Clean Emerald Fey Healing burst (zero flat rings!)
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.42 * hFit, hueShiftDeg: 75, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'hit_leaves_b', x: a.hx, y: a.hy - 0.02, scale: 0.44 * hFit, delaySec: 0.07 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.10 });
      }
      break;
    }

    // =========================================================================
    // 18. ARLEM DÍAZ — BARDO TROVADOR (Rank-Up Crescendo, Spring Heal & Solar Fire Slash)
    // =========================================================================

    case 'arlem_rankup':
    case 'arlem_ult': {
      // Clean Golden Rank-Up Crescendo (zero flat rings!)
      cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.44 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'shiny_treasure', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.05 });
      cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy - 0.02, scale: 0.46 * hFit, delaySec: 0.08 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy, scale: 0.48 * hFit, delaySec: 0.11 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.hx, y: a.hy, scale: 0.50 * hFit, delaySec: 0.14 });
      }
      break;
    }

    case 'arlem_curacion':
    case 'arlem_s2': {
      // Clean Spring Ballad Healing burst (zero flat rings!)
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.44 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'water_splash', x: a.hx, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.06 });
      cfxr.push({ prefabId: 'shiny_star_field', x: a.hx, y: a.hy - 0.02, scale: 0.44 * hFit, delaySec: 0.08 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'bubbles_hit', x: a.hx, y: a.hy, scale: 0.38 * hFit, delaySec: 0.11 });
      }
      break;
    }

    case 'arlem_fuego':
    case 'arlem_s1': {
      // Sequential non-overlapping X-combo using Tier 1 Solar Rapier trail
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 90, -14);
      addMeleeTrail('/assets/combat/arlem_vfx_tajo_solar', {
        delayMs: 20,
        durationMs: 195,
        widthPx: 260,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_fire_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.34 * eFit, hueShiftDeg: 18, delaySec: 0.09 });
      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addMeleeTrail('/assets/combat/arlem_vfx_tajo_solar', {
          delayMs: 215,
          durationMs: 195,
          widthPx: 272,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_fire_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.29 });
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.30 });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 485, 96, -6, -0.27, -0.02, 580);
        addMeleeTrail('/assets/combat/arlem_vfx_tajo_solar', {
          delayMs: 410,
          durationMs: 215,
          widthPx: 292,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.52 * eFit, delaySec: 0.49 });
      }
      break;
    }

    default: {
      // Clean slate for all other heroes until redesigned one by one with CFXR 1-4
      break;
    }
  }

  return { cfxr, sprites };
}

/**
 * Perseo's 5-Stack Glacial Shatter Detonation (260% ATQ AoE/Single-Target Ice Burst)
 */
export function buildPerseoDetonationSpawns(enemyFrame?: EnemyVfxFrame): JmoSpawnOptions[] {
  const a = getAnchors(undefined, enemyFrame, 'perseo_bola_hielo');
  const eFit = a.eScale * 1.15;
  return [
    {
      prefabId: 'wave_explosion_blue',
      x: a.ex,
      y: a.ey,
      scale: 0.62 * eFit,
      delaySec: 0,
    },
    {
      prefabId: 'hit_ice_a',
      x: a.ex,
      y: a.ey,
      scale: 0.58 * eFit,
      delaySec: 0,
    },
    {
      prefabId: 'hit_ice_a_ground',
      x: a.enemyFeetX,
      y: a.enemyFeetY,
      scale: 0.58 * eFit,
      delaySec: 0.02,
    },
    {
      prefabId: 'hit_ice_debris',
      x: a.ex,
      y: a.ey,
      scale: 0.62 * eFit,
      delaySec: 0.02,
    },
    {
      prefabId: 'sword_hit_ice_cross',
      x: a.ex,
      y: a.ey,
      scale: 0.58 * eFit,
      delaySec: 0.04,
    },
    {
      prefabId: 'disintegrate_cyan_hdr',
      x: a.ex,
      y: a.ey,
      scale: 0.58 * eFit,
      delaySec: 0.05,
    },
    {
      prefabId: 'sparks_hit_omni',
      x: a.ex,
      y: a.ey,
      scale: 0.42 * eFit,
      hueShiftDeg: 185,
      delaySec: 0.01,
    },
    {
      prefabId: 'hit_ice_debris',
      x: a.ex,
      y: a.ey - 0.04,
      scale: 0.52 * eFit,
      delaySec: 0.14,
    },
  ];
}
