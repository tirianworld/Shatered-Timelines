import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Hero, SummonBanner, GachaEntry, PatrolMission, InventoryItem, EquipmentItem } from '../types/game';
import { INITIAL_HEROES, STARTER_HERO_IDS, TEMPORARILY_DISABLED_HERO_IDS, getHeroById } from '../data/heroesData';
import {
  NEW_PLAYER_EVENT_DAYS,
  NEW_PLAYER_EVENT_STEPS,
  NEW_PLAYER_HERO_CHOICES,
} from '../data/newPlayerEventData';
import { BANNERS, PATROLS, INITIAL_INVENTORY, INITIAL_EQUIPMENT, SHOP_ITEMS, GACHA_WEAPONS, LATENTES_BANNER_HERO_IDS, LATENTES_WEAPON_SHARE, AVALON_BANNER_HERO_IDS, TIEFLINGS_BANNER_HERO_IDS, rollLatentesWeapon } from '../data/gameContent';
import { DAILY_REWARDS } from '../data/dailyRewardsData';
import { DAILY_PRESENTERS, DEFAULT_PRESENTER_ID } from '../data/dailyRewardPresenters';
import { sound } from '../services/soundService';
import { canHeroEquipWeapon } from '../data/heroWeaponTypes';
import {
  clearGoldRunMission,
  GOLD_RUN_BOONS,
  GOLD_RUN_CHAPTER_MISSIONS,
  GOLD_RUN_LEVELS_PER_CHAPTER,
  goldRunLevelMissionId,
  loadGoldRun,
  saveGoldRun,
} from '../data/goldRun';
import { safeStorage, safeGetJSON, safeSetJSONDeferred } from '../utils/storage';
import { playGames } from '../services/playGamesService';
import type { ItemSourceQuery, ShopCategoryTarget } from '../data/itemSources';
import { normalizeKitchenAssetPath } from '../data/cookingData';
import {
  EQUIPPED_SKINS_STORAGE_KEY,
  HERO_SKINS_BY_HERO,
  LEGACY_UNLOCKED_SKINS_KEY,
  UNLOCKED_SKINS_STORAGE_KEY,
  getHeroEffectivePortrait,
  getHeroSkinDefinition,
  heroHasSkins,
  normalizeSkinHeroId,
} from '../data/heroSkins';

interface ActivePatrol {
  patrolId: string;
  heroIds: string[];
  startTime: number;
  endTime: number;
}

export interface MailItem {
  id: string;
  sender: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
  claimed: boolean;
  rewardGold?: number;
  rewardCrystals?: number;
  category?: 'system' | 'social' | 'reward';
}

export interface ShelfItem {
  id: string;
  name: string;
  category: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
  count: number;
  icon: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  description: string;
  priceGold: number;
  effectType?: 'xp' | 'gold' | 'stat';
  effectValue?: number;
  level?: number;
  stats?: {
    attack?: number;
    defense?: number;
    hp?: number;
    speed?: number;
    critRate?: number;
  };
  equipId?: string;
}

/** Deduce la categoría de una pieza a partir de su nombre e icono. */
export const guessEquipmentType = (name: string, icon: string): EquipmentItem['type'] => {
  const text = `${name} ${icon}`.toLowerCase();
  if (/casco|yelmo|corona|capucha|sombrero|celada/.test(text)) return 'helmet';
  if (/armadura|coraza|peto|pechera|cota|malla|t[uú]nica|escudo|faldar|abrigo|piel|capa|manto/.test(text)) return 'armor';
  if (/anillo|sortija|sello/.test(text)) return 'ring';
  if (/amuleto|talism[aá]n|abalorio|colgante|collar|brazal|guante|pendiente/.test(text)) return 'accessory';
  return 'weapon';
};

/** Identifica si un objeto de estantería es equipo individual (no se apila: cada pieza va por separado). */
export const isWeaponShelfItem = (
  item: Pick<ShelfItem, 'id' | 'name' | 'category' | 'icon'>
): boolean => {
  if (item.category !== 'equipment') return false;
  const text = `${item.id || ''} ${item.name} ${item.icon || ''}`.toLowerCase();
  return !/aceite|encantamiento/.test(text);
};

/** Identifica piezas de equipo mejorables desde el detalle del objeto. */
export const isUpgradableShelfEquipment = (
  item: Pick<ShelfItem, 'id' | 'name' | 'category' | 'icon'>
): boolean => {
  if (item.category !== 'equipment') return false;
  const text = `${item.id || ''} ${item.name} ${item.icon || ''}`.toLowerCase();
  return !/aceite|encantamiento/.test(text);
};

/** Calcula estadísticas base orientativas según rareza y nivel para piezas de estantería. */
export const getDefaultEquipmentStats = (
  item: Pick<ShelfItem, 'name' | 'icon' | 'rarity' | 'level'>
): NonNullable<ShelfItem['stats']> => {
  const type = guessEquipmentType(item.name, item.icon);
  const lvl = Math.max(1, item.level ?? 1);
  const mult = Math.pow(1.15, lvl - 1);
  const rarityIdx = item.rarity === 'UR' ? 3 : item.rarity === 'SSR' ? 2 : item.rarity === 'SR' ? 1 : 0;

  if (type === 'weapon') {
    const baseAtk = [24, 42, 72, 105][rarityIdx];
    return { attack: Math.round(baseAtk * mult) };
  }
  if (type === 'armor' || type === 'helmet') {
    const baseDef = [16, 28, 48, 72][rarityIdx];
    const baseHp = [90, 160, 260, 400][rarityIdx];
    return {
      defense: Math.round(baseDef * mult),
      hp: Math.round(baseHp * mult),
    };
  }
  const baseAtk = [14, 24, 40, 62][rarityIdx];
  const baseDef = [10, 18, 30, 46][rarityIdx];
  return {
    attack: Math.round(baseAtk * mult),
    defense: Math.round(baseDef * mult),
  };
};

/** Coste de oro para subir un nivel de equipo en estantería. */
export const getShelfEquipmentUpgradeCost = (level: number): number =>
  Math.max(1, Math.floor(level)) * 400;

/** Desapila armas antiguas guardadas con count > 1 para que vayan siempre de 1 en 1. */
const unstackWeaponShelfItems = (rawItems: ShelfItem[]): ShelfItem[] => {
  const seenIds = new Set<string>();
  const result: ShelfItem[] = [];

  for (const raw of rawItems) {
    if (!raw) continue;
    const item: ShelfItem = raw.icon
      ? { ...raw, icon: normalizeKitchenAssetPath(raw.icon) }
      : { ...raw };

    if (isWeaponShelfItem(item)) {
      const qty = Math.max(1, Math.floor(item.count || 1));
      const level = Math.max(1, item.level ?? 1);
      const baseStats =
        item.stats &&
        (item.stats.attack ||
          item.stats.defense ||
          item.stats.hp ||
          item.stats.speed ||
          item.stats.critRate)
          ? { ...item.stats }
          : getDefaultEquipmentStats({ ...item, level });

      for (let i = 0; i < qty; i++) {
        let nextId = item.id;
        if (i > 0 || seenIds.has(nextId)) {
          do {
            nextId = `${item.id}__u${i}_${Math.random().toString(36).slice(2, 7)}`;
          } while (seenIds.has(nextId));
        }
        seenIds.add(nextId);
        result.push({
          ...item,
          id: nextId,
          count: 1,
          level,
          stats: { ...baseStats },
          equipId: i === 0 ? item.equipId : undefined,
        });
      }
    } else {
      let nextId = item.id;
      if (seenIds.has(nextId)) {
        do {
          nextId = `${item.id}__${Math.random().toString(36).slice(2, 7)}`;
        } while (seenIds.has(nextId));
      }
      seenIds.add(nextId);
      result.push({ ...item, id: nextId });
    }
  }

  return result;
};

export type PendingMissionLaunch = {
  missionId: string;
  destination: 'story' | 'combat' | 'drinking_contest' | 'door_breach';
  difficultyTier?: 1 | 2 | 3;
  heroIds?: string[];
};

export type HeroXpGainResult = {
  heroId: string;
  heroName: string;
  xpGained: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
  currentXp: number;
  xpToNextLevel: number;
};

export type HeroXpNotice = {
  id: number;
  source: 'kill' | 'mission' | 'patrol' | 'item';
  label: string;
  xpGained: number;
  results: HeroXpGainResult[];
};

export type PendingEquipmentUpgrade = {
  shelfItemId: string;
  equipId?: string;
  itemName: string;
  itemType: EquipmentItem['type'];
};

interface GameContextType {
  gold: number;
  summonCrystals: number;
  astralShards: number;
  tieflingTickets: number;
  playerName: string;
  setPlayerName: (name: string) => void;
  heroes: Hero[];
  team: (string | null)[]; // 4 slots
  teamSupports: (string | null)[]; // 4 support slots matching each party slot
  inventory: InventoryItem[];
  shelfInventory: ShelfItem[];
  addShelfItem: (item: {
    id?: string;
    name: string;
    category?: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
    count?: number;
    icon: string;
    description?: string;
    rarity?: 'R' | 'SR' | 'SSR' | 'UR';
    priceGold?: number;
    effectType?: 'xp' | 'gold' | 'stat';
    effectValue?: number;
    level?: number;
    stats?: ShelfItem['stats'];
    equipId?: string;
  }) => void;
  consumeShelfItem: (itemId: string) => boolean;
  sellShelfItem: (itemId: string, quantity?: number) => boolean;
  removeShelfItem: (itemId: string, count?: number) => boolean;
  upgradeShelfItem: (itemId: string) => boolean;
  resetInventory: () => void;
  getMaterialCount: (icon: string, name?: string) => number;
  deductMaterials: (requirements: { icon: string; name?: string; count: number }[]) => boolean;
  equipment: EquipmentItem[];
  /** Inventario de equipo completo: piezas equipables + objetos de la estantería (forjados/comprados). */
  getOwnedEquipment: () => EquipmentItem[];
  activePatrols: ActivePatrol[];
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  navigateTo: (tab: string, replacePrev?: boolean) => void;
  goBack: () => void;
  activeSanctuary: 'icespear' | 'mercado_negro';
  setActiveSanctuary: (sanctuary: 'icespear' | 'mercado_negro') => void;
  activeWorldPlane: 'plano_material' | 'plano_suenos';
  setActiveWorldPlane: (plane: 'plano_material' | 'plano_suenos') => void;
  isDreamPlaneUnlocked: boolean;
  isColiseoEventUnlocked: boolean;
  selectedBanner: SummonBanner;
  setSelectedBanner: (banner: SummonBanner) => void;
  questProgress: {
    chapter: number;
    completedMissions: string[];
    stars: Record<string, number>;
    allMissionsCompleted?: boolean;
  };
  isMissionCompleted: (missionId: string) => boolean;
  activeQuestTome: string | null;
  setActiveQuestTome: (tomeId: string | null) => void;
  activeQuestChapter: number;
  setActiveQuestChapter: (chapter: number) => void;
  completeQuestMission: (missionId: string, stars: number) => void;
  restoreQuestChapterCheckpoint: () => boolean;
  completeAllMissions: () => void;
  selectedCombatMissionId: string | null;
  setSelectedCombatMissionId: (id: string | null) => void;
  selectedCombatDifficulty: 1 | 2 | 3;
  setSelectedCombatDifficulty: (tier: 1 | 2 | 3) => void;
  // Misión elegida que espera a que el jugador confirme su equipo en el selector de héroes.
  pendingMissionLaunch: PendingMissionLaunch | null;
  setPendingMissionLaunch: (launch: PendingMissionLaunch | null) => void;
  // Héroe único elegido para misiones individuales (ej. concurso de bebida).
  soloMissionHeroId: string | null;
  setSoloMissionHeroId: (id: string | null) => void;
  // Mailbox & Options
  isMailboxOpen: boolean;
  setIsMailboxOpen: (open: boolean) => void;
  isOptionsOpen: boolean;
  setIsOptionsOpen: (open: boolean) => void;
  previewSummonRarity: 'R' | 'SR' | 'SSR' | 'UR' | null;
  setPreviewSummonRarity: (rarity: 'R' | 'SR' | 'SSR' | 'UR' | null) => void;
  // Google Play Games
  isPlayGamesOpen: boolean;
  setIsPlayGamesOpen: (open: boolean) => void;
  openPlayGames: () => void;
  mailItems: MailItem[];
  claimMailReward: (id: string) => void;
  addMailItem: (
    mail: Omit<MailItem, 'id' | 'date' | 'read' | 'claimed'> & {
      id?: string;
      date?: string;
      read?: boolean;
      claimed?: boolean;
    }
  ) => void;
  deleteMailItem: (id: string) => void;
  // Recompensas diarias
  isDailyRewardsOpen: boolean;
  setIsDailyRewardsOpen: (open: boolean) => void;
  dailyRewardAvailable: boolean;
  dailyRewardDay: number;
  dailyRewardStreak: number;
  dailyRewardClaimedToday: boolean;
  dailyRewardTotalClaims: number;
  dailyRewardPresenterId: string;
  setDailyRewardPresenter: (presenterId: string) => void;
  claimDailyReward: () => boolean;
  // Evento de Bienvenida (nuevos jugadores)
  isNewPlayerEventOpen: boolean;
  openNewPlayerEvent: () => void;
  closeNewPlayerEvent: () => void;
  maybeOpenNewPlayerEventAfterDaily: () => void;
  newPlayerEventClaimedCount: number;
  newPlayerEventUnlockedSteps: number;
  newPlayerEventClaimable: number;
  newPlayerEventDaysLeft: number;
  newPlayerEventChosenHeroId: string | null;
  newPlayerEventFinished: boolean;
  claimNewPlayerEventStep: () => boolean;
  chooseNewPlayerEventHero: (heroId: string) => boolean;
  unlockHero: (heroId: string) => boolean;
  // Forge navigation state
  forgeCategory: string;
  setForgeCategory: (cat: string) => void;
  forgeSubcategory: string | null;
  setForgeSubcategory: (sub: string | null) => void;
  // Guía global "Dónde conseguir" (estilo 7DS) y deep-link de Tienda
  itemSourceQuery: ItemSourceQuery | null;
  openItemSource: (query: ItemSourceQuery) => void;
  closeItemSource: () => void;
  pendingShopCategory: ShopCategoryTarget | null;
  setPendingShopCategory: (cat: ShopCategoryTarget | null) => void;
  pendingEquipmentUpgrade: PendingEquipmentUpgrade | null;
  openEquipmentUpgradeFromInventory: (item: ShelfItem) => void;
  openForgeEquipmentUpgrade: (item?: EquipmentItem | null) => void;
  clearPendingEquipmentUpgrade: () => void;
  isForgeUpgradeOpen: boolean;
  setIsForgeUpgradeOpen: (open: boolean) => void;
  // Actions
  addGold: (amt: number) => void;
  addCrystals: (amt: number) => void;
  addSummonCrystals: (amt: number) => void;
  addAstralShards: (amt: number) => void;
  addTieflingTickets: (amt: number) => void;
  setTeamSlot: (slotIndex: number, heroId: string | null) => void;
  setEntireTeam: (heroIds: (string | null)[]) => void;
  setSupportSlot: (slotIndex: number, heroId: string | null) => void;
  setEntireTeamSupports: (heroIds: (string | null)[]) => void;
  summon: (bannerId: string, count: number) => { pulled: Hero[]; duplicates: number; bonusCoins: number; entries: GachaEntry[] };
  levelUpHero: (heroId: string) => boolean;
  grantHeroXp: (
    heroIds: string[],
    xpAmount: number,
    options?: { source?: 'kill' | 'mission' | 'patrol' | 'item'; label?: string; silent?: boolean }
  ) => HeroXpGainResult[];
  drainHeroXp: (heroId: string, xpLoss: number) => { actualLost: number; remainingXp: number };
  recentXpNotice: HeroXpNotice | null;
  clearRecentXpNotice: () => void;
  startPatrol: (patrolId: string, heroIds: string[]) => boolean;
  claimPatrol: (patrolId: string) => boolean;
  equipHeroItem: (heroId: string, equipId: string) => void;
  unequipHeroItem: (heroId: string, slot: 'weapon' | 'armor' | 'helmet' | 'ring' | 'accessory') => void;
  upgradeEquipmentItem: (equipId: string, gemCostOverride?: number) => boolean;
  forgeNewEquipment: (type: 'weapon' | 'armor' | 'ring') => boolean;
  /** Guarda en el inventario de equipo una pieza fabricada en la forja. */
  addForgedEquipment: (item: Omit<EquipmentItem, 'id'>) => EquipmentItem;
  buyShopItem: (itemId: string) => boolean;
  addInventoryItem: (itemId: string, count?: number) => void;
  useInventoryItem: (itemId: string, heroId?: string) => boolean;
  /** Sube una estrella gastando los materiales indicados y el oro del Despertar. */
  awakenHero: (heroId: string, materials: { id: string; count: number }[], goldCost: number) => boolean;
  /** Mejora el movimiento definitivo gastando 1 dupe del héroe y oro o cristales del recuerdo. */
  upgradeHeroUltimate: (heroId: string, payment: 'gold' | 'crystals') => boolean;
  /** Asciende la rareza del héroe (R→SR o SR→SSR, máx. SSR) cuando tiene Nv.60, 5★ y Ult.6. Reinicia a Nv.1/★1/Ult.1 con mayores stats base y desbloquea skin. */
  evolveHeroRarity: (heroId: string) => {
    ok: boolean;
    nextRarity?: 'SR' | 'SSR';
    unlockedSkinName?: string;
  };
  equippedSkins: Record<string, string>;
  unlockedSkins: Record<string, string[]>;
  getEquippedSkinId: (heroId: string) => string;
  isSkinUnlocked: (heroId: string, skinId: string) => boolean;
  unlockHeroSkin: (heroId: string, skinId: string) => void;
  equipHeroSkin: (heroId: string, skinId: string) => boolean;
  unlockedPassives: Record<string, boolean>;
  isHeroPassiveUnlocked: (heroId: string) => boolean;
  unlockHeroPassive: (heroId: string) => void;
  setHeroes: React.Dispatch<React.SetStateAction<Hero[]>>;
  banners: SummonBanner[];
  setBanners: React.Dispatch<React.SetStateAction<SummonBanner[]>>;
  isGitHubManagerOpen: boolean;
  setIsGitHubManagerOpen: (open: boolean) => void;
  claimIdleEarnings: () => number;
  idleEarningsAvailable: number;
  resetAllData: () => void;
  restoreGameState: (saved: any) => boolean;
}

