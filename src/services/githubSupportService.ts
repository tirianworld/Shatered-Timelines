import type { Hero } from '../types/game';
import { safeStorage } from '../utils/storage';
import { apiUrl } from '../utils/api';
import {
  directLoadCommunitySupports,
  directPublishCommunitySupport,
  shouldUseDirectGitHub,
  type DirectCommunitySupportEntry,
} from './directGitHubClient';

export type CommunitySupportEntry = DirectCommunitySupportEntry;

const SUPPORTS_CACHE_KEY = 'cdd_community_supports_cache_v1';
const MY_SHARED_HERO_KEY = 'cdd_my_shared_support_hero_id_v1';
const PLAYER_UID_KEY = 'cdd_player_support_uid_v1';

export const getOrCreatePlayerSupportUid = (): string => {
  try {
    const existing = safeStorage.getItem(PLAYER_UID_KEY);
    if (existing && existing.length >= 6) return existing;
    const created = `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    safeStorage.setItem(PLAYER_UID_KEY, created);
    return created;
  } catch {
    return 'plr_local';
  }
};

export const getSavedSharedSupportHeroId = (): string | null => {
  try {
    return safeStorage.getItem(MY_SHARED_HERO_KEY) || null;
  } catch {
    return null;
  }
};

export const setSavedSharedSupportHeroId = (heroId: string): void => {
  try {
    safeStorage.setItem(MY_SHARED_HERO_KEY, heroId);
  } catch {
    // ignore
  }
};

/**
 * Aventureros invitados de referencia cuando aún hay pocos jugadores publicados en GitHub.
 * En cuanto otros jugadores suben sus héroes a data/supports.json en GitHub, aparecen primero.
 */
const FALLBACK_GUEST_SUPPORTS: CommunitySupportEntry[] = [
  {
    id: 'guest_tirian_arlem_diaz',
    ownerId: 'guest_tirian',
    ownerName: 'Tirian',
    heroId: 'arlem_diaz',
    heroName: 'Arlem Díaz',
    rarity: 'SSR',
    attribute: 'Sagrado',
    level: 28,
    stars: 5,
    ultimateLevel: 3,
    cc: 4820,
    stats: { hp: 3890, attack: 1120, defense: 640 },
    updatedAt: 1796000000000,
    source: 'guest',
    greeting: '¡Que la música guíe la expedición!',
  },
  {
    id: 'guest_valeria_roxanne',
    ownerId: 'guest_valeria',
    ownerName: 'Valeria',
    heroId: 'roxanne',
    heroName: 'Roxanne',
    rarity: 'SSR',
    attribute: 'Arcano',
    level: 24,
    stars: 5,
    ultimateLevel: 2,
    cc: 4310,
    stats: { hp: 3120, attack: 1090, defense: 510 },
    updatedAt: 1795990000000,
    source: 'guest',
    greeting: 'Inspiración bárdica lista para subir cartas.',
  },
  {
    id: 'guest_dorn_edacorn',
    ownerId: 'guest_dorn',
    ownerName: 'Sir Dorn',
    heroId: 'edacorn',
    heroName: 'Edacorn',
    rarity: 'SR',
    attribute: 'Natural',
    level: 22,
    stars: 5,
    ultimateLevel: 3,
    cc: 4180,
    stats: { hp: 3980, attack: 890, defense: 720 },
    updatedAt: 1795980000000,
    source: 'guest',
    greeting: 'Mi escudo aguanta cualquier golpe.',
  },
  {
    id: 'guest_nyx_raxxar',
    ownerId: 'guest_nyx',
    ownerName: 'Nyx',
    heroId: 'raxxar',
    heroName: 'Raxxar',
    rarity: 'SSR',
    attribute: 'Profano',
    level: 26,
    stars: 5,
    ultimateLevel: 2,
    cc: 4690,
    stats: { hp: 3440, attack: 1210, defense: 560 },
    updatedAt: 1795970000000,
    source: 'guest',
    greeting: 'Furia infernal al servicio del grupo.',
  },
  {
    id: 'guest_kaled_lymeir',
    ownerId: 'guest_kaled',
    ownerName: 'Kaled',
    heroId: 'lymeir',
    heroName: 'Lymeir',
    rarity: 'SR',
    attribute: 'Arcano',
    level: 19,
    stars: 4,
    ultimateLevel: 2,
    cc: 3560,
    stats: { hp: 2890, attack: 940, defense: 470 },
    updatedAt: 1795960000000,
    source: 'guest',
    greeting: 'El farol arcano purifica cualquier maldición.',
  },
  {
    id: 'guest_bram_pepe_loux',
    ownerId: 'guest_bram',
    ownerName: 'Bram',
    heroId: 'pepe_loux',
    heroName: 'Pepe Loux',
    rarity: 'SR',
    attribute: 'Natural',
    level: 21,
    stars: 4,
    ultimateLevel: 2,
    cc: 3840,
    stats: { hp: 3650, attack: 830, defense: 690 },
    updatedAt: 1795950000000,
    source: 'guest',
    greeting: '¡En formación y a por el jefe!',
  },
];

const readLocalCache = (): CommunitySupportEntry[] => {
  try {
    const raw = safeStorage.getItem(SUPPORTS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeLocalCache = (entries: CommunitySupportEntry[]) => {
  try {
    safeStorage.setItem(SUPPORTS_CACHE_KEY, JSON.stringify(entries.slice(0, 80)));
  } catch {
    // ignore
  }
};

export const buildSupportEntryFromHero = (
  hero: Hero,
  ownerId: string,
  ownerName: string,
  skinId?: string
): CommunitySupportEntry => {
  const hp = Math.round(hero.stats.maxHp);
  const attack = Math.round(hero.stats.attack);
  const defense = Math.round(hero.stats.defense);
  const level = Math.max(1, hero.level ?? 1);
  const stars = Math.min(5, Math.max(1, hero.stars ?? 4));
  const cc = Math.round(hp * 0.4 + attack * 2.2 + defense * 1.8 + (level - 1) * 45 + stars * 120);
  return {
    id: `${ownerId}_${hero.id}`,
    ownerId,
    ownerName: ownerName.trim() || 'Aventurero',
    heroId: hero.id,
    heroName: hero.name,
    rarity: hero.rarity,
    attribute: hero.attribute,
    level,
    stars,
    ultimateLevel: Math.min(6, Math.max(1, hero.ultimateLevel ?? 1)),
    cc,
    stats: { hp, attack, defense },
    skinId,
    updatedAt: Date.now(),
    source: 'github',
  };
};

export const loadCommunitySupports = async (
  excludeOwnerId?: string
): Promise<{
  entries: CommunitySupportEntry[];
  source: 'github' | 'local';
  githubCount: number;
}> => {
  let remoteEntries: CommunitySupportEntry[] = [];
  let source: 'github' | 'local' = 'local';

  if (shouldUseDirectGitHub()) {
    const direct = await directLoadCommunitySupports();
    remoteEntries = direct.supports;
    source = direct.source;
  } else {
    try {
      const res = await fetch(apiUrl('/api/supports'), { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.supports)) {
          remoteEntries = json.supports;
          source = json.source === 'github' ? 'github' : 'local';
        }
      }
    } catch {
      // Fallback directo a GitHub raw si no hay backend local
      const direct = await directLoadCommunitySupports();
      remoteEntries = direct.supports;
      source = direct.source;
    }
  }

  const cached = readLocalCache();
  const byId = new Map<string, CommunitySupportEntry>();
  for (const item of cached) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of remoteEntries) {
    if (item?.id) byId.set(item.id, { ...item, source: 'github' });
  }

  const realUsers = Array.from(byId.values()).filter(
    (e) => e.source !== 'guest' && (!excludeOwnerId || e.ownerId !== excludeOwnerId)
  );
  if (remoteEntries.length > 0) {
    writeLocalCache(Array.from(byId.values()));
  }

  // Combinar jugadores reales de GitHub primero + invitados si hay menos de 6 sugerencias
  const combined: CommunitySupportEntry[] = [...realUsers].sort((a, b) => b.cc - a.cc);
  const existingHeroOwners = new Set(combined.map((e) => e.id));
  for (const guest of FALLBACK_GUEST_SUPPORTS) {
    if (combined.length >= 12) break;
    if (!existingHeroOwners.has(guest.id)) {
      combined.push(guest);
    }
  }

  return {
    entries: combined,
    source,
    githubCount: realUsers.length,
  };
};

export const publishMySupportHero = async (
  entry: CommunitySupportEntry
): Promise<{ synced: boolean; message: string }> => {
  setSavedSharedSupportHeroId(entry.heroId);
  const cached = readLocalCache().filter((e) => e.ownerId !== entry.ownerId);
  writeLocalCache([entry, ...cached]);

  if (shouldUseDirectGitHub()) {
    const res = await directPublishCommunitySupport(entry);
    return { synced: res.synced, message: res.message };
  }

  try {
    const res = await fetch(apiUrl('/api/supports/publish'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry }),
    });
    if (res.ok) {
      const json = await res.json();
      return {
        synced: Boolean(json?.synced),
        message: json?.message || 'Héroe compartido con la comunidad.',
      };
    }
  } catch {
    // fallback directo
    const direct = await directPublishCommunitySupport(entry);
    return { synced: direct.synced, message: direct.message };
  }

  return {
    synced: false,
    message: 'Héroe guardado en tu dispositivo.',
  };
};
