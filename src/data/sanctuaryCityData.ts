import { safeGetJSON, safeStorage } from '../utils/storage';

export type SanctuaryMapZone = 'surface' | 'gilimmerstone' | 'cryovain' | 'nordic' | 'coast';

export type SanctuaryBuildingId =
  | 'castillo'
  | 'taberna'
  | 'herreria'
  | 'sede_orden'
  | 'mina_minerales'
  | 'puesto_tala'
  | 'granja'
  | 'cuartel'
  | 'residencia'
  | 'almacen_oro'
  | 'fuente_hielo'
  | 'estatua_dragon'
  | 'gran_forja_enana'
  | 'mina_plata_profunda'
  | 'fundicion_runica'
  | 'cerveceria_enana'
  | 'mazmorra_midas';

export type SanctuaryBuildingCategory = 'nucleo' | 'economia' | 'militar' | 'decoracion';

export type SanctuaryResourceType =
  | 'gold'
  | 'summonCrystals'
  | 'astralShards'
  | 'xpPotion'
  | 'ironIngot'
  | 'wood'
  | 'farmProduce';

export type FarmSpeciesId = 'gallinas' | 'ovejas' | 'cerdos' | 'vacas';

export interface FarmSpeciesDef {
  id: FarmSpeciesId;
  name: string;
  produceLabel: string;
  itemId: string;
  icon: string;
  emoji: string;
  unlockFarmLevel: number;
  unlockGoldCost: number;
  unlockWoodCost: number;
  goldBonusPerCollect: number;
  rateMultiplier: number;
}

export const FARM_SPECIES: Record<FarmSpeciesId, FarmSpeciesDef> = {
  gallinas: {
    id: 'gallinas',
    name: 'Gallinas Camperas',
    produceLabel: 'Huevos de Granja',
    itemId: 'ing_huevos_corral',
    icon: '/assets/items/ing_huevos_corral.webp',
    emoji: '🐔',
    unlockFarmLevel: 1,
    unlockGoldCost: 0,
    unlockWoodCost: 0,
    goldBonusPerCollect: 35,
    rateMultiplier: 1.0,
  },
  ovejas: {
    id: 'ovejas',
    name: 'Ovejas Lanudas',
    produceLabel: 'Leche y Lana',
    itemId: 'ing_leche_fresca',
    icon: '/assets/items/ing_leche_fresca.webp',
    emoji: '🐑',
    unlockFarmLevel: 1,
    unlockGoldCost: 320,
    unlockWoodCost: 15,
    goldBonusPerCollect: 75,
    rateMultiplier: 1.2,
  },
  cerdos: {
    id: 'cerdos',
    name: 'Cerdos del Bosque',
    produceLabel: 'Carne Roja',
    itemId: 'ing_carne_roja',
    icon: '/assets/items/ing_carne_roja.webp',
    emoji: '🐷',
    unlockFarmLevel: 2,
    unlockGoldCost: 580,
    unlockWoodCost: 25,
    goldBonusPerCollect: 95,
    rateMultiplier: 1.35,
  },
  vacas: {
    id: 'vacas',
    name: 'Vacas Lecheras',
    produceLabel: 'Leche Fresca',
    itemId: 'ing_leche_fresca',
    icon: '/assets/items/ing_leche_fresca.webp',
    emoji: '🐮',
    unlockFarmLevel: 3,
    unlockGoldCost: 920,
    unlockWoodCost: 35,
    goldBonusPerCollect: 140,
    rateMultiplier: 1.55,
  },
};

export const FARM_SPECIES_ORDER: readonly FarmSpeciesId[] = [
  'gallinas',
  'ovejas',
  'cerdos',
  'vacas',
];

export interface SanctuaryPlotDef {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  size: 'sm' | 'md' | 'lg';
  unlockHallLevel: number;
  isCentralPlaza?: boolean;
  defaultBuildingId?: SanctuaryBuildingId | null;
  /** Which side the plot opens towards (road/plaza) so buildings orient naturally */
  facing?: 'left' | 'right' | 'center';
  /** Isometric quadrant the entrance/road faces: sw (bottom-left), se (bottom-right), ne (top-right), nw (top-left) */
  roadDir?: 'sw' | 'se' | 'ne' | 'nw' | 'center';
  /** Subtle isometric terrain tilt in degrees so the building base matches plot borders */
  tiltDeg?: number;
  /** Per-plot perspective scale multiplier so buildings fit neatly inside stone borders */
  plotScale?: number;
  /** Default 3D yaw rotation (deg) matching the plot road/plaza angle */
  defaultRotationDeg?: number;
  /** Map zone this plot belongs to (defaults to 'surface') */
  zone?: SanctuaryMapZone;
}

export interface SanctuaryProductionDef {
  resource: SanctuaryResourceType;
  label: string;
  icon: string;
  /** Units generated per minute per level (index 0 = level 1) */
  perMinuteByLevel: number[];
  /** Maximum storable units before needing collection per level */
  capByLevel: number[];
  /** Minimum stored units needed before collector bubble shows */
  minCollect: number;
}

export interface SanctuaryBuildingDef {
  id: SanctuaryBuildingId;
  name: string;
  shortName: string;
  category: SanctuaryBuildingCategory;
  description: string;
  maxLevel: number;
  maxCount: number;
  /** Map zones where this building can be constructed (defaults to ['surface']) */
  allowedZones?: SanctuaryMapZone[];
  /** Optional navigation tab inside the app */
  routeTab?: 'quest' | 'tavern' | 'forge' | 'farm' | 'order' | 'heroes' | 'patrol' | 'shop' | 'midas';
  routeLabel?: string;
  /** Image asset path (white-bg generated isometric building or clean webp) or inline isometric SVG id */
  spriteSrc?: string;
  /** Optional variant with entrance facing bottom-right (SE) */
  seSpriteSrc?: string;
  /** Optional variant with entrance facing top-right (NE, mirrored for NW) */
  backSpriteSrc?: string;
  isCutoutSprite?: boolean;
  svgVariant?: 'sede_orden' | 'residencia' | 'almacen_oro' | 'fuente_hielo';
  /** Base scale multiplier on plot */
  spriteScale?: number;
  /** Direction the building facade naturally faces in its source art */
  nativeFacing?: 'left' | 'right' | 'center';
  /** Required Citadel level to construct or upgrade to level L (index L-1) */
  requiredHallByLevel: number[];
  /** Gold cost to construct (index 0) or upgrade to level L (index L-1) */
  goldCostByLevel: number[];
  /** Optional explicit wood cost per level */
  woodCostByLevel?: number[];
  /** Optional explicit stone/mineral cost per level */
  stoneCostByLevel?: number[];
  /** Build / upgrade duration in seconds for level L (index L-1) */
  buildSecondsByLevel: number[];
  /** Population added (positive) or consumed by level */
  populationByLevel: number[];
  /** Valor / Defense power contribution by level */
  valorByLevel: number[];
  /** Optional resource generation */
  production?: SanctuaryProductionDef;
}

export interface PlacedBuildingState {
  instanceId: string;
  buildingId: SanctuaryBuildingId;
  plotId: string;
  level: number;
  lastCollectedAt: number;
  /** Active build or upgrade completion timestamp (ms). Null/undefined when idle */
  constructionEndsAt?: number | null;
  /** Target level being constructed (1 for new build, level + 1 for upgrade) */
  targetLevel?: number | null;
  /** Custom 3D rotation angle in degrees (0-360) */
  rotationDeg?: number;
  /** Farm-only: unlocked animal species (starts with 1: gallinas) */
  farmUnlockedSpecies?: FarmSpeciesId[];
  /** Farm-only: currently active animal species */
  farmActiveSpecies?: FarmSpeciesId;
}

export interface SanctuaryMaterials {
  wood: number;
  stone: number;
}

export type SanctuaryWorldEventType = 'bandit_wagon' | 'orc_camp' | 'lost_caravan';

