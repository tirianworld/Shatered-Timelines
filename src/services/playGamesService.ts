import {
  PlayGamesProfile,
  PlayGamesAchievement,
  PlayGamesLeaderboard,
  PlayGamesCloudSave,
} from '../types/playGames';
import { safeStorage } from '../utils/storage';
import { sound } from './soundService';
import { apiUrl } from '../utils/api';
import { isNativeAndroidPlayGames, NativePlayGames, NativePlayGamesPlayer } from './nativePlayGames';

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
    void this.refreshStatus();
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
