import React, { useEffect, useState } from 'react';
import {
  SANCTUARY_BUILDINGS,
  isBuildingUpgradedVisual,
  type SanctuaryBuildingId,
} from '../data/sanctuaryCityData';
import { useModularPropCutout, type ModularCutoutOptions } from '../utils/modularPropCutout';
import { renderSanctuaryModelDataUrl } from '../utils/sanctuaryModelRenderer';

const BUILDING_CUTOUT_OPTIONS: Partial<Record<SanctuaryBuildingId, ModularCutoutOptions>> = {
  castillo: { punchInteriorPockets: false },
  taberna: { punchInteriorPockets: false },
  herreria: { punchInteriorPockets: false },
  sede_orden: { punchInteriorPockets: false },
  mina_minerales: { punchInteriorPockets: false },
  puesto_tala: { punchInteriorPockets: false },
  granja: { punchInteriorPockets: false },
  cuartel: { punchInteriorPockets: false },
  gran_forja_enana: { punchInteriorPockets: false },
  mina_plata_profunda: { punchInteriorPockets: false },
  fundicion_runica: { punchInteriorPockets: false },
  cerveceria_enana: { punchInteriorPockets: false },
  mazmorra_midas: { punchInteriorPockets: false },
};

const IsometricSvgBuilding: React.FC<{
  variant: 'sede_orden' | 'residencia' | 'almacen_oro' | 'fuente_hielo';
  level?: number;
  className?: string;
}> = ({ variant, level = 1, className = 'w-full h-full' }) => {
  if (variant === 'sede_orden') {
    return (
      <svg viewBox="0 0 180 170" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Stone plinth */}
        <polygon points="90,158 18,120 90,84 162,120" fill="#8B8C89" stroke="#1C1108" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="18,120 90,158 90,164 18,126" fill="#5D5E5B" stroke="#1C1108" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="90,158 162,120 162,126 90,164" fill="#494A47" stroke="#1C1108" strokeWidth="3" strokeLinejoin="round" />

        {/* Left & Right stone/timber walls */}
        <polygon points="32,115 90,145 90,90 32,60" fill="#D5BE9A" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="90,145 148,115 148,60 90,90" fill="#B59B74" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />

        {/* Timber framing beams */}
        <line x1="60" y1="74" x2="60" y2="129" stroke="#4D2912" strokeWidth="4" />
        <line x1="120" y1="74" x2="120" y2="129" stroke="#4D2912" strokeWidth="4" />

        {/* Arched Guild Door */}
        <path d="M51 124 V103 C51 94 69 94 69 103 V133 Z" fill="#4D2912" stroke="#1C1108" strokeWidth="2.8" />
        <path d="M55 125 V105 C55 99 65 99 65 105 V130 Z" fill="#6D3B1A" />
        {/* Warm side windows */}
        <polygon points="103,95 113,90 113,106 103,111" fill="#FBBF24" stroke="#1C1108" strokeWidth="2.4" />
        <polygon points="128,82 138,77 138,93 128,98" fill="#FBBF24" stroke="#1C1108" strokeWidth="2.4" />

        {/* Blue Slate Steep Roof */}
        <polygon points="22,64 90,98 90,34" fill="#2A4D75" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="90,98 158,64 90,34" fill="#1D3654" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        {/* Gold roof ridge & spire */}
        <polygon points="75,39 90,16 105,39 90,48" fill="#E5A93B" stroke="#1C1108" strokeWidth="2.8" strokeLinejoin="round" />
        <line x1="90" y1="16" x2="90" y2="4" stroke="#1C1108" strokeWidth="3" />
        <polygon points="90,5 114,12 90,20" fill="#2563EB" stroke="#1C1108" strokeWidth="2.4" />

        {/* Twin Guild Banners on Facade */}
        <polygon points="36,75 46,80 46,102 41,97 36,100" fill="#1D4ED8" stroke="#1C1108" strokeWidth="2.2" />
        <polygon points="74,94 84,99 84,121 79,116 74,119" fill="#1D4ED8" stroke="#1C1108" strokeWidth="2.2" />
        <circle cx="41" cy="86" r="2.6" fill="#FDE047" />
        <circle cx="79" cy="105" r="2.6" fill="#FDE047" />

        {/* High tier golden trim */}
        {level >= 3 && (
          <circle cx="90" cy="64" r="6" fill="#FBBF24" stroke="#1C1108" strokeWidth="2.2" />
        )}
      </svg>
    );
  }

  if (variant === 'residencia') {
    return (
      <svg viewBox="0 0 180 170" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Base earth/stone pad */}
        <polygon points="90,156 26,122 90,88 154,122" fill="#7D8C5C" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="26,122 90,156 90,162 26,128" fill="#545E3E" stroke="#1C1108" strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="90,156 154,122 154,128 90,162" fill="#3F472E" stroke="#1C1108" strokeWidth="2.8" strokeLinejoin="round" />

        {/* Cottage walls */}
        <polygon points="40,118 90,144 90,98 40,72" fill="#E3C9A3" stroke="#1C1108" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="90,144 140,118 140,72 90,98" fill="#C4A57A" stroke="#1C1108" strokeWidth="3" strokeLinejoin="round" />

        {/* Chimney */}
        <polygon points="116,74 130,67 130,36 116,43" fill="#78716C" stroke="#1C1108" strokeWidth="2.8" />
        <polygon points="106,69 116,74 116,43 106,38" fill="#A8A29E" stroke="#1C1108" strokeWidth="2.8" />
        <polygon points="106,38 118,32 130,36 116,43" fill="#D6D3D1" stroke="#1C1108" strokeWidth="2.5" />

        {/* Door & glowing window */}
        <polygon points="56,125 69,132 69,105 56,98" fill="#6D3B1A" stroke="#1C1108" strokeWidth="2.5" />
        <polygon points="104,104 122,95 122,113 104,122" fill="#FDE047" stroke="#1C1108" strokeWidth="2.5" />
        <line x1="113" y1="99" x2="113" y2="118" stroke="#1C1108" strokeWidth="2" />

        {/* Roof with snow trim */}
        <polygon points="30,76 90,104 106,56 48,40" fill="#B45309" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="90,104 148,76 106,56" fill="#78350F" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M35,73 Q65,86 90,101 Q118,86 144,74" stroke="#F8FAFC" strokeWidth="4.5" strokeLinecap="round" />

        {/* Firewood log stack outside */}
        <circle cx="44" cy="126" r="5" fill="#92400E" stroke="#1C1108" strokeWidth="2" />
        <circle cx="51" cy="130" r="5" fill="#B45309" stroke="#1C1108" strokeWidth="2" />
        {level >= 3 && (
          <polygon points="84,48 90,34 96,48" fill="#FBBF24" stroke="#1C1108" strokeWidth="2" />
        )}
      </svg>
    );
  }

  if (variant === 'almacen_oro') {
    return (
      <svg viewBox="0 0 180 170" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Stone vault foundation */}
        <polygon points="90,156 22,120 90,84 158,120" fill="#71717A" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="22,120 90,156 90,162 22,126" fill="#52525B" stroke="#1C1108" strokeWidth="2.8" />
        <polygon points="90,156 158,120 158,126 90,162" fill="#3F3F46" stroke="#1C1108" strokeWidth="2.8" />

        {/* Oak & Iron vault body */}
        <polygon points="36,116 90,144 90,88 36,60" fill="#7C3F19" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="90,144 144,116 144,60 90,88" fill="#5A2C10" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />

        {/* Heavy brass corner brackets */}
        <polygon points="84,141 96,141 96,88 84,88" fill="#E5A93B" stroke="#1C1108" strokeWidth="2.4" />
        {/* Vault round steel door */}
        <ellipse cx="63" cy="108" rx="13" ry="16" fill="#94A3B8" stroke="#1C1108" strokeWidth="2.8" />
        <circle cx="63" cy="108" r="6" fill="#FBBF24" stroke="#1C1108" strokeWidth="2" />

        {/* Sloped golden-trimmed vault roof */}
        <polygon points="28,63 90,94 152,63 90,34" fill="#B45309" stroke="#1C1108" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="44,62 90,84 136,62 90,42" fill="#F59E0B" stroke="#1C1108" strokeWidth="2.4" strokeLinejoin="round" />

        {/* Overflowing gold coin pile & chest */}
        <polygon points="104,126 126,115 138,122 116,133" fill="#92400E" stroke="#1C1108" strokeWidth="2.4" />
        <circle cx="114" cy="122" r="5" fill="#FACC15" stroke="#1C1108" strokeWidth="1.8" />
        <circle cx="122" cy="119" r="5" fill="#FDE047" stroke="#1C1108" strokeWidth="1.8" />
        <circle cx="128" cy="123" r="4.5" fill="#FACC15" stroke="#1C1108" strokeWidth="1.8" />
        {level >= 3 && (
          <polygon points="90,26 97,38 90,45 83,38" fill="#38BDF8" stroke="#1C1108" strokeWidth="2.2" />
        )}
      </svg>
    );
  }

  // fuente_hielo
  return (
    <svg viewBox="0 0 180 170" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Stone octagon base */}
      <ellipse cx="90" cy="124" rx="58" ry="30" fill="#64748B" stroke="#1C1108" strokeWidth="3.2" />
      <ellipse cx="90" cy="118" rx="54" ry="26" fill="#94A3B8" stroke="#1C1108" strokeWidth="3" />
      {/* Glowing ice water pool */}
      <ellipse cx="90" cy="118" rx="44" ry="20" fill="#0EA5E9" stroke="#1C1108" strokeWidth="2.4" />
      <ellipse cx="90" cy="118" rx="33" ry="13" fill="#38BDF8" opacity="0.85" />
      {/* Center pillar & upper basin */}
      <rect x="81" y="76" width="18" height="42" rx="4" fill="#CBD5E1" stroke="#1C1108" strokeWidth="2.8" />
      <ellipse cx="90" cy="76" rx="26" ry="12" fill="#94A3B8" stroke="#1C1108" strokeWidth="2.8" />
      <ellipse cx="90" cy="74" rx="20" ry="8" fill="#7DD3FC" />
      {/* Ice crystal spire */}
      <polygon points="90,26 102,56 90,70 78,56" fill="#67E8F9" stroke="#1C1108" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="90,26 102,56 90,70" fill="#06B6D4" stroke="#1C1108" strokeWidth="2.2" strokeLinejoin="round" />
      {/* Water splash arcs */}
      <path d="M74 75 Q64 92 66 112" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
      <path d="M106 75 Q116 92 114 112" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
      {level >= 2 && (
        <circle cx="90" cy="48" r="4" fill="#FFFFFF" opacity="0.8" />
      )}
    </svg>
  );
};

