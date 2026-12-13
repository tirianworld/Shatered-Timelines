import { INITIAL_HEROES } from './heroesData';
import { MONGRAAL_CARD_IMAGES } from './mongraalCardArt';
import type { Hero, HeroSkill } from '../types/game';

export interface SkillTextSegment {
  text: string;
  tone?: 'normal' | 'gold' | 'cyan';
}

export type SkillIconKind = 'sword' | 'bow' | 'magic' | 'shield' | 'heal' | 'ultimate';

export interface SkillTierEntry {
  tier: 1 | 2 | 3;
  frameName: 'Bronce' | 'Plata' | 'Oro' | 'Definitivo';
  image?: string;
  title: string;
  description: string;
  effectBadge?: string;
  damagePercent: number;
  heal?: number;
}

export interface HeroSkillModalEntry {
  id: string;
  baseName: string;
  isUltimate: boolean;
  iconKind: SkillIconKind;
  tiers: SkillTierEntry[];
}

export interface SkillModalHeroInput {
  id: string;
  name: string;
  portrait?: string;
  heroClass?: string;
  skills?: HeroSkill[];
}

interface RawCombatSkillTier {
  image: string;
  damagePercent: number;
  heal?: number;
  title: string;
  description: string;
  effectBadge?: string;
}

interface RawCombatSkillDef {
  id: string;
  baseName: string;
  iconKind: SkillIconKind;
  tiers: [RawCombatSkillTier, RawCombatSkillTier, RawCombatSkillTier];
}

const cleanDescription = (raw: string): string =>
  raw
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u2600-\u27BF\s]*\[[^\]]+\]:\s*/u, '')
    .replace(/^MOVIMIENTO DEFINITIVO:\s*/i, '')
    .trim();

