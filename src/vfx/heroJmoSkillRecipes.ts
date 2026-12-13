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
  /** Optional multi-frame flipbook textures for animated fire/ice/energy orbs in WebGL2 GPU shader */
  frames?: string[];
  /** Flipbook FPS (default 14) */
  frameFps?: number;
  /** Start normalized X (0..1) */
  fromX: number;
  /** Start normalized Y (0..1) */
  fromY: number;
  /** End normalized X (0..1) for projectile/beam/drop/orb */
  toX?: number;
  /** End normalized Y (0..1) for projectile/beam/drop/orb */
  toY?: number;
  /** Calibrated base width in reference px (at 380px arena height, automatically scaled to actual container & character!) */
  widthPx: number;
  /** Delay before appearing (ms) */
  delayMs: number;
  /** Animation duration (ms) */
  durationMs: number;
  /** Extra rotation offset (deg) added to flight aim angle (or static rotation for impact/ono) */
  rotateDeg?: number;
  /** Horizontal flip (true flips left-pointing art to point cleanly RIGHT toward enemy!) */
  flipX?: boolean;
  /** Vertical flip (true mirrors top<->bottom so curved arcs match downward vs upward swings) */
  flipY?: boolean;
  /** Spin degrees during flight (for orbs, cards) */
  spinDeg?: number;
  /** Parabolic arc lift in reference px (negative lifts upward) */
  arcPx?: number;
  /** Optional glow drop-shadow color */
  glowColor?: string;
  /** Optional blend mode */
  blend?: 'normal' | 'screen';
  /** Progressive VFX-style reveal & dissolve mode (no instant pop on/off!) */
  sweepMode?: 'arc-ccw' | 'arc-cw' | 'linear' | 'radial' | 'orb';
  /** Conic start angle (deg, 0 = 12 o'clock) for arc-ccw / arc-cw sweeps */
  sweepStartDeg?: number;
  /** Total angular span (deg) of the arc from start tip -> far cutting tip */
  sweepSpanDeg?: number;
  /** Conic/radial center X (%) inside the sprite */
  sweepCxPct?: number;
  /** Conic/radial center Y (%) inside the sprite */
  sweepCyPct?: number;
  /** Linear sweep angle (deg, 90 = left -> right) */
  sweepDirDeg?: number;
  /** Charge-up fraction at start anchor before flying (for GPU 'orb' mode) */
  chargeFrac?: number;
  /** Parabolic flight lift in Unity world units (matches addCfxrProj arcY 1:1) */
  arcWorldY?: number;
}

/** All melee weapon trails with 3-frame animated elemental flipbooks (_a1/_a2/_a3.webp) */
const ANIMATED_MELEE_TRAIL_BASES: string[] = [
  'kairon_vfx_tajo_acero',
  'kairon_vfx_tajo_s2',
  'arlem_vfx_estocada_t1',
  'arlem_vfx_estocada_t2',
  'arlem_vfx_estocada_t3',
  'arlem_vfx_estocada_gold',
  'arlem_vfx_estocada_t3_gold',
  'arlem_vfx_tajo_solar',
  'midas_vfx_espada_aurea',
  'midas_vfx_espada_s2',
  'chispo_vfx_dagas',
  'pepe_vfx_hachazo_t1',
  'pepe_vfx_hachazo_t2',
  'pepe_vfx_hachazo_t3',
  'pepe_vfx_remo_t1',
  'pepe_vfx_remo_t2',
  'pepe_vfx_remo_t3',
  'edacorn_vfx_corte_veneno',
  'edacorn_vfx_corte_s2',
  'durnik_vfx_martillo',
  'prometeo_vfx_tajo_verde',
  'prometeo_vfx_tajo_s2',
  'raxxar_vfx_tajo',
  'raxxar_vfx_tajo_s2',
  'perseo_vfx_ice_slash',
  'perseo_vfx_ice_s2',
  'roxanne_vfx_estocada',
  'stariax_vfx_slash',
  'stariax_vfx_pirueta',
  'enemy_vfx_ebony_sword',
  'enemy_vfx_claw_slash',
];

const MELEE_TRAIL_FRAMES: Record<string, string[]> = Object.fromEntries(
  ANIMATED_MELEE_TRAIL_BASES.map((base) => [
    `/assets/combat/${base}.webp`,
    [
      `/assets/combat/${base}_a1.webp`,
      `/assets/combat/${base}_a2.webp`,
      `/assets/combat/${base}_a3.webp`,
    ],
  ])
);

/** Prewarm list so every GPU-shaded melee weapon trail & flipbook frame is decoded before frame 0 */
export const ALL_WEAPON_TRAIL_SPRITES: string[] = [
  ...ANIMATED_MELEE_TRAIL_BASES.flatMap((base) => [
    `/assets/combat/${base}_a1.webp`,
    `/assets/combat/${base}_a2.webp`,
    `/assets/combat/${base}_a3.webp`,
  ]),
  '/assets/combat/prometeo_vfx_bola.webp',
  '/assets/combat/prometeo_vfx_bola_f2.webp',
  '/assets/combat/prometeo_vfx_bola_f3.webp',
  '/assets/combat/perseo_vfx_bola_hielo_f1.webp',
  '/assets/combat/perseo_vfx_bola_hielo_f2.webp',
  '/assets/combat/perseo_vfx_bola_hielo_f3.webp',
  '/assets/combat/barled_vfx_bola_feerica_f1.webp',
  '/assets/combat/barled_vfx_bola_feerica_f2.webp',
  '/assets/combat/barled_vfx_bola_feerica_f3.webp',
  '/assets/combat/lymeir_vfx_bola_tricolor_f1.webp',
  '/assets/combat/lymeir_vfx_bola_tricolor_f2.webp',
  '/assets/combat/lymeir_vfx_bola_tricolor_f3.webp',
  '/assets/combat/giovani_vfx_bola_oscura_f1.webp',
  '/assets/combat/giovani_vfx_bola_oscura_f2.webp',
  '/assets/combat/giovani_vfx_bola_oscura_f3.webp',
  '/assets/combat/stariax_vfx_bola_veneno_f1.webp',
  '/assets/combat/stariax_vfx_bola_veneno_f2.webp',
  '/assets/combat/stariax_vfx_bola_veneno_f3.webp',
  '/assets/combat/smurph_vfx_rayo.webp',
  '/assets/combat/stariax_vfx_saliva.webp',
  '/assets/combat/magordito_vfx_impacto_aqua.webp',
  '/assets/combat/magordito_vfx_impacto_aqua_t2.webp',
  '/assets/combat/magordito_vfx_impacto_aqua_t3.webp',
];

export interface HeroSkillVfxBundle {
  cfxr: JmoSpawnOptions[];
  sprites: HeroSpriteCue[];
}

/**
 * Exact normalized (u, v) launch origin measured directly on each hero's actual combat
 * _cast / _attack sprite (0..1 left->right, 0..1 top->bottom) so every fireball, iceball,
 * bullet, lantern bolt, dragon breath or venom orb emerges straight from the real hand,
 * raised orb, claw, mouth, lute, lantern, grimoire, tome or gun barrel!
 */
const HERO_SKILL_LAUNCH_UV: Record<string, [number, number]> = {
  // Prometeo (cupped flaming hands in prometeo_cast.webp)
  prometeo_bola_fuego: [0.78, 0.25],
  llamarada_infernal: [0.78, 0.25],
  prometeo_fire_bolt: [0.78, 0.25],
  // Perseo (raised glowing left hand in perseo_cast.webp)
  perseo_bola_hielo: [0.84, 0.13],
  perseo_proyectil_hielo: [0.84, 0.15],
  // Smurph Draco (outstretched glowing dragon claw & dragon snout in smurph_cast.webp)
  smurph_bolas_fuego: [0.8, 0.31],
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
  // Kairon (revolver barrels in kairon_attack_dual.webp)
  kairon_disparo_dual: [0.78, 0.16],
  kairon_tiro_doble: [0.78, 0.16],
  // Mongraal (heavy revolver barrel in mongraal_attack.webp)
  mongraal_tiro_normal: [0.94, 0.22],
  mongraal_cargar_y_disparar: [0.94, 0.22],
  // Magordito (pointing armored gauntlet in magordito_cast_rayo.webp)
  rayo_necrotico: [0.76, 0.2],
  drenar_maldiciones: [0.76, 0.2],
};

/**
 * Calibrated anchors and character-fitted scales so BOTH Unity CFXR prefabs AND bespoke
 * comic sprites stay locked to the actual Hero & Enemy silhouette sizes across normal mobs
 * and giant bosses (0.30x..1.45x).
 */
function getAnchors(heroFrame?: HeroVfxFrame, enemyFrame?: EnemyVfxFrame, skillType?: string) {
  const hf = heroFrame ?? DEFAULT_HERO_FRAME;
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;

  // Tightly clamped character fit multipliers so VFX never explode over the whole screen or vanish on bosses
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
  const enemyFeetY = Math.min(0.9, ef.y + (ef.height ?? 0.46) * 0.43);

  const aimAngleUnityDeg = (Math.atan2(-(ey - handY), ex - handX) * 180) / Math.PI;
  const aimAngleCssDeg = (Math.atan2(ey - handY, ex - handX) * 180) / Math.PI;

  return {
    hx, hy, handX, handY, heroFeetX, heroFeetY,
    ex, ey, headX, headY, enemyFeetX, enemyFeetY,
    hScale, eScale, aimAngleUnityDeg, aimAngleCssDeg,
  };
}

/**
 * 4-Phase AAA Hero VFX Choreography (Cast -> Delivery -> Impact -> Aftermath):
 * Combines 5-8 real Unity JMO Cartoon FX Remaster Prefabs (recolored via HSV hue-shift)
 * with character-proportioned bespoke comic attack sprites (bullets, spears, bolts,
 * blades, feathers, cards, popups) in 100% verified Left -> Right orientation!
 */
