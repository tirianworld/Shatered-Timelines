import { useEffect, useState } from 'react';
import type { DndDamageType } from '../types/dndCombatDamage';

export type CocktailVesselKind =
  | 'martini'
  | 'mug'
  | 'goblet'
  | 'rocks'
  | 'flute'
  | 'hurricane'
  | 'bottle'
  | 'tiki_skull';

export interface ParsedCocktailSpriteSpec {
  fallbackSrc: string;
  vessel: CocktailVesselKind;
  ingredientIds: string[];
  toType: DndDamageType;
  fromLabel: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
}

const ELEMENT_COLOR_PALETTE: Record<DndDamageType, { main: string; light: string; glow: string }> = {
  fire: { main: '#f97316', light: '#fde047', glow: '#ea580c' },
  cold: { main: '#0ea5e9', light: '#bae6fd', glow: '#38bdf8' },
  lightning: { main: '#06b6d4', light: '#fef08a', glow: '#22d3ee' },
  thunder: { main: '#6366f1', light: '#c7d2fe', glow: '#818cf8' },
  acid: { main: '#84cc16', light: '#ecfccb', glow: '#a3e635' },
  poison: { main: '#10b981', light: '#a7f3d0', glow: '#34d399' },
  necrotic: { main: '#9333ea', light: '#e9d5ff', glow: '#c084fc' },
  radiant: { main: '#f59e0b', light: '#fef9c3', glow: '#fde047' },
  force: { main: '#e11d48', light: '#fecdd3', glow: '#f43f5e' },
  psychic: { main: '#ec4899', light: '#fbcfe8', glow: '#f472b6' },
  slashing: { main: '#dc2626', light: '#fca5a5', glow: '#ef4444' },
  piercing: { main: '#64748b', light: '#e2e8f0', glow: '#94a3b8' },
  bludgeoning: { main: '#b45309', light: '#fde68a', glow: '#d97706' },
};

const INGREDIENT_ACCENT_COLORS: Record<string, string> = {
  ing_especias_dragon: '#ef4444',
  ing_pimienta_negra: '#92400e',
  ing_carne_ahumada: '#b45309',
  ing_sal_glacial: '#38bdf8',
  ing_bayas_heladas: '#6366f1',
  ing_salmon_helado: '#fb7185',
  ing_trucha_arroyo: '#60a5fa',
  ing_limon_dorado: '#facc15',
  ing_fresas_bosque: '#f43f5e',
  ing_manzana_roja: '#dc2626',
  ing_canela: '#d97706',
  ing_azucar: '#fef08a',
  ing_leche_fresca: '#fef9c3',
  ing_queso_cabra: '#fde68a',
  ing_mantequilla_salada: '#fbbf24',
  ing_hierbas_bosque: '#22c55e',
  ing_ajo_silvestre: '#e2e8f0',
  ing_setas_cueva: '#a855f7',
  ing_hortalizas_huerto: '#4ade80',
  ing_carne_devorador: '#7e22ce',
  ing_huevos_araknoide: '#c084fc',
  ing_larvas_araknoide: '#84cc16',
  ing_bichos_tesoro: '#f59e0b',
  ing_orejas_goblin: '#65a30d',
};

const svgCache = new Map<string, string>();

export function buildCocktailSpriteSrc(params: {
  vessel: CocktailVesselKind;
  ingredientIds: string[];
  toType: DndDamageType;
  fromLabel?: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
}): string {
  const sorted = [...params.ingredientIds].sort().join('__');
  const qs = new URLSearchParams({
    cocktail: sorted || 'base',
    vessel: params.vessel,
    to: params.toType,
    from: params.fromLabel || 'all',
    rarity: params.rarity,
  });
  return `/assets/items/Bebida.webp#${qs.toString()}`;
}

