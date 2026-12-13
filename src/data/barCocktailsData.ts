import {
  COOKING_INGREDIENTS,
  CookingIngredient,
  IngredientCategory,
  VALID_INGREDIENT_IDS,
} from './cookingData';
import type { DndDamageType } from '../types/dndCombatDamage';
import { DND_DAMAGE_TYPES_REGISTRY } from '../types/dndCombatDamage';
import type {
  CocktailSpecialMutator,
  CombatConsumableDefinition,
  CombatDamageConversion,
  DamageConversionScope,
} from '../types/combatConsumables';
import type { CocktailVesselKind } from '../utils/cocktailSpriteCompositor';
import { safeGetJSON, safeStorage } from '../utils/storage';

export type BarDrinkCategory =
  | 'Cerveza'
  | 'Vino y Sidra'
  | 'Destilado'
  | 'Cóctel';

export interface BarCocktailRecipe {
  id: string;
  name: string;
  icon: string;
  vessel: CocktailVesselKind;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  drinkCategory: BarDrinkCategory;
  buffBadge: string;
  buffDescription: string;
  lore: string;
  requiredCategories: IngredientCategory[];
  specificIngredientIds: string[];
  shelfItemId: string;
  damageConversion: CombatDamageConversion;
  mutator: CocktailSpecialMutator;
  mutatorLabel: string;
  atkMultiplier?: number;
  defMultiplier?: number;
  critRateBonus?: number;
  critDamageBonus?: number;
  lifestealRate?: number;
  shieldHp?: number;
  immediateHeal?: number;
  regenPerTurn?: number;
  ultGaugeBonus?: number;
  pierceDefense?: boolean;
  evadeNextHit?: boolean;
  purifyDebuffs?: boolean;
  goldXpMultiplier?: number;
}

export interface BarAffectionData {
  points: number;
  level: number;
  unlockedBonuses: string[];
}

export const BAR_COCKTAIL_ID_PREFIX = 'cocktail_ing_';

const BAR_AFFECTION_KEY = 'cdd_tavern_bar_affection_v1';
const DISCOVERED_COCKTAILS_KEY = 'cdd_tavern_discovered_cocktails_v1';

const MUTATOR_META: Record<
  CocktailSpecialMutator,
  { label: string; badge: string; desc: string }
> = {
  thermal_shock: {
    label: 'Choque Térmico (+15% vs Ardor/Escarcha)',
    badge: 'Choque Térmico',
    desc: 'Si el objetivo arde o sufre escarcha, los ataques convertidos infligen +15% de daño adicional.',
  },
  overload_orb: {
    label: 'Sobrecarga Etérea (+1 Orbe Ulti)',
    badge: 'Orbe Extra',
    desc: 'Cada ataque convertido tiene 45% (100% en Crítico) de otorgar +1 Orbe Definitivo.',
  },
  crit_shield: {
    label: 'Égida Crítica (+18 Escudo en Crítico)',
    badge: 'Escudo Crítico',
    desc: 'Asestar un golpe crítico crea un escudo protector de +18 PV sobre el héroe activo.',
  },
  drain_enemy_orb: {
    label: 'Sifón de Orbes (Drena Definitivo Rival)',
    badge: 'Drena Ulti',
    desc: 'Cada ataque convertido drena 1 orbe de definitivo al enemigo y debilita su ataque.',
  },
  cross_corrosion: {
    label: 'Corrosión Cruzada (-12% DEF acumulable)',
    badge: 'Rompe-DEF',
    desc: 'Cada impacto disuelve la defensa enemiga en -12% acumulable durante el combate.',
  },
  vampiric_siphon: {
    label: 'Sifón Carmesí (+15% Drenaje Vital)',
    badge: 'Drenaje +15%',
    desc: 'Absorbe el 15% del daño convertido como curación instantánea para el héroe.',
  },
  echo_detonate: {
    label: 'Eco Elemental (+18% Daño Verdadero)',
    badge: 'Eco +18%',
    desc: 'Tras cada ataque, libera un segundo impacto de eco elemental por el 18% del daño sin defensa.',
  },
  thorns_counter: {
    label: 'Contraataque Alquímico (22% Reflejo)',
    badge: 'Reflejo 22%',
    desc: 'Al recibir un golpe enemigo, devuelve el 22% del daño convertido al elemento del cóctel.',
  },
};

