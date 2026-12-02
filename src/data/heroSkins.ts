import heroEquipArlemDiaz from '../assets/images/hero_equip_arlem_diaz.webp';
import heroLevelArlemDiaz from '../assets/images/hero_level_arlem_diaz.webp';
import heroAwakenArlemDiaz from '../assets/images/hero_awaken_arlem_diaz.webp';
import skinArlemMonjeArt from '../assets/images/skin_arlem_monje_art.webp';
import skinArlemMonjeEquip from '../assets/images/skin_arlem_monje_equip.webp';
import skinArlemMonjeLevel from '../assets/images/skin_arlem_monje_level.webp';
import skinArlemMonjeAwaken from '../assets/images/skin_arlem_monje_awaken.webp';
import skinArlemOrcoArt from '../assets/images/skin_arlem_orco_art.webp';
import skinArlemOrcoEquip from '../assets/images/skin_arlem_orco_equip.webp';
import skinArlemOrcoLevel from '../assets/images/skin_arlem_orco_level.webp';
import skinArlemOrcoAwaken from '../assets/images/skin_arlem_orco_awaken.webp';

import heroEquipEdacorn from '../assets/images/hero_equip_edacorn.webp';
import heroLevelEdacorn from '../assets/images/hero_level_edacorn.webp';
import heroAwakenEdacorn from '../assets/images/hero_awaken_edacorn.webp';

export type HeroSkinId = 'clasico' | 'monje' | 'orco' | 'dragon_blanco' | 'calavera' | 'escarlata';

