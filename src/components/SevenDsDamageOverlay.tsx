import React from 'react';

export type SevenDsDamageVariant =
  | 'normal'
  | 'crit'
  | 'advantage'
  | 'resist'
  | 'enemyHit'
  | 'heal'
  | 'patience'
  | 'status';

export interface SevenDsFloatingItem {
  id: number;
  text: string;
  isEnemy: boolean;
  isHeal?: boolean;
  tier?: 1 | 2 | 3;
  isCrit?: boolean;
  slotIndex?: number;
  dndType?: string;
  badgeText?: string;
  badgeColor?: string;
  statusKey?: string;
  variant: SevenDsDamageVariant;
  subLabel?: string;
  offsetX: number;
  offsetY: number;
  driftX: number;
  tiltDeg: number;
  scaleBoost?: number;
}

export interface SevenDsTotalDamageState {
  total: number;
  hits: number;
  hasCrit: boolean;
  hasAdvantage: boolean;
  pulseKey: number;
}

interface SevenDsDamageOverlayProps {
  items: SevenDsFloatingItem[];
  totalDamage: SevenDsTotalDamageState | null;
  getAnchorPosition: (item: SevenDsFloatingItem) => { left: string; top: string };
}

interface GradientPalette {
  top: string;
  mid: string;
  bottom: string;
  stroke: string;
  glow: string;
  labelColor: string;
  labelStroke: string;
  burstFill: string;
  burstStroke: string;
}

const PALETTES: Record<SevenDsDamageVariant, GradientPalette> = {
  // 7DSGC crisp ivory-white metallic standard hit
  normal: {
    top: '#FFFFFF',
    mid: '#F8FAFC',
    bottom: '#CBD5E1',
    stroke: '#0C0A09',
    glow: 'rgba(255, 255, 255, 0.55)',
    labelColor: '#F8FAFC',
    labelStroke: '#0C0A09',
    burstFill: '#FEF3C7',
    burstStroke: '#F59E0B',
  },
  // 7DSGC iconic blazing yellow-gold -> orange -> crimson Critical Hit
  crit: {
    top: '#FEF9C3',
    mid: '#FBBF24',
    bottom: '#DC2626',
    stroke: '#1C0604',
    glow: 'rgba(249, 115, 22, 0.85)',
    labelColor: '#FEF08A',
    labelStroke: '#7F1D1D',
    burstFill: '#FDE047',
    burstStroke: '#EF4444',
  },
  // 7DSGC Attribute Advantage / Weak Point / x2 Bonus: fiery golden-orange
  advantage: {
    top: '#FFFBEB',
    mid: '#FDE047',
    bottom: '#EA580C',
    stroke: '#1C0903',
    glow: 'rgba(245, 158, 11, 0.78)',
    labelColor: '#FDE047',
    labelStroke: '#7C2D12',
    burstFill: '#FDBA74',
    burstStroke: '#EA580C',
  },
  // 7DSGC Attribute Disadvantage / Shielded / Resisted: cool steel-blue
  resist: {
    top: '#F0F9FF',
    mid: '#93C5FD',
    bottom: '#3B82F6',
    stroke: '#08182E',
    glow: 'rgba(59, 130, 246, 0.55)',
    labelColor: '#BAE6FD',
    labelStroke: '#0C2442',
    burstFill: '#93C5FD',
    burstStroke: '#2563EB',
  },
  // 7DSGC incoming damage on player hero: sharp scarlet-red
  enemyHit: {
    top: '#FEE2E2',
    mid: '#F87171',
    bottom: '#B91C1C',
    stroke: '#1A0404',
    glow: 'rgba(220, 38, 38, 0.72)',
    labelColor: '#FCA5A5',
    labelStroke: '#450A0A',
    burstFill: '#FCA5A5',
    burstStroke: '#DC2626',
  },
  // 7DSGC green luminous HP recovery
  heal: {
    top: '#ECFDF5',
    mid: '#4ADE80',
    bottom: '#15803D',
    stroke: '#052E16',
    glow: 'rgba(34, 197, 94, 0.72)',
    labelColor: '#86EFAC',
    labelStroke: '#052E16',
    burstFill: '#86EFAC',
    burstStroke: '#16A34A',
  },
  // 7DSGC "PATIENCE" / 0 damage / blocked metallic ice-silver
  patience: {
    top: '#F8FAFC',
    mid: '#94A3B8',
    bottom: '#475569',
    stroke: '#090D16',
    glow: 'rgba(148, 163, 184, 0.65)',
    labelColor: '#E2E8F0',
    labelStroke: '#0F172A',
    burstFill: '#CBD5E1',
    burstStroke: '#64748B',
  },
  // Elemental proc / immune / status callout (fallback solar gold)
  status: {
    top: '#FEFCE8',
    mid: '#FDE68A',
    bottom: '#D97706',
    stroke: '#180B04',
    glow: 'rgba(251, 191, 36, 0.6)',
    labelColor: '#FEF3C7',
    labelStroke: '#180B04',
    burstFill: '#FDE68A',
    burstStroke: '#D97706',
  },
};