const STORAGE_KEY = 'cdd_gacha_2_save_v1';

/** Tope de oro, gemas y cristales del recuerdo. */
export const MAX_CURRENCY = 99_999_999;
const clampCurrency = (value: number) =>
  Math.min(MAX_CURRENCY, Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));

/** Devuelve los nombres de las divisas de una recompensa que ya están al máximo (99.999.999). */
export const getMaxedCurrenciesForReward = (
  current: {
    gold: number;
    summonCrystals: number;
    astralShards: number;
    tieflingTickets?: number;
  },
  reward: {
    gold?: number;
    summonCrystals?: number;
    astralShards?: number;
    tieflingTickets?: number;
  }
): string[] => {
  const maxed: string[] = [];
  if ((reward.gold ?? 0) > 0 && current.gold >= MAX_CURRENCY) maxed.push('Oro');
  if ((reward.summonCrystals ?? 0) > 0 && current.summonCrystals >= MAX_CURRENCY) maxed.push('Diamantes');
  if ((reward.astralShards ?? 0) > 0 && current.astralShards >= MAX_CURRENCY) maxed.push('Fragmentos Astrales');
  if ((reward.tieflingTickets ?? 0) > 0 && (current.tieflingTickets ?? 0) >= MAX_CURRENCY) maxed.push('Tickets Tiefling');
  return maxed;
};

const DEFAULT_MAIL: MailItem[] = [
  {
    id: 'mail_welcome',
    sender: 'Capitán Gabriel',
    title: '¡Bienvenido al Bastión de Icespear!',
    body: 'Saludos, aventurero. Las tierras del norte son despiadadas, pero la guarnición te otorga estos suministros imperiales para tu viaje.',
    date: 'Hoy',
    read: false,
    claimed: false,
    rewardGold: 5000,
    rewardCrystals: 500,
  },
  {
    id: 'mail_cdd',
    sender: 'Culto a los Dragones',
    title: 'Tributo de las Cumbres Nevadas',
    body: 'Los ecos ancestrales despiertan en el pico helado. Acepta esta ofrenda en reconocimiento a tu valentía frente a las bestias.',
    date: 'Hoy',
    read: false,
    claimed: false,
    rewardGold: 3500,
    rewardCrystals: 350,
  },
  {
    id: 'mail_vigias',
    sender: 'Vigías de Ravenholm',
    title: 'Informe de Patrulla y Botín',
    body: 'Las rondas nocturnas han sido un éxito. Hemos asegurado el paso fronterizo y recuperado valiosas gemas de los asaltantes.',
    date: 'Ayer',
    read: false,
    claimed: false,
    rewardGold: 2500,
    rewardCrystals: 200,
  },
  {
    id: 'mail_magordito',
    sender: 'Magordito el Nigromante',
    title: 'Entrenamiento y Esencia de Muerte',
    body: 'Pásate por la taberna cuando gustes. Traigo nuevos pergaminos de almas y elixires revitalizantes para tus héroes.',
    date: 'Hace 2 días',
    read: false,
    claimed: false,
    rewardGold: 1000,
    rewardCrystals: 150,
  },
];

interface NewPlayerEventSave {
  startDate: string | null;
  claimedCount: number;
  chosenHeroId: string | null;
  lastShownDate: string | null;
}

interface DailyRewardSave {
  lastClaimDate: string | null;
  streak: number;
  totalClaims: number;
  presenterId: string;
}