const COMBAT_SKILLS: Record<string, RawCombatSkillDef> = {
  // --- MAGORDITO ---
  rayo_necrotico: {
    id: 'rayo_necrotico',
    baseName: 'Rayo Voltaico',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/magordito_rayo_tier_1.webp',
        damagePercent: 119,
        title: 'Rayo Voltaico',
        description: 'Inflige un 119% de daño de Relámpago (+25% crítico) y aplica Ruptura DEF (-25%) durante 2 turnos.',
      },
      {
        image: '/assets/skills/magordito_rayo_tier_2.webp',
        damagePercent: 150,
        title: 'Rayo Voltaico II',
        description: 'Trueno doble que inflige un 150% de daño de Relámpago, aplica Ruptura DEF (-40%) durante 2 turnos y Parálisis (1 turno).',
      },
      {
        image: '/assets/skills/magordito_rayo_tier_3.webp',
        damagePercent: 200,
        title: 'Rayo Voltaico III',
        description: 'Cataclismo de trueno que inflige un 200% de daño, aplica Parálisis durante 2 turnos y Ruptura DEF (-60%) durante 3 turnos.',
      },
    ],
  },
  drenar_maldiciones: {
    id: 'drenar_maldiciones',
    baseName: 'Peste Tóxica',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/magordito_drenar_tier_1.webp',
        damagePercent: 104,
        heal: 10,
        title: 'Peste Tóxica',
        description: 'Inflige un 104% de daño de Veneno, restaura 10 PV, aplica toxina por 3 turnos e inhibe curaciones un 50%.',
      },
      {
        image: '/assets/skills/magordito_drenar_tier_2.webp',
        damagePercent: 123,
        heal: 18,
        title: 'Peste Tóxica II',
        description: 'Inflige un 123% de daño con doble carga de Veneno (3 turnos), restaura 18 PV e inhibe curaciones.',
      },
      {
        image: '/assets/skills/magordito_drenar_tier_3.webp',
        damagePercent: 157,
        heal: 30,
        title: 'Peste Tóxica III',
        description: 'Inflige un 157% de daño con Veneno x3 (4 turnos), anula curaciones, restaura 30 PV y aumenta el ATQ durante 2 turnos.',
      },
    ],
  },
  fortalecer_marioneta: {
    id: 'fortalecer_marioneta',
    baseName: 'Tajo Lacerante',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/magordito_marioneta_tier_1.webp',
        damagePercent: 116,
        title: 'Tajo Lacerante',
        description: 'Inflige un 116% de daño cortante, aplica Laceración (+15% daño recibido, 3 turnos) y aumenta el ATQ durante 2 turnos.',
      },
      {
        image: '/assets/skills/magordito_marioneta_tier_2.webp',
        damagePercent: 150,
        title: 'Tajo Lacerante II',
        description: 'Inflige un 150% de daño cortante con doble Laceración (+30% daño recibido, 3 turnos) y potencia el ATQ durante 2 turnos.',
      },
      {
        image: '/assets/skills/magordito_marioneta_tier_3.webp',
        damagePercent: 200,
        title: 'Tajo Lacerante III',
        description: 'Inflige un 200% de daño cortante, aplica Laceración x3 (+45% daño recibido, 4 turnos), Furia Crítica y Celeridad.',
      },
    ],
  },

  // --- EDACORN ---
  ataque_furtivo: {
    id: 'ataque_furtivo',
    baseName: 'Ataque Furtivo',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/edacorn_ataque_furtivo_tier_1.webp',
        damagePercent: 123,
        title: 'Ataque Furtivo',
        description: 'Estocada rápida con dagas gemelas que inflige un 123% de daño sobre puntos vitales.',
      },
      {
        image: '/assets/skills/edacorn_ataque_furtivo_tier_2.webp',
        damagePercent: 155,
        title: 'Danza de Dagas II',
        description: 'Combinación veloz que inflige un 155% de daño cortante y aplica Ruptura DEF (-30%) durante 2 turnos.',
      },
      {
        image: '/assets/skills/edacorn_ataque_furtivo_tier_3.webp',
        damagePercent: 210,
        title: 'Asalto Fantasmal III',
        description: 'Embestida esmeralda que inflige un 210% de daño con Crítico garantizado, Laceración y Ruptura DEF (3 turnos).',
      },
    ],
  },
  contraataque: {
    id: 'contraataque',
    baseName: 'Postura de Contraataque',
    iconKind: 'shield',
    tiers: [
      {
        image: '/assets/items/edacorn contra ataque.webp',
        damagePercent: 114,
        title: 'Postura de Contraataque',
        description: 'Adopta guardia defensiva. Si el enemigo ataca, responde con Contraataque inmediato (114% de daño) y aumenta el ATQ 1 turno.',
      },
      {
        image: '/assets/items/edacorn contra ataque tier 2.webp',
        damagePercent: 143,
        title: 'Reflejo Letal II',
        description: 'Parada perfecta que castiga al agresor con Contraataque potenciado (143% de daño) y aumenta el ATQ durante 2 turnos.',
      },
      {
        image: '/assets/items/edacorn contra ataque tier 3png.webp',
        damagePercent: 191,
        title: 'Castigo Espectral III',
        description: 'Contraataque fulminante (191% de daño) que aplica Aturdimiento (1 turno) y potencia el ATQ durante 3 turnos.',
      },
    ],
  },
  sigilo: {
    id: 'sigilo',
    baseName: 'Sigilo Esmeralda',
    iconKind: 'shield',
    tiers: [
      {
        image: '/assets/items/edacorn sigilo.webp',
        damagePercent: 104,
        title: 'Manto Esmeralda',
        description: 'Activa Sigilo y Evasión Absoluta: evita el 100% de los ataques enemigos durante 1 turno y otorga Celeridad.',
      },
      {
        image: '/assets/items/edacorn sigilo tier 2.webp',
        damagePercent: 123,
        heal: 15,
        title: 'Sigilo Fantasmal II',
        description: 'Inmune a golpes durante 1 turno mediante Sigilo, restaura 15 PV, otorga Celeridad y aumenta el ATQ (2 turnos).',
      },
      {
        image: '/assets/items/edacorn sigilo tier 3.webp',
        damagePercent: 152,
        heal: 25,
        title: 'Inmaterialidad Ancestral III',
        description: 'Evasión Absoluta de Sigilo, restaura 25 PV, otorga Celeridad y asegura Crítico en el siguiente ataque.',
      },
    ],
  },

  // --- ARLEM ---
  arlem_fuego: {
    id: 'arlem_fuego',
    baseName: 'Estocada de Rapier',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/arlem_estocada_tier_1.webp',
        damagePercent: 128,
        title: 'Estocada de Rapier',
        description: 'Precisa y elegante estocada con su fina ropera que inflige un 128% de daño perforante.',
      },
      {
        image: '/assets/skills/arlem_estocada_tier_2.webp',
        damagePercent: 167,
        title: 'Finta y Hendidura II',
        description: 'Finta engañosa seguida de una estocada (167% ATQ) que aplica Ruptura DEF (-25%) durante 2 turnos.',
      },
      {
        image: '/assets/skills/arlem_estocada_tier_3.webp',
        damagePercent: 229,
        title: 'Danza de Ropera III',
        description: 'Ráfaga virtuosa de estocadas (229% ATQ) con Crítico letal y Ruptura DEF x2 durante 3 turnos.',
      },
    ],
  },
  arlem_curacion: {
    id: 'arlem_curacion',
    baseName: 'Balada Serena',
    iconKind: 'heal',
    tiers: [
      {
        image: '/assets/skills/arlem_curacion_tier_1.webp',
        damagePercent: 0,
        heal: 45,
        title: 'Balada Serena',
        description: 'Toca una melodía calmante en su laúd restaurando 45 PV al instante.',
      },
      {
        image: '/assets/skills/arlem_curacion_tier_2.webp',
        damagePercent: 0,
        heal: 90,
        title: 'Canto del Manantial II',
        description: 'Acordes armoniosos que restauran 90 PV y aplican Purificación de efectos negativos y aflicciones.',
      },
      {
        image: '/assets/skills/arlem_curacion_tier_3.webp',
        damagePercent: 0,
        heal: 180,
        title: 'Réquiem del Renacer III',
        description: 'Solo virtuoso que restaura 180 PV, realiza Purificación total de aflicciones y otorga Celeridad (2 turnos).',
      },
    ],
  },
  arlem_rankup: {
    id: 'arlem_rankup',
    baseName: 'Inspiración Bárdica',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/arlem_inspiracion_tier_1.webp',
        damagePercent: 109,
        title: 'Inspiración Bárdica',
        description: 'Toca un arpegio afinado que sube +1 rango todas las cartas en mano y aumenta el ATQ durante 1 turno.',
      },
      {
        image: '/assets/skills/arlem_inspiracion_tier_2.webp',
        damagePercent: 138,
        title: 'Crescendo Virtuoso II',
        description: 'Melodía vibrante que sube +1 rango todas las cartas en mano y aumenta el ATQ un 25% durante 2 turnos.',
      },
      {
        image: '/assets/skills/arlem_inspiracion_tier_3.webp',
        damagePercent: 176,
        title: 'Sinfonía Heroica III',
        description: 'Acordes magistrales que elevan todas las cartas en mano al rango máximo (Oro) y otorgan +1 Orbe de Definitiva.',
      },
    ],
  },

  // --- PEPE LOUX ---
  pepe_ataque: {
    id: 'pepe_ataque',
    baseName: 'Hachazo de Combate',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/pepe_ataque_tier_1.webp',
        damagePercent: 128,
        title: 'Hachazo Hendiente',
        description: 'Golpe directo con el hacha pesada de Pepe Loux que inflige un 128% de daño cortante.',
      },
      {
        image: '/assets/skills/pepe_ataque_tier_2.webp',
        damagePercent: 167,
        title: 'Tajo de Hacha II',
        description: 'Hachazo vertical pesado (167% ATQ) que aplica Ruptura DEF (-30%) durante 2 turnos.',
      },
      {
        image: '/assets/skills/pepe_ataque_tier_3.webp',
        damagePercent: 234,
        title: 'Hendidura Devastadora III',
        description: 'Hachazo demoledor (234% ATQ) con Crítico garantizado, Laceración y Ruptura DEF durante 3 turnos.',
      },
    ],
  },
  pepe_remo: {
    id: 'pepe_remo',
    baseName: 'Golpe de Remo',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/pepe_remo_tier_1.webp',
        damagePercent: 121,
        title: 'Golpe de Remo',
        description: 'Estrella un remo macizo infligiendo un 121% de daño. Aplica Aturdimiento al enemigo 1 turno (Pepe también queda aturdido 1 turno).',
      },
      {
        image: '/assets/skills/pepe_remo_tier_2.webp',
        damagePercent: 157,
        title: 'Remazo de la Costa II',
        description: 'Inflige un 157% de daño, aplica Aturdimiento (1 turno) y Ruptura DEF (-30%) durante 2 turnos (Pepe queda aturdido 1 turno).',
      },
      {
        image: '/assets/skills/pepe_remo_tier_3.webp',
        damagePercent: 210,
        title: 'Impacto Naufragio III',
        description: 'Golpe brutal (210% ATQ) que aplica Aturdimiento al enemigo 2 turnos y Ruptura DEF (3 turnos). Pepe queda aturdido 1 turno.',
      },
    ],
  },
  pepe_escudo: {
    id: 'pepe_escudo',
    baseName: 'Baluarte de Pepe',
    iconKind: 'shield',
    tiers: [
      {
        image: '/assets/skills/pepe_escudo_tier_1.webp',
        damagePercent: 0,
        title: 'Guardia del Escudo',
        description: 'Alza su gran escudo obteniendo una Barrera de 50 PV y un 75% de resistencia al daño durante 1 turno.',
      },
      {
        image: '/assets/skills/pepe_escudo_tier_2.webp',
        damagePercent: 0,
        title: 'Muralla Inquebrantable II',
        description: 'Muro defensivo impenetrable: otorga una Barrera de 100 PV y un 80% de reducción de daño durante 1 turno.',
      },
      {
        image: '/assets/skills/pepe_escudo_tier_3.webp',
        damagePercent: 0,
        title: 'Fortaleza del Bastión III',
        description: 'Fortaleza andante: otorga una Barrera de 180 PV y un 90% de reducción de daño durante 1 turno.',
      },
    ],
  },

  // --- CHISPO DEEZ ---
  chispo_martillo: {
    id: 'chispo_martillo',
    baseName: 'Martillazo de Guerra',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/chispo_martillo_tier_1.webp',
        damagePercent: 138,
        title: 'Martillazo de Guerra',
        description: 'Descarga un brutal golpe con su pesado martillo de guerra infligiendo un 138% de daño del ATQ.',
      },
      {
        image: '/assets/skills/chispo_martillo_tier_2.webp',
        damagePercent: 186,
        title: 'Martillo Bendito II',
        description: 'Embiste con luz sagrada infligiendo un 186% del ATQ y aplicando Ruptura DEF durante 2 turnos.',
      },
      {
        image: '/assets/skills/chispo_martillo_tier_3.webp',
        damagePercent: 265,
        title: 'Maza Celestial III',
        description: 'Aplastamiento demoledor (265% ATQ) que aplica Aturdimiento durante 1 turno y Ruptura DEF durante 3 turnos.',
      },
    ],
  },
  chispo_luz_divina: {
    id: 'chispo_luz_divina',
    baseName: 'Luz Divina',
    iconKind: 'heal',
    tiers: [
      {
        image: '/assets/skills/chispo_rezo_tier_1.webp',
        damagePercent: 0,
        heal: 20,
        title: 'Luz Divina',
        description: 'Baña de luz a todo el grupo aumentando un 25% el ATQ y un 20% la Defensa durante 2 turnos, y sana 20 PV.',
      },
      {
        image: '/assets/skills/chispo_rezo_tier_2.webp',
        damagePercent: 0,
        heal: 45,
        title: 'Resplandor Celestial II',
        description: 'Otorga una Barrera de 70 PV, sana 45 PV, aumenta un 35% el ATQ y un 30% la Defensa, y concede Celeridad.',
      },
      {
        image: '/assets/skills/chispo_rezo_tier_3.webp',
        damagePercent: 0,
        heal: 90,
        title: 'Gloria del Paladín III',
        description: 'Barrera de 140 PV, sana 90 PV, aumenta un 50% el ATQ y la Defensa durante 3 turnos y realiza Purificación total.',
      },
    ],
  },
  chispo_castigo_divino: {
    id: 'chispo_castigo_divino',
    baseName: 'Castigo Divino',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/chispo_smite_tier_1.webp',
        damagePercent: 147,
        title: 'Castigo Divino',
        description: 'Descarga un castigo radiante (147% ATQ) y roba 1 orbe de definitiva para el equipo.',
      },
      {
        image: '/assets/skills/chispo_smite_tier_2.webp',
        damagePercent: 200,
        title: 'Castigo Divino II - Juicio',
        description: 'Rayo de fuego sagrado que inflige un 200% del ATQ, roba 1 orbe de definitiva y reduce el ATQ enemigo (2 turnos).',
      },
      {
        image: '/assets/skills/chispo_smite_tier_3.webp',
        damagePercent: 282,
        title: 'Castigo Divino III - Ira de los Dioses',
        description: 'Castigo supremo de 282% ATQ que roba 2 orbes de definitiva, drena el medidor rival y aplica Ceguera.',
      },
    ],
  },

  // --- GIOVANI VÁZQUEZ ---
  giovani_plumas: {
    id: 'giovani_plumas',
    baseName: 'Plumas Sombrías',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/giovani_plumas_tier_1.webp',
        damagePercent: 128,
        title: 'Plumas Sombrías',
        description: 'Lanza tres plumas afiladas imbuidas de magia oscura penetrante causando un 128% de daño del ATQ.',
      },
      {
        image: '/assets/skills/giovani_plumas_tier_2.webp',
        damagePercent: 169,
        title: 'Dardos de Ocaso II',
        description: 'Ráfaga perforante de 169% ATQ que aplica Ruptura DEF (-25%) durante 2 turnos.',
      },
      {
        image: '/assets/skills/giovani_plumas_tier_3.webp',
        damagePercent: 229,
        title: 'Tormenta de Plumaje Negro III',
        description: 'Lluvia torrencial de plumas (229% ATQ) que aplica Ruptura DEF x2 (3 turnos) con daño Crítico severo.',
      },
    ],
  },
  giovani_treta: {
    id: 'giovani_treta',
    baseName: 'Treta del Bribón',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/giovani_treta_tier_1.webp',
        damagePercent: 114,
        title: 'Escamoteo Sombrío',
        description: 'Inflige un 114% del ATQ, confunde al rival reduciendo su ATQ y aumenta tu ATQ un 20% durante 2 turnos.',
      },
      {
        image: '/assets/skills/giovani_treta_tier_2.webp',
        damagePercent: 143,
        heal: 20,
        title: 'Truco del Tahúr II',
        description: 'Inflige un 143% del ATQ, sana 20 PV, otorga Celeridad y reduce el ATQ enemigo durante 2 turnos.',
      },
      {
        image: '/assets/skills/giovani_treta_tier_3.webp',
        damagePercent: 193,
        title: 'Jaque de Sombras III',
        description: 'Jugada maestra (193% ATQ): confiere +1 orbe de definitiva, aplica Aturdimiento (1 turno) y garantiza golpe Crítico.',
      },
    ],
  },
  giovani_tomo: {
    id: 'giovani_tomo',
    baseName: 'Cántico del Tomo Violeta',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/giovani_tomo_tier_1.webp',
        damagePercent: 133,
        title: 'Llama Arcana Violeta',
        description: 'Lee un verso prohibido desatando una llamarada violeta profana equivalente a un 133% del ATQ.',
      },
      {
        image: '/assets/skills/giovani_tomo_tier_2.webp',
        damagePercent: 176,
        heal: 25,
        title: 'Pacto del Ocaso II',
        description: 'Fuego etéreo que inflige un 176% del ATQ al rival y restaura 25 PV a Giovani.',
      },
      {
        image: '/assets/skills/giovani_tomo_tier_3.webp',
        damagePercent: 241,
        heal: 50,
        title: 'Vórtice del Grimorio III',
        description: 'Desata runas ancestrales en un vórtice de 241% ATQ, drena 50 PV y activa Purificación.',
      },
    ],
  },

  // --- PROMETEO ---
  prometeo_fire_bolt: {
    id: 'prometeo_fire_bolt',
    baseName: 'Fire Bolt',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/prometeo_fire_bolt_tier_1.webp',
        damagePercent: 138,
        title: 'Fire Bolt',
        description: 'Dispara una saeta ígnea concentrada que inflige un 138% del ATQ y aplica Quemadura durante 2 turnos.',
      },
      {
        image: '/assets/skills/prometeo_fire_bolt_tier_2.webp',
        damagePercent: 191,
        title: 'Fire Bolt II - Saeta Abrasadora',
        description: 'Saeta ígnea penetrante que inflige un 191% del ATQ, aplica Quemadura x2 y Ruptura DEF durante 2 turnos.',
      },
      {
        image: '/assets/skills/prometeo_fire_bolt_tier_3.webp',
        damagePercent: 272,
        title: 'Fire Bolt III - Ráfaga de Ceniza',
        description: 'Impacto piromántico Crítico que inflige un 272% del ATQ, aplica Quemadura x3 y Ruptura DEF (3 turnos).',
      },
    ],
  },
  prometeo_espada_verde: {
    id: 'prometeo_espada_verde',
    baseName: 'Espada de Fuego Verde',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/prometeo_espada_verde_tier_1.webp',
        damagePercent: 147,
        title: 'Espada de Fuego Verde',
        description: 'Taja con llamas esmeralda infligiendo un 147% del ATQ y aplicando Hemorragia y Quemadura durante 2 turnos.',
      },
      {
        image: '/assets/skills/prometeo_espada_verde_tier_2.webp',
        damagePercent: 205,
        title: 'Espada Verde II - Tajo Sangriento',
        description: 'Canaliza magia de sangre causando un 205% del ATQ, Hemorragia doble (3 turnos) y Quemadura.',
      },
      {
        image: '/assets/skills/prometeo_espada_verde_tier_3.webp',
        damagePercent: 296,
        title: 'Espada Verde III - Rito de Sangre Esmeralda',
        description: 'Arco de fuego verde titánico (296% ATQ) que aplica Hemorragia x3 (4 turnos) y Quemadura x3.',
      },
    ],
  },
  prometeo_bola_fuego: {
    id: 'prometeo_bola_fuego',
    baseName: 'Bola de Fuego',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/prometeo_bola_fuego_tier_1.webp',
        damagePercent: 157,
        title: 'Bola de Fuego',
        description: 'Detona un orbe colosal de fuego primordial infligiendo un 157% del ATQ y aplicando Quemadura (2 turnos).',
      },
      {
        image: '/assets/skills/prometeo_bola_fuego_tier_2.webp',
        damagePercent: 224,
        title: 'Bola de Fuego II - Magma Ardiente',
        description: 'Estallido masivo de magma que inflige un 224% del ATQ y aplica Quemadura x2 (3 turnos) y Ceguera.',
      },
      {
        image: '/assets/skills/prometeo_bola_fuego_tier_3.webp',
        damagePercent: 315,
        title: 'Bola de Fuego III - Infierno Cataclísmico',
        description: 'Sol abrasador volcánico que inflige un 315% del ATQ, aplica Quemadura x3 (4 turnos), Ceguera y reduce el ATQ rival.',
      },
    ],
  },

  // --- PERSEO ---
  perseo_proyectil_hielo: {
    id: 'perseo_proyectil_hielo',
    baseName: 'Proyectiles de Hielo',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/perseo_proyectil_hielo_tier_1.webp',
        damagePercent: 138,
        title: 'Proyectiles de Hielo',
        description: 'Dispara proyectiles (138% ATQ), mete +1 Carga de Hielo (explotan a las 5 por 260% ATQ), aplica Escarcha y congela 1 orbe de definitiva.',
      },
      {
        image: '/assets/skills/perseo_proyectil_hielo_tier_2.webp',
        damagePercent: 191,
        title: 'Proyectiles de Hielo II - Lluvia Glacial',
        description: 'Lluvia de 3 proyectiles gélidos (191% ATQ), mete +2 Cargas de Hielo (explotan a las 5 por 260% ATQ), congela 1 orbe de ulti y rompe la Defensa.',
      },
      {
        image: '/assets/skills/perseo_proyectil_hielo_tier_3.webp',
        damagePercent: 272,
        title: 'Proyectiles de Hielo III - Salva del Cero Absoluto',
        description: 'Andanada de 5 lanzas heladas (272% ATQ), mete +3 Cargas de Hielo (explotan a las 5 por 260% ATQ) y congela 2 orbes de definitiva durante 3 turnos.',
      },
    ],
  },
  perseo_espada_hielo: {
    id: 'perseo_espada_hielo',
    baseName: 'Espada de Hielo',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/perseo_espada_hielo_tier_1.webp',
        damagePercent: 147,
        title: 'Espada de Hielo',
        description: 'Crea una espada de hielo y taja al objetivo (147% ATQ), mete +1 Carga de Hielo (explotan a las 5 por 260% ATQ), Hemorragia y Escarcha.',
      },
      {
        image: '/assets/skills/perseo_espada_hielo_tier_2.webp',
        damagePercent: 205,
        title: 'Espada de Hielo II - Tajo Criogénico',
        description: 'Tajo implacable (205% ATQ), mete +2 Cargas de Hielo (explotan a las 5 por 260% ATQ), Escarcha y Hemorragia doble (3 turnos).',
      },
      {
        image: '/assets/skills/perseo_espada_hielo_tier_3.webp',
        damagePercent: 296,
        title: 'Espada de Hielo III - Mandoble del Glaciar Eterno',
        description: 'Ejecuta 6 tajos glaciales (296% ATQ), mete +2 Cargas de Hielo (explotan a las 5 por 260% ATQ), Hemorragia Crítica y Escarcha.',
      },
    ],
  },
  perseo_bola_hielo: {
    id: 'perseo_bola_hielo',
    baseName: 'Bola de Hielo',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/perseo_bola_hielo_tier_1.webp',
        damagePercent: 157,
        title: 'Bola de Hielo',
        description: 'Inflige 157% ATQ, mete +2 Cargas de Hielo (explotan a las 5 por 260% ATQ), congela 1 orbe de ulti y otorga Cristal Glacial (0 daño próximo turno).',
      },
      {
        image: '/assets/skills/perseo_bola_hielo_tier_2.webp',
        damagePercent: 224,
        title: 'Bola de Hielo II - Núcleo Permafrost',
        description: 'Inflige 224% ATQ, mete +2 Cargas de Hielo (explotan a las 5 por 260% ATQ), congela 2 orbes de ulti y activa Cristal Glacial (0 daño próximo turno).',
      },
      {
        image: '/assets/skills/perseo_bola_hielo_tier_3.webp',
        damagePercent: 315,
        title: 'Bola de Hielo III - Nova de Hielo Absoluto',
        description: 'Inflige 315% ATQ, mete +3 Cargas de Hielo (explotan a las 5 por 260% ATQ), congela 2 orbes de ulti (3 turnos) y vuelve inmune a Perseo.',
      },
    ],
  },

  // --- KAIRON ---
  kairon_tiro_doble: {
    id: 'kairon_tiro_doble',
    baseName: 'Tiro Doble',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/kairon_tiro_doble_tier_1.webp',
        damagePercent: 138,
        title: 'Tiro Doble',
        description: 'Dos tiros rápidos con sus pistolas duales que infligen un 138% del ATQ perforante y aplican Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/kairon_tiro_doble_tier_2.webp',
        damagePercent: 195,
        title: 'Tiro Doble II - Cadencia Mortal',
        description: 'Dos impactos en puntos vitales (195% ATQ) que aplican Ruptura DEF y Hemorragia doble (3 turnos).',
      },
      {
        image: '/assets/skills/kairon_tiro_doble_tier_3.webp',
        damagePercent: 282,
        title: 'Tiro Doble III - Balas Fantasma',
        description: 'Proyectiles hipersónicos (282% ATQ) que aplican Ruptura DEF (3 turnos), Hemorragia x3 y Aturdimiento (1 turno).',
      },
    ],
  },
  kairon_disparo_dual: {
    id: 'kairon_disparo_dual',
    baseName: 'Disparo Dual',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/kairon_disparo_dual_tier_1.webp',
        damagePercent: 152,
        title: 'Disparo Dual',
        description: 'Dispara ambas pistolas al unísono infligiendo un 152% del ATQ y aplicando Quemadura por pólvora (2 turnos).',
      },
      {
        image: '/assets/skills/kairon_disparo_dual_tier_2.webp',
        damagePercent: 215,
        title: 'Disparo Dual II - Descarga de Pólvora',
        description: 'Descarga simultánea a quemarropa (215% ATQ) que aplica Ceguera (2 turnos) y Quemadura x2 (3 turnos).',
      },
      {
        image: '/assets/skills/kairon_disparo_dual_tier_3.webp',
        damagePercent: 311,
        title: 'Disparo Dual III - Tempestad de Plomo',
        description: 'Doble fogonazo devastador (311% ATQ) que aplica Quemadura x3 (4 turnos), Ceguera y reduce el ATQ rival.',
      },
    ],
  },
  kairon_espadazo_largo: {
    id: 'kairon_espadazo_largo',
    baseName: 'Espadazo de Acero',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/kairon_espadazo_largo_tier_1.webp',
        damagePercent: 162,
        title: 'Espadazo de Acero',
        description: 'Desenvaina su espada larga y propina un mandoble en arco cortante (162% ATQ) aplicando Laceración.',
      },
      {
        image: '/assets/skills/kairon_espadazo_largo_tier_2.webp',
        damagePercent: 234,
        title: 'Espadazo de Acero II - Hendidura Voraz',
        description: 'Espadazo descendente (234% ATQ) que aplica Hemorragia x2, Laceración x2 y Ruptura DEF.',
      },
      {
        image: '/assets/skills/kairon_espadazo_largo_tier_3.webp',
        damagePercent: 337,
        title: 'Espadazo de Acero III - Juicio del Acero Glacial',
        description: 'Mandoble con estela astral (337% ATQ) que aplica Hemorragia x3, Laceración x3, Ruptura DEF y Aturdimiento.',
      },
    ],
  },

  // --- MONGRAAL ---
  mongraal_tiro_normal: {
    id: 'mongraal_tiro_normal',
    baseName: 'Tiro Normal',
    iconKind: 'bow',
    tiers: [
      {
        image: MONGRAAL_CARD_IMAGES.tiro_normal_t1,
        damagePercent: 148,
        title: 'Tiro Normal',
        description: 'Dispara un proyectil de gran calibre con su pistola pesada causando un 148% del ATQ perforante.',
      },
      {
        image: MONGRAAL_CARD_IMAGES.tiro_normal_t2,
        damagePercent: 212,
        title: 'Tiro Normal II - Plomo Caliente',
        description: 'Disparo de alta presión (212% ATQ) que abrasa al objetivo aplicando Quemadura durante 2 turnos.',
      },
      {
        image: MONGRAAL_CARD_IMAGES.tiro_normal_t3,
        damagePercent: 305,
        title: 'Tiro Normal III - Bala Blindada',
        description: 'Proyectil macizo a máxima velocidad (305% ATQ) que aplica Ruptura DEF (2 turnos) y Quemadura x2 (3 turnos).',
      },
    ],
  },
  mongraal_cargar_y_disparar: {
    id: 'mongraal_cargar_y_disparar',
    baseName: 'Cargar y Disparar',
    iconKind: 'bow',
    tiers: [
      {
        image: MONGRAAL_CARD_IMAGES.cargar_y_disparar_t1,
        damagePercent: 176,
        title: 'Cargar y Disparar',
        description: 'Recarga el tambor pesado aumentando el ATQ (2 turnos) y descarga un cañonazo (176% ATQ) con Ruptura DEF.',
      },
      {
        image: MONGRAAL_CARD_IMAGES.cargar_y_disparar_t2,
        damagePercent: 248,
        title: 'Cargar y Disparar II - Tambor Reforzado',
        description: 'Carga balas reforzadas (+ATQ x2, 3 turnos) y dispara un impacto de 248% ATQ con Ruptura DEF x2 y Quemadura.',
      },
      {
        image: MONGRAAL_CARD_IMAGES.cargar_y_disparar_t3,
        damagePercent: 342,
        title: 'Cargar y Disparar III - Cañonazo Infernal',
        description: 'Recarga extrema (+ATQ x3, 3 turnos) y disparo brutal (342% ATQ) con Ruptura DEF x2 (3 turnos) y Aturdimiento.',
      },
    ],
  },

  // --- RAGNAVALDR ---
  ragnavaldr_doble_lanza: {
    id: 'ragnavaldr_doble_lanza',
    baseName: 'Estocada de Lanzas Gemelas',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/ragnavaldr_doble_lanza_tier_1.webp',
        damagePercent: 147,
        title: 'Estocada de Lanzas I',
        description: 'Embestida frontal salvaje clavando ambas lanzas (147% ATQ) y aplicando Hemorragia durante 2 turnos.',
      },
      {
        image: '/assets/skills/ragnavaldr_doble_lanza_tier_2.webp',
        damagePercent: 210,
        title: 'Estocada de Lanzas II - Furia de Sílex',
        description: 'Empalamiento voraz (210% ATQ) que atraviesa armaduras aplicando Hemorragia x2 (3 turnos) y Ruptura DEF.',
      },
      {
        image: '/assets/skills/ragnavaldr_doble_lanza_tier_3.webp',
        damagePercent: 320,
        title: 'Estocada de Lanzas III - Masacre Bárbara',
        description: 'Salto devastador clavando las dos lanzas (320% ATQ) con Hemorragia x3, Laceración x2 y Ruptura DEF (3 turnos).',
      },
    ],
  },
  ragnavaldr_furia: {
    id: 'ragnavaldr_furia',
    baseName: 'Furia Druídica Primordial',
    iconKind: 'shield',
    tiers: [
      {
        image: '/assets/skills/ragnavaldr_furia_tier_1.webp',
        damagePercent: 0,
        title: 'Furia Druídica I - Rugido Primitivo',
        description: 'Entra en furia salvaje otorgando +20% de ATQ y +15% de resistencia a todos los héroes durante 2 turnos.',
      },
      {
        image: '/assets/skills/ragnavaldr_furia_tier_2.webp',
        damagePercent: 0,
        title: 'Furia Druídica II - Sangre de los Antiguos',
        description: 'Potencia el frenesí otorgando +35% de ATQ y +25% de resistencia a todos los héroes durante 2 turnos.',
      },
      {
        image: '/assets/skills/ragnavaldr_furia_tier_3.webp',
        damagePercent: 0,
        title: 'Furia Druídica III - Avatar del Páramo',
        description: 'Rugido apocalíptico que otorga +50% de ATQ y +35% de resistencia a todos los héroes durante 3 turnos.',
      },
    ],
  },
  ragnavaldr_cuchillo_hielo: {
    id: 'ragnavaldr_cuchillo_hielo',
    baseName: 'Cuchillo de Hielo',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/ragnavaldr_cuchillo_hielo_tier_1.webp',
        damagePercent: 152,
        title: 'Cuchillo de Hielo I - Filo Glacial',
        description: 'Conjura un afilado cuchillo de hielo desde el cielo que cae en picado e inflige un 152% del ATQ gélido.',
      },
      {
        image: '/assets/skills/ragnavaldr_cuchillo_hielo_tier_2.webp',
        damagePercent: 217,
        title: 'Cuchillo de Hielo II - Congelación Rápida',
        description: 'Estalactita gélida (217% ATQ) que aplica Congelación al enemigo haciéndole perder 1 turno.',
      },
      {
        image: '/assets/skills/ragnavaldr_cuchillo_hielo_tier_3.webp',
        damagePercent: 315,
        title: 'Cuchillo de Hielo III - Cero Absoluto',
        description: 'Daga glacial titánica (315% ATQ) que sepulta al rival en Congelación haciéndole perder 2 turnos.',
      },
    ],
  },

  // --- ROXANNE ---
  roxanne_inspiracion: {
    id: 'roxanne_inspiracion',
    baseName: 'Inspiración Bárdica',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/roxanne_inspiracion_tier_1.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica I',
        description: 'Tañe su lira dorada y sube +1 rango a 1 carta de la mano al seleccionarla.',
      },
      {
        image: '/assets/skills/roxanne_inspiracion_tier_2.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica II - Crescendo Armónico',
        description: 'Acorde vibrante de lira que sube +1 rango a 2 cartas de la mano al seleccionarla.',
      },
      {
        image: '/assets/skills/roxanne_inspiracion_tier_3.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica III - Sinfonía Virtuosa',
        description: 'Estallido de notas rosadas que sube +1 rango a 4 cartas (toda la mano).',
      },
    ],
  },
  roxanne_velada: {
    id: 'roxanne_velada',
    baseName: 'Velada Encantadora',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/roxanne_velada_tier_1.webp',
        damagePercent: 114,
        title: 'Velada Encantadora I',
        description: 'Inflige 114% ATQ y aplica Encanto durante 1 turno: cuando el enemigo intente atacar, ¡se atacará a sí mismo!',
      },
      {
        image: '/assets/skills/roxanne_velada_tier_2.webp',
        damagePercent: 143,
        title: 'Velada Encantadora II - Fascinación Hipnótica',
        description: 'Inflige 143% ATQ y aplica Encanto 1 turno: al autolesionarse recibe un 10% extra de su propio ATQ.',
      },
      {
        image: '/assets/skills/roxanne_velada_tier_3.webp',
        damagePercent: 186,
        title: 'Velada Encantadora III - Trance Fatal',
        description: 'Inflige 186% ATQ y cautiva con Encanto durante 2 turnos completos con 10% de daño extra en cada autolesión.',
      },
    ],
  },
  roxanne_estocada: {
    id: 'roxanne_estocada',
    baseName: 'Estocada Sonora',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/roxanne_estocada_tier_1.webp',
        damagePercent: 143,
        title: 'Estocada Sonora I',
        description: 'Estocada precisa de rapier envuelta en espirales sónicas (143% ATQ) que aplica Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/roxanne_estocada_tier_2.webp',
        damagePercent: 200,
        title: 'Estocada Sonora II - Duelo Virtuoso',
        description: 'Envite de rapier que inflige un 200% del ATQ, aplica Ruptura DEF (-30%) y Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/roxanne_estocada_tier_3.webp',
        damagePercent: 291,
        title: 'Estocada Sonora III - Danza de Rapier',
        description: 'Ráfaga de fintas y estocadas (291% ATQ) que aplica Ruptura DEF (-50%) y Laceración x2 (3 turnos).',
      },
    ],
  },

  // --- BARLED ---
  barled_inspiracion: {
    id: 'barled_inspiracion',
    baseName: 'Inspiración Bárdica',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/barled_inspiracion_tier_1.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica I',
        description: 'Barled rasguea su Oud árabe y sube +1 rango a 1 carta de la mano al seleccionarla.',
      },
      {
        image: '/assets/skills/barled_inspiracion_tier_2.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica II - Maqam Resonante',
        description: 'Melodía envolvente del Oud que sube +1 rango a 2 cartas de la mano al seleccionarla.',
      },
      {
        image: '/assets/skills/barled_inspiracion_tier_3.webp',
        damagePercent: 0,
        title: 'Inspiración Bárdica III - Virtuoso del Oud',
        description: 'Clímax musical que sube +1 rango a 4 cartas de la mano (toda la mano).',
      },
    ],
  },
  barled_fuego_feerico: {
    id: 'barled_fuego_feerico',
    baseName: 'Fuego Feérico',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/barled_fuego_feerico_tier_1.webp',
        damagePercent: 119,
        title: 'Fuego Feérico I',
        description: 'Lanza destellos a todos los enemigos (119% ATQ) aplicando Fuego Feérico: reciben +15% más de daño durante 2 turnos.',
      },
      {
        image: '/assets/skills/barled_fuego_feerico_tier_2.webp',
        damagePercent: 152,
        title: 'Fuego Feérico II - Resplandor Arcano',
        description: 'Fuego feérico violeta en área (152% ATQ) que hace recibir +20% más de daño durante 2 turnos.',
      },
      {
        image: '/assets/skills/barled_fuego_feerico_tier_3.webp',
        damagePercent: 195,
        title: 'Fuego Feérico III - Supernova Feérica',
        description: 'Estallido deslumbrante sobre todos los enemigos (195% ATQ): reciben +25% más de daño durante 3 turnos.',
      },
    ],
  },
  barled_curacion: {
    id: 'barled_curacion',
    baseName: 'Curación en Masa',
    iconKind: 'heal',
    tiers: [
      {
        image: '/assets/skills/barled_curacion_tier_1.webp',
        damagePercent: 0,
        heal: 45,
        title: 'Curación en Masa I',
        description: 'Acordes curativos del Oud que restauran 45 PV al instante.',
      },
      {
        image: '/assets/skills/barled_curacion_tier_2.webp',
        damagePercent: 0,
        heal: 90,
        title: 'Curación en Masa II - Coro Vital',
        description: 'Melodía en masa que restaura 90 PV y realiza Purificación de efectos negativos y aflicciones.',
      },
      {
        image: '/assets/skills/barled_curacion_tier_3.webp',
        damagePercent: 0,
        heal: 180,
        title: 'Curación en Masa III - Sinfonía del Renacer',
        description: 'Gran solo de Oud que restaura 180 PV, aplica Purificación total y otorga Celeridad (2 turnos).',
      },
    ],
  },

  // --- MIDAS NIÑA ---
  midas_toque_dorado: {
    id: 'midas_toque_dorado',
    baseName: 'Toque Dorado',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/midas_nina_toque_tier_1.webp',
        damagePercent: 120,
        title: 'Toque Dorado I',
        description: 'Toca al rival convirtiéndolo en oro sólido (120% ATQ) y aplicando Parálisis durante 1 turno.',
      },
      {
        image: '/assets/skills/midas_nina_toque_tier_2.webp',
        damagePercent: 165,
        title: 'Toque Dorado II - Estatua Áurea',
        description: 'Palma consagrada en oro (165% ATQ) que aplica Parálisis (1 turno) y Ruptura DEF (2 turnos).',
      },
      {
        image: '/assets/skills/midas_nina_toque_tier_3.webp',
        damagePercent: 225,
        title: 'Toque Dorado III - Decreto de Oro Eterno',
        description: 'Sellado dorado total (225% ATQ) que aplica Parálisis durante 2 turnos y Ruptura DEF x2.',
      },
    ],
  },
  midas_polvo_dorado: {
    id: 'midas_polvo_dorado',
    baseName: 'Polvo Dorado',
    iconKind: 'heal',
    tiers: [
      {
        image: '/assets/skills/midas_nina_polvo_tier_1.webp',
        damagePercent: 0,
        heal: 15,
        title: 'Polvo Dorado I',
        description: 'Libera polvo áureo sagrado que realiza Purificación eliminando 1 efecto negativo y sana 15 PV.',
      },
      {
        image: '/assets/skills/midas_nina_polvo_tier_2.webp',
        damagePercent: 0,
        heal: 30,
        title: 'Polvo Dorado II - Brisa Áurea',
        description: 'Nube purificadora de oro que elimina hasta 3 efectos negativos y restaura 30 PV.',
      },
      {
        image: '/assets/skills/midas_nina_polvo_tier_3.webp',
        damagePercent: 0,
        heal: 55,
        title: 'Polvo Dorado III - Tormenta Purificadora',
        description: 'Torbellino sagrado que elimina hasta 5 efectos negativos mediante Purificación y restaura 55 PV.',
      },
    ],
  },
  midas_espada_aurea: {
    id: 'midas_espada_aurea',
    baseName: 'Espada Áurea',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/midas_nina_espada_tier_1.webp',
        damagePercent: 155,
        title: 'Espada Áurea I',
        description: 'Crea una espada dorada y embiste a melé infligiendo un 155% de daño cortante.',
      },
      {
        image: '/assets/skills/midas_nina_espada_tier_2.webp',
        damagePercent: 225,
        title: 'Espada Áurea II - Tajo Real',
        description: 'Estocada doble con hoja áurea que inflige un 225% del ATQ y aplica Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/midas_nina_espada_tier_3.webp',
        damagePercent: 335,
        title: 'Espada Áurea III - Juicio de la Reina',
        description: 'Desata tajos de oro divino (335% ATQ) aplicando Hemorragia x2 durante 3 turnos.',
      },
    ],
  },

  // --- RAXXAR ---
  raxxar_espada: {
    id: 'raxxar_espada',
    baseName: 'Tajo de Espada Rúnica',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/raxxar_espada_tier_1.webp',
        damagePercent: 152,
        title: 'Tajo Rúnico I',
        description: 'Embiste con su espadón de runas sangrientas infligiendo un 152% del ATQ y aplicando Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/raxxar_espada_tier_2.webp',
        damagePercent: 219,
        title: 'Tajo Rúnico II - Hendidura Carmesí',
        description: 'Arco carmesí (219% ATQ) que aplica Hemorragia x2 y Ruptura DEF durante 2 turnos.',
      },
      {
        image: '/assets/skills/raxxar_espada_tier_3.webp',
        damagePercent: 320,
        title: 'Tajo Rúnico III - Guadaña de Sangre',
        description: 'Tajo devastador (320% ATQ) que aplica Laceración x2 y Ruptura DEF x2 durante 3 turnos.',
      },
    ],
  },
  raxxar_escudo: {
    id: 'raxxar_escudo',
    baseName: 'Escudo Antidisturbios Rúnico',
    iconKind: 'shield',
    tiers: [
      {
        image: '/assets/skills/raxxar_escudo_tier_1.webp',
        damagePercent: 0,
        title: 'Escudo Antidisturbios I',
        description: 'Transforma su espada en un pesado escudo: otorga Barrera de 70 PV y 75% de reducción de daño durante 1 turno.',
      },
      {
        image: '/assets/skills/raxxar_escudo_tier_2.webp',
        damagePercent: 0,
        title: 'Escudo Antidisturbios II - Muro Carmesí',
        description: 'Otorga una Barrera de 140 PV, 80% de reducción de daño y realiza Purificación de efectos negativos.',
      },
      {
        image: '/assets/skills/raxxar_escudo_tier_3.webp',
        damagePercent: 0,
        title: 'Escudo Antidisturbios III - Égida Inexpugnable',
        description: 'Otorga una Barrera de 240 PV, 90% de reducción de daño (2 turnos), Purificación total y +ATQ x2.',
      },
    ],
  },
  raxxar_lanza: {
    id: 'raxxar_lanza',
    baseName: 'Lanza de Magia Sangrienta',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/raxxar_lanza_tier_1.webp',
        damagePercent: 162,
        title: 'Lanza Sangrienta I',
        description: 'La espada adopta forma de lanza sangrienta e impacta a distancia (162% ATQ) aplicando Hemorragia (2 turnos).',
      },
      {
        image: '/assets/skills/raxxar_lanza_tier_2.webp',
        damagePercent: 239,
        title: 'Lanza Sangrienta II - Venablo Carmesí',
        description: 'Lanza arrojadiza en espiral (239% ATQ) que aplica Hemorragia x2 (3 turnos) y Ruptura DEF.',
      },
      {
        image: '/assets/skills/raxxar_lanza_tier_3.webp',
        damagePercent: 354,
        title: 'Lanza Sangrienta III - Juicio Escarlata',
        description: 'Proyectil carmesí devastador (354% ATQ) que aplica Laceración, Ruptura DEF x2 y Aturdimiento (1 turno).',
      },
    ],
  },

  // --- SMURPH DRACO ---
  smurph_aterrizaje_heroico: {
    id: 'smurph_aterrizaje_heroico',
    baseName: 'Vuelo y Aterrizaje Heroico',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/smurph_aterrizaje_heroico_tier_1.webp',
        damagePercent: 176,
        title: 'Vuelo y Aterrizaje Heroico',
        description: 'Se eleva haciéndose invisible 1 turno (inmune a daño) y cae en picado infligiendo un 176% del ATQ con Aturdimiento.',
      },
      {
        image: '/assets/skills/smurph_aterrizaje_heroico_tier_2.webp',
        damagePercent: 263,
        title: 'Aterrizaje Heroico II - Impacto Sísmico',
        description: 'Ascenso invisible a las nubes y caída demoledora (263% ATQ) que aplica Ruptura DEF y Aturdimiento.',
      },
      {
        image: '/assets/skills/smurph_aterrizaje_heroico_tier_3.webp',
        damagePercent: 385,
        title: 'Aterrizaje Heroico III - Colapso Dracónico',
        description: 'Despegue invisible inmune a daño y caída meteórica (385% ATQ) con Aturdimiento (2 turnos) y Ruptura DEF x2.',
      },
    ],
  },
  smurph_bolas_fuego: {
    id: 'smurph_bolas_fuego',
    baseName: 'Bolas de Fuego Dracónicas',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/smurph_bolas_fuego_tier_1.webp',
        damagePercent: 152,
        title: 'Bolas de Fuego Dracónicas',
        description: 'Dispara múltiples esferas de fuego dracónico infligiendo un 152% del ATQ y aplicando Quemadura (2 turnos).',
      },
      {
        image: '/assets/skills/smurph_bolas_fuego_tier_2.webp',
        damagePercent: 219,
        title: 'Bolas de Fuego II - Ráfaga Ígnea',
        description: 'Andanada de meteoros ígneos (219% ATQ) que aplica Quemadura x2 (3 turnos) y reduce el ATQ rival.',
      },
      {
        image: '/assets/skills/smurph_bolas_fuego_tier_3.webp',
        damagePercent: 311,
        title: 'Bolas de Fuego III - Tormenta Piromántica',
        description: 'Bombardeo de orbes solares dracónicos (311% ATQ) con Quemadura x3 (4 turnos) y Ruptura DEF x2.',
      },
    ],
  },
  smurph_aliento_rayo: {
    id: 'smurph_aliento_rayo',
    baseName: 'Aliento de Rayo Dracónico',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/smurph_aliento_rayo_tier_1.webp',
        damagePercent: 162,
        title: 'Aliento de Rayo',
        description: 'Exhala un rayo eléctrico continuo de alta potencia causando un 162% del ATQ y electrificando al objetivo.',
      },
      {
        image: '/assets/skills/smurph_aliento_rayo_tier_2.webp',
        damagePercent: 239,
        title: 'Aliento de Rayo II - Descarga Voltaica',
        description: 'Haz de plasma eléctrico (239% ATQ) que aplica Parálisis (1 turno) y Ruptura DEF (2 turnos).',
      },
      {
        image: '/assets/skills/smurph_aliento_rayo_tier_3.webp',
        damagePercent: 337,
        title: 'Aliento de Rayo III - Tormenta de Relámpagos',
        description: 'Emisión atronadora de relámpagos (337% ATQ) que aplica Aturdimiento (2 turnos) y Ruptura DEF x2.',
      },
    ],
  },

  // --- STARIAX ---
  stariax_dagas_dobles: {
    id: 'stariax_dagas_dobles',
    baseName: 'Dagas Dobles',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/stariax_dagas_dobles_tier_1.webp',
        damagePercent: 145,
        title: 'Dagas Dobles I',
        description: 'Doble corte agresivo con sus dagas (145% ATQ). Tiene un 50% de probabilidad de aplicar Ruptura DEF durante 2 turnos.',
      },
      {
        image: '/assets/skills/stariax_dagas_dobles_tier_2.webp',
        damagePercent: 205,
        title: 'Dagas Dobles II - Tajo Cruzado',
        description: 'Ráfaga cruzada letal (205% ATQ) con un 70% de probabilidad de aplicar Ruptura DEF II durante 2 turnos.',
      },
      {
        image: '/assets/skills/stariax_dagas_dobles_tier_3.webp',
        damagePercent: 295,
        title: 'Dagas Dobles III - Frenesí Carmesí',
        description: 'Asalto brutal de dagas gemelas (295% ATQ) que aplica Ruptura DEF II (90%, garantizado en Crítico) durante 3 turnos.',
      },
    ],
  },
  stariax_pirueta: {
    id: 'stariax_pirueta',
    baseName: 'Pirueta Perforante',
    iconKind: 'sword',
    tiers: [
      {
        image: '/assets/skills/stariax_pirueta_tier_1.webp',
        damagePercent: 155,
        title: 'Pirueta Perforante I',
        description: 'Ejecuta una pirueta acrobática y ataca con ambas dagas (155% ATQ) con Ignora Defensa sobre el objetivo.',
      },
      {
        image: '/assets/skills/stariax_pirueta_tier_2.webp',
        damagePercent: 220,
        title: 'Pirueta Perforante II - Espiral Letal',
        description: 'Pirueta veloz en el aire (220% ATQ) con Ignora Defensa completo y Hemorragia durante 2 turnos.',
      },
      {
        image: '/assets/skills/stariax_pirueta_tier_3.webp',
        damagePercent: 315,
        title: 'Pirueta Perforante III - Ciclón del Abismo',
        description: 'Pirueta fulminante imparable (315% ATQ) con Ignora Defensa total y Hemorragia x2 durante 3 turnos.',
      },
    ],
  },
  stariax_escupitajo: {
    id: 'stariax_escupitajo',
    baseName: 'Escupitajo',
    iconKind: 'bow',
    tiers: [
      {
        image: '/assets/skills/stariax_escupitajo_tier_1.webp',
        damagePercent: 65,
        title: 'Escupitajo I',
        description: 'Escupe directamente al enemigo (65% ATQ), desconcentrándolo con Baja Defensa durante 1 turno.',
      },
      {
        image: '/assets/skills/stariax_escupitajo_tier_2.webp',
        damagePercent: 95,
        title: 'Escupitajo II - Escupitajo Certero',
        description: 'Escupitajo directo al rostro (95% ATQ) que desmoraliza al rival y aplica Baja Defensa II durante 3 turnos.',
      },
      {
        image: '/assets/skills/stariax_escupitajo_tier_3.webp',
        damagePercent: 130,
        title: 'Escupitajo III - Ráfaga Desafiante',
        description: 'Escupitajo fulminante de pura insolencia (130% ATQ) que aplica Baja Defensa III durante 4 turnos.',
      },
    ],
  },
  lymeir_saeta_farol: {
    id: 'lymeir_saeta_farol',
    baseName: 'Saeta del Farol',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/lymeir_saeta_farol_tier_1.webp',
        damagePercent: 145,
        title: 'Saeta del Farol I',
        description: 'Dispara saetas de energía cian desde su varita tallada causando un 145% del ATQ de fuerza arcana.',
      },
      {
        image: '/assets/skills/lymeir_saeta_farol_tier_2.webp',
        damagePercent: 205,
        title: 'Saeta del Farol II - Descarga Cian',
        description: 'Ráfaga concentrada de rayos arcanos (205% ATQ) que perfora escudos y aplica Ruptura DEF durante 2 turnos.',
      },
      {
        image: '/assets/skills/lymeir_saeta_farol_tier_3.webp',
        damagePercent: 295,
        title: 'Saeta del Farol III - Haz Astral',
        description: 'Salva devastadora de proyectiles cian (295% ATQ) con Ruptura DEF II y Reducción ATQ durante 2 turnos.',
      },
    ],
  },
  lymeir_grimorio_tricolor: {
    id: 'lymeir_grimorio_tricolor',
    baseName: 'Grimorio de Tres Gemas',
    iconKind: 'magic',
    tiers: [
      {
        image: '/assets/skills/lymeir_grimorio_tricolor_tier_1.webp',
        damagePercent: 155,
        title: 'Grimorio de Tres Gemas I',
        description: 'Desata runas esmeralda, ámbar y cian del grimorio causando un 155% del ATQ y reduciendo el ATQ rival 2 turnos.',
      },
      {
        image: '/assets/skills/lymeir_grimorio_tricolor_tier_2.webp',
        damagePercent: 225,
        title: 'Grimorio de Tres Gemas II - Sello Tríade',
        description: 'Vórtice de runas triples (225% ATQ) que aplica Ruptura DEF y Reducción ATQ durante 2 turnos.',
      },
      {
        image: '/assets/skills/lymeir_grimorio_tricolor_tier_3.webp',
        damagePercent: 320,
        title: 'Grimorio de Tres Gemas III - Códice Arcano',
        description: 'Invocación suprema del tomo sellado (320% ATQ) que aplica Ruptura DEF x2, Reducción ATQ y Aturdimiento (1T).',
      },
    ],
  },
  lymeir_luz_vigilante: {
    id: 'lymeir_luz_vigilante',
    baseName: 'Luz del Farol Vigilante',
    iconKind: 'heal',
    tiers: [
      {
        image: '/assets/skills/lymeir_luz_vigilante_tier_1.webp',
        damagePercent: 0,
        heal: 50,
        title: 'Luz del Farol Vigilante I',
        description: 'Alza el farol áureo restaurando 50 PV al instante y purificando 1 desventaja activa.',
      },
      {
        image: '/assets/skills/lymeir_luz_vigilante_tier_2.webp',
        damagePercent: 0,
        heal: 100,
        title: 'Luz del Farol Vigilante II - Llama Pura',
        description: 'Resplandor dorado que restaura 100 PV, purifica todas las desventajas y otorga +25% ATQ (2T).',
      },
      {
        image: '/assets/skills/lymeir_luz_vigilante_tier_3.webp',
        damagePercent: 0,
        heal: 190,
        title: 'Luz del Farol Vigilante III - Faro Astral',
        description: 'Faro dorado supremo que restaura 190 PV, purifica todas las desventajas y otorga +45% ATQ y Celeridad (2T).',
      },
    ],
  },
};