export type StatusEffectColorKey =
  | 'gold'
  | 'frozen'
  | 'burn'
  | 'poison'
  | 'corrosion'
  | 'bleed'
  | 'paralyze'
  | 'stun'
  | 'charmed'
  | 'wind'
  | 'necrotic'
  | 'def_break'
  | 'shield'
  | 'atk_buff'
  | 'regen';

export const STATUS_EFFECT_PALETTES: Record<StatusEffectColorKey, GradientPalette> = {
  gold: {
    top: '#FFFDF2',
    mid: '#FDE047',
    bottom: '#B45309',
    stroke: '#221002',
    glow: 'rgba(250, 204, 21, 0.78)',
    labelColor: '#FEF08A',
    labelStroke: '#3B1C04',
    burstFill: '#FEF08A',
    burstStroke: '#D97706',
  },
  frozen: {
    top: '#F0F9FF',
    mid: '#38BDF8',
    bottom: '#0369A1',
    stroke: '#062038',
    glow: 'rgba(56, 189, 248, 0.85)',
    labelColor: '#BAE6FD',
    labelStroke: '#082F49',
    burstFill: '#7DD3FC',
    burstStroke: '#0284C7',
  },
  burn: {
    top: '#FEF08A',
    mid: '#F97316',
    bottom: '#B91C1C',
    stroke: '#240502',
    glow: 'rgba(249, 115, 22, 0.85)',
    labelColor: '#FDBA74',
    labelStroke: '#431407',
    burstFill: '#FDBA74',
    burstStroke: '#EA580C',
  },
  poison: {
    top: '#D1FAE5',
    mid: '#22C55E',
    bottom: '#15803D',
    stroke: '#042412',
    glow: 'rgba(34, 197, 94, 0.82)',
    labelColor: '#86EFAC',
    labelStroke: '#052E16',
    burstFill: '#6EE7B7',
    burstStroke: '#16A34A',
  },
  corrosion: {
    top: '#ECFCCB',
    mid: '#A3E635',
    bottom: '#4D7C0F',
    stroke: '#142404',
    glow: 'rgba(163, 230, 53, 0.82)',
    labelColor: '#D9F99D',
    labelStroke: '#1A2E05',
    burstFill: '#BEF264',
    burstStroke: '#65A30D',
  },
  bleed: {
    top: '#FFE4E6',
    mid: '#F43F5E',
    bottom: '#9F1239',
    stroke: '#24030B',
    glow: 'rgba(244, 63, 94, 0.85)',
    labelColor: '#FDA4AF',
    labelStroke: '#4C0519',
    burstFill: '#FB7185',
    burstStroke: '#E11D48',
  },
  paralyze: {
    top: '#FEF9C3',
    mid: '#FACC15',
    bottom: '#0284C7',
    stroke: '#081D38',
    glow: 'rgba(250, 204, 21, 0.85)',
    labelColor: '#FEF08A',
    labelStroke: '#0C2545',
    burstFill: '#FDE047',
    burstStroke: '#0EA5E9',
  },
  stun: {
    top: '#FFFBEB',
    mid: '#FBBF24',
    bottom: '#B45309',
    stroke: '#241002',
    glow: 'rgba(251, 191, 36, 0.85)',
    labelColor: '#FDE68A',
    labelStroke: '#451A03',
    burstFill: '#FDE047',
    burstStroke: '#D97706',
  },
  charmed: {
    top: '#FCE7F3',
    mid: '#F472B6',
    bottom: '#BE185D',
    stroke: '#30051B',
    glow: 'rgba(236, 72, 153, 0.85)',
    labelColor: '#FBCFE8',
    labelStroke: '#500724',
    burstFill: '#F9A8D4',
    burstStroke: '#DB2777',
  },
  wind: {
    top: '#ECFEFF',
    mid: '#22D3EE',
    bottom: '#0E7490',
    stroke: '#062836',
    glow: 'rgba(34, 211, 238, 0.82)',
    labelColor: '#A5F3FC',
    labelStroke: '#083344',
    burstFill: '#67E8F9',
    burstStroke: '#06B6D4',
  },
  necrotic: {
    top: '#F3E8FF',
    mid: '#C084FC',
    bottom: '#6B21A8',
    stroke: '#1B0630',
    glow: 'rgba(168, 85, 247, 0.82)',
    labelColor: '#E9D5FF',
    labelStroke: '#2E1065',
    burstFill: '#D8B4FE',
    burstStroke: '#9333EA',
  },
  def_break: {
    top: '#FFEDD5',
    mid: '#FB923C',
    bottom: '#C2410C',
    stroke: '#260B03',
    glow: 'rgba(251, 146, 60, 0.82)',
    labelColor: '#FED7AA',
    labelStroke: '#431407',
    burstFill: '#FDBA74',
    burstStroke: '#EA580C',
  },
  shield: {
    top: '#E0F2FE',
    mid: '#60A5FA',
    bottom: '#1D4ED8',
    stroke: '#091836',
    glow: 'rgba(96, 165, 250, 0.82)',
    labelColor: '#BFDBFE',
    labelStroke: '#172554',
    burstFill: '#93C5FD',
    burstStroke: '#2563EB',
  },
  atk_buff: {
    top: '#FEF3C7',
    mid: '#F59E0B',
    bottom: '#DC2626',
    stroke: '#260903',
    glow: 'rgba(245, 158, 11, 0.85)',
    labelColor: '#FDE68A',
    labelStroke: '#450A0A',
    burstFill: '#FCD34D',
    burstStroke: '#EA580C',
  },
  regen: {
    top: '#ECFDF5',
    mid: '#4ADE80',
    bottom: '#15803D',
    stroke: '#042612',
    glow: 'rgba(74, 222, 128, 0.82)',
    labelColor: '#BBF7D0',
    labelStroke: '#052E16',
    burstFill: '#86EFAC',
    burstStroke: '#16A34A',
  },
};

