import type { EquipmentItem, Hero } from '../types/game';

export interface HeroBondWeaponPassive {
  /** +X% Ataque para todo el equipo mientras el portador esté en el campo (ej. 0.15 = +15%) */
  partyAtkPct?: number;
  /** +X% Defensa para todo el equipo mientras el portador esté en el campo */
  partyDefPct?: number;
  /** +X% Vida Máxima para todo el equipo mientras el portador esté en el campo */
  partyHpPct?: number;
  /** +X Probabilidad de Crítico para todo el equipo (ej. 0.12 = +12%) */
  partyCritRate?: number;
  /** +X% Daño de Habilidades para todo el equipo */
  partySkillDmgPct?: number;
}

export interface HeroBondWeaponSpec {
  heroId: string;
  heroName: string;
  itemId: string;
  name: string;
  icon: string;
  /** Si es true, aplica filtro de color y textura de hueso de dragón a los sprites de combate cuando está equipada */
  isDragonBone?: boolean;
  /** Descripción concisa del efecto pasivo estilo Fate Bond CE */
  passiveSummary: string;
  lore: string;
  stats: {
    attack: number;
    defense: number;
    hp: number;
    critRate: number;
  };
  passive: HeroBondWeaponPassive;
}

const makeWeapon = (
  heroId: string,
  heroName: string,
  name: string,
  icon: string,
  passiveSummary: string,
  passive: HeroBondWeaponPassive,
  lore: string,
  options?: {
    isDragonBone?: boolean;
    stats?: Partial<HeroBondWeaponSpec['stats']>;
  }
): HeroBondWeaponSpec => ({
  heroId,
  heroName,
  itemId: `bond_weapon_${heroId}`,
  name,
  icon,
  isDragonBone: options?.isDragonBone,
  passiveSummary,
  lore,
  stats: {
    attack: options?.stats?.attack ?? 85,
    defense: options?.stats?.defense ?? 45,
    hp: options?.stats?.hp ?? 320,
    critRate: options?.stats?.critRate ?? 0.08,
  },
  passive,
});

export const DRAGON_BONE_HERO_IDS = new Set<string>([
  'arlem_diaz',
  'edacorn',
  'pepe_loux',
  'chispo_deez',
  'magordito',
]);

