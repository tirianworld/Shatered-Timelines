import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getMaxedCurrenciesForReward, useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { BlinkingHeroSprite } from './BlinkingHeroSprite';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { HeroAffinityModal, HERO_FULL_ART_MAP } from './HeroAffinityModal';
import { TEMPORARILY_DISABLED_HERO_IDS } from '../data/heroesData';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { getHeroEffectivePortrait } from '../data/heroSkins';
import { safeStorage } from '../utils/storage';
import {
  PENDING_KITCHEN_RECIPE_KEY,
  arrangeTavernSeats,
  getAffinityLevelInfo,
  getClaimableAffinityCount,
  getHeroAffinityProgress,
  getTodayDateKey,
  loadAllHeroAffinity,
  loadOrPickTavernVisitors,
  rotateTavernVisitors,
  saveAllHeroAffinity,
  type AffinityMilestoneReward,
  type HeroAffinityMap,
} from '../data/heroAffinityData';
import { buildBondWeaponShelfItem } from '../data/heroBondWeapons';
const TavernKitchenView = React.lazy(() =>
  import('./TavernKitchenView').then((m) => ({ default: m.TavernKitchenView }))
);
import {
  AlertCircle,
  Beer,
  CheckCircle2,
  Heart,
  RefreshCw,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { Hero } from '../types/game';

interface TavernSeatSpec {
  seatIndex: 0 | 1 | 2;
  /** Arte sentado a medida si el héroe coincide con este asiento */
  bespokeHeroId: string;
  bespokeSrc: string;
  bespokeClass: string;
  /** Posición para cualquier otro héroe sentado en este asiento */
  genericBoxClass: string;
  genericImgClass: string;
  breathAnim: string;
  /** Zona clicable */
  hitboxClass: string;
  /** Posición de la etiqueta de afinidad flotante */
  badgeClass: string;
}

const TAVERN_SEATS: readonly TavernSeatSpec[] = [
  {
    // Asiento 0: Junto a la mesa principal (Magordito o cualquier héroe desbloqueado)
    seatIndex: 0,
    bespokeHeroId: 'magordito',
    bespokeSrc: '/assets/backgrounds/magordito_sentado_taverna.webp',
    bespokeClass:
      'absolute left-[19%] top-[55%] w-[44%] h-auto object-contain pointer-events-none z-[16] drop-shadow-[0_12px_16px_rgba(0,0,0,0.82)]',
    genericBoxClass:
      'absolute left-[21%] top-[55%] w-[36%] h-[33%] pointer-events-none z-[16] flex items-end justify-center',
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_12px_16px_rgba(0,0,0,0.82)]',
    breathAnim: 'tavernHeroBreath 4.2s ease-in-out 0.2s infinite',
    hitboxClass:
      'absolute left-[22%] top-[57%] w-[38%] h-[36%] z-[19] rounded-full cursor-pointer focus:outline-none',
    badgeClass: 'left-[25%] top-[51%] z-[20]',
  },
  {
    // Asiento 1: Taburete izquierdo de la barra (Arlem o cualquier héroe desbloqueado)
    seatIndex: 1,
    bespokeHeroId: 'arlem_diaz',
    bespokeSrc: '/assets/backgrounds/arlem_taverna.webp',
    bespokeClass:
      'absolute left-[48%] top-[49%] w-[36%] h-auto object-contain pointer-events-none z-[11] drop-shadow-[0_8px_12px_rgba(0,0,0,0.72)]',
    genericBoxClass:
      'absolute left-[49%] top-[49%] w-[30%] h-[28%] pointer-events-none z-[11] flex items-end justify-center',
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_8px_12px_rgba(0,0,0,0.75)]',
    breathAnim: 'tavernHeroBreath 3.9s ease-in-out infinite',
    hitboxClass:
      'absolute left-[53%] top-[51%] w-[23%] h-[24%] z-[18] rounded-full cursor-pointer focus:outline-none',
    badgeClass: 'left-[50%] top-[45%] z-[20]',
  },
  {
    // Asiento 2: Taburete derecho de la barra (Pepe Loux o cualquier héroe desbloqueado)
    seatIndex: 2,
    bespokeHeroId: 'pepe_loux',
    bespokeSrc: '/assets/items/pepe_loux_taburete.webp',
    bespokeClass:
      'absolute left-[68%] top-[57%] w-[33%] h-auto object-contain pointer-events-none z-[13] drop-shadow-[0_10px_14px_rgba(0,0,0,0.78)]',
    genericBoxClass:
      'absolute left-[69%] top-[57%] w-[30%] h-[29%] pointer-events-none z-[13] flex items-end justify-center',
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)]',
    breathAnim: 'tavernHeroBreath 3.4s ease-in-out 0.6s infinite',
    hitboxClass:
      'absolute left-[69%] top-[61%] w-[29%] h-[27%] z-[19] rounded-full cursor-pointer focus:outline-none',
    badgeClass: 'left-[70%] top-[54%] z-[20]',
  },
];