function makeRealRecipe(cfg: {
  ids: string[];
  name: string;
  vessel: CocktailVesselKind;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  drinkCategory: BarDrinkCategory;
  from: DamageConversionScope;
  to: DndDamageType;
  convertedBonusPct: number;
  boostNativeToo?: boolean;
  mutator: CocktailSpecialMutator;
  lore: string;
  atkMultiplier?: number;
  defMultiplier?: number;
  critRateBonus?: number;
  critDamageBonus?: number;
  lifestealRate?: number;
  shieldHp?: number;
  immediateHeal?: number;
  regenPerTurn?: number;
  ultGaugeBonus?: number;
  pierceDefense?: boolean;
  evadeNextHit?: boolean;
  purifyDebuffs?: boolean;
  goldXpMultiplier?: number;
}): BarCocktailRecipe {
  const sorted = [...cfg.ids].sort();
  const shelfItemId = `${BAR_COCKTAIL_ID_PREFIX}${sorted.join('__')}`;
  const toMeta = DND_DAMAGE_TYPES_REGISTRY[cfg.to];
  const fromText =
    cfg.from === 'all'
      ? 'Todo'
      : cfg.from === 'physical'
        ? 'Físico'
        : cfg.from === 'elemental'
          ? 'Elemental'
          : cfg.from.map((t) => DND_DAMAGE_TYPES_REGISTRY[t]?.nameEs || t).join('/');

  const convLabel = `${fromText} → ${toMeta.icon} ${toMeta.nameEs}`;
  const bonusPctLabel = Math.round(cfg.convertedBonusPct * 100);
  const mutInfo = MUTATOR_META[cfg.mutator];

  const categories = Array.from(
    new Set(
      sorted
        .map((id) => COOKING_INGREDIENTS.find((i) => i.id === id)?.category)
        .filter((c): c is IngredientCategory => Boolean(c))
    )
  );

  return {
    id: `bar_${sorted.join('__')}`,
    name: cfg.name,
    icon: `/assets/drinks/bar_${sorted.join('__')}.webp`,
    vessel: cfg.vessel,
    rarity: cfg.rarity,
    drinkCategory: cfg.drinkCategory,
    buffBadge: `${convLabel} (+${bonusPctLabel}%) · ${mutInfo.badge}`,
    buffDescription: `Convierte daño de ${fromText} en ${toMeta.nameEs} (+${bonusPctLabel}% potencia). ${mutInfo.desc}`,
    lore: cfg.lore,
    requiredCategories: categories,
    specificIngredientIds: sorted,
    shelfItemId,
    damageConversion: {
      from: cfg.from,
      to: cfg.to,
      convertedBonusPct: cfg.convertedBonusPct,
      boostNativeToo: cfg.boostNativeToo ?? true,
      label: convLabel,
    },
    mutator: cfg.mutator,
    mutatorLabel: mutInfo.label,
    atkMultiplier: cfg.atkMultiplier,
    defMultiplier: cfg.defMultiplier,
    critRateBonus: cfg.critRateBonus,
    critDamageBonus: cfg.critDamageBonus,
    lifestealRate: cfg.lifestealRate,
    shieldHp: cfg.shieldHp,
    immediateHeal: cfg.immediateHeal,
    regenPerTurn: cfg.regenPerTurn,
    ultGaugeBonus: cfg.ultGaugeBonus,
    pierceDefense: cfg.pierceDefense,
    evadeNextHit: cfg.evadeNextHit,
    purifyDebuffs: cfg.purifyDebuffs,
    goldXpMultiplier: cfg.goldXpMultiplier,
  };
}

/**
 * Catálogo exclusivo de CÓCTELES Y ALCOHOLES REALES (IBA & Clásicos de Taberna).
 * Cubre las 13 conversiones elementales y físicas de D&D además de transmutaciones totales.
 */
