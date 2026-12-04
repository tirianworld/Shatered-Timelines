import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Swords } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { HERO_SKINS_BY_HERO, normalizeSkinHeroId } from '../data/heroSkins';
import type { Hero } from '../types/game';
import { normalizeSkinHeroId as normalizeSkinHeroIdFn } from '../data/heroSkins';

/**
 * Tienda de trajes al estilo del Costume Shop de 7DS: Grand Cross.
 * Fondo ilustrado + orlas, marcos y botones dorados (assets en /assets/skinshop),
 * cristal de la suerte como divisa, escaparate del héroe y cuadrícula de trajes
 * con rebaja y sellos de posesión/uso.
 */

const SALE_PERCENT = 40;

const ASSETS = {
  panel: '/assets/skinshop/panel_bg.jpg',
  stage: '/assets/skinshop/stage_bg.jpg',
  stageRunesGlow: '/assets/skinshop/stage_runes_glow.webp',
  cardFrame: '/assets/skinshop/card_frame.svg?v=3',
  cardBg: '/assets/skinshop/card_bg.svg?v=3',
  button: '/assets/skinshop/btn_gold.svg',
  gem: '/assets/skinshop/gem_crystal.svg',
  titlePlate: '/assets/skinshop/title_plate.svg',
  ring: '/assets/skinshop/ring_frame.svg',
  discount: '/assets/skinshop/badge_discount.svg',
  corner: '/assets/skinshop/corner_ornament.svg',
  diamond: '/assets/skinshop/diamond_gold.svg',
};

// Foco del escaparate: se apaga al cambiar de héroe o traje y vuelve a encenderse.
const LIGHTS_OFF_MS = 340;
const LIGHTS_ON_MS = 620;

const pad2 = (value: number) => String(value).padStart(2, '0');

const msToMidnight = () => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return Math.max(0, end.getTime() - now.getTime());
};

const formatCountdown = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
};

