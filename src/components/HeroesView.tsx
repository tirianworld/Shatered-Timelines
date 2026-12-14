import React, { useState, useMemo, useId } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import {
  getAffinityLevelInfo,
  getHeroAffinityProgress,
  loadAllHeroAffinity,
} from '../data/heroAffinityData';
import { sound } from '../services/soundService';
import { Zap, Shield, Sparkles, BookOpen, Lock, Search, X, ArrowUpDown, Scale } from 'lucide-react';
import { INITIAL_HEROES, TEMPORARILY_DISABLED_HERO_IDS } from '../data/heroesData';
import { HeroCleanAura, CleanVFXStatus } from './CleanHeroVisualEffects';
import { DND_DAMAGE_TYPES_REGISTRY, DndDamageType, DND_DAMAGE_TYPES_LIST } from '../types/dndCombatDamage';
import { DND_DAMAGE_ICONS } from '../data/dndDamageIcons';
import { DndDamageCodexModal } from './DndDamageCodexModal';
import { HeroPageView } from './HeroPageView';
import { Hero, HeroAttribute } from '../types/game';
import { MONGRAAL_PORTRAIT_URL } from '../data/mongraalCardArt';
import { getHeroEffectivePortrait } from '../data/heroSkins';
import { ExclusivePassiveModal } from './ExclusivePassiveModal';
import { getHeroPassive } from '../data/heroPassives';
import { PERSEO_QUEST_TOME_ID } from '../data/perseoStoryData';
import { SkillInfoModal } from './SkillInfoModal';
import { safeGetJSON } from '../utils/storage';

type SortOption = 'cc' | 'vida' | 'damage' | 'bond';
type FilterCategoryTab = 'stats' | 'attributes' | 'religion' | 'name' | 'organization' | 'race';
type StatSortField = 'default' | 'cc' | 'hp' | 'attack' | 'defense' | 'name';

const HERO_RELIGION_MAP: Record<string, string> = {
  // Culto a la Piedad (blanco)
  edacorn: 'Culto a la Piedad',
  prometeo: 'Culto a la Piedad',
  ragnavaldr: 'Culto a la Piedad',
  perseo: 'Culto a la Piedad',
  mongraal: 'Culto a la Piedad',
  pepe_loux: 'Culto a la Piedad',
  // Guerreros de la Luz Solar (rojo)
  kairon: 'Guerreros de la Luz Solar',
  midas_nina: 'Guerreros de la Luz Solar',
  chispo_deez: 'Guerreros de la Luz Solar',
  kurogame: 'Guerreros de la Luz Solar',
  arthorius: 'Guerreros de la Luz Solar',
  sven: 'Guerreros de la Luz Solar',
  // Seguidores de la Luna Oscura (azul oscuro)
  roxanne: 'Seguidores de la Luna Oscura',
  stariax: 'Seguidores de la Luna Oscura',
  widow: 'Seguidores de la Luna Oscura',
  magordito: 'Seguidores de la Luna Oscura',
  giovani: 'Seguidores de la Luna Oscura',
  alma_fellas: 'Seguidores de la Luna Oscura',
  lymeir: 'Seguidores de la Luna Oscura',
  // Culto a los Dragones (dorado)
  arlem_diaz: 'Culto a los Dragones',
  smurph_draco: 'Culto a los Dragones',
  wrathion: 'Culto a los Dragones',
  luminor: 'Culto a los Dragones',
  borroco: 'Culto a los Dragones',
  kaladin: 'Culto a los Dragones',
  whisky: 'Culto a los Dragones',
  aeliana: 'Culto a los Dragones',
  onan: 'Culto a los Dragones',
  // Iglesia de los Tres Sables (verde oscuro)
  el_baron: 'Iglesia de los Tres Sables',
  gromock: 'Iglesia de los Tres Sables',
  raxxar: 'Iglesia de los Tres Sables',
  barled: 'Iglesia de los Tres Sables',
};

const RELIGION_ORDER = [
  'Culto a la Piedad',
  'Guerreros de la Luz Solar',
  'Seguidores de la Luna Oscura',
  'Culto a los Dragones',
  'Iglesia de los Tres Sables',
] as const;

const RELIGION_EMBLEM_ICONS: Record<string, string> = {
  'Culto a la Piedad': '/assets/aistudio/piedad_b78b4911.webp',
  'Guerreros de la Luz Solar': '/assets/aistudio/luz_solar_45eb08e4.webp',
  'Seguidores de la Luna Oscura': '/assets/aistudio/luna_oscura_3c3fc382.webp',
  'Culto a los Dragones': '/assets/aistudio/culto_a_los_dragones_7858c2ba.webp',
  'Iglesia de los Tres Sables': '/assets/aistudio/tres_sables_0bdbdaf0.webp',
};

const RELIGION_FILTER_STYLES: Record<string, string> = {
  'Culto a la Piedad':
    'mat-marble border-[#2A1407] text-[#1E1B18] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_0_#160702]',
  'Guerreros de la Luz Solar':
    'mat-crimson border-[#2A1407] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(254,202,202,0.45),0_2px_0_#160702]',
  'Seguidores de la Luna Oscura':
    'mat-midnight border-[#091224] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.8)] shadow-[inset_0_1px_0_rgba(147,197,253,0.35),0_2px_0_#070D1A]',
  'Culto a los Dragones':
    'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.55),0_2px_0_#160702]',
  'Iglesia de los Tres Sables':
    'mat-forest border-[#072115] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.8)] shadow-[inset_0_1px_0_rgba(134,239,172,0.32),0_2px_0_#06180F]',
};

const HERO_ORGANIZATION_MAP: Record<string, string> = {
  // Caldo de Dragón
  kairon: 'Caldo de Dragón',
  arlem_diaz: 'Caldo de Dragón',
  roxanne: 'Caldo de Dragón',
  ragnavaldr: 'Caldo de Dragón',
  smurph_draco: 'Caldo de Dragón',
  magordito: 'Caldo de Dragón',
  // Consejo Omega
  midas_nina: 'Consejo Omega',
  alma_fellas: 'Consejo Omega',
  luminor: 'Consejo Omega',
  aeliana: 'Consejo Omega',
  kaladin: 'Consejo Omega',
  whisky: 'Consejo Omega',
  lymeir: 'Consejo Omega',
  // Mercado Negro
  el_baron: 'Mercado Negro',
  giovani: 'Mercado Negro',
  widow: 'Mercado Negro',
  stariax: 'Mercado Negro',
  mongraal: 'Mercado Negro',
  // Expedición de Moonhaven
  kurogame: 'Expedición de Moonhaven',
  edacorn: 'Expedición de Moonhaven',
  barled: 'Expedición de Moonhaven',
  arthorius: 'Expedición de Moonhaven',
  sven: 'Expedición de Moonhaven',
  perseo: 'Expedición de Moonhaven',
  // El Tribunal
  chispo_deez: 'El Tribunal',
  pepe_loux: 'El Tribunal',
  wrathion: 'El Tribunal',
  borroco: 'El Tribunal',
  // Portadores de Marcas
  prometeo: 'Portadores de Marcas',
  raxxar: 'Portadores de Marcas',
  gromock: 'Portadores de Marcas',
  onan: 'Portadores de Marcas',
};

const ORGANIZATION_ORDER = [
  'Caldo de Dragón',
  'Consejo Omega',
  'Mercado Negro',
  'Expedición de Moonhaven',
  'El Tribunal',
  'Portadores de Marcas',
] as const;

const ORG_EMBLEM_ICONS: Record<string, string> = {
  'Caldo de Dragón': '/assets/aistudio/cdd_atributo_110d5eae.webp',
  'Consejo Omega': '/assets/aistudio/consejo_omega_deb63eda.webp',
  'Mercado Negro': '/assets/aistudio/mercado_negro_abc03f99.webp',
  'Expedición de Moonhaven': '/assets/aistudio/moonhaven_eeeda3e2.webp',
  'Portadores de Marcas': '/assets/aistudio/portadores_f7cc31f5.webp',
};

const ORG_FILTER_STYLES: Record<string, string> = {
  'Caldo de Dragón':
    'mat-aqua border-[#083344] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(207,250,254,0.5),0_2px_0_#082F49]',
  'Consejo Omega':
    'mat-magenta border-[#3B073E] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.8)] shadow-[inset_0_1px_0_rgba(253,224,71,0.5),0_2px_0_#2E0230]',
  'Mercado Negro':
    'mat-obsidian border-[#09090B] text-[#F1F5F9] [text-shadow:0_1px_1px_rgba(0,0,0,0.85)] shadow-[inset_0_1px_0_rgba(226,232,240,0.35),0_2px_0_#050507]',
  'Expedición de Moonhaven':
    'mat-sapphire border-[#102347] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(253,224,71,0.45),0_2px_0_#0B1933]',
  'El Tribunal':
    'mat-crimson border-[#2A1407] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(254,202,202,0.45),0_2px_0_#160702]',
  'Portadores de Marcas':
    'mat-jade border-[#042F2E] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.8)] shadow-[inset_0_1px_0_rgba(94,234,212,0.4),0_2px_0_#021E1D]',
};

const getHeroReligion = (heroId: string): string => HERO_RELIGION_MAP[heroId] ?? 'Culto a los Dragones';
const getHeroOrganization = (heroId: string): string => {
  if (HERO_ORGANIZATION_MAP[heroId]) return HERO_ORGANIZATION_MAP[heroId];
  const initialHero = INITIAL_HEROES.find((h) => h.id === heroId);
  return initialHero?.alliance || 'Caldo de Dragón';
};
const getHeroRaces = (heroId: string): string[] => {
  const initialHero = INITIAL_HEROES.find((h) => h.id === heroId);
  const raw = getHeroPassive(initialHero ?? { id: heroId }).race || 'Humano';
  return raw
    .split('/')
    .map((r) => r.trim())
    .filter(Boolean);
};
const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const ATTR_ORB_ICONS: Record<string, string> = {
  Sagrado: '/assets/items/atributo fe.webp',
  Natural: '/assets/items/atributo natural.webp',
  Arcano: '/assets/items/atributo arcano.webp',
  Profano: '/assets/items/atributo OSCURO.webp',
};

const ATTR_FILTER_ACTIVE_STYLES: Record<string, string> = {
  ALL: 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]',
  Sagrado: 'mat-sun border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(254,249,195,0.75),0_2px_0_#160702]',
  Natural: 'mat-emerald border-[#0B2919] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.7)] shadow-[inset_0_1px_0_rgba(167,243,208,0.45),0_2px_0_#160702]',
  Arcano: 'mat-sapphire border-[#102347] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.7)] shadow-[inset_0_1px_0_rgba(191,219,254,0.45),0_2px_0_#160702]',
  Profano: 'mat-amethyst border-[#220B45] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(221,214,254,0.42),0_2px_0_#160702]',
};

