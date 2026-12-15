import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { DEFAULT_ENEMY_FRAME } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { DEFAULT_HERO_FRAME } from '../utils/heroVfxFrame';
import type { HeroSkillVfxBundle, HeroSpriteCue } from './heroJmoSkillRecipes';
import type { JmoSpawnOptions } from './jmoCfxrTypes';

export interface EnemyJmoProfileInput {
  mode: string;
  particles: string;
  accentColor: string;
  spriteSrc: string;
  secondarySpriteSrc?: string;
  impactSrc?: string;
  isUlt?: boolean;
  isSpecial?: boolean;
  dndDamageType?: string;
}

const BAKED_ENEMY_TRAILS = new Set<string>([
  'enemy_vfx_axe_cleave',
  'enemy_vfx_claw_slash',
  'enemy_vfx_dagger_slash',
  'enemy_vfx_devorador_mordisco',
  'enemy_vfx_devorador_slash',
  'enemy_vfx_ebony_sword',
  'enemy_vfx_fang_bite',
  'enemy_vfx_glacial_slash',
  'enemy_vfx_goblin_tajo',
  'enemy_vfx_slam_crush',
  'enemy_vfx_spear_thrust',
  'enemy_vfx_spiked_club',
  'enemy_vfx_tajo_cyan',
  'enemy_vfx_voraz_corte_espada',
  'guardia_vfx_espada_tajo',
  'guardia_vfx_escudo_embestida',
  'guardia_vfx_maza_aplastar',
  'ignivrax_vfx_claw_slash',
  'ignivrax_vfx_bite',
  'cryovain_vfx_garra_hielo',
  'cryovain_vfx_mordisco',
  'elemental_aire_vfx_tajo',
  'soldado_no_muerto_vfx_tajo',
  'perro_asalvajado_vfx_dentellada',
  'durnik_vfx_martillo',
  'no_muerto_vfx_slam',
]);

function resolveBakedTrailSrc(spriteSrc: string): string {
  const file = spriteSrc.split('/').pop() ?? '';
  const base = file.replace(/\.webp$/i, '');
  if (BAKED_ENEMY_TRAILS.has(base)) {
    return `/assets/combat/baked_trails/${base}.webp`;
  }
  return spriteSrc;
}

function defaultOnoFor(mode: string, particles: string, impactSrc?: string): string {
  if (impactSrc && impactSrc.includes('_ono_')) return impactSrc;
  if (impactSrc && (impactSrc.includes('_vfx_bonk') || impactSrc.includes('_vfx_slash') || impactSrc.includes('_vfx_slosh') || impactSrc.includes('_vfx_boom') || impactSrc.includes('_vfx_zap') || impactSrc.includes('_vfx_bang'))) {
    return impactSrc;
  }
  if (particles === 'frost' || particles === 'cryo_blizzard' || particles === 'icespear_cyan') {
    return '/assets/combat/enemy_ono_glacial_slash.webp';
  }
  if (particles === 'lightning' || particles === 'shaman_lightning') {
    return '/assets/combat/giovani_vfx_zap.webp';
  }
  if (particles === 'acid' || particles === 'putrid_flies' || particles === 'bramble_spores') {
    return '/assets/combat/edacorn_vfx_slosh.webp';
  }
  if (particles === 'fire') {
    return '/assets/combat/prometeo_vfx_boom.webp';
  }
  if (
    mode.includes('smash') ||
    mode.includes('slam') ||
    mode.includes('stomp') ||
    mode.includes('pisoton') ||
    mode.includes('bash') ||
    mode.includes('fist')
  ) {
    return '/assets/combat/bugbear_ono_bonk.webp';
  }
  if (mode.includes('arrow') || mode.includes('bolt') || mode.includes('spine')) {
    return '/assets/combat/enemy_ono_twang.webp';
  }
  if (mode.includes('blunderbuss') || mode.includes('grenade')) {
    return '/assets/combat/prometeo_vfx_boom.webp';
  }
  if (mode.includes('roar')) {
    return '/assets/combat/guardia_ono_roar.webp';
  }
  return '/assets/combat/guardia_ono_zash.webp';
}