export interface SanctuaryWorldEventDef {
  type: SanctuaryWorldEventType;
  title: string;
  shortLabel: string;
  description: string;
  spriteSrc: string;
  isCutoutSprite: boolean;
  missionId?: string;
  missionLabel?: string;
  quickActionLabel: string;
  quickReward: { gold: number; wood: number; stone: number };
  badgeColor: string;
}

export interface SanctuaryWorldEventState {
  id: string;
  type: SanctuaryWorldEventType;
  spotId: string;
  spotLabel: string;
  xPct: number;
  yPct: number;
  spawnedAt: number;
  expiresAt: number;
}

export interface SanctuaryCityState {
  buildings: PlacedBuildingState[];
  materials: SanctuaryMaterials;
  lastVisitedAt: number;
  heroGreetingClaimedAt: Record<string, number>;
  activeWorldEvent?: SanctuaryWorldEventState | null;
  lastWorldEventAt?: number;
  conqueredOutposts?: string[];
}

export const SANCTUARY_WORLD_EVENTS: Record<SanctuaryWorldEventType, SanctuaryWorldEventDef> = {
  bandit_wagon: {
    type: 'bandit_wagon',
    title: 'Carreta Asaltada por Bandidos',
    shortLabel: 'Bandidos',
    description:
      'Una carreta mercante ha quedado volcada en el camino tras una emboscada de bandidos. Envía a tus héroes a combatirlos o manda a la guardia a despejar la ruta.',
    spriteSrc: '/src/assets/images/santuario_evt_bandit_wagon.jpg?v=gen2',
    isCutoutSprite: true,
    missionId: 'm2_robo',
    missionLabel: 'Combatir Bandidos',
    quickActionLabel: 'Enviar Guardia (Despejar)',
    quickReward: { gold: 220, wood: 12, stone: 6 },
    badgeColor: '#DC2626',
  },
  orc_camp: {
    type: 'orc_camp',
    title: 'Incursión de Orcos en el Bosque',
    shortLabel: 'Orcos',
    description:
      'Exploradores orcos han levantado una empalizada junto al sendero del bosque. Expúlsalos en combate o envía refuerzos del Santuario.',
    spriteSrc: '/src/assets/images/santuario_evt_orc_camp.jpg',
    isCutoutSprite: true,
    missionId: 'm3_bosque',
    missionLabel: 'Combatir Orcos',
    quickActionLabel: 'Desalojar Empalizada',
    quickReward: { gold: 260, wood: 8, stone: 14 },
    badgeColor: '#B45309',
  },
  lost_caravan: {
    type: 'lost_caravan',
    title: 'Caravana Mercante Varada',
    shortLabel: 'Caravana',
    description:
      'Un trineo de suministros de Icespear quedó atascado en la nieve con madera y mineral. Ayúdales a despejar el paso para recibir parte de la carga.',
    spriteSrc: '/src/assets/images/santuario_evt_lost_caravan.jpg',
    isCutoutSprite: true,
    quickActionLabel: 'Escoltar y Recoger Carga',
    quickReward: { gold: 180, wood: 20, stone: 15 },
    badgeColor: '#0284C7',
  },
};

export const SANCTUARY_WORLD_EVENT_SPOTS: readonly {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
}[] = [
  { id: 'evt_road_west', label: 'Camino hacia Gilimmerstone', xPct: 37.5, yPct: 55.2 },
  { id: 'evt_road_sw', label: 'Sendero del Pinar Sur', xPct: 49.0, yPct: 77.2 },
  { id: 'evt_clearing_north', label: 'Claro del Norte', xPct: 51.5, yPct: 31.2 },
  { id: 'evt_road_east', label: 'Camino del Puente Este', xPct: 84.5, yPct: 48.0 },
  { id: 'evt_road_south', label: 'Cruce del Camino Sur', xPct: 67.5, yPct: 76.0 },
];

/**
 * Occasionally spawns a random road/forest event (~30% chance after 3 min cooldown).
 * Returns the same state when no spawn is needed so callers avoid unnecessary re-renders.
 */
export const maybeSpawnSanctuaryWorldEvent = (
  state: SanctuaryCityState,
  now: number
): SanctuaryCityState => {
  if (state.activeWorldEvent && state.activeWorldEvent.expiresAt > now) {
    return state;
  }
  const lastAt = state.lastWorldEventAt ?? 0;
  const cooldownMs = 180_000; // 3 minutes between events
  if (lastAt > 0 && now - lastAt < cooldownMs) {
    return state.activeWorldEvent ? { ...state, activeWorldEvent: null } : state;
  }
  // Occasional spawn roll (not every single time)
  const spawnChance = lastAt === 0 ? 0.45 : 0.3;
  if (Math.random() > spawnChance) {
    return {
      ...state,
      activeWorldEvent: null,
      lastWorldEventAt: now,
    };
  }
  const types: SanctuaryWorldEventType[] = ['bandit_wagon', 'orc_camp', 'lost_caravan'];
  const type = types[Math.floor(Math.random() * types.length)];
  const spot =
    SANCTUARY_WORLD_EVENT_SPOTS[Math.floor(Math.random() * SANCTUARY_WORLD_EVENT_SPOTS.length)];
  return {
    ...state,
    lastWorldEventAt: now,
    activeWorldEvent: {
      id: `evt_${type}_${now}`,
      type,
      spotId: spot.id,
      spotLabel: spot.label,
      xPct: spot.xPct,
      yPct: spot.yPct,
      spawnedAt: now,
      expiresAt: now + 240_000, // disappears after 4 minutes if ignored
    },
  };
};

export const SANCTUARY_TERRAIN_IMG = '/src/assets/images/santuario_iso_terrain_expanded_v2.jpg';
export const GILIMMERSTONE_TERRAIN_IMG = '/src/assets/images/santuario_gilimmerstone_underground.jpg';
export const CRYOVAIN_TUNDRA_IMG = '/src/assets/images/santuario_cryovain_tundra.jpg';
export const CRYOVAIN_SEA_SOUTH_IMG = '/src/assets/images/santuario_cryovain_sea_south.jpg';
export const NORDIC_VILLAGE_IMG = '/src/assets/images/santuario_aldea_nordica.jpg?v=aligned2';
export const NORDIC_SEA_SOUTH_IMG = '/src/assets/images/santuario_nordic_sea_south.jpg?v=puresea';
export const NORTH_COAST_IMG = '/src/assets/images/santuario_north_coast.jpg?v=moonhaven1';
export const NORTHEAST_HILLS_IMG = '/src/assets/images/santuario_northeast_hills.jpg?v=med1';
export const MOONHAVEN_CAP_WEST_IMG = '/src/assets/images/santuario_moonhaven_cap_west.jpg?v=cap1';
export const MOONHAVEN_CAP_EAST_IMG = '/src/assets/images/santuario_moonhaven_cap_east.jpg?v=cap1';
export const DESERT_NORTH_IMG = '/src/assets/images/santuario_desert_north.jpg?v=des1';
export const DESERT_RAVENHOLM_IMG = '/src/assets/images/santuario_desert_ravenholm.jpg?v=des1';
export const DESERT_OASIS_IMG = '/src/assets/images/santuario_desert_oasis.jpg?v=des3';
export const DESERT_SOUTH_COAST_IMG = '/src/assets/images/santuario_desert_south_coast.jpg?v=des1';
export const WORLD_MASTER_IMG = '/src/assets/images/santuario_world_master.jpg?v=master1';
export const FAR_NE_EDGE_IMG = '/src/assets/images/santuario_far_ne_edge.jpg?v=citadel1';

export interface CryovainOutpostDef {
  id: string;
  plotId: string;
  name: string;
  garrisonLabel: string;
  description: string;
  mobSprite: string;
  requiredValor: number;
  assaultGoldCost: number;
  missionId: string;
  reward: { gold: number; wood: number; stone: number };
}

