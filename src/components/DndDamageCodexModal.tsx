import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, BookOpen, Shield, Swords, Zap, Flame, Skull, Heart } from 'lucide-react';
import {
  DndDamageType,
  DND_DAMAGE_TYPES_LIST,
  DND_DAMAGE_TYPES_REGISTRY,
  DndDamageTypeMeta,
} from '../types/dndCombatDamage';
import { sound } from '../services/soundService';
import { DND_DAMAGE_ICONS } from '../data/dndDamageIcons';

export interface DndDamageCodexModalProps {
  isOpen?: boolean;
  onClose: () => void;
  initialType?: DndDamageType;
  initialSelectedType?: DndDamageType;
}

export const DndDamageCodexModal: React.FC<DndDamageCodexModalProps> = ({
  isOpen = true,
  onClose,
  initialType,
  initialSelectedType,
}) => {
  const [selectedType, setSelectedType] = useState<DndDamageType>(
    initialSelectedType || initialType || 'fire'
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'physical' | 'elemental' | 'mystic'>('all');

  if (!isOpen) return null;

  const physicalTypes: DndDamageType[] = ['bludgeoning', 'piercing', 'slashing'];
  const elementalTypes: DndDamageType[] = ['fire', 'cold', 'lightning', 'thunder', 'acid', 'poison'];
  const mysticTypes: DndDamageType[] = ['necrotic', 'radiant', 'force', 'psychic'];

  const filteredList = DND_DAMAGE_TYPES_LIST.filter((t) => {
    if (categoryFilter === 'physical') return physicalTypes.includes(t);
    if (categoryFilter === 'elemental') return elementalTypes.includes(t);
    if (categoryFilter === 'mystic') return mysticTypes.includes(t);
    return true;
  });

  const activeMeta: DndDamageTypeMeta =
    DND_DAMAGE_TYPES_REGISTRY[selectedType] || DND_DAMAGE_TYPES_REGISTRY.force;

  const targetContainer =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`${
        isBodyPortal ? 'fixed' : 'absolute'
      } inset-0 z-[115] flex items-center justify-center bg-[#140A05]/80 p-2 sm:p-4 select-none animate-in fade-in zoom-in-95`}
    >
      <div
        className="relative w-full max-w-[390px] h-[92vh] max-h-[720px] flex flex-col rounded-2xl border-2 border-[#E5A93B] bg-[#1B0A04] text-stone-200 shadow-[0_14px_24px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Header with Title and Close Button */}
        <div className="relative px-3 py-2.5 mat-wood-oak border-b-2 border-[#2A1407] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">📜</span>
            <div className="flex flex-col text-left">
              <h3 className="text-xs sm:text-sm font-serif font-black text-[#FDE68A] uppercase tracking-wider flex items-center gap-1.5">
                <span>Compendio de Daños D&D</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-md mat-brass border border-[#2A1407] text-[#2B1204] font-mono">
                  13 TIPOS
                </span>
              </h3>
              <p className="text-[9.5px] text-[#F4E1C1]/85 font-mono">
                Mecánicas tácticas de Dungeons & Dragons en formato Gacha RPG
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playSFX('click');
              onClose();
            }}
            className="w-7 h-7 rounded-lg mat-crimson border border-[#2A0B07] text-white flex items-center justify-center cursor-pointer shadow-[0_2px_0_#2A0B07] active:translate-y-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-2 pt-2 pb-1.5 bg-[#120703] border-b border-[#2A1407] flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'Todos (13)', iconImg: null },
            { id: 'physical', label: 'Físicos (3)', iconImg: DND_DAMAGE_ICONS.slashing },
            { id: 'elemental', label: 'Elementales (6)', iconImg: DND_DAMAGE_ICONS.fire },
            { id: 'mystic', label: 'Místicos (4)', iconImg: DND_DAMAGE_ICONS.force },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                sound.playSFX('click');
                setCategoryFilter(cat.id as any);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer whitespace-nowrap transition-transform flex items-center gap-1.5 border-2 ${
                categoryFilter === cat.id
                  ? 'mat-brass text-[#2B1204] border-[#2A1407] shadow-[0_2px_0_#2A1407]'
                  : 'mat-wood-dark text-[#F4E1C1] border-[#2A1407] shadow-[0_2px_0_#160702]'
              }`}
            >
              {cat.iconImg ? (
                <span className="w-3.5 h-3.5 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center">
                  <img
                    src={cat.iconImg}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-cover scale-[1.06]"
                  />
                </span>
              ) : (
                <Sparkles className="w-3 h-3 shrink-0" />
              )}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        {/* 13 Icons Quick Select Row */}
        <div className="px-2 py-1.5 bg-[#1f0904] border-b border-amber-950 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {filteredList.map((t) => {
            const meta = DND_DAMAGE_TYPES_REGISTRY[t];
            const isSelected = selectedType === t;
            return (
              <button
                key={t}
                onClick={() => {
                  sound.playSFX('click');
                  setSelectedType(t);
                }}
                style={{
                  borderColor: isSelected ? meta.colorHex : '#2A1407',
                }}
                className={`relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform cursor-pointer border-2 overflow-hidden ${
                  isSelected
                    ? 'scale-105 mat-wood-oak ring-2 ring-[#F5C542]'
                    : 'mat-wood-dark opacity-80 hover:opacity-100 hover:scale-105'
                }`}
                title={meta.nameEs}
              >
                <img
                  src={DND_DAMAGE_ICONS[t]}
                  alt={meta.nameEs}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </button>
            );
          })}
        </div>

        {/* Content Details Area */}
        <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-left no-scrollbar">
          {/* Active Card Hero Banner */}
          <div
            style={{
              borderColor: activeMeta.colorHex,
            }}
            className="p-3 rounded-xl border-2 mat-wood-dark flex items-center justify-between shadow-[0_3px_0_#160702]"
          >
            <div className="flex items-center gap-2.5">
              <div
                style={{ backgroundColor: '#120703', borderColor: activeMeta.colorHex }}
                className="w-12 h-12 rounded-full border-2 flex items-center justify-center relative overflow-hidden shrink-0"
              >
                <img
                  src={DND_DAMAGE_ICONS[selectedType]}
                  alt={activeMeta.nameEs}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">
                  {activeMeta.nameEn} (D&D 5e)
                </span>
                <h4
                  style={{ color: activeMeta.colorHex }}
                  className="text-base sm:text-lg font-serif font-black tracking-wide uppercase drop-shadow-[0_1px_0_#160702]"
                >
                  {activeMeta.nameEs}
                </h4>
              </div>
            </div>

            <div
              style={{
                borderColor: activeMeta.colorHex,
                backgroundColor: '#120703',
                color: activeMeta.colorHex,
              }}
              className="px-2 py-1 rounded-md border-2 text-[9px] font-black uppercase tracking-wider font-mono"
            >
              {activeMeta.procBannerText.split(':')[0]}
            </div>
          </div>

          {/* Gacha Mechanic Highlight Box */}
          <div className="p-3 rounded-xl bg-black/70 border border-amber-900/60 space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-black uppercase tracking-wide">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Mecánica Gacha Táctica</span>
            </div>
            <div
              style={{ color: activeMeta.colorHex }}
              className="text-xs font-black font-serif tracking-wide"
            >
              {activeMeta.gachaMechanicName}
            </div>
            <p className="text-[11px] leading-relaxed text-stone-200">
              {activeMeta.gachaMechanicSummary}
            </p>
          </div>

          {/* Tactical In-Depth Guide */}
          <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 space-y-1.5">
            <div className="flex items-center gap-1.5 text-stone-300 text-xs font-black uppercase tracking-wide">
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Reglas de Combate & Fórmulas</span>
            </div>
            <p className="text-[11px] leading-relaxed text-stone-300">
              {activeMeta.tacticalDescription}
            </p>
          </div>

          {/* Table of Synergies and Procs */}
          <div className="p-3 rounded-xl bg-[#200a04] border border-amber-950 space-y-2">
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block">
              Detalles del Disparo (Proc) en Combate:
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="p-2 rounded bg-black/60 border border-white/5 flex flex-col">
                <span className="text-stone-400 font-sans text-[9px]">Aviso en Pantalla</span>
                <span style={{ color: activeMeta.colorHex }} className="font-bold truncate">
                  {activeMeta.floatingBadge}
                </span>
              </div>
              <div className="p-2 rounded bg-black/60 border border-white/5 flex flex-col">
                <span className="text-stone-400 font-sans text-[9px]">Sonido de Impacto</span>
                <span className="text-amber-200 font-bold uppercase truncate">
                  {activeMeta.soundCue}
                </span>
              </div>
            </div>
          </div>

          {/* Quick reference guide of all 13 types */}
          <div className="pt-2">
            <span className="text-[10px] font-black uppercase text-stone-400 tracking-wider block mb-2">
              Índice Rápido de los 13 Tipos de Daño:
            </span>
            <div className="space-y-1.5">
              {DND_DAMAGE_TYPES_LIST.map((typeKey) => {
                const m = DND_DAMAGE_TYPES_REGISTRY[typeKey];
                const isCur = selectedType === typeKey;
                return (
                  <button
                    key={typeKey}
                    onClick={() => {
                      sound.playSFX('click');
                      setSelectedType(typeKey);
                    }}
                    className={`w-full p-2 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-all ${
                      isCur
                        ? 'bg-amber-950/70 border-amber-400 shadow-md'
                        : 'bg-black/40 border-stone-800/80 hover:bg-stone-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center">
                        <img
                          src={DND_DAMAGE_ICONS[typeKey]}
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full h-full object-cover scale-[1.06]"
                        />
                      </span>
                      <div className="flex flex-col">
                        <span
                          style={{ color: isCur ? m.colorHex : '#e7e5e4' }}
                          className="text-xs font-black font-serif"
                        >
                          {m.nameEs}
                        </span>
                        <span className="text-[9px] text-stone-400 font-mono">
                          {m.gachaMechanicName.split('+')[0].split('(')[0]}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-stone-400">
                      {isCur ? '▶' : '›'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Close Button */}
        <div className="p-2.5 bg-[#120703] border-t border-[#2A1407] shrink-0">
          <button
            onClick={() => {
              sound.playSFX('click');
              onClose();
            }}
            className="w-full py-2 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-[0_3px_0_#2A1407] transition-transform active:translate-y-0.5"
          >
            Entendido • Volver al Bastión
          </button>
        </div>
      </div>
    </div>,
    targetContainer
  );
};