interface UltimateMeta {
  title: string;
  image: string;
  damagePercent: number;
  heal?: number;
  description: string;
}

const HERO_ULTIMATES: Record<string, UltimateMeta> = {
  magordito: {
    title: 'Cataclismo Astral',
    image: '/assets/skills/magordito_ultimate.webp',
    damagePercent: 313,
    description: 'Desata pura energía arcana causando un 313% del ATQ. Ignora el 100% de escudos, aplica Ruptura DEF (3 turnos) y Aturdimiento (2 turnos).',
  },
  edacorn: {
    title: 'Fortaleza Inquebrantable',
    image: '/assets/skills/edacorn_ultimate.webp',
    damagePercent: 290,
    description: 'Embiste al frente causando un 290% del ATQ de hielo sobre todos los enemigos, protegiendo al equipo con Barrera y aumentando su Defensa.',
  },
  arlem_diaz: {
    title: 'Sonata del Trovador',
    image: '/assets/skills/arlem_ultimate.webp',
    damagePercent: 300,
    description: 'Combina un solo virtuoso de laúd con una estocada definitiva de ropera causando un 300% del ATQ y aplicando Ruptura DEF.',
  },
  pepe_loux: {
    title: 'Despertar de la Casa Loux',
    image: '/assets/skills/pepe_loux_ultimate.webp',
    damagePercent: 295,
    description: 'Libera la herencia ancestral descargando un impacto demoledor de 295% del ATQ y aplicando Aturdimiento al objetivo.',
  },
  chispo_deez: {
    title: 'Juicio del Martillo Celestial',
    image: '/assets/skills/chispo_ultimate.webp',
    damagePercent: 320,
    description: 'Desata un juicio radiante con su martillo sagrado causando un 320% del ATQ, robando 2 orbes de definitiva y aplicando Ruptura DEF.',
  },
  giovani: {
    title: 'Pacto del Tomo Violeta',
    image: '/assets/skills/giovani_ultimate.webp',
    damagePercent: 295,
    description: 'Abre su antiguo grimorio desatando llamas profanas por un 295% del ATQ sobre los enemigos y drenando vitalidad.',
  },
  prometeo: {
    title: 'Sol Carmesí de Sangre Ígnea',
    image: '/assets/skills/prometeo_ultimate.webp',
    damagePercent: 320,
    description: 'Conjura una conflagración esmeralda y carmesí que inflige un 320% del ATQ, aplicando Hemorragia e Ignición durante 3 turnos.',
  },
  perseo: {
    title: 'Cero Absoluto: Tormenta Glacial',
    image: '/assets/skills/perseo_ultimate.webp',
    damagePercent: 325,
    description: 'Invoca espadas y vórtices gélidos causando un 325% del ATQ, añadiendo +3 Cargas de Hielo y congelando orbes de definitiva enemigos.',
  },
  kairon: {
    title: 'Espadazo de Acero Astral',
    image: '/assets/skills/kairon_ultimate.webp',
    damagePercent: 330,
    description: 'Desenvaina su espada larga tras una lluvia de plomo y asesta un tajo de 330% del ATQ que aplica Ruptura DEF y Hemorragia.',
  },
  barled: {
    title: 'Sonrisa del Destino',
    image: '/assets/skills/barled_ultimate.webp',
    damagePercent: 285,
    description: 'Robo de fortuna al son del Oud: inflige un 285% del ATQ y aumenta el ATQ de todo el equipo durante 3 turnos.',
  },
  smurph_draco: {
    title: 'Furia Dracónica de Relámpagos',
    image: '/assets/skills/smurph_ultimate.webp',
    damagePercent: 335,
    description: 'Surca el cielo y descarga un cataclismo dracónico de fuego y rayo por un 335% del ATQ con Aturdimiento.',
  },
  roxanne: {
    title: 'Sinfonía Resonante de la Lira',
    image: '/assets/skills/roxanne_ultimate.webp',
    damagePercent: 290,
    description: 'Tañe un clímax hipnótico infligiendo un 290% del ATQ psíquico y aplicando Encanto y Ruptura DEF.',
  },
  ragnavaldr: {
    title: 'Cataclismo del Páramo Helado',
    image: '/assets/skills/ragnavaldr_ultimate.webp',
    damagePercent: 325,
    description: 'Desata toda su furia druídica causando un 325% del ATQ con lanza y escarcha, aplicando Congelación durante 1 turno.',
  },
  raxxar: {
    title: 'Ira de Represión Infernal',
    image: '/assets/skills/raxxar_ultimate.webp',
    damagePercent: 340,
    description: 'Al activarla no realiza ninguna acción inmediata y permanece en guardia latente aunque cambies de héroe activo. Cuando un enemigo ataca al equipo, Raxxar contraataca de inmediato con su definitiva (340% ATQ de daño de fuego y Quemadura x2), señalando al agresor y envolviéndolo en llamas rojo intenso.',
  },
  midas_nina: {
    title: 'Jardín de Rosas de Oro',
    image: '/assets/skills/midas_nina_ultimate.webp',
    damagePercent: 0,
    description: 'Hace florecer un jardín de rosas que se transmutan en oro puro (0% daño), elimina todas las desventajas y cargas negativas del grupo y otorga un Escudo Áureo igual al 500%–1000% de la Defensa compartida del equipo (25% de la Defensa de cada héroe).',
  },
  stariax: {
    title: 'Ejecución del Abismo',
    image: '/assets/skills/stariax_ultimate.webp',
    damagePercent: 340,
    description: 'Asalto relámpago de dagas gemelas que inflige un 340% del ATQ con Ignora Defensa total y Ruptura DEF durante 3 turnos.',
  },
  mongraal: {
    title: 'Descarga Final de Plomo Pesado',
    image: '/assets/skills/mongraal_ultimate.webp',
    damagePercent: 350,
    description: 'Dispara una salva colosal de gran calibre causando un 350% del ATQ perforante y aplicando Ruptura DEF x2.',
  },
  lymeir: {
    title: 'Juicio del Farol Astral',
    image: '/assets/skills/lymeir_ultimate.webp',
    damagePercent: 335,
    description: 'Abre el grimorio de tres gemas junto al farol encendido para desatar una tormenta de runas cian y llamas doradas causando un 335% del ATQ, aplicando Ruptura DEF (3 turnos) y purificando al lanzador.',
  },
};