export const CRYOVAIN_OUTPOSTS: readonly CryovainOutpostDef[] = [
  {
    id: 'outpost_kobold_tundra',
    plotId: 'tundra_fuerte_oeste',
    name: 'Avanzada Kobold de la Tundra',
    garrisonLabel: 'Kobolds de la Tundra',
    description:
      'Una empalizada helada custodiada por exploradores kobold al pie de los acantilados de Cryovain. Conquístala para levantar edificios del Santuario.',
    mobSprite: '/src/assets/images/santuario_mob_kobold.jpg',
    requiredValor: 600,
    assaultGoldCost: 450,
    missionId: 'm22_cryovain_final',
    reward: { gold: 320, wood: 20, stone: 25 },
  },
  {
    id: 'outpost_cult_coast',
    plotId: 'tundra_ciudadela_costa',
    name: 'Ciudadela del Culto Costero',
    garrisonLabel: 'Sectarios del Culto del Dragón',
    description:
      'Un fortín fortificado junto al Mar Helado donde los sectarios del Culto del Dragón preparan tributos para Cryovain.',
    mobSprite: '/src/assets/images/santuario_mob_cultist.jpg',
    requiredValor: 900,
    assaultGoldCost: 750,
    missionId: 'm22_cryovain_final',
    reward: { gold: 480, wood: 15, stone: 35 },
  },
  {
    id: 'outpost_half_dragon_glacier',
    plotId: 'tundra_bastion_glaciar',
    name: 'Bastión del Glaciar Blanco',
    garrisonLabel: 'Half-Dragon Blanco',
    description:
      'La última plaza fuerte antes de la guarida de Cryovain, defendida por un campeón Half-Dragon Blanco y su guardia dracónica.',
    mobSprite: '/src/assets/images/santuario_mob_half_dragon.jpg',
    requiredValor: 1250,
    assaultGoldCost: 1100,
    missionId: 'm22_cryovain_final',
    reward: { gold: 700, wood: 25, stone: 50 },
  },
];

export interface CryovainRoamingMobDef {
  id: string;
  name: string;
  factionLabel: string;
  description: string;
  spriteSrc: string;
  xPct: number;
  yPct: number;
  missionId: string;
  skirmishGoldCost: number;
  reward: { gold: number; stone: number };
}

export const CRYOVAIN_ROAMING_MOBS: readonly CryovainRoamingMobDef[] = [
  {
    id: 'mob_kobold_1',
    name: 'Patrulla Kobold',
    factionLabel: 'Kobolds',
    description: 'Saquedores kobold vigilando el paso occidental de la tundra helada.',
    spriteSrc: '/src/assets/images/santuario_mob_kobold.jpg',
    xPct: 33.0,
    yPct: 40.0,
    missionId: 'm22_cryovain_final',
    skirmishGoldCost: 140,
    reward: { gold: 220, stone: 12 },
  },
  {
    id: 'mob_cultist_1',
    name: 'Sectario del Culto del Dragón',
    factionLabel: 'Culto del Dragón',
    description: 'Fanático dracónico patrullando los caminos costeros junto al Mar Helado.',
    spriteSrc: '/src/assets/images/santuario_mob_cultist.jpg',
    xPct: 62.0,
    yPct: 54.0,
    missionId: 'm22_cryovain_final',
    skirmishGoldCost: 220,
    reward: { gold: 340, stone: 18 },
  },
  {
    id: 'mob_half_dragon_1',
    name: 'Vanguardia Half-Dragon',
    factionLabel: 'Half-Dragon Blanco',
    description: 'Guerrero de sangre dracónica que custodia la subida hacia la montaña de Cryovain.',
    spriteSrc: '/src/assets/images/santuario_mob_half_dragon.jpg',
    xPct: 40.0,
    yPct: 76.0,
    missionId: 'm22_cryovain_final',
    skirmishGoldCost: 350,
    reward: { gold: 520, stone: 28 },
  },
  {
    id: 'mob_kobold_2',
    name: 'Escaramuzadores Kobold',
    factionLabel: 'Kobolds',
    description: 'Un grupo de kobolds merodeando cerca del glaciar meridional.',
    spriteSrc: '/src/assets/images/santuario_mob_kobold.jpg',
    xPct: 26.0,
    yPct: 72.0,
    missionId: 'm22_cryovain_final',
    skirmishGoldCost: 140,
    reward: { gold: 210, stone: 10 },
  },
];

export const SANCTUARY_TERRAIN_TIERS: Record<number, { img: string; title: string }> = {
  1: { img: '/src/assets/images/santuario_iso_terrain_expanded_v2.jpg', title: 'Aldea de Icespear' },
  2: { img: '/src/assets/images/santuario_iso_terrain_tier2.jpg?v=gen2', title: 'Pueblo de Icespear' },
  3: { img: '/src/assets/images/santuario_iso_terrain_tier3.jpg?v=gen2', title: 'Ciudad Pequeña' },
  4: { img: '/src/assets/images/santuario_iso_terrain_tier4.jpg?v=gen2', title: 'Ciudad Mediana' },
  5: { img: '/src/assets/images/santuario_iso_terrain_tier5.jpg?v=gen2', title: 'Capital de Icespear' },
};

export const getSurfaceTerrainForLevel = (hallLevel: number): { img: string; title: string } => {
  const clamped = Math.max(1, Math.min(5, Math.floor(hallLevel)));
  return SANCTUARY_TERRAIN_TIERS[clamped] || SANCTUARY_TERRAIN_TIERS[1];
};

export const isBuildingUpgradedVisual = (
  buildingId: SanctuaryBuildingId,
  level: number
): boolean => {
  const def = SANCTUARY_BUILDINGS[buildingId];
  if (!def) return false;
  if (def.maxLevel <= 1) return false;
  return def.maxLevel <= 3 ? level >= 2 : level >= 3;
};

export const SANCTUARY_RESOURCE_META: Record<
  SanctuaryResourceType,
  { name: string; short: string; icon: string; badgeBg: string; borderColor: string; textColor: string }
> = {
  gold: {
    name: 'Monedas de Oro',
    short: 'Oro',
    icon: '/assets/items/moneda_de_moonhaven.webp',
    badgeBg: 'from-[#FDE68A] via-[#E5A93B] to-[#92400E]',
    borderColor: '#451A03',
    textColor: '#240F04',
  },
  summonCrystals: {
    name: 'Fragmentos Astrales',
    short: 'Frag.',
    icon: '/assets/items/fragmento_astral.webp',
    badgeBg: 'from-[#A5F3FC] via-[#06B6D4] to-[#0E7490]',
    borderColor: '#083344',
    textColor: '#ECFEFF',
  },
  astralShards: {
    name: 'Cristales del Recuerdo',
    short: 'Crist.',
    icon: '/assets/items/gema_del_recuerdo.webp',
    badgeBg: 'from-[#BFDBFE] via-[#3B82F6] to-[#1E3A8A]',
    borderColor: '#172554',
    textColor: '#EFF6FF',
  },
  xpPotion: {
    name: 'Poción de EXP',
    short: 'EXP',
    icon: '/assets/items/pocion_exp_2.webp',
    badgeBg: 'from-[#DDD6FE] via-[#8B5CF6] to-[#4C1D95]',
    borderColor: '#2E1065',
    textColor: '#F5F3FF',
  },
  ironIngot: {
    name: 'Mineral y Lingotes',
    short: 'Mineral',
    icon: '/assets/items/LINGOTE ACERO.webp',
    badgeBg: 'from-[#E2E8F0] via-[#94A3B8] to-[#475569]',
    borderColor: '#1E293B',
    textColor: '#F8FAFC',
  },
  wood: {
    name: 'Madera de Pino',
    short: 'Madera',
    icon: '/assets/items/madera_santuario_icon.webp',
    badgeBg: 'from-[#FDE68A] via-[#B45309] to-[#78350F]',
    borderColor: '#451A03',
    textColor: '#FEF3C7',
  },
  farmProduce: {
    name: 'Productos de Granja',
    short: 'Granja',
    icon: '/assets/items/ing_huevos_corral.webp',
    badgeBg: 'from-[#FEF08A] via-[#D97706] to-[#92400E]',
    borderColor: '#451A03',
    textColor: '#FEF3C7',
  },
};