interface SanctuaryBuildingVisualProps {
  buildingId: SanctuaryBuildingId;
  level?: number;
  className?: string;
  spriteSrcOverride?: string;
  prefer3D?: boolean;
  yawDeg?: number;
}

export const SanctuaryBuildingVisual: React.FC<SanctuaryBuildingVisualProps> = ({
  buildingId,
  level = 1,
  className = 'w-full h-full object-contain',
  spriteSrcOverride,
  prefer3D = true,
  yawDeg = 0,
}) => {
  const def = SANCTUARY_BUILDINGS[buildingId];
  const rawSprite = spriteSrcOverride || def?.spriteSrc || '';
  const cutoutSrc = def?.isCutoutSprite && rawSprite ? rawSprite : '';
  const cutoutOpts = BUILDING_CUTOUT_OPTIONS[buildingId];
  const cutout = useModularPropCutout(cutoutSrc, undefined, cutoutOpts);
  const [model3dUrl, setModel3dUrl] = useState<string | null>(null);
  const upgraded = isBuildingUpgradedVisual(buildingId, level);

  useEffect(() => {
    if (!prefer3D) {
      setModel3dUrl(null);
      return;
    }
    let cancelled = false;
    renderSanctuaryModelDataUrl(buildingId, yawDeg, upgraded).then((url) => {
      if (!cancelled && url) setModel3dUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [buildingId, prefer3D, upgraded, yawDeg]);

  if (prefer3D && model3dUrl) {
    return (
      <img
        src={model3dUrl}
        alt={def.name}
        draggable={false}
        className={`${className} select-none pointer-events-none drop-shadow-[0_6px_10px_rgba(12,6,2,0.55)]`}
      />
    );
  }

  if (def?.svgVariant) {
    return <IsometricSvgBuilding variant={def.svgVariant} level={level} className={className} />;
  }

  const finalSrc = def?.isCutoutSprite ? (cutout.ready ? cutout.url : '') : rawSprite;

  if (!finalSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#FDE68A]/50 border-t-[#FDE68A] animate-spin" />
      </div>
    );
  }

  return (
    <img
      src={finalSrc}
      alt={def.name}
      draggable={false}
      referrerPolicy="no-referrer"
      className={`${className} select-none pointer-events-none drop-shadow-[0_6px_10px_rgba(12,6,2,0.55)]`}
    />
  );
};
