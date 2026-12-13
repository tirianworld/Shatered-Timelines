import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeGetJSON, safeStorage } from '../utils/storage';
import { HERO_FULL_ART_MAP } from './HeroAffinityModal';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { useModularPropCutout } from '../utils/modularPropCutout';
import {
  FARM_SPECIES,
  FARM_SPECIES_ORDER,
  loadSanctuaryCityState,
  saveSanctuaryCityState,
  type FarmSpeciesId,
  type SanctuaryCityState,
} from '../data/sanctuaryCityData';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Paintbrush,
  Plus,
  Sparkles,
  Sun,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';

type FarmThemeId = 'morning' | 'sunset' | 'night';

interface FarmThemeSpec {
  id: FarmThemeId;
  name: string;
  subtitle: string;
  overlayStyle: string;
}

const FARM_THEMES: Record<FarmThemeId, FarmThemeSpec> = {
  morning: {
    id: 'morning',
    name: 'Mañana Soleada en Icespear',
    subtitle: 'Brisa fresca y luz dorada sobre los corrales',
    overlayStyle: 'radial-gradient(circle at 25% 20%, rgba(254,240,138,0.18), transparent 65%)',
  },
  sunset: {
    id: 'sunset',
    name: 'Atardecer de Cosecha',
    subtitle: 'Cielos ámbar y pastos cálidos al caer la tarde',
    overlayStyle:
      'radial-gradient(circle at 75% 25%, rgba(251,146,60,0.28), rgba(124,45,18,0.22) 70%)',
  },
  night: {
    id: 'night',
    name: 'Velada Nocturna del Corral',
    subtitle: 'Luz de luna azulada y faroles cálidos del establo',
    overlayStyle:
      'radial-gradient(circle at 30% 35%, rgba(253,224,71,0.12), rgba(15,23,42,0.52) 70%)',
  },
};

const FARM_CUSTOM_KEY = 'cdd_granja_custom_v1';
const FARM_GREETED_KEY = 'cdd_granja_greeted_v1';

const STAGE_W = 1280;
const STAGE_H = 720;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 1.6;

interface FarmCustomState {
  theme: FarmThemeId;
  slots: [string | null, string | null];
}

interface ResolvedKeeper {
  id: string;
  name: string;
  portrait: string;
}

const FARM_KEEPER_SPOTS = [
  {
    index: 0 as const,
    label: 'Junto al Establo',
    roleBadge: 'Cuidando el ganado',
    defaultHeroId: 'smurph_draco',
    leftPct: 33.0,
    topPct: 62.0,
    heightPct: 30,
    zIndex: 14,
    animStyle: 'farmKeeperWalk0 11s ease-in-out infinite',
    line: '¡Con un poco de chispa dracónica el heno siempre está seco y tibio!',
  },
  {
    index: 1 as const,
    label: 'En los Corrales',
    roleBadge: 'Repartiendo pienso',
    defaultHeroId: 'giovani',
    leftPct: 62.0,
    topPct: 63.0,
    heightPct: 31,
    zIndex: 14,
    animStyle: 'farmKeeperWalk1 13s ease-in-out infinite',
    line: 'Nuestros animales están bien alimentados y listos para dar cosecha.',
  },
] as const;

const ANIMAL_ROAM_SPOTS: ReadonlyArray<{
  leftPct: number;
  topPct: number;
  anim: string;
  scale: number;
}> = [
  { leftPct: 44, topPct: 72, anim: 'farmAnimalRoam0 8s ease-in-out infinite', scale: 1.0 },
  { leftPct: 54, topPct: 77, anim: 'farmAnimalRoam1 9.5s ease-in-out infinite', scale: 0.92 },
  { leftPct: 72, topPct: 73, anim: 'farmAnimalRoam2 10.5s ease-in-out infinite', scale: 1.05 },
  { leftPct: 80, topPct: 78, anim: 'farmAnimalRoam3 7.5s ease-in-out infinite', scale: 0.9 },
];

const getTodayKey = (): string => new Date().toISOString().slice(0, 10);

