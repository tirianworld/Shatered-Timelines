import type { ModularCropRect, ModularCutoutOptions } from '../utils/modularPropCutout';
import sheetDrink2 from '../assets/images/tavern_heroes_drink_2_1796375071202.jpg';
import sheetSnack3 from '../assets/images/tavern_heroes_snack_3_1796375069485.jpg';
import sheetSpecial5 from '../assets/images/tavern_heroes_special_5_1796375071780.jpg';
import sheetIdleFixB from '../assets/images/tavern_idle_fix_b_1796375898559.jpg';
import sheetSeatlessA from '../assets/images/tavern_seatless_a_1796379508923.jpg';
import sheetSeatlessB from '../assets/images/tavern_seatless_b_1796379514504.jpg';
import sheetBarStandC from '../assets/images/tavern_bar_stand_c_1796379513633.jpg';

export type TavernPoseActivity = 'eat' | 'drink' | 'toast' | 'chill';

export interface TavernHeroSpotSpec {
  heroId: string;
  /** Fuente de imagen (sprite sheet generado o arte individual) */
  src: string;
  /** Recorte dentro de la hoja de sprites (si aplica) */
  crop?: ModularCropRect;
  /** Opciones de recorte de fondo blanco */
  cutoutOptions?: ModularCutoutOptions;
  /** Posición y tamaño porcentual en el escenario panorámico (1376x768) */
  leftPct: number;
  topPct: number;
  widthPct: number;
  zIndex: number;
  /** Indica si está sentado en mobiliario propio de la taberna */
  isSeated?: boolean;
  /** Actividad para elegir la animación y descripción */
  activity: TavernPoseActivity;
  /** Etiqueta de actividad para el tooltip */
  activityLabel: string;
  /** Posición de la etiqueta de Afinidad relativa al escenario (%) */
  badgeLeftPct: number;
  badgeTopPct: number;
  /** Proporción de altura del hitbox sobre el escenario (%) */
  hitboxHeightPct: number;
  /** Retardo de animación para que no se muevan al unísono */
  animDelay: string;
}

/**
 * Posiciones y sprites personalizados de la Taberna para TODOS los héroes
 * desbloqueables de la pestaña Héroes que no están en la banda ni sirviendo detrás de la barra.
 *
 * - Escala coherente por plano de profundidad:
 *   · Mesas del fondo / muro trasero (~14%..15.2%, acorde a la puerta de 16.5%)
 *   · Plano medio / pasillo y chimenea (~17.8%..20.6%)
 *   · Mesas delanteras sentados sobre bancos y taburetes reales (~17.5%..23.5%, sin asientos extra)
 *   · Salón delantero y barra (~18.7%..28.5%, acorde a la barra y Pepe 30.6%)
 * - Capas coherentes: héroes detrás de mesas usan zIndex menor que la mesa (z-[3] < z-[4],
 *   z-[9] < z-[10]) y los sentados delante usan z-[12] apoyados sobre la madera real.
 * - Cero solapamiento con obstáculos interactivos (Puerta 28.2..34%, Horno 54.8..63.2%, Pepe 78.8..92%).
 */
