import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ENEMY_FRAME, type EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { DEFAULT_HERO_FRAME, type HeroVfxFrame } from '../utils/heroVfxFrame';

export type EnemyVfxCategory =
  | 'crimson_claw'
  | 'frost_blizzard'
  | 'shadow_needle'
  | 'earth_titan'
  | 'void_miasma'
  | 'gorgon_lightning';

export interface ActiveEnemyAttackVfxState {
  vfxType: EnemyVfxCategory;
  themeColor: string;
  dndDamageType: string;
  isUlt?: boolean;
  isSpecial?: boolean;
  hobgoblinPhase?: 1 | 2 | 3;
  skillName?: string;
  enemyConfigId?: string;
  vfxKey: number;
}

export interface EnemyAttackVfxOverlayProps {
  activeAttack: ActiveEnemyAttackVfxState | null;
  enabled?: boolean;
  /** Marco normalizado del enemigo activo: sirve para que los proyectiles nazcan en su arma. */
  enemyFrame?: EnemyVfxFrame;
  /** Marco normalizado del héroe activo (centro, pies y escala real en cada jefe). */
  heroFrame?: HeroVfxFrame;
  /** Ajusta los puntos de impacto cuando los héroes luchan al 50% de escala (p. ej. Araña Acorazada). */
  isSmallHeroScale?: boolean;
  /** Multiplicador de escala del héroe (1 normal, 0.75 Ten Piedad, 0.5 Araña Acorazada). */
  heroScaleMul?: number;
}

type DeliveryMode =
  | 'sword_slash'
  | 'dagger_slash'
  | 'spear_thrust'
  | 'oviparo_dual_spears'
  | 'shield_bash'
  | 'spear_vanguard_ult'
  | 'shield_sword_ult'
  | 'mace_smash'
  | 'mace_judgment_ult'
  | 'warcry_roar'
  | 'arrow_shot'
  | 'crossbow_bolt'
  | 'sling_stone'
  | 'club_smash'
  | 'axe_cleave'
  | 'hammer_slam'
  | 'punch_slam'
  | 'shaman_wisp'
  | 'shaman_lightning'
  | 'grenade_throw'
  | 'blunderbuss_shot'
  | 'claw_swipe'
  | 'fang_bite'
  | 'spine_shot'
  | 'acid_glob'
  | 'ice_shard'
  | 'ice_lance'
  | 'ceiling_impale'
  | 'lightning_slam'
  | 'void_orb'
  | 'lightning_bolt'
  | 'scythe_slash'
  | 'lifesteal_bite'
  | 'static_pulse'
  | 'mist_breath'
  | 'air_prison'
  | 'bulezau_touch'
  | 'bulezau_fireball'
  | 'dragon_claw_slam'
  | 'dragon_double_stomp'
  | 'dragon_bite_frost'
  | 'dragon_bite_fire'
  | 'dragon_crater_slam'
  | 'dragon_fireballs'
  | 'dragon_fire_breath'
  | 'dragon_ice_breath'
  | 'dragon_frost_mist_breath'
  | 'ten_piedad_barrido'
  | 'ten_piedad_zarzas'
  | 'ten_piedad_pisoton'
  | 'ten_piedad_escupir'
  | 'latria_groff_engullir'
  | 'latria_sonic_wave'
  | 'latria_quasit_emboscada'
  | 'latria_caballero_espada'
  | 'latria_caballero_escudo'
  | 'latria_caballero_multiataque'
  | 'latria_caballero_salto'
  | 'mehetia_garl_martillo'
  | 'mehetia_garl_escudo'
  | 'mehetia_garl_terremoto'
  | 'mehetia_astraea_plegaria'
  | 'mehetia_crawler_garras'
  | 'mehetia_emissary_orbe'
  | 'midas_p1_spears'
  | 'midas_p1_chains'
  | 'midas_p1_genesis'
  | 'midas_p2_fist'
  | 'midas_p2_crisol'
  | 'midas_p2_cataclysm'
  | 'midas_p3_planar_shift';

type ShaderKey =
  | 'none'
  | 'crimson'
  | 'crimson_claw'
  | 'steel'
  | 'icespear_steel'
  | 'icespear_shield'
  | 'icespear_fire'
  | 'icespear_crimson'
  | 'icespear_roar'
  | 'frost_cryo'
  | 'cryo_dragon'
  | 'cryo_mist'
  | 'abyssal_spear'
  | 'abyssal_void'
  | 'volt_slam'
  | 'venom_acid'
  | 'putrid_rot'
  | 'gold'
  | 'gold_slash'
  | 'goblin'
  | 'shaman_lightning'
  | 'fire'
  | 'frost'
  | 'acid'
  | 'void'
  | 'lightning'
  | 'crimson_ono_tint'
  | 'arana_fire'
  | 'spider_web'
  | 'bramble_thorn'
  | 'emerald_flame'
  | 'midas_gold_purple'
  | 'midas_planar_aaa';

type ParticlePreset =
  | 'sparks'
  | 'icespear_cyan'
  | 'icespear_shield'
  | 'icespear_roar'
  | 'blood'
  | 'dust'
  | 'splinters'
  | 'fire'
  | 'frost'
  | 'cryo_blizzard'
  | 'acid'
  | 'putrid_flies'
  | 'void'
  | 'lightning'
  | 'shaman_lightning'
  | 'lifesteal'
  | 'bramble_spores'
  | 'midas_arcane';

interface EnemyVfxProfile {
  mode: DeliveryMode;
  shader: ShaderKey;
  particles: ParticlePreset;
  accentColor: string;
  spriteSrc: string;
  secondarySpriteSrc?: string;
  flipImgX?: boolean;
  /**
   * El golpe (martillo, bandeja, puño) arranca en la punta del arma del enemigo y recorre la
   * distancia hasta el héroe, en vez de aparecer ya encima del héroe. Obligatorio en los
   * sprites espejados, cuyo arma ahora está en el lado que mira al héroe.
   */
  swingFromWeapon?: boolean;
  onoSrc?: string;
  ultOnoSrc?: string;
  onoGlowColor?: 'cyan' | 'crimson' | 'gold' | 'purple' | 'crimson_tint' | 'sickly';
  impactSrc?: string;
  alwaysDoubleSlash?: boolean;
  alwaysDualOno?: boolean;
  energyGlint?: boolean;
}

const FILTER_ID_MAP: Record<ShaderKey, string | undefined> = {
  none: undefined,
  crimson: 'url(#enemy-vfx-crimson-shader)',
  crimson_claw: 'url(#enemy-vfx-crimson-claw-shader)',
  steel: 'url(#enemy-vfx-steel-shader)',
  icespear_steel: 'url(#enemy-vfx-icespear-steel-shader)',
  icespear_shield: 'url(#enemy-vfx-icespear-shield-shader)',
  icespear_fire: 'url(#enemy-vfx-icespear-fire-shader)',
  icespear_crimson: 'url(#enemy-vfx-icespear-crimson-shader)',
  icespear_roar: 'url(#enemy-vfx-icespear-roar-shader)',
  frost_cryo: 'url(#enemy-vfx-frost-cryo-shader)',
  cryo_dragon: 'url(#enemy-vfx-cryo-dragon-shader)',
  cryo_mist: 'url(#enemy-vfx-cryo-mist-shader)',
  abyssal_spear: 'url(#enemy-vfx-abyssal-spear-shader)',
  abyssal_void: 'url(#enemy-vfx-abyssal-void-shader)',
  volt_slam: 'url(#enemy-vfx-volt-slam-shader)',
  venom_acid: 'url(#enemy-vfx-venom-acid-shader)',
  putrid_rot: 'url(#enemy-vfx-bulezau-putrid-shader)',
  gold: 'url(#enemy-vfx-gold-shader)',
  gold_slash: 'url(#enemy-vfx-gold-slash-shader)',
  goblin: 'url(#enemy-vfx-goblin-shader)',
  shaman_lightning: 'url(#enemy-vfx-shaman-lightning-shader)',
  fire: 'url(#enemy-vfx-fire-shader)',
  frost: 'url(#enemy-vfx-frost-shader)',
  acid: 'url(#enemy-vfx-acid-shader)',
  void: 'url(#enemy-vfx-void-shader)',
  lightning: 'url(#enemy-vfx-lightning-shader)',
  crimson_ono_tint: 'url(#enemy-vfx-crimson-ono-tint-shader)',
  arana_fire: 'url(#enemy-vfx-arana-fire-shader)',
  spider_web: 'url(#enemy-vfx-spider-web-shader)',
  bramble_thorn: 'url(#enemy-vfx-bramble-thorn-shader)',
  emerald_flame: 'url(#enemy-vfx-emerald-flame-shader)',
  midas_gold_purple: 'url(#enemy-vfx-midas-gold-purple-shader)',
  midas_planar_aaa: 'url(#enemy-vfx-midas-planar-shader)',
};

