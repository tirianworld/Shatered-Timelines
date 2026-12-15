import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { DEFAULT_ENEMY_FRAME } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { DEFAULT_HERO_FRAME } from '../utils/heroVfxFrame';
import type { JmoSpawnOptions } from './jmoCfxrTypes';
import {
  getAllVfxPackAssetUrls,
  getPackFrames,
  type VfxPackKey,
} from './vfxPackCatalog';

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
  loopFrames?: boolean;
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
  hueRotateDeg?: number;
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

/** Pre-baked custom self-colored melee trails per hero melee skill (Tier 1 trail reused across T1/T2/T3 X-combos). */
const CUSTOM_MELEE_TRAIL_BY_SKILL: Record<string, string> = {
  perseo_espada_hielo: 'perseo_vfx_ice_slash',
  prometeo_espada_verde: 'prometeo_vfx_tajo_verde',
  prometeo_s2: 'prometeo_vfx_tajo_verde',
  pepe_ataque: 'pepe_vfx_hachazo_t1',
  pepe_s1: 'pepe_vfx_hachazo_t1',
  pepe_remo: 'pepe_vfx_remo_t1',
  pepe_ult: 'pepe_vfx_remo_t1',
  kairon_espadazo_largo: 'kairon_vfx_tajo_acero',
  kairon_ult: 'kairon_vfx_tajo_acero',
  raxxar_espada: 'raxxar_vfx_tajo',
  ataque_furtivo: 'edacorn_vfx_corte_veneno',
  eda_s1: 'edacorn_vfx_corte_veneno',
  stariax_dagas_dobles: 'stariax_vfx_slash',
  stariax_pirueta: 'stariax_vfx_pirueta',
  midas_espada_aurea: 'midas_vfx_espada_aurea',
  roxanne_estocada: 'roxanne_vfx_estocada',
  arlem_fuego: 'arlem_vfx_tajo_solar',
  arlem_s1: 'arlem_vfx_tajo_solar',
  chispo_martillo: 'durnik_vfx_martillo',
};

const BAKED_MELEE_TRAIL_URLS: string[] = Array.from(
  new Set(Object.values(CUSTOM_MELEE_TRAIL_BY_SKILL)),
).flatMap((name) => [
  `/assets/combat/baked_trails/${name}.webp`,
  `/assets/combat/baked_trails/${name}_a1.webp`,
  `/assets/combat/baked_trails/${name}_a2.webp`,
  `/assets/combat/baked_trails/${name}_a3.webp`,
]);

/** Prewarm every curated external anime/cartoon VFX pack frame + custom pre-baked melee trails onto the GPU on mount. */
export const ALL_WEAPON_TRAIL_SPRITES: string[] = [
  ...getAllVfxPackAssetUrls(),
  ...BAKED_MELEE_TRAIL_URLS,
];

export interface HeroSkillVfxBundle {
  cfxr: JmoSpawnOptions[];
  sprites: HeroSpriteCue[];
}

/**
 * Exact normalized (u, v) launch origin measured on each hero's combat sprite
 * so projectiles & cast auras emerge straight from the character's hand/weapon.
 */
const HERO_SKILL_LAUNCH_UV: Record<string, [number, number]> = {
  // Perseo
  perseo_bola_hielo: [0.84, 0.13],
  perseo_proyectil_hielo: [0.84, 0.15],
  perseo_espada_hielo: [0.76, 0.28],
  // Prometeo
  prometeo_fire_bolt: [0.78, 0.25],
  prometeo_bola_fuego: [0.78, 0.25],
  llamarada_infernal: [0.78, 0.25],
  prometeo_espada_verde: [0.74, 0.30],
  // Magordito
  rayo_necrotico: [0.76, 0.20],
  drenar_maldiciones: [0.76, 0.20],
  fortalecer_marioneta: [0.76, 0.24],
  dios_oscuro: [0.76, 0.22],
  cataclismo_astral: [0.76, 0.18],
  // Kairon
  kairon_tiro_doble: [0.84, 0.34],
  kairon_s1: [0.84, 0.34],
  kairon_disparo_dual: [0.84, 0.32],
  kairon_s2: [0.84, 0.32],
  kairon_espadazo_largo: [0.76, 0.30],
  kairon_ult: [0.76, 0.30],
  // Mongraal
  mongraal_tiro_normal: [0.92, 0.24],
  mongraal_cargar_y_disparar: [0.92, 0.24],
  // Smurph Draco
  smurph_bolas_fuego: [0.80, 0.31],
  smurph_aliento_rayo: [0.58, 0.19],
  // Barled
  barled_fuego_feerico: [0.76, 0.35],
  // Lymeir
  lymeir_saeta_farol: [0.88, 0.26],
  lymeir_grimorio_tricolor: [0.28, 0.34],
  // Giovani
  giovani_tomo: [0.62, 0.46],
  giovani_plumas: [0.86, 0.16],
  giovani_treta: [0.86, 0.16],
  // Stariax
  stariax_escupitajo: [0.78, 0.18],
  lluvia_caustica: [0.78, 0.18],
  // Raxxar & Ragnavaldr
  raxxar_lanza: [0.78, 0.24],
  ragnavaldr_doble_lanza: [0.78, 0.26],
  ragnavaldr_cuchillo_hielo: [0.80, 0.24],
  // Chispo
  chispo_dagas: [0.80, 0.28],
  chispo_castigo_divino: [0.74, 0.16],
};

