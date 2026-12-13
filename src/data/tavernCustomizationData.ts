import { safeGetJSON, safeStorage } from '../utils/storage';

export type TavernCustomSlotId =
  | 'suelo'
  | 'paredes'
  | 'horno'
  | 'barra'
  | 'escalera'
  | 'mesas'
  | 'lamparas'
  | 'hojas';

export type TavernThemeId =
  | 'icespear'
  | 'castellana'
  | 'sushi'
  | 'navidad'
  | 'pub'
  | 'shisha';

export interface TavernCustomSlotMeta {
  id: TavernCustomSlotId;
  label: string;
  shortLabel: string;
  description: string;
}

export const TAVERN_CUSTOM_SLOTS: readonly TavernCustomSlotMeta[] = [
  {
    id: 'suelo',
    label: 'Suelo',
    shortLabel: 'Suelo',
    description: 'Pavimento principal de piedra, barro, madera o mosaico.',
  },
  {
    id: 'paredes',
    label: 'Paredes',
    shortLabel: 'Paredes',
    description: 'Muros, ventanales, vigas del techo y portón trasero.',
  },
  {
    id: 'horno',
    label: 'Horno',
    shortLabel: 'Horno',
    description: 'Fogón central de cocina, chimenea y campana.',
  },
  {
    id: 'barra',
    label: 'Barra',
    shortLabel: 'Barra',
    description: 'Mostrador de bebidas, estantería trasera y barriles.',
  },
  {
    id: 'escalera',
    label: 'Escalera y Plataforma',
    shortLabel: 'Escalera',
    description: 'Escalinata principal, barandillas y altillo elevado.',
  },
  {
    id: 'mesas',
    label: 'Mesas',
    shortLabel: 'Mesas',
    description: 'Mesas redondas, bancos y taburetes de los comensales.',
  },
  {
    id: 'lamparas',
    label: 'Lámparas',
    shortLabel: 'Lámparas',
    description: 'Faroles y candiles colgantes de las vigas del techo.',
  },
  {
    id: 'hojas',
    label: 'Hojas y Adornos',
    shortLabel: 'Hojas',
    description: 'Hojas tendidas, guirnaldas, hierbas secas y adornos colgantes.',
  },
];

export interface TavernThemeMeta {
  id: TavernThemeId;
  name: string;
  shortLabel: string;
  subtitle: string;
  badgeColorClass: string;
  accentGlowRgba: string;
}

export const TAVERN_THEMES: readonly TavernThemeMeta[] = [
  {
    id: 'icespear',
    name: 'Taberna de Icespear',
    shortLabel: 'Icespear',
    subtitle: 'Estilo clásico de gremio con piedra gris y roble',
    badgeColorClass: 'bg-[#78350F] text-[#FEF3C7] border-[#F59E0B]/70',
    accentGlowRgba: 'rgba(255, 176, 72, 0.52)',
  },
  {
    id: 'castellana',
    name: 'Taverna Castellana de Pueblo',
    shortLabel: 'Castellana',
    subtitle: 'Barro cocido, encalado cálido, horno de leña y tinajas',
    badgeColorClass: 'bg-[#9A3412] text-[#FFEDD5] border-[#FB923C]/80',
    accentGlowRgba: 'rgba(249, 115, 22, 0.56)',
  },
  {
    id: 'sushi',
    name: 'Bar de Sushi',
    shortLabel: 'Bar Sushi',
    subtitle: 'Pizarra y tatami, paneles shoji, robata y barra hinoki',
    badgeColorClass: 'bg-[#1E3A5F] text-[#E0F2FE] border-[#38BDF8]/75',
    accentGlowRgba: 'rgba(251, 191, 36, 0.44)',
  },
  {
    id: 'navidad',
    name: 'Taberna de Navidad',
    shortLabel: 'Navidad',
    subtitle: 'Guirnaldas de pino, alfombras rojas, calcetines y ponche',
    badgeColorClass: 'bg-[#991B1B] text-[#FEF2F2] border-[#F87171]/80',
    accentGlowRgba: 'rgba(248, 113, 113, 0.48)',
  },
  {
    id: 'pub',
    name: 'Pub Británico',
    shortLabel: 'Pub Brit.',
    subtitle: 'Caoba oscura, moqueta victoriana, ladrillo y tiradores',
    badgeColorClass: 'bg-[#14532D] text-[#ECFDF5] border-[#4ADE80]/75',
    accentGlowRgba: 'rgba(251, 146, 60, 0.50)',
  },
  {
    id: 'shisha',
    name: 'Bar de Sishas',
    shortLabel: 'Bar Sishas',
    subtitle: 'Celosías árabes, azulejo zellige, brasero y cachimbas',
    badgeColorClass: 'bg-[#581C87] text-[#F3E8FF] border-[#C084FC]/80',
    accentGlowRgba: 'rgba(45, 212, 191, 0.45)',
  },
];

export interface TavernPropPlacement {
  left: string;
  top: string;
  width: string;
}

export interface TavernTablePlacements {
  bgLeft: TavernPropPlacement;
  bgCenter: TavernPropPlacement;
  bgRight: TavernPropPlacement;
  fgLeft: TavernPropPlacement;
  fgCenter: TavernPropPlacement;
}

export interface TavernSeatOffset {
  dxPct: number;
  dyPct: number;
}

export interface TavernLampAssets {
  largeSrc: string;
  tallSrc: string;
  glowColor?: string;
}

export interface TavernHangingAssets {
  threeSrc: string;
  garlandSrc: string;
  skilletSrc: string;
}

