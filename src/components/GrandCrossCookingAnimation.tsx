import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CookingIngredient, CookingRecipe, IngredientCategory } from '../data/cookingData';
import { CookingIngredientIcon } from './CookingIngredientIcon';
import { DishIcon } from './DishIcon';
import type { CookingMethod, CategoryPrepTheme } from '../utils/cookingMethod';
import {
  CATEGORY_PREP_THEMES,
  resolveCookingMethod,
  resolvePreparationCategory,
} from '../utils/cookingMethod';
import { sound } from '../services/soundService';
import { removeAssetBackground, useCutoutAsset } from '../utils/cutoutAsset';
import { CookingSteamParticles, type SteamParticleVariant } from './CookingSteamParticles';
import { FastForward, Sparkles } from 'lucide-react';

export type { CookingMethod };
export { resolveCookingMethod };

interface GrandCrossCookingAnimationProps {
  isOpen: boolean;
  ingredients: CookingIngredient[];
  rarity: CookingRecipe['rarity'];
  method?: CookingMethod;
  category?: IngredientCategory;
  dishName?: string;
  dishIcon?: string;
  onComplete: () => void;
}

type CookingPhase = 'drop' | 'toss' | 'cloche' | 'burst';

export const COOKING_SKILLET_RAW = '/src/assets/images/kitchen_pan_skillet.webp';
export const COOKING_CLOCHE_RAW = '/src/assets/images/kitchen_cloche_lid.webp';
export const COOKING_POT_RAW = '/src/assets/images/kitchen_cooking_pot.webp';
export const COOKING_POT_LID_RAW = '/src/assets/images/kitchen_pot_lid.webp';
export const COOKING_LADLE_RAW = '/src/assets/images/kitchen_wooden_ladle.webp';
export const COOKING_PLATTER_RAW = '/src/assets/images/kitchen_roasting_platter.webp';
export const COOKING_BREAD_RAW = '/src/assets/images/kitchen_bread_loaf.webp';
export const COOKING_KNIFE_RAW = '/src/assets/images/kitchen_chef_knife.webp';
export const COOKING_PAELLA_RAW = '/src/assets/images/kitchen_paella_pan.webp';
export const COOKING_BOWL_RAW = '/src/assets/images/kitchen_mixing_bowl.webp';
export const COOKING_WHISK_RAW = '/src/assets/images/kitchen_kitchen_whisk.webp';
export const COOKING_TORTILLA_RAW = '/src/assets/images/kitchen_tortilla_disc.webp';
export const COOKING_PLATE_RAW = '/src/assets/images/kitchen_ceramic_plate.webp';
export const COOKING_PIZZA_PEEL_RAW = '/src/assets/images/kitchen_pizza_peel.webp';
export const COOKING_PIZZA_RAW = '/src/assets/images/kitchen_pizza_raw.webp';
export const COOKING_STONE_OVEN_RAW = '/src/assets/images/kitchen_stone_oven.webp';
export const COOKING_DOUGH_BOWL_RAW = '/src/assets/images/kitchen_dough_bowl.webp';
export const COOKING_CRUMB_BOWL_RAW = '/src/assets/images/kitchen_crumb_bowl.webp';
export const COOKING_OIL_SKILLET_RAW = '/src/assets/images/kitchen_oil_skillet.webp';
export const COOKING_CROQUETTE_RAW = '/src/assets/images/kitchen_croquette_piece.webp';
export const COOKING_CUTTING_BOARD_RAW = '/src/assets/images/kitchen_cutting_board.webp';
export const COOKING_RICE_POT_RAW = '/src/assets/images/kitchen_rice_pot_1795608013960.jpg';
export const COOKING_RICE_PADDLE_RAW = '/src/assets/images/kitchen_rice_paddle_1795608016635.jpg';
export const COOKING_GARLIC_CAZUELA_RAW = '/src/assets/images/kitchen_garlic_soup_cazuela_1795609953958.jpg';
export const COOKING_CRACKED_EGG_RAW = '/src/assets/images/kitchen_cracked_egg_1795609956422.jpg';
export const COOKING_ROLLING_PIN_RAW = '/src/assets/images/kitchen_rolling_pin_1795611493205.jpg';
export const COOKING_EMPANADA_RAW = '/src/assets/images/kitchen_empanada_raw_1795611495393.jpg';
export const COOKING_EMPANADA_GRANDE_RAW = '/src/assets/images/kitchen_empanada_grande_raw_1795614712913.jpg';
export const COOKING_EMPANADA_GRANDE_BAKED = '/src/assets/images/kitchen_empanada_grande_baked_1795614713107.jpg';
const COOKING_ORB_PLATE_RAW = '/src/assets/images/kitchen_orb_plate.webp';

const DECODED_ASSET_CACHE = new Set<string>();
const WHITE_BG_CUTOUT_ASSETS = new Set([
  COOKING_RICE_POT_RAW,
  COOKING_RICE_PADDLE_RAW,
  COOKING_GARLIC_CAZUELA_RAW,
  COOKING_CRACKED_EGG_RAW,
  COOKING_ROLLING_PIN_RAW,
  COOKING_EMPANADA_RAW,
  COOKING_EMPANADA_GRANDE_RAW,
  COOKING_EMPANADA_GRANDE_BAKED,
]);

const METHOD_ASSETS_MAP: Record<CookingMethod, string[]> = {
  skillet: [COOKING_SKILLET_RAW, COOKING_CLOCHE_RAW],
  pot: [COOKING_POT_RAW, COOKING_LADLE_RAW, COOKING_POT_LID_RAW],
  platter: [COOKING_PLATTER_RAW, COOKING_CLOCHE_RAW],
  sandwich: [COOKING_BREAD_RAW, COOKING_KNIFE_RAW],
  paella: [COOKING_PAELLA_RAW, COOKING_LADLE_RAW, COOKING_CLOCHE_RAW],
  omelette: [COOKING_BOWL_RAW, COOKING_WHISK_RAW, COOKING_SKILLET_RAW, COOKING_TORTILLA_RAW, COOKING_PLATE_RAW],
  pizza: [COOKING_PIZZA_PEEL_RAW, COOKING_PIZZA_RAW, COOKING_STONE_OVEN_RAW],
  croquetas: [COOKING_DOUGH_BOWL_RAW, COOKING_LADLE_RAW, COOKING_BOWL_RAW, COOKING_CRUMB_BOWL_RAW, COOKING_OIL_SKILLET_RAW, COOKING_CROQUETTE_RAW],
  pastry: [COOKING_DOUGH_BOWL_RAW, COOKING_WHISK_RAW, COOKING_STONE_OVEN_RAW, COOKING_PLATE_RAW],
  dessert_cream: [COOKING_BOWL_RAW, COOKING_WHISK_RAW, COOKING_POT_RAW, COOKING_LADLE_RAW, COOKING_PLATE_RAW],
  prep_chop: [COOKING_CUTTING_BOARD_RAW, COOKING_KNIFE_RAW, COOKING_PLATE_RAW],
  rice: [COOKING_RICE_POT_RAW, COOKING_RICE_PADDLE_RAW, COOKING_POT_LID_RAW],
  garlic_soup: [COOKING_GARLIC_CAZUELA_RAW, COOKING_CRACKED_EGG_RAW, COOKING_LADLE_RAW, COOKING_POT_LID_RAW],
  empanada: [COOKING_CUTTING_BOARD_RAW, COOKING_ROLLING_PIN_RAW, COOKING_EMPANADA_RAW, COOKING_PIZZA_PEEL_RAW, COOKING_STONE_OVEN_RAW, COOKING_PLATE_RAW],
  empanada_grande: [COOKING_PLATTER_RAW, COOKING_ROLLING_PIN_RAW, COOKING_EMPANADA_GRANDE_RAW, COOKING_EMPANADA_GRANDE_BAKED, COOKING_STONE_OVEN_RAW, COOKING_KNIFE_RAW],
};