export const BAR_SIGNATURE_COCKTAILS: BarCocktailRecipe[] = [
  // --- BEBIDAS BASE REALES (1 Y 2 INGREDIENTES) ---
  makeRealRecipe({
    ids: ['ing_harina_trigo'],
    name: 'Cerveza Rubia Artesanal',
    vessel: 'mug',
    rarity: 'R',
    drinkCategory: 'Cerveza',
    from: ['piercing'],
    to: 'bludgeoning',
    convertedBonusPct: 0.24,
    mutator: 'thorns_counter',
    shieldHp: 20,
    lore: 'Cerveza dorada fermentada con malta de trigo y lúpulo suave; todo un clásico de taberna.',
  }),
  makeRealRecipe({
    ids: ['ing_manzana_roja'],
    name: 'Sidra de Manzana (Hard Cider)',
    vessel: 'goblet',
    rarity: 'R',
    drinkCategory: 'Vino y Sidra',
    from: ['fire'],
    to: 'cold',
    convertedBonusPct: 0.25,
    mutator: 'thermal_shock',
    defMultiplier: 0.9,
    lore: 'Mosto fermentado de manzanas rojas frescas, espumoso y refrescante en cada trago.',
  }),
  makeRealRecipe({
    ids: ['ing_bayas_heladas'],
    name: 'Vino Tinto de Cosecha',
    vessel: 'goblet',
    rarity: 'SR',
    drinkCategory: 'Vino y Sidra',
    from: ['radiant'],
    to: 'necrotic',
    convertedBonusPct: 0.28,
    mutator: 'vampiric_siphon',
    lifestealRate: 0.14,
    lore: 'Vino tinto de cuerpo intenso y taninos maduros fermentado a partir de bayas oscuras.',
  }),
  makeRealRecipe({
    ids: ['ing_arroz_grano'],
    name: 'Sake Clásico',
    vessel: 'flute',
    rarity: 'R',
    drinkCategory: 'Destilado',
    from: ['psychic'],
    to: 'force',
    convertedBonusPct: 0.25,
    mutator: 'overload_orb',
    pierceDefense: true,
    lore: 'Bebida tradicional japonesa obtenida por fermentación pura de arroz pulido.',
  }),
  makeRealRecipe({
    ids: ['ing_patata_montana'],
    name: 'Vodka Norteño',
    vessel: 'rocks',
    rarity: 'R',
    drinkCategory: 'Destilado',
    from: 'physical',
    to: 'cold',
    convertedBonusPct: 0.25,
    mutator: 'thermal_shock',
    critRateBonus: 0.08,
    lore: 'Destilado cristalino de patata, servido bien frío para templar los golpes.',
  }),
  makeRealRecipe({
    ids: ['ing_hierbas_bosque', 'ing_limon_dorado'],
    name: 'Gin Tonic',
    vessel: 'hurricane',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: ['thunder'],
    to: 'lightning',
    convertedBonusPct: 0.3,
    mutator: 'overload_orb',
    critRateBonus: 0.15,
    lore: 'Ginebra destilada con enebro y hierbas botánicas, tónica burbujeante y piel de limón.',
  }),
  makeRealRecipe({
    ids: ['ing_arroz_grano', 'ing_masa_madre'],
    name: 'Sake Junmai',
    vessel: 'flute',
    rarity: 'SR',
    drinkCategory: 'Destilado',
    from: ['psychic'],
    to: 'force',
    convertedBonusPct: 0.31,
    mutator: 'overload_orb',
    pierceDefense: true,
    lore: 'Sake artesanal puro elaborado únicamente con arroz, agua y fermento de masa madre.',
  }),
  makeRealRecipe({
    ids: ['ing_harina_trigo', 'ing_patata_montana'],
    name: 'Cerveza Pilsner',
    vessel: 'mug',
    rarity: 'R',
    drinkCategory: 'Cerveza',
    from: ['piercing'],
    to: 'bludgeoning',
    convertedBonusPct: 0.28,
    mutator: 'thorns_counter',
    shieldHp: 28,
    lore: 'Lager pálida de estilo checo, limpia y lupulada, ideal para transformar estocadas en mazazos.',
  }),
  makeRealRecipe({
    ids: ['ing_bayas_heladas', 'ing_limon_dorado'],
    name: 'Tinto de Verano',
    vessel: 'hurricane',
    rarity: 'R',
    drinkCategory: 'Vino y Sidra',
    from: ['fire'],
    to: 'cold',
    convertedBonusPct: 0.27,
    mutator: 'thermal_shock',
    defMultiplier: 0.88,
    lore: 'Clásico español de vino tinto frío combinado con gaseosa de limón.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_masa_madre'],
    name: 'Hidromiel (Mead)',
    vessel: 'mug',
    rarity: 'SR',
    drinkCategory: 'Vino y Sidra',
    from: ['lightning'],
    to: 'thunder',
    convertedBonusPct: 0.3,
    mutator: 'drain_enemy_orb',
    ultGaugeBonus: 1,
    lore: 'La bebida fermentada más antigua de la historia: agua, miel/azúcar y levadura viva.',
  }),
  makeRealRecipe({
    ids: ['ing_hierbas_bosque', 'ing_sal_glacial'],
    name: 'Americano (IBA)',
    vessel: 'rocks',
    rarity: 'R',
    drinkCategory: 'Cóctel',
    from: ['acid'],
    to: 'poison',
    convertedBonusPct: 0.28,
    mutator: 'cross_corrosion',
    critRateBonus: 0.1,
    lore: 'Cóctel oficial IBA: bíter de hierbas Campari, vermú rojo y un golpe de soda mineral.',
  }),

  // --- CONVERSIONES DIRECTAS POR PARES D&D (CÓCTELES CLÁSICOS REALES) ---
  makeRealRecipe({
    ids: ['ing_canela', 'ing_especias_dragon', 'ing_harina_trigo'],
    name: 'Fireball Cinnamon Whisky',
    vessel: 'rocks',
    rarity: 'SSR',
    drinkCategory: 'Destilado',
    from: ['cold'],
    to: 'fire',
    convertedBonusPct: 0.35,
    mutator: 'thermal_shock',
    atkMultiplier: 1.18,
    critRateBonus: 0.1,
    lore: 'Whisky de grano infusionado con canela ardiente y toque especiado; convierte el frío en fuego.',
  }),
  makeRealRecipe({
    ids: ['ing_bayas_heladas', 'ing_limon_dorado', 'ing_sal_glacial'],
    name: 'Frozen Blue Margarita',
    vessel: 'martini',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['fire'],
    to: 'cold',
    convertedBonusPct: 0.35,
    mutator: 'thermal_shock',
    defMultiplier: 0.85,
    critRateBonus: 0.12,
    lore: 'Margarita granizada con tequila, bayas azules, zumo de limón y corona de sal marina.',
  }),
  makeRealRecipe({
    ids: ['ing_harina_trigo', 'ing_masa_madre', 'ing_pan_rustico'],
    name: 'Irish Stout (Cerveza Negra)',
    vessel: 'mug',
    rarity: 'SR',
    drinkCategory: 'Cerveza',
    from: ['lightning'],
    to: 'thunder',
    convertedBonusPct: 0.32,
    mutator: 'drain_enemy_orb',
    atkMultiplier: 1.15,
    lore: 'Cerveza negra irlandesa cremosa de cebada muy tostada y notas de corteza horneada.',
  }),
  makeRealRecipe({
    ids: ['ing_hortalizas_huerto', 'ing_limon_dorado', 'ing_sal_glacial'],
    name: 'Dry Martini (IBA)',
    vessel: 'martini',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['poison'],
    to: 'acid',
    convertedBonusPct: 0.32,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'Ginebra y vermú seco bien fríos, servidos con aceituna de salmuera o piel de limón.',
  }),
  makeRealRecipe({
    ids: ['ing_ajo_silvestre', 'ing_canela', 'ing_hierbas_bosque'],
    name: 'Jägermeister (Licor de Hierbas)',
    vessel: 'bottle',
    rarity: 'SR',
    drinkCategory: 'Destilado',
    from: ['acid'],
    to: 'poison',
    convertedBonusPct: 0.31,
    mutator: 'cross_corrosion',
    critRateBonus: 0.14,
    lore: 'Kräuterlikör alemán macerado con 56 hierbas, raíces amargas, cortezas y canela.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_huevos_corral', 'ing_leche_fresca'],
    name: 'Eggnog (Ponche de Huevo)',
    vessel: 'goblet',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['necrotic'],
    to: 'radiant',
    convertedBonusPct: 0.34,
    mutator: 'crit_shield',
    immediateHeal: 35,
    purifyDebuffs: true,
    lore: 'Ponche festivo tradicional de leche entera, yema batida, azúcar y destilado añejo.',
  }),
  makeRealRecipe({
    ids: ['ing_bayas_heladas', 'ing_limon_dorado', 'ing_manzana_roja'],
    name: 'Sangría Clásica',
    vessel: 'goblet',
    rarity: 'SSR',
    drinkCategory: 'Vino y Sidra',
    from: ['radiant'],
    to: 'necrotic',
    convertedBonusPct: 0.34,
    mutator: 'vampiric_siphon',
    lifestealRate: 0.2,
    lore: 'Vino tinto macerado con manzana troceada, bayas rojas y cítricos frescos.',
  }),
  makeRealRecipe({
    ids: ['ing_fresas_bosque', 'ing_huevos_corral', 'ing_limon_dorado'],
    name: 'Clover Club (IBA)',
    vessel: 'martini',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['force'],
    to: 'psychic',
    convertedBonusPct: 0.35,
    mutator: 'echo_detonate',
    critDamageBonus: 0.32,
    lore: 'Clásico pre-ley seca de Filadelfia: ginebra, sirope de bayas rojas, limón y espuma de huevo.',
  }),
  makeRealRecipe({
    ids: ['ing_carne_roja', 'ing_limon_dorado', 'ing_pimienta_negra'],
    name: 'Bull Shot (Vodka & Consomé)',
    vessel: 'rocks',
    rarity: 'R',
    drinkCategory: 'Cóctel',
    from: ['slashing'],
    to: 'piercing',
    convertedBonusPct: 0.28,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'Cóctel clásico de 1953 creado en Detroit: vodka sobre consomé de carne con limón y pimienta.',
  }),
  makeRealRecipe({
    ids: ['ing_carne_ahumada', 'ing_hortalizas_huerto', 'ing_pimienta_negra'],
    name: 'Bacon Bloody Mary',
    vessel: 'hurricane',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: ['bludgeoning'],
    to: 'slashing',
    convertedBonusPct: 0.32,
    mutator: 'vampiric_siphon',
    atkMultiplier: 1.2,
    lore: 'Variante gastronómica real del Bloody Mary coronada con carne ahumada crujiente y pimienta.',
  }),

  // --- CONVERSIONES FÍSICO -> ELEMENTAL (CÓCTELES CLÁSICOS REALES) ---
  makeRealRecipe({
    ids: ['ing_especias_dragon', 'ing_harina_trigo', 'ing_limon_dorado'],
    name: 'Michelada Picante',
    vessel: 'mug',
    rarity: 'SR',
    drinkCategory: 'Cerveza',
    from: 'physical',
    to: 'fire',
    convertedBonusPct: 0.32,
    mutator: 'thermal_shock',
    atkMultiplier: 1.18,
    lore: 'Preparado mexicano con cerveza rubia bien fría, zumo de limón fresco, salsa picante y chile.',
  }),
  makeRealRecipe({
    ids: ['ing_limon_dorado', 'ing_patata_montana', 'ing_sal_glacial'],
    name: 'Vodka Martini (Agitado)',
    vessel: 'martini',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: 'physical',
    to: 'cold',
    convertedBonusPct: 0.32,
    mutator: 'thermal_shock',
    defMultiplier: 0.85,
    lore: 'Vodka frío agitado vigorosamente con hielo, piel de limón y una pizca de salmuera.',
  }),
  makeRealRecipe({
    ids: ['ing_especias_dragon', 'ing_limon_dorado', 'ing_patata_montana'],
    name: 'Moscow Mule (IBA)',
    vessel: 'mug',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: 'physical',
    to: 'lightning',
    convertedBonusPct: 0.32,
    mutator: 'overload_orb',
    critRateBonus: 0.18,
    lore: 'Vodka, cerveza especiada de jengibre picante y zumo de lima fresca servido en jarra metálica.',
  }),
  makeRealRecipe({
    ids: ['ing_hierbas_bosque', 'ing_huevos_corral', 'ing_leche_fresca'],
    name: 'Ramos Gin Fizz (IBA)',
    vessel: 'flute',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: 'physical',
    to: 'radiant',
    convertedBonusPct: 0.34,
    mutator: 'crit_shield',
    immediateHeal: 32,
    lore: 'Icónico cóctel de Nueva Orleans batido largamente con ginebra botánica, nata, leche y clara de huevo.',
  }),
  makeRealRecipe({
    ids: ['ing_cangrejo_cueva', 'ing_hortalizas_huerto', 'ing_pimienta_negra'],
    name: 'Bloody Caesar',
    vessel: 'hurricane',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: 'physical',
    to: 'acid',
    convertedBonusPct: 0.35,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'Cóctel oficial de Canadá: vodka, jugo de tomate con caldo de marisco y pimienta negra.',
  }),

  // --- TRANSMUTACIÓN TOTAL (TODO -> CADA UNO DE LOS 13 TIPOS D&D) ---
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_canela', 'ing_mantequilla_salada'],
    name: 'Hot Buttered Rum',
    vessel: 'mug',
    rarity: 'UR',
    drinkCategory: 'Cóctel',
    from: 'all',
    to: 'fire',
    convertedBonusPct: 0.38,
    mutator: 'thermal_shock',
    atkMultiplier: 1.24,
    lore: 'Receta histórica invernal de ron añejo fundido con mantequilla salada, azúcar moreno y canela.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_fresas_bosque', 'ing_limon_dorado'],
    name: 'Daiquiri de Fresa',
    vessel: 'hurricane',
    rarity: 'UR',
    drinkCategory: 'Cóctel',
    from: 'all',
    to: 'cold',
    convertedBonusPct: 0.38,
    mutator: 'thermal_shock',
    defMultiplier: 0.8,
    critRateBonus: 0.15,
    lore: 'Versión clásica granizada del Daiquiri IBA: ron blanco, fresas frescas, zumo de limón y azúcar.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_limon_dorado', 'ing_patata_montana'],
    name: 'Lemon Drop Martini (IBA)',
    vessel: 'martini',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: 'all',
    to: 'lightning',
    convertedBonusPct: 0.35,
    mutator: 'overload_orb',
    critRateBonus: 0.22,
    lore: 'Cóctel contemporáneo IBA de vodka puro, zumo de limón ácido y borde dulce azucarado.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_masa_madre', 'ing_pan_rustico'],
    name: 'Kvas Tradicional',
    vessel: 'mug',
    rarity: 'SSR',
    drinkCategory: 'Cerveza',
    from: 'all',
    to: 'thunder',
    convertedBonusPct: 0.35,
    mutator: 'drain_enemy_orb',
    ultGaugeBonus: 1,
    lore: 'Bebida fermentada tradicional de Europa del Este hecha con pan rústico tostado, masa madre y azúcar.',
  }),
  makeRealRecipe({
    ids: ['ing_ajo_silvestre', 'ing_hortalizas_huerto', 'ing_pimienta_negra'],
    name: 'Bloody Mary (IBA)',
    vessel: 'hurricane',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: 'all',
    to: 'acid',
    convertedBonusPct: 0.36,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'El rey de los cócteles salados IBA: vodka con jugo de tomate/hortalizas, ajo, especias y pimienta.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_canela', 'ing_hierbas_bosque'],
    name: 'Absenta (Hada Verde)',
    vessel: 'bottle',
    rarity: 'UR',
    drinkCategory: 'Destilado',
    from: 'all',
    to: 'poison',
    convertedBonusPct: 0.38,
    mutator: 'cross_corrosion',
    regenPerTurn: 10,
    lore: 'Destilado histórico de ajenjo y anís servido con el ritual del terrón de azúcar disuelto.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_bayas_heladas', 'ing_canela'],
    name: 'Glühwein (Vino Caliente)',
    vessel: 'goblet',
    rarity: 'UR',
    drinkCategory: 'Vino y Sidra',
    from: 'all',
    to: 'necrotic',
    convertedBonusPct: 0.38,
    mutator: 'vampiric_siphon',
    lifestealRate: 0.2,
    lore: 'Vino tinto tradicional alemán calentado lentamente con frutos del bosque, canela y azúcar.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_canela', 'ing_manzana_roja'],
    name: 'Sidra Caliente Especiada',
    vessel: 'goblet',
    rarity: 'UR',
    drinkCategory: 'Vino y Sidra',
    from: 'all',
    to: 'radiant',
    convertedBonusPct: 0.38,
    mutator: 'crit_shield',
    immediateHeal: 42,
    purifyDebuffs: true,
    lore: 'Sidra de manzana real hervida a fuego lento con ramas de canela y azúcar dorada.',
  }),
  makeRealRecipe({
    ids: ['ing_arroz_grano', 'ing_azucar', 'ing_masa_madre'],
    name: 'Sake Nigori (Sin Filtrar)',
    vessel: 'flute',
    rarity: 'SSR',
    drinkCategory: 'Destilado',
    from: 'all',
    to: 'force',
    convertedBonusPct: 0.35,
    mutator: 'echo_detonate',
    pierceDefense: true,
    lore: 'Sake japonés blanco y espeso sin filtrar, de sabor dulce natural y fermentación potente.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_bayas_heladas', 'ing_fresas_bosque'],
    name: 'Kir Royale (IBA)',
    vessel: 'flute',
    rarity: 'UR',
    drinkCategory: 'Vino y Sidra',
    from: 'all',
    to: 'psychic',
    convertedBonusPct: 0.38,
    mutator: 'echo_detonate',
    evadeNextHit: true,
    lore: 'Elegante aperitivo francés IBA: licor de bayas rojas y negras rematado con vino espumoso.',
  }),
  makeRealRecipe({
    ids: ['ing_carne_ahumada', 'ing_harina_trigo', 'ing_masa_madre'],
    name: 'Whisky Escocés Ahumado (Peated)',
    vessel: 'rocks',
    rarity: 'SSR',
    drinkCategory: 'Destilado',
    from: 'all',
    to: 'slashing',
    convertedBonusPct: 0.35,
    mutator: 'vampiric_siphon',
    atkMultiplier: 1.22,
    lore: 'Single Malt escocés secado sobre humo de turba, con notas intensas de cereal malteado y humo.',
  }),
  makeRealRecipe({
    ids: ['ing_hortalizas_huerto', 'ing_patata_montana', 'ing_sal_glacial'],
    name: 'Dirty Martini',
    vessel: 'martini',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: 'all',
    to: 'piercing',
    convertedBonusPct: 0.32,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'Clásico moderno de vodka de patata, aceitunas del huerto y generosa salmuera salada.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_leche_fresca', 'ing_mantequilla_salada'],
    name: 'Irish Cream (Crema Irlandesa)',
    vessel: 'rocks',
    rarity: 'SR',
    drinkCategory: 'Destilado',
    from: 'all',
    to: 'bludgeoning',
    convertedBonusPct: 0.32,
    mutator: 'thorns_counter',
    shieldHp: 35,
    lore: 'Licor suave y cremoso a base de whisky irlandés, crema láctea, mantequilla y azúcar.',
  }),

  // --- OTROS CÓCTELES CLÁSICOS REALES ICÓNICOS ---
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_huevos_corral', 'ing_limon_dorado'],
    name: 'Whiskey Sour (IBA)',
    vessel: 'rocks',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['thunder'],
    to: 'lightning',
    convertedBonusPct: 0.34,
    mutator: 'overload_orb',
    critRateBonus: 0.18,
    lore: 'El sour por excelencia de la lista IBA: bourbon, limón fresco, azúcar y espuma de clara de huevo.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_hierbas_bosque', 'ing_limon_dorado'],
    name: 'Mojito Cubano (IBA)',
    vessel: 'hurricane',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: ['fire'],
    to: 'cold',
    convertedBonusPct: 0.32,
    mutator: 'thermal_shock',
    purifyDebuffs: true,
    lore: 'Ron blanco cubano machacado con hierbas frescas (hierbabuena), limón, azúcar y soda.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_leche_fresca', 'ing_patata_montana'],
    name: 'White Russian (IBA)',
    vessel: 'rocks',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: ['necrotic'],
    to: 'force',
    convertedBonusPct: 0.32,
    mutator: 'overload_orb',
    shieldHp: 25,
    lore: 'Clásico contemporáneo IBA de vodka, licor dulce tostado y nata líquida o leche fresca.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_especias_dragon', 'ing_hierbas_bosque'],
    name: 'Old Fashioned (IBA)',
    vessel: 'rocks',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['bludgeoning'],
    to: 'fire',
    convertedBonusPct: 0.34,
    mutator: 'thermal_shock',
    atkMultiplier: 1.2,
    lore: 'Pilar histórico IBA de 1880: whisky bourbon sobre terrón de azúcar con bíter de hierbas y especias.',
  }),
  makeRealRecipe({
    ids: ['ing_hierbas_bosque', 'ing_hortalizas_huerto', 'ing_limon_dorado'],
    name: 'Negroni (IBA)',
    vessel: 'rocks',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['slashing'],
    to: 'fire',
    convertedBonusPct: 0.34,
    mutator: 'thermal_shock',
    critRateBonus: 0.14,
    lore: 'Trío italiano perfecto IBA a partes iguales: ginebra, vermú rojo botánico y bíter amargo con cítrico.',
  }),
  makeRealRecipe({
    ids: ['ing_canela', 'ing_hierbas_bosque', 'ing_hortalizas_huerto'],
    name: 'Chartreuse Verde',
    vessel: 'bottle',
    rarity: 'SSR',
    drinkCategory: 'Destilado',
    from: ['poison'],
    to: 'acid',
    convertedBonusPct: 0.34,
    mutator: 'cross_corrosion',
    pierceDefense: true,
    lore: 'Licor monástico francés destilado desde 1737 con 130 hierbas, plantas botánicas y especias.',
  }),
  makeRealRecipe({
    ids: ['ing_canela', 'ing_hierbas_bosque', 'ing_limon_dorado'],
    name: 'Hot Toddy (IBA)',
    vessel: 'mug',
    rarity: 'SR',
    drinkCategory: 'Cóctel',
    from: ['cold'],
    to: 'fire',
    convertedBonusPct: 0.32,
    mutator: 'thermal_shock',
    immediateHeal: 28,
    lore: 'Bebida caliente tradicional británica con whisky, limón, infusión herbal y rama de canela.',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_canela', 'ing_limon_dorado'],
    name: 'Cuba Libre (IBA)',
    vessel: 'hurricane',
    rarity: 'R',
    drinkCategory: 'Cóctel',
    from: ['radiant'],
    to: 'lightning',
    convertedBonusPct: 0.3,
    mutator: 'overload_orb',
    critRateBonus: 0.12,
    lore: 'Ron blanco con zumo de lima/limón y refresco especiado de cola (azúcar tostado y canela).',
  }),
  makeRealRecipe({
    ids: ['ing_azucar', 'ing_limon_dorado', 'ing_sal_glacial'],
    name: 'Margarita Clásica (IBA)',
    vessel: 'martini',
    rarity: 'SSR',
    drinkCategory: 'Cóctel',
    from: ['acid'],
    to: 'cold',
    convertedBonusPct: 0.34,
    mutator: 'thermal_shock',
    critRateBonus: 0.15,
    lore: 'Tequila blanco, licor de naranja dulce, zumo fresco de lima/limón y copa escarchada en sal.',
  }),
];

