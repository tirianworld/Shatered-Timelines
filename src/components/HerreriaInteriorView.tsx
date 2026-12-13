import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeGetJSON, safeStorage } from '../utils/storage';
import { HERO_FULL_ART_MAP } from './HeroAffinityModal';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { useModularPropCutout } from '../utils/modularPropCutout';
import type { EquipmentItem } from '../types/game';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Hammer,
  Minus,
  Paintbrush,
  Plus,
  Shield,
  Sparkles,
  Sword,
  Users,
  Wrench,
  X,
} from 'lucide-react';

interface HerreriaInteriorViewProps {
  onOpenCraft: () => void;
  onBack: () => void;
}

type SmithyThemeId = 'classic' | 'runic' | 'crimson';

interface SmithyThemeSpec {
  id: SmithyThemeId;
  name: string;
  subtitle: string;
  overlayStyle: string;
}

const SMITHY_THEMES: Record<SmithyThemeId, SmithyThemeSpec> = {
  classic: {
    id: 'classic',
    name: 'Fragua Clásica de Icespear',
    subtitle: 'Brasas cálidas de roble y acero templado',
    overlayStyle: 'radial-gradient(circle at 32% 45%, rgba(251,146,60,0.16), transparent 60%)',
  },
  runic: {
    id: 'runic',
    name: 'Forja Rúnica de Gilimmerstone',
    subtitle: 'Resplandor arcano azul-plata de las profundidades',
    overlayStyle:
      'radial-gradient(circle at 32% 45%, rgba(56,189,248,0.22), rgba(15,23,42,0.25) 65%)',
  },
  crimson: {
    id: 'crimson',
    name: 'Taller Carmesí de la Orden',
    subtitle: 'Fuego vivo de dragón y estandartes de guerra',
    overlayStyle:
      'radial-gradient(circle at 32% 45%, rgba(239,68,68,0.22), rgba(42,11,7,0.22) 65%)',
  },
};

const SMITHY_CUSTOM_KEY = 'cdd_herreria_custom_v3';
const SMITHY_DURABILITY_KEY = 'cdd_herreria_durability_v1';
const SMITHY_TEMPERED_KEY = 'cdd_herreria_tempered_v1';
const SMITHY_GREETED_KEY = 'cdd_herreria_greeted_v1';

const STAGE_W = 1280;
const STAGE_H = 720;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 1.6;

const SMITHY_CUSTOM_SPRITE_FRAMES_BY_HERO: Record<string, [string, string]> = {
  pepe_loux: [
    '/src/assets/images/santuario_smithy_pepe_hammer.png?v=clean3',
    '/src/assets/images/santuario_smithy_pepe_hammer_2.png?v=clean3',
  ],
  chispo_deez: [
    '/src/assets/images/santuario_smithy_chispo_forge.png?v=clean3',
    '/src/assets/images/santuario_smithy_chispo_forge_2.png?v=clean3',
  ],
  raxxar: [
    '/src/assets/images/santuario_smithy_raxxar_carry.png?v=clean3',
    '/src/assets/images/santuario_smithy_raxxar_carry_2.png?v=clean3',
  ],
  kairon: [
    '/src/assets/images/santuario_smithy_kairon_forge.png?v=clean3',
    '/src/assets/images/santuario_smithy_kairon_forge_2.png?v=clean3',
  ],
};

const SMITHY_FRAME_INTERVAL_MS: Record<string, number> = {
  pepe_loux: 480,
  chispo_deez: 560,
  raxxar: 420,
  kairon: 650,
};

const isJpgSpriteUrl = (url: string): boolean => {
  const clean = url.split('?')[0].toLowerCase();
  return clean.endsWith('.jpg') || clean.endsWith('.jpeg');
};

interface SmithyCustomState {
  theme: SmithyThemeId;
  slots: [string | null, string | null, string | null, string | null];
}

