import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import {
  ArrowLeft,
  Shield,
  Shirt,
  Heart,
  Hammer,
  Sword,
  Swords,
  Crown,
  Gem,
  Sparkles,
  Compass,
  CheckCircle2,
  AlertCircle,
  Flame,
  X,
} from 'lucide-react';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import { ForgeMilestonesModal, FORGE_MILESTONES, ForgeMilestoneStats } from './ForgeMilestonesModal';
import { HerreriaInteriorView } from './HerreriaInteriorView';

/** Marco interior dorado-tostado y 4 remaches de latón en las esquinas (UI unificada de papel) */
const ForgeCardFrame: React.FC = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
    />
    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
  </>
);
import { NormalizedItemIcon } from './NormalizedItemIcon';
import { safeStorage } from '../utils/storage';
import type { EquipmentItem } from '../types/game';
import { getMaterialDisplayName } from '../data/itemSources';
import {
  FORGE_INTRO_MISSION_ID,
  FORGE_INTRO_SEEN_KEY,
  FORGE_TUTORIAL_DONE_KEY,
  FORGE_TUTORIAL_GOLD,
  FORGE_TUTORIAL_ITEM_ID,
  FORGE_TUTORIAL_MATERIALS,
  FORGE_TUTORIAL_STEPS,
} from '../data/forgeIntroData';
import {
  BOTICA_INTRO_MISSION_ID,
  BOTICA_INTRO_SEEN_KEY,
  BOTICA_TUTORIAL_DONE_KEY,
  BOTICA_TUTORIAL_GOLD,
  BOTICA_TUTORIAL_ITEM_ID,
  BOTICA_TUTORIAL_MATERIALS,
  BOTICA_TUTORIAL_STEPS,
} from '../data/boticaIntroData';

interface CraftItemData {
  id: string;
  name: string;
  category: 'Armas' | 'Armaduras' | 'Anillos' | 'Cascos' | 'Abalorios' | 'Pociones' | 'Encantamientos' | 'Aceites para Armas' | string;
  subCategory?: string;
  level: number;
  stars: number;
  minAtk?: number;
  maxAtk?: number;
  defense?: number;
  hp?: number;
  element?: 'Divino' | 'Natural' | 'Profano' | 'Arcano';
  elementOrb?: string;
  portrait?: string;
  icon: string;
  costGold: number;
  ingredients: {
    ingotIcon: string;
    ingotHave: number;
    ingotNeed: number;
    hiltIcon: string;
    hiltHave: number;
    hiltNeed: number;
    kitIcon: string;
    kitHave: number;
    kitNeed: number;
  };
}

interface ForgeViewProps {
  backgroundSrc?: string;
  isPotionShop?: boolean;
}

const ForgeStarRow: React.FC<{ stars: number; sizeClass?: string }> = ({
  stars,
  sizeClass = 'w-2.5 h-2.5',
}) => (
  <div className="flex items-center justify-center gap-[1px]" aria-label={`${stars} estrellas`}>
    {Array.from({ length: 5 }).map((_, i) => {
      const lit = i < stars;
      return (
        <svg
          key={i}
          viewBox="0 0 20 20"
          aria-hidden="true"
          className={`${sizeClass} ${lit ? 'text-[#FACC15]' : 'text-[#5A361C]/65'}`}
          fill="currentColor"
        >
          <path d="M10 1.6l2.48 5.02 5.54.8-4.01 3.91.95 5.52L10 14.24l-4.96 2.61.95-5.52-4.01-3.91 5.54-.8L10 1.6z" />
        </svg>
      );
    })}
  </div>
);

const FORGE_ELEMENTS = [
  { id: 'Divino', label: 'Divino', orb: '/assets/items/atributo_fe.webp' },
  { id: 'Natural', label: 'Natural', orb: '/assets/items/atributo_natural.webp' },
  { id: 'Arcano', label: 'Arcano', orb: '/assets/items/atributo_arcano.webp' },
  { id: 'Profano', label: 'Profano', orb: '/assets/items/atributo_oscuro.webp' },
] as const;

type ForgeUpgradeCategory = 'helmet' | 'armor' | 'weapon' | 'ring' | 'accessory';

const UPGRADE_EQUIP_CATEGORIES: { id: ForgeUpgradeCategory; label: string; Icon: typeof Sword }[] = [
  { id: 'helmet', label: 'Cascos', Icon: Crown },
  { id: 'armor', label: 'Armaduras', Icon: Shirt },
  { id: 'weapon', label: 'Armas', Icon: Sword },
  { id: 'ring', label: 'Anillos', Icon: Gem },
  { id: 'accessory', label: 'Abalorios', Icon: Sparkles },
];

const equipCategoryOf = (type: string): ForgeUpgradeCategory => {
  if (type === 'helmet') return 'helmet';
  if (type === 'armor') return 'armor';
  if (type === 'weapon') return 'weapon';
  if (type === 'ring') return 'ring';
  return 'accessory';
};

const rarityDotColor = (rarity?: string) =>
  rarity === 'UR' ? '#f97316' : rarity === 'SSR' ? '#c084fc' : rarity === 'SR' ? '#6ee7ff' : '#fbbf24';

const fmtStat = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

const ForgeSectionRibbon: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative flex items-center justify-center gap-1.5 shrink-0">
    <div
      aria-hidden="true"
      className="h-[7px] flex-1 px-1 rounded-[3px] mat-iron bg-[#3A3539] border border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_1.5px_0_#140702] flex items-center"
    >
      <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
    </div>
    <div className="rounded-[5px] border-2 border-[#181517] mat-iron bg-[#3A3539] px-3 py-[2.5px] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] flex items-center gap-1.5">
      <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
      <span className="block font-serif text-[8.5px] font-black uppercase tracking-[0.15em] text-[#FEF3C7] leading-tight">
        {title}
      </span>
      <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
    </div>
    <div
      aria-hidden="true"
      className="h-[7px] flex-1 px-1 rounded-[3px] mat-iron bg-[#3A3539] border border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_1.5px_0_#140702] flex items-center justify-end"
    >
      <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
    </div>
  </div>
);

const ForgeUpgradeStatTile: React.FC<{ icon: string; value: string; label: string }> = ({
  icon,
  value,
  label,
}) => (
  <div className="relative flex flex-col items-center justify-center rounded-[7px] border-2 border-[#181517] mat-iron bg-[#3A3539] shadow-[inset_0_1.5px_0_#6B646A,0_2px_0_#140702] py-[5px] px-0.5">
    <img src={icon} alt="" className="w-[21px] h-[21px] object-contain" />
    <span className="mt-[2px] font-mono tabular-nums text-[10.5px] font-black leading-none text-[#FDE68A] drop-shadow-[0_1px_0_#160702]">
      {value}
    </span>
    <span className="mt-[2px] text-[7px] font-black uppercase leading-none tracking-[0.03em] text-[#FEF3C7]/85">
      {label}
    </span>
  </div>
);

