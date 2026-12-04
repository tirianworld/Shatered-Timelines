import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChefHat,
  ChevronRight,
  Coins,
  Crown,
  Gem,
  Heart,
  MessageSquareText,
  Minus,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { getMaxedCurrenciesForReward, useGame, type ShelfItem } from '../context/GameContext';
import { GameHeader } from './GameHeader';
import { BlinkingHeroSprite } from './BlinkingHeroSprite';
import { DishIcon } from './DishIcon';
import { TavernModularBackdrop } from './TavernModularScene';
import { sound } from '../services/soundService';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import {
  getHeroEffectivePortrait,
  getHeroSkinDefinition,
  normalizeSkinHeroId,
} from '../data/heroSkins';
import { MONGRAAL_IDLE_SPRITE_URL } from '../data/mongraalCardArt';
import {
  AFFINITY_MILESTONES,
  MAX_DAILY_VN_TALKS,
  getActiveAffinityTier,
  getAffinityLevelInfo,
  getDishAffinityPoints,
  getHeroAffinityProgress,
  getHeroDialogues,
  getHeroFavoriteFood,
  getHeroVnConversations,
  getRemainingDailyTalks,
  isFavoriteDishForHero,
  type AffinityMilestoneReward,
  type HeroAffinityMap,
  type HeroVnChoice,
  type HeroVnConversation,
} from '../data/heroAffinityData';
import { getHeroBondWeapon, type HeroBondWeaponSpec } from '../data/heroBondWeapons';
import heroDescBorroco from '../assets/images/hero_desc_borroco.webp';
import heroDescGromock from '../assets/images/hero_desc_gromock.webp';
import heroDescWidow from '../assets/images/hero_desc_widow.webp';
import heroDescSven from '../assets/images/hero_desc_sven.webp';
import heroDescOnan from '../assets/images/hero_desc_onan.webp';
import heroDescKurogame from '../assets/images/hero_desc_kurogame.webp';
import heroDescKaladin from '../assets/images/hero_desc_kaladin.webp';
import heroDescAlmaFellas from '../assets/images/hero_desc_alma_fellas.webp';
import heroDescWhisky from '../assets/images/hero_desc_whisky.webp';
import heroDescStariax from '../assets/images/hero_desc_stariax.webp';

const A = '/assets/heropage';

export const HERO_FULL_ART_MAP: Record<string, string> = {
  arlem_diaz: '/assets/combat/arlem_idle.webp',
  kairon: `${A}/arte_kairon.webp`,
  el_baron: `${A}/arte_el_baron.webp`,
  pepe_loux: `${A}/arte_pepe_loux.webp`,
  prometeo: `${A}/arte_prometeo.webp`,
  roxanne: `${A}/arte_roxanne.webp`,
  ragnavaldr: `${A}/arte_ragnavaldr.webp`,
  smurph_draco: `${A}/arte_smurph_draco.webp`,
  magordito: `${A}/arte_magordito.webp`,
  edacorn: `${A}/arte_edacorn.webp`,
  midas_nina: `${A}/arte_midas_nina.webp`,
  stariax: heroDescStariax,
  perseo: `${A}/arte_perseo.webp`,
  mongraal: MONGRAAL_IDLE_SPRITE_URL,
  aeliana: `${A}/arte_aeliana.webp`,
  arthorius: `${A}/arte_arthorius.webp`,
  raxxar: '/assets/aistudio/raxxar_brazos_cruzados_bfeb054c.webp',
  barled: '/assets/combat/barled_idle.webp',
  chispo_deez: '/assets/combat/chispo_idle.webp',
  giovani: '/assets/combat/giovani_idle.webp',
  borroco: heroDescBorroco,
  gromock: heroDescGromock,
  widow: heroDescWidow,
  sven: heroDescSven,
  onan: heroDescOnan,
  kurogame: heroDescKurogame,
  kaladin: heroDescKaladin,
  alma_fellas: heroDescAlmaFellas,
  whisky: heroDescWhisky,
  lymeir: `${A}/arte_lymeir.webp`,
};

const RARITY_BADGE: Record<string, string> = {
  UR: '/assets/ui/grade_badge_ur.webp',
  SSR: '/assets/ui/grade_badge_ssr.webp',
  SR: '/assets/ui/grade_badge_sr.webp',
  R: '/assets/ui/grade_badge_r.webp',
};

const isPotionLike = (item: Pick<ShelfItem, 'id' | 'name' | 'icon'>): boolean => {
  const l = `${item.id} ${item.name}`.toLowerCase();
  if ((item.icon || '').includes('#potion=')) return true;
  return /poci[oó]n|elixir|encantamiento|runa|sello|glifo|aceite|ung[uü]ento|b[aá]lsamo|veneno|toxina|ponzo[nñ]a|esencia|tintura|brebaje|infusi[oó]n|t[oó]nico/.test(
    l
  );
};

/** Calcula el porcentaje visual (0..100%) en la barra vertical de 5 segmentos del bloque activo (LV.1-5 o LV.6-10). */
const computeVerticalGaugePct = (
  points: number,
  milestones: AffinityMilestoneReward[],
  tierStartPoints: number
): number => {
  const safe = Math.max(tierStartPoints, points);
  const thresholds = [tierStartPoints, ...milestones.map((m) => m.requiredPoints)];
  const segments = milestones.length;
  const maxPts = thresholds[segments];
  if (safe >= maxPts) return 100;

  for (let i = 0; i < segments; i += 1) {
    const lo = thresholds[i];
    const hi = thresholds[i + 1];
    if (safe <= hi) {
      const frac = (safe - lo) / Math.max(1, hi - lo);
      return ((i + frac) / segments) * 100;
    }
  }
  return 100;
};

const formatMilestoneSummary = (
  m: AffinityMilestoneReward,
  bondTitle: string,
  bondWeapon?: HeroBondWeaponSpec
): string => {
  const parts: string[] = [];
  if (m.astralShards) parts.push(`+${m.astralShards} Frag. Astrales`);
  if (m.summonCrystals) parts.push(`+${m.summonCrystals} Cristales`);
  if (m.gold) parts.push(`+${m.gold.toLocaleString('es-ES')} Oro`);
  if (m.tieflingTickets) parts.push(`+${m.tieflingTickets} Ticket Tiefling`);
  if (m.bondRelic && bondWeapon) {
    parts.push(`Arma UR "${bondWeapon.name}"`);
  } else if (m.bondRelic) {
    parts.push(`Reliquia de Vínculo UR "${bondTitle}"`);
  } else if (m.badgeTitle) {
    parts.push(`Título "${bondTitle}"`);
  }
  return parts.join(' · ');
};

interface HeroAffinityModalProps {
  heroId: string;
  availableHeroIds?: string[];
  onSelectHero?: (heroId: string) => void;
  affinityMap: HeroAffinityMap;
  onAddAffinity: (heroId: string, points: number) => void;
  onCompleteVnTalk: (heroId: string, points: number, talkIndex: number) => void;
  onClaimMilestone: (heroId: string, milestone: AffinityMilestoneReward) => boolean | void;
  onGoCook: (recipeKey: string) => void;
  onClose: () => void;
}

