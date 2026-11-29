import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { DAILY_REWARDS, getDailyReward } from '../data/dailyRewardsData';
import { DAILY_PRESENTERS, getDailyPresenter, getPresenterLine } from '../data/dailyRewardPresenters';
import { getArlemCombatSprite, getEdacornCombatSprite, getHeroEffectivePortrait } from '../data/heroSkins';
import { Check, CheckCircle2, Flame, Gift, Hourglass, Lock, Sparkles, Users, X } from 'lucide-react';

const CYCLE_DAYS = DAILY_REWARDS.length;

/** Milisegundos que faltan para el próximo reinicio (medianoche local). */
const msUntilReset = (): number => {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
};

const formatCountdown = (ms: number): string => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${`${h}`.padStart(2, '0')}:${`${m}`.padStart(2, '0')}:${`${s}`.padStart(2, '0')}`;
};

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

export const DailyRewardsModal: React.FC<{ autoOpenEnabled?: boolean }> = ({
  autoOpenEnabled = true,
}) => {
  const {
    isDailyRewardsOpen,
    setIsDailyRewardsOpen,
    dailyRewardAvailable,
    dailyRewardDay,
    dailyRewardStreak,
    dailyRewardClaimedToday,
    claimDailyReward,
    playerName,
    dailyRewardPresenterId,
    setDailyRewardPresenter,
    maybeOpenNewPlayerEventAfterDaily,
    equippedSkins,
  } = useGame();

  const [justClaimed, setJustClaimed] = useState(false);
  const [remaining, setRemaining] = useState(msUntilReset());
  const [showPicker, setShowPicker] = useState(false);
  const [transientLine, setTransientLine] = useState<string | null>(null);
  const autoOpened = useRef(false);
  const transientTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const presenter = getDailyPresenter(dailyRewardPresenterId);
  const reward = getDailyReward(dailyRewardDay);
  const claimed = dailyRewardClaimedToday || justClaimed;

  const bustWidth = 148;
  const bustHeight = 148;
  const bustScale = 292;

  const line = useMemo(
    () =>
      transientLine ??
      getPresenterLine(presenter, {
        claimed,
        isGrandPrize: reward.grand === true,
        day: dailyRewardDay,
        streak: dailyRewardStreak,
      }),
    [transientLine, presenter, claimed, reward.grand, dailyRewardDay, dailyRewardStreak]
  );

  // Se abre solo la primera vez que se carga el juego en el día (tras salir de la pantalla de título).
  useEffect(() => {
    if (!autoOpenEnabled || autoOpened.current) return;
    autoOpened.current = true;
    if (!dailyRewardAvailable) return;
    const timer = setTimeout(() => {
      setIsDailyRewardsOpen(true);
      sound.playSFX('powerup');
      launchConfetti({ particleCount: 70, spread: 65, origin: { y: 0.35 } });
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyRewardAvailable, autoOpenEnabled]);

  useEffect(() => {
    if (!isDailyRewardsOpen) {
      setJustClaimed(false);
      setShowPicker(false);
      setTransientLine(null);
      return;
    }
    setRemaining(msUntilReset());
    const id = setInterval(() => setRemaining(msUntilReset()), 1000);
    return () => clearInterval(id);
  }, [isDailyRewardsOpen]);

  useEffect(() => () => {
    if (transientTimer.current) clearTimeout(transientTimer.current);
  }, []);

  useEffect(() => {
    if (!isDailyRewardsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setIsDailyRewardsOpen(false);
        maybeOpenNewPlayerEventAfterDaily();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDailyRewardsOpen, setIsDailyRewardsOpen, maybeOpenNewPlayerEventAfterDaily]);

  if (!isDailyRewardsOpen) return null;

  /** Al cerrar las recompensas diarias se ofrece el evento de bienvenida. */
  const closeDailyRewards = () => {
    sound.playSFX('click');
    setIsDailyRewardsOpen(false);
    maybeOpenNewPlayerEventAfterDaily();
  };

  const showTransient = (text: string) => {
    setTransientLine(text);
    if (transientTimer.current) clearTimeout(transientTimer.current);
    transientTimer.current = setTimeout(() => setTransientLine(null), 3200);
  };

  const handleClaim = () => {
    if (claimed) return;
    const ok = claimDailyReward();
    if (!ok) return;
    setJustClaimed(true);
    launchConfetti({ particleCount: 150, spread: 95, origin: { y: 0.5 } });
  };

  const handleAssign = (presenterId: string) => {
    if (presenterId !== presenter.id) {
      setDailyRewardPresenter(presenterId);
      sound.playSFX('upgrade');
      showTransient(getDailyPresenter(presenterId).lines.assigned);
    }
    setShowPicker(false);
  };

  const streakCount = Math.max(1, dailyRewardStreak);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recompensas Diarias"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDailyRewards();
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[388px] h-[min(92vh,660px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
          onClick={closeDailyRewards}
          title="Cerrar recompensas diarias"
          aria-label="Cerrar recompensas diarias"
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
                <Gift className="w-4.5 h-4.5 text-[#f5d08a]" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif font-black text-[#2d1204] text-[15px] leading-tight truncate">
                  Recompensas Diarias
                </h2>
                <p className="text-[10px] font-semibold text-[#6e3e1b] leading-tight truncate">
                  Bastión de Icespear · Día {dailyRewardDay}/{CYCLE_DAYS}
                </p>
              </div>
            </div>

            {/* Racha y reinicio en texto limpio sin cápsulas */}
            <div className="mt-2 flex items-center justify-between gap-2 text-[9.5px] font-bold text-[#5a3114]">
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#c2410c] shrink-0" />
                <span>
                  Racha: <strong className="font-mono tabular-nums font-black text-[#2d1204]">{streakCount}</strong>{' '}
                  {streakCount === 1 ? 'día' : 'días'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Hourglass className="w-3 h-3 text-[#6e3e1b] shrink-0" />
                <span>
                  Reinicio{' '}
                  <strong className="font-mono tabular-nums font-black text-[#2d1204]">
                    {formatCountdown(remaining)}
                  </strong>
                </span>
              </span>
            </div>
          </header>

          {/* ===== Cuerpo desplazable en pantallas pequeñas ===== */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-2 flex flex-col justify-between gap-2 no-scrollbar">
            {/* ===== Escena del portador en marco de madera ===== */}
            <section className="relative shrink-0 h-[156px] rounded-[11px] border-2 border-[#2A1407] mat-wood-dark overflow-hidden shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_3px_0_#160702]">
              <img
                src="/assets/ui/nav_bar_wood_background.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-[#1B0A04]/60 pointer-events-none" />
              <div className="absolute inset-x-4 bottom-3 h-px bg-[#8a4419]/60 pointer-events-none" />

              {/* Retrato del portador */}
              <div
                className="absolute right-1.5 bottom-0 overflow-hidden pointer-events-none"
                style={{ width: bustWidth, height: bustHeight }}
              >
                <div className="relative flex h-full w-full justify-center">
                  <img
                    src={
                      presenter.id === 'arlem_diaz'
                        ? getArlemCombatSprite('idle', equippedSkins.arlem_diaz)
                        : presenter.id === 'edacorn'
                        ? getEdacornCombatSprite('idle', equippedSkins.edacorn)
                        : presenter.sprite
                    }
                    alt={presenter.name}
                    className="h-auto max-w-none shrink-0 animate-presenter-float drop-shadow-[0_10px_14px_rgba(0,0,0,0.85)]"
                    style={{
                      height: bustScale,
                      width: 'auto',
                      maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 82%, rgba(0,0,0,0) 100%)',
                      WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 82%, rgba(0,0,0,0) 100%)',
                    }}
                  />
                </div>
              </div>

              {/* Bocadillo de pergamino con la línea del portador */}
              <div className="relative z-10 h-full flex flex-col justify-between p-2.5 max-w-[58%]">
                <div className="relative rounded-[10px] border-2 border-[#2A1407] mat-parchment bg-[#F4E1C1] px-2.5 py-2 shadow-[inset_0_1px_0_#FFF6E5,0_3px_0_#160702]">
                  <div className="text-[8.5px] font-black uppercase tracking-wider text-[#8a4419] leading-none mb-1">
                    {presenter.name}
                  </div>
                  <p className="font-serif italic text-[10px] leading-snug text-[#281004] line-clamp-4">
                    “{line}”
                  </p>
                  <span
                    aria-hidden="true"
                    className="absolute top-5 -right-[6px] w-2.5 h-2.5 rotate-45 bg-[#F4E1C1] border-r-2 border-t-2 border-[#2A1407]"
                  />
                </div>

                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setShowPicker(true);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] border-2 border-[#2A1407] mat-brass text-[#240F04] text-[9px] font-black uppercase tracking-wide shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer"
                    title="Cambiar portador de recompensas"
                  >
                    <Users className="w-3 h-3 shrink-0" />
                    <span>Portador</span>
                  </button>
                </div>
              </div>

              {/* Selector inline de portador */}
              {showPicker && (
                <div className="absolute inset-0 z-20 p-2 mat-wood-oak flex flex-col justify-between animate-fade-in">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-[#fde68a]">
                      ¿Quién entrega tu tributo?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setShowPicker(false);
                      }}
                      className="w-5 h-5 rounded-[5px] border border-[#2A0B07] mat-crimson flex items-center justify-center text-white cursor-pointer"
                      aria-label="Cerrar selector"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {DAILY_PRESENTERS.map((candidate) => {
                      const isSelected = candidate.id === presenter.id;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => handleAssign(candidate.id)}
                          className={`group relative rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#F5C542] mat-brass shadow-[0_2px_0_#160702]'
                              : 'border-[#2A1407] mat-wood-dark hover:brightness-110'
                          }`}
                          title={`${candidate.name} · ${candidate.title}`}
                        >
                          <div className="relative h-[68px] bg-[#200c05] overflow-hidden">
                            <img
                              src={getHeroEffectivePortrait(candidate.id, candidate.portrait, equippedSkins)}
                              alt={candidate.name}
                              className={`w-full h-full object-cover object-top ${
                                isSelected ? 'opacity-100' : 'opacity-75 group-hover:opacity-100'
                              }`}
                            />
                            {isSelected && (
                              <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-[4px] mat-brass border border-[#2A1407] flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-[#2b1603]" strokeWidth={4} />
                              </span>
                            )}
                          </div>
                          <span
                            className={`block truncate px-1 py-[3px] text-[8px] font-black leading-tight ${
                              isSelected ? 'text-[#240F04]' : 'text-[#fef3c7]'
                            }`}
                          >
                            {candidate.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* ===== Riel de 7 días ===== */}
            <section className="shrink-0 rounded-[11px] mat-parchment-inset border-2 border-[#C8A471] px-2 py-2">
              <div className="grid grid-cols-7 gap-1">
                {DAILY_REWARDS.map((day) => {
                  const isToday = day.day === dailyRewardDay;
                  const isClaimedDay = claimed ? day.day <= dailyRewardDay : day.day < dailyRewardDay;
                  const isFuture = !isToday && !isClaimedDay;

                  return (
                    <div
                      key={day.day}
                      className="relative flex flex-col items-center gap-0.5"
                      title={day.title}
                    >
                      <span
                        className={`text-[8px] font-black uppercase tracking-wider leading-none ${
                          isToday ? 'text-[#8a4419]' : 'text-[#6e3e1b]'
                        }`}
                      >
                        D{day.day}
                      </span>

                      <div
                        className={`relative w-[34px] h-[34px] rounded-[8px] flex items-center justify-center border-2 transition-all shadow-[0_2px_0_#160702] ${
                          isToday && !claimed
                            ? 'border-[#2A1407] mat-brass shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702]'
                            : isClaimedDay
                            ? 'border-[#103824] mat-emerald'
                            : 'border-[#2A1407] mat-wood-dark'
                        }`}
                      >
                        <img
                          src={day.icon}
                          alt={day.title}
                          className={`w-[20px] h-[20px] object-contain ${
                            isFuture ? 'opacity-45 grayscale-[35%]' : ''
                          }`}
                        />
                        {isClaimedDay && (
                          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-[4px] mat-emerald border border-[#103824] flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-white" strokeWidth={4} />
                          </span>
                        )}
                        {isFuture && (
                          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-[4px] mat-wood-oak border border-[#2A1407] flex items-center justify-center">
                            <Lock className="w-[7px] h-[7px] text-[#f5d08a]" />
                          </span>
                        )}
                      </div>

                      <span
                        className={`font-mono tabular-nums text-[8px] font-black leading-none ${
                          isToday ? 'text-[#281004]' : 'text-[#5a3114]'
                        }`}
                      >
                        {day.crystals ? day.crystals : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ===== Tarjeta del tributo de hoy (Pergamino con remaches) ===== */}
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
                <img src={reward.icon} alt={reward.title} className="w-[40px] h-[40px] object-contain drop-shadow" />
                <span className="absolute -top-1.5 -left-1.5 px-1 py-[1px] rounded-[4px] mat-brass border border-[#2A1407] text-[#2b1603] text-[7.5px] font-black tracking-wide leading-none">
                  D{reward.day}
                </span>
              </div>

              <div className="relative z-10 min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <h3 className="font-serif font-black text-[12.5px] text-[#281004] truncate leading-tight">
                    {reward.title}
                  </h3>
                  {reward.grand && (
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-[8px] font-black uppercase tracking-wide text-[#9a3412]">
                      <Sparkles className="w-2.5 h-2.5" />
                      Gran premio
                    </span>
                  )}
                  {claimed && !reward.grand && (
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-black uppercase tracking-wide text-[#15803d]">
                      <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                      Recibido
                    </span>
                  )}
                </div>

                <p className="text-[9.5px] text-[#4A2511] font-semibold leading-snug line-clamp-2">
                  {reward.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {reward.gold ? (
                    <CurrencySlot
                      icon="/assets/items/moneda_de_moonhaven.webp"
                      value={`+${reward.gold.toLocaleString('es-ES')}`}
                    />
                  ) : null}
                  {reward.crystals ? (
                    <CurrencySlot
                      icon="/assets/items/gema_del_recuerdo.webp"
                      value={`+${reward.crystals.toLocaleString('es-ES')}`}
                      tone="crystal"
                    />
                  ) : null}
                  {reward.items?.map((item) => (
                    <CurrencySlot key={item.id} icon={item.icon} value={`${item.name} x${item.count}`} />
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* ===== Botón de reclamo / estado ===== */}
          <footer className="shrink-0 pt-2 border-t-2 border-[#C8A471]">
            {claimed ? (
              <div className="w-full rounded-[9px] border-2 border-[#8A5A2B]/70 mat-parchment-inset py-2 px-3 flex items-center justify-center gap-1.5 text-[10.5px] font-black uppercase tracking-wide text-[#4A2511]">
                <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />
                <span>Vuelve mañana</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#2d1204]">{formatCountdown(remaining)}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleClaim}
                className="w-full py-2.5 px-4 rounded-[9px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white font-serif font-black text-xs uppercase tracking-wider shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>Reclamar tributo</span>
              </button>
            )}
            <p className="mt-1.5 text-center text-[8.5px] font-semibold text-[#6e3e1b] truncate">
              Se renueva a medianoche · Ciclo de {CYCLE_DAYS} días · {playerName}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};
