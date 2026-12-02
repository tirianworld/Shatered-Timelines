import React, { useEffect, useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import { socialService, SocialPlayer, SocialState } from '../services/socialService';
import { clanService } from '../services/clanService';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import { OrderEmblem } from './OrderEmblem';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Heart,
  Inbox,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

type SocialTabKey = 'friends' | 'players' | 'top' | 'requests';
type TopSubTab = 'power' | 'trophies' | 'orders';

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

const RankMedallion: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) {
    return (
      <div className="w-7 h-7 rounded-md border-2 border-[#7a4b10] bg-gradient-to-b from-[#fef08a] to-[#d99b38] text-[#2b1003] font-mono font-black text-[11px] flex items-center justify-center shadow-[0_2px_0_#2A1407] shrink-0">
        <Crown className="w-3.5 h-3.5" />
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="w-7 h-7 rounded-md border-2 border-[#475569] bg-gradient-to-b from-[#f1f5f9] to-[#94a3b8] text-[#0f172a] font-mono font-black text-[11px] flex items-center justify-center shadow-[0_2px_0_#1e293b] shrink-0">
        2
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="w-7 h-7 rounded-md border-2 border-[#7c2d12] bg-gradient-to-b from-[#fdba74] to-[#c2410c] text-white font-mono font-black text-[11px] flex items-center justify-center shadow-[0_2px_0_#431407] shrink-0">
        3
      </div>
    );
  }
  return (
    <div className="w-7 h-7 rounded-md border border-[#8E6232] bg-[#F3E2C1] text-[#5A3114] font-mono font-black text-[10.5px] flex items-center justify-center shrink-0">
      #{rank}
    </div>
  );
};

