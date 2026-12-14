import React, { useState, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import { AutoRepeatModal } from './AutoRepeatModal';
import {
  PERSEO_CHAPTER1_MISSIONS,
  PERSEO_M1_EPILOGUE_ID,
  PERSEO_M1_ID,
  PERSEO_M2_EPILOGUE_ID,
  PERSEO_M2_ID,
  PERSEO_M3_EPILOGUE_ID,
  PERSEO_M3_ID,
  PERSEO_QUEST_BOARD_BG,
  PerseoCatalogMission,
} from '../data/perseoStoryData';

interface PerseoQuestCatalogViewProps {
  onBackToLibrary: () => void;
}

export const PerseoQuestCatalogView: React.FC<PerseoQuestCatalogViewProps> = () => {
  const {
    questProgress,
    isMissionCompleted,
    setSelectedCombatMissionId,
    navigateTo,
    addGold,
    addCrystals,
    addShelfItem,
  } = useGame();

  const [chestClaimedCh1, setChestClaimedCh1] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_perseo_ch1_claimed') === 'true';
  });
  const [showChestModal, setShowChestModal] = useState(false);
  const [autoRepeatMission, setAutoRepeatMission] = useState<PerseoCatalogMission | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isContentDragging = useRef(false);
  const contentStartY = useRef(0);
  const contentStartScroll = useRef(0);

  const handleContentPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    isContentDragging.current = true;
    contentStartY.current = e.clientY;
    contentStartScroll.current = scrollContainerRef.current?.scrollTop || 0;
  };

  const handleContentPointerMove = (e: React.PointerEvent) => {
    if (!isContentDragging.current || !scrollContainerRef.current) return;
    const deltaY = e.clientY - contentStartY.current;
    scrollContainerRef.current.scrollTop = contentStartScroll.current - deltaY;
  };

  const handleContentPointerUp = () => {
    isContentDragging.current = false;
  };

  const playableMissions = PERSEO_CHAPTER1_MISSIONS.filter((m) => !m.comingSoon);
  const completedCount = playableMissions.filter((m) => isMissionCompleted(m.id)).length;
  const totalCount = playableMissions.length;
  const isChapterFullyCompleted = totalCount > 0 && completedCount >= totalCount;

  const getDifficultyColor = (diff: PerseoCatalogMission['difficulty']) => {
    switch (diff) {
      case 'Facil':
        return 'text-[#15803d]';
      case 'Normal':
        return 'text-[#0369a1]';
      case 'Dificil':
        return 'text-[#7e22ce]';
      case 'Extremo':
        return 'text-[#c2410c]';
      case 'Pesadilla':
        return 'text-[#b91c1c]';
      default:
        return 'text-[#15803d]';
    }
  };

  const handleLaunchMission = (mission: PerseoCatalogMission, replayEpilogue = false) => {
    if (mission.comingSoon) return;
    sound.playSFX('click');
    if (replayEpilogue && isMissionCompleted(mission.id)) {
      if (mission.id === PERSEO_M1_ID) {
        setSelectedCombatMissionId(PERSEO_M1_EPILOGUE_ID);
        navigateTo('story');
        return;
      }
      if (mission.id === PERSEO_M2_ID) {
        setSelectedCombatMissionId(PERSEO_M2_EPILOGUE_ID);
        navigateTo('story');
        return;
      }
      if (mission.id === PERSEO_M3_ID) {
        setSelectedCombatMissionId(PERSEO_M3_EPILOGUE_ID);
        navigateTo('story');
        return;
      }
    }
    setSelectedCombatMissionId(mission.id);
    navigateTo('story');
  };

  const handleClaimChest = () => {
    sound.playSFX('victory');
    if (!chestClaimedCh1 && isChapterFullyCompleted) {
      addGold(15000);
      addCrystals(500);
      addShelfItem({
        id: 'recompensa_perseo_collar_hielo_arcano',
        name: 'Collar de Hielo Arcano',
        category: 'materials',
        count: 1,
        icon: '/assets/items/collar_hielo_arcano.webp',
        rarity: 'UR',
        priceGold: 25000,
        description:
          'Collar de hierro oscuro con cristales de hielo arcano hallado en el pelaje del Oso Lechuza Polar. Aún irradia rastros de magia elemental.',
      });
      setChestClaimedCh1(true);
      safeStorage.setItem('cdd_quest_chest_perseo_ch1_claimed', 'true');
    }
    setShowChestModal(true);
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-start bg-[#0a101d] select-none overflow-hidden">
      {/* 1. CARTOONY FULL-BLEED PERSEO CHAPTER BOARD BACKGROUND */}
      <img
        src={PERSEO_QUEST_BOARD_BG}
        alt="Catálogo de Misiones de Perseo"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 2. TOP CHAPTER TABS (Anclados al % exacto de la UI de historia principal) */}
      <div className="relative z-20 w-full h-[7.56%] shrink-0 pointer-events-none" />
      <div className="relative z-20 w-full h-[6.54%] shrink-0 flex items-center justify-center">
        <div
          className="w-[276px] h-[35px] flex items-center gap-[6px] overflow-x-hidden select-none"
          title="Capítulos de la historia de Perseo"
        >
          {/* TAB 1: CAPITULO I SANGRE DE ESCARCHA */}
          <button
            type="button"
            onClick={() => sound.playSFX('click')}
            className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#0c4a6e] border-[#082f49] text-[#f0f9ff] shadow-[inset_0_2px_0_rgba(224,242,254,0.65),0_2px_0_#04111d]"
          >
            <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full drop-shadow-[0_1px_0_rgba(0,0,0,0.65)]">
              CAPITULO I
            </span>
            <span className="text-[6px] font-bold uppercase leading-tight tracking-tight truncate max-w-full text-[#bae6fd]">
              PERSEO · HIELO
            </span>
          </button>

          {/* TAB 2: CAPITULO II HIELO ARCANO (Bloqueado) */}
          <button
            type="button"
            className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 bg-[#131d2e] border-[#090f1a] text-[#94a3b8] opacity-85 shadow-[inset_0_1px_0_rgba(125,211,252,0.12),0_2px_0_#050a12] flex flex-col items-center justify-center cursor-default px-1"
            title="Capítulo II: Hielo Arcano (Próximamente)"
          >
            <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
              CAPITULO II
            </span>
            <span className="flex items-center justify-center gap-0.5 max-w-full">
              <span className="text-[6px] font-bold uppercase text-[#64748b] leading-tight tracking-tight truncate">
                HIELO ARCANO
              </span>
              <img
                src="/assets/items/CANDADO.webp"
                alt="Bloqueado"
                draggable={false}
                className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
              />
            </span>
          </button>

          {/* TAB 3: CAPITULO III ORIGEN ÁVALON (Bloqueado) */}
          <button
            type="button"
            className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 bg-[#131d2e] border-[#090f1a] text-[#94a3b8] opacity-85 shadow-[inset_0_1px_0_rgba(125,211,252,0.12),0_2px_0_#050a12] flex flex-col items-center justify-center cursor-default px-1"
            title="Capítulo III: Origen de Ávalon (Próximamente)"
          >
            <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
              CAPITULO III
            </span>
            <span className="flex items-center justify-center gap-0.5 max-w-full">
              <span className="text-[6px] font-bold uppercase text-[#64748b] leading-tight tracking-tight truncate">
                ÁVALON
              </span>
              <img
                src="/assets/items/CANDADO.webp"
                alt="Bloqueado"
                draggable={false}
                className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
              />
            </span>
          </button>
        </div>
      </div>

      {/* 3. SCENIC WINDOW SPACER (Anclado al % exacto de la ventana escénica) */}
      <div className="relative z-10 w-full h-[19.35%] shrink-0 pointer-events-none" />

      {/* 4. MAIN CONTENT AREA ON OBSIDIAN PLANKS (Exactamente igual que la historia principal) */}
      <div className="relative z-10 w-full flex-1 flex flex-col px-[8.5%] pb-2 overflow-hidden min-h-0">
        {/* PROGRESO DEL CAPITULO */}
        <div className="relative w-full rounded-[11px] p-2 sm:p-2.5 bg-gradient-to-b from-[#1a2942] to-[#111c2e] border-2 border-[#08101c] shadow-[inset_0_2px_0_rgba(125,211,252,0.2),0_3px_0_#050a12] flex items-center justify-between gap-2.5 shrink-0 my-1">
          <div className="flex-1 space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] font-serif font-black text-[#e0f2fe] tracking-wide uppercase [text-shadow:0_1px_0_#060d17]">
              <span className="truncate">
                PROGRESO PERSEO • SANGRE DE ESCARCHA
              </span>
              <span className="font-mono text-[#7dd3fc] text-[10px] shrink-0">
                {completedCount}/{totalCount}
              </span>
            </div>

            {/* Cel-Shaded Progress Bar */}
            <div className="relative w-full h-3.5 sm:h-4 rounded-full bg-[#091220] border-2 border-[#040912] p-0.5 overflow-hidden">
              <div
                className="h-full rounded-full border-t border-white/40 bg-gradient-to-r from-[#0284c7] via-[#38bdf8] to-[#67e8f9] transition-all duration-500"
                style={{ width: `${totalCount > 0 ? Math.min(100, (completedCount / totalCount) * 100) : 0}%` }}
              />
            </div>
          </div>

          {/* Treasure Chest in recessed slot */}
          <button
            type="button"
            onClick={handleClaimChest}
            className={`relative w-11 h-11 rounded-[9px] border-2 flex items-center justify-center shrink-0 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all ${
              isChapterFullyCompleted
                ? 'mat-brass bg-[#E5A93B] border-[#0b1626] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#050a12]'
                : 'bg-[#0e192b] border-[#060d18] shadow-[inset_0_2px_0_rgba(125,211,252,0.14),0_3px_0_#050a12]'
            }`}
            title="Cofre de Recompensas de Perseo"
          >
            <img
              src={isChapterFullyCompleted ? '/assets/items/cofre_abierto.webp' : '/assets/items/cofre_cerrado.webp'}
              alt="Cofre"
              className="w-8 h-8 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]"
            />
          </button>
        </div>

        {/* MISSIONS LIST */}
        <div
          ref={scrollContainerRef}
          onPointerDown={handleContentPointerDown}
          onPointerMove={handleContentPointerMove}
          onPointerUp={handleContentPointerUp}
          onPointerCancel={handleContentPointerUp}
          onPointerLeave={handleContentPointerUp}
          className="w-full flex-1 overflow-y-auto no-scrollbar scroll-smooth flex flex-col gap-2.5 mt-1.5 pb-28 sm:pb-32 cursor-grab active:cursor-grabbing touch-pan-y"
        >
          {PERSEO_CHAPTER1_MISSIONS.map((mission) => {
            const isCompleted = isMissionCompleted(mission.id);
            const isUnlocked = !mission.comingSoon;
            const earnedMissionStars = isCompleted
              ? Math.max(0, Math.min(3, questProgress.stars?.[mission.id] ?? 3))
              : 0;
            const missionTypeLabel: 'Combate' | 'Jefe' | 'Historia' =
              mission.iconType === 'boss' ? 'Jefe' : 'Combate';

            if (isUnlocked) {
              return (
                <div
                  key={mission.id}
                  onClick={() => handleLaunchMission(mission, false)}
                  className="group relative w-full min-h-[96px] sm:min-h-[100px] rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#0e1c30] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#050b14] flex items-center px-2.5 sm:px-3 py-2 shrink-0 cursor-pointer hover:-translate-y-0.5 hover:brightness-[1.03] active:translate-y-0.5 transition-all"
                >
                  {/* Marco interior de pergamino y remaches de latón estilo cartoony */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#38bdf8] border border-[#0e1c30] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#38bdf8] border border-[#0e1c30] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#38bdf8] border border-[#0e1c30] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#38bdf8] border border-[#0e1c30] z-20" />

                  <div className="relative z-10 w-[62px] h-[62px] sm:w-[66px] sm:h-[66px] rounded-[9px] overflow-hidden mat-iron bg-[#1b283b] border-2 border-[#0e1c30] shrink-0 shadow-[inset_0_2px_0_#0b1422,0_2px_0_#050b14] flex items-center justify-center p-1">
                    <img
                      src={mission.portrait}
                      alt={mission.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-contain pointer-events-none select-none transition-transform duration-300 ${
                        mission.portraitClass || 'scale-100 object-contain'
                      }`}
                    />
                  </div>
                  <div className="relative z-10 flex-1 min-w-0 pl-2.5 pr-1.5 flex flex-col justify-center space-y-0.5">
                    <div className="flex flex-col items-start gap-1">
                      <h4 className="max-w-full font-serif font-black text-[12px] sm:text-[12.5px] text-[#281004] truncate leading-tight">
                        {mission.title}
                      </h4>
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] border font-sans font-black text-[7px] uppercase tracking-wide leading-none shadow-[0_1px_0_#160702] ${
                          missionTypeLabel === 'Jefe'
                            ? 'mat-crimson border-[#2A0B07] text-[#fef3c7]'
                            : 'mat-terracotta border-[#2A1407] text-white'
                        }`}
                      >
                        {missionTypeLabel}
                      </span>
                    </div>
                    <p className="text-[9px] sm:text-[9.5px] text-[#4A2511] leading-snug font-semibold line-clamp-2">
                      {mission.description}
                    </p>
                    <span
                      className={`text-[9px] sm:text-[9.5px] font-black tracking-wide leading-none pt-0.5 ${getDifficultyColor(
                        mission.difficulty
                      )}`}
                    >
                      {mission.difficulty}
                    </span>
                  </div>

                  {/* Action Buttons: HISTORIA + VER / AUTO */}
                  <div className="relative z-10 flex flex-col items-center justify-center shrink-0 pl-0.5 space-y-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLaunchMission(mission, false);
                      }}
                      className="w-[80px] sm:w-[84px] py-1.5 px-1.5 rounded-[8px] border-2 border-[#0b273d] bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e] shadow-[inset_0_2px_0_rgba(186,230,253,0.4),0_2px_0_#051320] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                      title="Iniciar misión de Perseo"
                    >
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((starIdx) => (
                          <img
                            key={starIdx}
                            src={
                              earnedMissionStars >= starIdx
                                ? '/assets/items/estrella_mejora.webp'
                                : '/assets/items/estrella_bronce.webp'
                            }
                            alt=""
                            className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain drop-shadow"
                          />
                        ))}
                      </div>
                      <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.8)] leading-tight">
                        HISTORIA
                      </span>
                    </button>

                    {isCompleted ? (
                      <div className="flex items-center gap-1 w-[80px] sm:w-[84px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLaunchMission(mission, true);
                          }}
                          className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center truncate"
                          title="Volver a ver el epílogo del collar arcano"
                        >
                          VER
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playSFX('click');
                            setAutoRepeatMission(mission);
                          }}
                          className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[7.5px] font-black uppercase tracking-tight shadow-[0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-0.5"
                          title="Repetir automáticamente con Fragmentos Astrales (10✦)"
                        >
                          <img
                            src="/assets/items/fragmento_astral.webp"
                            alt=""
                            className="w-2.5 h-2.5 object-contain shrink-0"
                          />
                          <span>AUTO</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLaunchMission(mission, false);
                        }}
                        className="w-[80px] sm:w-[84px] py-1 px-2 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center"
                        title="Ver cinemática de apertura"
                      >
                        VER
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={mission.id}
                className="relative w-full min-h-[84px] rounded-[11px] overflow-hidden flex items-center px-2.5 sm:px-3 py-2 bg-[#131e30]/95 border-2 border-[#08101d] opacity-90 shrink-0 shadow-[inset_0_1px_0_rgba(125,211,252,0.1),0_3px_0_#050a12]"
              >
                <div className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-[8px] overflow-hidden mat-iron bg-[#0d1522] border-2 border-[#070d17] shrink-0 flex items-center justify-center">
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    className="w-5.5 h-6 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]"
                  />
                </div>
                <div className="relative flex-1 min-w-0 pl-2.5 flex flex-col justify-center space-y-0.5">
                  <h4 className="font-serif font-black text-xs sm:text-[12.5px] text-[#e0f2fe] truncate">
                    {mission.title}
                  </h4>
                  <p className="text-[9px] sm:text-[9.5px] text-[#94a3b8] font-medium line-clamp-1">
                    {mission.description}
                  </p>
                </div>
                <div className="relative flex items-center gap-1 pr-1 shrink-0">
                  <span className="text-[9px] sm:text-[9.5px] font-black uppercase tracking-wider text-[#7dd3fc]">
                    PRONTO
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    className="w-4 h-4.5 object-contain"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. CHEST REWARD MODAL (Pergamino Cartoony) */}
      {showChestModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowChestModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08101d]/80 p-4 select-none"
        >
          <div className="relative w-full max-w-[356px] h-[min(64vh,364px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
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
                setShowChestModal(false);
              }}
              aria-label="Cerrar cofre"
              className="absolute top-[11.2%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col items-center justify-center gap-2.5 text-center text-[#2b1003]">
              <div className="flex flex-col items-center">
                <div className="w-14 h-14 rounded-xl bg-[#0e1c30] border-2 border-[#08101c] flex items-center justify-center p-1.5 shadow-[inset_0_2px_0_rgba(125,211,252,0.2),0_3px_0_#050a12]">
                  <img
                    src="/assets/items/collar_hielo_arcano.webp"
                    alt="Collar de Hielo Arcano"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>

                <h3 className="mt-1.5 font-serif font-black text-[15px] uppercase text-[#4c240c] leading-tight">
                  ¡Cofre de Sangre de Escarcha!
                </h3>
              </div>

              <div className="w-full px-3 py-2 rounded-lg mat-parchment-inset border-2 border-[#C8A471]">
                <p className="text-[11px] font-semibold text-[#3f1d08] leading-snug">
                  {isChapterFullyCompleted
                    ? '¡Has completado el primer capítulo del catálogo de Perseo y frustrado el portal de Ávalon! Recompensas entregadas a tu bastión:'
                    : `Supera las misiones de Perseo hasta detener al Chamán de Ávalon en el Altar de la Escarcha para reclamar el botín (${completedCount}/${totalCount}).`}
                </p>
              </div>

              {isChapterFullyCompleted ? (
                <div className="w-full flex items-center justify-center gap-4 py-2 rounded-lg mat-wood-oak border-2 border-[#2A1407] text-[#fef3c7]">
                  <div className="flex items-center gap-1.5 text-xs font-black font-mono">
                    <span>+15,000</span>
                    <img src="/assets/items/moneda_de_moonhaven.webp" alt="Oro" className="w-4 h-4 object-contain" />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-black font-mono">
                    <span>+500</span>
                    <img src="/assets/items/gema_del_recuerdo.webp" alt="Gemas" className="w-4 h-4 object-contain" />
                  </div>
                </div>
              ) : (
                <div className="w-full py-2 px-3 rounded-lg mat-parchment-inset border-2 border-[#C8A471] text-[10.5px] text-[#4c240c] font-mono font-bold">
                  Recompensa final: +15,000 Oro, +500 Gemas y Collar de Hielo Arcano
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setShowChestModal(false);
                }}
                className="w-full py-2.5 mat-brass border-2 border-[#2A1407] text-[#2b1003] font-serif font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_3px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all"
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Astral Fragment Auto-Repeat Modal */}
      {autoRepeatMission && (
        <AutoRepeatModal
          mission={autoRepeatMission}
          onClose={() => setAutoRepeatMission(null)}
        />
      )}
    </div>
  );
};
