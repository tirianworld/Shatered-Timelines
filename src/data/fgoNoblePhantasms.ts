import { HERO_ULTIMATE_ART, HERO_ULTIMATE_LEVITATING } from './heroUltimateSprites';

export type FgoNpCardType = 'BUSTER' | 'ARTS' | 'QUICK';

export type FgoChoreographyType =
  | 'astral_cataclysm'
  | 'solar_eclipse_beam'
  | 'sacred_judgment_pillar'
  | 'abyss_blade_flurry'
  | 'astral_katana_cleave'
  | 'glacial_zero_vortex'
  | 'dragon_thunder_dive'
  | 'heavy_lead_barrage'
  | 'harmonic_crescendo'
  | 'starfall_armageddon'
  | 'tectonic_wrath'
  | 'forbidden_grimoire';

export type FgoCutinStyle =
  | 'diagonal_slash'
  | 'vertical_pillar'
  | 'horizontal_scope'
  | 'dual_curtain'
  | 'abyss_iris'
  | 'beast_quake';

export type FgoStageLayout =
  | 'left_strike'
  | 'sky_descent'
  | 'encircle'
  | 'center_stage';

export type FgoDomainStyle =
  | 'cosmic_void'
  | 'solar_eclipse'
  | 'blizzard_realm'
  | 'gilded_vault'
  | 'harmonic_stage'
  | 'venom_abyss'
  | 'thunder_storm'
  | 'ballistic_crosshair';

export interface FgoNpPalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  /** Rich dark jewel tone for outer energy depth (prevents white washout) */
  deep: string;
  /** Dominant saturated magic color */
  primary: string;
  /** Luminous secondary magic highlight (tinted, never pure white) */
  secondary: string;
  /** Crisp light rim accent */
  accent: string;
  glowRgba: string;
  domainStyle: FgoDomainStyle;
  warmVfxHueDeg: number;
  tempestVfxHueDeg: number;
  harmonicVfxHueDeg: number;
}

export interface FgoNoblePhantasmConfig {
  heroId: string;
  heroName: string;
  servantClass: string;
  npType: FgoNpCardType;
  npClassification: string;
  trueName: string;
  epithet: string;
  chant: string;
  choreography: FgoChoreographyType;
  cutinStyle: FgoCutinStyle;
  stageLayout: FgoStageLayout;
  hitWeights: number[];
  dndDamageType:
    | 'radiant'
    | 'fire'
    | 'cold'
    | 'lightning'
    | 'necrotic'
    | 'slashing'
    | 'piercing'
    | 'force'
    | 'psychic'
    | 'acid'
    | 'poison'
    | 'thunder'
    | 'bludgeoning';
  palette: FgoNpPalette;
}

const CANONICAL_NP_ALIAS: Record<string, string> = {
  smurph: 'smurph_draco',
  chispo: 'chispo_deez',
  giovani_vazquez: 'giovani',
  arlem: 'arlem_diaz',
};

const PALETTE_AQUAMARINE_SOULS: FgoNpPalette = {
  bgTop: '#021514',
  bgMid: '#064e4b',
  bgBottom: '#020f0e',
  deep: '#0f766e',
  primary: '#14b8a6',
  secondary: '#2dd4bf',
  accent: '#99f6e4',
  glowRgba: 'rgba(20, 184, 166, 0.88)',
  domainStyle: 'venom_abyss',
  warmVfxHueDeg: 132,
  tempestVfxHueDeg: -22,
  harmonicVfxHueDeg: 145,
};

const PALETTE_ARLEM_TURQUOISE_GOLD: FgoNpPalette = {
  bgTop: '#021617',
  bgMid: '#0a4a4c',
  bgBottom: '#041012',
  deep: '#0f766e',
  primary: '#2dd4bf',
  secondary: '#fbbf24',
  accent: '#99f6e4',
  glowRgba: 'rgba(45, 212, 191, 0.86)',
  domainStyle: 'harmonic_stage',
  warmVfxHueDeg: 138,
  tempestVfxHueDeg: -16,
  harmonicVfxHueDeg: 150,
};

