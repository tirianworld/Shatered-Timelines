import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Hammer } from 'lucide-react';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';

export interface ForgeMilestoneStats {
  totalCrafted: number;
  rCount: number;
  srCount: number;
  ssrCount: number;
  craftedCategories: string[];
  craftedElements: string[];
}

export interface ForgeMilestoneDef {
  id: string;
  title: string;
  description: string;
  category: 'progreso' | 'rareza' | 'maestria';
  target: number;
  rewardCrystals: number;
  getProgress: (stats: ForgeMilestoneStats) => number;
}

export const FORGE_MILESTONES: ForgeMilestoneDef[] = [
  // --- PROGRESO (CANTIDAD) ---
  {
    id: 'craft_count_1',
    title: 'Primer Golpe de Martillo',
    description: 'Forja tu primera pieza de equipo en el taller.',
    category: 'progreso',
    target: 1,
    rewardCrystals: 100,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_3',
    title: 'Herrero Aprendiz',
    description: 'Forja 3 piezas de equipo en la herrería.',
    category: 'progreso',
    target: 3,
    rewardCrystals: 150,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_5',
    title: 'Temple Constante',
    description: 'Alcanza un total de 5 objetos forjados.',
    category: 'progreso',
    target: 5,
    rewardCrystals: 200,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_10',
    title: 'Maestro del Yunque',
    description: 'Forja 10 piezas de armamento o joyería.',
    category: 'progreso',
    target: 10,
    rewardCrystals: 350,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_20',
    title: 'Veterano de la Fragua',
    description: 'Alcanza 20 creaciones artesanales en Icespear.',
    category: 'progreso',
    target: 20,
    rewardCrystals: 500,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_35',
    title: 'Patriarca del Fuego',
    description: 'Forja 35 piezas de equipo para los héroes.',
    category: 'progreso',
    target: 35,
    rewardCrystals: 800,
    getProgress: (s) => s.totalCrafted,
  },
  {
    id: 'craft_count_50',
    title: 'Dios de la Metalurgia',
    description: 'Forja un arsenal legendario de 50 objetos.',
    category: 'progreso',
    target: 50,
    rewardCrystals: 1200,
    getProgress: (s) => s.totalCrafted,
  },

  // --- RAREZAS ESPECÍFICAS ---
  {
    id: 'rarity_r_1',
    title: 'Calidad Impecable',
    description: 'Forja al menos 1 objeto de rareza R.',
    category: 'rareza',
    target: 1,
    rewardCrystals: 150,
    getProgress: (s) => s.rCount + s.srCount + s.ssrCount,
  },
  {
    id: 'rarity_sr_1',
    title: 'Acero de Élite (SR)',
    description: 'Forja tu primera pieza de rareza Épica SR.',
    category: 'rareza',
    target: 1,
    rewardCrystals: 300,
    getProgress: (s) => s.srCount + s.ssrCount,
  },
  {
    id: 'rarity_sr_5',
    title: 'Arsenal Excepcional',
    description: 'Forja 5 piezas de rango SR o superior.',
    category: 'rareza',
    target: 5,
    rewardCrystals: 450,
    getProgress: (s) => s.srCount + s.ssrCount,
  },
  {
    id: 'rarity_ssr_1',
    title: 'Obra Maestra Divina (SSR)',
    description: 'Forja una reliquia legendaria de rango SSR.',
    category: 'rareza',
    target: 1,
    rewardCrystals: 600,
    getProgress: (s) => s.ssrCount,
  },
  {
    id: 'rarity_ssr_3',
    title: 'Colección Inmortal',
    description: 'Forja 3 piezas supremas de rango SSR.',
    category: 'rareza',
    target: 3,
    rewardCrystals: 1000,
    getProgress: (s) => s.ssrCount,
  },

  // --- MAESTRÍA Y AFINIDADES ---
  {
    id: 'craft_cats_2',
    title: 'Taller Diversificado',
    description: 'Forja objetos de al menos 2 categorías distintas.',
    category: 'maestria',
    target: 2,
    rewardCrystals: 200,
    getProgress: (s) => s.craftedCategories.length,
  },
  {
    id: 'craft_cats_4',
    title: 'Gran Repertorio',
    description: 'Forja objetos de 4 categorías distintas (Armas, Armaduras, etc.).',
    category: 'maestria',
    target: 4,
    rewardCrystals: 400,
    getProgress: (s) => s.craftedCategories.length,
  },
  {
    id: 'craft_element_1',
    title: 'Despertar Elemental',
    description: 'Forja un arma imbuida con poder Divino, Natural, Arcano o Profano.',
    category: 'maestria',
    target: 1,
    rewardCrystals: 200,
    getProgress: (s) => s.craftedElements.length,
  },
  {
    id: 'craft_element_4',
    title: 'Armonía de los Cuatro Elementos',
    description: 'Forja armas de los 4 elementos primordiales.',
    category: 'maestria',
    target: 4,
    rewardCrystals: 600,
    getProgress: (s) => s.craftedElements.length,
  },
];