function prewarmMethodAssets(method: CookingMethod) {
  if (typeof Image === 'undefined') return;
  const targets = [...(METHOD_ASSETS_MAP[method] ?? []), COOKING_ORB_PLATE_RAW];
  for (const url of targets) {
    if (WHITE_BG_CUTOUT_ASSETS.has(url)) {
      removeAssetBackground(url, 'white-bg').catch(() => {});
    }
    if (DECODED_ASSET_CACHE.has(url)) continue;
    DECODED_ASSET_CACHE.add(url);
    const img = new Image();
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}

const STEAM_PUFFS = [
  { id: 0, x: -48, delay: 0.0, size: 38 },
  { id: 1, x: -14, delay: 0.09, size: 44 },
  { id: 2, x: 22, delay: 0.05, size: 40 },
  { id: 3, x: 52, delay: 0.14, size: 34 },
];

const BURST_SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const SPLASH_DROPLET_ANGLES = [-145, -110, -70, -35];

const CRUMB_DROPLET_ANGLES = [-155, -125, -55, -25];

const RICE_RAIN_GRAINS = [
  { id: 0, startX: -48, endX: -28, delay: 0.04, rot: -25 },
  { id: 1, startX: -32, endX: -14, delay: 0.11, rot: 18 },
  { id: 2, startX: -18, endX: -6, delay: 0.07, rot: -12 },
  { id: 3, startX: -4, endX: 4, delay: 0.16, rot: 28 },
  { id: 4, startX: 10, endX: 12, delay: 0.09, rot: -32 },
  { id: 5, startX: 24, endX: 20, delay: 0.19, rot: 15 },
  { id: 6, startX: 38, endX: 30, delay: 0.06, rot: -18 },
  { id: 7, startX: 48, endX: 18, delay: 0.14, rot: 24 },
  { id: 8, startX: -22, endX: 8, delay: 0.23, rot: -20 },
  { id: 9, startX: 18, endX: -12, delay: 0.25, rot: 30 },
];

const RICE_BOIL_BUBBLES = [
  { id: 0, x: -34, y: -14, size: 10, delay: 0.02 },
  { id: 1, x: -12, y: -22, size: 12, delay: 0.12 },
  { id: 2, x: 14, y: -16, size: 11, delay: 0.07 },
  { id: 3, x: 34, y: -20, size: 9, delay: 0.18 },
  { id: 4, x: 0, y: -10, size: 13, delay: 0.24 },
];

const RICE_FLUFF_GRAINS = [
  { id: 0, x: -24, dx: -44, peakY: -78, delay: 0.05, rot: -45 },
  { id: 1, x: -8, dx: -18, peakY: -92, delay: 0.11, rot: 30 },
  { id: 2, x: 8, dx: 18, peakY: -88, delay: 0.08, rot: -28 },
  { id: 3, x: 26, dx: 46, peakY: -76, delay: 0.14, rot: 42 },
];

const GARLIC_SOUP_BREAD_BITS = [
  { id: 0, startX: -54, endX: -30, delay: 0.06, rot: -28, w: 14, h: 10 },
  { id: 1, startX: -22, endX: -12, delay: 0.14, rot: 16, w: 16, h: 11 },
  { id: 2, startX: 8, endX: 12, delay: 0.09, rot: -18, w: 15, h: 10 },
  { id: 3, startX: 46, endX: 28, delay: 0.19, rot: 26, w: 14, h: 10 },
  { id: 4, startX: -36, endX: 4, delay: 0.25, rot: -14, w: 12, h: 9 },
  { id: 5, startX: 30, endX: -16, delay: 0.28, rot: 22, w: 13, h: 9 },
];

const GARLIC_SOUP_BUBBLES = [
  { id: 0, x: -38, y: -12, size: 11, delay: 0.04 },
  { id: 1, x: -16, y: -24, size: 13, delay: 0.14 },
  { id: 2, x: 12, y: -16, size: 12, delay: 0.08 },
  { id: 3, x: 36, y: -20, size: 10, delay: 0.2 },
  { id: 4, x: 0, y: -8, size: 14, delay: 0.26 },
];

const RARITY_STYLES: Record<
  CookingRecipe['rarity'],
  {
    aura: string;
    ring: string;
    glow: string;
    pillar: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
  }
> = {
  UR: {
    aura: 'rgba(192, 132, 252, 0.85)',
    ring: '#e879f9',
    glow: '#f5d0fe',
    pillar: 'linear-gradient(180deg, transparent 0%, rgba(192,132,252,0.55) 45%, rgba(253,224,71,0.75) 100%)',
    badgeBg: 'from-[#6b21a8] to-[#3b0764]',
    badgeBorder: 'border-[#f0abfc]',
    badgeText: 'text-[#fae8ff]',
  },
  SSR: {
    aura: 'rgba(251, 191, 36, 0.88)',
    ring: '#fde047',
    glow: '#fef08a',
    pillar: 'linear-gradient(180deg, transparent 0%, rgba(251,191,36,0.5) 42%, rgba(254,240,138,0.85) 100%)',
    badgeBg: 'from-[#b45309] to-[#78350f]',
    badgeBorder: 'border-[#fde047]',
    badgeText: 'text-[#fef9c3]',
  },
  SR: {
    aura: 'rgba(56, 189, 248, 0.72)',
    ring: '#7dd3fc',
    glow: '#bae6fd',
    pillar: 'linear-gradient(180deg, transparent 0%, rgba(56,189,248,0.42) 45%, rgba(253,230,138,0.68) 100%)',
    badgeBg: 'from-[#0369a1] to-[#0c4a6e]',
    badgeBorder: 'border-[#7dd3fc]',
    badgeText: 'text-[#e0f2fe]',
  },
  R: {
    aura: 'rgba(249, 115, 22, 0.72)',
    ring: '#fb923c',
    glow: '#fed7aa',
    pillar: 'linear-gradient(180deg, transparent 0%, rgba(249,115,22,0.42) 45%, rgba(253,224,71,0.68) 100%)',
    badgeBg: 'from-[#9a3412] to-[#431407]',
    badgeBorder: 'border-[#fdba74]',
    badgeText: 'text-[#ffedd5]',
  },
};

export const GrandCrossCookingAnimation: React.FC<GrandCrossCookingAnimationProps> = ({
  isOpen,
  ingredients,
  rarity,
  method = 'skillet',
  category,
  dishName,
  dishIcon,
  onComplete,
}) => {
  const skilletSrc = COOKING_SKILLET_RAW;
  const clocheSrc = COOKING_CLOCHE_RAW;
  const potSrc = COOKING_POT_RAW;
  const potLidSrc = COOKING_POT_LID_RAW;
  const ladleSrc = COOKING_LADLE_RAW;
  const platterSrc = COOKING_PLATTER_RAW;
  const breadSrc = COOKING_BREAD_RAW;
  const knifeSrc = COOKING_KNIFE_RAW;
  const paellaSrc = COOKING_PAELLA_RAW;
  const bowlSrc = COOKING_BOWL_RAW;
  const whiskSrc = COOKING_WHISK_RAW;
  const tortillaSrc = COOKING_TORTILLA_RAW;
  const plateSrc = COOKING_PLATE_RAW;
  const pizzaPeelSrc = COOKING_PIZZA_PEEL_RAW;
  const pizzaRawSrc = COOKING_PIZZA_RAW;
  const stoneOvenSrc = COOKING_STONE_OVEN_RAW;
  const doughBowlSrc = COOKING_DOUGH_BOWL_RAW;
  const crumbBowlSrc = COOKING_CRUMB_BOWL_RAW;
  const oilSkilletSrc = COOKING_OIL_SKILLET_RAW;
  const croquetteSrc = COOKING_CROQUETTE_RAW;
  const cuttingBoardSrc = COOKING_CUTTING_BOARD_RAW;
  const ricePotSrc = useCutoutAsset(COOKING_RICE_POT_RAW, 'white-bg');
  const ricePaddleSrc = useCutoutAsset(COOKING_RICE_PADDLE_RAW, 'white-bg');
  const garlicCazuelaSrc = useCutoutAsset(COOKING_GARLIC_CAZUELA_RAW, 'white-bg');
  const crackedEggSrc = useCutoutAsset(COOKING_CRACKED_EGG_RAW, 'white-bg');
  const rollingPinSrc = useCutoutAsset(COOKING_ROLLING_PIN_RAW, 'white-bg');
  const empanadaRawSrc = useCutoutAsset(COOKING_EMPANADA_RAW, 'white-bg');
  const empanadaGrandeRawSrc = useCutoutAsset(COOKING_EMPANADA_GRANDE_RAW, 'white-bg');
  const empanadaGrandeBakedSrc = useCutoutAsset(COOKING_EMPANADA_GRANDE_BAKED, 'white-bg');

  const [phase, setPhase] = useState<CookingPhase>('drop');
  const [tossCount, setTossCount] = useState(0);
  const [impactPulse, setImpactPulse] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [breadSplit, setBreadSplit] = useState(false);
  const [sliceSlash, setSliceSlash] = useState(false);
  const [whisking, setWhisking] = useState(false);
  const [omeletteFlipped, setOmeletteFlipped] = useState(false);
  const [pizzaBakedOut, setPizzaBakedOut] = useState(false);

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!isOpen) return;
    prewarmMethodAssets(method);
    completedRef.current = false;
    setPhase('drop');
    setTossCount(0);
    setImpactPulse(0);
    setShakeKey(0);
    setBreadSplit(false);
    setSliceSlash(false);
    setWhisking(false);
    setOmeletteFlipped(false);
    setPizzaBakedOut(false);

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    };

    if (prefersReducedMotion) {
      setPhase('burst');
      sound.playSFX('bell');
      const t = setTimeout(finish, 750);
      return () => clearTimeout(t);
    }

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (method === 'sandwich') {
      // Act 1: Knife sweeps across the rustic bread loaf and splits it open
      timers.push(
        setTimeout(() => {
          sound.playSFX('draw_blade', { rate: 1.08, volume: 0.78 });
        }, 120)
      );
      timers.push(
        setTimeout(() => {
          setSliceSlash(true);
          sound.playSFX('airslash', { rate: 1.12, volume: 0.82 });
        }, 300)
      );
      timers.push(
        setTimeout(() => {
          setBreadSplit(true);
          sound.playSFX('pop', { rate: 1.02, volume: 0.7 });
        }, 520)
      );

      // Act 2: Top bread stays lifted while 3 ingredients layer cleanly onto bottom bread
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
        }, 1020)
      );

      const activeIndexes = Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      );
      activeIndexes.forEach((idx) => {
        const landMs = 1020 + 80 + idx * 240 + 200;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.92 + idx * 0.14, volume: 0.78 });
            setImpactPulse(idx + 1);
            if (idx === 1 || activeIndexes.length === 1) setTossCount(2);
          }, landMs)
        );
      });

      // Act 3: Top bread half presses down firmly onto the stacked fillings
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('dash', { rate: 1.05, volume: 0.65 });
        }, 2060)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.06, volume: 0.7 });
          sound.playSFX('sparkle', { rate: 1.15, volume: 0.58 });
        }, 2230)
      );

      // Act 4: Dish Burst Spotlight
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2680)
      );

      timers.push(setTimeout(finish, 3620));
    } else if (method === 'pot') {
      // Act 1: Ingredients splash into simmering pot broth
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 140 + idx * 170 + 210;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.92 + idx * 0.14, volume: 0.72 });
            sound.playSFX('pop', { rate: 0.9 + idx * 0.12, volume: 0.55 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Wooden ladle stirs in circular strokes with rising steam
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.06, volume: 0.68 });
        }, 860)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 0.96, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.12, volume: 0.58 });
        }, 1360)
      );

      // Act 3: Copper pot lid slams on + horizontal steam jets
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.92, volume: 0.88 });
        }, 1880)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.02, volume: 0.58 });
        }, 2010)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.08, volume: 0.7 });
        }, 2120)
      );

      // Act 4: Lid pops off + dish reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2620)
      );

      timers.push(setTimeout(finish, 3560));
    } else if (method === 'platter') {
      // Act 1: Ingredients arrange cleanly onto the copper roasting platter
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 140 + idx * 170 + 210;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.92 + idx * 0.14, volume: 0.75 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Platter roast shimmer & basting pulse
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('sparkle', { rate: 1.05, volume: 0.72 });
        }, 880)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.15, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.22, volume: 0.66 });
        }, 1380)
      );

      // Act 3: Silver cloche seals the platter + horizontal steam jets
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.96, volume: 0.88 });
        }, 1880)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.05, volume: 0.55 });
        }, 2010)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.08, volume: 0.72 });
        }, 2120)
      );

      // Act 4: Cloche lifts + radiant dish spotlight
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2620)
      );

      timers.push(setTimeout(finish, 3560));
    } else if (method === 'paella') {
      // Act 1: Ingredients drop into the wide Valencian paella pan
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 140 + idx * 170 + 210;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.92 + idx * 0.14, volume: 0.76 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Sofrito stir with wooden spoon + saffron steam shimmer
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.04, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.08, volume: 0.55 });
        }, 860)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.05, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.2, volume: 0.65 });
        }, 1360)
      );

      // Act 3: Cloche rests to seal aroma + horizontal steam jets
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.94, volume: 0.85 });
        }, 1880)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.04, volume: 0.55 });
        }, 2010)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.08, volume: 0.7 });
        }, 2120)
      );

      // Act 4: Cloche lifts + Valencian paella spotlight
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2620)
      );

      timers.push(setTimeout(finish, 3560));
    } else if (method === 'omelette') {
      // Act 1: Ingredients drop into beaten egg bowl -> brisk balloon whisking
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 100 + idx * 145 + 180;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.96 + idx * 0.14, volume: 0.72 });
            sound.playSFX('pop', { rate: 0.95 + idx * 0.1, volume: 0.52 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 1.16, volume: 0.7 });
        }, 620)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('slime', { rate: 1.18, volume: 0.62 });
          sound.playSFX('sparkle', { rate: 1.15, volume: 0.52 });
        }, 900)
      );

      // Act 2: Into the hot skillet -> sizzle & iconic high flip ("¡Vuelta!")
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 0.95, volume: 0.72 });
        }, 1180)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          setOmeletteFlipped(true);
          sound.playSFX('dash', { rate: 1.18, volume: 0.85 });
          sound.playSFX('sparkle', { rate: 1.12, volume: 0.62 });
        }, 1620)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('pop', { rate: 0.96, volume: 0.78 });
        }, 2010)
      );

      // Act 3: Slide onto the ceramic serving plate ("¡Al Plato!")
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('dash', { rate: 1.05, volume: 0.66 });
        }, 2180)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.04, volume: 0.66 });
          sound.playSFX('sparkle', { rate: 1.18, volume: 0.62 });
        }, 2410)
      );

      // Act 4: Dish spotlight reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2840)
      );

      timers.push(setTimeout(finish, 3780));
    } else if (method === 'pizza') {
      // Act 1: Ingredients drop onto raw pizza dough resting on the wooden pizza peel
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 130 + idx * 165 + 210;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.92 + idx * 0.14, volume: 0.76 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Wooden peel lifts pizza and slides it smoothly inside the glowing stone oven
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('dash', { rate: 0.96, volume: 0.75 });
        }, 980)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('thud', { rate: 1.05, volume: 0.56 });
          sound.playSFX('sparkle', { rate: 1.08, volume: 0.58 });
        }, 1520)
      );

      // Act 3: Wood-fired stone oven bakes pizza -> peel pulls baked crispy pizza back out
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('charge', { rate: 1.0, volume: 0.74 });
        }, 2020)
      );
      timers.push(
        setTimeout(() => {
          setPizzaBakedOut(true);
          setShakeKey(1);
          sound.playSFX('dash', { rate: 1.14, volume: 0.74 });
          sound.playSFX('sparkle', { rate: 1.22, volume: 0.72 });
        }, 2500)
      );

      // Act 4: Grand pizza spotlight reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 3060)
      );

      timers.push(setTimeout(finish, 4000));
    } else if (method === 'croquetas') {
      // Act 1: Ingredients drop into creamy béchamel dough bowl -> folded with wooden spoon
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 100 + idx * 145 + 180;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.94 + idx * 0.14, volume: 0.72 });
            sound.playSFX('pop', { rate: 0.92 + idx * 0.12, volume: 0.54 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 1.02, volume: 0.65 });
          sound.playSFX('slime', { rate: 1.08, volume: 0.62 });
        }, 640)
      );

      // Act 2: Shaped croquettes dip into beaten egg (tossCount=1), then roll in breadcrumbs (tossCount=2)
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.05, volume: 0.78 });
          sound.playSFX('pop', { rate: 1.02, volume: 0.56 });
        }, 1160)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.14, volume: 0.72 });
          sound.playSFX('sparkle', { rate: 1.18, volume: 0.64 });
        }, 1780)
      );

      // Act 3: Deep-fry in cast-iron skillet with bubbling boiling golden oil
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          setShakeKey(1);
          sound.playSFX('slime', { rate: 1.24, volume: 0.85 });
          sound.playSFX('charge', { rate: 1.12, volume: 0.74 });
        }, 2400)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('pop', { rate: 1.15, volume: 0.68 });
          sound.playSFX('sparkle', { rate: 1.25, volume: 0.66 });
        }, 2720)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('pop', { rate: 1.28, volume: 0.64 });
        }, 2960)
      );

      // Act 4: Grand croquetas spotlight reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 3340)
      );

      timers.push(setTimeout(finish, 4280));
    } else if (method === 'pastry') {
      // Act 1: Ingredients drop into pastry dough bowl + balloon whisk folds sweet batter
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 100 + idx * 145 + 180;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.96 + idx * 0.14, volume: 0.72 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 1.12, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.08, volume: 0.5 });
        }, 620)
      );

      // Act 2: Golden stone-oven bake & caramel sugar glaze
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('charge', { rate: 1.04, volume: 0.72 });
        }, 1160)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('sparkle', { rate: 1.24, volume: 0.68 });
        }, 1640)
      );

      // Act 3: Freshly baked pastry settles onto ceramic serving plate
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('dash', { rate: 1.06, volume: 0.62 });
        }, 2140)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.06, volume: 0.56 });
          sound.playSFX('sparkle', { rate: 1.22, volume: 0.65 });
        }, 2360)
      );

      // Act 4: Dish burst reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2820)
      );

      timers.push(setTimeout(finish, 3740));
    } else if (method === 'dessert_cream') {
      // Act 1: Ingredients drop into mixing bowl + whisk whips silky cream/custard
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 100 + idx * 145 + 180;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.98 + idx * 0.14, volume: 0.68 });
            sound.playSFX('pop', { rate: 0.94 + idx * 0.12, volume: 0.52 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 1.15, volume: 0.65 });
        }, 600)
      );

      // Act 2: Copper pot tempering / sweet caramel reduction with wooden spoon
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.06, volume: 0.62 });
          sound.playSFX('sparkle', { rate: 1.12, volume: 0.55 });
        }, 1120)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('sparkle', { rate: 1.25, volume: 0.65 });
        }, 1580)
      );

      // Act 3: Plated onto ceramic serving dish with sweet glaze sheen
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('dash', { rate: 1.05, volume: 0.6 });
        }, 2080)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.08, volume: 0.52 });
          sound.playSFX('sparkle', { rate: 1.24, volume: 0.66 });
        }, 2300)
      );

      // Act 4: Dish burst reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2760)
      );

      timers.push(setTimeout(finish, 3680));
    } else if (method === 'prep_chop') {
      // Act 1: Fresh ingredients land onto oak cutting board
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 110 + idx * 155 + 190;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.94 + idx * 0.14, volume: 0.72 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Precision chef knife double-slash across the board
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          setSliceSlash(true);
          sound.playSFX('draw_blade', { rate: 1.12, volume: 0.75 });
          sound.playSFX('airslash', { rate: 1.14, volume: 0.8 });
        }, 900)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('airslash', { rate: 1.24, volume: 0.78 });
          sound.playSFX('sparkle', { rate: 1.18, volume: 0.6 });
        }, 1420)
      );

      // Act 3: Crisp chilled plating onto ceramic dish
      timers.push(
        setTimeout(() => {
          setSliceSlash(false);
          setPhase('cloche');
          sound.playSFX('dash', { rate: 1.08, volume: 0.6 });
        }, 1960)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.06, volume: 0.54 });
          sound.playSFX('sparkle', { rate: 1.22, volume: 0.64 });
        }, 2200)
      );

      // Act 4: Dish burst reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2660)
      );

      timers.push(setTimeout(finish, 3580));
    } else if (method === 'rice') {
      // Act 1: Raw mountain rice & companion ingredients cascade into the clay/iron rice pot
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 130 + idx * 165 + 205;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.96 + idx * 0.14, volume: 0.68 });
            sound.playSFX('pop', { rate: 0.94 + idx * 0.12, volume: 0.56 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Simmering boil bubbles + wooden rice paddle fluffing/folding
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.08, volume: 0.66 });
          sound.playSFX('pop', { rate: 1.18, volume: 0.5 });
        }, 880)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.04, volume: 0.65 });
          sound.playSFX('sparkle', { rate: 1.18, volume: 0.62 });
        }, 1360)
      );

      // Act 3: Pot lid seals the pot to steam-rest the rice
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.94, volume: 0.86 });
        }, 1880)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.04, volume: 0.56 });
        }, 2010)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.1, volume: 0.7 });
        }, 2120)
      );

      // Act 4: Lid pops off + steamed rice dish reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2640)
      );

      timers.push(setTimeout(finish, 3580));
    } else if (method === 'garlic_soup') {
      // Act 1: Rustic toasted bread slices & ingredients drop into simmering paprika-garlic cazuela
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 135 + idx * 165 + 205;
        timers.push(
          setTimeout(() => {
            sound.playSFX('slime', { rate: 0.94 + idx * 0.14, volume: 0.7 });
            sound.playSFX('pop', { rate: 0.92 + idx * 0.12, volume: 0.58 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      // Act 2: Ladle bathes bread in bubbling paprika broth -> farm egg cracks cleanly into center
      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('slime', { rate: 1.05, volume: 0.68 });
        }, 900)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('pop', { rate: 1.18, volume: 0.72 });
          sound.playSFX('sparkle', { rate: 1.12, volume: 0.58 });
        }, 1400)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('slime', { rate: 1.24, volume: 0.62 });
        }, 1720)
      );

      // Act 3: Lid seals the terracotta cazuela so egg poaches gently in garlic-paprika steam
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.92, volume: 0.86 });
        }, 1940)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.02, volume: 0.58 });
        }, 2070)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.08, volume: 0.7 });
        }, 2180)
      );

      // Act 4: Lid lifts -> steaming Sopas de Ajo spotlight reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2700)
      );

      timers.push(setTimeout(finish, 3620));
    } else if (method === 'empanada') {
      // Act 1: Ingredients drop onto rolled pastry dough on board + wooden rolling pin flattens dough
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 110 + idx * 150 + 190;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.94 + idx * 0.14, volume: 0.72 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 0.98, volume: 0.65 });
        }, 620)
      );

      // Act 2: Dough folds & crimps into braided empanada -> baker's peel launches into stone oven
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('pop', { rate: 1.06, volume: 0.72 });
          sound.playSFX('sparkle', { rate: 1.14, volume: 0.6 });
        }, 1080)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.1, volume: 0.76 });
          sound.playSFX('charge', { rate: 1.04, volume: 0.65 });
        }, 1580)
      );

      // Act 3: Stone hearth oven bakes golden crust -> fresh empanada slides onto ceramic plate
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('charge', { rate: 1.12, volume: 0.74 });
        }, 2060)
      );
      timers.push(
        setTimeout(() => {
          setPizzaBakedOut(true);
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.04, volume: 0.6 });
          sound.playSFX('sparkle', { rate: 1.24, volume: 0.68 });
        }, 2480)
      );

      // Act 4: Golden baked empanada spotlight reveal
      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2920)
      );

      timers.push(setTimeout(finish, 3860));
    } else if (method === 'empanada_grande') {
      // Act 1: Ingredients spread over large rectangular pastry base on roasting tray + rolling pin seals top sheet
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 115 + idx * 150 + 190;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.92 + idx * 0.14, volume: 0.74 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setWhisking(true);
          sound.playSFX('dash', { rate: 0.96, volume: 0.66 });
        }, 620)
      );

      // Act 2: Whole latticed Galician empanada seals with egg-wash sheen -> heavy tray slides into stone oven
      timers.push(
        setTimeout(() => {
          setWhisking(false);
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('pop', { rate: 1.04, volume: 0.72 });
          sound.playSFX('sparkle', { rate: 1.16, volume: 0.64 });
        }, 1100)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.08, volume: 0.78 });
          sound.playSFX('charge', { rate: 1.04, volume: 0.66 });
        }, 1620)
      );

      // Act 3: Stone oven bakes golden crust -> steaming whole baked empanada emerges & knife slices portions
      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('charge', { rate: 1.12, volume: 0.76 });
        }, 2120)
      );
      timers.push(
        setTimeout(() => {
          setPizzaBakedOut(true);
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.02, volume: 0.62 });
          sound.playSFX('sparkle', { rate: 1.24, volume: 0.68 });
        }, 2520)
      );
      timers.push(
        setTimeout(() => {
          setSliceSlash(true);
          sound.playSFX('draw_blade', { rate: 1.08, volume: 0.72 });
          sound.playSFX('airslash', { rate: 1.14, volume: 0.74 });
        }, 2720)
      );

      // Act 4: Grand golden empanada spotlight reveal
      timers.push(
        setTimeout(() => {
          setSliceSlash(false);
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 3040)
      );

      timers.push(setTimeout(finish, 3960));
    } else {
      // 'skillet' (default): Cast-iron pan drops -> twin tosses -> cloche slam -> burst
      Array.from(
        { length: Math.max(1, Math.min(ingredients.length, 3)) },
        (_, i) => i
      ).forEach((idx) => {
        const landMs = 140 + idx * 170 + 210;
        timers.push(
          setTimeout(() => {
            sound.playSFX('pop', { rate: 0.9 + idx * 0.14, volume: 0.78 });
            setImpactPulse(idx + 1);
          }, landMs)
        );
      });

      timers.push(
        setTimeout(() => {
          setPhase('toss');
          setTossCount(1);
          sound.playSFX('dash', { rate: 1.05, volume: 0.72 });
        }, 860)
      );
      timers.push(
        setTimeout(() => {
          setTossCount(2);
          sound.playSFX('dash', { rate: 1.18, volume: 0.78 });
          sound.playSFX('sparkle', { rate: 1.1, volume: 0.6 });
        }, 1360)
      );

      timers.push(
        setTimeout(() => {
          setPhase('cloche');
          sound.playSFX('metal', { rate: 0.96, volume: 0.88 });
        }, 1880)
      );
      timers.push(
        setTimeout(() => {
          setShakeKey(1);
          sound.playSFX('thud', { rate: 1.05, volume: 0.55 });
        }, 2010)
      );
      timers.push(
        setTimeout(() => {
          sound.playSFX('charge', { rate: 1.08, volume: 0.72 });
        }, 2120)
      );

      timers.push(
        setTimeout(() => {
          setPhase('burst');
          setShakeKey(2);
          sound.playSFX('bell', { rate: 1.04, volume: 0.92 });
          if (rarity === 'SSR' || rarity === 'UR' || rarity === 'SR') {
            sound.playSFX('celestial', { volume: 0.78 });
          } else {
            sound.playSFX('powerup', { volume: 0.7 });
          }
        }, 2620)
      );

      timers.push(setTimeout(finish, 3560));
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [isOpen, prefersReducedMotion, rarity, method, ingredients.length]);

  if (!isOpen) return null;

  const isHighRarity = rarity === 'SSR' || rarity === 'UR';
  const rStyle = RARITY_STYLES[rarity];
  const resolvedCategory = category ?? resolvePreparationCategory(ingredients, method);
  const catTheme: CategoryPrepTheme = CATEGORY_PREP_THEMES[resolvedCategory];

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    sound.playSFX('click');
    onCompleteRef.current();
  };

  const activeIngredients = ingredients.slice(0, 3);
  const activeCount = Math.max(1, activeIngredients.length);
  const centerIndex = (activeCount - 1) / 2;

  // Helper: centered positions for plated / sandwich-layered ingredients
  const platterSlotOffsets =
    activeCount === 1
      ? [{ x: 0, y: 10 }]
      : activeCount === 2
      ? [
          { x: -24, y: 8 },
          { x: 24, y: 8 },
        ]
      : [
          { x: -42, y: 4 },
          { x: 0, y: 12 },
          { x: 42, y: 4 },
        ];
  const sandwichSlotOffsets =
    activeCount === 1
      ? [{ x: 0, y: 12 }]
      : activeCount === 2
      ? [
          { x: -12, y: 14 },
          { x: 12, y: 6 },
        ]
      : [
          { x: -16, y: 16 },
          { x: 16, y: 10 },
          { x: 0, y: 2 },
        ];

  const showCoverSteamJets =
    !prefersReducedMotion &&
    phase === 'cloche' &&
    (method === 'skillet' ||
      method === 'pot' ||
      method === 'platter' ||
      method === 'paella' ||
      method === 'rice' ||
      method === 'garlic_soup');

  const showSandwichPressPuffs = !prefersReducedMotion && phase === 'cloche' && method === 'sandwich';
  const showOmelettePlatePuffs =
    !prefersReducedMotion &&
    phase === 'cloche' &&
    (method === 'omelette' || method === 'pastry' || method === 'dessert_cream' || method === 'prep_chop');
  const showPizzaOutPuffs =
    !prefersReducedMotion &&
    phase === 'cloche' &&
    (method === 'pizza' || method === 'empanada' || method === 'empanada_grande') &&
    pizzaBakedOut;
  const pizzaSlotOffsets =
    activeCount === 1
      ? [{ x: -16, y: 12 }]
      : activeCount === 2
      ? [
          { x: -34, y: 10 },
          { x: 4, y: 14 },
        ]
      : [
          { x: -36, y: 10 },
          { x: -15, y: 2 },
          { x: 5, y: 14 },
        ];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Animación de cocina: ${catTheme.label}`}
      className="absolute inset-0 z-50 overflow-hidden flex flex-col items-center justify-center bg-black/82 backdrop-blur-[3px] select-none"
    >
      {/* Rotating 7DS-style anime sunburst rays behind the stage (category-tinted during prep) */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          animate={{
            rotate: 360,
            scale: phase === 'burst' ? 1.18 : 1,
            opacity: phase === 'burst' ? 0.72 : phase === 'toss' ? 0.52 : 0.36,
          }}
          transition={{
            rotate: { duration: phase === 'burst' ? 3.2 : 9.5, repeat: Infinity, ease: 'linear' },
            scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
            opacity: { duration: 0.3 },
          }}
          style={{
            background: `repeating-conic-gradient(from 0deg, ${
              phase === 'burst' ? rStyle.aura : catTheme.sunburstRgba
            } 0deg 9deg, transparent 9deg 22deg)`,
            willChange: 'transform, opacity',
          }}
          className="pointer-events-none absolute w-[720px] h-[720px] rounded-full"
        />
      )}

      {/* Radial warm vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_20%,rgba(12,4,2,0.92)_84%)]"
      />

      {/* Brief golden-white screen flash on Reveal */}
      {!prefersReducedMotion && phase === 'burst' && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0.78 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.38, ease: 'easeOut' }}
          style={{ backgroundColor: rStyle.glow }}
          className="pointer-events-none absolute inset-0 z-[45]"
        />
      )}

      {/* Skip button in upper-right corner (min 40px touch target) */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-3 right-3 z-50 h-10 min-w-[44px] px-3.5 rounded-[6px] border border-[#fde68a]/85 bg-gradient-to-b from-[#4c240c] to-[#220d05] text-[#fef3c7] font-serif font-black text-[11px] flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.85)] hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fde68a] transition-all cursor-pointer whitespace-nowrap shrink-0"
        aria-label="Saltar animación"
      >
        <span>Saltar</span>
        <FastForward className="w-3.5 h-3.5 text-[#fde68a]" />
      </button>

      {/* Unboxed category preparation kicker above stage */}
      <div className="relative z-30 mb-1 flex items-center gap-2 text-[11px] font-serif tracking-wide text-[#fef3c7]/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
        <span style={{ color: catTheme.accentColor }} aria-hidden="true">
          ◆
        </span>
        <span className="font-black">{catTheme.label}</span>
        <span aria-hidden="true" className="text-[#fde68a]/55">
          ·
        </span>
        <span className="text-[#fde68a]/90 font-semibold">
          {method === 'rice' && catTheme.id === 'harinas'
            ? 'Cocción al vapor y reposo'
            : method === 'garlic_soup'
            ? 'Caldo al ajillo y pimentón'
            : method === 'empanada'
            ? 'Amasado, repulgue y horneado'
            : method === 'empanada_grande'
            ? 'Empanada grande al horno de piedra'
            : catTheme.prepAction}
        </span>
      </div>

      {/* Main Camera-Rigged Cooking Stage */}
      <motion.div
        key={`camera-${shakeKey}`}
        initial={
          prefersReducedMotion
            ? false
            : shakeKey === 1
            ? { x: -4, y: 5, scale: 1.02 }
            : shakeKey === 2
            ? { x: 0, y: -4, scale: 1.04 }
            : { scale: 0.92, opacity: 0 }
        }
        animate={
          prefersReducedMotion
            ? { scale: 1, opacity: 1 }
            : shakeKey === 1
            ? { x: [0, -4, 4, -2, 2, 0], y: [0, 5, -3, 2, 0], scale: [1.02, 1] }
            : shakeKey === 2
            ? { x: [0, -3, 3, -1, 0], y: [0, -5, 2, 0], scale: [1.04, 1] }
            : { scale: 1, opacity: 1 }
        }
        transition={{
          duration: shakeKey > 0 ? 0.24 : 0.28,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-20 w-[320px] h-[310px] flex items-center justify-center"
      >
        {/* Vertical Anime Light Pillar on Dish Burst */}
        {!prefersReducedMotion && phase === 'burst' && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scaleX: 0.35, scaleY: 0.4 }}
            animate={{ opacity: [0, 0.92, 0.68], scaleX: [0.35, 1.15, 0.92], scaleY: [0.4, 1.08, 1] }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            style={{
              background: rStyle.pillar,
              maskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)',
              transformOrigin: 'bottom center',
            }}
            className="pointer-events-none absolute -top-24 bottom-[96px] w-[156px] z-10"
          />
        )}

        {/* Subtle ambient floor shadow / category or rarity glow */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: phase === 'burst' ? 1.48 : phase === 'toss' ? 0.96 : 1,
                  opacity: phase === 'burst' ? 0.92 : 0.65,
                }
          }
          transition={{ duration: 0.35 }}
          style={{
            background:
              phase === 'burst'
                ? `radial-gradient(circle, ${rStyle.aura} 0%, rgba(180, 83, 9, 0.2) 48%, transparent 74%)`
                : `radial-gradient(circle, ${catTheme.glowRgba} 0%, rgba(120, 53, 15, 0.14) 50%, transparent 74%)`,
          }}
          className="pointer-events-none absolute bottom-9 w-[240px] h-[96px] rounded-full"
        />

        {/* ================================================================= */}
        {/* CATEGORY-SPECIFIC PREPARATION SIGNATURE (ALL 8 CATEGORIES)        */}
        {/* ================================================================= */}
        {!prefersReducedMotion && (phase === 'drop' || phase === 'toss') && (
          <div
            key={`cat-prep-${catTheme.id}-${phase}-${tossCount}-${impactPulse}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-[31]"
          >
            {catTheme.prepStyle === 'flour_puff' && (
              <>
                {[-1, 1].map((dir) => (
                  <motion.div
                    key={`flour-${dir}`}
                    initial={{ x: dir * 18, y: 10, scale: 0.35, opacity: 0.88 }}
                    animate={{ x: dir * 74, y: -14, scale: 1.45, opacity: 0 }}
                    transition={{ duration: 0.48, ease: 'easeOut' }}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(254,243,199,0.78) 0%, rgba(254,240,138,0.28) 50%, transparent 74%)',
                    }}
                    className="absolute w-16 h-12 rounded-full"
                  />
                ))}
              </>
            )}

            {(catTheme.prepStyle === 'aroma_ring' || catTheme.prepStyle === 'arcane_mist') && (
              <motion.div
                initial={{ scale: 0.38, y: 6, opacity: 0.85 }}
                animate={{ scale: 1.55, y: -38, opacity: 0 }}
                transition={{ duration: 0.56, ease: 'easeOut' }}
                style={{ borderColor: catTheme.sparkColor }}
                className="absolute w-24 h-10 rounded-full border-2"
              />
            )}

            {catTheme.prepStyle === 'cream_whirl' && (
              <motion.div
                initial={{ rotate: 0, scale: 0.55, opacity: 0.85 }}
                animate={{ rotate: 220, scale: 1.25, opacity: 0 }}
                transition={{ duration: 0.46, ease: 'easeOut' }}
                style={{
                  borderTopColor: catTheme.sparkColor,
                  borderRightColor: catTheme.secondaryColor,
                }}
                className="absolute w-24 h-24 rounded-full border-2 border-transparent"
              />
            )}

            {(catTheme.prepStyle === 'sear' ||
              catTheme.prepStyle === 'chop' ||
              catTheme.prepStyle === 'sea_splash') &&
              (impactPulse > 0 || phase === 'toss') && (
                <motion.div
                  initial={{ scaleX: 0.2, opacity: 0.92, rotate: catTheme.prepStyle === 'chop' ? -18 : -10 }}
                  animate={{ scaleX: 1.3, opacity: 0 }}
                  transition={{ duration: 0.26, ease: 'easeOut' }}
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${catTheme.sparkColor} 50%, transparent 100%)`,
                  }}
                  className="absolute w-32 h-[3px] rounded-full"
                />
              )}

            {catTheme.prepStyle === 'sweet_dust' && (
              <>
                {[-36, -12, 14, 38].map((sx, sIdx) => (
                  <motion.span
                    key={`sweet-${sIdx}`}
                    initial={{ x: sx * 0.45, y: 4, scale: 0.4, opacity: 0.95 }}
                    animate={{
                      x: sx,
                      y: -46 - (sIdx % 2) * 14,
                      scale: [0.4, 1.15, 0],
                      opacity: [0.95, 1, 0],
                      rotate: 45,
                    }}
                    transition={{ duration: 0.5, delay: sIdx * 0.04, ease: 'easeOut' }}
                    style={{
                      backgroundColor: sIdx % 2 === 0 ? catTheme.sparkColor : catTheme.secondaryColor,
                    }}
                    className="absolute w-2 h-2 rotate-45 border border-[#451a03]/60"
                  />
                ))}
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* SPLASH / CRUMB DROPLETS ON INGREDIENT LANDING OR BREAD SLICE      */}
        {/* ================================================================= */}
        {!prefersReducedMotion &&
          ((method !== 'sandwich' && phase === 'drop' && impactPulse > 0) ||
            (method === 'sandwich' && phase === 'toss' && impactPulse > 0)) && (
            <div
              key={`splash-${method}-${impactPulse}`}
              className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
            >
              {SPLASH_DROPLET_ANGLES.map((deg, dIdx) => {
                const rad = (deg * Math.PI) / 180;
                const tx = Math.cos(rad) * 44;
                const ty = Math.sin(rad) * 34;
                return (
                  <motion.span
                    key={dIdx}
                    initial={{
                      x: 0,
                      y:
                        method === 'pot' ||
                        method === 'omelette' ||
                        method === 'dessert_cream' ||
                        method === 'rice' ||
                        method === 'garlic_soup'
                          ? -4
                          : 6,
                      scale: 1,
                      opacity: 1,
                    }}
                    animate={{ x: tx, y: ty, scale: 0.35, opacity: 0 }}
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    style={{
                      backgroundColor: dIdx % 2 === 0 ? catTheme.sparkColor : catTheme.secondaryColor,
                    }}
                    className="absolute w-2.5 h-2.5 rounded-full border border-[#451a03]"
                  />
                );
              })}
            </div>
          )}

        {/* Bread Crumb Burst when Knife Slices Bread Loaf */}
        {!prefersReducedMotion && method === 'sandwich' && phase === 'drop' && sliceSlash && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-30">
            {CRUMB_DROPLET_ANGLES.map((deg, dIdx) => {
              const rad = (deg * Math.PI) / 180;
              const tx = Math.cos(rad) * 58;
              const ty = Math.sin(rad) * 38;
              return (
                <motion.span
                  key={dIdx}
                  initial={{ x: 0, y: 12, scale: 1, opacity: 1 }}
                  animate={{ x: tx, y: ty + 16, scale: 0.4, opacity: 0 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute w-2.5 h-2 rounded-[2px] bg-[#f59e0b] border border-[#451a03]"
                />
              );
            })}
          </div>
        )}

        {/* Continuous framer-motion steam & smoke particles adapting to cooking phase and cookware */}
        <CookingSteamParticles
          active={isOpen}
          variant={
            (method === 'pot' || method === 'rice' || method === 'dessert_cream' || method === 'paella'
              ? 'steam'
              : method === 'pizza' || method === 'pastry' || method === 'empanada' || method === 'empanada_grande'
              ? 'smoke'
              : method === 'sandwich' || method === 'prep_chop'
              ? 'subtle'
              : 'mixed') as SteamParticleVariant
          }
          phase={phase}
          originY={
            method === 'pot' || method === 'rice' || method === 'garlic_soup'
              ? -24
              : method === 'pizza' || method === 'pastry' || method === 'empanada' || method === 'empanada_grande'
              ? -14
              : method === 'omelette'
              ? -4
              : 6
          }
          spreadX={method === 'paella' || method === 'platter' || method === 'empanada_grande' ? 1.15 : 1}
          reducedMotion={prefersReducedMotion}
          className="z-[29]"
        />

        {/* Swirling comic steam puffs during Act 2 (Skillet / Pot / Platter / Paella / Omelette / Dessert Cream / Rice / Garlic Soup) */}
        {!prefersReducedMotion &&
          phase === 'toss' &&
          method !== 'sandwich' &&
          method !== 'pizza' &&
          method !== 'croquetas' &&
          method !== 'prep_chop' &&
          method !== 'empanada' &&
          method !== 'empanada_grande' &&
          STEAM_PUFFS.map((puff) => (
            <motion.div
              key={`steam-${method}-${puff.id}-${tossCount}`}
              aria-hidden="true"
              initial={{ y: 8, x: puff.x * 0.65, opacity: 0.85, scale: 0.45 }}
              animate={{ y: -110, x: puff.x * 1.3, opacity: 0, scale: 1.45 }}
              transition={{ duration: 0.62, delay: puff.delay, ease: 'easeOut' }}
              style={{
                width: puff.size,
                height: puff.size,
                background:
                  'radial-gradient(circle, rgba(255,251,235,0.72) 0%, rgba(255,251,235,0.28) 48%, transparent 74%)',
              }}
              className="pointer-events-none absolute top-[118px] rounded-full z-30"
            />
          ))}

        {/* Horizontal steam jets blasting from lid/cloche rim on slam */}
        {showCoverSteamJets && (
          <>
            {[-1, 1].map((dir) => (
              <motion.div
                key={`jet-${method}-${dir}`}
                aria-hidden="true"
                initial={{
                  x: dir * 48,
                  y: method === 'pot' || method === 'rice' || method === 'garlic_soup' ? -24 : 14,
                  scaleX: 0.4,
                  scaleY: 0.6,
                  opacity: 0.9,
                }}
                animate={{
                  x: dir * 118,
                  y: method === 'pot' || method === 'rice' || method === 'garlic_soup' ? -34 : 4,
                  scaleX: 1.5,
                  scaleY: 1.15,
                  opacity: 0,
                }}
                transition={{ duration: 0.36, delay: 0.12, ease: 'easeOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse, rgba(255,251,235,0.78) 0%, rgba(255,251,235,0.25) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute w-16 h-8 rounded-full z-30"
              />
            ))}
          </>
        )}

        {/* Crisp horizontal air/crumb jets when top bread presses the sandwich */}
        {showSandwichPressPuffs && (
          <>
            {[-1, 1].map((dir) => (
              <motion.div
                key={`crumb-jet-${dir}`}
                aria-hidden="true"
                initial={{ x: dir * 46, y: 4, scaleX: 0.4, scaleY: 0.5, opacity: 0.85 }}
                animate={{ x: dir * 112, y: -2, scaleX: 1.4, scaleY: 1.0, opacity: 0 }}
                transition={{ duration: 0.34, delay: 0.16, ease: 'easeOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse, rgba(253,230,138,0.75) 0%, rgba(253,230,138,0.22) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute w-14 h-6 rounded-full z-30"
              />
            ))}
          </>
        )}

        {/* Horizontal steam puffs when dish lands on the ceramic plate */}
        {showOmelettePlatePuffs && (
          <>
            {[-1, 1].map((dir) => (
              <motion.div
                key={`plate-jet-${method}-${dir}`}
                aria-hidden="true"
                initial={{ x: dir * 44, y: 12, scaleX: 0.4, scaleY: 0.55, opacity: 0.85 }}
                animate={{ x: dir * 110, y: 2, scaleX: 1.45, scaleY: 1.05, opacity: 0 }}
                transition={{ duration: 0.36, delay: 0.22, ease: 'easeOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse, rgba(255,251,235,0.78) 0%, rgba(255,251,235,0.24) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute w-14 h-7 rounded-full z-30"
              />
            ))}
          </>
        )}

        {/* Horizontal steam jets when baked pizza slides out of stone oven */}
        {showPizzaOutPuffs && (
          <>
            {[-1, 1].map((dir) => (
              <motion.div
                key={`pizza-jet-${dir}`}
                aria-hidden="true"
                initial={{ x: dir * 46, y: 16, scaleX: 0.4, scaleY: 0.55, opacity: 0.85 }}
                animate={{ x: dir * 116, y: 4, scaleX: 1.5, scaleY: 1.1, opacity: 0 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse, rgba(253,230,138,0.78) 0%, rgba(253,230,138,0.24) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute w-16 h-7 rounded-full z-30"
              />
            ))}
          </>
        )}

        {/* ================================================================= */}
        {/* ELLIPTICAL CONTACT SHADOWS BENEATH FALLING / TOSSED INGREDIENTS   */}
        {/* ================================================================= */}
        {!prefersReducedMotion &&
          ((method === 'skillet' && (phase === 'drop' || phase === 'toss')) ||
            (method === 'pot' && phase === 'drop') ||
            ((method === 'platter' || method === 'paella') && phase === 'drop') ||
            (method === 'omelette' && phase === 'drop') ||
            (method === 'pizza' && phase === 'drop') ||
            (method === 'croquetas' && phase === 'drop') ||
            (method === 'pastry' && phase === 'drop') ||
            (method === 'dessert_cream' && phase === 'drop') ||
            (method === 'prep_chop' && phase === 'drop') ||
            (method === 'rice' && phase === 'drop') ||
            (method === 'garlic_soup' && phase === 'drop') ||
            (method === 'empanada' && phase === 'drop') ||
            (method === 'empanada_grande' && phase === 'drop') ||
            (method === 'sandwich' && phase === 'toss')) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[23]">
              {ingredients.slice(0, 3).map((ing, idx) => {
                if (method === 'sandwich') {
                  const target = sandwichSlotOffsets[idx] ?? { x: 0, y: 12 };
                  const startX = (idx - 1) * 64;
                  return (
                    <motion.div
                      key={`sw-shadow-${ing.id}-${idx}`}
                      aria-hidden="true"
                      initial={{ x: startX, y: target.y + 18, scaleX: 0.35, scaleY: 0.35, opacity: 0 }}
                      animate={{
                        x: [startX, target.x * 1.05, target.x],
                        y: target.y + 18,
                        scaleX: [0.35, 0.8, 1.0],
                        scaleY: [0.35, 0.8, 0.9],
                        opacity: [0, 0.45, 0.65],
                      }}
                      transition={{
                        duration: 0.36,
                        delay: 0.08 + idx * 0.24,
                        times: [0, 0.6, 1],
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(12,4,1,0.82) 0%, rgba(12,4,1,0.4) 55%, transparent 78%)',
                      }}
                      className="absolute w-11 h-4 rounded-full"
                    />
                  );
                }

                if (method === 'platter' || method === 'paella' || method === 'pizza' || method === 'empanada_grande') {
                  const target =
                    method === 'pizza'
                      ? pizzaSlotOffsets[idx] ?? { x: -16, y: 12 }
                      : platterSlotOffsets[idx] ?? { x: 0, y: 8 };
                  const startX = method === 'pizza' ? (idx - 1) * 58 - 14 : (idx - 1) * 76;
                  return (
                    <motion.div
                      key={`${method}-shadow-${ing.id}-${idx}`}
                      aria-hidden="true"
                      initial={{ x: startX, y: target.y + 16, scaleX: 0.35, scaleY: 0.35, opacity: 0 }}
                      animate={{
                        x: [startX, target.x * 1.05, target.x],
                        y: target.y + 16,
                        scaleX: [0.35, 0.78, 1.0],
                        scaleY: [0.35, 0.78, 0.9],
                        opacity: [0, 0.42, 0.62],
                      }}
                      transition={{
                        duration: 0.42,
                        delay: 0.14 + idx * 0.17,
                        times: [0, 0.5, 1],
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(12,4,1,0.82) 0%, rgba(12,4,1,0.4) 55%, transparent 78%)',
                      }}
                      className="absolute w-11 h-4 rounded-full"
                    />
                  );
                }

                const spreadX =
                  (idx - centerIndex) * (method === 'omelette' || method === 'croquetas' ? 24 : 32);
                const surfaceY =
                  method === 'pot' || method === 'rice' || method === 'garlic_soup'
                    ? -6
                    : method === 'omelette' || method === 'croquetas'
                    ? -2
                    : 16;

                if (phase === 'drop') {
                  const startX =
                    (idx - centerIndex) * (method === 'omelette' || method === 'croquetas' ? 62 : 76);
                  const dropDelay =
                    method === 'omelette' || method === 'croquetas'
                      ? 0.1 + idx * 0.145
                      : 0.14 + idx * 0.17;
                  const dropDuration = method === 'omelette' || method === 'croquetas' ? 0.34 : 0.42;
                  return (
                    <motion.div
                      key={`drop-shadow-${method}-${ing.id}-${idx}`}
                      aria-hidden="true"
                      initial={{ x: startX, y: surfaceY, scaleX: 0.35, scaleY: 0.35, opacity: 0 }}
                      animate={{
                        x: [startX, spreadX * 1.1, spreadX * 0.72, spreadX * 0.62],
                        y: surfaceY,
                        scaleX: [0.35, 0.72, 1.05, 0.75],
                        scaleY: [0.35, 0.72, 0.95, 0.7],
                        opacity: [0, 0.42, 0.72, 0],
                      }}
                      transition={{
                        duration: dropDuration,
                        delay: dropDelay,
                        times: [0, 0.45, 0.82, 1],
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(12,4,1,0.82) 0%, rgba(12,4,1,0.4) 55%, transparent 78%)',
                      }}
                      className="absolute w-11 h-4 rounded-full"
                    />
                  );
                }

                return (
                  <motion.div
                    key={`toss-shadow-${tossCount}-${ing.id}-${idx}`}
                    aria-hidden="true"
                    initial={{ x: spreadX * 0.6, y: 18, scaleX: 0.9, scaleY: 0.9, opacity: 0.55 }}
                    animate={{
                      x: [spreadX * 0.6, spreadX * 1.45, spreadX * 0.55],
                      y: [18, 14, 18],
                      scaleX: [0.9, 0.42, 0.95],
                      scaleY: [0.9, 0.42, 0.95],
                      opacity: [0.55, 0.2, 0.65],
                    }}
                    transition={{
                      duration: 0.44,
                      delay: idx * 0.035,
                      times: [0, 0.48, 1],
                      ease: [0.25, 0.85, 0.45, 1],
                    }}
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(12,4,1,0.78) 0%, rgba(12,4,1,0.36) 55%, transparent 78%)',
                    }}
                    className="absolute w-10 h-3.5 rounded-full"
                  />
                );
              })}
            </div>
          )}

        {/* ================================================================= */}
        {/* METHOD 1: SKILLET (SARTÉN + SALTEADO + CAMPANA)                   */}
        {/* ================================================================= */}
        {method === 'skillet' && (
          <>
            {/* 3 Slotted Ingredients: Arc Drop -> High Parabolic Tosses */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
              {!prefersReducedMotion &&
                ingredients.slice(0, 3).map((ing, idx) => {
                  const spreadX = (idx - centerIndex) * 32;

                  if (phase === 'drop') {
                    const startX = (idx - centerIndex) * 76;
                    return (
                      <motion.div
                        key={`sk-drop-${ing.id}-${idx}`}
                        initial={{ y: -175, x: startX, scale: 1.18, opacity: 0, rotate: -22 }}
                        animate={{
                          y: [-175, -45, 8, 2],
                          x: [startX, spreadX * 1.1, spreadX * 0.72, spreadX * 0.62],
                          scale: [1.18, 1.05, 0.88, 0.72],
                          opacity: [0, 1, 1, 0],
                          rotate: [-22, -6, 12, 0],
                        }}
                        transition={{
                          duration: 0.42,
                          delay: 0.14 + idx * 0.17,
                          times: [0, 0.45, 0.82, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[52px] h-[52px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                      >
                        <div aria-hidden="true" style={{ background: 'radial-gradient(circle, rgba(253,224,71,0.34) 0%, transparent 70%)' }} className="absolute -inset-1 rounded-full" />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-12 h-12" />
                      </motion.div>
                    );
                  }

                  if (phase === 'toss') {
                    const peakY = tossCount === 2 ? -136 - (idx === 1 ? 18 : 0) : -114 - (idx === 1 ? 16 : 0);
                    return (
                      <motion.div
                        key={`sk-toss-${tossCount}-${ing.id}-${idx}`}
                        initial={{ y: 8, x: spreadX * 0.6, scale: 0.82, opacity: 0.95, rotate: 0 }}
                        animate={{
                          y: [8, peakY, 10],
                          x: [spreadX * 0.6, spreadX * 1.45, spreadX * 0.55],
                          scale: [0.82, 1.2, 0.78],
                          opacity: [0.95, 1, 0.88],
                          rotate: [0, idx % 2 === 0 ? 200 : -200, idx % 2 === 0 ? 360 : -360],
                        }}
                        transition={{
                          duration: 0.44,
                          delay: idx * 0.035,
                          times: [0, 0.48, 1],
                          ease: [0.25, 0.85, 0.45, 1],
                        }}
                        className="absolute w-12 h-12 flex items-center justify-center drop-shadow-[0_8px_14px_rgba(0,0,0,0.9)]"
                      >
                        <div aria-hidden="true" className="absolute -inset-1 rounded-full bg-[#fb923c]/45 blur-[6px]" />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-11 h-11" />
                      </motion.div>
                    );
                  }

                  return null;
                })}
            </div>

            {/* Cast-Iron Skillet */}
            <motion.div
              key={
                phase === 'toss' ? `pan-toss-${tossCount}` : phase === 'drop' ? `pan-drop-${impactPulse}` : 'pan-steady'
              }
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? {
                        y: [5, -1, 0],
                        scaleX: [1.04, 1],
                        scaleY: [0.95, 1],
                        rotate: [impactPulse === 1 ? -2 : impactPulse === 3 ? 2 : 0, 0],
                      }
                    : { y: [18, -3, 0], scaleY: [0.93, 1.03, 1], rotate: 0 }
                  : phase === 'toss'
                  ? {
                      y: [0, 8, -38, 6, 0],
                      rotate: [0, 5, -17, 3, 0],
                      scaleX: [1, 1.04, 0.97, 1.05, 1],
                      scaleY: [1, 0.95, 1.04, 0.94, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 5, 0], scaleX: [1, 1.04, 1], scaleY: [1, 0.95, 1], rotate: 0 }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={
                phase === 'toss'
                  ? { duration: 0.45, times: [0, 0.18, 0.46, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                  : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
              }
              className="relative z-20 w-[252px] h-[252px] flex items-center justify-center"
            >
              <img
                src={skilletSrc}
                alt="Sartén del fogón"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-x-[39px] translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Ornate Silver & Gold Crown Cloche */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -175, scaleX: 0.94, scaleY: 1.08 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-175, -12, -20, -14, -22, -14],
                        rotate: [0, -2.5, 3, -3.5, 2.5, -1.5],
                        scaleX: [0.94, 1.09, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.08, 0.9, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-14, -108, -158],
                        rotate: [0, -10, -18],
                        scale: [1, 1.06, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[178px] h-[178px] flex items-center justify-center"
              >
                <img
                  src={clocheSrc}
                  alt="Campana real"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain translate-x-[1px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.95)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 2: POT (OLLA DE COBRE + CUCHARÓN + TAPA DE COBRE)          */}
        {/* ================================================================= */}
        {method === 'pot' && (
          <>
            {/* 3 Ingredients splash down into simmering pot broth */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
              {!prefersReducedMotion &&
                ingredients.slice(0, 3).map((ing, idx) => {
                  const spreadX = (idx - 1) * 30;
                  if (phase === 'drop') {
                    const startX = (idx - 1) * 74;
                    return (
                      <motion.div
                        key={`pot-drop-${ing.id}-${idx}`}
                        initial={{ y: -175, x: startX, scale: 1.18, opacity: 0, rotate: -18 }}
                        animate={{
                          y: [-175, -56, -12, -2],
                          x: [startX, spreadX * 1.05, spreadX * 0.75, spreadX * 0.55],
                          scale: [1.18, 1.02, 0.86, 0.65],
                          opacity: [0, 1, 1, 0],
                          rotate: [-18, -4, 10, 0],
                        }}
                        transition={{
                          duration: 0.42,
                          delay: 0.14 + idx * 0.17,
                          times: [0, 0.45, 0.82, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[50px] h-[50px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                      >
                        <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[#fb923c]/35 blur-[5px]" />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-11 h-11" />
                      </motion.div>
                    );
                  }

                  // Brief swirling bob inside the broth while wooden ladle stirs
                  if (phase === 'toss') {
                    const swirlX = (idx - 1) * 28;
                    return (
                      <motion.div
                        key={`pot-swirl-${tossCount}-${ing.id}-${idx}`}
                        initial={{ x: swirlX, y: -18, scale: 0.72, opacity: 0.85 }}
                        animate={{
                          x: [swirlX, -swirlX * 0.9, swirlX * 0.85],
                          y: [-18, -28, -16],
                          scale: [0.72, 0.85, 0.72],
                          opacity: [0.85, 0.95, 0.65],
                          rotate: [0, idx % 2 === 0 ? 40 : -40, 0],
                        }}
                        transition={{ duration: 0.5, delay: idx * 0.04, ease: 'easeInOut' }}
                        className="absolute w-10 h-10 flex items-center justify-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
                      >
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-9 h-9" />
                      </motion.div>
                    );
                  }

                  return null;
                })}
            </div>

            {/* Copper & Cast-Iron Stew Pot */}
            <motion.div
              key={phase === 'drop' ? `pot-drop-${impactPulse}` : phase === 'toss' ? `pot-toss-${tossCount}` : 'pot-steady'}
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? { y: [4, -1, 0], scaleX: [1.03, 1], scaleY: [0.96, 1] }
                    : { y: [18, -3, 0], scaleY: [0.94, 1.02, 1] }
                  : phase === 'toss'
                  ? {
                      y: [0, 3, -2, 2, 0],
                      rotate: [-1.5, 2, -2, 1.5, 0],
                      scaleX: [1, 1.02, 0.99, 1.02, 1],
                      scaleY: [1, 0.98, 1.02, 0.98, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 5, 0], scaleX: [1, 1.04, 1], scaleY: [1, 0.95, 1] }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: phase === 'toss' ? 0.48 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[238px] h-[238px] flex items-center justify-center"
            >
              <img
                src={potSrc}
                alt="Olla del fogón"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Wooden Ladle Stirring Inside the Pot Mouth during Act 2 */}
            {!prefersReducedMotion && phase === 'toss' && (
              <motion.div
                initial={{ opacity: 0, x: 74, y: -96, rotate: -95 }}
                animate={{
                  opacity: [0, 1, 1, 1, 0.95],
                  x: [44, -18, 28, -22, 34],
                  y: [-58, -42, -54, -40, -64],
                  rotate: [-108, -124, -100, -122, -106],
                }}
                transition={{ duration: 0.98, times: [0, 0.22, 0.5, 0.78, 1], ease: 'easeInOut' }}
                className="pointer-events-none absolute z-[28] w-[144px] h-[144px] flex items-center justify-center"
              >
                <img
                  src={ladleSrc}
                  alt="Cucharón de madera"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}

            {/* Hammered Copper & Cast-Iron Pot Lid */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -178, scaleX: 0.95, scaleY: 1.06 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-178, -32, -40, -33, -41, -34],
                        rotate: [0, -2.5, 3, -3.5, 2.5, -1.2],
                        scaleX: [0.95, 1.07, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.06, 0.92, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-34, -120, -172],
                        rotate: [0, -12, -20],
                        scale: [1, 1.05, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[174px] h-[174px] flex items-center justify-center"
              >
                <img
                  src={potLidSrc}
                  alt="Tapa de olla"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.92)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 3: PLATTER (FUENTE DE COBRE + HORNEADO + CAMPANA)          */}
        {/* ================================================================= */}
        {method === 'platter' && (
          <>
            {/* 3 Ingredients settle neatly side-by-side inside the copper platter */}
            {(phase === 'drop' || phase === 'toss') && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                {!prefersReducedMotion &&
                  ingredients.slice(0, 3).map((ing, idx) => {
                    const target = platterSlotOffsets[idx] ?? { x: 0, y: 8 };
                    const startX = (idx - 1) * 76;

                    if (phase === 'drop') {
                      return (
                        <motion.div
                          key={`pl-drop-${ing.id}-${idx}`}
                          initial={{ y: -175, x: startX, scale: 1.16, opacity: 0, rotate: -16 }}
                          animate={{
                            y: [-175, -36, target.y + 4, target.y],
                            x: [startX, target.x * 1.05, target.x],
                            scale: [1.16, 1.0, 0.82, 0.88],
                            opacity: [0, 1, 1, 1],
                            rotate: [-16, -4, 6, 0],
                          }}
                          transition={{
                            duration: 0.42,
                            delay: 0.14 + idx * 0.17,
                            times: [0, 0.48, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                        >
                          <div aria-hidden="true" style={{ background: 'radial-gradient(circle, rgba(253,224,71,0.3) 0%, transparent 70%)' }} className="absolute -inset-1 rounded-full" />
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    }

                    // Gentle sizzling roast bounce while resting in the platter
                    return (
                      <motion.div
                        key={`pl-roast-${tossCount}-${ing.id}-${idx}`}
                        initial={{ x: target.x, y: target.y, scale: 0.88, opacity: 1 }}
                        animate={{
                          x: target.x,
                          y: [target.y, target.y - 16, target.y],
                          scale: [0.88, 1.02, 0.9],
                          rotate: [0, idx === 0 ? -8 : idx === 2 ? 8 : 0, 0],
                        }}
                        transition={{
                          duration: 0.42,
                          delay: idx * 0.05,
                          times: [0, 0.48, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]"
                      >
                        <div aria-hidden="true" className="absolute -inset-1 rounded-full bg-[#fbbf24]/45 blur-[6px]" />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                      </motion.div>
                    );
                  })}
              </div>
            )}

            {/* Hammered Copper Roasting Platter */}
            <motion.div
              key={phase === 'drop' ? `pl-drop-${impactPulse}` : phase === 'toss' ? `pl-toss-${tossCount}` : 'pl-steady'}
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? { y: [4, -1, 0], scaleX: [1.03, 1], scaleY: [0.96, 1] }
                    : { y: [18, -3, 0], scaleY: [0.94, 1.02, 1] }
                  : phase === 'toss'
                  ? {
                      y: [0, -12, 2, 0],
                      rotate: [0, tossCount === 1 ? -3.5 : 3.5, 0],
                      scaleX: [1, 1.03, 1],
                      scaleY: [1, 0.97, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 5, 0], scaleX: [1, 1.04, 1], scaleY: [1, 0.95, 1] }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: phase === 'toss' ? 0.44 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[254px] h-[254px] flex items-center justify-center"
            >
              <img
                src={platterSrc}
                alt="Fuente de cobre"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Ornate Silver & Gold Crown Cloche sealing the Platter */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -175, scaleX: 0.94, scaleY: 1.08 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-175, -10, -18, -12, -20, -12],
                        rotate: [0, -2.5, 3, -3.5, 2.5, -1.5],
                        scaleX: [0.94, 1.09, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.08, 0.9, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-12, -108, -158],
                        rotate: [0, -10, -18],
                        scale: [1, 1.06, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[186px] h-[186px] flex items-center justify-center"
              >
                <img
                  src={clocheSrc}
                  alt="Campana real"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.95)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 4: SANDWICH (CORTAR PAN CON CUCHILLO Y RELLENARLO)         */}
        {/* ================================================================= */}
        {method === 'sandwich' && (
          <>
            {/* Bottom Rustic Bread Half */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? { y: 18, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? {
                      y: breadSplit ? 28 : 16,
                      scaleX: sliceSlash && !breadSplit ? [1, 1.05, 1] : 1,
                      scaleY: sliceSlash && !breadSplit ? [1, 0.94, 1] : 1,
                      opacity: 1,
                    }
                  : phase === 'toss'
                  ? { y: 28, scale: 1, opacity: 1 }
                  : phase === 'cloche'
                  ? { y: [28, 32, 26], scaleX: [1, 1.04, 1], scaleY: [1, 0.95, 1], opacity: 1 }
                  : { y: 24, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute z-20 w-[214px] h-[214px] flex items-center justify-center"
            >
              <img
                src={breadSrc}
                alt="Base del pan rústico"
                referrerPolicy="no-referrer"
                draggable={false}
                style={{ clipPath: 'inset(49% 0 0 0)' }}
                className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* 3 Stacked Sandwich Fillings inside the Open Bread */}
            {(phase === 'toss' || phase === 'cloche' || phase === 'burst') && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[25]">
                {!prefersReducedMotion &&
                  ingredients.slice(0, 3).map((ing, idx) => {
                    const target = sandwichSlotOffsets[idx] ?? { x: 0, y: 10 };
                    const startX = (idx - 1) * 64;

                    if (phase === 'toss') {
                      return (
                        <motion.div
                          key={`sw-fill-${ing.id}-${idx}`}
                          initial={{ y: -150, x: startX, scale: 1.15, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-150, target.y - 12, target.y + 4, target.y],
                            x: [startX, target.x * 1.05, target.x],
                            scale: [1.15, 0.96, 0.88, 0.92],
                            opacity: [0, 1, 1, 1],
                            rotate: [-18, -4, 4, 0],
                          }}
                          transition={{
                            duration: 0.36,
                            delay: 0.08 + idx * 0.24,
                            times: [0, 0.55, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                        >
                          <div aria-hidden="true" style={{ background: 'radial-gradient(circle, rgba(253,224,71,0.3) 0%, transparent 70%)' }} className="absolute -inset-1 rounded-full" />
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    }

                    // Compressed inside the closed sandwich during press & faded in burst
                    return (
                      <motion.div
                        key={`sw-pressed-${ing.id}-${idx}`}
                        initial={{ x: target.x, y: target.y, scale: 0.92, opacity: 1 }}
                        animate={
                          phase === 'cloche'
                            ? { x: target.x, y: [target.y, target.y + 10, target.y + 6], scale: [0.92, 0.88, 0.88], opacity: 1 }
                            : { x: target.x, y: target.y + 8, scale: 0.82, opacity: 0.28 }
                        }
                        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
                      >
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                      </motion.div>
                    );
                  })}
              </div>
            )}

            {/* Top Rustic Bread Half (Splits up on cut, hovers while filling, presses down!) */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? { y: 18, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? breadSplit
                    ? { y: -64, rotate: -6, scale: 1, opacity: 1 }
                    : {
                        y: 16,
                        rotate: 0,
                        scaleX: sliceSlash ? [1, 1.05, 1] : 1,
                        scaleY: sliceSlash ? [1, 0.94, 1] : 1,
                        opacity: 1,
                      }
                  : phase === 'toss'
                  ? {
                      y: [-64, -76, -68],
                      rotate: [-6, -4, -6],
                      scale: 1,
                      opacity: 1,
                    }
                  : phase === 'cloche'
                  ? {
                      y: [-68, 10, 4, 8],
                      rotate: [-6, 1.5, 0, 0],
                      scaleX: [1, 1.06, 0.99, 1],
                      scaleY: [1, 0.93, 1.01, 1],
                      opacity: 1,
                    }
                  : { y: 10, rotate: 0, scale: 0.92, opacity: 0.32 }
              }
              transition={
                phase === 'toss'
                  ? { duration: 0.95, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }
                  : { duration: phase === 'cloche' ? 0.34 : 0.28, ease: [0.22, 1, 0.36, 1] }
              }
              className="pointer-events-none absolute z-[27] w-[214px] h-[214px] flex items-center justify-center"
            >
              <img
                src={breadSrc}
                alt="Mitad superior del pan"
                referrerPolicy="no-referrer"
                draggable={false}
                style={{ clipPath: 'inset(0 0 49% 0)' }}
                className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Crisp Comic Slash Gleam Line when Knife Cuts the Bread */}
            {!prefersReducedMotion && phase === 'drop' && sliceSlash && !breadSplit && (
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0.1, opacity: 1 }}
                animate={{ scaleX: [0.1, 1.25, 1.4], opacity: [1, 1, 0] }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className="pointer-events-none absolute z-[32] w-[210px] h-[5px] rounded-full bg-gradient-to-r from-transparent via-[#fffbeb] to-transparent shadow-[0_0_16px_rgba(253,224,71,0.95)] translate-y-[16px]"
              />
            )}

            {/* Chef Knife sweeping across the bread loaf during Act 1 */}
            {!prefersReducedMotion && phase === 'drop' && (
              <motion.div
                initial={{ opacity: 0, x: 112, y: -36, rotate: -18 }}
                animate={
                  breadSplit
                    ? { opacity: 0, x: 126, y: -64, rotate: -12 }
                    : {
                        opacity: [0, 1, 1, 1],
                        x: [112, 42, -52, 56],
                        y: [-36, 8, 2, -10],
                        rotate: [-18, -32, -36, -24],
                      }
                }
                transition={{ duration: breadSplit ? 0.22 : 0.44, times: breadSplit ? undefined : [0, 0.25, 0.65, 1], ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute z-[34] w-[154px] h-[154px] flex items-center justify-center"
              >
                <img
                  src={knifeSrc}
                  alt="Cuchillo de cocina"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.9)]"
                />
              </motion.div>
            )}

          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 5: PAELLA (PAELLERA VALENCIANA + SOFRITO + CAMPANA)        */}
        {/* ================================================================= */}
        {method === 'paella' && (
          <>
            {/* 3 Ingredients drop across the wide saffron rice paellera */}
            {(phase === 'drop' || phase === 'toss') && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                {!prefersReducedMotion &&
                  ingredients.slice(0, 3).map((ing, idx) => {
                    const target = platterSlotOffsets[idx] ?? { x: 0, y: 8 };
                    const startX = (idx - 1) * 76;

                    if (phase === 'drop') {
                      return (
                        <motion.div
                          key={`pa-drop-${ing.id}-${idx}`}
                          initial={{ y: -175, x: startX, scale: 1.16, opacity: 0, rotate: -16 }}
                          animate={{
                            y: [-175, -36, target.y + 4, target.y],
                            x: [startX, target.x * 1.05, target.x],
                            scale: [1.16, 1.0, 0.82, 0.88],
                            opacity: [0, 1, 1, 1],
                            rotate: [-16, -4, 6, 0],
                          }}
                          transition={{
                            duration: 0.42,
                            delay: 0.14 + idx * 0.17,
                            times: [0, 0.48, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                        >
                          <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[#f59e0b]/35 blur-[4px]" />
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    }

                    // Settle into saffron rice while wooden spoon distributes sofrito
                    return (
                      <motion.div
                        key={`pa-stir-${tossCount}-${ing.id}-${idx}`}
                        initial={{ x: target.x, y: target.y, scale: 0.88, opacity: 1 }}
                        animate={{
                          x: [target.x, target.x * 0.78, target.x],
                          y: [target.y, target.y - 10, target.y + 2],
                          scale: [0.88, 0.96, 0.74],
                          opacity: [1, 0.95, 0.35],
                        }}
                        transition={{ duration: 0.46, delay: idx * 0.04, ease: 'easeInOut' }}
                        className="absolute w-[46px] h-[46px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                      >
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-9 h-9" />
                      </motion.div>
                    );
                  })}
              </div>
            )}

            {/* Wide Valencian Steel Paella Pan (Paellera) */}
            <motion.div
              key={phase === 'drop' ? `pa-drop-${impactPulse}` : phase === 'toss' ? `pa-toss-${tossCount}` : 'pa-steady'}
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? { y: [4, -1, 0], scaleX: [1.03, 1], scaleY: [0.96, 1] }
                    : { y: [18, -3, 0], scaleY: [0.94, 1.02, 1] }
                  : phase === 'toss'
                  ? {
                      y: [0, -6, 2, 0],
                      rotate: [0, tossCount === 1 ? -2.5 : 2.5, 0],
                      scaleX: [1, 1.03, 1],
                      scaleY: [1, 0.97, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 5, 0], scaleX: [1, 1.04, 1], scaleY: [1, 0.95, 1] }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: phase === 'toss' ? 0.44 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[264px] h-[264px] flex items-center justify-center"
            >
              <img
                src={paellaSrc}
                alt="Paellera valenciana"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Wooden Spoon Spreading Saffron Rice during Act 2 */}
            {!prefersReducedMotion && phase === 'toss' && (
              <motion.div
                initial={{ opacity: 0, x: 74, y: -88, rotate: -95 }}
                animate={{
                  opacity: [0, 1, 1, 1, 0.95],
                  x: [48, -28, 30, -24, 42],
                  y: [-46, -34, -44, -32, -52],
                  rotate: [-108, -124, -100, -122, -106],
                }}
                transition={{ duration: 0.98, times: [0, 0.22, 0.5, 0.78, 1], ease: 'easeInOut' }}
                className="pointer-events-none absolute z-[28] w-[138px] h-[138px] flex items-center justify-center"
              >
                <img
                  src={ladleSrc}
                  alt="Cuchara de madera"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}

            {/* Silver Cloche Resting & Sealing the Paella Aroma */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -175, scaleX: 0.94, scaleY: 1.08 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-175, -10, -18, -12, -20, -12],
                        rotate: [0, -2.5, 3, -3.5, 2.5, -1.5],
                        scaleX: [0.94, 1.09, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.08, 0.9, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-12, -108, -158],
                        rotate: [0, -10, -18],
                        scale: [1, 1.06, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[186px] h-[186px] flex items-center justify-center"
              >
                <img
                  src={clocheSrc}
                  alt="Campana real"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.95)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 6: OMELETTE / TORTILLA (BATIR -> SARTÉN -> VUELTA -> PLATO) */}
        {/* ================================================================= */}
        {method === 'omelette' && (
          <>
            {/* ACT 1: Ingredients splash into Mixing Bowl + Balloon Whisk beats eggs */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const spreadX = (idx - 1) * 24;
                      const startX = (idx - 1) * 62;
                      return (
                        <motion.div
                          key={`om-drop-${ing.id}-${idx}`}
                          initial={{ y: -165, x: startX, scale: 1.14, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-165, -48, -10, 0],
                            x: [startX, spreadX * 1.05, spreadX * 0.72, spreadX * 0.5],
                            scale: [1.14, 1.0, 0.82, 0.55],
                            opacity: [0, 1, 1, 0],
                            rotate: [-18, -4, 10, 0],
                          }}
                          transition={{
                            duration: 0.34,
                            delay: 0.1 + idx * 0.145,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[#facc15]/40 blur-[5px]" />
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                {/* Rustic Mixing Bowl with Beaten Eggs */}
                <motion.div
                  key={`bowl-${impactPulse}-${whisking ? 'w' : 'i'}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    whisking
                      ? {
                          scale: 1,
                          y: [0, 2, -1, 2, 0],
                          rotate: [-2, 2.5, -2.5, 2, 0],
                          opacity: 1,
                        }
                      : impactPulse > 0
                      ? { scaleX: [1.04, 1], scaleY: [0.95, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: whisking ? 0.36 : 0.24, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                  className="relative z-20 w-[212px] h-[212px] flex items-center justify-center"
                >
                  <img
                    src={bowlSrc}
                    alt="Cuenco con huevos batidos"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* Balloon Whisk rapidly whipping the eggs & ingredients */}
                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 56, y: -96, rotate: -102 }}
                    animate={{
                      opacity: [0, 1, 1, 1, 1],
                      x: [14, -22, 22, -20, 18],
                      y: [-48, -36, -46, -34, -48],
                      rotate: [-104, -128, -100, -126, -106],
                    }}
                    transition={{ duration: 0.42, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[138px] h-[138px] flex items-center justify-center"
                  >
                    <img
                      src={whiskSrc}
                      alt="Batidor de varillas"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                )}

              </>
            )}

            {/* ACT 2: Skillet catches mixture & flips the Tortilla Disc high in the air ("¡Dar Vuelta!") */}
            {phase === 'toss' && (
              <>
                {/* Elliptical shadow on skillet surface beneath flipping tortilla */}
                {!prefersReducedMotion && omeletteFlipped && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ scaleX: 1, scaleY: 0.95, opacity: 0.6 }}
                    animate={{
                      scaleX: [1, 0.45, 1.05],
                      scaleY: [0.95, 0.45, 0.95],
                      opacity: [0.6, 0.22, 0.65],
                    }}
                    transition={{ duration: 0.44, times: [0, 0.48, 1], ease: [0.25, 0.85, 0.45, 1] }}
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(12,4,1,0.82) 0%, rgba(12,4,1,0.38) 55%, transparent 78%)',
                    }}
                    className="pointer-events-none absolute w-[108px] h-[36px] translate-y-[12px] rounded-full blur-[2px] z-[23]"
                  />
                )}

                {/* Skillet */}
                <motion.div
                  key={omeletteFlipped ? 'om-pan-flip' : 'om-pan-pour'}
                  initial={!omeletteFlipped ? { x: -48, opacity: 0, scale: 0.92 } : undefined}
                  animate={
                    prefersReducedMotion
                      ? { x: 0, y: 6, opacity: 1 }
                      : omeletteFlipped
                      ? {
                          x: 0,
                          y: [0, 8, -32, 5, 0],
                          rotate: [0, 6, -16, 3, 0],
                          scaleX: [1, 1.04, 0.97, 1.04, 1],
                          scaleY: [1, 0.95, 1.04, 0.95, 1],
                          opacity: 1,
                        }
                      : { x: 0, y: [8, 0], opacity: 1, scale: 1 }
                  }
                  transition={{
                    duration: omeletteFlipped ? 0.46 : 0.28,
                    times: omeletteFlipped ? [0, 0.18, 0.45, 0.82, 1] : undefined,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative z-20 w-[252px] h-[252px] flex items-center justify-center"
                >
                  <img
                    src={skilletSrc}
                    alt="Sartén de la tortilla"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-x-[39px] translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* Golden Tortilla Disc pouring into pan and flipping 360 in midair */}
                <motion.div
                  key={omeletteFlipped ? 'om-disc-flip' : 'om-disc-settle'}
                  initial={!omeletteFlipped ? { y: -56, scale: 0.65, opacity: 0 } : { y: -2, scale: 1, rotate: 0, scaleY: 1 }}
                  animate={
                    prefersReducedMotion
                      ? { y: -2, scale: 1, opacity: 1 }
                      : omeletteFlipped
                      ? {
                          y: [-2, -138, -2],
                          scale: [1, 1.18, 1],
                          scaleY: [1, 0.28, 1, 0.32, 1],
                          rotate: [0, 180, 360],
                          opacity: 1,
                        }
                      : { y: [-56, 2, -2], scale: [0.65, 1.04, 1], opacity: [0, 1, 1] }
                  }
                  transition={{
                    duration: omeletteFlipped ? 0.44 : 0.34,
                    times: omeletteFlipped ? [0, 0.48, 1] : undefined,
                    ease: [0.25, 0.85, 0.45, 1],
                  }}
                  className="pointer-events-none absolute z-[27] w-[124px] h-[124px] flex items-center justify-center"
                >
                  <img
                    src={tortillaSrc}
                    alt="Tortilla dorada"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                  />
                </motion.div>

              </>
            )}

            {/* ACT 3 & ACT 4: Ceramic Plate enters -> Tortilla glides onto Plate ("¡Al Plato!") */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                {/* Elliptical contact shadow on ceramic plate center as tortilla lands */}
                {!prefersReducedMotion && phase === 'cloche' && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: -32, y: 16, scaleX: 0.45, scaleY: 0.45, opacity: 0 }}
                    animate={{
                      x: [-32, -8, 0],
                      y: 16,
                      scaleX: [0.45, 0.85, 1.05],
                      scaleY: [0.45, 0.85, 0.95],
                      opacity: [0, 0.45, 0.65],
                    }}
                    transition={{ duration: 0.34, times: [0, 0.55, 1], ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(12,4,1,0.8) 0%, rgba(12,4,1,0.38) 55%, transparent 78%)',
                    }}
                    className="pointer-events-none absolute w-[114px] h-[38px] rounded-full blur-[2px] z-[23]"
                  />
                )}

                {/* Rustic Ceramic Serving Plate */}
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1, y: 14 } : { opacity: 0, x: 54, y: 24, scale: 0.9 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: phase === 'burst' ? 0.32 : 1, y: 14, scale: phase === 'burst' ? 0.92 : 1 }
                      : phase === 'cloche'
                      ? {
                          opacity: 1,
                          x: 0,
                          y: [22, 16, 20, 18],
                          scaleX: [0.94, 1.04, 1],
                          scaleY: [0.94, 0.96, 1],
                        }
                      : { opacity: 0.32, x: 0, y: 18, scale: 0.92 }
                  }
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute z-20 w-[216px] h-[216px] flex items-center justify-center"
                >
                  <img
                    src={plateSrc}
                    alt="Plato de cerámica"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* Golden Tortilla gliding smoothly from tilted pan onto the plate */}
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1, y: 12 } : { x: -48, y: -42, scale: 1.06, rotate: -14, opacity: 1 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: phase === 'burst' ? 0.28 : 1, y: 12, scale: phase === 'burst' ? 0.88 : 1 }
                      : phase === 'cloche'
                      ? {
                          x: [-48, -16, 0],
                          y: [-42, -62, 14, 10],
                          rotate: [-14, -4, 0],
                          scaleX: [1, 1.05, 1],
                          scaleY: [1, 0.94, 1],
                          opacity: 1,
                        }
                      : { x: 0, y: 10, rotate: 0, scale: 0.88, opacity: 0.28 }
                  }
                  transition={{ duration: 0.36, times: phase === 'cloche' ? [0, 0.4, 0.82, 1] : undefined, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute z-[26] w-[124px] h-[124px] flex items-center justify-center"
                >
                  <img
                    src={tortillaSrc}
                    alt="Tortilla española en el plato"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                  />
                </motion.div>

              </>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 7: PIZZA (ESPÁTULA / PALA + HORNO DE LEÑA + HORNEADO)      */}
        {/* ================================================================= */}
        {method === 'pizza' && (
          <>
            {/* Wood-Fired Stone Oven in upper-center background during Toss / Cloche / Burst */}
            {(phase === 'toss' || phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0.85, y: -20 } : { opacity: 0, y: -54, scale: 0.86 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: phase === 'burst' ? 0.28 : 0.95, y: -20, scale: 0.95 }
                    : phase === 'burst'
                    ? { opacity: 0.24, y: -28, scale: 0.88 }
                    : { opacity: 1, y: -28, scale: 1 }
                }
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute z-[18] w-[256px] h-[256px] flex items-center justify-center"
              >
                {/* Roaring firelight aura inside oven arch */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{
                      opacity: phase === 'cloche' && !pizzaBakedOut ? [0.65, 1, 0.72, 1] : [0.42, 0.65, 0.42],
                      scale: phase === 'cloche' && !pizzaBakedOut ? [0.96, 1.18, 1.02, 1.16] : [0.92, 1.04, 0.92],
                    }}
                    transition={{ duration: 0.42, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251,146,60,0.85) 0%, rgba(234,88,12,0.42) 48%, transparent 74%)',
                    }}
                    className="absolute w-[112px] h-[88px] -translate-x-[10px] translate-y-[16px] rounded-full"
                  />
                )}
                <img
                  src={stoneOvenSrc}
                  alt="Horno de leña de piedra"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.92)]"
                />

                {/* Warm chimney smoke puffs rising above the stone oven */}
                {!prefersReducedMotion && (phase === 'cloche' || phase === 'toss') && (
                  <>
                    {[0, 1, 2].map((sIdx) => (
                      <motion.span
                        key={`chimney-smoke-${sIdx}`}
                        aria-hidden="true"
                        initial={{ x: 0, y: -112, scale: 0.45, opacity: 0 }}
                        animate={{
                          x: [0, sIdx % 2 === 0 ? -12 : 14, sIdx % 2 === 0 ? -20 : 22],
                          y: [-112, -148, -182],
                          scale: [0.45, 0.95, 1.3],
                          opacity: [0, 0.65, 0],
                        }}
                        transition={{ duration: 0.85, delay: sIdx * 0.26, repeat: Infinity, ease: 'easeOut' }}
                        style={{
                          background: 'radial-gradient(circle, rgba(229,231,235,0.6) 0%, transparent 72%)',
                        }}
                        className="absolute w-8 h-8 rounded-full z-20"
                      />
                    ))}
                  </>
                )}
              </motion.div>
            )}

            {/* Topped Pizza inside the Glowing Oven Mouth while baking (Act 2 end -> Act 3 start) */}
            {((phase === 'toss' && tossCount === 2) || (phase === 'cloche' && !pizzaBakedOut)) && (
              <motion.div
                initial={{ x: -12, y: -10, scale: 0.48, opacity: 0.88 }}
                animate={
                  prefersReducedMotion
                    ? { x: -12, y: -10, scale: 0.48, opacity: 1 }
                    : {
                        x: -12,
                        y: [-10, -12, -10],
                        scale: [0.48, 0.5, 0.49],
                        opacity: 1,
                      }
                }
                transition={{ duration: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute z-[21] w-[138px] h-[138px] flex items-center justify-center"
              >
                <img
                  src={pizzaRawSrc}
                  alt="Pizza horneándose"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{
                    filter:
                      phase === 'cloche'
                        ? 'brightness(1.06) saturate(1.24) sepia(0.14) drop-shadow(0 0 12px rgba(251,146,60,0.85))'
                        : 'drop-shadow(0 4px 10px rgba(0,0,0,0.85))',
                  }}
                  className="w-full h-full object-contain"
                />
              </motion.div>
            )}

            {/* Roaring Ember Sparks inside Oven Mouth while baking */}
            {!prefersReducedMotion && phase === 'cloche' && !pizzaBakedOut && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[24]">
                {[-32, -12, 8, 24].map((ex, eIdx) => (
                  <motion.span
                    key={`oven-ember-${eIdx}`}
                    aria-hidden="true"
                    initial={{ x: ex - 10, y: 4, scale: 0.8, opacity: 0.95 }}
                    animate={{
                      x: ex - 10 + (eIdx % 2 === 0 ? -10 : 12),
                      y: -48 - eIdx * 6,
                      scale: [0.8, 1.15, 0],
                      opacity: [0.95, 1, 0],
                    }}
                    transition={{ duration: 0.45, delay: eIdx * 0.1, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute w-2 h-2 rounded-full bg-[#fbbf24] shadow-[0_0_8px_#f97316]"
                  />
                ))}
              </div>
            )}

            {/* Wooden Pizza Peel + Topped Pizza (Act 1 Drop -> Act 2 Slide into Oven -> Act 3 Pull Out) */}
            {!(phase === 'cloche' && !pizzaBakedOut) && !(phase === 'toss' && tossCount === 2) && (
              <motion.div
                key={
                  phase === 'drop'
                    ? `pz-peel-drop-${impactPulse}`
                    : phase === 'toss'
                    ? 'pz-peel-in'
                    : pizzaBakedOut && phase === 'cloche'
                    ? 'pz-peel-out'
                    : 'pz-peel-burst'
                }
                initial={
                  prefersReducedMotion
                    ? { x: 0, y: 12, scale: 1, opacity: 1 }
                    : phase === 'toss'
                    ? { x: 0, y: 18, scale: 1, opacity: 1 }
                    : phase === 'cloche' && pizzaBakedOut
                    ? { x: 4, y: -18, scale: 0.54, opacity: 0.95 }
                    : undefined
                }
                animate={
                  prefersReducedMotion
                    ? { x: 0, y: 14, scale: phase === 'burst' ? 0.92 : 1, opacity: phase === 'burst' ? 0.32 : 1 }
                    : phase === 'drop'
                    ? impactPulse > 0
                      ? { x: 0, y: [22, 17, 18], scaleX: [1.03, 1], scaleY: [0.97, 1], opacity: 1 }
                      : { x: 0, y: [30, 16, 18], scale: [0.95, 1.02, 1], opacity: 1 }
                    : phase === 'toss'
                    ? {
                        x: [0, 10, -4],
                        y: [18, 28, -14],
                        scale: [1, 0.96, 0.56],
                        rotate: [0, 3, -2],
                        opacity: 1,
                      }
                    : phase === 'cloche' && pizzaBakedOut
                    ? {
                        x: [4, -6, 0],
                        y: [-18, 24, 18],
                        scale: [0.54, 1.06, 1],
                        rotate: [-2, 1.5, 0],
                        opacity: 1,
                      }
                    : { x: 0, y: 20, scale: 0.92, opacity: 0.3 }
                }
                transition={{
                  duration: phase === 'toss' ? 0.52 : phase === 'cloche' ? 0.42 : 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="pointer-events-none relative z-[25] w-[264px] h-[264px] flex items-center justify-center"
              >
                {/* Wooden Pizza Peel / Spatula */}
                <img
                  src={pizzaPeelSrc}
                  alt="Espátula de pizza de madera"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain translate-x-[16px] translate-y-[12px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                />

                {/* Pizza on Peel Blade: Final DishIcon when pulled out of oven, Raw Dough before/entering oven */}
                {pizzaBakedOut && dishIcon ? (
                  <DishIcon
                    src={dishIcon}
                    alt={dishName || 'Pizza horneada'}
                    draggable={false}
                    className="absolute w-[142px] h-[142px] -translate-x-[16px] translate-y-[10px] object-contain drop-shadow-[0_0_14px_rgba(251,191,36,0.75)]"
                  />
                ) : (
                  <img
                    src={pizzaRawSrc}
                    alt="Masa de pizza con tomate y mozzarella"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="absolute w-[142px] h-[142px] -translate-x-[16px] translate-y-[12px] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                  />
                )}

                {/* 3 Slotted Ingredients dropping & riding on top of the pizza (hidden once baked into final DishIcon) */}
                {!prefersReducedMotion && !pizzaBakedOut && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[27]">
                    {ingredients.slice(0, 3).map((ing, idx) => {
                      const target = pizzaSlotOffsets[idx] ?? { x: -16, y: 12 };
                      if (phase === 'drop') {
                        const startX = (idx - 1) * 58 - 14;
                        return (
                          <motion.div
                            key={`pz-drop-${ing.id}-${idx}`}
                            initial={{ y: -175, x: startX, scale: 1.16, opacity: 0, rotate: -18 }}
                            animate={{
                              y: [-175, -42, target.y + 4, target.y],
                              x: [startX, target.x * 1.05, target.x],
                              scale: [1.16, 1.0, 0.82, 0.86],
                              opacity: [0, 1, 1, 1],
                              rotate: [-18, -4, 6, 0],
                            }}
                            transition={{
                              duration: 0.4,
                              delay: 0.13 + idx * 0.165,
                              times: [0, 0.48, 0.82, 1],
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="absolute w-[44px] h-[44px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                          >
                            <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[#fde047]/35 blur-[4px]" />
                            <CookingIngredientIcon ingredient={ing} className="relative z-10 w-9 h-9" />
                          </motion.div>
                        );
                      }

                      return (
                        <div
                          key={`pz-ride-${ing.id}-${idx}`}
                          style={{ transform: `translate(${target.x}px, ${target.y}px)` }}
                          className="absolute w-[42px] h-[42px] flex items-center justify-center drop-shadow-[0_4px_8px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="w-8 h-8" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* Empty Peel Retracting from Oven Mouth (tossCount === 2) */}
            {!prefersReducedMotion && phase === 'toss' && tossCount === 2 && (
              <motion.div
                initial={{ x: -4, y: -14, scale: 0.56, rotate: -2, opacity: 1 }}
                animate={{ x: 64, y: 58, scale: 0.82, rotate: 8, opacity: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute z-[25] w-[240px] h-[240px] flex items-center justify-center"
              >
                <img
                  src={pizzaPeelSrc}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain translate-x-[16px] translate-y-[12px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 8: CROQUETAS (MASA -> HUEVO -> REBOZADO -> ACEITE HIRVIENDO) */}
        {/* ================================================================= */}
        {method === 'croquetas' && (
          <>
            {/* ACT 1: Ingredients splash into Creamy Béchamel Dough Bowl + Wooden Spoon folds */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const spreadX = (idx - 1) * 24;
                      const startX = (idx - 1) * 62;
                      return (
                        <motion.div
                          key={`cr-drop-${ing.id}-${idx}`}
                          initial={{ y: -165, x: startX, scale: 1.14, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-165, -48, -10, 0],
                            x: [startX, spreadX * 1.05, spreadX * 0.72, spreadX * 0.5],
                            scale: [1.14, 1.0, 0.82, 0.55],
                            opacity: [0, 1, 1, 0],
                            rotate: [-18, -4, 10, 0],
                          }}
                          transition={{
                            duration: 0.34,
                            delay: 0.1 + idx * 0.145,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <div aria-hidden="true" className="absolute inset-0 rounded-full bg-[#fef3c7]/45 blur-[5px]" />
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                {/* Creamy Béchamel Dough Bowl */}
                <motion.div
                  key={`dough-bowl-${impactPulse}-${whisking ? 'w' : 'i'}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    whisking
                      ? {
                          scale: 1,
                          y: [0, 2, -1, 2, 0],
                          rotate: [-2, 2.5, -2.5, 2, 0],
                          opacity: 1,
                        }
                      : impactPulse > 0
                      ? { scaleX: [1.04, 1], scaleY: [0.95, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: whisking ? 0.38 : 0.24, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                  className="relative z-20 w-[212px] h-[212px] flex items-center justify-center"
                >
                  <img
                    src={doughBowlSrc}
                    alt="Cuenco con masa cremosa de croquetas"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* Wooden Spoon Folding Ingredients into Béchamel Dough */}
                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 56, y: -96, rotate: -102 }}
                    animate={{
                      opacity: [0, 1, 1, 1, 1],
                      x: [18, -22, 24, -20, 18],
                      y: [-48, -34, -46, -34, -48],
                      rotate: [-104, -126, -98, -124, -104],
                    }}
                    transition={{ duration: 0.44, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[138px] h-[138px] flex items-center justify-center"
                  >
                    <img
                      src={ladleSrc}
                      alt="Cuchara de madera mezclando masa"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 2A (tossCount === 1): Dipping Formed Croquettes into Beaten Egg Bowl */}
            {phase === 'toss' && tossCount === 1 && (
              <>
                <motion.div
                  initial={{ scale: 0.9, x: -24, opacity: 0 }}
                  animate={{ scale: 1, x: 0, y: [2, -2, 2, 0], opacity: 1 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[212px] h-[212px] flex items-center justify-center"
                >
                  <img
                    src={bowlSrc}
                    alt="Cuenco con huevo batido"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* 3 Raw Creamy Croquettes Dipping & Coating in Golden Beaten Egg */}
                {!prefersReducedMotion && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[27]">
                    {[-36, 0, 36].map((cx, cIdx) => (
                      <motion.div
                        key={`cr-egg-${cIdx}`}
                        initial={{ x: cx, y: -64, scale: 0.95, rotate: -14, opacity: 0 }}
                        animate={{
                          x: [cx, cx * 0.72, cx * 0.85],
                          y: [-64, -2, -34],
                          scale: [0.95, 0.92, 1.04],
                          rotate: [-14, 18, -8],
                          opacity: [0, 1, 1],
                        }}
                        transition={{ duration: 0.5, delay: cIdx * 0.08, times: [0, 0.55, 1], ease: [0.22, 1, 0.36, 1] }}
                        className="absolute w-[62px] h-[62px] flex items-center justify-center"
                      >
                        <img
                          src={croquetteSrc}
                          alt="Croqueta bañándose en huevo"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          style={{
                            filter:
                              'brightness(1.16) saturate(0.75) drop-shadow(0 6px 10px rgba(0,0,0,0.85))',
                          }}
                          className="w-full h-full object-contain"
                        />
                      </motion.div>
                    ))}

                    {/* Golden Egg Splash Droplets */}
                    {SPLASH_DROPLET_ANGLES.map((deg, dIdx) => {
                      const rad = (deg * Math.PI) / 180;
                      return (
                        <motion.span
                          key={`egg-drop-${dIdx}`}
                          initial={{ x: 0, y: -4, scale: 1, opacity: 1 }}
                          animate={{
                            x: Math.cos(rad) * 52,
                            y: Math.sin(rad) * 38,
                            scale: 0.35,
                            opacity: 0,
                          }}
                          transition={{ duration: 0.38, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute w-3 h-3 rounded-full bg-[#facc15] border border-[#451a03]"
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ACT 2B (tossCount === 2): Rolling & Coating Croquettes in Golden Breadcrumbs */}
            {phase === 'toss' && tossCount === 2 && (
              <>
                <motion.div
                  initial={{ scale: 0.9, x: 24, opacity: 0 }}
                  animate={{ scale: 1, x: 0, y: [2, -2, 0], rotate: [-1.5, 1.5, 0], opacity: 1 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[220px] h-[220px] flex items-center justify-center"
                >
                  <img
                    src={crumbBowlSrc}
                    alt="Fuente de pan rallado para rebozar"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* 3 Croquettes Rolling & Tumbling through Breadcrumbs */}
                {!prefersReducedMotion && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[27]">
                    {[-38, 0, 38].map((cx, cIdx) => (
                      <motion.div
                        key={`cr-crumb-${cIdx}`}
                        initial={{ x: cx * 0.85, y: -44, scale: 1.04, rotate: 0, opacity: 1 }}
                        animate={{
                          x: [cx * 0.85, cx, cx * 0.88],
                          y: [-44, -4, -30],
                          scale: [1.04, 0.96, 1.06],
                          rotate: [0, cIdx % 2 === 0 ? 190 : -190, cIdx % 2 === 0 ? 360 : -360],
                        }}
                        transition={{ duration: 0.5, delay: cIdx * 0.07, times: [0, 0.52, 1], ease: [0.22, 1, 0.36, 1] }}
                        className="absolute w-[64px] h-[64px] flex items-center justify-center"
                      >
                        <img
                          src={croquetteSrc}
                          alt="Croqueta rebozada"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        />
                      </motion.div>
                    ))}

                    {/* Golden Breadcrumb Flake Burst */}
                    {CRUMB_DROPLET_ANGLES.map((deg, dIdx) => {
                      const rad = (deg * Math.PI) / 180;
                      return (
                        <motion.span
                          key={`crumb-burst-${dIdx}`}
                          initial={{ x: 0, y: -2, scale: 1, opacity: 1 }}
                          animate={{
                            x: Math.cos(rad) * 62,
                            y: Math.sin(rad) * 42 + 8,
                            scale: 0.45,
                            opacity: 0,
                          }}
                          transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute w-2.5 h-2 rounded-[2px] bg-[#f59e0b] border border-[#451a03]"
                        />
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ACT 3 & ACT 4: Deep-Frying in Cast-Iron Skillet with Boiling Oil */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                {/* Glowing Hot Hearth Burner Heat Beneath Oil Skillet */}
                {!prefersReducedMotion && phase === 'cloche' && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ opacity: [0.58, 0.95, 0.65], scale: [0.95, 1.08, 0.96] }}
                    transition={{ duration: 0.36, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(249,115,22,0.8) 0%, rgba(234,88,12,0.35) 52%, transparent 76%)',
                    }}
                    className="pointer-events-none absolute w-[190px] h-[56px] translate-y-[66px] rounded-full z-[18]"
                  />
                )}

                {/* Boiling Oil Skillet */}
                <motion.div
                  initial={prefersReducedMotion ? { y: 8, opacity: 1 } : { y: 18, scale: 0.92, opacity: 0 }}
                  animate={
                    prefersReducedMotion
                      ? { y: 8, scale: phase === 'burst' ? 0.92 : 1, opacity: phase === 'burst' ? 0.32 : 1 }
                      : phase === 'cloche'
                      ? {
                          y: [14, -2, 2, 0],
                          scaleX: [0.96, 1.04, 1],
                          scaleY: [0.96, 0.96, 1],
                          opacity: 1,
                        }
                      : { y: 16, scale: 0.92, opacity: 0.32 }
                  }
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[256px] h-[256px] flex items-center justify-center"
                >
                  <img
                    src={oilSkilletSrc}
                    alt="Sartén con aceite hirviendo"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-x-[36px] translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* 3 Breaded Croquettes Plunging & Sizzling in Boiling Oil */}
                {!prefersReducedMotion && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                    {[
                      { x: -34, y: 10, rot: -18 },
                      { x: 0, y: 18, rot: 10 },
                      { x: 32, y: 8, rot: -8 },
                    ].map((pos, cIdx) => (
                      <motion.div
                        key={`cr-fry-${cIdx}`}
                        initial={{ x: pos.x, y: -115, scale: 1.08, opacity: 0 }}
                        animate={
                          phase === 'cloche'
                            ? {
                                x: [pos.x, pos.x + (cIdx === 1 ? 2 : 0), pos.x],
                                y: [-115, pos.y + 8, pos.y - 3, pos.y + 4, pos.y],
                                scale: [1.08, 0.9, 0.96, 0.92, 0.94],
                                rotate: [pos.rot - 14, pos.rot, pos.rot + 6, pos.rot - 4, pos.rot],
                                opacity: 1,
                              }
                            : { x: pos.x, y: pos.y, scale: 0.86, rotate: pos.rot, opacity: 0.28 }
                        }
                        transition={{
                          duration: phase === 'cloche' ? 0.56 : 0.24,
                          delay: phase === 'cloche' ? cIdx * 0.06 : 0,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[56px] h-[56px] flex items-center justify-center"
                      >
                        <img
                          src={croquetteSrc}
                          alt="Croqueta friéndose en aceite"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          style={{
                            filter:
                              phase === 'cloche'
                                ? 'saturate(1.22) brightness(0.98) drop-shadow(0 5px 10px rgba(0,0,0,0.9))'
                                : undefined,
                          }}
                          className="w-full h-full object-contain"
                        />
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Animated Boiling Oil Bubbles, Golden Splatter Droplets & Sizzle Steam */}
                {!prefersReducedMotion && phase === 'cloche' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[29]">
                    {[-44, -22, 4, 26, 44].map((bx, bIdx) => (
                      <motion.span
                        key={`oil-bubble-${bIdx}`}
                        aria-hidden="true"
                        initial={{ x: bx, y: 12, scale: 0.35, opacity: 0 }}
                        animate={{
                          x: bx + (bIdx % 2 === 0 ? -5 : 5),
                          y: [12, -16 - (bIdx % 3) * 8, -34],
                          scale: [0.35, 1.15, 0.2],
                          opacity: [0, 0.95, 0],
                        }}
                        transition={{
                          duration: 0.44,
                          delay: 0.14 + bIdx * 0.11,
                          repeat: Infinity,
                          ease: 'easeOut',
                        }}
                        className="absolute w-3.5 h-3.5 rounded-full bg-[#fde047]/80 border-2 border-[#f59e0b] shadow-[0_0_8px_rgba(250,204,21,0.85)]"
                      />
                    ))}

                    {STEAM_PUFFS.map((puff) => (
                      <motion.div
                        key={`fry-steam-${puff.id}`}
                        aria-hidden="true"
                        initial={{ y: 0, x: puff.x * 0.65, opacity: 0.8, scale: 0.4 }}
                        animate={{ y: -108, x: puff.x * 1.25, opacity: 0, scale: 1.4 }}
                        transition={{ duration: 0.6, delay: puff.delay + 0.12, repeat: Infinity, ease: 'easeOut' }}
                        style={{
                          width: puff.size,
                          height: puff.size,
                          background: 'radial-gradient(circle, rgba(255,251,235,0.68) 0%, transparent 74%)',
                        }}
                        className="pointer-events-none absolute top-[118px] rounded-full"
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 9: PASTRY (MASA DULCE + BATIDOR -> HORNO -> PLATO DULCE)   */}
        {/* ================================================================= */}
        {method === 'pastry' && (
          <>
            {/* ACT 1: Ingredients fold into sweet pastry dough bowl + balloon whisk */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const spreadX = (idx - 1) * 24;
                      const startX = (idx - 1) * 62;
                      return (
                        <motion.div
                          key={`ps-drop-${ing.id}-${idx}`}
                          initial={{ y: -165, x: startX, scale: 1.14, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-165, -46, -10, 0],
                            x: [startX, spreadX * 1.05, spreadX * 0.72, spreadX * 0.5],
                            scale: [1.14, 1.0, 0.82, 0.55],
                            opacity: [0, 1, 1, 0],
                            rotate: [-18, -4, 10, 0],
                          }}
                          transition={{
                            duration: 0.34,
                            delay: 0.1 + idx * 0.145,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                <motion.div
                  key={`ps-bowl-${impactPulse}-${whisking ? 'w' : 'i'}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    whisking
                      ? { scale: 1, y: [0, 2, -1, 2, 0], rotate: [-2, 2.5, -2.5, 2, 0], opacity: 1 }
                      : impactPulse > 0
                      ? { scaleX: [1.04, 1], scaleY: [0.95, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: whisking ? 0.36 : 0.24, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                  className="relative z-20 w-[212px] h-[212px] flex items-center justify-center"
                >
                  <img
                    src={doughBowlSrc}
                    alt="Cuenco de masa dulce"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 56, y: -96, rotate: -102 }}
                    animate={{
                      opacity: [0, 1, 1, 1, 1],
                      x: [14, -22, 22, -20, 18],
                      y: [-48, -36, -46, -34, -48],
                      rotate: [-104, -128, -100, -126, -106],
                    }}
                    transition={{ duration: 0.42, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[138px] h-[138px] flex items-center justify-center"
                  >
                    <img
                      src={whiskSrc}
                      alt="Batidor de repostería"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 2: Warm Golden Stone Oven Baking & Sweet Caramel Glaze */}
            {phase === 'toss' && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0.9, y: -14 } : { opacity: 0, y: 18, scale: 0.88 }}
                animate={{
                  opacity: 1,
                  y: -14,
                  scale: tossCount === 2 ? [1, 1.03, 1] : 1,
                }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none relative z-20 w-[248px] h-[248px] flex items-center justify-center"
              >
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ opacity: [0.55, 0.95, 0.62], scale: [0.95, 1.12, 0.98] }}
                    transition={{ duration: 0.44, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background:
                        'radial-gradient(circle, rgba(251,191,36,0.82) 0%, rgba(234,88,12,0.34) 48%, transparent 74%)',
                    }}
                    className="absolute w-[112px] h-[88px] -translate-x-[10px] translate-y-[16px] rounded-full"
                  />
                )}
                <img
                  src={stoneOvenSrc}
                  alt="Horno de repostería"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.92)]"
                />
              </motion.div>
            )}

            {/* ACT 3 & ACT 4: Ceramic Serving Plate + Baked Pastry Reveal */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1, y: 14 } : { opacity: 0, x: 42, y: 24, scale: 0.9 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: phase === 'burst' ? 0.32 : 1, y: 14, scale: phase === 'burst' ? 0.92 : 1 }
                      : phase === 'cloche'
                      ? { opacity: 1, x: 0, y: [22, 16, 18], scaleX: [0.94, 1.04, 1], scaleY: [0.94, 0.96, 1] }
                      : { opacity: 0.32, x: 0, y: 18, scale: 0.92 }
                  }
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute z-20 w-[216px] h-[216px] flex items-center justify-center"
                >
                  <img
                    src={plateSrc}
                    alt="Plato de cerámica"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {dishIcon && phase === 'cloche' && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1, y: 4 } : { opacity: 0, y: -42, scale: 0.72 }}
                    animate={{ opacity: 1, y: 6, scale: [0.72, 1.06, 1] }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute z-[26] w-[104px] h-[104px] flex items-center justify-center"
                  >
                    <DishIcon
                      src={dishIcon}
                      alt={dishName || 'Postre horneado'}
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                    />
                  </motion.div>
                )}
              </>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 10: DESSERT_CREAM (BATIDO + TEMPLADO SUAVE + PLATO)        */}
        {/* ================================================================= */}
        {method === 'dessert_cream' && (
          <>
            {/* ACT 1: Ingredients drop into Mixing Bowl + Whisk whips custard/cream */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const spreadX = (idx - 1) * 24;
                      const startX = (idx - 1) * 62;
                      return (
                        <motion.div
                          key={`dc-drop-${ing.id}-${idx}`}
                          initial={{ y: -165, x: startX, scale: 1.14, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-165, -48, -10, 0],
                            x: [startX, spreadX * 1.05, spreadX * 0.72, spreadX * 0.5],
                            scale: [1.14, 1.0, 0.82, 0.55],
                            opacity: [0, 1, 1, 0],
                            rotate: [-18, -4, 10, 0],
                          }}
                          transition={{
                            duration: 0.34,
                            delay: 0.1 + idx * 0.145,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                <motion.div
                  key={`dc-bowl-${impactPulse}-${whisking ? 'w' : 'i'}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    whisking
                      ? { scale: 1, y: [0, 2, -1, 2, 0], rotate: [-2, 2.5, -2.5, 2, 0], opacity: 1 }
                      : impactPulse > 0
                      ? { scaleX: [1.04, 1], scaleY: [0.95, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: whisking ? 0.36 : 0.24, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                  className="relative z-20 w-[212px] h-[212px] flex items-center justify-center"
                >
                  <img
                    src={bowlSrc}
                    alt="Cuenco de crema dulce"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 56, y: -96, rotate: -102 }}
                    animate={{
                      opacity: [0, 1, 1, 1, 1],
                      x: [14, -22, 22, -20, 18],
                      y: [-48, -36, -46, -34, -48],
                      rotate: [-104, -128, -100, -126, -106],
                    }}
                    transition={{ duration: 0.42, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[138px] h-[138px] flex items-center justify-center"
                  >
                    <img
                      src={whiskSrc}
                      alt="Batidor de varillas"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 2: Gentle Copper Pot Simmer / Caramelization with Wooden Ladle */}
            {phase === 'toss' && (
              <>
                <motion.div
                  key={`dc-pot-${tossCount}`}
                  initial={{ scale: 0.92, y: 14, opacity: 0 }}
                  animate={{
                    scale: 1,
                    y: [0, 2, -2, 0],
                    rotate: [-1.5, 1.5, -1.5, 0],
                    opacity: 1,
                  }}
                  transition={{ duration: 0.46, ease: 'easeInOut' }}
                  className="relative z-20 w-[232px] h-[232px] flex items-center justify-center"
                >
                  <img
                    src={potSrc}
                    alt="Olla de templado dulce"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {!prefersReducedMotion && (
                  <motion.div
                    initial={{ opacity: 0, x: 74, y: -96, rotate: -95 }}
                    animate={{
                      opacity: [0, 1, 1, 1, 0.95],
                      x: [44, -18, 28, -22, 34],
                      y: [-58, -42, -54, -40, -64],
                      rotate: [-108, -124, -100, -122, -106],
                    }}
                    transition={{ duration: 0.9, times: [0, 0.22, 0.5, 0.78, 1], ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[140px] h-[140px] flex items-center justify-center"
                  >
                    <img
                      src={ladleSrc}
                      alt="Cuchara de madera"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 3 & ACT 4: Ceramic Plate Presentation */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1, y: 14 } : { opacity: 0, x: 42, y: 24, scale: 0.9 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: phase === 'burst' ? 0.32 : 1, y: 14, scale: phase === 'burst' ? 0.92 : 1 }
                      : phase === 'cloche'
                      ? { opacity: 1, x: 0, y: [22, 16, 18], scaleX: [0.94, 1.04, 1], scaleY: [0.94, 0.96, 1] }
                      : { opacity: 0.32, x: 0, y: 18, scale: 0.92 }
                  }
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute z-20 w-[216px] h-[216px] flex items-center justify-center"
                >
                  <img
                    src={plateSrc}
                    alt="Plato de cerámica"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {dishIcon && phase === 'cloche' && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1, y: 4 } : { opacity: 0, y: -42, scale: 0.72 }}
                    animate={{ opacity: 1, y: 6, scale: [0.72, 1.06, 1] }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute z-[26] w-[104px] h-[104px] flex items-center justify-center"
                  >
                    <DishIcon
                      src={dishIcon}
                      alt={dishName || 'Postre cremoso'}
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                    />
                  </motion.div>
                )}
              </>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 11: PREP_CHOP (TABLA DE CORTAR + CUCHILLO + PLATO FRÍO)    */}
        {/* ================================================================= */}
        {method === 'prep_chop' && (
          <>
            {(phase === 'drop' || phase === 'toss') && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const target = platterSlotOffsets[idx] ?? { x: 0, y: 8 };
                      const startX = (idx - 1) * 68;
                      if (phase === 'drop') {
                        return (
                          <motion.div
                            key={`pc-drop-${ing.id}-${idx}`}
                            initial={{ y: -170, x: startX, scale: 1.15, opacity: 0, rotate: -14 }}
                            animate={{
                              y: [-170, -32, target.y + 2, target.y],
                              x: [startX, target.x * 1.04, target.x],
                              scale: [1.15, 0.98, 0.86, 0.9],
                              opacity: [0, 1, 1, 1],
                              rotate: [-14, -4, 4, 0],
                            }}
                            transition={{
                              duration: 0.38,
                              delay: 0.11 + idx * 0.155,
                              times: [0, 0.5, 0.82, 1],
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                          >
                            <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                          </motion.div>
                        );
                      }

                      return (
                        <motion.div
                          key={`pc-chop-${tossCount}-${ing.id}-${idx}`}
                          initial={{ x: target.x, y: target.y, scale: 0.9, opacity: 1 }}
                          animate={{
                            x: [target.x, target.x * 1.08, target.x * 0.94],
                            y: [target.y, target.y - 10, target.y + 2],
                            scale: [0.9, 1.02, 0.84],
                            rotate: [0, idx % 2 === 0 ? -12 : 12, 0],
                          }}
                          transition={{ duration: 0.38, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute w-[46px] h-[46px] flex items-center justify-center drop-shadow-[0_5px_10px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-9 h-9" />
                        </motion.div>
                      );
                    })}
                </div>

                {/* Rustic Oak Cutting Board */}
                <motion.div
                  key={`pc-board-${impactPulse}-${tossCount}`}
                  animate={
                    prefersReducedMotion
                      ? { y: 12, scale: 0.96, opacity: 1 }
                      : phase === 'drop' && impactPulse > 0
                      ? { y: [14, 10, 12], scaleX: [1.03, 1], scaleY: [0.97, 1] }
                      : phase === 'toss'
                      ? { y: [12, 15, 11], scaleX: [1, 1.03, 1], scaleY: [1, 0.97, 1] }
                      : { y: [20, 10, 12], scale: [0.95, 1.01, 1] }
                  }
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[258px] h-[94px] flex items-center justify-center"
                >
                  <img
                    src={cuttingBoardSrc}
                    alt="Tabla de corte de roble"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-fill translate-y-[12px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {/* Crisp Chef Knife Double-Slash across Cutting Board */}
                {!prefersReducedMotion && phase === 'toss' && (
                  <>
                    <motion.div
                      key={`pc-knife-${tossCount}`}
                      initial={{ opacity: 0, x: 96, y: -48, rotate: -14 }}
                      animate={{
                        opacity: [0, 1, 1, 0.95],
                        x: [96, 18, -48, 42],
                        y: [-48, 4, -8, -32],
                        rotate: [-14, -36, -24, -18],
                      }}
                      transition={{ duration: 0.44, times: [0, 0.25, 0.65, 1], ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute z-[32] w-[148px] h-[148px] flex items-center justify-center"
                    >
                      <img
                        src={knifeSrc}
                        alt="Cuchillo de chef"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.9)]"
                      />
                    </motion.div>

                    {sliceSlash && (
                      <motion.div
                        key={`pc-gleam-${tossCount}`}
                        aria-hidden="true"
                        initial={{ scaleX: 0.1, opacity: 1 }}
                        animate={{ scaleX: [0.1, 1.25, 1.4], opacity: [1, 1, 0] }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                        style={{
                          background: `linear-gradient(90deg, transparent 0%, ${catTheme.sparkColor} 50%, transparent 100%)`,
                        }}
                        className="pointer-events-none absolute z-[31] w-[205px] h-[4px] rounded-full translate-y-[8px]"
                      />
                    )}
                  </>
                )}
              </>
            )}

            {/* ACT 3 & ACT 4: Chilled Ceramic Plate Presentation */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1, y: 14 } : { opacity: 0, x: 42, y: 24, scale: 0.9 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: phase === 'burst' ? 0.32 : 1, y: 14, scale: phase === 'burst' ? 0.92 : 1 }
                      : phase === 'cloche'
                      ? { opacity: 1, x: 0, y: [22, 16, 18], scaleX: [0.94, 1.04, 1], scaleY: [0.94, 0.96, 1] }
                      : { opacity: 0.32, x: 0, y: 18, scale: 0.92 }
                  }
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute z-20 w-[216px] h-[216px] flex items-center justify-center"
                >
                  <img
                    src={plateSrc}
                    alt="Plato de cerámica"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                </motion.div>

                {dishIcon && phase === 'cloche' && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1, y: 4 } : { opacity: 0, y: -38, scale: 0.72 }}
                    animate={{ opacity: 1, y: 6, scale: [0.72, 1.06, 1] }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute z-[26] w-[104px] h-[104px] flex items-center justify-center"
                  >
                    <DishIcon
                      src={dishIcon}
                      alt={dishName || 'Plato fresco emplatado'}
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                    />
                  </motion.div>
                )}
              </>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* METHOD 12: RICE (CAZUELA DE ARROZ + PALETA + TAPA AL VAPOR)       */}
        {/* ================================================================= */}
        {method === 'rice' && (
          <>
            {/* Hearth Ember Glow Beneath Rice Pot during Simmer & Steam */}
            {!prefersReducedMotion && phase !== 'burst' && (
              <motion.div
                aria-hidden="true"
                animate={{
                  scale: phase === 'toss' ? [0.95, 1.14, 0.98] : [0.9, 1.04, 0.9],
                  opacity: phase === 'cloche' ? [0.5, 0.72, 0.5] : [0.42, 0.8, 0.42],
                }}
                transition={{ duration: 0.72, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(251,146,60,0.62) 0%, rgba(234,88,12,0.28) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute bottom-10 w-[166px] h-[36px] rounded-full z-[15]"
              />
            )}

            {/* Cascading Rice Grains + Slotted Ingredients Dropping into Pot */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
              {!prefersReducedMotion &&
                phase === 'drop' &&
                RICE_RAIN_GRAINS.map((grain) => (
                  <motion.span
                    key={`rice-rain-${grain.id}`}
                    aria-hidden="true"
                    initial={{ x: grain.startX, y: -158, opacity: 0, rotate: grain.rot, scale: 0.9 }}
                    animate={{
                      x: [grain.startX, (grain.startX + grain.endX) / 2, grain.endX],
                      y: [-158, -56, -8],
                      opacity: [0, 1, 1, 0],
                      rotate: [grain.rot, grain.rot + 24, grain.rot + 45],
                      scale: [0.9, 1.05, 0.75],
                    }}
                    transition={{
                      duration: 0.48,
                      delay: grain.delay,
                      times: [0, 0.55, 0.88, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute w-2.5 h-1.5 rounded-full bg-[#fffbeb] border border-[#451a03]/85 shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                  />
                ))}

              {!prefersReducedMotion &&
                ingredients.slice(0, 3).map((ing, idx) => {
                  const spreadX = (idx - centerIndex) * 28;
                  if (phase === 'drop') {
                    const startX = (idx - centerIndex) * 72;
                    return (
                      <motion.div
                        key={`rice-drop-${ing.id}-${idx}`}
                        initial={{ y: -175, x: startX, scale: 1.16, opacity: 0, rotate: -18 }}
                        animate={{
                          y: [-175, -54, -14, -4],
                          x: [startX, spreadX * 1.04, spreadX * 0.74, spreadX * 0.55],
                          scale: [1.16, 1.02, 0.85, 0.65],
                          opacity: [0, 1, 1, 0],
                          rotate: [-18, -4, 10, 0],
                        }}
                        transition={{
                          duration: 0.42,
                          delay: 0.13 + idx * 0.165,
                          times: [0, 0.45, 0.82, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[50px] h-[50px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                      >
                        <div
                          aria-hidden="true"
                          style={{
                            background: 'radial-gradient(circle, rgba(254,243,199,0.45) 0%, transparent 70%)',
                          }}
                          className="absolute -inset-1 rounded-full"
                        />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-11 h-11" />
                      </motion.div>
                    );
                  }

                  return null;
                })}

              {/* Simmering Bubbles & Fluffed Grains During Act 2 */}
              {!prefersReducedMotion &&
                phase === 'toss' &&
                RICE_BOIL_BUBBLES.map((bubble) => (
                  <motion.span
                    key={`rice-bubble-${tossCount}-${bubble.id}`}
                    aria-hidden="true"
                    initial={{ x: bubble.x, y: bubble.y + 8, scale: 0.35, opacity: 0 }}
                    animate={{
                      x: bubble.x + (bubble.id % 2 === 0 ? -4 : 4),
                      y: [bubble.y + 8, bubble.y - 12, bubble.y - 22],
                      scale: [0.35, 1.15, 0.15],
                      opacity: [0, 0.92, 0],
                    }}
                    transition={{
                      duration: 0.46,
                      delay: bubble.delay,
                      ease: 'easeOut',
                    }}
                    style={{ width: bubble.size, height: bubble.size }}
                    className="absolute rounded-full bg-[#fef9c3]/90 border border-[#78350f]/60"
                  />
                ))}

              {!prefersReducedMotion &&
                phase === 'toss' &&
                tossCount === 2 &&
                RICE_FLUFF_GRAINS.map((grain) => (
                  <motion.span
                    key={`rice-fluff-${grain.id}`}
                    aria-hidden="true"
                    initial={{ x: grain.x, y: -14, opacity: 0, scale: 0.7, rotate: 0 }}
                    animate={{
                      x: [grain.x, (grain.x + grain.dx) * 0.8, grain.dx],
                      y: [-14, grain.peakY, -8],
                      opacity: [0, 1, 1, 0],
                      scale: [0.7, 1.1, 0.85],
                      rotate: [0, grain.rot, grain.rot * 1.6],
                    }}
                    transition={{
                      duration: 0.46,
                      delay: grain.delay,
                      times: [0, 0.45, 0.85, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute w-2.5 h-1.5 rounded-full bg-[#fffbeb] border border-[#451a03]/85"
                  />
                ))}
            </div>

            {/* Cast-Iron / Clay Two-Handled Rice Pot */}
            <motion.div
              key={
                phase === 'drop'
                  ? `rice-drop-${impactPulse}`
                  : phase === 'toss'
                  ? `rice-toss-${tossCount}`
                  : 'rice-steady'
              }
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? { y: [4, -1, 0], scaleX: [1.03, 1], scaleY: [0.96, 1] }
                    : { y: [18, -3, 0], scaleY: [0.94, 1.02, 1] }
                  : phase === 'toss'
                  ? {
                      y: [0, 2, -2, 2, 0],
                      rotate: [-1.4, 1.8, -1.8, 1.4, 0],
                      scaleX: [1, 1.02, 0.99, 1.02, 1],
                      scaleY: [1, 0.98, 1.02, 0.98, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 4, -1, 2, 0], scaleX: [1, 1.04, 0.99, 1.02, 1], scaleY: [1, 0.95, 1.01, 0.98, 1] }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: phase === 'toss' ? 0.46 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[238px] h-[238px] flex items-center justify-center"
            >
              <img
                src={ricePotSrc}
                alt="Olla de arroz"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Wooden Rice Paddle Fluffing the Steamed Rice in Act 2 */}
            {!prefersReducedMotion && phase === 'toss' && (
              <motion.div
                initial={{ opacity: 0, x: 76, y: -92, rotate: -18 }}
                animate={{
                  opacity: [0, 1, 1, 1, 0.95],
                  x: [48, -14, 24, -18, 36],
                  y: [-54, -36, -48, -34, -60],
                  rotate: [-16, 14, -14, 12, -8],
                }}
                transition={{ duration: 0.96, times: [0, 0.24, 0.52, 0.78, 1], ease: 'easeInOut' }}
                className="pointer-events-none absolute z-[28] w-[142px] h-[142px] flex items-center justify-center"
              >
                <img
                  src={ricePaddleSrc}
                  alt="Paleta de arroz"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}

            {/* Pot Lid Steam-Seal during Act 3 -> Dramatic Lift in Act 4 */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -178, scaleX: 0.95, scaleY: 1.06 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-178, -28, -36, -29, -37, -30],
                        rotate: [0, -2.2, 2.8, -3.0, 2.2, -1.0],
                        scaleX: [0.95, 1.07, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.06, 0.92, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-30, -124, -176],
                        rotate: [0, -12, -20],
                        scale: [1, 1.05, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[178px] h-[178px] flex items-center justify-center"
              >
                <img
                  src={potLidSrc}
                  alt="Tapa para el arroz"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.92)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ─── METHOD 13: GARLIC SOUP / SOPAS DE AJO (TERRACOTTA CAZUELA + LADLE + POACHED EGG) ─── */}
        {method === 'garlic_soup' && (
          <>
            {/* Hearth Ember Glow under Terracotta Cazuela */}
            {!prefersReducedMotion && phase !== 'burst' && (
              <motion.div
                aria-hidden="true"
                animate={{
                  scale: phase === 'toss' ? [0.96, 1.16, 0.98] : [0.92, 1.06, 0.92],
                  opacity: phase === 'cloche' ? [0.52, 0.78, 0.52] : [0.46, 0.86, 0.46],
                }}
                transition={{ duration: 0.72, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(239,68,68,0.62) 0%, rgba(234,88,12,0.34) 52%, transparent 76%)',
                }}
                className="pointer-events-none absolute bottom-9 w-[172px] h-[38px] rounded-full z-[15]"
              />
            )}

            {/* Toasted Rustic Bread Bits & Slotted Ingredients Dropping into Paprika-Garlic Broth */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
              {!prefersReducedMotion &&
                phase === 'drop' &&
                GARLIC_SOUP_BREAD_BITS.map((bit) => (
                  <motion.span
                    key={`garlic-bread-${bit.id}`}
                    aria-hidden="true"
                    initial={{ x: bit.startX, y: -154, opacity: 0, rotate: bit.rot, scale: 0.92 }}
                    animate={{
                      x: [bit.startX, (bit.startX + bit.endX) / 2, bit.endX],
                      y: [-154, -52, -10],
                      opacity: [0, 1, 1, 0],
                      rotate: [bit.rot, bit.rot + 18, bit.rot + 32],
                      scale: [0.92, 1.06, 0.78],
                    }}
                    transition={{
                      duration: 0.48,
                      delay: bit.delay,
                      times: [0, 0.55, 0.88, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ width: bit.w, height: bit.h }}
                    className="absolute rounded-[3px] bg-[#eab308] border border-[#451a03]/90 shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                  />
                ))}

              {!prefersReducedMotion &&
                ingredients.slice(0, 3).map((ing, idx) => {
                  const spreadX = (idx - centerIndex) * 28;
                  if (phase === 'drop') {
                    const startX = (idx - centerIndex) * 72;
                    return (
                      <motion.div
                        key={`garlic-drop-${ing.id}-${idx}`}
                        initial={{ y: -175, x: startX, scale: 1.16, opacity: 0, rotate: -16 }}
                        animate={{
                          y: [-175, -52, -12, -4],
                          x: [startX, spreadX * 1.04, spreadX * 0.74, spreadX * 0.55],
                          scale: [1.16, 1.02, 0.85, 0.65],
                          opacity: [0, 1, 1, 0],
                          rotate: [-16, -4, 10, 0],
                        }}
                        transition={{
                          duration: 0.42,
                          delay: 0.13 + idx * 0.165,
                          times: [0, 0.45, 0.82, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute w-[50px] h-[50px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                      >
                        <div
                          aria-hidden="true"
                          style={{
                            background: 'radial-gradient(circle, rgba(254,215,170,0.48) 0%, transparent 70%)',
                          }}
                          className="absolute -inset-1 rounded-full"
                        />
                        <CookingIngredientIcon ingredient={ing} className="relative z-10 w-11 h-11" />
                      </motion.div>
                    );
                  }

                  return null;
                })}

              {/* Simmering Paprika-Amber Broth Bubbles During Act 2 */}
              {!prefersReducedMotion &&
                phase === 'toss' &&
                GARLIC_SOUP_BUBBLES.map((bubble) => (
                  <motion.span
                    key={`garlic-bubble-${tossCount}-${bubble.id}`}
                    aria-hidden="true"
                    initial={{ x: bubble.x, y: bubble.y + 6, scale: 0.35, opacity: 0 }}
                    animate={{
                      x: bubble.x + (bubble.id % 2 === 0 ? -4 : 4),
                      y: [bubble.y + 6, bubble.y - 12, bubble.y - 22],
                      scale: [0.35, 1.18, 0.18],
                      opacity: [0, 0.94, 0],
                    }}
                    transition={{
                      duration: 0.46,
                      delay: bubble.delay,
                      ease: 'easeOut',
                    }}
                    style={{ width: bubble.size, height: bubble.size }}
                    className="absolute rounded-full bg-[#fdba74]/90 border border-[#9a3412]/70"
                  />
                ))}

              {/* Golden Egg Yolk Drop Plunging into Center on Second Beat of Act 2 */}
              {!prefersReducedMotion && phase === 'toss' && tossCount === 2 && (
                <motion.div
                  aria-hidden="true"
                  initial={{ y: -74, x: 0, scale: 0.72, opacity: 0 }}
                  animate={{
                    y: [-74, -46, -12],
                    scale: [0.72, 1.08, 0.88],
                    opacity: [0, 1, 0],
                  }}
                  transition={{ duration: 0.42, delay: 0.18, times: [0, 0.52, 1], ease: [0.22, 1, 0.36, 1] }}
                  className="absolute w-7 h-7 rounded-full bg-[#facc15] border-2 border-[#78350f]/80 shadow-[0_0_12px_rgba(250,204,21,0.75)]"
                />
              )}
            </div>

            {/* Spanish Terracotta Cazuela de Barro */}
            <motion.div
              key={
                phase === 'drop'
                  ? `garlic-drop-${impactPulse}`
                  : phase === 'toss'
                  ? `garlic-toss-${tossCount}`
                  : 'garlic-steady'
              }
              animate={
                prefersReducedMotion
                  ? { y: 8, scale: 0.95, opacity: phase === 'burst' ? 0.5 : 1 }
                  : phase === 'drop'
                  ? impactPulse > 0
                    ? { y: [4, -1, 0], scaleX: [1.03, 1], scaleY: [0.96, 1] }
                    : { y: [18, -3, 0], scaleY: [0.94, 1.02, 1] }
                  : phase === 'toss'
                  ? {
                      y: [0, 2, -2, 2, 0],
                      rotate: [-1.4, 1.8, -1.6, 1.2, 0],
                      scaleX: [1, 1.02, 0.99, 1.02, 1],
                      scaleY: [1, 0.98, 1.02, 0.98, 1],
                    }
                  : phase === 'cloche'
                  ? { y: [0, 4, -1, 2, 0], scaleX: [1, 1.04, 0.99, 1.02, 1], scaleY: [1, 0.95, 1.01, 0.98, 1] }
                  : { y: 16, scale: 0.92, opacity: 0.32 }
              }
              transition={{ duration: phase === 'toss' ? 0.46 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-[238px] h-[238px] flex items-center justify-center"
            >
              <img
                src={garlicCazuelaSrc}
                alt="Cazuela de sopas de ajo"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain translate-y-[6px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
              />
            </motion.div>

            {/* Wooden Ladle Bathing Bread in Paprika Broth (Act 2 Beat 1) */}
            {!prefersReducedMotion && phase === 'toss' && tossCount === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 74, y: -90, rotate: -18 }}
                animate={{
                  opacity: [0, 1, 1, 0.95],
                  x: [48, -14, 20, 32],
                  y: [-58, -36, -46, -64],
                  rotate: [-16, 14, -12, -4],
                }}
                transition={{ duration: 0.48, times: [0, 0.35, 0.72, 1], ease: 'easeInOut' }}
                className="pointer-events-none absolute z-[28] w-[144px] h-[144px] flex items-center justify-center"
              >
                <img
                  src={ladleSrc}
                  alt="Cucharón de caldo"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                />
              </motion.div>
            )}

            {/* Farm Egg Cracking Cleanly Over the Cazuela (Act 2 Beat 2) */}
            {!prefersReducedMotion && phase === 'toss' && tossCount === 2 && (
              <motion.div
                initial={{ opacity: 0, y: -124, scale: 0.84, rotate: -10 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  y: [-124, -84, -76, -92],
                  scale: [0.84, 1.06, 1.02, 0.92],
                  rotate: [-10, 4, -2, 6],
                }}
                transition={{ duration: 0.52, times: [0, 0.32, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute z-[29] w-[132px] h-[132px] flex items-center justify-center"
              >
                <img
                  src={crackedEggSrc}
                  alt="Huevo cascándose sobre la cazuela"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                />
              </motion.div>
            )}

            {/* Pot Lid Sealing Cazuela to Poach the Egg in Garlic-Paprika Steam (Act 3 -> Act 4) */}
            {(phase === 'cloche' || phase === 'burst') && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : { opacity: 0, y: -178, scaleX: 0.95, scaleY: 1.06 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 0, y: -120 }
                    : phase === 'cloche'
                    ? {
                        opacity: [0, 1, 1, 1, 1, 1],
                        y: [-178, -28, -36, -29, -37, -30],
                        rotate: [0, -2.2, 2.8, -3.0, 2.2, -1.0],
                        scaleX: [0.95, 1.07, 0.98, 1.03, 0.99, 1],
                        scaleY: [1.06, 0.92, 1.02, 0.97, 1.02, 1],
                      }
                    : {
                        opacity: [1, 1, 0],
                        y: [-30, -124, -176],
                        rotate: [0, -12, -20],
                        scale: [1, 1.05, 0.88],
                      }
                }
                transition={
                  phase === 'cloche'
                    ? { duration: 0.7, times: [0, 0.22, 0.42, 0.62, 0.82, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                }
                className="pointer-events-none absolute z-30 w-[178px] h-[178px] flex items-center justify-center"
              >
                <img
                  src={potLidSrc}
                  alt="Tapa para escalfar el huevo"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.92)]"
                />
              </motion.div>
            )}
          </>
        )}

        {/* ─── METHOD 14: EMPANADA (RODILLO SOBRE MASA + REPULGUE + HORNO DE PIEDRA) ─── */}
        {method === 'empanada' && (
          <>
            {/* ACT 1: Wooden Board & Stretched Dough + Falling Ingredients + Rolling Pin */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const spreadX = (idx - centerIndex) * 26;
                      const startX = (idx - centerIndex) * 66;
                      return (
                        <motion.div
                          key={`emp-drop-${ing.id}-${idx}`}
                          initial={{ y: -168, x: startX, scale: 1.14, opacity: 0, rotate: -18 }}
                          animate={{
                            y: [-168, -46, -8, 6],
                            x: [startX, spreadX * 1.04, spreadX * 0.72, spreadX * 0.55],
                            scale: [1.14, 1.0, 0.84, 0.58],
                            opacity: [0, 1, 1, 0],
                            rotate: [-18, -4, 10, 0],
                          }}
                          transition={{
                            duration: 0.38,
                            delay: 0.1 + idx * 0.15,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                {/* Rustic Cutting Board + Stretched Pale Dough Disc */}
                <motion.div
                  key={`emp-board-${impactPulse}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    impactPulse > 0
                      ? { scaleX: [1.03, 1], scaleY: [0.96, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[238px] h-[238px] flex items-center justify-center"
                >
                  <img
                    src={cuttingBoardSrc}
                    alt="Tabla de amasar empanada"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                  {/* Rolled Pale Dough Disc resting on the Board */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      whisking
                        ? { scaleX: [1, 1.14, 1.08], scaleY: [1, 0.92, 0.96] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.36, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                    style={{
                      background:
                        'radial-gradient(ellipse at 45% 40%, #fef3c7 0%, #fde68a 68%, #d97706 100%)',
                    }}
                    className="pointer-events-none absolute w-[124px] h-[66px] translate-y-[6px] rounded-full border-2 border-[#451a03]/80 shadow-[inset_0_-4px_8px_rgba(146,64,14,0.35)]"
                  />
                </motion.div>

                {/* Wooden Rolling Pin flattening the dough */}
                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 48, y: -56, rotate: -14 }}
                    animate={{
                      opacity: [0, 1, 1, 1],
                      x: [-28, 28, -28],
                      y: [-22, -10, -22],
                      rotate: [-16, -6, -16],
                    }}
                    transition={{ duration: 0.44, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[142px] h-[142px] flex items-center justify-center"
                  >
                    <img
                      src={rollingPinSrc}
                      alt="Rodillo de amasar"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.86)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 2: Folded Crimped Empanada + Baker's Peel Launching into Oven */}
            {phase === 'toss' && (
              <>
                <motion.div
                  key={`emp-peel-${tossCount}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 10 }
                      : tossCount === 1
                      ? { opacity: 0, y: 18, scale: 0.9 }
                      : { opacity: 1, x: 0, y: 10, scale: 1 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1, y: 10 }
                      : tossCount === 1
                      ? { opacity: 1, x: 0, y: 10, scale: [0.9, 1.04, 1] }
                      : {
                          opacity: [1, 1, 0],
                          x: [0, -16, 48],
                          y: [10, 4, -36],
                          scale: [1, 1.03, 0.72],
                          rotate: [0, -4, -10],
                        }
                  }
                  transition={{ duration: tossCount === 1 ? 0.34 : 0.46, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none relative z-20 w-[238px] h-[238px] flex items-center justify-center"
                >
                  <img
                    src={tossCount === 1 ? cuttingBoardSrc : pizzaPeelSrc}
                    alt="Pala de panadero"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[8px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                  <motion.div
                    initial={{ scale: 0.78, y: -14 }}
                    animate={{
                      scale: tossCount === 1 ? [0.78, 1.08, 1] : 1,
                      y: tossCount === 1 ? [ -14, 6, 2 ] : 2,
                    }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute w-[148px] h-[148px] flex items-center justify-center"
                  >
                    <img
                      src={empanadaRawSrc}
                      alt="Empanada con repulgue trenzado"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]"
                    />
                  </motion.div>
                </motion.div>
              </>
            )}

            {/* ACT 3 & ACT 4: Stone Hearth Oven Baking -> Golden Empanada Plated */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                {phase === 'cloche' && !pizzaBakedOut && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0.9, y: -14 } : { opacity: 0, y: 16, scale: 0.88 }}
                    animate={{ opacity: 1, y: -14, scale: [0.96, 1.02, 1] }}
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none relative z-20 w-[248px] h-[248px] flex items-center justify-center"
                  >
                    {!prefersReducedMotion && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ opacity: [0.58, 0.96, 0.65], scale: [0.95, 1.12, 0.98] }}
                        transition={{ duration: 0.42, repeat: Infinity, ease: 'easeInOut' }}
                        style={{
                          background:
                            'radial-gradient(circle, rgba(251,146,60,0.84) 0%, rgba(234,88,12,0.36) 50%, transparent 74%)',
                        }}
                        className="absolute w-[116px] h-[90px] -translate-x-[10px] translate-y-[16px] rounded-full"
                      />
                    )}
                    <img
                      src={stoneOvenSrc}
                      alt="Horno de piedra para empanada"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.92)]"
                    />
                  </motion.div>
                )}

                {(pizzaBakedOut || phase === 'burst') && (
                  <>
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1, y: 14 } : { opacity: 0, x: 42, y: 24, scale: 0.9 }}
                      animate={
                        prefersReducedMotion
                          ? { opacity: phase === 'burst' ? 0.32 : 1, y: 14, scale: phase === 'burst' ? 0.92 : 1 }
                          : phase === 'cloche'
                          ? { opacity: 1, x: 0, y: [22, 16, 18], scaleX: [0.94, 1.04, 1], scaleY: [0.94, 0.96, 1] }
                          : { opacity: 0.32, x: 0, y: 18, scale: 0.92 }
                      }
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute z-20 w-[216px] h-[216px] flex items-center justify-center"
                    >
                      <img
                        src={plateSrc}
                        alt="Plato de cerámica"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                      />
                    </motion.div>

                    {dishIcon && phase === 'cloche' && (
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1, y: 4 } : { opacity: 0, x: -46, y: -12, scale: 0.72 }}
                        animate={{ opacity: 1, x: 0, y: 6, scale: [0.72, 1.08, 1] }}
                        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute z-[26] w-[108px] h-[108px] flex items-center justify-center"
                      >
                        <DishIcon
                          src={dishIcon}
                          alt={dishName || 'Empanada recién horneada'}
                          draggable={false}
                          className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.88)]"
                        />
                      </motion.div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* ─── METHOD 15: EMPANADA GRANDE (BANDEJA GALLEGA + ENREJADO + HORNO + CORTE EN PORCIONES) ─── */}
        {method === 'empanada_grande' && (
          <>
            {/* ACT 1: Large Roasting Tray + Stretched Rectangular Pastry Sheet + Filling + Rolling Pin */}
            {phase === 'drop' && (
              <>
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[26]">
                  {!prefersReducedMotion &&
                    ingredients.slice(0, 3).map((ing, idx) => {
                      const target = platterSlotOffsets[idx] ?? { x: 0, y: 8 };
                      const startX = (idx - centerIndex) * 76;
                      return (
                        <motion.div
                          key={`empg-drop-${ing.id}-${idx}`}
                          initial={{ y: -172, x: startX, scale: 1.14, opacity: 0, rotate: -16 }}
                          animate={{
                            y: [-172, -48, target.y - 6, target.y + 4],
                            x: [startX, target.x * 1.04, target.x, target.x],
                            scale: [1.14, 1.0, 0.86, 0.62],
                            opacity: [0, 1, 1, 0],
                            rotate: [-16, -4, 8, 0],
                          }}
                          transition={{
                            duration: 0.4,
                            delay: 0.11 + idx * 0.15,
                            times: [0, 0.45, 0.82, 1],
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute w-[48px] h-[48px] flex items-center justify-center drop-shadow-[0_6px_12px_rgba(0,0,0,0.88)]"
                        >
                          <CookingIngredientIcon ingredient={ing} className="relative z-10 w-10 h-10" />
                        </motion.div>
                      );
                    })}
                </div>

                {/* Large Oven Roasting Tray with Wide Stretched Dough Sheet */}
                <motion.div
                  key={`empg-tray-${impactPulse}`}
                  initial={{ scale: 0.9, y: 18, opacity: 0 }}
                  animate={
                    impactPulse > 0
                      ? { scaleX: [1.03, 1], scaleY: [0.96, 1], y: [4, 0], opacity: 1 }
                      : { scale: 1, y: 0, opacity: 1 }
                  }
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-[252px] h-[252px] flex items-center justify-center"
                >
                  <img
                    src={platterSrc}
                    alt="Bandeja de horno para empanada grande"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                  />
                  {/* Wide Rectangular Galician Pastry Base Sheet */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      whisking
                        ? { scaleX: [1, 1.12, 1.06], scaleY: [1, 0.94, 0.98] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.36, repeat: whisking ? Infinity : 0, ease: 'easeInOut' }}
                    style={{
                      background:
                        'linear-gradient(155deg, #fffbeb 0%, #fde68a 58%, #d97706 100%)',
                    }}
                    className="pointer-events-none absolute w-[156px] h-[88px] translate-y-[4px] -rotate-[8deg] rounded-[14px] border-2 border-[#451a03]/85 shadow-[inset_0_-4px_8px_rgba(146,64,14,0.35)]"
                  />
                </motion.div>

                {/* Wooden Rolling Pin stretching the upper pastry sheet */}
                {!prefersReducedMotion && whisking && (
                  <motion.div
                    initial={{ opacity: 0, x: 54, y: -56, rotate: -14 }}
                    animate={{
                      opacity: [0, 1, 1, 1],
                      x: [-36, 36, -36],
                      y: [-22, -8, -22],
                      rotate: [-16, -6, -16],
                    }}
                    transition={{ duration: 0.44, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute z-[28] w-[148px] h-[148px] flex items-center justify-center"
                  >
                    <img
                      src={rollingPinSrc}
                      alt="Rodillo estirando la masa de la empanada grande"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.86)]"
                    />
                  </motion.div>
                )}
              </>
            )}

            {/* ACT 2: Whole Latticed Raw Empanada Grande + Golden Egg-Wash -> Heavy Tray Slides into Stone Oven */}
            {phase === 'toss' && (
              <motion.div
                key={`empg-launch-${tossCount}`}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 8 }
                    : tossCount === 1
                    ? { opacity: 0, y: 18, scale: 0.9 }
                    : { opacity: 1, x: 0, y: 8, scale: 1 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1, y: 8 }
                    : tossCount === 1
                    ? { opacity: 1, x: 0, y: 8, scale: [0.92, 1.04, 1] }
                    : {
                        opacity: [1, 1, 0],
                        x: [0, -14, 54],
                        y: [8, 2, -38],
                        scale: [1, 1.03, 0.72],
                        rotate: [0, -3, -9],
                      }
                }
                transition={{ duration: tossCount === 1 ? 0.36 : 0.48, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none relative z-20 w-[252px] h-[252px] flex items-center justify-center"
              >
                <img
                  src={platterSrc}
                  alt="Bandeja de empanada gallega"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain translate-y-[10px] drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                />
                <motion.div
                  initial={{ scale: 0.82, y: -12 }}
                  animate={{
                    scale: tossCount === 1 ? [0.82, 1.07, 1] : 1,
                    y: tossCount === 1 ? [-12, 4, 0] : 0,
                  }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute w-[184px] h-[184px] flex items-center justify-center"
                >
                  <img
                    src={empanadaGrandeRawSrc}
                    alt="Empanada grande entera con enrejado"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.85)]"
                  />
                  {/* Golden Egg-Wash Glaze Shimmer Sweep on Beat 1 */}
                  {!prefersReducedMotion && tossCount === 1 && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ x: -72, opacity: 0 }}
                      animate={{ x: [-72, 0, 72], opacity: [0, 0.85, 0] }}
                      transition={{ duration: 0.44, delay: 0.08, ease: 'easeInOut' }}
                      style={{
                        background:
                          'linear-gradient(115deg, transparent 10%, rgba(253,224,71,0.75) 50%, transparent 90%)',
                      }}
                      className="absolute w-[64px] h-[126px] rounded-full"
                    />
                  )}
                </motion.div>
              </motion.div>
            )}

            {/* ACT 3 & ACT 4: Blazing Stone Oven -> Golden Baked Empanada Grande + Portion Cross-Cut */}
            {(phase === 'cloche' || phase === 'burst') && (
              <>
                {phase === 'cloche' && !pizzaBakedOut && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0.9, y: -14 } : { opacity: 0, y: 16, scale: 0.88 }}
                    animate={{ opacity: 1, y: -14, scale: [0.96, 1.03, 1] }}
                    transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none relative z-20 w-[252px] h-[252px] flex items-center justify-center"
                  >
                    {!prefersReducedMotion && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ opacity: [0.6, 0.98, 0.68], scale: [0.95, 1.14, 0.98] }}
                        transition={{ duration: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                        style={{
                          background:
                            'radial-gradient(circle, rgba(251,146,60,0.86) 0%, rgba(234,88,12,0.38) 50%, transparent 74%)',
                        }}
                        className="absolute w-[122px] h-[94px] -translate-x-[10px] translate-y-[16px] rounded-full"
                      />
                    )}
                    <img
                      src={stoneOvenSrc}
                      alt="Horno de piedra horneando empanada grande"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="relative z-10 w-full h-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.92)]"
                    />
                  </motion.div>
                )}

                {(pizzaBakedOut || phase === 'burst') && (
                  <>
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1, y: 12 } : { opacity: 0, x: -48, y: 20, scale: 0.88 }}
                      animate={
                        prefersReducedMotion
                          ? { opacity: phase === 'burst' ? 0.32 : 1, y: 12, scale: phase === 'burst' ? 0.92 : 1 }
                          : phase === 'cloche'
                          ? { opacity: 1, x: 0, y: [20, 10, 14], scaleX: [0.94, 1.04, 1], scaleY: [0.94, 0.96, 1] }
                          : { opacity: 0.32, x: 0, y: 16, scale: 0.92 }
                      }
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute z-20 w-[252px] h-[252px] flex items-center justify-center"
                    >
                      <img
                        src={platterSrc}
                        alt="Bandeja de servir empanada grande"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.92)]"
                      />
                    </motion.div>

                    {phase === 'cloche' && (
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1, y: 2 } : { opacity: 0, x: -48, y: 6, scale: 0.8 }}
                        animate={{ opacity: 1, x: 0, y: 2, scale: [0.8, 1.06, 1] }}
                        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                        className="pointer-events-none absolute z-[26] w-[188px] h-[188px] flex items-center justify-center"
                      >
                        <img
                          src={empanadaGrandeBakedSrc}
                          alt={dishName || 'Empanada grande recién horneada'}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.9)]"
                        />
                      </motion.div>
                    )}

                    {/* Chef's Knife Slicing Crisp Portions Across the Baked Empanada Grande */}
                    {!prefersReducedMotion && phase === 'cloche' && sliceSlash && (
                      <>
                        <motion.div
                          initial={{ opacity: 0, x: 64, y: -56, rotate: 24 }}
                          animate={{
                            opacity: [0, 1, 1, 0],
                            x: [64, -8, -48],
                            y: [-56, -4, 24],
                            rotate: [24, -12, -26],
                          }}
                          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute z-[31] w-[146px] h-[146px] flex items-center justify-center"
                        >
                          <img
                            src={knifeSrc}
                            alt="Cuchillo cortando porciones de empanada"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.88)]"
                          />
                        </motion.div>
                        <motion.div
                          aria-hidden="true"
                          initial={{ scaleX: 0.15, opacity: 0.96, rotate: -18 }}
                          animate={{ scaleX: 1.35, opacity: 0 }}
                          transition={{ duration: 0.28, ease: 'easeOut' }}
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, #fef08a 50%, transparent 100%)',
                          }}
                          className="pointer-events-none absolute z-[32] w-[170px] h-[4px] rounded-full"
                        />
                      </>
                    )}
                  </>
                )}
              </>
            )}
          </>
        )}

        {/* Dual Expanding Rarity Shockwaves + 8 Radial Starburst Sparkles on Reveal */}
        {!prefersReducedMotion && phase === 'burst' && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.25, opacity: 0.98 }}
              animate={{ scale: 2.45, opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{
                borderColor: rStyle.ring,
                boxShadow: `0 0 28px ${rStyle.aura}`,
              }}
              className="pointer-events-none absolute w-[150px] h-[150px] rounded-full border-4 z-40"
            />
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.18, opacity: 0.85 }}
              animate={{ scale: 1.9, opacity: 0 }}
              transition={{ duration: 0.44, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              style={{ borderColor: '#fffbeb' }}
              className="pointer-events-none absolute w-[136px] h-[136px] rounded-full border-2 z-40"
            />
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 2.0, opacity: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{
                background: `radial-gradient(circle, ${rStyle.glow} 0%, transparent 70%)`,
              }}
              className="pointer-events-none absolute w-[156px] h-[156px] rounded-full z-[35]"
            />

            {/* 8 Radial Starburst Sparks */}
            {BURST_SPARK_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const dist = idx % 2 === 0 ? 128 : 96;
              return (
                <motion.span
                  key={deg}
                  aria-hidden="true"
                  initial={{ x: 0, y: -18, scale: 0.3, opacity: 1 }}
                  animate={{
                    x: Math.cos(rad) * dist,
                    y: -18 + Math.sin(rad) * dist,
                    scale: [0.3, 1.25, 0],
                    opacity: [1, 1, 0],
                    rotate: deg + 90,
                  }}
                  transition={{ duration: 0.58, delay: 0.03, ease: [0.16, 1, 0.3, 1] }}
                  style={{ backgroundColor: idx % 2 === 0 ? rStyle.ring : '#fef08a' }}
                  className="pointer-events-none absolute w-2.5 h-2.5 rotate-45 border border-[#281004] z-40"
                />
              );
            })}
          </>
        )}

        {/* GRAND DISH SPOTLIGHT REVEAL */}
        {phase === 'burst' && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1, scale: 1, y: -22 } : { opacity: 0, scale: 0.28, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: -24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 18, mass: 0.8 }}
            className="pointer-events-none absolute z-40 flex flex-col items-center"
          >
            {/* Radiant dish halo (pure radial gradient, zero filter blur) */}
            <div className="relative w-[114px] h-[114px] flex items-center justify-center">
              <motion.div
                aria-hidden="true"
                animate={prefersReducedMotion ? undefined : { scale: [0.95, 1.1, 0.95], opacity: [0.78, 1, 0.78] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  background: `radial-gradient(circle, ${rStyle.aura} 0%, transparent 72%)`,
                }}
                className="absolute -inset-2 rounded-full"
              />
              <img
                src="/src/assets/images/kitchen_orb_plate.webp"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.95)]"
              />
              {dishIcon ? (
                <DishIcon
                  src={dishIcon}
                  alt={dishName || 'Plato cocinado'}
                  draggable={false}
                  className="relative z-10 w-[72px] h-[72px] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                />
              ) : (
                <Sparkles className="relative z-10 w-10 h-10 text-[#fde047]" />
              )}

              {/* Rarity emblem crest */}
              <span
                className={`absolute -bottom-1 right-0 z-20 px-2 py-0.5 rounded-[4px] bg-gradient-to-b ${rStyle.badgeBg} border ${rStyle.badgeBorder} ${rStyle.badgeText} font-mono font-black text-[10px] tracking-wider shadow-[0_3px_8px_rgba(0,0,0,0.9)]`}
              >
                {rarity}
              </span>
            </div>

            {/* Dish title nameplate */}
            {dishName && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14, duration: 0.22 }}
                className="mt-2 px-3.5 py-1 rounded-[5px] bg-[#1e0a03]/95 border border-[#d9b465] shadow-[0_6px_14px_rgba(0,0,0,0.92)] max-w-[260px]"
              >
                <span className="block font-serif font-black text-[12.5px] text-[#fef3c7] tracking-wide truncate text-center">
                  {dishName}
                </span>
              </motion.div>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* Bottom 4-step segmented medieval progression bar */}
      <div className="relative z-30 mt-3 flex items-center gap-1.5" aria-hidden="true">
        {(['drop', 'toss', 'cloche', 'burst'] as CookingPhase[]).map((stepKey, i) => {
          const activeIdx = ['drop', 'toss', 'cloche', 'burst'].indexOf(phase);
          const done = i <= activeIdx;
          const isCurrent = i === activeIdx;
          return (
            <span
              key={stepKey}
              className={`h-1.5 rounded-[2px] border transition-all duration-200 ${
                done
                  ? isCurrent && isHighRarity && phase === 'burst'
                    ? 'w-8 bg-[#fde047] border-[#fffbeb] shadow-[0_0_10px_rgba(253,224,71,0.95)]'
                    : 'w-7 bg-[#fbbf24] border-[#fef3c7]/80 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                  : 'w-4 bg-[#2a1207]/90 border-[#78350f]/70'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
