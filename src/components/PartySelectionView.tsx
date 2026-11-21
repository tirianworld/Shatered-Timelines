import React, { useState, useEffect, useMemo } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Check, X } from 'lucide-react';
import { CANONICAL_HEROES_LIST, CanonicalHeroItem } from './HeroesView';
import { getHeroLuck, getDrinkingDifficultyFromLuck } from '../utils/heroLuck';

const STORAGE_PARTIES_KEY = 'cdd_gacha_v2_party_presets_v4';
const STORAGE_T2_PARTIES_KEY = 'cdd_gacha_v2_t2_party_presets_v1';
const LEGACY_STORAGE_PARTIES_KEY = 'cdd_gacha_v2_party_presets_v3';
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

interface PartySelectionViewProps {
  onClose?: () => void;
}

export const PartySelectionView: React.FC<PartySelectionViewProps> = ({ onClose }) => {
  const {
    team,
    setEntireTeam,
    goBack,
    heroes: ownedHeroes,
    pendingMissionLaunch,
    setPendingMissionLaunch,
    setSelectedCombatMissionId,
    setSelectedCombatDifficulty,
    soloMissionHeroId,
    setSoloMissionHeroId,
    navigateTo,
  } = useGame();

  const isTome2Mission = Boolean(pendingMissionLaunch?.missionId?.startsWith('t2_'));
  const isDoorBreachMission = pendingMissionLaunch?.missionId === 'm21c_forzar_puerta';
  const isSingleHeroMission =
    pendingMissionLaunch?.missionId === 'm10e_taberna_duergar' || isDoorBreachMission;

  const activeStorageKey = isTome2Mission ? STORAGE_T2_PARTIES_KEY : STORAGE_PARTIES_KEY;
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

  const [activePreset, setActivePreset] = useState<number>(0);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);

  // Al abrir la pestaña, sincroniza el equipo de combate con el preset inicial
  // descartando cualquier héroe que no pertenezca al tomo o no esté desbloqueado.
  useEffect(() => {
    const first = parties[0] || [];
    if (isTome2Mission) {
      const safeT2 = first.map((id) => (id && albaDoradaSet.has(id) ? id : null));
      setEntireTeam(safeT2.some((id) => id) ? safeT2 : [...DEFAULT_ALBA_DORADA_PARTY]);
    } else {
      const safe = first.map((id) => (id && ownedHeroIds.has(id) ? id : null));
      setEntireTeam(safe.some((id) => id) ? safe : [...REFERENCE_PARTY]);
    }
  }, []);

  // Current active 4-hero slots
  const currentSlots = parties[activePreset] || [null, null, null, null];

  // Save parties to localStorage and sync current party with GameContext team
  const saveAndSyncParties = (newParties: (string | null)[][], presetIdx = activePreset) => {
    setParties(newParties);
    try {
      localStorage.setItem(activeStorageKey, JSON.stringify(newParties));
    } catch {
      // Ignore
    }
    const activeTeam = newParties[presetIdx] || [null, null, null, null];
    setEntireTeam(activeTeam);
  };

  // Switch between presets 1 to 5
  const handleSelectPreset = (idx: number) => {
    sound.playSFX('click');
    setActivePreset(idx);
    setSelectedSlotIndex(null);
    const presetTeam = parties[idx] || [null, null, null, null];
    setEntireTeam(presetTeam);
  };

  // Click on one of the 4 big slots
  const handleSlotClick = (slotIdx: number) => {
    sound.playSFX('click');
    if (selectedSlotIndex === slotIdx) {
      // If already selected and empty or occupied, keep selected or toggle
      setSelectedSlotIndex(null);
    } else {
      setSelectedSlotIndex(slotIdx);
    }
  };

  // Remove hero from specific slot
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
    saveAndSyncParties(newParties);
    if (selectedSlotIndex === slotIdx) {
      setSelectedSlotIndex(null);
    }
  };

  // Assign or remove hero from party when tapping in the bottom grid
  const handleHeroGridClick = (hero: CanonicalHeroItem) => {
    const existingSlotIdx = currentSlots.indexOf(hero.id);

    // If hero is already in the team -> remove them
    if (existingSlotIdx !== -1) {
      sound.playSFX('click');
      handleRemoveHero(existingSlotIdx);
      return;
    }

    sound.playSFX('coin');

    // Determine target slot
    let targetIdx = selectedSlotIndex;

    // If no slot explicitly selected or target slot is already filled and we want next available
    if (targetIdx === null || targetIdx < 0 || targetIdx >= 4) {
      const firstEmpty = currentSlots.findIndex((id) => id === null);
      targetIdx = firstEmpty !== -1 ? firstEmpty : 0;
    }

    const newParties = parties.map((p, pIdx) => {
      if (pIdx === activePreset) {
        const nextSlots = [...p];
        nextSlots[targetIdx!] = hero.id;
        return nextSlots;
      }
      return p;
    });

    saveAndSyncParties(newParties);

    // Advance selection to next empty slot if any
    const updatedSlots = newParties[activePreset];
    const nextEmpty = updatedSlots.findIndex((id, i) => id === null && i !== targetIdx);
    if (nextEmpty !== -1) {
      setSelectedSlotIndex(nextEmpty);
    } else {
      setSelectedSlotIndex(null);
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
        <div className="relative z-10 w-full bg-gradient-to-b from-[#120703]/90 via-[#120703]/70 to-transparent py-2 px-5 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-serif font-black text-amber-200 tracking-wide truncate drop-shadow">
              {isDoorBreachMission
                ? 'Forzar la Puerta · Elige 1 Héroe'
                : 'Concurso de Ultrak · Elige 1 Héroe'}
            </p>
            <p className="text-[10px] text-stone-300 truncate">
              {isDoorBreachMission
                ? 'Cuanta más Suerte tenga, más amplia y precisa será la zona iluminada'
                : 'Cuanta más Suerte tenga, más grande y pausada será la zona verde'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0 bg-[#1a0b05]/90 border border-amber-700/60 rounded-lg px-2 py-1">
            <img
              src="/assets/heropage/stat_suerte.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="w-3.5 h-3.5 object-contain"
            />
            <span className="text-[10px] font-black text-amber-300 font-mono tabular-nums">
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
          <div className="relative w-full rounded-2xl overflow-hidden p-3 bg-[#150804]/85 border-2 border-[#7a320f] shadow-[0_8px_20px_rgba(0,0,0,0.75)]">
            {selectedSoloCanonical ? (
              <div className="flex items-center gap-3">
                <div className="relative w-24 aspect-[480/653] shrink-0">
                  <div className="absolute inset-x-[8%] top-[7%] bottom-[17%] bg-[#14262c] overflow-hidden">
                    <img
                      src={selectedSoloCanonical.portrait}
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
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                      Representante Único
                    </span>
                    <h3 className="font-serif font-black text-base text-amber-100 truncate">
                      {selectedSoloCanonical.name}
                    </h3>
                    <p className="text-[11px] text-stone-300 truncate">
                      {selectedSoloCanonical.title}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div className="rounded-lg bg-[#140602]/90 border border-[#5a240c] px-2 py-1.5 flex items-center gap-1.5">
                      <img
                        src="/assets/heropage/stat_suerte.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="block text-[9px] text-stone-400 uppercase font-bold leading-none">
                          Suerte
                        </span>
                        <span className="font-mono text-xs font-black text-amber-300 tabular-nums">
                          {selectedSoloLuck}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#140602]/90 border border-[#5a240c] px-2 py-1.5">
                      <span className="block text-[9px] text-stone-400 uppercase font-bold leading-none">
                        Zona Verde
                      </span>
                      <span className="font-mono text-xs font-black text-emerald-300 tabular-nums">
                        {selectedSoloDifficulty.zoneDegrees}°
                      </span>
                    </div>
                  </div>

                  <p className="text-[10.5px] font-bold text-emerald-300 truncate">
                    {selectedSoloDifficulty.luckTierLabel} · Aguja {selectedSoloDifficulty.speedDegPerSec}°/s
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-28 flex items-center justify-center text-xs font-bold text-amber-300">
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
              const hero = CANONICAL_HEROES_LIST.find((h) => h.id === heroId);
              const isSelected = selectedSlotIndex === slotIdx;

              return (
                <div
                  key={slotIdx}
                  onClick={() => handleSlotClick(slotIdx)}
                  className={`relative aspect-[480/580] cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? 'scale-[1.03] drop-shadow-[0_0_14px_rgba(245,158,11,0.9)]'
                      : 'hover:scale-[1.015] drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]'
                  }`}
                >
                  {/* Dark Slate Inner Portrait Window */}
                  <div
                    className={`absolute inset-x-[7.5%] top-[6.8%] bottom-[16.5%] overflow-hidden ${
                      isSelected ? 'ring-2 ring-amber-400' : ''
                    } ${hero ? 'bg-[#14262c]' : 'bg-[#122228]/95'}`}
                  >
                    {hero ? (
                      <img
                        src={hero.portrait}
                        alt={hero.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top select-none pointer-events-none"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center">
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
                        {isSelected && (
                          <span className="text-[9px] font-bold text-amber-300 mt-1 animate-pulse tracking-wide">
                            Elige héroe
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Carved Wood & Brass Frame Overlay with Bottom Parchment Nameplate */}
                  <img
                    src="/assets/items/party_slot_frame.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none z-10"
                  />

                  {/* Remove Button on Top Right inside portrait frame */}
                  {hero && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveHero(slotIdx);
                      }}
                      className="absolute top-[9%] right-[10%] z-30 w-5 h-5 rounded-full bg-[#1a0a04]/90 border border-amber-400/90 text-amber-200 hover:bg-red-900 hover:border-red-400 hover:text-white flex items-center justify-center shadow transition-transform active:scale-95 cursor-pointer"
                      title="Quitar del equipo"
                    >
                      <X className="w-2.5 h-2.5 stroke-[3]" />
                    </button>
                  )}

                  {/* Hero Name Centered Inside Bottom Parchment Plaque */}
                  <div className="absolute inset-x-[21%] bottom-[4.8%] h-[11%] flex items-center justify-center z-20 pointer-events-none">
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
                const inTeam = isSingleHeroMission
                  ? selectedSoloHeroId === hero.id
                  : currentSlots.includes(hero.id);
                const heroObj = ownedHeroById.get(hero.id);
                const heroLuckValue = getHeroLuck(heroObj);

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
                    className={`relative aspect-square cursor-pointer transition-transform duration-100 active:scale-95 hover:scale-105 select-none ${
                      inTeam ? 'ring-2 ring-emerald-400 rounded-lg scale-[0.98]' : ''
                    }`}
                    title={
                      isSingleHeroMission
                        ? `${hero.name} · Suerte ${heroLuckValue}`
                        : `${hero.name} (${hero.rarity} - ${hero.attribute})`
                    }
                  >
                    {/* Hero Portrait contained neatly inside the frame */}
                    <div className="absolute inset-[2.5px] rounded-[4px] overflow-hidden bg-[#18110c] flex items-center justify-center">
                      <img
                        src={hero.portrait}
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

                    {/* In-Team Indicator Checkmark Badge */}
                    {inTeam && (
                      <div className="absolute top-0.5 left-0.5 z-30 w-3.5 h-3.5 rounded-full bg-emerald-600 border border-white flex items-center justify-center text-white shadow">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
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
            className={`w-full rounded-xl border-2 py-2.5 font-serif font-black text-sm tracking-wide transition-all duration-150 active:scale-[0.98] ${
              hasHeroInParty
                ? 'bg-gradient-to-b from-[#d97706] to-[#92400e] border-[#f59e0b] text-amber-50 shadow-[0_4px_14px_rgba(217,119,6,0.45)] cursor-pointer hover:from-[#f59e0b] hover:to-[#b45309]'
                : 'bg-[#2b0d04] border-[#6d2a0e] text-stone-500 cursor-not-allowed'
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