/**
 * Pool ordenado de habilidades por héroe (los índices 0 y 1 coinciden con las 2 cartas
 * mostradas en la vista previa del Gacha, seguidos de la 3ª habilidad si existe y la Definitiva).
 */
const HERO_COMBAT_POOL: Record<string, string[]> = {
  prometeo: ['prometeo_fire_bolt', 'prometeo_espada_verde', 'prometeo_bola_fuego'],
  perseo: ['perseo_proyectil_hielo', 'perseo_espada_hielo', 'perseo_bola_hielo'],
  stariax: ['stariax_dagas_dobles', 'stariax_pirueta', 'stariax_escupitajo'],
  mongraal: ['mongraal_tiro_normal', 'mongraal_cargar_y_disparar'],
  raxxar: ['raxxar_espada', 'raxxar_escudo', 'raxxar_lanza'],
  ragnavaldr: ['ragnavaldr_doble_lanza', 'ragnavaldr_furia', 'ragnavaldr_cuchillo_hielo'],
  kairon: ['kairon_tiro_doble', 'kairon_disparo_dual', 'kairon_espadazo_largo'],
  barled: ['barled_fuego_feerico', 'barled_inspiracion', 'barled_curacion'],
  smurph_draco: ['smurph_aterrizaje_heroico', 'smurph_bolas_fuego', 'smurph_aliento_rayo'],
  smurph: ['smurph_aterrizaje_heroico', 'smurph_bolas_fuego', 'smurph_aliento_rayo'],
  roxanne: ['roxanne_inspiracion', 'roxanne_velada', 'roxanne_estocada'],
  chispo_deez: ['chispo_martillo', 'chispo_luz_divina', 'chispo_castigo_divino'],
  chispo: ['chispo_martillo', 'chispo_luz_divina', 'chispo_castigo_divino'],
  giovani: ['giovani_plumas', 'giovani_treta', 'giovani_tomo'],
  giovani_vazquez: ['giovani_plumas', 'giovani_treta', 'giovani_tomo'],
  edacorn: ['ataque_furtivo', 'contraataque', 'sigilo'],
  pepe_loux: ['pepe_ataque', 'pepe_remo', 'pepe_escudo'],
  arlem_diaz: ['arlem_fuego', 'arlem_curacion', 'arlem_rankup'],
  arlem: ['arlem_fuego', 'arlem_curacion', 'arlem_rankup'],
  magordito: ['rayo_necrotico', 'drenar_maldiciones', 'fortalecer_marioneta'],
  midas_nina: ['midas_toque_dorado', 'midas_polvo_dorado', 'midas_espada_aurea'],
  lymeir: ['lymeir_saeta_farol', 'lymeir_grimorio_tricolor', 'lymeir_luz_vigilante'],
};