export const SocialHallView: React.FC = () => {
  const { playerName, heroes, team, addGold, navigateTo, addMailItem } = useGame();

  const [activeTab, setActiveTab] = useState<SocialTabKey>('friends');
  const [topSubTab, setTopSubTab] = useState<TopSubTab>('power');
  const [socialState, setSocialState] = useState<SocialState>(() => socialService.getState());
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [uidInput, setUidInput] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState<SocialPlayer | null>(null);
  const [editingMotto, setEditingMotto] = useState(false);
  const [mottoDraft, setMottoDraft] = useState(socialState.playerMotto);

  const currentPlayer = useMemo(
    () => socialService.buildCurrentPlayer(playerName, heroes, team),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playerName, heroes, team, socialState.playerMotto, refreshTick]
  );

  useEffect(() => {
    let active = true;
    void socialService.refreshCloudPlayers(currentPlayer).then(() => {
      if (active) {
        setSocialState(socialService.getState());
        setRefreshTick((t) => t + 1);
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPlayer.id, currentPlayer.name]);

  const directoryPlayers = useMemo(
    () => socialService.getAllDirectoryPlayers(currentPlayer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentPlayer, refreshTick]
  );

  const playerById = useMemo(() => {
    const map = new Map<string, SocialPlayer>();
    map.set(currentPlayer.id, currentPlayer);
    for (const p of directoryPlayers) map.set(p.id, p);
    return map;
  }, [currentPlayer, directoryPlayers]);

  const friendsList = useMemo(
    () =>
      socialState.friendIds
        .map((id) => playerById.get(id))
        .filter((p): p is SocialPlayer => Boolean(p))
        .sort((a, b) => Number(b.online) - Number(a.online) || b.squadPower - a.squadPower),
    [socialState.friendIds, playerById]
  );

  const incomingList = useMemo(
    () =>
      socialState.incomingRequestIds
        .map((id) => playerById.get(id))
        .filter((p): p is SocialPlayer => Boolean(p)),
    [socialState.incomingRequestIds, playerById]
  );

  const outgoingList = useMemo(
    () =>
      socialState.outgoingRequestIds
        .map((id) => playerById.get(id))
        .filter((p): p is SocialPlayer => Boolean(p)),
    [socialState.outgoingRequestIds, playerById]
  );

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directoryPlayers
      .filter((p) => (!onlineOnly || p.online))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.uid.toLowerCase().includes(q) ||
          (p.orderName?.toLowerCase().includes(q) ?? false) ||
          (p.orderTag?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => Number(b.online) - Number(a.online) || b.squadPower - a.squadPower);
  }, [directoryPlayers, searchQuery, onlineOnly]);

  const rankedPlayers = useMemo(() => {
    const all = [currentPlayer, ...directoryPlayers];
    return all.sort((a, b) =>
      topSubTab === 'trophies'
        ? b.trophies - a.trophies || b.squadPower - a.squadPower
        : b.squadPower - a.squadPower || b.trophies - a.trophies
    );
  }, [currentPlayer, directoryPlayers, topSubTab]);

  const playerRank = useMemo(
    () => rankedPlayers.findIndex((p) => p.isCurrentPlayer) + 1,
    [rankedPlayers]
  );

  const rankedOrders = useMemo(() => {
    const realOrders = clanService.getAllClans();
    if (realOrders.length > 0) {
      return [...realOrders].sort((a, b) => b.trophies - a.trophies || b.totalPower - a.totalPower);
    }
    // Fallback synthesized order rankings from realm players
    const grouped = new Map<string, { id: string; name: string; tag: string; trophies: number; totalPower: number; members: number }>();
    for (const p of directoryPlayers) {
      if (!p.orderName || !p.orderTag) continue;
      const prev = grouped.get(p.orderTag) ?? {
        id: `realm_order_${p.orderTag}`,
        name: p.orderName,
        tag: p.orderTag,
        trophies: 0,
        totalPower: 0,
        members: 0,
      };
      prev.trophies += p.trophies;
      prev.totalPower += p.squadPower;
      prev.members += 1;
      grouped.set(p.orderTag, prev);
    }
    return Array.from(grouped.values()).sort((a, b) => b.trophies - a.trophies || b.totalPower - a.totalPower);
  }, [directoryPlayers]);

  const syncLocalState = () => setSocialState(socialService.getState());

  const showNotice = (type: 'success' | 'info' | 'error', text: string) => {
    const title =
      type === 'success'
        ? 'Aviso del Salón de Aventureros'
        : type === 'error'
        ? 'Incidencia en el Salón'
        : 'Notificación Social';
    addMailItem({
      sender: 'Salón de Aventureros',
      title,
      body: text,
      category: 'social',
    });
  };

  const handleCopyUid = () => {
    sound.playSFX('click');
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(currentPlayer.uid).catch(() => {});
    }
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1800);
    showNotice('info', `Tu código de amigo ${currentPlayer.uid} se ha copiado al portapapeles.`);
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    sound.playSFX('click');
    await socialService.refreshCloudPlayers();
    setRefreshTick((t) => t + 1);
    setIsRefreshing(false);
    showNotice('info', 'Lista de jugadores y clasificación actualizadas.');
  };

  const handleAddByUid = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = uidInput.trim().toLowerCase();
    if (!raw) return;
    const match = directoryPlayers.find(
      (p) => p.uid.toLowerCase() === raw || p.name.toLowerCase() === raw
    );
    if (!match) {
      sound.playSFX('error');
      showNotice('error', `No se encontró ningún aventurero con "${uidInput.trim()}".`);
      return;
    }
    if (socialState.friendIds.includes(match.id)) {
      showNotice('info', `${match.name} ya forma parte de tus amigos.`);
      return;
    }
    sound.playSFX('chime');
    socialService.sendFriendRequest(match.id);
    syncLocalState();
    setUidInput('');
    showNotice('success', `Solicitud de amistad enviada a ${match.name} (${match.uid}).`);
  };

  const handleSendRequest = (player: SocialPlayer) => {
    sound.playSFX('chime');
    const wasIncoming = socialState.incomingRequestIds.includes(player.id);
    socialService.sendFriendRequest(player.id);
    syncLocalState();
    if (wasIncoming) {
      launchConfetti();
      showNotice('success', `¡Ahora eres amigo de ${player.name}!`);
    } else {
      showNotice('success', `Solicitud enviada a ${player.name}.`);
    }
  };

  const handleAcceptRequest = (player: SocialPlayer) => {
    sound.playSFX('powerup');
    socialService.acceptFriendRequest(player.id);
    syncLocalState();
    launchConfetti();
    showNotice('success', `¡${player.name} se ha unido a tu lista de amigos!`);
  };

  const handleRejectRequest = (player: SocialPlayer) => {
    sound.playSFX('click');
    socialService.rejectFriendRequest(player.id);
    syncLocalState();
    showNotice('info', `Solicitud de ${player.name} rechazada.`);
  };

  const handleRemoveFriend = (player: SocialPlayer) => {
    sound.playSFX('click');
    socialService.removeFriend(player.id);
    syncLocalState();
    if (selectedPlayer?.id === player.id) setSelectedPlayer(null);
    showNotice('info', `${player.name} ha sido eliminado de tus amigos.`);
  };

  const handleSendGift = (player: SocialPlayer) => {
    const res = socialService.sendGift(player.id);
    if (!res.ok) return;
    sound.playSFX('chime');
    addGold(res.goldEarned);
    syncLocalState();
    showNotice('success', `Regalo enviado a ${player.name}: +${res.goldEarned} Oro y +${res.pointsEarned} Pts de Amistad.`);
  };

  const handleClaimGift = (player: SocialPlayer) => {
    const res = socialService.claimGift(player.id);
    if (!res.ok) return;
    sound.playSFX('powerup');
    addGold(res.goldEarned);
    syncLocalState();
    showNotice('success', `Recogiste el regalo de ${player.name}: +${res.goldEarned} Oro y +${res.pointsEarned} Pts.`);
  };

  const handleExchangeAll = () => {
    const res = socialService.exchangeAllGifts(socialState.friendIds);
    if (res.count === 0) {
      sound.playSFX('click');
      showNotice('info', 'Ya has enviado y recogido todos los regalos de hoy.');
      return;
    }
    sound.playSFX('powerup');
    addGold(res.totalGold);
    syncLocalState();
    launchConfetti();
    showNotice(
      'success',
      `¡Intercambio diario completado! +${res.totalGold.toLocaleString()} Oro y +${res.totalPoints} Pts de Amistad.`
    );
  };

  const handleSaveMotto = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playSFX('click');
    socialService.setPlayerMotto(mottoDraft);
    syncLocalState();
    setEditingMotto(false);
    void socialService.publishPlayerProfile({ ...currentPlayer, motto: mottoDraft.trim() });
    showNotice('success', 'Tu lema de aventurero ha sido actualizado.');
  };

  const pendingGiftsCount = useMemo(
    () =>
      friendsList.reduce(
        (sum, f) =>
          sum +
          (socialService.canSendGiftToday(f.id) ? 1 : 0) +
          (socialService.canClaimGiftToday(f.id) ? 1 : 0),
        0
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [friendsList, socialState.sentGiftDates, socialState.claimedGiftDates]
  );

  const tabs: {
    key: SocialTabKey;
    label: string;
    icon: React.ReactNode;
    count?: number;
    hasAlert?: boolean;
  }[] = [
    { key: 'friends', label: 'Amigos', icon: <Users className="w-4 h-4 shrink-0" />, count: friendsList.length },
    { key: 'players', label: 'Jugadores', icon: <Search className="w-4 h-4 shrink-0" />, count: directoryPlayers.length },
    { key: 'top', label: 'Top', icon: <Trophy className="w-4 h-4 shrink-0" /> },
    {
      key: 'requests',
      label: 'Solicitudes',
      icon: <Inbox className="w-4 h-4 shrink-0" />,
      count: incomingList.length,
      hasAlert: incomingList.length > 0,
    },
  ];

  return (
    <div className="relative w-full h-full select-none overflow-hidden text-[#2d1204]">
      {/* NUEVO FONDO DE TABLERO UI v3 CON MARCO INTEGRADO PARA LAS 4 PESTAÑAS */}
      <img
        src="/assets/backgrounds/social_ui_board_v3.webp"
        alt="Tablero del Salón de Aventureros de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 1. SLOT SUPERIOR: TÍTULO CENTRADO EN EL ESTANDARTE ZAFIRO */}
      <div className="absolute top-[6.2%] h-[7.4%] left-[14%] right-[14%] z-20 flex items-center justify-center overflow-hidden">
        <h1 className="font-serif font-black text-[16px] sm:text-[18px] text-[#FEF3C7] tracking-wide leading-none text-center truncate [text-shadow:0_2px_0_#140702]">
          Salón de Aventureros
        </h1>
      </div>

      {/* 2. SLOT INTEGRADO EN EL FONDO: MARCO TALLADO PARA LOS 4 BOTONES DE PESTAÑA */}
      <div className="absolute top-[20.7%] h-[6.5%] left-[17.6%] right-[17.6%] z-20 flex items-center justify-center overflow-hidden rounded-[4px] px-[2px] py-[2px]">
        <div className="grid grid-cols-4 gap-[3px] w-full h-full items-center">
          {tabs.map(({ key, label, icon, count, hasAlert }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                data-social-tab={key}
                aria-pressed={isActive}
                onClick={() => {
                  sound.playSFX('click');
                  setActiveTab(key);
                }}
                className={`relative h-full w-full min-w-0 px-0.5 rounded-[5px] border-[1.5px] flex flex-col items-center justify-center gap-[1px] cursor-pointer transition-transform duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5C542] group ${
                  isActive
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_1.5px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_1.5px_0_#140702]'
                }`}
              >
                {hasAlert && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#ef4444] border border-[#2A1407] animate-pulse" />
                )}
                <div className="flex items-center justify-center gap-0.5 leading-none scale-90">
                  {icon}
                  {count !== undefined && (
                    <span
                      className={`text-[8.5px] font-mono tabular-nums font-black leading-none ${
                        isActive ? 'text-[#240F04]' : 'text-[#FEF3C7] [text-shadow:0_1px_0_#160702]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[6.5px] sm:text-[7px] font-serif uppercase tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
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

      {/* 3. SLOT CENTRAL ENMASCARADO ESTRICTAMENTE DENTRO DEL PERGAMINO (con máscara de recorte) */}
      <div
        className="absolute top-[33.4%] bottom-[10.8%] left-[19.8%] right-[19.8%] z-10 flex flex-col overflow-hidden rounded-[4px]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 10px), transparent 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 10px), transparent 100%)',
        }}
      >
        {/* Lista scrollable centrada y enmascarada directamente sobre el pergamino */}
        <div className="relative z-10 flex-1 min-h-0 w-full overflow-hidden">
          <ForgeMaskedSlider className="w-full h-full" contentClassName="px-1 py-1.5 space-y-1.5">
              {/* ================= PESTAÑA 1: AMIGOS ================= */}
              {activeTab === 'friends' && (
                <div className="space-y-2">
                  {/* Barra de intercambio diario + añadir por UID */}
                  <div className="p-2.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#f6e3c2] shadow-[0_3px_0_#160702] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-serif font-black text-[#fae59a]">
                          <Gift className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Regalos de Amistad</span>
                        </div>
                        <p className="text-[9px] text-[#d6c2a5] leading-snug">
                          Envía y recoge monedas diarias con tus aliados.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleExchangeAll}
                        className="relative h-[30px] px-2.5 rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[10px] shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <EmeraldOrnament />
                        <Gift className="relative z-10 w-3 h-3" />
                        <span className="relative z-10">
                          {pendingGiftsCount > 0 ? `Todo (${pendingGiftsCount})` : 'Al día'}
                        </span>
                      </button>
                    </div>

                    <form onSubmit={handleAddByUid} className="flex items-center gap-1.5 pt-1 border-t border-[#E5A93B]/25">
                      <input
                        type="text"
                        value={uidInput}
                        onChange={(e) => setUidInput(e.target.value)}
                        placeholder="Añadir por código (ej. ICE-8412) o nombre..."
                        className="flex-1 min-w-0 h-[28px] px-2 rounded-md bg-[#220e05] border border-[#8E6232] text-[#FEF3C7] placeholder:text-[#bfa382]/65 text-[10px] font-mono outline-none focus:border-[#F5C542]"
                      />
                      <button
                        type="submit"
                        className="relative h-[28px] px-2.5 rounded-md border-2 border-[#2A1407] mat-brass text-[#240F04] font-serif font-black text-[10px] shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <BrassOrnament />
                        <UserPlus className="relative z-10 w-3 h-3" />
                        <span className="relative z-10">Añadir</span>
                      </button>
                    </form>
                  </div>

                  {friendsList.length === 0 ? (
                    <div className="relative text-center py-7 px-3.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-2">
                      <MissionCardFrame />
                      <Users className="relative z-10 w-9 h-9 text-[#8c4b07] mx-auto" />
                      <p className="relative z-10 font-serif font-black text-[12px] text-[#2d1204]">
                        Aún no tienes amigos añadidos
                      </p>
                      <p className="relative z-10 text-[10px] text-[#5a3114]">
                        Explora la pestaña Jugadores o acepta tus solicitudes pendientes.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {friendsList.map((friend) => {
                        const canSend = socialService.canSendGiftToday(friend.id);
                        const canClaim = socialService.canClaimGiftToday(friend.id);

                        return (
                          <div
                            key={friend.id}
                            className="relative p-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2"
                          >
                            <MissionCardFrame />
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSFX('click');
                                setSelectedPlayer(friend);
                              }}
                              className="relative z-10 flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                            >
                              <div className="relative w-10 h-10 rounded-[7px] border-[1.5px] border-[#c88a2e] overflow-hidden bg-[#1a0b04] shrink-0">
                                <img
                                  src={friend.avatarUrl}
                                  alt={friend.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = '/assets/portraits/edacorn icono.webp';
                                  }}
                                />
                                <span
                                  className={`absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border border-[#1a0b04] ${
                                    friend.online ? 'bg-[#22c55e]' : 'bg-[#94a3b8]'
                                  }`}
                                />
                              </div>

                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1 min-w-0">
                                  <span className="font-serif font-black text-[11.5px] text-[#2d1204] truncate">
                                    {friend.name}
                                  </span>
                                  {friend.orderTag && (
                                    <span className="px-1 py-[0.5px] rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-mono font-black text-[7.5px] shrink-0">
                                      {friend.orderTag}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 text-[9px] font-mono text-[#6e3e1b] truncate">
                                  <span>Nv.{friend.level}</span>
                                  <span>·</span>
                                  <span className="font-black text-[#2d1204]">{friend.squadPower.toLocaleString()} PDR</span>
                                  <span>·</span>
                                  <span className={friend.online ? 'text-[#15803d] font-bold' : ''}>{friend.lastActive}</span>
                                </div>
                              </div>
                            </button>

                            <div className="relative z-10 flex items-center gap-1 shrink-0">
                              {canClaim ? (
                                <button
                                  type="button"
                                  onClick={() => handleClaimGift(friend)}
                                  className="relative h-[26px] px-2 rounded-md border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[9px] shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center gap-1"
                                  title="Recoger regalo diario"
                                >
                                  <EmeraldOrnament />
                                  <Gift className="relative z-10 w-3 h-3" />
                                  <span className="relative z-10">Recoger</span>
                                </button>
                              ) : canSend ? (
                                <button
                                  type="button"
                                  onClick={() => handleSendGift(friend)}
                                  className="relative h-[26px] px-2 rounded-md border-2 border-[#2A1407] mat-brass text-[#240F04] font-serif font-black text-[9px] shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center gap-1"
                                  title="Enviar regalo diario"
                                >
                                  <BrassOrnament />
                                  <Heart className="relative z-10 w-3 h-3" />
                                  <span className="relative z-10">Enviar</span>
                                </button>
                              ) : (
                                <span className="text-[8.5px] font-mono font-bold text-[#15803d] px-1.5 py-0.5 rounded bg-[#dcfce7] border border-[#86efac]">
                                  Enviado
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ================= PESTAÑA 2: JUGADORES ================= */}
              {activeTab === 'players' && (
                <div className="space-y-2">
                  {/* Buscador + filtro En Línea */}
                  <div className="p-2 rounded-lg border-2 border-[#E5A93B] mat-wood-oak flex items-center gap-1.5 shadow-[0_2px_0_#160702]">
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-3.5 h-3.5 text-[#d6c2a5] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar jugador, Orden o código..."
                        className="w-full h-[28px] pl-7 pr-2 rounded-md bg-[#220e05] border border-[#8E6232] text-[#FEF3C7] placeholder:text-[#bfa382]/65 text-[10px] outline-none focus:border-[#F5C542]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setOnlineOnly((v) => !v);
                      }}
                      className={`h-[28px] px-2 rounded-md border-2 font-serif font-black text-[9px] whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                        onlineOnly
                          ? 'mat-emerald border-[#103824] text-white'
                          : 'mat-wood-dark border-[#1B0A03] text-[#FDE68A]'
                      }`}
                    >
                      En línea
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {filteredDirectory.map((player) => {
                      const isFriend = socialState.friendIds.includes(player.id);
                      const isOutgoing = socialState.outgoingRequestIds.includes(player.id);
                      const isIncoming = socialState.incomingRequestIds.includes(player.id);

                      return (
                        <div
                          key={player.id}
                          className="relative p-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2"
                        >
                          <MissionCardFrame />
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setSelectedPlayer(player);
                            }}
                            className="relative z-10 flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            <div className="relative w-9 h-9 rounded-[7px] border-[1.5px] border-[#7a4b1f]/80 overflow-hidden bg-[#1a0b04] shrink-0">
                              <img
                                src={player.avatarUrl}
                                alt={player.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = '/assets/portraits/edacorn icono.webp';
                                }}
                              />
                              <span
                                className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-[#1a0b04] ${
                                  player.online ? 'bg-[#22c55e]' : 'bg-[#94a3b8]'
                                }`}
                              />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1 min-w-0">
                                <span className="font-serif font-black text-[11px] text-[#2d1204] truncate">
                                  {player.name}
                                </span>
                                {player.orderTag && (
                                  <span className="px-1 rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-mono font-black text-[7.5px] shrink-0">
                                    {player.orderTag}
                                  </span>
                                )}
                              </div>
                              <div className="text-[8.5px] font-mono text-[#6e3e1b] truncate">
                                {player.uid} · Nv.{player.level} · {player.squadPower.toLocaleString()} PDR
                              </div>
                            </div>
                          </button>

                          <div className="relative z-10 shrink-0">
                            {isFriend ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-serif font-black text-[#15693b] px-2 py-1 rounded bg-[#dcfce7] border border-[#86efac]">
                                <UserCheck className="w-3 h-3" />
                                Amigo
                              </span>
                            ) : isIncoming ? (
                              <button
                                type="button"
                                onClick={() => handleAcceptRequest(player)}
                                className="relative h-[26px] px-2 rounded-md border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[9px] shadow-[0_2px_0_#103824] cursor-pointer flex items-center gap-1"
                              >
                                <EmeraldOrnament />
                                <Check className="relative z-10 w-3 h-3" />
                                <span className="relative z-10">Aceptar</span>
                              </button>
                            ) : isOutgoing ? (
                              <span className="text-[9px] font-mono font-bold text-[#8c4b07] px-2 py-1 rounded bg-[#fef3c7] border border-[#f59e0b]/50">
                                Pendiente
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSendRequest(player)}
                                className="relative h-[26px] px-2 rounded-md border-2 border-[#2A1407] mat-brass text-[#240F04] font-serif font-black text-[9px] shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center gap-1"
                              >
                                <BrassOrnament />
                                <UserPlus className="relative z-10 w-3 h-3" />
                                <span className="relative z-10">Añadir</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ================= PESTAÑA 3: TOP / CLASIFICACIÓN ================= */}
              {activeTab === 'top' && (
                <div className="space-y-2">
                  {/* Sub-filtros de Top */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border-2 border-[#E5A93B] mat-wood-oak shadow-[0_2px_0_#160702]">
                    {(
                      [
                        { id: 'power', label: 'Top Poder', icon: <Swords className="w-3 h-3" /> },
                        { id: 'trophies', label: 'Top Trofeos', icon: <Trophy className="w-3 h-3" /> },
                        { id: 'orders', label: 'Top Órdenes', icon: <Shield className="w-3 h-3" /> },
                      ] as const
                    ).map((sub) => {
                      const active = topSubTab === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setTopSubTab(sub.id);
                          }}
                          className={`h-[26px] rounded-md border font-serif font-black text-[9px] flex items-center justify-center gap-1 cursor-pointer transition-all ${
                            active
                              ? 'mat-brass border-[#2A1407] text-[#240F04] shadow-[0_1px_0_#160702]'
                              : 'bg-[#2a1207]/70 border-[#5a2f15] text-[#FDE68A] hover:bg-[#3d1c0c]'
                          }`}
                        >
                          {sub.icon}
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Posición fijada del jugador */}
                  {topSubTab !== 'orders' && (
                    <div className="relative p-2.5 rounded-[11px] bg-[#FFFBEB] border-2 border-[#c88a2e] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2">
                      <MissionCardFrame />
                      <div className="relative z-10 flex items-center gap-2 min-w-0">
                        <RankMedallion rank={playerRank} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="font-serif font-black text-[11px] text-[#2d1204] truncate">
                              {currentPlayer.name}
                            </span>
                            <span className="text-[7.5px] font-black uppercase px-1 rounded-[2px] bg-[#f3c667]/60 border border-[#965a18]/50 text-[#8c3b07]">
                              TÚ
                            </span>
                          </div>
                          <div className="text-[8.5px] font-mono text-[#6e3e1b]">
                            Tu puesto global · Nv.{currentPlayer.level}
                          </div>
                        </div>
                      </div>
                      <div className="relative z-10 text-right font-mono font-black text-[11px] text-[#8c3b07] shrink-0">
                        {topSubTab === 'trophies'
                          ? `${currentPlayer.trophies.toLocaleString()} 🏆`
                          : `${currentPlayer.squadPower.toLocaleString()} PDR`}
                      </div>
                    </div>
                  )}

                  {/* Lista Top Jugadores o Top Órdenes */}
                  {topSubTab !== 'orders' ? (
                    <div className="space-y-1.5">
                      {rankedPlayers.map((player, idx) => {
                        const rank = idx + 1;
                        return (
                          <button
                            key={player.id}
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setSelectedPlayer(player);
                            }}
                            className={`relative w-full p-2.5 rounded-[11px] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 text-left cursor-pointer transition-transform active:translate-y-0.5 ${
                              player.isCurrentPlayer ? 'bg-[#FFFDF2]' : 'bg-white hover:bg-[#FFFDF8]'
                            }`}
                          >
                            <MissionCardFrame />
                            <div className="relative z-10 flex items-center gap-2 min-w-0">
                              <RankMedallion rank={rank} />
                              <div className="w-8 h-8 rounded-[6px] border border-[#7a4b1f]/80 overflow-hidden bg-[#1a0b04] shrink-0">
                                <img
                                  src={player.avatarUrl}
                                  alt={player.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = '/assets/portraits/edacorn icono.webp';
                                  }}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 min-w-0">
                                  <span className="font-serif font-black text-[11px] text-[#2d1204] truncate">
                                    {player.name}
                                  </span>
                                  {player.orderTag && (
                                    <span className="px-1 rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-mono font-black text-[7.5px] shrink-0">
                                      {player.orderTag}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[8.5px] font-mono text-[#6e3e1b] truncate">
                                  Nv.{player.level} · Midas Piso {player.midasBestFloor}
                                </div>
                              </div>
                            </div>

                            <div className="relative z-10 text-right shrink-0 font-mono tabular-nums">
                              <div className="text-[11px] font-black text-[#2d1204]">
                                {topSubTab === 'trophies'
                                  ? player.trophies.toLocaleString()
                                  : player.squadPower.toLocaleString()}
                              </div>
                              <div className="text-[8px] font-bold text-[#8c3b07]">
                                {topSubTab === 'trophies' ? 'TROFEOS' : 'PODER'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {rankedOrders.map((order, idx) => {
                        const rank = idx + 1;
                        const memberCount = Array.isArray((order as { members?: unknown[] }).members)
                          ? ((order as { members: unknown[] }).members).length
                          : Number((order as { members?: number }).members ?? 1);
                        const emblem = (order as { emblem?: string }).emblem;

                        return (
                          <div
                            key={order.id}
                            className="relative p-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2"
                          >
                            <MissionCardFrame />
                            <div className="relative z-10 flex items-center gap-2 min-w-0">
                              <RankMedallion rank={rank} />
                              {emblem ? (
                                <div className="w-8 h-8 rounded-md border border-[#E5A93B] mat-wood-dark p-1 shrink-0">
                                  <OrderEmblem emblem={emblem} className="w-full h-full" />
                                </div>
                              ) : (
                                <div className="w-8 h-8 rounded-md border border-[#E5A93B] mat-wood-dark flex items-center justify-center shrink-0">
                                  <Shield className="w-4 h-4 text-[#FDE68A]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1 min-w-0">
                                  <span className="px-1 rounded-[2px] bg-[#8c4b07] text-[#fef3c7] font-mono font-black text-[7.5px] shrink-0">
                                    {order.tag}
                                  </span>
                                  <span className="font-serif font-black text-[11px] text-[#2d1204] truncate">
                                    {order.name}
                                  </span>
                                </div>
                                <div className="text-[8.5px] font-mono text-[#6e3e1b]">
                                  {memberCount} miembros · {order.totalPower.toLocaleString()} PDR
                                </div>
                              </div>
                            </div>

                            <div className="relative z-10 text-right shrink-0 font-mono tabular-nums">
                              <div className="text-[11px] font-black text-[#8c3b07]">
                                {order.trophies.toLocaleString()}
                              </div>
                              <div className="text-[8px] font-bold text-[#6e3e1b]">TROFEOS</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ================= PESTAÑA 4: SOLICITUDES & MI PERFIL ================= */}
              {activeTab === 'requests' && (
                <div className="space-y-2.5">
                  {/* Mi tarjeta / lema */}
                  <div className="p-2.5 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-[#f6e3c2] shadow-[0_3px_0_#160702] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif font-black text-[11px] text-[#fae59a]">
                        Tu Carta de Aventurero
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setMottoDraft(socialState.playerMotto);
                          setEditingMotto((v) => !v);
                        }}
                        className="text-[9px] font-mono font-bold text-[#FDE68A] hover:underline cursor-pointer"
                      >
                        {editingMotto ? 'Cancelar' : 'Editar lema'}
                      </button>
                    </div>
                    {editingMotto ? (
                      <form onSubmit={handleSaveMotto} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={mottoDraft}
                          maxLength={64}
                          onChange={(e) => setMottoDraft(e.target.value)}
                          className="flex-1 h-[26px] px-2 rounded bg-[#220e05] border border-[#8E6232] text-[#FEF3C7] text-[10px] outline-none focus:border-[#F5C542]"
                        />
                        <button
                          type="submit"
                          className="h-[26px] px-2 rounded mat-emerald border border-[#103824] text-white font-serif font-black text-[9.5px] cursor-pointer"
                        >
                          Guardar
                        </button>
                      </form>
                    ) : (
                      <p className="text-[10px] italic text-[#f6e3c2]/90">"{socialState.playerMotto}"</p>
                    )}
                  </div>

                  {/* Solicitudes Recibidas */}
                  <div className="space-y-1.5">
                    <div className="text-[10.5px] font-serif font-black text-[#2d1204] border-b border-[#7a3e1a]/25 pb-0.5">
                      Solicitudes Recibidas ({incomingList.length})
                    </div>
                    {incomingList.length === 0 ? (
                      <div className="relative p-4 rounded-[11px] bg-white border-2 border-[#2A1407] text-center text-[10px] text-[#6e3e1b] italic">
                        <MissionCardFrame />
                        <span className="relative z-10">No tienes solicitudes de amistad pendientes.</span>
                      </div>
                    ) : (
                      incomingList.map((req) => (
                        <div
                          key={req.id}
                          className="relative p-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2"
                        >
                          <MissionCardFrame />
                          <div className="relative z-10 flex items-center gap-2 min-w-0">
                            <img
                              src={req.avatarUrl}
                              alt={req.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-[7px] border border-[#c88a2e] object-cover bg-[#1a0b04] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-serif font-black text-[11px] text-[#2d1204] truncate">
                                {req.name}
                              </div>
                              <div className="text-[8.5px] font-mono text-[#6e3e1b]">
                                {req.uid} · Nv.{req.level} · {req.squadPower.toLocaleString()} PDR
                              </div>
                            </div>
                          </div>
                          <div className="relative z-10 flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleAcceptRequest(req)}
                              className="relative h-[26px] px-2 rounded-md border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[9px] shadow-[0_2px_0_#103824] cursor-pointer"
                            >
                              <EmeraldOrnament />
                              <span className="relative z-10">Aceptar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectRequest(req)}
                              className="h-[26px] w-[26px] rounded-md border-2 border-[#2A0B07] mat-crimson text-white flex items-center justify-center shadow-[0_2px_0_#2A0B07] cursor-pointer"
                              title="Rechazar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Solicitudes Enviadas */}
                  {outgoingList.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10.5px] font-serif font-black text-[#2d1204] border-b border-[#7a3e1a]/25 pb-0.5">
                        Solicitudes Enviadas ({outgoingList.length})
                      </div>
                      {outgoingList.map((req) => (
                        <div
                          key={req.id}
                          className="relative p-2 rounded-[11px] bg-white border-2 border-[#2A1407] flex items-center justify-between gap-2"
                        >
                          <MissionCardFrame />
                          <div className="relative z-10 flex items-center gap-2 min-w-0">
                            <img
                              src={req.avatarUrl}
                              alt={req.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-[6px] border border-[#7a4b1f]/75 object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-serif font-black text-[10.5px] text-[#2d1204] truncate">
                                {req.name}
                              </div>
                              <div className="text-[8.5px] font-mono text-[#6e3e1b]">{req.uid}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              socialService.cancelOutgoingRequest(req.id);
                              syncLocalState();
                            }}
                            className="relative z-10 px-2 py-1 rounded border border-[#8E6232] bg-[#F3E2C1] text-[#5A3114] font-serif font-black text-[9px] cursor-pointer hover:bg-[#e8ce9f]"
                          >
                            Cancelar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </ForgeMaskedSlider>
          </div>
        </div>

      {/* MODAL DE FICHA DE AVENTURERO (REMASTERIZADO CON LA NUEVA UI DE PAPEL Y REMACHES) */}
      {selectedPlayer && (
        <div
          className="fixed inset-0 z-[120] bg-[#120703]/75 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedPlayer(null)}
        >
          <div
            className="relative w-full max-w-[336px] rounded-[16px] border-[3px] border-[#2A1407] bg-gradient-to-b from-[#4A2511] via-[#3A1B0B] to-[#2B1206] p-2 shadow-[inset_0_2px_0_#8E5B32,0_12px_28px_rgba(0,0,0,0.8)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sello de lacre rojo para cerrar */}
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setSelectedPlayer(null);
              }}
              title="Cerrar ficha"
              aria-label="Cerrar ficha"
              className="absolute -top-3 -right-3 z-30 w-9 h-9 cursor-pointer hover:scale-106 active:scale-90 transition-transform focus-visible:outline-none"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.65)]"
              />
            </button>

            {/* Placa interior principal de papel con marco dorado y 4 remaches */}
            <div className="relative rounded-[11px] bg-[#FAF1DF] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF] overflow-hidden">
              <MissionCardFrame />

              {/* Cabecera heráldica azul zafiro (alto contraste y lectura inmediata) */}
              <div className="relative z-10 bg-gradient-to-b from-[#1e3a8a] via-[#1b347a] to-[#132559] border-b-2 border-[#2A1407] px-4 py-3.5 flex items-center gap-3 shadow-[inset_0_1.5px_0_rgba(255,244,210,0.28)]">
                <div className="relative w-14 h-14 rounded-[10px] border-2 border-[#E5A93B] bg-[#1a0b04] p-[2px] shadow-[0_3px_0_#140702] shrink-0">
                  <img
                    src={selectedPlayer.avatarUrl}
                    alt={selectedPlayer.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-[7px] object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/assets/portraits/edacorn_icono.webp';
                    }}
                  />
                  <span
                    className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#1a0b04] ${
                      selectedPlayer.online ? 'bg-[#22c55e]' : 'bg-[#94a3b8]'
                    }`}
                  />
                </div>

                <div className="min-w-0 flex-1 pr-4 space-y-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="font-serif font-black text-[18px] text-[#FFF8E1] tracking-normal leading-tight truncate [text-shadow:0_2px_0_#0f172a]">
                      {selectedPlayer.name}
                    </h3>
                    {selectedPlayer.orderTag && (
                      <span className="px-1.5 py-[2px] rounded-[4px] border border-[#2A1407] mat-brass bg-[#E5A93B] text-[#1F0B02] font-mono font-black text-[9.5px] shadow-[0_1px_0_#140702] shrink-0">
                        {selectedPlayer.orderTag}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono font-bold text-[#FEF08A] leading-tight truncate">
                    {selectedPlayer.uid} · Nv.{selectedPlayer.level}
                  </p>
                  <p className="text-[11px] font-serif font-semibold text-white/95 leading-tight truncate">
                    {selectedPlayer.title}
                  </p>
                </div>
              </div>

              {/* Cuerpo limpio de alta legibilidad sobre papel claro con remaches en cada placa */}
              <div className="relative z-10 p-3.5 space-y-2.5 text-[#1F0B02]">
                {/* Lema del aventurero */}
                <div className="relative px-4 py-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] text-center">
                  <MissionCardFrame />
                  <p className="relative z-10 font-serif italic font-bold text-[12px] text-[#2B1003] leading-snug">
                    "{selectedPlayer.motto}"
                  </p>
                </div>

                {/* 3 métricas grandes y nítidas con papel y remaches */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="relative px-2 py-3 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702]">
                    <MissionCardFrame />
                    <div className="relative z-10 flex flex-col items-center gap-1">
                      <Swords className="w-4 h-4 text-[#9a530b]" />
                      <span className="text-[9.5px] font-mono font-black tracking-wide text-[#6B3A14]">PODER</span>
                      <span className="font-mono font-black text-[13.5px] text-[#1F0B02] tabular-nums leading-none">
                        {selectedPlayer.squadPower.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="relative px-2 py-3 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702]">
                    <MissionCardFrame />
                    <div className="relative z-10 flex flex-col items-center gap-1">
                      <Trophy className="w-4 h-4 text-[#b45309]" />
                      <span className="text-[9.5px] font-mono font-black tracking-wide text-[#6B3A14]">TROFEOS</span>
                      <span className="font-mono font-black text-[13.5px] text-[#1F0B02] tabular-nums leading-none">
                        {selectedPlayer.trophies.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="relative px-2 py-3 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702]">
                    <MissionCardFrame />
                    <div className="relative z-10 flex flex-col items-center gap-1">
                      <Crown className="w-4 h-4 text-[#c2410c]" />
                      <span className="text-[9.5px] font-mono font-black tracking-wide text-[#6B3A14]">MIDAS</span>
                      <span className="font-mono font-black text-[13.5px] text-[#1F0B02] tabular-nums leading-none">
                        Piso {selectedPlayer.midasBestFloor}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Héroe insignia y Orden con papel y remaches */}
                <div className="relative px-3.5 py-2.5 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 text-[11px]">
                  <MissionCardFrame />
                  <span className="relative z-10 text-[#5A2A0A] font-medium truncate">
                    Héroe: <strong className="font-serif font-black text-[#1F0B02]">{selectedPlayer.favoriteHeroName}</strong>
                  </span>
                  <span className="relative z-10 inline-flex items-center gap-1 font-serif font-black text-[#8c4b07] shrink-0">
                    <Shield className="w-3.5 h-3.5" />
                    {selectedPlayer.orderName || 'Sin Orden'}
                  </span>
                </div>

                {/* Botones de acción más grandes y legibles */}
                {!selectedPlayer.isCurrentPlayer && (
                  <div className="flex items-center gap-2 pt-0.5">
                    {socialState.friendIds.includes(selectedPlayer.id) ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(selectedPlayer)}
                        className="flex-1 h-[40px] rounded-[9px] border-2 border-[#2A0B07] mat-crimson text-white font-serif font-black text-[12px] shadow-[0_3px_0_#2A0B07] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <UserMinus className="w-4 h-4" />
                        Eliminar Amigo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendRequest(selectedPlayer)}
                        className="relative flex-1 h-[40px] rounded-[9px] border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[12px] shadow-[0_3px_0_#103824] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <EmeraldOrnament />
                        <UserPlus className="relative z-10 w-4 h-4" />
                        <span className="relative z-10">Añadir Amigo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setSelectedPlayer(null);
                        navigateTo('pits');
                      }}
                      className="relative flex-1 h-[40px] rounded-[9px] border-2 border-[#2A1407] mat-brass text-[#1F0B02] font-serif font-black text-[12px] shadow-[0_3px_0_#160702] hover:brightness-105 active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <BrassOrnament />
                      <Swords className="relative z-10 w-4 h-4" />
                      <span className="relative z-10">Los Pozos</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
