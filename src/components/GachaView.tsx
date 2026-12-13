import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useGame } from '../context/GameContext';
import { GachaEntry, GachaWeapon, Hero } from '../types/game';
import { BANNERS, GACHA_WEAPONS, LATENTES_BANNER_HERO_IDS, LATENTES_WEAPON_SHARE, AVALON_BANNER_HERO_IDS, TIEFLINGS_BANNER_HERO_IDS, getLatentesWeaponBannerShare } from '../data/gameContent';
import { INITIAL_HEROES } from '../data/heroesData';
import { CANONICAL_HEROES_LIST } from './HeroesView';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { preloadImageBatch } from '../utils/imageLoader';
import { Dices, ChevronRight } from 'lucide-react';
import { NormalizedItemIcon } from './NormalizedItemIcon';
import { MONGRAAL_CARD_IMAGES, MONGRAAL_IDLE_SPRITE_URL } from '../data/mongraalCardArt';
import { TieflingTicketIcon } from '../utils/ticketIcon';
import { ExclusivePassiveModal } from './ExclusivePassiveModal';
import { getHeroPassive } from '../data/heroPassives';
import { getHeroSkillsForModal } from '../data/heroSkillInfo';
import { SkillInfoModal } from './SkillInfoModal';
import {
  getArlemCombatSprite,
  getEdacornCombatSprite,
  getEquippedSkinIdFromStorage,
  getHeroEffectivePortrait,
} from '../data/heroSkins';

import { SanctumShaderCanvas } from './SanctumShaderCanvas';
import { SanctumSummonSequence, SANCTUM_PRELOAD_ASSETS } from './SanctumSummonSequence';
import sanctumSpiritOrbImg from '../assets/images/sanctum_spirit_orb_alpha.webp';
import sanctumMandalaRingImg from '../assets/images/sanctum_mandala_ring_alpha.webp';
import sanctumHeroRevealBgImg from '../assets/images/sanctum_hero_reveal_bg_1795780376278.jpg';
import { preloadFireSprite, useRecoloredFireSprite } from '../utils/recolorSprite';

/** Zonas interactivas sobre el splash art unificado de Latentes para abrir cada ficha. */
const SPLASH_HERO_HOTSPOTS: { heroId: string; box: string }[] = [
  { heroId: 'smurph_draco', box: 'top-[3%] left-[18%] w-[64%] h-[26%]' },
  { heroId: 'raxxar', box: 'top-[25%] left-[6%] w-[42%] h-[24%]' },
  { heroId: 'barled', box: 'top-[26%] right-[4%] w-[41%] h-[23%]' },
  { heroId: 'prometeo', box: 'top-[47%] left-[3%] w-[33%] h-[26%]' },
  { heroId: 'kairon', box: 'top-[42%] left-[31%] w-[38%] h-[35%]' },
  { heroId: 'ragnavaldr', box: 'top-[45%] right-[3%] w-[33%] h-[28%]' },
];

/** Zonas interactivas sobre el splash art de Sangre Infernal: Tieflings. */
const TIEFLING_SPLASH_HOTSPOTS: { heroId: string; box: string }[] = [
  { heroId: 'mongraal', box: 'top-[2%] left-[21%] w-[44%] h-[35%]' },
  { heroId: 'prometeo', box: 'top-[11%] right-[1%] w-[44%] h-[28%]' },
  { heroId: 'stariax', box: 'top-[15%] left-[0%] w-[40%] h-[38%]' },
  { heroId: 'kairon', box: 'top-[34%] right-[0%] w-[35%] h-[34%]' },
  { heroId: 'raxxar', box: 'top-[37%] left-[12%] w-[56%] h-[38%]' },
];

/** Datos de raza, cartas de habilidad y pasiva exclusiva para la vista previa estilo 7DS. */
const HERO_PREVIEW_META: Record<
  string,
  {
    race: string;
    skillCards: string[];
    exclusive: { name: string; description: string };
  }
> = {
  prometeo: {
    race: 'Genasi / Tiefling',
    skillCards: [
      '/assets/skills/prometeo_fire_bolt_tier_1.webp',
      '/assets/skills/prometeo_espada_verde_tier_1.webp',
      '/assets/skills/prometeo_bola_fuego_tier_1.webp',
      '/assets/skills/prometeo_ultimate.webp',
    ],
    exclusive: {
      name: 'Pacto de Sangre Ardiente',
      description: 'Inflige un 10% de daño adicional contra cualquier enemigo afectado por sangre o hemorragia.',
    },
  },
  raxxar: {
    race: 'Tiefling / Leonin',
    skillCards: [
      '/assets/skills/raxxar_espada_tier_1.webp',
      '/assets/skills/raxxar_escudo_tier_1.webp',
      '/assets/skills/raxxar_lanza_tier_1.webp',
      '/assets/skills/raxxar_ultimate.webp',
    ],
    exclusive: {
      name: 'Alquimia de Arena',
      description: 'Combina venenos corrosivos y guardia firme para desgastar las defensas rivales en combate.',
    },
  },
  ragnavaldr: {
    race: 'Goliath',
    skillCards: [
      '/assets/skills/ragnavaldr_doble_lanza_tier_1.webp',
      '/assets/skills/ragnavaldr_furia_tier_1.webp',
      '/assets/skills/ragnavaldr_cuchillo_hielo_tier_1.webp',
      '/assets/skills/ragnavaldr_ultimate.webp',
    ],
    exclusive: {
      name: 'Corazón del Páramo',
      description: 'Canaliza su furia druídica para aumentar el daño y resistencia de todos los aliados.',
    },
  },
  kairon: {
    race: 'Tiefling',
    skillCards: [
      '/assets/skills/kairon_tiro_doble_tier_1.webp',
      '/assets/skills/kairon_disparo_dual_tier_1.webp',
      '/assets/skills/kairon_espadazo_largo_tier_1.webp',
      '/assets/skills/kairon_ultimate.webp',
    ],
    exclusive: {
      name: 'Compás del Plomo',
      description: 'Alterna pistolas gemelas y acero largo potenciando su precisión crítica tras cada descarga.',
    },
  },
  barled: {
    race: 'Humano',
    skillCards: [
      '/assets/skills/barled_fuego_feerico_tier_1.webp',
      '/assets/skills/barled_inspiracion_tier_1.webp',
      '/assets/skills/barled_curacion_tier_1.webp',
      '/assets/skills/barled_ultimate.webp',
    ],
    exclusive: {
      name: 'Acorde de Fortuna',
      description: 'Sus acordes de laúd inspiran al equipo elevando su poder y recuperación en batalla.',
    },
  },
  smurph_draco: {
    race: 'Dracónido',
    skillCards: [
      '/assets/skills/smurph_aterrizaje_heroico_tier_1.webp',
      '/assets/skills/smurph_bolas_fuego_tier_1.webp',
      '/assets/skills/smurph_aliento_rayo_tier_1.webp',
      '/assets/skills/smurph_ultimate.webp',
    ],
    exclusive: {
      name: 'Escama Dracónica',
      description: 'Desata magia elemental de fuego y relámpago potenciando sus conjuros ofensivos.',
    },
  },
  alma_fellas: {
    race: 'Arakokra',
    skillCards: [
      '/assets/skills/giovani_plumas_tier_1.webp',
      '/assets/skills/giovani_tomo_tier_1.webp',
      '/assets/skills/giovani_ultimate.webp',
    ],
    exclusive: {
      name: 'Vista Nocturna',
      description: 'Rastrea debilidades enemigas aumentando la evasión y precisión crítica en emboscadas.',
    },
  },
  roxanne: {
    race: 'Vulpin',
    skillCards: [
      '/assets/skills/roxanne_inspiracion_tier_1.webp',
      '/assets/skills/roxanne_velada_tier_1.webp',
      '/assets/skills/roxanne_estocada_tier_1.webp',
      '/assets/skills/roxanne_ultimate.webp',
    ],
    exclusive: {
      name: 'Encanto de la Lira',
      description: 'Sus acordes arcanos hipnotizan al enemigo y elevan el rango de las cartas aliadas.',
    },
  },
  stariax: {
    race: 'Tiefling',
    skillCards: [
      '/assets/skills/stariax_dagas_dobles_tier_1.webp',
      '/assets/skills/stariax_pirueta_tier_1.webp',
      '/assets/skills/stariax_escupitajo_tier_1.webp',
      '/assets/skills/stariax_ultimate.webp',
    ],
    exclusive: {
      name: 'Frenesí de Dagas',
      description: 'Guerrera ofensiva: sus dagas pueden quebrar defensas, su pirueta las ignora por completo y su escupitajo reduce la defensa 1, 3 o 4 turnos.',
    },
  },
  perseo: {
    race: 'Erkan / Genasi',
    skillCards: [
      '/assets/skills/perseo_proyectil_hielo_tier_1.webp',
      '/assets/skills/perseo_espada_hielo_tier_1.webp',
      '/assets/skills/perseo_bola_hielo_tier_1.webp',
      '/assets/skills/perseo_ultimate.webp',
    ],
    exclusive: {
      name: 'Pícaro Glacial',
      description: 'Conjura proyectiles, espada y bola de hielo: congela orbes de definitiva del enemigo y se auto-congela para anular todo daño en el siguiente turno rival.',
    },
  },
  mongraal: {
    race: 'Tiefling',
    skillCards: [
      MONGRAAL_CARD_IMAGES.tiro_normal_t1,
      MONGRAAL_CARD_IMAGES.cargar_y_disparar_t1,
      MONGRAAL_CARD_IMAGES.ultimate,
    ],
    exclusive: {
      name: 'Muerto uno, muerto dos...',
      description: 'Pistolero de pistola pesada: cada vez que mata a un enemigo acumula +18% de Daño y +12% de Defensa (máx. 60%) durante toda la batalla.',
    },
  },
  lymeir: {
    race: 'Arakokra',
    skillCards: [
      '/assets/skills/lymeir_saeta_farol_tier_1.webp',
      '/assets/skills/lymeir_grimorio_tricolor_tier_1.webp',
      '/assets/skills/lymeir_luz_vigilante_tier_1.webp',
      '/assets/skills/lymeir_ultimate.webp',
    ],
    exclusive: {
      name: 'Farol de las Tres Gemas',
      description: 'Mago Arakokra Arcano: dispara saetas cian, invoca runas triples del grimorio y purifica desventajas con la llama dorada de su farol.',
    },
  },
};

/** Sprites de cuerpo completo como respaldo si un héroe antiguo careciera de retrato cuadrado. */
const HERO_SUMMON_SPRITE: Record<string, string> = {
  kairon: '/assets/combat/kairon_idle.webp',
  prometeo: '/assets/aistudio/prometeo_tiefeling_app_noanim_8ae80cb6.webp',
  ragnavaldr: '/assets/aistudio/ragnavaldr_noanim_266f9383_266f9383.webp',
  raxxar: '/assets/aistudio/raxxar_app_noanim_d0c7f9b5_d0c7f9b5.webp',
  barled: '/assets/combat/barled_idle.webp',
  smurph_draco: '/assets/aistudio/smurf_draco_app_noanim_90b3f44c_90b3f44c.webp',
  arlem_diaz: '/assets/combat/arlem_idle.webp',
  edacorn: '/assets/combat/edacorn_idle.webp',
  pepe_loux: '/assets/combat/pepe_loux_idle.webp',
  magordito: '/assets/combat/magordito_idle.webp',
  giovani: '/assets/combat/giovani_idle.webp',
  chispo_deez: '/assets/combat/chispo_idle.webp',
  el_baron: '/assets/heropage/arte_el_baron.webp',
  roxanne: '/assets/heropage/arte_roxanne.webp',
  arthorius: '/assets/heropage/arte_arthorius.webp',
  aeliana: '/assets/heropage/arte_aeliana.webp',
  midas_nina: '/assets/heropage/arte_midas_nina.webp',
  stariax: '/assets/aistudio/image_ca9b246a.webp',
  perseo: '/assets/heropage/arte_perseo.webp',
  mongraal: MONGRAAL_IDLE_SPRITE_URL,
  lymeir: '/assets/combat/lymeir_idle.webp',
};

/** Máscaras y haces luminosos de colores según la rareza estilo gacha 7DS / anime. */
const LIGHT_MASK_THEME: Record<
  string,
  {
    beamGradient: string;
    maskGradient: string;
    glowShadow: string;
    ringBackground: string;
    shockBorder: string;
    frameBevel: string;
    frameInnerBorder: string;
    isHighTier: boolean;
  }
