import React, { useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { QUEST_TOMES, QuestTomeEntry } from '../data/questTomesData';

interface QuestLibraryViewProps {
  onSelectTome: (tomeId: string) => void;
}

interface ShelfBay {
  id: string;
  ariaLabel: string;
  tomes: QuestTomeEntry[];
  isSealedShelf: boolean;
}

const SHELF_ARIA_LABELS: Record<string, string> = {
  omega_icespear: 'Balda I · Historia Principal',
  training_bastion: 'Balda II · Entrenamiento',
  tome_2_boletaria: 'Balda III · Crónicas Nuevas',
};

const BookcaseShelfBeam: React.FC<{ showCandleProp?: boolean }> = ({ showCandleProp = false }) => (
  <div className="relative -mt-2 z-20 w-full select-none pointer-events-none">
    {showCandleProp && (
      <img
        src="/assets/items/quest_shelf_candle_prop.webp"
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute left-[78px] -top-[30px] z-30 w-9 h-auto object-contain drop-shadow-[0_3px_5px_rgba(16,5,1,0.8)]"
      />
    )}
    <img
      src="/assets/items/quest_shelf_beam.webp"
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      className="w-full aspect-[1248/235] object-fill drop-shadow-[0_8px_12px_rgba(14,5,1,0.88)]"
    />
  </div>
);

export const QuestLibraryView: React.FC<QuestLibraryViewProps> = ({ onSelectTome }) => {
  const { isMissionCompleted } = useGame();
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [shakingTomeId, setShakingTomeId] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Drag-to-scroll inside the bookcase
  const scrollRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const startYRef = useRef(0);
  const startScrollRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDraggingRef.current = true;
    didDragRef.current = false;
    startYRef.current = e.clientY;
    startScrollRef.current = scrollRef.current?.scrollTop || 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !scrollRef.current) return;
    const deltaY = e.clientY - startYRef.current;
    if (Math.abs(deltaY) > 5) {
      didDragRef.current = true;
    }
    scrollRef.current.scrollTop = startScrollRef.current - deltaY;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    window.setTimeout(() => {
      didDragRef.current = false;
    }, 40);
  };

  const handleTomePress = (tome: QuestTomeEntry) => {
    if (didDragRef.current) return;

    if (!tome.unlocked) {
      sound.playSFX('click');
      setShakingTomeId(tome.id);
      setLockedNotice(
        `${tome.title} aún está sellado. Explora los tomos disponibles en las baldas superiores.`
      );
      window.setTimeout(() => setShakingTomeId(null), 320);
      if (noticeTimerRef.current) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setLockedNotice(null);
      }, 3200);
      return;
    }

    sound.playSFX('click');
    onSelectTome(tome.id);
  };

  // Every unlocked tome stands directly on its own carved wooden shelf plank ("balda"),
  // and sealed tomes share the bottom archive shelf ("Archivo Sellado").
  const shelfBays: ShelfBay[] = [
    ...QUEST_TOMES.filter((t) => t.unlocked).map((tome) => ({
      id: `bay_${tome.id}`,
      ariaLabel: SHELF_ARIA_LABELS[tome.id] ?? `${tome.tomeNumber} · ${tome.arcType}`,
      tomes: [tome],
      isSealedShelf: false,
    })),
    {
      id: 'bay_sealed_archive',
      ariaLabel: 'Balda IV · Archivo Sellado',
      tomes: QUEST_TOMES.filter((t) => !t.unlocked),
      isSealedShelf: true,
    },
  ];

  return (
    <div className="relative w-full h-full flex flex-col justify-start bg-[#1b0b04] select-none overflow-hidden">
      {/* Muted Warm Cartoony Carved Oak Bookcase Alcove Backdrop */}
      <img
        src="/assets/items/quest_library_bg.webp"
        alt="Estantería de Crónicas"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none z-0"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#160702]/32 via-[#1a0903]/20 to-[#0e0401]/72 pointer-events-none z-0"
      />

      {/* Scrollable Bookshelf Baldas nestled between the runic columns */}
      <div
        ref={scrollRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative z-10 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-3.5 pt-7 pb-28 space-y-4 cursor-grab active:cursor-grabbing touch-pan-y"
      >
        {shelfBays.map((bay, bayIndex) => (
          <section key={bay.id} aria-label={bay.ariaLabel} className="relative">
            {/* Shelf Bay Contents */}
            <div className="relative px-1 pt-1 pb-0">
              {!bay.isSealedShelf ? (
                bay.tomes.map((tome) => {
                  const completedCount = tome.missionIds.filter((id) =>
                    isMissionCompleted(id)
                  ).length;
                  const totalCount = tome.missionIds.length;
                  const hasMissionProgress = totalCount > 0;
                  const pct = hasMissionProgress
                    ? Math.min(100, Math.round((completedCount / totalCount) * 100))
                    : 0;

                  return (
                    <div key={tome.id} className="relative z-10 flex items-end gap-2">
                      {/* Cutout 3/4 Cartoony Grimoire standing directly on the shelf */}
                      <button
                        type="button"
                        onClick={() => handleTomePress(tome)}
                        aria-label={`Abrir ${tome.title}`}
                        className="group relative w-[104px] shrink-0 -mb-0.5 flex items-end justify-center cursor-pointer transition-transform duration-200 hover:-translate-y-1.5 hover:-rotate-1 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        <img
                          src={tome.coverImage}
                          alt={tome.title}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full h-auto object-contain drop-shadow-[3px_6px_6px_rgba(12,4,1,0.88)] transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </button>

                      {/* Clickable Muted Cartoony Parchment Chronicle Card with Paper Mask */}
                      <button
                        type="button"
                        onClick={() => handleTomePress(tome)}
                        aria-label={`Abrir ${tome.title}`}
                        className="group relative flex-1 min-w-0 min-h-[150px] text-left cursor-pointer drop-shadow-[0_5px_7px_rgba(16,5,1,0.82)] transition-transform duration-150 hover:-translate-y-1 hover:rotate-[0.35deg] hover:brightness-[1.04] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-300"
                      >
                        <img
                          src="/assets/items/quest_tome_parchment_card.webp"
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
                        />

                        {/* Strictly masked inner paper area */}
                        <div className="relative z-10 h-full px-[13.5%] py-[14%]">
                          <div className="h-full w-full overflow-hidden flex flex-col justify-between gap-1.5 px-1 py-0.5">
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1 text-[8.5px] text-[#6d3211] font-black uppercase tracking-wide leading-tight">
                                <span className="shrink-0">{tome.tomeNumber}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{tome.arcType}</span>
                              </div>
                              <h2 className="font-serif font-black text-[11.5px] leading-[1.14] text-[#281004] text-balance line-clamp-2 drop-shadow-[0_1px_0_rgba(245,236,214,0.5)]">
                                {tome.title}
                              </h2>
                              <p className="text-[9px] leading-[1.28] text-[#46220d] font-semibold line-clamp-3">
                                {tome.synopsis}
                              </p>
                            </div>

                            {/* Muted Cel-Shaded Progress Bar contained strictly inside paper mask */}
                            {hasMissionProgress ? (
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center justify-between gap-1 text-[8.5px] text-[#3a1706] font-mono font-extrabold tabular-nums leading-none">
                                  <span className="truncate">
                                    {tome.chaptersCount === 1
                                      ? '1 Capítulo'
                                      : `${tome.chaptersCount} Capítulos`}
                                  </span>
                                  <span className="shrink-0">
                                    {completedCount}/{totalCount} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-2.5 rounded-full bg-[#240d04] border-[1.5px] border-[#1a0903] p-[1.5px] overflow-hidden shadow-inner">
                                  <div
                                    className="relative h-full rounded-full bg-gradient-to-r from-[#9a3412] via-[#c26114] to-[#d69e2e] transition-all duration-300 overflow-hidden"
                                    style={{ width: `${pct}%` }}
                                  >
                                    <div className="h-[2px] w-full bg-white/25 rounded-full mt-[1px]" />
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-1 text-[8.5px] text-[#46220d] font-extrabold pt-1 border-t border-[#9f7445]/40 tabular-nums leading-tight">
                                <span className="truncate">Desafío repetible</span>
                                <span className="shrink-0">3 Niveles · Oro/EXP</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Top Frame Mask Overlay guarantees border & brass corners stay clean */}
                        <img
                          src="/assets/items/quest_tome_parchment_frame.webp"
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-20"
                        />
                      </button>
                    </div>
                  );
                })
              ) : (
                /* Sealed Archive Shelf (Balda IV) */
                <div className="relative z-10 grid grid-cols-2 gap-2">
                  {bay.tomes.map((tome) => {
                    const isShaking = shakingTomeId === tome.id;
                    return (
                      <button
                        key={tome.id}
                        type="button"
                        onClick={() => handleTomePress(tome)}
                        className={`group relative text-left cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 hover:-rotate-[0.5deg] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-amber-300 ${
                          isShaking ? '-translate-x-1' : ''
                        }`}
                        title={`${tome.title} (Próximamente)`}
                      >
                        <img
                          src="/assets/items/quest_sealed_plaque.webp"
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_4px_6px_rgba(12,4,1,0.85)] z-0"
                        />

                        <div className="relative z-10 px-4 py-3.5 flex items-center gap-2 overflow-hidden">
                          <div className="relative w-[42px] shrink-0 flex items-center justify-center">
                            <img
                              src={tome.coverImage}
                              alt={tome.title}
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="w-full h-auto object-contain drop-shadow-[2px_4px_4px_rgba(8,2,0,0.92)] brightness-95 group-hover:brightness-105 transition-all duration-200"
                            />
                          </div>

                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1 text-[8px] font-black uppercase tracking-wide text-amber-300/90">
                              <Lock className="w-2.5 h-2.5 text-amber-400/90 shrink-0" />
                              <span className="truncate">{tome.tomeNumber}</span>
                            </div>
                            <div className="font-serif font-black text-[10px] leading-tight text-amber-50/95 line-clamp-2 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.95)]">
                              {tome.title}
                            </div>
                            <div className="text-[8px] text-amber-200/70 leading-snug truncate">
                              {tome.arcType}
                            </div>
                            <div className="text-[8.5px] font-black text-amber-400/90 pt-0.5">
                              Próximamente
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chunky Cartoony Carved Oak Shelf Beam ("Balda") */}
            <BookcaseShelfBeam showCandleProp={bayIndex === 0} />
          </section>
        ))}
      </div>

      {/* Inline Sealed-Tome Feedback Notice */}
      {lockedNotice && (
        <div
          role="status"
          className="absolute bottom-[106px] inset-x-4 z-30 drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)] pointer-events-none"
        >
          <div className="relative px-5 py-3 text-center">
            <img
              src="/assets/items/quest_sealed_plaque.webp"
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
            />
            <p className="relative z-10 text-[11px] font-semibold leading-snug text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {lockedNotice}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