const CANONICAL_ID_ALIAS: Record<string, string> = {
  smurph: 'smurph_draco',
  chispo: 'chispo_deez',
  giovani_vazquez: 'giovani',
  arlem: 'arlem_diaz',
};

function inferIconKind(skill: HeroSkill, isUltimate: boolean): SkillIconKind {
  if (isUltimate) return 'ultimate';
  if (skill.effectType === 'heal') return 'heal';
  if (skill.effectType === 'buff_def' || skill.effectType === 'buff_atk') return 'shield';
  if (skill.dndDamageType === 'piercing') return 'bow';
  if (
    skill.dndDamageType === 'force' ||
    skill.dndDamageType === 'psychic' ||
    skill.dndDamageType === 'necrotic' ||
    skill.dndDamageType === 'radiant' ||
    skill.dndDamageType === 'cold' ||
    skill.dndDamageType === 'fire' ||
    skill.dndDamageType === 'lightning'
  ) {
    return 'magic';
  }
  return 'sword';
}

function buildFallbackSkillsForHero(heroId: string, fullHero?: Hero): HeroSkillModalEntry[] {
  const skills = fullHero?.skills ?? [];
  const entries: HeroSkillModalEntry[] = [];
  const baseCount = skills.length;

  skills.forEach((s, idx) => {
    const isUlt = s.id.endsWith('_ult') || (idx === baseCount - 1 && baseCount >= 2 && s.cooldown >= 3);
    const dmgPct = Math.round((s.damageMultiplier || 0) * 100);
    const healPct = s.healMultiplier ? Math.round(s.healMultiplier * 100) : undefined;

    if (isUlt) {
      entries.push({
        id: s.id,
        baseName: s.name,
        isUltimate: true,
        iconKind: 'ultimate',
        tiers: [
          {
            tier: 1,
            frameName: 'Definitivo',
            image: heroId === 'alma_fellas' ? '/assets/skills/giovani_ultimate.webp' : undefined,
            title: s.name,
            description: s.description,
            damagePercent: dmgPct,
            heal: healPct,
          },
        ],
      });
      return;
    }

    const t1Dmg = dmgPct > 0 ? Math.max(95, Math.round(dmgPct * 0.85)) : 0;
    const t2Dmg = dmgPct > 0 ? Math.round(dmgPct * 1.15) : 0;
    const t3Dmg = dmgPct > 0 ? Math.round(dmgPct * 1.65) : 0;

    // Preserve explicit GachaView preview art for alma_fellas
    const customAlmaArt: Record<number, [string, string, string]> = {
      0: [
        '/assets/skills/giovani_plumas_tier_1.webp',
        '/assets/skills/giovani_plumas_tier_2.webp',
        '/assets/skills/giovani_plumas_tier_3.webp',
      ],
      1: [
        '/assets/skills/giovani_tomo_tier_1.webp',
        '/assets/skills/giovani_tomo_tier_2.webp',
        '/assets/skills/giovani_tomo_tier_3.webp',
      ],
    };

    const artTuple = heroId === 'alma_fellas' ? customAlmaArt[idx] : undefined;

    entries.push({
      id: s.id,
      baseName: s.name,
      isUltimate: false,
      iconKind: inferIconKind(s, false),
      tiers: [
        {
          tier: 1,
          frameName: 'Bronce',
          image: artTuple?.[0],
          title: `${s.name} I`,
          description: s.description,
          damagePercent: t1Dmg,
          heal: healPct,
        },
        {
          tier: 2,
          frameName: 'Plata',
          image: artTuple?.[1],
          title: `${s.name} II`,
          description:
            t2Dmg > 0
              ? `${s.description} Potenciado al ${t2Dmg}% de daño del ATQ en rango Plata.`
              : `${s.description} Efecto potenciado en rango Plata (+50% de potencia).`,
          damagePercent: t2Dmg,
          heal: healPct ? Math.round(healPct * 1.5) : undefined,
        },
        {
          tier: 3,
          frameName: 'Oro',
          image: artTuple?.[2],
          title: `${s.name} III`,
          description:
            t3Dmg > 0
              ? `${s.description} Desata su máximo potencial en rango Oro infligiendo un ${t3Dmg}% del ATQ.`
              : `${s.description} Efecto supremo en rango Oro (máxima potencia y duración extendida).`,
          damagePercent: t3Dmg,
          heal: healPct ? Math.round(healPct * 2.2) : undefined,
        },
      ],
    });
  });

  if (entries.length === 0) {
    entries.push({
      id: `${heroId}_basic`,
      baseName: 'Ataque Táctico',
      isUltimate: false,
      iconKind: 'sword',
      tiers: [
        {
          tier: 1,
          frameName: 'Bronce',
          title: 'Ataque Táctico I',
          description: 'Descarga ofensiva de precisión equivalente a un 130% del ATQ.',
          damagePercent: 130,
        },
        {
          tier: 2,
          frameName: 'Plata',
          title: 'Ataque Táctico II',
          description: 'Descarga ofensiva potenciada equivalente a un 195% del ATQ con Ruptura DEF.',
          damagePercent: 195,
        },
        {
          tier: 3,
          frameName: 'Oro',
          title: 'Ataque Táctico III',
          description: 'Impacto crítico magistral equivalente a un 285% del ATQ con Ruptura DEF.',
          damagePercent: 285,
        },
      ],
    });
  }

  if (!entries.some((e) => e.isUltimate)) {
    entries.push({
      id: `${heroId}_ult`,
      baseName: 'Movimiento Definitivo',
      isUltimate: true,
      iconKind: 'ultimate',
      tiers: [
        {
          tier: 1,
          frameName: 'Definitivo',
          title: 'Asalto Definitivo',
          description: 'Libera toda la energía acumulada infligiendo un 260% del ATQ sobre el enemigo.',
          damagePercent: 260,
        },
      ],
    });
  }

  return entries;
}

