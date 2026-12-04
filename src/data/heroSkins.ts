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

import heroEquipPerseo from '../assets/images/hero_equip_perseo.webp';
import heroLevelPerseo from '../assets/images/hero_level_perseo.webp';
import heroAwakenPerseo from '../assets/images/hero_awaken_perseo.webp';

import heroEquipPrometeo from '../assets/images/hero_equip_prometeo.webp';
import heroLevelPrometeo from '../assets/images/hero_level_prometeo.webp';
import heroAwakenPrometeo from '../assets/images/hero_awaken_prometeo.webp';

import heroEquipRaxxar from '../assets/images/hero_equip_raxxar.webp';
import heroLevelRaxxar from '../assets/images/hero_level_raxxar.webp';
import heroAwakenRaxxar from '../assets/images/hero_awaken_raxxar.webp';

import heroEquipPepeLoux from '../assets/images/hero_equip_pepe_loux.webp';
import heroLevelPepeLoux from '../assets/images/hero_level_pepe_loux.webp';
import heroAwakenPepeLoux from '../assets/images/hero_awaken_pepe_loux.webp';

import heroEquipRoxanne from '../assets/images/hero_equip_roxanne.webp';
import heroLevelRoxanne from '../assets/images/hero_level_roxanne.webp';
import heroAwakenRoxanne from '../assets/images/hero_awaken_roxanne.webp';

import heroEquipBarled from '../assets/images/hero_equip_barled.webp';
import heroLevelBarled from '../assets/images/hero_level_barled.webp';
import heroAwakenBarled from '../assets/images/hero_awaken_barled.webp';

import heroEquipKairon from '../assets/images/hero_equip_kairon.webp';
import heroLevelKairon from '../assets/images/hero_level_kairon.webp';
import heroAwakenKairon from '../assets/images/hero_awaken_kairon.webp';

export type HeroSkinId =
  | 'clasico'
  | 'monje'
  | 'orco'
  | 'dragon_blanco'
  | 'calavera'
  | 'escarlata'
  | 'soberano'
  | 'urbano'
  | 'turquesa'
  | 'carmesi'
  | 'armadura'
  | 'leon_solar'
  | 'leon_rubi'
  | 'cazador'
  | 'pirata'
  | 'vaquera'
  | 'urbana'
  | 'futurista'
  | 'nacido_bruma'
  | 'steampunk';