export function buildEnemyJmoSkillBundle(
  profile: EnemyJmoProfileInput,
  enemyFrame?: EnemyVfxFrame,
  heroFrame?: HeroVfxFrame,
): HeroSkillVfxBundle {
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;
  const hf = heroFrame ?? DEFAULT_HERO_FRAME;

  const isUlt = Boolean(profile.isUlt);
  const isSpecial = Boolean(profile.isSpecial);
  const tier: 1 | 2 | 3 = isUlt ? 3 : isSpecial ? 2 : 1;
  const tierMul = tier === 3 ? 1.15 : tier === 2 ? 1.07 : 1.0;

  const eScale = Math.min(1.35, Math.max(0.65, (ef.height ?? 0.46) / 0.46));
  const hScale = Math.min(1.15, Math.max(0.42, hf.scaleMul ?? 1));
  const eFit = eScale * tierMul;
  const hFit = hScale * tierMul;

  // Launch origin on the enemy (weapon tip / mouth)
  const srcX =
    ef.left !== undefined
      ? Math.min(0.94, Math.max(0.50, ef.left + ef.width * (ef.tipFx ?? 0.14)))
      : Math.min(0.92, Math.max(0.52, ef.x - (ef.width ?? 0.2) * 0.42));
  const srcY =
    ef.top !== undefined
      ? Math.min(0.84, Math.max(0.14, ef.top + ef.height * (ef.tipFy ?? 0.36)))
      : Math.min(0.82, Math.max(0.16, ef.y - (ef.height ?? 0.46) * 0.12));

  // Target anchor on the hero (Right -> Left!)
  const tx = hf.x;
  const ty = hf.y;
  const targetFeetX = hf.feetXPct / 100;
  const targetFeetY = Math.min(0.88, hf.y + 0.17 * hScale);

  const aimAngleUnityDeg = (Math.atan2(-(ty - srcY), tx - srcX) * 180) / Math.PI;
  const aimAngleCssDeg = (Math.atan2(ty - srcY, tx - srcX) * 180) / Math.PI;

  const cfxr: JmoSpawnOptions[] = [];
  const sprites: HeroSpriteCue[] = [];

  const onoSrc = defaultOnoFor(profile.mode, profile.particles, profile.impactSrc);

  const ONO_SCATTER: Array<[number, number, number]> = [
    [-0.08, -0.22, -13],
    [0.09, -0.17, 13],
    [-0.06, -0.09, -8],
    [0.10, -0.25, 15],
    [0.0, -0.28, -5],
  ];

  const addHeroOno = (src: string, delayMs: number, idx = 0, baseWidthPx = 78) => {
    const [dx, dy, rot] = ONO_SCATTER[idx % ONO_SCATTER.length];
    sprites.push({
      kind: 'ono',
      src,
      fromX: Math.min(0.84, Math.max(0.10, tx + dx)),
      fromY: Math.max(0.12, Math.min(0.78, ty + dy)),
      widthPx: Math.min(156, Math.round(baseWidthPx * 1.25 * hFit)),
      delayMs,
      durationMs: 520,
      rotateDeg: rot,
    });
  };

  const addEnemyMeleeTrail = (
    spriteSrc: string,
    opts: {
      delayMs: number;
      durationMs?: number;
      sizeMul?: number;
      rotateDeg?: number;
      dx?: number;
      dy?: number;
      flipX?: boolean;
      flipY?: boolean;
      sweepMode?: 'arc-ccw' | 'arc-cw';
    },
  ) => {
    const src = resolveBakedTrailSrc(spriteSrc);
    sprites.push({
      kind: 'slash',
      src,
      fromX: Math.min(0.86, Math.max(0.10, tx + (opts.dx ?? 0.01))),
      fromY: Math.min(0.84, Math.max(0.14, ty + (opts.dy ?? 0))),
      widthPx: Math.round(162 * (opts.sizeMul ?? 1) * hScale),
      enemySizeRatio: 0.94 * (opts.sizeMul ?? 1),
      delayMs: opts.delayMs,
      durationMs: opts.durationMs ?? 190,
      rotateDeg: opts.rotateDeg ?? 26,
      flipX: opts.flipX ?? true, // Oriented Right -> Left onto hero
      flipY: opts.flipY,
      blend: 'normal',
      sweepMode: opts.sweepMode ?? 'arc-cw',
    });
  };

  // Element-matched CFXR hit helper (zero flat ring auras, zero solid-quad prefabs!)
  const pushElementHit = (delaySec: number, scaleMul = 1.0, atFeet = false) => {
    const p = profile.particles;
    const x = atFeet ? targetFeetX : tx;
    const y = atFeet ? targetFeetY : ty;
    const s = hFit * scaleMul;

    if (p === 'frost' || p === 'cryo_blizzard' || p === 'icespear_cyan') {
      cfxr.push({ prefabId: 'hit_ice_a', x, y, scale: 0.44 * s, delaySec });
      cfxr.push({ prefabId: 'hit_ice_debris', x, y, scale: 0.42 * s, delaySec: delaySec + 0.01 });
      if (tier >= 2) cfxr.push({ prefabId: 'wave_explosion_blue', x, y: targetFeetY, scale: 0.48 * s, delaySec: delaySec + 0.02 });
    } else if (p === 'fire') {
      cfxr.push({ prefabId: 'hit_fire_a', x, y, scale: 0.44 * s, delaySec });
      cfxr.push({ prefabId: 'sparks_exp_double', x, y, scale: 0.40 * s, delaySec: delaySec + 0.01 });
      if (tier >= 2) cfxr.push({ prefabId: 'fire_explosion_a', x, y, scale: 0.48 * s, delaySec: delaySec + 0.02 });
    } else if (p === 'lightning' || p === 'shaman_lightning') {
      cfxr.push({ prefabId: 'hit_electric_a', x, y, scale: 0.44 * s, delaySec });
      cfxr.push({ prefabId: 'lightning_impact', x, y, scale: 0.42 * s, delaySec: delaySec + 0.01 });
      if (tier >= 2) cfxr.push({ prefabId: 'electric_explosion', x, y, scale: 0.48 * s, delaySec: delaySec + 0.02 });
    } else if (p === 'acid' || p === 'putrid_flies' || p === 'bramble_spores') {
      cfxr.push({ prefabId: 'poison_cloud', x, y, scale: 0.46 * s, delaySec });
      cfxr.push({ prefabId: 'bubbles_hit', x, y, scale: 0.42 * s, hueShiftDeg: -65, delaySec: delaySec + 0.01 });
      if (tier >= 2) cfxr.push({ prefabId: 'water_splash', x, y: targetFeetY, scale: 0.46 * s, hueShiftDeg: -65, delaySec: delaySec + 0.02 });
    } else if (p === 'void' || p === 'lifesteal' || p === 'midas_arcane') {
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x, y, scale: 0.46 * s, delaySec });
      cfxr.push({ prefabId: 'sparks_hit_omni', x, y, scale: 0.34 * s, hueShiftDeg: 255, delaySec });
      if (tier >= 2) cfxr.push({ prefabId: 'wave_explosion_purple', x, y: targetFeetY, scale: 0.50 * s, delaySec: delaySec + 0.02 });
    } else {
      // Steel / Blood / Physical / Sparks
      cfxr.push({ prefabId: 'hit_light_b', x, y, scale: 0.42 * s, delaySec });
      cfxr.push({ prefabId: 'sparks_exp_straight_double', x, y, scale: 0.40 * s, delaySec: delaySec + 0.01 });
      cfxr.push({ prefabId: 'blood_directional', x: tx - 0.02, y: ty, scale: 0.24 * s, eulerDeg: [0, 90, 165], delaySec: delaySec + 0.01 });
      if (tier >= 2) cfxr.push({ prefabId: 'sparks_explosion_hdr', x, y, scale: 0.44 * s, delaySec: delaySec + 0.02 });
    }
  };

  const mode = profile.mode;

  // =========================================================================
  // 1. MELEE SLASHES, CLAWS, AXES, SCYTHES, BITES (Sequential X-Combos!)
  // =========================================================================
  if (
    mode === 'sword_slash' ||
    mode === 'dagger_slash' ||
    mode === 'claw_swipe' ||
    mode === 'axe_cleave' ||
    mode === 'scythe_slash' ||
    mode === 'shield_sword_ult' ||
    mode === 'dragon_claw_slam' ||
    mode === 'ten_piedad_barrido' ||
    mode === 'fang_bite' ||
    mode === 'lifesteal_bite' ||
    mode === 'dragon_bite_frost' ||
    mode === 'dragon_bite_fire'
  ) {
    const hits = tier === 3 ? 3 : tier === 2 ? 2 : 1;
    const xSequence: Array<[number, boolean, boolean, number, number, number]> = [
      [28, true, false, 0.02, -0.02, 1.0],
      [-28, false, false, -0.02, 0.01, 1.06],
      [6, true, true, 0, 0.01, 1.14],
    ];
    for (let i = 0; i < hits; i++) {
      const startMs = 20 + i * 195;
      const hitSec = (startMs + 75) / 1000;
      const [rot, fx, fy, dx, dy, sz] = xSequence[i % xSequence.length];
      addHeroOno(onoSrc, startMs + 75, i, 78 + i * 6);
      addEnemyMeleeTrail(profile.spriteSrc, {
        delayMs: startMs,
        durationMs: i === hits - 1 ? 210 : 190,
        sizeMul: sz,
        rotateDeg: rot,
        dx,
        dy,
        flipX: fx,
        flipY: fy,
        sweepMode: i % 2 === 0 ? 'arc-cw' : 'arc-ccw',
      });
      pushElementHit(hitSec, i === hits - 1 ? 1.12 : 0.94);
    }
    if (tier === 3) {
      cfxr.push({
        prefabId: profile.particles === 'frost' || profile.particles === 'cryo_blizzard' ? 'hit_ice_a_ground' : 'hit_fire_d_ground',
        x: targetFeetX,
        y: targetFeetY,
        scale: 0.48 * hFit,
        delaySec: 0.48,
      });
    }
    return { cfxr, sprites };
  }

  // =========================================================================
  // 2. BLUNT SMASHES, CLUBS, MACES, HAMMERS, STOMPS, CRATERS, FISTS
  // =========================================================================
  if (
    mode === 'club_smash' ||
    mode === 'mace_smash' ||
    mode === 'mace_judgment_ult' ||
    mode === 'hammer_slam' ||
    mode === 'punch_slam' ||
    mode === 'shield_bash' ||
    mode === 'dragon_double_stomp' ||
    mode === 'dragon_crater_slam' ||
    mode === 'ten_piedad_pisoton' ||
    mode === 'midas_p2_fist' ||
    mode === 'midas_p2_cataclysm'
  ) {
    const slams = mode === 'dragon_double_stomp' ? 2 : tier === 3 ? 2 : 1;
    for (let i = 0; i < slams; i++) {
      const hitSec = 0.10 + i * 0.22;
      addHeroOno(onoSrc, Math.round(hitSec * 1000), i, 86 + i * 8);
      cfxr.push({ prefabId: 'explosion_quick', x: tx, y: ty, scale: 0.50 * hFit, delaySec: hitSec });
      cfxr.push({
        prefabId: profile.particles === 'frost' || profile.particles === 'cryo_blizzard' ? 'wave_explosion_blue' : 'wave_explosion_red',
        x: targetFeetX,
        y: targetFeetY,
        scale: 0.54 * hFit,
        hueShiftDeg: profile.particles === 'midas_arcane' ? 32 : 14,
        delaySec: hitSec + 0.01,
      });
      cfxr.push({ prefabId: 'smoke_poof', x: targetFeetX, y: targetFeetY, scale: 0.48 * hFit, delaySec: hitSec + 0.02 });
      pushElementHit(hitSec, 1.05, true);
    }
    if (tier === 3) {
      cfxr.push({ prefabId: 'hit_fire_d_ground', x: targetFeetX, y: targetFeetY, scale: 0.56 * hFit, delaySec: 0.34 });
      cfxr.push({ prefabId: 'sparks_explosion_hdr', x: tx, y: ty, scale: 0.54 * hFit, delaySec: 0.34 });
    }
    return { cfxr, sprites };
  }

  // =========================================================================
  // 3. SKY LIGHTNING, STATIC PULSE, BREATHS, ROARS, PRISONS, CHAINS, PLANAR
  // =========================================================================
  if (
    mode === 'lightning_bolt' ||
    mode === 'shaman_lightning' ||
    mode === 'lightning_slam' ||
    mode === 'static_pulse' ||
    mode === 'ceiling_impale'
  ) {
    const strikes = tier === 3 ? 3 : tier === 2 ? 2 : 1;
    const skyY = Math.min(0.98, targetFeetY * 1.25);
    for (let i = 0; i < strikes; i++) {
      const t = 0.03 + i * 0.11;
      const ox = (i - (strikes - 1) / 2) * 0.04;
      addHeroOno('/assets/combat/giovani_vfx_zap.webp', Math.round((t + 0.12) * 1000), i, 78);
      cfxr.push({ prefabId: 'lightning_strike', x: targetFeetX + ox, y: skyY, scale: 0.52 * hFit, delaySec: t });
      cfxr.push({
        prefabId: 'laser_blue_trail',
        x: targetFeetX + ox,
        y: 0.02,
        scale: 0.34 * hFit,
        eulerDeg: [0, 90, -90],
        delaySec: t,
        travelTo: { x: targetFeetX + ox, y: skyY, durationSec: 0.14 },
      });
      cfxr.push({ prefabId: 'lightning_impact', x: targetFeetX + ox, y: skyY, scale: 0.48 * hFit, delaySec: t + 0.14 });
    }
    if (tier >= 2) {
      cfxr.push({ prefabId: 'electric_explosion', x: tx, y: ty, scale: 0.52 * hFit, delaySec: 0.24 });
    }
    return { cfxr, sprites };
  }

  if (
    mode === 'dragon_fire_breath' ||
    mode === 'dragon_ice_breath' ||
    mode === 'dragon_frost_mist_breath' ||
    mode === 'mist_breath' ||
    mode === 'warcry_roar' ||
    mode === 'air_prison' ||
    mode === 'bulezau_touch' ||
    mode === 'ten_piedad_zarzas' ||
    mode === 'midas_p1_chains' ||
    mode === 'midas_p1_genesis' ||
    mode === 'midas_p2_crisol' ||
    mode === 'midas_p3_planar_shift'
  ) {
    const isIce = mode === 'dragon_ice_breath' || mode === 'dragon_frost_mist_breath' || profile.particles === 'frost' || profile.particles === 'cryo_blizzard';
    const isFire = mode === 'dragon_fire_breath' || profile.particles === 'fire';
    const isMidas = mode.startsWith('midas_');
    const pulses = tier === 3 ? 4 : tier === 2 ? 3 : 2;
    const flightSec = 0.20;

    for (let i = 0; i < pulses; i++) {
      const t = 0.03 + i * 0.085;
      const spreadY = (i % 2 === 0 ? -1 : 1) * 0.026;
      addHeroOno(onoSrc, Math.round((t + flightSec) * 1000), i, 74);

      if (isMidas) {
        cfxr.push({ prefabId: 'smoke_poof', x: targetFeetX, y: targetFeetY, scale: 0.50 * hFit, hueShiftDeg: 34, delaySec: t });
        cfxr.push({ prefabId: 'sparks_exp_double', x: tx, y: ty, scale: 0.48 * hFit, hueShiftDeg: 18, delaySec: t + 0.04 });
        cfxr.push({ prefabId: 'wave_explosion_purple', x: targetFeetX, y: targetFeetY, scale: 0.52 * hFit, delaySec: t + 0.08 });
      } else {
        cfxr.push({
          prefabId: isIce ? 'iceball_b_trail' : isFire ? 'fireball_b_trail_nosmoke' : 'laser_blue_trail',
          x: srcX,
          y: srcY + spreadY,
          scale: 0.34 * eFit,
          eulerDeg: [0, 90, aimAngleUnityDeg],
          delaySec: t,
          travelTo: { x: tx, y: ty + spreadY, durationSec: flightSec },
        });
        pushElementHit(t + flightSec, 0.96);
      }
    }
    if (isIce) {
      cfxr.push({ prefabId: 'disintegrate_cyan_hdr', x: tx, y: ty, scale: 0.56 * hFit, delaySec: 0.34 });
    } else if (isFire) {
      cfxr.push({ prefabId: 'fire_explosion_b', x: tx, y: ty, scale: 0.56 * hFit, delaySec: 0.34 });
    } else if (isMidas) {
      cfxr.push({ prefabId: 'smoke_poof', x: tx, y: targetFeetY, scale: 0.58 * hFit, hueShiftDeg: 34, delaySec: 0.28 });
      cfxr.push({ prefabId: 'magic_exp_purple_blue', x: tx, y: ty, scale: 0.54 * hFit, delaySec: 0.32 });
    } else {
      cfxr.push({ prefabId: 'smoke_poof', x: tx, y: targetFeetY, scale: 0.54 * hFit, delaySec: 0.28 });
    }
    return { cfxr, sprites };
  }

  // =========================================================================
  // 4. RANGED PROJECTILES (Arrows, Bolts, Spears, Bullets, Fireballs, Acid, Ice, Orbs)
  // =========================================================================
  const shots =
    mode === 'oviparo_dual_spears' || mode === 'dragon_fireballs' || mode === 'midas_p1_spears'
      ? tier === 3
        ? 4
        : 3
      : tier === 3
      ? 3
      : tier === 2
      ? 2
      : 1;
  const stepSec = 0.095;
  const flightSec = 0.19;

  for (let i = 0; i < shots; i++) {
    const launchSec = 0.03 + i * stepSec;
    const spreadY = (i - (shots - 1) / 2) * 0.026;
    const hitSec = launchSec + flightSec;

    addHeroOno(onoSrc, Math.round(hitSec * 1000), i, 70 + (i % 2) * 8);

    if (profile.spriteSrc) {
      sprites.push({
        kind: 'projectile',
        src: profile.spriteSrc,
        fromX: srcX,
        fromY: srcY + spreadY,
        toX: tx,
        toY: ty + spreadY,
        widthPx: Math.round(76 * hScale),
        delayMs: Math.round(launchSec * 1000),
        durationMs: Math.round(flightSec * 1000),
        rotateDeg: aimAngleCssDeg,
        arcPx: mode === 'grenade_throw' || mode === 'sling_stone' || mode === 'acid_glob' || mode === 'ten_piedad_escupir' ? -36 : 0,
      });
    }

    const trailPrefab =
      profile.particles === 'frost' || profile.particles === 'cryo_blizzard' || profile.particles === 'icespear_cyan'
        ? 'iceball_b_trail'
        : profile.particles === 'fire' || mode === 'blunderbuss_shot' || mode === 'grenade_throw'
        ? 'fireball_b_trail_nosmoke'
        : profile.particles === 'void' || profile.particles === 'midas_arcane'
        ? 'lightball_a_trail'
        : 'laser_orange_trail';

    cfxr.push({
      prefabId: trailPrefab,
      x: srcX,
      y: srcY + spreadY,
      scale: 0.24 * eFit,
      eulerDeg: [0, 90, aimAngleUnityDeg],
      delaySec: launchSec,
      travelTo: { x: tx, y: ty + spreadY, durationSec: flightSec * 0.92 },
    });

    pushElementHit(hitSec, 0.92);
  }

  return { cfxr, sprites };
}