export const ForgeView: React.FC<ForgeViewProps> = ({
  isPotionShop = false,
}) => {
  const {
    gold,
    addGold,
    astralShards,
    addAstralShards,
    addShelfItem,
    shelfInventory,
    getMaterialCount,
    deductMaterials,
    addForgedEquipment,
    getOwnedEquipment,
    upgradeEquipmentItem,
    forgeCategory,
    setForgeCategory,
    forgeSubcategory,
    setForgeSubcategory,
    navigateTo,
    goBack,
    setSelectedCombatMissionId,
    openItemSource,
    pendingEquipmentUpgrade,
    clearPendingEquipmentUpgrade,
    isForgeUpgradeOpen,
    setIsForgeUpgradeOpen,
  } = useGame();

  const tier1Category = forgeCategory || null;
  const tier2Subcategory = forgeSubcategory || null;
  const setTier1Category = (cat: string | null) => setForgeCategory(cat || '');
  const setTier2Subcategory = (sub: string | null) => setForgeSubcategory(sub);

  const [elementFilters, setElementFilters] = useState<string[]>([]);
  const [craftModalItem, setCraftModalItem] = useState<CraftItemData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showMilestonesModal, setShowMilestonesModal] = useState<boolean>(false);
  const [smithySection, setSmithySection] = useState<'hub' | 'craft'>('hub');

  // Estado del submenú oculto de Mejora de Equipo (solo accesible desde fuera de la forja)
  const [upgradeTab, setUpgradeTab] = useState<ForgeUpgradeCategory>('weapon');
  const [upgradeItemId, setUpgradeItemId] = useState<string | null>(null);
  const [kitAssigned, setKitAssigned] = useState(0);
  const kitAssignedRef = useRef(0);
  const kitLimitsRef = useRef({ need: 0, remaining: 0 });
  const kitPressRef = useRef<{
    direction: 1 | -1;
    x: number;
    y: number;
    timer: number | null;
    ticks: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (isPotionShop || !pendingEquipmentUpgrade) return;
    const owned = getOwnedEquipment();
    const targetEquip =
      (pendingEquipmentUpgrade.equipId
        ? owned.find((e) => e.id === pendingEquipmentUpgrade.equipId)
        : undefined) ??
      owned.find((e) => e.id === `shelf_${pendingEquipmentUpgrade.shelfItemId}`) ??
      owned.find(
        (e) => e.name.trim().toLowerCase() === pendingEquipmentUpgrade.itemName.trim().toLowerCase()
      ) ??
      owned[0];
    setUpgradeTab(equipCategoryOf(targetEquip?.type ?? pendingEquipmentUpgrade.itemType));
    setUpgradeItemId(targetEquip?.id ?? null);
    kitAssignedRef.current = 0;
    setKitAssigned(0);
    setIsForgeUpgradeOpen(true);
    clearPendingEquipmentUpgrade();
  }, [
    isPotionShop,
    pendingEquipmentUpgrade,
    getOwnedEquipment,
    setIsForgeUpgradeOpen,
    clearPendingEquipmentUpgrade,
  ]);

  const stopKitPress = () => {
    const press = kitPressRef.current;
    if (press && press.timer !== null) window.clearTimeout(press.timer);
    kitPressRef.current = null;
  };

  const stepKitAssign = (direction: 1 | -1): boolean => {
    const limit = kitLimitsRef.current;
    const current = kitAssignedRef.current;
    if (direction === 1) {
      if (current >= limit.need || current >= limit.remaining) return false;
      kitAssignedRef.current = current + 1;
      setKitAssigned(current + 1);
      return true;
    }
    if (current <= 0) return false;
    kitAssignedRef.current = current - 1;
    setKitAssigned(current - 1);
    return true;
  };

  const pressKitTick = (press: {
    direction: 1 | -1;
    x: number;
    y: number;
    timer: number | null;
    ticks: number;
    moved: boolean;
  }) => {
    if (kitPressRef.current !== press || press.moved) return;
    press.timer = null;
    if (!stepKitAssign(press.direction)) return;
    sound.playSFX('click');
    press.ticks += 1;
    press.timer = window.setTimeout(() => pressKitTick(press), Math.max(45, 150 - press.ticks * 9));
  };

  const beginKitPress = (e: React.PointerEvent, direction: 1 | -1) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopKitPress();
    const press = {
      direction,
      x: e.clientX,
      y: e.clientY,
      timer: null as number | null,
      ticks: 0,
      moved: false,
    };
    kitPressRef.current = press;
    press.timer = window.setTimeout(() => pressKitTick(press), 300);
  };

  const moveKitPress = (e: React.PointerEvent) => {
    const press = kitPressRef.current;
    if (!press) return;
    if (Math.abs(e.clientX - press.x) > 10 || Math.abs(e.clientY - press.y) > 10) {
      press.moved = true;
      stopKitPress();
    }
  };

  const endKitPress = (e: React.PointerEvent) => {
    const press = kitPressRef.current;
    if (!press) return;
    const isQuickTap = !press.moved && press.ticks === 0;
    stopKitPress();
    if (isQuickTap && e.type === 'pointerup') {
      if (stepKitAssign(press.direction)) sound.playSFX('click');
    }
  };

  useEffect(() => {
    const cancel = () => stopKitPress();
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      stopKitPress();
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  useEffect(() => {
    if (isPotionShop || !isForgeUpgradeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        goBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPotionShop, isForgeUpgradeOpen, goBack]);

  useEffect(() => {
    setElementFilters([]);
  }, [tier1Category, tier2Subcategory]);

  useEffect(() => {
    if (!craftModalItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setCraftModalItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [craftModalItem]);

  // Bienvenida y tutorial guiado de cada taller: Goryn en la forja y el boticario en la botica.
  const workshopIntroSeenKey = isPotionShop ? BOTICA_INTRO_SEEN_KEY : FORGE_INTRO_SEEN_KEY;
  const workshopTutorialDoneKey = isPotionShop
    ? BOTICA_TUTORIAL_DONE_KEY
    : FORGE_TUTORIAL_DONE_KEY;
  const workshopIntroMissionId = isPotionShop ? BOTICA_INTRO_MISSION_ID : FORGE_INTRO_MISSION_ID;
  const workshopTutorialSteps: ReadonlyArray<{ kind: string; id: string }> = isPotionShop
    ? BOTICA_TUTORIAL_STEPS
    : FORGE_TUTORIAL_STEPS;
  const workshopTutorialItemId = isPotionShop ? BOTICA_TUTORIAL_ITEM_ID : FORGE_TUTORIAL_ITEM_ID;
  const workshopTutorialGold = isPotionShop ? BOTICA_TUTORIAL_GOLD : FORGE_TUTORIAL_GOLD;
  const workshopTutorialMaterials: ReadonlyArray<{ name: string; icon: string; count: number }> =
    isPotionShop ? BOTICA_TUTORIAL_MATERIALS : FORGE_TUTORIAL_MATERIALS;
  const workshopNpcName = isPotionShop ? 'Icespear' : 'Goryn';
  const workshopTutorialHint = isPotionShop
    ? 'Primero elige Pociones → Poción de Vida Menor.'
    : 'Primero elige Armas → Espadas → Espada de Hierro.';

  // Cinemática de la primera visita y tutorial guiado (una sola vez; se reanuda si quedó a medias).
  const workshopIntroAlreadySeen = safeStorage.getItem(workshopIntroSeenKey) === 'seen';
  const workshopTutorialAlreadyDone = safeStorage.getItem(workshopTutorialDoneKey) === 'done';
  const [forgeTutorialStep, setForgeTutorialStep] = useState<number>(
    workshopIntroAlreadySeen && !workshopTutorialAlreadyDone ? 0 : -1
  );
  const forgeIntroLaunched = useRef(false);
  const forgeTutorialKitGranted = useRef(false);

  useEffect(() => {
    if (!isPotionShop && (isForgeUpgradeOpen || pendingEquipmentUpgrade)) return;
    if (forgeIntroLaunched.current) return;
    if (safeStorage.getItem(workshopIntroSeenKey) === 'seen') return;
    forgeIntroLaunched.current = true;
    safeStorage.setItem(workshopIntroSeenKey, 'seen');
    setForgeCategory('');
    setForgeSubcategory(null);
    setSelectedCombatMissionId(workshopIntroMissionId);
    navigateTo('story');
  }, [
    isPotionShop,
    isForgeUpgradeOpen,
    pendingEquipmentUpgrade,
    workshopIntroSeenKey,
    workshopIntroMissionId,
    navigateTo,
    setSelectedCombatMissionId,
    setForgeCategory,
    setForgeSubcategory,
  ]);

  // Si el tutorial quedó a medias, se reanuda desde las categorías del taller.
  useEffect(() => {
    if (forgeTutorialStep < 0) return;
    if (!isPotionShop && (isForgeUpgradeOpen || pendingEquipmentUpgrade)) return;
    setForgeCategory('');
    setForgeSubcategory(null);
    // Solo al montar el taller
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El maestro del taller deja el material y el oro de la primera pieza en la mesa.
  useEffect(() => {
    if (forgeTutorialStep < 0 || forgeTutorialKitGranted.current) return;
    if (!isPotionShop && (isForgeUpgradeOpen || pendingEquipmentUpgrade)) return;
    forgeTutorialKitGranted.current = true;
    if (gold < workshopTutorialGold) addGold(workshopTutorialGold - gold);
    workshopTutorialMaterials.forEach((material) => {
      const missing = material.count - getMaterialCount(material.icon, material.name);
      if (missing > 0) {
        addShelfItem({
          name: material.name,
          category: 'materials',
          count: missing,
          icon: material.icon,
          rarity: 'R',
          priceGold: 0,
          description: `Material de aprendizaje que ${workshopNpcName} dejó apartado en el taller.`,
        });
      }
    });
  }, [
    forgeTutorialStep,
    gold,
    addGold,
    getMaterialCount,
    addShelfItem,
    workshopTutorialGold,
    workshopTutorialMaterials,
    workshopNpcName,
  ]);

  // Persistent Milestone stats and claimed achievements
  const [milestoneStats, setMilestoneStats] = useState<ForgeMilestoneStats>(() => {
    const saved = safeStorage.getItem('cdd_forge_milestones_stats_v1');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      totalCrafted: 0,
      rCount: 0,
      srCount: 0,
      ssrCount: 0,
      craftedCategories: [],
      craftedElements: [],
    };
  });

  const [claimedMilestones, setClaimedMilestones] = useState<string[]>(() => {
    const saved = safeStorage.getItem('cdd_forge_milestones_claimed_v1');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return [];
  });

  // Synchronize stats with existing crafted items in inventory
  useEffect(() => {
    const craftedFromShelf = shelfInventory.filter((it) => it.id.startsWith('crafted_'));
    if (craftedFromShelf.length > 0) {
      setMilestoneStats((prev) => {
        const nextTotal = Math.max(prev.totalCrafted, craftedFromShelf.length);
        const nextR = Math.max(prev.rCount, craftedFromShelf.filter((it) => it.rarity === 'R').length);
        const nextSR = Math.max(prev.srCount, craftedFromShelf.filter((it) => it.rarity === 'SR').length);
        const nextSSR = Math.max(prev.ssrCount, craftedFromShelf.filter((it) => it.rarity === 'SSR').length);

        if (
          nextTotal !== prev.totalCrafted ||
          nextR !== prev.rCount ||
          nextSR !== prev.srCount ||
          nextSSR !== prev.ssrCount
        ) {
          const updated: ForgeMilestoneStats = {
            ...prev,
            totalCrafted: nextTotal,
            rCount: nextR,
            srCount: nextSR,
            ssrCount: nextSSR,
          };
          safeStorage.setItem('cdd_forge_milestones_stats_v1', JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    }
  }, [shelfInventory]);

  // Calculate count of unclaimed completed milestones for badge
  const unclaimedMilestonesCount = useMemo(() => {
    return FORGE_MILESTONES.filter((m) => {
      const isClaimed = claimedMilestones.includes(m.id);
      const progress = m.getProgress(milestoneStats);
      return !isClaimed && progress >= m.target;
    }).length;
  }, [milestoneStats, claimedMilestones]);

  const handleClaimMilestone = (id: string, crystals: number) => {
    if (claimedMilestones.includes(id)) return;
    const nextClaimed = [...claimedMilestones, id];
    setClaimedMilestones(nextClaimed);
    safeStorage.setItem('cdd_forge_milestones_claimed_v1', JSON.stringify(nextClaimed));
    addAstralShards(crystals);
    setToastMessage(`¡Hito completado! +${crystals} Cristales del Recuerdo recibidos`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleClaimAllMilestones = (rewards: { id: string; crystals: number }[]) => {
    const newIds = rewards.map((r) => r.id).filter((id) => !claimedMilestones.includes(id));
    if (newIds.length === 0) return;
    const nextClaimed = [...claimedMilestones, ...newIds];
    setClaimedMilestones(nextClaimed);
    safeStorage.setItem('cdd_forge_milestones_claimed_v1', JSON.stringify(nextClaimed));
    const totalCrystals = rewards.reduce((sum, r) => sum + r.crystals, 0);
    addAstralShards(totalCrystals);
    setToastMessage(`¡Todos los hitos reclamados! +${totalCrystals} Cristales del Recuerdo recibidos`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Estaciones de la Herrería (5 categorías principales)
  const blacksmithCategories = [
    {
      id: 'Armas',
      name: 'Armas',
      description: 'Espadas, dagas, lanzas, hachas y más',
      showcaseIcon: '/src/assets/images/forge_icon_armas.webp',
      tabIcon: Swords,
    },
    {
      id: 'Armaduras',
      name: 'Armaduras',
      description: 'Corazas de hierro, plata, oro, electrum y quitina.',
      showcaseIcon: '/src/assets/images/forge_icon_armaduras.webp',
      tabIcon: Shield,
    },
    {
      id: 'Cascos',
      name: 'Cascos',
      description: 'Yelmos nórdicos y celadas de hierro.',
      showcaseIcon: '/src/assets/images/forge_icon_cascos.webp',
      tabIcon: Crown,
    },
    {
      id: 'Anillos',
      name: 'Anillos',
      description: 'Sortijas rúnicas de oro y gemas.',
      showcaseIcon: '/src/assets/images/forge_icon_anillos.webp',
      tabIcon: Gem,
    },
    {
      id: 'Abalorios',
      name: 'Abalorios',
      description: 'Amuletos e insignias templadas.',
      showcaseIcon: '/src/assets/images/forge_icon_abalorios.webp',
      tabIcon: Sparkles,
    },
  ];

  // Categorías de Botica (compatibilidad si se usa con isPotionShop)
  const potionMainCategories = [
    {
      id: 'Pociones',
      name: 'Pociones',
      description: 'Elixires curativos y brebajes de alquimia.',
      showcaseIcon: '/src/assets/images/potion_cat_pociones.webp',
      tabIcon: Flame,
    },
    {
      id: 'Encantamientos',
      name: 'Encantamientos',
      description: 'Runas y sellos arcanos para armas.',
      showcaseIcon: '/assets/items/zafiro_app.webp',
      tabIcon: Sparkles,
    },
    {
      id: 'Aceites para Armas',
      name: 'Aceites',
      description: 'Ungüentos y venenos para el filo.',
      showcaseIcon: '/assets/items/shop_herb.webp',
      tabIcon: Swords,
    },
  ];

  const mainCategories = isPotionShop ? potionMainCategories : blacksmithCategories;

  // Subcategorías de armas
  const weaponSubcategories = [
    {
      id: 'Espadas',
      name: 'Espadas',
      subtitle: 'Hojas equilibradas y roperas',
      showcaseIcon: '/assets/aistudio/image_5889f1da.webp',
    },
    {
      id: 'Dagas',
      name: 'Dagas',
      subtitle: 'Filos gemelos veloces',
      showcaseIcon: '/assets/aistudio/dagas_de_hierro_basica_app_afd081a5.webp',
    },
    {
      id: 'Lanzas',
      name: 'Lanzas',
      subtitle: 'Astas largas y tridentes',
      showcaseIcon: '/assets/aistudio/lanza_de_hierro_basica_app_bf1dd7a4.webp',
    },
    {
      id: 'Hachas',
      name: 'Hachas',
      subtitle: 'Hachas de mano y de guerra',
      showcaseIcon: '/assets/aistudio/hacha_de_hierro_basica_app_63e1a4cd.webp',
    },
    {
      id: 'Martillos',
      name: 'Martillos',
      subtitle: 'Mazas pesadas de impacto',
      showcaseIcon: '/assets/aistudio/martillo_de_hierropng_562813c4.webp',
    },
    {
      id: 'Grimorios',
      name: 'Grimorios',
      subtitle: 'Tomos con herrajes rúnicos',
      showcaseIcon: '/assets/aistudio/grimorio_hierroapp_01bcdb9b.webp',
    },
  ];

  // Comprehensive Crafting Catalog for all 5 categories
  const [craftItems, setCraftItems] = useState<CraftItemData[]>([
    // === ARMAS: ESPADAS (Exact 10 Swords matching User Reference Screenshots) ===
    {
      id: 'espada_hierro',
      name: 'Espada de Hierro',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 20,
      maxAtk: 25,
      portrait: '/assets/aistudio/image_5889f1da.webp',
      icon: '/assets/aistudio/image_5889f1da.webp',
      costGold: 500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'ropera_hierro',
      name: 'Ropera de Hierro',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 15,
      maxAtk: 30,
      portrait: '/assets/aistudio/image_17a979ba.webp',
      icon: '/assets/aistudio/image_17a979ba.webp',
      costGold: 550,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'espada_quitina',
      name: 'Espada de Quitina',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 30,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/image_471092bb.webp',
      icon: '/assets/aistudio/image_471092bb.webp',
      costGold: 1200,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'ropera_quitina',
      name: 'Ropera de Quitina',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 15,
      maxAtk: 35,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/image_41c60939.webp',
      icon: '/assets/aistudio/image_41c60939.webp',
      costGold: 1300,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'espada_plata',
      name: 'Espada de Plata',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 30,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/image_a03a0228.webp',
      icon: '/assets/aistudio/image_a03a0228.webp',
      costGold: 2000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'ropera_plata',
      name: 'Ropera de Plata',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 15,
      maxAtk: 35,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/image_e5644ada.webp',
      icon: '/assets/aistudio/image_e5644ada.webp',
      costGold: 2200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'espada_electrum',
      name: 'Espada de Electrum',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 30,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/image_e2582085.webp',
      icon: '/assets/aistudio/image_e2582085.webp',
      costGold: 3200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'ropera_electrum',
      name: 'Ropera de Electrum',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 15,
      maxAtk: 35,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/image_11993886.webp',
      icon: '/assets/aistudio/image_11993886.webp',
      costGold: 3500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'espada_oro',
      name: 'Espada de Oro',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 30,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/image_58b5d62a.webp',
      icon: '/assets/aistudio/image_58b5d62a.webp',
      costGold: 4800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    {
      id: 'ropera_oro',
      name: 'Ropera de Oro',
      category: 'Armas',
      subCategory: 'Espadas',
      level: 1,
      stars: 2,
      minAtk: 15,
      maxAtk: 35,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/image_0be8d919.webp',
      icon: '/assets/aistudio/image_0be8d919.webp',
      costGold: 5200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ARMAS: LANZAS Y TRIDENTES (Tridentes clasificados como Lanzas) ===
    {
      id: 'lanza_hierro',
      name: 'Lanza de Hierro',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 20,
      maxAtk: 25,
      portrait: '/assets/aistudio/lanza_de_hierro_basica_app_bf1dd7a4.webp',
      icon: '/assets/aistudio/lanza_de_hierro_basica_app_bf1dd7a4.webp',
      costGold: 500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'tridente_hierro',
      name: 'Tridente de Hierro',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 16,
      maxAtk: 29,
      portrait: '/assets/aistudio/tridente_de_hierro_basico_2666625e.webp',
      icon: '/assets/aistudio/tridente_de_hierro_basico_2666625e.webp',
      costGold: 550,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'lanza_quitina',
      name: 'Lanza de Quitina',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 30,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/lanza_de_quitina_marron_25d0dbba.webp',
      icon: '/assets/aistudio/lanza_de_quitina_marron_25d0dbba.webp',
      costGold: 1200,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'tridente_quitina',
      name: 'Tridente de Quitina',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 18,
      maxAtk: 36,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/tridente_de_quitina_66f71514.webp',
      icon: '/assets/aistudio/tridente_de_quitina_66f71514.webp',
      costGold: 1300,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'lanza_plata',
      name: 'Lanza de Plata',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 26,
      maxAtk: 31,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/lanza_de_plata_61e36f76.webp',
      icon: '/assets/aistudio/lanza_de_plata_61e36f76.webp',
      costGold: 2000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'tridente_plata',
      name: 'Tridente de Plata',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 19,
      maxAtk: 37,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/tridente_de_plata_b2da1515.webp',
      icon: '/assets/aistudio/tridente_de_plata_b2da1515.webp',
      costGold: 2200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'lanza_electrum',
      name: 'Lanza de Electrum',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 27,
      maxAtk: 32,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/lanza_de_electrum_294bf709.webp',
      icon: '/assets/aistudio/lanza_de_electrum_294bf709.webp',
      costGold: 3200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'tridente_electrum',
      name: 'Tridente de Electrum',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 20,
      maxAtk: 38,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/tridente_de_electrum_53435b1e.webp',
      icon: '/assets/aistudio/tridente_de_electrum_53435b1e.webp',
      costGold: 3500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'lanza_oro',
      name: 'Lanza de Oro',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 28,
      maxAtk: 33,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/lanza_de_oro_basica_app_4011f8c7.webp',
      icon: '/assets/aistudio/lanza_de_oro_basica_app_4011f8c7.webp',
      costGold: 4800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    {
      id: 'tridente_oro',
      name: 'Tridente de Oro',
      category: 'Armas',
      subCategory: 'Lanzas',
      level: 1,
      stars: 2,
      minAtk: 21,
      maxAtk: 41,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/tridente_de_oro_dbf6ff6e.webp',
      icon: '/assets/aistudio/tridente_de_oro_dbf6ff6e.webp',
      costGold: 5200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_lanza.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ARMAS: HACHAS (Hachas Básicas y Hachas de Guerra de Dos Manos) ===
    {
      id: 'hacha_hierro',
      name: 'Hacha de Hierro',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 22,
      maxAtk: 28,
      portrait: '/assets/aistudio/hacha_de_hierro_basica_app_63e1a4cd.webp',
      icon: '/assets/aistudio/hacha_de_hierro_basica_app_63e1a4cd.webp',
      costGold: 500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_guerra_hierro',
      name: 'Hacha de Guerra de Hierro',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 18,
      maxAtk: 34,
      portrait: '/assets/aistudio/hacha_de_guerra_HIERRO_ITEM_f33aec86.webp',
      icon: '/assets/aistudio/hacha_de_guerra_HIERRO_ITEM_f33aec86.webp',
      costGold: 600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 7,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_quitina',
      name: 'Hacha de Quitina',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 27,
      maxAtk: 33,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/Hacha_de_quitina_b937aa7c.webp',
      icon: '/assets/aistudio/Hacha_de_quitina_b937aa7c.webp',
      costGold: 1200,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_guerra_quitina',
      name: 'Hacha de Guerra de Quitina',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 23,
      maxAtk: 41,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/hacha_de_guerra_QUITINA_ITEM_17a3befe.webp',
      icon: '/assets/aistudio/hacha_de_guerra_QUITINA_ITEM_17a3befe.webp',
      costGold: 1400,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 9,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_plata',
      name: 'Hacha de Plata',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 28,
      maxAtk: 34,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/hacha_de_plata_e05325b5.webp',
      icon: '/assets/aistudio/hacha_de_plata_e05325b5.webp',
      costGold: 2000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_guerra_plata',
      name: 'Hacha de Guerra de Plata',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 24,
      maxAtk: 43,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/hacha_de_guerra_PLATA_ITEM_2b85baf8.webp',
      icon: '/assets/aistudio/hacha_de_guerra_PLATA_ITEM_2b85baf8.webp',
      costGold: 2300,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 9,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'hacha_electrum',
      name: 'Hacha de Electrum',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 30,
      maxAtk: 36,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/hacha_de_electrum_basica_app_149ffbee.webp',
      icon: '/assets/aistudio/hacha_de_electrum_basica_app_149ffbee.webp',
      costGold: 3200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'hacha_guerra_electrum',
      name: 'Hacha de Guerra de Electrum',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 26,
      maxAtk: 46,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/hacha_de_guerra_ELECTRUM_ITEM_93464ae3.webp',
      icon: '/assets/aistudio/hacha_de_guerra_ELECTRUM_ITEM_93464ae3.webp',
      costGold: 3600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 7,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'hacha_oro',
      name: 'Hacha de Oro',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 32,
      maxAtk: 38,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/hacha_de_oro_basica_app_6ade33fd.webp',
      icon: '/assets/aistudio/hacha_de_oro_basica_app_6ade33fd.webp',
      costGold: 4800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    {
      id: 'hacha_guerra_oro',
      name: 'Hacha de Guerra de Oro',
      category: 'Armas',
      subCategory: 'Hachas',
      level: 1,
      stars: 2,
      minAtk: 28,
      maxAtk: 49,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/hacha_de_guerra_OROITEM_b7663ca8.webp',
      icon: '/assets/aistudio/hacha_de_guerra_OROITEM_b7663ca8.webp',
      costGold: 5300,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 9,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ARMAS: MARTILLOS (Martillos Pesados y Martillos de Guerra) ===
    {
      id: 'martillo_hierro',
      name: 'Martillo de Hierro',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 22,
      maxAtk: 30,
      portrait: '/assets/aistudio/martillo_de_hierropng_562813c4.webp',
      icon: '/assets/aistudio/martillo_de_hierropng_562813c4.webp',
      costGold: 500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_guerra_hierro',
      name: 'Martillo de Guerra de Hierro',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 25,
      maxAtk: 35,
      portrait: '/assets/aistudio/martillo_de_guerra_8845aea4.webp',
      icon: '/assets/aistudio/martillo_de_guerra_8845aea4.webp',
      costGold: 600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_quitina',
      name: 'Martillo de Quitina',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 28,
      maxAtk: 36,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/martillo_de_quitinapng_72887996.webp',
      icon: '/assets/aistudio/martillo_de_quitinapng_72887996.webp',
      costGold: 1200,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_guerra_quitina',
      name: 'Martillo de Guerra de Quitina',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 30,
      maxAtk: 42,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/martillo_de_guerra_de_quitina_ef9e5364.webp',
      icon: '/assets/aistudio/martillo_de_guerra_de_quitina_ef9e5364.webp',
      costGold: 1400,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 10,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_plata',
      name: 'Martillo de Plata',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 30,
      maxAtk: 38,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/martillo_de_plata_12731c2b.webp',
      icon: '/assets/aistudio/martillo_de_plata_12731c2b.webp',
      costGold: 2000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_guerra_plata',
      name: 'Martillo de Guerra de Plata',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 33,
      maxAtk: 45,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/martillo_de_guerra_de_plata_d2e6353c.webp',
      icon: '/assets/aistudio/martillo_de_guerra_de_plata_d2e6353c.webp',
      costGold: 2300,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 10,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'martillo_electrum',
      name: 'Martillo de Electrum',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 32,
      maxAtk: 42,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/martillo_de_electrum_85e0be8f.webp',
      icon: '/assets/aistudio/martillo_de_electrum_85e0be8f.webp',
      costGold: 3200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'martillo_guerra_electrum',
      name: 'Martillo de Guerra de Electrum',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 35,
      maxAtk: 48,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/martillo_de_guerra_de_electrum_7e3e66a4.webp',
      icon: '/assets/aistudio/martillo_de_guerra_de_electrum_7e3e66a4.webp',
      costGold: 3600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'martillo_oro',
      name: 'Martillo de Oro',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 34,
      maxAtk: 44,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/martillo_de_oro_2144f9ff.webp',
      icon: '/assets/aistudio/martillo_de_oro_2144f9ff.webp',
      costGold: 4800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    {
      id: 'martillo_guerra_oro',
      name: 'Martillo de Guerra de Oro',
      category: 'Armas',
      subCategory: 'Martillos',
      level: 1,
      stars: 2,
      minAtk: 38,
      maxAtk: 52,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/martillo_de_guerra_de_oro_b5f2d8a4.webp',
      icon: '/assets/aistudio/martillo_de_guerra_de_oro_b5f2d8a4.webp',
      costGold: 5400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 10,
        hiltIcon: '/assets/items/mango_hacha_martillo.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ARMAS: DAGAS (Hierro, Quitina, Plata, Electrum, Oro) ===
    {
      id: 'dagas_hierro',
      name: 'Dagas de Hierro',
      category: 'Armas',
      subCategory: 'Dagas',
      level: 1,
      stars: 2,
      minAtk: 16,
      maxAtk: 24,
      portrait: '/assets/aistudio/dagas_de_hierro_basica_app_afd081a5.webp',
      icon: '/assets/aistudio/dagas_de_hierro_basica_app_afd081a5.webp',
      costGold: 450,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 4,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'dagas_quitina',
      name: 'Dagas de Quitina',
      category: 'Armas',
      subCategory: 'Dagas',
      level: 1,
      stars: 2,
      minAtk: 20,
      maxAtk: 28,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/dagas_de_quitina_72864683.webp',
      icon: '/assets/aistudio/dagas_de_quitina_72864683.webp',
      costGold: 1100,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'dagas_plata',
      name: 'Dagas de Plata',
      category: 'Armas',
      subCategory: 'Dagas',
      level: 1,
      stars: 2,
      minAtk: 22,
      maxAtk: 30,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/dagas_de_plata_4988d0bc.webp',
      icon: '/assets/aistudio/dagas_de_plata_4988d0bc.webp',
      costGold: 1800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'dagas_electrum',
      name: 'Dagas de Electrum',
      category: 'Armas',
      subCategory: 'Dagas',
      level: 1,
      stars: 2,
      minAtk: 24,
      maxAtk: 32,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/dagas_de_electrum_f8997ef3.webp',
      icon: '/assets/aistudio/dagas_de_electrum_f8997ef3.webp',
      costGold: 2900,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 5,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'dagas_oro',
      name: 'Dagas de Oro',
      category: 'Armas',
      subCategory: 'Dagas',
      level: 1,
      stars: 2,
      minAtk: 26,
      maxAtk: 35,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/dagas_de_oro_c08c3a2a.webp',
      icon: '/assets/aistudio/dagas_de_oro_c08c3a2a.webp',
      costGold: 4400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 6,
        hiltIcon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
        hiltHave: 12,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    // === ARMAS: GRIMORIOS (Hierro, Quitina, Plata, Electrum, Oro) ===
    {
      id: 'grimorio_hierro',
      name: 'Grimorio de Hierro',
      category: 'Armas',
      subCategory: 'Grimorios',
      level: 1,
      stars: 2,
      minAtk: 24,
      maxAtk: 32,
      portrait: '/assets/aistudio/grimorio_hierroapp_01bcdb9b.webp',
      icon: '/assets/aistudio/grimorio_hierroapp_01bcdb9b.webp',
      costGold: 600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/lomo_libro.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_inscripcion_app.webp',
        kitHave: 8,
        kitNeed: 1,
      },
    },
    {
      id: 'grimorio_quitina',
      name: 'Grimorio de Quitina',
      category: 'Armas',
      subCategory: 'Grimorios',
      level: 1,
      stars: 2,
      minAtk: 28,
      maxAtk: 38,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/aistudio/grimorio_de_quitina_59eb86e3.webp',
      icon: '/assets/aistudio/grimorio_de_quitina_59eb86e3.webp',
      costGold: 1300,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/lomo_libro.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_inscripcion_app.webp',
        kitHave: 8,
        kitNeed: 1,
      },
    },
    {
      id: 'grimorio_plata',
      name: 'Grimorio de Plata',
      category: 'Armas',
      subCategory: 'Grimorios',
      level: 1,
      stars: 2,
      minAtk: 30,
      maxAtk: 40,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/aistudio/grimorio_de_plata_0acbecea.webp',
      icon: '/assets/aistudio/grimorio_de_plata_0acbecea.webp',
      costGold: 2100,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/lomo_libro.webp',
        hiltHave: 10,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_inscripcion_app.webp',
        kitHave: 8,
        kitNeed: 1,
      },
    },
    {
      id: 'grimorio_electrum',
      name: 'Grimorio de Electrum',
      category: 'Armas',
      subCategory: 'Grimorios',
      level: 1,
      stars: 2,
      minAtk: 34,
      maxAtk: 44,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/aistudio/grimorio_de_electrum_f97ce2b3.webp',
      icon: '/assets/aistudio/grimorio_de_electrum_f97ce2b3.webp',
      costGold: 3300,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/lomo_libro.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_inscripcion_app.webp',
        kitHave: 8,
        kitNeed: 2,
      },
    },
    {
      id: 'grimorio_oro',
      name: 'Grimorio de Oro',
      category: 'Armas',
      subCategory: 'Grimorios',
      level: 1,
      stars: 2,
      minAtk: 36,
      maxAtk: 48,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/aistudio/grimorio_de_oro_7ebca939.webp',
      icon: '/assets/aistudio/grimorio_de_oro_7ebca939.webp',
      costGold: 5000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/lomo_libro.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_inscripcion_app.webp',
        kitHave: 8,
        kitNeed: 3,
      },
    },

    // === ARMADURAS (Hierro, Quitina, Plata, Electrum, Oro) ===
    {
      id: 'armadura_hierro',
      name: 'Armadura de Hierro',
      category: 'Armaduras',
      level: 1,
      stars: 2,
      defense: 24,
      hp: 140,
      portrait: '/src/assets/images/armor_hierro.webp',
      icon: '/src/assets/images/armor_hierro.webp',
      costGold: 550,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'armadura_quitina',
      name: 'Armadura de Quitina',
      category: 'Armaduras',
      level: 1,
      stars: 2,
      defense: 34,
      hp: 220,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/src/assets/images/armor_quitina.webp',
      icon: '/src/assets/images/armor_quitina.webp',
      costGold: 1300,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/lingote_app.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'armadura_plata',
      name: 'Armadura de Plata',
      category: 'Armaduras',
      level: 1,
      stars: 2,
      defense: 45,
      hp: 310,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/src/assets/images/armor_plata.webp',
      icon: '/src/assets/images/armor_plata.webp',
      costGold: 2200,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 10,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'armadura_electrum',
      name: 'Armadura de Electrum',
      category: 'Armaduras',
      level: 1,
      stars: 2,
      defense: 58,
      hp: 420,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/src/assets/images/armor_electrum.webp',
      icon: '/src/assets/images/armor_electrum.webp',
      costGold: 3400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 8,
        ingotNeed: 6,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'armadura_oro',
      name: 'Armadura de Oro',
      category: 'Armaduras',
      level: 1,
      stars: 2,
      defense: 72,
      hp: 560,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/src/assets/images/armor_oro.webp',
      icon: '/src/assets/images/armor_oro.webp',
      costGold: 5000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ANILLOS ===
    {
      id: 'anillo_cobre',
      name: 'Sortija de Cobre Rústica',
      category: 'Anillos',
      level: 1,
      stars: 1,
      minAtk: 15,
      maxAtk: 15,
      defense: 10,
      icon: '/assets/items/ANILLO ORO.webp',
      costGold: 400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_cobre_app.webp',
        ingotHave: 8,
        ingotNeed: 4,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 6,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'anillo_incrustado',
      name: 'Anillo del Incrustado',
      category: 'Anillos',
      level: 2,
      stars: 2,
      minAtk: 32,
      maxAtk: 32,
      defense: 22,
      icon: '/assets/items/anillo del incrustado.webp',
      costGold: 850,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 8,
        ingotNeed: 4,
        hiltIcon: '/assets/items/moneda de moonhaven.webp',
        hiltHave: 4,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'anillo_amatista',
      name: 'Sortija de Amatista Purificada',
      category: 'Anillos',
      level: 3,
      stars: 3,
      minAtk: 55,
      maxAtk: 55,
      defense: 40,
      icon: '/assets/items/ANILLO ORO.webp',
      costGold: 1700,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 5,
        ingotNeed: 3,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'anillo_moonhaven',
      name: 'Sortija Rúnica de Moonhaven',
      category: 'Anillos',
      level: 4,
      stars: 4,
      minAtk: 85,
      maxAtk: 85,
      defense: 65,
      icon: '/assets/items/anillo del incrustado.webp',
      costGold: 3000,
      ingredients: {
        ingotIcon: '/assets/items/lingote_hierro_estelar_app.webp',
        ingotHave: 6,
        ingotNeed: 4,
        hiltIcon: '/assets/items/moneda de moonhaven.webp',
        hiltHave: 4,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === CASCOS ===
    {
      id: 'casco_cuero',
      name: 'Casco de Cuero y Remaches',
      category: 'Cascos',
      level: 1,
      stars: 1,
      defense: 15,
      hp: 90,
      icon: '/assets/items/pepe_loux_caso.webp',
      costGold: 400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_app.webp',
        ingotHave: 8,
        ingotNeed: 4,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 6,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'casco_acero',
      name: 'Yelmo de Acero Nórdico',
      category: 'Cascos',
      level: 2,
      stars: 2,
      defense: 32,
      hp: 180,
      icon: '/assets/items/pepe_loux_caso.webp',
      costGold: 800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 5,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 6,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'casco_spangenhelm',
      name: 'Casco Spangenhelm de la Guardia',
      category: 'Cascos',
      level: 3,
      stars: 3,
      defense: 52,
      hp: 320,
      icon: '/assets/items/pepe_loux_caso.webp',
      costGold: 1600,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 5,
        ingotNeed: 4,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'casco_celada',
      name: 'Celada Gloriosa de Pepe Loux',
      category: 'Cascos',
      level: 4,
      stars: 4,
      defense: 82,
      hp: 500,
      icon: '/assets/items/pepe_loux_caso.webp',
      costGold: 2900,
      ingredients: {
        ingotIcon: '/assets/items/lingote_hierro_estelar_app.webp',
        ingotHave: 6,
        ingotNeed: 4,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === ABALORIOS ===
    {
      id: 'abalorio_cazador',
      name: 'Amuleto del Cazador',
      category: 'Abalorios',
      level: 1,
      stars: 1,
      minAtk: 12,
      maxAtk: 12,
      hp: 70,
      icon: '/assets/items/medallon moonhaven app.webp',
      costGold: 350,
      ingredients: {
        ingotIcon: '/assets/items/lingote_cobre_app.webp',
        ingotHave: 8,
        ingotNeed: 3,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 6,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'abalorio_talisman',
      name: 'Talismán de Hielo Ancestral',
      category: 'Abalorios',
      level: 2,
      stars: 2,
      minAtk: 25,
      maxAtk: 25,
      defense: 20,
      icon: '/assets/items/medallon moonhaven app.webp',
      costGold: 750,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 4,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 1,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'abalorio_insignia',
      name: 'Insignia del Mercado Negro',
      category: 'Abalorios',
      level: 3,
      stars: 3,
      minAtk: 48,
      maxAtk: 48,
      defense: 35,
      icon: '/assets/items/Insignia Mercado Negro app.webp',
      costGold: 1500,
      ingredients: {
        ingotIcon: '/assets/items/lingote_electrum_app.webp',
        ingotHave: 5,
        ingotNeed: 3,
        hiltIcon: '/assets/items/moneda de moonhaven.webp',
        hiltHave: 4,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'abalorio_medallon',
      name: 'Medallón Celestial de Moonhaven',
      category: 'Abalorios',
      level: 4,
      stars: 4,
      minAtk: 80,
      maxAtk: 80,
      hp: 380,
      icon: '/assets/items/medallon moonhaven app.webp',
      costGold: 2800,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 8,
        ingotNeed: 4,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },

    // === CATEGORÍA: POCIONES ===
    {
      id: 'pocion_vida_menor',
      name: 'Poción de Vida Menor',
      category: 'Pociones',
      level: 1,
      stars: 2,
      minAtk: 250,
      maxAtk: 250,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/items/vida_ui.webp',
      icon: '/assets/items/vida_ui.webp',
      costGold: 200,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 3,
        hiltIcon: '/assets/items/semilla_xp.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'pocion_sangre_escarlata',
      name: 'Poción de Sangre Escarlata',
      category: 'Pociones',
      level: 2,
      stars: 3,
      minAtk: 550,
      maxAtk: 550,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/items/vida_ui.webp',
      icon: '/assets/items/vida_ui.webp',
      costGold: 450,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 5,
        hiltIcon: '/assets/items/rubi_app.webp',
        hiltHave: 6,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'elixir_rejuvenecimiento',
      name: 'Elixir de Rejuvenecimiento',
      category: 'Pociones',
      level: 3,
      stars: 3,
      minAtk: 950,
      maxAtk: 950,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/items/boton_pocion.webp',
      icon: '/assets/items/boton_pocion.webp',
      costGold: 900,
      ingredients: {
        ingotIcon: '/assets/items/planta_xp.webp',
        ingotHave: 10,
        ingotNeed: 4,
        hiltIcon: '/assets/items/zafiro_app.webp',
        hiltHave: 5,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 2,
      },
    },
    {
      id: 'lagrima_fenix_sagrado',
      name: 'Lágrima del Fénix Sagrado',
      category: 'Pociones',
      level: 4,
      stars: 4,
      minAtk: 1800,
      maxAtk: 1800,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/src/assets/images/potion_cat_pociones.webp',
      icon: '/src/assets/images/potion_cat_pociones.webp',
      costGold: 1800,
      ingredients: {
        ingotIcon: '/assets/items/planta_xp.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/salvaje_gema_app.webp',
        hiltHave: 4,
        hiltNeed: 3,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 2,
      },
    },
    {
      id: 'frasco_eter_arcano',
      name: 'Frasco de Éter Arcano',
      category: 'Pociones',
      level: 2,
      stars: 3,
      minAtk: 25,
      maxAtk: 35,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/items/zafiro_app.webp',
      icon: '/assets/items/zafiro_app.webp',
      costGold: 480,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 4,
        hiltIcon: '/assets/items/zafiro_app.webp',
        hiltHave: 5,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'furia_barbara_pocion',
      name: 'Brebaje de Furia Bárbara',
      category: 'Pociones',
      level: 2,
      stars: 3,
      minAtk: 35,
      maxAtk: 45,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/items/rubi_app.webp',
      icon: '/assets/items/rubi_app.webp',
      costGold: 550,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 5,
        hiltIcon: '/assets/items/rubi_app.webp',
        hiltHave: 6,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'unguento_piel_piedra',
      name: 'Ungüento de Piel de Piedra',
      category: 'Pociones',
      level: 2,
      stars: 2,
      defense: 35,
      hp: 150,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/items/planta_xp.webp',
      icon: '/assets/items/planta_xp.webp',
      costGold: 380,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 4,
        hiltIcon: '/assets/items/semilla_xp.webp',
        hiltHave: 8,
        hiltNeed: 3,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'brebaje_secreto_raxxar',
      name: 'Elixir Secreto de la Botica',
      category: 'Pociones',
      level: 5,
      stars: 5,
      minAtk: 60,
      maxAtk: 85,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/src/assets/images/potion_cat_pociones.webp',
      icon: '/src/assets/images/potion_cat_pociones.webp',
      costGold: 2600,
      ingredients: {
        ingotIcon: '/assets/items/planta_xp.webp',
        ingotHave: 10,
        ingotNeed: 8,
        hiltIcon: '/assets/items/salvaje_gema_app.webp',
        hiltHave: 4,
        hiltNeed: 3,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 3,
      },
    },

    // === CATEGORÍA: ENCANTAMIENTOS ===
    {
      id: 'encantamiento_flamigero',
      name: 'Encantamiento de Filo Flamígero',
      category: 'Encantamientos',
      level: 2,
      stars: 3,
      minAtk: 35,
      maxAtk: 45,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/items/rubi_app.webp',
      icon: '/assets/items/rubi_app.webp',
      costGold: 650,
      ingredients: {
        ingotIcon: '/assets/items/rubi_app.webp',
        ingotHave: 6,
        ingotNeed: 3,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 10,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'runa_concentracion',
      name: 'Runa Arcana de Concentración',
      category: 'Encantamientos',
      level: 3,
      stars: 3,
      minAtk: 42,
      maxAtk: 54,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/items/zafiro_app.webp',
      icon: '/assets/items/zafiro_app.webp',
      costGold: 850,
      ingredients: {
        ingotIcon: '/assets/items/zafiro_app.webp',
        ingotHave: 5,
        ingotNeed: 3,
        hiltIcon: '/assets/items/lingote_electrum_app.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'sello_luz_sagrada',
      name: 'Sello de Luz Sagrada',
      category: 'Encantamientos',
      level: 3,
      stars: 4,
      minAtk: 50,
      maxAtk: 65,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/items/salvaje_gema_app.webp',
      icon: '/assets/items/salvaje_gema_app.webp',
      costGold: 1400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 8,
        ingotNeed: 3,
        hiltIcon: '/assets/items/salvaje_gema_app.webp',
        hiltHave: 4,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 2,
      },
    },
    {
      id: 'glifo_escudo_espectral',
      name: 'Glifo de Escudo Espectral',
      category: 'Encantamientos',
      level: 2,
      stars: 3,
      defense: 45,
      hp: 220,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/items/recurso_26_4x.webp',
      icon: '/assets/items/recurso_26_4x.webp',
      costGold: 950,
      ingredients: {
        ingotIcon: '/assets/items/lingote_plata_app.webp',
        ingotHave: 10,
        ingotNeed: 3,
        hiltIcon: '/assets/items/escamas_de_cryovain.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },
    {
      id: 'encantamiento_astral_moonhaven',
      name: 'Encantamiento Astral de Moonhaven',
      category: 'Encantamientos',
      level: 4,
      stars: 5,
      minAtk: 78,
      maxAtk: 96,
      element: 'Arcano',
      elementOrb: '/assets/items/atributo_arcano.webp',
      portrait: '/assets/items/medallon moonhaven app.webp',
      icon: '/assets/items/medallon moonhaven app.webp',
      costGold: 2400,
      ingredients: {
        ingotIcon: '/assets/items/lingote_oro_app.webp',
        ingotHave: 8,
        ingotNeed: 5,
        hiltIcon: '/assets/items/moneda de moonhaven.webp',
        hiltHave: 4,
        hiltNeed: 3,
        kitIcon: '/assets/items/kit_de_joyeria_app.webp',
        kitHave: 2,
        kitNeed: 3,
      },
    },
    {
      id: 'imbuicion_cristal_sangre_mehetia',
      name: 'Imbuición de Cristal de Sangre (Mehetia)',
      category: 'Encantamientos',
      level: 3,
      stars: 4,
      minAtk: 46,
      maxAtk: 60,
      hp: 160,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/items/cristal_sangre_mehetia.svg',
      icon: '/assets/items/cristal_sangre_mehetia.svg',
      costGold: 1200,
      ingredients: {
        ingotIcon: '/assets/items/cristal_sangre_mehetia.svg',
        ingotHave: 0,
        ingotNeed: 2,
        hiltIcon: '/assets/items/lingote_plata_app.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/kit_de_herreria_app.webp',
        kitHave: 2,
        kitNeed: 1,
      },
    },

    // === CATEGORÍA: ACEITES PARA ARMAS ===
    {
      id: 'aceite_filo_acero',
      name: 'Aceite de Filo Afilado',
      category: 'Aceites para Armas',
      level: 1,
      stars: 2,
      minAtk: 20,
      maxAtk: 26,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/items/shop_herb.webp',
      icon: '/assets/items/shop_herb.webp',
      costGold: 280,
      ingredients: {
        ingotIcon: '/assets/items/shop_herb.webp',
        ingotHave: 12,
        ingotNeed: 4,
        hiltIcon: '/assets/items/lingote_cobre_app.webp',
        hiltHave: 8,
        hiltNeed: 2,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'veneno_sombra_profana',
      name: 'Veneno de Sombra Profana',
      category: 'Aceites para Armas',
      level: 2,
      stars: 3,
      minAtk: 36,
      maxAtk: 48,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/items/fragmento de quitina.webp',
      icon: '/assets/items/fragmento de quitina.webp',
      costGold: 580,
      ingredients: {
        ingotIcon: '/assets/items/fragmento de quitina.webp',
        ingotHave: 10,
        ingotNeed: 4,
        hiltIcon: '/assets/items/planta_xp.webp',
        hiltHave: 10,
        hiltNeed: 3,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 1,
      },
    },
    {
      id: 'aceite_igneo_dragon',
      name: 'Aceite Ígneo de Dragón',
      category: 'Aceites para Armas',
      level: 3,
      stars: 4,
      minAtk: 52,
      maxAtk: 68,
      element: 'Profano',
      elementOrb: '/assets/items/atributo_oscuro.webp',
      portrait: '/assets/items/rubi_app.webp',
      icon: '/assets/items/rubi_app.webp',
      costGold: 1250,
      ingredients: {
        ingotIcon: '/assets/items/rubi_app.webp',
        ingotHave: 6,
        ingotNeed: 3,
        hiltIcon: '/assets/items/fragmento de quitina.webp',
        hiltHave: 10,
        hiltNeed: 4,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 2,
      },
    },
    {
      id: 'unguento_congelante_cryovain',
      name: 'Ungüento Congelante de Cryovain',
      category: 'Aceites para Armas',
      level: 3,
      stars: 4,
      minAtk: 48,
      maxAtk: 64,
      element: 'Natural',
      elementOrb: '/assets/items/atributo_natural.webp',
      portrait: '/assets/items/escamas_de_cryovain.webp',
      icon: '/assets/items/escamas_de_cryovain.webp',
      costGold: 1350,
      ingredients: {
        ingotIcon: '/assets/items/escamas_de_cryovain.webp',
        ingotHave: 8,
        ingotNeed: 3,
        hiltIcon: '/assets/items/lingote_plata_app.webp',
        hiltHave: 10,
        hiltNeed: 3,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 2,
      },
    },
    {
      id: 'balsamo_sagrado_exorcista',
      name: 'Bálsamo Sagrado del Exorcista',
      category: 'Aceites para Armas',
      level: 4,
      stars: 5,
      minAtk: 72,
      maxAtk: 92,
      element: 'Divino',
      elementOrb: '/assets/items/atributo_fe.webp',
      portrait: '/assets/items/zafiro_app.webp',
      icon: '/assets/items/zafiro_app.webp',
      costGold: 2200,
      ingredients: {
        ingotIcon: '/assets/items/zafiro_app.webp',
        ingotHave: 5,
        ingotNeed: 3,
        hiltIcon: '/assets/items/lingote_oro_app.webp',
        hiltHave: 8,
        hiltNeed: 4,
        kitIcon: '/assets/items/recurso_26_4x.webp',
        kitHave: 5,
        kitNeed: 3,
      },
    },
  ]);

  // Current category items filter
  const currentCategoryItems = craftItems.filter((item) => {
    if (item.category !== tier1Category) return false;
    if (tier1Category === 'Armas' && tier2Subcategory) {
      if (item.subCategory !== tier2Subcategory) return false;
    }
    if (elementFilters.length > 0) {
      if (!item.element || !elementFilters.includes(item.element)) return false;
    }
    return true;
  });

  const handleFabricate = (item: CraftItemData) => {
    const ingotHave = getMaterialCount(item.ingredients.ingotIcon);
    const hiltHave = getMaterialCount(item.ingredients.hiltIcon);
    const kitHave = getMaterialCount(item.ingredients.kitIcon);

    if (gold < item.costGold) {
      sound.playSFX('hurt');
      setToastMessage('¡Oro insuficiente para forjar!');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    if (
      ingotHave < item.ingredients.ingotNeed ||
      hiltHave < item.ingredients.hiltNeed ||
      kitHave < item.ingredients.kitNeed
    ) {
      sound.playSFX('hurt');
      setToastMessage('¡Materiales insuficientes en el inventario!');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    const deducted = deductMaterials([
      { icon: item.ingredients.ingotIcon, count: item.ingredients.ingotNeed },
      { icon: item.ingredients.hiltIcon, count: item.ingredients.hiltNeed },
      { icon: item.ingredients.kitIcon, count: item.ingredients.kitNeed },
    ]);

    if (!deducted) {
      sound.playSFX('hurt');
      setToastMessage('¡Faltan materiales en el inventario!');
      setTimeout(() => setToastMessage(null), 2500);
      return;
    }

    sound.playSFX('victory');
    addGold(-item.costGold);

    // Upgrade level in local forge list
    setCraftItems((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? {
              ...it,
              level: it.level + 1,
              minAtk: it.minAtk ? it.minAtk + 5 : undefined,
              maxAtk: it.maxAtk ? it.maxAtk + 8 : undefined,
              defense: it.defense ? it.defense + 6 : undefined,
              hp: it.hp ? it.hp + 50 : undefined,
              stars: Math.min(5, it.stars + 1),
            }
          : it
      )
    );

    // La pieza también entra en el inventario de equipo: aparece en la página
    // de héroe (pestaña Equipo) y se puede equipar, mejorar y vender.
    const itemRarity: 'R' | 'SR' | 'SSR' = item.stars >= 4 ? 'SSR' : item.stars >= 3 ? 'SR' : 'R';
    const equipmentType: EquipmentItem['type'] | null =
      item.category === 'Anillos'
        ? 'ring'
        : item.category === 'Cascos'
          ? 'helmet'
          : item.category === 'Armaduras'
            ? 'armor'
          : item.category === 'Abalorios' || item.category === 'Encantamientos'
            ? 'accessory'
            : item.category === 'Armas' || item.category === 'Aceites para Armas'
              ? 'weapon'
              : null;
    const attackAvg =
      item.minAtk || item.maxAtk
        ? Math.round(((item.minAtk ?? item.maxAtk ?? 0) + (item.maxAtk ?? item.minAtk ?? 0)) / 2)
        : undefined;
    const forgedStats = {
      attack: attackAvg,
      defense: item.defense ?? undefined,
      hp: item.hp ?? undefined,
    };
    const forgedEquip = equipmentType
      ? addForgedEquipment({
          name: item.name,
          type: equipmentType,
          rarity: itemRarity,
          level: Math.max(1, item.level),
          icon: item.icon,
          description: 'Pieza forjada con maestría en el taller de herrería de Icespear.',
          stats: forgedStats,
        })
      : null;

    // Save piece to persistent Shelf Inventory (linked 1-to-1 with forged EquipmentItem)
    addShelfItem({
      id: `crafted_${item.id}_${Date.now()}`,
      name: item.name,
      category: 'equipment',
      count: 1,
      icon: item.icon,
      rarity: itemRarity,
      description: `Pieza forjada con maestría en el taller de herrería de Icespear.`,
      priceGold: Math.round(item.costGold * 0.65),
      level: Math.max(1, item.level),
      stats: forgedStats,
      equipId: forgedEquip?.id,
    });

    // Update Forge Milestone statistics
    setMilestoneStats((prev) => {
      const nextTotal = prev.totalCrafted + 1;
      const nextR = itemRarity === 'R' ? prev.rCount + 1 : prev.rCount;
      const nextSR = itemRarity === 'SR' ? prev.srCount + 1 : prev.srCount;
      const nextSSR = itemRarity === 'SSR' ? prev.ssrCount + 1 : prev.ssrCount;
      const nextCategories = prev.craftedCategories.includes(item.category)
        ? prev.craftedCategories
        : [...prev.craftedCategories, item.category];
      const nextElements =
        item.element && !prev.craftedElements.includes(item.element)
          ? [...prev.craftedElements, item.element]
          : prev.craftedElements;

      const updated: ForgeMilestoneStats = {
        totalCrafted: nextTotal,
        rCount: nextR,
        srCount: nextSR,
        ssrCount: nextSSR,
        craftedCategories: nextCategories,
        craftedElements: nextElements,
      };
      safeStorage.setItem('cdd_forge_milestones_stats_v1', JSON.stringify(updated));
      return updated;
    });

    const isFeminineItem =
      isPotionShop || /^(Espada|Ropera|Dagas?|Lanza|Hacha|Armadura|Poci[oó]n)/i.test(item.name);
    setToastMessage(
      `¡${item.name} ${
        isPotionShop ? 'destilada' : isFeminineItem ? 'forjada' : 'forjado'
      } con éxito! ${isFeminineItem ? 'Guardada' : 'Guardado'} en el inventario.`
    );
    setTimeout(() => setToastMessage(null), 2800);
    setCraftModalItem(null);

    // El tutorial del taller se cierra al crear su pieza de aprendizaje.
    if (forgeTutorialStep >= 0 && item.id === workshopTutorialItemId) {
      setForgeTutorialStep(-1);
      safeStorage.setItem(workshopTutorialDoneKey, 'done');
    }
  };

  // Tutorial del taller: categoría → (subcategoría) → pieza → crear.
  const forgeTutorialStage =
    forgeTutorialStep >= 0 ? workshopTutorialSteps[forgeTutorialStep] : null;
  const tutorialCategoryTarget = forgeTutorialStage?.kind === 'category' ? forgeTutorialStage.id : null;
  const tutorialSubcategoryTarget =
    forgeTutorialStage?.kind === 'subcategory' ? forgeTutorialStage.id : null;
  const tutorialItemTarget =
    forgeTutorialStage?.kind === 'item' || forgeTutorialStage?.kind === 'craft'
      ? forgeTutorialStage.id
      : null;
  const isForgeCraftStep = forgeTutorialStage?.kind === 'craft';

  const finishForgeTutorial = () => {
    setForgeTutorialStep(-1);
    safeStorage.setItem(workshopTutorialDoneKey, 'done');
  };

  const skipForgeTutorial = () => {
    finishForgeTutorial();
    setToastMessage(
      `Tutorial omitido. ${isPotionShop ? 'La botica' : 'La forja'} es toda tuya.`
    );
    setTimeout(() => setToastMessage(null), 2800);
  };

  const advanceForgeTutorial = () => {
    if (forgeTutorialStep < 0) return;
    const next = forgeTutorialStep + 1;
    if (next >= workshopTutorialSteps.length) {
      finishForgeTutorial();
      return;
    }
    setForgeTutorialStep(next);
  };

  const handleTutorialCategoryPick = (categoryId: string) => {
    setTier1Category(categoryId);
    setTier2Subcategory(null);
    advanceForgeTutorial();
  };

  const handleTutorialSubcategoryPick = (subcategoryId: string) => {
    setTier2Subcategory(subcategoryId);
    advanceForgeTutorial();
  };

  const handleItemPick = (item: CraftItemData) => {
    if (forgeTutorialStep >= 0) {
      if (tutorialCategoryTarget || tutorialSubcategoryTarget) return;
      if (item.id !== workshopTutorialItemId) return;
      setCraftModalItem(item);
      if (forgeTutorialStage?.kind === 'item') advanceForgeTutorial();
      return;
    }
    setCraftModalItem(item);
  };

  // Helper: comprobar disponibilidad de oro y los 3 materiales en tiempo real
  const getItemForgeStatus = (item: CraftItemData) => {
    const ingotHave = getMaterialCount(item.ingredients.ingotIcon);
    const hiltHave = getMaterialCount(
      item.ingredients.hiltIcon || '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp'
    );
    const kitHave = getMaterialCount(item.ingredients.kitIcon);
    const hasIngot = ingotHave >= item.ingredients.ingotNeed;
    const hasHilt = hiltHave >= item.ingredients.hiltNeed;
    const hasKit = kitHave >= item.ingredients.kitNeed;
    const hasGold = gold >= item.costGold;
    return {
      ingotHave,
      hiltHave,
      kitHave,
      hasIngot,
      hasHilt,
      hasKit,
      hasGold,
      canForge: hasIngot && hasHilt && hasKit && hasGold,
    };
  };


  const isErrorToast = Boolean(
    toastMessage &&
      (toastMessage.includes('insuficiente') ||
        toastMessage.includes('Faltan') ||
        toastMessage.includes('Primero'))
  );

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;
  const isBodyPortal = typeof document !== 'undefined' && portalTarget === document.body;

  const renderForgeUpgradeSubmenu = () => {
    const owned = getOwnedEquipment();
    const selected = owned.find((it) => it.id === upgradeItemId) ?? owned[0];
    const forgeKit = shelfInventory.find((it) => /kit/i.test(it.name));
    const forgeKitCount = forgeKit?.count ?? 0;
    const cost = (selected?.level ?? 1) * 400;
    const gemCost = Math.max(1, Math.ceil(cost / 200));
    const kitsNeeded = Math.min(9, 3 + (selected?.level ?? 1) * 2);
    const kitRemaining = Math.max(0, forgeKitCount - kitAssigned);
    const kitIcon = forgeKit?.icon ?? '/assets/items/kit de herreria app.webp';
    const canUpgrade = Boolean(selected) && gold >= cost && kitAssigned >= kitsNeeded;
    const canUpgradeWithGems = Boolean(selected) && astralShards >= gemCost && kitAssigned >= kitsNeeded;
    kitLimitsRef.current = { need: kitsNeeded, remaining: forgeKitCount };

    const selStats = selected?.stats ?? {};
    const bonusTiles = [
      { label: 'Vida', value: fmtStat(Math.round(selStats.hp ?? 0)), icon: '/assets/heropage/stat_vida.webp' },
      { label: 'Ataque', value: fmtStat(Math.round(selStats.attack ?? 0)), icon: '/assets/heropage/stat_ataque.webp' },
      { label: 'Defensa', value: fmtStat(Math.round(selStats.defense ?? 0)), icon: '/assets/heropage/stat_defensa.webp' },
      { label: 'Energía', value: fmtStat(Math.round(selStats.speed ?? 0)), icon: '/assets/heropage/stat_energia.webp' },
      {
        label: 'Suerte',
        value: fmtStat(Math.round((selStats.critRate ?? 0) * 1000) / 10),
        icon: '/assets/heropage/stat_suerte.webp',
      },
    ];

    const closeUpgradeSubmenu = () => {
      stopKitPress();
      goBack();
    };

    const upgradeSelected = () => {
      if (!selected) return;
      if (!canUpgrade) {
        sound.playSFX('hurt');
        return;
      }
      if (!upgradeEquipmentItem(selected.id)) {
        sound.playSFX('hurt');
        return;
      }
      if (forgeKit && kitAssigned > 0) {
        deductMaterials([{ icon: forgeKit.icon, name: forgeKit.name, count: kitAssigned }]);
      }
      kitAssignedRef.current = 0;
      setKitAssigned(0);
    };

    const upgradeSelectedWithGems = () => {
      if (!selected) return;
      if (!canUpgradeWithGems) {
        sound.playSFX('hurt');
        return;
      }
      if (!upgradeEquipmentItem(selected.id, gemCost)) {
        sound.playSFX('hurt');
        return;
      }
      if (forgeKit && kitAssigned > 0) {
        deductMaterials([{ icon: forgeKit.icon, name: forgeKit.name, count: kitAssigned }]);
      }
      kitAssignedRef.current = 0;
      setKitAssigned(0);
    };

    const list = owned.filter((it) => equipCategoryOf(it.type) === upgradeTab);

    return (
      <div className="absolute inset-0 z-40 flex flex-col bg-[#140904]/72 p-2 animate-fade-in">
        {/* Marco exterior de hierro forjado con remaches de latón (estética de La Forja) */}
        <div className="relative flex-1 min-h-0 rounded-[12px] mat-iron bg-[#3A3539] border-2 border-[#181517] p-1.5 shadow-[inset_0_2px_0_#6B646A,0_8px_20px_rgba(0,0,0,0.88)] flex flex-col">
          <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />

          {/* Pergamino interior del yunque */}
          <div className="relative flex-1 min-h-0 rounded-[8px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,inset_0_0_18px_rgba(58,53,57,0.16)] overflow-hidden flex flex-col justify-between px-3 py-2.5 text-[#2B1003]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4px] rounded-[5px] border border-[#5A422E]/35 z-0"
            />

            {/* Cabecera (idéntica distribución: Volver · Título · Sello cerrar) */}
            <div className="relative z-10 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={closeUpgradeSubmenu}
                className="mat-iron rounded-[5px] border-2 border-[#181517] px-2.5 py-[3.5px] text-[8.5px] font-serif font-black uppercase tracking-[0.1em] text-[#FDE68A] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] flex items-center gap-1 cursor-pointer active:translate-y-0.5 transition-transform"
              >
                <ArrowLeft className="w-2.5 h-2.5" />
                Volver
              </button>
              <p className="font-serif text-[12px] font-black uppercase tracking-[0.16em] text-[#4C240C] drop-shadow-[0_1px_0_rgba(255,246,229,0.9)]">
                Mejorar equipo
              </p>
              <button
                type="button"
                onClick={closeUpgradeSubmenu}
                title="Cerrar"
                aria-label="Cerrar mejora de equipo"
                className="w-6 h-6 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
              >
                <img
                  src="/assets/ui/sello_cerrar.webp"
                  alt="Cerrar"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
                />
              </button>
            </div>

            {/* Pieza seleccionada centrada en casquillo de hierro forjado */}
            <div className="relative z-10 flex justify-center shrink-0">
              <div
                title={selected ? `${selected.name} · Nv ${selected.level}` : 'Sin equipo'}
                className="relative w-[104px] h-[104px] rounded-[10px] border-2 border-[#181517] mat-iron bg-[#3A3539] flex items-center justify-center shadow-[inset_0_2px_0_#6B646A,0_3px_0_#140702]"
              >
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1 h-1 rounded-full bg-[#C88D32]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1 h-1 rounded-full bg-[#C88D32]" />
                {selected && (
                  <NormalizedItemIcon
                    src={selected.icon}
                    alt={selected.name}
                    boxClassName="w-[70px] h-[70px]"
                    imgClassName="drop-shadow"
                  />
                )}
                <span className="absolute left-1.5 top-1 font-mono tabular-nums text-[10px] font-black leading-none text-[#FEF3C7] [text-shadow:0_1px_0_#160702]">
                  Nv {selected?.level ?? 0}
                </span>
                <span
                  className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full border border-black/60"
                  style={{ backgroundColor: rarityDotColor(selected?.rarity) }}
                />
              </div>
            </div>

            {/* Bandeja de kits asignados (hierro forjado) */}
            <div className="relative z-10 mat-iron bg-[#3A3539] flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-[9px] border-2 border-[#181517] px-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45),0_2px_0_#140702]">
              <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-[#C88D32]" />
              <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1 h-1 rounded-full bg-[#C88D32]" />
              {kitAssigned === 0 ? (
                <p className="text-center text-[8.5px] font-black leading-tight text-[#FDE68A]/90 drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                  Toca el kit para asignarlo · mantén pulsado para asignar varios
                </p>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  title={`${kitAssigned} kit(s) asignados · toca para quitar`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    beginKitPress(e, -1);
                  }}
                  onPointerMove={moveKitPress}
                  onPointerUp={endKitPress}
                  onPointerCancel={stopKitPress}
                  onPointerLeave={stopKitPress}
                  onContextMenu={(e) => e.preventDefault()}
                  className="relative w-[42px] h-[42px] rounded-[7px] border-2 border-[#E5A93B] mat-wood-oak flex items-center justify-center shrink-0 cursor-pointer select-none touch-pan-y active:scale-95 shadow-[0_2px_0_#140702]"
                >
                  <NormalizedItemIcon
                    src={kitIcon}
                    alt=""
                    boxClassName="w-[28px] h-[28px]"
                  />
                  <span className="absolute bottom-0.5 left-1 font-mono tabular-nums text-[9px] font-black leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {kitAssigned}
                  </span>
                </div>
              )}
            </div>

            {/* Kit disponible + cuántos hacen falta */}
            <div className="relative z-10 flex flex-col items-center shrink-0">
              <div
                role="button"
                tabIndex={0}
                title={`${forgeKit?.name ?? 'Kit de herrería'} · quedan ${kitRemaining} · necesitas ${kitsNeeded}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (kitRemaining === 0 && kitAssigned === 0) {
                    openItemSource({
                      name: forgeKit?.name ?? 'Kit de Herrería',
                      icon: kitIcon,
                      categoryHint: 'tools',
                      ownedCountOverride: 0,
                      onNavigate: () => {
                        setIsForgeUpgradeOpen(false);
                        clearPendingEquipmentUpgrade();
                      },
                    });
                    return;
                  }
                  beginKitPress(e, 1);
                }}
                onPointerMove={moveKitPress}
                onPointerUp={endKitPress}
                onPointerCancel={stopKitPress}
                onPointerLeave={stopKitPress}
                onContextMenu={(e) => e.preventDefault()}
                className={`relative w-[48px] h-[48px] rounded-[8px] border-2 mat-iron bg-[#3A3539] shadow-[inset_0_1.5px_0_#6B646A,0_2px_0_#140702] flex items-center justify-center cursor-pointer select-none touch-pan-y active:scale-95 ${
                  kitAssigned > 0 ? 'border-[#E5A93B] ring-1 ring-[#F5C542]' : 'border-[#181517]'
                }`}
              >
                <NormalizedItemIcon
                  src={kitIcon}
                  alt={forgeKit?.name ?? 'Kit de Herrería'}
                  boxClassName="w-[32px] h-[32px]"
                  imgClassName={kitRemaining === 0 ? 'opacity-40 grayscale' : ''}
                />
                <span className="absolute bottom-0.5 left-1 font-mono tabular-nums text-[9.5px] font-black leading-none text-[#FEF3C7] [text-shadow:0_1px_0_#160702]">
                  {kitRemaining}
                </span>
              </div>
              <span className="mt-0.5 font-mono tabular-nums text-[8.5px] font-black leading-none text-[#4C240C]">
                {kitsNeeded}
              </span>
            </div>

            {/* Botones de coste (Oro / Diamantes) */}
            <div className="relative z-10 flex items-center justify-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={upgradeSelected}
                disabled={!canUpgrade}
                className={`flex w-[44%] items-center justify-center gap-1 rounded-[6px] border-2 px-2 py-1.5 text-[9.5px] font-black leading-none transition-transform ${
                  canUpgrade
                    ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_2px_0_#160702] cursor-pointer active:translate-y-0.5'
                    : 'mat-parchment-inset border-[#8A5A2B] text-[#5C3616] opacity-75 cursor-not-allowed'
                }`}
              >
                <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="h-3.5 w-3.5 object-contain" />
                <span className="tabular-nums">Oro: {fmtStat(cost)}</span>
              </button>
              <button
                type="button"
                onClick={upgradeSelectedWithGems}
                disabled={!canUpgradeWithGems}
                title={`Mejorar con ${fmtStat(gemCost)} diamantes en vez de oro`}
                className={`mat-iron flex w-[44%] items-center justify-center gap-1 rounded-[6px] border-2 border-[#161416] px-2 py-1.5 text-[9.5px] font-black leading-none text-[#8CE2FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_0_#160702] transition-transform ${
                  canUpgradeWithGems ? 'cursor-pointer active:translate-y-0.5' : 'opacity-65 cursor-not-allowed'
                }`}
              >
                <Gem className="h-3.5 w-3.5" />
                <span className="tabular-nums">Diamantes: {fmtStat(gemCost)}</span>
              </button>
            </div>

            {/* Bonificaciones totales */}
            <div className="relative z-10 shrink-0">
              <ForgeSectionRibbon title="Bonificaciones totales" />
            </div>
            <div className="relative z-10 grid grid-cols-5 gap-1.5 shrink-0">
              {bonusTiles.map((s) => (
                <ForgeUpgradeStatTile key={s.label} icon={s.icon} value={s.value} label={s.label} />
              ))}
            </div>

            {/* Inventario de equipo */}
            <div className="relative z-10 shrink-0">
              <ForgeSectionRibbon title="Inventario de equipo" />
            </div>
            <div className="relative z-10 space-y-1.5 shrink-0">
              <div className="grid grid-cols-5 gap-1">
                {UPGRADE_EQUIP_CATEGORIES.map(({ id, label, Icon }) => {
                  const active = upgradeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      title={label}
                      onClick={() => {
                        sound.playSFX('click');
                        setUpgradeTab(id);
                      }}
                      className={`flex items-center justify-center rounded-[5px] border-2 py-1 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#2A1407] mat-brass text-[#240F04] shadow-[inset_0_1px_0_#FDE68A,0_1.5px_0_#160702]'
                          : 'border-[#181517] mat-iron text-[#FDE68A] shadow-[inset_0_1px_0_#6B646A,0_1.5px_0_#140702]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-5 gap-2 max-h-[126px] overflow-y-auto no-scrollbar pr-0.5">
                {Array.from({ length: Math.max(10, Math.ceil(list.length / 5) * 5) }).map((_, i) => {
                  const item = list[i];
                  if (!item) {
                    return (
                      <div
                        key={`forge-up-empty-${i}`}
                        className="aspect-square w-full rounded-[6px] border border-[#8E6232]/55 mat-parchment-inset shadow-[inset_0_2px_4px_rgba(64,32,8,0.16)]"
                      />
                    );
                  }
                  const isSelected = item.id === selected?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={`${item.name} · Nv ${item.level}`}
                      onClick={() => {
                        sound.playSFX('click');
                        setUpgradeItemId(item.id);
                        kitAssignedRef.current = 0;
                        setKitAssigned(0);
                      }}
                      className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[6px] border-2 mat-iron bg-[#3A3539] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] cursor-pointer active:scale-95 transition-transform ${
                        isSelected ? 'border-[#F5C542] ring-1 ring-[#F5C542]' : 'border-[#181517]'
                      }`}
                    >
                      <NormalizedItemIcon
                        src={item.icon}
                        alt={item.name}
                        boxClassName="w-[34px] h-[34px]"
                      />
                      <span className="absolute left-0.5 top-0.5 rounded-[2px] bg-[#160a04]/90 px-[3px] font-mono tabular-nums text-[6.5px] font-black leading-none text-[#FEF3C7]">
                        Nv {item.level}
                      </span>
                      <span
                        className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full border border-black/50"
                        style={{ backgroundColor: rarityDotColor(item.rarity) }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // =========================================================================
  // RENDER: INTERIOR DE LA HERRERÍA (como la Taberna: personajes personalizables + Fabricar / Reparar)
  if (!isPotionShop && !isForgeUpgradeOpen && smithySection === 'hub') {
    return (
      <HerreriaInteriorView
        onOpenCraft={() => setSmithySection('craft')}
        onBack={goBack}
      />
    );
  }

  // =========================================================================
  // RENDER: LA FORJA DE ICESPEAR (TABLERO CARTOONY DE HERRERÍA + NAVEGACIÓN CLÁSICA)
  // =========================================================================
  return (
    <div className="relative w-full h-full flex-1 bg-[#1e0c05] select-none overflow-hidden overscroll-none text-[#2b1003]">
      {!isPotionShop && (
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setSmithySection('hub');
          }}
          className="absolute top-2.5 left-2.5 z-40 px-2.5 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FEF3C7] font-serif font-black text-[11px] flex items-center gap-1 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
          title="Volver al interior de La Herrería"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Herrería</span>
        </button>
      )}
      {/* Tablero ilustrado de Herrería Cartoony con minicartel integrado (fragua encendida, tenazas, pilares rúnicos y mesa de yunque) */}
      <img
        src="/src/assets/images/forge_board_cartoony_v2_1795526535236.jpg"
        alt="Tablero de Herrería de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
      />

      {/* 1. CARTEL COLGANTE SUPERIOR (FIJO EN TODA LA FORJA — GRABADO EN ORO FORJADO SOBRE MADERA) */}
      <div className="absolute left-[25.5%] right-[25.5%] top-[4.8%] h-[8.6%] z-20 flex items-center justify-center px-2 overflow-hidden">
        <div className="text-center leading-none flex flex-col items-center justify-center">
          <h1
            className="font-serif font-black text-[15px] tracking-wide uppercase truncate bg-gradient-to-b from-[#FFF9E2] via-[#F7C962] to-[#C97C1D] bg-clip-text text-transparent"
            style={{
              filter:
                'drop-shadow(0 1.5px 0 #1C0802) drop-shadow(0 -0.5px 0 rgba(255,244,210,0.35)) drop-shadow(0 0 6px rgba(251,146,60,0.3))',
            }}
          >
            {isPotionShop ? 'Botica de Icespear' : 'Forja de Icespear'}
          </h1>
          <div className="flex items-center justify-center gap-1.5 mt-1">
            <span className="w-3.5 h-[1px] bg-gradient-to-r from-transparent via-[#E5A93B]/80 to-[#FDE68A]" />
            <p
              className="font-serif text-[8px] font-black uppercase tracking-[0.2em] text-[#F5C56B]/95 leading-none"
              style={{
                textShadow: '0 1px 0 #1B0702, 0 0 4px rgba(245,158,11,0.28)',
              }}
            >
              {isPotionShop ? 'Alambique de Icespear' : `Yunque de ${workshopNpcName}`}
            </p>
            <span className="w-3.5 h-[1px] bg-gradient-to-l from-transparent via-[#E5A93B]/80 to-[#FDE68A]" />
          </div>
        </div>
      </div>

      {/* Aviso de tutorial o notificación con pergamino cartoony */}
      {toastMessage ? (
        <div
          role="status"
          className="absolute left-[10.5%] right-[10.5%] top-[14.8%] z-30 min-h-[50px] px-3 py-2 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
        >
          <ForgeCardFrame />
          <div className="relative z-10 flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                isErrorToast
                  ? 'mat-crimson bg-[#B93829] border-[#2A0B07] text-white'
                  : 'mat-emerald bg-[#1D8A5A] border-[#103824] text-white'
              }`}
            >
              {isErrorToast ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
            </span>
            <span className="font-serif font-black text-[10px] text-[#281004] leading-tight line-clamp-2">
              {toastMessage}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setToastMessage(null);
            }}
            aria-label="Cerrar aviso"
            className="w-6 h-6 rounded-md mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      ) : forgeTutorialStep >= 0 ? (
        <div className="absolute left-[10.5%] right-[10.5%] top-[14.8%] z-30 min-h-[48px] px-3 py-2 rounded-[11px] bg-white border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2">
          <ForgeCardFrame />
          <div className="relative z-10 flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full border-2 border-[#2A1004] mat-terracotta bg-[#D46224] text-white flex items-center justify-center shrink-0">
              <Hammer className="w-3.5 h-3.5" />
            </span>
            <span className="font-serif font-black text-[10.5px] text-[#281004] truncate">
              Guía de {workshopNpcName} ·{' '}
              <span className="font-mono tabular-nums font-black">
                {forgeTutorialStep + 1}/{workshopTutorialSteps.length}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              skipForgeTutorial();
            }}
            className="px-2.5 py-0.5 rounded-[5px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#241005] font-serif font-black text-[9px] uppercase tracking-wide text-[#240F04] active:translate-y-0.5 shrink-0 cursor-pointer"
          >
            Saltar
          </button>
        </div>
      ) : null}

      {/* 1.5 MINICARTEL INTEGRADO EN EL FONDO (ESTACIONES, CATEGORÍA Y ATRIBUTOS — TALLADO EN ORO) */}
      <div className="absolute left-[14.8%] right-[15.8%] top-[28.6%] h-[5.0%] z-20 px-3 flex items-center justify-between gap-1.5 overflow-hidden">
        {!tier1Category ? (
          <>
            <span
              className="font-serif font-black text-[12px] uppercase tracking-wider truncate bg-gradient-to-b from-[#FFF8DC] via-[#F4C45E] to-[#C77E24] bg-clip-text text-transparent"
              style={{ filter: 'drop-shadow(0 1.5px 0 #1A0802)' }}
            >
              {isPotionShop ? 'Estaciones de Botica' : 'Estaciones de Forja'}
            </span>
            <span className="px-1.5 py-[1px] rounded border border-[#C88D32]/65 bg-[#2A1105]/65 text-[8.5px] font-mono tabular-nums font-black text-[#FDE68A] [text-shadow:0_1px_0_#140602] whitespace-nowrap shrink-0">
              {mainCategories.length} categorías
            </span>
          </>
        ) : tier1Category === 'Armas' && !tier2Subcategory ? (
          <>
            <span
              className="font-serif font-black text-[12px] uppercase tracking-wider truncate bg-gradient-to-b from-[#FFF8DC] via-[#F4C45E] to-[#C77E24] bg-clip-text text-transparent"
              style={{ filter: 'drop-shadow(0 1.5px 0 #1A0802)' }}
            >
              Armería de {workshopNpcName}
            </span>
            <span className="px-1.5 py-[1px] rounded border border-[#C88D32]/65 bg-[#2A1105]/65 text-[8.5px] font-mono tabular-nums font-black text-[#FDE68A] [text-shadow:0_1px_0_#140602] whitespace-nowrap shrink-0">
              {weaponSubcategories.length} tipos
            </span>
          </>
        ) : (
          <>
            <span
              className="font-serif font-black text-[12.5px] uppercase tracking-wider truncate bg-gradient-to-b from-[#FFF8DC] via-[#F4C45E] to-[#C77E24] bg-clip-text text-transparent"
              style={{ filter: 'drop-shadow(0 1.5px 0 #1A0802)' }}
            >
              {tier2Subcategory || tier1Category}
            </span>

            {tier1Category === 'Armas' || tier1Category === 'Armaduras' ? (
              <div className="flex items-center gap-1 shrink-0">
                {FORGE_ELEMENTS.map((el) => {
                  const active = elementFilters.includes(el.id);
                  return (
                    <button
                      key={el.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        sound.playSFX('click');
                        setElementFilters((prev) =>
                          prev.includes(el.id)
                            ? prev.filter((id) => id !== el.id)
                            : [...prev, el.id]
                        );
                      }}
                      title={active ? `Quitar filtro ${el.label}` : `Filtrar por temple ${el.label}`}
                      aria-label={`Elemento ${el.label}`}
                      className={`w-[22px] h-[22px] rounded-[5px] border-2 flex items-center justify-center cursor-pointer transition-transform ${
                        active
                          ? 'mat-brass bg-[#E5A93B] border-[#2A1407] shadow-[0_2px_0_#160702] -translate-y-0.5'
                          : 'mat-iron bg-[#3A3539] border-[#181517] shadow-[0_2px_0_#140702] opacity-90 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={el.orb}
                        alt={el.label}
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-3.5 object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="px-1.5 py-[1px] rounded border border-[#C88D32]/65 bg-[#2A1105]/65 text-[8.5px] font-mono tabular-nums font-black text-[#FDE68A] [text-shadow:0_1px_0_#140602] whitespace-nowrap shrink-0">
                {currentCategoryItems.length} planos
              </span>
            )}
          </>
        )}
      </div>

      {/* 2. CÁMARA CENTRAL DEL BANCO DE FORJA (CONTENIDA ESTRICTAMENTE DENTRO DEL MARCO) */}
      <div className="absolute left-[18.0%] right-[18.0%] top-[36.2%] bottom-[25.0%] z-10 overflow-hidden flex flex-col px-1.5 py-1.5">
        {/* VISTA 1: ESTACIONES PRINCIPALES (!tier1Category) — PLACAS PLANAS CEL-SHADED */}
        {!tier1Category && (
          <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="space-y-2 pb-1 pt-0.5">
            {mainCategories.length > 0 && (
              <>
                {/* Placa principal ancha: Armas */}
                {(() => {
                  const primary = mainCategories[0];
                  const primaryItems = craftItems.filter((it) => it.category === primary.id);
                  const primaryReady = primaryItems.filter((it) => getItemForgeStatus(it).canForge).length;
                  const isTarget = tutorialCategoryTarget === primary.id;
                  const isLocked = Boolean(tutorialCategoryTarget) && !isTarget;

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        if (isLocked) return;
                        if (tutorialCategoryTarget) {
                          handleTutorialCategoryPick(primary.id);
                          return;
                        }
                        setTier1Category(primary.id);
                        setTier2Subcategory(null);
                        setElementFilters([]);
                      }}
                      className={`group relative w-full min-h-[78px] px-3 py-2 rounded-[11px] bg-white border-2 ${
                        isTarget ? 'border-[#FACC15] ring-2 ring-[#FACC15]' : 'border-[#2A1407]'
                      } shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex items-center gap-2.5 transition-transform duration-150 cursor-pointer ${
                        isLocked
                          ? 'opacity-35 grayscale cursor-not-allowed'
                          : 'hover:-translate-y-0.5 active:translate-y-0.5'
                      }`}
                    >
                      <ForgeCardFrame />
                      {isTarget && (
                        <span className="absolute -top-2 right-2.5 z-30 px-2 py-[1px] rounded-[4px] mat-terracotta bg-[#D46224] border-2 border-[#2A1004] text-white font-serif font-black text-[8.5px] uppercase tracking-wide shadow-[0_2px_0_#160702]">
                          Toca aquí
                        </span>
                      )}

                      <div className="relative z-10 w-[46px] h-[46px] rounded-[8px] mat-iron bg-[#3A3539] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E1B1E] flex items-center justify-center shrink-0">
                        <NormalizedItemIcon
                          src={primary.showcaseIcon}
                          alt={primary.name}
                          boxClassName="w-[34px] h-[34px]"
                          imgClassName="group-hover:scale-105 transition-transform"
                        />
                      </div>

                      <div className="relative z-10 min-w-0 flex-1 text-left space-y-0.5">
                        <div className="font-serif font-black text-[13px] text-[#281004] leading-tight">
                          {primary.name}
                        </div>
                        <p className="text-[8.5px] font-bold text-[#6E3E1B] leading-snug truncate">
                          {primary.description}
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5 text-[8.5px] font-serif font-black text-[#4A2511] tabular-nums">
                          <span>{primaryItems.length} planos</span>
                          {primaryReady > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#166534]">
                                {primaryReady} {primaryReady === 1 ? 'listo' : 'listos'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })()}

                {/* Barra separadora de hierro forjado con remaches */}
                <div
                  aria-hidden="true"
                  className="w-full h-[9px] px-1 rounded-[3px] mat-iron bg-[#3A3539] border-2 border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] flex items-center justify-between"
                >
                  <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
                  <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
                </div>

                {/* Resto de estaciones en cuadrícula 2x2 */}
                <div className="grid grid-cols-2 gap-1.5">
                  {mainCategories.slice(1).map((cat) => {
                    const catItems = craftItems.filter((it) => it.category === cat.id);
                    const readyCount = catItems.filter((it) => getItemForgeStatus(it).canForge).length;
                    const isTutorialTarget = tutorialCategoryTarget === cat.id;
                    const isTutorialLocked =
                      Boolean(tutorialCategoryTarget) && !isTutorialTarget;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          if (isTutorialLocked) return;
                          if (tutorialCategoryTarget) {
                            handleTutorialCategoryPick(cat.id);
                            return;
                          }
                          setTier1Category(cat.id);
                          setTier2Subcategory(null);
                          setElementFilters([]);
                        }}
                        className={`group relative w-full min-h-[72px] px-2 py-1.5 rounded-[11px] bg-white border-2 ${
                          isTutorialTarget ? 'border-[#FACC15] ring-2 ring-[#FACC15]' : 'border-[#2A1407]'
                        } shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex flex-col items-center justify-center gap-1 transition-transform duration-150 cursor-pointer ${
                          isTutorialLocked
                            ? 'opacity-35 grayscale cursor-not-allowed'
                            : 'hover:-translate-y-0.5 active:translate-y-0.5'
                        }`}
                      >
                        <ForgeCardFrame />
                        {isTutorialTarget && (
                          <span className="absolute -top-2 right-1.5 z-30 px-1.5 py-[1px] rounded-[4px] mat-terracotta bg-[#D46224] border-2 border-[#2A1004] text-white font-serif font-black text-[8px] uppercase tracking-wide shadow-[0_2px_0_#160702]">
                            Toca aquí
                          </span>
                        )}

                        <div className="relative z-10 w-[34px] h-[34px] rounded-[7px] mat-iron bg-[#3A3539] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                          <NormalizedItemIcon
                            src={cat.showcaseIcon}
                            alt={cat.name}
                            boxClassName="w-[24px] h-[24px]"
                            imgClassName="group-hover:scale-105 transition-transform"
                          />
                        </div>

                        <div className="relative z-10 text-center leading-none space-y-0.5">
                          <div className="font-serif font-black text-[10px] text-[#281004]">
                            {cat.name}
                          </div>
                          <div className="text-[7.5px] font-bold text-[#6E3E1B] tabular-nums whitespace-nowrap">
                            {catItems.length} planos
                            {readyCount > 0 && (
                              <span className="text-[#166534] font-black">
                                {' '}· {readyCount} {readyCount === 1 ? 'listo' : 'listos'}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </ForgeMaskedSlider>
        )}

        {/* VISTA 2: ARMERÍA DE ARMAS (tier1Category === 'Armas' && !tier2Subcategory) — 6 PLACAS EN 2 COLUMNAS */}
        {tier1Category === 'Armas' && !tier2Subcategory && (
          <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="pb-1 pt-0.5">
            <div className="grid grid-cols-2 gap-1.5">
              {weaponSubcategories.map((sub) => {
                const subItems = craftItems.filter(
                  (it) => it.category === 'Armas' && it.subCategory === sub.id
                );
                const readyCount = subItems.filter((it) => getItemForgeStatus(it).canForge).length;
                const isTutorialTarget = tutorialSubcategoryTarget === sub.id;
                const isTutorialLocked =
                  Boolean(tutorialSubcategoryTarget) && !isTutorialTarget;

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      if (isTutorialLocked) return;
                      if (tutorialSubcategoryTarget) {
                        handleTutorialSubcategoryPick(sub.id);
                        return;
                      }
                      setTier2Subcategory(sub.id);
                    }}
                    className={`group relative w-full min-h-[76px] px-2 py-1.5 rounded-[11px] bg-white border-2 ${
                      isTutorialTarget ? 'border-[#FACC15] ring-2 ring-[#FACC15]' : 'border-[#2A1407]'
                    } shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] flex flex-col items-center justify-center gap-1 transition-transform duration-150 cursor-pointer ${
                      isTutorialLocked
                        ? 'opacity-35 grayscale cursor-not-allowed'
                        : 'hover:-translate-y-0.5 active:translate-y-0.5'
                    }`}
                  >
                    <ForgeCardFrame />
                    {isTutorialTarget && (
                      <span className="absolute -top-2 right-1.5 z-30 px-1.5 py-[1px] rounded-[4px] mat-terracotta bg-[#D46224] border-2 border-[#2A1004] text-white font-serif font-black text-[8px] uppercase tracking-wide shadow-[0_2px_0_#160702]">
                        Toca aquí
                      </span>
                    )}

                    <div className="relative z-10 w-[34px] h-[34px] rounded-[7px] mat-iron bg-[#3A3539] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                      <NormalizedItemIcon
                        src={sub.showcaseIcon}
                        alt={sub.name}
                        boxClassName="w-[24px] h-[24px]"
                        imgClassName="group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="relative z-10 text-center leading-none space-y-0.5">
                      <div className="font-serif font-black text-[10px] text-[#281004]">
                        {sub.name}
                      </div>
                      <div className="text-[7.5px] font-bold text-[#6E3E1B] tabular-nums whitespace-nowrap">
                        {subItems.length} modelos
                        {readyCount > 0 && (
                          <span className="text-[#166534] font-black">
                            {' '}· {readyCount} {readyCount === 1 ? 'listo' : 'listos'}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </ForgeMaskedSlider>
        )}

        {/* VISTA 3: CATÁLOGO DE PLANOS FORJABLES EN TARJETAS DE PERGAMINO CARTOONY */}
        {tier1Category && (tier1Category !== 'Armas' || tier2Subcategory) && (
          <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="space-y-1.5 pb-1.5 pt-0.5">
              {currentCategoryItems.length === 0 ? (
                <div className="relative text-center py-7 px-3 rounded-[11px] border-2 border-[#2A1407] bg-white shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] space-y-2">
                  <ForgeCardFrame />
                  <p className="relative z-10 text-[11px] font-serif font-black text-[#4A2511]">
                    No hay planos con este filtro elemental en {tier2Subcategory || tier1Category}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setElementFilters([]);
                    }}
                    className="relative z-10 px-3 py-1 rounded-[5px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#241005] font-serif font-black text-[10px] text-[#240F04] cursor-pointer"
                  >
                    Mostrar todos
                  </button>
                </div>
              ) : (
                currentCategoryItems.map((item) => {
                  const status = getItemForgeStatus(item);
                  const isTutorialItemTarget = tutorialItemTarget === item.id;
                  const isTutorialItemLocked =
                    Boolean(tutorialItemTarget) && !isTutorialItemTarget;

                  const matEntries = [
                    {
                      key: 'ingot',
                      icon: item.ingredients.ingotIcon,
                      have: status.ingotHave,
                      need: item.ingredients.ingotNeed,
                      ok: status.hasIngot,
                    },
                    {
                      key: 'hilt',
                      icon:
                        item.ingredients.hiltIcon ||
                        '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
                      have: status.hiltHave,
                      need: item.ingredients.hiltNeed,
                      ok: status.hasHilt,
                    },
                    {
                      key: 'kit',
                      icon: item.ingredients.kitIcon,
                      have: status.kitHave,
                      need: item.ingredients.kitNeed,
                      ok: status.hasKit,
                    },
                  ];

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        handleItemPick(item);
                      }}
                      className={`group relative w-full min-h-[66px] px-2.5 py-1.5 rounded-[11px] bg-white border-2 ${
                        isTutorialItemTarget ? 'border-[#FACC15] ring-2 ring-[#FACC15]' : 'border-[#2A1407]'
                      } shadow-[inset_0_2px_0_#FFFFFF,0_3px_0_#160702] text-left flex items-center gap-2 transition-transform duration-150 cursor-pointer ${
                        isTutorialItemLocked
                          ? 'opacity-30 grayscale cursor-not-allowed'
                          : 'hover:-translate-y-0.5 active:translate-y-0.5'
                      }`}
                      title={`${item.name} · Pulsa para abrir el plano de forja`}
                    >
                      <ForgeCardFrame />
                      {isTutorialItemTarget && (
                        <span className="absolute -top-2 right-2 z-30 px-2 py-[1px] rounded-[4px] mat-terracotta bg-[#D46224] border-2 border-[#2A1004] text-white font-serif font-black text-[8px] uppercase tracking-wide shadow-[0_2px_0_#160702]">
                          Toca aquí
                        </span>
                      )}

                      {/* Casquillo de hierro forjado */}
                      <div className="relative z-10 w-[46px] h-[46px] rounded-[8px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                        <NormalizedItemIcon
                          src={item.icon}
                          alt={item.name}
                          boxClassName="w-[30px] h-[30px]"
                          imgClassName=""
                        />
                        <span className="absolute top-0.5 left-1 z-20 font-mono tabular-nums font-black text-[7.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702] leading-none">
                          Nv.{item.level}
                        </span>
                        {item.elementOrb && (
                          <img
                            src={item.elementOrb}
                            alt={item.element || ''}
                            referrerPolicy="no-referrer"
                            className="absolute top-0.5 right-0.5 z-20 w-2.5 h-2.5 object-contain"
                          />
                        )}
                        <div className="absolute bottom-0.5 inset-x-0 z-20">
                          <ForgeStarRow stars={item.stars} sizeClass="w-[7px] h-[7px]" />
                        </div>
                      </div>

                      {/* Datos del plano y materiales */}
                      <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
                        <div className="font-serif font-black text-[10px] text-[#281004] leading-tight truncate">
                          {item.name}
                        </div>

                        <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[8px] font-mono tabular-nums font-extrabold text-[#4C240C] leading-none">
                          {item.minAtk !== undefined && (
                            <span className="inline-flex items-center gap-0.5">
                              <Swords className="w-2.5 h-2.5 text-[#9A530B]" />
                              {item.minAtk === item.maxAtk
                                ? `ATQ +${item.minAtk}`
                                : `ATQ ${item.minAtk}-${item.maxAtk}`}
                            </span>
                          )}
                          {item.defense !== undefined && (
                            <span className="inline-flex items-center gap-0.5">
                              <Shield className="w-2.5 h-2.5 text-[#1D4ED8]" />
                              DEF +{item.defense}
                            </span>
                          )}
                          {item.hp !== undefined && (
                            <span className="inline-flex items-center gap-0.5">
                              <Heart className="w-2.5 h-2.5 text-[#B93829]" />
                              VIDA +{item.hp}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 pt-0.5">
                          {matEntries.map((mat) => (
                            <span
                              key={mat.key}
                              className={`inline-flex items-center gap-0.5 text-[8px] font-mono tabular-nums font-black leading-none ${
                                mat.ok ? 'text-[#166534]' : 'text-[#991B1B]'
                              }`}
                            >
                              <img
                                src={mat.icon}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-2.5 h-2.5 object-contain shrink-0"
                              />
                              <span>
                                {mat.have}/{mat.need}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Coste de oro + acción */}
                      <div className="relative z-10 flex flex-col items-end justify-center gap-1 shrink-0 pl-0.5">
                        <div className="flex items-center gap-0.5 font-mono tabular-nums font-black text-[9px]">
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt="Oro"
                            referrerPolicy="no-referrer"
                            className="w-2.5 h-2.5 object-contain"
                          />
                          <span className={status.hasGold ? 'text-[#2B1003]' : 'text-[#991B1B]'}>
                            {item.costGold.toLocaleString('en-US')}
                          </span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-[5px] border-2 font-serif font-black text-[8.5px] whitespace-nowrap ${
                            status.canForge
                              ? 'border-[#103824] mat-emerald bg-[#1D8A5A] text-white shadow-[0_2px_0_#103824]'
                              : 'border-[#2A1407] mat-brass bg-[#E5A93B] text-[#240F04] shadow-[0_2px_0_#241005]'
                          }`}
                        >
                          {status.canForge ? 'Forjar' : 'Ver'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </ForgeMaskedSlider>
        )}
      </div>

      {/* BOTÓN CIRCULAR FLOTANTE DE HITOS (ESQUINA SUPERIOR IZQUIERDA) */}
      <button
        type="button"
        onClick={() => {
          sound.playSFX('click');
          setShowMilestonesModal(true);
        }}
        title={isPotionShop ? 'Hitos de la Botica' : 'Hitos de la Forja'}
        aria-label={isPotionShop ? 'Hitos de la Botica' : 'Hitos de la Forja'}
        className="group absolute top-[2.5%] left-[3.2%] z-30 w-[50px] h-[50px] rounded-full mat-iron bg-[#3A3539] hover:bg-[#494348] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B646A,0_3px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform"
      >
        <Hammer className="w-5 h-5 text-[#FDE68A]" />
        {unclaimedMilestonesCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white font-mono tabular-nums font-black text-[10px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
            {unclaimedMilestonesCount}
          </span>
        )}
      </button>

      {/* ========================================================================= */}
      {/* 3. PERGAMINO DE FORJA Y YUNQUE (MODAL DE FABRICACIÓN)                     */}
      {/* ========================================================================= */}
      {craftModalItem &&
        portalTarget &&
        createPortal(
          (() => {
            const modalStatus = getItemForgeStatus(craftModalItem);
            const materialSlots = [
              {
                key: 'ingot',
                icon: craftModalItem.ingredients.ingotIcon,
                have: modalStatus.ingotHave,
                need: craftModalItem.ingredients.ingotNeed,
                ok: modalStatus.hasIngot,
              },
              {
                key: 'hilt',
                icon:
                  craftModalItem.ingredients.hiltIcon ||
                  '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
                have: modalStatus.hiltHave,
                need: craftModalItem.ingredients.hiltNeed,
                ok: modalStatus.hasHilt,
              },
              {
                key: 'kit',
                icon: craftModalItem.ingredients.kitIcon,
                have: modalStatus.kitHave,
                need: craftModalItem.ingredients.kitNeed,
                ok: modalStatus.hasKit,
              },
            ];

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Forjar ${craftModalItem.name}`}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    sound.playSFX('click');
                    setCraftModalItem(null);
                  }
                }}
                className={`${
                  isBodyPortal ? 'fixed' : 'absolute'
                } inset-0 z-[110] flex items-center justify-center bg-black/70 px-3 py-4 select-none`}
              >
                <div
                  className="relative w-full max-w-[366px] h-[min(84%,545px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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

                  {/* Sello de lacre rojo X en esquina superior derecha */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setCraftModalItem(null);
                    }}
                    title="Cerrar plano"
                    aria-label="Cerrar plano de forja"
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

                  {/* Contenido interior contenido dentro del pergamino */}
                  <div className="absolute inset-x-[9.8%] top-[12.8%] bottom-[13.2%] flex flex-col items-center justify-between gap-1.5 py-1 overflow-y-auto no-scrollbar">
                    {/* Título */}
                    <div className="flex flex-col items-center shrink-0 pt-0.5">
                      <h3 className="font-serif font-black text-[16px] tracking-tight text-[#4C240C] leading-none">
                        Yunque de Forja
                      </h3>
                      <svg
                        viewBox="0 0 110 10"
                        aria-hidden="true"
                        className="mt-1 w-24 h-2.5 text-[#8A6133]/80"
                        fill="currentColor"
                      >
                        <path d="M6 5h36l4-3 4 3h10l4-3 4 3h36v1H68l-4 3-4-3H50l-4 3-4-3H6V5z" />
                        <circle cx="55" cy="5" r="2" />
                      </svg>
                    </div>

                    {/* Pieza + nivel + estrellas + atributos */}
                    <div className="flex flex-col items-center text-center shrink-0 px-2">
                      <div className="relative w-[72px] h-[72px] rounded-[10px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E,0_3px_0_#160702] flex items-center justify-center p-2 overflow-hidden">
                        <NormalizedItemIcon
                          src={craftModalItem.icon}
                          alt={craftModalItem.name}
                          boxClassName="w-[44px] h-[44px]"
                          imgClassName=""
                        />
                        <span className="absolute top-1 left-1.5 font-mono tabular-nums font-black text-[9.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702] leading-none">
                          Nv.{craftModalItem.level}
                        </span>
                        {craftModalItem.elementOrb && (
                          <img
                            src={craftModalItem.elementOrb}
                            alt={craftModalItem.element || ''}
                            referrerPolicy="no-referrer"
                            className="absolute top-1 right-1 w-3.5 h-3.5 object-contain"
                          />
                        )}
                        <div className="absolute bottom-1 inset-x-0">
                          <ForgeStarRow stars={craftModalItem.stars} sizeClass="w-2.5 h-2.5" />
                        </div>
                      </div>

                      <h4 className="mt-1.5 font-serif font-black text-[15px] text-[#281004] leading-tight">
                        {craftModalItem.name}
                      </h4>
                      <p className="mt-0.5 text-[10.5px] font-bold text-[#6E3E1B] leading-none">
                        {craftModalItem.subCategory || craftModalItem.category}
                        {craftModalItem.element ? ` · ${craftModalItem.element}` : ''}
                      </p>
                    </div>

                    {/* Franja central con estadísticas */}
                    <div className="w-full px-3 py-1.5 rounded-[8px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10.5px] font-mono tabular-nums font-extrabold text-[#281004] shrink-0">
                      {craftModalItem.minAtk !== undefined && (
                        <span className="inline-flex items-center gap-1">
                          <Swords className="w-3 h-3 text-[#9A530B]" />
                          {craftModalItem.minAtk === craftModalItem.maxAtk
                            ? `ATQ +${craftModalItem.minAtk}`
                            : `ATQ ${craftModalItem.minAtk}-${craftModalItem.maxAtk}`}
                        </span>
                      )}
                      {craftModalItem.defense !== undefined && (
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3 h-3 text-[#1D4ED8]" />
                          DEF +{craftModalItem.defense}
                        </span>
                      )}
                      {craftModalItem.hp !== undefined && (
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3 h-3 text-[#B93829]" />
                          VIDA +{craftModalItem.hp}
                        </span>
                      )}
                    </div>

                    {/* 3 Materiales requeridos (pulsables para ver dónde conseguir) */}
                    <div className="w-full shrink-0 px-1">
                      <div className="grid grid-cols-3 gap-2">
                        {materialSlots.map((slot) => {
                          const matName = getMaterialDisplayName(slot.icon);
                          return (
                            <button
                              key={slot.key}
                              type="button"
                              onClick={() => {
                                if (forgeTutorialStep >= 0) return;
                                openItemSource({
                                  name: matName,
                                  icon: slot.icon,
                                  categoryHint: 'materials',
                                  ownedCountOverride: slot.have,
                                  onNavigate: () => setCraftModalItem(null),
                                });
                              }}
                              title={`${matName} (${slot.have}/${slot.need}) · Pulsa para ver dónde conseguirlo`}
                              aria-label={`Dónde conseguir ${matName}`}
                              className="group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded"
                            >
                              <div
                                className={`relative w-[54px] h-[54px] rounded-[9px] border-2 mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E,0_2px_0_#160702] flex items-center justify-center p-1.5 transition-transform group-hover:-translate-y-0.5 active:translate-y-0.5 ${
                                  slot.ok ? 'border-[#2A1407]' : 'border-[#B93829]'
                                }`}
                              >
                                <NormalizedItemIcon
                                  src={slot.icon}
                                  alt={matName}
                                  boxClassName="w-[34px] h-[34px]"
                                  imgClassName=""
                                />
                                {forgeTutorialStep < 0 && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -bottom-1 -right-1 z-20 w-4 h-4 rounded-full mat-emerald bg-[#1D8A5A] border border-[#103824] text-white flex items-center justify-center"
                                  >
                                    <Compass className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <span className="text-[8.5px] font-bold text-[#4C240C] leading-tight truncate max-w-[74px]">
                                {matName}
                              </span>
                              <span
                                className={`text-[10px] font-mono tabular-nums font-black leading-none ${
                                  slot.ok ? 'text-[#166534]' : 'text-[#991B1B]'
                                }`}
                              >
                                {slot.have}/{slot.need}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Coste en oro (pulsable) */}
                    <div className="flex flex-col items-center justify-center shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (forgeTutorialStep >= 0) return;
                          openItemSource({
                            id: 'currency_gold',
                            name: 'Monedas de Oro',
                            categoryHint: 'currency',
                            onNavigate: () => setCraftModalItem(null),
                          });
                        }}
                        title="Pulsa para ver dónde conseguir más Oro"
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-[6px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] hover:border-[#2A1407] active:scale-95 transition-transform cursor-pointer"
                      >
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-4 h-4 object-contain"
                        />
                        <span
                          className={`font-mono tabular-nums font-black text-[15.5px] leading-none ${
                            modalStatus.hasGold ? 'text-[#281004]' : 'text-[#991B1B]'
                          }`}
                        >
                          {craftModalItem.costGold.toLocaleString('en-US')}
                        </span>
                      </button>
                      {!modalStatus.hasGold && (
                        <span className="mt-1 text-[9px] font-extrabold text-[#991B1B] leading-none">
                          Oro insuficiente (tienes {gold.toLocaleString('en-US')})
                        </span>
                      )}
                    </div>

                    {/* Botón principal de confirmación ("Forjar") */}
                    <div className="w-full px-3 pt-0.5 shrink-0 flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (forgeTutorialStep >= 0 && !isForgeCraftStep) {
                            setToastMessage(workshopTutorialHint);
                            setTimeout(() => setToastMessage(null), 2200);
                            return;
                          }
                          handleFabricate(craftModalItem);
                        }}
                        className={`w-full h-[40px] rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] flex items-center justify-center gap-2 transition-transform cursor-pointer ${
                          modalStatus.canForge
                            ? 'active:translate-y-0.5'
                            : 'opacity-75 hover:opacity-95'
                        } ${isForgeCraftStep ? 'ring-2 ring-[#FACC15]' : ''}`}
                      >
                        <Hammer className="w-4 h-4 text-[#FEF08A]" />
                        <span className="font-serif font-black text-[14px] tracking-wide text-white [text-shadow:0_1.5px_0_#103824]">
                          Forjar
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          portalTarget
        )}

      {/* 4. MODAL DE HITOS DE LA FORJA */}
      <ForgeMilestonesModal
        isOpen={showMilestonesModal}
        onClose={() => setShowMilestonesModal(false)}
        stats={milestoneStats}
        claimedIds={claimedMilestones}
        onClaim={handleClaimMilestone}
        onClaimAll={handleClaimAllMilestones}
      />

      {/* 5. SUBMENÚ OCULTO DE MEJORA DE EQUIPO (ACCESIBLE DESDE FUERA DE LA FORJA) */}
      {!isPotionShop && isForgeUpgradeOpen && renderForgeUpgradeSubmenu()}
    </div>
  );
};
