import React, { useId, useLayoutEffect, useMemo, useRef } from 'react';
import type { ActiveGachaEffect, GachaEffectType } from '../types/gachaCombatEffects';

export type ConditionKey =
  | 'frozen'
  | 'chill'
  | 'paralyze'
  | 'stun'
  | 'burn'
  | 'poison'
  | 'charmed'
  | 'faerie_fire'
  | 'bleed'
  | 'laceration'
  | 'confused'
  | 'corrosion'
  | 'decay'
  | 'def_break'
  | 'restrained'
  | 'blind'
  | 'holy_blind'
  | 'atk_down'
  | 'def_buff'
  | 'atk_buff'
  | 'regen'
  | 'haste'
  | 'wind_prison';

export type AuraMotifKind =
  | 'flames'
  | 'frost'
  | 'lightning'
  | 'poison'
  | 'stun'
  | 'bleed'
  | 'shield'
  | 'power'
  | 'regen'
  | 'wind'
  | 'wind_prison'
  | 'charm'
  | 'faerie'
  | 'confused'
  | 'shatter'
  | 'chains'
  | 'shadow'
  | 'radiance'
  | 'decay';

export interface StatusAuraConfig {
  key: ConditionKey;
  label: string;
  svgFilterId: string;
  auraShaderId: string;
  motif: AuraMotifKind;
  spriteUrl: string;
  primary: string;
  secondary: string;
  highlight: string;
  glow: string;
  cssFilter: string;
  blendMode: 'screen' | 'normal';
}

export function normalizeConditionKey(raw: GachaEffectType | string): ConditionKey | null {
  switch (raw) {
    case 'frozen':
      return 'frozen';
    case 'chill':
    case 'chilled':
    case 'frost_mist':
      return 'chill';
    case 'paralyze':
    case 'paralyzed':
    case 'shock':
      return 'paralyze';
    case 'stun':
    case 'stunned':
      return 'stun';
    case 'burn':
      return 'burn';
    case 'poison':
    case 'poisoned':
      return 'poison';
    case 'charmed':
      return 'charmed';
    case 'faerie_fire':
      return 'faerie_fire';
    case 'bleed':
      return 'bleed';
    case 'laceration':
      return 'laceration';
    case 'confused':
    case 'frightened':
      return 'confused';
    case 'corrosion':
      return 'corrosion';
    case 'decay':
    case 'exhaustion':
      return 'decay';
    case 'def_break':
    case 'prone':
      return 'def_break';
    case 'restrained':
      return 'restrained';
    case 'blind':
    case 'blinded':
      return 'blind';
    case 'holy_blind':
      return 'holy_blind';
    case 'atk_down':
      return 'atk_down';
    case 'def_buff':
      return 'def_buff';
    case 'atk_buff':
      return 'atk_buff';
    case 'regen':
    case 'blessed':
      return 'regen';
    case 'haste':
      return 'haste';
    case 'wind_prison':
    case 'air_prison':
      return 'wind_prison';
    default:
      return null;
  }
}

export const STATUS_AURA_REGISTRY: Record<ConditionKey, StatusAuraConfig> = {
  burn: {
    key: 'burn',
    label: 'Quemadura',
    svgFilterId: 'status-sprite-burn',
    auraShaderId: 'aura-shader-fire',
    motif: 'flames',
    spriteUrl: '/assets/combat/status/aura_flames.webp',
    primary: '#f97316',
    secondary: '#dc2626',
    highlight: '#fef08a',
    glow: 'rgba(249,115,22,0.52)',
    cssFilter: 'drop-shadow(0 0 5px rgba(249,115,22,0.52)) saturate(1.08)',
    blendMode: 'screen',
  },
  frozen: {
    key: 'frozen',
    label: 'Congelado',
    svgFilterId: 'status-sprite-frozen',
    auraShaderId: 'aura-shader-frost',
    motif: 'frost',
    spriteUrl: '/assets/combat/status/aura_frost.webp',
    primary: '#38bdf8',
    secondary: '#0284c7',
    highlight: '#e0f2fe',
    glow: 'rgba(56,189,248,0.52)',
    cssFilter: 'drop-shadow(0 0 5px rgba(56,189,248,0.55)) brightness(1.03)',
    blendMode: 'screen',
  },
  chill: {
    key: 'chill',
    label: 'Escalofrío',
    svgFilterId: 'status-sprite-frozen',
    auraShaderId: 'aura-shader-frost',
    motif: 'frost',
    spriteUrl: '/assets/combat/status/aura_frost.webp',
    primary: '#7dd3fc',
    secondary: '#0ea5e9',
    highlight: '#f0f9ff',
    glow: 'rgba(125,211,252,0.46)',
    cssFilter: 'drop-shadow(0 0 4px rgba(56,189,248,0.48))',
    blendMode: 'screen',
  },
  paralyze: {
    key: 'paralyze',
    label: 'Parálisis',
    svgFilterId: 'status-sprite-paralyze',
    auraShaderId: 'aura-shader-lightning',
    motif: 'lightning',
    spriteUrl: '/assets/combat/status/aura_lightning.webp',
    primary: '#3b82f6',
    secondary: '#facc15',
    highlight: '#fef08a',
    glow: 'rgba(59,130,246,0.62)',
    cssFilter: 'drop-shadow(0 0 5px rgba(37,99,235,0.62)) drop-shadow(0 0 2px rgba(250,204,21,0.58)) contrast(1.06)',
    blendMode: 'screen',
  },
  stun: {
    key: 'stun',
    label: 'Noqueado',
    svgFilterId: 'status-sprite-stun',
    auraShaderId: 'aura-shader-halo',
    motif: 'stun',
    spriteUrl: '/assets/combat/status/aura_stun.webp',
    primary: '#fbbf24',
    secondary: '#d97706',
    highlight: '#fef9c3',
    glow: 'rgba(251,191,36,0.5)',
    cssFilter: 'drop-shadow(0 0 4px rgba(251,191,36,0.5))',
    blendMode: 'normal',
  },
  poison: {
    key: 'poison',
    label: 'Veneno',
    svgFilterId: 'status-sprite-poison',
    auraShaderId: 'aura-shader-toxin',
    motif: 'poison',
    spriteUrl: '/assets/combat/status/aura_poison.webp',
    primary: '#22c55e',
    secondary: '#15803d',
    highlight: '#bbf7d0',
    glow: 'rgba(34,197,94,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(34,197,94,0.52))',
    blendMode: 'screen',
  },
  corrosion: {
    key: 'corrosion',
    label: 'Corrosión',
    svgFilterId: 'status-sprite-corrosion',
    auraShaderId: 'aura-shader-toxin',
    motif: 'poison',
    spriteUrl: '/assets/combat/status/aura_poison.webp',
    primary: '#a3e635',
    secondary: '#4d7c0f',
    highlight: '#ecfccb',
    glow: 'rgba(163,230,53,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(163,230,53,0.52)) hue-rotate(-18deg) saturate(1.1)',
    blendMode: 'screen',
  },
  bleed: {
    key: 'bleed',
    label: 'Sangrado',
    svgFilterId: 'status-sprite-bleed',
    auraShaderId: 'aura-shader-crimson',
    motif: 'bleed',
    spriteUrl: '/assets/combat/status/aura_bleed.webp',
    primary: '#dc2626',
    secondary: '#7f1d1d',
    highlight: '#ef4444',
    glow: 'rgba(185,28,28,0.68)',
    cssFilter: 'drop-shadow(0 0 5px rgba(153,27,27,0.72)) saturate(1.25) contrast(1.06)',
    blendMode: 'normal',
  },
  laceration: {
    key: 'laceration',
    label: 'Laceración',
    svgFilterId: 'status-sprite-bleed',
    auraShaderId: 'aura-shader-crimson',
    motif: 'bleed',
    spriteUrl: '/assets/combat/status/aura_bleed.webp',
    primary: '#e11d48',
    secondary: '#881337',
    highlight: '#f43f5e',
    glow: 'rgba(190,18,60,0.68)',
    cssFilter: 'drop-shadow(0 0 5px rgba(159,18,57,0.72)) saturate(1.25) contrast(1.06)',
    blendMode: 'normal',
  },
  charmed: {
    key: 'charmed',
    label: 'Encantado',
    svgFilterId: 'status-sprite-charmed',
    auraShaderId: 'aura-shader-arcane',
    motif: 'charm',
    spriteUrl: '/assets/combat/status/aura_charm.webp',
    primary: '#f472b6',
    secondary: '#be185d',
    highlight: '#fce7f3',
    glow: 'rgba(244,114,182,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(244,114,182,0.52))',
    blendMode: 'screen',
  },
  faerie_fire: {
    key: 'faerie_fire',
    label: 'Fuego Feérico',
    svgFilterId: 'status-sprite-faerie',
    auraShaderId: 'aura-shader-arcane',
    motif: 'faerie',
    spriteUrl: '/assets/combat/status/aura_faerie.webp',
    primary: '#e879f9',
    secondary: '#a21caf',
    highlight: '#fef08a',
    glow: 'rgba(232,121,249,0.52)',
    cssFilter: 'drop-shadow(0 0 5px rgba(232,121,249,0.54))',
    blendMode: 'screen',
  },
  confused: {
    key: 'confused',
    label: 'Confundido',
    svgFilterId: 'status-sprite-confused',
    auraShaderId: 'aura-shader-halo',
    motif: 'confused',
    spriteUrl: '/assets/combat/status/aura_confused.webp',
    primary: '#c084fc',
    secondary: '#7e22ce',
    highlight: '#f3e8ff',
    glow: 'rgba(192,132,252,0.5)',
    cssFilter: 'drop-shadow(0 0 4px rgba(192,132,252,0.52))',
    blendMode: 'normal',
  },
  def_break: {
    key: 'def_break',
    label: 'Ruptura de Defensa',
    svgFilterId: 'status-sprite-def-break',
    auraShaderId: 'aura-shader-frost',
    motif: 'shatter',
    spriteUrl: '/assets/combat/status/aura_shatter.webp',
    primary: '#fb923c',
    secondary: '#c2410c',
    highlight: '#ffedd5',
    glow: 'rgba(251,146,60,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(251,146,60,0.52))',
    blendMode: 'normal',
  },
  restrained: {
    key: 'restrained',
    label: 'Inmovilizado',
    svgFilterId: 'status-sprite-restrained',
    auraShaderId: 'aura-shader-arcane',
    motif: 'chains',
    spriteUrl: '/assets/combat/status/aura_chains.webp',
    primary: '#38bdf8',
    secondary: '#1d4ed8',
    highlight: '#e0f2fe',
    glow: 'rgba(56,189,248,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(56,189,248,0.52))',
    blendMode: 'screen',
  },
  blind: {
    key: 'blind',
    label: 'Ceguera',
    svgFilterId: 'status-sprite-blind',
    auraShaderId: 'aura-shader-crimson',
    motif: 'shadow',
    spriteUrl: '/assets/combat/status/aura_shadow.webp',
    primary: '#475569',
    secondary: '#0f172a',
    highlight: '#94a3b8',
    glow: 'rgba(15,23,42,0.58)',
    cssFilter: 'drop-shadow(0 0 5px rgba(15,23,42,0.6))',
    blendMode: 'normal',
  },
  holy_blind: {
    key: 'holy_blind',
    label: 'Ceguera Sagrada',
    svgFilterId: 'status-sprite-holy-blind',
    auraShaderId: 'aura-shader-arcane',
    motif: 'radiance',
    spriteUrl: '/assets/combat/status/aura_radiance.webp',
    primary: '#fde047',
    secondary: '#eab308',
    highlight: '#ffffff',
    glow: 'rgba(253,224,71,0.55)',
    cssFilter: 'drop-shadow(0 0 6px rgba(253,224,71,0.58)) brightness(1.04)',
    blendMode: 'screen',
  },
  decay: {
    key: 'decay',
    label: 'Decadencia',
    svgFilterId: 'status-sprite-decay',
    auraShaderId: 'aura-shader-toxin',
    motif: 'decay',
    spriteUrl: '/assets/combat/status/aura_decay.webp',
    primary: '#a855f7',
    secondary: '#4c1d95',
    highlight: '#e9d5ff',
    glow: 'rgba(168,85,247,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(168,85,247,0.52))',
    blendMode: 'normal',
  },
  atk_down: {
    key: 'atk_down',
    label: 'Debilitado',
    svgFilterId: 'status-sprite-decay',
    auraShaderId: 'aura-shader-toxin',
    motif: 'decay',
    spriteUrl: '/assets/combat/status/aura_decay.webp',
    primary: '#8b5cf6',
    secondary: '#3b0764',
    highlight: '#ddd6fe',
    glow: 'rgba(139,92,246,0.48)',
    cssFilter: 'drop-shadow(0 0 4px rgba(139,92,246,0.5))',
    blendMode: 'normal',
  },
  def_buff: {
    key: 'def_buff',
    label: 'Escudo Arcano',
    svgFilterId: 'status-sprite-def-buff',
    auraShaderId: 'aura-shader-arcane',
    motif: 'shield',
    spriteUrl: '/assets/combat/status/aura_shield.webp',
    primary: '#38bdf8',
    secondary: '#0369a1',
    highlight: '#e0f2fe',
    glow: 'rgba(56,189,248,0.52)',
    cssFilter: 'drop-shadow(0 0 5px rgba(56,189,248,0.54))',
    blendMode: 'screen',
  },
  atk_buff: {
    key: 'atk_buff',
    label: 'Ataque Potenciado',
    svgFilterId: 'status-sprite-atk-buff',
    auraShaderId: 'aura-shader-fire',
    motif: 'power',
    spriteUrl: '/assets/combat/status/aura_power.webp',
    primary: '#fbbf24',
    secondary: '#ea580c',
    highlight: '#fef9c3',
    glow: 'rgba(251,191,36,0.55)',
    cssFilter: 'drop-shadow(0 0 6px rgba(251,191,36,0.58)) saturate(1.08)',
    blendMode: 'screen',
  },
  regen: {
    key: 'regen',
    label: 'Regeneración',
    svgFilterId: 'status-sprite-regen',
    auraShaderId: 'aura-shader-arcane',
    motif: 'regen',
    spriteUrl: '/assets/combat/status/aura_regen.webp',
    primary: '#34d399',
    secondary: '#059669',
    highlight: '#fef08a',
    glow: 'rgba(52,211,153,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(52,211,153,0.52))',
    blendMode: 'screen',
  },
  haste: {
    key: 'haste',
    label: 'Celeridad',
    svgFilterId: 'status-sprite-haste',
    auraShaderId: 'aura-shader-wind',
    motif: 'wind',
    spriteUrl: '/assets/combat/status/aura_wind.webp',
    primary: '#67e8f9',
    secondary: '#06b6d4',
    highlight: '#ffffff',
    glow: 'rgba(103,232,249,0.5)',
    cssFilter: 'drop-shadow(0 0 5px rgba(103,232,249,0.52))',
    blendMode: 'screen',
  },
  wind_prison: {
    key: 'wind_prison',
    label: 'Prisión de Viento',
    svgFilterId: 'status-sprite-wind-prison',
    auraShaderId: 'aura-shader-wind-prison',
    motif: 'wind_prison',
    spriteUrl: '/assets/combat/elemental_aire_vfx_prision.webp',
    primary: '#22d3ee',
    secondary: '#0284c7',
    highlight: '#ecfeff',
    glow: 'rgba(34,211,238,0.58)',
    cssFilter: 'drop-shadow(0 0 6px rgba(34,211,238,0.62)) drop-shadow(0 0 2px rgba(236,254,255,0.55))',
    blendMode: 'screen',
  },
};


