import React, { useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import {
  NEW_PLAYER_EVENT_DAYS,
  NEW_PLAYER_EVENT_STEPS,
  NEW_PLAYER_HERO_CHOICES,
  NewPlayerEventStep,
} from '../data/newPlayerEventData';
import { Check, CheckCircle2, Gift, Lock, Sparkles, Star } from 'lucide-react';

const CurrencySlot: React.FC<{ icon: string; value: string; tone?: 'gold' | 'crystal' }> = ({
  icon,
  value,
  tone = 'gold',
}) => (
  <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#2A1407] mat-wood-dark px-1.5 py-[2px] shadow-[inset_0_1px_0_rgba(255,220,170,0.12)]">
    <img src={icon} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
    <span
      className={`font-mono tabular-nums font-black text-[10px] ${
        tone === 'crystal' ? 'text-[#7dd3fc]' : 'text-[#fde68a]'
      }`}
    >
      {value}
    </span>
  </span>
);

const getStepTileHint = (step: NewPlayerEventStep): string => {
  if (step.heroChoice) return 'Héroe';
  if (step.crystals) return `+${step.crystals}`;
  if (step.gold) return `${Math.round(step.gold / 1000)}k`;
  if (step.items?.length) return `x${step.items[0].count}`;
  return '—';
};

export const NewPlayerEventModal: React.FC = () => {
  const {
    isNewPlayerEventOpen,
    closeNewPlayerEvent,
    newPlayerEventClaimedCount,
    newPlayerEventUnlockedSteps,
    newPlayerEventDaysLeft,
    newPlayerEventChosenHeroId,
    newPlayerEventFinished,
    claimNewPlayerEventStep,
    chooseNewPlayerEventHero,
    playerName,
  } = useGame();

  useEffect(() => {
    if (!isNewPlayerEventOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        closeNewPlayerEvent();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNewPlayerEventOpen, closeNewPlayerEvent]);

  if (!isNewPlayerEventOpen) return null;

  const nextStepNumber = Math.min(newPlayerEventClaimedCount + 1, NEW_PLAYER_EVENT_DAYS);
  const nextStep = NEW_PLAYER_EVENT_STEPS[nextStepNumber - 1];
  const nextUnlocked = newPlayerEventUnlockedSteps >= nextStepNumber;
  const choicePending = !!nextStep?.heroChoice && nextUnlocked && !newPlayerEventFinished;
  const progressPct = Math.round((newPlayerEventClaimedCount / NEW_PLAYER_EVENT_DAYS) * 100);
  const chosenHero = NEW_PLAYER_HERO_CHOICES.find((c) => c.id === newPlayerEventChosenHeroId);

  const handleClose = () => {
    sound.playSFX('click');
    closeNewPlayerEvent();
  };

  const handleClaim = () => {
    if (!nextUnlocked || choicePending) return;
    const ok = claimNewPlayerEventStep();
    if (!ok) return;
    launchConfetti({ particleCount: 90, spread: 80, origin: { y: 0.55 } });
  };

  const handleChoose = (heroId: string) => {
    const ok = chooseNewPlayerEventHero(heroId);
    if (!ok) {
      sound.playSFX('hurt');
      return;
    }
    launchConfetti({ particleCount: 170, spread: 100, origin: { y: 0.5 } });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Evento de Bienvenida"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[388px] h-[min(88vh,550px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
      >
        {/* Pergamino cartoony unificado */}
        <img
          src="/assets/ui/rates_parchment_scroll.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />

        {/* Sello de cera para cerrar */}
        <button
          type="button"
          onClick={handleClose}
          title="Cerrar evento de bienvenida"
          aria-label="Cerrar evento de bienvenida"
          className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
          />
        </button>

        {/* Área interior segura del pergamino */}
        <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col overflow-hidden text-[#2b1003]">
          {/* ===== Cabecera ===== */}
          <header className="shrink-0 pb-2 border-b-2 border-[#C8A471] pr-7">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg mat-wood-dark border-2 border-[#2A1407] flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_2px_0_#160702] shrink-0">
                <Star className="w-4.5 h-4.5 text-[#f5d08a]" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif font-black text-[#2d1204] text-[15px] leading-tight truncate">
                  Evento de Bienvenida
                </h2>
                <p className="text-[10px] font-semibold text-[#6e3e1b] leading-tight truncate">
                  Nuevos aventureros ·{' '}
                  {newPlayerEventFinished
                    ? 'Completado'
                    : `${newPlayerEventDaysLeft} ${newPlayerEventDaysLeft === 1 ? 'día restante' : 'días restantes'}`}
                </p>
              </div>
            </div>

            {/* Barra de progreso */}
            <div className="mt-2 flex items-center gap-2">
              <div className="relative h-2.5 flex-1 rounded-[5px] bg-[#2A1407] border-2 border-[#160702] overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.65)]">
                <div
                  className="h-full rounded-[2px] bg-[#E5A93B] transition-all duration-500 shadow-[inset_0_1px_0_#FEF3C7]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono tabular-nums text-[10px] font-black text-[#2d1204] shrink-0">
                {newPlayerEventClaimedCount}/{NEW_PLAYER_EVENT_DAYS}
              </span>
            </div>
          </header>

          {/* ===== Cuerpo desplazable ===== */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-2 flex flex-col gap-2.5 no-scrollbar">
            {/* Estado 1: Evento completado */}
            {newPlayerEventFinished ? (
              <section className="relative shrink-0 rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] p-3 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />

                <div className="relative z-10">
                  <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#15803d]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Evento completado</span>
                  </div>

                  {chosenHero && (
                    <div className="mt-2.5 rounded-[9px] mat-parchment-inset border border-[#C8A471] p-2.5 flex items-center justify-center gap-3">
                      <div className="w-14 h-14 rounded-[9px] border-2 border-[#2A1407] mat-iron overflow-hidden shrink-0 shadow-[0_2px_0_#160702]">
                        <img
                          src={chosenHero.portrait}
                          alt={chosenHero.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="text-left min-w-0">
                        <p className="font-serif text-[13px] font-black text-[#281004] leading-tight truncate">
                          {chosenHero.name}
                        </p>
                        <p className="text-[9.5px] font-bold text-[#8a4419] leading-tight truncate">
                          {chosenHero.title}
                        </p>
                        <p className="mt-0.5 text-[9px] font-semibold text-[#4A2511]">
                          Se unió a tu equipo
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="mt-2.5 text-[10px] font-semibold text-[#4A2511] leading-snug">
                    {playerName}, ya recogiste todas las recompensas de bienvenida. ¡Nos vemos en Icespear!
                  </p>
                </div>
              </section>
            ) : choicePending ? (
              /* Estado 2: Día 14 — Elección de héroe */
              <section className="relative shrink-0 rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] p-2.5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />

                <div className="relative z-10">
                  <div className="flex items-center justify-center gap-1.5 pb-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#9a3412]" />
                    <span className="font-serif text-[11px] font-black uppercase tracking-wider text-[#281004]">
                      Elige a tu héroe de bienvenida
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {NEW_PLAYER_HERO_CHOICES.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleChoose(choice.id)}
                        className="group relative rounded-[9px] overflow-hidden border-2 border-[#2A1407] mat-wood-dark text-left shadow-[0_3px_0_#160702] hover:border-[#F5C542] transition-all cursor-pointer active:translate-y-0.5 flex flex-col"
                        title={`Elegir a ${choice.name}`}
                      >
                        <div className="relative h-[96px] bg-[#200c05] overflow-hidden">
                          <img
                            src={choice.portrait}
                            alt={choice.name}
                            className="w-full h-full object-cover object-top opacity-95 group-hover:opacity-100 transition-opacity"
                          />
                          <span
                            className="absolute inset-x-0 bottom-0 h-[2px]"
                            style={{ backgroundColor: choice.accent }}
                          />
                          <span className="absolute top-1 right-1 px-1.5 py-[1px] rounded-[4px] bg-[#140A05]/85 border border-[#2A1407] text-[7.5px] font-black uppercase tracking-wide text-[#fde68a]">
                            {choice.attribute}
                          </span>
                        </div>
                        <div className="p-2 flex-1 flex flex-col justify-between gap-1.5">
                          <div>
                            <p className="font-serif text-[11px] font-black text-[#fef3c7] leading-tight truncate">
                              {choice.name}
                            </p>
                            <p className="text-[8px] font-bold uppercase tracking-wide text-[#E5A93B] truncate">
                              {choice.title}
                            </p>
                            <p className="mt-1 text-[8.5px] italic text-[#d6bca0] leading-snug line-clamp-2">
                              “{choice.quote}”
                            </p>
                          </div>
                          <span className="flex items-center justify-center gap-1 rounded-[6px] mat-brass border border-[#2A1407] py-1 text-[9px] font-black uppercase tracking-wider text-[#240F04] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702]">
                            <Gift className="w-3 h-3 shrink-0" />
                            <span>Elegir</span>
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              /* Estado 3: Tarjeta de recompensa actual / siguiente */
              <section className="relative shrink-0 rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] p-2.5 flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />

                <div className="relative z-10 shrink-0 w-[52px] h-[52px] rounded-[9px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] flex items-center justify-center p-1 shadow-[inset_0_2px_0_#1E1B1E,0_2px_0_#160702]">
                  <img
                    src={nextStep?.icon}
                    alt={nextStep?.title ?? ''}
                    className={`w-[40px] h-[40px] object-contain drop-shadow ${
                      nextUnlocked ? '' : 'opacity-50 grayscale-[40%]'
                    }`}
                  />
                  <span className="absolute -top-1.5 -left-1.5 px-1 py-[1px] rounded-[4px] mat-brass border border-[#2A1407] text-[#2b1603] text-[7.5px] font-black tracking-wide leading-none">
                    D{nextStepNumber}
                  </span>
                </div>

                <div className="relative z-10 min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="font-serif font-black text-[12.5px] text-[#281004] truncate leading-tight">
                      {nextStep?.title}
                    </h3>
                    {!nextUnlocked && (
                      <span className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-black uppercase tracking-wide text-[#8a4419]">
                        <Lock className="w-2.5 h-2.5" />
                        Bloqueado
                      </span>
                    )}
                  </div>

                  <p className="text-[9.5px] text-[#4A2511] font-semibold leading-snug line-clamp-2">
                    {nextStep?.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {nextStep?.gold ? (
                      <CurrencySlot
                        icon="/assets/items/moneda_de_moonhaven.webp"
                        value={`+${nextStep.gold.toLocaleString('es-ES')}`}
                      />
                    ) : null}
                    {nextStep?.crystals ? (
                      <CurrencySlot
                        icon="/assets/items/gema_del_recuerdo.webp"
                        value={`+${nextStep.crystals.toLocaleString('es-ES')}`}
                        tone="crystal"
                      />
                    ) : null}
                    {nextStep?.items?.map((item) => (
                      <CurrencySlot key={item.id} icon={item.icon} value={`${item.name} x${item.count}`} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ===== Cuadrícula de 14 días ===== */}
            <section className="shrink-0 rounded-[11px] mat-parchment-inset border-2 border-[#C8A471] px-2 py-2.5">
              <div className="grid grid-cols-7 gap-x-1 gap-y-2">
                {NEW_PLAYER_EVENT_STEPS.map((step) => {
                  const isClaimed = step.day <= newPlayerEventClaimedCount;
                  const isNext = step.day === newPlayerEventClaimedCount + 1 && !newPlayerEventFinished;
                  const isUnlocked = step.day <= newPlayerEventUnlockedSteps;

                  return (
                    <div
                      key={step.day}
                      title={`Día ${step.day} · ${step.title}`}
                      className="relative flex flex-col items-center gap-0.5"
                    >
                      <span
                        className={`text-[8px] font-black uppercase tracking-wider leading-none ${
                          isNext && isUnlocked ? 'text-[#8a4419]' : 'text-[#6e3e1b]'
                        }`}
                      >
                        D{step.day}
                      </span>

                      <div
                        className={`relative w-[34px] h-[34px] rounded-[8px] flex items-center justify-center border-2 transition-all shadow-[0_2px_0_#160702] ${
                          isClaimed
                            ? 'border-[#103824] mat-emerald'
                            : isNext && isUnlocked
                            ? 'border-[#2A1407] mat-brass shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702]'
                            : isUnlocked
                            ? 'border-[#2A1407] mat-wood-oak'
                            : 'border-[#2A1407] mat-wood-dark'
                        }`}
                      >
                        <img
                          src={step.icon}
                          alt={step.title}
                          className={`w-[20px] h-[20px] object-contain ${
                            step.heroChoice ? 'rounded-[3px] object-cover object-top' : ''
                          } ${!isUnlocked && !isClaimed ? 'opacity-45 grayscale-[35%]' : ''}`}
                        />
                        {isClaimed && (
                          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-[4px] mat-emerald border border-[#103824] flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" strokeWidth={4} />
                          </span>
                        )}
                        {!isUnlocked && !isClaimed && (
                          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-[4px] mat-wood-oak border border-[#2A1407] flex items-center justify-center">
                            <Lock className="w-[7px] h-[7px] text-[#f5d08a]" />
                          </span>
                        )}
                      </div>

                      <span
                        className={`font-mono tabular-nums text-[7.5px] font-black leading-none truncate max-w-full ${
                          isNext && isUnlocked ? 'text-[#281004]' : 'text-[#5a3114]'
                        }`}
                      >
                        {getStepTileHint(step)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-2 text-center text-[8.5px] font-semibold text-[#6e3e1b] leading-tight">
                Un paso cada día · el día 14 eliges héroe
              </p>
            </section>
          </div>

          {/* ===== Pie y acción principal ===== */}
          <footer className="shrink-0 pt-2 border-t-2 border-[#C8A471]">
            {newPlayerEventFinished ? (
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 px-4 rounded-[9px] border-2 border-[#2A1407] mat-brass hover:brightness-110 text-[#240F04] font-serif font-black text-xs uppercase tracking-wider shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Volver al bastión</span>
              </button>
            ) : choicePending ? (
              <div className="w-full rounded-[9px] border-2 border-[#8A5A2B]/70 mat-parchment-inset py-2 px-3 flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-[#4A2511]">
                <Sparkles className="w-3.5 h-3.5 text-[#9a3412] shrink-0" />
                <span>Elige un héroe arriba para finalizar</span>
              </div>
            ) : nextUnlocked ? (
              <button
                type="button"
                onClick={handleClaim}
                className="w-full py-2.5 px-4 rounded-[9px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white font-serif font-black text-xs uppercase tracking-wider shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>Reclamar recompensa</span>
              </button>
            ) : (
              <div className="w-full rounded-[9px] border-2 border-[#8A5A2B]/70 mat-parchment-inset py-2 px-3 flex items-center justify-center gap-1.5 text-[10.5px] font-black uppercase tracking-wide text-[#4A2511]">
                <Lock className="w-3.5 h-3.5 text-[#8a4419] shrink-0" />
                <span>Se desbloquea mañana</span>
              </div>
            )}
            <p className="mt-1.5 text-center text-[8.5px] font-semibold text-[#6e3e1b] truncate">
              Evento de bienvenida · 14 días · {playerName}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};
