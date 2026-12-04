import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import {
  COOKING_INGREDIENTS,
  CookingIngredient,
  INGREDIENT_CATEGORIES,
  IngredientCategory,
  loadTavernCookingStock,
  saveTavernCookingStock,
  TavernCookingStock,
} from '../data/cookingData';
import {
  BAR_SIGNATURE_COCKTAILS,
  BarAffectionData,
  BarCocktailRecipe,
  findExactBarCocktail,
  findSuggestedBarCocktails,
  getAllBarCocktailCatalog,
  loadBarAffection,
  loadDiscoveredCocktails,
  saveBarAffection,
  saveDiscoveredCocktails,
  TOTAL_BAR_SIGNATURES,
} from '../data/barCocktailsData';
import { formatIngredientBonus } from '../data/cookingModularBuffs';
import { DND_DAMAGE_TYPES_REGISTRY } from '../types/dndCombatDamage';
import { getTodayDateKey } from '../data/heroAffinityData';
import { safeStorage } from '../utils/storage';
import { CookingIngredientIcon } from './CookingIngredientIcon';
import { DishIcon } from './DishIcon';
import { BarMixingAnimation } from './BarMixingAnimation';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Wine,
  X,
} from 'lucide-react';

interface TavernBarViewProps {
  onClose: () => void;
}

const FREE_RATIONS_DATE_KEY = 'cdd_kitchen_free_rations_date_v1';

// Misma geometría orbital exacta del Fogón de Icespear
const ORBIT_RADIUS_PX = 108;
const ORBIT_CENTER_Y = 48;

const BAR_INGREDIENT_CATEGORIES = INGREDIENT_CATEGORIES.filter(
  (cat) => cat.id !== 'monstruos'
);