> = {
  UR: {
    beamGradient: 'linear-gradient(to top, rgba(255,100,40,0.95) 0%, rgba(253,224,71,0.75) 55%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #fff7ad 0%, #ff7b3b 35%, #f43f5e 68%, #fbbf24 100%)',
    glowShadow: '0 0 26px rgba(255, 115, 45, 0.92), 0 0 46px rgba(250, 204, 21, 0.58)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(255,100,40,0.75), rgba(253,224,71,0.55), rgba(244,63,94,0.7), rgba(56,189,248,0.5), rgba(255,100,40,0.75))',
    shockBorder: 'border-[#ff9b66] shadow-[0_0_24px_rgba(255,115,45,0.9)]',
    frameBevel:
      'bg-gradient-to-b from-[#ff944d] via-[#b8280b] to-[#591205] border-[#ffd399]',
    frameInnerBorder: 'border-[#ffbd73]/80',
    isHighTier: true,
  },
  SSR: {
    beamGradient:
      'linear-gradient(to top, rgba(253,224,71,0.96) 0%, rgba(244,114,182,0.76) 36%, rgba(56,189,248,0.68) 70%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #fef08a 0%, #f472b6 32%, #38bdf8 66%, #a855f7 100%)',
    glowShadow: '0 0 24px rgba(253, 224, 71, 0.92), 0 0 42px rgba(244, 114, 182, 0.58)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(253,224,71,0.75), rgba(244,114,182,0.6), rgba(56,189,248,0.65), rgba(168,85,247,0.6), rgba(253,224,71,0.75))',
    shockBorder: 'border-[#fde047] shadow-[0_0_26px_rgba(253,224,71,0.95)]',
    frameBevel:
      'bg-gradient-to-b from-[#ffe26a] via-[#d48817] to-[#633804] border-[#fff2ae]',
    frameInnerBorder: 'border-[#ffe685]/85',
    isHighTier: true,
  },
  SR: {
    beamGradient: 'linear-gradient(to top, rgba(59,130,246,0.94) 0%, rgba(167,139,250,0.68) 55%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #bae6fd 0%, #3b82f6 42%, #818cf8 74%, #fde047 100%)',
    glowShadow: '0 0 18px rgba(96, 165, 250, 0.85), 0 0 30px rgba(129, 140, 248, 0.45)',
    ringBackground:
      'conic-gradient(from 0deg, rgba(96,165,250,0.55), rgba(167,139,250,0.4), rgba(253,224,71,0.45), rgba(96,165,250,0.55))',
    shockBorder: 'border-[#60a5fa] shadow-[0_0_18px_rgba(96,165,250,0.85)]',
    frameBevel:
      'bg-gradient-to-b from-[#e0b86c] via-[#946a2c] to-[#422a0d] border-[#f6dc9c]',
    frameInnerBorder: 'border-[#e8c67d]/70',
    isHighTier: false,
  },
  R: {
    beamGradient: 'linear-gradient(to top, rgba(125,211,252,0.85) 0%, rgba(148,163,184,0.45) 60%, transparent 100%)',
    maskGradient: 'linear-gradient(155deg, #e0f2fe 0%, #38bdf8 50%, #94a3b8 100%)',
    glowShadow: '0 0 14px rgba(125, 211, 252, 0.65)',
    ringBackground: 'conic-gradient(from 0deg, rgba(125,211,252,0.38), transparent, rgba(125,211,252,0.38))',
    shockBorder: 'border-[#7dd3fc] shadow-[0_0_14px_rgba(125,211,252,0.75)]',
    frameBevel:
      'bg-gradient-to-b from-[#94a3b8] via-[#475569] to-[#1e293b] border-[#cbd5e1]',
    frameInnerBorder: 'border-slate-300/60',
    isHighTier: false,
  },
};

/** Marcos reales del menú de Héroes según rareza. */
const RARITY_FRAME_IMG: Record<string, string> = {
  UR: '/assets/ui/marco_ur.webp?v=gh1',
  SSR: '/assets/ui/marco_ssr.webp?v=gh1',
  SR: '/assets/ui/marco_sr.webp?v=gh1',
  R: '/assets/ui/marco_r.webp?v=gh1',
};

/** Orbes reales de atributo del menú de Héroes. */
const ATTRIBUTE_ORB_IMG: Record<string, string> = {
  Sagrado: '/assets/items/atributo fe.webp',
  Natural: '/assets/items/atributo natural.webp',
  Profano: '/assets/items/atributo OSCURO.webp',
  Arcano: '/assets/items/atributo arcano.webp',
};

/** Resuelve exactamente el mismo retrato, marco y orbe que usa la pestaña Héroes. */
const getHeroPortraitVisual = (hero: Hero) => {
  const canonical = CANONICAL_HEROES_LIST.find((h) => h.id === hero.id);
  const basePortrait = canonical?.portrait || hero.portrait;
  return {
    portrait: getHeroEffectivePortrait(hero.id, basePortrait),
    frame: canonical?.frame || RARITY_FRAME_IMG[hero.rarity] || RARITY_FRAME_IMG.R,
    orb: canonical?.orb || ATTRIBUTE_ORB_IMG[hero.attribute] || ATTRIBUTE_ORB_IMG.Arcano,
  };
};

/** Icono idéntico al menú de Héroes: portrait cuadrado, marco metálico real (marco_*.webp) y orbe de atributo real. */
const HeroMenuIconCard: React.FC<{
  entry: GachaEntry;
  size?: 'tray' | 'hero';
  isGuaranteed?: boolean;
  isNew?: boolean;
  delayMs?: number;
  playRevealMask?: boolean;
}> = ({
  entry,
  size = 'tray',
  isGuaranteed = false,
  isNew = false,
  delayMs = 0,
  playRevealMask = false,
}) => {
  const rarity = entry.kind === 'hero' ? entry.hero.rarity : entry.weapon.rarity;
  const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
  const isSingleHeroShowcase = size === 'hero';

  const heroVisual = entry.kind === 'hero' ? getHeroPortraitVisual(entry.hero) : null;
  const portraitSrc = entry.kind === 'hero' ? heroVisual!.portrait : entry.weapon.icon;
  const frameSrc = entry.kind === 'hero' ? heroVisual!.frame : RARITY_FRAME_IMG[rarity] || RARITY_FRAME_IMG.R;
  const orbSrc = entry.kind === 'hero' ? heroVisual!.orb : null;

  const fallbackSrc =
    entry.kind === 'hero'
      ? entry.hero.id === 'arlem_diaz'
        ? getArlemCombatSprite('idle', getEquippedSkinIdFromStorage('arlem_diaz'))
        : entry.hero.id === 'edacorn'
        ? getEdacornCombatSprite('idle', getEquippedSkinIdFromStorage('edacorn'))
        : HERO_SUMMON_SPRITE[entry.hero.id] || '/assets/items/gema_del_recuerdo.webp'
      : entry.weapon.icon;

  const weaponBackdrop =
    rarity === 'UR'
      ? 'radial-gradient(circle at 50% 45%, rgba(255,123,59,0.34), #160a05 84%)'
      : rarity === 'SSR'
        ? 'radial-gradient(circle at 50% 45%, rgba(250,204,21,0.3), #171005 84%)'
        : rarity === 'SR'
          ? 'radial-gradient(circle at 50% 45%, rgba(96,165,250,0.28), #0c1424 84%)'
          : 'radial-gradient(circle at 50% 45%, rgba(148,163,184,0.22), #11151d 84%)';

  return (
    <div
      style={{ filter: `drop-shadow(0 0 ${isSingleHeroShowcase ? '18px' : '10px'} rgba(0,0,0,0.85))` }}
      className="relative w-full aspect-square overflow-visible select-none"
    >
      {/* Interior contenido dentro de la ventana transparente real de marco_*.webp */}
      <div
        style={entry.kind === 'weapon' ? { background: weaponBackdrop } : undefined}
        className={`absolute inset-[5.5%] rounded-[10%] overflow-hidden flex items-center justify-center ${
          entry.kind === 'hero'
            ? rarity === 'UR'
              ? 'bg-7ds-ur'
              : rarity === 'SSR'
              ? 'bg-7ds-ssr'
              : rarity === 'SR'
              ? 'bg-7ds-sr'
              : 'bg-7ds-r'
            : 'bg-[#18110c]'
        }`}
      >
        {entry.kind === 'hero' ? (
          <img
            src={portraitSrc}
            alt={entry.hero.name}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + fallbackSrc) {
                e.currentTarget.src = fallbackSrc;
              }
            }}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <NormalizedItemIcon
            src={portraitSrc}
            alt={entry.weapon.name}
            boxClassName="w-[74%] h-[74%]"
            imgClassName="drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]"
          />
        )}

        {/* Máscara de luces multicolor animada que se disuelve tras revelar */}
        {playRevealMask && (
          <div
            aria-hidden="true"
            style={{
              background: theme.maskGradient,
              animationDelay: `${delayMs}ms`,
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, #000 32%, #000 68%, transparent 100%)',
            }}
            className="pointer-events-none absolute inset-0 z-10 mix-blend-screen animate-gacha-mask-dissolve"
          />
        )}
      </div>

      {/* Marco oficial del menú Héroes (incluye emblema de rareza inferior izquierdo) */}
      <img
        src={frameSrc}
        alt={rarity}
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
      />

      {/* Orbe oficial de atributo superior derecho (exacto al menú Héroes) */}
      {orbSrc && (
        <img
          src={orbSrc}
          alt={entry.kind === 'hero' ? entry.hero.attribute : ''}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute top-0 right-0 w-[30%] h-[30%] object-contain z-20 pointer-events-none drop-shadow"
        />
      )}

      {/* Etiqueta discreta "Nuevo" en la bandeja cuando el héroe se desbloquea por primera vez */}
      {isNew && !isSingleHeroShowcase && (
        <span className="mat-brass absolute -top-1 left-0 z-30 px-1 py-[1px] rounded-[3px] border border-[#2A1407] text-[#240F02] text-[7px] font-black uppercase tracking-wide shadow-[0_1px_0_#160702]">
          Nuevo
        </span>
      )}

      {/* Etiqueta "Asegurado" en esquina inferior derecha para no pisar el emblema de rareza */}
      {isGuaranteed && entry.kind === 'hero' && !isSingleHeroShowcase && (
        <span className="mat-brass absolute -bottom-1 right-0 z-30 px-1 py-[1px] rounded-[3px] border border-[#2A1407] text-[#220D02] text-[6.5px] font-black uppercase tracking-wide shadow-[0_1px_0_#160702]">
          Asegurado
        </span>
      )}
    </div>
  );
};

/** Destellos estelares de 4 puntas orbitando durante el giro inicial de carta AAA. */
const SPIN_STAR_SPARKLES: ReadonlyArray<{
  id: number;
  left: string;
  top: string;
  size: number;
  delay: number;
  tint: string;
}> = [
  { id: 0, left: '12%', top: '18%', size: 22, delay: 0.04, tint: '#67e8f9' },
  { id: 1, left: '84%', top: '14%', size: 20, delay: 0.12, tint: '#fde047' },
  { id: 2, left: '8%', top: '76%', size: 18, delay: 0.2, tint: '#f472b6' },
  { id: 3, left: '88%', top: '72%', size: 24, delay: 0.26, tint: '#99f6e4' },
  { id: 4, left: '48%', top: '6%', size: 16, delay: 0.34, tint: '#ffffff' },
  { id: 5, left: '52%', top: '92%', size: 18, delay: 0.4, tint: '#fde047' },
];

const HIGH_TIER_CLIMAX_STARS: ReadonlyArray<{
  id: number;
  left: string;
  top: string;
  size: number;
  delay: number;
  ssrTint: string;
  urTint: string;
}> = [
  { id: 0, left: '-8%', top: '26%', size: 30, delay: 1.14, ssrTint: '#67e8f9', urTint: '#f97316' },
  { id: 1, left: '108%', top: '22%', size: 28, delay: 1.18, ssrTint: '#f472b6', urTint: '#fbbf24' },
  { id: 2, left: '-6%', top: '78%', size: 26, delay: 1.2, ssrTint: '#c084fc', urTint: '#e11d48' },
  { id: 3, left: '106%', top: '74%', size: 32, delay: 1.16, ssrTint: '#fde68a', urTint: '#fb923c' },
  { id: 4, left: '24%', top: '-8%', size: 24, delay: 1.22, ssrTint: '#ffffff', urTint: '#fff7ed' },
  { id: 5, left: '78%', top: '106%', size: 26, delay: 1.24, ssrTint: '#f472b6', urTint: '#f43f5e' },
];

