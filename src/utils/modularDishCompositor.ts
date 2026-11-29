import { useEffect, useState } from 'react';
import { normalizeKitchenAssetPath } from '../data/cookingData';

export type ModularDishStyle =
  | 'paella'
  | 'risotto'
  | 'wok'
  | 'rice'
  | 'pizza'
  | 'focaccia'
  | 'quiche'
  | 'empanada'
  | 'pasta'
  | 'croquetas'
  | 'crepes'
  | 'toast'
  | 'revuelto'
  | 'revuelto_exotico'
  | 'tortilla'
  | 'tortilla_exotica'
  | 'potato'
  | 'cheese'
  | 'crema'
  | 'pot'
  | 'platter'
  | 'plate';

interface TrimmedBitmap {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const CANVAS_SIZE = 320;
const OUTPUT_SIZE = 256;

function setBoundedCache<K, V>(map: Map<K, V>, key: K, value: V, max: number): void {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= max) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, value);
}

const composedDishCache = new Map<string, string>();
const composedDishInFlight = new Map<string, Promise<string>>();
const trimmedBitmapCache = new Map<string, Promise<TrimmedBitmap | null>>();
const plateFreeFoodCache = new Map<string, Promise<TrimmedBitmap | null>>();
const chunkVariantsCache = new Map<string, Promise<TrimmedBitmap[]>>();
const strippedBaseCache = new Map<
  string,
  { bmp: TrimmedBitmap; spoonOverlay: TrimmedBitmap | null }
>();
let paellaBasePatchCache: Promise<TrimmedBitmap | null> | null = null;
let pizzaBasePatchCache: Promise<TrimmedBitmap | null> | null = null;
let quicheBasePatchCache: Promise<TrimmedBitmap | null> | null = null;

const BASE_ASSETS = {
  plate: '/src/assets/images/kitchen_ceramic_plate.webp',
  paella: '/src/assets/images/kitchen_paella_pan.webp',
  pot: '/src/assets/images/kitchen_cooking_pot.webp',
  platter: '/src/assets/images/kitchen_roasting_platter.webp',
  tortillaDisc: '/src/assets/images/kitchen_tortilla_disc.webp',
  rice: '/src/assets/images/dish_single_arroz_cazuela.webp',
  risotto: '/src/assets/images/dish_arak_risotto.webp',
  wok: '/src/assets/images/dish_arak_arroz_wok.webp',
  pizza: '/src/assets/images/dish_meat_pizza.webp',
  focaccia: '/src/assets/images/dish_single_focaccia_artesana.webp',
  quiche: '/src/assets/images/dish_meat_quiche.webp',
  empanada: '/src/assets/images/dish_meat_empanada.webp',
  pasta: '/src/assets/images/dish_arak_pasta.webp',
  croquetas: '/src/assets/images/dish_arak_croquetas.webp',
  revuelto: '/src/assets/images/dish_arak_revuelto_queso.webp',
  potato: '/src/assets/images/dish_single_patatas_asadas.webp',
  tortilla: '/src/assets/images/dish_single_tortilla_francesa.webp',
  tortillaExotica: '/src/assets/images/dish_single_tortilla_exotica.webp',
  toast: '/src/assets/images/dish_single_tosta_rustica.webp',
  cheese: '/src/assets/images/dish_single_queso_gratinado.webp',
  crema: '/src/assets/images/dish_single_crema_leche.webp',
  crepes: '/src/assets/images/dish_single_crepes_sencillos.webp',
  verduras: '/src/assets/images/dish_single_verduras_salteado.webp',
  setas: '/src/assets/images/dish_single_setas_salteado.webp',
} as const;

type StripMode =
  | 'direct'
  | 'silver'
  | 'silver_mush'
  | 'ceramic_warm'
  | 'trout'
  | 'crab'
  | 'veggies'
  | 'butter'
  | 'beetles'
  | 'chili'
  | 'meat_terracotta'
  | 'cured_wood'
  | 'boar_brown'
  | 'potato_warm'
  | 'mushroom_warm'
  | 'garlic_oil'
  | 'herbs_warm'
  | 'salt_crystals'
  | 'peppercorns'
  | 'cinnamon'
  | 'grubs_ceramic'
  | 'omelette_gold'
  | 'omelette_exotic'
  | 'cheese_gratin'
  | 'crepe_pastry'
  | 'bread_crumb'
  | 'cream_swirl';

interface FoodCutoutSpec {
  src: string;
  mode: StripMode;
  crop: [number, number, number, number];
  ellipseMask?: [number, number, number, number];
  minIslandPct?: number;
  warmCooked?: boolean;
  carveChunks?: boolean;
  fallback?: Omit<FoodCutoutSpec, 'fallback'>;
}

const FOOD_CUTOUT_SPECS: Record<string, FoodCutoutSpec> = {
  ing_pollo_calidad: {
    src: '/src/assets/images/dish_single_pollo_plancha.webp',
    mode: 'ceramic_warm',
    crop: [0.15, 0.16, 0.85, 0.74],
    minIslandPct: 0.04,
  },
  ing_carne_roja: {
    src: '/assets/items/ing_carne_roja.webp',
    mode: 'silver',
    crop: [0.2, 0.2, 0.8, 0.78],
    warmCooked: true,
    fallback: {
      src: '/src/assets/images/dish_single_ternera_plancha.webp',
      mode: 'meat_terracotta',
      crop: [0.16, 0.22, 0.85, 0.72],
      ellipseMask: [0.51, 0.49, 0.34, 0.23],
      minIslandPct: 0.05,
    },
  },
  ing_carne_ahumada: {
    src: '/assets/items/ing_carne_seca.webp',
    mode: 'silver',
    crop: [0.2, 0.2, 0.8, 0.78],
    minIslandPct: 0.03,
    fallback: {
      src: '/src/assets/images/dish_single_carne_curada.webp',
      mode: 'cured_wood',
      crop: [0.13, 0.21, 0.85, 0.74],
      ellipseMask: [0.49, 0.48, 0.34, 0.25],
      minIslandPct: 0.04,
    },
  },
  ing_lomo_jabali: {
    src: '/assets/items/ing_lomo_jabali.webp',
    mode: 'silver',
    crop: [0.2, 0.2, 0.8, 0.78],
    warmCooked: true,
    fallback: {
      src: '/src/assets/images/dish_single_jabali_plancha.webp',
      mode: 'boar_brown',
      crop: [0.18, 0.16, 0.78, 0.72],
      ellipseMask: [0.48, 0.46, 0.31, 0.25],
      minIslandPct: 0.06,
    },
  },
  ing_carne_devorador: {
    src: '/assets/items/ing_carne_devorador.webp',
    mode: 'silver',
    crop: [0.2, 0.2, 0.8, 0.78],
    warmCooked: true,
    fallback: {
      src: '/src/assets/images/dish_single_solomillo_caza.webp',
      mode: 'silver',
      crop: [0.16, 0.21, 0.84, 0.72],
      ellipseMask: [0.5, 0.47, 0.34, 0.23],
    },
  },
  ing_salmon_helado: {
    src: '/assets/items/ing_salmon_fresco.webp',
    mode: 'silver',
    crop: [0.22, 0.22, 0.78, 0.76],
    warmCooked: true,
    fallback: {
      src: '/src/assets/images/dish_single_salmon_plancha.webp',
      mode: 'ceramic_warm',
      crop: [0.18, 0.22, 0.86, 0.71],
      ellipseMask: [0.54, 0.48, 0.31, 0.21],
      minIslandPct: 0.06,
    },
  },
  ing_trucha_arroyo: {
    src: '/src/assets/images/dish_single_trucha_plancha.webp',
    mode: 'trout',
    crop: [0.15, 0.18, 0.9, 0.78],
    minIslandPct: 0.2,
  },
  ing_cangrejo_cueva: {
    src: '/src/assets/images/dish_single_cangrejo_plancha.webp',
    mode: 'crab',
    crop: [0.15, 0.18, 0.84, 0.72],
    minIslandPct: 0.05,
  },
  ing_patata_montana: {
    src: '/src/assets/images/dish_single_patatas_asadas.webp',
    mode: 'potato_warm',
    crop: [0.14, 0.17, 0.86, 0.72],
    ellipseMask: [0.5, 0.46, 0.34, 0.26],
    minIslandPct: 0.05,
  },
  ing_setas_cueva: {
    src: '/src/assets/images/dish_single_setas_salteado.webp',
    mode: 'mushroom_warm',
    crop: [0.16, 0.21, 0.85, 0.72],
    ellipseMask: [0.5, 0.47, 0.34, 0.24],
    minIslandPct: 0.05,
  },
  ing_hortalizas_huerto: {
    src: '/src/assets/images/dish_single_verduras_salteado.webp',
    mode: 'veggies',
    crop: [0.13, 0.18, 0.87, 0.74],
    ellipseMask: [0.5, 0.47, 0.34, 0.26],
    minIslandPct: 0.03,
  },
  ing_ajo_silvestre: {
    src: '/src/assets/images/dish_single_ajo_salteado.webp',
    mode: 'garlic_oil',
    crop: [0.16, 0.21, 0.79, 0.67],
    ellipseMask: [0.47, 0.45, 0.31, 0.22],
    minIslandPct: 0.04,
  },
  ing_manzana_roja: {
    src: '/src/assets/images/ing_manzana_roja.webp',
    mode: 'direct',
    crop: [0.02, 0.02, 0.98, 0.98],
    minIslandPct: 0.04,
  },
  ing_fresas_bosque: {
    src: '/src/assets/images/ing_fresas_bosque.webp',
    mode: 'direct',
    crop: [0.02, 0.02, 0.98, 0.98],
    carveChunks: true,
    minIslandPct: 0.04,
  },
  ing_limon_dorado: {
    src: '/src/assets/images/ing_limon_dorado.webp',
    mode: 'direct',
    crop: [0.02, 0.02, 0.98, 0.98],
    minIslandPct: 0.04,
  },
  ing_bayas_heladas: {
    src: '/src/assets/images/ing_bayas_heladas.webp',
    mode: 'direct',
    crop: [0.02, 0.02, 0.98, 0.98],
    carveChunks: true,
    minIslandPct: 0.04,
  },
  ing_larvas_araknoide: {
    src: '/src/assets/images/dish_single_larvas_salteadas.webp',
    mode: 'grubs_ceramic',
    crop: [0.18, 0.18, 0.82, 0.7],
    ellipseMask: [0.5, 0.45, 0.32, 0.25],
    minIslandPct: 0.05,
    carveChunks: true,
  },
  ing_bichos_tesoro: {
    src: '/src/assets/images/dish_single_insectos_dorados.webp',
    mode: 'beetles',
    crop: [0.15, 0.2, 0.87, 0.64],
    ellipseMask: [0.51, 0.42, 0.34, 0.21],
    minIslandPct: 0.04,
    carveChunks: true,
  },
  ing_orejas_goblin: {
    src: '/src/assets/images/ing_orejas_goblin.webp',
    mode: 'direct',
    crop: [0, 0, 1, 1],
    warmCooked: true,
    minIslandPct: 0.1,
  },
  ing_hierbas_bosque: {
    src: '/src/assets/images/dish_single_hierbas_salteadas.webp',
    mode: 'herbs_warm',
    crop: [0.12, 0.14, 0.88, 0.74],
    ellipseMask: [0.5, 0.46, 0.36, 0.27],
    minIslandPct: 0.03,
  },
  ing_especias_dragon: {
    src: '/src/assets/images/dish_single_guindilla_salteada.webp',
    mode: 'chili',
    crop: [0.16, 0.2, 0.85, 0.71],
    ellipseMask: [0.5, 0.46, 0.33, 0.24],
    minIslandPct: 0.04,
  },
  ing_sal_glacial: {
    src: '/src/assets/images/dish_single_sal_marina.webp',
    mode: 'salt_crystals',
    crop: [0.21, 0.16, 0.79, 0.56],
    ellipseMask: [0.5, 0.38, 0.27, 0.19],
    minIslandPct: 0.04,
  },
  ing_pimienta_negra: {
    src: '/src/assets/images/dish_single_pimienta_salteada.webp',
    mode: 'peppercorns',
    crop: [0.23, 0.27, 0.77, 0.58],
    ellipseMask: [0.5, 0.43, 0.26, 0.14],
    minIslandPct: 0.05,
  },
  ing_azucar: {
    src: '/src/assets/images/ing_azucar_spice.webp',
    mode: 'salt_crystals',
    crop: [0.21, 0.16, 0.79, 0.56],
    ellipseMask: [0.5, 0.38, 0.27, 0.19],
    minIslandPct: 0.04,
  },
  ing_canela: {
    src: '/src/assets/images/ing_canela_spice.webp',
    mode: 'cinnamon',
    crop: [0.2, 0.14, 0.8, 0.56],
    ellipseMask: [0.5, 0.36, 0.28, 0.19],
    minIslandPct: 0.04,
  },
  ing_mantequilla_salada: {
    src: '/assets/items/ing_mantequilla_bloque.webp',
    mode: 'butter',
    crop: [0.26, 0.3, 0.56, 0.72],
    carveChunks: true,
    fallback: {
      src: '/src/assets/images/dish_single_mantequilla_salteada.webp',
      mode: 'butter',
      crop: [0.12, 0.28, 0.64, 0.64],
      ellipseMask: [0.38, 0.46, 0.24, 0.17],
      carveChunks: true,
    },
  },
  ing_queso_cabra: {
    src: '/assets/items/queso.webp',
    mode: 'direct',
    crop: [0.26, 0.44, 0.78, 0.98],
    carveChunks: true,
    fallback: {
      src: '/src/assets/images/dish_single_queso_gratinado.webp',
      mode: 'cheese_gratin',
      crop: [0.2, 0.24, 0.8, 0.62],
      ellipseMask: [0.5, 0.43, 0.29, 0.18],
      carveChunks: true,
    },
  },
  ing_pan_rustico: {
    src: '/assets/items/pan.webp',
    mode: 'direct',
    crop: [0.04, 0.4, 0.54, 0.96],
    carveChunks: true,
    fallback: {
      src: '/src/assets/images/dish_single_tosta_rustica.webp',
      mode: 'bread_crumb',
      crop: [0.24, 0.22, 0.76, 0.56],
      ellipseMask: [0.49, 0.39, 0.25, 0.15],
      carveChunks: true,
    },
  },
  ing_masa_madre: {
    src: '/src/assets/images/dish_single_focaccia_artesana.webp',
    mode: 'bread_crumb',
    crop: [0.22, 0.24, 0.78, 0.56],
    ellipseMask: [0.5, 0.4, 0.27, 0.16],
    carveChunks: true,
  },
  ing_harina_trigo: {
    src: '/src/assets/images/dish_single_crepes_sencillos.webp',
    mode: 'crepe_pastry',
    crop: [0.2, 0.25, 0.8, 0.63],
    ellipseMask: [0.5, 0.44, 0.29, 0.19],
    carveChunks: true,
  },
  ing_huevos_corral: {
    src: '/src/assets/images/dish_single_tortilla_francesa.webp',
    mode: 'omelette_gold',
    crop: [0.18, 0.24, 0.8, 0.64],
    ellipseMask: [0.49, 0.45, 0.3, 0.19],
    carveChunks: true,
  },
  ing_huevos_araknoide: {
    src: '/src/assets/images/dish_single_tortilla_francesa.webp',
    mode: 'omelette_gold',
    crop: [0.18, 0.24, 0.8, 0.64],
    ellipseMask: [0.49, 0.45, 0.3, 0.19],
    carveChunks: true,
  },
  ing_leche_fresca: {
    src: '/src/assets/images/dish_single_crema_leche.webp',
    mode: 'cream_swirl',
    crop: [0.24, 0.31, 0.66, 0.54],
    ellipseMask: [0.45, 0.42, 0.2, 0.11],
    carveChunks: true,
  },
};

