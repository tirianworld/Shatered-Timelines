import React, { Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import confetti from 'canvas-confetti';
import {
  COOKING_INGREDIENTS,
  INGREDIENT_CATEGORIES,
  IngredientCategory,
  CookingIngredient,
  CookingRecipe,
  TOTAL_COOKING_RECIPES,
  loadTavernCookingStock,
  saveTavernCookingStock,
  hasMonsterMaterial,
  loadChefAffection,
  saveChefAffection,
  loadDiscoveredRecipes,
  saveDiscoveredRecipes,
  TavernCookingStock,
  ChefAffectionData,
} from '../data/cookingData';
import { getAllCookingRecipes, matchCookingRecipe } from '../data/cookingRecipesList';
import { formatIngredientBonus } from '../data/cookingModularBuffs';
import { CookingIngredientIcon } from './CookingIngredientIcon';
import { DishIcon } from './DishIcon';
import { CookingSteamParticles } from './CookingSteamParticles';
import { resolveCookingMethod, resolvePreparationCategory } from '../utils/cookingMethod';
import { PENDING_KITCHEN_RECIPE_KEY, getTodayDateKey } from '../data/heroAffinityData';
import { safeStorage } from '../utils/storage';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const FREE_RATIONS_DATE_KEY = 'cdd_kitchen_free_rations_date_v1';

const GrandCrossCookingAnimation = lazyWithRetry(() =>
  import('./GrandCrossCookingAnimation').then((m) => ({ default: m.GrandCrossCookingAnimation }))
);
import {
  KITCHEN_INTRO_MISSION_ID,
  KITCHEN_INTRO_SEEN_KEY,
  KITCHEN_MONSTERS_INTRO_MISSION_ID,
  KITCHEN_MONSTERS_INTRO_PENDING_KEY,
  KITCHEN_MONSTERS_INTRO_SEEN_KEY,
  KITCHEN_MONSTERS_UNLOCK_KEY,
  KITCHEN_TUTORIAL_DONE_KEY,
  KITCHEN_TUTORIAL_INGREDIENT_IDS,
  KITCHEN_TUTORIAL_STEPS,
} from '../data/kitchenIntroData';
import {
  ChevronLeft,
  Heart,
  Flame,
  ShoppingBag,
  X,
  Check,
  Plus,
  Minus,
  RotateCcw,
  ArrowLeft,
  Lock,
  Search,
  BookOpen,
} from 'lucide-react';

interface TavernKitchenViewProps {
  onClose: () => void;
}

// Radio del anillo en píxeles: encaja íntegro en el interior del horno de piedra alto.
const ORBIT_RADIUS_PX = 108;
const ORBIT_CENTER_Y = 48;

// Primer paso del tutorial de Paco que se puede tocar: el inicial ("volver") solo
// tiene sentido cuando ya estás dentro de una categoría.
const FIRST_KITCHEN_TUTORIAL_STEP = KITCHEN_TUTORIAL_STEPS.findIndex((s) => s.kind !== 'back');

// Los monstruos se agrupan en las familias de siempre, pero solo se muestran
// las que tienen materiales de monstruo.
const MONSTER_SUBCATEGORIES = INGREDIENT_CATEGORIES.filter(
  (cat) =>
    cat.id !== 'monstruos' &&
    COOKING_INGREDIENTS.some(
      (ing) => ing.category === 'monstruos' && ing.subCategory === cat.id
    )
);

// Computes uniform orbital coordinates around the central hub without overlapping
const getOrbitalPositionStyle = (
  index: number,
  total: number,
  radiusPx = ORBIT_RADIUS_PX,
  centerY = ORBIT_CENTER_Y
) => {
  if (total <= 0) return { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' };
  // Start at -90 deg (-Math.PI / 2) so first item is at 12 o'clock (top center)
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

export const TavernKitchenView: React.FC<TavernKitchenViewProps> = ({ onClose }) => {
  const { gold, addGold, addShelfItem, navigateTo, setSelectedCombatMissionId, openItemSource } = useGame();

  // Navigation within the circle: categorías → subcategorías (solo Monstruos) → ingredientes.
  const [viewMode, setViewMode] = useState<'categories' | 'subcategories' | 'ingredients'>(
    'categories'
  );
  const [selectedCategory, setSelectedCategory] = useState<IngredientCategory>('carnes');
  // Familia elegida dentro de Monstruos (carnes, verduras, harinas…).
  const [selectedSubcategory, setSelectedSubcategory] = useState<IngredientCategory>('carnes');

  // Cutting board: 3 slots for ingredients
  const [slots, setSlots] = useState<[CookingIngredient | null, CookingIngredient | null, CookingIngredient | null]>([
    null,
    null,
    null,
  ]);

  // Active slot index (0, 1, or 2) - targeted by the golden pin pointer
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);

  // Stock of ingredients and chef affection
  const [stock, setStock] = useState<TavernCookingStock>(() => loadTavernCookingStock());
  const [affection, setAffection] = useState<ChefAffectionData>(() => loadChefAffection());
  const [discoveredRecipes, setDiscoveredRecipes] = useState<string[]>(() => loadDiscoveredRecipes());

  // UI Modals & Overlays
  const [isRecipeBookOpen, setIsRecipeBookOpen] = useState(false);
  const [recipeFilter, setRecipeFilter] = useState<string>('todas');
  const [recipeSearch, setRecipeSearch] = useState<string>('');
  const [recipePageLimit, setRecipePageLimit] = useState<number>(50);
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

  // Primera visita al fogón: cinemática de Paco (una sola vez).
  const kitchenIntroLaunched = useRef(false);

  useEffect(() => {
    if (kitchenIntroLaunched.current) return;
    if (safeStorage.getItem(KITCHEN_INTRO_SEEN_KEY) === 'seen') return;
    kitchenIntroLaunched.current = true;
    safeStorage.setItem(KITCHEN_INTRO_SEEN_KEY, 'seen');
    setViewMode('categories');
    setSelectedCombatMissionId(KITCHEN_INTRO_MISSION_ID);
    navigateTo('story');
  }, [navigateTo, setSelectedCombatMissionId]);

  // Al volver de la cinemática de Monstruos se abre directamente su rueda.
  useEffect(() => {
    if (safeStorage.getItem(KITCHEN_MONSTERS_INTRO_PENDING_KEY) !== '1') return;
    safeStorage.removeItem(KITCHEN_MONSTERS_INTRO_PENDING_KEY);
    setSelectedCategory('monstruos');
    setViewMode('subcategories');
  }, []);

  // Si llegamos desde el botón "Cocinar" del Menú de Afinidad, pre-cargamos los 3 ingredientes si la receta ya fue descubierta.
  useEffect(() => {
    const pendingKey = safeStorage.getItem(PENDING_KITCHEN_RECIPE_KEY);
    if (!pendingKey) return;
    safeStorage.removeItem(PENDING_KITCHEN_RECIPE_KEY);

    const discovered = loadDiscoveredRecipes();
    const expectedId = `rec_${pendingKey}`;
    if (!discovered.includes(expectedId)) return;

    const ingIds = pendingKey.split('__');
    const resolved = ingIds
      .map((id) => COOKING_INGREDIENTS.find((ing) => ing.id === id) ?? null)
      .filter((ing): ing is CookingIngredient => ing !== null);

    if (resolved.length === 3) {
      setSlots([resolved[0], resolved[1], resolved[2]]);
      setActiveSlotIndex(0);
      showNotice('¡Ingredientes de la comida favorita listos en la tabla!');
    }
  }, []);

  // La cocina de monstruos arranca cerrada: se abre al conseguir el primer componente.
  const monstersUnlocked =
    safeStorage.getItem(KITCHEN_MONSTERS_UNLOCK_KEY) === '1' || hasMonsterMaterial(stock);

  useEffect(() => {
    if (monstersUnlocked) safeStorage.setItem(KITCHEN_MONSTERS_UNLOCK_KEY, '1');
  }, [monstersUnlocked]);

  const discoveredSet = useMemo(() => new Set(discoveredRecipes), [discoveredRecipes]);

  // Filtered recipes memoized only when the Recipe Book modal is open
  const filteredRecipes = useMemo(() => {
    if (!isRecipeBookOpen) return [];
    const q = recipeSearch.trim().toLowerCase();
    return getAllCookingRecipes(COOKING_INGREDIENTS)
      .filter((rec) => {
        if (recipeFilter !== 'todas' && !rec.requiredCategories.includes(recipeFilter as any)) {
          return false;
        }
        if (q) {
          return (
            rec.name.toLowerCase().includes(q) ||
            rec.buffBadge.toLowerCase().includes(q) ||
            rec.lore.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aDisc = discoveredSet.has(a.id) ? 1 : 0;
        const bDisc = discoveredSet.has(b.id) ? 1 : 0;
        return bDisc - aDisc;
      });
  }, [isRecipeBookOpen, recipeFilter, recipeSearch, discoveredSet]);

  useEffect(() => {
    setRecipePageLimit(50);
  }, [recipeFilter, recipeSearch]);

  // Cooking state & celebration modal
  const [cookQuantity, setCookQuantity] = useState<number>(1);
  const [isCookingAnimation, setIsCookingAnimation] = useState(false);
  const [cookingSession, setCookingSession] = useState<{
    ingredients: CookingIngredient[];
    recipe: CookingRecipe;
    quantity: number;
  } | null>(null);
  const [cookedDishResult, setCookedDishResult] = useState<{
    recipe: CookingRecipe;
    baseQuantity: number;
    bonusRations: number;
    totalCount: number;
    affectionGain: number;
  } | null>(null);

  // Feedback notice banner
  const [kitchenNotice, setKitchenNotice] = useState<string | null>(null);

  const kitchenNoticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showNotice = (msg: string) => {
    if (kitchenNoticeTimer.current) clearTimeout(kitchenNoticeTimer.current);
    setKitchenNotice(msg);
    kitchenNoticeTimer.current = setTimeout(() => setKitchenNotice(null), 2500);
  };

  // -------------------------------------------------------------------------
  // Tutorial guiado de Paco: volver → categoría → ingrediente, tres veces.
  // Se muestra una sola vez y se reanuda si quedó a medias.
  // -------------------------------------------------------------------------
  const [kitchenTutorialStep, setKitchenTutorialStep] = useState<number>(() => {
    const introSeen = safeStorage.getItem(KITCHEN_INTRO_SEEN_KEY) === 'seen';
    const tutorialDone = safeStorage.getItem(KITCHEN_TUTORIAL_DONE_KEY) === 'done';
    return introSeen && !tutorialDone ? FIRST_KITCHEN_TUTORIAL_STEP : -1;
  });
  const kitchenTutorialKitGranted = useRef(false);

  const tutorialStage =
    kitchenTutorialStep >= 0 ? KITCHEN_TUTORIAL_STEPS[kitchenTutorialStep] : null;
  const tutorialCategoryTarget =
    tutorialStage?.kind === 'category' ? tutorialStage.category : null;
  const tutorialIngredientTarget =
    tutorialStage?.kind === 'ingredient' ? tutorialStage.ingredientId : null;
  const isTutorialBackStep = tutorialStage?.kind === 'back';
  const tutorialTargetName = tutorialCategoryTarget
    ? INGREDIENT_CATEGORIES.find((c) => c.id === tutorialCategoryTarget)?.name ?? ''
    : tutorialIngredientTarget
    ? COOKING_INGREDIENTS.find((i) => i.id === tutorialIngredientTarget)?.name ?? ''
    : '';

  // Durante el tutorial, lo que no hay que tocar se apaga en blanco y negro y se queda quieto.
  const tutorialIsActive = kitchenTutorialStep >= 0;
  const tutorialDimClass = (isTarget: boolean) =>
    tutorialIsActive && !isTarget
      ? 'grayscale opacity-60 transition-none! [&_*]:animate-none!'
      : '';
  const tutorialInertClass = (isTarget: boolean) =>
    tutorialIsActive && !isTarget
      ? 'grayscale opacity-60 transition-none! [&_*]:animate-none! pointer-events-none'
      : '';

  // Paco deja apartado lo necesario para el asado del día antes de empezar.
  useEffect(() => {
    if (kitchenTutorialStep < 0 || kitchenTutorialKitGranted.current) return;
    kitchenTutorialKitGranted.current = true;
    setStock((prev) => {
      const next = { ...prev };
      let changed = false;
      KITCHEN_TUTORIAL_INGREDIENT_IDS.forEach((id) => {
        if ((next[id] || 0) < 1) {
          next[id] = 1;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [kitchenTutorialStep]);

  const finishKitchenTutorial = () => {
    setKitchenTutorialStep(-1);
    safeStorage.setItem(KITCHEN_TUTORIAL_DONE_KEY, 'done');
  };

  const advanceKitchenTutorial = (
    currentView: 'categories' | 'subcategories' | 'ingredients' = viewMode
  ) => {
    if (kitchenTutorialStep < 0) return;
    let next = kitchenTutorialStep + 1;
    // El paso de "volver" solo tiene sentido si estamos viendo ingredientes.
    while (
      next < KITCHEN_TUTORIAL_STEPS.length &&
      KITCHEN_TUTORIAL_STEPS[next].kind === 'back' &&
      currentView !== 'ingredients'
    ) {
      next += 1;
    }
    if (next >= KITCHEN_TUTORIAL_STEPS.length) {
      finishKitchenTutorial();
      sound.playSFX('victory');
      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f59e0b', '#fbbf24', '#ef4444', '#10b981'],
        });
      } catch {
        // Safe fallback
      }
      showNotice('¡Tutorial completado! El asado del día está listo en la tabla.');
      return;
    }
    setKitchenTutorialStep(next);
  };

  // La flecha del header vuelve a categorías y, si toca, avanza el tutorial.
  const handleHeaderBack = () => {
    sound.playSFX('click');
    if (viewMode === 'subcategories') {
      setViewMode('categories');
      return;
    }
    if (viewMode === 'ingredients') {
      setViewMode(selectedCategory === 'monstruos' ? 'subcategories' : 'categories');
      if (isTutorialBackStep) {
        advanceKitchenTutorial('categories');
        return;
      }
      // Si se vuelve a medias de un ingrediente, el tutorial retrocede a su
      // categoría para no quedarse bloqueado.
      if (tutorialIngredientTarget) setKitchenTutorialStep(kitchenTutorialStep - 1);
      return;
    }
    onClose();
  };

  // Allow cooking with 1, 2, or 3 distinct ingredients
  const slottedIngredients = useMemo(
    () => slots.filter((s): s is CookingIngredient => s !== null),
    [slots]
  );
  const canCook = slottedIngredients.length >= 1;
  const maxAvailableToCook = useMemo(() => {
    if (slottedIngredients.length === 0) return 0;
    return Math.min(...slottedIngredients.map((ing) => stock[ing.id] || 0));
  }, [slottedIngredients, stock]);
  const maxCookableQuantity = Math.max(1, maxAvailableToCook);

  useEffect(() => {
    if (!canCook) {
      setCookQuantity(1);
    } else {
      setCookQuantity((prev) => Math.max(1, Math.min(prev, maxCookableQuantity)));
    }
  }, [canCook, maxCookableQuantity]);

  const previewRecipe: CookingRecipe | null = canCook
    ? matchCookingRecipe(slottedIngredients)
    : null;

  // Sync storage on change
  useEffect(() => {
    saveTavernCookingStock(stock);
  }, [stock]);

  useEffect(() => {
    saveChefAffection(affection);
  }, [affection]);

  useEffect(() => {
    saveDiscoveredRecipes(discoveredRecipes);
  }, [discoveredRecipes]);

  // Filter ingredients for current active category
  const categoryIngredients = COOKING_INGREDIENTS.filter((ing) =>
    selectedCategory === 'monstruos'
      ? ing.category === 'monstruos' && ing.subCategory === selectedSubcategory
      : ing.category === selectedCategory
  );

  // Switch to ingredients view for a clicked category
  const handleSelectCategory = (catId: IngredientCategory) => {
    if (tutorialCategoryTarget && catId !== tutorialCategoryTarget) {
      sound.playSFX('hurt');
      return;
    }
    // Bloqueada: la placa no responde hasta conseguir un componente de monstruo.
    if (catId === 'monstruos' && !monstersUnlocked) return;

    // La primera vez que se abre Monstruos, Paco explica la cocina exótica.
    if (
      catId === 'monstruos' &&
      safeStorage.getItem(KITCHEN_MONSTERS_INTRO_SEEN_KEY) !== 'seen'
    ) {
      safeStorage.setItem(KITCHEN_MONSTERS_INTRO_SEEN_KEY, 'seen');
      safeStorage.setItem(KITCHEN_MONSTERS_INTRO_PENDING_KEY, '1');
      setSelectedCombatMissionId(KITCHEN_MONSTERS_INTRO_MISSION_ID);
      navigateTo('story');
      return;
    }

    sound.playSFX('click');
    setSelectedCategory(catId);
    // Monstruos abre primero sus familias antes de enseñar los materiales.
    setViewMode(catId === 'monstruos' ? 'subcategories' : 'ingredients');
    if (tutorialCategoryTarget) advanceKitchenTutorial('ingredients');
  };

  // Familia de Monstruos: mismos nombres que las categorías normales.
  const handleSelectSubcategory = (catId: IngredientCategory) => {
    sound.playSFX('click');
    setSelectedSubcategory(catId);
    setViewMode('ingredients');
  };

  // Place ingredient onto current active slot on cutting board
  const handleSelectIngredient = (ingredient: CookingIngredient) => {
    if (tutorialIngredientTarget && ingredient.id !== tutorialIngredientTarget) {
      sound.playSFX('hurt');
      return;
    }

    const alreadyOnBoard = slots.some((s) => s?.id === ingredient.id);
    if (alreadyOnBoard) {
      sound.playSFX('hurt');
      showNotice('No puedes repetir ingredientes: pon uno distinto en cada hueco.');
      return;
    }

    const currentCount = stock[ingredient.id] || 0;
    if (currentCount <= 0) {
      sound.playSFX('hurt');
      showNotice(`¡Agotado! Consulta dónde conseguir ${ingredient.name}.`);
      if (!tutorialIsActive) {
        openItemSource({
          id: ingredient.id,
          name: ingredient.name,
          icon: ingredient.icon.startsWith('/') ? ingredient.icon : undefined,
          emoji: ingredient.icon.startsWith('/') ? undefined : ingredient.icon,
          categoryHint: 'cooking_ingredient',
          ownedCountOverride: 0,
        });
      }
      return;
    }

    sound.playSFX('click');
    const newSlots: [CookingIngredient | null, CookingIngredient | null, CookingIngredient | null] = [...slots];
    newSlots[activeSlotIndex] = ingredient;
    setSlots(newSlots);

    // Auto-advance pointer to next empty slot
    const nextEmpty = newSlots.findIndex((s) => s === null);
    if (nextEmpty !== -1) {
      setActiveSlotIndex(nextEmpty);
    } else {
      setActiveSlotIndex((activeSlotIndex + 1) % 3);
    }

    showNotice(`¡${ingredient.name} colocado en la tabla!`);
    if (tutorialIngredientTarget) advanceKitchenTutorial();
  };

  // Remove ingredient from a slot
  const handleRemoveSlot = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    const newSlots: [CookingIngredient | null, CookingIngredient | null, CookingIngredient | null] = [...slots];
    newSlots[index] = null;
    setSlots(newSlots);
    setActiveSlotIndex(index);
  };

  // Clear all slots
  const handleClearBoard = () => {
    sound.playSFX('click');
    setSlots([null, null, null]);
    setActiveSlotIndex(0);
  };

  // Cook the dish (works with 1, 2, or 3 distinct ingredients, single or batch quantity)
  const handleCook = () => {
    if (!canCook) return;

    const uniqueSlotIds = new Set(slottedIngredients.map((s) => s.id));
    if (uniqueSlotIds.size < slottedIngredients.length) {
      sound.playSFX('hurt');
      showNotice('Cada hueco debe tener un ingrediente distinto.');
      return;
    }

    const qty = Math.max(1, Math.min(cookQuantity, maxCookableQuantity));

    // Check stock for slotted ingredients
    const neededCounts: Record<string, number> = {};
    for (const slot of slottedIngredients) {
      neededCounts[slot.id] = (neededCounts[slot.id] || 0) + qty;
    }

    for (const [id, count] of Object.entries(neededCounts)) {
      if ((stock[id] || 0) < count) {
        sound.playSFX('hurt');
        const recipe = matchCookingRecipe(slottedIngredients);
        setQuickBuyModal({
          recipeName: recipe.name,
          recipeIcon: recipe.icon,
          ingredients: slottedIngredients,
          batchCount: Math.max(1, cookQuantity),
        });
        showNotice('¡Faltan ingredientes en la despensa!');
        return;
      }
    }

    // Deduct stock
    const newStock = { ...stock };
    for (const [id, count] of Object.entries(neededCounts)) {
      newStock[id] = Math.max(0, (newStock[id] || 0) - count);
    }
    setStock(newStock);

    // Start 7DS Grand Cross-inspired cooking animation
    const recipe = matchCookingRecipe(slottedIngredients);
    setCookingSession({ ingredients: slottedIngredients, recipe, quantity: qty });
    setIsCookingAnimation(true);
  };

  const handleFinishCookingAnimation = () => {
    const activeSession = cookingSession;
    setIsCookingAnimation(false);
    setCookingSession(null);
    if (!activeSession) return;

    const { recipe, quantity } = activeSession;
    let bonusRations = 0;
    for (let i = 0; i < quantity; i++) {
      if (Math.random() < 0.2) bonusRations += 1;
    }
    const countToAdd = quantity + bonusRations;

    // Add item to shelfInventory as food consumable
    addShelfItem({
      id: recipe.shelfItemId,
      name: recipe.name,
      category: 'food',
      count: countToAdd,
      icon: recipe.icon,
      rarity: recipe.rarity,
      description: `${recipe.lore} [${recipe.buffBadge}]: ${recipe.buffDescription}`,
      priceGold: recipe.rarity === 'UR' ? 600 : recipe.rarity === 'SSR' ? 450 : recipe.rarity === 'SR' ? 250 : 150,
    });

    // Update chef affection
    const singleAffGain = recipe.rarity === 'UR' ? 160 : recipe.rarity === 'SSR' ? 120 : recipe.rarity === 'SR' ? 80 : 50;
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

    if (recipe.specificIngredientIds?.length === 3 && !discoveredSet.has(recipe.id)) {
      setDiscoveredRecipes((prev) => [...prev, recipe.id]);
    }

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#f59e0b', '#ef4444', '#10b981', '#3b82f6'],
      });
    } catch {
      // Safe fallback
    }
    sound.playSFX('coin');

    setCookedDishResult({
      recipe,
      baseQuantity: quantity,
      bonusRations,
      totalCount: countToAdd,
      affectionGain: affGain,
    });

    setCookQuantity(1);
    setSlots([null, null, null]);
    setActiveSlotIndex(0);
  };

  // Quick auto-fill recipe from Cookbook (solo recetas ya descubiertas)
  const handleAutoFillRecipe = (recipe: CookingRecipe) => {
    if (!discoveredSet.has(recipe.id)) {
      sound.playSFX('hurt');
      showNotice(`Primero debes descubrir «${recipe.name}» cocinándola.`);
      return;
    }
    let ing1: CookingIngredient | null = null;
    let ing2: CookingIngredient | null = null;
    let ing3: CookingIngredient | null = null;

    if (recipe.specificIngredientIds && recipe.specificIngredientIds.length === 3) {
      ing1 = COOKING_INGREDIENTS.find((i) => i.id === recipe.specificIngredientIds![0]) || null;
      ing2 = COOKING_INGREDIENTS.find((i) => i.id === recipe.specificIngredientIds![1]) || null;
      ing3 = COOKING_INGREDIENTS.find((i) => i.id === recipe.specificIngredientIds![2]) || null;
    } else {
      const chosen: CookingIngredient[] = [];
      const usedCounts: Record<string, number> = {};

      for (const cat of recipe.requiredCategories) {
        // Try finding candidate with available stock first, always distinct
        let candidate = COOKING_INGREDIENTS.find(
          (i) =>
            i.category === cat &&
            !chosen.some((c) => c.id === i.id) &&
            (stock[i.id] || 0) > (usedCounts[i.id] || 0)
        );
        // Fallback to any distinct ingredient in that category, then any distinct ingredient
        if (!candidate) {
          candidate = COOKING_INGREDIENTS.find(
            (i) => i.category === cat && !chosen.some((c) => c.id === i.id)
          );
        }
        if (!candidate) {
          candidate = COOKING_INGREDIENTS.find((i) => !chosen.some((c) => c.id === i.id));
        }
        if (candidate) {
          chosen.push(candidate);
          usedCounts[candidate.id] = (usedCounts[candidate.id] || 0) + 1;
        }
      }

      ing1 = chosen[0] || null;
      ing2 = chosen[1] || null;
      ing3 = chosen[2] || null;
    }

    if (ing1 && ing2 && ing3) {
      sound.playSFX('click');
      setSlots([ing1, ing2, ing3]);
      setIsRecipeBookOpen(false);
      showNotice(`¡Ingredientes para ${recipe.name} listos en la tabla!`);
    }
  };

  // Buy ingredient from Pantry (los ingredientes de monstruo nunca se pueden comprar)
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

  // Compra en lote de todos los ingredientes comprables que faltan para la receta actual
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
      setCookQuantity(batchCount);
    }
    setQuickBuyModal(null);
    showNotice(
      hasUnbuyableMonster
        ? `Comprados los ingredientes normales (-${totalCost.toLocaleString('es-ES')} Oro). Faltan materiales de monstruo.`
        : `¡Ingredientes comprados para ${recipeName} ×${batchCount}!`
    );
  };

  // Claim daily free rations (solo una vez al día, +2 de cada ingrediente normal, sin monstruos)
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
    showNotice('¡+2 de cada ingrediente normal añadidos a la despensa (sin monstruos)!');
  };

  return (
    <div className="absolute inset-0 w-full h-full bg-[#1a0a04] text-[#fef3c7] flex flex-col justify-between overflow-hidden select-none z-50 animate-fade-in font-sans">
      {/* Fondo ilustrado del Fogón de Icespear intacto */}
      <img
        src="/src/assets/images/kitchen_hearth_tall_oven.webp"
        alt="Cocina del Fogón de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
      />

      {/* Aviso temporal en colores planos */}
      {kitchenNotice && (
        <div
          role="status"
          className="absolute top-[64px] left-1/2 -translate-x-1/2 z-40 w-[min(90%,340px)] min-h-[46px] px-3 py-2 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-center gap-2 animate-fade-in"
        >
          <span className="w-6 h-6 rounded-full border-2 border-[#2A1004] mat-terracotta bg-[#D46224] text-white flex items-center justify-center shrink-0">
            <Flame className="w-3.5 h-3.5" />
          </span>
          <span className="font-serif font-black text-[10.5px] text-[#281004] leading-tight text-center">
            {kitchenNotice}
          </span>
        </div>
      )}

      {/* Tutorial de Paco en colores planos */}
      {kitchenTutorialStep >= 0 && !kitchenNotice && (
        <div className="absolute top-[64px] left-1/2 -translate-x-1/2 z-40 w-[min(92%,348px)] min-h-[44px] px-3 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-center pointer-events-none">
          <p className="font-serif font-black text-[10.5px] text-[#281004] text-center leading-tight">
            {tutorialStage?.kind === 'back'
              ? 'Toca la flecha de arriba para volver a las categorías.'
              : tutorialStage?.kind === 'category'
              ? `Toca la categoría ${tutorialTargetName}.`
              : `Toca ${tutorialTargetName} para ponerlo en la tabla.`}
          </p>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1. CABECERA PLANA SOBRE EL ARCO DE PIEDRA                     */}
      {/* ------------------------------------------------------------- */}
      <header className="relative z-20 w-full pt-2.5 pb-1.5 px-3 flex items-center justify-between gap-2">
        {/* Botón Volver */}
        <button
          type="button"
          onClick={handleHeaderBack}
          className={`w-10 h-10 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform shrink-0 ${
            isTutorialBackStep ? 'ring-2 ring-[#FACC15]' : ''
          } ${tutorialDimClass(!!isTutorialBackStep)}`}
          title={
            viewMode === 'categories'
              ? 'Salir del menú de cocina'
              : viewMode === 'ingredients' && selectedCategory === 'monstruos'
              ? 'Volver a Subcategorías'
              : 'Volver a Categorías'
          }
          aria-label="Volver"
        >
          {viewMode === 'categories' ? (
            <ChevronLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          ) : (
            <ArrowLeft className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.8} />
          )}
        </button>

        {/* Placa Central: Título "Fogón de Icespear" y Reputación */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsAffectionModalOpen(true);
          }}
          className={`flex-1 max-w-[214px] h-[44px] px-3 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-transform ${tutorialInertClass(
            false
          )}`}
          title="Ver Nivel del Fogón"
        >
          <span className="font-serif font-black text-[12px] text-[#281004] leading-none tracking-tight whitespace-nowrap">
            Fogón de Icespear
          </span>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-[#5A3114] leading-none">
            <Heart className="w-3 h-3 text-[#B93829] fill-[#B93829]" />
            <span className="font-mono tabular-nums font-black text-[#281004]">
              {affection.points.toLocaleString('en-US')}
            </span>
            <span aria-hidden="true" className="text-[#8A5A32]">·</span>
            <span className="font-serif font-black text-[#7C2D12]">
              Nv.{affection.level}
            </span>
          </div>
        </button>

        {/* Botón Derecho: Despensa */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsPantryOpen(true);
          }}
          className={`h-[42px] px-3 rounded-[9px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${tutorialInertClass(
            false
          )}`}
          title="Despensa de Ingredientes"
        >
          <ShoppingBag className="w-4 h-4 text-[#240F04] shrink-0" strokeWidth={2.5} />
          <span className="font-serif font-black text-[10.5px] text-[#240F04] tracking-tight whitespace-nowrap">
            Despensa
          </span>
        </button>
      </header>

      {/* ------------------------------------------------------------- */}
      {/* 2. RUEDA ORBITAL EN EL INTERIOR DEL HORNO DE PIEDRA           */}
      {/* ------------------------------------------------------------- */}
      <section className="relative z-10 flex-1 w-full flex flex-col items-center justify-center overflow-hidden">
        {/* Partículas de vapor y humo ascendentes en el horno al cocinar */}
        <CookingSteamParticles
          active={isCookingAnimation || cookedDishResult !== null}
          variant={isCookingAnimation ? 'mixed' : 'subtle'}
          phase={isCookingAnimation ? 'toss' : 'cloche'}
          originY={48}
          spreadX={1.25}
          reducedMotion={
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          }
          className="z-[12]"
        />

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
            stroke="#D46224"
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </svg>

        {/* ========================================================= */}
        {/* VIEW 1: CATEGORÍAS EN ÓRBITA                              */}
        {/* ========================================================= */}
        {viewMode === 'categories' && (
          <div className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in">
            {INGREDIENT_CATEGORIES.map((cat, idx) => {
              const pos = getOrbitalPositionStyle(idx, INGREDIENT_CATEGORIES.length);
              const isLockedMonster = cat.id === 'monstruos' && !monstersUnlocked;
              const isTutorialTarget = tutorialCategoryTarget === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  style={{ ...pos, animationDelay: `${idx * 45}ms` }}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none ${tutorialInertClass(
                    isTutorialTarget
                  )} ${isLockedMonster ? 'grayscale opacity-60 pointer-events-none' : ''}`}
                >
                  {/* Plato circular plano */}
                  <div
                    className={`relative w-[56px] h-[56px] rounded-full border-2 shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108 ${
                      isTutorialTarget
                        ? 'mat-wood-oak bg-[#522712] border-[#FACC15] ring-2 ring-[#FACC15] scale-105'
                        : 'mat-wood-dark bg-[#3D1D0D] border-[#C88D32]'
                    }`}
                  >
                    <CategoryOrbIconImg
                      src={cat.imageIcon}
                      alt={cat.name}
                      className="w-8 h-8 object-contain"
                    />

                    {/* Candado: sin componentes de monstruo no se abre */}
                    {isLockedMonster && (
                      <div className="absolute inset-0 z-20 rounded-full bg-black/65 flex items-center justify-center">
                        <Lock className="w-4 h-4 text-[#FDE68A]" strokeWidth={2.6} />
                      </div>
                    )}
                  </div>

                  <span className="mt-1 px-1.5 py-[1px] rounded mat-wood-dark bg-[#2A1407]/90 border border-[#4A2511] font-serif text-[10px] font-black text-center text-[#FEF3C7] max-w-[78px] truncate">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 1.5: SUBFAMILIAS DE MONSTRUOS                        */}
        {/* ========================================================= */}
        {viewMode === 'subcategories' && (
          <div key={`sub-${selectedCategory}`} className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in">
            {MONSTER_SUBCATEGORIES.map((cat, idx) => {
              const pos = getOrbitalPositionStyle(idx, MONSTER_SUBCATEGORIES.length);
              const subcategoryIcon =
                COOKING_INGREDIENTS.find(
                  (ing) => ing.category === 'monstruos' && ing.subCategory === cat.id
                )?.icon ?? cat.imageIcon;

              return (
                <button
                  key={cat.id}
                  type="button"
                  style={{ ...pos, animationDelay: `${idx * 45}ms` }}
                  onClick={() => handleSelectSubcategory(cat.id)}
                  className="absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none"
                >
                  <div className="w-[56px] h-[56px] rounded-full mat-wood-dark bg-[#3D1D0D] border-2 border-[#C88D32] shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108">
                    <CategoryOrbIconImg
                      src={subcategoryIcon}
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

        {/* ========================================================= */}
        {/* VIEW 2: INGREDIENTES EN ÓRBITA                            */}
        {/* ========================================================= */}
        {viewMode === 'ingredients' && (
          <div key={`ing-${selectedCategory}-${selectedSubcategory}`} className="relative w-full h-full flex items-center justify-center animate-wheel-orbit-in">
            {categoryIngredients.map((ing, idx) => {
              const pos = getOrbitalPositionStyle(idx, categoryIngredients.length);
              const count = stock[ing.id] || 0;
              const isSelected = slots.some((s) => s?.id === ing.id);
              const isTutorialTarget = tutorialIngredientTarget === ing.id;

              return (
                <button
                  key={ing.id}
                  type="button"
                  style={{ ...pos, animationDelay: `${idx * 45}ms` }}
                  onClick={() => handleSelectIngredient(ing)}
                  className={`absolute flex flex-col items-center group cursor-pointer active:scale-95 transition-transform z-20 animate-wheel-plate-in focus-visible:outline-none ${tutorialInertClass(
                    isTutorialTarget
                  )}`}
                >
                  <div
                    className={`relative w-[56px] h-[56px] rounded-full border-2 shadow-[inset_0_2px_0_#5C2D16,0_3px_0_#160702] flex items-center justify-center transition-transform group-hover:scale-108 ${
                      count > 0 ? '' : 'grayscale opacity-65'
                    } ${
                      isTutorialTarget || isSelected
                        ? 'mat-wood-oak bg-[#522712] border-[#FACC15] ring-2 ring-[#FACC15] scale-105'
                        : 'mat-wood-dark bg-[#3D1D0D] border-[#C88D32]'
                    }`}
                  >
                    <div className="w-9 h-9 flex items-center justify-center">
                      <CookingIngredientIcon ingredient={ing} className="w-8 h-8" />
                    </div>

                    {isSelected && (
                      <span
                        title="Ya colocado en la tabla"
                        className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white flex items-center justify-center shadow-[0_2px_0_#160702]"
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                      </span>
                    )}

                    {/* Contador plano */}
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

      {/* ------------------------------------------------------------- */}
      {/* 3. BARRA INFERIOR: TABLA DE ROBLE Y BOTONES PLANOS            */}
      {/* ------------------------------------------------------------- */}
      <div className="relative z-20 w-full pt-1 pb-3 px-3 flex flex-col items-center">
        {/* Selector de Cantidad encima de la vista previa */}
        {canCook && (
          <div
            className={`w-full max-w-[356px] h-[40px] mb-1.5 px-3 rounded-[9px] mat-wood-oak bg-[#4A2511] border-2 border-[#1B0A03] shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#140702] flex items-center justify-between gap-2 animate-fade-in ${tutorialInertClass(
              false
            )}`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-serif font-black text-[11px] text-[#FEF3C7] whitespace-nowrap">
                Cantidad a cocinar
              </span>
              <span className="font-mono tabular-nums text-[9.5px] font-bold text-[#FDE68A] whitespace-nowrap">
                (Máx {maxAvailableToCook})
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setCookQuantity((q) => Math.max(1, q - 1));
                }}
                disabled={cookQuantity <= 1 || isCookingAnimation}
                aria-label="Reducir cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Minus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <div className="w-[44px] h-[26px] rounded-[6px] mat-wood-dark bg-[#2B1307] border-2 border-[#1B0A03] flex items-center justify-center">
                <input
                  type="number"
                  min={1}
                  max={maxCookableQuantity}
                  value={cookQuantity}
                  disabled={isCookingAnimation}
                  aria-label="Cantidad de platos a cocinar"
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setCookQuantity(1);
                      return;
                    }
                    setCookQuantity(Math.max(1, Math.min(parsed, maxCookableQuantity)));
                  }}
                  className="w-full h-full bg-transparent text-center font-mono tabular-nums font-black text-[11.5px] text-[#FEF3C7] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setCookQuantity((q) => Math.min(maxCookableQuantity, q + 1));
                }}
                disabled={cookQuantity >= maxCookableQuantity || isCookingAnimation}
                aria-label="Aumentar cantidad"
                className="w-[26px] h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <Plus className="w-3.5 h-3.5 text-[#240F04] stroke-[3]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setCookQuantity(maxCookableQuantity);
                }}
                disabled={maxAvailableToCook <= 1 || cookQuantity >= maxCookableQuantity || isCookingAnimation}
                className="px-2 h-[26px] rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 disabled:opacity-55 disabled:grayscale disabled:cursor-not-allowed cursor-pointer transition-transform"
              >
                <span className="font-serif font-black text-[9.5px] uppercase tracking-tight text-[#240F04]">
                  Máx
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Vista previa de receta o guía de ingredientes */}
        <div className="w-full max-w-[356px] mb-1.5">
          {previewRecipe ? (
            <div className="w-full min-h-[48px] px-3 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <DishIcon
                  src={previewRecipe.icon}
                  alt={previewRecipe.name}
                  className="w-7 h-7 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className="font-serif font-black text-[11px] text-[#281004] truncate">
                      {previewRecipe.name}
                    </span>
                    <span className="text-[9px] font-mono font-black text-[#7C2D12] shrink-0">
                      · {previewRecipe.rarity}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-bold text-[#166534] block truncate mt-0.5">
                    {previewRecipe.buffBadge}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearBoard}
                className="w-7 h-7 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer shrink-0"
                title="Vaciar tabla"
                aria-label="Vaciar tabla"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#240F04] stroke-[2.8]" />
              </button>
            </div>
          ) : (
            <div className="w-full text-center text-[10.5px] text-[#FDE68A] font-serif font-bold [text-shadow:0_1.5px_0_#160702] py-0.5">
              Coloca de 1 a 3 ingredientes distintos en la tabla para cocinar.
            </div>
          )}
        </div>

        {/* Tabla de Cortar de roble con remaches de latón y 3 Huecos Circulares */}
        <div className="relative w-[346px] h-[94px] rounded-[12px] mat-wood-oak bg-[#5C2E14] border-2 border-[#240F04] shadow-[inset_0_2px_0_#8B4E24,0_4px_0_#160702] flex items-center justify-center">
          <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#C88D32] border border-[#240F04]" />
          {/* 3 Huecos Circulares sobre la Tabla */}
          <div className="w-full flex items-center justify-center gap-8">
            {[0, 1, 2].map((slotIdx) => {
              const item = slots[slotIdx];
              const isActive = activeSlotIndex === slotIdx;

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

                  {/* Plato socket circular */}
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
                            if (tutorialIsActive) return;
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
                        {/* Botón quitar ingrediente */}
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

        {/* ------------------------------------------------------------- */}
        {/* 4. FILA INFERIOR: BOTÓN "COCINAR PLATO" Y MEDALLÓN RECETARIO  */}
        {/* ------------------------------------------------------------- */}
        <div className="w-full max-w-[366px] flex items-center justify-between gap-2.5 mt-2 px-1">
          <div className="w-12 shrink-0" />

          {/* Botón Principal "Cocinar Plato" */}
          <button
            type="button"
            onClick={handleCook}
            disabled={!canCook || isCookingAnimation}
            className={`flex-1 h-[46px] rounded-[10px] border-2 flex items-center justify-center gap-2 transition-transform ${
              canCook && !isCookingAnimation
                ? 'mat-terracotta bg-[#D46224] hover:bg-[#E57030] border-[#2A1004] shadow-[inset_0_2px_0_#FDBA74/45,0_4px_0_#240F04] cursor-pointer active:translate-y-0.5'
                : 'mat-wood-dark bg-[#3B2920] border-[#1B0A03] shadow-[0_3px_0_#140702] cursor-not-allowed opacity-60'
            } ${tutorialInertClass(false)}`}
          >
            <Flame
              className={`w-5 h-5 ${canCook ? 'text-[#FEF08A]' : 'text-[#D6D3D1]'}`}
            />
            <span className="font-serif font-black text-[14px] tracking-wide uppercase text-white [text-shadow:0_1.5px_0_#240F04] whitespace-nowrap">
              {isCookingAnimation
                ? 'Cocinando...'
                : canCook && cookQuantity > 1
                ? `Cocinar ×${cookQuantity}`
                : 'Cocinar Plato'}
            </span>
          </button>

          {/* Medallón Circular del Libro de Recetas */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setIsRecipeBookOpen(true);
            }}
            className={`relative w-12 h-12 rounded-full mat-wood-oak bg-[#4A2511] hover:bg-[#5E3017] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B3A1E,0_3px_0_#160702] flex items-center justify-center active:translate-y-0.5 cursor-pointer transition-transform shrink-0 ${tutorialInertClass(
              false
            )}`}
            title="Libro de Recetas de la Taberna"
            aria-label="Abrir Libro de Recetas"
          >
            <BookOpen className="w-5 h-5 text-[#FDE68A]" />
            <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white font-mono tabular-nums font-black text-[9.5px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
              {discoveredRecipes.length}
            </span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 5. ANIMACIÓN DE COCCIÓN INSPIRADA EN 7DS GRAND CROSS          */}
      {/* ------------------------------------------------------------- */}
      <Suspense fallback={null}>
        {isCookingAnimation && cookingSession !== null && (() => {
          const resolvedMethod = resolveCookingMethod(cookingSession.recipe, cookingSession.ingredients);
          const resolvedCat = resolvePreparationCategory(cookingSession.ingredients, resolvedMethod);
          return (
            <GrandCrossCookingAnimation
              isOpen={true}
              ingredients={cookingSession.ingredients}
              rarity={cookingSession.recipe.rarity}
              method={resolvedMethod}
              category={resolvedCat}
              dishName={
                cookingSession.quantity > 1
                  ? `${cookingSession.recipe.name} ×${cookingSession.quantity}`
                  : cookingSession.recipe.name
              }
              dishIcon={cookingSession.recipe.icon}
              onComplete={handleFinishCookingAnimation}
            />
          );
        })()}
      </Suspense>

      {/* ------------------------------------------------------------- */}
      {/* 6. RESULTADO DE PLATO COCINADO CON ÉXITO                      */}
      {/* ------------------------------------------------------------- */}
      {cookedDishResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Plato Cocinado"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setCookedDishResult(null);
            }
          }}
          className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[356px] h-[min(80%,500px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                setCookedDishResult(null);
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
              <span className="block text-[11px] font-serif font-black uppercase tracking-widest text-[#7C2D12] px-6 pt-0.5 shrink-0">
                ¡Plato Cocinado con Éxito!
              </span>

              <div className="flex flex-col items-center shrink-0">
                <div className="relative w-24 h-24 rounded-full mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E0B03,0_3px_0_#160702] flex items-center justify-center">
                  <DishIcon
                    src={cookedDishResult.recipe.icon}
                    alt={cookedDishResult.recipe.name}
                    className="w-16 h-16 object-contain"
                  />
                  <span className="absolute -bottom-1 right-0 px-2 py-0.5 rounded-full mat-brass bg-[#E5A93B] border-2 border-[#2A1407] text-[#240F04] font-mono font-black text-[9.5px]">
                    {cookedDishResult.recipe.rarity}
                  </span>
                </div>

                <h2 className="mt-2.5 text-[16px] font-black font-serif text-[#281004] leading-tight">
                  {cookedDishResult.recipe.name}
                  {cookedDishResult.totalCount > 1 ? ` ×${cookedDishResult.totalCount}` : ''}
                </h2>

                {cookedDishResult.bonusRations > 0 ? (
                  <span className="mt-1 text-[11px] font-black text-[#166534]">
                    {cookedDishResult.baseQuantity === 1
                      ? '¡Doble Ración! Obtuviste x2 unidades'
                      : `¡Ración Extra! +${cookedDishResult.bonusRations} de bonus (Total ×${cookedDishResult.totalCount})`}
                  </span>
                ) : cookedDishResult.baseQuantity > 1 ? (
                  <span className="mt-1 text-[11px] font-black text-[#166534]">
                    Preparaste ×{cookedDishResult.totalCount} unidades
                  </span>
                ) : null}
              </div>

              <div className="w-full px-3 py-2 rounded-[8px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] shrink-0">
                <span className="text-[11px] font-black text-[#166534] leading-tight block">
                  {cookedDishResult.recipe.buffBadge}
                </span>
              </div>

              <div className="space-y-1 shrink-0 px-1">
                <p className="text-[10.5px] text-[#5A3114] font-serif italic leading-snug">
                  "{cookedDishResult.recipe.lore}"
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#B93829] font-black">
                  <Heart className="w-3.5 h-3.5 fill-[#B93829] text-[#B93829]" />
                  <span>+{cookedDishResult.affectionGain} Afecto del Fogón</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setCookedDishResult(null);
                }}
                className="w-full py-2.5 px-4 rounded-[8px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] text-white font-serif font-black text-[12px] tracking-wide shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] active:translate-y-0.5 cursor-pointer transition-transform shrink-0"
              >
                ¡Guardar en la Bolsa de Combate!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. LIBRO DE RECETAS DE LA TABERNA                             */}
      {/* ------------------------------------------------------------- */}
      {isRecipeBookOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Libro de Recetas"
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
              aria-label="Cerrar Libro de Recetas"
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
              <div className="flex items-center justify-between gap-2 px-1 py-2 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5 text-[#FDE68A]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-black text-[14px] text-[#281004] leading-tight truncate">
                      Libro de Recetas ({TOTAL_COOKING_RECIPES})
                    </h3>
                    <p className="text-[10px] font-bold font-mono tabular-nums text-[#6E3E1B]">
                      {discoveredRecipes.length}/{TOTAL_COOKING_RECIPES} descubiertas
                    </p>
                  </div>
                </div>
              </div>

              {/* Buscador y Filtros */}
              <div className="py-2 px-0.5 border-b-2 border-[#8E6232]/50 space-y-2 shrink-0">
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] bg-[#FFF6E5] border-2 border-[#2A1407]">
                <Search className="w-3.5 h-3.5 text-[#5A3114] shrink-0 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Buscar plato o efecto..."
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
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

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setRecipeFilter('todas');
                  }}
                  className={`px-2.5 py-1 rounded-[6px] text-[10px] font-serif font-black shrink-0 border-2 transition-colors cursor-pointer whitespace-nowrap ${
                    recipeFilter === 'todas'
                      ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03]'
                      : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                  }`}
                >
                  Todas ({TOTAL_COOKING_RECIPES})
                </button>
                {INGREDIENT_CATEGORIES.map((cat) => {
                  const isSelected = recipeFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setRecipeFilter(cat.id);
                      }}
                      className={`px-2.5 py-1 rounded-[6px] text-[10px] font-serif font-black shrink-0 border-2 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'mat-wood-oak bg-[#4A2511] text-[#FDE68A] border-[#1B0A03]'
                          : 'mat-parchment-inset bg-[#E8CE9F] text-[#4C240C] border-[#C8A679] hover:border-[#2A1407]'
                      }`}
                    >
                      <CategoryOrbIconImg
                        src={cat.imageIcon}
                        alt=""
                        className="w-3.5 h-3.5 object-contain shrink-0"
                      />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lista de Recetas */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 [scrollbar-width:thin] [scrollbar-color:#78350f_transparent]">
              {filteredRecipes.length === 0 ? (
                <div className="text-center py-8 text-[#5A3114] text-xs font-serif font-bold">
                  No se encontraron recetas con este filtro o búsqueda.
                </div>
              ) : (
                filteredRecipes.slice(0, recipePageLimit).map((rec) => {
                  const isDiscovered = discoveredSet.has(rec.id);
                  return (
                    <div
                      key={rec.id}
                      className={`rounded-[9px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] shadow-[0_2px_0_#160702] px-2.5 py-2 flex items-center justify-between gap-2 ${
                        isDiscovered ? '' : 'opacity-80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {isDiscovered ? (
                          <button
                            type="button"
                            onClick={() =>
                              openItemSource({
                                id: rec.id,
                                name: rec.name,
                                icon: rec.icon,
                                description: rec.buffDescription,
                                categoryHint: 'cooked_dish',
                                onNavigate: () => setIsRecipeBookOpen(false),
                              })
                            }
                            title={`Pulsa para ver dónde conseguir ${rec.name}`}
                            className="w-10 h-10 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] p-1 flex items-center justify-center shrink-0 cursor-pointer hover:border-[#E5A93B] active:scale-95 transition-transform"
                          >
                            <DishIcon
                              src={rec.icon}
                              alt={rec.name}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ) : (
                          <div className="w-10 h-10 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                            <span className="font-serif font-black text-[15px] text-[#FDE68A]">
                              ?
                            </span>
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 leading-tight">
                            <span className="font-serif font-black text-[11px] text-[#281004] truncate">
                              {rec.name}
                            </span>
                            <span className="text-[8.5px] font-mono font-black px-1 rounded mat-wood-oak bg-[#4A2511] text-[#FDE68A] shrink-0">
                              {rec.rarity}
                            </span>
                          </div>
                          <span className="text-[9.5px] font-bold text-[#166534] block truncate">
                            {isDiscovered ? rec.buffBadge : 'Descúbrela cocinando'}
                          </span>
                          <div className="text-[8.5px] font-semibold text-[#5A3114] truncate mt-0.5">
                            {rec.specificIngredientIds && rec.specificIngredientIds.length === 3
                              ? rec.specificIngredientIds
                                  .map((ingId) => COOKING_INGREDIENTS.find((i) => i.id === ingId)?.name || ingId)
                                  .join(' · ')
                              : rec.requiredCategories
                                  .map((cat) => INGREDIENT_CATEGORIES.find((c) => c.id === cat)?.name || cat)
                                  .join(' · ')}
                          </div>
                        </div>
                      </div>

                      {isDiscovered ? (
                        <button
                          type="button"
                          onClick={() => handleAutoFillRecipe(rec)}
                          className="px-2.5 py-1.5 rounded-[6px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[10px] font-serif font-black text-[#240F04] shadow-[0_2px_0_#241005] active:translate-y-0.5 transition-transform cursor-pointer shrink-0"
                        >
                          Colocar
                        </button>
                      ) : (
                        <span
                          title="Descúbrela cocinando para poder colocarla"
                          className="px-2 py-1.5 rounded-[6px] bg-[#C9B086] border-2 border-[#7A5934] text-[9.5px] font-serif font-black text-[#5C3A1B] flex items-center gap-1 shrink-0 select-none opacity-85"
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                          Bloqueada
                        </span>
                      )}
                    </div>
                  );
                })
              )}

              {recipePageLimit < filteredRecipes.length && (
                <button
                  type="button"
                  onClick={() => setRecipePageLimit((prev) => prev + 50)}
                  className="w-full py-2 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[#240F04] shadow-[0_2px_0_#160702] font-serif font-black text-[11px] transition-colors cursor-pointer"
                >
                  Cargar más recetas (+50) · {Math.min(recipePageLimit, filteredRecipes.length)}/{filteredRecipes.length}
                </button>
              )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 8. DESPENSA DEL BASTIÓN                                       */}
      {/* ------------------------------------------------------------- */}
      {isPantryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Despensa del Bastión"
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
              {/* Cabecera */}
              <div className="flex items-center justify-between gap-2 px-1 py-2 border-b-2 border-[#8E6232]/50 shrink-0 pr-8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4 text-[#FDE68A]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-black text-[14px] text-[#281004] leading-tight truncate">
                      Despensa del Bastión
                    </h3>
                    <p className="text-[10px] font-semibold text-[#6E3E1B] truncate">
                      Abastece ingredientes frescos para el fogón
                    </p>
                  </div>
                </div>
              </div>

              {/* Banner Raciones Diarias Gratuitas */}
              <div className="mt-2 px-3 py-2 rounded-[9px] mat-emerald bg-[#165B40] border-2 border-[#103824] shadow-[0_2px_0_#103824] flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <span className="font-serif font-black text-[11px] text-white block leading-tight">
                    Raciones Diarias Gratuitas
                  </span>
                  <span className="text-[9.5px] font-semibold text-[#D1FAE5] block">
                    {rationsClaimedToday
                      ? 'Ya reclamadas hoy · Vuelve mañana (+2 por ingrediente normal)'
                      : '+2 de cada ingrediente normal al día (sin monstruos)'}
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

              {/* Lista de Ingredientes (excluye ingredientes de monstruos: solo por botín) */}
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
                        aria-label={`Dónde conseguir ${ing.name}`}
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

      {/* ------------------------------------------------------------- */}
      {/* 9. MAESTRÍA DEL FOGÓN MODAL                                   */}
      {/* ------------------------------------------------------------- */}
      {isAffectionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Maestría del Fogón de Icespear"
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
              aria-label="Cerrar Maestría del Fogón"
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
                <div className="w-14 h-14 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] shadow-[0_3px_0_#160702] flex items-center justify-center mb-2">
                  <Heart className="w-7 h-7 text-white fill-white" />
                </div>
                <h3 className="font-serif font-black text-[15px] text-[#281004] leading-tight">
                  Maestría del Fogón de Icespear
                </h3>
                <span className="text-[11px] font-mono tabular-nums font-bold text-[#6E3E1B] mt-1">
                  Nivel {affection.level} · {affection.points.toLocaleString('en-US')} Puntos
                </span>
              </div>

              <div className="w-full p-3 rounded-[9px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] text-left space-y-2 shrink-0">
                <span className="text-[10px] font-serif font-black text-[#4A2511] uppercase tracking-wider block">
                  Beneficios Activos:
                </span>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#166534] shrink-0 stroke-[2.8]" />
                  <span>+20% de probabilidad de Ración Doble al cocinar.</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#166534] shrink-0 stroke-[2.8]" />
                  <span>Descuento de ingredientes en la Despensa.</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#281004]">
                  <Check className="w-3.5 h-3.5 text-[#166534] shrink-0 stroke-[2.8]" />
                  <span>Acceso a recetas legendarias de combate.</span>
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
      {/* ================================================================= */}
      {/* MINIMENÚ "ORDEN URGENTE" (Nota de pergamino viejo al faltar stock) */}
      {/* ================================================================= */}
      {quickBuyModal && (() => {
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
              {/* Fondo de pergamino viejo enrollado */}
              <img
                src="/assets/ui/rates_parchment_scroll.webp"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
              />

              {/* Sello de lacre para cerrar */}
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

              {/* Contenido interior encuadrado dentro del papel viejo */}
              <div className="relative z-10 pt-[54px] pb-[56px] px-[34px] space-y-2.5">
                {/* Encabezado caligráfico de nota de encargo */}
                <div className="flex items-center gap-2.5 pb-2 border-b border-dashed border-[#6E4520]/55">
                  <img
                    src={quickBuyModal.recipeIcon}
                    alt={quickBuyModal.recipeName}
                    draggable={false}
                    className="w-10 h-10 rounded-[7px] border border-[#6E4520]/60 bg-[#3B200E]/15 object-contain p-1 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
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

                {/* Selector de raciones */}
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[6px] bg-[#5C3414]/[0.09] border border-[#7A4E26]/40">
                  <span className="font-serif font-black text-[10px] text-[#4A2511] uppercase tracking-wide">
                    Raciones:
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
                          prev
                            ? { ...prev, batchCount: Math.max(1, prev.batchCount - 1) }
                            : prev
                        );
                      }}
                      className="w-6 h-6 rounded-[4px] border border-[#3B1805] bg-[#4A2511] text-[#FEF3C7] font-black text-[12px] flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Menos raciones"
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
                          prev
                            ? { ...prev, batchCount: Math.min(20, prev.batchCount + 1) }
                            : prev
                        );
                      }}
                      className="w-6 h-6 rounded-[4px] border border-[#3B1805] bg-[#4A2511] text-[#FEF3C7] font-black text-[12px] flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Más raciones"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Lista de víveres en estilo tinta sobre pergamino */}
                <div className="divide-y divide-dashed divide-[#6E4520]/40 rounded-[6px] bg-[#5C3414]/[0.06] border border-[#7A4E26]/35 px-2">
                  {rows.map(({ ing, owned, missing, isMonster, cost }) => (
                    <div
                      key={ing.id}
                      className="flex items-center justify-between gap-2 py-1.5"
                    >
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
                    Los ingredientes de monstruo no se pueden encargar en la despensa; se obtienen derrotando enemigos.
                  </p>
                )}

                {/* Resumen de oro en tinta */}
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

                {/* Botón de confirmación de la Orden Urgente */}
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
                        {canAfford
                          ? `Pedir todo (${totalCost.toLocaleString('es-ES')})`
                          : 'Oro insuficiente'}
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