const ENEMY_VFX_PROFILES: Record<string, EnemyVfxProfile> = {
  // === GOBLINS ===
  goblin_daga: {
    mode: 'dagger_slash',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/enemy_vfx_goblin_tajo.webp',
    flipImgX: true,
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
    alwaysDoubleSlash: true,
    alwaysDualOno: true,
  },
  goblin_honda: {
    mode: 'sling_stone',
    shader: 'none',
    particles: 'dust',
    accentColor: '#a8a29e',
    spriteSrc: '/assets/combat/enemy_vfx_sling_stone.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
  },
  goblin_garrote: {
    mode: 'club_smash',
    shader: 'none',
    particles: 'splinters',
    accentColor: '#d97706',
    spriteSrc: '/assets/combat/enemy_vfx_spiked_club.webp',
    onoSrc: '/assets/combat/magordito_vfx_bonk.webp',
  },
  goblin_chaman: {
    mode: 'shaman_lightning',
    shader: 'shaman_lightning',
    particles: 'shaman_lightning',
    accentColor: '#34d399',
    spriteSrc: '/assets/combat/enemy_vfx_chaman_rayo.webp',
  },

  // === BANDIDOS ===
  bandido_daga: {
    mode: 'dagger_slash',
    shader: 'crimson',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_dagger_slash.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
  },
  bandido_tirador: {
    mode: 'arrow_shot',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/enemy_vfx_flecha_simple.webp',
    onoSrc: '/assets/combat/enemy_ono_twang.webp',
  },
  bandido_lider: {
    mode: 'axe_cleave',
    shader: 'crimson',
    particles: 'sparks',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/enemy_vfx_axe_cleave.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },

  // === GUARDIA DE ICESPEAR (M2: Robo no tan Justo) ===
  guardia_lanza: {
    mode: 'spear_thrust',
    shader: 'none',
    particles: 'icespear_cyan',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/aistudio/image_4437a419.webp',
    onoSrc: '/assets/combat/enemy_ono_shk.webp',
  },
  guardia_espada: {
    mode: 'sword_slash',
    shader: 'none',
    particles: 'icespear_cyan',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/aistudio/image_ddc0d845.webp',
    flipImgX: true,
    onoSrc: '/assets/combat/arlem_vfx_slash.webp',
  },
  guardia_ballesta: {
    mode: 'crossbow_bolt',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#94a3b8',
    spriteSrc: '/assets/combat/enemy_vfx_flecha_simple.webp',
    onoSrc: '/assets/combat/enemy_ono_twang.webp',
  },
  guardia_pesado: {
    mode: 'mace_smash',
    shader: 'icespear_crimson',
    particles: 'dust',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/guardia_vfx_maza_aplastar.webp',
    secondarySpriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_roar.webp',
    onoGlowColor: 'crimson',
  },

  // === ORCOS ===
  orco_lanza: {
    mode: 'spear_thrust',
    shader: 'none',
    particles: 'blood',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/aistudio/image_4437a419.webp',
    onoSrc: '/assets/combat/enemy_ono_shk.webp',
  },
  orco_hacha: {
    mode: 'axe_cleave',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#ea580c',
    spriteSrc: '/assets/combat/enemy_vfx_axe_cleave.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_corte.webp',
    ultOnoSrc: '/assets/combat/edacorn_vfx_slash.webp',
  },
  orco_caudillo: {
    mode: 'punch_slam',
    shader: 'crimson',
    particles: 'dust',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/magordito_vfx_bonk.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },

  // === GUARDIA ÁUREA ===
  guarda_negro_espada: {
    mode: 'sword_slash',
    shader: 'gold_slash',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/aistudio/image_ddc0d845.webp',
    flipImgX: true,
    onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
  },
  guarda_negro_alabarda: {
    mode: 'spear_thrust',
    shader: 'gold_slash',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/aistudio/image_4437a419.webp',
    onoSrc: '/assets/combat/enemy_ono_shk.webp',
  },
  guarda_negro_ballesta: {
    mode: 'crossbow_bolt',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#94a3b8',
    spriteSrc: '/assets/combat/enemy_vfx_flecha_simple.webp',
    onoSrc: '/assets/combat/enemy_ono_twang.webp',
  },
  guarda_negro_pesado: {
    mode: 'hammer_slam',
    shader: 'gold',
    particles: 'dust',
    accentColor: '#d97706',
    spriteSrc: '/assets/combat/enemy_vfx_spiked_club.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/magordito_vfx_bonk.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },

  // === GLADIADOR ONÍRICO (COLISEO DE LOS SUEÑOS) ===
  gladiador_onirico: {
    mode: 'sword_slash',
    shader: 'abyssal_void',
    particles: 'void',
    accentColor: '#c084fc',
    spriteSrc: '/assets/aistudio/image_ddc0d845.webp',
    flipImgX: true,
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'purple',
    energyGlint: true,
  },

  // === CAPATAZ HOBGOBLIN (3 FASES) ===
  hobgoblin_capataz_p1: {
    mode: 'hammer_slam',
    shader: 'gold',
    particles: 'dust',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/enemy_vfx_spiked_club.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/magordito_vfx_bonk.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },
  hobgoblin_capataz_p2: {
    mode: 'grenade_throw',
    shader: 'fire',
    particles: 'fire',
    accentColor: '#ea580c',
    spriteSrc: '/assets/combat/enemy_vfx_alchemical_bomb.webp',
    impactSrc: '/assets/combat/prometeo_vfx_bola.webp',
    onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },
  hobgoblin_capataz_p3: {
    mode: 'blunderbuss_shot',
    shader: 'fire',
    particles: 'fire',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/kairon_vfx_bullet.webp',
    flipImgX: true,
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/kairon_vfx_bang.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },

  // === ARAKNOIDES Y JEFES DE CUEVAS ===
  araknoide_rojo: {
    mode: 'claw_swipe',
    shader: 'crimson_claw',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_claw_slash.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  araknoide_voraz: {
    mode: 'sword_slash',
    shader: 'none',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_voraz_corte_espada.webp',
    flipImgX: true,
    onoSrc: '/assets/combat/enemy_ono_chack.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_scrook.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  araknoide_espinoso: {
    mode: 'punch_slam',
    shader: 'crimson_claw',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_espinoso_web.webp',
    impactSrc: '/assets/combat/enemy_vfx_espinoso_web.webp',
    onoSrc: '/assets/combat/enemy_ono_crash.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_crosh.webp',
    alwaysDualOno: true,
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  araknoide_oviparo: {
    mode: 'oviparo_dual_spears',
    shader: 'none',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_oviparo_lanza.webp',
    onoSrc: '/assets/combat/enemy_ono_shk.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
    onoGlowColor: 'crimson_tint',
    energyGlint: true,
  },
  // === HOGGOBLINS ENCAPUCHADOS (Callejón de Ferton) ===
  hoggoblin_encapuchado_daga: {
    mode: 'sword_slash',
    shader: 'gold_slash',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/aistudio/image_ddc0d845.webp',
    flipImgX: true,
    onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
    ultOnoSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    alwaysDoubleSlash: true,
    alwaysDualOno: true,
    onoGlowColor: 'gold',
  },
  hoggoblin_encapuchado_ballesta: {
    mode: 'crossbow_bolt',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/combat/enemy_vfx_flecha_simple.webp',
    onoSrc: '/assets/combat/enemy_ono_twang.webp',
  },
  // === BUGBEAR CRIADO (Recibidor Mansión Ferton) ===
  bugbear_criado: {
    mode: 'punch_slam',
    shader: 'gold',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/combat/bugbear_vfx_bandeja.webp',
    onoSrc: '/assets/combat/bugbear_ono_bonk.webp',
    ultOnoSrc: '/assets/combat/bugbear_ono_swiing.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
    swingFromWeapon: true,
  },
  // === DURNIK (Guardaespaldas de Ferton - Escaleras) ===
  durnik_guardaespaldas: {
    mode: 'hammer_slam',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/combat/durnik_vfx_martillo.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/durnik_ono_krak.webp',
    ultOnoSrc: '/assets/combat/durnik_ono_bamm.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
    swingFromWeapon: true,
  },
  // === GORGON DE HIERRO (Capítulo V - Primera Cámara) ===
  gorgon_metal: {
    mode: 'spear_thrust',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#10b981',
    spriteSrc: '/assets/combat/gorgon_vfx_lanza.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    alwaysDualOno: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  // === ELEMENTAL DE AIRE (Capítulo V - Segunda Cámara) ===
  elemental_aire: {
    mode: 'sword_slash',
    shader: 'none',
    particles: 'icespear_cyan',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/elemental_aire_vfx_tajo.webp',
    flipImgX: false,
    onoSrc: '/assets/combat/elemental_aire_ono_fshh.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  // === BULEZAU (Capítulo V - Tercera Cámara) ===
  bulezau: {
    mode: 'bulezau_touch',
    shader: 'putrid_rot',
    particles: 'putrid_flies',
    accentColor: '#a3e635',
    spriteSrc: '/assets/combat/bulezau_vfx_toque_humo.webp',
    onoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === CRYOVAIN, EL TIRANO BLANCO (Capítulo VI - Sangre y Hielo) ===
  cryovain_boss: {
    mode: 'dragon_claw_slam',
    shader: 'cryo_dragon',
    particles: 'cryo_blizzard',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/cryovain_vfx_garra_hielo.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  // === IGNIVRAX, EL TIRANO CARMESÍ (Mazmorra de Midas · Nivel II Jefe Final) ===
  ignivrax_boss: {
    mode: 'dragon_claw_slam',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/ignivrax_vfx_claw_slash.webp',
    swingFromWeapon: true,
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  araknoide_azul: {
    mode: 'ice_shard',
    shader: 'frost_cryo',
    particles: 'frost',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/enemy_vfx_azul_web_ball.webp',
    flipImgX: true,
    impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
    onoSrc: '/assets/combat/enemy_ono_azul_splat.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  araknoide_glacial: {
    mode: 'sword_slash',
    shader: 'frost_cryo',
    particles: 'frost',
    accentColor: '#0ea5e9',
    spriteSrc: '/assets/combat/enemy_vfx_glacial_slash.webp',
    flipImgX: true,
    impactSrc: '/assets/combat/enemy_vfx_glacial_slash.webp',
    onoSrc: '/assets/combat/enemy_ono_glacial_slash.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_glacial_shlink.webp',
    alwaysDoubleSlash: true,
    alwaysDualOno: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  semiboss_zancudo: {
    mode: 'ceiling_impale',
    shader: 'abyssal_spear',
    particles: 'void',
    accentColor: '#a855f7',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/enemy_ono_shk.webp',
    ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  semiboss_melenudo: {
    mode: 'punch_slam',
    shader: 'icespear_fire',
    particles: 'dust',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  araknoide: {
    mode: 'fang_bite',
    shader: 'abyssal_void',
    particles: 'void',
    accentColor: '#c084fc',
    spriteSrc: '/assets/combat/enemy_vfx_fang_bite.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  medusa: {
    mode: 'lightning_bolt',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#22d3ee',
    spriteSrc: '/assets/combat/smurph_vfx_rayo.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/giovani_vfx_zap.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
  },
  devorador_quitinoso: {
    mode: 'scythe_slash',
    shader: 'fire',
    particles: 'dust',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
  },
  devorador_quitinoso_p2: {
    mode: 'lifesteal_bite',
    shader: 'crimson',
    particles: 'lifesteal',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_mordisco.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'crimson',
  },
  mineral_descarga: {
    mode: 'static_pulse',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/smurph_vfx_impacto.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
  },
  // === TOMO II CAPÍTULO II: SANTUARIO — TEN PIEDAD ===
  ten_piedad: {
    mode: 'ten_piedad_barrido',
    shader: 'bramble_thorn',
    particles: 'bramble_spores',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/edacorn_vfx_slash.webp',
    impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === TOMO II CAPÍTULO III: TORRE DE LATRIA (GROFF, QUASIT, HOWLER, CABALLERO DE LA TORRE) ===
  groff_latria: {
    mode: 'claw_swipe',
    shader: 'none',
    particles: 'acid',
    accentColor: '#a3e635',
    spriteSrc: '/assets/combat/groff_vfx_zarpazo.webp',
    impactSrc: '/assets/combat/groff_vfx_engullir.webp',
    onoSrc: '/assets/combat/groff_ono_splat.svg',
    ultOnoSrc: '/assets/combat/groff_ono_chomp.svg',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  quasit_latria: {
    mode: 'claw_swipe',
    shader: 'none',
    particles: 'acid',
    accentColor: '#4ade80',
    spriteSrc: '/assets/combat/quasit_vfx_garras.webp',
    impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
    onoSrc: '/assets/combat/quasit_ono_shrik.svg',
    ultOnoSrc: '/assets/combat/quasit_ono_screech.svg',
    onoGlowColor: 'sickly',
    alwaysDoubleSlash: true,
    energyGlint: true,
  },
  howler_latria: {
    mode: 'fang_bite',
    shader: 'none',
    particles: 'blood',
    accentColor: '#c026d3',
    spriteSrc: '/assets/combat/howler_vfx_mordisco.svg',
    impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
    onoSrc: '/assets/combat/howler_ono_kranch.svg',
    ultOnoSrc: '/assets/combat/howler_ono_auuu.svg',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  caballero_torre_boss: {
    mode: 'latria_caballero_espada',
    shader: 'none',
    particles: 'icespear_cyan',
    accentColor: '#60a5fa',
    spriteSrc: '/assets/combat/caballero_vfx_espada.svg',
    impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
    onoSrc: '/assets/combat/caballero_ono_zash.svg',
    ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  // === TOMO II CAPÍTULO IV: CIUDAD SUBTERRÁNEA DE MEHETIA ===
  core_spawn_crawler: {
    mode: 'mehetia_crawler_garras',
    shader: 'crimson_claw',
    particles: 'blood',
    accentColor: '#e879f9',
    spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
    impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
    onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  core_spawn_emissary: {
    mode: 'mehetia_emissary_orbe',
    shader: 'none',
    particles: 'void',
    accentColor: '#c026d3',
    spriteSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
    impactSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
    onoSrc: '/assets/combat/mehetia_ono_psico.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  garl_vinland_boss: {
    mode: 'mehetia_garl_martillo',
    shader: 'none',
    particles: 'splinters',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/mehetia_vfx_martillo.svg',
    impactSrc: '/assets/combat/mehetia_vfx_escombros.svg',
    onoSrc: '/assets/combat/mehetia_ono_bramd.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_bramd.svg',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  dama_astraea_boss: {
    mode: 'mehetia_astraea_plegaria',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/mehetia_vfx_plegaria.svg',
    impactSrc: '/assets/combat/mehetia_vfx_plegaria.svg',
    onoSrc: '/assets/combat/mehetia_ono_plegaria.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_plegaria.svg',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  // === TOMO II CAPÍTULO V: TORRE DE LATRIA ===
  ash_zombie: {
    mode: 'punch_slam',
    shader: 'crimson',
    particles: 'dust',
    accentColor: '#94a3b8',
    spriteSrc: '/assets/combat/no_muerto_vfx_slam.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  alhoon: {
    mode: 'mehetia_emissary_orbe',
    shader: 'none',
    particles: 'void',
    accentColor: '#a855f7',
    spriteSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
    impactSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
    onoSrc: '/assets/combat/mehetia_ono_psico.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  ostrava_boss: {
    mode: 'latria_caballero_espada',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/caballero_vfx_espada.svg',
    impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
    onoSrc: '/assets/combat/caballero_ono_zash.svg',
    ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  ostrava_puppet_boss: {
    mode: 'latria_caballero_espada',
    shader: 'crimson',
    particles: 'sparks',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/caballero_vfx_espada.svg',
    impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
    onoSrc: '/assets/combat/caballero_ono_zash.svg',
    ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  // === TOMO II CAPÍTULO VI: CASTILLO DE BOLETARIA ===
  berbalang_boletaria: {
    mode: 'mehetia_crawler_garras',
    shader: 'none',
    particles: 'void',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
    impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
    onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
    ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  demonio_hueso_boletaria: {
    mode: 'latria_caballero_espada',
    shader: 'crimson',
    particles: 'acid',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
    impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
    onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
    ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  viejo_rey_allant_boss: {
    mode: 'latria_caballero_espada',
    shader: 'none',
    particles: 'void',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/caballero_vfx_espada.svg',
    impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
    onoSrc: '/assets/combat/caballero_ono_zash.svg',
    ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  allant_mugre_boss: {
    mode: 'mehetia_crawler_garras',
    shader: 'crimson',
    particles: 'void',
    accentColor: '#6b7280',
    spriteSrc: '/assets/combat/no_muerto_vfx_slam.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'purple',
  },
  // === TOMO II CAPÍTULO I: BARRACÓN ABANDONADO ===
  no_muerto: {
    mode: 'punch_slam',
    shader: 'crimson',
    particles: 'dust',
    accentColor: '#a8a29e',
    spriteSrc: '/assets/combat/no_muerto_vfx_slam.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'crimson',
  },
  soldado_no_muerto: {
    mode: 'sword_slash',
    shader: 'crimson',
    particles: 'sparks',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/soldado_no_muerto_vfx_tajo.webp',
    flipImgX: false,
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  perro_asalvajado: {
    mode: 'fang_bite',
    shader: 'crimson_claw',
    particles: 'blood',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_fang_bite.webp',
    impactSrc: '/assets/combat/perro_asalvajado_vfx_dentellada.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'crimson',
  },
  armadura_reanimada: {
    mode: 'punch_slam',
    shader: 'steel',
    particles: 'sparks',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/armadura_reanimada_vfx_runas.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  arana_acorazada_boss: {
    mode: 'dragon_claw_slam',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS: TUNDRA DE ESCARCHA (CAPÍTULO II) ===
  caballero_escarcha_boss: {
    mode: 'spear_thrust',
    shader: 'frost_cryo',
    particles: 'cryo_blizzard',
    accentColor: '#7dd3fc',
    spriteSrc: '/assets/combat/enemy_vfx_azul_web_ball.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  ciervo_tundra: {
    mode: 'spear_thrust',
    shader: 'frost_cryo',
    particles: 'cryo_blizzard',
    accentColor: '#bae6fd',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  lobo_tundra: {
    mode: 'sword_slash',
    shader: 'frost_cryo',
    particles: 'frost',
    accentColor: '#7dd3fc',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  zorro_tundra: {
    mode: 'sword_slash',
    shader: 'frost_cryo',
    particles: 'cryo_blizzard',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  conejo_tundra: {
    mode: 'ice_shard',
    shader: 'frost_cryo',
    particles: 'frost',
    accentColor: '#a5f3fc',
    spriteSrc: '/assets/combat/enemy_vfx_azul_web_ball.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO I): SOLDADOS GÓLEM DEL PANTANO ===
  insecto_joya: {
    mode: 'sword_slash',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#22c55e',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  insecto_moneda: {
    mode: 'acid_glob',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    ultOnoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  insecto_collar_perlas: {
    mode: 'spear_thrust',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#10b981',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO I): GUARDIA GÓLEM DE RESERVA ===
  aurumvorax_joven: {
    mode: 'sword_slash',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoSrc: '/assets/combat/guardia_ono_zash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  aurumvorax_alfa: {
    mode: 'spear_thrust',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#22c55e',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/guardia_ono_zash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO I): SEGADOR, ALQUIMISTA, ESCUDERO Y CENTINELA DEL PANTANO ===
  escorpion_aureo: {
    mode: 'sword_slash',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/guardia_ono_zash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  arana_coronada: {
    mode: 'acid_glob',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  escarabajo_aureo: {
    mode: 'punch_slam',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#a3e635',
    spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  murcielago_carmesi: {
    mode: 'spear_thrust',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#be123c',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS: JEFE ARAÑA ENJOYADA (VENENO) ===
  arana_joya_boss: {
    mode: 'acid_glob',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#65a30d',
    spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO I): CABALLERO DE LOS PANTANOS (VENENOS MÚLTIPLES) ===
  caballero_pantano_boss: {
    mode: 'sword_slash',
    shader: 'venom_acid',
    particles: 'acid',
    accentColor: '#22c55e',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
    onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
    ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
    onoGlowColor: 'sickly',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS: JEFE MÍMICO DE LA BÓVEDA ===
  mimico_boss: {
    mode: 'claw_swipe',
    shader: 'crimson_claw',
    particles: 'blood',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'crimson',
    alwaysDoubleSlash: true,
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (NIVEL II): CULTO DRACÓNICO ROJO ===
  kobold_alado: {
    mode: 'sword_slash',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/edacorn_vfx_slash.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_zash.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  kobold_escudo_rojo: {
    mode: 'spear_thrust',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#ef4444',
    spriteSrc: '/assets/combat/enemy_vfx_oviparo_lanza.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/enemy_ono_shlink.webp',
    ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  draco_guardian_rojo: {
    mode: 'dragon_bite_fire',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#dc2626',
    spriteSrc: '/assets/combat/ignivrax_vfx_bite.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    alwaysDualOno: true,
    onoGlowColor: 'crimson',
    energyGlint: true,
  },
  semidragon_rojo_veterano: {
    mode: 'sword_slash',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/enemy_vfx_voraz_corte_espada.webp',
    impactSrc: '/assets/combat/edacorn_vfx_slash.webp',
    onoSrc: '/assets/combat/enemy_ono_shlink.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO III): GUARDIA EGIPCIA SOLAR ===
  leon_savana: {
    mode: 'sword_slash',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  rinoceronte_savana: {
    mode: 'spear_thrust',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#fb923c',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  elefante_savana: {
    mode: 'punch_slam',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    alwaysDualOno: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  caballero_savana_boss: {
    mode: 'dragon_fireballs',
    shader: 'icespear_fire',
    particles: 'fire',
    accentColor: '#f97316',
    spriteSrc: '/assets/combat/ignivrax_vfx_fireball.webp',
    impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO IV): GUARDIA GÓLEM MAYA Y SAURIA ===
  gorila_jungla: {
    mode: 'lightning_slam',
    shader: 'volt_slam',
    particles: 'lightning',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
    alwaysDualOno: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  tigre_jungla: {
    mode: 'sword_slash',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#22d3ee',
    spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/giovani_vfx_zap.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  pantera_jungla: {
    mode: 'claw_swipe',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#06b6d4',
    spriteSrc: '/assets/combat/edacorn_vfx_slash.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/giovani_vfx_zap.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
    alwaysDoubleSlash: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  cocodrilo_jungla: {
    mode: 'spear_thrust',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#38bdf8',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
    alwaysDualOno: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  caballero_jungla_boss: {
    mode: 'spear_thrust',
    shader: 'lightning',
    particles: 'lightning',
    accentColor: '#22d3ee',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
    onoSrc: '/assets/combat/giovani_vfx_zap.webp',
    ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
    alwaysDualOno: true,
    onoGlowColor: 'cyan',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO V): GUARDIA GÓLEM FEÉRICA ===
  dragon_feerico: {
    mode: 'void_orb',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#f472b6',
    spriteSrc: '/assets/combat/barled_vfx_feerico.webp',
    impactSrc: '/assets/combat/barled_vfx_destello.webp',
    onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
    ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
    alwaysDualOno: true,
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  unicornio_feerico: {
    mode: 'spear_thrust',
    shader: 'gold_slash',
    particles: 'sparks',
    accentColor: '#f0abfc',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/barled_vfx_destello.webp',
    onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
    ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
    alwaysDualOno: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  grifo_feerico: {
    mode: 'sword_slash',
    shader: 'gold_slash',
    particles: 'sparks',
    accentColor: '#fbbf24',
    spriteSrc: '/assets/combat/enemy_vfx_claw_slash.webp',
    impactSrc: '/assets/combat/barled_vfx_destello.webp',
    onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
    ultOnoSrc: '/assets/combat/barled_vfx_feerico.webp',
    alwaysDoubleSlash: true,
    alwaysDualOno: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  caballero_feerico_boss: {
    mode: 'spear_thrust',
    shader: 'none',
    particles: 'sparks',
    accentColor: '#e879f9',
    spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
    impactSrc: '/assets/combat/barled_vfx_feerico.webp',
    onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
    ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
    alwaysDualOno: true,
    onoGlowColor: 'purple',
    energyGlint: true,
  },
  // === MAZMORRA DE MIDAS (CAPÍTULO VI): JEFA FINAL MIDAS POSEÍDA POR LA MAZMORRA ===
  midas_poseida_boss: {
    mode: 'midas_p1_spears',
    shader: 'midas_gold_purple',
    particles: 'midas_arcane',
    accentColor: '#facc15',
    spriteSrc: '/assets/combat/midas_vfx_spears.webp',
    onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
    ultOnoSrc: '/assets/combat/giovani_vfx_zap.webp',
    alwaysDualOno: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  midas_poseida_boss_p2: {
    mode: 'midas_p2_fist',
    shader: 'midas_gold_purple',
    particles: 'midas_arcane',
    accentColor: '#f59e0b',
    spriteSrc: '/assets/combat/midas_vfx_colossus_fist.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
    alwaysDualOno: true,
    onoGlowColor: 'gold',
    energyGlint: true,
  },
  midas_poseida_boss_p3: {
    mode: 'midas_p3_planar_shift',
    shader: 'midas_planar_aaa',
    particles: 'midas_arcane',
    accentColor: '#facc15',
    spriteSrc: '/assets/combat/barled_vfx_destello.webp',
    impactSrc: '/assets/combat/barled_vfx_destello.webp',
    onoSrc: '/assets/combat/barled_vfx_destello.webp',
    alwaysDualOno: false,
    onoGlowColor: 'gold',
    energyGlint: false,
  },
};

function resolveEnemyProfile(attack: ActiveEnemyAttackVfxState): EnemyVfxProfile {
  const id = attack.enemyConfigId || '';
  const skillLower = (attack.skillName || '').toLowerCase();
  const isUlt = Boolean(attack.isUlt);
  const isSpecial = Boolean(attack.isSpecial);
  const dmgType = attack.dndDamageType || '';

  // Soldados Gólem del Pantano (Mazmorra de Midas · Capítulo I)
  if (id === 'insecto_joya') {
    if (isUlt || isSpecial || skillLower.includes('ponzo') || skillLower.includes('tóxic')) {
      return {
        ...ENEMY_VFX_PROFILES.insecto_joya,
        mode: 'acid_glob',
        spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return ENEMY_VFX_PROFILES.insecto_joya;
  }

  if (id === 'insecto_moneda') {
    if (isUlt || isSpecial || skillLower.includes('espora') || skillLower.includes('ácid') || skillLower.includes('lodo')) {
      return {
        ...ENEMY_VFX_PROFILES.insecto_moneda,
        mode: 'acid_glob',
        spriteSrc: '/assets/combat/bulezau_vfx_bola_putrida.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.insecto_moneda,
      mode: 'acid_glob',
      spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
    };
  }

  if (id === 'insecto_collar_perlas') {
    if (isUlt || isSpecial || skillLower.includes('toxina') || skillLower.includes('guja') || skillLower.includes('zarza')) {
      return {
        ...ENEMY_VFX_PROFILES.insecto_collar_perlas,
        mode: 'acid_glob',
        spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return ENEMY_VFX_PROFILES.insecto_collar_perlas;
  }

  // Segador, Escudero y Alquimista Gólem del Pantano (Mazmorra de Midas · Capítulo I)
  if (id === 'escorpion_aureo') {
    const base = ENEMY_VFX_PROFILES.escorpion_aureo;
    if (isUlt || isSpecial || skillLower.includes('hoz') || skillLower.includes('segador') || skillLower.includes('furia')) {
      return {
        ...base,
        mode: 'sword_slash',
        spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return base;
  }
  if (id === 'escarabajo_aureo') {
    const base = ENEMY_VFX_PROFILES.escarabajo_aureo;
    if (isUlt || isSpecial || skillLower.includes('maza') || skillLower.includes('fango') || skillLower.includes('lodo')) {
      return {
        ...base,
        mode: 'punch_slam',
        spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return base;
  }
  if (id === 'arana_coronada') {
    const base = ENEMY_VFX_PROFILES.arana_coronada;
    if (isUlt || isSpecial || skillLower.includes('espora') || skillLower.includes('ácid')) {
      return {
        ...base,
        mode: 'acid_glob',
        spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return base;
  }
  if (id === 'murcielago_carmesi') {
    const base = ENEMY_VFX_PROFILES.murcielago_carmesi;
    if (isUlt || isSpecial || skillLower.includes('drenante') || skillLower.includes('alabarda')) {
      return {
        ...base,
        mode: 'acid_glob',
        spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        alwaysDualOno: true,
      };
    }
    return base;
  }

  // Boss: Aracnia, la Viuda Enjoyada (mismo repertorio que la Araña Acorazada, pero veneno)
  if (id === 'arana_joya_boss') {
    if (isUlt || skillLower.includes('aliento')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_joya_boss,
        mode: 'dragon_ice_breath',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#84cc16',
        spriteSrc: '/assets/combat/cryovain_vfx_aliento_hielo.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('bilis') || skillLower.includes('escup') || skillLower.includes('bola')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_joya_boss,
        mode: 'bulezau_fireball',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (skillLower.includes('telara')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_joya_boss,
        mode: 'ice_shard',
        shader: 'spider_web',
        particles: 'dust',
        accentColor: '#f5f5f4',
        spriteSrc: '/assets/combat/enemy_vfx_azul_web_ball.webp',
        impactSrc: '/assets/combat/enemy_vfx_espinoso_web.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.arana_joya_boss,
      mode: 'dragon_claw_slam',
      shader: 'gold_slash',
      particles: 'sparks',
      accentColor: '#eab308',
      spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
      impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
      onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
      ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
      onoGlowColor: 'gold',
      energyGlint: true,
    };
  }

  // Boss Capítulo I: Caballero de los Pantanos (ataques con todos los venenos del Capítulo I)
  if (id === 'caballero_pantano_boss') {
    if (isUlt || skillLower.includes('convergencia') || skillLower.includes('plaga')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_pantano_boss,
        mode: 'dragon_ice_breath',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#4ade80',
        spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
        ultOnoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (skillLower.includes('espora') || skillLower.includes('nacarad') || skillLower.includes('collar')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_pantano_boss,
        mode: 'acid_glob',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#84cc16',
        spriteSrc: '/assets/combat/bulezau_vfx_bola_putrida.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (skillLower.includes('bilis') || skillLower.includes('seda') || skillLower.includes('corrosiv')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_pantano_boss,
        mode: 'acid_glob',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.caballero_pantano_boss,
      mode: 'sword_slash',
      shader: 'venom_acid',
      particles: 'acid',
      accentColor: '#22c55e',
      spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
      impactSrc: '/assets/combat/enemy_vfx_fang_bite.webp',
      onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
      ultOnoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
      alwaysDoubleSlash: true,
      onoGlowColor: 'sickly',
      energyGlint: true,
    };
  }

  // Boss: Mímico de la Bóveda (Zarpazo / Mordisco / Rugido)
  if (id === 'mimico_boss') {
    if (isUlt || skillLower.includes('rugido') || dmgType === 'thunder') {
      return {
        ...ENEMY_VFX_PROFILES.mimico_boss,
        mode: 'warcry_roar',
        shader: 'crimson',
        particles: 'blood',
        accentColor: '#e11d48',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('mordisco') || dmgType === 'piercing') {
      return {
        ...ENEMY_VFX_PROFILES.mimico_boss,
        mode: 'fang_bite',
        shader: 'crimson',
        particles: 'blood',
        accentColor: '#be123c',
        spriteSrc: '/assets/combat/enemy_vfx_fang_bite.webp',
        impactSrc: '/assets/combat/enemy_vfx_devorador_mordisco.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.mimico_boss;
  }

  // Culto Dracónico Rojo (Mazmorra de Midas · Nivel II)
  if (id === 'kobold_alado') {
    if (isUlt || isSpecial || skillLower.includes('roca') || dmgType === 'bludgeoning') {
      return {
        ...ENEMY_VFX_PROFILES.kobold_alado,
        mode: 'sling_stone',
        shader: 'none',
        particles: 'dust',
        accentColor: '#d97706',
        spriteSrc: '/assets/combat/enemy_vfx_sling_stone.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDualOno: isUlt,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.kobold_alado;
  }

  if (id === 'kobold_escudo_rojo') {
    if (isSpecial || skillLower.includes('escudo') || dmgType === 'bludgeoning') {
      return {
        ...ENEMY_VFX_PROFILES.kobold_escudo_rojo,
        mode: 'shield_bash',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (isUlt || skillLower.includes('corazón') || skillLower.includes('corazon')) {
      return {
        ...ENEMY_VFX_PROFILES.kobold_escudo_rojo,
        mode: 'spear_vanguard_ult',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/enemy_vfx_oviparo_lanza.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.kobold_escudo_rojo;
  }

  if (id === 'draco_guardian_rojo') {
    if (skillLower.includes('coletazo') || skillLower.includes('cola') || (!isUlt && dmgType === 'bludgeoning')) {
      return {
        ...ENEMY_VFX_PROFILES.draco_guardian_rojo,
        mode: 'dragon_crater_slam',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/ignivrax_vfx_crater_burst.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.draco_guardian_rojo;
  }

  if (id === 'semidragon_rojo_veterano') {
    if (isUlt || skillLower.includes('aliento') || dmgType === 'fire') {
      return {
        ...ENEMY_VFX_PROFILES.semidragon_rojo_veterano,
        mode: 'dragon_fire_breath',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/ignivrax_vfx_fire_breath.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.semidragon_rojo_veterano;
  }

  // Guardia Egipcia Solar (Mazmorra de Midas · Capítulo III)
  if (id === 'leon_savana') {
    if (isUlt || isSpecial || skillLower.includes('solar') || skillLower.includes('grito') || skillLower.includes('incendi')) {
      return {
        ...ENEMY_VFX_PROFILES.leon_savana,
        mode: 'warcry_roar',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.leon_savana;
  }

  if (id === 'elefante_savana') {
    if (isUlt || isSpecial || skillLower.includes('cetro') || skillLower.includes('llamarada') || skillLower.includes('solar') || skillLower.includes('aliento')) {
      return {
        ...ENEMY_VFX_PROFILES.elefante_savana,
        mode: 'dragon_fire_breath',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/ignivrax_vfx_fire_breath.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_roar.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.elefante_savana,
      mode: 'punch_slam',
      shader: 'icespear_fire',
      particles: 'fire',
      accentColor: '#f59e0b',
      spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
      impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
      onoSrc: '/assets/combat/guardia_ono_crack.webp',
      ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
      alwaysDualOno: true,
      onoGlowColor: 'gold',
      energyGlint: true,
    };
  }

  if (id === 'caballero_savana_boss') {
    if (skillLower.includes('detonaci') || skillLower.includes('explosi')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_savana_boss,
        mode: 'warcry_roar',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/prometeo_vfx_boom.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('visor') || skillLower.includes('rayo')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_savana_boss,
        mode: 'dragon_fire_breath',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#fb923c',
        spriteSrc: '/assets/combat/ignivrax_vfx_fire_breath.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('esmeralda') || skillLower.includes('verde') || skillLower.includes('khopesh')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_savana_boss,
        mode: 'sword_slash',
        shader: 'emerald_flame',
        particles: 'acid',
        accentColor: '#22c55e',
        spriteSrc: '/assets/combat/enemy_vfx_devorador_slash.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.caballero_savana_boss,
      mode: 'dragon_fireballs',
      shader: 'icespear_fire',
      particles: 'fire',
      accentColor: '#f97316',
      spriteSrc: '/assets/combat/ignivrax_vfx_fireball.webp',
      impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
      onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
      onoGlowColor: 'gold',
      energyGlint: true,
    };
  }

  // Guardia Gólem Maya y Sauria (Mazmorra de Midas · Capítulo IV)
  if (id === 'gorila_jungla') {
    if (isUlt || isSpecial || skillLower.includes('maza') || skillLower.includes('tronad') || skillLower.includes('cataclismo')) {
      return {
        ...ENEMY_VFX_PROFILES.gorila_jungla,
        mode: 'warcry_roar',
        shader: 'shaman_lightning',
        particles: 'lightning',
        accentColor: '#22d3ee',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.gorila_jungla;
  }

  if (id === 'tigre_jungla') {
    if (isUlt || isSpecial || skillLower.includes('relámp') || skillLower.includes('embest') || skillLower.includes('macuahuitl')) {
      return {
        ...ENEMY_VFX_PROFILES.tigre_jungla,
        mode: 'lightning_bolt',
        shader: 'lightning',
        particles: 'lightning',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/smurph_vfx_rayo.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/giovani_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.tigre_jungla;
  }

  if (id === 'pantera_jungla') {
    if (isUlt || isSpecial || skillLower.includes('relámp') || skillLower.includes('acecho') || skillLower.includes('raptor')) {
      return {
        ...ENEMY_VFX_PROFILES.pantera_jungla,
        mode: 'shaman_lightning',
        shader: 'shaman_lightning',
        particles: 'lightning',
        accentColor: '#06b6d4',
        spriteSrc: '/assets/combat/enemy_vfx_chaman_rayo.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/giovani_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.pantera_jungla;
  }

  if (id === 'cocodrilo_jungla') {
    if (isUlt || isSpecial || skillLower.includes('descarga') || skillLower.includes('torment') || skillLower.includes('lanza')) {
      return {
        ...ENEMY_VFX_PROFILES.cocodrilo_jungla,
        mode: 'lightning_slam',
        shader: 'volt_slam',
        particles: 'lightning',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/smurph_vfx_rayo.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/giovani_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.cocodrilo_jungla;
  }

  if (id === 'caballero_jungla_boss') {
    if (isUlt || skillLower.includes('tempestad') || skillLower.includes('juicio')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_jungla_boss,
        mode: 'shaman_lightning',
        shader: 'shaman_lightning',
        particles: 'lightning',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/enemy_vfx_chaman_rayo.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/giovani_vfx_zap.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('descarga') || skillLower.includes('rayo')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_jungla_boss,
        mode: 'lightning_bolt',
        shader: 'lightning',
        particles: 'lightning',
        accentColor: '#22d3ee',
        spriteSrc: '/assets/combat/smurph_vfx_rayo.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/giovani_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.caballero_jungla_boss,
      mode: 'spear_vanguard_ult',
      shader: 'lightning',
      particles: 'lightning',
      accentColor: '#06b6d4',
      spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
      impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
      onoSrc: '/assets/combat/giovani_vfx_zap.webp',
      ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
      alwaysDualOno: true,
      onoGlowColor: 'cyan',
      energyGlint: true,
    };
  }

  // Guardia Gólem Feérica (Mazmorra de Midas · Capítulo V)
  if (id === 'dragon_feerico') {
    if (isUlt || skillLower.includes('tormenta') || skillLower.includes('polvo') || skillLower.includes('prismátic')) {
      return {
        ...ENEMY_VFX_PROFILES.dragon_feerico,
        mode: 'warcry_roar',
        shader: 'none',
        particles: 'sparks',
        accentColor: '#e879f9',
        spriteSrc: '/assets/combat/barled_vfx_feerico.webp',
        impactSrc: '/assets/combat/barled_vfx_destello.webp',
        onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.dragon_feerico;
  }

  if (id === 'unicornio_feerico') {
    if (isUlt || isSpecial || skillLower.includes('destello') || skillLower.includes('cuarzo') || skillLower.includes('carga')) {
      return {
        ...ENEMY_VFX_PROFILES.unicornio_feerico,
        mode: 'void_orb',
        shader: 'gold_slash',
        particles: 'sparks',
        accentColor: '#fde68a',
        spriteSrc: '/assets/combat/barled_vfx_destello.webp',
        impactSrc: '/assets/combat/barled_vfx_feerico.webp',
        onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.unicornio_feerico;
  }

  if (id === 'grifo_feerico') {
    if (isUlt || isSpecial || skillLower.includes('vendaval') || skillLower.includes('rosas') || skillLower.includes('alabarda')) {
      return {
        ...ENEMY_VFX_PROFILES.grifo_feerico,
        mode: 'warcry_roar',
        shader: 'gold_slash',
        particles: 'sparks',
        accentColor: '#fbbf24',
        spriteSrc: '/assets/combat/barled_vfx_destello.webp',
        impactSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
        onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
        ultOnoSrc: '/assets/combat/barled_vfx_feerico.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.grifo_feerico;
  }

  if (id === 'caballero_feerico_boss') {
    if (isUlt || skillLower.includes('juicio') || skillLower.includes('alas')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_feerico_boss,
        mode: 'warcry_roar',
        shader: 'none',
        particles: 'sparks',
        accentColor: '#f472b6',
        spriteSrc: '/assets/combat/barled_vfx_feerico.webp',
        impactSrc: '/assets/combat/barled_vfx_destello.webp',
        onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('runas') || skillLower.includes('encantado')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_feerico_boss,
        mode: 'void_orb',
        shader: 'none',
        particles: 'sparks',
        accentColor: '#e879f9',
        spriteSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        impactSrc: '/assets/combat/barled_vfx_feerico.webp',
        onoSrc: '/assets/combat/barled_vfx_destello.webp',
        ultOnoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.caballero_feerico_boss,
      mode: 'spear_vanguard_ult',
      shader: 'gold_slash',
      particles: 'sparks',
      accentColor: '#d946ef',
      spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
      impactSrc: '/assets/combat/barled_vfx_feerico.webp',
      onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
      ultOnoSrc: '/assets/combat/barled_vfx_destello.webp',
      alwaysDualOno: true,
      onoGlowColor: 'purple',
      energyGlint: true,
    };
  }

  // Clean skill routing for Icespear Guard Knights (Capítulo I - Robo no tan Justo)
  if (id === 'guardia_lanza') {
    return ENEMY_VFX_PROFILES.guardia_lanza;
  }

  if (id === 'guardia_espada') {
    return ENEMY_VFX_PROFILES.guardia_espada;
  }

  if (id === 'guardia_ballesta') {
    return ENEMY_VFX_PROFILES.guardia_ballesta;
  }

  if (id === 'guardia_pesado') {
    if (isUlt || skillLower.includes('juicio')) {
      return {
        ...ENEMY_VFX_PROFILES.guardia_pesado,
        mode: 'mace_judgment_ult',
        shader: 'icespear_crimson',
        particles: 'icespear_roar',
        accentColor: '#ef4444',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        onoGlowColor: 'crimson',
      };
    }
    if (isSpecial || dmgType === 'thunder' || skillLower.includes('rugido')) {
      return {
        ...ENEMY_VFX_PROFILES.guardia_pesado,
        mode: 'warcry_roar',
        shader: 'icespear_roar',
        particles: 'icespear_roar',
        accentColor: '#f43f5e',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        onoGlowColor: 'crimson',
      };
    }
    return ENEMY_VFX_PROFILES.guardia_pesado;
  }

  // Per-skill routing for Cuevas Arácnidas & Semibosses
  if (id === 'araknoide_rojo') {
    if (isUlt || skillLower.includes('embestida')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_rojo,
        mode: 'claw_swipe',
        shader: 'crimson_claw',
        particles: 'blood',
        accentColor: '#ef4444',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('furia')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_rojo,
        mode: 'fang_bite',
        shader: 'crimson_claw',
        particles: 'blood',
        accentColor: '#dc2626',
        spriteSrc: '/assets/combat/enemy_vfx_fang_bite.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/edacorn_vfx_corte.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.araknoide_rojo;
  }

  if (id === 'araknoide_azul') {
    if (isUlt || skillLower.includes('ventisca')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_azul,
        mode: 'ice_lance',
        shader: 'frost_cryo',
        particles: 'frost',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/ragnavaldr_vfx_lanza.webp',
        flipImgX: true,
        impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        onoSrc: '/assets/combat/enemy_ono_shlink.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('seda')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_azul,
        mode: 'ice_shard',
        shader: 'frost_cryo',
        particles: 'frost',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/ragnavaldr_vfx_cuchillo_hielo.webp',
        flipImgX: true,
        impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.araknoide_azul;
  }

  if (id === 'semiboss_zancudo') {
    if (isUlt || skillLower.includes('danza')) {
      return {
        ...ENEMY_VFX_PROFILES.semiboss_zancudo,
        mode: 'ceiling_impale',
        shader: 'abyssal_spear',
        particles: 'void',
        accentColor: '#c084fc',
        spriteSrc: '/assets/combat/enemy_vfx_spear_thrust.webp',
        impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        onoSrc: '/assets/combat/enemy_ono_shlink.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || dmgType === 'necrotic' || skillLower.includes('umbr')) {
      return {
        ...ENEMY_VFX_PROFILES.semiboss_zancudo,
        mode: 'spine_shot',
        shader: 'abyssal_spear',
        particles: 'void',
        accentColor: '#a855f7',
        spriteSrc: '/assets/combat/enemy_vfx_chitin_spines.webp',
        impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.semiboss_zancudo;
  }

  if (id === 'semiboss_melenudo') {
    if (isUlt || skillLower.includes('cataclismo')) {
      return {
        ...ENEMY_VFX_PROFILES.semiboss_melenudo,
        mode: 'lightning_slam',
        shader: 'volt_slam',
        particles: 'lightning',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/smurph_vfx_rayo.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (isSpecial || dmgType === 'thunder' || skillLower.includes('rugido')) {
      return {
        ...ENEMY_VFX_PROFILES.semiboss_melenudo,
        mode: 'warcry_roar',
        shader: 'volt_slam',
        particles: 'lightning',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_roar.webp',
        ultOnoSrc: '/assets/combat/raxxar_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.semiboss_melenudo;
  }

  if (id === 'araknoide') {
    if (isUlt || skillLower.includes('arachne') || skillLower.includes('void')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide,
        mode: 'void_orb',
        shader: 'abyssal_void',
        particles: 'void',
        accentColor: '#c084fc',
        spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
        impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || dmgType === 'acid' || skillLower.includes('escupitajo')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide,
        mode: 'acid_glob',
        shader: 'venom_acid',
        particles: 'acid',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/enemy_vfx_miasma_orb.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.araknoide;
  }

  if (id === 'araknoide_voraz') {
    if (isUlt || skillLower.includes('tajo brutal') || skillLower.includes('dentellada')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_voraz,
        mode: 'sword_slash',
        onoSrc: '/assets/combat/enemy_ono_chack.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_scrook.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('pinzazo') || skillLower.includes('fest')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_voraz,
        mode: 'sword_slash',
        onoSrc: '/assets/combat/enemy_ono_screeck.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_scrook.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.araknoide_voraz;
  }

  if (id === 'araknoide_espinoso') {
    return ENEMY_VFX_PROFILES.araknoide_espinoso;
  }

  if (id === 'araknoide_oviparo') {
    if (isUlt || skillLower.includes('lluvia') || skillLower.includes('rafaga') || skillLower.includes('ráfaga')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_oviparo,
        mode: 'oviparo_dual_spears',
        onoSrc: '/assets/combat/enemy_ono_shk.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson_tint',
      };
    }
    if (isSpecial || skillLower.includes('doble') || skillLower.includes('punzada')) {
      return {
        ...ENEMY_VFX_PROFILES.araknoide_oviparo,
        mode: 'oviparo_dual_spears',
        onoSrc: '/assets/combat/enemy_ono_shk.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson_tint',
      };
    }
    return ENEMY_VFX_PROFILES.araknoide_oviparo;
  }

  if (id === 'devorador_quitinoso_p2') {
    return ENEMY_VFX_PROFILES.devorador_quitinoso_p2;
  }

  if (id === 'bugbear_criado') {
    if (
      !isUlt &&
      (isSpecial ||
        skillLower.includes('lanz') ||
        skillLower.includes('vajilla') ||
        skillLower.includes('objeto'))
    ) {
      return {
        ...ENEMY_VFX_PROFILES.bugbear_criado,
        mode: 'grenade_throw',
        shader: 'gold',
        particles: 'sparks',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/bugbear_vfx_objetos.webp',
        onoSrc: '/assets/combat/bugbear_ono_swiing.webp',
        ultOnoSrc: undefined,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.bugbear_criado;
  }

  if (id === 'durnik_guardaespaldas') {
    if (isUlt || skillLower.includes('juicio') || skillLower.includes('aplastamiento')) {
      return {
        ...ENEMY_VFX_PROFILES.durnik_guardaespaldas,
        mode: 'mace_judgment_ult',
        shader: 'gold',
        particles: 'sparks',
        accentColor: '#f59e0b',
        spriteSrc: '/assets/combat/durnik_vfx_martillo.webp',
        secondarySpriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        onoSrc: '/assets/combat/durnik_ono_bamm.webp',
        ultOnoSrc: '/assets/combat/durnik_ono_krak.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (isSpecial || dmgType === 'thunder' || skillLower.includes('bramido') || skillLower.includes('choque')) {
      return {
        ...ENEMY_VFX_PROFILES.durnik_guardaespaldas,
        mode: 'warcry_roar',
        shader: 'gold',
        particles: 'dust',
        accentColor: '#fbbf24',
        spriteSrc: '/assets/combat/guardia_vfx_rugido_onda.webp',
        impactSrc: '/assets/combat/durnik_vfx_martillo.webp',
        onoSrc: '/assets/combat/durnik_ono_bamm.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.durnik_guardaespaldas;
  }

  if (id === 'gorgon_metal') {
    if (
      !isUlt &&
      (skillLower.includes('aliento') ||
        skillLower.includes('niebla') ||
        skillLower.includes('petrific') ||
        dmgType === 'poison' ||
        isSpecial)
    ) {
      return {
        ...ENEMY_VFX_PROFILES.gorgon_metal,
        mode: 'mist_breath',
        shader: 'none',
        particles: 'acid',
        accentColor: '#34d399',
        spriteSrc: '/assets/combat/gorgon_vfx_niebla.webp',
        impactSrc: '/assets/combat/gorgon_vfx_niebla.webp',
        onoSrc: '/assets/combat/gorgon_ono_shhhhh.webp',
        ultOnoSrc: undefined,
        alwaysDualOno: false,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.gorgon_metal;
  }

  if (id === 'elemental_aire') {
    if (
      isUlt ||
      skillLower.includes('prisi') ||
      skillLower.includes('vórtice') ||
      skillLower.includes('vortice') ||
      skillLower.includes('inmovil')
    ) {
      return {
        ...ENEMY_VFX_PROFILES.elemental_aire,
        mode: 'air_prison',
        spriteSrc: '/assets/combat/elemental_aire_vfx_prision.webp',
        onoSrc: '/assets/combat/elemental_aire_ono_fshh.webp',
        alwaysDoubleSlash: false,
        accentColor: '#22d3ee',
      };
    }
    if (isSpecial || skillLower.includes('cuchilla') || dmgType === 'piercing') {
      return {
        ...ENEMY_VFX_PROFILES.elemental_aire,
        mode: 'spear_thrust',
        spriteSrc: '/assets/combat/elemental_aire_vfx_cuchilla.webp',
        onoSrc: '/assets/combat/elemental_aire_ono_fshh.webp',
        alwaysDoubleSlash: false,
        accentColor: '#38bdf8',
      };
    }
    return ENEMY_VFX_PROFILES.elemental_aire;
  }

  if (id === 'bulezau') {
    if (
      isUlt ||
      isSpecial ||
      skillLower.includes('bola') ||
      skillLower.includes('fuego') ||
      skillLower.includes('andanada') ||
      skillLower.includes('orbe') ||
      dmgType === 'fire'
    ) {
      return {
        ...ENEMY_VFX_PROFILES.bulezau,
        mode: 'bulezau_fireball',
        shader: 'putrid_rot',
        particles: 'putrid_flies',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/bulezau_vfx_bola_putrida.webp',
        impactSrc: '/assets/combat/edacorn_vfx_slosh.webp',
        onoSrc: '/assets/combat/bulezau_ono_bzzz.webp',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.bulezau;
  }

  if (id === 'cryovain_boss') {
    if (skillLower.includes('niebla')) {
      return {
        ...ENEMY_VFX_PROFILES.cryovain_boss,
        mode: 'dragon_frost_mist_breath',
        shader: 'cryo_mist',
        particles: 'cryo_blizzard',
        accentColor: '#bae6fd',
        spriteSrc: '/assets/combat/gorgon_vfx_niebla.webp',
        onoSrc: '/assets/combat/gorgon_ono_shhhhh.webp',
        alwaysDualOno: false,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (
      isUlt ||
      skillLower.includes('aliento') ||
      skillLower.includes('concentrado') ||
      dmgType === 'cold'
    ) {
      return {
        ...ENEMY_VFX_PROFILES.cryovain_boss,
        mode: 'dragon_ice_breath',
        shader: 'cryo_dragon',
        particles: 'cryo_blizzard',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/cryovain_vfx_aliento_hielo.webp',
        onoSrc: '/assets/combat/enemy_ono_shlink.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (skillLower.includes('pisot') || skillLower.includes('doble')) {
      return {
        ...ENEMY_VFX_PROFILES.cryovain_boss,
        mode: 'dragon_double_stomp',
        shader: 'cryo_dragon',
        particles: 'cryo_blizzard',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/enemy_vfx_ice_web.webp',
        impactSrc: '/assets/combat/cryovain_vfx_garra_hielo.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('mordisco') || skillLower.includes('desgarr')) {
      return {
        ...ENEMY_VFX_PROFILES.cryovain_boss,
        mode: 'dragon_bite_frost',
        shader: 'frost_cryo',
        particles: 'blood',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/cryovain_vfx_mordisco.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.cryovain_boss,
      mode: 'dragon_claw_slam',
      shader: 'cryo_dragon',
      particles: 'cryo_blizzard',
      accentColor: '#38bdf8',
      spriteSrc: '/assets/combat/cryovain_vfx_garra_hielo.webp',
      impactSrc: '/assets/combat/enemy_vfx_ice_web.webp',
      onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
      ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
      onoGlowColor: 'cyan',
      energyGlint: true,
    };
  }

  if (id === 'ignivrax_boss') {
    if (skillLower.includes('brasas') || skillLower.includes('ceniza') || skillLower.includes('manto')) {
      return {
        ...ENEMY_VFX_PROFILES.ignivrax_boss,
        mode: 'dragon_frost_mist_breath',
        shader: 'arana_fire',
        particles: 'fire',
        accentColor: '#fb923c',
        spriteSrc: '/assets/combat/gorgon_vfx_niebla.webp',
        onoSrc: '/assets/combat/gorgon_ono_shhhhh.webp',
        alwaysDualOno: false,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('bola') || skillLower.includes('bolas')) {
      return {
        ...ENEMY_VFX_PROFILES.ignivrax_boss,
        mode: 'dragon_fireballs',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/ignivrax_vfx_fireball.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (
      isUlt ||
      skillLower.includes('aliento') ||
      skillLower.includes('infernal')
    ) {
      return {
        ...ENEMY_VFX_PROFILES.ignivrax_boss,
        mode: 'dragon_fire_breath',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/ignivrax_vfx_fire_breath.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (
      skillLower.includes('cráter') ||
      skillLower.includes('crater') ||
      skillLower.includes('planeo') ||
      skillLower.includes('picado') ||
      skillLower.includes('pisot') ||
      skillLower.includes('doble')
    ) {
      return {
        ...ENEMY_VFX_PROFILES.ignivrax_boss,
        mode: 'dragon_crater_slam',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#fbbf24',
        spriteSrc: '/assets/combat/ignivrax_vfx_crater_burst.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('mordisco') || skillLower.includes('incandescente')) {
      return {
        ...ENEMY_VFX_PROFILES.ignivrax_boss,
        mode: 'dragon_bite_fire',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/ignivrax_vfx_bite.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.ignivrax_boss,
      mode: 'dragon_claw_slam',
      shader: 'icespear_fire',
      particles: 'fire',
      accentColor: '#f97316',
      spriteSrc: '/assets/combat/ignivrax_vfx_claw_slash.webp',
      swingFromWeapon: true,
      impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
      onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
      ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
      onoGlowColor: 'gold',
      energyGlint: true,
    };
  }

  if (id === 'arana_acorazada_boss') {
    if (isUlt || skillLower.includes('aliento')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_acorazada_boss,
        mode: 'dragon_ice_breath',
        shader: 'arana_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/cryovain_vfx_aliento_hielo.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/enemy_ono_shlink.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('bola')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_acorazada_boss,
        mode: 'bulezau_fireball',
        shader: 'icespear_fire',
        particles: 'fire',
        accentColor: '#f97316',
        spriteSrc: '/assets/combat/smurph_vfx_fireball.webp',
        impactSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('telara')) {
      return {
        ...ENEMY_VFX_PROFILES.arana_acorazada_boss,
        mode: 'ice_shard',
        shader: 'spider_web',
        particles: 'dust',
        accentColor: '#f5f5f4',
        spriteSrc: '/assets/combat/enemy_vfx_azul_web_ball.webp',
        impactSrc: '/assets/combat/enemy_vfx_espinoso_web.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.arana_acorazada_boss;
  }

  if (id === 'ten_piedad') {
    if (skillLower.includes('zarzas alrededor') || skillLower.includes('zarzas')) {
      if (skillLower.includes('escup')) {
        return {
          ...ENEMY_VFX_PROFILES.ten_piedad,
          mode: 'ten_piedad_escupir',
          shader: 'bramble_thorn',
          particles: 'bramble_spores',
          accentColor: '#a3e635',
          spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
          impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
          onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
          onoGlowColor: 'sickly',
          energyGlint: true,
        };
      }
      if (skillLower.includes('pisot')) {
        return {
          ...ENEMY_VFX_PROFILES.ten_piedad,
          mode: 'ten_piedad_pisoton',
          shader: 'bramble_thorn',
          particles: 'bramble_spores',
          accentColor: '#65a30d',
          spriteSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
          impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
          onoSrc: '/assets/combat/guardia_ono_crack.webp',
          ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
          alwaysDualOno: isUlt || isSpecial,
          onoGlowColor: 'sickly',
          energyGlint: true,
        };
      }
      return {
        ...ENEMY_VFX_PROFILES.ten_piedad,
        mode: 'ten_piedad_zarzas',
        shader: 'bramble_thorn',
        particles: 'bramble_spores',
        accentColor: '#84cc16',
        spriteSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
        impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (skillLower.includes('pisot')) {
      return {
        ...ENEMY_VFX_PROFILES.ten_piedad,
        mode: 'ten_piedad_pisoton',
        shader: 'bramble_thorn',
        particles: 'bramble_spores',
        accentColor: '#65a30d',
        spriteSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
        impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: isUlt || isSpecial,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (skillLower.includes('escup')) {
      return {
        ...ENEMY_VFX_PROFILES.ten_piedad,
        mode: 'ten_piedad_escupir',
        shader: 'bramble_thorn',
        particles: 'bramble_spores',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/ten_piedad_vfx_escupir.webp',
        impactSrc: '/assets/combat/ten_piedad_vfx_zarza_suelo.webp',
        onoSrc: '/assets/combat/roxanne_vfx_tshk.webp',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.ten_piedad;
  }

  // === TOMO II CAPÍTULO III: TORRE DE LATRIA (VFX Y ONOMATOPEYAS PROPIOS POR ATAQUE) ===
  if (id === 'groff_latria') {
    if (isUlt || skillLower.includes('engullir') || skillLower.includes('pantano')) {
      return {
        ...ENEMY_VFX_PROFILES.groff_latria,
        mode: 'latria_groff_engullir',
        shader: 'none',
        particles: 'bramble_spores',
        accentColor: '#84cc16',
        spriteSrc: '/assets/combat/groff_vfx_engullir.webp',
        impactSrc: '/assets/combat/groff_vfx_engullir.webp',
        onoSrc: '/assets/combat/groff_ono_splat.svg',
        ultOnoSrc: '/assets/combat/groff_ono_chomp.svg',
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('fauces') || skillLower.includes('corrosiv')) {
      return {
        ...ENEMY_VFX_PROFILES.groff_latria,
        mode: 'fang_bite',
        shader: 'none',
        particles: 'acid',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/groff_vfx_fauces.svg',
        impactSrc: '/assets/combat/groff_vfx_engullir.webp',
        onoSrc: '/assets/combat/groff_ono_chomp.svg',
        ultOnoSrc: '/assets/combat/groff_ono_splat.svg',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.groff_latria;
  }

  if (id === 'quasit_latria') {
    if (isUlt || skillLower.includes('emboscada') || skillLower.includes('invisible')) {
      return {
        ...ENEMY_VFX_PROFILES.quasit_latria,
        mode: 'latria_quasit_emboscada',
        shader: 'none',
        particles: 'acid',
        accentColor: '#22c55e',
        spriteSrc: '/assets/combat/quasit_vfx_emboscada.webp',
        impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
        onoSrc: '/assets/combat/quasit_ono_shrik.svg',
        ultOnoSrc: '/assets/combat/quasit_ono_screech.svg',
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('aterrar') || skillLower.includes('abisal')) {
      return {
        ...ENEMY_VFX_PROFILES.quasit_latria,
        mode: 'latria_sonic_wave',
        shader: 'none',
        particles: 'void',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/quasit_vfx_aterrar.webp',
        impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
        onoSrc: '/assets/combat/quasit_ono_screech.svg',
        ultOnoSrc: '/assets/combat/quasit_ono_shrik.svg',
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.quasit_latria;
  }

  if (id === 'howler_latria') {
    if (isUlt || skillLower.includes('frenes') || skillLower.includes('jaur')) {
      return {
        ...ENEMY_VFX_PROFILES.howler_latria,
        mode: 'claw_swipe',
        shader: 'none',
        particles: 'void',
        accentColor: '#e11d48',
        spriteSrc: '/assets/combat/howler_vfx_frenesi.webp',
        impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
        onoSrc: '/assets/combat/howler_ono_kranch.svg',
        ultOnoSrc: '/assets/combat/howler_ono_auuu.svg',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('aullido') || skillLower.includes('quebrantamentes')) {
      return {
        ...ENEMY_VFX_PROFILES.howler_latria,
        mode: 'latria_sonic_wave',
        shader: 'none',
        particles: 'void',
        accentColor: '#c026d3',
        spriteSrc: '/assets/combat/howler_vfx_aullido.webp',
        impactSrc: '/assets/combat/quasit_vfx_impacto.webp',
        onoSrc: '/assets/combat/howler_ono_auuu.svg',
        ultOnoSrc: '/assets/combat/howler_ono_kranch.svg',
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.howler_latria;
  }

  if (id === 'caballero_torre_boss') {
    if (skillLower.includes('salto')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_torre_boss,
        mode: 'latria_caballero_salto',
        shader: 'none',
        particles: 'sparks',
        accentColor: '#f59e0b',
        spriteSrc: '/assets/combat/caballero_vfx_salto.svg',
        impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
        onoSrc: '/assets/combat/caballero_ono_doom.svg',
        ultOnoSrc: '/assets/combat/caballero_ono_kboom.svg',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('escudo')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_torre_boss,
        mode: 'latria_caballero_escudo',
        shader: 'none',
        particles: 'splinters',
        accentColor: '#94a3b8',
        spriteSrc: '/assets/combat/caballero_vfx_escudo.svg',
        impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
        onoSrc: '/assets/combat/caballero_ono_kboom.svg',
        ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('multiataque')) {
      return {
        ...ENEMY_VFX_PROFILES.caballero_torre_boss,
        mode: 'latria_caballero_multiataque',
        shader: 'none',
        particles: 'icespear_cyan',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/caballero_vfx_multiataque.svg',
        impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
        onoSrc: '/assets/combat/caballero_ono_zash.svg',
        ultOnoSrc: '/assets/combat/caballero_ono_kboom.svg',
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.caballero_torre_boss;
  }

  if (id === 'core_spawn_crawler') {
    if (isUlt || isSpecial || skillLower.includes('psíqu') || skillLower.includes('psiqu') || skillLower.includes('desgarro')) {
      return {
        ...ENEMY_VFX_PROFILES.core_spawn_crawler,
        mode: 'mehetia_crawler_garras',
        particles: 'void',
        accentColor: '#e879f9',
        spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
        impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
        onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
        ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
        alwaysDoubleSlash: true,
        alwaysDualOno: isUlt,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.core_spawn_crawler;
  }

  if (id === 'core_spawn_emissary') {
    if (skillLower.includes('garras') || skillLower.includes('tent') || skillLower.includes('desgarr')) {
      return {
        ...ENEMY_VFX_PROFILES.core_spawn_emissary,
        mode: 'mehetia_crawler_garras',
        particles: 'blood',
        accentColor: '#d946ef',
        spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
        impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
        onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
        ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
        alwaysDoubleSlash: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.core_spawn_emissary,
      mode: 'mehetia_emissary_orbe',
      alwaysDualOno: isUlt,
    };
  }

  if (id === 'garl_vinland_boss') {
    if (
      skillLower.includes('multiataque') ||
      skillLower.includes('terremoto') ||
      skillLower.includes('derrumbe') ||
      isUlt
    ) {
      return {
        ...ENEMY_VFX_PROFILES.garl_vinland_boss,
        mode: 'mehetia_garl_terremoto',
        particles: 'splinters',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/mehetia_vfx_martillo.svg',
        impactSrc: '/assets/combat/mehetia_vfx_escombros.svg',
        onoSrc: '/assets/combat/mehetia_ono_bramd.svg',
        ultOnoSrc: '/assets/combat/mehetia_ono_bramd.svg',
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (
      skillLower.includes('curar') ||
      skillLower.includes('escudo') ||
      skillLower.includes('basti') ||
      skillLower.includes('plata')
    ) {
      return {
        ...ENEMY_VFX_PROFILES.garl_vinland_boss,
        mode: 'mehetia_garl_escudo',
        particles: 'sparks',
        accentColor: '#94a3b8',
        spriteSrc: '/assets/combat/mehetia_vfx_escudo_oscuro.svg',
        impactSrc: '/assets/combat/mehetia_vfx_escombros.svg',
        onoSrc: '/assets/combat/mehetia_ono_bramd.svg',
        ultOnoSrc: '/assets/combat/mehetia_ono_bramd.svg',
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.garl_vinland_boss;
  }

  if (id === 'dama_astraea_boss') {
    return {
      ...ENEMY_VFX_PROFILES.dama_astraea_boss,
      mode: 'mehetia_astraea_plegaria',
      alwaysDualOno: isUlt || skillLower.includes('ira'),
    };
  }

  if (id === 'ash_zombie') {
    if (skillLower.includes('ceniza') || skillLower.includes('nube') || isUlt || isSpecial) {
      return {
        ...ENEMY_VFX_PROFILES.ash_zombie,
        mode: 'punch_slam',
        shader: 'crimson',
        particles: 'dust',
        accentColor: '#f97316',
        alwaysDualOno: isUlt,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.ash_zombie;
  }

  if (id === 'alhoon') {
    if (skillLower.includes('tent') || skillLower.includes('garras')) {
      return {
        ...ENEMY_VFX_PROFILES.alhoon,
        mode: 'mehetia_crawler_garras',
        particles: 'void',
        accentColor: '#c084fc',
        spriteSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
        impactSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
        onoSrc: '/assets/combat/mehetia_ono_desgarro.svg',
        ultOnoSrc: '/assets/combat/mehetia_ono_psico.svg',
        alwaysDoubleSlash: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.alhoon,
      mode: 'mehetia_emissary_orbe',
      alwaysDualOno: isUlt || skillLower.includes('explosi') || skillLower.includes('desintegr'),
    };
  }

  if (id === 'ostrava_boss') {
    if (skillLower.includes('hijo del rey') || skillLower.includes('presencia')) {
      return {
        ...ENEMY_VFX_PROFILES.ostrava_boss,
        mode: 'mehetia_astraea_plegaria',
        particles: 'sparks',
        accentColor: '#f59e0b',
        spriteSrc: '/assets/combat/mehetia_vfx_plegaria.svg',
        impactSrc: '/assets/combat/caballero_vfx_impacto.webp',
        onoSrc: '/assets/combat/caballero_ono_doom.svg',
        ultOnoSrc: '/assets/combat/caballero_ono_doom.svg',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    if (skillLower.includes('mata inmortales') || skillLower.includes('multiataque') || isUlt) {
      return {
        ...ENEMY_VFX_PROFILES.ostrava_boss,
        mode: 'latria_caballero_espada',
        particles: 'sparks',
        accentColor: '#fbbf24',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.ostrava_boss;
  }

  if (id === 'ostrava_puppet_boss') {
    if (skillLower.includes('latido') || skillLower.includes('multiataque') || isUlt) {
      return {
        ...ENEMY_VFX_PROFILES.ostrava_puppet_boss,
        mode: 'latria_caballero_espada',
        shader: 'crimson',
        particles: 'sparks',
        accentColor: '#ef4444',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    if (skillLower.includes('mata inmortales') || skillLower.includes('estocada')) {
      return {
        ...ENEMY_VFX_PROFILES.ostrava_puppet_boss,
        mode: 'latria_caballero_espada',
        shader: 'crimson',
        particles: 'sparks',
        accentColor: '#dc2626',
        alwaysDoubleSlash: true,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.ostrava_puppet_boss;
  }

  if (id === 'berbalang_boletaria') {
    if (skillLower.includes('duplicado') || skillLower.includes('espectral') || isUlt) {
      return {
        ...ENEMY_VFX_PROFILES.berbalang_boletaria,
        mode: 'mehetia_emissary_orbe',
        particles: 'void',
        accentColor: '#67e8f9',
        spriteSrc: '/assets/combat/mehetia_vfx_orbe_psiquico.svg',
        impactSrc: '/assets/combat/mehetia_vfx_garras_nucleo.svg',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.berbalang_boletaria;
  }

  if (id === 'demonio_hueso_boletaria') {
    if (skillLower.includes('aguij') || skillLower.includes('veneno') || isUlt) {
      return {
        ...ENEMY_VFX_PROFILES.demonio_hueso_boletaria,
        mode: 'mehetia_crawler_garras',
        particles: 'acid',
        accentColor: '#a3e635',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'sickly',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.demonio_hueso_boletaria;
  }

  if (id === 'viejo_rey_allant_boss') {
    if (skillLower.includes('explosi')) {
      return {
        ...ENEMY_VFX_PROFILES.viejo_rey_allant_boss,
        mode: 'mehetia_emissary_orbe',
        particles: 'void',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/allant_vfx_explosion_alma.svg',
        impactSrc: '/assets/combat/allant_vfx_explosion_alma.svg',
        onoSrc: '/assets/combat/allant_ono_alma.svg',
        ultOnoSrc: '/assets/combat/allant_ono_alma.svg',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (skillLower.includes('succion') || skillLower.includes('agarre')) {
      return {
        ...ENEMY_VFX_PROFILES.viejo_rey_allant_boss,
        mode: 'mehetia_emissary_orbe',
        particles: 'lifesteal',
        accentColor: '#7dd3fc',
        spriteSrc: '/assets/combat/allant_vfx_succionador.svg',
        impactSrc: '/assets/combat/allant_vfx_succionador.svg',
        onoSrc: '/assets/combat/allant_ono_succion.svg',
        ultOnoSrc: '/assets/combat/allant_ono_succion.svg',
        alwaysDoubleSlash: false,
        alwaysDualOno: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (skillLower.includes('sprint')) {
      return {
        ...ENEMY_VFX_PROFILES.viejo_rey_allant_boss,
        mode: 'latria_caballero_espada',
        particles: 'sparks',
        accentColor: '#bae6fd',
        spriteSrc: '/assets/combat/allant_vfx_tajo_sprint.svg',
        impactSrc: '/assets/combat/allant_vfx_tajo_sprint.svg',
        onoSrc: '/assets/combat/allant_ono_sprint.svg',
        ultOnoSrc: '/assets/combat/allant_ono_sprint.svg',
        alwaysDoubleSlash: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (skillLower.includes('viento')) {
      return {
        ...ENEMY_VFX_PROFILES.viejo_rey_allant_boss,
        mode: 'mehetia_crawler_garras',
        particles: 'void',
        accentColor: '#38bdf8',
        spriteSrc: '/assets/combat/allant_vfx_corte_viento.svg',
        impactSrc: '/assets/combat/allant_vfx_corte_viento.svg',
        onoSrc: '/assets/combat/allant_ono_viento.svg',
        ultOnoSrc: '/assets/combat/allant_ono_viento.svg',
        alwaysDoubleSlash: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    if (skillLower.includes('soulbrandt') || skillLower.includes('multiataque')) {
      return {
        ...ENEMY_VFX_PROFILES.viejo_rey_allant_boss,
        mode: 'latria_caballero_espada',
        particles: 'sparks',
        accentColor: '#7dd3fc',
        alwaysDoubleSlash: true,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.viejo_rey_allant_boss;
  }

  if (id === 'allant_mugre_boss') {
    return ENEMY_VFX_PROFILES.allant_mugre_boss;
  }

  if (id === 'no_muerto') {
    if (isUlt || isSpecial || skillLower.includes('fortaleza') || skillLower.includes('acometida')) {
      return {
        ...ENEMY_VFX_PROFILES.no_muerto,
        mode: 'punch_slam',
        shader: 'crimson',
        particles: 'dust',
        accentColor: '#a3e635',
        spriteSrc: '/assets/combat/no_muerto_vfx_slam.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: isUlt,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.no_muerto;
  }

  if (id === 'perro_asalvajado') {
    if (isUlt || isSpecial || skillLower.includes('dentellada') || skillLower.includes('frenes')) {
      return {
        ...ENEMY_VFX_PROFILES.perro_asalvajado,
        mode: 'claw_swipe',
        shader: 'crimson_claw',
        particles: 'blood',
        accentColor: '#dc2626',
        spriteSrc: '/assets/combat/perro_asalvajado_vfx_dentellada.webp',
        impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
        onoSrc: '/assets/combat/edacorn_vfx_corte.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDoubleSlash: isUlt,
        alwaysDualOno: isUlt || isSpecial,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.perro_asalvajado;
  }

  if (id === 'soldado_no_muerto') {
    if (isUlt || isSpecial || skillLower.includes('estocada') || skillLower.includes('asalto')) {
      return {
        ...ENEMY_VFX_PROFILES.soldado_no_muerto,
        mode: 'sword_slash',
        shader: 'crimson',
        particles: 'sparks',
        accentColor: '#ef4444',
        spriteSrc: '/assets/combat/soldado_no_muerto_vfx_tajo.webp',
        flipImgX: false,
        onoSrc: '/assets/combat/edacorn_vfx_slash.webp',
        ultOnoSrc: '/assets/combat/guardia_ono_crack.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: isUlt,
        onoGlowColor: 'crimson',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.soldado_no_muerto;
  }

  if (id === 'armadura_reanimada') {
    if (isUlt || isSpecial || skillLower.includes('sentencia') || skillLower.includes('multiataque')) {
      return {
        ...ENEMY_VFX_PROFILES.armadura_reanimada,
        mode: 'punch_slam',
        shader: 'steel',
        particles: 'sparks',
        accentColor: '#22d3ee',
        spriteSrc: '/assets/combat/armadura_reanimada_vfx_runas.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: isUlt || isSpecial,
        onoGlowColor: 'cyan',
        energyGlint: true,
      };
    }
    return {
      ...ENEMY_VFX_PROFILES.armadura_reanimada,
      mode: 'punch_slam',
      spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
      impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    };
  }

  if (id === 'hobgoblin_capataz') {
    const phase = attack.hobgoblinPhase ?? 1;
    return ENEMY_VFX_PROFILES[`hobgoblin_capataz_p${phase}`] || ENEMY_VFX_PROFILES.hobgoblin_capataz_p1;
  }
  if (id === 'guarda_aurea_borracho_espada') return ENEMY_VFX_PROFILES.guarda_negro_espada;
  if (id === 'guarda_aurea_borracho_alabarda') return ENEMY_VFX_PROFILES.guarda_negro_alabarda;
  if (id === 'guarda_aurea_borracho_pesado') return ENEMY_VFX_PROFILES.guarda_negro_pesado;
  if (id === 'hoggoblin_tunica_borracho_daga') return ENEMY_VFX_PROFILES.hoggoblin_encapuchado_daga;
  if (id === 'hoggoblin_tunica_borracho_ballesta') return ENEMY_VFX_PROFILES.hoggoblin_encapuchado_ballesta;

  if (id === 'gladiador_onirico') {
    if (isUlt || skillLower.includes('eclipse') || skillLower.includes('veredicto')) {
      return {
        ...ENEMY_VFX_PROFILES.gladiador_onirico,
        mode: 'shield_sword_ult',
        shader: 'gold_slash',
        particles: 'void',
        accentColor: '#d8b4fe',
        spriteSrc: '/assets/aistudio/image_ddc0d845.webp',
        flipImgX: true,
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/arlem_vfx_slash_gold.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDoubleSlash: true,
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('escudo') || skillLower.includes('media luna') || dmgType === 'bludgeoning') {
      return {
        ...ENEMY_VFX_PROFILES.gladiador_onirico,
        mode: 'shield_bash',
        shader: 'gold',
        particles: 'sparks',
        accentColor: '#fbbf24',
        spriteSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        impactSrc: '/assets/combat/enemy_vfx_slam_crush.webp',
        onoSrc: '/assets/combat/guardia_ono_crack.webp',
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.gladiador_onirico;
  }

  if (id === 'caballero_escarcha_boss' && attack.vfxType === 'gorgon_lightning') {
    return {
      mode: 'shaman_lightning',
      shader: 'none',
      particles: 'lightning',
      accentColor: '#38bdf8',
      spriteSrc: '/assets/combat/enemy_vfx_caballero_rayo_hielo.webp',
    };
  }

  if (id === 'midas_poseida_boss') {
    if (isUlt || skillLower.includes('génesis') || skillLower.includes('usurpado')) {
      return {
        ...ENEMY_VFX_PROFILES.midas_poseida_boss,
        mode: 'midas_p1_genesis',
        shader: 'midas_planar_aaa',
        accentColor: '#c084fc',
        spriteSrc: '/assets/combat/midas_vfx_planar_genesis.webp',
        secondarySpriteSrc: '/assets/combat/midas_vfx_chains.webp',
        onoSrc: '/assets/combat/giovani_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('cadenas') || skillLower.includes('semiplano')) {
      return {
        ...ENEMY_VFX_PROFILES.midas_poseida_boss,
        mode: 'midas_p1_chains',
        shader: 'midas_planar_aaa',
        accentColor: '#a855f7',
        spriteSrc: '/assets/combat/midas_vfx_chains.webp',
        onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        ultOnoSrc: '/assets/combat/giovani_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.midas_poseida_boss;
  }

  if (id === 'midas_poseida_boss_p2') {
    if (isUlt || skillLower.includes('cataclismo') || skillLower.includes('diosa de oro')) {
      return {
        ...ENEMY_VFX_PROFILES.midas_poseida_boss_p2,
        mode: 'midas_p2_cataclysm',
        shader: 'midas_planar_aaa',
        accentColor: '#c084fc',
        spriteSrc: '/assets/combat/midas_vfx_colossus_cataclysm.webp',
        onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
        ultOnoSrc: '/assets/combat/giovani_vfx_zap.webp',
        alwaysDualOno: true,
        onoGlowColor: 'purple',
        energyGlint: true,
      };
    }
    if (isSpecial || skillLower.includes('crisol') || skillLower.includes('juicio')) {
      return {
        ...ENEMY_VFX_PROFILES.midas_poseida_boss_p2,
        mode: 'midas_p2_crisol',
        shader: 'midas_planar_aaa',
        accentColor: '#fbbf24',
        spriteSrc: '/assets/combat/midas_vfx_crisol_ray.webp',
        onoSrc: '/assets/combat/giovani_vfx_zap.webp',
        ultOnoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
        alwaysDualOno: true,
        onoGlowColor: 'gold',
        energyGlint: true,
      };
    }
    return ENEMY_VFX_PROFILES.midas_poseida_boss_p2;
  }

  if (id === 'midas_poseida_boss_p3') {
    const baseP3 = ENEMY_VFX_PROFILES.midas_poseida_boss_p3;
    switch (dmgType) {
      case 'poison':
        return {
          ...baseP3,
          shader: 'acid',
          particles: 'acid',
          accentColor: '#84cc16',
          impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
          onoSrc: '/assets/combat/edacorn_vfx_slosh.webp',
          onoGlowColor: 'sickly',
        };
      case 'cold':
        return {
          ...baseP3,
          shader: 'cryo_dragon',
          particles: 'cryo_blizzard',
          accentColor: '#38bdf8',
          impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
          onoSrc: '/assets/combat/ragnavaldr_vfx_escarcha.webp',
          onoGlowColor: 'cyan',
        };
      case 'fire':
        return {
          ...baseP3,
          shader: 'fire',
          particles: 'fire',
          accentColor: '#f97316',
          impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
          onoSrc: '/assets/combat/prometeo_vfx_boom.webp',
          onoGlowColor: 'gold',
        };
      case 'lightning':
        return {
          ...baseP3,
          shader: 'lightning',
          particles: 'lightning',
          accentColor: '#22d3ee',
          impactSrc: '/assets/combat/smurph_vfx_impacto.webp',
          onoSrc: '/assets/combat/giovani_vfx_zap.webp',
          onoGlowColor: 'cyan',
        };
      case 'psychic':
        return {
          ...baseP3,
          shader: 'void',
          particles: 'void',
          accentColor: '#c084fc',
          impactSrc: '/assets/combat/barled_vfx_feerico.webp',
          onoSrc: '/assets/combat/roxanne_vfx_encanto.webp',
          onoGlowColor: 'purple',
        };
      case 'radiant':
      default:
        return baseP3;
    }
  }

  if (id && ENEMY_VFX_PROFILES[id]) {
    return ENEMY_VFX_PROFILES[id];
  }
  switch (attack.vfxType) {
    case 'frost_blizzard':
      return ENEMY_VFX_PROFILES.araknoide_azul;
    case 'shadow_needle':
      return ENEMY_VFX_PROFILES.guardia_ballesta;
    case 'earth_titan':
      return ENEMY_VFX_PROFILES.guardia_pesado;
    case 'void_miasma':
      return ENEMY_VFX_PROFILES.araknoide_oviparo;
    case 'gorgon_lightning':
      return ENEMY_VFX_PROFILES.medusa;
    case 'crimson_claw':
    default:
      return ENEMY_VFX_PROFILES.araknoide_rojo;
  }
}

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  trail: boolean;
  shape?: 'circle' | 'spark' | 'diamond';
  gravity?: number;
  homingToEnemy?: boolean;
  isFly?: boolean;
  flyPhase?: number;
}

interface EnemySlashSpec {
  delayMs: number;
  leftPct: number;
  bottomPct: number;
  widthPx: number;
  rotateDeg: number;
  flipY?: boolean;
}

interface EnemyProjectileSpec {
  delayMs: number;
  startOffsetX: number;
  startOffsetY: number;
  endBottomPct: number;
  widthPx: number;
  aspect?: number;
  rotateDeg: number;
  durationMs?: number;
}

interface EnemyImpactSpec {
  delayMs: number;
  leftPct: number;
  bottomPct: number;
  sizePx: number;
  rotateDeg: number;
}

// Clean crescent slashes using the provided sprite directly (1 normally, 2 crossed on Ult)
const SLASH_SINGLE: readonly EnemySlashSpec[] = [
  { delayMs: 85, leftPct: 5.5, bottomPct: 31, widthPx: 196, rotateDeg: -14 },
];

const SLASH_DOUBLE: readonly EnemySlashSpec[] = [
  { delayMs: 75, leftPct: 5, bottomPct: 35, widthPx: 190, rotateDeg: -22 },
  { delayMs: 200, leftPct: 7, bottomPct: 26, widthPx: 202, rotateDeg: 16, flipY: true },
];

// Pointed sonic air thrust for lancers: tip ends right at the hero's center X
const SPEAR_SINGLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 80, startOffsetX: 168, startOffsetY: -20, endBottomPct: 36, widthPx: 220, aspect: 0.435, rotateDeg: -5, durationMs: 290 },
];

const SPEAR_DOUBLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 70, startOffsetX: 164, startOffsetY: -24, endBottomPct: 40, widthPx: 214, aspect: 0.435, rotateDeg: -7, durationMs: 275 },
  { delayMs: 195, startOffsetX: 172, startOffsetY: -16, endBottomPct: 33, widthPx: 224, aspect: 0.435, rotateDeg: -3, durationMs: 275 },
];

const SPEAR_TRIPLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 65, startOffsetX: 166, startOffsetY: -28, endBottomPct: 42, widthPx: 212, aspect: 0.5, rotateDeg: -8, durationMs: 265 },
  { delayMs: 165, startOffsetX: 174, startOffsetY: -18, endBottomPct: 36, widthPx: 224, aspect: 0.5, rotateDeg: -4, durationMs: 265 },
  { delayMs: 265, startOffsetX: 168, startOffsetY: -10, endBottomPct: 31, widthPx: 218, aspect: 0.5, rotateDeg: -1, durationMs: 265 },
];

// Paired crimson leg-spears for Araknoide Ovíparo: one from upper scythe leg, one from lower scythe leg
const OVIPARO_DUAL_LEGS: readonly EnemyProjectileSpec[] = [
  { delayMs: 70, startOffsetX: 156, startOffsetY: -72, endBottomPct: 41, widthPx: 204, aspect: 0.54, rotateDeg: -20, durationMs: 285 },
  { delayMs: 95, startOffsetX: 132, startOffsetY: -30, endBottomPct: 30, widthPx: 204, aspect: 0.54, rotateDeg: -8, durationMs: 285 },
];

const OVIPARO_DUAL_LEGS_ULT: readonly EnemyProjectileSpec[] = [
  { delayMs: 65, startOffsetX: 156, startOffsetY: -72, endBottomPct: 41, widthPx: 208, aspect: 0.54, rotateDeg: -20, durationMs: 270 },
  { delayMs: 88, startOffsetX: 132, startOffsetY: -30, endBottomPct: 30, widthPx: 208, aspect: 0.54, rotateDeg: -8, durationMs: 270 },
  { delayMs: 205, startOffsetX: 160, startOffsetY: -76, endBottomPct: 43, widthPx: 214, aspect: 0.54, rotateDeg: -21, durationMs: 270 },
  { delayMs: 228, startOffsetX: 136, startOffsetY: -26, endBottomPct: 28, widthPx: 214, aspect: 0.54, rotateDeg: -7, durationMs: 270 },
];

// Clean simple arrows / crossbow bolts (no effects): arrowhead tip ends right at the hero's center X
const BOLT_SINGLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 80, startOffsetX: 176, startOffsetY: -22, endBottomPct: 37, widthPx: 130, aspect: 0.2, rotateDeg: -6, durationMs: 280 },
];

const BOLT_VOLLEY: readonly EnemyProjectileSpec[] = [
  { delayMs: 70, startOffsetX: 172, startOffsetY: -28, endBottomPct: 42, widthPx: 124, aspect: 0.2, rotateDeg: -8, durationMs: 270 },
  { delayMs: 160, startOffsetX: 178, startOffsetY: -20, endBottomPct: 37, widthPx: 130, aspect: 0.2, rotateDeg: -5, durationMs: 270 },
  { delayMs: 250, startOffsetX: 174, startOffsetY: -12, endBottomPct: 32, widthPx: 134, aspect: 0.2, rotateDeg: -3, durationMs: 270 },
];

// Bolas de magia pútrida del Bulezau ("como de fuego" verdoso-amarillento con moscas)
const PUTRID_FIREBALL_SINGLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 85, startOffsetX: 160, startOffsetY: -24, endBottomPct: 37, widthPx: 184, aspect: 0.42, rotateDeg: -4, durationMs: 300 },
];

const PUTRID_FIREBALL_DOUBLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 75, startOffsetX: 158, startOffsetY: -30, endBottomPct: 42, widthPx: 176, aspect: 0.42, rotateDeg: -7, durationMs: 285 },
  { delayMs: 205, startOffsetX: 164, startOffsetY: -16, endBottomPct: 33, widthPx: 188, aspect: 0.42, rotateDeg: -2, durationMs: 285 },
];

const PUTRID_FIREBALL_TRIPLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 65, startOffsetX: 156, startOffsetY: -32, endBottomPct: 43, widthPx: 170, aspect: 0.42, rotateDeg: -8, durationMs: 275 },
  { delayMs: 165, startOffsetX: 164, startOffsetY: -20, endBottomPct: 36, widthPx: 184, aspect: 0.42, rotateDeg: -4, durationMs: 275 },
  { delayMs: 265, startOffsetX: 160, startOffsetY: -10, endBottomPct: 30, widthPx: 178, aspect: 0.42, rotateDeg: 1, durationMs: 275 },
];

// Slingshot pebble arcs
const STONE_SINGLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 85, startOffsetX: 184, startOffsetY: -20, endBottomPct: 35, widthPx: 96, aspect: 0.66, rotateDeg: -4, durationMs: 340 },
];

const STONE_BARRAGE: readonly EnemyProjectileSpec[] = [
  { delayMs: 70, startOffsetX: 180, startOffsetY: -26, endBottomPct: 40, widthPx: 88, aspect: 0.66, rotateDeg: -6, durationMs: 310 },
  { delayMs: 175, startOffsetX: 188, startOffsetY: -14, endBottomPct: 33, widthPx: 96, aspect: 0.66, rotateDeg: 4, durationMs: 310 },
];

// Grenade arcs
const BOMB_SINGLE: readonly EnemyProjectileSpec[] = [
  { delayMs: 85, startOffsetX: 184, startOffsetY: -24, endBottomPct: 35, widthPx: 104, aspect: 0.68, rotateDeg: -6, durationMs: 370 },
];

const BOMB_ULT: readonly EnemyProjectileSpec[] = [
  { delayMs: 70, startOffsetX: 178, startOffsetY: -28, endBottomPct: 40, widthPx: 100, aspect: 0.68, rotateDeg: -8, durationMs: 340 },
  { delayMs: 190, startOffsetX: 190, startOffsetY: -18, endBottomPct: 33, widthPx: 110, aspect: 0.68, rotateDeg: 4, durationMs: 340 },
];

const BOLTS_NORMAL: readonly EnemyImpactSpec[] = [
  { delayMs: 105, leftPct: 10.5, bottomPct: 35, sizePx: 226, rotateDeg: 3 },
];

const BOLTS_ULT: readonly EnemyImpactSpec[] = [
  { delayMs: 85, leftPct: 10.5, bottomPct: 40, sizePx: 222, rotateDeg: 6 },
  { delayMs: 210, leftPct: 11, bottomPct: 34, sizePx: 240, rotateDeg: -3 },
];

export const EnemyAttackVfxOverlay: React.FC<EnemyAttackVfxOverlayProps> = ({
  activeAttack,
  enabled = true,
  enemyFrame,
  heroFrame,
  isSmallHeroScale = false,
  heroScaleMul,
}) => {
  const effectiveHeroScale = heroScaleMul ?? (isSmallHeroScale ? 0.5 : 1);
  const isMediumHeroScale = !isSmallHeroScale && effectiveHeroScale < 0.9;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [triggeredSteps, setTriggeredSteps] = useState<number[]>([]);
  const [triggeredImpact, setTriggeredImpact] = useState<boolean>(false);
  const [triggeredOno, setTriggeredOno] = useState<boolean>(false);
  const [triggeredUltOno, setTriggeredUltOno] = useState<boolean>(false);

  const isActive = Boolean(activeAttack) && enabled;

  /**
   * Punta del arma del enemigo en coordenadas normalizadas del área de combate (origen arriba
   * izquierda). Sale del marco medido del sprite y del alfa del propio PNG (el padding
   * transparente no cuenta), así que sirve igual para un lancero pequeño que para un jefe.
   */
  const weaponTip = useMemo(() => {
    const f = enemyFrame ?? DEFAULT_ENEMY_FRAME;
    const x =
      f.left !== undefined
        ? f.left + f.width * (f.tipFx ?? 0)
        : f.x - f.width * 0.5 + f.width * (f.tipFx ?? 0);
    const topY = f.top !== undefined ? f.top : f.headY - f.height * 0.15;
    const y = f.tipFy !== undefined ? topY + f.height * f.tipFy : f.headY + (f.y - f.headY) * 0.55;
    return {
      x: Math.min(0.96, Math.max(0.02, x)),
      y: Math.min(0.94, Math.max(0.06, y)),
    };
  }, [enemyFrame]);

  const weaponTip2 = useMemo(() => {
    const f = enemyFrame ?? DEFAULT_ENEMY_FRAME;
    if (f.tip2Fx === undefined || f.tip2Fy === undefined) return null;
    const x =
      f.left !== undefined
        ? f.left + f.width * f.tip2Fx
        : f.x - f.width * 0.5 + f.width * f.tip2Fx;
    const topY = f.top !== undefined ? f.top : f.headY - f.height * 0.15;
    const y = topY + f.height * f.tip2Fy;
    return {
      x: Math.min(0.96, Math.max(0.02, x)),
      y: Math.min(0.94, Math.max(0.06, y)),
    };
  }, [enemyFrame]);

  const mouthOrigin = useMemo(() => {
    const f = enemyFrame ?? DEFAULT_ENEMY_FRAME;
    const fallbackX = f.left !== undefined ? f.left + f.width * 0.27 : f.x - f.width * 0.23;
    const fallbackY = f.top !== undefined ? f.top + f.height * 0.425 : f.headY + f.height * 0.16;
    return {
      x: Math.min(0.95, Math.max(0.04, f.mouthX ?? fallbackX)),
      y: Math.min(0.9, Math.max(0.08, f.mouthY ?? fallbackY)),
    };
  }, [enemyFrame]);
  const mouthOriginRef = useRef(mouthOrigin);
  mouthOriginRef.current = mouthOrigin;

  // La punta y la boca se congelan al despegar el ataque para que el efecto no salte en vuelo.
  const [launchTip, setLaunchTip] = useState(weaponTip);
  const [launchTip2, setLaunchTip2] = useState(weaponTip2);
  const [launchMouth, setLaunchMouth] = useState(mouthOrigin);
  const launchTipRef = useRef(launchTip);
  launchTipRef.current = launchTip;
  const launchTip2Ref = useRef(launchTip2);
  launchTip2Ref.current = launchTip2;
  useEffect(() => {
    setLaunchTip(weaponTip);
    setLaunchTip2(weaponTip2);
    setLaunchMouth(mouthOrigin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAttack?.vfxKey]);
  useEffect(() => {
    if (triggeredSteps.length === 0) {
      setLaunchTip(weaponTip);
      setLaunchTip2(weaponTip2);
      setLaunchMouth(mouthOrigin);
    }
  }, [weaponTip, weaponTip2, mouthOrigin, triggeredSteps.length]);

  // Tamaño real del área de combate: hace falta para pasar de porcentajes a píxeles al calcular
  // la recta entre la punta del arma y el héroe.
  const [arenaBox, setArenaBox] = useState({ w: 407, h: 380 });
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth || 407;
    const h = el.clientHeight || 380;
    setArenaBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  }, [activeAttack]);

  /**
   * Desplazamiento inicial de un golpe que sale del arma del enemigo: del centro de la caja de
   * impacto (la de siempre, encima del héroe) a la punta del arma, en píxeles del área. Con él
   * el martillo o la bandeja entran desde la mano del enemigo en vez de aparecer ya en el héroe.
   */
  const getSwingStartOffset = (leftPct: number, bottomPct: number, sizePx: number) => {
    const w = arenaBox.w || 407;
    const h = arenaBox.h || 380;
    const impactCx = (leftPct / 100) * w + sizePx / 2;
    const impactCy = h - (bottomPct / 100) * h - sizePx / 2;
    // La punta se ciñe a la caja del enemigo: en poses muy abiertas el alfa se sale del recorte y
    // el golpe arrancaría fuera de la arena.
    const frame = enemyFrame ?? DEFAULT_ENEMY_FRAME;
    const boxLeft = frame.left ?? frame.x - frame.width * 0.5;
    const boxTop = frame.top ?? frame.headY - frame.height * 0.15;
    const tipX = Math.min(boxLeft + frame.width * 1.06, Math.max(boxLeft - frame.width * 0.06, launchTip.x));
    const tipY = Math.min(boxTop + frame.height * 1.06, Math.max(boxTop - frame.height * 0.06, launchTip.y));
    return {
      x: Math.round(tipX * w - impactCx),
      y: Math.round(tipY * h - impactCy),
    };
  };
  const vfxKey = activeAttack?.vfxKey ?? 0;
  const isUlt = Boolean(activeAttack?.isUlt);
  const isSpecial = Boolean(activeAttack?.isSpecial);
  const dndDamageType = activeAttack?.dndDamageType ?? 'slashing';
  const profile = activeAttack ? resolveEnemyProfile(activeAttack) : null;

  const effectiveShader: ShaderKey = profile?.shader ?? 'none';
  const effectiveParticles: ParticlePreset = profile?.particles ?? 'sparks';
  const effectiveAccent = profile?.accentColor ?? activeAttack?.themeColor ?? '#ef4444';
  const filterUrl = FILTER_ID_MAP[effectiveShader];
  const isPureSimpleMode =
    profile?.mode === 'spear_thrust' ||
    profile?.mode === 'spear_vanguard_ult' ||
    profile?.mode === 'oviparo_dual_spears' ||
    profile?.mode === 'crossbow_bolt' ||
    profile?.mode === 'arrow_shot' ||
    profile?.mode === 'sling_stone' ||
    profile?.mode === 'club_smash';
  const isCleanSlashMode =
    profile?.mode === 'sword_slash' ||
    profile?.mode === 'shield_sword_ult' ||
    Boolean(profile?.alwaysDoubleSlash);
  const isDevoradorMode =
    profile?.mode === 'scythe_slash' || profile?.mode === 'lifesteal_bite';
  const isSpiderWebPunchMode =
    profile?.spriteSrc === '/assets/combat/enemy_vfx_espinoso_web.webp';
  const isBugbearMansionVfx =
    profile?.spriteSrc === '/assets/combat/bugbear_vfx_bandeja.webp' ||
    profile?.spriteSrc === '/assets/combat/bugbear_vfx_objetos.webp';
  const omitGenericImpact =
    isPureSimpleMode ||
    isCleanSlashMode ||
    profile?.mode === 'shaman_lightning' ||
    profile?.mode === 'mist_breath' ||
    profile?.mode === 'air_prison' ||
    profile?.mode === 'bulezau_touch' ||
    profile?.mode === 'dragon_claw_slam' ||
    profile?.mode === 'dragon_double_stomp' ||
    profile?.mode === 'dragon_bite_frost' ||
    profile?.mode === 'dragon_bite_fire' ||
    profile?.mode === 'dragon_crater_slam' ||
    profile?.mode === 'dragon_fireballs' ||
    profile?.mode === 'dragon_fire_breath' ||
    profile?.mode === 'dragon_ice_breath' ||
    profile?.mode === 'dragon_frost_mist_breath' ||
    profile?.mode === 'ten_piedad_barrido' ||
    profile?.mode === 'ten_piedad_zarzas' ||
    profile?.mode === 'ten_piedad_pisoton' ||
    profile?.mode === 'ten_piedad_escupir' ||
    profile?.mode === 'latria_groff_engullir' ||
    profile?.mode === 'latria_sonic_wave' ||
    profile?.mode === 'latria_quasit_emboscada' ||
    profile?.mode === 'latria_caballero_espada' ||
    profile?.mode === 'latria_caballero_escudo' ||
    profile?.mode === 'latria_caballero_multiataque' ||
    profile?.mode === 'latria_caballero_salto' ||
    profile?.mode === 'mehetia_garl_martillo' ||
    profile?.mode === 'mehetia_garl_escudo' ||
    profile?.mode === 'mehetia_garl_terremoto' ||
    profile?.mode === 'mehetia_astraea_plegaria' ||
    profile?.mode === 'mehetia_crawler_garras' ||
    profile?.mode === 'mehetia_emissary_orbe' ||
    profile?.mode === 'midas_p1_spears' ||
    profile?.mode === 'midas_p1_chains' ||
    profile?.mode === 'midas_p1_genesis' ||
    profile?.mode === 'midas_p2_fist' ||
    profile?.mode === 'midas_p2_crisol' ||
    profile?.mode === 'midas_p2_cataclysm' ||
    profile?.mode === 'midas_p3_planar_shift' ||
    isDevoradorMode ||
    isSpiderWebPunchMode ||
    isBugbearMansionVfx;

  const isMidasMode = Boolean(profile?.mode?.startsWith('midas_'));
  const heroTarget = useMemo(() => {
    const f = heroFrame;
    if (f) {
      return {
        x: f.x,
        y: f.y,
        feetXPct: f.feetXPct,
        bottomPct: f.bottomPct,
      };
    }
    return {
      x: isSmallHeroScale ? 0.145 : isMediumHeroScale ? 0.175 : 0.24,
      y: isSmallHeroScale ? 0.85 : isMediumHeroScale ? 0.74 : 0.62,
      feetXPct: isSmallHeroScale ? 18 : isMediumHeroScale ? 22.3 : 24.8,
      bottomPct: isSmallHeroScale ? 3.5 : isMediumHeroScale ? 4 : 5,
    };
  }, [heroFrame, isSmallHeroScale, isMediumHeroScale]);

  const getStepDelays = (): number[] => {
    if (!profile) return [];
    switch (profile.mode) {
      case 'sword_slash':
      case 'dagger_slash':
      case 'axe_cleave':
      case 'claw_swipe':
      case 'scythe_slash':
        return (isUlt || profile.alwaysDoubleSlash ? SLASH_DOUBLE : SLASH_SINGLE).map(
          (s) => s.delayMs
        );
      case 'spear_thrust':
        return (
          isUlt
            ? SPEAR_TRIPLE
            : isSpecial && activeAttack?.enemyConfigId === 'elemental_aire'
            ? SPEAR_DOUBLE
            : SPEAR_SINGLE
        ).map((p) => p.delayMs);
      case 'spear_vanguard_ult':
        return (isUlt ? SPEAR_TRIPLE : SPEAR_DOUBLE).map((p) => p.delayMs);
      case 'oviparo_dual_spears':
        return (isUlt ? OVIPARO_DUAL_LEGS_ULT : OVIPARO_DUAL_LEGS).map((p) => p.delayMs);
      case 'shield_sword_ult':
        return [75, 190, 305];
      case 'shield_bash':
      case 'mace_smash':
      case 'warcry_roar':
        return [90];
      case 'mace_judgment_ult':
        return [80, 230];
      case 'arrow_shot':
      case 'crossbow_bolt':
        return (isUlt ? BOLT_VOLLEY : BOLT_SINGLE).map((p) => p.delayMs);
      case 'spine_shot':
      case 'ice_shard':
      case 'ice_lance':
      case 'shaman_wisp':
        return (isUlt || isSpecial
          ? BOLT_VOLLEY.slice(0, isUlt ? 3 : 2)
          : BOLT_SINGLE
        ).map((p) => p.delayMs);
      case 'sling_stone':
        return STONE_SINGLE.map((p) => p.delayMs);
      case 'grenade_throw':
        return (isUlt ? BOMB_ULT : BOMB_SINGLE).map((p) => p.delayMs);
      case 'blunderbuss_shot':
        return (isUlt ? BOLT_VOLLEY : BOLT_SINGLE).map((p) => p.delayMs);
      case 'lightning_bolt':
      case 'lightning_slam':
        return (isUlt ? BOLTS_ULT : BOLTS_NORMAL).map((b) => b.delayMs);
      case 'ceiling_impale':
        return isUlt ? [85, 205] : [95];
      case 'shaman_lightning':
        return [60];
      case 'mist_breath':
        return [110];
      case 'air_prison':
        return [90];
      case 'bulezau_touch':
        return [105];
      case 'dragon_claw_slam':
        return [95];
      case 'dragon_double_stomp':
        return [85, 195];
      case 'dragon_crater_slam':
        return [40, 210];
      case 'dragon_bite_frost':
        return [135];
      case 'dragon_bite_fire':
        return [125];
      case 'dragon_fireballs':
        return [70, 195, 320];
      case 'dragon_fire_breath':
        return [180];
      case 'dragon_ice_breath':
        return [190];
      case 'dragon_frost_mist_breath':
        return [150];
      case 'ten_piedad_barrido':
        return [90];
      case 'ten_piedad_zarzas':
        return [75, 165, 255];
      case 'ten_piedad_pisoton':
        return [80, 180];
      case 'ten_piedad_escupir':
        return isUlt ? [75, 225] : [75];
      case 'latria_groff_engullir':
        return [65, 175];
      case 'latria_sonic_wave':
        return [60, 170];
      case 'latria_quasit_emboscada':
        return [55, 165];
      case 'latria_caballero_espada':
        return [75];
      case 'latria_caballero_escudo':
        return [75];
      case 'latria_caballero_multiataque':
        return [65];
      case 'latria_caballero_salto':
        return [60, 180];
      case 'mehetia_garl_martillo':
        return [70, 210];
      case 'mehetia_garl_escudo':
        return [70];
      case 'mehetia_garl_terremoto':
        return [55, 165, 290];
      case 'mehetia_astraea_plegaria':
        return [65];
      case 'mehetia_crawler_garras':
        return [60, 165];
      case 'mehetia_emissary_orbe':
        return [60, 185];
      case 'midas_p1_spears':
        return [65, 190];
      case 'midas_p1_chains':
        return [75];
      case 'midas_p1_genesis':
        return [85];
      case 'midas_p2_fist':
        return [80];
      case 'midas_p2_crisol':
        return [95];
      case 'midas_p2_cataclysm':
        return [75];
      case 'midas_p3_planar_shift':
        return [55];
      case 'bulezau_fireball':
        return (
          isUlt
            ? PUTRID_FIREBALL_TRIPLE
            : isSpecial
            ? PUTRID_FIREBALL_DOUBLE
            : PUTRID_FIREBALL_SINGLE
        ).map((p) => p.delayMs);
      case 'club_smash':
      case 'hammer_slam':
      case 'punch_slam':
      case 'fang_bite':
      case 'lifesteal_bite':
      case 'acid_glob':
      case 'void_orb':
      case 'static_pulse':
      default:
        return [90];
    }
  };

  useEffect(() => {
    setTriggeredSteps([]);
    setTriggeredImpact(false);
    setTriggeredOno(false);
    setTriggeredUltOno(false);

    if (!isActive || !activeAttack || !profile) return;

    const timers: number[] = [];
    const delays = getStepDelays();
    delays.forEach((delay, idx) => {
      timers.push(
        window.setTimeout(() => {
          setTriggeredSteps((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        }, delay)
      );
    });

    const impactDelay =
      profile.mode === 'lifesteal_bite'
        ? 185
        : profile.mode === 'dragon_ice_breath' || profile.mode === 'dragon_fire_breath'
        ? 275
        : profile.mode === 'dragon_fireballs'
        ? 340
        : profile.mode === 'dragon_crater_slam'
        ? 240
        : profile.mode === 'dragon_bite_fire'
        ? 210
        : profile.mode === 'grenade_throw' || profile.mode === 'sling_stone'
        ? isUlt
          ? 360
          : 315
        : profile.alwaysDualOno
        ? 175
        : isUlt
        ? 300
        : 245;

    timers.push(window.setTimeout(() => setTriggeredImpact(true), impactDelay));
    timers.push(window.setTimeout(() => setTriggeredOno(true), impactDelay + 25));
    if (
      (isUlt || profile.alwaysDualOno) &&
      profile.ultOnoSrc &&
      profile.onoSrc &&
      profile.ultOnoSrc !== profile.onoSrc
    ) {
      timers.push(window.setTimeout(() => setTriggeredUltOno(true), impactDelay + 145));
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activeAttack, vfxKey, isUlt, isSpecial]);

  // 60fps Canvas Particle & Runic/Acoustic Shockwave Engine (skipped for pure simple spear/bolt/arrow & clean hero-style slashes)
  useEffect(() => {
    if (!isActive || !activeAttack || !profile) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 407;
    const height = container.clientHeight || 380;
    const dpr = getVfxCanvasDpr();
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (isPureSimpleMode || isCleanSlashMode) {
      return;
    }

    const heroX =
      isMidasMode && heroFrame
        ? width * heroFrame.x
        : width * (isSmallHeroScale ? 0.145 : isMediumHeroScale ? 0.175 : 0.21);
    const heroY =
      isMidasMode && heroFrame
        ? height * heroFrame.y
        : height * (isSmallHeroScale ? 0.85 : isMediumHeroScale ? 0.74 : 0.62);
    const enemyX = width * (isSmallHeroScale ? 0.60 : 0.77);
    const enemyY = height * (isSmallHeroScale ? 0.34 : 0.54);

    const particles: CanvasParticle[] = [];
    const count = isUlt ? 24 : 15;

    const paletteByPreset: Record<ParticlePreset, string[]> = {
      sparks: [effectiveAccent, '#fde68a', '#ffffff'],
      icespear_cyan: ['#38bdf8', '#67e8f9', '#e0f2fe', '#ffffff'],
      icespear_shield: ['#22d3ee', '#60a5fa', '#fef08a', '#e0f2fe'],
      icespear_roar: ['#ef4444', '#22d3ee', '#fbbf24', '#ffffff'],
      blood: ['#ef4444', '#fca5a5', '#dc2626'],
      dust: ['#d6d3d1', effectiveAccent, '#fef3c7'],
      splinters: ['#d97706', '#fde68a', '#92400e'],
      fire: ['#f97316', '#fde047', '#ef4444'],
      frost: ['#e0f2fe', '#38bdf8', '#bae6fd'],
      cryo_blizzard: ['#ffffff', '#e0f2fe', '#38bdf8', '#0ea5e9'],
      acid: ['#a3e635', '#bef264', '#84cc16'],
      putrid_flies: ['#a3e635', '#eab308', '#bef264', '#fde047', '#84cc16'],
      void: ['#c084fc', '#a855f7', '#e9d5ff'],
      lightning: ['#e0f2fe', '#38bdf8', '#22d3ee'],
      shaman_lightning: ['#a7f3d0', '#6ee7b7', '#34d399', '#ecfdf5'],
      lifesteal: ['#ef4444', '#fda4af', '#dc2626'],
      bramble_spores: ['#84cc16', '#bef264', '#a16207', '#ef4444'],
      midas_arcane: ['#facc15', '#fde047', '#a855f7', '#c084fc', '#fef9c3'],
    };

    const palette = paletteByPreset[effectiveParticles];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * (isUlt ? 5.6 : 4.0);
      particles.push({
        x: heroX + (Math.random() - 0.5) * 38,
        y: heroY + (Math.random() - 0.5) * 42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4,
        size: 2.0 + Math.random() * 2.4,
        life: -6 - Math.random() * 10,
        maxLife: 19 + Math.random() * 11,
        color: palette[i % palette.length],
        trail: effectiveParticles !== 'acid' && effectiveParticles !== 'dust',
        shape:
          effectiveParticles === 'frost' ||
          effectiveParticles === 'cryo_blizzard' ||
          effectiveParticles === 'dust' ||
          effectiveParticles === 'icespear_shield' ||
          effectiveParticles === 'midas_arcane' ||
          ((effectiveParticles === 'shaman_lightning' || effectiveParticles === 'lightning') &&
            i % 3 === 0)
            ? 'diamond'
            : effectiveParticles === 'acid'
            ? 'circle'
            : 'spark',
        gravity:
          effectiveParticles === 'acid' || effectiveParticles === 'fire' || effectiveParticles === 'midas_arcane'
            ? -0.03
            : 0.14,
      });
    }

    // Chorro concentrado de cristales glaciales y estela helada del aliento de Cryovain
    // (se emite dinámicamente en render() una vez la cabeza está en posición de disparo)
    let settledBreathMouth: { x: number; y: number } | null = null;

    // Fragmentos de sangre y esquirlas de hielo en el mordisco de Cryovain
    if (profile.mode === 'dragon_bite_frost') {
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.8 + Math.random() * 4.5;
        particles.push({
          x: heroX + (Math.random() - 0.5) * 26,
          y: heroY + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          size: 2.3 + Math.random() * 2.5,
          life: -6 - Math.random() * 4,
          maxLife: 20 + Math.random() * 9,
          color: i % 2 === 0 ? '#ef4444' : '#7dd3fc',
          trail: true,
          shape: i % 2 === 0 ? 'spark' : 'diamond',
          gravity: 0.16,
        });
      }
    }

    // Chispas de magma, ascuas y colmillos incandescentes en el mordisco de Ignivrax
    if (profile.mode === 'dragon_bite_fire') {
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 4.4;
        particles.push({
          x: heroX + (Math.random() - 0.5) * 24,
          y: heroY + (Math.random() - 0.5) * 24,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.9,
          size: 2.2 + Math.random() * 2.4,
          life: -5 - Math.random() * 4,
          maxLife: 20 + Math.random() * 10,
          color: i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#ef4444' : '#f97316',
          trail: true,
          shape: i % 2 === 0 ? 'spark' : 'diamond',
          gravity: 0.08,
        });
      }
    }

    // Bolas de Fuego desde las dos manos alzadas de Ignivrax: chispas y estelas ígneas reales
    if (profile.mode === 'dragon_fireballs') {
      const h1x = launchTipRef.current.x * width;
      const h1y = launchTipRef.current.y * height;
      const h2x = (launchTip2Ref.current?.x ?? launchTipRef.current.x) * width;
      const h2y = (launchTip2Ref.current?.y ?? launchTipRef.current.y) * height;
      const volleyHands = [
        { x: h1x, y: h1y, delayFrames: 4 },
        { x: h2x, y: h2y, delayFrames: 11 },
        { x: h1x, y: h1y, delayFrames: 19 },
      ];
      volleyHands.forEach((hand) => {
        const travelX = heroX - hand.x;
        const travelY = heroY - hand.y;
        for (let i = 0; i < 12; i++) {
          const steps = 13 + Math.random() * 7;
          particles.push({
            x: hand.x + (Math.random() - 0.5) * 14,
            y: hand.y + (Math.random() - 0.5) * 14,
            vx: travelX / steps + (Math.random() - 0.5) * 1.4,
            vy: travelY / steps + (Math.random() - 0.5) * 1.4,
            size: 2.4 + Math.random() * 2.5,
            life: -hand.delayFrames - i * 0.65,
            maxLife: Math.round(steps) + 8,
            color: i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#ef4444',
            trail: true,
            shape: i % 3 === 0 ? 'diamond' : 'spark',
            gravity: -0.02,
          });
        }
      });
    }

    // Erupción sísmica desde el cráter de los puños de Ignivrax hacia el héroe
    if (profile.mode === 'dragon_crater_slam') {
      const slamX = launchTipRef.current.x * width;
      const slamY = launchTipRef.current.y * height;
      for (let i = 0; i < 24; i++) {
        const ang = -Math.PI * (0.15 + Math.random() * 0.7);
        const spd = 3.0 + Math.random() * 5.2;
        particles.push({
          x: slamX + (Math.random() - 0.5) * 58,
          y: slamY + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd - 0.8,
          vy: Math.sin(ang) * spd - 0.6,
          size: 2.5 + Math.random() * 3.0,
          life: -1 - Math.random() * 5,
          maxLife: 24 + Math.random() * 12,
          color: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#f97316' : '#dc2626',
          trail: true,
          shape: i % 3 === 0 ? 'diamond' : 'spark',
          gravity: 0.16,
        });
      }
    }

    // Zarpazo ígneo de Ignivrax: arco diagonal de ascuas y chispas ardientes sobre el héroe
    if (profile.mode === 'dragon_claw_slam' && effectiveParticles === 'fire') {
      for (let i = 0; i < 18; i++) {
        particles.push({
          x: heroX + 34 - i * 3.4 + (Math.random() - 0.5) * 14,
          y: heroY - 34 + i * 3.4 + (Math.random() - 0.5) * 14,
          vx: -2.2 - Math.random() * 2.4,
          vy: 1.6 + Math.random() * 2.2,
          size: 2.2 + Math.random() * 2.2,
          life: -4 - i * 0.45,
          maxLife: 18 + Math.random() * 8,
          color: i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#ef4444',
          trail: true,
          shape: 'spark',
          gravity: 0.04,
        });
      }
    }

    // Chorro de esporas verdes petrificantes saliendo de la boca del Gorgon hacia el héroe
    if (profile.mode === 'mist_breath') {
      const startMouthX = mouthOrigin.x * width;
      const startMouthY = mouthOrigin.y * height;
      const travelX = heroX - startMouthX;
      const travelY = heroY - startMouthY;
      for (let i = 0; i < 18; i++) {
        const steps = 16 + Math.random() * 10;
        particles.push({
          x: startMouthX + (Math.random() - 0.5) * 8,
          y: startMouthY + (Math.random() - 0.5) * 8,
          vx: travelX / steps + (Math.random() - 0.5) * 1.1,
          vy: travelY / steps + (Math.random() - 0.5) * 1.6,
          size: 2.2 + Math.random() * 2.5,
          life: -5 - i * 0.9,
          maxLife: Math.round(steps) + 6,
          color: i % 3 === 0 ? '#a7f3d0' : i % 2 === 0 ? '#34d399' : '#10b981',
          trail: false,
          shape: 'circle',
          gravity: -0.02,
        });
      }
    }

    // Humo verdoso-amarillento y enjambre de moscas saliendo de la mano del Bulezau
    if (profile.mode === 'bulezau_touch' || profile.mode === 'bulezau_fireball') {
      const handX = launchTip.x * width;
      const handY = launchTip.y * height;
      const travelX = heroX - handX;
      const travelY = heroY - handY;
      const smokeCount = profile.mode === 'bulezau_touch' ? 22 : isUlt ? 20 : 14;
      for (let i = 0; i < smokeCount; i++) {
        const steps = 16 + Math.random() * 11;
        particles.push({
          x: handX + (Math.random() - 0.5) * 14,
          y: handY + (Math.random() - 0.5) * 14,
          vx: travelX / steps + (Math.random() - 0.5) * 1.4,
          vy: travelY / steps + (Math.random() - 0.5) * 1.8,
          size: 3.4 + Math.random() * 4.2,
          life: -4 - i * 0.75,
          maxLife: Math.round(steps) + 9,
          color: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#a3e635' : '#eab308',
          trail: false,
          shape: 'circle',
          gravity: -0.03,
        });
      }
      const flyCount = profile.mode === 'bulezau_touch' ? 18 : isUlt ? 16 : 11;
      for (let f = 0; f < flyCount; f++) {
        const steps = 18 + Math.random() * 12;
        particles.push({
          x: (f % 3 === 0 ? heroX : handX) + (Math.random() - 0.5) * 28,
          y: (f % 3 === 0 ? heroY : handY) + (Math.random() - 0.5) * 28,
          vx: f % 3 === 0 ? (Math.random() - 0.5) * 2.4 : travelX / steps + (Math.random() - 0.5) * 2.1,
          vy: f % 3 === 0 ? (Math.random() - 0.5) * 2.2 : travelY / steps + (Math.random() - 0.5) * 2.2,
          size: 2.2 + Math.random() * 1.1,
          life: -3 - f * 0.85,
          maxLife: Math.round(steps) + 12,
          color: '#11180a',
          trail: false,
          isFly: true,
          flyPhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // Partículas específicas de Midas Poseída: Fase 3 solo mutación ambiental del semiplano (sin ataques desde Midas)
    if (profile.mode === 'midas_p3_planar_shift') {
      const planeDmg = activeAttack.dndDamageType || 'radiant';
      const planarPalette =
        planeDmg === 'poison'
          ? ['#bef264', '#84cc16', '#4d7c0f', '#d9f99d']
          : planeDmg === 'cold'
          ? ['#ffffff', '#bae6fd', '#38bdf8', '#0284c7']
          : planeDmg === 'fire'
          ? ['#fef08a', '#fb923c', '#ef4444', '#f97316']
          : planeDmg === 'lightning'
          ? ['#ffffff', '#e0f2fe', '#38bdf8', '#22d3ee']
          : planeDmg === 'psychic'
          ? ['#f5d0fe', '#c084fc', '#a855f7', '#e879f9']
          : ['#fef9c3', '#facc15', '#fde047', '#f59e0b'];
      const envCount = 34;
      for (let i = 0; i < envCount; i++) {
        const spawnAcrossArena = i % 3 !== 0;
        const px = spawnAcrossArena
          ? Math.random() * width
          : heroX + (Math.random() - 0.5) * 90;
        const py =
          planeDmg === 'cold' || planeDmg === 'lightning' || planeDmg === 'radiant'
            ? spawnAcrossArena
              ? Math.random() * height * 0.65
              : Math.max(8, heroY - 90 + (Math.random() - 0.5) * 50)
            : spawnAcrossArena
            ? height * (0.45 + Math.random() * 0.5)
            : heroY + 38 + (Math.random() - 0.5) * 36;
        const vx =
          planeDmg === 'cold'
            ? -4.6 - Math.random() * 3.4
            : planeDmg === 'psychic'
            ? (Math.random() - 0.5) * 3.8
            : (Math.random() - 0.5) * 2.4;
        const vy =
          planeDmg === 'cold'
            ? 2.2 + Math.random() * 2.4
            : planeDmg === 'fire' || planeDmg === 'poison'
            ? -2.2 - Math.random() * 3.2
            : planeDmg === 'lightning' || planeDmg === 'radiant'
            ? 3.0 + Math.random() * 3.4
            : (Math.random() - 0.5) * 2.6;
        particles.push({
          x: px,
          y: py,
          vx,
          vy,
          size: planeDmg === 'poison' ? 3.2 + Math.random() * 3.6 : 2.4 + Math.random() * 2.8,
          life: -Math.random() * 12,
          maxLife: 22 + Math.random() * 14,
          color: planarPalette[i % planarPalette.length],
          trail: planeDmg !== 'poison',
          shape: planeDmg === 'poison' ? 'circle' : planeDmg === 'cold' || planeDmg === 'radiant' ? 'diamond' : 'spark',
          gravity: planeDmg === 'fire' || planeDmg === 'poison' ? -0.05 : 0.04,
        });
      }
    } else if (isMidasMode) {
      const originX =
        profile.mode === 'midas_p2_crisol'
          ? mouthOriginRef.current.x * width
          : launchTipRef.current.x * width;
      const originY =
        profile.mode === 'midas_p2_crisol'
          ? mouthOriginRef.current.y * height
          : launchTipRef.current.y * height;
      const travelX = heroX - originX;
      const travelY = heroY - originY;
      const midasCount = isUlt ? 34 : 22;
      for (let i = 0; i < midasCount; i++) {
        const steps = 10 + Math.random() * 9;
        const fromOrigin = i % 2 === 0;
        particles.push({
          x: (fromOrigin ? originX : heroX) + (Math.random() - 0.5) * 24,
          y: (fromOrigin ? originY : heroY) + (Math.random() - 0.5) * 24,
          vx: fromOrigin
            ? travelX / steps + (Math.random() - 0.5) * 2.1
            : (Math.random() - 0.5) * 4.8,
          vy: fromOrigin
            ? travelY / steps + (Math.random() - 0.5) * 2.1
            : -1.6 - Math.random() * 3.8,
          size: 2.5 + Math.random() * 2.8,
          life: -1.5 - i * 0.4,
          maxLife: Math.round(steps) + 11,
          color:
            i % 4 === 0
              ? '#fef9c3'
              : i % 3 === 0
              ? '#facc15'
              : i % 2 === 0
              ? '#a855f7'
              : '#c084fc',
          trail: true,
          shape: i % 3 === 0 ? 'diamond' : 'spark',
          gravity: fromOrigin ? -0.015 : 0.06,
        });
      }
    }

    // Crimson lifesteal motes returning from Hero -> Devorador P2
    if (effectiveParticles === 'lifesteal') {
      for (let i = 0; i < (isUlt ? 12 : 8); i++) {
        particles.push({
          x: heroX + (Math.random() - 0.5) * 20,
          y: heroY + (Math.random() - 0.5) * 20,
          vx: (enemyX - heroX) / 24,
          vy: (enemyY - heroY) / 24 - 1.2,
          size: 3.0 + Math.random() * 1.6,
          life: -9 - i * 1.4,
          maxLife: 25,
          color: i % 2 === 0 ? '#ef4444' : '#fda4af',
          trail: true,
          shape: 'circle',
          homingToEnemy: true,
        });
      }
    }

    const drawHexagon = (cx: number, cy: number, radius: number, rotationRad: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = rotationRad + (i * Math.PI) / 3;
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    let frameId = 0;
    const startTime = performance.now();
    const totalDurationMs =
      profile.mode === 'dragon_ice_breath' || profile.mode === 'dragon_fire_breath'
        ? 1060
        : profile.mode === 'dragon_fireballs'
        ? 980
        : isUlt
        ? 900
        : 780;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDurationMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      // Shockwave rings on impact (multi-ring for Icespear Ults & Shield/Mace; skipped for shaman_lightning which has its own Magordito-style ring)
      const isRunicShieldMode =
        profile.mode === 'shield_bash' ||
        profile.mode === 'spear_vanguard_ult' ||
        profile.mode === 'shield_sword_ult';
      const isRoarOrMaceUlt =
        profile.mode === 'warcry_roar' || profile.mode === 'mace_judgment_ult';
      const isHeavySlamOrVoid =
        profile.mode === 'punch_slam' ||
        profile.mode === 'ceiling_impale' ||
        profile.mode === 'fang_bite' ||
        profile.mode === 'void_orb' ||
        profile.mode === 'dragon_claw_slam' ||
        profile.mode === 'dragon_double_stomp' ||
        profile.mode === 'dragon_bite_frost' ||
        profile.mode === 'dragon_bite_fire' ||
        profile.mode === 'dragon_crater_slam' ||
        profile.mode === 'dragon_fireballs' ||
        profile.mode === 'dragon_fire_breath' ||
        profile.mode === 'dragon_ice_breath' ||
        isMidasMode;
      const ringCount =
        profile.mode === 'shaman_lightning' ||
        profile.mode === 'scythe_slash' ||
        profile.mode === 'lifesteal_bite' ||
        isSpiderWebPunchMode
          ? 0
          : isUlt || isRunicShieldMode || isRoarOrMaceUlt || isHeavySlamOrVoid
          ? isUlt || isMidasMode
            ? 3
            : 2
          : 1;

      const heroFeetY =
        isMidasMode && heroFrame
          ? height * (1 - heroFrame.bottomPct / 100)
          : heroY + (isSmallHeroScale ? 26 : 58);
      for (let r = 0; r < ringCount; r++) {
        const ringStart = 0.2 + r * 0.11;
        const ringSpan = 0.45;
        if (progress > ringStart && progress < ringStart + ringSpan) {
          const p = (progress - ringStart) / ringSpan;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(
            heroX,
            heroFeetY,
            (isSmallHeroScale ? 15 : 20) + p * (50 + r * 12),
            (isSmallHeroScale ? 5 : 6) + p * (16 + r * 4),
            0,
            0,
            Math.PI * 2
          );
          ctx.strokeStyle =
            isMidasMode
              ? r % 2 === 0
                ? '#facc15'
                : '#a855f7'
              : r === 1 && isRunicShieldMode
              ? '#fef08a'
              : r === 1 && isRoarOrMaceUlt
              ? '#22d3ee'
              : r === 1 && profile.mode === 'punch_slam'
              ? '#fde047'
              : r === 1 && (profile.shader === 'abyssal_spear' || profile.shader === 'abyssal_void')
              ? '#f0abfc'
              : effectiveAccent;
          ctx.globalAlpha = (1 - p) * (0.78 - r * 0.12);
          ctx.lineWidth = (2.8 - r * 0.4) * (1 - p * 0.4);
          ctx.shadowColor = effectiveAccent;
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Spectral abyssal drop streaks for Zancudo ceiling impale
      if (profile.mode === 'ceiling_impale' && progress > 0.08 && progress < 0.72) {
        const p = (progress - 0.08) / 0.64;
        const streakCount = isUlt ? 3 : 2;
        for (let s = 0; s < streakCount; s++) {
          const sx = heroX + 68 - s * 22;
          const ex = heroX - 10 + s * 14;
          const sy = 24 + s * 12;
          const ey = heroY + 26;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + (ex - sx) * Math.min(1, p * 1.4), sy + (ey - sy) * Math.min(1, p * 1.4));
          ctx.strokeStyle = s % 2 === 0 ? '#a855f7' : '#f5d0fe';
          ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
          ctx.lineWidth = 2.6 - s * 0.5;
          ctx.shadowColor = '#c084fc';
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Magordito-style vertical lightning arc branches for Goblin Chamán
      if (profile.mode === 'shaman_lightning' && progress > 0.08 && progress < 0.72) {
        const arcAlpha = Math.sin(((progress - 0.08) / 0.64) * Math.PI) * 0.7;
        const drawBranch = (x1: number, y1: number, x2: number, y2: number, lw: number) => {
          const steps = 6;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 18;
            ctx.lineTo(
              x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
              y1 + (y2 - y1) * t + (Math.random() - 0.5) * 8
            );
          }
          ctx.lineTo(x2, y2);
          const isIceBlueArc = effectiveAccent === '#38bdf8' || effectiveParticles === 'lightning';
          ctx.strokeStyle = isIceBlueArc
            ? `rgba(56, 189, 248, ${arcAlpha})`
            : `rgba(52, 211, 153, ${arcAlpha})`;
          ctx.lineWidth = lw;
          ctx.shadowColor = isIceBlueArc ? '#0ea5e9' : '#10b981';
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.strokeStyle = isIceBlueArc
            ? `rgba(224, 242, 254, ${arcAlpha * 0.92})`
            : `rgba(236, 253, 245, ${arcAlpha * 0.9})`;
          ctx.lineWidth = Math.max(1, lw * 0.42);
          ctx.stroke();
          ctx.restore();
        };
        drawBranch(heroX - 14, 14, heroX - 2, heroY + 62, 1.9);
        if (isUlt) {
          drawBranch(heroX + 18, 18, heroX + 6, heroY + 58, 1.7);
        }
      }

      // Nordic Runic Hexagonal Shockwave for Icespear Shield Bash / Ults
      if (isRunicShieldMode && progress > 0.18 && progress < 0.78) {
        const p = (progress - 0.18) / 0.6;
        const hexAlpha = Math.sin(p * Math.PI) * (isUlt ? 0.82 : 0.68);
        const hexRadius = 32 + p * (isUlt ? 46 : 36);
        ctx.save();
        drawHexagon(heroX + 8, heroY - 6, hexRadius, p * 0.42);
        ctx.strokeStyle = `rgba(56, 189, 248, ${hexAlpha})`;
        ctx.lineWidth = isUlt ? 3.0 : 2.3;
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.stroke();

        drawHexagon(heroX + 8, heroY - 6, hexRadius * 0.68, -p * 0.55);
        ctx.strokeStyle = `rgba(254, 240, 138, ${hexAlpha * 0.8})`;
        ctx.lineWidth = 1.7;
        ctx.shadowColor = '#fbbf24';
        ctx.stroke();
        ctx.restore();
      }

      // Sonic Warcry Wave Rings traveling from Enemy -> Hero
      if (isRoarOrMaceUlt && progress > 0.08 && progress < 0.72) {
        const isElectricRoar = effectiveAccent === '#38bdf8';
        for (let wIdx = 0; wIdx < 3; wIdx++) {
          const wStart = 0.08 + wIdx * 0.1;
          const wSpan = 0.46;
          if (progress > wStart && progress < wStart + wSpan) {
            const wp = (progress - wStart) / wSpan;
            const waveX = enemyX - 24 + (heroX - (enemyX - 24)) * wp;
            const waveY = enemyY - 12 + (heroY - (enemyY - 12)) * wp;
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(waveX, waveY, 12 + wp * 26, 26 + wp * 52, 0, Math.PI * 0.55, Math.PI * 1.45);
            const ringCol = isElectricRoar
              ? wIdx % 2 === 0
                ? '#38bdf8'
                : '#fde047'
              : wIdx % 2 === 0
              ? '#ef4444'
              : '#38bdf8';
            ctx.strokeStyle = ringCol;
            ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.85;
            ctx.lineWidth = 3.2 - wp * 1.2;
            ctx.shadowColor = ringCol;
            ctx.shadowBlur = 14;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Haz concentrado de hielo y chorro de cristales saliendo 100% desde la boca de Cryovain hasta el héroe
      if (profile.mode === 'dragon_ice_breath' && elapsed >= 185 && elapsed <= 955) {
        if (!settledBreathMouth) {
          settledBreathMouth = {
            x: mouthOriginRef.current.x * width,
            y: mouthOriginRef.current.y * height,
          };
        }
        const mx = settledBreathMouth.x;
        const my = settledBreathMouth.y;
        const targetHeroX = Math.max(26, width * (isSmallHeroScale ? 0.14 : 0.13));
        const targetHeroY = height * (isSmallHeroScale ? 0.86 : 0.67);
        const bp = Math.min(1, Math.max(0, (elapsed - 185) / 770));
        const beamAlpha = Math.sin(bp * Math.PI);

        if (elapsed <= 680) {
          const travelX = targetHeroX - mx;
          const travelY = targetHeroY - my;
          for (let k = 0; k < 2; k++) {
            const steps = 10 + Math.random() * 7;
            particles.push({
              x: mx + (Math.random() - 0.5) * 8,
              y: my + (Math.random() - 0.5) * 8,
              vx: travelX / steps + (Math.random() - 0.5) * 1.2,
              vy: travelY / steps + (Math.random() - 0.5) * 1.2,
              size: 2.4 + Math.random() * 2.8,
              life: 0,
              maxLife: Math.round(steps) + 6,
              color: Math.random() < 0.33 ? '#ffffff' : Math.random() < 0.5 ? '#38bdf8' : '#bae6fd',
              trail: true,
              shape: 'diamond',
              gravity: 0.02,
            });
          }
        }

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(targetHeroX, targetHeroY);
        ctx.strokeStyle = `rgba(56, 189, 248, ${beamAlpha * 0.72})`;
        ctx.lineWidth = 15 * (0.7 + beamAlpha * 0.5);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(targetHeroX, targetHeroY);
        ctx.strokeStyle = `rgba(240, 249, 255, ${beamAlpha * 0.95})`;
        ctx.lineWidth = 5.5 * (0.75 + beamAlpha * 0.45);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#e0f2fe';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
      }

      // Aliento Infernal AAA de Ignivrax: núcleo blanco-dorado y estela de llamas/ascuas saliendo 100% de su boca
      if (profile.mode === 'dragon_fire_breath' && elapsed >= 170 && elapsed <= 980) {
        if (!settledBreathMouth || elapsed <= 220) {
          settledBreathMouth = {
            x: mouthOriginRef.current.x * width,
            y: mouthOriginRef.current.y * height,
          };
        }
        const mx = settledBreathMouth.x;
        const my = settledBreathMouth.y;
        const targetHeroX = Math.max(24, width * (isSmallHeroScale ? 0.135 : 0.13));
        const targetHeroY = height * (isSmallHeroScale ? 0.87 : 0.67);
        const bp = Math.min(1, Math.max(0, (elapsed - 170) / 810));
        const beamAlpha = Math.sin(bp * Math.PI);

        if (elapsed <= 740) {
          const travelX = targetHeroX - mx;
          const travelY = targetHeroY - my;
          for (let k = 0; k < 3; k++) {
            const steps = 9 + Math.random() * 6;
            particles.push({
              x: mx + (Math.random() - 0.5) * 10,
              y: my + (Math.random() - 0.5) * 10,
              vx: travelX / steps + (Math.random() - 0.5) * 1.9,
              vy: travelY / steps + (Math.random() - 0.5) * 1.9,
              size: 2.3 + Math.random() * 2.8,
              life: 0,
              maxLife: Math.round(steps) + 7,
              color:
                k === 0
                  ? '#fef08a'
                  : Math.random() < 0.45
                  ? '#f97316'
                  : '#ef4444',
              trail: true,
              shape: k === 0 ? 'diamond' : 'spark',
              gravity: -0.05,
            });
          }
        }

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(targetHeroX, targetHeroY);
        ctx.strokeStyle = `rgba(239, 68, 68, ${beamAlpha * 0.56})`;
        ctx.lineWidth = 22 * (0.7 + beamAlpha * 0.45);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 28;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(targetHeroX, targetHeroY);
        ctx.strokeStyle = `rgba(251, 146, 60, ${beamAlpha * 0.78})`;
        ctx.lineWidth = 11 * (0.72 + beamAlpha * 0.45);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 16;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(targetHeroX, targetHeroY);
        ctx.strokeStyle = `rgba(254, 249, 195, ${beamAlpha * 0.96})`;
        ctx.lineWidth = 4.5 * (0.75 + beamAlpha * 0.4);
        ctx.lineCap = 'round';
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      // Ondas sísmicas ardientes en el punto exacto de impacto de los puños de Ignivrax (Cráter)
      if (profile.mode === 'dragon_crater_slam' && elapsed >= 35 && elapsed <= 680) {
        const cp = (elapsed - 35) / 645;
        const slamX = launchTipRef.current.x * width;
        const slamY = launchTipRef.current.y * height + 10;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(slamX, slamY, 28 + cp * 116, 8 + cp * 26, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#fb923c';
        ctx.globalAlpha = (1 - cp) * 0.92;
        ctx.lineWidth = 3.5 * (1 - cp * 0.45);
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();
      }

      // Mutación Ambiental del Semiplano (Midas Fase 3): daño exclusivamente atmosférico del entorno sin ataques desde Midas
      if (profile.mode === 'midas_p3_planar_shift' && progress > 0.04 && progress < 0.9) {
        const planeDmg = activeAttack.dndDamageType || 'radiant';
        const envAlpha = Math.sin(((progress - 0.04) / 0.86) * Math.PI);

        if (planeDmg === 'cold') {
          ctx.save();
          for (let s = 0; s < 10; s++) {
            const p = ((progress * 1.6 + s * 0.1) % 1);
            const sx = width * (1.05 - p * 1.15);
            const sy = height * (0.08 + ((s * 0.13) % 0.78)) + p * 75;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - 64, sy + 28);
            ctx.strokeStyle = s % 2 === 0 ? `rgba(224, 242, 254, ${envAlpha * 0.65})` : `rgba(56, 189, 248, ${envAlpha * 0.55})`;
            ctx.lineWidth = 2.2;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
            ctx.stroke();
          }
          ctx.restore();
        } else if (planeDmg === 'lightning') {
          if (progress > 0.12 && progress < 0.68) {
            const boltAlpha = Math.sin(((progress - 0.12) / 0.56) * Math.PI) * 0.92;
            for (let b = 0; b < 2; b++) {
              const bx = heroX + (b === 0 ? -12 : 18);
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(bx + (b === 0 ? -16 : 22), 0);
              const segs = 7;
              for (let s = 1; s < segs; s++) {
                const t = s / segs;
                ctx.lineTo(
                  bx + Math.sin(elapsed * 0.06 + s * 2.7 + b) * 14,
                  heroFeetY * t
                );
              }
              ctx.lineTo(bx, heroFeetY);
              ctx.strokeStyle = `rgba(34, 211, 238, ${boltAlpha})`;
              ctx.lineWidth = b === 0 ? 3.4 : 2.2;
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 18;
              ctx.stroke();
              ctx.strokeStyle = `rgba(240, 249, 255, ${boltAlpha * 0.95})`;
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.restore();
            }
          }
        } else if (planeDmg === 'fire') {
          ctx.save();
          for (let f = 0; f < 3; f++) {
            const waveP = (progress * 1.4 + f * 0.22) % 1;
            ctx.beginPath();
            ctx.ellipse(heroX, heroFeetY, 24 + waveP * 82, 7 + waveP * 22, 0, 0, Math.PI * 2);
            ctx.strokeStyle = f % 2 === 0 ? `rgba(249, 115, 22, ${(1 - waveP) * envAlpha * 0.85})` : `rgba(254, 240, 138, ${(1 - waveP) * envAlpha * 0.78})`;
            ctx.lineWidth = 2.6;
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = 14;
            ctx.stroke();
          }
          ctx.restore();
        } else if (planeDmg === 'poison') {
          ctx.save();
          for (let g = 0; g < 3; g++) {
            const p = (progress * 1.3 + g * 0.28) % 1;
            ctx.beginPath();
            ctx.ellipse(heroX, heroFeetY - p * 44, 30 + Math.sin(p * Math.PI) * 32, 9 + p * 8, 0, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(132, 204, 22, ${(1 - p) * envAlpha * 0.78})`;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = '#84cc16';
            ctx.shadowBlur = 12;
            ctx.stroke();
          }
          ctx.restore();
        } else if (planeDmg === 'psychic') {
          ctx.save();
          for (let q = 0; q < 2; q++) {
            const rad = 28 + progress * 76 - q * 18;
            if (rad <= 4) continue;
            ctx.beginPath();
            ctx.arc(heroX, heroY, rad, 0, Math.PI * 2);
            ctx.strokeStyle = q === 0 ? `rgba(192, 132, 252, ${envAlpha * 0.78})` : `rgba(232, 121, 249, ${envAlpha * 0.68})`;
            ctx.lineWidth = 2.4;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 16;
            ctx.stroke();
          }
          ctx.restore();
        } else {
          // Radiant: columna celestial vertical descendente desde el cielo sobre el héroe
          ctx.save();
          const grad = ctx.createLinearGradient(heroX - 36, 0, heroX + 36, 0);
          grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
          grad.addColorStop(0.5, `rgba(254, 249, 195, ${envAlpha * 0.42})`);
          grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(heroX - 42, 0, 84, heroFeetY + 12);
          ctx.restore();
        }
      } else if (isMidasMode && progress > 0.05 && progress < 0.88) {
        const isHighTierMidas =
          profile.mode === 'midas_p1_chains' ||
          profile.mode === 'midas_p1_genesis' ||
          profile.mode === 'midas_p2_crisol' ||
          profile.mode === 'midas_p2_cataclysm';

        const magicAlpha = Math.sin(((progress - 0.05) / 0.83) * Math.PI);

        // Círculo mágico rúnico áureo-violeta giratorio bajo los pies del héroe
        if (isHighTierMidas || profile.mode === 'midas_p2_fist') {
          const rx = isSmallHeroScale ? 46 : 64;
          const ry = rx * 0.34;
          ctx.save();
          ctx.translate(heroX, heroFeetY);
          ctx.scale(1, ry / rx);
          ctx.rotate(elapsed * 0.0045);

          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(250, 204, 21, ${magicAlpha * 0.82})`;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 16;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, rx * 0.78, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(168, 85, 247, ${magicAlpha * 0.9})`;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 14;
          ctx.stroke();

          // Hexagrama sagrado interior
          for (let tri = 0; tri < 2; tri++) {
            ctx.beginPath();
            for (let v = 0; v < 3; v++) {
              const ang = tri * (Math.PI / 3) + v * ((Math.PI * 2) / 3);
              const vx = Math.cos(ang) * rx * 0.78;
              const vy = Math.sin(ang) * rx * 0.78;
              if (v === 0) ctx.moveTo(vx, vy);
              else ctx.lineTo(vx, vy);
            }
            ctx.closePath();
            ctx.strokeStyle = tri === 0 ? `rgba(254, 240, 138, ${magicAlpha * 0.75})` : `rgba(192, 132, 252, ${magicAlpha * 0.75})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Haz HDR multicapa para el Juicio del Crisol Planar (Midas P2)
        if (profile.mode === 'midas_p2_crisol' && elapsed >= 85 && elapsed <= 820) {
          const mx = mouthOriginRef.current.x * width;
          const my = mouthOriginRef.current.y * height;
          const bp = Math.sin(((elapsed - 85) / 735) * Math.PI);
          ctx.save();
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(heroX, heroY);
          ctx.strokeStyle = `rgba(147, 51, 234, ${bp * 0.62})`;
          ctx.lineWidth = 24 * (0.72 + bp * 0.42);
          ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 28;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(heroX, heroY);
          ctx.strokeStyle = `rgba(250, 204, 21, ${bp * 0.86})`;
          ctx.lineWidth = 11 * (0.75 + bp * 0.4);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 18;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(heroX, heroY);
          ctx.strokeStyle = `rgba(254, 249, 195, ${bp * 0.98})`;
          ctx.lineWidth = 3.8 * (0.8 + bp * 0.35);
          ctx.shadowColor = '#fef9c3';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.restore();
        }

        // Destellos radiales en estallidos críticos (Génesis y Cataclismo)
        if (
          (profile.mode === 'midas_p1_genesis' ||
            profile.mode === 'midas_p2_cataclysm') &&
          progress > 0.14 &&
          progress < 0.74
        ) {
          const rayP = Math.sin(((progress - 0.14) / 0.6) * Math.PI);
          ctx.save();
          for (let r = 0; r < 6; r++) {
            const ang = r * (Math.PI / 3) + elapsed * 0.0025;
            const len = 48 + rayP * 44;
            ctx.beginPath();
            ctx.moveTo(heroX + Math.cos(ang) * 14, heroY + Math.sin(ang) * 14);
            ctx.lineTo(heroX + Math.cos(ang) * len, heroY + Math.sin(ang) * len);
            ctx.strokeStyle = r % 2 === 0 ? `rgba(254, 240, 138, ${rayP * 0.72})` : `rgba(192, 132, 252, ${rayP * 0.68})`;
            ctx.lineWidth = 2.2;
            ctx.shadowColor = r % 2 === 0 ? '#facc15' : '#a855f7';
            ctx.shadowBlur = 14;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Rayos rúnicos dorados y violeta conectando las manos/puños de Midas con el héroe
        if (isHighTierMidas && progress > 0.08 && progress < 0.78) {
          const arcAlpha = Math.sin(((progress - 0.08) / 0.7) * Math.PI) * 0.88;
          const drawMidasArc = (x1: number, y1: number, x2: number, y2: number, col: string, lw: number) => {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            const segs = 7;
            for (let s = 1; s < segs; s++) {
              const t = s / segs;
              const jitter = Math.sin(elapsed * 0.048 + s * 2.1) * 15;
              ctx.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + jitter);
            }
            ctx.lineTo(x2, y2);
            ctx.strokeStyle = col;
            ctx.globalAlpha = arcAlpha;
            ctx.lineWidth = lw;
            ctx.shadowColor = col;
            ctx.shadowBlur = 16;
            ctx.stroke();
            ctx.restore();
          };
          const h1x =
            profile.mode === 'midas_p2_crisol'
              ? mouthOriginRef.current.x * width
              : launchTipRef.current.x * width;
          const h1y =
            profile.mode === 'midas_p2_crisol'
              ? mouthOriginRef.current.y * height
              : launchTipRef.current.y * height;
          drawMidasArc(h1x, h1y, heroX, heroY, '#a855f7', 3.0);
          drawMidasArc(h1x, h1y, heroX, heroY, '#fde047', 1.4);
          if (launchTip2Ref.current) {
            drawMidasArc(
              launchTip2Ref.current.x * width,
              launchTip2Ref.current.y * height,
              heroX,
              heroY,
              '#c084fc',
              2.4
            );
          }
        }
      }

      // Clean lightning arc for Medusa / Melenudo
      if (effectiveParticles === 'lightning' && progress > 0.12 && progress < 0.62) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(enemyX - 18, enemyY - 10);
        const segs = 6;
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const px = enemyX - 18 + (heroX - (enemyX - 18)) * t;
          const py =
            enemyY -
            10 +
            (heroY - (enemyY - 10)) * t +
            Math.sin(elapsed * 0.05 + s * 2.4) * 14;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(heroX, heroY - 6);
        ctx.strokeStyle = '#e0f2fe';
        ctx.globalAlpha = Math.sin(((progress - 0.12) / 0.5) * Math.PI) * 0.8;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = effectiveAccent;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of particles) {
        pt.life += 1;
        if (pt.life < 0 || pt.life > pt.maxLife) continue;
        const prevX = pt.x;
        const prevY = pt.y;
        if (pt.homingToEnemy) {
          pt.vx += (enemyX - pt.x) * 0.008;
          pt.vy += (enemyY - pt.y) * 0.008;
        }
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.gravity && !pt.homingToEnemy) {
          pt.vy += pt.gravity;
        }

        const lifeFrac = pt.life / pt.maxLife;
        const pAlpha = Math.sin(lifeFrac * Math.PI);

        if (pt.isFly) {
          const wobbleX = Math.sin(elapsed * 0.045 + (pt.flyPhase ?? 0)) * 2.2;
          const wobbleY = Math.cos(elapsed * 0.058 + (pt.flyPhase ?? 0) * 1.7) * 2.2;
          const fx = pt.x + wobbleX;
          const fy = pt.y + wobbleY;
          const wingSpread = 2.4 + Math.sin(elapsed * 0.14 + (pt.flyPhase ?? 0)) * 1.1;
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.max(0, Math.min(1, pAlpha * 0.95));
          // Alas zumbantes verdoso-amarillentas
          ctx.fillStyle = 'rgba(236, 252, 203, 0.84)';
          ctx.beginPath();
          ctx.ellipse(fx - 1.4, fy - 2.1, wingSpread, 1.3, -0.5, 0, Math.PI * 2);
          ctx.ellipse(fx + 1.6, fy - 2.0, wingSpread, 1.3, 0.5, 0, Math.PI * 2);
          ctx.fill();
          // Cuerpo negro de la mosca con tenue brillo tóxico
          ctx.shadowColor = '#a3e635';
          ctx.shadowBlur = 4;
          ctx.fillStyle = '#0f1608';
          ctx.beginPath();
          ctx.ellipse(fx, fy, pt.size * 1.1, pt.size * 0.72, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pAlpha * 0.9));
        ctx.strokeStyle = pt.color;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;

        if (pt.trail) {
          ctx.beginPath();
          ctx.moveTo(prevX - pt.vx * 1.2, prevY - pt.vy * 1.2);
          ctx.lineTo(pt.x, pt.y);
          ctx.lineWidth = pt.size * 0.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        if (pt.shape === 'diamond') {
          const r = pt.size * 0.9;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - r * 1.2);
          ctx.lineTo(pt.x + r * 0.72, pt.y);
          ctx.lineTo(pt.x, pt.y + r * 1.2);
          ctx.lineTo(pt.x - r * 0.72, pt.y);
          ctx.closePath();
          ctx.fill();
        } else if (pt.shape === 'spark') {
          const r = pt.size;
          ctx.beginPath();
          ctx.moveTo(pt.x - r, pt.y);
          ctx.lineTo(pt.x + r, pt.y);
          ctx.moveTo(pt.x, pt.y - r);
          ctx.lineTo(pt.x, pt.y + r);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < totalDurationMs) {
        frameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [activeAttack, vfxKey, isUlt, effectiveAccent, effectiveParticles, profile, isSmallHeroScale, isMediumHeroScale]);

  if (!isActive || !profile) return null;

  const isMode = (m: DeliveryMode) => profile.mode === m;
  const activeImpactSrc = profile.impactSrc ?? '/assets/combat/raxxar_vfx_impacto.webp';
  const activePrimaryOnoSrc = profile.onoSrc;
  const activeSecondaryOnoSrc =
    (isUlt || profile.alwaysDualOno) && profile.ultOnoSrc && profile.ultOnoSrc !== profile.onoSrc
      ? profile.ultOnoSrc
      : undefined;
  const onoRimFilter =
    profile.onoGlowColor === 'crimson_tint'
      ? 'url(#enemy-vfx-crimson-ono-tint-shader)'
      : profile.onoGlowColor === 'crimson'
      ? 'url(#enemy-vfx-ono-crimson-shader)'
      : profile.onoGlowColor === 'gold'
      ? 'url(#enemy-vfx-ono-gold-shader)'
      : profile.onoGlowColor === 'cyan'
      ? 'url(#enemy-vfx-ono-cyan-shader)'
      : profile.onoGlowColor === 'purple'
      ? 'url(#enemy-vfx-ono-purple-shader)'
      : profile.onoGlowColor === 'sickly'
      ? 'url(#enemy-vfx-ono-sickly-shader)'
      : filterUrl;

  const GLINT_MASK_STYLE: React.CSSProperties = {
    mixBlendMode: 'screen',
    WebkitMaskImage:
      'linear-gradient(105deg, transparent 0%, rgba(0,0,0,0.95) 35%, rgba(0,0,0,1) 52%, transparent 78%)',
    maskImage:
      'linear-gradient(105deg, transparent 0%, rgba(0,0,0,0.95) 35%, rgba(0,0,0,1) 52%, transparent 78%)',
    WebkitMaskSize: '230% 100%',
    maskSize: '230% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  };

  /**
   * Proyectiles de arma (lanzas, flechas, virotes, púas...): nacen en la punta del arma del
   * enemigo y recorren en recta la distancia hasta el héroe, girando según su trayectoria real.
   */
  const renderProjectileWave = (
    list: readonly EnemyProjectileSpec[],
    src: string,
    keyPrefix: string,
    opts?: { flipImgX?: boolean; arc?: boolean; spin?: boolean }
  ) =>
    triggeredSteps.map((idx) => {
      const p = list[idx];
      if (!p) return null;
      const dur = p.durationMs ?? 290;
      const heightPx = Math.round(p.widthPx * (p.aspect ?? 0.44));
      const { w, h } = arenaBox;

      // Sale de la punta del arma...
      const startX = launchTip.x * w;
      const startY = launchTip.y * h;
      // ...y llega a la zona de impacto sobre el héroe (adaptada a su escala en jefes gigantes).
      const endX = (isSmallHeroScale ? 0.04 : isMediumHeroScale ? 0.045 : 0.065) * w + 74.5;
      const targetBottomPct = isSmallHeroScale
        ? Math.max(8, p.endBottomPct * 0.42)
        : isMediumHeroScale
        ? Math.max(12, p.endBottomPct * 0.66)
        : p.endBottomPct;
      const endY = h - (targetBottomPct / 100) * h;
      const dx = endX - startX;
      const dy = endY - startY;
      // El arte de estos proyectiles apunta a la izquierda (180º): se gira para seguir la recta.
      const flightAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 180 + p.rotateDeg;

      return (
        <div
          key={`${keyPrefix}-${vfxKey}-${idx}`}
          className="absolute pointer-events-none z-20 overflow-visible"
          style={
            {
              left: `${(launchTip.x * 100).toFixed(2)}%`,
              bottom: `${((1 - launchTip.y) * 100).toFixed(2)}%`,
              width: `${p.widthPx}px`,
              height: `${heightPx}px`,
              transformOrigin: 'left center',
              '--dx': `${dx.toFixed(1)}px`,
              '--dy': `${dy.toFixed(1)}px`,
              animation: `${
                opts?.arc ? 'enemyProjectileArcToTarget' : 'enemyProjectileFlyToTarget'
              } ${dur}ms cubic-bezier(0.16,0.9,0.28,1) forwards`,
            } as React.CSSProperties
          }
        >
          <div
            className="relative w-full h-full"
            style={{
              transform: `rotate(${flightAngle.toFixed(2)}deg)`,
              transformOrigin: 'left center',
            }}
          >
            <img
              src={src}
              alt="Ataque Enemigo"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain ${opts?.spin ? 'animate-[enemySpinLob_0.34s_linear_infinite]' : ''}`}
              style={{
                transform: opts?.flipImgX ? 'scaleX(-1)' : undefined,
                filter: filterUrl,
              }}
            />
            {profile.energyGlint && !opts?.spin && (
              <img
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{
                  ...GLINT_MASK_STYLE,
                  transform: opts?.flipImgX ? 'scaleX(-1)' : undefined,
                  animation: 'enemyEnergySweep 0.36s ease-out forwards',
                }}
              />
            )}
          </div>
        </div>
      );
    });

  const renderSlashWave = (
    list: readonly EnemySlashSpec[],
    src: string,
    keyPrefix: string,
    flipImgX?: boolean
  ) =>
    triggeredSteps.map((idx) => {
      const s = list[idx];
      if (!s) return null;
      return (
        <div
          key={`${keyPrefix}-${vfxKey}-${idx}`}
          className="absolute flex items-center justify-center pointer-events-none z-20 overflow-visible"
          style={{
            left: `${s.leftPct}%`,
            bottom: `${s.bottomPct}%`,
            width: `${s.widthPx}px`,
            height:
              isMode('sword_slash') || profile.spriteSrc.includes('enemy_vfx_goblin_tajo')
                ? `${Math.round(s.widthPx * 0.53)}px`
                : `${s.widthPx}px`,
            transform: `rotate(${s.rotateDeg}deg) ${s.flipY ? 'scaleY(-1)' : ''}`,
          }}
        >
          <div
            className="relative w-full h-full overflow-visible"
            style={{
              transform: flipImgX ? 'scaleX(-1)' : undefined,
            }}
          >
            <img
              src={src}
              alt="Corte Enemigo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain animate-[enemyClawSlashSweep_0.4s_cubic-bezier(0.16,1,0.3,1)_forwards]"
              style={{
                filter: filterUrl,
              }}
            />
            {profile.energyGlint && (
              <img
                src={src}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{
                  ...GLINT_MASK_STYLE,
                  animation:
                    'enemyClawSlashSweep 0.4s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.36s ease-out forwards',
                }}
              />
            )}
          </div>
        </div>
      );
    });

  const renderBoltWave = (list: readonly EnemyImpactSpec[], src: string, keyPrefix: string) =>
    triggeredSteps.map((idx) => {
      const b = list[idx];
      if (!b) return null;
      return (
        <div
          key={`${keyPrefix}-${vfxKey}-${idx}`}
          className="absolute pointer-events-none z-20 overflow-visible origin-right"
          style={{
            left: `${b.leftPct}%`,
            bottom: `${b.bottomPct}%`,
            width: `${b.sizePx}px`,
            height: '78px',
            transform: `rotate(${b.rotateDeg}deg)`,
          }}
        >
          <img
            src={src}
            alt="Descarga"
            referrerPolicy="no-referrer"
            className="w-full h-full object-fill origin-center animate-[enemyBoltSnapLeft_0.38s_cubic-bezier(0.16,1,0.3,1)_forwards]"
            style={{ filter: filterUrl }}
          />
        </div>
      );
    });

  return (
    <>
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="enemy-vfx-crimson-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#ef4444" floodOpacity="0.9" />
          </filter>
          <filter id="enemy-vfx-steel-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#60a5fa" floodOpacity="0.9" />
          </filter>
          <filter id="enemy-vfx-icespear-steel-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.08" numOctaves="2" seed="4" result="steelNoise">
              <animate attributeName="baseFrequency" values="0.02 0.07; 0.045 0.13; 0.02 0.07" dur="0.32s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="steelNoise" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="shimmerEdge" />
            <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="#38bdf8" floodOpacity="0.95" result="cyanGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.1" floodColor="#e0f2fe" floodOpacity="0.9" result="iceRim" />
            <feMerge>
              <feMergeNode in="cyanGlow" />
              <feMergeNode in="iceRim" />
              <feMergeNode in="shimmerEdge" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-icespear-shield-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03 0.09" numOctaves="2" seed="9" result="runeNoise">
              <animate attributeName="baseFrequency" values="0.024 0.08; 0.052 0.14; 0.024 0.08" dur="0.28s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="runeNoise" scale="3.0" xChannelSelector="R" yChannelSelector="G" result="kineticRune" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#22d3ee" floodOpacity="0.96" result="cyanCorona" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fef08a" floodOpacity="0.72" result="goldCore" />
            <feMerge>
              <feMergeNode in="cyanCorona" />
              <feMergeNode in="goldCore" />
              <feMergeNode in="kineticRune" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-icespear-fire-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.03 0.09" numOctaves="2" seed="7" result="flameNoise">
              <animate attributeName="baseFrequency" values="0.025 0.08; 0.055 0.14; 0.025 0.08" dur="0.24s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="flameNoise" scale="2.8" xChannelSelector="R" yChannelSelector="G" result="flameWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#f97316" floodOpacity="0.96" result="emberGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#fde047" floodOpacity="0.88" result="solarRim" />
            <feMerge>
              <feMergeNode in="emberGlow" />
              <feMergeNode in="solarRim" />
              <feMergeNode in="flameWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-icespear-crimson-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ef4444" floodOpacity="0.95" result="crimsonGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fbbf24" floodOpacity="0.82" result="goldRim" />
            <feMerge>
              <feMergeNode in="crimsonGlow" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-icespear-roar-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04 0.1" numOctaves="2" seed="12" result="sonicNoise">
              <animate attributeName="baseFrequency" values="0.03 0.09; 0.068 0.16; 0.03 0.09" dur="0.22s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="sonicNoise" scale="4.2" xChannelSelector="R" yChannelSelector="G" result="sonicPulse" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#ef4444" floodOpacity="0.95" result="roarRed" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#38bdf8" floodOpacity="0.85" result="roarCyan" />
            <feMerge>
              <feMergeNode in="roarRed" />
              <feMergeNode in="roarCyan" />
              <feMergeNode in="sonicPulse" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-ono-cyan-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.0" floodColor="#22d3ee" floodOpacity="0.92" result="cyanGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#cffafe" floodOpacity="0.95" result="iceRim" />
            <feMerge>
              <feMergeNode in="cyanGlow" />
              <feMergeNode in="iceRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-ono-crimson-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ef4444" floodOpacity="0.95" result="redGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#fde047" floodOpacity="0.9" result="goldRim" />
            <feMerge>
              <feMergeNode in="redGlow" />
              <feMergeNode in="goldRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-crimson-ono-tint-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.38 0.92 0.85 0 0.04
                      0.14 0.14 0.14 0 0
                      0.12 0.10 0.16 0 0
                      0    0    0    1 0"
              result="crimsonText"
            />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ef4444" floodOpacity="0.95" result="redGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#fda4af" floodOpacity="0.92" result="roseRim" />
            <feMerge>
              <feMergeNode in="redGlow" />
              <feMergeNode in="roseRim" />
              <feMergeNode in="crimsonText" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-ono-gold-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#f97316" floodOpacity="0.95" result="fireGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#fef08a" floodOpacity="0.95" result="lemonRim" />
            <feMerge>
              <feMergeNode in="fireGlow" />
              <feMergeNode in="lemonRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-ono-purple-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#9333ea" floodOpacity="0.95" result="voidGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#f5d0fe" floodOpacity="0.95" result="spectralRim" />
            <feMerge>
              <feMergeNode in="voidGlow" />
              <feMergeNode in="spectralRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-crimson-claw-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.03 0.08" numOctaves="2" seed="3" result="clawNoise">
              <animate attributeName="baseFrequency" values="0.025 0.07; 0.05 0.13; 0.025 0.07" dur="0.24s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="clawNoise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="clawWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ef4444" floodOpacity="0.96" result="bloodGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#fda4af" floodOpacity="0.88" result="roseRim" />
            <feMerge>
              <feMergeNode in="bloodGlow" />
              <feMergeNode in="roseRim" />
              <feMergeNode in="clawWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-frost-cryo-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.08" numOctaves="2" seed="11" result="iceNoise">
              <animate attributeName="baseFrequency" values="0.022 0.07; 0.048 0.12; 0.022 0.07" dur="0.3s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="iceNoise" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="iceShimmer" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#38bdf8" floodOpacity="0.96" result="cryoGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#e0f2fe" floodOpacity="0.95" result="frostRim" />
            <feMerge>
              <feMergeNode in="cryoGlow" />
              <feMergeNode in="frostRim" />
              <feMergeNode in="iceShimmer" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-cryo-dragon-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feTurbulence type="fractalNoise" baseFrequency="0.024 0.075" numOctaves="2" seed="42" result="cryoNoise">
              <animate attributeName="baseFrequency" values="0.02 0.065; 0.052 0.135; 0.02 0.065" dur="0.26s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="cryoNoise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="cryoWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="4.0" floodColor="#0ea5e9" floodOpacity="0.98" result="glacierAura" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#f0f9ff" floodOpacity="0.96" result="iceWhiteCore" />
            <feMerge>
              <feMergeNode in="glacierAura" />
              <feMergeNode in="iceWhiteCore" />
              <feMergeNode in="cryoWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-cryo-mist-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.25 0.45 0.25 0 0
                      0.20 0.65 0.35 0 0
                      0.25 0.85 0.55 0 0.04
                      0    0    0    1 0"
              result="glacialMistColor"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.06" numOctaves="2" seed="27" result="mistNoise">
              <animate attributeName="baseFrequency" values="0.018 0.05; 0.04 0.10; 0.018 0.05" dur="0.34s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="glacialMistColor" in2="mistNoise" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="mistWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="5.0" floodColor="#7dd3fc" floodOpacity="0.95" result="mistGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="2.0" floodColor="#f0f9ff" floodOpacity="0.9" result="mistCore" />
            <feMerge>
              <feMergeNode in="mistGlow" />
              <feMergeNode in="mistCore" />
              <feMergeNode in="mistWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-abyssal-spear-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.82 0.05 0.55 0 0.06
                      0.10 0.30 0.45 0 0
                      0.55 0.25 1.15 0 0.14
                      0    0    0    1 0"
              result="violetShift"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.03 0.08" numOctaves="2" seed="15" result="abyssNoise">
              <animate attributeName="baseFrequency" values="0.025 0.07; 0.05 0.13; 0.025 0.07" dur="0.26s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="violetShift" in2="abyssNoise" scale="2.5" xChannelSelector="R" yChannelSelector="G" result="abyssWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#9333ea" floodOpacity="0.96" result="voidAura" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#f5d0fe" floodOpacity="0.9" result="spectralRim" />
            <feMerge>
              <feMergeNode in="voidAura" />
              <feMergeNode in="spectralRim" />
              <feMergeNode in="abyssWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-abyssal-void-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.028 0.09" numOctaves="2" seed="19" result="voidNoise">
              <animate attributeName="baseFrequency" values="0.022 0.08; 0.052 0.14; 0.022 0.08" dur="0.25s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="voidNoise" scale="2.8" xChannelSelector="R" yChannelSelector="G" result="voidWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#a855f7" floodOpacity="0.96" result="violetGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#e9d5ff" floodOpacity="0.9" result="voidRim" />
            <feMerge>
              <feMergeNode in="violetGlow" />
              <feMergeNode in="voidRim" />
              <feMergeNode in="voidWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-volt-slam-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="turbulence" baseFrequency="0.032 0.09" numOctaves="2" seed="21" result="voltNoise">
              <animate attributeName="baseFrequency" values="0.024 0.08; 0.055 0.14; 0.024 0.08" dur="0.22s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="voltNoise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="voltWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#38bdf8" floodOpacity="0.96" result="voltCyan" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#fef08a" floodOpacity="0.88" result="voltGoldRim" />
            <feMerge>
              <feMergeNode in="voltCyan" />
              <feMergeNode in="voltGoldRim" />
              <feMergeNode in="voltWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-venom-acid-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03 0.08" numOctaves="2" seed="25" result="acidNoise">
              <animate attributeName="baseFrequency" values="0.024 0.07; 0.052 0.13; 0.024 0.07" dur="0.26s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="acidNoise" scale="2.8" xChannelSelector="R" yChannelSelector="G" result="acidWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#84cc16" floodOpacity="0.95" result="limeGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#c084fc" floodOpacity="0.82" result="miasmaRim" />
            <feMerge>
              <feMergeNode in="limeGlow" />
              <feMergeNode in="miasmaRim" />
              <feMergeNode in="acidWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-bulezau-putrid-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.026 0.075" numOctaves="2" seed="31" result="rotNoise">
              <animate attributeName="baseFrequency" values="0.02 0.065; 0.048 0.125; 0.02 0.065" dur="0.28s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="rotNoise" scale="2.5" xChannelSelector="R" yChannelSelector="G" result="rotWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#84cc16" floodOpacity="0.94" result="sicklyGreen" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor="#fde047" floodOpacity="0.86" result="biliousYellow" />
            <feMerge>
              <feMergeNode in="sicklyGreen" />
              <feMergeNode in="biliousYellow" />
              <feMergeNode in="rotWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-ono-sickly-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#84cc16" floodOpacity="0.95" result="sicklyGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.3" floodColor="#fef08a" floodOpacity="0.92" result="bileRim" />
            <feMerge>
              <feMergeNode in="sicklyGlow" />
              <feMergeNode in="bileRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-gold-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#fbbf24" floodOpacity="0.92" />
          </filter>
          <filter id="enemy-vfx-gold-slash-shader" x="-10%" y="-10%" width="120%" height="120%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.25 0.65 1.15 0 0.08
                      0.15 0.52 0.88 0 0.04
                      0.05 0.12 0.28 0 0
                      0    0    0    1 0"
            />
          </filter>
          <filter id="enemy-vfx-goblin-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#84cc16" floodOpacity="0.9" />
          </filter>
          <filter id="enemy-vfx-shaman-lightning-shader" x="-25%" y="-25%" width="150%" height="150%">
            <feTurbulence type="fractalNoise" baseFrequency="0.025 0.07" numOctaves="2" seed="6" result="noise">
              <animate attributeName="baseFrequency" values="0.02 0.06; 0.045 0.11; 0.02 0.06" dur="0.28s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" result="warped" />
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#34d399" floodOpacity="0.72" result="emeraldGlow" />
            <feMerge>
              <feMergeNode in="emeraldGlow" />
              <feMergeNode in="warped" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-fire-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#f97316" floodOpacity="0.94" />
          </filter>
          <filter id="enemy-vfx-frost-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#38bdf8" floodOpacity="0.94" />
          </filter>
          <filter id="enemy-vfx-acid-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#84cc16" floodOpacity="0.92" />
          </filter>
          <filter id="enemy-vfx-void-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#a855f7" floodOpacity="0.94" />
          </filter>
          <filter id="enemy-vfx-lightning-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="#22d3ee" floodOpacity="0.95" />
          </filter>
          <filter id="enemy-vfx-emerald-flame-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.06 0.22 0.08 0 0.02
                      0.65 1.35 0.35 0 0.14
                      0.15 0.42 0.12 0 0.03
                      0    0    0    1 0"
              result="emeraldTint"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.026 0.07" numOctaves="2" seed="44" result="emeraldNoise">
              <animate attributeName="baseFrequency" values="0.022 0.06; 0.048 0.12; 0.022 0.06" dur="0.28s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="emeraldTint" in2="emeraldNoise" scale="3" xChannelSelector="R" yChannelSelector="G" result="emeraldWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#22c55e" floodOpacity="0.95" result="emeraldGlow" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#bef264" floodOpacity="0.9" result="emeraldCore" />
            <feMerge>
              <feMergeNode in="emeraldGlow" />
              <feMergeNode in="emeraldCore" />
              <feMergeNode in="emeraldWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-arana-fire-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1.25 0.65 0.25 0 0.14
                      0.42 0.38 0.08 0 0.02
                      0.04 0.02 0.02 0 0
                      0    0    0    1 0"
              result="flameTint"
            />
            <feTurbulence type="turbulence" baseFrequency="0.026 0.08" numOctaves="2" seed="17" result="flameNoise">
              <animate attributeName="baseFrequency" values="0.022 0.07; 0.052 0.14; 0.022 0.07" dur="0.24s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="flameTint" in2="flameNoise" scale="3.0" xChannelSelector="R" yChannelSelector="G" result="flameWarp" />
            <feDropShadow dx="0" dy="0" stdDeviation="4.0" floodColor="#f97316" floodOpacity="0.98" result="emberAura" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.6" floodColor="#fef08a" floodOpacity="0.92" result="solarCore" />
            <feMerge>
              <feMergeNode in="emberAura" />
              <feMergeNode in="solarCore" />
              <feMergeNode in="flameWarp" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-spider-web-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0.85 0.95 0.95 0 0.12
                      0.82 0.92 0.92 0 0.12
                      0.78 0.88 0.88 0 0.10
                      0    0    0    1 0"
              result="webSilver"
            />
            <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="#f5f5f4" floodOpacity="0.92" result="webGlow" />
            <feMerge>
              <feMergeNode in="webGlow" />
              <feMergeNode in="webSilver" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-bramble-thorn-shader" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.8" floodColor="#84cc16" floodOpacity="0.82" result="thornAura" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.2" floodColor="#d9f99d" floodOpacity="0.72" result="sporeRim" />
            <feMerge>
              <feMergeNode in="thornAura" />
              <feMergeNode in="sporeRim" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-midas-gold-purple-shader" x="-35%" y="-35%" width="170%" height="170%">
            <feTurbulence type="fractalNoise" baseFrequency="0.024 0.07" numOctaves="2" seed="37" result="midasNoise">
              <animate attributeName="baseFrequency" values="0.02 0.06; 0.042 0.11; 0.02 0.06" dur="0.3s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="midasNoise" scale="1.7" xChannelSelector="R" yChannelSelector="G" result="midasRipple" />
            <feComponentTransfer in="midasRipple" result="goldLuster">
              <feFuncR type="linear" slope="1.08" intercept="0.02" />
              <feFuncG type="linear" slope="1.05" intercept="0.01" />
              <feFuncB type="linear" slope="1.04" />
            </feComponentTransfer>
            <feDropShadow dx="0" dy="0" stdDeviation="4.4" floodColor="#a855f7" floodOpacity="0.96" result="purpleChains" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.9" floodColor="#fde047" floodOpacity="0.95" result="goldCore" />
            <feMerge>
              <feMergeNode in="purpleChains" />
              <feMergeNode in="goldCore" />
              <feMergeNode in="goldLuster" />
            </feMerge>
          </filter>
          <filter id="enemy-vfx-midas-planar-shader" x="-40%" y="-40%" width="180%" height="180%">
            <feTurbulence type="turbulence" baseFrequency="0.028 0.085" numOctaves="2" seed="53" result="planarNoise">
              <animate attributeName="baseFrequency" values="0.022 0.075; 0.05 0.135; 0.022 0.075" dur="0.24s" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="planarNoise" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="planarWarp" />
            <feDropShadow dx="-2.4" dy="0" stdDeviation="3.2" floodColor="#c084fc" floodOpacity="0.92" result="prismLeft" />
            <feDropShadow dx="2.4" dy="0" stdDeviation="2.6" floodColor="#facc15" floodOpacity="0.92" result="prismRight" />
            <feDropShadow dx="0" dy="0" stdDeviation="5.2" floodColor="#9333ea" floodOpacity="0.96" result="voidBloom" />
            <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#fef9c3" floodOpacity="0.96" result="solarBloom" />
            <feMerge>
              <feMergeNode in="voidBloom" />
              <feMergeNode in="prismLeft" />
              <feMergeNode in="prismRight" />
              <feMergeNode in="solarBloom" />
              <feMergeNode in="planarWarp" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      <div
        ref={containerRef}
        key={`enemy-vfx-${profile.mode}-${vfxKey}`}
        className="absolute inset-0 pointer-events-none z-[35] overflow-visible select-none"
      >

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* CORTES DE ESPADA / DAGA / GARRAS / GUADAÑAS */}
        {(isMode('sword_slash') ||
          isMode('dagger_slash') ||
          isMode('claw_swipe') ||
          isMode('scythe_slash')) &&
          renderSlashWave(
            isUlt || profile.alwaysDoubleSlash ? SLASH_DOUBLE : SLASH_SINGLE,
            profile.spriteSrc,
            'slash',
            profile.flipImgX
          )}

        {/* HACHAS (con arco descendente) */}
        {isMode('axe_cleave') &&
          triggeredSteps.map((idx) => (
            <div
              key={`axe-${vfxKey}-${idx}`}
              className="absolute left-[5.5%] bottom-[19%] w-[172px] h-[172px] pointer-events-none z-20 flex items-center justify-center"
            >
              <img
                src={profile.spriteSrc}
                alt="Hachazo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyOverheadSwingLeft_0.42s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* MAZAS, GARROTES Y APLASTAMIENTO SÍSMICO */}
        {(isMode('club_smash') || isMode('hammer_slam')) &&
          triggeredSteps.map((idx) => {
            const swing = profile.swingFromWeapon ? getSwingStartOffset(5, 18, 172) : null;
            return (
              <div
                key={`club-${vfxKey}-${idx}`}
                className="absolute left-[5%] bottom-[18%] w-[172px] h-[172px] pointer-events-none z-20 flex items-center justify-center"
              >
                <img
                  src={profile.spriteSrc}
                  alt="Golpe Contundente"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain ${
                    swing
                      ? 'animate-[enemySwingFromWeapon_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                      : 'animate-[enemyOverheadSwingLeft_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                  }`}
                  style={
                    swing
                      ? ({
                          filter: filterUrl,
                          '--swing-x': `${swing.x}px`,
                          '--swing-y': `${swing.y}px`,
                        } as React.CSSProperties)
                      : { filter: filterUrl }
                  }
                />
              </div>
            );
          })}

        {/* APLASTAMIENTO SÍSMICO / GOLPE DE PUÑO (Titán Melenudo / Orco Caudillo / Araknoide Musculoso estilo Magordito) */}
        {isMode('punch_slam') &&
          triggeredSteps.map((idx) => {
            const punchLeft = isSpiderWebPunchMode ? (isUlt ? 5.5 : 6) : 3.5;
            const punchBottom = isSpiderWebPunchMode ? (isUlt ? 22 : 23) : 16;
            const punchSize = isSpiderWebPunchMode ? (isUlt ? 156 : 138) : 196;
            const swing = profile.swingFromWeapon
              ? getSwingStartOffset(punchLeft, punchBottom, punchSize)
              : null;
            return (
              <div
                key={`punch-slam-${vfxKey}-${idx}`}
                className={`absolute pointer-events-none z-20 flex items-center justify-center ${
                  isSpiderWebPunchMode
                    ? isUlt
                      ? 'left-[5.5%] bottom-[22%] w-[156px] h-[156px]'
                      : 'left-[6%] bottom-[23%] w-[138px] h-[138px]'
                    : 'left-[3.5%] bottom-[16%] w-[196px] h-[196px]'
                }`}
              >
                <div className="relative w-full h-full overflow-visible">
                  <img
                    src={profile.spriteSrc}
                    alt="Impacto de Puño"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain ${
                      swing
                        ? 'animate-[enemySwingFromWeapon_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                        : 'animate-[enemySlamBurstPop_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                    }`}
                    style={
                      swing
                        ? ({
                            filter: filterUrl,
                            '--swing-x': `${swing.x}px`,
                            '--swing-y': `${swing.y}px`,
                          } as React.CSSProperties)
                        : { filter: filterUrl }
                    }
                  />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemySlamBurstPop 0.46s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.38s ease-out forwards',
                    }}
                  />
                )}
                </div>
              </div>
            );
          })}

        {/* MAZA CON PÚAS DEL SARGENTO ACORAZADO (Maza Rompe-Huesos) */}
        {isMode('mace_smash') &&
          triggeredSteps.map((idx) => (
            <div
              key={`mace-${vfxKey}-${idx}`}
              className="absolute left-[3.5%] bottom-[16%] w-[198px] h-[198px] pointer-events-none z-20 flex items-center justify-center"
            >
              <img
                src={profile.spriteSrc}
                alt="Maza Rompe-Huesos"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyMaceSmashLeft_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* RUGIDO DE LA GUARNICIÓN (Onda sónica del Sargento) */}
        {isMode('warcry_roar') &&
          triggeredSteps.map((idx) => (
            <div
              key={`roar-${vfxKey}-${idx}`}
              className="absolute left-[6%] bottom-[21%] w-[188px] h-[188px] pointer-events-none z-20 flex items-center justify-center"
            >
              <img
                src={profile.spriteSrc}
                alt="Rugido de la Guarnición"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyWarcryWaveLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* JUICIO MARCIAL DEL SARGENTO (Onda sónica + Salto con maza) */}
        {isMode('mace_judgment_ult') && (
          <>
            {triggeredSteps.includes(0) && (
              <div className="absolute left-[6.5%] bottom-[21%] w-[184px] h-[184px] pointer-events-none z-20 flex items-center justify-center">
                <img
                  src={profile.secondarySpriteSrc ?? '/assets/combat/guardia_vfx_rugido_onda.webp'}
                  alt="Onda de Juicio"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyWarcryWaveLeft_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: 'url(#enemy-vfx-icespear-roar-shader)' }}
                />
              </div>
            )}
            {triggeredSteps.includes(1) && (() => {
              const swing = profile.swingFromWeapon ? getSwingStartOffset(3, 15, 212) : null;
              return (
                <div className="absolute left-[3%] bottom-[15%] w-[212px] h-[212px] pointer-events-none z-[21] flex items-center justify-center">
                  <img
                    src={profile.spriteSrc}
                    alt="Juicio Marcial"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain ${
                      swing
                        ? 'animate-[enemySwingFromWeapon_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                        : 'animate-[enemyMaceSmashLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                    }`}
                    style={
                      swing
                        ? ({
                            filter: 'url(#enemy-vfx-icespear-crimson-shader)',
                            '--swing-x': `${swing.x}px`,
                            '--swing-y': `${swing.y}px`,
                          } as React.CSSProperties)
                        : { filter: 'url(#enemy-vfx-icespear-crimson-shader)' }
                    }
                  />
                </div>
              );
            })()}
          </>
        )}

        {/* EMBESTIDA DE ESCUDO / BARRERA DE BROQUEL */}
        {isMode('shield_bash') &&
          triggeredSteps.map((idx) => (
            <div
              key={`shield-bash-${vfxKey}-${idx}`}
              className="absolute left-[4.5%] bottom-[19%] w-[184px] h-[184px] pointer-events-none z-20 flex items-center justify-center"
            >
              <img
                src={profile.spriteSrc}
                alt="Embestida de Escudo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* MURO INFRANQUEABLE DE ACERO (Espadachín Ult: Escudo + Doble Tajo) */}
        {isMode('shield_sword_ult') && (
          <>
            {triggeredSteps.includes(0) && (
              <div className="absolute left-[5%] bottom-[19%] w-[182px] h-[182px] pointer-events-none z-20 flex items-center justify-center">
                <img
                  src={profile.secondarySpriteSrc ?? '/assets/combat/guardia_vfx_escudo_embestida.webp'}
                  alt="Muro de Escudo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.42s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: 'url(#enemy-vfx-icespear-shield-shader)' }}
                />
              </div>
            )}
            {SLASH_DOUBLE.map((s, idx) =>
              triggeredSteps.includes(idx + 1) ? (
                <div
                  key={`sword-ult-${vfxKey}-${idx}`}
                  className="absolute flex items-center justify-center pointer-events-none z-[21] overflow-visible"
                  style={{
                    left: `${s.leftPct}%`,
                    bottom: `${s.bottomPct}%`,
                    width: `${s.widthPx + 14}px`,
                    height: `${s.widthPx + 14}px`,
                    transform: `rotate(${s.rotateDeg}deg) ${s.flipY ? 'scaleY(-1)' : ''}`,
                  }}
                >
                  <div className="relative w-full h-full overflow-visible">
                    <img
                      src={profile.spriteSrc}
                      alt="Tajo de Acero"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain animate-[enemyClawSlashSweep_0.4s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                      style={{ filter: 'url(#enemy-vfx-icespear-steel-shader)' }}
                    />
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{
                        mixBlendMode: 'screen',
                        WebkitMaskImage:
                          'linear-gradient(105deg, transparent 0%, rgba(0,0,0,0.95) 35%, rgba(0,0,0,1) 52%, transparent 78%)',
                        maskImage:
                          'linear-gradient(105deg, transparent 0%, rgba(0,0,0,0.95) 35%, rgba(0,0,0,1) 52%, transparent 78%)',
                        WebkitMaskSize: '230% 100%',
                        maskSize: '230% 100%',
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        animation:
                          'enemyClawSlashSweep 0.4s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.36s ease-out forwards',
                      }}
                    />
                  </div>
                </div>
              ) : null
            )}
          </>
        )}

        {/* LANZAS Y PATAS DE AIRE TRIANGULAR (Lanzas + Araknoide Delgado Ovíparo + Cuchillas de Aire) */}
        {isMode('spear_thrust') &&
          renderProjectileWave(
            isUlt
              ? SPEAR_TRIPLE
              : isSpecial && activeAttack?.enemyConfigId === 'elemental_aire'
              ? SPEAR_DOUBLE
              : SPEAR_SINGLE,
            profile.spriteSrc,
            'spear',
            { flipImgX: false }
          )}
        {isMode('spear_vanguard_ult') &&
          renderProjectileWave(
            isUlt ? SPEAR_TRIPLE : SPEAR_DOUBLE,
            profile.spriteSrc,
            'spear-ult',
            { flipImgX: false }
          )}
        {isMode('oviparo_dual_spears') &&
          renderProjectileWave(
            isUlt ? OVIPARO_DUAL_LEGS_ULT : OVIPARO_DUAL_LEGS,
            profile.spriteSrc,
            'oviparo-legs',
            { flipImgX: false }
          )}

        {/* BALLESTEROS Y TIRADORES: FLECHAS / VIROTES SIMPLES SIN EFECTOS (+ onomatopeya) */}
        {(isMode('arrow_shot') || isMode('crossbow_bolt')) &&
          renderProjectileWave(
            isUlt ? BOLT_VOLLEY : BOLT_SINGLE,
            profile.spriteSrc,
            'bolt',
            { flipImgX: false }
          )}

        {/* TIRACHINAS / HONDA (Goblin Honda: una piedra con estela + ¡CRACK!) */}
        {isMode('sling_stone') &&
          renderProjectileWave(
            STONE_SINGLE,
            profile.spriteSrc,
            'stone',
            { arc: true }
          )}

        {/* GRANADA ALQUÍMICA (Hobgoblin Fase 2) */}
        {isMode('grenade_throw') &&
          renderProjectileWave(
            isUlt ? BOMB_ULT : BOMB_SINGLE,
            profile.spriteSrc,
            'bomb',
            { arc: true, spin: true }
          )}

        {/* TRABUCO (Hobgoblin Fase 3) */}
        {isMode('blunderbuss_shot') && (
          <>
            {triggeredSteps.includes(0) && (
              <div className="absolute right-[21%] bottom-[35%] w-[104px] h-[104px] pointer-events-none z-[22] flex items-center justify-center">
                <img
                  src="/assets/combat/kairon_vfx_muzzle.webp"
                  alt="Fogonazo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyMuzzlePop_0.32s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ transform: 'scaleX(-1)', filter: filterUrl }}
                />
              </div>
            )}
            {renderProjectileWave(
              isUlt ? BOLT_VOLLEY : BOLT_SINGLE,
              isUlt ? '/assets/combat/prometeo_vfx_fire_bolt.webp' : profile.spriteSrc,
              'trabuco',
              { flipImgX: true }
            )}
          </>
        )}

        {/* ESPINAS, HIELO, FUEGO FATUO, ÁCIDO Y ORBES */}
        {(isMode('spine_shot') ||
          isMode('ice_shard') ||
          isMode('ice_lance') ||
          isMode('shaman_wisp') ||
          isMode('acid_glob') ||
          isMode('void_orb')) &&
          renderProjectileWave(
            isUlt || isSpecial ? BOLT_VOLLEY.slice(0, isUlt ? 3 : 2) : BOLT_SINGLE,
            profile.spriteSrc,
            'proj',
            { flipImgX: profile.flipImgX }
          )}

        {/* MORDISCO ARAKNOIDE VORAZ / BERSERKER / ANCESTRAL */}
        {isMode('fang_bite') &&
          triggeredSteps.map((idx) => (
            <div
              key={`bite-${vfxKey}-${idx}`}
              className="absolute left-[4.8%] bottom-[18.5%] w-[184px] h-[184px] pointer-events-none z-20 flex items-center justify-center"
            >
              <div className="relative w-full h-full overflow-visible">
                <img
                  src={profile.spriteSrc}
                  alt="Mordisco"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyFangClamp_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemyFangClamp 0.44s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.36s ease-out forwards',
                    }}
                  />
                )}
              </div>
            </div>
          ))}

        {/* MORDISCO VAMPÍRICO CON MANDÍBULAS DEL DEVORADOR F2 */}
        {isMode('lifesteal_bite') &&
          triggeredSteps.map((idx) => (
            <div
              key={`devorador-mordisco-${vfxKey}-${idx}`}
              className="absolute left-[3.6%] bottom-[19%] w-[204px] h-[186px] pointer-events-none z-[23] flex items-center justify-center"
            >
              <img
                src={profile.spriteSrc}
                alt="Mordisco del Devorador"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyPokemonBiteClamp_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* EMPALAMIENTO CENITAL (Zancudo) */}
        {isMode('ceiling_impale') &&
          triggeredSteps.map((idx) => (
            <div
              key={`zanc-${vfxKey}-${idx}`}
              className="absolute pointer-events-none z-20 flex items-center justify-center"
              style={{
                left: `${4.5 + idx * 3.5}%`,
                bottom: `${21 + idx * 4}%`,
                width: '198px',
                height: '126px',
              }}
            >
              <div
                className="relative w-full h-full overflow-visible"
                style={{ transform: 'rotate(-54deg)' }}
              >
                <img
                  src={profile.spriteSrc}
                  alt="Empalamiento"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyCeilingPlunge_0.42s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemyCeilingPlunge 0.42s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.36s ease-out forwards',
                    }}
                  />
                )}
              </div>
            </div>
          ))}

        {/* RAYOS (Medusa y Titán Melenudo) */}
        {(isMode('lightning_bolt') || isMode('lightning_slam')) &&
          renderBoltWave(isUlt ? BOLTS_ULT : BOLTS_NORMAL, profile.spriteSrc, 'bolt')}

        {/* RAYO DEL GOBLIN CHAMÁN (estilo Magordito pero más delgado y sin almas) */}
        {isMode('shaman_lightning') &&
          triggeredSteps.map((idx) => (
            <div
              key={`shaman-rayo-${vfxKey}-${idx}`}
              style={{ left: 'calc(6.5% + 74.5px)', bottom: 'calc(5% + 2px)' }}
              className={`absolute -translate-x-1/2 flex items-end justify-center pointer-events-none z-20 ${
                isUlt ? 'w-[144px] h-[332px]' : 'w-[124px] h-[296px]'
              }`}
            >
              <div
                className={`absolute bottom-[6px] rounded-full border-2 animate-[enemyShamanRayoGroundRing_0.95s_ease-out_forwards] ${
                  effectiveAccent === '#38bdf8' || effectiveParticles === 'lightning'
                    ? isUlt
                      ? 'w-[152px] h-[38px] border-[#bae6fd] bg-[#0ea5e9]/20 shadow-[0_0_22px_#38bdf8]'
                      : 'w-[130px] h-[32px] border-[#7dd3fc] bg-[#0ea5e9]/16 shadow-[0_0_18px_#38bdf8]'
                    : isUlt
                    ? 'w-[152px] h-[38px] border-[#a7f3d0] bg-[#10b981]/18 shadow-[0_0_22px_#34d399]'
                    : 'w-[130px] h-[32px] border-[#6ee7b7] bg-[#10b981]/14 shadow-[0_0_18px_#34d399]'
                }`}
              />
              <img
                src={profile.spriteSrc}
                alt={effectiveAccent === '#38bdf8' ? 'Rayo Azul Helado del Caballero' : 'Rayo del Chamán'}
                referrerPolicy="no-referrer"
                className="relative z-10 w-full h-full object-contain animate-[enemyShamanRayoStrike_0.96s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* ALIENTO DE NIEBLA PETRIFICANTE DEL GORGON (Nace en su boca y envuelve al héroe sin cortarse) */}
        {isMode('mist_breath') &&
          triggeredSteps.map((idx) => {
            const mouthPxX = launchMouth.x * arenaBox.w;
            const mouthPxY = launchMouth.y * arenaBox.h;
            const heroLeftMargin = 14;
            const mistW = Math.max(176, Math.min(285, Math.round(mouthPxX - heroLeftMargin)));
            const mistH = Math.round(mistW * 0.592);
            return (
              <div
                key={`mist-breath-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-[22] overflow-visible"
                style={{
                  left: `${Math.round(mouthPxX - mistW + 10)}px`,
                  top: `${Math.round(mouthPxY - mistH * 0.5)}px`,
                  width: `${mistW}px`,
                  height: `${mistH}px`,
                }}
              >
                <div
                  className="relative w-full h-full overflow-visible"
                  style={{ transformOrigin: 'right center' }}
                >
                  <img
                    src={profile.spriteSrc}
                    alt="Niebla Petrificante"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain animate-[enemyMistBreathFromMouth_0.66s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{ transformOrigin: 'right center', filter: filterUrl }}
                  />
                  {profile.energyGlint && (
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{
                        ...GLINT_MASK_STYLE,
                        transformOrigin: 'right center',
                        animation:
                          'enemyMistBreathFromMouth 0.66s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.48s ease-out forwards',
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}

        {/* PRISIÓN DE TORBELLINO DEL ELEMENTAL DE AIRE (envuelve e inmoviliza al héroe) */}
        {isMode('air_prison') &&
          triggeredSteps.map((idx) => (
            <div
              key={`air-prison-${vfxKey}-${idx}`}
              className="absolute left-[4%] bottom-[13%] w-[184px] h-[232px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <div className="relative w-full h-full overflow-visible">
                <img
                  src={profile.spriteSrc}
                  alt="Prisión de Vórtice"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyAirPrisonWrap_0.72s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemyAirPrisonWrap 0.72s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.44s ease-out forwards',
                    }}
                  />
                )}
              </div>
            </div>
          ))}

        {/* TOQUE DE PUTREFACCIÓN DEL BULEZAU (humo verdoso-amarillento con moscas saliendo de su mano extendida) */}
        {isMode('bulezau_touch') &&
          triggeredSteps.map((idx) => {
            const handPxX = launchTip.x * arenaBox.w;
            const handPxY = launchTip.y * arenaBox.h;
            const heroLeftMargin = 12;
            const smokeW = Math.max(180, Math.min(280, Math.round(handPxX - heroLeftMargin + 26)));
            const smokeH = Math.round(smokeW * 0.5);
            return (
              <div
                key={`bulezau-touch-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-[23] overflow-visible"
                style={{
                  left: `${Math.round(handPxX - smokeW + 24)}px`,
                  top: `${Math.round(handPxY - smokeH * 0.44)}px`,
                  width: `${smokeW}px`,
                  height: `${smokeH}px`,
                }}
              >
                <div
                  className="relative w-full h-full overflow-visible"
                  style={{ transformOrigin: 'right center' }}
                >
                  <img
                    src={profile.spriteSrc}
                    alt="Toque de Putrefacción"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain animate-[enemyBulezauSmokeFromHand_0.68s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{ transformOrigin: 'right center', filter: filterUrl }}
                  />
                  {profile.energyGlint && (
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{
                        ...GLINT_MASK_STYLE,
                        transformOrigin: 'right center',
                        animation:
                          'enemyBulezauSmokeFromHand 0.68s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.48s ease-out forwards',
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}

        {/* BOLAS DE FUEGO PÚTRIDO DEL BULEZAU (magia verde enfermiza y amarillenta con moscas) */}
        {isMode('bulezau_fireball') &&
          renderProjectileWave(
            isUlt
              ? PUTRID_FIREBALL_TRIPLE
              : isSpecial
              ? PUTRID_FIREBALL_DOUBLE
              : PUTRID_FIREBALL_SINGLE,
            profile.spriteSrc,
            'bulezau-fireball',
            { flipImgX: false }
          )}

        {/* CRYOVAIN / IGNIVRAX: ZARPAZO (sale desde la garra real hacia el héroe cuando swingFromWeapon=true) */}
        {isMode('dragon_claw_slam') &&
          triggeredSteps.map((idx) => {
            const clawLeft = isSmallHeroScale ? 0.5 : 1.5;
            const clawBottom = isSmallHeroScale ? 1.5 : 11;
            const clawSize = isSmallHeroScale ? 184 : 252;
            const swing = profile.swingFromWeapon
              ? getSwingStartOffset(clawLeft, clawBottom, clawSize)
              : null;
            return (
              <div
                key={`dragon-claw-${vfxKey}-${idx}`}
                className={`absolute pointer-events-none z-[24] flex items-center justify-center overflow-visible ${
                  isSmallHeroScale
                    ? 'left-[0.5%] bottom-[1.5%] w-[184px] h-[184px]'
                    : 'left-[1.5%] bottom-[11%] w-[252px] h-[252px]'
                }`}
              >
                <div className="relative w-full h-full overflow-visible">
                  <img
                    src={profile.spriteSrc}
                    alt="Zarpazo"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-contain ${
                      swing
                        ? 'animate-[enemyClawOriginSweep_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                        : 'animate-[enemyCryovainClawSlash_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]'
                    }`}
                    style={
                      swing
                        ? ({
                            filter: filterUrl,
                            '--swing-x': `${swing.x}px`,
                            '--swing-y': `${swing.y}px`,
                          } as React.CSSProperties)
                        : { filter: filterUrl }
                    }
                  />
                  {profile.energyGlint && (
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={
                        swing
                          ? ({
                              ...GLINT_MASK_STYLE,
                              '--swing-x': `${swing.x}px`,
                              '--swing-y': `${swing.y}px`,
                              animation:
                                'enemyClawOriginSweep 0.48s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.4s ease-out forwards',
                            } as React.CSSProperties)
                          : {
                              ...GLINT_MASK_STYLE,
                              animation:
                                'enemyCryovainClawSlash 0.48s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.4s ease-out forwards',
                            }
                      }
                    />
                  )}
                </div>
              </div>
            );
          })}

        {/* IGNIVRAX: BOLAS DE FUEGO DESDE AMBAS MANOS ALZADAS */}
        {isMode('dragon_fireballs') && (
          <>
            {[launchTip, launchTip2 ?? launchTip].map((hand, hIdx) => (
              <div
                key={`ignivrax-palm-flare-${vfxKey}-${hIdx}`}
                className="absolute pointer-events-none z-[22] w-[86px] h-[86px] rounded-full animate-[enemyFireballChargeOrb_0.52s_ease-out_forwards]"
                style={{
                  left: `${(hand.x * 100).toFixed(2)}%`,
                  top: `${(hand.y * 100).toFixed(2)}%`,
                  background:
                    'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(251,146,60,0.85) 36%, rgba(239,68,68,0.42) 66%, transparent 82%)',
                  boxShadow: '0 0 28px rgba(249,115,22,0.9)',
                  mixBlendMode: 'screen',
                }}
              />
            ))}
            {triggeredSteps.map((idx) => {
              const { w, h } = arenaBox;
              const handOrigin = idx === 1 && launchTip2 ? launchTip2 : launchTip;
              const startX = handOrigin.x * w;
              const startY = handOrigin.y * h;
              const endX = w * (isSmallHeroScale ? 0.135 : 0.18) + (idx - 1) * 8;
              const endY = h * (isSmallHeroScale ? 0.855 : 0.62) + (idx - 1) * 5;
              const dx = endX - startX;
              const dy = endY - startY;
              const flightAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 180;
              const widthPx = idx === 1 ? 196 : 176;
              const heightPx = Math.round(widthPx * 0.56);
              return (
                <div
                  key={`ignivrax-fireball-${vfxKey}-${idx}`}
                  className="absolute pointer-events-none z-[24] overflow-visible"
                  style={
                    {
                      left: `${(handOrigin.x * 100).toFixed(2)}%`,
                      top: `${(handOrigin.y * 100).toFixed(2)}%`,
                      width: `${widthPx}px`,
                      height: `${heightPx}px`,
                      '--dx': `${dx.toFixed(1)}px`,
                      '--dy': `${dy.toFixed(1)}px`,
                      animation: 'enemyProjectileFlyToTarget 290ms cubic-bezier(0.16,0.9,0.28,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="relative w-full h-full"
                    style={{
                      transform: `translate(-22%, -50%) rotate(${flightAngle.toFixed(2)}deg)`,
                      transformOrigin: '22% 50%',
                    }}
                  >
                    <img
                      src={profile.spriteSrc}
                      alt="Bola de Fuego"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                      style={{ filter: filterUrl }}
                    />
                    {profile.energyGlint && (
                      <img
                        src={profile.spriteSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                        style={{
                          ...GLINT_MASK_STYLE,
                          animation: 'enemyEnergySweep 0.34s ease-out forwards',
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
            {triggeredImpact && (
              <div
                className={`absolute pointer-events-none z-[25] flex items-center justify-center ${
                  isSmallHeroScale ? 'left-[1%] bottom-[2%] w-[132px] h-[132px]' : 'left-[5%] bottom-[16%] w-[176px] h-[176px]'
                }`}
              >
                <img
                  src={activeImpactSrc}
                  alt="Explosión Ígnea"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemySlamBurstPop_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
              </div>
            )}
          </>
        )}

        {/* IGNIVRAX: CRÁTER SÍSMICO (erupción en los puños del dragón + onda volcánica bajo el héroe) */}
        {isMode('dragon_crater_slam') && (
          <>
            {triggeredSteps.includes(0) && (
              <div
                className="absolute w-[276px] h-[240px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
                style={{
                  left: `calc(${(launchTip.x * 100).toFixed(2)}% - 138px)`,
                  top: `calc(${(launchTip.y * 100).toFixed(2)}% - 156px)`,
                }}
              >
                <img
                  src={profile.spriteSrc}
                  alt="Cráter Sísmico"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemySlamBurstPop_0.6s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
              </div>
            )}
            {triggeredSteps.includes(1) && (
              <div
                className={`absolute pointer-events-none z-[25] flex items-center justify-center overflow-visible ${
                  isSmallHeroScale
                    ? 'left-[-1%] bottom-[0.5%] w-[184px] h-[156px]'
                    : 'left-[2%] bottom-[6%] w-[238px] h-[200px]'
                }`}
              >
                <img
                  src={profile.spriteSrc}
                  alt="Onda Volcánica"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemySlamBurstPop_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
              </div>
            )}
          </>
        )}

        {/* CRYOVAIN ATAQUE 1B: PISOTÓN SÍSMICO CON LAS DOS PATAS DELANTERAS */}
        {isMode('dragon_double_stomp') &&
          triggeredSteps.map((idx) => (
            <div
              key={`cryovain-stomp-${vfxKey}-${idx}`}
              style={{
                left: idx === 0 ? '2%' : '7%',
                bottom: idx === 0 ? '4%' : '6%',
                transform: idx === 1 ? 'scaleX(-1)' : undefined,
              }}
              className="absolute w-[238px] h-[210px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <div className="relative w-full h-full overflow-visible">
                <img
                  src={idx === 0 ? profile.spriteSrc : profile.impactSrc || profile.spriteSrc}
                  alt="Pisotón Sísmico Glacial"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyCryovainClawSlash_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
              </div>
            </div>
          ))}

        {/* CRYOVAIN ATAQUE 2: MORDISCO DESGARRADOR (fauces glaciales y sangrientas cerrándose sobre el héroe) */}
        {isMode('dragon_bite_frost') &&
          triggeredSteps.map((idx) => (
            <div
              key={`cryovain-bite-${vfxKey}-${idx}`}
              className="absolute left-[1%] bottom-[12%] w-[260px] h-[248px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <div className="relative w-full h-full overflow-visible">
                <img
                  src={profile.spriteSrc}
                  alt="Mordisco Desgarrador"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyCryovainBiteSnap_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemyCryovainBiteSnap 0.54s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.44s ease-out forwards',
                    }}
                  />
                )}
              </div>
            </div>
          ))}

        {/* IGNIVRAX: MORDISCO INCANDESCENTE (fauces de fuego mirando a la izquierda cerrándose sobre el héroe) */}
        {isMode('dragon_bite_fire') &&
          triggeredSteps.map((idx) => (
            <div
              key={`ignivrax-bite-${vfxKey}-${idx}`}
              className={`absolute pointer-events-none z-[24] flex items-center justify-center overflow-visible ${
                isSmallHeroScale
                  ? 'left-[0%] bottom-[0.5%] w-[184px] h-[184px]'
                  : 'left-[1%] bottom-[12%] w-[256px] h-[244px]'
              }`}
            >
              <div className="relative w-full h-full overflow-visible">
                <img
                  src={profile.spriteSrc}
                  alt="Mordisco Incandescente"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemyDragonBiteChomp_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
                {profile.energyGlint && (
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      animation:
                        'enemyDragonBiteChomp 0.54s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.44s ease-out forwards',
                    }}
                  />
                )}
              </div>
            </div>
          ))}

        {/* CRYOVAIN / IGNIVRAX / COLOSO SOLAR / CABALLERO VISOR: ALIENTO CONCENTRADO / RAYO SOLAR */}
        {(isMode('dragon_ice_breath') || isMode('dragon_fire_breath')) &&
          triggeredSteps.map((idx) => {
            const isFireBreath = isMode('dragon_fire_breath');
            const isColosoRay = activeAttack?.enemyConfigId === 'elefante_savana';
            const isVisorRay = activeAttack?.enemyConfigId === 'caballero_savana_boss';
            const mouthPxX = launchMouth.x * arenaBox.w;
            const mouthPxY = launchMouth.y * arenaBox.h;
            const heroTargetX = Math.max(24, Math.round(arenaBox.w * (isSmallHeroScale ? 0.135 : 0.125)));
            const heroTargetY = Math.round(arenaBox.h * (isSmallHeroScale ? 0.87 : 0.67));
            const dx = heroTargetX - mouthPxX;
            const dy = heroTargetY - mouthPxY;
            const dist = Math.max(195, Math.round(Math.hypot(dx, dy) + 34));
            const angleDeg = (Math.atan2(-dy, -dx) * 180) / Math.PI;
            const beamH = isVisorRay
              ? Math.min(126, Math.round(dist * 0.36))
              : isColosoRay
              ? Math.min(174, Math.round(dist * 0.48))
              : Math.min(208, Math.round(dist * 0.56));
            const tipInset = Math.round(
              dist * (isColosoRay || isVisorRay ? 0.01 : isFireBreath ? 0.035 : 0.05)
            );
            return (
              <React.Fragment key={`dragon-breath-${vfxKey}-${idx}`}>
                {(isColosoRay || isVisorRay) && (
                  <div
                    className="absolute pointer-events-none z-[25] rounded-full animate-[enemyMuzzlePop_0.55s_ease-out_forwards]"
                    style={{
                      left: `${Math.round(mouthPxX - 18)}px`,
                      top: `${Math.round(mouthPxY - 18)}px`,
                      width: '36px',
                      height: '36px',
                      background:
                        'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(251,146,60,0.88) 42%, rgba(239,68,68,0.4) 72%, transparent 86%)',
                      boxShadow: '0 0 22px rgba(249,115,22,0.95)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
                <div
                  className="absolute pointer-events-none z-[24] overflow-visible"
                  style={{
                    left: `${Math.round(mouthPxX - dist + tipInset)}px`,
                    top: `${Math.round(mouthPxY - beamH * 0.5)}px`,
                    width: `${dist}px`,
                    height: `${beamH}px`,
                    transformOrigin: 'right center',
                    transform: `rotate(${angleDeg.toFixed(2)}deg)`,
                  }}
                >
                <div
                  className="relative w-full h-full overflow-visible animate-[enemyCryovainIceBeam_0.78s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{
                    transformOrigin: 'right center',
                    WebkitMaskImage:
                      'linear-gradient(to left, black 0%, black 66%, rgba(0,0,0,0.68) 82%, rgba(0,0,0,0.2) 94%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to left, black 0%, black 66%, rgba(0,0,0,0.68) 82%, rgba(0,0,0,0.2) 94%, transparent 100%)',
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-visible"
                    style={{
                      WebkitMaskImage:
                        'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.82) 10%, black 20%, black 80%, rgba(0,0,0,0.82) 90%, transparent 100%)',
                      maskImage:
                        'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.82) 10%, black 20%, black 80%, rgba(0,0,0,0.82) 90%, transparent 100%)',
                    }}
                  >
                    <img
                      src={profile.spriteSrc}
                      alt={isFireBreath ? 'Aliento de Fuego Infernal' : 'Aliento de Hielo Concentrado'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-fill"
                      style={{
                        transform: isFireBreath ? undefined : 'scaleX(-1)',
                        filter: filterUrl,
                      }}
                    />
                    {profile.energyGlint && (
                      <img
                        src={profile.spriteSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                        style={{
                          ...GLINT_MASK_STYLE,
                          transform: isFireBreath ? undefined : 'scaleX(-1)',
                          animation: 'enemyEnergySweep 0.56s ease-out forwards',
                        }}
                      />
                    )}
                  </div>
                </div>
                </div>
              </React.Fragment>
            );
          })}

        {/* ESTALLIDO SOBRE EL HÉROE AL IMPACTAR EL ALIENTO (glacial o ígneo según jefe) */}
        {(isMode('dragon_ice_breath') || isMode('dragon_fire_breath')) && triggeredImpact && (
          <div
            className={`absolute pointer-events-none z-[25] flex items-center justify-center overflow-visible ${
              isSmallHeroScale
                ? 'left-[0.5%] bottom-[2%] w-[144px] h-[144px]'
                : 'left-[1%] bottom-[13%] w-[196px] h-[196px]'
            }`}
          >
            <div
              className="absolute inset-2 rounded-full animate-[enemySlamBurstPop_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards]"
              style={{
                background:
                  isMode('dragon_fire_breath') || profile.shader === 'arana_fire'
                    ? 'radial-gradient(circle, rgba(254,243,199,0.94) 0%, rgba(249,115,22,0.72) 42%, transparent 74%)'
                    : 'radial-gradient(circle, rgba(240,249,255,0.92) 0%, rgba(56,189,248,0.62) 40%, transparent 74%)',
                mixBlendMode: 'screen',
              }}
            />
            <div
              className={`absolute inset-5 rounded-full border-4 animate-[enemySlamBurstPop_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards] ${
                isMode('dragon_fire_breath') || profile.shader === 'arana_fire'
                  ? 'border-amber-200/90 shadow-[0_0_26px_rgba(249,115,22,0.9)]'
                  : 'border-cyan-200/90 shadow-[0_0_26px_rgba(56,189,248,0.88)]'
              }`}
            />
          </div>
        )}

        {/* CRYOVAIN FASE 1/4 PV: ALIENTO DE NIEBLA GÉLIDA QUE CUBRE TODO EL CAMPO */}
        {isMode('dragon_frost_mist_breath') &&
          triggeredSteps.map((idx) => {
            const mouthPxX = launchMouth.x * arenaBox.w;
            const mouthPxY = launchMouth.y * arenaBox.h;
            const mistW = Math.max(255, Math.round(mouthPxX + 26));
            const mistH = Math.round(mistW * 0.64);
            return (
              <React.Fragment key={`cryovain-frost-mist-breath-${vfxKey}-${idx}`}>
                <div
                  className="absolute pointer-events-none z-[24] overflow-visible"
                  style={{
                    left: `${Math.round(mouthPxX - mistW + 14)}px`,
                    top: `${Math.round(mouthPxY - mistH * 0.46)}px`,
                    width: `${mistW}px`,
                    height: `${mistH}px`,
                  }}
                >
                  <div className="relative w-full h-full overflow-visible" style={{ transformOrigin: 'right center' }}>
                    <img
                      src={profile.spriteSrc}
                      alt="Aliento de Niebla Gélida"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain animate-[enemyCryovainMistSweep_1.08s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                      style={{ transformOrigin: 'right center', filter: filterUrl }}
                    />
                    {profile.energyGlint && (
                      <img
                        src={profile.spriteSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                        style={{
                          ...GLINT_MASK_STYLE,
                          transformOrigin: 'right center',
                          animation:
                            'enemyCryovainMistSweep 1.08s cubic-bezier(0.16,1,0.3,1) forwards, enemyEnergySweep 0.62s ease-out forwards',
                        }}
                      />
                    )}
                  </div>
                </div>
                <div
                  className="absolute inset-0 pointer-events-none z-[23] animate-[enemyCryovainFieldSurge_1.2s_ease-out_forwards]"
                  style={{
                    background:
                      profile.shader === 'arana_fire'
                        ? 'radial-gradient(ellipse at 50% 62%, rgba(254,215,170,0.52) 0%, rgba(251,146,60,0.34) 48%, rgba(234,88,12,0.18) 82%, transparent 100%)'
                        : 'radial-gradient(ellipse at 50% 62%, rgba(224,242,254,0.52) 0%, rgba(125,211,252,0.34) 48%, rgba(14,165,233,0.16) 82%, transparent 100%)',
                  }}
                />
              </React.Fragment>
            );
          })}

        {/* TEN PIEDAD: BARRIDO COLOSAL A RAS DE SUELO */}
        {isMode('ten_piedad_barrido') &&
          triggeredSteps.map((idx) => (
            <div
              key={`ten-piedad-barrido-${vfxKey}-${idx}`}
              className="absolute left-[1%] bottom-[4%] w-[245px] h-[126px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <div
                className="absolute inset-x-0 bottom-2 h-8 rounded-full animate-[enemyShieldBashLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(220,38,38,0.82) 0%, rgba(163,230,53,0.65) 45%, transparent 100%)',
                  filter: 'blur(4px)',
                }}
              />
              <img
                src="/assets/combat/enemy_vfx_devorador_slash.webp"
                alt="Barrido de Ten Piedad"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* TEN PIEDAD: BROTE DE ZARZAS ALREDEDOR */}
        {isMode('ten_piedad_zarzas') &&
          triggeredSteps.map((idx) => {
            const spots = [
              { left: '34%', bottom: '4%', size: 138 },
              { left: '22%', bottom: '3.5%', size: 150 },
              { left: '10%', bottom: '3%', size: 162 },
            ];
            const spot = spots[idx % spots.length];
            return (
              <div
                key={`ten-piedad-zarza-ring-${vfxKey}-${idx}`}
                style={{ left: spot.left, bottom: spot.bottom, width: spot.size, height: Math.round(spot.size * 0.86) }}
                className="absolute pointer-events-none z-[24] flex items-end justify-center overflow-visible"
              >
                <img
                  src="/assets/combat/ten_piedad_vfx_zarza_suelo.webp"
                  alt="Zarza"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain animate-[enemySlamBurstPop_0.62s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{ filter: filterUrl }}
                />
              </div>
            );
          })}

        {/* TEN PIEDAD: PISOTÓN DE ZARZAS DIRECTO BAJO EL HÉROE */}
        {isMode('ten_piedad_pisoton') &&
          triggeredSteps.map((idx) => (
            <div
              key={`ten-piedad-pisoton-${vfxKey}-${idx}`}
              style={{
                left: idx === 0 ? '2.5%' : '9%',
                bottom: idx === 0 ? '3%' : '5%',
                transform: idx === 1 ? 'scaleX(-1)' : undefined,
              }}
              className="absolute w-[166px] h-[146px] pointer-events-none z-[24] flex items-end justify-center overflow-visible"
            >
              <img
                src="/assets/combat/ten_piedad_vfx_zarza_suelo.webp"
                alt="Pisotón de Zarzas"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.58s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: filterUrl }}
              />
            </div>
          ))}

        {/* TEN PIEDAD: RÁFAGA DE ESPINAS DESDE LA BOCA AL HÉROE */}
        {isMode('ten_piedad_escupir') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const startX = launchMouth.x * w;
            const startY = launchMouth.y * h;
            const endX = (isMediumHeroScale ? 0.045 : 0.065) * w + 74.5;
            const targetBottomPct = isMediumHeroScale ? (idx === 0 ? 22 : 16) : idx === 0 ? 34 : 28;
            const endY = h - (targetBottomPct / 100) * h;
            const dx = endX - startX;
            const dy = endY - startY;
            const flightAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 180;
            return (
              <React.Fragment key={`ten-piedad-escupir-volley-${vfxKey}-${idx}`}>
                <div
                  style={{
                    left: `${Math.round(startX - 42)}px`,
                    top: `${Math.round(startY - 28)}px`,
                  }}
                  className="absolute w-[84px] h-[56px] pointer-events-none z-[23] flex items-center justify-center overflow-visible"
                >
                  <img
                    src="/assets/combat/ten_piedad_vfx_escupir.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain animate-[enemyMuzzlePop_0.34s_ease-out_forwards]"
                    style={{ filter: filterUrl }}
                  />
                </div>
                <div
                  className="absolute pointer-events-none z-[24] overflow-visible"
                  style={
                    {
                      left: `${(launchMouth.x * 100).toFixed(2)}%`,
                      bottom: `${((1 - launchMouth.y) * 100).toFixed(2)}%`,
                      width: '138px',
                      height: '64px',
                      transformOrigin: 'left center',
                      '--dx': `${dx.toFixed(1)}px`,
                      '--dy': `${dy.toFixed(1)}px`,
                      animation: 'enemyProjectileFlyToTarget 310ms cubic-bezier(0.16,0.9,0.28,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  <img
                    src="/assets/combat/ten_piedad_vfx_escupir.webp"
                    alt="Escupir Zarzas"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                    style={{
                      transform: `rotate(${flightAngle.toFixed(2)}deg)`,
                      transformOrigin: 'left center',
                      filter: filterUrl,
                    }}
                  />
                </div>
              </React.Fragment>
            );
          })}

        {/* TORRE DE LATRIA — GROFF: ENGULLIR DEL PANTANO (OLA DE CIENO DESDE EL SUELO) */}
        {isMode('latria_groff_engullir') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-groff-engullir-${vfxKey}-${idx}`}
              style={{
                left: `${Math.max(0, heroTarget.feetXPct - 16 + idx * 4).toFixed(1)}%`,
                bottom: `${Math.max(1, heroTarget.bottomPct - 1.5).toFixed(1)}%`,
                transform: idx === 1 ? 'scaleX(-1)' : undefined,
              }}
              className="absolute w-[186px] h-[168px] pointer-events-none z-[24] flex items-end justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Engullir del Pantano"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.58s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 14px rgba(132,204,22,0.75))' }}
              />
            </div>
          ))}

        {/* TORRE DE LATRIA — QUASIT (ATERRAR) Y HOWLER (AULLIDO): ONDAS SÓNICAS HACIA EL HÉROE */}
        {isMode('latria_sonic_wave') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const startX = launchMouth.x * w;
            const startY = launchMouth.y * h;
            const endX = heroTarget.x * w;
            const endY = (heroTarget.y + (idx === 1 ? 0.02 : -0.02)) * h;
            const dx = endX - startX;
            const dy = endY - startY;
            const flightAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 180;
            return (
              <div
                key={`latria-sonic-${vfxKey}-${idx}`}
                className="absolute pointer-events-none z-[24] overflow-visible"
                style={
                  {
                    left: `${(launchMouth.x * 100).toFixed(2)}%`,
                    bottom: `${((1 - launchMouth.y) * 100).toFixed(2)}%`,
                    width: idx === 0 ? '148px' : '172px',
                    height: idx === 0 ? '148px' : '172px',
                    transformOrigin: 'center center',
                    '--dx': `${dx.toFixed(1)}px`,
                    '--dy': `${dy.toFixed(1)}px`,
                    animation: 'enemyProjectileFlyToTarget 320ms cubic-bezier(0.16,0.9,0.28,1) forwards',
                  } as React.CSSProperties
                }
              >
                <img
                  src={profile.spriteSrc}
                  alt="Onda Sónica de Latria"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                  style={{
                    transform: `translate(-50%, 50%) rotate(${flightAngle.toFixed(1)}deg)`,
                    filter: `drop-shadow(0 0 14px ${profile.accentColor})`,
                  }}
                />
              </div>
            );
          })}

        {/* TORRE DE LATRIA — QUASIT: EMBOSCADA INVISIBLE (CORTE EN X VENENOSO SOBRE EL HÉROE) */}
        {isMode('latria_quasit_emboscada') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-quasit-emboscada-${vfxKey}-${idx}`}
              style={{
                left: `${(heroTarget.x * 100).toFixed(1)}%`,
                top: `${(heroTarget.y * 100).toFixed(1)}%`,
                transform: `translate(-50%, -50%) rotate(${idx === 0 ? -8 : 12}deg) scale(${idx === 0 ? 1 : 1.14})`,
              }}
              className="absolute w-[184px] h-[184px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={idx === 0 ? profile.spriteSrc : profile.impactSrc || profile.spriteSrc}
                alt="Emboscada Invisible"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 16px rgba(74,222,128,0.85))' }}
              />
            </div>
          ))}

        {/* TORRE DE LATRIA — CABALLERO DE LA TORRE: ESPADA LARGA COLOSAL */}
        {isMode('latria_caballero_espada') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-caballero-espada-${vfxKey}-${idx}`}
              style={{
                left: `${Math.max(1, heroTarget.feetXPct - 14).toFixed(1)}%`,
                bottom: `${Math.max(1, heroTarget.bottomPct - 2).toFixed(1)}%`,
              }}
              className="absolute w-[235px] h-[235px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Espada Larga Colosal"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 18px rgba(96,165,250,0.9))' }}
              />
            </div>
          ))}

        {/* TORRE DE LATRIA — CABALLERO DE LA TORRE: GOLPE DE ESCUDO COLOSAL */}
        {isMode('latria_caballero_escudo') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-caballero-escudo-${vfxKey}-${idx}`}
              style={{
                left: `${Math.max(0, heroTarget.feetXPct - 16).toFixed(1)}%`,
                bottom: `${Math.max(1, heroTarget.bottomPct - 2).toFixed(1)}%`,
              }}
              className="absolute w-[245px] h-[245px] pointer-events-none z-[24] flex items-end justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Golpe de Escudo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 18px rgba(148,163,184,0.9))' }}
              />
            </div>
          ))}

        {/* TORRE DE LATRIA — CABALLERO DE LA TORRE: MULTIATAQUE (TAJO EN X DE ACERO) */}
        {isMode('latria_caballero_multiataque') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-caballero-multiataque-${vfxKey}-${idx}`}
              style={{
                left: `${(heroTarget.x * 100).toFixed(1)}%`,
                top: `${(heroTarget.y * 100).toFixed(1)}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute w-[220px] h-[220px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Multiataque de Acero"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.42s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 18px rgba(56,189,248,0.92))' }}
              />
            </div>
          ))}

        {/* TORRE DE LATRIA — CABALLERO DE LA TORRE: SALTO APLASTANTE (CRÁTER SÍSMICO) */}
        {isMode('latria_caballero_salto') &&
          triggeredSteps.map((idx) => (
            <div
              key={`latria-caballero-salto-${vfxKey}-${idx}`}
              style={{
                left: `${Math.max(0, heroTarget.feetXPct - 18 + idx * 3).toFixed(1)}%`,
                bottom: `${Math.max(0.5, heroTarget.bottomPct - 3).toFixed(1)}%`,
              }}
              className="absolute w-[256px] h-[240px] pointer-events-none z-[24] flex items-end justify-center overflow-visible"
            >
              <img
                src={idx === 0 ? profile.spriteSrc : profile.impactSrc || profile.spriteSrc}
                alt="Salto Aplastante"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.58s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 22px rgba(245,158,11,0.92))' }}
              />
            </div>
          ))}

        {/* MEHETIA — GARL VINLAND: MARTILLAZO DE BRAMD + ESCOMBROS DEL TECHO */}
        {(isMode('mehetia_garl_martillo') || isMode('mehetia_garl_terremoto')) &&
          triggeredSteps.map((idx) => (
            <div
              key={`mehetia-garl-martillo-${vfxKey}-${idx}`}
              style={{
                left:
                  idx === 0
                    ? `${Math.max(0, heroTarget.feetXPct - 16).toFixed(1)}%`
                    : `${Math.max(2, heroTarget.feetXPct - 12 + idx * 5).toFixed(1)}%`,
                bottom: idx === 0 ? `${Math.max(0.5, heroTarget.bottomPct - 3).toFixed(1)}%` : `${Math.max(8, heroTarget.bottomPct + 4).toFixed(1)}%`,
              }}
              className={`absolute pointer-events-none z-[24] flex items-end justify-center overflow-visible ${
                idx === 0 ? 'w-[260px] h-[250px]' : 'w-[245px] h-[245px]'
              }`}
            >
              <img
                src={idx === 0 ? profile.spriteSrc : profile.impactSrc || profile.spriteSrc}
                alt={idx === 0 ? 'Martillazo de Bramd' : 'Derrumbe de Escombros'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.58s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{
                  filter:
                    idx === 0
                      ? 'drop-shadow(0 0 22px rgba(220,38,38,0.92))'
                      : 'drop-shadow(0 0 18px rgba(153,27,27,0.9))',
                }}
              />
            </div>
          ))}

        {/* MEHETIA — GARL VINLAND: BASTIÓN DE PLATA OSCURA */}
        {isMode('mehetia_garl_escudo') &&
          triggeredSteps.map((idx) => (
            <div
              key={`mehetia-garl-escudo-${vfxKey}-${idx}`}
              style={{
                left: `${Math.max(1, heroTarget.feetXPct - 14).toFixed(1)}%`,
                bottom: `${Math.max(1, heroTarget.bottomPct - 2).toFixed(1)}%`,
              }}
              className="absolute w-[240px] h-[240px] pointer-events-none z-[24] flex items-end justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Escudo de Plata Oscura"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemyShieldBashLeft_0.48s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 20px rgba(148,163,184,0.9))' }}
              />
            </div>
          ))}

        {/* MEHETIA — DAMA ASTRAEA: PLEGARIA DE LA CIÉNAGA / IRA DIVINA */}
        {isMode('mehetia_astraea_plegaria') &&
          triggeredSteps.map((idx) => (
            <div
              key={`mehetia-astraea-plegaria-${vfxKey}-${idx}`}
              style={{
                left: `${(heroTarget.x * 100).toFixed(1)}%`,
                top: `${(heroTarget.y * 100).toFixed(1)}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute w-[250px] h-[250px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Ira Divina de Astraea"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 24px rgba(245,158,11,0.92))' }}
              />
            </div>
          ))}

        {/* MEHETIA — CORE SPAWN CRAWLER: GARRAS DEL NÚCLEO */}
        {isMode('mehetia_crawler_garras') &&
          triggeredSteps.map((idx) => (
            <div
              key={`mehetia-crawler-garras-${vfxKey}-${idx}`}
              style={{
                left: `${(heroTarget.x * 100 + (idx === 1 ? 3 : -2)).toFixed(1)}%`,
                top: `${(heroTarget.y * 100 + (idx === 1 ? -3 : 2)).toFixed(1)}%`,
                transform: `translate(-50%, -50%) ${idx === 1 ? 'scaleX(-1) rotate(12deg)' : ''}`,
              }}
              className="absolute w-[225px] h-[225px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={profile.spriteSrc}
                alt="Garras del Núcleo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 18px rgba(232,121,249,0.92))' }}
              />
            </div>
          ))}

        {/* MEHETIA — CORE SPAWN EMISSARY: ORBE PSÍQUICO DEL VACÍO */}
        {isMode('mehetia_emissary_orbe') &&
          triggeredSteps.map((idx) => (
            <div
              key={`mehetia-emissary-orbe-${vfxKey}-${idx}`}
              style={{
                left: `${(heroTarget.x * 100).toFixed(1)}%`,
                top: `${(heroTarget.y * 100).toFixed(1)}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute w-[250px] h-[250px] pointer-events-none z-[24] flex items-center justify-center overflow-visible"
            >
              <img
                src={idx === 0 ? profile.spriteSrc : profile.impactSrc || profile.spriteSrc}
                alt="Orbe Psíquico del Emisario"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[enemySlamBurstPop_0.52s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{ filter: 'drop-shadow(0 0 22px rgba(192,38,211,0.95))' }}
              />
            </div>
          ))}

        {/* MIDAS FASE 1 NORMAL: LANZAS DE ORO CORRUPTO DESDE AMBAS MANOS */}
        {isMode('midas_p1_spears') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const origin = idx === 1 && launchTip2 ? launchTip2 : launchTip;
            const startX = origin.x * w;
            const startY = origin.y * h;
            const endX = heroTarget.x * w;
            const endY = (heroTarget.y + (idx === 0 ? -0.02 : 0.03)) * h;
            const dx = endX - startX;
            const dy = endY - startY;
            const flightAngle = (Math.atan2(dy, dx) * 180) / Math.PI - 180;
            return (
              <React.Fragment key={`midas-p1-spears-${vfxKey}-${idx}`}>
                <div
                  className="absolute pointer-events-none z-[23] rounded-full animate-[enemyMuzzlePop_0.36s_ease-out_forwards]"
                  style={{
                    left: `${Math.round(startX - 28)}px`,
                    top: `${Math.round(startY - 28)}px`,
                    width: '56px',
                    height: '56px',
                    background:
                      'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(250,204,21,0.82) 34%, rgba(168,85,247,0.72) 58%, transparent 82%)',
                    boxShadow: '0 0 28px rgba(250,204,21,0.9), 0 0 42px rgba(168,85,247,0.75)',
                    mixBlendMode: 'screen',
                  }}
                />
                <div
                  className="absolute pointer-events-none z-[25] overflow-visible"
                  style={
                    {
                      left: `${Math.round(startX)}px`,
                      top: `${Math.round(startY - 36)}px`,
                      width: '188px',
                      height: '72px',
                      transformOrigin: 'left center',
                      '--dx': `${dx.toFixed(1)}px`,
                      '--dy': `${dy.toFixed(1)}px`,
                      animation:
                        'enemyProjectileFlyToTarget 320ms cubic-bezier(0.16,0.9,0.28,1) forwards',
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="relative w-full h-full overflow-visible"
                    style={{
                      transform: `rotate(${flightAngle.toFixed(2)}deg)`,
                      transformOrigin: 'left center',
                    }}
                  >
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{
                        mixBlendMode: 'screen',
                        filter: 'blur(5px) brightness(1.55) saturate(1.4)',
                        opacity: 0.72,
                      }}
                    />
                    <img
                      src={profile.spriteSrc}
                      alt="Lanzas de Oro Corrupto"
                      referrerPolicy="no-referrer"
                      className="relative w-full h-full object-contain"
                      style={{ filter: filterUrl }}
                    />
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{
                        ...GLINT_MASK_STYLE,
                        filter: 'brightness(1.5) contrast(1.15)',
                        animation: 'enemyEnergySweep 0.32s ease-out forwards',
                      }}
                    />
                  </div>
                </div>
                {triggeredImpact && idx === 0 && (
                  <div
                    className="absolute pointer-events-none z-[26] rounded-full animate-[enemySlamBurstPop_0.44s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      left: `${Math.round(endX - 52)}px`,
                      top: `${Math.round(endY - 52)}px`,
                      width: '104px',
                      height: '104px',
                      background:
                        'radial-gradient(circle, rgba(254,249,195,0.95) 0%, rgba(250,204,21,0.7) 36%, rgba(168,85,247,0.58) 62%, transparent 80%)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}

        {/* MIDAS FASE 1 ESPECIAL: CADENAS DEL SEMIPLANO */}
        {isMode('midas_p1_chains') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const heroX = heroTarget.x * w;
            const heroY = heroTarget.y * h;
            const handX = Math.max(heroX + 110, launchTip.x * w);
            const handY = Math.min(heroY - 56, launchTip.y * h);
            const spanW = Math.max(205, Math.round(handX - heroX + 74));
            const spanH = Math.max(150, Math.round(heroY - handY + 56));
            return (
              <React.Fragment key={`midas-p1-chains-${vfxKey}-${idx}`}>
                <div
                  className="absolute pointer-events-none z-[24] overflow-visible animate-[midasChainsSnapToHero_0.62s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{
                    left: `${Math.round(heroX - 44)}px`,
                    top: `${Math.round(handY - 14)}px`,
                    width: `${spanW}px`,
                    height: `${spanH}px`,
                    transformOrigin: 'top right',
                  }}
                >
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      mixBlendMode: 'screen',
                      filter: 'blur(6px) brightness(1.48) saturate(1.35)',
                      opacity: 0.72,
                    }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt="Cadenas del Semiplano"
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-contain"
                    style={{ filter: filterUrl }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      filter: 'brightness(1.5)',
                      animation: 'enemyEnergySweep 0.5s ease-out forwards',
                    }}
                  />
                </div>
                <div
                  className="absolute pointer-events-none z-[25] rounded-full animate-[enemySlamBurstPop_0.56s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{
                    left: `${Math.round(heroX - 64)}px`,
                    top: `${Math.round(heroY - 64)}px`,
                    width: '128px',
                    height: '128px',
                    background:
                      'radial-gradient(circle, rgba(254,249,195,0.92) 0%, rgba(250,204,21,0.65) 36%, rgba(168,85,247,0.72) 60%, transparent 78%)',
                    boxShadow: '0 0 32px rgba(168,85,247,0.85)',
                    mixBlendMode: 'screen',
                  }}
                />
              </React.Fragment>
            );
          })}

        {/* MIDAS FASE 1 ULTIMATE: GÉNESIS DEL PLANO USURPADO */}
        {isMode('midas_p1_genesis') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const heroX = heroTarget.x * w;
            const heroY = heroTarget.y * h;
            const sealX = launchMouth.x * w;
            const sealY = launchMouth.y * h;
            return (
              <React.Fragment key={`midas-p1-genesis-${vfxKey}-${idx}`}>
                <div
                  className="absolute inset-0 pointer-events-none z-[22] animate-[enemyCryovainFieldSurge_0.86s_ease-out_forwards]"
                  style={{
                    background:
                      'radial-gradient(circle at 26% 58%, rgba(250,204,21,0.38) 0%, rgba(168,85,247,0.42) 44%, transparent 82%)',
                  }}
                />
                <div
                  className="absolute pointer-events-none z-[23] rounded-full animate-[enemyMuzzlePop_0.55s_ease-out_forwards]"
                  style={{
                    left: `${Math.round(sealX - 44)}px`,
                    top: `${Math.round(sealY - 44)}px`,
                    width: '88px',
                    height: '88px',
                    background:
                      'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(250,204,21,0.78) 38%, rgba(168,85,247,0.72) 64%, transparent 86%)',
                    boxShadow: '0 0 34px rgba(168,85,247,0.85)',
                    mixBlendMode: 'screen',
                  }}
                />
                <div
                  className="absolute pointer-events-none z-[25] overflow-visible animate-[midasGenesisBurst_0.78s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{
                    left: `${Math.round(heroX)}px`,
                    top: `${Math.round(heroY)}px`,
                    width: '238px',
                    height: '228px',
                  }}
                >
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      mixBlendMode: 'screen',
                      filter: 'blur(7px) brightness(1.55) saturate(1.4)',
                      opacity: 0.78,
                    }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt="Génesis del Plano Usurpado"
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-contain"
                    style={{ filter: filterUrl }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      filter: 'brightness(1.55)',
                      animation: 'enemyEnergySweep 0.56s ease-out forwards',
                    }}
                  />
                </div>
              </React.Fragment>
            );
          })}

        {/* MIDAS FASE 2 NORMAL: PUÑO DE COLOSO ÁUREO SOBRE EL HÉROE ESCALADO */}
        {isMode('midas_p2_fist') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const heroX = heroTarget.x * w;
            const heroY = heroTarget.y * h;
            return (
              <React.Fragment key={`midas-p2-fist-${vfxKey}-${idx}`}>
                <div
                  className="absolute pointer-events-none z-[25] overflow-visible animate-[midasColossusFistSlam_0.72s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                  style={{
                    left: `${Math.round(heroX)}px`,
                    top: `${Math.round(heroY)}px`,
                    width: '216px',
                    height: '220px',
                    transformOrigin: 'center bottom',
                  }}
                >
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      mixBlendMode: 'screen',
                      filter: 'blur(6px) brightness(1.45) saturate(1.35)',
                      opacity: 0.7,
                    }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt="Puño de Coloso Áureo"
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-contain"
                    style={{ filter: filterUrl }}
                  />
                  <img
                    src={profile.spriteSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    style={{
                      ...GLINT_MASK_STYLE,
                      filter: 'brightness(1.5)',
                      animation: 'enemyEnergySweep 0.48s ease-out forwards',
                    }}
                  />
                </div>
                {triggeredImpact && (
                  <div
                    className="absolute pointer-events-none z-[24] rounded-full animate-[enemySlamBurstPop_0.52s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      left: `${heroTarget.feetXPct.toFixed(2)}%`,
                      bottom: `${Math.max(0, heroTarget.bottomPct - 2.5).toFixed(2)}%`,
                      width: '132px',
                      height: '48px',
                      transform: 'translateX(-50%)',
                      background:
                        'radial-gradient(ellipse, rgba(254,249,195,0.94) 0%, rgba(250,204,21,0.75) 38%, rgba(168,85,247,0.7) 64%, transparent 82%)',
                      boxShadow: '0 0 28px rgba(250,204,21,0.85)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}

        {/* MIDAS FASE 2 ESPECIAL: JUICIO DEL CRISOL PLANAR DESDE EL NÚCLEO DEL PECHO */}
        {isMode('midas_p2_crisol') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const mouthPxX = launchMouth.x * w;
            const mouthPxY = launchMouth.y * h;
            const targetX = heroTarget.x * w;
            const targetY = heroTarget.y * h;
            const dx = targetX - mouthPxX;
            const dy = targetY - mouthPxY;
            const dist = Math.max(165, Math.round(Math.hypot(dx, dy) + 38));
            const angleDeg = (Math.atan2(-dy, -dx) * 180) / Math.PI;
            const beamH = Math.min(132, Math.max(84, Math.round(dist * 0.36)));
            const tipInset = Math.round(dist * 0.06);
            return (
              <React.Fragment key={`midas-p2-crisol-${vfxKey}-${idx}`}>
                <div
                  className="absolute pointer-events-none z-[25] rounded-full animate-[enemyMuzzlePop_0.54s_ease-out_forwards]"
                  style={{
                    left: `${Math.round(mouthPxX - 30)}px`,
                    top: `${Math.round(mouthPxY - 30)}px`,
                    width: '60px',
                    height: '60px',
                    background:
                      'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(250,204,21,0.92) 40%, rgba(168,85,247,0.65) 70%, transparent 90%)',
                    boxShadow: '0 0 34px rgba(250,204,21,0.96), 0 0 50px rgba(168,85,247,0.8)',
                    mixBlendMode: 'screen',
                  }}
                />
                <div
                  className="absolute pointer-events-none z-[24] overflow-visible"
                  style={{
                    left: `${Math.round(mouthPxX - dist + tipInset)}px`,
                    top: `${Math.round(mouthPxY - beamH * 0.5)}px`,
                    width: `${dist}px`,
                    height: `${beamH}px`,
                    transformOrigin: 'right center',
                    transform: `rotate(${angleDeg.toFixed(2)}deg)`,
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-visible animate-[midasCrisolBeam_0.78s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{ transformOrigin: 'right center' }}
                  >
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                      style={{
                        mixBlendMode: 'screen',
                        filter: 'blur(7px) brightness(1.6) saturate(1.4)',
                        opacity: 0.78,
                      }}
                    />
                    <img
                      src={profile.spriteSrc}
                      alt="Juicio del Crisol Planar"
                      referrerPolicy="no-referrer"
                      className="relative w-full h-full object-fill"
                      style={{ filter: filterUrl }}
                    />
                    <img
                      src={profile.spriteSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                      style={{
                        ...GLINT_MASK_STYLE,
                        filter: 'brightness(1.55)',
                        animation: 'enemyEnergySweep 0.56s ease-out forwards',
                      }}
                    />
                  </div>
                </div>
                {triggeredImpact && (
                  <div
                    className="absolute pointer-events-none z-[25] rounded-full animate-[enemySlamBurstPop_0.52s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      left: `${Math.round(targetX - 60)}px`,
                      top: `${Math.round(targetY - 60)}px`,
                      width: '120px',
                      height: '120px',
                      background:
                        'radial-gradient(circle, rgba(254,249,195,0.96) 0%, rgba(250,204,21,0.75) 38%, rgba(168,85,247,0.72) 64%, transparent 80%)',
                      boxShadow: '0 0 32px rgba(250,204,21,0.9)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}

        {/* MIDAS FASE 2 ULTIMATE: CATACLISMO DE LA DIOSA DE ORO */}
        {isMode('midas_p2_cataclysm') &&
          triggeredSteps.map((idx) => (
            <React.Fragment key={`midas-p2-cataclysm-${vfxKey}-${idx}`}>
              <div
                className="absolute inset-0 pointer-events-none z-[22] animate-[enemyCryovainFieldSurge_0.9s_ease-out_forwards]"
                style={{
                  background:
                    'radial-gradient(circle at 20% 70%, rgba(250,204,21,0.42) 0%, rgba(168,85,247,0.4) 48%, transparent 86%)',
                }}
              />
              <div
                className="absolute pointer-events-none z-[25] overflow-visible animate-[midasCataclysmPillar_0.84s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                style={{
                  left: `${heroTarget.feetXPct.toFixed(2)}%`,
                  bottom: `${Math.max(1, heroTarget.bottomPct - 3.5).toFixed(2)}%`,
                  width: '210px',
                  height: '272px',
                  transformOrigin: 'bottom center',
                }}
              >
                <img
                  src={profile.spriteSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{
                    mixBlendMode: 'screen',
                    filter: 'blur(8px) brightness(1.58) saturate(1.4)',
                    opacity: 0.78,
                  }}
                />
                <img
                  src={profile.spriteSrc}
                  alt="Cataclismo de la Diosa de Oro"
                  referrerPolicy="no-referrer"
                  className="relative w-full h-full object-contain"
                  style={{ filter: filterUrl }}
                />
                <img
                  src={profile.spriteSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{
                    ...GLINT_MASK_STYLE,
                    filter: 'brightness(1.55)',
                    animation: 'enemyEnergySweep 0.6s ease-out forwards',
                  }}
                />
              </div>
            </React.Fragment>
          ))}

        {/* MIDAS FASE 3: MUTACIÓN DEL SEMIPLANO — SOLO OLEADA AMBIENTAL DEL NUEVO PLANO (SIN PROYECTILES NI LANZAS DE MIDAS) */}
        {isMode('midas_p3_planar_shift') &&
          triggeredSteps.map((idx) => {
            const { w, h } = arenaBox;
            const endX = heroTarget.x * w;
            const endY = heroTarget.y * h;
            const planeDmg = activeAttack?.dndDamageType || 'radiant';
            const surgeBg =
              planeDmg === 'poison'
                ? 'radial-gradient(ellipse at 25% 78%, rgba(132,204,22,0.42) 0%, rgba(101,163,13,0.28) 46%, rgba(15,23,42,0.18) 82%, transparent 100%)'
                : planeDmg === 'cold'
                ? 'linear-gradient(205deg, rgba(224,242,254,0.34) 0%, rgba(56,189,248,0.36) 44%, rgba(14,165,233,0.24) 76%, transparent 100%)'
                : planeDmg === 'fire'
                ? 'radial-gradient(ellipse at 26% 78%, rgba(251,146,60,0.44) 0%, rgba(239,68,68,0.34) 48%, rgba(124,45,18,0.2) 82%, transparent 100%)'
                : planeDmg === 'lightning'
                ? 'radial-gradient(circle at 22% 28%, rgba(224,242,254,0.42) 0%, rgba(34,211,238,0.34) 46%, rgba(14,116,144,0.2) 80%, transparent 100%)'
                : planeDmg === 'psychic'
                ? 'radial-gradient(circle at 50% 50%, rgba(232,121,249,0.28) 0%, rgba(168,85,247,0.38) 54%, rgba(88,28,135,0.24) 88%, transparent 100%)'
                : 'radial-gradient(circle at 24% 38%, rgba(254,249,195,0.42) 0%, rgba(250,204,21,0.36) 48%, rgba(217,119,6,0.18) 82%, transparent 100%)';
            const burstBg =
              planeDmg === 'poison'
                ? 'radial-gradient(circle, rgba(217,249,157,0.92) 0%, rgba(132,204,22,0.72) 40%, rgba(77,124,15,0.5) 68%, transparent 84%)'
                : planeDmg === 'cold'
                ? 'radial-gradient(circle, rgba(240,249,255,0.94) 0%, rgba(125,211,252,0.76) 40%, rgba(14,165,233,0.54) 68%, transparent 84%)'
                : planeDmg === 'fire'
                ? 'radial-gradient(circle, rgba(254,240,138,0.95) 0%, rgba(249,115,22,0.78) 40%, rgba(220,38,38,0.56) 68%, transparent 84%)'
                : planeDmg === 'lightning'
                ? 'radial-gradient(circle, rgba(240,249,255,0.96) 0%, rgba(34,211,238,0.78) 40%, rgba(2,132,199,0.54) 68%, transparent 84%)'
                : planeDmg === 'psychic'
                ? 'radial-gradient(circle, rgba(250,232,255,0.94) 0%, rgba(192,132,252,0.76) 40%, rgba(147,51,234,0.54) 68%, transparent 84%)'
                : 'radial-gradient(circle, rgba(254,249,195,0.94) 0%, rgba(250,204,21,0.74) 40%, rgba(217,119,6,0.52) 68%, transparent 84%)';
            return (
              <React.Fragment key={`midas-p3-planar-${vfxKey}-${idx}`}>
                <div
                  className="absolute inset-0 pointer-events-none z-[22] animate-[enemyCryovainFieldSurge_0.82s_ease-out_forwards]"
                  style={{ background: surgeBg }}
                />
                {triggeredImpact && (
                  <div
                    className="absolute pointer-events-none z-[25] flex items-center justify-center animate-[enemySlamBurstPop_0.46s_cubic-bezier(0.16,1,0.3,1)_forwards]"
                    style={{
                      left: `${Math.round(endX - 66)}px`,
                      top: `${Math.round(endY - 66)}px`,
                      width: '132px',
                      height: '132px',
                      borderRadius: '9999px',
                      background: burstBg,
                      mixBlendMode: 'screen',
                    }}
                  >
                    {activeImpactSrc && (
                      <img
                        src={activeImpactSrc}
                        alt="Choque Ambiental del Semiplano"
                        referrerPolicy="no-referrer"
                        className="w-[88%] h-[88%] object-contain"
                        style={{ filter: filterUrl }}
                      />
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}

        {/* IMPACTO LIMPIO SOBRE EL HÉROE (omitido en lanzas, espadas limpias, ballestas, flechas, garrote y rayo del chamán) */}
        {triggeredImpact && !omitGenericImpact && (
          <div
            className={`absolute pointer-events-none z-[22] flex items-center justify-center ${
              isSmallHeroScale
                ? 'left-[3%] bottom-[4%]'
                : isMediumHeroScale
                ? 'left-[4%] bottom-[10%]'
                : 'left-[5.5%] bottom-[18%]'
            }`}
            style={{
              width: isUlt
                ? isSmallHeroScale
                  ? '122px'
                  : isMediumHeroScale
                  ? '142px'
                  : '164px'
                : isSmallHeroScale
                ? '106px'
                : isMediumHeroScale
                ? '124px'
                : '142px',
              height: isUlt
                ? isSmallHeroScale
                  ? '122px'
                  : isMediumHeroScale
                  ? '142px'
                  : '164px'
                : isSmallHeroScale
                ? '106px'
                : isMediumHeroScale
                ? '124px'
                : '142px',
            }}
          >
            <img
              src={activeImpactSrc}
              alt="Impacto"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain animate-[enemySlamBurstPop_0.4s_cubic-bezier(0.16,1,0.3,1)_forwards]"
              style={{ filter: filterUrl }}
            />
          </div>
        )}

        {/* ONOMATOPEYA CÓMICA PRINCIPAL */}
        {triggeredOno && activePrimaryOnoSrc && (
          <div
            style={
              isMidasMode && heroFrame && heroFrame.scaleMul < 0.45
                ? {
                    left: `${Math.max(2, heroFrame.feetXPct - 13).toFixed(1)}%`,
                    bottom: `${(heroFrame.bottomPct + 16).toFixed(1)}%`,
                  }
                : undefined
            }
            className={`absolute w-[126px] h-[72px] pointer-events-none z-[25] flex items-center justify-center ${
              isMidasMode && heroFrame && heroFrame.scaleMul < 0.45
                ? ''
                : isSmallHeroScale
                ? 'left-[3.5%] bottom-[25%]'
                : isMediumHeroScale
                ? 'left-[4.5%] bottom-[35%]'
                : 'left-[5.5%] bottom-[47%]'
            }`}
          >
            <img
              src={activePrimaryOnoSrc}
              alt="Onomatopeya"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain animate-[enemyOnoPop_0.42s_cubic-bezier(0.22,1.28,0.36,1)_forwards]"
              style={{ filter: onoRimFilter }}
            />
          </div>
        )}

        {/* SEGUNDA ONOMATOPEYA ESCALONADA PARA ULTIMATES */}
        {triggeredUltOno && activeSecondaryOnoSrc && (
          <div
            style={
              isMidasMode && heroFrame && heroFrame.scaleMul < 0.45
                ? {
                    left: `${Math.max(6, heroFrame.feetXPct - 6).toFixed(1)}%`,
                    bottom: `${(heroFrame.bottomPct + 11).toFixed(1)}%`,
                  }
                : undefined
            }
            className={`absolute w-[134px] h-[76px] pointer-events-none z-[26] flex items-center justify-center ${
              isMidasMode && heroFrame && heroFrame.scaleMul < 0.45
                ? ''
                : isSmallHeroScale
                ? 'left-[10%] bottom-[18%]'
                : isMediumHeroScale
                ? 'left-[11.5%] bottom-[27%]'
                : 'left-[13%] bottom-[38%]'
            }`}
          >
            <img
              src={activeSecondaryOnoSrc}
              alt="Onomatopeya Ultimate"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain animate-[enemyOnoPop_0.44s_cubic-bezier(0.22,1.28,0.36,1)_forwards]"
              style={{ filter: onoRimFilter }}
            />
          </div>
        )}
      </div>
    </>
  );
};