const SMITHY_SPOT_SPECS = [
  {
    index: 0 as const,
    label: 'Yunque (Forjando)',
    roleBadge: 'Golpeando el martillo',
    defaultHeroId: 'pepe_loux',
    leftPct: 29.5,
    topPct: 73.5,
    heightPct: 24,
    zIndex: 14,
    animClass: 'smithyForgeHammer 0.85s ease-in-out infinite',
    isMovingCrates: false,
    isForgingAnvil: true,
    line: '¡Un golpe más en el yunque y esta espada quedará templada!',
  },
  {
    index: 1 as const,
    label: 'Fragua (Tenazas)',
    roleBadge: 'En la fragua',
    defaultHeroId: 'chispo_deez',
    leftPct: 39.5,
    topPct: 62.5,
    heightPct: 24,
    zIndex: 12,
    animClass: 'smithyStokeForge 2.2s ease-in-out infinite',
    isMovingCrates: false,
    isForgingAnvil: false,
    line: 'El acero está al rojo vivo. ¡Pásame el martillo!',
  },
  {
    index: 2 as const,
    label: 'Cajas (Caminando)',
    roleBadge: 'Moviendo cajas',
    defaultHeroId: 'raxxar',
    leftPct: 58.0,
    topPct: 66.0,
    heightPct: 30,
    zIndex: 13,
    animClass: 'smithyCrateWalk 9s ease-in-out infinite',
    isMovingCrates: true,
    isForgingAnvil: false,
    line: 'Llevando más lingotes de acero desde el almacén hasta los bancos.',
  },
  {
    index: 3 as const,
    label: 'Banco (Afilando)',
    roleBadge: 'Afilando espadas',
    defaultHeroId: 'kairon',
    leftPct: 84.0,
    topPct: 66.5,
    heightPct: 30,
    zIndex: 13,
    animClass: 'smithySharpenBlade 1.8s ease-in-out infinite',
    isMovingCrates: false,
    isForgingAnvil: false,
    line: 'Esta hoja recién forjada necesita un último repaso con la piedra de afilar.',
  },
] as const;

const getTodayKey = (): string => new Date().toISOString().slice(0, 10);

const computeInitialDurability = (itemId: string): number => {
  let hash = 0;
  for (let i = 0; i < itemId.length; i++) {
    hash = (hash * 31 + itemId.charCodeAt(i)) % 1000;
  }
  return 62 + (hash % 33);
};

interface ResolvedSmithyCharacter {
  id: string;
  name: string;
  portrait: string;
}

const SmithyHeroSpot: React.FC<{
  hero: ResolvedSmithyCharacter | null;
  spot: (typeof SMITHY_SPOT_SPECS)[number];
  hasDailyTip: boolean;
  onTap: (hero: ResolvedSmithyCharacter, spot: (typeof SMITHY_SPOT_SPECS)[number]) => void;
}> = ({ hero, spot, hasDailyTip, onTap }) => {
  const [frameIdx, setFrameIdx] = useState<0 | 1>(0);
  const customFrames = hero ? SMITHY_CUSTOM_SPRITE_FRAMES_BY_HERO[hero.id] : undefined;
  const fallbackSrc = hero ? HERO_FULL_ART_MAP[hero.id] || hero.portrait : '';
  const frame0Raw = customFrames ? customFrames[0] : fallbackSrc;
  const frame1Raw = customFrames ? customFrames[1] : '';

  const isJpg0 = isJpgSpriteUrl(frame0Raw);
  const isJpg1 = Boolean(frame1Raw && isJpgSpriteUrl(frame1Raw));

  const jpgCutout0 = useModularPropCutout(isJpg0 ? frame0Raw : '', undefined, {
    punchInteriorPockets: false,
  });
  const jpgCutout1 = useModularPropCutout(isJpg1 ? frame1Raw : '', undefined, {
    punchInteriorPockets: false,
  });
  const webpTrimmed0 = useCleanTrimmedSprite(!isJpg0 ? frame0Raw : '');
  const webpTrimmed1 = useCleanTrimmedSprite(frame1Raw && !isJpg1 ? frame1Raw : '');

  useEffect(() => {
    if (!hero || !customFrames) return;
    const ms = SMITHY_FRAME_INTERVAL_MS[hero.id] ?? 520;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev === 0 ? 1 : 0));
    }, ms);
    return () => window.clearInterval(id);
  }, [customFrames, hero]);

  const resolved0 = isJpg0
    ? jpgCutout0.ready && jpgCutout0.url
      ? jpgCutout0.url
      : ''
    : webpTrimmed0 || frame0Raw;
  const resolved1 = frame1Raw
    ? isJpg1
      ? jpgCutout1.ready && jpgCutout1.url
        ? jpgCutout1.url
        : ''
      : webpTrimmed1 || frame1Raw
    : '';

  const finalSrc = frameIdx === 1 && resolved1 ? resolved1 : resolved0;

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
        animation: spot.isMovingCrates ? spot.animClass : undefined,
      }}
      title={`${hero.name} · ${spot.roleBadge}`}
      className="group absolute w-[14%] flex flex-col items-center justify-end cursor-pointer focus:outline-none hover:brightness-110 transition-[filter]"
    >
      <div className="mb-0.5 px-2 py-[2px] rounded-full border border-[#240F04] bg-[#FFFAF0]/95 text-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.75)] flex items-center gap-1 whitespace-nowrap">
        <span className="font-serif font-black text-[9.5px] leading-none">{hero.name}</span>
        {hasDailyTip && (
          <span className="w-2 h-2 rounded-full bg-[#F59E0B] border border-[#451A03] animate-pulse shrink-0" />
        )}
      </div>

      <div
        className="relative w-full flex-1 flex items-end justify-center pointer-events-none"
        style={
          spot.isMovingCrates
            ? { animation: 'smithyCrateFlip 9s steps(1, end) infinite' }
            : undefined
        }
      >
        {finalSrc && (
          <img
            src={finalSrc}
            alt={hero.name}
            draggable={false}
            style={{
              animation: spot.isMovingCrates
                ? 'smithyCarryStep 0.55s ease-in-out infinite'
                : spot.animClass,
            }}
            className="w-full h-full object-contain object-bottom drop-shadow-[0_10px_14px_rgba(0,0,0,0.88)]"
          />
        )}

        {/* Chispas de martillo en el yunque */}
        {spot.isForgingAnvil && (
          <span className="absolute left-0 bottom-2 w-3 h-3 rounded-full bg-[#FDE047] shadow-[0_0_12px_#F97316] animate-ping pointer-events-none" />
        )}
      </div>
    </button>
  );
};