// Culinary pigments per ingredient used to color rice, broths, creams, cheeses, omelettes, and glazes
const INGREDIENT_PIGMENTS: Record<string, { r: number; g: number; b: number; weight: number }> = {
  ing_especias_dragon: { r: 214, g: 58, b: 28, weight: 2.3 },
  ing_hierbas_bosque: { r: 78, g: 142, b: 48, weight: 2.0 },
  ing_huevos_araknoide: { r: 134, g: 74, b: 130, weight: 1.85 },
  ing_bayas_heladas: { r: 92, g: 58, b: 148, weight: 1.85 },
  ing_fresas_bosque: { r: 224, g: 46, b: 64, weight: 1.75 },
  ing_setas_cueva: { r: 138, g: 94, b: 60, weight: 1.75 },
  ing_cangrejo_cueva: { r: 230, g: 120, b: 42, weight: 1.75 },
  ing_orejas_goblin: { r: 126, g: 150, b: 54, weight: 1.65 },
  ing_bichos_tesoro: { r: 234, g: 184, b: 42, weight: 1.65 },
  ing_limon_dorado: { r: 244, g: 214, b: 48, weight: 1.55 },
  ing_salmon_helado: { r: 236, g: 132, b: 68, weight: 1.55 },
  ing_leche_fresca: { r: 248, g: 242, b: 218, weight: 1.55 },
  ing_carne_devorador: { r: 144, g: 68, b: 74, weight: 1.5 },
  ing_manzana_roja: { r: 214, g: 56, b: 48, weight: 1.45 },
  ing_hortalizas_huerto: { r: 216, g: 112, b: 44, weight: 1.45 },
  ing_carne_ahumada: { r: 180, g: 84, b: 48, weight: 1.4 },
  ing_lomo_jabali: { r: 158, g: 82, b: 46, weight: 1.4 },
  ing_larvas_araknoide: { r: 222, g: 162, b: 48, weight: 1.4 },
  ing_carne_roja: { r: 168, g: 90, b: 52, weight: 1.35 },
  ing_trucha_arroyo: { r: 224, g: 166, b: 58, weight: 1.35 },
  ing_pollo_calidad: { r: 228, g: 172, b: 66, weight: 1.25 },
  ing_queso_cabra: { r: 244, g: 208, b: 108, weight: 1.25 },
  ing_mantequilla_salada: { r: 246, g: 198, b: 72, weight: 1.25 },
  ing_huevos_corral: { r: 242, g: 192, b: 64, weight: 1.2 },
  ing_pimienta_negra: { r: 104, g: 86, b: 72, weight: 1.15 },
  ing_ajo_silvestre: { r: 232, g: 188, b: 86, weight: 1.05 },
  ing_sal_glacial: { r: 192, g: 226, b: 244, weight: 1.0 },
  ing_azucar: { r: 248, g: 236, b: 204, weight: 0.95 },
  ing_canela: { r: 176, g: 102, b: 48, weight: 1.35 },
  ing_patata_montana: { r: 228, g: 184, b: 88, weight: 0.9 },
  ing_pan_rustico: { r: 206, g: 154, b: 90, weight: 0.55 },
  ing_masa_madre: { r: 218, g: 168, b: 96, weight: 0.55 },
  ing_harina_trigo: { r: 236, g: 210, b: 154, weight: 0.5 },
  ing_arroz_grano: { r: 248, g: 242, b: 224, weight: 0.35 },
};

export interface ParsedModularSpec {
  fallbackSrc: string;
  ingredientIds: string[];
  style: ModularDishStyle;
}

export function parseModularDishSrc(src: string): ParsedModularSpec | null {
  if (!src || !src.includes('#modular=')) return null;
  const hashIdx = src.indexOf('#modular=');
  const fallbackSrc = normalizeKitchenAssetPath(src.slice(0, hashIdx));
  const fragment = src.slice(hashIdx + 1);
  const params = new URLSearchParams(fragment);
  const rawIds = params.get('modular') || '';
  const ingredientIds = rawIds
    .split('__')
    .map((s) => s.trim())
    .filter(Boolean);
  if (ingredientIds.length === 0) return null;
  const styleParam = (params.get('style') || 'plate') as ModularDishStyle;
  return {
    fallbackSrc,
    ingredientIds,
    style: styleParam,
  };
}

export function resolveModularDishStyle(
  ingredientIds: string[],
  recipeName?: string,
  recipeLore?: string
): ModularDishStyle {
  const ids = new Set(ingredientIds);
  const text = `${recipeName ?? ''} ${recipeLore ?? ''}`.toLowerCase();

  const hasFish =
    ids.has('ing_salmon_helado') || ids.has('ing_trucha_arroyo') || ids.has('ing_cangrejo_cueva');
  const hasMeat =
    ids.has('ing_pollo_calidad') ||
    ids.has('ing_carne_roja') ||
    ids.has('ing_carne_ahumada') ||
    ids.has('ing_lomo_jabali') ||
    ids.has('ing_carne_devorador') ||
    ids.has('ing_orejas_goblin') ||
    ids.has('ing_larvas_araknoide') ||
    ids.has('ing_bichos_tesoro');
  const hasEgg = ids.has('ing_huevos_corral') || ids.has('ing_huevos_araknoide');
  const hasDairy =
    ids.has('ing_queso_cabra') || ids.has('ing_leche_fresca') || ids.has('ing_mantequilla_salada');
  const hasVeggies =
    ids.has('ing_hortalizas_huerto') || ids.has('ing_setas_cueva') || ids.has('ing_ajo_silvestre');

  if (ids.has('ing_arroz_grano')) {
    if (/\bpaella\b|arroz del senyoret|arroz a banda/i.test(text) || (hasFish && !/\bcon arroz\b/i.test(text))) {
      return 'paella';
    }
    if (
      /\brisotto\b/i.test(text) ||
      ids.has('ing_queso_cabra') ||
      ids.has('ing_mantequilla_salada') ||
      ids.has('ing_setas_cueva')
    ) {
      return 'risotto';
    }
    if (/\barroz salteado\b/i.test(text) || hasEgg || ids.has('ing_especias_dragon')) {
      return 'wok';
    }
    return 'rice';
  }

  if (ids.has('ing_masa_madre')) {
    if (/\bfocaccia\b|\bcoca dulce\b|\bbollo preñao\b/i.test(text)) return 'focaccia';
    if (
      /\bpizza\b|\bcoca de recapte\b/i.test(text) ||
      ids.has('ing_queso_cabra') ||
      hasMeat ||
      hasFish ||
      ids.has('ing_hortalizas_huerto')
    ) {
      return 'pizza';
    }
    return 'focaccia';
  }

  if (ids.has('ing_harina_trigo')) {
    if (/\btarta\b|\bquiche\b|\bbizcocho\b|\bmagdalenas\b|\bquesada\b/i.test(text)) return 'quiche';
    if (/\bcrepes|\btortitas|\bpancake|\bfilloas\b|\brosquillas\b|\bleche frita\b/i.test(text)) return 'crepes';
    if (/\bempanada\b/i.test(text)) return 'empanada';
    if (/\bpasta\b/i.test(text)) return 'pasta';
    if (/\bcroquetas\b|\bbuñuelos\b/i.test(text)) return 'croquetas';

    if (hasEgg && (hasMeat || hasFish || hasVeggies)) return 'quiche';
    if (ids.has('ing_leche_fresca') && (hasEgg || ids.has('ing_mantequilla_salada'))) return 'crepes';
    if (hasMeat || hasFish) return 'empanada';
    if (hasDairy) return 'pasta';
    return 'croquetas';
  }

  if (ids.has('ing_pan_rustico')) {
    if (/\bsopas?\b/i.test(text)) return 'pot';
    return 'toast';
  }

  if (hasEgg) {
    const isExoticEgg = !ids.has('ing_huevos_corral');
    if (/\brevuelto\b/i.test(text) || (!/\btortilla\b/i.test(text) && !ids.has('ing_patata_montana'))) {
      return isExoticEgg ? 'revuelto_exotico' : 'revuelto';
    }
    return isExoticEgg ? 'tortilla_exotica' : 'tortilla';
  }

  if (ids.has('ing_patata_montana')) {
    if (/\bcaldereta\b|\bmarmitako\b|\bcaldo\b|riojana|importancia/i.test(text) || hasFish) return 'pot';
    if (/\basado\b/i.test(text) || hasMeat) return 'platter';
    return 'potato';
  }

  if (/\bcaldereta|\bestofado|\bguiso|\bmarmitako|\bsopas?|\bcazuela|\bpotaje|\bfondue|\bcompota|\bzarzuela|\bolla podrida|\bcaldo|\balm[ií]bar/i.test(text)) {
    return 'pot';
  }
  const trimmedTitle = (recipeName ?? '').trim();
  if (
    ids.has('ing_queso_cabra') &&
    (/\bgratin|\bfondue|\bquesada|^queso\b/i.test(trimmedTitle) || (!hasMeat && !hasFish && ingredientIds.length === 2))
  ) {
    return 'cheese';
  }
  if (
    ids.has('ing_leche_fresca') &&
    (/^(crema|sopa|natillas|cuajada|panna cotta|flan)\b/i.test(trimmedTitle) || (!hasMeat && !hasFish && ingredientIds.length === 2))
  ) {
    return 'crema';
  }
  if (/\basado|\bfuente|\bhorno|\bgratinado|\bcachopo|\bflamenqu[ií]n|\btxangurro/i.test(text)) {
    return 'platter';
  }
  return 'plate';
}

function createSeededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function trimCanvasToAlpha(canvas: HTMLCanvasElement): TrimmedBitmap {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, w, h };

  const { data } = ctx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return { canvas, w, h };

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const outCtx = out.getContext('2d');
  if (!outCtx) return { canvas, w, h };
  outCtx.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return { canvas: out, w: tw, h: th };
}

function loadRawImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.referrerPolicy = 'no-referrer';
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = src;
  });
}

function loadTrimmedBitmap(src: string): Promise<TrimmedBitmap | null> {
  const normalized = normalizeKitchenAssetPath(src);
  const cached = trimmedBitmapCache.get(normalized);
  if (cached) return cached;

  const job = (async (): Promise<TrimmedBitmap | null> => {
    try {
      const img = await loadRawImage(normalized);
      if (!img) return null;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return null;

      const rawCanvas = document.createElement('canvas');
      rawCanvas.width = w;
      rawCanvas.height = h;
      const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
      if (!rawCtx) return null;
      rawCtx.drawImage(img, 0, 0, w, h);
      return trimCanvasToAlpha(rawCanvas);
    } catch {
      return null;
    }
  })();

  setBoundedCache(trimmedBitmapCache, normalized, job, 32);
  return job;
}

function cloneBitmap(bmp: TrimmedBitmap): TrimmedBitmap {
  const out = document.createElement('canvas');
  out.width = bmp.w;
  out.height = bmp.h;
  const ctx = out.getContext('2d');
  if (ctx) ctx.drawImage(bmp.canvas, 0, 0);
  return { canvas: out, w: bmp.w, h: bmp.h };
}

function isVividFoodPixel(r: number, g: number, b: number, a: number, mode: StripMode): boolean {
  if (a < 40) return false;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const sat = mx - mn;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  switch (mode) {
    case 'silver':
      return sat > 36 || r - b > 26 || g - b > 26;
    case 'silver_mush':
      return (b - r > 28 && sat > 32) || (g - r > 24 && sat > 28);
    case 'ceramic_warm':
      return r - b > 52 && sat > 48;
    case 'trout':
      return (r - b > 44 && r > 120) || (g - b > 34 && r > 110);
    case 'crab':
      return r - b > 58 && r > 125;
    case 'veggies':
      return sat > 42 && (r - b > 32 || g - b > 24);
    case 'butter':
      return r - b > 55 && r > 160 && g > 115;
    case 'beetles':
      return sat > 50 && (r > 130 || g > 115);
    case 'chili':
      return (r > 145 && r - g > 52 && r - b > 60) || (g - r > 18 && sat > 30);
    case 'meat_terracotta':
      return (r > 140 && b >= 72 && r - b < 98) || lum < 94;
    case 'cured_wood':
      return (r > 158 && g > 84 && r - b > 64) || (r > 140 && b > 64 && r - g > 44);
    case 'boar_brown':
      return (r > 165 && r - b > 52) || (lum > 175 && sat < 55);
    case 'potato_warm':
      return r > 174 && g > 134 && r - b > 40;
    case 'mushroom_warm':
      return (r > 180 && g > 145 && b > 88) || (r > 195 && g > 140) || (b > r - 8 && b > 105 && sat > 20);
    case 'garlic_oil':
      return r > 186 && g > 150 && b > 70 && r - g < 55;
    case 'herbs_warm':
      return g >= r * 0.8 && g > 70 && b < g * 0.8;
    case 'salt_crystals':
      return mx > 175 && b >= r - 14 && sat < 65;
    case 'peppercorns':
      return r - b <= 45 && b >= 28 && r >= 55 && r <= 165;
    case 'cinnamon':
      return r > 110 && r > g && r - b > 35;
    case 'grubs_ceramic':
      return r > 155 && g > 95 && r - b > 52;
    case 'omelette_gold':
      return r > 165 && g > 105 && r - b > 52 && r >= g;
    case 'omelette_exotic':
      return r > 135 && (r - b > 34 || r > g + 14);
    case 'cheese_gratin':
      return lum > 140 && r > 170 && g > 120;
    case 'crepe_pastry':
      return lum > 135 && r > 165 && (r - b > 42 || lum > 205);
    case 'bread_crumb':
      return lum > 125 && r > 155 && g > 105;
    case 'cream_swirl':
      return lum > 165 && sat < 65;
    case 'direct':
    default:
      return a > 30;
  }
}

function isPlateBgPixel(r: number, g: number, b: number, mode: StripMode): boolean {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const sat = mx - mn;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (mode === 'silver' || mode === 'silver_mush' || mode === 'butter') {
    return sat <= 34 && b >= r - 8 && mx > 65;
  }
  if (mode === 'ceramic_warm' || mode === 'veggies') {
    return sat <= 36 && mx > 115;
  }
  if (mode === 'beetles') {
    return sat <= 36 || (b > r + 12 && r < 145);
  }
  if (mode === 'grubs_ceramic') {
    return sat <= 40 || b >= r - 5;
  }
  if (mode === 'trout' || mode === 'crab') {
    return sat <= 34 && r < 128;
  }
  if (mode === 'chili') {
    return sat <= 38 || r < 110 || (r - g < 44 && g < 135);
  }
  if (mode === 'meat_terracotta') {
    return r > 135 && r - g > 44 && b < 82;
  }
  if (mode === 'cured_wood') {
    return r < 142 && g < 98 && b < 68;
  }
  if (mode === 'boar_brown') {
    return r < 148 && g < 108 && b < 82;
  }
  if (mode === 'potato_warm') {
    return g < 130 && r - g > 34 && b < 95;
  }
  if (mode === 'mushroom_warm') {
    return r > 125 && g < 126 && r - g > 38 && b < 95;
  }
  if (mode === 'garlic_oil') {
    return (g < 135 && r - g > 38) || lum < 96;
  }
  if (mode === 'herbs_warm') {
    return r - g > 30 && b < 95;
  }
  if (mode === 'salt_crystals') {
    return mx < 155 && sat < 30;
  }
  if (mode === 'peppercorns') {
    return (r - b > 48 && b < 32) || lum < 38;
  }
  if (mode === 'cinnamon') {
    return sat <= 30 || b >= g;
  }
  if (mode === 'omelette_gold' || mode === 'crepe_pastry') {
    return sat <= 38 && mx > 115;
  }
  if (mode === 'omelette_exotic') {
    return b >= r && g >= r;
  }
  return false;
}

function pruneSmallIslands(data: Uint8ClampedArray, w: number, h: number, minFraction: number) {
  const total = w * h;
  const visited = new Uint8Array(total);
  const islands: number[][] = [];
  let maxIslandSize = 0;

  for (let i = 0; i < total; i++) {
    if (visited[i] || data[i * 4 + 3] <= 24) continue;
    const queue = [i];
    visited[i] = 1;
    const component: number[] = [];
    for (let head = 0; head < queue.length; head++) {
      const p = queue[head];
      component.push(p);
      const x = p % w;
      const y = (p - x) / w;
      if (x + 1 < w && !visited[p + 1] && data[(p + 1) * 4 + 3] > 24) {
        visited[p + 1] = 1;
        queue.push(p + 1);
      }
      if (x > 0 && !visited[p - 1] && data[(p - 1) * 4 + 3] > 24) {
        visited[p - 1] = 1;
        queue.push(p - 1);
      }
      if (y + 1 < h && !visited[p + w] && data[(p + w) * 4 + 3] > 24) {
        visited[p + w] = 1;
        queue.push(p + w);
      }
      if (y > 0 && !visited[p - w] && data[(p - w) * 4 + 3] > 24) {
        visited[p - w] = 1;
        queue.push(p - w);
      }
    }
    islands.push(component);
    if (component.length > maxIslandSize) maxIslandSize = component.length;
  }

  const threshold = Math.max(20, Math.floor(maxIslandSize * minFraction));
  for (const comp of islands) {
    if (comp.length < threshold) {
      for (const p of comp) {
        data[p * 4 + 3] = 0;
      }
    }
  }
}

async function extractPlateFreeFromSpec(spec: Omit<FoodCutoutSpec, 'fallback'>): Promise<TrimmedBitmap | null> {
  const img = await loadRawImage(normalizeKitchenAssetPath(spec.src));
  if (!img) return null;

  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  const x0 = Math.floor(spec.crop[0] * size);
  const y0 = Math.floor(spec.crop[1] * size);
  const x1 = Math.ceil(spec.crop[2] * size);
  const y1 = Math.ceil(spec.crop[3] * size);

  if (spec.mode === 'direct') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (x < x0 || x >= x1 || y < y0 || y >= y1) {
          data[(y * size + x) * 4 + 3] = 0;
        }
      }
    }
    if (spec.minIslandPct) pruneSmallIslands(data, size, size, spec.minIslandPct);
    ctx.putImageData(imgData, 0, 0);
    return trimCanvasToAlpha(canvas);
  }

  // 1. Mark vivid food pixels inside crop/ellipse mask
  const foodCore = new Uint8Array(size * size);
  let coreCount = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (spec.ellipseMask) {
        const [ecx, ecy, erx, ery] = spec.ellipseMask;
        const dx = (x / size - ecx) / erx;
        const dy = (y / size - ecy) / ery;
        if (dx * dx + dy * dy > 1) continue;
      }
      const i = (y * size + x) * 4;
      if (isVividFoodPixel(data[i], data[i + 1], data[i + 2], data[i + 3], spec.mode)) {
        foodCore[y * size + x] = 1;
        coreCount++;
      }
    }
  }

  if (coreCount < 16) return null;

  // 2. Tight 2px dilation to preserve dark comic outline right around food
  const dilated = new Uint8Array(size * size);
  const R = 2;
  for (let y = Math.max(0, y0 - R); y < Math.min(size, y1 + R); y++) {
    for (let x = Math.max(0, x0 - R); x < Math.min(size, x1 + R); x++) {
      let found = false;
      for (let dy = -R; dy <= R && !found; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= size) continue;
        for (let dx = -R; dx <= R; dx++) {
          const nx = x + dx;
          if (nx >= 0 && nx < size && dx * dx + dy * dy <= R * R && foodCore[ny * size + nx]) {
            found = true;
            break;
          }
        }
      }
      if (found) {
        const i = (y * size + x) * 4;
        if (!isPlateBgPixel(data[i], data[i + 1], data[i + 2], spec.mode)) {
          dilated[y * size + x] = 1;
        }
      }
    }
  }

  // 3. Exterior flood-fill preserves internal marbling/highlights enclosed inside food
  const exterior = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;

  for (let x = 0; x < size; x++) {
    for (const y of [0, size - 1]) {
      const p = y * size + x;
      if (!dilated[p] && !exterior[p]) {
        exterior[p] = 1;
        queue[tail++] = p;
      }
    }
  }
  for (let y = 0; y < size; y++) {
    for (const x of [0, size - 1]) {
      const p = y * size + x;
      if (!dilated[p] && !exterior[p]) {
        exterior[p] = 1;
        queue[tail++] = p;
      }
    }
  }

  while (head < tail) {
    const p = queue[head++];
    const cx = p % size;
    const cy = (p - cx) / size;
    if (cx + 1 < size && !exterior[p + 1] && !dilated[p + 1]) {
      exterior[p + 1] = 1;
      queue[tail++] = p + 1;
    }
    if (cx > 0 && !exterior[p - 1] && !dilated[p - 1]) {
      exterior[p - 1] = 1;
      queue[tail++] = p - 1;
    }
    if (cy + 1 < size && !exterior[p + size] && !dilated[p + size]) {
      exterior[p + size] = 1;
      queue[tail++] = p + size;
    }
    if (cy > 0 && !exterior[p - size] && !dilated[p - size]) {
      exterior[p - size] = 1;
      queue[tail++] = p - size;
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = y * size + x;
      if (exterior[p] || x < x0 - 2 || x >= x1 + 2 || y < y0 - 2 || y >= y1 + 2) {
        data[p * 4 + 3] = 0;
      }
    }
  }

  pruneSmallIslands(data, size, size, spec.minIslandPct ?? 0.04);
  ctx.putImageData(imgData, 0, 0);
  const trimmed = trimCanvasToAlpha(canvas);
  return trimmed.w > 6 && trimmed.h > 6 ? trimmed : null;
}

