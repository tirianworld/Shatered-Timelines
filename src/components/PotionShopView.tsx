import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  Droplets,
  FlaskConical,
  Gem,
  Hammer,
  Leaf,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  ShoppingBag,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import { launchConfetti } from '../utils/confetti';
import { removeAssetBackground } from '../utils/cutoutAsset';
import { usePotionSpriteUrl } from '../utils/potionSpriteCompositor';
import {
  POTION_CATEGORIES,
  POTION_INGREDIENT_CATEGORIES,
  POTION_MATERIALS_CATALOG,
  POTION_RECIPES,
  buildImprovisedPotion,
  findMatchingPotionRecipes,
  type PotionCategoryId,
  type PotionIngredientCategoryId,
  type PotionMaterialCatalogItem,
  type PotionRecipe,
} from '../data/potionsData';
import {
  POTION_MILESTONES,
  PotionMilestonesModal,
  type PotionMilestoneStats,
} from './PotionMilestonesModal';

const POTION_STATS_KEY = 'cdd_potion_milestones_stats_v1';
const POTION_CLAIMED_KEY = 'cdd_potion_milestones_claimed_v1';
const POTION_DISCOVERED_KEY = 'cdd_potion_discovered_recipes_v1';
const POTION_DAILY_SAMPLES_KEY = 'cdd_potion_daily_samples_v1';

const ORBIT_RADIUS_PX = 108;
const ORBIT_CENTER_Y = 47;

type SlotsTuple = [
  PotionMaterialCatalogItem | null,
  PotionMaterialCatalogItem | null,
  PotionMaterialCatalogItem | null,
];

const EMPTY_STATS: PotionMilestoneStats = {
  totalBrewed: 0,
  rCount: 0,
  srCount: 0,
  ssrCount: 0,
  brewedCategories: [],
  brewedElements: [],
};

const orbitalStyle = (idx: number, total: number): React.CSSProperties => {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / Math.max(1, total);
  return {
    left: `calc(50% + ${(Math.cos(angle) * ORBIT_RADIUS_PX).toFixed(2)}px)`,
    top: `calc(${ORBIT_CENTER_Y}% + ${(Math.sin(angle) * ORBIT_RADIUS_PX).toFixed(2)}px)`,
    transform: 'translate(-50%, -50%)',
  };
};

const rarityForStars = (stars: number): 'R' | 'SR' | 'SSR' =>
  stars >= 4 ? 'SSR' : stars >= 3 ? 'SR' : 'R';

