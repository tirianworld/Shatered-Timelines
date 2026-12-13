import type { EquipmentItem, Hero, HeroStats } from '../types/game';

/**
 * Multiplicador que se aplica a las estadísticas de una pieza de equipo cuando su
 * atributo coincide con el del héroe que la lleva.
 */
export const ATTRIBUTE_AFFINITY_MULTIPLIER = 1.5;

const EQUIPMENT_SLOT_KEYS = ['weapon', 'armor', 'helmet', 'ring', 'accessory'] as const;

/** Piezas de equipo que lleva puestas el héroe (sin huecos vacíos). */
export const getEquippedItems = (hero?: Hero | null): EquipmentItem[] => {
  if (!hero?.equipped) return [];
  return EQUIPMENT_SLOT_KEYS.map((slot) => hero.equipped?.[slot]).filter(
    (item): item is EquipmentItem => Boolean(item)
  );
};

/** ¿La pieza comparte atributo con el héroe? Entonces sus stats cuentan x1.5. */
export const hasAttributeAffinity = (
  hero: Hero | null | undefined,
  item: EquipmentItem | null | undefined
): boolean => Boolean(hero && item?.attribute && hero.attribute && item.attribute === hero.attribute);

/** Multiplicador de afinidad de una pieza concreta (1.5 si hay afinidad, 1 si no). */
export const equipmentAffinityMultiplier = (
  hero: Hero | null | undefined,
  item: EquipmentItem | null | undefined
): number => (hasAttributeAffinity(hero, item) ? ATTRIBUTE_AFFINITY_MULTIPLIER : 1);

/** Suma de todo el equipo equipado, ya con el multiplicador de afinidad aplicado. */
export const getEquipmentStatsBonus = (hero?: Hero | null): HeroStats => {
  const bonus: HeroStats = {
    hp: 0,
    maxHp: 0,
    attack: 0,
    defense: 0,
    speed: 0,
    critRate: 0,
    critDamage: 0,
  };

  for (const item of getEquippedItems(hero)) {
    const mult = equipmentAffinityMultiplier(hero, item);
    bonus.hp += (item.stats?.hp ?? 0) * mult;
    bonus.attack += (item.stats?.attack ?? 0) * mult;
    bonus.defense += (item.stats?.defense ?? 0) * mult;
    bonus.speed += (item.stats?.speed ?? 0) * mult;
    bonus.critRate += (item.stats?.critRate ?? 0) * mult;
    bonus.critDamage += (item.stats?.critDamage ?? 0) * mult;
  }

  // La vida del equipo suma tanto a la vida actual como a la máxima.
  bonus.maxHp = bonus.hp;
  return bonus;
};

/**
 * Estadísticas reales del héroe: base + todo lo que lleva equipado.
 * Es lo que deben usar la ficha del héroe, el combate y el PvP.
 */
export const getHeroStats = (hero?: Hero | null): HeroStats => {
  const base = hero?.stats;
  if (!base) {
    return { hp: 0, maxHp: 0, attack: 0, defense: 0, speed: 0, critRate: 0, critDamage: 0 };
  }
  const bonus = getEquipmentStatsBonus(hero);
  return {
    hp: base.hp + bonus.hp,
    maxHp: base.maxHp + bonus.maxHp,
    attack: base.attack + bonus.attack,
    defense: base.defense + bonus.defense,
    speed: base.speed + bonus.speed,
    critRate: base.critRate + bonus.critRate,
    critDamage: base.critDamage + bonus.critDamage,
  };
};
