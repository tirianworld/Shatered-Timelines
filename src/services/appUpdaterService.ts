import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';

export const DRIVE_UPDATE_FOLDER_IDS = [
  '1wt3JAA3cdWFwULGn8j8yUvK_t0Y8Mr4G',
  '1kTFFzgql1pMmQ82edPM-5tJDSXLUQDwa',
] as const;
export const DRIVE_UPDATE_FOLDER_ID = DRIVE_UPDATE_FOLDER_IDS.join(',');

export interface UpdateCheckResult {
  updateAvailable: boolean;
  foundApk: boolean;
  installedVersion: string;
  installedApkSize?: number;
  fileId?: string;
  fileName?: string;
  remoteVersion?: string;
  fileSize?: number;
  lastModifiedMs?: number;
  downloadUrl?: string;
  remoteToken?: string;
  alreadyDownloaded?: boolean;
  message: string;
}

export interface UpdateDownloadProgress {
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface UpdateInstallResult {
  installedLaunched?: boolean;
  needsInstallPermission?: boolean;
  apkReady?: boolean;
  cancelled?: boolean;
  message: string;
}

interface NativeAppUpdaterPlugin {
  checkForUpdate(options?: { folderId?: string }): Promise<UpdateCheckResult>;
  downloadAndInstall(options: {
    fileId?: string;
    downloadUrl?: string;
    remoteToken?: string;
    fileSize?: number;
  }): Promise<UpdateInstallResult>;
  cancelDownload(): Promise<{ cancelled: boolean }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (progress: UpdateDownloadProgress) => void
  ): Promise<PluginListenerHandle>;
}

const NativeAppUpdater = registerPlugin<NativeAppUpdaterPlugin>('AppUpdater');

export const isAndroidUpdaterAvailable = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

type ManualCheckListener = () => void;
const manualCheckListeners = new Set<ManualCheckListener>();

export const appUpdater = {
  isAvailable: isAndroidUpdaterAvailable,

  async checkForUpdate(folderId = DRIVE_UPDATE_FOLDER_ID): Promise<UpdateCheckResult> {
    return NativeAppUpdater.checkForUpdate({ folderId });
  },

  async downloadAndInstall(info: UpdateCheckResult): Promise<UpdateInstallResult> {
    return NativeAppUpdater.downloadAndInstall({
      fileId: info.fileId,
      downloadUrl: info.downloadUrl,
      remoteToken: info.remoteToken,
      fileSize: info.fileSize,
    });
  },

  async cancelDownload(): Promise<void> {
    await NativeAppUpdater.cancelDownload();
  },

  onDownloadProgress(cb: (progress: UpdateDownloadProgress) => void): Promise<PluginListenerHandle> {
    return NativeAppUpdater.addListener('downloadProgress', cb);
  },

  requestManualCheck(): void {
    manualCheckListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignorado
      }
    });
  },

  subscribeManualCheck(cb: ManualCheckListener): () => void {
    manualCheckListeners.add(cb);
    return () => {
      manualCheckListeners.delete(cb);
    };
  },
};