export const SANCTUARY_PLOTS: readonly SanctuaryPlotDef[] = [
  // === NÚCLEO CENTRAL DE LA ALDEA ===
  {
    id: 'plaza_central',
    label: 'Plaza Central',
    xPct: 68.2,
    yPct: 51.5,
    size: 'lg',
    unlockHallLevel: 1,
    isCentralPlaza: true,
    defaultBuildingId: 'castillo',
    facing: 'center',
    roadDir: 'center',
    tiltDeg: 0,
  },
  {
    id: 'norte_central',
    label: 'Terraza Norte',
    xPct: 67.8,
    yPct: 37.8,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: 'sede_orden',
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: 0,
  },
  {
    id: 'oeste_superior',
    label: 'Parcela Oeste Alta',
    xPct: 56.2,
    yPct: 46.5,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: 'herreria',
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 2,
  },
  {
    id: 'este_superior',
    label: 'Parcela Este Alta',
    xPct: 79.9,
    yPct: 47.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: 'taberna',
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
  },
  {
    id: 'oeste_inferior',
    label: 'Cantera Oeste',
    xPct: 55.9,
    yPct: 58.2,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: 'mina_minerales',
    facing: 'right',
    roadDir: 'se',
    tiltDeg: -2,
  },
  {
    id: 'suroeste',
    label: 'Puesto Suroeste',
    xPct: 63.4,
    yPct: 66.8,
    size: 'sm',
    unlockHallLevel: 1,
    defaultBuildingId: 'cuartel',
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: -3,
  },
  {
    id: 'sureste',
    label: 'Solar Sureste',
    xPct: 72.3,
    yPct: 66.8,
    size: 'sm',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 3,
  },
  {
    id: 'este_doble',
    label: 'Explanada Este',
    xPct: 81.2,
    yPct: 58.8,
    size: 'md',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
  },
  {
    id: 'noroeste',
    label: 'Claro Noroeste',
    xPct: 62.1,
    yPct: 39.2,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 3,
  },
  {
    id: 'noreste',
    label: 'Claro Noreste',
    xPct: 73.4,
    yPct: 39.2,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -3,
  },

  // === EN EL BOSQUE (NOROESTE / NORTE / OESTE) ===
  {
    id: 'bosque_noroeste',
    label: 'Claro del Pinar Alto',
    xPct: 45.7,
    yPct: 24.5,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 3,
  },
  {
    id: 'bosque_norte',
    label: 'Claro del Bosque Norte',
    xPct: 55.6,
    yPct: 26.8,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
  },
  {
    id: 'bosque_oeste',
    label: 'Claro del Bosque Oeste',
    xPct: 44.9,
    yPct: 36.2,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 2,
  },

  // === EXPANSIÓN DEL SENDERO OESTE (RUMBO A GILIMMERSTONE) ===
  {
    id: 'bosque_gilimmerstone_norte',
    label: 'Sendero de Gilimmerstone Norte',
    xPct: 26.3,
    yPct: 45.6,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
  },
  {
    id: 'gilimmerstone_antesala',
    label: 'Antesala de Gilimmerstone',
    xPct: 15.8,
    yPct: 56.5,
    size: 'md',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: 2,
  },
  {
    id: 'bosque_cruce_oeste',
    label: 'Cruce del Bosque Oeste',
    xPct: 27.1,
    yPct: 63.5,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
  },
  {
    id: 'bosque_suroeste_profundo',
    label: 'Claro Suroeste Profundo',
    xPct: 18.7,
    yPct: 72.5,
    size: 'sm',
    unlockHallLevel: 4,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: -2,
  },

  // === MÁS ALLÁ DEL RÍO (ORILLA ORIENTAL) ===
  {
    id: 'rio_cascada',
    label: 'Pradera de la Cascada',
    xPct: 82.3,
    yPct: 26.5,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
    plotScale: 0.92,
  },
  {
    id: 'meseta_cascada',
    label: 'Mirador de la Cascada',
    xPct: 75.7,
    yPct: 16.5,
    size: 'sm',
    unlockHallLevel: 4,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: -2,
    plotScale: 0.72,
  },
  {
    id: 'rio_camino_este',
    label: 'Cruce Más Allá del Río',
    xPct: 93.1,
    yPct: 32.5,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -3,
  },
  {
    id: 'rio_ribera_sur',
    label: 'Ribera Oriental',
    xPct: 93.3,
    yPct: 44.2,
    size: 'sm',
    unlockHallLevel: 4,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
  },

  // === EN LOS CAMINOS (SUROESTE / SUR / SURESTE) ===
  {
    id: 'camino_suroeste',
    label: 'Puesto del Camino Oeste',
    xPct: 45.4,
    yPct: 72.8,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: -3,
  },
  {
    id: 'camino_sur',
    label: 'Cruce del Camino Sur',
    xPct: 57.5,
    yPct: 81.8,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'nw',
    tiltDeg: 2,
  },
  {
    id: 'camino_sureste',
    label: 'Atalaya del Camino Este',
    xPct: 78.0,
    yPct: 83.2,
    size: 'sm',
    unlockHallLevel: 4,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 3,
  },
];

export const GILIMMERSTONE_PLOTS: readonly SanctuaryPlotDef[] = [
  {
    id: 'gil_plaza_central',
    label: 'Gran Salón de la Forja',
    xPct: 49.8,
    yPct: 54.5,
    size: 'lg',
    unlockHallLevel: 1,
    isCentralPlaza: true,
    defaultBuildingId: 'gran_forja_enana',
    facing: 'center',
    roadDir: 'center',
    tiltDeg: 0,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_terraza_izq',
    label: 'Terraza del Portón Alto',
    xPct: 15.0,
    yPct: 36.3,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 2,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_terraza_der',
    label: 'Galería de Cristales',
    xPct: 28.9,
    yPct: 28.1,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_plaza_oeste',
    label: 'Ala Oeste del Salón',
    xPct: 29.4,
    yPct: 56.1,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 1,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_plaza_este',
    label: 'Ala Este del Salón',
    xPct: 70.6,
    yPct: 55.7,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: -1,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_plaza_sur',
    label: 'Atrio Sur de la Forja',
    xPct: 50.2,
    yPct: 70.6,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: 0,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_avenida_izq',
    label: 'Calzada de los Pilares',
    xPct: 14.7,
    yPct: 68.3,
    size: 'sm',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: 2,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_avenida_sur',
    label: 'Recodo de la Veta',
    xPct: 31.1,
    yPct: 82.4,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: -2,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_puente_norte',
    label: 'Cámara del Puente Norte',
    xPct: 72.0,
    yPct: 28.9,
    size: 'md',
    unlockHallLevel: 2,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
    zone: 'gilimmerstone',
  },
  {
    id: 'gil_ribera_sur',
    label: 'Cámara de las Aguas Profundas',
    xPct: 80.5,
    yPct: 86.0,
    size: 'sm',
    unlockHallLevel: 3,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
    zone: 'gilimmerstone',
  },
];

export const CRYOVAIN_PLOTS: readonly SanctuaryPlotDef[] = [
  {
    id: 'tundra_fuerte_oeste',
    label: 'Avanzada Kobold de la Tundra',
    xPct: 16.5,
    yPct: 47.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 3,
    zone: 'cryovain',
  },
  {
    id: 'tundra_ciudadela_costa',
    label: 'Ciudadela del Culto Costero',
    xPct: 82.0,
    yPct: 45.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -3,
    zone: 'cryovain',
  },
  {
    id: 'tundra_bastion_glaciar',
    label: 'Bastión del Glaciar Blanco',
    xPct: 57.5,
    yPct: 78.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
    zone: 'cryovain',
  },
];

