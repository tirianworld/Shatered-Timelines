import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { GachaEntry, Hero } from '../types/game';
import { BANNERS, GACHA_WEAPONS } from '../data/gameContent';
import { INITIAL_HEROES } from '../data/heroesData';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { Dices, X, Heart, Swords, Shield, ChevronRight } from 'lucide-react';

/** Zonas interactivas sobre el splash art unificado de Latentes para abrir cada ficha. */
const SPLASH_HERO_HOTSPOTS: { heroId: string; box: string }[] = [
  { heroId: 'smurph_draco', box: 'top-[3%] left-[18%] w-[64%] h-[26%]' },
  { heroId: 'raxxar', box: 'top-[25%] left-[6%] w-[42%] h-[24%]' },
  { heroId: 'barled', box: 'top-[26%] right-[4%] w-[41%] h-[23%]' },
  { heroId: 'prometeo', box: 'top-[47%] left-[3%] w-[33%] h-[26%]' },
  { heroId: 'kairon', box: 'top-[42%] left-[31%] w-[38%] h-[35%]' },
  { heroId: 'ragnavaldr', box: 'top-[45%] right-[3%] w-[33%] h-[28%]' },
];

const RARITY_CARD_BORDER: Record<string, string> = {
  UR: 'border-[#ff7b3b] bg-gradient-to-b from-[#4a1808] to-[#1a0803] shadow-[0_0_12px_rgba(255,123,59,0.55)]',
  SSR: 'border-[#ffd447] bg-gradient-to-b from-[#432f07] to-[#171003] shadow-[0_0_10px_rgba(255,212,71,0.45)]',
  SR: 'border-[#60a5fa] bg-gradient-to-b from-[#13294b] to-[#081224]',
  R: 'border-slate-400/75 bg-gradient-to-b from-slate-800 to-slate-950',
};

const RARITY_BADGE: Record<string, string> = {
  UR: 'bg-gradient-to-r from-[#ff5e2b] to-[#c22b08] text-white border-[#ffb088]',
  SSR: 'bg-gradient-to-r from-[#ffd84d] to-[#d97706] text-[#220e02] border-[#fff0a8]',
  SR: 'bg-gradient-to-r from-[#60a5fa] to-[#2563eb] text-white border-[#bfdbfe]',
  R: 'bg-gradient-to-r from-slate-500 to-slate-700 text-slate-100 border-slate-300/60',
};

/** Sprites de cuerpo completo como respaldo si un héroe antiguo careciera de retrato cuadrado. */
const HERO_SUMMON_SPRITE: Record<string, string> = {
  kairon: '/assets/combat/kairon_idle.webp',
  prometeo: '/assets/aistudio/prometeo_tiefeling_app_noanim_8ae80cb6.png',
  ragnavaldr: '/assets/aistudio/ragnavaldr_noanim_266f9383_266f9383.png',
  raxxar: '/assets/aistudio/raxxar_app_noanim_d0c7f9b5_d0c7f9b5.png',
  barled: '/assets/combat/barled_idle.webp',
  smurph_draco: '/assets/aistudio/smurf_draco_app_noanim_90b3f44c_90b3f44c.png',
  arlem_diaz: '/assets/combat/arlem_idle.webp',
  edacorn: '/assets/combat/edacorn_idle.webp',
  pepe_loux: '/assets/combat/pepe_loux_idle.webp',
  magordito: '/assets/combat/magordito_idle.webp',
  giovani: '/assets/combat/giovani_idle.webp',
  chispo_deez: '/assets/combat/chispo_idle.webp',
  el_baron: '/assets/heropage/arte_el_baron.webp',
  roxanne: '/assets/heropage/arte_roxanne.webp',
  arthorius: '/assets/heropage/arte_arthorius.webp',
  aeliana: '/assets/heropage/arte_aeliana.webp',
  midas_nina: '/assets/heropage/arte_midas_nina.webp',
};

/** Máscaras y haces luminosos de colores según la rareza estilo gacha 7DS / anime. */
const LIGHT_MASK_THEME: Record<
  string,
  {
    beamGradient: string;
    maskGradient: string;
    glowShadow: string;
    ringBackground: string;
    shockBorder: string;
    frameBevel: string;
    frameInnerBorder: string;
    isHighTier: boolean;
  }
> = {
  UR: {
    beamGradient: 'linear-gradient(to top, rgba(255,100,40,0.95) 0%, rgba(253,224,71,0.75) 55%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #fff7ad 0%, #ff7b3b 35%, #f43f5e 68%, #fbbf24 100%)',
    glowShadow: '0 0 26px rgba(255, 115, 45, 0.92), 0 0 46px rgba(250, 204, 21, 0.58)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(255,100,40,0.75), rgba(253,224,71,0.55), rgba(244,63,94,0.7), rgba(56,189,248,0.5), rgba(255,100,40,0.75))',
    shockBorder: 'border-[#ff9b66] shadow-[0_0_24px_rgba(255,115,45,0.9)]',
    frameBevel:
      'bg-gradient-to-b from-[#ff944d] via-[#b8280b] to-[#591205] border-[#ffd399]',
    frameInnerBorder: 'border-[#ffbd73]/80',
    isHighTier: true,
  },
  SSR: {
    beamGradient:
      'linear-gradient(to top, rgba(253,224,71,0.96) 0%, rgba(244,114,182,0.76) 36%, rgba(56,189,248,0.68) 70%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #fef08a 0%, #f472b6 32%, #38bdf8 66%, #a855f7 100%)',
    glowShadow: '0 0 24px rgba(253, 224, 71, 0.92), 0 0 42px rgba(244, 114, 182, 0.58)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(253,224,71,0.75), rgba(244,114,182,0.6), rgba(56,189,248,0.65), rgba(168,85,247,0.6), rgba(253,224,71,0.75))',
    shockBorder: 'border-[#fde047] shadow-[0_0_26px_rgba(253,224,71,0.95)]',
    frameBevel:
      'bg-gradient-to-b from-[#ffe26a] via-[#d48817] to-[#633804] border-[#fff2ae]',
    frameInnerBorder: 'border-[#ffe685]/85',
    isHighTier: true,
  },
  SR: {
    beamGradient: 'linear-gradient(to top, rgba(59,130,246,0.94) 0%, rgba(167,139,250,0.68) 55%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #bae6fd 0%, #3b82f6 42%, #818cf8 74%, #fde047 100%)',
    glowShadow: '0 0 18px rgba(96, 165, 250, 0.85), 0 0 30px rgba(129, 140, 248, 0.45)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(96,165,250,0.55), rgba(167,139,250,0.4), rgba(253,224,71,0.45), rgba(96,165,250,0.55))',
    shockBorder: 'border-[#60a5fa] shadow-[0_0_18px_rgba(96,165,250,0.85)]',
    frameBevel:
      'bg-gradient-to-b from-[#e0b86c] via-[#946a2c] to-[#422a0d] border-[#f6dc9c]',
    frameInnerBorder: 'border-[#e8c67d]/70',
    isHighTier: false,
  },
  R: {
    beamGradient: 'linear-gradient(to top, rgba(125,211,252,0.85) 0%, rgba(148,163,184,0.45) 60%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #e0f2fe 0%, #38bdf8 50%, #94a3b8 100%)',
    glowShadow: '0 0 14px rgba(125, 211, 252, 0.65)',
    ringBackground: 'conic-gradient(from 0deg, rgba(125,211,252,0.38), transparent, rgba(125,211,252,0.38))',
    shockBorder: 'border-[#7dd3fc] shadow-[0_0_14px_rgba(125,211,252,0.75)]',
    frameBevel:
      'bg-gradient-to-b from-[#94a3b8] via-[#475569] to-[#1e293b] border-[#cbd5e1]',
    frameInnerBorder: 'border-slate-300/60',
    isHighTier: false,
  },
};