const PALETTE_BARLED_NEON_MUSIC: FgoNpPalette = {
  bgTop: '#16021a',
  bgMid: '#580664',
  bgBottom: '#0d0214',
  deep: '#a21caf',
  primary: '#d946ef',
  secondary: '#22d3ee',
  accent: '#f5d0fe',
  glowRgba: 'rgba(217, 70, 239, 0.88)',
  domainStyle: 'harmonic_stage',
  warmVfxHueDeg: 282,
  tempestVfxHueDeg: 108,
  harmonicVfxHueDeg: -14,
};

const PALETTE_COSMIC_VIOLET: FgoNpPalette = {
  bgTop: '#070214',
  bgMid: '#24084a',
  bgBottom: '#06010f',
  deep: '#581c87',
  primary: '#9333ea',
  secondary: '#db2777',
  accent: '#e9d5ff',
  glowRgba: 'rgba(147, 51, 234, 0.86)',
  domainStyle: 'cosmic_void',
  warmVfxHueDeg: 245,
  tempestVfxHueDeg: 75,
  harmonicVfxHueDeg: -55,
};

const PALETTE_STARLIGHT_INDIGO: FgoNpPalette = {
  bgTop: '#04061a',
  bgMid: '#1e1b5e',
  bgBottom: '#040514',
  deep: '#3730a3',
  primary: '#6366f1',
  secondary: '#38bdf8',
  accent: '#c7d2fe',
  glowRgba: 'rgba(99, 102, 241, 0.86)',
  domainStyle: 'cosmic_void',
  warmVfxHueDeg: 215,
  tempestVfxHueDeg: 35,
  harmonicVfxHueDeg: -95,
};

const PALETTE_STEEL_FROST: FgoNpPalette = {
  bgTop: '#040b18',
  bgMid: '#142d52',
  bgBottom: '#030812',
  deep: '#1e3a8a',
  primary: '#60a5fa',
  secondary: '#93c5fd',
  accent: '#dbeafe',
  glowRgba: 'rgba(96, 165, 250, 0.85)',
  domainStyle: 'blizzard_realm',
  warmVfxHueDeg: 188,
  tempestVfxHueDeg: 12,
  harmonicVfxHueDeg: 196,
};

const PALETTE_PROMETEO_DUAL_FLAME: FgoNpPalette = {
  bgTop: '#160303',
  bgMid: '#4c0a0a',
  bgBottom: '#0a0704',
  deep: '#991b1b',
  primary: '#f97316',
  secondary: '#10b981',
  accent: '#fde047',
  glowRgba: 'rgba(249, 115, 22, 0.88)',
  domainStyle: 'solar_eclipse',
  warmVfxHueDeg: -10,
  tempestVfxHueDeg: 175,
  harmonicVfxHueDeg: 22,
};

const PALETTE_RAGNAVALDR_ICE_BLOOD: FgoNpPalette = {
  bgTop: '#120308',
  bgMid: '#0b3847',
  bgBottom: '#140307',
  deep: '#991b1b',
  primary: '#06b6d4',
  secondary: '#ef4444',
  accent: '#67e8f9',
  glowRgba: 'rgba(6, 182, 212, 0.86)',
  domainStyle: 'blizzard_realm',
  warmVfxHueDeg: 168,
  tempestVfxHueDeg: -6,
  harmonicVfxHueDeg: 180,
};

const PALETTE_DRAGON_THUNDER_FIRE: FgoNpPalette = {
  bgTop: '#030f1e',
  bgMid: '#0a3a5c',
  bgBottom: '#160802',
  deep: '#0369a1',
  primary: '#0ea5e9',
  secondary: '#f97316',
  accent: '#7dd3fc',
  glowRgba: 'rgba(14, 165, 233, 0.88)',
  domainStyle: 'thunder_storm',
  warmVfxHueDeg: 158,
  tempestVfxHueDeg: 0,
  harmonicVfxHueDeg: 176,
};

const PALETTE_SOLAR_FIRE: FgoNpPalette = {
  bgTop: '#170502',
  bgMid: '#521107',
  bgBottom: '#100302',
  deep: '#9a3412',
  primary: '#f97316',
  secondary: '#facc15',
  accent: '#fed7aa',
  glowRgba: 'rgba(249, 115, 22, 0.86)',
  domainStyle: 'solar_eclipse',
  warmVfxHueDeg: -8,
  tempestVfxHueDeg: 178,
  harmonicVfxHueDeg: 24,
};