export function buildHeroJmoSkillBundle(ctx: SkillVfxContext): HeroSkillVfxBundle {
  const { skillType, tier, heroFrame, enemyFrame } = ctx;
  const a = getAnchors(heroFrame, enemyFrame, skillType);

  // Subtle, controlled Tier scale progression (never bloats sprites beyond the character silhouette)
  const tierMul = tier === 3 ? 1.14 : tier === 2 ? 1.07 : 1.0;
  const hFit = a.hScale * tierMul;
  const eFit = a.eScale * tierMul;

  const cfxr: JmoSpawnOptions[] = [];
  const sprites: HeroSpriteCue[] = [];

  // ---------------------------------------------------------------------------
  // CALIBRATED UNITY PREFAB HELPERS (scales matched to measured Unity radii!)
  // ---------------------------------------------------------------------------

  /**
   * Subtle crisp impact sparkle (replaces CFXR Flash which created blown-out 5-lobe white blobs!).
   * Uses a tiny, fast, non-obscuring sparks burst offset cleanly behind the impact point.
   */
  const addHitFlash = (delaySec: number, scaleMul = 1.0, extra: Partial<JmoSpawnOptions> = {}) => {
    cfxr.push({
      prefabId: 'sparks_hit_omni',
      x: a.ex + 0.02,
      y: a.ey,
      scale: 0.26 * eFit * scaleMul,
      delaySec,
      maxLifeSec: 0.65,
      ...extra,
    });
  };

  /** Speed/action shock lines at hero or enemy (kept sleek and subtle so center stays crisp) */
  const addLinesPoof = (at: 'hero' | 'enemy', delaySec: number, scaleMul = 1.0, extra: Partial<JmoSpawnOptions> = {}) => {
    cfxr.push({
      prefabId: 'lines_poof',
      x: at === 'hero' ? a.handX : a.ex,
      y: at === 'hero' ? a.handY : a.ey,
      scale: 0.32 * (at === 'hero' ? hFit : eFit) * scaleMul,
      delaySec,
      maxLifeSec: 0.7,
      ...extra,
    });
  };

  /** Arcane cast portal right at hero's hand (cleanly separated on the hero side) */
  const addCastPortal = (delaySec: number, scaleMul = 1.0, extra: Partial<JmoSpawnOptions> = {}) => {
    cfxr.push({
      prefabId: 'portal',
      x: a.handX,
      y: a.handY,
      scale: 0.17 * hFit * scaleMul,
      eulerDeg: [0, 35, 0],
      delaySec,
      stopEmissionAfterSec: 0.22,
      maxLifeSec: 0.75,
      ...extra,
    });
  };

  /**
   * Lean, cohesive 2-beat impact on ENEMIGO (only the right prefabs, same elemental family):
   *  Beat 1 (t):      Crisp focal impact starburst / hit prefab
   *  Beat 2 (t+0.06): Optional cohesive ring OR lingering thematic residue (never over-stacked!)
   */
  const addMagorditoImpact = (opts: {
    delaySec: number;
    corePrefab: string;
    ringPrefab?: string;
    auraPrefab?: string;
    accentPrefab?: string;
    hueShiftDeg?: number;
    auraHueShiftDeg?: number;
    satMul?: number;
    scaleMul?: number;
  }) => {
    const sc = opts.scaleMul ?? 1.0;
    const baseColor =
      opts.hueShiftDeg !== undefined
        ? { hueShiftDeg: opts.hueShiftDeg, ...(opts.satMul ? { satMul: opts.satMul } : {}) }
        : {};
    const auraHue = opts.auraHueShiftDeg ?? opts.hueShiftDeg;
    const auraColor =
      auraHue !== undefined
        ? { hueShiftDeg: auraHue, ...(opts.satMul ? { satMul: opts.satMul } : {}) }
        : {};
    cfxr.push({
      prefabId: opts.corePrefab,
      x: a.ex,
      y: a.ey,
      scale: 0.48 * eFit * sc,
      delaySec: opts.delaySec,
      maxLifeSec: 1.3,
      ...baseColor,
    });
    if (opts.ringPrefab) {
      cfxr.push({
        prefabId: opts.ringPrefab,
        x: a.ex,
        y: a.ey,
        scale: 0.36 * eFit * sc,
        delaySec: opts.delaySec + 0.05,
        maxLifeSec: 1.4,
        ...baseColor,
      });
    } else if (opts.auraPrefab) {
      cfxr.push({
        prefabId: opts.auraPrefab,
        x: a.ex,
        y: a.ey,
        scale: 0.3 * eFit * sc,
        delaySec: opts.delaySec + 0.06,
        stopEmissionAfterSec: 0.5,
        maxLifeSec: 1.4,
        ...auraColor,
      });
    }
    if (opts.accentPrefab && tier >= 2) {
      cfxr.push({
        prefabId: opts.accentPrefab,
        x: a.ex,
        y: a.ey,
        scale: 0.36 * eFit * sc,
        delaySec: opts.delaySec + 0.09,
        maxLifeSec: 1.4,
        ...auraColor,
      });
    }
  };

  /** Progressive GPU-shaded melee weapon trail (3-frame elemental flipbook + 3D volumetric shading + HDR Bloom!) */
  const addSlashSprite = (
    src: string,
    opts: {
      delayMs?: number;
      durationMs?: number;
      widthPx?: number;
      fromX?: number;
      fromY?: number;
      rotateDeg?: number;
      flipX?: boolean;
      flipY?: boolean;
      spinDeg?: number;
      glowColor?: string;
      sweepMode?: HeroSpriteCue['sweepMode'];
      sweepStartDeg?: number;
      sweepSpanDeg?: number;
      sweepCxPct?: number;
      sweepCyPct?: number;
      sweepDirDeg?: number;
      frameFps?: number;
    } = {}
  ) => {
    const frames = MELEE_TRAIL_FRAMES[src];
    sprites.push({
      kind: 'slash',
      src: frames ? frames[0] : src,
      frames,
      frameFps: opts.frameFps ?? 15,
      fromX: opts.fromX ?? a.ex - 0.02,
      fromY: opts.fromY ?? a.ey,
      widthPx: opts.widthPx ?? Math.round(142 * eFit),
      delayMs: opts.delayMs ?? 0,
      durationMs: opts.durationMs ?? 560,
      rotateDeg: opts.rotateDeg ?? -8,
      flipX: opts.flipX,
      flipY: opts.flipY,
      spinDeg: opts.spinDeg,
      glowColor: opts.glowColor,
      sweepMode: opts.sweepMode ?? 'arc-ccw',
      sweepStartDeg: opts.sweepStartDeg ?? 18,
      sweepSpanDeg: opts.sweepSpanDeg ?? 295,
      sweepCxPct: opts.sweepCxPct ?? 54,
      sweepCyPct: opts.sweepCyPct ?? 38,
      sweepDirDeg: opts.sweepDirDeg ?? 135,
    });
  };

  /** Unity CFXR projectile trail traveling cleanly LEFT (heroHand) -> RIGHT (enemyBody) */
  const addCfxrProj = (
    prefabId: string,
    delaySec: number,
    durationSec: number,
    scaleMul = 1.0,
    arcY = 0,
    startDy = 0,
    extra: Partial<JmoSpawnOptions> = {}
  ) => {
    cfxr.push({
      prefabId,
      x: a.handX,
      y: a.handY + startDy,
      scale: 0.28 * hFit * scaleMul,
      eulerDeg: [0, 90, a.aimAngleUnityDeg],
      delaySec,
      travelTo: { x: a.ex, y: a.ey, durationSec, arcY, ease: 'linear' },
      stopEmissionAfterSec: durationSec + 0.03,
      maxLifeSec: durationSec + 0.85,
      ...extra,
    });
  };

  /** Bespoke hero projectile sprite sized boldly and proportionally to the hero */
  const addSpriteProj = (
    src: string,
    delayMs: number,
    durationMs: number,
    baseWidthPx: number,
    opts: Partial<HeroSpriteCue> = {}
  ) => {
    sprites.push({
      kind: 'projectile',
      src,
      fromX: a.handX,
      fromY: a.handY,
      toX: a.ex,
      toY: a.ey,
      widthPx: Math.min(188, Math.round(baseWidthPx * 1.42 * hFit)),
      delayMs,
      durationMs,
      rotateDeg: a.aimAngleCssDeg,
      ...opts,
    });
  };

  /** Ground-anchored Unity Runic Aura/Shield tightly fitted under hero's feet */
  const addHeroAura = (
    prefabId: string,
    scaleMul = 1.0,
    stopAfter = 0.85,
    extra: Partial<JmoSpawnOptions> = {}
  ) => {
    cfxr.push({
      prefabId,
      x: a.heroFeetX,
      y: a.heroFeetY,
      scale: 0.64 * hFit * scaleMul,
      eulerDeg: [38, 0, 0],
      stopEmissionAfterSec: stopAfter,
      maxLifeSec: stopAfter + 1.05,
      ...extra,
    });
  };

  /** Ground-anchored ring/shockwave tightly fitted under enemy's feet */
  const addEnemyGround = (
    prefabId: string,
    delaySec: number,
    scaleMul = 1.0,
    extra: Partial<JmoSpawnOptions> = {}
  ) => {
    cfxr.push({
      prefabId,
      x: a.enemyFeetX,
      y: a.enemyFeetY - 0.02,
      scale: 0.42 * eFit * scaleMul,
      eulerDeg: [28, 0, 0],
      delaySec,
      maxLifeSec: 1.4,
      ...extra,
    });
  };

  /** Focused Unity Muzzle Flash pointing LEFT -> RIGHT at hero's weapon barrel */
  const addMuzzle = (delaySec: number, scaleMul = 1.0, dy = 0, extra: Partial<JmoSpawnOptions> = {}) => {
    cfxr.push({
      prefabId: 'muzzle_flash',
      x: a.handX + 0.015,
      y: a.handY + dy,
      scale: 0.25 * hFit * scaleMul,
      eulerDeg: [0, 0, -90 + a.aimAngleUnityDeg],
      delaySec,
      maxLifeSec: 0.7,
      ...extra,
    });
  };

  /** Directional sparks bursting LEFT -> RIGHT cleanly behind enemy so torso stays crisp */
  const addSparksRight = (delaySec: number, scaleMul = 1.0, extra: Partial<JmoSpawnOptions> = {}) => {
    cfxr.push({
      prefabId: 'sparks_hit_dir',
      x: a.ex + 0.03,
      y: a.ey,
      scale: 0.48 * eFit * scaleMul,
      eulerDeg: [0, 0, -90 + a.aimAngleUnityDeg],
      delaySec,
      maxLifeSec: 0.9,
      ...extra,
    });
  };

  /** Bold comic onomatopoeia popup cleanly framed ABOVE enemy head (zero top/right edge clipping!) */
  const addOno = (src: string, delayMs: number, baseWidthPx = 88, rotateDeg = -9, dy = -0.21) => {
    sprites.push({
      kind: 'ono',
      src,
      fromX: Math.min(0.82, Math.max(0.18, a.ex - 0.03)),
      fromY: Math.max(0.17, Math.min(0.76, a.ey + Math.min(-0.22, dy - 0.025))),
      widthPx: Math.min(176, Math.round(baseWidthPx * 1.44 * eFit)),
      delayMs,
      durationMs: 640,
      rotateDeg,
    });
  };

  switch (skillType) {
    // =========================================================================
    // 1. KAIRON (Cohesive Ballistic Dual Pistols & Cyber-Steel Longblade)
    // =========================================================================
    case 'kairon_disparo_dual': {
      const shots = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      for (let i = 0; i < shots; i++) {
        const dSec = i * 0.11;
        const dy = i % 2 === 0 ? -0.024 : 0.02;
        addMuzzle(dSec, 0.85, dy);
        addCfxrProj('laser_orange_trail', dSec + 0.01, 0.19, 0.75, 0, dy);
        addSpriteProj('/assets/combat/kairon_vfx_bullet.webp', Math.round((dSec + 0.01) * 1000), 195, 64, {
          fromY: a.handY + dy,
          toY: a.ey + dy * 0.6,
          glowColor: '#f59e0b',
        });
      }
      addMagorditoImpact({
        delaySec: 0.19,
        corePrefab: 'laser_orange_impact',
        accentPrefab: 'sparks_hit_omni',
      });
      addOno('/assets/combat/kairon_vfx_bang.webp', 170, 78, -9);
      break;
    }

    case 'kairon_tiro_doble': {
      addMuzzle(0.0, 1.0, -0.02);
      addCfxrProj('laser_orange_trail', 0.01, 0.21, 0.9, 0, -0.02);
      addSpriteProj('/assets/combat/kairon_vfx_bullet.webp', 15, 210, 70, {
        fromY: a.handY - 0.02,
        toY: a.ey - 0.02,
        glowColor: '#fbbf24',
      });
      addMuzzle(0.14, 1.05, 0.02);
      addSpriteProj('/assets/combat/kairon_vfx_bullet.webp', 150, 205, 74, {
        fromY: a.handY + 0.02,
        toY: a.ey + 0.02,
        glowColor: '#f97316',
      });
      addMagorditoImpact({
        delaySec: 0.21,
        corePrefab: 'laser_orange_impact',
        accentPrefab: 'sparks_exp_straight_double',
      });
      addOno('/assets/combat/kairon_vfx_bang.webp', 220, 84, 8);
      break;
    }

    case 'kairon_espadazo_largo': {
      // kairon_cast.webp: tajo curvo ascendente (abajo-izq -> derecha -> arriba)
      addSlashSprite('/assets/combat/kairon_vfx_tajo_acero.webp', {
        delayMs: 0,
        durationMs: 520,
        widthPx: Math.round(212 * eFit),
        rotateDeg: -8,
        glowColor: '#38bdf8',
        sweepMode: 'arc-ccw',
        sweepStartDeg: 195,
        sweepSpanDeg: 255,
        sweepCxPct: 48,
        sweepCyPct: 42,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_electric_a',
        auraPrefab: 'electrified_1',
      });
      addOno('/assets/combat/arlem_vfx_slash.webp', 150, 90, -8);
      if (tier >= 2) {
        addSlashSprite('/assets/combat/kairon_vfx_tajo_acero.webp', {
          delayMs: tier === 3 ? 115 : 140,
          durationMs: 510,
          widthPx: Math.round(206 * eFit),
          rotateDeg: 14,
          flipY: true,
          glowColor: '#38bdf8',
          sweepMode: 'arc-cw',
          sweepStartDeg: 165,
          sweepSpanDeg: 255,
          sweepCxPct: 48,
          sweepCyPct: 58,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/kairon_vfx_tajo_acero.webp', {
          delayMs: 235,
          durationMs: 540,
          widthPx: Math.round(236 * eFit),
          rotateDeg: -14,
          glowColor: '#7dd3fc',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 195,
          sweepSpanDeg: 265,
          sweepCxPct: 48,
          sweepCyPct: 42,
        });
        addHitFlash(0.28, 1.05, { hueShiftDeg: 180 });
      }
      break;
    }

    // =========================================================================
    // 2. MONGRAAL (Cohesive Heavy Rifleman & Charged Plasma)
    // =========================================================================
    case 'mongraal_tiro_normal': {
      addMuzzle(0.0, 1.05);
      addCfxrProj('laser_orange_trail', 0.01, 0.2, 0.9, 0, 0, { hueShiftDeg: -14, satMul: 1.2 });
      addSpriteProj('/assets/combat/mongraal_vfx_bullet.webp', 10, 205, 76, { glowColor: '#f97316' });
      addMagorditoImpact({
        delaySec: 0.19,
        corePrefab: 'laser_orange_impact',
        accentPrefab: 'sparks_exp_double',
        hueShiftDeg: -14,
      });
      addOno('/assets/combat/mongraal_vfx_bang.webp', 175, 82, -8);
      break;
    }

    case 'mongraal_cargar_y_disparar': {
      cfxr.push({
        prefabId: 'electric_barrier',
        x: a.handX,
        y: a.handY,
        scale: 0.32 * hFit,
        hueShiftDeg: -158,
        satMul: 1.2,
        stopEmissionAfterSec: 0.2,
        maxLifeSec: 0.75,
      });
      addMuzzle(0.18, 1.15);
      addCfxrProj('laser_donut_blue_trail', 0.19, 0.21, 1.0, 0, 0, { hueShiftDeg: -165, satMul: 1.2 });
      addSpriteProj('/assets/combat/mongraal_vfx_bullet.webp', 195, 210, 92, { glowColor: '#ef4444' });
      addMagorditoImpact({
        delaySec: 0.38,
        corePrefab: 'laser_orange_impact',
        ringPrefab: 'wave_explosion_red',
        hueShiftDeg: -14,
        scaleMul: 1.02,
      });
      addOno('/assets/combat/mongraal_vfx_bang.webp', 360, 92, -6);
      break;
    }

    // =========================================================================
    // 3. MAGORDITO (4-Phase AAA Necrotic Aquamarine Storm & Soul Siphon)
    // =========================================================================
    case 'rayo_necrotico': {
      const rayoSrc =
        tier === 3
          ? '/assets/combat/magordito_vfx_rayo_t3.webp'
          : tier === 2
          ? '/assets/combat/magordito_vfx_rayo_t2.webp'
          : '/assets/combat/magordito_vfx_rayo.webp';
      const impSrc =
        tier === 3
          ? '/assets/combat/magordito_vfx_impacto_aqua_t3.webp'
          : tier === 2
          ? '/assets/combat/magordito_vfx_impacto_aqua_t2.webp'
          : '/assets/combat/magordito_vfx_impacto_aqua.webp';
      addCastPortal(0.0, 0.9, { hueShiftDeg: -32 });
      cfxr.push({
        prefabId: 'lightning_strike',
        x: a.enemyFeetX,
        y: a.enemyFeetY - 0.03,
        scale: 0.36 * eFit,
        eulerDeg: [18, 0, 0],
        hueShiftDeg: -22,
        satMul: 1.15,
        maxLifeSec: 1.5,
      });
      sprites.push({
        kind: 'drop',
        src: rayoSrc,
        fromX: a.ex,
        fromY: Math.max(0.12, a.ey - 0.30),
        toX: a.ex,
        toY: a.ey - 0.02,
        widthPx: Math.round((tier === 3 ? 148 : 130) * eFit),
        delayMs: 0,
        durationMs: 410,
        glowColor: '#2dd4bf',
      });
      addHitFlash(0.08, 0.95, { hueShiftDeg: 145 });
      sprites.push({
        kind: 'impact',
        src: impSrc,
        fromX: a.ex,
        fromY: a.ey,
        widthPx: Math.round(168 * eFit),
        delayMs: 100,
        durationMs: 420,
        glowColor: '#5eead4',
      });
      cfxr.push({
        prefabId: 'hit_electric_a',
        x: a.ex,
        y: a.ey,
        scale: 0.48 * eFit,
        hueShiftDeg: -22,
        delaySec: 0.08,
        maxLifeSec: 1.3,
      });
      cfxr.push({
        prefabId: 'electric_explosion_green',
        x: a.ex,
        y: a.ey,
        scale: 0.36 * eFit,
        hueShiftDeg: 38,
        delaySec: 0.12,
        maxLifeSec: 1.4,
      });
      cfxr.push({
        prefabId: 'electrified_1',
        x: a.ex,
        y: a.ey,
        scale: 0.28 * eFit,
        hueShiftDeg: -22,
        delaySec: 0.16,
        stopEmissionAfterSec: 0.55,
        maxLifeSec: 1.4,
      });
      if (tier >= 2) {
        cfxr.push({
          prefabId: 'skull_heads_burst',
          x: a.ex,
          y: a.ey,
          scale: 0.34 * eFit,
          hueShiftDeg: -34,
          delaySec: 0.18,
          maxLifeSec: 1.4,
        });
      }
      if (tier === 3) {
        cfxr.push({
          prefabId: 'wave_explosion_blue',
          x: a.ex,
          y: a.ey,
          scale: 0.44 * eFit,
          hueShiftDeg: -36,
          delaySec: 0.22,
          maxLifeSec: 1.5,
        });
      }
      addOno('/assets/combat/giovani_vfx_zap.webp', 155, 88, -8);
      break;
    }

    case 'drenar_maldiciones': {
      // Delegated cleanly to the classic MagorditoSkillVfxOverlay soul-rip effect
      // (peeling spectral ghost echoes of the real enemy sprite with SVG liquid ripple shaders + soul wisps).
      break;
    }

    case 'fortalecer_marioneta': {
      addHeroAura('magic_aura_a_runic', 1.0, 0.9, { hueShiftDeg: 118 });
      cfxr.push({
        prefabId: 'electric_barrier_green',
        x: a.hx,
        y: a.hy,
        scale: 0.48 * hFit,
        hueShiftDeg: 38,
        stopEmissionAfterSec: 0.75,
        maxLifeSec: 1.45,
      });
      addOno('/assets/combat/magordito_vfx_bonk.webp', 120, 74, -8, -0.18);
      break;
    }

    // =========================================================================
    // 4. ARLEM DÍAZ (Cohesive Golden/Cyan Rapier & Bardic Sanctuary)
    // =========================================================================
    case 'arlem_fuego': {
      // Estoque de Arlem: conserva su forma triangular de perforación recta en todos los tiers,
      // escalando a 2 estocadas en Tier 2 y ráfaga de 3 estocadas doradas + explosión triple en Tier 3!
      const isGold = tier === 3;
      const thrustSrc = isGold
        ? '/assets/combat/arlem_vfx_estocada_gold.webp'
        : '/assets/combat/arlem_vfx_estocada_t1.webp';
      const burstSrc = isGold
        ? '/assets/combat/arlem_vfx_estocada_t3_gold.webp'
        : '/assets/combat/arlem_vfx_estocada_t3.webp';
      const thrustGlow = isGold ? '#fbbf24' : '#22d3ee';
      const hue = isGold ? 0 : 138;

      // Estocada 1 (triangular recta siguiendo el empuje del estoque)
      addSlashSprite(thrustSrc, {
        fromX: a.ex - 0.04,
        fromY: a.ey + (tier >= 2 ? -0.025 : 0),
        widthPx: Math.round((tier === 3 ? 222 : 206) * eFit),
        delayMs: 0,
        durationMs: 490,
        rotateDeg: tier >= 2 ? -12 : -6,
        glowColor: thrustGlow,
        sweepMode: 'linear',
        sweepDirDeg: 90,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_light_a',
        ringPrefab: 'hit_light_b',
        hueShiftDeg: hue,
      });

      if (tier >= 2) {
        // Estocada 2 (segundo empuje triangular rápido a distinto ángulo)
        addSlashSprite(thrustSrc, {
          fromX: a.ex - 0.03,
          fromY: a.ey + 0.03,
          widthPx: Math.round(212 * eFit),
          delayMs: tier === 3 ? 110 : 135,
          durationMs: 480,
          rotateDeg: 11,
          glowColor: thrustGlow,
          sweepMode: 'linear',
          sweepDirDeg: 90,
        });
      }

      if (tier === 2) {
        // Remate de multi-estocada triangular (sprite específico T2/T3)
        addSlashSprite(burstSrc, {
          fromX: a.ex - 0.01,
          fromY: a.ey,
          widthPx: Math.round(186 * eFit),
          delayMs: 215,
          durationMs: 510,
          rotateDeg: -4,
          glowColor: thrustGlow,
          sweepMode: 'linear',
          sweepDirDeg: 62,
        });
        addOno('/assets/combat/arlem_vfx_slash.webp', 165, 92, -8);
      } else if (tier === 3) {
        // Estocada 3 (empuje horizontal decisivo) + ráfaga triple dorada
        addSlashSprite(thrustSrc, {
          fromX: a.ex - 0.02,
          fromY: a.ey,
          widthPx: Math.round(240 * eFit),
          delayMs: 210,
          durationMs: 500,
          rotateDeg: 0,
          glowColor: '#fde047',
          sweepMode: 'linear',
          sweepDirDeg: 90,
        });
        addSlashSprite(burstSrc, {
          fromX: a.ex,
          fromY: a.ey,
          widthPx: Math.round(214 * eFit),
          delayMs: 265,
          durationMs: 540,
          rotateDeg: -4,
          glowColor: '#fbbf24',
          sweepMode: 'linear',
          sweepDirDeg: 62,
        });
        addHitFlash(0.28, 1.15);
        addOno('/assets/combat/arlem_vfx_slash_gold.webp', 225, 98, -7);
      } else {
        addOno('/assets/combat/arlem_vfx_slash.webp', 145, 88, -9);
      }
      break;
    }

    case 'arlem_curacion': {
      addHeroAura('resurrection_light', 1.1, 0.9, { hueShiftDeg: 75 });
      cfxr.push({
        prefabId: 'hit_magic_stars_rainbow',
        x: a.hx,
        y: a.hy - 0.02,
        scale: 0.5 * hFit,
        delaySec: 0.08,
        maxLifeSec: 1.4,
      });
      break;
    }

    case 'arlem_rankup': {
      addHeroAura('magic_aura_a_runic', 1.05, 0.95);
      cfxr.push({
        prefabId: 'falling_stars',
        x: a.hx,
        y: a.hy - 0.12,
        scale: 0.46 * hFit,
        stopEmissionAfterSec: 0.65,
        maxLifeSec: 1.5,
      });
      break;
    }

    // =========================================================================
    // 5. PEPE LOUX (Cohesive Heavy Axe Cleave, Ocean Oar & Bulwark)
    // =========================================================================
    case 'pepe_ataque': {
      const axeSrc =
        tier === 3
          ? '/assets/combat/pepe_vfx_hachazo_t3.webp'
          : tier === 2
          ? '/assets/combat/pepe_vfx_hachazo_t2.webp'
          : '/assets/combat/pepe_vfx_hachazo_t1.webp';
      addSlashSprite(axeSrc, {
        widthPx: Math.round((tier === 3 ? 188 : 174) * eFit),
        delayMs: 0,
        durationMs: 570,
        rotateDeg: 0,
        flipX: true,
        glowColor: '#f97316',
        sweepMode: tier === 3 ? 'radial' : 'linear',
        sweepStartDeg: 10,
        sweepSpanDeg: 255,
        sweepCxPct: 50,
        sweepCyPct: 50,
        sweepDirDeg: 135,
      });
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_fire_a',
        accentPrefab: 'sparks_exp_double',
      });
      addOno(tier === 3 ? '/assets/combat/prometeo_vfx_boom.webp' : '/assets/combat/magordito_vfx_bonk.webp', 145, 92, -8);
      break;
    }

    case 'pepe_remo': {
      const remoSrc =
        tier === 3
          ? '/assets/combat/pepe_vfx_remo_t3.webp'
          : tier === 2
          ? '/assets/combat/pepe_vfx_remo_t2.webp'
          : '/assets/combat/pepe_vfx_remo_t1.webp';
      addSlashSprite(remoSrc, {
        widthPx: Math.round(170 * eFit),
        delayMs: 0,
        durationMs: 570,
        rotateDeg: 0,
        flipX: true,
        glowColor: '#38bdf8',
        sweepMode: 'linear',
        sweepDirDeg: 145,
      });
      addEnemyGround('water_splash', 0.14, 0.72);
      addMagorditoImpact({
        delaySec: 0.15,
        corePrefab: 'bubbles_hit',
        ringPrefab: 'wave_explosion_blue',
      });
      addOno('/assets/combat/magordito_vfx_bonk.webp', 150, 90, -7);
      break;
    }

    case 'pepe_escudo': {
      addHeroAura('power_aura', 0.94, 0.85, { prewarmSec: 0.7 });
      addHeroAura('magic_aura_b_runic', 0.86, 0.82, { delaySec: 0.04, prewarmSec: 0.6 });
      break;
    }

    // =========================================================================
    // 6. EDACORN (Cohesive Emerald Assassin — ZERO Red Particles)
    // =========================================================================
    case 'ataque_furtivo':
    case 'edacorn_riposte': {
      // edacorn_attack.webp: tajo curvo ascendente de dagas (abajo-izq -> derecha-arriba)
      addSlashSprite('/assets/combat/edacorn_vfx_corte_veneno.webp', {
        delayMs: 0,
        durationMs: 510,
        widthPx: Math.round(208 * eFit),
        rotateDeg: -10,
        glowColor: '#34d399',
        sweepMode: 'arc-ccw',
        sweepStartDeg: 190,
        sweepSpanDeg: 255,
        sweepCxPct: 46,
        sweepCyPct: 40,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_light_a_green',
        auraPrefab: 'poison_cloud',
      });
      addOno('/assets/combat/edacorn_vfx_slash.webp', 120, 90, -10);
      if (tier >= 2) {
        addSlashSprite('/assets/combat/edacorn_vfx_corte_veneno.webp', {
          delayMs: tier === 3 ? 110 : 135,
          durationMs: 500,
          widthPx: Math.round(202 * eFit),
          rotateDeg: 14,
          flipY: true,
          glowColor: '#34d399',
          sweepMode: 'arc-cw',
          sweepStartDeg: 170,
          sweepSpanDeg: 255,
          sweepCxPct: 46,
          sweepCyPct: 60,
        });
        addOno('/assets/combat/edacorn_vfx_slosh.webp', 235, 92, 9, -0.05);
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/edacorn_vfx_corte_veneno.webp', {
          delayMs: 225,
          durationMs: 530,
          widthPx: Math.round(230 * eFit),
          rotateDeg: -16,
          glowColor: '#4ade80',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 190,
          sweepSpanDeg: 265,
          sweepCxPct: 46,
          sweepCyPct: 40,
        });
        addHitFlash(0.26, 1.0, { hueShiftDeg: 105 });
      }
      break;
    }

    case 'contraataque': {
      addLinesPoof('hero', 0.0, 0.85, { hueShiftDeg: 105 });
      addSlashSprite('/assets/combat/edacorn_vfx_corte_veneno.webp', {
        fromX: a.hx + 0.03,
        fromY: a.hy,
        widthPx: Math.round(186 * hFit),
        delayMs: 0,
        durationMs: 510,
        rotateDeg: -12,
        glowColor: '#34d399',
        sweepMode: 'arc-ccw',
        sweepStartDeg: 190,
        sweepSpanDeg: 255,
        sweepCxPct: 46,
        sweepCyPct: 40,
      });
      addHeroAura('magic_aura_b_runic', 0.88, 0.82, { hueShiftDeg: 85 });
      cfxr.push({
        prefabId: 'hit_light_a_green',
        x: a.hx,
        y: a.hy,
        scale: 0.44 * hFit,
        delaySec: 0.06,
        maxLifeSec: 1.2,
      });
      break;
    }

    case 'sigilo': {
      cfxr.push({
        prefabId: 'smoke_poof',
        x: a.hx,
        y: a.hy,
        scale: 0.48 * hFit,
        tint: [0.45, 0.92, 0.7],
        maxLifeSec: 1.3,
      });
      cfxr.push({
        prefabId: 'magic_exp_green',
        x: a.hx,
        y: a.hy,
        scale: 0.3 * hFit,
        delaySec: 0.05,
        maxLifeSec: 1.3,
      });
      cfxr.push({
        prefabId: 'magic_poof',
        x: a.hx,
        y: a.hy,
        scale: 0.24 * hFit,
        hueShiftDeg: 105,
        delaySec: 0.08,
        maxLifeSec: 1.2,
      });
      cfxr.push({
        prefabId: 'wind_zone',
        x: a.hx,
        y: a.hy,
        scale: 0.36 * hFit,
        stopEmissionAfterSec: 0.55,
        maxLifeSec: 1.3,
      });
      break;
    }

    // =========================================================================
    // 7. CHISPO DEEZ (Cohesive Radiant Paladin Warhammer & Divine Smite)
    // =========================================================================
    case 'chispo_martillo':
    case 'martillo_titan': {
      addSlashSprite('/assets/combat/durnik_vfx_martillo.webp', {
        fromX: a.ex - 0.02,
        fromY: a.ey - 0.02,
        widthPx: Math.round(172 * eFit),
        delayMs: 0,
        durationMs: 540,
        rotateDeg: 0,
        flipX: true,
        glowColor: '#facc15',
        sweepMode: 'linear',
        sweepDirDeg: 215,
      });
      if (tier >= 2) {
        addSlashSprite('/assets/combat/durnik_vfx_martillo.webp', {
          fromX: a.ex + 0.01,
          fromY: a.ey,
          widthPx: Math.round((tier === 3 ? 196 : 178) * eFit),
          delayMs: 170,
          durationMs: 540,
          rotateDeg: -8,
          glowColor: '#fde047',
          sweepMode: 'linear',
          sweepDirDeg: 145,
        });
      }
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_light_a',
        ringPrefab: 'hit_light_b',
        scaleMul: tier === 3 ? 1.18 : 1.0,
      });
      addOno('/assets/combat/magordito_vfx_bonk.webp', 150, 92, -8);
      break;
    }

    case 'chispo_luz_divina':
    case 'chispo_alas': {
      addHeroAura('resurrection_light', 1.15, 0.95);
      cfxr.push({
        prefabId: 'sky_rays',
        x: a.hx,
        y: a.hy - 0.16,
        scale: 0.72 * hFit,
        stopEmissionAfterSec: 0.8,
        maxLifeSec: 1.5,
      });
      break;
    }

    case 'chispo_castigo_divino':
    case 'chispa_sagrada': {
      cfxr.push({
        prefabId: 'sky_rays',
        x: a.ex,
        y: a.ey - 0.18,
        scale: 0.72 * eFit,
        stopEmissionAfterSec: 0.5,
        maxLifeSec: 1.3,
      });
      cfxr.push({
        prefabId: 'lightning_strike',
        x: a.enemyFeetX,
        y: a.enemyFeetY - 0.03,
        scale: 0.36 * eFit,
        eulerDeg: [18, 0, 0],
        hueShiftDeg: -145,
        satMul: 1.25,
        delaySec: 0.04,
        maxLifeSec: 1.5,
      });
      addMagorditoImpact({
        delaySec: 0.08,
        corePrefab: 'hit_light_a',
        ringPrefab: 'hit_light_b',
      });
      addOno('/assets/combat/giovani_vfx_zap.webp', 130, 88, -7);
      break;
    }

    case 'chispo_dagas':
    case 'chispo_truco': {
      addSlashSprite('/assets/combat/chispo_vfx_dagas.webp', {
        fromX: a.ex,
        fromY: a.ey,
        widthPx: Math.round(186 * eFit),
        delayMs: 0,
        durationMs: 500,
        rotateDeg: -6,
        glowColor: '#facc15',
        sweepMode: 'linear',
        sweepDirDeg: 95,
      });
      if (tier >= 2) {
        addSlashSprite('/assets/combat/chispo_vfx_dagas.webp', {
          fromX: a.ex,
          fromY: a.ey,
          widthPx: Math.round(180 * eFit),
          delayMs: tier === 3 ? 120 : 155,
          durationMs: 490,
          rotateDeg: 18,
          flipX: true,
          glowColor: '#fde047',
          sweepMode: 'linear',
          sweepDirDeg: 95,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/chispo_vfx_dagas.webp', {
          fromX: a.ex,
          fromY: a.ey,
          widthPx: Math.round(202 * eFit),
          delayMs: 240,
          durationMs: 520,
          rotateDeg: -16,
          glowColor: '#fbbf24',
          sweepMode: 'linear',
          sweepDirDeg: 95,
        });
      }
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_light_a',
        accentPrefab: 'hit_light_fireworks',
      });
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 140, 90, -8);
      break;
    }

    // =========================================================================
    // 8. GIOVANI VÁZQUEZ (Cohesive Dark Feathers, Cards & Shadow Tome)
    // =========================================================================
    case 'giovani_plumas': {
      const count = tier === 3 ? 4 : tier === 2 ? 3 : 2;
      addCastPortal(0.0, 0.85, { hueShiftDeg: 55 });
      for (let i = 0; i < count; i++) {
        const dMs = i * 90;
        const dy = (i - (count - 1) / 2) * 0.028;
        addSpriteProj('/assets/combat/giovani_vfx_pluma.webp', dMs, 240, 68, {
          fromY: a.handY + dy,
          toY: a.ey + dy * 0.6,
          arcPx: -14 + i * 8,
          glowColor: '#a855f7',
        });
      }
      addMagorditoImpact({
        delaySec: 0.2,
        corePrefab: 'sword_hit_ghost_slash',
        accentPrefab: 'skull_heads_burst',
        auraHueShiftDeg: 62,
      });
      addOno('/assets/combat/giovani_vfx_zap.webp', 210, 76, -8);
      break;
    }

    case 'giovani_treta': {
      const cards = tier === 3 ? 3 : 2;
      for (let i = 0; i < cards; i++) {
        addSpriteProj('/assets/combat/giovani_vfx_naipe.webp', i * 95, 255, 50, {
          fromY: a.handY + (i - 0.5) * 0.025,
          toY: a.ey,
          spinDeg: 540,
          arcPx: -22,
          glowColor: '#c084fc',
        });
      }
      addMagorditoImpact({
        delaySec: 0.22,
        corePrefab: 'monster_explosion_purple',
        auraPrefab: 'poison_cloud_purple',
      });
      addOno('/assets/combat/giovani_vfx_zap.webp', 230, 88, -7);
      break;
    }

    case 'giovani_tomo': {
      addCastPortal(0.0, 0.85, { hueShiftDeg: 62 });
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/giovani_vfx_bola_oscura_f1.webp',
        frames: [
          '/assets/combat/giovani_vfx_bola_oscura_f1.webp',
          '/assets/combat/giovani_vfx_bola_oscura_f2.webp',
          '/assets/combat/giovani_vfx_bola_oscura_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(104 * hFit),
        delayMs: 0,
        durationMs: 680,
        spinDeg: -680,
        glowColor: '#a855f7',
        sweepMode: 'orb',
        chargeFrac: 0.28,
        arcWorldY: 0.24,
      });
      cfxr.push({
        prefabId: 'souls_escape',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.15,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        hueShiftDeg: 62,
        satMul: 1.2,
        delaySec: 0.19,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.42,
          arcY: 0.24,
          ease: 'linear',
          scaleFrom: 0.46,
          scaleTo: 1.42,
        },
        stopEmissionAfterSec: 0.45,
        maxLifeSec: 1.25,
      });
      addMagorditoImpact({
        delaySec: 0.6,
        corePrefab: 'magic_exp_purple_blue',
        ringPrefab: 'wave_explosion_purple',
        auraPrefab: 'skull_resonance',
        scaleMul: 1.12,
      });
      addOno('/assets/combat/giovani_vfx_zap.webp', 610, 92, -8);
      break;
    }

    // =========================================================================
    // 9. PROMETEO (Cohesive Pyromancer — Fireball B No Smoke & Fire Bolt PNGs)
    // =========================================================================
    case 'prometeo_fire_bolt': {
      const bolts = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      addCastPortal(0.0, 0.85, { hueShiftDeg: 178 });
      for (let i = 0; i < bolts; i++) {
        const dSec = i * 0.11;
        const dy = (i - (bolts - 1) / 2) * 0.026;
        // Keep the bespoke Fire Bolt projectile PNG/WebP flying cleanly!
        addSpriteProj('/assets/combat/prometeo_vfx_fire_bolt.webp', Math.round(dSec * 1000), 265, 82, {
          fromY: a.handY + dy,
          toY: a.ey + dy * 0.6,
          arcPx: -14 + i * 8,
          glowColor: '#f97316',
        });
        // Impact of each Fire Bolt: CFXR3 Fireball B + Fire Trail (No Smoke)
        cfxr.push({
          prefabId: 'fireball_b_trail_nosmoke',
          x: a.ex,
          y: a.ey + dy * 0.6,
          scale: 0.44 * eFit,
          delaySec: dSec + 0.24,
          stopEmissionAfterSec: 0.26,
          maxLifeSec: 0.9,
        });
      }
      addOno('/assets/combat/prometeo_vfx_boom.webp', 260, 80, -8);
      break;
    }

    case 'prometeo_espada_verde': {
      // prometeo_attack.webp: tajo curvo descendente por encima de la cabeza (arriba-izq -> sobre la cabeza -> abajo-der)
      addSlashSprite('/assets/combat/prometeo_vfx_tajo_verde.webp', {
        widthPx: Math.round(216 * eFit),
        delayMs: 0,
        durationMs: 520,
        rotateDeg: 10,
        flipY: true,
        glowColor: '#22c55e',
        sweepMode: 'arc-cw',
        sweepStartDeg: 250,
        sweepSpanDeg: 250,
        sweepCxPct: 50,
        sweepCyPct: 62,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_fire_a',
        ringPrefab: 'explosion_green_hdr',
        hueShiftDeg: 98,
      });
      if (tier >= 2) {
        addSlashSprite('/assets/combat/prometeo_vfx_tajo_verde.webp', {
          widthPx: Math.round(210 * eFit),
          delayMs: tier === 3 ? 120 : 145,
          durationMs: 510,
          rotateDeg: -12,
          glowColor: '#4ade80',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 285,
          sweepSpanDeg: 250,
          sweepCxPct: 50,
          sweepCyPct: 38,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/prometeo_vfx_tajo_verde.webp', {
          widthPx: Math.round(240 * eFit),
          delayMs: 245,
          durationMs: 540,
          rotateDeg: 14,
          flipY: true,
          glowColor: '#86efac',
          sweepMode: 'arc-cw',
          sweepStartDeg: 250,
          sweepSpanDeg: 260,
          sweepCxPct: 50,
          sweepCyPct: 62,
        });
        addHitFlash(0.28, 1.1, { hueShiftDeg: 98 });
      }
      addOno('/assets/combat/edacorn_vfx_slash.webp', 150, 92, -8);
      break;
    }

    case 'prometeo_bola_fuego':
    case 'llamarada_infernal': {
      addCastPortal(0.0, 0.85, { hueShiftDeg: 175 });
      // Multi-frame animated GPU-shaded Prometeo fireball (3 fire frames cycling at 14fps!):
      // launches right from Prometeo's cupped hands, starts tiny (0.18x) and grows into a roaring sun (1.42x) -> explosion!
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/prometeo_vfx_bola.webp',
        frames: [
          '/assets/combat/prometeo_vfx_bola.webp',
          '/assets/combat/prometeo_vfx_bola_f2.webp',
          '/assets/combat/prometeo_vfx_bola_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(108 * hFit),
        delayMs: 0,
        durationMs: 700,
        spinDeg: -720,
        glowColor: '#f97316',
        sweepMode: 'orb',
        chargeFrac: 0.285,
        arcWorldY: 0.26,
      });
      // Synchronized Unity CFXR3 Fireball B + Fire Trail (No Smoke) growing continuously from small (0.42x) to huge (1.48x)!
      cfxr.push({
        prefabId: 'fireball_b_trail_nosmoke',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.5,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: 0.2,
        prewarmSec: 0.25,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.43,
          arcY: 0.26,
          ease: 'linear',
          scaleFrom: 0.42,
          scaleTo: 1.48,
        },
        stopEmissionAfterSec: 0.46,
        maxLifeSec: 1.25,
      });
      // Dramatic cohesive Fire Explosion on impact!
      addMagorditoImpact({
        delaySec: 0.61,
        corePrefab: 'fire_explosion_a',
        ringPrefab: 'explosion_orange_hdr',
        accentPrefab: 'fire_explosion_b',
        scaleMul: 1.15,
      });
      addOno('/assets/combat/prometeo_vfx_boom.webp', 630, 90, -7);
      break;
    }

    // =========================================================================
    // 10. BARLED (Cohesive Fae Druid Bard)
    // =========================================================================
    case 'barled_fuego_feerico': {
      addCastPortal(0.0, 0.82, { hueShiftDeg: 85 });
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/barled_vfx_bola_feerica_f1.webp',
        frames: [
          '/assets/combat/barled_vfx_bola_feerica_f1.webp',
          '/assets/combat/barled_vfx_bola_feerica_f2.webp',
          '/assets/combat/barled_vfx_bola_feerica_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(104 * hFit),
        delayMs: 0,
        durationMs: 680,
        spinDeg: -680,
        glowColor: '#ec4899',
        sweepMode: 'orb',
        chargeFrac: 0.28,
        arcWorldY: 0.22,
      });
      cfxr.push({
        prefabId: 'lightball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.4,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        hueShiftDeg: -62,
        satMul: 1.2,
        delaySec: 0.19,
        prewarmSec: 0.22,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.42,
          arcY: 0.22,
          ease: 'linear',
          scaleFrom: 0.44,
          scaleTo: 1.45,
        },
        stopEmissionAfterSec: 0.45,
        maxLifeSec: 1.2,
      });
      addMagorditoImpact({
        delaySec: 0.6,
        corePrefab: 'hit_magic_stars_pink',
        ringPrefab: 'wave_explosion_purple',
        scaleMul: 1.12,
      });
      break;
    }

    case 'barled_curacion': {
      addHeroAura('resurrection_light', 1.05, 0.9, { hueShiftDeg: 82 });
      cfxr.push({
        prefabId: 'shield_leaves_a',
        x: a.heroFeetX,
        y: a.heroFeetY - 0.02,
        scale: 0.66 * hFit,
        eulerDeg: [24, 0, 0],
        prewarmSec: 1.1,
        stopEmissionAfterSec: 0.85,
        maxLifeSec: 1.5,
      });
      break;
    }

    case 'barled_inspiracion': {
      addHeroAura('magic_aura_a_runic', 1.0, 0.9, { hueShiftDeg: -50 });
      cfxr.push({
        prefabId: 'hit_magic_stars_rainbow',
        x: a.hx,
        y: a.hy - 0.03,
        scale: 0.52 * hFit,
        delaySec: 0.08,
        maxLifeSec: 1.5,
      });
      break;
    }

    // =========================================================================
    // 11. RAXXAR (Cohesive Crimson Lion Greatsword, Spear & Fire Shield)
    // =========================================================================
    case 'raxxar_espada': {
      // raxxar_attack.webp: tajo curvo ascendente de mandoble carmesí (abajo-izq -> derecha -> arriba)
      addSlashSprite('/assets/combat/raxxar_vfx_tajo.webp', {
        widthPx: Math.round(214 * eFit),
        delayMs: 0,
        durationMs: 520,
        rotateDeg: -12,
        glowColor: '#ef4444',
        sweepMode: 'arc-ccw',
        sweepStartDeg: 195,
        sweepSpanDeg: 255,
        sweepCxPct: 52,
        sweepCyPct: 44,
      });
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_fire_a',
        accentPrefab: 'sparks_exp_double',
        hueShiftDeg: -16,
      });
      if (tier >= 2) {
        addSlashSprite('/assets/combat/raxxar_vfx_tajo.webp', {
          widthPx: Math.round(208 * eFit),
          delayMs: tier === 3 ? 125 : 150,
          durationMs: 510,
          rotateDeg: 14,
          flipY: true,
          glowColor: '#f97316',
          sweepMode: 'arc-cw',
          sweepStartDeg: 165,
          sweepSpanDeg: 255,
          sweepCxPct: 52,
          sweepCyPct: 56,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/raxxar_vfx_tajo.webp', {
          widthPx: Math.round(240 * eFit),
          delayMs: 250,
          durationMs: 540,
          rotateDeg: -16,
          glowColor: '#ef4444',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 195,
          sweepSpanDeg: 265,
          sweepCxPct: 52,
          sweepCyPct: 44,
        });
        addHitFlash(0.28, 1.15, { hueShiftDeg: -16 });
      }
      addOno('/assets/combat/raxxar_vfx_zap.webp', 150, 92, -8);
      break;
    }

    case 'raxxar_lanza': {
      addCfxrProj('laser_orange_trail', 0.0, 0.23, 0.9, 0, 0, { hueShiftDeg: -22, satMul: 1.3 });
      addSpriteProj('/assets/combat/raxxar_vfx_lanza.webp', 0, 230, 112, { glowColor: '#dc2626' });
      addMagorditoImpact({
        delaySec: 0.2,
        corePrefab: 'hit_fire_b',
        accentPrefab: 'sparks_exp_double',
        hueShiftDeg: -18,
      });
      addOno('/assets/combat/raxxar_vfx_zap.webp', 210, 88, -7);
      break;
    }

    case 'raxxar_escudo': {
      cfxr.push({
        prefabId: 'fire_shield_a',
        x: a.heroFeetX,
        y: a.heroFeetY - 0.02,
        scale: 0.68 * hFit,
        eulerDeg: [24, 0, 0],
        hueShiftDeg: -16,
        prewarmSec: 1.2,
        stopEmissionAfterSec: 0.9,
        maxLifeSec: 1.55,
      });
      addHeroAura('power_aura', 0.92, 0.85, { hueShiftDeg: -20, prewarmSec: 0.5 });
      break;
    }

    // =========================================================================
    // 12. RAGNAVALDR (Cohesive Frost Berserker)
    // =========================================================================
    case 'ragnavaldr_cuchillo_hielo':
    case 'lanza_glacial': {
      addCfxrProj('iceball_a_trail', 0.0, 0.28, 1.35, 0.12);
      sprites.push({
        kind: 'drop',
        src: '/assets/combat/ragnavaldr_vfx_cuchillo_hielo.webp',
        fromX: a.ex,
        fromY: Math.max(0.12, a.ey - 0.32),
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(132 * eFit),
        delayMs: 130,
        durationMs: 360,
        glowColor: '#38bdf8',
      });
      addMagorditoImpact({
        delaySec: 0.22,
        corePrefab: 'hit_ice_a',
        accentPrefab: 'hit_ice_debris',
      });
      break;
    }

    case 'ragnavaldr_doble_lanza': {
      addSpriteProj('/assets/combat/ragnavaldr_vfx_lanza.webp', 0, 220, 108, {
        fromY: a.handY - 0.024,
        toY: a.ey - 0.02,
        glowColor: '#fb923c',
      });
      addSpriteProj('/assets/combat/ragnavaldr_vfx_lanza.webp', 140, 220, 112, {
        fromY: a.handY + 0.024,
        toY: a.ey + 0.02,
        glowColor: '#38bdf8',
      });
      addMagorditoImpact({
        delaySec: 0.17,
        corePrefab: 'hit_ice_a',
        accentPrefab: 'hit_ice_debris',
      });
      if (tier === 3) {
        addSlashSprite('/assets/combat/perseo_vfx_ice_slash.webp', {
          widthPx: Math.round(186 * eFit),
          delayMs: 220,
          durationMs: 550,
          rotateDeg: -8,
          glowColor: '#38bdf8',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 18,
          sweepSpanDeg: 300,
          sweepCxPct: 54,
          sweepCyPct: 38,
        });
      }
      addOno('/assets/combat/arlem_vfx_slash.webp', 190, 88, -8);
      break;
    }

    case 'ragnavaldr_furia': {
      cfxr.push({
        prefabId: 'ice_shield',
        x: a.heroFeetX,
        y: a.heroFeetY - 0.02,
        scale: 0.7 * hFit,
        eulerDeg: [24, 0, 0],
        prewarmSec: 1.3,
        stopEmissionAfterSec: 0.9,
        maxLifeSec: 1.55,
      });
      cfxr.push({
        prefabId: 'wave_explosion_blue',
        x: a.hx,
        y: a.hy,
        scale: 0.42 * hFit,
        delaySec: 0.05,
        maxLifeSec: 1.4,
      });
      break;
    }

    // =========================================================================
    // 13. SMURPH DRACO (Cohesive Dragonborn Slam, Fireballs & Lightning Breath)
    // =========================================================================
    case 'smurph_aterrizaje_heroico':
    case 'smurph_landing_impact': {
      addMagorditoImpact({
        delaySec: 0.02,
        corePrefab: 'explosion_2_bigger',
        ringPrefab: 'wave_explosion_red',
        scaleMul: 1.0,
      });
      addOno('/assets/combat/prometeo_vfx_boom.webp', 90, 96, -6);
      break;
    }

    case 'smurph_bolas_fuego': {
      const count = tier === 3 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const dSec = i * 0.16;
        const dy = (i - (count - 1) / 2) * 0.028;
        const arc = 0.22 - i * 0.06;
        // Multi-frame animated dragon fireballs launching straight from Smurph's glowing claw, growing small -> giant!
        sprites.push({
          kind: 'orb',
          src: '/assets/combat/prometeo_vfx_bola.webp',
          frames: [
            '/assets/combat/prometeo_vfx_bola.webp',
            '/assets/combat/prometeo_vfx_bola_f2.webp',
            '/assets/combat/prometeo_vfx_bola_f3.webp',
          ],
          frameFps: 15,
          fromX: a.handX,
          fromY: a.handY + dy,
          toX: a.ex,
          toY: a.ey + dy * 0.5,
          widthPx: Math.round(92 * hFit),
          delayMs: Math.round(dSec * 1000),
          durationMs: 620,
          spinDeg: -700,
          glowColor: '#f97316',
          sweepMode: 'orb',
          chargeFrac: 0.24,
          arcWorldY: arc,
        });
        cfxr.push({
          prefabId: 'fireball_b_trail_nosmoke',
          x: a.handX,
          y: a.handY + dy,
          scale: 0.28 * hFit * 1.35,
          eulerDeg: [0, 90, a.aimAngleUnityDeg],
          delaySec: dSec + 0.15,
          prewarmSec: 0.22,
          travelTo: {
            x: a.ex,
            y: a.ey + dy * 0.5,
            durationSec: 0.4,
            arcY: arc,
            ease: 'linear',
            scaleFrom: 0.44,
            scaleTo: 1.4,
          },
          stopEmissionAfterSec: 0.43,
          maxLifeSec: 1.15,
        });
      }
      addMagorditoImpact({
        delaySec: 0.54,
        corePrefab: 'fire_explosion_a',
        ringPrefab: 'explosion_orange_hdr',
        accentPrefab: 'fire_explosion_b',
        scaleMul: 1.12,
      });
      addOno('/assets/combat/prometeo_vfx_boom.webp', 560, 94, -7);
      break;
    }

    case 'smurph_aliento_rayo': {
      sprites.push({
        kind: 'beam',
        src: '/assets/combat/smurph_vfx_rayo.webp',
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(200 * hFit),
        delayMs: 20,
        durationMs: 460,
        rotateDeg: a.aimAngleCssDeg,
        glowColor: '#38bdf8',
      });
      addMagorditoImpact({
        delaySec: 0.09,
        corePrefab: 'electric_explosion',
        auraPrefab: 'electrified_1',
      });
      addOno('/assets/combat/giovani_vfx_zap.webp', 140, 90, -8);
      break;
    }

    // =========================================================================
    // 14. ROXANNE (Cohesive Crimson-Rose Rapier Duelist)
    // =========================================================================
    case 'roxanne_estocada': {
      const roxFrames = MELEE_TRAIL_FRAMES['/assets/combat/roxanne_vfx_estocada.webp'];
      const thrusts =
        tier === 3
          ? [
              { delay: 0, dyFrom: -0.02, dyTo: -0.045, angOff: -8 },
              { delay: 115, dyFrom: 0.015, dyTo: 0.045, angOff: 8 },
              { delay: 225, dyFrom: 0, dyTo: 0, angOff: 0 },
            ]
          : tier === 2
          ? [
              { delay: 0, dyFrom: -0.018, dyTo: -0.035, angOff: -6 },
              { delay: 145, dyFrom: 0.018, dyTo: 0.035, angOff: 6 },
            ]
          : [{ delay: 0, dyFrom: 0, dyTo: 0, angOff: 0 }];
      for (const th of thrusts) {
        sprites.push({
          kind: 'beam',
          src: roxFrames ? roxFrames[0] : '/assets/combat/roxanne_vfx_estocada.webp',
          frames: roxFrames,
          frameFps: 15,
          fromX: a.handX,
          fromY: a.handY + th.dyFrom,
          toX: a.ex,
          toY: a.ey + th.dyTo,
          widthPx: Math.round(196 * hFit),
          delayMs: th.delay,
          durationMs: 490,
          rotateDeg: a.aimAngleCssDeg + th.angOff,
          glowColor: '#f43f5e',
        });
      }
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_light_c_pink',
        accentPrefab: 'hit_petals',
        scaleMul: tier === 3 ? 1.15 : 1.0,
      });
      addOno('/assets/combat/roxanne_vfx_tshk.webp', 150, 82, -10);
      break;
    }

    case 'roxanne_inspiracion': {
      addHeroAura('magic_aura_b_runic', 0.94, 0.9, { hueShiftDeg: -45 });
      cfxr.push({
        prefabId: 'hit_petals',
        x: a.hx,
        y: a.hy,
        scale: 0.52 * hFit,
        delaySec: 0.06,
        maxLifeSec: 1.5,
      });
      break;
    }

    case 'roxanne_velada': {
      addMagorditoImpact({
        delaySec: 0.04,
        corePrefab: 'hit_light_c_pink',
        accentPrefab: 'hit_petals',
      });
      break;
    }

    // =========================================================================
    // 15. MIDAS NIÑA (Cohesive Golden Sovereign)
    // =========================================================================
    case 'midas_toque_dorado': {
      addCastPortal(0.0, 0.88, { hueShiftDeg: 178 });
      addMagorditoImpact({
        delaySec: 0.05,
        corePrefab: 'hit_light_b',
        auraPrefab: 'shiny_treasure',
      });
      break;
    }

    case 'midas_polvo_dorado': {
      cfxr.push({
        prefabId: 'sky_rays',
        x: a.ex,
        y: a.ey - 0.16,
        scale: 0.72 * eFit,
        stopEmissionAfterSec: 0.6,
        maxLifeSec: 1.4,
      });
      addMagorditoImpact({
        delaySec: 0.06,
        corePrefab: 'hit_light_b',
        auraPrefab: 'falling_stars',
      });
      break;
    }

    case 'midas_espada_aurea': {
      // midas_nina_attack.webp: tajo curvo descendente áureo (arriba -> abajo-derecha)
      addSlashSprite('/assets/combat/midas_vfx_espada_aurea.webp', {
        widthPx: Math.round(216 * eFit),
        delayMs: 0,
        durationMs: 520,
        rotateDeg: -6,
        glowColor: '#fbbf24',
        sweepMode: 'arc-cw',
        sweepStartDeg: 335,
        sweepSpanDeg: 245,
        sweepCxPct: 54,
        sweepCyPct: 38,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_light_a',
        auraPrefab: 'shiny_treasure',
      });
      addOno('/assets/combat/arlem_vfx_slash_gold.webp', 150, 92, -8);
      if (tier >= 2) {
        addSlashSprite('/assets/combat/midas_vfx_espada_aurea.webp', {
          widthPx: Math.round(210 * eFit),
          delayMs: tier === 3 ? 120 : 145,
          durationMs: 510,
          rotateDeg: 10,
          flipY: true,
          glowColor: '#fde047',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 205,
          sweepSpanDeg: 245,
          sweepCxPct: 54,
          sweepCyPct: 62,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/midas_vfx_espada_aurea.webp', {
          widthPx: Math.round(240 * eFit),
          delayMs: 245,
          durationMs: 540,
          rotateDeg: -12,
          glowColor: '#fbbf24',
          sweepMode: 'arc-cw',
          sweepStartDeg: 335,
          sweepSpanDeg: 255,
          sweepCxPct: 54,
          sweepCyPct: 38,
        });
        addHitFlash(0.28, 1.15);
      }
      break;
    }

    // =========================================================================
    // 16. STARIAX (Cohesive Venomous Acrobat — ZERO Red Particles, ZERO Clouds)
    // =========================================================================
    case 'stariax_dagas_dobles': {
      addSlashSprite('/assets/combat/stariax_vfx_slash.webp', {
        fromX: a.ex,
        fromY: a.ey,
        widthPx: Math.round(186 * eFit),
        delayMs: 0,
        durationMs: 500,
        rotateDeg: -6,
        glowColor: '#4ade80',
        sweepMode: 'linear',
        sweepDirDeg: 120,
      });
      addMagorditoImpact({
        delaySec: 0.14,
        corePrefab: 'hit_light_a_green',
      });
      addOno('/assets/combat/edacorn_vfx_slash.webp', 140, 88, -9);
      if (tier >= 2) {
        addSlashSprite('/assets/combat/stariax_vfx_slash.webp', {
          fromX: a.ex,
          fromY: a.ey,
          widthPx: Math.round(180 * eFit),
          delayMs: tier === 3 ? 115 : 150,
          durationMs: 490,
          rotateDeg: 18,
          flipX: true,
          glowColor: '#4ade80',
          sweepMode: 'linear',
          sweepDirDeg: 120,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/stariax_vfx_slash.webp', {
          fromX: a.ex,
          fromY: a.ey,
          widthPx: Math.round(202 * eFit),
          delayMs: 230,
          durationMs: 520,
          rotateDeg: -18,
          glowColor: '#a855f7',
          sweepMode: 'linear',
          sweepDirDeg: 120,
        });
      }
      break;
    }

    case 'stariax_pirueta': {
      addSlashSprite('/assets/combat/stariax_vfx_pirueta.webp', {
        fromX: a.ex,
        fromY: a.ey,
        widthPx: Math.round(178 * eFit),
        delayMs: 0,
        durationMs: 620,
        rotateDeg: 0,
        spinDeg: 220,
        glowColor: '#c084fc',
        sweepMode: 'arc-cw',
        sweepStartDeg: 0,
        sweepSpanDeg: 360,
        sweepCxPct: 50,
        sweepCyPct: 50,
      });
      addMagorditoImpact({
        delaySec: 0.16,
        corePrefab: 'hit_light_a_green',
        auraPrefab: 'wind_zone',
        auraHueShiftDeg: 110,
      });
      addOno('/assets/combat/edacorn_vfx_slosh.webp', 165, 88, -7);
      break;
    }

    case 'stariax_escupitajo':
    case 'lluvia_caustica': {
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/stariax_vfx_bola_veneno_f1.webp',
        frames: [
          '/assets/combat/stariax_vfx_bola_veneno_f1.webp',
          '/assets/combat/stariax_vfx_bola_veneno_f2.webp',
          '/assets/combat/stariax_vfx_bola_veneno_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(98 * hFit),
        delayMs: 0,
        durationMs: 650,
        spinDeg: -660,
        glowColor: '#4ade80',
        sweepMode: 'orb',
        chargeFrac: 0.25,
        arcWorldY: 0.2,
      });
      cfxr.push({
        prefabId: 'bubbles_hit',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.05,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        hueShiftDeg: -85,
        satMul: 1.3,
        delaySec: 0.16,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.42,
          arcY: 0.2,
          ease: 'linear',
          scaleFrom: 0.45,
          scaleTo: 1.38,
        },
        stopEmissionAfterSec: 0.45,
        maxLifeSec: 1.2,
      });
      sprites.push({
        kind: 'impact',
        src: '/assets/combat/stariax_vfx_saliva.webp',
        fromX: a.ex,
        fromY: a.ey,
        widthPx: Math.round(178 * eFit),
        delayMs: 560,
        durationMs: 480,
        glowColor: '#4ade80',
      });
      addMagorditoImpact({
        delaySec: 0.56,
        corePrefab: 'explosion_green_hdr',
        scaleMul: 1.1,
      });
      addOno('/assets/combat/edacorn_vfx_slosh.webp', 575, 90, -8);
      break;
    }

    // =========================================================================
    // 17. PERSEO (Cohesive Cryomancer — Pure CFXR3 Ice Shield & Iceball A)
    // =========================================================================
    case 'perseo_proyectil_hielo': {
      const bolts = tier === 3 ? 3 : tier === 2 ? 2 : 1;
      addCastPortal(0.0, 0.85, { hueShiftDeg: 6 });
      for (let i = 0; i < bolts; i++) {
        const dSec = i * 0.11;
        const dy = (i - (bolts - 1) / 2) * 0.026;
        addSpriteProj('/assets/combat/perseo_vfx_ice_bolt.webp', Math.round(dSec * 1000), 255, 80, {
          fromY: a.handY + dy,
          toY: a.ey + dy * 0.6,
          glowColor: '#38bdf8',
        });
      }
      addMagorditoImpact({
        delaySec: 0.24,
        corePrefab: 'hit_ice_b',
        accentPrefab: 'hit_ice_debris',
      });
      addOno('/assets/combat/arlem_vfx_slash.webp', 250, 84, -8);
      break;
    }

    case 'perseo_espada_hielo': {
      // perseo_attack.webp: tajo curvo descendente glacial (arriba-der -> arco exterior -> abajo-der)
      addSlashSprite('/assets/combat/perseo_vfx_ice_slash.webp', {
        widthPx: Math.round(210 * eFit),
        delayMs: 0,
        durationMs: 520,
        rotateDeg: -6,
        flipX: true,
        glowColor: '#38bdf8',
        sweepMode: 'arc-cw',
        sweepStartDeg: 340,
        sweepSpanDeg: 265,
        sweepCxPct: 44,
        sweepCyPct: 50,
      });
      addMagorditoImpact({
        delaySec: 0.13,
        corePrefab: 'hit_ice_a',
        accentPrefab: 'hit_ice_debris',
      });
      addOno('/assets/combat/arlem_vfx_slash.webp', 150, 90, -8);
      if (tier >= 2) {
        addSlashSprite('/assets/combat/perseo_vfx_ice_slash.webp', {
          widthPx: Math.round(204 * eFit),
          delayMs: tier === 3 ? 120 : 145,
          durationMs: 510,
          rotateDeg: 10,
          flipX: true,
          flipY: true,
          glowColor: '#7dd3fc',
          sweepMode: 'arc-ccw',
          sweepStartDeg: 200,
          sweepSpanDeg: 265,
          sweepCxPct: 44,
          sweepCyPct: 50,
        });
      }
      if (tier === 3) {
        addSlashSprite('/assets/combat/perseo_vfx_ice_slash.webp', {
          widthPx: Math.round(236 * eFit),
          delayMs: 245,
          durationMs: 540,
          rotateDeg: -14,
          flipX: true,
          glowColor: '#38bdf8',
          sweepMode: 'arc-cw',
          sweepStartDeg: 340,
          sweepSpanDeg: 270,
          sweepCxPct: 44,
          sweepCyPct: 50,
        });
        addHitFlash(0.28, 1.1, { hueShiftDeg: 185 });
      }
      break;
    }

    case 'perseo_bola_hielo': {
      // Multi-frame animated GPU-shaded crystalline Iceball matching Prometeo's comic vortex style!
      // Launches straight from Perseo's raised glowing left hand, growing small -> giant + Iceball A + Ice Trail -> glacial explosion!
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/perseo_vfx_bola_hielo_f1.webp',
        frames: [
          '/assets/combat/perseo_vfx_bola_hielo_f1.webp',
          '/assets/combat/perseo_vfx_bola_hielo_f2.webp',
          '/assets/combat/perseo_vfx_bola_hielo_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(108 * hFit),
        delayMs: 0,
        durationMs: 700,
        spinDeg: -720,
        glowColor: '#38bdf8',
        sweepMode: 'orb',
        chargeFrac: 0.285,
        arcWorldY: 0.2,
      });
      cfxr.push({
        prefabId: 'iceball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.7,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: 0.2,
        prewarmSec: 0.25,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.43,
          arcY: 0.2,
          ease: 'linear',
          scaleFrom: 0.44,
          scaleTo: 1.48,
        },
        stopEmissionAfterSec: 0.46,
        maxLifeSec: 1.3,
      });
      addMagorditoImpact({
        delaySec: 0.61,
        corePrefab: 'hit_ice_a',
        ringPrefab: 'wave_explosion_blue',
        accentPrefab: 'hit_ice_debris',
        scaleMul: 1.15,
      });
      break;
    }

    // =========================================================================
    // 18. LYMEIR (Cohesive Lantern Grimoire Sage)
    // =========================================================================
    case 'lymeir_saeta_farol': {
      addCastPortal(0.0, 0.85, { hueShiftDeg: 6 });
      addSpriteProj('/assets/combat/lymeir_vfx_saeta.webp', 15, 280, 82, {
        flipX: true,
        rotateDeg: a.aimAngleCssDeg - 34,
        arcPx: -18,
        glowColor: '#22d3ee',
      });
      addMagorditoImpact({
        delaySec: 0.26,
        corePrefab: 'hit_light_a',
        auraPrefab: 'shiny_star_field',
      });
      break;
    }

    case 'lymeir_grimorio_tricolor': {
      addCastPortal(0.0, 0.85, { hueShiftDeg: 175 });
      sprites.push({
        kind: 'orb',
        src: '/assets/combat/lymeir_vfx_bola_tricolor_f1.webp',
        frames: [
          '/assets/combat/lymeir_vfx_bola_tricolor_f1.webp',
          '/assets/combat/lymeir_vfx_bola_tricolor_f2.webp',
          '/assets/combat/lymeir_vfx_bola_tricolor_f3.webp',
        ],
        frameFps: 14,
        fromX: a.handX,
        fromY: a.handY,
        toX: a.ex,
        toY: a.ey,
        widthPx: Math.round(106 * hFit),
        delayMs: 0,
        durationMs: 690,
        spinDeg: -700,
        glowColor: '#fbbf24',
        sweepMode: 'orb',
        chargeFrac: 0.28,
        arcWorldY: 0.22,
      });
      cfxr.push({
        prefabId: 'lightball_a_trail',
        x: a.handX,
        y: a.handY,
        scale: 0.28 * hFit * 1.45,
        eulerDeg: [0, 90, a.aimAngleUnityDeg],
        delaySec: 0.19,
        prewarmSec: 0.22,
        travelTo: {
          x: a.ex,
          y: a.ey,
          durationSec: 0.43,
          arcY: 0.22,
          ease: 'linear',
          scaleFrom: 0.44,
          scaleTo: 1.46,
        },
        stopEmissionAfterSec: 0.46,
        maxLifeSec: 1.25,
      });
      addMagorditoImpact({
        delaySec: 0.6,
        corePrefab: 'hit_magic_stars_rainbow',
        ringPrefab: 'fire_explosion_rainbow',
        scaleMul: 1.15,
      });
      break;
    }

    case 'lymeir_luz_vigilante': {
      addHeroAura('resurrection_light', 1.1, 0.9);
      cfxr.push({
        prefabId: 'sky_rays',
        x: a.hx,
        y: a.hy - 0.16,
        scale: 0.72 * hFit,
        stopEmissionAfterSec: 0.75,
        maxLifeSec: 1.4,
      });
      break;
    }

    // =========================================================================
    // GENERIC / ULTIMATE FALLBACKS
    // =========================================================================
    case 'estocada_sombra':
      addLinesPoof('hero', 0.0, 0.85);
      addSlashSprite('/assets/combat/enemy_vfx_ebony_sword.webp', {
        widthPx: Math.round(182 * eFit),
        delayMs: 0,
        durationMs: 570,
        rotateDeg: -8,
        glowColor: '#a855f7',
        sweepMode: 'arc-ccw',
        sweepStartDeg: 40,
        sweepSpanDeg: 285,
        sweepCxPct: 54,
        sweepCyPct: 44,
      });
      addHitFlash(0.14, 0.9);
      cfxr.push({ prefabId: 'disintegrate_hdr', x: a.ex, y: a.ey, scale: 0.36 * eFit, delaySec: 0.15, maxLifeSec: 1.4 });
      addOno('/assets/combat/arlem_vfx_slash.webp', 150, 88, -8);
      break;

    case 'estallido_sonico':
    case 'pulso_mental':
      addHitFlash(0.0, 0.95);
      cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.46 * eFit, maxLifeSec: 1.5 });
      cfxr.push({ prefabId: 'hit_magic_stars_rainbow', x: a.ex, y: a.ey, scale: 0.52 * eFit, delaySec: 0.06, maxLifeSec: 1.4 });
      cfxr.push({ prefabId: 'firework_glows_cyan_purple', x: a.ex, y: a.ey, scale: 0.44 * eFit, delaySec: 0.1, maxLifeSec: 1.4 });
      break;

    case 'cataclismo_astral':
    case 'dios_oscuro':
      addHitFlash(0.0, 1.15);
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: a.ex, y: a.ey, scale: 0.44 * eFit, maxLifeSec: 1.6 });
      cfxr.push({ prefabId: 'enemy_explosion_lit', x: a.ex, y: a.ey, scale: 0.34 * eFit, delaySec: 0.06, maxLifeSec: 1.6 });
      cfxr.push({ prefabId: 'wave_explosion_purple', x: a.ex, y: a.ey, scale: 0.5 * eFit, delaySec: 0.1, maxLifeSec: 1.6 });
      cfxr.push({ prefabId: 'falling_stars', x: a.ex, y: a.ey - 0.14, scale: 0.5 * eFit, stopEmissionAfterSec: 0.65, maxLifeSec: 1.5 });
      cfxr.push({ prefabId: 'disintegrate_hdr', x: a.ex, y: a.ey, scale: 0.38 * eFit, delaySec: 0.18, maxLifeSec: 1.5 });
      break;

    // =========================================================================
    // ENEMY / CREATURE VFX (Araknoide & Medusa)
    // =========================================================================
    case 'araknoide_claw':
      addSlashSprite('/assets/combat/enemy_vfx_claw_slash.webp', {
        fromX: a.hx,
        fromY: a.hy,
        widthPx: Math.round(158 * hFit),
        delayMs: 0,
        durationMs: 540,
        rotateDeg: 0,
        glowColor: '#4ade80',
        sweepMode: 'linear',
        sweepDirDeg: 225,
      });
      cfxr.push({ prefabId: 'hit_light_a_green', x: a.hx, y: a.hy, scale: 0.46 * hFit, delaySec: 0.12, maxLifeSec: 1.2 });
      break;

    case 'araknoide_silk':
      cfxr.push({ prefabId: 'poison_cloud', x: a.hx, y: a.hy, scale: 0.42 * hFit, hueShiftDeg: 140, stopEmissionAfterSec: 0.6, maxLifeSec: 1.4 });
      cfxr.push({ prefabId: 'bubbles_whirl', x: a.hx, y: a.hy, scale: 0.38 * hFit, stopEmissionAfterSec: 0.55, maxLifeSec: 1.3 });
      break;

    case 'araknoide_death':
      cfxr.push({ prefabId: 'explosion_green_hdr', x: a.ex, y: a.ey, scale: 0.42 * eFit, maxLifeSec: 1.5 });
      cfxr.push({ prefabId: 'poison_cloud_skulls', x: a.ex, y: a.ey, scale: 0.4 * eFit, delaySec: 0.05, stopEmissionAfterSec: 0.6, maxLifeSec: 1.5 });
      break;

    case 'medusa_electric':
      cfxr.push({ prefabId: 'electric_explosion', x: a.hx, y: a.hy, scale: 0.4 * hFit, maxLifeSec: 1.4 });
      cfxr.push({ prefabId: 'hit_electric_b', x: a.hx, y: a.hy, scale: 0.5 * hFit, delaySec: 0.06, maxLifeSec: 1.3 });
      break;

    case 'medusa_sting':
      cfxr.push({ prefabId: 'hit_electric_c', x: a.hx, y: a.hy, scale: 0.48 * hFit, hueShiftDeg: 95, maxLifeSec: 1.3 });
      cfxr.push({ prefabId: 'poison_cloud_purple', x: a.hx, y: a.hy, scale: 0.36 * hFit, delaySec: 0.05, stopEmissionAfterSec: 0.5, maxLifeSec: 1.4 });
      break;
  }

  return { cfxr, sprites };
}

export function buildPerseoDetonationSpawns(enemyFrame?: EnemyVfxFrame): JmoSpawnOptions[] {
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;
  const eFit = Math.min(1.38, Math.max(0.65, (ef.height ?? 0.46) / 0.46));
  return [
    { prefabId: 'sparks_hit_omni', x: ef.x, y: ef.y, scale: 0.34 * eFit, hueShiftDeg: 145, maxLifeSec: 0.7 },
    { prefabId: 'hit_ice_a', x: ef.x, y: ef.y, scale: 0.58 * eFit, maxLifeSec: 1.5 },
    { prefabId: 'hit_ice_debris', x: ef.x, y: ef.y, scale: 0.64 * eFit, delaySec: 0.04, maxLifeSec: 1.5 },
    { prefabId: 'hit_ice_a_ground', x: ef.x, y: Math.min(0.9, ef.y + (ef.height ?? 0.46) * 0.43) - 0.02, scale: 0.46 * eFit, eulerDeg: [28, 0, 0], delaySec: 0.06, maxLifeSec: 1.5 },
    { prefabId: 'wave_explosion_blue', x: ef.x, y: ef.y, scale: 0.48 * eFit, delaySec: 0.08, maxLifeSec: 1.5 },
  ];
}