export function getHeroSkillsForModal(hero: SkillModalHeroInput): HeroSkillModalEntry[] {
  const canonicalId = CANONICAL_ID_ALIAS[hero.id] ?? hero.id;
  const pool = HERO_COMBAT_POOL[hero.id] ?? HERO_COMBAT_POOL[canonicalId];
  const fullHero = INITIAL_HEROES.find((h) => h.id === canonicalId || h.id === hero.id);

  if (!pool) {
    return buildFallbackSkillsForHero(canonicalId, fullHero);
  }

  const entries: HeroSkillModalEntry[] = pool
    .map((skillId): HeroSkillModalEntry | null => {
      const def = COMBAT_SKILLS[skillId];
      if (!def) return null;
      return {
        id: def.id,
        baseName: def.baseName,
        isUltimate: false,
        iconKind: def.iconKind,
        tiers: [
          {
            tier: 1,
            frameName: 'Bronce',
            image: def.tiers[0].image,
            title: def.tiers[0].title,
            description: cleanDescription(def.tiers[0].description),
            effectBadge: def.tiers[0].effectBadge,
            damagePercent: def.tiers[0].damagePercent,
            heal: def.tiers[0].heal,
          },
          {
            tier: 2,
            frameName: 'Plata',
            image: def.tiers[1].image,
            title: def.tiers[1].title,
            description: cleanDescription(def.tiers[1].description),
            effectBadge: def.tiers[1].effectBadge,
            damagePercent: def.tiers[1].damagePercent,
            heal: def.tiers[1].heal,
          },
          {
            tier: 3,
            frameName: 'Oro',
            image: def.tiers[2].image,
            title: def.tiers[2].title,
            description: cleanDescription(def.tiers[2].description),
            effectBadge: def.tiers[2].effectBadge,
            damagePercent: def.tiers[2].damagePercent,
            heal: def.tiers[2].heal,
          },
        ],
      };
    })
    .filter((entry): entry is HeroSkillModalEntry => entry !== null);

  const ult = HERO_ULTIMATES[canonicalId] ?? {
    title: fullHero?.skills[fullHero.skills.length - 1]?.name ?? 'Movimiento Definitivo',
    image: `/assets/skills/${canonicalId}_ultimate.webp`,
    damagePercent: Math.round((fullHero?.skills[fullHero.skills.length - 1]?.damageMultiplier ?? 2.8) * 100),
    description:
      fullHero?.skills[fullHero.skills.length - 1]?.description ??
      'Desata todo su poder acumulado causando un 280% de daño del ATQ.',
  };

  entries.push({
    id: `${canonicalId}_ultimate`,
    baseName: ult.title,
    isUltimate: true,
    iconKind: 'ultimate',
    tiers: [
      {
        tier: 1,
        frameName: 'Definitivo',
        image: ult.image,
        title: ult.title,
        description: ult.description,
        damagePercent: ult.damagePercent,
        heal: ult.heal,
      },
    ],
  });

  return entries;
}