const SIGNATURE_BY_SORTED_IDS = new Map<string, BarCocktailRecipe>(
  BAR_SIGNATURE_COCKTAILS.map((c) => [c.specificIngredientIds.slice().sort().join('__'), c])
);

const SIGNATURE_BY_SHELF_ID = new Map<string, BarCocktailRecipe>(
  BAR_SIGNATURE_COCKTAILS.map((c) => [c.shelfItemId, c])
);

export const TOTAL_BAR_SIGNATURES = BAR_SIGNATURE_COCKTAILS.length;

/**
 * Busca la receta real EXACTA correspondiente a los ingredientes colocados.
 * Devuelve `null` si no existe ningún cóctel o alcohol real con esa combinación.
 */
export function findExactBarCocktail(ingredients: CookingIngredient[]): BarCocktailRecipe | null {
  if (!ingredients || ingredients.length === 0) return null;
  const uniqueIds = Array.from(new Set(ingredients.map((i) => i.id))).sort();
  if (uniqueIds.length !== ingredients.length) return null;
  const key = uniqueIds.join('__');
  return SIGNATURE_BY_SORTED_IDS.get(key) || null;
}

/**
 * Devuelve recetas reales sugeridas que contienen TODOS los ingredientes ya colocados
 * y aún pueden completarse en los 3 huecos de la barra.
 */
