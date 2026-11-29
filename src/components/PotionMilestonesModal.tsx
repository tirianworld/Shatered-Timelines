import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, FlaskConical } from 'lucide-react';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';

export interface PotionMilestoneStats {
  totalBrewed: number;
  rCount: number;
  srCount: number;
  ssrCount: number;
  brewedCategories: string[];
  brewedElements: string[];
}

export interface PotionMilestoneDef {
  id: string;
  title: string;
  description: string;
  category: 'progreso' | 'rareza' | 'maestria';
  target: number;
  rewardCrystals: number;
  getProgress: (stats: PotionMilestoneStats) => number;
}

export const POTION_MILESTONES: PotionMilestoneDef[] = [
  // --- PROGRESO (CANTIDAD) ---
  {
    id: 'potion_count_1',
    title: 'Primer Destilado',
    description: 'Elabora tu primera poción en el laboratorio de alquimia.',
    category: 'progreso',
    target: 1,
    rewardCrystals: 100,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_3',
    title: 'Boticario Aprendiz',
    description: 'Destila 3 pociones en la botica.',
    category: 'progreso',
    target: 3,
    rewardCrystals: 150,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_5',
    title: 'Caldero Hirviente',
    description: 'Alcanza un total de 5 pociones elaboradas.',
    category: 'progreso',
    target: 5,
    rewardCrystals: 200,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_10',
    title: 'Maestro Alquimista',
    description: 'Destila 10 brebajes curativos o elixires arcanos.',
    category: 'progreso',
    target: 10,
    rewardCrystals: 350,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_20',
    title: 'Boticario de Élite',
    description: 'Alcanza 20 preparados alquímicos en Icespear.',
    category: 'progreso',
    target: 20,
    rewardCrystals: 500,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_35',
    title: 'Gran Sabio de las Hierbas',
    description: 'Elabora 35 pociones para nutrir y curar a la tropa.',
    category: 'progreso',
    target: 35,
    rewardCrystals: 800,
    getProgress: (s) => s.totalBrewed,
  },
  {
    id: 'potion_count_50',
    title: 'Transmutador Supremo',
    description: 'Destila una reserva legendaria de 50 pociones.',
    category: 'progreso',
    target: 50,
    rewardCrystals: 1200,
    getProgress: (s) => s.totalBrewed,
  },

  // --- RAREZA Y CALIDAD ---
  {
    id: 'potion_rare_r3',
    title: 'Hierbas Escogidas',
    description: 'Destila 3 pociones de calidad Normal (R).',
    category: 'rareza',
    target: 3,
    rewardCrystals: 120,
    getProgress: (s) => s.rCount,
  },
  {
    id: 'potion_rare_sr2',
    title: 'Destilado Mayor',
    description: 'Elabora 2 elixires de rango Superior (SR).',
    category: 'rareza',
    target: 2,
    rewardCrystals: 220,
    getProgress: (s) => s.srCount,
  },
  {
    id: 'potion_rare_sr5',
    title: 'Esencias Purificadas',
    description: 'Elabora 5 elixires de rango Superior (SR).',
    category: 'rareza',
    target: 5,
    rewardCrystals: 350,
    getProgress: (s) => s.srCount,
  },
  {
    id: 'potion_rare_ssr1',
    title: 'Brebaje Legendario',
    description: 'Destila tu primera poción Maestra (SSR) de 4 o 5 estrellas.',
    category: 'rareza',
    target: 1,
    rewardCrystals: 400,
    getProgress: (s) => s.ssrCount,
  },
  {
    id: 'potion_rare_ssr3',
    title: 'Tríada de los Dioses',
    description: 'Destila 3 brebajes legendarios de rango SSR.',
    category: 'rareza',
    target: 3,
    rewardCrystals: 750,
    getProgress: (s) => s.ssrCount,
  },

  // --- MAESTRÍA Y AFINIDAD ---
  {
    id: 'potion_cat_3',
    title: 'Diversidad Botánica',
    description: 'Elabora pociones de 3 categorías distintas.',
    category: 'maestria',
    target: 3,
    rewardCrystals: 250,
    getProgress: (s) => s.brewedCategories.length,
  },
  {
    id: 'potion_cat_all',
    title: 'Farmacopea Completa',
    description: 'Elabora al menos una poción de cada una de las ramas de alquimia.',
    category: 'maestria',
    target: 5,
    rewardCrystals: 600,
    getProgress: (s) => s.brewedCategories.length,
  },
  {
    id: 'potion_elem_natural',
    title: 'Dote de la Selva Helada',
    description: 'Elabora una poción con la esencia Natural.',
    category: 'maestria',
    target: 1,
    rewardCrystals: 150,
    getProgress: (s) => (s.brewedElements.includes('Natural') ? 1 : 0),
  },
  {
    id: 'potion_elem_divino',
    title: 'Bendición de la Luz',
    description: 'Elabora un elixir impregnado con el elemento Divino.',
    category: 'maestria',
    target: 1,
    rewardCrystals: 150,
    getProgress: (s) => (s.brewedElements.includes('Divino') ? 1 : 0),
  },
  {
    id: 'potion_elem_arcano',
    title: 'Éter del Firmamento',
    description: 'Elabora una poción mística alineada con lo Arcano.',
    category: 'maestria',
    target: 1,
    rewardCrystals: 150,
    getProgress: (s) => (s.brewedElements.includes('Arcano') ? 1 : 0),
  },
  {
    id: 'potion_elem_profano',
    title: 'Sombra Prohibida',
    description: 'Destila un veneno o brebaje con la afinidad Profana.',
    category: 'maestria',
    target: 1,
    rewardCrystals: 150,
    getProgress: (s) => (s.brewedElements.includes('Profano') ? 1 : 0),
  },
  {
    id: 'potion_elem_all',
    title: 'Equilibrio Primordial',
    description: 'Domina los 4 elementos en tu laboratorio de pociones.',
    category: 'maestria',
    target: 4,
    rewardCrystals: 700,
    getProgress: (s) => s.brewedElements.length,
  },
];

const CrystalBadgeIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => {
  const [errored, setErrored] = useState(false);
  if (errored) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} shrink-0`} fill="none">
        <path
          d="M12 2L19 9.5L12 22L5 9.5L12 2Z"
          fill="#22d3ee"
          stroke="#0e7490"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12 2L15 9.5L12 22L9 9.5L12 2Z" fill="#a5f3fc" opacity="0.65" />
      </svg>
    );
  }
  return (
    <img
      src="/assets/items/gema_del_recuerdo.webp"
      alt="Cristal del Recuerdo"
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
};

interface PotionMilestonesModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: PotionMilestoneStats;
  claimedMilestones: string[];
  onClaimMilestone: (milestoneId: string, crystals: number) => void;
  onClaimAllMilestones: (rewards: { id: string; crystals: number }[]) => void;
}

export const PotionMilestonesModal: React.FC<PotionMilestonesModalProps> = ({
  isOpen,
  onClose,
  stats,
  claimedMilestones,
  onClaimMilestone,
  onClaimAllMilestones,
}) => {
  const [activeTab, setActiveTab] = useState<'todos' | 'progreso' | 'rareza' | 'maestria'>('todos');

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

  const filtered = POTION_MILESTONES.filter((m) => {
    if (activeTab === 'todos') return true;
    return m.category === activeTab;
  });

  const claimableRewards = POTION_MILESTONES.filter((m) => {
    const isClaimed = claimedMilestones.includes(m.id);
    const progress = m.getProgress(stats);
    return !isClaimed && progress >= m.target;
  }).map((m) => ({ id: m.id, crystals: m.rewardCrystals }));

  const totalClaimedCount = POTION_MILESTONES.filter((m) =>
    claimedMilestones.includes(m.id)
  ).length;
  const totalCrystalsEarned = POTION_MILESTONES.filter((m) =>
    claimedMilestones.includes(m.id)
  ).reduce((sum, m) => sum + m.rewardCrystals, 0);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hitos de la Botica"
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
          aria-label="Cerrar Hitos de la Botica"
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
            <div className="w-10 h-10 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] shadow-[inset_0_2px_0_#6EE7B7/35,0_2px_0_#103824] flex items-center justify-center shrink-0">
              <FlaskConical className="w-5 h-5 text-[#FEF3C7]" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-serif font-black text-[15px] text-[#240F04] leading-tight truncate">
                Hitos de la Botica
              </h2>
              <p className="text-[10px] font-semibold text-[#5A3114] truncate">
                Destila elixires y obtén Cristales del Recuerdo
              </p>
            </div>
          </div>

          {/* Resumen numérico + Reclamar Todo */}
          <div className="flex items-center justify-between gap-2 py-2 border-b-2 border-[#8E6232]/50 shrink-0">
          <div className="flex items-center gap-2 text-[10px] font-bold text-[#4C240C] min-w-0">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {totalClaimedCount}/{POTION_MILESTONES.length} logrados
            </span>
            <span aria-hidden="true" className="text-[#8A5A32]">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
              <CrystalBadgeIcon />
              {totalCrystalsEarned.toLocaleString('en-US')}
            </span>
          </div>

          {claimableRewards.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sound.playSFX('victory');
                launchConfetti({ particleCount: 90, spread: 70 });
                onClaimAllMilestones(claimableRewards);
              }}
              className="px-2.5 py-1 rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white font-serif font-black text-[10px] whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_#6EE7B7/35,0_2px_0_#103824] active:translate-y-[1px] cursor-pointer"
            >
              Reclamar ({claimableRewards.length})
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
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setActiveTab(tab.id);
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
          {filtered.map((milestone) => {
            const isClaimed = claimedMilestones.includes(milestone.id);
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
                      <FlaskConical className="w-3 h-3 text-[#103824] shrink-0" />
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
                      <CrystalBadgeIcon />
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
                          if (milestone.rewardCrystals >= 400) {
                            launchConfetti({ particleCount: 100, spread: 80 });
                          }
                          onClaimMilestone(milestone.id, milestone.rewardCrystals);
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
