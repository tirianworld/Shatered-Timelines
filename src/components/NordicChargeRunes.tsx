import React from 'react';

export type NordicRuneChargeType =
  | 'cold'
  | 'fire'
  | 'lightning'
  | 'thunder'
  | 'poison'
  | 'acid'
  | 'piercing'
  | 'slashing'
  | 'bludgeoning'
  | 'necrotic'
  | 'psychic'
  | 'radiant'
  | 'force'
  | 'def_break'
  | 'blind'
  | 'wind';

export interface NordicRuneMeta {
  type: NordicRuneChargeType;
  labelEs: string;
  runeName: string;
  strokeColor: string;
  coreColor: string;
  glowColor: string;
  dimStroke: string;
  /** SVG path geometry inside viewBox="0 0 24 28" */
  pathD: string;
}

export const NORDIC_RUNE_META: Record<NordicRuneChargeType, NordicRuneMeta> = {
  cold: {
    type: 'cold',
    labelEs: 'Escarcha / Frío',
    runeName: 'Isa (ᛁ)',
    strokeColor: '#38bdf8',
    coreColor: '#e0f2fe',
    glowColor: 'rgba(56, 189, 248, 0.95)',
    dimStroke: 'rgba(56, 189, 248, 0.28)',
    pathD: 'M12 3 V25 M8.5 8 L12 11.5 L15.5 8 M8.5 20 L12 16.5 L15.5 20',
  },
  fire: {
    type: 'fire',
    labelEs: 'Fuego / Quemadura',
    runeName: 'Kenaz (ᚲ)',
    strokeColor: '#f97316',
    coreColor: '#ffedd5',
    glowColor: 'rgba(249, 115, 22, 0.95)',
    dimStroke: 'rgba(249, 115, 22, 0.28)',
    pathD: 'M17 4.5 L6.5 14 L17 23.5',
  },
  lightning: {
    type: 'lightning',
    labelEs: 'Trueno / Relámpago',
    runeName: 'Sowilo (ᛊ)',
    strokeColor: '#22d3ee',
    coreColor: '#ecfeff',
    glowColor: 'rgba(34, 211, 238, 0.95)',
    dimStroke: 'rgba(34, 211, 238, 0.28)',
    pathD: 'M16.5 3.5 L7.5 12.5 L16.5 15.5 L7.5 24.5',
  },
  thunder: {
    type: 'thunder',
    labelEs: 'Onda Sónica / Trueno',
    runeName: 'Thurisaz (ᚦ)',
    strokeColor: '#818cf8',
    coreColor: '#e0e7ff',
    glowColor: 'rgba(129, 140, 248, 0.95)',
    dimStroke: 'rgba(129, 140, 248, 0.28)',
    pathD: 'M8 3 V25 M8 8.5 L17 14 L8 19.5',
  },
  poison: {
    type: 'poison',
    labelEs: 'Veneno / Ponzoña',
    runeName: 'Eihwaz (ᛇ)',
    strokeColor: '#22c55e',
    coreColor: '#dcfce7',
    glowColor: 'rgba(34, 197, 94, 0.95)',
    dimStroke: 'rgba(34, 197, 94, 0.28)',
    pathD: 'M12 4 V24 M12 4 L17.5 8.5 M12 24 L6.5 19.5',
  },
  acid: {
    type: 'acid',
    labelEs: 'Ácido / Corrosión',
    runeName: 'Hagalaz (ᚺ)',
    strokeColor: '#a3e635',
    coreColor: '#f7fee7',
    glowColor: 'rgba(163, 230, 53, 0.95)',
    dimStroke: 'rgba(163, 230, 53, 0.28)',
    pathD: 'M7 3.5 V24.5 M17 3.5 V24.5 M7 10.5 L17 17.5',
  },
  piercing: {
    type: 'piercing',
    labelEs: 'Perforante / Sangrado',
    runeName: 'Tiwaz (ᛏ)',
    strokeColor: '#f43f5e',
    coreColor: '#ffe4e6',
    glowColor: 'rgba(244, 63, 94, 0.95)',
    dimStroke: 'rgba(244, 63, 94, 0.28)',
    pathD: 'M12 3.5 V25 M5.5 10 L12 3.5 L18.5 10',
  },
  slashing: {
    type: 'slashing',
    labelEs: 'Cortante / Laceración',
    runeName: 'Gebo (ᚷ)',
    strokeColor: '#ef4444',
    coreColor: '#fee2e2',
    glowColor: 'rgba(239, 68, 68, 0.95)',
    dimStroke: 'rgba(239, 68, 68, 0.28)',
    pathD: 'M6 4.5 L18 23.5 M18 4.5 L6 23.5',
  },
  bludgeoning: {
    type: 'bludgeoning',
    labelEs: 'Contundente / Aturdimiento',
    runeName: 'Uruz (ᚢ)',
    strokeColor: '#fbbf24',
    coreColor: '#fef3c7',
    glowColor: 'rgba(251, 191, 36, 0.95)',
    dimStroke: 'rgba(251, 191, 36, 0.28)',
    pathD: 'M6.5 24.5 V5 L14.5 9.5 L17.5 24.5',
  },
  necrotic: {
    type: 'necrotic',
    labelEs: 'Necrótico / Debilitación',
    runeName: 'Naudhiz (ᚾ)',
    strokeColor: '#a855f7',
    coreColor: '#f3e8ff',
    glowColor: 'rgba(168, 85, 247, 0.95)',
    dimStroke: 'rgba(168, 85, 247, 0.28)',
    pathD: 'M12 3.5 V24.5 M6 10.5 L18 17.5',
  },
  psychic: {
    type: 'psychic',
    labelEs: 'Psíquico / Confusión',
    runeName: 'Mannaz (ᛗ)',
    strokeColor: '#f472b6',
    coreColor: '#fce7f3',
    glowColor: 'rgba(244, 114, 182, 0.95)',
    dimStroke: 'rgba(244, 114, 182, 0.28)',
    pathD: 'M6 4 V24.5 M18 4 V24.5 M6 4 L18 15.5 M18 4 L6 15.5',
  },
  radiant: {
    type: 'radiant',
    labelEs: 'Radiante / Luz Cegadora',
    runeName: 'Dagaz (ᛞ)',
    strokeColor: '#fde047',
    coreColor: '#fefce8',
    glowColor: 'rgba(253, 224, 71, 0.95)',
    dimStroke: 'rgba(253, 224, 71, 0.28)',
    pathD: 'M6 4.5 V23.5 L18 4.5 V23.5 L6 4.5',
  },
  force: {
    type: 'force',
    labelEs: 'Fuerza / Arcano',
    runeName: 'Othala (ᛟ)',
    strokeColor: '#fb7185',
    coreColor: '#fff1f2',
    glowColor: 'rgba(251, 113, 133, 0.95)',
    dimStroke: 'rgba(251, 113, 133, 0.28)',
    pathD: 'M6.5 24 L17 12.5 L12 4.5 L7 12.5 L17.5 24',
  },
  def_break: {
    type: 'def_break',
    labelEs: 'Ruptura de Defensa',
    runeName: 'Algiz (ᛉ)',
    strokeColor: '#fb923c',
    coreColor: '#ffedd5',
    glowColor: 'rgba(251, 146, 60, 0.95)',
    dimStroke: 'rgba(251, 146, 60, 0.28)',
    pathD: 'M12 3.5 V24.5 M5.5 6.5 L12 13 L18.5 6.5',
  },
  blind: {
    type: 'blind',
    labelEs: 'Ceguera / Penumbra',
    runeName: 'Perthro (ᛈ)',
    strokeColor: '#94a3b8',
    coreColor: '#f1f5f9',
    glowColor: 'rgba(148, 163, 184, 0.95)',
    dimStroke: 'rgba(148, 163, 184, 0.28)',
    pathD: 'M7 3.5 V24.5 M7 3.5 L16 8.5 L11.5 12 M7 24.5 L16 19.5 L11.5 16',
  },
  wind: {
    type: 'wind',
    labelEs: 'Vórtice / Prisión de Aire',
    runeName: 'Jera (ᛃ)',
    strokeColor: '#2dd4bf',
    coreColor: '#ccfbf1',
    glowColor: 'rgba(45, 212, 191, 0.95)',
    dimStroke: 'rgba(45, 212, 191, 0.28)',
    pathD: 'M13.5 4 L7.5 10 L13.5 16 M10.5 12 L16.5 18 L10.5 24',
  },
};