export const STATUS_AURA_SPRITE_ASSETS: readonly string[] = [
  '/assets/combat/status/aura_stun.webp',
  '/assets/combat/status/aura_confused.webp',
];

export function getAuraConfigForCondition(
  activeEffect: ActiveGachaEffect | null
): StatusAuraConfig | null {
  if (!activeEffect) return null;
  const key = normalizeConditionKey(activeEffect.type);
  return key ? STATUS_AURA_REGISTRY[key] : null;
}

export function getStatusSpriteShaderFilter(
  activeEffect: ActiveGachaEffect | null
): string | undefined {
  const cfg = getAuraConfigForCondition(activeEffect);
  return cfg ? `url(#${cfg.svgFilterId})` : undefined;
}

/**
 * Definiciones SVG del sistema de delineado de estados:
 * Cada estado alterado aplica un delineado nítido y animado directamente sobre el
 * canal alfa real (`SourceAlpha`) del sprite de cada personaje, ajustándose pixel
 * a pixel a su silueta exacta (armas, alas, colas, cuernos, capas y poses).
 */
export const StatusAuraSvgFilterDefs: React.FC = () => (
  <svg
    width="0"
    height="0"
    className="absolute pointer-events-none opacity-0"
    aria-hidden="true"
  >
    <defs>
      {/* QUEMADURA / FUEGO: Delineado de llamas vivas lamiendo hacia arriba la silueta exacta */}
      <filter id="status-sprite-burn" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="dilated" />
        <feOffset in="dilated" dx="0" dy="-2" result="lifted" />
        <feTurbulence type="fractalNoise" baseFrequency="0.026 0.056" numOctaves="2" seed="3" result="noise">
          <animate attributeName="baseFrequency" values="0.022 0.050;0.032 0.072;0.022 0.050" dur="0.48s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="lifted" in2="noise" scale="8.5" xChannelSelector="R" yChannelSelector="G" result="flameContour" />
        <feComposite in="flameContour" in2="SourceAlpha" operator="out" result="flameRing" />
        <feFlood floodColor="#f97316" floodOpacity="0.96" result="fireFlood" />
        <feComposite in="fireFlood" in2="flameRing" operator="in" result="fireBody" />
        <feGaussianBlur in="fireBody" stdDeviation="2.4" result="fireGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.3" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fef08a" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="goldRim" />
        <feMerge>
          <feMergeNode in="fireGlow" />
          <feMergeNode in="fireBody" />
          <feMergeNode in="goldRim" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* CONGELACIÓN / ESCALOFRÍO: Delineado cristalino afilado y tinte glacial */}
      <filter id="status-sprite-frozen" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="iceOuter" />
        <feTurbulence type="turbulence" baseFrequency="0.048" numOctaves="2" seed="9" result="iceNoise" />
        <feDisplacementMap in="iceOuter" in2="iceNoise" scale="4.2" xChannelSelector="R" yChannelSelector="G" result="iceJagged" />
        <feComposite in="iceJagged" in2="SourceAlpha" operator="out" result="iceRing" />
        <feFlood floodColor="#0284c7" floodOpacity="0.92" result="iceFlood" />
        <feComposite in="iceFlood" in2="iceRing" operator="in" result="iceShell" />
        <feGaussianBlur in="iceShell" stdDeviation="2.2" result="iceGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="frostAlpha" />
        <feComposite in="frostAlpha" in2="SourceAlpha" operator="out" result="frostRing" />
        <feFlood floodColor="#e0f2fe" floodOpacity="0.98" result="frostFlood" />
        <feComposite in="frostFlood" in2="frostRing" operator="in" result="frostRim" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0.72 0.12 0.20 0 0.04  0.10 0.95 0.26 0 0.07  0.14 0.26 1.22 0 0.16  0 0 0 1 0"
          result="icedModel"
        />
        <feMerge>
          <feMergeNode in="iceGlow" />
          <feMergeNode in="iceShell" />
          <feMergeNode in="frostRim" />
          <feMergeNode in="icedModel" />
        </feMerge>
      </filter>

      {/* PARÁLISIS / RAYO Y TRUENO: Delineado voltaico azul y amarillo chispeante */}
      <filter id="status-sprite-paralyze" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="voltAlpha" />
        <feTurbulence type="turbulence" baseFrequency="0.068" numOctaves="2" seed="7" result="arcNoise">
          <animate attributeName="seed" values="7;15;3;21;11;7" dur="0.22s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="voltAlpha" in2="arcNoise" scale="6.8" xChannelSelector="R" yChannelSelector="G" result="corona" />
        <feComposite in="corona" in2="SourceAlpha" operator="out" result="coronaRing" />
        <feFlood floodColor="#2563eb" floodOpacity="0.96" result="blueFlood" />
        <feComposite in="blueFlood" in2="coronaRing" operator="in" result="blueShell" />
        <feGaussianBlur in="blueShell" stdDeviation="2.4" result="blueGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.3" result="goldAlpha" />
        <feComposite in="goldAlpha" in2="SourceAlpha" operator="out" result="goldRing" />
        <feFlood floodColor="#facc15" floodOpacity="0.98" result="goldFlood" />
        <feComposite in="goldFlood" in2="goldRing" operator="in" result="goldRim" />
        <feMerge>
          <feMergeNode in="blueGlow" />
          <feMergeNode in="blueShell" />
          <feMergeNode in="goldRim" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* VENENO: Delineado esmeralda orgánico burbujeante */}
      <filter id="status-sprite-poison" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.4" result="toxAlpha" />
        <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="2" seed="11" result="toxNoise">
          <animate attributeName="baseFrequency" values="0.026;0.042;0.026" dur="0.58s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="toxAlpha" in2="toxNoise" scale="7.5" xChannelSelector="R" yChannelSelector="G" result="toxCloud" />
        <feComposite in="toxCloud" in2="SourceAlpha" operator="out" result="toxRing" />
        <feFlood floodColor="#16a34a" floodOpacity="0.94" result="toxFlood" />
        <feComposite in="toxFlood" in2="toxRing" operator="in" result="toxShell" />
        <feGaussianBlur in="toxShell" stdDeviation="2.4" result="toxGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#86efac" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0.86 0.06 0 0 0  0.08 1.12 0.06 0 0.02  0 0.06 0.86 0 0  0 0 0 1 0"
          result="tinted"
        />
        <feMerge>
          <feMergeNode in="toxGlow" />
          <feMergeNode in="toxShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="tinted" />
        </feMerge>
      </filter>

      {/* CORROSIÓN: Delineado ácido lima corrosivo */}
      <filter id="status-sprite-corrosion" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="acidAlpha" />
        <feTurbulence type="fractalNoise" baseFrequency="0.034" numOctaves="2" seed="19" result="acidNoise">
          <animate attributeName="baseFrequency" values="0.028;0.044;0.028" dur="0.55s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="acidAlpha" in2="acidNoise" scale="7" xChannelSelector="R" yChannelSelector="G" result="acidCloud" />
        <feComposite in="acidCloud" in2="SourceAlpha" operator="out" result="acidRing" />
        <feFlood floodColor="#65a30d" floodOpacity="0.94" result="acidFlood" />
        <feComposite in="acidFlood" in2="acidRing" operator="in" result="acidShell" />
        <feGaussianBlur in="acidShell" stdDeviation="2.3" result="acidGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#d9f99d" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="acidGlow" />
          <feMergeNode in="acidShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* NOQUEADO: Delineado dorado cálido */}
      <filter id="status-sprite-stun" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="4.6" result="stunAlpha" />
        <feComposite in="stunAlpha" in2="SourceAlpha" operator="out" result="stunRing" />
        <feFlood floodColor="#f59e0b" floodOpacity="0.92" result="stunFlood" />
        <feComposite in="stunFlood" in2="stunRing" operator="in" result="stunShell" />
        <feGaussianBlur in="stunShell" stdDeviation="2.4" result="stunGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.1" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fef08a" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feColorMatrix in="SourceGraphic" type="saturate" values="0.86" result="dazed" />
        <feMerge>
          <feMergeNode in="stunGlow" />
          <feMergeNode in="stunShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="dazed" />
        </feMerge>
      </filter>

      {/* SANGRADO / LACERACIÓN: Delineado carmesí intenso y fluido sobre la silueta */}
      <filter id="status-sprite-bleed" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="bAlpha" />
        <feOffset in="bAlpha" dx="0" dy="1.8" result="bDrip" />
        <feTurbulence type="fractalNoise" baseFrequency="0.028 0.052" numOctaves="2" seed="21" result="bNoise">
          <animate attributeName="baseFrequency" values="0.024 0.044;0.034 0.062;0.024 0.044" dur="0.54s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="bDrip" in2="bNoise" scale="5.5" xChannelSelector="R" yChannelSelector="G" result="bOrganic" />
        <feComposite in="bOrganic" in2="SourceAlpha" operator="out" result="bRing" />
        <feFlood floodColor="#7f1d1d" floodOpacity="0.96" result="bFlood" />
        <feComposite in="bFlood" in2="bRing" operator="in" result="bShell" />
        <feGaussianBlur in="bShell" stdDeviation="2.4" result="bGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.3" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#ef4444" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="bGlow" />
          <feMergeNode in="bShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* ENCANTADO: Delineado rosa terciopelo */}
      <filter id="status-sprite-charmed" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="cAlpha" />
        <feComposite in="cAlpha" in2="SourceAlpha" operator="out" result="cRing" />
        <feFlood floodColor="#db2777" floodOpacity="0.92" result="cFlood" />
        <feComposite in="cFlood" in2="cRing" operator="in" result="cShell" />
        <feGaussianBlur in="cShell" stdDeviation="2.4" result="cGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fbcfe8" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="1.08 0.12 0.08 0 0.02  0.04 0.88 0.12 0 0  0.08 0.06 1.06 0 0.02  0 0 0 1 0"
          result="tinted"
        />
        <feMerge>
          <feMergeNode in="cGlow" />
          <feMergeNode in="cShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="tinted" />
        </feMerge>
      </filter>

      {/* FUEGO FEÉRICO: Delineado magenta-dorado luminiscente */}
      <filter id="status-sprite-faerie" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="fAlpha" />
        <feComposite in="fAlpha" in2="SourceAlpha" operator="out" result="fRing" />
        <feFlood floodColor="#c026d3" floodOpacity="0.94" result="fFlood" />
        <feComposite in="fFlood" in2="fRing" operator="in" result="fShell" />
        <feGaussianBlur in="fShell" stdDeviation="2.5" result="fGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fef08a" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="fGlow" />
          <feMergeNode in="fShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* CONFUNDIDO: Delineado violeta hipnótico */}
      <filter id="status-sprite-confused" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="4.8" result="cfAlpha" />
        <feComposite in="cfAlpha" in2="SourceAlpha" operator="out" result="cfRing" />
        <feFlood floodColor="#9333ea" floodOpacity="0.92" result="cfFlood" />
        <feComposite in="cfFlood" in2="cfRing" operator="in" result="cfShell" />
        <feGaussianBlur in="cfShell" stdDeviation="2.4" result="cfGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.1" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#e9d5ff" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="cfGlow" />
          <feMergeNode in="cfShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* CEGUERA: Delineado de sombra oscura envolvente */}
      <filter id="status-sprite-blind" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="blAlpha" />
        <feComposite in="blAlpha" in2="SourceAlpha" operator="out" result="blRing" />
        <feFlood floodColor="#0f172a" floodOpacity="0.95" result="blFlood" />
        <feComposite in="blFlood" in2="blRing" operator="in" result="blShell" />
        <feGaussianBlur in="blShell" stdDeviation="2.8" result="blGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2" result="blRimA" />
        <feComposite in="blRimA" in2="SourceAlpha" operator="out" result="blRimRing" />
        <feFlood floodColor="#64748b" floodOpacity="0.9" result="blRimFlood" />
        <feComposite in="blRimFlood" in2="blRimRing" operator="in" result="blRim" />
        <feColorMatrix in="SourceGraphic" type="saturate" values="0.58" result="dimmed" />
        <feMerge>
          <feMergeNode in="blGlow" />
          <feMergeNode in="blShell" />
          <feMergeNode in="blRim" />
          <feMergeNode in="dimmed" />
        </feMerge>
      </filter>

      {/* CEGUERA SAGRADA: Delineado radiante dorado-blanco */}
      <filter id="status-sprite-holy-blind" x="-34%" y="-34%" width="168%" height="168%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.5" result="hbAlpha" />
        <feComposite in="hbAlpha" in2="SourceAlpha" operator="out" result="hbRing" />
        <feFlood floodColor="#eab308" floodOpacity="0.95" result="hbFlood" />
        <feComposite in="hbFlood" in2="hbRing" operator="in" result="hbShell" />
        <feGaussianBlur in="hbShell" stdDeviation="2.6" result="hbGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#ffffff" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="hbGlow" />
          <feMergeNode in="hbShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* DECADENCIA / DEBILITADO: Delineado necrótico violeta descendente */}
      <filter id="status-sprite-decay" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="dAlpha" />
        <feOffset in="dAlpha" dx="0" dy="1.8" result="dSink" />
        <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="2" seed="23" result="dNoise">
          <animate attributeName="baseFrequency" values="0.026;0.042;0.026" dur="0.6s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="dSink" in2="dNoise" scale="6.5" xChannelSelector="R" yChannelSelector="G" result="dCloud" />
        <feComposite in="dCloud" in2="SourceAlpha" operator="out" result="dRing" />
        <feFlood floodColor="#7e22ce" floodOpacity="0.94" result="dFlood" />
        <feComposite in="dFlood" in2="dRing" operator="in" result="dShell" />
        <feGaussianBlur in="dShell" stdDeviation="2.4" result="dGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.1" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#d8b4fe" floodOpacity="0.96" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="dGlow" />
          <feMergeNode in="dShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* RUPTURA DE DEFENSA: Delineado fracturado naranja-ámbar */}
      <filter id="status-sprite-def-break" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="dbAlpha" />
        <feComposite in="dbAlpha" in2="SourceAlpha" operator="out" result="dbRing" />
        <feFlood floodColor="#ea580c" floodOpacity="0.94" result="dbFlood" />
        <feComposite in="dbFlood" in2="dbRing" operator="in" result="dbShell" />
        <feGaussianBlur in="dbShell" stdDeviation="2.3" result="dbGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fed7aa" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="dbGlow" />
          <feMergeNode in="dbShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* INMOVILIZADO: Delineado azul eléctrico de sujeción */}
      <filter id="status-sprite-restrained" x="-30%" y="-30%" width="160%" height="160%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="rAlpha" />
        <feComposite in="rAlpha" in2="SourceAlpha" operator="out" result="rRing" />
        <feFlood floodColor="#1d4ed8" floodOpacity="0.94" result="rFlood" />
        <feComposite in="rFlood" in2="rRing" operator="in" result="rShell" />
        <feGaussianBlur in="rShell" stdDeviation="2.3" result="rGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#bae6fd" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="rGlow" />
          <feMergeNode in="rShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* ATAQUE POTENCIADO: Delineado de poder dorado llameante */}
      <filter id="status-sprite-atk-buff" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.6" result="abAlpha" />
        <feOffset in="abAlpha" dx="0" dy="-2" result="abLift" />
        <feTurbulence type="fractalNoise" baseFrequency="0.022 0.055" numOctaves="2" seed="31" result="abNoise">
          <animate attributeName="baseFrequency" values="0.020 0.048;0.030 0.068;0.020 0.048" dur="0.48s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="abLift" in2="abNoise" scale="8.5" xChannelSelector="R" yChannelSelector="G" result="abFlame" />
        <feComposite in="abFlame" in2="SourceAlpha" operator="out" result="abRing" />
        <feFlood floodColor="#f59e0b" floodOpacity="0.96" result="abFlood" />
        <feComposite in="abFlood" in2="abRing" operator="in" result="abBody" />
        <feGaussianBlur in="abBody" stdDeviation="2.5" result="abGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fef9c3" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="abGlow" />
          <feMergeNode in="abBody" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* ESCUDO / BARRERA: Delineado protector cristalino cian */}
      <filter id="status-sprite-def-buff" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.4" result="shAlpha" />
        <feComposite in="shAlpha" in2="SourceAlpha" operator="out" result="shRing" />
        <feFlood floodColor="#0284c7" floodOpacity="0.94" result="shFlood" />
        <feComposite in="shFlood" in2="shRing" operator="in" result="shShell" />
        <feGaussianBlur in="shShell" stdDeviation="2.4" result="shGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.3" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#bae6fd" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="shGlow" />
          <feMergeNode in="shShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* REGENERACIÓN: Delineado sagrado esmeralda y oro */}
      <filter id="status-sprite-regen" x="-32%" y="-32%" width="164%" height="164%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.2" result="rgAlpha" />
        <feComposite in="rgAlpha" in2="SourceAlpha" operator="out" result="rgRing" />
        <feFlood floodColor="#059669" floodOpacity="0.94" result="rgFlood" />
        <feComposite in="rgFlood" in2="rgRing" operator="in" result="rgShell" />
        <feGaussianBlur in="rgShell" stdDeviation="2.5" result="rgGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#fef08a" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="rgGlow" />
          <feMergeNode in="rgShell" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* CELERIDAD: Delineado aerodinámico cian con estela */}
      <filter id="status-sprite-haste" x="-38%" y="-30%" width="176%" height="160%">
        <feOffset in="SourceAlpha" dx="-7" dy="0" result="trailAlpha" />
        <feComposite in="trailAlpha" in2="SourceAlpha" operator="out" result="trailRing" />
        <feFlood floodColor="#22d3ee" floodOpacity="0.72" result="trailFlood" />
        <feComposite in="trailFlood" in2="trailRing" operator="in" result="trailBody" />
        <feGaussianBlur in="trailBody" stdDeviation="2.2" result="trailBlur" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.3" result="rimAlpha" />
        <feComposite in="rimAlpha" in2="SourceAlpha" operator="out" result="rimRing" />
        <feFlood floodColor="#e0f2fe" floodOpacity="0.98" result="rimFlood" />
        <feComposite in="rimFlood" in2="rimRing" operator="in" result="rimShell" />
        <feMerge>
          <feMergeNode in="trailBlur" />
          <feMergeNode in="rimShell" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* PRISIÓN DE VIENTO: Delineado turbulento cian envolviendo la silueta */}
      <filter id="status-sprite-wind-prison" x="-35%" y="-35%" width="170%" height="170%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5.4" result="wpAlpha" />
        <feTurbulence type="fractalNoise" baseFrequency="0.020 0.052" numOctaves="2" seed="14" result="wpNoise">
          <animate attributeName="baseFrequency" values="0.018 0.046;0.026 0.064;0.018 0.046" dur="0.82s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="wpAlpha" in2="wpNoise" scale="7" xChannelSelector="R" yChannelSelector="G" result="wpCloud" />
        <feComposite in="wpCloud" in2="SourceAlpha" operator="out" result="wpRing" />
        <feFlood floodColor="#06b6d4" floodOpacity="0.92" result="wpFlood" />
        <feComposite in="wpFlood" in2="wpRing" operator="in" result="wpShell" />
        <feGaussianBlur in="wpShell" stdDeviation="2.5" result="wpGlow" />
        <feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="wpRimAlpha" />
        <feComposite in="wpRimAlpha" in2="SourceAlpha" operator="out" result="wpRimRing" />
        <feFlood floodColor="#ecfeff" floodOpacity="0.96" result="wpRimFlood" />
        <feComposite in="wpRimFlood" in2="wpRimRing" operator="in" result="wpRim" />
        <feColorMatrix
          in="SourceGraphic"
          type="matrix"
          values="0.90 0.05 0.10 0 0.02  0.04 1.02 0.10 0 0.03  0.06 0.12 1.10 0 0.06  0 0 0 1 0"
          result="wpTinted"
        />
        <feMerge>
          <feMergeNode in="wpGlow" />
          <feMergeNode in="wpShell" />
          <feMergeNode in="wpRim" />
          <feMergeNode in="wpTinted" />
        </feMerge>
      </filter>

      {/* =================================================================== */}
      {/* SHADERS ANIMADOS PARA LA CAPA DE DELINEADO DE SILUETA               */}
      {/* =================================================================== */}

      {/* FUEGO / PODER: turbulencia térmica ascendente sobre el contorno del sprite */}
      <filter id="aura-shader-fire" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="fractalNoise" baseFrequency="0.026 0.062" numOctaves="2" seed="5" result="fireNoise">
          <animate attributeName="baseFrequency" values="0.020 0.052;0.034 0.078;0.024 0.060;0.020 0.052" dur="0.44s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="fireNoise" scale="5.5" xChannelSelector="R" yChannelSelector="G" result="warped" />
        <feGaussianBlur in="warped" stdDeviation="1.6" result="bloomRaw" />
        <feComponentTransfer in="bloomRaw" result="bloom">
          <feFuncA type="linear" slope="0.55" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="bloom" />
          <feMergeNode in="warped" />
        </feMerge>
      </filter>

      {/* RAYO Y TRUENO / PARÁLISIS: shader voltaico rápido azul y amarillo */}
      <filter id="aura-shader-lightning" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="turbulence" baseFrequency="0.072" numOctaves="2" seed="2" result="voltNoise">
          <animate attributeName="seed" values="2;11;5;17;8;2" dur="0.18s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="voltNoise" scale="5" xChannelSelector="R" yChannelSelector="G" result="warped" />
        <feGaussianBlur in="warped" stdDeviation="1.6" result="coronaRaw" />
        <feComponentTransfer in="coronaRaw" result="corona">
          <feFuncA type="linear" slope="0.55" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="corona" />
          <feMergeNode in="warped" />
        </feMerge>
      </filter>

      {/* HIELO / RUPTURA: brillo cristalino afilado */}
      <filter id="aura-shader-frost" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="1" seed="9" result="iceN" />
        <feDisplacementMap in="SourceGraphic" in2="iceN" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="iceFacet" />
        <feGaussianBlur in="iceFacet" stdDeviation="1.4" result="iceGlow" />
        <feMerge>
          <feMergeNode in="iceGlow" />
          <feMergeNode in="iceFacet" />
        </feMerge>
      </filter>

      {/* VENENO / DECADENCIA: ondulación orgánica tóxica */}
      <filter id="aura-shader-toxin" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="fractalNoise" baseFrequency="0.022 0.042" numOctaves="2" seed="12" result="toxNoise">
          <animate attributeName="baseFrequency" values="0.018 0.036;0.030 0.056;0.018 0.036" dur="0.58s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="toxNoise" scale="4.4" xChannelSelector="R" yChannelSelector="G" result="warped" />
        <feGaussianBlur in="warped" stdDeviation="1.6" result="toxRaw" />
        <feComponentTransfer in="toxRaw" result="toxGlow">
          <feFuncA type="linear" slope="0.5" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="toxGlow" />
          <feMergeNode in="warped" />
        </feMerge>
      </filter>

      {/* ARCANO / ESCUDO / FEÉRICO / REGEN / CADENAS: shimmer luminoso */}
      <filter id="aura-shader-arcane" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="17" result="arcNoise">
          <animate attributeName="baseFrequency" values="0.014;0.024;0.014" dur="0.54s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="arcNoise" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="shimmer" />
        <feGaussianBlur in="shimmer" stdDeviation="1.6" result="arcRaw" />
        <feComponentTransfer in="arcRaw" result="arcGlow">
          <feFuncA type="linear" slope="0.5" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="arcGlow" />
          <feMergeNode in="shimmer" />
        </feMerge>
      </filter>

      {/* SANGRADO / SOMBRA: pulso fluido carmesí */}
      <filter id="aura-shader-crimson" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="fractalNoise" baseFrequency="0.024 0.046" numOctaves="2" seed="21" result="cNoise">
          <animate attributeName="baseFrequency" values="0.020 0.038;0.032 0.056;0.020 0.038" dur="0.50s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="cNoise" scale="3.8" xChannelSelector="R" yChannelSelector="G" result="warped" />
        <feGaussianBlur in="warped" stdDeviation="1.5" result="cRaw" />
        <feComponentTransfer in="cRaw" result="cGlow">
          <feFuncA type="linear" slope="0.55" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="cGlow" />
          <feMergeNode in="warped" />
        </feMerge>
      </filter>

      {/* VIENTO / CELERIDAD: estela cinética */}
      <filter id="aura-shader-wind" filterUnits="objectBoundingBox" x="-60%" y="-55%" width="220%" height="210%">
        <feOffset in="SourceGraphic" dx="-4" dy="0" result="trail" />
        <feGaussianBlur in="trail" stdDeviation="2.2 0.4" result="streakRaw" />
        <feComponentTransfer in="streakRaw" result="streak">
          <feFuncA type="linear" slope="0.5" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="streak" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* HALO CABEZA (ATURDIDO / CONFUNDIDO) */}
      <filter id="aura-shader-halo" filterUnits="objectBoundingBox" x="-65%" y="-65%" width="230%" height="230%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="starRaw" />
        <feComponentTransfer in="starRaw" result="starGlow">
          <feFuncA type="linear" slope="0.48" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="starGlow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* PRISIÓN DE VIENTO (contorno animado) */}
      <filter id="aura-shader-wind-prison" filterUnits="objectBoundingBox" x="-55%" y="-55%" width="210%" height="210%">
        <feTurbulence type="fractalNoise" baseFrequency="0.020 0.046" numOctaves="2" seed="8" result="wpAuraNoise">
          <animate attributeName="baseFrequency" values="0.016 0.038;0.028 0.058;0.016 0.038" dur="0.65s" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="wpAuraNoise" scale="4.4" xChannelSelector="R" yChannelSelector="G" result="wpWarped" />
        <feGaussianBlur in="wpWarped" stdDeviation="1.6" result="wpBloomRaw" />
        <feComponentTransfer in="wpBloomRaw" result="wpBloom">
          <feFuncA type="linear" slope="0.52" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode in="wpBloom" />
          <feMergeNode in="wpWarped" />
        </feMerge>
      </filter>
    </defs>
  </svg>
);

