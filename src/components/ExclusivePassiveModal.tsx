import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Sword } from 'lucide-react';
import { getHeroPassive, HeroPassiveSpec } from '../data/heroPassives';
import { PERSEO_QUEST_TOME_ID } from '../data/perseoStoryData';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { useCutoutAsset } from '../utils/cutoutAsset';
import scrollPanelImg from '../assets/images/exclusive_passive_scroll_panel_1795456548534.jpg';
import crestFrameImg from '../assets/images/exclusive_passive_crest_frame_1795456546815.jpg';
import handBadgeImg from '../assets/images/exclusive_passive_hand_badge_1795456548674.jpg';
import glossaryBtnImg from '../assets/images/exclusive_passive_glossary_btn_1795456548423.jpg';

export interface ExclusivePassiveHeroInput {
  id: string;
  name: string;
  portrait: string;
  heroClass?: string;
  attribute?: string;
  alliance?: string;
}

interface ExclusivePassiveModalProps {
  hero: ExclusivePassiveHeroInput;
  onClose: () => void;
  portalTarget?: HTMLElement | null;
  isLocked?: boolean;
  heroLevel?: number;
  onStartPassiveTrial?: () => void;
}

const ATTRIBUTE_ORB_MAP: Record<string, string> = {
  Sagrado: '/assets/items/atributo fe.webp',
  Natural: '/assets/items/atributo natural.webp',
  Profano: '/assets/items/atributo OSCURO.webp',
  Arcano: '/assets/items/atributo arcano.webp',
};