interface SeatedHeroSpriteProps {
  hero: Hero;
  seat: TavernSeatSpec;
  equippedSkins: Record<string, string>;
}

const SeatedHeroSprite: React.FC<SeatedHeroSpriteProps> = ({
  hero,
  seat,
  equippedSkins,
}) => {
  const isBespoke = hero.id === seat.bespokeHeroId;
  const rawArt = isBespoke
    ? seat.bespokeSrc
    : HERO_FULL_ART_MAP[hero.id] ||
      getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins);
  const cleanedArt = useCleanTrimmedSprite(isBespoke ? '' : rawArt);

  if (isBespoke) {
    return (
      <img
        src={seat.bespokeSrc}
        alt={`${hero.name} en la Taberna`}
        draggable={false}
        className={seat.bespokeClass}
        style={{
          transformOrigin: 'bottom center',
          animation: seat.breathAnim,
        }}
      />
    );
  }

  return (
    <div
      className={seat.genericBoxClass}
      style={{
        transformOrigin: 'bottom center',
        animation: seat.breathAnim,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-2.5 rounded-full bg-black/55 blur-[3px]"
      />
      <BlinkingHeroSprite
        rawSrc={rawArt}
        displaySrc={cleanedArt || rawArt}
        alt={`${hero.name} sentado en la Taberna`}
        className={seat.genericImgClass}
      />
    </div>
  );
};

export const TavernView: React.FC = () => {
  const {
    gold,
    summonCrystals,
    astralShards,
    tieflingTickets,
    heroes,
    equippedSkins,
    addGold,
    addSummonCrystals,
    addAstralShards,
    addTieflingTickets,
    addShelfItem,
    navigateTo,
    setActiveSanctuary,
  } = useGame();

  const [affinityMap, setAffinityMap] = useState<HeroAffinityMap>(() =>
    loadAllHeroAffinity()
  );
  const [selectedAffinityHeroId, setSelectedAffinityHeroId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCookingOpen, setIsCookingOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // =========================================================================
  // VISITANTES DESBLOQUEADOS (solo héroes visibles en la pestaña Héroes)
  // =========================================================================
  const unlockedHeroIds = useMemo(() => {
    const heroesTabIds = new Set(CANONICAL_HEROES_LIST.map((h) => h.id));
    return heroes
      .map((h) => h.id)
      .filter((id) => heroesTabIds.has(id) && !TEMPORARILY_DISABLED_HERO_IDS.has(id));
  }, [heroes]);

  const [visitorIds, setVisitorIds] = useState<string[]>(() =>
    loadOrPickTavernVisitors(unlockedHeroIds)
  );

  useEffect(() => {
    setVisitorIds((prev) => {
      const allowed = new Set(unlockedHeroIds);
      const stillValid = prev.filter((id) => allowed.has(id)).slice(0, 3);
      if (stillValid.length === Math.min(3, unlockedHeroIds.length) && stillValid.length > 0) {
        return stillValid;
      }
      return loadOrPickTavernVisitors(unlockedHeroIds);
    });
  }, [unlockedHeroIds]);

  const seatedHeroIds = useMemo(() => arrangeTavernSeats(visitorIds), [visitorIds]);

  const heroById = useMemo(() => {
    const map = new Map<string, Hero>();
    for (const h of heroes) map.set(h.id, h);
    return map;
  }, [heroes]);

  const showToast = (msg: string, durationMs = 3000) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const isErrorToast = Boolean(
    toastMessage &&
      (toastMessage.includes('No tienes') ||
        toastMessage.includes('insuficiente') ||
        toastMessage.includes('No puedes'))
  );

  const handleOpenHeroAffinity = (heroId: string) => {
    sound.playSFX('click');
    setSelectedAffinityHeroId(heroId);
  };

  const handleAddAffinity = (heroId: string, points: number) => {
    setAffinityMap((prev) => {
      const cur = getHeroAffinityProgress(prev, heroId);
      const next: HeroAffinityMap = {
        ...prev,
        [heroId]: {
          ...cur,
          points: cur.points + points,
          giftedCount: cur.giftedCount + 1,
        },
      };
      saveAllHeroAffinity(next);
      return next;
    });
  };

  const handleCompleteVnTalk = (heroId: string, points: number, talkIndex: number) => {
    const today = getTodayDateKey();
    setAffinityMap((prev) => {
      const cur = getHeroAffinityProgress(prev, heroId);
      const prevCount = cur.dailyTalkDate === today ? cur.dailyTalkCount ?? 0 : 0;
      const next: HeroAffinityMap = {
        ...prev,
        [heroId]: {
          ...cur,
          points: cur.points + Math.max(0, points),
          dailyTalkDate: today,
          dailyTalkCount: prevCount + 1,
          lastTalkIndex: talkIndex,
        },
      };
      saveAllHeroAffinity(next);
      return next;
    });
  };

  const handleClaimMilestone = (heroId: string, milestone: AffinityMilestoneReward): boolean => {
    const maxed = getMaxedCurrenciesForReward(
      { gold, summonCrystals, astralShards, tieflingTickets },
      {
        gold: milestone.gold,
        summonCrystals: milestone.summonCrystals,
        astralShards: milestone.astralShards,
        tieflingTickets: milestone.tieflingTickets,
      }
    );
    if (maxed.length > 0) {
      sound.playSFX('hurt');
      showToast(
        `No puedes reclamar: ya tienes el máximo de ${maxed.join(' y ')} (99.999.999).`,
        3200
      );
      return false;
    }

    setAffinityMap((prev) => {
      const cur = getHeroAffinityProgress(prev, heroId);
      if (cur.points < milestone.requiredPoints || cur.claimedLevels.includes(milestone.level)) {
        return prev;
      }
      const next: HeroAffinityMap = {
        ...prev,
        [heroId]: {
          ...cur,
          claimedLevels: [...cur.claimedLevels, milestone.level],
        },
      };
      saveAllHeroAffinity(next);
      return next;
    });

    const parts: string[] = [];
    if (milestone.gold) {
      addGold(milestone.gold);
      parts.push(`+${milestone.gold.toLocaleString('es-ES')} Oro`);
    }
    if (milestone.summonCrystals) {
      addSummonCrystals(milestone.summonCrystals);
      parts.push(`+${milestone.summonCrystals} Cristales`);
    }
    if (milestone.astralShards) {
      addAstralShards(milestone.astralShards);
      parts.push(`+${milestone.astralShards} Frag. Astrales`);
    }
    if (milestone.tieflingTickets) {
      addTieflingTickets(milestone.tieflingTickets);
      parts.push(`+${milestone.tieflingTickets} Ticket Tiefling`);
    }
    if (milestone.bondRelic) {
      const hero = heroById.get(heroId);
      const bondWeaponItem = buildBondWeaponShelfItem(heroId, hero?.name);
      addShelfItem(bondWeaponItem);
      parts.push(`Arma de Vínculo UR "${bondWeaponItem.name}"`);
    }
    if (parts.length > 0) {
      showToast(`Recompensa Nv.${milestone.level}: ${parts.join(' · ')}`, 3200);
    }
    return true;
  };

  const handleRotateVisitors = () => {
    sound.playSFX('click');
    const nextIds = rotateTavernVisitors(unlockedHeroIds, visitorIds);
    setVisitorIds(nextIds);
    const names = nextIds
      .map((id) => heroById.get(id)?.name)
      .filter(Boolean)
      .join(', ');
    if (names) {
      showToast(`Nuevos héroes en la taberna: ${names}`, 2800);
    }
  };

  const handleDrinkBeer = () => {
    if (gold >= 50) {
      sound.playSFX('coin');
      addGold(-50);
      showToast('¡Has bebido cerveza de Icespear! (+10% Moral para el próximo combate)', 3000);
    } else {
      sound.playSFX('hurt');
      showToast('¡No tienes suficiente oro para una jarra!', 2500);
    }
  };

  const handleOpenSecretDoor = () => {
    sound.playSFX('lockpick');
    showToast('Cruzando la puerta secreta hacia el Santuario Subterráneo...', 1500);
    setTimeout(() => {
      setActiveSanctuary('mercado_negro');
      navigateTo('santuario');
    }, 350);
  };

  const handleOpenKitchen = () => {
    sound.playSFX('powerup');
    navigateTo('cooking');
  };

  if (isCookingOpen) {
    return (
      <Suspense fallback={null}>
        <TavernKitchenView onClose={() => setIsCookingOpen(false)} />
      </Suspense>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none bg-[#1a0904]">
      <style>{`
        @keyframes tavernHearthGlow {
          0%, 100% { opacity: 0.42; transform: scale(0.98); }
          50% { opacity: 0.68; transform: scale(1.04); }
        }
        @keyframes tavernHeroBreath {
          0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
          50% { transform: translate3d(0, 0.8px, 0) scaleY(0.992); }
        }
      `}</style>

      {/* ===================================================================== */}
      {/* ESCENA MODULAR DE LA TABERNA (Montada por capas limpias, sin Giovani) */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 overflow-hidden">
        {/* 1. Sala vacía de madera de la Taberna de Icespear (paredes, suelo, barriles y puerta secreta) */}
        <img
          src="/assets/backgrounds/fondo_itaverna_cespear_2.webp"
          alt="Interior de la Taberna de Icespear"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          style={{ filter: 'saturate(0.82) brightness(0.94)' }}
        />

        {/* Resplandor cálido animado del fuego de la chimenea */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-6%] top-[34%] w-[64%] h-[42%] rounded-full mix-blend-screen z-[4]"
          style={{
            background:
              'radial-gradient(circle, rgba(255,168,58,0.58) 0%, rgba(234,88,12,0.28) 46%, transparent 74%)',
            animation: 'tavernHearthGlow 3.2s ease-in-out infinite',
          }}
        />

        {/* 2. Chimenea / Fogón de piedra con candelabro (lado izquierdo) */}
        <img
          src="/assets/backgrounds/hogera_taverna.webp"
          alt="Chimenea de la Taberna"
          draggable={false}
          className="absolute left-[-1%] top-[11%] w-[46%] h-auto object-contain pointer-events-none z-[7] drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
        />

        {/* 3. Barra de madera con grifo de cerveza y taburetes (lado derecho) */}
        <img
          src="/assets/backgrounds/barra_taverna.webp"
          alt="Barra de la Taberna"
          draggable={false}
          className="absolute left-[31%] top-[26%] w-[84%] h-auto object-contain pointer-events-none z-[8] drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
        />

        {/* 4. Mesa redonda de madera en primer plano izquierdo */}
        <img
          src="/assets/backgrounds/mesa_taverna.webp"
          alt="Mesa de la Taberna"
          draggable={false}
          className="absolute left-[-14%] top-[61%] w-[60%] h-auto object-contain pointer-events-none z-[14] drop-shadow-[0_12px_18px_rgba(0,0,0,0.78)]"
        />

        {/* 5. Hasta 3 héroes desbloqueados sentados en la taberna */}
        {TAVERN_SEATS.map((seat) => {
          const heroId = seatedHeroIds[seat.seatIndex];
          if (!heroId) return null;
          const hero = heroById.get(heroId);
          if (!hero) return null;

          const prog = getHeroAffinityProgress(affinityMap, hero.id);
          const lv = getAffinityLevelInfo(prog.points).level;
          const claimable = getClaimableAffinityCount(prog);
          const shortName = hero.name.split(' ')[0];

          return (
            <React.Fragment key={`tavern-seat-${seat.seatIndex}-${hero.id}`}>
              <SeatedHeroSprite
                hero={hero}
                seat={seat}
                equippedSkins={equippedSkins}
              />

              {/* Etiqueta interactiva de Afinidad sobre el héroe */}
              <button
                type="button"
                onClick={() => handleOpenHeroAffinity(hero.id)}
                className={`absolute ${seat.badgeClass} flex items-center gap-1 px-2 py-[2px] rounded-full border-[1.5px] border-[#2A1407] bg-[#FFFAF0]/95 hover:bg-white text-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.65)] cursor-pointer active:scale-95 transition-transform`}
                title={`Abrir Afinidad de ${hero.name}`}
              >
                <Heart className="w-2.5 h-2.5 fill-[#e11d48] text-[#e11d48] shrink-0" />
                <span className="font-serif font-black text-[8.5px] leading-none whitespace-nowrap">
                  {shortName}
                </span>
                <span className="text-[7.5px] font-black text-[#be123c] leading-none">
                  Nv.{lv}
                </span>
                {claimable > 0 && (
                  <span
                    aria-label="Recompensa disponible"
                    className="w-2 h-2 rounded-full bg-[#dc2626] border border-[#2A0B07] animate-pulse shrink-0"
                  />
                )}
              </button>

              {/* Hitbox amplio sobre el cuerpo del héroe */}
              <button
                type="button"
                onClick={() => handleOpenHeroAffinity(hero.id)}
                className={seat.hitboxClass}
                title={`Abrir Menú de Afinidad · ${hero.name}`}
                aria-label={`Abrir Menú de Afinidad de ${hero.name}`}
              />
            </React.Fragment>
          );
        })}

        {/* Zonas táctiles precisas (sin solapamientos de márgenes transparentes) */}
        <button
          type="button"
          onClick={handleOpenSecretDoor}
          className="absolute top-[33%] left-[57%] w-[21%] h-[23%] z-[17] rounded-t-full cursor-pointer focus:outline-none hover:bg-amber-300/10 transition-colors"
          title="Puerta al Santuario Subterráneo"
          aria-label="Puerta al Santuario Subterráneo"
        />
        <button
          type="button"
          onClick={handleOpenKitchen}
          className="absolute left-[0%] top-[36%] w-[40%] h-[33%] z-[17] rounded-t-full cursor-pointer focus:outline-none hover:bg-orange-400/10 transition-colors"
          title="Horno de la Taberna · Toca para Cocinar Platos"
          aria-label="Abrir Menú de Cocina del Horno"
        />
        <button
          type="button"
          onClick={handleDrinkBeer}
          className="absolute left-[76%] top-[53%] w-[24%] h-[14%] z-[17] cursor-pointer focus:outline-none"
          title="Barra de la Taberna · Toca para Pedir Cerveza (50 Oro)"
          aria-label="Barra de la Taberna"
        />

        {/* Viñeta cálida sutil en los bordes para profundidad atmosférica */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15]"
          style={{
            background:
              'radial-gradient(ellipse 88% 82% at 50% 48%, transparent 56%, rgba(12,4,2,0.52) 100%)',
          }}
        />
      </div>

      {/* Toast Alert Notice (debajo de los botones superiores para no taparlos) */}
      {toastMessage && (
        <div
          role="status"
          className="absolute top-[148px] left-1/2 -translate-x-1/2 z-40 w-[min(92%,344px)] min-h-[44px] px-3 py-2 rounded-[10px] bg-[#FFFAF0] border-2 border-[#2A1407] shadow-[inset_0_1.5px_0_#FFFFFF,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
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
            <span className="font-serif font-black text-[10.5px] text-[#240F04] leading-tight line-clamp-2">
              {toastMessage}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              if (toastTimerRef.current) {
                window.clearTimeout(toastTimerRef.current);
                toastTimerRef.current = null;
              }
              setToastMessage(null);
            }}
            aria-label="Cerrar aviso"
            className="w-6 h-6 rounded-md mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* HUD Superior Derecho (Botones de acción de Taberna) */}
      <div className="relative z-20 pointer-events-none flex-1 w-full">
        <div className="pointer-events-auto absolute top-3.5 right-3 flex flex-col items-stretch gap-2">
          <button
            type="button"
            onClick={handleOpenKitchen}
            className="relative h-[34px] px-3.5 rounded-[9px] border-2 border-[#2A1004] mat-terracotta bg-[#D46224] hover:brightness-110 text-white shadow-[inset_0_2px_0_rgba(253,186,116,0.45),0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[10.5px] uppercase tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
            title="Abrir Horno de Cocina"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
            <span className="[text-shadow:0_1px_0_#240F04] whitespace-nowrap">
              Cocinar Platos
            </span>
          </button>

          <button
            type="button"
            onClick={handleDrinkBeer}
            className="relative h-[34px] px-3.5 rounded-[9px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-110 text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[10.5px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
            title="Pedir Cerveza Helada (50 Oro)"
          >
            <Beer className="w-3.5 h-3.5 text-[#7C2D12] shrink-0" />
            <span className="whitespace-nowrap">Pedir Trago (50$)</span>
          </button>

          {unlockedHeroIds.length > 3 && (
            <button
              type="button"
              onClick={handleRotateVisitors}
              className="relative h-[32px] px-3 rounded-[9px] border-2 border-[#2A1407] mat-wood-oak bg-[#5C2D0C] hover:brightness-115 text-[#FEF3C7] shadow-[inset_0_1.5px_0_rgba(253,230,138,0.28),0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[10px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
              title="Cambiar los héroes sentados en la taberna"
            >
              <RefreshCw className="w-3 h-3 text-[#FDE68A] shrink-0" />
              <span className="whitespace-nowrap">Cambiar Visitas</span>
            </button>
          )}
        </div>
      </div>

      {/* Modal de Afinidad del Héroe */}
      {selectedAffinityHeroId && (
        <HeroAffinityModal
          heroId={selectedAffinityHeroId}
          availableHeroIds={visitorIds}
          onSelectHero={(nextId) => setSelectedAffinityHeroId(nextId)}
          affinityMap={affinityMap}
          onAddAffinity={handleAddAffinity}
          onCompleteVnTalk={handleCompleteVnTalk}
          onClaimMilestone={handleClaimMilestone}
          onGoCook={(recipeKey) => {
            safeStorage.setItem(PENDING_KITCHEN_RECIPE_KEY, recipeKey);
            setSelectedAffinityHeroId(null);
            navigateTo('cooking');
          }}
          onClose={() => setSelectedAffinityHeroId(null)}
        />
      )}
    </div>
  );
};