export const NORDIC_PLOTS: readonly SanctuaryPlotDef[] = [
  {
    id: 'nordic_claro_norte',
    label: 'Claro Tribal Norte',
    xPct: 51.5,
    yPct: 55.8,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'se',
    tiltDeg: 2,
    zone: 'nordic',
  },
  {
    id: 'nordic_claro_este',
    label: 'Solar del Sendero',
    xPct: 67.5,
    yPct: 63.4,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: -2,
    zone: 'nordic',
  },
  {
    id: 'nordic_claro_sur',
    label: 'Plaza de la Empalizada',
    xPct: 40.5,
    yPct: 81.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: 1,
    zone: 'nordic',
  },
];

export const COAST_PLOTS: readonly SanctuaryPlotDef[] = [
  {
    id: 'coast_claro_oeste',
    label: 'Acantilado Occidental',
    xPct: 47.5,
    yPct: 25.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'se',
    tiltDeg: 2,
    zone: 'coast',
  },
  {
    id: 'coast_bahia_sur',
    label: 'Pradera del Puerto',
    xPct: 68.5,
    yPct: 28.0,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
    zone: 'coast',
  },
  {
    id: 'coast_puerto_norte',
    label: 'Cruce de la Costa',
    xPct: 70.0,
    yPct: 46.5,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 1,
    zone: 'coast',
  },
  {
    id: 'coast_norte_far',
    label: 'Mirador del Norte',
    xPct: 59.5,
    yPct: 62.5,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'right',
    roadDir: 'ne',
    tiltDeg: -1,
    zone: 'coast',
  },
  {
    id: 'coast_vinedo_este',
    label: 'Solar del Viñedo',
    xPct: 76.5,
    yPct: 62.5,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'sw',
    tiltDeg: -2,
    zone: 'coast',
  },
  {
    id: 'coast_colina_este',
    label: 'Colina del Este',
    xPct: 94.0,
    yPct: 40.5,
    size: 'md',
    unlockHallLevel: 1,
    defaultBuildingId: null,
    facing: 'left',
    roadDir: 'nw',
    tiltDeg: 2,
    zone: 'coast',
  },
];

export const ALL_SANCTUARY_PLOTS: readonly SanctuaryPlotDef[] = [
  ...SANCTUARY_PLOTS,
  ...GILIMMERSTONE_PLOTS,
  ...CRYOVAIN_PLOTS,
  ...NORDIC_PLOTS,
  ...COAST_PLOTS,
];

export const getPlotsForZone = (zone: SanctuaryMapZone): readonly SanctuaryPlotDef[] => {
  if (zone === 'gilimmerstone') return GILIMMERSTONE_PLOTS;
  if (zone === 'cryovain') return CRYOVAIN_PLOTS;
  if (zone === 'nordic') return NORDIC_PLOTS;
  if (zone === 'coast') return COAST_PLOTS;
  return SANCTUARY_PLOTS;
};

