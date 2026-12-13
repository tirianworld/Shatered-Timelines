import {
  buildPotionSpriteSrc,
  normalizePotionMaterialKey,
  POTION_VESSEL_SPRITES,
  type PotionVesselKind,
} from '../utils/potionSpriteCompositor';

/**
 * Catálogo de la Botica de Icespear:
 * - 15 ingredientes alquímicos originales
 * - 5 ramas de alquimia (Pociones, Elixires, Encantamientos, Aceites para Armas, Venenos)
 * - 455 fórmulas únicas de 3 ingredientes (todas las combinaciones posibles de 15 en 3)
 * - 105 combinaciones únicas de 2 ingredientes + 15 destilados simples (575 resultados en total)
 * - Sprites generados dinámicamente para cada combinación resultado.
 */

export type PotionCategoryId =
  | 'Pociones'
  | 'Elixires'
  | 'Encantamientos'
  | 'Aceites para Armas'
  | 'Venenos';

export interface PotionCategory {
  id: PotionCategoryId;
  name: string;
  icon: string;
}

export interface PotionIngredientSpec {
  icon: string;
  name: string;
  need: number;
}

export interface PotionRecipe {
  id: string;
  name: string;
  category: PotionCategoryId;
  level: number;
  stars: number;
  icon: string;
  element: string;
  elementOrb: string;
  costGold: number;
  description: string;
  effectBadge: string;
  ingredients: PotionIngredientSpec[];
}

// Rutas de los 15 ingredientes de alquimia (sprites PNG transparentes)
const POT_FROST_LOTUS = '/src/assets/images/pot_ing_frost_lotus.webp';
const POT_SILVERLEAF = '/src/assets/images/pot_ing_silverleaf.webp';
const POT_KINGSBLOOD = '/src/assets/images/pot_ing_kingsblood.webp';
const POT_NETHER_WART = '/src/assets/images/pot_ing_nether_wart.webp';
const POT_BLAZE_POWDER = '/src/assets/images/pot_ing_blaze_powder.webp';
const POT_MAGMA_CREAM = '/src/assets/images/pot_ing_magma_cream.webp';
const POT_GHAST_TEAR = '/src/assets/images/pot_ing_ghast_tear.webp';
const POT_FERMENTED_EYE = '/src/assets/images/pot_ing_fermented_eye.webp';
const POT_GLOWSTONE_DUST = '/src/assets/images/pot_ing_glowstone_dust.webp';
const POT_MOON_DEW = '/src/assets/images/pot_ing_moon_dew.webp';
const POT_PRIMORDIAL_RESIN = '/src/assets/images/pot_ing_primordial_resin.webp';
const POT_ASTRAL_CORE = '/src/assets/images/pot_ing_astral_core.webp';
const POT_CRYSTAL_VIAL = '/src/assets/images/pot_ing_crystal_vial.webp';
const POT_GLISTERING_MELON = '/src/assets/images/pot_ing_glistering_melon.webp';
const POT_DRAGON_BREATH = '/src/assets/images/pot_ing_dragon_breath.webp';

/** Nombres legibles de los ingredientes que aparecen en las recetas y la alacena. */
export const POTION_MATERIAL_NAMES: Record<string, string> = {
  [POT_FROST_LOTUS]: 'Loto de Escarcha',
  [POT_SILVERLEAF]: 'Hojaplata',
  [POT_KINGSBLOOD]: 'Flor de Sangrerregia',
  [POT_NETHER_WART]: 'Verruga Abisal',
  [POT_BLAZE_POWDER]: 'Polvo de Blaze',
  [POT_MAGMA_CREAM]: 'Crema de Magma',
  [POT_GHAST_TEAR]: 'Lágrima de Espectro',
  [POT_FERMENTED_EYE]: 'Ojo Fermentado',
  [POT_GLOWSTONE_DUST]: 'Polvo Luminoso',
  [POT_MOON_DEW]: 'Rocío Lunar',
  [POT_PRIMORDIAL_RESIN]: 'Resina Primordial',
  [POT_ASTRAL_CORE]: 'Núcleo Astral',
  [POT_CRYSTAL_VIAL]: 'Vial de Cristal',
  [POT_GLISTERING_MELON]: 'Melón Reluciente',
  [POT_DRAGON_BREATH]: 'Aliento Dracónico',
};

export const POTION_CATEGORIES: readonly PotionCategory[] = [
  { id: 'Pociones', name: 'Pociones', icon: POTION_VESSEL_SPRITES.pocion_redonda },
  { id: 'Elixires', name: 'Elixires', icon: POTION_VESSEL_SPRITES.elixir_reloj },
  { id: 'Encantamientos', name: 'Encantamientos', icon: POTION_VESSEL_SPRITES.pergamino_runa },
  { id: 'Aceites para Armas', name: 'Aceites', icon: POTION_VESSEL_SPRITES.aceite_cuero },
  { id: 'Venenos', name: 'Venenos', icon: POTION_VESSEL_SPRITES.veneno_calavera },
];

const NATURAL = '/assets/items/atributo_natural.webp';
const ARCANE = '/assets/items/atributo_arcano.webp';
const DIVINE = '/assets/items/atributo_fe.webp';
const PROFANE = '/assets/items/atributo_oscuro.webp';

const ELEMENT_ORBS: Record<string, string> = {
  Natural: NATURAL,
  Arcano: ARCANE,
  Divino: DIVINE,
  Profano: PROFANE,
};

const ing = (icon: string, need: number): PotionIngredientSpec => ({
  icon,
  name: POTION_MATERIAL_NAMES[icon] ?? 'Ingrediente',
  need,
});

export type PotionIngredientCategoryId =
  | 'hierbas'
  | 'inframundo'
  | 'alquimia'
  | 'arcanos'
  | 'frascos';

export interface PotionIngredientCategory {
  id: PotionIngredientCategoryId;
  name: string;
  icon: string;
}

export interface PotionMaterialCatalogItem {
  id: string;
  icon: string;
  name: string;
  category: PotionIngredientCategoryId;
  rarity: 'R' | 'SR' | 'SSR';
  priceGold: number;
  description: string;
}