const RARITY_FILTER_ACTIVE_STYLES: Record<string, string> = {
  ALL: 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.55),0_2px_0_#160702]',
  SSR: 'bg-[linear-gradient(135deg,#22d3ee_0%,#818cf8_38%,#c084fc_68%,#f472b6_100%)] border-[#2A1407] text-white [text-shadow:0_1px_2px_rgba(15,6,32,0.95)] ring-1 ring-inset ring-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_2px_0_#160702]',
  SR: 'mat-brass border-[#2A1407] text-[#2B1204] ring-1 ring-inset ring-[#FEF9C3]/70 shadow-[inset_0_1px_0_rgba(255,250,220,0.65),0_2px_0_#160702]',
  R: 'bg-[linear-gradient(135deg,#dbe4ee_0%,#94a8bd_52%,#637a91_100%)] border-[#2A1407] text-[#102030] ring-1 ring-inset ring-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_2px_0_#160702]',
};

const HERO_AFFECTION_KEY = 'cdd_hero_affection_v1';

const AFFECTION_REF_IMG = '/assets/aistudio/image_0c6e322d.webp';

/** Corazón 100% idéntico al sprite original de image_0c6e322d.png (x:187..231, y:173..217)
 *  - empty: gris oscuro (sin desbloquear)
 *  - normal: rosa/carmesí (Niveles 1 al 5)
 *  - gold: dorado brillante (Niveles 6 al 10)
 */
const AffectionHeartIcon: React.FC<{ state?: 'empty' | 'normal' | 'gold' }> = ({
  state = 'empty',
}) => (
  <svg
    viewBox="187 173 45 45"
    className="w-[37px] h-[37px] shrink-0 select-none pointer-events-none"
    style={
      state === 'gold'
        ? {
            filter:
              'sepia(1) saturate(5.2) hue-rotate(8deg) brightness(1.48) drop-shadow(0 0 4px rgba(250,204,21,0.75))',
          }
        : state === 'normal'
        ? { filter: 'sepia(1) saturate(6.5) hue-rotate(-38deg) brightness(1.22)' }
        : undefined
    }
    aria-hidden="true"
  >
    <image
      href={AFFECTION_REF_IMG}
      x="0"
      y="0"
      width="360"
      height="463"
      preserveAspectRatio="none"
    />
  </svg>
);

const DIVIDER_SLICE_Y = [71, 147, 223, 299, 376];

const ParchmentGrainDefs: React.FC = () => null;

/** Separador de papel rasgado 100% idéntico a la textura de image_0c6e322d.png */
const TornParchmentDivider: React.FC<{ variant?: number }> = ({ variant = 0 }) => {
  const uid = useId();
  const leftClipId = `tornLeft_${uid}`;
  const rightClipId = `tornRight_${uid}`;
  const y0 = DIVIDER_SLICE_Y[variant % DIVIDER_SLICE_Y.length];

  return (
    <svg
      viewBox="0 0 360 17"
      preserveAspectRatio="none"
      className="relative z-10 w-full h-[16px] -my-[3px] shrink-0 block pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={leftClipId}>
          <rect x="0" y="0" width="66" height="17" />
        </clipPath>
        <clipPath id={rightClipId}>
          <rect x="66" y="0" width="294" height="17" />
        </clipPath>
      </defs>
      {/* Mitad derecha real (x=66..360): negro rasgado + pergamino #dbab6c + muescas */}
      <g clipPath={`url(#${rightClipId})`}>
        <image
          href={AFFECTION_REF_IMG}
          x="0"
          y={-y0}
          width="360"
          height="463"
          preserveAspectRatio="none"
        />
      </g>
      {/* Mitad izquierda (x=0..66): reflejo continuo desde x=66..132 para unir sin salto */}
      <g clipPath={`url(#${leftClipId})`}>
        <image
          href={AFFECTION_REF_IMG}
          x="0"
          y={-y0}
          width="360"
          height="463"
          transform="translate(132, 0) scale(-1, 1)"
          preserveAspectRatio="none"
        />
      </g>
    </svg>
  );
};