export function mapEffectOrDamageToNordicRune(rawType?: string | null): NordicRuneChargeType {
  const key = (rawType || '').toLowerCase().trim();
  switch (key) {
    case 'cold':
    case 'chill':
    case 'chilled':
    case 'frozen':
    case 'frost':
    case 'frost_mist':
      return 'cold';
    case 'fire':
    case 'burn':
    case 'faerie_fire':
      return 'fire';
    case 'lightning':
    case 'paralyze':
    case 'paralyzed':
    case 'shock':
      return 'lightning';
    case 'thunder':
      return 'thunder';
    case 'poison':
    case 'poisoned':
      return 'poison';
    case 'acid':
    case 'corrosion':
      return 'acid';
    case 'piercing':
    case 'bleed':
      return 'piercing';
    case 'slashing':
    case 'laceration':
      return 'slashing';
    case 'bludgeoning':
    case 'stun':
    case 'stunned':
    case 'prone':
      return 'bludgeoning';
    case 'necrotic':
    case 'decay':
    case 'atk_down':
    case 'frightened':
    case 'exhaustion':
      return 'necrotic';
    case 'psychic':
    case 'confused':
    case 'charmed':
      return 'psychic';
    case 'radiant':
    case 'holy_blind':
      return 'radiant';
    case 'force':
      return 'force';
    case 'def_break':
      return 'def_break';
    case 'blind':
    case 'blinded':
      return 'blind';
    case 'wind':
    case 'wind_prison':
    case 'restrained':
      return 'wind';
    default:
      return 'necrotic';
  }
}