export const POTION_INGREDIENT_CATEGORIES: readonly PotionIngredientCategory[] = [
  { id: 'hierbas', name: 'Hierbas', icon: POT_FROST_LOTUS },
  { id: 'inframundo', name: 'Ígneos', icon: POT_BLAZE_POWDER },
  { id: 'alquimia', name: 'Reactivos', icon: POT_GHAST_TEAR },
  { id: 'arcanos', name: 'Arcanos', icon: POT_ASTRAL_CORE },
  { id: 'frascos', name: 'Reliquias', icon: POT_CRYSTAL_VIAL },
];

export const POTION_MATERIALS_CATALOG: readonly PotionMaterialCatalogItem[] = [
  // Hierbas (inspiración WoW Herboristería)
  {
    id: 'mat_frost_lotus',
    icon: POT_FROST_LOTUS,
    name: 'Loto de Escarcha',
    category: 'hierbas',
    rarity: 'SR',
    priceGold: 140,
    description: 'Flor helada de las cumbres del norte, base de elixires gélidos y escudos arcanos.',
  },
  {
    id: 'mat_silverleaf',
    icon: POT_SILVERLEAF,
    name: 'Hojaplata',
    category: 'hierbas',
    rarity: 'R',
    priceGold: 70,
    description: 'Hierba medicinal plateada muy apreciada en las primeras fórmulas de curación.',
  },
  {
    id: 'mat_kingsblood',
    icon: POT_KINGSBLOOD,
    name: 'Flor de Sangrerregia',
    category: 'hierbas',
    rarity: 'SR',
    priceGold: 110,
    description: 'Pétalos carmesí reales que avivan la sangre y potencian brebajes de combate.',
  },

  // Ígneos / Inframundo (inspiración Minecraft Nether)
  {
    id: 'mat_nether_wart',
    icon: POT_NETHER_WART,
    name: 'Verruga Abisal',
    category: 'inframundo',
    rarity: 'R',
    priceGold: 85,
    description: 'Hongo carmesí abisal indispensable para catalizar casi cualquier poción clásica.',
  },
  {
    id: 'mat_blaze_powder',
    icon: POT_BLAZE_POWDER,
    name: 'Polvo de Blaze',
    category: 'inframundo',
    rarity: 'SR',
    priceGold: 150,
    description: 'Polvo ardiente de llamas elementales que enciende encantamientos y aceites ígneos.',
  },
  {
    id: 'mat_magma_cream',
    icon: POT_MAGMA_CREAM,
    name: 'Crema de Magma',
    category: 'inframundo',
    rarity: 'SR',
    priceGold: 165,
    description: 'Esfera volcánica incandescente usada en ungüentos protectores y filos ardientes.',
  },

  // Reactivos de Monstruo y Alquimia (Minecraft + WoW)
  {
    id: 'mat_ghast_tear',
    icon: POT_GHAST_TEAR,
    name: 'Lágrima de Espectro',
    category: 'alquimia',
    rarity: 'SSR',
    priceGold: 240,
    description: 'Gota cristalina etérea de enorme pureza para pociones de regeneración y sellos sagrados.',
  },
  {
    id: 'mat_fermented_eye',
    icon: POT_FERMENTED_EYE,
    name: 'Ojo Fermentado',
    category: 'alquimia',
    rarity: 'SR',
    priceGold: 130,
    description: 'Reactivo corrompido que invierte y oscurece fórmulas en venenos y aceites letales.',
  },
  {
    id: 'mat_glowstone_dust',
    icon: POT_GLOWSTONE_DUST,
    name: 'Polvo Luminoso',
    category: 'alquimia',
    rarity: 'R',
    priceGold: 95,
    description: 'Polvo áureo brillante que concentra e intensifica la potencia de las mezclas.',
  },

  // Catalizadores Arcanos (inspiración RPG Gacha)
  {
    id: 'mat_moon_dew',
    icon: POT_MOON_DEW,
    name: 'Rocío Lunar',
    category: 'arcanos',
    rarity: 'SR',
    priceGold: 180,
    description: 'Ampolla de néctar nocturno refinado usada en encantamientos y elixires de éter.',
  },
  {
    id: 'mat_primordial_resin',
    icon: POT_PRIMORDIAL_RESIN,
    name: 'Resina Primordial',
    category: 'arcanos',
    rarity: 'SSR',
    priceGold: 260,
    description: 'Ámbar dorado que condensa energía pura de antiguos dominios arcanos.',
  },
  {
    id: 'mat_astral_core',
    icon: POT_ASTRAL_CORE,
    name: 'Núcleo Astral',
    category: 'arcanos',
    rarity: 'SSR',
    priceGold: 300,
    description: 'Estrella cristalina de ascensión suprema reservada para fórmulas legendarias.',
  },

  // Recipientes y Reliquias (WoW + Minecraft)
  {
    id: 'mat_crystal_vial',
    icon: POT_CRYSTAL_VIAL,
    name: 'Vial de Cristal',
    category: 'frascos',
    rarity: 'R',
    priceGold: 55,
    description: 'Frasco facetado sellado con corcho y aro de latón capaz de contener cualquier destilado.',
  },
  {
    id: 'mat_glistering_melon',
    icon: POT_GLISTERING_MELON,
    name: 'Melón Reluciente',
    category: 'frascos',
    rarity: 'SR',
    priceGold: 145,
    description: 'Rodaja frutal incrustada de pepitas de oro, reactivo clave de curación instantánea.',
  },
  {
    id: 'mat_dragon_breath',
    icon: POT_DRAGON_BREATH,
    name: 'Aliento Dracónico',
    category: 'frascos',
    rarity: 'SSR',
    priceGold: 320,
    description: 'Frasco con niebla púrpura dracónica para aceites persistentes y brebajes maestros.',
  },
];

/** Materiales que la Botica usa, sin repetir, para la alacena. */
export const POTION_MATERIALS: readonly PotionIngredientSpec[] = POTION_MATERIALS_CATALOG.map(
  (m) => ({
    icon: m.icon,
    name: m.name,
    need: 0,
  })
);

interface AlchemyProfile {
  shortName: string;
  noun: string;
  adj: string;
  elementBias: 'Natural' | 'Divino' | 'Arcano' | 'Profano';
  categoryBias: PotionCategoryId;
  loreFrag: string;
  powerTier: number;
  effectRole: 'heal' | 'atk' | 'def' | 'crit' | 'ult' | 'poison' | 'haste';
}