export interface AuraAnchorBox {
  hostW: number;
  hostH: number;
  spriteLeft: number;
  spriteTop: number;
  spriteW: number;
  spriteH: number;
  mirrored: boolean;
  footX: number;
  footY: number;
  bodyBotY: number;
  headX: number;
  headY: number;
  crownY: number;
  centerX: number;
  torsoX: number;
  torsoY: number;
  bodyH: number;
  bodyW: number;
  contourPx: ReadonlyArray<readonly [number, number]>;
}

export interface StatusAuraManagerProps {
  config: StatusAuraConfig;
  cueKey: number;
  durationMs: number;
  box: AuraAnchorBox;
  spriteUrl?: string;
  spriteImgRef?: React.RefObject<HTMLImageElement | null>;
  persistent?: boolean;
}

const spriteSilhouetteImgCache = new Map<string, HTMLImageElement>();

function getOrLoadSpriteImage(
  url: string,
  liveRef: React.RefObject<HTMLImageElement | null> | undefined,
  onReady: (img: HTMLImageElement) => void
): () => void {
  const live = liveRef?.current;
  if (live && live.complete && live.naturalWidth > 0) {
    onReady(live);
    return () => {};
  }
  if (!url) return () => {};
  let cached = spriteSilhouetteImgCache.get(url);
  if (!cached) {
    cached = new Image();
    cached.crossOrigin = 'anonymous';
    cached.src = url;
    spriteSilhouetteImgCache.set(url, cached);
  }
  if (cached.complete && cached.naturalWidth > 0) {
    onReady(cached);
    return () => {};
  }
  const img = cached;
  const handleLoad = () => onReady(img);
  img.addEventListener('load', handleLoad);
  return () => img.removeEventListener('load', handleLoad);
}