/** Efecto de revelación tipo carta AAA (FGO / Star Rail): giro 3D metálico con destellos estelares + conversión de rareza + barrido luminoso de abajo hacia arriba + destello anamórfico. */
const SanctumCardRevealStage: React.FC<{
  entry: GachaEntry;
  rarity: string;
  reducedMotion: boolean;
}> = ({ entry, rarity, reducedMotion }) => {
  const isHighTier = rarity === 'UR' || rarity === 'SSR';
  const isUR = rarity === 'UR';

  const frameAccent = isUR
    ? 'border-[#fb923c]/90 shadow-[inset_0_0_20px_rgba(225,29,72,0.45)]'
    : rarity === 'SSR'
      ? 'border-[#a5f3fc]/90 shadow-[inset_0_0_20px_rgba(244,114,182,0.45)]'
      : rarity === 'SR'
        ? 'border-[#93c5fd]/85 shadow-[inset_0_0_16px_rgba(96,165,250,0.34)]'
        : 'border-[#cbd5e1]/75 shadow-[inset_0_0_12px_rgba(148,163,184,0.25)]';

  const wipeGradient = isUR
    ? 'linear-gradient(to bottom, rgba(255,244,214,0.98) 0%, rgba(249,115,22,0.92) 24%, rgba(225,29,72,0.66) 58%, transparent 100%)'
    : rarity === 'SSR'
      ? 'linear-gradient(to bottom, rgba(255,255,255,0.98) 0%, rgba(103,232,249,0.92) 22%, rgba(244,114,182,0.66) 56%, rgba(168,85,247,0.42) 78%, transparent 100%)'
      : 'linear-gradient(to bottom, rgba(255,255,255,0.98) 0%, rgba(165,243,252,0.88) 24%, rgba(45,212,191,0.54) 58%, transparent 100%)';

  const wipeGlow = isUR
    ? '0 0 20px rgba(255,244,214,0.98), 0 0 38px rgba(249,115,22,0.95)'
    : rarity === 'SSR'
      ? '0 0 20px rgba(255,255,255,0.98), 0 0 38px rgba(244,114,182,0.9)'
      : '0 0 20px rgba(255,255,255,0.98), 0 0 34px rgba(103,232,249,0.92)';

  const flareHue = isUR
    ? 'rgba(249,115,22,0.88)'
    : rarity === 'SSR'
      ? 'rgba(244,114,182,0.86)'
      : rarity === 'SR'
        ? 'rgba(96,165,250,0.85)'
        : 'rgba(153,246,228,0.85)';

  if (reducedMotion) {
    return (
      <div className="relative w-full aspect-square">
        <HeroMenuIconCard entry={entry} size="hero" />
      </div>
    );
  }

  return (
    <div style={{ perspective: '980px' }} className="relative w-full aspect-square">
      {/* Estrellas prismáticas orbitando alrededor de la carta durante el giro inicial (0.00s - 0.68s) */}
      {SPIN_STAR_SPARKLES.map((star) => (
        <motion.div
          key={`spin-star-${star.id}`}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.2, rotate: 0 }}
          animate={{
            opacity: [0, 1, 0.85, 0],
            scale: [0.2, 1.15, 0.75, 0.15],
            rotate: [0, 45, 90],
          }}
          transition={{ duration: 0.56, delay: star.delay, ease: 'easeOut' }}
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
          }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
        >
          <div
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${star.tint} 45%, #ffffff 50%, ${star.tint} 55%, transparent 100%)`,
            }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] rounded-full"
          />
          <div
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${star.tint} 45%, #ffffff 50%, ${star.tint} 55%, transparent 100%)`,
            }}
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] rounded-full"
          />
        </motion.div>
      ))}

      {/* Destellos extra dorados/prismáticos en clímax para SSR y UR */}
      {isHighTier &&
        HIGH_TIER_CLIMAX_STARS.map((star) => (
          <motion.div
            key={`ssr-climax-star-${star.id}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.15, rotate: -20 }}
            animate={{
              opacity: [0, 1, 0.95, 0],
              scale: [0.15, 1.4, 0.95, 0.2],
              rotate: [-20, 35, 95],
            }}
            transition={{ duration: 0.68, delay: star.delay, ease: 'easeOut' }}
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-40"
          >
            <div
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${isUR ? star.urTint : star.ssrTint} 44%, #ffffff 50%, ${isUR ? star.urTint : star.ssrTint} 56%, transparent 100%)`,
                boxShadow: `0 0 10px ${isUR ? star.urTint : star.ssrTint}`,
              }}
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] rounded-full"
            />
            <div
              style={{
                background: `linear-gradient(180deg, transparent 0%, ${isUR ? star.urTint : star.ssrTint} 44%, #ffffff 50%, ${isUR ? star.urTint : star.ssrTint} 56%, transparent 100%)`,
                boxShadow: `0 0 10px ${isUR ? star.urTint : star.ssrTint}`,
              }}
              className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2.5px] rounded-full"
            />
          </motion.div>
        ))}

      {/* Destello anamórfico horizontal cinematográfico al completarse el revelado (1.16s) */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scaleX: 0.15, scaleY: 1.4 }}
        animate={{
          opacity: [0, 1, 0],
          scaleX: isHighTier ? [0.15, 2.6, 0.5] : [0.15, 1.95, 0.4],
          scaleY: isHighTier ? [1.6, 1.2, 0.25] : [1.4, 0.9, 0.2],
        }}
        transition={{ duration: isHighTier ? 0.64 : 0.52, delay: 1.16, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: `radial-gradient(ellipse at center, #ffffff 0%, ${flareHue} 32%, transparent 74%)`,
        }}
        className={`pointer-events-none absolute top-1/2 -left-28 -right-28 -translate-y-1/2 ${
          isHighTier ? 'h-[20px]' : 'h-[14px]'
        } blur-[1px] z-40`}
      />

      {/* Rayo anamórfico secundario inclinado en SSR y UR */}
      {isHighTier && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scaleX: 0.1, rotate: -18 }}
          animate={{ opacity: [0, 0.9, 0], scaleX: [0.1, 2.2, 0.35], rotate: -18 }}
          transition={{ duration: 0.56, delay: 1.17, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: `radial-gradient(ellipse at center, #ffffff 0%, ${flareHue} 28%, transparent 72%)`,
          }}
          className="pointer-events-none absolute top-1/2 -left-24 -right-24 -translate-y-1/2 h-[10px] blur-[1px] z-40"
        />
      )}

      {/* Contenedor de giro 3D inicial (0.00s - 0.56s) y asentamiento con micro-rebote al finalizar barrido (1.18s) */}
      <motion.div
        initial={{ rotateY: -540, scale: 0.72, opacity: 0 }}
        animate={{
          rotateY: [-540, -180, 0, 0, 0, 0],
          scale: [0.72, 0.96, 1, 1.09, 0.99, 1],
          opacity: [0, 1, 1, 1, 1, 1],
        }}
        transition={{
          duration: 1.54,
          times: [0, 0.2, 0.36, 0.78, 0.9, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative w-full h-full"
      >
        {/* REVERSO DE LA CARTA (visible durante medio giro en 3D) */}
        <div
          aria-hidden="true"
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className={`absolute inset-[3%] rounded-[11%] border-2 ${frameAccent} bg-gradient-to-b from-[#1e293b] via-[#0f172a] to-[#090d16] overflow-hidden flex items-center justify-center`}
        >
          <img
            src={sanctumMandalaRingImg}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-[82%] h-[82%] object-contain opacity-50 brightness-110"
          />
          <div
            style={{
              background:
                'linear-gradient(125deg, transparent 22%, rgba(165,243,252,0.42) 48%, rgba(253,224,71,0.34) 56%, transparent 78%)',
            }}
            className="absolute inset-0"
          />
        </div>

        {/* CARA FRONTAL: CARTA GRABADA SELLADA -> CONVERSIÓN DE RAREZA -> REVELADO DE ABAJO HACIA ARRIBA */}
        <div
          style={{ backfaceVisibility: 'hidden' }}
          className="relative w-full h-full"
        >
          {/* Capa sellada metálica oscura visible antes de que pase la cortina de luz */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: [1, 1, 0] }}
            transition={{ duration: 1.24, times: [0, 0.94, 1], ease: 'easeOut' }}
            className={`absolute inset-[4.5%] rounded-[10.5%] border-2 ${frameAccent} bg-gradient-to-b from-[#3b4252] via-[#1b2230] to-[#0d111a] overflow-hidden flex items-center justify-center`}
          >
            {/* Grabado rúnico estilo carta sellada */}
            <img
              src={sanctumMandalaRingImg}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-[78%] h-[78%] object-contain opacity-35 grayscale contrast-125"
            />
            <div
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(226,232,240,0.24) 0%, rgba(15,23,42,0.4) 68%, rgba(2,6,23,0.88) 100%)',
              }}
              className="absolute inset-0"
            />

            {/* Destellos prismáticos durante el giro inicial */}
            <motion.div
              initial={{ opacity: 0.95 }}
              animate={{ opacity: [0.95, 0.88, 0] }}
              transition={{ duration: 0.68, ease: 'easeOut' }}
              style={{
                background:
                  'radial-gradient(circle at 28% 34%, rgba(253,224,71,0.75) 0%, transparent 18%), radial-gradient(circle at 72% 28%, rgba(103,232,249,0.78) 0%, transparent 16%), radial-gradient(circle at 64% 68%, rgba(244,114,182,0.74) 0%, transparent 18%), radial-gradient(circle at 36% 74%, rgba(165,243,252,0.72) 0%, transparent 15%)',
              }}
              className="absolute inset-0 mix-blend-screen"
            />

            {/* Pulso de ignición dorada/prismática en SSR y UR justo al encajar de frente */}
            {isHighTier && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.95, 0.25] }}
                transition={{ duration: 0.28, delay: 0.44, ease: 'easeOut' }}
                style={{
                  boxShadow: isUR
                    ? 'inset 0 0 26px rgba(255,123,59,0.95), inset 0 0 8px #ffffff'
                    : 'inset 0 0 26px rgba(253,224,71,0.95), inset 0 0 8px #ffffff',
                }}
                className="absolute inset-0 rounded-[10.5%]"
              />
            )}
          </motion.div>

          {/* Carta real del héroe o ítem revelándose limpiamente de abajo hacia arriba */}
          <motion.div
            initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ duration: 0.62, delay: 0.56, ease: [0.22, 0.85, 0.35, 1] }}
            className="relative w-full h-full"
          >
            <HeroMenuIconCard entry={entry} size="hero" />
          </motion.div>

          {/* Cortina luminosa horizontal sincronizada 1:1 en GPU transform con el clipPath */}
          <motion.div
            aria-hidden="true"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: [0, 1, 1, 0] }}
            transition={{
              y: { duration: 0.62, delay: 0.56, ease: [0.22, 0.85, 0.35, 1] },
              opacity: { duration: 0.68, delay: 0.54, times: [0, 0.08, 0.88, 1], ease: 'linear' },
            }}
            className="pointer-events-none absolute inset-0 z-30"
          >
            <div className="relative -mx-2 -mt-[2px]">
              {/* Línea frontal incandescente */}
              <div
                style={{ boxShadow: wipeGlow }}
                className="h-[4px] w-full rounded-full bg-white"
              />
              {/* Estela de rayos verticales luminosos debajo de la línea */}
              <div
                style={{ background: wipeGradient }}
                className="mx-1 h-[60px] blur-[2px]"
              />
              {/* 5 haces verticales escalonados imitando la cortina de energía ascendente */}
              {[
                { left: '10%', w: '13%', h: 40 },
                { left: '28%', w: '14%', h: 52 },
                { left: '44%', w: '12%', h: 46 },
                { left: '61%', w: '14%', h: 54 },
                { left: '78%', w: '12%', h: 38 },
              ].map((beam, bIdx) => (
                <div
                  key={`wipe-beam-${bIdx}`}
                  style={{
                    left: beam.left,
                    width: beam.w,
                    height: beam.h,
                    background: isHighTier
                      ? 'linear-gradient(to bottom, rgba(255,255,255,0.92), rgba(253,224,71,0.52) 45%, transparent)'
                      : 'linear-gradient(to bottom, rgba(255,255,255,0.92), rgba(103,232,249,0.52) 45%, transparent)',
                  }}
                  className="absolute top-[2px] blur-[2.5px]"
                />
              ))}
            </div>
          </motion.div>

          {/* Destello final al terminar el barrido */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0] }}
            transition={{ duration: 0.36, delay: 1.16, ease: 'easeOut' }}
            style={{
              background: isHighTier
                ? 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(254,240,138,0.68) 54%, transparent 100%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(153,246,228,0.62) 54%, transparent 100%)',
            }}
            className="pointer-events-none absolute inset-[4%] rounded-[10%] z-30"
          />

          {/* Reflejo holográfico especular diagonal al revelar y destello periódico sutil */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5.5%] rounded-[10%] overflow-hidden z-20"
          >
            <motion.div
              initial={{ x: '-145%', opacity: 0 }}
              animate={{ x: '165%', opacity: [0, 0.88, 0] }}
              transition={{
                duration: 0.72,
                delay: 1.24,
                repeat: Infinity,
                repeatDelay: 3.6,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                background: isHighTier
                  ? 'linear-gradient(112deg, transparent 22%, rgba(255,255,255,0.82) 48%, rgba(253,224,71,0.48) 60%, transparent 78%)'
                  : 'linear-gradient(112deg, transparent 22%, rgba(255,255,255,0.78) 48%, rgba(153,246,228,0.42) 60%, transparent 78%)',
              }}
              className="w-full h-full"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface ActivePull {
  entries: GachaEntry[];
  isNewFlags: boolean[];
  duplicates: number;
  bonusCoins: number;
  pullCount: number;
  hasLegendary: boolean;
}

/** Filigrana dorada ornamental de los botones esmeralda estilo 7DS "Retirar". */
const EmeraldButtonOrnament: React.FC = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[#f0d07a]/55"
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45 -scale-x-100"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-[3.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-[#ffe599] border border-[#735115]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-[3.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-[#ffe599] border border-[#735115]"
    />
  </>
);

const GRADE_BADGE_IMG: Partial<Record<'UR' | 'SSR' | 'SR' | 'R' | 'WEAPON', string>> = {
  UR: '/assets/ui/grade_badge_ur.webp',
  SSR: '/assets/ui/grade_badge_ssr.webp',
  SR: '/assets/ui/grade_badge_sr.webp',
  R: '/assets/ui/grade_badge_r.webp',
};

/** Emblema biselado estilo 7DS para las cabeceras de "Grado inicial SSR / SR / R / UR". */
const RarityGradeBadge: React.FC<{ rarity: 'UR' | 'SSR' | 'SR' | 'R' | 'WEAPON' }> = ({
  rarity,
}) => {
  const badgeSrc = GRADE_BADGE_IMG[rarity];

  if (badgeSrc) {
    return (
      <div className="relative w-9 h-7 flex items-center justify-center shrink-0 select-none">
        <img
          src={badgeSrc}
          alt={rarity}
          referrerPolicy="no-referrer"
          draggable={false}
          className="max-w-full max-h-full object-contain drop-shadow-[0_2px_3px_rgba(38,16,4,0.45)]"
        />
      </div>
    );
  }

  const palette: Record<
    string,
    { outer: string; inner: string; text: string; label: string }
  > = {
    UR: {
      outer: 'bg-[#991B1B] border-[#FDBA74]',
      inner: 'bg-[#EA580C]',
      text: 'text-[#FFF7ED]',
      label: 'UR',
    },
    WEAPON: {
      outer: 'bg-[#92400E] border-[#FDE68A]',
      inner: 'bg-[#E5A93B]',
      text: 'text-[#2B1203]',
      label: 'ARM',
    },
  };

  const p = palette[rarity] ?? palette.WEAPON;

  return (
    <div className="relative w-9 h-7 flex items-center justify-center shrink-0 select-none">
      <div
        className={`w-7 h-5 -skew-x-12 rotate-[-6deg] rounded-[3px] border-2 ${p.outer} p-[1.5px] flex items-center justify-center shadow-[0_2px_0_#160702]`}
      >
        <div className={`w-full h-full rounded-[2px] ${p.inner} flex items-center justify-center`}>
          <span className={`font-serif font-black italic text-[10px] leading-none tracking-tighter ${p.text}`}>
            {p.label}
          </span>
        </div>
      </div>
    </div>
  );
};

type SummonStepPhase = 'summoning' | 'revealed' | 'summary';

const SANCTUM_REVEAL_AMBIENT_ORBS: ReadonlyArray<{
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delay: number;
  driftY: number;
}> = [
  { id: 0, leftPct: 16, topPct: 56, sizePx: 36, delay: 0.08, driftY: -18 },
  { id: 1, leftPct: 84, topPct: 54, sizePx: 34, delay: 0.14, driftY: -20 },
  { id: 2, leftPct: 21, topPct: 28, sizePx: 28, delay: 0.2, driftY: -14 },
  { id: 3, leftPct: 79, topPct: 27, sizePx: 28, delay: 0.26, driftY: -15 },
];

const SANCTUM_REVEAL_HIGH_TIER_ORBS: ReadonlyArray<{
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delay: number;
  driftY: number;
}> = [
  { id: 10, leftPct: 10, topPct: 40, sizePx: 30, delay: 0.06, driftY: -22 },
  { id: 11, leftPct: 90, topPct: 39, sizePx: 30, delay: 0.12, driftY: -24 },
  { id: 12, leftPct: 28, topPct: 16, sizePx: 24, delay: 0.18, driftY: -16 },
  { id: 13, leftPct: 72, topPct: 15, sizePx: 24, delay: 0.22, driftY: -18 },
];