const TornEdgeCap: React.FC<{ edge: 'top' | 'bottom' }> = ({ edge }) => {
  const uid = useId();
  const leftClipId = `capLeft_${uid}`;
  const rightClipId = `capRight_${uid}`;
  // Top cap usa la mitad inferior del divisor 2 (y=154..163); bottom cap usa la mitad superior (y=147..156)
  const y0 = edge === 'top' ? 154 : 147;

  return (
    <svg
      viewBox="0 0 360 10"
      preserveAspectRatio="none"
      className={`relative z-10 w-full h-[9px] shrink-0 block pointer-events-none select-none ${
        edge === 'top' ? '-mb-[3px]' : '-mt-[3px]'
      }`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={leftClipId}>
          <rect x="0" y="0" width="66" height="10" />
        </clipPath>
        <clipPath id={rightClipId}>
          <rect x="66" y="0" width="294" height="10" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${rightClipId})`}>
        <image
          href={AFFECTION_REF_IMG}
          x="0"
          y={-y0}
          width="360"
          height="463"
          preserveAspectRatio="none"
        />
      </g>
      <g clipPath={`url(#${leftClipId})`}>
        <image
          href={AFFECTION_REF_IMG}
          x="0"
          y={-y0}
          width="360"
          height="463"
          transform="translate(132, 0) scale(-1, 1)"
          preserveAspectRatio="none"
        />
      </g>
    </svg>
  );
};

export interface CanonicalHeroItem {
  id: string;
  name: string;
  title: string;
  rarity: 'UR' | 'SSR' | 'SR' | 'R';
  attribute: HeroAttribute;
  portrait: string;
  frame: string;
  orb: string;
  level: number;
  hp: number;
  attack: number;
  defense: number;
  cc: number;
  isLocked?: boolean;
  bio?: string;
}

/** Filtro sepia para retratos, marcos y orbes de los héroes bloqueados. */
const LOCKED_TINT = 'sepia saturate-[0.45] brightness-[0.78] contrast-[0.95]';

const RAW_CANONICAL_HEROES_LIST: CanonicalHeroItem[] = [
  // --- ROW 1 (5 heroes - Matching image_582628df.webp) ---
  {
    id: 'edacorn',
    name: 'Edacorn',
    title: 'Vanguardia de Acero',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/edacorn_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1380,
    attack: 245,
    defense: 235,
    cc: 1520,
    bio: 'Vanguardia de acero de la Guardia de Icespear: yelmo alado, gola de malla y peto forjado para resistir el hielo de Cryovain.',
  },
  {
    id: 'chispo_deez',
    name: 'Chispo Deez',
    title: 'Paladín Enano Alado',
    rarity: 'SR',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/chispo_deez_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 1450,
    attack: 275,
    defense: 250,
    cc: 1420,
    bio: 'Noble Paladín enano bendecido por la llama celestial. Empuña su imponente martillo de guerra y yelmo alado ceremonial para proteger a sus aliados y purgar a los impíos.',
  },
  {
    id: 'kurogame',
    name: 'Kurogame',
    title: 'Guardián Acorazado',
    rarity: 'SR',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/kurogame_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 1200,
    attack: 260,
    defense: 230,
    cc: 1380,
    bio: 'Caballero impasible de armadura negra, consagrado a la defensa sagrada de los bastiones de Moonhaven.',
  },
  {
    id: 'pepe_loux',
    name: 'Pepe Loux',
    title: 'Gran Cruzado Veterano',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/pepe_loux.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1450,
    attack: 280,
    defense: 250,
    cc: 1480,
    bio: 'Veterano de mil batallas con su capa escarlata, custodio de los bosques ancestrales y la tierra natal.',
  },
  {
    id: 'luminor',
    name: 'Luminor',
    title: 'Campeón de la Flor de Lis',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/luminor_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 1100,
    attack: 310,
    defense: 190,
    cc: 1340,
    bio: 'Espadachín noble dotado de esgrima estelar, su hoja corta el velo de la magia con gracia incomparable.',
  },
  {
    id: 'gromock',
    name: 'Gromock',
    title: 'Señor de la Horda Orco',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/gromock_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1380,
    attack: 295,
    defense: 210,
    cc: 1470,
    bio: 'Brutal caudillo orco revestido de hierro oxidado y amuletos de cráneos, señor absoluto de la batalla.',
  },

  // --- ROW 2 (5 heroes - Matching image_582628df.webp) ---
  {
    id: 'giovani',
    name: 'Giovani Vázquez',
    title: 'Bribón Emplumado',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/giovani_vazquez_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1120,
    attack: 332,
    defense: 174,
    cc: 1445,
    bio: 'Astuto explorador con pico rapaz y manto violeta, maestro de los trucos de sombras y emboscadas.',
  },
  {
    id: 'el_baron',
    name: 'El Barón',
    title: 'Señor del Mercado Negro',
    rarity: 'SSR',
    attribute: 'Profano',
    portrait: '/assets/portraits/el_baron_icono.webp',
    frame: '/assets/ui/marco_ssr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1400,
    attack: 360,
    defense: 240,
    cc: 1680,
    bio: 'Magnate de la alta sociedad y hechicero del grimorio carmesí. Sus contratos rigen el destino de los reinos.',
  },
  {
    id: 'wrathion',
    name: 'Wrathion',
    title: 'Sombra Dracónica',
    rarity: 'R',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/wrathion_icono.webp',
    frame: '/assets/ui/marco_r.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 850,
    attack: 220,
    defense: 140,
    cc: 1003,
    bio: 'Ser nacido del eclipse primordial, sus ojos ámbar observan desde las profundidades del plano celestial.',
  },
  {
    id: 'widow',
    name: 'Widow',
    title: 'Drow Asesina',
    rarity: 'R',
    attribute: 'Natural',
    portrait: '/assets/portraits/widow_icono.webp',
    frame: '/assets/ui/marco_r.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 820,
    attack: 240,
    defense: 130,
    cc: 1013,
    bio: 'Letal cazadora de las profundidades subterráneas, sus dagas envenenadas no conocen el perdón.',
  },
  {
    id: 'prometeo',
    name: 'Prometeo',
    title: 'Cazador de Sangre Ígneo',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/prometeo.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1180,
    attack: 350,
    defense: 180,
    cc: 1410,
    bio: 'Genasi y Tiefling Cazador de Sangre (Blood Hunter) y piromante. Empuña una espada de fuego verde; causa 10% de daño adicional contra enemigos sangrantes.',
  },

  // --- ROW 3 (5 heroes - Matching image_582628df.webp) ---
  {
    id: 'barled',
    name: 'Barled',
    title: 'Bardo de la Frontera',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/barled.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 1150,
    attack: 300,
    defense: 185,
    cc: 1325,
    bio: 'Bardo de la Frontera: afina el laúd con la misma sonrisa burlona con la que desenvaina, y sus canciones levantan a un ejército moribundo.',
  },
  {
    id: 'kairon',
    name: 'Kairon',
    title: 'Pistolero Errante',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/kairon.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1200,
    attack: 310,
    defense: 185,
    cc: 1420,
    bio: 'Pistolero con dos pistolas duales de tiro rápido y una espada larga a dos manos, letal a cualquier distancia.',
  },
  {
    id: 'ragnavaldr',
    name: 'Ragnavaldr',
    title: 'Bárbaro Druida',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/ragnavaldr.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1420,
    attack: 305,
    defense: 240,
    cc: 1510,
    bio: 'Bárbaro druida con dos lanzas ceremoniales. Entra en furia otorgando bufos de daño y resistencia a todo el equipo, y precipita cuchillos de hielo desde el cielo que congelan a los enemigos.',
  },
  {
    id: 'smurph_draco',
    name: 'Smurph Draco',
    title: 'Hechicero Dracónico',
    rarity: 'R',
    attribute: 'Arcano',
    portrait: '/assets/portraits/smurph_draco.webp',
    frame: '/assets/ui/marco_r.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 920,
    attack: 278,
    defense: 136,
    cc: 1185,
    bio: 'Hechicero dracónico de escamas azul cobalto y alas imponentes. Domina el arte del vuelo sigiloso con aterrizajes demoledores de superhéroe, la invocación de bolas de fuego dracónicas y la exhalación de devastadores relámpagos por sus fauces.',
  },

  // --- ROW 4+ ---
  {
    id: 'magordito',
    name: 'Magordito',
    title: 'Nigromante Oscuro',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/magordito.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1350,
    attack: 310,
    defense: 210,
    cc: 1460,
    bio: 'Temido maestro de las artes necróticas que doblega la energía de la muerte, desintegrando a sus adversarios con rayos profanos y castigos espectrales.',
  },
  {
    id: 'alma_fellas',
    name: 'Alma Fellas',
    title: 'Arakokra Sabio Arcano',
    rarity: 'R',
    attribute: 'Arcano',
    portrait: '/assets/portraits/alma_fellas.webp',
    frame: '/assets/ui/marco_r.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 950,
    attack: 315,
    defense: 160,
    cc: 1267,
    bio: 'Erudito arakokra con gafas y sombrero de mago picudo, conoce los secretos de todas las estrellas.',
  },
  {
    id: 'roxanne',
    name: 'Roxanne',
    title: 'Barda de la Lira y el Rapier',
    rarity: 'R',
    attribute: 'Arcano',
    portrait: '/assets/portraits/roxanne_icono_v2.webp',
    frame: '/assets/ui/marco_r.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 1040,
    attack: 295,
    defense: 180,
    cc: 1297,
    bio: 'Virtuosa barda vulpin que combina el encanto hipnótico de su lira dorada con magia rosada y la velocidad de su rapier.',
  },
  {
    id: 'arlem_diaz',
    name: 'Arlem Díaz',
    title: 'Monje de los Cien Golpes',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/arlem_diaz_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1250,
    attack: 300,
    defense: 200,
    cc: 1450,
    bio: 'Monje místico que asciende el rango de las cartas de sus aliados, purifica con fuego primordial y sana heridas de batalla.',
  },
  {
    id: 'raxxar',
    name: 'Raxxar',
    title: 'Gladiador Esclavo',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/raxxar.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1100,
    attack: 290,
    defense: 175,
    cc: 1405,
    bio: 'Gladiador esclavo que escapó de la arena tras sellar un pacto con un filo maldito del Páramo: cambió los grilletes por acero espectral propio y combate con la furia de un brujo Hexblade.',
  },
  {
    id: 'midas_nina',
    name: 'Midas Niña',
    title: 'Alma Áurea Renacida',
    rarity: 'SSR',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/midas_nina_icono.webp',
    frame: '/assets/ui/marco_ssr.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 1120,
    attack: 325,
    defense: 195,
    cc: 1580,
    bio: 'Encarnación infantil del alma purificada de la Diosa Midas tras liberarse de la corrupción y desterrar a Midas Nega al inframundo. Paraliza en oro sólido, purifica aflicciones con polvo áureo y combate a melé con su espada dorada.',
  },
  {
    id: 'stariax',
    name: 'Stariax',
    title: 'Filo del Abismo',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/stariax_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1020,
    attack: 348,
    defense: 145,
    cc: 1485,
    bio: 'Guerrera agresiva armada con dagas gemelas y centrada en ataque puro. Puede romper la defensa con sus dagas, ejecutar una pirueta que ignora la defensa rival o escupir veneno corrosivo para bajar su defensa durante 1, 3 o 4 turnos.',
  },
  {
    id: 'perseo',
    name: 'Perseo',
    title: 'Sangre de Escarcha',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/perseo_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1220,
    attack: 348,
    defense: 195,
    cc: 1495,
    bio: 'Erkan y Genasi Pícaro glacial: cada ataque acumula Cargas de Hielo que explotan al llegar a 5 (260% ATQ). Conjura proyectiles, una espada glacial y bolas de hielo para congelar orbes de definitiva rivales y congelarse a sí mismo para recibir 0 daño en el próximo turno enemigo.',
  },
  {
    id: 'mongraal',
    name: 'Mongraal',
    title: 'Pistolero de Plomo Pesado',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: MONGRAAL_PORTRAIT_URL,
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1140,
    attack: 315,
    defense: 172,
    cc: 1435,
    bio: 'Tiefling pistolero armado con una imponente pistola pesada de gran calibre. Pasiva — Muerto uno, muerto dos...: al eliminar a un enemigo acumula +18% ATQ y +12% Defensa (máx. 60%). Sus ataques son Tiro Normal y Cargar y Disparar.',
  },
  {
    id: 'lymeir',
    name: 'Lymeir',
    title: 'Mago Arakokra del Farol',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/lymeir_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 1020,
    attack: 318,
    defense: 152,
    cc: 1380,
    bio: 'Erudito mago arakokra de plumaje negro y ojos cian luminosos. Dispara saetas arcanas con su varita, desata runas desde su grimorio de tres gemas y purifica al equipo con la luz dorada de su farol vigilante.',
  },
  {
    id: 'aeliana',
    name: 'Aeliana',
    title: 'Archimaga Astral',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/aeliana.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 920,
    attack: 315,
    defense: 140,
    cc: 1313,
    bio: 'Archimaga del Consejo Omega especializada en magia astral pura y conjuros arcanos.',
  },
  {
    id: 'arthorius',
    name: 'Arthorius',
    title: 'Caballero del Escudo Real',
    rarity: 'SR',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/arthorius.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 1350,
    attack: 210,
    defense: 240,
    cc: 1434,
    bio: 'Noble caballero de la Expedición de Moonhaven, baluarte inquebrantable de la vanguardia.',
  },
  {
    id: 'borroco',
    name: 'Borroco',
    title: 'Minero de Hierro Negro',
    rarity: 'SR',
    attribute: 'Natural',
    portrait: '/assets/portraits/borroco_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo natural.webp',
    level: 1,
    hp: 1100,
    attack: 215,
    defense: 190,
    cc: 1255,
    bio: 'Incansable minero del Tribunal cuyo pesado pico aplasta tanto roca sólida como armaduras enemigas.',
  },
  {
    id: 'sven',
    name: 'Sven',
    title: 'El Guardián del Cuerno Solar',
    rarity: 'SR',
    attribute: 'Sagrado',
    portrait: '/assets/portraits/sven_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo fe.webp',
    level: 1,
    hp: 1280,
    attack: 270,
    defense: 210,
    cc: 1484,
    bio: 'Guerrero bendecido por la Luz Solar que inspira a sus aliados con el estruendo de su cuerno.',
  },
  {
    id: 'onan',
    name: 'Onan Vindland',
    title: 'Guardián Umbrío',
    rarity: 'SR',
    attribute: 'Profano',
    portrait: '/assets/portraits/onan_vindland_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo OSCURO.webp',
    level: 1,
    hp: 1320,
    attack: 255,
    defense: 220,
    cc: 1485,
    bio: 'Paladín de los Portadores de Marcas que canaliza energía sombría en contundentes golpes de maza.',
  },
  {
    id: 'kaladin',
    name: 'Kaladin',
    title: 'Heraldo de las Tormentas',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/kaladin_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 1200,
    attack: 305,
    defense: 180,
    cc: 1475,
    bio: 'Veloz lancero del Consejo Omega capaz de atravesar líneas enemigas con la fuerza del viento.',
  },
  {
    id: 'whisky',
    name: 'Whisky',
    title: 'Arakokra Archivero Astral',
    rarity: 'SR',
    attribute: 'Arcano',
    portrait: '/assets/portraits/whisky_icono.webp',
    frame: '/assets/ui/marco_sr.webp',
    orb: '/assets/items/atributo arcano.webp',
    level: 1,
    hp: 910,
    attack: 300,
    defense: 140,
    cc: 1276,
    bio: 'Erudito arakokra del Códice Estelar que purifica desventajas y desata destellos arcanos.',
  },
];

const getFrameForRarity = (rarity: Hero['rarity']): string =>
  rarity === 'UR'
    ? '/assets/ui/marco_ur.webp?v=gh1'
    : rarity === 'SSR'
    ? '/assets/ui/marco_ssr.webp?v=gh1'
    : rarity === 'R'
    ? '/assets/ui/marco_r.webp?v=gh1'
    : '/assets/ui/marco_sr.webp?v=gh1';

export const heroToCanonicalItem = (hero: Hero): CanonicalHeroItem => {
  const hp = Math.round(hero.stats.maxHp);
  const attack = Math.round(hero.stats.attack);
  const defense = Math.round(hero.stats.defense);
  const level = Math.max(1, hero.level ?? 1);
  const cc = Math.round(hp * 0.4 + attack * 2.2 + defense * 1.8 + (level - 1) * 40);
  return {
    id: hero.id,
    name: hero.name,
    title: hero.title,
    rarity: hero.rarity,
    attribute: hero.attribute,
    portrait: hero.portrait,
    frame: getFrameForRarity(hero.rarity),
    orb: ATTR_ORB_ICONS[hero.attribute] || ATTR_ORB_ICONS.Arcano,
    level,
    hp,
    attack,
    defense,
    cc,
    bio: hero.bio,
  };
};

const RAW_CANONICAL_IDS = new Set(RAW_CANONICAL_HEROES_LIST.map((h) => h.id));

export const CANONICAL_HEROES_LIST: CanonicalHeroItem[] = [
  ...RAW_CANONICAL_HEROES_LIST.map((h) => ({ ...h, frame: getFrameForRarity(h.rarity) })),
  ...INITIAL_HEROES.filter((h) => !RAW_CANONICAL_IDS.has(h.id)).map(heroToCanonicalItem),
].filter((h) => !TEMPORARILY_DISABLED_HERO_IDS.has(h.id));

export const HeroesView: React.FC = () => {
  const {
    team,
    setTeamSlot,
    navigateTo,
    setActiveQuestTome,
    setActiveQuestChapter,
    heroes: ownedHeroes,
    equippedSkins,
  } = useGame();

  // Solo los héroes desbloqueados son jugables; el resto se muestra bloqueado.
  const ownedHeroMap = useMemo(() => {
    const m = new Map<string, (typeof ownedHeroes)[number]>();
    ownedHeroes.forEach((h) => m.set(h.id, h));
    return m;
  }, [ownedHeroes]);
  const ownedHeroIds = useMemo(() => new Set(ownedHeroes.map((h) => h.id)), [ownedHeroes]);

  const [activeFilterId, setActiveFilterId] = useState<string>('cc');
  const [showStats, setShowStats] = useState(true);
  const [partyMode, setPartyMode] = useState(false);
  const [selectedHero, setSelectedHero] = useState<CanonicalHeroItem | null>(null);
  const [passiveModalHero, setPassiveModalHero] = useState<CanonicalHeroItem | null>(null);
  const [skillModalTarget, setSkillModalTarget] = useState<{
    hero: CanonicalHeroItem;
    skillId: string;
    skillName: string;
    isUltimate: boolean;
  } | null>(null);
  const [heroPageId, setHeroPageId] = useState<string | null>(null);
  const [filterRarity, setFilterRarity] = useState<string[]>([]);
  const [filterAttribute, setFilterAttribute] = useState<string[]>([]);
  const [filterDndDamage, setFilterDndDamage] = useState<string[]>([]);
  const [filterReligion, setFilterReligion] = useState<string[]>([]);
  const [filterOrganization, setFilterOrganization] = useState<string[]>([]);
  const [filterRace, setFilterRace] = useState<string[]>([]);
  const [filterNameQuery, setFilterNameQuery] = useState<string>('');
  const [sortField, setSortField] = useState<StatSortField>('default');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [filterCategoryTab, setFilterCategoryTab] = useState<FilterCategoryTab>('stats');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [previewStatus, setPreviewStatus] = useState<CleanVFXStatus>('frozen');
  const [showDndCodex, setShowDndCodex] = useState(false);
  const [selectedDndCodexType, setSelectedDndCodexType] = useState<DndDamageType | undefined>(undefined);
  const heroAffinityMap = useMemo(
    () => loadAllHeroAffinity(),
    [activeFilterId]
  );

  const toggleMultiFilter = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    if (value === 'ALL') {
      setter([]);
      return;
    }
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const hasActiveFilters =
    filterRarity.length > 0 ||
    filterAttribute.length > 0 ||
    filterDndDamage.length > 0 ||
    filterReligion.length > 0 ||
    filterOrganization.length > 0 ||
    filterRace.length > 0 ||
    filterNameQuery.trim() !== '' ||
    sortField !== 'default';

  const resetAllFilters = () => {
    setFilterRarity([]);
    setFilterAttribute([]);
    setFilterDndDamage([]);
    setFilterReligion([]);
    setFilterOrganization([]);
    setFilterRace([]);
    setFilterNameQuery('');
    setSortField('default');
    setSortDir('desc');
  };

  const religionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    RELIGION_ORDER.forEach((r) => counts.set(r, 0));
    CANONICAL_HEROES_LIST.forEach((h) => {
      const rel = getHeroReligion(h.id);
      counts.set(rel, (counts.get(rel) ?? 0) + 1);
    });
    return RELIGION_ORDER.map((label) => ({ label, count: counts.get(label) ?? 0 }));
  }, []);

  const organizationOptions = useMemo(() => {
    const counts = new Map<string, number>();
    ORGANIZATION_ORDER.forEach((org) => counts.set(org, 0));
    CANONICAL_HEROES_LIST.forEach((h) => {
      const org = getHeroOrganization(h.id);
      counts.set(org, (counts.get(org) ?? 0) + 1);
    });
    return ORGANIZATION_ORDER.map((label) => ({ label, count: counts.get(label) ?? 0 }));
  }, []);

  const raceOptions = useMemo(() => {
    const counts = new Map<string, number>();
    CANONICAL_HEROES_LIST.forEach((h) => {
      getHeroRaces(h.id).forEach((race) => {
        counts.set(race, (counts.get(race) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
  }, []);

  // Filter and optionally sort while keeping unlocked heroes ahead of locked ones
  const sortedHeroes = useMemo(() => {
    const canonicalIds = new Set(CANONICAL_HEROES_LIST.map((h) => h.id));
    const dynamicOwnedExtras = ownedHeroes
      .filter((h) => !canonicalIds.has(h.id) && !TEMPORARILY_DISABLED_HERO_IDS.has(h.id))
      .map(heroToCanonicalItem);

    let list = [...CANONICAL_HEROES_LIST, ...dynamicOwnedExtras].map((base) => {
      const live = ownedHeroMap.get(base.id);
      if (!live) return base;
      const liveHp = Math.round(live.stats.maxHp);
      const liveAtk = Math.round(live.stats.attack);
      const liveDef = Math.round(live.stats.defense);
      const liveCc = Math.round(liveHp * 0.4 + liveAtk * 2.2 + liveDef * 1.8 + (live.level - 1) * 40);
      const liveRarity = live.rarity;
      const liveFrame = getFrameForRarity(liveRarity);
      return {
        ...base,
        rarity: liveRarity,
        frame: liveFrame,
        level: live.level,
        hp: liveHp,
        attack: liveAtk,
        defense: liveDef,
        cc: Math.max(base.cc, liveCc),
      };
    });

    if (filterRarity.length > 0) {
      list = list.filter((h) => filterRarity.includes(h.rarity));
    }
    if (filterAttribute.length > 0) {
      list = list.filter((h) => filterAttribute.includes(h.attribute));
    }
    if (filterDndDamage.length > 0) {
      list = list.filter((h) => {
        const full = INITIAL_HEROES.find((ih) => ih.id === h.id);
        return full?.skills.some(
          (s) => s.dndDamageType && filterDndDamage.includes(s.dndDamageType)
        );
      });
    }
    if (filterReligion.length > 0) {
      list = list.filter((h) => filterReligion.includes(getHeroReligion(h.id)));
    }
    if (filterOrganization.length > 0) {
      list = list.filter((h) => filterOrganization.includes(getHeroOrganization(h.id)));
    }
    if (filterRace.length > 0) {
      list = list.filter((h) => getHeroRaces(h.id).some((race) => filterRace.includes(race)));
    }
    if (filterNameQuery.trim() !== '') {
      const q = normalizeText(filterNameQuery);
      list = list.filter(
        (h) => normalizeText(h.name).includes(q) || normalizeText(h.title).includes(q)
      );
    }

    // Los héroes desbloqueados van primero; dentro de cada grupo se aplica el criterio elegido o el orden canónico.
    return list.sort((a, b) => {
      const unlockDiff = Number(!ownedHeroIds.has(a.id)) - Number(!ownedHeroIds.has(b.id));
      if (unlockDiff !== 0) return unlockDiff;
      if (sortField === 'name') {
        return a.name.localeCompare(b.name, 'es') * (sortDir === 'asc' ? 1 : -1);
      }
      if (sortField !== 'default') {
        const diff = a[sortField] - b[sortField];
        if (diff !== 0) return diff * (sortDir === 'desc' ? -1 : 1);
      }
      return 0;
    });
  }, [
    filterRarity,
    filterAttribute,
    filterDndDamage,
    filterReligion,
    filterOrganization,
    filterRace,
    filterNameQuery,
    sortField,
    sortDir,
    ownedHeroIds,
    ownedHeroMap,
    ownedHeroes,
  ]);

  const handleToggleTeam = (heroId: string) => {
    sound.playSFX('click');
    const existingIdx = team.indexOf(heroId);
    if (existingIdx !== -1) {
      setTeamSlot(existingIdx, null);
    } else {
      const emptyIdx = team.findIndex((slot) => slot === null);
      if (emptyIdx !== -1) {
        setTeamSlot(emptyIdx, heroId);
      } else {
        setTeamSlot(3, heroId);
      }
    }
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;
  const isBodyPortal = typeof document !== 'undefined' && portalTarget === document.body;

  return (
    <div className="relative w-full h-full flex flex-col justify-start bg-transparent p-1.5 sm:p-2 pb-0 space-y-1.5 select-none overflow-hidden">
      {/* 1. MARCO SUPERIOR DE MADERA Y PERGAMINO SIN JUNTAS PARA LOS 4 BOTONES */}
      <div className="relative z-10 w-full h-[68px] sm:h-[74px] flex items-center justify-center px-4 sm:px-5 py-2 shrink-0">
        <img
          src="/assets/items/heroes_top_ledger_panel.webp"
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
        />

        {/* 4 CARTOONY MATERIAL PLAQUE BUTTONS ROW (Amarillo, Verde, Azul, Rojo - sin iconos) */}
        <div className="relative z-10 grid grid-cols-4 gap-1 sm:gap-1.5 w-full h-[40px] sm:h-[42px] items-center">
          {/* Button 1: Afecto (Amarillo) */}
          {(() => {
            const isBondActive = activeFilterId === 'bond';
            return (
              <button
                type="button"
                aria-pressed={isBondActive}
                onClick={() => {
                  sound.playSFX('click');
                  setActiveFilterId((prev) => (prev === 'bond' ? 'cc' : 'bond'));
                }}
                className={`relative h-full w-full min-w-0 px-1 rounded-[7px] border-2 mat-brass bg-[#E5A93B] hover:brightness-105 border-[#4A2506] text-[#240F04] shadow-[inset_0_2px_0_rgba(255,255,255,0.4),0_3px_0_#241005] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] ${
                  isBondActive ? 'brightness-110 ring-2 ring-[#FFFBEB]' : ''
                }`}
                title="Afecto"
              >
                <span className="text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-tight leading-none text-[#240F04] whitespace-nowrap">
                  Afecto
                </span>
              </button>
            );
          })()}

          {/* Button 2: Filtros (Verde) */}
          <button
            type="button"
            aria-pressed={hasActiveFilters}
            onClick={() => {
              sound.playSFX('click');
              setShowFilterModal(true);
            }}
            className={`relative h-full w-full min-w-0 px-1 rounded-[7px] border-2 mat-emerald bg-[#1D8A5A] hover:brightness-110 border-[#103824] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2416] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] ${
              hasActiveFilters ? 'brightness-110 ring-2 ring-[#FEF08A]' : ''
            }`}
            title="Filtros"
          >
            <span className="text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-tight leading-none text-white [text-shadow:0_1px_0_#0A2416] whitespace-nowrap">
              Filtros
            </span>
          </button>

          {/* Button 3: Stats (Azul) */}
          <button
            type="button"
            aria-pressed={showStats}
            onClick={() => {
              sound.playSFX('click');
              setShowStats((prev) => !prev);
            }}
            className={`relative h-full w-full min-w-0 px-1 rounded-[7px] border-2 mat-sapphire bg-[#2166B8] hover:brightness-110 border-[#0F2647] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.24),0_3px_0_#0B1B36] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542] ${
              showStats ? 'brightness-110 ring-2 ring-[#FEF08A]' : ''
            }`}
            title="Mostrar Estadísticas"
          >
            <span className="text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-tight leading-none text-white [text-shadow:0_1px_0_#0B1B36] whitespace-nowrap">
              Stats
            </span>
          </button>

          {/* Button 4: PARTY (Rojo) */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              navigateTo('party');
            }}
            className="relative h-full w-full min-w-0 px-1 rounded-[7px] border-2 mat-crimson bg-[#B93829] hover:brightness-110 border-[#2A0B07] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#1E0604] flex items-center justify-center cursor-pointer transition-all duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542]"
            title="Equipo / Party"
          >
            <span className="text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-tight leading-none text-white [text-shadow:0_1px_0_#2A0B07] whitespace-nowrap">
              Party
            </span>
          </button>
        </div>
      </div>

      {/* Party Assignment Notice when Party Mode is enabled */}
      {partyMode && (
        <div className="relative z-10 mat-wood-oak border-2 border-[#E5A93B] text-[#F4E1C1] p-1.5 rounded-xl text-center shadow-[inset_0_2px_0_rgba(255,255,255,0.12),0_3px_0_#160702] text-[10px] sm:text-[11px] font-bold shrink-0">
          Modo Equipo Activo: Toca un héroe para añadirlo o quitarlo de las 4 ranuras de combate.
          <div className="flex items-center justify-center gap-1.5 mt-1">
            {team.map((slotId, idx) => {
              const liveOwned = slotId ? ownedHeroMap.get(slotId) : undefined;
              const h =
                CANONICAL_HEROES_LIST.find((hero) => hero.id === slotId) ??
                (liveOwned ? heroToCanonicalItem(liveOwned) : undefined);
              return (
                <div
                  key={idx}
                  className="w-7 h-7 rounded border border-amber-500/80 bg-black/60 flex items-center justify-center overflow-hidden text-[9px] font-bold text-stone-300"
                >
                  {h ? (
                    <img
                      src={getHeroEffectivePortrait(h.id, h.portrait, equippedSkins)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. MARCO PRINCIPAL DE MADERA Y PERGAMINO PARA LOS PERSONAJES */}
      <div className="relative z-10 flex-1 w-full overflow-hidden flex flex-col min-h-0 mb-0">
        <img
          src="/assets/items/heroes_ledger_panel_v2.webp"
          alt="Libro de Héroes"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
        />

        <div className="relative z-10 w-full h-full overflow-hidden heroes-paper-mask">
          <div className="absolute inset-x-[7.6%] inset-y-[8.7%] pb-[72px] sm:pb-[76px] overflow-y-auto no-scrollbar flex flex-col justify-start">
            {activeFilterId === 'bond' ? (
              /* Vista Afecto: retrato a la izquierda + 5 corazones sobre banda negra y separador de pergamino rasgado */
              <div className="relative flex flex-col w-full">
                <ParchmentGrainDefs />
                <TornEdgeCap edge="top" />
                {sortedHeroes.map((hero, idx) => {
                  const isLocked = !ownedHeroIds.has(hero.id);
                  const affinityProg = getHeroAffinityProgress(heroAffinityMap, hero.id);
                  const affinityLevel = isLocked
                    ? 0
                    : getAffinityLevelInfo(affinityProg.points).level;

                  return (
                    <React.Fragment key={hero.id}>
                      <div
                        onClick={() => {
                          if (isLocked) return;
                          if (partyMode) {
                            handleToggleTeam(hero.id);
                          } else {
                            sound.playSFX('click');
                            setHeroPageId(hero.id);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (isLocked || partyMode) return;
                          sound.playSFX('click');
                          setSelectedHero(hero);
                        }}
                        className={`relative w-full h-[60px] bg-black flex items-stretch select-none transition-colors ${
                          isLocked
                            ? 'cursor-not-allowed opacity-75'
                            : 'cursor-pointer hover:bg-[#0f0906] active:brightness-95'
                        }`}
                        title={
                          isLocked
                            ? `${hero.name} · bloqueado`
                            : `${hero.name} · Afinidad Nv.${affinityLevel}/10 (${affinityProg.points.toLocaleString('es-ES')} pts)`
                        }
                      >
                        {/* Retrato del héroe a la izquierda con fondo acorde a su rareza */}
                        <div
                          className={`relative w-[58px] h-full shrink-0 overflow-hidden ${
                            hero.rarity === 'UR'
                              ? 'bg-7ds-ur'
                              : hero.rarity === 'SSR'
                              ? 'bg-7ds-ssr'
                              : hero.rarity === 'R'
                              ? 'bg-7ds-r'
                              : 'bg-7ds-sr'
                          }`}
                        >
                          <img
                            src={getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins)}
                            alt={hero.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full object-cover object-top ${isLocked ? LOCKED_TINT : ''}`}
                          />

                          {isLocked && (
                            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                              <div
                                className={`w-6 h-6 rounded-full bg-black/80 border border-amber-700/70 flex items-center justify-center shadow ${LOCKED_TINT}`}
                              >
                                <Lock className="w-3 h-3 text-amber-300/80" />
                              </div>
                            </div>
                          )}

                          {showStats && !isLocked && (
                            <div className="absolute inset-x-0 bottom-1 z-20 bg-[#1a0b05]/90 border-t border-amber-700/50 text-center text-[7.5px] font-mono font-bold text-amber-200 py-0.2">
                              CC:{hero.cc}
                            </div>
                          )}
                        </div>

                        {/* 5 corazones de afecto sobre fondo negro (1-5 normales, 6-10 dorados) */}
                        <div className="flex-1 h-full flex items-center justify-evenly px-2.5">
                          {[0, 1, 2, 3, 4].map((heartIdx) => {
                            const heartState: 'empty' | 'normal' | 'gold' =
                              !isLocked && affinityLevel >= 6 + heartIdx
                                ? 'gold'
                                : !isLocked && affinityLevel >= 1 + heartIdx
                                ? 'normal'
                                : 'empty';
                            return (
                              <AffectionHeartIcon key={heartIdx} state={heartState} />
                            );
                          })}
                        </div>
                      </div>
                      {idx < sortedHeroes.length - 1 ? (
                        <TornParchmentDivider variant={idx} />
                      ) : (
                        <TornEdgeCap edge="bottom" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            ) : sortedHeroes.length === 0 ? (
              <div className="m-2 p-4 rounded-xl mat-parchment-inset border-2 border-[#8A5A2B]/65 text-center space-y-2.5 shadow-[0_2px_0_rgba(42,20,7,0.2)]">
                <p className="font-serif font-black text-xs text-[#4A2008]">
                  Ningún héroe coincide con los filtros seleccionados.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    resetAllFilters();
                  }}
                  className="mat-brass px-3.5 py-1.5 rounded-lg border-2 border-[#2A1407] text-[10.5px] font-serif font-black uppercase text-[#240F04] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702] cursor-pointer hover:brightness-105 active:translate-y-0.5 transition-all"
                >
                  Limpiar Filtros
                </button>
              </div>
            ) : (
              /* 5-Column Grid */
              <div className="grid grid-cols-5 gap-[1px]">
                {sortedHeroes.map((hero) => {
                  const isLocked = !ownedHeroIds.has(hero.id);

                  return (
                    <div
                      key={hero.id}
                      onClick={() => {
                        if (isLocked) return;
                        if (partyMode) {
                          handleToggleTeam(hero.id);
                        } else {
                          // Abre directamente la página de héroe en la pestaña Descripción.
                          sound.playSFX('click');
                          setHeroPageId(hero.id);
                        }
                      }}
                      onContextMenu={(e) => {
                        // Mantener pulsado (o clic derecho) abre la ficha clásica del héroe.
                        e.preventDefault();
                        if (isLocked || partyMode) return;
                        sound.playSFX('click');
                        setSelectedHero(hero);
                      }}
                      className={`relative aspect-square cursor-pointer transition-transform duration-100 active:scale-95 hover:scale-102 select-none ${
                        isLocked ? 'cursor-not-allowed opacity-70' : ''
                      }`}
                      title={isLocked ? `${hero.name} · bloqueado` : `${hero.name} · mantén pulsado para la ficha`}
                    >
                      {/* Underneath: 7DS rarity backdrop + Hero Portrait safely contained inside the frame */}
                      <div
                        className={`absolute inset-[2px] rounded-[5px] overflow-hidden flex items-center justify-center ${
                          hero.rarity === 'UR'
                            ? 'bg-7ds-ur'
                            : hero.rarity === 'SSR'
                            ? 'bg-7ds-ssr'
                            : hero.rarity === 'R'
                            ? 'bg-7ds-r'
                            : 'bg-7ds-sr'
                        } ${isLocked ? 'brightness-50 saturate-50' : ''}`}
                      >
                        <img
                          src={getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins)}
                          alt={hero.name}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover object-center ${isLocked ? LOCKED_TINT : ''}`}
                        />
                      </div>

                      {/* Overlaid Authentic Frame PNG (with bottom-left rarity emblem) */}
                      <img
                        src={hero.frame}
                        alt={hero.rarity}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-contain pointer-events-none z-10 ${
                          isLocked ? LOCKED_TINT : ''
                        }`}
                      />

                      {/* Top-Right Authentic Element Bead Orb */}
                      <img
                        src={hero.orb}
                        alt={hero.attribute}
                        referrerPolicy="no-referrer"
                        className={`absolute top-0 right-0 w-[30%] h-[30%] object-contain z-20 pointer-events-none drop-shadow ${
                          isLocked ? LOCKED_TINT : ''
                        }`}
                      />

                      {/* Nivel actual del héroe con etiqueta de papel y remache del estilo nuevo */}
                      {!isLocked && showStats && (
                        <span className="absolute top-[2px] left-[2px] z-20 inline-flex items-center gap-[2px] rounded-[4px] bg-[#FFFAF0] border-[1.5px] border-[#2A1407] px-1 py-[1px] font-serif text-[7px] font-black leading-none text-[#240F04] tabular-nums pointer-events-none shadow-[0_1.5px_0_#160702]">
                          <span aria-hidden="true" className="w-[3px] h-[3px] rounded-full bg-[#E5A93B] border border-[#2A1407] shrink-0" />
                          <span>Nv.{hero.level}</span>
                        </span>
                      )}

                      {/* Estrellas de Despertar del héroe (1..5) */}
                      {!isLocked && showStats && (() => {
                        const owned = ownedHeroMap.get(hero.id);
                        const heroStars = Math.min(5, Math.max(1, owned?.stars ?? 1));
                        const hasStatSortBar =
                          sortField === 'hp' || sortField === 'attack' || sortField === 'defense';
                        return (
                          <div
                            aria-label={`${heroStars} de 5 estrellas`}
                            className={`absolute left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center gap-[0.5px] pointer-events-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)] ${
                              hasStatSortBar ? 'bottom-[13px]' : 'bottom-[3px]'
                            }`}
                          >
                            {Array.from({ length: 5 }).map((_, starIdx) => (
                              <img
                                key={starIdx}
                                src={
                                  starIdx < heroStars
                                    ? '/assets/ui/estrella_llena.webp'
                                    : '/assets/ui/estrella_hueca.webp'
                                }
                                alt=""
                                draggable={false}
                                className="w-[9px] h-[9px] object-contain"
                              />
                            ))}
                          </div>
                        );
                      })()}

                      {/* Candado de héroe bloqueado */}
                      {isLocked && (
                        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                          <div
                            className={`w-6 h-6 rounded-full bg-black/80 border border-amber-700/70 flex items-center justify-center shadow ${LOCKED_TINT}`}
                          >
                            <Lock className="w-3 h-3 text-amber-300/80" />
                          </div>
                        </div>
                      )}

                      {/* Barra de estadística solo cuando se ordena por PS / ATQ / DEF (sin CC) */}
                      {(sortField === 'hp' || sortField === 'attack' || sortField === 'defense') && !isLocked && (
                        <div className="absolute inset-x-0 bottom-0 z-20 bg-[#1a0b05]/90 border-t border-amber-700/50 text-center text-[7.5px] font-mono font-bold text-amber-200 py-0.2">
                          {sortField === 'hp'
                            ? `PS:${hero.hp}`
                            : sortField === 'attack'
                            ? `ATQ:${hero.attack}`
                            : `DEF:${hero.defense}`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Empty bottom parchment area showing the aged parchment & inner double border lines */}
            <div className="flex-1 w-full min-h-[24px]" />
          </div>
        </div>
      </div>

      {/* 4. HERO PROFILE MODAL (Using fondo_personajes_1.webp) */}
      {selectedHero &&
        portalTarget &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedHero(null);
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[75] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in`}
          >
          <div className="relative w-full max-w-[380px] h-[82vh] max-h-[680px] flex flex-col">
            {/* Authentic Hero Sheet Background Asset (fondo_personajes_1.webp) */}
            <img
              src="/assets/backgrounds/fondo_personajes_1.webp"
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none drop-shadow-2xl"
            />

            {/* Red Wax Seal Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setSelectedHero(null);
              }}
              className="absolute -top-3 -right-3 z-30 w-12 h-12 cursor-pointer hover:scale-105 active:scale-95 transition-transform group"
              title="Cerrar"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain filter group-hover:brightness-110 drop-shadow"
              />
            </button>

            {/* Modal Content Structured on top of the Sheet */}
            <div className="relative z-10 w-full h-full pt-10 pb-6 px-7 flex flex-col justify-between overflow-y-auto no-scrollbar">
              {/* Top Hero Section */}
              <div className="flex flex-col items-center text-center">
                <div className="relative w-24 h-24 mb-2">
                  <div
                    className={`absolute inset-0 rounded overflow-hidden ${
                      selectedHero.rarity === 'UR'
                        ? 'bg-7ds-ur'
                        : selectedHero.rarity === 'SSR'
                        ? 'bg-7ds-ssr'
                        : selectedHero.rarity === 'R'
                        ? 'bg-7ds-r'
                        : 'bg-7ds-sr'
                    }`}
                  >
                    <img
                      src={getHeroEffectivePortrait(selectedHero.id, selectedHero.portrait, equippedSkins)}
                      alt={selectedHero.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <img
                    src={selectedHero.frame}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
                  />
                  <img
                    src={selectedHero.orb}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute top-0 right-0 w-7 h-7 object-contain z-20 pointer-events-none drop-shadow"
                  />
                  {/* Biblioteca de Efectos Visuales CSS/SVG Clean asignada dinámicamente */}
                  <HeroCleanAura status={previewStatus} />
                </div>

                <h3 className="font-serif font-black text-amber-950 text-base leading-tight uppercase tracking-wider drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
                  {selectedHero.name}
                </h3>
                <p className="text-xs text-[#6e3713] font-semibold">{selectedHero.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1.5 bg-[#FFFAF0] px-2 py-0.5 rounded-md border-[1.5px] border-[#2A1407] font-serif text-[10px] font-black text-[#240F04] shadow-[0_2px_0_#160702]">
                    <span aria-hidden="true" className="w-[4px] h-[4px] rounded-full bg-[#E5A93B] border border-[#2A1407]" />
                    <span>NIVEL {selectedHero.level}</span>
                    <span aria-hidden="true" className="w-[4px] h-[4px] rounded-full bg-[#E5A93B] border border-[#2A1407]" />
                  </span>
                  <span className="mat-terracotta px-2 py-0.5 rounded-md border border-[#2A1407] text-[10px] font-black text-white">
                    {selectedHero.attribute}
                  </span>
                </div>
                {(() => {
                  const live = ownedHeroMap.get(selectedHero.id);
                  if (!live) return null;
                  const isMax = live.level >= 60;
                  const pct = isMax
                    ? 100
                    : Math.min(100, Math.round(((live.currentXp || 0) / Math.max(1, live.xpToNextLevel || 100)) * 100));
                  return (
                    <div className="w-full max-w-[220px] mt-1.5">
                      <div className="flex items-center justify-between text-[9px] font-black text-[#5a250a] mb-0.5 font-mono">
                        <span>EXP</span>
                        <span>
                          {isMax ? 'MÁX' : `${Math.round(live.currentXp || 0)} / ${Math.round(live.xpToNextLevel || 100)}`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#3b1c06]/80 border border-[#8A5A2B] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* SELECTOR INTERACTIVO DE ESTADO DINÁMICO (Partículas sutiles) */}
                <div className="w-full mt-2.5 flex flex-col items-center mat-parchment-inset p-2 rounded-lg border-2 border-[#8A5A2B]">
                  <div className="flex items-center justify-between w-full px-1 mb-1.5">
                    <span className="text-[10px] font-black uppercase text-[#5a250a] tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-600" /> Partículas de Estado:
                    </span>
                    <span className="text-[9px] font-bold text-[#4A2511] mat-brass px-1.5 py-0.2 rounded border border-[#2A1407] font-mono">
                      Partículas
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    {[
                      { id: 'frozen', label: 'Glacial', icon: '❄️', activeStyle: 'bg-sky-200 text-sky-950 border-[#1E3A8A]' },
                      { id: 'stunned', label: 'Aturdido', icon: '⚡', activeStyle: 'bg-amber-200 text-amber-950 border-[#78350F]' },
                      { id: 'atk_buff', label: 'Ígneo', icon: '🔥', activeStyle: 'bg-orange-200 text-orange-950 border-[#7C2D12]' },
                      { id: 'shield', label: 'Égida', icon: '🛡️', activeStyle: 'bg-cyan-200 text-cyan-950 border-[#164E63]' },
                      { id: 'poison', label: 'Veneno', icon: '🧪', activeStyle: 'bg-emerald-200 text-emerald-950 border-[#064E3B]' },
                      { id: 'regen', label: 'Sagrado', icon: '🌿', activeStyle: 'bg-green-200 text-green-950 border-[#14532D]' },
                      { id: 'haste', label: 'Celeridad', icon: '💨', activeStyle: 'bg-yellow-200 text-yellow-950 border-[#713F12]' },
                      { id: 'none', label: 'Limpio', icon: '⚪', activeStyle: 'bg-stone-200 text-stone-900 border-[#44403C]' },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setPreviewStatus(st.id as CleanVFXStatus);
                        }}
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black border-2 transition-transform active:translate-y-0.5 cursor-pointer ${
                          previewStatus === st.id
                            ? `${st.activeStyle} shadow-[0_2px_0_#160702]`
                            : 'bg-[#FBF0D9] text-[#5A2D0C] border-[#8A5A2B]/60 hover:bg-[#FFF8EB]'
                        }`}
                      >
                        <span className="mr-0.5">{st.icon}</span>
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats Section */}
              <div className="mt-4 bg-[#4a1e09]/10 p-2.5 rounded-lg border border-[#7a3e1a]/30">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-[#5c2a0d]">Vida (HP):</span>
                    <span className="font-mono font-black text-amber-950">{selectedHero.hp}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-[#5c2a0d]">Ataque:</span>
                    <span className="font-mono font-black text-amber-950">{selectedHero.attack}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-[#5c2a0d]">Defensa:</span>
                    <span className="font-mono font-black text-amber-950">{selectedHero.defense}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold text-[#5c2a0d]">Clase Combate:</span>
                    <span className="font-mono font-black text-amber-950">{selectedHero.cc}</span>
                  </div>
                </div>
              </div>

              {/* Bio / Information */}
              <div className="mt-3 text-[11px] text-[#4f240a] font-medium leading-snug">
                {selectedHero.bio}
              </div>

              {/* Combat Skills Section */}
              {(() => {
                const heroFullData = INITIAL_HEROES.find((h) => h.id === selectedHero.id);
                const skills = heroFullData?.skills || [
                  {
                    id: `${selectedHero.id}_s1`,
                    name: 'Ataque Táctico',
                    description: 'Descarga ofensiva de precisión.',
                    cooldown: 0,
                    damageMultiplier: 1.5,
                    targetType: 'single_enemy' as const,
                    effectType: 'damage' as const,
                  },
                  {
                    id: `${selectedHero.id}_s2`,
                    name: 'Habilidad de Apoyo',
                    description: 'Canalización táctica de combate.',
                    cooldown: 2,
                    damageMultiplier: 0,
                    healMultiplier: 1.2,
                    targetType: 'all_allies' as const,
                    effectType: 'heal' as const,
                  },
                  {
                    id: `${selectedHero.id}_ult`,
                    name: 'Definitiva Suprema',
                    description: 'Despliegue colosal de máximo poder.',
                    cooldown: 4,
                    damageMultiplier: 2.4,
                    targetType: 'all_enemies' as const,
                    effectType: 'damage' as const,
                  },
                ];

                return (
                  <div className="mt-3 w-full space-y-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[11px] font-serif font-black uppercase tracking-wider text-[#4a1c06] flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-amber-800" />
                        Habilidades de Combate
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDndCodexType(undefined);
                          setShowDndCodex(true);
                        }}
                        className="text-[9px] font-bold text-amber-900 hover:text-amber-950 bg-amber-200/90 border border-amber-800/40 px-2 py-0.5 rounded cursor-pointer transition-transform hover:scale-105 active:scale-95 flex items-center gap-1 shadow-xs"
                      >
                        <BookOpen className="w-2.5 h-2.5" />
                        Códice D&D
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {(() => {
                        const passive = getHeroPassive({
                          id: selectedHero.id,
                          name: selectedHero.name,
                          heroClass: heroFullData?.heroClass,
                          attribute: selectedHero.attribute,
                          alliance: heroFullData?.alliance,
                        });
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              if (selectedHero.id === 'perseo') {
                                navigateTo('quest');
                                setActiveQuestTome(PERSEO_QUEST_TOME_ID);
                                setActiveQuestChapter(1);
                                return;
                              }
                              setPassiveModalHero(selectedHero);
                            }}
                            className="w-full text-left p-2 rounded-lg bg-[#3b1407]/15 border border-amber-800/45 hover:bg-[#3b1407]/25 active:scale-[0.99] transition-all cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span className="text-[11px] font-black uppercase tracking-wide text-[#5a1407]">
                                {passive.name}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded-xs text-[8px] font-black uppercase tracking-wider shrink-0 ${
                                selectedHero.id === 'perseo'
                                  ? 'bg-[#0369a1] text-[#e0f2fe]'
                                  : 'bg-amber-900 text-amber-100'
                              }`}>
                                {selectedHero.id === 'perseo' ? 'PASIVA · MISIONES' : 'PASIVA · VER'}
                              </span>
                            </div>
                            <p className="text-[10px] leading-snug text-[#4f240a]">
                              {passive.shortSummary}
                            </p>
                          </button>
                        );
                      })()}
                      {skills.map((skill) => {
                        const isUlt = skill.id.endsWith('_ult');
                        const dndMeta = skill.dndDamageType ? DND_DAMAGE_TYPES_REGISTRY[skill.dndDamageType] : null;
                        const openSkillModal = () => {
                          sound.playSFX('click');
                          setSkillModalTarget({
                            hero: selectedHero,
                            skillId: skill.id,
                            skillName: skill.name,
                            isUltimate: isUlt,
                          });
                        };

                        return (
                          <div
                            key={skill.id}
                            role="button"
                            tabIndex={0}
                            onClick={openSkillModal}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openSkillModal();
                              }
                            }}
                            title={`Ver información de ${skill.name}`}
                            className="p-2 rounded-lg bg-[#4a1e09]/10 border border-[#7a3e1a]/30 hover:bg-[#4a1e09]/20 active:scale-[0.99] transition-all cursor-pointer"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-black uppercase tracking-wide text-[#3d1604]">
                                  {skill.name}
                                </span>
                                {isUlt && (
                                  <span className="px-1 py-0.2 rounded-xs bg-red-800 text-[8px] font-black text-amber-100 uppercase tracking-widest">
                                    ULT
                                  </span>
                                )}
                                {dndMeta && skill.dndDamageType && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedDndCodexType(skill.dndDamageType);
                                      setShowDndCodex(true);
                                    }}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider border shadow-xs cursor-pointer hover:brightness-125 transition-all"
                                    style={{
                                      backgroundColor: `${dndMeta.colorHex}25`,
                                      borderColor: dndMeta.colorHex,
                                      color: dndMeta.colorHex,
                                    }}
                                    title={`Tipo de Daño D&D: ${dndMeta.nameEs} (${dndMeta.gachaMechanicName})`}
                                  >
                                    <span className="w-3 h-3 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center">
                                      <img
                                        src={DND_DAMAGE_ICONS[skill.dndDamageType]}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        draggable={false}
                                        className="w-full h-full object-cover scale-[1.06]"
                                      />
                                    </span>
                                    <span>{dndMeta.nameEs}</span>
                                    <span className="opacity-70 text-[7px]">ℹ</span>
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                {skill.damageMultiplier > 0 && (
                                  <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-[#4a1c06] text-amber-200">
                                    ⚔ {Math.round(skill.damageMultiplier * 100)}%
                                  </span>
                                )}
                                {skill.healMultiplier && skill.healMultiplier > 0 ? (
                                  <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-emerald-900 text-emerald-100">
                                    💚 +{Math.round(skill.healMultiplier * 100)}%
                                  </span>
                                ) : null}
                                <span className="text-[8.5px] font-bold text-[#6e3713] bg-[#deb77c]/80 px-1 py-0.5 rounded border border-[#7a3e1a]/20">
                                  {skill.cooldown === 0 ? 'CD: 0T' : `CD: ${skill.cooldown}T`}
                                </span>
                              </div>
                            </div>

                            <p className="text-[10px] leading-snug text-[#4f240a]">
                              {skill.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Página de héroe (clon de la escena de Unity) */}
              <div className="mt-3 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setHeroPageId(selectedHero.id);
                    setSelectedHero(null);
                  }}
                  className="mat-wood-oak w-full px-4 py-1.5 rounded-lg border-2 border-[#2A1407] text-[11px] font-black uppercase tracking-[0.12em] text-[#F4E1C1] shadow-[inset_0_2px_0_rgba(255,255,255,0.12),0_3px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-transform cursor-pointer"
                >
                  Página de héroe
                </button>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleTeam(selectedHero.id)}
                  className="relative px-4 py-1.5 text-xs font-black text-amber-950 uppercase tracking-wide cursor-pointer hover:brightness-110 active:scale-95 transition-transform flex items-center justify-center shadow-md"
                >
                  <img
                    src="/assets/items/BOTON BOTON TIENDA.webp"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover rounded pointer-events-none"
                  />
                  <span className="relative z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]">
                    {team.includes(selectedHero.id) ? 'Quitar del Equipo' : 'Asignar al Equipo'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>,
          portalTarget
        )}

      {/* PÁGINA DE HÉROE (clon de Arlem_Díaz_HeroPage de Unity) */}
      {heroPageId && (
        <HeroPageView
          key={heroPageId}
          heroId={heroPageId}
          onClose={() => setHeroPageId(null)}
        />
      )}

      {/* 5. FILTER MODAL (Pergamino enrollado 7DS) */}
      {showFilterModal &&
        portalTarget &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setShowFilterModal(false);
              }
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[75] flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in`}
          >
          <div className="relative w-full max-w-[368px] h-[min(80vh,515px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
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
                setShowFilterModal(false);
              }}
              aria-label="Cerrar filtros"
              className="absolute top-[11.4%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col justify-between gap-2">
              <div className="text-center pb-1.5 border-b border-[#8A5A2B]/40 shrink-0">
                <h4 className="font-serif font-black text-[#4A2008] text-[15px] uppercase tracking-wider">
                  Filtros de Héroes
                </h4>
              </div>

              {/* 2x3 Selector de categorías (Estadísticas, Atributos, Religión, Nombre, Organización, Raza) */}
              <div className="grid grid-cols-2 gap-1.5 shrink-0">
                {(
                  [
                    {
                      id: 'stats',
                      label: 'Estadísticas',
                      dirty:
                        filterRarity.length > 0 ||
                        (sortField !== 'default' && sortField !== 'name'),
                    },
                    {
                      id: 'attributes',
                      label: 'Atributos',
                      dirty: filterAttribute.length > 0 || filterDndDamage.length > 0,
                    },
                    {
                      id: 'religion',
                      label: 'Religión',
                      dirty: filterReligion.length > 0,
                    },
                    {
                      id: 'name',
                      label: 'Nombre',
                      dirty: filterNameQuery.trim() !== '' || sortField === 'name',
                    },
                    {
                      id: 'organization',
                      label: 'Organización',
                      dirty: filterOrganization.length > 0,
                    },
                    {
                      id: 'race',
                      label: 'Raza',
                      dirty: filterRace.length > 0,
                    },
                  ] as const
                ).map((cat) => {
                  const isTabActive = filterCategoryTab === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setFilterCategoryTab(cat.id);
                      }}
                      className={`relative py-1.5 px-2 rounded-[7px] border-2 font-serif text-[10.5px] uppercase tracking-tight flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:translate-y-[1px] ${
                        isTabActive
                          ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                          : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] font-bold shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {cat.dirty && (
                        <span
                          aria-label="Filtro activo"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isTabActive ? 'bg-[#1D8A5A]' : 'bg-[#FACC15]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Contenido dinámico de la categoría seleccionada */}
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
                {filterCategoryTab === 'stats' && (
                  <>
                    <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-black text-[#4A2008]">Ordenar por Estadística:</p>
                        {sortField !== 'default' && sortField !== 'name' && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#2A1407] mat-wood-oak text-[9.5px] font-black text-[#FDE68A] cursor-pointer hover:brightness-110"
                          >
                            <ArrowUpDown className="w-2.5 h-2.5" />
                            {sortDir === 'desc' ? 'Mayor → Menor' : 'Menor → Mayor'}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'default', label: 'Por defecto' },
                            { id: 'cc', label: 'CC' },
                            { id: 'hp', label: 'PS (Vida)' },
                            { id: 'attack', label: 'ATQ' },
                            { id: 'defense', label: 'DEF' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setSortField(opt.id);
                            }}
                            className={`py-1 px-1.5 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                              sortField === opt.id
                                ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                                : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                      <p className="text-[11px] font-black text-[#4A2008] mb-1.5">Rareza:</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {['ALL', 'SSR', 'SR', 'R'].map((r) => {
                          const isSelected =
                            r === 'ALL' ? filterRarity.length === 0 : filterRarity.includes(r);
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                sound.playSFX('click');
                                toggleMultiFilter(setFilterRarity, r);
                              }}
                              className={`py-1 text-[10.5px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                                isSelected
                                  ? RARITY_FILTER_ACTIVE_STYLES[r] || RARITY_FILTER_ACTIVE_STYLES.ALL
                                  : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                              }`}
                            >
                              {r === 'ALL' ? 'Todas' : r}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {filterCategoryTab === 'attributes' && (
                  <>
                    <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                      <p className="text-[11px] font-black text-[#4A2008] mb-1.5">Atributo Elemental:</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {['ALL', 'Sagrado', 'Natural', 'Arcano', 'Profano'].map((attr) => {
                          const isSelected =
                            attr === 'ALL'
                              ? filterAttribute.length === 0
                              : filterAttribute.includes(attr);
                          return (
                            <button
                              key={attr}
                              type="button"
                              onClick={() => {
                                sound.playSFX('click');
                                toggleMultiFilter(setFilterAttribute, attr);
                              }}
                              className={`py-1 px-1.5 text-[10px] font-black rounded-md border-2 cursor-pointer flex items-center justify-center gap-1 transition-transform active:translate-y-0.5 ${
                                isSelected
                                  ? ATTR_FILTER_ACTIVE_STYLES[attr] || ATTR_FILTER_ACTIVE_STYLES.ALL
                                  : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                              }`}
                            >
                              {ATTR_ORB_ICONS[attr] && (
                                <img
                                  src={ATTR_ORB_ICONS[attr]}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className={`w-3.5 h-3.5 object-contain shrink-0 ${
                                    isSelected ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : ''
                                  }`}
                                />
                              )}
                              <span>{attr === 'ALL' ? 'Todos' : attr}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[11px] font-black text-[#4A2008]">Tipo de Daño D&D:</p>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setShowFilterModal(false);
                            setSelectedDndCodexType(undefined);
                            setShowDndCodex(true);
                          }}
                          className="text-[9.5px] font-black text-[#7C2D12] hover:text-[#4A2008] underline cursor-pointer"
                        >
                          Ver Códice
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setFilterDndDamage([]);
                          }}
                          className={`px-2 py-0.5 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                            filterDndDamage.length === 0
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1]'
                          }`}
                        >
                          Todos
                        </button>
                        {DND_DAMAGE_TYPES_LIST.map((typeId) => {
                          const typeMeta = DND_DAMAGE_TYPES_REGISTRY[typeId];
                          const isSelected = filterDndDamage.includes(typeId);
                          return (
                            <button
                              key={typeId}
                              type="button"
                              onClick={() => {
                                sound.playSFX('click');
                                toggleMultiFilter(setFilterDndDamage, typeId);
                              }}
                              className={`px-1.5 py-1 text-[9.5px] font-black rounded-md border-2 cursor-pointer flex items-center gap-1.5 transition-transform active:translate-y-0.5 ${
                                isSelected
                                  ? 'border-[#2A1407] text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.75)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#160702]'
                                  : 'border-[#5A3A1E] text-[#F4E1C1] hover:brightness-110'
                              }`}
                              style={{
                                backgroundColor: isSelected ? typeMeta.colorHex : '#36190A',
                              }}
                            >
                              <span
                                className={`w-4 h-4 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center ${
                                  isSelected ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : ''
                                }`}
                              >
                                <img
                                  src={DND_DAMAGE_ICONS[typeId]}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-full h-full object-cover scale-[1.06]"
                                />
                              </span>
                              <span>{typeMeta.nameEs}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {filterCategoryTab === 'religion' && (
                  <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2 space-y-1.5">
                    <p className="text-[11px] font-black text-[#4A2008]">Religión / Credo:</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setFilterReligion([]);
                        }}
                        className={`py-1.5 px-2 text-[10px] font-black rounded-md border-2 cursor-pointer flex items-center justify-center transition-transform active:translate-y-0.5 ${
                          filterReligion.length === 0
                            ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                            : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                        }`}
                      >
                        Todas
                      </button>
                      {religionOptions.map((opt) => {
                        const isSelected = filterReligion.includes(opt.label);
                        const emblemSrc = RELIGION_EMBLEM_ICONS[opt.label];
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              toggleMultiFilter(setFilterReligion, opt.label);
                            }}
                            className={`py-1.5 px-2 text-[9.5px] leading-[1.1] font-black rounded-md border-2 cursor-pointer flex items-center justify-start gap-1.5 transition-transform active:translate-y-0.5 ${
                              isSelected
                                ? RELIGION_FILTER_STYLES[opt.label] ??
                                  'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                                : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                            }`}
                          >
                            {emblemSrc && (
                              <span
                                className={`w-4 h-4 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center ${
                                  isSelected ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : ''
                                }`}
                              >
                                <img
                                  src={emblemSrc}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-full h-full object-cover scale-[1.06]"
                                />
                              </span>
                            )}
                            <span className="leading-[1.1] text-left">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filterCategoryTab === 'name' && (
                  <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2.5 space-y-2.5">
                    <div className="space-y-1">
                      <p className="text-[11px] font-black text-[#4A2008]">Buscar por Nombre o Título:</p>
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-[#7A4B25] absolute left-2.5 pointer-events-none" />
                        <input
                          type="text"
                          value={filterNameQuery}
                          onChange={(e) => setFilterNameQuery(e.target.value)}
                          placeholder="Ej: Edacorn, Barón, Tiefling..."
                          className="w-full pl-8 pr-7 py-1.5 bg-[#FFF7E6] border-2 border-[#8A5A2B]/75 rounded-lg text-xs font-semibold text-[#2d1204] placeholder:text-[#9a744e] outline-none focus:border-[#4A2008]"
                        />
                        {filterNameQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setFilterNameQuery('');
                            }}
                            aria-label="Limpiar búsqueda"
                            className="absolute right-2 text-[#7A4B25] hover:text-[#2d1204] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-black text-[#4A2008]">Orden Alfabético:</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setSortField('default');
                          }}
                          className={`py-1 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                            sortField !== 'name'
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          Original
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setSortField('name');
                            setSortDir('asc');
                          }}
                          className={`py-1 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                            sortField === 'name' && sortDir === 'asc'
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          A → Z
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setSortField('name');
                            setSortDir('desc');
                          }}
                          className={`py-1 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                            sortField === 'name' && sortDir === 'desc'
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          Z → A
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {filterCategoryTab === 'organization' && (
                  <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2 space-y-1.5">
                    <p className="text-[11px] font-black text-[#4A2008]">Organización / Alianza:</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setFilterOrganization([]);
                        }}
                        className={`py-1.5 px-2 text-[10px] font-black rounded-md border-2 cursor-pointer flex items-center justify-center transition-transform active:translate-y-0.5 ${
                          filterOrganization.length === 0
                            ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                            : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                        }`}
                      >
                        Todas
                      </button>
                      {organizationOptions.map((opt) => {
                        const isSelected = filterOrganization.includes(opt.label);
                        const emblemSrc = ORG_EMBLEM_ICONS[opt.label];
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              toggleMultiFilter(setFilterOrganization, opt.label);
                            }}
                            className={`py-1.5 px-2 text-[9.5px] leading-[1.1] font-black rounded-md border-2 cursor-pointer flex items-center justify-start gap-1.5 transition-transform active:translate-y-0.5 ${
                              isSelected
                                ? ORG_FILTER_STYLES[opt.label] ??
                                  'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                                : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                            }`}
                          >
                            {emblemSrc ? (
                              <span
                                className={`w-4 h-4 rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center ${
                                  isSelected ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : ''
                                }`}
                              >
                                <img
                                  src={emblemSrc}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className="w-full h-full object-cover scale-[1.03]"
                                />
                              </span>
                            ) : (
                              <span
                                className={`w-4 h-4 rounded-full shrink-0 inline-flex items-center justify-center bg-[#7F1D1D] border border-[#FDE68A] ${
                                  isSelected ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]' : ''
                                }`}
                              >
                                <Scale className="w-2.5 h-2.5 text-[#FDE68A]" />
                              </span>
                            )}
                            <span className="leading-[1.1] text-left">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filterCategoryTab === 'race' && (
                  <div className="mat-parchment-inset rounded-lg border border-[#8A5A2B]/50 p-2 space-y-1.5">
                    <p className="text-[11px] font-black text-[#4A2008]">Raza:</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setFilterRace([]);
                        }}
                        className={`py-1.5 px-2 text-[10px] font-black rounded-md border-2 cursor-pointer transition-transform active:translate-y-0.5 ${
                          filterRace.length === 0
                            ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                            : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                        }`}
                      >
                        Todas ({CANONICAL_HEROES_LIST.length})
                      </button>
                      {raceOptions.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            toggleMultiFilter(setFilterRace, opt.label);
                          }}
                          className={`py-1.5 px-2 text-[9.5px] font-black rounded-md border-2 cursor-pointer flex items-center justify-between gap-1 transition-transform active:translate-y-0.5 ${
                            filterRace.includes(opt.label)
                              ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_rgba(255,250,220,0.45),0_2px_0_#160702]'
                              : 'mat-wood-dark border-[#2A1407] text-[#F4E1C1] hover:brightness-110'
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          <span className="font-mono text-[8.5px] opacity-80 shrink-0">{opt.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="shrink-0 space-y-1.5 pt-1 border-t border-[#8A5A2B]/35">
                <div className="flex items-center justify-between text-[10px] font-bold text-[#4A2008] px-0.5">
                  <span>
                    Mostrando{' '}
                    <strong className="font-mono font-black">{sortedHeroes.length}</strong> de{' '}
                    <span className="font-mono">{CANONICAL_HEROES_LIST.length}</span> héroes
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        resetAllFilters();
                      }}
                      className="text-[10px] font-black text-[#991b1b] hover:underline cursor-pointer"
                    >
                      Limpiar todo
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setShowFilterModal(false);
                  }}
                  className="mat-emerald w-full py-2 text-white border-2 border-[#103824] rounded-lg text-xs font-black uppercase tracking-wider shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_3px_0_#0A2416] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-transform"
                >
                  Aplicar Filtros
                </button>
              </div>
            </div>
          </div>
        </div>,
          portalTarget
        )}

      {/* D&D DAMAGE CODEX MODAL */}
      {showDndCodex && (
        <DndDamageCodexModal
          initialSelectedType={selectedDndCodexType}
          onClose={() => setShowDndCodex(false)}
        />
      )}

      {/* MODAL DE HABILIDAD EXCLUSIVA ESTILO 7DS */}
      {passiveModalHero && (() => {
        const heroFullData = INITIAL_HEROES.find((h) => h.id === passiveModalHero.id);
        return (
          <ExclusivePassiveModal
            hero={{
              id: passiveModalHero.id,
              name: passiveModalHero.name,
              portrait: getHeroEffectivePortrait(passiveModalHero.id, passiveModalHero.portrait, equippedSkins),
              heroClass: heroFullData?.heroClass,
              attribute: passiveModalHero.attribute,
              alliance: heroFullData?.alliance,
            }}
            onClose={() => setPassiveModalHero(null)}
          />
        );
      })()}

      {/* MODAL DE INFORMACIÓN DE HABILIDADES ESTILO 7DS */}
      {skillModalTarget && (() => {
        const heroFullData = INITIAL_HEROES.find((h) => h.id === skillModalTarget.hero.id);
        return (
          <SkillInfoModal
            hero={{
              id: skillModalTarget.hero.id,
              name: skillModalTarget.hero.name,
              portrait: getHeroEffectivePortrait(skillModalTarget.hero.id, skillModalTarget.hero.portrait, equippedSkins),
              heroClass: heroFullData?.heroClass,
              skills: heroFullData?.skills,
            }}
            initialSkillId={skillModalTarget.skillId}
            initialSkillName={skillModalTarget.skillName}
            initialIsUltimate={skillModalTarget.isUltimate}
            onClose={() => setSkillModalTarget(null)}
          />
        );
      })()}
    </div>
  );
};
