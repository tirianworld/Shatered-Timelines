import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, DoorOpen, Wine, Maximize2, Compass } from 'lucide-react';
import { sound } from '../services/soundService';
import { useModularPropCutout, type ModularCropRect } from '../utils/modularPropCutout';
import {
  CLASSIC_BAR_FRONT_CLIP_PATH,
  DEFAULT_BAR_PLACEMENT,
  DEFAULT_HEARTH_PLACEMENT,
  DEFAULT_STAIRS_PLACEMENT,
  DEFAULT_TABLE_PLACEMENTS,
  TAVERN_FLOOR_MASK_CLIP_PATH,
  getEquippedTavernAssets,
  loadTavernCustomization,
  subscribeTavernCustomization,
  type TavernCustomizationState,
} from '../data/tavernCustomizationData';

export const TAVERN_SCENE_ASPECT = 1376 / 768;

const ASSETS = {
  roomShell: '/assets/aistudio/image_df91c4de.png',
  barCounter: '/assets/aistudio/image_2fe516bf.png',
  fireplace: '/assets/aistudio/image_9dd0cd5e.png',
  stairsLoft: '/src/assets/images/tavern_loft_elevated_1796335987241.jpg',
  tableSet: '/assets/aistudio/image_bbdf2f1c.png',
  lanternsAndHerbsSheet: '/assets/aistudio/image_adad9f05.png',
} as const;

const CROP_LANTERN_LARGE: ModularCropRect = { x: 260, y: 0, w: 306, h: 515 };
const CROP_LANTERN_TALL: ModularCropRect = { x: 700, y: 0, w: 245, h: 712 };
const CROP_HERBS_THREE: ModularCropRect = { x: 912, y: 135, w: 218, h: 213 };
const CROP_HERBS_GARLAND: ModularCropRect = { x: 100, y: 512, w: 228, h: 194 };
const CROP_HERBS_SKILLET: ModularCropRect = { x: 478, y: 540, w: 164, h: 198 };
const SOLID_PROP_OPTIONS = { punchInteriorPockets: false } as const;

/** Normalized horizontal viewport drag boundaries matching the user reference views */
const TAVERN_LEFT_LIMIT_NX = 0;
const TAVERN_RIGHT_LIMIT_NX = 0.935;

export type TavernWaypointId = 'stairs' | 'door' | 'tables' | 'fireplace' | 'bar';

export interface TavernWaypoint {
  id: TavernWaypointId;
  label: string;
  /** Normalized focus target (0..1) inside the 1376x768 panoramic tavern */
  nx: number;
  ny: number;
  /** Subtle focus zoom applied when navigating to this point */
  zoom: number;
  /** Position of the clickable point marker inside the tavern scene (%) */
  dotX: number;
  dotY: number;
  actionLabel?: string;
}

export const TAVERN_WAYPOINTS: readonly TavernWaypoint[] = [
  {
    id: 'stairs',
    label: 'Altillo',
    nx: 0.14,
    ny: 0.44,
    zoom: 1.18,
    dotX: 14,
    dotY: 42,
  },
  {
    id: 'door',
    label: 'Puerta',
    nx: 0.31,
    ny: 0.50,
    zoom: 1.24,
    dotX: 31,
    dotY: 50,
    actionLabel: 'Santuario Subterráneo',
  },
  {
    id: 'tables',
    label: 'Mesas',
    nx: 0.39,
    ny: 0.72,
    zoom: 1.16,
    dotX: 31,
    dotY: 83,
  },
  {
    id: 'fireplace',
    label: 'Fogón',
    nx: 0.575,
    ny: 0.49,
    zoom: 1.24,
    dotX: 57.5,
    dotY: 50,
    actionLabel: 'Cocinar Platos',
  },
  {
    id: 'bar',
    label: 'Barra',
    nx: 0.785,
    ny: 0.58,
    zoom: 1.18,
    dotX: 74.0,
    dotY: 56.5,
    actionLabel: 'Mezclar Cócteles',
  },
];

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface TavernModularSceneProps {
  onOpenSecretDoor: () => void;
  onOpenKitchen: () => void;
  onOpenBar: () => void;
  hideUi?: boolean;
  behindBarChildren?: React.ReactNode;
  children?: React.ReactNode;
}

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

interface TavernModularLayersProps {
  behindBarChildren?: React.ReactNode;
  children?: React.ReactNode;
}