export const SANCTUARY_BUILDINGS: Record<SanctuaryBuildingId, SanctuaryBuildingDef> = {
  castillo: {
    id: 'castillo',
    name: 'Hoguera del Santuario',
    shortName: 'Hoguera',
    category: 'nucleo',
    description:
      'Corazón sagrado del Santuario. Avivar la Hoguera desbloquea nuevos solares en el bosque, los caminos y más allá del río, permite mejorar los edificios y da acceso al tablero de Misiones.',
    maxLevel: 5,
    maxCount: 1,
    routeTab: 'quest',
    routeLabel: 'Tablero de Misiones',
    spriteSrc: '/src/assets/images/santuario_bldg_hoguera.jpg',
    isCutoutSprite: true,
    spriteScale: 1.12,
    nativeFacing: 'center',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [0, 850, 2200, 4800, 9500],
    buildSecondsByLevel: [0, 8, 16, 26, 40],
    populationByLevel: [10, 18, 26, 36, 48],
    valorByLevel: [120, 210, 340, 500, 720],
    production: {
      resource: 'gold',
      label: 'Ofrenda de la Hoguera',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [24, 42, 68, 105, 160],
      capByLevel: [180, 350, 620, 1050, 1800],
      minCollect: 8,
    },
  },
  taberna: {
    id: 'taberna',
    name: 'Taberna de Icespear',
    shortName: 'Taberna',
    category: 'economia',
    description:
      'Posada principal de Arlem y Pepe Loux. Sirve hidromiel a los aventureros, recauda oro constante y abre la Taberna, la Cocina y la Barra de Cócteles.',
    maxLevel: 5,
    maxCount: 1,
    routeTab: 'tavern',
    routeLabel: 'Entrar a la Taberna',
    spriteSrc: '/src/assets/images/santuario_bldg_tavern_1796823360792.jpg',
    backSpriteSrc: '/src/assets/images/santuario_bldg_tavern_back.jpg',
    isCutoutSprite: true,
    spriteScale: 1.02,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [400, 650, 1450, 3100, 6200],
    buildSecondsByLevel: [4, 7, 14, 22, 34],
    populationByLevel: [4, 7, 11, 16, 22],
    valorByLevel: [35, 65, 110, 175, 260],
    production: {
      resource: 'gold',
      label: 'Recaudación de Hidromiel',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [28, 48, 78, 120, 185],
      capByLevel: [220, 420, 760, 1250, 2100],
      minCollect: 10,
    },
  },
  herreria: {
    id: 'herreria',
    name: 'Herrería de Acero Gélido',
    shortName: 'Herrería',
    category: 'militar',
    description:
      'Forja rúnica del Bastión donde se templan armas y corazas. Eleva el Valor bélico de la villa y abre el taller completo de Forja.',
    maxLevel: 5,
    maxCount: 1,
    routeTab: 'forge',
    routeLabel: 'Abrir Forja Rúnica',
    spriteSrc: '/src/assets/images/santuario_bldg_forge_1796823361691.jpg',
    backSpriteSrc: '/src/assets/images/santuario_bldg_forge_back.jpg',
    isCutoutSprite: true,
    spriteScale: 1.0,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [400, 700, 1550, 3400, 6600],
    buildSecondsByLevel: [4, 7, 14, 24, 34],
    populationByLevel: [3, 5, 8, 12, 16],
    valorByLevel: [75, 130, 215, 330, 480],
    production: {
      resource: 'astralShards',
      label: 'Cristales Templados',
      icon: '/assets/items/gema_del_recuerdo.webp',
      perMinuteByLevel: [2, 3.5, 5.5, 8.5, 13],
      capByLevel: [18, 32, 54, 90, 140],
      minCollect: 1,
    },
  },
  sede_orden: {
    id: 'sede_orden',
    name: 'Sede de la Orden',
    shortName: 'Sede Orden',
    category: 'militar',
    description:
      'Capítulo de caballeros y alianzas de Icespear. Coordina patrullas, fortalece el estandarte de guerra y da acceso directo a la Orden y Clanes.',
    maxLevel: 5,
    maxCount: 1,
    routeTab: 'order',
    routeLabel: 'Visitar la Orden',
    spriteSrc: '/src/assets/images/santuario_bldg_order_hq.jpg',
    backSpriteSrc: '/src/assets/images/santuario_bldg_order_hq_back.jpg',
    isCutoutSprite: true,
    spriteScale: 1.02,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [500, 750, 1650, 3500, 7000],
    buildSecondsByLevel: [5, 8, 15, 24, 35],
    populationByLevel: [5, 8, 12, 18, 24],
    valorByLevel: [95, 165, 260, 400, 580],
    production: {
      resource: 'summonCrystals',
      label: 'Tributo de la Orden',
      icon: '/assets/items/fragmento_astral.webp',
      perMinuteByLevel: [3, 5, 8, 12, 18],
      capByLevel: [25, 45, 75, 120, 190],
      minCollect: 1,
    },
  },
  mina_minerales: {
    id: 'mina_minerales',
    name: 'Mina de Minerales',
    shortName: 'Mina',
    category: 'economia',
    description:
      'Excavación en roca viva que extrae vetas de hierro, cobre, carbón y metales preciosos para abastecer la Herrería y el Santuario.',
    maxLevel: 5,
    maxCount: 4,
    routeTab: 'forge',
    routeLabel: 'Ir a la Herrería',
    spriteSrc: '/src/assets/images/santuario_bldg_mineral_mine.jpg',
    seSpriteSrc: '/src/assets/images/santuario_bldg_mineral_mine_se.jpg',
    isCutoutSprite: true,
    spriteScale: 0.98,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [450, 720, 1500, 3100, 5800],
    buildSecondsByLevel: [5, 8, 13, 20, 30],
    populationByLevel: [3, 5, 7, 10, 14],
    valorByLevel: [35, 65, 105, 160, 240],
    production: {
      resource: 'ironIngot',
      label: 'Veta de Minerales',
      icon: '/assets/items/LINGOTE ACERO.webp',
      perMinuteByLevel: [0.6, 1.0, 1.6, 2.4, 3.5],
      capByLevel: [6, 10, 16, 24, 36],
      minCollect: 1,
    },
  },
  puesto_tala: {
    id: 'puesto_tala',
    name: 'Puesto de Tala',
    shortName: 'Tala',
    category: 'economia',
    description:
      'Aserradero rústico del pinar. Corta y prepara troncos de madera de pino indispensables para construir y ampliar los edificios del Santuario.',
    maxLevel: 5,
    maxCount: 3,
    spriteSrc: '/src/assets/images/santuario_bldg_lumber_camp.jpg',
    isCutoutSprite: true,
    spriteScale: 0.98,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [280, 560, 1200, 2500, 4800],
    woodCostByLevel: [0, 14, 28, 50, 85],
    stoneCostByLevel: [10, 18, 30, 50, 80],
    buildSecondsByLevel: [4, 7, 12, 19, 28],
    populationByLevel: [3, 5, 8, 11, 15],
    valorByLevel: [25, 48, 80, 125, 185],
    production: {
      resource: 'wood',
      label: 'Madera de Pino',
      icon: '/assets/items/madera_santuario_icon.webp',
      perMinuteByLevel: [4, 7, 11, 16, 24],
      capByLevel: [36, 65, 110, 175, 260],
      minCollect: 2,
    },
  },
  granja: {
    id: 'granja',
    name: 'Granja del Santuario',
    shortName: 'Granja',
    category: 'economia',
    description:
      'Establo y corral ganadero. Empiezas criando gallinas y puedes añadir ovejas, cerdos o vacas para producir ingredientes de cocina y oro.',
    maxLevel: 5,
    maxCount: 3,
    routeTab: 'farm',
    routeLabel: 'Entrar a la Granja',
    spriteSrc: '/src/assets/images/santuario_bldg_farm.jpg',
    isCutoutSprite: true,
    spriteScale: 1.0,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [340, 660, 1400, 2900, 5400],
    woodCostByLevel: [18, 30, 50, 80, 125],
    stoneCostByLevel: [8, 16, 28, 45, 70],
    buildSecondsByLevel: [4, 7, 13, 21, 30],
    populationByLevel: [4, 7, 11, 16, 22],
    valorByLevel: [30, 55, 90, 140, 210],
    production: {
      resource: 'farmProduce',
      label: 'Cosecha de Corral',
      icon: '/assets/items/ing_huevos_corral.webp',
      perMinuteByLevel: [0.55, 0.9, 1.35, 1.95, 2.75],
      capByLevel: [5, 8, 12, 18, 26],
      minCollect: 1,
    },
  },
  cuartel: {
    id: 'cuartel',
    name: 'Cuartel de Vanguardia',
    shortName: 'Cuartel',
    category: 'militar',
    description:
      'Campo de entrenamiento y barracón táctico. Prepara frascos de experiencia para los héroes y refuerza la fuerza militar del Santuario.',
    maxLevel: 5,
    maxCount: 3,
    routeTab: 'heroes',
    routeLabel: 'Gestionar Héroes',
    spriteSrc: '/src/assets/images/santuario_bldg_barracks_1796823362999.jpg',
    backSpriteSrc: '/src/assets/images/santuario_bldg_barracks_back.jpg',
    isCutoutSprite: true,
    spriteScale: 0.98,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [480, 760, 1600, 3300, 6200],
    buildSecondsByLevel: [5, 8, 14, 22, 32],
    populationByLevel: [4, 7, 10, 15, 20],
    valorByLevel: [100, 175, 280, 420, 600],
    production: {
      resource: 'xpPotion',
      label: 'Poción de EXP',
      icon: '/assets/items/pocion_exp_2.webp',
      perMinuteByLevel: [0.45, 0.75, 1.15, 1.75, 2.5],
      capByLevel: [4, 7, 11, 16, 24],
      minCollect: 1,
    },
  },
  residencia: {
    id: 'residencia',
    name: 'Cabaña de Colonos',
    shortName: 'Residencia',
    category: 'economia',
    description:
      'Acogedora vivienda nórdica con chimenea encendida. Aumenta drásticamente la Población del Santuario y aporta impuestos diarios.',
    maxLevel: 5,
    maxCount: 6,
    svgVariant: 'residencia',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [300, 520, 1100, 2200, 4200],
    buildSecondsByLevel: [4, 6, 11, 18, 26],
    populationByLevel: [12, 20, 30, 42, 58],
    valorByLevel: [25, 45, 75, 115, 170],
    production: {
      resource: 'gold',
      label: 'Tasa Vecinal',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [18, 32, 52, 82, 125],
      capByLevel: [160, 300, 540, 900, 1500],
      minCollect: 8,
    },
  },
  almacen_oro: {
    id: 'almacen_oro',
    name: 'Cámara del Tesoro',
    shortName: 'Tesorería',
    category: 'economia',
    description:
      'Bóveda acorazada en roble y bronce imperial. Acumula grandes reservas de monedas de oro sin riesgo de saqueos.',
    maxLevel: 5,
    maxCount: 3,
    routeTab: 'shop',
    routeLabel: 'Ir a la Tienda',
    svgVariant: 'almacen_oro',
    requiredHallByLevel: [1, 2, 2, 3, 4],
    goldCostByLevel: [420, 680, 1400, 2900, 5400],
    buildSecondsByLevel: [5, 8, 12, 20, 28],
    populationByLevel: [2, 4, 6, 9, 12],
    valorByLevel: [40, 70, 115, 175, 250],
    production: {
      resource: 'gold',
      label: 'Interés de Bóveda',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [35, 62, 100, 155, 235],
      capByLevel: [320, 620, 1100, 1850, 3000],
      minCollect: 12,
    },
  },
  fuente_hielo: {
    id: 'fuente_hielo',
    name: 'Fuente Escarchada',
    shortName: 'Fuente',
    category: 'decoracion',
    description:
      'Ornamento monumental tallado en granito y cristal azul. Embellece la plaza, inspira a los ciudadanos y eleva la prosperidad del Bastión.',
    maxLevel: 3,
    maxCount: 4,
    svgVariant: 'fuente_hielo',
    requiredHallByLevel: [1, 2, 3],
    goldCostByLevel: [280, 620, 1350],
    buildSecondsByLevel: [3, 6, 12],
    populationByLevel: [6, 11, 18],
    valorByLevel: [85, 155, 260],
  },
  estatua_dragon: {
    id: 'estatua_dragon',
    name: 'Efigie del Guardián',
    shortName: 'Estatua',
    category: 'decoracion',
    description:
      'Monumento arcano erigido en honor a los antiguos protectores del reino. Irresistible imán de prestigio y moral para toda la guarnición.',
    maxLevel: 3,
    maxCount: 4,
    spriteSrc: '/assets/items/estatua_raxxar.webp',
    isCutoutSprite: false,
    spriteScale: 0.78,
    requiredHallByLevel: [1, 2, 3],
    goldCostByLevel: [360, 780, 1700],
    buildSecondsByLevel: [4, 7, 14],
    populationByLevel: [5, 9, 15],
    valorByLevel: [110, 200, 330],
    production: {
      resource: 'astralShards',
      label: 'Ofrenda del Santuario',
      icon: '/assets/items/gema_del_recuerdo.webp',
      perMinuteByLevel: [1.5, 2.8, 4.8],
      capByLevel: [14, 26, 45],
      minCollect: 1,
    },
    allowedZones: ['surface', 'gilimmerstone'],
  },
  gran_forja_enana: {
    id: 'gran_forja_enana',
    name: 'Gran Forja de Gilimmerstone',
    shortName: 'Gran Forja',
    category: 'nucleo',
    description:
      'Corazón ardiente del reino subterráneo enano. Su yunque ancestral desbloquea cámaras profundas y forja riqueza de plata pura.',
    maxLevel: 5,
    maxCount: 1,
    allowedZones: ['gilimmerstone'],
    routeTab: 'forge',
    routeLabel: 'Ir a la Forja',
    spriteSrc: '/src/assets/images/santuario_bldg_gran_forja.jpg',
    isCutoutSprite: true,
    spriteScale: 1.32,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [0, 950, 2200, 4800, 9200],
    buildSecondsByLevel: [1, 10, 18, 30, 45],
    populationByLevel: [14, 22, 32, 46, 65],
    valorByLevel: [180, 310, 480, 720, 1050],
    production: {
      resource: 'gold',
      label: 'Tributo de Plata Enana',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [55, 95, 150, 225, 340],
      capByLevel: [480, 900, 1550, 2400, 3600],
      minCollect: 15,
    },
  },
  mina_plata_profunda: {
    id: 'mina_plata_profunda',
    name: 'Mina de Plata Profunda',
    shortName: 'Mina Plata',
    category: 'economia',
    description:
      'Galería excavada en la roca madre de Gilimmerstone. Extrae lingotes de hierro y abundante mineral para ampliar la colonia.',
    maxLevel: 5,
    maxCount: 3,
    allowedZones: ['gilimmerstone'],
    spriteSrc: '/src/assets/images/santuario_bldg_mina_plata.jpg',
    isCutoutSprite: true,
    spriteScale: 1.18,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [420, 880, 1850, 3600, 6800],
    woodCostByLevel: [18, 32, 52, 85, 130],
    stoneCostByLevel: [10, 22, 42, 70, 110],
    buildSecondsByLevel: [5, 10, 16, 26, 38],
    populationByLevel: [4, 7, 11, 16, 22],
    valorByLevel: [45, 80, 130, 200, 290],
    production: {
      resource: 'ironIngot',
      label: 'Veta de Plata y Mineral',
      icon: '/assets/items/LINGOTE ACERO.webp',
      perMinuteByLevel: [0.55, 0.95, 1.45, 2.1, 3.0],
      capByLevel: [5, 9, 14, 21, 30],
      minCollect: 1,
    },
  },
  fundicion_runica: {
    id: 'fundicion_runica',
    name: 'Fundición Rúnica',
    shortName: 'Fundición',
    category: 'economia',
    description:
      'Taller arcano-enano alimentado por cristales subterráneos. Destila Cristales del Recuerdo y refuerza el poder del reino.',
    maxLevel: 5,
    maxCount: 2,
    allowedZones: ['gilimmerstone'],
    spriteSrc: '/src/assets/images/santuario_bldg_fundicion_runica.jpg',
    isCutoutSprite: true,
    spriteScale: 1.16,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 2, 2, 3, 4],
    goldCostByLevel: [520, 1100, 2300, 4400, 8200],
    buildSecondsByLevel: [6, 12, 20, 30, 42],
    populationByLevel: [5, 8, 12, 18, 25],
    valorByLevel: [75, 135, 215, 320, 460],
    production: {
      resource: 'astralShards',
      label: 'Cristales Rúnicos',
      icon: '/assets/items/gema_del_recuerdo.webp',
      perMinuteByLevel: [1.8, 3.0, 4.8, 7.2, 10.5],
      capByLevel: [16, 28, 46, 70, 105],
      minCollect: 1,
    },
  },
  cerveceria_enana: {
    id: 'cerveceria_enana',
    name: 'Cervecería del Yunque',
    shortName: 'Cervecería',
    category: 'economia',
    description:
      'Salón subterráneo donde los mineros celebran con hidromiel de caverna. Atrae colonos enanos y genera oro constante.',
    maxLevel: 5,
    maxCount: 2,
    allowedZones: ['gilimmerstone'],
    routeTab: 'tavern',
    routeLabel: 'Ir a la Taberna',
    spriteSrc: '/src/assets/images/santuario_bldg_cerveceria_enana.jpg',
    isCutoutSprite: true,
    spriteScale: 1.16,
    nativeFacing: 'left',
    requiredHallByLevel: [1, 1, 2, 3, 4],
    goldCostByLevel: [380, 820, 1700, 3400, 6200],
    buildSecondsByLevel: [5, 9, 15, 24, 34],
    populationByLevel: [10, 17, 26, 38, 54],
    valorByLevel: [40, 72, 115, 180, 265],
    production: {
      resource: 'gold',
      label: 'Hidromiel de Caverna',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      perMinuteByLevel: [42, 74, 120, 185, 275],
      capByLevel: [360, 680, 1200, 2000, 3200],
      minCollect: 12,
    },
  },
  mazmorra_midas: {
    id: 'mazmorra_midas',
    name: 'Mazmorra de Midas',
    shortName: 'Midas',
    category: 'militar',
    description:
      'Portal dorado hacia las cámaras del tesoro de Midas. No genera recursos pasivos, pero abre acceso directo a sus misiones y expediciones.',
    maxLevel: 1,
    maxCount: 1,
    allowedZones: ['surface', 'gilimmerstone'],
    routeTab: 'midas',
    routeLabel: 'Ir a Misiones de Midas',
    spriteSrc: '/src/assets/images/santuario_bldg_mazmorra_midas.jpg',
    isCutoutSprite: true,
    spriteScale: 1.18,
    nativeFacing: 'left',
    requiredHallByLevel: [1],
    goldCostByLevel: [480],
    woodCostByLevel: [16],
    stoneCostByLevel: [14],
    buildSecondsByLevel: [5],
    populationByLevel: [0],
    valorByLevel: [120],
  },
};