/** Marcos reales del menú de Héroes según rareza. */
const RARITY_FRAME_IMG: Record<string, string> = {
  UR: '/assets/ui/marco_ur.webp',
  SSR: '/assets/ui/marco_ssr.webp',
  SR: '/assets/ui/marco_sr.webp',
  R: '/assets/ui/marco_r.webp',
};

/** Orbes reales de atributo del menú de Héroes. */
const ATTRIBUTE_ORB_IMG: Record<string, string> = {
  Divino: '/assets/items/atributo fe.webp',
  Natural: '/assets/items/atributo natural.webp',
  Profano: '/assets/items/atributo OSCURO.webp',
  Arcano: '/assets/items/atributo arcano.webp',
  Fuego: '/assets/items/atributo fe.webp',
  Hielo: '/assets/items/atributo arcano.webp',
};

/** Resuelve exactamente el mismo retrato, marco y orbe que usa la pestaña Héroes. */
const getHeroPortraitVisual = (hero: Hero) => {
  const canonical = CANONICAL_HEROES_LIST.find((h) => h.id === hero.id);
  return {
    portrait: canonical?.portrait || hero.portrait,
    frame: canonical?.frame || RARITY_FRAME_IMG[hero.rarity] || RARITY_FRAME_IMG.R,
    orb: canonical?.orb || ATTRIBUTE_ORB_IMG[hero.attribute] || ATTRIBUTE_ORB_IMG.Arcano,
  };
};

/** Icono idéntico al menú de Héroes: portrait cuadrado, marco metálico real (marco_*.webp) y orbe de atributo real. */
const HeroMenuIconCard: React.FC<{
  entry: GachaEntry;
  size?: 'tray' | 'hero';
  isGuaranteed?: boolean;
  isNew?: boolean;
  delayMs?: number;
}> = ({ entry, size = 'tray', isGuaranteed = false, isNew = false, delayMs = 0 }) => {
  const rarity = entry.kind === 'hero' ? entry.hero.rarity : entry.weapon.rarity;
  const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
  const isSingleHeroShowcase = size === 'hero';

  const heroVisual = entry.kind === 'hero' ? getHeroPortraitVisual(entry.hero) : null;
  const portraitSrc = entry.kind === 'hero' ? heroVisual!.portrait : entry.weapon.icon;
  const frameSrc = entry.kind === 'hero' ? heroVisual!.frame : RARITY_FRAME_IMG[rarity] || RARITY_FRAME_IMG.R;
  const orbSrc = entry.kind === 'hero' ? heroVisual!.orb : null;

  const fallbackSrc =
    entry.kind === 'hero'
      ? HERO_SUMMON_SPRITE[entry.hero.id] || '/assets/items/gema_del_recuerdo.webp'
      : entry.weapon.icon;

  return (
    <div
      style={{ filter: `drop-shadow(0 0 ${isSingleHeroShowcase ? '18px' : '10px'} rgba(0,0,0,0.85))` }}
      className="relative w-full aspect-square overflow-visible select-none"
    >
      {/* Interior exacto al menú Héroes con el portrait del personaje */}
      <div
        className={`absolute ${
          isSingleHeroShowcase ? 'inset-[6px] rounded-[9px]' : 'inset-[3px] sm:inset-[3.5px] rounded-[5px]'
        } overflow-hidden bg-[#18110c] flex items-center justify-center`}
      >
        <img
          src={portraitSrc}
          alt={entry.kind === 'hero' ? entry.hero.name : entry.weapon.name}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={(e) => {
            if (e.currentTarget.src !== window.location.origin + fallbackSrc) {
              e.currentTarget.src = fallbackSrc;
            }
          }}
          className={
            entry.kind === 'hero'
              ? 'w-full h-full object-cover object-center'
              : 'w-[74%] h-[74%] object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]'
          }
        />

        {/* Máscara de luces multicolor animada que se disuelve tras revelar */}
        <div
          aria-hidden="true"
          style={{
            background: theme.maskGradient,
            animationDelay: `${delayMs}ms`,
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)',
          }}
          className="pointer-events-none absolute inset-0 z-10 mix-blend-screen animate-gacha-mask-dissolve"
        />

        {isGuaranteed && entry.kind === 'hero' && !isSingleHeroShowcase && (
          <span className="absolute bottom-0 inset-x-0 z-10 bg-[#ffd84d]/95 text-[#220d02] text-[6.5px] font-black uppercase text-center py-[1px] tracking-wide">
            Asegurado
          </span>
        )}
      </div>

      {/* Marco oficial del menú Héroes (incluye emblema de rareza inferior izquierdo) */}
      <img
        src={frameSrc}
        alt={rarity}
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
      />

      {/* Orbe oficial de atributo superior derecho (exacto al menú Héroes) */}
      {orbSrc && (
        <img
          src={orbSrc}
          alt={entry.kind === 'hero' ? entry.hero.attribute : ''}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute top-0 right-0 w-[30%] h-[30%] object-contain z-20 pointer-events-none drop-shadow"
        />
      )}

      {/* Etiqueta discreta "Nuevo" en la bandeja cuando el héroe se desbloquea por primera vez */}
      {isNew && !isSingleHeroShowcase && (
        <span className="absolute -top-1 left-0 z-30 px-1 py-[1px] rounded-[3px] bg-gradient-to-r from-[#ffdf6b] to-[#d97706] border border-[#fff3c4] text-[#240f02] text-[7px] font-black uppercase tracking-wide shadow">
          Nuevo
        </span>
      )}
    </div>
  );
};