const PALETTE_CRIMSON_BLOOD: FgoNpPalette = {
  bgTop: '#140206',
  bgMid: '#54061c',
  bgBottom: '#0c0104',
  deep: '#881337',
  primary: '#e11d48',
  secondary: '#fb7185',
  accent: '#fda4af',
  glowRgba: 'rgba(225, 29, 72, 0.86)',
  domainStyle: 'solar_eclipse',
  warmVfxHueDeg: -36,
  tempestVfxHueDeg: 152,
  harmonicVfxHueDeg: -10,
};

const PALETTE_GLACIAL_ICE: FgoNpPalette = {
  bgTop: '#020c1b',
  bgMid: '#073654',
  bgBottom: '#020916',
  deep: '#0369a1',
  primary: '#06b6d4',
  secondary: '#67e8f9',
  accent: '#bae6fd',
  glowRgba: 'rgba(6, 182, 212, 0.88)',
  domainStyle: 'blizzard_realm',
  warmVfxHueDeg: 165,
  tempestVfxHueDeg: 0,
  harmonicVfxHueDeg: 185,
};

const PALETTE_SACRED_GOLD: FgoNpPalette = {
  bgTop: '#140c02',
  bgMid: '#4d2606',
  bgBottom: '#0c0702',
  deep: '#b45309',
  primary: '#f59e0b',
  secondary: '#fde047',
  accent: '#fef08a',
  glowRgba: 'rgba(245, 158, 11, 0.88)',
  domainStyle: 'gilded_vault',
  warmVfxHueDeg: 6,
  tempestVfxHueDeg: 192,
  harmonicVfxHueDeg: 38,
};

const PALETTE_STORM_CYAN_GOLD: FgoNpPalette = {
  bgTop: '#031220',
  bgMid: '#0c3b52',
  bgBottom: '#040d16',
  deep: '#0e7490',
  primary: '#06b6d4',
  secondary: '#fbbf24',
  accent: '#a5f3fc',
  glowRgba: 'rgba(6, 182, 212, 0.86)',
  domainStyle: 'thunder_storm',
  warmVfxHueDeg: 150,
  tempestVfxHueDeg: -8,
  harmonicVfxHueDeg: 172,
};

const PALETTE_HARMONIC_ROSE: FgoNpPalette = {
  bgTop: '#160316',
  bgMid: '#580652',
  bgBottom: '#0e020f',
  deep: '#9d174d',
  primary: '#ec4899',
  secondary: '#f9a8d4',
  accent: '#fbcfe8',
  glowRgba: 'rgba(236, 72, 153, 0.88)',
  domainStyle: 'harmonic_stage',
  warmVfxHueDeg: 295,
  tempestVfxHueDeg: 122,
  harmonicVfxHueDeg: 0,
};

const PALETTE_VENOM_EMERALD: FgoNpPalette = {
  bgTop: '#02140b',
  bgMid: '#06543d',
  bgBottom: '#020e08',
  deep: '#047857',
  primary: '#10b981',
  secondary: '#a3e635',
  accent: '#bbf7d0',
  glowRgba: 'rgba(16, 185, 129, 0.88)',
  domainStyle: 'venom_abyss',
  warmVfxHueDeg: 95,
  tempestVfxHueDeg: -52,
  harmonicVfxHueDeg: 118,
};

const PALETTE_BALLISTIC_LEAD: FgoNpPalette = {
  bgTop: '#170602',
  bgMid: '#471206',
  bgBottom: '#0c0302',
  deep: '#9a3412',
  primary: '#ea580c',
  secondary: '#fbbf24',
  accent: '#fed7aa',
  glowRgba: 'rgba(234, 88, 12, 0.88)',
  domainStyle: 'ballistic_crosshair',
  warmVfxHueDeg: 0,
  tempestVfxHueDeg: 185,
  harmonicVfxHueDeg: 28,
};