const TavernModularLayers: React.FC<TavernModularLayersProps> = ({
  behindBarChildren,
  children,
}) => {
  const [customState, setCustomState] = useState<TavernCustomizationState>(() =>
    loadTavernCustomization()
  );

  useEffect(() => {
    return subscribeTavernCustomization(setCustomState);
  }, []);

  const equipped = useMemo(() => getEquippedTavernAssets(customState), [customState]);

  // Modular white-background prop cutouts (solo cuando el asset requiere recorte de fondo blanco)
  const barCutout = useModularPropCutout(
    equipped.barra.needsWhiteCutout ? equipped.barra.assetSrc : '',
    undefined,
    SOLID_PROP_OPTIONS
  );
  const fireplaceCutout = useModularPropCutout(
    equipped.horno.needsWhiteCutout ? equipped.horno.assetSrc : '',
    undefined,
    SOLID_PROP_OPTIONS
  );
  const stairsLoftCutout = useModularPropCutout(
    equipped.escalera.needsWhiteCutout ? equipped.escalera.assetSrc : ''
  );
  const tableCutout = useModularPropCutout(
    equipped.mesas.needsWhiteCutout ? equipped.mesas.assetSrc : ''
  );
  const lanternLargeCutout = useModularPropCutout(
    equipped.lamparas.needsWhiteCutout ? ASSETS.lanternsAndHerbsSheet : '',
    CROP_LANTERN_LARGE
  );
  const lanternTallCutout = useModularPropCutout(
    equipped.lamparas.needsWhiteCutout ? ASSETS.lanternsAndHerbsSheet : '',
    CROP_LANTERN_TALL
  );
  const herbsThreeCutout = useModularPropCutout(
    equipped.hojas.needsWhiteCutout ? ASSETS.lanternsAndHerbsSheet : '',
    CROP_HERBS_THREE
  );
  const herbsGarlandCutout = useModularPropCutout(
    equipped.hojas.needsWhiteCutout ? ASSETS.lanternsAndHerbsSheet : '',
    CROP_HERBS_GARLAND
  );
  const herbsSkilletCutout = useModularPropCutout(
    equipped.hojas.needsWhiteCutout ? ASSETS.lanternsAndHerbsSheet : '',
    CROP_HERBS_SKILLET
  );

  const activeBarSrc = equipped.barra.needsWhiteCutout
    ? barCutout.url
    : equipped.barra.assetSrc;
  const activeFireplaceSrc = equipped.horno.needsWhiteCutout
    ? fireplaceCutout.url
    : equipped.horno.assetSrc;
  const activeStairsSrc = equipped.escalera.needsWhiteCutout
    ? stairsLoftCutout.url
    : equipped.escalera.assetSrc;
  const activeTableSrc = equipped.mesas.needsWhiteCutout
    ? tableCutout.url
    : equipped.mesas.assetSrc;
  const activeLanternLargeSrc = equipped.lamparas.needsWhiteCutout
    ? lanternLargeCutout.url
    : (equipped.lamparas.lampAssets?.largeSrc ?? lanternLargeCutout.url);
  const activeLanternTallSrc = equipped.lamparas.needsWhiteCutout
    ? lanternTallCutout.url
    : (equipped.lamparas.lampAssets?.tallSrc ?? lanternTallCutout.url);
  const activeLanternGlowColor =
    equipped.lamparas.lampAssets?.glowColor ?? 'rgba(253,224,71,0.55)';
  const activeHerbThreeSrc = equipped.hojas.needsWhiteCutout
    ? herbsThreeCutout.url
    : (equipped.hojas.hangingAssets?.threeSrc ?? herbsThreeCutout.url);
  const activeHerbGarlandSrc = equipped.hojas.needsWhiteCutout
    ? herbsGarlandCutout.url
    : (equipped.hojas.hangingAssets?.garlandSrc ?? herbsGarlandCutout.url);
  const activeHerbSkilletSrc = equipped.hojas.needsWhiteCutout
    ? herbsSkilletCutout.url
    : (equipped.hojas.hangingAssets?.skilletSrc ?? herbsSkilletCutout.url);

  const activeBarFrontClip = equipped.barra.barFrontClipPath ?? CLASSIC_BAR_FRONT_CLIP_PATH;
  const activeHearthPlacement = equipped.horno.hearthPlacement ?? DEFAULT_HEARTH_PLACEMENT;
  const activeBarPlacement = equipped.barra.barPlacement ?? DEFAULT_BAR_PLACEMENT;
  const activeStairsPlacement = equipped.escalera.stairsPlacement ?? DEFAULT_STAIRS_PLACEMENT;
  const activeTablePlacements = equipped.mesas.tablePlacements ?? DEFAULT_TABLE_PLACEMENTS;
  const activeHearthGlow =
    equipped.horno.hearthCoreGlow ??
    'radial-gradient(circle, rgba(255,214,102,0.85) 0%, rgba(249,115,22,0.48) 52%, transparent 78%)';
  const showSeparateFloorLayer = equipped.suelo.assetSrc !== equipped.paredes.assetSrc;

  return (
    <>
      <style>{`
        @keyframes tavernHearthGlow {
          0%, 100% { opacity: 0.48; transform: scale(0.96); }
          50% { opacity: 0.78; transform: scale(1.06); }
        }
        @keyframes tavernLanternSway {
          0%, 100% { transform: rotate(-1.4deg); }
          50% { transform: rotate(1.4deg); }
        }
      `}</style>

      {/* 1. ROOM SHELL: Paredes + (opcional) Suelo independiente en el mismo z-[1] */}
      <img
        src={equipped.paredes.assetSrc}
        alt={`Paredes de la Taberna · ${equipped.paredes.name}`}
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none z-[1]"
      />
      {showSeparateFloorLayer && (
        <img
          src={equipped.suelo.assetSrc}
          alt={`Suelo de la Taberna · ${equipped.suelo.name}`}
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill pointer-events-none z-[1]"
          style={{ clipPath: TAVERN_FLOOR_MASK_CLIP_PATH }}
        />
      )}

      {/* 2. DISTANT BACKGROUND TABLES (ground floor only — loft table removed) */}
      <img
        src={activeTableSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute h-auto object-contain pointer-events-none z-[4]"
        style={{ ...activeTablePlacements.bgLeft, filter: 'brightness(0.76) saturate(0.88)' }}
      />
      <img
        src={activeTableSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute h-auto object-contain pointer-events-none z-[4] drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]"
        style={{ ...activeTablePlacements.bgCenter, filter: 'brightness(0.84) saturate(0.92)' }}
      />
      <img
        src={activeTableSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute h-auto object-contain pointer-events-none z-[4]"
        style={{ ...activeTablePlacements.bgRight, filter: 'brightness(0.8) saturate(0.9)' }}
      />

      {/* 3. MODULAR HEARTH / OVEN & FIRE GLOW BEHIND THE MEZZANINE LOFT */}
      <img
        src={activeFireplaceSrc}
        alt={equipped.horno.name}
        draggable={false}
        style={activeHearthPlacement}
        className="absolute h-auto object-contain pointer-events-none z-[2] drop-shadow-[0_10px_16px_rgba(0,0,0,0.58)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[48%] top-[40%] w-[21%] h-[32%] rounded-full mix-blend-screen z-[3]"
        style={{
          background:
            'radial-gradient(circle, rgba(255,176,72,0.52) 0%, rgba(234,88,12,0.24) 48%, transparent 74%)',
          animation: 'tavernHearthGlow 3.1s ease-in-out infinite',
        }}
      />
      {/* Animated crackling fire glow inside fireplace arch */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[54.8%] top-[50.0%] w-[5.8%] h-[9.5%] rounded-full mix-blend-screen z-[3]"
        style={{
          background: activeHearthGlow,
          animation: 'tavernHearthGlow 1.9s ease-in-out infinite',
        }}
      />

      {/* 4. FULL TALL STAIRS & UPPER FLOOR MEZZANINE AT DOOR LEVEL */}
      <img
        src={activeStairsSrc}
        alt={equipped.escalera.name}
        draggable={false}
        style={activeStairsPlacement}
        className="absolute h-auto object-contain pointer-events-none z-[5] drop-shadow-[0_10px_14px_rgba(0,0,0,0.52)]"
      />

      {/* 6. MODULAR BAR COUNTER, KEGS & BOTTLE SHELVES */}
      <img
        src={activeBarSrc}
        alt={equipped.barra.name}
        draggable={false}
        style={activeBarPlacement}
        className="absolute h-auto object-contain pointer-events-none z-[8] drop-shadow-[0_14px_20px_rgba(0,0,0,0.62)]"
      />

      {/* 6B. BARTENDER LAYER BEHIND THE FRONT COUNTER (in front of shelves/kegs z-[8], behind front counter lip z-[10]) */}
      {behindBarChildren}

      {/* 6C. FOREGROUND BAR COUNTER LIP & COUNTERTOP OVERLAY */}
      <img
        src={activeBarSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute h-auto object-contain pointer-events-none z-[10]"
        style={{
          ...activeBarPlacement,
          clipPath: activeBarFrontClip,
        }}
      />

      {/* 7. MODULAR MAIN FLOOR TABLES, BENCHES & STOOLS */}
      <img
        src={activeTableSrc}
        alt="Mesa Lateral"
        draggable={false}
        style={activeTablePlacements.fgLeft}
        className="absolute h-auto object-contain pointer-events-none z-[10] drop-shadow-[0_12px_18px_rgba(0,0,0,0.68)]"
      />
      <img
        src={activeTableSrc}
        alt="Mesa Central"
        draggable={false}
        style={activeTablePlacements.fgCenter}
        className="absolute h-auto object-contain pointer-events-none z-[10] drop-shadow-[0_12px_18px_rgba(0,0,0,0.68)]"
      />

      {/* 8. SEATED HEROES LAYER (passed from TavernView) */}
      {children}

      {/* 9. MODULAR HANGING LANTERNS, HERB GARLANDS & SKILLET */}
      <img
        src={activeHerbThreeSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute left-[13.5%] top-[16.5%] w-[10.0%] h-auto object-contain pointer-events-none z-[15] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
      />
      <img
        src={activeHerbGarlandSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute left-[18.2%] top-[40.0%] w-[9.0%] h-auto object-contain pointer-events-none z-[15] drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
      />
      <img
        src={activeHerbSkilletSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute left-[66.2%] top-[36.0%] w-[7.6%] h-auto object-contain pointer-events-none z-[15] drop-shadow-[0_4px_8px_rgba(0,0,0,0.48)]"
      />

      {/* Tall Hanging Lantern (left-center beam) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[33.5%] top-[8.0%] w-[6.6%] z-[15]"
        style={{
          transformOrigin: 'top center',
          animation: 'tavernLanternSway 5.4s ease-in-out 0.7s infinite',
        }}
      >
        <div
          className="absolute left-[12%] bottom-[6%] w-[76%] h-[36%] rounded-full mix-blend-screen"
          style={{
            background: `radial-gradient(circle, ${activeLanternGlowColor} 0%, transparent 72%)`,
          }}
        />
        <img
          src={activeLanternTallSrc}
          alt=""
          draggable={false}
          className="w-full h-auto object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.55)]"
        />
      </div>

      {/* Large Foreground Hanging Lantern (center ceiling beam) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[41.2%] top-[0%] w-[8.8%] z-[15]"
        style={{
          transformOrigin: 'top center',
          animation: 'tavernLanternSway 4.8s ease-in-out infinite',
        }}
      >
        <div
          className="absolute left-[14%] bottom-[8%] w-[72%] h-[42%] rounded-full mix-blend-screen"
          style={{
            background: `radial-gradient(circle, ${activeLanternGlowColor} 0%, transparent 74%)`,
          }}
        />
        <img
          src={activeLanternLargeSrc}
          alt=""
          draggable={false}
          className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.62)]"
        />
      </div>
    </>
  );
};

export interface TavernModularBackdropProps {
  /** Normalized horizontal focal center (0..1), defaults to hearth + central tavern view */
  focusX?: number;
  className?: string;
}

/** Static, non-interactive framing of the new modular tavern for dialogue/VN backdrops */
export const TavernModularBackdrop: React.FC<TavernModularBackdropProps> = ({
  focusX = 0.54,
  className = 'relative w-full h-full',
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none overflow-hidden select-none ${className}`}
  >
    <div
      className="absolute top-0 bottom-0 left-1/2 select-none"
      style={{
        height: '100%',
        aspectRatio: `${TAVERN_SCENE_ASPECT}`,
        transform: `translateX(-${Math.round(focusX * 100)}%)`,
      }}
    >
      <TavernModularLayers />
    </div>
  </div>
);

export const TavernModularScene: React.FC<TavernModularSceneProps> = ({
  onOpenSecretDoor,
  onOpenKitchen,
  onOpenBar,
  hideUi = false,
  behindBarChildren,
  children,
}) => {

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ vw: 407, vh: 676 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const vw = el.clientWidth || 407;
      const vh = el.clientHeight || 676;
      setViewportSize({ vw, vh });
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Compute panoramic world stage size so height matches viewport at zoom 1.0
  // and width exceeds viewport cleanly (~16:9 panoramic interior).
  const stageSize = useMemo(() => {
    const { vw, vh } = viewportSize;
    const stageH = Math.max(vh, vw / TAVERN_SCENE_ASPECT);
    const stageW = stageH * TAVERN_SCENE_ASPECT;
    return { stageW, stageH };
  }, [viewportSize]);

  const clampCamera = useCallback(
    (x: number, y: number, zoom: number): CameraState => {
      const z = clamp(zoom, 1.0, 1.45);
      const { vw, vh } = viewportSize;
      const scaledW = stageSize.stageW * z;
      const scaledH = stageSize.stageH * z;
      const rightBoundW = Math.min(scaledW, Math.max(vw, scaledW * TAVERN_RIGHT_LIMIT_NX));
      const leftBoundX = Math.min(0, -(scaledW * TAVERN_LEFT_LIMIT_NX));
      const minX = Math.min(leftBoundX, vw - rightBoundW);
      const minY = Math.min(0, vh - scaledH);
      return {
        x: clamp(x, minX, leftBoundX),
        y: clamp(y, minY, 0),
        zoom: z,
      };
    },
    [viewportSize, stageSize]
  );

  const computeCenteredCamera = useCallback(
    (nx: number, ny: number, targetZoom: number): CameraState => {
      const { vw, vh } = viewportSize;
      const z = clamp(targetZoom, 1.0, 1.45);
      const rawX = vw * 0.5 - nx * stageSize.stageW * z;
      const rawY = vh * 0.5 - ny * stageSize.stageH * z;
      return clampCamera(rawX, rawY, z);
    },
    [viewportSize, stageSize, clampCamera]
  );

  const [camera, setCamera] = useState<CameraState>(() =>
    computeCenteredCamera(0.50, 0.52, 1.0)
  );
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;

  const [activeWaypointId, setActiveWaypointId] = useState<TavernWaypointId | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const animRafRef = useRef<number | null>(null);
  const hasInitializedCameraRef = useRef(false);

  const stopCameraAnimation = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  // Center initial camera cleanly once real viewport dimensions settle
  useEffect(() => {
    if (!hasInitializedCameraRef.current && viewportSize.vw > 0 && viewportSize.vh > 0) {
      hasInitializedCameraRef.current = true;
      const initial = computeCenteredCamera(0.50, 0.52, 1.0);
      cameraRef.current = initial;
      setCamera(initial);
    } else {
      setCamera((prev) => clampCamera(prev.x, prev.y, prev.zoom));
    }
  }, [viewportSize.vw, viewportSize.vh, computeCenteredCamera, clampCamera]);

  useEffect(() => {
    return () => stopCameraAnimation();
  }, [stopCameraAnimation]);

  const animateCameraTo = useCallback(
    (target: CameraState, durationMs = 460) => {
      stopCameraAnimation();
      const start = { ...cameraRef.current };
      const goal = clampCamera(target.x, target.y, target.zoom);
      const t0 = performance.now();

      const step = (now: number) => {
        const elapsed = now - t0;
        const p = Math.min(1, elapsed / durationMs);
        // Smooth easeOutCubic
        const ease = 1 - Math.pow(1 - p, 3);
        const next: CameraState = {
          x: start.x + (goal.x - start.x) * ease,
          y: start.y + (goal.y - start.y) * ease,
          zoom: start.zoom + (goal.zoom - start.zoom) * ease,
        };
        cameraRef.current = next;
        setCamera(next);
        if (p < 1) {
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [clampCamera, stopCameraAnimation]
  );

  const focusOnNormalizedPoint = useCallback(
    (nx: number, ny: number, targetZoom: number, waypointId: TavernWaypointId | null = null) => {
      setActiveWaypointId(waypointId);
      const target = computeCenteredCamera(nx, ny, targetZoom);
      animateCameraTo(target, 480);
    },
    [computeCenteredCamera, animateCameraTo]
  );

  const handleSelectWaypoint = useCallback(
    (wp: TavernWaypoint) => {
      sound.playSFX('tap');
      if (activeWaypointId === wp.id && cameraRef.current.zoom > 1.06) {
        // Re-tapping the already active waypoint pulls back gently to panoramic overview
        setActiveWaypointId(null);
        const overview = computeCenteredCamera(wp.nx, 0.5, 1.0);
        animateCameraTo(overview, 420);
      } else {
        focusOnNormalizedPoint(wp.nx, wp.ny, wp.zoom, wp.id);
      }
    },
    [activeWaypointId, computeCenteredCamera, animateCameraTo, focusOnNormalizedPoint]
  );

  const handleResetOverview = useCallback(() => {
    sound.playSFX('click');
    setActiveWaypointId(null);
    const currentCam = cameraRef.current;
    const centerNx = clamp(
      (viewportSize.vw * 0.5 - currentCam.x) / (stageSize.stageW * currentCam.zoom),
      0.2,
      0.8
    );
    animateCameraTo(computeCenteredCamera(centerNx, 0.5, 1.0), 420);
  }, [viewportSize.vw, stageSize.stageW, animateCameraTo, computeCenteredCamera]);

  // =========================================================================
  // POINTER PRESS & DRAG + TAP-TO-FOCUS ANY POINT
  // =========================================================================
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    lastTime: number;
    vx: number;
    vy: number;
    moved: boolean;
    startedOnInteractive: boolean;
  }>({
    active: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastTime: 0,
    vx: 0,
    vy: 0,
    moved: false,
    startedOnInteractive: false,
  });

  const getLogicalScale = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return { sx: 1, sy: 1 };
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { sx: 1, sy: 1 };
    return {
      sx: viewportSize.vw / rect.width,
      sy: viewportSize.vh / rect.height,
    };
  }, [viewportSize]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    const isInteractive = Boolean(
      target?.closest('button, [role="button"], [data-tavern-interactive="true"]')
    );

    stopCameraAnimation();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
      startedOnInteractive: isInteractive,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const totalDist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY);
    if (!d.moved && totalDist > 7) {
      d.moved = true;
      setIsDragging(true);
      setActiveWaypointId(null);
      try {
        viewportRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unavailable
      }
    }

    if (!d.moved) return;

    const { sx, sy } = getLogicalScale();
    const dx = (e.clientX - d.lastClientX) * sx;
    const dy = (e.clientY - d.lastClientY) * sy;
    const now = performance.now();
    const dt = Math.max(8, now - d.lastTime);

    d.vx = dx / dt;
    d.vy = dy / dt;
    d.lastClientX = e.clientX;
    d.lastClientY = e.clientY;
    d.lastTime = now;

    const cur = cameraRef.current;
    const next = clampCamera(cur.x + dx, cur.y + dy, cur.zoom);
    cameraRef.current = next;
    setCamera(next);
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>, allowTapFocus: boolean) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    setIsDragging(false);

    try {
      if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
        viewportRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (d.moved) {
      // Gentle inertial glide after releasing drag
      const speed = Math.hypot(d.vx, d.vy);
      if (speed > 0.18) {
        const cur = cameraRef.current;
        const glideX = cur.x + d.vx * 180;
        const glideY = cur.y + d.vy * 180;
        animateCameraTo({ x: glideX, y: glideY, zoom: cur.zoom }, 340);
      }
      return;
    }

    // Tap directly on the tavern background -> smooth pan + subtle zoom to that spot!
    if (allowTapFocus && !d.startedOnInteractive) {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const { sx, sy } = getLogicalScale();
      const localX = (e.clientX - rect.left) * sx;
      const localY = (e.clientY - rect.top) * sy;
      const cur = cameraRef.current;
      const worldX = (localX - cur.x) / cur.zoom;
      const worldY = (localY - cur.y) / cur.zoom;
      const nx = clamp(worldX / stageSize.stageW, 0.06, 0.89);
      const ny = clamp(worldY / stageSize.stageH, 0.25, 0.85);

      sound.playSFX('tap');
      if (cur.zoom > 1.14) {
        // Check if user tapped close to current center -> zoom back out softly, else pan to new spot
        const curCenterNx = (viewportSize.vw * 0.5 - cur.x) / (stageSize.stageW * cur.zoom);
        const curCenterNy = (viewportSize.vh * 0.5 - cur.y) / (stageSize.stageH * cur.zoom);
        if (Math.hypot(nx - curCenterNx, ny - curCenterNy) < 0.09) {
          setActiveWaypointId(null);
          animateCameraTo(computeCenteredCamera(nx, 0.5, 1.0), 420);
          return;
        }
      }
      focusOnNormalizedPoint(nx, ny, 1.18, null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    stopCameraAnimation();
    const cur = cameraRef.current;
    // Trackpad horizontal scroll or vertical scroll pans/zooms smoothly
    if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const { sx, sy } = getLogicalScale();
      const localX = (e.clientX - rect.left) * sx;
      const localY = (e.clientY - rect.top) * sy;
      const zoomFactor = e.deltaY < 0 ? 1.07 : 0.93;
      const nextZoom = clamp(cur.zoom * zoomFactor, 1.0, 1.45);
      const worldX = (localX - cur.x) / cur.zoom;
      const worldY = (localY - cur.y) / cur.zoom;
      const nextX = localX - worldX * nextZoom;
      const nextY = localY - worldY * nextZoom;
      const next = clampCamera(nextX, nextY, nextZoom);
      cameraRef.current = next;
      setCamera(next);
      if (nextZoom <= 1.04) setActiveWaypointId(null);
    } else {
      const next = clampCamera(cur.x - e.deltaX, cur.y - e.deltaY, cur.zoom);
      cameraRef.current = next;
      setCamera(next);
    }
  };

  const activeWaypoint = useMemo(
    () => TAVERN_WAYPOINTS.find((w) => w.id === activeWaypointId) || null,
    [activeWaypointId]
  );

  const handleTriggerWaypointAction = (id: TavernWaypointId) => {
    if (id === 'door') onOpenSecretDoor();
    else if (id === 'fireplace') onOpenKitchen();
    else if (id === 'bar') onOpenBar();
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, true)}
      onPointerCancel={(e) => finishPointer(e, false)}
      onWheel={handleWheel}
      className={`absolute inset-0 overflow-hidden touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <style>{`
        @keyframes tavernPointPulse {
          0%, 100% { transform: scale(1); opacity: 0.92; }
          50% { transform: scale(1.16); opacity: 1; }
        }
        @keyframes tavernPointRing {
          0% { transform: scale(0.85); opacity: 0.72; }
          100% { transform: scale(1.75); opacity: 0; }
        }
      `}</style>

      {/* =================================================================== */}
      {/* PANORAMIC MODULAR TAVERN WORLD STAGE (1376x768 proportions)         */}
      {/* =================================================================== */}
      <div
        style={{
          width: stageSize.stageW,
          height: stageSize.stageH,
          transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
        className="relative select-none"
      >
        <TavernModularLayers behindBarChildren={behindBarChildren}>
          {children}
        </TavernModularLayers>

        {/* 10. DIRECT ACTION HITBOXES (Door, Fireplace/Oven, Bar) */}
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={() => {
            focusOnNormalizedPoint(0.31, 0.50, 1.24, 'door');
            onOpenSecretDoor();
          }}
          className="absolute left-[28.2%] top-[44.0%] w-[5.8%] h-[16.5%] z-[16] rounded-t-md cursor-pointer focus:outline-none hover:bg-amber-300/15 transition-colors"
          title="Puerta al Santuario Subterráneo"
          aria-label="Puerta al Santuario Subterráneo"
        />
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={() => {
            focusOnNormalizedPoint(0.58, 0.49, 1.24, 'fireplace');
            onOpenKitchen();
          }}
          className="absolute left-[54.8%] top-[48.0%] w-[8.4%] h-[16.0%] z-[16] rounded-t-full cursor-pointer focus:outline-none hover:bg-orange-400/15 transition-colors"
          title="Horno de la Taberna · Cocinar Platos"
          aria-label="Abrir Menú de Cocina del Horno"
        />
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={() => {
            focusOnNormalizedPoint(0.785, 0.58, 1.18, 'bar');
            onOpenBar();
          }}
          className="absolute left-[88.5%] top-[27.5%] w-[10.8%] h-[22%] z-[16] rounded-xl cursor-pointer focus:outline-none hover:bg-amber-400/10 transition-colors"
          title="Barriles y Estantería · Barra de Cócteles"
          aria-label="Abrir Barra de Cócteles desde Barriles"
        />
        <button
          type="button"
          data-tavern-interactive="true"
          onClick={() => {
            focusOnNormalizedPoint(0.785, 0.58, 1.18, 'bar');
            onOpenBar();
          }}
          className="absolute left-[59.5%] top-[59.5%] w-[38%] h-[16%] z-[15] rounded-xl cursor-pointer focus:outline-none hover:bg-amber-400/10 transition-colors"
          title="Barra de la Taberna · Alcoholes y Cócteles"
          aria-label="Abrir Barra de la Taberna para fabricar alcoholes y cócteles"
        />

        {/* 11. INTERACTIVE CAMERA WAYPOINT DOTS IN THE SCENE */}
        {!hideUi &&
          TAVERN_WAYPOINTS.map((wp) => {
          const isActive = activeWaypointId === wp.id;
          return (
            <button
              key={`scene-point-${wp.id}`}
              type="button"
              data-tavern-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                handleSelectWaypoint(wp);
              }}
              style={{ left: `${wp.dotX}%`, top: `${wp.dotY}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-[18] group flex flex-col items-center cursor-pointer focus:outline-none p-1.5"
              title={`Enfocar: ${wp.label}`}
              aria-label={`Desplazar y hacer zoom a ${wp.label}`}
            >
              <span className="relative flex items-center justify-center w-6 h-6">
                <span
                  className={`absolute inset-0 rounded-full border-2 ${
                    isActive ? 'border-[#FEF08A]' : 'border-[#F59E0B]/85'
                  }`}
                  style={{ animation: 'tavernPointRing 2.1s ease-out infinite' }}
                />
                <span
                  className={`w-4 h-4 rounded-full border-2 border-[#240F04] shadow-[0_2px_6px_rgba(0,0,0,0.8)] flex items-center justify-center transition-transform group-hover:scale-115 ${
                    isActive
                      ? 'bg-[#FEF08A] ring-2 ring-[#F59E0B]'
                      : 'bg-gradient-to-b from-[#FDE68A] to-[#D97706]'
                  }`}
                  style={isActive ? undefined : { animation: 'tavernPointPulse 2.4s ease-in-out infinite' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#240F04]" />
                </span>
              </span>
              <span
                className={`mt-0.5 px-1.5 py-[1px] rounded border text-[8px] font-serif font-black tracking-tight shadow-[0_2px_4px_rgba(0,0,0,0.75)] transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2A1407]/95 border-[#FACC15] text-[#FEF08A] opacity-100 scale-105'
                    : 'bg-[#1c0c04]/85 border-[#92400e]/90 text-[#FDE68A]/95 opacity-90 group-hover:opacity-100'
                }`}
              >
                {wp.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle edge vignette inside viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[19]"
        style={{
          background:
            'radial-gradient(ellipse 90% 85% at 50% 48%, transparent 62%, rgba(12,4,2,0.48) 100%)',
        }}
      />

      {/* =================================================================== */}
      {/* COMPACT BOTTOM POINT NAVIGATION & ZOOM BAR (above GameFooter)       */}
      {/* =================================================================== */}
      {!hideUi && (
      <div className="pointer-events-none absolute inset-x-0 bottom-[74px] z-[22] flex flex-col items-center gap-1.5 px-2.5">
        {/* Contextual quick action button when focused on an actionable zone */}
        {activeWaypoint?.actionLabel && (
          <button
            type="button"
            data-tavern-interactive="true"
            onClick={() => handleTriggerWaypointAction(activeWaypoint.id)}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-lg border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-110 text-[#240F04] shadow-[inset_0_1.5px_0_#FEF3C7,0_3px_0_#160702] font-serif font-black text-[10px] cursor-pointer active:translate-y-0.5 transition-all"
          >
            {activeWaypoint.id === 'fireplace' && <Flame className="w-3.5 h-3.5 text-[#9A3412]" />}
            {activeWaypoint.id === 'door' && <DoorOpen className="w-3.5 h-3.5 text-[#7C2D12]" />}
            {activeWaypoint.id === 'bar' && <Wine className="w-3.5 h-3.5 text-[#7C2D12]" />}
            <span>{activeWaypoint.actionLabel}</span>
          </button>
        )}

        {/* Waypoint dots bar + overview reset */}
        <div
          data-tavern-interactive="true"
          className="pointer-events-auto flex items-center gap-1 px-2 py-1 rounded-xl border-2 border-[#2A1407] bg-[#1e0c05]/90 backdrop-blur-[2px] shadow-[inset_0_1px_0_rgba(253,230,138,0.22),0_4px_10px_rgba(0,0,0,0.75)]"
        >
          <Compass className="w-3.5 h-3.5 text-[#E5A93B] shrink-0 mr-0.5" aria-hidden="true" />
          {TAVERN_WAYPOINTS.map((wp) => {
            const isActive = activeWaypointId === wp.id;
            return (
              <button
                key={`bar-point-${wp.id}`}
                type="button"
                onClick={() => handleSelectWaypoint(wp)}
                className={`px-2 py-1 rounded-lg font-serif font-black text-[9.5px] tracking-tight transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E5A93B] text-[#240F04] border border-[#2A1407] shadow-[inset_0_1px_0_#FEF3C7]'
                    : 'text-[#FDE68A]/90 hover:text-white hover:bg-white/10 border border-transparent'
                }`}
                title={`Ir a ${wp.label}`}
              >
                {wp.label}
              </button>
            );
          })}

          {camera.zoom > 1.04 && (
            <button
              type="button"
              onClick={handleResetOverview}
              className="ml-0.5 px-1.5 py-1 rounded-lg bg-[#5C2D0C] hover:brightness-115 border border-[#E5A93B]/60 text-[#FEF3C7] flex items-center gap-1 text-[9px] font-serif font-black cursor-pointer active:scale-95 transition-all"
              title="Alejar a vista general"
              aria-label="Alejar a vista general"
            >
              <Maximize2 className="w-3 h-3 text-[#FDE68A]" />
            </button>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