function loadPlateFreeFoodBitmap(id: string): Promise<TrimmedBitmap | null> {
  const cached = plateFreeFoodCache.get(id);
  if (cached) return cached;

  const spec = FOOD_CUTOUT_SPECS[id];
  if (!spec) return Promise.resolve(null);

  const job = (async (): Promise<TrimmedBitmap | null> => {
    try {
      const primary = await extractPlateFreeFromSpec(spec);
      const extracted = primary ?? (spec.fallback ? await extractPlateFreeFromSpec(spec.fallback) : null);
      if (!extracted) return null;
      if (id === 'ing_huevos_araknoide') {
        return recolorBaseFoodRegion(extracted, { r: 134, g: 74, b: 130 }, 0.8, () => true, 0.73);
      }
      return extracted;
    } catch {
      return null;
    }
  })();

  setBoundedCache(plateFreeFoodCache, id, job, 28);
  return job;
}

function splitDisconnectedIslands(bmp: TrimmedBitmap): TrimmedBitmap[] {
  const { canvas, w, h } = bmp;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [bmp];

  const { data } = ctx.getImageData(0, 0, w, h);
  const total = w * h;
  const visited = new Uint8Array(total);
  const boxes: Array<{ pixels: number[]; minX: number; minY: number; maxX: number; maxY: number }> = [];

  for (let i = 0; i < total; i++) {
    if (visited[i] || data[i * 4 + 3] <= 24) continue;
    const queue = [i];
    visited[i] = 1;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    const pixels: number[] = [];

    for (let head = 0; head < queue.length; head++) {
      const p = queue[head];
      pixels.push(p);
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      for (const np of [
        x + 1 < w ? p + 1 : -1,
        x > 0 ? p - 1 : -1,
        y + 1 < h ? p + w : -1,
        y > 0 ? p - w : -1,
      ]) {
        if (np >= 0 && !visited[np] && data[np * 4 + 3] > 24) {
          visited[np] = 1;
          queue.push(np);
        }
      }
    }

    if (pixels.length > total * 0.025) {
      boxes.push({ pixels, minX, minY, maxX, maxY });
    }
  }

  if (boxes.length < 2) return [bmp];

  boxes.sort((a, b) => b.pixels.length - a.pixels.length);
  const selected = boxes.slice(0, 6);

  return selected.map((box) => {
    const cw = box.maxX - box.minX + 1;
    const ch = box.maxY - box.minY + 1;
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const outCtx = out.getContext('2d');
    if (!outCtx) return bmp;
    const outImg = outCtx.createImageData(cw, ch);
    for (const p of box.pixels) {
      const px = p % w;
      const py = (p - px) / w;
      const srcIdx = p * 4;
      const dstIdx = ((py - box.minY) * cw + (px - box.minX)) * 4;
      outImg.data[dstIdx] = data[srcIdx];
      outImg.data[dstIdx + 1] = data[srcIdx + 1];
      outImg.data[dstIdx + 2] = data[srcIdx + 2];
      outImg.data[dstIdx + 3] = data[srcIdx + 3];
    }
    outCtx.putImageData(outImg, 0, 0);
    return { canvas: out, w: cw, h: ch };
  });
}