export const FGO_NOBLE_PHANTASMS: Record<string, FgoNoblePhantasmConfig> = {
  magordito: {
    heroId: 'magordito',
    heroName: 'Magordito',
    servantClass: 'CASTER',
    npType: 'BUSTER',
    npClassification: 'ANTI-ALMAS',
    trueName: 'Fragmento del Dios Oscuro',
    epithet: 'Torbellino de Almas Aguamarina',
    chant: '«El apodo es pura ironía... ¡Que las almas de la muerte te arrastren al abismo!»',
    choreography: 'forbidden_grimoire',
    cutinStyle: 'abyss_iris',
    stageLayout: 'center_stage',
    hitWeights: [0.11, 0.14, 0.17, 0.21, 0.37],
    dndDamageType: 'necrotic',
    palette: PALETTE_AQUAMARINE_SOULS,
  },
  arlem_diaz: {
    heroId: 'arlem_diaz',
    heroName: 'Arlem Díaz',
    servantClass: 'CASTER',
    npType: 'ARTS',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Sonata del Trovador',
    epithet: 'Ilusión del Elemental de Fuego',
    chant: '«Que cada acorde arda en el establo... ¡Siente el fuego de mi ilusión!»',
    choreography: 'harmonic_crescendo',
    cutinStyle: 'dual_curtain',
    stageLayout: 'center_stage',
    hitWeights: [0.12, 0.15, 0.17, 0.21, 0.35],
    dndDamageType: 'fire',
    palette: PALETTE_SOLAR_FIRE,
  },
  kairon: {
    heroId: 'kairon',
    heroName: 'Kairon',
    servantClass: 'ARCHER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Descarga Dual: Plomo Astral',
    epithet: 'Ráfaga de Pólvora y Acero',
    chant: '«El plomo marca el compás... ¡Recibe mi lluvia de disparos a quemarropa!»',
    choreography: 'heavy_lead_barrage',
    cutinStyle: 'horizontal_scope',
    stageLayout: 'left_strike',
    hitWeights: [0.15, 0.17, 0.19, 0.21, 0.28],
    dndDamageType: 'piercing',
    palette: PALETTE_SOLAR_FIRE,
  },
  el_baron: {
    heroId: 'el_baron',
    heroName: 'El Barón',
    servantClass: 'AVENGER',
    npType: 'ARTS',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Cobro de Deudas Eternas',
    epithet: 'Pacto del Umbral',
    chant: '«Todo contrato expira hoy... ¡Salda tu deuda con tu propia sombra!»',
    choreography: 'forbidden_grimoire',
    cutinStyle: 'abyss_iris',
    stageLayout: 'encircle',
    hitWeights: [0.12, 0.15, 0.18, 0.20, 0.35],
    dndDamageType: 'necrotic',
    palette: PALETTE_COSMIC_VIOLET,
  },
  pepe_loux: {
    heroId: 'pepe_loux',
    heroName: 'Pepe Loux',
    servantClass: 'RIDER',
    npType: 'BUSTER',
    npClassification: 'ANTI-FORTALEZA',
    trueName: 'Despertar de la Casa Loux',
    epithet: 'Torrente de Oro Fundido',
    chant: '«¡Abrid los crisoles de la montaña! ¡Que el oro fundido sepulte a nuestros enemigos!»',
    choreography: 'tectonic_wrath',
    cutinStyle: 'beast_quake',
    stageLayout: 'center_stage',
    hitWeights: [0.14, 0.16, 0.18, 0.20, 0.32],
    dndDamageType: 'bludgeoning',
    palette: PALETTE_SOLAR_FIRE,
  },
  aeliana: {
    heroId: 'aeliana',
    heroName: 'Aeliana',
    servantClass: 'CASTER',
    npType: 'ARTS',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Lluvia de Estrellas Fugaces',
    epithet: 'Firmamento Quebrado',
    chant: '«El tiempo se detiene un latido... ¡Caed, astros del alba eterna!»',
    choreography: 'starfall_armageddon',
    cutinStyle: 'abyss_iris',
    stageLayout: 'sky_descent',
    hitWeights: [0.10, 0.13, 0.16, 0.19, 0.20, 0.22],
    dndDamageType: 'radiant',
    palette: PALETTE_STARLIGHT_INDIGO,
  },
  prometeo: {
    heroId: 'prometeo',
    heroName: 'Prometeo',
    servantClass: 'CASTER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Sol Carmesí de Sangre Ígnea',
    epithet: 'Ignis Promethei',
    chant: '«Robé la llama a los dioses... ¡Arde bajo el fuego carmesí y esmeralda!»',
    choreography: 'solar_eclipse_beam',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'sky_descent',
    hitWeights: [0.10, 0.14, 0.17, 0.22, 0.37],
    dndDamageType: 'fire',
    palette: PALETTE_PROMETEO_DUAL_FLAME,
  },
  edacorn: {
    heroId: 'edacorn',
    heroName: 'Edacorn',
    servantClass: 'SABER',
    npType: 'QUICK',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Fortaleza Inquebrantable',
    epithet: 'Despertar del Dragón Esmeralda',
    chant: '«¡Desplegaos, alas espectrales! ¡Alza el vuelo, dragón esmeralda, y devora a nuestros enemigos!»',
    choreography: 'astral_katana_cleave',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'encircle',
    hitWeights: [0.10, 0.13, 0.15, 0.17, 0.20, 0.25],
    dndDamageType: 'cold',
    palette: PALETTE_VENOM_EMERALD,
  },
  roxanne: {
    heroId: 'roxanne',
    heroName: 'Roxanne',
    servantClass: 'CASTER',
    npType: 'ARTS',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Sinfonía Resonante de la Lira',
    epithet: 'Nocturno Carmín',
    chant: '«Cierra los ojos y ríndete al acorde... ¡Mi lira gobierna tu corazón!»',
    choreography: 'harmonic_crescendo',
    cutinStyle: 'dual_curtain',
    stageLayout: 'center_stage',
    hitWeights: [0.12, 0.15, 0.18, 0.21, 0.34],
    dndDamageType: 'psychic',
    palette: PALETTE_HARMONIC_ROSE,
  },
  ragnavaldr: {
    heroId: 'ragnavaldr',
    heroName: 'Ragnavaldr',
    servantClass: 'LANCER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Cataclismo del Páramo Helado',
    epithet: 'Relincho y Coz Primordial',
    chant: '«¡La bestia del norte despierta! ¡Escucha mi relincho y siente el trueno de mi coz!»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'beast_quake',
    stageLayout: 'encircle',
    hitWeights: [0.11, 0.14, 0.16, 0.21, 0.38],
    dndDamageType: 'cold',
    palette: PALETTE_RAGNAVALDR_ICE_BLOOD,
  },
  smurph_draco: {
    heroId: 'smurph_draco',
    heroName: 'Smurph Draco',
    servantClass: 'RIDER',
    npType: 'BUSTER',
    npClassification: 'ANTI-FORTALEZA',
    trueName: 'Furia Dracónica de Relámpagos',
    epithet: 'Tempestad del Dragón',
    chant: '«¡La sangre de los dragones ruge! ¡Nadie escapa a mi vuelo ni a mi aliento!»',
    choreography: 'dragon_thunder_dive',
    cutinStyle: 'beast_quake',
    stageLayout: 'sky_descent',
    hitWeights: [0.11, 0.14, 0.17, 0.20, 0.38],
    dndDamageType: 'lightning',
    palette: PALETTE_DRAGON_THUNDER_FIRE,
  },
  arthorius: {
    heroId: 'arthorius',
    heroName: 'Arthorius',
    servantClass: 'SHIELDER',
    npType: 'ARTS',
    npClassification: 'ANTI-FORTALEZA',
    trueName: 'Bastión del Rey',
    epithet: 'Égida de Moonhaven',
    chant: '«Ningún filo traspasará este juramento... ¡Alza el escudo sagrado!»',
    choreography: 'sacred_judgment_pillar',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'center_stage',
    hitWeights: [0.15, 0.18, 0.20, 0.22, 0.25],
    dndDamageType: 'radiant',
    palette: PALETTE_SACRED_GOLD,
  },
  borroco: {
    heroId: 'borroco',
    heroName: 'Borroco',
    servantClass: 'BERSERKER',
    npType: 'BUSTER',
    npClassification: 'ANTI-FORTALEZA',
    trueName: 'Derrumbe de la Cantera',
    epithet: 'Pico de Hierro Negro',
    chant: '«¡Golpea donde la piedra sea débil y caerá toda la montaña sobre ti!»',
    choreography: 'tectonic_wrath',
    cutinStyle: 'beast_quake',
    stageLayout: 'left_strike',
    hitWeights: [0.14, 0.16, 0.18, 0.20, 0.32],
    dndDamageType: 'bludgeoning',
    palette: PALETTE_BALLISTIC_LEAD,
  },
  chispo_deez: {
    heroId: 'chispo_deez',
    heroName: 'Chispo Deez',
    servantClass: 'RULER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Juicio del Martillo Celestial',
    epithet: 'Sentencia Radiante',
    chant: '«¡Por la luz divina y el peso sagrado de este martillo, serás juzgado!»',
    choreography: 'sacred_judgment_pillar',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'sky_descent',
    hitWeights: [0.11, 0.15, 0.17, 0.20, 0.37],
    dndDamageType: 'radiant',
    palette: PALETTE_SACRED_GOLD,
  },
  giovani: {
    heroId: 'giovani',
    heroName: 'Giovani',
    servantClass: 'ASSASSIN',
    npType: 'ARTS',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Tormenta de Plumas Sombrías',
    epithet: 'Sombra con Plumas',
    chant: '«¿Crees que puedes atrapar a una sombra con plumas? ¡Mira de cerca!»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'encircle',
    hitWeights: [0.11, 0.14, 0.17, 0.22, 0.36],
    dndDamageType: 'necrotic',
    palette: PALETTE_COSMIC_VIOLET,
  },
  gromock: {
    heroId: 'gromock',
    heroName: 'Gromock',
    servantClass: 'BERSERKER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Grito de Guerra Tóxico',
    epithet: 'Cacique de los Páramos',
    chant: '«¡Tus huesos adornarán mis hombreras! ¡Siente la furia de la tribu!»',
    choreography: 'tectonic_wrath',
    cutinStyle: 'beast_quake',
    stageLayout: 'left_strike',
    hitWeights: [0.13, 0.16, 0.18, 0.21, 0.32],
    dndDamageType: 'acid',
    palette: PALETTE_CRIMSON_BLOOD,
  },
  widow: {
    heroId: 'widow',
    heroName: 'Widow',
    servantClass: 'ASSASSIN',
    npType: 'QUICK',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Telaraña Paralizante',
    epithet: 'Ponzoña de las Galerías',
    chant: '«Un paso en falso en mi telaraña... y la noche será tu tumba silenciosa.»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'abyss_iris',
    stageLayout: 'encircle',
    hitWeights: [0.10, 0.12, 0.15, 0.18, 0.20, 0.25],
    dndDamageType: 'poison',
    palette: PALETTE_VENOM_EMERALD,
  },
  sven: {
    heroId: 'sven',
    heroName: 'Sven',
    servantClass: 'SABER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Llamada del Trueno',
    epithet: 'Cuerno del Norte Solar',
    chant: '«¡Por los ancestros y la luz del norte! ¡Que retumbe el cuerno solar!»',
    choreography: 'dragon_thunder_dive',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'sky_descent',
    hitWeights: [0.12, 0.15, 0.18, 0.20, 0.35],
    dndDamageType: 'thunder',
    palette: PALETTE_STORM_CYAN_GOLD,
  },
  onan: {
    heroId: 'onan',
    heroName: 'Onan Vindland',
    servantClass: 'AVENGER',
    npType: 'ARTS',
    npClassification: 'ANTI-FORTALEZA',
    trueName: 'Muro de la Fortaleza',
    epithet: 'Armadura del Crepúsculo',
    chant: '«La oscuridad no es un enemigo... ¡es mi coraza inquebrantable!»',
    choreography: 'tectonic_wrath',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'center_stage',
    hitWeights: [0.14, 0.16, 0.18, 0.20, 0.32],
    dndDamageType: 'necrotic',
    palette: PALETTE_STARLIGHT_INDIGO,
  },
  kurogame: {
    heroId: 'kurogame',
    heroName: 'Kurogame',
    servantClass: 'BERSERKER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Furia Primitiva',
    epithet: 'Zarpazo del Glaciar Vivo',
    chant: '«La tierra recuerda cada paso... ¡y mis garras son el rayo que la despierta!»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'beast_quake',
    stageLayout: 'left_strike',
    hitWeights: [0.13, 0.15, 0.18, 0.20, 0.34],
    dndDamageType: 'bludgeoning',
    palette: PALETTE_STORM_CYAN_GOLD,
  },
  kaladin: {
    heroId: 'kaladin',
    heroName: 'Kaladin',
    servantClass: 'LANCER',
    npType: 'QUICK',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Ojo de la Tempestad',
    epithet: 'Juramento del Viento',
    chant: '«Vida antes que muerte... ¡Los vientos de la tormenta obedecen mi lanza!»',
    choreography: 'glacial_zero_vortex',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'sky_descent',
    hitWeights: [0.10, 0.13, 0.15, 0.18, 0.20, 0.24],
    dndDamageType: 'lightning',
    palette: PALETTE_GLACIAL_ICE,
  },
  alma_fellas: {
    heroId: 'alma_fellas',
    heroName: 'Alma Fellas',
    servantClass: 'ASSASSIN',
    npType: 'QUICK',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Emboscada Furtiva',
    epithet: 'Ventisca del Búho',
    chant: '«¡Rápida como la ventisca, astuta como el zorro! Mis dagas ya han cortado.»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'encircle',
    hitWeights: [0.10, 0.12, 0.15, 0.18, 0.20, 0.25],
    dndDamageType: 'slashing',
    palette: PALETTE_AQUAMARINE_SOULS,
  },
  whisky: {
    heroId: 'whisky',
    heroName: 'Whisky',
    servantClass: 'CASTER',
    npType: 'ARTS',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Códice Estelar',
    epithet: 'Archivo del Firmamento',
    chant: '«El saber de las bibliotecas astrales no tiene fin... ¡Que el códice brille!»',
    choreography: 'astral_cataclysm',
    cutinStyle: 'abyss_iris',
    stageLayout: 'sky_descent',
    hitWeights: [0.12, 0.15, 0.17, 0.20, 0.36],
    dndDamageType: 'radiant',
    palette: PALETTE_STARLIGHT_INDIGO,
  },
  raxxar: {
    heroId: 'raxxar',
    heroName: 'Raxxar',
    servantClass: 'AVENGER',
    npType: 'BUSTER',
    npClassification: 'CONTRAATAQUE',
    trueName: 'Ira de Represión Infernal',
    epithet: 'Juicio del Dedo Infernal',
    chant: '«No daré un paso atrás... ¡En cuanto toques a los míos, arderás en llamas rojo intenso!»',
    choreography: 'solar_eclipse_beam',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'left_strike',
    hitWeights: [0.12, 0.15, 0.18, 0.22, 0.33],
    dndDamageType: 'fire',
    palette: PALETTE_CRIMSON_BLOOD,
  },
  barled: {
    heroId: 'barled',
    heroName: 'Barled',
    servantClass: 'RIDER',
    npType: 'QUICK',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Sonrisa del Destino',
    epithet: 'Oud de la Frontera',
    chant: '«La suerte premia a quien se mueve antes y canta después... ¡escucha mi oud!»',
    choreography: 'harmonic_crescendo',
    cutinStyle: 'dual_curtain',
    stageLayout: 'center_stage',
    hitWeights: [0.12, 0.15, 0.18, 0.20, 0.35],
    dndDamageType: 'force',
    palette: PALETTE_BARLED_NEON_MUSIC,
  },
  midas_nina: {
    heroId: 'midas_nina',
    heroName: 'Midas Niña',
    servantClass: 'RULER',
    npType: 'ARTS',
    npClassification: 'ANTI-MUNDO (SOPORTE)',
    trueName: 'Jardín de Rosas de Oro',
    epithet: 'Pureza del Alma Áurea',
    chant: '«Que cada espina florezca y se torne oro eterno... ¡Limpia toda sombra y cúbrenos con tu luz!»',
    choreography: 'sacred_judgment_pillar',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'sky_descent',
    hitWeights: [0.16, 0.18, 0.20, 0.22, 0.24],
    dndDamageType: 'radiant',
    palette: PALETTE_SACRED_GOLD,
  },
  stariax: {
    heroId: 'stariax',
    heroName: 'Stariax',
    servantClass: 'ASSASSIN',
    npType: 'QUICK',
    npClassification: 'ANTI-UNIDAD',
    trueName: 'Ejecución del Abismo',
    epithet: 'Pirueta de Dagas Gemelas',
    chant: '«Dos dagas, una pirueta y ni la mejor armadura podrá salvarte... ¡muere!»',
    choreography: 'abyss_blade_flurry',
    cutinStyle: 'diagonal_slash',
    stageLayout: 'encircle',
    hitWeights: [0.09, 0.11, 0.12, 0.14, 0.15, 0.17, 0.22],
    dndDamageType: 'slashing',
    palette: PALETTE_CRIMSON_BLOOD,
  },
  perseo: {
    heroId: 'perseo',
    heroName: 'Perseo',
    servantClass: 'ASSASSIN',
    npType: 'QUICK',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Cero Absoluto: Tormenta Glacial',
    epithet: 'Ventisca de Cristal',
    chant: '«Cada corte sella tu sangre en hielo... ¡A la quinta carga, todo estalla!»',
    choreography: 'glacial_zero_vortex',
    cutinStyle: 'beast_quake',
    stageLayout: 'encircle',
    hitWeights: [0.10, 0.12, 0.15, 0.17, 0.20, 0.26],
    dndDamageType: 'cold',
    palette: PALETTE_GLACIAL_ICE,
  },
  mongraal: {
    heroId: 'mongraal',
    heroName: 'Mongraal',
    servantClass: 'ARCHER',
    npType: 'BUSTER',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Descarga Final de Plomo Pesado',
    epithet: 'Calibre de Ejecución',
    chant: '«Muerto uno, muerto dos... ¡Recibe el tambor entero a quemarropa!»',
    choreography: 'heavy_lead_barrage',
    cutinStyle: 'horizontal_scope',
    stageLayout: 'left_strike',
    hitWeights: [0.10, 0.12, 0.14, 0.16, 0.18, 0.30],
    dndDamageType: 'piercing',
    palette: PALETTE_BALLISTIC_LEAD,
  },
  lymeir: {
    heroId: 'lymeir',
    heroName: 'Lymeir',
    servantClass: 'CASTER',
    npType: 'ARTS',
    npClassification: 'ANTI-EJÉRCITO',
    trueName: 'Juicio del Farol Astral',
    epithet: 'Grimorio de Tres Gemas',
    chant: '«Tres gemas despiertan el sello antiguo... ¡Que la llama del farol dicte sentencia!»',
    choreography: 'astral_cataclysm',
    cutinStyle: 'vertical_pillar',
    stageLayout: 'sky_descent',
    hitWeights: [0.12, 0.16, 0.20, 0.24, 0.28],
    dndDamageType: 'force',
    palette: PALETTE_ARLEM_TURQUOISE_GOLD,
  },
};

