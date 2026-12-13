import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Plus, Sparkles, RefreshCw, Upload, Users, X, Star, Check } from 'lucide-react';
import { CANONICAL_HEROES_LIST, CanonicalHeroItem } from './HeroesView';
import { getHeroLuck, getDrinkingDifficultyFromLuck } from '../utils/heroLuck';
import {
  computeSupportStatBonus,
  getSupportSynergy,
} from '../utils/partySupport';
import { getHeroEffectivePortrait } from '../data/heroSkins';
import { TEMPORARILY_DISABLED_HERO_IDS } from '../data/heroesData';
import { getHeroPartyPose } from '../data/heroPartyPoses';
import {
  buildSupportEntryFromHero,
  getOrCreatePlayerSupportUid,
  loadCommunitySupports,
  publishMySupportHero,
  type CommunitySupportEntry,
} from '../services/githubSupportService';

const STORAGE_FRIEND_SUPPORT_KEY = 'cdd_gacha_v2_selected_friend_support_v1';

/**
 * Estrellas doradas dispuestas en arco siguiendo exactamente la curva superior
 * del marco tallado del nombre (party_slot_frame / party_slot_frame_integrated).
 */
const renderNameplateArcStars = (count: number, sizeClass: string = 'w-[10px] h-[10px]') => {
  const safeCount = Math.min(5, Math.max(1, Math.round(count)));
  const spreadPct = safeCount === 1 ? 0 : Math.min(25, (safeCount - 1) * 6.2);
  const crestBottomPct = 25.6;
  const archDropPct = safeCount <= 2 ? 1.4 : 3.2;

  return (
    <div className="pointer-events-none absolute inset-0 z-25">
      {Array.from({ length: safeCount }).map((_, idx) => {
        const t = safeCount === 1 ? 0 : (idx / (safeCount - 1)) * 2 - 1;
        const leftPct = 50 + t * spreadPct;
        const bottomPct = crestBottomPct - t * t * archDropPct;
        const rotateDeg = t * 14;
        return (
          <Star
            key={idx}
            className={`absolute ${sizeClass} fill-[#F5C542] text-[#361505] stroke-[1.8] drop-shadow-[0_1px_2px_rgba(16,6,2,0.95)]`}
            style={{
              left: `${leftPct}%`,
              bottom: `${bottomPct}%`,
              transform: `translate(-50%, 50%) rotate(${rotateDeg}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};

const STORAGE_PARTIES_KEY = 'cdd_gacha_v2_party_presets_v4';
const STORAGE_T2_PARTIES_KEY = 'cdd_gacha_v2_t2_party_presets_v1';
const STORAGE_SUPPORTS_KEY = 'cdd_gacha_v2_party_supports_v1';
const STORAGE_T2_SUPPORTS_KEY = 'cdd_gacha_v2_t2_party_supports_v1';
const REFERENCE_PARTY = ['edacorn', 'arlem_diaz', 'magordito', 'pepe_loux'];
const ALBA_DORADA_HERO_IDS = [
  'prometeo',
  'raxxar',
  'barled',
  'ragnavaldr',
  'kairon',
  'smurph_draco',
] as const;
const DEFAULT_ALBA_DORADA_PARTY: (string | null)[] = ['prometeo', 'raxxar', 'barled', 'ragnavaldr'];
const EMPTY_PRESETS = (): (string | null)[][] => [
  [null, null, null, null],
  [null, null, null, null],
  [null, null, null, null],
  [null, null, null, null],
  [null, null, null, null],
];

type SelectionTarget =
  | { type: 'main'; slotIdx: number }
  | { type: 'support'; slotIdx: number }
  | null;

interface PartySelectionViewProps {
  onClose?: () => void;
  pvpLaunch?: {
    onConfirm: (heroIds: string[]) => void;
    buttonLabel?: string;
  };
}

export const PartySelectionView: React.FC<PartySelectionViewProps> = ({
  onClose: _onClose,
  pvpLaunch,
}) => {
  const {
    playerName,
    team,
    setEntireTeam,
    teamSupports,
    setEntireTeamSupports,
    heroes: ownedHeroes,
    pendingMissionLaunch,
    setPendingMissionLaunch,
    setSelectedCombatMissionId,
    setSelectedCombatDifficulty,
    soloMissionHeroId,
    setSoloMissionHeroId,
    navigateTo,
    equippedSkins,
  } = useGame();

  const isTome2Mission = Boolean(pendingMissionLaunch?.missionId?.startsWith('t2_'));
  const isDoorBreachMission = pendingMissionLaunch?.missionId === 'm21c_forzar_puerta';
  const isSingleHeroMission =
    pendingMissionLaunch?.missionId === 'm10e_taberna_duergar' || isDoorBreachMission;

  const activeStorageKey = isTome2Mission ? STORAGE_T2_PARTIES_KEY : STORAGE_PARTIES_KEY;
  const activeSupportsStorageKey = isTome2Mission ? STORAGE_T2_SUPPORTS_KEY : STORAGE_SUPPORTS_KEY;
  const albaDoradaSet = useMemo(() => new Set<string>(ALBA_DORADA_HERO_IDS), []);

  // Los equipos del Tomo I admiten héroes desbloqueados; en el Tomo II solo participa Alba Dorada.
  const ownedHeroIds = useMemo(() => new Set(ownedHeroes.map((h) => h.id)), [ownedHeroes]);
  const ownedHeroById = useMemo(
    () => new Map(ownedHeroes.map((h) => [h.id, h])),
    [ownedHeroes]
  );

  const [selectedSoloHeroId, setSelectedSoloHeroId] = useState<string | null>(() => {
    if (soloMissionHeroId && ownedHeroes.some((h) => h.id === soloMissionHeroId)) {
      return soloMissionHeroId;
    }
    const sorted = [...ownedHeroes].sort((a, b) => getHeroLuck(b) - getHeroLuck(a));
    return sorted[0]?.id ?? null;
  });

  useEffect(() => {
    if (!isSingleHeroMission) return;
    if (selectedSoloHeroId && ownedHeroIds.has(selectedSoloHeroId)) return;
    const sorted = [...ownedHeroes].sort((a, b) => getHeroLuck(b) - getHeroLuck(a));
    setSelectedSoloHeroId(sorted[0]?.id ?? null);
  }, [isSingleHeroMission, selectedSoloHeroId, ownedHeroIds, ownedHeroes]);

  // 5 Party Presets (each with 4 slots)
  const [parties, setParties] = useState<(string | null)[][]>(() => {
    try {
      const saved = localStorage.getItem(activeStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 5) {
          if (isTome2Mission) {
            return parsed.map((slotList) =>
              Array.isArray(slotList)
                ? slotList.map((id) =>
                    typeof id === 'string' && albaDoradaSet.has(id) && !TEMPORARILY_DISABLED_HERO_IDS.has(id)
                      ? id
                      : null
                  )
                : [null, null, null, null]
            );
          }
          return parsed.map((slotList) =>
            Array.isArray(slotList)
              ? slotList.map((id) =>
                  typeof id === 'string' && !TEMPORARILY_DISABLED_HERO_IDS.has(id) ? id : null
                )
              : [null, null, null, null]
          );
        }
      }
    } catch {
      // Ignore JSON error
    }

    if (isTome2Mission) {
      return [
        [...DEFAULT_ALBA_DORADA_PARTY],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
        [null, null, null, null],
      ];
    }

    // Default: Party 1 initialized with current team (or Edacorn if empty), others empty
    const defaultParty1 = team.length === 4 ? [...team] : ['edacorn', null, null, null];
    return [
      defaultParty1,
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null],
    ];
  });

  // 5 Support Presets (4 support hero slots matching each party preset)
  const [supportPresets, setSupportPresets] = useState<(string | null)[][]>(() => {
    try {
      const saved = localStorage.getItem(activeSupportsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 5) {
          return parsed.map((slotList) => {
            if (!Array.isArray(slotList)) return [null, null, null, null];
            return slotList.slice(0, 4).map((id) => {
              if (typeof id !== 'string' || TEMPORARILY_DISABLED_HERO_IDS.has(id)) return null;
              if (isTome2Mission) return albaDoradaSet.has(id) ? id : null;
              return id;
            });
          });
        }
      }
    } catch {
      // Ignore JSON error
    }

    const base = EMPTY_PRESETS();
    if (!isTome2Mission && teamSupports.length === 4) {
      base[0] = [...teamSupports];
    }
    return base;
  });

  const [activePreset, setActivePreset] = useState<number>(0);
  const [selectionTarget, setSelectionTarget] = useState<SelectionTarget>(null);
  const [soloPickerOpen, setSoloPickerOpen] = useState<boolean>(false);
  const [pickerSourceTab, setPickerSourceTab] = useState<'own' | 'community'>('own');
  const [communitySupports, setCommunitySupports] = useState<CommunitySupportEntry[]>([]);
  const [communitySource, setCommunitySource] = useState<'github' | 'local'>('local');
  const [communityGithubCount, setCommunityGithubCount] = useState<number>(0);
  const [isLoadingCommunity, setIsLoadingCommunity] = useState<boolean>(false);
  const [communityAttrFilter, setCommunityAttrFilter] = useState<string>('ALL');
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isSharingHero, setIsSharingHero] = useState<boolean>(false);
  const [selectedFriendSupport, setSelectedFriendSupport] = useState<CommunitySupportEntry | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_FRIEND_SUPPORT_KEY);
      return raw ? (JSON.parse(raw) as CommunitySupportEntry) : null;
    } catch {
      return null;
    }
  });

  const playerSupportUid = useMemo(() => getOrCreatePlayerSupportUid(), []);

  const refreshCommunitySupports = useCallback(async () => {
    setIsLoadingCommunity(true);
    try {
      const res = await loadCommunitySupports(playerSupportUid);
      setCommunitySupports(res.entries);
      setCommunitySource(res.source);
      setCommunityGithubCount(res.githubCount);
    } finally {
      setIsLoadingCommunity(false);
    }
  }, [playerSupportUid]);

  useEffect(() => {
    refreshCommunitySupports();
  }, [refreshCommunitySupports]);

  const handleSelectFriendSupport = (entry: CommunitySupportEntry) => {
    sound.playSFX('coin');
    if (selectedFriendSupport?.id === entry.id) {
      setSelectedFriendSupport(null);
      try {
        localStorage.removeItem(STORAGE_FRIEND_SUPPORT_KEY);
      } catch {
        // ignore
      }
      return;
    }
    setSelectedFriendSupport(entry);
    try {
      localStorage.setItem(STORAGE_FRIEND_SUPPORT_KEY, JSON.stringify(entry));
    } catch {
      // ignore
    }

    // Si el usuario tiene una casilla abierta en el menú de asignación, asigna también este héroe aliado ahí
    if (selectionTarget?.type === 'main') {
      const targetIdx = selectionTarget.slotIdx;
      const newParties = parties.map((p, pIdx) => {
        if (pIdx !== activePreset) return p;
        const nextSlots = p.map((id) => (id === entry.heroId ? null : id));
        nextSlots[targetIdx] = entry.heroId;
        return nextSlots;
      });
      saveAndSyncAll(newParties, supportPresets);
      setSelectionTarget(null);
    } else if (selectionTarget?.type === 'support') {
      const targetIdx = selectionTarget.slotIdx;
      const mainId = currentSlots[targetIdx];
      if (mainId && mainId !== entry.heroId) {
        const newSupports = supportPresets.map((supList, pIdx) => {
          if (pIdx !== activePreset) return supList;
          const nextSup = supList.map((id) => (id === entry.heroId ? null : id));
          nextSup[targetIdx] = entry.heroId;
          return nextSup;
        });
        saveAndSyncAll(parties, newSupports);
        setSelectionTarget(null);
      }
    }
  };

  const handlePublishMyLeadHero = async () => {
    const leadId = currentSlots.find((id): id is string => Boolean(id)) ?? ownedHeroes[0]?.id;
    const leadHero = leadId ? ownedHeroById.get(leadId) ?? ownedHeroes[0] : ownedHeroes[0];
    if (!leadHero || isSharingHero) return;
    sound.playSFX('powerup');
    setIsSharingHero(true);
    setShareFeedback(null);
    try {
      const entry = buildSupportEntryFromHero(
        leadHero,
        playerSupportUid,
        playerName || 'Aventurero',
        equippedSkins[leadHero.id]
      );
      const res = await publishMySupportHero(entry);
      setShareFeedback(res.message);
      await refreshCommunitySupports();
      window.setTimeout(() => setShareFeedback(null), 3500);
    } finally {
      setIsSharingHero(false);
    }
  };

  const getHeroLiveMeta = (heroId: string, canonical: CanonicalHeroItem) => {
    const friendMatch =
      selectedFriendSupport && selectedFriendSupport.heroId === heroId ? selectedFriendSupport : null;
    const owned = ownedHeroById.get(heroId);
    if (friendMatch && !owned) {
      return {
        level: friendMatch.level,
        stars: friendMatch.stars,
        cc: friendMatch.cc,
        isFriend: true,
        ownerName: friendMatch.ownerName,
      };
    }
    const level = owned?.level ?? canonical.level ?? 1;
    const stars = Math.min(5, Math.max(1, owned?.stars ?? (canonical.rarity === 'SSR' ? 5 : canonical.rarity === 'SR' ? 4 : 3)));
    const hp = owned ? Math.round(owned.stats.maxHp) : canonical.hp;
    const atk = owned ? Math.round(owned.stats.attack) : canonical.attack;
    const def = owned ? Math.round(owned.stats.defense) : canonical.defense;
    const cc = Math.max(
      canonical.cc,
      Math.round(hp * 0.4 + atk * 2.2 + def * 1.8 + (level - 1) * 45 + stars * 100)
    );
    return {
      level,
      stars,
      cc,
      isFriend: Boolean(friendMatch),
      ownerName: friendMatch?.ownerName ?? null,
    };
  };

  const filteredCommunitySupports = useMemo(() => {
    const list = isTome2Mission
      ? communitySupports.filter((e) => albaDoradaSet.has(e.heroId))
      : communitySupports;
    if (communityAttrFilter === 'ALL') return list;
    return list.filter((e) => e.attribute.toLowerCase() === communityAttrFilter.toLowerCase());
  }, [communitySupports, communityAttrFilter, isTome2Mission, albaDoradaSet]);

  const sanitizePresetSupports = (
    mainSlots: (string | null)[],
    rawSupports: (string | null)[]
  ): (string | null)[] => {
    const usedIds = new Set(mainSlots.filter((id): id is string => Boolean(id)));
    return [0, 1, 2, 3].map((idx) => {
      const mainId = mainSlots[idx];
      const supId = rawSupports[idx] ?? null;
      if (!mainId || !supId) return null;
      const isFriendHero = selectedFriendSupport?.heroId === supId;
      const isAllowed = isFriendHero || (isTome2Mission ? albaDoradaSet.has(supId) : ownedHeroIds.has(supId));
      if (!isAllowed || usedIds.has(supId)) return null;
      usedIds.add(supId);
      return supId;
    });
  };

  // Al abrir la pestaña, sincroniza el equipo y supports de combate con el preset inicial
  // descartando cualquier héroe que no pertenezca al tomo o no esté desbloqueado.
  useEffect(() => {
    const first = parties[0] || [];
    const resolvedMain = isTome2Mission
      ? (() => {
          const safeT2 = first.map((id) => (id && albaDoradaSet.has(id) ? id : null));
          return safeT2.some((id) => id) ? safeT2 : [...DEFAULT_ALBA_DORADA_PARTY];
        })()
      : (() => {
          const safe = first.map((id) => (id && ownedHeroIds.has(id) ? id : null));
          return safe.some((id) => id) ? safe : [...REFERENCE_PARTY];
        })();

    setEntireTeam(resolvedMain);
    const sanitizedSupports = sanitizePresetSupports(resolvedMain, supportPresets[0] || []);
    setEntireTeamSupports(sanitizedSupports);
  }, []);

  // Current active 4-hero slots & 4 support slots
  const currentSlots = parties[activePreset] || [null, null, null, null];
  const currentSupports = supportPresets[activePreset] || [null, null, null, null];

  const totalPartyCc = useMemo(() => {
    return currentSlots.reduce((sum, heroId) => {
      if (!heroId) return sum;
      const canonical = CANONICAL_HEROES_LIST.find((h) => h.id === heroId);
      if (!canonical) return sum;
      return sum + getHeroLiveMeta(heroId, canonical).cc;
    }, 0);
  }, [currentSlots, ownedHeroById, selectedFriendSupport]);

  // Save parties + supports to localStorage and sync active preset with GameContext
  const saveAndSyncAll = (
    newParties: (string | null)[][],
    newSupportPresets: (string | null)[][],
    presetIdx = activePreset
  ) => {
    setParties(newParties);
    setSupportPresets(newSupportPresets);
    try {
      localStorage.setItem(activeStorageKey, JSON.stringify(newParties));
      localStorage.setItem(activeSupportsStorageKey, JSON.stringify(newSupportPresets));
    } catch {
      // Ignore storage errors
    }
    const activeTeam = newParties[presetIdx] || [null, null, null, null];
    const activeSupports = sanitizePresetSupports(
      activeTeam,
      newSupportPresets[presetIdx] || [null, null, null, null]
    );
    setEntireTeam(activeTeam);
    setEntireTeamSupports(activeSupports);
  };

  // Switch between presets 1 to 5
  const handleSelectPreset = (idx: number) => {
    sound.playSFX('click');
    setActivePreset(idx);
    setSelectionTarget(null);
    const presetTeam = parties[idx] || [null, null, null, null];
    const presetSupports = sanitizePresetSupports(
      presetTeam,
      supportPresets[idx] || [null, null, null, null]
    );
    setEntireTeam(presetTeam);
    setEntireTeamSupports(presetSupports);
  };

  // Click on one of the 4 big hero slots (main selection)
  const handleSlotClick = (slotIdx: number) => {
    sound.playSFX('click');
    if (selectionTarget?.type === 'main' && selectionTarget.slotIdx === slotIdx) {
      setSelectionTarget(null);
    } else {
      setSelectionTarget({ type: 'main', slotIdx });
    }
  };

  // Click on the top-right square Support box inside a hero slot
  const handleSupportBoxClick = (e: React.MouseEvent, slotIdx: number) => {
    e.stopPropagation();
    const mainHeroId = currentSlots[slotIdx];
    if (!mainHeroId) {
      // Sin héroe principal en esa ranura, primero selecciona la ranura principal
      sound.playSFX('click');
      setSelectionTarget({ type: 'main', slotIdx });
      return;
    }
    sound.playSFX('click');
    if (selectionTarget?.type === 'support' && selectionTarget.slotIdx === slotIdx) {
      setSelectionTarget(null);
    } else {
      setSelectionTarget({ type: 'support', slotIdx });
    }
  };

  // Clear Support hero from a slot
  const handleRemoveSupport = (slotIdx: number) => {
    sound.playSFX('click');
    const newSupportPresets = supportPresets.map((supList, pIdx) => {
      if (pIdx !== activePreset) return supList;
      const next = [...supList];
      next[slotIdx] = null;
      return next;
    });
    saveAndSyncAll(parties, newSupportPresets);
  };

  // Remove main hero from specific slot (and clear their support slot)
  const handleRemoveHero = (slotIdx: number) => {
    sound.playSFX('click');
    const newParties = parties.map((p, pIdx) => {
      if (pIdx === activePreset) {
        const nextSlots = [...p];
        nextSlots[slotIdx] = null;
        return nextSlots;
      }
      return p;
    });
    const newSupportPresets = supportPresets.map((supList, pIdx) => {
      if (pIdx === activePreset) {
        const nextSup = [...supList];
        nextSup[slotIdx] = null;
        return nextSup;
      }
      return supList;
    });
    saveAndSyncAll(newParties, newSupportPresets);
    if (selectionTarget?.slotIdx === slotIdx) {
      setSelectionTarget(null);
    }
  };

  // Assign or remove hero (either main slot or support slot) when tapping in bottom grid
  const handleHeroGridClick = (hero: CanonicalHeroItem) => {
    // MODO SUPPORT: asignar/quitar héroe como support del slot seleccionado
    if (selectionTarget?.type === 'support') {
      const targetSlotIdx = selectionTarget.slotIdx;
      const mainHeroId = currentSlots[targetSlotIdx];

      // No puede ser support de sí mismo
      if (!mainHeroId || mainHeroId === hero.id) {
        sound.playSFX('click');
        return;
      }

      // Si ya es el support asignado a esa ranura -> quitarlo
      if (currentSupports[targetSlotIdx] === hero.id) {
        handleRemoveSupport(targetSlotIdx);
        return;
      }

      sound.playSFX('coin');

      // Quita este héroe de cualquier otro slot principal o support en el preset activo para evitar duplicados
      const newParties = parties.map((p, pIdx) => {
        if (pIdx !== activePreset) return p;
        return p.map((id) => (id === hero.id ? null : id));
      });
      const newSupportPresets = supportPresets.map((supList, pIdx) => {
        if (pIdx !== activePreset) return supList;
        const nextSup = supList.map((id, i) => {
          if (newParties[pIdx][i] === null) return null;
          return id === hero.id ? null : id;
        });
        nextSup[targetSlotIdx] = hero.id;
        return nextSup;
      });

      saveAndSyncAll(newParties, newSupportPresets);
      return;
    }

    // MODO PRINCIPAL: asignar o quitar héroe del equipo principal
    const existingMainIdx = currentSlots.indexOf(hero.id);

    // Si el héroe ya está en el equipo principal -> quitarlo
    if (existingMainIdx !== -1) {
      handleRemoveHero(existingMainIdx);
      return;
    }

    sound.playSFX('coin');

    let targetIdx = selectionTarget?.type === 'main' ? selectionTarget.slotIdx : null;
    if (targetIdx === null || targetIdx < 0 || targetIdx >= 4) {
      const firstEmpty = currentSlots.findIndex((id) => id === null);
      targetIdx = firstEmpty !== -1 ? firstEmpty : 0;
    }

    const newParties = parties.map((p, pIdx) => {
      if (pIdx !== activePreset) return p;
      const nextSlots = [...p];
      nextSlots[targetIdx!] = hero.id;
      return nextSlots;
    });

    // Si estaba asignado como support en otra ranura, lo liberamos al promoverlo a principal
    const newSupportPresets = supportPresets.map((supList, pIdx) => {
      if (pIdx !== activePreset) return supList;
      return supList.map((id, idx) => {
        if (idx === targetIdx && id === hero.id) return null;
        if (id === hero.id) return null;
        return id;
      });
    });

    saveAndSyncAll(newParties, newSupportPresets);

    const updatedSlots = newParties[activePreset];
    const nextEmpty = updatedSlots.findIndex((id, i) => id === null && i !== targetIdx);
    if (nextEmpty !== -1) {
      setSelectionTarget({ type: 'main', slotIdx: nextEmpty });
    } else {
      setSelectionTarget(null);
    }
  };

  // Confirma el equipo (o campeón único) y arranca la misión que quedó pendiente al elegirla.
  const handleConfirmMission = () => {
    if (pvpLaunch) {
      sound.playSFX('click');
      const selectedIds = currentSlots.filter((id): id is string => Boolean(id));
      if (selectedIds.length === 0) return;
      setEntireTeam(currentSlots);
      pvpLaunch.onConfirm(selectedIds);
      return;
    }
    if (!pendingMissionLaunch) return;
    sound.playSFX('click');

    const { missionId, destination, difficultyTier = 1, heroIds } = pendingMissionLaunch;
    setSelectedCombatDifficulty(difficultyTier);

    setSelectedCombatMissionId(missionId);

    if (heroIds && heroIds.length > 0) {
      // Combo de héroe temporal: entrar directamente al combate sin selector de equipo.
      setEntireTeam(heroIds.map((id) => (id ? id : null)));
      setPendingMissionLaunch(null);
      navigateTo(destination, true);
      return;
    }

    if (isSingleHeroMission) {
      if (!selectedSoloHeroId) return;
      setSoloMissionHeroId(selectedSoloHeroId);
    }
    setPendingMissionLaunch(null);
    // Sustituye el selector en el historial: "Volver" desde la misión regresa a la lista.
    navigateTo(destination, true);
  };

  const selectedSoloCanonical = useMemo(
    () => CANONICAL_HEROES_LIST.find((h) => h.id === selectedSoloHeroId) ?? null,
    [selectedSoloHeroId]
  );
  const selectedSoloHeroObj = selectedSoloHeroId ? ownedHeroById.get(selectedSoloHeroId) ?? null : null;
  const selectedSoloLuck = getHeroLuck(selectedSoloHeroObj);
  const selectedSoloDifficulty = getDrinkingDifficultyFromLuck(selectedSoloLuck);

  const hasHeroInParty = isSingleHeroMission
    ? selectedSoloHeroId !== null
    : currentSlots.some((id) => id !== null);

  // Datos de contexto para la barra informativa cuando un slot o support está seleccionado
  const activeInspectInfo = useMemo(() => {
    if (isSingleHeroMission || !selectionTarget) return null;
    const slotIdx = selectionTarget.slotIdx;
    const mainHeroId = currentSlots[slotIdx];
    const mainCanonical = mainHeroId
      ? CANONICAL_HEROES_LIST.find((h) => h.id === mainHeroId) ?? null
      : null;
    if (!mainCanonical) return null;

    const supportId = currentSupports[slotIdx];
    const supportCanonical = supportId
      ? CANONICAL_HEROES_LIST.find((h) => h.id === supportId) ?? null
      : null;
    const supportLive = supportId ? ownedHeroById.get(supportId) : null;
    const bonus = supportId
      ? computeSupportStatBonus(mainCanonical.id, supportLive ?? supportCanonical)
      : null;

    return {
      mode: selectionTarget.type,
      slotIdx,
      mainCanonical,
      supportCanonical,
      bonus,
    };
  }, [isSingleHeroMission, selectionTarget, currentSlots, currentSupports, ownedHeroById]);

  return (
    <div className="relative w-full h-full flex flex-col select-none overflow-hidden bg-[#1a0a04]">
      {/* Cozy Expedition War-Table & Lanterns Backdrop */}
      <img
        src="/assets/items/party_selection_bg_v2.webp"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
      />

      {/* 1. TOP PARTY PRESETS BAR OR SOLO CHAMPION HEADER */}
      {isSingleHeroMission ? (
        <div className="relative z-10 w-full mat-wood-oak bg-[#4A2511] border-b-2 border-[#2A1407] py-2 px-5 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-serif font-black text-[#FDE68A] tracking-wide truncate">
              {isDoorBreachMission
                ? 'Forzar la Puerta · Elige 1 Héroe'
                : 'Concurso de Ultrak · Elige 1 Héroe'}
            </p>
            <p className="text-[10px] text-[#F5DEB3] truncate">
              {isDoorBreachMission
                ? 'Cuanta más Suerte tenga, más amplia y precisa será la zona iluminada'
                : 'Cuanta más Suerte tenga, más grande y pausada será la zona verde'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0 mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] rounded-[7px] px-2 py-1">
            <img
              src="/assets/heropage/stat_suerte.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="w-3.5 h-3.5 object-contain"
            />
            <span className="text-[10px] font-black text-[#FDE68A] font-mono tabular-nums">
              {selectedSoloLuck}
            </span>
          </div>
        </div>
      ) : (
        <div className="relative z-10 w-full pt-2 pb-1 px-16 flex flex-col items-center justify-center gap-1 shrink-0">
          <div className="flex items-center justify-center gap-1.5 max-w-[190px] mx-auto">
            {[0, 1, 2, 3, 4].map((idx) => {
              const isCurrent = activePreset === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectPreset(idx)}
                  className={`relative w-8 h-8 flex items-center justify-center cursor-pointer transition-transform duration-150 active:scale-95 ${
                    isCurrent
                      ? 'scale-110 drop-shadow-[0_2px_6px_rgba(245,158,11,0.55)]'
                      : 'opacity-90 hover:opacity-100 hover:scale-105 drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]'
                  }`}
                  title={`Equipo ${idx + 1}`}
                >
                  <img
                    src={
                      isCurrent
                        ? '/assets/items/party_preset_seal_active.webp'
                        : '/assets/items/party_preset_seal.webp'
                    }
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                  <span
                    className={`relative z-10 font-serif tabular-nums text-xs sm:text-sm leading-none ${
                      isCurrent
                        ? 'text-[#2a1106] font-black drop-shadow-[0_1px_0_rgba(255,235,180,0.65)]'
                        : 'text-amber-100/90 font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
          {isTome2Mission && (
            <p className="text-[10px] font-bold tracking-wide text-amber-300/95 text-center leading-tight drop-shadow">
              Tomo II · Alba Dorada (nombre provisional)
            </p>
          )}
        </div>
      )}

      {/* 2. TOP SECTION: SOLO CHAMPION SLOT OR 2x2 PARTY SLOTS */}
      {isSingleHeroMission ? (
        <div className="relative z-10 mx-4 mt-1 mb-1.5 shrink-0">
          <div
            onClick={() => {
              sound.playSFX('click');
              setSoloPickerOpen((prev) => !prev);
            }}
            className="relative w-full rounded-[12px] overflow-hidden p-3 mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#7C4623,0_4px_0_#160702] cursor-pointer"
          >
            {selectedSoloCanonical ? (
              <div className="flex items-center gap-3">
                <div className="relative w-24 aspect-[480/653] shrink-0">
                  <div className="absolute inset-x-[8%] top-[7%] bottom-[17%] bg-[#14262c] overflow-hidden">
                    <img
                      src={getHeroPartyPose(
                        selectedSoloCanonical.id,
                        getHeroEffectivePortrait(
                          selectedSoloCanonical.id,
                          selectedSoloCanonical.portrait,
                          equippedSkins
                        ),
                        equippedSkins
                      )}
                      alt={selectedSoloCanonical.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain object-bottom pt-1 select-none pointer-events-none"
                    />
                  </div>
                  <img
                    src="/assets/items/party_slot_frame.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
                  />
                  <div className="absolute inset-x-[20%] bottom-[5%] h-[11%] flex items-center justify-center z-20 pointer-events-none">
                    <span className="text-[9px] font-black text-[#2b1206] font-serif truncate">
                      {selectedSoloCanonical.name}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#E5A93B] block">
                      Representante Único
                    </span>
                    <h3 className="font-serif font-black text-base text-[#FDE68A] truncate">
                      {selectedSoloCanonical.name}
                    </h3>
                    <p className="text-[11px] text-[#F5DEB3] truncate">
                      {selectedSoloCanonical.title}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div className="rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] px-2 py-1.5 flex items-center gap-1.5">
                      <img
                        src="/assets/heropage/stat_suerte.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="block text-[9px] text-[#E8CE9F] uppercase font-bold leading-none">
                          Suerte
                        </span>
                        <span className="font-mono text-xs font-black text-[#FDE68A] tabular-nums">
                          {selectedSoloLuck}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] px-2 py-1.5">
                      <span className="block text-[9px] text-[#E8CE9F] uppercase font-bold leading-none">
                        Zona Verde
                      </span>
                      <span className="font-mono text-xs font-black text-[#6EE7B7] tabular-nums">
                        {selectedSoloDifficulty.zoneDegrees}°
                      </span>
                    </div>
                  </div>

                  <p className="text-[10.5px] font-bold text-[#6EE7B7] truncate">
                    {selectedSoloDifficulty.luckTierLabel} · Aguja {selectedSoloDifficulty.speedDegPerSec}°/s
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-28 flex items-center justify-center text-xs font-bold text-[#FDE68A]">
                {isDoorBreachMission
                  ? 'Elige 1 héroe abajo para forzar la puerta de Gabriel'
                  : 'Elige 1 héroe abajo para competir ante Ultrak'}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 4 Ranuras en 2 filas de 2 (~1.5x respecto al tamaño compacto, manteniendo el borde superior en mt-1) */
        <div className="relative z-10 mx-4 mt-1 mb-1.5 shrink-0">
          <div className="grid grid-cols-2 gap-2 w-full max-w-[276px] mx-auto">
            {[0, 1, 2, 3].map((slotIdx) => {
              const heroId = currentSlots[slotIdx];
              const hero = heroId
                ? CANONICAL_HEROES_LIST.find((h) => h.id === heroId) ?? null
                : null;
              const heroMeta = hero && heroId ? getHeroLiveMeta(heroId, hero) : null;
              const supportId = currentSupports[slotIdx];
              const supportHero = supportId
                ? CANONICAL_HEROES_LIST.find((h) => h.id === supportId) ?? null
                : null;
              const supportLive = supportId ? ownedHeroById.get(supportId) : null;
              const supportBonus =
                hero && supportHero
                  ? computeSupportStatBonus(hero.id, supportLive ?? supportHero)
                  : null;

              const isMainSelected =
                selectionTarget?.type === 'main' && selectionTarget.slotIdx === slotIdx;
              const isSupportSelected =
                selectionTarget?.type === 'support' && selectionTarget.slotIdx === slotIdx;

              return (
                <div
                  key={slotIdx}
                  onClick={() => handleSlotClick(slotIdx)}
                  className={`relative aspect-[480/580] cursor-pointer transition-all duration-150 ${
                    isMainSelected
                      ? 'scale-[1.03] drop-shadow-[0_0_10px_rgba(250,204,21,0.75)]'
                      : isSupportSelected
                      ? 'scale-[1.03] drop-shadow-[0_0_10px_rgba(56,189,248,0.75)]'
                      : 'hover:scale-[1.02] drop-shadow-[0_4px_0_#160702]'
                  }`}
                >
                  {/* Masked Main Hero Vertical Pose Layer */}
                  <div
                    style={{
                      maskImage: 'url(/assets/items/party_slot_main_mask.webp)',
                      WebkitMaskImage: 'url(/assets/items/party_slot_main_mask.webp)',
                      maskSize: '100% 100%',
                      WebkitMaskSize: '100% 100%',
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                    }}
                    className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
                  >
                    <div
                      className={`absolute inset-x-[9%] top-[6.8%] bottom-[16.5%] overflow-hidden ${
                        hero ? 'bg-[#14262c]' : 'bg-[#122228]/95'
                      }`}
                    >
                      {hero ? (
                        <img
                          src={getHeroPartyPose(
                            hero.id,
                            getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins),
                            equippedSkins
                          )}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain object-bottom scale-[1.06] pt-1 select-none pointer-events-none"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center pt-[22%]">
                          <div className="relative w-7 h-7 flex items-center justify-center">
                            <img
                              src="/assets/items/party_preset_seal.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-contain opacity-45 pointer-events-none"
                            />
                            <span className="relative z-10 text-amber-200/60 font-serif font-black text-[10px] select-none">
                              {slotIdx + 1}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Nivel grabado directamente en tipografía serif dorada (sin popup flotante) */}
                      {hero && heroMeta && (
                        <span
                          className="absolute top-[3px] right-[4px] z-20 font-serif font-black text-[8.5px] text-[#F4E1C1] leading-none pointer-events-none tabular-nums"
                          style={{ textShadow: '0 1px 2px #140802, 0 0 4px rgba(20,8,2,0.9)' }}
                        >
                          Nv.{heroMeta.level}
                        </span>
                      )}

                      {/* Indicador sutil de bonus/aliado en la esquina inferior (las estrellas van en arco sobre el marco del nombre) */}
                      {hero && heroMeta && (heroMeta.isFriend || supportBonus) && (
                        <div className="absolute inset-x-0 bottom-1 z-20 flex items-center justify-end px-1.5 pointer-events-none">
                          {heroMeta.isFriend ? (
                            <span
                              className="font-serif font-black text-[7px] uppercase tracking-wider text-[#F4E1C1] leading-none"
                              style={{ textShadow: '0 1px 2px #140802' }}
                            >
                              Aliado
                            </span>
                          ) : supportBonus ? (
                            <span
                              className="font-serif font-black text-[7.5px] text-[#FDE68A] leading-none tabular-nums"
                              style={{ textShadow: '0 1px 2px #140802' }}
                            >
                              +{supportBonus.transferPct}%
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Masked Square Top-Left Support Portrait Layer */}
                  <div
                    style={{
                      maskImage: 'url(/assets/items/party_slot_support_mask.webp)',
                      WebkitMaskImage: 'url(/assets/items/party_slot_support_mask.webp)',
                      maskSize: '100% 100%',
                      WebkitMaskSize: '100% 100%',
                      maskRepeat: 'no-repeat',
                      WebkitMaskRepeat: 'no-repeat',
                    }}
                    className="absolute inset-0 z-10 overflow-hidden pointer-events-none"
                  >
                    <div
                      className={`absolute left-[11.2%] top-[8%] w-[24.8%] h-[20.6%] overflow-hidden flex items-center justify-center transition-all duration-150 ${
                        !hero
                          ? 'bg-[#101c22]/90 opacity-65'
                          : isSupportSelected
                          ? 'bg-[#1b313c]'
                          : supportHero
                          ? 'bg-[#131d22]'
                          : 'bg-[#101c22]/95'
                      }`}
                    >
                      {supportHero ? (
                        <img
                          src={getHeroEffectivePortrait(
                            supportHero.id,
                            supportHero.portrait,
                            equippedSkins
                          )}
                          alt={supportHero.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top select-none pointer-events-none"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center leading-none">
                          <Plus
                            className={`w-2.5 h-2.5 stroke-[2.8] ${
                              isSupportSelected
                                ? 'text-amber-300 animate-pulse'
                                : hero
                                ? 'text-amber-200/85'
                                : 'text-stone-500'
                            }`}
                          />
                        </div>
                      )}

                      {(isSupportSelected || supportBonus?.hasSynergy) && (
                        <div
                          className={`absolute inset-0 pointer-events-none ${
                            isSupportSelected
                              ? 'ring-2 ring-inset ring-[#F5C542] bg-[#FEF08A]/15'
                              : 'ring-1 ring-inset ring-[#F59E0B]/85'
                          }`}
                        />
                      )}
                    </div>
                  </div>

                  {/* Unified Carved Wood & Brass Frame Overlay */}
                  <img
                    src="/assets/items/party_slot_frame_integrated.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none z-20"
                  />

                  {/* Synergy Sparkle */}
                  {supportHero && supportBonus?.hasSynergy && (
                    <span className="absolute left-[28.5%] top-[22%] z-30 w-2.5 h-2.5 rounded-[3px] mat-brass border border-[#2A1407] text-[#230e03] flex items-center justify-center shadow pointer-events-none">
                      <Sparkles className="w-1.5 h-1.5 stroke-[2.5]" />
                    </span>
                  )}

                  {/* Clickable Hitbox over Integrated Square Support Window */}
                  <button
                    type="button"
                    onClick={(e) => handleSupportBoxClick(e, slotIdx)}
                    aria-label={hero ? `Asignar Support a ${hero.name}` : 'Ranura de Support'}
                    className="absolute left-[8%] top-[5%] w-[32%] h-[26%] z-30 cursor-pointer bg-transparent"
                    title={
                      !hero
                        ? 'Asigna primero un héroe principal'
                        : supportHero && supportBonus
                        ? `Support: ${supportHero.name} (+${supportBonus.hpBonus} PV, +${supportBonus.attackBonus} ATQ, +${supportBonus.defenseBonus} DEF)`
                        : `Asignar Support a ${hero.name}`
                    }
                  />

                  {/* Hero Name Centered Inside Bottom Parchment Plaque */}
                  <div className="absolute inset-x-[17%] bottom-[4.6%] h-[11%] flex items-center justify-center z-30 pointer-events-none">
                    <span className="text-[9px] font-black text-[#2a1106] font-serif tracking-tight truncate leading-none">
                      {hero ? hero.name : `Ranura ${slotIdx + 1}`}
                    </span>
                  </div>

                  {/* Estrellas formando un arco rodeando la curva superior del marco del nombre */}
                  {hero && heroMeta && renderNameplateArcStars(heroMeta.stars, 'w-[10px] h-[10px]')}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. PANEL DE ASIGNACIÓN (Siempre visible por defecto con pestañas Mis Héroes / Otros Usuarios) */}
      <div className="relative z-10 flex-1 min-h-0 mx-4 mb-2 flex flex-col">
        {/* Cabecera con pestañas Mis Héroes / Otros Usuarios */}
        {!isSingleHeroMission && (
          <div className="flex items-center gap-1 mb-1 px-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setPickerSourceTab('own');
              }}
              className={`px-2.5 py-1 rounded-t-lg border-2 border-b-0 text-[10px] font-serif font-black tracking-wide transition-colors cursor-pointer ${
                pickerSourceTab === 'own'
                  ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04]'
                  : 'mat-wood-dark bg-[#2c1307] border-[#2A1407] text-amber-200/80 hover:text-amber-100'
              }`}
            >
              Mis Héroes
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setPickerSourceTab('community');
              }}
              className={`px-2.5 py-1 rounded-t-lg border-2 border-b-0 text-[10px] font-serif font-black tracking-wide flex items-center gap-1 transition-colors cursor-pointer ${
                pickerSourceTab === 'community'
                  ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04]'
                  : 'mat-wood-dark bg-[#2c1307] border-[#2A1407] text-[#E8CE9F]/85 hover:text-[#FDE68A]'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>Otros Usuarios</span>
            </button>
          </div>
        )}

        <div className="relative w-full flex-1 min-h-0 px-3.5 py-3 flex flex-col drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)]">
          {/* Carved Wood & Brass-Riveted Tray Frame */}
          <img
            src="/assets/items/party_roster_panel.webp"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
          />

          {!isSingleHeroMission && pickerSourceTab === 'community' ? (
            /* PESTAÑA OTROS USUARIOS: solo las tarjetas verticales de héroes con marco de madera */
            <div className="relative z-10 flex-1 w-full overflow-y-auto no-scrollbar pt-0.5">
                <div className="grid grid-cols-3 gap-1.5 pb-1.5">
                  {filteredCommunitySupports.map((entry) => {
                    const canonical = CANONICAL_HEROES_LIST.find((h) => h.id === entry.heroId);
                    if (!canonical) return null;
                    const isPicked = selectedFriendSupport?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleSelectFriendSupport(entry)}
                        className={`relative aspect-[480/653] transition-transform active:scale-95 cursor-pointer ${
                          isPicked
                            ? 'scale-[1.03] drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]'
                            : 'hover:scale-[1.02] drop-shadow-[0_4px_0_#160702]'
                        }`}
                      >
                        {/* Ventana interior del retrato vertical con estilo cálido madera/pergamino */}
                        <div
                          className="absolute inset-x-[8%] top-[7%] bottom-[17%] overflow-hidden"
                          style={{
                            background:
                              entry.rarity === 'SSR'
                                ? 'linear-gradient(180deg, #43230a 0%, #201106 60%, #120804 100%)'
                                : 'linear-gradient(180deg, #2b1a0e 0%, #180e07 65%, #100804 100%)',
                          }}
                        >
                          <img
                            src={getHeroPartyPose(entry.heroId, canonical.portrait)}
                            alt={entry.heroName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain object-bottom pt-2.5 pb-6 pointer-events-none select-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
                          />
                          {/* Nivel y dueño grabados arriba en serif cálida + orbe de atributo (sin chocar con el arco de estrellas abajo) */}
                          <div className="absolute inset-x-1.5 top-1 z-10 flex items-start justify-between gap-1 pointer-events-none">
                            <div className="flex flex-col leading-none min-w-0">
                              <span
                                className="font-serif font-black text-[8px] text-[#F4E1C1] tabular-nums"
                                style={{ textShadow: '0 1px 2px #140802, 0 0 4px rgba(20,8,2,0.9)' }}
                              >
                                Nv.{entry.level}
                              </span>
                              <span
                                className="font-serif font-bold text-[6.5px] text-[#E5A93B] truncate mt-[1px]"
                                style={{ textShadow: '0 1px 2px #140802' }}
                              >
                                {entry.ownerName}
                              </span>
                            </div>
                            <img
                              src={canonical.orb}
                              alt={entry.attribute}
                              className="w-3.5 h-3.5 object-contain drop-shadow shrink-0"
                            />
                          </div>
                        </div>
                        {/* Marco tallado en madera con esquinas de latón y placa de pergamino */}
                        <img
                          src="/assets/items/party_slot_frame.webp"
                          alt=""
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none z-20"
                        />
                        {/* Estrellas formando un arco rodeando el marco del nombre */}
                        {renderNameplateArcStars(entry.stars, 'w-[8.5px] h-[8.5px]')}
                        <div className="absolute inset-x-[17%] bottom-[4.8%] h-[11%] flex items-center justify-center z-30 pointer-events-none">
                          <span className="text-[8px] font-black text-[#2a1106] font-serif tracking-tight truncate leading-none">
                            {entry.heroName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Scrollable Hero Cards Area (Mis Héroes) */
              <div className="relative z-10 flex-1 w-full overflow-y-auto no-scrollbar pt-0.5">
                <div className="grid grid-cols-5 gap-1 sm:gap-1.5 pb-1.5">
                  {CANONICAL_HEROES_LIST.filter((h) =>
                    isTome2Mission ? albaDoradaSet.has(h.id) : ownedHeroIds.has(h.id)
                  ).map((hero) => {
                    const inSupportTeam = !isSingleHeroMission && currentSupports.includes(hero.id);
                    const inMainTeam = !isSingleHeroMission && currentSlots.includes(hero.id);
                    const heroObj = ownedHeroById.get(hero.id);
                    const heroMeta = getHeroLiveMeta(hero.id, hero);
                    const heroLuckValue = getHeroLuck(heroObj);

                    const targetMainIdForSupport =
                      !isSingleHeroMission && selectionTarget?.type === 'support'
                        ? currentSlots[selectionTarget.slotIdx]
                        : null;
                    const isSelfTargetInSupportMode =
                      Boolean(targetMainIdForSupport) && targetMainIdForSupport === hero.id;
                    const synergyPreview = targetMainIdForSupport
                      ? getSupportSynergy(targetMainIdForSupport, hero.id)
                      : null;

                    return (
                      <div
                        key={hero.id}
                        onClick={() => {
                          if (isSingleHeroMission) {
                            sound.playSFX('coin');
                            setSelectedSoloHeroId(hero.id);
                            setSoloPickerOpen(false);
                          } else {
                            handleHeroGridClick(hero);
                          }
                        }}
                        className={`relative aspect-square transition-transform duration-100 select-none ${
                          isSelfTargetInSupportMode
                            ? 'opacity-40 cursor-not-allowed'
                            : 'cursor-pointer active:scale-95 hover:scale-105'
                        } ${
                          inSupportTeam || inMainTeam || synergyPreview?.hasSynergy
                            ? 'drop-shadow-[0_0_6px_rgba(229,169,59,0.75)] scale-[0.98]'
                            : ''
                        }`}
                        title={
                          isSingleHeroMission
                            ? `${hero.name} · Nv.${heroMeta.level} · Suerte ${heroLuckValue}`
                            : synergyPreview?.hasSynergy
                            ? `${hero.name} · Nv.${heroMeta.level} · Sinergia: ${synergyPreview.label} (+20%)`
                            : `${hero.name} · Nv.${heroMeta.level} (${hero.rarity} - ${hero.attribute})`
                        }
                      >
                        {/* Hero Portrait contained neatly inside the frame */}
                        <div
                          className={`absolute inset-[2.5px] rounded-[4px] overflow-hidden flex items-center justify-center ${
                            hero.rarity === 'SSR'
                              ? 'bg-7ds-ssr'
                              : hero.rarity === 'R'
                              ? 'bg-7ds-r'
                              : 'bg-7ds-sr'
                          }`}
                        >
                          <img
                            src={getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins)}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center"
                          />
                        </div>

                        {/* Authentic Overlaid Rarity Frame PNG */}
                        <img
                          src={hero.frame}
                          alt={hero.rarity}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
                        />

                        {/* Top-Right Element Bead Orb */}
                        <img
                          src={hero.orb}
                          alt={hero.attribute}
                          referrerPolicy="no-referrer"
                          className="absolute top-0 right-0 w-[30%] h-[30%] object-contain z-20 pointer-events-none drop-shadow"
                        />

                        {/* Nivel grabado directamente en serif dorada (sin popup flotante) */}
                        {!inSupportTeam && !isSingleHeroMission && (
                          <span
                            className="absolute bottom-[3px] right-[4px] z-20 font-serif font-black text-[7.5px] text-[#F4E1C1] leading-none pointer-events-none tabular-nums"
                            style={{ textShadow: '0 1px 2px #140802, 0 0 3px #140802' }}
                          >
                            Nv.{heroMeta.level}
                          </span>
                        )}

                        {/* Luck Badge in Solo Drinking Contest Mode */}
                        {isSingleHeroMission && (
                          <div className="absolute inset-x-0.5 bottom-0.5 z-20 rounded mat-wood-dark border border-[#8A5A2B]/80 px-1 py-0.5 flex items-center justify-center gap-0.5 pointer-events-none">
                            <img
                              src="/assets/heropage/stat_suerte.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-2.5 h-2.5 object-contain shrink-0"
                            />
                            <span className="font-serif text-[9px] font-black text-[#F4E1C1] leading-none tabular-nums">
                              {heroLuckValue}
                            </span>
                          </div>
                        )}

                        {/* Synergy Highlight Star in Support Selection Mode */}
                        {!isSingleHeroMission && synergyPreview?.hasSynergy && (
                          <div
                            className="absolute bottom-0.5 left-0.5 z-30 px-1 py-0.5 rounded mat-brass border border-[#2A1407] flex items-center justify-center text-[#240f03] shadow pointer-events-none"
                            title={`Sinergia: ${synergyPreview.label}`}
                          >
                            <Sparkles className="w-2.5 h-2.5 stroke-[2.5]" />
                          </div>
                        )}

                        {/* In-Support Seal (estilo madera y latón del juego) */}
                        {inSupportTeam && (
                          <div className="absolute top-0.5 left-0.5 z-30 px-1 py-[1px] rounded-[3px] mat-wood-dark border border-[#E5A93B] flex items-center justify-center text-[6.5px] font-serif font-black text-[#FDE68A] leading-none shadow">
                            SUP
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
        </div>
      </div>

      {/* 4. CONFIRMAR EQUIPO Y ENTRAR A LA MISIÓN ELEGIDA (PvE o Pozos PvP) */}
      {(pendingMissionLaunch || pvpLaunch) && (
        <div className="relative z-10 mx-4 mb-2 shrink-0">
          <button
            type="button"
            data-party-confirm-btn="true"
            onClick={handleConfirmMission}
            disabled={!hasHeroInParty}
            className={`w-full rounded-[10px] border-2 py-2.5 font-serif font-black text-sm tracking-wide transition-transform ${
              hasHeroInParty
                ? 'mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] active:translate-y-0.5 cursor-pointer'
                : 'mat-wood-dark bg-[#36190A] border-[#2A1407] text-[#B08A5E] opacity-75 cursor-not-allowed'
            }`}
          >
            {hasHeroInParty
              ? pvpLaunch
                ? pvpLaunch.buttonLabel || 'Entrar a Los Pozos'
                : isDoorBreachMission
                ? 'Forzar la puerta'
                : isSingleHeroMission
                ? 'Comenzar concurso'
                : 'Comenzar misión'
              : isSingleHeroMission
              ? 'Elige un héroe'
              : 'Elige al menos un héroe'}
          </button>
        </div>
      )}
    </div>
  );
};
