import type { IngredientCategory } from '../data/cookingData';

export type CookingMethod =
  | 'skillet'
  | 'pot'
  | 'platter'
  | 'sandwich'
  | 'paella'
  | 'omelette'
  | 'pizza'
  | 'croquetas'
  | 'pastry'
  | 'dessert_cream'
  | 'prep_chop'
  | 'rice'
  | 'garlic_soup'
  | 'empanada'
  | 'empanada_grande';

export type CategoryPrepStyle =
  | 'sear'
  | 'chop'
  | 'sweet_dust'
  | 'flour_puff'
  | 'cream_whirl'
  | 'aroma_ring'
  | 'sea_splash'
  | 'arcane_mist';

export interface CategoryPrepTheme {
  id: IngredientCategory;
  label: string;
  prepAction: string;
  accentColor: string;
  glowRgba: string;
  sparkColor: string;
  secondaryColor: string;
  sunburstRgba: string;
  prepStyle: CategoryPrepStyle;
}

export const CATEGORY_PREP_THEMES: Record<IngredientCategory, CategoryPrepTheme> = {
  carnes: {
    id: 'carnes',
    label: 'Carnes',
    prepAction: 'Sellado a la brasa',
    accentColor: '#ef4444',
    glowRgba: 'rgba(239, 68, 68, 0.34)',
    sparkColor: '#fb923c',
    secondaryColor: '#fca5a5',
    sunburstRgba: 'rgba(239, 68, 68, 0.22)',
    prepStyle: 'sear',
  },
  verduras: {
    id: 'verduras',
    label: 'Verduras',
    prepAction: 'Corte fresco de huerto',
    accentColor: '#22c55e',
    glowRgba: 'rgba(34, 197, 94, 0.32)',
    sparkColor: '#4ade80',
    secondaryColor: '#bef264',
    sunburstRgba: 'rgba(34, 197, 94, 0.2)',
    prepStyle: 'chop',
  },
  frutas: {
    id: 'frutas',
    label: 'Frutas',
    prepAction: 'Macerado dulce',
    accentColor: '#ec4899',
    glowRgba: 'rgba(236, 72, 153, 0.32)',
    sparkColor: '#f472b6',
    secondaryColor: '#fde047',
    sunburstRgba: 'rgba(236, 72, 153, 0.22)',
    prepStyle: 'sweet_dust',
  },
  harinas: {
    id: 'harinas',
    label: 'Harinas',
    prepAction: 'Amasado y horneado',
    accentColor: '#eab308',
    glowRgba: 'rgba(234, 179, 8, 0.32)',
    sparkColor: '#fde68a',
    secondaryColor: '#fef3c7',
    sunburstRgba: 'rgba(245, 158, 11, 0.22)',
    prepStyle: 'flour_puff',
  },
  lacteos: {
    id: 'lacteos',
    label: 'Lácteos',
    prepAction: 'Batido cremoso',
    accentColor: '#f59e0b',
    glowRgba: 'rgba(254, 243, 199, 0.3)',
    sparkColor: '#fef3c7',
    secondaryColor: '#fbbf24',
    sunburstRgba: 'rgba(251, 191, 36, 0.22)',
    prepStyle: 'cream_whirl',
  },
  especias: {
    id: 'especias',
    label: 'Especias',
    prepAction: 'Tostado aromático',
    accentColor: '#f97316',
    glowRgba: 'rgba(249, 115, 22, 0.34)',
    sparkColor: '#fb923c',
    secondaryColor: '#fde047',
    sunburstRgba: 'rgba(249, 115, 22, 0.24)',
    prepStyle: 'aroma_ring',
  },
  pescados: {
    id: 'pescados',
    label: 'Pescados',
    prepAction: 'Fileteado marino',
    accentColor: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.34)',
    sparkColor: '#7dd3fc',
    secondaryColor: '#e0f2fe',
    sunburstRgba: 'rgba(56, 189, 248, 0.22)',
    prepStyle: 'sea_splash',
  },
  monstruos: {
    id: 'monstruos',
    label: 'Monstruos',
    prepAction: 'Alquimia exótica',
    accentColor: '#c084fc',
    glowRgba: 'rgba(192, 132, 252, 0.36)',
    sparkColor: '#d8b4fe',
    secondaryColor: '#f0abfc',
    sunburstRgba: 'rgba(168, 85, 247, 0.24)',
    prepStyle: 'arcane_mist',
  },
};

