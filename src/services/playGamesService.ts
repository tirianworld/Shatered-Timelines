import {
  PlayGamesProfile,
  PlayGamesAchievement,
  PlayGamesLeaderboard,
  PlayGamesCloudSave,
} from '../types/playGames';
import {
  safeStorage,
  subscribeStorageChanges,
  exportAllPlayerStorage,
  importAllPlayerStorage,
} from '../utils/storage';
import { sound } from './soundService';
import { apiUrl } from '../utils/api';
import { isNativeAndroidPlayGames, NativePlayGames, NativePlayGamesPlayer } from './nativePlayGames';
import {
  directLoadPlayerAccount,
  directSavePlayerAccount,
  shouldUseDirectGitHub,
  type DirectPlayerAccountPayload,
} from './directGitHubClient';

/**
 * Google Play Games Services real:
 * - En Android (APK Capacitor): usa el SDK nativo oficial `com.google.android.gms:play-services-games-v2`
 *   a través del plugin Capacitor `PlayGames` (GamesSignInClient, AchievementsClient,
 *   LeaderboardsClient y SnapshotsClient).
 * - En Web: habla con los endpoints del servidor (`/api/play-games/*`) usando un server auth code.
 */

const ACHIEVEMENTS_KEY = 'cdd_play_games_achievements_v2';
const PROFILE_KEY = 'cdd_play_games_profile_v2';
const LOCAL_BACKUP_KEY = 'cdd_local_backup_v1';
const FULL_ACCOUNT_SLOT_ID = 'slot_full_account_cdd';
const CLOUD_META_KEY = 'cdd_play_games_cloud_meta_v1';

interface FullAccountCloudPayload {
  schemaVersion: 2;
  savedAt: number;
  playerId: string;
  gamerTag: string;
  keyCount: number;
  entries: Record<string, string>;
}

interface CloudSyncMeta {
  playerId?: string;
  lastLocalChangeAt: number;
  lastCloudSyncAt: number;
}

/** Identidad local histórica del jugador en la sede (no es una cuenta de Play Games). */
const GUEST_PLAYER_ID = 'G:0000000000';

const LEADERBOARD_META: Record<string, { name: string; description: string; unit: string; icon: string }> = {
  lb_power: {
    name: 'Poder de Escuadrón',
    description: 'Clasificación de poder total del equipo principal.',
    unit: 'pts',
    icon: 'swords',
  },
  lb_wealth: {
    name: 'Fortuna del Bastión',
    description: 'Mayores tesoros acumulados en monedas de oro.',
    unit: 'oro',
    icon: 'coins',
  },
  lb_play_xp: {
    name: 'Maestro de Logros',
    description: 'Cantidad de logros desbloqueados en Icespear.',
    unit: 'logros',
    icon: 'trophy',
  },
};

interface CatalogEntry {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: PlayGamesAchievement['category'];
  maxProgress?: number;
  initialProgress?: number;
}

export const ACHIEVEMENT_CATALOG: CatalogEntry[] = [
  { id: 'ach_first_summon', title: 'Primer Vínculo Astral', description: 'Invoca a tu primer héroe mediante la Puerta Astral.', icon: 'sparkles', category: 'summon' },
  { id: 'ach_hero_collector', title: 'Comandante de Icespear', description: 'Recluta al menos 6 héroes diferentes en tu bastión.', icon: 'shield', category: 'collection', maxProgress: 6, initialProgress: 0 },
  { id: 'ach_hero_master', title: 'Legión de las Cumbres', description: 'Reúne 12 o más héroes legendarios en tu compañía.', icon: 'crown', category: 'collection', maxProgress: 12, initialProgress: 0 },
  { id: 'ach_rarity_ssr', title: 'Bendición de los Antiguos', description: 'Consigue o asciende a un héroe de rareza SSR o UR.', icon: 'star', category: 'summon' },
  { id: 'ach_level_10', title: 'Ascenso Marcial', description: 'Eleva a cualquier héroe al nivel 10 o superior.', icon: 'swords', category: 'progression' },
  { id: 'ach_level_25', title: 'Maestría Heroica', description: 'Eleva a un héroe al nivel 25 con bendiciones de experiencia.', icon: 'flame', category: 'progression' },
  { id: 'ach_patrol_done', title: 'Vigías de las Nieves', description: 'Completa con éxito tu primera misión de patrulla en la región.', icon: 'eagle', category: 'progression' },
  { id: 'ach_forge_master', title: 'Yunque y Fuego', description: 'Forja o mejora un arma o armadura en la Herrería de Icespear.', icon: 'hammer', category: 'forge' },
  { id: 'ach_first_victory', title: 'Bautismo de Sangre', description: 'Vence a una escuadra enemiga en el modo de combate táctico.', icon: 'trophy', category: 'combat' },
  { id: 'ach_wealthy', title: 'Bolsas Llenas', description: 'Acumula 25,000 monedas de oro en las arcas de tu bastión.', icon: 'coins', category: 'progression' },
  { id: 'ach_tycoon', title: 'Fortuna del Barón', description: 'Alcanza la exorbitante cifra de 75,000 monedas de oro.', icon: 'gem', category: 'progression' },
  { id: 'ach_cloud_save', title: 'Guardián Celestial', description: 'Guarda una copia de tu progreso en el bastión o en Google Play.', icon: 'cloud', category: 'progression' },
];

