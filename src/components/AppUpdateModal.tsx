import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, RefreshCw, CheckCircle2, AlertTriangle, X, ShieldCheck } from 'lucide-react';
import {
  appUpdater,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from '../services/appUpdaterService';
import { sound } from '../services/soundService';

const formatMb = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '—';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const AppUpdateModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [progress, setProgress] = useState<UpdateDownloadProgress | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [apkReady, setApkReady] = useState(false);

  const runCheck = useCallback(async (manual: boolean) => {
    if (!appUpdater.isAvailable()) return;
    if (manual) {
      setIsOpen(true);
      setStatusMsg(null);
    }
    setIsChecking(true);
    try {
      const res = await appUpdater.checkForUpdate();
      setUpdateInfo(res);
      setApkReady(Boolean(res.alreadyDownloaded));
      if (res.updateAvailable) {
        setIsOpen(true);
      } else if (manual) {
        setStatusMsg({
          type: 'success',
          text: res.message || 'Ya tienes instalada la última versión.',
        });
      }
    } catch (err: any) {
      if (manual) {
        setStatusMsg({
          type: 'error',
          text: err?.message || 'No se pudo comprobar Google Drive.',
        });
      }
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Automatic silent check 2.5s after app launch on Android
  useEffect(() => {
    if (!appUpdater.isAvailable()) return;
    const timer = window.setTimeout(() => {
      void runCheck(false);
    }, 2500);
    const unsub = appUpdater.subscribeManualCheck(() => {
      void runCheck(true);
    });
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [runCheck]);

  // Listen to native download progress events
  useEffect(() => {
    if (!appUpdater.isAvailable()) return;
    let handle: { remove: () => Promise<void> } | null = null;
    void appUpdater.onDownloadProgress((p) => {
      setProgress(p);
    }).then((h) => {
      handle = h;
    });
    return () => {
      if (handle) void handle.remove();
    };
  }, []);

  if (!isOpen) return null;

  const handleDownloadAndInstall = async () => {
    if (!updateInfo?.foundApk) return;
    sound.playSFX('click');
    setIsDownloading(true);
    setStatusMsg(null);
    if (!apkReady) {
      setProgress({ downloadedBytes: 0, totalBytes: updateInfo.fileSize || 0, percent: 0 });
    }
    try {
      const res = await appUpdater.downloadAndInstall(updateInfo);
      if (res.cancelled) {
        setStatusMsg({ type: 'info', text: 'Descarga cancelada.' });
        setProgress(null);
      } else if (res.needsInstallPermission) {
        setApkReady(true);
        setStatusMsg({
          type: 'info',
          text: res.message || "Activa 'Permitir desde esta fuente' y pulsa Instalar de nuevo.",
        });
      } else if (res.installedLaunched) {
        setApkReady(true);
        setStatusMsg({ type: 'success', text: res.message || 'Abriendo instalador de Android…' });
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Error al descargar o instalar la actualización.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCancelDownload = async () => {
    sound.playSFX('click');
    await appUpdater.cancelDownload();
  };

  const target = document.getElementById('game-canvas') || document.body;

  return createPortal(
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/80 p-4 select-none">
      <div className="w-full max-w-[340px] rounded-2xl bg-[#1b1008] border-2 border-[#b47b34] shadow-[0_18px_40px_rgba(0,0,0,0.9)] overflow-hidden text-amber-50">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#3a1f0b] via-[#512b0e] to-[#3a1f0b] border-b border-[#b47b34]/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-amber-300" />
            <span className="font-serif font-black text-sm tracking-wide text-amber-100">
              {updateInfo?.updateAvailable ? '¡Actualización disponible!' : 'Actualizador del Juego'}
            </span>
          </div>
          {!isDownloading && (
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setIsOpen(false);
              }}
              className="w-6 h-6 rounded-lg bg-red-950/90 border border-red-700/70 text-red-100 flex items-center justify-center cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 text-xs">
          {isChecking ? (
            <div className="py-5 flex flex-col items-center gap-2 text-amber-200">
              <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
              <span>Comprobando nueva versión en Google Drive…</span>
            </div>
          ) : (
            <>
              {updateInfo?.foundApk && (
                <div className="rounded-xl bg-[#120a05] border border-amber-700/40 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300/80 text-[11px]">Archivo en Drive:</span>
                    <span className="font-mono font-bold text-amber-100 truncate text-[11px]">
                      {updateInfo.fileName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300/80 text-[11px]">Versión instalada:</span>
                    <span className="font-mono text-stone-300 text-[11px]">v{updateInfo.installedVersion}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300/80 text-[11px]">Tamaño descarga:</span>
                    <span className="font-mono text-emerald-300 text-[11px]">{formatMb(updateInfo.fileSize)}</span>
                  </div>
                  {updateInfo.lastModifiedMs ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-amber-300/80 text-[11px]">Subido el:</span>
                      <span className="font-mono text-stone-300 text-[10.5px]">
                        {new Date(updateInfo.lastModifiedMs).toLocaleString('es-ES')}
                      </span>
                    </div>
                  ) : null}
                </div>
              )}

              {statusMsg && (
                <div
                  className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                    statusMsg.type === 'success'
                      ? 'bg-emerald-950/70 border-emerald-600/70 text-emerald-200'
                      : statusMsg.type === 'error'
                      ? 'bg-red-950/70 border-red-600/70 text-red-200'
                      : 'bg-amber-950/70 border-amber-500/70 text-amber-100'
                  }`}
                >
                  {statusMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              {isDownloading && progress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-amber-200">
                    <span>Descargando APK…</span>
                    <span>
                      {progress.percent >= 0 ? `${progress.percent}%` : ''} ({formatMb(progress.downloadedBytes)} /{' '}
                      {formatMb(progress.totalBytes)})
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-stone-950 border border-amber-700/60 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
                      style={{ width: `${Math.max(2, Math.min(100, progress.percent || 0))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-2 pt-1">
                {isDownloading ? (
                  <button
                    type="button"
                    onClick={handleCancelDownload}
                    className="w-full py-2.5 rounded-xl bg-red-950 hover:bg-red-900 border border-red-600 text-red-100 font-bold text-xs cursor-pointer"
                  >
                    Cancelar descarga
                  </button>
                ) : (
                  <>
                    {updateInfo?.foundApk && (
                      <button
                        type="button"
                        onClick={handleDownloadAndInstall}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-500 hover:to-emerald-700 border-2 border-emerald-400/70 text-white font-black text-xs shadow flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
                      >
                        {apkReady ? <ShieldCheck className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                        {apkReady
                          ? 'Instalar APK descargado'
                          : updateInfo.updateAvailable
                          ? 'Actualizar ahora'
                          : 'Reinstalar APK de Google Drive'}
                      </button>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void runCheck(true)}
                        className="flex-1 py-2 rounded-xl bg-[#2a180b] hover:bg-[#3a2210] border border-amber-700/60 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Comprobar otra vez
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setIsOpen(false);
                        }}
                        className="flex-1 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 font-bold text-[11px] cursor-pointer"
                      >
                        {updateInfo?.updateAvailable ? 'Más tarde' : 'Cerrar'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    target
  );
};