export const BUILDABLE_CATALOG_ORDER: readonly SanctuaryBuildingId[] = [
  'mina_plata_profunda',
  'fundicion_runica',
  'cerveceria_enana',
  'mazmorra_midas',
  'puesto_tala',
  'granja',
  'mina_minerales',
  'residencia',
  'almacen_oro',
  'cuartel',
  'fuente_hielo',
  'estatua_dragon',
  'taberna',
  'herreria',
  'sede_orden',
];

export const getBuildingLevelCosts = (
  buildingId: SanctuaryBuildingId,
  levelIdx: number
): { gold: number; wood: number; stone: number } => {
  const def = SANCTUARY_BUILDINGS[buildingId];
  const gold = def.goldCostByLevel[levelIdx] ?? 0;
  const wood =
    def.woodCostByLevel?.[levelIdx] ??
    (buildingId === 'puesto_tala' && levelIdx === 0 ? 0 : Math.max(8, Math.round(gold / 32)));
  const stone =
    def.stoneCostByLevel?.[levelIdx] ??
    (buildingId === 'mina_minerales' && levelIdx === 0 ? 0 : Math.max(6, Math.round(gold / 48)));
  return { gold, wood, stone };
};

const SANCTUARY_CITY_STORAGE_KEY = 'cdd_sanctuary_city_v1';