/**
 * Dibuja un delineado hueco pixel-a-pixel ajustado exactamente a la silueta alfa
 * del sprite real del personaje (respetando espejado horizontal).
 * Nunca dibuja marcos rectangulares u ovalados genéricos: recorta el interior con
 * `destination-out` para que únicamente brille el contorno exacto del personaje.
 */
function drawSpriteSilhouetteOutline(
  canvas: HTMLCanvasElement,
  spriteImg: HTMLImageElement,
  spriteW: number,
  spriteH: number,
  padPx: number,
  mirrored: boolean,
  config: StatusAuraConfig
) {
  const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const cssW = Math.max(8, spriteW + padPx * 2);
  const cssH = Math.max(8, spriteH + padPx * 2);
  const dstW = Math.max(1, Math.round(cssW * dpr));
  const dstH = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== dstW) canvas.width = dstW;
  if (canvas.height !== dstH) canvas.height = dstH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, dstW, dstH);

  const sw = spriteImg.naturalWidth;
  const sh = spriteImg.naturalHeight;
  if (!sw || !sh) return;

  const drawX = padPx * dpr;
  const drawY = padPx * dpr;
  const drawW = spriteW * dpr;
  const drawH = spriteH * dpr;

  // Offscreen 1: silueta alfa pura del sprite real (ya espejada si aplica)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = dstW;
  maskCanvas.height = dstH;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return;

  mctx.save();
  if (mirrored) {
    mctx.translate(drawX + drawW, drawY);
    mctx.scale(-1, 1);
    mctx.drawImage(spriteImg, 0, 0, sw, sh, 0, 0, drawW, drawH);
  } else {
    mctx.drawImage(spriteImg, 0, 0, sw, sh, drawX, drawY, drawW, drawH);
  }
  mctx.restore();

  // Offscreen 2: dilatación radial para trazar el delineado exterior y el borde brillante
  const workCanvas = document.createElement('canvas');
  workCanvas.width = dstW;
  workCanvas.height = dstH;
  const wctx = workCanvas.getContext('2d');
  if (!wctx) return;

  // Grosor proporcionado al tamaño visible del personaje para que el delineado se vea siempre ajustado
  const refSize = Math.min(spriteW, spriteH);
  const outerR = Math.max(3.6, Math.min(6.4, refSize * 0.032)) * dpr;
  const innerR = Math.max(1.7, Math.min(2.8, refSize * 0.014)) * dpr;
  const dirOffsetY =
    config.motif === 'flames' || config.motif === 'power'
      ? -1.6 * dpr
      : config.motif === 'bleed' || config.motif === 'decay'
      ? 1.4 * dpr
      : 0;

  // 1) Capa exterior coloreada (16 direcciones)
  const outerSteps = 16;
  wctx.clearRect(0, 0, dstW, dstH);
  for (let i = 0; i < outerSteps; i++) {
    const a = (i / outerSteps) * Math.PI * 2;
    wctx.drawImage(maskCanvas, Math.cos(a) * outerR, Math.sin(a) * outerR + dirOffsetY);
  }
  wctx.globalCompositeOperation = 'source-in';
  const grad = wctx.createLinearGradient(0, drawY, 0, drawY + drawH);
  grad.addColorStop(0, config.primary);
  grad.addColorStop(0.55, config.secondary);
  grad.addColorStop(1, config.primary);
  wctx.fillStyle = grad;
  wctx.fillRect(0, 0, dstW, dstH);

  // Recortar interior exacto del sprite -> queda SOLO el anillo de delineado exterior
  wctx.globalCompositeOperation = 'destination-out';
  wctx.drawImage(maskCanvas, 0, 0);
  wctx.globalCompositeOperation = 'source-over';

  ctx.drawImage(workCanvas, 0, 0);

  // 2) Borde interior nítido de alto contraste pegado al contorno exacto
  const innerSteps = 12;
  wctx.clearRect(0, 0, dstW, dstH);
  for (let i = 0; i < innerSteps; i++) {
    const a = (i / innerSteps) * Math.PI * 2;
    wctx.drawImage(maskCanvas, Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  wctx.globalCompositeOperation = 'source-in';
  wctx.fillStyle = config.highlight;
  wctx.fillRect(0, 0, dstW, dstH);
  wctx.globalCompositeOperation = 'destination-out';
  wctx.drawImage(maskCanvas, 0, 0);
  wctx.globalCompositeOperation = 'source-over';

  ctx.drawImage(workCanvas, 0, 0);
}

function sampleCharContourAt(
  contourPx: ReadonlyArray<readonly [number, number]>,
  auraLeft: number,
  padTop: number,
  bodySpanH: number,
  auraH: number,
  v: number
): readonly [number, number] {
  const n = contourPx.length;
  if (!n) return [0, 80];
  const yPx = v * auraH;
  const tRaw = (yPx - padTop) / Math.max(1, bodySpanH);
  const t = Math.max(0, Math.min(1, tRaw));
  const f = t * (n - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(n - 1, i0 + 1);
  const frac = f - i0;
  const l = contourPx[i0][0] * (1 - frac) + contourPx[i1][0] * frac - auraLeft;
  const r = contourPx[i0][1] * (1 - frac) + contourPx[i1][1] * frac - auraLeft;
  return [l, Math.max(l + 12, r)];
}

function getOutlineAnimationForMotif(motif: AuraMotifKind, dur: string, persistent?: boolean): string {
  if (persistent) {
    return `statusOutlinePersistentPulse 1.55s ease-in-out infinite`;
  }
  switch (motif) {
    case 'flames':
    case 'power':
      return `statusOutlineFirePulse ${dur} ease-in-out both`;
    case 'lightning':
      return `statusOutlineVoltFlicker ${dur} linear both`;
    case 'bleed':
    case 'decay':
      return `statusOutlineDripPulse ${dur} ease-in-out both`;
    default:
      return `statusOutlineStandardPulse ${dur} cubic-bezier(0.22, 1, 0.36, 1) both`;
  }
}

/**
 * Renderizador de delineado exacto ajustado a la silueta real de cada sprite +
 * micro-acentos temáticos (gotas de sangre, chispas voltaicas, burbujas de veneno,
 * pavesas de fuego, destellos de escarcha, ráfagas de viento) pegados al borde real.
 */
export const StatusAuraManager: React.FC<StatusAuraManagerProps> = ({
  config,
  cueKey,
  durationMs,
  box,
  spriteUrl,
  spriteImgRef,
  persistent = false,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const outlineCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const contourSpanInfo = useMemo(() => {
    let minL = box.centerX - box.bodyW * 0.5;
    let maxR = box.centerX + box.bodyW * 0.5;
    if (box.contourPx.length > 0) {
      minL = Infinity;
      maxR = -Infinity;
      for (const [l, r] of box.contourPx) {
        if (l < minL) minL = l;
        if (r > maxR) maxR = r;
      }
    }
    const span = Math.max(36, maxR - minL);
    return { minL, maxR, span };
  }, [box.contourPx, box.centerX, box.bodyW]);

  const refDim = Math.min(box.bodyH, contourSpanInfo.span);
  const padOut = Math.max(8, Math.min(18, refDim * 0.09));
  const padTop = Math.max(8, Math.min(20, box.bodyH * 0.08));
  const padBottom = Math.max(6, Math.min(14, box.bodyH * 0.05));
  const bodySpanH = Math.max(40, box.bodyBotY - box.crownY);

  const auraLeft = contourSpanInfo.minL - padOut;
  const auraTop = box.crownY - padTop;
  const auraW = Math.max(64, contourSpanInfo.maxR + padOut - auraLeft);
  const auraH = Math.max(68, bodySpanH + padTop + padBottom);

  const headRelX = box.headX - auraLeft;
  const crownRelY = box.crownY - auraTop;
  const isHeadHalo = config.motif === 'stun' || config.motif === 'confused';
  const haloWidth = Math.max(40, Math.min(120, Math.max(box.bodyW * 0.62, box.bodyH * 0.28)));
  const haloHeight = config.motif === 'stun' ? haloWidth * (266 / 384) : haloWidth * (362 / 384);
  const haloCenterY =
    config.motif === 'stun'
      ? crownRelY - haloHeight * 0.14
      : crownRelY - haloHeight * 0.26;

  // Padding del canvas de delineado exacto (en coordenadas locales del host, pegado 1:1 al sprite)
  const outlinePad = 14;
  const outlineCanvasLeft = box.spriteLeft - outlinePad;
  const outlineCanvasTop = box.spriteTop - outlinePad;
  const outlineCanvasW = Math.max(16, box.spriteW + outlinePad * 2);
  const outlineCanvasH = Math.max(16, box.spriteH + outlinePad * 2);

  // Arcos voltaicos ajustados al borde real para Parálisis / Rayo
  const voltaicFx = useMemo(() => {
    if (config.motif !== 'lightning') return null;
    const samplePt = (v: number, side: 'L' | 'R', offsetFrac: number): [number, number] => {
      const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, v);
      const y = v * auraH;
      const x = side === 'L' ? cl - padOut * offsetFrac : cr + padOut * offsetFrac;
      return [x, y];
    };
    const makeBolt = (p1: [number, number], p2: [number, number], kinks: number, amp: number, sign: number): string => {
      const pts: Array<[number, number]> = [p1];
      const dx = p2[0] - p1[0];
      const dy = p2[1] - p1[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      for (let i = 1; i <= kinks; i++) {
        const t = i / (kinks + 1);
        const zig = (i % 2 === 0 ? 1 : -1) * sign * amp;
        pts.push([p1[0] + dx * t + nx * zig, p1[1] + dy * t + ny * zig]);
      }
      pts.push(p2);
      return pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    };

    const arcs = [
      { d: makeBolt(samplePt(0.14, 'L', 0.22), samplePt(0.10, 'R', 0.22), 4, 4.5, 1), outer: '#2563eb', inner: '#fef08a', delayMs: 0 },
      { d: makeBolt(samplePt(0.24, 'L', 0.35), samplePt(0.56, 'L', 0.28), 4, 5.2, -1), outer: '#38bdf8', inner: '#facc15', delayMs: 65 },
      { d: makeBolt(samplePt(0.26, 'R', 0.35), samplePt(0.58, 'R', 0.28), 4, 5.2, 1), outer: '#2563eb', inner: '#fef08a', delayMs: 110 },
      { d: makeBolt(samplePt(0.58, 'L', 0.32), samplePt(0.86, 'L', 0.22), 3, 4.6, 1), outer: '#3b82f6', inner: '#facc15', delayMs: 155 },
      { d: makeBolt(samplePt(0.60, 'R', 0.32), samplePt(0.88, 'R', 0.22), 3, 4.6, -1), outer: '#38bdf8', inner: '#fef08a', delayMs: 45 },
    ];

    const sparks = [
      { pt: samplePt(0.18, 'L', 0.40), color: '#facc15', size: 4.6, delayMs: 25 },
      { pt: samplePt(0.20, 'R', 0.40), color: '#38bdf8', size: 4.4, delayMs: 95 },
      { pt: samplePt(0.46, 'L', 0.44), color: '#3b82f6', size: 5.0, delayMs: 140 },
      { pt: samplePt(0.48, 'R', 0.44), color: '#fef08a', size: 4.8, delayMs: 70 },
      { pt: samplePt(0.76, 'L', 0.36), color: '#facc15', size: 4.2, delayMs: 185 },
      { pt: samplePt(0.78, 'R', 0.36), color: '#38bdf8', size: 4.4, delayMs: 120 },
    ];

    return { arcs, sparks };
  }, [config.motif, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH]);

  // Pompas de veneno pegadas al borde real para Veneno / Corrosión
  const poisonBubbles = useMemo(() => {
    if (config.motif !== 'poison') return null;
    const isAcid = config.key === 'corrosion';
    const specs: Array<{ v: number; side: 'L' | 'R'; out: number; r: number; delayMs: number }> = [
      { v: 0.84, side: 'L', out: 0.16, r: 5.8, delayMs: 0 },
      { v: 0.80, side: 'R', out: 0.20, r: 5.2, delayMs: 45 },
      { v: 0.66, side: 'L', out: 0.28, r: 4.4, delayMs: 90 },
      { v: 0.62, side: 'R', out: 0.22, r: 6.2, delayMs: 30 },
      { v: 0.48, side: 'L', out: 0.24, r: 6.6, delayMs: 115 },
      { v: 0.44, side: 'R', out: 0.30, r: 4.2, delayMs: 75 },
      { v: 0.30, side: 'L', out: 0.26, r: 5.0, delayMs: 145 },
      { v: 0.28, side: 'R', out: 0.20, r: 5.6, delayMs: 55 },
      { v: 0.16, side: 'L', out: 0.18, r: 4.0, delayMs: 165 },
      { v: 0.14, side: 'R', out: 0.16, r: 4.6, delayMs: 105 },
    ];
    const scaleFactor = Math.max(0.64, Math.min(1.12, refDim / 150));
    return {
      isAcid,
      fillLight: isAcid ? '#d9f99d' : '#86efac',
      fillDark: isAcid ? '#65a30d' : '#15803d',
      inkStroke: isAcid ? '#365314' : '#14532d',
      items: specs.map((sp) => {
        const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, sp.v);
        const cx = sp.side === 'L' ? cl - padOut * sp.out : cr + padOut * sp.out;
        const cy = sp.v * auraH;
        return { cx, cy, r: sp.r * scaleFactor, delayMs: sp.delayMs };
      }),
    };
  }, [config.motif, config.key, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH, refDim]);

  // Gotas de sangre cayendo pegadas al borde real para Sangrado / Laceración
  const bloodDrops = useMemo(() => {
    if (config.motif !== 'bleed') return null;
    const isLac = config.key === 'laceration';
    const specs: Array<{ v: number; side: 'L' | 'R'; out: number; r: number; delayMs: number }> = [
      { v: 0.18, side: 'L', out: 0.12, r: 4.2, delayMs: 10 },
      { v: 0.22, side: 'R', out: 0.16, r: 4.6, delayMs: 65 },
      { v: 0.32, side: 'L', out: 0.22, r: 5.4, delayMs: 35 },
      { v: 0.36, side: 'R', out: 0.18, r: 5.0, delayMs: 115 },
      { v: 0.46, side: 'L', out: 0.08, r: 4.0, delayMs: 85 },
      { v: 0.50, side: 'R', out: 0.26, r: 5.8, delayMs: 20 },
      { v: 0.58, side: 'L', out: 0.26, r: 5.2, delayMs: 135 },
      { v: 0.62, side: 'R', out: 0.10, r: 4.1, delayMs: 55 },
      { v: 0.70, side: 'L', out: 0.18, r: 4.8, delayMs: 95 },
      { v: 0.74, side: 'R', out: 0.22, r: 5.2, delayMs: 150 },
      { v: 0.82, side: 'L', out: 0.14, r: 4.4, delayMs: 40 },
      { v: 0.84, side: 'R', out: 0.16, r: 4.3, delayMs: 120 },
    ];
    const scaleFactor = Math.max(0.66, Math.min(1.12, refDim / 150));
    return {
      fillBright: isLac ? '#f43f5e' : '#ef4444',
      fillMid: isLac ? '#be123c' : '#b91c1c',
      fillDeep: isLac ? '#4c0519' : '#450a0a',
      inkStroke: isLac ? '#3b0712' : '#2d0404',
      items: specs.map((sp) => {
        const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, sp.v);
        const cx = sp.side === 'L' ? cl - padOut * sp.out : cr + padOut * sp.out;
        const cy = sp.v * auraH;
        return { cx, cy, r: sp.r * scaleFactor, delayMs: sp.delayMs };
      }),
    };
  }, [config.motif, config.key, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH, refDim]);

  // Chispas y lengüetas de fuego pegadas al borde real para Quemadura / Ataque Potenciado
  const flameSparks = useMemo(() => {
    if (config.motif !== 'flames' && config.motif !== 'power') return null;
    const isPower = config.motif === 'power';
    const specs: Array<{ v: number; side: 'L' | 'R'; out: number; r: number; delayMs: number }> = [
      { v: 0.82, side: 'L', out: 0.14, r: 5.4, delayMs: 0 },
      { v: 0.78, side: 'R', out: 0.16, r: 5.8, delayMs: 40 },
      { v: 0.64, side: 'L', out: 0.22, r: 6.2, delayMs: 75 },
      { v: 0.60, side: 'R', out: 0.20, r: 5.2, delayMs: 25 },
      { v: 0.46, side: 'L', out: 0.18, r: 5.8, delayMs: 110 },
      { v: 0.42, side: 'R', out: 0.24, r: 6.0, delayMs: 60 },
      { v: 0.28, side: 'L', out: 0.16, r: 4.8, delayMs: 140 },
      { v: 0.24, side: 'R', out: 0.18, r: 5.0, delayMs: 95 },
      { v: 0.12, side: 'L', out: 0.10, r: 4.2, delayMs: 120 },
      { v: 0.10, side: 'R', out: 0.10, r: 4.4, delayMs: 50 },
    ];
    const scaleFactor = Math.max(0.65, Math.min(1.12, refDim / 150));
    return {
      outer: isPower ? '#f59e0b' : '#ea580c',
      mid: isPower ? '#fde047' : '#f97316',
      core: '#fef9c3',
      items: specs.map((sp) => {
        const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, sp.v);
        const cx = sp.side === 'L' ? cl - padOut * sp.out : cr + padOut * sp.out;
        const cy = sp.v * auraH;
        return { cx, cy, r: sp.r * scaleFactor, delayMs: sp.delayMs };
      }),
    };
  }, [config.motif, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH, refDim]);

  // Destellos cristalinos pegados al contorno para Congelado / Escalofrío
  const frostGlints = useMemo(() => {
    if (config.motif !== 'frost') return null;
    const specs: Array<{ v: number; side: 'L' | 'R'; out: number; size: number; delayMs: number }> = [
      { v: 0.20, side: 'L', out: 0.14, size: 5.2, delayMs: 15 },
      { v: 0.24, side: 'R', out: 0.18, size: 5.6, delayMs: 70 },
      { v: 0.44, side: 'L', out: 0.20, size: 6.0, delayMs: 40 },
      { v: 0.50, side: 'R', out: 0.16, size: 5.0, delayMs: 110 },
      { v: 0.72, side: 'L', out: 0.18, size: 5.4, delayMs: 85 },
      { v: 0.76, side: 'R', out: 0.14, size: 4.8, delayMs: 30 },
    ];
    const scaleFactor = Math.max(0.68, Math.min(1.12, refDim / 150));
    return specs.map((sp) => {
      const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, sp.v);
      const cx = sp.side === 'L' ? cl - padOut * sp.out : cr + padOut * sp.out;
      const cy = sp.v * auraH;
      return { cx, cy, size: sp.size * scaleFactor, delayMs: sp.delayMs };
    });
  }, [config.motif, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH, refDim]);

  // Corrientes envolventes ceñidas al contorno para Prisión de Viento
  const windPrisonStreams = useMemo(() => {
    if (config.motif !== 'wind_prison') return null;
    const sampleSpan = (v: number, padFactor: number) => {
      const [cl, cr] = sampleCharContourAt(box.contourPx, auraLeft, padTop, bodySpanH, auraH, v);
      return {
        y: v * auraH,
        l: cl - padOut * padFactor,
        r: cr + padOut * padFactor,
      };
    };
    const makeSwirlArc = (v1: number, v2: number, padFactor: number, bowY: number, reverse = false) => {
      const p1 = sampleSpan(v1, padFactor);
      const p2 = sampleSpan(v2, padFactor);
      const xStart = reverse ? p1.r : p1.l;
      const xEnd = reverse ? p2.l : p2.r;
      const midX = (xStart + xEnd) * 0.5;
      const midY = (p1.y + p2.y) * 0.5 + bowY;
      return `M ${xStart.toFixed(1)} ${p1.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${xEnd.toFixed(1)} ${p2.y.toFixed(1)}`;
    };
    return [
      { d: makeSwirlArc(0.16, 0.28, 0.25, -6, false), width: 2.4, color: '#67e8f9', dur: '1.1s', delay: '0s' },
      { d: makeSwirlArc(0.36, 0.48, 0.22, 7, true), width: 2.0, color: '#ecfeff', dur: '0.95s', delay: '0.18s' },
      { d: makeSwirlArc(0.56, 0.68, 0.26, 8, false), width: 2.6, color: '#22d3ee', dur: '1.2s', delay: '0.32s' },
      { d: makeSwirlArc(0.76, 0.88, 0.28, 6, true), width: 2.2, color: '#a5f3fc', dur: '1.05s', delay: '0.12s' },
    ];
  }, [config.motif, box.contourPx, auraLeft, padOut, padTop, bodySpanH, auraH]);

  const bubbleGradId = `${uid}-bubble`;
  const bloodGradId = `${uid}-blood`;

  const animDurMs = Math.max(240, durationMs - 45);
  const dur = `${animDurMs}ms`;
  const outlineAnim = getOutlineAnimationForMotif(config.motif, dur, persistent);
  const combinedOutlineFilter = `url(#${config.auraShaderId}) ${config.cssFilter}`;

  useLayoutEffect(() => {
    const resolvedUrl = spriteUrl || spriteImgRef?.current?.getAttribute('src') || '';
    return getOrLoadSpriteImage(resolvedUrl, spriteImgRef, (img) => {
      if (outlineCanvasRef.current) {
        drawSpriteSilhouetteOutline(
          outlineCanvasRef.current,
          img,
          box.spriteW,
          box.spriteH,
          outlinePad,
          box.mirrored,
          config
        );
      }
    });
  }, [
    spriteUrl,
    spriteImgRef,
    box.spriteW,
    box.spriteH,
    box.mirrored,
    config,
    cueKey,
  ]);

  return (
    <>
      <style>{`
        @keyframes statusOutlinePersistentPulse {
          0%, 100% { opacity: 0.86; }
          50% { opacity: 1; }
        }
        @keyframes statusOutlineStandardPulse {
          0% { opacity: 0; }
          18% { opacity: 0.96; }
          74% { opacity: 0.90; }
          100% { opacity: 0; }
        }
        @keyframes statusOutlineFirePulse {
          0% { opacity: 0; transform: translateY(2px); }
          20% { opacity: 0.98; transform: translateY(-1px); }
          55% { opacity: 0.94; transform: translateY(-2.5px); }
          80% { opacity: 0.86; transform: translateY(-1px); }
          100% { opacity: 0; transform: translateY(-3px); }
        }
        @keyframes statusOutlineDripPulse {
          0% { opacity: 0; transform: translateY(-1px); }
          20% { opacity: 0.98; transform: translateY(0px); }
          74% { opacity: 0.92; transform: translateY(2px); }
          100% { opacity: 0; transform: translateY(3px); }
        }
        @keyframes statusOutlineVoltFlicker {
          0% { opacity: 0; }
          15% { opacity: 1; }
          30% { opacity: 0.55; }
          48% { opacity: 1; }
          72% { opacity: 0.88; }
          100% { opacity: 0; }
        }
        @keyframes statusAuraHaloOrbit {
          0% { transform: translate(-50%, -50%) rotate(-14deg) scale(0.84); opacity: 0; }
          18% { transform: translate(-50%, -50%) rotate(-2deg) scale(1.03); opacity: 0.9; }
          52% { transform: translate(-50%, -50%) rotate(8deg) scale(1.0); opacity: 0.9; }
          78% { transform: translate(-50%, -50%) rotate(16deg) scale(1.02); opacity: 0.84; }
          100% { transform: translate(-50%, -50%) rotate(22deg) scale(0.96); opacity: 0; }
        }
        @keyframes statusAuraWindStreamFlow {
          0% { stroke-dashoffset: 64; opacity: 0.15; }
          35% { opacity: 0.92; }
          80% { opacity: 0.78; }
          100% { stroke-dashoffset: -64; opacity: 0.1; }
        }
        @keyframes statusAuraVoltaicFlicker {
          0% { opacity: 0; transform: scale(0.92); }
          14% { opacity: 0.95; transform: scale(1.03); }
          28% { opacity: 0.3; transform: scale(0.98); }
          44% { opacity: 1; transform: scale(1.04); }
          62% { opacity: 0.45; transform: scale(0.99); }
          80% { opacity: 0.9; transform: scale(1.02); }
          100% { opacity: 0; transform: scale(1.04); }
        }
        @keyframes statusAuraBubbleRise {
          0% { opacity: 0; transform: translateY(6px) scale(0.45); }
          22% { opacity: 0.92; transform: translateY(1px) scale(1.04); }
          68% { opacity: 0.88; transform: translateY(-8px) scale(1.08); }
          86% { opacity: 0.95; transform: translateY(-11px) scale(1.16); }
          100% { opacity: 0; transform: translateY(-14px) scale(0.25); }
        }
        @keyframes statusAuraFlameRise {
          0% { opacity: 0; transform: translateY(4px) scale(0.55, 0.7); }
          24% { opacity: 0.96; transform: translateY(-3px) scale(1.05, 1.15); }
          68% { opacity: 0.88; transform: translateY(-12px) scale(0.9, 1.25); }
          100% { opacity: 0; transform: translateY(-19px) scale(0.35, 0.8); }
        }
        @keyframes statusAuraBloodDropFall {
          0% { opacity: 0; transform: translateY(-6px) scale(0.7, 0.85); }
          18% { opacity: 0.96; transform: translateY(-1px) scale(1, 1); }
          72% { opacity: 0.92; transform: translateY(12px) scale(0.93, 1.14); }
          100% { opacity: 0; transform: translateY(20px) scale(0.85, 1.22); }
        }
        @keyframes statusAuraFrostGlint {
          0% { opacity: 0; transform: scale(0.4) rotate(0deg); }
          28% { opacity: 0.96; transform: scale(1.1) rotate(22deg); }
          72% { opacity: 0.88; transform: scale(0.95) rotate(45deg); }
          100% { opacity: 0; transform: scale(0.3) rotate(68deg); }
        }
      `}</style>

      {/* Capa 1: Delineado hueco pixel-a-pixel extraído del canal alfa real del sprite */}
      <canvas
        key={`outline-canvas-${config.key}-${cueKey}`}
        ref={outlineCanvasRef}
        className="absolute pointer-events-none select-none"
        style={{
          left: outlineCanvasLeft,
          top: outlineCanvasTop,
          width: outlineCanvasW,
          height: outlineCanvasH,
          filter: combinedOutlineFilter,
          animation: outlineAnim,
        }}
        aria-hidden="true"
      />

      {/* Capa 2: Micro-acentos ceñidos al contorno real del personaje (y halo de cabeza en stun/confused) */}
      <div
        key={`aura-accents-${config.key}-${cueKey}`}
        className="absolute pointer-events-none select-none overflow-visible"
        style={{
          left: auraLeft,
          top: auraTop,
          width: auraW,
          height: auraH,
        }}
        aria-hidden="true"
      >
        {/* Estrellas / espirales compactas sobre la cabeza real en Noqueado / Confundido */}
        {isHeadHalo && (
          <img
            src={config.spriteUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute pointer-events-none select-none object-contain"
            style={{
              left: headRelX,
              top: haloCenterY,
              width: haloWidth,
              height: haloHeight,
              transformOrigin: 'center center',
              filter: `url(#${config.auraShaderId}) ${config.cssFilter}`,
              animation: `statusAuraHaloOrbit ${dur} cubic-bezier(0.22, 1, 0.36, 1) both`,
            }}
          />
        )}

        {/* Ráfagas vectoriales ceñidas al contorno para Prisión de Viento */}
        {windPrisonStreams && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            {windPrisonStreams.map((stream, idx) => (
              <path
                key={`wp-stream-${idx}`}
                d={stream.d}
                fill="none"
                stroke={stream.color}
                strokeWidth={stream.width}
                strokeLinecap="round"
                strokeDasharray="34 28"
                style={{
                  filter: 'drop-shadow(0 0 5px rgba(34,211,238,0.85))',
                  animation: `statusAuraWindStreamFlow ${stream.dur} ${stream.delay} linear infinite`,
                }}
              />
            ))}
          </svg>
        )}

        {/* Arcos voltaicos azul/amarillo y chispas siguiendo el contorno para Rayo / Parálisis */}
        {voltaicFx && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            {voltaicFx.arcs.map((arc, idx) => (
              <g
                key={`v-arc-${idx}`}
                style={{
                  transformOrigin: '50% 50%',
                  animation: `statusAuraVoltaicFlicker ${Math.max(200, animDurMs - arc.delayMs)}ms ${arc.delayMs}ms linear both`,
                }}
              >
                <path
                  d={arc.d}
                  fill="none"
                  stroke={arc.outer}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.78"
                />
                <path
                  d={arc.d}
                  fill="none"
                  stroke={arc.inner}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}
            {voltaicFx.sparks.map((sp, idx) => {
              const [sx, sy] = sp.pt;
              const r = sp.size;
              const d = `M ${sx} ${sy - r} L ${sx + r * 0.38} ${sy - r * 0.38} L ${sx + r} ${sy} L ${sx + r * 0.38} ${sy + r * 0.38} L ${sx} ${sy + r} L ${sx - r * 0.38} ${sy + r * 0.38} L ${sx - r} ${sy} L ${sx - r * 0.38} ${sy - r * 0.38} Z`;
              return (
                <path
                  key={`v-sp-${idx}`}
                  d={d}
                  fill={sp.color}
                  stroke="#0f172a"
                  strokeWidth="0.8"
                  style={{
                    transformOrigin: `${sx}px ${sy}px`,
                    animation: `statusAuraVoltaicFlicker ${Math.max(190, animDurMs - sp.delayMs)}ms ${sp.delayMs}ms linear both`,
                  }}
                />
              );
            })}
          </svg>
        )}

        {/* Pavesas / lengüetas de fuego pegadas al contorno para Quemadura y Ataque Potenciado */}
        {flameSparks && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            {flameSparks.items.map((f, idx) => {
              const r = f.r;
              const flamePath = `M 0 ${(-r * 1.65).toFixed(2)} C ${(r * 0.55).toFixed(2)} ${(-r * 0.65).toFixed(2)}, ${(r * 0.95).toFixed(2)} ${(r * 0.1).toFixed(2)}, 0 ${(r * 0.95).toFixed(2)} C ${(-r * 0.95).toFixed(2)} ${(r * 0.1).toFixed(2)}, ${(-r * 0.55).toFixed(2)} ${(-r * 0.65).toFixed(2)}, 0 ${(-r * 1.65).toFixed(2)} Z`;
              return (
                <g key={`f-sp-${idx}`} transform={`translate(${f.cx.toFixed(1)}, ${f.cy.toFixed(1)})`}>
                  <g
                    style={{
                      transformOrigin: '0px 0px',
                      animation: `statusAuraFlameRise ${Math.max(210, animDurMs - f.delayMs)}ms ${f.delayMs}ms ease-out both`,
                    }}
                  >
                    <path d={flamePath} fill={flameSparks.outer} stroke="#7c2d12" strokeWidth="0.7" />
                    <path
                      d={flamePath}
                      transform="scale(0.62 0.66) translate(0 1.2)"
                      fill={flameSparks.mid}
                    />
                    <circle cx="0" cy={r * 0.18} r={Math.max(1, r * 0.25)} fill={flameSparks.core} />
                  </g>
                </g>
              );
            })}
          </svg>
        )}

        {/* Destellos cristalinos pegados al contorno para Congelado / Escalofrío */}
        {frostGlints && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            {frostGlints.map((g, idx) => {
              const r = g.size;
              const d = `M 0 ${-r} L ${(r * 0.28).toFixed(1)} ${(-r * 0.28).toFixed(1)} L ${r} 0 L ${(r * 0.28).toFixed(1)} ${(r * 0.28).toFixed(1)} L 0 ${r} L ${(-r * 0.28).toFixed(1)} ${(r * 0.28).toFixed(1)} L ${-r} 0 L ${(-r * 0.28).toFixed(1)} ${(-r * 0.28).toFixed(1)} Z`;
              return (
                <g key={`fr-gl-${idx}`} transform={`translate(${g.cx.toFixed(1)}, ${g.cy.toFixed(1)})`}>
                  <path
                    d={d}
                    fill="#e0f2fe"
                    stroke="#0284c7"
                    strokeWidth="0.85"
                    style={{
                      transformOrigin: '0px 0px',
                      animation: `statusAuraFrostGlint ${Math.max(210, animDurMs - g.delayMs)}ms ${g.delayMs}ms ease-in-out both`,
                    }}
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Pompas de veneno flotantes pegadas al contorno para Veneno y Corrosión */}
        {poisonBubbles && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <radialGradient id={bubbleGradId} cx="35%" cy="32%" r="68%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="32%" stopColor={poisonBubbles.fillLight} stopOpacity="0.85" />
                <stop offset="100%" stopColor={poisonBubbles.fillDark} stopOpacity="0.9" />
              </radialGradient>
            </defs>
            {poisonBubbles.items.map((b, idx) => (
              <g
                key={`p-bub-${idx}`}
                style={{
                  transformOrigin: `${b.cx}px ${b.cy}px`,
                  animation: `statusAuraBubbleRise ${Math.max(220, animDurMs - b.delayMs)}ms ${b.delayMs}ms ease-out both`,
                }}
              >
                <circle
                  cx={b.cx}
                  cy={b.cy}
                  r={b.r}
                  fill={`url(#${bubbleGradId})`}
                  stroke={poisonBubbles.inkStroke}
                  strokeWidth="1.1"
                />
                <ellipse
                  cx={b.cx - b.r * 0.32}
                  cy={b.cy - b.r * 0.32}
                  rx={Math.max(1, b.r * 0.25)}
                  ry={Math.max(0.8, b.r * 0.16)}
                  transform={`rotate(-28 ${b.cx - b.r * 0.32} ${b.cy - b.r * 0.32})`}
                  fill="#ffffff"
                  opacity="0.92"
                />
              </g>
            ))}
          </svg>
        )}

        {/* Gotas de sangre cayendo pegadas al contorno para Sangrado y Laceración */}
        {bloodDrops && (
          <svg
            viewBox={`0 0 ${auraW} ${auraH}`}
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <radialGradient id={bloodGradId} cx="35%" cy="55%" r="65%">
                <stop offset="0%" stopColor={bloodDrops.fillBright} stopOpacity="0.96" />
                <stop offset="45%" stopColor={bloodDrops.fillMid} stopOpacity="0.96" />
                <stop offset="100%" stopColor={bloodDrops.fillDeep} stopOpacity="0.98" />
              </radialGradient>
            </defs>
            {bloodDrops.items.map((d, idx) => {
              const r = d.r;
              const dropPath = `M 0 ${(-r * 1.35).toFixed(2)} C ${(r * 0.45).toFixed(2)} ${(-r * 0.55).toFixed(2)}, ${r.toFixed(2)} ${(r * 0.15).toFixed(2)}, ${r.toFixed(2)} ${(r * 0.55).toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 1 ${(-r).toFixed(2)} ${(r * 0.55).toFixed(2)} C ${(-r).toFixed(2)} ${(r * 0.15).toFixed(2)}, ${(-r * 0.45).toFixed(2)} ${(-r * 0.55).toFixed(2)}, 0 ${(-r * 1.35).toFixed(2)} Z`;
              return (
                <g key={`b-drop-${idx}`} transform={`translate(${d.cx.toFixed(1)}, ${d.cy.toFixed(1)})`}>
                  <g
                    style={{
                      transformOrigin: '0px 0px',
                      animation: `statusAuraBloodDropFall ${Math.max(220, animDurMs - d.delayMs)}ms ${d.delayMs}ms cubic-bezier(0.45, 0.05, 0.85, 0.55) both`,
                    }}
                  >
                    <path
                      d={dropPath}
                      fill={`url(#${bloodGradId})`}
                      stroke={bloodDrops.inkStroke}
                      strokeWidth="1.05"
                      strokeLinejoin="round"
                    />
                    <ellipse
                      cx={-r * 0.32}
                      cy={r * 0.46}
                      rx={Math.max(0.85, r * 0.22)}
                      ry={Math.max(1.1, r * 0.32)}
                      transform={`rotate(-14 ${-r * 0.32} ${r * 0.46})`}
                      fill={bloodDrops.fillBright}
                      opacity="0.88"
                    />
                  </g>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </>
  );
};
