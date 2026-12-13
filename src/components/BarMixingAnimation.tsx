import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CookingIngredient } from '../data/cookingData';
import type { BarCocktailRecipe } from '../data/barCocktailsData';
import { DND_DAMAGE_TYPES_REGISTRY } from '../types/dndCombatDamage';
import { CookingIngredientIcon } from './CookingIngredientIcon';
import { DishIcon } from './DishIcon';
import { sound } from '../services/soundService';
import { FastForward, Sparkles, Wine } from 'lucide-react';

interface BarMixingAnimationProps {
  isOpen: boolean;
  ingredients: CookingIngredient[];
  cocktail: BarCocktailRecipe;
  quantity?: number;
  onComplete: () => void;
}

type MixingPhase = 'drop' | 'shake' | 'pour' | 'burst';

const RARITY_STYLES: Record<
  BarCocktailRecipe['rarity'],
  {
    aura: string;
    ring: string;
    glow: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
  }
> = {
  UR: {
    aura: 'rgba(192, 132, 252, 0.85)',
    ring: '#e879f9',
    glow: '#f5d0fe',
    badgeBg: 'from-[#6b21a8] to-[#3b0764]',
    badgeBorder: 'border-[#f0abfc]',
    badgeText: 'text-[#fae8ff]',
  },
  SSR: {
    aura: 'rgba(251, 191, 36, 0.88)',
    ring: '#fde047',
    glow: '#fef08a',
    badgeBg: 'from-[#b45309] to-[#78350f]',
    badgeBorder: 'border-[#fde047]',
    badgeText: 'text-[#fef9c3]',
  },
  SR: {
    aura: 'rgba(56, 189, 248, 0.72)',
    ring: '#7dd3fc',
    glow: '#bae6fd',
    badgeBg: 'from-[#0369a1] to-[#0c4a6e]',
    badgeBorder: 'border-[#7dd3fc]',
    badgeText: 'text-[#e0f2fe]',
  },
  R: {
    aura: 'rgba(249, 115, 22, 0.72)',
    ring: '#fb923c',
    glow: '#fed7aa',
    badgeBg: 'from-[#9a3412] to-[#431407]',
    badgeBorder: 'border-[#fdba74]',
    badgeText: 'text-[#ffedd5]',
  },
};