export const HeroAffinityModal: React.FC<HeroAffinityModalProps> = ({
  heroId,
  affinityMap,
  onAddAffinity,
  onCompleteVnTalk,
  onClaimMilestone,
  onGoCook,
  onClose,
}) => {
  const {
    gold,
    summonCrystals,
    astralShards,
    tieflingTickets,
    heroes,
    shelfInventory,
    removeShelfItem,
    equippedSkins,
  } = useGame();
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      setScale(Math.min(window.innerWidth / 407, window.innerHeight / 792));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Cantidades asignadas de cada plato antes de pulsar "Aplicar"
  const [queued, setQueued] = useState<Record<string, number>>({});
  const queuedRef = useRef<Record<string, number>>(queued);
  queuedRef.current = queued;

  const pressRef = useRef<{
    dishId: string;
    direction: 1 | -1;
    x: number;
    y: number;
    timer: number | null;
    ticks: number;
    moved: boolean;
  } | null>(null);

  const trayRef = useRef<HTMLDivElement | null>(null);
  const trayDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    dragged: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    dragged: false,
  });
  const suppressTrayClickRef = useRef(false);
  const [isTrayDragging, setIsTrayDragging] = useState(false);

  const [inspectedLevel, setInspectedLevel] = useState<number | null>(null);
  // Estado de Novela Visual (Diálogos con opciones que suben Bond)
  const [isVnOpen, setIsVnOpen] = useState(false);
  const [vnIndex, setVnIndex] = useState(0);
  const [shuffledChoices, setShuffledChoices] = useState<HeroVnChoice[]>([]);
  const [chosenOption, setChosenOption] = useState<HeroVnChoice | null>(null);
  const [vnAwardedPoints, setVnAwardedPoints] = useState<number | null>(null);
  const [vnBurstKey, setVnBurstKey] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [reactionBanner, setReactionBanner] = useState<{
    text: string;
    pointsText?: string;
    isFavorite: boolean;
  } | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const bannerTimerRef = useRef<number | null>(null);

  const hero = useMemo(() => heroes.find((h) => h.id === heroId) ?? null, [heroes, heroId]);
  const ownedHeroIds = useMemo(() => new Set(heroes.map((h) => h.id)), [heroes]);
  const favoriteFood = useMemo(() => getHeroFavoriteFood(heroId), [heroId]);
  const bondWeapon = useMemo(
    () => getHeroBondWeapon(heroId, hero?.name),
    [heroId, hero?.name]
  );
  const progress = useMemo(
    () => getHeroAffinityProgress(affinityMap, heroId),
    [affinityMap, heroId]
  );
  const levelInfo = useMemo(() => getAffinityLevelInfo(progress.points), [progress.points]);
  const activeTier = useMemo(() => getActiveAffinityTier(progress), [progress]);
  const maxPoints = activeTier.tierEndPoints;
  const remainingDailyTalks = useMemo(() => getRemainingDailyTalks(progress), [progress]);

  const dialogueLines = useMemo(() => {
    if (!hero) return [];
    return getHeroDialogues(hero, ownedHeroIds, levelInfo.level);
  }, [hero, ownedHeroIds, levelInfo.level]);

  const vnConversations: HeroVnConversation[] = useMemo(() => {
    if (!hero) return [];
    return getHeroVnConversations(hero);
  }, [hero]);

  const activeVn: HeroVnConversation | null =
    vnConversations.length > 0 ? vnConversations[vnIndex % vnConversations.length] : null;

  const activeVnText = chosenOption ? chosenOption.reply : activeVn?.prompt ?? '';

  // Efecto máquina de escribir estilo Novela Visual
  useEffect(() => {
    if (!isVnOpen || !activeVnText) return;
    setTypedChars(0);
    const fullLen = activeVnText.length;
    const timer = window.setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= fullLen) {
          window.clearInterval(timer);
          return fullLen;
        }
        return prev + 2;
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [isVnOpen, activeVnText]);

  const rawHeroArt = (() => {
    if (!hero) return '';
    const canonicalId = normalizeSkinHeroId(hero.id);
    const skinId = equippedSkins[canonicalId];
    if (skinId && skinId !== 'clasico') {
      const skin = getHeroSkinDefinition(canonicalId, skinId);
      if (skin && skin.id !== 'clasico') {
        return skin.art || skin.combat?.idle || getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins);
      }
    }
    return HERO_FULL_ART_MAP[hero.id] || getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins);
  })();
  const cleanedHeroArt = useCleanTrimmedSprite(rawHeroArt);

  // Platos cocinados del inventario (favorito primero)
  const cookedDishes = useMemo(() => {
    const list = shelfInventory.filter(
      (item) => item.category === 'food' && item.count > 0 && !isPotionLike(item)
    );
    return [...list].sort((a, b) => {
      const aFav = isFavoriteDishForHero(heroId, a) ? 1 : 0;
      const bFav = isFavoriteDishForHero(heroId, b) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      return b.count - a.count;
    });
  }, [shelfInventory, heroId]);

  const ownedFavoriteDish = useMemo(
    () => cookedDishes.find((d) => isFavoriteDishForHero(heroId, d)) ?? null,
    [cookedDishes, heroId]
  );

  // Slots del estante inferior (siempre el plato favorito en el slot 1 + el resto de platos cocinados, mínimo 4 casillas como la referencia)
  const traySlots = useMemo(() => {
    const slots: Array<
      | { kind: 'dish'; dish: ShelfItem; isFavorite: boolean }
      | { kind: 'missing_favorite' }
      | { kind: 'empty'; idx: number }
    > = [];

    if (ownedFavoriteDish) {
      slots.push({ kind: 'dish', dish: ownedFavoriteDish, isFavorite: true });
    } else {
      slots.push({ kind: 'missing_favorite' });
    }

    for (const d of cookedDishes) {
      if (ownedFavoriteDish && d.id === ownedFavoriteDish.id) continue;
      slots.push({ kind: 'dish', dish: d, isFavorite: false });
    }

    while (slots.length < 4) {
      slots.push({ kind: 'empty', idx: slots.length });
    }
    return slots;
  }, [cookedDishes, ownedFavoriteDish]);

  const cookedDishesRef = useRef<ShelfItem[]>(cookedDishes);
  cookedDishesRef.current = cookedDishes;

  const stopDishPress = () => {
    const press = pressRef.current;
    if (press && press.timer !== null) window.clearTimeout(press.timer);
    pressRef.current = null;
  };

  useEffect(() => {
    stopDishPress();
    setQueued({});
    setInspectedLevel(null);
    setReactionBanner(null);
    setIsVnOpen(false);
    setChosenOption(null);
    setVnAwardedPoints(null);
  }, [heroId]);

  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  useEffect(() => {
    const onWinPointerMove = (e: PointerEvent) => {
      const d = trayDragRef.current;
      const el = trayRef.current;
      if (!d.active || d.pointerId !== e.pointerId || !el) return;
      if (pressRef.current && pressRef.current.ticks > 0) return;
      const dx = (e.clientX - d.startX) / Math.max(0.25, scaleRef.current);
      if (!d.dragged && Math.abs(dx) > 4) {
        d.dragged = true;
        suppressTrayClickRef.current = true;
        stopDishPress();
        setIsTrayDragging(true);
      }
      if (d.dragged) {
        e.preventDefault();
        el.scrollLeft = d.startScrollLeft - dx;
      }
    };

    const onWinPointerEnd = (e: PointerEvent) => {
      stopDishPress();
      const d = trayDragRef.current;
      if (!d.active || (e.pointerId !== undefined && d.pointerId !== e.pointerId)) return;
      d.active = false;
      setIsTrayDragging(false);
      if (d.dragged) {
        window.setTimeout(() => {
          suppressTrayClickRef.current = false;
        }, 80);
      }
    };

    const onWinBlur = () => {
      stopDishPress();
      trayDragRef.current.active = false;
      setIsTrayDragging(false);
    };

    window.addEventListener('pointermove', onWinPointerMove, { passive: false });
    window.addEventListener('pointerup', onWinPointerEnd);
    window.addEventListener('pointercancel', onWinPointerEnd);
    window.addEventListener('blur', onWinBlur);
    return () => {
      stopDishPress();
      window.removeEventListener('pointermove', onWinPointerMove);
      window.removeEventListener('pointerup', onWinPointerEnd);
      window.removeEventListener('pointercancel', onWinPointerEnd);
      window.removeEventListener('blur', onWinBlur);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        if (isVnOpen) setIsVnOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, [onClose, isVnOpen]);

  if (!hero) return null;

  // Cálculo de puntos en cola
  const queuedSummary = Object.entries(queued).reduce(
    (acc, [dishId, qty]) => {
      if (qty <= 0) return acc;
      const dish = cookedDishes.find((d) => d.id === dishId);
      if (!dish) return acc;
      const { points, isFavorite } = getDishAffinityPoints(hero.id, dish);
      acc.totalCount += qty;
      acc.totalPoints += points * qty;
      if (isFavorite) acc.hasFavorite = true;
      return acc;
    },
    { totalCount: 0, totalPoints: 0, hasFavorite: false }
  );

  const currentPts = progress.points;
  const projectedPts = currentPts + queuedSummary.totalPoints;
  const currentGaugePct = computeVerticalGaugePct(
    currentPts,
    activeTier.milestones,
    activeTier.tierStartPoints
  );
  const projectedGaugePct = computeVerticalGaugePct(
    projectedPts,
    activeTier.milestones,
    activeTier.tierStartPoints
  );

  const stepDishById = (
    dishId: string,
    delta: 1 | -1,
    cascadeNext = false
  ): boolean => {
    const list = cookedDishesRef.current;
    const startIdx = list.findIndex((d) => d.id === dishId);
    if (startIdx < 0) return false;
    const current = queuedRef.current;

    const endIdx = cascadeNext && delta === 1 ? list.length - 1 : startIdx;
    for (let i = startIdx; i <= endIdx; i += 1) {
      const dish = list[i];
      const curQty = current[dish.id] ?? 0;
      const nextQty = Math.max(0, Math.min(dish.count, curQty + delta));
      if (nextQty !== curQty) {
        const copy = { ...current };
        if (nextQty <= 0) delete copy[dish.id];
        else copy[dish.id] = nextQty;
        queuedRef.current = copy;
        setQueued(copy);
        return true;
      }
    }
    return false;
  };

  const dishPressTick = (press: {
    dishId: string;
    direction: 1 | -1;
    x: number;
    y: number;
    timer: number | null;
    ticks: number;
    moved: boolean;
  }) => {
    if (pressRef.current !== press || press.moved) return;
    press.timer = null;
    if (!stepDishById(press.dishId, press.direction, press.direction === 1)) return;
    sound.playSFX('click');
    press.ticks += 1;
    press.timer = window.setTimeout(
      () => dishPressTick(press),
      Math.max(45, 150 - press.ticks * 9)
    );
  };

  const beginDishPress = (
    e: React.PointerEvent,
    dishId: string,
    direction: 1 | -1
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopDishPress();
    const press = {
      dishId,
      direction,
      x: e.clientX,
      y: e.clientY,
      timer: null as number | null,
      ticks: 0,
      moved: false,
    };
    pressRef.current = press;
    press.timer = window.setTimeout(() => dishPressTick(press), 300);
  };

  const moveDishPress = (e: React.PointerEvent) => {
    const press = pressRef.current;
    if (!press) return;
    if (Math.abs(e.clientX - press.x) > 10 || Math.abs(e.clientY - press.y) > 10) {
      press.moved = true;
      stopDishPress();
    }
  };

  const endDishPress = (e: React.PointerEvent) => {
    const press = pressRef.current;
    if (!press) return;
    const isQuickTap = !press.moved && press.ticks === 0 && !suppressTrayClickRef.current;
    stopDishPress();
    if (isQuickTap && e.type === 'pointerup') {
      if (stepDishById(press.dishId, press.direction)) {
        sound.playSFX('click');
      } else {
        sound.playSFX('hurt');
      }
    }
  };

  const handleTrayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = trayRef.current;
    if (!el) return;
    if (e.pointerType === 'mouse') {
      e.preventDefault();
    }
    suppressTrayClickRef.current = false;
    trayDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      dragged: false,
    };
  };

  const handleTrayWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = trayRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    stopDishPress();
    el.scrollLeft += delta;
  };

  const handleApplyQueued = () => {
    if (queuedSummary.totalCount <= 0) return;

    let actuallyAddedPts = 0;
    let usedFavorite = false;

    for (const [dishId, qty] of Object.entries(queued)) {
      if (qty <= 0) continue;
      const dish = cookedDishes.find((d) => d.id === dishId);
      if (!dish) continue;
      const toConsume = Math.min(qty, dish.count);
      if (toConsume <= 0) continue;
      const ok = removeShelfItem(dish.id, toConsume);
      if (!ok) continue;
      const { points, isFavorite } = getDishAffinityPoints(hero.id, dish);
      actuallyAddedPts += points * toConsume;
      if (isFavorite) usedFavorite = true;
    }

    if (actuallyAddedPts <= 0) return;

    onAddAffinity(hero.id, actuallyAddedPts);
    sound.playSFX(usedFavorite ? 'powerup' : 'coin');
    setQueued({});
    setBurstKey((k) => k + 1);
    setReactionBanner({
      text: usedFavorite ? favoriteFood.favoriteReaction : favoriteFood.normalReaction,
      pointsText: usedFavorite
        ? `+${actuallyAddedPts.toLocaleString('es-ES')} ♥ ¡FAVORITA!`
        : `+${actuallyAddedPts.toLocaleString('es-ES')} ♥`,
      isFavorite: usedFavorite,
    });
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setReactionBanner(null);
    }, 3200);
  };

  /** Al tocar al héroe directamente (estilo My Room de Fate), dice una línea desbloqueada priorizando su nivel de vínculo más alto. */
  const handleTapHeroSpeak = () => {
    const unlocked = dialogueLines.filter((d) => d.unlocked);
    if (unlocked.length === 0) return;
    sound.playSFX('click');
    const highestBond = unlocked
      .filter((d) => d.category === 'vinculo')
      .sort((a, b) => (b.requiredBondLevel ?? 0) - (a.requiredBondLevel ?? 0))[0];
    const pool = highestBond ? [highestBond, ...unlocked] : unlocked;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setReactionBanner({
      text: picked.text,
      isFavorite: false,
    });
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setReactionBanner(null);
    }, 3600);
  };

  const startVnScenario = (nextIdx: number) => {
    if (vnConversations.length === 0) return;
    const wrapped = ((nextIdx % vnConversations.length) + vnConversations.length) % vnConversations.length;
    const conv = vnConversations[wrapped];
    const copy = [...conv.choices];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setVnIndex(wrapped);
    setShuffledChoices(copy);
    setChosenOption(null);
    setVnAwardedPoints(null);
    setTypedChars(0);
  };

  const handleOpenDialogues = () => {
    sound.playSFX('click');
    const nextIdx =
      progress.lastTalkIndex !== undefined ? progress.lastTalkIndex + 1 : 0;
    startVnScenario(nextIdx);
    setIsVnOpen(true);
  };

  const handleSelectVnChoice = (choice: HeroVnChoice) => {
    if (chosenOption) return;
    setChosenOption(choice);
    setTypedChars(0);

    const canEarnPoints = remainingDailyTalks > 0;
    const gained = canEarnPoints ? choice.bondGain : 0;
    setVnAwardedPoints(gained);

    if (canEarnPoints) {
      onCompleteVnTalk(hero.id, gained, vnIndex);
    }

    if (choice.quality === 'best') {
      sound.playSFX('powerup');
      setVnBurstKey((k) => k + 1);
    } else if (choice.quality === 'good') {
      sound.playSFX('coin');
      setVnBurstKey((k) => k + 1);
    } else {
      sound.playSFX('hurt');
    }
  };

  // Orden visual de arriba (LV.5 o LV.10) hacia abajo (LV.1 o LV.6) igual que 7DS Grand Cross
  const reversedMilestones = [...activeTier.milestones].reverse();
  const inspectedMilestone =
    inspectedLevel !== null
      ? AFFINITY_MILESTONES.find((m) => m.level === inspectedLevel) ?? null
      : null;

  const renderRewardIcon = (m: AffinityMilestoneReward) => {
    if (m.bondRelic || m.badgeTitle) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
          <img
            src={bondWeapon.icon}
            alt={bondWeapon.name}
            draggable={false}
            className="w-[32px] h-[32px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
            style={
              bondWeapon.isDragonBone && !bondWeapon.icon.includes('hueso_dragon')
                ? { filter: 'sepia(0.35) brightness(1.15) contrast(1.08) drop-shadow(0 0 4px rgba(245,230,196,0.85))' }
                : undefined
            }
          />
          <span className="absolute bottom-0.5 right-0.5 rounded bg-[#140A05]/90 px-1 text-[7px] font-black text-[#FEF08A] leading-tight">
            UR
          </span>
        </div>
      );
    }
    if (m.tieflingTickets) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
          <img
            src="/assets/items/TIEFLING.webp"
            alt="Ticket Tiefling"
            draggable={false}
            className="w-[30px] h-[30px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="absolute bottom-0.5 right-0.5 rounded bg-[#140A05]/90 px-1 text-[7px] font-black text-[#FEF08A] leading-tight">
            x{m.tieflingTickets}
          </span>
        </div>
      );
    }
    if (m.summonCrystals) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
          <img
            src="/assets/items/gema_del_recuerdo.webp"
            alt="Cristales del Recuerdo"
            draggable={false}
            className="w-[30px] h-[30px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="absolute bottom-0.5 right-0.5 rounded bg-[#140A05]/90 px-1 text-[7px] font-black text-[#E0F2FE] leading-tight">
            x{m.summonCrystals}
          </span>
        </div>
      );
    }
    if (m.astralShards) {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
          <img
            src="/assets/items/fragmento_astral.webp"
            alt="Fragmentos Astrales"
            draggable={false}
            className="w-[30px] h-[30px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="absolute bottom-0.5 right-0.5 rounded bg-[#140A05]/90 px-1 text-[7px] font-black text-[#F3E8FF] leading-tight">
            x{m.astralShards}
          </span>
        </div>
      );
    }
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-0.5">
        <img
          src="/assets/items/moneda_de_moonhaven.webp"
          alt="Monedas de Oro"
          draggable={false}
          className="w-[30px] h-[30px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
        />
        {m.gold ? (
          <span className="absolute bottom-0.5 right-0.5 rounded bg-[#140A05]/90 px-1 text-[7px] font-black text-[#FEF08A] leading-tight">
            {Math.round(m.gold / 1000)}k
          </span>
        ) : null}
      </div>
    );
  };

  const pillBottomPct = Math.min(94, Math.max(8, projectedGaugePct));

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Afinidad con ${hero.name}`}
      style={{
        width: 407,
        height: 792,
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
      }}
      className="relative flex flex-col bg-[#1c0803] shadow-2xl overflow-hidden shrink-0 select-none"
    >
      <style>{`
        @keyframes bondHeartFloat {
          0% { opacity: 0; transform: translate(-50%, 8px) scale(0.8); }
          18% { opacity: 1; transform: translate(-50%, -4px) scale(1.06); }
          82% { opacity: 1; transform: translate(-50%, -24px) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -38px) scale(0.92); }
        }
        @keyframes bondHeroBreath {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2px) scaleY(1.007); }
        }
        @keyframes bondVoiceBar {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
        @keyframes vnChoiceEnter {
          0% { opacity: 0; transform: translateY(10px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* Barra superior del juego (si está abierta la conversación, volver cierra la conversación) */}
      <GameHeader
        onBack={() => {
          if (isVnOpen) {
            setIsVnOpen(false);
          } else {
            onClose();
          }
        }}
      />

      {/* Página completa de pergamino estilo 7DS Bond */}
      <div
        className="relative flex-1 min-h-0 flex flex-col justify-between overflow-hidden text-[#2B1003]"
        style={{
          background:
            'radial-gradient(ellipse 95% 80% at 52% 40%, #F7EAD0 0%, #EAD6B2 58%, #D6BC92 100%)',
        }}
      >
        {/* Marco interior caligráfico sutil del pergamino */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-[6px] border border-[#9E7748]/35 z-0"
        />

        {/* ================================================================= */}
        {/* CABECERA: Rareza izquierda + Alianza & Nombre + Diálogos derecha  */}
        {/* ================================================================= */}
        <div className="relative z-10 shrink-0 pt-3 pb-1 px-4 flex items-center justify-center">
          {RARITY_BADGE[hero.rarity] && (
            <img
              src={RARITY_BADGE[hero.rarity]}
              alt={hero.rarity}
              className="absolute left-3.5 top-2.5 h-10 w-auto object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.35)]"
            />
          )}

          <div className="text-center px-16">
            <p className="font-serif font-bold text-[12px] leading-tight text-[#6E492A]">
              [{hero.alliance}]
            </p>
            <h2 className="font-serif font-black text-[20px] leading-tight text-[#2B1508] tracking-tight">
              {hero.name}
            </h2>
          </div>

          {/* Botón redondo de Diálogos (solo icono, estilo papel con remaches) */}
          <button
            type="button"
            onClick={handleOpenDialogues}
            aria-label={`Conversar con ${hero.name} (${remainingDailyTalks}/${MAX_DAILY_VN_TALKS} hoy)`}
            title={`Conversar con ${hero.name} (${remainingDailyTalks}/${MAX_DAILY_VN_TALKS} hoy)`}
            className="absolute right-3.5 top-2.5 w-[42px] h-[42px] rounded-full border-2 border-[#2A1407] bg-[#FFFAF0] hover:bg-white text-[#240F04] shadow-[inset_0_1.5px_0_#FFFFFF,0_2.5px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-all"
          >
            {/* 4 remaches metálicos de latón en los puntos cardinales */}
            <span aria-hidden="true" className="pointer-events-none absolute top-[2px] left-1/2 -translate-x-1/2 w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] left-1/2 -translate-x-1/2 w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
            <span aria-hidden="true" className="pointer-events-none absolute left-[2px] top-1/2 -translate-y-1/2 w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
            <span aria-hidden="true" className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />

            <MessageSquareText className="relative z-10 w-[19px] h-[19px] text-[#3B1805] stroke-[2.2]" />
          </button>
        </div>

        {/* ================================================================= */}
        {/* CUERPO PRINCIPAL: Izquierda (Barra vertical + 5 premios)          */}
        {/*                   Derecha (Héroe cuerpo completo con parpadeo)    */}
        {/* ================================================================= */}
        <div className="relative z-10 flex-1 min-h-0 flex items-stretch px-3 pb-1">
          {/* COLUMNA IZQUIERDA: Caption + 5 Recompensas + Barra Vertical Dorada */}
          <div className="relative w-[174px] shrink-0 flex flex-col justify-center">
            {/* Texto superior sobre la barra */}
            <p className="text-center font-serif font-bold text-[9.5px] leading-snug text-[#5C3A1E] px-1 mb-2.5">
              {levelInfo.isMax
                ? '¡Has alcanzado el nivel de afinidad máximo!'
                : '¡Ofrece su comida favorita para subir la afinidad ×3!'}
            </p>

            {/* Contenedor de las 5 recompensas + barra vertical */}
            <div className="relative flex items-stretch gap-2.5 h-[338px] pl-1">
              {/* 5 Cuadros de Recompensa (LV.5 arriba -> LV.1 abajo) */}
              <div className="flex flex-col justify-between py-[6px] w-[48px] shrink-0 z-10">
                {reversedMilestones.map((m) => {
                  const unlocked = progress.points >= m.requiredPoints;
                  const claimed = progress.claimedLevels.includes(m.level);
                  const canClaim = unlocked && !claimed;

                  return (
                    <button
                      key={m.level}
                      type="button"
                      onClick={() => {
                        if (canClaim) {
                          const maxed = getMaxedCurrenciesForReward(
                            { gold, summonCrystals, astralShards, tieflingTickets },
                            {
                              gold: m.gold,
                              summonCrystals: m.summonCrystals,
                              astralShards: m.astralShards,
                              tieflingTickets: m.tieflingTickets,
                            }
                          );
                          if (maxed.length > 0) {
                            sound.playSFX('hurt');
                            setReactionBanner({
                              text: `Ya tienes el máximo de ${maxed.join(' y ')} (99.999.999). Gasta antes de reclamar.`,
                              isFavorite: false,
                            });
                            if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
                            bannerTimerRef.current = window.setTimeout(() => {
                              setReactionBanner(null);
                            }, 3400);
                            return;
                          }
                          const ok = onClaimMilestone(hero.id, m);
                          if (ok !== false) {
                            sound.playSFX('powerup');
                            setInspectedLevel(null);
                          }
                        } else {
                          sound.playSFX('click');
                          setInspectedLevel((prev) => (prev === m.level ? null : m.level));
                        }
                      }}
                      title={`Nv.${m.level}: ${formatMilestoneSummary(m, favoriteFood.bondTitle)}`}
                      className={`relative w-[46px] h-[46px] rounded-[6px] border-2 flex items-center justify-center overflow-hidden transition-transform active:scale-95 cursor-pointer shadow-[0_2px_5px_rgba(0,0,0,0.38)] ${
                        canClaim
                          ? 'border-[#FDE047] bg-gradient-to-b from-[#92400E] to-[#451A03] ring-2 ring-[#F59E0B]/70 animate-pulse'
                          : claimed
                          ? 'border-[#5C4428] bg-[#2D1A0E]'
                          : 'border-[#7C5A34] bg-gradient-to-b from-[#4B2C16] to-[#291509]'
                      }`}
                    >
                      <div className={claimed ? 'opacity-45' : 'opacity-100'}>
                        {renderRewardIcon(m)}
                      </div>

                      {/* Sello "Adquirido" estilo 7DS cuando ya se reclamó */}
                      {claimed && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                          <span className="px-1 py-[1px] rounded-full border border-[#E5A93B] bg-[#1C0E06]/90 text-[7px] font-serif font-black text-[#FDE68A] -rotate-12 tracking-tight">
                            Adquirido
                          </span>
                        </div>
                      )}

                      {/* Indicador de reclamar */}
                      {canClaim && (
                        <span className="absolute bottom-0 inset-x-0 bg-[#16A34A] text-[6.5px] font-black uppercase text-white text-center leading-tight py-[1px]">
                          Reclamar
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Barra Vertical Rosada de Afinidad con Corazón abajo + Marcas LV.1..LV.5 */}
              <div className="relative flex-1 flex items-stretch">
                {/* Tubo de progreso */}
                <div className="relative w-[22px] my-[10px] rounded-full border-2 border-[#C86484] bg-[#4A2030] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65),0_2px_5px_rgba(0,0,0,0.35)] overflow-hidden">
                  {/* Proyección en cola (si hay platos seleccionados) */}
                  {queuedSummary.totalPoints > 0 && (
                    <div
                      className="absolute bottom-0 inset-x-0 transition-all duration-300"
                      style={{
                        height: `${projectedGaugePct}%`,
                        background:
                          'linear-gradient(180deg, #FCE7F3 0%, #F9A8D4 100%)',
                        opacity: 0.78,
                      }}
                    />
                  )}

                  {/* Relleno rosado de afinidad */}
                  <div
                    className="absolute bottom-0 inset-x-0 transition-all duration-500 ease-out"
                    style={{
                      height: `${currentGaugePct}%`,
                      background:
                        'linear-gradient(180deg, #F9A8D4 0%, #EC4899 45%, #BE185D 100%)',
                    }}
                  />

                  {/* Líneas divisorias de los 5 niveles */}
                  {[20, 40, 60, 80].map((pct) => (
                    <span
                      key={pct}
                      aria-hidden="true"
                      style={{ bottom: `${pct}%` }}
                      className="pointer-events-none absolute inset-x-0 h-[1.5px] bg-[#FCE7F3]/65"
                    />
                  ))}
                </div>

                {/* Corazón rosado de afinidad en la base del tubo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[-5px] bottom-[-2px] w-[32px] h-[32px] rounded-full border-2 border-[#831843] bg-gradient-to-b from-[#FBCFE8] via-[#EC4899] to-[#9D174D] shadow-[0_3px_6px_rgba(0,0,0,0.45)] flex items-center justify-center z-20"
                >
                  <Heart className="w-4 h-4 fill-[#FFF1F2] text-[#831843]" />
                </div>

                {/* Etiquetas LV.5 .. LV.1 a la derecha de la barra */}
                <div className="relative flex-1 my-[10px] pl-2">
                  {reversedMilestones.map((m, idx) => {
                    // Posición de la marca superior de cada segmento: 100%, 80%, 60%, 40%, 20%
                    const topPct = idx * 20;
                    const reached = progress.points >= m.requiredPoints;
                    return (
                      <span
                        key={m.level}
                        style={{ top: `${topPct}%` }}
                        className={`absolute left-1.5 -translate-y-1/2 font-serif font-black text-[9.5px] tracking-tight ${
                          reached ? 'text-[#BE185D]' : 'text-[#6E4F35]'
                        }`}
                      >
                        LV.{m.level}
                      </span>
                    );
                  })}

                  {/* Píldora flotante oscura con puntos actuales (ej. 6100/10000) */}
                  <div
                    style={{ bottom: `${pillBottomPct}%` }}
                    className="absolute left-[34px] translate-y-1/2 z-30 px-2.5 py-[3px] rounded-full bg-[#3A271C]/95 border border-[#C69C62] shadow-[0_2px_6px_rgba(0,0,0,0.45)] whitespace-nowrap transition-all duration-300"
                  >
                    <span className="font-sans font-black text-[10px] text-[#FEF3C7]">
                      {queuedSummary.totalPoints > 0 ? (
                        <>
                          <span className="text-[#86EFAC]">
                            {projectedPts.toLocaleString('es-ES')}
                          </span>
                          <span className="text-[#D6BC92]">
                            /{maxPoints.toLocaleString('es-ES')}
                          </span>
                        </>
                      ) : (
                        <>
                          {currentPts.toLocaleString('es-ES')}/
                          {maxPoints.toLocaleString('es-ES')}
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Popover compacto al tocar una recompensa para ver su detalle */}
            {inspectedMilestone && (
              <div className="mt-1.5 rounded-[8px] bg-[#2B1508]/95 border border-[#E5A93B] px-2.5 py-1.5 text-[#FEF3C7] shadow-lg animate-fade-in">
                <p className="font-serif font-black text-[9.5px] text-[#FDE047]">
                  LV.{inspectedMilestone.level} · {inspectedMilestone.label} (
                  {inspectedMilestone.requiredPoints.toLocaleString('es-ES')} pts)
                </p>
                <p className="text-[8.5px] font-bold text-[#F7EAD0] leading-tight mt-0.5">
                  {formatMilestoneSummary(inspectedMilestone, favoriteFood.bondTitle, bondWeapon)}
                </p>
                {inspectedMilestone.bondRelic && (
                  <div className="mt-1 pt-1 border-t border-[#E5A93B]/35 space-y-0.5">
                    <p className="font-serif font-black text-[8.5px] text-[#F9A8D4] leading-tight">
                      Al equipar en {hero.name}:
                    </p>
                    <p className="text-[8px] font-bold text-[#FFFBEB] leading-snug">
                      {bondWeapon.passiveSummary} mientras esté en el campo.
                    </p>
                    {bondWeapon.isDragonBone && (
                      <p className="text-[7.5px] font-black text-[#FDE68A] leading-tight">
                        ✦ Arma de Hueso de Dragón (aspecto especial en combate)
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* COLUMNA DERECHA: Héroe de cuerpo completo con parpadeo + sombra (tocar para hablar) */}
          <div className="relative flex-1 min-w-0 flex flex-col items-center justify-end pb-3">
            {/* Sombra proyectada en el pergamino */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[140px] h-[22px] rounded-full bg-[#4A2E1B]/35 blur-[4px]"
            />

            {/* Sprite de cuerpo completo con parpadeo (tocar reproduce línea My Room) */}
            <button
              type="button"
              onClick={handleTapHeroSpeak}
              title={`Toca para hablar con ${hero.name}`}
              className="relative w-full h-[365px] flex items-end justify-center cursor-pointer focus:outline-none bg-transparent border-0 p-0"
              style={{ animation: 'bondHeroBreath 4s ease-in-out infinite' }}
            >
              <BlinkingHeroSprite
                rawSrc={rawHeroArt}
                displaySrc={cleanedHeroArt || rawHeroArt}
                alt={hero.name}
                className="h-full w-auto max-w-[115%] object-contain object-bottom drop-shadow-[0_10px_14px_rgba(40,20,8,0.32)]"
              />
            </button>

            {/* Animación de corazones al aplicar comida */}
            {reactionBanner?.pointsText && (
              <div
                key={burstKey}
                className="pointer-events-none absolute top-[18%] left-1/2 z-30 px-3 py-1 rounded-full border-2 border-[#2A1407] bg-[#FFFAF0] text-[#be123c] font-serif font-black text-[11px] whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                style={{ animation: 'bondHeartFloat 1.9s ease-out forwards' }}
              >
                {reactionBanner.pointsText}
              </div>
            )}

            {/* Bocadillo breve de reacción al ofrecer comida o tocar al héroe */}
            {reactionBanner && (
              <div
                className={`absolute top-2 left-0 right-1 z-20 rounded-[9px] border-2 px-2.5 py-1.5 shadow-[0_4px_10px_rgba(0,0,0,0.28)] animate-fade-in ${
                  reactionBanner.isFavorite
                    ? 'bg-[#FFF7ED]/95 border-[#D97706]'
                    : 'bg-[#FFFAF0]/95 border-[#2A1407]'
                }`}
              >
                <p className="font-serif font-bold text-[9.5px] leading-snug text-[#2B1003]">
                  “{reactionBanner.text}”
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* ESTANTE INFERIOR DE COMIDA + BOTÓN "Aplicar" (Estilo 7DS Bond)    */}
        {/* ================================================================= */}
        <div
          className="relative z-20 shrink-0 pt-2.5 pb-4 px-3.5 border-t border-[#A98456]/60"
          style={{
            background:
              'linear-gradient(180deg, rgba(164,132,94,0.28) 0%, rgba(128,96,62,0.45) 100%)',
          }}
        >
          {/* Hint compacto de comida favorita */}
          <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
            <div className="flex items-center gap-1 min-w-0">
              <Heart className="w-3 h-3 fill-[#e11d48] text-[#e11d48] shrink-0" />
              <span className="font-serif font-black text-[9.5px] text-[#3B1E0A] truncate">
                Favorita (×3): {favoriteFood.dishName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                onGoCook(favoriteFood.recipeKey);
              }}
              className="shrink-0 flex items-center gap-1 px-2 py-[2px] rounded-full border border-[#5C2D0C] bg-[#D46224] text-white text-[8.5px] font-serif font-black uppercase shadow-[0_1px_0_#160702] cursor-pointer active:scale-95"
            >
              <ChefHat className="w-2.5 h-2.5 text-[#FEF08A]" />
              <span>Cocinar</span>
            </button>
          </div>

          {/* Fila horizontal de 4+ casillas cuadradas de comida (arrastrable + rueda del ratón) */}
          <div
            ref={trayRef}
            onPointerDown={handleTrayPointerDown}
            onDragStart={(e) => e.preventDefault()}
            onWheel={handleTrayWheel}
            className={`flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 px-0.5 select-none ${
              isTrayDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {traySlots.map((slot, index) => {
              if (slot.kind === 'empty') {
                return (
                  <div
                    key={`empty-${index}`}
                    className="w-[74px] h-[74px] shrink-0 rounded-[7px] border-2 border-[#7A6A58]/70 bg-[#52463B]/45 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)]"
                  />
                );
              }

              if (slot.kind === 'missing_favorite') {
                return (
                  <button
                    key="missing-fav"
                    type="button"
                    onClick={() => {
                      if (suppressTrayClickRef.current) return;
                      sound.playSFX('click');
                      onGoCook(favoriteFood.recipeKey);
                    }}
                    title={`Comida favorita: ${favoriteFood.dishName} (${favoriteFood.ingredients.join(' + ')}) · Toca para cocinar`}
                    className="relative w-[74px] h-[74px] shrink-0 rounded-[7px] border-2 border-[#C89B54] bg-gradient-to-b from-[#4A3B31] to-[#2B2019] p-1.5 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_4px_rgba(0,0,0,0.4)] cursor-pointer active:scale-95"
                  >
                    <DishIcon
                      src={favoriteFood.dishIcon}
                      alt={favoriteFood.dishName}
                      className="pointer-events-none select-none w-[78%] h-[78%] object-contain opacity-45 grayscale-[35%]"
                    />
                    <span className="absolute top-1 left-1 px-1 py-[1px] rounded bg-[#e11d48] text-[7px] font-black text-white leading-none">
                      ♥ ×3
                    </span>
                    <span className="absolute bottom-0.5 inset-x-1 rounded bg-[#1C0E06]/90 text-[7px] font-black text-[#FDE68A] text-center leading-tight py-[1px]">
                      0 · Cocinar
                    </span>
                  </button>
                );
              }

              const { dish, isFavorite } = slot;
              const qty = queued[dish.id] ?? 0;
              const remaining = dish.count - qty;

              return (
                <div
                  key={dish.id}
                  className={`relative w-[74px] h-[74px] shrink-0 rounded-[7px] border-2 p-1.5 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_5px_rgba(0,0,0,0.45)] transition-all ${
                    qty > 0
                      ? 'border-[#FDE047] bg-gradient-to-b from-[#6B4A2A] to-[#3B2312] ring-2 ring-[#F59E0B]/70'
                      : isFavorite
                      ? 'border-[#E5A93B] bg-gradient-to-b from-[#54463C] to-[#2F2620]'
                      : 'border-[#73808B] bg-gradient-to-b from-[#49555E] to-[#2B333A]'
                  }`}
                >
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      beginDishPress(e, dish.id, 1);
                    }}
                    onPointerMove={moveDishPress}
                    onPointerUp={endDishPress}
                    onPointerCancel={stopDishPress}
                    onPointerLeave={stopDishPress}
                    onContextMenu={(e) => e.preventDefault()}
                    title={`${dish.name} (x${dish.count}) · Toca para añadir · mantén pulsado para asignar más`}
                    className="w-full h-full flex items-center justify-center cursor-pointer select-none touch-pan-x active:scale-95 focus:outline-none"
                  >
                    <DishIcon
                      src={dish.icon}
                      alt={dish.name}
                      className="pointer-events-none select-none w-[82%] h-[82%] object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
                    />
                  </button>

                  {/* Insignia de Favorita ×3 o rareza */}
                  {isFavorite ? (
                    <span className="pointer-events-none absolute top-1 left-1 px-1 py-[1px] rounded bg-[#e11d48] border border-[#2A0B07] text-[7px] font-black text-white leading-none">
                      ♥ ×3
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-[#140A05]/85 px-1 text-[7.5px] font-serif font-black text-[#E5D3B3] leading-tight">
                      {dish.rarity}
                    </span>
                  )}

                  {/* Cantidad disponible / seleccionada */}
                  <span className="pointer-events-none absolute bottom-1 right-1 rounded bg-[#140A05]/90 px-1 text-[8px] font-black text-[#FEF08A] leading-tight">
                    {qty > 0 ? `${qty}/${dish.count}` : `x${remaining}`}
                  </span>

                  {/* Botón "-" para quitar de la cola (también soporta mantener pulsado) */}
                  {qty > 0 && (
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        beginDishPress(e, dish.id, -1);
                      }}
                      onPointerMove={(e) => {
                        e.stopPropagation();
                        moveDishPress(e);
                      }}
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        endDishPress(e);
                      }}
                      onPointerCancel={stopDishPress}
                      onPointerLeave={stopDishPress}
                      onContextMenu={(e) => e.preventDefault()}
                      aria-label={`Quitar ${dish.name}`}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#B91C1C] border border-[#2A0B07] text-white flex items-center justify-center shadow cursor-pointer select-none active:scale-90"
                    >
                      <Minus className="w-3 h-3 stroke-[3]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Botón central "Aplicar" estilo placa metálica ornamental de 7DS */}
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={handleApplyQueued}
              disabled={queuedSummary.totalCount === 0}
              className={`relative min-w-[164px] h-[40px] px-6 rounded-[6px] border-2 font-serif font-black text-[15px] tracking-wide flex items-center justify-center gap-2 transition-all ${
                queuedSummary.totalCount > 0
                  ? 'border-[#D9A752] bg-gradient-to-b from-[#6B7A85] via-[#4C5863] to-[#343E47] text-[#FFFDF5] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_8px_rgba(0,0,0,0.45)] hover:brightness-110 cursor-pointer active:translate-y-0.5'
                  : 'border-[#8C7A62] bg-gradient-to-b from-[#96928C] via-[#7A7671] to-[#63605B] text-[#E6E2DC]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] cursor-not-allowed'
              }`}
            >
              <span aria-hidden="true" className="text-[#D9B675] text-[10px]">
                ✦
              </span>
              <span className="[text-shadow:0_1px_2px_rgba(0,0,0,0.55)]">
                Aplicar
              </span>
              <span aria-hidden="true" className="text-[#D9B675] text-[10px]">
                ✦
              </span>
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* MODO NOVELA VISUAL: Estilo Cinemática de Historia (panel_dialogo) */}
        {/* ================================================================= */}
        {isVnOpen && activeVn && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Conversación con ${hero.name}`}
            className="absolute inset-0 z-40 flex flex-col justify-between overflow-hidden animate-fade-in bg-black"
          >
            {/* 1. Fondo cinematográfico de la Taberna Nueva (modular) */}
            <TavernModularBackdrop
              focusX={0.54}
              className="absolute inset-x-0 top-0 bottom-[288px] brightness-[0.82]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(10,4,2,0.52) 0%, rgba(10,4,2,0.06) 30%, rgba(10,4,2,0.52) 52%, rgba(0,0,0,0.96) 60%, #000000 65%)',
              }}
            />

            {/* 2. Contador de charlas diarias (estilo papel con remaches nuevo, a la izquierda del todo) */}
            <div className="relative z-30 shrink-0 px-2.5 pt-2.5 flex items-center justify-start">
              <span className="relative px-3 py-1 rounded-[8px] border-2 border-[#2A1407] bg-[#FFFAF0] text-[#240F04] shadow-[inset_0_1.5px_0_#FFFFFF,0_2px_0_#160702] font-serif font-black text-[10px] flex items-center gap-1.5">
                <span aria-hidden="true" className="pointer-events-none absolute top-[2px] left-[2px] w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute top-[2px] right-[2px] w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] left-[2px] w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] right-[2px] w-[4px] h-[4px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <Heart className="relative z-10 w-3 h-3 fill-[#e11d48] text-[#e11d48]" />
                <span className="relative z-10">
                  {remainingDailyTalks}/{MAX_DAILY_VN_TALKS} hoy
                </span>
              </span>
            </div>

            {/* 3. Escenario del personaje (grande y completamente despejado encima del panel negro) */}
            <div className="pointer-events-none absolute inset-x-0 top-[44px] bottom-[290px] z-10 flex items-end justify-center overflow-hidden">
              <div
                className="relative h-[430px] w-full flex items-end justify-center translate-y-[14%]"
                style={{ animation: 'bondHeroBreath 4s ease-in-out infinite' }}
              >
                <BlinkingHeroSprite
                  rawSrc={rawHeroArt}
                  displaySrc={cleanedHeroArt || rawHeroArt}
                  alt={hero.name}
                  className="h-full w-auto max-w-none object-contain object-bottom brightness-110 drop-shadow-[0_0_24px_rgba(251,191,36,0.35)]"
                />
              </div>

              {/* Banner flotante de resultado de afinidad al elegir respuesta */}
              {chosenOption && (
                <div
                  key={vnBurstKey}
                  className={`pointer-events-none absolute top-[6%] left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full border-2 font-serif font-black text-[11px] whitespace-nowrap shadow-[0_6px_16px_rgba(0,0,0,0.75)] animate-fade-in ${
                    chosenOption.quality === 'best'
                      ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#BE123C]'
                      : chosenOption.quality === 'good'
                      ? 'bg-[#FFFAF0] border-[#16A34A] text-[#15803D]'
                      : 'bg-[#1C0E06]/95 border-[#8A5A2B] text-[#E5D3B3]'
                  }`}
                >
                  {chosenOption.quality === 'best' && (
                    <>
                      ★ ¡Respuesta perfecta!{' '}
                      {vnAwardedPoints && vnAwardedPoints > 0
                        ? `+${vnAwardedPoints} ♥`
                        : '(Límite diario alcanzado)'}
                    </>
                  )}
                  {chosenOption.quality === 'good' && (
                    <>
                      ♥ Buena respuesta{' '}
                      {vnAwardedPoints && vnAwardedPoints > 0
                        ? `+${vnAwardedPoints} ♥`
                        : '(Límite diario alcanzado)'}
                    </>
                  )}
                  {chosenOption.quality === 'awkward' && (
                    <>Respuesta fría · +0 ♥</>
                  )}
                </div>
              )}
            </div>

            {/* 4. PANEL DE DIÁLOGO DE HISTORIA + OPCIONES DEBAJO CON FONDO NEGRO SÓLIDO (altura fija sin saltos) */}
            <div
              onClick={() => {
                if (typedChars < activeVnText.length) {
                  setTypedChars(activeVnText.length);
                }
              }}
              className="relative z-30 mt-auto w-full h-[304px] shrink-0 bg-black flex flex-col justify-between cursor-pointer shadow-[0_-10px_28px_rgba(0,0,0,0.95)]"
            >
              {/* Cinta dorada superior izquierda + cuerpo del panel de historia */}
              <div className="relative w-full min-h-[112px] pt-[46px] pb-2 px-4 bg-black">
                <img
                  src="/assets/items/panel_dialogo_idl.webp"
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="pointer-events-none select-none absolute -top-[10px] left-[-2%] w-[104%] h-[230px] object-fill opacity-100"
                />

                {/* Cinta dorada del hablante (arriba a la izquierda, exacto a StoryDialogueView) */}
                <div className="absolute left-[1.8%] top-[-3px] w-[37%] h-[46px] flex flex-col justify-center items-center text-center px-1.5 pointer-events-none select-none z-20">
                  <span className="font-serif font-black text-[12px] uppercase tracking-wide text-[#381303] leading-none drop-shadow-[0_1px_0_rgba(255,240,200,0.85)] truncate max-w-full">
                    {hero.name}
                  </span>
                  <span className="text-[7.5px] font-sans font-bold uppercase tracking-wider text-[#632408] leading-tight truncate max-w-full mt-0.5">
                    {hero.title}
                  </span>
                </div>

                {/* Texto del diálogo sobre fondo negro */}
                <p className="relative z-20 font-sans text-[#fef3c7] font-semibold text-[13px] leading-[1.42] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] tracking-wide break-words">
                  {activeVnText.slice(0, typedChars)}
                  {typedChars < activeVnText.length && (
                    <span className="inline-block w-1.5 h-3.5 bg-amber-400 ml-1 animate-pulse align-middle" />
                  )}
                </p>
              </div>

              {/* Opciones debajo del texto sobre fondo negro sólido (aparecen de una en una al terminar el texto) */}
              <div className="relative z-20 flex-1 bg-black px-3.5 pt-1 pb-4 flex flex-col justify-end">
                {!chosenOption ? (
                  <div className="flex flex-col gap-2">
                    {typedChars >= activeVnText.length &&
                      shuffledChoices.map((choice, idx) => (
                        <button
                          key={`${activeVn.id}-${choice.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectVnChoice(choice);
                          }}
                          style={{
                            opacity: 0,
                            animation: `vnChoiceEnter 300ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 130}ms forwards`,
                          }}
                          className="group relative w-full rounded-[9px] border-2 border-[#2A1407] bg-[#FFFAF0] hover:bg-[#FFFDF8] px-3.5 py-2 text-left text-[#240F04] shadow-[inset_0_1.5px_0_#FFFFFF,0_2.5px_0_#2A1407] cursor-pointer active:translate-y-0.5 transition-colors flex items-center gap-2.5"
                        >
                          {/* 4 remaches metálicos de latón en las esquinas (estilo papel nuevo) */}
                          <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                          <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                          <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                          <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />

                          <span className="relative z-10 w-5 h-5 rounded-full border-[1.5px] border-[#2A1407] mat-wood-dark text-[#FEF08A] font-serif font-black text-[10px] flex items-center justify-center shrink-0 shadow-[0_1px_0_#160702]">
                            {idx + 1}
                          </span>
                          <span className="relative z-10 font-serif font-black text-[11.5px] leading-snug text-[#240F04] group-hover:text-[#5C2D0C]">
                            {choice.label}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : (
                  typedChars >= activeVnText.length && (
                    <div
                      style={{
                        opacity: 0,
                        animation: 'vnChoiceEnter 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                      }}
                      className="pt-2 pb-1 flex items-center justify-center gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playSFX('click');
                          startVnScenario(vnIndex + 1);
                        }}
                        className="px-3.5 py-2 rounded-[7px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-110 text-[#240F04] font-serif font-black text-[10px] uppercase shadow-[0_2px_0_#160702] cursor-pointer active:translate-y-0.5"
                      >
                        Otra charla ▸
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playSFX('click');
                          setIsVnOpen(false);
                        }}
                        className="px-3.5 py-2 rounded-[7px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:brightness-110 text-white font-serif font-black text-[10px] uppercase shadow-[0_2px_0_#0A2416] cursor-pointer active:translate-y-0.5"
                      >
                        Volver a Afinidad
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[85] w-full h-full bg-[#0a0402] flex items-center justify-center p-0 select-none overflow-hidden animate-fade-in">
      {content}
    </div>,
    document.body
  );
};