const buildCatalog = (): PlayGamesAchievement[] =>
  ACHIEVEMENT_CATALOG.map((entry) => ({
    id: entry.id,
    title: entry.title,
    description: entry.description,
    icon: entry.icon,
    category: entry.category,
    unlocked: false,
    progress: entry.initialProgress ?? 0,
    maxProgress: entry.maxProgress,
    syncState: 'local',
  }));

const guestProfile = (): PlayGamesProfile => ({
  isSignedIn: false,
  isConfigured: false,
  isGuest: true,
  playerId: GUEST_PLAYER_ID,
  gamerTag: 'Invitado local',
  avatarUrl: '/assets/portraits/edacorn icono.webp',
  unlockedAchievementsCount: 0,
  totalAchievementsCount: ACHIEVEMENT_CATALOG.length,
  lastLogin: Date.now(),
  error: null,
});

type AchievementCallback = (achievement: PlayGamesAchievement) => void;
type ProfileCallback = (profile: PlayGamesProfile) => void;

class PlayGamesService {
  private profile: PlayGamesProfile = guestProfile();
  private achievements: PlayGamesAchievement[] = buildCatalog();
  private achievementListeners: Set<AchievementCallback> = new Set();
  private profileListeners: Set<ProfileCallback> = new Set();
  private sessionId: string | null = null;
  private nativeSignedIn = false;
  private isInitialized = false;
  private autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private cloudSaveInFlight = false;
  private cloudSaveQueued = false;
  private initialCloudSyncedForPlayer: string | null = null;

  constructor() {
    this.init();
  }

  public isNativePlatform(): boolean {
    return isNativeAndroidPlayGames();
  }

  public init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    try {
      const rawProfile = safeStorage.getItem(PROFILE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as Partial<PlayGamesProfile>;
        this.profile = {
          ...guestProfile(),
          gamerTag: parsed.gamerTag || 'Invitado local',
          avatarUrl: parsed.avatarUrl || '/assets/portraits/edacorn icono.webp',
        };
      }
    } catch {
      // Ignorado: se usa el perfil invitado
    }

    try {
      const rawAchievements = safeStorage.getItem(ACHIEVEMENTS_KEY);
      if (rawAchievements) {
        const saved: Record<string, Partial<PlayGamesAchievement>> = JSON.parse(rawAchievements);
        this.achievements = buildCatalog().map((ach) => ({
          ...ach,
          ...(saved[ach.id] || {}),
          syncState: saved[ach.id]?.unlocked ? 'local' : ach.syncState,
        }));
      }
    } catch {
      // Ignorado: catálogo por defecto
    }

