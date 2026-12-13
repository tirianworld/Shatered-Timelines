import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { Check, CheckCheck, Mail } from 'lucide-react';
import { sound } from '../services/soundService';

export const MailboxModal: React.FC = () => {
  const { isMailboxOpen, setIsMailboxOpen, mailItems, claimMailReward } = useGame();
  const [filter, setFilter] = useState<'all' | 'pending'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStartY = useRef(0);
  const dragStartScroll = useRef(0);
  const isDragging = useRef(false);
  const didDrag = useRef(false);

  useEffect(() => {
    if (!isMailboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setIsMailboxOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMailboxOpen, setIsMailboxOpen]);

  if (!isMailboxOpen) return null;

  const unclaimedCount = mailItems.filter((m) => !m.claimed).length;
  const visibleItems =
    filter === 'pending' ? mailItems.filter((m) => !m.claimed) : mailItems;

  const handleClose = () => {
    sound.playSFX('click');
    setIsMailboxOpen(false);
  };

  const handleClaimAll = () => {
    if (unclaimedCount === 0) return;
    sound.playSFX('chime');
    mailItems.forEach((m) => {
      if (!m.claimed) {
        claimMailReward(m.id);
      }
    });
  };

  const toggleExpand = (id: string) => {
    if (didDrag.current) return;
    sound.playSFX('click');
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    isDragging.current = true;
    didDrag.current = false;
    dragStartY.current = e.clientY;
    dragStartScroll.current = scrollRef.current?.scrollTop ?? 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current || !scrollRef.current) return;
    const deltaY = e.clientY - dragStartY.current;
    if (Math.abs(deltaY) > 5) {
      didDrag.current = true;
    }
    scrollRef.current.scrollTop = dragStartScroll.current - deltaY;
  };

  const handlePointerUp = () => {
    isDragging.current = false;
    window.setTimeout(() => {
      didDrag.current = false;
    }, 40);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buzón de la Guarnición"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[388px] h-[min(90vh,640px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
          title="Cerrar buzón"
          aria-label="Cerrar buzón"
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
          {/* Cabecera */}
          <header className="shrink-0 pb-2 border-b-2 border-[#C8A471] pr-7">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg mat-wood-dark border-2 border-[#2A1407] flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_2px_0_#160702] shrink-0">
                <Mail className="w-4.5 h-4.5 text-[#f5d08a]" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif font-black text-[#2d1204] text-[15px] leading-tight truncate">
                  Buzón de la Guarnición
                </h3>
                <p className="text-[10px] font-semibold text-[#6e3e1b] leading-tight truncate">
                  Avisos de Moonhaven y suministros
                </p>
              </div>
            </div>

            {/* Barra de filtros y acción global */}
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setFilter('all');
                  }}
                  className={`px-2.5 py-1 rounded-[6px] border-2 text-[10px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-all active:translate-y-0.5 ${
                    filter === 'all'
                      ? 'mat-brass border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                      : 'mat-wood-oak border-[#2A1407] text-[#fef3c7] hover:brightness-110 shadow-[0_2px_0_#160702]'
                  }`}
                >
                  Todos ({mailItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setFilter('pending');
                  }}
                  className={`px-2.5 py-1 rounded-[6px] border-2 text-[10px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-all active:translate-y-0.5 ${
                    filter === 'pending'
                      ? 'mat-brass border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                      : 'mat-wood-oak border-[#2A1407] text-[#fef3c7] hover:brightness-110 shadow-[0_2px_0_#160702]'
                  }`}
                >
                  Pendientes ({unclaimedCount})
                </button>
              </div>

              {unclaimedCount > 0 && (
                <button
                  type="button"
                  onClick={handleClaimAll}
                  className="px-2.5 py-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[10px] font-black uppercase tracking-wide whitespace-nowrap shrink-0 shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center gap-1"
                  title="Reclamar todas las recompensas pendientes"
                >
                  <CheckCheck className="w-3 h-3 shrink-0" />
                  <span>Todo</span>
                </button>
              )}
            </div>
          </header>

          {/* Lista desplazable de cartas */}
          <div
            ref={scrollRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-2.5 pr-0.5 space-y-2.5 cursor-grab active:cursor-grabbing no-scrollbar"
          >
            {visibleItems.length === 0 ? (
              <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 py-8 rounded-[11px] mat-parchment-inset border-2 border-[#C8A471]">
                <div className="w-12 h-12 rounded-xl mat-wood-dark border-2 border-[#2A1407] flex items-center justify-center mb-2.5 shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_2px_0_#160702]">
                  <Mail className="w-6 h-6 text-[#f5d08a]" />
                </div>
                <p className="font-serif font-black text-sm text-[#2d1204]">
                  {filter === 'pending' ? 'Sin envíos pendientes' : 'Tu buzón está vacío'}
                </p>
                <p className="text-[11px] font-semibold text-[#6e3e1b] mt-1 max-w-[220px] leading-snug">
                  {filter === 'pending'
                    ? 'Ya has recogido todos los suministros y avisos de la guarnición.'
                    : 'No hay cartas ni suministros pendientes de Moonhaven.'}
                </p>
              </div>
            ) : (
              visibleItems.map((mail) => {
                const hasRewards = Boolean(mail.rewardGold || mail.rewardCrystals);
                const isExpanded = Boolean(expandedIds[mail.id]);

                return (
                  <article
                    key={mail.id}
                    onClick={() => toggleExpand(mail.id)}
                    className={`relative w-full rounded-[11px] border-2 border-[#2A1407] px-3 py-2.5 cursor-pointer transition-all ${
                      mail.claimed
                        ? 'mat-parchment-inset bg-[#E8CE9F] opacity-90 shadow-[inset_0_1px_0_rgba(255,246,229,0.5),0_2px_0_#160702]'
                        : 'mat-parchment bg-[#F4E1C1] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] hover:-translate-y-0.5'
                    }`}
                  >
                    {/* Marco interior y remaches de latón estilo cartoony */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                    />
                    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
                    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />

                    <div className="relative z-10 space-y-1.5">
                      {/* Metadatos limpios sin cápsulas */}
                      <div className="flex items-center justify-between gap-2 text-[9.5px] leading-none">
                        <div className="flex items-center gap-1.5 min-w-0 font-bold text-[#6e3e1b]">
                          <span className="truncate">{mail.sender}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums shrink-0">{mail.date}</span>
                        </div>
                        {!mail.claimed && (
                          <span className="font-black uppercase tracking-wider text-[#b91c1c] shrink-0">
                            Nuevo
                          </span>
                        )}
                      </div>

                      {/* Título de la carta */}
                      <h4 className="font-serif font-black text-[#281004] text-[12.5px] leading-snug text-balance">
                        {mail.title}
                      </h4>

                      {/* Cuerpo del mensaje */}
                      <p
                        className={`text-[10.5px] text-[#4A2511] leading-relaxed font-semibold ${
                          isExpanded ? '' : 'line-clamp-3'
                        }`}
                      >
                        {mail.body}
                      </p>

                      {/* Fila inferior de suministros y acción */}
                      <div className="pt-1.5 border-t border-[#C89F68]/70 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          {mail.rewardGold ? (
                            <div className="flex items-center gap-1 rounded-[6px] mat-wood-dark border border-[#2A1407] px-2 py-0.5 shadow-[inset_0_1px_0_rgba(255,220,170,0.12)]">
                              <img
                                src="/assets/items/moneda_de_moonhaven.webp"
                                alt="Oro"
                                className="w-3.5 h-3.5 object-contain shrink-0"
                              />
                              <span className="font-mono tabular-nums font-black text-[#fde68a] text-[10.5px]">
                                +{mail.rewardGold.toLocaleString()}
                              </span>
                            </div>
                          ) : null}
                          {mail.rewardCrystals ? (
                            <div className="flex items-center gap-1 rounded-[6px] mat-wood-dark border border-[#2A1407] px-2 py-0.5 shadow-[inset_0_1px_0_rgba(255,220,170,0.12)]">
                              <img
                                src="/assets/items/gema_del_recuerdo.webp"
                                alt="Cristales del Recuerdo"
                                className="w-3.5 h-3.5 object-contain shrink-0"
                              />
                              <span className="font-mono tabular-nums font-black text-[#7dd3fc] text-[10.5px]">
                                +{mail.rewardCrystals.toLocaleString()}
                              </span>
                            </div>
                          ) : null}
                          {!hasRewards && (
                            <span className="text-[10px] font-semibold text-[#6e3e1b]">
                              Comunicado oficial
                            </span>
                          )}
                        </div>

                        {mail.claimed ? (
                          <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-[#5a3114] shrink-0">
                            <Check className="w-3.5 h-3.5 text-[#15803d]" />
                            <span>Reclamado</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('chime');
                              claimMailReward(mail.id);
                            }}
                            className="px-3 py-1.5 rounded-[7px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer"
                          >
                            {hasRewards ? 'Reclamar' : 'Marcar leído'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