export interface TavernCustomItem {
  id: string;
  slot: TavernCustomSlotId;
  theme: TavernThemeId;
  name: string;
  description: string;
  assetSrc: string;
  /** Si el asset necesita recortarse sobre fondo blanco en runtime */
  needsWhiteCutout?: boolean;
  /** Coordenadas porcentuales ajustadas al escenario cuando el recorte difiere del clásico */
  hearthPlacement?: TavernPropPlacement;
  barPlacement?: TavernPropPlacement;
  stairsPlacement?: TavernPropPlacement;
  /** Coordenadas alineadas al suelo para las 5 mesas del escenario */
  tablePlacements?: TavernTablePlacements;
  /** Desplazamiento fino por héroe (en % del escenario) para adaptar asientos a cada mesa */
  seatAdjustments?: Record<string, TavernSeatOffset>;
  /** Desplazamiento fino para el asiento genérico trasero de la mesa central (TAVERN_SEATS[0]) */
  centerBackSeatOffset?: TavernSeatOffset;
  /** Assets dedicados para las dos lámparas colgantes */
  lampAssets?: TavernLampAssets;
  /** Assets dedicados para los tres adornos / hojas tendidas colgantes */
  hangingAssets?: TavernHangingAssets;
  /** Clip-path para separar solo el mostrador frontal delante del tabernero */
  barFrontClipPath?: string;
  /** Ajuste suave de brillo/color sobre el corazón del fuego */
  hearthCoreGlow?: string;
  /** Posición de vista previa dentro de la tarjeta (para suelo/paredes) */
  previewObjectPosition?: 'top' | 'bottom' | 'center';
  isStarter?: boolean;
  priceGold: number;
  priceDiamonds: number;
}

export const DEFAULT_HEARTH_PLACEMENT: TavernPropPlacement = {
  left: '50.2%',
  top: '11.5%',
  width: '15.2%',
};

export const DEFAULT_BAR_PLACEMENT: TavernPropPlacement = {
  left: '58.8%',
  top: '21.5%',
  width: '42.2%',
};

export const DEFAULT_STAIRS_PLACEMENT: TavernPropPlacement = {
  left: '0%',
  top: '18.4%',
  width: '61.5%',
};

export const DEFAULT_TABLE_PLACEMENTS: TavernTablePlacements = {
  bgLeft: { left: '20.4%', top: '55.0%', width: '7.8%' },
  bgCenter: { left: '33.2%', top: '55.2%', width: '11.2%' },
  bgRight: { left: '42.2%', top: '53.2%', width: '8.4%' },
  fgLeft: { left: '0%', top: '65.0%', width: '24.8%' },
  fgCenter: { left: '26.0%', top: '62.0%', width: '25.4%' },
};

export const CLASSIC_BAR_FRONT_CLIP_PATH =
  'polygon(0% 53%, 34% 55%, 42% 57%, 46.5% 57%, 47.5% 54.5%, 53.5% 54.5%, 55% 58.5%, 56.5% 53.5%, 61.5% 53.5%, 62.5% 59%, 65% 58%, 74.5% 58%, 76% 54.5%, 81.5% 54.5%, 83% 62%, 92% 63.5%, 100% 64.5%, 100% 100%, 0% 100%)';

export const SUSHI_BAR_FRONT_CLIP_PATH =
  'polygon(0% 54%, 11% 54%, 13% 44%, 56% 48%, 62% 56%, 64% 52%, 82% 53%, 84% 61%, 100% 64%, 100% 100%, 0% 100%)';

export const PUB_BAR_FRONT_CLIP_PATH =
  'polygon(0% 52%, 33% 55%, 35% 42%, 55% 42%, 57% 57%, 75% 58%, 77% 52%, 88% 52%, 90% 62%, 100% 63%, 100% 100%, 0% 100%)';

export const SHISHA_BAR_FRONT_CLIP_PATH =
  'polygon(0% 42%, 34% 48%, 38% 58%, 62% 58%, 68% 49%, 100% 52%, 100% 100%, 0% 100%)';

export const TAVERN_FLOOR_MASK_CLIP_PATH =
  'polygon(0% 74%, 5.2% 76.5%, 10.8% 62.7%, 17.7% 62.7%, 17.7% 67.5%, 20.5% 67.5%, 20.5% 62.7%, 37.6% 62.7%, 37.6% 65.9%, 40.3% 65.9%, 40.3% 62.7%, 53.5% 62.7%, 78.8% 76.5%, 100% 90.5%, 100% 100%, 0% 100%)';