/**
 * Encuentra el índice de la habilidad dentro de `getHeroSkillsForModal` al pulsar desde HeroesView o GachaView.
 */
export function resolveInitialSkillIndex(
  entries: HeroSkillModalEntry[],
  options: { gachaSlotIndex?: number; skillName?: string; isUltimate?: boolean; skillId?: string }
): number {
  if (entries.length === 0) return 0;

  if (options.isUltimate) {
    const ultIdx = entries.findIndex((e) => e.isUltimate);
    return ultIdx >= 0 ? ultIdx : entries.length - 1;
  }

  if (typeof options.gachaSlotIndex === 'number') {
    return Math.max(0, Math.min(options.gachaSlotIndex, entries.length - 1));
  }

  if (options.skillId) {
    const byId = entries.findIndex((e) => e.id === options.skillId);
    if (byId >= 0) return byId;
  }

  if (options.skillName) {
    const norm = options.skillName.trim().toLowerCase();
    const byName = entries.findIndex(
      (e) =>
        e.baseName.toLowerCase() === norm ||
        e.tiers.some((t) => t.title.toLowerCase().includes(norm))
    );
    if (byName >= 0) return byName;
  }

  return 0;
}

const CYAN_TERMS = [
  'Estadísticas relacionadas con el ataque',
  'Estadísticas básicas',
  'Orbes de definitiva',
  'orbes de definitiva',
  'orbe de definitiva',
  'orbes de ulti',
  'orbe de ulti',
  'Orbe de Definitiva',
  'Ignora Defensa',
  'Ignora el 100% de escudos',
  'Ruptura de Defensa',
  'Ruptura de Guardia',
  'Ruptura DEF II',
  'Ruptura DEF',
  'Baja Defensa III',
  'Baja Defensa II',
  'Baja Defensa',
  'Cargas de Hielo',
  'Carga de Hielo',
  'Cristal Glacial',
  'Fuego Feérico',
  'Drenaje Vampírico',
  'Anti-Curación',
  'Purificación total',
  'Purificación',
  'Evasión Absoluta',
  'Furia Crítica',
  'Contraataque',
  'Aturdimiento',
  'Congelación',
  'Hemorragia',
  'Laceración',
  'Quemadura',
  'Parálisis',
  'Ignición',
  'Celeridad',
  'Escarcha',
  'Ceguera',
  'Barrera',
  'Veneno',
  'Sigilo',
  'Encanto',
  'Defensa',
  'Crítico',
  'ATQ',
  'ATK',
  'DEF',
  'PV',
  'PS',
];