export function findSuggestedBarCocktails(
  ingredients: CookingIngredient[],
  limit = 4
): BarCocktailRecipe[] {
  if (!ingredients || ingredients.length === 0) {
    return BAR_SIGNATURE_COCKTAILS.slice(0, limit);
  }
  const selectedIds = Array.from(new Set(ingredients.map((i) => i.id)));
  return BAR_SIGNATURE_COCKTAILS.filter((recipe) => {
    const recSet = new Set(recipe.specificIngredientIds);
    return selectedIds.every((id) => recSet.has(id));
  })
    .sort((a, b) => a.specificIngredientIds.length - b.specificIngredientIds.length)
    .slice(0, limit);
}

/**
 * Empareja con una receta real exacta si existe (o la mejor coincidencia real en llamadas legadas).
 */
export function matchBarCocktail(ingredients: CookingIngredient[]): BarCocktailRecipe | null {
  return findExactBarCocktail(ingredients);
}

/**
 * Devuelve únicamente el catálogo oficial de recetas reales de alcoholes y cócteles.
 */
export function getAllBarCocktailCatalog(): BarCocktailRecipe[] {
  return BAR_SIGNATURE_COCKTAILS;
}

export function parseBarCocktailId(itemId: string): string[] | null {
  if (!itemId.startsWith(BAR_COCKTAIL_ID_PREFIX)) return null;
  const raw = itemId.slice(BAR_COCKTAIL_ID_PREFIX.length);
  const parts = raw
    .split('__')
    .filter((id) => VALID_INGREDIENT_IDS.has(id))
    .sort();
  return parts.length >= 1 ? parts : null;
}

