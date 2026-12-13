import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GameProvider, useGame } from './context/GameContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHeader } from './components/GameHeader';
import { GameFooter } from './components/GameFooter';
import { MenuCurtainOverlay, CurtainPhase } from './components/MenuCurtainOverlay';
import { getCurtainThemeForTab } from './data/curtainThemes';
import { SantuarioView } from './components/SantuarioView';
import { QuestView } from './components/QuestView';
import { PlayGamesAchievementBanner } from './components/PlayGamesAchievementBanner';
import { AppUpdateModal } from './components/AppUpdateModal';
import { TitleLoadingScreen } from './components/TitleLoadingScreen';
import { sound } from './services/soundService';
import { waitForCanvasMenuReady } from './utils/menuImageReadiness';
import { startBackgroundAssetWarmup } from './utils/assetPreloader';
import { Capacitor } from '@capacitor/core';
import { Users, Crown, Gamepad2 } from 'lucide-react';
import { socialService } from './services/socialService';
import { playGames } from './services/playGamesService';
import { lazyWithRetry } from './utils/lazyWithRetry';

// Lazy-loaded views and modals for much faster startup parse/boot time
const SanctumSummonSequence = lazyWithRetry(() =>
  import('./components/SanctumSummonSequence').then((m) => ({ default: m.SanctumSummonSequence }))
);
const HeroesView = lazyWithRetry(() =>
  import('./components/HeroesView').then((m) => ({ default: m.HeroesView }))
);
const GachaView = lazyWithRetry(() =>
  import('./components/GachaView').then((m) => ({ default: m.GachaView }))
);
const ShopView = lazyWithRetry(() =>
  import('./components/ShopView').then((m) => ({ default: m.ShopView }))
);
const ForgeView = lazyWithRetry(() =>
  import('./components/ForgeView').then((m) => ({ default: m.ForgeView }))
);
const GranjaInteriorView = lazyWithRetry(() =>
  import('./components/GranjaInteriorView').then((m) => ({ default: m.GranjaInteriorView }))
);
const TavernView = lazyWithRetry(() =>
  import('./components/TavernView').then((m) => ({ default: m.TavernView }))
);
const TavernKitchenView = lazyWithRetry(() =>
  import('./components/TavernKitchenView').then((m) => ({ default: m.TavernKitchenView }))
);
const TavernBarView = lazyWithRetry(() =>
  import('./components/TavernBarView').then((m) => ({ default: m.TavernBarView }))
);
const WorldMapView = lazyWithRetry(() =>
  import('./components/WorldMapView').then((m) => ({ default: m.WorldMapView }))
);
const PlanesView = lazyWithRetry(() =>
  import('./components/PlanesView').then((m) => ({ default: m.PlanesView }))
);
const CombatView = lazyWithRetry(() =>
  import('./components/CombatView').then((m) => ({ default: m.CombatView }))
);
const PatrolView = lazyWithRetry(() =>
  import('./components/PatrolView').then((m) => ({ default: m.PatrolView }))
);
const InventoryView = lazyWithRetry(() =>
  import('./components/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const AuctionHouseModal = lazyWithRetry(() =>
  import('./components/AuctionHouseModal').then((m) => ({ default: m.AuctionHouseModal }))
);
const OrderClanView = lazyWithRetry(() =>
  import('./components/OrderClanView').then((m) => ({ default: m.OrderClanView }))
);
const SocialHallView = lazyWithRetry(() =>
  import('./components/SocialHallView').then((m) => ({ default: m.SocialHallView }))
);
const MailboxView = lazyWithRetry(() =>
  import('./components/MailboxView').then((m) => ({ default: m.MailboxView }))
);
const StoryDialogueView = lazyWithRetry(() =>
  import('./components/StoryDialogueView').then((m) => ({ default: m.StoryDialogueView }))
);
const PartySelectionView = lazyWithRetry(() =>
  import('./components/PartySelectionView').then((m) => ({ default: m.PartySelectionView }))
);
const DrinkingContestView = lazyWithRetry(() =>
  import('./components/DrinkingContestView').then((m) => ({ default: m.DrinkingContestView }))
);
const DoorBreachView = lazyWithRetry(() =>
  import('./components/DoorBreachView').then((m) => ({ default: m.DoorBreachView }))
);
const PitArenaView = lazyWithRetry(() =>
  import('./components/PitArenaView').then((m) => ({ default: m.PitArenaView }))
);
const MailboxModal = lazyWithRetry(() =>
  import('./components/MailboxModal').then((m) => ({ default: m.MailboxModal }))
);
const DailyRewardsModal = lazyWithRetry(() =>
  import('./components/DailyRewardsModal').then((m) => ({ default: m.DailyRewardsModal }))
);
const NewPlayerEventModal = lazyWithRetry(() =>
  import('./components/NewPlayerEventModal').then((m) => ({ default: m.NewPlayerEventModal }))
);
const OptionsModal = lazyWithRetry(() =>
  import('./components/OptionsModal').then((m) => ({ default: m.OptionsModal }))
);
const PlayGamesModal = lazyWithRetry(() =>
  import('./components/PlayGamesModal').then((m) => ({ default: m.PlayGamesModal }))
);
const GitHubDataManagerModal = lazyWithRetry(() =>
  import('./components/GitHubDataManagerModal').then((m) => ({ default: m.GitHubDataManagerModal }))
);
const ItemSourceModal = lazyWithRetry(() =>
  import('./components/ItemSourceModal').then((m) => ({ default: m.ItemSourceModal }))
);

const BASE_WIDTH = 407;
const BASE_HEIGHT = 792;

const useResponsiveGameViewport = () => {
  const [viewport, setViewport] = useState({ width: BASE_WIDTH, height: BASE_HEIGHT, scale: 1 });

  useEffect(() => {
    const handleResize = () => {
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      if (vw <= 0 || vh <= 0) return;

      const scaleFit = Math.min(vw / BASE_WIDTH, vh / BASE_HEIGHT);
      const isNativeOrPortraitMobile = Capacitor.isNativePlatform() || vh > vw;

      if (isNativeOrPortraitMobile) {
        // Fill 100% of the physical screen with uniform scaling and no black bars
        setViewport({
          width: vw / scaleFit,
          height: vh / scaleFit,
          scale: scaleFit,
        });
      } else {
        setViewport({
          width: BASE_WIDTH,
          height: BASE_HEIGHT,
          scale: scaleFit,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, []);

  return viewport;
};

const GameContent: React.FC = () => {
  const {
    currentTab,
    goBack,
    isGitHubManagerOpen,
    setIsGitHubManagerOpen,
    isPlayGamesOpen,
    setIsPlayGamesOpen,
    selectedCombatMissionId,
    setSelectedCombatMissionId,
    navigateTo,
    previewSummonRarity,
    setPreviewSummonRarity,
    recentXpNotice,
    clearRecentXpNotice,
  } = useGame();
  const [showStudioIntro, setShowStudioIntro] = useState(true);
  const [isFadingStudioIntro, setIsFadingStudioIntro] = useState(false);
  const hasFinishedIntroRef = useRef(false);
  const studioIntroFadeTimerRef = useRef<number | null>(null);
  const studioIntroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [showTitleScreen, setShowTitleScreen] = useState(true);
  const [isClosingSummonPreview, setIsClosingSummonPreview] = useState(false);
  const previewCloseTimerRef = useRef<number | null>(null);

  const finishStudioIntro = useCallback(() => {
    if (hasFinishedIntroRef.current) return;
    hasFinishedIntroRef.current = true;
    setIsFadingStudioIntro(true);
    studioIntroFadeTimerRef.current = window.setTimeout(() => {
      studioIntroFadeTimerRef.current = null;
      setShowStudioIntro(false);
    }, 420);
  }, []);

  useEffect(() => {
    if (!showStudioIntro) return;
    const vid = studioIntroVideoRef.current;
    if (vid) {
      vid.currentTime = 0;
      vid.play().catch(() => {
        finishStudioIntro();
      });
    }

    // Sincronización exacta con la animación del logo de Sombrior (25 fps):
    // parpadeo inicial (0.16s), pupila izq (0.80s), pupila der (1.96s), centro (3.58s), parpadeo final (4.74s)
    const cues: Array<{ at: number; fired: boolean; run: () => void }> = [
      { at: 0.16, fired: false, run: () => sound.playSombriorBlinkClin(false) },
      { at: 0.8, fired: false, run: () => sound.playSombriorPupilShift('left') },
      { at: 1.96, fired: false, run: () => sound.playSombriorPupilShift('right') },
      { at: 3.58, fired: false, run: () => sound.playSombriorPupilShift('center') },
      { at: 4.74, fired: false, run: () => sound.playSombriorBlinkClin(true) },
    ];

    let rafId = 0;
    const tickAudioCues = () => {
      const v = studioIntroVideoRef.current;
      if (v && !v.paused && !v.ended) {
        const t = v.currentTime;
        for (const cue of cues) {
          if (!cue.fired && t >= cue.at) {
            cue.fired = true;
            cue.run();
          }
        }
        if (t >= 6.2) {
          finishStudioIntro();
          return;
        }
      }
      if (!hasFinishedIntroRef.current) {
        rafId = window.requestAnimationFrame(tickAudioCues);
      }
    };
    rafId = window.requestAnimationFrame(tickAudioCues);

    // El logo termina su animación sobre el segundo 5.8 y el resto del reel es pausa estática:
    // cerramos automáticamente con un fundido limpio al terminar la animación.
    const autoCloseTimer = window.setTimeout(() => {
      finishStudioIntro();
    }, 6400);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(autoCloseTimer);
    };
  }, [showStudioIntro, finishStudioIntro]);

  useEffect(() => {
    return () => {
      if (studioIntroFadeTimerRef.current !== null) {
        window.clearTimeout(studioIntroFadeTimerRef.current);
        studioIntroFadeTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (previewSummonRarity) {
      setIsClosingSummonPreview(false);
    }
    return () => {
      if (previewCloseTimerRef.current !== null) {
        window.clearTimeout(previewCloseTimerRef.current);
        previewCloseTimerRef.current = null;
      }
    };
  }, [previewSummonRarity]);

  const handleFinishSummonPreview = useCallback(() => {
    if (isClosingSummonPreview) return;
    setIsClosingSummonPreview(true);
    previewCloseTimerRef.current = window.setTimeout(() => {
      previewCloseTimerRef.current = null;
      setPreviewSummonRarity(null);
      setIsClosingSummonPreview(false);
    }, 260);
  }, [isClosingSummonPreview, setPreviewSummonRarity]);
  const { width: canvasWidth, height: canvasHeight, scale } = useResponsiveGameViewport();

  const canvasRef = useRef<HTMLDivElement>(null);
  const [displayedTab, setDisplayedTab] = useState<string>(currentTab);
  const displayedTabRef = useRef<string>(currentTab);
  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle');
  const [curtainTargetTab, setCurtainTargetTab] = useState<string>(currentTab);
  const [transitionKey, setTransitionKey] = useState(0);
  const [canvasThumping, setCanvasThumping] = useState(false);

  const curtainPhaseRef = useRef<CurtainPhase>('idle');
  const targetTabRef = useRef<string>(currentTab);
  const transitionIdRef = useRef(0);
  const pendingClearCombatMissionIdRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTrackedTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const sleepTracked = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const id = window.setTimeout(resolve, ms);
      timersRef.current.push(id);
    });
  }, []);

  const setPhase = useCallback((next: CurtainPhase) => {
    curtainPhaseRef.current = next;
    setCurtainPhase(next);
  }, []);

  useEffect(() => {
    const cancelWarmup = startBackgroundAssetWarmup();
    return () => {
      cancelWarmup();
      transitionIdRef.current++;
      clearTrackedTimers();
    };
  }, [clearTrackedTimers]);

  // Safety guard: battle music ("Blades of the Astral Gate") must ONLY play during combat
  useEffect(() => {
    const bgmAllowedTabs = new Set(['combat', 'story', 'drinking_contest', 'door_breach']);
    if (!bgmAllowedTabs.has(displayedTab)) {
      sound.stopBGM();
    }
  }, [displayedTab]);

  useEffect(() => {
    if (currentTab === displayedTabRef.current && curtainPhaseRef.current === 'idle') {
      targetTabRef.current = currentTab;
      return;
    }
    if (currentTab === targetTabRef.current && curtainPhaseRef.current !== 'idle') {
      return;
    }

    targetTabRef.current = currentTab;
    setCurtainTargetTab(currentTab);
    const myId = ++transitionIdRef.current;
    const isCancelled = () => transitionIdRef.current !== myId;

    clearTrackedTimers();
    setCanvasThumping(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const transitionStyle = getCurtainThemeForTab(currentTab).transitionStyle;
    const isQuestScroll = transitionStyle === 'quest_seal_scroll';
    const isMechanicalVault = transitionStyle === 'mechanical_vault';

    const closeDuration = prefersReduced ? 120 : isQuestScroll ? 240 : 260;
    const minClosedDuration = prefersReduced ? 80 : isQuestScroll ? 420 : isMechanicalVault ? 460 : 150;
    const openDuration = prefersReduced ? 140 : isQuestScroll ? 400 : isMechanicalVault ? 380 : 360;

    const runCurtainTransition = async () => {
      const alreadyClosed = curtainPhaseRef.current === 'closed';

      if (!alreadyClosed) {
        if (curtainPhaseRef.current === 'idle') {
          setTransitionKey((k) => k + 1);
        }
        setPhase('closing');
        if (transitionStyle === 'diagonal_slash') {
          sound.playSFX('airslash', { volume: 0.42, rate: 1.05 });
        } else if (transitionStyle === 'mechanical_vault') {
          sound.playSFX('metal', { volume: 0.3, rate: 0.84 });
        } else if (transitionStyle === 'astral_iris') {
          sound.playSFX('portal', { volume: 0.34, rate: 1.08 });
        } else if (transitionStyle === 'guild_banner_fan') {
          sound.playSFX('chime', { volume: 0.42, rate: 1.04 });
        } else if (transitionStyle === 'scroll_unfurl' || isQuestScroll) {
          sound.playSFX('draw', { volume: 0.42, rate: 0.96 });
          sound.playScrollSwipe('unroll');
        } else {
          sound.playSFX('curtain_close', { volume: 0.42, rate: 0.92 });
        }

        await sleepTracked(closeDuration);
        if (isCancelled()) return;

        setPhase('closed');

        if (isQuestScroll) {
          const stampDelay = prefersReduced ? 20 : 135;
          const stampTimer = window.setTimeout(() => {
            if (isCancelled()) return;
            sound.playWaxSealStamp();
            setCanvasThumping(true);
            const thumpEnd = window.setTimeout(() => {
              if (!isCancelled()) setCanvasThumping(false);
            }, 210);
            timersRef.current.push(thumpEnd);
          }, stampDelay);
          timersRef.current.push(stampTimer);
        } else {
          setCanvasThumping(true);
          const thumpEnd = window.setTimeout(() => {
            if (!isCancelled()) setCanvasThumping(false);
          }, 210);
          timersRef.current.push(thumpEnd);

          if (transitionStyle === 'drop_gate') {
            sound.playSFX('metal', { volume: 0.42, rate: 0.9 });
          } else if (transitionStyle === 'mechanical_vault') {
            sound.playSFX('thud', { volume: 0.42, rate: 0.94 });
            const lockTurnTimer = window.setTimeout(() => {
              if (!isCancelled()) {
                sound.playSFX('metal', { volume: 0.36, rate: 1.24 });
              }
            }, prefersReduced ? 20 : 110);
            timersRef.current.push(lockTurnTimer);
          } else if (transitionStyle === 'vault_doors') {
            sound.playSFX('thud', { volume: 0.38, rate: 1.06 });
          } else if (transitionStyle === 'diagonal_slash') {
            sound.playSFX('armor', { volume: 0.38, rate: 1.05 });
          } else if (transitionStyle === 'clamp_shutters') {
            sound.playSFX('curtain_clasp', { volume: 0.36, rate: 0.94 });
            sound.playSFX('potion', { volume: 0.24, rate: 1.1 });
          } else {
            sound.playSFX('curtain_clasp', { volume: 0.35, rate: 0.88 });
          }
        }
      }

      if (pendingClearCombatMissionIdRef.current) {
        pendingClearCombatMissionIdRef.current = false;
        setSelectedCombatMissionId(null);
      }
      displayedTabRef.current = targetTabRef.current;
      setDisplayedTab(targetTabRef.current);

      await Promise.all([
        sleepTracked(minClosedDuration),
        waitForCanvasMenuReady(canvasRef.current, isCancelled, { maxWaitMs: 3200 }),
      ]);
      if (isCancelled()) return;

      setPhase('opening');
      if (transitionStyle === 'astral_iris' || transitionStyle === 'guild_banner_fan') {
        sound.playSFX('sparkle', { volume: 0.42, rate: 1.18 });
      } else if (transitionStyle === 'drop_gate') {
        sound.playSFX('metal', { volume: 0.28, rate: 1.16 });
      } else if (transitionStyle === 'mechanical_vault') {
        sound.playSFX('metal', { volume: 0.34, rate: 1.06 });
        sound.playSFX('curtain_open', { volume: 0.36, rate: 1.08 });
      } else if (isQuestScroll) {
        sound.playSFX('draw', { volume: 0.44, rate: 1.18 });
        sound.playScrollSwipe('roll');
      } else {
        sound.playSFX('curtain_open', { volume: 0.45, rate: 1.04 });
      }

      await sleepTracked(openDuration);
      if (isCancelled()) return;

      setPhase('idle');
    };

    void runCurtainTransition();
  }, [currentTab, clearTrackedTimers, sleepTracked, setPhase, setSelectedCombatMissionId]);

  return (
    <div
      className={`fixed inset-0 w-full h-full flex items-center justify-center p-0 selection:bg-amber-600 selection:text-white font-sans overflow-hidden transition-colors duration-500 ${
        showTitleScreen ? 'bg-[#020611]' : 'bg-[#0a0402]'
      }`}
    >
      {/* Game Canvas Container - Fills 100% of mobile screens edge-to-edge */}
      <div
        id="game-canvas"
        ref={canvasRef}
        style={{
          width: canvasWidth,
          height: canvasHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="relative flex flex-col bg-[#1c0803] shadow-2xl overflow-hidden shrink-0 select-none"
      >
        <div className={`relative flex-1 flex flex-col w-full h-full overflow-hidden ${canvasThumping ? 'animate-curtain-canvas-thump' : ''}`}>
          {/* Full-Screen Background: Authentic Wood Cover, Shop, Inventory, Forge, Mailbox or Bar */}
          <img
            src={
              displayedTab === 'shop'
                ? '/assets/items/shop_board_quest_v17.webp'
                : displayedTab === 'inventory'
                ? '/src/assets/images/inventory_shelf_cabinet_bg_1795629994281.jpg'
                : displayedTab === 'mailbox'
                ? '/assets/backgrounds/mailbox_alcove_bg.webp'
                : displayedTab === 'bar'
                ? '/assets/backgrounds/barra_taverna.webp'
                : '/assets/items/heroes_screen_bg_v2.webp'
            }
            alt="Fondo"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full pointer-events-none select-none z-0 object-fill"
          />

          {/* Top Wood Header with Plaque, Spoke Wheel, Gold, Crystals & Mail - Hidden on full-screen combat, story, cooking, bar & minigame views */}
          {!['combat', 'story', 'cooking', 'bar', 'drinking_contest', 'door_breach', 'pits'].includes(displayedTab) && <GameHeader />}

          {/* Central Dynamic View Area */}
          <main className="relative flex-1 w-full overflow-hidden flex flex-col z-10 bg-transparent">
            {/* Botones rápidos flotantes (Jugadores + Play Games) visibles en todos los Santuarios y en el Mapa del Mundo */}
            {(displayedTab === 'santuario' || displayedTab === 'camp' || displayedTab === 'world') && (() => {
              const pendingSocialRequests = socialService.getState().incomingRequestIds.length;
              const pgProfile = playGames.getProfile();
              return (
                <div className="absolute top-3 left-3 z-30 flex flex-col items-center gap-2.5 pointer-events-auto">
                  <button
                    type="button"
                    data-santuario-social-btn="true"
                    onClick={() => {
                      sound.playSFX('chime');
                      navigateTo('social');
                    }}
                    className="group flex items-center justify-center cursor-pointer hover:scale-106 active:scale-95 transition-transform focus-visible:outline-none"
                    title="Salón de Aventureros (Amigos, Jugadores y Top)"
                    aria-label="Salón de Aventureros"
                  >
                    <div className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full border-[3px] border-[#2A1407] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400e] p-[3.5px] shadow-[0_4px_0_rgba(28,8,3,0.65),0_8px_16px_rgba(0,0,0,0.55)]">
                      <div className="w-full h-full rounded-full border-[2px] border-[#2A1407] bg-gradient-to-b from-[#1e40af] via-[#1d4ed8] to-[#0f172a] flex items-center justify-center relative overflow-hidden shadow-[inset_0_2px_4px_rgba(255,255,255,0.28)]">
                        <div className="absolute -top-2 inset-x-1 h-5 rounded-full bg-white/18 blur-[1px] pointer-events-none" />
                        <Users className="w-6 h-6 text-[#FEF3C7] drop-shadow-[0_2px_0_#140702]" />
                        <Crown className="w-3 h-3 text-[#FACC15] absolute top-1 right-1.5 drop-shadow-[0_1px_0_#140702]" />
                      </div>
                      {pendingSocialRequests > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#dc2626] border-2 border-[#2A1407] text-white font-mono font-black text-[10px] flex items-center justify-center shadow-[0_2px_0_#160702] animate-bounce">
                          {pendingSocialRequests}
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    data-santuario-playgames-btn="true"
                    onClick={() => {
                      sound.playSFX('chime');
                      setIsPlayGamesOpen(true);
                    }}
                    className="group flex items-center justify-center cursor-pointer hover:scale-106 active:scale-95 transition-transform focus-visible:outline-none"
                    title={pgProfile.isSignedIn ? `Google Play Games (${pgProfile.gamerTag})` : 'Google Play Games'}
                    aria-label="Google Play Games"
                  >
                    <div className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full border-[3px] border-[#2A1407] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400e] p-[3.5px] shadow-[0_4px_0_rgba(28,8,3,0.65),0_8px_16px_rgba(0,0,0,0.55)]">
                      <div className="w-full h-full rounded-full border-[2px] border-[#2A1407] bg-gradient-to-b from-[#10b981] via-[#059669] to-[#064e3b] flex items-center justify-center relative overflow-hidden shadow-[inset_0_2px_4px_rgba(255,255,255,0.28)]">
                        <div className="absolute -top-2 inset-x-1 h-5 rounded-full bg-white/18 blur-[1px] pointer-events-none" />
                        <Gamepad2 className="w-6 h-6 text-[#FEF3C7] drop-shadow-[0_2px_0_#140702]" />
                      </div>
                      {pgProfile.isSignedIn && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#34d399] border-2 border-[#2A1407] shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                          title="Conectado a Google Play Games"
                        />
                      )}
                    </div>
                  </button>
                </div>
              );
            })()}
            <Suspense fallback={<div data-curtain-suspense-pending="true" className="w-full h-full" />}>
              {(displayedTab === 'santuario' || displayedTab === 'camp') && <SantuarioView />}
              {displayedTab === 'quest' && <QuestView />}
              {displayedTab === 'heroes' && <HeroesView />}
              {(displayedTab === 'draw' || displayedTab === 'gacha') && <GachaView />}
              {displayedTab === 'shop' && <ShopView />}
              {displayedTab === 'forge' && <ForgeView />}
              {displayedTab === 'farm' && <GranjaInteriorView />}
              {displayedTab === 'tavern' && <TavernView />}
              {displayedTab === 'cooking' && <TavernKitchenView onClose={() => goBack()} />}
              {displayedTab === 'bar' && <TavernBarView onClose={() => goBack()} />}
              {displayedTab === 'world' && <WorldMapView />}
              {displayedTab === 'planes' && <PlanesView />}
              {displayedTab === 'combat' && <CombatView />}
              {displayedTab === 'patrol' && <PatrolView />}
              {displayedTab === 'inventory' && <InventoryView />}
              {displayedTab === 'auction' && <AuctionHouseModal isOpen={true} onClose={() => goBack()} />}
              {(displayedTab === 'order' || displayedTab === 'clan') && <OrderClanView />}
              {(displayedTab === 'social' || displayedTab === 'friends') && <SocialHallView />}
              {displayedTab === 'mailbox' && <MailboxView />}
              {displayedTab === 'party' && <PartySelectionView onClose={() => goBack()} />}
              {displayedTab === 'drinking_contest' && <DrinkingContestView />}
              {displayedTab === 'door_breach' && <DoorBreachView />}
              {displayedTab === 'pits' && <PitArenaView />}
              {displayedTab === 'story' && (
                <StoryDialogueView
                  onFinish={() => {
                    const fromKitchen = selectedCombatMissionId === 'cocina_paco';
                    const fromKitchenMonsters = selectedCombatMissionId === 'cocina_monstruos';
                    const fromForge = selectedCombatMissionId === 'forja_goryn';
                    const fromBotica = selectedCombatMissionId === 'botica_raxxar';
                    const fromOrderHq = selectedCombatMissionId === 'sede_nala';
                    pendingClearCombatMissionIdRef.current = true;
                    if (fromOrderHq) {
                      goBack();
                      return;
                    }
                    if (fromForge || fromBotica) {
                      goBack();
                      return;
                    }
                    if (fromKitchen || fromKitchenMonsters) {
                      goBack();
                      return;
                    }
                    navigateTo('quest');
                  }}
                  onLaunchCombat={() => {
                    navigateTo('combat');
                  }}
                />
              )}
              {!['santuario', 'camp', 'quest', 'heroes', 'draw', 'gacha', 'shop', 'forge', 'farm', 'tavern', 'cooking', 'bar', 'world', 'planes', 'combat', 'patrol', 'inventory', 'auction', 'order', 'clan', 'social', 'friends', 'mailbox', 'story', 'party', 'drinking_contest', 'door_breach', 'pits'].includes(displayedTab) && (
                <QuestView />
              )}
            </Suspense>
          </main>

          {/* Bottom Wood Footer Bar with 6 Circular Emblems - Hidden on full-screen immersion views (including party & minigames) */}
          {!['combat', 'forge', 'farm', 'auction', 'order', 'clan', 'social', 'friends', 'mailbox', 'story', 'cooking', 'bar', 'party', 'drinking_contest', 'door_breach', 'pits'].includes(displayedTab) && <GameFooter />}

          {/* Global Modals */}
          <Suspense fallback={null}>
            <DailyRewardsModal autoOpenEnabled={!showTitleScreen} />
            <NewPlayerEventModal />
            <OptionsModal />
            {isPlayGamesOpen && (
              <PlayGamesModal
                isOpen={isPlayGamesOpen}
                onClose={() => setIsPlayGamesOpen(false)}
              />
            )}
            {isGitHubManagerOpen && (
              <GitHubDataManagerModal
                isOpen={isGitHubManagerOpen}
                onClose={() => setIsGitHubManagerOpen(false)}
              />
            )}
            <ItemSourceModal />
          </Suspense>
          <PlayGamesAchievementBanner />
          {recentXpNotice && (
            <div
              onClick={clearRecentXpNotice}
              className="absolute top-12 left-1/2 -translate-x-1/2 z-[125] w-[min(92%,340px)] cursor-pointer animate-in fade-in slide-in-from-top-2 duration-200"
            >
              <div className="mat-wood-dark border-2 border-[#E5A93B] rounded-xl px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.75)] flex flex-col items-center text-center gap-1">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-200">
                  <span>✨ {recentXpNotice.label}</span>
                  <span className="text-sky-300 font-mono">+{recentXpNotice.xpGained.toLocaleString()} XP</span>
                </div>
                {recentXpNotice.results.some((r) => r.leveledUp) ? (
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {recentXpNotice.results
                      .filter((r) => r.leveledUp)
                      .map((r) => (
                        <span
                          key={r.heroId}
                          className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/80 text-[10px] font-black text-yellow-200"
                        >
                          ★ {r.heroName}: Nv.{r.previousLevel} → Nv.{r.newLevel}
                        </span>
                      ))}
                  </div>
                ) : (
                  <span className="text-[10px] text-stone-300 font-semibold">
                    {recentXpNotice.results.map((r) => `${r.heroName} (Nv.${r.newLevel})`).slice(0, 4).join(' · ')}
                  </span>
                )}
              </div>
            </div>
          )}
          <AppUpdateModal />
        </div>

        {/* Theatrical Fabric Curtain Loading Transition */}
        <MenuCurtainOverlay
          phase={curtainPhase}
          targetTab={curtainTargetTab}
          transitionKey={transitionKey}
        />

        {/* Dragon Broth: Shattered Timelines Initial Title & Loading Screen */}
        {showTitleScreen && (
          <TitleLoadingScreen onEnterGame={() => setShowTitleScreen(false)} />
        )}

        {/* Intro de estudio (Logo Sombrior Reel) automática antes de la pantalla de título */}
        {showStudioIntro && (
          <div
            className={`absolute inset-0 z-[300] bg-black flex items-center justify-center overflow-hidden select-none transition-opacity duration-[420ms] ${
              isFadingStudioIntro ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <video
              ref={studioIntroVideoRef}
              src="/assets/videos/sombrior_intro.mp4"
              autoPlay
              muted
              playsInline
              preload="auto"
              onTimeUpdate={(e) => {
                if (e.currentTarget.currentTime >= 6.2) {
                  finishStudioIntro();
                }
              }}
              onEnded={finishStudioIntro}
              onError={finishStudioIntro}
              className="w-full h-full object-cover pointer-events-none"
            />
          </div>
        )}

        {/* Vista previa aislada de tirada desde Opciones (sin alterar inventario, héroes ni recursos) */}
        {previewSummonRarity &&
          createPortal(
            <div
              className={`absolute inset-0 z-[140] bg-[#020a0c] overflow-hidden text-white select-none transition-opacity duration-300 ${
                isClosingSummonPreview ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
              <Suspense fallback={null}>
                <SanctumSummonSequence
                  key={`preview_${previewSummonRarity}`}
                  rarity={previewSummonRarity}
                  pullLabel={`Vista previa · Grado ${previewSummonRarity}`}
                  skipLabel="Toca para cerrar"
                  onComplete={handleFinishSummonPreview}
                  onSkip={() => {
                    sound.playSFX('click');
                    handleFinishSummonPreview();
                  }}
                />
              </Suspense>
            </div>,
            canvasRef.current || document.getElementById('game-canvas') || document.body
          )}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <GameContent />
      </GameProvider>
    </ErrorBoundary>
  );
}
