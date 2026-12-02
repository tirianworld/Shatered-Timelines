import type { EquipmentItem } from '../types/game';
import { isWeaponItemBondOfHero } from './heroBondWeapons';

export type HeroWeaponType =
  | 'espada'
  | 'daga'
  | 'hacha'
  | 'martillo'
  | 'lanza'
  | 'arco'
  | 'grimorio'
  | 'arma_fuego';

export const WEAPON_TYPE_META: Record<
  HeroWeaponType,
  { label: string; plural: string; icon: string }
> = {
  espada: {
    label: 'Espada',
    plural: 'Espadas / Estoques',
    icon: '/assets/items/espada_hierro_icon.webp',
  },
  daga: {
    label: 'Daga',
    plural: 'Dagas / Cuchillas',
    icon: '/assets/items/dagas_hierro.webp',
  },
  hacha: {
    label: 'Hacha',
    plural: 'Hachas',
    icon: '/assets/items/hacha_de_guerra_hierro.webp',
  },
  martillo: {
    label: 'Martillo',
    plural: 'Martillos / Mazas',
    icon: '/assets/items/martillo_hierro.webp',
  },
  lanza: {
    label: 'Lanza',
    plural: 'Lanzas',
    icon: '/assets/items/boton_lanza.webp',
  },
  arco: {
    label: 'Arco',
    plural: 'Arcos',
    icon: '/assets/items/arco_corrupto.webp',
  },
  grimorio: {
    label: 'Grimorio',
    plural: 'Grimorios',
    icon: '/assets/items/grimorio_oro.webp',
  },
  arma_fuego: {
    label: 'Arma de Fuego',
    plural: 'Armas de Fuego',
    icon: '/assets/items/martillo_plata.webp',
  },
};

export interface HeroWeaponExpertise {
  /** Tipo de arma predilecto (estilo Maestría de Tensura: Isekai Memories) */
  preferred: HeroWeaponType;
  /** Tipos de arma que este héroe puede equipar */
  allowed: HeroWeaponType[];
}

export const HERO_WEAPON_EXPERTISE: Record<string, HeroWeaponExpertise> = {
  // Héroes con sprite dinámico de arma (restringidos a sus tipos coherentes con la pose)
  arlem_diaz: { preferred: 'espada', allowed: ['espada'] },
  edacorn: { preferred: 'daga', allowed: ['daga'] },
  pepe_loux: { preferred: 'hacha', allowed: ['hacha', 'espada'] },
  chispo_deez: { preferred: 'martillo', allowed: ['martillo'] },
  magordito: { preferred: 'grimorio', allowed: ['grimorio', 'hacha'] },

  // Resto de héroes (30/30 cubiertos)
  kairon: { preferred: 'arma_fuego', allowed: ['arma_fuego', 'espada'] },
  el_baron: { preferred: 'grimorio', allowed: ['grimorio', 'espada'] },
  aeliana: { preferred: 'grimorio', allowed: ['grimorio'] },
  prometeo: { preferred: 'espada', allowed: ['espada', 'grimorio'] },
  roxanne: { preferred: 'espada', allowed: ['espada', 'daga'] },
  ragnavaldr: { preferred: 'lanza', allowed: ['lanza', 'hacha'] },
  smurph_draco: { preferred: 'daga', allowed: ['daga', 'grimorio'] },
  arthorius: { preferred: 'espada', allowed: ['espada', 'lanza'] },
  borroco: { preferred: 'hacha', allowed: ['hacha', 'martillo'] },
  giovani: { preferred: 'daga', allowed: ['daga', 'espada'] },
  gromock: { preferred: 'hacha', allowed: ['hacha', 'martillo'] },
  widow: { preferred: 'daga', allowed: ['daga', 'arco'] },
  sven: { preferred: 'martillo', allowed: ['martillo', 'hacha'] },
  onan: { preferred: 'martillo', allowed: ['martillo', 'espada'] },
  kurogame: { preferred: 'hacha', allowed: ['hacha', 'daga', 'espada'] },
  kaladin: { preferred: 'lanza', allowed: ['lanza', 'espada'] },
  alma_fellas: { preferred: 'arco', allowed: ['arco', 'daga'] },
  whisky: { preferred: 'grimorio', allowed: ['grimorio'] },
  raxxar: { preferred: 'espada', allowed: ['espada', 'hacha'] },
  barled: { preferred: 'espada', allowed: ['espada', 'daga'] },
  midas_nina: { preferred: 'espada', allowed: ['espada', 'grimorio'] },
  stariax: { preferred: 'daga', allowed: ['daga', 'espada'] },
  perseo: { preferred: 'espada', allowed: ['espada', 'daga'] },
  mongraal: { preferred: 'arma_fuego', allowed: ['arma_fuego'] },
  lymeir: { preferred: 'grimorio', allowed: ['grimorio'] },
};