export const GachaView: React.FC = () => {
  const {
    astralShards,
    tieflingTickets,
    summon,
    addAstralShards,
    addTieflingTickets,
    heroes,
    openItemSource,
  } = useGame();
  const prefersReducedMotion = useReducedMotion();

  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const currentBanner = BANNERS[activeBannerIndex] ?? BANNERS[0];
  const isTicketBanner = currentBanner.currencyType === 'tickets';
  const bannerCurrencyCount = isTicketBanner ? tieflingTickets : astralShards;

  const [activePull, setActivePull] = useState<ActivePull | null>(null);
  const [stepPhase, setStepPhase] = useState<SummonStepPhase>('summoning');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealKey, setRevealKey] = useState(0);
  const [inspectingHero, setInspectingHero] = useState<Hero | null>(null);
  const [inspectingWeapon, setInspectingWeapon] = useState<GachaWeapon | null>(null);
  const [passiveModalHero, setPassiveModalHero] = useState<Hero | null>(null);
  const [skillModalState, setSkillModalState] = useState<{
    hero: Hero;
    skillIndex: number;
    skillId: string;
    isUltimate: boolean;
  } | null>(null);
  const [showRatesModal, setShowRatesModal] = useState(false);

  const stepRevealedIndexRef = useRef<number>(-1);
  const hasCelebratedSummaryRef = useRef(false);

  useEffect(() => {
    void preloadFireSprite(sanctumSpiritOrbImg);
    return preloadImageBatch(SANCTUM_PRELOAD_ASSETS, { priority: 'high', decode: true });
  }, []);

  // Desglose exacto de probabilidades por grado e ítem (idéntico al motor de summon en GameContext)
  const bannerRateSections = useMemo(() => {
    const availablePool =
      currentBanner.id === 'banner_latentes'
        ? INITIAL_HEROES.filter((h) => LATENTES_BANNER_HERO_IDS.has(h.id))
        : currentBanner.id === 'banner_avalon'
          ? INITIAL_HEROES.filter((h) => AVALON_BANNER_HERO_IDS.has(h.id) || h.rarity === 'R')
          : currentBanner.id === 'banner_tieflings'
            ? INITIAL_HEROES.filter((h) => TIEFLINGS_BANNER_HERO_IDS.has(h.id))
            : INITIAL_HEROES;

    const weaponsEnabled = currentBanner.id === 'banner_latentes' && GACHA_WEAPONS.length > 0;
    const weaponTotalShare = weaponsEnabled ? LATENTES_WEAPON_SHARE : 0;
    const heroTotalShare = 1 - weaponTotalShare;

    const rarities: ('UR' | 'SSR' | 'SR' | 'R')[] = ['UR', 'SSR', 'SR', 'R'];
    const heroRateMap = new Map<string, number>();
    availablePool.forEach((h) => heroRateMap.set(h.id, 0));

    rarities.forEach((r) => {
      const rRate = (currentBanner.dropRates[r] ?? 0) * heroTotalShare;
      if (rRate <= 0) return;

      const exactPool = availablePool.filter((h) => h.rarity === r);
      const pool = exactPool.length > 0 ? exactPool : availablePool;
      const featuredInPool = pool.filter((h) => currentBanner.featuredHeroIds.includes(h.id));

      if (featuredInPool.length > 0) {
        const featuredBonus = (rRate * 0.5) / featuredInPool.length;
        const baseShare = (rRate * 0.5) / pool.length;
        pool.forEach((h) => {
          const prev = heroRateMap.get(h.id) ?? 0;
          heroRateMap.set(
            h.id,
            prev + baseShare + (currentBanner.featuredHeroIds.includes(h.id) ? featuredBonus : 0)
          );
        });
      } else {
        const share = rRate / pool.length;
        pool.forEach((h) => {
          heroRateMap.set(h.id, (heroRateMap.get(h.id) ?? 0) + share);
        });
      }
    });

    const sections: {
      key: string;
      badge: 'UR' | 'SSR' | 'SR' | 'R' | 'WEAPON';
      title: string;
      totalPct: number;
      rows: { entry: GachaEntry; label: string; pct: number }[];
    }[] = [];

    rarities.forEach((r) => {
      const groupHeroes = availablePool.filter((h) => h.rarity === r);
      if (groupHeroes.length === 0) return;

      // Destacados primero y luego alfabético para mayor claridad
      const sorted = [...groupHeroes].sort((a, b) => {
        const af = currentBanner.featuredHeroIds.includes(a.id) ? 0 : 1;
        const bf = currentBanner.featuredHeroIds.includes(b.id) ? 0 : 1;
        if (af !== bf) return af - bf;
        return a.name.localeCompare(b.name);
      });

      const rows = sorted.map((hero) => {
        const pct = (heroRateMap.get(hero.id) ?? 0) * 100;
        const label = hero.title ? `[${hero.title}] ${hero.name}` : hero.name;
        return { entry: { kind: 'hero' as const, hero }, label, pct };
      });
      const totalPct = rows.reduce((acc, row) => acc + row.pct, 0);

      sections.push({
        key: `grade_${r}`,
        badge: r,
        title: `Grado inicial ${r}`,
        totalPct,
        rows,
      });
    });

    if (weaponsEnabled) {
      const rarityRank: Record<'UR' | 'SSR' | 'SR' | 'R', number> = { UR: 0, SSR: 1, SR: 2, R: 3 };
      const sortedWeapons = [...GACHA_WEAPONS].sort((a, b) => {
        const ra = rarityRank[a.rarity] ?? 9;
        const rb = rarityRank[b.rarity] ?? 9;
        if (ra !== rb) return ra - rb;
        return a.name.localeCompare(b.name);
      });
      sections.push({
        key: 'grade_weapons',
        badge: 'WEAPON',
        title: 'Reliquias y Armamento de Latentes',
        totalPct: weaponTotalShare * 100,
        rows: sortedWeapons.map((weapon) => ({
          entry: { kind: 'weapon' as const, weapon },
          label: `[${weapon.rarity}] ${weapon.name}`,
          pct: getLatentesWeaponBannerShare(weapon) * 100,
        })),
      });
    }

    return sections;
  }, [currentBanner]);

  const isPullComplete = Boolean(
    activePull &&
      (stepPhase === 'summary' ||
        (activePull.entries.length === 1 && stepPhase === 'revealed'))
  );

  const currentEntry = activePull?.entries[currentIndex] ?? null;
  const currentEntryRarity = currentEntry
    ? currentEntry.kind === 'hero'
      ? currentEntry.hero.rarity
      : currentEntry.weapon.rarity
    : 'R';
  const urRevealOrbSprite = useRecoloredFireSprite(
    sanctumSpiritOrbImg,
    currentEntryRarity === 'UR'
  );

  const triggerStepReveal = useCallback(() => {
    if (!activePull) return;
    if (stepRevealedIndexRef.current === currentIndex) return;
    stepRevealedIndexRef.current = currentIndex;
    setStepPhase('revealed');

    const entry = activePull.entries[currentIndex];
    const rarity = entry?.kind === 'hero' ? entry.hero.rarity : entry?.weapon.rarity;
    sound.playCardRevealSweep(rarity || 'R');
    if (rarity === 'SSR' || rarity === 'UR') {
      launchConfetti({ particleCount: 75, spread: 70 });
    }
  }, [activePull, currentIndex]);

  // Celebración al entrar al resumen final de x10
  useEffect(() => {
    if (!activePull || stepPhase !== 'summary') return;
    if (!hasCelebratedSummaryRef.current) {
      hasCelebratedSummaryRef.current = true;
      if (activePull.hasLegendary) {
        sound.playSFX('victory');
        launchConfetti({ particleCount: 120, spread: 80 });
      } else {
        sound.playSFX('victory');
      }
    }
  }, [activePull, stepPhase]);

  const handleSummon = (count: number) => {
    const cost = count === 1 ? currentBanner.costSingle : currentBanner.costMulti;
    const isBusy = Boolean(activePull && !isPullComplete);
    if (bannerCurrencyCount < cost || isBusy) {
      sound.playSFX('hurt');
      return;
    }

    const ownedBefore = new Set(heroes.map((h) => h.id));
    const result = summon(currentBanner.id, count);
    if (result.entries.length === 0) {
      sound.playSFX('hurt');
      return;
    }

    const seenIds = new Set(ownedBefore);
    const isNewFlags = result.entries.map((entry) => {
      if (entry.kind !== 'hero') return false;
      if (seenIds.has(entry.hero.id)) return false;
      seenIds.add(entry.hero.id);
      return true;
    });

    const hasLegendaryPull = result.pulled.some((h) => h.rarity === 'UR' || h.rarity === 'SSR');
    stepRevealedIndexRef.current = -1;
    hasCelebratedSummaryRef.current = false;
    setCurrentIndex(0);
    setStepPhase('summoning');
    setRevealKey((k) => k + 1);
    setActivePull({
      entries: result.entries,
      isNewFlags,
      duplicates: result.duplicates,
      bonusCoins: result.bonusCoins,
      pullCount: count,
      hasLegendary: hasLegendaryPull,
    });
    sound.playSanctumPortal('close', hasLegendaryPull);
  };

  const handleSkipCurrentSummon = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    if (!activePull || stepPhase !== 'summoning') return;
    triggerStepReveal();
  };

  const handleAdvanceReveal = () => {
    if (!activePull || stepPhase !== 'revealed') return;
    sound.playSFX('click');
    if (currentIndex < activePull.entries.length - 1) {
      stepRevealedIndexRef.current = -1;
      setCurrentIndex((idx) => idx + 1);
      setStepPhase('summoning');
    } else if (activePull.entries.length > 1) {
      setStepPhase('summary');
    }
  };

  const handleSkipAllToSummary = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSFX('click');
    if (!activePull) return;
    if (activePull.entries.length === 1) {
      triggerStepReveal();
    } else {
      stepRevealedIndexRef.current = activePull.entries.length - 1;
      setCurrentIndex(activePull.entries.length - 1);
      setStepPhase('summary');
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0c12] text-white select-none">
      {/* =====================================================================
          1. SPLASH ART ÚNICO COMPUESTO POR LOS 6 HÉROES DE LATENTES
         ===================================================================== */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div
          className={
            currentBanner.id === 'banner_tieflings'
              ? 'relative h-full w-[112%] -translate-x-[9.5%]'
              : 'relative w-full h-full'
          }
        >
          <img
            src={currentBanner.bannerImage}
            alt={currentBanner.name}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover object-top"
          />

          {/* Zonas táctiles sobre cada héroe del splash art de Latentes o Tieflings */}
          {(currentBanner.id === 'banner_latentes' || currentBanner.id === 'banner_tieflings') &&
            (currentBanner.id === 'banner_tieflings' ? TIEFLING_SPLASH_HOTSPOTS : SPLASH_HERO_HOTSPOTS).map(({ heroId, box }) => {
              const hero = INITIAL_HEROES.find((h) => h.id === heroId);
              if (!hero) return null;
              return (
                <button
                  key={heroId}
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setInspectingHero(hero);
                  }}
                  aria-label={`Ver ficha de ${hero.name}`}
                  title={`${hero.name} · ${hero.rarity}`}
                  className={`absolute ${box} z-10 bg-transparent cursor-pointer focus:outline-none`}
                />
              );
            })}
        </div>

        {/* Viñetas suaves superior e inferior para integrar texto y botonera 7DS */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#090604]/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[285px] bg-gradient-to-t from-[#080604] via-[#0e0a07]/88 to-transparent"
        />
      </div>

      {/* =====================================================================
          2. BOTÓN SUPERIOR IZQUIERDO "PROBABILIDADES"
         ===================================================================== */}
      <button
        type="button"
        onClick={() => {
          sound.playSFX('click');
          setShowRatesModal(true);
        }}
        className="mat-wood-oak absolute top-3 left-3 z-30 h-[28px] px-3 rounded-lg border-2 border-[#E5A93B] shadow-[inset_0_2px_0_rgba(255,255,255,0.14),0_3px_0_#160702] flex items-center gap-1.5 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-transform"
      >
        <Dices className="w-3.5 h-3.5 text-[#ffd978] shrink-0" />
        <span className="text-[11px] font-bold tracking-wide text-[#F4E1C1]">
          Probabilidades
        </span>
      </button>

      {/* Flechas laterales solo si hubiese más de un estandarte */}
      {BANNERS.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveBannerIndex((prev) => (prev > 0 ? prev - 1 : BANNERS.length - 1));
            }}
            aria-label="Estandarte anterior"
            className="absolute left-1.5 top-[42%] -translate-y-1/2 z-30 w-8 h-12 flex items-center justify-center cursor-pointer hover:scale-115 active:scale-90 transition-transform"
          >
            <svg viewBox="0 0 24 32" className="w-4 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              <path d="M19 3 L4 16 L19 29 L15 16 Z" fill="#ffd454" stroke="#593506" strokeWidth="1.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveBannerIndex((prev) => (prev < BANNERS.length - 1 ? prev + 1 : 0));
            }}
            aria-label="Siguiente estandarte"
            className="absolute right-1.5 top-[42%] -translate-y-1/2 z-30 w-8 h-12 flex items-center justify-center cursor-pointer hover:scale-115 active:scale-90 transition-transform"
          >
            <svg viewBox="0 0 24 32" className="w-4 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              <path d="M5 3 L20 16 L5 29 L9 16 Z" fill="#ffd454" stroke="#593506" strokeWidth="1.5" />
            </svg>
          </button>
        </>
      )}

      {/* =====================================================================
          3. BLOQUE CENTRAL DE TÍTULO, SUBTÍTULO Y NOTA EN ROJO (CLON 7DS)
         ===================================================================== */}
      <div className="pointer-events-none absolute inset-x-3 bottom-[174px] z-20 text-center space-y-1">
        <h2
          className="font-serif font-black text-[27px] leading-[1.02] tracking-tight bg-gradient-to-b from-[#fff9db] via-[#ffd76b] to-[#d98a1c] bg-clip-text text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,1)]"
          style={{ WebkitTextStroke: '0.65px rgba(10, 6, 4, 0.88)' }}
        >
          {currentBanner.name}
        </h2>

        <p
          className="font-serif font-black text-[16px] leading-tight bg-gradient-to-b from-white via-[#daf2ff] to-[#87d0ff] bg-clip-text text-transparent drop-shadow-[0_2px_3px_rgba(0,0,0,1)]"
          style={{ WebkitTextStroke: '0.45px rgba(10, 6, 4, 0.85)' }}
        >
          {currentBanner.id === 'banner_tieflings'
            ? 'Retirar héroes Tiefling SR-SSR.'
            : currentBanner.id === 'banner_avalon'
              ? 'Retirar héroes de Ávalon (R-SR).'
              : 'Retirar héroes de grado R-UR.'}
        </p>

        <p className="text-[11.5px] font-extrabold text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)]">
          {currentBanner.subtitle} · {isTicketBanner ? 'Solo con tiquets.' : 'Solo con diamantes.'}
        </p>

        <p className="text-[10.5px] font-bold text-[#ff7373] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)]">
          {currentBanner.id === 'banner_latentes' || currentBanner.id === 'banner_tieflings'
            ? '* Toca cualquier héroe para ver su ficha · x10 garantiza héroe.'
            : '* Usa las flechas para cambiar de estandarte · x10 garantiza héroe.'}
        </p>
      </div>

      {/* =====================================================================
          4. BARRA ORNAMENTAL "TUS RECURSOS" + DIAMANTES / TIQUETS
         ===================================================================== */}
      <div className="absolute inset-x-0 bottom-[134px] z-20 flex flex-col items-center">
        <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#f5efe0] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] mb-0.5">
          <span className="text-[#c59d52] text-[9px]">❖</span>
          <span>Tus recursos</span>
          <span className="text-[#c59d52] text-[9px]">❖</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              openItemSource(
                isTicketBanner
                  ? {
                      id: 'currency_tiefling_tickets',
                      name: 'Tiquet Tiefling',
                      categoryHint: 'ticket',
                    }
                  : {
                      id: 'currency_astral_shards',
                      name: 'Cristales del Recuerdo',
                      categoryHint: 'currency',
                    }
              )
            }
            title={
              isTicketBanner
                ? 'Tiquets Tiefling · Pulsa para ver dónde conseguirlos'
                : 'Cristales del Recuerdo · Pulsa para ver dónde conseguirlos'
            }
            aria-label={
              isTicketBanner
                ? 'Dónde conseguir Tiquets Tiefling'
                : 'Dónde conseguir Cristales del Recuerdo'
            }
            className="mat-wood-dark relative w-[156px] h-[25px] rounded-[5px] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_rgba(0,0,0,0.45),0_3px_0_#160702] flex items-center justify-end pr-3 cursor-pointer active:translate-y-0.5 transition-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ffbe2e]"
          >
            {isTicketBanner ? (
              <TieflingTicketIcon
                alt="Tiquets Tiefling"
                className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-8 h-8 object-contain -rotate-6 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] pointer-events-none"
              />
            ) : (
              <img
                src="/assets/items/gema_del_recuerdo.webp"
                alt="Cristales del Recuerdo"
                referrerPolicy="no-referrer"
                draggable={false}
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 object-contain -rotate-12 drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] pointer-events-none"
              />
            )}
            <span className="font-serif text-[12px] font-black text-white tabular-nums tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {bannerCurrencyCount.toLocaleString()}
            </span>
          </button>

          {bannerCurrencyCount < currentBanner.costMulti && (
            <button
              type="button"
              onClick={() => {
                if (isTicketBanner) {
                  addTieflingTickets(10);
                } else {
                  addAstralShards(500);
                }
                sound.playSFX('coin');
              }}
              title={isTicketBanner ? 'Recargar +10 Tiquets Tiefling' : 'Recargar +500 Diamantes'}
              className="mat-emerald w-[24px] h-[24px] rounded-[5px] border-2 border-[#103824] text-white font-black text-sm leading-none flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#0A2416] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-transform"
            >
              +
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          5. BOTONES GEMELOS ESMERALDA CON FILIGRANA DORADA ("RETIRAR 1 / 10")
         ===================================================================== */}
      <div className="absolute inset-x-3.5 bottom-[82px] z-20 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={Boolean(activePull && !isPullComplete) || bannerCurrencyCount < currentBanner.costSingle}
          onClick={() => handleSummon(1)}
          className={`mat-emerald relative h-[46px] rounded-[6px] border-2 border-[#103824] shadow-[inset_0_2px_0_rgba(255,255,255,0.28),0_4px_0_#0A2416] flex flex-col items-center justify-center transition-transform ${
            bannerCurrencyCount >= currentBanner.costSingle && !(activePull && !isPullComplete)
              ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
              : 'opacity-50 grayscale cursor-not-allowed'
          }`}
        >
          <EmeraldButtonOrnament />
          <div className="relative z-10 flex items-center gap-1.5 leading-none">
            {isTicketBanner ? (
              <TieflingTicketIcon alt="" className="w-[18px] h-[18px] object-contain drop-shadow" />
            ) : (
              <img
                src="/assets/items/gema_del_recuerdo.webp"
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-4 h-4 object-contain drop-shadow"
              />
            )}
            <span className="font-serif text-[13.5px] font-black text-[#e4f9ff] tabular-nums drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)]">
              {currentBanner.costSingle}
            </span>
          </div>
          <span className="relative z-10 mt-0.5 text-[10.5px] font-extrabold italic text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] leading-none">
            Retirar 1 vez
          </span>
        </button>

        <button
          type="button"
          disabled={Boolean(activePull && !isPullComplete) || bannerCurrencyCount < currentBanner.costMulti}
          onClick={() => handleSummon(10)}
          className={`mat-emerald relative h-[46px] rounded-[6px] border-2 border-[#103824] shadow-[inset_0_2px_0_rgba(255,255,255,0.28),0_4px_0_#0A2416] flex flex-col items-center justify-center transition-transform ${
            bannerCurrencyCount >= currentBanner.costMulti && !(activePull && !isPullComplete)
              ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
              : 'opacity-50 grayscale cursor-not-allowed'
          }`}
        >
          <EmeraldButtonOrnament />
          <div className="relative z-10 flex items-center gap-1.5 leading-none">
            {isTicketBanner ? (
              <TieflingTicketIcon alt="" className="w-[18px] h-[18px] object-contain drop-shadow" />
            ) : (
              <img
                src="/assets/items/gema_del_recuerdo.webp"
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-4 h-4 object-contain drop-shadow"
              />
            )}
            <span className="font-serif text-[13.5px] font-black text-[#e4f9ff] tabular-nums drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)]">
              {currentBanner.costMulti}
            </span>
          </div>
          <span className="relative z-10 mt-0.5 text-[10.5px] font-extrabold italic text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] leading-none">
            Retirar 10 veces
          </span>
        </button>
      </div>

      {/* =====================================================================
          6. INDICADOR INFERIOR EN ROMBO (7DS)
         ===================================================================== */}
      <div className="absolute inset-x-0 bottom-[66px] z-20 flex items-center justify-center gap-2.5">
        {BANNERS.map((banner, idx) => {
          const isActive = idx === activeBannerIndex;
          return (
            <button
              key={banner.id}
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setActiveBannerIndex(idx);
              }}
              aria-label={banner.name}
              className={`w-[7px] h-[7px] rotate-45 transition-transform cursor-pointer ${
                isActive
                  ? 'bg-[#46c9ff] border border-white scale-125'
                  : 'bg-[#5c5f66]/80 border border-black/60 hover:bg-slate-400'
              }`}
            />
          );
        })}
      </div>

      {/* =====================================================================
          ESCENA DE INVOCACIÓN INSPIRADA EN FATE/GRAND ORDER:
          1) 'summoning': REPRODUCE LA ANIMACIÓN DE RETIRADA INDIVIDUAL PARA CADA HÉROE
          2) 'revealed': APARECE POR SEPARADO CON CÍRCULO MÁGICO, PORTRAIT DE HÉROES Y DESTELLO
          3) 'summary': BANDEJA FINAL CON LOS 10 PORTRAITS TRAS COMPLETAR O SALTAR
         ===================================================================== */}
      {activePull &&
        createPortal(
          <div
            key={`summon_stage_${revealKey}`}
            className="absolute inset-0 z-[70] bg-[#020a0c] overflow-hidden text-white select-none flex flex-col justify-between"
          >
            {/* FASE 1: ANIMACIÓN DE RETIRADA EN EL SANTUARIO — LUCES EXTERIORES SECUENCIALES + PORTAL INFERIOR */}
            {stepPhase === 'summoning' && currentEntry && (
              <SanctumSummonSequence
                key={`summon_step_${revealKey}_${currentIndex}`}
                rarity={currentEntryRarity}
                pullLabel={
                  activePull.entries.length > 1
                    ? `Invocación ${currentIndex + 1} / ${activePull.entries.length}`
                    : undefined
                }
                onComplete={triggerStepReveal}
                onSkip={() => handleSkipCurrentSummon()}
              />
            )}

            {/* FASE 2: APARICIÓN TEMÁTICA DEL SANTUARIO AL SALIR DEL PORTAL */}
            {stepPhase === 'revealed' && currentEntry && (() => {
              const entry = currentEntry;
              const rarity = currentEntryRarity;
              const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
              const titleName = entry.kind === 'hero' ? entry.hero.name : entry.weapon.name;
              const subtitleText =
                entry.kind === 'hero'
                  ? `${entry.hero.title} · ${entry.hero.heroClass} · ${entry.hero.attribute}`
                  : entry.weapon.category === 'food'
                    ? 'Consumible de Latentes'
                    : entry.weapon.equipType && entry.weapon.equipType !== 'weapon'
                      ? 'Reliquia de Latentes'
                      : 'Armamento de Latentes';
              const isNew = activePull.isNewFlags[currentIndex];
              const isLastOfMulti =
                activePull.entries.length > 1 && currentIndex === activePull.entries.length - 1;
              const dupBonus =
                rarity === 'UR' ? 50 : rarity === 'SSR' ? 25 : rarity === 'SR' ? 10 : 3;

              return (
                <motion.div
                  key={`reveal_step_${revealKey}_${currentIndex}`}
                  onClick={() => {
                    if (activePull.entries.length > 1) {
                      handleAdvanceReveal();
                    }
                  }}
                  initial={
                    !prefersReducedMotion && theme.isHighTier
                      ? { x: 0, y: 0, scale: 1.03 }
                      : undefined
                  }
                  animate={
                    !prefersReducedMotion && theme.isHighTier
                      ? {
                          x: [0, -8, 8, -6, 5, -2, 0, 0, -7, 7, -5, 4, -2, 0],
                          y: [0, 6, -6, 4, -4, 2, 0, 0, 5, -6, 4, -3, 1, 0],
                          scale: [1.03, 1, 1, 1.025, 1],
                        }
                      : undefined
                  }
                  transition={
                    !prefersReducedMotion && theme.isHighTier
                      ? {
                          duration: 1.5,
                          times: [0, 0.04, 0.08, 0.13, 0.18, 0.23, 0.28, 0.77, 0.8, 0.84, 0.88, 0.92, 0.96, 1],
                          ease: 'easeOut',
                        }
                      : undefined
                  }
                  className={`relative w-full h-full flex flex-col justify-between overflow-hidden bg-[#051b21] ${
                    activePull.entries.length > 1 ? 'cursor-pointer' : ''
                  }`}
                >
                  {/* Fondo pintado del santuario despertado luminoso y limpio */}
                  <motion.div
                    aria-hidden="true"
                    initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0.65, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: prefersReducedMotion ? 0.2 : 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                  >
                    <img
                      src={sanctumHeroRevealBgImg}
                      alt=""
                      referrerPolicy="no-referrer"
                      draggable={false}
                      style={{
                        filter: theme.isHighTier
                          ? 'brightness(1.18) contrast(1.08) saturate(1.16)'
                          : 'brightness(1.08) contrast(1.05) saturate(1.08)',
                      }}
                      className="w-full h-full object-cover object-center select-none"
                    />
                    <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#04151a]/75 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#031116]/90 via-[#04151a]/55 to-transparent" />
                  </motion.div>

                  {/* Haces de luz celestiales (God-Rays) para SSR y UR */}
                  {theme.isHighTier && !prefersReducedMotion && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 overflow-hidden mix-blend-screen"
                    >
                      {[
                        { left: '14%', rotate: 11, w: 68, delay: 0.04 },
                        { left: '36%', rotate: 5, w: 94, delay: 0.1 },
                        { left: '50%', rotate: 0, w: 120, delay: 0.02 },
                        { left: '66%', rotate: -6, w: 88, delay: 0.12 },
                        { left: '84%', rotate: -12, w: 64, delay: 0.08 },
                      ].map((ray, rIdx) => (
                        <motion.div
                          key={`reveal-godray-${rIdx}`}
                          initial={{ opacity: 0, scaleY: 0.45 }}
                          animate={{
                            opacity: [0, 0.52, 0.26, 0.68, 0.34],
                            scaleY: [0.45, 1.08, 0.96, 1.12, 1],
                          }}
                          transition={{
                            duration: 1.48,
                            delay: ray.delay,
                            times: [0, 0.22, 0.55, 0.82, 1],
                            ease: 'easeOut',
                          }}
                          style={{
                            left: ray.left,
                            width: ray.w,
                            transform: `translateX(-50%) rotate(${ray.rotate}deg)`,
                            transformOrigin: 'top center',
                            background:
                              rarity === 'UR'
                                ? rIdx % 2 === 0
                                  ? 'linear-gradient(180deg, rgba(255,244,214,0.68) 0%, rgba(249,115,22,0.46) 40%, rgba(225,29,72,0.28) 76%, transparent 100%)'
                                  : 'linear-gradient(180deg, rgba(255,244,214,0.65) 0%, rgba(225,29,72,0.44) 44%, rgba(251,191,36,0.24) 76%, transparent 100%)'
                                : rIdx % 2 === 0
                                  ? 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(103,232,249,0.44) 40%, rgba(244,114,182,0.28) 76%, transparent 100%)'
                                  : 'linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(192,132,252,0.44) 42%, rgba(253,230,138,0.25) 76%, transparent 100%)',
                          }}
                          className="absolute -top-12 h-[115%] blur-[7px]"
                        />
                      ))}
                    </div>
                  )}

                  {/* Shader WebGL GLSL limpio: pilar luminoso, rayos, relámpagos y motas */}
                  <SanctumShaderCanvas
                    mode="revealed"
                    rarity={rarity}
                    className="absolute inset-0 z-10 w-full h-full"
                  />

                  {/* Velo de entrada, pulso de clímax prismático/carmesí y triple onda expansiva para SSR/UR */}
                  {!prefersReducedMotion && (
                    <>
                      <motion.div
                        aria-hidden="true"
                        initial={{ opacity: theme.isHighTier ? 0.96 : 0.85 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: theme.isHighTier ? 0.5 : 0.42, ease: 'easeOut' }}
                        style={{
                          background: theme.isHighTier
                            ? rarity === 'UR'
                              ? 'radial-gradient(circle at 50% 46%, rgba(255,244,214,0.96) 0%, rgba(249,115,22,0.58) 38%, rgba(225,29,72,0.34) 64%, transparent 84%)'
                              : 'radial-gradient(circle at 50% 46%, rgba(255,255,255,0.98) 0%, rgba(103,232,249,0.54) 36%, rgba(244,114,182,0.34) 62%, transparent 84%)'
                            : 'radial-gradient(circle at 50% 46%, rgba(255,255,255,0.92) 0%, rgba(204,251,241,0.45) 42%, transparent 78%)',
                        }}
                        className="pointer-events-none absolute inset-0 z-30"
                      />
                      {theme.isHighTier && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.86, 0] }}
                          transition={{ duration: 0.46, delay: 1.15, ease: 'easeOut' }}
                          style={{
                            background:
                              rarity === 'UR'
                                ? 'radial-gradient(circle at 50% 43%, rgba(255,244,214,0.96) 0%, rgba(249,115,22,0.55) 40%, rgba(225,29,72,0.32) 66%, transparent 82%)'
                                : 'radial-gradient(circle at 50% 43%, rgba(255,255,255,0.96) 0%, rgba(244,114,182,0.48) 36%, rgba(56,189,248,0.34) 62%, transparent 82%)',
                          }}
                          className="pointer-events-none absolute inset-0 z-30 mix-blend-screen"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 z-30 animate-gacha-shockwave ${theme.shockBorder}`}
                      />
                      <motion.div
                        aria-hidden="true"
                        initial={{ opacity: 0, scale: 0.45 }}
                        animate={{
                          opacity: theme.isHighTier ? [0, 1, 0] : [0, 0.92, 0],
                          scale: theme.isHighTier ? [0.45, 2.2, 2.95] : [0.45, 1.85, 2.5],
                        }}
                        transition={{ duration: 0.62, delay: 1.16, ease: [0.16, 1, 0.3, 1] }}
                        className={`pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 z-30 ${theme.shockBorder}`}
                      />
                      {theme.isHighTier && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 0, scale: 0.35 }}
                          animate={{ opacity: [0, 0.88, 0], scale: [0.35, 1.9, 2.6] }}
                          transition={{ duration: 0.56, delay: 1.24, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border-2 border-white/90 z-30"
                        />
                      )}
                    </>
                  )}

                  {/* Cabecera con Invocación X / 10 + botón Omitir todo */}
                  <div className="relative z-20 flex items-start justify-between px-3.5 pt-3.5 gap-2">
                    <div className="pointer-events-none">
                      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-teal-100/95 drop-shadow">
                        {activePull.entries.length > 1
                          ? `Invocación ${currentIndex + 1} / ${activePull.entries.length}`
                          : currentBanner.name}
                      </p>
                      {activePull.entries.length > 1 && (
                        <div className="mt-1 flex items-center gap-1.5">
                          {activePull.entries.map((_, pipIdx) => (
                            <span
                              key={`pip_rev_${pipIdx}`}
                              className={`w-[6px] h-[6px] rotate-45 ${
                                pipIdx <= currentIndex
                                  ? 'bg-[#ffd454] border border-white'
                                  : 'bg-white/25 border border-white/30'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {activePull.entries.length > 1 && (
                      <button
                        type="button"
                        onClick={handleSkipAllToSummary}
                        className="relative z-30 h-8 px-2.5 rounded-lg mat-wood-oak border-2 border-[#E5A93B] text-[#F4E1C1] text-[10.5px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                      >
                        Omitir todo
                      </button>
                    )}
                  </div>

                  {/* Escenario central limpio del Santuario: única mandala exterior enmascarada + motas + retrato */}
                  <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-5">
                    {/* Mandala exterior nítida con centro hueco para no empañar el retrato */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px]"
                    >
                      <motion.img
                        src={sanctumMandalaRingImg}
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        initial={prefersReducedMotion ? { opacity: 0.56, scale: 1 } : { opacity: 0, scale: 0.55, rotate: -25 }}
                        animate={
                          prefersReducedMotion
                            ? { opacity: 0.56, scale: 1 }
                            : { opacity: [0, 0.72, 0.54], scale: [0.55, 1.03, 1], rotate: [0, 360] }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.2 }
                            : {
                                opacity: { duration: 0.65, ease: 'easeOut' },
                                scale: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
                                rotate: { duration: 32, repeat: Infinity, ease: 'linear' },
                              }
                        }
                        style={{
                          WebkitMaskImage:
                            'radial-gradient(circle, transparent 0%, transparent 42%, rgba(0,0,0,0.48) 56%, #000 72%)',
                          maskImage:
                            'radial-gradient(circle, transparent 0%, transparent 42%, rgba(0,0,0,0.48) 56%, #000 72%)',
                          filter:
                            rarity === 'UR'
                              ? 'drop-shadow(0 0 14px rgba(249, 115, 22, 0.72)) brightness(1.14)'
                              : rarity === 'SSR'
                                ? 'drop-shadow(0 0 14px rgba(244, 114, 182, 0.68)) drop-shadow(0 0 18px rgba(56, 189, 248, 0.62)) brightness(1.14)'
                                : 'drop-shadow(0 0 14px rgba(94, 234, 212, 0.68)) brightness(1.12)',
                        }}
                        className="w-full h-full object-contain select-none"
                      />
                    </div>

                    {/* Orbes espirituales en el perímetro (duplicados con brillo dorado en SSR/UR) */}
                    {(theme.isHighTier
                      ? [...SANCTUM_REVEAL_AMBIENT_ORBS, ...SANCTUM_REVEAL_HIGH_TIER_ORBS]
                      : SANCTUM_REVEAL_AMBIENT_ORBS
                    ).map((orb) => (
                      <div
                        key={`reveal-ambient-orb-${orb.id}`}
                        aria-hidden="true"
                        style={{
                          left: `${orb.leftPct}%`,
                          top: `${orb.topPct}%`,
                          width: orb.sizePx,
                          height: orb.sizePx,
                        }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                      >
                        <motion.img
                          src={rarity === 'UR' ? urRevealOrbSprite.src : sanctumSpiritOrbImg}
                          alt=""
                          referrerPolicy="no-referrer"
                          draggable={false}
                          initial={prefersReducedMotion ? { opacity: 0.6 } : { opacity: 0, scale: 0.4, y: 12 }}
                          animate={
                            prefersReducedMotion
                              ? { opacity: 0.6 }
                              : {
                                  opacity: theme.isHighTier ? [0, 0.94, 0.72, 0.9] : [0, 0.72, 0.52, 0.68],
                                  scale: theme.isHighTier ? [0.4, 1.2, 1.02, 1.14] : [0.4, 1.04, 0.94, 1],
                                  y: [12, orb.driftY, orb.driftY - 8, orb.driftY],
                                }
                          }
                          transition={{
                            duration: 3.4,
                            delay: orb.delay,
                            repeat: Infinity,
                            repeatType: 'reverse',
                            ease: 'easeInOut',
                          }}
                          style={{
                            filter:
                              rarity === 'UR'
                                ? urRevealOrbSprite.isRecolored
                                  ? 'drop-shadow(0 0 10px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 18px rgba(220, 38, 38, 0.82))'
                                  : 'brightness(0.72) sepia(1) saturate(8) hue-rotate(-24deg) drop-shadow(0 0 10px rgba(249, 115, 22, 0.92)) drop-shadow(0 0 18px rgba(220, 38, 38, 0.82))'
                                : theme.isHighTier
                                  ? 'drop-shadow(0 0 10px rgba(153, 246, 228, 0.9)) drop-shadow(0 0 18px rgba(45, 212, 191, 0.68)) brightness(1.24)'
                                  : 'drop-shadow(0 0 8px rgba(153, 246, 228, 0.75)) brightness(1.12)',
                          }}
                          className="w-full h-full object-contain select-none"
                        />
                      </div>
                    ))}

                    {/* Pilar ascendente suave según rareza (ampliado en SSR/UR) */}
                    <div
                      aria-hidden="true"
                      style={{ background: theme.beamGradient }}
                      className={`pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 ${
                        theme.isHighTier ? 'w-[240px] h-[560px] opacity-85' : 'w-[176px] h-[500px] opacity-65'
                      } blur-xl animate-gacha-beam-ascend`}
                    />

                    {/* Halo luminoso rotatorio detrás del retrato */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 ${
                        theme.isHighTier ? 'w-[285px] h-[285px]' : 'w-[230px] h-[230px]'
                      }`}
                    >
                      <div
                        style={{ background: theme.ringBackground }}
                        className={`w-full h-full rounded-full blur-xl ${
                          theme.isHighTier ? 'opacity-90 animate-gacha-aura-spin' : 'opacity-70'
                        }`}
                      />
                    </div>

                    <div className="relative flex flex-col items-center">
                      {/* Estado Nuevo / Duplicado / Asegurado */}
                      {entry.kind === 'hero' && (
                        <motion.div
                          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0.15 : 0.32, delay: prefersReducedMotion ? 0 : 1.12 }}
                          className="mb-2.5 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider"
                        >
                          {isNew ? (
                            <span className="text-[#ffd84d] drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                              ¡Nuevo Héroe!
                            </span>
                          ) : (
                            <span className="text-amber-200/95 tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                              Duplicado · +{dupBonus} Diamantes
                            </span>
                          )}
                          {isLastOfMulti && (
                            <>
                              <span aria-hidden="true" className="text-amber-200/50">·</span>
                              <span className="text-teal-200 drop-shadow-[0_1px_4px_rgba(0,0,0,1)]">
                                Héroe Asegurado
                              </span>
                            </>
                          )}
                        </motion.div>
                      )}

                      {/* Carta con giro 3D y barrido luminoso de abajo hacia arriba (héroes y armas) */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playSFX('click');
                          if (entry.kind === 'hero') {
                            setInspectingHero(entry.hero);
                          } else {
                            setInspectingWeapon(entry.weapon);
                          }
                        }}
                        style={{
                          filter: `drop-shadow(${theme.glowShadow})`,
                        }}
                        className="relative w-[172px] cursor-pointer hover:scale-[1.03] transition-transform"
                      >
                        <SanctumCardRevealStage
                          entry={entry}
                          rarity={rarity}
                          reducedMotion={Boolean(prefersReducedMotion)}
                        />
                      </div>

                      {/* Emblema de grado, nombre, divisor luminoso, título y cita */}
                      <motion.div
                        initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0.15 : 0.36, delay: prefersReducedMotion ? 0 : 1.16, ease: [0.16, 1, 0.3, 1] }}
                        className="mt-3.5 text-center space-y-1 max-w-[340px] flex flex-col items-center"
                      >
                        <div className="flex items-center justify-center gap-2">
                          <RarityGradeBadge rarity={entry.kind === 'weapon' ? 'WEAPON' : rarity} />
                          <h4 className="font-serif text-[26px] font-black leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">
                            {titleName}
                          </h4>
                        </div>
                        <div
                          aria-hidden="true"
                          className="w-40 h-[1px] my-1 bg-gradient-to-r from-transparent via-teal-200/75 to-transparent"
                        />
                        <p className="text-xs font-bold text-teal-100/95 drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                          {subtitleText}
                        </p>
                        {entry.kind === 'hero' && entry.hero.quote && (
                          <p className="text-[11px] italic text-amber-100/85 pt-0.5 leading-snug drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                            "{entry.hero.quote}"
                          </p>
                        )}
                        {entry.kind === 'weapon' && entry.weapon.description && (
                          <p className="text-[11px] text-amber-100/90 pt-0.5 leading-snug drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                            {entry.weapon.description}
                          </p>
                        )}
                      </motion.div>
                    </div>
                  </div>

                  {/* Controles inferiores de la revelación individual */}
                  <div className="relative z-30 px-4 pb-5 pt-2 flex flex-col gap-2">
                    {activePull.entries.length === 1 ? (
                      <>
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              if (entry.kind === 'hero') {
                                setInspectingHero(entry.hero);
                              } else {
                                setInspectingWeapon(entry.weapon);
                              }
                            }}
                            className="px-3 py-1 text-[11px] font-bold text-[#ffd978] hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                          >
                            Ver ficha de {titleName}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSFX('click');
                              setActivePull(null);
                              setStepPhase('summoning');
                              setCurrentIndex(0);
                            }}
                            className="h-[44px] rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-xs font-black uppercase tracking-wide text-[#F4E1C1] shadow-[0_3px_0_#160702] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                          >
                            Volver
                          </button>

                          {(() => {
                            const repeatCost = currentBanner.costSingle;
                            const canAfford = bannerCurrencyCount >= repeatCost;
                            return (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => handleSummon(1)}
                                className={`relative h-[44px] rounded-lg border-2 border-[#103824] mat-emerald text-xs font-black text-white shadow-[0_3px_0_#103824] flex flex-col items-center justify-center transition-all ${
                                  canAfford
                                    ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                                    : 'opacity-45 grayscale cursor-not-allowed'
                                }`}
                              >
                                <EmeraldButtonOrnament />
                                <span className="relative z-10 flex items-center gap-1 leading-none">
                                  {isTicketBanner ? (
                                    <TieflingTicketIcon alt="" className="w-4 h-4 object-contain" />
                                  ) : (
                                    <img
                                      src="/assets/items/gema_del_recuerdo.webp"
                                      alt=""
                                      referrerPolicy="no-referrer"
                                      draggable={false}
                                      className="w-3.5 h-3.5 object-contain"
                                    />
                                  )}
                                  <span className="tabular-nums">{repeatCost}</span>
                                </span>
                                <span className="relative z-10 text-[10px] font-extrabold italic leading-none mt-0.5">
                                  Retirar 1 vez
                                </span>
                              </button>
                            );
                          })()}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playSFX('click');
                            if (entry.kind === 'hero') {
                              setInspectingHero(entry.hero);
                            } else {
                              setInspectingWeapon(entry.weapon);
                            }
                          }}
                          className="h-[44px] px-4 rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-xs font-black uppercase tracking-wide text-[#F4E1C1] shadow-[0_3px_0_#160702] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all shrink-0"
                        >
                          Ver ficha
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvanceReveal();
                          }}
                          className="relative flex-1 h-[44px] rounded-lg border-2 border-[#103824] mat-emerald text-xs font-black uppercase tracking-wide text-white shadow-[0_3px_0_#103824] flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                        >
                          <EmeraldButtonOrnament />
                          <span className="relative z-10 tabular-nums">
                            {currentIndex < activePull.entries.length - 1
                              ? `Siguiente (${currentIndex + 2}/${activePull.entries.length})`
                              : 'Ver resumen'}
                          </span>
                          <ChevronRight className="relative z-10 w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })()}

            {/* FASE 3: RESUMEN FINAL DE LA MULTI-TIRADA (10 PORTRAITS DEL MENÚ HÉROES) */}
            {stepPhase === 'summary' && (
              <div className="relative w-full h-full flex flex-col justify-between bg-[#020a0d] overflow-hidden">
                {/* Fondo atmosférico del santuario despertado */}
                <img
                  src={sanctumHeroRevealBgImg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-40 select-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020a0d]/85 via-[#031216]/55 to-[#02090c]/92"
                />

                {/* Cabecera resumen */}
                <div className="relative z-20 pt-4 px-4 text-center space-y-0.5 pointer-events-none">
                  <p className="text-[10.5px] font-bold tracking-[0.22em] uppercase text-sky-100/90 drop-shadow">
                    {currentBanner.name}
                  </p>
                  <h3 className="font-serif text-[22px] font-black tracking-wide bg-gradient-to-b from-[#fff8dc] via-[#ffd978] to-[#d98a1c] bg-clip-text text-transparent drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)]">
                    10 Destinos Invocados
                  </h3>
                  {activePull.duplicates > 0 && (
                    <p className="text-[11px] font-bold text-amber-200 tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,1)]">
                      {activePull.duplicates} duplicados · +{activePull.bonusCoins} Diamantes
                    </p>
                  )}
                </div>

                {/* Bandeja 3 - 4 - 3 con los portraits exactos de la pestaña Héroes */}
                <div className="relative z-20 flex-1 flex flex-col justify-center px-3 py-2 gap-3.5">
                  {[
                    { items: activePull.entries.slice(0, 3), startIndex: 0, colsClass: 'grid-cols-3 px-6 gap-3' },
                    { items: activePull.entries.slice(3, 7), startIndex: 3, colsClass: 'grid-cols-4 gap-2.5' },
                    { items: activePull.entries.slice(7, 10), startIndex: 7, colsClass: 'grid-cols-3 px-6 gap-3' },
                  ].map((row, rowIdx) => (
                    <div key={`tray_row_${rowIdx}`} className={`grid ${row.colsClass} items-start`}>
                      {row.items.map((entry, localIdx) => {
                        const idx = row.startIndex + localIdx;
                        const isLast = idx === activePull.entries.length - 1;
                        const isNew = activePull.isNewFlags[idx];
                        const rarity = entry.kind === 'hero' ? entry.hero.rarity : entry.weapon.rarity;
                        const theme = LIGHT_MASK_THEME[rarity] ?? LIGHT_MASK_THEME.R;
                        const titleName = entry.kind === 'hero' ? entry.hero.name : entry.weapon.name;

                        return (
                          <div
                            key={`tray_slot_${idx}`}
                            onClick={() => {
                              sound.playSFX('click');
                              if (entry.kind === 'hero') {
                                setInspectingHero(entry.hero);
                              } else {
                                setInspectingWeapon(entry.weapon);
                              }
                            }}
                            className="relative flex flex-col items-center animate-gacha-fgo-spotlight cursor-pointer hover:scale-[1.07] transition-transform"
                            style={{ animationDelay: `${idx * 45}ms` }}
                          >
                            {theme.isHighTier && (
                              <div
                                aria-hidden="true"
                                style={{ background: theme.ringBackground }}
                                className="pointer-events-none absolute -inset-2 rounded-xl opacity-55 blur-md animate-gacha-aura-spin"
                              />
                            )}

                            <div className="relative z-10 w-full">
                              <HeroMenuIconCard
                                entry={entry}
                                size="tray"
                                isGuaranteed={isLast}
                                isNew={isNew}
                                delayMs={idx * 45}
                                playRevealMask
                              />
                            </div>

                            <p className="relative z-20 mt-1.5 w-full text-center text-[9.5px] font-extrabold text-white truncate drop-shadow-[0_1.5px_3px_rgba(0,0,0,1)]">
                              {titleName}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Barra inferior resumen */}
                <div className="relative z-30 px-4 pb-5 pt-2 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-100/90 px-1 drop-shadow">
                    <span>Toca un héroe para ver su ficha</span>
                    <button
                      type="button"
                      onClick={() =>
                        openItemSource({
                          id: isTicketBanner ? 'currency_tiefling_tickets' : 'currency_astral_shards',
                          name: isTicketBanner ? 'Tiquet Tiefling' : 'Cristales del Recuerdo',
                          categoryHint: isTicketBanner ? 'ticket' : 'currency',
                          onNavigate: () => {
                            setActivePull(null);
                            setStepPhase('summoning');
                            setCurrentIndex(0);
                          },
                        })
                      }
                      title="Pulsa para ver dónde conseguir más"
                      className="flex items-center gap-1 tabular-nums text-white font-black px-1.5 py-0.5 rounded hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
                    >
                      {isTicketBanner ? (
                        <TieflingTicketIcon alt="Tiquets Tiefling" className="w-[18px] h-[18px] object-contain" />
                      ) : (
                        <img
                          src="/assets/items/gema_del_recuerdo.webp"
                          alt="Cristales del Recuerdo"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-4 h-4 object-contain"
                        />
                      )}
                      {bannerCurrencyCount.toLocaleString()}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setActivePull(null);
                        setStepPhase('summoning');
                        setCurrentIndex(0);
                      }}
                      className="h-[44px] rounded-lg border-2 border-[#E5A93B] mat-wood-oak text-xs font-black uppercase tracking-wide text-[#F4E1C1] shadow-[0_3px_0_#160702] cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                    >
                      Volver
                    </button>

                    {(() => {
                      const repeatCost = currentBanner.costMulti;
                      const canAfford = bannerCurrencyCount >= repeatCost;
                      return (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleSummon(10)}
                          className={`relative h-[44px] rounded-lg border-2 border-[#103824] mat-emerald text-xs font-black text-white shadow-[0_3px_0_#103824] flex flex-col items-center justify-center transition-all ${
                            canAfford
                              ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                              : 'opacity-45 grayscale cursor-not-allowed'
                          }`}
                        >
                          <EmeraldButtonOrnament />
                          <span className="relative z-10 flex items-center gap-1 leading-none">
                            {isTicketBanner ? (
                              <TieflingTicketIcon alt="" className="w-4 h-4 object-contain" />
                            ) : (
                              <img
                                src="/assets/items/gema_del_recuerdo.webp"
                                alt=""
                                referrerPolicy="no-referrer"
                                draggable={false}
                                className="w-3.5 h-3.5 object-contain"
                              />
                            )}
                            <span className="tabular-nums">{repeatCost}</span>
                          </span>
                          <span className="relative z-10 text-[10px] font-extrabold italic leading-none mt-0.5">
                            Retirar 10 veces
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>,
          document.getElementById('game-canvas') || document.body
        )}

      {/* =====================================================================
          MODAL PROBABILIDADES ESTILO PERGAMINO 7DS
         ===================================================================== */}
      {showRatesModal &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setShowRatesModal(false);
              }
            }}
            className="absolute inset-0 z-[75] flex items-center justify-center bg-[#140A05]/80 px-1.5 py-6 select-none"
          >
            {/* Pergamino enrollado con textura y color del menú Héroes */}
            <div className="relative w-full max-w-[402px] h-full max-h-[605px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
              <img
                src="/assets/ui/rates_parchment_scroll.webp"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
              />

              {/* Contenido contenido estrictamente dentro del área plana del pergamino */}
              <div className="absolute inset-x-[9.2%] top-[12.6%] bottom-[12.2%] flex flex-col">
                {/* Cabecera: Título + floritura + descripción */}
                <div className="pt-1.5 pb-2 px-2 text-center shrink-0">
                  <h3 className="text-[19px] font-black tracking-tight text-[#4d2208] leading-none drop-shadow-[0_1px_0_rgba(255,244,218,0.45)]">
                    Probabilidades
                  </h3>

                  {/* Ornamento fino central */}
                  <div className="my-1.5 flex items-center justify-center">
                    <svg viewBox="0 0 120 10" className="w-28 h-2.5 text-[#8a6133]" fill="currentColor">
                      <path d="M8 5h38l4-3 4 3h12l4-3 4 3h38v1H74l-4 3-4-3H54l-4 3-4-3H8V5z" opacity="0.72" />
                      <circle cx="60" cy="5" r="2.2" />
                    </svg>
                  </div>

                  <p className="text-[10.5px] font-extrabold text-[#2f1606] leading-[1.3] max-w-[295px] mx-auto">
                    A continuación se muestra una lista de los héroes que puedes adquirir y sus probabilidades
                  </p>
                </div>

                {/* Lista central con scroll oculto */}
                <div className="flex-1 min-h-0 overflow-y-auto px-1 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {bannerRateSections.map((section) => (
                    <div key={section.key} className="mb-3 last:mb-1">
                      {/* Cabecera de grado: Emblema + Grado inicial SSR + % total rojo */}
                      <div className="flex items-center justify-between py-1.5 px-0.5 border-b border-[#987240]/75">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <RarityGradeBadge rarity={section.badge} />
                          <span className="text-[13.5px] font-black tracking-tight text-[#4d2208] truncate">
                            {section.title}
                          </span>
                        </div>
                        <span className="text-[13.5px] font-black text-[#8a1a0d] tabular-nums shrink-0 pl-2">
                          {Number(section.totalPct.toFixed(2))}%
                        </span>
                      </div>

                      {/* Filas individuales de héroes / armas */}
                      <div>
                        {section.rows.map((row, idx) => {
                          const isHero = row.entry.kind === 'hero';
                          const hero = isHero && row.entry.kind === 'hero' ? row.entry.hero : null;
                          const weapon = !isHero && row.entry.kind === 'weapon' ? row.entry.weapon : null;
                          return (
                            <div
                              key={`${section.key}_${idx}`}
                              onClick={() => {
                                sound.playSFX('click');
                                setSkillModalState(null);
                                if (hero) {
                                  setInspectingHero(hero);
                                } else if (weapon) {
                                  setInspectingWeapon(weapon);
                                }
                              }}
                              className="flex items-center justify-between gap-2 py-2 border-b border-[#a98452]/55 last:border-b-0 cursor-pointer hover:bg-[#b58a4f]/20 active:bg-[#a67b40]/30 transition-colors rounded-[3px] px-1 -mx-1"
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <div className="w-[44px] h-[44px] shrink-0">
                                  <HeroMenuIconCard entry={row.entry} size="tray" />
                                </div>
                                <span className="text-[11px] font-extrabold text-[#2b1405] leading-[1.24] line-clamp-2">
                                  {row.label}
                                </span>
                              </div>

                              <span className="text-[10.5px] font-black text-[#126120] tabular-nums shrink-0">
                                {row.pct.toFixed(7)}%
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pie fijo sobre el grabado floral inferior del pergamino */}
                <div className="shrink-0 pt-1.5 pb-1 px-1 flex flex-col items-center border-t border-[#9c7645]/60">
                  <p className="text-center text-[9.5px] font-extrabold text-[#2f1606] leading-[1.28] mb-2 max-w-[318px]">
                    &lt;Las tasas mostradas se redondean hasta 7 decimales. La tasa final puede no ser del 100 %.&gt;
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setShowRatesModal(false);
                    }}
                    className="relative z-10 w-[176px] h-[38px] rounded-lg border-2 border-[#103824] mat-emerald shadow-[0_3px_0_#103824] flex items-center justify-center cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                  >
                    <EmeraldButtonOrnament />
                    <span className="relative z-10 text-[13.5px] font-black tracking-wide text-white">
                      Aceptar
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.getElementById('game-canvas') || document.body
        )}

      {/* =====================================================================
          MODAL VISTA PREVIA DE HÉROE ESTILO PERGAMINO 7DS
         ===================================================================== */}
      {inspectingHero &&
        createPortal(
          (() => {
            const heroVisual = getHeroPortraitVisual(inspectingHero);
            const previewMeta = HERO_PREVIEW_META[inspectingHero.id];
            const passiveSpec = getHeroPassive(inspectingHero);
            const baseRace = passiveSpec.race || previewMeta?.race || inspectingHero.heroClass;
            const raceLabel = passiveSpec.origin
              ? `${baseRace} · ${passiveSpec.origin} · ${passiveSpec.group}`
              : baseRace;
            const modalSkillEntries = getHeroSkillsForModal({
              id: inspectingHero.id,
              name: inspectingHero.name,
              portrait: heroVisual.portrait,
              heroClass: inspectingHero.heroClass,
              skills: inspectingHero.skills,
            });
            const exclusiveInfo = {
              name: passiveSpec.name,
              description: passiveSpec.shortSummary,
            };
            const closeHeroPreview = () => {
              sound.playSFX('click');
              setSkillModalState(null);
              setPassiveModalHero(null);
              setInspectingHero(null);
            };

            return (
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeHeroPreview();
                }}
                className="absolute inset-0 z-[80] flex items-center justify-center bg-[#140A05]/80 px-2.5 py-6 select-none"
              >
                <div className="relative w-full max-w-[392px] h-[min(78%,515px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
                  <img
                    src="/assets/ui/rates_parchment_scroll.webp"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                  />

                  {/* Sello de lacre rojo X en esquina superior derecha */}
                  <button
                    type="button"
                    onClick={closeHeroPreview}
                    aria-label="Cerrar vista previa"
                    className="absolute top-[12.6%] right-[8.2%] z-20 w-9 h-9 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
                  >
                    <img
                      src="/assets/ui/sello_cerrar.webp"
                      alt="Cerrar"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                    />
                  </button>

                  {/* Contenido contenido dentro del área plana del pergamino */}
                  <div className="absolute inset-x-[9.4%] top-[13.2%] bottom-[13.2%] flex flex-col justify-between">
                    {/* Bloque superior: retrato + [título] + nombre + raza */}
                    <div className="flex flex-col items-center text-center pt-0.5 shrink-0">
                      <div className="w-[66px] h-[66px]">
                        <HeroMenuIconCard entry={{ kind: 'hero', hero: inspectingHero }} size="tray" />
                      </div>

                      <p className="mt-1.5 text-[11.5px] font-extrabold text-[#6d3b14] leading-tight">
                        [{inspectingHero.title}]
                      </p>
                      <h3 className="text-[17px] font-black tracking-tight text-[#3e1a05] leading-tight">
                        {inspectingHero.name}
                      </h3>

                      <div className="mt-1 flex items-center justify-center gap-1 text-[11.5px] font-extrabold text-[#4d2208]">
                        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 text-[#4d2208]" fill="currentColor">
                          <path d="M10 1.5L13.2 6.8L18.5 10L13.2 13.2L10 18.5L6.8 13.2L1.5 10L6.8 6.8L10 1.5ZM10 6.2A3.8 3.8 0 1 0 10 13.8A3.8 3.8 0 1 0 10 6.2Z" />
                        </svg>
                        <span>{raceLabel}</span>
                      </div>
                    </div>

                    {/* Bloque central: línea + descripción narrativa + floritura */}
                    <div className="my-1.5 pt-2 border-t border-[#a98452]/75 flex-1 min-h-0 flex flex-col justify-center">
                      <p className="text-[11px] font-bold text-[#2b1405] leading-[1.38] text-left line-clamp-4">
                        {inspectingHero.bio}
                      </p>

                      <div className="mt-2 flex items-center justify-center">
                        <svg viewBox="0 0 120 10" className="w-28 h-2.5 text-[#8a6133]" fill="currentColor">
                          <path d="M8 5h38l4-3 4 3h12l4-3 4 3h38v1H74l-4 3-4-3H54l-4 3-4-3H8V5z" opacity="0.72" />
                          <circle cx="60" cy="5" r="2.2" />
                        </svg>
                      </div>
                    </div>

                    {/* Bloque inferior: Habilidades (todas las habilidades + definitiva) + Habilidad exclusiva */}
                    <div className="relative shrink-0 grid grid-cols-[1fr_auto] items-start gap-2 pb-1">
                      <div className="min-w-0">
                        <h4 className="text-[12px] font-black text-[#4d2208] leading-none mb-1.5">
                          Habilidades
                        </h4>
                        <div className="flex items-end gap-1">
                          {modalSkillEntries.map((entry, sIdx) => {
                            const isUlt = entry.isUltimate;
                            const cardSrc =
                              entry.tiers[0]?.image ||
                              previewMeta?.skillCards[sIdx];
                            return (
                              <button
                                key={`${inspectingHero.id}_card_${entry.id}_${sIdx}`}
                                type="button"
                                onClick={() => {
                                  sound.playSFX('click');
                                  setSkillModalState({
                                    hero: inspectingHero,
                                    skillIndex: sIdx,
                                    skillId: entry.id,
                                    isUltimate: isUlt,
                                  });
                                }}
                                aria-label={`Ver información de ${isUlt ? 'Movimiento definitivo' : entry.baseName}`}
                                title={isUlt ? `Movimiento definitivo: ${entry.baseName}` : entry.baseName}
                                className={`${
                                  isUlt
                                    ? 'w-[46px] h-[66px]'
                                    : modalSkillEntries.length >= 4
                                      ? 'w-[42px] h-[61px]'
                                      : 'w-[49px] h-[70px]'
                                } shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform flex items-center justify-center`}
                              >
                                {cardSrc ? (
                                  <img
                                    src={cardSrc}
                                    alt={entry.baseName}
                                    referrerPolicy="no-referrer"
                                    draggable={false}
                                    className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                                  />
                                ) : (
                                  <div
                                    className={`w-full h-full rounded-[6px] border-2 ${
                                      isUlt
                                        ? 'border-[#E5A93B] bg-[#3C1E5E]'
                                        : 'border-[#B45309] bg-[#36190A]'
                                    } p-1 flex flex-col items-center justify-between shadow-[0_2px_0_#160702]`}
                                  >
                                    <div className="w-full flex-1 rounded-[3px] overflow-hidden border border-white/20 bg-black/40">
                                      <img
                                        src={heroVisual.portrait}
                                        alt={entry.baseName}
                                        referrerPolicy="no-referrer"
                                        draggable={false}
                                        className="w-full h-full object-cover object-top"
                                      />
                                    </div>
                                    <span className="text-[7px] font-black text-[#fde047] leading-none pt-0.5">
                                      {isUlt ? 'ULT' : '★'}
                                    </span>
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-col items-center">
                        <h4 className="text-[11px] font-black text-[#4d2208] leading-[1.15] text-center mb-1">
                          Habilidad
                          <br />
                          exclusiva
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setSkillModalState(null);
                            setPassiveModalHero(inspectingHero);
                          }}
                          aria-label={`Abrir habilidad exclusiva de ${inspectingHero.name}`}
                          title={`Ver habilidad exclusiva: ${exclusiveInfo.name}`}
                          className="relative w-[68px] h-[74px] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                        >
                          <div
                            style={{
                              clipPath: 'polygon(50% 8%, 92% 28%, 92% 72%, 50% 92%, 8% 72%, 8% 28%)',
                            }}
                            className="absolute inset-[13%] bg-[#1a0e06] overflow-hidden"
                          >
                            <img
                              src={heroVisual.portrait}
                              alt={exclusiveInfo.name}
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <img
                            src="/assets/ui/exclusive_skill_frame.webp"
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="relative z-10 w-full h-full object-contain pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.getElementById('game-canvas') || document.body
        )}

      {/* =====================================================================
          MODAL VISTA PREVIA DE RELIQUIA / OBJETO ESTILO PERGAMINO 7DS
         ===================================================================== */}
      {inspectingWeapon &&
        createPortal(
          (() => {
            const w = inspectingWeapon;
            const slotLabelMap: Record<string, string> = {
              weapon: 'Armamento · Arma',
              armor: 'Reliquia · Armadura',
              helmet: 'Reliquia · Yelmo',
              ring: 'Reliquia · Anillo',
              accessory: 'Reliquia · Accesorio',
            };
            const typeLabel =
              w.category === 'food'
                ? 'Consumible · Banquete'
                : (w.equipType && slotLabelMap[w.equipType]) || 'Reliquia de Latentes';
            const usageSummary =
              w.category === 'food'
                ? 'Consumible dual: úsalo en combate desde la mochila o en el inventario.'
                : 'Pieza equipable: equípala en tus héroes desde la pestaña Equipo y mejórala con oro.';
            const ratePct = getLatentesWeaponBannerShare(w) * 100;
            const closeWeaponPreview = () => {
              sound.playSFX('click');
              setInspectingWeapon(null);
            };

            return (
              <div
                onClick={(e) => {
                  if (e.target === e.currentTarget) closeWeaponPreview();
                }}
                className="absolute inset-0 z-[82] flex items-center justify-center bg-[#140A05]/80 px-2.5 py-6 select-none"
              >
                <div className="relative w-full max-w-[392px] h-[min(78%,515px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
                  <img
                    src="/assets/ui/rates_parchment_scroll.webp"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                  />

                  {/* Sello de lacre rojo X en esquina superior derecha */}
                  <button
                    type="button"
                    onClick={closeWeaponPreview}
                    aria-label="Cerrar vista previa del objeto"
                    className="absolute top-[12.6%] right-[8.2%] z-20 w-9 h-9 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
                  >
                    <img
                      src="/assets/ui/sello_cerrar.webp"
                      alt="Cerrar"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                    />
                  </button>

                  {/* Contenido contenido dentro del área plana del pergamino */}
                  <div className="absolute inset-x-[9.4%] top-[13.2%] bottom-[13.2%] flex flex-col justify-between">
                    {/* Bloque superior: icono con marco + categoría + nombre + rareza */}
                    <div className="flex flex-col items-center text-center pt-0.5 shrink-0">
                      <div className="w-[68px] h-[68px]">
                        <HeroMenuIconCard entry={{ kind: 'weapon', weapon: w }} size="tray" />
                      </div>

                      <div className="mt-1.5 flex items-center justify-center gap-1.5">
                        <RarityGradeBadge rarity={w.rarity} />
                        <p className="text-[11.5px] font-extrabold text-[#6d3b14] leading-tight">
                          [{typeLabel}]
                        </p>
                      </div>
                      <h3 className="mt-0.5 text-[17px] font-black tracking-tight text-[#3e1a05] leading-tight">
                        {w.name}
                      </h3>

                      <div className="mt-1 flex items-center justify-center gap-1 text-[10.5px] font-extrabold text-[#4d2208]">
                        <svg viewBox="0 0 20 20" className="w-3 h-3 text-[#4d2208] shrink-0" fill="currentColor">
                          <path d="M10 1.5L13.2 6.8L18.5 10L13.2 13.2L10 18.5L6.8 13.2L1.5 10L6.8 6.8L10 1.5ZM10 6.2A3.8 3.8 0 1 0 10 13.8A3.8 3.8 0 1 0 10 6.2Z" />
                        </svg>
                        <span>Probabilidad: {ratePct.toFixed(7)}%</span>
                      </div>
                    </div>

                    {/* Bloque central: atributos / bonos + descripción completa */}
                    <div className="my-1.5 pt-2 border-t border-[#a98452]/75 flex-1 min-h-0 flex flex-col justify-center gap-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {(w.stats || w.category === 'food') && (
                        <div className="w-full px-2.5 py-1.5 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_1px_0_#592D15] flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                          {typeof w.stats?.attack === 'number' && w.stats.attack > 0 && (
                            <span className="text-[10.5px] font-mono tabular-nums font-black text-[#FCA5A5]">
                              ATQ +{w.stats.attack}
                            </span>
                          )}
                          {typeof w.stats?.defense === 'number' && w.stats.defense > 0 && (
                            <span className="text-[10.5px] font-mono tabular-nums font-black text-[#93C5FD]">
                              DEF +{w.stats.defense}
                            </span>
                          )}
                          {typeof w.stats?.hp === 'number' && w.stats.hp > 0 && (
                            <span className="text-[10.5px] font-mono tabular-nums font-black text-[#86EFAC]">
                              PV +{w.stats.hp}
                            </span>
                          )}
                          {typeof w.stats?.speed === 'number' && w.stats.speed > 0 && (
                            <span className="text-[10.5px] font-mono tabular-nums font-black text-[#FDBA74]">
                              ENE +{w.stats.speed}
                            </span>
                          )}
                          {typeof w.stats?.critRate === 'number' && w.stats.critRate > 0 && (
                            <span className="text-[10.5px] font-mono tabular-nums font-black text-[#F9A8D4]">
                              CRIT +{Math.round(w.stats.critRate * 100)}%
                            </span>
                          )}
                          {w.category === 'food' && (
                            <>
                              <span className="text-[10.5px] font-mono tabular-nums font-black text-[#86EFAC]">
                                CURA 100% PV
                              </span>
                              <span className="text-[10.5px] font-mono tabular-nums font-black text-[#FDE047]">
                                PURIFICA
                              </span>
                              {w.effectValue && (
                                <span className="text-[10.5px] font-mono tabular-nums font-black text-[#93C5FD]">
                                  +{w.effectValue} EXP
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )}

                      <div className="rounded-[8px] border border-[#b48b53]/70 bg-[#e6c997]/70 px-3 py-2 shadow-[inset_0_1px_2px_rgba(62,26,5,0.12)]">
                        <p className="text-[11px] font-extrabold text-[#4d2208] mb-0.5 leading-none">
                          Efecto y pasiva
                        </p>
                        <p className="text-[11px] font-bold text-[#2b1405] leading-[1.38] text-left">
                          {w.description || 'Objeto raro obtenido en el Banner de Latentes.'}
                        </p>
                      </div>

                      <div className="flex items-center justify-center">
                        <svg viewBox="0 0 120 10" className="w-28 h-2.5 text-[#8a6133]" fill="currentColor">
                          <path d="M8 5h38l4-3 4 3h12l4-3 4 3h38v1H74l-4 3-4-3H54l-4 3-4-3H8V5z" opacity="0.72" />
                          <circle cx="60" cy="5" r="2.2" />
                        </svg>
                      </div>
                    </div>

                    {/* Bloque inferior: cómo se usa + botón Aceptar */}
                    <div className="shrink-0 flex flex-col items-center gap-2 pb-1">
                      <p className="text-center text-[10px] font-extrabold text-[#3f1d08] leading-[1.3] max-w-[290px]">
                        {usageSummary}
                      </p>
                      <button
                        type="button"
                        onClick={closeWeaponPreview}
                        className="relative z-10 w-[176px] h-[38px] rounded-lg border-2 border-[#103824] mat-emerald shadow-[0_3px_0_#103824] flex items-center justify-center cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                      >
                        <EmeraldButtonOrnament />
                        <span className="relative z-10 text-[13.5px] font-black tracking-wide text-white">
                          Aceptar
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.getElementById('game-canvas') || document.body
        )}

      {passiveModalHero && (
        <ExclusivePassiveModal
          hero={{
            id: passiveModalHero.id,
            name: passiveModalHero.name,
            portrait: getHeroPortraitVisual(passiveModalHero).portrait,
            heroClass: passiveModalHero.heroClass,
            attribute: passiveModalHero.attribute,
            alliance: passiveModalHero.alliance,
          }}
          onClose={() => setPassiveModalHero(null)}
        />
      )}

      {skillModalState && (
        <SkillInfoModal
          hero={{
            id: skillModalState.hero.id,
            name: skillModalState.hero.name,
            portrait: getHeroPortraitVisual(skillModalState.hero).portrait,
            heroClass: skillModalState.hero.heroClass,
            skills: skillModalState.hero.skills,
          }}
          initialSkillIndex={skillModalState.skillIndex}
          initialSkillId={skillModalState.skillId}
          initialIsUltimate={skillModalState.isUltimate}
          onClose={() => setSkillModalState(null)}
        />
      )}
    </div>
  );
};
