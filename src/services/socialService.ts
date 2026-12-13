import { clanService } from './clanService';
import { playGames } from './playGamesService';
import { safeStorage } from '../utils/storage';
import { apiUrl } from '../utils/api';
import {
  directLoadSocial,
  directSyncSocialRelation,
  directUpsertSocialProfile,
  shouldUseDirectGitHub,
} from './directGitHubClient';
import type { Hero } from '../types/game';

const SOCIAL_STORAGE_KEY = 'cdd_social_hall_v1';

export interface SocialPlayer {
  id: string;
  uid: string;
  name: string;
  title: string;
  motto: string;
  avatarUrl: string;
  level: number;
  squadPower: number;
  trophies: number;
  midasBestFloor: number;
  orderName?: string;
  orderTag?: string;
  online: boolean;
  lastActive: string;
  favoriteHeroName: string;
  isCurrentPlayer?: boolean;
  source: 'cloud' | 'order' | 'realm';
}

export interface SocialState {
  friendIds: string[];
  incomingRequestIds: string[];
  outgoingRequestIds: string[];
  sentGiftDates: Record<string, string>;
  claimedGiftDates: Record<string, string>;
  friendshipPoints: number;
  playerMotto: string;
}

const getTodayKey = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const SEEDED_REALM_PLAYERS: SocialPlayer[] = [
  {
    id: 'realm_valeria_sol',
    uid: 'ICE-8412',
    name: 'ValeriaSol',
    title: 'Guardiana del Alba',
    motto: 'Ninguna cámara resiste al fuego del alba.',
    avatarUrl: '/assets/portraits/midas_nina_icono.webp',
    level: 68,
    squadPower: 48250,
    trophies: 3140,
    midasBestFloor: 50,
    orderName: 'Alba Dorada',
    orderTag: 'ALBA',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Midas Niña',
    source: 'realm',
  },
  {
    id: 'realm_kael_escarcha',
    uid: 'ICE-2094',
    name: 'KaelEscarcha',
    title: 'Cazador de la Tundra',
    motto: 'El hielo corta más rápido que el acero.',
    avatarUrl: '/assets/portraits/perseo_icono.webp',
    level: 62,
    squadPower: 41920,
    trophies: 2890,
    midasBestFloor: 46,
    orderName: 'Filo Glacial',
    orderTag: 'FRIO',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Perseo',
    source: 'realm',
  },
  {
    id: 'realm_draco_nox',
    uid: 'ICE-5531',
    name: 'DracoNox',
    title: 'Señor de las Cenizas',
    motto: 'Todo arde cuando Prometeo entra en sala.',
    avatarUrl: '/assets/portraits/prometeo.webp',
    level: 59,
    squadPower: 38640,
    trophies: 2675,
    midasBestFloor: 42,
    orderName: 'Caldo de Dragón',
    orderTag: 'CDD',
    online: false,
    lastActive: 'Hace 14 min',
    favoriteHeroName: 'Prometeo',
    source: 'realm',
  },
  {
    id: 'realm_sira_loux',
    uid: 'ICE-7719',
    name: 'SiraLoux',
    title: 'Heredera de Moonhaven',
    motto: 'Honor, oro y un buen hachazo.',
    avatarUrl: '/assets/portraits/pepe_loux.webp',
    level: 54,
    squadPower: 33410,
    trophies: 2410,
    midasBestFloor: 38,
    orderName: 'Casa Loux',
    orderTag: 'LOUX',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Pepe Loux',
    source: 'realm',
  },
  {
    id: 'realm_lyra_farol',
    uid: 'ICE-3308',
    name: 'LyraFarol',
    title: 'Erudita del Grimorio',
    motto: 'Tres gemas, un solo destello arcano.',
    avatarUrl: '/assets/portraits/lymeir_icono.webp',
    level: 51,
    squadPower: 29850,
    trophies: 2240,
    midasBestFloor: 35,
    orderName: 'Vigías del Farol',
    orderTag: 'LUZ',
    online: false,
    lastActive: 'Hace 42 min',
    favoriteHeroName: 'Lymeir',
    source: 'realm',
  },
  {
    id: 'realm_torin_acero',
    uid: 'ICE-6190',
    name: 'TorinAcero',
    title: 'Pistolero Errante',
    motto: 'Primero disparo, luego pregunto.',
    avatarUrl: '/assets/portraits/kairon.webp',
    level: 47,
    squadPower: 25400,
    trophies: 1980,
    midasBestFloor: 31,
    orderName: 'Kaliria Libre',
    orderTag: 'KLR',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Kairon',
    source: 'realm',
  },
  {
    id: 'realm_nerea_verso',
    uid: 'ICE-4427',
    name: 'NereaVerso',
    title: 'Trovadora de Icespear',
    motto: 'Cada estocada marca el compás.',
    avatarUrl: '/assets/portraits/arlem_diaz_icono.webp',
    level: 43,
    squadPower: 21780,
    trophies: 1760,
    midasBestFloor: 28,
    orderName: 'Bardo & Espada',
    orderTag: 'BARD',
    online: false,
    lastActive: 'Hace 2 h',
    favoriteHeroName: 'Arlem Díaz',
    source: 'realm',
  },
  {
    id: 'realm_vorn_coliseo',
    uid: 'ICE-9045',
    name: 'VornColiseo',
    title: 'Campeón de los Pozos',
    motto: 'El que aguanta el último golpe gana.',
    avatarUrl: '/assets/portraits/raxxar.webp',
    level: 39,
    squadPower: 18940,
    trophies: 1590,
    midasBestFloor: 24,
    orderName: 'Leones Carmesí',
    orderTag: 'LEON',
    online: false,
    lastActive: 'Hace 5 h',
    favoriteHeroName: 'Raxxar',
    source: 'realm',
  },
  {
    id: 'realm_mira_veneno',
    uid: 'ICE-1286',
    name: 'MiraSombra',
    title: 'Daga Esmeralda',
    motto: 'Si me ves, ya es demasiado tarde.',
    avatarUrl: '/assets/portraits/edacorn_icono.webp',
    level: 34,
    squadPower: 14620,
    trophies: 1320,
    midasBestFloor: 20,
    orderName: 'Sombra Verde',
    orderTag: 'SVRD',
    online: true,
    lastActive: 'En línea',
    favoriteHeroName: 'Edacorn',
    source: 'realm',
  },
  {
    id: 'realm_bardo_chispo',
    uid: 'ICE-6673',
    name: 'ChispoFan',
    title: 'Martillo Radiante',
    motto: '¡Luz divina para toda la taberna!',
    avatarUrl: '/assets/portraits/chispo_deez_icono.webp',
    level: 29,
    squadPower: 11250,
    trophies: 1080,
    midasBestFloor: 15,
    orderName: 'Alba Dorada',
    orderTag: 'ALBA',
    online: false,
    lastActive: 'Ayer',
    favoriteHeroName: 'Chispo Deez',
    source: 'realm',
  },
];