const FarmKeeperSpot: React.FC<{
  hero: ResolvedKeeper | null;
  spot: (typeof FARM_KEEPER_SPOTS)[number];
  hasDailyGift: boolean;
  onTap: (hero: ResolvedKeeper, spot: (typeof FARM_KEEPER_SPOTS)[number]) => void;
}> = ({ hero, spot, hasDailyGift, onTap }) => {
  const artSrc = hero ? HERO_FULL_ART_MAP[hero.id] || hero.portrait : '';
  const finalSrc = useCleanTrimmedSprite(artSrc) || artSrc;

  if (!hero) return null;

  return (
    <button
      type="button"
      onClick={() => onTap(hero, spot)}
      style={{
        left: `${spot.leftPct}%`,
        top: `${spot.topPct}%`,
        height: `${spot.heightPct}%`,
        zIndex: spot.zIndex,
        transform: 'translate(-50%, -50%)',
        animation: spot.animStyle,
      }}
      title={`${hero.name} · ${spot.roleBadge}`}
      className="group absolute w-[14%] flex flex-col items-center justify-end cursor-pointer focus:outline-none hover:brightness-110 transition-[filter]"
    >
      <div className="mb-1 px-2 py-[2px] rounded-full border border-[#240F04] bg-[#FFFAF0]/95 text-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.75)] flex items-center gap-1 whitespace-nowrap">
        <span className="font-serif font-black text-[9.5px] leading-none">{hero.name}</span>
        {hasDailyGift && (
          <span className="w-2 h-2 rounded-full bg-[#22C55E] border border-[#14532D] animate-pulse shrink-0" />
        )}
      </div>
      <img
        src={finalSrc}
        alt={hero.name}
        draggable={false}
        style={{ animation: 'farmStepBob 0.7s ease-in-out infinite' }}
        className="w-full h-[84%] object-contain object-bottom drop-shadow-[0_10px_14px_rgba(0,0,0,0.85)] pointer-events-none"
      />
    </button>
  );
};