function carveOrganicChunk(
  bmp: TrimmedBitmap,
  sxFrac: number,
  syFrac: number,
  swFrac: number,
  shFrac: number
): TrimmedBitmap {
  const sx = Math.floor(bmp.w * sxFrac);
  const sy = Math.floor(bmp.h * syFrac);
  const sw = Math.max(18, Math.floor(bmp.w * swFrac));
  const sh = Math.max(18, Math.floor(bmp.h * shFrac));

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (!ctx) return bmp;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(sw / 2, sh / 2, sw * 0.45, sh * 0.43, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(bmp.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  ctx.restore();

  // Crisp comic ink contour on carved chunk edges so it blends seamlessly with hand-inked bases
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.strokeStyle = 'rgba(34, 14, 4, 0.78)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(sw / 2, sh / 2, sw * 0.44, sh * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  return trimCanvasToAlpha(out);
}

function loadChunkVariants(id: string): Promise<TrimmedBitmap[]> {
  const cached = chunkVariantsCache.get(id);
  if (cached) return cached;

  const job = (async (): Promise<TrimmedBitmap[]> => {
    const base = await loadPlateFreeFoodBitmap(id);
    if (!base) return [];

    const spec = FOOD_CUTOUT_SPECS[id];
    const islands = splitDisconnectedIslands(base);
    if (islands.length >= 2 && !spec?.carveChunks) {
      return islands;
    }

    return [
      carveOrganicChunk(base, 0.08, 0.14, 0.56, 0.56),
      carveOrganicChunk(base, 0.36, 0.1, 0.54, 0.56),
      carveOrganicChunk(base, 0.22, 0.34, 0.54, 0.54),
      carveOrganicChunk(base, 0.16, 0.22, 0.5, 0.5),
    ];
  })();

  setBoundedCache(chunkVariantsCache, id, job, 28);
  return job;
}

// Compute blended culinary pigment for rice/broths/sauces/creams/cheeses based on recipe ingredients
function computeDishPigment(ingredientIds: string[], baseConsumedId?: string): RgbColor {
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumW = 0;

  for (const id of ingredientIds) {
    const pig = INGREDIENT_PIGMENTS[id];
    if (!pig) continue;
    // Down-weight the base ingredient so the accompanying 2 ingredients drive the color shift
    const mult = id === baseConsumedId ? 0.18 : 1.0;
    const w = pig.weight * mult;
    sumR += pig.r * w;
    sumG += pig.g * w;
    sumB += pig.b * w;
    sumW += w;
  }

  if (sumW <= 0) return { r: 224, g: 168, b: 68 };
  return {
    r: Math.round(sumR / sumW),
    g: Math.round(sumG / sumW),
    b: Math.round(sumB / sumW),
  };
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Recolor pixels inside a base dish bitmap where `maskFn(u, v, r, g, b)` is true,
 * preserving comic ink outlines and specular highlights while shifting the food's color
 * to reflect the recipe's ingredients.
 */
function recolorBaseFoodRegion(
  bmp: TrimmedBitmap,
  pigment: RgbColor,
  strength: number,
  maskFn: (u: number, v: number, r: number, g: number, b: number) => boolean,
  lumScale = 1.0
): TrimmedBitmap {
  const out = cloneBitmap(bmp);
  const ctx = out.canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  const imgData = ctx.getImageData(0, 0, out.w, out.h);
  const data = imgData.data;

  const tr = pigment.r;
  const tg = pigment.g;
  const tb = pigment.b;
  const tLum = Math.max(24, 0.299 * tr + 0.587 * tg + 0.114 * tb);
  const maxChan = Math.max(tr, tg, tb, 1);

  for (let y = 0; y < out.h; y++) {
    const v = y / out.h;
    for (let x = 0; x < out.w; x++) {
      const i = (y * out.w + x) * 4;
      const a = data[i + 3];
      if (a < 25) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Preserve dark hand-inked comic line art
      if (lum < 62) continue;

      const u = x / out.w;
      if (!maskFn(u, v, r, g, b)) continue;

      const lNorm = lum / 255;
      const mappedLum = lum * 0.65 + tLum * (0.45 + 0.65 * lNorm) * 0.35;
      const scale = mappedLum / tLum;

      let tintR: number;
      let tintG: number;
      let tintB: number;
      if (scale * maxChan > 255) {
        const k = 255 / maxChan;
        const wLift = Math.min(0.68, ((scale - k) * tLum) / 255);
        tintR = tr * k + (255 - tr * k) * wLift;
        tintG = tg * k + (255 - tg * k) * wLift;
        tintB = tb * k + (255 - tb * k) * wLift;
      } else {
        tintR = tr * scale;
        tintG = tg * scale;
        tintB = tb * scale;
      }

      // Reduce tint slightly on brightest white highlights so glossy sheen stays crisp
      const highlightFade = lum > 240 ? 0.45 : 1.0;
      const eff = strength * highlightFade;

      data[i] = clampByte((r * (1 - eff) + tintR * eff) * lumScale);
      data[i + 1] = clampByte((g * (1 - eff) + tintG * eff) * lumScale);
      data[i + 2] = clampByte((b * (1 - eff) + tintB * eff) * lumScale);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Build an oval paella rice bed from the real hand-inked rice grains in
 * `dish_single_arroz_cazuela.png` (cropped cleanly inside the rice mound, zero bowl/steam),
 * recolored to match the recipe's ingredients.
 */
async function getBasePaellaRicePatch(): Promise<TrimmedBitmap | null> {
  if (paellaBasePatchCache) return paellaBasePatchCache;

  paellaBasePatchCache = (async (): Promise<TrimmedBitmap | null> => {
    const riceBowl = await loadTrimmedBitmap(BASE_ASSETS.rice);
    if (!riceBowl) return null;

    // Crop pure rice grains patch from center of dish_single_arroz_cazuela.png (trimmed 427x472)
    const sx = Math.floor(riceBowl.w * 0.22);
    const sy = Math.floor(riceBowl.h * 0.3);
    const sw = Math.floor(riceBowl.w * 0.56);
    const sh = Math.floor(riceBowl.h * 0.28);

    const patchW = 210;
    const patchH = 104;
    const out = document.createElement('canvas');
    out.width = patchW;
    out.height = patchH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(patchW / 2, patchH / 2, patchW * 0.48, patchH * 0.46, 0, 0, Math.PI * 2);
    ctx.clip();

    // Tile a 2x2 mirrored grid of real rice grains so grains stay crisp and naturally scaled
    const tileW = Math.ceil(patchW * 0.56);
    const tileH = Math.ceil(patchH * 0.58);
    ctx.drawImage(riceBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.save();
    ctx.translate(patchW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(riceBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(0, patchH);
    ctx.scale(1, -1);
    ctx.drawImage(riceBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(patchW, patchH);
    ctx.scale(-1, -1);
    ctx.drawImage(riceBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();

    // Subtle rim depth shadow inside the paella pan edge
    const edgeGrad = ctx.createRadialGradient(
      patchW / 2,
      patchH / 2,
      patchW * 0.28,
      patchW / 2,
      patchH / 2,
      patchW * 0.5
    );
    edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    edgeGrad.addColorStop(0.82, 'rgba(42,18,6,0.18)');
    edgeGrad.addColorStop(1, 'rgba(32,12,2,0.52)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, patchW, patchH);
    ctx.restore();

    // Crisp comic outline around rice perimeter inside pan
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 20, 6, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(patchW / 2, patchH / 2, patchW * 0.475, patchH * 0.455, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    return { canvas: out, w: patchW, h: patchH };
  })();

  return paellaBasePatchCache;
}

async function buildPaellaRicePatch(pigment: RgbColor): Promise<TrimmedBitmap | null> {
  const rawPatch = await getBasePaellaRicePatch();
  if (!rawPatch) return null;
  return recolorBaseFoodRegion(rawPatch, pigment, 0.8, () => true);
}

/**
 * Remove glowing purple spider-egg clusters from generated base dishes (`revuelto`, `pasta`, `croquetas`,
 * `risotto`, `wok`) and cleanly clone-fill any food regions with mirrored hand-inked texture from the same dish.
 */
function stripPurpleEggsAndFill(
  bmp: TrimmedBitmap,
  options: {
    sampleBox: [number, number, number, number];
    classifyPixel: (u: number, v: number) => 'fill' | 'rim' | 'clear';
    rimRgb?: [number, number, number];
    dilationRadius?: number;
    drawEdgeOutline?: boolean;
  }
): TrimmedBitmap {
  const out = cloneBitmap(bmp);
  const w = out.w;
  const h = out.h;
  const ctx = out.canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const core = new Uint8Array(total);
  let hasPurple = false;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      if (data[i + 3] < 24) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Purple spider-egg core + violet aura
      if ((b > g * 1.12 && b > 86 && b - g > 20) || (v < 0.65 && b > g * 1.05 && b > 145 && r > 125)) {
        core[p] = 1;
        hasPurple = true;
      }
    }
  }

  if (!hasPurple) return out;

  const R = options.dilationRadius ?? 6;
  const dilated = new Uint8Array(total);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let found = false;
      for (let dy = -R; dy <= R && !found; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const nx = x + dx;
          if (nx >= 0 && nx < w && dx * dx + dy * dy <= R * R && core[ny * w + nx]) {
            found = true;
            break;
          }
        }
      }
      if (found) dilated[y * w + x] = 1;
    }
  }

  const [su0, sv0, su1, sv1] = options.sampleBox;
  const sx0 = Math.max(0, Math.floor(su0 * w));
  const sy0 = Math.max(0, Math.floor(sv0 * h));
  const sx1 = Math.min(w - 1, Math.ceil(su1 * w));
  const sy1 = Math.min(h - 1, Math.ceil(sv1 * h));
  const sw = Math.max(2, sx1 - sx0);
  const sh = Math.max(2, sy1 - sy0);

  const origCopy = new Uint8ClampedArray(data);
  const [rimR, rimG, rimB] = options.rimRgb ?? [46, 50, 56];

  const pingPong = (val: number, span: number) => {
    const period = span * 2;
    const mod = ((val % period) + period) % period;
    return mod < span ? mod : period - 1 - mod;
  };

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!dilated[p]) continue;
      const i = p * 4;
      const u = x / w;
      const zone = options.classifyPixel(u, v);

      if (zone === 'clear') {
        data[i + 3] = 0;
      } else if (zone === 'rim') {
        data[i] = rimR;
        data[i + 1] = rimG;
        data[i + 2] = rimB;
        data[i + 3] = 255;
      } else {
        const tx = sx0 + pingPong(x, sw);
        const ty = sy0 + pingPong(y, sh);
        const si = (ty * w + tx) * 4;
        let nr = origCopy[si];
        let ng = origCopy[si + 1];
        let nb = origCopy[si + 2];

        if (options.drawEdgeOutline) {
          const upClear = y > 0 && options.classifyPixel(u, (y - 1) / h) !== 'fill';
          const up2Clear = y > 1 && options.classifyPixel(u, (y - 2) / h) !== 'fill';
          if (upClear || up2Clear) {
            nr = Math.round(nr * 0.42);
            ng = Math.round(ng * 0.42);
            nb = Math.round(nb * 0.42);
          }
        }

        data[i] = nr;
        data[i + 1] = ng;
        data[i + 2] = nb;
        data[i + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

async function getCleanMeltedPizzaBasePatch(): Promise<TrimmedBitmap | null> {
  if (pizzaBasePatchCache) return pizzaBasePatchCache;

  pizzaBasePatchCache = (async (): Promise<TrimmedBitmap | null> => {
    const cheeseBowl = await loadTrimmedBitmap(BASE_ASSETS.cheese);
    if (!cheeseBowl) return null;

    const sx = Math.floor(cheeseBowl.w * 0.28);
    const sy = Math.floor(cheeseBowl.h * 0.3);
    const sw = Math.floor(cheeseBowl.w * 0.44);
    const sh = Math.floor(cheeseBowl.h * 0.28);

    const patchW = 200;
    const patchH = 120;
    const out = document.createElement('canvas');
    out.width = patchW;
    out.height = patchH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(patchW / 2, patchH / 2, patchW * 0.48, patchH * 0.46, 0, 0, Math.PI * 2);
    ctx.clip();

    const tileW = Math.ceil(patchW * 0.56);
    const tileH = Math.ceil(patchH * 0.58);
    ctx.drawImage(cheeseBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.save();
    ctx.translate(patchW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(cheeseBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(0, patchH);
    ctx.scale(1, -1);
    ctx.drawImage(cheeseBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(patchW, patchH);
    ctx.scale(-1, -1);
    ctx.drawImage(cheeseBowl.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();

    // Rich tomato marinara sauce ring right inside the blistered crust rim
    const sauceGrad = ctx.createRadialGradient(
      patchW / 2,
      patchH / 2,
      patchW * 0.24,
      patchW / 2,
      patchH / 2,
      patchW * 0.49
    );
    sauceGrad.addColorStop(0, 'rgba(0,0,0,0)');
    sauceGrad.addColorStop(0.7, 'rgba(184, 42, 22, 0.32)');
    sauceGrad.addColorStop(0.92, 'rgba(162, 30, 14, 0.78)');
    sauceGrad.addColorStop(1, 'rgba(64, 16, 6, 0.85)');
    ctx.fillStyle = sauceGrad;
    ctx.fillRect(0, 0, patchW, patchH);
    ctx.restore();

    return { canvas: out, w: patchW, h: patchH };
  })();

  return pizzaBasePatchCache;
}

async function buildPizzaInteriorPatch(pigment: RgbColor): Promise<TrimmedBitmap | null> {
  const raw = await getCleanMeltedPizzaBasePatch();
  if (!raw) return null;
  const mozzarellaTint: RgbColor = {
    r: Math.round(244 * 0.52 + pigment.r * 0.48),
    g: Math.round(214 * 0.52 + pigment.g * 0.48),
    b: Math.round(134 * 0.52 + pigment.b * 0.48),
  };
  return recolorBaseFoodRegion(raw, mozzarellaTint, 0.62, (u, v) => {
    const dx = (u - 0.5) / 0.4;
    const dy = (v - 0.5) / 0.38;
    return dx * dx + dy * dy <= 1;
  });
}

async function getCleanQuicheCustardPatch(): Promise<TrimmedBitmap | null> {
  if (quicheBasePatchCache) return quicheBasePatchCache;

  quicheBasePatchCache = (async (): Promise<TrimmedBitmap | null> => {
    const omelette = await loadTrimmedBitmap(BASE_ASSETS.tortilla);
    if (!omelette) return null;

    const sx = Math.floor(omelette.w * 0.3);
    const sy = Math.floor(omelette.h * 0.36);
    const sw = Math.floor(omelette.w * 0.4);
    const sh = Math.floor(omelette.h * 0.22);

    const patchW = 190;
    const patchH = 108;
    const out = document.createElement('canvas');
    out.width = patchW;
    out.height = patchH;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(patchW / 2, patchH / 2, patchW * 0.48, patchH * 0.46, 0, 0, Math.PI * 2);
    ctx.clip();

    const tileW = Math.ceil(patchW * 0.56);
    const tileH = Math.ceil(patchH * 0.58);
    ctx.drawImage(omelette.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.save();
    ctx.translate(patchW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(omelette.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(0, patchH);
    ctx.scale(1, -1);
    ctx.drawImage(omelette.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();
    ctx.save();
    ctx.translate(patchW, patchH);
    ctx.scale(-1, -1);
    ctx.drawImage(omelette.canvas, sx, sy, sw, sh, 0, 0, tileW, tileH);
    ctx.restore();

    const rimGrad = ctx.createRadialGradient(
      patchW / 2,
      patchH / 2,
      patchW * 0.26,
      patchW / 2,
      patchH / 2,
      patchW * 0.5
    );
    rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
    rimGrad.addColorStop(0.84, 'rgba(130, 68, 14, 0.28)');
    rimGrad.addColorStop(1, 'rgba(54, 24, 6, 0.65)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, patchW, patchH);
    ctx.restore();

    return { canvas: out, w: patchW, h: patchH };
  })();

  return quicheBasePatchCache;
}

async function buildQuicheCustardPatch(pigment: RgbColor, isExoticEgg = false): Promise<TrimmedBitmap | null> {
  const raw = await getCleanQuicheCustardPatch();
  if (!raw) return null;
  const baseTone = isExoticEgg ? { r: 134, g: 74, b: 130 } : { r: 244, g: 196, b: 86 };
  const custardTint: RgbColor = {
    r: Math.round(baseTone.r * (isExoticEgg ? 0.72 : 0.54) + pigment.r * (isExoticEgg ? 0.28 : 0.46)),
    g: Math.round(baseTone.g * (isExoticEgg ? 0.72 : 0.54) + pigment.g * (isExoticEgg ? 0.28 : 0.46)),
    b: Math.round(baseTone.b * (isExoticEgg ? 0.72 : 0.54) + pigment.b * (isExoticEgg ? 0.28 : 0.46)),
  };
  return recolorBaseFoodRegion(raw, custardTint, isExoticEgg ? 0.8 : 0.58, () => true, isExoticEgg ? 0.74 : 1.0);
}

interface BedGeometry {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle?: number;
}

const BED_BY_STYLE: Record<ModularDishStyle, BedGeometry> = {
  paella: { cx: 160, cy: 152, rx: 86, ry: 39 },
  risotto: { cx: 156, cy: 146, rx: 74, ry: 32 },
  wok: { cx: 144, cy: 164, rx: 76, ry: 37 },
  rice: { cx: 160, cy: 149, rx: 77, ry: 38 },
  pizza: { cx: 160, cy: 149, rx: 78, ry: 41 },
  focaccia: { cx: 158, cy: 140, rx: 70, ry: 37 },
  quiche: { cx: 160, cy: 140, rx: 70, ry: 34 },
  empanada: { cx: 168, cy: 156, rx: 66, ry: 35 },
  pasta: { cx: 160, cy: 144, rx: 74, ry: 35 },
  croquetas: { cx: 160, cy: 150, rx: 72, ry: 35 },
  crepes: { cx: 160, cy: 144, rx: 70, ry: 35 },
  toast: { cx: 156, cy: 136, rx: 58, ry: 31 },
  revuelto: { cx: 160, cy: 160, rx: 74, ry: 34 },
  revuelto_exotico: { cx: 160, cy: 160, rx: 74, ry: 34 },
  tortilla: { cx: 160, cy: 148, rx: 76, ry: 37 },
  tortilla_exotica: { cx: 160, cy: 148, rx: 76, ry: 37 },
  potato: { cx: 160, cy: 150, rx: 80, ry: 40 },
  cheese: { cx: 158, cy: 144, rx: 68, ry: 35 },
  crema: { cx: 146, cy: 142, rx: 58, ry: 26 },
  pot: { cx: 158, cy: 126, rx: 72, ry: 23 },
  platter: { cx: 158, cy: 154, rx: 94, ry: 34, angle: -0.22 },
  plate: { cx: 160, cy: 152, rx: 84, ry: 46 },
};

function bedPoint(bed: BedGeometry, ox: number, oy: number): { x: number; y: number } {
  const lx = ox * bed.rx;
  const ly = oy * bed.ry;
  const ang = bed.angle ?? 0;
  if (ang === 0) {
    return { x: bed.cx + lx, y: bed.cy + ly };
  }
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  return {
    x: bed.cx + lx * cos - ly * sin,
    y: bed.cy + lx * sin + ly * cos,
  };
}

function drawBitmapCentered(
  ctx: CanvasRenderingContext2D,
  bmp: TrimmedBitmap,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  rotationRad = 0,
  filter?: string,
  shadowAlpha = 0.52,
  brothRippleColor?: string
) {
  const scale = Math.min(maxW / bmp.w, maxH / bmp.h);
  const dw = bmp.w * scale;
  const dh = bmp.h * scale;

  ctx.save();
  ctx.translate(cx, cy);

  if (shadowAlpha > 0) {
    ctx.save();
    ctx.translate(0, dh * 0.28);
    ctx.fillStyle = `rgba(16, 6, 1, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(6, dw * 0.43), Math.max(3, dh * 0.17), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (rotationRad !== 0) ctx.rotate(rotationRad);
  if (filter) ctx.filter = filter;

  ctx.drawImage(bmp.canvas, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();

  if (brothRippleColor) {
    ctx.save();
    ctx.strokeStyle = brothRippleColor;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy + dh * 0.22, dw * 0.42, dh * 0.13, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSaucePool(
  ctx: CanvasRenderingContext2D,
  bed: BedGeometry,
  colorInner: string,
  colorOuter: string,
  scale = 0.85
) {
  ctx.save();
  ctx.translate(bed.cx, bed.cy);
  if (bed.angle) ctx.rotate(bed.angle);
  const rx = bed.rx * scale;
  const ry = bed.ry * scale;
  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, colorInner);
  grad.addColorStop(0.7, colorOuter);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const BASE_CONSUMED_ID: Partial<Record<ModularDishStyle, string>> = {
  paella: 'ing_arroz_grano',
  risotto: 'ing_arroz_grano',
  wok: 'ing_arroz_grano',
  rice: 'ing_arroz_grano',
  pizza: 'ing_masa_madre',
  focaccia: 'ing_masa_madre',
  quiche: 'ing_harina_trigo',
  empanada: 'ing_harina_trigo',
  pasta: 'ing_harina_trigo',
  croquetas: 'ing_harina_trigo',
  crepes: 'ing_harina_trigo',
  toast: 'ing_pan_rustico',
  revuelto: 'ing_huevos_corral',
  revuelto_exotico: 'ing_huevos_araknoide',
  tortilla: 'ing_huevos_corral',
  tortilla_exotica: 'ing_huevos_araknoide',
  potato: 'ing_patata_montana',
  cheese: 'ing_queso_cabra',
  crema: 'ing_leche_fresca',
};

const CULINARY_TOPPING_PRIORITY: Record<string, number> = {
  ing_cangrejo_cueva: 1,
  ing_salmon_helado: 2,
  ing_trucha_arroyo: 3,
  ing_carne_devorador: 4,
  ing_lomo_jabali: 5,
  ing_carne_roja: 6,
  ing_pollo_calidad: 7,
  ing_carne_ahumada: 8,
  ing_orejas_goblin: 9,
  ing_bichos_tesoro: 10,
  ing_larvas_araknoide: 11,
  ing_setas_cueva: 15,
  ing_hortalizas_huerto: 16,
  ing_manzana_roja: 16.2,
  ing_fresas_bosque: 16.4,
  ing_bayas_heladas: 16.6,
  ing_patata_montana: 17,
  ing_huevos_corral: 18,
  ing_huevos_araknoide: 19,
  ing_queso_cabra: 20,
  ing_pan_rustico: 21,
  ing_masa_madre: 22,
  ing_harina_trigo: 24,
  ing_mantequilla_salada: 26,
  ing_leche_fresca: 28,
  ing_limon_dorado: 29,
  ing_ajo_silvestre: 30,
  ing_especias_dragon: 31,
  ing_hierbas_bosque: 32,
  ing_pimienta_negra: 33,
  ing_sal_glacial: 34,
  ing_azucar: 35,
  ing_canela: 36,
};

const GARNISH_IDS = new Set([
  'ing_ajo_silvestre',
  'ing_especias_dragon',
  'ing_hierbas_bosque',
  'ing_pimienta_negra',
  'ing_sal_glacial',
  'ing_azucar',
  'ing_canela',
]);

async function renderModularDishToDataUrl(spec: ParsedModularSpec): Promise<string> {
  const { ingredientIds, style, fallbackSrc } = spec;

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return fallbackSrc;
  ctx.scale(OUTPUT_SIZE / CANVAS_SIZE, OUTPUT_SIZE / CANVAS_SIZE);

  const sortedKey = [...ingredientIds].sort().join('__');
  const rng = createSeededRandom(`${style}:${sortedKey}`);
  const bed = BED_BY_STYLE[style] ?? BED_BY_STYLE.plate;
  const idSet = new Set(ingredientIds);

  // Determine consumed base ingredient & whether a full veggie/mushroom base dish applies on 'plate'
  let consumedByBase = BASE_CONSUMED_ID[style];
  let plateAssetOverride: string | null = null;
  if (style === 'plate') {
    const solidsOnly = ingredientIds.filter(
      (id) =>
        !GARNISH_IDS.has(id) &&
        id !== 'ing_leche_fresca' &&
        id !== 'ing_mantequilla_salada' &&
        id !== 'ing_harina_trigo'
    );
    if (solidsOnly.length === 1 && solidsOnly[0] === 'ing_hortalizas_huerto') {
      plateAssetOverride = BASE_ASSETS.verduras;
      consumedByBase = 'ing_hortalizas_huerto';
    } else if (solidsOnly.length === 1 && solidsOnly[0] === 'ing_setas_cueva') {
      plateAssetOverride = BASE_ASSETS.setas;
      consumedByBase = 'ing_setas_cueva';
    }
  }

  const pigment = computeDishPigment(ingredientIds, consumedByBase);
  const exoticEggPigment: RgbColor = {
    r: Math.round(134 * 0.72 + pigment.r * 0.28),
    g: Math.round(74 * 0.72 + pigment.g * 0.28),
    b: Math.round(130 * 0.72 + pigment.b * 0.28),
  };

  // 1. Load & render already-generated base dish, recolored dynamically according to ingredients
  const baseAssetPath =
    style === 'paella'
      ? BASE_ASSETS.paella
      : style === 'risotto'
      ? BASE_ASSETS.risotto
      : style === 'wok'
      ? BASE_ASSETS.wok
      : style === 'rice'
      ? BASE_ASSETS.rice
      : style === 'pizza'
      ? BASE_ASSETS.pizza
      : style === 'focaccia'
      ? BASE_ASSETS.focaccia
      : style === 'quiche'
      ? BASE_ASSETS.quiche
      : style === 'empanada'
      ? BASE_ASSETS.empanada
      : style === 'pasta'
      ? BASE_ASSETS.pasta
      : style === 'croquetas'
      ? BASE_ASSETS.croquetas
      : style === 'crepes'
      ? BASE_ASSETS.crepes
      : style === 'toast'
      ? BASE_ASSETS.toast
      : style === 'revuelto' || style === 'revuelto_exotico'
      ? BASE_ASSETS.revuelto
      : style === 'tortilla' || style === 'tortilla_exotica'
      ? BASE_ASSETS.plate
      : style === 'potato'
      ? BASE_ASSETS.potato
      : style === 'cheese'
      ? BASE_ASSETS.cheese
      : style === 'crema'
      ? BASE_ASSETS.crema
      : style === 'pot'
      ? BASE_ASSETS.pot
      : style === 'platter'
      ? BASE_ASSETS.platter
      : plateAssetOverride || BASE_ASSETS.plate;

  const rawBaseBmp = await loadTrimmedBitmap(baseAssetPath);
  if (!rawBaseBmp) return fallbackSrc;

  let baseBmp = rawBaseBmp;
  let risottoSpoonOverlay: TrimmedBitmap | null = null;

  if (style === 'rice') {
    // Recolor ONLY the rice mound inside dish_single_arroz_cazuela.png, leaving terracotta bowl & steam intact
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.78, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.36;
      const dy = (v - 0.44) / 0.215;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 136 && r - b < 68;
    });
  } else if (style === 'risotto') {
    let cachedStrip = strippedBaseCache.get('risotto');
    if (!cachedStrip) {
      // Clean any protruding purple eggs above the back bowl rim, and preserve the spoon on the upper right
      const cleaned = stripPurpleEggsAndFill(rawBaseBmp, {
        sampleBox: [0.22, 0.46, 0.4, 0.56],
        rimRgb: [58, 46, 38],
        dilationRadius: 6,
        classifyPixel: (u, v) => {
          const inRim = ((u - 0.49) / 0.41) ** 2 + ((v - 0.46) / 0.25) ** 2 <= 1;
          return inRim ? 'rim' : 'clear';
        },
      });
      let spoonOverlay: TrimmedBitmap | null = null;
      const spoonCanvas = document.createElement('canvas');
      spoonCanvas.width = cleaned.w;
      spoonCanvas.height = cleaned.h;
      const sCtx = spoonCanvas.getContext('2d');
      const bCtx = cleaned.canvas.getContext('2d', { willReadFrequently: true });
      if (sCtx && bCtx) {
        const sData = sCtx.createImageData(cleaned.w, cleaned.h);
        const bPixels = bCtx.getImageData(0, 0, cleaned.w, cleaned.h).data;
        for (let y = 0; y < cleaned.h; y++) {
          const v = y / cleaned.h;
          if (v < 0.24 || v > 0.51) continue;
          for (let x = 0; x < cleaned.w; x++) {
            const u = x / cleaned.w;
            if (u < 0.67 || u > 0.85) continue;
            const idx = (y * cleaned.w + x) * 4;
            const r = bPixels[idx];
            const g = bPixels[idx + 1];
            const b = bPixels[idx + 2];
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (bPixels[idx + 3] > 30 && sat < 34) {
              sData.data[idx] = r;
              sData.data[idx + 1] = g;
              sData.data[idx + 2] = b;
              sData.data[idx + 3] = bPixels[idx + 3];
            }
          }
        }
        sCtx.putImageData(sData, 0, 0);
        spoonOverlay = { canvas: spoonCanvas, w: cleaned.w, h: cleaned.h };
      }
      cachedStrip = { bmp: cleaned, spoonOverlay };
      strippedBaseCache.set('risotto', cachedStrip);
    }
    baseBmp = cachedStrip.bmp;
    risottoSpoonOverlay = cachedStrip.spoonOverlay;
  } else if (style === 'wok') {
    let cachedStrip = strippedBaseCache.get('wok');
    if (!cachedStrip) {
      const cleaned = stripPurpleEggsAndFill(rawBaseBmp, {
        sampleBox: [0.22, 0.5, 0.42, 0.64],
        rimRgb: [40, 36, 34],
        dilationRadius: 6,
        classifyPixel: (u, v) => {
          const inSkillet = ((u - 0.44) / 0.42) ** 2 + ((v - 0.52) / 0.3) ** 2 <= 1;
          return inSkillet ? 'rim' : 'clear';
        },
      });
      cachedStrip = { bmp: cleaned, spoonOverlay: null };
      strippedBaseCache.set('wok', cachedStrip);
    }
    baseBmp = cachedStrip.bmp;
  } else if (style === 'revuelto' || style === 'revuelto_exotico') {
    let cachedStrip = strippedBaseCache.get('revuelto');
    if (!cachedStrip) {
      const cleaned = stripPurpleEggsAndFill(rawBaseBmp, {
        sampleBox: [0.22, 0.49, 0.46, 0.67],
        rimRgb: [44, 50, 58],
        dilationRadius: 6,
        drawEdgeOutline: true,
        classifyPixel: (u, v) => {
          const inMound = ((u - 0.5) / 0.37) ** 2 + ((v - 0.52) / 0.24) ** 2 <= 1 && v >= 0.28;
          if (inMound) return 'fill';
          const inPlate = ((u - 0.5) / 0.47) ** 2 + ((v - 0.52) / 0.33) ** 2 <= 1;
          return inPlate ? 'rim' : 'clear';
        },
      });
      cachedStrip = { bmp: cleaned, spoonOverlay: null };
      strippedBaseCache.set('revuelto', cachedStrip);
    }
    baseBmp = recolorBaseFoodRegion(
      cachedStrip.bmp,
      style === 'revuelto_exotico' ? exoticEggPigment : pigment,
      style === 'revuelto_exotico' ? 0.8 : 0.48,
      (u, v, r, g, b) => {
        const dx = (u - 0.5) / 0.4;
        const dy = (v - 0.52) / 0.27;
        if (dx * dx + dy * dy > 1) return false;
        return r > 128 && g > 88 && r - b > 26;
      },
      style === 'revuelto_exotico' ? 0.74 : 1.0
    );
  } else if (style === 'pasta') {
    let cachedStrip = strippedBaseCache.get('pasta');
    if (!cachedStrip) {
      const cleaned = stripPurpleEggsAndFill(rawBaseBmp, {
        sampleBox: [0.22, 0.5, 0.48, 0.68],
        rimRgb: [48, 42, 38],
        dilationRadius: 6,
        drawEdgeOutline: true,
        classifyPixel: (u, v) => {
          const inPasta = ((u - 0.5) / 0.38) ** 2 + ((v - 0.45) / 0.24) ** 2 <= 1 && v >= 0.22;
          if (inPasta) return 'fill';
          const inBowl = ((u - 0.5) / 0.45) ** 2 + ((v - 0.46) / 0.29) ** 2 <= 1;
          return inBowl ? 'rim' : 'clear';
        },
      });
      cachedStrip = { bmp: cleaned, spoonOverlay: null };
      strippedBaseCache.set('pasta', cachedStrip);
    }
    baseBmp = recolorBaseFoodRegion(cachedStrip.bmp, pigment, 0.56, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.4;
      const dy = (v - 0.46) / 0.26;
      if (dx * dx + dy * dy > 1) return false;
      return r > 125 && g > 92 && r - b > 22;
    });
  } else if (style === 'croquetas') {
    let cachedStrip = strippedBaseCache.get('croquetas');
    if (!cachedStrip) {
      const cleaned = stripPurpleEggsAndFill(rawBaseBmp, {
        sampleBox: [0.46, 0.47, 0.72, 0.61],
        rimRgb: [50, 56, 62],
        dilationRadius: 6,
        drawEdgeOutline: true,
        classifyPixel: (u, v) => {
          // Rotated oval matching the top-center croquette (-18 deg)
          const dx = u - 0.51;
          const dy = v - 0.33;
          const cos = 0.951;
          const sin = -0.309;
          const rx = dx * cos + dy * sin;
          const ry = -dx * sin + dy * cos;
          if ((rx / 0.205) ** 2 + (ry / 0.098) ** 2 <= 1) return 'fill';
          const inPlate = ((u - 0.5) / 0.45) ** 2 + ((v - 0.54) / 0.29) ** 2 <= 1;
          return inPlate ? 'rim' : 'clear';
        },
      });
      cachedStrip = { bmp: cleaned, spoonOverlay: null };
      strippedBaseCache.set('croquetas', cachedStrip);
    }
    baseBmp = recolorBaseFoodRegion(cachedStrip.bmp, pigment, 0.32, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.36;
      const dy = (v - 0.48) / 0.28;
      if (dx * dx + dy * dy > 1) return false;
      return r > 128 && r - b > 34 && !(g > r * 0.9 && r < 140);
    });
  } else if (style === 'empanada') {
    // Recolor the exposed savory filling inside the halved empanada + warm glaze on golden pastry
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.72, (u, v, r, g, b) => {
      const dx = (u - 0.54) / 0.145;
      const dy = (v - 0.48) / 0.135;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum < 155;
    });
  } else if (style === 'crema') {
    // Recolor ONLY the creamy soup inside dish_single_crema_leche.png, leaving terracotta bowl & spoon intact
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.72, (u, v, r, g, b) => {
      if (u > 0.58 && v < 0.49) return false; // Wooden spoon handle
      const dx = (u - 0.46) / 0.33;
      const dy = (v - 0.42) / 0.16;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 125 && !(r - b > 82 && g < 145);
    });
  } else if (style === 'cheese') {
    // Recolor the bubbling gratin cheese inside the terracotta cazuela
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.65, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.32;
      const dy = (v - 0.43) / 0.2;
      const dist = dx * dx + dy * dy;
      if (dist > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (dist > 0.72 && r - g > 50 && g < 125) return false;
      return lum > 115 && (g > 110 || lum > 165);
    });
  } else if (style === 'pot') {
    // Recolor the stew broth surface inside kitchen_cooking_pot (never flat-fill over the artwork!)
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.72, (u, v, r, g, b) => {
      const dx = (u - 0.495) / 0.295;
      const dy = (v - 0.32) / 0.105;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 72;
    });
  } else if (style === 'potato') {
    // Subtle glaze tint on the roasted potatoes inside the plate
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.46, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.35;
      const dy = (v - 0.46) / 0.26;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 132 && g > 112;
    });
  } else if (style === 'focaccia') {
    // Organic sauce/herb/cheese glaze across the focaccia top
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.5, (u, v, r, g) => {
      const dx = (u - 0.5) / 0.33;
      const dy = (v - 0.39) / 0.2;
      if (dx * dx + dy * dy > 1) return false;
      return r > 150 && g > 95 && r >= g;
    });
  } else if (style === 'toast') {
    // Organic glaze across the toasted bread crumb top
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.44, (u, v, r, g) => {
      const dx = (u - 0.48) / 0.28;
      const dy = (v - 0.38) / 0.17;
      if (dx * dx + dy * dy > 1) return false;
      return r > 152 && g > 112 && r >= g;
    });
  } else if (style === 'crepes') {
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.44, (u, v, r, g, b) => {
      const dx = (u - 0.5) / 0.36;
      const dy = (v - 0.45) / 0.25;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 125 && (r - b > 35 || lum > 205);
    });
  } else if (style === 'platter') {
    // Tint the roasted jus across the entire tilted floor of the copper roasting platter
    baseBmp = recolorBaseFoodRegion(rawBaseBmp, pigment, 0.58, (u, v, r, g, b) => {
      const du = u - 0.49;
      const dv = v - 0.5;
      const cos = 0.976;
      const sin = -0.218;
      const dx = (du * cos + dv * sin) / 0.35;
      const dy = (-du * sin + dv * cos) / 0.145;
      if (dx * dx + dy * dy > 1) return false;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      return lum > 62;
    });
  }

  const baseBox =
    style === 'paella'
      ? { cx: 160, cy: 160, w: 300, h: 256 }
      : style === 'platter'
      ? { cx: 160, cy: 160, w: 300, h: 244 }
      : style === 'pot'
      ? { cx: 160, cy: 164, w: 284, h: 266 }
      : style === 'rice' || style === 'wok'
      ? { cx: 160, cy: 162, w: 286, h: 286 }
      : { cx: 160, cy: 160, w: 292, h: 254 };

  drawBitmapCentered(ctx, baseBmp, baseBox.cx, baseBox.cy, baseBox.w, baseBox.h, 0, undefined, 0);

  if (style === 'paella') {
    const ricePatch = await buildPaellaRicePatch(pigment);
    if (ricePatch) {
      drawBitmapCentered(ctx, ricePatch, 160, 152, 192, 92, 0, undefined, 0);
    }
  } else if (style === 'risotto') {
    const creamyPigment: RgbColor = {
      r: Math.round(pigment.r * 0.72 + 244 * 0.28),
      g: Math.round(pigment.g * 0.72 + 234 * 0.28),
      b: Math.round(pigment.b * 0.72 + 206 * 0.28),
    };
    const ricePatch = await buildPaellaRicePatch(creamyPigment);
    if (ricePatch) {
      drawBitmapCentered(ctx, ricePatch, 156, 148, 178, 80, 0, undefined, 0);
    }
    if (risottoSpoonOverlay) {
      drawBitmapCentered(ctx, risottoSpoonOverlay, baseBox.cx, baseBox.cy, baseBox.w, baseBox.h, 0, undefined, 0);
    }
  } else if (style === 'wok') {
    const ricePatch = await buildPaellaRicePatch(pigment);
    if (ricePatch) {
      drawBitmapCentered(ctx, ricePatch, 143, 166, 186, 102, -0.05, undefined, 0);
    }
  } else if (style === 'pizza') {
    const pizzaPatch = await buildPizzaInteriorPatch(pigment);
    if (pizzaPatch) {
      drawBitmapCentered(ctx, pizzaPatch, 160, 150, 182, 104, 0, undefined, 0);
    }
  } else if (style === 'quiche') {
    const quichePatch = await buildQuicheCustardPatch(pigment, idSet.has('ing_huevos_araknoide'));
    if (quichePatch) {
      drawBitmapCentered(ctx, quichePatch, 160, 142, 170, 92, 0, undefined, 0);
    }
  } else if (style === 'tortilla' || style === 'tortilla_exotica') {
    // Round Spanish potato tortilla disc seated cleanly on the ceramic plate
    const tortillaDisc = await loadTrimmedBitmap(BASE_ASSETS.tortillaDisc);
    if (tortillaDisc) {
      const tintedDisc = recolorBaseFoodRegion(
        tortillaDisc,
        style === 'tortilla_exotica' ? exoticEggPigment : pigment,
        style === 'tortilla_exotica' ? 0.8 : 0.44,
        () => true,
        style === 'tortilla_exotica' ? 0.73 : 1.0
      );
      drawBitmapCentered(ctx, tintedDisc, 160, 148, 186, 118, 0, undefined, 0.48);
    }
  } else if (style === 'platter' || (style === 'plate' && !plateAssetOverride)) {
    // Rich translucent glaze / roasted jus filling the full platter or plate floor
    drawSaucePool(
      ctx,
      bed,
      `rgba(${pigment.r}, ${pigment.g}, ${pigment.b}, 0.44)`,
      `rgba(${pigment.r}, ${pigment.g}, ${pigment.b}, 0.14)`,
      0.95
    );
  }

  // 2. Partition remaining ingredients (excluding the already-rendered base dish ingredient)
  const remaining = ingredientIds
    .filter((id) => {
      if (id === consumedByBase) return false;
      // On quiche, egg is already visibly baked as the golden custard interior
      if (style === 'quiche' && (id === 'ing_huevos_corral' || id === 'ing_huevos_araknoide')) return false;
      return true;
    })
    .sort((a, b) => (CULINARY_TOPPING_PRIORITY[a] ?? 50) - (CULINARY_TOPPING_PRIORITY[b] ?? 50));

  const toppings = remaining.length > 0 ? remaining : ingredientIds.slice(-1);

  // Optional subtle liquid sheen for butter/milk glaze beneath the scattered PNG chunks
  if (
    idSet.has('ing_leche_fresca') &&
    style !== 'crema' &&
    style !== 'rice' &&
    style !== 'risotto' &&
    style !== 'paella' &&
    style !== 'quiche'
  ) {
    drawSaucePool(ctx, bed, 'rgba(255, 251, 235, 0.38)', 'rgba(253, 230, 138, 0.12)', 0.74);
  }
  if (idSet.has('ing_mantequilla_salada')) {
    drawSaucePool(ctx, bed, 'rgba(251, 191, 36, 0.28)', 'rgba(217, 119, 6, 0.08)', 0.78);
  }

  // 3. Preload real PNG cutouts & chunk variants for EVERY topping ingredient
  const heroBitmapMap = new Map<string, TrimmedBitmap>();
  const chunkMap = new Map<string, TrimmedBitmap[]>();

  await Promise.all(
    toppings.map(async (id) => {
      if (!FOOD_CUTOUT_SPECS[id]) return;
      const [hero, chunks] = await Promise.all([loadPlateFreeFoodBitmap(id), loadChunkVariants(id)]);
      if (hero) heroBitmapMap.set(id, hero);
      if (chunks.length > 0) chunkMap.set(id, chunks);
    })
  );

  const cookedFilter = 'saturate(1.08) contrast(1.05) sepia(0.1) brightness(0.97)';
  const getFilterFor = (id: string) => (FOOD_CUTOUT_SPECS[id]?.warmCooked ? cookedFilter : undefined);
  const brothRipple =
    style === 'pot' || style === 'crema'
      ? `rgba(${Math.min(255, pigment.r + 48)}, ${Math.min(255, pigment.g + 48)}, ${Math.min(255, pigment.b + 48)}, 0.56)`
      : undefined;

  const mainSolids = toppings.filter((id) => !GARNISH_IDS.has(id) && id !== 'ing_leche_fresca');
  const garnishes = toppings.filter((id) => GARNISH_IDS.has(id));
  const hasCreamSecondary = toppings.includes('ing_leche_fresca') && style !== 'crema';

  // 4. Arrange PNG ingredient chunks scattered across the plate/base dish
  const isHeroPlatingStyle = (style === 'plate' && !plateAssetOverride) || style === 'platter';

  if (isHeroPlatingStyle && mainSolids.length >= 1) {
    // Plate / Roasting Platter: generous bountiful spread filling the entire vessel edge-to-edge
    const heroPlacements: Array<{ id: string; bmp: TrimmedBitmap; x: number; y: number; sz: number; rot: number; shadow: number }> = [];

    const firstId = mainSolids[0];
    const firstHero = heroBitmapMap.get(firstId);
    const firstChunks = chunkMap.get(firstId) ?? (firstHero ? [firstHero] : []);
    const heroPool = firstChunks.length >= 2 ? firstChunks : firstHero ? [firstHero] : [];

    if (heroPool.length > 0) {
      const heroSlots: Array<[number, number, number, number]> =
        mainSolids.length === 1
          ? [
              [-0.44, 0.06, 94, -0.14],
              [0.02, -0.12, 92, 0.04],
              [0.46, 0.06, 88, 0.18],
            ]
          : [
              [-0.44, 0.02, 88, -0.14],
              [-0.02, -0.18, 82, 0.06],
              [0.44, -0.02, 82, 0.18],
            ];
      heroSlots.forEach(([ox, oy, sz, baseRot], idx) => {
        const pt = bedPoint(bed, ox + (rng() - 0.5) * 0.06, oy + (rng() - 0.5) * 0.06);
        heroPlacements.push({
          id: firstId,
          bmp: heroPool[idx % heroPool.length],
          x: pt.x,
          y: pt.y,
          sz,
          rot: baseRot + (rng() - 0.5) * 0.18,
          shadow: 0.55,
        });
      });
    }

    const extraSolids = mainSolids.slice(1);
    extraSolids.forEach((id, sIdx) => {
      const chunks = chunkMap.get(id) ?? (heroBitmapMap.get(id) ? [heroBitmapMap.get(id)!] : []);
      if (chunks.length === 0) return;
      const slots: Array<[number, number, number]> =
        sIdx === 0
          ? [
              [0.6, -0.1, 58],
              [-0.6, -0.14, 56],
              [0.18, 0.38, 56],
              [-0.24, 0.34, 54],
            ]
          : [
              [0.52, 0.26, 52],
              [-0.5, 0.28, 52],
              [0.24, -0.34, 48],
              [-0.26, -0.32, 48],
            ];
      slots.forEach(([ox, oy, sz], k) => {
        const pt = bedPoint(bed, ox + (rng() - 0.5) * 0.08, oy + (rng() - 0.5) * 0.08);
        heroPlacements.push({
          id,
          bmp: chunks[k % chunks.length],
          x: pt.x,
          y: pt.y,
          sz: sz + (rng() - 0.5) * 6,
          rot: (rng() - 0.5) * 0.72,
          shadow: 0.46,
        });
      });
    });

    // Sort back-to-front by screen Y so foreground pieces overlap background cuts cleanly
    heroPlacements.sort((a, b) => a.y - b.y);
    for (const p of heroPlacements) {
      drawBitmapCentered(
        ctx,
        p.bmp,
        p.x,
        p.y,
        p.sz,
        p.sz * 0.9,
        p.rot,
        getFilterFor(p.id),
        p.shadow
      );
    }
  } else if (mainSolids.length >= 1) {
    // Scattered dish beds: pack generous ingredient PNGs evenly across the whole dish surface
    const totalSolids = mainSolids.length;
    const chunksPerSolid = totalSolids === 1 ? 6 : totalSolids === 2 ? 4 : 3;
    const placements: Array<{ id: string; bmp: TrimmedBitmap; x: number; y: number; sz: number; rot: number }> = [];

    const scatterRing: Array<[number, number]> = [
      [-0.56, -0.14],
      [0.54, -0.12],
      [-0.14, 0.38],
      [0.26, 0.34],
      [-0.48, 0.28],
      [0.12, -0.36],
      [0.58, 0.14],
      [-0.24, -0.06],
      [0.2, 0.04],
      [-0.28, -0.34],
      [0.4, -0.28],
    ];

    let slotIdx = Math.floor(rng() * scatterRing.length);
    mainSolids.forEach((id, sIdx) => {
      const hero = heroBitmapMap.get(id);
      const chunks = chunkMap.get(id) ?? (hero ? [hero] : []);
      if (chunks.length === 0) return;

      const count = chunksPerSolid;
      const baseSz = sIdx === 0 ? (totalSolids === 1 ? 52 : 48) : 42;

      for (let k = 0; k < count; k++) {
        const [rxFrac, ryFrac] = scatterRing[(slotIdx + k * 3) % scatterRing.length];
        const ox = Math.max(-0.68, Math.min(0.68, rxFrac + (rng() - 0.5) * 0.12));
        const oy = Math.max(-0.58, Math.min(0.58, ryFrac + (rng() - 0.5) * 0.12));
        const pt = bedPoint(bed, ox, oy);
        const bmp = chunks[(k + sIdx) % chunks.length];
        const sz = baseSz + (rng() - 0.5) * 6;
        placements.push({
          id,
          bmp,
          x: pt.x,
          y: pt.y,
          sz,
          rot: (rng() - 0.5) * 0.72,
        });
      }
      slotIdx += 1;
    });

    placements.sort((a, b) => a.y - b.y);
    for (const p of placements) {
      drawBitmapCentered(
        ctx,
        p.bmp,
        p.x,
        p.y,
        p.sz,
        p.sz * 0.9,
        p.rot,
        getFilterFor(p.id),
        0.42,
        brothRipple
      );
    }
  }

  // Optional cream swirl dollop PNG when milk is a secondary topping on a solid dish
  if (hasCreamSecondary) {
    const creamChunks = chunkMap.get('ing_leche_fresca') ?? [];
    const creamBmp = creamChunks[0] ?? heroBitmapMap.get('ing_leche_fresca');
    if (creamBmp) {
      const pt = bedPoint(bed, (rng() - 0.5) * 0.25, -0.08);
      drawBitmapCentered(
        ctx,
        creamBmp,
        pt.x,
        pt.y,
        32,
        26,
        (rng() - 0.5) * 0.3,
        undefined,
        0.22
      );
    }
  }

  // 5. Scatter Aromatic & Spice Garnishes as real PNG cutouts across the full dish
  const garnishSlots: Array<[number, number]> = [
    [-0.56, -0.22],
    [0.54, -0.18],
    [-0.16, 0.38],
    [0.42, 0.28],
    [0.04, -0.06],
    [-0.44, 0.22],
    [0.2, -0.34],
  ];

  garnishes.forEach((id, gIdx) => {
    const chunks = chunkMap.get(id) ?? [];
    const gBmp = heroBitmapMap.get(id);
    const pool = chunks.length > 0 ? chunks : gBmp ? [gBmp] : [];
    if (pool.length === 0) return;

    const pieces = mainSolids.length === 0 ? 6 : 4;
    const sz =
      id === 'ing_sal_glacial' ||
      id === 'ing_pimienta_negra' ||
      id === 'ing_azucar' ||
      id === 'ing_canela'
        ? mainSolids.length === 0
          ? 28
          : 22
        : mainSolids.length === 0
        ? 40
        : 32;

    for (let k = 0; k < pieces; k++) {
      const [rxFrac, ryFrac] = garnishSlots[(gIdx * 2 + k * 2) % garnishSlots.length];
      const pt = bedPoint(bed, rxFrac + (rng() - 0.5) * 0.14, ryFrac + (rng() - 0.5) * 0.14);
      const bmp = pool[(k + gIdx) % pool.length];
      drawBitmapCentered(
        ctx,
        bmp,
        pt.x,
        pt.y,
        sz,
        sz * 0.92,
        (rng() - 0.5) * 0.9,
        getFilterFor(id),
        0.28,
        brothRipple
      );
    }
  });

  try {
    const webp = canvas.toDataURL('image/webp', 0.88);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/png');
  } catch {
    return fallbackSrc;
  }
}

export function getModularDishCacheKey(spec: ParsedModularSpec): string {
  const sortedIds = [...spec.ingredientIds].sort().join('__');
  return `v7:${spec.style}:${sortedIds}`;
}

export function composeModularDish(src: string): Promise<string> {
  const spec = parseModularDishSrc(src);
  if (!spec) return Promise.resolve(src);

  const cacheKey = getModularDishCacheKey(spec);
  const cached = composedDishCache.get(cacheKey);
  if (cached) {
    setBoundedCache(composedDishCache, cacheKey, cached, 80);
    return Promise.resolve(cached);
  }

  const pending = composedDishInFlight.get(cacheKey);
  if (pending) return pending;

  const job = renderModularDishToDataUrl(spec)
    .then((dataUrl) => {
      setBoundedCache(composedDishCache, cacheKey, dataUrl, 80);
      return dataUrl;
    })
    .catch(() => spec.fallbackSrc)
    .finally(() => {
      composedDishInFlight.delete(cacheKey);
    });

  composedDishInFlight.set(cacheKey, job);
  return job;
}

export function useModularDishUrl(src: string | undefined): string {
  const safeSrc = src || '';
  const spec = parseModularDishSrc(safeSrc);
  const cacheKey = spec ? getModularDishCacheKey(spec) : null;

  const [resolved, setResolved] = useState<string>(() => {
    if (!spec || !cacheKey) return safeSrc;
    return composedDishCache.get(cacheKey) || spec.fallbackSrc;
  });

  useEffect(() => {
    if (!spec || !cacheKey) {
      setResolved(safeSrc);
      return;
    }
    const cached = composedDishCache.get(cacheKey);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    setResolved(spec.fallbackSrc);
    composeModularDish(safeSrc).then((out) => {
      if (active) setResolved(out);
    });
    return () => {
      active = false;
    };
  }, [safeSrc, cacheKey]);

  return resolved;
}