export const TAVERN_HERO_SPOTS: readonly TavernHeroSpotSpec[] = [
  // =========================================================================
  // 1. FILA TRASERA — DETRÁS DE MESAS DE FONDO Y JUNTO A LA CHIMENEA
  // =========================================================================
  {
    heroId: 'lymeir',
    src: sheetSnack3,
    crop: { x: 0, y: 29, w: 497, h: 730 },
    cutoutOptions: { punchInteriorPockets: false, keepLargestComponent: true },
    leftPct: 21.2,
    topPct: 49.6,
    widthPct: 5.3,
    zIndex: 3,
    activity: 'drink',
    activityLabel: 'tomando un café detrás de la mesa',
    badgeLeftPct: 21.5,
    badgeTopPct: 46.2,
    hitboxHeightPct: 12,
    animDelay: '1.15s',
  },
  {
    heroId: 'wrathion',
    src: sheetSpecial5,
    crop: { x: 956, y: 7, w: 420, h: 761 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.36,
    },
    leftPct: 34.6,
    topPct: 49.8,
    widthPct: 4.5,
    zIndex: 3,
    activity: 'drink',
    activityLabel: 'bebiendo detrás de la mesa del fondo',
    badgeLeftPct: 34.8,
    badgeTopPct: 46.4,
    hitboxHeightPct: 12,
    animDelay: '0.3s',
  },
  {
    heroId: 'giovani',
    src: sheetSnack3,
    crop: { x: 499, y: 38, w: 391, h: 727 },
    cutoutOptions: {
      punchInteriorPockets: false,
      keepLargestComponent: true,
      punchZones: [{ x0: 0.24, y0: 0.71, x1: 0.40, y1: 0.84 }],
    },
    leftPct: 42.6,
    topPct: 48.0,
    widthPct: 4.5,
    zIndex: 3,
    activity: 'eat',
    activityLabel: 'comiendo tras la mesa del fondo',
    badgeLeftPct: 42.8,
    badgeTopPct: 44.6,
    hitboxHeightPct: 12,
    animDelay: '0.45s',
  },
  {
    heroId: 'ragnavaldr',
    src: sheetDrink2,
    crop: { x: 897, y: 20, w: 464, h: 738 },
    cutoutOptions: { punchInteriorPockets: false, keepLargestComponent: true },
    leftPct: 47.6,
    topPct: 50.8,
    widthPct: 6.2,
    zIndex: 7,
    activity: 'toast',
    activityLabel: 'brindando junto al pilar de la chimenea',
    badgeLeftPct: 48.4,
    badgeTopPct: 47.4,
    hitboxHeightPct: 18,
    animDelay: '0.15s',
  },
  {
    heroId: 'stariax',
    src: sheetBarStandC,
    crop: { x: 882, y: 11, w: 408, h: 757 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.10,
      keepLargestComponent: true,
    },
    leftPct: 22.2,
    topPct: 55.4,
    widthPct: 6.1,
    zIndex: 9,
    activity: 'drink',
    activityLabel: 'tomando una jarra en el pasillo',
    badgeLeftPct: 23.2,
    badgeTopPct: 52.0,
    hitboxHeightPct: 20,
    animDelay: '0.9s',
  },

  // =========================================================================
  // 2. MESAS DELANTERAS — SENTADOS SOBRE LOS BANCOS Y TABURETES DE LA TABERNA
  // =========================================================================
  {
    heroId: 'chispo_deez',
    src: sheetSeatlessA,
    crop: { x: 915, y: 96, w: 427, h: 576 },
    cutoutOptions: { punchInteriorPockets: false, keepLargestComponent: true },
    leftPct: 2.3,
    topPct: 68.4,
    widthPct: 7.2,
    zIndex: 12,
    isSeated: true,
    activity: 'eat',
    activityLabel: 'almorzando estofado en el banco izquierdo',
    badgeLeftPct: 3.4,
    badgeTopPct: 65.0,
    hitboxHeightPct: 17,
    animDelay: '0.4s',
  },
  {
    heroId: 'edacorn',
    src: sheetSeatlessA,
    crop: { x: 47, y: 22, w: 401, h: 717 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.34,
      keepLargestComponent: true,
    },
    leftPct: 9.2,
    topPct: 57.0,
    widthPct: 6.8,
    zIndex: 9,
    isSeated: true,
    activity: 'toast',
    activityLabel: 'cenando carne asada tras la mesa',
    badgeLeftPct: 10.2,
    badgeTopPct: 53.6,
    hitboxHeightPct: 15,
    animDelay: '0.1s',
  },
  {
    heroId: 'raxxar',
    src: sheetSeatlessA,
    crop: { x: 461, y: 34, w: 467, h: 707 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.46,
      keepLargestComponent: true,
    },
    leftPct: 15.0,
    topPct: 64.2,
    widthPct: 8.1,
    zIndex: 12,
    isSeated: true,
    activity: 'eat',
    activityLabel: 'devorando costillas en el taburete',
    badgeLeftPct: 16.5,
    badgeTopPct: 60.8,
    hitboxHeightPct: 21,
    animDelay: '0.75s',
  },
  {
    heroId: 'perseo',
    src: sheetSeatlessB,
    crop: { x: 29, y: 5, w: 426, h: 757 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.22,
      keepLargestComponent: true,
    },
    leftPct: 29.4,
    topPct: 66.2,
    widthPct: 6.5,
    zIndex: 12,
    isSeated: true,
    activity: 'eat',
    activityLabel: 'tomando caldo en el banco central',
    badgeLeftPct: 30.4,
    badgeTopPct: 62.8,
    hitboxHeightPct: 20,
    animDelay: '0.95s',
  },
  {
    heroId: 'magordito',
    src: sheetSeatlessB,
    crop: { x: 897, y: 40, w: 450, h: 711 },
    cutoutOptions: { punchInteriorPockets: false, keepLargestComponent: true },
    leftPct: 40.8,
    topPct: 60.4,
    widthPct: 8.2,
    zIndex: 12,
    isSeated: true,
    activity: 'chill',
    activityLabel: 'descansando en el taburete central',
    badgeLeftPct: 42.6,
    badgeTopPct: 57.0,
    hitboxHeightPct: 22,
    animDelay: '0.2s',
  },

  // =========================================================================
  // 3. SALÓN DELANTERO Y FRENTE A LA BARRA (en el suelo delante del mostrador)
  // =========================================================================
  {
    heroId: 'smurph_draco',
    src: sheetIdleFixB,
    crop: { x: 915, y: 23, w: 442, h: 743 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.40,
    },
    leftPct: 51.4,
    topPct: 54.5,
    widthPct: 8.1,
    zIndex: 11,
    activity: 'toast',
    activityLabel: 'brindando con cerveza en el salón',
    badgeLeftPct: 53.0,
    badgeTopPct: 51.2,
    hitboxHeightPct: 24,
    animDelay: '0.85s',
  },
  {
    heroId: 'kairon',
    src: sheetDrink2,
    crop: { x: 21, y: 28, w: 361, h: 738 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.34,
      punchZones: [{ x0: 0.77, y0: 0.32, x1: 0.86, y1: 0.43 }],
      keepLargestComponent: true,
    },
    leftPct: 57.6,
    topPct: 55.2,
    widthPct: 6.9,
    zIndex: 12,
    activity: 'toast',
    activityLabel: 'bebiendo cerveza frente a la barra',
    badgeLeftPct: 59.0,
    badgeTopPct: 51.8,
    hitboxHeightPct: 25,
    animDelay: '0.55s',
  },
  {
    heroId: 'midas_nina',
    src: sheetSeatlessB,
    crop: { x: 574, y: 51, w: 272, h: 674 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.28,
      keepLargestComponent: true,
    },
    leftPct: 63.8,
    topPct: 63.5,
    widthPct: 4.1,
    zIndex: 13,
    activity: 'eat',
    activityLabel: 'comiendo pastel de miel junto a la barra',
    badgeLeftPct: 64.2,
    badgeTopPct: 60.2,
    hitboxHeightPct: 18,
    animDelay: '0.6s',
  },
  {
    heroId: 'mongraal',
    src: sheetIdleFixB,
    crop: { x: 468, y: 4, w: 450, h: 746 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.45,
    },
    leftPct: 66.4,
    topPct: 57.8,
    widthPct: 8.6,
    zIndex: 12,
    activity: 'drink',
    activityLabel: 'bebiendo junto a la barra',
    badgeLeftPct: 68.4,
    badgeTopPct: 54.4,
    hitboxHeightPct: 25,
    animDelay: '1.05s',
  },
  {
    heroId: 'prometeo',
    src: sheetIdleFixB,
    crop: { x: 16, y: 0, w: 439, h: 766 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.26,
    },
    leftPct: 72.2,
    topPct: 58.6,
    widthPct: 8.6,
    zIndex: 13,
    activity: 'drink',
    activityLabel: 'tomando vino con brocheta asada',
    badgeLeftPct: 74.2,
    badgeTopPct: 55.2,
    hitboxHeightPct: 26,
    animDelay: '1.3s',
  },
  {
    heroId: 'el_baron',
    src: sheetBarStandC,
    crop: { x: 115, y: 5, w: 503, h: 763 },
    cutoutOptions: {
      punchInteriorPockets: true,
      protectFaceWhites: true,
      punchInteriorMinYRatio: 0.45,
      punchZones: [{ x0: 0.85, y0: 0.14, x1: 0.96, y1: 0.26 }],
      keepLargestComponent: true,
    },
    leftPct: 78.8,
    topPct: 60.8,
    widthPct: 10.3,
    zIndex: 13,
    activity: 'drink',
    activityLabel: 'degustando vino frente a la barra',
    badgeLeftPct: 80.5,
    badgeTopPct: 57.4,
    hitboxHeightPct: 26,
    animDelay: '0.35s',
  },
];

export const TAVERN_HERO_SPOT_BY_ID: ReadonlyMap<string, TavernHeroSpotSpec> = new Map(
  TAVERN_HERO_SPOTS.map((spot) => [spot.heroId, spot])
);