export function getHeroWeaponExpertise(heroId: string): HeroWeaponExpertise {
  return HERO_WEAPON_EXPERTISE[heroId] ?? { preferred: 'espada', allowed: ['espada'] };
}

/** Detecta el tipo de arma de un EquipmentItem a partir de su nombre e icono */
export function detectEquipmentWeaponType(
  item: Pick<EquipmentItem, 'id' | 'name' | 'icon'>
): HeroWeaponType {
  const text = `${item.id || ''} ${item.name || ''} ${item.icon || ''}`.toLowerCase();
  if (/daga|cuchill|aguja|garra|estilete|puñal|punal/.test(text)) return 'daga';
  if (/hacha|segur|pico/.test(text)) return 'hacha';
  if (/martillo|maza|porra/.test(text)) return 'martillo';
  if (/lanza|alabarda|pica|tridente/.test(text)) return 'lanza';
  if (/arco|ballesta/.test(text)) return 'arco';
  if (/pistola|rifle|ca[nñ][oó]n|escopeta|p[oó]lvora/.test(text)) return 'arma_fuego';
  if (/grimorio|tomo|c[oó]dice|libro|b[aá]culo|vara|cetro|bast[oó]n|guantelete/.test(text)) return 'grimorio';
  return 'espada';
}

/** Comprueba si un arma de vínculo Nv.10 pertenece a otro héroe distinto */
function getBondWeaponOwnerId(item: Pick<EquipmentItem, 'id'>): string | null {
  const raw = (item.id || '').toLowerCase();
  const match = raw.match(/bond_weapon_([a-z0-9_]+)$/);
  return match ? match[1] : null;
}

/**
 * Regla estilo Tensura: Isekai Memories:
 * - Solo se pueden equipar armas cuyo tipo esté en `allowed` del héroe.
 * - Las Armas de Vínculo Nv.10 son exclusivas de su héroe portador.
 */
export function canHeroEquipWeapon(
  heroId: string,
  item: Pick<EquipmentItem, 'id' | 'name' | 'icon' | 'type'>
): { allowed: boolean; isPreferred: boolean; weaponType: HeroWeaponType; reason?: string } {
  const weaponType = detectEquipmentWeaponType(item);
  if (item.type !== 'weapon') {
    return { allowed: true, isPreferred: false, weaponType };
  }

  // Armas de Vínculo Nv.10: exclusivas de su héroe
  const bondOwner = getBondWeaponOwnerId(item);
  if (bondOwner) {
    if (bondOwner === heroId || isWeaponItemBondOfHero(item, heroId)) {
      return { allowed: true, isPreferred: true, weaponType };
    }
    return {
      allowed: false,
      isPreferred: false,
      weaponType,
      reason: 'Arma de Vínculo exclusiva de otro héroe',
    };
  }

  const expertise = getHeroWeaponExpertise(heroId);
  const allowed = expertise.allowed.includes(weaponType);
  const isPreferred = expertise.preferred === weaponType;
  if (!allowed) {
    const allowedLabels = expertise.allowed.map((t) => WEAPON_TYPE_META[t].label).join(' / ');
    return {
      allowed: false,
      isPreferred: false,
      weaponType,
      reason: `Solo puede equipar: ${allowedLabels}`,
    };
  }
  return { allowed: true, isPreferred, weaponType };
}