interface ForgeMilestonesModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: ForgeMilestoneStats;
  claimedIds: string[];
  onClaim: (id: string, crystals: number) => void;
  onClaimAll: (rewards: { id: string; crystals: number }[]) => void;
}

export const ForgeMilestonesModal: React.FC<ForgeMilestonesModalProps> = ({
  isOpen,
  onClose,
  stats,
  claimedIds,
  onClaim,
  onClaimAll,
}) => {
  const [filter, setFilter] = useState<'todos' | 'progreso' | 'rareza' | 'maestria'>('todos');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const targetContainer =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  const filteredMilestones = FORGE_MILESTONES.filter((m) => {
    if (filter === 'todos') return true;
    return m.category === filter;
  });

  const claimableList = FORGE_MILESTONES.filter((m) => {
    const isClaimed = claimedIds.includes(m.id);
    const progress = m.getProgress(stats);
    return !isClaimed && progress >= m.target;
  });

  const totalClaimedCount = FORGE_MILESTONES.filter((m) => claimedIds.includes(m.id)).length;
  const totalCrystalsEarned = FORGE_MILESTONES.filter((m) => claimedIds.includes(m.id)).reduce(
    (acc, m) => acc + m.rewardCrystals,
    0
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hitos de la Forja"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className={`${
        isBodyPortal ? 'fixed' : 'absolute'
      } inset-0 z-[115] flex items-center justify-center bg-black/70 px-3 py-4 select-none`}
    >
      <div
        className="relative w-full max-w-[376px] h-[min(88%,615px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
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
            onClose();
          }}
          title="Cerrar Hitos"
          aria-label="Cerrar Hitos de la Forja"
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

        <div className="absolute inset-x-[9.4%] top-[12.6%] bottom-[12.8%] flex flex-col overflow-hidden">
          {/* Cabecera */}
          <div className="flex items-center gap-2.5 pb-2 pt-1 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
            <div className="w-10 h-10 rounded-full mat-iron bg-[#3A3539] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#6B646A,0_2px_0_#160702] flex items-center justify-center shrink-0">
              <Hammer className="w-5 h-5 text-[#FDE68A]" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-serif font-black text-[15px] text-[#240F04] leading-tight truncate">
                Hitos de la Forja
              </h2>
              <p className="text-[10px] font-semibold text-[#5A3114] truncate">
                Templa piezas y obtén Cristales del Recuerdo
              </p>
            </div>
          </div>

          {/* Resumen numérico + Reclamar Todo */}
          <div className="flex items-center justify-between gap-2 py-2 border-b-2 border-[#8E6232]/50 shrink-0">
          <div className="flex items-center gap-2 text-[10px] font-bold text-[#4C240C] min-w-0">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {totalClaimedCount}/{FORGE_MILESTONES.length} logrados
            </span>
            <span aria-hidden="true" className="text-[#8A5A32]">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
              <img
                src="/assets/items/gema_del_recuerdo.webp"
                alt="Cristal del Recuerdo"
                referrerPolicy="no-referrer"
                className="w-3.5 h-3.5 object-contain shrink-0"
              />
              {totalCrystalsEarned.toLocaleString('en-US')}
            </span>
          </div>

          {claimableList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.playSFX('victory');
                launchConfetti({ particleCount: 90, spread: 70 });
                onClaimAll(claimableList.map((m) => ({ id: m.id, crystals: m.rewardCrystals })));
              }}
              className="px-2.5 py-1 rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white font-serif font-black text-[10px] whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_#6EE7B7/35,0_2px_0_#103824] active:translate-y-[1px] cursor-pointer"
            >
              Reclamar ({claimableList.length})
            </button>
          )}
        </div>

        {/* Filtros segmentados con textura cartoony */}
        <div className="grid grid-cols-4 gap-1 py-2 shrink-0">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'progreso', label: 'Cantidad' },
              { id: 'rareza', label: 'Rareza' },
              { id: 'maestria', label: 'Maestría' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setFilter(tab.id);
                }}
                className={`py-1 px-1 rounded-[6px] border-2 text-[10px] font-serif font-black whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'mat-wood-oak bg-[#4A2511] border-[#2A1407] text-[#FDE68A] shadow-[0_2px_0_#160702]'
                    : 'mat-parchment-inset bg-[#E8CE9F] border-[#C8A679] text-[#4C240C] hover:bg-[#DEC08D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Lista desplazable */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
          {filteredMilestones.map((milestone) => {
            const isClaimed = claimedIds.includes(milestone.id);
            const currentProgress = milestone.getProgress(stats);
            const isCompleted = currentProgress >= milestone.target;
            const progressRatio = Math.min(1, currentProgress / milestone.target);
            const progressPercent = Math.round(progressRatio * 100);

            return (
              <div
                key={milestone.id}
                className={`rounded-[8px] p-2.5 border-2 transition-colors ${
                  isClaimed
                    ? 'mat-parchment-inset bg-[#E3C89A] border-[#B89463] opacity-75'
                    : isCompleted
                    ? 'mat-parchment bg-[#FFF5DC] border-[#C88D32] shadow-[0_2px_0_#B4833E]'
                    : 'mat-parchment-inset bg-[#EBD3AA] border-[#B89463]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Hammer className="w-3 h-3 text-[#7A3E1A] shrink-0" />
                      <span className="font-serif font-black text-[11.5px] text-[#240F04] truncate">
                        {milestone.title}
                      </span>
                    </div>

                    <p className="text-[9.5px] font-medium text-[#5A3114] leading-snug mt-0.5">
                      {milestone.description}
                    </p>

                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-[8px] mat-wood-dark bg-[#36190A] border border-[#240F04] rounded-[4px] overflow-hidden p-[1px]">
                        <div
                          className={`h-full rounded-[2px] transition-all duration-300 ${
                            isCompleted ? 'mat-emerald bg-[#1D8A5A]' : 'mat-brass bg-[#E5A93B]'
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-[9px] font-black text-[#4C240C] shrink-0">
                        {Math.min(currentProgress, milestone.target)}/{milestone.target}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between self-stretch shrink-0 gap-1.5 pl-1">
                    <div className="flex items-center gap-1 font-mono tabular-nums font-black text-[10.5px] text-[#0E5A6B]">
                      <img
                        src="/assets/items/gema_del_recuerdo.webp"
                        alt="Cristal del Recuerdo"
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-3.5 object-contain"
                      />
                      <span>+{milestone.rewardCrystals}</span>
                    </div>

                    {isClaimed ? (
                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-[#104E37] whitespace-nowrap">
                        <Check className="w-3 h-3" />
                        Obtenido
                      </span>
                    ) : isCompleted ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('victory');
                          if (milestone.rewardCrystals >= 500) {
                            launchConfetti({ particleCount: 100, spread: 80 });
                          }
                          onClaim(milestone.id, milestone.rewardCrystals);
                        }}
                        className="px-2.5 py-1 rounded-[5px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white font-serif font-black text-[10px] whitespace-nowrap shadow-[0_2px_0_#103824] active:translate-y-[1px] cursor-pointer"
                      >
                        Reclamar
                      </button>
                    ) : (
                      <span className="font-mono tabular-nums text-[9px] font-bold text-[#6E3E1B]">
                        {progressPercent}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>,
    targetContainer
  );
};