const readStored = <T,>(key: string, fallback: T): T => {
  const raw = safeStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

/**
 * Icono de moneda de oro con respaldo vectorial cartoony si la imagen externa no está presente.
 */
const PotionCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => {
  const [errored, setErrored] = useState(false);
  if (errored) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} shrink-0`} fill="none">
        <circle cx="12" cy="12" r="9.5" fill="#f5b942" stroke="#5c2d0c" strokeWidth="2.2" />
        <circle cx="12" cy="12" r="6" fill="#fde047" stroke="#b45309" strokeWidth="1.2" />
        <path d="M12 8.5v7M9.5 12h5" stroke="#7c2d12" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <img
      src="/assets/items/moneda_de_moonhaven.webp"
      alt="Oro"
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setErrored(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
};

/**
 * Icono de orbe elemental con respaldo vectorial coloreado si la textura falta.
 */
const ElementOrbIcon: React.FC<{ src?: string; element: string; className?: string }> = ({
  src,
  element,
  className = 'w-3 h-3',
}) => {
  const [errored, setErrored] = useState(!src);

  useEffect(() => {
    setErrored(!src);
  }, [src]);

  if (errored || !src) {
    const colorClass =
      element === 'Divino'
        ? 'bg-amber-300 border-amber-700'
        : element === 'Arcano'
          ? 'bg-sky-400 border-blue-900'
          : element === 'Profano'
            ? 'bg-purple-500 border-purple-950'
            : 'bg-emerald-400 border-emerald-900';
    return (
      <span
        aria-hidden="true"
        className={`inline-block rounded-full border shadow-sm shrink-0 ${colorClass} ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={element}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setErrored(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
};

/**
 * Renderizador resiliente para pociones, encantamientos, aceites e ingredientes de Botica.
 */
const PotionItemIcon: React.FC<{
  src: string;
  alt: string;
  category?: PotionCategoryId;
  className?: string;
}> = ({ src, alt, category, className = 'w-8 h-8' }) => {
  const composedSrc = usePotionSpriteUrl(src);
  const needsPlainJpgCutout =
    !composedSrc.startsWith('data:') &&
    !src.includes('#potion=') &&
    /\.jpe?g(\?|$)/i.test(composedSrc);
  const [cutoutSrc, setCutoutSrc] = useState<string>(composedSrc);
  const [errored, setErrored] = useState(!src);

  useEffect(() => {
    setErrored(!src);
    setCutoutSrc(composedSrc);
    if (!needsPlainJpgCutout) return;
    let active = true;
    removeAssetBackground(composedSrc, 'white-bg').then((out) => {
      if (active) setCutoutSrc(out);
    });
    return () => {
      active = false;
    };
  }, [src, composedSrc, needsPlainJpgCutout]);

  const displaySrc = needsPlainJpgCutout ? cutoutSrc : composedSrc;

  if (!errored && displaySrc) {
    return (
      <img
        src={displaySrc}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setErrored(true)}
        className={`${className} object-contain`}
      />
    );
  }

  const lower = `${src} ${alt}`.toLowerCase();

  if (
    lower.includes('herb') ||
    lower.includes('silverleaf') ||
    lower.includes('hojaplata') ||
    lower.includes('lotus') ||
    lower.includes('loto') ||
    lower.includes('kingsblood') ||
    lower.includes('sangrerregia')
  ) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#1D8A5A] border-2 border-[#103824] flex items-center justify-center`}
      >
        <Leaf className="w-[58%] h-[58%] text-[#ECFDF5]" />
      </span>
    );
  }
  if (category === 'Venenos' || lower.includes('veneno') || lower.includes('toxina') || lower.includes('ponzo')) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#3F6212] border-2 border-[#1A2E05] flex items-center justify-center`}
      >
        <Skull className="w-[58%] h-[58%] text-[#ECFCCB]" />
      </span>
    );
  }
  if (category === 'Elixires' || lower.includes('elixir') || lower.includes('astral')) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#0284C7] border-2 border-[#082F49] flex items-center justify-center`}
      >
        <Sparkles className="w-[58%] h-[58%] text-[#E0F2FE]" />
      </span>
    );
  }
  if (
    lower.includes('blaze') ||
    lower.includes('magma') ||
    lower.includes('nether') ||
    lower.includes('verruga') ||
    lower.includes('sangre') ||
    lower.includes('furia') ||
    lower.includes('igneo')
  ) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#B93829] border-2 border-[#2A0B07] flex items-center justify-center`}
      >
        <FlaskConical className="w-[58%] h-[58%] text-[#FFF1F2]" />
      </span>
    );
  }
  if (
    lower.includes('moon') ||
    lower.includes('rocio') ||
    lower.includes('resina') ||
    lower.includes('ghast') ||
    lower.includes('eter') ||
    lower.includes('runa') ||
    category === 'Encantamientos'
  ) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#2563EB] border-2 border-[#172554] flex items-center justify-center`}
      >
        {category === 'Encantamientos' ? (
          <ScrollText className="w-[58%] h-[58%] text-[#E0F2FE]" />
        ) : (
          <Gem className="w-[58%] h-[58%] text-[#E0F2FE]" />
        )}
      </span>
    );
  }
  if (
    lower.includes('aceite') ||
    lower.includes('balsamo') ||
    lower.includes('unguento') ||
    lower.includes('dragon') ||
    lower.includes('fermented') ||
    category === 'Aceites para Armas'
  ) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#D46224] border-2 border-[#2A1004] flex items-center justify-center`}
      >
        <Droplets className="w-[58%] h-[58%] text-[#FEF3C7]" />
      </span>
    );
  }
  if (lower.includes('glowstone') || lower.includes('melon') || lower.includes('vial')) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#C88D32] border-2 border-[#2A1407] flex items-center justify-center`}
      >
        <Hammer className="w-[58%] h-[58%] text-[#FEF3C7]" />
      </span>
    );
  }
  if (lower.includes('sagrado')) {
    return (
      <span
        aria-hidden="true"
        className={`${className} rounded-full bg-[#E5A93B] border-2 border-[#2A1407] flex items-center justify-center`}
      >
        <Sparkles className="w-[58%] h-[58%] text-[#FFFBEB]" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${className} rounded-full bg-[#1D8A5A] border-2 border-[#103824] flex items-center justify-center`}
    >
      <FlaskConical className="w-[58%] h-[58%] text-[#FEF3C7]" />
    </span>
  );
};

/**
 * Botica de Icespear con funcionamiento manual igual que el Fogón:
 * los ingredientes se exploran en la rueda orbital y se colocan a mano
 * en los 3 huecos del alambique.
 */
export const PotionShopView: React.FC = () => {
  const {
    gold,
    addGold,
    addAstralShards,
    addShelfItem,
    getMaterialCount,
    deductMaterials,
    goBack,
    openItemSource,
  } = useGame();

  // Rueda de categorías e ingredientes (igual que TavernKitchenView)
  const [viewMode, setViewMode] = useState<'categories' | 'ingredients'>('categories');
  const [selectedCategory, setSelectedCategory] = useState<PotionIngredientCategoryId>('hierbas');

  // 3 huecos manuales en la mesa de alquimia + hueco activo
  const [slots, setSlots] = useState<SlotsTuple>([null, null, null]);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [variantIdx, setVariantIdx] = useState<number>(0);
  const [brewQuantity, setBrewQuantity] = useState<number>(1);

  // Modales y avisos
  const [notice, setNotice] = useState<{
    text: string;
    isError: boolean;
    icon?: string;
    category?: PotionCategoryId;
  } | null>(null);
  const [pantryOpen, setPantryOpen] = useState(false);
  const [milestonesOpen, setMilestonesOpen] = useState(false);
  const [recipeBookOpen, setRecipeBookOpen] = useState(false);
  const [recipeFilter, setRecipeFilter] = useState<'todas' | PotionCategoryId>('todas');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipePageLimit, setRecipePageLimit] = useState<number>(45);

  const [stats, setStats] = useState<PotionMilestoneStats>(() =>
    readStored<PotionMilestoneStats>(POTION_STATS_KEY, EMPTY_STATS)
  );
  const [claimed, setClaimed] = useState<string[]>(() =>
    readStored<string[]>(POTION_CLAIMED_KEY, [])
  );
  const [discoveredRecipes, setDiscoveredRecipes] = useState<string[]>(() =>
    readStored<string[]>(POTION_DISCOVERED_KEY, [])
  );
  const [lastSampleClaimDay, setLastSampleClaimDay] = useState<string>(
    () => safeStorage.getItem(POTION_DAILY_SAMPLES_KEY) || ''
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const canClaimDailySamples = lastSampleClaimDay !== todayKey;

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setRecipePageLimit(45);
  }, [recipeFilter, recipeSearch, recipeBookOpen]);

  useEffect(() => {
    if (!pantryOpen && !recipeBookOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setPantryOpen(false);
        setRecipeBookOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pantryOpen, recipeBookOpen]);

  const showNotice = (
    text: string,
    isError = false,
    sprite?: { icon?: string; category?: PotionCategoryId }
  ) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice({ text, isError, icon: sprite?.icon, category: sprite?.category });
    noticeTimerRef.current = setTimeout(() => setNotice(null), 2900);
  };

  const materialHave = (icon: string, name: string) => getMaterialCount(icon, name);

  const slottedIngredients = useMemo(
    () => slots.filter((s): s is PotionMaterialCatalogItem => s !== null),
    [slots]
  );

  const matchingRecipes = useMemo(
    () => findMatchingPotionRecipes(slottedIngredients.map((s) => s.icon)),
    [slottedIngredients]
  );

  const activeFormula: PotionRecipe | null = useMemo(() => {
    if (slottedIngredients.length === 0) return null;
    if (matchingRecipes.length > 0) {
      return matchingRecipes[variantIdx % matchingRecipes.length];
    }
    return buildImprovisedPotion(slottedIngredients);
  }, [slottedIngredients, matchingRecipes, variantIdx]);

  const isOfficialMatch = matchingRecipes.length > 0;

  // Máximo destilable por existencias de materiales colocados
  const maxAvailableByMaterials = useMemo(() => {
    if (!activeFormula || slottedIngredients.length === 0) return 0;
    return Math.min(
      ...activeFormula.ingredients.map((spec) =>
        Math.floor(materialHave(spec.icon, spec.name) / Math.max(1, spec.need))
      )
    );
  }, [activeFormula, slottedIngredients, getMaterialCount]);

  const maxBrewableQuantity = Math.max(1, maxAvailableByMaterials);

  useEffect(() => {
    if (slottedIngredients.length === 0) {
      setBrewQuantity(1);
    } else {
      setBrewQuantity((prev) => Math.max(1, Math.min(prev, maxBrewableQuantity)));
    }
  }, [slottedIngredients.length, maxBrewableQuantity]);

  const totalCostGold = activeFormula ? activeFormula.costGold * brewQuantity : 0;

  const hasEnoughMaterials =
    !!activeFormula &&
    activeFormula.ingredients.every(
      (i) => materialHave(i.icon, i.name) >= i.need * brewQuantity
    );

  const canBrew = !!activeFormula && hasEnoughMaterials && gold >= totalCostGold;

  const categoryMaterials = useMemo(
    () => POTION_MATERIALS_CATALOG.filter((m) => m.category === selectedCategory),
    [selectedCategory]
  );

  const unclaimedMilestones = useMemo(
    () =>
      POTION_MILESTONES.filter(
        (m) => !claimed.includes(m.id) && m.getProgress(stats) >= m.target
      ).length,
    [claimed, stats]
  );

  const discoveredSet = useMemo(() => new Set(discoveredRecipes), [discoveredRecipes]);

  const filteredBookRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    return POTION_RECIPES.filter((r) => {
      if (recipeFilter !== 'todas' && r.category !== recipeFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.element.toLowerCase().includes(q) ||
        r.effectBadge.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    }).sort((a, b) => Number(discoveredSet.has(b.id)) - Number(discoveredSet.has(a.id)));
  }, [recipeFilter, recipeSearch, discoveredSet]);

  const handleBack = () => {
    sound.playSFX('click');
    if (viewMode === 'ingredients') {
      setViewMode('categories');
      return;
    }
    goBack();
  };

  const handleSelectCategory = (catId: PotionIngredientCategoryId) => {
    sound.playSFX('click');
    setSelectedCategory(catId);
    setViewMode('ingredients');
  };

  const handleSelectIngredient = (mat: PotionMaterialCatalogItem) => {
    const alreadyOnBoard = slots.some((s) => s?.icon === mat.icon);
    if (alreadyOnBoard) {
      sound.playSFX('hurt');
      showNotice('No puedes repetir ingredientes: pon uno distinto en cada hueco.', true);
      return;
    }

    const owned = materialHave(mat.icon, mat.name);
    if (owned <= 0) {
      sound.playSFX('hurt');
      showNotice(`¡Sin existencias! Consulta dónde conseguir ${mat.name}.`, true);
      openItemSource({
        name: mat.name,
        icon: mat.icon,
        categoryHint: 'potion_material',
        ownedCountOverride: 0,
      });
      return;
    }

    sound.playSFX('click');
    const nextSlots: SlotsTuple = [...slots] as SlotsTuple;
    nextSlots[activeSlotIndex] = mat;
    setSlots(nextSlots);
    setVariantIdx(0);

    const nextEmpty = nextSlots.findIndex((s) => s === null);
    if (nextEmpty !== -1) {
      setActiveSlotIndex(nextEmpty);
    } else {
      setActiveSlotIndex((activeSlotIndex + 1) % 3);
    }

    showNotice(`¡${mat.name} colocado en el alambique!`);
  };

  const handleRemoveSlot = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    const nextSlots: SlotsTuple = [...slots] as SlotsTuple;
    nextSlots[index] = null;
    setSlots(nextSlots);
    setVariantIdx(0);
    setActiveSlotIndex(index);
  };

  const handleClearBoard = () => {
    sound.playSFX('click');
    setSlots([null, null, null]);
    setVariantIdx(0);
    setBrewQuantity(1);
    setActiveSlotIndex(0);
  };

  const handleAutoFillRecipe = (recipe: PotionRecipe) => {
    const resolved: (PotionMaterialCatalogItem | null)[] = recipe.ingredients.map(
      (spec) => POTION_MATERIALS_CATALOG.find((m) => m.icon === spec.icon) ?? null
    );
    if (resolved.some((m) => !m)) return;

    const placedTuple: SlotsTuple = [resolved[0], resolved[1], resolved[2]];
    const matches = findMatchingPotionRecipes(
      resolved.map((m) => (m ? m.icon : ''))
    );
    const desiredVariantIdx = Math.max(
      0,
      matches.findIndex((m) => m.id === recipe.id)
    );

    sound.playSFX('click');
    setSlots(placedTuple);
    setVariantIdx(desiredVariantIdx);
    setActiveSlotIndex(0);
    setRecipeBookOpen(false);
    showNotice(`¡Ingredientes para ${recipe.name} listos en el alambique!`);
  };

  const handleBrew = () => {
    if (!activeFormula || slottedIngredients.length === 0) {
      showNotice('Coloca de 1 a 3 ingredientes de la rueda en el alambique.', true);
      return;
    }

    const qty = Math.max(1, brewQuantity);
    const totalGold = activeFormula.costGold * qty;

    if (gold < totalGold) {
      sound.playSFX('hurt');
      showNotice('¡Oro insuficiente para destilar!', true);
      return;
    }

    if (!hasEnoughMaterials) {
      sound.playSFX('hurt');
      showNotice('¡Faltan materiales en la alacena!', true);
      return;
    }

    const deducted = deductMaterials(
      activeFormula.ingredients.map((i) => ({
        icon: i.icon,
        name: i.name,
        count: i.need * qty,
      }))
    );
    if (!deducted) {
      sound.playSFX('hurt');
      showNotice('¡Faltan materiales en la alacena!', true);
      return;
    }

    addGold(-totalGold);
    sound.playSFX('victory');
    launchConfetti({ particleCount: 45, spread: 60 });

    const rarity = rarityForStars(activeFormula.stars);
    addShelfItem({
      id: `crafted_${activeFormula.id}`,
      name: activeFormula.name,
      category: 'food',
      count: qty,
      icon: activeFormula.icon,
      rarity,
      description: `${activeFormula.effectBadge} · ${activeFormula.description}`,
      priceGold: Math.round(activeFormula.costGold * 0.65),
    });

    if (isOfficialMatch && !discoveredSet.has(activeFormula.id)) {
      const nextDiscovered = [...discoveredRecipes, activeFormula.id];
      setDiscoveredRecipes(nextDiscovered);
      safeStorage.setItem(POTION_DISCOVERED_KEY, JSON.stringify(nextDiscovered));
    }

    setStats((prev) => {
      const next: PotionMilestoneStats = {
        totalBrewed: prev.totalBrewed + qty,
        rCount: rarity === 'R' ? prev.rCount + qty : prev.rCount,
        srCount: rarity === 'SR' ? prev.srCount + qty : prev.srCount,
        ssrCount: rarity === 'SSR' ? prev.ssrCount + qty : prev.ssrCount,
        brewedCategories: prev.brewedCategories.includes(activeFormula.category)
          ? prev.brewedCategories
          : [...prev.brewedCategories, activeFormula.category],
        brewedElements: prev.brewedElements.includes(activeFormula.element)
          ? prev.brewedElements
          : [...prev.brewedElements, activeFormula.element],
      };
      safeStorage.setItem(POTION_STATS_KEY, JSON.stringify(next));
      return next;
    });

    showNotice(
      qty > 1
        ? `¡${activeFormula.name} ×${qty} destiladas y guardadas en tu alforja!`
        : `¡${activeFormula.name} destilada y guardada en tu alforja!`,
      false,
      { icon: activeFormula.icon, category: activeFormula.category }
    );

    setBrewQuantity(1);
    setSlots([null, null, null]);
    setVariantIdx(0);
    setActiveSlotIndex(0);
  };

  const claimOne = (id: string, crystals: number) => {
    if (claimed.includes(id)) return;
    const next = [...claimed, id];
    setClaimed(next);
    safeStorage.setItem(POTION_CLAIMED_KEY, JSON.stringify(next));
    addAstralShards(crystals);
    sound.playSFX('coin');
    showNotice(`¡Hito completado! +${crystals} Cristales del Recuerdo`);
  };

  const claimAll = (rewards: { id: string; crystals: number }[]) => {
    const pending = rewards.filter((r) => !claimed.includes(r.id));
    if (pending.length === 0) return;
    const next = [...claimed, ...pending.map((r) => r.id)];
    setClaimed(next);
    safeStorage.setItem(POTION_CLAIMED_KEY, JSON.stringify(next));
    const total = pending.reduce((sum, r) => sum + r.crystals, 0);
    addAstralShards(total);
    sound.playSFX('coin');
    showNotice(`¡Todos los hitos reclamados! +${total} Cristales del Recuerdo`);
  };

  const handleBuyPotionIngredient = (mat: PotionMaterialCatalogItem) => {
    if (gold < mat.priceGold) {
      sound.playSFX('hurt');
      showNotice(`¡Oro insuficiente! Necesitas ${mat.priceGold} oro para ${mat.name}.`, true);
      return;
    }
    sound.playSFX('coin');
    addGold(-mat.priceGold);
    addShelfItem({
      id: mat.id,
      name: mat.name,
      category: 'materials',
      count: 1,
      icon: mat.icon,
      rarity: mat.rarity,
      description: mat.description,
      priceGold: Math.round(mat.priceGold * 0.55),
    });
    showNotice(`+${mat.name} guardado en la alacena`);
  };

  const handleClaimDailyPotionSamples = () => {
    if (!canClaimDailySamples) {
      sound.playSFX('hurt');
      showNotice('Ya reclamaste el suministro gratuito de hoy. Vuelve mañana.', true);
      return;
    }
    sound.playSFX('powerup');
    POTION_MATERIALS_CATALOG.forEach((mat) => {
      addShelfItem({
        id: mat.id,
        name: mat.name,
        category: 'materials',
        count: 2,
        icon: mat.icon,
        rarity: mat.rarity,
        description: mat.description,
        priceGold: Math.round(mat.priceGold * 0.55),
      });
    });
    safeStorage.setItem(POTION_DAILY_SAMPLES_KEY, todayKey);
    setLastSampleClaimDay(todayKey);
    showNotice('¡Suministros diarios añadidos (+2 de cada ingrediente)!');
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;
  const isBodyPortal = typeof document !== 'undefined' && portalTarget === document.body;

  const activeCategoryMeta = POTION_INGREDIENT_CATEGORIES.find(
    (c) => c.id === selectedCategory
  );

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden select-none font-sans text-[#fef3c7] animate-fade-in bg-[#180c06]">
      {/* Fondo ilustrado de la Botica de Icespear intacto */}
      <img
        src="/src/assets/images/potion_apothecary_bg.webp"
        alt="Botica de Pociones de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
      />

      {/* Aviso temporal con colores planos */}
      {notice && (
        <div
          role="status"
          className="absolute top-[64px] left-1/2 -translate-x-1/2 z-40 w-[min(90%,344px)] min-h-[48px] px-3 py-2 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {notice.icon && !notice.isError ? (
              <PotionItemIcon
                src={notice.icon}
                alt=""
                category={notice.category}
                className="w-7 h-7 shrink-0"
              />
            ) : (
              <span
                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  notice.isError
                    ? 'mat-crimson bg-[#B93829] border-[#2A0B07] text-white'
                    : 'mat-emerald bg-[#1D8A5A] border-[#103824] text-white'
                }`}
              >
                {notice.isError ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
              </span>
            )}
            <span className="font-serif font-black text-[10px] text-[#281004] leading-tight line-clamp-2">
              {notice.text}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setNotice(null);
            }}
            aria-label="Cerrar aviso"
            className="w-6 h-6 rounded-md mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. CABECERA PLANA SOBRE EL MARCO DE ROBLE                     */}
      {/* ------------------------------------------------------------- */}
      <header className="relative z-20 w-full pt-2.5 pb-1.5 px-3 flex items-center justify-between gap-2">
        {/* Botón Volver */}
        <button
          type="button"
          onClick={handleBack}
          className="w-10 h-10 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform shrink-0"
          title={viewMode === 'ingredients' ? 'Volver a Categorías' : 'Salir de la Botica'}
          aria-label="Volver"
        >
          {viewMode === 'ingredients' ? (
            <ArrowLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          ) : (
            <ChevronLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          )}
        </button>

        {/* Placa Central: Título "Botica de Icespear" + Oro del jugador */}
        <button
          type="button"
          onClick={() =>
            openItemSource({
              id: 'currency_gold',
              name: 'Monedas de Oro',
              categoryHint: 'currency',
            })
          }
          title="Monedas de Oro · Pulsa para ver dónde conseguirlas"
          className="flex-1 max-w-[218px] h-[44px] px-3 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-transform"
        >
          <span className="font-serif font-black text-[12px] text-[#281004] leading-none tracking-tight whitespace-nowrap">
            Botica de Icespear
          </span>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-[#5A3114] leading-none">
            <PotionCoinIcon className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums font-black text-[#281004]">
              {gold.toLocaleString('en-US')}
            </span>
            <span aria-hidden="true" className="text-[#8A5A32]">·</span>
            <span className="font-serif font-black text-[#166534]">
              {viewMode === 'ingredients' && activeCategoryMeta
                ? activeCategoryMeta.name
                : 'Alambique'}
            </span>
          </div>
        </button>

        {/* Botón Derecho: Alacena */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setPantryOpen(true);
          }}
          className="h-[42px] px-3 rounded-[9px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform cursor-pointer shrink-0"
          title="Alacena de materiales"
        >
          <ShoppingBag className="w-4 h-4 text-[#240F04] shrink-0" strokeWidth={2.5} />
          <span className="font-serif font-black text-[10.5px] text-[#240F04] tracking-tight whitespace-nowrap">
            Alacena
          </span>
        </button>
      </header>

      {/* ------------------------------------------------------------- */}
      {/* 2. RUEDA ORBITAL DE INGREDIENTES (COLORES PLANOS)             */}
      {/* ------------------------------------------------------------- */}
      <section className="relative z-10 flex-1 w-full flex flex-col items-center justify-center overflow-hidden">
        {/* Aro orbital limpio */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-65">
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
            stroke="#1D8A5A"
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </svg>

        {/* VISTA 1: CATEGORÍAS DE INGREDIENTES EN ÓRBITA */}
        {viewMode === 'categories' && (
          <div className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in">
            {POTION_INGREDIENT_CATEGORIES.map((cat, idx) => {
              const catItems = POTION_MATERIALS_CATALOG.filter((m) => m.category === cat.id);
              const totalStock = catItems.reduce(
                (sum, m) => sum + materialHave(m.icon, m.name),
                0
              );
              return (
                <button
                  key={cat.id}
                  type="button"
                  style={{
                    ...orbitalStyle(idx, POTION_INGREDIENT_CATEGORIES.length),
                    animationDelay: `${idx * 45}ms`,
                  }}
                  onClick={() => handleSelectCategory(cat.id)}
                  className="absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none"
                >
                  <div className="relative w-[58px] h-[58px] rounded-full mat-wood-dark bg-[#3D1D0D] border-2 border-[#C88D32] shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108">
                    <div className="w-9 h-9 flex items-center justify-center">
                      <PotionItemIcon src={cat.icon} alt={cat.name} className="w-8 h-8" />
                    </div>
                    <span
                      className={`absolute -bottom-1 -right-1 z-20 min-w-[20px] h-[18px] px-1 rounded-full border-2 border-[#1A0A04] font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702] ${
                        totalStock > 0
                          ? 'mat-brass bg-[#E5A93B] text-[#240F04]'
                          : 'bg-[#3B2920] text-[#D6D3D1]'
                      }`}
                    >
                      {totalStock}
                    </span>
                  </div>
                  <span className="mt-1 px-1.5 py-[1px] rounded mat-wood-dark bg-[#2A1407]/90 border border-[#4A2511] font-serif text-[10px] font-black text-center text-[#FEF3C7] max-w-[84px] truncate">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* VISTA 2: INGREDIENTES INDIVIDUALES EN ÓRBITA PARA COLOCAR A MANO */}
        {viewMode === 'ingredients' && (
          <div
            key={`ing-${selectedCategory}`}
            className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in"
          >
            {categoryMaterials.map((mat, idx) => {
              const count = materialHave(mat.icon, mat.name);
              const isSelected = slots.some((s) => s?.icon === mat.icon);

              return (
                <button
                  key={mat.id}
                  type="button"
                  style={{
                    ...orbitalStyle(idx, categoryMaterials.length),
                    animationDelay: `${idx * 45}ms`,
                  }}
                  onClick={() => handleSelectIngredient(mat)}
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
                      <PotionItemIcon src={mat.icon} alt={mat.name} className="w-8 h-8" />
                    </div>

                    {isSelected && (
                      <span
                        title="Ya colocado en el alambique"
                        className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white flex items-center justify-center shadow-[0_2px_0_#160702]"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                      </span>
                    )}

                    <span
                      className={`absolute -bottom-1 -right-1 z-20 min-w-[20px] h-[18px] px-1 rounded-full border-2 border-[#1A0A04] font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702] ${
                        count > 0
                          ? 'mat-brass bg-[#E5A93B] text-[#240F04]'
                          : 'bg-[#3B2920] text-[#D6D3D1]'
                      }`}
                    >
                      {count}
                    </span>
                  </div>

                  <span className="mt-1 px-1.5 py-[1px] rounded mat-wood-dark bg-[#2A1407]/90 border border-[#4A2511] font-serif text-[9px] font-bold text-center text-[#FEF3C7] max-w-[84px] leading-tight line-clamp-2">
                    {mat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* 3. MESA DE ALQUIMIA CON 3 HUECOS MANUALES                     */}
      {/* ------------------------------------------------------------- */}
      <div className="relative z-20 w-full pt-1 pb-3 px-3 flex flex-col items-center">
        {/* Selector de Cantidad a Destilar */}
        {slottedIngredients.length >= 1 && (
          <div className="w-full max-w-[356px] h-[40px] mb-1.5 px-3 rounded-[9px] mat-wood-oak bg-[#4A2511] border-2 border-[#1B0A03] shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#140702] flex items-center justify-between gap-2 animate-fade-in">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-serif font-black text-[10.5px] text-[#FEF3C7] whitespace-nowrap">
                Cantidad a destilar
              </span>
              <span className="font-mono tabular-nums text-[9px] font-bold text-[#FDE68A] whitespace-nowrap">
                (Máx {maxAvailableByMaterials})
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setBrewQuantity((q) => Math.max(1, q - 1));
                }}
                disabled={brewQuantity <= 1}
                aria-label="Reducir cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Minus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <div className="w-[42px] h-[26px] rounded-[6px] mat-wood-dark bg-[#2B1307] border-2 border-[#1B0A03] flex items-center justify-center">
                <input
                  type="number"
                  min={1}
                  max={maxBrewableQuantity}
                  value={brewQuantity}
                  aria-label="Cantidad a destilar"
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setBrewQuantity(1);
                      return;
                    }
                    setBrewQuantity(Math.max(1, Math.min(parsed, maxBrewableQuantity)));
                  }}
                  className="w-full h-full bg-transparent text-center font-mono tabular-nums font-black text-[11px] text-[#FEF3C7] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setBrewQuantity((q) => Math.min(maxBrewableQuantity, q + 1));
                }}
                disabled={brewQuantity >= maxBrewableQuantity}
                aria-label="Aumentar cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Plus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setBrewQuantity(maxBrewableQuantity);
                }}
                disabled={maxAvailableByMaterials <= 1 || brewQuantity >= maxBrewableQuantity}
                className="px-2 h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-55 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <span className="font-serif font-black text-[9.5px] uppercase tracking-tight text-[#240F04]">
                  Máx
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Vista previa del preparado resultante */}
        <div className="w-full max-w-[356px] mb-1.5">
          {activeFormula ? (
            <div className="w-full min-h-[48px] px-3 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <PotionItemIcon
                  src={activeFormula.icon}
                  alt={activeFormula.name}
                  category={activeFormula.category}
                  className="w-8 h-8 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 leading-none">
                    <span className="font-serif font-black text-[10.5px] text-[#281004] truncate">
                      {activeFormula.name}
                    </span>
                    <span className="text-[9px] font-mono font-black text-[#7C2D12] shrink-0">
                      · {rarityForStars(activeFormula.stars)}
                    </span>
                    {isOfficialMatch && !discoveredSet.has(activeFormula.id) && (
                      <span className="px-1 py-0.5 rounded mat-emerald bg-[#1D8A5A] text-white text-[7.5px] font-black uppercase tracking-tight shrink-0">
                        ¡Nueva!
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 leading-none">
                    <ElementOrbIcon
                      src={activeFormula.elementOrb}
                      element={activeFormula.element}
                      className="w-3 h-3"
                    />
                    <span className="text-[9px] font-bold text-[#166534] truncate">
                      {activeFormula.effectBadge} ·{' '}
                      {slottedIngredients.length === 3
                        ? `Grado ${activeFormula.level}`
                        : 'Destilado parcial'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Coste total en oro pulsable */}
                <button
                  type="button"
                  onClick={() =>
                    openItemSource({
                      id: 'currency_gold',
                      name: 'Monedas de Oro',
                      categoryHint: 'currency',
                    })
                  }
                  title="Coste en oro · Pulsa para ver dónde conseguir más"
                  className="flex items-center gap-1 px-1.5 py-1 rounded-[5px] mat-wood-dark bg-[#2B1307] border-2 border-[#1B0A03] cursor-pointer active:scale-95 transition-transform"
                >
                  <PotionCoinIcon className="w-3 h-3" />
                  <span
                    className={`font-mono tabular-nums font-black text-[9.5px] leading-none ${
                      gold >= totalCostGold ? 'text-[#FDE68A]' : 'text-[#FCA5A5]'
                    }`}
                  >
                    {totalCostGold.toLocaleString('en-US')}
                  </span>
                </button>

                {/* Selector si varias recetas comparten los mismos 3 ingredientes */}
                {matchingRecipes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setVariantIdx((v) => (v + 1) % matchingRecipes.length);
                    }}
                    title="Cambiar fórmula equivalente"
                    aria-label="Cambiar fórmula equivalente"
                    className="h-7 px-1.5 rounded-[5px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] font-mono tabular-nums font-black text-[9px] flex items-center gap-0.5 shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>
                      {(variantIdx % matchingRecipes.length) + 1}/{matchingRecipes.length}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClearBoard}
                  className="w-7 h-7 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer shrink-0"
                  title="Vaciar alambique"
                  aria-label="Vaciar alambique"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#240F04] stroke-[2.8]" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full text-center text-[10.5px] text-[#FDE68A] font-serif font-bold [text-shadow:0_1.5px_0_#160702] py-0.5">
              Coloca de 1 a 3 ingredientes distintos en el alambique para destilar.
            </div>
          )}
        </div>

        {/* Mesa de Alquimia de roble con remaches de latón y 3 Huecos Circulares */}
        <div className="relative w-[346px] h-[98px] rounded-[12px] mat-wood-oak bg-[#5C2E14] border-2 border-[#240F04] shadow-[inset_0_2px_0_#8B4E24,0_4px_0_#160702] flex items-center justify-center">
          <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <div className="w-full flex items-center justify-center gap-7 px-3">
            {[0, 1, 2].map((slotIdx) => {
              const item = slots[slotIdx];
              const isActive = activeSlotIndex === slotIdx;
              const matchedSpec = item
                ? activeFormula?.ingredients.find((i) => i.icon === item.icon)
                : null;
              const needTotal = matchedSpec ? matchedSpec.need * brewQuantity : 1;
              const have = item ? materialHave(item.icon, item.name) : 0;
              const enough = item ? have >= needTotal : false;

              return (
                <div key={slotIdx} className="relative flex flex-col items-center">
                  {/* Puntero dorado sobre el hueco activo */}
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

                  {/* Socket circular en la mesa */}
                  <div
                    onClick={() => {
                      sound.playSFX('click');
                      setActiveSlotIndex(slotIdx);
                    }}
                    className={`relative w-[58px] h-[58px] rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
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
                              name: item.name,
                              icon: item.icon,
                              categoryHint: 'potion_material',
                              ownedCountOverride: have,
                            });
                          }}
                          title={`${item.name} (${have}/${needTotal}) · Pulsa para ver dónde conseguirlo`}
                          className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:scale-105 transition-transform"
                        >
                          <PotionItemIcon src={item.icon} alt={item.name} className="w-8 h-8" />
                        </button>

                        {/* Botón rojo X para quitar ingrediente */}
                        <button
                          type="button"
                          onClick={(e) => handleRemoveSlot(slotIdx, e)}
                          className="absolute -top-1 -right-1 w-5 h-5 rounded-full mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white flex items-center justify-center shadow-[0_2px_0_#160702] active:scale-90 cursor-pointer transition-transform z-20"
                          title="Quitar ingrediente"
                          aria-label="Quitar ingrediente"
                        >
                          <X className="w-3 h-3 stroke-[3]" />
                        </button>

                        {/* Contador have/need */}
                        <span
                          className={`absolute -bottom-1 -right-1 z-20 min-w-[24px] h-[17px] px-1 rounded-full border-2 border-[#1A0A04] font-mono tabular-nums font-black text-[8.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702] ${
                            enough
                              ? 'mat-emerald bg-[#1D8A5A] text-white'
                              : 'mat-crimson bg-[#B93829] text-white'
                          }`}
                        >
                          {have}/{needTotal}
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-[#E5A93B] leading-none">
                        <Plus className="w-4 h-4 stroke-[2.6]" />
                        <span className="mt-0.5 text-[9.5px] font-black font-mono tabular-nums text-[#FDE68A]">
                          {slotIdx + 1}
                        </span>
                      </div>
                    )}
                  </div>

                  <span className="mt-0.5 text-[8.5px] font-serif font-bold text-[#FEF3C7] max-w-[78px] truncate [text-shadow:0_1px_0_#160702] leading-tight">
                    {item ? item.name : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* 4. FILA INFERIOR: HITOS, BOTÓN DESTILAR Y RECETARIO ALQUIMIA  */}
        {/* ------------------------------------------------------------- */}
        <div className="w-full max-w-[366px] flex items-center justify-between gap-2.5 mt-2 px-1">
          {/* Medallón Circular de Hitos de la Botica */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setMilestonesOpen(true);
            }}
            className="relative w-12 h-12 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer transition-transform shrink-0"
            title="Hitos de la Botica"
            aria-label="Abrir Hitos de la Botica"
          >
            <Trophy className="w-5 h-5 text-[#FDE68A]" />
            {unclaimedMilestones > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
                {unclaimedMilestones}
              </span>
            )}
          </button>

          {/* Botón Principal "Destilar" */}
          <button
            type="button"
            onClick={handleBrew}
            disabled={!canBrew}
            className={`flex-1 h-[46px] rounded-[10px] border-2 border-[#103824] flex items-center justify-center gap-2 transition-transform ${
              canBrew
                ? 'mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_4px_0_#103824] cursor-pointer active:translate-y-0.5'
                : 'mat-wood-dark bg-[#3B2920] border-[#1B0A03] shadow-[0_3px_0_#140702] cursor-not-allowed opacity-60'
            }`}
          >
            <FlaskConical
              className={`w-5 h-5 ${canBrew ? 'text-[#FEF08A]' : 'text-[#D6D3D1]'}`}
            />
            <span className="font-serif font-black text-[14px] tracking-wide uppercase text-white [text-shadow:0_1.5px_0_#103824] whitespace-nowrap">
              {activeFormula && brewQuantity > 1 ? `Destilar ×${brewQuantity}` : 'Destilar'}
            </span>
          </button>

          {/* Medallón Circular del Recetario de Alquimia */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setRecipeBookOpen(true);
            }}
            className="relative w-12 h-12 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer transition-transform shrink-0"
            title="Recetario de Alquimia"
            aria-label="Abrir Recetario de Alquimia"
          >
            <BookOpen className="w-5 h-5 text-[#FDE68A]" />
            <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
              {discoveredRecipes.length}
            </span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. RECETARIO DE ALQUIMIA (PERGAMINO PLANO CEL-SHADED)         */}
      {/* ------------------------------------------------------------- */}
      {recipeBookOpen &&
        portalTarget &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Recetario de Alquimia"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setRecipeBookOpen(false);
              }
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[115] bg-black/70 flex items-center justify-center px-3 py-3 select-none animate-fade-in`}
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
                  setRecipeBookOpen(false);
                }}
                title="Cerrar Recetario"
                aria-label="Cerrar Recetario de Alquimia"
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
                  <div className="w-10 h-10 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5 text-[#FDE68A]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-serif font-black text-[15px] text-[#281004] leading-tight truncate">
                      Recetario de Alquimia
                    </h2>
                    <p className="text-[10px] font-mono tabular-nums font-bold text-[#6E3E1B] truncate">
                      {discoveredRecipes.length}/{POTION_RECIPES.length} fórmulas descubiertas
                    </p>
                  </div>
                </div>

                {/* Buscador y Filtros */}
                <div className="py-2 space-y-1.5 border-b-2 border-[#8E6232]/50 shrink-0">
                <div className="h-[32px] px-2.5 bg-[#FFF6E5] border-2 border-[#2A1407] rounded-[7px] flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-[#5A3114] shrink-0" />
                  <input
                    type="text"
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="Buscar poción o ingrediente..."
                    className="w-full bg-transparent text-[11px] font-semibold text-[#281004] placeholder:text-[#8E6232] focus:outline-none"
                  />
                  {recipeSearch && (
                    <button
                      type="button"
                      onClick={() => setRecipeSearch('')}
                      aria-label="Limpiar búsqueda"
                      className="text-[#5A3114] hover:text-[#281004] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setRecipeFilter('todas');
                    }}
                    className={`py-1 px-1 rounded-[6px] text-[9.5px] font-serif font-black whitespace-nowrap cursor-pointer transition-colors border-2 ${
                      recipeFilter === 'todas'
                        ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03] shadow-[0_2px_0_#140702]'
                        : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                    }`}
                  >
                    Todas
                  </button>
                  {POTION_CATEGORIES.map((cat) => {
                    const active = recipeFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setRecipeFilter(cat.id);
                        }}
                        className={`py-1 px-1 rounded-[6px] text-[9.5px] font-serif font-black whitespace-nowrap cursor-pointer transition-colors border-2 ${
                          active
                            ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03] shadow-[0_2px_0_#140702]'
                            : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lista de fórmulas */}
              <div className="flex-1 min-h-0 overflow-y-auto pt-2 space-y-1.5 pr-1 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
                {filteredBookRecipes.length === 0 ? (
                  <div className="text-center py-8 text-[#5A3114] text-xs font-serif font-bold">
                    No hay recetas que coincidan con la búsqueda.
                  </div>
                ) : (
                  <>
                    {filteredBookRecipes.slice(0, recipePageLimit).map((rec) => {
                      const isDiscovered = discoveredSet.has(rec.id);
                      const hasAllMaterials = rec.ingredients.every(
                        (i) => materialHave(i.icon, i.name) >= i.need
                      );
                      return (
                        <div
                          key={rec.id}
                          className="w-full min-h-[60px] px-2.5 py-1.5 rounded-[9px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-[8px] border-2 border-[#2A1407] mat-wood-dark bg-[#36190A] flex items-center justify-center shrink-0">
                              <PotionItemIcon
                                src={rec.icon}
                                alt={rec.name}
                                category={rec.category}
                                className="w-8 h-8"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1 leading-tight">
                                <span className="font-serif font-black text-[10.5px] text-[#281004] truncate">
                                  {rec.name}
                                </span>
                                <span className="text-[8.5px] font-mono font-black text-[#7C2D12] shrink-0">
                                  · {rarityForStars(rec.stars)}
                                </span>
                                {isDiscovered && (
                                  <CheckCircle2 className="w-3 h-3 text-[#166534] shrink-0" />
                                )}
                              </div>
                              <div className="flex items-center gap-1 text-[8.5px] font-bold text-[#166534] leading-tight mt-0.5 min-w-0">
                                <ElementOrbIcon
                                  src={rec.elementOrb}
                                  element={rec.element}
                                  className="w-2.5 h-2.5"
                                />
                                <span className="truncate">{rec.effectBadge}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#4C240C] shrink-0">
                                  <PotionCoinIcon className="w-2.5 h-2.5" />
                                  {rec.costGold}
                                </span>
                              </div>
                              <p className="text-[8px] font-semibold text-[#5A3114] truncate mt-0.5">
                                {rec.ingredients
                                  .map((i) => `${i.name} (${materialHave(i.icon, i.name)}/${i.need})`)
                                  .join(' · ')}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAutoFillRecipe(rec)}
                            className={`px-2.5 py-1.5 rounded-[6px] border-2 font-serif font-black text-[10px] active:translate-y-0.5 transition-transform cursor-pointer shrink-0 ${
                              hasAllMaterials
                                ? 'border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white shadow-[0_2px_0_#103824]'
                                : 'border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] shadow-[0_2px_0_#241005]'
                            }`}
                          >
                            Colocar
                          </button>
                        </div>
                      );
                    })}
                    {recipePageLimit < filteredBookRecipes.length && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setRecipePageLimit((prev) => prev + 45);
                        }}
                        className="w-full py-2 rounded-[8px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] shadow-[0_2px_0_#160702] font-serif font-black text-[10.5px] cursor-pointer transition-colors"
                      >
                        Cargar más fórmulas (+45 · {Math.min(recipePageLimit, filteredBookRecipes.length)}/
                        {filteredBookRecipes.length})
                      </button>
                    )}
                  </>
                )}
                </div>
              </div>
            </div>
          </div>,
          portalTarget
        )}

      {/* ------------------------------------------------------------- */}
      {/* 6. ALACENA DE LA BOTICA (PERGAMINO PLANO CEL-SHADED)          */}
      {/* ------------------------------------------------------------- */}
      {pantryOpen &&
        portalTarget &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Alacena de la Botica"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setPantryOpen(false);
              }
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[115] bg-black/70 flex items-center justify-center px-3 py-3 select-none animate-fade-in`}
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
                  setPantryOpen(false);
                }}
                title="Cerrar Alacena"
                aria-label="Cerrar Alacena de la Botica"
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
                {/* Cabecera de la Alacena */}
                <div className="flex items-center gap-2.5 pb-2 pt-1 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
                  <div className="w-10 h-10 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5 text-[#FDE68A]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-serif font-black text-[15px] text-[#281004] leading-tight truncate">
                      Alacena de la Botica
                    </h2>
                    <p className="text-[10px] font-semibold text-[#6E3E1B] truncate">
                      Compra reactivos alquímicos y reclama muestras diarias
                    </p>
                  </div>
                </div>

              {/* Banner Suministro Diario Gratuito */}
              <div className="mt-2 px-2.5 py-2 rounded-[9px] border-2 border-[#103824] mat-emerald bg-[#165B40] flex items-center justify-between gap-2 shadow-[0_2px_0_#103824] shrink-0">
                <div className="min-w-0">
                  <span className="font-serif font-black text-[11px] text-white block leading-tight">
                    Muestras Diarias de Alquimia
                  </span>
                  <span className="text-[9px] font-semibold text-[#D1FAE5] block truncate">
                    {canClaimDailySamples
                      ? '+2 de cada ingrediente gratis hoy'
                      : 'Suministro de hoy ya reclamado'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClaimDailyPotionSamples}
                  disabled={!canClaimDailySamples}
                  className={`px-2.5 py-1.5 rounded-[6px] border-2 font-serif font-black text-[10px] shrink-0 transition-transform ${
                    canClaimDailySamples
                      ? 'border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] shadow-[0_2px_0_#160702] active:translate-y-0.5 cursor-pointer'
                      : 'border-[#1B0A03] mat-wood-dark bg-[#3B2920] text-[#D6D3D1] cursor-not-allowed'
                  }`}
                >
                  {canClaimDailySamples ? 'Reclamar' : 'Reclamado'}
                </button>
              </div>

              {/* Lista de ingredientes sobre tarjetas planas */}
              <div className="flex-1 min-h-0 overflow-y-auto pt-2 space-y-1.5 pr-1 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
                {POTION_MATERIALS_CATALOG.map((material) => {
                  const count = materialHave(material.icon, material.name);
                  const canAfford = gold >= material.priceGold;
                  return (
                    <div
                      key={material.id}
                      className="w-full min-h-[58px] px-2.5 py-1.5 rounded-[9px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            openItemSource({
                              id: material.id,
                              name: material.name,
                              icon: material.icon,
                              description: material.description,
                              categoryHint: 'potion_material',
                              ownedCountOverride: count,
                              onNavigate: () => setPantryOpen(false),
                            })
                          }
                          title={`Pulsa para ver dónde conseguir ${material.name}`}
                          aria-label={`Dónde conseguir ${material.name}`}
                          className="w-10 h-10 rounded-[8px] border-2 border-[#2A1407] mat-wood-dark bg-[#36190A] flex items-center justify-center shrink-0 cursor-pointer hover:border-[#E5A93B] active:scale-95 transition-transform"
                        >
                          <PotionItemIcon
                            src={material.icon}
                            alt={material.name}
                            className="w-7 h-7"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 leading-tight">
                            <span className="font-serif font-black text-[10.5px] text-[#281004] truncate">
                              {material.name}
                            </span>
                            <span className="text-[8px] font-mono font-black px-1 py-0.5 rounded mat-wood-oak bg-[#4A2511] text-[#FDE68A] shrink-0">
                              {material.rarity}
                            </span>
                          </div>
                          <span className="text-[8.5px] font-bold text-[#5A3114] block leading-tight mt-0.5">
                            En alacena:{' '}
                            <b className="font-mono tabular-nums text-[#166534]">{count}</b>
                          </span>
                          <span className="text-[8px] font-medium text-[#6B3D1C] block truncate leading-tight">
                            {material.description}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBuyPotionIngredient(material)}
                        title={`Comprar 1× ${material.name} por ${material.priceGold} oro`}
                        className={`px-2 py-1.5 rounded-[6px] border-2 font-mono tabular-nums font-black text-[10px] flex items-center gap-1 active:translate-y-0.5 transition-transform cursor-pointer shrink-0 ${
                          canAfford
                            ? 'border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] shadow-[0_2px_0_#241005]'
                            : 'border-[#2A0B07] mat-crimson bg-[#6E2018] text-[#FECACA] opacity-85'
                        }`}
                      >
                        <PotionCoinIcon className="w-3 h-3" />
                        <span>{material.priceGold}</span>
                      </button>
                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          </div>,
          portalTarget
        )}

      <PotionMilestonesModal
        isOpen={milestonesOpen}
        onClose={() => setMilestonesOpen(false)}
        stats={stats}
        claimedMilestones={claimed}
        onClaimMilestone={claimOne}
        onClaimAllMilestones={claimAll}
      />
    </div>
  );
};