function getAnchors(heroFrame?: HeroVfxFrame, enemyFrame?: EnemyVfxFrame, skillType?: string) {
  const hf = heroFrame ?? DEFAULT_HERO_FRAME;
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;

  // Keep true sprite scale for hand/feet geometry, but clamp VFX size scale higher so attacks never turn tiny vs giant bosses.
  const posScale = Math.min(1.15, Math.max(0.32, hf.scaleMul ?? 1));
  const hScale = Math.min(1.22, Math.max(0.84, hf.scaleMul ?? 1));
  const eScale = Math.min(1.52, Math.max(0.92, (ef.height ?? 0.46) / 0.44));

  const hx = hf.x;
  const hy = hf.y;
  const launchUv = skillType ? HERO_SKILL_LAUNCH_UV[skillType] : undefined;
  const imgL = hf.imgLeft ?? hx - 0.12 * posScale;
  const imgT = hf.imgTop ?? hy - 0.28 * posScale;
  const imgW = hf.imgWidth ?? 0.24 * posScale;
  const imgH = hf.imgHeight ?? 0.54 * posScale;

  const handX = launchUv
    ? Math.min(0.48, Math.max(0.04, imgL + launchUv[0] * imgW))
    : Math.min(0.46, hx + 0.062 * posScale);
  const handY = launchUv
    ? Math.min(0.82, Math.max(0.12, imgT + launchUv[1] * imgH))
    : Math.max(0.2, hy - 0.022 * posScale);
  const heroFeetX = hf.feetXPct / 100;
  const heroFeetY = Math.min(0.86, hy + 0.16 * posScale);

  const ex = ef.x;
  const ey = ef.y;
  const headX = ef.headX;
  const headY = ef.headY;
  const enemyFeetX = ef.x;
  const enemyFeetY =
    ef.top !== undefined
      ? Math.min(0.94, ef.top + (ef.height ?? 0.46))
      : Math.min(0.92, ef.y + (ef.height ?? 0.46) * 0.5);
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
 * Diverse external anime/cartoon stylized VFX choreography matched 1-by-1, skill-by-skill
 * to every hero's theme, magic school, and exact color palette.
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
      widthPx: Math.min(138, Math.round(baseWidthPx * 1.06 * eFit)),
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
      widthPx: Math.min(132, Math.round(baseWidthPx * 1.04 * Math.max(hFit, eFit))),
      delayMs,
      durationMs,
      rotateDeg,
    });
  };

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

  /** Animated multi-frame melee/thrust slash rendered in WebGL2 HDR Bloom (uses custom pre-baked trails for hero melee skills). */
  const addPackSlash = (
    packKey: VfxPackKey,
    opts: {
      delayMs: number;
      durationMs?: number;
      widthPx?: number;
      rotateDeg?: number;
      dx?: number;
      dy?: number;
      flipX?: boolean;
      flipY?: boolean;
      frameFps?: number;
      sweepMode?: 'arc-ccw' | 'arc-cw' | 'linear';
      sweepStartDeg?: number;
      sweepDirDeg?: number;
      glowColor?: string;
    },
  ) => {
    const customTrailName = CUSTOM_MELEE_TRAIL_BY_SKILL[skillType];
    const frames = customTrailName
      ? [
          `/assets/combat/baked_trails/${customTrailName}.webp`,
          `/assets/combat/baked_trails/${customTrailName}_a1.webp`,
          `/assets/combat/baked_trails/${customTrailName}_a2.webp`,
          `/assets/combat/baked_trails/${customTrailName}_a3.webp`,
        ]
      : getPackFrames(packKey);
    const fromX = Math.min(0.88, Math.max(0.14, a.ex + (opts.dx ?? -0.02)));
    const fromY = Math.min(0.84, Math.max(0.14, a.ey + (opts.dy ?? 0)));
    const relMul = customTrailName
      ? Math.min(1.16, Math.max(0.82, (opts.widthPx ?? 260) / 260))
      : Math.min(1.24, Math.max(0.84, (opts.widthPx ?? 260) / 260));
    const widthPx = customTrailName
      ? Math.round(168 * relMul * a.eScale)
      : Math.round((opts.widthPx ?? 260) * 0.94 * a.eScale);
    const durationMs = opts.durationMs ?? (customTrailName ? 275 : 290);

    sprites.push({
      kind: 'slash',
      src: frames[0],
      frames,
      frameFps: customTrailName ? 20 : opts.frameFps ?? (frames.length > 1 ? 26 : 18),
      fromX,
      fromY,
      widthPx,
      enemySizeRatio: (customTrailName ? 0.96 : 1.16) * relMul,
      delayMs: opts.delayMs,
      durationMs,
      rotateDeg: opts.rotateDeg ?? -8,
      flipX: opts.flipX,
      flipY: opts.flipY,
      glowColor: customTrailName ? undefined : opts.glowColor,
      blend: 'normal',
      sweepMode: opts.sweepMode ?? 'arc-ccw',
      sweepStartDeg: opts.sweepStartDeg ?? 36,
      sweepDirDeg: opts.sweepDirDeg ?? 135,
    });
  };

  /** Animated multi-frame radial/directional impact rendered in WebGL2 HDR. */
  const addPackImpact = (
    packKey: VfxPackKey,
    opts: {
      x?: number;
      y?: number;
      delayMs: number;
      durationMs?: number;
      widthPx?: number;
      rotateDeg?: number;
      frameFps?: number;
      glowColor?: string;
      sweepMode?: 'radial' | 'orb';
    },
  ) => {
    const frames = getPackFrames(packKey);
    sprites.push({
      kind: opts.sweepMode === 'orb' ? 'orb' : 'impact',
      src: frames[0],
      frames,
      frameFps: opts.frameFps ?? 22,
      fromX: Math.min(0.90, Math.max(0.10, opts.x ?? a.ex)),
      fromY: Math.min(0.90, Math.max(0.10, opts.y ?? a.ey)),
      widthPx: Math.round((opts.widthPx ?? 168) * 1.04 * eFit),
      delayMs: opts.delayMs,
      durationMs: opts.durationMs ?? 380,
      rotateDeg: opts.rotateDeg ?? 0,
      glowColor: opts.glowColor,
      blend: 'normal',
      sweepMode: opts.sweepMode ?? 'radial',
    });
  };

  /** Animated multi-frame flying anime/cartoon projectile rendered crisp on the DOM layer. */
  const addPackProjectile = (
    packKey: VfxPackKey,
    opts: {
      fromX?: number;
      fromY?: number;
      toX?: number;
      toY?: number;
      delayMs: number;
      durationMs: number;
      widthPx?: number;
      rotateDeg?: number;
      arcPx?: number;
      spinDeg?: number;
      frameFps?: number;
      loop?: boolean;
      glowColor?: string;
      hueRotateDeg?: number;
      flipX?: boolean;
    },
  ) => {
    const frames = getPackFrames(packKey);
    sprites.push({
      kind: 'projectile',
      src: frames[0],
      frames,
      frameFps: opts.frameFps ?? 22,
      loopFrames: opts.loop ?? true,
      fromX: opts.fromX ?? a.handX,
      fromY: opts.fromY ?? a.handY,
      toX: opts.toX ?? a.ex,
      toY: opts.toY ?? a.ey,
      widthPx: Math.round((opts.widthPx ?? 96) * 1.1 * hFit),
      delayMs: opts.delayMs,
      durationMs: opts.durationMs,
      rotateDeg: opts.rotateDeg ?? a.aimAngleCssDeg,
      arcPx: opts.arcPx,
      spinDeg: opts.spinDeg,
      flipX: opts.flipX,
      glowColor: opts.glowColor,
      hueRotateDeg: opts.hueRotateDeg,
      blend: 'normal',
    });
  };

  /** Animated multi-frame muzzle burst / cast flash / stationary anime FX flipbook. */
  const addPackFx = (
    packKey: VfxPackKey,
    opts: {
      x?: number;
      y?: number;
      delayMs: number;
      durationMs?: number;
      widthPx?: number;
      rotateDeg?: number;
      frameFps?: number;
      loop?: boolean;
      glowColor?: string;
      hueRotateDeg?: number;
      kind?: 'drop' | 'muzzle';
      blend?: 'normal' | 'screen';
    },
  ) => {
    const frames = getPackFrames(packKey);
    const scaleFit = opts.kind === 'muzzle' ? hFit : eFit;
    sprites.push({
      kind: opts.kind ?? 'drop',
      src: frames[0],
      frames,
      frameFps: opts.frameFps ?? 22,
      loopFrames: opts.loop ?? false,
      fromX: Math.min(0.92, Math.max(0.08, opts.x ?? a.ex)),
      fromY: Math.min(0.92, Math.max(0.08, opts.y ?? a.ey)),
      widthPx: Math.round((opts.widthPx ?? 145) * 1.05 * scaleFit),
      delayMs: opts.delayMs,
      durationMs: opts.durationMs ?? 420,
      rotateDeg: opts.rotateDeg ?? 0,
      glowColor: opts.glowColor,
      hueRotateDeg: opts.hueRotateDeg,
      blend: opts.blend ?? 'normal',
    });
  };

  switch (skillType) {
    // =========================================================================
    // 1. PERSEO — SANGRE DE ESCARCHA (Sakuga Ice + WeaponSlash Blue + CryoPack + SpellAnim)
    // =========================================================================

    case 'perseo_proyectil_hielo': {
      const count = tier === 3 ? 6 : tier === 2 ? 4 : 2;
      const stepSec = tier === 3 ? 0.065 : 0.085;
      const flightSec = 0.23;

      for (let i = 0; i < count; i++) {
        const launchDelay = 0.05 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const arcPx = (i % 2 === 0 ? -1 : 1) * (18 + (i % 3) * 10);
        const hitTime = launchDelay + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];

        addPackProjectile('sakuga/ice_projectile_01', {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex + ((i % 3) - 1) * 0.02,
          toY: a.ey + spreadY * 0.7,
          delayMs: Math.round(launchDelay * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 92 + (tier - 1) * 10,
          arcPx,
          frameFps: 24,
          glowColor: '#38bdf8',
        });

        cfxr.push({
          prefabId: 'iceball_b_trail',
          x: a.handX,
          y: a.handY + spreadY,
          scale: (0.22 + (tier - 1) * 0.03) * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay,
          prewarmSec: 0.1,
          travelTo: {
            x: a.ex + ((i % 3) - 1) * 0.025,
            y: a.ey + spreadY * 0.7,
            durationSec: flightSec,
            arcY: (i % 2 === 0 ? 1 : -1) * 0.08,
          },
        });

        if (i === 0 || i === count - 1) {
          addOno(
            i % 2 === 0 ? '/assets/combat/perseo_ono_frost.webp' : '/assets/combat/perseo_ono_crack.webp',
            Math.round(hitTime * 1000),
            62 + (i % 2) * 8,
            orot,
            oy,
            ox,
            460,
          );
        }

        if (i % 2 === 0 || i === count - 1) {
          addPackImpact(i % 2 === 0 ? 'cryo_pack/icicle_shards' : 'sakuga/ice_impact_02', {
            x: a.ex + ((i % 3) - 1) * 0.025,
            y: a.ey + spreadY * 0.65,
            delayMs: Math.round(hitTime * 1000),
            durationMs: 340,
            widthPx: 140,
            glowColor: '#7dd3fc',
          });
        }

        cfxr.push({
          prefabId: 'hit_ice_b',
          x: a.ex + ((i % 3) - 1) * 0.03,
          y: a.ey + spreadY * 0.7,
          scale: 0.24 * eFit,
          delaySec: hitTime,
        });
      }

      const finalHit = 0.05 + (count - 1) * stepSec + flightSec;
      addPackFx('cryo_pack/ice_nova_burst', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 400,
        widthPx: 168,
        glowColor: 'rgba(56, 189, 248, 0.88)',
      });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.38 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'perseo_espada_hielo': {
      addOno('/assets/combat/perseo_ono_slash.webp', 100, 90, -14);
      addPackSlash('weapon_slash/slash1_blue', {
        delayMs: 20,
        durationMs: 240,
        widthPx: 266,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#38bdf8',
        sweepMode: 'arc-ccw',
      });
      addPackImpact('sakuga/ice_impact_01', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 360,
        widthPx: 155,
        glowColor: '#7dd3fc',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/perseo_ono_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash2_blue', {
          delayMs: 210,
          durationMs: 240,
          widthPx: 274,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#38bdf8',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'hit_ice_b', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: 0.28 });
      }

      if (tier === 3) {
        addOno('/assets/combat/perseo_ono_crack.webp', 475, 98, -6, -0.27, -0.02, 580);
        addPackSlash('sakuga/ice_slash_01', {
          delayMs: 400,
          durationMs: 280,
          widthPx: 296,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#bae6fd',
          sweepMode: 'arc-ccw',
        });
        addPackFx('cryo_pack/ice_nova_burst', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 440,
          widthPx: 195,
          glowColor: 'rgba(125, 211, 252, 0.92)',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.47 });
        cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.50 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.49 });
      }
      break;
    }

    case 'perseo_bola_hielo': {
      addOno('/assets/combat/perseo_ono_freeze.webp', 410, 94, -7);
      addPackImpact('cryo_pack/icicle_shards', {
        x: a.handX,
        y: a.handY,
        delayMs: 40,
        durationMs: 240,
        widthPx: 105,
        glowColor: '#7dd3fc',
      });

      const launchSec = 0.14;
      const travelSec = 0.34;
      const impactSec = launchSec + travelSec;

      addPackProjectile('spell_anim/sphere_blue', {
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(travelSec * 1000),
        widthPx: 120 + (tier - 1) * 14,
        arcPx: -48,
        frameFps: 24,
        glowColor: 'rgba(56, 189, 248, 0.92)',
      });

      cfxr.push({
        prefabId: 'iceball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.40 + (tier - 1) * 0.05) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec,
        prewarmSec: 0.22,
        travelTo: { x: a.ex, y: a.ey, durationSec: travelSec, arcY: 0.22 },
      });

      addPackFx('spell_anim/flash_freeze', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(impactSec * 1000),
        durationMs: 440,
        widthPx: 195,
        glowColor: 'rgba(56, 189, 248, 0.9)',
      });

      cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: impactSec });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: impactSec + 0.02 });

      if (tier >= 2) {
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: impactSec + 0.06 });
      }
      if (tier === 3) {
        addPackFx('cryo_pack/ice_nova_burst', {
          x: a.ex,
          y: a.ey,
          delayMs: Math.round((impactSec + 0.14) * 1000),
          durationMs: 420,
          widthPx: 205,
          glowColor: 'rgba(186, 230, 253, 0.92)',
        });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: impactSec + 0.16 });
      }
      break;
    }

    // =========================================================================
    // 2. PROMETEO — CAZADOR DE SANGRE ÍGNEO (SpellAnim Fire + Sakuga Emerald/Fire + PyroPack)
    // =========================================================================

    case 'prometeo_fire_bolt': {
      addPackFx('sakuga/fire_aura_01', {
        x: a.handX,
        y: a.handY,
        delayMs: 10,
        durationMs: 240,
        widthPx: 92,
        glowColor: 'rgba(249, 115, 22, 0.85)',
      });

      const bolts = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.095;
      const flightSec = 0.21;

      for (let i = 0; i < bolts; i++) {
        const launchDelay = 0.04 + i * stepSec;
        const spreadY = (i - (bolts - 1) / 2) * 0.032;
        const hitTime = launchDelay + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];

        addPackProjectile(i % 2 === 0 ? 'spell_anim/fireball_orange' : 'sakuga/fire_projectile_01', {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex + ((i % 3) - 1) * 0.025,
          toY: a.ey + spreadY * 0.65,
          delayMs: Math.round(launchDelay * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 94 + (tier - 1) * 10,
          arcPx: (i % 2 === 0 ? -1 : 1) * 22,
          glowColor: 'rgba(251, 146, 60, 0.95)',
        });

        cfxr.push({
          prefabId: 'fireball_b_trail_nosmoke',
          x: a.handX,
          y: a.handY + spreadY,
          scale: (0.26 + (tier - 1) * 0.04) * hFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: launchDelay,
          prewarmSec: 0.12,
          travelTo: {
            x: a.ex + ((i % 3) - 1) * 0.025,
            y: a.ey + spreadY * 0.65,
            durationSec: flightSec,
            arcY: (i % 2 === 0 ? 1 : -1) * 0.08,
          },
        });

        addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitTime * 1000), 68 + i * 5, orot, oy, ox, 520);
        addPackImpact('sakuga/fire_impact_01', {
          x: a.ex + ((i % 3) - 1) * 0.02,
          y: a.ey + spreadY * 0.6,
          delayMs: Math.round(hitTime * 1000),
          durationMs: 360,
          widthPx: 148,
          glowColor: '#fb923c',
        });
        cfxr.push({ prefabId: 'hit_fire_a', x: a.ex + ((i % 3) - 1) * 0.025, y: a.ey + spreadY * 0.6, scale: 0.30 * eFit, delaySec: hitTime });
      }

      const finalHit = 0.04 + (bolts - 1) * stepSec + flightSec;
      addPackFx('expl1/blast_orange', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 420,
        widthPx: 175,
        glowColor: 'rgba(249, 115, 22, 0.9)',
      });
      cfxr.push({ prefabId: 'hit_fire_c', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: finalHit });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.40 * eFit, delaySec: finalHit + 0.02 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    case 'prometeo_espada_verde':
    case 'prometeo_s2': {
      const emeraldIceHue = -52;
      addOno('/assets/combat/edacorn_vfx_slash.webp', 100, 90, -14);
      addPackSlash('sakuga/fire_slash_emerald', {
        delayMs: 20,
        durationMs: 260,
        widthPx: 268,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#10b981',
        sweepMode: 'arc-ccw',
      });
      addPackFx('spell_anim/fire_green', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 380,
        widthPx: 155,
        glowColor: 'rgba(16, 185, 129, 0.9)',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.38 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash2_emerald', {
          delayMs: 210,
          durationMs: 245,
          widthPx: 274,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#34d399',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.28 });
      }

      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 475, 98, -6, -0.27, -0.02, 580);
        addPackSlash('sakuga/fire_slash_emerald', {
          delayMs: 400,
          durationMs: 275,
          widthPx: 294,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#6ee7b7',
          sweepMode: 'arc-ccw',
        });
        addPackImpact('sakuga/poison_impact_01', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 380,
          widthPx: 175,
          glowColor: '#10b981',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.47 });
        cfxr.push({ prefabId: 'hit_ice_a_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.44 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.48 });
      }
      break;
    }

    case 'prometeo_bola_fuego':
    case 'llamarada_infernal':
    case 'prometeo_ult': {
      addOno('/assets/combat/prometeo_vfx_boom.webp', 460, 94, -7);
      addPackFx('sakuga/fire_aura_01', {
        x: a.handX,
        y: a.handY,
        delayMs: 15,
        durationMs: 250,
        widthPx: 108,
        glowColor: 'rgba(239, 68, 68, 0.9)',
      });

      const launchSec = 0.14;
      const travelSec = 0.34;
      const impactSec = launchSec + travelSec;

      addPackProjectile('sakuga/fire_projectile_01', {
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(travelSec * 1000),
        widthPx: 132 + (tier - 1) * 16,
        arcPx: -50,
        frameFps: 24,
        glowColor: 'rgba(249, 115, 22, 0.95)',
      });

      cfxr.push({
        prefabId: 'fireball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: (0.48 + (tier - 1) * 0.06) * hFit,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: launchSec,
        prewarmSec: 0.22,
        travelTo: { x: a.ex, y: a.ey, durationSec: travelSec, arcY: 0.22 },
      });

      addPackFx('expl2/ring_fire', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(impactSec * 1000),
        durationMs: 440,
        widthPx: 195,
        glowColor: 'rgba(239, 68, 68, 0.92)',
      });

      cfxr.push({ prefabId: 'fire_explosion_b', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: impactSec });
      cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: impactSec });

      if (tier >= 2) {
        addPackFx('expl1/blast_orange', {
          x: a.ex,
          y: a.ey,
          delayMs: Math.round((impactSec + 0.06) * 1000),
          durationMs: 400,
          widthPx: 185,
          glowColor: 'rgba(251, 146, 60, 0.88)',
        });
      }
      if (tier === 3) {
        addPackFx('spell_anim/fire_green', {
          x: a.ex,
          y: a.ey,
          delayMs: Math.round((impactSec + 0.15) * 1000),
          durationMs: 420,
          widthPx: 185,
          glowColor: 'rgba(16, 185, 129, 0.9)',
        });
        cfxr.push({ prefabId: 'explosion_green_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: impactSec + 0.16 });
      }
      break;
    }

    // =========================================================================
    // 3. MAGORDITO — NIGROMANTE OSCURO (Thunder, Necrotic Skulls, Poison & Astral)
    // =========================================================================

    case 'rayo_necrotico':
    case 'mago_s1': {
      const necroAquaHue = -32;
      const strikes = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.09;
      const dropSec = 0.16;

      for (let i = 0; i < strikes; i++) {
        const launchDelay = 0.02 + i * stepSec;
        const offsetX = (i - (strikes - 1) / 2) * 0.045;
        const targetX = a.ex + offsetX;
        const groundY = a.skyStrikeY;
        const hitTime = launchDelay + dropSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];

        addPackFx('sakuga/thunder_strike_emerald', {
          x: targetX,
          y: Math.max(0.18, a.ey - 0.04),
          delayMs: Math.round(launchDelay * 1000),
          durationMs: 360,
          widthPx: 170 + (tier - 1) * 12,
          hueRotateDeg: 18,
          glowColor: 'rgba(45, 212, 191, 0.92)',
        });

        cfxr.push({
          prefabId: 'lightning_strike',
          x: targetX,
          y: groundY,
          scale: (0.42 + (tier - 1) * 0.05) * eFit,
          hueShiftDeg: necroAquaHue,
          delaySec: launchDelay,
        });

        if (i === 0 || i === strikes - 1) {
          addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitTime * 1000), 68 + i * 4, orot, oy, ox, 480);
        }
        cfxr.push({ prefabId: 'lightning_impact', x: targetX, y: groundY, scale: 0.36 * eFit, hueShiftDeg: necroAquaHue, delaySec: hitTime });
      }

      const finalHit = 0.02 + (strikes - 1) * stepSec + dropSec;
      cfxr.push({ prefabId: 'skull_fire_blue', x: a.ex, y: a.enemyFeetY - 0.04, scale: 0.40 * eFit, hueShiftDeg: -50, delaySec: finalHit });
      cfxr.push({ prefabId: 'souls_escape', x: a.ex, y: a.enemyFeetY, scale: 0.38 * eFit, hueShiftDeg: -20, delaySec: finalHit + 0.02 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'skull_resonance', x: a.ex, y: a.enemyFeetY, scale: 0.44 * eFit, hueShiftDeg: 168, delaySec: finalHit + 0.05 });
      }
      break;
    }

    case 'drenar_maldiciones':
    case 'mago_s2': {
      const necroAquaHue = -20;
      addOno('/assets/combat/edacorn_vfx_slash.webp', 150, 88, -8);

      addPackSlash('sakuga/poison_slash_01', {
        delayMs: 25,
        durationMs: 265,
        widthPx: 268,
        rotateDeg: -22,
        glowColor: '#2dd4bf',
        sweepMode: 'arc-ccw',
      });
      addPackFx('spell_anim/skull_smoke_green', {
        x: a.ex,
        y: a.ey,
        delayMs: 110,
        durationMs: 460,
        widthPx: 168,
        hueRotateDeg: 44,
        glowColor: 'rgba(45, 212, 191, 0.9)',
      });

      cfxr.push({ prefabId: 'sword_hit_ghost_slash', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: necroAquaHue, delaySec: 0.13 });
      cfxr.push({ prefabId: 'souls_escape', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: necroAquaHue, delaySec: 0.15 });

      // Reverse draining soul projectile flying BACK from Enemy -> Magordito
      addPackProjectile('sakuga/dark_proj_cyan', {
        fromX: a.ex,
        fromY: a.ey,
        toX: a.hx,
        toY: a.hy,
        delayMs: 210,
        durationMs: 310,
        widthPx: 94,
        rotateDeg: (Math.atan2(a.hy - a.ey, a.hx - a.ex) * 180) / Math.PI,
        arcPx: -34,
        hueRotateDeg: -22,
        glowColor: 'rgba(45, 212, 191, 0.95)',
      });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.24 * hFit, hueShiftDeg: 165, delaySec: 0.52 });

      if (tier >= 2) {
        addPackImpact('sakuga/poison_impact_01', {
          x: a.ex,
          y: a.ey - 0.02,
          delayMs: 220,
          durationMs: 400,
          widthPx: 165,
          glowColor: '#2dd4bf',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: -48, delaySec: 0.24 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, hueShiftDeg: -36, delaySec: 0.34 });
      }
      break;
    }

    case 'fortalecer_marioneta':
    case 'mago_ult': {
      addOno('/assets/combat/magordito_vfx_bonk.webp', 120, 86, -8, -0.18);
      const aquaElectricHue = -32;

      addPackSlash('sakuga/poison_slash_01', {
        delayMs: 20,
        durationMs: 255,
        widthPx: 274,
        rotateDeg: -22,
        glowColor: '#2dd4bf',
        sweepMode: 'arc-ccw',
      });
      addPackImpact('sakuga/poison_impact_01', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 380,
        widthPx: 172,
        glowColor: '#2dd4bf',
      });

      cfxr.push({ prefabId: 'hit_electric_a', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: aquaElectricHue, delaySec: 0.08 });
      cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.46 * eFit, hueShiftDeg: -48, delaySec: 0.09 });

      if (tier >= 2) {
        addPackSlash('weapon_slash/slash2_emerald', {
          delayMs: 205,
          durationMs: 250,
          widthPx: 280,
          rotateDeg: 20,
          flipX: true,
          glowColor: '#5eead4',
          sweepMode: 'arc-cw',
        });
      }
      if (tier === 3) {
        addPackFx('sakuga/thunder_strike_emerald', {
          x: a.ex,
          y: a.ey - 0.02,
          delayMs: 260,
          durationMs: 400,
          widthPx: 185,
          hueRotateDeg: 18,
          glowColor: 'rgba(45, 212, 191, 0.9)',
        });
        cfxr.push({ prefabId: 'skull_resonance', x: a.ex, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: 168, delaySec: 0.26 });
      }
      break;
    }

    case 'dios_oscuro': {
      // Fragmento Dios Oscuro — clean aquamarine necrotic orb + soul drain
      const launchSec = 0.05;
      const flightSec = 0.24;
      const hitSec = launchSec + flightSec;

      addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 84, -10);
      addPackProjectile('sakuga/dark_proj_cyan', {
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(flightSec * 1000),
        widthPx: 108 + (tier - 1) * 10,
        hueRotateDeg: -22,
        glowColor: 'rgba(45, 212, 191, 0.95)',
      });
      addPackFx('spell_anim/skull_smoke_green', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(hitSec * 1000),
        durationMs: 420,
        widthPx: 175,
        hueRotateDeg: 44,
        glowColor: 'rgba(45, 212, 191, 0.9)',
      });

      cfxr.push({ prefabId: 'skull_fire_blue', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: -50, delaySec: hitSec });
      cfxr.push({ prefabId: 'souls_escape', x: a.ex, y: a.ey, scale: 0.40 * eFit, hueShiftDeg: -20, delaySec: hitSec + 0.02 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.48 * eFit, hueShiftDeg: -48, delaySec: hitSec + 0.05 });
      }
      break;
    }

    case 'cataclismo_astral': {
      // Magordito Ultimate — clean aquamarine necrotic seal + converging aqua orb + emerald storm
      addOno('/assets/combat/prometeo_vfx_boom.webp', 360, 96, -8, -0.24);
      addPackFx('arcane_magic/arcane_cyan', {
        x: a.handX,
        y: a.handY,
        delayMs: 20,
        durationMs: 300,
        widthPx: 120,
        hueRotateDeg: -22,
        glowColor: 'rgba(45, 212, 191, 0.92)',
      });
      addPackProjectile('sakuga/dark_proj_cyan', {
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: 110,
        durationMs: 260,
        widthPx: 126,
        arcPx: -36,
        hueRotateDeg: -22,
        glowColor: 'rgba(94, 234, 212, 0.95)',
      });
      addPackImpact('sakuga/poison_impact_01', {
        x: a.ex,
        y: a.ey,
        delayMs: 365,
        durationMs: 420,
        widthPx: 185,
        glowColor: '#2dd4bf',
      });
      addPackFx('sakuga/thunder_strike_emerald', {
        x: a.ex,
        y: a.ey - 0.03,
        delayMs: 385,
        durationMs: 440,
        widthPx: 185,
        hueRotateDeg: 18,
        glowColor: 'rgba(45, 212, 191, 0.9)',
      });

      cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.50 * eFit, hueShiftDeg: -48, delaySec: 0.37 });
      cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: -36, delaySec: 0.40 });
      cfxr.push({ prefabId: 'skull_fire_blue', x: a.ex, y: a.ey - 0.02, scale: 0.44 * eFit, hueShiftDeg: -50, delaySec: 0.44 });
      break;
    }

    // =========================================================================
    // 4. PEPE LOUX — PATRIARCA DE LA MANSIÓN LOUX (Steel-Gold Axe, Water Oar & Gold Shield)
    // =========================================================================

    case 'pepe_ataque':
    case 'pepe_s1': {
      const goldIceHue = -148;
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 90, -14);
      addPackSlash('slash_col/arc_steel_gold', {
        delayMs: 20,
        durationMs: 245,
        widthPx: 268,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#fbbf24',
        sweepMode: 'arc-ccw',
      });
      addPackFx('metal_impacts/impact_yellow', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 320,
        widthPx: 155,
        glowColor: 'rgba(251, 191, 36, 0.9)',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.40 * eFit, delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash1_classic', {
          delayMs: 215,
          durationMs: 245,
          widthPx: 274,
          rotateDeg: 26,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#fde047',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.29 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.30 });
      }
      if (tier === 3) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 485, 98, -6, -0.27, -0.02, 580);
        addPackSlash('weapon_slash/slash2_classic', {
          delayMs: 410,
          durationMs: 270,
          widthPx: 294,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#f59e0b',
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.56 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.48 });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: goldIceHue, delaySec: 0.50 });
      }
      break;
    }

    case 'pepe_remo':
    case 'pepe_ult': {
      const oceanHue = 8;
      addOno('/assets/combat/magordito_vfx_bonk.webp', 100, 90, -12);
      addPackSlash('sakuga/water_slash_01', {
        delayMs: 20,
        durationMs: 260,
        widthPx: 272,
        rotateDeg: -24,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#38bdf8',
        sweepMode: 'arc-ccw',
      });
      addPackFx('water_magic/splash_01', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 380,
        widthPx: 170,
        glowColor: 'rgba(56, 189, 248, 0.9)',
      });
      cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'bubbles_hit', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/magordito_vfx_bonk.webp', 290, 86, 13, -0.14, 0.09, 500);
        addPackSlash('sakuga/water_slash_01', {
          delayMs: 215,
          durationMs: 260,
          widthPx: 282,
          rotateDeg: 24,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#0ea5e9',
          sweepMode: 'arc-cw',
        });
        addPackImpact('sakuga/water_impact_03', {
          x: a.ex,
          y: a.ey,
          delayMs: 285,
          durationMs: 400,
          widthPx: 185,
          glowColor: '#38bdf8',
        });
        cfxr.push({ prefabId: 'bubbles_whirl', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.52 * eFit, hueShiftDeg: oceanHue, delaySec: 0.29 });
      }
      if (tier === 3) {
        addOno('/assets/combat/magordito_vfx_bonk.webp', 485, 96, -5, -0.27, -0.02, 580);
        addPackFx('sakuga/water_column_01', {
          x: a.enemyFeetX,
          y: a.ey - 0.02,
          delayMs: 430,
          durationMs: 500,
          widthPx: 215,
          glowColor: 'rgba(14, 165, 233, 0.95)',
        });
        cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey - 0.02, scale: 0.64 * eFit, delaySec: 0.48 });
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.enemyFeetY, scale: 0.62 * eFit, hueShiftDeg: oceanHue, delaySec: 0.50 });
      }
      break;
    }

    case 'pepe_escudo':
    case 'pepe_s2': {
      addPackImpact('angel_shield/gold_shield', {
        x: a.hx,
        y: a.hy,
        delayMs: 25,
        durationMs: 540,
        widthPx: 178,
        glowColor: '#fbbf24',
        sweepMode: 'orb',
      });
      addPackFx('sparkles_pack/sparkles_gold', {
        x: a.hx,
        y: a.hy - 0.02,
        delayMs: 80,
        durationMs: 480,
        widthPx: 155,
        glowColor: 'rgba(251, 191, 36, 0.9)',
      });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.34 * hFit, hueShiftDeg: 26, delaySec: 0.06 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.12 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.16 });
      }
      break;
    }

    // =========================================================================
    // 5. KAIRON — PISTOLERO ERRANTE DE KALIRIA (Gun Muzzle, Tracer Bolts, Astral Lunge)
    // =========================================================================

    case 'kairon_tiro_doble':
    case 'kairon_s1': {
      const shots = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.15;

      for (let i = 0; i < shots; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.018;
        const hitSec = launchSec + flightSec;
        const bangSpots: Array<[number, number, number]> = [
          [a.handX + 0.08, a.handY - 0.13, -14],
          [a.ex - 0.08, a.ey - 0.21, 13],
          [a.handX + 0.14, a.handY - 0.04, -8],
          [a.ex + 0.07, a.ey - 0.16, 16],
        ];
        const [bx, by, brot] = bangSpots[i % bangSpots.length];
        if (i === 0 || i === shots - 1) {
          addOnoAt('/assets/combat/kairon_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 25, 64 + (i % 2) * 6, brot, 440);
        }

        addPackFx('muzzle_fx/gun_muzzle_fire', {
          kind: 'muzzle',
          x: a.handX + 0.014,
          y: a.handY + spreadY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: 135,
          widthPx: 88,
          rotateDeg: a.aimAngleCssDeg,
          frameFps: 36,
          glowColor: 'rgba(251, 191, 36, 0.88)',
          blend: 'screen',
        });

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/kairon_vfx_bullet.webp',
          fromX: a.handX + 0.015,
          fromY: a.handY + spreadY,
          toX: a.ex + ((i % 3) - 1) * 0.018,
          toY: a.ey + spreadY * 1.4,
          widthPx: Math.round(78 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 185, 60, 0.88)',
        });

        if (i % 2 === 0 || i === shots - 1) {
          addPackFx('expl2/burst_comic', {
            x: a.ex + ((i % 3) - 1) * 0.018,
            y: a.ey + spreadY * 1.4,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 250,
            widthPx: 122,
            glowColor: 'rgba(251, 191, 36, 0.85)',
          });
        }

        if (i === 0) {
          cfxr.push({ prefabId: 'smoke_poof', x: a.handX + 0.015, y: a.handY + spreadY, scale: 0.15 * hFit, delaySec: launchSec });
        }
        cfxr.push({
          prefabId: 'sparks_hit_dir',
          x: a.ex + ((i % 3) - 1) * 0.018,
          y: a.ey + spreadY * 1.4,
          scale: 0.30 * eFit,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          hueShiftDeg: 12,
          delaySec: hitSec,
        });
      }

      const finalHit = 0.03 + (shots - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'sparks_exp_straight_double', x: a.ex, y: a.ey, scale: 0.38 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: 22, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'kairon_disparo_dual':
    case 'kairon_s2': {
      const shots = tier === 3 ? 8 : tier === 2 ? 6 : 4;
      const stepSec = 0.055;
      const flightSec = 0.14;

      for (let i = 0; i < shots; i++) {
        const launchSec = 0.02 + i * stepSec;
        const barrelOffsetY = i % 2 === 0 ? -0.026 : 0.024;
        const targetJitterX = ((i % 3) - 1) * 0.022;
        const targetJitterY = barrelOffsetY * 1.35 + ((i % 4) - 1.5) * 0.01;
        const hitSec = launchSec + flightSec;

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
        if (i === 0 || i === shots - 1) {
          addOnoAt('/assets/combat/kairon_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 20, 58 + (i % 3) * 5, brot, 420);
        }

        addPackFx('muzzle_fx/gun_muzzle_fire', {
          kind: 'muzzle',
          x: a.handX + 0.014,
          y: a.handY + barrelOffsetY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: 125,
          widthPx: 90,
          rotateDeg: a.aimAngleCssDeg,
          frameFps: 38,
          glowColor: 'rgba(255, 165, 50, 0.88)',
          blend: 'screen',
        });

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/kairon_vfx_bullet.webp',
          fromX: a.handX + 0.018,
          fromY: a.handY + barrelOffsetY,
          toX: a.ex + targetJitterX,
          toY: a.ey + targetJitterY,
          widthPx: Math.round(78 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 150, 40, 0.9)',
        });

        if (i % 2 === 0) {
          addPackFx('metal_impacts/impact_orange', {
            x: a.ex + targetJitterX,
            y: a.ey + targetJitterY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 220,
            widthPx: 114,
            glowColor: 'rgba(249, 115, 22, 0.85)',
          });
          cfxr.push({
            prefabId: 'sparks_hit_dir',
            x: a.ex + targetJitterX,
            y: a.ey + targetJitterY,
            scale: 0.30 * eFit,
            eulerDeg: [0, 90, a.aimAngleUnityDeg],
            hueShiftDeg: 10,
            delaySec: hitSec,
          });
        }
      }

      const finalHit = 0.02 + (shots - 1) * stepSec + flightSec;
      addPackFx('expl2/shock_puff', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 320,
        widthPx: 162,
        glowColor: 'rgba(251, 146, 60, 0.85)',
      });
      cfxr.push({ prefabId: 'hit_fire_c', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'kairon_espadazo_largo':
    case 'kairon_ult': {
      const steelAmberHue = -152;
      addOno('/assets/combat/arlem_vfx_slash.webp', 100, 90, -14);
      addPackSlash('slash_col/lunge_astral', {
        delayMs: 20,
        durationMs: 240,
        widthPx: 274,
        rotateDeg: -24,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#60a5fa',
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, hueShiftDeg: steelAmberHue, delaySec: 0.09 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.24 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash.webp', 285, 86, 14, -0.14, 0.09, 500);
        addPackSlash('cosmic_magic/astral_slash', {
          delayMs: 210,
          durationMs: 260,
          widthPx: 282,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#93c5fd',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.28 });
      }
      if (tier === 3) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 475, 98, -6, -0.27, -0.02, 580);
        addPackSlash('weapon_slash/slash1_classic', {
          delayMs: 400,
          durationMs: 265,
          widthPx: 296,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#fbbf24',
          sweepMode: 'arc-ccw',
        });
        addPackImpact('cosmic_magic/astral_nova', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 420,
          widthPx: 195,
          glowColor: '#fbbf24',
          sweepMode: 'orb',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: 28, delaySec: 0.47 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.48 });
      }
      break;
    }

    // =========================================================================
    // 6. MONGRAAL — ARTILLERO DE PÓLVORA PESADA (FX70 Heavy Muzzle & Blasts + Gothicvania Bomb)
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
        if (i === 0 || i === shots - 1) {
          addOnoAt('/assets/combat/mongraal_vfx_bang.webp', bx, by, Math.round(launchSec * 1000) + 25, 68 + i * 4, brot, 460);
        }

        addPackFx('fx70/muzzle_heavy', {
          kind: 'muzzle',
          x: a.handX + 0.015,
          y: a.handY + spreadY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: 155,
          widthPx: 104,
          rotateDeg: a.aimAngleCssDeg,
          frameFps: 32,
          glowColor: 'rgba(249, 115, 22, 0.88)',
          blend: 'screen',
        });

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/mongraal_vfx_bullet.webp',
          fromX: a.handX + 0.018,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(88 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 145, 35, 0.88)',
        });

        if (i % 2 === 0 || i === shots - 1) {
          addPackFx('metal_impacts/impact_red', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 250,
            widthPx: 132,
            glowColor: 'rgba(239, 68, 68, 0.85)',
          });
        }

        if (i === 0) {
          cfxr.push({ prefabId: 'smoke_poof', x: a.handX + 0.018, y: a.handY + spreadY, scale: 0.20 * hFit, delaySec: launchSec });
        }
        cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (shots - 1) * stepSec + flightSec;
      addPackFx('expl1/blast_smoke', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 170,
        glowColor: 'rgba(249, 115, 22, 0.82)',
      });
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'mongraal_cargar_y_disparar': {
      const launchSec = 0.16;
      const flightSec = 0.18;
      const hitSec = launchSec + flightSec;
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.handX, y: a.handY, scale: 0.26 * hFit, hueShiftDeg: 14, delaySec: 0.02 });
      addPackFx('sparkles_pack/sparkles_amber', {
        x: a.handX,
        y: a.handY,
        delayMs: 15,
        durationMs: 160,
        widthPx: 95,
        glowColor: 'rgba(245, 158, 11, 0.9)',
      });

      addOnoAt('/assets/combat/mongraal_vfx_bang.webp', a.handX + 0.09, a.handY - 0.15, Math.round(launchSec * 1000) + 15, 86, -12, 540);
      addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 94, 8, -0.22, 0.04, 600);

      addPackFx('fx70/muzzle_heavy', {
        kind: 'muzzle',
        x: a.handX + 0.015,
        y: a.handY,
        delayMs: Math.round(launchSec * 1000),
        durationMs: 190,
        widthPx: 142,
        rotateDeg: a.aimAngleCssDeg,
        frameFps: 34,
        glowColor: 'rgba(255, 130, 30, 0.95)',
        blend: 'screen',
      });
      addPackProjectile('gothicvania9/fire_bomb', {
        fromX: a.handX + 0.02,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(flightSec * 1000),
        widthPx: 108,
        glowColor: 'rgba(255, 110, 20, 0.95)',
      });
      addPackFx('fx70/blast_21', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(hitSec * 1000),
        durationMs: 460,
        widthPx: 215,
        glowColor: 'rgba(249, 115, 22, 0.95)',
      });
      addPackImpact('expl2/ring_fire', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round((hitSec + 0.03) * 1000),
        durationMs: 420,
        widthPx: 205,
        glowColor: '#ef4444',
      });

      cfxr.push({ prefabId: 'smoke_poof', x: a.handX + 0.02, y: a.handY, scale: 0.30 * hFit, delaySec: launchSec });
      cfxr.push({ prefabId: 'fire_explosion_b', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: hitSec });
      cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.58 * eFit, delaySec: hitSec + 0.02 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: hitSec + 0.03 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey - 0.03, scale: 0.62 * eFit, delaySec: hitSec + 0.14 });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.60 * eFit, delaySec: hitSec + 0.14 });
      }
      break;
    }

    // =========================================================================
    // 7. RAXXAR — PALADÍN DRACÓNICO DEL RAYO CARMESÍ (Crimson Slash, Blood FX & Crimson Shield)
    // =========================================================================

    case 'raxxar_espada': {
      const crimsonIceHue = 165;
      addOno('/assets/combat/raxxar_vfx_zap.webp', 100, 88, -14);
      addPackSlash('weapon_slash/slash1_crimson', {
        delayMs: 20,
        durationMs: 250,
        widthPx: 270,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#ef4444',
        sweepMode: 'arc-ccw',
      });
      addPackFx('blood_fx/blood_hit_05', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 360,
        widthPx: 165,
        glowColor: 'rgba(220, 38, 38, 0.9)',
      });
      cfxr.push({ prefabId: 'sword_hit_fire_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, hueShiftDeg: -14, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_electric_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: crimsonIceHue, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/raxxar_vfx_tzzzk.webp', 285, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash1_crimson', {
          delayMs: 210,
          durationMs: 250,
          widthPx: 280,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#dc2626',
          sweepMode: 'arc-cw',
        });
        addPackImpact('sakuga/thunder_impact_crimson', {
          x: a.ex,
          y: a.ey,
          delayMs: 280,
          durationMs: 380,
          widthPx: 180,
          glowColor: '#f87171',
        });
        cfxr.push({ prefabId: 'sword_hit_fire_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, hueShiftDeg: -14, delaySec: 0.28 });
      }
      if (tier === 3) {
        addOno('/assets/combat/raxxar_vfx_zzzt.webp', 475, 96, -6, -0.27, -0.02, 580);
        addPackFx('blood_magic/blood_eruption', {
          x: a.ex,
          y: a.ey,
          delayMs: 420,
          durationMs: 480,
          widthPx: 210,
          glowColor: 'rgba(239, 68, 68, 0.95)',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.47 });
        cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.enemyFeetY, scale: 0.52 * eFit, hueShiftDeg: crimsonIceHue, delaySec: 0.48 });
      }
      break;
    }

    case 'raxxar_escudo': {
      addPackImpact('angel_shield/crimson_shield', {
        x: a.hx,
        y: a.hy,
        delayMs: 20,
        durationMs: 540,
        widthPx: 175,
        glowColor: '#ef4444',
        sweepMode: 'orb',
      });
      addPackFx('sparkles_pack/sparkles_crimson', {
        x: a.hx,
        y: a.hy - 0.02,
        delayMs: 90,
        durationMs: 420,
        widthPx: 155,
        glowColor: 'rgba(248, 113, 113, 0.88)',
      });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.34 * hFit, hueShiftDeg: -10, delaySec: 0.05 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'fire_ring', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.12 });
      }
      break;
    }

    case 'raxxar_lanza': {
      const count = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      const stepSec = 0.11;
      const flightSec = 0.18;
      const crimsonHue = 165;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.025;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno(i % 2 === 0 ? '/assets/combat/raxxar_vfx_zap.webp' : '/assets/combat/raxxar_vfx_tzzzk.webp', Math.round(hitSec * 1000), 72, orot, oy, ox, 480);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/raxxar_vfx_lanza.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(130 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 65, 65, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact('sakuga/thunder_impact_crimson', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 158,
            glowColor: '#ef4444',
          });
        }
        cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.ey + spreadY, scale: 0.38 * eFit, hueShiftDeg: crimsonHue, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('sakuga/thunder_strike_crimson', {
        x: a.ex,
        y: a.ey - 0.03,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 185,
        glowColor: 'rgba(239, 68, 68, 0.9)',
      });
      if (tier === 3) {
        cfxr.push({ prefabId: 'electric_explosion', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: crimsonHue, delaySec: finalHit + 0.03 });
      }
      break;
    }

    // =========================================================================
    // 8. RAGNAVALDR — LANZAS GEMELAS, FURIA DRUÍDICA Y CUCHILLO DE HIELO
    // =========================================================================

    case 'ragnavaldr_doble_lanza':
    case 'rag_s1': {
      const hits = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.14;
      for (let i = 0; i < hits; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === hits - 1) {
          addOno('/assets/combat/arlem_vfx_slash.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 450);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/ragnavaldr_vfx_lanza.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(126 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(130, 225, 255, 0.85)',
        });
        addPackSlash(i % 2 === 0 ? 'sakuga/ice_slash_01' : 'weapon_slash/slash2_classic', {
          delayMs: Math.round((hitSec - 0.02) * 1000),
          durationMs: 210,
          widthPx: 225,
          rotateDeg: i % 2 === 0 ? -24 : 24,
          flipX: i % 2 === 1,
          glowColor: '#7dd3fc',
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        if (i % 2 === 0) {
          addPackFx('blood_fx/blood_hit_01', {
            x: a.ex + 0.01,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 270,
            widthPx: 132,
          });
        }
        cfxr.push({ prefabId: 'sword_hit_ice_slash', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (hits - 1) * stepSec + flightSec;
      if (tier >= 2) {
        cfxr.push({ prefabId: 'sword_hit_ice_cross', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit + 0.01 });
      }
      break;
    }

    case 'ragnavaldr_furia':
    case 'rag_s2': {
      addPackFx('nature_magic/leaves_burst', {
        x: a.hx,
        y: a.hy - 0.02,
        delayMs: 35,
        durationMs: 420,
        widthPx: 155,
        glowColor: 'rgba(74, 222, 128, 0.88)',
      });
      addPackFx('sparkles_pack/sparkles_green', {
        x: a.hx,
        y: a.hy,
        delayMs: 90,
        durationMs: 400,
        widthPx: 152,
        glowColor: 'rgba(52, 211, 153, 0.88)',
      });
      cfxr.push({ prefabId: 'hit_leaves_a', x: a.hx, y: a.hy, scale: 0.40 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.36 * hFit, delaySec: 0.05 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_blue', x: a.hx, y: a.heroFeetY, scale: 0.44 * hFit, hueShiftDeg: -55, delaySec: 0.14 });
      }
      break;
    }

    case 'ragnavaldr_cuchillo_hielo':
    case 'rag_ult': {
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.18;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.025;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno(i % 2 === 0 ? '/assets/combat/perseo_ono_frost.webp' : '/assets/combat/perseo_ono_crack.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 460);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/ragnavaldr_vfx_cuchillo_hielo.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(104 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(95, 220, 255, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact('cryo_pack/icicle_shards', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 145,
            glowColor: '#7dd3fc',
          });
        }
        cfxr.push({ prefabId: 'hit_ice_a', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('cryo_pack/ice_nova_burst', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 180,
        glowColor: 'rgba(56, 189, 248, 0.9)',
      });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: finalHit + 0.04 });
      }
      break;
    }

    // =========================================================================
    // 9. SMURPH DRACO — HECHICERO DRACÓNICO (Rock Slam, Pyro Fireballs & Blue Lightning Breath)
    // =========================================================================

    case 'smurph_aterrizaje_heroico': {
      addOno('/assets/combat/magordito_vfx_bonk.webp', 140, 88, -8);
      addPackFx('sakuga/rock_impact_01', {
        x: a.ex,
        y: a.enemyFeetY - 0.04,
        delayMs: 95,
        durationMs: 420,
        widthPx: 195,
        glowColor: 'rgba(245, 158, 11, 0.88)',
      });
      addPackImpact('aura_rings/effect_95_shock', {
        x: a.ex,
        y: a.ey,
        delayMs: 125,
        durationMs: 380,
        widthPx: 185,
        glowColor: '#fb923c',
      });
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.enemyFeetY, scale: 0.48 * eFit, delaySec: 0.11 });
      cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.48 * eFit, delaySec: 0.12 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'fire_explosion_b', x: a.ex, y: a.ey - 0.02, scale: 0.54 * eFit, delaySec: 0.25 });
      }
      break;
    }

    case 'smurph_bolas_fuego': {
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.24;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.04 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 68 + i * 4, orot, oy, ox, 480);
        }

        addPackProjectile('sakuga/fire_projectile_01', {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex + ((i % 3) - 1) * 0.025,
          toY: a.ey + spreadY * 0.6,
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 96,
          arcPx: -34 - (i % 2) * 12,
          glowColor: 'rgba(249, 115, 22, 0.9)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact('sakuga/fire_impact_01', {
            x: a.ex,
            y: a.ey + spreadY * 0.6,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 150,
            glowColor: '#f97316',
          });
        }
        cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey + spreadY * 0.6, scale: 0.34 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.04 + (count - 1) * stepSec + flightSec;
      addPackFx('expl1/blast_orange', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 400,
        widthPx: 185,
        glowColor: 'rgba(239, 68, 68, 0.9)',
      });
      cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit + 0.02 });
      }
      break;
    }

    case 'smurph_aliento_rayo': {
      const pulses = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.15;
      for (let i = 0; i < pulses; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i % 2 === 0 ? -1 : 1) * 0.022;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === pulses - 1) {
          addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 68 + i * 4, orot, oy, ox, 460);
        }

        addPackProjectile('spell_anim/fireball_blue', {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 92,
          glowColor: 'rgba(56, 189, 248, 0.9)',
        });
        if (i % 2 === 0 || i === pulses - 1) {
          addPackImpact('sakuga/thunder_impact_02', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 155,
            glowColor: '#38bdf8',
          });
        }
        cfxr.push({ prefabId: 'hit_electric_a', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (pulses - 1) * stepSec + flightSec;
      addPackFx('sakuga/thunder_strike_02', {
        x: a.ex,
        y: a.ey - 0.03,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 180,
        glowColor: 'rgba(56, 189, 248, 0.9)',
      });
      cfxr.push({ prefabId: 'electric_explosion', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit });
      if (tier === 3) {
        cfxr.push({ prefabId: 'lightning_strike', x: a.ex, y: a.skyStrikeY, scale: 0.54 * eFit, delaySec: finalHit + 0.03 });
      }
      break;
    }

    // =========================================================================
    // 10. EDACORN — PÍCARO DE SOMBRA Y VENENO (Venom Slashes, Arrows & Smoke Vanish)
    // =========================================================================

    case 'ataque_furtivo':
    case 'eda_s1': {
      const emeraldIceHue = -52;
      addOno('/assets/combat/edacorn_vfx_slash.webp', 95, 88, -14);
      addPackSlash('sakuga/poison_slash_01', {
        delayMs: 20,
        durationMs: 245,
        widthPx: 266,
        rotateDeg: -28,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#22c55e',
        sweepMode: 'arc-ccw',
      });
      addPackImpact('sakuga/poison_impact_02', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 360,
        widthPx: 165,
        glowColor: '#4ade80',
      });
      cfxr.push({ prefabId: 'sword_hit_poison_slash', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex + 0.02, y: a.ey, scale: 0.26 * eFit, eulerDeg: [0, 90, -18], delaySec: 0.10 });

      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slosh.webp', 275, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash2_emerald', {
          delayMs: 200,
          durationMs: 245,
          widthPx: 274,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#10b981',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_poison_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.27 });
        cfxr.push({ prefabId: 'poison_cloud', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.28 });
      }
      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 455, 96, -8, -0.27, -0.02, 560);
        addPackSlash('sakuga/poison_slash_01', {
          delayMs: 385,
          durationMs: 245,
          widthPx: 288,
          rotateDeg: -10,
          flipY: true,
          glowColor: '#86efac',
          sweepMode: 'arc-ccw',
        });
        addPackFx('spell_anim/arrows_green', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 420,
          widthPx: 185,
          glowColor: 'rgba(34, 197, 94, 0.92)',
        });
        cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: a.ex, y: a.ey, scale: 0.52 * eFit, hueShiftDeg: emeraldIceHue, delaySec: 0.52 });
      }
      break;
    }

    case 'contraataque':
    case 'eda_s2': {
      addPackSlash('weapon_slash/slash1_classic', {
        delayMs: 20,
        durationMs: 225,
        widthPx: 220,
        dx: -(a.ex - a.hx) + 0.03,
        dy: -(a.ey - a.hy),
        rotateDeg: -18,
        glowColor: '#fde047',
        sweepMode: 'arc-ccw',
      });
      addPackFx('metal_impacts/impact_yellow', {
        x: a.hx + 0.02,
        y: a.hy,
        delayMs: 55,
        durationMs: 340,
        widthPx: 155,
        glowColor: 'rgba(250, 204, 21, 0.95)',
      });
      cfxr.push({ prefabId: 'sparks_exp_straight_double', x: a.hx, y: a.hy, scale: 0.38 * hFit, delaySec: 0.04 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.38 * hFit, delaySec: 0.05 });
      if (tier >= 2) {
        addPackImpact('sakuga/poison_impact_01', {
          x: a.hx + 0.04,
          y: a.hy,
          delayMs: 110,
          durationMs: 340,
          widthPx: 150,
          glowColor: '#4ade80',
        });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.11 });
      }
      break;
    }

    case 'sigilo':
    case 'eda_ult': {
      addPackFx('smoke_ninja/smoke_vanish', {
        x: a.hx,
        y: a.hy,
        delayMs: 15,
        durationMs: 440,
        widthPx: 175,
        glowColor: 'rgba(52, 211, 153, 0.82)',
      });
      addPackFx('sparkles_pack/sparkles_green', {
        x: a.hx,
        y: a.hy,
        delayMs: 85,
        durationMs: 400,
        widthPx: 148,
        glowColor: 'rgba(134, 239, 172, 0.86)',
      });
      cfxr.push({ prefabId: 'smoke_poof', x: a.hx, y: a.hy, scale: 0.42 * hFit, delaySec: 0.02 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.hx, y: a.hy, scale: 0.28 * hFit, hueShiftDeg: 105, delaySec: 0.04 });
      break;
    }

    // =========================================================================
    // 11. STARIAX — ASESINA TIEFLING (Dagas Carmesí-Púrpura, Pirueta & Saliva Pura de Agua)
    // =========================================================================

    case 'stariax_dagas_dobles': {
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
        if (i === 0 || i === strikes - 1) {
          addOno('/assets/combat/edacorn_vfx_slash.webp', Math.round(hitSec * 1000), 66 + (i % 2) * 6, orot, oy, ox, 440);
        }

        addPackSlash(i % 2 === 0 ? 'weapon_slash/slash1_crimson' : 'weapon_slash/slash2_purple', {
          delayMs: startMs,
          durationMs: 210,
          widthPx: 246 + i * 8,
          rotateDeg: rot,
          dx,
          dy,
          flipX: fx,
          flipY: fy,
          glowColor: i % 2 === 0 ? '#ef4444' : '#c084fc',
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        if (i % 2 === 0) {
          addPackFx(i === 0 ? 'blood_fx/blood_hit_01' : 'blood_fx/blood_hit_05', {
            x: a.ex,
            y: a.ey,
            delayMs: startMs + 65,
            durationMs: 280,
            widthPx: 138,
            glowColor: 'rgba(239, 68, 68, 0.85)',
          });
        }
        cfxr.push({ prefabId: i % 2 === 0 ? 'sword_hit_light_slash' : 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.38 * eFit, delaySec: hitSec });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: (20 + (strikes - 1) * stepMs + 85) / 1000 });
      }
      break;
    }

    case 'stariax_pirueta': {
      addOno('/assets/combat/edacorn_vfx_slash.webp', 100, 88, -12);
      addPackSlash('sakuga/wind_vortex_crimson', {
        delayMs: 20,
        durationMs: 270,
        widthPx: 275,
        rotateDeg: -22,
        glowColor: '#ef4444',
        sweepMode: 'arc-ccw',
      });
      cfxr.push({ prefabId: 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      if (tier >= 2) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 290, 86, 14, -0.16, 0.09, 500);
        addPackSlash('sakuga/wind_vortex_01', {
          delayMs: 215,
          durationMs: 265,
          widthPx: 284,
          rotateDeg: 24,
          flipX: true,
          glowColor: '#c084fc',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.29 });
      }
      if (tier === 3) {
        addOno('/assets/combat/edacorn_vfx_slash.webp', 485, 96, -5, -0.27, -0.02, 560);
        addPackSlash('sakuga/wind_slash_01', {
          delayMs: 410,
          durationMs: 275,
          widthPx: 298,
          rotateDeg: -6,
          flipY: true,
          glowColor: '#f43f5e',
          sweepMode: 'arc-ccw',
        });
        cfxr.push({ prefabId: 'sparks_explosion_hdr', x: a.ex, y: a.ey, scale: 0.56 * eFit, delaySec: 0.48 });
      }
      break;
    }

    case 'stariax_escupitajo':
    case 'lluvia_caustica': {
      // PURE CLEAR WATERY SALIVA SPIT (agua/saliva) — ZERO green poison, ZERO corrosive acid!
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.09;
      const flightSec = 0.20;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/edacorn_vfx_slosh.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 460);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/stariax_vfx_saliva.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(88 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          arcPx: -26,
          glowColor: 'rgba(215, 240, 255, 0.82)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackFx('water_magic/splash_01', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 138,
            glowColor: 'rgba(186, 230, 253, 0.85)',
          });
        }
        cfxr.push({ prefabId: 'water_splash', x: a.ex, y: a.ey + spreadY, scale: 0.38 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('bubbles_spit/water_bubbles', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 400,
        widthPx: 165,
        glowColor: 'rgba(224, 242, 254, 0.88)',
      });
      cfxr.push({ prefabId: 'bubbles_hit', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: finalHit + 0.02 });
      break;
    }

    // =========================================================================
    // 12. LYMEIR — GUARDIÁN DEL FAROL Y GRIMORIO TRICOLOR
    // =========================================================================

    case 'lymeir_saeta_farol': {
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.095;
      const flightSec = 0.19;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 460);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/lymeir_vfx_saeta.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(106 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(255, 215, 110, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact('sakuga/light_impact_01', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 145,
            glowColor: '#67e8f9',
          });
        }
        cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey + spreadY, scale: 0.34 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('sparkles_pack/sparkles_cyan', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 165,
        glowColor: 'rgba(103, 232, 249, 0.85)',
      });
      cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.40 * eFit, delaySec: finalHit });
      break;
    }

    case 'lymeir_grimorio_tricolor': {
      const elems: Array<{
        projPack: VfxPackKey;
        impPack: VfxPackKey;
        trail: string;
        hit: string;
        ono: string;
        glow: string;
      }> = [
        {
          projPack: 'spell_anim/fireball_orange',
          impPack: 'sakuga/fire_impact_01',
          trail: 'fireball_b_trail_nosmoke',
          hit: 'hit_fire_a',
          ono: '/assets/combat/prometeo_vfx_boom.webp',
          glow: '#fb923c',
        },
        {
          projPack: 'spell_anim/sphere_blue',
          impPack: 'cryo_pack/icicle_shards',
          trail: 'iceball_b_trail',
          hit: 'hit_ice_a',
          ono: '/assets/combat/perseo_ono_frost.webp',
          glow: '#38bdf8',
        },
        {
          projPack: 'arcane_magic/arcane_cyan',
          impPack: 'nature_magic/fey_sprout',
          trail: 'lightball_b_trail',
          hit: 'hit_electric_a',
          ono: '/assets/combat/giovani_vfx_zap.webp',
          glow: '#34d399',
        },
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
        if (i === 0 || i === count - 1) {
          addOno(el.ono, Math.round(hitSec * 1000), 66, orot, oy, ox, 460);
        }

        addPackProjectile(el.projPack, {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 88,
          arcPx: (i % 2 === 0 ? -1 : 1) * 26,
          glowColor: el.glow,
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact(el.impPack, {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 145,
            glowColor: el.glow,
          });
        }
        cfxr.push({ prefabId: el.hit, x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      cfxr.push({ prefabId: 'fire_explosion_rainbow', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: finalHit });
      break;
    }

    case 'lymeir_luz_vigilante': {
      addPackFx('spell_anim/flash_heal', {
        x: a.hx,
        y: a.hy,
        delayMs: 25,
        durationMs: 420,
        widthPx: 158,
        glowColor: 'rgba(250, 204, 21, 0.88)',
      });
      addPackFx('wings_magic/wings_gold', {
        x: a.hx,
        y: a.hy - 0.03,
        delayMs: 65,
        durationMs: 440,
        widthPx: 168,
        glowColor: 'rgba(253, 224, 71, 0.88)',
      });
      addPackFx('sparkles_pack/sparkles_gold', {
        x: a.hx,
        y: a.hy,
        delayMs: 110,
        durationMs: 400,
        widthPx: 148,
        glowColor: 'rgba(253, 224, 71, 0.85)',
      });
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.05 });
      break;
    }

    // =========================================================================
    // 13. MIDAS NIÑA — STRICTLY PURE GOLDEN DUST (polvo dorado), ZERO LIGHT RAYS!
    // =========================================================================

    case 'midas_toque_dorado': {
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 130, 88, -8);
      addPackFx('golden_dust/dust_poof_gold', {
        x: a.ex,
        y: a.ey,
        delayMs: 45,
        durationMs: 440,
        widthPx: 185,
        glowColor: 'rgba(251, 191, 36, 0.82)',
      });
      addPackImpact('golden_dust/dust_swirl_gold', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 420,
        widthPx: 175,
        glowColor: '#f59e0b',
      });
      // Pure warm gold-tinted dust clouds only (zero holy light rays, zero stars/fireworks!)
      cfxr.push({ prefabId: 'smoke_poof', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: 28, delaySec: 0.06 });
      if (tier >= 2) {
        addPackFx('golden_dust/dust_swirl_gold', {
          x: a.ex,
          y: a.enemyFeetY - 0.04,
          delayMs: 175,
          durationMs: 440,
          widthPx: 185,
          glowColor: 'rgba(251, 191, 36, 0.86)',
        });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'magic_poof', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: -140, delaySec: 0.22 });
      }
      break;
    }

    case 'midas_polvo_dorado': {
      // Pure billowing golden dust storm — ZERO sky rays, ZERO shiny_star_field, ZERO fireworks!
      const bursts = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      for (let i = 0; i < bursts; i++) {
        const t = 0.04 + i * 0.095;
        const oxOffset = ((i % 3) - 1) * 0.04;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === bursts - 1) {
          addOno('/assets/combat/arlem_vfx_slash_gold.webp', Math.round(t * 1000) + 60, 68, orot, oy, ox, 460);
        }

        addPackFx(i % 2 === 0 ? 'golden_dust/dust_poof_gold' : 'golden_dust/dust_grains_gold', {
          x: a.ex + oxOffset,
          y: a.ey + (i % 2 === 0 ? -0.02 : 0.02),
          delayMs: Math.round(t * 1000),
          durationMs: 420,
          widthPx: 175 + i * 8,
          glowColor: 'rgba(251, 191, 36, 0.84)',
        });
        if (i % 2 === 0) {
          cfxr.push({ prefabId: 'smoke_poof', x: a.ex + oxOffset, y: a.ey, scale: 0.38 * eFit, hueShiftDeg: 28, delaySec: t });
        }
      }
      addPackImpact('golden_dust/dust_swirl_gold', {
        x: a.ex,
        y: a.ey,
        delayMs: 165,
        durationMs: 440,
        widthPx: 195,
        glowColor: '#f59e0b',
      });
      if (tier === 3) {
        addPackFx('golden_dust/dust_poof_gold', {
          x: a.ex,
          y: a.enemyFeetY - 0.03,
          delayMs: 260,
          durationMs: 440,
          widthPx: 195,
          glowColor: 'rgba(245, 158, 11, 0.88)',
        });
      }
      break;
    }

    case 'midas_espada_aurea': {
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 92, -14);
      addPackSlash('weapon_slash/slash1_gold_dust', {
        delayMs: 20,
        durationMs: 245,
        widthPx: 270,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#f59e0b',
        sweepMode: 'arc-ccw',
      });
      addPackFx('golden_dust/dust_poof_gold', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 380,
        widthPx: 170,
        glowColor: 'rgba(251, 191, 36, 0.88)',
      });
      cfxr.push({ prefabId: 'smoke_poof', x: a.ex, y: a.ey, scale: 0.42 * eFit, hueShiftDeg: 28, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addPackSlash('slash_col/slash_gold_dust', {
          delayMs: 215,
          durationMs: 245,
          widthPx: 280,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#fbbf24',
          sweepMode: 'arc-cw',
        });
        addPackFx('golden_dust/dust_grains_gold', {
          x: a.ex,
          y: a.ey,
          delayMs: 285,
          durationMs: 400,
          widthPx: 180,
          glowColor: 'rgba(245, 158, 11, 0.88)',
        });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 485, 98, -6, -0.27, -0.02, 580);
        addPackSlash('weapon_slash/slash1_gold_dust', {
          delayMs: 410,
          durationMs: 265,
          widthPx: 296,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#f59e0b',
          sweepMode: 'arc-ccw',
        });
        addPackImpact('golden_dust/dust_swirl_gold', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 440,
          widthPx: 210,
          glowColor: '#f59e0b',
        });
        cfxr.push({ prefabId: 'sparks_exp_double', x: a.ex, y: a.ey, scale: 0.44 * eFit, hueShiftDeg: 18, delaySec: 0.48 });
      }
      break;
    }

    // =========================================================================
    // 14. CHISPO DEEZ — PALADÍN DE LA FORJA SAGRADA
    // =========================================================================

    case 'chispo_martillo': {
      addOno('/assets/combat/magordito_vfx_bonk.webp', 135, 88, -9);
      addPackImpact('sakuga/rock_impact_02', {
        x: a.ex,
        y: a.ey,
        delayMs: 95,
        durationMs: 390,
        widthPx: 185,
        glowColor: '#fbbf24',
      });
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.ey, scale: 0.46 * eFit, hueShiftDeg: 22, delaySec: 0.10 });
      cfxr.push({ prefabId: 'hit_fire_d_ground', x: a.enemyFeetX, y: a.enemyFeetY, scale: 0.44 * eFit, hueShiftDeg: 24, delaySec: 0.12 });
      if (tier >= 2) {
        addPackFx('expl2/burst_comic', {
          x: a.ex,
          y: a.ey,
          delayMs: 205,
          durationMs: 350,
          widthPx: 175,
          glowColor: 'rgba(250, 204, 21, 0.88)',
        });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 310, 92, 10, -0.25, 0.08, 520);
        cfxr.push({ prefabId: 'magic_exp_red_yellow', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.28 });
      }
      break;
    }

    case 'chispo_luz_divina':
    case 'chispo_alas': {
      addPackFx('wings_magic/wings_gold', {
        x: a.hx,
        y: a.hy - 0.04,
        delayMs: 20,
        durationMs: 480,
        widthPx: 185,
        glowColor: 'rgba(253, 224, 71, 0.9)',
      });
      addPackImpact('angel_shield/divine_shield', {
        x: a.hx,
        y: a.hy,
        delayMs: 75,
        durationMs: 460,
        widthPx: 168,
        glowColor: '#fde047',
        sweepMode: 'orb',
      });
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.40 * hFit, delaySec: 0.03 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, delaySec: 0.06 });
      }
      if (tier === 3) {
        cfxr.push({ prefabId: 'shiny_treasure', x: a.hx, y: a.hy, scale: 0.42 * hFit, delaySec: 0.14 });
      }
      break;
    }

    case 'chispo_castigo_divino': {
      const strikes = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      for (let i = 0; i < strikes; i++) {
        const t = 0.04 + i * 0.10;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === strikes - 1) {
          addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(t * 1000) + 90, 76 + i * 4, orot, oy, ox, 480);
        }
        addPackFx('sakuga/light_column_01', {
          x: a.ex + ((i % 3) - 1) * 0.03,
          y: a.ey - 0.02,
          delayMs: Math.round(t * 1000),
          durationMs: 420,
          widthPx: 180 + (tier - 1) * 14,
          glowColor: 'rgba(253, 224, 71, 0.9)',
        });
        cfxr.push({ prefabId: 'lightning_strike', x: a.ex + ((i % 3) - 1) * 0.03, y: a.skyStrikeY, scale: 0.46 * eFit, hueShiftDeg: -145, delaySec: t });
      }
      const lastStrike = 0.04 + (strikes - 1) * 0.10;
      addPackImpact('light_magic/holy_burst', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round((lastStrike + 0.05) * 1000),
        durationMs: 380,
        widthPx: 175,
        glowColor: '#fde047',
      });
      cfxr.push({ prefabId: 'sky_rays', x: a.enemyFeetX, y: a.skyStrikeY, scale: 0.44 * eFit, delaySec: 0.05 });
      if (tier === 3) {
        cfxr.push({ prefabId: 'hit_light_fireworks', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: lastStrike + 0.08 });
      }
      break;
    }

    case 'chispo_dagas': {
      const hits = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      for (let i = 0; i < hits; i++) {
        const startMs = 25 + i * 165;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === hits - 1) {
          addOno('/assets/combat/arlem_vfx_slash_gold.webp', startMs + 75, 70, orot, oy, ox, 440);
        }
        addPackSlash(i % 2 === 0 ? 'sakuga/light_slash_01' : 'weapon_slash/slash1_fire', {
          delayMs: startMs,
          durationMs: 215,
          widthPx: 245 + i * 10,
          rotateDeg: i % 2 === 0 ? -24 : 24,
          flipX: i % 2 === 1,
          glowColor: '#fde047',
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        if (i === hits - 1) {
          addPackFx('spell_anim/arrows_yellow', {
            x: a.ex,
            y: a.ey,
            delayMs: startMs + 60,
            durationMs: 320,
            widthPx: 148,
            glowColor: 'rgba(253, 224, 71, 0.88)',
          });
        }
        cfxr.push({ prefabId: 'sword_hit_light_slash', x: a.ex, y: a.ey, scale: 0.40 * eFit, delaySec: (startMs + 70) / 1000 });
      }
      break;
    }

    case 'chispo_truco': {
      addOno('/assets/combat/giovani_vfx_zap.webp', 120, 80, -10);
      addPackImpact('light_magic/holy_burst', {
        x: a.ex,
        y: a.ey,
        delayMs: 55,
        durationMs: 400,
        widthPx: 175,
        glowColor: '#fde047',
      });
      addPackFx('sparkles_pack/sparkles_gold', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 380,
        widthPx: 160,
        glowColor: 'rgba(253, 224, 71, 0.88)',
      });
      cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.08 });
      break;
    }

    // =========================================================================
    // 15. GIOVANI — HECHICERO EMBAUCADOR DEL CUERVO
    // =========================================================================

    case 'giovani_plumas': {
      const count = tier === 3 ? 5 : tier === 2 ? 4 : 3;
      const stepSec = 0.075;
      const flightSec = 0.18;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.024;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/edacorn_vfx_slash.webp', Math.round(hitSec * 1000), 62, orot, oy, ox, 440);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/giovani_vfx_pluma.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(90 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          rotateDeg: a.aimAngleCssDeg,
          glowColor: 'rgba(175, 95, 255, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackFx('metal_impacts/impact_purple', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 280,
            widthPx: 132,
            glowColor: 'rgba(168, 85, 247, 0.86)',
          });
        }
        cfxr.push({ prefabId: 'sword_hit_ghost_slash', x: a.ex, y: a.ey + spreadY, scale: 0.34 * eFit, hueShiftDeg: 95, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('arcane_magic/arcane_violet', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 175,
        glowColor: 'rgba(168, 85, 247, 0.9)',
      });
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: finalHit });
      break;
    }

    case 'giovani_treta': {
      const count = tier === 3 ? 5 : tier === 2 ? 3 : 2;
      const stepSec = 0.085;
      const flightSec = 0.20;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 450);
        }

        sprites.push({
          kind: 'projectile',
          src: '/assets/combat/giovani_vfx_naipe.webp',
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          widthPx: Math.round(86 * hFit),
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          spinDeg: 720,
          arcPx: (i % 2 === 0 ? -1 : 1) * 30,
          glowColor: 'rgba(195, 110, 255, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackImpact('sakuga/dark_impact_01', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 320,
            widthPx: 145,
            glowColor: '#c084fc',
          });
        }
        cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('sparkles_pack/sparkles_purple', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 380,
        widthPx: 175,
        glowColor: 'rgba(192, 132, 252, 0.9)',
      });
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: finalHit });
      break;
    }

    case 'giovani_tomo': {
      const launchSec = 0.08;
      const travelSec = 0.24;
      const hitSec = launchSec + travelSec;
      addOno('/assets/combat/prometeo_vfx_boom.webp', Math.round(hitSec * 1000), 92, -8);

      addPackProjectile('sakuga/dark_projectile_01', {
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(travelSec * 1000),
        widthPx: 118,
        arcPx: -34,
        glowColor: 'rgba(168, 85, 247, 0.95)',
      });
      addPackFx('spell_anim/fire_purple', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(hitSec * 1000),
        durationMs: 480,
        widthPx: 195,
        glowColor: 'rgba(168, 85, 247, 0.95)',
      });
      addPackImpact('sakuga/dark_impact_02', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round((hitSec + 0.03) * 1000),
        durationMs: 440,
        widthPx: 195,
        glowColor: '#a855f7',
      });
      cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: hitSec });
      cfxr.push({ prefabId: 'skull_fire_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, hueShiftDeg: 75, delaySec: hitSec + 0.02 });
      if (tier >= 2) {
        addPackFx('sakuga/dark_aura_01', {
          x: a.ex,
          y: a.ey,
          delayMs: Math.round((hitSec + 0.06) * 1000),
          durationMs: 460,
          widthPx: 205,
          glowColor: 'rgba(147, 51, 234, 0.92)',
        });
      }
      if (tier === 3) {
        addOno('/assets/combat/giovani_vfx_zap.webp', Math.round((hitSec + 0.14) * 1000), 86, 12, -0.26, 0.08, 540);
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.64 * eFit, delaySec: hitSec + 0.14 });
      }
      break;
    }

    // =========================================================================
    // 16. ROXANNE — BARDA DE LA LIRA Y EL RAPIER
    // =========================================================================

    case 'roxanne_inspiracion': {
      addPackFx('music_magic/wave_pink', {
        x: a.hx,
        y: a.hy,
        delayMs: 25,
        durationMs: 480,
        widthPx: 175,
        glowColor: 'rgba(244, 114, 182, 0.92)',
      });
      addPackFx('charm_hearts/pink_hearts', {
        x: a.hx,
        y: a.hy - 0.03,
        delayMs: 65,
        durationMs: 480,
        widthPx: 155,
        glowColor: 'rgba(244, 63, 94, 0.88)',
      });
      if (tier >= 2) {
        addPackFx('light_magic/charm_rose', {
          x: a.hx,
          y: a.hy,
          delayMs: 110,
          durationMs: 440,
          widthPx: 165,
          glowColor: 'rgba(251, 113, 133, 0.92)',
        });
      }
      cfxr.push({ prefabId: 'hit_petals', x: a.hx, y: a.hy, scale: 0.44 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_c_pink', x: a.hx, y: a.hy, scale: 0.40 * hFit, delaySec: 0.06 });
      break;
    }

    case 'roxanne_velada': {
      addOno('/assets/combat/roxanne_vfx_tshk.webp', 140, 82, -10);
      addPackFx('arcane_magic/arcane_pink', {
        x: a.ex,
        y: a.ey,
        delayMs: 45,
        durationMs: 440,
        widthPx: 185,
        glowColor: 'rgba(244, 114, 182, 0.88)',
      });
      addPackFx('charm_hearts/pink_hearts', {
        x: a.ex,
        y: a.ey - 0.03,
        delayMs: 110,
        durationMs: 420,
        widthPx: 162,
        glowColor: 'rgba(251, 113, 133, 0.88)',
      });
      cfxr.push({ prefabId: 'hit_petals', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.06 });
      cfxr.push({ prefabId: 'hit_magic_stars_pink', x: a.ex, y: a.ey, scale: 0.42 * eFit, delaySec: 0.09 });
      if (tier >= 2) {
        cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.enemyFeetY, scale: 0.46 * eFit, hueShiftDeg: 35, delaySec: 0.16 });
      }
      break;
    }

    case 'roxanne_estocada': {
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
        if (i === 0 || i === thrusts - 1) {
          addOno('/assets/combat/roxanne_vfx_tshk.webp', Math.round(hitSec * 1000), 68, orot, oy, ox, 440);
        }

        addPackSlash(i % 2 === 0 ? 'sakuga/wind_slash_pink' : 'slash_col/thrust_pink', {
          delayMs: startMs,
          durationMs: 215,
          widthPx: 248 + i * 8,
          rotateDeg: rot,
          dx,
          dy,
          flipX: fx,
          flipY: fy,
          glowColor: '#f472b6',
          sweepMode: i % 2 === 0 ? 'arc-ccw' : 'arc-cw',
        });
        cfxr.push({ prefabId: i % 2 === 0 ? 'sword_hit_light_slash' : 'sword_hit_light_cross', x: a.ex, y: a.ey, scale: 0.40 * eFit, delaySec: hitSec });
        if (i % 2 === 0) {
          cfxr.push({ prefabId: 'hit_petals', x: a.ex, y: a.ey, scale: 0.34 * eFit, delaySec: hitSec + 0.01 });
        }
      }
      if (tier === 3) {
        addPackImpact('sakuga/wind_impact_01', {
          x: a.ex,
          y: a.ey,
          delayMs: 20 + (thrusts - 1) * stepMs + 80,
          durationMs: 360,
          widthPx: 175,
          glowColor: '#fb7185',
        });
      }
      break;
    }

    // =========================================================================
    // 17. BARLED — BARDO FEÉRICO DEL LAÚD
    // =========================================================================

    case 'barled_inspiracion': {
      addPackFx('music_magic/wave_classic', {
        x: a.hx,
        y: a.hy,
        delayMs: 25,
        durationMs: 440,
        widthPx: 168,
        glowColor: 'rgba(74, 222, 128, 0.86)',
      });
      addPackFx('sparkles_pack/sparkles_green', {
        x: a.hx,
        y: a.hy,
        delayMs: 95,
        durationMs: 400,
        widthPx: 155,
        glowColor: 'rgba(134, 239, 172, 0.86)',
      });
      cfxr.push({ prefabId: 'hit_leaves_a', x: a.hx, y: a.hy, scale: 0.40 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.36 * hFit, delaySec: 0.05 });
      break;
    }

    case 'barled_fuego_feerico': {
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      const stepSec = 0.09;
      const flightSec = 0.21;
      for (let i = 0; i < count; i++) {
        const launchSec = 0.03 + i * stepSec;
        const spreadY = (i - (count - 1) / 2) * 0.026;
        const hitSec = launchSec + flightSec;
        const [ox, oy, orot] = ONO_SCATTER[i % ONO_SCATTER.length];
        if (i === 0 || i === count - 1) {
          addOno('/assets/combat/giovani_vfx_zap.webp', Math.round(hitSec * 1000), 66, orot, oy, ox, 450);
        }

        addPackProjectile('spell_anim/fire_green', {
          fromX: a.handX,
          fromY: a.handY + spreadY,
          toX: a.ex,
          toY: a.ey + spreadY,
          delayMs: Math.round(launchSec * 1000),
          durationMs: Math.round(flightSec * 1000),
          widthPx: 86,
          arcPx: -26,
          glowColor: 'rgba(52, 211, 153, 0.88)',
        });
        if (i % 2 === 0 || i === count - 1) {
          addPackFx('nature_magic/thorns_bloom', {
            x: a.ex,
            y: a.ey + spreadY,
            delayMs: Math.round(hitSec * 1000),
            durationMs: 340,
            widthPx: 145,
            glowColor: 'rgba(74, 222, 128, 0.85)',
          });
        }
        cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.ex, y: a.ey + spreadY, scale: 0.36 * eFit, delaySec: hitSec });
      }
      const finalHit = 0.03 + (count - 1) * stepSec + flightSec;
      addPackFx('nature_magic/fey_sprout', {
        x: a.ex,
        y: a.ey,
        delayMs: Math.round(finalHit * 1000),
        durationMs: 400,
        widthPx: 175,
        glowColor: 'rgba(74, 222, 128, 0.88)',
      });
      cfxr.push({ prefabId: 'fire_explosion_rainbow', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: finalHit });
      break;
    }

    case 'barled_curacion': {
      addPackFx('water_magic/heal_mist_03', {
        x: a.hx,
        y: a.hy,
        delayMs: 25,
        durationMs: 440,
        widthPx: 158,
        glowColor: 'rgba(52, 211, 153, 0.86)',
      });
      addPackFx('music_magic/wave_gold', {
        x: a.hx,
        y: a.hy - 0.02,
        delayMs: 95,
        durationMs: 400,
        widthPx: 152,
        glowColor: 'rgba(250, 204, 21, 0.84)',
      });
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.38 * hFit, hueShiftDeg: 75, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_leaves_b', x: a.hx, y: a.hy - 0.02, scale: 0.38 * hFit, delaySec: 0.07 });
      break;
    }

    // =========================================================================
    // 18. ARLEM DÍAZ — BARDO TROVADOR (Gold Music Crescendo, Healing & Solar Rapier)
    // =========================================================================

    case 'arlem_rankup':
    case 'arlem_ult': {
      addPackFx('music_magic/wave_gold', {
        x: a.hx,
        y: a.hy,
        delayMs: 20,
        durationMs: 440,
        widthPx: 168,
        glowColor: 'rgba(251, 191, 36, 0.88)',
      });
      addPackFx('wings_magic/wings_radiant', {
        x: a.hx,
        y: a.hy - 0.03,
        delayMs: 70,
        durationMs: 440,
        widthPx: 175,
        glowColor: 'rgba(253, 224, 71, 0.9)',
      });
      cfxr.push({ prefabId: 'sky_rays', x: a.heroFeetX, y: a.heroFeetY, scale: 0.40 * hFit, delaySec: 0.03 });
      cfxr.push({ prefabId: 'hit_light_fireworks', x: a.hx, y: a.hy - 0.02, scale: 0.42 * hFit, delaySec: 0.08 });
      break;
    }

    case 'arlem_curacion':
    case 'arlem_s2': {
      addPackFx('water_magic/heal_mist_03', {
        x: a.hx,
        y: a.hy,
        delayMs: 20,
        durationMs: 440,
        widthPx: 164,
        glowColor: 'rgba(103, 232, 249, 0.86)',
      });
      addPackFx('spell_anim/flash_heal', {
        x: a.hx,
        y: a.hy - 0.02,
        delayMs: 75,
        durationMs: 420,
        widthPx: 158,
        glowColor: 'rgba(74, 222, 128, 0.86)',
      });
      cfxr.push({ prefabId: 'resurrection_light', x: a.heroFeetX, y: a.heroFeetY, scale: 0.40 * hFit, delaySec: 0.03 });
      break;
    }

    case 'arlem_fuego':
    case 'arlem_s1': {
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 100, 90, -14);
      addPackSlash('slash_col/thrust_solar', {
        delayMs: 20,
        durationMs: 245,
        widthPx: 270,
        rotateDeg: -26,
        dx: -0.02,
        dy: -0.02,
        glowColor: '#f59e0b',
        sweepMode: 'arc-ccw',
      });
      addPackFx('music_magic/wave_fire', {
        x: a.ex,
        y: a.ey,
        delayMs: 90,
        durationMs: 360,
        widthPx: 165,
        glowColor: 'rgba(251, 146, 60, 0.92)',
      });
      cfxr.push({ prefabId: 'sword_hit_fire_slash', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.09 });
      cfxr.push({ prefabId: 'hit_fire_a', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.09 });

      if (tier >= 2) {
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 290, 86, 14, -0.14, 0.09, 500);
        addPackSlash('weapon_slash/slash1_fire', {
          delayMs: 215,
          durationMs: 245,
          widthPx: 278,
          rotateDeg: 28,
          dx: 0.02,
          dy: 0.01,
          flipX: true,
          glowColor: '#fb923c',
          sweepMode: 'arc-cw',
        });
        cfxr.push({ prefabId: 'sword_hit_fire_cross', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0.29 });
        cfxr.push({ prefabId: 'fire_explosion_a', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.30 });
      }
      if (tier === 3) {
        addOno('/assets/combat/prometeo_vfx_boom.webp', 485, 96, -6, -0.27, -0.02, 580);
        addPackSlash('weapon_slash/slash2_fire', {
          delayMs: 410,
          durationMs: 265,
          widthPx: 296,
          rotateDeg: -6,
          dx: 0,
          dy: 0.01,
          flipY: true,
          glowColor: '#ef4444',
          sweepMode: 'arc-ccw',
        });
        addPackFx('expl1/blast_orange', {
          x: a.ex,
          y: a.ey,
          delayMs: 470,
          durationMs: 420,
          widthPx: 195,
          glowColor: 'rgba(249, 115, 22, 0.95)',
        });
        cfxr.push({ prefabId: 'wave_explosion_red', x: a.ex, y: a.enemyFeetY, scale: 0.56 * eFit, delaySec: 0.48 });
      }
      break;
    }

    // =========================================================================
    // 19. LEGACY / ARCHETYPE / COMPANION SKILLS (Full External Pack Coverage!)
    // =========================================================================

    case 'martillo_titan': {
      addOno('/assets/combat/magordito_vfx_bonk.webp', 120, 92, -8);
      addPackFx('sakuga/rock_column_01', { x: a.enemyFeetX, y: a.ey, delayMs: 65, durationMs: 460, widthPx: 205 });
      addPackImpact('sakuga/rock_impact_01', { x: a.ex, y: a.ey, delayMs: 95, durationMs: 420, widthPx: 195, glowColor: '#f59e0b' });
      cfxr.push({ prefabId: 'explosion_quick', x: a.ex, y: a.enemyFeetY, scale: 0.54 * eFit, delaySec: 0.09 });
      break;
    }

    case 'estocada_sombra': {
      addOno('/assets/combat/edacorn_vfx_slash.webp', 95, 86, -12);
      addPackSlash('sakuga/dark_slash_01', { delayMs: 20, durationMs: 245, widthPx: 268, rotateDeg: -22, glowColor: '#a855f7' });
      addPackImpact('sakuga/dark_impact_01', { x: a.ex, y: a.ey, delayMs: 100, durationMs: 360, widthPx: 168, glowColor: '#a855f7' });
      cfxr.push({ prefabId: 'sword_hit_ghost_slash', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.1 });
      break;
    }

    case 'lanza_glacial': {
      addOno('/assets/combat/perseo_ono_crack.webp', 140, 86, -10);
      addPackProjectile('sakuga/ice_projectile_01', { fromX: a.handX, fromY: a.handY, toX: a.ex, toY: a.ey, delayMs: 25, durationMs: 185, widthPx: 105, glowColor: '#38bdf8' });
      addPackImpact('cryo_pack/icicle_shards', { x: a.ex, y: a.ey, delayMs: 200, durationMs: 380, widthPx: 175, glowColor: '#7dd3fc' });
      cfxr.push({ prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.20 });
      break;
    }

    case 'estallido_sonico': {
      addOno('/assets/combat/guardia_ono_roar.webp', 120, 92, -6);
      addPackFx('music_magic/wave_purple', { x: a.ex, y: a.ey, delayMs: 55, durationMs: 440, widthPx: 205, glowColor: 'rgba(168, 85, 247, 0.92)' });
      addPackImpact('sakuga/thunder_impact_02', { x: a.ex, y: a.ey, delayMs: 95, durationMs: 400, widthPx: 185, glowColor: '#38bdf8' });
      cfxr.push({ prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.10 });
      break;
    }

    case 'chispa_sagrada': {
      addOno('/assets/combat/giovani_vfx_zap.webp', 110, 80, -8);
      addPackImpact('light_magic/holy_burst', { x: a.ex, y: a.ey, delayMs: 75, durationMs: 400, widthPx: 175, glowColor: '#fde047' });
      addPackFx('sparkles_pack/sparkles_gold', { x: a.ex, y: a.ey, delayMs: 110, durationMs: 400, widthPx: 165 });
      cfxr.push({ prefabId: 'hit_light_b', x: a.ex, y: a.ey, scale: 0.46 * eFit, delaySec: 0.08 });
      break;
    }

    case 'pulso_mental': {
      addOno('/assets/combat/giovani_vfx_zap.webp', 120, 82, 10);
      addPackFx('arcane_magic/arcane_pink', { x: a.ex, y: a.ey, delayMs: 55, durationMs: 440, widthPx: 185, glowColor: 'rgba(232, 121, 249, 0.92)' });
      addPackImpact('cosmic_magic/astral_orb', { x: a.ex, y: a.ey, delayMs: 95, durationMs: 380, widthPx: 168, glowColor: '#e879f9', sweepMode: 'orb' });
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.48 * eFit, delaySec: 0.10 });
      break;
    }

    case 'araknoide_claw':
    case 'araknoide_silk':
    case 'araknoide_death': {
      addOno('/assets/combat/edacorn_vfx_slash.webp', 95, 84, -12);
      addPackSlash('weapon_slash/slash1_crimson', { delayMs: 20, durationMs: 225, widthPx: 245, rotateDeg: -24, glowColor: '#ef4444' });
      addPackFx('blood_fx/blood_hit_05', { x: a.ex, y: a.ey, delayMs: 85, durationMs: 320, widthPx: 155 });
      cfxr.push({ prefabId: 'blood_directional', x: a.ex, y: a.ey, scale: 0.28 * eFit, delaySec: 0.09 });
      break;
    }

    case 'medusa_electric':
    case 'medusa_sting': {
      addOno('/assets/combat/raxxar_vfx_zap.webp', 105, 84, -8);
      addPackFx('sakuga/thunder_strike_02', { x: a.ex, y: a.ey - 0.02, delayMs: 35, durationMs: 400, widthPx: 185, glowColor: 'rgba(56, 189, 248, 0.95)' });
      addPackImpact('sakuga/poison_impact_01', { x: a.ex, y: a.ey, delayMs: 110, durationMs: 360, widthPx: 160, glowColor: '#34d399' });
      cfxr.push({ prefabId: 'lightning_impact', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.10 });
      break;
    }

    default: {
      // Safe generic anime impact if an unmapped custom skill fires
      addPackSlash('weapon_slash/slash1_classic', { delayMs: 20, durationMs: 230, widthPx: 245, rotateDeg: -20 });
      addPackFx('expl2/burst_comic', { x: a.ex, y: a.ey, delayMs: 90, durationMs: 340, widthPx: 155 });
      cfxr.push({ prefabId: 'sparks_hit_omni', x: a.ex, y: a.ey, scale: 0.36 * eFit, delaySec: 0.09 });
      break;
    }
  }

  return declutterHeroVfxBundle({ cfxr, sprites }, tier);
}