const ALCHEMY_PROFILES: Record<string, AlchemyProfile> = {
  frost_lotus: {
    shortName: 'Loto Helado',
    noun: 'Escarcha',
    adj: 'Gélida',
    elementBias: 'Arcano',
    categoryBias: 'Elixires',
    loreFrag: 'pétalos de loto congelado que templan la magia',
    powerTier: 2,
    effectRole: 'def',
  },
  silverleaf: {
    shortName: 'Hojaplata',
    noun: 'Hojaplata',
    adj: 'Herbal',
    elementBias: 'Natural',
    categoryBias: 'Pociones',
    loreFrag: 'hojas medicinales plateadas de rápido efecto',
    powerTier: 1,
    effectRole: 'heal',
  },
  kingsblood: {
    shortName: 'Sangrerregia',
    noun: 'Sangre Real',
    adj: 'Escarlata',
    elementBias: 'Natural',
    categoryBias: 'Pociones',
    loreFrag: 'savia carmesí que enciende el vigor guerrero',
    powerTier: 2,
    effectRole: 'atk',
  },
  nether_wart: {
    shortName: 'Verruga Abisal',
    noun: 'Abismo',
    adj: 'Abisal',
    elementBias: 'Profano',
    categoryBias: 'Pociones',
    loreFrag: 'esporas abisales que estabilizan la transmutación',
    powerTier: 1,
    effectRole: 'heal',
  },
  blaze_powder: {
    shortName: 'Polvo de Blaze',
    noun: 'Brasa Viva',
    adj: 'Flamígera',
    elementBias: 'Profano',
    categoryBias: 'Aceites para Armas',
    loreFrag: 'ceniza ardiente que prende armas y conjuros',
    powerTier: 2,
    effectRole: 'atk',
  },
  magma_cream: {
    shortName: 'Crema de Magma',
    noun: 'Magma',
    adj: 'Volcánica',
    elementBias: 'Profano',
    categoryBias: 'Aceites para Armas',
    loreFrag: 'emulsión volcánica resistente al calor extremo',
    powerTier: 2,
    effectRole: 'def',
  },
  ghast_tear: {
    shortName: 'Lágrima Espectral',
    noun: 'Espectro',
    adj: 'Etérea',
    elementBias: 'Divino',
    categoryBias: 'Elixires',
    loreFrag: 'lágrimas etéreas de pureza regeneradora',
    powerTier: 3,
    effectRole: 'heal',
  },
  fermented_eye: {
    shortName: 'Ojo Fermentado',
    noun: 'Ponzoña',
    adj: 'Corrosiva',
    elementBias: 'Profano',
    categoryBias: 'Venenos',
    loreFrag: 'enzimas oscuras que corrompen las defensas rivales',
    powerTier: 2,
    effectRole: 'poison',
  },
  glowstone_dust: {
    shortName: 'Polvo Luminoso',
    noun: 'Fulgor',
    adj: 'Áurea',
    elementBias: 'Divino',
    categoryBias: 'Encantamientos',
    loreFrag: 'polvo áureo que amplifica la potencia del preparado',
    powerTier: 1,
    effectRole: 'crit',
  },
  moon_dew: {
    shortName: 'Rocío Lunar',
    noun: 'Luna',
    adj: 'Nocturna',
    elementBias: 'Arcano',
    categoryBias: 'Encantamientos',
    loreFrag: 'destilado lunar que afina la mente arcana',
    powerTier: 2,
    effectRole: 'ult',
  },
  primordial_resin: {
    shortName: 'Resina Primordial',
    noun: 'Ámbar Antiguo',
    adj: 'Primordial',
    elementBias: 'Divino',
    categoryBias: 'Encantamientos',
    loreFrag: 'resina dorada cargada de poder ancestral',
    powerTier: 3,
    effectRole: 'atk',
  },
  astral_core: {
    shortName: 'Núcleo Astral',
    noun: 'Astral',
    adj: 'Celestial',
    elementBias: 'Arcano',
    categoryBias: 'Elixires',
    loreFrag: 'fragmento estelar que eleva la fórmula al rango supremo',
    powerTier: 3,
    effectRole: 'ult',
  },
  crystal_vial: {
    shortName: 'Cristal Puro',
    noun: 'Cristal',
    adj: 'Refinada',
    elementBias: 'Natural',
    categoryBias: 'Pociones',
    loreFrag: 'sellado en vidrio facetado de la botica',
    powerTier: 1,
    effectRole: 'heal',
  },
  glistering_melon: {
    shortName: 'Melón Áureo',
    noun: 'Néctar Dorado',
    adj: 'Reluciente',
    elementBias: 'Divino',
    categoryBias: 'Pociones',
    loreFrag: 'pulpa dorada que restaura fuerzas al instante',
    powerTier: 2,
    effectRole: 'heal',
  },
  dragon_breath: {
    shortName: 'Aliento Dracónico',
    noun: 'Dragón',
    adj: 'Dracónica',
    elementBias: 'Profano',
    categoryBias: 'Aceites para Armas',
    loreFrag: 'vaho dracónico persistente de poder devastador',
    powerTier: 3,
    effectRole: 'crit',
  },
};

function chooseVesselForFormula(
  category: PotionCategoryId,
  stars: number,
  keys: string[]
): PotionVesselKind {
  const keySet = new Set(keys);
  if (category === 'Venenos') return 'veneno_calavera';
  if (category === 'Encantamientos') {
    if (stars >= 4 || keySet.has('primordial_resin') || keySet.has('astral_core')) {
      return 'talismán_runa';
    }
    return keySet.has('glowstone_dust') ? 'talismán_runa' : 'pergamino_runa';
  }
  if (category === 'Aceites para Armas') {
    return keySet.has('fermented_eye') || keySet.has('silverleaf') ? 'aceite_daga' : 'aceite_cuero';
  }
  if (category === 'Elixires') {
    if (stars >= 5 || keySet.has('astral_core')) return 'caliz_astral';
    return 'elixir_reloj';
  }
  // Pociones
  if (stars >= 5 || (keySet.has('astral_core') && keySet.has('dragon_breath'))) {
    return 'caliz_astral';
  }
  if (keySet.has('silverleaf') || keySet.has('frost_lotus') || keySet.has('glistering_melon')) {
    return 'tonico_hoja';
  }
  return 'pocion_redonda';
}