export interface HeroSkinMaterial {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export interface HeroSkinCombatSprites {
  idle: string;
  attack: string;
  hurt: string;
  cast_balada?: string;
  cast_estocada?: string;
  cast_inspiracion?: string;
  cast_furtivo?: string;
  cast_contraataque?: string;
  cast_sigilo?: string;
}

export interface HeroSkinDefinition {
  id: HeroSkinId;
  name: string;
  shortName?: string;
  subtitle: string;
  title: string;
  description: string;
  bonus: string;
  statBoost?: {
    defensePct?: number;
    attackPct?: number;
  };
  ownedByDefault: boolean;
  /** Si es true, se desbloquea al ascender al héroe de rareza (R→SR o SR→SSR) */
  unlockedByEvolution?: boolean;
  art: string;
  equipArt: string;
  levelArt: string;
  awakenArt: string;
  portrait: string;
  combat: HeroSkinCombatSprites;
  materials: HeroSkinMaterial[];
}

export const EQUIPPED_SKINS_STORAGE_KEY = 'cdd_gacha_2_save_v1_equipped_skins';
export const UNLOCKED_SKINS_STORAGE_KEY = 'cdd_gacha_2_save_v1_unlocked_skins_v2';
export const LEGACY_UNLOCKED_SKINS_KEY = 'cdd_gacha_2_save_v1_unlocked_skins';

const SKIN_MATS = {
  libro: { id: 'mat_libro_sagrado', name: 'Libro Sagrado', icon: '/assets/heropage/skinmat_libro.webp' },
  arapos: { id: 'mat_arapos', name: 'Montón de Arapos', icon: '/assets/heropage/skinmat_arapos.webp' },
  hadas: { id: 'mat_polvo_hadas', name: 'Polvo de Hadas', icon: '/assets/heropage/skinmat_polvo_hadas.webp' },
  paquetes: { id: 'mat_paquetes_sospechosos', name: 'Paquetes Sospechosos', icon: '/assets/heropage/skinmat_paquetes.webp' },
  colmillos: { id: 'mat_colmillos', name: 'Colmillos Desgastados', icon: '/assets/heropage/skinmat_colmillo.webp' },
  huesos: { id: 'mat_fragmentos_oseos', name: 'Fragmentos Óseos', icon: '/assets/heropage/skinmat_huesos.webp' },
  talisman: { id: 'mat_talisman_orco', name: 'Talismán de Jefe Orco', icon: '/assets/heropage/skinmat_talisman.webp' },
};

export const ARLEM_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Atuendo de bardo errante, cosido en la sastrería más prestigiosa de Moonhaven.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/combat/arlem_idle.webp',
    equipArt: heroEquipArlemDiaz,
    levelArt: heroLevelArlemDiaz,
    awakenArt: heroAwakenArlemDiaz,
    portrait: '/assets/portraits/arlem_diaz_icono.webp',
    combat: {
      idle: '/assets/combat/arlem_idle.webp',
      attack: '/assets/combat/arlem_attack.webp',
      hurt: '/assets/combat/arlem_hurt.webp',
      cast_balada: '/assets/combat/arlem_cast_balada.webp',
      cast_estocada: '/assets/combat/arlem_cast_estocada.webp',
      cast_inspiracion: '/assets/combat/arlem_cast_inspiracion.webp',
    },
    materials: [
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.hadas, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'monje',
    name: 'Atuendo Monástico',
    shortName: 'Monje',
    subtitle: 'Ropajes de la iglesia',
    title: 'ATUENDO MONÁSTICO',
    description: 'Ropajes prestados por la Iglesia de Freya al encontrarte desnudo en su puerta.',
    bonus: '+8% Defensa · reduce el daño recibido de Profano.',
    statBoost: { defensePct: 0.08 },
    ownedByDefault: false,
    art: skinArlemMonjeArt,
    equipArt: skinArlemMonjeEquip,
    levelArt: skinArlemMonjeLevel,
    awakenArt: skinArlemMonjeAwaken,
    portrait: '/assets/portraits/arlem_monje_icono.webp',
    combat: {
      idle: '/assets/combat/arlem_monje_idle.webp',
      attack: '/assets/combat/arlem_monje_attack.webp',
      hurt: '/assets/combat/arlem_monje_hurt.webp',
      cast_balada: '/assets/combat/arlem_monje_cast_balada.webp',
      cast_estocada: '/assets/combat/arlem_monje_cast_estocada.webp',
      cast_inspiracion: '/assets/combat/arlem_monje_cast_inspiracion.webp',
    },
    materials: [
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
    ],
  },
  {
    id: 'orco',
    name: 'Orco Ilusorio',
    shortName: 'Orco',
    subtitle: 'Ilusión de Gromock',
    title: 'ORCO ILUSORIO',
    description: 'Ilusión creada por Arlem para engañar a Gromock y a su horda.',
    bonus: '+15% al Ataque · cuenta como Semiorco.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: false,
    art: skinArlemOrcoArt,
    equipArt: skinArlemOrcoEquip,
    levelArt: skinArlemOrcoLevel,
    awakenArt: skinArlemOrcoAwaken,
    portrait: '/assets/portraits/arlem_orco_icono.webp',
    combat: {
      idle: '/assets/combat/arlem_orco_idle.webp',
      attack: '/assets/combat/arlem_orco_attack.webp',
      hurt: '/assets/combat/arlem_orco_hurt.webp',
      cast_balada: '/assets/combat/arlem_orco_cast_balada.webp',
      cast_estocada: '/assets/combat/arlem_orco_cast_estocada.webp',
      cast_inspiracion: '/assets/combat/arlem_orco_cast_inspiracion.webp',
    },
    materials: [
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.huesos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'dragon_blanco',
    name: 'Armadura de Dragón Blanco',
    shortName: 'Dragón',
    subtitle: 'Ascensión a SSR',
    title: 'ARMADURA DE DRAGÓN BLANCO',
    description:
      'Armadura forjada con escamas de dragón blanco y un laúd tallado en hueso ancestral. Símbolo de la ascensión definitiva de Arlem.',
    bonus: '+20% Defensa y +12% Ataque · desbloqueada al ascender a SSR.',
    statBoost: { defensePct: 0.2, attackPct: 0.12 },
    ownedByDefault: false,
    unlockedByEvolution: true,
    art: '/assets/combat/arlem_dragon_idle.webp',
    equipArt: '/assets/combat/arlem_dragon_idle.webp',
    levelArt: '/assets/combat/arlem_dragon_idle.webp',
    awakenArt: '/assets/combat/arlem_dragon_idle.webp',
    portrait: '/assets/portraits/arlem_dragon_icono.webp',
    combat: {
      idle: '/assets/combat/arlem_dragon_idle.webp',
      attack: '/assets/combat/arlem_dragon_idle.webp',
      hurt: '/assets/combat/arlem_dragon_hurt.webp',
      cast_balada: '/assets/combat/arlem_dragon_idle.webp',
      cast_estocada: '/assets/combat/arlem_dragon_idle.webp',
      cast_inspiracion: '/assets/combat/arlem_dragon_idle.webp',
    },
    materials: [],
  },
];

export const EDACORN_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Armadura de placas oscuras de la Guardia de Icespear, forjada para resistir emboscadas y frío extremo.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_edacorn.webp',
    equipArt: heroEquipEdacorn,
    levelArt: heroLevelEdacorn,
    awakenArt: heroAwakenEdacorn,
    portrait: '/assets/portraits/edacorn_icono.webp',
    combat: {
      idle: '/assets/combat/edacorn_idle.webp',
      attack: '/assets/combat/edacorn_attack.webp',
      hurt: '/assets/combat/edacorn_hurt.webp',
      cast_furtivo: '/assets/combat/edacorn_cast_furtivo.webp',
      cast_contraataque: '/assets/combat/edacorn_cast_contraataque.webp',
      cast_sigilo: '/assets/combat/edacorn_cast_sigilo.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 1 },
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.colmillos, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'calavera',
    name: 'Calavera de Bulezau',
    shortName: 'Calavera',
    subtitle: 'Trofeo del Abismo',
    title: 'CALAVERA DE BULEZAU',
    description: 'El cráneo cornudo del demonio Bulezau arrancado en batalla y montado sobre el yelmo de Edacorn.',
    bonus: '+10% Defensa · intimida a demonios y bestias.',
    statBoost: { defensePct: 0.10 },
    ownedByDefault: false,
    art: '/assets/combat/edacorn_calavera_idle.webp',
    equipArt: '/assets/combat/edacorn_calavera_idle.webp',
    levelArt: '/assets/combat/edacorn_calavera_cast_contraataque.webp',
    awakenArt: '/assets/combat/edacorn_calavera_cast_sigilo.webp',
    portrait: '/assets/portraits/edacorn_calavera_icono.webp',
    combat: {
      idle: '/assets/combat/edacorn_calavera_idle.webp',
      attack: '/assets/combat/edacorn_calavera_attack.webp',
      hurt: '/assets/combat/edacorn_calavera_hurt.webp',
      cast_furtivo: '/assets/combat/edacorn_calavera_attack.webp',
      cast_contraataque: '/assets/combat/edacorn_calavera_cast_contraataque.webp',
      cast_sigilo: '/assets/combat/edacorn_calavera_cast_sigilo.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 3 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'escarlata',
    name: 'Forjador Carmesí',
    shortName: 'Escarlata',
    subtitle: 'Eco de hojas infinitas',
    title: 'FORJADOR CARMESÍ',
    description: 'Armadura oscura de Edacorn reforjada con abrigo carmesí, cuello de piel blanca, costuras plateadas y dagas gemelas.',
    bonus: '+15% al Ataque · proyecta hojas gemelas en cada tajo.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: false,
    art: '/assets/combat/edacorn_escarlata_idle.webp',
    equipArt: '/assets/combat/edacorn_escarlata_idle.webp',
    levelArt: '/assets/combat/edacorn_escarlata_cast_contraataque.webp',
    awakenArt: '/assets/combat/edacorn_escarlata_cast_sigilo.webp',
    portrait: '/assets/portraits/edacorn_escarlata_icono.webp',
    combat: {
      idle: '/assets/combat/edacorn_escarlata_idle.webp',
      attack: '/assets/combat/edacorn_escarlata_attack.webp',
      hurt: '/assets/combat/edacorn_escarlata_hurt.webp',
      cast_furtivo: '/assets/combat/edacorn_escarlata_attack.webp',
      cast_contraataque: '/assets/combat/edacorn_escarlata_cast_contraataque.webp',
      cast_sigilo: '/assets/combat/edacorn_escarlata_cast_sigilo.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
    ],
  },
];

export const HERO_SKINS_BY_HERO: Record<string, HeroSkinDefinition[]> = {
  arlem_diaz: ARLEM_SKINS,
  edacorn: EDACORN_SKINS,
};

export const normalizeSkinHeroId = (heroId?: string | null): string => {
  if (!heroId) return '';
  if (heroId === 'arlem') return 'arlem_diaz';
  return heroId;
};

export const getHeroSkins = (heroId?: string | null): HeroSkinDefinition[] =>
  HERO_SKINS_BY_HERO[normalizeSkinHeroId(heroId)] ?? [];

export const heroHasSkins = (heroId?: string | null): boolean => getHeroSkins(heroId).length > 0;

export const getHeroSkinDefinition = (
  heroId?: string | null,
  skinId?: string | null
): HeroSkinDefinition | null => {
  const list = getHeroSkins(heroId);
  if (list.length === 0) return null;
  return list.find((s) => s.id === skinId) ?? list[0];
};

export const getEquippedSkinIdFromStorage = (heroId?: string | null): string => {
  const canonicalId = normalizeSkinHeroId(heroId);
  if (!canonicalId) return 'clasico';
  try {
    const raw = localStorage.getItem(EQUIPPED_SKINS_STORAGE_KEY);
    if (!raw) return 'clasico';
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const value = parsed?.[canonicalId];
    return typeof value === 'string' && value ? value : 'clasico';
  } catch {
    return 'clasico';
  }
};

export const getHeroEffectivePortrait = (
  heroId: string | undefined | null,
  fallbackPortrait: string,
  equippedSkins?: Record<string, string>
): string => {
  const canonicalId = normalizeSkinHeroId(heroId);
  if (!canonicalId) return fallbackPortrait;
  const skinId = equippedSkins?.[canonicalId] ?? getEquippedSkinIdFromStorage(canonicalId);
  const skin = getHeroSkinDefinition(canonicalId, skinId);
  return skin?.portrait ?? fallbackPortrait;
};

export const getArlemCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast_balada' | 'cast_estocada' | 'cast_inspiracion',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('arlem_diaz');
  const skin = getHeroSkinDefinition('arlem_diaz', resolvedSkinId) ?? ARLEM_SKINS[0];
  return skin.combat[pose] ?? ARLEM_SKINS[0].combat[pose] ?? ARLEM_SKINS[0].combat.idle;
};