/** Clave de fecha local (YYYY-MM-DD) para saber si ya se reclamó hoy. */
function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Días completos entre dos claves de fecha local (YYYY-MM-DD). */
function daysBetweenKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const from = Date.UTC(fy, fm - 1, fd);
  const to = Date.UTC(ty, tm - 1, td);
  return Math.round((to - from) / 86400000);
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const sanitizeTab = (saved: unknown): string => {
    const validTabs = ['quest', 'heroes', 'santuario', 'camp', 'draw', 'gacha', 'shop', 'forge', 'farm', 'tavern', 'cooking', 'bar', 'world', 'combat', 'patrol', 'inventory', 'auction', 'order', 'clan', 'social', 'mailbox'];
    if (typeof saved === 'string' && validTabs.includes(saved)) {
      return saved;
    }
    return 'quest';
  };

  const [currentTab, setCurrentTab] = useState<string>(() => {
    const saved = safeGetJSON<string>(`${STORAGE_KEY}_current_tab`, 'quest');
    return sanitizeTab(saved);
  });
  const [activeSanctuary, setActiveSanctuary] = useState<'icespear' | 'mercado_negro'>(() => {
    const saved = safeGetJSON<string>(`${STORAGE_KEY}_active_sanctuary`, 'icespear');
    return saved === 'mercado_negro' ? 'mercado_negro' : 'icespear';
  });

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_active_sanctuary`, JSON.stringify(activeSanctuary));
  }, [activeSanctuary]);

  const [activeWorldPlane, setActiveWorldPlane] = useState<'plano_material' | 'plano_suenos'>(() => {
    const saved = safeGetJSON<string>(`${STORAGE_KEY}_active_world_plane`, 'plano_material');
    return saved === 'plano_suenos' ? 'plano_suenos' : 'plano_material';
  });

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_active_world_plane`, JSON.stringify(activeWorldPlane));
  }, [activeWorldPlane]);

  const [historyStack, setHistoryStack] = useState<string[]>(['quest']);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_current_tab`, JSON.stringify(currentTab));
  }, [currentTab]);

  const [playerName, setPlayerName] = useState<string>(() => {
    const saved = safeGetJSON<string>(`${STORAGE_KEY}_player_name`, 'Zer0_NadA');
    return typeof saved === 'string' && saved.trim().length > 0 ? saved : 'Zer0_NadA';
  });

  // Load safely from storage or fallback defaults
  const [gold, setGold] = useState<number>(() => {
    const val = safeGetJSON<number>(`${STORAGE_KEY}_gold`, 99_999_999);
    return clampCurrency(typeof val === 'number' && !isNaN(val) ? val : 99_999_999);
  });

  const [summonCrystals, setSummonCrystals] = useState<number>(() => {
    const val = safeGetJSON<number>(`${STORAGE_KEY}_crystals`, 99999999);
    return clampCurrency(typeof val === 'number' && !isNaN(val) ? val : 99999999);
  });

  const [astralShards, setAstralShards] = useState<number>(() => {
    const val = safeGetJSON<number>(`${STORAGE_KEY}_shards`, 99999999);
    return clampCurrency(typeof val === 'number' && !isNaN(val) ? val : 99999999);
  });

  const [tieflingTickets, setTieflingTickets] = useState<number>(() => {
    const val = safeGetJSON<number>(`${STORAGE_KEY}_tiefling_tickets`, 20);
    return clampCurrency(typeof val === 'number' && !isNaN(val) ? val : 20);
  });

  const defaultUnlockedSkins = (): Record<string, string[]> =>
    Object.fromEntries(
      Object.entries(HERO_SKINS_BY_HERO).map(([heroKey, skins]) => [
        heroKey,
        skins.filter((s) => s.ownedByDefault).map((s) => s.id),
      ])
    );

  const [unlockedSkins, setUnlockedSkins] = useState<Record<string, string[]>>(() => {
    const defaults = defaultUnlockedSkins();
    const saved = safeGetJSON<Record<string, unknown> | null>(UNLOCKED_SKINS_STORAGE_KEY, null);
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      const next: Record<string, string[]> = {};
      for (const [heroKey, baseUnlocked] of Object.entries(defaults)) {
        const rawList = Array.isArray(saved[heroKey])
          ? (saved[heroKey] as unknown[]).filter((id): id is string => typeof id === 'string')
          : [];
        next[heroKey] = Array.from(new Set([...baseUnlocked, ...rawList]));
      }
      return next;
    }
    const legacy = safeGetJSON<unknown>(LEGACY_UNLOCKED_SKINS_KEY, null);
    if (Array.isArray(legacy)) {
      const legacyIds = legacy.filter((id): id is string => typeof id === 'string');
      return {
        ...defaults,
        arlem_diaz: Array.from(new Set([...(defaults.arlem_diaz ?? ['clasico']), ...legacyIds])),
      };
    }
    return defaults;
  });

  const [equippedSkins, setEquippedSkins] = useState<Record<string, string>>(() => {
    const saved = safeGetJSON<Record<string, unknown> | null>(EQUIPPED_SKINS_STORAGE_KEY, null);
    const next: Record<string, string> = {};
    for (const heroKey of Object.keys(HERO_SKINS_BY_HERO)) {
      const raw = saved?.[heroKey];
      next[heroKey] = typeof raw === 'string' && getHeroSkinDefinition(heroKey, raw) ? raw : 'clasico';
    }
    return next;
  });

  const UNLOCKED_PASSIVES_STORAGE_KEY = 'shattered_unlocked_passives_v1';
  const [unlockedPassives, setUnlockedPassives] = useState<Record<string, boolean>>(() => {
    const saved = safeGetJSON<Record<string, unknown> | null>(UNLOCKED_PASSIVES_STORAGE_KEY, null);
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      const next: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(saved)) {
        if (v === true) next[k] = true;
      }
      return next;
    }
    return {};
  });

  const isHeroPassiveUnlocked = (heroId: string): boolean => Boolean(unlockedPassives[heroId]);

  const unlockHeroPassive = (heroId: string): void => {
    if (!heroId) return;
    setUnlockedPassives((prev) => {
      if (prev[heroId]) return prev;
      const next = { ...prev, [heroId]: true };
      try {
        localStorage.setItem(UNLOCKED_PASSIVES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const [heroes, setHeroes] = useState<Hero[]>(() => {
    const saved = safeGetJSON<Hero[] | null>(`${STORAGE_KEY}_heroes`, null);
    if (!saved || !Array.isArray(saved) || saved.length === 0) {
      // Partida nueva: solo los héroes iniciales desbloqueados.
      return INITIAL_HEROES.filter((h) => STARTER_HERO_IDS.includes(h.id)).map((h) => ({
        ...h,
        portrait: getHeroEffectivePortrait(h.id, h.portrait, equippedSkins),
      }));
    }
    // Rehydrate saved heroes ensuring all required fields (skills, stats, equipped) exist
    const rehydrated = saved
      .filter((h) => h && !TEMPORARILY_DISABLED_HERO_IDS.has(h.id))
      .map((h) => {
      const canonical = INITIAL_HEROES.find((ih) => ih.id === h.id) || INITIAL_HEROES[0];
      const mergedStats = {
        ...canonical.stats,
        ...(h.stats || {}),
      };
      // Re-escala partidas guardadas antiguas de Mongraal (SR), Smurph Draco (R), Giovani (SR) y Lymeir (SR) preservando nivel y dupes
      let adjustedStars = h.stars ?? canonical.stars;
      const needsStatRescale =
        (h.id === 'mongraal' &&
          (h.rarity !== 'SR' || (mergedStats.speed === 122 && mergedStats.critDamage === 1.85))) ||
        (h.id === 'smurph_draco' &&
          (mergedStats.speed === 118 && mergedStats.critDamage === 1.75)) ||
        (h.id === 'giovani' &&
          (mergedStats.speed === 125 && mergedStats.critDamage === 1.75)) ||
        (h.id === 'lymeir' &&
          (h.rarity !== 'SR' || (mergedStats.speed === 124 && mergedStats.critDamage === 1.8)));
      if (needsStatRescale) {
        const lvlScale = Math.pow(1.08, Math.max(0, (h.level ?? 1) - 1));
        const dupeScale = Math.pow(1.05, Math.max(0, h.dupes ?? 0));
        mergedStats.maxHp = Math.round(canonical.stats.maxHp * lvlScale * dupeScale);
        mergedStats.hp = mergedStats.maxHp;
        mergedStats.attack = Math.round(canonical.stats.attack * lvlScale * dupeScale);
        mergedStats.defense = Math.round(canonical.stats.defense * lvlScale);
        mergedStats.speed = canonical.stats.speed;
        mergedStats.critRate = canonical.stats.critRate;
        mergedStats.critDamage = canonical.stats.critDamage;
        adjustedStars = Math.min(6, canonical.stars + Math.max(0, h.dupes ?? 0));
      } else if ((h.level ?? 1) > 1 && mergedStats.defense === canonical.stats.defense) {
        mergedStats.defense = Math.round(
          canonical.stats.defense * Math.pow(1.08, Math.max(0, (h.level ?? 1) - 1))
        );
      }
      return {
        ...canonical,
        ...h,
        stars: adjustedStars,
        portrait: getHeroEffectivePortrait(canonical.id, canonical.portrait, equippedSkins),
        stats: mergedStats,
        skills:
          h.id === 'magordito' || h.id === 'ragnavaldr' || h.id === 'kairon' || h.id === 'midas_nina' || h.id === 'stariax' || h.id === 'perseo' || h.id === 'mongraal' || h.id === 'lymeir'
            ? canonical.skills
            : Array.isArray(h.skills) && h.skills.length > 0
            ? h.skills
            : canonical.skills,
        title: canonical.title,
        heroClass: canonical.heroClass,
        alliance: canonical.alliance,
        // El atributo y el rango son datos de diseño, no de progresión: manda el catálogo.
        rarity: canonical.rarity,
        attribute: canonical.attribute,
        bio: canonical.bio,
        quote: canonical.quote,
        equipped: h.equipped && typeof h.equipped === 'object' ? h.equipped : {},
      };
    });

    // Ensure all canonical heroes (like Ragnavaldr) exist even if localStorage was created previously
    const existingIds = new Set(rehydrated.map((h) => h.id));
    const missingHeroes = INITIAL_HEROES.filter((ih) => !existingIds.has(ih.id)).map((h) => ({
      ...h,
      portrait: getHeroEffectivePortrait(h.id, h.portrait, equippedSkins),
    }));
    return [...rehydrated, ...missingHeroes];
  });

  const heroesRef = useRef<Hero[]>(heroes);
  heroesRef.current = heroes;
  const [recentXpNotice, setRecentXpNotice] = useState<HeroXpNotice | null>(null);
  const xpNoticeTimerRef = useRef<number | null>(null);
  const clearRecentXpNotice = () => {
    if (xpNoticeTimerRef.current !== null) {
      window.clearTimeout(xpNoticeTimerRef.current);
      xpNoticeTimerRef.current = null;
    }
    setRecentXpNotice(null);
  };

  const [team, setTeam] = useState<(string | null)[]>(() => {
    const saved = safeGetJSON<unknown>(`${STORAGE_KEY}_team`, null);
    if (Array.isArray(saved) && saved.length === 4) {
      return saved.map((id) =>
        typeof id === 'string' && !TEMPORARILY_DISABLED_HERO_IDS.has(id) ? id : null
      );
    }
    return ['edacorn', 'arlem_diaz', 'magordito', 'pepe_loux'];
  });

  const [teamSupports, setTeamSupports] = useState<(string | null)[]>(() => {
    const saved = safeGetJSON<unknown>(`${STORAGE_KEY}_team_supports`, null);
    if (Array.isArray(saved) && saved.length === 4) {
      return saved.map((id) =>
        typeof id === 'string' && !TEMPORARILY_DISABLED_HERO_IDS.has(id) ? id : null
      );
    }
    return [null, null, null, null];
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = safeGetJSON<InventoryItem[] | null>(`${STORAGE_KEY}_inventory`, null);
    if (!Array.isArray(saved)) return INITIAL_INVENTORY;
    // Las pociones de EXP viejas se sustituyen por los cinco frascos nuevos.
    const obsolete = ['xp_potion_small', 'xp_potion_large'];
    const kept = saved.filter((item) => !obsolete.includes(item.id));
    const missing = INITIAL_INVENTORY.filter((item) => !kept.some((own) => own.id === item.id));
    return missing.length > 0 ? [...kept, ...missing] : kept;
  });

  // Persistent shelf inventory: persists purchased and crafted items
  const STORAGE_SHELF_KEY = `${STORAGE_KEY}_shelf_inventory_v3`;
  const [shelfInventory, setShelfInventory] = useState<ShelfItem[]>(() => {
    const saved = safeGetJSON<ShelfItem[] | null>(STORAGE_SHELF_KEY, null);
    let items = Array.isArray(saved)
      ? saved.map((it) => (it?.icon ? { ...it, icon: normalizeKitchenAssetPath(it.icon) } : it))
      : [];

    // Ensure player has base materials to craft swords in the forge
    const hasMango = items.some((it) => it.id === 'mango_espada' || it.name.toLowerCase().includes('mango'));
    if (!hasMango) {
      items.push({
        id: 'mango_espada',
        name: 'Mango de Espada',
        category: 'tools',
        count: 12,
        icon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        rarity: 'SR',
        description: 'Mango artesanal con guarda de bronce y empuñadura de cuero para forjar espadas.',
        priceGold: 150,
      });
    }

    const hasIron = items.some((it) => it.id === 'ingot_hierro' || it.name.toLowerCase().includes('hierro'));
    if (!hasIron) {
      items.push({
        id: 'ingot_hierro',
        name: 'Lingote de Hierro',
        category: 'materials',
        count: 18,
        icon: '/assets/items/lingote_app.webp',
        rarity: 'R',
        description: 'Lingote de hierro templado indispensable para forjar espadas y armaduras.',
        priceGold: 200,
      });
    }

    const hasKit = items.some((it) => it.id === 'kit_herreria' || it.name.toLowerCase().includes('kit herrer'));
    if (!hasKit) {
      items.push({
        id: 'kit_herreria',
        name: 'Kit herrería',
        category: 'tools',
        count: 12,
        icon: '/assets/items/kit_de_herreria_app.webp',
        rarity: 'R',
        description: 'Herramientas básicas para temple de aceros y armas.',
        priceGold: 150,
      });
    }

    // Materiales de sastrería: sin ellos las skins no se pueden fabricar.
    const skinSeeds: ShelfItem[] = [
      {
        id: 'mat_libro_sagrado',
        name: 'Libro Sagrado',
        category: 'materials',
        count: 2,
        icon: '/assets/heropage/skinmat_libro.webp',
        rarity: 'SR',
        description: 'Tomo encuadernado en cuero que sirve de patrón para prendas rituales.',
        priceGold: 300,
      },
      {
        id: 'mat_arapos',
        name: 'Montón de Arapos',
        category: 'materials',
        count: 5,
        icon: '/assets/heropage/skinmat_arapos.webp',
        rarity: 'R',
        description: 'Jirones de tela gastada que sirven para coser atuendos.',
        priceGold: 80,
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        count: 4,
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        rarity: 'SR',
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
        priceGold: 250,
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        count: 3,
        icon: '/assets/heropage/skinmat_paquetes.webp',
        rarity: 'R',
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
        priceGold: 120,
      },
      {
        id: 'mat_colmillos',
        name: 'Colmillos Desgastados',
        category: 'materials',
        count: 3,
        icon: '/assets/heropage/skinmat_colmillo.webp',
        rarity: 'SR',
        description: 'Colmillos huecos que se usan como adornos de piel.',
        priceGold: 200,
      },
      {
        id: 'mat_fragmentos_oseos',
        name: 'Fragmentos Óseos',
        category: 'materials',
        count: 4,
        icon: '/assets/heropage/skinmat_huesos.webp',
        rarity: 'R',
        description: 'Restos de hueso para remaches y hebillas.',
        priceGold: 100,
      },
      {
        id: 'mat_talisman_orco',
        name: 'Talismán de Jefe Orco',
        category: 'materials',
        count: 2,
        icon: '/assets/heropage/skinmat_talisman.webp',
        rarity: 'SSR',
        description: 'Tótem de guerra orco, imprescindible para imitar su aspecto.',
        priceGold: 800,
      },
    ];
    skinSeeds.forEach((seed) => {
      if (!items.some((it) => it.id === seed.id)) items.push(seed);
    });

    const hasMangoLanza = items.some((it) => it.id === 'mango_lanza' || it.name.toLowerCase().includes('lanza'));
    if (!hasMangoLanza) {
      items.push({
        id: 'mango_lanza',
        name: 'Mango de Lanza',
        category: 'tools',
        count: 10,
        icon: '/assets/items/mango_lanza.webp',
        rarity: 'R',
        description: 'Asta resistente reforzada para montar puntas de lanza y tridentes.',
        priceGold: 150,
      });
    }

    const hasQuitina = items.some((it) => it.name.toLowerCase().includes('quitina'));
    if (!hasQuitina) {
      items.push({
        id: 'fragmento_quitina',
        name: 'Fragmento de Quitina',
        category: 'materials',
        count: 16,
        icon: '/assets/items/fragmento de quitina.webp',
        rarity: 'SR',
        description: 'Caparazón orgánico hiperresistente para forjas de afinidad natural.',
        priceGold: 250,
      });
    }

    const mangoHachaMartilloItem = items.find((it) => it.id === 'mango_hacha_martillo' || it.icon === '/assets/items/mango_hacha_martillo.webp');
    if (!mangoHachaMartilloItem) {
      items.push({
        id: 'mango_hacha_martillo',
        name: 'Mango de Hacha y Martillo',
        category: 'tools',
        count: 12,
        icon: '/assets/items/mango_hacha_martillo.webp',
        rarity: 'SR',
        description: 'Mango reforzado de madera oscura y engarces de bronce anaranjado para hachas de guerra y martillos pesados.',
        priceGold: 150,
      });
    } else if (mangoHachaMartilloItem.count < 6) {
      mangoHachaMartilloItem.count = 12;
      mangoHachaMartilloItem.icon = '/assets/items/mango_hacha_martillo.webp';
    }

    const lomoItem = items.find((it) => it.id === 'lomo_libro' || it.icon === '/assets/items/lomo_libro.webp');
    if (!lomoItem) {
      items.push({
        id: 'lomo_libro',
        name: 'Lomo de Grimorio',
        category: 'tools',
        count: 10,
        icon: '/assets/items/lomo_libro.webp',
        rarity: 'SR',
        description: 'Lomo encuadernado en cuero y escamas de dragón para forjar grimorios arcanos.',
        priceGold: 200,
      });
    } else if (lomoItem.count < 4) {
      lomoItem.count = 10;
    }

    const kitInscripcionItem = items.find((it) => it.id === 'kit_inscripcion' || it.icon === '/assets/items/kit_de_inscripcion_app.webp');
    if (!kitInscripcionItem) {
      items.push({
        id: 'kit_inscripcion',
        name: 'Kit de Inscripción',
        category: 'tools',
        count: 8,
        icon: '/assets/items/kit_de_inscripcion_app.webp',
        rarity: 'SR',
        description: 'Tintas rúnicas, plumas y sellos para encantar grimorios.',
        priceGold: 250,
      });
    } else if (kitInscripcionItem.count < 4) {
      kitInscripcionItem.count = 8;
    }

    // Sembrar ingredientes iniciales de la Botica (para poder destilar desde el primer momento)
    const hasPotionIngredients = items.some((it) => it.icon?.includes('pot_ing_'));
    if (!hasPotionIngredients) {
      items.push(
        {
          id: 'mat_silverleaf',
          name: 'Hojaplata',
          category: 'materials',
          count: 8,
          icon: '/src/assets/images/pot_ing_silverleaf.webp',
          rarity: 'R',
          description: 'Hierba medicinal plateada muy apreciada en las primeras fórmulas de curación.',
          priceGold: 35,
        },
        {
          id: 'mat_nether_wart',
          name: 'Verruga Abisal',
          category: 'materials',
          count: 6,
          icon: '/src/assets/images/pot_ing_nether_wart.webp',
          rarity: 'R',
          description: 'Hongo carmesí abisal indispensable para catalizar casi cualquier poción clásica.',
          priceGold: 42,
        },
        {
          id: 'mat_crystal_vial',
          name: 'Vial de Cristal',
          category: 'materials',
          count: 8,
          icon: '/src/assets/images/pot_ing_crystal_vial.webp',
          rarity: 'R',
          description: 'Frasco facetado sellado con corcho y aro de latón capaz de contener cualquier destilado.',
          priceGold: 28,
        },
        {
          id: 'mat_frost_lotus',
          name: 'Loto de Escarcha',
          category: 'materials',
          count: 4,
          icon: '/src/assets/images/pot_ing_frost_lotus.webp',
          rarity: 'SR',
          description: 'Flor helada de las cumbres del norte, base de elixires gélidos y escudos arcanos.',
          priceGold: 70,
        },
        {
          id: 'mat_kingsblood',
          name: 'Flor de Sangrerregia',
          category: 'materials',
          count: 4,
          icon: '/src/assets/images/pot_ing_kingsblood.webp',
          rarity: 'SR',
          description: 'Pétalos carmesí reales que avivan la sangre y potencian brebajes de combate.',
          priceGold: 55,
        },
        {
          id: 'mat_blaze_powder',
          name: 'Polvo de Blaze',
          category: 'materials',
          count: 4,
          icon: '/src/assets/images/pot_ing_blaze_powder.webp',
          rarity: 'SR',
          description: 'Polvo ardiente de llamas elementales que enciende encantamientos y aceites ígneos.',
          priceGold: 75,
        },
        {
          id: 'mat_glowstone_dust',
          name: 'Polvo Luminoso',
          category: 'materials',
          count: 6,
          icon: '/src/assets/images/pot_ing_glowstone_dust.webp',
          rarity: 'R',
          description: 'Polvo áureo brillante que concentra e intensifica la potencia de las mezclas.',
          priceGold: 48,
        },
        {
          id: 'mat_moon_dew',
          name: 'Rocío Lunar',
          category: 'materials',
          count: 4,
          icon: '/src/assets/images/pot_ing_moon_dew.webp',
          rarity: 'SR',
          description: 'Ampolla de néctar nocturno refinado usada en encantamientos y elixires de éter.',
          priceGold: 90,
        }
      );
    }

    // Ensure player has a starter variety of combat banquet meals in their shelves
    const hasFood = items.some(
      (it) =>
        it.category === 'food' ||
        it.name.toLowerCase().includes('hamburguesa') ||
        it.name.toLowerCase().includes('ramen')
    );
    if (!hasFood) {
      items.push(
        {
          id: 'food_hamburguesa',
          name: 'Hamburguesa Artesanal',
          category: 'food',
          count: 4,
          icon: '/assets/items/hamburguesa.webp',
          rarity: 'SR',
          description: 'Carne asada de Icespear. Otorga +25% Ataque Total en combate.',
          priceGold: 200,
        },
        {
          id: 'food_ramen',
          name: 'Ramen Humeante',
          category: 'food',
          count: 4,
          icon: '/assets/items/ramen.webp',
          rarity: 'SR',
          description: 'Caldo caliente artesanal. Restaura 40 PV y regenera +8 PV/turno.',
          priceGold: 220,
        },
        {
          id: 'food_pizza',
          name: 'Pizza Fundida',
          category: 'food',
          count: 3,
          icon: '/assets/items/pizza.webp',
          rarity: 'SR',
          description: 'Cuatro quesos al horno de piedra. Otorga +30% Defensa y Escudo Protector de 30 PV.',
          priceGold: 250,
        },
        {
          id: 'food_pan_ajo',
          name: 'Panes de Ajo Dorados',
          category: 'food',
          count: 5,
          icon: '/assets/items/panes_de_ajo.webp',
          rarity: 'R',
          description: 'Bocados crujientes con mantequilla. Concede al instante +2 Orbes Definitivos.',
          priceGold: 180,
        },
        {
          id: 'food_quesarito',
          name: 'Quesarito Picante',
          category: 'food',
          count: 3,
          icon: '/assets/items/quesarito.webp',
          rarity: 'SR',
          description: 'Quesadilla enrollada especiada. Aumenta un +35% la Tasa Crítica y +50% Daño Crítico.',
          priceGold: 240,
        },
        {
          id: 'food_tortilla',
          name: 'Tortilla de Patatas',
          category: 'food',
          count: 3,
          icon: '/assets/items/tortilla_patata.webp',
          rarity: 'SR',
          description: 'Receta tradicional jugosa. Concede Evasión Total del siguiente golpe enemigo y purifica alteraciones.',
          priceGold: 220,
        },
        {
          id: 'pocion_vida_mayor',
          name: 'Poción de Vida Mayor',
          category: 'food',
          count: 5,
          icon: '/assets/items/boton_pocion.webp',
          rarity: 'SR',
          description: 'Elixir revitalizante de manantial. Restaura 50 PV de Magordito de inmediato.',
          priceGold: 150,
        }
      );
    }

    return unstackWeaponShelfItems(items);
  });

  useEffect(() => {
    safeStorage.setItem(STORAGE_SHELF_KEY, JSON.stringify(shelfInventory));
  }, [shelfInventory]);

  const [equipment, setEquipment] = useState<EquipmentItem[]>(() => {
    const saved = safeGetJSON<EquipmentItem[] | null>(`${STORAGE_KEY}_equipment`, null);
    return Array.isArray(saved) ? saved : INITIAL_EQUIPMENT;
  });

  const createQuestProgressState = (raw: {
    chapter?: number;
    completedMissions?: string[];
    stars?: Record<string, number>;
    allMissionsCompleted?: boolean;
  }): { chapter: number; completedMissions: string[]; stars: Record<string, number>; allMissionsCompleted?: boolean } => {
    const isAll = !!raw.allMissionsCompleted;
    const baseChapter = isAll ? 99 : (typeof raw.chapter === 'number' ? raw.chapter : 1);
    const baseCompleted = Array.isArray(raw.completedMissions) ? [...raw.completedMissions] : ['m1_tirano'];
    const baseStars: Record<string, number> = (raw.stars && typeof raw.stars === 'object') ? { ...raw.stars } : { m1_tirano: 3 };

    if (!isAll) {
      return {
        chapter: baseChapter,
        completedMissions: baseCompleted,
        stars: baseStars,
        allMissionsCompleted: false,
      };
    }

    // Proxy completedMissions array so .includes returns true for ANY mission ID (even ones not existing yet)
    const completedProxy = new Proxy(baseCompleted, {
      get(target, prop, receiver) {
        if (prop === 'includes') {
          return () => true;
        }
        if (prop === 'indexOf') {
          return () => 0;
        }
        return Reflect.get(target, prop, receiver);
      },
    });

    // Proxy stars map so querying stars for ANY mission returns 3
    const starsProxy = new Proxy(baseStars, {
      get(target: Record<string, number>, prop: string, receiver) {
        if (typeof prop === 'string' && prop !== 'toJSON' && prop !== 'valueOf' && prop !== 'constructor') {
          return target[prop] ?? 3;
        }
        return Reflect.get(target, prop, receiver);
      },
    });

    return {
      chapter: 99,
      completedMissions: completedProxy,
      stars: starsProxy,
      allMissionsCompleted: true,
    };
  };

  const [questProgress, setQuestProgress] = useState<{ chapter: number; completedMissions: string[]; stars: Record<string, number>; allMissionsCompleted?: boolean }>(() => {
    const defaultProgress = {
      chapter: 1,
      completedMissions: ['m1_tirano'],
      stars: { m1_tirano: 3 },
      allMissionsCompleted: false,
    };
    const saved = safeGetJSON<any>(`${STORAGE_KEY}_quest_progress`, null);
    if (!saved || typeof saved !== 'object') return createQuestProgressState(defaultProgress);
    return createQuestProgressState({
      chapter: typeof saved.chapter === 'number' ? saved.chapter : 1,
      completedMissions: Array.isArray(saved.completedMissions) ? saved.completedMissions : ['m1_tirano'],
      stars: saved.stars && typeof saved.stars === 'object' ? saved.stars : { m1_tirano: 3 },
      allMissionsCompleted: !!saved.allMissionsCompleted,
    });
  });

  const [activeQuestTome, setActiveQuestTome] = useState<string | null>(null);

  const [activeQuestChapter, setActiveQuestChapterState] = useState<number>(() => {
    const saved = safeGetJSON<number | null>(`${STORAGE_KEY}_active_quest_chapter`, 1);
    return typeof saved === 'number' && saved >= 1 ? saved : 1;
  });

  const setActiveQuestChapter = (chapter: number) => {
    setActiveQuestChapterState(chapter);
    safeStorage.setItem(`${STORAGE_KEY}_active_quest_chapter`, JSON.stringify(chapter));
  };

  const [selectedCombatMissionId, setSelectedCombatMissionId] = useState<string | null>('m2_robo');
  const [selectedCombatDifficulty, setSelectedCombatDifficulty] = useState<1 | 2 | 3>(1);
  const [pendingMissionLaunch, setPendingMissionLaunch] = useState<PendingMissionLaunch | null>(null);
  const [soloMissionHeroId, setSoloMissionHeroId] = useState<string | null>(null);

  const [isMailboxOpen, setIsMailboxOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [previewSummonRarity, setPreviewSummonRarity] = useState<'R' | 'SR' | 'SSR' | 'UR' | null>(null);
  const [isDailyRewardsOpen, setIsDailyRewardsOpen] = useState(false);
  const [isNewPlayerEventOpen, setIsNewPlayerEventOpen] = useState(false);
  const [newPlayerEventSave, setNewPlayerEventSave] = useState<NewPlayerEventSave>(() => {
    const saved = safeGetJSON<Partial<NewPlayerEventSave> | null>(`${STORAGE_KEY}_new_player_event_v1`, null);
    return {
      startDate: typeof saved?.startDate === 'string' ? saved.startDate : null,
      claimedCount: typeof saved?.claimedCount === 'number' && saved.claimedCount >= 0 ? saved.claimedCount : 0,
      chosenHeroId: typeof saved?.chosenHeroId === 'string' ? saved.chosenHeroId : null,
      lastShownDate: typeof saved?.lastShownDate === 'string' ? saved.lastShownDate : null,
    };
  });
  const [dailyRewardSave, setDailyRewardSave] = useState<DailyRewardSave>(() => {
    const saved = safeGetJSON<Partial<DailyRewardSave> | null>(`${STORAGE_KEY}_daily_rewards_v1`, null);
    return {
      lastClaimDate: typeof saved?.lastClaimDate === 'string' ? saved.lastClaimDate : null,
      streak: typeof saved?.streak === 'number' && saved.streak >= 0 ? saved.streak : 0,
      totalClaims: typeof saved?.totalClaims === 'number' && saved.totalClaims >= 0 ? saved.totalClaims : 0,
      presenterId:
        typeof saved?.presenterId === 'string' && DAILY_PRESENTERS.some((p) => p.id === saved.presenterId)
          ? (saved.presenterId as string)
          : DEFAULT_PRESENTER_ID,
    };
  });
  const [isPlayGamesOpen, setIsPlayGamesOpen] = useState(false);

  const openPlayGames = () => {
    sound.playSFX('click');
    setIsPlayGamesOpen(true);
  };
  const [mailItems, setMailItems] = useState<MailItem[]>(() => {
    const saved = safeGetJSON<MailItem[] | null>(`${STORAGE_KEY}_mail`, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_MAIL;
  });

  const [forgeCategory, setForgeCategory] = useState<string>('');
  const [forgeSubcategory, setForgeSubcategory] = useState<string | null>(null);
  const [itemSourceQuery, setItemSourceQuery] = useState<ItemSourceQuery | null>(null);
  const [pendingShopCategory, setPendingShopCategory] = useState<ShopCategoryTarget | null>(null);
  const [pendingEquipmentUpgrade, setPendingEquipmentUpgrade] =
    useState<PendingEquipmentUpgrade | null>(null);
  const [isForgeUpgradeOpen, setIsForgeUpgradeOpen] = useState<boolean>(false);

  const openItemSource = (query: ItemSourceQuery) => {
    sound.playSFX('click');
    setItemSourceQuery(query);
  };

  const closeItemSource = () => {
    setItemSourceQuery(null);
  };

  const openEquipmentUpgradeFromInventory = (item: ShelfItem) => {
    setForgeCategory('');
    setForgeSubcategory(null);
    setPendingEquipmentUpgrade({
      shelfItemId: item.id,
      equipId: item.equipId,
      itemName: item.name,
      itemType: guessEquipmentType(item.name, item.icon),
    });
    setIsForgeUpgradeOpen(true);
    navigateTo('forge');
  };

  const openForgeEquipmentUpgrade = (item?: EquipmentItem | null) => {
    setForgeCategory('');
    setForgeSubcategory(null);
    if (item) {
      setPendingEquipmentUpgrade({
        shelfItemId: item.id.startsWith('shelf_') ? item.id.slice('shelf_'.length) : '',
        equipId: item.id,
        itemName: item.name,
        itemType: item.type,
      });
    } else {
      setPendingEquipmentUpgrade(null);
    }
    setIsForgeUpgradeOpen(true);
    navigateTo('forge');
  };

  const clearPendingEquipmentUpgrade = () => {
    setPendingEquipmentUpgrade(null);
  };

  const [activePatrols, setActivePatrols] = useState<ActivePatrol[]>(() => {
    const saved = safeGetJSON<ActivePatrol[] | null>(`${STORAGE_KEY}_patrols`, null);
    return Array.isArray(saved) ? saved : [];
  });

  const [isGitHubManagerOpen, setIsGitHubManagerOpen] = useState(false);

  const [banners, setBanners] = useState<SummonBanner[]>(() => {
    const saved = safeGetJSON<SummonBanner[] | null>(`${STORAGE_KEY}_banners`, null);
    if (
      Array.isArray(saved) &&
      saved.length === BANNERS.length &&
      saved.every(
        (b, idx) =>
          b.id === BANNERS[idx].id &&
          b.bannerImage === BANNERS[idx].bannerImage &&
          b.description === BANNERS[idx].description &&
          Array.isArray(b.featuredHeroIds) &&
          b.featuredHeroIds.join(',') === BANNERS[idx].featuredHeroIds.join(',')
      )
    ) {
      return saved;
    }
    return BANNERS;
  });

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_banners`, JSON.stringify(banners));
  }, [banners]);

  const [selectedBanner, setSelectedBanner] = useState<SummonBanner>(() => {
    return banners && banners.length > 0 ? banners[0] : BANNERS[0];
  });

  const [lastIdleTimestamp, setLastIdleTimestamp] = useState<number>(() => {
    const val = safeGetJSON<number>(`${STORAGE_KEY}_idle_time`, Date.now());
    return typeof val === 'number' && !isNaN(val) ? val : Date.now();
  });

  const [idleEarningsAvailable, setIdleEarningsAvailable] = useState<number>(0);

  // Sync safely to storage
  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_gold`, JSON.stringify(gold));
  }, [gold]);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_crystals`, JSON.stringify(summonCrystals));
  }, [summonCrystals]);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_shards`, JSON.stringify(astralShards));
  }, [astralShards]);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_tiefling_tickets`, JSON.stringify(tieflingTickets));
  }, [tieflingTickets]);

  useEffect(() => {
    safeSetJSONDeferred(`${STORAGE_KEY}_heroes`, heroes);
  }, [heroes]);

  useEffect(() => {
    safeStorage.setItem(UNLOCKED_SKINS_STORAGE_KEY, JSON.stringify(unlockedSkins));
  }, [unlockedSkins]);

  useEffect(() => {
    safeStorage.setItem(EQUIPPED_SKINS_STORAGE_KEY, JSON.stringify(equippedSkins));
  }, [equippedSkins]);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_team`, JSON.stringify(team));
  }, [team]);

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_team_supports`, JSON.stringify(teamSupports));
  }, [teamSupports]);

  useEffect(() => {
    safeSetJSONDeferred(`${STORAGE_KEY}_inventory`, inventory);
  }, [inventory]);

  useEffect(() => {
    safeSetJSONDeferred(`${STORAGE_KEY}_equipment`, equipment);
  }, [equipment]);

  useEffect(() => {
    safeSetJSONDeferred(`${STORAGE_KEY}_patrols`, activePatrols);
  }, [activePatrols]);

  // Idle gold calculation (5 gold per 10 seconds idle, up to 1000 max)
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - lastIdleTimestamp) / 1000);
      const earned = Math.min(1000, Math.floor(elapsedSeconds / 10) * 8);
      setIdleEarningsAvailable(earned);
    }, 2000);
    return () => clearInterval(interval);
  }, [lastIdleTimestamp]);

  const claimIdleEarnings = () => {
    if (idleEarningsAvailable <= 0) return 0;
    const claimed = idleEarningsAvailable;
    setGold((prev) => clampCurrency(prev + claimed));
    setLastIdleTimestamp(Date.now());
    setIdleEarningsAvailable(0);
    sound.playSFX('coin');
    return claimed;
  };

  const addGold = (amt: number) => {
    setGold((prev) => {
      const next = clampCurrency(prev + amt);
      if (next >= 25000) playGames.unlockAchievement('ach_wealthy');
      if (next >= 75000) playGames.unlockAchievement('ach_tycoon');
      return next;
    });
  };

  const addCrystals = (amt: number) => {
    setAstralShards((prev) => clampCurrency(prev + amt));
  };

  const addSummonCrystals = (amt: number) => {
    setSummonCrystals((prev) => clampCurrency(prev + amt));
  };

  const addAstralShards = (amt: number) => {
    setAstralShards((prev) => clampCurrency(prev + amt));
  };

  const addTieflingTickets = (amt: number) => {
    setTieflingTickets((prev) => clampCurrency(prev + amt));
  };

  const setTeamSlot = (slotIndex: number, heroId: string | null) => {
    setTeam((prev) => {
      const next = [...prev];
      // remove hero if already in another slot
      if (heroId) {
        for (let i = 0; i < next.length; i++) {
          if (next[i] === heroId) next[i] = null;
        }
      }
      next[slotIndex] = heroId;
      return next;
    });
    sound.playSFX('click');
  };

  const setEntireTeam = (heroIds: (string | null)[]) => {
    // Solo héroes desbloqueados pueden formar parte del equipo.
    const owned = new Set(heroes.map((h) => h.id));
    const next = heroIds.slice(0, 4).map((id) => (id && owned.has(id) ? id : null));
    while (next.length < 4) next.push(null);
    setTeam(next);
  };

  const setSupportSlot = (slotIndex: number, heroId: string | null) => {
    setTeamSupports((prev) => {
      const next = [...prev];
      if (heroId) {
        for (let i = 0; i < next.length; i++) {
          if (next[i] === heroId) next[i] = null;
        }
      }
      next[slotIndex] = heroId;
      return next;
    });
    sound.playSFX('click');
  };

  const setEntireTeamSupports = (heroIds: (string | null)[]) => {
    const owned = new Set(heroes.map((h) => h.id));
    const next = heroIds.slice(0, 4).map((id) => (id && owned.has(id) ? id : null));
    while (next.length < 4) next.push(null);
    setTeamSupports(next);
  };

  const summon = (bannerId: string, count: number) => {
    const banner = BANNERS.find((b) => b.id === bannerId) || selectedBanner;
    const cost = count === 1 ? banner.costSingle : banner.costMulti;
    const isTicketBanner = banner.currencyType === 'tickets';
    const currentCurrency = isTicketBanner ? tieflingTickets : astralShards;

    if (currentCurrency < cost) {
      sound.playSFX('hurt');
      return { pulled: [], duplicates: 0, bonusCoins: 0, entries: [] };
    }

    if (isTicketBanner) {
      setTieflingTickets((prev) => Math.max(0, prev - cost));
    } else {
      setAstralShards((prev) => Math.max(0, prev - cost));
    }
    sound.playSFX('gacha_pull');

    const pulled: Hero[] = [];
    const entries: GachaEntry[] = [];
    let duplicates = 0;
    let bonusCoins = 0;

    const availablePool =
      banner.id === 'banner_latentes'
        ? INITIAL_HEROES.filter((h) => LATENTES_BANNER_HERO_IDS.has(h.id))
        : banner.id === 'banner_avalon'
          ? INITIAL_HEROES.filter((h) => AVALON_BANNER_HERO_IDS.has(h.id) || h.rarity === 'R')
          : banner.id === 'banner_tieflings'
            ? INITIAL_HEROES.filter((h) => TIEFLINGS_BANNER_HERO_IDS.has(h.id))
            : INITIAL_HEROES;
    // El banner de latentes rellena las tiradas con armas raras.
    const weaponsEnabled = banner.id === 'banner_latentes';

    for (let i = 0; i < count; i++) {
      // El último hueco de una tirada múltiple siempre es un héroe asegurado.
      const guaranteedSlot = count > 1 && i === count - 1;

      if (weaponsEnabled && !guaranteedSlot && Math.random() < LATENTES_WEAPON_SHARE) {
        const weapon = rollLatentesWeapon();
        entries.push({ kind: 'weapon', weapon });
        addShelfItem({
          id: weapon.id,
          name: weapon.name,
          icon: weapon.icon,
          category: weapon.category ?? 'equipment',
          rarity: weapon.rarity,
          priceGold: weapon.priceGold ?? (weapon.rarity === 'UR' ? 1500 : weapon.rarity === 'SSR' ? 900 : 450),
          description: weapon.description ?? 'Reliquia rara obtenida en el Banner de Latentes.',
          stats: weapon.stats,
          effectType: weapon.effectType,
          effectValue: weapon.effectValue,
        });
        continue;
      }

      const roll = Math.random();
      let targetRarity: 'UR' | 'SSR' | 'SR' | 'R' = 'R';

      if (roll < banner.dropRates.UR) {
        targetRarity = 'UR';
      } else if (roll < banner.dropRates.UR + banner.dropRates.SSR) {
        targetRarity = 'SSR';
      } else if (roll < banner.dropRates.UR + banner.dropRates.SSR + banner.dropRates.SR) {
        targetRarity = 'SR';
      } else {
        targetRarity = 'R';
      }

      // Check if featured
      let pool = availablePool.filter((h) => h.rarity === targetRarity);
      if (pool.length === 0) pool = availablePool;

      // Los destacados salen con más peso, sobre todo en el hueco asegurado
      const featuredMatches = pool.filter((h) => banner.featuredHeroIds.includes(h.id));
      let picked: Hero | undefined;
      if (featuredMatches.length > 0 && Math.random() < (guaranteedSlot ? 0.7 : 0.5)) {
        picked = featuredMatches[Math.floor(Math.random() * featuredMatches.length)];
      } else {
        picked = pool[Math.floor(Math.random() * pool.length)];
      }
      if (!picked) continue;

      entries.push({ kind: 'hero', hero: picked });
      pulled.push(picked);
    }

    // Compute duplicates & bonus shards synchronously (React 19 updaters may run lazily)
    const seenIds = new Set(heroesRef.current.map((h) => h.id));
    pulled.forEach((hero) => {
      if (seenIds.has(hero.id)) {
        duplicates++;
        bonusCoins += hero.rarity === 'UR' ? 50 : hero.rarity === 'SSR' ? 25 : hero.rarity === 'SR' ? 10 : 3;
      } else {
        seenIds.add(hero.id);
      }
    });

    // Merge into owned heroes or award bonus stars/coins
    setHeroes((prev) => {
      const updated = [...prev];
      pulled.forEach((hero) => {
        const existingIdx = updated.findIndex((h) => h.id === hero.id);
        if (existingIdx >= 0) {
          // Suma 1 dupe para mejorar el movimiento definitivo y mejora estrella/estadísticas
          updated[existingIdx] = {
            ...updated[existingIdx],
            dupes: (updated[existingIdx].dupes ?? 0) + 1,
            ultimateLevel: Math.max(1, updated[existingIdx].ultimateLevel ?? 1),
            stars: Math.min(6, updated[existingIdx].stars + 1),
            stats: {
              ...updated[existingIdx].stats,
              attack: Math.round(updated[existingIdx].stats.attack * 1.05),
              hp: Math.round(updated[existingIdx].stats.hp * 1.05),
              maxHp: Math.round(updated[existingIdx].stats.maxHp * 1.05),
            },
          };
        } else {
          updated.push({
            ...hero,
            level: 1,
            currentXp: 0,
            ultimateLevel: 1,
            dupes: 0,
            equipped: {},
            portrait: getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins),
          });
        }
      });
      return updated;
    });

    if (bonusCoins > 0) {
      setAstralShards((prev) => clampCurrency(prev + bonusCoins));
    }

    // Google Play Games Achievements
    playGames.unlockAchievement('ach_first_summon');
    if (pulled.some((h) => h.rarity === 'UR' || h.rarity === 'SSR')) {
      playGames.unlockAchievement('ach_rarity_ssr');
    }
    if (seenIds.size >= 6) playGames.unlockAchievement('ach_hero_collector');
    if (seenIds.size >= 12) playGames.unlockAchievement('ach_hero_master');

    return { pulled, duplicates, bonusCoins, entries };
  };

  const MAX_HERO_LEVEL = 60;

  const normalizeHeroXpId = (rawId: string): string => {
    if (rawId === 'smurph') return 'smurph_draco';
    if (rawId === 'arlem') return 'arlem_diaz';
    if (rawId === 'chispo') return 'chispo_deez';
    if (rawId === 'giovani_vazquez') return 'giovani';
    return rawId;
  };

  const applyXpToHero = (
    hero: Hero,
    xpAmount: number
  ): { updatedHero: Hero; result: HeroXpGainResult } => {
    const cleanXp = Math.max(0, Math.round(xpAmount));
    const prevLevel = Math.max(1, hero.level ?? 1);
    let newLvl = prevLevel;
    let newReq = Math.max(50, Math.round(hero.xpToNextLevel || 100));
    let newXp = Math.max(0, Math.round(hero.currentXp || 0)) + cleanXp;

    while (newXp >= newReq && newLvl < MAX_HERO_LEVEL) {
      newXp -= newReq;
      newLvl += 1;
      newReq = Math.round(newReq * 1.25);
    }
    if (newLvl >= MAX_HERO_LEVEL) {
      newLvl = MAX_HERO_LEVEL;
      newXp = 0;
    }

    const levelsGained = newLvl - prevLevel;
    const mult = levelsGained > 0 ? Math.pow(1.08, levelsGained) : 1;
    const nextMaxHp = levelsGained > 0 ? Math.round(hero.stats.maxHp * mult) : hero.stats.maxHp;
    const updatedHero: Hero = {
      ...hero,
      level: newLvl,
      currentXp: newXp,
      xpToNextLevel: newReq,
      stats:
        levelsGained > 0
          ? {
              ...hero.stats,
              maxHp: nextMaxHp,
              hp: nextMaxHp,
              attack: Math.round(hero.stats.attack * mult),
              defense: Math.round(hero.stats.defense * mult),
              critRate: Math.min(0.95, hero.stats.critRate * mult),
            }
          : hero.stats,
    };

    return {
      updatedHero,
      result: {
        heroId: hero.id,
        heroName: hero.name,
        xpGained: cleanXp,
        previousLevel: prevLevel,
        newLevel: newLvl,
        leveledUp: levelsGained > 0,
        currentXp: newXp,
        xpToNextLevel: newReq,
      },
    };
  };

  const computeMissionXpReward = (
    missionId: string,
    stars: number,
    difficulty: 1 | 2 | 3,
    isReplay: boolean
  ): number => {
    let base = 160;
    if (missionId === 'm22_cryovain_final' || missionId === 'midas_dungeon_boss_midas_poseida') {
      base = 520;
    } else if (
      missionId.startsWith('midas_dungeon_boss_') ||
      missionId.startsWith('midas_dungeon_rematch_') ||
      missionId === 't2_c2_m1_ten_piedad' ||
      missionId === 't2_c3_m5_caballero_torre' ||
      missionId === 't2_c4_m4_astraea_vinland' ||
      missionId === 't2_c5_m5_ostrava_corazon' ||
      missionId === 't2_c5_m5_ostrava_corazon_p2' ||
      missionId === 't2_c6_m4_viejo_rey_allant' ||
      missionId === 't2_c6_m6_final_nexo_allant' ||
      missionId === 'evento_coliseo_suenos'
    ) {
      base =
        missionId === 't2_c6_m6_final_nexo_allant'
          ? 720
          : missionId === 't2_c6_m4_viejo_rey_allant'
          ? 700
          : missionId === 't2_c5_m5_ostrava_corazon' || missionId === 't2_c5_m5_ostrava_corazon_p2'
          ? 620
          : missionId === 't2_c4_m4_astraea_vinland'
          ? 540
          : missionId === 't2_c3_m5_caballero_torre'
          ? 480
          : 420;
    } else if (missionId.startsWith('t2_c6_')) {
      base = 520;
    } else if (missionId.startsWith('t2_c5_')) {
      base = 470;
    } else if (missionId.startsWith('t2_c4_')) {
      base = 420;
    } else if (missionId.startsWith('t2_c3_')) {
      base = 380;
    } else if (missionId.startsWith('t2_')) {
      base = 340;
    } else if (missionId.startsWith('midas_dungeon_n2_')) {
      base = 300;
    } else if (missionId.startsWith('midas_dungeon_')) {
      base = 220;
    } else {
      const mNum = /^m(\d+)/i.exec(missionId);
      if (mNum) {
        const n = parseInt(mNum[1], 10);
        if (n <= 4) base = 135 + n * 15;
        else if (n <= 10) base = 185 + (n - 4) * 18;
        else if (n <= 16) base = 270 + (n - 10) * 20;
        else base = 360 + (n - 16) * 24;
      }
    }

    const diffMult = difficulty === 3 ? 2.1 : difficulty === 2 ? 1.5 : 1.0;
    const starMult = stars >= 3 ? 1.2 : stars === 2 ? 1.0 : 0.85;
    const replayMult = isReplay ? 0.65 : 1.0;
    return Math.max(40, Math.round(base * diffMult * starMult * replayMult));
  };

  const grantHeroXp = (
    heroIds: string[],
    xpAmount: number,
    options?: { source?: 'kill' | 'mission' | 'patrol' | 'item'; label?: string; silent?: boolean }
  ): HeroXpGainResult[] => {
    const cleanXp = Math.max(0, Math.round(xpAmount));
    if (cleanXp <= 0 || heroIds.length === 0) return [];

    const targetNormIds = new Set(heroIds.map(normalizeHeroXpId));
    const currentHeroes = heroesRef.current;
    const results: HeroXpGainResult[] = [];
    let anyChanged = false;
    let highestLevelReached = 0;

    const nextHeroes = currentHeroes.map((h) => {
      if (!targetNormIds.has(normalizeHeroXpId(h.id))) return h;
      const { updatedHero, result } = applyXpToHero(h, cleanXp);
      anyChanged = true;
      results.push(result);
      if (result.newLevel > highestLevelReached) highestLevelReached = result.newLevel;
      return updatedHero;
    });

    if (!anyChanged) return [];

    heroesRef.current = nextHeroes;
    setHeroes(nextHeroes);

    if (highestLevelReached >= 10) playGames.unlockAchievement('ach_level_10');
    if (highestLevelReached >= 25) playGames.unlockAchievement('ach_level_25');

    const anyLeveledUp = results.some((r) => r.leveledUp);
    const source = options?.source ?? 'kill';
    if (!options?.silent && (anyLeveledUp || source === 'mission')) {
      if (anyLeveledUp && source !== 'kill') {
        sound.playSFX('upgrade');
      }
      if (xpNoticeTimerRef.current !== null) {
        window.clearTimeout(xpNoticeTimerRef.current);
      }
      setRecentXpNotice({
        id: Date.now() + Math.floor(Math.random() * 1000),
        source,
        label:
          options?.label ??
          (source === 'mission'
            ? 'Misión completada'
            : source === 'patrol'
            ? 'Patrulla completada'
            : 'Experiencia de combate'),
        xpGained: cleanXp,
        results,
      });
      xpNoticeTimerRef.current = window.setTimeout(() => {
        setRecentXpNotice(null);
        xpNoticeTimerRef.current = null;
      }, anyLeveledUp ? 4200 : 3000);
    }

    return results;
  };

  const drainHeroXp = (
    heroId: string,
    xpLoss: number
  ): { actualLost: number; remainingXp: number } => {
    const cleanLoss = Math.max(0, Math.round(xpLoss));
    if (cleanLoss <= 0 || !heroId) return { actualLost: 0, remainingXp: 0 };
    const normTarget = normalizeHeroXpId(heroId);
    let actualLost = 0;
    let remainingXp = 0;
    const nextHeroes = heroesRef.current.map((h) => {
      if (normalizeHeroXpId(h.id) !== normTarget) return h;
      const curXp = Math.max(0, Math.round(h.currentXp || 0));
      const nextXp = Math.max(0, curXp - cleanLoss);
      actualLost = curXp - nextXp;
      remainingXp = nextXp;
      return { ...h, currentXp: nextXp };
    });
    if (actualLost > 0) {
      heroesRef.current = nextHeroes;
      setHeroes(nextHeroes);
    }
    return { actualLost, remainingXp };
  };

  const levelUpHero = (heroId: string): boolean => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero || hero.level >= MAX_HERO_LEVEL) return false;

    // Cost scales with level
    const goldCost = hero.level * 150;
    if (gold < goldCost) {
      sound.playSFX('hurt');
      return false;
    }

    setGold((prev) => prev - goldCost);
    sound.playSFX('upgrade');

    const nextLevel = hero.level + 1;
    if (nextLevel >= 10) playGames.unlockAchievement('ach_level_10');
    if (nextLevel >= 25) playGames.unlockAchievement('ach_level_25');

    setHeroes((prev) => {
      const updated = prev.map((h) => {
        if (h.id !== heroId) return h;
        const newLvl = Math.min(MAX_HERO_LEVEL, h.level + 1);
        const statMult = 1.08;
        return {
          ...h,
          level: newLvl,
          currentXp: 0,
          xpToNextLevel: Math.round(h.xpToNextLevel * 1.25),
          stats: {
            ...h.stats,
            maxHp: Math.round(h.stats.maxHp * statMult),
            hp: Math.round(h.stats.maxHp * statMult),
            attack: Math.round(h.stats.attack * statMult),
            defense: Math.round(h.stats.defense * statMult),
            critRate: Math.min(0.95, h.stats.critRate * statMult),
          },
        };
      });
      heroesRef.current = updated;
      return updated;
    });
    return true;
  };

  const startPatrol = (patrolId: string, heroIds: string[]): boolean => {
    const patrol = PATROLS.find((p) => p.id === patrolId);
    if (!patrol || heroIds.length === 0) return false;

    // Check if already active
    if (activePatrols.some((p) => p.patrolId === patrolId)) return false;

    const now = Date.now();
    const newActive: ActivePatrol = {
      patrolId,
      heroIds,
      startTime: now,
      endTime: now + patrol.durationSeconds * 1000,
    };

    setActivePatrols((prev) => [...prev, newActive]);
    // Mark heroes in patrol
    setHeroes((prev) =>
      prev.map((h) => (heroIds.includes(h.id) ? { ...h, inPatrol: true } : h))
    );

    sound.playSFX('click');
    return true;
  };

  const claimPatrol = (patrolId: string): boolean => {
    const active = activePatrols.find((p) => p.patrolId === patrolId);
    if (!active) return false;
    if (Date.now() < active.endTime) return false;

    const patrol = PATROLS.find((p) => p.id === patrolId);
    if (!patrol) return false;

    // Award rewards
    setGold((prev) => clampCurrency(prev + patrol.rewards.gold));
    setSummonCrystals((prev) => clampCurrency(prev + patrol.rewards.crystals));
    setAstralShards((prev) => clampCurrency(prev + patrol.rewards.crystals));

    // Free heroes y otorgar XP de patrulla con subida de nivel real
    setHeroes((prev) => {
      const updated = prev.map((h) => (active.heroIds.includes(h.id) ? { ...h, inPatrol: false } : h));
      heroesRef.current = updated;
      return updated;
    });
    if (patrol.rewards.xp > 0) {
      grantHeroXp(active.heroIds, patrol.rewards.xp, {
        source: 'patrol',
        label: `Patrulla: ${patrol.name}`,
      });
    }

    // Remove from active
    setActivePatrols((prev) => prev.filter((p) => p.patrolId !== patrolId));
    sound.playSFX('victory');
    playGames.unlockAchievement('ach_patrol_done');
    return true;
  };

  /** Une el equipo equipable con los objetos de categoría 'equipment' de la estantería. */
  const getOwnedEquipment = (): EquipmentItem[] => {
    const equipmentIds = new Set(equipment.map((e) => e.id));
    const unlinkedLegacyNames = new Set(
      equipment
        .filter((e) => !shelfInventory.some((s) => s.equipId === e.id))
        .map((e) => e.name.trim().toLowerCase())
    );
    const consumedLegacyNames = new Set<string>();

    const fromShelf: EquipmentItem[] = [];
    for (const it of shelfInventory) {
      if (it.category !== 'equipment') continue;
      if (it.equipId && equipmentIds.has(it.equipId)) continue;
      const normalizedName = it.name.trim().toLowerCase();
      if (!it.equipId && unlinkedLegacyNames.has(normalizedName) && !consumedLegacyNames.has(normalizedName)) {
        consumedLegacyNames.add(normalizedName);
        continue;
      }
      const level = Math.max(1, it.level ?? 1);
      const stats =
        it.stats && (it.stats.attack || it.stats.defense || it.stats.hp || it.stats.speed || it.stats.critRate)
          ? it.stats
          : getDefaultEquipmentStats({ ...it, level });
      fromShelf.push({
        id: `shelf_${it.id}`,
        name: it.name,
        type: guessEquipmentType(it.name, it.icon),
        rarity: (it.rarity ?? 'R') as EquipmentItem['rarity'],
        level,
        icon: it.icon,
        description: it.description ?? 'Objeto guardado en el inventario.',
        stats,
      });
    }
    return [...equipment, ...fromShelf];
  };

  const equipHeroItem = (heroId: string, equipId: string) => {
    let item = equipment.find((e) => e.id === equipId);
    if (!item) {
      // Piezas que solo viven en la estantería: al equiparlas pasan a ser equipo real.
      const fromShelf = getOwnedEquipment().find((e) => e.id === equipId);
      if (!fromShelf) return;
      const shelfId = equipId.startsWith('shelf_') ? equipId.slice('shelf_'.length) : null;
      const stableId = shelfId ? `shelf_${shelfId}` : `forged_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const real: EquipmentItem = { ...fromShelf, id: stableId };
      setEquipment((prev) => (prev.some((e) => e.id === stableId) ? prev : [...prev, real]));
      if (shelfId) {
        setShelfInventory((prev) =>
          prev.map((s) => (s.id === shelfId ? { ...s, equipId: stableId } : s))
        );
      }
      item = real;
    }

    if (item.type === 'weapon' && !canHeroEquipWeapon(heroId, item).allowed) {
      sound.playSFX('hurt');
      return;
    }

    setHeroes((prev) =>
      prev.map((h) => {
        if (h.id !== heroId) return h;
        const newEquipped = { ...h.equipped };
        if (item.type === 'weapon') newEquipped.weapon = item;
        else if (item.type === 'armor') newEquipped.armor = item;
        else if (item.type === 'helmet') newEquipped.helmet = item;
        else if (item.type === 'ring') newEquipped.ring = item;
        else newEquipped.accessory = item;

        return { ...h, equipped: newEquipped };
      })
    );
    sound.playSFX('click');
  };

  const unequipHeroItem = (heroId: string, slot: 'weapon' | 'armor' | 'helmet' | 'ring' | 'accessory') => {
    setHeroes((prev) =>
      prev.map((h) => {
        if (h.id !== heroId) return h;
        const newEquipped = { ...h.equipped };
        delete newEquipped[slot];
        return { ...h, equipped: newEquipped };
      })
    );
    sound.playSFX('click');
  };

  const computeUpgradedStats = (
    current: Partial<EquipmentItem['stats']>,
    fallbackItem: Pick<ShelfItem, 'name' | 'icon' | 'rarity' | 'level'>
  ) => {
    const hasStats =
      typeof current?.attack === 'number' ||
      typeof current?.defense === 'number' ||
      typeof current?.hp === 'number' ||
      typeof current?.speed === 'number' ||
      typeof current?.critRate === 'number';
    const base = hasStats ? current : getDefaultEquipmentStats(fallbackItem);
    const scaleStat = (val: number | undefined, minStep: number) =>
      typeof val === 'number' && val > 0 ? Math.max(val + minStep, Math.round(val * 1.15)) : undefined;

    return {
      ...base,
      attack: scaleStat(base?.attack, 3),
      defense: scaleStat(base?.defense, 2),
      hp: scaleStat(base?.hp, 15),
      speed:
        typeof base?.speed === 'number' && base.speed > 0
          ? Math.max(base.speed + 2, Math.round(base.speed * 1.08))
          : undefined,
    };
  };

  const upgradeEquipmentItem = (equipId: string, gemCostOverride?: number): boolean => {
    const item = equipment.find((e) => e.id === equipId);
    // Las piezas que solo están en la estantería también se pueden mejorar: pasan a equipo real.
    const fromShelf = item ? undefined : getOwnedEquipment().find((e) => e.id === equipId);
    const base = item ?? fromShelf;
    if (!base) return false;

    if (typeof gemCostOverride === 'number') {
      if (astralShards < gemCostOverride) {
        sound.playSFX('hurt');
        return false;
      }
      if (gemCostOverride > 0) setAstralShards((prev) => prev - gemCostOverride);
    } else {
      const cost = base.level * 400;
      if (gold < cost) {
        sound.playSFX('hurt');
        return false;
      }
      setGold((prev) => prev - cost);
    }
    sound.playSFX('upgrade');
    playGames.unlockAchievement('ach_forge_master');

    const nextLevel = base.level + 1;
    const nextStats = computeUpgradedStats(base.stats, {
      name: base.name,
      icon: base.icon,
      rarity: base.rarity,
      level: base.level,
    });

    if (fromShelf) {
      const shelfId = equipId.startsWith('shelf_') ? equipId.slice('shelf_'.length) : null;
      const newEquipId = shelfId
        ? `shelf_${shelfId}`
        : `forged_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setEquipment((prev) =>
        prev.some((e) => e.id === newEquipId)
          ? prev.map((e) =>
              e.id === newEquipId ? { ...e, level: nextLevel, stats: nextStats } : e
            )
          : [...prev, { ...base, id: newEquipId, level: nextLevel, stats: nextStats }]
      );
      if (shelfId) {
        setShelfInventory((prev) =>
          prev.map((s) =>
            s.id === shelfId
              ? {
                  ...s,
                  level: nextLevel,
                  stats: nextStats,
                  priceGold: Math.round((s.priceGold || 150) * 1.18),
                  equipId: newEquipId,
                }
              : s
          )
        );
      }
      return true;
    }

    setEquipment((prev) =>
      prev.map((e) => (e.id === equipId ? { ...e, level: nextLevel, stats: nextStats } : e))
    );
    setShelfInventory((prev) =>
      prev.map((s) =>
        s.equipId === equipId
          ? {
              ...s,
              level: nextLevel,
              stats: nextStats,
              priceGold: Math.round((s.priceGold || 150) * 1.18),
            }
          : s
      )
    );
    setHeroes((prev) =>
      prev.map((h) => {
        if (!h.equipped) return h;
        let changed = false;
        const nextEquipped = { ...h.equipped };
        (['weapon', 'armor', 'helmet', 'ring', 'accessory'] as const).forEach((slot) => {
          const eq = nextEquipped[slot];
          if (eq && eq.id === equipId) {
            nextEquipped[slot] = { ...eq, level: nextLevel, stats: nextStats };
            changed = true;
          }
        });
        return changed ? { ...h, equipped: nextEquipped } : h;
      })
    );
    return true;
  };

  const upgradeShelfItem = (itemId: string): boolean => {
    const item = shelfInventory.find((it) => it.id === itemId);
    if (!item || !isUpgradableShelfEquipment(item)) return false;

    const currentLevel = Math.max(1, item.level ?? 1);
    const cost = getShelfEquipmentUpgradeCost(currentLevel);
    if (gold < cost) {
      sound.playSFX('hurt');
      return false;
    }

    setGold((prev) => prev - cost);
    sound.playSFX('upgrade');
    playGames.unlockAchievement('ach_forge_master');

    const nextLevel = currentLevel + 1;
    const nextStats = computeUpgradedStats(item.stats ?? {}, {
      name: item.name,
      icon: item.icon,
      rarity: item.rarity,
      level: currentLevel,
    });
    const nextPriceGold = Math.round((item.priceGold || 150) * 1.18);
    const targetEquipId = item.equipId || `forged_${item.id}`;

    setShelfInventory((prev) =>
      prev.map((it) =>
        it.id === itemId
          ? {
              ...it,
              level: nextLevel,
              stats: nextStats,
              priceGold: nextPriceGold,
              equipId: targetEquipId,
            }
          : it
      )
    );

    setEquipment((prev) => {
      const idx = prev.findIndex((e) => e.id === targetEquipId);
      if (idx >= 0) {
        return prev.map((e) =>
          e.id === targetEquipId ? { ...e, level: nextLevel, stats: nextStats } : e
        );
      }
      const created: EquipmentItem = {
        id: targetEquipId,
        name: item.name,
        type: guessEquipmentType(item.name, item.icon),
        rarity: item.rarity,
        level: nextLevel,
        icon: item.icon,
        description: item.description || 'Pieza mejorada desde la estantería de Icespear.',
        stats: nextStats,
      };
      return [...prev, created];
    });

    setHeroes((prev) =>
      prev.map((h) => {
        if (!h.equipped) return h;
        let changed = false;
        const nextEquipped = { ...h.equipped };
        (['weapon', 'armor', 'helmet', 'ring', 'accessory'] as const).forEach((slot) => {
          const eq = nextEquipped[slot];
          if (eq && eq.id === targetEquipId) {
            nextEquipped[slot] = { ...eq, level: nextLevel, stats: nextStats };
            changed = true;
          }
        });
        return changed ? { ...h, equipped: nextEquipped } : h;
      })
    );

    return true;
  };

  const forgeNewEquipment = (type: 'weapon' | 'armor' | 'ring'): boolean => {
    const costGold = 1200;
    const ingots = inventory.find((i) => i.id === 'lingote_hierro');
    if (gold < costGold || !ingots || ingots.count < 5) {
      sound.playSFX('hurt');
      return false;
    }

    // deduct resources
    setGold((prev) => prev - costGold);
    setInventory((prev) =>
      prev.map((i) => (i.id === 'lingote_hierro' ? { ...i, count: i.count - 5 } : i))
    );

    const rarities: ('SR' | 'SSR' | 'UR')[] = ['SR', 'SR', 'SSR', 'UR'];
    const chosenRarity = rarities[Math.floor(Math.random() * rarities.length)];

    const id = `forge_${type}_${Date.now()}`;
    const nameMap = {
      weapon: 'Filo Templado de Icespear',
      armor: 'Armadura Pesada de las Cumbres',
      ring: 'Anillo de Amatista Purificada',
    };
    const iconMap = {
      weapon: '/assets/items/ESPADA LOUX.webp',
      armor: '/assets/items/ARMADURA LOUX.webp',
      ring: '/assets/items/ANILLO ORO.webp',
    };

    const newItem: EquipmentItem = {
      id,
      name: `${nameMap[type]} (${chosenRarity})`,
      type,
      rarity: chosenRarity,
      level: 1,
      icon: iconMap[type],
      description: 'Una pieza de alta calidad recién moldeada en los fuegos de la herrería.',
      stats: {
        attack: type === 'weapon' || type === 'ring' ? Math.floor(Math.random() * 30 + 40) : undefined,
        defense: type === 'armor' || type === 'ring' ? Math.floor(Math.random() * 25 + 30) : undefined,
        hp: type === 'armor' ? Math.floor(Math.random() * 100 + 150) : undefined,
      },
    };

    setEquipment((prev) => [...prev, newItem]);
    sound.playSFX('victory');
    playGames.unlockAchievement('ach_forge_master');
    return true;
  };

  const addForgedEquipment = (forged: Omit<EquipmentItem, 'id'>): EquipmentItem => {
    const item: EquipmentItem = {
      ...forged,
      id: `forged_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    setEquipment((prev) => [...prev, item]);
    return item;
  };

  const buyShopItem = (itemId: string): boolean => {
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    if (!item) return false;
    if (gold < item.costGold) {
      sound.playSFX('hurt');
      return false;
    }

    setGold((prev) => prev - item.costGold);
    sound.playSFX('coin');

    if (item.id === 'shop_crystals_single') {
      setSummonCrystals((prev) => clampCurrency(prev + 100));
      setAstralShards((prev) => clampCurrency(prev + 100));
    } else if (item.id === 'shop_crystals_bundle') {
      setSummonCrystals((prev) => clampCurrency(prev + 900));
      setAstralShards((prev) => clampCurrency(prev + 900));
    } else if (item.id === 'shop_potions_pack') {
      setInventory((prev) =>
        prev.map((i) => (i.id === 'xp_potion_3' ? { ...i, count: i.count + 5 } : i))
      );
    } else if (item.id === 'shop_lingotes_pack') {
      setInventory((prev) =>
        prev.map((i) => (i.id === 'lingote_hierro' ? { ...i, count: i.count + 10 } : i))
      );
    } else if (item.id === 'shop_beer') {
      setInventory((prev) =>
        prev.map((i) => (i.id === 'food_ramen' ? { ...i, count: i.count + 3 } : i))
      );
    }

    return true;
  };

  const addInventoryItem = (itemId: string, count: number = 1) => {
    if (count <= 0) return;
    const template = INITIAL_INVENTORY.find((item) => item.id === itemId);
    if (!template) return;
    setInventory((prev) => {
      const exists = prev.some((item) => item.id === itemId);
      return exists
        ? prev.map((item) => (item.id === itemId ? { ...item, count: item.count + count } : item))
        : [...prev, { ...template, count }];
    });
  };

  const useInventoryItem = (itemId: string, heroId?: string): boolean => {
    const item = inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return false;

    if (item.effect?.xpAmount && heroId) {
      grantHeroXp([heroId], item.effect.xpAmount, {
        source: 'item',
        label: item.name,
        silent: true,
      });
      sound.playSFX('upgrade');
    }

    setInventory((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, count: i.count - 1 } : i)).filter((i) => i.count > 0)
    );
    return true;
  };

  const awakenHero = (heroId: string, materials: { id: string; count: number }[], goldCost: number): boolean => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero || (hero.stars ?? 1) >= 5) return false;

    const hasMaterials = materials.every(
      (m) => m.count > 0 && (inventory.find((i) => i.id === m.id)?.count ?? 0) >= m.count
    );
    if (!hasMaterials || gold < goldCost) {
      sound.playSFX('hurt');
      return false;
    }

    if (goldCost > 0) setGold((prev) => prev - goldCost);
    setInventory((prev) =>
      prev
        .map((item) => {
          const spend = materials.find((m) => m.id === item.id);
          return spend ? { ...item, count: item.count - spend.count } : item;
        })
        .filter((item) => item.count > 0)
    );
    setHeroes((prev) =>
      prev.map((h) => (h.id === heroId ? { ...h, stars: Math.min(5, (h.stars ?? 1) + 1) } : h))
    );
    sound.playSFX('upgrade');
    return true;
  };

  const upgradeHeroUltimate = (heroId: string, payment: 'gold' | 'crystals'): boolean => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero) {
      sound.playSFX('hurt');
      return false;
    }

    const currentLevel = Math.max(1, hero.ultimateLevel ?? 1);
    const availableDupes = Math.max(0, hero.dupes ?? 0);
    if (currentLevel >= 6 || availableDupes < 1) {
      sound.playSFX('hurt');
      return false;
    }

    const goldCost = currentLevel * 25000;
    const crystalCost = currentLevel * 5;

    if (payment === 'gold') {
      if (gold < goldCost) {
        sound.playSFX('hurt');
        return false;
      }
      setGold((prev) => Math.max(0, prev - goldCost));
    } else {
      if (astralShards < crystalCost) {
        sound.playSFX('hurt');
        return false;
      }
      setAstralShards((prev) => Math.max(0, prev - crystalCost));
    }

    setHeroes((prev) =>
      prev.map((h) =>
        h.id === heroId
          ? {
              ...h,
              dupes: Math.max(0, (h.dupes ?? 0) - 1),
              ultimateLevel: Math.min(6, Math.max(1, h.ultimateLevel ?? 1) + 1),
            }
          : h
      )
    );
    sound.playSFX('upgrade');
    sound.playSFX('crystal', { volume: 0.55, rate: 1.08 });
    return true;
  };

  const evolveHeroRarity = (
    heroId: string
  ): { ok: boolean; nextRarity?: 'SR' | 'SSR'; unlockedSkinName?: string } => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero) return { ok: false };
    if (hero.rarity !== 'R' && hero.rarity !== 'SR') {
      sound.playSFX('hurt');
      return { ok: false };
    }
    const atMaxLevel = (hero.level ?? 1) >= MAX_HERO_LEVEL;
    const atMaxStars = (hero.stars ?? 1) >= 5;
    const atMaxUlt = (hero.ultimateLevel ?? 1) >= 6;
    if (!atMaxLevel || !atMaxStars || !atMaxUlt) {
      sound.playSFX('hurt');
      return { ok: false };
    }

    const nextRarity: 'SR' | 'SSR' = hero.rarity === 'R' ? 'SR' : 'SSR';
    const canonical = INITIAL_HEROES.find((h) => h.id === heroId);
    const origRarity = canonical?.rarity ?? hero.rarity;
    const rankNum = (r: string) => (r === 'UR' ? 3 : r === 'SSR' ? 2 : r === 'SR' ? 1 : 0);
    const evolutionSteps = Math.max(1, rankNum(nextRarity) - rankNum(origRarity));
    // Cada ascensión incrementa permanentemente las stats base (+38% por tier de rareza)
    const baseMult = Math.pow(1.38, evolutionSteps);
    const refStats = canonical?.stats ?? hero.stats;
    const newMaxHp = Math.round(refStats.maxHp * baseMult);
    const newAttack = Math.round(refStats.attack * baseMult);
    const newDefense = Math.round(refStats.defense * baseMult);
    const newSpeed = Math.round(refStats.speed + evolutionSteps * 5);
    const newCritRate = Math.min(0.65, Number((refStats.critRate + evolutionSteps * 0.025).toFixed(3)));

    setHeroes((prev) =>
      prev.map((h) =>
        h.id === heroId
          ? {
              ...h,
              rarity: nextRarity,
              level: 1,
              currentXp: 0,
              xpToNextLevel: 100,
              stars: 1,
              ultimateLevel: 1,
              stats: {
                ...h.stats,
                hp: newMaxHp,
                maxHp: newMaxHp,
                attack: newAttack,
                defense: newDefense,
                speed: newSpeed,
                critRate: newCritRate,
              },
            }
          : h
      )
    );

    // Desbloquear la skin de ascensión del héroe (p. ej. Armadura de Dragón Blanco para Arlem)
    let unlockedSkinName: string | undefined;
    const heroSkinsList = HERO_SKINS_BY_HERO[normalizeSkinHeroId(heroId)] ?? [];
    const evoSkin =
      heroSkinsList.find((s) => s.unlockedByEvolution) ??
      heroSkinsList.find((s) => !s.ownedByDefault && !isSkinUnlocked(heroId, s.id));
    if (evoSkin) {
      unlockHeroSkin(heroId, evoSkin.id);
      equipHeroSkin(heroId, evoSkin.id);
      unlockedSkinName = evoSkin.name;
    }

    sound.playSFX('powerup');
    sound.playSFX('sparkle', { volume: 0.7 });
    return { ok: true, nextRarity, unlockedSkinName };
  };

  const resetInventory = () => {
    setShelfInventory([]);
    safeStorage.setItem(STORAGE_SHELF_KEY, JSON.stringify([]));
    sound.playSFX('sparkle');
  };

  const addShelfItem = (itemToAdd: {
    id?: string;
    name: string;
    category?: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
    count?: number;
    icon: string;
    description?: string;
    rarity?: 'R' | 'SR' | 'SSR' | 'UR';
    priceGold?: number;
    effectType?: 'xp' | 'gold' | 'stat';
    effectValue?: number;
    level?: number;
    stats?: ShelfItem['stats'];
    equipId?: string;
  }) => {
    setShelfInventory((prev) => {
      const cleanName = itemToAdd.name.trim();
      const itemId = itemToAdd.id || cleanName.toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const addCount = Math.max(1, itemToAdd.count || 1);

      let cat = itemToAdd.category;
      if (!cat) {
        const lName = cleanName.toLowerCase();
        if (lName.includes('kit') || lName.includes('tinte')) {
          cat = 'tools';
        } else if (
          lName.includes('ramen') ||
          lName.includes('pizza') ||
          lName.includes('hamburguesa') ||
          lName.includes('pan') ||
          lName.includes('sushi') ||
          lName.includes('quesarito') ||
          lName.includes('comida') ||
          lName.includes('alimento') ||
          lName.includes('tortilla') ||
          lName.includes('estofado')
        ) {
          cat = 'food';
        } else if (lName.includes('carta') || lName.includes('baraja')) {
          cat = 'cards';
        } else if (
          /anillo|medallon|marca|espada|daga|lanza|tridente|ropera|hacha|martillo|grimorio|arco|mandoble|casco|armadura|coraza|abrigo|piel/.test(
            lName
          )
        ) {
          cat = 'equipment';
        } else {
          cat = 'materials';
        }
      }

      const isWeapon = isWeaponShelfItem({
        id: itemId,
        name: cleanName,
        category: cat,
        icon: itemToAdd.icon,
      });

      if (isWeapon) {
        const usedIds = new Set(prev.map((it) => it.id));
        const rarity = itemToAdd.rarity || 'SR';
        const level = Math.max(1, itemToAdd.level ?? 1);
        const baseStats =
          itemToAdd.stats &&
          (itemToAdd.stats.attack ||
            itemToAdd.stats.defense ||
            itemToAdd.stats.hp ||
            itemToAdd.stats.speed ||
            itemToAdd.stats.critRate)
            ? { ...itemToAdd.stats }
            : getDefaultEquipmentStats({
                name: cleanName,
                icon: itemToAdd.icon,
                rarity,
                level,
              });

        const addedWeapons: ShelfItem[] = [];
        for (let i = 0; i < addCount; i++) {
          let uniqueId = itemId;
          if (i > 0 || usedIds.has(uniqueId)) {
            do {
              uniqueId = `${itemId}__${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            } while (usedIds.has(uniqueId));
          }
          usedIds.add(uniqueId);
          addedWeapons.push({
            id: uniqueId,
            name: cleanName,
            category: 'equipment',
            count: 1,
            icon: itemToAdd.icon,
            rarity,
            description: itemToAdd.description || `${cleanName} adquirido en el mercado de Icespear.`,
            priceGold: itemToAdd.priceGold || 150,
            level,
            stats: { ...baseStats },
            equipId: i === 0 ? itemToAdd.equipId : undefined,
          });
        }
        return [...prev, ...addedWeapons];
      }

      const existingIdx = prev.findIndex(
        (it) => it.id === itemId || it.name.toLowerCase() === cleanName.toLowerCase()
      );

      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = {
          ...copy[existingIdx],
          count: copy[existingIdx].count + addCount,
        };
        return copy;
      }

      const newItem: ShelfItem = {
        id: itemId,
        name: cleanName,
        category: cat,
        count: addCount,
        icon: itemToAdd.icon,
        rarity: itemToAdd.rarity || 'SR',
        description: itemToAdd.description || `${cleanName} adquirido en el mercado de Icespear.`,
        priceGold: itemToAdd.priceGold || 150,
        effectType: itemToAdd.effectType || (cat === 'food' ? 'xp' : undefined),
        effectValue: itemToAdd.effectValue || (cat === 'food' ? 300 : undefined),
        level: cat === 'equipment' ? Math.max(1, itemToAdd.level ?? 1) : undefined,
        stats: itemToAdd.stats,
        equipId: itemToAdd.equipId,
      };

      return [...prev, newItem];
    });
  };

  const consumeShelfItem = (itemId: string): boolean => {
    const item = shelfInventory.find((it) => it.id === itemId);
    if (!item || item.count <= 0) return false;

    if (item.effectType === 'xp' && item.effectValue) {
      grantHeroXp(
        heroesRef.current.map((h) => h.id),
        item.effectValue,
        { source: 'item', label: item.name }
      );
      sound.playSFX('upgrade');
    }

    setShelfInventory((prev) =>
      prev
        .map((it) => (it.id === itemId ? { ...it, count: it.count - 1 } : it))
        .filter((it) => it.count > 0)
    );
    return true;
  };

  const sellShelfItem = (itemId: string, quantity: number = 1): boolean => {
    const item = shelfInventory.find((it) => it.id === itemId);
    if (!item || item.count <= 0) return false;
    const sellCount = Math.max(1, Math.min(item.count, Math.floor(quantity)));

    addGold(item.priceGold * sellCount);
    setShelfInventory((prev) =>
      prev
        .map((it) => (it.id === itemId ? { ...it, count: it.count - sellCount } : it))
        .filter((it) => it.count > 0)
    );
    sound.playSFX('coin');
    return true;
  };

  const removeShelfItem = (itemId: string, count: number = 1): boolean => {
    let success = false;
    setShelfInventory((prev) => {
      const idx = prev.findIndex((it) => it.id === itemId);
      if (idx === -1 || prev[idx].count < count) return prev;
      success = true;
      const copy = [...prev];
      if (copy[idx].count <= count) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], count: copy[idx].count - count };
      }
      return copy;
    });
    return success;
  };

  const getMaterialCount = (icon: string, name?: string): number => {
    const clean = (s?: string) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
    const targetIcon = clean(icon);
    const targetName = clean(name);

    let total = 0;

    const matches = (itIconStr: string, itNameStr: string, itIdStr: string) => {
      const itIcon = clean(itIconStr);
      const itName = clean(itNameStr);
      const itId = clean(itIdStr);

      // Exact or substring path matching
      if (targetIcon && (itIcon === targetIcon || itIcon.includes(targetIcon) || targetIcon.includes(itIcon))) return true;
      if (targetName && (itName === targetName || itName.includes(targetName) || targetName.includes(itName))) return true;
      if (targetName && (itId.includes(targetName) || targetName.includes(itId))) return true;

      // Mango de Lanza vs Mango de Espada
      const targetIsLanzaHandle = targetIcon.includes('lanza') || targetName.includes('lanza');
      const itemIsLanzaHandle = itIcon.includes('lanza') || itName.includes('lanza') || itId.includes('lanza');
      if (targetIsLanzaHandle && itemIsLanzaHandle) return true;
      if (targetIsLanzaHandle && !itemIsLanzaHandle) return false;

      // Mango de Espada
      if (
        (targetIcon.includes('mango') || targetName.includes('mango')) &&
        (itIcon.includes('mango') || itName.includes('mango') || itId.includes('mango')) &&
        !itemIsLanzaHandle
      ) {
        return true;
      }

      // Lingote de Hierro
      const isTargetIron =
        (targetIcon.includes('lingote') || targetName.includes('hierro')) &&
        !targetIcon.includes('plata') &&
        !targetIcon.includes('oro') &&
        !targetIcon.includes('cobre') &&
        !targetIcon.includes('electrum') &&
        !targetIcon.includes('mithrill') &&
        !targetIcon.includes('netherita');
      if (
        isTargetIron &&
        (itName.includes('hierro') || itId.includes('hierro') || itIcon.includes('lingote_app'))
      ) {
        return true;
      }

      // Lingotes específicos
      if (targetIcon.includes('plata') && (itName.includes('plata') || itIcon.includes('plata') || itId.includes('plata'))) return true;
      if (targetIcon.includes('cobre') && (itName.includes('cobre') || itIcon.includes('cobre') || itId.includes('cobre'))) return true;
      if (targetIcon.includes('oro') && (itName.includes('oro') || itIcon.includes('oro') || itId.includes('oro'))) return true;
      if (targetIcon.includes('electrum') && (itName.includes('electrum') || itIcon.includes('electrum') || itId.includes('electrum'))) return true;
      if (targetIcon.includes('mithrill') && (itName.includes('mithrill') || itIcon.includes('mithrill') || itId.includes('mithrill'))) return true;
      if (targetIcon.includes('netherita') && (itName.includes('netherita') || itIcon.includes('netherita') || itId.includes('netherita'))) return true;
      if (targetIcon.includes('estelar') && (itName.includes('estelar') || itIcon.includes('estelar') || itId.includes('estelar'))) return true;

      // Quitina & Cryovain
      if (targetIcon.includes('quitina') && (itName.includes('quitina') || itIcon.includes('quitina') || itId.includes('quitina'))) return true;
      if (targetIcon.includes('cryovain') && (itName.includes('cryovain') || itIcon.includes('cryovain') || itId.includes('cryovain'))) return true;

      // Kits
      if (targetIcon.includes('herreria') && (itIcon.includes('herreria') || itName.includes('herreria') || itId.includes('herreria'))) return true;
      if (targetIcon.includes('joyeria') && (itIcon.includes('joyeria') || itName.includes('joyeria') || itId.includes('joyeria'))) return true;
      if (targetIcon.includes('inscripcion') && (itIcon.includes('inscripcion') || itName.includes('inscripcion') || itId.includes('inscripcion'))) return true;
      if (targetIcon.includes('peleteria') && (itIcon.includes('peleteria') || itName.includes('peleteria') || itId.includes('peleteria'))) return true;

      return false;
    };

    shelfInventory.forEach((it) => {
      if (matches(it.icon, it.name, it.id)) total += it.count;
    });

    inventory.forEach((it) => {
      if (matches(it.icon, it.name, it.id)) total += it.count;
    });

    return total;
  };

  const deductMaterials = (requirements: { icon: string; name?: string; count: number }[]): boolean => {
    // 1. Verify player has all materials first
    for (const req of requirements) {
      if (getMaterialCount(req.icon, req.name) < req.count) {
        return false;
      }
    }

    // 2. Deduct from shelfInventory
    setShelfInventory((prev) => {
      const copy = prev.map((item) => ({ ...item }));

      for (const req of requirements) {
        let needed = req.count;
        const clean = (s?: string) => s?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
        const targetIcon = clean(req.icon);
        const targetName = clean(req.name);

        for (let i = 0; i < copy.length && needed > 0; i++) {
          const it = copy[i];
          const itIcon = clean(it.icon);
          const itName = clean(it.name);
          const itId = clean(it.id);

          const isDirect = targetIcon && (itIcon === targetIcon || itIcon.includes(targetIcon) || targetIcon.includes(itIcon));
          const isName = targetName && (itName === targetName || itName.includes(targetName) || targetName.includes(itName));
          const isId = targetName && (itId.includes(targetName) || targetName.includes(itId));

          const isTargetLanzaHandle = targetIcon.includes('lanza') || targetName.includes('lanza');
          const isItemLanzaHandle = itIcon.includes('lanza') || itName.includes('lanza') || itId.includes('lanza');
          const isLanzaHandle = isTargetLanzaHandle && isItemLanzaHandle;

          const isSwordHilt =
            !isTargetLanzaHandle &&
            !isItemLanzaHandle &&
            (targetIcon.includes('mango') || targetName.includes('mango')) &&
            (itIcon.includes('mango') || itName.includes('mango') || itId.includes('mango'));

          const isTargetIron =
            (targetIcon.includes('lingote') || targetName.includes('hierro')) &&
            !targetIcon.includes('plata') &&
            !targetIcon.includes('oro') &&
            !targetIcon.includes('cobre') &&
            !targetIcon.includes('electrum') &&
            !targetIcon.includes('mithrill') &&
            !targetIcon.includes('netherita');
          const isIronIngot =
            isTargetIron &&
            (itName.includes('hierro') || itId.includes('hierro') || itIcon.includes('lingote_app'));

          const isPlata = targetIcon.includes('plata') && (itName.includes('plata') || itIcon.includes('plata') || itId.includes('plata'));
          const isCobre = targetIcon.includes('cobre') && (itName.includes('cobre') || itIcon.includes('cobre') || itId.includes('cobre'));
          const isOro = targetIcon.includes('oro') && (itName.includes('oro') || itIcon.includes('oro') || itId.includes('oro'));
          const isElectrum = targetIcon.includes('electrum') && (itName.includes('electrum') || itIcon.includes('electrum') || itId.includes('electrum'));
          const isQuitina = targetIcon.includes('quitina') && (itName.includes('quitina') || itIcon.includes('quitina') || itId.includes('quitina'));
          const isCryovain = targetIcon.includes('cryovain') && (itName.includes('cryovain') || itIcon.includes('cryovain') || itId.includes('cryovain'));
          const isKitHerreria = targetIcon.includes('herreria') && (itIcon.includes('herreria') || itName.includes('herreria') || itId.includes('herreria'));
          const isKitJoyeria = targetIcon.includes('joyeria') && (itIcon.includes('joyeria') || itName.includes('joyeria') || itId.includes('joyeria'));
          const isKitInscripcion = targetIcon.includes('inscripcion') && (itIcon.includes('inscripcion') || itName.includes('inscripcion') || itId.includes('inscripcion'));

          if (
            isDirect ||
            isName ||
            isId ||
            isLanzaHandle ||
            isSwordHilt ||
            isIronIngot ||
            isPlata ||
            isCobre ||
            isOro ||
            isElectrum ||
            isQuitina ||
            isCryovain ||
            isKitHerreria ||
            isKitJoyeria ||
            isKitInscripcion
          ) {
            const deduct = Math.min(it.count, needed);
            it.count -= deduct;
            needed -= deduct;
          }
        }
      }

      return copy.filter((it) => it.count > 0);
    });

    return true;
  };

  const resetAllData = () => {
    safeStorage.clear();
    setGold(3500);
    setSummonCrystals(1000);
    setAstralShards(120);
    setTieflingTickets(10);
    setHeroes(
      INITIAL_HEROES.filter((h) => STARTER_HERO_IDS.includes(h.id)).map((h) => ({
        ...h,
        portrait: getHeroEffectivePortrait(h.id, h.portrait, { arlem_diaz: 'clasico' }),
      }))
    );
    setUnlockedSkins(defaultUnlockedSkins());
    setEquippedSkins({ arlem_diaz: 'clasico' });
    setTeam(['edacorn', 'arlem_diaz', 'magordito', 'pepe_loux']);
    setTeamSupports([null, null, null, null]);
    setInventory(INITIAL_INVENTORY);
    setShelfInventory([]);
    setEquipment(INITIAL_EQUIPMENT);
    setActivePatrols([]);
    setQuestProgress(createQuestProgressState({
      chapter: 1,
      completedMissions: ['m1_tirano'],
      stars: { m1_tirano: 3 },
      allMissionsCompleted: false,
    }));
    setMailItems(DEFAULT_MAIL);
    setDailyRewardSave({ lastClaimDate: null, streak: 0, totalClaims: 0, presenterId: DEFAULT_PRESENTER_ID });
    setNewPlayerEventSave({ startDate: null, claimedCount: 0, chosenHeroId: null, lastShownDate: null });
    setIsNewPlayerEventOpen(false);
    setIsDailyRewardsOpen(false);
  };

  const restoreGameState = (data: any): boolean => {
    try {
      if (!data || typeof data !== 'object') return false;
      if (typeof data.gold === 'number') setGold(clampCurrency(data.gold));
      if (typeof data.summonCrystals === 'number') setSummonCrystals(clampCurrency(data.summonCrystals));
      if (typeof data.astralShards === 'number') setAstralShards(clampCurrency(data.astralShards));
      if (typeof data.tieflingTickets === 'number') setTieflingTickets(clampCurrency(data.tieflingTickets));
      if (typeof data.playerName === 'string') setPlayerName(data.playerName);
      if (data.unlockedSkins && typeof data.unlockedSkins === 'object') setUnlockedSkins(data.unlockedSkins);
      if (data.equippedSkins && typeof data.equippedSkins === 'object') setEquippedSkins(data.equippedSkins);
      if (Array.isArray(data.heroes)) {
        const nextEquipped = data.equippedSkins && typeof data.equippedSkins === 'object' ? data.equippedSkins : equippedSkins;
        setHeroes(
          data.heroes.map((h: Hero) => ({
            ...h,
            portrait: getHeroEffectivePortrait(h.id, getHeroById(h.id)?.portrait ?? h.portrait, nextEquipped),
          }))
        );
      }
      if (Array.isArray(data.team)) setTeam(data.team);
      if (Array.isArray(data.teamSupports)) setTeamSupports(data.teamSupports);
      if (Array.isArray(data.inventory)) setInventory(data.inventory);
      if (Array.isArray(data.shelfInventory)) setShelfInventory(unstackWeaponShelfItems(data.shelfInventory));
      if (Array.isArray(data.equipment)) setEquipment(data.equipment);
      if (data.questProgress && typeof data.questProgress === 'object') setQuestProgress(createQuestProgressState(data.questProgress));
      return true;
    } catch (e) {
      console.error('Error restoring game state:', e);
      return false;
    }
  };

  const navigateTo = (tab: string, replacePrev = false) => {
    sound.playSFX('click');
    const missionSubviews = ['combat', 'story', 'party', 'drinking_contest', 'door_breach'];
    if (
      tab === 'quest' &&
      !missionSubviews.includes(currentTab) &&
      safeStorage.getItem('cdd_midas_open_chapter_menu_on_return') !== 'true'
    ) {
      setActiveQuestTome(null);
    }
    if (tab !== 'forge') {
      setIsForgeUpgradeOpen(false);
    }
    if (tab === currentTab) {
      return;
    }
    setHistoryStack((prev) => (replacePrev && prev.length > 1 ? [...prev.slice(0, -1), tab] : [...prev, tab]));
    setCurrentTab(tab);
  };

  const goBack = () => {
    sound.playSFX('click');
    // Salir del selector de héroes cancela la misión pendiente.
    setPendingMissionLaunch(null);
    if (currentTab === 'quest' && activeQuestTome !== null) {
      setActiveQuestTome(null);
      return;
    }
    if (currentTab === 'forge' && isForgeUpgradeOpen) {
      setIsForgeUpgradeOpen(false);
      setPendingEquipmentUpgrade(null);
      if (historyStack.length > 1) {
        const newStack = [...historyStack];
        newStack.pop();
        const prev = newStack[newStack.length - 1];
        setHistoryStack(newStack);
        setCurrentTab(prev);
      } else {
        setCurrentTab('santuario');
        setHistoryStack(['santuario']);
      }
      return;
    }
    if (currentTab === 'forge') {
      if (forgeSubcategory) {
        setForgeSubcategory(null);
        return;
      }
      if (forgeCategory) {
        setForgeCategory('');
        return;
      }
    }
    if (historyStack.length > 1) {
      const newStack = [...historyStack];
      newStack.pop(); // remove current
      const prev = newStack[newStack.length - 1];
      setHistoryStack(newStack);
      setCurrentTab(prev);
    } else {
      setCurrentTab('santuario');
      setHistoryStack(['santuario']);
    }
  };

  const isMissionCompleted = (missionId: string): boolean => {
    if (questProgress.allMissionsCompleted) return true;
    return questProgress.completedMissions.includes(missionId);
  };

  const isDreamPlaneUnlocked =
    !!questProgress.allMissionsCompleted || questProgress.completedMissions.includes('m21_coliseo_suenos');
  const isColiseoEventUnlocked = isDreamPlaneUnlocked;

  const restoreQuestChapterCheckpoint = (): boolean => {
    if (questProgress.allMissionsCompleted) return false;

    const chapterStartMission: Record<number, string> = {
      1: 'm1_tirano',
      2: 'm5_minas_historia',
      3: 'm8_intro_capitulo3',
      4: 'm11_llegada_mansion_ferton',
      5: 'm17_despertar_suenos',
      6: 'm21b_casa_gabriel',
    };
    const chapterMissionIds: Record<number, string[]> = {
      1: ['m1_tirano', 'm2_robo', 'm3_bosque', 'm4_puertas_selladas'],
      2: ['m5_minas_historia', 'm3_cuevas_rojo', 'm4_cuevas_azul', 'm5_cuevas_zancudo', 'm6_cuevas_titan', 'm6_puerta_laberinto', 'm7_cuevas_reina', 'm7_epilogo_aldea'],
      3: ['m8_intro_capitulo3', 'm9_emboscada_ferton', 'm10_hobgoblin_boss', 'm10b_encuentro_chispo', 'm10c_callejon_hoggoblins', 'm10d_mansion_baron', 'm10e_taberna_duergar'],
      4: ['m11_llegada_mansion_ferton', 'm12_recibidor_mansion_ferton', 'm13_escaleras_durnik', 'm14_planta_intermedia_ferton', 'm15_despacho_ferton', 'm16_audiencia_baron'],
      5: ['m17_despertar_suenos', 'm18_primera_camara_gorgon', 'm19_segunda_camara_aire', 'm20_tercera_camara_bulezau', 'm21_coliseo_suenos'],
      6: ['m21b_casa_gabriel', 'm21c_forzar_puerta', 'm21d_verdad_gabriel', 'm22_cryovain_final'],
    };
    const savedCheckpoint = safeGetJSON<any>(`${STORAGE_KEY}_quest_checkpoint`, null);
    const chapter = Number.isInteger(savedCheckpoint?.chapter) && savedCheckpoint.chapter >= 1 && savedCheckpoint.chapter <= 6
      ? savedCheckpoint.chapter
      : Math.min(6, Math.max(1, questProgress.chapter));
    const firstMissionId = chapterStartMission[chapter];
    if (!firstMissionId) return false;

    // Para partidas antiguas sin checkpoint, conserva las misiones de capítulos
    // anteriores y elimina cualquier avance del capítulo actual o posterior.
    const currentAndLaterIds = new Set(
      Object.entries(chapterMissionIds)
        .filter(([chapterNumber]) => Number(chapterNumber) >= chapter)
        .flatMap(([, ids]) => ids)
    );
    const sourceCompleted = Array.isArray(savedCheckpoint?.completedMissions)
      ? savedCheckpoint.completedMissions
      : questProgress.completedMissions.filter((id) => {
          const baseId = id.replace(/__(normal|hard)$/, '');
          return !currentAndLaterIds.has(baseId);
        });
    const sourceStars = savedCheckpoint?.stars && typeof savedCheckpoint.stars === 'object'
      ? savedCheckpoint.stars
      : Object.fromEntries(
          Object.entries(questProgress.stars).filter(([id]) => {
            const baseId = id.replace(/__(normal|hard)$/, '');
            return !currentAndLaterIds.has(baseId);
          })
        );
    const restored = createQuestProgressState({
      chapter,
      completedMissions: sourceCompleted,
      stars: sourceStars,
      allMissionsCompleted: false,
    });

    setQuestProgress(restored);
    safeStorage.setItem(`${STORAGE_KEY}_quest_progress`, JSON.stringify({
      chapter: restored.chapter,
      completedMissions: restored.completedMissions,
      stars: restored.stars,
      allMissionsCompleted: false,
    }));
    // Mantén la misión derrotada seleccionada mientras se muestra el modal.
    // El menú de misiones abrirá el capítulo restaurado cuando el jugador salga.
    setActiveQuestChapter(chapter);
    return true;
  };

  const completeQuestMission = (missionId: string, stars: number) => {
    // Todas las misiones de Midas deben registrarse en el guardado propio de la
    // expedición, no solo en el progreso general de misiones.
    if (missionId.startsWith('midas_')) {
      // clearGoldRunMission actualiza el capítulo de la expedición si esta
      // victoria completa el tramo actual.
      clearGoldRunMission(missionId);
      // Al cerrar la victoria, regresar directamente al tablón de Midas.
      // TrainingBastionHub leerá el capítulo actualizado y abrirá su menú.
      safeStorage.setItem('cdd_midas_open_chapter_menu_on_return', 'true');
      setActiveQuestTome('training_bastion');
    }

    const progressMissionId = selectedCombatDifficulty === 2
      ? `${missionId}__normal`
      : selectedCombatDifficulty === 3
      ? `${missionId}__hard`
      : missionId;
    const isReplay =
      !questProgress.allMissionsCompleted &&
      questProgress.completedMissions.includes(progressMissionId);
    const missionXp = computeMissionXpReward(
      missionId,
      stars,
      selectedCombatDifficulty,
      isReplay
    );
    const assignedPartyIds = team.filter((id): id is string => Boolean(id));
    const missionTargetHeroIds = soloMissionHeroId
      ? [soloMissionHeroId]
      : missionId.startsWith('t2_')
      ? (() => {
          const albaIds = ['arlem_diaz', 'edacorn', 'midas_nina', 'stariax', 'lymeir'];
          const assignedAlba = assignedPartyIds.filter((id) => albaIds.includes(id));
          return assignedAlba.length > 0 ? assignedAlba : albaIds.filter((id) => heroesRef.current.some((h) => h.id === id));
        })()
      : assignedPartyIds.length > 0
      ? assignedPartyIds
      : heroesRef.current.slice(0, 4).map((h) => h.id);

    if (missionTargetHeroIds.length > 0 && missionXp > 0) {
      grantHeroXp(missionTargetHeroIds, missionXp, {
        source: 'mission',
        label: 'Misión completada',
      });
    }

    setQuestProgress((prev) => {
      const completed = prev.completedMissions.includes(progressMissionId)
        ? prev.completedMissions
        : [...prev.completedMissions, progressMissionId];
      const newStars = {
        ...prev.stars,
        [progressMissionId]: Math.max(prev.stars[progressMissionId] || 0, stars),
      };
      let nextChapter = prev.chapter;
      if (missionId === 'm4_puertas_selladas') {
        nextChapter = Math.max(prev.chapter, 2);
      } else if (missionId === 'm7_epilogo_aldea') {
        nextChapter = Math.max(prev.chapter, 3);
      } else if (
        missionId === 'm10e_taberna_duergar' ||
        missionId === 'm10d_mansion_baron' ||
        missionId === 'm10c_callejon_hoggoblins' ||
        missionId === 'm10b_encuentro_chispo' ||
        missionId === 'm10_hobgoblin_boss'
      ) {
        nextChapter = Math.max(prev.chapter, 4);
      } else if (missionId === 'm16_audiencia_baron') {
        nextChapter = Math.max(prev.chapter, 5);
      } else if (missionId === 'm21_coliseo_suenos') {
        nextChapter = Math.max(prev.chapter, 6);
      }
      const updated = createQuestProgressState({
        chapter: prev.allMissionsCompleted ? 99 : nextChapter,
        completedMissions: completed,
        stars: newStars,
        allMissionsCompleted: prev.allMissionsCompleted,
      });
      // Cada avance de capítulo consolida un punto de control: al perder,
      // se conserva lo anterior y se reinicia desde la primera misión nueva.
      if (!prev.allMissionsCompleted && nextChapter > prev.chapter) {
        safeStorage.setItem(`${STORAGE_KEY}_quest_checkpoint`, JSON.stringify({
          chapter: nextChapter,
          completedMissions: completed,
          stars: newStars,
        }));
      }
      safeStorage.setItem(`${STORAGE_KEY}_quest_progress`, JSON.stringify({
        chapter: updated.chapter,
        completedMissions: Array.isArray(updated.completedMissions) ? Array.from(updated.completedMissions) : completed,
        stars: updated.stars,
        allMissionsCompleted: updated.allMissionsCompleted,
      }));
      playGames.unlockAchievement('ach_first_victory');
      return updated;
    });
  };

  const completeAllMissions = () => {
    const allKnownMissionIds = [
      'm1_tirano',
      'm2_robo',
      'm3_bosque',
      'm4_puertas_selladas',
      'm5_minas_historia',
      'm3_cuevas_rojo',
      'm4_cuevas_azul',
      'm5_cuevas_zancudo',
      'm6_cuevas_titan',
      'm6_puerta_laberinto',
      'm7_cuevas_reina',
      'm7_epilogo_aldea',
      'm8_intro_capitulo3',
      'm9_emboscada_ferton',
      'm10_hobgoblin_boss',
      'm10b_encuentro_chispo',
      'm10c_callejon_hoggoblins',
      'm10d_mansion_baron',
      'm10e_taberna_duergar',
      'm11_llegada_mansion_ferton',
      'm12_recibidor_mansion_ferton',
      'm13_escaleras_durnik',
      'm14_planta_intermedia_ferton',
      'm15_despacho_ferton',
      'm16_audiencia_baron',
      'm17_despertar_suenos',
      'm18_primera_camara_gorgon',
      'm19_segunda_camara_aire',
      'm20_tercera_camara_bulezau',
      'm21_coliseo_suenos',
      'm21b_casa_gabriel',
      'm21c_forzar_puerta',
      'm21d_verdad_gabriel',
      'm22_cryovain_final',
      't2_c1_m1_trincheras_nomuertos',
      't2_c1_m2_jauria_salas',
      't2_c1_m3_custodios_anillo',
      't2_c1_m4_arana_acorazada',
      't2_c1_m5_carreta_cid',
      't2_c2_m1_ten_piedad',
      't2_c3_m1_pantano_groffs',
      't2_c3_m2_celdas_quasits',
      't2_c3_m3_jauria_howlers',
      't2_c3_m4_patio_asedio',
      't2_c3_m5_caballero_torre',
      't2_c4_m1_entrada_mehetia',
      't2_c4_m2_sala_crawlers',
      't2_c4_m3_sala_emissary',
      't2_c4_m4_astraea_vinland',
      't2_c5_m1_latria_planta1',
      't2_c5_m2_latria_planta2',
      't2_c5_m3_latria_planta3',
      't2_c5_m4_latria_planta4',
      't2_c5_m5_ostrava_corazon',
      't2_c6_m1_recibidor_boletaria',
      't2_c6_m2_ala_izquierda_berbalangs',
      't2_c6_m3_ala_derecha_demonio_hueso',
      't2_c6_m4_viejo_rey_allant',
      't2_c6_m5_capilla_dorian',
      't2_c6_m6_final_nexo_allant',
    ];
    // Seed placeholder missions m11..m100 for all future missions and chapters
    for (let i = 11; i <= 100; i++) {
      allKnownMissionIds.push(`m${i}`);
    }

    // Bastión de entrenamiento: pruebas de recursos, las diez salas de cada capítulo de la
    // Mazmorra de Midas (más sus jefes) y las antiguas misiones de oleadas.
    const bastionMissionIds = [
      'resource_trial_gold',
      'resource_trial_xp',
      'midas_dungeon_easy',
      'midas_dungeon_easy_epilogo',
      'midas_dungeon_easy_insectos',
      'midas_dungeon_easy_aurumvorax',
      'midas_dungeon_boss_devorador',
      'midas_dungeon_boss_mimico',
      'midas_dungeon_boss_caballero',
      'midas_dungeon_boss_savana',
      'midas_dungeon_boss_jungla',
      'midas_dungeon_boss_feerico',
      'midas_dungeon_rematch_c1',
      'midas_dungeon_rematch_c2',
      'midas_dungeon_rematch_c3',
      'midas_dungeon_rematch_c4',
      'midas_dungeon_rematch_c5',
      'midas_dungeon_boss_midas_poseida',
      'midas_dungeon_boss_ignivrax',
      'midas_dungeon_hard',
      'midas_dungeon_n2_c1_kobolds_alados',
      'midas_dungeon_n2_c2_escudos_dragon',
      'midas_dungeon_n2_c2b_jungla_trueno',
      'midas_dungeon_n2_c2c_bosque_feerico',
      'midas_dungeon_n2_c3_dracos_guardianes',
      'midas_dungeon_n2_c4_semidragones_rojos',
      'midas_dungeon_n2_c5_horda_ignivrax',
    ];
    for (let chapter = 1; chapter <= 5; chapter++) {
      for (let level = 1; level <= GOLD_RUN_LEVELS_PER_CHAPTER; level++) {
        bastionMissionIds.push(goldRunLevelMissionId(chapter, level));
      }
    }
    bastionMissionIds.forEach((id) => {
      allKnownMissionIds.push(id, `${id}__normal`, `${id}__hard`);
    });

    const allStars: Record<string, number> = {};
    allKnownMissionIds.forEach((id) => {
      allStars[id] = 3;
    });

    const updated = createQuestProgressState({
      chapter: 99,
      completedMissions: allKnownMissionIds,
      stars: allStars,
      allMissionsCompleted: true,
    });

    setQuestProgress(updated);
    safeStorage.setItem(`${STORAGE_KEY}_quest_progress`, JSON.stringify({
      chapter: 99,
      completedMissions: allKnownMissionIds,
      stars: allStars,
      allMissionsCompleted: true,
    }));
    // La expedición de la Mazmorra de Midas queda cerrada: todos los capítulos, todas sus
    // salas y los cuatro power-ups de la run.
    const clearedGoldMissions = Object.values(GOLD_RUN_CHAPTER_MISSIONS).flat();
    saveGoldRun({
      ...loadGoldRun(),
      active: true,
      chapter: Object.keys(GOLD_RUN_CHAPTER_MISSIONS).length,
      cleared: clearedGoldMissions,
      boons: GOLD_RUN_BOONS.map((boon) => boon.id),
      lastBoon: null,
      finished: true,
      hpPct: 1,
    });
    playGames.unlockAchievement('ach_first_victory');
    playGames.unlockAchievement('ach_chapter_1');
    sound.playSFX('powerup');
  };

  const claimMailReward = (id: string) => {
    const target = mailItems.find((m) => m.id === id);
    if (!target || target.claimed) return;
    const maxed = getMaxedCurrenciesForReward(
      { gold, summonCrystals, astralShards, tieflingTickets },
      { gold: target.rewardGold, astralShards: target.rewardCrystals }
    );
    if (maxed.length > 0) {
      sound.playSFX('hurt');
      return;
    }
    setMailItems((prev) =>
      prev.map((m) => {
        if (m.id !== id || m.claimed) return m;
        if (m.rewardGold) addGold(m.rewardGold);
        if (m.rewardCrystals) addCrystals(m.rewardCrystals);
        sound.playSFX('coin');
        return { ...m, claimed: true, read: true };
      })
    );
  };

  const addMailItem = (
    mail: Omit<MailItem, 'id' | 'date' | 'read' | 'claimed'> & {
      id?: string;
      date?: string;
      read?: boolean;
      claimed?: boolean;
    }
  ) => {
    const now = new Date();
    const defaultDate = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const item: MailItem = {
      id: mail.id || `mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: mail.sender,
      title: mail.title,
      body: mail.body,
      date: mail.date || defaultDate,
      read: mail.read ?? false,
      claimed: mail.claimed ?? false,
      rewardGold: mail.rewardGold,
      rewardCrystals: mail.rewardCrystals,
      category: mail.category,
    };
    setMailItems((prev) => [item, ...prev].slice(0, 60));
  };

  const deleteMailItem = (id: string) => {
    setMailItems((prev) => prev.filter((m) => m.id !== id));
  };

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_mail`, JSON.stringify(mailItems));
  }, [mailItems]);

  // ====== Recompensas diarias (ciclo de 7 días) ======
  const dailyTodayKey = localDateKey();
  const dailyYesterdayKey = localDateKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  const dailyRewardClaimedToday = dailyRewardSave.lastClaimDate === dailyTodayKey;
  // La racha solo sigue viva si el último reclamo fue hoy o ayer.
  const dailyStreakAlive =
    !!dailyRewardSave.lastClaimDate &&
    (dailyRewardSave.lastClaimDate === dailyTodayKey || dailyRewardSave.lastClaimDate === dailyYesterdayKey);
  const dailyRewardStreak = dailyStreakAlive ? dailyRewardSave.streak : 0;
  const dailyCycleLength = DAILY_REWARDS.length;
  // Día que se muestra: si ya reclamó hoy, el que reclamó; si no, el siguiente de la racha.
  const dailyRewardDay = dailyRewardClaimedToday
    ? ((Math.max(1, dailyRewardStreak) - 1) % dailyCycleLength) + 1
    : (dailyRewardStreak % dailyCycleLength) + 1;
  const dailyRewardAvailable = !dailyRewardClaimedToday;

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_daily_rewards_v1`, JSON.stringify(dailyRewardSave));
  }, [dailyRewardSave]);

  const claimDailyReward = (): boolean => {
    if (dailyRewardClaimedToday) return false;
    const reward = DAILY_REWARDS.find((r) => r.day === dailyRewardDay) ?? DAILY_REWARDS[0];
    if (!reward) return false;
    const maxed = getMaxedCurrenciesForReward(
      { gold, summonCrystals, astralShards, tieflingTickets },
      { gold: reward.gold, astralShards: reward.crystals }
    );
    if (maxed.length > 0) {
      sound.playSFX('hurt');
      return false;
    }
    if (reward.gold) addGold(reward.gold);
    if (reward.crystals) addCrystals(reward.crystals);
    reward.items?.forEach((item) => addShelfItem({ ...item }));
    setDailyRewardSave((prev) => ({
      ...prev,
      lastClaimDate: dailyTodayKey,
      streak: dailyRewardStreak + 1,
      totalClaims: prev.totalClaims + 1,
    }));
    sound.playSFX('victory');
    return true;
  };

  const setDailyRewardPresenter = (presenterId: string) => {
    if (!DAILY_PRESENTERS.some((p) => p.id === presenterId)) return;
    setDailyRewardSave((prev) => ({ ...prev, presenterId }));
  };

  // ====== Evento de Bienvenida para nuevos jugadores (14 días) ======
  const newPlayerEventStart = newPlayerEventSave.startDate;
  const newPlayerEventDaysSinceStart = newPlayerEventStart
    ? Math.max(0, daysBetweenKeys(newPlayerEventStart, dailyTodayKey))
    : 0;
  const newPlayerEventExpired = !!newPlayerEventStart && newPlayerEventDaysSinceStart >= NEW_PLAYER_EVENT_DAYS;
  // Cada día desbloquea un paso; si el evento caduca, se abren todos los pendientes.
  const newPlayerEventUnlockedSteps = newPlayerEventExpired
    ? NEW_PLAYER_EVENT_DAYS
    : Math.min(NEW_PLAYER_EVENT_DAYS, newPlayerEventDaysSinceStart + 1);
  const newPlayerEventClaimedCount = Math.min(newPlayerEventSave.claimedCount, NEW_PLAYER_EVENT_DAYS);
  const newPlayerEventClaimable = Math.max(0, newPlayerEventUnlockedSteps - newPlayerEventClaimedCount);
  const newPlayerEventFinished = newPlayerEventClaimedCount >= NEW_PLAYER_EVENT_DAYS;
  const newPlayerEventDaysLeft = newPlayerEventStart
    ? Math.max(0, NEW_PLAYER_EVENT_DAYS - newPlayerEventDaysSinceStart)
    : NEW_PLAYER_EVENT_DAYS;

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_new_player_event_v1`, JSON.stringify(newPlayerEventSave));
  }, [newPlayerEventSave]);

  const getEquippedSkinId = (heroId: string): string => {
    const canonicalId = normalizeSkinHeroId(heroId);
    return equippedSkins[canonicalId] ?? 'clasico';
  };

  const isSkinUnlocked = (heroId: string, skinId: string): boolean => {
    const canonicalId = normalizeSkinHeroId(heroId);
    if (!heroHasSkins(canonicalId)) return skinId === 'clasico';
    const skinDef = getHeroSkinDefinition(canonicalId, skinId);
    if (skinDef?.ownedByDefault) return true;
    return (unlockedSkins[canonicalId] ?? []).includes(skinId);
  };

  const unlockHeroSkin = (heroId: string, skinId: string): void => {
    const canonicalId = normalizeSkinHeroId(heroId);
    if (!heroHasSkins(canonicalId)) return;
    setUnlockedSkins((prev) => {
      const current = prev[canonicalId] ?? ['clasico'];
      if (current.includes(skinId)) return prev;
      return { ...prev, [canonicalId]: [...current, skinId] };
    });
  };

  const equipHeroSkin = (heroId: string, skinId: string): boolean => {
    const canonicalId = normalizeSkinHeroId(heroId);
    if (!heroHasSkins(canonicalId)) return false;
    if (!isSkinUnlocked(canonicalId, skinId)) {
      sound.playSFX('hurt');
      return false;
    }
    const nextMap = { ...equippedSkins, [canonicalId]: skinId };
    setEquippedSkins(nextMap);
    const canonicalBase = getHeroById(canonicalId);
    const effectivePortrait = getHeroEffectivePortrait(
      canonicalId,
      canonicalBase?.portrait ?? '/assets/portraits/arlem_diaz_icono.webp',
      nextMap
    );
    setHeroes((prev) =>
      prev.map((h) =>
        normalizeSkinHeroId(h.id) === canonicalId ? { ...h, portrait: effectivePortrait } : h
      )
    );
    sound.playSFX('upgrade');
    return true;
  };

  const unlockHero = (heroId: string): boolean => {
    const base = getHeroById(heroId);
    if (!base) return false;
    setHeroes((prev) =>
      prev.some((h) => h.id === heroId)
        ? prev.map((h) => (h.id === heroId ? { ...h, dupes: (h.dupes ?? 0) + 1 } : h))
        : [
            ...prev,
            {
              ...base,
              portrait: getHeroEffectivePortrait(base.id, base.portrait, equippedSkins),
              level: 1,
              currentXp: 0,
              xpToNextLevel: 100,
              ultimateLevel: 1,
              dupes: 0,
              equipped: {},
            },
          ]
    );
    return true;
  };

  const openNewPlayerEvent = () => {
    sound.playSFX('click');
    setNewPlayerEventSave((prev) => ({
      ...prev,
      startDate: prev.startDate ?? dailyTodayKey,
      lastShownDate: dailyTodayKey,
    }));
    setIsNewPlayerEventOpen(true);
  };

  const closeNewPlayerEvent = () => {
    sound.playSFX('click');
    setIsNewPlayerEventOpen(false);
  };

  /** Al cerrar las Recompensas Diarias se ofrece el evento si queda algo por reclamar. */
  const maybeOpenNewPlayerEventAfterDaily = () => {
    if (newPlayerEventFinished) return;
    if (newPlayerEventClaimable <= 0) return;
    if (newPlayerEventSave.lastShownDate === dailyTodayKey) return;
    setNewPlayerEventSave((prev) => ({
      ...prev,
      startDate: prev.startDate ?? dailyTodayKey,
      lastShownDate: dailyTodayKey,
    }));
    setIsNewPlayerEventOpen(true);
  };

  const claimNewPlayerEventStep = (): boolean => {
    const index = newPlayerEventSave.claimedCount;
    if (index >= NEW_PLAYER_EVENT_DAYS) return false;
    if (newPlayerEventUnlockedSteps <= index) return false;
    const step = NEW_PLAYER_EVENT_STEPS[index];
    if (!step || step.heroChoice) return false;
    const maxed = getMaxedCurrenciesForReward(
      { gold, summonCrystals, astralShards, tieflingTickets },
      { gold: step.gold, astralShards: step.crystals }
    );
    if (maxed.length > 0) {
      sound.playSFX('hurt');
      return false;
    }
    if (step.gold) addGold(step.gold);
    if (step.crystals) addCrystals(step.crystals);
    step.items?.forEach((item) => addShelfItem({ ...item }));
    setNewPlayerEventSave((prev) => ({
      ...prev,
      startDate: prev.startDate ?? dailyTodayKey,
      claimedCount: prev.claimedCount + 1,
    }));
    sound.playSFX('coin');
    return true;
  };

  const chooseNewPlayerEventHero = (heroId: string): boolean => {
    if (newPlayerEventSave.claimedCount !== NEW_PLAYER_EVENT_DAYS - 1) return false;
    if (newPlayerEventUnlockedSteps < NEW_PLAYER_EVENT_DAYS) return false;
    if (!NEW_PLAYER_HERO_CHOICES.some((choice) => choice.id === heroId)) return false;
    if (!unlockHero(heroId)) return false;
    setNewPlayerEventSave((prev) => ({
      ...prev,
      startDate: prev.startDate ?? dailyTodayKey,
      claimedCount: NEW_PLAYER_EVENT_DAYS,
      chosenHeroId: heroId,
    }));
    sound.playSFX('victory');
    return true;
  };

  useEffect(() => {
    safeStorage.setItem(`${STORAGE_KEY}_player_name`, JSON.stringify(playerName));
  }, [playerName]);

  return (
    <GameContext.Provider
      value={{
        gold,
        summonCrystals,
        astralShards,
        tieflingTickets,
        playerName,
        setPlayerName,
        heroes,
        team,
        teamSupports,
        inventory,
        shelfInventory,
        addShelfItem,
        consumeShelfItem,
        sellShelfItem,
        removeShelfItem,
        upgradeShelfItem,
        resetInventory,
        equipment,
        activePatrols,
        currentTab,
        setCurrentTab,
        navigateTo,
        goBack,
        activeSanctuary,
        setActiveSanctuary,
        activeWorldPlane,
        setActiveWorldPlane,
        isDreamPlaneUnlocked,
        isColiseoEventUnlocked,
        selectedBanner,
        setSelectedBanner,
        questProgress,
        isMissionCompleted,
        activeQuestTome,
        setActiveQuestTome,
        activeQuestChapter,
        setActiveQuestChapter,
        completeQuestMission,
        restoreQuestChapterCheckpoint,
        completeAllMissions,
        selectedCombatMissionId,
        setSelectedCombatMissionId,
        selectedCombatDifficulty,
        setSelectedCombatDifficulty,
        pendingMissionLaunch,
        setPendingMissionLaunch,
        soloMissionHeroId,
        setSoloMissionHeroId,
        isMailboxOpen,
        setIsMailboxOpen,
        isOptionsOpen,
        setIsOptionsOpen,
        previewSummonRarity,
        setPreviewSummonRarity,
        isPlayGamesOpen,
        setIsPlayGamesOpen,
        openPlayGames,
        mailItems,
        claimMailReward,
        addMailItem,
        deleteMailItem,
        isDailyRewardsOpen,
        setIsDailyRewardsOpen,
        dailyRewardAvailable,
        dailyRewardDay,
        dailyRewardStreak,
        dailyRewardClaimedToday,
        dailyRewardTotalClaims: dailyRewardSave.totalClaims,
        dailyRewardPresenterId: dailyRewardSave.presenterId,
        setDailyRewardPresenter,
        claimDailyReward,
        isNewPlayerEventOpen,
        openNewPlayerEvent,
        closeNewPlayerEvent,
        maybeOpenNewPlayerEventAfterDaily,
        newPlayerEventClaimedCount,
        newPlayerEventUnlockedSteps,
        newPlayerEventClaimable,
        newPlayerEventDaysLeft,
        newPlayerEventChosenHeroId: newPlayerEventSave.chosenHeroId,
        newPlayerEventFinished,
        claimNewPlayerEventStep,
        chooseNewPlayerEventHero,
        unlockHero,
        forgeCategory,
        setForgeCategory,
        forgeSubcategory,
        setForgeSubcategory,
        itemSourceQuery,
        openItemSource,
        closeItemSource,
        pendingShopCategory,
        setPendingShopCategory,
        pendingEquipmentUpgrade,
        openEquipmentUpgradeFromInventory,
        openForgeEquipmentUpgrade,
        clearPendingEquipmentUpgrade,
        isForgeUpgradeOpen,
        setIsForgeUpgradeOpen,
        addGold,
        addCrystals,
        addSummonCrystals,
        addAstralShards,
        addTieflingTickets,
        setTeamSlot,
        setEntireTeam,
        setSupportSlot,
        setEntireTeamSupports,
        summon,
        levelUpHero,
        grantHeroXp,
        drainHeroXp,
        recentXpNotice,
        clearRecentXpNotice,
        startPatrol,
        claimPatrol,
        equipHeroItem,
        getOwnedEquipment,
        unequipHeroItem,
        upgradeEquipmentItem,
        forgeNewEquipment,
        addForgedEquipment,
        buyShopItem,
        addInventoryItem,
        useInventoryItem,
        awakenHero,
        upgradeHeroUltimate,
        evolveHeroRarity,
        equippedSkins,
        unlockedSkins,
        getEquippedSkinId,
        isSkinUnlocked,
        unlockHeroSkin,
        equipHeroSkin,
        unlockedPassives,
        isHeroPassiveUnlocked,
        unlockHeroPassive,
        setHeroes,
        banners,
        setBanners,
        isGitHubManagerOpen,
        setIsGitHubManagerOpen,
        claimIdleEarnings,
        idleEarningsAvailable,
        getMaterialCount,
        deductMaterials,
        resetAllData,
        restoreGameState,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
};
