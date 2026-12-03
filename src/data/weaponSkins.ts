import { getHeroWeaponExpertise, type HeroWeaponType } from './heroWeaponTypes';

/**
 * Skins de arma cosméticas. Cada aspecto pertenece a un tipo de arma (y por
 * tanto solo lo pueden lucir los héroes que usan ese tipo) o, si lleva `heroId`,
 * es exclusivo de ese héroe.
 */

export type WeaponSkinRarity = 'R' | 'SR' | 'SSR';

export interface WeaponSkinDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** Icono del arma: se compone sobre el sprite igual que el arma equipada. */
  icon: string;
  rarity: WeaponSkinRarity;
  /** Precio en Cristales del Recuerdo (0 = inicial). */
  price: number;
  weaponType: HeroWeaponType;
  /** Si se define, el aspecto es exclusivo de ese héroe. */
  heroId?: string;
  ownedByDefault?: boolean;
}

export const EQUIPPED_WEAPON_SKINS_STORAGE_KEY = 'cdd_gacha_2_save_v1_equipped_weapon_skins';
export const UNLOCKED_WEAPON_SKINS_STORAGE_KEY = 'cdd_gacha_2_save_v1_unlocked_weapon_skins';

export const DEFAULT_WEAPON_SKIN_ID = 'acero';

export const WEAPON_SKINS: WeaponSkinDefinition[] = [
  {
    id: 'acero',
    name: 'Acero de Moonhaven',
    subtitle: 'Forja del gremio',
    description: 'Hoja de acero corriente, la que entrega la herrería a todo aventurero.',
    icon: '/assets/skinshop/weapons/espada_acero.svg?v=1',
    rarity: 'R',
    price: 0,
    weaponType: 'espada',
    ownedByDefault: true,
  },
  {
    id: 'hueso_dragon',
    name: 'Hueso de Dragón',
    subtitle: 'Reliquia de escamas',
    description: 'Estoque tallado en el hueso de un dragón antiguo; su filo brilla con luz mortecina.',
    icon: '/assets/items/estoque_hueso_dragon.webp',
    rarity: 'SSR',
    price: 180,
    weaponType: 'espada',
  },
  {
    id: 'tres_sables',
    name: 'Tres Sables',
    subtitle: 'Estilo del sur',
    description: 'Juego de tres sables curvos al estilo de los duelistas del sur.',
    icon: '/assets/skinshop/weapons/tres_sables_filo.svg?v=1',
    rarity: 'SSR',
    price: 160,
    weaponType: 'espada',
  },
  {
    id: 'frostmourne_hielo',
    name: 'Frostmourne de Hielo',
    subtitle: 'Filo del Rey Exánime',
    description:
      'Hoja rúnica tallada en hielo eterno a imitación de Frostmourne. Sus runas susurran nombres que nadie recuerda.',
    icon: '/assets/skinshop/weapons/frostmourne_hielo.svg?v=2',
    rarity: 'SSR',
    price: 220,
    weaponType: 'espada',
    heroId: 'perseo',
  },
  {
    id: 'rebellion_hielo',
    name: 'Rebelión de Hielo',
    subtitle: 'Herencia de Dante',
    description:
      'Mandoble ancho de guarda alada, forjado en el hielo azul de Perseo: la silueta de Rebellion, pero sin derretirse jamás.',
    icon: '/assets/skinshop/weapons/rebellion_hielo.svg?v=2',
    rarity: 'SSR',
    price: 240,
    weaponType: 'espada',
    heroId: 'perseo',
  },
  {
    id: 'dagas_electrum',
    name: 'Dagas de Electrum',
    subtitle: 'Sombra y brillo',
    description: 'Dagas de electrum con empuñadura de cuero trenzado.',
    icon: '/assets/items/dagas_electrum.webp',
    rarity: 'R',
    price: 70,
    weaponType: 'daga',
    ownedByDefault: true,
  },
  {
    id: 'dagas_oro',
    name: 'Dagas Doradas',
    subtitle: 'Doble filo',
    description: 'Par de dagas de oro pulido, ligeras y silenciosas.',
    icon: '/assets/items/dagas_oro.webp',
    rarity: 'SR',
    price: 100,
    weaponType: 'daga',
  },
  {
    id: 'hacha_electrum',
    name: 'Hacha de Electrum',
    subtitle: 'Aleación arcana',
    description: 'Hacha forjada en electrum, la aleación natural de oro y plata.',
    icon: '/assets/items/hacha_de_guerra_electrum.webp',
    rarity: 'R',
    price: 70,
    weaponType: 'hacha',
    ownedByDefault: true,
  },
  {
    id: 'hacha_aurea',
    name: 'Hacha Áurea',
    subtitle: 'Filo del sol',
    description: 'Hacha de guerra bañada en oro, pesada y ceremonial.',
    icon: '/assets/items/hacha_de_guerra_oro.webp',
    rarity: 'SR',
    price: 120,
    weaponType: 'hacha',
  },
  {
    id: 'martillo_aureo',
    name: 'Martillo Áureo',
    subtitle: 'Juicio del yunque',
    description: 'Martillo de guerra de cabezas macizas y runas doradas.',
    icon: '/assets/items/martillo_guerra_oro.webp',
    rarity: 'SR',
    price: 110,
    weaponType: 'martillo',
    ownedByDefault: true,
  },
  {
    id: 'arco_corrupto',
    name: 'Arco Corrupto',
    subtitle: 'Pulso del abismo',
    description: 'Arco de madera retorcida que zumba con energía profana.',
    icon: '/assets/items/arco_corrupto.webp',
    rarity: 'SSR',
    price: 170,
    weaponType: 'arco',
    ownedByDefault: true,
  },
];

export const getWeaponSkin = (skinId?: string | null): WeaponSkinDefinition | null =>
  WEAPON_SKINS.find((skin) => skin.id === skinId) ?? null;

/**
 * Aspectos que puede lucir un héroe: los exclusivos suyos y los de los tipos de
 * arma que puede empuñar. Los exclusivos salen primero.
 */
export const getWeaponSkinsForHero = (heroId: string): WeaponSkinDefinition[] => {
  const expertise = getHeroWeaponExpertise(heroId);
  // Cada héroe luce los aspectos de su arma predilecta (más los exclusivos suyos).
  return WEAPON_SKINS.filter((skin) =>
    skin.heroId ? skin.heroId === heroId : skin.weaponType === expertise.preferred
  ).sort((a, b) => {
    const exclusive = Number(Boolean(b.heroId)) - Number(Boolean(a.heroId));
    if (exclusive !== 0) return exclusive;
    return Number(Boolean(b.ownedByDefault)) - Number(Boolean(a.ownedByDefault));
  });
};

export const heroCanUseWeaponSkin = (heroId: string, skinId: string): boolean =>
  getWeaponSkinsForHero(heroId).some((skin) => skin.id === skinId);