export const GranjaInteriorView: React.FC = () => {
  const { heroes, gold, addGold, addInventoryItem, goBack, navigateTo } = useGame();

  const [cityState, setCityState] = useState<SanctuaryCityState>(() => loadSanctuaryCityState());

  // Buscar granjas construidas; si hay varias, combinar especies desbloqueadas y usar la activa
  const farmBuildings = useMemo(
    () => cityState.buildings.filter((b) => b.buildingId === 'granja'),
    [cityState.buildings]
  );

  const primaryFarm = farmBuildings[0] ?? null;
  const farmLevel = primaryFarm ? Math.max(1, primaryFarm.level) : 1;

  const unlockedSpecies: FarmSpeciesId[] = useMemo(() => {
    const set = new Set<FarmSpeciesId>(['gallinas']);
    for (const fb of farmBuildings) {
      for (const sp of fb.farmUnlockedSpecies ?? []) {
        set.add(sp);
      }
    }
    return FARM_SPECIES_ORDER.filter((sp) => set.has(sp));
  }, [farmBuildings]);

  const activeSpecies: FarmSpeciesId =
    primaryFarm?.farmActiveSpecies && unlockedSpecies.includes(primaryFarm.farmActiveSpecies)
      ? primaryFarm.farmActiveSpecies
      : unlockedSpecies[0] || 'gallinas';

  const activeSpeciesDef = FARM_SPECIES[activeSpecies];

  // Mostrar los animales de la especie seleccionada (y si hay más granjas con distintas activas, mostrarlas también)
  const visibleAnimalSpecies: FarmSpeciesId[] = useMemo(() => {
    const set = new Set<FarmSpeciesId>([activeSpecies]);
    for (const fb of farmBuildings) {
      if (fb.farmActiveSpecies) set.add(fb.farmActiveSpecies);
    }
    return Array.from(set);
  }, [activeSpecies, farmBuildings]);

  const availableKeepers: ResolvedKeeper[] = useMemo(() => {
    const map = new Map<string, ResolvedKeeper>();
    for (const h of heroes) {
      map.set(h.id, { id: h.id, name: h.name, portrait: h.portrait });
    }
    for (const c of CANONICAL_HEROES_LIST) {
      if (!map.has(c.id)) {
        map.set(c.id, { id: c.id, name: c.name, portrait: c.portrait });
      }
    }
    return Array.from(map.values());
  }, [heroes]);

  const [customState, setCustomState] = useState<FarmCustomState>(() => {
    const saved = safeGetJSON<Partial<FarmCustomState> | null>(FARM_CUSTOM_KEY, null);
    return {
      theme: saved?.theme && FARM_THEMES[saved.theme] ? saved.theme : 'morning',
      slots:
        Array.isArray(saved?.slots) && saved.slots.length === 2
          ? [saved.slots[0] ?? null, saved.slots[1] ?? null]
          : ['smurph_draco', 'giovani'],
    };
  });

  useEffect(() => {
    safeStorage.setItem(FARM_CUSTOM_KEY, JSON.stringify(customState));
  }, [customState]);

  const [greetedMap, setGreetedMap] = useState<Record<string, string>>(() =>
    safeGetJSON<Record<string, string>>(FARM_GREETED_KEY, {})
  );

  useEffect(() => {
    safeStorage.setItem(FARM_GREETED_KEY, JSON.stringify(greetedMap));
  }, [greetedMap]);

  const barnCutout = useModularPropCutout('/src/assets/images/santuario_bldg_farm.jpg', undefined, {
    punchInteriorPockets: false,
  });

  // Cámara arrastrable 1280x720
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ w: 407, h: 660 });
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const hasCenteredRef = useRef(false);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });

  const clampCamera = useCallback(
    (rawX: number, rawY: number, z: number, vw: number, vh: number) => {
      const scaledW = STAGE_W * z;
      const scaledH = STAGE_H * z;
      const minX = vw >= scaledW ? (vw - scaledW) / 2 : vw - scaledW - 12;
      const maxX = vw >= scaledW ? (vw - scaledW) / 2 : 12;
      const minY = vh >= scaledH ? (vh - scaledH) / 2 : vh - scaledH - 12;
      const maxY = vh >= scaledH ? (vh - scaledH) / 2 : 12;
      return {
        x: Math.max(minX, Math.min(maxX, rawX)),
        y: Math.max(minY, Math.min(maxY, rawY)),
      };
    },
    []
  );

  const centerFarmCamera = useCallback(
    (targetZoom?: number) => {
      const { w, h } = viewportSize;
      const z = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, targetZoom ?? Math.max(0.82, Number((h / STAGE_H).toFixed(2))))
      );
      setZoom(z);
      setPan(clampCamera(w / 2 - STAGE_W * 0.5 * z, h / 2 - STAGE_H * 0.5 * z, z, w, h));
    },
    [clampCamera, viewportSize]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      setViewportSize({ w: rect.width, h: rect.height });
      if (!hasCenteredRef.current) {
        hasCenteredRef.current = true;
        const fitH = Math.max(0.82, Math.min(1.25, rect.height / STAGE_H));
        const z = Number(fitH.toFixed(2));
        setZoom(z);
        setPan(
          clampCamera(
            rect.width / 2 - STAGE_W * 0.5 * z,
            rect.height / 2 - STAGE_H * 0.5 * z,
            z,
            rect.width,
            rect.height
          )
        );
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clampCamera]);

  const adjustZoom = useCallback(
    (delta: number) => {
      const nextZ = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));
      if (nextZ === zoom) return;
      const { w, h } = viewportSize;
      const cx = w / 2;
      const cy = h / 2;
      const sx = (cx - pan.x) / zoom;
      const sy = (cy - pan.y) / zoom;
      setZoom(nextZ);
      setPan(clampCamera(cx - sx * nextZ, cy - sy * nextZ, nextZ, w, h));
    },
    [clampCamera, pan.x, pan.y, viewportSize, zoom]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      adjustZoom(e.deltaY < 0 ? 0.1 : -0.1);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [adjustZoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.closest('[data-farm-ui="true"]')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
      try {
        viewportRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (dragRef.current.moved) {
      setPan(
        clampCamera(
          dragRef.current.startPanX + dx,
          dragRef.current.startPanY + dy,
          zoom,
          viewportSize.w,
          viewportSize.h
        )
      );
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && dragRef.current.moved) {
      try {
        viewportRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 40);
  };

  const [showAnimalsModal, setShowAnimalsModal] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [keeperBubble, setKeeperBubble] = useState<{
    name: string;
    line: string;
    leftPct: number;
    topPct: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const today = getTodayKey();
  const themeSpec = FARM_THEMES[customState.theme];

  const updateCityAndPersist = (updater: (prev: SanctuaryCityState) => SanctuaryCityState) => {
    setCityState((prev) => {
      const next = updater(prev);
      saveSanctuaryCityState(next);
      return next;
    });
  };

  const handleSelectSpecies = (sp: FarmSpeciesId) => {
    sound.playSFX('click');
    updateCityAndPersist((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) =>
        b.buildingId === 'granja' ? { ...b, farmActiveSpecies: sp } : b
      ),
    }));
    showToast(`${FARM_SPECIES[sp].name} ahora pastan en el corral`);
  };

  const handleUnlockSpecies = (sp: FarmSpeciesId) => {
    const def = FARM_SPECIES[sp];
    if (farmLevel < def.unlockFarmLevel) {
      sound.playSFX('click');
      showToast(`Requiere Granja Nv. ${def.unlockFarmLevel}`);
      return;
    }
    if (gold < def.unlockGoldCost) {
      sound.playSFX('click');
      showToast(`Necesitas ${def.unlockGoldCost} Oro`);
      return;
    }
    if (cityState.materials.wood < def.unlockWoodCost) {
      sound.playSFX('click');
      showToast(`Necesitas ${def.unlockWoodCost} Madera`);
      return;
    }
    addGold(-def.unlockGoldCost);
    sound.playSFX('coin');
    updateCityAndPersist((prev) => ({
      ...prev,
      materials: {
        ...prev.materials,
        wood: prev.materials.wood - def.unlockWoodCost,
      },
      buildings: prev.buildings.map((b) => {
        if (b.buildingId !== 'granja') return b;
        const unlocked = Array.from(new Set([...(b.farmUnlockedSpecies ?? ['gallinas']), sp]));
        return {
          ...b,
          farmUnlockedSpecies: unlocked,
          farmActiveSpecies: sp,
        };
      }),
    }));
    showToast(`¡${def.name} desbloqueadas y añadidas al corral!`);
  };

  const handleTapKeeper = (hero: ResolvedKeeper, spot: (typeof FARM_KEEPER_SPOTS)[number]) => {
    if (dragRef.current.moved) return;
    const alreadyGreeted = greetedMap[hero.id] === today;
    if (!alreadyGreeted) {
      sound.playSFX('coin');
      addGold(45);
      addInventoryItem(activeSpeciesDef.itemId, 1);
      setGreetedMap((prev) => ({ ...prev, [hero.id]: today }));
      showToast(`${hero.name} recogió +45 Oro y +1 ${activeSpeciesDef.produceLabel}`);
    } else {
      sound.playSFX('click');
    }
    setKeeperBubble({
      name: hero.name,
      line: spot.line,
      leftPct: spot.leftPct,
      topPct: Math.max(18, spot.topPct - 16),
    });
    window.setTimeout(() => setKeeperBubble(null), 3000);
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-full flex-1 bg-[#1B3318] select-none overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    >
      <style>{`
        @keyframes farmStepBob {
          0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
          50% { transform: translateY(-3px) rotate(1.5deg); }
        }
        @keyframes farmKeeperWalk0 {
          0%, 100% { left: 36%; top: 61%; }
          50% { left: 44%; top: 65%; }
        }
        @keyframes farmKeeperWalk1 {
          0%, 100% { left: 53%; top: 61%; }
          50% { left: 61%; top: 65%; }
        }
        @keyframes farmAnimalRoam0 {
          0%, 100% { left: 42%; top: 72%; }
          50% { left: 50%; top: 76%; }
        }
        @keyframes farmAnimalRoam1 {
          0%, 100% { left: 55%; top: 78%; }
          50% { left: 48%; top: 73%; }
        }
        @keyframes farmAnimalRoam2 {
          0%, 100% { left: 64%; top: 72%; }
          50% { left: 72%; top: 76%; }
        }
        @keyframes farmAnimalRoam3 {
          0%, 100% { left: 74%; top: 78%; }
          50% { left: 66%; top: 73%; }
        }
        @keyframes farmFlipRightLeft {
          0%, 49% { transform: scaleX(1); }
          50%, 100% { transform: scaleX(-1); }
        }
      `}</style>

      {/* Escenario 1280x720 arrastrable */}
      <div
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="relative will-change-transform"
      >
        {/* Fondo de pradera / bosque del Santuario + establo */}
        <img
          src="/src/assets/images/santuario_iso_terrain_expanded_v2.jpg"
          alt="Pradera de la Granja"
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-125 pointer-events-none select-none brightness-95"
        />

        {/* Establo principal */}
        {barnCutout.ready && barnCutout.url && (
          <img
            src={barnCutout.url}
            alt="Establo de la Granja"
            draggable={false}
            style={{ left: '28%', top: '44%', transform: 'translate(-50%, -50%)' }}
            className="pointer-events-none absolute w-[26%] h-auto object-contain z-[6] drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)]"
          />
        )}

        {/* Filtro ambiental según tema */}
        <div
          aria-hidden="true"
          style={{ background: themeSpec.overlayStyle }}
          className="pointer-events-none absolute inset-0 z-[2]"
        />

        {/* Animales seleccionados vagando por el corral */}
        {visibleAnimalSpecies.flatMap((sp, spIdx) => {
          const def = FARM_SPECIES[sp];
          // 2 animales por especie visible (hasta 4 en total)
          return [0, 1].map((copyIdx) => {
            const roam = ANIMAL_ROAM_SPOTS[(spIdx * 2 + copyIdx) % ANIMAL_ROAM_SPOTS.length];
            return (
              <button
                key={`${sp}-${copyIdx}`}
                type="button"
                onClick={() => {
                  if (dragRef.current.moved) return;
                  sound.playSFX('click');
                  showToast(`${def.name} · Produce ${def.produceLabel}`);
                }}
                style={{
                  left: `${roam.leftPct}%`,
                  top: `${roam.topPct}%`,
                  zIndex: 11,
                  transform: 'translate(-50%, -50%)',
                  animation: roam.anim,
                }}
                title={`${def.name} · Toca para revisar`}
                className="absolute flex flex-col items-center cursor-pointer focus:outline-none hover:scale-110 transition-transform"
              >
                <span
                  style={{
                    fontSize: `${Math.round(34 * roam.scale)}px`,
                    animation: 'farmFlipRightLeft 8s steps(1, end) infinite',
                  }}
                  className="inline-block leading-none drop-shadow-[0_6px_6px_rgba(0,0,0,0.55)]"
                >
                  {def.emoji}
                </span>
                <span className="-mt-0.5 px-1.5 py-[1px] rounded-full bg-[#1F1209]/80 border border-[#A16207]/70 text-[8.5px] font-serif font-bold text-[#FEF3C7] whitespace-nowrap">
                  {def.name.split(' ')[0]}
                </span>
              </button>
            );
          });
        })}

        {/* Granjeros: Smurph Draco y Giovani Vázquez por defecto */}
        {FARM_KEEPER_SPOTS.map((spot) => {
          const heroId = customState.slots[spot.index];
          const hero = heroId ? availableKeepers.find((h) => h.id === heroId) || null : null;
          return (
            <FarmKeeperSpot
              key={spot.index}
              hero={hero}
              spot={spot}
              hasDailyGift={Boolean(hero && greetedMap[hero.id] !== today)}
              onTap={handleTapKeeper}
            />
          );
        })}

        {/* Bocadillo de diálogo */}
        {keeperBubble && (
          <div
            style={{ left: `${keeperBubble.leftPct}%`, top: `${keeperBubble.topPct}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-30 max-w-[215px] rounded-[10px] border-2 border-[#240F04] bg-[#F6E8D1] px-2.5 py-1.5 shadow-xl text-center"
          >
            <div className="text-[10px] font-serif font-black text-[#14532D]">
              {keeperBubble.name}
            </div>
            <div className="text-[10.5px] font-semibold text-[#281004] leading-tight">
              {keeperBubble.line}
            </div>
          </div>
        )}
      </div>

      {/* Barra superior */}
      <div
        data-farm-ui="true"
        className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2"
      >
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            goBack();
          }}
          className="px-2.5 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FEF3C7] font-serif font-black text-[11px] flex items-center gap-1 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Salir</span>
        </button>

        <div className="px-3 py-1.5 rounded-[10px] border-2 border-[#14532D] bg-[#14532D]/95 text-center shadow-[0_3px_0_#052E16] min-w-0">
          <div className="text-[12px] font-serif font-black text-[#FEF3C7] truncate flex items-center justify-center gap-1.5">
            <span>{activeSpeciesDef.emoji}</span>
            <span>La Granja</span>
          </div>
          <div className="text-[9.5px] font-semibold text-[#BBF7D0] truncate">
            {activeSpeciesDef.name} · {themeSpec.name}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowCustomizeModal(true);
          }}
          className="px-2.5 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] font-serif font-black text-[11px] flex items-center gap-1 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
          title="Personalizar Granja y Granjeros"
        >
          <Paintbrush className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Personalizar</span>
        </button>
      </div>

      {/* Controles de zoom */}
      <div data-farm-ui="true" className="absolute top-16 right-2.5 z-30 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            adjustZoom(0.16);
          }}
          aria-label="Acercar"
          className="w-8 h-8 rounded-[8px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FEF3C7] flex items-center justify-center shadow cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            adjustZoom(-0.16);
          }}
          aria-label="Alejar"
          className="w-8 h-8 rounded-[8px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FEF3C7] flex items-center justify-center shadow cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            centerFarmCamera();
          }}
          aria-label="Centrar"
          className="w-8 h-8 rounded-[8px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] flex items-center justify-center shadow cursor-pointer text-[10px] font-black"
        >
          ⟲
        </button>
      </div>

      {toast && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-full border-2 border-[#4ADE80] bg-[#052E16]/95 text-[#DCFCE7] text-[11px] font-serif font-bold shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Dock inferior */}
      <div
        data-farm-ui="true"
        className="absolute bottom-3 left-3 right-3 z-30 flex items-center justify-center gap-2"
      >
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowAnimalsModal(true);
          }}
          className="flex-1 max-w-[185px] py-2.5 px-3 rounded-[12px] border-2 border-[#14532D] bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:from-[#22C55E] hover:to-[#16A34A] text-white font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[inset_0_2px_0_#86EFAC,0_4px_0_#052E16] cursor-pointer active:translate-y-0.5"
        >
          <span>{activeSpeciesDef.emoji}</span>
          <span>Elegir Animales</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            navigateTo('cooking');
          }}
          className="flex-1 max-w-[175px] py-2.5 px-3 rounded-[12px] border-2 border-[#78350F] bg-gradient-to-b from-[#D97706] to-[#92400E] hover:from-[#F59E0B] hover:to-[#B45309] text-[#FEF3C7] font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[inset_0_2px_0_#FDE68A,0_4px_0_#160702] cursor-pointer active:translate-y-0.5"
        >
          <UtensilsCrossed className="w-4 h-4 shrink-0" />
          <span>Ir a la Cocina</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowCustomizeModal(true);
          }}
          className="py-2.5 px-3 rounded-[12px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[0_4px_0_#160702] cursor-pointer active:translate-y-0.5"
          title="Personalizar granjeros y ambiente"
        >
          <Users className="w-4 h-4" />
        </button>
      </div>

      {/* MODAL: ELEGIR / DESBLOQUEAR ANIMALES */}
      {showAnimalsModal && (
        <div
          data-farm-ui="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
          onClick={() => setShowAnimalsModal(false)}
        >
          <div
            className="w-full max-w-[420px] max-h-[84vh] flex flex-col rounded-[14px] border-2 border-[#14532D] bg-[#F6E8D1] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#14532D] border-b-2 border-[#052E16] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#86EFAC]" />
                <h3 className="text-[14px] font-serif font-black text-[#FEF3C7]">
                  Animales del Corral (Granja Nv.{farmLevel})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAnimalsModal(false)}
                className="p-1 rounded hover:bg-black/30 text-[#DCFCE7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {FARM_SPECIES_ORDER.map((sp) => {
                const def = FARM_SPECIES[sp];
                const isUnlocked = unlockedSpecies.includes(sp);
                const isActive = activeSpecies === sp;
                return (
                  <div
                    key={sp}
                    className={`rounded-[10px] border-2 p-3 flex items-center justify-between gap-2.5 ${
                      isActive
                        ? 'border-[#16A34A] bg-[#DCFCE7]'
                        : 'border-[#C6A77A] bg-[#FAF0DF]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-3xl leading-none">{def.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-serif font-black text-[#281004] truncate">
                          {def.name}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#4A2511]">
                          Produce: {def.produceLabel} (+{def.goldBonusPerCollect} Oro)
                        </div>
                      </div>
                    </div>

                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => handleSelectSpecies(sp)}
                        className={`px-3 py-1.5 rounded-[8px] border font-serif font-black text-[11px] shrink-0 cursor-pointer ${
                          isActive
                            ? 'border-[#14532D] bg-[#16A34A] text-white'
                            : 'border-[#92400E] bg-[#FDE68A] hover:bg-[#FCD34D] text-[#78350F]'
                        }`}
                      >
                        {isActive ? 'En el Corral' : 'Seleccionar'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUnlockSpecies(sp)}
                        className="px-2.5 py-1.5 rounded-[8px] border border-[#78350F] bg-[#4A2511] hover:bg-[#5E3219] text-[#FEF3C7] font-serif font-black text-[10px] shrink-0 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" />
                        <span>
                          {def.unlockGoldCost} Oro · {def.unlockWoodCost} Mad.
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PERSONALIZAR GRANJA */}
      {showCustomizeModal && (
        <div
          data-farm-ui="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
          onClick={() => setShowCustomizeModal(false)}
        >
          <div
            className="w-full max-w-[420px] max-h-[84vh] flex flex-col rounded-[14px] border-2 border-[#78350F] bg-[#F6E8D1] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#4A2511] border-b-2 border-[#240F04] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Paintbrush className="w-4 h-4 text-[#FDE68A]" />
                <h3 className="text-[14px] font-serif font-black text-[#FEF3C7]">
                  Personalizar La Granja
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomizeModal(false)}
                className="p-1 rounded hover:bg-black/30 text-[#FDE68A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <div className="text-[11.5px] font-serif font-black text-[#4A2511] mb-2 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Ambiente del Corral</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.values(FARM_THEMES) as FarmThemeSpec[]).map((t) => {
                    const active = customState.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setCustomState((prev) => ({ ...prev, theme: t.id }));
                        }}
                        className={`p-2.5 rounded-[10px] border-2 text-left transition cursor-pointer flex items-center justify-between ${
                          active
                            ? 'border-[#16A34A] bg-[#DCFCE7]'
                            : 'border-[#C6A77A] bg-[#FAF0DF] hover:bg-[#F3E4CA]'
                        }`}
                      >
                        <div>
                          <div className="text-[12px] font-serif font-black text-[#281004]">
                            {t.name}
                          </div>
                          <div className="text-[10.5px] text-[#6E3E1B]">{t.subtitle}</div>
                        </div>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-serif font-black text-[#4A2511] mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Encargados de la Granja</span>
                </div>
                <div className="space-y-2.5">
                  {FARM_KEEPER_SPOTS.map((spot) => {
                    const selectedId = customState.slots[spot.index] ?? '';
                    return (
                      <div
                        key={spot.index}
                        className="rounded-[10px] border border-[#C6A77A] bg-[#FAF0DF] p-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11.5px] font-serif font-bold text-[#281004]">
                          {spot.label}
                        </span>
                        <select
                          value={selectedId}
                          onChange={(e) => {
                            const val = e.target.value || null;
                            sound.playSFX('click');
                            setCustomState((prev) => {
                              const nextSlots: [string | null, string | null] = [...prev.slots] as [
                                string | null,
                                string | null
                              ];
                              nextSlots[spot.index] = val;
                              return { ...prev, slots: nextSlots };
                            });
                          }}
                          className="px-2 py-1 rounded-[7px] border border-[#92400E]/60 bg-white text-[11px] font-semibold text-[#281004] max-w-[175px]"
                        >
                          <option value="">(Vacío)</option>
                          {availableKeepers.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