const getOrbitalPositionStyle = (
  index: number,
  total: number,
  radiusPx = ORBIT_RADIUS_PX,
  centerY = ORBIT_CENTER_Y
) => {
  if (total <= 0) return { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' };
  const angle = (2 * Math.PI * index) / total - Math.PI / 2;
  const offsetX = radiusPx * Math.cos(angle);
  const offsetY = radiusPx * Math.sin(angle);
  return {
    left: `calc(50% + ${offsetX.toFixed(2)}px)`,
    top: `calc(${centerY}% + ${offsetY.toFixed(2)}px)`,
    transform: 'translate(-50%, -50%)',
  };
};

const CategoryOrbIconImg: React.FC<{ src: string; alt: string; className: string }> = ({
  src,
  alt,
  className,
}) => (
  <img
    src={src}
    alt={alt}
    referrerPolicy="no-referrer"
    draggable={false}
    className={className}
  />
);

export const TavernBarView: React.FC<TavernBarViewProps> = ({ onClose }) => {
  const { gold, addGold, addShelfItem, openItemSource } = useGame();

  const [viewMode, setViewMode] = useState<'categories' | 'ingredients'>('categories');
  const [selectedCategory, setSelectedCategory] = useState<IngredientCategory>('especias');

  const [slots, setSlots] = useState<
    [CookingIngredient | null, CookingIngredient | null, CookingIngredient | null]
  >([null, null, null]);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);

  // Stock compartido directamente con la Despensa de la cocina
  const [stock, setStock] = useState<TavernCookingStock>(() => loadTavernCookingStock());
  const [affection, setAffection] = useState<BarAffectionData>(() => loadBarAffection());
  const [discoveredCocktails, setDiscoveredCocktails] = useState<string[]>(() =>
    loadDiscoveredCocktails()
  );

  // Modales
  const [isRecipeBookOpen, setIsRecipeBookOpen] = useState(false);
  const [bookFilter, setBookFilter] = useState<string>('todos');
  const [bookSearch, setBookSearch] = useState<string>('');
  const [bookPageLimit, setBookPageLimit] = useState<number>(50);
  const [isPantryOpen, setIsPantryOpen] = useState(false);
  const [isAffectionModalOpen, setIsAffectionModalOpen] = useState(false);
  const [quickBuyModal, setQuickBuyModal] = useState<{
    recipeName: string;
    recipeIcon: string;
    ingredients: CookingIngredient[];
    batchCount: number;
  } | null>(null);
  const [rationsClaimedToday, setRationsClaimedToday] = useState<boolean>(
    () => safeStorage.getItem(FREE_RATIONS_DATE_KEY) === getTodayDateKey()
  );

  const discoveredSet = useMemo(() => new Set(discoveredCocktails), [discoveredCocktails]);

  const catalog = useMemo(() => getAllBarCocktailCatalog(), []);

  const filteredCocktails = useMemo(() => {
    if (!isRecipeBookOpen) return [];
    const q = bookSearch.trim().toLowerCase();
    return catalog
      .filter((c) => {
        if (bookFilter !== 'todos' && c.damageConversion.to !== bookFilter) {
          return false;
        }
        if (q) {
          const ingNames = (c.specificIngredientIds || [])
            .map((id) => COOKING_INGREDIENTS.find((i) => i.id === id)?.name.toLowerCase() || '')
            .join(' ');
          return (
            c.name.toLowerCase().includes(q) ||
            c.drinkCategory.toLowerCase().includes(q) ||
            c.buffBadge.toLowerCase().includes(q) ||
            c.damageConversion.label.toLowerCase().includes(q) ||
            c.lore.toLowerCase().includes(q) ||
            ingNames.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aSig = BAR_SIGNATURE_COCKTAILS.some((s) => s.id === a.id) ? 1 : 0;
        const bSig = BAR_SIGNATURE_COCKTAILS.some((s) => s.id === b.id) ? 1 : 0;
        if (aSig !== bSig) return bSig - aSig;
        const aDisc = discoveredSet.has(a.id) ? 1 : 0;
        const bDisc = discoveredSet.has(b.id) ? 1 : 0;
        return bDisc - aDisc;
      });
  }, [isRecipeBookOpen, catalog, bookFilter, bookSearch, discoveredSet]);

  useEffect(() => {
    setBookPageLimit(50);
  }, [bookFilter, bookSearch]);

  const [mixQuantity, setMixQuantity] = useState<number>(1);
  const [isMixingAnimation, setIsMixingAnimation] = useState(false);
  const [mixingSession, setMixingSession] = useState<{
    ingredients: CookingIngredient[];
    cocktail: BarCocktailRecipe;
    quantity: number;
  } | null>(null);
  const [mixedResult, setMixedResult] = useState<{
    cocktail: BarCocktailRecipe;
    baseQuantity: number;
    bonusDrinks: number;
    totalCount: number;
    affectionGain: number;
  } | null>(null);

  const [barNotice, setBarNotice] = useState<string | null>(null);
  const barNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showNotice = (msg: string) => {
    if (barNoticeTimer.current) clearTimeout(barNoticeTimer.current);
    setBarNotice(msg);
    barNoticeTimer.current = setTimeout(() => setBarNotice(null), 2600);
  };

  useEffect(() => {
    saveTavernCookingStock(stock);
  }, [stock]);

  useEffect(() => {
    saveBarAffection(affection);
  }, [affection]);

  useEffect(() => {
    saveDiscoveredCocktails(discoveredCocktails);
  }, [discoveredCocktails]);

  const slottedIngredients = useMemo(
    () => slots.filter((s): s is CookingIngredient => s !== null),
    [slots]
  );
  const canMix = slottedIngredients.length >= 1;
  const maxAvailableToMix = useMemo(() => {
    if (slottedIngredients.length === 0) return 0;
    return Math.min(...slottedIngredients.map((ing) => stock[ing.id] || 0));
  }, [slottedIngredients, stock]);
  const maxMixableQuantity = Math.max(1, maxAvailableToMix);

  useEffect(() => {
    if (!canMix) {
      setMixQuantity(1);
    } else {
      setMixQuantity((prev) => Math.max(1, Math.min(prev, maxMixableQuantity)));
    }
  }, [canMix, maxMixableQuantity]);

  const previewCocktail: BarCocktailRecipe | null = useMemo(
    () => (canMix ? findExactBarCocktail(slottedIngredients) : null),
    [canMix, slottedIngredients]
  );

  const suggestedCocktails: BarCocktailRecipe[] = useMemo(
    () =>
      !previewCocktail && slottedIngredients.length > 0
        ? findSuggestedBarCocktails(slottedIngredients, 3)
        : [],
    [previewCocktail, slottedIngredients]
  );

  const categoryIngredients = COOKING_INGREDIENTS.filter(
    (ing) => ing.category === selectedCategory
  );

  const handleHeaderBack = () => {
    sound.playSFX('click');
    if (viewMode === 'ingredients') {
      setViewMode('categories');
      return;
    }
    onClose();
  };

  const handleSelectCategory = (catId: IngredientCategory) => {
    sound.playSFX('click');
    setSelectedCategory(catId);
    setViewMode('ingredients');
  };

  const handleSelectIngredient = (ingredient: CookingIngredient) => {
    const alreadyOnCounter = slots.some((s) => s?.id === ingredient.id);
    if (alreadyOnCounter) {
      sound.playSFX('hurt');
      showNotice('No repitas ingrediente: pon uno distinto en cada vaso.');
      return;
    }

    const currentCount = stock[ingredient.id] || 0;
    if (currentCount <= 0) {
      sound.playSFX('hurt');
      showNotice(`¡Agotado! Consulta dónde conseguir ${ingredient.name}.`);
      openItemSource({
        id: ingredient.id,
        name: ingredient.name,
        icon: ingredient.icon.startsWith('/') ? ingredient.icon : undefined,
        emoji: ingredient.icon.startsWith('/') ? undefined : ingredient.icon,
        categoryHint: 'cooking_ingredient',
        ownedCountOverride: 0,
      });
      return;
    }

    sound.playSFX('click');
    const newSlots: [
      CookingIngredient | null,
      CookingIngredient | null,
      CookingIngredient | null,
    ] = [...slots];
    newSlots[activeSlotIndex] = ingredient;
    setSlots(newSlots);

    const nextEmpty = newSlots.findIndex((s) => s === null);
    if (nextEmpty !== -1) {
      setActiveSlotIndex(nextEmpty);
    } else {
      setActiveSlotIndex((activeSlotIndex + 1) % 3);
    }

    showNotice(`¡${ingredient.name} añadido a la coctelera!`);
  };

  const handleRemoveSlot = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    const newSlots: [
      CookingIngredient | null,
      CookingIngredient | null,
      CookingIngredient | null,
    ] = [...slots];
    newSlots[index] = null;
    setSlots(newSlots);
    setActiveSlotIndex(index);
  };

  const handleClearCounter = () => {
    sound.playSFX('click');
    setSlots([null, null, null]);
    setActiveSlotIndex(0);
  };

  const handleMixCocktail = () => {
    if (!canMix) return;

    const uniqueSlotIds = new Set(slottedIngredients.map((s) => s.id));
    if (uniqueSlotIds.size < slottedIngredients.length) {
      sound.playSFX('hurt');
      showNotice('Cada hueco debe tener un ingrediente distinto.');
      return;
    }

    const cocktail = findExactBarCocktail(slottedIngredients);
    if (!cocktail) {
      sound.playSFX('hurt');
      showNotice('Elige una receta real de cóctel o alcohol para preparar.');
      return;
    }

    const qty = Math.max(1, Math.min(mixQuantity, maxMixableQuantity));
    const neededCounts: Record<string, number> = {};
    for (const slot of slottedIngredients) {
      neededCounts[slot.id] = (neededCounts[slot.id] || 0) + qty;
    }

    for (const [id, count] of Object.entries(neededCounts)) {
      if ((stock[id] || 0) < count) {
        sound.playSFX('hurt');
        setQuickBuyModal({
          recipeName: cocktail.name,
          recipeIcon: cocktail.icon,
          ingredients: slottedIngredients,
          batchCount: Math.max(1, mixQuantity),
        });
        showNotice('¡Faltan ingredientes en la despensa!');
        return;
      }
    }

    const newStock = { ...stock };
    for (const [id, count] of Object.entries(neededCounts)) {
      newStock[id] = Math.max(0, (newStock[id] || 0) - count);
    }
    setStock(newStock);

    setMixingSession({ ingredients: slottedIngredients, cocktail, quantity: qty });
    setIsMixingAnimation(true);
  };

  const handleFinishMixingAnimation = () => {
    const activeSession = mixingSession;
    setIsMixingAnimation(false);
    setMixingSession(null);
    if (!activeSession) return;

    const { cocktail, quantity } = activeSession;
    let bonusDrinks = 0;
    for (let i = 0; i < quantity; i++) {
      if (Math.random() < 0.2) bonusDrinks += 1;
    }
    const countToAdd = quantity + bonusDrinks;

    addShelfItem({
      id: cocktail.shelfItemId,
      name: cocktail.name,
      category: 'food',
      count: countToAdd,
      icon: cocktail.icon,
      rarity: cocktail.rarity,
      description: `${cocktail.lore} [${cocktail.damageConversion.label}]: ${cocktail.buffDescription}`,
      priceGold:
        cocktail.rarity === 'UR'
          ? 620
          : cocktail.rarity === 'SSR'
            ? 460
            : cocktail.rarity === 'SR'
              ? 260
              : 160,
    });

    const singleAffGain =
      cocktail.rarity === 'UR'
        ? 160
        : cocktail.rarity === 'SSR'
          ? 120
          : cocktail.rarity === 'SR'
            ? 80
            : 50;
    const affGain = singleAffGain * quantity;
    setAffection((prev) => {
      const nextPts = prev.points + affGain;
      const nextLvl = Math.floor(nextPts / 200) + 1;
      return {
        ...prev,
        points: nextPts,
        level: Math.max(prev.level, nextLvl),
      };
    });

    if (!discoveredSet.has(cocktail.id)) {
      setDiscoveredCocktails((prev) => [...prev, cocktail.id]);
    }

    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#38bdf8', '#f59e0b', '#a855f7', '#10b981'],
      });
    } catch {
      // Safe fallback
    }
    sound.playSFX('coin');

    setMixedResult({
      cocktail,
      baseQuantity: quantity,
      bonusDrinks,
      totalCount: countToAdd,
      affectionGain: affGain,
    });

    setMixQuantity(1);
    setSlots([null, null, null]);
    setActiveSlotIndex(0);
  };

  const handleAutoFillCocktail = (cocktail: BarCocktailRecipe) => {
    const ids = cocktail.specificIngredientIds || [];
    const chosen = ids
      .map((id) => COOKING_INGREDIENTS.find((i) => i.id === id) || null)
      .slice(0, 3);
    if (chosen.some(Boolean)) {
      sound.playSFX('click');
      setSlots([chosen[0] || null, chosen[1] || null, chosen[2] || null]);
      setIsRecipeBookOpen(false);
      showNotice(`¡Ingredientes de ${cocktail.name} listos en la barra!`);
    }
  };

  const handleBuyIngredient = (ingredient: CookingIngredient) => {
    if (ingredient.category === 'monstruos') {
      sound.playSFX('hurt');
      showNotice('Los ingredientes de monstruo solo se consiguen derrotando enemigos.');
      return;
    }
    if (gold < ingredient.priceGold) {
      sound.playSFX('hurt');
      showNotice('¡No tienes suficiente oro para comprar este ingrediente!');
      return;
    }
    sound.playSFX('coin');
    addGold(-ingredient.priceGold);
    setStock((prev) => ({
      ...prev,
      [ingredient.id]: (prev[ingredient.id] || 0) + 1,
    }));
  };

  const handleConfirmQuickBuy = () => {
    if (!quickBuyModal) return;
    const { ingredients, batchCount, recipeName } = quickBuyModal;
    const toBuy: Array<{ ing: CookingIngredient; qty: number; cost: number }> = [];
    let totalCost = 0;
    let hasUnbuyableMonster = false;

    for (const ing of ingredients) {
      const owned = stock[ing.id] || 0;
      const missing = Math.max(0, batchCount - owned);
      if (missing <= 0) continue;
      if (ing.category === 'monstruos') {
        hasUnbuyableMonster = true;
        continue;
      }
      const cost = missing * ing.priceGold;
      toBuy.push({ ing, qty: missing, cost });
      totalCost += cost;
    }

    if (toBuy.length === 0) {
      sound.playSFX('hurt');
      showNotice(
        hasUnbuyableMonster
          ? 'Los ingredientes de monstruo solo se consiguen derrotando enemigos.'
          : '¡Ya tienes todos los ingredientes necesarios!'
      );
      setQuickBuyModal(null);
      return;
    }

    if (gold < totalCost) {
      sound.playSFX('hurt');
      showNotice(`¡Oro insuficiente! Necesitas ${totalCost.toLocaleString('es-ES')} de oro.`);
      return;
    }

    sound.playSFX('coin');
    addGold(-totalCost);
    setStock((prev) => {
      const next = { ...prev };
      for (const entry of toBuy) {
        next[entry.ing.id] = (next[entry.ing.id] || 0) + entry.qty;
      }
      return next;
    });
    if (!hasUnbuyableMonster) {
      setMixQuantity(batchCount);
    }
    setQuickBuyModal(null);
    showNotice(
      hasUnbuyableMonster
        ? `Comprados ingredientes (-${totalCost.toLocaleString('es-ES')} Oro). Faltan materiales de monstruo.`
        : `¡Ingredientes comprados para ${recipeName} ×${batchCount}!`
    );
  };

  const handleClaimFreeRations = () => {
    const today = getTodayDateKey();
    if (rationsClaimedToday || safeStorage.getItem(FREE_RATIONS_DATE_KEY) === today) {
      setRationsClaimedToday(true);
      sound.playSFX('hurt');
      showNotice('Ya has reclamado tus raciones diarias de hoy. ¡Vuelve mañana!');
      return;
    }

    sound.playSFX('powerup');
    const updated = { ...stock };
    COOKING_INGREDIENTS.forEach((ing) => {
      if (ing.category === 'monstruos') return;
      updated[ing.id] = (updated[ing.id] || 0) + 2;
    });
    setStock(updated);
    safeStorage.setItem(FREE_RATIONS_DATE_KEY, today);
    setRationsClaimedToday(true);
    showNotice('¡+2 de cada ingrediente normal añadidos a la despensa compartida!');
  };

  const previewTargetMeta = previewCocktail
    ? DND_DAMAGE_TYPES_REGISTRY[previewCocktail.damageConversion.to]
    : null;

  return (
    <div className="absolute inset-0 w-full h-full bg-[#160a04] text-[#fef3c7] flex flex-col justify-between overflow-hidden select-none z-50 animate-fade-in font-sans">
      {/* Fondo ilustrado de la Barra de la Taberna + marco de bodega en arco */}
      <img
        src="/assets/backgrounds/barra_taverna.webp"
        alt="Barra de la Taberna de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none z-0 brightness-[0.52] saturate-110"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(28,12,5,0.28) 0%, rgba(18,7,2,0.78) 62%, rgba(12,4,1,0.95) 100%)',
        }}
      />
      {/* Arco ornamental de roble y latón encuadrando el carrusel igual que el Fogón */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-[60px] bottom-[198px] rounded-t-[180px] rounded-b-[28px] border-[4px] border-[#5C2E14] shadow-[inset_0_0_45px_rgba(0,0,0,0.75),0_0_0_2px_#E5A93B] bg-[#1b0b04]/45 z-0"
      />

      {/* Aviso temporal */}
      {barNotice && (
        <div
          role="status"
          className="absolute top-[64px] left-1/2 -translate-x-1/2 z-40 w-[min(90%,340px)] min-h-[46px] px-3 py-2 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-center gap-2 animate-fade-in"
        >
          <span className="w-6 h-6 rounded-full border-2 border-[#2A1004] bg-[#0e7490] text-white flex items-center justify-center shrink-0">
            <Wine className="w-3.5 h-3.5" />
          </span>
          <span className="font-serif font-black text-[10.5px] text-[#281004] leading-tight text-center">
            {barNotice}
          </span>
        </div>
      )}

      {/* 1. CABECERA PLANA SOBRE EL ARCO */}
      <header className="relative z-20 w-full pt-2.5 pb-1.5 px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleHeaderBack}
          className="w-10 h-10 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform shrink-0"
          title={viewMode === 'categories' ? 'Volver a la Taberna' : 'Volver a Categorías'}
          aria-label="Volver"
        >
          {viewMode === 'categories' ? (
            <ChevronLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          ) : (
            <ArrowLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          )}
        </button>

        {/* Placa Central: Título "Barra de la Taberna" y Maestría */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsAffectionModalOpen(true);
          }}
          className="flex-1 max-w-[218px] h-[44px] px-3 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-transform"
          title="Ver Maestría de la Barra"
        >
          <span className="font-serif font-black text-[12px] text-[#281004] leading-none tracking-tight whitespace-nowrap">
            Barra de la Taberna
          </span>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-[#5A3114] leading-none">
            <Heart className="w-3 h-3 text-[#B93829] fill-[#B93829]" />
            <span className="font-mono tabular-nums font-black text-[#281004]">
              {affection.points.toLocaleString('en-US')}
            </span>
            <span aria-hidden="true" className="text-[#8A5A32]">·</span>
            <span className="font-serif font-black text-[#7C2D12]">Nv.{affection.level}</span>
          </div>
        </button>

        {/* Botón Derecho: Despensa Compartida */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsPantryOpen(true);
          }}
          className="h-[42px] px-3 rounded-[9px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform cursor-pointer shrink-0"
          title="Despensa de Ingredientes"
        >
          <ShoppingBag className="w-4 h-4 text-[#240F04] shrink-0" strokeWidth={2.5} />
          <span className="font-serif font-black text-[10.5px] text-[#240F04] tracking-tight whitespace-nowrap">
            Despensa
          </span>
        </button>
      </header>

      {/* 2. RUEDA ORBITAL EN LA BARRA */}
      <section className="relative z-10 flex-1 w-full flex flex-col items-center justify-center overflow-hidden">
        {/* Aro orbital limpio */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-70">
          <circle
            cx="50%"
            cy={`${ORBIT_CENTER_Y}%`}
            r={ORBIT_RADIUS_PX}
            fill="none"
            stroke="#E5A93B"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle
            cx="50%"
            cy={`${ORBIT_CENTER_Y}%`}
            r={ORBIT_RADIUS_PX - 11}
            fill="none"
            stroke={previewTargetMeta ? previewTargetMeta.colorHex : '#38bdf8'}
            strokeWidth="1.5"
            strokeOpacity="0.65"
          />
        </svg>

        {/* Emblema central en la órbita (muestra elemento destino al tener ingredientes) */}
        <div
          style={{ top: `${ORBIT_CENTER_Y}%` }}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-[82px] h-[82px] rounded-full mat-wood-dark bg-[#241006]/85 border-2 border-[#E5A93B]/75 shadow-[inset_0_2px_8px_rgba(0,0,0,0.7),0_0_22px_rgba(229,169,59,0.2)] flex flex-col items-center justify-center px-1 text-center"
        >
          {previewCocktail ? (
            <>
              <DishIcon
                src={previewCocktail.icon}
                alt={previewCocktail.name}
                className="w-11 h-11 object-contain"
              />
              <span className="text-[8px] font-mono font-black text-[#FEF08A] leading-none truncate max-w-[74px]">
                {previewCocktail.damageConversion.label}
              </span>
            </>
          ) : (
            <>
              <Wine className="w-7 h-7 text-[#E5A93B]" />
              <span className="mt-1 text-[8.5px] font-serif font-black text-[#FDE68A] leading-tight">
                Coctelería
              </span>
            </>
          )}
        </div>

        {/* VIEW 1: CATEGORÍAS EN ÓRBITA */}
        {viewMode === 'categories' && (
          <div className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in">
            {BAR_INGREDIENT_CATEGORIES.map((cat, idx) => {
              const pos = getOrbitalPositionStyle(idx, BAR_INGREDIENT_CATEGORIES.length);

              return (
                <button
                  key={cat.id}
                  type="button"
                  style={{ ...pos, animationDelay: `${idx * 45}ms` }}
                  onClick={() => handleSelectCategory(cat.id)}
                  className="absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none"
                >
                  <div className="relative w-[56px] h-[56px] rounded-full border-2 mat-wood-dark bg-[#3D1D0D] border-[#C88D32] shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108">
                    <CategoryOrbIconImg
                      src={cat.imageIcon}
                      alt={cat.name}
                      className="w-8 h-8 object-contain"
                    />
                  </div>

                  <span className="mt-1 px-1.5 py-[1px] rounded mat-wood-dark bg-[#2A1407]/90 border border-[#4A2511] font-serif text-[10px] font-black text-center text-[#FEF3C7] max-w-[78px] truncate">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* VIEW 2: INGREDIENTES EN ÓRBITA */}
        {viewMode === 'ingredients' && (
          <div
            key={`ing-${selectedCategory}`}
            className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in"
          >
            {categoryIngredients.map((ing, idx) => {
              const pos = getOrbitalPositionStyle(idx, categoryIngredients.length);
              const count = stock[ing.id] || 0;
              const isSelected = slots.some((s) => s?.id === ing.id);

              return (
                <button
                  key={ing.id}
                  type="button"
                  style={{ ...pos, animationDelay: `${idx * 45}ms` }}
                  onClick={() => handleSelectIngredient(ing)}
                  className="absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none"
                >
                  <div
                    className={`relative w-[56px] h-[56px] rounded-full border-2 shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108 ${
                      count > 0 ? '' : 'grayscale opacity-65'
                    } ${
                      isSelected
                        ? 'mat-wood-oak bg-[#522712] border-[#FACC15] ring-2 ring-[#FACC15] scale-105'
                        : 'mat-wood-dark bg-[#3D1D0D] border-[#C88D32]'
                    }`}
                  >
                    <div className="w-9 h-9 flex items-center justify-center">
                      <CookingIngredientIcon ingredient={ing} className="w-8 h-8" />
                    </div>

                    {isSelected && (
                      <span
                        title="Ya en la barra"
                        className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white flex items-center justify-center shadow-[0_2px_0_#160702]"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                      </span>
                    )}

                    <span
                      className={`absolute -bottom-1 -right-1 z-20 min-w-[20px] h-[18px] px-1 rounded-full border-2 border-[#1A0A04] font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702] ${
                        count > 0
                          ? 'mat-brass bg-[#E5A93B] text-[#240F04]'
                          : 'mat-wood-dark bg-[#3B2920] text-[#D6D3D1]'
                      }`}
                    >
                      {count}
                    </span>
                  </div>

                  <span className="mt-1 px-1.5 py-[1px] rounded mat-wood-dark bg-[#2A1407]/90 border border-[#4A2511] font-serif text-[9px] font-bold text-center text-[#FEF3C7] max-w-[80px] leading-tight line-clamp-2">
                    {ing.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. BARRA INFERIOR: MOSTRADOR DE ROBLE Y BOTONES PLANOS */}
      <div className="relative z-20 w-full pt-1 pb-3 px-3 flex flex-col items-center">
        {/* Selector de Cantidad */}
        {previewCocktail && (
          <div className="w-full max-w-[356px] h-[40px] mb-1.5 px-3 rounded-[9px] mat-wood-oak bg-[#4A2511] border-2 border-[#1B0A03] shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#140702] flex items-center justify-between gap-2 animate-fade-in">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-serif font-black text-[11px] text-[#FEF3C7] whitespace-nowrap">
                Cantidad a servir
              </span>
              <span className="font-mono tabular-nums text-[9.5px] font-bold text-[#FDE68A] whitespace-nowrap">
                (Máx {maxAvailableToMix})
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setMixQuantity((q) => Math.max(1, q - 1));
                }}
                disabled={mixQuantity <= 1 || isMixingAnimation}
                aria-label="Reducir cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Minus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <div className="w-[44px] h-[26px] rounded-[6px] mat-wood-dark bg-[#2B1307] border-2 border-[#1B0A03] flex items-center justify-center">
                <input
                  type="number"
                  min={1}
                  max={maxMixableQuantity}
                  value={mixQuantity}
                  disabled={isMixingAnimation}
                  aria-label="Cantidad de bebidas"
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setMixQuantity(1);
                      return;
                    }
                    setMixQuantity(Math.max(1, Math.min(parsed, maxMixableQuantity)));
                  }}
                  className="w-full h-full bg-transparent text-center font-mono tabular-nums font-black text-[11.5px] text-[#FEF3C7] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setMixQuantity((q) => Math.min(maxMixableQuantity, q + 1));
                }}
                disabled={mixQuantity >= maxMixableQuantity || isMixingAnimation}
                aria-label="Aumentar cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Plus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setMixQuantity(maxMixableQuantity);
                }}
                disabled={maxAvailableToMix <= 1 || mixQuantity >= maxMixableQuantity || isMixingAnimation}
                className="px-2 h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-55 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <span className="font-serif font-black text-[9.5px] uppercase tracking-tight text-[#240F04]">
                  Máx
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Vista previa del cóctel real o sugerencias reales */}
        <div className="w-full max-w-[356px] mb-1.5">
          {previewCocktail ? (
            <div className="w-full min-h-[48px] px-3 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <DishIcon
                  src={previewCocktail.icon}
                  alt={previewCocktail.name}
                  className="w-8 h-8 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className="font-serif font-black text-[11px] text-[#281004] truncate">
                      {previewCocktail.name}
                    </span>
                    <span className="text-[9px] font-mono font-black text-[#7C2D12] shrink-0">
                      · {previewCocktail.drinkCategory} · {previewCocktail.rarity}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-bold text-[#0e7490] block truncate mt-0.5">
                    {previewCocktail.buffBadge}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearCounter}
                className="w-7 h-7 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer shrink-0"
                title="Vaciar barra"
                aria-label="Vaciar barra"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#240F04] stroke-[2.8]" />
              </button>
            </div>
          ) : slottedIngredients.length > 0 ? (
            <div className="w-full min-h-[48px] px-2.5 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in">
              <div className="min-w-0 flex-1">
                <span className="block text-[9.5px] font-serif font-black text-[#5A3114] leading-tight">
                  {suggestedCocktails.length > 0
                    ? 'Completa una receta real:'
                    : 'Sin receta real exacta con esa mezcla.'}
                </span>
                {suggestedCocktails.length > 0 ? (
                  <div className="mt-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {suggestedCocktails.map((sug) => (
                      <button
                        key={sug.id}
                        type="button"
                        onClick={() => handleAutoFillCocktail(sug)}
                        className="px-2 py-0.5 rounded-[5px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border border-[#2A1407] text-[9px] font-serif font-black text-[#240F04] whitespace-nowrap cursor-pointer active:translate-y-0.5 shrink-0"
                        title={`${sug.name} · ${sug.buffBadge}`}
                      >
                        {sug.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setIsRecipeBookOpen(true);
                    }}
                    className="mt-0.5 text-[9.5px] font-serif font-black text-[#0e7490] underline cursor-pointer"
                  >
                    Ver Carta de Cócteles reales
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleClearCounter}
                className="w-7 h-7 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer shrink-0"
                title="Vaciar barra"
                aria-label="Vaciar barra"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#240F04] stroke-[2.8]" />
              </button>
            </div>
          ) : (
            <div className="w-full text-center text-[10.5px] text-[#FDE68A] font-serif font-bold [text-shadow:0_1.5px_0_#160702] py-0.5">
              Coloca ingredientes de una receta real o abre la Carta para preparar cócteles y alcoholes.
            </div>
          )}
        </div>

        {/* Bandeja de roble de la barra con 3 huecos circulares */}
        <div className="relative w-[346px] h-[94px] rounded-[12px] mat-wood-oak bg-[#5C2E14] border-2 border-[#240F04] shadow-[inset_0_2px_0_#8B4E24,0_4px_0_#160702] flex items-center justify-center">
          <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />

          <div className="w-full flex items-center justify-center gap-8">
            {[0, 1, 2].map((slotIdx) => {
              const item = slots[slotIdx];
              const isActive = activeSlotIndex === slotIdx;

              return (
                <div key={slotIdx} className="relative flex flex-col items-center">
                  {isActive && (
                    <div className="absolute -top-3.5 z-20 pointer-events-none animate-bounce">
                      <svg viewBox="0 0 20 14" className="w-4 h-3" aria-hidden="true">
                        <path
                          d="M10 13L1.5 1.5h17L10 13z"
                          fill="#FACC15"
                          stroke="#281004"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}

                  <div
                    onClick={() => {
                      sound.playSFX('click');
                      setActiveSlotIndex(slotIdx);
                    }}
                    className={`relative w-[60px] h-[60px] rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                      isActive
                        ? 'mat-wood-oak bg-[#3D1D0D] border-[#FACC15] ring-2 ring-[#FACC15] scale-105 shadow-[0_3px_0_#160702]'
                        : 'mat-wood-dark bg-[#2B1307] border-[#1B0A03] shadow-[inset_0_2px_0_#1A0902,0_2px_0_#160702]'
                    }`}
                  >
                    {item ? (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveSlotIndex(slotIdx);
                            openItemSource({
                              id: item.id,
                              name: item.name,
                              icon: item.icon.startsWith('/') ? item.icon : undefined,
                              emoji: item.icon.startsWith('/') ? undefined : item.icon,
                              categoryHint: 'cooking_ingredient',
                              ownedCountOverride: stock[item.id] || 0,
                            });
                          }}
                          title={`${item.name} · Pulsa para ver dónde conseguirlo`}
                          className="w-11 h-11 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:scale-105 transition-transform"
                        >
                          <CookingIngredientIcon ingredient={item} className="w-9 h-9" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleRemoveSlot(slotIdx, e)}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white flex items-center justify-center shadow-[0_2px_0_#160702] active:scale-90 cursor-pointer transition-transform z-20"
                          title="Quitar ingrediente"
                          aria-label="Quitar ingrediente"
                        >
                          <X className="w-3 h-3 stroke-[3]" />
                        </button>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#E5A93B] leading-none">
                        <Plus className="w-5 h-5 stroke-[2.5]" />
                        <span className="mt-0.5 text-[9.5px] font-black font-mono tabular-nums text-[#FDE68A]">
                          {slotIdx + 1}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. FILA INFERIOR: BOTÓN "MEZCLAR CÓCTEL" Y CARTA DE CÓCTELES */}
        <div className="w-full max-w-[366px] flex items-center justify-between gap-2.5 mt-2 px-1">
          <div className="w-12 shrink-0" />

          <button
            type="button"
            onClick={handleMixCocktail}
            disabled={!previewCocktail || isMixingAnimation}
            className={`flex-1 h-[46px] rounded-[10px] border-2 flex items-center justify-center gap-2 transition-transform ${
              previewCocktail && !isMixingAnimation
                ? 'bg-gradient-to-b from-[#0ea5e9] to-[#0369a1] hover:brightness-110 border-[#082f49] shadow-[inset_0_2px_0_rgba(186,230,253,0.45),0_4px_0_#160702] cursor-pointer active:translate-y-0.5'
                : 'mat-wood-dark bg-[#3B2920] border-[#1B0A03] shadow-[0_3px_0_#140702] cursor-not-allowed opacity-60'
            }`}
          >
            <Wine className={`w-5 h-5 ${previewCocktail ? 'text-[#FEF08A]' : 'text-[#D6D3D1]'}`} />
            <span className="font-serif font-black text-[13.5px] tracking-wide uppercase text-white [text-shadow:0_1.5px_0_#082f49] whitespace-nowrap">
              {isMixingAnimation
                ? 'Mezclando...'
                : previewCocktail && mixQuantity > 1
                  ? `Servir ×${mixQuantity}`
                  : 'Mezclar Cóctel'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setIsRecipeBookOpen(true);
            }}
            className="relative w-12 h-12 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer transition-transform shrink-0"
            title="Carta de Cócteles y Alcoholes"
            aria-label="Abrir Carta de Cócteles"
          >
            <BookOpen className="w-5 h-5 text-[#FDE68A]" />
            <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
              {discoveredCocktails.length}
            </span>
          </button>
        </div>
      </div>

      {/* 5. ANIMACIÓN DE MEZCLA EN BARRA */}
      {isMixingAnimation && mixingSession && (
        <BarMixingAnimation
          isOpen={true}
          ingredients={mixingSession.ingredients}
          cocktail={mixingSession.cocktail}
          quantity={mixingSession.quantity}
          onComplete={handleFinishMixingAnimation}
        />
      )}

      {/* 6. RESULTADO DEL CÓCTEL */}
      {mixedResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cóctel Preparado"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setMixedResult(null);
            }
          }}
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[356px] h-[min(82%,520px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setMixedResult(null);
              }}
              aria-label="Cerrar resultado"
              className="absolute top-[11.6%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.8%] top-[13%] bottom-[13.2%] flex flex-col items-center justify-between gap-2 py-1 text-center overflow-y-auto no-scrollbar">
              <span className="block text-[11px] font-serif font-black uppercase tracking-widest text-[#0e7490] px-6 pt-0.5 shrink-0">
                ¡{mixedResult.cocktail.drinkCategory} Destilado!
              </span>

              <div className="flex flex-col items-center shrink-0">
                <div className="relative w-24 h-24 rounded-full mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E0B03,0_3px_0_#160702] flex items-center justify-center">
                  <DishIcon
                    src={mixedResult.cocktail.icon}
                    alt={mixedResult.cocktail.name}
                    className="w-18 h-18 object-contain"
                  />
                  <span className="absolute -bottom-1 right-0 px-2 py-0.5 rounded-full mat-brass bg-[#E5A93B] border-2 border-[#2A1407] text-[#240F04] font-mono font-black text-[9.5px]">
                    {mixedResult.cocktail.rarity}
                  </span>
                </div>

                <h2 className="mt-2 text-[15.5px] font-black font-serif text-[#281004] leading-tight">
                  {mixedResult.cocktail.name}
                  {mixedResult.totalCount > 1 ? ` ×${mixedResult.totalCount}` : ''}
                </h2>

                {mixedResult.bonusDrinks > 0 ? (
                  <span className="mt-1 text-[10.5px] font-black text-[#166534]">
                    ¡Ronda Extra! +{mixedResult.bonusDrinks} de cortesía (Total ×{mixedResult.totalCount})
                  </span>
                ) : mixedResult.baseQuantity > 1 ? (
                  <span className="mt-1 text-[10.5px] font-black text-[#166534]">
                    Serviste ×{mixedResult.totalCount} unidades
                  </span>
                ) : null}
              </div>

              <div className="w-full px-3 py-2 rounded-[8px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] shrink-0 space-y-1">
                <span className="text-[11px] font-black text-[#0e7490] leading-tight block">
                  {mixedResult.cocktail.damageConversion.label} (+
                  {Math.round((mixedResult.cocktail.damageConversion.convertedBonusPct || 0) * 100)}%)
                </span>
                <span className="text-[10px] font-bold text-[#4A2511] leading-tight block">
                  {mixedResult.cocktail.mutatorLabel}
                </span>
              </div>

              <div className="space-y-1 shrink-0 px-1">
                <p className="text-[10px] text-[#5A3114] font-serif italic leading-snug">
                  "{mixedResult.cocktail.lore}"
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#B93829] font-black">
                  <Heart className="w-3.5 h-3.5 fill-[#B93829] text-[#B93829]" />
                  <span>+{mixedResult.affectionGain} Maestría de Barra</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setMixedResult(null);
                }}
                className="w-full py-2.5 px-4 rounded-[8px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] text-white font-serif font-black text-[12px] tracking-wide shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] active:translate-y-0.5 cursor-pointer transition-transform shrink-0"
              >
                ¡Guardar en la Bolsa de Combate!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. CARTA DE CÓCTELES Y CONVERSIONES */}
      {isRecipeBookOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Carta de Cócteles"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setIsRecipeBookOpen(false);
            }
          }}
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-3 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[376px] h-[min(88%,615px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setIsRecipeBookOpen(false);
              }}
              aria-label="Cerrar Carta de Cócteles"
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
              <div className="flex items-center justify-between gap-2 px-1 py-2 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <Wine className="w-5 h-5 text-[#FDE68A]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-black text-[14px] text-[#281004] leading-tight truncate">
                      Carta de Cócteles
                    </h3>
                    <p className="text-[10px] font-bold font-mono tabular-nums text-[#6E3E1B]">
                      {discoveredCocktails.length} / {TOTAL_BAR_SIGNATURES} recetas reales
                    </p>
                  </div>
                </div>
              </div>

              {/* Buscador y Filtros por Tipo de Daño Destino */}
              <div className="py-2 px-0.5 border-b-2 border-[#8E6232]/50 space-y-2 shrink-0">
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] bg-[#FFF6E5] border-2 border-[#2A1407]">
                  <Search className="w-3.5 h-3.5 text-[#5A3114] shrink-0 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Buscar cóctel, frío→fuego, efecto..."
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    className="w-full bg-transparent text-[11px] font-semibold text-[#281004] placeholder:text-[#8E6232] focus:outline-none"
                  />
                  {bookSearch && (
                    <button
                      type="button"
                      onClick={() => setBookSearch('')}
                      aria-label="Limpiar búsqueda"
                      className="text-[#5A3114] hover:text-[#281004] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setBookFilter('todos');
                    }}
                    className={`px-2.5 py-1 rounded-[6px] text-[10px] font-serif font-black shrink-0 border-2 transition-colors cursor-pointer whitespace-nowrap ${
                      bookFilter === 'todos'
                        ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03]'
                        : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                    }`}
                  >
                    Todos ({catalog.length})
                  </button>
                  {Object.values(DND_DAMAGE_TYPES_REGISTRY).map((meta) => {
                    const isSelected = bookFilter === meta.id;
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setBookFilter(meta.id);
                        }}
                        className={`px-2 py-1 rounded-[6px] text-[10px] font-serif font-black shrink-0 border-2 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03]'
                            : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                        }`}
                      >
                        <span>{meta.icon}</span>
                        <span>{meta.nameEs}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lista de Cócteles */}
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
                {filteredCocktails.length === 0 ? (
                  <div className="text-center py-8 text-[#5A3114] text-xs font-serif font-bold">
                    No se encontraron bebidas con ese filtro.
                  </div>
                ) : (
                  filteredCocktails.slice(0, bookPageLimit).map((c) => {
                    return (
                      <div
                        key={c.id}
                        className="rounded-[9px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="w-10 h-10 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] p-1 flex items-center justify-center shrink-0">
                            <DishIcon
                              src={c.icon}
                              alt={c.name}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 leading-tight">
                              <span className="font-serif font-black text-[11px] text-[#281004] truncate">
                                {c.name}
                              </span>
                              <span className="text-[8.5px] font-mono font-black px-1 rounded mat-wood-oak bg-[#4A2511] text-[#FDE68A] shrink-0">
                                {c.rarity}
                              </span>
                            </div>
                            <span className="text-[9.5px] font-bold text-[#0e7490] block truncate">
                              {c.buffBadge}
                            </span>
                            <div className="text-[8.5px] font-semibold text-[#5A3114] truncate mt-0.5">
                              {(c.specificIngredientIds || [])
                                .map(
                                  (ingId) =>
                                    COOKING_INGREDIENTS.find((i) => i.id === ingId)?.name || ingId
                                )
                                .join(' · ')}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAutoFillCocktail(c)}
                          className="px-2.5 py-1.5 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[10px] font-serif font-black text-[#240F04] shadow-[0_2px_0_#241005] active:translate-y-0.5 transition-transform cursor-pointer shrink-0"
                        >
                          Colocar
                        </button>
                      </div>
                    );
                  })
                )}

                {bookPageLimit < filteredCocktails.length && (
                  <button
                    type="button"
                    onClick={() => setBookPageLimit((prev) => prev + 50)}
                    className="w-full py-2 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[#240F04] shadow-[0_2px_0_#160702] font-serif font-black text-[11px] transition-colors cursor-pointer"
                  >
                    Cargar más bebidas (+50) · {Math.min(bookPageLimit, filteredCocktails.length)}/
                    {filteredCocktails.length}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. DESPENSA COMPARTIDA DE INGREDIENTES */}
      {isPantryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Despensa de la Taberna"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setIsPantryOpen(false);
            }
          }}
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-3 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[376px] h-[min(86%,595px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setIsPantryOpen(false);
              }}
              aria-label="Cerrar Despensa"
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
              <div className="flex items-center justify-between gap-2 px-1 py-2 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4 text-[#FDE68A]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-black text-[14px] text-[#281004] leading-tight truncate">
                      Despensa Compartida
                    </h3>
                    <p className="text-[10px] font-semibold text-[#6E3E1B] truncate">
                      Los mismos ingredientes que el Fogón
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-2 px-3 py-2 rounded-[9px] mat-emerald bg-[#165B40] border-2 border-[#103824] shadow-[0_2px_0_#103824] flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <span className="font-serif font-black text-[11px] text-white block leading-tight">
                    Raciones Diarias Gratuitas
                  </span>
                  <span className="text-[9.5px] font-semibold text-[#D1FAE5] block">
                    {rationsClaimedToday
                      ? 'Ya reclamadas hoy · Vuelve mañana'
                      : '+2 de cada ingrediente normal al día'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={rationsClaimedToday}
                  onClick={handleClaimFreeRations}
                  className={`px-3 py-1.5 rounded-[6px] border-2 font-serif font-black text-[10.5px] shrink-0 transition-transform ${
                    rationsClaimedToday
                      ? 'bg-[#0F3D2B] border-[#0A291D] text-[#A7F3D0]/80 cursor-not-allowed'
                      : 'mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-[#2A1407] text-[#240F04] shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer'
                  }`}
                >
                  {rationsClaimedToday ? 'Reclamado ✓' : 'Reclamar'}
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto pt-2 pr-1 space-y-1.5 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
                {COOKING_INGREDIENTS.filter((ing) => ing.category !== 'monstruos').map((ing) => {
                  const count = stock[ing.id] || 0;
                  return (
                    <div
                      key={ing.id}
                      className="rounded-[9px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            openItemSource({
                              id: ing.id,
                              name: ing.name,
                              icon: ing.icon.startsWith('/') ? ing.icon : undefined,
                              emoji: ing.icon.startsWith('/') ? undefined : ing.icon,
                              categoryHint: 'cooking_ingredient',
                              ownedCountOverride: count,
                              onNavigate: () => setIsPantryOpen(false),
                            })
                          }
                          title={`Pulsa para ver dónde conseguir ${ing.name}`}
                          className="w-10 h-10 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] p-1 flex items-center justify-center cursor-pointer hover:border-[#E5A93B] active:scale-95 transition-transform shrink-0"
                        >
                          <CookingIngredientIcon ingredient={ing} className="w-8 h-8" />
                        </button>
                        <div className="min-w-0">
                          <span className="font-serif font-black text-[11px] text-[#281004] block truncate">
                            {ing.name}
                          </span>
                          <span className="text-[9.5px] font-bold text-[#5A3114] block">
                            En despensa:{' '}
                            <b className="font-mono tabular-nums text-[#281004]">{count}</b>
                          </span>
                          <span className="text-[8.5px] font-bold text-[#166534] block truncate">
                            {formatIngredientBonus(ing.id)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBuyIngredient(ing)}
                        className="px-2.5 py-1.5 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] font-mono tabular-nums font-black text-[10.5px] text-[#240F04] flex items-center gap-1 shadow-[0_2px_0_#241005] active:translate-y-0.5 cursor-pointer shrink-0"
                      >
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          referrerPolicy="no-referrer"
                          className="w-3 h-3 object-contain"
                        />
                        <span>{ing.priceGold}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. MAESTRÍA DE LA BARRA MODAL */}
      {isAffectionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Maestría de la Barra"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setIsAffectionModalOpen(false);
            }
          }}
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[356px] h-[min(76%,480px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setIsAffectionModalOpen(false);
              }}
              aria-label="Cerrar Maestría de la Barra"
              className="absolute top-[11.6%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.8%] top-[13%] bottom-[13.2%] flex flex-col items-center justify-between gap-2 py-1 text-center overflow-y-auto no-scrollbar">
              <div className="flex flex-col items-center pt-1 shrink-0">
                <div className="w-14 h-14 rounded-full bg-[#0e7490] border-2 border-[#083344] shadow-[0_3px_0_#160702] flex items-center justify-center mb-2">
                  <Sparkles className="w-7 h-7 text-[#FEF08A]" />
                </div>
                <h3 className="font-serif font-black text-[15px] text-[#281004] leading-tight">
                  Maestría de Coctelería
                </h3>
                <span className="text-[11px] font-mono tabular-nums font-bold text-[#6E3E1B] mt-1">
                  Nivel {affection.level} · {affection.points.toLocaleString('en-US')} Puntos
                </span>
              </div>

              <div className="w-full p-3 rounded-[9px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] text-left space-y-2 shrink-0">
                <span className="text-[10px] font-serif font-black text-[#4A2511] uppercase tracking-wider block">
                  Propiedades de los Cócteles:
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#0e7490] shrink-0 stroke-[2.8]" />
                  <span>Transforman el tipo de daño (Frío→Fuego, Físico→Rayo, etc.).</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#0e7490] shrink-0 stroke-[2.8]" />
                  <span>Comparten los mismos ingredientes que el Fogón.</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#0e7490] shrink-0 stroke-[2.8]" />
                  <span>+20% de probabilidad de Ronda Extra al mezclar.</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsAffectionModalOpen(false);
                }}
                className="w-full py-2.5 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] font-serif font-black text-[12px] uppercase tracking-wide text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] cursor-pointer active:translate-y-0.5 transition-transform shrink-0"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MINIMENÚ "ORDEN URGENTE" */}
      {quickBuyModal &&
        (() => {
          const rows = quickBuyModal.ingredients.map((ing) => {
            const owned = stock[ing.id] || 0;
            const missing = Math.max(0, quickBuyModal.batchCount - owned);
            const isMonster = ing.category === 'monstruos';
            const cost = isMonster ? 0 : missing * ing.priceGold;
            return { ing, owned, missing, isMonster, cost };
          });
          const purchasableRows = rows.filter((r) => !r.isMonster && r.missing > 0);
          const monsterMissingRows = rows.filter((r) => r.isMonster && r.missing > 0);
          const totalCost = purchasableRows.reduce((sum, r) => sum + r.cost, 0);
          const canAfford = gold >= totalCost;

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Orden urgente de ingredientes"
              className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-3 animate-fade-in"
              onClick={() => {
                sound.playSFX('click');
                setQuickBuyModal(null);
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[356px] text-[#2B1406] drop-shadow-[0_14px_30px_rgba(0,0,0,0.85)]"
              >
                <img
                  src="/assets/ui/rates_parchment_scroll.webp"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setQuickBuyModal(null);
                  }}
                  aria-label="Cerrar orden urgente"
                  className="absolute top-[8px] right-[8px] z-20 w-9 h-9 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
                >
                  <img
                    src="/assets/ui/sello_cerrar.webp"
                    alt="Cerrar"
                    draggable={false}
                    className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                  />
                </button>

                <div className="relative z-10 pt-[54px] pb-[56px] px-[34px] space-y-2.5">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-dashed border-[#6E4520]/55">
                    <DishIcon
                      src={quickBuyModal.recipeIcon}
                      alt={quickBuyModal.recipeName}
                      className="w-10 h-10 rounded-[7px] border border-[#6E4520]/60 bg-[#3B200E]/15 object-contain p-1 shrink-0"
                    />
                    <div className="min-w-0 flex-1 pr-3">
                      <span className="block font-serif font-black text-[13px] uppercase tracking-[0.08em] text-[#8B1E14] leading-tight">
                        Orden Urgente
                      </span>
                      <span className="block font-serif font-bold italic text-[11px] text-[#3B1D0A] truncate leading-snug">
                        {quickBuyModal.recipeName}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[6px] bg-[#5C3414]/[0.09] border border-[#7A4E26]/40">
                    <span className="font-serif font-black text-[10px] text-[#4A2511] uppercase tracking-wide">
                      Copas:
                    </span>
                    <div className="flex items-center gap-1">
                      {([1, 3, 5] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setQuickBuyModal((prev) =>
                              prev ? { ...prev, batchCount: preset } : prev
                            );
                          }}
                          className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-serif font-black cursor-pointer transition-colors ${
                            quickBuyModal.batchCount === preset
                              ? 'border-[#3B1805] bg-[#8B1E14] text-[#FFF8EB]'
                              : 'border-[#7A4E26]/55 bg-[#FBF2DF]/70 text-[#4A2511] hover:bg-[#FFF9EC]'
                          }`}
                        >
                          ×{preset}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setQuickBuyModal((prev) =>
                            prev ? { ...prev, batchCount: Math.max(1, prev.batchCount - 1) } : prev
                          );
                        }}
                        className="w-6 h-6 rounded-[4px] border border-[#3B1805] bg-[#4A2511] text-[#FEF3C7] font-black text-[12px] flex items-center justify-center cursor-pointer active:scale-95"
                        aria-label="Menos copas"
                      >
                        -
                      </button>
                      <span className="min-w-[20px] text-center font-mono font-black text-[11px] text-[#281004]">
                        {quickBuyModal.batchCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setQuickBuyModal((prev) =>
                            prev ? { ...prev, batchCount: Math.min(20, prev.batchCount + 1) } : prev
                          );
                        }}
                        className="w-6 h-6 rounded-[4px] border border-[#3B1805] bg-[#4A2511] text-[#FEF3C7] font-black text-[12px] flex items-center justify-center cursor-pointer active:scale-95"
                        aria-label="Más copas"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-dashed divide-[#6E4520]/40 rounded-[6px] bg-[#5C3414]/[0.06] border border-[#7A4E26]/35 px-2">
                    {rows.map(({ ing, owned, missing, isMonster, cost }) => (
                      <div key={ing.id} className="flex items-center justify-between gap-2 py-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={ing.icon}
                            alt={ing.name}
                            draggable={false}
                            className="w-8 h-8 rounded-[5px] border border-[#7A4E26]/45 bg-[#FBF2DF]/60 object-contain p-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="block font-serif font-black text-[11px] text-[#2B1406] truncate leading-tight">
                              {ing.name}
                            </span>
                            <span className="block font-serif text-[9.5px] font-bold text-[#6E3E1B] leading-tight">
                              Tienes: {owned} · Necesitas: {quickBuyModal.batchCount}
                            </span>
                          </div>
                        </div>

                        {missing === 0 ? (
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#166534]/15 border border-[#166534]/40 text-[#166534] font-serif font-black text-[9.5px]">
                            ✓ Listo
                          </span>
                        ) : isMonster ? (
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#8B1E14]/15 border border-[#8B1E14]/45 text-[#8B1E14] font-serif font-black text-[8.5px]">
                            Solo monstruos
                          </span>
                        ) : (
                          <div className="shrink-0 flex flex-col items-end">
                            <span className="font-serif text-[9.5px] font-black text-[#8B1E14] leading-tight">
                              Faltan ×{missing}
                            </span>
                            <span className="flex items-center gap-1 font-mono font-black text-[10px] text-[#281004]">
                              <img
                                src="/assets/items/moneda_de_moonhaven.webp"
                                alt="Oro"
                                draggable={false}
                                className="w-3.5 h-3.5 object-contain"
                              />
                              {cost.toLocaleString('es-ES')}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {monsterMissingRows.length > 0 && (
                    <p className="font-serif italic text-[9.5px] font-bold text-[#8B1E14] bg-[#8B1E14]/[0.09] border border-[#8B1E14]/35 rounded-[6px] px-2.5 py-1.5 leading-snug">
                      Los ingredientes de monstruo solo se obtienen derrotando enemigos.
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[10.5px] font-serif font-black text-[#4A2511] pt-1 border-t border-dashed border-[#6E4520]/50">
                    <span>Tu oro: {gold.toLocaleString('es-ES')}</span>
                    {purchasableRows.length > 0 && (
                      <span className="flex items-center gap-1 text-[#281004]">
                        Total:
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          draggable={false}
                          className="w-3.5 h-3.5 object-contain"
                        />
                        {totalCost.toLocaleString('es-ES')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setQuickBuyModal(null);
                      }}
                      className="px-3 py-2 rounded-[7px] border-2 border-[#3B1805] bg-[#4A2511]/90 hover:bg-[#5C2D0C] text-[#FEF3C7] font-serif font-black text-[10.5px] uppercase cursor-pointer active:translate-y-0.5"
                    >
                      Cerrar
                    </button>

                    {purchasableRows.length > 0 && (
                      <button
                        type="button"
                        onClick={handleConfirmQuickBuy}
                        disabled={!canAfford}
                        className={`flex-1 py-2 px-3 rounded-[7px] border-2 font-serif font-black text-[10.5px] uppercase tracking-wide flex items-center justify-center gap-1.5 transition-transform ${
                          canAfford
                            ? 'mat-crimson bg-[#A3261B] hover:bg-[#BC3124] border-[#3B100A] text-[#FFF8EB] shadow-[inset_0_1.5px_0_rgba(254,240,138,0.35),0_2.5px_0_#240A06] cursor-pointer active:translate-y-0.5'
                            : 'bg-[#8C7A62]/70 border-[#574938] text-[#3B2F22] cursor-not-allowed opacity-75'
                        }`}
                      >
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt=""
                          draggable={false}
                          className="w-4 h-4 object-contain"
                        />
                        <span>
                          {canAfford ? `Pedir todo (${totalCost.toLocaleString('es-ES')})` : 'Oro insuficiente'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};