function buildEffectMeta(
  category: PotionCategoryId,
  stars: number,
  keys: string[]
): { effectBadge: string; effectSentence: string } {
  const roles = keys.map((k) => ALCHEMY_PROFILES[k]?.effectRole ?? 'heal');
  const tierMult = stars >= 5 ? 2 : stars >= 4 ? 1.5 : stars >= 3 ? 1.2 : 1;

  if (category === 'Venenos') {
    const atkPct = Math.round(18 * tierMult);
    const critPct = Math.round(12 * tierMult);
    return {
      effectBadge: `+${atkPct}% ATK · CRIT +${critPct}%`,
      effectSentence: `Impregna las armas con toxina alquímica (+${atkPct}% ATK y +${critPct}% CRIT).`,
    };
  }
  if (category === 'Aceites para Armas') {
    const atkPct = Math.round(20 * tierMult);
    const critDmg = Math.round(22 * tierMult);
    return {
      effectBadge: `Filo +${atkPct}% ATK · Daño +${critDmg}%`,
      effectSentence: `Afila la hoja con poder elemental (+${atkPct}% ATK y +${critDmg}% daño crítico).`,
    };
  }
  if (category === 'Encantamientos') {
    if (roles.includes('def')) {
      const defPct = Math.round(22 * tierMult);
      const shield = Math.round(25 * tierMult);
      return {
        effectBadge: `+${defPct}% DEF · Escudo +${shield}`,
        effectSentence: `Teje una barrera rúnica protectora (+${defPct}% DEF y escudo de ${shield} PV).`,
      };
    }
    const ult = stars >= 4 ? 2 : 1;
    const atkPct = Math.round(16 * tierMult);
    return {
      effectBadge: `+${atkPct}% ATK · +${ult} Orbe Def.`,
      effectSentence: `Sello místico que potencia el daño (+${atkPct}% ATK) y carga +${ult} orbe de definitiva.`,
    };
  }
  if (category === 'Elixires') {
    if (roles.includes('ult')) {
      const atkPct = Math.round(20 * tierMult);
      return {
        effectBadge: `+${atkPct}% ATK · +2 Orbes`,
        effectSentence: `Elixir arcano que despierta la magia (+${atkPct}% ATK y carga rápida de definitiva).`,
      };
    }
    const heal = Math.round(35 * tierMult);
    const defPct = Math.round(18 * tierMult);
    return {
      effectBadge: `+${heal} PV · +${defPct}% DEF`,
      effectSentence: `Elixir vigorizante que sana ${heal} PV y refuerza la guardia (+${defPct}% DEF).`,
    };
  }

  // Pociones
  if (roles.includes('atk') && !roles.includes('heal')) {
    const heal = Math.round(20 * tierMult);
    const atkPct = Math.round(22 * tierMult);
    return {
      effectBadge: `+${heal} PV · +${atkPct}% ATK`,
      effectSentence: `Poción combativa que recupera ${heal} PV y eleva el ataque un ${atkPct}%.`,
    };
  }
  const heal = Math.round(40 * tierMult);
  return {
    effectBadge: `Cura +${heal} PV`,
    effectSentence: `Poción restauradora que recupera ${heal} PV en combate.`,
  };
}

function classifyCombination(keys: string[]): {
  category: PotionCategoryId;
  element: 'Natural' | 'Divino' | 'Arcano' | 'Profano';
  stars: number;
  level: number;
  costGold: number;
} {
  const keySet = new Set(keys);
  const profiles = keys.map((k) => ALCHEMY_PROFILES[k]).filter(Boolean);

  // Determine category harmoniously across all 5 branches
  let category: PotionCategoryId = 'Pociones';
  if (
    keySet.has('fermented_eye') &&
    (keySet.has('nether_wart') ||
      keySet.has('magma_cream') ||
      keySet.has('blaze_powder') ||
      keySet.has('kingsblood') ||
      !keySet.has('crystal_vial'))
  ) {
    category = keySet.has('dragon_breath') && !keySet.has('nether_wart')
      ? 'Aceites para Armas'
      : 'Venenos';
  } else if (
    keySet.has('dragon_breath') ||
    (keySet.has('blaze_powder') && keySet.has('magma_cream')) ||
    (keySet.has('silverleaf') && keySet.has('blaze_powder'))
  ) {
    category = keySet.has('astral_core') && keySet.has('moon_dew')
      ? 'Elixires'
      : 'Aceites para Armas';
  } else if (
    (keySet.has('moon_dew') || keySet.has('primordial_resin') || keySet.has('glowstone_dust')) &&
    !keySet.has('crystal_vial')
  ) {
    category = keySet.has('astral_core') && !keySet.has('primordial_resin')
      ? 'Elixires'
      : 'Encantamientos';
  } else if (
    keySet.has('astral_core') ||
    keySet.has('ghast_tear') ||
    (keySet.has('frost_lotus') && keySet.has('moon_dew'))
  ) {
    category = keySet.has('glistering_melon') && keySet.has('crystal_vial')
      ? 'Pociones'
      : 'Elixires';
  } else {
    // Tally biases
    const scores: Record<PotionCategoryId, number> = {
      Pociones: 0,
      Elixires: 0,
      Encantamientos: 0,
      'Aceites para Armas': 0,
      Venenos: 0,
    };
    profiles.forEach((p) => {
      scores[p.categoryBias] += 1;
    });
    let bestCat: PotionCategoryId = 'Pociones';
    let bestScore = -1;
    for (const cat of Object.keys(scores) as PotionCategoryId[]) {
      if (scores[cat] > bestScore) {
        bestScore = scores[cat];
        bestCat = cat;
      }
    }
    category = bestCat;
  }

  // Element vote
  const elCounts: Record<'Natural' | 'Divino' | 'Arcano' | 'Profano', number> = {
    Natural: 0,
    Divino: 0,
    Arcano: 0,
    Profano: 0,
  };
  profiles.forEach((p) => {
    elCounts[p.elementBias] += p.powerTier;
  });
  let element: 'Natural' | 'Divino' | 'Arcano' | 'Profano' = 'Natural';
  let bestEl = -1;
  for (const el of ['Divino', 'Arcano', 'Profano', 'Natural'] as const) {
    if (elCounts[el] > bestEl) {
      bestEl = elCounts[el];
      element = el;
    }
  }

  const totalPower = profiles.reduce((sum, p) => sum + p.powerTier, 0);
  const stars =
    keys.length === 1
      ? profiles[0]?.powerTier >= 3
        ? 3
        : 2
      : keys.length === 2
        ? totalPower >= 5
          ? 4
          : totalPower >= 3
            ? 3
            : 2
        : totalPower >= 8
          ? 5
          : totalPower >= 6
            ? 4
            : totalPower >= 4
              ? 3
              : 2;

  const level = Math.max(1, Math.min(5, stars));
  const costGold =
    keys.length === 1
      ? 140 + totalPower * 40
      : keys.length === 2
        ? 260 + totalPower * 75
        : 220 + totalPower * 240;

  return { category, element, stars, level, costGold };
}