export const createInitialSanctuaryCityState = (): SanctuaryCityState => {
  const now = Date.now();
  // Seed initial resources slightly ready so the village immediately feels alive like Clash of Clans / Isekai Memories
  const initialBuildings: PlacedBuildingState[] = ALL_SANCTUARY_PLOTS.filter(
    (p) => p.defaultBuildingId
  ).map((plot, idx) => ({
    instanceId: `b_${plot.defaultBuildingId}_${idx}`,
    buildingId: plot.defaultBuildingId as SanctuaryBuildingId,
    plotId: plot.id,
    level: 1,
    // Start with ~2.5 minutes of accumulated yield ready to collect on first visit
    lastCollectedAt: now - 150_000,
    constructionEndsAt: null,
    targetLevel: null,
  }));

  return {
    buildings: initialBuildings,
    materials: { wood: 65, stone: 45 },
    lastVisitedAt: now,
    heroGreetingClaimedAt: {},
  };
};

export const loadSanctuaryCityState = (): SanctuaryCityState => {
  const saved = safeGetJSON<SanctuaryCityState | null>(SANCTUARY_CITY_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.buildings) || saved.buildings.length === 0) {
    const initial = createInitialSanctuaryCityState();
    saveSanctuaryCityState(initial);
    return initial;
  }

  // Ensure central HQ castillo always exists
  const hasCastle = saved.buildings.some((b) => b.buildingId === 'castillo');
  if (!hasCastle) {
    const initial = createInitialSanctuaryCityState();
    saveSanctuaryCityState(initial);
    return initial;
  }

  // Migrate legacy mina_astral to mina_minerales if present in saved state
  const migratedBuildings = saved.buildings.map((b) => {
    const nextB =
      (b.buildingId as string) === 'mina_astral'
        ? { ...b, buildingId: 'mina_minerales' as SanctuaryBuildingId }
        : b;
    if (nextB.buildingId === 'granja') {
      return {
        ...nextB,
        farmUnlockedSpecies:
          Array.isArray(nextB.farmUnlockedSpecies) && nextB.farmUnlockedSpecies.length > 0
            ? nextB.farmUnlockedSpecies
            : (['gallinas'] as FarmSpeciesId[]),
        farmActiveSpecies: nextB.farmActiveSpecies || ('gallinas' as FarmSpeciesId),
      };
    }
    return nextB;
  });

  // Ensure underground Gilimmerstone central Great Forge exists
  if (!migratedBuildings.some((b) => b.buildingId === 'gran_forja_enana')) {
    migratedBuildings.push({
      instanceId: 'b_gran_forja_enana_init',
      buildingId: 'gran_forja_enana',
      plotId: 'gil_plaza_central',
      level: 1,
      lastCollectedAt: Date.now() - 150_000,
      constructionEndsAt: null,
      targetLevel: null,
    });
  }

  const savedMats = saved.materials;
  const materials: SanctuaryMaterials = {
    wood: typeof savedMats?.wood === 'number' ? savedMats.wood : 65,
    stone: typeof savedMats?.stone === 'number' ? savedMats.stone : 45,
  };

  return {
    buildings: migratedBuildings,
    materials,
    lastVisitedAt: typeof saved.lastVisitedAt === 'number' ? saved.lastVisitedAt : Date.now(),
    heroGreetingClaimedAt: saved.heroGreetingClaimedAt || {},
    activeWorldEvent:
      saved.activeWorldEvent && saved.activeWorldEvent.expiresAt > Date.now()
        ? saved.activeWorldEvent
        : null,
    lastWorldEventAt: typeof saved.lastWorldEventAt === 'number' ? saved.lastWorldEventAt : 0,
    conqueredOutposts: Array.isArray(saved.conqueredOutposts) ? saved.conqueredOutposts : [],
  };
};

export const saveSanctuaryCityState = (state: SanctuaryCityState): void => {
  safeStorage.setItem(SANCTUARY_CITY_STORAGE_KEY, JSON.stringify(state));
};

export const getHallLevel = (buildings: PlacedBuildingState[]): number => {
  const hall = buildings.find((b) => b.buildingId === 'castillo');
  return hall ? Math.max(1, hall.level) : 1;
};

export const getUndergroundHubLevel = (buildings: PlacedBuildingState[]): number => {
  const hub = buildings.find((b) => b.buildingId === 'gran_forja_enana');
  return hub ? Math.max(1, hub.level) : 1;
};

export const isPlotUnlocked = (plot: SanctuaryPlotDef, hallLevel: number): boolean =>
  hallLevel >= plot.unlockHallLevel;

export const getDefaultPlotRotationDeg = (plot?: SanctuaryPlotDef | null): number => {
  if (!plot) return 0;
  if (typeof plot.defaultRotationDeg === 'number') return plot.defaultRotationDeg;
  if (plot.isCentralPlaza) return -45;
  // Angle from plot towards central plaza (50, 51.5)
  const dx = 50 - plot.xPct;
  const dy = 51.5 - plot.yPct;
  // In SanctuaryBuilding3D, rotationDeg = -45 faces +Y (down/south), 0 faces down-left, -90 faces down-right
  const angleToCenterDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  // Convert screen angle (0=right, 90=down, 180=left, -90=up) to model yaw
  return Math.round(45 - angleToCenterDeg);
};

export const computeAccumulatedYield = (
  placed: PlacedBuildingState,
  now: number
): { amount: number; cap: number; progressPct: number; isReady: boolean } => {
  const def = SANCTUARY_BUILDINGS[placed.buildingId];
  if (!def.production) {
    return { amount: 0, cap: 0, progressPct: 0, isReady: false };
  }
  const lvlIdx = Math.max(0, Math.min(def.maxLevel - 1, placed.level - 1));
  const perMin = def.production.perMinuteByLevel[lvlIdx] ?? 0;
  const cap = def.production.capByLevel[lvlIdx] ?? 0;
  const elapsedMs = Math.max(0, now - (placed.lastCollectedAt || now));
  // Cap offline catchup to 8 hours
  const clampedMin = Math.min(8 * 60, elapsedMs / 60_000);
  const rawAmount = Math.floor(clampedMin * perMin);
  const amount = Math.min(cap, Math.max(0, rawAmount));
  const progressPct = cap > 0 ? Math.min(100, Math.round((amount / cap) * 100)) : 0;
  return {
    amount,
    cap,
    progressPct,
    isReady: amount >= def.production.minCollect,
  };
};

export const computeSanctuaryTotals = (buildings: PlacedBuildingState[]) => {
  let population = 0;
  let valor = 0;
  let goldPerMin = 0;
  let crystalsPerMin = 0;

  for (const b of buildings) {
    const def = SANCTUARY_BUILDINGS[b.buildingId];
    if (!def) continue;
    const idx = Math.max(0, Math.min(def.maxLevel - 1, b.level - 1));
    population += def.populationByLevel[idx] ?? 0;
    valor += def.valorByLevel[idx] ?? 0;
    if (def.production?.resource === 'gold') {
      goldPerMin += def.production.perMinuteByLevel[idx] ?? 0;
    } else if (def.production?.resource === 'summonCrystals') {
      crystalsPerMin += def.production.perMinuteByLevel[idx] ?? 0;
    }
  }

  return {
    population,
    valor,
    goldPerMin,
    crystalsPerMin,
    // Combat/vanguard squad aura inspired by Isekai Memories city stat boost
    bonusAtk: Math.round(valor * 0.12),
    bonusHp: Math.round(population * 6 + valor * 0.45),
  };
};

export const formatCountdownSeconds = (totalSec: number): string => {
  const s = Math.max(0, Math.ceil(totalSec));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem.toString().padStart(2, '0')}s`;
};
