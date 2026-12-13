import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { clanService } from '../services/clanService';
import { realtime } from '../services/realtimeService';
import { playGames } from '../services/playGamesService';
import { ClanData, ClanPerk, GitHubSyncStatus } from '../types/clan';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Crown,
  Loader2,
  LogOut,
  Palette,
  PlusCircle,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import { OrderEmblem } from './OrderEmblem';
import { DEFAULT_EMBLEM, decodeEmblem, encodeEmblem, PALETTES, SHAPES, SYMBOLS } from '../utils/orderEmblems';
import type { EmblemSelection } from '../utils/orderEmblems';
import { safeStorage } from '../utils/storage';
import {
  ORDER_HQ_INTRO_MISSION_ID,
  ORDER_HQ_INTRO_SEEN_KEY,
  ORDER_HQ_TUTORIAL_DONE_KEY,
  ORDER_HQ_TUTORIAL_FINAL,
  ORDER_HQ_TUTORIAL_STEPS,
} from '../data/orderHqIntroData';

const ORDER_COST = 10000;
const MAX_MEMBERS = 30;

const ROLE_TEXT_TONE: Record<string, string> = {
  'Gran Maestre': 'text-[#8c3b07]',
  Comandante: 'text-[#6d2875]',
  Paladín: 'text-[#1b4f8c]',
  Iniciado: 'text-[#6e3e1b]',
};

const renderPerkIcon = (perkId: string) => {
  switch (perkId) {
    case 'perk_gold':
      return (
        <img
          src="/assets/items/moneda_de_moonhaven.webp"
          alt="Oro"
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-7 h-7 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        />
      );
    case 'perk_xp':
      return (
        <img
          src="/src/assets/images/order_perk_astral.webp"
          alt="Sabiduría Astral"
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-8 h-8 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        />
      );
    case 'perk_attack':
      return (
        <img
          src="/src/assets/images/order_perk_escarcha.webp"
          alt="Temple de Escarcha"
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-8 h-8 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        />
      );
    case 'perk_defense':
      return (
        <img
          src="/src/assets/images/order_tab_hermandad.webp"
          alt="Bastión"
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-8 h-8 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        />
      );
    case 'perk_astral':
    default:
      return (
        <img
          src="/src/assets/images/order_tab_bendiciones.webp"
          alt="Bendición"
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-8 h-8 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        />
      );
  }
};

const renderActivityIcon = (type: string) => {
  switch (type) {
    case 'achievement':
      return (
        <img
          src="/src/assets/images/order_tab_ranking.webp"
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-4 h-4 object-contain shrink-0 mt-0.5"
        />
      );
    case 'donation':
      return (
        <img
          src="/assets/items/moneda_de_moonhaven.webp"
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-3.5 h-3.5 object-contain shrink-0 mt-0.5"
        />
      );
    case 'join':
    default:
      return (
        <img
          src="/src/assets/images/order_tab_hermandad.webp"
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-4 h-4 object-contain shrink-0 mt-0.5"
        />
      );
  }
};

const EmeraldOrnament: React.FC = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[#f0d07a]/55"
  />
);

const BrassOrnament: React.FC = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[#fff3cc]/45"
  />
);

const MissionCardFrame: React.FC = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/70 z-0"
    />
    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
  </>
);

type TabKey = 'members' | 'perks' | 'leaderboard' | 'explore';