export function resolveStatusEffectPalette(
  text?: string,
  subLabel?: string,
  dndType?: string,
  statusKey?: string,
  badgeColor?: string
): GradientPalette | null {
  const key = (statusKey ?? '').toLowerCase().trim();
  if (key) {
    if (key in STATUS_EFFECT_PALETTES) {
      return STATUS_EFFECT_PALETTES[key as StatusEffectColorKey];
    }
    if (key === 'chilled' || key === 'cold' || key === 'frost') return STATUS_EFFECT_PALETTES.frozen;
    if (key === 'fire' || key === 'ignited') return STATUS_EFFECT_PALETTES.burn;
    if (key === 'poisoned') return STATUS_EFFECT_PALETTES.poison;
    if (key === 'acid') return STATUS_EFFECT_PALETTES.corrosion;
    if (key === 'laceration') return STATUS_EFFECT_PALETTES.bleed;
    if (key === 'paralyzed' || key === 'lightning' || key === 'thunder') return STATUS_EFFECT_PALETTES.paralyze;
    if (key === 'stunned' || key === 'knockout') return STATUS_EFFECT_PALETTES.stun;
    if (key === 'confused' || key === 'psychic' || key === 'faerie_fire') return STATUS_EFFECT_PALETTES.charmed;
    if (key === 'restrained' || key === 'air_prison' || key === 'airborne') return STATUS_EFFECT_PALETTES.wind;
    if (key === 'atk_down' || key === 'blind' || key === 'blinded' || key === 'frightened' || key === 'exhaustion' || key === 'decay') {
      return STATUS_EFFECT_PALETTES.necrotic;
    }
    if (key === 'prone') return STATUS_EFFECT_PALETTES.def_break;
    if (key === 'def_buff') return STATUS_EFFECT_PALETTES.shield;
    if (key === 'haste') return STATUS_EFFECT_PALETTES.atk_buff;
    if (key === 'blessed') return STATUS_EFFECT_PALETTES.regen;
  }

  const hay = `${text ?? ''} ${subLabel ?? ''}`.toUpperCase();
  if (
    hay.includes('ORO SÓLIDO') ||
    hay.includes('ORO SOLIDO') ||
    hay.includes('PETRIFIC') ||
    hay.includes('TOQUE ÁUREO') ||
    hay.includes('TOQUE AUREO')
  ) {
    return STATUS_EFFECT_PALETTES.gold;
  }
  if (
    hay.includes('CONGEL') ||
    hay.includes('FREEZ') ||
    hay.includes('ESCARCH') ||
    hay.includes('ESCALOFR') ||
    hay.includes('HIELO') ||
    hay.includes('FRÍO') ||
    hay.includes('FRIO') ||
    hay.includes('GLACIAL') ||
    hay.includes('ESTALLIDO')
  ) {
    return STATUS_EFFECT_PALETTES.frozen;
  }
  if (
    hay.includes('QUEMAD') ||
    hay.includes('LLAMA') ||
    hay.includes('BRASA') ||
    hay.includes('FUEGO') ||
    hay.includes('KHOPESH') ||
    hay.includes('CENIZA')
  ) {
    return STATUS_EFFECT_PALETTES.burn;
  }
  if (hay.includes('CORROSI') || hay.includes('ÁCIDO') || hay.includes('ACIDO') || hay.includes('ÓXIDO') || hay.includes('OXIDO')) {
    return STATUS_EFFECT_PALETTES.corrosion;
  }
  if (hay.includes('VENEN') || hay.includes('TOXIN') || hay.includes('PONZOÑ')) {
    return STATUS_EFFECT_PALETTES.poison;
  }
  if (hay.includes('SANGRAD') || hay.includes('LACERAC') || hay.includes('HEMORRAG')) {
    return STATUS_EFFECT_PALETTES.bleed;
  }
  if (
    hay.includes('PARÁLIS') ||
    hay.includes('PARALIS') ||
    hay.includes('PARALIZ') ||
    hay.includes('SOBRECARGA') ||
    hay.includes('DESCARGA') ||
    hay.includes('ELÉCTRIC') ||
    hay.includes('TRUENO') ||
    hay.includes('VOLTAIC') ||
    hay.includes('TURNO EXTRA') ||
    hay.includes('CARGA ')
  ) {
    return STATUS_EFFECT_PALETTES.paralyze;
  }
  if (hay.includes('ATURDID') || hay.includes('NOQUEAD') || hay.includes('ORO SÓLIDO') || hay.includes('ORO SOLIDO')) {
    return STATUS_EFFECT_PALETTES.stun;
  }
  if (hay.includes('ENCANTAD') || hay.includes('CONFUNDID') || hay.includes('AUTOLESI') || hay.includes('FEÉRIC')) {
    return STATUS_EFFECT_PALETTES.charmed;
  }
  if (hay.includes('VUELO') || hay.includes('INMOVILIZ') || hay.includes('AIRE') || hay.includes('VIENTO') || hay.includes('SIGILO')) {
    return STATUS_EFFECT_PALETTES.wind;
  }
  if (hay.includes('ROTURA') || hay.includes('RUPTURA') || hay.includes('DEFENSA BAJA')) {
    return STATUS_EFFECT_PALETTES.def_break;
  }
  if (
    hay.includes('DEBILIT') ||
    hay.includes('CEGUER') ||
    hay.includes('CEGAD') ||
    hay.includes('DECADEN') ||
    hay.includes('DRENAN') ||
    hay.includes('ORBE')
  ) {
    return STATUS_EFFECT_PALETTES.necrotic;
  }
  if (hay.includes('ESCUDO') || hay.includes('BLINDAJE') || hay.includes('DEF UP') || hay.includes('CONTENID')) {
    return STATUS_EFFECT_PALETTES.shield;
  }
  if (hay.includes('FURIA') || hay.includes('ATQ UP') || hay.includes('POTENCIAD') || hay.includes('CELERID') || hay.includes('CONTRAATAQUE')) {
    return STATUS_EFFECT_PALETTES.atk_buff;
  }
  if (hay.includes('REGEN') || hay.includes('SANACI') || hay.includes('BENDICI')) {
    return STATUS_EFFECT_PALETTES.regen;
  }

  const dt = (dndType ?? '').toLowerCase();
  if (dt === 'cold') return STATUS_EFFECT_PALETTES.frozen;
  if (dt === 'fire') return STATUS_EFFECT_PALETTES.burn;
  if (dt === 'poison') return STATUS_EFFECT_PALETTES.poison;
  if (dt === 'acid') return STATUS_EFFECT_PALETTES.corrosion;
  if (dt === 'lightning' || dt === 'thunder') return STATUS_EFFECT_PALETTES.paralyze;
  if (dt === 'psychic') return STATUS_EFFECT_PALETTES.charmed;
  if (dt === 'necrotic') return STATUS_EFFECT_PALETTES.necrotic;
  if (dt === 'radiant') return STATUS_EFFECT_PALETTES.stun;

  if (badgeColor) {
    return {
      ...PALETTES.status,
      mid: badgeColor,
      labelColor: badgeColor,
      glow: `${badgeColor}cc`,
    };
  }

  return null;
}