export const ExclusivePassiveModal: React.FC<ExclusivePassiveModalProps> = ({
  hero,
  onClose,
  portalTarget,
  isLocked = false,
  heroLevel = 1,
  onStartPassiveTrial,
}) => {
  const passive: HeroPassiveSpec = getHeroPassive(hero);
  const { setActiveQuestTome, setActiveQuestChapter, navigateTo } = useGame();
  const [showGlossary, setShowGlossary] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  const scrollBgCutout = useCutoutAsset(scrollPanelImg, 'dark-bg');
  const crestCutout = useCutoutAsset(crestFrameImg, 'white-bg-and-center');
  const handBadgeCutout = useCutoutAsset(handBadgeImg, 'dark-bg');
  const glossaryBtnCutout = useCutoutAsset(glossaryBtnImg, 'dark-bg');

  const checkScroll = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
  };

  useEffect(() => {
    checkScroll();
    const raf = requestAnimationFrame(checkScroll);
    return () => cancelAnimationFrame(raf);
  }, [hero.id, showGlossary]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleScrollDown = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    sound.playSFX('click');
    el.scrollBy({ top: 110, behavior: 'smooth' });
  };

  const targetContainer =
    portalTarget ?? (typeof document !== 'undefined' ? document.getElementById('game-canvas') || document.body : null);

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;
  const attributeOrbSrc = hero.attribute ? ATTRIBUTE_ORB_MAP[hero.attribute] : undefined;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Habilidad exclusiva de ${hero.name}: ${passive.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className={`${isBodyPortal ? 'fixed' : 'absolute'} inset-0 z-[110] flex items-center justify-center bg-[#140A05]/80 px-1.5 py-3 select-none`}
    >
      {/* Contenedor con proporción exacta del pergamino generado (896x1200) */}
      <div
        className="relative aspect-[896/1200] w-full max-w-[430px] max-h-[88vh] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
        style={{ width: 'min(100%, 430px, 65.5vh)' }}
      >
        {/* Pergamino bicolor estilo 7DS recorte limpio sin fondo */}
        <img
          src={scrollBgCutout}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-contain select-none"
        />

        {/* Sello rojo X en esquina superior derecha del pergamino */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          aria-label="Cerrar habilidad exclusiva"
          className="absolute top-[13.6%] right-[14.2%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
          />
        </button>

        {/* Zona superior crema: Título + Escudo heráldico dorado con retrato del héroe */}
        <div className="absolute inset-x-[13%] top-[12.8%] h-[24.8%] flex flex-col items-center justify-center pt-1 pb-1.5">
          <h3 className="text-[16px] sm:text-[17px] font-black tracking-tight text-[#4c240c] leading-none">
            Habilidad exclusiva
          </h3>

          <div className="relative mt-2 w-[78px] h-[78px] sm:w-[84px] sm:h-[84px] flex items-center justify-center drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
            {/* Retrato encajado al milímetro dentro de la ventana del escudo dorado */}
            <div
              style={{
                clipPath:
                  'polygon(50% 8.5%, 64% 14.5%, 79.5% 19%, 79.5% 57%, 77.5% 63%, 74% 69%, 68% 75%, 59% 81%, 50% 87.5%, 41% 81%, 32% 75%, 25.5% 69%, 22.5% 63%, 20.5% 57%, 20.5% 19%, 36% 14.5%)',
              }}
              className="absolute inset-0 bg-[#1a0d05] overflow-hidden"
            >
              <div className="absolute inset-x-[19%] top-[8%] bottom-[12%]">
                <img
                  src={hero.portrait}
                  alt={passive.name}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className={`w-full h-full object-cover object-top ${isLocked ? 'opacity-50 grayscale-[45%]' : ''}`}
                />
                {isLocked && (
                  <div className="absolute inset-0 bg-[#140803]/40 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-[#2a1205]/95 border-2 border-[#f5c542] flex items-center justify-center shadow-[0_3px_8px_rgba(0,0,0,0.85)]">
                      <Lock className="w-4 h-4 text-[#fde68a]" strokeWidth={2.6} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Marco dorado con laureles recortado */}
            <img
              src={crestCutout}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="relative z-10 w-full h-full object-contain pointer-events-none"
            />
          </div>
        </div>

        {/* Zona central oscura integrada exactamente sobre el recuadro biselado del pergamino */}
        <div className="absolute inset-x-[12.6%] top-[38.3%] bottom-[22.4%] flex flex-col overflow-hidden">
          {/* Cabecera del nombre de la pasiva + insignias derecha */}
          <div className="relative shrink-0 px-3 pt-2.5 pb-2 border-b border-white/15 flex items-center justify-center">
            <h4 className="px-12 text-center text-[13px] sm:text-[13.5px] font-extrabold tracking-tight text-[#f6efe2] leading-tight">
              {showGlossary ? 'Sinergias y Glosario' : passive.name}
            </h4>

            {/* Insignias 7DS: mano azul (asset integrado) + ALL verde */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              <img
                src={handBadgeCutout}
                alt="Pasiva de combate"
                title="Pasiva única de combate"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-[21px] h-[21px] object-contain"
              />
              <span
                title={`Aplicable en: ${passive.scope}`}
                className="mat-emerald px-1.5 py-[2px] rounded-[4px] border border-[#103824] text-[8.5px] font-black tracking-tight text-white leading-none shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#0A2416]"
              >
                {passive.scope}
              </span>
            </div>
          </div>

          {/* Cuerpo scrollable de cláusulas con resaltado dorado y cian */}
          <div
            ref={scrollBodyRef}
            onScroll={checkScroll}
            className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-3.5 py-2 space-y-2 text-[11.5px] sm:text-[12px] leading-[1.44] text-[#f3ede2]"
          >
            {!showGlossary ? (
              passive.clauses.map((clause, cIdx) => (
                <p key={cIdx} className="text-left">
                  {clause.map((seg, sIdx) => (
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
              ))
            ) : (
              <div className="space-y-2">
                <div className="rounded-[5px] bg-[#241B14] border border-[#5A3F2B] px-2.5 py-1.5 text-[10.5px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#cfc5b4] font-semibold">Raza</span>
                    <span className="font-bold text-[#3cd8ff]">{passive.race}</span>
                  </div>
                  {passive.origin && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#cfc5b4] font-semibold">Origen</span>
                      <span className="font-bold text-[#f3ede2]">{passive.origin}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#cfc5b4] font-semibold">Grupo / Alianza</span>
                    <span className="font-bold text-[#ffbe2e]">{passive.group}</span>
                  </div>
                  {hero.attribute && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#cfc5b4] font-semibold">Atributo</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#f3ede2]">
                        {attributeOrbSrc && (
                          <img
                            src={attributeOrbSrc}
                            alt={hero.attribute}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-3.5 h-3.5 object-contain"
                          />
                        )}
                        <span>{hero.attribute}</span>
                      </span>
                    </div>
                  )}
                  {hero.heroClass && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#cfc5b4] font-semibold">Clase</span>
                      <span className="font-bold text-[#f3ede2]">{hero.heroClass}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {passive.glossary.map((entry) => (
                    <div key={entry.term} className="border-b border-white/10 pb-1.5 last:border-b-0">
                      <p className="text-[11px] font-bold text-[#3cd8ff] leading-tight">
                        {entry.term}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#e7dfd2] leading-snug">
                        {entry.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Franja dedicada inferior para flecha dorada de desplazamiento (sin solapar el texto) */}
          <div className="shrink-0 h-[18px] flex items-center justify-center bg-[#2a2520]/80">
            {canScrollDown && (
              <button
                type="button"
                onClick={handleScrollDown}
                aria-label="Desplazar descripción hacia abajo"
                className="w-7 h-4 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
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

        {/* Franja inferior ornamental del pergamino: botón de desbloqueo si está bloqueada o etiqueta sutil + lupa */}
        <div className="absolute inset-x-[13.2%] top-[78.2%] bottom-[12.2%] flex items-center justify-between gap-1.5 px-2.5 pointer-events-none">
          {hero.id === 'perseo' ? (
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                onClose();
                navigateTo('quest');
                setActiveQuestTome(PERSEO_QUEST_TOME_ID);
                setActiveQuestChapter(1);
              }}
              className="pointer-events-auto flex-1 py-1.5 px-2.5 rounded-[7px] bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e] border border-[#7dd3fc]/90 text-[#f0f9ff] text-[10px] font-black tracking-wide shadow-[0_2px_0_#051320] hover:brightness-110 active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sword className="w-3.5 h-3.5 text-[#bae6fd] shrink-0" />
              <span className="truncate">Misiones de Perseo</span>
            </button>
          ) : isLocked && onStartPassiveTrial ? (
            <button
              type="button"
              onClick={onStartPassiveTrial}
              className="pointer-events-auto flex-1 py-1.5 px-2.5 rounded-[7px] bg-gradient-to-b from-[#d97706] via-[#b45309] to-[#7c2d12] border border-[#fde68a]/85 text-[#fffbeb] text-[10px] font-black tracking-wide shadow-[0_2px_0_#2a1105] hover:brightness-110 active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sword className="w-3.5 h-3.5 text-[#fde68a] shrink-0" />
              <span className="truncate">Misión Solo (Nv. {heroLevel})</span>
            </button>
          ) : (
            <span className="text-[9.5px] font-extrabold text-[#5c3515]/85 truncate pr-2">
              {passive.race}{passive.origin ? ` · ${passive.origin}` : ''} · {passive.group}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setShowGlossary((prev) => !prev);
            }}
            aria-label={showGlossary ? 'Volver a habilidad exclusiva' : 'Ver sinergias y glosario'}
            title={showGlossary ? 'Volver a pasiva' : 'Ver sinergias de raza, grupo y glosario'}
            className={`pointer-events-auto relative w-[34px] h-[34px] shrink-0 flex items-center justify-center cursor-pointer rounded-md transition-transform hover:scale-110 active:scale-95 ${
              showGlossary
                ? 'ring-2 ring-[#F5C542] bg-[#F5C542]/20'
                : 'drop-shadow-[0_2px_0_rgba(22,7,2,0.75)]'
            }`}
          >
            <img
              src={glossaryBtnCutout}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full h-full object-contain"
            />
          </button>
        </div>
      </div>
    </div>,
    targetContainer
  );
};