function findClosestRealRecipeForLegacyId(ingredientIds: string[]): BarCocktailRecipe {
  const exact = SIGNATURE_BY_SORTED_IDS.get([...ingredientIds].sort().join('__'));
  if (exact) return exact;

  const targetSet = new Set(ingredientIds);
  let best = BAR_SIGNATURE_COCKTAILS[0];
  let bestScore = -1;
  for (const recipe of BAR_SIGNATURE_COCKTAILS) {
    let score = 0;
    for (const id of recipe.specificIngredientIds) {
      if (targetSet.has(id)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = recipe;
    }
  }
  return best;
}

export function buildBarCocktailCombatConsumable(
  itemId: string,
  itemName: string,
  ingredientIds: string[]
): CombatConsumableDefinition {
  const cocktail =
    SIGNATURE_BY_SHELF_ID.get(itemId) || findClosestRealRecipeForLegacyId(ingredientIds);

  return {
    id: itemId,
    name: itemName || cocktail.name,
    foodEffectTitle: `🍸 ${cocktail.name} (${cocktail.damageConversion.label})`,
    foodEffectBadge: cocktail.buffBadge,
    foodBuffType: 'damage_conversion',
    detailedEffect: cocktail.buffDescription,
    atkMultiplier: cocktail.atkMultiplier,
    defMultiplier: cocktail.defMultiplier,
    shieldHp: cocktail.shieldHp,
    immediateHeal: cocktail.immediateHeal,
    regenPerTurn: cocktail.regenPerTurn,
    ultGaugeBonus: cocktail.ultGaugeBonus,
    critRateBonus: cocktail.critRateBonus,
    critDamageBonus: cocktail.critDamageBonus,
    pierceDefense: cocktail.pierceDefense,
    evadeNextHit: cocktail.evadeNextHit,
    purifyDebuffs: cocktail.purifyDebuffs,
    lifestealRate: cocktail.lifestealRate,
    goldXpMultiplier: cocktail.goldXpMultiplier,
    damageConversion: cocktail.damageConversion,
    cocktailMutator: cocktail.mutator,
    cocktailMutatorLabel: cocktail.mutatorLabel,
  };
}

export function loadBarAffection(): BarAffectionData {
  const saved = safeGetJSON<BarAffectionData | null>(BAR_AFFECTION_KEY, null);
  if (saved && typeof saved.points === 'number') {
    return saved;
  }
  return {
    points: 1850,
    level: 10,
    unlockedBonuses: ['Mano Firme de Coctelero', 'Coctelería Clásica'],
  };
}

export function saveBarAffection(data: BarAffectionData): void {
  safeStorage.setItem(BAR_AFFECTION_KEY, JSON.stringify(data));
}

const VALID_BAR_RECIPE_IDS = new Set(BAR_SIGNATURE_COCKTAILS.map((c) => c.id));

export function loadDiscoveredCocktails(): string[] {
  const saved = safeGetJSON<string[] | null>(DISCOVERED_COCKTAILS_KEY, null);
  const starterIds = BAR_SIGNATURE_COCKTAILS.slice(0, 14).map((c) => c.id);
  if (Array.isArray(saved) && saved.length > 0) {
    const validSaved = saved.filter((id) => VALID_BAR_RECIPE_IDS.has(id));
    return Array.from(new Set([...starterIds, ...validSaved]));
  }
  saveDiscoveredCocktails(starterIds);
  return starterIds;
}

export function saveDiscoveredCocktails(ids: string[]): void {
  const validOnly = ids.filter((id) => VALID_BAR_RECIPE_IDS.has(id));
  safeStorage.setItem(DISCOVERED_COCKTAILS_KEY, JSON.stringify(validOnly));
}
