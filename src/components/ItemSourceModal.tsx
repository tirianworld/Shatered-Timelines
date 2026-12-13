import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ItemSourceAction,
  ItemSourceEntry,
  resolveItemSources,
} from '../data/itemSources';
import { sound } from '../services/soundService';
import { useCutoutAsset } from '../utils/cutoutAsset';
import { NormalizedItemIcon } from './NormalizedItemIcon';
import { TieflingTicketIcon } from '../utils/ticketIcon';
import scrollPanelImg from '../assets/images/exclusive_passive_scroll_panel_1795456548534.jpg';

const EmeraldMiniOrnament: React.FC = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-[1.5px] rounded-[2px] border border-[#f0d07a]/55"
  />
);

export const ItemSourceModal: React.FC = () => {
  const {
    itemSourceQuery,
    closeItemSource,
    gold,
    summonCrystals,
    astralShards,
    tieflingTickets,
    shelfInventory,
    inventory,
    getMaterialCount,
    currentTab,
    activeQuestTome,
    navigateTo,
    setPendingShopCategory,
    setActiveQuestTome,
    setIsDailyRewardsOpen,
    setIsMailboxOpen,
    openNewPlayerEvent,
  } = useGame();

  const [canScrollDown, setCanScrollDown] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const scrollBgCutout = useCutoutAsset(scrollPanelImg, 'dark-bg');

  const resolved = useMemo(
    () => (itemSourceQuery ? resolveItemSources(itemSourceQuery) : null),
    [itemSourceQuery]
  );

  // Calcula en vivo la cantidad en posesión del objeto o divisa consultada.
  const ownedCount = useMemo(() => {
    if (!itemSourceQuery || !resolved) return 0;
    if (typeof itemSourceQuery.ownedCountOverride === 'number') {
      return itemSourceQuery.ownedCountOverride;
    }
    if (resolved.currencyKind === 'gold') return gold;
    if (resolved.currencyKind === 'summon_crystals') return summonCrystals;
    if (resolved.currencyKind === 'astral_shards') return astralShards;
    if (resolved.currencyKind === 'tiefling_tickets') return tieflingTickets;

    const cleanName = resolved.name.trim().toLowerCase();
    const byMaterial = itemSourceQuery.icon
      ? getMaterialCount(itemSourceQuery.icon, resolved.name)
      : 0;
    if (byMaterial > 0) return byMaterial;

    const shelfCount = shelfInventory
      .filter(
        (it) =>
          (itemSourceQuery.id && it.id === itemSourceQuery.id) ||
          it.name.trim().toLowerCase() === cleanName
      )
      .reduce((sum, it) => sum + it.count, 0);
    if (shelfCount > 0) return shelfCount;

    const invCount = inventory
      .filter(
        (it) =>
          (itemSourceQuery.id && it.id === itemSourceQuery.id) ||
          it.name.trim().toLowerCase() === cleanName
      )
      .reduce((sum, it) => sum + it.count, 0);
    return invCount;
  }, [
    itemSourceQuery,
    resolved,
    gold,
    summonCrystals,
    astralShards,
    tieflingTickets,
    getMaterialCount,
    shelfInventory,
    inventory,
  ]);

  const checkScroll = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    setCanScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
  };

  useEffect(() => {
    if (!resolved) return;
    checkScroll();
    const raf = requestAnimationFrame(checkScroll);
    return () => cancelAnimationFrame(raf);
  }, [resolved]);

  useEffect(() => {
    if (!itemSourceQuery) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        closeItemSource();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [itemSourceQuery, closeItemSource]);

  if (!itemSourceQuery || !resolved) return null;

  const targetContainer =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  const isAlreadyAtDestination = (action: ItemSourceAction): boolean => {
    if (action.type === 'tab') {
      if (action.tab === 'draw') return currentTab === 'draw' || currentTab === 'gacha';
      return currentTab === action.tab;
    }
    if (action.type === 'quest_tome') {
      return currentTab === 'quest' && activeQuestTome === action.tomeId;
    }
    return false;
  };

  const handleGoNow = (entry: ItemSourceEntry) => {
    sound.playSFX('click');
    const onNavigate = itemSourceQuery.onNavigate;
    closeItemSource();
    if (onNavigate) {
      onNavigate();
    }

    const { action } = entry;
    if (action.type === 'shop') {
      setPendingShopCategory(action.category);
      if (currentTab !== 'shop') {
        navigateTo('shop');
      }
      return;
    }

    if (action.type === 'quest_tome') {
      setActiveQuestTome(action.tomeId);
      if (currentTab !== 'quest') {
        navigateTo('quest');
      }
      return;
    }

    if (action.type === 'tab') {
      if (currentTab !== action.tab) {
        navigateTo(action.tab);
      }
      return;
    }

    if (action.type === 'modal') {
      if (action.modal === 'daily_rewards') {
        setIsDailyRewardsOpen(true);
      } else if (action.modal === 'mailbox') {
        setIsMailboxOpen(true);
      } else if (action.modal === 'new_player_event') {
        openNewPlayerEvent();
      }
    }
  };

  const handleScrollDown = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    sound.playSFX('click');
    el.scrollBy({ top: 110, behavior: 'smooth' });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Dónde conseguir ${resolved.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          closeItemSource();
        }
      }}
      className={`${
        isBodyPortal ? 'fixed' : 'absolute'
      } inset-0 z-[160] flex items-center justify-center bg-[#140A05]/80 px-1.5 py-3 select-none`}
    >
      {/* Contenedor con proporción exacta del pergamino oscuro estilo 7DS (896x1200) */}
      <div
        className="relative aspect-[896/1200] w-full max-w-[430px] max-h-[88vh] drop-shadow-[0_24px_48px_rgba(0,0,0,0.95)]"
        style={{ width: 'min(100%, 430px, 65.5vh)' }}
      >
        {/* Pergamino oscuro bicolor recortado sin fondo */}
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
            closeItemSource();
          }}
          aria-label="Cerrar guía de obtención"
          className="absolute top-[13.6%] right-[14.2%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.55)]"
          />
        </button>

        {/* Zona superior crema: Título + Marco dorado del objeto + Nombre y posesión */}
        <div className="absolute inset-x-[13.2%] top-[12.6%] h-[25.0%] flex flex-col items-center justify-center pt-1 pb-1">
          <h3 className="font-serif text-[15.5px] sm:text-[16.5px] font-black tracking-tight text-[#4c240c] leading-none drop-shadow-[0_1px_0_rgba(255,250,235,0.65)]">
            Dónde conseguir
          </h3>

          <div className="mt-1.5 flex items-center gap-2.5 w-full px-3">
            {/* Marco ornamental oscuro para el icono del objeto */}
            <div className="relative w-[56px] h-[56px] shrink-0 rounded-[9px] border-2 border-[#E5A93B] mat-wood-dark shadow-[0_3px_0_#160702] flex items-center justify-center p-1.5">
              {resolved.isTieflingTicket && resolved.icon ? (
                <TieflingTicketIcon
                  src={resolved.icon}
                  alt={resolved.name}
                  className="w-[40px] h-[40px] object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]"
                />
              ) : resolved.icon ? (
                <NormalizedItemIcon
                  src={resolved.icon}
                  alt={resolved.name}
                  boxClassName="w-[40px] h-[40px]"
                  imgClassName="filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]"
                />
              ) : (
                <span className="text-[26px] leading-none drop-shadow" aria-hidden="true">
                  {resolved.emoji || '📦'}
                </span>
              )}
            </div>

            {/* Nombre del objeto + metadatos limpios sin cápsulas */}
            <div className="min-w-0 flex-1 text-left">
              <h4 className="font-serif font-black text-[13.5px] sm:text-[14px] text-[#2d1204] leading-tight truncate drop-shadow-[0_1px_0_rgba(255,248,225,0.65)]">
                {resolved.name}
              </h4>
              <p className="mt-0.5 text-[10px] font-bold text-[#6e3e1b] leading-snug truncate">
                <span>{resolved.subtitle}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums font-black text-[#4c240c]">
                  Tienes {ownedCount.toLocaleString('es-ES')}
                </span>
              </p>
              <p className="mt-0.5 text-[9.5px] font-semibold text-[#5a3114]/90 leading-[1.25] line-clamp-2">
                {resolved.description}
              </p>
            </div>
          </div>
        </div>

        {/* Zona central oscura integrada sobre el recuadro biselado del pergamino */}
        <div className="absolute inset-x-[12.6%] top-[38.3%] bottom-[22.4%] flex flex-col overflow-hidden">
          {/* Subcabecera del listado */}
          <div className="shrink-0 px-3 pt-2 pb-1.5 border-b border-white/15 flex items-center justify-between">
            <span className="text-[11.5px] font-extrabold tracking-tight text-[#ffbe2e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
              Ubicaciones disponibles
            </span>
            <span className="text-[10px] font-mono tabular-nums font-bold text-[#cfc5b4]">
              {resolved.sources.length} {resolved.sources.length === 1 ? 'ruta' : 'rutas'}
            </span>
          </div>

          {/* Lista scrollable de fuentes con botones "Ir ahora" */}
          <div
            ref={scrollBodyRef}
            onScroll={checkScroll}
            className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2.5 py-2 space-y-1.5"
          >
            {resolved.sources.map((entry) => {
              const isHere = isAlreadyAtDestination(entry.action);
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-[6px] bg-black/32 border border-white/10 px-2.5 py-2 hover:border-[#f5d08a]/35 transition-colors"
                >
                  <div className="min-w-0 flex-1 text-left">
                    <p className="text-[11.5px] font-extrabold text-[#f6efe2] leading-tight truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 text-[9.5px] font-medium text-[#cfc5b4] leading-snug line-clamp-2">
                      {entry.subtitle}
                    </p>
                  </div>

                  {isHere ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-extrabold text-[#ffbe2e] whitespace-nowrap shrink-0">
                      <Check className="w-3 h-3 stroke-[2.8]" />
                      <span>Aquí</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleGoNow(entry)}
                      className="relative h-[30px] px-2.5 rounded-lg border-2 border-[#103824] mat-emerald shadow-[0_2px_0_#103824] inline-flex items-center justify-center gap-1 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffbe2e]"
                    >
                      <EmeraldMiniOrnament />
                      <span className="relative z-10 text-[10.5px] font-black text-white tracking-tight drop-shadow-[0_1px_0_rgba(0,0,0,0.7)]">
                        {entry.ctaLabel || 'Ir ahora'}
                      </span>
                      <ArrowRight className="relative z-10 w-3 h-3 text-[#fde68a] stroke-[2.8]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Franja dedicada inferior para flecha dorada de desplazamiento */}
          <div className="shrink-0 h-[18px] flex items-center justify-center bg-[#221a15]/90 border-t border-[#8A5A2B]/35">
            {canScrollDown && (
              <button
                type="button"
                onClick={handleScrollDown}
                aria-label="Ver más ubicaciones"
                className="w-7 h-4 flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
              >
                <svg viewBox="0 0 18 12" className="w-3.5 h-2.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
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

        {/* Franja inferior ornamental del pergamino */}
        <div className="absolute inset-x-[13.6%] top-[78.4%] bottom-[12.4%] flex items-center justify-center px-3 pointer-events-none">
          <span className="text-[9.5px] font-extrabold text-[#5c3515]/90 text-center leading-tight line-clamp-2 drop-shadow-[0_1px_0_rgba(255,248,230,0.7)]">
            {resolved.footerTip}
          </span>
        </div>
      </div>
    </div>,
    targetContainer
  );
};
