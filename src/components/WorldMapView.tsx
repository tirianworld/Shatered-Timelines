import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';

type WorldPlaneId = 'plano_material' | 'plano_suenos';
import {
  Swords,
  Shield,
  FlaskConical,
  Beer,
  Anvil,
  Skull,
  MapPin,
  Sparkles,
  Compass,
} from 'lucide-react';

export interface MapInteractiveLocation {
  id: string;
  name: string;
  subtitle: string;
  typeBadge: string;
  badgeStyle: string;
  description: string;
  top: string; // percentage string
  left: string; // percentage string
  widthPercent: number; // width relative to map canvas
  aspectRatio: string;
  imageSrc: string;
  actionLabel: string;
  actionIcon?: 'swords' | 'skull' | 'mapPin';
  action: () => void;
  quickLinks?: Array<{
    label: string;
    icon: 'potions' | 'tavern' | 'forge' | 'santuario' | 'quest' | 'plane';
    action: () => void;
  }>;
}

export const WorldMapView: React.FC = () => {
  const {
    navigateTo,
    setPendingMissionLaunch,
    activeWorldPlane,
    setActiveWorldPlane,
    isDreamPlaneUnlocked,
  } = useGame();
  const [selectedLocation, setSelectedLocation] = useState<MapInteractiveLocation | null>(null);

  const effectivePlane: WorldPlaneId =
    activeWorldPlane === 'plano_suenos' && isDreamPlaneUnlocked
      ? 'plano_suenos'
      : 'plano_material';

  // Dimensions matching each map artwork aspect ratio
  // Plano Material: 2048 x 1255 (1.6318) -> 1224 x 750
  // Plano de los Sueños: 1600 x 900 (1.7778) -> 1333 x 750
  const mapWidth = effectivePlane === 'plano_suenos' ? 1333 : 1224;
  const mapHeight = 750;

  // Container & Pan state
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 407, height: 680 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Drag tracking refs
  const isDraggingRef = useRef(false);
  const pointerStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });
  const dragDistanceRef = useRef(0);
  const pointerCapturedRef = useRef(false);
  const lastClickTimestampRef = useRef(0);

  // Update container size on mount / resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth || 407,
          height: containerRef.current.clientHeight || 680,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Clamping helper
  const clampPan = useCallback(
    (x: number, y: number, currentMapW: number, currentMapH: number) => {
      const minX = Math.min(0, containerSize.width - currentMapW);
      const minY = Math.min(0, containerSize.height - currentMapH);
      const clampedX = Math.min(0, Math.max(minX, x));
      const clampedY = Math.min(0, Math.max(minY, y));
      return { x: clampedX, y: clampedY };
    },
    [containerSize.width, containerSize.height]
  );

  // Center on focal landmark for the active plane
  const centerOnActivePlane = useCallback(
    (plane: WorldPlaneId = effectivePlane, currentMapW = mapWidth, currentMapH = mapHeight) => {
      const focalX = plane === 'plano_suenos' ? currentMapW * 0.505 : currentMapW * 0.592;
      const focalY = plane === 'plano_suenos' ? currentMapH * 0.515 : currentMapH * 0.575;
      const targetX = -(focalX - containerSize.width / 2);
      const targetY = -(focalY - containerSize.height / 2);
      setPan(clampPan(targetX, targetY, currentMapW, currentMapH));
    },
    [effectivePlane, containerSize.width, containerSize.height, mapWidth, mapHeight, clampPan]
  );

  // Re-center when plane or container size changes
  useEffect(() => {
    centerOnActivePlane(effectivePlane, mapWidth, mapHeight);
    setSelectedLocation(null);
  }, [effectivePlane, mapWidth, mapHeight, containerSize.width, containerSize.height, centerOnActivePlane]);

  // Pointer event handlers for drag-to-pan
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('.map-control-btn') || target.closest('.map-location-btn')) {
      return;
    }

    isDraggingRef.current = true;
    dragDistanceRef.current = 0;
    pointerCapturedRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { x: pan.x, y: pan.y };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    dragDistanceRef.current = Math.hypot(dx, dy);

    if (dragDistanceRef.current > 6 && !pointerCapturedRef.current) {
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointerCapturedRef.current = true;
      } catch {}
    }

    const nextX = panStartRef.current.x + dx;
    const nextY = panStartRef.current.y + dy;
    setPan(clampPan(nextX, nextY, mapWidth, mapHeight));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (pointerCapturedRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      pointerCapturedRef.current = false;
    }
  };

  const handleLocationClick = (loc: MapInteractiveLocation) => {
    const now = Date.now();
    if (now - lastClickTimestampRef.current < 250) return;
    lastClickTimestampRef.current = now;
    sound.playSFX('click');
    setSelectedLocation(loc);
  };

  const materialLocations: MapInteractiveLocation[] = [
    {
      id: 'aldea_icespear',
      name: 'Aldea de Icespear',
      subtitle: 'Santuario Principal & Campamento',
      typeBadge: 'Zona Segura • Refugio, Forja & Taberna',
      badgeStyle: 'mat-emerald bg-[#1D8A5A] border-[#103824] text-white',
      description:
        'El corazón del asentamiento helado bajo la sombra del castillo. Aquí se ubican el Gran Santuario, la Forja rúnica del enano, la Taberna de Arlem y la Botica de Pociones de Icespear.',
      top: '58.0%',
      left: '59.2%',
      widthPercent: 12,
      aspectRatio: '1 / 1',
      imageSrc: '/assets/backgrounds/icespear_icono_inkarnate.webp',
      actionLabel: 'Entrar al Gran Santuario',
      actionIcon: 'mapPin',
      action: () => {
        navigateTo('santuario');
      },
      quickLinks: [
        {
          label: 'Taberna de Arlem',
          icon: 'tavern',
          action: () => navigateTo('tavern'),
        },
        {
          label: 'Forja Rúnica',
          icon: 'forge',
          action: () => navigateTo('forge'),
        },
        {
          label: 'Botica de Pociones',
          icon: 'potions',
          action: () => navigateTo('potions'),
        },
      ],
    },
    {
      id: 'asalto_orco',
      name: 'Asalto Orco • Paso Helado',
      subtitle: '¡Emergencia! Familia Tiefling Acorralada',
      typeBadge: 'Misión Aleatoria • Banda Caníbal',
      badgeStyle: 'mat-crimson bg-[#B93829] border-[#2A0B07] text-white',
      description:
        '¡Una horda de orcos voraces liderada por el Caudillo Gorrak ha acorralado a una madre tiefling y a su pequeña hija! Claman que nunca han probado la carne de tiefling y pretenden devorarlas vivas. Botín garantizado: Fragmentos Óseos, Colmillos Desgastados y Talismán de Jefe Orco.',
      top: '38.0%',
      left: '36.0%',
      widthPercent: 13,
      aspectRatio: '1 / 1',
      imageSrc: '/assets/combat/asalto_orco_badge.webp',
      actionLabel: '¡Socorrer a las Tieflings!',
      actionIcon: 'swords',
      action: () => {
        setPendingMissionLaunch({ missionId: 'evento_asalto_orco', destination: 'story' });
        navigateTo('party');
      },
      quickLinks: [
        {
          label: 'Ver Misiones',
          icon: 'quest',
          action: () => navigateTo('quest'),
        },
      ],
    },
    {
      id: 'emboscada_bandidos',
      name: 'Vado de los Riscos',
      subtitle: 'Emboscada de Forajidos',
      typeBadge: 'Misión de Mapa • Ladrones de Camino',
      badgeStyle: 'mat-terracotta bg-[#D46224] border-[#2A1407] text-white',
      description:
        'Un paso estrecho flanqueado por peñascos donde bandidos y salteadores acechan a las caravanas con virotes y dagas envenenadas. Botín garantizado: Montón de Arapos y Libro Sagrado.',
      top: '68.0%',
      left: '38.0%',
      widthPercent: 13,
      aspectRatio: '1 / 1',
      imageSrc: '/assets/combat/emboscada_bandidos_badge.webp',
      actionLabel: '¡Repeler a los Bandidos!',
      actionIcon: 'swords',
      action: () => {
        setPendingMissionLaunch({ missionId: 'evento_emboscada_bandidos', destination: 'story' });
        navigateTo('party');
      },
      quickLinks: [
        {
          label: 'Ver Misiones',
          icon: 'quest',
          action: () => navigateTo('quest'),
        },
      ],
    },
  ];

  const dreamLocations: MapInteractiveLocation[] = [
    {
      id: 'coliseo_suenos',
      name: 'El Coliseo de los Sueños',
      subtitle: 'Torneo de Varianthel • 3 Rondas',
      typeBadge: 'Evento de Torneo • Arena de Varianthel',
      badgeStyle: 'mat-wood-oak bg-[#4A2511] border-[#2A1407] text-[#FDE68A]',
      description:
        'La gran arena suspendida en el corazón del Plano de los Sueños. El Príncipe Varianthel observa desde su palco dorado: vence a sus Gladiadores Oníricos en tres rondas para liberar a Chispo Deez.',
      top: '51.5%',
      left: '50.5%',
      widthPercent: 15,
      aspectRatio: '1 / 1',
      imageSrc: '/assets/combat/coliseo_onirico_icon.webp',
      actionLabel: '¡Entrar al Torneo del Coliseo!',
      actionIcon: 'swords',
      action: () => {
        setPendingMissionLaunch({ missionId: 'evento_coliseo_suenos', destination: 'combat' });
        navigateTo('party');
      },
      quickLinks: [
        {
          label: 'Volver al Plano Material',
          icon: 'plane',
          action: () => setActiveWorldPlane('plano_material'),
        },
        {
          label: 'Ver Misiones',
          icon: 'quest',
          action: () => navigateTo('quest'),
        },
      ],
    },
  ];

  const locations = effectivePlane === 'plano_suenos' ? dreamLocations : materialLocations;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full min-h-[580px] flex-1 overflow-hidden select-none touch-none ${
        effectivePlane === 'plano_suenos' ? 'bg-[#12081f]' : 'bg-[#101413]'
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Draggable Map Plane (Artwork + Interactive Site Buttons) */}
      <div
        style={{
          width: `${mapWidth}px`,
          height: `${mapHeight}px`,
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
          transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
        className="relative will-change-transform pointer-events-auto"
      >
        <img
          src={
            effectivePlane === 'plano_suenos'
              ? '/assets/backgrounds/plano_suenos_map.webp'
              : '/assets/aistudio/icespear_map_8551bb2c.webp'
          }
          alt={
            effectivePlane === 'plano_suenos'
              ? 'Mapa del Plano de los Sueños'
              : 'Mapa del Mundo Icespear'
          }
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Interactive Locations Layer */}
        <div className="absolute inset-0 pointer-events-auto">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleLocationClick(loc);
              }}
              style={{
                top: loc.top,
                left: loc.left,
                width: `${loc.widthPercent}%`,
              }}
              className="map-location-btn absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group focus:outline-none z-20 flex flex-col items-center touch-manipulation active:scale-95 transition-transform"
              title={loc.name}
            >
              <div
                style={{ aspectRatio: loc.aspectRatio }}
                className="relative w-full rounded-full transition-transform duration-150 group-hover:scale-115"
              >
                <div
                  className={`absolute inset-0 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                    effectivePlane === 'plano_suenos' ? 'bg-purple-400/35' : 'bg-amber-500/20'
                  }`}
                />
                <img
                  src={loc.imageSrc}
                  alt={loc.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]"
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Left: Rosa de los Vientos Plane Menu Button */}
      <div className="absolute bottom-24 left-3 z-30 pointer-events-auto">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            sound.playSFX('click');
            navigateTo('planes');
          }}
          className="map-control-btn group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
          title="Rosa de los Vientos • Planos"
        >
          <img
            src="/assets/items/rosa_vientos_icon.webp"
            alt="Rosa de los Vientos"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
          />
        </button>
      </div>

      {/* Bottom Right: Circular SANTUARIO Cabin Button (Positioned safely above bottom footer) */}
      <div className="absolute bottom-24 right-3 z-30 pointer-events-auto">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            sound.playSFX('click');
            navigateTo('santuario');
          }}
          className="map-control-btn group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
          title="Volver al Santuario"
        >
          <img
            src="/assets/backgrounds/icespear SANTUARIO BUTTON.webp"
            alt="SANTUARIO"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
          />
        </button>
      </div>

      {/* Location Details Fantasy Popover Modal */}
      {selectedLocation && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedLocation(null)}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-3 pointer-events-auto select-none animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[366px] h-[min(86%,550px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
          >
            <img
              src="/assets/ui/rates_parchment_scroll.webp"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
            />
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setSelectedLocation(null);
              }}
              aria-label="Cerrar detalles"
              className="absolute top-[11.4%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.8%] bottom-[13%] flex flex-col justify-between gap-2 py-1 text-center overflow-y-auto no-scrollbar">
              {/* Modal Header */}
              <div className="flex flex-col text-left pb-1.5 border-b-2 border-[#8E6232]/50 pr-8 shrink-0">
                <span className="text-[#281004] font-serif font-black text-[14px] leading-tight">
                  {selectedLocation.name}
                </span>
                <span className="text-[10px] text-[#6E3E1B] font-mono font-bold">
                  {selectedLocation.subtitle}
                </span>
              </div>

              {/* Location Illustration Preview */}
              <div className="relative w-full h-24 mat-wood-dark bg-[#36190A] rounded-[9px] border-2 border-[#2A1407] shadow-[inset_0_2px_0_rgba(0,0,0,0.4)] flex items-center justify-center overflow-hidden p-2 shrink-0">
                <img
                  src={selectedLocation.imageSrc}
                  alt={selectedLocation.name}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              {/* Type & Threat Badge */}
              <div className="flex justify-center shrink-0">
                <span
                  className={`text-[10px] font-serif font-black px-2.5 py-1 rounded-[7px] border-2 flex items-center gap-1 shadow-[0_2px_0_#160702] ${selectedLocation.badgeStyle}`}
                >
                  <Shield className="w-3 h-3" />
                  {selectedLocation.typeBadge}
                </span>
              </div>

              {/* Atmospheric Lore Description */}
              <p className="text-[11px] font-semibold text-[#281004] leading-relaxed text-left mat-parchment-inset bg-[#E8CE9F] p-2.5 rounded-[8px] border-2 border-[#8E6232]">
                {selectedLocation.description}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col gap-1.5 pt-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    const act = selectedLocation.action;
                    setSelectedLocation(null);
                    act();
                  }}
                  className="w-full py-2.5 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[#240F04] font-serif font-black text-xs shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] cursor-pointer flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform"
                >
                  {selectedLocation.actionIcon === 'skull' ? (
                    <Skull className="w-4 h-4 text-[#240F04]" />
                  ) : selectedLocation.actionIcon === 'mapPin' ? (
                    <MapPin className="w-4 h-4 text-[#240F04]" />
                  ) : (
                    <Swords className="w-4 h-4 text-[#240F04]" />
                  )}
                  <span>{selectedLocation.actionLabel}</span>
                </button>

                {/* Quick Links for Locations */}
                {selectedLocation.quickLinks && selectedLocation.quickLinks.length > 0 && (
                  <div className="grid grid-cols-1 gap-1.5">
                    {selectedLocation.quickLinks.map((ql, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSelectedLocation(null);
                          ql.action();
                        }}
                        className="w-full py-1.5 px-3 rounded-[7px] mat-wood-oak bg-[#4A2511] hover:bg-[#5E3219] border-2 border-[#2A1407] text-[#FDE68A] font-serif font-black text-[11px] shadow-[inset_0_1px_0_#7C4623,0_2px_0_#160702] cursor-pointer flex items-center justify-center gap-1.5 active:translate-y-0.5 transition-transform"
                      >
                        {ql.icon === 'potions' && <FlaskConical className="w-3.5 h-3.5 text-[#6EE7B7]" />}
                        {ql.icon === 'tavern' && <Beer className="w-3.5 h-3.5 text-[#FDE68A]" />}
                        {ql.icon === 'forge' && <Anvil className="w-3.5 h-3.5 text-[#FDBA74]" />}
                        {ql.icon === 'santuario' && <Sparkles className="w-3.5 h-3.5 text-[#FEF08A]" />}
                        {ql.icon === 'quest' && <Swords className="w-3.5 h-3.5 text-[#FDE68A]" />}
                        {ql.icon === 'plane' && <Compass className="w-3.5 h-3.5 text-[#DDD6FE]" />}
                        <span>{ql.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