export const OrderClanView: React.FC = () => {
  const { gold, addGold, navigateTo, setSelectedCombatMissionId } = useGame();

  const [clan, setClan] = useState<ClanData | null>(clanService.getCurrentClan());
  const [allClans, setAllClans] = useState<ClanData[]>(clanService.getAllClans());
  const [syncState, setSyncState] = useState<GitHubSyncStatus>(clanService.getSyncStatus());
  const [activeTab, setActiveTab] = useState<TabKey>('members');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const [playProfile, setPlayProfile] = useState(playGames.getProfile());

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newClanName, setNewClanName] = useState('');
  const [newClanTag, setNewClanTag] = useState('');
  const [newClanMotto, setNewClanMotto] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [pendingJoinId, setPendingJoinId] = useState<string | null>(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [showEmblemPicker, setShowEmblemPicker] = useState(false);
  const [emblemTarget, setEmblemTarget] = useState<'clan' | 'new'>('clan');
  const [draftEmblem, setDraftEmblem] = useState<EmblemSelection>(DEFAULT_EMBLEM);
  const [newClanEmblem, setNewClanEmblem] = useState<EmblemSelection>(DEFAULT_EMBLEM);

  // Tutorial de la Sede: aparece la primera vez, justo después de la cinemática de Nala.
  const [hqTutorialStep, setHqTutorialStep] = useState<number>(() => {
    const introSeen = safeStorage.getItem(ORDER_HQ_INTRO_SEEN_KEY) === 'seen';
    const tutorialDone = safeStorage.getItem(ORDER_HQ_TUTORIAL_DONE_KEY) === 'done';
    return introSeen && !tutorialDone ? 0 : -1;
  });
  const hqIntroLaunched = useRef(false);
  const [hqTypedText, setHqTypedText] = useState('');

  useEffect(() => {
    const unsubscribeClan = clanService.subscribe((updated) => {
      setClan(updated);
      setAllClans(clanService.getAllClans());
    });
    const unsubscribeProfile = playGames.subscribeToProfile((profile) => setPlayProfile(profile));
    const unsubscribeSync = clanService.subscribeSync((status) => setSyncState(status));

    return () => {
      unsubscribeClan();
      unsubscribeProfile();
      unsubscribeSync();
    };
  }, []);

  // La sede se recarga sola: al abrirla y cada vez que se vuelve a la pestaña.
  useEffect(() => {
    const refresh = () => {
      void clanService.refreshFromCloud();
    };
    refresh();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Primera visita a la sede: Nala presenta el mundo posterior al conjuro (una sola vez).
  useEffect(() => {
    if (hqIntroLaunched.current) return;
    if (safeStorage.getItem(ORDER_HQ_INTRO_SEEN_KEY) === 'seen') return;
    hqIntroLaunched.current = true;
    safeStorage.setItem(ORDER_HQ_INTRO_SEEN_KEY, 'seen');
    setSelectedCombatMissionId(ORDER_HQ_INTRO_MISSION_ID);
    navigateTo('story');
  }, [navigateTo, setSelectedCombatMissionId]);

  const finishHqTutorial = () => {
    safeStorage.setItem(ORDER_HQ_TUTORIAL_DONE_KEY, 'done');
    setHqTutorialStep(-1);
  };

  // La cinemática de Nala escribe su línea letra a letra, como las misiones.
  const hqTutorialIsFinal = hqTutorialStep >= ORDER_HQ_TUTORIAL_STEPS.length;
  const hqTutorialFullText =
    hqTutorialStep < 0
      ? ''
      : hqTutorialIsFinal
      ? ORDER_HQ_TUTORIAL_FINAL.text
      : ORDER_HQ_TUTORIAL_STEPS[hqTutorialStep].text;

  useEffect(() => {
    if (hqTutorialStep < 0) {
      setHqTypedText('');
      return;
    }
    setHqTypedText('');
    let index = 0;
    const timer = setInterval(() => {
      index += 2;
      setHqTypedText(hqTutorialFullText.slice(0, index));
      if (index >= hqTutorialFullText.length) clearInterval(timer);
    }, 18);
    return () => clearInterval(timer);
  }, [hqTutorialStep, hqTutorialFullText]);

  const completeHqTyping = () => {
    if (hqTypedText.length < hqTutorialFullText.length) setHqTypedText(hqTutorialFullText);
  };

  // Los cambios de otros jugadores llegan por el canal en tiempo real, sin recargar.
  useEffect(() => realtime.subscribe('orders', () => {
    void clanService.refreshFromCloud();
  }), []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const rankedOrders = useMemo(
    () =>
      [...allClans].sort(
        (a, b) => b.trophies - a.trophies || b.totalPower - a.totalPower || a.name.localeCompare(b.name)
      ),
    [allClans]
  );

  const syncStatus = syncState.lastSyncStatus;
  const syncTone =
    syncStatus === 'error'
      ? 'text-[#991b1b]'
      : syncStatus === 'local'
      ? 'text-[#8c4b07]'
      : syncStatus === 'syncing'
      ? 'text-[#1d4ed8]'
      : 'text-[#15693b]';

  const syncLabel =
    syncStatus === 'success'
      ? syncState.source === 'local'
        ? 'En servidor'
        : 'En GitHub'
      : syncStatus === 'local'
      ? 'En servidor'
      : syncStatus === 'error'
      ? 'Sin conexión'
      : syncStatus === 'syncing'
      ? 'Guardando…'
      : 'Sin sincronizar';

  const handleManualSync = async () => {
    if (syncStatus === 'syncing') return;
    sound.playSFX('click');
    const res = await clanService.syncWithGitHub();
    if (!res.success) {
      setStatusMessage({ type: 'error', text: res.message });
      return;
    }
    setStatusMessage({
      type: res.synced ? 'success' : 'info',
      text: res.message,
    });
  };

  const openEmblemPicker = (target: 'clan' | 'new') => {
    sound.playSFX('click');
    setEmblemTarget(target);
    setDraftEmblem(target === 'new' ? newClanEmblem : decodeEmblem(clan?.emblem));
    setShowEmblemPicker(true);
  };

  const handleApplyEmblem = () => {
    if (emblemTarget === 'new') {
      setNewClanEmblem(draftEmblem);
      setShowEmblemPicker(false);
      sound.playSFX('click');
      return;
    }
    if (!clan) return;
    clanService.updateEmblem(encodeEmblem(draftEmblem));
    sound.playSFX('upgrade');
    setShowEmblemPicker(false);
    setStatusMessage({ type: 'success', text: 'Emblema actualizado. Se está guardando en la sede.' });
  };

  const handleDonate = (amount: number) => {
    if (gold < amount) {
      sound.playSFX('hurt');
      setStatusMessage({
        type: 'error',
        text: `Oro insuficiente. Necesitas ${amount.toLocaleString()} Oro para donar.`,
      });
      return;
    }

    addGold(-amount);
    const res = clanService.donateGold(amount);
    if (res.success) {
      launchConfetti();
      playGames.updateProgress('ach_wealthy', gold);
      setStatusMessage({
        type: 'success',
        text: `Donación completada: +${res.earnedClanXp} XP para la Orden y +${res.earnedPlayGamesXp} XP de Play Games.`,
      });
    }
  };

  const handleUpgradePerk = (perk: ClanPerk) => {
    if (gold < perk.upgradeCostGold) {
      sound.playSFX('hurt');
      setStatusMessage({
        type: 'error',
        text: `Oro insuficiente. Se requieren ${perk.upgradeCostGold.toLocaleString()} Oro para elevar esta bendición.`,
      });
      return;
    }

    addGold(-perk.upgradeCostGold);
    const ok = clanService.upgradePerk(perk.id);
    if (ok) {
      launchConfetti();
      setStatusMessage({
        type: 'success',
        text: `Bendición mejorada a nivel ${perk.level + 1}. Toda la Orden recibe ${perk.bonusText}.`,
      });
    }
  };

  const validateCreateForm = (): string | null => {
    const name = newClanName.trim();
    const tag = newClanTag.trim().toUpperCase();

    if (name.length < 3) return 'El nombre de la Orden debe tener al menos 3 caracteres.';
    if (name.length > 24) return 'El nombre de la Orden no puede superar los 24 caracteres.';
    if (!/^[A-Z0-9]{3,5}$/.test(tag)) return 'La etiqueta debe tener entre 3 y 5 letras o números.';
    if (allClans.some((c) => c.tag.toUpperCase() === tag)) {
      return `La etiqueta [${tag}] ya está registrada por otra Orden.`;
    }
    return null;
  };

  const openCreateModal = () => {
    sound.playSFX('click');
    setCreateError(null);
    setShowCreateModal(true);
  };

  const handleCreateClanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateCreateForm();
    if (validationError) {
      sound.playSFX('hurt');
      setCreateError(validationError);
      return;
    }
    if (gold < ORDER_COST) {
      sound.playSFX('hurt');
      setCreateError(`Fundar una Orden requiere ${ORDER_COST.toLocaleString()} Oro.`);
      return;
    }

    setIsCreating(true);
    addGold(-ORDER_COST);
    const created = clanService.createClan(
      newClanName.trim(),
      newClanTag.trim().toUpperCase(),
      newClanMotto.trim(),
      encodeEmblem(newClanEmblem)
    );
    setIsCreating(false);
    setShowCreateModal(false);
    setNewClanName('');
    setNewClanTag('');
    setNewClanMotto('');
    setActiveTab('members');
    launchConfetti();
    setStatusMessage({
      type: 'success',
      text: `La Orden "${created.name}" [${created.tag}] ha sido fundada en la Sede de las Cumbres y se está guardando en GitHub.`,
    });
  };

  const handleJoinOrder = async (order: ClanData) => {
    if (pendingJoinId) return;
    setPendingJoinId(order.id);
    sound.playSFX('click');
    const ok = await clanService.joinClan(order.id);
    setPendingJoinId(null);
    if (ok) {
      setActiveTab('members');
      setStatusMessage({
        type: 'success',
        text: `Te has unido a ${order.name} [${order.tag}]. Tu plaza queda registrada en la sede.`,
      });
    } else {
      setStatusMessage({ type: 'error', text: 'No se pudo unir a la Orden seleccionada.' });
    }
  };

  const handleLeaveOrder = async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    const leftName = clan?.name;
    await clanService.leaveClan();
    setIsLeaving(false);
    setShowLeaveConfirm(false);
    setActiveTab('explore');
    setStatusMessage({ type: 'info', text: `Has abandonado ${leftName || 'la Orden'}.` });
  };

  const tabs: { key: TabKey; label: string; iconSrc: string; count?: number }[] = [
    { key: 'members', label: 'Hermandad', iconSrc: '/src/assets/images/order_tab_hermandad.webp', count: clan?.members.length },
    { key: 'perks', label: 'Bendiciones', iconSrc: '/src/assets/images/order_tab_bendiciones.webp', count: clan?.perks.length },
    { key: 'leaderboard', label: 'Ranking', iconSrc: '/src/assets/images/order_tab_ranking.webp', count: allClans.length },
    { key: 'explore', label: 'Órdenes', iconSrc: '/src/assets/images/order_tab_ordenes.webp' },
  ];

  const xpProgress = clan ? Math.min(100, (clan.xp / Math.max(1, clan.xpToNextLevel)) * 100) : 0;

  return (
    <div className="relative w-full h-full flex flex-col justify-start bg-transparent p-1.5 sm:p-2 pb-1.5 space-y-1.5 select-none overflow-hidden text-[#2d1204]">
      {/* 1. BARRA DE PESTAÑAS CON PLACAS PLANAS CARTOONY (latón activo / roble oscuro inactivo) */}
      <div
        className={`relative w-full h-[68px] sm:h-[74px] shrink-0 flex items-center justify-center px-4 sm:px-5 py-2 ${
          hqTutorialStep >= 0 && hqTutorialStep < ORDER_HQ_TUTORIAL_STEPS.length ? 'z-[45]' : 'z-20'
        }`}
      >
        <img
          src="/assets/items/heroes_top_ledger_panel.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
        />

        <div className="relative z-10 grid grid-cols-4 gap-1 sm:gap-1.5 w-full h-[42px] sm:h-[45px] items-center">
          {tabs.map(({ key, label, iconSrc, count }) => {
            const isActive = activeTab === key;
            const isTutorialTarget =
              hqTutorialStep >= 0 &&
              hqTutorialStep < ORDER_HQ_TUTORIAL_STEPS.length &&
              ORDER_HQ_TUTORIAL_STEPS[hqTutorialStep].tab === key;

            return (
              <button
                key={key}
                type="button"
                data-order-tab={key}
                aria-pressed={isActive}
                onClick={() => {
                  sound.playSFX('click');
                  setActiveTab(key);
                  if (isTutorialTarget) {
                    setHqTutorialStep((prev) => prev + 1);
                  }
                }}
                className={`relative h-full w-full min-w-0 px-1 rounded-[7px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] group ${
                  isActive
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                    : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                } ${isTutorialTarget ? 'ring-2 ring-[#F5C542]' : ''}`}
              >
                <div className="flex items-center justify-center gap-1 leading-none">
                  <img
                    src={iconSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-[18px] h-[18px] sm:w-5 sm:h-5 object-contain shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-105"
                  />
                  {count !== undefined && (
                    <span
                      className={`text-[9px] font-mono tabular-nums font-black leading-none ${
                        isActive ? 'text-[#240F04]' : 'text-[#FEF3C7] [text-shadow:0_1px_0_#160702]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[7.5px] sm:text-[8.5px] font-serif uppercase tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
                    isActive
                      ? 'font-black text-[#240F04]'
                      : 'font-bold text-[#FDE68A] [text-shadow:0_1px_0_#160702]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. AVISO DE ESTADO SOBRE MARCO DE MADERA */}
      {statusMessage && (
        <div
          className={`mx-2 mt-1 px-2.5 py-1.5 text-xs flex items-start justify-between gap-2 rounded-lg border-2 shrink-0 shadow-[0_2px_0_#160702] ${
            statusMessage.type === 'success'
              ? 'mat-emerald text-white border-[#103824]'
              : statusMessage.type === 'info'
              ? 'mat-wood-oak text-[#F4E1C1] border-[#E5A93B]'
              : 'mat-crimson text-white border-[#2A0B07]'
          }`}
        >
          <div className="flex items-start gap-1.5 min-w-0">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399] shrink-0 mt-0.5" />
            ) : statusMessage.type === 'info' ? (
              <Shield className="w-3.5 h-3.5 text-[#60a5fa] shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-[#fb7185] shrink-0 mt-0.5" />
            )}
            <span className="leading-tight text-[10.5px] font-medium">{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Cerrar aviso"
            className="text-white/70 hover:text-white cursor-pointer p-0.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3. PANEL PRINCIPAL DE MADERA Y PERGAMINO ENVEJECIDO (estilo HeroesView) */}
      <div className="relative z-10 flex-1 min-h-0 w-full overflow-hidden">
        <div className="relative w-full h-full overflow-hidden">
          <img
            src="/assets/items/heroes_ledger_panel_v2.webp"
            alt="Libro de la Orden"
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
          />

          {/* Ventana de pergamino enmascarada dentro del marco tallado */}
          <div className="absolute inset-x-[8.8%] inset-y-[8.6%] z-10 overflow-hidden">
            <ForgeMaskedSlider className="w-full h-full" contentClassName="px-1.5 py-1.5 space-y-2.5">
              {/* ESTADO VACÍO SIN ORDEN */}
              {!clan && (activeTab === 'members' || activeTab === 'perks') && (
                <div className="relative text-center py-7 px-3.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-3.5">
                  <MissionCardFrame />
                  <div className="relative z-10 w-14 h-14 rounded-lg border-2 border-[#E5A93B] mat-wood-dark shadow-[0_3px_0_#160702] flex items-center justify-center mx-auto">
                    <img
                      src="/src/assets/images/order_tab_hermandad.webp"
                      alt="Hermandad"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-10 h-10 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                    />
                  </div>
                  <div className="relative z-10 space-y-1">
                    <h3 className="font-serif font-black text-[14px] text-[#2d1204]">
                      No perteneces a ninguna Orden
                    </h3>
                    <p className="text-[11px] font-medium text-[#5a3114] max-w-xs mx-auto leading-relaxed">
                      Funda tu propia hermandad en la Sede de Icespear o únete a una de las Órdenes registradas en la red.
                    </p>
                  </div>
                  <div className="relative z-10 flex flex-col gap-2 pt-1 max-w-[240px] mx-auto">
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="relative w-full h-[36px] rounded-lg border-2 border-[#103824] mat-emerald shadow-[0_3px_0_#103824] flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                    >
                      <EmeraldOrnament />
                      <img
                        src="/src/assets/images/order_tab_hermandad.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="relative z-10 w-4 h-4 object-contain"
                      />
                      <span className="relative z-10 font-serif font-black text-[11px] text-white whitespace-nowrap shrink-0">
                        Fundar Orden ({ORDER_COST.toLocaleString()} Oro)
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setActiveTab('explore');
                      }}
                      className="relative w-full h-[34px] rounded-lg border-2 border-[#2A1407] mat-brass shadow-[0_2px_0_#2A1407] flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 active:translate-y-0.5 transition-all"
                    >
                      <BrassOrnament />
                      <img
                        src="/src/assets/images/order_tab_ordenes.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="relative z-10 w-4 h-4 object-contain"
                      />
                      <span className="relative z-10 font-serif font-black text-[11px] text-[#2b1003] whitespace-nowrap shrink-0">
                        Explorar Órdenes
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* PESTAÑA 1: HERMANDAD */}
              {activeTab === 'members' && clan && (
                <div className="space-y-2.5">
                  {/* Ficha de la Orden con blasón personalizable, trofeos y progreso */}
                  <div className="relative p-3 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center gap-2.5">
                    <MissionCardFrame />
                    <button
                      type="button"
                      onClick={() => openEmblemPicker('clan')}
                      title="Personalizar el emblema de la Orden"
                      className="relative z-10 w-12 h-12 rounded-lg border-2 border-[#E5A93B] mat-wood-dark shadow-[0_2px_0_#160702] p-1.5 shrink-0 cursor-pointer hover:border-[#F5C542] transition-colors active:translate-y-0.5"
                    >
                      <OrderEmblem emblem={clan.emblem} className="w-full h-full relative z-10" />
                      <span className="absolute -bottom-1 -right-1 z-20 w-4 h-4 rounded-md mat-brass border border-[#2A1407] flex items-center justify-center shadow-[0_1px_0_#2A1407]">
                        <Palette className="w-2.5 h-2.5 text-[#2b1003]" />
                      </span>
                    </button>

                    <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1.5 py-[1px] rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-black text-[8.5px] font-mono shrink-0">
                          {clan.tag}
                        </span>
                        <h2 className="font-serif font-black text-[13px] text-[#2d1204] truncate">
                          {clan.name}
                        </h2>
                      </div>
                      <p className="text-[9.5px] text-[#5a3114] italic truncate">"{clan.motto}"</p>
                      <div className="flex items-center gap-2 pt-0.5 text-[9px] font-mono tabular-nums font-bold text-[#6e3e1b]">
                        <span className="inline-flex items-center gap-1 text-[#8c4b07]">
                          <Trophy className="w-3 h-3" />
                          {clan.trophies.toLocaleString()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Crown className="w-3 h-3 text-[#9a5b08]" />
                          Nv. {clan.level}
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 w-[74px] shrink-0 text-right space-y-1">
                      <div className="text-[8.5px] font-mono tabular-nums font-black text-[#4c240c]">
                        {clan.xp}/{clan.xpToNextLevel} XP
                      </div>
                      <div className="w-full h-[6px] bg-[#4a1e09]/15 rounded-[3px] border border-[#7a3e1a]/45 overflow-hidden">
                        <div
                          className="h-full bg-[#E5A93B] transition-all"
                          style={{ width: `${xpProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Arca de Donación en madera tallada y latón */}
                  <div className="p-2.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#f6e3c2] shadow-[0_3px_0_#160702] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-serif font-black text-[#fae59a]">
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-3.5 h-3.5 object-contain shrink-0"
                          />
                          <span className="truncate">Donación a la Hermandad</span>
                        </div>
                        <p className="text-[9.5px] text-[#d6c2a5] leading-snug">
                          Aporta oro para subir el nivel de la Orden y ganar XP.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDonate(1000)}
                          className="relative h-[30px] px-2 rounded-lg border-2 border-[#2A1407] mat-brass font-mono tabular-nums font-black text-[11px] text-[#2b1003] shadow-[0_2px_0_#2A1407] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <BrassOrnament />
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt=""
                            referrerPolicy="no-referrer"
                            className="relative z-10 w-3 h-3 object-contain"
                          />
                          <span className="relative z-10">1,000</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDonate(5000)}
                          className="relative h-[30px] px-2 rounded-lg border-2 border-[#103824] mat-emerald font-mono tabular-nums font-black text-[11px] text-white shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <EmeraldOrnament />
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt=""
                            referrerPolicy="no-referrer"
                            className="relative z-10 w-3 h-3 object-contain"
                          />
                          <span className="relative z-10">5,000</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#7a4b1f]/45 text-[9px] font-mono text-[#cbb89d]">
                      <span className="truncate">
                        {playProfile.gamerTag} ·{' '}
                        {playProfile.isGuest ? 'Identidad local' : playProfile.title || 'Google Play Games'}
                      </span>
                      <span className="text-[#6ee7b7] flex items-center gap-1 shrink-0 font-bold">
                        <Check className="w-2.5 h-2.5" />
                        Identificado
                      </span>
                    </div>
                  </div>

                  {/* Cabecera de miembros + botón de sincronización con GitHub */}
                  <div className="flex items-center justify-between gap-2 px-0.5 pt-0.5 border-b border-[#7a3e1a]/25 pb-1">
                    <span className="text-[11.5px] font-serif font-black text-[#2d1204]">
                      Miembros ({clan.members.length}/{MAX_MEMBERS})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleManualSync()}
                      disabled={syncStatus === 'syncing'}
                      className={`text-[9px] font-mono font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:underline disabled:opacity-70 disabled:cursor-wait ${syncTone}`}
                      title={syncState.errorMessage || 'Sincronizar órdenes y miembros con GitHub'}
                    >
                      {syncStatus === 'success' ? (
                        <Cloud className="w-3 h-3" />
                      ) : syncStatus === 'error' ? (
                        <CloudOff className="w-3 h-3" />
                      ) : (
                        <RefreshCw className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                      )}
                      {syncLabel}
                    </button>
                  </div>

                  {/* Lista de miembros en tarjetas blancas estilo misión */}
                  <div className="space-y-1.5">
                    {clan.members.map((member) => {
                      const roleTone = ROLE_TEXT_TONE[member.role] || ROLE_TEXT_TONE.Iniciado;
                      return (
                        <div
                          key={member.playerId}
                          className={`relative p-2.5 rounded-[11px] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 transition-colors ${
                            member.isPlayer ? 'bg-[#FFFDF2]' : 'bg-white'
                          }`}
                        >
                          <MissionCardFrame />
                          <div className="relative z-10 flex items-center gap-2 min-w-0">
                            <div
                              className={`relative w-9 h-9 rounded-[7px] border-[1.5px] overflow-hidden bg-[#1a0b04] shrink-0 shadow-xs ${
                                member.role === 'Gran Maestre' ? 'border-[#c88a2e]' : 'border-[#7a4b1f]/75'
                              }`}
                            >
                              <img
                                src={member.avatarUrl}
                                alt={member.gamerTag}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = '/assets/portraits/edacorn icono.webp';
                                }}
                              />
                              {member.role === 'Gran Maestre' && (
                                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-bl bg-[#d99b38] flex items-center justify-center shadow">
                                  <Crown className="w-2 h-2 text-[#2b1003]" />
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-serif font-black text-[11.5px] text-[#2d1204] truncate">
                                  {member.gamerTag}
                                </span>
                                {member.isPlayer && (
                                  <span className="text-[8px] font-black uppercase tracking-wider text-[#8c3b07] border border-[#965a18]/50 bg-[#f3c667]/45 px-1 rounded-[2px] shrink-0">
                                    TÚ
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 text-[9px] font-mono text-[#6e3e1b] truncate">
                                <span className={`font-black ${roleTone}`}>{member.role}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">Nv.{member.playGamesLevel}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{member.lastActive}</span>
                              </div>
                            </div>
                          </div>

                          <div className="relative z-10 text-right shrink-0 font-mono tabular-nums space-y-0.5">
                            <div className="text-[11px] font-black text-[#2d1204]">
                              {member.squadPower.toLocaleString()}{' '}
                              <span className="text-[8.5px] text-[#8c3b07]">PDR</span>
                            </div>
                            <div className="text-[9px] font-bold text-[#6e3e1b]">
                              +{member.contributionXp.toLocaleString()} XP
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Registro de Hazañas */}
                  <div className="pt-0.5 space-y-1">
                    <div className="text-[11px] font-serif font-black text-[#2d1204] border-b border-[#7a3e1a]/25 pb-0.5">
                      Registro de Hazañas
                    </div>
                    <div className="relative p-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-1.5 max-h-32 overflow-y-auto no-scrollbar">
                      {clan.activities.length === 0 && (
                        <p className="text-[10px] text-[#6e3e1b] italic">
                          La Orden aún no tiene hazañas registradas.
                        </p>
                      )}
                      {clan.activities.map((act) => (
                        <div key={act.id} className="flex items-start gap-2 text-[10px] text-[#3d1a07]">
                          {renderActivityIcon(act.type)}
                          <div className="flex-1 leading-tight min-w-0">
                            <span className="font-semibold">{act.text}</span>
                            <span className="text-[8.5px] font-mono text-[#7a4b25] block mt-0.5">{act.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Abandonar la Orden */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setShowLeaveConfirm(true);
                    }}
                    className="w-full py-2 rounded-lg mat-crimson border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] font-serif font-black text-[11px] flex items-center justify-center gap-1.5 hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Abandonar la Orden
                  </button>
                </div>
              )}

              {/* PESTAÑA 2: BENDICIONES */}
              {activeTab === 'perks' && clan && (
                <div className="space-y-2">
                  <div className="px-0.5 pb-1.5 border-b border-[#7a3e1a]/25">
                    <h3 className="font-serif font-black text-[#2d1204] text-[12px]">
                      Bendiciones de la Sede de Icespear
                    </h3>
                    <p className="text-[10px] font-medium text-[#5a3114] leading-snug">
                      Las mejoras activas refuerzan a todos los miembros de la hermandad.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {clan.perks.map((perk) => {
                      const canAfford = gold >= perk.upgradeCostGold;
                      const isMax = perk.level >= perk.maxLevel;

                      return (
                        <div
                          key={perk.id}
                          className="relative p-3 rounded-[11px] bg-white border-2 border-[#2A1407] space-y-2 shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702]"
                        >
                          <MissionCardFrame />
                          <div className="relative z-10 flex items-start gap-2.5">
                            <div className="relative w-10 h-10 rounded-lg border-2 border-[#E5A93B] mat-wood-dark shadow-[0_2px_0_#160702] flex items-center justify-center shrink-0">
                              {renderPerkIcon(perk.id)}
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-serif font-black text-[12px] text-[#2d1204] truncate">
                                  {perk.name}
                                </span>
                                <span className="text-[9.5px] font-mono tabular-nums font-black text-[#7a3e1a] shrink-0">
                                  Nv. {perk.level}/{perk.maxLevel}
                                </span>
                              </div>
                              <p className="text-[10px] font-extrabold text-[#15693b]">{perk.bonusText}</p>
                              <p className="text-[9.5px] text-[#5a3114] leading-snug">{perk.description}</p>
                            </div>
                          </div>

                          <div className="relative z-10 flex items-center justify-between gap-2 pt-1.5 border-t border-[#7a3e1a]/20">
                            <div className="flex items-center gap-1" aria-label={`Nivel ${perk.level} de ${perk.maxLevel}`}>
                              {Array.from({ length: perk.maxLevel }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className={`w-2 h-2 rounded-[2px] border ${
                                    idx < perk.level
                                      ? 'bg-[#d99b38] border-[#7a4b10] shadow-xs'
                                      : 'bg-[#4a1e09]/15 border-[#7a3e1a]/30'
                                  }`}
                                />
                              ))}
                            </div>

                            {isMax ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-serif font-black text-[#8c4b07] px-2 py-0.5">
                                <Check className="w-3 h-3 stroke-[2.8]" />
                                Nivel máximo
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleUpgradePerk(perk)}
                                disabled={!canAfford}
                                className={`relative h-[28px] px-2.5 rounded-lg border-2 flex items-center justify-center gap-1 font-serif font-black text-[10px] whitespace-nowrap shrink-0 transition-all active:translate-y-0.5 ${
                                  canAfford
                                    ? 'border-[#103824] mat-emerald text-white shadow-[0_2px_0_#103824] hover:brightness-110 cursor-pointer'
                                    : 'border-[#8E6232] mat-parchment-inset bg-[#E8CE9F] text-[#5A3114] opacity-80 cursor-not-allowed'
                                }`}
                              >
                                {canAfford && <EmeraldOrnament />}
                                <img
                                  src="/assets/items/moneda_de_moonhaven.webp"
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="relative z-10 w-3 h-3 object-contain"
                                />
                                <span className="relative z-10 font-mono tabular-nums">
                                  Mejorar · {perk.upgradeCostGold.toLocaleString()}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PESTAÑA 3: RANKING */}
              {activeTab === 'leaderboard' && (
                <div className="space-y-2">
                  <div className="px-0.5 pb-1.5 border-b border-[#7a3e1a]/25">
                    <h3 className="font-serif font-black text-[#2d1204] text-[12px]">Clasificación de Órdenes</h3>
                    <p className="text-[10px] font-medium text-[#5a3114] leading-snug">
                      Trofeos y poder combinado de los jugadores registrados en la red.
                    </p>
                  </div>

                  {rankedOrders.length === 0 ? (
                    <div className="relative text-center py-9 px-3.5 rounded-[11px] border-2 border-[#2A1407] bg-white shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-2">
                      <MissionCardFrame />
                      <img
                        src="/src/assets/images/order_tab_ranking.webp"
                        alt="Ranking"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="relative z-10 w-11 h-11 object-contain mx-auto drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
                      />
                      <p className="relative z-10 text-xs text-[#2d1204] font-serif font-black">
                        Todavía no hay Órdenes en los marcadores.
                      </p>
                      <p className="relative z-10 text-[10.5px] text-[#5a3114]">
                        Funda la primera Orden de Icespear para liderar la clasificación global.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {rankedOrders.map((order, idx) => {
                        const rank = idx + 1;
                        const isUserClan = clan?.id === order.id;

                        return (
                          <div
                            key={order.id}
                            className={`relative p-2.5 rounded-[11px] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 ${
                              isUserClan ? 'bg-[#FFFDF2]' : 'bg-white'
                            }`}
                          >
                            <MissionCardFrame />
                            <div className="relative z-10 flex items-center gap-2 min-w-0">
                              <div
                                className={`w-6 h-6 rounded-[5px] border flex items-center justify-center font-serif font-black text-[11px] tabular-nums shrink-0 ${
                                  rank === 1
                                    ? 'bg-[#E5A93B] border-[#78350f] text-[#2b1003]'
                                    : rank === 2
                                    ? 'bg-[#CBD5E1] border-[#475569] text-[#0f172a]'
                                    : rank === 3
                                    ? 'bg-[#D46224] border-[#451a03] text-[#fef3c7]'
                                    : 'bg-[#4a1e09]/12 border-[#7a3e1a]/30 text-[#5a3114]'
                                }`}
                              >
                                {rank}
                              </div>

                              <div className="w-9 h-9 rounded-lg border-2 border-[#E5A93B] mat-wood-dark p-1 shrink-0 flex items-center justify-center shadow-[0_2px_0_#160702]">
                                <OrderEmblem emblem={order.emblem} className="w-full h-full" />
                              </div>

                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-serif font-black text-[11.5px] text-[#2d1204] truncate">
                                    {order.name}
                                  </span>
                                  <span className="text-[8.5px] font-mono font-black text-[#7a3e1a] shrink-0">
                                    [{order.tag}]
                                  </span>
                                  {isUserClan && (
                                    <span className="text-[8px] font-black uppercase text-[#8c3b07] border border-[#965a18]/50 bg-[#f3c667]/45 px-1 rounded-[2px] shrink-0">
                                      Tuya
                                    </span>
                                  )}
                                </div>
                                <p className="text-[9px] text-[#6e3e1b] font-mono tabular-nums truncate">
                                  <strong className="text-[#3d1a07]">{order.leaderGamerTag}</strong> · Nv.{order.level} ·{' '}
                                  {order.members.length} miemb.
                                </p>
                              </div>
                            </div>

                            <div className="relative z-10 text-right shrink-0 font-mono tabular-nums space-y-0.5">
                              <div className="text-[11px] font-black text-[#7a3e1a] flex items-center justify-end gap-1">
                                <Trophy className="w-3 h-3 text-[#b45309]" />
                                <span>{order.trophies.toLocaleString()}</span>
                              </div>
                              <div className="text-[9px] font-bold text-[#6e3e1b]">
                                {order.totalPower.toLocaleString()} PDR
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* PESTAÑA 4: ÓRDENES (EXPLORAR) */}
              {activeTab === 'explore' && (
                <div className="space-y-2.5">
                  <div className="px-0.5 pb-2 border-b border-[#7a3e1a]/25 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-serif font-black text-[12px] text-[#2d1204]">Explorador de Órdenes</h3>
                      <p className="text-[10px] font-medium text-[#5a3114] truncate">
                        Únete a una hermandad o funda la tuya.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="relative h-[30px] px-2.5 rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[10.5px] flex items-center gap-1 shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <EmeraldOrnament />
                      <PlusCircle className="relative z-10 w-3.5 h-3.5 text-[#fde68a]" />
                      <span className="relative z-10">Fundar</span>
                    </button>
                  </div>

                  {rankedOrders.length === 0 ? (
                    <div className="relative text-center py-9 px-3.5 rounded-[11px] border-2 border-[#2A1407] bg-white shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-3">
                      <MissionCardFrame />
                      <img
                        src="/src/assets/images/order_tab_ordenes.webp"
                        alt="Órdenes"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="relative z-10 w-11 h-11 object-contain mx-auto drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
                      />
                      <p className="relative z-10 text-xs text-[#2d1204] font-serif font-black">
                        No hay Órdenes creadas en este momento.
                      </p>
                      <p className="relative z-10 text-[10.5px] text-[#5a3114] max-w-xs mx-auto">
                        Sé el primer Gran Maestre de Icespear y funda la primera hermandad de héroes.
                      </p>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="relative z-10 h-[34px] px-4 rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-xs shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer mx-auto inline-flex items-center gap-1.5"
                      >
                        <EmeraldOrnament />
                        <span className="relative z-10">Fundar Primera Orden</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {rankedOrders.map((order) => {
                        const isCurrent = clan?.id === order.id;
                        const isJoining = pendingJoinId === order.id;
                        const isFull = order.members.length >= MAX_MEMBERS;

                        return (
                          <div
                            key={order.id}
                            className={`relative p-3 rounded-[11px] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-1.5 ${
                              isCurrent ? 'bg-[#FFFDF2]' : 'bg-white'
                            }`}
                          >
                            <MissionCardFrame />
                            <div className="relative z-10 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-10 h-10 rounded-lg border-2 border-[#E5A93B] mat-wood-dark p-1 flex items-center justify-center shrink-0 shadow-[0_2px_0_#160702]">
                                  <OrderEmblem emblem={order.emblem} className="w-full h-full" />
                                </div>

                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="font-serif font-black text-[11.5px] text-[#2d1204] truncate">
                                      {order.name}
                                    </span>
                                    <span className="text-[8.5px] font-mono font-black text-[#7a3e1a] shrink-0">
                                      [{order.tag}]
                                    </span>
                                  </div>
                                  <p className="text-[9.5px] text-[#5a3114] italic line-clamp-1">"{order.motto}"</p>
                                </div>
                              </div>

                              <div className="shrink-0">
                                {isCurrent ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-serif font-black text-[#15693b] whitespace-nowrap">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    Actual
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleJoinOrder(order)}
                                    disabled={Boolean(pendingJoinId) || isFull}
                                    className="relative h-[28px] px-2.5 rounded-lg border-2 border-[#2A1407] mat-brass text-[#2b1003] font-serif font-black text-[10.5px] shadow-[0_2px_0_#2A1407] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 whitespace-nowrap shrink-0"
                                  >
                                    <BrassOrnament />
                                    {isJoining ? (
                                      <Loader2 className="relative z-10 w-3 h-3 animate-spin" />
                                    ) : (
                                      <PlusCircle className="relative z-10 w-3 h-3" />
                                    )}
                                    <span className="relative z-10">
                                      {isFull ? 'Llena' : isJoining ? 'Uniendo…' : 'Unirse'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="relative z-10 flex items-center gap-2.5 pt-1.5 border-t border-[#7a3e1a]/20 text-[9px] font-mono tabular-nums text-[#5a3114] font-bold">
                              <span className="text-[#8c4b07] flex items-center gap-1">
                                <Trophy className="w-2.5 h-2.5" />
                                {order.trophies.toLocaleString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="w-2.5 h-2.5" />
                                {order.members.length}/{MAX_MEMBERS}
                              </span>
                              <span>{order.totalPower.toLocaleString()} PDR</span>
                              <span className="ml-auto">Nv. {order.level}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </ForgeMaskedSlider>
          </div>
        </div>
      </div>

      {/* MODAL: FUNDAR ORDEN (Pergamino enrollado 7DS + sello rojo de lacre) */}
      {showCreateModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowCreateModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-[374px] h-[min(86vh,575px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)] text-[#2d1204]">
            <img
              src="/assets/ui/rates_parchment_scroll.webp"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
            />

            {/* Sello de lacre rojo X */}
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setShowCreateModal(false);
              }}
              aria-label="Cerrar ventana"
              className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col justify-between">
              <div className="flex flex-col items-center pb-1.5 border-b border-[#8A5A2B]/40 shrink-0">
                <h3 className="font-serif font-black text-[15px] text-[#4A2008] uppercase tracking-wider">
                  Fundar Nueva Orden
                </h3>
              </div>

              <form onSubmit={handleCreateClanSubmit} className="flex-1 min-h-0 flex flex-col justify-between pt-2">
                <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2.5 pr-0.5">
                  <div className="flex items-center gap-3 p-2.5 rounded-lg mat-parchment-inset border border-[#8A5A2B]/50">
                    <button
                      type="button"
                      onClick={() => openEmblemPicker('new')}
                      title="Elegir el emblema de la Orden"
                      className="relative w-12 h-12 rounded-lg border-2 border-[#E5A93B] mat-wood-dark p-1.5 shrink-0 cursor-pointer hover:border-[#F5C542] transition-colors active:translate-y-0.5 shadow-[0_2px_0_#160702]"
                    >
                      <OrderEmblem emblem={encodeEmblem(newClanEmblem)} className="w-full h-full" />
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-md mat-brass border border-[#2A1407] flex items-center justify-center shadow-[0_1px_0_#2A1407]">
                        <Palette className="w-2.5 h-2.5 text-[#2b1003]" />
                      </span>
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1 rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-black text-[8.5px] font-mono">
                          {newClanTag.trim().toUpperCase() || 'TAG'}
                        </span>
                        <span className="font-serif font-black text-xs text-[#2d1204] truncate">
                          {newClanName.trim() || 'Nombre de tu Orden'}
                        </span>
                      </div>
                      <p className="text-[9.5px] text-[#5a3114] italic truncate">
                        "{newClanMotto.trim() || 'Lema de la hermandad'}"
                      </p>
                      <p className="text-[8.5px] font-mono font-bold text-[#6e3e1b] mt-0.5">
                        Gran Maestre: {playProfile.gamerTag}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-serif font-black text-[#4c240c]">Nombre de la Orden</label>
                    <input
                      type="text"
                      maxLength={24}
                      value={newClanName}
                      onChange={(e) => {
                        setNewClanName(e.target.value);
                        setCreateError(null);
                      }}
                      placeholder="Ej: Orden del Fénix Helado"
                      required
                      className="w-full px-2.5 py-1.5 bg-[#FFF7E6] border-2 border-[#8A5A2B]/70 rounded-lg text-xs font-semibold text-[#2d1204] placeholder:text-[#9a744e] outline-none focus:border-[#4A2008]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-serif font-black text-[#4c240c]">Etiqueta (3-5 caracteres)</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={newClanTag}
                      onChange={(e) => {
                        setNewClanTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                        setCreateError(null);
                      }}
                      placeholder="FENIX"
                      required
                      className="w-full px-2.5 py-1.5 bg-[#FFF7E6] border-2 border-[#8A5A2B]/70 rounded-lg text-xs font-mono font-black text-[#2d1204] placeholder:text-[#9a744e] outline-none focus:border-[#4A2008] uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-serif font-black text-[#4c240c]">Lema de la Orden</label>
                    <input
                      type="text"
                      maxLength={60}
                      value={newClanMotto}
                      onChange={(e) => setNewClanMotto(e.target.value)}
                      placeholder="Ej: Del fuego y el hielo renace nuestro honor"
                      className="w-full px-2.5 py-1.5 bg-[#FFF7E6] border-2 border-[#8A5A2B]/70 rounded-lg text-xs font-semibold text-[#2d1204] placeholder:text-[#9a744e] outline-none focus:border-[#4A2008]"
                    />
                  </div>

                  {createError && (
                    <p className="text-[10px] font-bold text-[#991b1b] flex items-start gap-1 leading-tight">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      {createError}
                    </p>
                  )}

                  <div className="px-3 py-2 rounded-lg mat-parchment-inset border border-[#8A5A2B]/50 flex items-center justify-between text-xs">
                    <span className="font-bold text-[#4c240c]">Coste de fundación</span>
                    <span className="font-mono tabular-nums font-black text-[#2d1204] flex items-center gap-1">
                      <img
                        src="/assets/items/moneda_de_moonhaven.webp"
                        alt="Oro"
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain"
                      />
                      {ORDER_COST.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2.5 shrink-0">
                  <button
                    type="submit"
                    disabled={gold < ORDER_COST || isCreating}
                    className="relative flex-1 h-[36px] rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-xs shadow-[0_3px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <EmeraldOrnament />
                    {isCreating ? (
                      <Loader2 className="relative z-10 w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Shield className="relative z-10 w-3.5 h-3.5 text-[#fde68a]" />
                    )}
                    <span className="relative z-10">{isCreating ? 'Fundando…' : 'Fundar en Icespear'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setShowCreateModal(false);
                    }}
                    className="h-[36px] px-3.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#F4E1C1] font-serif font-black text-xs shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ICONOS DE LA ORDEN (Pergamino enrollado 7DS) */}
      {showEmblemPicker && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowEmblemPicker(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-[374px] h-[min(86vh,575px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)] text-[#2d1204]">
            <img
              src="/assets/ui/rates_parchment_scroll.webp"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
            />

            {/* Sello de lacre rojo X */}
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setShowEmblemPicker(false);
              }}
              aria-label="Cerrar"
              className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col justify-between">
              <div className="pb-1.5 border-b border-[#8A5A2B]/40 text-center shrink-0">
                <h3 className="font-serif font-black text-[15px] text-[#4A2008] uppercase tracking-wider">
                  Blasón de la Orden
                </h3>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2.5 pt-2 pr-0.5">
                <div className="flex items-center gap-3 p-2.5 rounded-lg mat-parchment-inset border border-[#8A5A2B]/50">
                  <div className="w-13 h-13 rounded-lg border-2 border-[#E5A93B] mat-wood-dark p-1.5 shrink-0 flex items-center justify-center shadow-[0_2px_0_#160702]">
                    <OrderEmblem emblem={encodeEmblem(draftEmblem)} className="w-full h-full" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1 rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-black text-[8.5px] font-mono">
                        {emblemTarget === 'new' ? newClanTag.trim().toUpperCase() || 'TAG' : clan?.tag || 'ORDEN'}
                      </span>
                      <span className="font-serif font-black text-xs text-[#2d1204] truncate">
                        {emblemTarget === 'new' ? newClanName.trim() || 'Nombre de tu Orden' : clan?.name || 'Tu Orden'}
                      </span>
                    </div>
                    <p className="text-[9.5px] text-[#5a3114] italic truncate">
                      {emblemTarget === 'new'
                        ? 'Así lucirá el estandarte de tu nueva Orden'
                        : 'Personaliza el estandarte de tu Orden'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                  <p className="text-[10.5px] font-serif font-black text-[#4A2008]">Forma</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {SHAPES.map((shape) => {
                      const active = draftEmblem.shape === shape.id;
                      return (
                        <button
                          key={shape.id}
                          type="button"
                          title={shape.label}
                          onClick={() => {
                            sound.playSFX('click');
                            setDraftEmblem((prev) => ({ ...prev, shape: shape.id }));
                          }}
                          className={`h-[48px] rounded-lg flex flex-col items-center justify-center gap-0.5 border-2 cursor-pointer transition-all active:translate-y-0.5 ${
                            active
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          <OrderEmblem
                            emblem={encodeEmblem({ ...draftEmblem, shape: shape.id, palette: 'obsidian' })}
                            className="w-6 h-6"
                          />
                          <span className="text-[7.5px] font-mono font-bold leading-none">{shape.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                  <p className="text-[10.5px] font-serif font-black text-[#4A2008]">Color</p>
                  <div className="grid grid-cols-8 gap-1.5">
                    {PALETTES.map((palette) => {
                      const active = draftEmblem.palette === palette.id;
                      return (
                        <button
                          key={palette.id}
                          type="button"
                          title={palette.label}
                          onClick={() => {
                            sound.playSFX('click');
                            setDraftEmblem((prev) => ({ ...prev, palette: palette.id }));
                          }}
                          className={`h-7 rounded-md border-2 cursor-pointer transition-all active:translate-y-0.5 ${
                            active
                              ? 'border-[#2A1407] ring-2 ring-[#F5C542] shadow-[0_2px_0_#160702]'
                              : 'border-[#52220b]/80 hover:border-[#2A1407]'
                          }`}
                          style={{ backgroundColor: palette.from }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                  <p className="text-[10.5px] font-serif font-black text-[#4A2008]">Símbolo</p>
                  <div className="grid grid-cols-5 gap-1.5 max-h-[24vh] overflow-y-auto no-scrollbar pr-0.5">
                    {SYMBOLS.map((symbol) => {
                      const Icon = symbol.icon;
                      const active = draftEmblem.symbol === symbol.id;
                      return (
                        <button
                          key={symbol.id}
                          type="button"
                          title={symbol.label}
                          onClick={() => {
                            sound.playSFX('click');
                            setDraftEmblem((prev) => ({ ...prev, symbol: symbol.id }));
                          }}
                          className={`h-9 rounded-lg flex items-center justify-center border-2 cursor-pointer transition-all active:translate-y-0.5 ${
                            active
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleApplyEmblem}
                  className="relative flex-1 h-[36px] rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-xs shadow-[0_3px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <EmeraldOrnament />
                  <CheckCircle2 className="relative z-10 w-3.5 h-3.5 text-[#fde68a]" />
                  <span className="relative z-10">{emblemTarget === 'new' ? 'Usar este emblema' : 'Aplicar emblema'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setShowEmblemPicker(false);
                  }}
                  className="h-[36px] px-3.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#F4E1C1] font-serif font-black text-xs shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAR ABANDONO (Pergamino enrollado 7DS) */}
      {showLeaveConfirm && clan && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowLeaveConfirm(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-[356px] h-[min(62vh,340px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)] text-[#2d1204]">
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
                setShowLeaveConfirm(false);
              }}
              aria-label="Cerrar"
              className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[13%] bottom-[13%] flex flex-col justify-between">
              <div className="flex items-center justify-center gap-2 text-[#7f1d1d] font-serif font-black text-sm pb-1.5 border-b border-[#8A5A2B]/40 shrink-0">
                <LogOut className="w-4 h-4" />
                <span>Abandonar la Orden</span>
              </div>

              <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-3 my-auto">
                <p className="text-[11px] font-medium text-[#3d1a07] leading-relaxed text-center">
                  Vas a salir de <strong className="font-black text-[#2d1204]">{clan.name}</strong> [{clan.tag}]. Tu plaza de{' '}
                  <strong className="font-black text-[#2d1204]">
                    {clan.members.find((m) => m.isPlayer)?.gamerTag || 'jugador'}
                  </strong>{' '}
                  se eliminará de la base de órdenes en GitHub.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={handleLeaveOrder}
                  disabled={isLeaving}
                  className="relative flex-1 h-[36px] rounded-lg border-2 border-[#2A0B07] mat-crimson text-white font-serif font-black text-xs shadow-[0_3px_0_#2A0B07] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {isLeaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                  <span>{isLeaving ? 'Saliendo…' : 'Confirmar salida'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setShowLeaveConfirm(false);
                  }}
                  className="h-[36px] px-3.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#F4E1C1] font-serif font-black text-xs shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CINEMÁTICA DEL TUTORIAL: NALA PRESENTA LA SEDE */}
      {hqTutorialStep >= 0 && (
        <div className="fixed inset-0 z-40 pointer-events-none select-none animate-fade-in">
          {/* Oscurecido cinematográfico sobre la sede (las pestañas siguen visibles y activas) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/10" />

          {/* Nala en escena (busto de novela visual, encuadrado entre las pestañas y el panel) */}
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[26%] w-[310px] h-[250px] overflow-hidden pointer-events-none">
            <img
              src="/assets/portraits/nala.webp"
              alt="Nala"
              onError={(event) => {
                event.currentTarget.style.visibility = 'hidden';
              }}
              className="absolute left-1/2 -translate-x-1/2 top-0 w-[340px] max-w-none object-contain drop-shadow-[0_12px_36px_rgba(0,0,0,0.95)]"
            />
          </div>

          {/* Panel de diálogo auténtico de las misiones */}
          <div className="absolute inset-x-0 bottom-0 h-[248px] sm:h-[268px] pointer-events-auto">
            <div className="relative w-full h-full bg-gradient-to-t from-black via-[#0d0401] to-[#0d0401]/95">
              <img
                src="/assets/items/panel_dialogo_idl.webp"
                alt="Panel de Diálogo"
                className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_-4px_20px_rgba(0,0,0,0.98)]"
              />

              {/* Placa de nombre (pergamino dorado) */}
              <div className="absolute left-[3.2%] top-[3%] w-[36%] h-[20%] flex flex-col justify-center items-center text-center px-1 pointer-events-none select-none z-10">
                <span className="font-serif font-black text-[12px] sm:text-[14px] uppercase tracking-wide text-[#381303] leading-none drop-shadow-[0_1px_0_rgba(255,240,200,0.85)] truncate max-w-full">
                  Nala
                </span>
                <span className="text-[7.5px] sm:text-[8.5px] font-sans font-bold uppercase tracking-wider text-[#632408] leading-tight truncate max-w-full mt-0.5">
                  Jefa de la Sede de Gremios de Icespear
                </span>
              </div>

              {/* Saltar cinemática */}
              <button
                type="button"
                onClick={finishHqTutorial}
                className="absolute right-[3%] top-[4%] z-20 px-2.5 py-1 rounded-lg border-2 border-[#E5A93B] mat-wood-dark shadow-[0_2px_0_#160702] text-[9px] font-black uppercase tracking-wider text-[#F4E1C1] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
              >
                Saltar
              </button>

              {/* Texto con máquina de escribir (clic para completar la línea) */}
              <div
                onClick={completeHqTyping}
                className="absolute left-[5%] right-[8%] top-[22%] bottom-[17%] flex flex-col justify-start overflow-y-auto no-scrollbar pointer-events-auto z-10 px-1 pt-0.5 cursor-pointer"
              >
                <p className="font-sans text-[#fef3c7] font-semibold text-[13px] sm:text-[14px] leading-[1.44] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] tracking-wide break-words">
                  {hqTypedText}
                  {hqTypedText.length < hqTutorialFullText.length && (
                    <span className="inline-block w-1.5 h-3.5 bg-amber-400 ml-1 align-middle" />
                  )}
                </p>
              </div>

              {/* Pie: progreso, instrucción y cierre */}
              <div className="absolute left-[5%] right-[8%] bottom-[4%] h-[11%] flex items-center justify-between gap-2 z-20">
                <div className="flex items-center gap-1 shrink-0">
                  {ORDER_HQ_TUTORIAL_STEPS.map((step, idx) => (
                    <span
                      key={step.tab}
                      className={`h-1.5 w-4 rounded-sm ${idx <= hqTutorialStep ? 'bg-[#E5A93B]' : 'bg-[#4A2511]'}`}
                    />
                  ))}
                  <span
                    className={`h-1.5 w-4 rounded-sm ${hqTutorialIsFinal ? 'bg-[#E5A93B]' : 'bg-[#4A2511]'}`}
                  />
                </div>
                <span className="flex-1 text-center text-[9px] font-mono uppercase tracking-wider text-amber-200/75 leading-tight">
                  {hqTutorialIsFinal ? ORDER_HQ_TUTORIAL_FINAL.title : 'Toca la pestaña resaltada'}
                </span>
                {hqTutorialIsFinal ? (
                  <button
                    type="button"
                    onClick={finishHqTutorial}
                    className="px-3 py-1 rounded-lg mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-[10.5px] shadow-[0_2px_0_#2A1407] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
                  >
                    Terminar
                  </button>
                ) : (
                  <span className="w-[52px] shrink-0" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
