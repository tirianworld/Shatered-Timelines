import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getMaxedCurrenciesForReward, useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { BlinkingHeroSprite } from './BlinkingHeroSprite';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { HeroAffinityModal, HERO_FULL_ART_MAP } from './HeroAffinityModal';
import { TEMPORARILY_DISABLED_HERO_IDS } from '../data/heroesData';
import {
  TAVERN_HERO_SPOTS,
  TAVERN_HERO_SPOT_BY_ID,
  type TavernHeroSpotSpec,
  type TavernPoseActivity,
} from '../data/tavernHeroSprites';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { useModularPropCutout } from '../utils/modularPropCutout';
import {
  getArlemCombatSprite,
  getBarledCombatSprite,
  getHeroEffectivePortrait,
  getHeroSkinDefinition,
  getRoxanneCombatSprite,
  normalizeSkinHeroId,
} from '../data/heroSkins';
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
  saveAllHeroAffinity,
  type AffinityMilestoneReward,
  type HeroAffinityMap,
} from '../data/heroAffinityData';
import { buildBondWeaponShelfItem } from '../data/heroBondWeapons';
import {
  tavernJukebox,
  type TavernJukeboxSnapshot,
} from '../services/tavernJukeboxService';
import { TavernJukeboxModal } from './TavernJukeboxModal';
import { TavernCustomizationModal } from './TavernCustomizationModal';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const TavernKitchenView = lazyWithRetry(() =>
  import('./TavernKitchenView').then((m) => ({ default: m.TavernKitchenView }))
);
import {
  AlertCircle,
  Beer,
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Music,
  Paintbrush,
  UtensilsCrossed,
  Wine,
  X,
} from 'lucide-react';
import { TavernModularScene } from './TavernModularScene';
import {
  getEquippedTavernAssets,
  loadTavernCustomization,
  subscribeTavernCustomization,
  type TavernCustomizationState,
  type TavernSeatOffset,
} from '../data/tavernCustomizationData';
import type { Hero } from '../types/game';

interface TavernSeatSpec {
  seatIndex: 0 | 1 | 2;
  /** Arte sentado a medida si el héroe coincide con este asiento */
  bespokeHeroId: string;
  bespokeSrc: string;
  bespokeClass: string;
  bespokeBasePos: { leftPct: number; topPct: number };
  /** Posición para cualquier otro héroe sentado en este asiento */
  genericBoxClass: string;
  genericBasePos: { leftPct: number; topPct: number };
  genericImgClass: string;
  breathAnim: string;
  /** Zona clicable */
  hitboxClass: string;
  hitboxBasePos: { leftPct: number; topPct: number };
  /** Posición de la etiqueta de afinidad flotante */
  badgeClass: string;
  badgeBasePos: { leftPct: number; topPct: number };
}

const TAVERN_SEATS: readonly TavernSeatSpec[] = [
  {
    // Asiento 0: Detrás de la mesa central (cualquier héroe adicional sin spot propio)
    seatIndex: 0,
    bespokeHeroId: '',
    bespokeSrc: '',
    bespokeClass:
      'absolute w-[12.2%] h-auto object-contain pointer-events-none z-[9] drop-shadow-[0_12px_16px_rgba(0,0,0,0.82)]',
    bespokeBasePos: { leftPct: 33.2, topPct: 53.0 },
    genericBoxClass:
      'absolute w-[9.5%] h-[23%] pointer-events-none z-[9] flex items-end justify-center',
    genericBasePos: { leftPct: 34.2, topPct: 53.0 },
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_12px_16px_rgba(0,0,0,0.82)]',
    breathAnim: 'tavernHeroBreath 4.2s ease-in-out 0.2s infinite',
    hitboxClass:
      'absolute w-[11.8%] h-[31%] z-[17] rounded-full cursor-pointer focus:outline-none',
    hitboxBasePos: { leftPct: 33.5, topPct: 53.0 },
    badgeClass: 'z-[18]',
    badgeBasePos: { leftPct: 35.0, topPct: 48.5 },
  },
  {
    // Asiento 1: Lado izquierdo de la barra (Arlem o cualquier héroe desbloqueado)
    seatIndex: 1,
    bespokeHeroId: 'arlem_diaz',
    bespokeSrc: '/assets/backgrounds/arlem_taverna.webp',
    bespokeClass:
      'absolute w-[10.8%] h-auto object-contain pointer-events-none z-[11] drop-shadow-[0_8px_12px_rgba(0,0,0,0.72)]',
    bespokeBasePos: { leftPct: 59.5, topPct: 49.0 },
    genericBoxClass:
      'absolute w-[9.8%] h-[27%] pointer-events-none z-[11] flex items-end justify-center',
    genericBasePos: { leftPct: 60.0, topPct: 48.5 },
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_8px_12px_rgba(0,0,0,0.75)]',
    breathAnim: 'tavernHeroBreath 3.9s ease-in-out infinite',
    hitboxClass:
      'absolute w-[10.0%] h-[28%] z-[17] rounded-full cursor-pointer focus:outline-none',
    hitboxBasePos: { leftPct: 59.8, topPct: 49.5 },
    badgeClass: 'z-[18]',
    badgeBasePos: { leftPct: 60.5, topPct: 44.5 },
  },
  {
    // Asiento 2: Taburete frontal de la barra (libre para cualquier héroe visitante desbloqueado)
    seatIndex: 2,
    bespokeHeroId: '',
    bespokeSrc: '',
    bespokeClass:
      'absolute w-[11.2%] h-auto object-contain pointer-events-none z-[13] drop-shadow-[0_10px_14px_rgba(0,0,0,0.78)]',
    bespokeBasePos: { leftPct: 71.5, topPct: 56.5 },
    genericBoxClass:
      'absolute w-[10.2%] h-[28%] pointer-events-none z-[13] flex items-end justify-center',
    genericBasePos: { leftPct: 71.8, topPct: 55.5 },
    genericImgClass:
      'h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_10px_14px_rgba(0,0,0,0.8)]',
    breathAnim: 'tavernHeroBreath 3.4s ease-in-out 0.6s infinite',
    hitboxClass:
      'absolute w-[10.6%] h-[29%] z-[17] rounded-full cursor-pointer focus:outline-none',
    hitboxBasePos: { leftPct: 71.6, topPct: 56.5 },
    badgeClass: 'z-[18]',
    badgeBasePos: { leftPct: 72.8, topPct: 51.5 },
  },
];