export const HERO_BOND_WEAPONS: Record<string, HeroBondWeaponSpec> = {
  // =========================================================================
  // 5 ARMAS DE HUESO DE DRAGÓN (recolorean y texturizan el arma en combate)
  // =========================================================================
  arlem_diaz: makeWeapon(
    'arlem_diaz',
    'Arlem Díaz',
    'Estoque de Hueso de Dragón',
    '/assets/items/estoque_hueso_dragon.webp',
    'Aumenta el Ataque del equipo un 12% y la Defensa un 12%',
    { partyAtkPct: 0.12, partyDefPct: 0.12 },
    'Rapier ligero tallado de una costilla fina de dragón; su hoja marfil vibra en armonía con cada acorde de inspiración.',
    { isDragonBone: true, stats: { attack: 92, defense: 50, hp: 330, critRate: 0.1 } }
  ),
  edacorn: makeWeapon(
    'edacorn',
    'Edacorn',
    'Dagas de Hueso de Dragón',
    '/assets/items/dagas_quitina.webp',
    'Aumenta la Prob. de Crítico del equipo un 15% y el Ataque un 8%',
    { partyCritRate: 0.15, partyAtkPct: 0.08 },
    'Talladas en colmillos de dragón antiguo. Silenciosas como la escarcha y letales en las manos de Edacorn.',
    { isDragonBone: true, stats: { attack: 95, defense: 40, hp: 300, critRate: 0.12 } }
  ),
  pepe_loux: makeWeapon(
    'pepe_loux',
    'Pepe Loux',
    'Hacha de Hueso de Dragón',
    '/assets/items/hacha_de_guerra_quitina.webp',
    'Aumenta el Ataque del equipo un 15% y la Defensa un 8%',
    { partyAtkPct: 0.15, partyDefPct: 0.08 },
    'Forjada con costillas de wyrm blanqueadas y el emblema de la Casa Loux. Su peso impone respeto en cada tajo.',
    { isDragonBone: true, stats: { attack: 98, defense: 60, hp: 380, critRate: 0.08 } }
  ),
  chispo_deez: makeWeapon(
    'chispo_deez',
    'Chispo Deez',
    'Martillo de Hueso de Dragón',
    '/assets/items/martillo_quitina.webp',
    'Aumenta la Defensa del equipo un 18% y la Vida Máx. un 10%',
    { partyDefPct: 0.18, partyHpPct: 0.1 },
    'Un martillo de guerra consagrado cuya cabeza fue esculpida del cráneo de un dragón caído.',
    { isDragonBone: true, stats: { attack: 88, defense: 75, hp: 420, critRate: 0.06 } }
  ),
  magordito: makeWeapon(
    'magordito',
    'Magordito',
    'Guantelete de Hueso de Dragón',
    '/assets/items/hacha_de_guerra_quitina.webp',
    'Aumenta el Daño de Habilidades del equipo un 18% y el Ataque un 10%',
    { partySkillDmgPct: 0.18, partyAtkPct: 0.1 },
    'Escamas y vértebras de un dragón abisal fundidas sobre su brazo colosal para canalizar rayos necróticos.',
    { isDragonBone: true, stats: { attack: 105, defense: 45, hp: 310, critRate: 0.1 } }
  ),

  // =========================================================================
  // RESTO DE HÉROES (Armas adaptadas a cada héroe con pasiva estilo Fate)
  // =========================================================================
  kairon: makeWeapon(
    'kairon',
    'Kairon',
    'Sable-Pistola de Acero Astral',
    '/assets/items/espada_hierro_icon.webp',
    'Aumenta el Ataque del equipo un 15% y la Prob. de Crítico un 6%',
    { partyAtkPct: 0.15, partyCritRate: 0.06 },
    'Arma híbrida calibrada con polvo astral para disparos precisos a quemarropa.'
  ),
  el_baron: makeWeapon(
    'el_baron',
    'El Barón',
    'Grimorio del Pacto Carmesí',
    '/assets/items/grimorio_oro.webp',
    'Aumenta el Daño de Habilidades del equipo un 16% y el Ataque un 8%',
    { partySkillDmgPct: 0.16, partyAtkPct: 0.08 },
    'Grimorio aristocrático que cobra intereses de sangre a cada enemigo del tablero.'
  ),
  aeliana: makeWeapon(
    'aeliana',
    'Aeliana',
    'Grimorio de Cometa Estelar',
    '/assets/items/grimorio_plata.webp',
    'Aumenta el Daño de Habilidades del equipo un 18%',
    { partySkillDmgPct: 0.18 },
    'Tomo celeste encuadernado con polvo astral que amplifica la magia arcana del grupo.'
  ),
  prometeo: makeWeapon(
    'prometeo',
    'Prometeo',
    'Hoja de Fuego Verde',
    '/assets/items/espada_hierro_icon.webp',
    'Aumenta el Ataque del equipo un 15% y el Daño de Habilidades un 8%',
    { partyAtkPct: 0.15, partySkillDmgPct: 0.08 },
    'Espada templada en llamas esmeralda que arde con el pulso de su portador.'
  ),
  roxanne: makeWeapon(
    'roxanne',
    'Roxanne',
    'Estoque Resonante de Plata',
    '/assets/items/dagas_plata.webp',
    'Aumenta el Ataque del equipo un 14% y la Prob. de Crítico un 8%',
    { partyAtkPct: 0.14, partyCritRate: 0.08 },
    'Hoja fina que convierte cada estocada en una nota que enciende al escuadrón.'
  ),
  ragnavaldr: makeWeapon(
    'ragnavaldr',
    'Ragnavaldr',
    'Lanzas Gemelas del Glaciar',
    '/assets/items/boton_lanza.webp',
    'Aumenta el Ataque del equipo un 16% y la Vida Máx. un 8%',
    { partyAtkPct: 0.16, partyHpPct: 0.08 },
    'Par de lanzas heladas forjadas para la furia primordial del norte.'
  ),
  smurph_draco: makeWeapon(
    'smurph_draco',
    'Smurph Draco',
    'Garras de Aliento Dracónico',
    '/assets/items/dagas_electrum.webp',
    'Aumenta el Daño de Habilidades del equipo un 15% y el Ataque un 10%',
    { partySkillDmgPct: 0.15, partyAtkPct: 0.1 },
    'Guanteletes-garra cargados de rayo y fuego dracónico.'
  ),
  arthorius: makeWeapon(
    'arthorius',
    'Arthorius',
    'Espada Real del Bastión',
    '/assets/items/ESPADA LOUX.webp',
    'Aumenta la Defensa del equipo un 18% y el Ataque un 10%',
    { partyDefPct: 0.18, partyAtkPct: 0.1 },
    'Espada de caballería juramentada que protege a toda la vanguardia.'
  ),
  borroco: makeWeapon(
    'borroco',
    'Borroco',
    'Pico Rompecanteras de Oro',
    '/assets/items/martillo_guerra_oro.webp',
    'Aumenta la Vida Máx. del equipo un 16% y la Defensa un 10%',
    { partyHpPct: 0.16, partyDefPct: 0.1 },
    'Pico minero legendario capaz de partir vetas de obsidiana de un golpe.'
  ),
  giovani: makeWeapon(
    'giovani',
    'Giovani Vázquez',
    'Dagas del Tomo Violeta',
    '/assets/items/dagas_electrum.webp',
    'Aumenta la Prob. de Crítico del equipo un 14% y el Ataque un 8%',
    { partyCritRate: 0.14, partyAtkPct: 0.08 },
    'Cuchillas ocultas en la manga, imbuidas de tinta arcana y picardía.'
  ),
  gromock: makeWeapon(
    'gromock',
    'Gromock',
    'Gran Hacha de Colmillo Tóxico',
    '/assets/items/hacha_de_guerra_hierro.webp',
    'Aumenta el Ataque del equipo un 18%',
    { partyAtkPct: 0.18 },
    'Hacha brutal de filo dentado que desata el frenesí salvaje del clan.'
  ),
  widow: makeWeapon(
    'widow',
    'Widow',
    'Agujas de Seda Arácnida',
    '/assets/items/dagas_hierro.webp',
    'Aumenta la Prob. de Crítico del equipo un 15% y el Daño de Habilidades un 8%',
    { partyCritRate: 0.15, partySkillDmgPct: 0.08 },
    'Estiletes venenosos templados para ataques certeros desde la sombra.'
  ),
  sven: makeWeapon(
    'sven',
    'Sven',
    'Martillo Solar del Trueno',
    '/assets/items/martillo_guerra_electrum.webp',
    'Aumenta el Ataque del equipo un 15% y la Defensa un 10%',
    { partyAtkPct: 0.15, partyDefPct: 0.1 },
    'Martillo resonante que invoca relámpagos dorados al impactar.'
  ),
  onan: makeWeapon(
    'onan',
    'Onan Vindland',
    'Maza de la Fortaleza Umbría',
    '/assets/items/martillo_hierro.webp',
    'Aumenta la Defensa del equipo un 20%',
    { partyDefPct: 0.2 },
    'Maza pesada de hierro negro que convierte la formación en un muro impenetrable.'
  ),
  kurogame: makeWeapon(
    'kurogame',
    'Kurogame',
    'Garras de Filo Glacial',
    '/assets/items/hacha_de_guerra_plata.webp',
    'Aumenta el Ataque del equipo un 15% y la Prob. de Crítico un 8%',
    { partyAtkPct: 0.15, partyCritRate: 0.08 },
    'Hojas curvas nacidas del hielo eterno para desgarrar armaduras.'
  ),
  kaladin: makeWeapon(
    'kaladin',
    'Kaladin',
    'Lanza de la Tempestad',
    '/assets/items/boton_lanza.webp',
    'Aumenta el Ataque del equipo un 14% y la Defensa un 12%',
    { partyAtkPct: 0.14, partyDefPct: 0.12 },
    'Lanza ligera que corta el viento y protege a los suyos en medio de la tormenta.'
  ),
  alma_fellas: makeWeapon(
    'alma_fellas',
    'Alma Fellas',
    'Arco de Emboscada Silvestre',
    '/assets/items/arco_corrupto.webp',
    'Aumenta la Prob. de Crítico del equipo un 14% y el Ataque un 10%',
    { partyCritRate: 0.14, partyAtkPct: 0.1 },
    'Arco recurvo tallado en tejo milenario, certero a cualquier distancia.'
  ),
  whisky: makeWeapon(
    'whisky',
    'Whisky',
    'Grimorio del Códice Estelar',
    '/assets/items/grimorio_electrum.webp',
    'Aumenta el Daño de Habilidades del equipo un 16% y la Defensa un 10%',
    { partySkillDmgPct: 0.16, partyDefPct: 0.1 },
    'Tomo de latón y zafiro donde se grabaron fórmulas arcanas olvidadas.'
  ),
  raxxar: makeWeapon(
    'raxxar',
    'Raxxar',
    'Hoja del Pacto Hexblade',
    '/assets/items/hacha_de_guerra_electrum.webp',
    'Aumenta el Ataque del equipo un 16% y el Daño de Habilidades un 10%',
    { partyAtkPct: 0.16, partySkillDmgPct: 0.1 },
    'Espada maldita encadenada a la voluntad de Raxxar en la arena infernal.'
  ),
  barled: makeWeapon(
    'barled',
    'Barled',
    'Florete de la Sonrisa Fatal',
    '/assets/items/dagas_oro.webp',
    'Aumenta la Prob. de Crítico del equipo un 12% y el Ataque un 12%',
    { partyCritRate: 0.12, partyAtkPct: 0.12 },
    'Arma elegante que baila entre sombras y cambia la suerte del duelo.'
  ),
  midas_nina: makeWeapon(
    'midas_nina',
    'Midas Niña',
    'Espada Áurea de la Fortuna',
    '/assets/items/hacha_de_guerra_oro.webp',
    'Aumenta la Vida Máx. del equipo un 15% y el Ataque un 12%',
    { partyHpPct: 0.15, partyAtkPct: 0.12 },
    'Filo bañado en oro puro que bendice al equipo con vigor inagotable.'
  ),
  stariax: makeWeapon(
    'stariax',
    'Stariax',
    'Dagas Dobles de la Pirueta',
    '/assets/items/dagas_oro.webp',
    'Aumenta la Prob. de Crítico del equipo un 14% y el Daño de Habilidades un 10%',
    { partyCritRate: 0.14, partySkillDmgPct: 0.1 },
    'Dagas equilibradas al milímetro para encadenar tajos acrobáticos.'
  ),
  perseo: makeWeapon(
    'perseo',
    'Perseo',
    'Sable de Escarcha Eterna',
    '/assets/items/espada_hierro_icon.webp',
    'Aumenta el Daño de Habilidades del equipo un 15% y la Prob. de Crítico un 10%',
    { partySkillDmgPct: 0.15, partyCritRate: 0.1 },
    'Hoja cristalizada en hielo azul que congela el aliento de sus rivales.'
  ),
  mongraal: makeWeapon(
    'mongraal',
    'Mongraal',
    'Cañón de Pólvora Rúnica',
    '/assets/items/martillo_plata.webp',
    'Aumenta el Ataque del equipo un 18% y la Prob. de Crítico un 6%',
    { partyAtkPct: 0.18, partyCritRate: 0.06 },
    'Arma de fuego reforzada con runas que dispara descargas demoledoras.'
  ),
  lymeir: makeWeapon(
    'lymeir',
    'Lymeir',
    'Grimorio del Farol Tricolor',
    '/assets/items/grimorio_electrum.webp',
    'Aumenta el Daño de Habilidades del equipo un 16% y la Vida Máx. un 10%',
    { partySkillDmgPct: 0.16, partyHpPct: 0.1 },
    'Grimorio mágico de tres gemas que guía y protege a todos los aliados.'
  ),
};

