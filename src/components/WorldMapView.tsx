import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import {
  ALL_SANCTUARY_PLOTS,
  CRYOVAIN_OUTPOSTS,
  CRYOVAIN_ROAMING_MOBS,
  CRYOVAIN_SEA_SOUTH_IMG,
  CRYOVAIN_TUNDRA_IMG,
  DESERT_NORTH_IMG,
  DESERT_OASIS_IMG,
  DESERT_RAVENHOLM_IMG,
  DESERT_SOUTH_COAST_IMG,
  GILIMMERSTONE_PLOTS,
  GILIMMERSTONE_TERRAIN_IMG,
  MOONHAVEN_CAP_EAST_IMG,
  MOONHAVEN_CAP_WEST_IMG,
  NORDIC_PLOTS,
  NORDIC_SEA_SOUTH_IMG,
  NORDIC_VILLAGE_IMG,
  NORTHEAST_HILLS_IMG,
  NORTH_COAST_IMG,
  SANCTUARY_BUILDINGS,
  SANCTUARY_PLOTS,
  SANCTUARY_WORLD_EVENTS,
  WORLD_MASTER_IMG,
  getDefaultPlotRotationDeg,
  getSurfaceTerrainForLevel,
  loadSanctuaryCityState,
  maybeSpawnSanctuaryWorldEvent,
  saveSanctuaryCityState,
  type CryovainOutpostDef,
  type CryovainRoamingMobDef,
  type SanctuaryBuildingId,
  type SanctuaryCityState,
  type SanctuaryMapZone,
  type SanctuaryPlotDef,
} from '../data/sanctuaryCityData';
import { SanctuaryBuildingVisual } from './SanctuaryBuildingVisual';
import {
  Anchor,
  ArrowLeft,
  Compass,
  Crosshair,
  Flame,
  Lock,
  Minus,
  Mountain,
  Plus,
  Shield,
  Skull,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

interface PrebuiltCitySlot {
  plot: SanctuaryPlotDef;
  buildingId: SanctuaryBuildingId;
  level: number;
}

const ICESPEAR_PREBUILT_SLOTS: ReadonlyArray<{ plotId: string; buildingId: SanctuaryBuildingId; level: number }> = [
  { plotId: 'plaza_central', buildingId: 'castillo', level: 4 },
  { plotId: 'norte_central', buildingId: 'sede_orden', level: 3 },
  { plotId: 'oeste_superior', buildingId: 'herreria', level: 3 },
  { plotId: 'este_superior', buildingId: 'taberna', level: 3 },
  { plotId: 'oeste_inferior', buildingId: 'mina_minerales', level: 3 },
  { plotId: 'suroeste', buildingId: 'cuartel', level: 3 },
  { plotId: 'sureste', buildingId: 'granja', level: 3 },
  { plotId: 'este_doble', buildingId: 'residencia', level: 3 },
  { plotId: 'noroeste', buildingId: 'almacen_oro', level: 3 },
  { plotId: 'noreste', buildingId: 'fuente_hielo', level: 2 },
  { plotId: 'bosque_norte', buildingId: 'puesto_tala', level: 3 },
  { plotId: 'rio_cascada', buildingId: 'mazmorra_midas', level: 2 },
  { plotId: 'camino_sur', buildingId: 'estatua_dragon', level: 2 },
];

const NORDIC_PREBUILT_SLOTS: ReadonlyArray<{ plotId: string; buildingId: SanctuaryBuildingId; level: number }> = [
  { plotId: 'nordic_claro_norte', buildingId: 'cuartel', level: 2 },
  { plotId: 'nordic_claro_este', buildingId: 'taberna', level: 2 },
  { plotId: 'nordic_claro_sur', buildingId: 'puesto_tala', level: 2 },
];

const GILIMMERSTONE_PREBUILT_SLOTS: ReadonlyArray<{ plotId: string; buildingId: SanctuaryBuildingId; level: number }> = [
  { plotId: 'gil_plaza_central', buildingId: 'gran_forja_enana', level: 3 },
  { plotId: 'gil_terraza_izq', buildingId: 'mina_plata_profunda', level: 3 },
  { plotId: 'gil_terraza_der', buildingId: 'fundicion_runica', level: 3 },
  { plotId: 'gil_plaza_oeste', buildingId: 'cerveceria_enana', level: 2 },
  { plotId: 'gil_plaza_este', buildingId: 'cuartel', level: 2 },
  { plotId: 'gil_plaza_sur', buildingId: 'sede_orden', level: 2 },
  { plotId: 'gil_avenida_izq', buildingId: 'almacen_oro', level: 2 },
  { plotId: 'gil_avenida_sur', buildingId: 'residencia', level: 2 },
];

const ROAMING_HEROES = [
  {
    id: 'smurph',
    name: 'Smurph Draco',
    img: '/assets/aistudio/smurf_draco_app_noanim_90b3f44c.png',
    anim: 'sanctuaryHeroRouteA 28s linear infinite',
    line: 'La granja y los caminos de Icespear prosperan en paz.',
  },
  {
    id: 'kairon',
    name: 'Kairon',
    img: '/assets/aistudio/kairon_banner_80a689d1.webp',
    anim: 'sanctuaryHeroRouteB 34s linear infinite',
    line: 'Las murallas de Icespear resisten firmes frente al viento del norte.',
  },
  {
    id: 'pepe_loux',
    name: 'Pepe Loux',
    img: '/assets/aistudio/pepe_loux_app_noanim_mk2_9725c698.png',
    anim: 'sanctuaryHeroRouteC 31s linear infinite',
    line: 'El hierro de la herrería arde hoy más fuerte que nunca.',
  },
];

const TOP_EXPANSION_Y = 764;
const WORLD_OFFSET_X = 1380;
const DESERT_OFFSET_X = WORLD_OFFSET_X + 1380; // 2760
const WORLD_OFFSET_Y = 764 + TOP_EXPANSION_Y;
const SURFACE_SECTION_W = 1696;
const SURFACE_STAGE_TOP_H = 1080;
const CRYOVAIN_OFFSET_Y = 764;
const CRYOVAIN_SEA_OFFSET_Y = 1148;
const SURFACE_STAGE_W = DESERT_OFFSET_X + SURFACE_SECTION_W; // 4456
const SURFACE_STAGE_H = WORLD_OFFSET_Y + CRYOVAIN_SEA_OFFSET_Y + 1080; // 3756 -> 3500 effective bottom
const UNDERGROUND_STAGE_W = 1696;
const UNDERGROUND_STAGE_H = 1080;

const buildPrebuiltList = (
  plots: readonly SanctuaryPlotDef[],
  slots: ReadonlyArray<{ plotId: string; buildingId: SanctuaryBuildingId; level: number }>
): PrebuiltCitySlot[] => {
  const byId = new Map(plots.map((p) => [p.id, p]));
  const result: PrebuiltCitySlot[] = [];
  for (const slot of slots) {
    const plot = byId.get(slot.plotId);
    if (plot) {
      result.push({ plot, buildingId: slot.buildingId, level: slot.level });
    }
  }
  return result;
};

export const WorldMapView: React.FC = () => {
  const {
    navigateTo,
    addGold,
    questProgress,
    setPendingMissionLaunch,
    activeWorldPlane,
    setActiveWorldPlane,
    isDreamPlaneUnlocked,
  } = useGame();

  const [cityState, setCityState] = useState<SanctuaryCityState>(() => loadSanctuaryCityState());
  const [activeMapZone, setActiveMapZone] = useState<SanctuaryMapZone>('surface');
  const [notice, setNotice] = useState<string | null>(null);
  const [showWorldEventModal, setShowWorldEventModal] = useState(false);
  const [selectedOutpost, setSelectedOutpost] = useState<CryovainOutpostDef | null>(null);
  const [selectedRoamingMob, setSelectedRoamingMob] = useState<CryovainRoamingMobDef | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 412, height: 680 });
  const [zoom, setZoom] = useState(0.56);
  const [pan, setPan] = useState({ x: -1380 * 0.56 - 240, y: -764 * 0.56 + 20 });
  const [isCameraGliding, setIsCameraGliding] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, panX: 0, panY: 0 });

  const stageW = activeMapZone === 'gilimmerstone' ? UNDERGROUND_STAGE_W : SURFACE_STAGE_W;
  const stageH = activeMapZone === 'gilimmerstone' ? UNDERGROUND_STAGE_H : 3500;

  const isGilimmerstoneUnlocked = Boolean(
    questProgress.allMissionsCompleted ||
      questProgress.chapter > 2 ||
      questProgress.completedMissions.some(
        (id) => id === 'm8_las_minas' || id.includes('mina') || id.startsWith('m9_')
      )
  );

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    saveSanctuaryCityState(cityState);
  }, [cityState]);

  // Occasional World Event spawning along roads & forest clearings
  useEffect(() => {
    setCityState((prev) => maybeSpawnSanctuaryWorldEvent(prev, Date.now()));
    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      setCityState((prev) => maybeSpawnSanctuaryWorldEvent(prev, current));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Auto-mark Cryovain outpost conquered when returning from its battle
  useEffect(() => {
    const pendingOutpostId = safeStorage.getItem('cdd_pending_cryovain_conquest');
    if (!pendingOutpostId) return;
    const outpost = CRYOVAIN_OUTPOSTS.find((o) => o.id === pendingOutpostId);
    if (
      outpost &&
      (questProgress.allMissionsCompleted ||
        questProgress.completedMissions.includes(outpost.missionId))
    ) {
      safeStorage.removeItem('cdd_pending_cryovain_conquest');
      setCityState((prev) => {
        const conquered = prev.conqueredOutposts ?? [];
        if (conquered.includes(outpost.id)) return prev;
        return { ...prev, conqueredOutposts: [...conquered, outpost.id] };
      });
      showNotice(`¡${outpost.name} ha sido conquistado para el Santuario!`);
    }
  }, [questProgress.allMissionsCompleted, questProgress.completedMissions, showNotice]);

  // Measure viewport & clamp pan
  const clampPan = useCallback(
    (x: number, y: number, z: number, wOverride?: number, hOverride?: number) => {
      const targetW = wOverride ?? stageW;
      const targetH = hOverride ?? stageH;
      const scaledW = targetW * z;
      const scaledH = targetH * z;
      const minX = Math.min(0, viewportSize.width - scaledW);
      const minY = Math.min(0, viewportSize.height - scaledH);
      return {
        x: scaledW <= viewportSize.width ? (viewportSize.width - scaledW) / 2 : Math.min(0, Math.max(minX, x)),
        y: scaledH <= viewportSize.height ? (viewportSize.height - scaledH) / 2 : Math.min(0, Math.max(minY, y)),
      };
    },
    [stageW, stageH, viewportSize.width, viewportSize.height]
  );

  useEffect(() => {
    const updateSize = () => {
      if (!viewportRef.current) return;
      const w = viewportRef.current.clientWidth || 412;
      const h = viewportRef.current.clientHeight || 680;
      setViewportSize({ width: w, height: h });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const glideCameraTo = useCallback(
    (targetStageX: number, targetStageY: number, targetZoom: number, wOverride?: number, hOverride?: number) => {
      setIsCameraGliding(true);
      const nextZoom = Math.max(0.32, Math.min(1.25, targetZoom));
      const desiredX = viewportSize.width / 2 - targetStageX * nextZoom;
      const desiredY = viewportSize.height / 2 - targetStageY * nextZoom;
      setZoom(nextZoom);
      setPan(clampPan(desiredX, desiredY, nextZoom, wOverride, hOverride));
      setTimeout(() => setIsCameraGliding(false), 320);
    },
    [clampPan, viewportSize.width, viewportSize.height]
  );

  const centerOnIcespear = useCallback(
    (z = 0.62) => {
      glideCameraTo(WORLD_OFFSET_X + SURFACE_SECTION_W * 0.56, WORLD_OFFSET_Y + SURFACE_STAGE_TOP_H * 0.52, z);
    },
    [glideCameraTo]
  );

  const focusCryovainCamera = useCallback(
    (z = 0.6) => {
      glideCameraTo(WORLD_OFFSET_X + SURFACE_SECTION_W * 0.52, WORLD_OFFSET_Y + CRYOVAIN_OFFSET_Y + 480, z);
    },
    [glideCameraTo]
  );

  const focusNordicCamera = useCallback(
    (z = 0.6) => {
      glideCameraTo(SURFACE_SECTION_W * 0.44, WORLD_OFFSET_Y + 720, z);
    },
    [glideCameraTo]
  );

  const focusCoastCamera = useCallback(
    (z = 0.56) => {
      glideCameraTo(SURFACE_SECTION_W * 0.62, TOP_EXPANSION_Y + 460, z);
    },
    [glideCameraTo]
  );

  const focusMoonhavenCamera = useCallback(
    (z = 0.54) => {
      glideCameraTo(SURFACE_SECTION_W * 0.68, 480, z);
    },
    [glideCameraTo]
  );

  const focusDesertCamera = useCallback(
    (z = 0.56) => {
      glideCameraTo(DESERT_OFFSET_X + SURFACE_SECTION_W * 0.52, TOP_EXPANSION_Y + 620, z);
    },
    [glideCameraTo]
  );

  const enterMapZone = useCallback(
    (zone: SanctuaryMapZone) => {
      sound.playSFX('click');
      setActiveMapZone(zone);
      if (zone === 'gilimmerstone') {
        glideCameraTo(UNDERGROUND_STAGE_W * 0.5, UNDERGROUND_STAGE_H * 0.5, 0.65, UNDERGROUND_STAGE_W, UNDERGROUND_STAGE_H);
      } else {
        glideCameraTo(
          WORLD_OFFSET_X + SURFACE_SECTION_W * 0.56,
          WORLD_OFFSET_Y + SURFACE_STAGE_TOP_H * 0.52,
          0.62,
          SURFACE_STAGE_W,
          3500
        );
      }
    },
    [glideCameraTo]
  );

  // Center on Icespear on initial mount
  useEffect(() => {
    const t = setTimeout(() => centerOnIcespear(0.58), 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pointer drag pan handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }
    setPan(clampPan(dragRef.current.panX + dx, dragRef.current.panY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const nextZoom = Math.max(0.32, Math.min(1.25, zoom + delta));
    setZoom(nextZoom);
    setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
  };

  const handleEnterSanctuary = (cityLabel?: string) => {
    if (dragRef.current.moved) return;
    sound.playSFX('click');
    if (cityLabel) {
      safeStorage.setItem('cdd_active_world_city', cityLabel);
    }
    navigateTo('santuario');
  };

  // Pre-generated city buildings
  const icespearPrebuilt = useMemo(
    () => buildPrebuiltList(SANCTUARY_PLOTS, ICESPEAR_PREBUILT_SLOTS),
    []
  );
  const nordicPrebuilt = useMemo(
    () => buildPrebuiltList(NORDIC_PLOTS, NORDIC_PREBUILT_SLOTS),
    []
  );
  const gilimmerstonePrebuilt = useMemo(
    () => buildPrebuiltList(GILIMMERSTONE_PLOTS, GILIMMERSTONE_PREBUILT_SLOTS),
    []
  );

  // Use newly generated Citadel artwork for Icespear
  const surfaceImg = '/src/assets/images/santuario_icespear_citadel.jpg';

  const activeWorldEvent =
    cityState.activeWorldEvent && cityState.activeWorldEvent.expiresAt > now
      ? cityState.activeWorldEvent
      : null;
  const activeEventDef = activeWorldEvent ? SANCTUARY_WORLD_EVENTS[activeWorldEvent.type] : null;

  const conqueredOutposts = cityState.conqueredOutposts ?? [];

  const handleResolveWorldEvent = () => {
    if (!activeWorldEvent || !activeEventDef) return;
    sound.playSFX('click');
    setShowWorldEventModal(false);
    setCityState((prev) => ({ ...prev, activeWorldEvent: null }));
    if (activeEventDef.missionId) {
      setPendingMissionLaunch({ missionId: activeEventDef.missionId, destination: 'combat' });
      navigateTo('quest');
    } else {
      addGold(120);
      showNotice('¡Comercio completado! +120 Oro para el Santuario.');
    }
  };

  const handleStartCryovainCombat = (missionId: string, outpostId?: string) => {
    sound.playSFX('attack');
    if (outpostId) {
      safeStorage.setItem('cdd_pending_cryovain_conquest', outpostId);
    }
    setSelectedOutpost(null);
    setSelectedRoamingMob(null);
    setPendingMissionLaunch({ missionId, destination: 'combat' });
    navigateTo('quest');
  };

  // If the user switches to Plano de los Sueños
  if (activeWorldPlane === 'plano_suenos' && isDreamPlaneUnlocked) {
    return (
      <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none bg-[#090614]">
        <img
          src="/assets/backgrounds/plano_suenos_map.webp"
          alt="Plano de los Sueños"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
        <div className="relative z-10 p-3 flex items-center justify-between">
          <div className="px-3 py-1.5 rounded-[10px] border-2 border-[#7C3AED] bg-[#1E1B4B]/90 text-[#EDE9FE] text-xs font-serif font-black flex items-center gap-2 shadow-xl">
            <Sparkles className="w-4 h-4 text-[#C4B5FD]" />
            <span>Plano de los Sueños</span>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveWorldPlane('plano_material');
            }}
            className="px-3 py-1.5 rounded-[10px] border-2 border-[#D97706] bg-[#36190A]/95 hover:bg-[#5E3219] text-[#FDE68A] text-xs font-serif font-black flex items-center gap-1.5 shadow-xl cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>Plano Material</span>
          </button>
        </div>

        <div className="relative z-10 flex-1 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              navigateTo('quest');
            }}
            className="px-4 py-2.5 rounded-xl border-2 border-[#A78BFA] bg-[#2E1065]/90 hover:bg-[#4C1D95] text-[#F5F3FF] font-serif font-black text-sm shadow-2xl cursor-pointer transition-transform hover:scale-105"
          >
            Explorar Crónicas Oníricas
          </button>
        </div>

        <div className="relative z-20 self-end mb-20 mr-3">
          <button
            type="button"
            onClick={() => handleEnterSanctuary('Icespear')}
            className="cursor-pointer hover:scale-106 active:scale-95 transition-transform"
            title="Volver al Santuario"
          >
            <img
              src="/assets/backgrounds/icespear SANTUARIO BUTTON.webp"
              alt="Santuario"
              className="w-16 h-16 object-contain filter drop-shadow-2xl"
            />
          </button>
        </div>
      </div>
    );
  }

  const renderPrebuiltBuilding = (slot: PrebuiltCitySlot, keyPrefix: string) => {
    const def = SANCTUARY_BUILDINGS[slot.buildingId];
    const boxW = slot.plot.size === 'lg' ? 148 : slot.plot.size === 'md' ? 114 : 96;
    const boxH = boxW;
    const rotDeg = getDefaultPlotRotationDeg(slot.plot);

    return (
      <div
        key={`${keyPrefix}_${slot.plot.id}`}
        style={{
          left: `${slot.plot.xPct}%`,
          top: `${slot.plot.yPct}%`,
          width: boxW,
          height: boxH,
          zIndex: Math.round(slot.plot.yPct),
        }}
        className="absolute -translate-x-1/2 -translate-y-[58%] pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => handleEnterSanctuary(keyPrefix === 'nordic' ? 'Aldea Nórdica' : 'Icespear')}
          title={`${def.name} · Entrar al Santuario`}
          className="group relative w-full h-full flex items-center justify-center focus:outline-none cursor-pointer hover:scale-[1.06] active:scale-[0.98] transition-transform duration-150"
        >
          <SanctuaryBuildingVisual
            buildingId={slot.buildingId}
            level={slot.level}
            yawDeg={rotDeg}
            prefer3D={false}
          />
          <span className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#240F04]/95 border border-[#D97706] text-[#FDE68A] text-[9px] font-serif font-black whitespace-nowrap shadow-lg">
            {def.shortName}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full min-h-[580px] flex-1 overflow-hidden select-none bg-[#0B1726] touch-none cursor-grab active:cursor-grabbing"
    >
      <style>{`
        @keyframes sanctuaryHeroRouteA {
          0%   { left: 53.5%; top: 44.5%; }
          25%  { left: 66.0%; top: 53.0%; }
          50%  { left: 63.2%; top: 68.5%; }
          75%  { left: 50.8%; top: 61.0%; }
          100% { left: 53.5%; top: 44.5%; }
        }
        @keyframes sanctuaryHeroRouteB {
          0%   { left: 67.5%; top: 44.0%; }
          25%  { left: 78.0%; top: 53.5%; }
          50%  { left: 73.0%; top: 68.0%; }
          75%  { left: 60.5%; top: 58.0%; }
          100% { left: 67.5%; top: 44.0%; }
        }
        @keyframes sanctuaryHeroRouteC {
          0%   { left: 56.1%; top: 69%; }
          25%  { left: 52.8%; top: 54%; }
          50%  { left: 68.5%; top: 49%; }
          75%  { left: 75.2%; top: 65%; }
          100% { left: 56.1%; top: 69%; }
        }
        @keyframes cryovainMobPatrol0 {
          0%, 100% { left: 31%; top: 38%; }
          50% { left: 38%; top: 44%; }
        }
        @keyframes cryovainMobPatrol1 {
          0%, 100% { left: 58%; top: 53%; }
          50% { left: 66%; top: 49%; }
        }
        @keyframes cryovainMobPatrol2 {
          0%, 100% { left: 38%; top: 74%; }
          50% { left: 45%; top: 78%; }
        }
        @keyframes cryovainMobPatrol3 {
          0%, 100% { left: 24%; top: 70%; }
          50% { left: 30%; top: 66%; }
        }
      `}</style>

      {/* ===================================================================== */}
      {/* PANNABLE & ZOOMABLE ISOMETRIC WORLD MAP                               */}
      {/* ===================================================================== */}
      <div
        style={{
          width: stageW,
          height: stageH,
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className={`relative will-change-transform ${
          isCameraGliding ? 'transition-transform duration-300 ease-out' : ''
        }`}
      >
        {/* SINGLE UNIFIED GIANT WORLD MAP (4456x3500) — zero CSS seam masks or overlap cuts */}
        {activeMapZone === 'surface' && (
          <img
            src={WORLD_MASTER_IMG}
            alt="Mapa Mundial Unificado"
            draggable={false}
            referrerPolicy="no-referrer"
            style={{
              left: 0,
              top: 0,
              width: SURFACE_STAGE_W,
              height: 3500,
              zIndex: 1,
            }}
            className="absolute object-cover pointer-events-none select-none"
          />
        )}

        {/* 0D. Eastern Desert Center — Interactive Markers for Ravenholm & Hilltop Mansion */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: DESERT_OFFSET_X,
              top: TOP_EXPANSION_Y,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Ravenholm')}
              style={{ left: '52%', top: '74%', transform: 'translate(-50%, -50%)', zIndex: 32 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#92400E] bg-[#451A03]/92 hover:bg-[#78350F] text-[#FEF3C7] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Skull className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Ravenholm (Ruinas)</span>
            </button>
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Mansión de Ravenholm')}
              style={{ left: '75%', top: '34%', transform: 'translate(-50%, -50%)', zIndex: 32 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#4C1D95] bg-[#1E1B4B]/92 hover:bg-[#312E81] text-[#EDE9FE] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span>Mansión Lúgubre</span>
            </button>
          </div>
        )}

        {/* 0E. Eastern Desert South — Interactive Marker for Oasis */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: DESERT_OFFSET_X,
              top: WORLD_OFFSET_Y,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Oasis de Ravenholm')}
              style={{ left: '66%', top: '65%', transform: 'translate(-50%, -50%)', zIndex: 32 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#0D9488] bg-[#134E4A]/92 hover:bg-[#0F766E] text-[#CCFBF1] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Anchor className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span>Oasis del Desierto</span>
            </button>
          </div>
        )}

        {/* 0B. Moonhaven Capital Interactive Marker */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: 0,
              top: 0,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Moonhaven')}
              style={{ left: '62%', top: '44%', transform: 'translate(-50%, -50%)', zIndex: 30 }}
              className="pointer-events-auto group absolute px-4 py-1.5 rounded-[12px] border-2 border-[#0369A1] bg-[#0C4A6E]/92 hover:bg-[#0284C7] text-[#E0F2FE] text-xs font-serif font-black whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Anchor className="w-4 h-4 text-[#7DD3FC]" />
              <span>Capital de Moonhaven</span>
            </button>
          </div>
        )}

        {/* 1. North-East Citadel Interactive Marker */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: WORLD_OFFSET_X,
              top: TOP_EXPANSION_Y,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Ciudadela del Este')}
              style={{ left: '84%', top: '28%', transform: 'translate(-50%, -50%)', zIndex: 30 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#78350F] bg-[#451A03]/90 hover:bg-[#78350F] text-[#FEF3C7] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Shield className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Ciudadela del Este</span>
            </button>
          </div>
        )}

        {/* 2. North-West Puerto del Faro Interactive Marker */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: 0,
              top: TOP_EXPANSION_Y,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Puerto Sur de Moonhaven')}
              style={{ left: '48%', top: '42%', transform: 'translate(-50%, -50%)', zIndex: 30 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#0369A1] bg-[#0C4A6E]/90 hover:bg-[#0284C7] text-[#E0F2FE] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Anchor className="w-3.5 h-3.5 text-[#7DD3FC]" />
              <span>Puerto del Faro</span>
            </button>
          </div>
        )}

        {/* 3. Western Nordic Tribal Village Interactive Overlay */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: 0,
              top: WORLD_OFFSET_Y,
              width: SURFACE_SECTION_W,
              height: 1844,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            {nordicPrebuilt.map((slot) => renderPrebuiltBuilding(slot, 'nordic'))}

            <button
              type="button"
              onClick={() => handleEnterSanctuary('Aldea Nórdica')}
              style={{ left: '46%', top: '52%', transform: 'translate(-50%, -50%)', zIndex: 35 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[10px] border-2 border-[#92400E] bg-[#451A03]/92 hover:bg-[#78350F] text-[#FEF3C7] text-[11px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer hover:scale-105 transition-all"
            >
              <Flame className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Aldea Nórdica Tribal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (dragRef.current.moved) return;
                sound.playSFX('click');
                focusCryovainCamera(0.6);
              }}
              style={{ left: '74%', top: '51%', transform: 'translate(-50%, -50%)', zIndex: 35 }}
              className="pointer-events-auto group absolute px-3 py-1 rounded-[9px] border-2 border-[#1E3A8A] bg-[#1E40AF]/95 hover:bg-[#1D4ED8] text-[#E0F2FE] text-[10px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <span>Tundra de Cryovain →</span>
            </button>
          </div>
        )}

        {/* 5. Cryovain Tundra & Dragon Cavern Interactive Overlay */}
        {activeMapZone === 'surface' && (
          <div
            style={{
              left: WORLD_OFFSET_X,
              top: WORLD_OFFSET_Y + CRYOVAIN_OFFSET_Y,
              width: SURFACE_SECTION_W,
              height: SURFACE_STAGE_TOP_H,
              zIndex: 20,
            }}
            className="absolute pointer-events-none"
          >
            {/* Cryovain Dragon Cavern Boss Marker */}
            <button
              type="button"
              onClick={() => {
                if (dragRef.current.moved) return;
                handleStartCryovainCombat('m22_cryovain_final');
              }}
              style={{ left: '34.5%', top: '40%', transform: 'translate(-50%, -50%)', zIndex: 32 }}
              className="pointer-events-auto group absolute px-2.5 py-1 rounded-[9px] border-2 border-[#38BDF8] bg-[#0C4A6E]/95 hover:bg-[#0284C7] text-[#E0F2FE] text-[10px] font-serif font-black whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.85)] flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
            >
              <Skull className="w-3.5 h-3.5 text-[#7DD3FC]" />
              <span>Guarida de Cryovain</span>
            </button>

            {/* 3 Enemy Outposts */}
            {CRYOVAIN_OUTPOSTS.map((outpost) => {
              const isConquered = conqueredOutposts.includes(outpost.id);
              const outpostPlot = ALL_SANCTUARY_PLOTS.find((p) => p.id === outpost.plotId);
              if (!outpostPlot) return null;
              return (
                <div
                  key={outpost.id}
                  style={{
                    left: `${outpostPlot.xPct}%`,
                    top: `${outpostPlot.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 34,
                  }}
                  className="absolute pointer-events-auto"
                >
                  {isConquered ? (
                    <button
                      type="button"
                      onClick={() => handleEnterSanctuary(outpost.name)}
                      className="px-2.5 py-1 rounded-[8px] border-2 border-[#10B981] bg-[#064E3B]/92 hover:bg-[#047857] text-[#ECFDF5] text-[9.5px] font-serif font-black whitespace-nowrap shadow-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Shield className="w-3 h-3 text-[#6EE7B7]" />
                      <span>{outpost.name} (Aliado)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        sound.playSFX('click');
                        setSelectedOutpost(outpost);
                      }}
                      className="group flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
                    >
                      <div className="px-2.5 py-1 rounded-[8px] border-2 border-[#991B1B] bg-[#450A0A]/92 group-hover:bg-[#7F1D1D] text-[#FEE2E2] text-[9.5px] font-serif font-black whitespace-nowrap shadow-[0_4px_10px_rgba(0,0,0,0.85)] flex items-center gap-1">
                        <Swords className="w-3 h-3 text-[#FCA5A5]" />
                        <span>{outpost.name}</span>
                      </div>
                    </button>
                  )}
                </div>
              );
            })}

            {/* 4 Roaming Enemy Patrols */}
            {CRYOVAIN_ROAMING_MOBS.map((mob, idx) => (
              <button
                key={mob.id}
                type="button"
                onClick={() => {
                  if (dragRef.current.moved) return;
                  sound.playSFX('click');
                  setSelectedRoamingMob(mob);
                }}
                style={{
                  animation: `cryovainMobPatrol${idx % 4} ${14 + idx * 3}s ease-in-out infinite`,
                  transform: 'translate(-50%, -50%)',
                  zIndex: 33,
                }}
                className="pointer-events-auto absolute flex flex-col items-center cursor-pointer hover:scale-110 transition-transform"
                title={mob.name}
              >
                <div className="w-11 h-11 flex items-center justify-center">
                  {mob.spriteSrc ? (
                    <img
                      src={mob.spriteSrc}
                      alt={mob.name}
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full border-2 border-[#FCA5A5] bg-[#450A0A]/90 flex items-center justify-center shadow">
                      <Swords className="w-4 h-4 text-[#FCA5A5]" />
                    </div>
                  )}
                </div>
                <span className="-mt-1 px-1.5 py-[1px] rounded bg-[#1E1B4B]/90 border border-[#C084FC]/60 text-[8.5px] font-serif font-bold text-[#F3E8FF] whitespace-nowrap shadow">
                  {mob.factionLabel}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* 6. Center-Right Icespear Interactive Overlay OR Underground Gilimmerstone Kingdom */}
        <div
          style={{
            left: activeMapZone === 'gilimmerstone' ? 0 : WORLD_OFFSET_X,
            top: activeMapZone === 'gilimmerstone' ? 0 : WORLD_OFFSET_Y,
            width: activeMapZone === 'gilimmerstone' ? UNDERGROUND_STAGE_W : SURFACE_SECTION_W,
            height: activeMapZone === 'gilimmerstone' ? UNDERGROUND_STAGE_H : SURFACE_STAGE_TOP_H,
            zIndex: 20,
          }}
          className="absolute pointer-events-none"
        >
          {activeMapZone === 'gilimmerstone' && (
            <img
              src={GILIMMERSTONE_TERRAIN_IMG}
              alt="Reino Subterráneo de Gilimmerstone"
              draggable={false}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />
          )}

          {/* Gilimmerstone Erebor Mountain Gate */}
          {activeMapZone === 'surface' && (
            <button
              type="button"
              onClick={() => {
                if (dragRef.current.moved) return;
                if (!isGilimmerstoneUnlocked) {
                  sound.playSFX('click');
                  showNotice('Portón sellado de Gilimmerstone · Completa el Capítulo II (Las Minas) en Historia para abrirlo.');
                  return;
                }
                enterMapZone('gilimmerstone');
              }}
              style={{ left: '10.6%', top: '36.2%', width: 118, height: 158, transform: 'translate(-50%, -50%)', zIndex: 35 }}
              className="pointer-events-auto group absolute flex flex-col items-center justify-end pb-1 cursor-pointer focus:outline-none"
            >
              {!isGilimmerstoneUnlocked ? (
                <>
                  <div className="w-[74px] h-[94px] mb-1.5 rounded-t-[34px] rounded-b-[4px] border-[3px] border-[#1A130D] bg-gradient-to-b from-[#6B7280] via-[#4B5563] to-[#374151] shadow-xl flex items-center justify-center relative overflow-hidden">
                    <div className="w-8 h-8 rounded-full bg-[#1C1917]/90 border-2 border-[#D97706] flex items-center justify-center shadow-lg">
                      <Lock className="w-4 h-4 text-[#FCD34D]" />
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-[6px] bg-[#240F04]/95 border border-[#92400E] text-[#FDE68A] text-[9px] font-serif font-black whitespace-nowrap shadow-md">
                    Gilimmerstone · Cap. II
                  </span>
                </>
              ) : (
                <>
                  <div className="w-[72px] h-[90px] mb-1.5 rounded-t-[34px] bg-radial from-cyan-300/45 via-sky-500/20 to-transparent flex items-center justify-center">
                    <Mountain className="w-6 h-6 text-[#BAE6FD] drop-shadow-[0_0_8px_rgba(56,189,248,0.95)]" />
                  </div>
                  <span className="px-2 py-0.5 rounded-[6px] bg-[#0F2942]/95 border border-[#38BDF8] text-[#E0F2FE] text-[9.5px] font-serif font-black whitespace-nowrap shadow-lg">
                    Entrar a Gilimmerstone
                  </span>
                </>
              )}
            </button>
          )}

          {/* Underground Exit Archway */}
          {activeMapZone === 'gilimmerstone' && (
            <button
              type="button"
              onClick={() => {
                if (dragRef.current.moved) return;
                enterMapZone('surface');
              }}
              style={{ left: '13.5%', top: '18.5%', transform: 'translate(-50%, -50%)', zIndex: 35 }}
              className="pointer-events-auto group absolute px-2.5 py-1 rounded-[8px] border-2 border-[#240F04] bg-[#36190A]/95 hover:bg-[#5E3219] text-[#FEF3C7] text-[10px] font-serif font-black whitespace-nowrap shadow-xl flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Salir al Mapa</span>
            </button>
          )}

          {/* Prebuilt Gilimmerstone Buildings (Icespear is fully illustrated in the Citadel artwork) */}
          {activeMapZone === 'gilimmerstone' &&
            gilimmerstonePrebuilt.map((slot) => renderPrebuiltBuilding(slot, 'gilimmerstone'))}

          {/* Clickable Icespear Citadel Hitbox + Entry Banner */}
          {activeMapZone === 'surface' && (
            <button
              type="button"
              onClick={() => handleEnterSanctuary('Ciudad de Icespear')}
              style={{ left: '61%', top: '54%', width: 420, height: 320, transform: 'translate(-50%, -50%)', zIndex: 44 }}
              className="pointer-events-auto group absolute flex flex-col items-center justify-end pb-4 cursor-pointer focus:outline-none"
              title="Ciudadela de Icespear · Entrar al Santuario"
            >
              <span className="px-3.5 py-1.5 rounded-xl border-2 border-[#D97706] bg-[#36190A]/95 group-hover:bg-[#5E3219] text-[#FDE68A] text-xs font-serif font-black whitespace-nowrap shadow-[0_6px_16px_rgba(0,0,0,0.9)] flex items-center gap-1.5 group-hover:scale-105 active:scale-95 transition-all">
                <Flame className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Icespear · Entrar al Santuario</span>
              </span>
            </button>
          )}

          {/* Roaming Heroes along Icespear Roads */}
          {activeMapZone === 'surface' &&
            ROAMING_HEROES.map((hero) => (
              <button
                key={hero.id}
                type="button"
                onClick={() => {
                  if (dragRef.current.moved) return;
                  sound.playSFX('click');
                  showNotice(`${hero.name}: "${hero.line}"`);
                }}
                style={{ animation: hero.anim, transform: 'translate(-50%, -50%)', zIndex: 38 }}
                className="pointer-events-auto absolute w-8 h-8 rounded-full border-2 border-[#FBBF24] bg-[#240F04] overflow-hidden shadow-lg cursor-pointer hover:scale-115 transition-transform"
                title={hero.name}
              >
                <img src={hero.img} alt={hero.name} className="w-full h-full object-cover" />
              </button>
            ))}

          {/* Occasional Road World Events */}
          {activeMapZone === 'surface' && activeWorldEvent && activeEventDef && (
            <button
              type="button"
              onClick={() => {
                if (dragRef.current.moved) return;
                sound.playSFX('click');
                setShowWorldEventModal(true);
              }}
              style={{
                left: `${activeWorldEvent.xPct}%`,
                top: `${activeWorldEvent.yPct}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 42,
              }}
              className="pointer-events-auto group absolute flex flex-col items-center cursor-pointer hover:scale-108 transition-transform"
              title={activeEventDef.title}
            >
              <img
                src={activeEventDef.spriteSrc}
                alt={activeEventDef.title}
                className="w-16 h-16 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
              />
              <span className="-mt-1 px-2 py-0.5 rounded bg-[#450A0A]/95 border border-[#F59E0B] text-[#FDE68A] text-[9px] font-serif font-black whitespace-nowrap shadow">
                {activeEventDef.title}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ZOOM CONTROLS                                                         */}
      {/* ===================================================================== */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 z-30 flex items-start justify-end">
        {/* Zoom Controls */}
        <div className="pointer-events-auto flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.25, z + 0.12))}
            className="w-8 h-8 rounded-lg bg-[#240F04]/90 border-2 border-[#5E3219] text-[#FDE68A] flex items-center justify-center shadow-lg cursor-pointer hover:bg-[#4A2511]"
            title="Acercar"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.32, z - 0.12))}
            className="w-8 h-8 rounded-lg bg-[#240F04]/90 border-2 border-[#5E3219] text-[#FDE68A] flex items-center justify-center shadow-lg cursor-pointer hover:bg-[#4A2511]"
            title="Alejar"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => (activeMapZone === 'gilimmerstone' ? enterMapZone('gilimmerstone') : centerOnIcespear(0.62))}
            className="w-8 h-8 rounded-lg bg-[#240F04]/90 border-2 border-[#5E3219] text-[#FBBF24] flex items-center justify-center shadow-lg cursor-pointer hover:bg-[#4A2511]"
            title="Centrar cámara"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Floating Notice Banner */}
      {notice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-xl bg-[#240F04]/95 border-2 border-[#F59E0B] text-[#FEF3C7] text-xs font-serif font-bold shadow-2xl pointer-events-none">
          {notice}
        </div>
      )}

      {/* Bottom Right: Return to Vertical Sanctuary */}
      <div className="pointer-events-none absolute bottom-16 right-3 z-30">
        <button
          type="button"
          onClick={() => handleEnterSanctuary('Ciudad de Icespear')}
          className="pointer-events-auto group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
          title="Entrar al Santuario (Formato Vertical)"
        >
          <img
            src="/assets/backgrounds/icespear SANTUARIO BUTTON.webp"
            alt="Santuario"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain filter drop-shadow-2xl"
          />
        </button>
      </div>

      {/* World Event Modal */}
      {showWorldEventModal && activeEventDef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="wood-frame max-w-sm w-full p-5 rounded-2xl border-2 border-amber-600 space-y-3 text-center shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-900/60 pb-2">
              <span className="text-sm font-serif font-black text-amber-200">{activeEventDef.title}</span>
              <button onClick={() => setShowWorldEventModal(false)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{activeEventDef.description}</p>
            <button
              onClick={handleResolveWorldEvent}
              className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black font-serif font-black text-xs cursor-pointer"
            >
              {activeEventDef.missionId ? '¡Combatir!' : 'Comerciar'}
            </button>
          </div>
        </div>
      )}

      {/* Cryovain Outpost Modal */}
      {selectedOutpost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="wood-frame max-w-sm w-full p-5 rounded-2xl border-2 border-red-700 space-y-3 text-center shadow-2xl">
            <div className="flex items-center justify-between border-b border-red-900/60 pb-2">
              <span className="text-sm font-serif font-black text-red-200">{selectedOutpost.name}</span>
              <button onClick={() => setSelectedOutpost(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{selectedOutpost.description}</p>
            <button
              onClick={() => handleStartCryovainCombat(selectedOutpost.missionId, selectedOutpost.id)}
              className="w-full py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-serif font-black text-xs cursor-pointer"
            >
              ¡Atacar Avanzada!
            </button>
          </div>
        </div>
      )}

      {/* Roaming Mob Modal */}
      {selectedRoamingMob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="wood-frame max-w-sm w-full p-5 rounded-2xl border-2 border-purple-700 space-y-3 text-center shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-900/60 pb-2">
              <span className="text-sm font-serif font-black text-purple-200">{selectedRoamingMob.name}</span>
              <button onClick={() => setSelectedRoamingMob(null)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">{selectedRoamingMob.description}</p>
            <button
              onClick={() => handleStartCryovainCombat(selectedRoamingMob.missionId)}
              className="w-full py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white font-serif font-black text-xs cursor-pointer"
            >
              ¡Enfrentar Patrulla!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