const DROP_SPLASH_ANGLES = [-145, -110, -70, -35];
const BURST_SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export const BarMixingAnimation: React.FC<BarMixingAnimationProps> = ({
  isOpen,
  ingredients,
  cocktail,
  quantity = 1,
  onComplete,
}) => {
  const [phase, setPhase] = useState<MixingPhase>('drop');
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const targetMeta = DND_DAMAGE_TYPES_REGISTRY[cocktail.damageConversion.to];
  const rarityStyle = RARITY_STYLES[cocktail.rarity] || RARITY_STYLES.SR;

  useEffect(() => {
    if (!isOpen) return;
    completedRef.current = false;
    setPhase('drop');

    sound.playSFX('click');
    const t1 = window.setTimeout(() => {
      setPhase('shake');
      sound.playSFX('draw');
    }, 620);

    const t2 = window.setTimeout(() => {
      setPhase('pour');
      sound.playSFX('powerup');
    }, 1520);

    const t3 = window.setTimeout(() => {
      setPhase('burst');
      sound.playSFX(cocktail.rarity === 'UR' || cocktail.rarity === 'SSR' ? 'victory' : 'coin');
    }, 2280);

    const t4 = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    }, 3350);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [isOpen, cocktail.rarity]);

  if (!isOpen) return null;

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    sound.playSFX('click');
    onCompleteRef.current();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preparando cóctel en la barra"
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#120703]/92 backdrop-blur-sm overflow-hidden select-none animate-fade-in"
    >
      {/* Brillo ambiental del elemento objetivo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${targetMeta.colorHex}44 0%, rgba(18,7,3,0.92) 70%)`,
        }}
      />

      {/* Botón Saltar */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-3.5 right-3.5 z-30 px-3 py-1.5 rounded-[8px] mat-wood-oak bg-[#4A2511]/90 hover:bg-[#5E3017] border-2 border-[#E5A93B] text-[#FEF3C7] text-[10.5px] font-serif font-black flex items-center gap-1.5 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
      >
        <span>Saltar</span>
        <FastForward className="w-3.5 h-3.5 text-[#FACC15]" />
      </button>

      {/* Cabecera de fase */}
      <div className="relative z-20 mb-4 px-4 py-1.5 rounded-full mat-wood-dark bg-[#2A1407] border-2 border-[#E5A93B] shadow-[0_3px_0_#160702] flex items-center gap-2">
        <Wine className="w-4 h-4 text-[#FACC15]" />
        <span className="font-serif font-black text-[12px] text-[#FEF3C7] tracking-wide uppercase">
          {phase === 'drop'
            ? 'Añadiendo Ingredientes...'
            : phase === 'shake'
              ? 'Agitando Transmutación...'
              : phase === 'pour'
                ? 'Destilando Esencia Elemental...'
                : `¡${cocktail.name}${quantity > 1 ? ` ×${quantity}` : ''}!`}
        </span>
      </div>

      {/* Escenario central */}
      <div className="relative z-20 w-[280px] h-[280px] flex items-center justify-center">
        {/* Ingredientes cayendo en fase DROP */}
        {phase === 'drop' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {ingredients.slice(0, 3).map((ing, idx) => {
              const offsetX = (idx - (Math.min(3, ingredients.length) - 1) / 2) * 58;
              return (
                <motion.div
                  key={ing.id}
                  initial={{ x: offsetX, y: -115, scale: 1.15, opacity: 0, rotate: -25 }}
                  animate={{ x: offsetX * 0.25, y: 12, scale: 0.7, opacity: [0, 1, 1, 0], rotate: 20 }}
                  transition={{ duration: 0.56, delay: idx * 0.08, ease: 'easeIn' }}
                  className="absolute w-14 h-14 flex items-center justify-center"
                >
                  <CookingIngredientIcon ingredient={ing} className="w-12 h-12 drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]" />
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Coctelera artesanal animada en fases drop/shake/pour */}
        {phase !== 'burst' && (
          <motion.div
            animate={
              phase === 'shake'
                ? {
                    rotate: [-14, 15, -16, 14, -12, 10, 0],
                    x: [-7, 7, -8, 8, -5, 5, 0],
                    y: [-6, 4, -8, 4, -4, 2, 0],
                    scale: [1, 1.08, 1.03, 1.09, 1],
                  }
                : phase === 'pour'
                  ? { rotate: [0, 32, 26], scale: [1, 1.08, 0.96], y: [0, -14, -10] }
                  : { scale: [0.95, 1.03, 1], y: [0, -4, 0] }
            }
            transition={{
              duration: phase === 'shake' ? 0.85 : 0.65,
              repeat: phase === 'shake' ? 1 : 0,
              ease: 'easeInOut',
            }}
            className="relative flex flex-col items-center justify-center"
          >
            {/* Resplandor detrás de la coctelera */}
            <div
              className="absolute w-40 h-40 rounded-full blur-xl opacity-75"
              style={{ backgroundColor: targetMeta.colorHex }}
            />

            {/* Vector Coctelera Cartoon */}
            <svg viewBox="0 0 120 140" className="relative z-10 w-36 h-40 drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]">
              <defs>
                <linearGradient id="shakerMetal" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#94a3b8" />
                  <stop offset="35%" stopColor="#f8fafc" />
                  <stop offset="70%" stopColor="#cbd5e1" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="brassRim" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#92400e" />
                  <stop offset="45%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
              {/* Tapón */}
              <rect x="48" y="10" width="24" height="14" rx="4" fill="url(#brassRim)" stroke="#240F04" strokeWidth="3.5" />
              {/* Tapa superior */}
              <path d="M 32 42 L 42 24 L 78 24 L 88 42 Z" fill="url(#shakerMetal)" stroke="#240F04" strokeWidth="3.5" strokeLinejoin="round" />
              {/* Aro de latón */}
              <rect x="28" y="40" width="64" height="8" rx="3" fill="url(#brassRim)" stroke="#240F04" strokeWidth="3" />
              {/* Cuerpo principal */}
              <path d="M 31 48 L 89 48 L 80 122 C 79 127 74 130 68 130 L 52 130 C 46 130 41 127 40 122 Z" fill="url(#shakerMetal)" stroke="#240F04" strokeWidth="3.8" strokeLinejoin="round" />
              {/* Medallón elemental en el centro */}
              <circle cx="60" cy="86" r="17" fill={targetMeta.colorHex} stroke="#240F04" strokeWidth="3.2" />
              <text x="60" y="92" textAnchor="middle" fontSize="18">
                {targetMeta.icon}
              </text>
              {/* Brillo lateral */}
              <path d="M 41 56 L 46 118" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
            </svg>

            {/* Gotas y salpicaduras durante el agitado */}
            {(phase === 'shake' || phase === 'pour') &&
              DROP_SPLASH_ANGLES.map((deg, i) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <motion.span
                    key={i}
                    initial={{ x: 0, y: -15, scale: 0.4, opacity: 1 }}
                    animate={{
                      x: Math.cos(rad) * 86,
                      y: -25 + Math.sin(rad) * 78,
                      scale: [0.6, 1.2, 0.2],
                      opacity: [1, 0.9, 0],
                    }}
                    transition={{ duration: 0.65, delay: i * 0.08, repeat: Infinity }}
                    className="absolute w-3.5 h-3.5 rounded-full border border-[#240F04]"
                    style={{ backgroundColor: targetMeta.glowColor }}
                  />
                );
              })}
          </motion.div>
        )}

        {/* Revelación final BURST */}
        {phase === 'burst' && (
          <motion.div
            initial={{ scale: 0.45, opacity: 0 }}
            animate={{ scale: [0.45, 1.12, 1], opacity: 1 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="relative flex flex-col items-center justify-center text-center"
          >
            {/* Halo elemental + rareza */}
            <div
              className="absolute w-52 h-52 rounded-full blur-2xl opacity-85 animate-pulse"
              style={{ backgroundColor: rarityStyle.aura }}
            />
            <div
              className="relative w-36 h-36 rounded-full border-[4px] flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.45)]"
              style={{
                borderColor: rarityStyle.ring,
                background: `radial-gradient(circle, ${targetMeta.colorHex}55 0%, #2a1407 78%)`,
              }}
            >
              <DishIcon
                src={cocktail.icon}
                alt={cocktail.name}
                className="w-28 h-28 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
              />
              <span
                className={`absolute -bottom-2 px-2.5 py-0.5 rounded-full bg-gradient-to-b ${rarityStyle.badgeBg} border-2 ${rarityStyle.badgeBorder} ${rarityStyle.badgeText} font-mono font-black text-[11px] shadow-md`}
              >
                {cocktail.rarity}
              </span>
            </div>

            {BURST_SPARK_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <motion.div
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{
                    x: Math.cos(rad) * 112,
                    y: Math.sin(rad) * 112,
                    scale: [0.6, 1.3, 0],
                    opacity: [1, 1, 0],
                  }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                  className="absolute pointer-events-none"
                >
                  <Sparkles className="w-5 h-5" style={{ color: rarityStyle.glow }} />
                </motion.div>
              );
            })}

            <div className="relative z-10 mt-5 px-3 py-1.5 rounded-xl bg-[#240F04]/90 border-2 border-[#E5A93B] shadow-lg">
              <span className="text-[11px] font-mono font-black text-[#FEF08A] block">
                {cocktail.damageConversion.label} (+
                {Math.round((cocktail.damageConversion.convertedBonusPct || 0) * 100)}%)
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