export const getHeroBondWeapon = (heroId: string, fallbackName?: string): HeroBondWeaponSpec => {
  const found = HERO_BOND_WEAPONS[heroId];
  if (found) return found;
  const label = fallbackName ?? heroId;
  return makeWeapon(
    heroId,
    label,
    `Arma de Vínculo de ${label}`,
    '/assets/items/espada_hierro_icon.webp',
    'Aumenta el Ataque del equipo un 15%',
    { partyAtkPct: 0.15 },
    `Arma forjada como símbolo de lealtad eterna hacia ${label}.`
  );
};

export const isWeaponItemBondOfHero = (
  weapon: Pick<EquipmentItem, 'id' | 'name'> | null | undefined,
  heroId: string
): boolean => {
  if (!weapon || !heroId) return false;
  const spec = getHeroBondWeapon(heroId);
  const wId = (weapon.id || '').toLowerCase();
  const targetId = spec.itemId.toLowerCase();
  return (
    wId === targetId ||
    wId === `shelf_${targetId}` ||
    wId.endsWith(`_${targetId}`) ||
    (weapon.name || '').trim().toLowerCase() === spec.name.toLowerCase()
  );
};

export const isHeroBondWeaponEquipped = (hero: Hero | null | undefined): boolean => {
  if (!hero?.equipped?.weapon) return false;
  return isWeaponItemBondOfHero(hero.equipped.weapon, hero.id);
};

