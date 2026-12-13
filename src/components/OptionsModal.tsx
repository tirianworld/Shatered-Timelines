import React, { useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Volume2, VolumeX, RotateCcw, User, Smartphone, Download, Package, Gamepad2, CheckCheck, Gift, Star, Crown, Play, Sparkles } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { playGames } from '../services/playGamesService';
import { appUpdater } from '../services/appUpdaterService';

export const OptionsModal: React.FC = () => {
  const {
    isOptionsOpen,
    setIsOptionsOpen,
    setPreviewSummonRarity,
    setHeroes,
    playerName,
    setPlayerName,
    resetAllData,
    navigateTo,
    setPendingMissionLaunch,
    setIsGitHubManagerOpen,
    openPlayGames,
    questProgress,
    completeAllMissions,
    setIsDailyRewardsOpen,
    dailyRewardAvailable,
    dailyRewardDay,
    dailyRewardStreak,
    openNewPlayerEvent,
    newPlayerEventClaimable,
    newPlayerEventDaysLeft,
    newPlayerEventFinished,
    newPlayerEventClaimedCount,
  } = useGame();

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [isMuted, setIsMuted] = useState(sound.getIsMuted());
  const [tempName, setTempName] = useState(playerName);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showAndroidInfo, setShowAndroidInfo] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [allMissionsDoneFeedback, setAllMissionsDoneFeedback] = useState(false);
  const [maxLevelFeedback, setMaxLevelFeedback] = useState(false);
  const [previewRarity, setPreviewRarity] = useState<'R' | 'SR' | 'SSR' | 'UR'>('SSR');

  const optionsScrollRef = useRef<HTMLDivElement | null>(null);
  const optionsDragStartY = useRef(0);
  const optionsDragStartScroll = useRef(0);
  const isOptionsDragging = useRef(false);

  if (!isOptionsOpen) return null;

  const handleOptionsPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, select, a')) return;
    isOptionsDragging.current = true;
    optionsDragStartY.current = e.clientY;
    optionsDragStartScroll.current = optionsScrollRef.current?.scrollTop ?? 0;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handleOptionsPointerMove = (e: React.PointerEvent) => {
    if (!isOptionsDragging.current || !optionsScrollRef.current) return;
    optionsScrollRef.current.scrollTop =
      optionsDragStartScroll.current - (e.clientY - optionsDragStartY.current);
  };

  const handleOptionsPointerUp = (e: React.PointerEvent) => {
    isOptionsDragging.current = false;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  };

  const handleToggleSound = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      setPlayerName(tempName.trim());
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Opciones y Configuración"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          setIsOptionsOpen(false);
        }
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[388px] h-[min(90vh,640px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
      >
        <img
          src="/assets/ui/rates_parchment_scroll.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsOptionsOpen(false);
          }}
          aria-label="Cerrar opciones"
          className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
          />
        </button>

        <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="shrink-0 text-center pb-2 border-b border-[#8A5A2B]/40">
            <h3 className="font-serif font-black text-[#2d1204] text-[15px] tracking-tight">
              Opciones y Configuración
            </h3>
          </div>

          {/* Scrollable Body */}
          <div
            ref={optionsScrollRef}
            onPointerDown={handleOptionsPointerDown}
            onPointerMove={handleOptionsPointerMove}
            onPointerUp={handleOptionsPointerUp}
            onPointerCancel={handleOptionsPointerUp}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-2.5 pr-0.5 space-y-2.5 cursor-grab active:cursor-grabbing no-scrollbar"
          >
            {/* Player Name Edit Form */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 space-y-1.5 text-left">
              <label className="text-[11px] font-black text-[#4c240c] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#7c3d13]" />
                <span>Nombre del Comandante</span>
              </label>
              <form onSubmit={handleSaveName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={tempName}
                  maxLength={14}
                  onChange={(e) => setTempName(e.target.value)}
                  className="flex-1 bg-[#FFF9ED] border-2 border-[#8A5A2B]/70 rounded-lg px-2.5 py-1 text-xs text-[#2d1204] font-bold outline-none focus:border-[#2A1407]"
                />
                <button
                  type="submit"
                  className="px-3 py-1 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] cursor-pointer active:translate-y-0.5"
                >
                  Guardar
                </button>
              </form>
            </div>

            {/* Audio Toggle */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#2d1204]">
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-[#6e3e1b]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#1b7b58]" />
                )}
                <span>Música y Sonido</span>
              </div>
              <button
                type="button"
                onClick={handleToggleSound}
                className={`px-3 py-1 rounded-lg text-xs font-serif font-black border-2 cursor-pointer active:translate-y-0.5 transition-transform ${
                  isMuted
                    ? 'mat-iron border-[#201D20] text-stone-100 shadow-[0_2px_0_#161416]'
                    : 'mat-emerald border-[#103824] text-white shadow-[0_2px_0_#103824]'
                }`}
              >
                {isMuted ? 'Silenciado' : 'Activado'}
              </button>
            </div>

            {/* Summon Animation Preview (Dropdown + Play Button, no rewards/cost) */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="options-summon-preview-rarity"
                  className="text-xs font-black text-[#4c240c] flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 text-[#9a5410]" />
                  <span>Animación de Tirada</span>
                </label>
                <span className="text-[9.5px] font-bold text-[#6e3e1b]">
                  Solo visual · Sin premios
                </span>
              </div>
              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                Reproduce la animación del Santuario para R, SR, SSR o UR sin gastar recursos ni otorgar héroes o ítems.
              </p>
              <div className="flex items-center gap-2">
                <select
                  id="options-summon-preview-rarity"
                  value={previewRarity}
                  onChange={(e) => setPreviewRarity(e.target.value as 'R' | 'SR' | 'SSR' | 'UR')}
                  className="flex-1 bg-[#FFF9ED] border-2 border-[#8A5A2B]/70 rounded-lg px-2.5 py-1.5 text-xs text-[#2d1204] font-black outline-none focus:border-[#2A1407] cursor-pointer"
                >
                  <option value="R">Tirada R (Normal)</option>
                  <option value="SR">Tirada SR (Rara)</option>
                  <option value="SSR">Tirada SSR (Legendaria)</option>
                  <option value="UR">Tirada UR (Suprema)</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const isHigh = previewRarity === 'SSR' || previewRarity === 'UR';
                    sound.playSanctumPortal('close', isHigh);
                    setIsOptionsOpen(false);
                    setPreviewSummonRarity(previewRarity);
                  }}
                  className="px-3 py-1.5 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] cursor-pointer active:translate-y-0.5 flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Reproducir</span>
                </button>
              </div>
            </div>

            {/* Actualización automática desde Google Drive (solo APK Android) */}
            {appUpdater.isAvailable() && (
              <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#4c240c] flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-[#9a5410]" />
                    <span>Actualización del APK</span>
                  </span>
                  <span className="text-[9px] px-2 py-0.5 rounded-md font-black border mat-wood-dark border-[#2A1407] text-[#F4E1C1]">
                    Google Drive
                  </span>
                </div>
                <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                  Busca el APK más reciente en la carpeta de Drive y lo descarga e instala automáticamente.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setIsOptionsOpen(false);
                    appUpdater.requestManualCheck();
                  }}
                  className="w-full py-1.5 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Buscar actualizaciones ahora</span>
                </button>
              </div>
            )}

            {/* Google Play Games Services */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#14532d] flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4 text-[#1b7b58]" />
                  <span>Google Play Games</span>
                </span>
                <span
                  className={`text-[9px] px-2 py-0.5 rounded-md font-black border ${
                    playGames.getProfile().isSignedIn
                      ? 'mat-emerald border-[#103824] text-white'
                      : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1]'
                  }`}
                >
                  {playGames.getProfile().isSignedIn ? 'Conectado' : 'Sin vincular'}
                </span>
              </div>

              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                {playGames.getProfile().isSignedIn
                  ? `Sesión verificada: ${playGames.getProfile().gamerTag} (${playGames.getProfile().playerId}), ${playGames.getProfile().unlockedAchievementsCount} logros.`
                  : 'Inicia sesión con tu cuenta de Google Play para sincronizar en la nube, registrar tus logros y competir en marcadores.'}
              </p>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsOptionsOpen(false);
                  openPlayGames();
                }}
                className="w-full py-1.5 mat-emerald border-2 border-[#103824] text-white font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#103824] active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Abrir Google Play Games</span>
              </button>
            </div>

            {/* GitHub Data & Assets Manager */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#4c240c] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#8A4A16]" />
                  <span>Gestor de Datos (GitHub)</span>
                </span>
                <span className="text-[9px] mat-emerald border border-[#103824] text-white px-1.5 py-0.5 rounded-md font-mono font-bold">
                  Online
                </span>
              </div>
              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                Edita héroes, banners y probabilidades de gacha, o sube imágenes a{' '}
                <span className="text-[#2d1204] font-mono text-[10px] font-bold">tirianworld/CddGachaDatos</span>.
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsOptionsOpen(false);
                  setIsGitHubManagerOpen(true);
                }}
                className="w-full py-1.5 mat-wood-oak border-2 border-[#2A1407] text-[#F4E1C1] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Abrir Gestor de Datos & Assets</span>
              </button>
            </div>

            {/* Inventory Section */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#2d1204]">
                <Package className="w-4 h-4 text-[#7c3d13]" />
                <span>Mochila & Inventario</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsOptionsOpen(false);
                  navigateTo('inventory');
                }}
                className="w-26 h-7.5 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                title="Abrir Inventario"
              >
                <img
                  src="/assets/items/Inventary_Button.webp"
                  alt="Inventario"
                  className="w-full h-full object-contain drop-shadow-[0_2px_0_#160702]"
                />
              </button>
            </div>

            {/* Recompensas Diarias */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#2d1204] min-w-0">
                <Gift className="w-4 h-4 text-[#9a5410] shrink-0" />
                <div className="min-w-0">
                  <span className="block truncate">Recompensas Diarias</span>
                  <p className="text-[10px] font-semibold text-[#6e3e1b] leading-tight">
                    {dailyRewardAvailable
                      ? `Día ${dailyRewardDay} disponible · racha ${dailyRewardStreak}d`
                      : `Reclamado hoy · racha ${dailyRewardStreak}d`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsOptionsOpen(false);
                  setIsDailyRewardsOpen(true);
                }}
                className={`shrink-0 px-3 py-1 rounded-lg text-xs font-serif font-black cursor-pointer border-2 active:translate-y-0.5 ${
                  dailyRewardAvailable
                    ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[0_2px_0_#2A1407]'
                    : 'mat-wood-oak border-[#2A1407] text-[#F4E1C1] shadow-[0_2px_0_#160702]'
                }`}
              >
                {dailyRewardAvailable ? 'Reclamar' : 'Ver'}
              </button>
            </div>

            {/* Evento de Bienvenida */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#2d1204] min-w-0">
                <Star className="w-4 h-4 text-[#9a5410] shrink-0" />
                <div className="min-w-0">
                  <span className="block truncate">Evento de Bienvenida</span>
                  <p className="text-[10px] font-semibold text-[#6e3e1b] leading-tight">
                    {newPlayerEventFinished
                      ? 'Completado · héroe reclamado'
                      : `${newPlayerEventClaimedCount}/14 días · ${newPlayerEventClaimable} por reclamar · ${newPlayerEventDaysLeft}d`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOptionsOpen(false);
                  openNewPlayerEvent();
                }}
                className={`shrink-0 px-3 py-1 rounded-lg text-xs font-serif font-black cursor-pointer border-2 active:translate-y-0.5 ${
                  newPlayerEventClaimable > 0 && !newPlayerEventFinished
                    ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[0_2px_0_#2A1407]'
                    : 'mat-wood-oak border-[#2A1407] text-[#F4E1C1] shadow-[0_2px_0_#160702]'
                }`}
              >
                {newPlayerEventClaimable > 0 && !newPlayerEventFinished ? 'Reclamar' : 'Ver'}
              </button>
            </div>

            {/* Android / APK Section */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#4c240c] flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-[#7c3d13]" />
                  <span>Instalar en Android / APK</span>
                </span>
                {isInstalled ? (
                  <span className="px-2 py-0.5 mat-emerald border border-[#103824] text-white text-[10px] font-bold rounded-md">
                    Instalada
                  </span>
                ) : isInstallable ? (
                  <button
                    type="button"
                    onClick={install}
                    className="px-2.5 py-1 mat-brass border-2 border-[#2A1407] text-[#2B1204] text-xs font-serif font-black rounded-lg cursor-pointer flex items-center gap-1 shadow-[0_2px_0_#2A1407] active:translate-y-0.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Instalar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAndroidInfo(!showAndroidInfo)}
                    className="px-2.5 py-0.5 mat-wood-oak border-2 border-[#2A1407] text-[#F4E1C1] text-[10.5px] font-bold rounded-md cursor-pointer shadow-[0_2px_0_#160702]"
                  >
                    {showAndroidInfo ? 'Ocultar' : 'Guía APK'}
                  </button>
                )}
              </div>

              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-relaxed">
                Optimizado para pantalla y rendimiento de <strong>Xiaomi Redmi Note 14 Pro</strong>.
              </p>

              {showAndroidInfo && (
                <div className="p-2.5 bg-[#FFF9ED] border border-[#8A5A2B]/60 rounded-lg space-y-2 text-[10.5px] text-[#3f1d08]">
                  <div className="space-y-1">
                    <span className="font-black text-[#2d1204] block">
                      Opción 1: Instalar directo en Xiaomi
                    </span>
                    <p className="text-[#5a3114] text-[10px]">
                      Abre el enlace en <strong>Chrome</strong> o <strong>Mi Navegador</strong>, toca (⋮) y elige <strong>"Instalar aplicación"</strong>.
                    </p>
                  </div>

                  <div className="space-y-1 border-t border-[#8A5A2B]/30 pt-1.5">
                    <span className="font-black text-[#2d1204] block">
                      Opción 2: Generar archivo .APK
                    </span>
                    <a
                      href={`https://www.pwabuilder.com/?url=${encodeURIComponent(window.location.origin)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 mat-wood-oak border-2 border-[#2A1407] text-[#F4E1C1] rounded-lg text-[10.5px] font-bold shadow-[0_2px_0_#160702]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Descargar APK en PWABuilder
                    </a>
                  </div>

                  <div className="border-t border-[#8A5A2B]/30 pt-1.5 flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={window.location.origin}
                      className="flex-1 bg-[#F5E6C8] border border-[#8A5A2B]/60 rounded px-2 py-1 text-[10px] text-[#2d1204] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="px-2 py-1 mat-brass border border-[#2A1407] text-[#2B1204] rounded text-[10px] font-bold cursor-pointer"
                    >
                      {copiedLink ? '¡Copiado!' : 'Copiar'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Max level all owned heroes */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#4c240c] flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#9a5410]" />
                  <span>Entrenamiento Supremo</span>
                </span>
                <span className="text-[10px] text-[#2B1204] font-black mat-brass px-2 py-0.5 rounded-md border border-[#2A1407]">
                  Nivel 60
                </span>
              </div>
              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                Lleva a todos los héroes reclutados al nivel máximo y aplica las mejoras de estadísticas, sin consumir oro.
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('upgrade');
                  setHeroes((prev) =>
                    prev.map((hero) => {
                      const levelsToGain = Math.max(0, 60 - (hero.level ?? 1));
                      if (levelsToGain === 0) return hero;

                      let maxHp = hero.stats.maxHp;
                      let attack = hero.stats.attack;
                      let defense = hero.stats.defense;
                      let critRate = hero.stats.critRate;
                      let xpToNextLevel = hero.xpToNextLevel;

                      for (let level = 0; level < levelsToGain; level += 1) {
                        maxHp = Math.round(maxHp * 1.08);
                        attack = Math.round(attack * 1.08);
                        defense = Math.round(defense * 1.08);
                        critRate *= 1.08;
                        xpToNextLevel = Math.round(xpToNextLevel * 1.25);
                      }

                      return {
                        ...hero,
                        level: 60,
                        currentXp: 0,
                        xpToNextLevel,
                        stats: {
                          ...hero.stats,
                          hp: maxHp,
                          maxHp,
                          attack,
                          defense,
                          critRate,
                        },
                      };
                    })
                  );
                  setMaxLevelFeedback(true);
                  window.setTimeout(() => setMaxLevelFeedback(false), 2600);
                }}
                className="w-full py-1.5 mat-terracotta border-2 border-[#2A1407] text-white font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Crown className="w-3.5 h-3.5 text-[#FEF08A]" />
                <span>{maxLevelFeedback ? '¡Todos al nivel 60!' : 'Subir héroes al nivel máximo'}</span>
              </button>
            </div>

            {/* Completar Todas las Misiones Section */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#4c240c] flex items-center gap-1.5">
                  <CheckCheck className="w-4 h-4 text-[#1b7b58]" />
                  <span>Progreso de Misiones</span>
                </span>
                <span className="text-[10px] text-[#F4E1C1] font-bold mat-wood-dark px-2 py-0.5 rounded-md border border-[#2A1407]">
                  {questProgress.allMissionsCompleted
                    ? '100% Superadas'
                    : `${questProgress.completedMissions.length} Superadas`}
                </span>
              </div>
              <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                Desbloquea todos los capítulos y marca las misiones como superadas con 3 estrellas.
              </p>
              <button
                type="button"
                onClick={() => {
                  completeAllMissions();
                  setAllMissionsDoneFeedback(true);
                  setTimeout(() => setAllMissionsDoneFeedback(false), 2600);
                }}
                className="w-full py-1.5 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#103824]" />
                <span>
                  {allMissionsDoneFeedback
                    ? '¡Misiones Completadas (3★)!'
                    : questProgress.allMissionsCompleted
                    ? 'Misiones 100% (Reaplicar 3★)'
                    : 'Completar Todas las Misiones'}
                </span>
              </button>
            </div>

            {/* Reset Game Section */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#7F1D1D] flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar Partida</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="px-3 py-1 mat-crimson border-2 border-[#2A0B07] text-white text-xs font-serif font-black rounded-lg shadow-[0_2px_0_#2A0B07] cursor-pointer active:translate-y-0.5"
                >
                  Reiniciar
                </button>
              </div>
            </div>

            {showResetConfirm && (
              <div className="p-2.5 bg-[#FEE2E2] border-2 border-[#991B1B] rounded-lg space-y-2 text-center">
                <p className="text-[11px] font-bold text-[#7F1D1D]">
                  ¿Seguro? Esto restablecerá todos tus héroes, niveles y oro.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      setShowResetConfirm(false);
                      setIsOptionsOpen(false);
                    }}
                    className="flex-1 py-1 mat-crimson border-2 border-[#2A0B07] text-white font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A0B07] cursor-pointer"
                  >
                    Sí, Reiniciar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-1 mat-wood-oak border-2 border-[#2A1407] text-[#F4E1C1] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#160702] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Campo de Entrenamiento (combate de testeo) */}
            <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-2.5 text-left space-y-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/combat/maniqui_entrenamiento_thumb_v2.webp"
                  alt="Maniquí de Entrenamiento"
                  className="w-11 h-11 rounded-lg border-2 border-[#2A1407] bg-gradient-to-b from-[#3d2514] to-[#1e1007] object-contain shrink-0 shadow-sm"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#4c240c] whitespace-nowrap">
                      Campo de Entrenamiento
                    </span>
                    <span className="text-[10px] text-[#2B1204] font-black mat-brass px-2 py-0.5 rounded-md border border-[#2A1407] whitespace-nowrap">
                      Patio
                    </span>
                  </div>
                  <p className="text-[10.5px] font-semibold text-[#5a3114] leading-snug">
                    Patio de pruebas contra el maniquí de la Orden para medir daño y probar combinaciones.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setPendingMissionLaunch({ missionId: 'training_dummy', destination: 'combat', difficultyTier: 1 });
                  setIsOptionsOpen(false);
                  navigateTo('party');
                }}
                className="w-full py-1 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] cursor-pointer active:translate-y-0.5"
              >
                Entrar al Campo de Entrenamiento
              </button>
            </div>

            <div className="text-[10px] font-semibold text-[#7a4b24] text-center pt-1 pb-1">
              <p>Caldo de Dragón &bull; Crónicas de Icespear</p>
            </div>
          </div>

          {/* Close Button */}
          <div className="shrink-0 pt-2 border-t border-[#8A5A2B]/40">
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setIsOptionsOpen(false);
              }}
              className="w-full py-2 mat-emerald border-2 border-[#103824] text-white font-serif font-black text-xs rounded-lg shadow-[0_3px_0_#103824] active:translate-y-0.5 cursor-pointer"
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
