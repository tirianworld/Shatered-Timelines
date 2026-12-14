import { EquipmentItem, Hero } from '../types/game';

export type LatenteRelicId =
  | 'latente_abrigo_bisonte'
  | 'latente_casco_penetrador'
  | 'latente_arco_corrupto'
  | 'latente_anillo_vida'
  | 'latente_anillo_agarre'
  | 'latente_anillo_bestia'
  | 'latente_anillo_incrustado'
  | 'latente_escudo_torre'
  | 'latente_espada_torre';

const RELIC_MATCHERS: Record<LatenteRelicId, { names: string[]; iconTokens: string[] }> = {
  latente_abrigo_bisonte: {
    names: ['abrigo de piel de bisonte', 'piel de bisonte'],
    iconTokens: ['abrigo_piel_bisonte'],
  },
  latente_casco_penetrador: {
    names: ['casco del penetrador'],
    iconTokens: ['casco_del_penetrador'],
  },
  latente_arco_corrupto: {
    names: ['arco corrupto'],
    iconTokens: ['arco_corrupto'],
  },
  latente_anillo_vida: {
    names: ['anillo de vida'],
    iconTokens: ['anillo_de_vida'],
  },
  latente_anillo_agarre: {
    names: ['anillo de agarre'],
    iconTokens: ['anillo_de_agarre'],
  },
  latente_anillo_bestia: {
    names: ['anillo de bestia'],
    iconTokens: ['anillo_de_bestia'],
  },
  latente_anillo_incrustado: {
    names: ['anillo del incrustado'],
    iconTokens: ['anillo_del_incrustado'],
  },
  latente_escudo_torre: {
    names: ['escudo colosal de la torre', 'escudo de la torre', 'blasón alado de la torre'],
    iconTokens: ['escudo_caballero_torre'],
  },
  latente_espada_torre: {
    names: ['espada larga del caballero de la torre', 'espada de la torre'],
    iconTokens: ['espada_caballero_torre'],
  },
};

export function getHeroEquippedItems(hero?: Hero | null): EquipmentItem[] {
  if (!hero?.equipped) return [];
  const slots = [
    hero.equipped.weapon,
    hero.equipped.armor,
    hero.equipped.helmet,
    hero.equipped.ring,
    hero.equipped.accessory,
  ];
  return slots.filter((item): item is EquipmentItem => Boolean(item));
}

export function itemMatchesRelic(
  item: Pick<EquipmentItem, 'id' | 'name' | 'icon'> | undefined | null,
  relicId: LatenteRelicId
): boolean {
  if (!item) return false;
  const idLower = (item.id || '').toLowerCase();
  if (idLower === relicId || idLower.includes(relicId)) return true;

  const matcher = RELIC_MATCHERS[relicId];
  const nameLower = (item.name || '').trim().toLowerCase();
  const iconLower = (item.icon || '').toLowerCase();

  if (matcher.names.some((n) => nameLower.includes(n))) return true;
  if (matcher.iconTokens.some((tok) => iconLower.includes(tok))) return true;
  return false;
}

export function hasEquippedRelic(
  hero: Hero | null | undefined,
  relicId: LatenteRelicId
): boolean {
  return getHeroEquippedItems(hero).some((item) => itemMatchesRelic(item, relicId));
}

export function findPartyHeroWithRelic(
  heroes: Hero[],
  partyIds: string[],
  relicId: LatenteRelicId,
  normalizeId?: (id: string) => string
): Hero | undefined {
  for (const rawId of partyIds) {
    const normTarget = normalizeId ? normalizeId(rawId) : rawId;
    const hero = heroes.find(
      (h) => h.id === rawId || (normalizeId ? normalizeId(h.id) === normTarget : false)
    );
    if (hero && hasEquippedRelic(hero, relicId)) {
      return hero;
    }
  }
  return undefined;
}

export function shouldSuppressLifeRing(
  conditions: Array<{ type?: string; name?: string }>
): boolean {
  return conditions.some((c) => {
    const t = (c.type || '').toLowerCase();
    const n = (c.name || '').toLowerCase();
    return (
      t === 'silence' ||
      t === 'silenced' ||
      t === 'curse' ||
      t === 'cursed' ||
      t === 'anti_magic' ||
      t === 'antimagic' ||
      t === 'dispel' ||
      t === 'hex' ||
      n.includes('antimagia') ||
      n.includes('silencio') ||
      n.includes('maldición') ||
      n.includes('maldicion')
    );
  });
}

export function getHeroEquippedBonusStats(
  hero?: Hero | null,
  options?: { suppressLifeRing?: boolean }
): {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  critRate: number;
} {
  const total = { hp: 0, attack: 0, defense: 0, speed: 0, critRate: 0 };
  if (!hero) return total;

  for (const item of getHeroEquippedItems(hero)) {
    const isSuppressedLifeRing =
      Boolean(options?.suppressLifeRing) && itemMatchesRelic(item, 'latente_anillo_vida');
    if (!isSuppressedLifeRing) {
      total.hp += item.stats?.hp ?? 0;
    }
    total.attack += item.stats?.attack ?? 0;
    total.defense += item.stats?.defense ?? 0;
    total.speed += item.stats?.speed ?? 0;
    total.critRate += item.stats?.critRate ?? 0;
  }

  return total;
}