interface SeatedHeroSpriteProps {
  hero: Hero;
  seat: TavernSeatSpec;
  equippedSkins: Record<string, string>;
  positionOffset?: TavernSeatOffset;
}

const SeatedHeroSprite: React.FC<SeatedHeroSpriteProps> = ({
  hero,
  seat,
  equippedSkins,
  positionOffset,
}) => {
  const isBespoke = hero.id === seat.bespokeHeroId;
  const rawArt = isBespoke
    ? seat.bespokeSrc
    : (() => {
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
  const cleanedArt = useCleanTrimmedSprite(isBespoke ? '' : rawArt);

  const dx = positionOffset?.dxPct ?? 0;
  const dy = positionOffset?.dyPct ?? 0;

  if (isBespoke) {
    return (
      <img
        src={seat.bespokeSrc}
        alt={`${hero.name} en la Taberna`}
        draggable={false}
        className={seat.bespokeClass}
        style={{
          left: `${seat.bespokeBasePos.leftPct + dx}%`,
          top: `${seat.bespokeBasePos.topPct + dy}%`,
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
        left: `${seat.genericBasePos.leftPct + dx}%`,
        top: `${seat.genericBasePos.topPct + dy}%`,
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

interface BardBandConfig {
  id: 'arlem_diaz' | 'roxanne' | 'barled';
  label: string;
  instrument: string;
  noteColor: string;
  secondaryNoteColor: string;
  animDuration: string;
  animDelay: string;
  getRawSprite: (equippedSkins: Record<string, string>) => string;
}

const TAVERN_BAND_CONFIG: readonly BardBandConfig[] = [
  {
    id: 'arlem_diaz',
    label: 'Arlem',
    instrument: 'laúd',
    noteColor: '#6EE7B7',
    secondaryNoteColor: '#FDE68A',
    animDuration: '1.65s',
    animDelay: '0s',
    getRawSprite: (equippedSkins) => {
      const skinId = equippedSkins.arlem_diaz === 'dragon_blanco' ? 'clasico' : equippedSkins.arlem_diaz;
      return getArlemCombatSprite('cast_balada', skinId);
    },
  },
  {
    id: 'roxanne',
    label: 'Roxanne',
    instrument: 'lira',
    noteColor: '#F9A8D4',
    secondaryNoteColor: '#FDE68A',
    animDuration: '1.48s',
    animDelay: '0.28s',
    getRawSprite: (equippedSkins) => getRoxanneCombatSprite('cast', equippedSkins.roxanne),
  },
  {
    id: 'barled',
    label: 'Barled',
    instrument: 'laúd del desierto',
    noteColor: '#FDBA74',
    secondaryNoteColor: '#FEF08A',
    animDuration: '1.56s',
    animDelay: '0.52s',
    getRawSprite: (equippedSkins) => getBarledCombatSprite('cast', equippedSkins.barled),
  },
];

const BAND_SLOT_LAYOUTS: Record<
  1 | 2 | 3,
  readonly { left: string; top: string; width: string; height: string }[]
> = {
  1: [{ left: '48.4%', top: '15.0%', width: '8.6%', height: '19.4%' }],
  2: [
    { left: '44.0%', top: '14.8%', width: '8.1%', height: '19.0%' },
    { left: '52.2%', top: '15.6%', width: '8.1%', height: '19.0%' },
  ],
  3: [
    { left: '41.6%', top: '14.6%', width: '7.6%', height: '18.6%' },
    { left: '48.3%', top: '15.3%', width: '7.9%', height: '18.9%' },
    { left: '54.8%', top: '16.0%', width: '7.6%', height: '18.7%' },
  ],
};

interface MezzanineBardPlayerProps {
  config: BardBandConfig;
  hero: Hero;
  slot: { left: string; top: string; width: string; height: string };
  equippedSkins: Record<string, string>;
  isMusicEnabled: boolean;
  onSelectBard: (heroId: string) => void;
}

const MezzanineBardPlayer: React.FC<MezzanineBardPlayerProps> = ({
  config,
  hero,
  slot,
  equippedSkins,
  isMusicEnabled,
  onSelectBard,
}) => {
  const rawSrc = config.getRawSprite(equippedSkins);
  const cleanedSrc = useCleanTrimmedSprite(rawSrc);

  return (
    <>
      {/* Sprite del bardo tocando detrás de la barandilla del altillo central (z-[4] < z-[5]) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 z-[4] flex items-end justify-center"
        style={{
          left: slot.left,
          top: slot.top,
          width: slot.width,
          height: slot.height,
        }}
      >
        {/* Resplandor cálido de concierto sobre el tablado */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-2 top-1 bottom-2 rounded-full blur-[6px] transition-opacity ${
            isMusicEnabled ? 'opacity-55' : 'opacity-20'
          }`}
          style={{
            background: `radial-gradient(circle, ${config.secondaryNoteColor}44 0%, transparent 72%)`,
          }}
        />

        {/* Notas musicales animadas elevándose del instrumento */}
        {isMusicEnabled && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-[14%] font-serif font-black text-[12px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              style={{
                color: config.noteColor,
                animation: `tavernMusicNoteRise 2.1s ease-in-out ${config.animDelay} infinite`,
              }}
            >
              ♪
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-3 right-[12%] font-serif font-black text-[13px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              style={{
                color: config.secondaryNoteColor,
                animation: `tavernMusicNoteRiseAlt 2.4s ease-in-out calc(${config.animDelay} + 0.65s) infinite`,
              }}
            >
              ♫
            </span>
          </>
        )}

        {/* Cuerpo animado con balanceo alegre al ritmo */}
        <div
          className="w-full h-full flex items-end justify-center"
          style={{
            transformOrigin: '50% 92%',
            animation: isMusicEnabled
              ? `tavernBardPlay ${config.animDuration} ease-in-out ${config.animDelay} infinite`
              : `tavernHeroBreath 4.4s ease-in-out ${config.animDelay} infinite`,
          }}
        >
          <img
            src={cleanedSrc || rawSrc}
            alt={`${hero.name} tocando ${config.instrument} en el altillo`}
            draggable={false}
            className="h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_4px_7px_rgba(0,0,0,0.68)]"
          />
        </div>
      </div>

      {/* Zona clicable sobre la parte superior del músico (sobre la barandilla) */}
      <button
        type="button"
        data-tavern-interactive="true"
        onClick={() => onSelectBard(hero.id)}
        style={{
          left: slot.left,
          top: slot.top,
          width: slot.width,
          height: '13.5%',
        }}
        className="absolute -translate-x-1/2 z-[17] rounded-full cursor-pointer focus:outline-none hover:brightness-110 transition-transform"
        title={`${hero.name} tocando su ${config.instrument} · Abrir Afinidad`}
        aria-label={`${hero.name} tocando su ${config.instrument} en el altillo`}
      />
    </>
  );
};

const getActivityAnimation = (activity: TavernPoseActivity, animDelay: string): string => {
  switch (activity) {
    case 'eat':
      return `tavernHeroEat 2.75s ease-in-out ${animDelay} infinite`;
    case 'toast':
      return `tavernHeroToast 3.2s ease-in-out ${animDelay} infinite`;
    case 'drink':
      return `tavernHeroDrink 3.5s ease-in-out ${animDelay} infinite`;
    default:
      return `tavernHeroBreath 4.1s ease-in-out ${animDelay} infinite`;
  }
};

interface TavernSpotPatronProps {
  spot: TavernHeroSpotSpec;
  hero: Hero;
  level: number;
  claimableCount: number;
  hideBadge?: boolean;
  onSelectHero: (heroId: string) => void;
}

const TavernSpotPatron: React.FC<TavernSpotPatronProps> = ({
  spot,
  hero,
  level,
  claimableCount,
  hideBadge = false,
  onSelectHero,
}) => {
  const needsModularCutout = Boolean(spot.crop || spot.cutoutOptions);
  const modularCutout = useModularPropCutout(
    needsModularCutout ? spot.src : '',
    spot.crop,
    spot.cutoutOptions
  );
  const displaySrc = needsModularCutout
    ? modularCutout.ready
      ? modularCutout.url
      : ''
    : spot.src;
  const shortName = hero.name.split(' ')[0];

  return (
    <>
      {displaySrc && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${spot.leftPct}%`,
            top: `${spot.topPct}%`,
            width: `${spot.widthPct}%`,
            zIndex: spot.zIndex,
          }}
        >
          {/* Sombra sutil en el suelo cuando está de pie en planta baja */}
          {spot.zIndex >= 7 && !spot.isSeated && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[14%] -bottom-[2px] h-2 rounded-full bg-black/50 blur-[3px]"
            />
          )}

          <div
            className="w-full"
            style={{
              transformOrigin: '50% 92%',
              animation: getActivityAnimation(spot.activity, spot.animDelay),
            }}
          >
            <img
              src={displaySrc}
              alt={`${hero.name} ${spot.activityLabel}`}
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.68)]"
            />
          </div>
        </div>
      )}

      {/* Etiqueta interactiva compacta (resalta más cuando hay recompensa por reclamar) */}
      {!hideBadge && (
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={() => onSelectHero(hero.id)}
          style={{
            left: `${spot.badgeLeftPct}%`,
            top: `${spot.badgeTopPct}%`,
          }}
          className={`group absolute z-[18] flex items-center gap-1 px-1.5 py-[1.5px] rounded-full border cursor-pointer active:scale-95 transition-all ${
            claimableCount > 0
              ? 'border-[#2A1407] bg-[#FFFAF0]/95 hover:bg-white text-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.7)]'
              : 'border-[#92400e]/80 bg-[#1e0c05]/82 hover:bg-[#FFFAF0]/95 text-[#FEF3C7] hover:text-[#240F04] shadow-[0_2px_5px_rgba(0,0,0,0.65)]'
          }`}
          title={`${hero.name} (${spot.activityLabel}) · Abrir Afinidad`}
        >
          <Heart className="w-2.5 h-2.5 fill-[#e11d48] text-[#e11d48] shrink-0" />
          <span className="font-serif font-black text-[7.5px] leading-none whitespace-nowrap">
            {shortName}
          </span>
          <span
            className={`text-[7px] font-black leading-none ${
              claimableCount > 0
                ? 'text-[#be123c]'
                : 'text-[#FDE68A] group-hover:text-[#be123c]'
            }`}
          >
            Nv.{level}
          </span>
          {claimableCount > 0 && (
            <span
              aria-label="Recompensa disponible"
              className="w-1.5 h-1.5 rounded-full bg-[#dc2626] border border-[#2A0B07] animate-pulse shrink-0"
            />
          )}
        </button>
      )}

      {/* Hitbox clicable sobre el cuerpo del héroe */}
      <button
        type="button"
        data-tavern-interactive="true"
        onClick={() => onSelectHero(hero.id)}
        style={{
          left: `${spot.leftPct}%`,
          top: `${spot.topPct}%`,
          width: `${spot.widthPct}%`,
          height: `${spot.hitboxHeightPct}%`,
        }}
        className="absolute z-[17] rounded-full cursor-pointer focus:outline-none"
        title={`Abrir Menú de Afinidad · ${hero.name} (${spot.activityLabel})`}
        aria-label={`Abrir Menú de Afinidad de ${hero.name}`}
      />
    </>
  );
};

const PEPE_BARTENDER_RAW = '/assets/aistudio/image_546e89b1.png';
const PEPE_BARTENDER_CUTOUT_OPTIONS = {
  punchInteriorPockets: true,
  protectFaceWhites: true,
  punchInteriorMinYRatio: 0.58,
} as const;

interface BartenderPepeBehindBarProps {
  hero?: Hero;
  level: number;
  claimableCount: number;
  hideBadge?: boolean;
  onSelectPepe: () => void;
}

const BartenderPepeBehindBar: React.FC<BartenderPepeBehindBarProps> = ({
  hero,
  level,
  claimableCount,
  hideBadge = false,
  onSelectPepe,
}) => {
  const pepeCutout = useModularPropCutout(
    PEPE_BARTENDER_RAW,
    undefined,
    PEPE_BARTENDER_CUTOUT_OPTIONS
  );
  const [cheerPulse, setCheerPulse] = useState(false);

  const handleTapPepe = () => {
    setCheerPulse(true);
    window.setTimeout(() => setCheerPulse(false), 520);
    onSelectPepe();
  };

  return (
    <>
      {/* Pepe detrás de la barra (z-[9]: delante de estantes/barriles z-[8] y detrás del mostrador z-[10]) */}
      <div className="pointer-events-none absolute left-[78.8%] top-[47.8%] w-[13.2%] z-[9]">
        {/* Halo cálido de tabernero entre los barriles */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[12%] top-[6%] bottom-[34%] rounded-full blur-[8px]"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(234,88,12,0.12) 55%, transparent 78%)',
          }}
        />

        {/* Cuerpo balanceándose alegremente levantando las dos jarras de cerveza */}
        <div
          className={`relative w-full transition-transform duration-300 ${
            cheerPulse ? '-translate-y-1.5 scale-[1.04]' : ''
          }`}
          style={{
            transformOrigin: '50% 80%',
            animation: 'tavernBartenderCheer 3.1s ease-in-out infinite',
          }}
        >
          {/* Burbujas y espuma animada sobre la jarra izquierda */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[6%] top-[19%] w-2.5 h-2.5 rounded-full bg-[#FEF3C7]/85 blur-[1px]"
            style={{ animation: 'tavernBeerFoamGlow 1.9s ease-in-out infinite' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[8%] top-[16%] w-1.5 h-1.5 rounded-full bg-[#FEF08A] border border-[#92400E]/40"
            style={{ animation: 'tavernBeerBubbleRise 2.2s ease-out infinite' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[13%] top-[18%] w-1 h-1 rounded-full bg-[#FFFBEB]"
            style={{ animation: 'tavernBeerBubbleRiseAlt 2.6s ease-out 0.7s infinite' }}
          />

          {/* Burbujas y espuma animada sobre la jarra derecha */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[6%] top-[21%] w-2.5 h-2.5 rounded-full bg-[#FEF3C7]/85 blur-[1px]"
            style={{ animation: 'tavernBeerFoamGlow 1.9s ease-in-out 0.45s infinite' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[10%] top-[17%] w-1.5 h-1.5 rounded-full bg-[#FEF08A] border border-[#92400E]/40"
            style={{ animation: 'tavernBeerBubbleRiseAlt 2.1s ease-out 0.3s infinite' }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[5%] top-[20%] w-1 h-1 rounded-full bg-[#FFFBEB]"
            style={{ animation: 'tavernBeerBubbleRise 2.5s ease-out 1.05s infinite' }}
          />

          <img
            src={pepeCutout.url}
            alt="Pepe Loux sirviendo jarras de cerveza detrás de la barra"
            draggable={false}
            className="w-full h-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.72)]"
          />
        </div>
      </div>

      {/* Etiqueta interactiva sobre el casco de Pepe */}
      {!hideBadge && (
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={handleTapPepe}
          className="absolute left-[82.0%] top-[43.2%] z-[18] flex items-center gap-1 px-2 py-[2px] rounded-full border-[1.5px] border-[#2A1407] bg-[#FFFAF0]/95 hover:bg-white text-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.65)] cursor-pointer active:scale-95 transition-transform"
          title={hero ? `Abrir Afinidad de ${hero.name}` : 'Pepe Loux · Tabernero de Icespear'}
        >
          <Beer className="w-2.5 h-2.5 text-[#D97706] fill-[#FDE68A] shrink-0" />
          <span className="font-serif font-black text-[8.5px] leading-none whitespace-nowrap">
            Pepe
          </span>
          {hero && (
            <span className="text-[7.5px] font-black text-[#be123c] leading-none">
              Nv.{level}
            </span>
          )}
          {claimableCount > 0 && (
            <span
              aria-label="Recompensa disponible"
              className="w-2 h-2 rounded-full bg-[#dc2626] border border-[#2A0B07] animate-pulse shrink-0"
            />
          )}
        </button>
      )}

      {/* Hitbox clicable sobre el torso, barba y jarras de Pepe sobre el mostrador */}
      <button
        type="button"
        data-tavern-interactive="true"
        onClick={handleTapPepe}
        className="absolute left-[79.6%] top-[47.5%] w-[11.6%] h-[20.5%] z-[17] rounded-full cursor-pointer focus:outline-none"
        title={hero ? `Abrir Menú de Afinidad · ${hero.name}` : 'Pepe Loux · ¡Cerveza bien fría!'}
        aria-label={hero ? `Abrir Menú de Afinidad de ${hero.name}` : 'Pepe Loux detrás de la barra'}
      />
    </>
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
  const [isJukeboxOpen, setIsJukeboxOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [jukeboxSnap, setJukeboxSnap] = useState<TavernJukeboxSnapshot>(() =>
    tavernJukebox.getSnapshot()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCookingOpen, setIsCookingOpen] = useState(false);
  const [isTavernUiHidden, setIsTavernUiHidden] = useState(false);
  const [customState, setCustomState] = useState<TavernCustomizationState>(() =>
    loadTavernCustomization()
  );
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeTavernCustomization(setCustomState);
  }, []);

  const equippedMesas = useMemo(
    () => getEquippedTavernAssets(customState).mesas,
    [customState]
  );

  useEffect(() => {
    const unsub = tavernJukebox.subscribe(setJukeboxSnap);
    tavernJukebox.enterTavern();
    return () => {
      unsub();
      tavernJukebox.leaveTavern();
    };
  }, []);

  // =========================================================================
  // VISITANTES DESBLOQUEADOS (solo héroes visibles en la pestaña Héroes)
  // =========================================================================
  const unlockedHeroIds = useMemo(() => {
    const heroesTabIds = new Set(CANONICAL_HEROES_LIST.map((h) => h.id));
    return heroes
      .map((h) => h.id)
      .filter((id) => heroesTabIds.has(id) && !TEMPORARILY_DISABLED_HERO_IDS.has(id));
  }, [heroes]);

  // Todos los héroes desbloqueados que no son de la banda ni Pepe Loux:
  // los que tienen spot propio en la Taberna aparecen en su lugar (comiendo, bebiendo, sentados)
  const bandHeroIdSet = useMemo(() => new Set<string>(TAVERN_BAND_CONFIG.map((b) => b.id)), []);

  const heroById = useMemo(() => {
    const map = new Map<string, Hero>();
    for (const h of heroes) map.set(h.id, h);
    return map;
  }, [heroes]);

  const unlockedTavernSpotPatrons = useMemo(() => {
    const unlockedSet = new Set(unlockedHeroIds);
    return TAVERN_HERO_SPOTS.filter((spot) => unlockedSet.has(spot.heroId) && heroById.has(spot.heroId));
  }, [unlockedHeroIds, heroById]);

  // Fallback por si hubiera héroes extra sin spot asignado aún
  const fallbackCandidateHeroIds = useMemo(
    () =>
      unlockedHeroIds.filter(
        (id) => id !== 'pepe_loux' && !bandHeroIdSet.has(id) && !TAVERN_HERO_SPOT_BY_ID.has(id)
      ),
    [unlockedHeroIds, bandHeroIdSet]
  );

  const [visitorIds, setVisitorIds] = useState<string[]>(() =>
    loadOrPickTavernVisitors(fallbackCandidateHeroIds)
  );

  useEffect(() => {
    setVisitorIds((prev) => {
      const allowed = new Set(fallbackCandidateHeroIds);
      const stillValid = prev.filter((id) => allowed.has(id)).slice(0, 3);
      if (
        stillValid.length === Math.min(3, fallbackCandidateHeroIds.length) &&
        stillValid.length > 0
      ) {
        return stillValid;
      }
      return loadOrPickTavernVisitors(fallbackCandidateHeroIds);
    });
  }, [fallbackCandidateHeroIds]);

  const seatedHeroIds = useMemo(() => arrangeTavernSeats(visitorIds), [visitorIds]);

  const pepeHero = heroById.get('pepe_loux');
  const pepeAffinityProg = useMemo(
    () => getHeroAffinityProgress(affinityMap, 'pepe_loux'),
    [affinityMap]
  );
  const pepeAffinityLevel = getAffinityLevelInfo(pepeAffinityProg.points).level;
  const pepeClaimable = pepeHero ? getClaimableAffinityCount(pepeAffinityProg) : 0;

  // Músicos desbloqueados en Héroes para tocar juntos en el altillo central
  const unlockedBandBards = useMemo(() => {
    const unlockedSet = new Set(unlockedHeroIds);
    return TAVERN_BAND_CONFIG.filter((cfg) => unlockedSet.has(cfg.id) && heroById.has(cfg.id));
  }, [unlockedHeroIds, heroById]);

  const modalAvailableHeroIds = useMemo(
    () =>
      Array.from(
        new Set([
          ...(pepeHero ? ['pepe_loux'] : []),
          ...unlockedTavernSpotPatrons.map((p) => p.heroId),
          ...visitorIds,
          ...unlockedBandBards.map((b) => b.id),
        ])
      ),
    [pepeHero, unlockedTavernSpotPatrons, visitorIds, unlockedBandBards]
  );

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

  const handleTapMezzanineBard = (heroId: string) => {
    sound.playSFX('chime');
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

  const handleOpenJukebox = () => {
    sound.playSFX('click');
    setIsJukeboxOpen(true);
  };

  const handleOpenCustomize = () => {
    sound.playSFX('click');
    setIsCustomizeOpen(true);
  };

  const handleOpenBar = () => {
    sound.playSFX('powerup');
    navigateTo('bar');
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
        @keyframes tavernHeroBreath {
          0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
          50% { transform: translate3d(0, 0.8px, 0) scaleY(0.992); }
        }
        @keyframes tavernBardPlay {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.7deg) scaleY(1); }
          25% { transform: translate3d(0, -1.6px, 0) rotate(0.4deg) scaleY(1.018); }
          50% { transform: translate3d(0, 0.4px, 0) rotate(1.8deg) scaleY(0.986); }
          75% { transform: translate3d(0, -1.4px, 0) rotate(-0.3deg) scaleY(1.014); }
        }
        @keyframes tavernMusicNoteRise {
          0% { opacity: 0; transform: translate3d(0px, 4px, 0) scale(0.7) rotate(-8deg); }
          25% { opacity: 0.95; transform: translate3d(-4px, -4px, 0) scale(1.05) rotate(6deg); }
          75% { opacity: 0.85; transform: translate3d(4px, -14px, 0) scale(0.95) rotate(-6deg); }
          100% { opacity: 0; transform: translate3d(-2px, -22px, 0) scale(0.75) rotate(8deg); }
        }
        @keyframes tavernMusicNoteRiseAlt {
          0% { opacity: 0; transform: translate3d(0px, 5px, 0) scale(0.7) rotate(6deg); }
          28% { opacity: 0.95; transform: translate3d(5px, -4px, 0) scale(1.1) rotate(-6deg); }
          76% { opacity: 0.82; transform: translate3d(-3px, -15px, 0) scale(0.96) rotate(8deg); }
          100% { opacity: 0; transform: translate3d(3px, -23px, 0) scale(0.75) rotate(-5deg); }
        }
        @keyframes tavernBartenderCheer {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.5deg) scaleY(1); }
          25% { transform: translate3d(0, -2.5px, 0) rotate(0.6deg) scaleY(1.018); }
          50% { transform: translate3d(0, 0.5px, 0) rotate(1.6deg) scaleY(0.988); }
          75% { transform: translate3d(0, -2px, 0) rotate(-0.4deg) scaleY(1.014); }
        }
        @keyframes tavernBeerFoamGlow {
          0%, 100% { opacity: 0.45; transform: scale(0.9); }
          50% { opacity: 0.92; transform: scale(1.22); }
        }
        @keyframes tavernBeerBubbleRise {
          0% { opacity: 0; transform: translate3d(0px, 4px, 0) scale(0.65); }
          30% { opacity: 0.95; transform: translate3d(-2px, -3px, 0) scale(1.05); }
          80% { opacity: 0.75; transform: translate3d(2px, -11px, 0) scale(0.9); }
          100% { opacity: 0; transform: translate3d(0px, -16px, 0) scale(0.6); }
        }
        @keyframes tavernBeerBubbleRiseAlt {
          0% { opacity: 0; transform: translate3d(0px, 5px, 0) scale(0.65); }
          32% { opacity: 0.92; transform: translate3d(3px, -3px, 0) scale(1.1); }
          82% { opacity: 0.72; transform: translate3d(-2px, -12px, 0) scale(0.88); }
          100% { opacity: 0; transform: translate3d(1px, -17px, 0) scale(0.6); }
        }
        @keyframes tavernHeroEat {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.8deg) scaleY(1); }
          35% { transform: translate3d(0, -1.2px, 0) rotate(0.9deg) scaleY(1.012); }
          55% { transform: translate3d(0, 0.4px, 0) rotate(-0.4deg) scaleY(0.992); }
          80% { transform: translate3d(0, -0.8px, 0) rotate(0.6deg) scaleY(1.008); }
        }
        @keyframes tavernHeroDrink {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.6deg) scaleY(1); }
          45% { transform: translate3d(0, -1.3px, 0) rotate(0.8deg) scaleY(1.014); }
        }
        @keyframes tavernHeroToast {
          0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.2deg) scaleY(1); }
          30% { transform: translate3d(0, -2.0px, 0) rotate(1.1deg) scaleY(1.018); }
          65% { transform: translate3d(0, 0.3px, 0) rotate(-0.5deg) scaleY(0.992); }
        }
      `}</style>

      {/* ===================================================================== */}
      {/* ESCENA MODULAR PANORÁMICA DE LA TABERNA (Con arrastre y zoom por punto) */}
      {/* ===================================================================== */}
      <TavernModularScene
        onOpenSecretDoor={handleOpenSecretDoor}
        onOpenKitchen={handleOpenKitchen}
        onOpenBar={handleOpenBar}
        hideUi={isTavernUiHidden}
        behindBarChildren={
          <BartenderPepeBehindBar
            hero={pepeHero}
            level={pepeAffinityLevel}
            claimableCount={pepeClaimable}
            hideBadge={isTavernUiHidden}
            onSelectPepe={() => {
              if (pepeHero) {
                handleOpenHeroAffinity(pepeHero.id);
              } else {
                sound.playSFX('chime');
                showToast('Pepe Loux: «¡Salud! Nada como una jarra bien espumosa en Icespear!»', 2800);
              }
            }}
          />
        }
      >
        {/* BANDA MUSICAL EN EL ALTILLO CENTRAL (solo desbloqueados en Héroes) */}
        {unlockedBandBards.length > 0 &&
          unlockedBandBards.map((cfg, idx) => {
            const hero = heroById.get(cfg.id);
            if (!hero) return null;
            const layoutCount = Math.min(3, Math.max(1, unlockedBandBards.length)) as 1 | 2 | 3;
            const slot = BAND_SLOT_LAYOUTS[layoutCount][idx];
            if (!slot) return null;
            return (
              <MezzanineBardPlayer
                key={`tavern-band-${cfg.id}`}
                config={cfg}
                hero={hero}
                slot={slot}
                equippedSkins={equippedSkins}
                isMusicEnabled={jukeboxSnap.assignedTrackId !== 'none'}
                onSelectBard={handleTapMezzanineBard}
              />
            );
          })}

        {/* TODOS LOS HÉROES DESBLOQUEADOS EN SUS POSICIONES DE TABERNA (sentados, comiendo, bebiendo...) */}
        {unlockedTavernSpotPatrons.map((spot) => {
          const hero = heroById.get(spot.heroId);
          if (!hero) return null;
          const adj = equippedMesas.seatAdjustments?.[spot.heroId];
          const resolvedSpot = adj
            ? {
                ...spot,
                leftPct: spot.leftPct + adj.dxPct,
                topPct: spot.topPct + adj.dyPct,
                badgeLeftPct: spot.badgeLeftPct + adj.dxPct,
                badgeTopPct: spot.badgeTopPct + adj.dyPct,
              }
            : spot;
          const prog = getHeroAffinityProgress(affinityMap, hero.id);
          const lv = getAffinityLevelInfo(prog.points).level;
          const claimable = getClaimableAffinityCount(prog);
          return (
            <TavernSpotPatron
              key={`tavern-patron-${spot.heroId}`}
              spot={resolvedSpot}
              hero={hero}
              level={lv}
              claimableCount={claimable}
              hideBadge={isTavernUiHidden}
              onSelectHero={handleOpenHeroAffinity}
            />
          );
        })}

        {TAVERN_SEATS.map((seat) => {
          const heroId = seatedHeroIds[seat.seatIndex];
          if (!heroId) return null;
          const hero = heroById.get(heroId);
          if (!hero) return null;

          const seatOffset =
            seat.seatIndex === 0 ? equippedMesas.centerBackSeatOffset : undefined;
          const dx = seatOffset?.dxPct ?? 0;
          const dy = seatOffset?.dyPct ?? 0;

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
                positionOffset={seatOffset}
              />

              {/* Etiqueta interactiva de Afinidad sobre el héroe */}
              {!isTavernUiHidden && (
                <button
                  type="button"
                  data-tavern-interactive="true"
                  onClick={() => handleOpenHeroAffinity(hero.id)}
                  style={{
                    left: `${seat.badgeBasePos.leftPct + dx}%`,
                    top: `${seat.badgeBasePos.topPct + dy}%`,
                  }}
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
              )}

              {/* Hitbox amplio sobre el cuerpo del héroe */}
              <button
                type="button"
                data-tavern-interactive="true"
                onClick={() => handleOpenHeroAffinity(hero.id)}
                style={{
                  left: `${seat.hitboxBasePos.leftPct + dx}%`,
                  top: `${seat.hitboxBasePos.topPct + dy}%`,
                }}
                className={seat.hitboxClass}
                title={`Abrir Menú de Afinidad · ${hero.name}`}
                aria-label={`Abrir Menú de Afinidad de ${hero.name}`}
              />
            </React.Fragment>
          );
        })}
      </TavernModularScene>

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

      {/* HUD Superior Derecho (Botones de acción de Taberna + alternar UI) */}
      <div className="relative z-20 pointer-events-none flex-1 w-full">
        <div className="pointer-events-auto absolute top-3.5 right-3 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setIsTavernUiHidden((prev) => !prev);
            }}
            className={`relative h-[28px] px-2.5 rounded-[9px] border-2 border-[#2A1407] flex items-center justify-center gap-1.5 font-serif font-black text-[9.5px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all ${
              isTavernUiHidden
                ? 'bg-[#1e0c05]/75 hover:bg-[#1e0c05]/95 text-[#FEF3C7] shadow-[0_2px_8px_rgba(0,0,0,0.7)]'
                : 'bg-[#2A1407]/88 hover:brightness-115 text-[#FDE68A] shadow-[inset_0_1px_0_rgba(253,230,138,0.22),0_2px_0_#160702]'
            }`}
            title={isTavernUiHidden ? 'Mostrar elementos de la UI' : 'Ocultar elementos de la UI'}
            aria-label={isTavernUiHidden ? 'Mostrar UI de la Taberna' : 'Ocultar UI de la Taberna'}
          >
            {isTavernUiHidden ? (
              <Eye className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
            )}
            <span className="whitespace-nowrap">
              {isTavernUiHidden ? 'Mostrar UI' : 'Ocultar UI'}
            </span>
          </button>

          {!isTavernUiHidden && (
            <div className="flex flex-col items-stretch gap-2">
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
                onClick={handleOpenBar}
                className="relative h-[34px] px-3.5 rounded-[9px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-110 text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[10.5px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
                title="Abrir Barra de la Taberna (Alcoholes y Cócteles)"
              >
                <Wine className="w-3.5 h-3.5 text-[#7C2D12] shrink-0" />
                <span className="whitespace-nowrap">Cócteles de Barra</span>
              </button>

              <button
                type="button"
                onClick={handleOpenJukebox}
                className="relative h-[32px] px-3 rounded-[9px] border-2 border-[#2A1407] mat-wood-oak bg-[#5C2D0C] hover:brightness-115 text-[#FEF3C7] shadow-[inset_0_1.5px_0_rgba(253,230,138,0.28),0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[10px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
                title="Asignar música de la taberna (Jukebox)"
              >
                <Music className="w-3 h-3 text-[#FDE68A] shrink-0" />
                <span className="whitespace-nowrap">Asignar Música</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCustomize}
                className="relative h-[32px] px-3 rounded-[9px] border-2 border-[#133A26] mat-emerald bg-[#1D8A5A] hover:brightness-110 text-[#ECFDF5] shadow-[inset_0_1.5px_0_rgba(167,243,208,0.4),0_3px_0_#0A2216] flex items-center justify-center gap-1.5 font-serif font-black text-[10px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all"
                title="Personalizar suelo, paredes, horno y barra de la taberna"
              >
                <Paintbrush className="w-3 h-3 text-[#FEF08A] shrink-0" />
                <span className="whitespace-nowrap [text-shadow:0_1px_0_#0A2216]">
                  Personalizar
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal del Jukebox de la Taberna */}
      {isJukeboxOpen && (
        <TavernJukeboxModal
          onClose={() => setIsJukeboxOpen(false)}
          onAssignedFeedback={(msg) => showToast(msg, 2800)}
        />
      )}

      {/* Modal de Personalización de la Taberna */}
      {isCustomizeOpen && (
        <TavernCustomizationModal
          onClose={() => setIsCustomizeOpen(false)}
          onFeedback={(msg) => showToast(msg, 2800)}
        />
      )}

      {/* Modal de Afinidad del Héroe */}
      {selectedAffinityHeroId && (
        <HeroAffinityModal
          heroId={selectedAffinityHeroId}
          availableHeroIds={modalAvailableHeroIds}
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