export const getArlemSkillCastSprite = (skillId: string, skinId?: string | null): string => {
  switch (skillId) {
    case 'arlem_rankup':
      return getArlemCombatSprite('cast_inspiracion', skinId);
    case 'arlem_curacion':
      return getArlemCombatSprite('cast_balada', skinId);
    case 'arlem_fuego':
    default:
      return getArlemCombatSprite('cast_estocada', skinId);
  }
};

export const getEdacornCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast_furtivo' | 'cast_contraataque' | 'cast_sigilo',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('edacorn');
  const skin = getHeroSkinDefinition('edacorn', resolvedSkinId) ?? EDACORN_SKINS[0];
  return skin.combat[pose] ?? EDACORN_SKINS[0].combat[pose] ?? EDACORN_SKINS[0].combat.idle;
};

export const getEdacornSkillCastSprite = (skillId: string, skinId?: string | null): string => {
  switch (skillId) {
    case 'contraataque':
      return getEdacornCombatSprite('cast_contraataque', skinId);
    case 'sigilo':
      return getEdacornCombatSprite('cast_sigilo', skinId);
    case 'ataque_furtivo':
      return getEdacornCombatSprite('cast_furtivo', skinId);
    default:
      return getEdacornCombatSprite('attack', skinId);
  }
};

export const ALL_ARLEM_SKIN_COMBAT_URLS: string[] = ARLEM_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_EDACORN_SKIN_COMBAT_URLS: string[] = EDACORN_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);