export function parseCocktailSpriteSrc(src: string | undefined): ParsedCocktailSpriteSpec | null {
  if (!src || !src.includes('#cocktail=')) return null;
  const hashIdx = src.indexOf('#');
  if (hashIdx === -1) return null;
  const fallbackSrc = src.slice(0, hashIdx) || '/assets/items/Bebida.webp';
  const params = new URLSearchParams(src.slice(hashIdx + 1));
  const rawIds = params.get('cocktail') || 'base';
  const ingredientIds = rawIds.split('__').filter(Boolean);
  const rawVessel = (params.get('vessel') || 'martini') as CocktailVesselKind;
  const validVessels: CocktailVesselKind[] = [
    'martini',
    'mug',
    'goblet',
    'rocks',
    'flute',
    'hurricane',
    'bottle',
    'tiki_skull',
  ];
  const vessel = validVessels.includes(rawVessel) ? rawVessel : 'martini';
  const rawTo = (params.get('to') || 'fire') as DndDamageType;
  const toType = ELEMENT_COLOR_PALETTE[rawTo] ? rawTo : 'fire';
  const rawRarity = params.get('rarity') || 'SR';
  const rarity: 'R' | 'SR' | 'SSR' | 'UR' =
    rawRarity === 'R' || rawRarity === 'SR' || rawRarity === 'SSR' || rawRarity === 'UR'
      ? rawRarity
      : 'SR';

  return {
    fallbackSrc,
    vessel,
    ingredientIds,
    toType,
    fromLabel: params.get('from') || 'all',
    rarity,
  };
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h;
}