interface ActivePull {
  entries: GachaEntry[];
  isNewFlags: boolean[];
  duplicates: number;
  bonusCoins: number;
  pullCount: number;
  hasLegendary: boolean;
}

/** Filigrana dorada ornamental de los botones esmeralda estilo 7DS "Retirar". */
const EmeraldButtonOrnament: React.FC = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[#f0d07a]/55"
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45 -scale-x-100"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-[3.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-[#ffe599] border border-[#735115]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-[3.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-[#ffe599] border border-[#735115]"
    />
  </>
);

type SummonStepPhase = 'summoning' | 'revealed' | 'summary';

const SUMMON_VIDEO_SRC = '/assets/aistudio/retirada_gacha_vertical_741c8a7e.mp4';
/** Momento del vídeo (8s totales) justo después de completarse la explosión de fuego (pico en ~6.9s). */
const FIRE_EXPLOSION_TIME_SEC = 7.75;

export const GachaView: React.FC = () => {
  const { astralShards, summon, addAstralShards, heroes } = useGame();

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const currentBanner = BANNERS[activeBannerIndex] ?? BANNERS[0];

  const [activePull, setActivePull] = useState<ActivePull | null>(null);
  const [stepPhase, setStepPhase] = useState<SummonStepPhase>('summoning');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealKey, setRevealKey] = useState(0);
  const [inspectingHero, setInspectingHero] = useState<Hero | null>(null);
  const [showRatesModal, setShowRatesModal] = useState(false);

  const stepRevealedIndexRef = useRef<number>(-1);
  const hasCelebratedSummaryRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const featuredHeroes = currentBanner.featuredHeroIds
    .map((id) => INITIAL_HEROES.find((h) => h.id === id))
    .filter(Boolean) as Hero[];

  const isPullComplete = Boolean(
    activePull &&
      (stepPhase === 'summary' ||
        (activePull.entries.length === 1 && stepPhase === 'revealed'))
  );

  const currentEntry = activePull?.entries[currentIndex] ?? null;
  const currentEntryRarity = currentEntry
    ? currentEntry.kind === 'hero'
      ? currentEntry.hero.rarity
      : currentEntry.weapon.rarity
    : 'R';

  const triggerStepReveal = useCallback(() => {
    if (!activePull) return;
    if (stepRevealedIndexRef.current === currentIndex) return;
    stepRevealedIndexRef.current = currentIndex;
    setStepPhase('revealed');

    const entry = activePull.entries[currentIndex];
    const rarity = entry?.kind === 'hero' ? entry.hero.rarity : entry?.weapon.rarity;
    if (rarity === 'SSR' || rarity === 'UR') {
      sound.playSFX('baron');
      launchConfetti({ particleCount: 75, spread: 70 });
    } else {
      sound.playSFX('gacha_pull');
    }
  }, [activePull, currentIndex]);

  // Reproducción individual de la animación de retirada para CADA héroe/arma de la tirada
  useEffect(() => {
    if (!activePull || stepPhase !== 'summoning') return;

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          video.muted = true;
          video.play().catch(() => {
            triggerStepReveal();
          });
        });
      }
    }

    // Respaldo de seguridad por si onTimeUpdate/onEnded no disparara tras los 8s de vídeo
    const fallbackTimer = window.setTimeout(() => {
      triggerStepReveal();
    }, 8800);

    return () => {
      window.clearTimeout(fallbackTimer);
    };
  }, [activePull, stepPhase, currentIndex, revealKey, triggerStepReveal]);

  // Celebración al entrar al resumen final de x10
  useEffect(() => {
    if (!activePull || stepPhase !== 'summary') return;
    if (!hasCelebratedSummaryRef.current) {
      hasCelebratedSummaryRef.current = true;
      if (activePull.hasLegendary) {
        sound.playSFX('baron');
        launchConfetti({ particleCount: 120, spread: 80 });
      } else {
        sound.playSFX('victory');
      }
    }
  }, [activePull, stepPhase]);

  const handleSummon = (count: number) => {
    const cost = count === 1 ? currentBanner.costSingle : currentBanner.costMulti;
    const isBusy = Boolean(activePull && !isPullComplete);
    if (astralShards < cost || isBusy) {
      sound.playSFX('hurt');
      return;
    }

    const ownedBefore = new Set(heroes.map((h) => h.id));
    const result = summon(currentBanner.id, count);
    if (result.entries.length === 0) {
      sound.playSFX('hurt');
      return;
    }

    const seenIds = new Set(ownedBefore);
    const isNewFlags = result.entries.map((entry) => {
      if (entry.kind !== 'hero') return false;
      if (seenIds.has(entry.hero.id)) return false;
      seenIds.add(entry.hero.id);
      return true;
    });

    stepRevealedIndexRef.current = -1;
    hasCelebratedSummaryRef.current = false;
    setCurrentIndex(0);
    setStepPhase('summoning');
    setRevealKey((k) => k + 1);
    setActivePull({
      entries: result.entries,
      isNewFlags,
      duplicates: result.duplicates,
      bonusCoins: result.bonusCoins,
      pullCount: count,
      hasLegendary: result.pulled.some((h) => h.rarity === 'UR' || h.rarity === 'SSR'),
    });
    sound.playSFX('gacha_pull');
  };

  const handleSkipCurrentSummon = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    if (!activePull || stepPhase !== 'summoning') return;
    triggerStepReveal();
  };

  const handleAdvanceReveal = () => {
    if (!activePull || stepPhase !== 'revealed') return;
    sound.playSFX('click');
    if (currentIndex < activePull.entries.length - 1) {
      stepRevealedIndexRef.current = -1;
      setCurrentIndex((idx) => idx + 1);
      setStepPhase('summoning');
    } else if (activePull.entries.length > 1) {
      setStepPhase('summary');
    }
  };

  const handleSkipAllToSummary = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    if (!activePull) return;
    if (activePull.entries.length === 1) {
      triggerStepReveal();
    } else {
      stepRevealedIndexRef.current = activePull.entries.length - 1;
      setCurrentIndex(activePull.entries.length - 1);
      setStepPhase('summary');
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0c12] text-white select-none">
      {/* =====================================================================
          1. SPLASH ART ÚNICO COMPUESTO POR LOS 6 HÉROES DE LATENTES
         ===================================================================== */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={currentBanner.bannerImage}
          alt={currentBanner.name}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-cover object-top"
        />

        {/* Zonas táctiles sobre cada uno de los 6 héroes del splash art para abrir su ficha */}
        {SPLASH_HERO_HOTSPOTS.map(({ heroId, box }) => {
          const hero = INITIAL_HEROES.find((h) => h.id === heroId);
          if (!hero) return null;
          return (
            <button
              key={heroId}
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setInspectingHero(hero);
              }}
              aria-label={`Ver ficha de ${hero.name}`}
              title={`${hero.name} · ${hero.rarity}`}
              className={`absolute ${box} z-10 bg-transparent cursor-pointer focus:outline-none`}
            />
          );
        })}

        {/* Viñetas suaves superior e inferior para integrar texto y botonera 7DS */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#090604]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[285px] bg-gradient-to-t from-[#080604] via-[#0e0a07]/88 to-transparent"
        />
      </div>

      {/* =====================================================================
          2. BOTÓN SUPERIOR IZQUIERDO "PROBABILIDADES"
         ===================================================================== */}
      <button
        type="button"
        onClick={() => {
          sound.playSFX('click');
          setShowRatesModal(true);
        }}
        className="absolute top-3 left-3 z-30 h-[27px] px-3 rounded-full bg-[#19120c]/92 border border-[#a18657]/85 shadow-[0_3px_8px_rgba(0,0,0,0.75)] flex items-center gap-1.5 cursor-pointer hover:brightness-115 active:scale-95 transition-all"
      >
        <Dices className="w-3.5 h-3.5 text-[#ffd978] shrink-0" />
        <span className="text-[11px] font-bold tracking-wide text-[#f6eedb]">
          Probabilidades
        </span>
      </button>

      {/* Flechas laterales solo si hubiese más de un estandarte */}
      {BANNERS.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveBannerIndex((prev) => (prev > 0 ? prev - 1 : BANNERS.length - 1));
            }}
            aria-label="Estandarte anterior"
            className="absolute left-1.5 top-[42%] -translate-y-1/2 z-30 w-8 h-12 flex items-center justify-center cursor-pointer hover:scale-115 active:scale-90 transition-transform"
          >
            <svg viewBox="0 0 24 32" className="w-4 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              <path d="M19 3 L4 16 L19 29 L15 16 Z" fill="#ffd454" stroke="#593506" strokeWidth="1.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveBannerIndex((prev) => (prev < BANNERS.length - 1 ? prev + 1 : 0));
            }}
            aria-label="Siguiente estandarte"
            className="absolute right-1.5 top-[42%] -translate-y-1/2 z-30 w-8 h-12 flex items-center justify-center cursor-pointer hover:scale-115 active:scale-90 transition-transform"
          >
            <svg viewBox="0 0 24 32" className="w-4 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              <path d="M5 3 L20 16 L5 29 L9 16 Z" fill="#ffd454" stroke="#593506" strokeWidth="1.5" />
            </svg>
          </button>
        </>
      )}

      {/* =====================================================================
          3. BLOQUE CENTRAL DE TÍTULO, SUBTÍTULO Y NOTA EN ROJO (CLON 7DS)
         ===================================================================== */}
      <div className="pointer-events-none absolute inset-x-3 bottom-[174px] z-20 text-center space-y-1">
        <h2
          className="font-serif font-black text-[27px] leading-[1.02] tracking-tight bg-gradient-to-b from-[#fff9db] via-[#ffd76b] to-[#d98a1c] bg-clip-text text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,1)]"
          style={{ WebkitTextStroke: '0.65px rgba(10, 6, 4, 0.88)' }}
        >
          {currentBanner.name}
        </h2>

        <p
          className="font-serif font-black text-[16px] leading-tight bg-gradient-to-b from-white via-[#daf2ff] to-[#87d0ff] bg-clip-text text-transparent drop-shadow-[0_2px_3px_rgba(0,0,0,1)]"
          style={{ WebkitTextStroke: '0.45px rgba(10, 6, 4, 0.85)' }}
        >
          Retirar héroes de grado R-SSR.
        </p>

        <p className="text-[11.5px] font-extrabold text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)]">
          {currentBanner.subtitle} · Solo con diamantes.
        </p>

        <p className="text-[10.5px] font-bold text-[#ff7373] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)]">
          * Toca cualquier héroe para ver su ficha · x10 garantiza héroe.
        </p>
      </div>

      {/* =====================================================================
          4. BARRA ORNAMENTAL "TUS RECURSOS" + DIAMANTES
         ===================================================================== */}
      <div className="absolute inset-x-0 bottom-[134px] z-20 flex flex-col items-center">
        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#f5efe0] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] mb-0.5">
          <span className="text-[#c59d52] text-[9px]">❖</span>
          <span>Tus recursos</span>
          <span className="text-[#c59d52] text-[9px]">❖</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative w-[156px] h-[23px] rounded-[4px] bg-gradient-to-b from-[#251b14]/95 to-[#100b08]/95 border border-[#92764a] shadow-[inset_0_2px_5px_rgba(0,0,0,0.85),0_2px_6px_rgba(0,0,0,0.8)] flex items-center justify-end pr-3">
            <img
              src="/assets/items/gema_del_recuerdo.webp"
              alt="Diamantes"
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 object-contain -rotate-12 drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]"
            />
            <span className="font-serif text-[12px] font-black text-white tabular-nums tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {astralShards.toLocaleString()}
            </span>
          </div>

          {astralShards < currentBanner.costMulti && (
            <button
              type="button"
              onClick={() => {
                addAstralShards(500);
                sound.playSFX('coin');
              }}
              title="Recargar +500 Diamantes"
              className="w-[22px] h-[22px] rounded-[4px] bg-gradient-to-b from-[#72d954] to-[#2e851f] border border-[#c1f7ac] text-white font-black text-sm leading-none flex items-center justify-center shadow cursor-pointer hover:brightness-110 active:scale-90 transition-transform"
            >
              +
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          5. BOTONES GEMELOS ESMERALDA CON FILIGRANA DORADA ("RETIRAR 1 / 10")
         ===================================================================== */}
      <div className="absolute inset-x-3.5 bottom-[82px] z-20 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={Boolean(activePull && !isPullComplete) || astralShards < currentBanner.costSingle}
          onClick={() => handleSummon(1)}
          className={`relative h-[46px] rounded-[4px] border-[1.5px] border-[#d9b465] bg-gradient-to-b from-[#2fa175] via-[#1b7b58] to-[#104e37] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_10px_rgba(0,0,0,0.88)] flex flex-col items-center justify-center transition-all ${
            astralShards >= currentBanner.costSingle && !(activePull && !isPullComplete)
              ? 'cursor-pointer hover:brightness-110 active:scale-[0.97]'
              : 'opacity-50 grayscale cursor-not-allowed'
          }`}
        >
          <EmeraldButtonOrnament />
          <div className="relative z-10 flex items-center gap-1.5 leading-none">
            <img
              src="/assets/items/gema_del_recuerdo.webp"
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-4 h-4 object-contain drop-shadow"
            />
            <span className="font-serif text-[13.5px] font-black text-[#e4f9ff] tabular-nums drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)]">
              {currentBanner.costSingle}
            </span>
          </div>
          <span className="relative z-10 mt-0.5 text-[10.5px] font-extrabold italic text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] leading-none">
            Retirar 1 vez/veces
          </span>
        </button>

        <button
          type="button"
          disabled={Boolean(activePull && !isPullComplete) || astralShards < currentBanner.costMulti}
          onClick={() => handleSummon(10)}
          className={`relative h-[46px] rounded-[4px] border-[1.5px] border-[#d9b465] bg-gradient-to-b from-[#2fa175] via-[#1b7b58] to-[#104e37] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_10px_rgba(0,0,0,0.88)] flex flex-col items-center justify-center transition-all ${
            astralShards >= currentBanner.costMulti && !(activePull && !isPullComplete)
              ? 'cursor-pointer hover:brightness-110 active:scale-[0.97]'
              : 'opacity-50 grayscale cursor-not-allowed'
          }`}
        >
          <EmeraldButtonOrnament />
          <div className="relative z-10 flex items-center gap-1.5 leading-none">
            <img
              src="/assets/items/gema_del_recuerdo.webp"
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-4 h-4 object-contain drop-shadow"
            />
            <span className="font-serif text-[13.5px] font-black text-[#e4f9ff] tabular-nums drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)]">
              {currentBanner.costMulti}
            </span>
          </div>
          <span className="relative z-10 mt-0.5 text-[10.5px] font-extrabold italic text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] leading-none">
            Retirar 10 veces
          </span>
        </button>
      </div>

      {/* =====================================================================
          6. INDICADOR INFERIOR EN ROMBO (7DS)
         ===================================================================== */}
      <div className="absolute inset-x-0 bottom-[66px] z-20 flex items-center justify-center gap-2.5">
        {BANNERS.map((banner, idx) => {
          const isActive = idx === activeBannerIndex;
          return (
            <button
              key={banner.id}
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setActiveBannerIndex(idx);
              }}
              aria-label={banner.name}
              className={`w-[7px] h-[7px] rotate-45 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#46c9ff] border border-white shadow-[0_0_8px_#46c9ff] scale-125'
                  : 'bg-[#5c5f66]/80 border border-black/60 hover:bg-slate-400'
              }`}
            />
          );
        })}
      </div>

      {/* =====================================================================
          ESCENA DE INVOCACIÓN INSPIRADA EN FATE/GRAND ORDER:
          1) 'summoning': REPRODUCE LA ANIMACIÓN DE RETIRADA INDIVIDUAL PARA CADA HÉROE
          2) 'revealed': APARECE POR SEPARADO CON CÍRCULO MÁGICO, PORTRAIT DE HÉROES Y DESTELLO
          3) 'summary': BANDEJA FINAL CON LOS 10 PORTRAITS TRAS COMPLETAR O SALTAR
         ===================================================================== */}
      {activePull &&
        createPortal(
          <div
            key={`summon_stage_${revealKey}`}
            className="absolute inset-0 z-[70] bg-black overflow-hidden text-white select-none flex flex-col justify-between"
          >
            {/* FASE 1: ANIMACIÓN DE RETIRADA INDIVIDUAL PARA EL HÉROE ACTUAL (SOLO VÍDEO LIMPIO) */}
            {stepPhase === 'summoning' && currentEntry && (
              <div
                key={`summon_step_${revealKey}_${currentIndex}`}
                onClick={handleSkipCurrentSummon}
                className="relative w-full h-full cursor-pointer"
              >
                {/* Vídeo vertical de retirada reiniciado para cada tirada individual */}
                <video
                  ref={videoRef}
                  key={`summon_video_${revealKey}_${currentIndex}`}
                  src={SUMMON_VIDEO_SRC}
                  autoPlay
                  playsInline
                  preload="auto"
                  onTimeUpdate={(e) => {
                    if (e.currentTarget.currentTime >= FIRE_EXPLOSION_TIME_SEC) {
                      triggerStepReveal();
                    }
                  }}
                  onEnded={triggerStepReveal}
                  onError={triggerStepReveal}
                  className="absolute inset-0 w-full h-full object-cover z-0"
                />
              </div>
            )}

            {/* FASE 2: APARICIÓN INDIVIDUAL ESTILO FATE/GRAND ORDER */}
            {stepPhase === 'revealed' && currentEntry && (() => {
              const entry = currentEntry;
              const rarity = currentEntryRarity;
              const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
              const titleName = entry.kind === 'hero' ? entry.hero.name : entry.weapon.name;
              const subtitleText =
                entry.kind === 'hero'
                  ? `${entry.hero.title} · ${entry.hero.heroClass} · ${entry.hero.attribute}`
                  : 'Armamento de Latentes';
              const isNew = activePull.isNewFlags[currentIndex];
              const isLastOfMulti =
                activePull.entries.length > 1 && currentIndex === activePull.entries.length - 1;
              const dupBonus =
                rarity === 'UR' ? 50 : rarity === 'SSR' ? 25 : rarity === 'SR' ? 10 : 3;

              const shakeAnim =
                rarity === 'UR' || rarity === 'SSR'
                  ? 'gachaCameraShakeHeavy 0.54s cubic-bezier(0.22,1,0.36,1)'
                  : rarity === 'SR'
                    ? 'gachaCameraShakeMedium 0.42s cubic-bezier(0.22,1,0.36,1)'
                    : 'gachaCameraShakeLight 0.3s cubic-bezier(0.22,1,0.36,1)';

              return (
                <div
                  key={`reveal_step_${revealKey}_${currentIndex}`}
                  style={{ animation: shakeAnim }}
                  onClick={() => {
                    if (activePull.entries.length > 1) {
                      handleAdvanceReveal();
                    }
                  }}
                  className={`relative w-full h-full flex flex-col justify-between bg-[radial-gradient(circle_at_50%_42%,#192238_0%,#090c14_58%,#030407_100%)] ${
                    activePull.entries.length > 1 ? 'cursor-pointer' : ''
                  }`}
                >
                  {/* Flash inicial de revelación + onda de choque */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(circle_at_50%_46%,#ffffff_0%,#fde68a_32%,rgba(56,189,248,0.18)_75%,transparent_100%)] animate-gacha-portal-flash"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-4 z-30 animate-gacha-shockwave ${theme.shockBorder}`}
                  />

                  {/* Cabecera con Invocación X / 10 + botón Omitir todo (solo en la pantalla del héroe revelado) */}
                  <div className="relative z-20 flex items-start justify-between px-3.5 pt-3.5 gap-2">
                    <div className="pointer-events-none">
                      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-sky-200/90 drop-shadow">
                        {activePull.entries.length > 1
                          ? `Invocación ${currentIndex + 1} / ${activePull.entries.length}`
                          : currentBanner.name}
                      </p>
                      {activePull.entries.length > 1 && (
                        <div className="mt-1 flex items-center gap-1.5">
                          {activePull.entries.map((_, pipIdx) => (
                            <span
                              key={`pip_rev_${pipIdx}`}
                              className={`w-[6px] h-[6px] rotate-45 ${
                                pipIdx <= currentIndex
                                  ? 'bg-[#ffd454] border border-white shadow-[0_0_6px_rgba(255,212,84,0.8)]'
                                  : 'bg-white/25 border border-white/30'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {activePull.entries.length > 1 && (
                      <button
                        type="button"
                        onClick={handleSkipAllToSummary}
                        className="relative z-30 h-8 px-2.5 rounded-[5px] bg-black/70 border border-[#a88a55]/85 text-amber-200 text-[10.5px] font-black uppercase tracking-wider shadow cursor-pointer hover:brightness-115 active:scale-95 transition-all"
                      >
                        Omitir todo
                      </button>
                    )}
                  </div>

                  {/* Escenario central FGO: pilar de luz + halo + portrait oficial del menú Héroes */}
                  <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-5">
                    {/* Pilar ascendente de luz */}
                    <div
                      aria-hidden="true"
                      style={{ background: theme.beamGradient }}
                      className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 w-[195px] h-[540px] blur-lg animate-gacha-beam-ascend"
                    />

                    {/* Halo luminoso rotatorio detrás del retrato */}
                    <div
                      aria-hidden="true"
                      style={{ background: theme.ringBackground }}
                      className={`pointer-events-none absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250px] h-[250px] rounded-full blur-xl opacity-85 ${
                        theme.isHighTier ? 'animate-gacha-aura-spin' : ''
                      }`}
                    />

                    <div className="relative flex flex-col items-center animate-gacha-fgo-spotlight">
                      {/* Estado Nuevo / Duplicado / Asegurado (sin estrellas encima del héroe) */}
                      {entry.kind === 'hero' && (
                        <div className="mb-2.5 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider">
                          {isNew ? (
                            <span className="text-[#ffd84d] drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                              ¡Nuevo Héroe!
                            </span>
                          ) : (
                            <span className="text-amber-200/90 tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                              Duplicado · +{dupBonus} Diamantes
                            </span>
                          )}
                          {isLastOfMulti && (
                            <>
                              <span aria-hidden="true" className="text-amber-200/50">·</span>
                              <span className="text-sky-200 drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                                Héroe Asegurado
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      {/* Retrato oficial del menú Héroes (marco_*.webp + portrait + atributo *.webp) */}
                      <div
                        onClick={(e) => {
                          if (entry.kind === 'hero') {
                            e.stopPropagation();
                            sound.playSFX('click');
                            setInspectingHero(entry.hero);
                          }
                        }}
                        className={`w-[164px] animate-gacha-card-flip ${
                          entry.kind === 'hero' ? 'cursor-pointer hover:scale-[1.03] transition-transform' : ''
                        }`}
                      >
                        <div className="animate-gacha-float-idle">
                          <HeroMenuIconCard entry={entry} size="hero" />
                        </div>
                      </div>

                      {/* Nombre, título y cita */}
                      <div className="mt-4 text-center space-y-1 max-w-[340px]">
                        <h4 className="font-serif text-[26px] font-black leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">
                          {titleName}
                        </h4>
                        <p className="text-xs font-bold text-sky-100/95 drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                          {subtitleText}
                        </p>
                        {entry.kind === 'hero' && entry.hero.quote && (
                          <p className="text-[11px] italic text-amber-100/80 pt-1 leading-snug drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                            "{entry.hero.quote}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Controles inferiores de la revelación individual */}
                  <div className="relative z-30 px-4 pb-5 pt-2 flex flex-col gap-2">
                    {activePull.entries.length === 1 ? (
                      <>
                        {entry.kind === 'hero' && (
                          <div className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSFX('click');
                                setInspectingHero(entry.hero);
                              }}
                              className="px-3 py-1 text-[11px] font-bold text-[#ffd978] hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                            >
                              Ver ficha de {entry.hero.name}
                            </button>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setActivePull(null);
                              setStepPhase('summoning');
                              setCurrentIndex(0);
                            }}
                            className="h-[44px] rounded-[4px] border-[1.5px] border-[#a88a55] bg-gradient-to-b from-[#3b291c]/95 to-[#1b110b]/95 text-xs font-black uppercase tracking-wide text-amber-100 shadow-lg cursor-pointer hover:brightness-115 active:scale-95 transition-all"
                          >
                            Volver
                          </button>

                          {(() => {
                            const repeatCost = currentBanner.costSingle;
                            const canAfford = astralShards >= repeatCost;
                            return (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => handleSummon(1)}
                                className={`relative h-[44px] rounded-[4px] border-[1.5px] border-[#d9b465] bg-gradient-to-b from-[#2fa175] via-[#1b7b58] to-[#104e37] text-xs font-black text-white shadow-lg flex flex-col items-center justify-center transition-all ${
                                  canAfford
                                    ? 'cursor-pointer hover:brightness-110 active:scale-95'
                                    : 'opacity-45 grayscale cursor-not-allowed'
                                }`}
                              >
                                <EmeraldButtonOrnament />
                                <span className="relative z-10 flex items-center gap-1 leading-none">
                                  <img
                                    src="/assets/items/gema_del_recuerdo.webp"
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    draggable={false}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                  <span className="tabular-nums">{repeatCost}</span>
                                </span>
                                <span className="relative z-10 text-[10px] font-extrabold italic leading-none mt-0.5">
                                  Retirar 1 vez
                                </span>
                              </button>
                            );
                          })()}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        {entry.kind === 'hero' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('click');
                              setInspectingHero(entry.hero);
                            }}
                            className="h-[44px] px-4 rounded-[4px] border-[1.5px] border-[#a88a55] bg-gradient-to-b from-[#3b291c]/95 to-[#1b110b]/95 text-xs font-black uppercase tracking-wide text-amber-100 shadow-lg cursor-pointer hover:brightness-115 active:scale-95 transition-all shrink-0"
                          >
                            Ver ficha
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvanceReveal();
                          }}
                          className="relative flex-1 h-[44px] rounded-[4px] border-[1.5px] border-[#d9b465] bg-gradient-to-b from-[#2fa175] via-[#1b7b58] to-[#104e37] text-xs font-black uppercase tracking-wide text-white shadow-lg flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                        >
                          <EmeraldButtonOrnament />
                          <span className="relative z-10 tabular-nums">
                            {currentIndex < activePull.entries.length - 1
                              ? `Siguiente (${currentIndex + 2}/${activePull.entries.length})`
                              : 'Ver resumen'}
                          </span>
                          <ChevronRight className="relative z-10 w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* FASE 3: RESUMEN FINAL FGO DE LA MULTI-TIRADA (10 PORTRAITS DEL MENÚ HÉROES) */}
            {stepPhase === 'summary' && (
              <div className="relative w-full h-full flex flex-col justify-between bg-[radial-gradient(circle_at_50%_40%,#1d2538_0%,#0b0f18_62%,#040508_100%)]">
                {/* Fondo sutil del portal en pausa */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040814]/60 via-transparent to-[#03050c]/85"
                />

                {/* Cabecera resumen */}
                <div className="relative z-20 pt-4 px-4 text-center space-y-0.5 pointer-events-none">
                  <p className="text-[10.5px] font-bold tracking-[0.22em] uppercase text-sky-100/90 drop-shadow">
                    {currentBanner.name}
                  </p>
                  <h3 className="font-serif text-[22px] font-black tracking-wide bg-gradient-to-b from-[#fff8dc] via-[#ffd978] to-[#d98a1c] bg-clip-text text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)]">
                    10 Destinos Invocados
                  </h3>
                  {activePull.duplicates > 0 && (
                    <p className="text-[11px] font-bold text-amber-200 tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,1)]">
                      {activePull.duplicates} duplicados · +{activePull.bonusCoins} Diamantes
                    </p>
                  )}
                </div>

                {/* Bandeja 3 - 4 - 3 con los portraits exactos de la pestaña Héroes */}
                <div className="relative z-20 flex-1 flex flex-col justify-center px-3 py-2 gap-3.5">
                  {[
                    { items: activePull.entries.slice(0, 3), startIndex: 0, colsClass: 'grid-cols-3 px-6 gap-3' },
                    { items: activePull.entries.slice(3, 7), startIndex: 3, colsClass: 'grid-cols-4 gap-2.5' },
                    { items: activePull.entries.slice(7, 10), startIndex: 7, colsClass: 'grid-cols-3 px-6 gap-3' },
                  ].map((row, rowIdx) => (
                    <div key={`tray_row_${rowIdx}`} className={`grid ${row.colsClass} items-start`}>
                      {row.items.map((entry, localIdx) => {
                        const idx = row.startIndex + localIdx;
                        const isLast = idx === activePull.entries.length - 1;
                        const isNew = activePull.isNewFlags[idx];
                        const rarity = entry.kind === 'hero' ? entry.hero.rarity : entry.weapon.rarity;
                        const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
                        const titleName = entry.kind === 'hero' ? entry.hero.name : entry.weapon.name;

                        return (
                          <div
                            key={`tray_slot_${idx}`}
                            onClick={() => {
                              if (entry.kind === 'hero') {
                                sound.playSFX('click');
                                setInspectingHero(entry.hero);
                              }
                            }}
                            className={`relative flex flex-col items-center animate-gacha-fgo-spotlight ${
                              entry.kind === 'hero' ? 'cursor-pointer hover:scale-[1.07] transition-transform' : ''
                            }`}
                            style={{ animationDelay: `${idx * 45}ms` }}
                          >
                            {theme.isHighTier && (
                              <div
                                aria-hidden="true"
                                style={{ background: theme.ringBackground }}
                                className="pointer-events-none absolute -inset-2 rounded-xl opacity-55 blur-md animate-gacha-aura-spin"
                              />
                            )}

                            <div className="relative z-10 w-full">
                              <HeroMenuIconCard
                                entry={entry}
                                size="tray"
                                isGuaranteed={isLast}
                                isNew={isNew}
                                delayMs={idx * 45}
                              />
                            </div>

                            <p className="relative z-20 mt-1.5 w-full text-center text-[9.5px] font-extrabold text-white truncate drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                              {titleName}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Barra inferior resumen */}
                <div className="relative z-30 px-4 pb-5 pt-2 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-100/90 px-1 drop-shadow">
                    <span>Toca un héroe para ver su ficha</span>
                    <span className="flex items-center gap-1 tabular-nums text-white font-black">
                      <img
                        src="/assets/items/gema_del_recuerdo.webp"
                        alt="Diamantes"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-4 h-4 object-contain"
                      />
                      {astralShards.toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setActivePull(null);
                        setStepPhase('summoning');
                        setCurrentIndex(0);
                      }}
                      className="h-[44px] rounded-[4px] border-[1.5px] border-[#a88a55] bg-gradient-to-b from-[#3b291c]/95 to-[#1b110b]/95 text-xs font-black uppercase tracking-wide text-amber-100 shadow-lg cursor-pointer hover:brightness-115 active:scale-95 transition-all"
                    >
                      Volver
                    </button>

                    {(() => {
                      const repeatCost = currentBanner.costMulti;
                      const canAfford = astralShards >= repeatCost;
                      return (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleSummon(10)}
                          className={`relative h-[44px] rounded-[4px] border-[1.5px] border-[#d9b465] bg-gradient-to-b from-[#2fa175] via-[#1b7b58] to-[#104e37] text-xs font-black text-white shadow-lg flex flex-col items-center justify-center transition-all ${
                            canAfford
                              ? 'cursor-pointer hover:brightness-110 active:scale-95'
                              : 'opacity-45 grayscale cursor-not-allowed'
                          }`}
                        >
                          <EmeraldButtonOrnament />
                          <span className="relative z-10 flex items-center gap-1 leading-none">
                            <img
                              src="/assets/items/gema_del_recuerdo.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="w-3.5 h-3.5 object-contain"
                            />
                            <span className="tabular-nums">{repeatCost}</span>
                          </span>
                          <span className="relative z-10 text-[10px] font-extrabold italic leading-none mt-0.5">
                            Retirar 10 veces
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>,
          document.getElementById('game-canvas') || document.body
        )}

      {/* =====================================================================
          MODAL PROBABILIDADES Y ELENCO DE LATENTES (6 HÉROES + ARMAMENTO)
         ===================================================================== */}
      {showRatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3">
          <div className="relative w-full max-w-[370px] rounded-[8px] border-2 border-[#a88a55] bg-gradient-to-b from-[#231912] to-[#0d0906] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#2e2016] to-[#3c2a1d] border-b border-[#8e7142]">
              <h3 className="font-serif text-sm font-black uppercase tracking-wider text-[#ffd978] flex items-center gap-1.5">
                <Dices className="w-4 h-4" />
                Probabilidades · {currentBanner.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowRatesModal(false)}
                aria-label="Cerrar probabilidades"
                className="w-6 h-6 rounded bg-[#140d08] border border-[#8e7142] flex items-center justify-center text-amber-100 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3.5 space-y-3 max-h-[70vh] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden text-xs">
              <p className="text-[11px] text-amber-100/85 leading-snug">
                {currentBanner.description}
              </p>

              <div className="space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between px-3 py-1.5 rounded bg-[#2d1308]/90 border border-[#ff7b3b]/60 text-orange-200">
                  <span className="font-black">UR (Ultra Raro)</span>
                  <span className="font-mono font-black">{(currentBanner.dropRates.UR * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 rounded bg-[#2b1f07]/90 border border-[#ffd147]/65 text-amber-200">
                  <span className="font-black">SSR (Súper Raro)</span>
                  <span className="font-mono font-black">{(currentBanner.dropRates.SSR * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 rounded bg-[#0e203d]/90 border border-[#60a5fa]/60 text-sky-200">
                  <span className="font-black">SR (Superraro)</span>
                  <span className="font-mono font-black">{(currentBanner.dropRates.SR * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 rounded bg-slate-900/90 border border-slate-600/70 text-slate-200">
                  <span className="font-black">R (Raro)</span>
                  <span className="font-mono font-black">{(currentBanner.dropRates.R * 100).toFixed(1)}%</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-[#ffd978]">
                  Héroes destacados ({featuredHeroes.length})
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {featuredHeroes.map((hero) => (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => {
                        setShowRatesModal(false);
                        setInspectingHero(hero);
                      }}
                      className="flex flex-col items-center gap-1 p-1 rounded-[5px] bg-[#160f0a] border border-[#5c492d]/80 cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                    >
                      <div className="w-full">
                        <HeroMenuIconCard entry={{ kind: 'hero', hero }} size="tray" />
                      </div>
                      <p className="w-full text-[9px] font-bold text-white truncate text-center">
                        {hero.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-sky-300">
                  Armamento incluido ({GACHA_WEAPONS.length})
                </h4>
                <div className="grid grid-cols-4 gap-1.5">
                  {GACHA_WEAPONS.map((w) => (
                    <div
                      key={w.id}
                      className={`rounded-[4px] border p-1 flex flex-col items-center text-center ${RARITY_CARD_BORDER[w.rarity]}`}
                    >
                      <img
                        src={w.icon}
                        alt={w.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-7 h-7 object-contain"
                      />
                      <p className="mt-0.5 text-[6.5px] font-bold text-white line-clamp-1">
                        {w.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL FICHA DEL HÉROE (PORTAL SOBRE BANNER O BANDEJA)
         ===================================================================== */}
      {inspectingHero &&
        createPortal(
          <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/84 backdrop-blur-sm p-3">
            <div className="relative w-full max-w-[365px] rounded-[8px] border-2 border-[#a88a55] bg-gradient-to-b from-[#231912] to-[#0d0906] shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#2e2016] to-[#3c2a1d] border-b border-[#8e7142]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`px-1.5 py-0.5 rounded-[3px] text-[9px] font-black border ${RARITY_BADGE[inspectingHero.rarity]}`}>
                    {inspectingHero.rarity}
                  </span>
                  <h3 className="font-serif text-sm font-black text-white truncate">
                    {inspectingHero.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingHero(null)}
                  aria-label="Cerrar ficha"
                  className="w-6 h-6 rounded bg-[#140d08] border border-[#8e7142] flex items-center justify-center text-amber-100 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-20 h-20 shrink-0">
                    <HeroMenuIconCard entry={{ kind: 'hero', hero: inspectingHero }} size="tray" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[11px] font-bold text-[#ffd978] leading-snug">
                      {inspectingHero.title}
                    </p>
                    <p className="text-[10.5px] font-bold text-stone-200">
                      {inspectingHero.heroClass} · {inspectingHero.attribute}
                    </p>
                    <p className="text-[10px] text-stone-300/85 italic leading-snug">
                      "{inspectingHero.quote}"
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-[5px] bg-[#140e09] border border-[#6e5735]/70 px-2.5 py-2 text-center font-mono tabular-nums">
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-stone-400">
                      <Heart className="w-2.5 h-2.5 text-rose-400" /> HP
                    </div>
                    <div className="text-xs font-black text-rose-300">{inspectingHero.stats.hp}</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-stone-400">
                      <Swords className="w-2.5 h-2.5 text-amber-400" /> ATK
                    </div>
                    <div className="text-xs font-black text-amber-300">{inspectingHero.stats.attack}</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-stone-400">
                      <Shield className="w-2.5 h-2.5 text-sky-400" /> DEF
                    </div>
                    <div className="text-xs font-black text-sky-300">{inspectingHero.stats.defense}</div>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[160px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  <h4 className="text-[9.5px] font-black uppercase tracking-wider text-[#ffd978]">
                    Habilidades
                  </h4>
                  {inspectingHero.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="rounded-[5px] bg-[#18110b] border border-[#5c492d]/80 p-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-white">
                        <span>{skill.name}</span>
                        <span className="text-[9.5px] font-normal text-sky-300">
                          {skill.cooldown === 0 ? 'Básica' : `Recarga: ${skill.cooldown}T`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-stone-300 leading-snug">
                        {skill.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.getElementById('game-canvas') || document.body
        )}
    </div>
  );
};