/**
 * Uses ONLY the curated anime VFX packs from Nueva carpeta (18) (`sprites`) with ZERO old CFXR
 * particle bursts (`cfxr: []`), and enforces a strict, clean Prometeo-style visual budget:
 * - Zero overlapping explosions/impacts/auras: `impact`, `orb`, and `drop` share a single 160ms beat lane
 *   and are capped to 2 bursts (T1/T2) or 3 bursts (T3) per attack.
 * - Keeps sequential melee slashes (`slash`), beams (`beam`), muzzle flashes (`muzzle`), and
 *   onomatopoeias (`ono`) crisp and readable.
 * - Keeps projectile volleys clean (max 2/3/4 by tier; gun bullets remain uncapped for multi-shot feel).
 */
function declutterHeroVfxBundle(bundle: HeroSkillVfxBundle, tier: 1 | 2 | 3): HeroSkillVfxBundle {
  const { sprites } = bundle;

  const keptDirect: HeroSpriteCue[] = [];
  const projectiles: HeroSpriteCue[] = [];
  const slashes: HeroSpriteCue[] = [];
  const stationaryBursts: HeroSpriteCue[] = [];

  for (const cue of sprites) {
    if (cue.kind === 'ono' || cue.kind === 'muzzle' || cue.kind === 'beam') {
      keptDirect.push(cue);
    } else if (cue.kind === 'projectile') {
      projectiles.push(cue);
    } else if (cue.kind === 'slash') {
      slashes.push(cue);
    } else {
      // 'impact' | 'orb' | 'drop' (addPackImpact + addPackFx)
      stationaryBursts.push(cue);
    }
  }

  // 1. Keep projectile volleys clean & readable (like Prometeo's 1/2/3 Fire Bolts)
  projectiles.sort((a, b) => a.delayMs - b.delayMs);
  const isGunBullet = projectiles.some((p) => p.src.includes('bullet'));
  const maxProj = isGunBullet ? projectiles.length : tier === 3 ? 4 : tier === 2 ? 3 : 2;
  let keptProj = projectiles;
  if (projectiles.length > maxProj) {
    keptProj = [];
    for (let i = 0; i < maxProj; i++) {
      const idx = Math.round((i * (projectiles.length - 1)) / Math.max(1, maxProj - 1));
      keptProj.push(projectiles[idx]);
    }
  }

  // 2. Keep melee slashes non-overlapping (at most 1 slash per 150ms beat)
  slashes.sort((a, b) => a.delayMs - b.delayMs);
  const keptSlashes: HeroSpriteCue[] = [];
  let lastSlashMs = -999;
  for (const sl of slashes) {
    if (sl.delayMs - lastSlashMs >= 150) {
      keptSlashes.push(sl);
      lastSlashMs = sl.delayMs;
    }
  }

  // 3. Unify ALL stationary bursts (impact + orb + drop) into 1 clean effect per 170ms beat
  //    and skip noisy early hand-cast auras when the skill already launches a projectile or slash.
  const hasPrimaryAction = keptProj.length > 0 || keptSlashes.length > 0;
  const beatBest = new Map<number, HeroSpriteCue>();
  for (const b of stationaryBursts) {
    if (hasPrimaryAction && b.fromX < 0.45 && b.delayMs < 70) {
      continue;
    }
    const beat = Math.round(b.delayMs / 170);
    const prev = beatBest.get(beat);
    if (!prev || b.widthPx > prev.widthPx) {
      beatBest.set(beat, b);
    }
  }

  const maxBursts = tier === 3 ? 3 : 2;
  const sortedBursts = Array.from(beatBest.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, cue]) => cue);

  let keptBursts: HeroSpriteCue[];
  if (sortedBursts.length <= maxBursts) {
    keptBursts = sortedBursts;
  } else {
    keptBursts = [];
    for (let i = 0; i < maxBursts; i++) {
      const idx = Math.round((i * (sortedBursts.length - 1)) / Math.max(1, maxBursts - 1));
      keptBursts.push(sortedBursts[idx]);
    }
  }

  const allSprites = [...keptDirect, ...keptProj, ...keptSlashes, ...keptBursts].sort(
    (a, b) => a.delayMs - b.delayMs,
  );

  return {
    cfxr: [],
    sprites: allSprites,
  };
}

/**
 * Perseo's 5-Stack Glacial Shatter Detonation (260% ATQ AoE/Single-Target Ice Burst)
 */
export function buildPerseoDetonationSpawns(enemyFrame?: EnemyVfxFrame): JmoSpawnOptions[] {
  const a = getAnchors(undefined, enemyFrame, 'perseo_bola_hielo');
  const eFit = a.eScale * 1.1;
  return [
    { prefabId: 'wave_explosion_blue', x: a.ex, y: a.ey, scale: 0.54 * eFit, delaySec: 0 },
    { prefabId: 'hit_ice_debris', x: a.ex, y: a.ey, scale: 0.50 * eFit, delaySec: 0.03 },
  ];
}
