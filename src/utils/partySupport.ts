import { Hero } from '../types/game';
import { getHeroById } from '../data/heroesData';

export const SUPPORT_BASE_RATE = 0.1;
export const SUPPORT_SYNERGY_RATE = 0.2;

const ALBA_DORADA_SET = new Set<string>([
  'prometeo',
  'raxxar',
  'barled',
  'ragnavaldr',
  'kairon',
  'smurph_draco',
]);

interface NamedSynergyPair {
  heroes: [string, string];
  label: string;
}

const NAMED_SYNERGY_PAIRS: NamedSynergyPair[] = [
  { heroes: ['prometeo', 'kairon'], label: 'Fuego y Plomo' },
  { heroes: ['prometeo', 'smurph_draco'], label: 'Sangre Dracónica' },
  { heroes: ['prometeo', 'ragnavaldr'], label: 'Llama y Escarcha' },
  { heroes: ['raxxar', 'barled'], label: 'Alba Dorada' },
  { heroes: ['ragnavaldr', 'smurph_draco'], label: 'Cielo y Páramo' },
  { heroes: ['kairon', 'barled'], label: 'Compás Errante' },
  { heroes: ['edacorn', 'arlem_diaz'], label: 'Guardia y Trovador' },
  { heroes: ['edacorn', 'sven'], label: 'Muralla de Icespear' },
  { heroes: ['edacorn', 'borroco'], label: 'Acero y Hierro Negro' },
  { heroes: ['pepe_loux', 'magordito'], label: 'Pacto de la Casa Loux' },
  { heroes: ['arlem_diaz', 'roxanne'], label: 'Dúo de Laúd y Lira' },
  { heroes: ['roxanne', 'barled'], label: 'Acordes del Destino' },
  { heroes: ['el_baron', 'midas_nina'], label: 'Oro y Sombra' },
  { heroes: ['el_baron', 'giovani'], label: 'Sindicato Clandestino' },
  { heroes: ['chispo_deez', 'arthorius'], label: 'Bastión Sagrado' },
  { heroes: ['aeliana', 'whisky'], label: 'Códice Estelar' },
  { heroes: ['aeliana', 'kaladin'], label: 'Tormenta Astral' },
  { heroes: ['alma_fellas', 'kurogame'], label: 'Custodios del Manantial' },
  { heroes: ['gromock', 'onan'], label: 'Clanes del Páramo' },
  { heroes: ['widow', 'giovani'], label: 'Sombras del Subsuelo' },
  { heroes: ['luminor', 'arthorius'], label: 'Juramento Real' },
  { heroes: ['wrathion', 'smurph_draco'], label: 'Linaje de Dragones' },
  { heroes: ['stariax', 'el_baron'], label: 'Filo y Contrato' },
  { heroes: ['stariax', 'widow'], label: 'Dagas del Subsuelo' },
  { heroes: ['stariax', 'gromock'], label: 'Furia Sin Tregua' },
  { heroes: ['perseo', 'prometeo'], label: 'Hielo y Fuego' },
  { heroes: ['perseo', 'ragnavaldr'], label: 'Escarcha Eterna' },
  { heroes: ['perseo', 'stariax'], label: 'Filos del Abismo' },
  { heroes: ['mongraal', 'kairon'], label: 'Plomo Pesado' },
  { heroes: ['mongraal', 'prometeo'], label: 'Cuernos y Pólvora' },
  { heroes: ['mongraal', 'perseo'], label: 'Pacto Tiefling' },
  { heroes: ['lymeir', 'aeliana'], label: 'Códice del Consejo' },
  { heroes: ['lymeir', 'whisky'], label: 'Plumas del Horizonte' },
  { heroes: ['lymeir', 'kaladin'], label: 'Farol y Tempestad' },
];

export interface SupportSynergyResult {
  hasSynergy: boolean;
  label: string | null;
  rate: number;
}

export interface SupportStatBonus {
  hpBonus: number;
  attackBonus: number;
  defenseBonus: number;
  hasSynergy: boolean;
  synergyLabel: string | null;
  transferPct: number;
}

