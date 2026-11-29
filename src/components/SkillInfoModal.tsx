import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getHeroSkillsForModal,
  highlightSkillDescription,
  resolveInitialSkillIndex,
  SkillIconKind,
  SkillModalHeroInput,
  SkillTierEntry,
} from '../data/heroSkillInfo';
import { sound } from '../services/soundService';

export interface SkillInfoModalProps {
  hero: SkillModalHeroInput;
  initialSkillIndex?: number;
  initialSkillName?: string;
  initialSkillId?: string;
  initialIsUltimate?: boolean;
  onClose: () => void;
  portalTarget?: HTMLElement | null;
}

const SkillTypeIcon: React.FC<{ kind: SkillIconKind }> = ({ kind }) => {
  switch (kind) {
    case 'bow':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-white/90 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19c2-7 7-12 14-14" />
          <path d="M5 19L19 5" />
          <path d="M15 5h4v4" />
          <path d="M4.5 14.5c2 2.5 3.5 4 6 5" />
        </svg>
      );
    case 'magic':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-white/90 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l1.6 4.2L18 8.8l-4.4 1.6L12 14.6l-1.6-4.2L6 8.8l4.4-1.6L12 3z" fill="currentColor" fillOpacity="0.22" />
          <path d="M5 20l5.5-5.5" />
          <circle cx="18" cy="17" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-white/90 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'heal':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-white/90 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor" fillOpacity="0.2" />
          <path d="M12 8.5v4M10 10.5h4" />
        </svg>
      );
    case 'ultimate':
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-[#ffbe2e] shrink-0" fill="currentColor">
          <path d="M12 2.5l2.7 5.7 6.3.9-4.5 4.4 1.1 6.2L12 16.8l-5.6 2.9 1.1-6.2L3 9.1l6.3-.9L12 2.5z" />
        </svg>
      );
    case 'sword':
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-white/90 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5z" fill="currentColor" fillOpacity="0.16" />
          <path d="M4 20l3.5-3.5M12.5 6.5l5 5" />
        </svg>
      );
  }
};

const CurvedGoldArrow: React.FC = () => (
  <svg
    viewBox="0 0 24 18"
    aria-hidden="true"
    className="w-[17px] h-[14px] shrink-0 drop-shadow-[0_1px_2px_rgba(77,34,8,0.45)]"
  >
    <defs>
      <linearGradient id="skillTierArrowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f59e0b" />
        <stop offset="60%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#fde047" />
      </linearGradient>
    </defs>
    <path
      d="M2 13 C6 7.5, 11 7, 15.5 8 L15.5 4.5 L22.5 9.5 L15.5 14.5 L15.5 11.2 C11.5 10.6, 7.2 11.2, 3.2 14.5 Z"
      fill="url(#skillTierArrowGrad)"
      stroke="#92400e"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
  </svg>
);

const FallbackFramedCard: React.FC<{
  tierEntry: SkillTierEntry;
  iconKind: SkillIconKind;
  portrait?: string;
  isUltimate: boolean;
}> = ({ tierEntry, iconKind, portrait, isUltimate }) => {
  const framePalette = isUltimate
    ? {
        border: 'border-[#E5A93B]',
        bg: 'bg-[#3C1E5E]',
        bar: 'bg-[#E5A93B]',
      }
    : tierEntry.tier === 3
      ? {
          border: 'border-[#E5A93B]',
          bg: 'bg-[#4A2511]',
          bar: 'bg-[#F5C542]',
        }
      : tierEntry.tier === 2
        ? {
            border: 'border-[#CBD5E1]',
            bg: 'bg-[#2B3748]',
            bar: 'bg-[#E2E8F0]',
          }
        : {
            border: 'border-[#B45309]',
            bg: 'bg-[#36190A]',
            bar: 'bg-[#D97706]',
          };

  const starCount = isUltimate ? 0 : tierEntry.tier;

  return (
    <div
      className={`relative w-full h-full rounded-[7px] border-2 ${framePalette.border} ${framePalette.bg} overflow-hidden flex flex-col items-center justify-between p-1 shadow-[inset_0_2px_0_rgba(255,255,255,0.12),0_3px_0_#160702]`}
    >
      <div className="w-full flex items-center justify-between px-0.5">
        <span className={`w-1.5 h-1.5 rounded-xs ${framePalette.bar}`} />
        <div className="scale-75 origin-right">
          <SkillTypeIcon kind={iconKind} />
        </div>
      </div>

      <div className="relative w-[82%] flex-1 my-0.5 rounded-[4px] overflow-hidden border border-[#2A1407] bg-[#1D0D05] flex items-center justify-center">
        {portrait ? (
          <img
            src={portrait}
            alt={tierEntry.title}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <SkillTypeIcon kind={iconKind} />
        )}
      </div>

      <div className="w-full flex items-center justify-center gap-0.5 pb-0.5 text-[9px] leading-none text-[#F5C542]">
        {isUltimate ? (
          <span className="font-black tracking-tight text-[8px] text-[#F5C542]">ULT</span>
        ) : (
          [1, 2, 3].map((idx) => (
            <span key={idx} className={idx <= starCount ? 'text-[#F5C542]' : 'text-stone-600'}>
              ★
            </span>
          ))
        )}
      </div>
    </div>
  );
};