export const TAVERN_CUSTOM_ITEMS: readonly TavernCustomItem[] = [
  // =========================================================================
  // SUELO
  // =========================================================================
  {
    id: 'suelo_icespear',
    slot: 'suelo',
    theme: 'icespear',
    name: 'Losas de Icespear',
    description: 'Suelo clásico de lajas de piedra tallada del gremio.',
    assetSrc: '/assets/aistudio/image_df91c4de.png',
    previewObjectPosition: 'bottom',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'suelo_castellana',
    slot: 'suelo',
    theme: 'castellana',
    name: 'Barro Cocido Castellano',
    description: 'Baldosas cálidas de terracota artesanal de mesón de pueblo.',
    assetSrc: '/assets/tavern/shell_castellana.webp',
    previewObjectPosition: 'bottom',
    priceGold: 3500,
    priceDiamonds: 25,
  },
  {
    id: 'suelo_sushi',
    slot: 'suelo',
    theme: 'sushi',
    name: 'Pizarra y Tatami',
    description: 'Lajas pulidas de pizarra oscura enmarcadas con esteras tatami.',
    assetSrc: '/assets/tavern/shell_sushi.webp',
    previewObjectPosition: 'bottom',
    priceGold: 5000,
    priceDiamonds: 35,
  },
  {
    id: 'suelo_navidad',
    slot: 'suelo',
    theme: 'navidad',
    name: 'Roble Miel y Alfombra Festiva',
    description: 'Tarima cálida navideña recorrida por pasillos tejidos en carmesí y oro.',
    assetSrc: '/assets/tavern/shell_navidad.webp',
    previewObjectPosition: 'bottom',
    priceGold: 4200,
    priceDiamonds: 30,
  },
  {
    id: 'suelo_pub',
    slot: 'suelo',
    theme: 'pub',
    name: 'Tarima Oscura y Moqueta Inglesa',
    description: 'Tablones de roble envejecido con alfombra clásica de pub británico.',
    assetSrc: '/assets/tavern/shell_pub.webp',
    previewObjectPosition: 'bottom',
    priceGold: 4800,
    priceDiamonds: 34,
  },
  {
    id: 'suelo_shisha',
    slot: 'suelo',
    theme: 'shisha',
    name: 'Mosaico Zellige y Alfombras Persas',
    description: 'Teselas geométricas esmaltadas rodeadas de tapices orientales.',
    assetSrc: '/assets/tavern/shell_shisha.webp',
    previewObjectPosition: 'bottom',
    priceGold: 5500,
    priceDiamonds: 38,
  },

  // =========================================================================
  // PAREDES
  // =========================================================================
  {
    id: 'paredes_icespear',
    slot: 'paredes',
    theme: 'icespear',
    name: 'Muros del Gremio',
    description: 'Entramado tradicional de estuco claro y vigas de roble.',
    assetSrc: '/assets/aistudio/image_df91c4de.png',
    previewObjectPosition: 'top',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'paredes_castellana',
    slot: 'paredes',
    theme: 'castellana',
    name: 'Encalado y Contraventanas',
    description: 'Paredes de adobe encalado con mampostería vista y nogal antiguo.',
    assetSrc: '/assets/tavern/shell_castellana.webp',
    previewObjectPosition: 'top',
    priceGold: 4500,
    priceDiamonds: 32,
  },
  {
    id: 'paredes_sushi',
    slot: 'paredes',
    theme: 'sushi',
    name: 'Cedro Hinoki y Shoji',
    description: 'Paneles correderos de papel washi iluminados, noren y farolillos.',
    assetSrc: '/assets/tavern/shell_sushi.webp',
    previewObjectPosition: 'top',
    priceGold: 6200,
    priceDiamonds: 45,
  },
  {
    id: 'paredes_navidad',
    slot: 'paredes',
    theme: 'navidad',
    name: 'Guirnaldas y Ventanas Nevadas',
    description: 'Vigas vestidas con pino, lazos rojos, luces cálidas y corona de acebo.',
    assetSrc: '/assets/tavern/shell_navidad.webp',
    previewObjectPosition: 'top',
    priceGold: 5400,
    priceDiamonds: 38,
  },
  {
    id: 'paredes_pub',
    slot: 'paredes',
    theme: 'pub',
    name: 'Friso de Caoba y Papel Victoriano',
    description: 'Arrimadero inglés de madera noble, apliques de latón y vidrieras.',
    assetSrc: '/assets/tavern/shell_pub.webp',
    previewObjectPosition: 'top',
    priceGold: 5800,
    priceDiamonds: 40,
  },
  {
    id: 'paredes_shisha',
    slot: 'paredes',
    theme: 'shisha',
    name: 'Celosías Mashrabiya y Cortinajes',
    description: 'Arcos de cedro tallado, lámparas caladas de latón y terciopelo púrpura.',
    assetSrc: '/assets/tavern/shell_shisha.webp',
    previewObjectPosition: 'top',
    priceGold: 6800,
    priceDiamonds: 48,
  },

  // =========================================================================
  // HORNO
  // =========================================================================
  {
    id: 'horno_icespear',
    slot: 'horno',
    theme: 'icespear',
    name: 'Chimenea de Granito',
    description: 'Hogar robusto de piedra gris con repisa de madera y brasas.',
    assetSrc: '/assets/aistudio/image_9dd0cd5e.png',
    needsWhiteCutout: true,
    hearthCoreGlow: 'radial-gradient(circle, rgba(255,214,102,0.85) 0%, rgba(249,115,22,0.48) 52%, transparent 78%)',
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'horno_castellana',
    slot: 'horno',
    theme: 'castellana',
    name: 'Horno de Leña Castellano',
    description: 'Arco de ladrillo rojo y tiro de adobe blanco con cántaros de barro.',
    assetSrc: '/assets/tavern/horno_castellana.webp',
    needsWhiteCutout: false,
    hearthCoreGlow: 'radial-gradient(circle, rgba(255,205,94,0.88) 0%, rgba(234,88,12,0.52) 55%, transparent 78%)',
    previewObjectPosition: 'center',
    priceGold: 5200,
    priceDiamonds: 38,
  },
  {
    id: 'horno_sushi',
    slot: 'horno',
    theme: 'sushi',
    name: 'Kamado y Parrilla Robata',
    description: 'Basalto volcánico con campana de cobre batido y carbón binchotan.',
    assetSrc: '/assets/tavern/horno_sushi.webp',
    needsWhiteCutout: false,
    hearthCoreGlow: 'radial-gradient(circle, rgba(255,190,82,0.86) 0%, rgba(220,38,38,0.45) 54%, transparent 78%)',
    previewObjectPosition: 'center',
    priceGold: 7200,
    priceDiamonds: 50,
  },
  {
    id: 'horno_navidad',
    slot: 'horno',
    theme: 'navidad',
    name: 'Chimenea de Navidad',
    description: 'Piedra cálida con calcetines rojos, velas encendidas, pino y regalos.',
    assetSrc: '/assets/tavern/horno_navidad.webp',
    needsWhiteCutout: false,
    hearthPlacement: { left: '50.0%', top: '14.0%', width: '15.4%' },
    hearthCoreGlow: 'radial-gradient(circle, rgba(255,220,115,0.9) 0%, rgba(239,68,68,0.45) 54%, transparent 78%)',
    previewObjectPosition: 'center',
    priceGold: 6200,
    priceDiamonds: 44,
  },
  {
    id: 'horno_pub',
    slot: 'horno',
    theme: 'pub',
    name: 'Hogar de Ladrillo y Latón',
    description: 'Chimenea inglesa con barandilla dorada, caoba y jarras de peltre.',
    assetSrc: '/assets/tavern/horno_pub.webp',
    needsWhiteCutout: false,
    hearthPlacement: { left: '48.8%', top: '16.5%', width: '17.6%' },
    hearthCoreGlow: 'radial-gradient(circle, rgba(255,196,90,0.88) 0%, rgba(234,88,12,0.5) 54%, transparent 78%)',
    previewObjectPosition: 'center',
    priceGold: 6600,
    priceDiamonds: 46,
  },
  {
    id: 'horno_shisha',
    slot: 'horno',
    theme: 'shisha',
    name: 'Brasero Nazarí Turquesa',
    description: 'Chimenea recubierta de azulejo turquesa, campana de cobre y teteras.',
    assetSrc: '/assets/tavern/horno_shisha.webp',
    needsWhiteCutout: false,
    hearthPlacement: { left: '49.0%', top: '15.8%', width: '17.4%' },
    hearthCoreGlow: 'radial-gradient(circle, rgba(253,186,116,0.9) 0%, rgba(249,115,22,0.5) 54%, transparent 78%)',
    previewObjectPosition: 'center',
    priceGold: 7500,
    priceDiamonds: 52,
  },

  // =========================================================================
  // BARRA
  // =========================================================================
  {
    id: 'barra_icespear',
    slot: 'barra',
    theme: 'icespear',
    name: 'Barra de Roble y Toneles',
    description: 'Mostrador clásico con jarras espumosas y grandes barriles detrás.',
    assetSrc: '/assets/aistudio/image_2fe516bf.png',
    needsWhiteCutout: true,
    barFrontClipPath: CLASSIC_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'barra_castellana',
    slot: 'barra',
    theme: 'castellana',
    name: 'Barra de Mesón Castellano',
    description: 'Nogal tallado, zócalo de piedra, tinaja de barro, embutidos y vino.',
    assetSrc: '/assets/tavern/barra_castellana.webp',
    needsWhiteCutout: false,
    barFrontClipPath: CLASSIC_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    priceGold: 6000,
    priceDiamonds: 42,
  },
  {
    id: 'barra_sushi',
    slot: 'barra',
    theme: 'sushi',
    name: 'Barra de Sushi Hinoki',
    description: 'Ciprés claro con vitrina de nigiris y salmón, sake y farolillos chōchin.',
    assetSrc: '/assets/tavern/barra_sushi.webp',
    needsWhiteCutout: false,
    barFrontClipPath: SUSHI_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    priceGold: 8500,
    priceDiamonds: 58,
  },
  {
    id: 'barra_navidad',
    slot: 'barra',
    theme: 'navidad',
    name: 'Barra Navideña de Ponche',
    description: 'Mostrador con guirnalda, lazos, ponchera de canela, galletas y barriles.',
    assetSrc: '/assets/tavern/barra_navidad.webp',
    needsWhiteCutout: false,
    barPlacement: { left: '58.8%', top: '21.5%', width: '41.1%' },
    barFrontClipPath: CLASSIC_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    priceGold: 7200,
    priceDiamonds: 50,
  },
  {
    id: 'barra_pub',
    slot: 'barra',
    theme: 'pub',
    name: 'Barra de Caoba con Tiradores',
    description: 'Mostrador victoriano con grifos dorados de pinta y toneles de stout.',
    assetSrc: '/assets/tavern/barra_pub.webp',
    needsWhiteCutout: false,
    barPlacement: { left: '58.8%', top: '21.5%', width: '41.1%' },
    barFrontClipPath: PUB_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    priceGold: 7800,
    priceDiamonds: 54,
  },
  {
    id: 'barra_shisha',
    slot: 'barra',
    theme: 'shisha',
    name: 'Barra Lounge de Sishas',
    description: 'Mostrador tallado con cachimbas artesanales, faroles, té de menta y esencias.',
    assetSrc: '/assets/tavern/barra_shisha.webp',
    needsWhiteCutout: false,
    barPlacement: { left: '58.8%', top: '21.5%', width: '41.1%' },
    barFrontClipPath: SHISHA_BAR_FRONT_CLIP_PATH,
    previewObjectPosition: 'center',
    priceGold: 9000,
    priceDiamonds: 62,
  },

  // =========================================================================
  // ESCALERA Y PLATAFORMA (ALTILLO)
  // =========================================================================
  {
    id: 'escalera_icespear',
    slot: 'escalera',
    theme: 'icespear',
    name: 'Escalera y Altillo del Gremio',
    description: 'Estructura clásica de roble robusto con balaustrada tradicional.',
    assetSrc: '/src/assets/images/tavern_loft_elevated_1796335987241.jpg',
    needsWhiteCutout: true,
    stairsPlacement: DEFAULT_STAIRS_PLACEMENT,
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'escalera_castellana',
    slot: 'escalera',
    theme: 'castellana',
    name: 'Escalera Castellana de Forja',
    description: 'Nogal envejecido, herrajes negros, balaustres torneados y zócalo de piedra.',
    assetSrc: '/assets/tavern/escalera_castellana.webp',
    needsWhiteCutout: false,
    stairsPlacement: { left: '-0.59%', top: '18.30%', width: '62.20%' },
    previewObjectPosition: 'center',
    priceGold: 5600,
    priceDiamonds: 40,
  },
  {
    id: 'escalera_sushi',
    slot: 'escalera',
    theme: 'sushi',
    name: 'Altillo Hinoki y Celosía Kumiko',
    description: 'Ciprés japonés claro con celosía geométrica, remates bermellón y pizarra.',
    assetSrc: '/assets/tavern/escalera_sushi.webp',
    needsWhiteCutout: false,
    stairsPlacement: { left: '-0.27%', top: '18.78%', width: '61.77%' },
    previewObjectPosition: 'center',
    priceGold: 7600,
    priceDiamonds: 52,
  },
  {
    id: 'escalera_navidad',
    slot: 'escalera',
    theme: 'navidad',
    name: 'Escalera Festiva de Navidad',
    description: 'Roble cálido vestido con guirnaldas de pino, lazos rojos y velas encendidas.',
    assetSrc: '/assets/tavern/escalera_navidad.webp',
    needsWhiteCutout: false,
    stairsPlacement: { left: '-0.86%', top: '14.28%', width: '62.68%' },
    previewObjectPosition: 'center',
    priceGold: 6600,
    priceDiamonds: 46,
  },
  {
    id: 'escalera_pub',
    slot: 'escalera',
    theme: 'pub',
    name: 'Escalera de Caoba y Latón',
    description: 'Pasamanos de latón brillante, balaustres ingleses y alfombra burdeos.',
    assetSrc: '/assets/tavern/escalera_pub.webp',
    needsWhiteCutout: false,
    stairsPlacement: { left: '-0.16%', top: '16.39%', width: '61.66%' },
    previewObjectPosition: 'center',
    priceGold: 7000,
    priceDiamonds: 48,
  },
  {
    id: 'escalera_shisha',
    slot: 'escalera',
    theme: 'shisha',
    name: 'Altillo Árabe Mashrabiya',
    description: 'Cedro tallado con arcos calados, faroles dorados, tapiz persa y cojines.',
    assetSrc: '/assets/tavern/escalera_shisha.webp',
    needsWhiteCutout: false,
    stairsPlacement: { left: '-0.11%', top: '15.53%', width: '61.61%' },
    previewObjectPosition: 'center',
    priceGold: 8200,
    priceDiamonds: 56,
  },

  // =========================================================================
  // MESAS Y ASIENTOS
  // =========================================================================
  {
    id: 'mesas_icespear',
    slot: 'mesas',
    theme: 'icespear',
    name: 'Mesas Clásicas de Roble',
    description: 'Mesas redondas del gremio con banco corrido, taburetes y velas.',
    assetSrc: '/assets/aistudio/image_bbdf2f1c.png',
    needsWhiteCutout: true,
    tablePlacements: DEFAULT_TABLE_PLACEMENTS,
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'mesas_castellana',
    slot: 'mesas',
    theme: 'castellana',
    name: 'Mesas de Nogal y Barro',
    description: 'Nogal oscuro con cántaros de terracota, cuenco y queso curado.',
    assetSrc: '/assets/tavern/decor/mesas_castellana.webp',
    needsWhiteCutout: false,
    tablePlacements: {
      bgLeft: { left: '20.4%', top: '54.16%', width: '7.8%' },
      bgCenter: { left: '33.2%', top: '53.99%', width: '11.2%' },
      bgRight: { left: '42.2%', top: '52.28%', width: '8.4%' },
      fgLeft: { left: '0%', top: '62.30%', width: '24.8%' },
      fgCenter: { left: '26.0%', top: '59.24%', width: '25.4%' },
    },
    seatAdjustments: {
      chispo_deez: { dxPct: 0.0, dyPct: -0.3 },
      raxxar: { dxPct: 0.0, dyPct: 0.0 },
      perseo: { dxPct: 0.0, dyPct: -0.2 },
      magordito: { dxPct: 0.0, dyPct: 0.0 },
      edacorn: { dxPct: 0.0, dyPct: -0.5 },
      lymeir: { dxPct: 0.0, dyPct: -0.2 },
      wrathion: { dxPct: 0.0, dyPct: -0.3 },
      giovani: { dxPct: 0.0, dyPct: -0.2 },
    },
    centerBackSeatOffset: { dxPct: 0.0, dyPct: -0.5 },
    previewObjectPosition: 'center',
    priceGold: 3200,
    priceDiamonds: 22,
  },
  {
    id: 'mesas_sushi',
    slot: 'mesas',
    theme: 'sushi',
    name: 'Mesas Hinoki de Sushi',
    description: 'Madera clara con tablas geta de nigiris, té verde y cojines índigo.',
    assetSrc: '/assets/tavern/decor/mesas_sushi.webp',
    needsWhiteCutout: false,
    tablePlacements: {
      bgLeft: { left: '20.4%', top: '53.68%', width: '7.8%' },
      bgCenter: { left: '33.2%', top: '53.31%', width: '11.2%' },
      bgRight: { left: '42.2%', top: '51.77%', width: '8.4%' },
      fgLeft: { left: '0%', top: '60.80%', width: '24.8%' },
      fgCenter: { left: '26.0%', top: '57.70%', width: '25.4%' },
    },
    seatAdjustments: {
      chispo_deez: { dxPct: 0.2, dyPct: -0.4 },
      raxxar: { dxPct: 1.6, dyPct: -2.1 },
      perseo: { dxPct: 0.2, dyPct: -0.3 },
      magordito: { dxPct: 1.5, dyPct: -2.3 },
      edacorn: { dxPct: -0.5, dyPct: -2.0 },
      lymeir: { dxPct: 0.0, dyPct: -0.8 },
      wrathion: { dxPct: 0.0, dyPct: -0.9 },
      giovani: { dxPct: 0.0, dyPct: -0.8 },
    },
    centerBackSeatOffset: { dxPct: -0.5, dyPct: -2.0 },
    previewObjectPosition: 'center',
    priceGold: 4200,
    priceDiamonds: 30,
  },
  {
    id: 'mesas_navidad',
    slot: 'mesas',
    theme: 'navidad',
    name: 'Mesas Navideñas de Festín',
    description: 'Mesas iluminadas con velas rojas, sidra caliente y galletas de jengibre.',
    assetSrc: '/assets/tavern/decor/mesas_navidad.webp',
    needsWhiteCutout: false,
    tablePlacements: {
      bgLeft: { left: '20.4%', top: '53.37%', width: '7.8%' },
      bgCenter: { left: '33.2%', top: '52.86%', width: '11.2%' },
      bgRight: { left: '42.2%', top: '51.44%', width: '8.4%' },
      fgLeft: { left: '0%', top: '59.80%', width: '24.8%' },
      fgCenter: { left: '26.0%', top: '56.68%', width: '25.4%' },
    },
    seatAdjustments: {
      chispo_deez: { dxPct: 0.0, dyPct: -0.5 },
      raxxar: { dxPct: 0.0, dyPct: -0.4 },
      perseo: { dxPct: 0.0, dyPct: -0.5 },
      magordito: { dxPct: 0.0, dyPct: -0.4 },
      edacorn: { dxPct: 0.0, dyPct: -0.4 },
      lymeir: { dxPct: 0.0, dyPct: -0.2 },
      wrathion: { dxPct: 0.0, dyPct: -0.2 },
      giovani: { dxPct: 0.0, dyPct: -0.2 },
    },
    centerBackSeatOffset: { dxPct: 0.0, dyPct: -0.4 },
    previewObjectPosition: 'center',
    priceGold: 3800,
    priceDiamonds: 27,
  },
  {
    id: 'mesas_pub',
    slot: 'mesas',
    theme: 'pub',
    name: 'Mesas de Caoba Inglesa',
    description: 'Tapizado verde botella, candelabro dorado, pintas y jarras de peltre.',
    assetSrc: '/assets/tavern/decor/mesas_pub.webp',
    needsWhiteCutout: false,
    tablePlacements: {
      bgLeft: { left: '20.4%', top: '51.84%', width: '7.8%' },
      bgCenter: { left: '33.2%', top: '50.66%', width: '11.2%' },
      bgRight: { left: '42.2%', top: '49.79%', width: '8.4%' },
      fgLeft: { left: '0%', top: '54.94%', width: '24.8%' },
      fgCenter: { left: '26.0%', top: '51.70%', width: '25.4%' },
    },
    seatAdjustments: {
      chispo_deez: { dxPct: 0.0, dyPct: -0.9 },
      raxxar: { dxPct: 0.2, dyPct: -0.5 },
      perseo: { dxPct: 0.0, dyPct: -0.8 },
      magordito: { dxPct: 0.2, dyPct: -0.5 },
      edacorn: { dxPct: 0.0, dyPct: -0.4 },
      lymeir: { dxPct: 0.0, dyPct: 0.0 },
      wrathion: { dxPct: 0.0, dyPct: 0.0 },
      giovani: { dxPct: 0.0, dyPct: 0.0 },
    },
    centerBackSeatOffset: { dxPct: 0.0, dyPct: -0.4 },
    previewObjectPosition: 'center',
    priceGold: 4000,
    priceDiamonds: 28,
  },
  {
    id: 'mesas_shisha',
    slot: 'mesas',
    theme: 'shisha',
    name: 'Mesas Lounge con Cachimba',
    description: 'Mesa baja de taracea árabe, pufs turquesa-carmesí, cachimba y té.',
    assetSrc: '/assets/tavern/decor/mesas_shisha.webp',
    needsWhiteCutout: false,
    tablePlacements: {
      bgLeft: { left: '20.4%', top: '51.89%', width: '7.8%' },
      bgCenter: { left: '33.2%', top: '50.74%', width: '11.2%' },
      bgRight: { left: '42.2%', top: '49.85%', width: '8.4%' },
      fgLeft: { left: '0%', top: '55.11%', width: '24.8%' },
      fgCenter: { left: '26.0%', top: '51.87%', width: '25.4%' },
    },
    seatAdjustments: {
      chispo_deez: { dxPct: 0.2, dyPct: 1.8 },
      raxxar: { dxPct: 0.4, dyPct: 3.5 },
      perseo: { dxPct: 0.2, dyPct: 1.7 },
      magordito: { dxPct: 0.2, dyPct: 3.6 },
      edacorn: { dxPct: -1.0, dyPct: 1.7 },
      lymeir: { dxPct: -0.3, dyPct: 0.8 },
      wrathion: { dxPct: -0.7, dyPct: 1.0 },
      giovani: { dxPct: -0.2, dyPct: 0.8 },
    },
    centerBackSeatOffset: { dxPct: -1.1, dyPct: 1.7 },
    previewObjectPosition: 'center',
    priceGold: 4800,
    priceDiamonds: 34,
  },

  // =========================================================================
  // LÁMPARAS COLGANTES
  // =========================================================================
  {
    id: 'lamparas_icespear',
    slot: 'lamparas',
    theme: 'icespear',
    name: 'Faroles de Hierro y Vela',
    description: 'Faroles rústicos colgantes con cadena de forja y velas de cera.',
    assetSrc: '/assets/aistudio/image_adad9f05.png',
    needsWhiteCutout: true,
    lampAssets: {
      largeSrc: '/assets/aistudio/image_adad9f05.png',
      tallSrc: '/assets/aistudio/image_adad9f05.png',
      glowColor: 'rgba(253,224,71,0.55)',
    },
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'lamparas_castellana',
    slot: 'lamparas',
    theme: 'castellana',
    name: 'Faroles Castellanos de Forja',
    description: 'Armazón de madera y hierro forjado con cálida luz de cirio.',
    assetSrc: '/assets/tavern/decor/lampara_a_castellana.webp',
    needsWhiteCutout: false,
    lampAssets: {
      largeSrc: '/assets/tavern/decor/lampara_a_castellana.webp',
      tallSrc: '/assets/tavern/decor/lampara_b_castellana.webp',
      glowColor: 'rgba(251,191,36,0.56)',
    },
    previewObjectPosition: 'center',
    priceGold: 2400,
    priceDiamonds: 18,
  },
  {
    id: 'lamparas_sushi',
    slot: 'lamparas',
    theme: 'sushi',
    name: 'Farolillos Chōchin de Papel',
    description: 'Lámparas cilíndricas japonesas en papel crema y bermellón.',
    assetSrc: '/assets/tavern/decor/lampara_a_sushi.webp',
    needsWhiteCutout: false,
    lampAssets: {
      largeSrc: '/assets/tavern/decor/lampara_a_sushi.webp',
      tallSrc: '/assets/tavern/decor/lampara_b_sushi.webp',
      glowColor: 'rgba(253,186,116,0.58)',
    },
    previewObjectPosition: 'center',
    priceGold: 3000,
    priceDiamonds: 22,
  },
  {
    id: 'lamparas_navidad',
    slot: 'lamparas',
    theme: 'navidad',
    name: 'Faroles Navideños de Acebo',
    description: 'Candiles carmesí y latón decorados con ramilletes de acebo.',
    assetSrc: '/assets/tavern/decor/lampara_a_navidad.webp',
    needsWhiteCutout: false,
    lampAssets: {
      largeSrc: '/assets/tavern/decor/lampara_a_navidad.webp',
      tallSrc: '/assets/tavern/decor/lampara_b_navidad.webp',
      glowColor: 'rgba(254,240,138,0.62)',
    },
    previewObjectPosition: 'center',
    priceGold: 2800,
    priceDiamonds: 20,
  },
  {
    id: 'lamparas_pub',
    slot: 'lamparas',
    theme: 'pub',
    name: 'Faroles Ingleses de Vidriera',
    description: 'Lámparas victorianas de latón con rombos de cristal verde bosque.',
    assetSrc: '/assets/tavern/decor/lampara_a_pub.webp',
    needsWhiteCutout: false,
    lampAssets: {
      largeSrc: '/assets/tavern/decor/lampara_a_pub.webp',
      tallSrc: '/assets/tavern/decor/lampara_b_pub.webp',
      glowColor: 'rgba(253,224,71,0.52)',
    },
    previewObjectPosition: 'center',
    priceGold: 2900,
    priceDiamonds: 21,
  },
  {
    id: 'lamparas_shisha',
    slot: 'lamparas',
    theme: 'shisha',
    name: 'Lámparas Árabes Estrella',
    description: 'Estrellas de latón calado con vitrales turquesa y ámbar.',
    assetSrc: '/assets/tavern/decor/lampara_a_shisha.webp',
    needsWhiteCutout: false,
    lampAssets: {
      largeSrc: '/assets/tavern/decor/lampara_a_shisha.webp',
      tallSrc: '/assets/tavern/decor/lampara_b_shisha.webp',
      glowColor: 'rgba(94,234,212,0.48)',
    },
    previewObjectPosition: 'center',
    priceGold: 3400,
    priceDiamonds: 24,
  },

  // =========================================================================
  // HOJAS TENDIDAS, GUIRNALDAS Y ADORNOS COLGANTES
  // =========================================================================
  {
    id: 'hojas_icespear',
    slot: 'hojas',
    theme: 'icespear',
    name: 'Hierbas Secas y Sartén',
    description: 'Manojos de hierbas aromáticas colgados de las vigas y sartén de hierro.',
    assetSrc: '/assets/aistudio/image_adad9f05.png',
    needsWhiteCutout: true,
    hangingAssets: {
      threeSrc: '/assets/aistudio/image_adad9f05.png',
      garlandSrc: '/assets/aistudio/image_adad9f05.png',
      skilletSrc: '/assets/aistudio/image_adad9f05.png',
    },
    previewObjectPosition: 'center',
    isStarter: true,
    priceGold: 0,
    priceDiamonds: 0,
  },
  {
    id: 'hojas_castellana',
    slot: 'hojas',
    theme: 'castellana',
    name: 'Ristras de Ajos, Pimientos y Romero',
    description: 'Hojas tendidas de romero, ristra roja de pimientos y sartén de cobre.',
    assetSrc: '/assets/tavern/decor/hoja_b_castellana.webp',
    needsWhiteCutout: false,
    hangingAssets: {
      threeSrc: '/assets/tavern/decor/hoja_a_castellana.webp',
      garlandSrc: '/assets/tavern/decor/hoja_b_castellana.webp',
      skilletSrc: '/assets/tavern/decor/hoja_c_castellana.webp',
    },
    previewObjectPosition: 'center',
    priceGold: 2200,
    priceDiamonds: 16,
  },
  {
    id: 'hojas_sushi',
    slot: 'hojas',
    theme: 'sushi',
    name: 'Bambú, Shimenawa y Algas',
    description: 'Hojas de bambú colgadas, cuerda shimenawa con shide y chasen.',
    assetSrc: '/assets/tavern/decor/hoja_b_sushi.webp',
    needsWhiteCutout: false,
    hangingAssets: {
      threeSrc: '/assets/tavern/decor/hoja_a_sushi.webp',
      garlandSrc: '/assets/tavern/decor/hoja_b_sushi.webp',
      skilletSrc: '/assets/tavern/decor/hoja_c_sushi.webp',
    },
    previewObjectPosition: 'center',
    priceGold: 2800,
    priceDiamonds: 20,
  },
  {
    id: 'hojas_navidad',
    slot: 'hojas',
    theme: 'navidad',
    name: 'Muérdago, Pino y Cascabeles',
    description: 'Ramos de pino con campanas doradas, gran lazo rojo y muérdago nevado.',
    assetSrc: '/assets/tavern/decor/hoja_b_navidad.webp',
    needsWhiteCutout: false,
    hangingAssets: {
      threeSrc: '/assets/tavern/decor/hoja_a_navidad.webp',
      garlandSrc: '/assets/tavern/decor/hoja_b_navidad.webp',
      skilletSrc: '/assets/tavern/decor/hoja_c_navidad.webp',
    },
    previewObjectPosition: 'center',
    priceGold: 2600,
    priceDiamonds: 19,
  },
  {
    id: 'hojas_pub',
    slot: 'hojas',
    theme: 'pub',
    name: 'Lúpulo Seco, Hiedra y Herradura',
    description: 'Guirnaldas de lúpulo cervecero, espigas doradas y herradura de la suerte.',
    assetSrc: '/assets/tavern/decor/hoja_b_pub.webp',
    needsWhiteCutout: false,
    hangingAssets: {
      threeSrc: '/assets/tavern/decor/hoja_a_pub.webp',
      garlandSrc: '/assets/tavern/decor/hoja_b_pub.webp',
      skilletSrc: '/assets/tavern/decor/hoja_c_pub.webp',
    },
    previewObjectPosition: 'center',
    priceGold: 2700,
    priceDiamonds: 19,
  },
  {
    id: 'hojas_shisha',
    slot: 'hojas',
    theme: 'shisha',
    name: 'Menta, Rosas y Borlas de Jazmín',
    description: 'Manojos de menta y rosas secas, guirnalda de borlas doradas y cazo.',
    assetSrc: '/assets/tavern/decor/hoja_b_shisha.webp',
    needsWhiteCutout: false,
    hangingAssets: {
      threeSrc: '/assets/tavern/decor/hoja_a_shisha.webp',
      garlandSrc: '/assets/tavern/decor/hoja_b_shisha.webp',
      skilletSrc: '/assets/tavern/decor/hoja_c_shisha.webp',
    },
    previewObjectPosition: 'center',
    priceGold: 3200,
    priceDiamonds: 23,
  },
];