export const normalizeSupportHeroId = (heroId: string): string => {
  if (heroId === 'smurph') return 'smurph_draco';
  if (heroId === 'arlem') return 'arlem_diaz';
  if (heroId === 'chispo') return 'chispo_deez';
  if (heroId === 'giovani_vazquez') return 'giovani';
  return heroId;
};

export function getSupportSynergy(
  mainHeroId: string | null | undefined,
  supportHeroId: string | null | undefined
): SupportSynergyResult {
  if (!mainHeroId || !supportHeroId) {
    return { hasSynergy: false, label: null, rate: SUPPORT_BASE_RATE };
  }

  const a = normalizeSupportHeroId(mainHeroId);
  const b = normalizeSupportHeroId(supportHeroId);

  if (a === b) {
    return { hasSynergy: false, label: null, rate: 0 };
  }

  const named = NAMED_SYNERGY_PAIRS.find(
    ({ heroes: [h1, h2] }) => (h1 === a && h2 === b) || (h1 === b && h2 === a)
  );
  if (named) {
    return {
      hasSynergy: true,
      label: named.label,
      rate: SUPPORT_SYNERGY_RATE,
    };
  }

  const heroA = getHeroById(a);
  const heroB = getHeroById(b);
  if (heroA?.alliance && heroB?.alliance && heroA.alliance === heroB.alliance) {
    return {
      hasSynergy: true,
      label: heroA.alliance,
      rate: SUPPORT_SYNERGY_RATE,
    };
  }

  if (ALBA_DORADA_SET.has(a) && ALBA_DORADA_SET.has(b)) {
    return {
      hasSynergy: true,
      label: 'Alba Dorada',
      rate: SUPPORT_SYNERGY_RATE,
    };
  }

  return {
    hasSynergy: false,
    label: null,
    rate: SUPPORT_BASE_RATE,
  };
}

export function computeSupportStatBonus(
  mainHeroId: string | null | undefined,
  supportHero: Pick<Hero, 'id' | 'stats'> | { id: string; hp: number; attack: number; defense: number } | null | undefined
): SupportStatBonus | null {
  if (!mainHeroId || !supportHero) return null;

  const synergy = getSupportSynergy(mainHeroId, supportHero.id);
  if (synergy.rate <= 0) return null;

  const baseHp = 'stats' in supportHero ? supportHero.stats.maxHp : supportHero.hp;
  const baseAttack = 'stats' in supportHero ? supportHero.stats.attack : supportHero.attack;
  const baseDefense = 'stats' in supportHero ? supportHero.stats.defense : supportHero.defense;

  return {
    hpBonus: Math.max(1, Math.round(baseHp * synergy.rate)),
    attackBonus: Math.max(1, Math.round(baseAttack * synergy.rate)),
    defenseBonus: Math.max(1, Math.round(baseDefense * synergy.rate)),
    hasSynergy: synergy.hasSynergy,
    synergyLabel: synergy.label,
    transferPct: Math.round(synergy.rate * 100),
  };
}

export function getCombatSlotSupportBonus(
  heroId: string,
  team: (string | null)[],
  teamSupports: (string | null)[],
  heroes: Hero[]
): SupportStatBonus | null {
  const normalizedTarget = normalizeSupportHeroId(heroId);
  const slotIdx = team.findIndex(
    (id) => Boolean(id) && normalizeSupportHeroId(id as string) === normalizedTarget
  );
  if (slotIdx === -1) return null;

  const supportId = teamSupports[slotIdx];
  if (!supportId) return null;

  const normalizedSupport = normalizeSupportHeroId(supportId);
  if (normalizedSupport === normalizedTarget) return null;

  const supportHero =
    heroes.find((h) => normalizeSupportHeroId(h.id) === normalizedSupport) ??
    getHeroById(normalizedSupport);

  return computeSupportStatBonus(normalizedTarget, supportHero);
}