function makeRecipeSprite(
  category: PotionCategoryId,
  element: string,
  stars: number,
  icons: string[]
): string {
  const materialKeys = icons.map(normalizePotionMaterialKey);
  const vessel = chooseVesselForFormula(category, stars, materialKeys);
  return buildPotionSpriteSrc({ vessel, materialKeys, element, stars });
}

interface CuratedRecipeSeed {
  id: string;
  name: string;
  category: PotionCategoryId;
  level: number;
  stars: number;
  element: 'Natural' | 'Divino' | 'Arcano' | 'Profano';
  costGold: number;
  description: string;
  effectBadge: string;
  vessel?: PotionVesselKind;
  ingredients: PotionIngredientSpec[];
}

const CURATED_SEEDS: readonly CuratedRecipeSeed[] = [
  // --- POCIONES CLÁSICAS ---
  {
    id: 'pocion_vida_menor',
    name: 'Poción de Vida Menor',
    category: 'Pociones',
    level: 1,
    stars: 2,
    element: 'Natural',
    costGold: 200,
    description: 'Infusión curativa básica de hojaplata y verruga abisal en vial sellado.',
    effectBadge: 'Cura +40 PV',
    vessel: 'tonico_hoja',
    ingredients: [ing(POT_SILVERLEAF, 2), ing(POT_NETHER_WART, 1), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'pocion_sangre_escarlata',
    name: 'Poción de Sangre Escarlata',
    category: 'Pociones',
    level: 2,
    stars: 3,
    element: 'Natural',
    costGold: 450,
    description: 'Brebaje carmesí de flor de sangrerregia que revitaliza y aviva el ataque.',
    effectBadge: '+25 PV · +25% ATK',
    vessel: 'pocion_redonda',
    ingredients: [ing(POT_KINGSBLOOD, 2), ing(POT_NETHER_WART, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'elixir_rejuvenecimiento',
    name: 'Elixir de Rejuvenecimiento',
    category: 'Pociones',
    level: 3,
    stars: 3,
    element: 'Divino',
    costGold: 900,
    description: 'Néctar dorado de melón reluciente concentrado con polvo luminoso.',
    effectBadge: 'Cura +60 PV',
    vessel: 'tonico_hoja',
    ingredients: [ing(POT_GLISTERING_MELON, 2), ing(POT_GLOWSTONE_DUST, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'lagrima_fenix_sagrado',
    name: 'Lágrima del Fénix Sagrado',
    category: 'Pociones',
    level: 4,
    stars: 4,
    element: 'Divino',
    costGold: 1800,
    description: 'Destilado sagrado de lágrima espectral avivado por polvo de blaze.',
    effectBadge: '+70 PV · Purifica',
    vessel: 'caliz_astral',
    ingredients: [ing(POT_GHAST_TEAR, 2), ing(POT_BLAZE_POWDER, 2), ing(POT_CRYSTAL_VIAL, 2)],
  },
  {
    id: 'frasco_eter_arcano',
    name: 'Frasco de Éter Arcano',
    category: 'Elixires',
    level: 2,
    stars: 3,
    element: 'Arcano',
    costGold: 480,
    description: 'Éter gélido destilado de loto de escarcha y rocío lunar nocturno.',
    effectBadge: '+20% ATK · +2 Orbes',
    vessel: 'elixir_reloj',
    ingredients: [ing(POT_FROST_LOTUS, 2), ing(POT_MOON_DEW, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'furia_barbara_pocion',
    name: 'Brebaje de Furia Bárbara',
    category: 'Pociones',
    level: 2,
    stars: 3,
    element: 'Profano',
    costGold: 550,
    description: 'Mezcla ardiente de sangrerregia y polvo de blaze para desatar furia.',
    effectBadge: '+20 PV · +30% ATK',
    vessel: 'pocion_redonda',
    ingredients: [ing(POT_KINGSBLOOD, 2), ing(POT_BLAZE_POWDER, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'unguento_piel_piedra',
    name: 'Ungüento de Piel de Piedra',
    category: 'Pociones',
    level: 2,
    stars: 2,
    element: 'Natural',
    costGold: 380,
    description: 'Bálsamo denso de hojaplata y crema de magma que endurece la piel.',
    effectBadge: '+30% DEF · Escudo',
    vessel: 'tonico_hoja',
    ingredients: [ing(POT_SILVERLEAF, 2), ing(POT_MAGMA_CREAM, 1), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'brebaje_secreto_raxxar',
    name: 'Elixir Secreto de la Botica',
    category: 'Elixires',
    level: 5,
    stars: 5,
    element: 'Arcano',
    costGold: 2600,
    description: 'La obra maestra de Raxxar: núcleo astral, resina primordial y aliento dracónico.',
    effectBadge: '+40% ATK · +2 Orbes',
    vessel: 'caliz_astral',
    ingredients: [ing(POT_ASTRAL_CORE, 2), ing(POT_PRIMORDIAL_RESIN, 2), ing(POT_DRAGON_BREATH, 1)],
  },
  {
    id: 'elixir_furia_aurea',
    name: 'Elixir de Furia Áurea',
    category: 'Elixires',
    level: 3,
    stars: 4,
    element: 'Natural',
    costGold: 750,
    description: 'Elixir solar dorado que multiplica el brío ofensivo en batalla.',
    effectBadge: '+30% ATK · CRIT +20%',
    vessel: 'elixir_reloj',
    ingredients: [ing(POT_GLISTERING_MELON, 2), ing(POT_PRIMORDIAL_RESIN, 1), ing(POT_GLOWSTONE_DUST, 2)],
  },

  // --- ENCANTAMIENTOS CLÁSICOS ---
  {
    id: 'encantamiento_flamigero',
    name: 'Encantamiento de Filo Flamígero',
    category: 'Encantamientos',
    level: 2,
    stars: 3,
    element: 'Profano',
    costGold: 650,
    description: 'Runa ardiente que envuelve las armas en llamas de blaze y magma.',
    effectBadge: '+25% ATK · Quemadura',
    vessel: 'pergamino_runa',
    ingredients: [ing(POT_BLAZE_POWDER, 2), ing(POT_MAGMA_CREAM, 2), ing(POT_GLOWSTONE_DUST, 2)],
  },
  {
    id: 'runa_concentracion',
    name: 'Runa Arcana de Concentración',
    category: 'Encantamientos',
    level: 3,
    stars: 3,
    element: 'Arcano',
    costGold: 850,
    description: 'Inscripción helada de rocío lunar y loto que acelera las definitivas.',
    effectBadge: '+18% ATK · +2 Orbes',
    vessel: 'pergamino_runa',
    ingredients: [ing(POT_MOON_DEW, 2), ing(POT_FROST_LOTUS, 2), ing(POT_GLOWSTONE_DUST, 2)],
  },
  {
    id: 'sello_luz_sagrada',
    name: 'Sello de Luz Sagrada',
    category: 'Encantamientos',
    level: 3,
    stars: 4,
    element: 'Divino',
    costGold: 1400,
    description: 'Talismán bendito con lágrima espectral y resina primordial.',
    effectBadge: '+30% DEF · +45 PV',
    vessel: 'talismán_runa',
    ingredients: [ing(POT_GHAST_TEAR, 2), ing(POT_PRIMORDIAL_RESIN, 2), ing(POT_GLISTERING_MELON, 1)],
  },
  {
    id: 'glifo_escudo_espectral',
    name: 'Glifo de Escudo Espectral',
    category: 'Encantamientos',
    level: 2,
    stars: 3,
    element: 'Arcano',
    costGold: 950,
    description: 'Glifo protector de escarcha y rocío lunar que levanta un escudo arcano.',
    effectBadge: '+28% DEF · Escudo +35',
    vessel: 'talismán_runa',
    ingredients: [ing(POT_FROST_LOTUS, 2), ing(POT_GHAST_TEAR, 1), ing(POT_MOON_DEW, 2)],
  },
  {
    id: 'encantamiento_astral_moonhaven',
    name: 'Encantamiento Astral de Moonhaven',
    category: 'Encantamientos',
    level: 4,
    stars: 5,
    element: 'Arcano',
    costGold: 2400,
    description: 'Sello celestial forjado con núcleo astral, rocío lunar y lágrimas etéreas.',
    effectBadge: '+35% ATK · +3 Orbes',
    vessel: 'talismán_runa',
    ingredients: [ing(POT_ASTRAL_CORE, 2), ing(POT_MOON_DEW, 2), ing(POT_GHAST_TEAR, 2)],
  },

  // --- ACEITES Y VENENOS CLÁSICOS ---
  {
    id: 'aceite_filo_acero',
    name: 'Aceite de Filo Afilado',
    category: 'Aceites para Armas',
    level: 1,
    stars: 2,
    element: 'Natural',
    costGold: 280,
    description: 'Aceite ligero de hojaplata y polvo luminoso para templar el acero.',
    effectBadge: 'Filo +20% ATK',
    vessel: 'aceite_daga',
    ingredients: [ing(POT_SILVERLEAF, 2), ing(POT_GLOWSTONE_DUST, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'veneno_sombra_profana',
    name: 'Veneno de Sombra Profana',
    category: 'Venenos',
    level: 2,
    stars: 3,
    element: 'Profano',
    costGold: 580,
    description: 'Toxina oscura destilada de ojo fermentado y verruga abisal.',
    effectBadge: '+24% ATK · CRIT +15%',
    vessel: 'veneno_calavera',
    ingredients: [ing(POT_FERMENTED_EYE, 2), ing(POT_NETHER_WART, 2), ing(POT_CRYSTAL_VIAL, 1)],
  },
  {
    id: 'aceite_igneo_dragon',
    name: 'Aceite Ígneo de Dragón',
    category: 'Aceites para Armas',
    level: 3,
    stars: 4,
    element: 'Profano',
    costGold: 1250,
    description: 'Aceite incandescente de magma, blaze y aliento dracónico.',
    effectBadge: 'Filo +32% ATK · +30% CRIT',
    vessel: 'aceite_cuero',
    ingredients: [ing(POT_MAGMA_CREAM, 2), ing(POT_BLAZE_POWDER, 2), ing(POT_DRAGON_BREATH, 1)],
  },
  {
    id: 'unguento_congelante_cryovain',
    name: 'Ungüento Congelante de Cryovain',
    category: 'Aceites para Armas',
    level: 3,
    stars: 4,
    element: 'Natural',
    costGold: 1350,
    description: 'Aceite glacial de loto de escarcha y aliento de dragón blanco.',
    effectBadge: 'Filo +30% ATK · Escarcha',
    vessel: 'aceite_daga',
    ingredients: [ing(POT_FROST_LOTUS, 2), ing(POT_FERMENTED_EYE, 1), ing(POT_DRAGON_BREATH, 1)],
  },
  {
    id: 'balsamo_sagrado_exorcista',
    name: 'Bálsamo Sagrado del Exorcista',
    category: 'Aceites para Armas',
    level: 4,
    stars: 5,
    element: 'Divino',
    costGold: 2200,
    description: 'Bálsamo purificador de lágrima espectral y aliento dracónico sellado.',
    effectBadge: 'Filo +38% ATK · Purifica',
    vessel: 'aceite_cuero',
    ingredients: [ing(POT_GHAST_TEAR, 2), ing(POT_DRAGON_BREATH, 1), ing(POT_CRYSTAL_VIAL, 2)],
  },
  {
    id: 'aceite_garra_aurea',
    name: 'Aceite de Garra Áurea',
    category: 'Aceites para Armas',
    level: 3,
    stars: 4,
    element: 'Arcano',
    costGold: 900,
    description: 'Ungüento ámbar de resina primordial y melón dorado para golpes letales.',
    effectBadge: 'Filo +28% ATK · CRIT +25%',
    vessel: 'aceite_cuero',
    ingredients: [ing(POT_PRIMORDIAL_RESIN, 2), ing(POT_FERMENTED_EYE, 1), ing(POT_GLISTERING_MELON, 1)],
  },
];

const CURATED_TRIPLE_MAP = new Map<string, PotionRecipe>();

const CURATED_RECIPES: PotionRecipe[] = CURATED_SEEDS.map((seed) => {
  const matKeys = seed.ingredients.map((i) => normalizePotionMaterialKey(i.icon));
  const sortedKey = [...matKeys].sort().join('__');
  const vessel =
    seed.vessel ?? chooseVesselForFormula(seed.category, seed.stars, matKeys);
  const icon = buildPotionSpriteSrc({
    vessel,
    materialKeys: matKeys,
    element: seed.element,
    stars: seed.stars,
  });
  const recipe: PotionRecipe = {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    level: seed.level,
    stars: seed.stars,
    icon,
    element: seed.element,
    elementOrb: ELEMENT_ORBS[seed.element] ?? NATURAL,
    costGold: seed.costGold,
    description: seed.description,
    effectBadge: seed.effectBadge,
    ingredients: seed.ingredients,
  };
  CURATED_TRIPLE_MAP.set(sortedKey, recipe);
  return recipe;
});

function generateTripleName(
  category: PotionCategoryId,
  keys: string[],
  usedNames: Set<string>
): string {
  // Order keys by powerTier descending so the main catalyst leads the name
  const ordered = [...keys].sort((a, b) => {
    const pa = ALCHEMY_PROFILES[a]?.powerTier ?? 1;
    const pb = ALCHEMY_PROFILES[b]?.powerTier ?? 1;
    return pb - pa || a.localeCompare(b);
  });

  const p0 = ALCHEMY_PROFILES[ordered[0]];
  const p1 = ALCHEMY_PROFILES[ordered[1]];
  const p2 = ALCHEMY_PROFILES[ordered[2]];

  const prefixByCategory: Record<PotionCategoryId, string[]> = {
    Pociones: ['Poción', 'Brebaje', 'Tónico', 'Infusión', 'Pócima'],
    Elixires: ['Elixir', 'Filtro', 'Néctar', 'Destilado', 'Quintaesencia'],
    Encantamientos: ['Runa', 'Sello', 'Glifo', 'Talismán', 'Conjuro'],
    'Aceites para Armas': ['Aceite', 'Ungüento', 'Bálsamo', 'Barniz', 'Frote'],
    Venenos: ['Veneno', 'Toxina', 'Ponzoña', 'Licor Sombrío', 'Ácido'],
  };

  const hash = ordered.join('').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const prefixes = prefixByCategory[category];
  const prefix = prefixes[hash % prefixes.length];

  const candidates = [
    `${prefix} ${p0.adj} de ${p1.noun} y ${p2.noun}`,
    `${prefix} de ${p0.shortName} con ${p1.noun}`,
    `${prefix} ${p2.adj} de ${p0.noun} y ${p1.noun}`,
    `${prefix} de ${p0.noun}, ${p1.noun} y ${p2.noun}`,
    `${prefix} ${p0.adj} de ${p1.shortName} (${p2.adj})`,
  ];

  for (const cand of candidates) {
    if (!usedNames.has(cand)) {
      usedNames.add(cand);
      return cand;
    }
  }
  const fallback = `${prefix} de ${p0.shortName}, ${p1.shortName} y ${p2.shortName}`;
  usedNames.add(fallback);
  return fallback;
}

function buildAllThreeIngredientRecipes(): PotionRecipe[] {
  const all: PotionRecipe[] = [...CURATED_RECIPES];
  const usedNames = new Set<string>(CURATED_RECIPES.map((r) => r.name));
  const mats = POTION_MATERIALS_CATALOG;

  for (let i = 0; i < mats.length; i++) {
    for (let j = i + 1; j < mats.length; j++) {
      for (let k = j + 1; k < mats.length; k++) {
        const triple = [mats[i], mats[j], mats[k]];
        const keys = triple.map((m) => normalizePotionMaterialKey(m.icon)).sort();
        const canonicalKey = keys.join('__');
        if (CURATED_TRIPLE_MAP.has(canonicalKey)) continue;

        const { category, element, stars, level, costGold } = classifyCombination(keys);
        const name = generateTripleName(category, keys, usedNames);
        const { effectBadge, effectSentence } = buildEffectMeta(category, stars, keys);

        const p0 = ALCHEMY_PROFILES[keys[0]];
        const p1 = ALCHEMY_PROFILES[keys[1]];
        const p2 = ALCHEMY_PROFILES[keys[2]];
        const description = `${effectSentence} Combina ${p0.loreFrag}, ${p1.loreFrag} y ${p2.loreFrag}.`;

        const ingredients: PotionIngredientSpec[] = triple.map((m) => ({
          icon: m.icon,
          name: m.name,
          need: 1,
        }));

        const icon = makeRecipeSprite(
          category,
          element,
          stars,
          triple.map((m) => m.icon)
        );

        all.push({
          id: `combo_${canonicalKey}`,
          name,
          category,
          level,
          stars,
          icon,
          element,
          elementOrb: ELEMENT_ORBS[element] ?? NATURAL,
          costGold,
          description,
          effectBadge,
          ingredients,
        });
      }
    }
  }

  return all;
}

/** Todas las 455 combinaciones únicas de 3 ingredientes distintos (20 clásicas + 435 combinatorias). */
export const POTION_RECIPES: readonly PotionRecipe[] = buildAllThreeIngredientRecipes();

export const TOTAL_POTION_RECIPES = POTION_RECIPES.length; // 455
export const TOTAL_ALL_POTION_COMBOS = 15 + 105 + POTION_RECIPES.length; // 575

/**
 * Busca recetas de la Botica cuyos 3 ingredientes coincidan
 * exactamente con los 3 materiales colocados a mano (sin importar el orden).
 */
export function findMatchingPotionRecipes(icons: string[]): PotionRecipe[] {
  if (icons.length !== 3) return [];
  const placedSet = new Set(icons);
  if (placedSet.size !== 3) return [];
  return POTION_RECIPES.filter((recipe) => {
    if (recipe.ingredients.length !== 3) return false;
    return recipe.ingredients.every((spec) => placedSet.has(spec.icon));
  });
}

const SINGLE_INGREDIENT_META: Record<
  string,
  { name: string; category: PotionCategoryId; description: string }
> = {
  frost_lotus: {
    name: 'Esencia Gélida de Loto',
    category: 'Elixires',
    description: 'Extracto frío de loto de escarcha que templa la resistencia mágica.',
  },
  silverleaf: {
    name: 'Tintura Curativa de Hojaplata',
    category: 'Pociones',
    description: 'Infusión sencilla y fiable de hojaplata para sanar heridas leves.',
  },
  kingsblood: {
    name: 'Extracto de Sangrerregia',
    category: 'Pociones',
    description: 'Concentrado rojo de sangrerregia que acelera el pulso en combate.',
  },
  nether_wart: {
    name: 'Caldo Base de Verruga Abisal',
    category: 'Pociones',
    description: 'Base alquímica clásica destilada de verruga abisal pura.',
  },
  blaze_powder: {
    name: 'Aceite Ardiente de Blaze',
    category: 'Aceites para Armas',
    description: 'Frote ígneo rápido que prende chispas de blaze sobre el filo.',
  },
  magma_cream: {
    name: 'Ungüento Denso de Magma',
    category: 'Aceites para Armas',
    description: 'Capa volcánica espesa resistente a golpes y llamas.',
  },
  ghast_tear: {
    name: 'Lágrima Etérea Purificada',
    category: 'Elixires',
    description: 'Gota luminosa destilada que regenera vitalidad y despeja la mente.',
  },
  fermented_eye: {
    name: 'Toxina Simple de Ojo Fermentado',
    category: 'Venenos',
    description: 'Veneno rápido extraído de ojo fermentado sin diluir.',
  },
  glowstone_dust: {
    name: 'Runa Brillante de Polvo Áureo',
    category: 'Encantamientos',
    description: 'Sello elemental luminoso inscrito con polvo de piedra brillante.',
  },
  moon_dew: {
    name: 'Sello Nocturno de Rocío Lunar',
    category: 'Encantamientos',
    description: 'Tinta lunar condensada en un glifo sereno de concentración.',
  },
  primordial_resin: {
    name: 'Talismán de Resina Primordial',
    category: 'Encantamientos',
    description: 'Ámbar antiguo solidificado con energía arcana latente.',
  },
  astral_core: {
    name: 'Elixir Puro de Núcleo Astral',
    category: 'Elixires',
    description: 'Destilado estelar puro de potencia celestial concentrada.',
  },
  crystal_vial: {
    name: 'Agua Purificada de Vial',
    category: 'Pociones',
    description: 'Agua cristalina energizada en frasco de latón de la botica.',
  },
  glistering_melon: {
    name: 'Néctar Dorado de Melón',
    category: 'Pociones',
    description: 'Zumo dorado refrescante de propiedades restauradoras.',
  },
  dragon_breath: {
    name: 'Bálsamo Puro de Aliento Dracónico',
    category: 'Aceites para Armas',
    description: 'Vaho púrpura dracónico condensado para ungir armas de élite.',
  },
};

/**
 * Resuelve cualquier combinación de 1 o 2 ingredientes (15 simples + 105 pares)
 * generando un nombre único, efecto, lore y sprite dinámico de resultado.
 */
export function buildImprovisedPotion(
  ingredients: readonly { icon: string; name: string }[]
): PotionRecipe {
  const keys = ingredients.map((i) => normalizePotionMaterialKey(i.icon)).sort();

  if (ingredients.length === 1) {
    const key = keys[0];
    const singleMeta = SINGLE_INGREDIENT_META[key];
    const profile = ALCHEMY_PROFILES[key];
    const category = singleMeta?.category ?? profile?.categoryBias ?? 'Pociones';
    const element = profile?.elementBias ?? 'Natural';
    const stars = profile?.powerTier >= 3 ? 3 : 2;
    const { effectBadge, effectSentence } = buildEffectMeta(category, stars, keys);

    return {
      id: `single_${key}`,
      name: singleMeta?.name ?? `Esencia de ${ingredients[0].name}`,
      category,
      level: 1,
      stars,
      icon: makeRecipeSprite(category, element, stars, [ingredients[0].icon]),
      element,
      elementOrb: ELEMENT_ORBS[element] ?? NATURAL,
      costGold: 140 + (profile?.powerTier ?? 1) * 40,
      description: singleMeta?.description ?? effectSentence,
      effectBadge,
      ingredients: [{ icon: ingredients[0].icon, name: ingredients[0].name, need: 1 }],
    };
  }

  // 2 ingredientes (105 combinaciones únicas) -> o fallback seguro
  const { category, element, stars, level, costGold } = classifyCombination(keys);
  const { effectBadge, effectSentence } = buildEffectMeta(category, stars, keys);

  const ordered = [...keys].sort((a, b) => {
    const pa = ALCHEMY_PROFILES[a]?.powerTier ?? 1;
    const pb = ALCHEMY_PROFILES[b]?.powerTier ?? 1;
    return pb - pa || a.localeCompare(b);
  });
  const p0 = ALCHEMY_PROFILES[ordered[0]];
  const p1 = ALCHEMY_PROFILES[ordered[1] ?? ordered[0]];

  const dualPrefix: Record<PotionCategoryId, string> = {
    Pociones: 'Brebaje Dual',
    Elixires: 'Elixir Bifásico',
    Encantamientos: 'Glifo Dual',
    'Aceites para Armas': 'Aceite Doble',
    Venenos: 'Toxina Doble',
  };

  const name = `${dualPrefix[category]} de ${p0?.shortName ?? ingredients[0].name} y ${p1?.noun ?? 'Esencia'}`;
  const description = `${effectSentence} Mezcla equilibrada de ${p0?.loreFrag ?? ingredients[0].name} con ${p1?.loreFrag ?? 'reactivo'}.`;

  return {
    id: `pair_${keys.join('__')}`,
    name,
    category,
    level,
    stars,
    icon: makeRecipeSprite(
      category,
      element,
      stars,
      ingredients.map((i) => i.icon)
    ),
    element,
    elementOrb: ELEMENT_ORBS[element] ?? NATURAL,
    costGold,
    description,
    effectBadge,
    ingredients: ingredients.map((i) => ({ icon: i.icon, name: i.name, need: 1 })),
  };
}