export function resolveCookingMethod(
  recipe?: { name?: string; lore?: string; specificIngredientIds?: string[] } | null,
  ingredients?: { id: string }[]
): CookingMethod {
  const name = (recipe?.name ?? '').toLowerCase();
  const lore = (recipe?.lore ?? '').toLowerCase();
  const ids = new Set([
    ...(recipe?.specificIngredientIds ?? []),
    ...(ingredients?.map((i) => i.id) ?? []),
  ]);

  if (/\b(paella|arroz del senyoret|arroz a banda)\b/i.test(name) || /\ben paella\b/i.test(lore)) {
    return 'paella';
  }

  if (/\btortilla\b/i.test(name)) {
    return 'omelette';
  }

  if (/\b(pizza|focaccia|coca de recapte)\b/i.test(name) || /\bpizza\b|horno de leña/i.test(lore)) {
    return 'pizza';
  }

  if (/\bcroquetas?\b/i.test(name) || /\bcroquetas?\b/i.test(lore)) {
    return 'croquetas';
  }

  if (
    (/\b(rosc[oó]n|bollos?|tortitas?|pancakes?|crepes?|tarta|flan|bizcocho|magdalenas|rosquillas|buñuelos|filloas|quesada|scones|coca dulce|leche frita|torrijas)\b/i.test(
      name
    ) ||
      /\bmanzana asada\b|\bmanzanas asadas\b/i.test(name)) &&
    !/\bparmentier\b/i.test(name)
  ) {
    return 'pastry';
  }

  if (
    /\b(natillas|crema catalana|crema de lim[oó]n|lemon curd|crema tibia de leche|fresas con nata|macedonia con nata|arroz con leche|arroz cremoso con leche|compota|caramelo|cuajada|panna cotta|fresas y crema|alm[ií]bar)\b/i.test(
      name
    ) ||
    /infusi[oó]n tostada de canela|infusi[oó]n arom[aá]tica/i.test(name)
  ) {
    return 'dessert_cream';
  }

  if (
    /\b(sushi|ceviche|tartar|macedonia|fresas maceradas|carpaccio|salpic[oó]n)\b/i.test(name) ||
    /lim[oó]n confitado/i.test(name)
  ) {
    return 'prep_chop';
  }

  if (
    /\b(bocadillo|s[aá]ndwich|tosta|mollete|chapata|hamburguesa|bruschetta|crab roll|montadito|pepito|serranito|pa amb tom[aà]quet)\b/i.test(
      name
    ) ||
    (ids.has('ing_pan_rustico') && !/\b(pan de ajo|huevos rotos|sopas?|pudding|migas|torrijas|txangurro)\b/i.test(name))
  ) {
    return 'sandwich';
  }

  if (/\b(arroz|risotto|oyakodon|onigiri)\b/i.test(name) || ids.has('ing_arroz_grano')) {
    return 'rice';
  }

  if (
    /\bsopas? de ajo\b/i.test(name) ||
    (ids.has('ing_ajo_silvestre') &&
      ids.has('ing_pan_rustico') &&
      !/\b(pan de ajo|bruschetta|croque|bocadillo|tosta|migas|txangurro)\b/i.test(name))
  ) {
    return 'garlic_soup';
  }

  if (
    /\b(estofado|guiso|caldereta|marmitako|ramen|sopas?|fondue|cazuela|bourguignon|parmentier|fricas[eé]|stroganoff|shakshuka|olla podrida|caldo|zarzuela|suquet|puchero|cocido|mojo|alioli|salmuera)\b/i.test(
      name
    ) ||
    /crema suave|patatas a la riojana|patatas a la importancia|patatas revolconas/i.test(name) ||
    /en olla|en cazuela|cazuela de barro|caldo (caliente|sustancioso)|guisad[ao]|fuego lento|mortero/i.test(
      lore
    )
  ) {
    return 'pot';
  }

  if (
    !/\bmilanesa\b/i.test(name) &&
    (/\bempanada\s+(gallega|grande|entera|casera|marinera)\b/i.test(name) ||
      (/\bempanadas?\b/i.test(name) && /\b(gallego|gallega|en bandeja|empanada grande)\b/i.test(lore)))
  ) {
    return 'empanada_grande';
  }

  if (
    !/\bmilanesa\b/i.test(name) &&
    (/\bempanad(a|illa)s?\b/i.test(name) || /\bempanad(a|illa)s?\b/i.test(lore))
  ) {
    return 'empanada';
  }

  if (
    /\b(quiche|lasaña|gratinado|thermidor|gallega|wellington|cachopo|flamenqu[ií]n|txangurro)\b/i.test(name) ||
    (/\basado\b/.test(name) && !/a la plancha/.test(name)) ||
    /mar y montaña|pan de ajo/i.test(name) ||
    /al horno|hornead[ao]s?|piedra viva|gratinad[ao]|bandeja/i.test(lore)
  ) {
    return 'platter';
  }

  return 'skillet';
}

export function resolvePreparationCategory(
  ingredients?: { id: string; category: IngredientCategory }[],
  method?: CookingMethod
): IngredientCategory {
  if (!ingredients || ingredients.length === 0) return 'carnes';

  const cats = ingredients.map((i) => i.category);
  if (cats.includes('monstruos')) return 'monstruos';

  if (method === 'pastry' || method === 'dessert_cream') {
    if (cats.includes('frutas')) return 'frutas';
    if (cats.includes('lacteos') && !cats.includes('harinas')) return 'lacteos';
    if (cats.includes('harinas')) return 'harinas';
    if (cats.includes('especias')) return 'especias';
  }

  if (cats.includes('pescados')) return 'pescados';
  if (cats.includes('carnes')) return 'carnes';
  if (cats.includes('frutas')) return 'frutas';
  if (cats.includes('verduras')) return 'verduras';
  if (cats.includes('lacteos')) return 'lacteos';
  if (cats.includes('harinas')) return 'harinas';
  if (cats.includes('especias')) return 'especias';

  return cats[0] ?? 'carnes';
}