export interface NordicChargeRunesProps {
  type: NordicRuneChargeType;
  count: number;
  maxSlots?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export const NordicChargeRunes: React.FC<NordicChargeRunesProps> = ({
  type,
  count,
  maxSlots = 5,
  size = 'md',
  className = '',
}) => {
  const safeCount = Math.max(0, Math.min(maxSlots, Math.round(count)));
  if (safeCount <= 0) return null;

  const meta = NORDIC_RUNE_META[type] || NORDIC_RUNE_META.cold;
  const runeW = size === 'sm' ? 14 : 17;
  const runeH = size === 'sm' ? 17 : 20;

  return (
    <div
      className={`flex items-center gap-1 select-none pointer-events-auto ${className}`}
      title={`${meta.labelEs} · Runa ${meta.runeName} (${safeCount}/${maxSlots})`}
      aria-label={`${meta.labelEs} ${safeCount} de ${maxSlots}`}
    >
      <style>{`
        @keyframes nordicRuneIgnite {
          0% { transform: scale(0.6) translateY(2px); opacity: 0.25; }
          55% { transform: scale(1.22) translateY(-1px); opacity: 1; }
          100% { transform: scale(1) translateY(0px); opacity: 1; }
        }
        @keyframes nordicRuneDangerPulse {
          0%, 100% { filter: drop-shadow(0 0 4px var(--rune-glow)); transform: scale(1); }
          50% { filter: drop-shadow(0 0 9px var(--rune-glow)); transform: scale(1.08); }
        }
      `}</style>
      {Array.from({ length: maxSlots }).map((_, idx) => {
        const isLit = idx < safeCount;
        const isHighCharge = isLit && safeCount >= maxSlots - 1;
        return (
          <div
            key={`${type}-rune-${idx}`}
            className="relative flex items-center justify-center transition-transform duration-300"
            style={
              {
                width: `${runeW}px`,
                height: `${runeH}px`,
                '--rune-glow': meta.glowColor,
                animation: isHighCharge
                  ? 'nordicRuneDangerPulse 1.4s ease-in-out infinite'
                  : isLit
                  ? 'nordicRuneIgnite 0.42s cubic-bezier(0.22,1,0.36,1) both'
                  : undefined,
                filter: isLit
                  ? `drop-shadow(0 0 5px ${meta.glowColor}) drop-shadow(0 1px 2px rgba(0,0,0,0.95))`
                  : 'drop-shadow(0 1px 1px rgba(0,0,0,0.85))',
              } as React.CSSProperties
            }
          >
            <svg
              viewBox="0 0 24 28"
              width={runeW}
              height={runeH}
              className="overflow-visible"
              aria-hidden="true"
            >
              {/* Dark carved outer contour for crisp legibility over any arena background */}
              <path
                d={meta.pathD}
                fill="none"
                stroke={isLit ? '#020617' : 'rgba(2, 6, 23, 0.72)'}
                strokeWidth={isLit ? 5.2 : 3.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Main elemental rune stroke (illuminated vs dormant carved groove) */}
              <path
                d={meta.pathD}
                fill="none"
                stroke={isLit ? meta.strokeColor : meta.dimStroke}
                strokeWidth={isLit ? 2.8 : 1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* White-hot inner Nordic engraving when active */}
              {isLit && (
                <path
                  d={meta.pathD}
                  fill="none"
                  stroke={meta.coreColor}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.92}
                />
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
};