function renderVesselSvgPaths(
  vessel: CocktailVesselKind,
  primary: string,
  secondary: string,
  highlight: string,
  ink: string
): string {
  switch (vessel) {
    case 'mug':
      return `
        <path d="M 62 42 L 77 42 C 84 42 86 48 86 55 L 86 67 C 86 74 82 78 75 78 L 62 78" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 62 42 L 77 42 C 84 42 86 48 86 55 L 86 67 C 86 74 82 78 75 78 L 62 78" fill="none" stroke="#eab308" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="26" y="34" width="40" height="54" rx="7" fill="url(#liqGrad)" stroke="${ink}" stroke-width="3.6"/>
        <path d="M 27 48 L 65 48 L 65 81 C 65 84 62 86 59 86 L 33 86 C 30 86 27 84 27 81 Z" fill="url(#liqGrad)"/>
        <rect x="25" y="42" width="42" height="6" rx="2" fill="#92400e" stroke="${ink}" stroke-width="2.2"/>
        <rect x="25" y="72" width="42" height="6" rx="2" fill="#92400e" stroke="${ink}" stroke-width="2.2"/>
        <path d="M 23 36 C 23 26 32 23 38 26 C 43 19 56 20 60 27 C 68 27 71 35 66 40 C 60 44 52 40 46 43 C 39 46 31 41 26 41 Z" fill="#fffbeb" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="38" cy="58" r="2.6" fill="${highlight}" opacity="0.85"/>
        <circle cx="53" cy="64" r="2.1" fill="${highlight}" opacity="0.8"/>
      `;
    case 'goblet':
      return `
        <path d="M 35 88 L 65 88 L 57 82 L 43 82 Z" fill="#eab308" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="46" y="61" width="8" height="22" fill="#ca8a04" stroke="${ink}" stroke-width="3"/>
        <circle cx="50" cy="69" r="5" fill="${secondary}" stroke="${ink}" stroke-width="2.4"/>
        <path d="M 27 25 L 73 25 C 73 48 64 62 50 62 C 36 62 27 48 27 25 Z" fill="rgba(255,255,255,0.22)" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 30 37 C 40 33 58 41 70 36 C 68 50 61 59 50 59 C 39 59 32 50 30 37 Z" fill="url(#liqGrad)" stroke="${ink}" stroke-width="2"/>
        <ellipse cx="50" cy="25" rx="23" ry="4.5" fill="rgba(255,255,255,0.35)" stroke="${ink}" stroke-width="2.8"/>
        <path d="M 34 33 L 36 50" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
      `;
    case 'rocks':
      return `
        <path d="M 26 30 L 74 30 L 69 84 C 68 87 65 89 61 89 L 39 89 C 35 89 32 87 31 84 Z" fill="rgba(255,255,255,0.24)" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M 28.5 45 C 40 41 58 48 71.5 44 L 68 83 C 67 85 65 87 61 87 L 39 87 C 35 87 33 85 32 83 Z" fill="url(#liqGrad)"/>
        <rect x="34" y="42" width="14" height="14" rx="3" transform="rotate(-14 41 49)" fill="${highlight}" fill-opacity="0.6" stroke="${ink}" stroke-width="2"/>
        <rect x="50" y="48" width="13" height="13" rx="3" transform="rotate(18 56 54)" fill="${highlight}" fill-opacity="0.55" stroke="${ink}" stroke-width="2"/>
        <circle cx="67" cy="28" r="10" fill="#fde047" stroke="${ink}" stroke-width="2.6"/>
        <path d="M 67 21 L 67 35 M 60 28 L 74 28" stroke="#ca8a04" stroke-width="1.5"/>
        <path d="M 35 38 L 37 78" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
      `;
    case 'flute':
      return `
        <path d="M 35 89 L 65 89 L 55 83 L 45 83 Z" fill="#fef08a" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="47" y="61" width="6" height="23" fill="#e2e8f0" stroke="${ink}" stroke-width="2.6"/>
        <path d="M 34 18 L 66 18 L 62 51 C 61 59 56 62 50 62 C 44 62 39 59 38 51 Z" fill="rgba(255,255,255,0.22)" stroke="${ink}" stroke-width="3.3" stroke-linejoin="round"/>
        <path d="M 36 31 C 44 28 56 34 64 31 L 61 51 C 60 57 55 60 50 60 C 45 60 40 57 39 51 Z" fill="url(#liqGrad)"/>
        <circle cx="46" cy="48" r="2" fill="#ffffff" opacity="0.85"/>
        <circle cx="53" cy="39" r="2.2" fill="#ffffff" opacity="0.9"/>
        <circle cx="49" cy="26" r="1.6" fill="#ffffff" opacity="0.85"/>
        <path d="M 40 24 L 42 52" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
      `;
    case 'hurricane':
      return `
        <path d="M 35 89 L 65 89 L 55 84 L 45 84 Z" fill="${secondary}" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/>
        <rect x="47" y="71" width="6" height="14" fill="#cbd5e1" stroke="${ink}" stroke-width="2.6"/>
        <path d="M 32 22 C 30 34 38 40 34 52 C 30 62 37 72 50 72 C 63 72 70 62 66 52 C 62 40 70 34 68 22 Z" fill="rgba(255,255,255,0.2)" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 34 34 C 42 30 58 38 66 34 C 63 42 68 48 64 56 C 61 65 56 69 50 69 C 44 69 39 65 36 56 C 32 48 37 42 34 34 Z" fill="url(#liqGrad)"/>
        <path d="M 55 34 L 73 14" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M 55 34 L 73 14" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3 3"/>
        <circle cx="32" cy="22" r="8" fill="#fb7185" stroke="${ink}" stroke-width="2.4"/>
      `;
    case 'bottle':
      return `
        <rect x="43" y="13" width="14" height="9" rx="2" fill="#a16207" stroke="${ink}" stroke-width="2.8"/>
        <path d="M 42 22 L 58 22 L 58 33 L 71 45 C 73 48 74 52 74 56 L 74 82 C 74 86 70 89 65 89 L 35 89 C 30 89 26 86 26 82 L 26 56 C 26 52 27 48 29 45 L 42 33 Z" fill="#1e293b" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 28 54 C 40 50 58 57 72 53 L 72 82 C 72 85 69 87 65 87 L 35 87 C 31 87 28 85 28 82 Z" fill="url(#liqGrad)"/>
        <rect x="33" y="59" width="34" height="19" rx="3" fill="#fef3c7" stroke="${ink}" stroke-width="2.4"/>
        <circle cx="50" cy="68.5" r="5.5" fill="${primary}" stroke="${ink}" stroke-width="1.8"/>
        <path d="M 33 48 L 33 56" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
      `;
    case 'tiki_skull':
      return `
        <path d="M 30 30 C 30 20 70 20 70 30 L 68 62 C 68 70 63 75 61 81 C 60 85 57 88 50 88 C 43 88 40 85 39 81 C 37 75 32 70 32 62 Z" fill="#44403c" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
        <ellipse cx="50" cy="29" rx="19" ry="5" fill="url(#liqGrad)" stroke="${ink}" stroke-width="2.6"/>
        <ellipse cx="41" cy="49" rx="5.5" ry="6.5" fill="${primary}" stroke="${ink}" stroke-width="2.2"/>
        <ellipse cx="59" cy="49" rx="5.5" ry="6.5" fill="${secondary}" stroke="${ink}" stroke-width="2.2"/>
        <path d="M 47 61 L 50 55 L 53 61 Z" fill="#1c1917"/>
        <path d="M 39 71 L 61 71 M 44 68 L 44 74 M 50 68 L 50 74 M 56 68 L 56 74" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M 55 28 L 72 13" stroke="${highlight}" stroke-width="3.6" stroke-linecap="round"/>
      `;
    case 'martini':
    default:
      return `
        <path d="M 55 36 L 76 14" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
        <path d="M 55 36 L 76 14" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="29" cy="28" r="9.5" fill="#facc15" stroke="${ink}" stroke-width="2.6"/>
        <path d="M 29 21 L 29 35 M 22 28 L 36 28" stroke="#a16207" stroke-width="1.4"/>
        <path d="M 34 88 L 66 88 L 54 83 L 46 83 Z" fill="#e2e8f0" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="47.5" y="56" width="5" height="28" fill="#cbd5e1" stroke="${ink}" stroke-width="2.8"/>
        <path d="M 20 26 L 80 26 L 52 57 L 48 57 Z" fill="rgba(255,255,255,0.22)" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M 26 32 C 40 28 60 36 74 32 L 51 56 L 49 56 Z" fill="url(#liqGrad)" stroke="${ink}" stroke-width="1.8"/>
        <ellipse cx="50" cy="26" rx="30" ry="4" fill="rgba(255,255,255,0.3)" stroke="${ink}" stroke-width="2.6"/>
        <path d="M 31 33 L 45 50" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
      `;
  }
}