const DEFAULT_SOCIAL_STATE: SocialState = {
  friendIds: ['realm_draco_nox', 'realm_sira_loux'],
  incomingRequestIds: ['realm_kael_escarcha', 'realm_lyra_farol'],
  outgoingRequestIds: [],
  sentGiftDates: {},
  claimedGiftDates: {},
  friendshipPoints: 120,
  playerMotto: '¡Nos vemos en la Plaza de Icespear!',
};

function makeUidFromId(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const num = (Math.abs(h) % 9000) + 1000;
  return `ICE-${num}`;
}

class SocialService {
  private state: SocialState = { ...DEFAULT_SOCIAL_STATE };
  private githubPlayers: SocialPlayer[] = [];
  private cloudSupportPlayers: SocialPlayer[] = [];
  private currentPlayerId: string = 'local_player';
  private lastSyncSource: 'github' | 'local' = 'local';

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const raw = safeStorage.getItem(SOCIAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state = {
          ...DEFAULT_SOCIAL_STATE,
          ...parsed,
          friendIds: Array.isArray(parsed.friendIds) ? parsed.friendIds : DEFAULT_SOCIAL_STATE.friendIds,
          incomingRequestIds: Array.isArray(parsed.incomingRequestIds)
            ? parsed.incomingRequestIds
            : DEFAULT_SOCIAL_STATE.incomingRequestIds,
          outgoingRequestIds: Array.isArray(parsed.outgoingRequestIds)
            ? parsed.outgoingRequestIds
            : [],
          sentGiftDates: parsed.sentGiftDates && typeof parsed.sentGiftDates === 'object' ? parsed.sentGiftDates : {},
          claimedGiftDates:
            parsed.claimedGiftDates && typeof parsed.claimedGiftDates === 'object' ? parsed.claimedGiftDates : {},
          friendshipPoints: typeof parsed.friendshipPoints === 'number' ? parsed.friendshipPoints : 120,
          playerMotto:
            typeof parsed.playerMotto === 'string' && parsed.playerMotto.trim()
              ? parsed.playerMotto
              : DEFAULT_SOCIAL_STATE.playerMotto,
        };
      }
    } catch {
      this.state = { ...DEFAULT_SOCIAL_STATE };
    }
  }

  private saveState() {
    try {
      safeStorage.setItem(SOCIAL_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage errors
    }
  }

  getState(): SocialState {
    return { ...this.state };
  }

  setPlayerMotto(motto: string) {
    this.state.playerMotto = motto.trim().slice(0, 64) || DEFAULT_SOCIAL_STATE.playerMotto;
    this.saveState();
  }

  getCurrentPlayerUid(): string {
    const profile = playGames.getProfile();
    const base = profile.playerId || profile.gamerTag || 'local_adventurer';
    return makeUidFromId(base);
  }

  buildCurrentPlayer(playerName: string, heroes: Hero[], team: (string | null)[]): SocialPlayer {
    const profile = playGames.getProfile();
    const currentClan = clanService.getCurrentClan();
    const teamHeroes = team
      .map((id) => (id ? heroes.find((h) => h.id === id) : undefined))
      .filter((h): h is Hero => Boolean(h));
    const activeSet = teamHeroes.length > 0 ? teamHeroes : heroes.slice(0, 4);

    const squadPower = activeSet.reduce((sum, h) => {
      const atk = h.stats?.attack ?? 250;
      const def = h.stats?.defense ?? 150;
      const hp = h.stats?.maxHp ?? 1000;
      return sum + Math.round(atk * 1.45 + def * 1.1 + hp * 0.22);
    }, 0);

    const maxHeroLevel = heroes.reduce((max, h) => Math.max(max, h.level ?? 1), 1);
    const leadHero = activeSet[0] ?? heroes[0];
    const trophies = Math.max(800, Math.round(squadPower * 0.065) + (currentClan?.trophies ?? 0) * 0);

    return {
      id: profile.playerId || 'local_player',
      uid: this.getCurrentPlayerUid(),
      name: playerName || profile.gamerTag || 'Aventurero',
      title: profile.title || `Héroe de Icespear`,
      motto: this.state.playerMotto,
      avatarUrl: leadHero?.portrait || profile.avatarUrl || '/assets/portraits/magordito.webp',
      level: Math.max(1, maxHeroLevel),
      squadPower: Math.max(1200, squadPower),
      trophies,
      midasBestFloor: Math.max(1, Math.min(50, Math.floor(maxHeroLevel * 0.8))),
      orderName: currentClan?.name,
      orderTag: currentClan?.tag,
      online: true,
      lastActive: 'En línea',
      favoriteHeroName: leadHero?.name || 'Magordito',
      isCurrentPlayer: true,
      source: 'cloud',
    };
  }

  getSyncSource(): 'github' | 'local' {
    return this.lastSyncSource;
  }

  private pushRelationToGitHub(action: string, targetPlayerId?: string) {
    const pid = this.currentPlayerId;
    if (!pid) return;
    const relation = {
      friendIds: this.state.friendIds,
      incomingRequestIds: this.state.incomingRequestIds,
      outgoingRequestIds: this.state.outgoingRequestIds,
      sentGiftDates: this.state.sentGiftDates,
      claimedGiftDates: this.state.claimedGiftDates,
      friendshipPoints: this.state.friendshipPoints,
    };
    if (shouldUseDirectGitHub()) {
      void directSyncSocialRelation(pid, relation, action, targetPlayerId).catch(() => {});
      return;
    }
    void fetch(apiUrl('/api/social/relation'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: pid, relation, action, targetPlayerId }),
    }).catch(() => {});
  }

  async publishPlayerProfile(currentPlayer: SocialPlayer): Promise<void> {
    this.currentPlayerId = currentPlayer.id;
    const payload = {
      id: currentPlayer.id,
      uid: currentPlayer.uid,
      name: currentPlayer.name,
      title: currentPlayer.title,
      motto: this.state.playerMotto,
      avatarUrl: currentPlayer.avatarUrl,
      level: currentPlayer.level,
      squadPower: currentPlayer.squadPower,
      trophies: currentPlayer.trophies,
      midasBestFloor: currentPlayer.midasBestFloor,
      orderName: currentPlayer.orderName,
      orderTag: currentPlayer.orderTag,
      online: true,
      lastActive: 'En línea',
      favoriteHeroName: currentPlayer.favoriteHeroName,
    };
    try {
      if (shouldUseDirectGitHub()) {
        const res = await directUpsertSocialProfile(payload);
        if (res.players.length > 0) {
          this.githubPlayers = res.players.map((p) => ({ ...p, source: 'cloud' as const }));
        }
        return;
      }
      const res = await fetch(apiUrl('/api/social/profile'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player: payload }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.players)) {
          this.githubPlayers = data.players.map((p: any) => ({ ...p, source: 'cloud' as const }));
        }
        if (data?.source === 'github') this.lastSyncSource = 'github';
      }
    } catch {
      // keep local cache
    }
  }

  async refreshCloudPlayers(currentPlayer?: SocialPlayer): Promise<void> {
    if (currentPlayer?.id) {
      this.currentPlayerId = currentPlayer.id;
    }
    try {
      await clanService.refreshFromCloud();
    } catch {
      // keep cached clans
    }

    // 1. Leer jugadores y relaciones desde GitHub (tirianworld/CddGachaDatos -> data/social.json)
    try {
      if (shouldUseDirectGitHub()) {
        const gh = await directLoadSocial();
        if (gh.players.length > 0) {
          this.githubPlayers = gh.players.map((p) => ({ ...p, source: 'cloud' as const }));
          this.lastSyncSource = 'github';
        }
        const remoteRel = gh.relationsByPlayerId[this.currentPlayerId];
        if (remoteRel) {
          this.state = {
            ...this.state,
            friendIds: remoteRel.friendIds,
            incomingRequestIds: remoteRel.incomingRequestIds,
            outgoingRequestIds: remoteRel.outgoingRequestIds,
            sentGiftDates: { ...this.state.sentGiftDates, ...remoteRel.sentGiftDates },
            claimedGiftDates: { ...this.state.claimedGiftDates, ...remoteRel.claimedGiftDates },
            friendshipPoints: Math.max(this.state.friendshipPoints, remoteRel.friendshipPoints || 0),
          };
          this.saveState();
        }
      } else {
        const res = await fetch(apiUrl('/api/social'), { method: 'GET', cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.players) && data.players.length > 0) {
            this.githubPlayers = data.players.map((p: any) => ({ ...p, source: 'cloud' as const }));
          }
          if (data?.source === 'github') this.lastSyncSource = 'github';
          const remoteRel = data?.relationsByPlayerId?.[this.currentPlayerId];
          if (remoteRel) {
            this.state = {
              ...this.state,
              friendIds: Array.isArray(remoteRel.friendIds) ? remoteRel.friendIds : this.state.friendIds,
              incomingRequestIds: Array.isArray(remoteRel.incomingRequestIds)
                ? remoteRel.incomingRequestIds
                : this.state.incomingRequestIds,
              outgoingRequestIds: Array.isArray(remoteRel.outgoingRequestIds)
                ? remoteRel.outgoingRequestIds
                : this.state.outgoingRequestIds,
              sentGiftDates: { ...this.state.sentGiftDates, ...(remoteRel.sentGiftDates || {}) },
              claimedGiftDates: { ...this.state.claimedGiftDates, ...(remoteRel.claimedGiftDates || {}) },
              friendshipPoints: Math.max(this.state.friendshipPoints, remoteRel.friendshipPoints || 0),
            };
            this.saveState();
          }
        }
      }
    } catch {
      // fallback to local cache
    }

    // 2. Publicar/actualizar el perfil real del jugador en GitHub
    if (currentPlayer) {
      await this.publishPlayerProfile(currentPlayer);
    }

    // 3. También fusionar jugadores de /api/supports
    try {
      const res = await fetch(apiUrl('/api/supports'), { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        const entries = Array.isArray(data?.supports) ? data.supports : Array.isArray(data) ? data : [];
        const parsed: SocialPlayer[] = [];
        for (const item of entries) {
          if (!item || typeof item !== 'object') continue;
          const id = String(item.playerId || item.id || '');
          const name = String(item.playerName || item.gamerTag || '').trim();
          if (!id || !name) continue;
          parsed.push({
            id: `cloud_${id}`,
            uid: makeUidFromId(id),
            name,
            title: 'Aventurero de la Red',
            motto: item.heroName ? `Apoyo activo: ${item.heroName}` : 'Listo para el combate.',
            avatarUrl: item.heroPortrait || '/assets/portraits/magordito.webp',
            level: Math.max(1, Number(item.heroLevel || item.level || 15)),
            squadPower: Math.max(3500, Number(item.power || item.squadPower || 12000)),
            trophies: Math.max(900, Math.round(Number(item.power || 12000) * 0.06)),
            midasBestFloor: Math.max(5, Math.min(50, Math.floor(Number(item.heroLevel || 15) * 0.7))),
            online: true,
            lastActive: 'Activo hoy',
            favoriteHeroName: String(item.heroName || 'Magordito'),
            source: 'cloud',
          });
        }
        this.cloudSupportPlayers = parsed;
      }
    } catch {
      // offline fallback works seamlessly
    }
  }

  getAllDirectoryPlayers(currentPlayer: SocialPlayer): SocialPlayer[] {
    this.currentPlayerId = currentPlayer.id;
    const byId = new Map<string, SocialPlayer>();
    const currentNormName = currentPlayer.name.trim().toLowerCase();

    // 1. Jugadores leídos directamente desde GitHub (data/social.json)
    for (const gp of this.githubPlayers) {
      if (gp.id === currentPlayer.id) continue;
      if (gp.name.trim().toLowerCase() === currentNormName) continue;
      byId.set(gp.id, gp);
    }

    // 2. Miembros reales de todas las Órdenes en clanService (data/orders.json)
    for (const order of clanService.getAllClans()) {
      for (const m of order.members || []) {
        if (m.isPlayer || m.playerId === currentPlayer.id) continue;
        if (m.gamerTag.trim().toLowerCase() === currentNormName) continue;
        if (!byId.has(m.playerId)) {
          byId.set(m.playerId, {
            id: m.playerId,
            uid: makeUidFromId(m.playerId),
            name: m.gamerTag,
            title: m.role || 'Miembro de Orden',
            motto: order.motto || `Miembro de ${order.name}`,
            avatarUrl: m.avatarUrl || '/assets/portraits/edacorn_icono.webp',
            level: Math.max(1, m.playGamesLevel || 1),
            squadPower: Math.max(1500, m.squadPower || 5000),
            trophies: Math.max(600, Math.round((m.squadPower || 5000) * 0.06 + (order.trophies || 0) * 0.12)),
            midasBestFloor: Math.max(4, Math.min(50, Math.floor((m.playGamesLevel || 10) * 0.75))),
            orderName: order.name,
            orderTag: order.tag,
            online: m.lastActive?.toLowerCase().includes('línea') || m.lastActive?.toLowerCase().includes('ahora'),
            lastActive: m.lastActive || 'Reciente',
            favoriteHeroName: 'Escuadra de Orden',
            source: 'order',
          });
        }
      }
    }

    // 3. Jugadores de apoyos (/api/supports)
    for (const cp of this.cloudSupportPlayers) {
      if (cp.name.trim().toLowerCase() === currentNormName) continue;
      if (!byId.has(cp.id)) byId.set(cp.id, cp);
    }

    // 4. Fallback local solo si aún no llegó la lista de GitHub
    if (byId.size === 0) {
      for (const sp of SEEDED_REALM_PLAYERS) {
        if (!byId.has(sp.id)) byId.set(sp.id, sp);
      }
    }

    return Array.from(byId.values());
  }

  sendFriendRequest(playerId: string): boolean {
    if (this.state.friendIds.includes(playerId)) return false;
    if (this.state.incomingRequestIds.includes(playerId)) {
      return this.acceptFriendRequest(playerId);
    }
    if (!this.state.outgoingRequestIds.includes(playerId)) {
      this.state.outgoingRequestIds = [...this.state.outgoingRequestIds, playerId];
      this.saveState();
      this.pushRelationToGitHub('send_request', playerId);
      return true;
    }
    return false;
  }

  acceptFriendRequest(playerId: string): boolean {
    this.state.incomingRequestIds = this.state.incomingRequestIds.filter((id) => id !== playerId);
    this.state.outgoingRequestIds = this.state.outgoingRequestIds.filter((id) => id !== playerId);
    if (!this.state.friendIds.includes(playerId)) {
      this.state.friendIds = [playerId, ...this.state.friendIds];
    }
    this.saveState();
    this.pushRelationToGitHub('accept_request', playerId);
    return true;
  }

  rejectFriendRequest(playerId: string) {
    this.state.incomingRequestIds = this.state.incomingRequestIds.filter((id) => id !== playerId);
    this.saveState();
    this.pushRelationToGitHub('reject_request', playerId);
  }

  cancelOutgoingRequest(playerId: string) {
    this.state.outgoingRequestIds = this.state.outgoingRequestIds.filter((id) => id !== playerId);
    this.saveState();
    this.pushRelationToGitHub('cancel_request', playerId);
  }

  removeFriend(playerId: string) {
    this.state.friendIds = this.state.friendIds.filter((id) => id !== playerId);
    this.saveState();
    this.pushRelationToGitHub('remove_friend', playerId);
  }

  canSendGiftToday(playerId: string): boolean {
    return this.state.sentGiftDates[playerId] !== getTodayKey();
  }

  canClaimGiftToday(playerId: string): boolean {
    return this.state.claimedGiftDates[playerId] !== getTodayKey();
  }

  sendGift(playerId: string): { ok: boolean; pointsEarned: number; goldEarned: number } {
    const today = getTodayKey();
    if (this.state.sentGiftDates[playerId] === today) {
      return { ok: false, pointsEarned: 0, goldEarned: 0 };
    }
    this.state.sentGiftDates = { ...this.state.sentGiftDates, [playerId]: today };
    this.state.friendshipPoints += 15;
    this.saveState();
    this.pushRelationToGitHub('send_gift', playerId);
    return { ok: true, pointsEarned: 15, goldEarned: 150 };
  }

  claimGift(playerId: string): { ok: boolean; pointsEarned: number; goldEarned: number } {
    const today = getTodayKey();
    if (this.state.claimedGiftDates[playerId] === today) {
      return { ok: false, pointsEarned: 0, goldEarned: 0 };
    }
    this.state.claimedGiftDates = { ...this.state.claimedGiftDates, [playerId]: today };
    this.state.friendshipPoints += 20;
    this.saveState();
    this.pushRelationToGitHub('claim_gift', playerId);
    return { ok: true, pointsEarned: 20, goldEarned: 250 };
  }

  exchangeAllGifts(friendIds: string[]): { count: number; totalGold: number; totalPoints: number } {
    let count = 0;
    let totalGold = 0;
    let totalPoints = 0;
    for (const id of friendIds) {
      const s = this.sendGift(id);
      if (s.ok) {
        count += 1;
        totalGold += s.goldEarned;
        totalPoints += s.pointsEarned;
      }
      const c = this.claimGift(id);
      if (c.ok) {
        count += 1;
        totalGold += c.goldEarned;
        totalPoints += c.pointsEarned;
      }
    }
    return { count, totalGold, totalPoints };
  }
}

export const socialService = new SocialService();