export const HerreriaInteriorView: React.FC<HerreriaInteriorViewProps> = ({
  onOpenCraft,
  onBack,
}) => {
  const { heroes, gold, addGold, getOwnedEquipment } = useGame();

  // Lista combinada para selector (incluye Pepe Loux, Chispo Deez, Raxxar y Kairon)
  const availableCrew: ResolvedSmithyCharacter[] = useMemo(() => {
    const map = new Map<string, ResolvedSmithyCharacter>();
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

  const [customState, setCustomState] = useState<SmithyCustomState>(() => {
    const saved = safeGetJSON<Partial<SmithyCustomState> | null>(SMITHY_CUSTOM_KEY, null);
    const defaultSlots: [string | null, string | null, string | null, string | null] = [
      'pepe_loux',
      'chispo_deez',
      'raxxar',
      'kairon',
    ];
    return {
      theme: saved?.theme && SMITHY_THEMES[saved.theme] ? saved.theme : 'classic',
      slots:
        Array.isArray(saved?.slots) && saved.slots.length === 4
          ? [
              saved.slots[0] ?? null,
              saved.slots[1] ?? null,
              saved.slots[2] ?? null,
              saved.slots[3] ?? null,
            ]
          : defaultSlots,
    };
  });

  useEffect(() => {
    safeStorage.setItem(SMITHY_CUSTOM_KEY, JSON.stringify(customState));
  }, [customState]);

  const [durabilityMap, setDurabilityMap] = useState<Record<string, number>>(() =>
    safeGetJSON<Record<string, number>>(SMITHY_DURABILITY_KEY, {})
  );
  const [temperedMap, setTemperedMap] = useState<Record<string, boolean>>(() =>
    safeGetJSON<Record<string, boolean>>(SMITHY_TEMPERED_KEY, {})
  );
  const [greetedMap, setGreetedMap] = useState<Record<string, string>>(() =>
    safeGetJSON<Record<string, string>>(SMITHY_GREETED_KEY, {})
  );

  useEffect(() => {
    safeStorage.setItem(SMITHY_DURABILITY_KEY, JSON.stringify(durabilityMap));
  }, [durabilityMap]);

  useEffect(() => {
    safeStorage.setItem(SMITHY_TEMPERED_KEY, JSON.stringify(temperedMap));
  }, [temperedMap]);

  useEffect(() => {
    safeStorage.setItem(SMITHY_GREETED_KEY, JSON.stringify(greetedMap));
  }, [greetedMap]);

  // Cámara arrastrable por toda la forja (1280x720)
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

  const centerSmithyCamera = useCallback(
    (targetZoom?: number) => {
      const { w, h } = viewportSize;
      const z = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, targetZoom ?? Math.max(0.82, Number((h / STAGE_H).toFixed(2))))
      );
      const centered = clampCamera(
        w / 2 - STAGE_W * 0.45 * z,
        h / 2 - STAGE_H * 0.5 * z,
        z,
        w,
        h
      );
      setZoom(z);
      setPan(centered);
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
            rect.width / 2 - STAGE_W * 0.45 * z,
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
    if ((e.target as HTMLElement)?.closest('[data-smithy-ui="true"]')) return;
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

  const [showRepairModal, setShowRepairModal] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [heroBubble, setHeroBubble] = useState<{
    name: string;
    line: string;
    leftPct: number;
    topPct: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sparkFlash, setSparkFlash] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const today = getTodayKey();
  const themeSpec = SMITHY_THEMES[customState.theme];

  const ownedEquipment: EquipmentItem[] = useMemo(() => getOwnedEquipment(), [getOwnedEquipment]);

  const getItemDurability = (item: EquipmentItem): number => {
    if (typeof durabilityMap[item.id] === 'number') {
      return durabilityMap[item.id];
    }
    return computeInitialDurability(item.id);
  };

  const getRepairCost = (item: EquipmentItem): number => {
    const dur = getItemDurability(item);
    const missing = Math.max(0, 100 - dur);
    const tier = Math.max(1, Math.min(5, item.level || 1));
    if (missing === 0) return 45 + tier * 10;
    return Math.max(25, Math.round(missing * (1.2 + tier * 0.25)));
  };

  const itemsNeedingRepair = useMemo(
    () => ownedEquipment.filter((it) => getItemDurability(it) < 100),
    [ownedEquipment, durabilityMap]
  );

  const totalRepairAllCost = useMemo(
    () => itemsNeedingRepair.reduce((sum, it) => sum + getRepairCost(it), 0),
    [itemsNeedingRepair, durabilityMap]
  );

  const triggerAnvilSpark = () => {
    sound.playSFX('impact');
    setSparkFlash(true);
    window.setTimeout(() => setSparkFlash(false), 380);
  };

  const handleRepairItem = (item: EquipmentItem) => {
    const cost = getRepairCost(item);
    if (gold < cost) {
      sound.playSFX('click');
      showToast(`Necesitas ${cost} Oro para reparar ${item.name}`);
      return;
    }
    addGold(-cost);
    triggerAnvilSpark();
    setDurabilityMap((prev) => ({ ...prev, [item.id]: 100 }));
    setTemperedMap((prev) => ({ ...prev, [item.id]: true }));
    showToast(`${item.name} reparada y templada al 100% (-${cost} Oro)`);
  };

  const handleRepairAll = () => {
    if (itemsNeedingRepair.length === 0) return;
    if (gold < totalRepairAllCost) {
      sound.playSFX('click');
      showToast(`Necesitas ${totalRepairAllCost} Oro para reparar todo`);
      return;
    }
    addGold(-totalRepairAllCost);
    triggerAnvilSpark();
    const nextDur: Record<string, number> = { ...durabilityMap };
    const nextTemp: Record<string, boolean> = { ...temperedMap };
    for (const item of itemsNeedingRepair) {
      nextDur[item.id] = 100;
      nextTemp[item.id] = true;
    }
    setDurabilityMap(nextDur);
    setTemperedMap(nextTemp);
    showToast(
      `¡${itemsNeedingRepair.length} piezas reparadas al 100%! (-${totalRepairAllCost} Oro)`
    );
  };

  const handleTapHero = (
    hero: ResolvedSmithyCharacter,
    spot: (typeof SMITHY_SPOT_SPECS)[number]
  ) => {
    if (dragRef.current.moved) return;
    const alreadyGreeted = greetedMap[hero.id] === today;
    if (!alreadyGreeted) {
      sound.playSFX('coin');
      addGold(60);
      setGreetedMap((prev) => ({ ...prev, [hero.id]: today }));
      showToast(`${hero.name} compartió chatarra útil (+60 Oro)`);
    } else {
      sound.playSFX('click');
    }
    setHeroBubble({
      name: hero.name,
      line: spot.line,
      leftPct: spot.leftPct,
      topPct: Math.max(18, spot.topPct - 16),
    });
    window.setTimeout(() => setHeroBubble(null), 3000);
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-full flex-1 bg-[#140A05] select-none overflow-hidden touch-none cursor-grab active:cursor-grabbing"
    >
      <style>{`
        @keyframes smithyForgeHammer {
          0%, 100% { transform: rotate(0deg) translateY(0px); }
          35% { transform: rotate(-6deg) translateY(-3px); }
          55% { transform: rotate(5deg) translateY(2px); }
        }
        @keyframes smithyStokeForge {
          0%, 100% { transform: scaleY(1) translateY(0px); }
          50% { transform: scaleY(1.03) translateY(-3px); }
        }
        @keyframes smithySharpenBlade {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          50% { transform: translateX(3px) rotate(1.5deg); }
        }
        @keyframes smithyCrateWalk {
          0%, 100% { left: 53%; top: 65%; }
          50% { left: 69%; top: 68%; }
        }
        @keyframes smithyCrateFlip {
          0% { transform: scaleX(1); }
          50% { transform: scaleX(-1); }
          100% { transform: scaleX(1); }
        }
        @keyframes smithyCarryStep {
          0%, 100% { transform: translateY(0px) rotate(-1.5deg); }
          50% { transform: translateY(-3px) rotate(1.5deg); }
        }
        @keyframes smithyEmberPulse {
          0%, 100% { opacity: 0.65; }
          50% { opacity: 1; }
        }
      `}</style>

      {/* Escenario completo 1280x720 arrastrable */}
      <div
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="relative will-change-transform"
      >
        <img
          src="/src/assets/images/santuario_herreria_interior.jpg"
          alt="Interior completo de La Herrería"
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        />

        {/* Filtro ambiental según estilo personalizado */}
        <div
          aria-hidden="true"
          style={{
            background: themeSpec.overlayStyle,
            animation: 'smithyEmberPulse 3.5s ease-in-out infinite',
          }}
          className="pointer-events-none absolute inset-0 z-[2]"
        />

        {/* Zonas interactivas del escenario (Fragua -> Fabricar | Armero -> Reparar) */}
        <button
          type="button"
          onClick={() => {
            if (dragRef.current.moved) return;
            sound.playSFX('click');
            onOpenCraft();
          }}
          title="Ir a la Fragua · Fabricar Armas"
          className="absolute left-[22%] top-[24%] w-[20%] h-[34%] z-[5] rounded-2xl border-2 border-transparent hover:border-[#FBBF24]/60 hover:bg-amber-500/10 transition cursor-pointer"
        />
        <button
          type="button"
          onClick={() => {
            if (dragRef.current.moved) return;
            sound.playSFX('click');
            setShowRepairModal(true);
          }}
          title="Ir al Armero · Reparar Armas"
          className="absolute left-[54%] top-[34%] w-[24%] h-[30%] z-[5] rounded-2xl border-2 border-transparent hover:border-[#38BDF8]/60 hover:bg-sky-500/10 transition cursor-pointer"
        />

        {/* 4 Herreros a escala de la forja (Pepe Loux, Chispo Deez, Raxxar y Kairon) */}
        {SMITHY_SPOT_SPECS.map((spot) => {
          const heroId = customState.slots[spot.index];
          const hero = heroId ? availableCrew.find((h) => h.id === heroId) || null : null;
          return (
            <SmithyHeroSpot
              key={spot.index}
              hero={hero}
              spot={spot}
              hasDailyTip={Boolean(hero && greetedMap[hero.id] !== today)}
              onTap={handleTapHero}
            />
          );
        })}

        {/* Bocadillo de diálogo de héroe */}
        {heroBubble && (
          <div
            style={{ left: `${heroBubble.leftPct}%`, top: `${heroBubble.topPct}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-30 max-w-[210px] rounded-[10px] border-2 border-[#240F04] bg-[#F6E8D1] px-2.5 py-1.5 shadow-xl text-center"
          >
            <div className="text-[10px] font-serif font-black text-[#78350F]">
              {heroBubble.name}
            </div>
            <div className="text-[10.5px] font-semibold text-[#281004] leading-tight">
              {heroBubble.line}
            </div>
          </div>
        )}
      </div>

      {/* Destello al golpear el yunque */}
      {sparkFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[45] bg-amber-300/25 animate-pulse"
        />
      )}

      {/* Barra superior de La Herrería */}
      <div
        data-smithy-ui="true"
        className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2"
      >
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onBack();
          }}
          className="px-2.5 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FEF3C7] font-serif font-black text-[11px] flex items-center gap-1 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Salir</span>
        </button>

        <div className="px-3 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#36190A]/95 text-center shadow-[0_3px_0_#160702] min-w-0">
          <div className="text-[12px] font-serif font-black text-[#FDE68A] truncate flex items-center justify-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#FB923C] shrink-0" />
            <span>La Herrería</span>
          </div>
          <div className="text-[9.5px] font-semibold text-[#E7C896] truncate">
            {themeSpec.name}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowCustomizeModal(true);
          }}
          className="px-2.5 py-1.5 rounded-[10px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] font-serif font-black text-[11px] flex items-center gap-1 shadow-[0_3px_0_#160702] cursor-pointer active:translate-y-0.5"
          title="Personalizar Herrería y Héroes"
        >
          <Paintbrush className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Personalizar</span>
        </button>
      </div>

      {/* Controles de zoom rápidos a la derecha */}
      <div
        data-smithy-ui="true"
        className="absolute top-16 right-2.5 z-30 flex flex-col gap-1.5"
      >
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
            centerSmithyCamera();
          }}
          aria-label="Centrar"
          title="Centrar vista"
          className="w-8 h-8 rounded-[8px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] flex items-center justify-center shadow cursor-pointer text-[10px] font-black"
        >
          ⟲
        </button>
      </div>

      {/* Toast flotante */}
      {toast && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-full border-2 border-[#FBBF24] bg-[#240F04]/95 text-[#FEF3C7] text-[11px] font-serif font-bold shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Dock inferior con las 2 secciones principales + Personalizar */}
      <div
        data-smithy-ui="true"
        className="absolute bottom-3 left-3 right-3 z-30 flex items-center justify-center gap-2"
      >
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onOpenCraft();
          }}
          className="flex-1 max-w-[175px] py-2.5 px-3 rounded-[12px] border-2 border-[#240F04] bg-gradient-to-b from-[#D97706] to-[#92400E] hover:from-[#F59E0B] hover:to-[#B45309] text-[#FEF3C7] font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[inset_0_2px_0_#FDE68A,0_4px_0_#160702] cursor-pointer active:translate-y-0.5"
        >
          <Hammer className="w-4 h-4 shrink-0" />
          <span>Fabricar Armas</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowRepairModal(true);
          }}
          className="relative flex-1 max-w-[175px] py-2.5 px-3 rounded-[12px] border-2 border-[#0F172A] bg-gradient-to-b from-[#0284C7] to-[#075985] hover:from-[#0EA5E9] hover:to-[#0369A1] text-white font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[inset_0_2px_0_#BAE6FD,0_4px_0_#082F49] cursor-pointer active:translate-y-0.5"
        >
          <Wrench className="w-4 h-4 shrink-0" />
          <span>Reparar Armas</span>
          {itemsNeedingRepair.length > 0 && (
            <span className="px-1.5 py-[1px] rounded-full bg-[#FACC15] text-[#451A03] text-[9.5px] font-mono font-black">
              {itemsNeedingRepair.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowCustomizeModal(true);
          }}
          className="py-2.5 px-3 rounded-[12px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] font-serif font-black text-[12px] flex items-center justify-center gap-1.5 shadow-[0_4px_0_#160702] cursor-pointer active:translate-y-0.5"
          title="Personalizar personajes y estilo"
        >
          <Users className="w-4 h-4" />
        </button>
      </div>

      {/* ================================================================= */}
      {/* MODAL: REPARAR Y TEMPLAR ARMAS                                    */}
      {/* ================================================================= */}
      {showRepairModal && (
        <div
          data-smithy-ui="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
          onClick={() => setShowRepairModal(false)}
        >
          <div
            className="w-full max-w-[440px] max-h-[84vh] flex flex-col rounded-[14px] border-2 border-[#1E3A8A] bg-[#F6E8D1] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#1E3A8A] border-b-2 border-[#0F172A] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Wrench className="w-4 h-4 text-[#BAE6FD] shrink-0" />
                <h3 className="text-[14px] font-serif font-black text-[#FEF3C7] truncate">
                  Reparar y Templar Armas
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRepairModal(false)}
                className="p-1 rounded hover:bg-black/30 text-[#DBEAFE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2.5 bg-[#EFE0C4] border-b border-[#C6A77A] flex items-center justify-between gap-2 text-[11px] shrink-0">
              <span className="font-semibold text-[#4A2511]">
                Oro disponible: <strong className="font-mono text-[#92400E]">{gold}</strong>
              </span>
              {itemsNeedingRepair.length > 0 && (
                <button
                  type="button"
                  onClick={handleRepairAll}
                  className="px-2.5 py-1 rounded-[8px] border border-[#065F46] bg-[#059669] hover:bg-[#10B981] text-white font-serif font-black text-[11px] cursor-pointer shadow"
                >
                  Reparar Todo ({totalRepairAllCost} Oro)
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {ownedEquipment.length === 0 ? (
                <div className="py-8 text-center text-[12px] text-[#6E3E1B] font-semibold">
                  Aún no tienes armas o armaduras en el inventario. ¡Fabrica tu primera pieza en la Fragua!
                </div>
              ) : (
                ownedEquipment.map((item) => {
                  const dur = getItemDurability(item);
                  const isFull = dur >= 100;
                  const isTempered = Boolean(temperedMap[item.id]);
                  const cost = getRepairCost(item);
                  const barColor =
                    dur >= 85 ? 'bg-emerald-500' : dur >= 60 ? 'bg-amber-500' : 'bg-red-500';
                  return (
                    <div
                      key={item.id}
                      className="rounded-[10px] border border-[#C6A77A] bg-[#FAF0DF] p-2.5 flex items-center justify-between gap-2.5 shadow-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-[8px] border border-[#92400E]/50 bg-[#2A1407] flex items-center justify-center shrink-0">
                          {item.icon ? (
                            <img
                              src={item.icon}
                              alt={item.name}
                              className="w-9 h-9 object-contain"
                            />
                          ) : (
                            <Sword className="w-5 h-5 text-[#FDE68A]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12px] font-serif font-black text-[#281004] truncate">
                              {item.name}
                            </span>
                            {isTempered && (
                              <span className="px-1.5 py-[1px] rounded bg-[#DCFCE7] border border-[#16A34A]/50 text-[#166534] text-[9px] font-bold shrink-0 inline-flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" />
                                Templado
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-[#D6C3A5] overflow-hidden">
                              <div
                                style={{ width: `${dur}%` }}
                                className={`h-full ${barColor} transition-all`}
                              />
                            </div>
                            <span className="text-[10px] font-mono font-black text-[#4A2511] w-9 text-right">
                              {dur}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRepairItem(item)}
                        className={`px-2.5 py-1.5 rounded-[8px] border font-serif font-black text-[10.5px] shrink-0 cursor-pointer flex items-center gap-1 ${
                          isFull
                            ? 'border-[#B45309] bg-[#FDE68A] hover:bg-[#FCD34D] text-[#78350F]'
                            : 'border-[#075985] bg-[#0284C7] hover:bg-[#0EA5E9] text-white'
                        }`}
                      >
                        {isFull ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Templar ({cost})</span>
                          </>
                        ) : (
                          <>
                            <Wrench className="w-3 h-3" />
                            <span>Reparar ({cost})</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: PERSONALIZAR HERRERÍA Y PERSONAJES                         */}
      {/* ================================================================= */}
      {showCustomizeModal && (
        <div
          data-smithy-ui="true"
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
                  Personalizar La Herrería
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
              {/* Estilo de la Herrería */}
              <div>
                <div className="text-[11.5px] font-serif font-black text-[#4A2511] mb-2 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Ambiente de la Fragua</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.values(SMITHY_THEMES) as SmithyThemeSpec[]).map((t) => {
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
                            ? 'border-[#D97706] bg-[#FEF3C7]'
                            : 'border-[#C6A77A] bg-[#FAF0DF] hover:bg-[#F3E4CA]'
                        }`}
                      >
                        <div>
                          <div className="text-[12px] font-serif font-black text-[#281004]">
                            {t.name}
                          </div>
                          <div className="text-[10.5px] text-[#6E3E1B]">{t.subtitle}</div>
                        </div>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#B45309] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Puestos de Personajes */}
              <div>
                <div className="text-[11.5px] font-serif font-black text-[#4A2511] mb-2 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#0369A1]" />
                  <span>Herreros en la Forja</span>
                </div>
                <div className="space-y-2.5">
                  {SMITHY_SPOT_SPECS.map((spot) => {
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
                              const nextSlots: [
                                string | null,
                                string | null,
                                string | null,
                                string | null
                              ] = [...prev.slots] as [
                                string | null,
                                string | null,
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
                          {availableCrew.map((h) => (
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
