import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { PatrolMission, Hero } from '../types/game';
import { PATROLS } from '../data/gameContent';
import { sound } from '../services/soundService';
import { Compass, Clock, CheckCircle, ShieldAlert, Award, X, ChevronRight } from 'lucide-react';

export const PatrolView: React.FC = () => {
  const { heroes, activePatrols, startPatrol, claimPatrol } = useGame();

  const [selectedPatrolForDispatch, setSelectedPatrolForDispatch] = useState<PatrolMission | null>(null);
  const [selectedHeroesForDispatch, setSelectedHeroesForDispatch] = useState<string[]>([]);
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleHeroSelection = (heroId: string) => {
    sound.playSFX('click');
    setSelectedHeroesForDispatch((prev) => {
      if (prev.includes(heroId)) {
        return prev.filter((id) => id !== heroId);
      }
      if (prev.length >= 3) return prev; // max 3 heroes per patrol
      return [...prev, heroId];
    });
  };

  const handleConfirmDispatch = () => {
    if (!selectedPatrolForDispatch || selectedHeroesForDispatch.length === 0) return;
    startPatrol(selectedPatrolForDispatch.id, selectedHeroesForDispatch);
    setSelectedPatrolForDispatch(null);
    setSelectedHeroesForDispatch([]);
  };

  return (
    <div className="relative w-full h-full flex-1 overflow-y-auto no-scrollbar text-stone-100 p-3 sm:p-5 space-y-5 pb-28 sm:pb-32 select-none">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-luminosity filter blur-sm pointer-events-none"
        style={{ backgroundImage: `url('/assets/backgrounds/fondo_quest.webp')` }}
      />
      <div className="absolute inset-0 bg-[#140A05]/80 pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="inline-block px-3 py-1 rounded-[7px] mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white text-xs font-serif font-black uppercase tracking-widest shadow-[0_2px_0_#0A2416]">
            Tablón de Expediciones
          </span>
          <h2 className="text-3xl font-serif font-black text-[#FDE68A]">Patrullas de Icespear</h2>
          <p className="text-xs sm:text-sm text-[#E8CE9F]">
            Envía grupos de exploración a patrullar las tierras gélidas. Mientras cumplen sus misiones, recolectarán
            oro, cristales arcanos y materiales de herrería en tiempo real.
          </p>
        </div>

        {/* Patrols Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PATROLS.map((patrol) => {
            const active = activePatrols.find((p) => p.patrolId === patrol.id);
            const isCompleted = active && currentTime >= active.endTime;
            const remainingSeconds = active ? Math.max(0, Math.floor((active.endTime - currentTime) / 1000)) : 0;

            return (
              <div
                key={patrol.id}
                className={`relative rounded-[12px] overflow-hidden border-2 p-5 flex flex-col justify-between transition-transform ${
                  active
                    ? 'mat-wood-oak bg-[#4A2511] border-[#E5A93B] shadow-[inset_0_2px_0_#7C4623,0_4px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] border-[#2A1407] shadow-[inset_0_2px_0_#7C4623,0_4px_0_#160702]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-serif font-black text-white mat-emerald bg-[#1D8A5A] px-2.5 py-0.5 rounded-[6px] border-2 border-[#103824]">
                      {patrol.region}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#FDE68A] mat-wood-dark bg-[#36190A] border border-[#2A1407] px-2 py-0.5 rounded-[6px] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#E5A93B]" />
                      {patrol.durationSeconds}s
                    </span>
                  </div>

                  <h3 className="font-serif font-black text-lg text-[#FDE68A]">{patrol.name}</h3>
                  <p className="text-xs text-[#F5DEB3] leading-relaxed">{patrol.description}</p>

                  {/* Rewards preview */}
                  <div className="flex items-center flex-wrap gap-3 px-2.5 py-2 rounded-[8px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] text-xs font-mono">
                    <span className="text-[#78350F] font-black">+{patrol.rewards.gold} Oro</span>
                    <span className="text-[#166534] font-black flex items-center gap-1">
                      <img src="/assets/items/gema_del_recuerdo.webp" alt="" className="w-3.5 h-3.5 object-contain inline" />
                      +{patrol.rewards.crystals} Cristales del Recuerdo
                    </span>
                    <span className="text-[#281004] font-black">+{patrol.rewards.xp} XP</span>
                  </div>
                </div>

                {/* Status / Action Footer */}
                <div className="mt-4 pt-3 border-t-2 border-[#2A1407]/50">
                  {active ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#F5DEB3] font-bold">
                          {isCompleted ? '¡Patrulla Completada!' : 'En Progreso...'}
                        </span>
                        <span className="font-mono font-black text-[#FDE68A]">
                          {isCompleted ? 'Listo para reclamar' : `${remainingSeconds}s restantes`}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full h-2.5 rounded-full mat-wood-dark bg-[#261106] border-2 border-[#1B0A03] overflow-hidden">
                        <div
                          className="h-full bg-[#1D8A5A] transition-all duration-1000"
                          style={{
                            width: `${
                              isCompleted
                                ? 100
                                : Math.min(
                                    100,
                                    ((patrol.durationSeconds - remainingSeconds) / patrol.durationSeconds) * 100
                                  )
                            }%`,
                          }}
                        />
                      </div>

                      {isCompleted && (
                        <button
                          onClick={() => claimPatrol(patrol.id)}
                          className="w-full mt-2 py-2.5 rounded-[8px] mat-emerald bg-[#1D8A5A] hover:bg-[#23A36B] border-2 border-[#103824] text-white font-serif font-black text-xs shadow-[inset_0_2px_0_#6EE7B7,0_3px_0_#0A2416] active:translate-y-0.5 cursor-pointer transition-transform"
                        >
                          ¡Reclamar Recompensas!
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        sound.playSFX('click');
                        setSelectedPatrolForDispatch(patrol);
                        setSelectedHeroesForDispatch([]);
                      }}
                      className="w-full py-2.5 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] border-2 border-[#2A1407] font-serif font-black text-xs shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] active:translate-y-0.5 cursor-pointer transition-transform flex items-center justify-center gap-2"
                    >
                      <Compass className="w-4 h-4 text-[#240F04]" />
                      <span>Despachar Exploradores</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dispatch Heroes Modal */}
      {selectedPatrolForDispatch && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setSelectedPatrolForDispatch(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[392px] h-[min(86%,560px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setSelectedPatrolForDispatch(null);
              }}
              aria-label="Cerrar"
              className="absolute top-[11.4%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.8%] bottom-[13%] flex flex-col overflow-hidden gap-2">
              <div className="pr-8 pb-2 border-b-2 border-[#8E6232]/50 shrink-0">
                <h3 className="font-serif font-black text-[14px] text-[#281004] leading-tight">
                  Asignar Héroes: {selectedPatrolForDispatch.name}
                </h3>
                <p className="text-[10.5px] font-bold text-[#6E3E1B] mt-0.5">
                  Elige hasta 3 héroes disponibles ({selectedHeroesForDispatch.length}/3).
                </p>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-2 gap-2 overflow-y-auto p-0.5 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
                {heroes.map((hero) => {
                  const isSelected = selectedHeroesForDispatch.includes(hero.id);
                  const isBusy = hero.inPatrol;

                  return (
                    <div
                      key={hero.id}
                      onClick={() => {
                        if (!isBusy) handleToggleHeroSelection(hero.id);
                      }}
                      className={`p-2 rounded-[9px] border-2 flex items-center gap-2 transition-transform ${
                        isSelected
                          ? 'mat-wood-oak bg-[#4A2511] border-[#E5A93B] text-[#FDE68A] shadow-[0_2px_0_#160702] cursor-pointer'
                          : isBusy
                          ? 'mat-parchment-inset bg-[#E8CE9F] border-[#8E6232] opacity-45 cursor-not-allowed text-[#281004]'
                          : 'mat-parchment-inset bg-[#E8CE9F] border-[#2A1407] hover:border-[#8E6232] shadow-[0_2px_0_#160702] cursor-pointer text-[#281004]'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-[7px] overflow-hidden border-2 border-[#2A1407] shrink-0 bg-[#1B0A03]">
                        <img src={hero.portrait} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-serif font-black text-[11px] truncate">{hero.name}</div>
                        <div className={`text-[9.5px] font-mono font-bold ${isSelected ? 'text-[#F5DEB3]' : 'text-[#5A3114]'}`}>
                          Nvl. {hero.level}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t-2 border-[#8E6232]/50 shrink-0">
                <button
                  disabled={selectedHeroesForDispatch.length === 0}
                  onClick={handleConfirmDispatch}
                  className={`w-full py-2.5 rounded-[8px] border-2 font-serif font-black text-xs transition-transform ${
                    selectedHeroesForDispatch.length > 0
                      ? 'mat-emerald bg-[#1D8A5A] hover:bg-[#23A36B] border-[#103824] text-white shadow-[inset_0_2px_0_#6EE7B7,0_3px_0_#0A2416] active:translate-y-0.5 cursor-pointer'
                      : 'mat-wood-dark bg-[#36190A] border-[#2A1407] text-[#B08A5E] opacity-75 cursor-not-allowed'
                  }`}
                >
                  Confirmar Despacho ({selectedHeroesForDispatch.length} Héroes)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
