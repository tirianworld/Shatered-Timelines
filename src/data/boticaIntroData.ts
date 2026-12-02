import type { DialogueLine } from './storyDialogueData';

/**
 * Primera visita a la Botica de Pociones de Icespear.
 * La bienvenida de la botica usa el mismo sistema de diálogo que las misiones
 * (AUTO / LOG / SKIP, retrato, placa de nombre y panel de texto) y después
 * arranca un tutorial guiado para destilar la primera Poción de Vida Menor.
 */

/** Claves de guardado local: cinemática vista y tutorial completado. */
export const BOTICA_INTRO_SEEN_KEY = 'cdd_botica_intro_seen_v1';
export const BOTICA_TUTORIAL_DONE_KEY = 'cdd_botica_tutorial_done_v1';

/** Identificador de misión ficticia que abre la cinemática de la Botica. */
export const BOTICA_INTRO_MISSION_ID = 'botica_raxxar';

/** Pieza que enseña el tutorial y oro que se deja sobre la mesa. */
export const BOTICA_TUTORIAL_ITEM_ID = 'pocion_vida_menor';
export const BOTICA_TUTORIAL_GOLD = 200;

/** Materiales apartados sobre el alambique para la primera poción. */
export const BOTICA_TUTORIAL_MATERIALS = [
  { name: 'Hojaplata', icon: '/src/assets/images/pot_ing_silverleaf.webp', count: 2 },
  { name: 'Verruga Abisal', icon: '/src/assets/images/pot_ing_nether_wart.webp', count: 1 },
  { name: 'Vial de Cristal', icon: '/src/assets/images/pot_ing_crystal_vial.webp', count: 1 },
] as const;

const BOTICA_BACKGROUND = '/src/assets/images/potion_apothecary_bg.webp';

export const RAXXAR_BOTICA_DIALOGUE: DialogueLine[] = [
  {
    id: 'botica_intro_01',
    act: 1,
    actTitle: 'La Botica de Icespear',
    speakerId: 'comerciante',
    speakerName: 'Boticario de Icespear',
    speakerTitle: 'Maestro Alquimista',
    speakerSide: 'center',
    pose: 'default',
    text: 'Rompejonjuros. Bienvenido a la Botica de Icespear. Entre hierbas heladas y vapores arcanos mantenemos en pie a la guardia del norte.',
    background: BOTICA_BACKGROUND,
    emotion: 'contract',
    soundEffect: 'click',
    bgOverlay: 'tavern-warmth',
  },
  {
    id: 'botica_intro_02',
    act: 1,
    actTitle: 'La Botica de Icespear',
    speakerId: 'comerciante',
    speakerName: 'Boticario de Icespear',
    speakerTitle: 'Maestro Alquimista',
    speakerSide: 'center',
    pose: 'default',
    text: 'Aquí se destilan pociones, encantamientos y aceites para armas. Un buen elixir te saca de la tumba; uno mal medido estropea el caldero.',
    background: BOTICA_BACKGROUND,
    soundEffect: 'whisper',
    bgOverlay: 'tavern-warmth',
  },
  {
    id: 'botica_intro_03',
    act: 1,
    actTitle: 'La Botica de Icespear',
    speakerId: 'comerciante',
    speakerName: 'Boticario de Icespear',
    speakerTitle: 'Maestro Alquimista',
    speakerSide: 'center',
    pose: 'default',
    text: 'Hoy vas a destilar tu primera Poción de Vida Menor. Hojaplata fresca, verruga abisal y un vial de cristal: nada más, nada menos.',
    background: BOTICA_BACKGROUND,
    emotion: 'sparkle',
    soundEffect: 'whisper',
    bgOverlay: 'tavern-warmth',
  },
  {
    id: 'botica_intro_04',
    act: 1,
    actTitle: 'La Botica de Icespear',
    speakerId: 'comerciante',
    speakerName: 'Boticario de Icespear',
    speakerTitle: 'Maestro Alquimista',
    speakerSide: 'center',
    pose: 'default',
    text: 'Te dejo la hojaplata, la verruga abisal y el vial de cristal sobre la mesa de alquimia. El oro de este primer destilado corre por cuenta del gremio.',
    background: BOTICA_BACKGROUND,
    emotion: 'laugh',
    soundEffect: 'laugh',
    bgOverlay: 'tavern-warmth',
  },
  {
    id: 'botica_intro_05',
    act: 1,
    actTitle: 'La Botica de Icespear',
    speakerId: 'comerciante',
    speakerName: 'Boticario de Icespear',
    speakerTitle: 'Maestro Alquimista',
    speakerSide: 'center',
    pose: 'default',
    text: 'Elige Pociones, toca la Poción de Vida Menor y pulsa DESTILAR. Cuando el frasco humee, será tuya. Adelante.',
    background: BOTICA_BACKGROUND,
    soundEffect: 'fanfare',
    bgOverlay: 'tavern-warmth',
  },
];

/**
 * Recorrido del tutorial de la botica: enseña a moverse por las categorías y a
 * destilar la Poción de Vida Menor.
 */
export type BoticaTutorialStep =
  | { kind: 'category'; id: string }
  | { kind: 'item'; id: string }
  | { kind: 'craft'; id: string };

export const BOTICA_TUTORIAL_STEPS: BoticaTutorialStep[] = [
  { kind: 'category', id: 'Pociones' },
  { kind: 'item', id: BOTICA_TUTORIAL_ITEM_ID },
  { kind: 'craft', id: BOTICA_TUTORIAL_ITEM_ID },
];