export const TAVERN_CUSTOM_ITEMS_BY_ID: Record<string, TavernCustomItem> = Object.fromEntries(
  TAVERN_CUSTOM_ITEMS.map((item) => [item.id, item])
);

export const DEFAULT_TAVERN_EQUIPPED: Record<TavernCustomSlotId, string> = {
  suelo: 'suelo_icespear',
  paredes: 'paredes_icespear',
  horno: 'horno_icespear',
  barra: 'barra_icespear',
  escalera: 'escalera_icespear',
  mesas: 'mesas_icespear',
  lamparas: 'lamparas_icespear',
  hojas: 'hojas_icespear',
};

export interface TavernCustomizationState {
  ownedIds: string[];
  equipped: Record<TavernCustomSlotId, string>;
}

const STARTER_OWNED_IDS = TAVERN_CUSTOM_ITEMS.filter((i) => i.isStarter).map((i) => i.id);

export const TAVERN_CUSTOMIZATION_STORAGE_KEY = 'cdd_tavern_customization_v1';

const subscribers = new Set<(state: TavernCustomizationState) => void>();

export const loadTavernCustomization = (): TavernCustomizationState => {
  const saved = safeGetJSON<Partial<TavernCustomizationState> | null>(
    TAVERN_CUSTOMIZATION_STORAGE_KEY,
    null
  );
  const ownedSet = new Set<string>(STARTER_OWNED_IDS);
  if (Array.isArray(saved?.ownedIds)) {
    for (const id of saved.ownedIds) {
      if (typeof id === 'string' && TAVERN_CUSTOM_ITEMS_BY_ID[id]) {
        ownedSet.add(id);
      }
    }
  }

  const equipped: Record<TavernCustomSlotId, string> = { ...DEFAULT_TAVERN_EQUIPPED };
  if (saved?.equipped) {
    for (const slot of [
      'suelo',
      'paredes',
      'horno',
      'barra',
      'escalera',
      'mesas',
      'lamparas',
      'hojas',
    ] as const) {
      const candidate = saved.equipped[slot];
      if (
        typeof candidate === 'string' &&
        ownedSet.has(candidate) &&
        TAVERN_CUSTOM_ITEMS_BY_ID[candidate]?.slot === slot
      ) {
        equipped[slot] = candidate;
      }
    }
  }

  return {
    ownedIds: Array.from(ownedSet),
    equipped,
  };
};

export const saveTavernCustomization = (next: TavernCustomizationState): void => {
  try {
    safeStorage.setItem(TAVERN_CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignorar error de serialización
  }
  subscribers.forEach((cb) => {
    try {
      cb(next);
    } catch {
      // ignorar fallo de suscriptor individual
    }
  });
};

export const subscribeTavernCustomization = (
  cb: (state: TavernCustomizationState) => void
): (() => void) => {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
};

export const getEquippedTavernAssets = (state: TavernCustomizationState) => ({
  suelo:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.suelo] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.suelo],
  paredes:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.paredes] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.paredes],
  horno:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.horno] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.horno],
  barra:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.barra] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.barra],
  escalera:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.escalera] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.escalera],
  mesas:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.mesas] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.mesas],
  lamparas:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.lamparas] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.lamparas],
  hojas:
    TAVERN_CUSTOM_ITEMS_BY_ID[state.equipped.hojas] ??
    TAVERN_CUSTOM_ITEMS_BY_ID[DEFAULT_TAVERN_EQUIPPED.hojas],
});