/** Franja de rebaja de temporada de la sastrería. */
const SaleBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [remaining, setRemaining] = useState(msToMidnight);

  useEffect(() => {
    const timer = setInterval(() => setRemaining(msToMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={`relative z-10 mx-2.5 h-[22px] shrink-0 overflow-hidden rounded-[6px] border border-[#d8ab55] bg-[linear-gradient(90deg,#3a1c46_0%,#6b2b57_22%,#8c2f4d_50%,#6b2b57_78%,#3a1c46_100%)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[#ffd8f2]/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#ffeec2]/80 bg-[#ffeec2]/20"
      />
      <div className="relative z-10 flex h-full items-center justify-between gap-2 px-3.5">
        <span className="whitespace-nowrap text-[7.5px] font-black uppercase leading-none tracking-[0.1em] text-[#ffd8f2] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          Rebaja de temporada · -{SALE_PERCENT}%
        </span>
        <span className="whitespace-nowrap font-mono tabular-nums text-[8px] font-black leading-none text-[#f7e7a3] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          {formatCountdown(remaining)}
        </span>
      </div>
    </div>
  );
};

const skinPrice = (heroIndex: number, skinIndex: number) => {
  const base = 40 + skinIndex * 20 + heroIndex * 5;
  const discounted = Math.max(1, Math.round(base * (1 - SALE_PERCENT / 100)));
  return { base, discounted };
};

interface SkinShopViewProps {
  onClose: () => void;
}

export const SkinShopView: React.FC<SkinShopViewProps> = ({ onClose }) => {
  const {
    heroes,
    summonCrystals,
    addCrystals,
    isSkinUnlocked,
    unlockHeroSkin,
    equipHeroSkin,
    getEquippedSkinId,
    navigateTo,
    setPendingMissionLaunch,
    setHeroes,
    getEquippedSkinId: getEquippedSkinIdCtx,
  } = useGame();

  const heroEntries = useMemo(
    () =>
      Object.keys(HERO_SKINS_BY_HERO).map((heroKey, index) => {
        const hero = heroes.find((h) => normalizeSkinHeroId(h.id) === heroKey);
        const skins = HERO_SKINS_BY_HERO[heroKey] ?? [];
        return {
          key: heroKey,
          index,
          name: hero?.name ?? heroKey.replace(/_/g, ' '),
          portrait: hero?.portrait ?? skins[0]?.portrait ?? '',
          skins,
        };
      }),
    [heroes]
  );

  const [activeHeroKey, setActiveHeroKey] = useState<string>(heroEntries[0]?.key ?? '');
  const [activeSkinId, setActiveSkinId] = useState<string>(heroEntries[0]?.skins[0]?.id ?? 'clasico');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const activeHero = heroEntries.find((entry) => entry.key === activeHeroKey) ?? heroEntries[0];
  const activeSkin =
    activeHero?.skins.find((skin) => skin.id === activeSkinId) ?? activeHero?.skins[0] ?? null;
  const activeSkinIndex = activeHero && activeSkin
    ? Math.max(0, activeHero.skins.findIndex((skin) => skin.id === activeSkin.id))
    : 0;
  const price = skinPrice(activeHero?.index ?? 0, activeSkinIndex);

  const isOwned = activeHero && activeSkin ? isSkinUnlocked(activeHero.key, activeSkin.id) : false;
  const isEquipped =
    activeHero && activeSkin ? getEquippedSkinId(activeHero.key) === activeSkin.id : false;
  const isEvolutionLocked = Boolean(activeSkin?.unlockedByEvolution);
  const canBuy = Boolean(activeHero && activeSkin) && !isOwned && !isEvolutionLocked;
  const canAfford = summonCrystals >= price.discounted;

  const handleSelectHero = (heroKey: string) => {
    sound.playSFX('click');
    const entry = heroEntries.find((item) => item.key === heroKey);
    if (!entry) return;
    setActiveHeroKey(entry.key);
    setActiveSkinId(entry.skins[0]?.id ?? 'clasico');
    setIsConfirmOpen(false);
  };

  const handleSelectSkin = (skinId: string) => {
    sound.playSFX('click');
    setActiveSkinId(skinId);
  };

  const handleEquip = () => {
    if (!activeHero || !activeSkin) return;
    if (equipHeroSkin(activeHero.key, activeSkin.id)) {
      sound.playSFX('chime');
    } else {
      sound.playSFX('hurt');
    }
  };

  const handlePurchase = () => {
    if (!activeHero || !activeSkin) return;
    if (!canBuy || !canAfford) {
      sound.playSFX('hurt');
      return;
    }
    addCrystals(-price.discounted);
    unlockHeroSkin(activeHero.key, activeSkin.id);
    equipHeroSkin(activeHero.key, activeSkin.id);
    sound.playSFX('coin');
    setIsConfirmOpen(false);
  };

  const handlePrimaryAction = () => {
    if (!activeSkin) return;
    if (isEquipped) {
      sound.playSFX('click');
      return;
    }
    if (isOwned) {
      handleEquip();
      return;
    }
    if (isEvolutionLocked) {
      sound.playSFX('hurt');
      return;
    }
    sound.playSFX('click');
    setIsConfirmOpen(true);
  };

  const primaryLabel = isEquipped
    ? 'TRAJE EN USO'
    : isOwned
    ? 'EQUIPAR TRAJE'
    : isEvolutionLocked
    ? 'SE DESBLOQUEA AL ASCENDER'
    : `ADQUIRIR · ${price.discounted}`;

  const isPrimaryDisabled = isEquipped || isEvolutionLocked;

  // Foco del escaparate: se apaga al cambiar de héroe o traje y se enciende de
  // nuevo cuando el arte nuevo ya está decodificado (con un mínimo de oscuro).
  // El escaparate muestra un traje retrasado para que el sprite solo cambie
  // mientras la luz está apagada.
  const [shownStage, setShownStage] = useState({ heroKey: activeHeroKey, skinId: activeSkinId });
  const shownHero =
    heroEntries.find((entry) => entry.key === shownStage.heroKey) ?? activeHero;
  const shownSkin =
    shownHero?.skins.find((skin) => skin.id === shownStage.skinId) ??
    shownHero?.skins[0] ??
    null;
  const stageKey = `${activeHeroKey}:${activeSkin?.id ?? 'none'}`;
  const [lightsOff, setLightsOff] = useState(false);
  const stageKeyRef = useRef(stageKey);

  useEffect(() => {
    if (stageKeyRef.current === stageKey) return;
    stageKeyRef.current = stageKey;
    setLightsOff(true);

    const swapStage = () => {
      setShownStage({ heroKey: activeHeroKey, skinId: activeSkinId });
      setLightsOff(false);
    };

    let cancelled = false;
    let revealTimer = 0;
    const revealStage = () => {
      // El sprite se cambia cuando la luz ya está apagada; despues vuelve la luz.
      revealTimer = window.setTimeout(() => {
        if (!cancelled) swapStage();
      }, LIGHTS_OFF_MS);
    };
    // Si el arte tarda o falla, el foco no se queda apagado.
    const guard = window.setTimeout(revealStage, 900);
    const onReady = () => {
      window.clearTimeout(guard);
      if (!cancelled) revealStage();
    };

    const preload = new Image();
    preload.referrerPolicy = 'no-referrer';
    preload.src = activeSkin?.combat.idle ?? '';
    if (typeof preload.decode === 'function') {
      preload.decode().then(onReady).catch(onReady);
    } else if (preload.complete) {
      onReady();
    } else {
      preload.addEventListener('load', onReady, { once: true });
      preload.addEventListener('error', onReady, { once: true });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(guard);
      window.clearTimeout(revealTimer);
    };
  }, [stageKey, activeSkin?.combat.idle, activeHeroKey, activeSkinId]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden pb-[54px] text-[#f3e9d2] select-none">
      {/* Fondo ilustrado de la sastrería */}
      <img
        src={ASSETS.panel}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-[#070513]/58" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(7,5,19,0.75),transparent)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(0deg,rgba(7,5,19,0.85),transparent)]" />

      {/* Orla de esquinas */}
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-20 h-[52px] w-[52px]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 z-20 h-[52px] w-[52px] [transform:scaleX(-1)]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[50px] left-0 z-20 h-[52px] w-[52px] [transform:scaleY(-1)]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[50px] right-0 z-20 h-[52px] w-[52px] [transform:scale(-1,-1)]"
      />

      <header className="relative z-10 px-8 pb-1 pt-2">
        <div className="relative h-[44px]">
          <img
            src={ASSETS.titlePlate}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-fill"
          />
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-8 leading-none">
            <p className="font-serif text-[7px] font-black uppercase tracking-[0.22em] text-[#c9a353]">
              Sastrería arcana
            </p>
            <h2 className="mt-[2px] font-serif text-[12.5px] font-black uppercase tracking-[0.06em] text-[#fdf3d9] drop-shadow-[0_1px_0_#0a0718]">
              Tienda de trajes
            </h2>
          </div>
        </div>
      </header>

      <SaleBanner className="mb-1.5" />

      {/* Héroe seleccionado */}
      <div className="relative z-10 mt-2 flex gap-1.5 overflow-x-auto px-2.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {heroEntries.map((entry) => {
          const isActive = entry.key === activeHeroKey;
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => handleSelectHero(entry.key)}
              className={`flex w-[44px] shrink-0 flex-col items-center gap-0.5 focus-visible:outline-none ${
                isActive ? '' : 'opacity-75 hover:opacity-100'
              }`}
              title={entry.name}
            >
              <span
                className={`relative h-[34px] w-[34px] transition-transform ${
                  isActive ? 'scale-105 drop-shadow-[0_0_9px_rgba(255,238,194,0.7)]' : ''
                }`}
              >
                <span className="absolute inset-[4px] overflow-hidden rounded-full bg-[#120d2c]">
                  {entry.portrait ? (
                    <img
                      src={entry.portrait}
                      alt={entry.name}
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        const img = event.currentTarget;
                        const fallback = entry.skins[0]?.portrait;
                        if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
                      }}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : null}
                </span>
                <img
                  src={ASSETS.ring}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full"
                />
              </span>
              <span
                className={`w-full truncate text-center text-[6px] font-black uppercase tracking-wide ${
                  isActive ? 'text-[#fff6da]' : 'text-[#b7abd8]'
                }`}
              >
                {entry.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Escaparate del traje: margen propio, marco ornamentado y fondo sin recortes */}
      <div className="relative z-10 mx-3 mt-1 h-[224px] shrink-0">
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={ASSETS.stage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Capa emisiva dedicada de iluminación en runas y trazos del círculo arcano */}
          <img
            src={ASSETS.stageRunesGlow}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-80 mix-blend-screen"
          />
          <img
            src={ASSETS.stageRunesGlow}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full animate-pulse object-cover object-center mix-blend-screen drop-shadow-[0_0_8px_rgba(253,230,138,0.85)] [animation-duration:3.6s]"
          />

          {/* Haz de luz animado */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[74%] animate-pulse bg-[linear-gradient(180deg,rgba(228,220,255,0.24)_0%,rgba(180,160,255,0.08)_48%,transparent_100%)] [animation-duration:6.5s] [clip-path:polygon(41%_0,59%_0,88%_100%,12%_100%)]" />

          {/* Halo del círculo de invocación */}
          <div className="pointer-events-none absolute bottom-[1%] left-1/2 h-[58px] w-[62%] -translate-x-1/2 animate-pulse rounded-full bg-[#a98bff]/25 blur-xl [animation-duration:4.5s]" />

          {/* Luz giratoria proyectada en el suelo del círculo (shader) */}
          <div className="pointer-events-none absolute bottom-[2px] left-1/2 w-[248px] -translate-x-1/2">
            <div className="relative h-[88px] w-full [transform:scaleY(0.4)]">
              <div className="absolute inset-0 animate-spin rounded-full bg-[conic-gradient(from_0deg,rgba(150,120,255,0)_0deg,rgba(150,120,255,0.5)_38deg,rgba(226,214,255,0.3)_86deg,rgba(150,120,255,0)_150deg,rgba(150,120,255,0)_360deg)] blur-[3px] [animation-duration:16s]" />
              <div className="absolute inset-[6px] animate-spin rounded-full bg-[conic-gradient(from_180deg,rgba(255,238,194,0)_0deg,rgba(255,238,194,0.34)_26deg,rgba(255,238,194,0)_70deg,rgba(255,238,194,0)_360deg)] blur-[2px] [animation-direction:reverse] [animation-duration:9s]" />
              <div className="absolute inset-0 rounded-full border border-[#b79bff]/25" />
            </div>
          </div>

          {/* Chispas flotantes */}
          <span className="pointer-events-none absolute left-[15%] top-[26%] h-[3px] w-[3px] animate-ping rounded-full bg-[#ffeec2] [animation-delay:0.3s] [animation-duration:3.8s]" />
          <span className="pointer-events-none absolute left-[31%] top-[52%] h-[2px] w-[2px] animate-ping rounded-full bg-[#fff6da] [animation-delay:1.4s] [animation-duration:4.6s]" />
          <span className="pointer-events-none absolute right-[24%] top-[34%] h-[3px] w-[3px] animate-ping rounded-full bg-[#e8c88a] [animation-delay:2.1s] [animation-duration:4.2s]" />
          <span className="pointer-events-none absolute right-[13%] top-[62%] h-[2px] w-[2px] animate-ping rounded-full bg-[#ffeec2] [animation-delay:0.9s] [animation-duration:5.2s]" />
          <span className="pointer-events-none absolute left-[46%] top-[16%] h-[2px] w-[2px] animate-ping rounded-full bg-white [animation-delay:2.8s] [animation-duration:4.8s]" />

          {/* Héroe sobre el círculo central */}
          {shownSkin ? (
            <div className="pointer-events-none absolute bottom-[40px] left-1/2 -translate-x-1/2 translate-y-[10%]">
              <img
                src={shownSkin.combat.idle}
                alt={shownSkin.name}
                referrerPolicy="no-referrer"
                className="animate-hero-idle-stand h-[158px] w-auto object-contain object-bottom drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]"
              />
            </div>
          ) : null}

          {/* Datos del atuendo */}
          <div className="absolute inset-y-0 left-0 z-10 flex w-[44%] flex-col justify-center gap-1 px-2.5 py-2">
            <div className="flex items-center gap-1">
              <span className="bg-[#0d0a20]/75 px-1 py-[1px] text-[6px] font-black uppercase tracking-[0.12em] text-[#f5d98a]">
                Atuendo
              </span>
              <span
                className={`text-[6.5px] font-black uppercase tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] ${
                  isEquipped
                    ? 'text-[#7ee2b8]'
                    : isOwned
                    ? 'text-[#8fe6ff]'
                    : 'text-[#ffa8a8]'
                }`}
              >
                {isEquipped ? 'En uso' : isOwned ? 'En posesión' : isEvolutionLocked ? 'Ascenso' : 'En venta'}
              </span>
            </div>

            <p className="font-serif text-[13px] font-black leading-[1.05] text-[#fdf3d9] drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
              {shownSkin?.name ?? 'Sin trajes'}
            </p>
            <p className="text-[7px] font-bold uppercase leading-tight tracking-[0.1em] text-[#e8c88a] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {shownSkin?.subtitle}
            </p>
            <p className="text-[7.5px] font-semibold leading-snug text-[#e6ddf7] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {shownSkin?.bonus}
            </p>
            <p className="truncate text-[6.5px] font-bold leading-snug text-[#c9bfe6] drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
              {shownSkin?.description}
            </p>

            {shownSkin && (
              <button
                type="button"
                onClick={() => {
                  if (!activeHero || !shownSkin) return;

                  // Héroe temporal de un solo uso: clonar al héroe del escaparate,
                  // subirlo a Nv.60 y dejar la skin que se está probando equipada.
                  const canonicalId = activeHero.key;
                  const sourceHero = heroes.find((h) => normalizeSkinHeroIdFn(h.id) === canonicalId);
    const baseRaw = sourceHero ?? null;
    const base = {
      id: baseRaw?.id ?? canonicalId,
      name: baseRaw?.name ?? activeHero.name,
      title: baseRaw?.title ?? '',
      rarity: (baseRaw?.rarity as Hero['rarity']) ?? 'SR',
      attribute: (baseRaw?.attribute as Hero['attribute']) ?? 'Neutral',
      alliance: (baseRaw?.alliance as Hero['alliance']) ?? '',
      heroClass: (baseRaw?.heroClass as Hero['heroClass']) ?? '',
      bio: baseRaw?.bio ?? '',
      quote: baseRaw?.quote ?? '',
      skills: baseRaw?.skills ?? [],
      equipped: baseRaw?.equipped ?? {},
      level: baseRaw?.level ?? 1,
      currentXp: baseRaw?.currentXp ?? 0,
      xpToNextLevel: baseRaw?.xpToNextLevel ?? 100,
      stars: baseRaw?.stars ?? 4,
      stats: (baseRaw?.stats as Hero['stats']) ?? { hp: 1000, maxHp: 1000, attack: 200, defense: 150, speed: 100, critRate: 0, critDamage: 1.5 },
      portrait: baseRaw?.portrait ?? '',
    };

    const level60Mult = Math.pow(1.08, 59);
    const tempHero: Hero = {
      ...base,
      id: `tmp_${shownSkin.id}_${Date.now()}`,
      name: base.name,
      level: 60,
      currentXp: 0,
      xpToNextLevel: 100,
      stars: Math.max(4, base.stars ?? 4),
      equipped: {},
      portrait: base.portrait ?? shownSkin.portrait ?? base.portrait ?? '',
      stats: {
        maxHp: Math.round((base.stats?.maxHp ?? 1000) * level60Mult),
        hp: Math.round((base.stats?.maxHp ?? 1000) * level60Mult),
        attack: Math.round((base.stats?.attack ?? 200) * level60Mult),
        defense: Math.round((base.stats?.defense ?? 150) * level60Mult),
        speed: base.stats?.speed ?? 100,
        critRate: base.stats?.critRate ?? 0,
        critDamage: base.stats?.critDamage ?? 1.5,
      },
    };

    const tempId = tempHero.id;
    setHeroes((prev) => [...prev, tempHero]);

    // Usar ese héroe temporal como usuario de la skin probada.
    equipHeroSkin(canonicalId, shownSkin.id);

    // Empaquetar equipo temporal de 1 héroe y saltar directamente al combate,
    // sin pasar por la pantalla de selección de héroes.
    setPendingMissionLaunch({
      missionId: 'training_dummy',
      destination: 'combat',
      difficultyTier: 1,
      heroIds: [tempId],
    });
    navigateTo('combat');
                }}
                className="mt-1 w-full rounded-[4px] border-2 border-[#c9a353]/70 bg-[#0d0a20]/70 px-2 py-[2px] text-[5.5px] font-black uppercase tracking-[0.12em] text-[#e8c88a] transition-transform active:translate-y-[1px] hover:bg-[#1a1436] hover:text-[#fff6da]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Swords className="h-3 w-3" />
                  <span>Probar en campo de entrenamiento con heroe temporal Nv.60</span>
                </span>
              </button>
            )}
          </div>

          {/* Viñeta suave para que el borde del arte no corte en seco */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-[linear-gradient(180deg,rgba(7,5,19,0.55),transparent)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-[linear-gradient(0deg,rgba(7,5,19,0.35),transparent)]" />

          {/* Foco del escaparate: se apaga al cambiar de traje/héroe y vuelve a encenderse */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[#05030c]"
            style={{
              opacity: lightsOff ? 0.97 : 0,
              transition: lightsOff
                ? `opacity ${LIGHTS_OFF_MS}ms ease-in`
                : `opacity ${LIGHTS_ON_MS}ms ease-out`,
            }}
          />
        </div>

        {/* Marco dorado con esquinas ornamentadas */}
        <div className="pointer-events-none absolute inset-0 border border-[#c9a353]/75" />
        <div className="pointer-events-none absolute inset-[4px] border border-[#c9a353]/20" />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -left-px -top-px h-8 w-8"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-px -top-px h-8 w-8 [transform:scaleX(-1)]"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px -left-px h-8 w-8 [transform:scaleY(-1)]"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px -right-px h-8 w-8 [transform:scale(-1,-1)]"
        />
        <img
          src={ASSETS.diamond}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] left-1/2 h-5 w-5 -translate-x-1/2"
        />
        <img
          src={ASSETS.diamond}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[8px] left-1/2 h-[14px] w-[14px] -translate-x-1/2"
        />
      </div>

      {/* Cuadrícula de trajes */}
      <div className="relative z-10 mt-1.5 min-h-0 flex-1 px-2.5">
        <div
          className={`grid h-full grid-cols-3 auto-rows-max gap-2 overflow-y-auto px-0.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            (activeHero?.skins.length ?? 0) <= 3 ? 'content-center' : 'content-start'
          }`}
        >
          {activeHero?.skins.map((skin, index) => {
            const owned = isSkinUnlocked(activeHero.key, skin.id);
            const equipped = getEquippedSkinId(activeHero.key) === skin.id;
            const selected = skin.id === activeSkin?.id;
            const locked = Boolean(skin.unlockedByEvolution);
            const skinCost = skinPrice(activeHero.index, index);

            return (
              <div
                key={skin.id}
                className="animate-skinshop-card-float w-full"
                style={{ animationDelay: `${index * 0.45}s` }}
              >
                <button
                  type="button"
                  onClick={() => handleSelectSkin(skin.id)}
                  className={`relative block w-full aspect-[3/4] overflow-hidden rounded-[10px] shadow-[0_3px_0_rgba(0,0,0,0.55)] transition-transform active:translate-y-[1px] focus-visible:outline-none ${
                    selected ? 'drop-shadow-[0_0_10px_rgba(255,238,194,0.55)]' : ''
                  }`}
                  title={skin.name}
                >
                <img
                  src={ASSETS.cardBg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
                <span
                  className={`absolute inset-[9px] overflow-hidden rounded-[4px] bg-[#0b0820] ${
                    owned ? 'ring-1 ring-[#5fd0a8]/70' : ''
                  }`}
                >
                  <img
                    src={skin.combat.idle}
                    alt={skin.name}
                    referrerPolicy="no-referrer"
                    style={{ animationDelay: `${index * 0.35}s` }}
                    className="animate-skinshop-sprite-bob h-[103%] w-full object-cover object-top"
                  />
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(7,5,19,0.95))]" />

                  {locked ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#070513]/72">
                      <Lock className="h-4 w-4 text-[#e8c88a]" />
                    </span>
                  ) : null}

                  {equipped ? (
                    <span className="absolute right-1 top-1 rounded-[2px] bg-[#2f855a] px-1 py-[1px] text-[5.5px] font-black leading-none text-white">
                      EN USO
                    </span>
                  ) : owned ? (
                    <span className="absolute right-1 top-1 flex items-center rounded-[2px] bg-[#1d4ed8]/90 px-1 py-[1px] text-white">
                      <Check className="h-2 w-2" strokeWidth={4} />
                    </span>
                  ) : null}

                  <span className="absolute inset-x-0 bottom-[10px] z-10 px-1.5 text-left">
                    <span className="block truncate text-[6px] font-black uppercase leading-tight text-[#fff6da]">
                      {skin.shortName ?? skin.name}
                    </span>
                    {owned ? (
                      <span className="block text-[5.5px] font-black uppercase leading-none text-[#7ee2b8]">
                        En posesión
                      </span>
                    ) : locked ? (
                      <span className="block text-[5.5px] font-black uppercase leading-none text-[#e8c88a]">
                        Ascenso
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5">
                        <img src={ASSETS.gem} alt="" aria-hidden="true" className="h-2 w-2" />
                        <span className="font-mono tabular-nums text-[6.5px] font-black leading-none text-[#d8f6ff]">
                          {skinCost.discounted}
                        </span>
                        <span className="font-mono tabular-nums text-[5.5px] leading-none text-[#9d93c9] line-through">
                          {skinCost.base}
                        </span>
                      </span>
                    )}
                  </span>
                </span>

                <img
                  src={ASSETS.cardFrame}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />

                {!owned && !locked ? (
                  <span className="pointer-events-none absolute -left-[2px] top-0 h-[26px] w-[52px]">
                    <img
                      src={ASSETS.discount}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-fill"
                    />
                    <span className="relative z-10 flex h-full w-full items-center justify-start pl-[7px] pr-4 text-[5.5px] font-black leading-none tracking-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                      -{SALE_PERCENT}%
                    </span>
                  </span>
                ) : null}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra de acción */}
      <div className="relative z-10 mt-1 shrink-0 px-2.5 pb-2 pt-1">
        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={isPrimaryDisabled}
          className="relative h-[40px] w-full transition-transform active:translate-y-[2px] disabled:active:translate-y-0"
        >
          <img
            src={ASSETS.button}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-fill ${
              isPrimaryDisabled ? 'opacity-60 grayscale-[0.65]' : ''
            }`}
          />
          <span
            className={`relative z-10 flex h-full items-center justify-center px-8 text-[9.5px] font-black uppercase tracking-[0.1em] drop-shadow-[0_1px_0_rgba(255,246,216,0.45)] ${
              isPrimaryDisabled ? 'text-[#e6dcf5]' : 'text-[#2a1503]'
            }`}
          >
            {primaryLabel}
          </span>
        </button>
      </div>

      {/* Confirmación de compra */}
      {isConfirmOpen && activeSkin && activeHero ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#05030f]/80 px-5 backdrop-blur-[2px]">
          <div className="relative w-full max-w-[300px] overflow-hidden rounded-[12px] border-2 border-[#d8ab55] bg-[linear-gradient(180deg,#2b2260_0%,#171134_58%,#0b0820_100%)] p-3 shadow-[0_0_30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <img
              src={ASSETS.corner}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -left-1 -top-1 h-9 w-9 opacity-80"
            />
            <img
              src={ASSETS.corner}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1 h-9 w-9 opacity-80 [transform:scaleX(-1)]"
            />

            <p className="text-center text-[7.5px] font-black uppercase tracking-[0.22em] text-[#c9a353]">
              Confirmar adquisición
            </p>

            <div className="relative mx-auto mt-2 h-[104px] w-[88px]">
              <span className="absolute inset-0 overflow-hidden rounded-[8px] bg-[radial-gradient(80%_80%_at_50%_20%,#5b4aa8,#0e0a22)]">
                <img
                  src={activeSkin.levelArt}
                  alt={activeSkin.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-bottom"
                />
              </span>
              <img
                src={ASSETS.cardFrame}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
            </div>

            <p className="mt-2 text-center font-serif text-[12px] font-black leading-tight text-[#fdf3d9]">
              {activeSkin.name}
            </p>
            <p className="text-center text-[7px] font-bold uppercase tracking-[0.1em] text-[#b5aada]">
              {activeSkin.subtitle}
            </p>

            <div className="mt-2 flex items-center justify-between rounded-[5px] border border-[#c9a353]/40 bg-[#0a0720]/80 px-2 py-1">
              <span className="text-[7.5px] font-black uppercase tracking-wide text-[#9d93c9]">
                Cristales
              </span>
              <span className="flex items-center gap-1">
                <span className="font-mono tabular-nums text-[8px] text-[#9d93c9] line-through">
                  {price.base}
                </span>
                <img src={ASSETS.gem} alt="" aria-hidden="true" className="h-3.5 w-3.5" />
                <span
                  className={`font-mono tabular-nums text-[10px] font-black ${
                    canAfford ? 'text-[#d8f6ff]' : 'text-[#ff8f8f]'
                  }`}
                >
                  {price.discounted}
                </span>
              </span>
            </div>

            <p className="mt-1 text-center text-[6.5px] font-semibold text-[#9d93c9]">
              {canAfford
                ? `Saldo después: ${(summonCrystals - price.discounted).toLocaleString('es-ES')}`
                : 'No tienes cristales suficientes.'}
            </p>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsConfirmOpen(false);
                }}
                className="rounded-[5px] border-2 border-[#6b5aa8] bg-[#221a49] py-1.5 text-[8px] font-black uppercase tracking-wide text-[#cfc6ee] transition-transform active:translate-y-[1px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handlePurchase}
                disabled={!canAfford}
                className="rounded-[5px] border-2 border-[#f7ebc3] bg-[linear-gradient(180deg,#f6dfa6,#e0b463_45%,#b4832f)] py-1.5 text-[8px] font-black uppercase tracking-wide text-[#2a1503] shadow-[0_2px_0_#4a2a08] transition-transform active:translate-y-[1px] disabled:opacity-45"
              >
                Comprar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
