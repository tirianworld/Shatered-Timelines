import React, { useState, useEffect, useMemo } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Plus, Sparkles } from 'lucide-react';
import { CANONICAL_HEROES_LIST, CanonicalHeroItem } from './HeroesView';
import { getHeroLuck, getDrinkingDifficultyFromLuck } from '../utils/heroLuck';
import {
  computeSupportStatBonus,
  getSupportSynergy,
} from '../utils/partySupport';
import { getHeroEffectivePortrait } from '../data/heroSkins';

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
}

export const PartySelectionView: React.FC<PartySelectionViewProps> = ({ onClose: _onClose }) => {
  const {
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
                ? slotList.map((id) => (typeof id === 'string' && albaDoradaSet.has(id) ? id : null))
                : [null, null, null, null]
            );
          }
          return parsed;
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

    // Default: Party 1 initialized with current team (or Gromock if empty), others empty
    const defaultParty1 = team.length === 4 ? [...team] : ['gromock', null, null, null];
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
              if (typeof id !== 'string') return null;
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

  const sanitizePresetSupports = (
    mainSlots: (string | null)[],
    rawSupports: (string | null)[]
  ): (string | null)[] => {
    const usedIds = new Set(mainSlots.filter((id): id is string => Boolean(id)));
    return [0, 1, 2, 3].map((idx) => {
      const mainId = mainSlots[idx];
      const supId = rawSupports[idx] ?? null;
      if (!mainId || !supId) return null;
      const isAllowed = isTome2Mission ? albaDoradaSet.has(supId) : ownedHeroIds.has(supId);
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
    if (!pendingMissionLaunch) return;
    sound.playSFX('click');
    const { missionId, destination, difficultyTier = 1 } = pendingMissionLaunch;
    setSelectedCombatDifficulty(difficultyTier);
    if (isSingleHeroMission) {
      if (!selectedSoloHeroId) return;
      setSoloMissionHeroId(selectedSoloHeroId);
    }
    setSelectedCombatMissionId(missionId);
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
        src="/assets/items/party_selection_bg.webp"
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
          <div className="relative w-full rounded-[12px] overflow-hidden p-3 mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#7C4623,0_4px_0_#160702]">
            {selectedSoloCanonical ? (
              <div className="flex items-center gap-3">
                <div className="relative w-24 aspect-[480/653] shrink-0">
                  <div className="absolute inset-x-[8%] top-[7%] bottom-[17%] bg-[#14262c] overflow-hidden">
                    <img
                      src={getHeroEffectivePortrait(
                        selectedSoloCanonical.id,
                        selectedSoloCanonical.portrait,
                        equippedSkins
                      )}
                      alt={selectedSoloCanonical.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top select-none pointer-events-none"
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
        <div className="relative z-10 mx-6 sm:mx-7 mt-1 mb-1.5 shrink-0">
          <div className="grid grid-cols-2 gap-2.5 w-full">
            {[0, 1, 2, 3].map((slotIdx) => {
              const heroId = currentSlots[slotIdx];
              const hero = heroId
                ? CANONICAL_HEROES_LIST.find((h) => h.id === heroId) ?? null
                : null;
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
                      ? 'scale-[1.03] drop-shadow-[0_4px_0_#160702] ring-2 ring-[#F5C542] rounded-xl'
                      : isSupportSelected
                      ? 'scale-[1.02] drop-shadow-[0_4px_0_#160702] ring-2 ring-[#38BDF8] rounded-xl'
                      : 'hover:scale-[1.015] drop-shadow-[0_4px_0_#160702]'
                  }`}
                >
                  {/* Masked Main Hero Portrait Layer (cannot bleed into support box or frame border) */}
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
                        isMainSelected ? 'ring-2 ring-amber-400' : ''
                      } ${hero ? 'bg-[#14262c]' : 'bg-[#122228]/95'}`}
                    >
                      {hero ? (
                        <img
                          src={getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins)}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top select-none pointer-events-none"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center pt-[24%]">
                          <div className="relative w-9 h-9 flex items-center justify-center">
                            <img
                              src="/assets/items/party_preset_seal.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-contain opacity-45 pointer-events-none"
                            />
                            <span className="relative z-10 text-amber-200/55 font-serif font-black text-xs select-none">
                              {slotIdx + 1}
                            </span>
                          </div>
                          {isMainSelected && (
                            <span className="text-[9px] font-bold text-amber-300 mt-1 animate-pulse tracking-wide">
                              Elige héroe
                            </span>
                          )}
                        </div>
                      )}

                      {/* Compact Support Stat Transfer Indicator (Bottom-Left inside portrait window) */}
                      {supportBonus && (
                        <div
                          className={`absolute bottom-1 left-1 z-20 px-1 py-0.5 rounded-[4px] border flex items-center gap-0.5 pointer-events-none shadow ${
                            supportBonus.hasSynergy
                              ? 'bg-[#2a1605]/90 border-amber-400 text-amber-200'
                              : 'bg-[#0b1b24]/90 border-sky-400/75 text-sky-200'
                          }`}
                        >
                          {supportBonus.hasSynergy && (
                            <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                          )}
                          <span className="text-[8.5px] font-black leading-none font-mono tabular-nums">
                            +{supportBonus.transferPct}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Masked Square Top-Left Support Portrait Layer (strictly clipped to the 1:1 square cutout) */}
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
                            className={`w-3 h-3 stroke-[2.6] ${
                              isSupportSelected
                                ? 'text-amber-300 animate-pulse'
                                : hero
                                ? 'text-amber-200/85'
                                : 'text-stone-500'
                            }`}
                          />
                          {hero && (
                            <span className="text-[6px] font-black tracking-tight text-amber-200/80 uppercase">
                              SUP
                            </span>
                          )}
                        </div>
                      )}

                      {/* Active Selection / Synergy Highlight inside the carved square support window */}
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

                  {/* Unified Carved Wood & Brass Frame Overlay (Main + Integrated Square Support Cutout + Parchment Nameplate) */}
                  <img
                    src="/assets/items/party_slot_frame_integrated.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none z-20"
                  />

                  {/* Synergy Badge tucked cleanly on the bottom-right corner of the square support cutout */}
                  {supportHero && supportBonus?.hasSynergy && (
                    <span className="absolute left-[29.5%] top-[23%] z-30 w-3.5 h-3.5 rounded-[4px] mat-brass border border-[#2A1407] text-[#230e03] flex items-center justify-center shadow-[0_1px_0_#160702] pointer-events-none">
                      <Sparkles className="w-2.5 h-2.5 stroke-[2.5]" />
                    </span>
                  )}

                  {/* Clickable Hitbox over Integrated Square Support Window */}
                  <button
                    type="button"
                    onClick={(e) => handleSupportBoxClick(e, slotIdx)}
                    aria-label={hero ? `Asignar Support a ${hero.name}` : 'Ranura de Support'}
                    className="absolute left-[9.5%] top-[6.5%] w-[28%] h-[23.5%] z-30 cursor-pointer bg-transparent"
                    title={
                      !hero
                        ? 'Asigna primero un héroe principal'
                        : supportHero && supportBonus
                        ? `Support: ${supportHero.name} (+${supportBonus.hpBonus} PV, +${supportBonus.attackBonus} ATQ, +${supportBonus.defenseBonus} DEF${
                            supportBonus.synergyLabel ? ` · Sinergia: ${supportBonus.synergyLabel}` : ''
                          })`
                        : `Asignar Support a ${hero.name}`
                    }
                  />

                  {/* Hero Name Centered Inside Bottom Parchment Plaque */}
                  <div className="absolute inset-x-[21%] bottom-[4.8%] h-[11%] flex items-center justify-center z-30 pointer-events-none">
                    <span className="text-[10px] font-black text-[#2a1106] font-serif tracking-wide truncate leading-none">
                      {hero ? hero.name : `Ranura ${slotIdx + 1}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPACT SUPPORT & SYNERGY INFO STRIP (Visible when inspecting/assigning a slot) */}
      {activeInspectInfo && (
        <div className="relative z-10 mx-5 mb-1 px-2.5 py-1.5 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex-1">
            {activeInspectInfo.bonus && activeInspectInfo.supportCanonical ? (
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span className="text-[10px] font-serif font-black text-[#FDE68A] truncate">
                  {activeInspectInfo.supportCanonical.name} → {activeInspectInfo.mainCanonical.name}
                </span>
                {activeInspectInfo.bonus.hasSynergy && activeInspectInfo.bonus.synergyLabel ? (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-[#240F04] mat-brass bg-[#E5A93B] border border-[#2A1407] rounded px-1 py-0.5 leading-none">
                    <Sparkles className="w-2.5 h-2.5 shrink-0" />
                    {activeInspectInfo.bonus.synergyLabel} ({activeInspectInfo.bonus.transferPct}%)
                  </span>
                ) : (
                  <span className="text-[9px] font-bold text-[#7DD3FC] leading-none">
                    Support ({activeInspectInfo.bonus.transferPct}%)
                  </span>
                )}
                <span className="text-[9.5px] font-mono font-bold text-[#6EE7B7] tabular-nums">
                  +{activeInspectInfo.bonus.hpBonus} PV · +{activeInspectInfo.bonus.attackBonus} ATQ · +{activeInspectInfo.bonus.defenseBonus} DEF
                </span>
              </div>
            ) : (
              <p className="text-[10px] font-bold text-[#F5DEB3] truncate">
                Support para <span className="text-[#FDE68A]">{activeInspectInfo.mainCanonical.name}</span>: elige abajo (+10% stats · <span className="text-[#FDE68A]">✦ +20% Sinergia</span>)
              </p>
            )}
          </div>
          {activeInspectInfo.supportCanonical && (
            <button
              type="button"
              onClick={() => handleRemoveSupport(activeInspectInfo.slotIdx)}
              className="shrink-0 px-2 py-0.5 rounded-[6px] mat-crimson bg-[#B93829] hover:bg-[#CE4130] border-2 border-[#2A0B07] text-[9.5px] font-serif font-black text-white shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer"
            >
              Quitar
            </button>
          )}
        </div>
      )}

      {/* 3. BOTTOM SECTION: 5-COLUMN HERO CARDS GRID IN CARVED WOOD ROSTER PANEL */}
      <div className="relative z-10 flex-1 min-h-0 mx-5 mb-2 flex flex-col">
        <div className="relative w-full h-full px-4 py-3.5 flex flex-col min-h-0 drop-shadow-[0_8px_18px_rgba(0,0,0,0.85)]">
          {/* Carved Wood & Brass-Riveted Tray Frame */}
          <img
            src="/assets/items/party_roster_panel.webp"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0"
          />

          {/* Scrollable Hero Cards Area */}
          <div className="relative z-10 flex-1 w-full overflow-y-auto no-scrollbar pt-0.5">
            <div className="grid grid-cols-5 gap-1 sm:gap-1.5 pb-1.5">
              {CANONICAL_HEROES_LIST.filter((h) =>
                isTome2Mission ? albaDoradaSet.has(h.id) : ownedHeroIds.has(h.id)
              ).map((hero) => {
                const inSupportTeam = !isSingleHeroMission && currentSupports.includes(hero.id);
                const heroObj = ownedHeroById.get(hero.id);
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
                      } else {
                        handleHeroGridClick(hero);
                      }
                    }}
                    className={`relative aspect-square transition-transform duration-100 select-none ${
                      isSelfTargetInSupportMode
                        ? 'opacity-40 cursor-not-allowed'
                        : 'cursor-pointer active:scale-95 hover:scale-105'
                    } ${
                      inSupportTeam
                        ? 'ring-2 ring-sky-400 rounded-lg scale-[0.98]'
                        : synergyPreview?.hasSynergy
                        ? 'ring-2 ring-amber-400/90 rounded-lg'
                        : ''
                    }`}
                    title={
                      isSingleHeroMission
                        ? `${hero.name} · Suerte ${heroLuckValue}`
                        : synergyPreview?.hasSynergy
                        ? `${hero.name} · Sinergia: ${synergyPreview.label} (+20%)`
                        : `${hero.name} (${hero.rarity} - ${hero.attribute})`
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

                    {/* Luck Badge in Solo Drinking Contest Mode */}
                    {isSingleHeroMission && (
                      <div className="absolute inset-x-0.5 bottom-0.5 z-20 rounded bg-black/85 border border-amber-700/60 px-1 py-0.5 flex items-center justify-center gap-0.5 pointer-events-none">
                        <img
                          src="/assets/heropage/stat_suerte.webp"
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-2.5 h-2.5 object-contain shrink-0"
                        />
                        <span className="font-mono text-[9px] font-black text-amber-200 leading-none tabular-nums">
                          {heroLuckValue}
                        </span>
                      </div>
                    )}

                    {/* Synergy Highlight Star in Support Selection Mode */}
                    {!isSingleHeroMission && synergyPreview?.hasSynergy && (
                      <div
                        className="absolute bottom-0.5 left-0.5 z-30 px-1 py-0.5 rounded bg-amber-500 border border-amber-200 flex items-center justify-center text-[#240f03] shadow pointer-events-none"
                        title={`Sinergia: ${synergyPreview.label}`}
                      >
                        <Sparkles className="w-2.5 h-2.5 stroke-[2.5]" />
                      </div>
                    )}

                    {/* In-Support Badge */}
                    {inSupportTeam && (
                      <div className="absolute top-0.5 left-0.5 z-30 px-1 py-0.5 rounded bg-sky-600 border border-white flex items-center justify-center text-[7px] font-black text-white leading-none shadow">
                        SUP
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. CONFIRMAR EQUIPO Y ENTRAR A LA MISIÓN ELEGIDA */}
      {pendingMissionLaunch && (
        <div className="relative z-10 mx-4 mb-2 shrink-0">
          <button
            type="button"
            onClick={handleConfirmMission}
            disabled={!hasHeroInParty}
            className={`w-full rounded-[10px] border-2 py-2.5 font-serif font-black text-sm tracking-wide transition-transform ${
              hasHeroInParty
                ? 'mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] active:translate-y-0.5 cursor-pointer'
                : 'mat-wood-dark bg-[#36190A] border-[#2A1407] text-[#B08A5E] opacity-75 cursor-not-allowed'
            }`}
          >
            {hasHeroInParty
              ? isDoorBreachMission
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