const FONT_STACK = "'Barlow Condensed', 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

const StarburstImpact: React.FC<{
  fill: string;
  stroke: string;
  size: number;
  intense?: boolean;
}> = ({ fill, stroke, size, intense }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    aria-hidden="true"
    className="sds-starburst-fx absolute left-1/2 top-1/2 pointer-events-none select-none"
    style={{ zIndex: 0 }}
  >
    {/* Outer jagged manga impact spikes */}
    <polygon
      points="60,2 71,36 106,16 84,48 118,58 84,70 104,104 70,84 60,118 49,84 15,103 36,70 2,59 36,48 16,15 50,36"
      fill={fill}
      fillOpacity={intense ? 0.85 : 0.62}
      stroke={stroke}
      strokeWidth={intense ? 3.5 : 2.5}
      strokeLinejoin="miter"
    />
    {/* Hot white center core */}
    <polygon
      points="60,24 67,46 89,36 74,56 96,61 74,68 86,88 66,74 60,96 53,74 33,86 45,67 24,60 46,53 34,34 54,46"
      fill="#FFFFFF"
      fillOpacity={intense ? 0.92 : 0.72}
    />
  </svg>
);

const BeveledDamageNumber: React.FC<{
  id: number | string;
  text: string;
  palette: GradientPalette;
  fontSize: number;
  strokeWidth: number;
  compact?: boolean;
}> = ({ id, text, palette, fontSize, strokeWidth, compact = false }) => {
  const gradId = `sds-grad-${id}`;
  // Compute generous SVG viewBox width so bold italic digits never clip on either side
  const charFactor = compact ? 0.54 : 0.62;
  const estTextWidth = Math.max(fontSize * 1.4, text.length * fontSize * charFactor);
  const padX = Math.max(14, Math.round(fontSize * 0.35));
  const svgW = Math.ceil(estTextWidth + padX * 2);
  const svgH = Math.ceil(fontSize * 1.28);
  const baselineY = Math.round(svgH * 0.79);

  return (
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="overflow-visible select-none pointer-events-none block"
      style={{
        filter: `drop-shadow(0 3px 0 rgba(0,0,0,0.92)) drop-shadow(0 0 10px ${palette.glow})`,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="4%" x2="0%" y2="96%">
          <stop offset="0%" stopColor={palette.top} />
          <stop offset="46%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.bottom} />
        </linearGradient>
      </defs>
      {/* Crisp dark manga hard shadow layer */}
      <text
        x="50%"
        y={baselineY + 2}
        textAnchor="middle"
        fill={palette.stroke}
        stroke={palette.stroke}
        strokeWidth={strokeWidth + 2}
        strokeLinejoin="round"
        paintOrder="stroke fill"
        style={{
          fontFamily: FONT_STACK,
          fontStyle: 'italic',
          fontWeight: 900,
          fontSize: `${fontSize}px`,
          letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {text}
      </text>
      {/* Main beveled metallic gradient fill with crisp outline */}
      <text
        x="50%"
        y={baselineY}
        textAnchor="middle"
        fill={`url(#${gradId})`}
        stroke={palette.stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        paintOrder="stroke fill"
        style={{
          fontFamily: FONT_STACK,
          fontStyle: 'italic',
          fontWeight: 900,
          fontSize: `${fontSize}px`,
          letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {text}
      </text>
    </svg>
  );
};

export const SevenDsDamageOverlay: React.FC<SevenDsDamageOverlayProps> = ({
  items,
  totalDamage,
  getAnchorPosition,
}) => {
  return (
    <>
      {/* Floating 7DS: Grand Cross Damage / Crit / Patience / Heal Popups */}
      {items.map((item) => {
        const pos = getAnchorPosition(item);
        const basePalette = PALETTES[item.variant] ?? PALETTES.normal;
        const resolvedStatusPalette = resolveStatusEffectPalette(
          item.text,
          item.subLabel ?? item.badgeText,
          item.dndType,
          item.statusKey,
          item.badgeColor
        );
        // Status popups use the full 3-stop beveled metallic gradient of their effect;
        // numeric DoT / elemental hits keep crisp damage digits while tinting their sub-label to match the effect.
        const palette: GradientPalette =
          item.variant === 'status' && resolvedStatusPalette
            ? resolvedStatusPalette
            : item.variant === 'patience' && resolvedStatusPalette
            ? resolvedStatusPalette
            : resolvedStatusPalette && item.subLabel && item.variant !== 'crit'
            ? {
                ...basePalette,
                labelColor: resolvedStatusPalette.labelColor,
                labelStroke: resolvedStatusPalette.labelStroke,
              }
            : basePalette;

        const isCrit = item.variant === 'crit';
        const isAdvantage = item.variant === 'advantage';
        const isHeal = item.variant === 'heal';
        const isPatience = item.variant === 'patience';
        const isStatus = item.variant === 'status';
        const tier = item.tier ?? 1;

        const isWordy = item.text.length >= 6 && !/^[+-]?[\d,.]+$/.test(item.text.trim());
        let fontSize = isWordy ? 24 : 34;
        if (!isWordy) {
          if (isCrit) {
            fontSize = tier === 3 ? 52 : tier === 2 ? 46 : 42;
          } else if (isAdvantage) {
            fontSize = tier === 3 ? 46 : tier === 2 ? 40 : 36;
          } else if (item.variant === 'resist') {
            fontSize = 29;
          } else if (isHeal) {
            fontSize = tier === 3 ? 38 : tier === 2 ? 34 : 30;
          } else if (item.variant === 'enemyHit') {
            fontSize = tier >= 2 ? 40 : 34;
          } else {
            fontSize = tier === 3 ? 42 : tier === 2 ? 37 : 33;
          }
        } else if (isPatience) {
          fontSize = 26;
        }
        if (item.scaleBoost) {
          fontSize = Math.round(fontSize * item.scaleBoost);
        }

        const strokeWidth = fontSize >= 42 ? 7 : fontSize >= 32 ? 6 : 5;

        const animClass = isCrit
          ? 'sds-dmg-crit'
          : isHeal
          ? 'sds-dmg-heal'
          : isPatience || isStatus
          ? 'sds-dmg-status'
          : 'sds-dmg-normal';

        const showBurst = isCrit || isAdvantage || (tier === 3 && !isHeal && !isStatus);
        const burstSize = isCrit ? Math.round(fontSize * 2.5) : Math.round(fontSize * 2.0);

        const cssVars = {
          left: pos.left,
          top: pos.top,
          '--sds-sx': `${item.offsetX}px`,
          '--sds-sy': `${item.offsetY}px`,
          '--sds-dx': `${item.driftX}px`,
          '--sds-rot': `${item.tiltDeg}deg`,
        } as React.CSSProperties;

        return (
          <div
            key={item.id}
            style={cssVars}
            className={`absolute pointer-events-none z-50 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${animClass}`}
          >
            {showBurst && (
              <StarburstImpact
                fill={palette.burstFill}
                stroke={palette.burstStroke}
                size={burstSize}
                intense={isCrit}
              />
            )}

            {/* Crisp unboxed 7DS manga callout stamp above digits (CRITICAL!, VENTAJA, RESIST, DoT name) */}
            {item.subLabel && (
              <div
                className="relative z-10 -mb-2.5 whitespace-nowrap select-none"
                style={{
                  fontFamily: FONT_STACK,
                  fontStyle: 'italic',
                  fontWeight: 900,
                  fontSize: isCrit ? '15px' : '12px',
                  letterSpacing: '0.06em',
                  color: palette.labelColor,
                  WebkitTextStroke: isCrit ? '1.2px #450a0a' : '1px #0c0a09',
                  textShadow: isCrit
                    ? '0 2px 0 #1c0404, 0 0 12px rgba(239,68,68,0.95)'
                    : '0 1.5px 0 #09090b, 0 0 8px rgba(0,0,0,0.85)',
                  transform: isCrit ? 'rotate(-5deg) translateX(-6px)' : 'rotate(-2deg)',
                }}
              >
                {item.subLabel}
              </div>
            )}

            <div className="relative z-10">
              <BeveledDamageNumber
                id={item.id}
                text={item.text}
                palette={palette}
                fontSize={fontSize}
                strokeWidth={strokeWidth}
                compact={isWordy}
              />
            </div>
          </div>
        );
      })}

      {/* 7DS: Grand Cross Iconic "TOTAL DAMAGE" Live Accumulator HUD */}
      {totalDamage && totalDamage.total > 0 && (
        <div
          className="sds-total-banner absolute right-2.5 sm:right-4 top-[13%] sm:top-[15%] z-50 pointer-events-none select-none flex flex-col items-end"
          aria-live="polite"
        >
          <div
            className="relative px-4 py-1.5 flex flex-col items-end"
            style={{
              background:
                'linear-gradient(90deg, rgba(12,10,9,0) 0%, rgba(16,10,8,0.72) 24%, rgba(28,12,8,0.88) 75%, rgba(12,10,9,0.28) 100%)',
              transform: 'skewX(-10deg)',
            }}
          >
            {/* Top golden specular slash line */}
            <div
              className="w-full h-[2px] mb-0.5"
              style={{
                background: totalDamage.hasCrit
                  ? 'linear-gradient(90deg, transparent 0%, #fbbf24 35%, #ef4444 85%, transparent 100%)'
                  : 'linear-gradient(90deg, transparent 0%, #fde68a 40%, #f59e0b 85%, transparent 100%)',
              }}
            />

            {/* Header row: TOTAL DAMAGE + hit count */}
            <div
              className="flex items-baseline gap-2 leading-none"
              style={{ transform: 'skewX(10deg)' }}
            >
              {totalDamage.hits > 1 && (
                <span
                  style={{
                    fontFamily: FONT_STACK,
                    fontStyle: 'italic',
                    fontWeight: 900,
                    fontSize: '12px',
                    letterSpacing: '0.06em',
                    color: totalDamage.hasCrit ? '#FCA5A5' : '#FDE68A',
                    textShadow: '0 1.5px 0 #000',
                  }}
                >
                  {totalDamage.hits} HITS
                </span>
              )}
              <span
                style={{
                  fontFamily: FONT_STACK,
                  fontStyle: 'italic',
                  fontWeight: 900,
                  fontSize: '13px',
                  letterSpacing: '0.12em',
                  color: '#FBBF24',
                  textShadow: '0 1.5px 0 #09090b, 0 0 8px rgba(245,158,11,0.55)',
                }}
              >
                TOTAL DAMAGE
              </span>
            </div>

            {/* Big beveled punch-animated total counter */}
            <div
              key={totalDamage.pulseKey}
              className="sds-total-punch -mt-1 -mb-1.5"
              style={{ transform: 'skewX(10deg)' }}
            >
              <BeveledDamageNumber
                id={`total-${totalDamage.pulseKey}`}
                text={totalDamage.total.toLocaleString('es-ES')}
                palette={totalDamage.hasCrit ? PALETTES.crit : PALETTES.advantage}
                fontSize={40}
                strokeWidth={7}
              />
            </div>

            {/* Bottom thin crimson-gold accent slash */}
            <div
              className="w-[88%] h-[1.5px] mt-0.5"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.75) 55%, transparent 100%)',
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export const SevenDsNextWaveText: React.FC<{
  waveKey: string | number;
  text?: string;
}> = ({ waveKey, text = 'SIGUIENTE OLEADA' }) => {
  const palette = PALETTES.advantage;

  return (
    <div
      key={`sds-wave-${waveKey}`}
      className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none select-none px-3"
      aria-live="polite"
    >
      <div className="sds-wave-callout relative flex items-center justify-center max-w-[94%]">
        <StarburstImpact
          fill={palette.burstFill}
          stroke={palette.burstStroke}
          size={128}
          intense={false}
        />
        <div className="relative z-10 max-w-full [&_svg]:max-w-full [&_svg]:h-auto">
          <BeveledDamageNumber
            id={`next-wave-${waveKey}`}
            text={text}
            palette={palette}
            fontSize={44}
            strokeWidth={7}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
};

export type StatusCalloutEffect =
  | 'auto'
  | 'gold'
  | 'electric'
  | 'fire'
  | 'ice'
  | 'wind'
  | 'stun'
  | 'none';

const inferCalloutEffect = (
  effect: StatusCalloutEffect | undefined,
  statusKey?: string,
  text?: string,
  subText?: string
): Exclude<StatusCalloutEffect, 'auto'> => {
  if (effect && effect !== 'auto') return effect;
  const key = (statusKey ?? '').toLowerCase();
  if (key === 'gold') return 'gold';
  if (key === 'frozen') return 'ice';
  if (key === 'burn') return 'fire';
  if (key === 'paralyze') return 'electric';
  if (key === 'wind') return 'wind';
  if (key === 'stun') return 'stun';
  const hay = `${text ?? ''} ${subText ?? ''}`.toUpperCase();
  if (hay.includes('ORO SÓLIDO') || hay.includes('ORO SOLIDO') || hay.includes('ÁURE')) return 'gold';
  if (hay.includes('CONGEL') || hay.includes('HIELO') || hay.includes('ESCARCH')) return 'ice';
  if (hay.includes('LLAMA') || hay.includes('FUEGO') || hay.includes('KHOPESH') || hay.includes('QUEMAD')) return 'fire';
  if (hay.includes('CARGA') || hay.includes('PARALIZ') || hay.includes('ELÉCTRIC') || hay.includes('MEDUSA')) return 'electric';
  if (hay.includes('VUELO') || hay.includes('INMOVILIZ') || hay.includes('AIRE') || hay.includes('VIENTO')) return 'wind';
  if (hay.includes('NOQUEAD') || hay.includes('ATURDID')) return 'stun';
  return 'none';
};

/**
 * Unboxed 7DS damage-style beveled metallic italic status callout text,
 * colored with the exact gradient palette of the status effect and subtle thematic flair
 * (no generic pills or cartoon signs).
 */
export const SevenDsStatusCallout: React.FC<{
  id: string | number;
  text: string;
  subText?: string;
  statusKey?: StatusEffectColorKey | string;
  effect?: StatusCalloutEffect;
  fontSize?: number;
  strokeWidth?: number;
  tiltDeg?: number;
  className?: string;
}> = ({
  id,
  text,
  subText,
  statusKey,
  effect = 'auto',
  fontSize = 18,
  strokeWidth,
  tiltDeg = -2,
  className = '',
}) => {
  const palette =
    resolveStatusEffectPalette(text, subText, undefined, statusKey) ?? PALETTES.status;
  const resolvedStroke = strokeWidth ?? (fontSize >= 28 ? 6 : fontSize >= 20 ? 5 : 4);
  const resolvedEffect = inferCalloutEffect(effect, statusKey, text, subText);
  const effectAnimClass =
    resolvedEffect === 'gold'
      ? 'sds-callout-gold'
      : resolvedEffect === 'electric'
      ? 'sds-callout-electric'
      : resolvedEffect === 'fire'
      ? 'sds-callout-fire'
      : resolvedEffect === 'ice'
      ? 'sds-callout-ice'
      : resolvedEffect === 'wind'
      ? 'sds-callout-wind'
      : resolvedEffect === 'stun'
      ? 'sds-callout-stun'
      : '';

  const showMotes =
    resolvedEffect === 'gold' ||
    resolvedEffect === 'fire' ||
    resolvedEffect === 'ice' ||
    resolvedEffect === 'electric' ||
    resolvedEffect === 'wind';

  return (
    <div
      className={`pointer-events-none select-none relative flex flex-col items-center leading-none ${effectAnimClass} ${className}`}
      style={{ transform: tiltDeg ? `rotate(${tiltDeg}deg)` : undefined }}
    >
      {/* Subtle thematic radial aura behind the beveled typography (zero box/border) */}
      <span
        aria-hidden="true"
        className="absolute inset-x-[-18%] inset-y-[-22%] -z-10 rounded-full blur-md opacity-55"
        style={{
          background: `radial-gradient(ellipse at center, ${palette.glow} 0%, transparent 72%)`,
        }}
      />

      {/* Subtle thematic floating micro-sparks */}
      {showMotes && (
        <span aria-hidden="true" className="absolute inset-x-[-10%] inset-y-[-30%] pointer-events-none overflow-visible">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="sds-callout-mote absolute rounded-full"
              style={{
                left: i === 0 ? '14%' : i === 1 ? '54%' : '86%',
                top: i === 1 ? '12%' : '58%',
                width: i === 1 ? '3.5px' : '2.5px',
                height: i === 1 ? '3.5px' : '2.5px',
                backgroundColor: palette.top,
                boxShadow: `0 0 6px ${palette.mid}, 0 0 10px ${palette.glow}`,
                animationDelay: `${i * 0.55}s`,
              }}
            />
          ))}
        </span>
      )}

      <BeveledDamageNumber
        id={`status-callout-${id}`}
        text={text.toUpperCase()}
        palette={palette}
        fontSize={fontSize}
        strokeWidth={resolvedStroke}
        compact={true}
      />
      {subText && (
        <span
          className="-mt-1 whitespace-nowrap uppercase"
          style={{
            fontFamily: FONT_STACK,
            fontStyle: 'italic',
            fontWeight: 900,
            fontSize: `${Math.max(9.5, Math.round(fontSize * 0.56))}px`,
            letterSpacing: '0.06em',
            color: palette.labelColor,
            WebkitTextStroke: `0.9px ${palette.labelStroke}`,
            textShadow: `0 1.5px 0 rgba(0,0,0,0.95), 0 0 9px ${palette.glow}`,
          }}
        >
          {subText}
        </span>
      )}
    </div>
  );
};