export function renderCocktailSvgDataUrl(spec: ParsedCocktailSpriteSpec): string {
  const cacheKey = `${spec.vessel}:${spec.toType}:${spec.fromLabel}:${spec.rarity}:${spec.ingredientIds.join('__')}`;
  const cached = svgCache.get(cacheKey);
  if (cached) return cached;

  const targetPalette = ELEMENT_COLOR_PALETTE[spec.toType] || ELEMENT_COLOR_PALETTE.fire;
  const firstIng = spec.ingredientIds[0] ? INGREDIENT_ACCENT_COLORS[spec.ingredientIds[0]] : undefined;
  const secondIng = spec.ingredientIds[1] ? INGREDIENT_ACCENT_COLORS[spec.ingredientIds[1]] : undefined;
  const primary = targetPalette.main;
  const secondary = secondIng || firstIng || targetPalette.glow;
  const highlight = targetPalette.light;
  const ink = '#240F04';
  const seed = hashSeed(cacheKey);
  const auraOpacity = spec.rarity === 'UR' ? 0.58 : spec.rarity === 'SSR' ? 0.45 : spec.rarity === 'SR' ? 0.34 : 0.24;

  const spark1X = 16 + (seed % 14);
  const spark1Y = 18 + ((seed >> 4) % 24);
  const spark2X = 76 + ((seed >> 8) % 12);
  const spark2Y = 38 + ((seed >> 12) % 30);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="auraGrad" cx="50%" cy="54%" r="48%">
          <stop offset="0%" stop-color="${targetPalette.glow}" stop-opacity="${auraOpacity}"/>
          <stop offset="65%" stop-color="${secondary}" stop-opacity="${(auraOpacity * 0.45).toFixed(2)}"/>
          <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="liqGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${highlight}"/>
          <stop offset="52%" stop-color="${primary}"/>
          <stop offset="100%" stop-color="${secondary}"/>
        </linearGradient>
      </defs>
      <circle cx="50" cy="54" r="46" fill="url(#auraGrad)"/>
      ${renderVesselSvgPaths(spec.vessel, primary, secondary, highlight, ink)}
      <path d="M ${spark1X} ${spark1Y - 4} L ${spark1X + 1.5} ${spark1Y - 1.5} L ${spark1X + 4} ${spark1Y} L ${spark1X + 1.5} ${spark1Y + 1.5} L ${spark1X} ${spark1Y + 4} L ${spark1X - 1.5} ${spark1Y + 1.5} L ${spark1X - 4} ${spark1Y} L ${spark1X - 1.5} ${spark1Y - 1.5} Z" fill="${highlight}" stroke="${ink}" stroke-width="0.9"/>
      <circle cx="${spark2X}" cy="${spark2Y}" r="2.6" fill="${highlight}" stroke="${ink}" stroke-width="1"/>
      <circle cx="21" cy="72" r="2" fill="${primary}" stroke="${ink}" stroke-width="0.9"/>
    </svg>
  `.replace(/\s+/g, ' ').trim();

  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  svgCache.set(cacheKey, dataUrl);
  return dataUrl;
}

const REAL_DRINK_SPRITE_IDS = new Set<string>([
  'bar_ing_harina_trigo',
  'bar_ing_manzana_roja',
  'bar_ing_bayas_heladas',
  'bar_ing_arroz_grano',
  'bar_ing_patata_montana',
  'bar_ing_hierbas_bosque__ing_limon_dorado',
  'bar_ing_arroz_grano__ing_masa_madre',
  'bar_ing_harina_trigo__ing_patata_montana',
  'bar_ing_bayas_heladas__ing_limon_dorado',
  'bar_ing_azucar__ing_masa_madre',
  'bar_ing_hierbas_bosque__ing_sal_glacial',
  'bar_ing_canela__ing_especias_dragon__ing_harina_trigo',
  'bar_ing_bayas_heladas__ing_limon_dorado__ing_sal_glacial',
  'bar_ing_harina_trigo__ing_masa_madre__ing_pan_rustico',
  'bar_ing_hortalizas_huerto__ing_limon_dorado__ing_sal_glacial',
  'bar_ing_ajo_silvestre__ing_canela__ing_hierbas_bosque',
  'bar_ing_azucar__ing_huevos_corral__ing_leche_fresca',
  'bar_ing_bayas_heladas__ing_limon_dorado__ing_manzana_roja',
  'bar_ing_fresas_bosque__ing_huevos_corral__ing_limon_dorado',
  'bar_ing_carne_roja__ing_limon_dorado__ing_pimienta_negra',
  'bar_ing_carne_ahumada__ing_hortalizas_huerto__ing_pimienta_negra',
  'bar_ing_especias_dragon__ing_harina_trigo__ing_limon_dorado',
  'bar_ing_limon_dorado__ing_patata_montana__ing_sal_glacial',
  'bar_ing_especias_dragon__ing_limon_dorado__ing_patata_montana',
  'bar_ing_hierbas_bosque__ing_huevos_corral__ing_leche_fresca',
  'bar_ing_cangrejo_cueva__ing_hortalizas_huerto__ing_pimienta_negra',
  'bar_ing_azucar__ing_canela__ing_mantequilla_salada',
  'bar_ing_azucar__ing_fresas_bosque__ing_limon_dorado',
  'bar_ing_azucar__ing_limon_dorado__ing_patata_montana',
  'bar_ing_azucar__ing_masa_madre__ing_pan_rustico',
  'bar_ing_ajo_silvestre__ing_hortalizas_huerto__ing_pimienta_negra',
  'bar_ing_azucar__ing_canela__ing_hierbas_bosque',
  'bar_ing_azucar__ing_bayas_heladas__ing_canela',
  'bar_ing_azucar__ing_canela__ing_manzana_roja',
  'bar_ing_arroz_grano__ing_azucar__ing_masa_madre',
  'bar_ing_azucar__ing_bayas_heladas__ing_fresas_bosque',
  'bar_ing_carne_ahumada__ing_harina_trigo__ing_masa_madre',
  'bar_ing_hortalizas_huerto__ing_patata_montana__ing_sal_glacial',
  'bar_ing_azucar__ing_leche_fresca__ing_mantequilla_salada',
  'bar_ing_azucar__ing_huevos_corral__ing_limon_dorado',
  'bar_ing_azucar__ing_hierbas_bosque__ing_limon_dorado',
  'bar_ing_azucar__ing_leche_fresca__ing_patata_montana',
  'bar_ing_azucar__ing_especias_dragon__ing_hierbas_bosque',
  'bar_ing_hierbas_bosque__ing_hortalizas_huerto__ing_limon_dorado',
  'bar_ing_canela__ing_hierbas_bosque__ing_hortalizas_huerto',
  'bar_ing_canela__ing_hierbas_bosque__ing_limon_dorado',
  'bar_ing_azucar__ing_canela__ing_limon_dorado',
  'bar_ing_azucar__ing_limon_dorado__ing_sal_glacial',
]);

function resolveGeneratedDrinkSprite(spec: ParsedCocktailSpriteSpec): string | null {
  const spriteId = `bar_${[...spec.ingredientIds].sort().join('__')}`;
  return REAL_DRINK_SPRITE_IDS.has(spriteId) ? `/assets/drinks/${spriteId}.webp` : null;
}

export function useCocktailSpriteUrl(src: string | undefined): string {
  const safeSrc = src || '';
  const resolveUrl = (input: string) => {
    const spec = parseCocktailSpriteSrc(input);
    if (!spec) return input;
    return resolveGeneratedDrinkSprite(spec) || renderCocktailSvgDataUrl(spec);
  };

  const [resolved, setResolved] = useState<string>(() => resolveUrl(safeSrc));

  useEffect(() => {
    setResolved(resolveUrl(safeSrc));
  }, [safeSrc]);

  return resolved;
}