export interface HeroSkinMaterial {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export interface HeroSkinCombatSprites {
  idle: string;
  attack: string;
  attack_dual?: string;
  hurt: string;
  cast_balada?: string;
  cast_estocada?: string;
  cast_inspiracion?: string;
  cast_furtivo?: string;
  cast_contraataque?: string;
  cast_sigilo?: string;
  cast?: string;
  cast_release?: string;
  shield?: string;
  spear?: string;
  cast_hacha?: string;
  cast_mandoble?: string;
  cast_remo?: string;
  cast_escudo?: string;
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

export const PERSEO_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Gabardina oscura con cuello de piel invernal y brazo mecánico rúnico del Páramo Helado.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_perseo.webp',
    equipArt: heroEquipPerseo,
    levelArt: heroLevelPerseo,
    awakenArt: heroAwakenPerseo,
    portrait: '/assets/portraits/perseo_icono.webp',
    combat: {
      idle: '/assets/combat/perseo_idle.webp',
      attack: '/assets/combat/perseo_attack.webp',
      hurt: '/assets/combat/perseo_hurt.webp',
      cast: '/assets/combat/perseo_cast.webp',
      cast_release: '/assets/combat/perseo_cast_release_v2.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.hadas, count: 1 },
      { ...SKIN_MATS.huesos, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'soberano',
    name: 'Soberano Blanco',
    shortName: 'Soberano',
    subtitle: 'Atuendo Real Blanco y Oro',
    title: 'SOBERANO BLANCO',
    description: 'Elegante abrigo blanco ribeteado en oro con esclavina de broche áureo, brazales dorados y filo esmeralda encantado.',
    bonus: '+15% al Ataque · canaliza energía astral esmeralda.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/heropage/arte_perseo_blanco.webp',
    equipArt: '/assets/combat/perseo_blanco_idle.webp',
    levelArt: '/assets/combat/perseo_blanco_attack.webp',
    awakenArt: '/assets/combat/perseo_blanco_cast.webp',
    portrait: '/assets/portraits/perseo_blanco_icono.webp',
    combat: {
      idle: '/assets/combat/perseo_blanco_idle.webp',
      attack: '/assets/combat/perseo_blanco_attack.webp',
      hurt: '/assets/combat/perseo_blanco_hurt.webp',
      cast: '/assets/combat/perseo_blanco_cast.webp',
      cast_release: '/assets/combat/perseo_blanco_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
    ],
  },
  {
    id: 'urbano',
    name: 'Urbano Cibernético',
    shortName: 'Urbano',
    subtitle: 'Moda Urbana Neón',
    title: 'URBANO CIBERNÉTICO',
    description: 'Chaqueta bomber negra con forro aguamarina y emblema píxel, cuerpo entallado sin mangas, vaqueros cortos desgastados, arnés asimétrico con rejilla y botas de combate con cordones cian.',
    bonus: '+15% al Ataque · canaliza descargas de escarcha urbana.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/heropage/arte_perseo_urbano.webp',
    equipArt: '/assets/combat/perseo_urbano_idle.webp',
    levelArt: '/assets/combat/perseo_urbano_attack.webp',
    awakenArt: '/assets/combat/perseo_urbano_cast.webp',
    portrait: '/assets/portraits/perseo_urbano_icono.webp',
    combat: {
      idle: '/assets/combat/perseo_urbano_idle.webp',
      attack: '/assets/combat/perseo_urbano_attack.webp',
      hurt: '/assets/combat/perseo_urbano_hurt.webp',
      cast: '/assets/combat/perseo_urbano_cast.webp',
      cast_release: '/assets/combat/perseo_urbano_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.colmillos, count: 1 },
    ],
  },
];

export const PROMETEO_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Abrigo largo negro y carmesí de los Portadores de Marcas con galones dorados.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_prometeo.webp',
    equipArt: heroEquipPrometeo,
    levelArt: heroLevelPrometeo,
    awakenArt: heroAwakenPrometeo,
    portrait: '/assets/portraits/prometeo.webp',
    combat: {
      idle: '/assets/combat/prometeo_idle.webp',
      attack: '/assets/combat/prometeo_attack.webp',
      hurt: '/assets/combat/prometeo_hurt.webp',
      cast: '/assets/combat/prometeo_cast.webp',
      cast_release: '/assets/combat/prometeo_cast_release_v2.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.huesos, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'turquesa',
    name: 'Filo Turquesa',
    shortName: 'Turquesa',
    subtitle: 'Atuendo Blanco y Turquesa',
    title: 'FILO TURQUESA',
    description: 'Túnica blanca con broche áureo de gemas turquesas, cinturón estelar aguamarina, brazal dorado y cimitarras ornamentadas.',
    bonus: '+15% al Ataque · aviva el fuego esmeralda y solar.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/heropage/arte_prometeo_turquesa.webp',
    equipArt: '/assets/combat/prometeo_turquesa_idle.webp',
    levelArt: '/assets/combat/prometeo_turquesa_attack.webp',
    awakenArt: '/assets/combat/prometeo_turquesa_cast.webp',
    portrait: '/assets/portraits/prometeo_turquesa_icono.webp',
    combat: {
      idle: '/assets/combat/prometeo_turquesa_idle.webp',
      attack: '/assets/combat/prometeo_turquesa_attack.webp',
      hurt: '/assets/combat/prometeo_turquesa_hurt.webp',
      cast: '/assets/combat/prometeo_turquesa_cast.webp',
      cast_release: '/assets/combat/prometeo_turquesa_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
    ],
  },
  {
    id: 'carmesi',
    name: 'Cazador Carmesí',
    shortName: 'Carmesí',
    subtitle: 'Gabardina de Cazademonios',
    title: 'CAZADOR CARMESÍ',
    description: 'Larga gabardina de cuero carmesí con hombreras marrón oscuro, chaleco acanalado con hebillas de bronce, hebilla demoníaca plateada, zahones de cuero y polainas con cremallera dorada.',
    bonus: '+15% al Ataque · potencia los tajos de fuego esmeralda.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/heropage/arte_prometeo_carmesi.webp',
    equipArt: '/assets/combat/prometeo_carmesi_idle.webp',
    levelArt: '/assets/combat/prometeo_carmesi_attack.webp',
    awakenArt: '/assets/combat/prometeo_carmesi_cast.webp',
    portrait: '/assets/portraits/prometeo_carmesi_icono.webp',
    combat: {
      idle: '/assets/combat/prometeo_carmesi_idle.webp',
      attack: '/assets/combat/prometeo_carmesi_attack.webp',
      hurt: '/assets/combat/prometeo_carmesi_hurt.webp',
      cast: '/assets/combat/prometeo_carmesi_cast.webp',
      cast_release: '/assets/combat/prometeo_carmesi_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.huesos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'armadura',
    name: 'Caballero Escarlata',
    shortName: 'Armadura',
    subtitle: 'Placas Plateadas y Capa Carmesí',
    title: 'CABALLERO ESCARLATA',
    description: 'Armadura de placas blanco plateado con emblema dorado de flor de lis, gorjal perlado, cinturón escarlata con medallones áureos, rodilleras talladas con faldones y pesada capa carmesí desgarrada.',
    bonus: '+15% a la Defensa · resiste golpes críticos con temple férreo.',
    statBoost: { defensePct: 0.15 },
    ownedByDefault: true,
    art: '/assets/heropage/arte_prometeo_armadura.webp',
    equipArt: '/assets/combat/prometeo_armadura_idle.webp',
    levelArt: '/assets/combat/prometeo_armadura_attack.webp',
    awakenArt: '/assets/combat/prometeo_armadura_cast.webp',
    portrait: '/assets/portraits/prometeo_armadura_icono.webp',
    combat: {
      idle: '/assets/combat/prometeo_armadura_idle.webp',
      attack: '/assets/combat/prometeo_armadura_attack.webp',
      hurt: '/assets/combat/prometeo_armadura_hurt.webp',
      cast: '/assets/combat/prometeo_armadura_cast.webp',
      cast_release: '/assets/combat/prometeo_armadura_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 3 },
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
];

export const RAXXAR_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Armadura pesada de acero oscuro y manto carmesí del campeón leonín.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/aistudio/raxxar_brazos_cruzados_bfeb054c.webp',
    equipArt: heroEquipRaxxar,
    levelArt: heroLevelRaxxar,
    awakenArt: heroAwakenRaxxar,
    portrait: '/assets/portraits/raxxar.webp',
    combat: {
      idle: '/assets/combat/raxxar_idle.webp',
      attack: '/assets/combat/raxxar_attack.webp',
      hurt: '/assets/combat/raxxar_hurt.webp',
      shield: '/assets/combat/raxxar_shield.webp',
      spear: '/assets/combat/raxxar_spear.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 2 },
      { ...SKIN_MATS.colmillos, count: 1 },
      { ...SKIN_MATS.arapos, count: 1 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'leon_solar',
    name: 'León Solar',
    shortName: 'Solar',
    subtitle: 'Armadura Real Dorada y Azul',
    title: 'LEÓN SOLAR',
    description: 'Coraza solar dorada sobre túnica azul cobalto con faldones romanos tachonados, diadema real áurea, hebilla y rodilleras de león dorado y gran capa azul marino.',
    bonus: '+15% a la Defensa · protege la vanguardia con majestad áurea.',
    statBoost: { defensePct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/raxxar_dorado_idle.webp',
    equipArt: '/assets/combat/raxxar_dorado_idle.webp',
    levelArt: '/assets/combat/raxxar_dorado_attack.webp',
    awakenArt: '/assets/combat/raxxar_dorado_spear.webp',
    portrait: '/assets/portraits/raxxar_dorado_icono.webp',
    combat: {
      idle: '/assets/combat/raxxar_dorado_idle.webp',
      attack: '/assets/combat/raxxar_dorado_attack.webp',
      hurt: '/assets/combat/raxxar_dorado_hurt.webp',
      shield: '/assets/combat/raxxar_dorado_shield.webp',
      spear: '/assets/combat/raxxar_dorado_spear.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.huesos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'leon_rubi',
    name: 'León de Rubí',
    shortName: 'Rubí',
    subtitle: 'Forja Cromada y Escudo Cristalino',
    title: 'LEÓN DE RUBÍ',
    description: 'Armadura de placas negras obsidiana con rostro y garras de cromo plateado, melena bicolora, mandoble rúnico rubí y escudo hexagonal de cristal carmesí.',
    bonus: '+15% a la Defensa · resiste embates con el escudo de cristal rubí.',
    statBoost: { defensePct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/raxxar_rubi_idle.webp',
    equipArt: '/assets/combat/raxxar_rubi_idle.webp',
    levelArt: '/assets/combat/raxxar_rubi_attack.webp',
    awakenArt: '/assets/combat/raxxar_rubi_spear.webp',
    portrait: '/assets/portraits/raxxar_rubi_icono.webp',
    combat: {
      idle: '/assets/combat/raxxar_rubi_idle.webp',
      attack: '/assets/combat/raxxar_rubi_attack.webp',
      hurt: '/assets/combat/raxxar_rubi_hurt.webp',
      shield: '/assets/combat/raxxar_rubi_shield.webp',
      spear: '/assets/combat/raxxar_rubi_spear.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 3 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
];

export const PEPE_LOUX_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Armadura pesada de acero enano con capa carmesí y hacha de batalla de Casa Loux.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_pepe_loux.webp',
    equipArt: heroEquipPepeLoux,
    levelArt: heroLevelPepeLoux,
    awakenArt: heroAwakenPepeLoux,
    portrait: '/assets/portraits/pepe_loux.webp',
    combat: {
      idle: '/assets/combat/pepe_loux_idle.webp',
      attack: '/assets/combat/pepe_loux_attack.webp',
      hurt: '/assets/combat/pepe_loux_hurt.webp',
      cast_hacha: '/assets/combat/pepe_loux_cast_hacha.webp',
      cast_mandoble: '/assets/combat/pepe_loux_cast_mandoble.webp',
      cast_remo: '/assets/combat/pepe_loux_cast_remo.webp',
      cast_escudo: '/assets/combat/pepe_loux_cast_escudo.webp',
    },
    materials: [
      { ...SKIN_MATS.huesos, count: 2 },
      { ...SKIN_MATS.arapos, count: 1 },
      { ...SKIN_MATS.colmillos, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'cazador',
    name: 'Cazador Gótico',
    shortName: 'Cazador',
    subtitle: 'Gabardina de Cuero y Tricornio',
    title: 'CAZADOR GÓTICO',
    description: 'Sombrero tricornio de cuero oscuro, manto gris pizarra forrado en burdeos, larga gabardina marrón grabada con relieve barroco, bolsas de cuero y guanteletes negros de cazador.',
    bonus: '+15% a la Defensa · resiste embates con temple de cazador nocturno.',
    statBoost: { defensePct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/pepe_loux_cazador_idle.webp',
    equipArt: '/assets/combat/pepe_loux_cazador_idle.webp',
    levelArt: '/assets/combat/pepe_loux_cazador_attack.webp',
    awakenArt: '/assets/combat/pepe_loux_cazador_escudo.webp',
    portrait: '/assets/portraits/pepe_loux_cazador_icono.webp',
    combat: {
      idle: '/assets/combat/pepe_loux_cazador_idle.webp',
      attack: '/assets/combat/pepe_loux_cazador_attack.webp',
      hurt: '/assets/combat/pepe_loux_cazador_hurt.webp',
      cast_hacha: '/assets/combat/pepe_loux_cazador_attack.webp',
      cast_mandoble: '/assets/combat/pepe_loux_cazador_attack.webp',
      cast_remo: '/assets/combat/pepe_loux_cazador_remo.webp',
      cast_escudo: '/assets/combat/pepe_loux_cazador_escudo.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.huesos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'pirata',
    name: 'Capitán Corsario',
    shortName: 'Corsario',
    subtitle: 'Pañuelo Carmesí y Chaleco Brocado',
    title: 'CAPITÁN CORSARIO',
    description: 'Pañuelo carmesí con cuentas y pasador de hueso, rastas trenzadas, camisa holgada, chaleco azul marino brocado, fajín rayado, pistola de chispa al cinto y botas altas de corsario.',
    bonus: '+15% al Ataque · combate con astucia y furia de capitán pirata.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/pepe_loux_pirata_idle.webp',
    equipArt: '/assets/combat/pepe_loux_pirata_idle.webp',
    levelArt: '/assets/combat/pepe_loux_pirata_attack.webp',
    awakenArt: '/assets/combat/pepe_loux_pirata_remo.webp',
    portrait: '/assets/portraits/pepe_loux_pirata_icono.webp',
    combat: {
      idle: '/assets/combat/pepe_loux_pirata_idle.webp',
      attack: '/assets/combat/pepe_loux_pirata_attack.webp',
      hurt: '/assets/combat/pepe_loux_pirata_hurt.webp',
      cast_hacha: '/assets/combat/pepe_loux_pirata_attack.webp',
      cast_mandoble: '/assets/combat/pepe_loux_pirata_attack.webp',
      cast_remo: '/assets/combat/pepe_loux_pirata_remo.webp',
      cast_escudo: '/assets/combat/pepe_loux_pirata_escudo.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
];

export const ROXANNE_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Atuendo de bardo duelista carmesí con broche turquesa, collar de perlas, lira dorada y estoque plateado.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_roxanne.webp',
    equipArt: heroEquipRoxanne,
    levelArt: heroLevelRoxanne,
    awakenArt: heroAwakenRoxanne,
    portrait: '/assets/portraits/roxanne_icono_v2.webp',
    combat: {
      idle: '/assets/combat/roxanne_idle.webp',
      attack: '/assets/combat/roxanne_attack.webp',
      hurt: '/assets/combat/roxanne_hurt.webp',
      cast: '/assets/combat/roxanne_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.hadas, count: 1 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'vaquera',
    name: 'Vaquera del Oeste',
    shortName: 'Vaquera',
    subtitle: 'Forajida del Lejano Oeste',
    title: 'VAQUERA DEL OESTE',
    description: 'Sombrero vaquero de ante con estrella dorada, pañuelo turquesa, corsé de cuero con blusa fronteriza, falda carmesí con flecos, botas con espuelas, banjo de caoba y sable de caballería.',
    bonus: '+15% al Ataque · desencadena melodías y estocadas del Salvaje Oeste.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/roxanne_vaquera_idle.webp',
    equipArt: '/assets/combat/roxanne_vaquera_idle.webp',
    levelArt: '/assets/combat/roxanne_vaquera_attack.webp',
    awakenArt: '/assets/combat/roxanne_vaquera_cast.webp',
    portrait: '/assets/portraits/roxanne_vaquera_icono.webp',
    combat: {
      idle: '/assets/combat/roxanne_vaquera_idle.webp',
      attack: '/assets/combat/roxanne_vaquera_attack.webp',
      hurt: '/assets/combat/roxanne_vaquera_hurt.webp',
      cast: '/assets/combat/roxanne_vaquera_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.colmillos, count: 1 },
    ],
  },
  {
    id: 'urbana',
    name: 'Urbana Moderna',
    shortName: 'Urbana',
    subtitle: 'Moda Urbana y Guitarra Eléctrica',
    title: 'URBANA MODERNA',
    description: 'Chaqueta bomber de cuero carmesí y negro sobre top acanalado, cadena dorada con colgante turquesa, minifalda vaquera con riñonera, zapatillas urbanas y guitarra eléctrica carmesí.',
    bonus: '+15% al Ataque · canaliza riffs sónicos y estocadas de neón.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/roxanne_urbana_idle.webp',
    equipArt: '/assets/combat/roxanne_urbana_idle.webp',
    levelArt: '/assets/combat/roxanne_urbana_attack.webp',
    awakenArt: '/assets/combat/roxanne_urbana_cast.webp',
    portrait: '/assets/portraits/roxanne_urbana_icono.webp',
    combat: {
      idle: '/assets/combat/roxanne_urbana_idle.webp',
      attack: '/assets/combat/roxanne_urbana_attack.webp',
      hurt: '/assets/combat/roxanne_urbana_hurt.webp',
      cast: '/assets/combat/roxanne_urbana_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.libro, count: 1 },
    ],
  },
];

export const BARLED_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Túnica de bardo con turbante de pluma, oud dorado de madera tallada y lanza adornada del desierto.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/combat/barled_idle.webp',
    equipArt: heroEquipBarled,
    levelArt: heroLevelBarled,
    awakenArt: heroAwakenBarled,
    portrait: '/assets/portraits/barled.webp',
    combat: {
      idle: '/assets/combat/barled_idle.webp',
      attack: '/assets/combat/barled_attack.webp',
      hurt: '/assets/combat/barled_hurt.webp',
      cast: '/assets/combat/barled_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.hadas, count: 1 },
      { ...SKIN_MATS.libro, count: 1 },
      { ...SKIN_MATS.paquetes, count: 1 },
    ],
  },
  {
    id: 'urbano',
    name: 'Urbano Moderno',
    shortName: 'Urbano',
    subtitle: 'Conjunto Urbano con Roxanne',
    title: 'URBANO MODERNO',
    description: 'Chaqueta bomber de cuero carmesí y negro, cadena dorada con colgante turquesa, vaqueros oscuros con riñonera, zapatillas urbanas, oud eléctrico carmesí y lanza cromada.',
    bonus: '+15% al Ataque · sincroniza acordes eléctricos y estocadas urbanas.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/barled_urbano_idle.webp',
    equipArt: '/assets/combat/barled_urbano_idle.webp',
    levelArt: '/assets/combat/barled_urbano_attack.webp',
    awakenArt: '/assets/combat/barled_urbano_cast.webp',
    portrait: '/assets/portraits/barled_urbano_icono.webp',
    combat: {
      idle: '/assets/combat/barled_urbano_idle.webp',
      attack: '/assets/combat/barled_urbano_attack.webp',
      hurt: '/assets/combat/barled_urbano_hurt.webp',
      cast: '/assets/combat/barled_urbano_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.libro, count: 1 },
    ],
  },
  {
    id: 'futurista',
    name: 'Futurista Matrix',
    shortName: 'Matrix',
    subtitle: 'Lanza de Código Matrix',
    title: 'FUTURISTA MATRIX',
    description: 'Armadura táctica ciberpunk con circuitos neón esmeralda, hombrera holográfica, visor digital, oud de fibra de carbono y lanza forjada en código vivo estilo Matrix.',
    bonus: '+15% al Ataque · perfora cortafuegos enemigos con código binario y ondas sónicas.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/barled_futurista_idle.webp',
    equipArt: '/assets/combat/barled_futurista_idle.webp',
    levelArt: '/assets/combat/barled_futurista_attack.webp',
    awakenArt: '/assets/combat/barled_futurista_cast.webp',
    portrait: '/assets/portraits/barled_futurista_icono.webp',
    combat: {
      idle: '/assets/combat/barled_futurista_idle.webp',
      attack: '/assets/combat/barled_futurista_attack.webp',
      hurt: '/assets/combat/barled_futurista_hurt.webp',
      cast: '/assets/combat/barled_futurista_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.libro, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
];

export const KAIRON_SKINS: HeroSkinDefinition[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    shortName: 'Clásico',
    subtitle: 'Aspecto base del héroe',
    title: 'CLÁSICO',
    description: 'Gabardina oscura rasgada de pistolero tiefling con revólveres gemelos, moneda dorada y mandoble de acero.',
    bonus: 'Sin bonificación adicional.',
    ownedByDefault: true,
    art: '/assets/heropage/arte_kairon.webp',
    equipArt: heroEquipKairon,
    levelArt: heroLevelKairon,
    awakenArt: heroAwakenKairon,
    portrait: '/assets/portraits/kairon.webp',
    combat: {
      idle: '/assets/combat/kairon_idle.webp',
      attack: '/assets/combat/kairon_attack.webp',
      attack_dual: '/assets/combat/kairon_attack_dual.webp',
      hurt: '/assets/combat/kairon_hurt.webp',
      cast: '/assets/combat/kairon_cast.webp',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.paquetes, count: 1 },
      { ...SKIN_MATS.hadas, count: 1 },
      { ...SKIN_MATS.colmillos, count: 1 },
    ],
  },
  {
    id: 'nacido_bruma',
    name: 'Nacido de la Bruma',
    shortName: 'Mistborn',
    subtitle: 'Capa de Bruma y Alomancia',
    title: 'NACIDO DE LA BRUMA',
    description: 'Capa de bruma cenicienta cortada en tiras flotantes, jubón oscuro de Scadrial, bandolera con viales de metales alománticos, monedas impulsadas con acero, pistolas de duelo y gran espada de obsidiana.',
    bonus: '+15% al Ataque · canaliza acero, peltre y empujones alománticos en cada ráfaga.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/kairon_mistborn_idle.webp?v=2',
    equipArt: '/assets/combat/kairon_mistborn_idle.webp?v=2',
    levelArt: '/assets/combat/kairon_mistborn_attack.webp?v=2',
    awakenArt: '/assets/combat/kairon_mistborn_cast.webp?v=2',
    portrait: '/assets/portraits/kairon_mistborn_icono.webp?v=2',
    combat: {
      idle: '/assets/combat/kairon_mistborn_idle.webp?v=2',
      attack: '/assets/combat/kairon_mistborn_attack.webp?v=2',
      attack_dual: '/assets/combat/kairon_mistborn_attack_dual.webp?v=2',
      hurt: '/assets/combat/kairon_mistborn_hurt.webp?v=2',
      cast: '/assets/combat/kairon_mistborn_cast.webp?v=2',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.libro, count: 1 },
    ],
  },
  {
    id: 'steampunk',
    name: 'Artífice del Vapor',
    shortName: 'Steampunk',
    subtitle: 'Engranajes y Pistolas de Vapor',
    title: 'ARTÍFICE DEL VAPOR',
    description: 'Gabardina victoriana de cuero con hombrera de engranajes de latón y chimeneas de vapor, gafas de aviador, viales presurizados, revólveres dobles de cobre y mandoble mecánico de relojería.',
    bonus: '+15% al Ataque · dispara descargas presurizadas y tajos de engranajes dorados.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/kairon_steampunk_idle.webp?v=2',
    equipArt: '/assets/combat/kairon_steampunk_idle.webp?v=2',
    levelArt: '/assets/combat/kairon_steampunk_attack.webp?v=2',
    awakenArt: '/assets/combat/kairon_steampunk_cast.webp?v=2',
    portrait: '/assets/portraits/kairon_steampunk_icono.webp?v=2',
    combat: {
      idle: '/assets/combat/kairon_steampunk_idle.webp?v=2',
      attack: '/assets/combat/kairon_steampunk_attack.webp?v=2',
      attack_dual: '/assets/combat/kairon_steampunk_attack_dual.webp?v=2',
      hurt: '/assets/combat/kairon_steampunk_hurt.webp?v=2',
      cast: '/assets/combat/kairon_steampunk_cast.webp?v=2',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 3 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.colmillos, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
  {
    id: 'futurista',
    name: 'Cazador Neón',
    shortName: 'Futurista',
    subtitle: 'Armamento Cibernético de Plasma',
    title: 'CAZADOR NEÓN',
    description: 'Gabardina táctica negra con circuitos de neón cian y magenta, hombrera holográfica, células de energía en bandolera, pistolas de plasma y mandoble energético monomolecular.',
    bonus: '+15% al Ataque · libera ráfagas de plasma y tajos cibernéticos de alta frecuencia.',
    statBoost: { attackPct: 0.15 },
    ownedByDefault: true,
    art: '/assets/combat/kairon_futurista_idle.webp?v=2',
    equipArt: '/assets/combat/kairon_futurista_idle.webp?v=2',
    levelArt: '/assets/combat/kairon_futurista_attack.webp?v=2',
    awakenArt: '/assets/combat/kairon_futurista_cast.webp?v=2',
    portrait: '/assets/portraits/kairon_futurista_icono.webp?v=2',
    combat: {
      idle: '/assets/combat/kairon_futurista_idle.webp?v=2',
      attack: '/assets/combat/kairon_futurista_attack.webp?v=2',
      attack_dual: '/assets/combat/kairon_futurista_attack_dual.webp?v=2',
      hurt: '/assets/combat/kairon_futurista_hurt.webp?v=2',
      cast: '/assets/combat/kairon_futurista_cast.webp?v=2',
    },
    materials: [
      { ...SKIN_MATS.arapos, count: 2 },
      { ...SKIN_MATS.paquetes, count: 2 },
      { ...SKIN_MATS.hadas, count: 2 },
      { ...SKIN_MATS.talisman, count: 1 },
    ],
  },
];

export const HERO_SKINS_BY_HERO: Record<string, HeroSkinDefinition[]> = {
  arlem_diaz: ARLEM_SKINS,
  edacorn: EDACORN_SKINS,
  kairon: KAIRON_SKINS,
  perseo: PERSEO_SKINS,
  prometeo: PROMETEO_SKINS,
  raxxar: RAXXAR_SKINS,
  pepe_loux: PEPE_LOUX_SKINS,
  roxanne: ROXANNE_SKINS,
  barled: BARLED_SKINS,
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

export const getPerseoCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast' | 'cast_release',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('perseo');
  const skin = getHeroSkinDefinition('perseo', resolvedSkinId) ?? PERSEO_SKINS[0];
  return (
    skin.combat[pose] ??
    (pose === 'cast_release' ? skin.combat.cast : undefined) ??
    PERSEO_SKINS[0].combat[pose] ??
    PERSEO_SKINS[0].combat.idle
  );
};

export const getPrometeoCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast' | 'cast_release',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('prometeo');
  const skin = getHeroSkinDefinition('prometeo', resolvedSkinId) ?? PROMETEO_SKINS[0];
  return (
    skin.combat[pose] ??
    (pose === 'cast_release' ? skin.combat.cast : undefined) ??
    PROMETEO_SKINS[0].combat[pose] ??
    PROMETEO_SKINS[0].combat.idle
  );
};

export const getRaxxarCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'shield' | 'spear',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('raxxar');
  const skin = getHeroSkinDefinition('raxxar', resolvedSkinId) ?? RAXXAR_SKINS[0];
  return skin.combat[pose] ?? RAXXAR_SKINS[0].combat[pose] ?? RAXXAR_SKINS[0].combat.idle;
};

export const getPepeLouxCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast_hacha' | 'cast_mandoble' | 'cast_remo' | 'cast_escudo',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('pepe_loux');
  const skin = getHeroSkinDefinition('pepe_loux', resolvedSkinId) ?? PEPE_LOUX_SKINS[0];
  return skin.combat[pose] ?? PEPE_LOUX_SKINS[0].combat[pose] ?? PEPE_LOUX_SKINS[0].combat.idle;
};

export const getRoxanneCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('roxanne');
  const skin = getHeroSkinDefinition('roxanne', resolvedSkinId) ?? ROXANNE_SKINS[0];
  return skin.combat[pose] ?? ROXANNE_SKINS[0].combat[pose] ?? ROXANNE_SKINS[0].combat.idle;
};

export const getBarledCombatSprite = (
  pose: 'idle' | 'attack' | 'hurt' | 'cast',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('barled');
  const skin = getHeroSkinDefinition('barled', resolvedSkinId) ?? BARLED_SKINS[0];
  return skin.combat[pose] ?? BARLED_SKINS[0].combat[pose] ?? BARLED_SKINS[0].combat.idle;
};

export const getKaironCombatSprite = (
  pose: 'idle' | 'attack' | 'attack_dual' | 'hurt' | 'cast',
  skinId?: string | null
): string => {
  const resolvedSkinId = skinId ?? getEquippedSkinIdFromStorage('kairon');
  const skin = getHeroSkinDefinition('kairon', resolvedSkinId) ?? KAIRON_SKINS[0];
  return skin.combat[pose] ?? KAIRON_SKINS[0].combat[pose] ?? KAIRON_SKINS[0].combat.idle;
};

export const ALL_ARLEM_SKIN_COMBAT_URLS: string[] = ARLEM_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_EDACORN_SKIN_COMBAT_URLS: string[] = EDACORN_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_PERSEO_SKIN_COMBAT_URLS: string[] = PERSEO_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_PROMETEO_SKIN_COMBAT_URLS: string[] = PROMETEO_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_RAXXAR_SKIN_COMBAT_URLS: string[] = RAXXAR_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_PEPE_LOUX_SKIN_COMBAT_URLS: string[] = PEPE_LOUX_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_ROXANNE_SKIN_COMBAT_URLS: string[] = ROXANNE_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_BARLED_SKIN_COMBAT_URLS: string[] = BARLED_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);

export const ALL_KAIRON_SKIN_COMBAT_URLS: string[] = KAIRON_SKINS.flatMap((s) =>
  Object.values(s.combat).filter((v): v is string => Boolean(v))
);