export const SkillInfoModal: React.FC<SkillInfoModalProps> = ({
  hero,
  initialSkillIndex,
  initialSkillName,
  initialSkillId,
  initialIsUltimate,
  onClose,
  portalTarget,
}) => {
  const skills = useMemo(() => getHeroSkillsForModal(hero), [hero]);

  const resolvedInitialIdx = useMemo(() => {
    if (typeof initialSkillIndex === 'number' && initialSkillIndex >= 0 && initialSkillIndex < skills.length) {
      return initialSkillIndex;
    }
    return resolveInitialSkillIndex(skills, {
      skillName: initialSkillName,
      skillId: initialSkillId,
      isUltimate: initialIsUltimate,
    });
  }, [skills, initialSkillIndex, initialSkillName, initialSkillId, initialIsUltimate]);

  const [skillIdx, setSkillIdx] = useState<number>(resolvedInitialIdx);
  const [tierIdx, setTierIdx] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [canScrollDown, setCanScrollDown] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSkillIdx(resolvedInitialIdx);
    setTierIdx(0);
  }, [resolvedInitialIdx, hero.id]);

  const activeSkill = skills[skillIdx] ?? skills[0];
  const currentTier = activeSkill?.tiers[tierIdx] ?? activeSkill?.tiers[0];
  const segments = useMemo(
    () => highlightSkillDescription(currentTier?.description || ''),
    [currentTier?.description]
  );

  const checkScroll = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
  };

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
    checkScroll();
    const raf = requestAnimationFrame(checkScroll);
    return () => cancelAnimationFrame(raf);
  }, [skillIdx, tierIdx, hero.id]);

  const cycleSkill = (delta: number) => {
    if (skills.length <= 1) return;
    sound.playSFX('click');
    setSkillIdx((prev) => (prev + delta + skills.length) % skills.length);
    setTierIdx(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        onClose();
      } else if (e.key === 'ArrowLeft') {
        cycleSkill(-1);
      } else if (e.key === 'ArrowRight') {
        cycleSkill(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, skills.length]);

  const handleScrollDown = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    sound.playSFX('click');
    el.scrollBy({ top: 96, behavior: 'smooth' });
  };

  const targetContainer =
    portalTarget ?? (typeof document !== 'undefined' ? document.getElementById('game-canvas') || document.body : null);

  if (!targetContainer || !activeSkill || !currentTier) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Información de habilidades de ${hero.name}: ${currentTier.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className={`${isBodyPortal ? 'fixed' : 'absolute'} inset-0 z-[110] flex items-center justify-center bg-[#140A05]/80 px-2 py-4 select-none`}
    >
      {/* Pergamino 7DS de Información de habilidades */}
      <div className="relative w-full max-w-[392px] h-[min(78%,535px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
        {/* Fondo del pergamino estilo 7DS */}
        <img
          src="/assets/ui/rates_parchment_scroll.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />

        {/* Sello rojo X en esquina superior derecha */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          aria-label="Cerrar información de habilidades"
          className="absolute top-[12.4%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
          />
        </button>

        {/* Flechas laterales doradas para navegar entre habilidades del héroe */}
        {skills.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => cycleSkill(-1)}
              aria-label="Habilidad anterior"
              className="absolute -left-2.5 top-[37.5%] -translate-y-1/2 z-30 w-9 h-9 flex items-center justify-center cursor-pointer hover:scale-110 active:scale-90 transition-transform"
            >
              <svg viewBox="0 0 28 28" className="w-7 h-7 drop-shadow-[0_2px_0_#160702]">
                <path
                  d="M4 14 L18 5 L14.5 14 L18 23 Z"
                  fill="#F5C542"
                  stroke="#4A2511"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={() => cycleSkill(1)}
              aria-label="Siguiente habilidad"
              className="absolute -right-2.5 top-[37.5%] -translate-y-1/2 z-30 w-9 h-9 flex items-center justify-center cursor-pointer hover:scale-110 active:scale-90 transition-transform"
            >
              <svg viewBox="0 0 28 28" className="w-7 h-7 drop-shadow-[0_2px_0_#160702]">
                <path
                  d="M24 14 L10 5 L13.5 14 L10 23 Z"
                  fill="#F5C542"
                  stroke="#4A2511"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </>
        )}

        {/* Zona superior crema: Título + Cartas de rango (1★ -> 2★ -> 3★ o Definitiva) + leyenda */}
        <div className="absolute inset-x-[8.8%] top-[12.6%] h-[40.8%] flex flex-col items-center justify-between pt-2 pb-1.5">
          {/* Título superior con floritura */}
          <div className="flex flex-col items-center shrink-0">
            <h3 className="text-[15.5px] sm:text-[16px] font-black tracking-tight text-[#4c240c] leading-none">
              Información de habilidades
            </h3>
            <svg viewBox="0 0 110 10" aria-hidden="true" className="mt-1 w-24 h-2.5 text-[#8a6133]/75" fill="currentColor">
              <path d="M6 5h36l4-3 4 3h10l4-3 4 3h36v1H68l-4 3-4-3H50l-4 3-4-3H6V5z" />
              <circle cx="55" cy="5" r="2" />
            </svg>
          </div>

          {/* Tira de cartas de habilidad */}
          {!activeSkill.isUltimate ? (
            <div className="flex items-center justify-center gap-1.5 my-0.5">
              {activeSkill.tiers.map((t, idx) => {
                const isSelected = idx === tierIdx;
                const imgKey = `${activeSkill.id}_t${t.tier}`;
                const useImg = Boolean(t.image && !brokenImages[imgKey]);

                return (
                  <React.Fragment key={imgKey}>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setTierIdx(idx);
                      }}
                      aria-label={`${t.title} (Rango ${t.tier})`}
                      aria-pressed={isSelected}
                      className={`relative w-[78px] h-[110px] shrink-0 cursor-pointer rounded-[9px] transition-transform duration-150 ${
                        isSelected
                          ? 'scale-[1.04] z-10 ring-2 ring-[#38BDF8] bg-[#38BDF8]/15'
                          : 'opacity-95 hover:scale-[1.03]'
                      }`}
                    >
                      {useImg ? (
                        <img
                          src={t.image}
                          alt={t.title}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className="relative z-10 w-full h-full object-contain drop-shadow-[0_3px_0_rgba(22,7,2,0.5)]"
                        />
                      ) : (
                        <div className="relative z-10 w-full h-full">
                          <FallbackFramedCard
                            tierEntry={t}
                            iconKind={activeSkill.iconKind}
                            portrait={hero.portrait}
                            isUltimate={false}
                          />
                        </div>
                      )}
                    </button>

                    {idx < activeSkill.tiers.length - 1 && <CurvedGoldArrow />}
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center my-0.5">
              <div className="relative w-[86px] h-[120px] rounded-[10px] ring-2 ring-[#F5C542] bg-[#F5C542]/15">
                {currentTier.image && !brokenImages[`${activeSkill.id}_ult`] ? (
                  <img
                    src={currentTier.image}
                    alt={currentTier.title}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [`${activeSkill.id}_ult`]: true }))
                    }
                    className="relative z-10 w-full h-full object-contain drop-shadow-[0_3px_0_rgba(22,7,2,0.55)]"
                  />
                ) : (
                  <div className="relative z-10 w-full h-full">
                    <FallbackFramedCard
                      tierEntry={currentTier}
                      iconKind="ultimate"
                      portrait={hero.portrait}
                      isUltimate
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Leyenda de rango bajo las cartas */}
          <p className="px-2 text-center text-[10px] font-bold text-[#5a3114] leading-[1.28] shrink-0">
            {activeSkill.isUltimate
              ? 'Movimiento definitivo · Se desata al completar los orbes.'
              : 'Se producirá una subida de rango al tener dos habilidades juntas del mismo rango.'}
          </p>
        </div>

        {/* Banda central oscura integrada sobre el pergamino (título citado + descripción cian/dorado) */}
        <div
          className="absolute inset-x-[6.9%] top-[53.8%] bottom-[21.4%] flex flex-col overflow-hidden bg-[#362E27] border-y-2 border-[#251D17] shadow-[inset_0_2px_0_rgba(255,255,255,0.08),0_3px_0_#160702]"
        >
          {/* Esquinas ornamentales sutiles dentro del panel oscuro */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 bottom-1 w-3 h-3 border-l border-b border-[#8e7a68]/45 rounded-bl-[2px]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-1.5 bottom-1 w-3 h-3 border-r border-b border-[#8e7a68]/45 rounded-br-[2px]"
          />

          {/* Cabecera del panel oscuro: icono a la izquierda + título entre comillas centrado */}
          <div className="relative shrink-0 mx-3 pt-2.5 pb-1.5 border-b border-white/20 flex items-center justify-between gap-2">
            <div className="w-5 flex items-center justify-start">
              <SkillTypeIcon kind={activeSkill.iconKind} />
            </div>

            <h4 className="flex-1 text-center text-[12.5px] sm:text-[13px] font-extrabold tracking-tight text-[#f6efe2] leading-tight">
              "{currentTier.title}"
            </h4>

            <div className="w-5 shrink-0" aria-hidden="true" />
          </div>

          {/* Descripción scrollable */}
          <div
            ref={scrollBodyRef}
            onScroll={checkScroll}
            className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-2.5 pb-1 flex flex-col justify-center"
          >
            <p className="text-center text-[11.5px] sm:text-[12px] leading-[1.42] text-[#f3ede2] my-auto">
              {segments.map((seg, sIdx) => (
                <span
                  key={sIdx}
                  className={
                    seg.tone === 'gold'
                      ? 'font-bold text-[#ffbe2e]'
                      : seg.tone === 'cyan'
                        ? 'font-bold text-[#3cd8ff]'
                        : 'font-medium text-[#f3ede2]'
                  }
                >
                  {seg.text}
                </span>
              ))}
            </p>
          </div>

          {/* Franja inferior dedicada para flecha dorada de desplazamiento */}
          <div className="shrink-0 h-[15px] flex items-center justify-center bg-[#2A231D]">
            {canScrollDown && (
              <button
                type="button"
                onClick={handleScrollDown}
                aria-label="Desplazar descripción hacia abajo"
                className="w-7 h-3.5 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
              >
                <svg viewBox="0 0 18 12" className="w-3.5 h-2.5">
                  <path
                    d="M2 2 L9 10 L16 2 Q9 4 2 2 Z"
                    fill="#ffbe2e"
                    stroke="#4d2208"
                    strokeWidth="1.2"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Pie sutil sobre la zona inferior crema antes de la floritura del pergamino */}
        {skills.length > 1 && (
          <div className="pointer-events-none absolute inset-x-[12%] top-[79.2%] flex items-center justify-center">
            <span className="text-[9.5px] font-extrabold tracking-wide text-[#6b3c19]/80">
              {activeSkill.isUltimate
                ? `Movimiento definitivo · ${skillIdx + 1} / ${skills.length}`
                : `Habilidad ${skillIdx + 1} / ${skills.length}`}
            </span>
          </div>
        )}
      </div>
    </div>,
    targetContainer
  );
};