export const hasDragonBoneBondWeaponEquipped = (hero: Hero | null | undefined): boolean => {
  if (!hero) return false;
  if (!DRAGON_BONE_HERO_IDS.has(hero.id)) return false;
  return isHeroBondWeaponEquipped(hero);
};

export interface AggregatedBondPassives {
  partyAtkPct: number;
  partyDefPct: number;
  partyHpPct: number;
  partyCritRate: number;
  partySkillDmgPct: number;
  activeWeaponNames: string[];
}

/**
 * Suma las pasivas de equipo estilo Fate Bond CE de todos los héroes vivos en el campo
 * que tengan equipada su propia Arma de Afinidad Nv.10.
 */
export const getActivePartyBondPassives = (
  heroes: Hero[],
  alivePartyIds: string[],
  normalizeId?: (id: string) => string
): AggregatedBondPassives => {
  const result: AggregatedBondPassives = {
    partyAtkPct: 0,
    partyDefPct: 0,
    partyHpPct: 0,
    partyCritRate: 0,
    partySkillDmgPct: 0,
    activeWeaponNames: [],
  };
  const seen = new Set<string>();
  for (const rawId of alivePartyIds) {
    const norm = normalizeId ? normalizeId(rawId) : rawId;
    if (seen.has(norm)) continue;
    seen.add(norm);
    const hero = heroes.find(
      (h) => h.id === rawId || (normalizeId ? normalizeId(h.id) === norm : false)
    );
    if (!hero || !isHeroBondWeaponEquipped(hero)) continue;
    const spec = getHeroBondWeapon(hero.id, hero.name);
    result.partyAtkPct += spec.passive.partyAtkPct ?? 0;
    result.partyDefPct += spec.passive.partyDefPct ?? 0;
    result.partyHpPct += spec.passive.partyHpPct ?? 0;
    result.partyCritRate += spec.passive.partyCritRate ?? 0;
    result.partySkillDmgPct += spec.passive.partySkillDmgPct ?? 0;
    result.activeWeaponNames.push(spec.name);
  }
  return result;
};

export const buildBondWeaponShelfItem = (heroId: string, heroName?: string) => {
  const spec = getHeroBondWeapon(heroId, heroName);
  const dragonTag = spec.isDragonBone
    ? ' [Hueso de Dragón: modifica su aspecto de combate]'
    : '';
  return {
    id: spec.itemId,
    name: spec.name,
    category: 'equipment' as const,
    count: 1,
    icon: spec.icon,
    rarity: 'UR' as const,
    description: `Al equipar en ${spec.heroName}: ${spec.passiveSummary} mientras esté en el campo.${dragonTag} ${spec.lore}`,
    priceGold: 25000,
    level: 1,
    stats: { ...spec.stats },
  };
};