    this.recalculateProfileStats();
    this.setupAutoCloudSyncHooks();
    void this.refreshStatus();
  }

  private readCloudMeta(): CloudSyncMeta {
    try {
      const raw = safeStorage.getItem(CLOUD_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CloudSyncMeta>;
        return {
          playerId: parsed.playerId,
          lastLocalChangeAt: Number(parsed.lastLocalChangeAt || 0),
          lastCloudSyncAt: Number(parsed.lastCloudSyncAt || 0),
        };
      }
    } catch {
      // ignore
    }
    return { lastLocalChangeAt: 0, lastCloudSyncAt: 0 };
  }

  private writeCloudMeta(patch: Partial<CloudSyncMeta>) {
    const next: CloudSyncMeta = { ...this.readCloudMeta(), ...patch };
    try {
      safeStorage.setItem(CLOUD_META_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  private setupAutoCloudSyncHooks() {
    const canCloudSync = () =>
      Boolean(this.profile.isSignedIn && this.profile.playerId && this.profile.playerId !== GUEST_PLAYER_ID);

    subscribeStorageChanges(() => {
      this.writeCloudMeta({ lastLocalChangeAt: Date.now() });
      if (canCloudSync()) {
        this.scheduleFullAccountAutoSave();
      }
    });

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const flushIfDirty = () => {
        if (!canCloudSync()) return;
        const meta = this.readCloudMeta();
        if (meta.lastLocalChangeAt > meta.lastCloudSyncAt) {
          void this.saveFullAccountToCloud('background');
        }
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushIfDirty();
      });
      window.addEventListener('pagehide', flushIfDirty);
    }
  }

  private scheduleFullAccountAutoSave() {
    if (this.autoSaveTimer !== null) {
      clearTimeout(this.autoSaveTimer);
    }
    // Agrupa cambios durante 8s para no saturar Google Play Games Snapshots
    this.autoSaveTimer = setTimeout(() => {
      this.autoSaveTimer = null;
      void this.saveFullAccountToCloud('auto');
    }, 8000);
  }

  private buildAccountSummary(entries: Record<string, string>): DirectPlayerAccountPayload['summary'] {
    const parse = <T,>(key: string): T | undefined => {
      try {
        const raw = entries[key];
        return raw ? (JSON.parse(raw) as T) : undefined;
      } catch {
        return undefined;
      }
    };
    const heroes = parse<unknown[]>('cdd_gacha_save_v3_heroes');
    const gold = parse<number>('cdd_gacha_save_v3_gold');
    const quest = parse<{ chapter?: number }>('cdd_gacha_save_v3_quest_progress');
    const clan = parse<{ id?: string; name?: string }>('cdd_player_clan_v1');
    const playerName = entries['cdd_player_name_v1'] || this.profile.gamerTag;
    return {
      playerName: typeof playerName === 'string' ? playerName.replace(/^"|"$/g, '') : this.profile.gamerTag,
      clanId: clan?.id ?? null,
      clanName: clan?.name ?? null,
      gold: typeof gold === 'number' ? gold : undefined,
      heroCount: Array.isArray(heroes) ? heroes.length : undefined,
      chapter: typeof quest?.chapter === 'number' ? quest.chapter : undefined,
    };
  }

  private async saveAccountToGitHub(payload: DirectPlayerAccountPayload): Promise<boolean> {
    try {
      if (shouldUseDirectGitHub()) {
        const res = await directSavePlayerAccount(payload.playerId, payload);
        return res.synced;
      }
      const res = await fetch(apiUrl(`/api/players/${encodeURIComponent(payload.playerId)}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      return Boolean(res.ok && json?.synced);
    } catch {
      return false;
    }
  }

  private async loadAccountFromGitHub(playerId: string): Promise<DirectPlayerAccountPayload | null> {
    try {
      if (shouldUseDirectGitHub()) {
        const res = await directLoadPlayerAccount(playerId);
        return res.found && res.data ? res.data : null;
      }
      const res = await fetch(apiUrl(`/api/players/${encodeURIComponent(playerId)}`), { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      return res.ok && json?.found && json?.data ? (json.data as DirectPlayerAccountPayload) : null;
    } catch {
      return null;
    }
  }

  /** Sube el 100% de los datos del jugador a GitHub (data/players/<playGamesId>.json) y a Google Play Games (Snapshots). */
  public async saveFullAccountToCloud(
    reason: 'auto' | 'manual' | 'initial_sync' | 'background' = 'manual'
  ): Promise<{ success: boolean; keyCount: number; message: string }> {
    const isSignedInRealAccount = Boolean(
      this.profile.isSignedIn && this.profile.playerId && this.profile.playerId !== GUEST_PLAYER_ID
    );
    if (!isSignedInRealAccount) {
      return {
        success: false,
        keyCount: 0,
        message: 'Inicia sesión en Google Play Games para sincronizar todos tus datos en la nube y GitHub.',
      };
    }
    if (this.cloudSaveInFlight) {
      this.cloudSaveQueued = true;
      return { success: true, keyCount: 0, message: 'Sincronización en curso…' };
    }
    this.cloudSaveInFlight = true;
    try {
      const entries = exportAllPlayerStorage();
      const keyCount = Object.keys(entries).length;
      if (keyCount === 0) {
        return { success: false, keyCount: 0, message: 'No hay datos del jugador para guardar.' };
      }
      const now = Date.now();
      const payload: DirectPlayerAccountPayload = {
        schemaVersion: 2,
        savedAt: now,
        playerId: this.profile.playerId,
        gamerTag: this.profile.gamerTag,
        keyCount,
        summary: this.buildAccountSummary(entries),
        entries,
      };

      const [ghOk, pgOk] = await Promise.all([
        this.saveAccountToGitHub(payload),
        isNativeAndroidPlayGames() && this.nativeSignedIn
          ? NativePlayGames.saveSnapshot({
              slotId: FULL_ACCOUNT_SLOT_ID,
              title: `Cuenta completa de ${this.profile.gamerTag} (${keyCount} registros)`,
              data: JSON.stringify(payload),
            })
              .then(() => true)
              .catch(() => false)
          : Promise.resolve(false),
      ]);

      if (ghOk || pgOk) {
        this.writeCloudMeta({
          playerId: this.profile.playerId,
          lastCloudSyncAt: now,
        });
        if (reason === 'manual') {
          this.unlockAchievement('ach_cloud_save');
        }
        const targets = [ghOk ? 'GitHub' : null, pgOk ? 'Google Play Games' : null].filter(Boolean).join(' y ');
        return {
          success: true,
          keyCount,
          message: `Todos tus datos (${keyCount} registros) guardados en ${targets}.`,
        };
      }
      return {
        success: false,
        keyCount: 0,
        message: 'No se pudo sincronizar con GitHub ni con Google Play Games.',
      };
    } catch (err: any) {
      return {
        success: false,
        keyCount: 0,
        message: err?.message || 'Error guardando todos los datos en la nube.',
      };
    } finally {
      this.cloudSaveInFlight = false;
      if (this.cloudSaveQueued) {
        this.cloudSaveQueued = false;
        this.scheduleFullAccountAutoSave();
      }
    }
  }

  /** Carga la copia más reciente entre GitHub (data/players/<id>.json) y Google Play Games (Snapshots). */
  private async fetchNewestCloudAccount(playerId: string): Promise<{
    payload: DirectPlayerAccountPayload | null;
    source: 'github' | 'play_games' | 'none';
  }> {
    const [ghData, pgData] = await Promise.all([
      this.loadAccountFromGitHub(playerId),
      isNativeAndroidPlayGames() && this.nativeSignedIn
        ? NativePlayGames.loadSnapshot({ slotId: FULL_ACCOUNT_SLOT_ID })
            .then((res) => (res?.found && res.data ? (JSON.parse(res.data) as DirectPlayerAccountPayload) : null))
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const ghValid = ghData && ghData.entries && typeof ghData.entries === 'object' ? ghData : null;
    const pgValid = pgData && pgData.entries && typeof pgData.entries === 'object' ? pgData : null;

    if (ghValid && pgValid) {
      return (ghValid.savedAt || 0) >= (pgValid.savedAt || 0)
        ? { payload: ghValid, source: 'github' }
        : { payload: pgValid, source: 'play_games' };
    }
    if (ghValid) return { payload: ghValid, source: 'github' };
    if (pgValid) return { payload: pgValid, source: 'play_games' };
    return { payload: null, source: 'none' };
  }

  /** Restaura el 100% de los datos del jugador desde GitHub o Google Play Games (el más reciente). */
  public async restoreFullAccountFromCloud(): Promise<{
    success: boolean;
    restoredKeys: number;
    message: string;
  }> {
    const pid = this.profile.playerId;
    if (!this.profile.isSignedIn || !pid || pid === GUEST_PLAYER_ID) {
      return {
        success: false,
        restoredKeys: 0,
        message: 'Conecta primero con Google Play Games.',
      };
    }
    try {
      const { payload, source } = await this.fetchNewestCloudAccount(pid);
      if (!payload) {
        return {
          success: false,
          restoredKeys: 0,
          message: 'Aún no hay una copia completa guardada para esta cuenta.',
        };
      }
      const count = importAllPlayerStorage(payload.entries);
      this.writeCloudMeta({
        playerId: pid,
        lastLocalChangeAt: payload.savedAt || Date.now(),
        lastCloudSyncAt: payload.savedAt || Date.now(),
      });
      return {
        success: true,
        restoredKeys: count,
        message: `Restaurados ${count} registros completos desde ${source === 'github' ? 'GitHub' : 'Google Play Games'}.`,
      };
    } catch (err: any) {
      return {
        success: false,
        restoredKeys: 0,
        message: err?.message || 'Error al cargar los datos de la cuenta.',
      };
    }
  }

  /** Al iniciar sesión en Play Games, sincroniza automáticamente entre GitHub y Play Games en cualquier dispositivo. */
  private async syncFullAccountOnSignIn(): Promise<void> {
    const pid = this.profile.playerId;
    if (!this.profile.isSignedIn || !pid || pid === GUEST_PLAYER_ID) return;
    if (this.initialCloudSyncedForPlayer === pid) return;
    this.initialCloudSyncedForPlayer = pid;

    try {
      const meta = this.readCloudMeta();
      const { payload: cloud } = await this.fetchNewestCloudAccount(pid);
      if (cloud && Object.keys(cloud.entries).length > 0) {
        const cloudSavedAt = Number(cloud.savedAt || 0);
        const switchedAccount = Boolean(meta.playerId && meta.playerId !== pid);
        const freshDevice = meta.lastLocalChangeAt === 0 && meta.lastCloudSyncAt === 0;
        const cloudIsNewer = cloudSavedAt > meta.lastLocalChangeAt + 2000;
        if (switchedAccount || freshDevice || cloudIsNewer) {
          importAllPlayerStorage(cloud.entries);
          this.writeCloudMeta({
            playerId: pid,
            lastLocalChangeAt: cloudSavedAt || Date.now(),
            lastCloudSyncAt: cloudSavedAt || Date.now(),
          });
          if (typeof window !== 'undefined') {
            window.location.reload();
          }
          return;
        }
      }
      // Si el dispositivo local es más reciente o aún no existe archivo en GitHub/Play Games, sube todo ahora
      await this.saveFullAccountToCloud('initial_sync');
    } catch {
      // No interrumpir el inicio de sesión si falla la red
    }
  }

  public getProfile(): PlayGamesProfile {
    return { ...this.profile };
  }

  public getAchievements(): PlayGamesAchievement[] {
    return this.achievements.map((a) => ({ ...a }));
  }

  public subscribeToAchievements(cb: AchievementCallback): () => void {
    this.achievementListeners.add(cb);
    return () => {
      this.achievementListeners.delete(cb);
    };
  }

  public subscribeToProfile(cb: ProfileCallback): () => void {
    this.profileListeners.add(cb);
    cb(this.getProfile());
    return () => {
      this.profileListeners.delete(cb);
    };
  }

  private notifyProfile() {
    try {
      safeStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ gamerTag: this.profile.gamerTag, avatarUrl: this.profile.avatarUrl })
      );
    } catch {
      // Ignorado
    }
    this.profileListeners.forEach((cb) => {
      try {
        cb(this.getProfile());
      } catch (err) {
        console.error(err);
      }
    });
  }

  private notifyAchievements() {
    try {
      const saveObj: Record<string, Partial<PlayGamesAchievement>> = {};
      this.achievements.forEach((a) => {
        saveObj[a.id] = { unlocked: a.unlocked, unlockedAt: a.unlockedAt, progress: a.progress };
      });
      safeStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(saveObj));
    } catch {
      // Ignorado
    }
    this.recalculateProfileStats();
    this.notifyProfile();
  }

  private recalculateProfileStats() {
    const unlocked = this.achievements.filter((a) => a.unlocked);
    this.profile.unlockedAchievementsCount = unlocked.length;
    this.profile.totalAchievementsCount = this.achievements.length;
  }

  private headers(json = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (this.sessionId) headers['x-play-session'] = this.sessionId;
    return headers;
  }

  private applyNativePlayer(player?: NativePlayGamesPlayer) {
    this.nativeSignedIn = true;
    this.profile = {
      ...guestProfile(),
      isConfigured: true,
      isSignedIn: true,
      isGuest: false,
      playerId: player?.playerId || GUEST_PLAYER_ID,
      gamerTag: player?.displayName || 'Jugador de Play Games',
      avatarUrl: player?.avatarImageUrl || '/assets/portraits/edacorn icono.webp',
      title: player?.title || undefined,
      lastLogin: Date.now(),
      error: null,
    };
    this.recalculateProfileStats();
    this.notifyProfile();
    void this.syncFullAccountOnSignIn();
  }

  /** Consulta el estado de Play Games (nativo en Android o servidor en Web). */
  public async refreshStatus(): Promise<{ configured: boolean; message: string }> {
    if (isNativeAndroidPlayGames()) {
      try {
        const status = await NativePlayGames.getStatus();
        this.profile.isConfigured = Boolean(status.configured);
        this.profile.error = status.configured ? null : status.message || null;
        if (status.configured) {
          const auth = await NativePlayGames.isAuthenticated();
          if (auth.isAuthenticated) {
            this.applyNativePlayer(auth.player);
            void this.syncAchievementsWithPlayGames();
            return { configured: true, message: status.message };
          }
        }
        this.notifyProfile();
        return { configured: Boolean(status.configured), message: status.message || '' };
      } catch (err: any) {
        this.profile.error = err?.message || 'Error consultando el SDK nativo de Play Games.';
        this.notifyProfile();
        return { configured: false, message: this.profile.error ?? '' };
      }
    }

    try {
      const res = await fetch(apiUrl('/api/play-games/status'), { cache: 'no-store' });
      const data = await res.json();
      const configured = Boolean(data?.configured);
      this.profile.isConfigured = configured;
      this.profile.error = configured ? null : data?.message || null;
      this.notifyProfile();
      return { configured, message: data?.message || '' };
    } catch {
      this.profile.error = 'No se pudo consultar el estado de Play Games en el servidor.';
      this.notifyProfile();
      return { configured: false, message: this.profile.error };
    }
  }

  /** Inicia sesión directamente con el SDK nativo Google Play Games Services v2 (Android). */
  public async signInNative(): Promise<{ success: boolean; message: string }> {
    if (!isNativeAndroidPlayGames()) {
      return { success: false, message: 'El inicio de sesión nativo solo está disponible en la app Android.' };
    }
    try {
      const res = await NativePlayGames.signIn();
      if (!res.isAuthenticated) {
        return { success: false, message: 'No se completó el inicio de sesión en Google Play Games.' };
      }
      this.applyNativePlayer(res.player);
      sound.playSFX('victory');
      void this.syncAchievementsWithPlayGames();
      // Empuja logros locales desbloqueados anteriormente hacia Play Games
      for (const ach of this.achievements) {
        if (ach.unlocked && ach.syncState !== 'synced') {
          void this.pushAchievement(ach);
        }
      }
      return { success: true, message: `Conectado con Google Play Games como ${this.profile.gamerTag}.` };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Error al iniciar sesión en Google Play Games.' };
    }
  }

  /**
   * Conecta con una sesión de Play Games usando el *server auth code* (modo web / servidor).
   */
  public async connect(serverAuthCode: string): Promise<{ success: boolean; message: string }> {
    const code = serverAuthCode.trim();
    if (!code) return { success: false, message: 'Introduce el código de autorización del servidor.' };

    try {
      const res = await fetch(apiUrl('/api/play-games/session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serverAuthCode: code }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, message: data.message || `El servidor respondió ${res.status}` };
      }

      this.sessionId = data.sessionId || null;
      this.profile = {
        ...guestProfile(),
        isConfigured: true,
        isSignedIn: true,
        isGuest: false,
        playerId: data.player?.playerId || GUEST_PLAYER_ID,
        gamerTag: data.player?.displayName || 'Jugador de Play Games',
        avatarUrl: data.player?.avatarImageUrl || '/assets/portraits/edacorn icono.webp',
        title: data.player?.title || undefined,
        lastLogin: Date.now(),
        error: null,
      };
      this.recalculateProfileStats();
      this.notifyProfile();
      sound.playSFX('victory');
      void this.syncAchievementsWithPlayGames();
      return { success: true, message: `Conectado como ${this.profile.gamerTag}.` };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Error de red al conectar con Play Games.' };
    }
  }

  public async signOut(): Promise<void> {
    try {
      if (this.sessionId) {
        await fetch(apiUrl('/api/play-games/session'), {
          method: 'DELETE',
          headers: this.headers(),
        });
      }
    } catch {
      // Ignorado: la sesión local se cierra igualmente
    }
    this.sessionId = null;
    this.nativeSignedIn = false;
    this.profile = { ...guestProfile(), isConfigured: this.profile.isConfigured };
    this.achievements = this.achievements.map((a) => ({ ...a, syncState: 'local' }));
    this.notifyAchievements();
    sound.playSFX('click');
  }

  /** Abre la interfaz oficial de logros de Google Play Games en Android. */
  public async showNativeAchievementsUI(): Promise<{ success: boolean; message?: string }> {
    if (!isNativeAndroidPlayGames()) {
      return { success: false, message: 'Disponible solo en Android.' };
    }
    try {
      await NativePlayGames.showAchievementsUI();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'No se pudo abrir la pantalla de logros.' };
    }
  }

  /** Abre la interfaz oficial de marcadores de Google Play Games en Android. */
  public async showNativeLeaderboardUI(leaderboardId?: string): Promise<{ success: boolean; message?: string }> {
    if (!isNativeAndroidPlayGames()) {
      return { success: false, message: 'Disponible solo en Android.' };
    }
    try {
      await NativePlayGames.showLeaderboardUI({ id: leaderboardId || '' });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'No se pudo abrir el marcador de Play Games.' };
    }
  }

  /** Descarga el estado real de logros del jugador desde Play Games. */
  private async syncAchievementsWithPlayGames(): Promise<void> {
    try {
      let remote: Array<{ id: string; achievementState?: string; currentSteps?: number; unlockedAt?: string | number }> = [];

      if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
        const data = await NativePlayGames.getAchievements();
        remote = Array.isArray(data?.playerAchievements) ? data.playerAchievements : [];
      } else if (this.sessionId) {
        const res = await fetch(apiUrl('/api/play-games/achievements'), { headers: this.headers(), cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        remote = Array.isArray(data?.playerAchievements) ? data.playerAchievements : [];
      }

      if (!remote.length) return;
      this.achievements = this.achievements.map((ach) => {
        const match = remote.find((r) => r.id === ach.id);
        if (!match) return ach;
        const unlocked = match.achievementState === 'UNLOCKED';
        return {
          ...ach,
          unlocked: ach.unlocked || unlocked,
          progress: typeof match.currentSteps === 'number' ? Math.max(ach.progress || 0, match.currentSteps) : ach.progress,
          syncState: unlocked ? 'synced' : ach.syncState,
        };
      });
      this.notifyAchievements();
    } catch {
      // Sin conexión: se mantiene el estado local
    }
  }

  public unlockAchievement(achievementId: string): boolean {
    const targetIdx = this.achievements.findIndex((a) => a.id === achievementId);
    if (targetIdx === -1) return false;

    const target = this.achievements[targetIdx];
    if (target.unlocked) return false;

    const canSync = Boolean(this.sessionId || this.nativeSignedIn);
    const updated: PlayGamesAchievement = {
      ...target,
      unlocked: true,
      unlockedAt: Date.now(),
      progress: target.maxProgress ?? target.progress,
      syncState: canSync ? 'pending' : 'local',
    };
    this.achievements[targetIdx] = updated;
    this.notifyAchievements();
    sound.playSFX('coin');
    this.achievementListeners.forEach((cb) => {
      try {
        cb({ ...updated });
      } catch (err) {
        console.error(err);
      }
    });

    if (canSync) void this.pushAchievement(updated);
    return true;
  }

  private async pushAchievement(achievement: PlayGamesAchievement): Promise<void> {
    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      try {
        await NativePlayGames.unlockAchievement({ id: achievement.id });
        this.markAchievementSync(achievement.id, 'synced');
      } catch (err: any) {
        this.markAchievementSync(achievement.id, 'error', err?.message);
      }
      return;
    }

    try {
      const res = await fetch(apiUrl(`/api/play-games/achievements/${encodeURIComponent(achievement.id)}/unlock`), {
        method: 'POST',
        headers: this.headers(true),
      });
      const data = await res.json().catch(() => ({}));
      this.markAchievementSync(achievement.id, res.ok ? 'synced' : 'error', res.ok ? undefined : data?.message);
    } catch (err: any) {
      this.markAchievementSync(achievement.id, 'error', err?.message);
    }
  }

  private markAchievementSync(id: string, state: PlayGamesAchievement['syncState'], message?: string) {
    this.achievements = this.achievements.map((a) =>
      a.id === id ? { ...a, syncState: state, syncMessage: message } : a
    );
    this.notifyAchievements();
  }

  public updateProgress(achievementId: string, current: number): void {
    const idx = this.achievements.findIndex((a) => a.id === achievementId);
    if (idx === -1) return;

    const target = this.achievements[idx];
    if (target.unlocked) return;

    const deltaSteps = Math.max(1, Math.round(current - (target.progress || 0)));
    this.achievements[idx] = { ...target, progress: current };
    if (target.maxProgress && current >= target.maxProgress) {
      this.unlockAchievement(achievementId);
      return;
    }

    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      NativePlayGames.incrementAchievement({ id: achievementId, steps: deltaSteps }).catch(() => undefined);
    } else if (this.sessionId) {
      fetch(apiUrl(`/api/play-games/achievements/${encodeURIComponent(achievementId)}/increment`), {
        method: 'POST',
        headers: this.headers(true),
        body: JSON.stringify({ steps: deltaSteps }),
      }).catch(() => undefined);
    }
    this.notifyAchievements();
  }

  /** Envía una puntuación al marcador real de Play Games. */
  public async submitScore(leaderboardId: string, score: number): Promise<{ success: boolean; message: string }> {
    const cleanScore = Math.max(0, Math.round(score));

    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      try {
        await NativePlayGames.submitScore({ id: leaderboardId, score: cleanScore });
        return { success: true, message: 'Puntuación enviada a Google Play Games.' };
      } catch (err: any) {
        return { success: false, message: err?.message || 'Error al enviar la puntuación a Google Play.' };
      }
    }

    if (!this.sessionId) {
      return { success: false, message: 'Conecta con Play Games para enviar puntuaciones al marcador oficial.' };
    }
    try {
      const res = await fetch(apiUrl(`/api/play-games/leaderboards/${encodeURIComponent(leaderboardId)}/scores`), {
        method: 'POST',
        headers: this.headers(true),
        body: JSON.stringify({ score: cleanScore }),
      });
      const data = await res.json().catch(() => ({}));
      return {
        success: res.ok && data?.success !== false,
        message: data?.message || (res.ok ? 'Puntuación enviada a Play Games.' : `El servidor respondió ${res.status}`),
      };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Error de red al enviar la puntuación.' };
    }
  }

  /** Lee el marcador real de Play Games (top público, all-time). */
  public async getLeaderboard(leaderboardId: string): Promise<PlayGamesLeaderboard | null> {
    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      try {
        const res = await NativePlayGames.getLeaderboardScores({ id: leaderboardId, maxResults: 20 });
        const meta = LEADERBOARD_META[leaderboardId] || {
          name: leaderboardId,
          description: '',
          unit: 'pts',
          icon: 'trophy',
        };
        return {
          id: leaderboardId,
          name: meta.name,
          description: meta.description,
          unit: meta.unit,
          icon: meta.icon,
          entries: Array.isArray(res?.entries) ? res.entries : [],
        };
      } catch {
        return null;
      }
    }

    try {
      const res = await fetch(apiUrl(`/api/play-games/leaderboards/${encodeURIComponent(leaderboardId)}`), {
        headers: this.headers(),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.leaderboard) return null;
      return data.leaderboard as PlayGamesLeaderboard;
    } catch {
      return null;
    }
  }

  /** Guarda una copia en Google Play Games Cloud (Snapshots) en Android, y siempre mantiene respaldo local. */
  public async saveCloudBackup(save: PlayGamesCloudSave): Promise<{ success: boolean; cloudSynced: boolean; message: string }> {
    const localOk = await this.saveLocalBackup(save);
    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      try {
        await NativePlayGames.saveSnapshot({
          slotId: save.slotId || 'slot_primary_cdd',
          title: save.title,
          data: JSON.stringify(save),
        });
        return {
          success: true,
          cloudSynced: true,
          message: 'Partida guardada en Google Play Games (Snapshots) y en este dispositivo.',
        };
      } catch (err: any) {
        return {
          success: localOk,
          cloudSynced: false,
          message: localOk
            ? `Guardado local correcto, pero falló la subida a Play Games: ${err?.message || 'error'}`
            : err?.message || 'No se pudo guardar la copia.',
        };
      }
    }
    return {
      success: localOk,
      cloudSynced: false,
      message: localOk
        ? 'Copia guardada en este dispositivo.'
        : 'No se pudo guardar la copia local.',
    };
  }

  /** Carga la copia desde Google Play Games Cloud (Snapshots) si hay sesión nativa, si no desde local. */
  public async loadCloudBackup(slotId = 'slot_primary_cdd'): Promise<{ save: PlayGamesCloudSave | null; source: 'cloud' | 'local' | 'none' }> {
    if (isNativeAndroidPlayGames() && this.nativeSignedIn) {
      try {
        const res = await NativePlayGames.loadSnapshot({ slotId });
        if (res?.found && res.data) {
          const parsed = JSON.parse(res.data) as PlayGamesCloudSave;
          safeStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(parsed));
          return { save: parsed, source: 'cloud' };
        }
      } catch {
        // Fallback a copia local
      }
    }
    const local = await this.loadLocalBackup();
    return { save: local, source: local ? 'local' : 'none' };
  }

  /** Copia de seguridad local del navegador/dispositivo. */
  public async saveLocalBackup(save: PlayGamesCloudSave): Promise<boolean> {
    try {
      safeStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(save));
      this.unlockAchievement('ach_cloud_save');
      sound.playSFX('victory');
      return true;
    } catch {
      return false;
    }
  }

  public async loadLocalBackup(): Promise<PlayGamesCloudSave | null> {
    try {
      const raw = safeStorage.getItem(LOCAL_BACKUP_KEY);
      return raw ? (JSON.parse(raw) as PlayGamesCloudSave) : null;
    } catch {
      return null;
    }
  }
}

export const playGames = new PlayGamesService();