const GOLD_NUMBERS_PATTERN = String.raw`(?:[+-]?\d+(?:[.,]\d+)?\s*(?:%|PV|turnos?|turno|orbes?|orbe|cargas?|carga|cartas?|carta|rango|rangos|veces)|(?:x\d+)|(?:\b\d+\b(?=\s+(?:proyectiles|tajos|efectos negativos|daño))))`;

const ESCAPED_CYAN = CYAN_TERMS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

const HIGHLIGHT_REGEX = new RegExp(`(${GOLD_NUMBERS_PATTERN}|${ESCAPED_CYAN})`, 'g');
const GOLD_CHECK_REGEX = new RegExp(`^(?:${GOLD_NUMBERS_PATTERN})$`);

export function highlightSkillDescription(text: string): SkillTextSegment[] {
  if (!text) return [{ text: '', tone: 'normal' }];

  const segments: SkillTextSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(HIGHLIGHT_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      segments.push({ text: text.slice(lastIndex, idx), tone: 'normal' });
    }
    const token = match[0];
    const tone: 'gold' | 'cyan' = GOLD_CHECK_REGEX.test(token) ? 'gold' : 'cyan';
    segments.push({ text: token, tone });
    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), tone: 'normal' });
  }

  return segments.length > 0 ? segments : [{ text, tone: 'normal' }];
}