export function resolveFgoCanonicalHeroId(heroId: string): string {
  return CANONICAL_NP_ALIAS[heroId] ?? heroId;
}

export function getFgoNoblePhantasmConfig(
  heroId: string,
  fallbackName?: string
): FgoNoblePhantasmConfig {
  const canonicalId = resolveFgoCanonicalHeroId(heroId);
  const exact = FGO_NOBLE_PHANTASMS[canonicalId];
  if (exact) return exact;

  return {
    ...FGO_NOBLE_PHANTASMS.magordito,
    heroId: canonicalId,
    heroName: fallbackName || 'Héroe',
  };
}

export function getFgoHeroUltimateArt(heroId: string, fallbackArtUrl: string): string {
  const canonicalId = resolveFgoCanonicalHeroId(heroId);
  return HERO_ULTIMATE_ART[canonicalId] || fallbackArtUrl;
}

export function isFgoHeroLevitating(heroId: string): boolean {
  const canonicalId = resolveFgoCanonicalHeroId(heroId);
  return HERO_ULTIMATE_LEVITATING.has(canonicalId);
}

export function splitDamageIntoHits(totalDamage: number, weights: number[]): number[] {
  const safeTotal = Math.max(1, Math.round(totalDamage));
  const safeWeights = weights.length > 0 ? weights : [0.15, 0.18, 0.2, 0.22, 0.25];
  const weightSum = safeWeights.reduce((acc, w) => acc + w, 0) || 1;
  const hits: number[] = [];
  let allocated = 0;

  for (let i = 0; i < safeWeights.length; i += 1) {
    if (i === safeWeights.length - 1) {
      hits.push(Math.max(1, safeTotal - allocated));
    } else {
      const part = Math.max(1, Math.round((safeTotal * safeWeights[i]) / weightSum));
      hits.push(part);
      allocated += part;
    }
  }

  return hits;
}
