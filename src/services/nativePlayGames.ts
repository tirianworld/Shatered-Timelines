import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativePlayGamesPlayer {
  playerId: string;
  displayName: string;
  avatarImageUrl?: string;
  title?: string;
  level?: number;
}

export interface NativePlayGamesStatus {
  native: boolean;
  playServicesAvailable: boolean;
  configured: boolean;
  hasServerClientId: boolean;
  message: string;
}

export interface NativePlayGamesAuthResult {
  isAuthenticated: boolean;
  player?: NativePlayGamesPlayer;
  warning?: string;
}

export interface NativePlayGamesPlugin {
  getStatus(): Promise<NativePlayGamesStatus>;
  isAuthenticated(): Promise<NativePlayGamesAuthResult>;
  signIn(): Promise<NativePlayGamesAuthResult>;
  requestServerSideAccess(options?: {
    serverClientId?: string;
    forceRefreshToken?: boolean;
  }): Promise<{ serverAuthCode: string }>;
  unlockAchievement(options: { id: string }): Promise<{ success: boolean; playId?: string }>;
  incrementAchievement(options: { id: string; steps: number }): Promise<{ success: boolean; unlocked?: boolean }>;
  getAchievements(): Promise<{
    playerAchievements: Array<{
      id: string;
      playId?: string;
      achievementState: string;
      currentSteps?: number;
      totalSteps?: number;
      unlockedAt?: number;
    }>;
  }>;
  showAchievementsUI(): Promise<{ closed: boolean }>;
  submitScore(options: { id: string; score: number }): Promise<{ success: boolean; score: number }>;
  getLeaderboardScores(options: { id: string; maxResults?: number }): Promise<{
    id: string;
    entries: Array<{
      rank: number;
      playerId: string;
      gamerTag: string;
      avatarUrl: string;
      score: number;
      formattedScore: string;
      isCurrentPlayer: boolean;
      date: string;
    }>;
  }>;
  showLeaderboardUI(options?: { id?: string }): Promise<{ closed: boolean }>;
  saveSnapshot(options: { slotId?: string; title?: string; data: string }): Promise<{ success: boolean; timestamp: number }>;
  loadSnapshot(options?: { slotId?: string }): Promise<{
    found: boolean;
    data?: string;
    title?: string;
    timestamp?: number;
  }>;
}

export const isNativeAndroidPlayGames = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export const NativePlayGames = registerPlugin<NativePlayGamesPlugin>('PlayGames');
