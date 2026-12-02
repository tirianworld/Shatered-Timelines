import React from 'react';
import {
  FgoNoblePhantasmConfig,
  FgoNpCardType,
  isFgoHeroLevitating,
} from '../data/fgoNoblePhantasms';
import { FgoVfxShaderCanvas } from './FgoVfxShaderCanvas';
import { FgoAaaVfxCanvas } from './FgoAaaVfxCanvas';
import { PerseoTundraIcebergCinematic } from './PerseoTundraIcebergCinematic';
import { PrometeoCharredVillageCinematic } from './PrometeoCharredVillageCinematic';
import { MagorditoAbyssRiftCinematic } from './MagorditoAbyssRiftCinematic';
import { KaironEdoSakuraCinematic } from './KaironEdoSakuraCinematic';
import { ArlemFertonIllusionCinematic } from './ArlemFertonIllusionCinematic';
import { PepeLouxEreborGoldCinematic } from './PepeLouxEreborGoldCinematic';
import { EdacornEmeraldDragonCinematic } from './EdacornEmeraldDragonCinematic';
import { RagnavaldrHorseKickCinematic } from './RagnavaldrHorseKickCinematic';
import { ChispoCathedralJudgmentCinematic } from './ChispoCathedralJudgmentCinematic';
import { RoxanneNocturneOperaCinematic } from './RoxanneNocturneOperaCinematic';
import { RaxxarHexbladeArenaCinematic } from './RaxxarHexbladeArenaCinematic';
import { BarledFrontierSymphonyCinematic } from './BarledFrontierSymphonyCinematic';
import { MongraalDwarvenColosseumCinematic } from './MongraalDwarvenColosseumCinematic';
import { StariaxAbyssExecutionCinematic } from './StariaxAbyssExecutionCinematic';
import { MidasGoldenSoulCinematic } from './MidasGoldenSoulCinematic';
import { SmurphDracoStormCinematic } from './SmurphDracoStormCinematic';
import { GiovaniShadowFeathersCinematic } from './GiovaniShadowFeathersCinematic';
import { HeroRosterBespokeCinematic } from './HeroRosterBespokeCinematic';
import { HERO_BESPOKE_CINEMATICS } from '../data/heroBespokeCinematics';
import vfxSlashPng from '../assets/images/fgo_vfx_slash.webp';

export type FgoCinematicPhase =
  | 'none'
  | 'cutin'
  | 'truename'
  | 'smashcut'
  | 'barrage'
  | 'climax'
  | 'total';

interface FgoNoblePhantasmOverlayProps {
  active: boolean;
  phase: FgoCinematicPhase;
  config: FgoNoblePhantasmConfig;
  heroArtUrl: string;
  ultimateLevel: number;
  hitCount: number;
  totalHits: number;
  damageTally: number;
  finalTotalDamage: number;
  lastHitDamage: number;
  isOverkill: boolean;
  targetEnemySpriteUrl?: string;
  targetEnemyName?: string;
  isEnemyNp?: boolean;
  enemyNpTitle?: string;
  enemyNpSubtitle?: string;
  enemyNpChant?: string;
  enemyArtUrl?: string;
  isSupportUlt?: boolean;
  shieldAmount?: number;
  cleansedDebuffs?: number;
}

const CARD_TYPE_META: Record<
  FgoNpCardType,
  { label: string; color: string; glow: string }
> = {
  BUSTER: {
    label: 'BUSTER',
    color: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.85)',
  },
  ARTS: {
    label: 'ARTS',
    color: '#3b82f6',
    glow: 'rgba(59, 130, 246, 0.85)',
  },
  QUICK: {
    label: 'QUICK',
    color: '#10b981',
    glow: 'rgba(16, 185, 129, 0.85)',
  },
};

interface CutinStageProps {
  config: FgoNoblePhantasmConfig;
  displayArt: string;
  displayName: string;
  displayEpithet: string;
  cardMeta: { label: string; color: string; glow: string };
}

/**
 * 6 distinct FGO anime Cut-In framings so every hero archetype introduces
 * their Noble Phantasm with its own silhouette, geometry, and magic hue.
 */
const CutinStage: React.FC<CutinStageProps> = ({
  config,
  displayArt,
  displayName,
  displayEpithet,
  cardMeta,
}) => {
  const { palette, cutinStyle } = config;
  const heroPortraitFilter = `drop-shadow(0 0 18px ${palette.primary}) drop-shadow(0 0 6px ${palette.deep}) contrast(1.08) saturate(1.16)`;

  // 1. VERTICAL PILLAR — Divine / Solar / Celestial Judgment column splitting the screen
  if (cutinStyle === 'vertical_pillar') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <div
          className="relative w-[244px] h-[108%] overflow-hidden flex flex-col items-center justify-center fgo-cutin-vertical"
          style={{
            background: `linear-gradient(180deg, ${palette.bgTop}f2 0%, ${palette.deep}dd 36%, ${palette.bgMid}ee 68%, ${palette.bgTop}f5 100%)`,
            borderLeft: `2px solid ${palette.primary}`,
            borderRight: `2px solid ${palette.secondary}`,
            boxShadow: `0 0 42px ${palette.glowRgba}, inset 0 0 36px rgba(0,0,0,0.75)`,
          }}
        >
          {/* Inner twin sacred hairlines */}
          <div
            className="absolute inset-y-0 left-2.5 w-[1px] opacity-65"
            style={{ background: `linear-gradient(180deg, transparent, ${palette.secondary}, transparent)` }}
          />
          <div
            className="absolute inset-y-0 right-2.5 w-[1px] opacity-65"
            style={{ background: `linear-gradient(180deg, transparent, ${palette.primary}, transparent)` }}
          />

          {/* Top sacred header */}
          <div className="absolute top-7 inset-x-0 text-center z-20 px-3">
            <div
              className="text-[9px] font-black tracking-[0.32em] uppercase"
              style={{
                color: palette.secondary,
                textShadow: `0 2px 8px rgba(0,0,0,0.95), 0 0 10px ${palette.primary}`,
              }}
            >
              {config.npClassification}
            </div>
            <div
              className="mx-auto mt-1 w-20 h-[1.5px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${palette.primary}, ${palette.secondary}, transparent)`,
              }}
            />
          </div>

          {/* Colored radiant halo behind hero (rich magic color, zero white clip) */}
          <div
            className="absolute w-[230px] h-[230px] rounded-full opacity-80"
            style={{
              background: `radial-gradient(circle, ${palette.primary}88 0%, ${palette.deep}55 48%, transparent 72%)`,
            }}
          />

          <img
            src={displayArt}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="relative z-10 w-[260px] h-[310px] object-contain scale-[1.22] fgo-cutin-portrait"
            style={{
              objectPosition: '50% 24%',
              filter: heroPortraitFilter,
            }}
          />

          {/* Bottom pillar callout */}
          <div className="absolute bottom-8 inset-x-0 text-center z-20 px-3">
            <div
              className="text-[22px] font-black italic tracking-wide leading-none"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: palette.accent,
                textShadow: `0 0 16px ${palette.primary}, 0 2px 6px rgba(0,0,0,0.98)`,
              }}
            >
              {cardMeta.label}
            </div>
            <div
              className="text-[10px] font-serif italic mt-1 truncate"
              style={{ color: palette.secondary }}
            >
              {displayEpithet}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. HORIZONTAL SCOPE — Tactical sniper / ballistic visor lock-on
  if (cutinStyle === 'horizontal_scope') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <div
          className="relative w-full h-[236px] overflow-hidden flex items-center fgo-cutin-scope"
          style={{
            background: `linear-gradient(90deg, ${palette.bgTop}f5 0%, ${palette.deep}cc 38%, ${palette.bgMid}e8 72%, rgba(4,4,8,0.95) 100%)`,
            borderTop: `2px solid ${palette.primary}`,
            borderBottom: `2px solid ${palette.secondary}`,
            boxShadow: `0 0 38px ${palette.glowRgba}, inset 0 0 32px rgba(0,0,0,0.82)`,
          }}
        >
          {/* Tactical horizontal range scanline */}
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] opacity-55"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 25%, ${palette.secondary} 75%, transparent 100%)`,
            }}
          />

          {/* Corner viewfinder brackets */}
          <div
            className="absolute top-3 left-4 w-5 h-5 border-t-2 border-l-2"
            style={{ borderColor: palette.secondary }}
          />
          <div
            className="absolute top-3 right-4 w-5 h-5 border-t-2 border-r-2"
            style={{ borderColor: palette.secondary }}
          />
          <div
            className="absolute bottom-3 left-4 w-5 h-5 border-b-2 border-l-2"
            style={{ borderColor: palette.primary }}
          />
          <div
            className="absolute bottom-3 right-4 w-5 h-5 border-b-2 border-r-2"
            style={{ borderColor: palette.primary }}
          />

          {/* Hero aiming from left */}
          <div className="relative w-[245px] h-[245px] flex items-center justify-center -ml-4 translate-y-4">
            <div
              className="absolute w-[210px] h-[210px] rounded-full opacity-75"
              style={{
                background: `radial-gradient(circle, ${palette.primary}80 0%, ${palette.deep}44 55%, transparent 74%)`,
              }}
            />
            <img
              src={displayArt}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="relative w-full h-full object-contain scale-[1.42] fgo-cutin-portrait"
              style={{
                objectPosition: '50% 24%',
                filter: heroPortraitFilter,
              }}
            />
          </div>

          {/* Right-side tactical lock-on readout */}
          <div className="relative ml-auto pr-7 text-right z-20">
            <div
              className="text-[9px] font-mono font-bold tracking-[0.28em] uppercase"
              style={{ color: palette.secondary }}
            >
              TARGET LOCK // {config.servantClass}
            </div>
            <div
              className="text-[24px] font-black italic tracking-tight leading-none mt-1"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: palette.accent,
                textShadow: `0 0 18px ${palette.primary}, 0 2px 6px rgba(0,0,0,0.96)`,
              }}
            >
              {cardMeta.label}
            </div>
            <div
              className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.18em] uppercase"
              style={{ color: palette.primary }}
            >
              <span>[</span>
              <span style={{ color: palette.secondary }}>{config.npClassification}</span>
              <span>]</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. DUAL CURTAIN — Theatrical twin-spotlight stage opening for bards & performers
  if (cutinStyle === 'dual_curtain') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <div
          className="relative w-[94%] h-[290px] overflow-hidden flex flex-col items-center justify-center fgo-cutin-curtain"
          style={{
            background: `radial-gradient(ellipse at 50% 45%, ${palette.deep}ee 0%, ${palette.bgMid}f2 58%, rgba(5,2,10,0.96) 100%)`,
            borderTop: `2px solid ${palette.secondary}`,
            borderBottom: `2px solid ${palette.primary}`,
            boxShadow: `0 0 44px ${palette.glowRgba}, inset 0 0 40px rgba(0,0,0,0.8)`,
          }}
        >
          {/* Twin angled spotlight cones in hero's primary & secondary magic colors */}
          <div
            className="absolute -top-10 left-[12%] w-[140px] h-[360px] -rotate-[22deg] opacity-40"
            style={{
              background: `linear-gradient(180deg, ${palette.secondary} 0%, ${palette.primary}66 55%, transparent 100%)`,
            }}
          />
          <div
            className="absolute -top-10 right-[12%] w-[140px] h-[360px] rotate-[22deg] opacity-40"
            style={{
              background: `linear-gradient(180deg, ${palette.primary} 0%, ${palette.secondary}66 55%, transparent 100%)`,
            }}
          />

          {/* Centered performer close-up */}
          <div className="relative w-[270px] h-[250px] flex items-center justify-center translate-y-2">
            <img
              src={displayArt}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="relative z-10 w-full h-full object-contain scale-[1.34] fgo-cutin-portrait"
              style={{
                objectPosition: '50% 20%',
                filter: heroPortraitFilter,
              }}
            />
          </div>

          {/* Stage marquee label */}
          <div
            className="absolute bottom-3 inset-x-0 z-20 flex flex-col items-center py-1.5"
            style={{
              background: `linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.82) 24%, rgba(0,0,0,0.88) 50%, rgba(0,0,0,0.82) 76%, transparent 100%)`,
            }}
          >
            <div
              className="text-[9px] font-bold tracking-[0.34em] uppercase"
              style={{ color: palette.secondary }}
            >
              ENCORE · {config.npClassification}
            </div>
            <div
              className="text-[20px] font-black italic tracking-wider leading-tight"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: palette.accent,
                textShadow: `0 0 14px ${palette.primary}, 0 2px 6px rgba(0,0,0,0.96)`,
              }}
            >
              {cardMeta.label} — {displayEpithet}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. ABYSS IRIS — Circular arcane void portal for cosmic mages & forbidden grimoires
  if (cutinStyle === 'abyss_iris') {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center">
        <div
          className="relative w-[300px] h-[300px] rounded-full overflow-hidden flex items-center justify-center fgo-cutin-iris"
          style={{
            background: `radial-gradient(circle at 50% 48%, ${palette.primary}66 0%, ${palette.deep}dd 48%, ${palette.bgTop}fa 84%)`,
            border: `2.5px solid ${palette.primary}`,
            boxShadow: `0 0 46px ${palette.glowRgba}, 0 0 16px ${palette.secondary}, inset 0 0 38px rgba(0,0,0,0.85)`,
          }}
        >
          {/* Inner rotating dotted magic ring */}
          <div
            className="absolute inset-2.5 rounded-full border border-dashed opacity-75 animate-[celestialRuneSpin_9s_linear_infinite]"
            style={{ borderColor: palette.secondary }}
          />
          <div
            className="absolute inset-6 rounded-full border opacity-55 animate-[celestialRuneSpin_14s_linear_infinite_reverse]"
            style={{ borderColor: palette.primary }}
          />

          <img
            src={displayArt}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="relative z-10 w-[265px] h-[265px] object-contain scale-[1.34] translate-y-4 fgo-cutin-portrait"
            style={{
              objectPosition: '50% 22%',
              filter: heroPortraitFilter,
            }}
          />
        </div>

        {/* Floating arcanum label below iris */}
        <div className="relative z-20 mt-4 text-center px-4">
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: palette.secondary,
              textShadow: `0 2px 8px rgba(0,0,0,0.95)`,
            }}
          >
            {config.npClassification}
          </div>
          <div
            className="text-[22px] font-black italic tracking-wide leading-none mt-1"
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              color: palette.accent,
              textShadow: `0 0 18px ${palette.primary}, 0 2px 8px rgba(0,0,0,0.95)`,
            }}
          >
            {cardMeta.label} · {displayEpithet}
          </div>
        </div>
      </div>
    );
  }

  // 5. BEAST QUAKE — Counter-slanted +8deg kinetic storm slam for berserkers, dragons & frost titans
  if (cutinStyle === 'beast_quake') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <div
          className="relative w-[122%] h-[262px] rotate-[8deg] overflow-hidden flex items-center justify-between px-10 fgo-cutin-beast"
          style={{
            background: `linear-gradient(255deg, ${palette.deep}ee 0%, ${palette.bgMid}f0 52%, rgba(4,3,8,0.96) 100%)`,
            borderTop: `3px solid ${palette.primary}`,
            borderBottom: `3px solid ${palette.secondary}`,
            boxShadow: `0 0 48px ${palette.glowRgba}, inset 0 0 42px rgba(0,0,0,0.82)`,
          }}
        >
          {/* Left-aligned fierce typography */}
          <div className="relative z-20 text-left pl-4">
            <div
              className="text-[10px] font-black tracking-[0.3em] uppercase"
              style={{
                color: palette.secondary,
                textShadow: '0 2px 8px rgba(0,0,0,0.96)',
              }}
            >
              NOBLE PHANTASM
            </div>
            <div
              className="text-[26px] font-black italic tracking-tight leading-none mt-1"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: palette.accent,
                textShadow: `0 0 18px ${palette.primary}, 0 3px 8px rgba(0,0,0,0.96)`,
              }}
            >
              {cardMeta.label}
            </div>
            <div
              className="text-[10px] font-serif italic mt-1"
              style={{ color: palette.secondary }}
            >
              {config.npClassification}
            </div>
          </div>

          {/* Right-side hero surging aggressively */}
          <div className="relative w-[275px] h-[275px] flex items-center justify-center translate-x-3 translate-y-4">
            <div
              className="absolute w-[230px] h-[230px] rounded-full opacity-80"
              style={{
                background: `radial-gradient(circle, ${palette.primary}88 0%, ${palette.deep}44 54%, transparent 74%)`,
              }}
            />
            <img
              src={displayArt}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="relative z-10 w-full h-full object-contain scale-[1.5] fgo-cutin-portrait"
              style={{
                objectPosition: '50% 22%',
                filter: heroPortraitFilter,
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // 6. DIAGONAL SLASH (default) — Classic -7deg razor anime speed-band for swordsmen & assassins
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className="relative w-[118%] h-[254px] -rotate-[7deg] overflow-hidden flex items-center justify-center fgo-cutin-band"
        style={{
          background: `linear-gradient(100deg, rgba(5,4,10,0.94) 0%, ${palette.deep}e6 40%, ${palette.bgMid}ee 64%, rgba(5,4,10,0.95) 100%)`,
          borderTop: `2px solid ${palette.secondary}`,
          borderBottom: `2px solid ${palette.primary}`,
          boxShadow: `0 0 45px ${palette.glowRgba}, inset 0 0 42px rgba(0,0,0,0.85)`,
        }}
      >
        {/* Colored diagonal speed streak band (zero white wash) */}
        <div
          className="absolute inset-0 opacity-55 fgo-speedline-drift"
          style={{
            background: `repeating-linear-gradient(90deg, transparent 0px, transparent 34px, ${palette.primary}44 38px, transparent 44px)`,
          }}
        />

        {/* Zoomed Close-Up Servant Art */}
        <div className="relative w-[285px] h-[285px] flex items-center justify-center -translate-x-5 translate-y-6">
          <div
            className="absolute w-[220px] h-[220px] rounded-full opacity-80"
            style={{
              background: `radial-gradient(circle, ${palette.primary}88 0%, ${palette.deep}48 52%, transparent 74%)`,
            }}
          />
          <img
            src={displayArt}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-contain scale-[1.52] fgo-cutin-portrait"
            style={{
              objectPosition: '50% 22%',
              filter: heroPortraitFilter,
            }}
          />
        </div>

        {/* Right-side Slanted Noble Phantasm Activation Text */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 text-right pr-2 z-20">
          <div
            className="text-[10px] font-black tracking-[0.34em] uppercase"
            style={{
              color: palette.secondary,
              textShadow: '0 2px 8px rgba(0,0,0,0.95)',
            }}
          >
            NOBLE PHANTASM
          </div>
          <div
            className="text-[22px] font-black italic tracking-tight leading-none mt-1"
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              color: palette.accent,
              textShadow: `0 0 18px ${palette.primary}, 0 3px 8px rgba(0,0,0,0.95)`,
            }}
          >
            {cardMeta.label}
          </div>
          <div
            className="text-[10px] font-serif italic mt-1"
            style={{ color: palette.secondary }}
          >
            {config.npClassification}
          </div>
        </div>
      </div>
    </div>
  );
};

export const FgoNoblePhantasmOverlay: React.FC<FgoNoblePhantasmOverlayProps> = ({
  active,
  phase,
  config,
  heroArtUrl,
  ultimateLevel,
  hitCount,
  totalHits,
  damageTally,
  finalTotalDamage,
  lastHitDamage,
  isOverkill,
  targetEnemySpriteUrl,
  targetEnemyName,
  isEnemyNp = false,
  enemyNpTitle,
  enemyNpSubtitle,
  enemyNpChant,
  enemyArtUrl,
  isSupportUlt = false,
  shieldAmount = 0,
  cleansedDebuffs = 0,
}) => {
  if (!active || phase === 'none') return null;

  const palette = config.palette;
  const cardMeta = CARD_TYPE_META[config.npType];
  const displayArt = isEnemyNp && enemyArtUrl ? enemyArtUrl : heroArtUrl;
  const displayName = isEnemyNp ? targetEnemyName || 'Jefe Enemigo' : config.heroName;
  const displayClass = isEnemyNp ? 'BEAST' : config.servantClass;
  const displayTrueName = isEnemyNp && enemyNpTitle ? enemyNpTitle : config.trueName;
  const displayEpithet = isEnemyNp && enemyNpSubtitle ? enemyNpSubtitle : config.epithet;
  const displayChant = isEnemyNp && enemyNpChant ? enemyNpChant : config.chant;
  const levitates = !isEnemyNp && isFgoHeroLevitating(config.heroId);
  const npLv = Math.max(1, ultimateLevel);
  const overchargePct = Math.min(500, 100 + (npLv - 1) * 50);

  const isPerseoTundraCinematic = !isEnemyNp && config.heroId === 'perseo';
  const isPrometeoVillageCinematic = !isEnemyNp && config.heroId === 'prometeo';
  const isMagorditoRiftCinematic = !isEnemyNp && config.heroId === 'magordito';
  const isKaironEdoCinematic = !isEnemyNp && config.heroId === 'kairon';
  const isArlemFertonCinematic =
    !isEnemyNp && (config.heroId === 'arlem_diaz' || config.heroId === 'arlem');
  const isPepeEreborCinematic = !isEnemyNp && config.heroId === 'pepe_loux';
  const isEdacornDragonCinematic = !isEnemyNp && config.heroId === 'edacorn';
  const isRagnavaldrHorseCinematic = !isEnemyNp && config.heroId === 'ragnavaldr';
  const isChispoCathedralCinematic =
    !isEnemyNp && (config.heroId === 'chispo_deez' || config.heroId === 'chispo');
  const isRoxanneNocturneCinematic = !isEnemyNp && config.heroId === 'roxanne';
  const isRaxxarHexbladeCinematic = !isEnemyNp && config.heroId === 'raxxar';
  const isBarledSymphonyCinematic = !isEnemyNp && config.heroId === 'barled';
  const isMongraalColosseumCinematic = !isEnemyNp && config.heroId === 'mongraal';
  const isStariaxAbyssCinematic = !isEnemyNp && config.heroId === 'stariax';
  const isMidasGoldenCinematic =
    !isEnemyNp && (config.heroId === 'midas_nina' || config.heroId === 'midas');
  const isSmurphDracoCinematic = !isEnemyNp && config.heroId === 'smurph_draco';
  const isGiovaniShadowCinematic = !isEnemyNp && config.heroId === 'giovani';
  const rosterBespokeSpec = !isEnemyNp ? HERO_BESPOKE_CINEMATICS[config.heroId] : undefined;
  const isRosterBespokeCinematic = Boolean(rosterBespokeSpec);
  const isBespokeStageCinematic =
    isPerseoTundraCinematic ||
    isPrometeoVillageCinematic ||
    isMagorditoRiftCinematic ||
    isKaironEdoCinematic ||
    isArlemFertonCinematic ||
    isPepeEreborCinematic ||
    isEdacornDragonCinematic ||
    isRagnavaldrHorseCinematic ||
    isChispoCathedralCinematic ||
    isRoxanneNocturneCinematic ||
    isRaxxarHexbladeCinematic ||
    isBarledSymphonyCinematic ||
    isMongraalColosseumCinematic ||
    isStariaxAbyssCinematic ||
    isMidasGoldenCinematic ||
    isSmurphDracoCinematic ||
    isGiovaniShadowCinematic ||
    isRosterBespokeCinematic;
  const isWhiteReturnPhase = isBespokeStageCinematic && phase === 'total';
  const isWhiteImpactVisible =
    isBespokeStageCinematic && (phase === 'climax' || phase === 'total');

  // Align climax detonation bloom with each stageLayout's impact focal point
  const climaxCenter =
    config.stageLayout === 'sky_descent'
      ? '50% 62%'
      : config.stageLayout === 'center_stage'
        ? '50% 38%'
        : '56% 46%';

  return (
    <div
      className="absolute inset-0 z-[75] pointer-events-none flex flex-col justify-between overflow-hidden select-none"
      role="status"
      aria-live="polite"
      aria-label={`${displayName} libera ${displayTrueName}`}
    >
      {/* 1. REALITY MARBLE ATMOSPHERIC BASE + GPU WEBGL BACKDROP SHADER (skipped for bespoke stage cinematics) */}
      {!isBespokeStageCinematic && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${palette.bgMid} 0%, ${palette.bgTop} 56%, #020205 100%)`,
            }}
          />
          <FgoVfxShaderCanvas
            layer="backdrop"
            heroId={config.heroId}
            phase={phase}
            choreography={config.choreography}
            cutinStyle={config.cutinStyle}
            stageLayout={config.stageLayout}
            palette={palette}
            hitCount={hitCount}
            className="absolute inset-0 w-full h-full z-[5]"
          />

          {/* Soft cinematic edge vignette */}
          <div
            className="absolute inset-0 z-[8] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 46%, transparent 38%, rgba(0, 0, 0, 0.72) 100%)',
            }}
          />
        </>
      )}

      {/* 2. TOP CINEMA LETTERBOX BAR (hidden behind bespoke fading white flash so normal combat shows cleanly underneath) */}
      {!isWhiteReturnPhase && (
        <div
          className="relative z-40 w-full h-[54px] bg-black flex items-end justify-between px-4 pb-2 fgo-bar-top-in"
          style={{
            borderBottom: `1px solid ${palette.primary}99`,
            boxShadow: `0 6px 26px ${palette.glowRgba}`,
          }}
        >
          <div className="flex items-baseline gap-2 min-w-0">
            <span
              className="text-[10px] font-bold tracking-[0.22em] uppercase shrink-0"
              style={{ color: palette.secondary }}
            >
              {displayClass}
            </span>
            <span className="text-white/35 text-[10px]" aria-hidden="true">
              ·
            </span>
            <span className="text-[13px] font-serif font-bold tracking-wide text-white truncate">
              {displayName}
            </span>
          </div>

          <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
            <span
              className="text-[10px] font-black tracking-[0.18em] uppercase"
              style={{
                color: cardMeta.color,
                textShadow: `0 0 10px ${cardMeta.glow}`,
              }}
            >
              {cardMeta.label}
            </span>
            {!isEnemyNp && (
              <>
                <span className="text-white/30 text-[10px]" aria-hidden="true">
                  /
                </span>
                <span
                  className="text-[11px] font-bold tracking-wider"
                  style={{ color: palette.accent }}
                >
                  NP Lv.{npLv}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. CENTRAL CINEMATIC STAGE */}
      {isPerseoTundraCinematic ? (
        !isWhiteReturnPhase ? (
          <PerseoTundraIcebergCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            totalHits={totalHits}
            damageTally={damageTally}
            finalTotalDamage={finalTotalDamage}
            lastHitDamage={lastHitDamage}
            isOverkill={isOverkill}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isPrometeoVillageCinematic ? (
        !isWhiteReturnPhase ? (
          <PrometeoCharredVillageCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isMagorditoRiftCinematic ? (
        !isWhiteReturnPhase ? (
          <MagorditoAbyssRiftCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isKaironEdoCinematic ? (
        !isWhiteReturnPhase ? (
          <KaironEdoSakuraCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isArlemFertonCinematic ? (
        !isWhiteReturnPhase ? (
          <ArlemFertonIllusionCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isPepeEreborCinematic ? (
        !isWhiteReturnPhase ? (
          <PepeLouxEreborGoldCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isEdacornDragonCinematic ? (
        !isWhiteReturnPhase ? (
          <EdacornEmeraldDragonCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isRagnavaldrHorseCinematic ? (
        !isWhiteReturnPhase ? (
          <RagnavaldrHorseKickCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isChispoCathedralCinematic ? (
        !isWhiteReturnPhase ? (
          <ChispoCathedralJudgmentCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isRoxanneNocturneCinematic ? (
        !isWhiteReturnPhase ? (
          <RoxanneNocturneOperaCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isRaxxarHexbladeCinematic ? (
        !isWhiteReturnPhase ? (
          <RaxxarHexbladeArenaCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isBarledSymphonyCinematic ? (
        !isWhiteReturnPhase ? (
          <BarledFrontierSymphonyCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isMongraalColosseumCinematic ? (
        !isWhiteReturnPhase ? (
          <MongraalDwarvenColosseumCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isStariaxAbyssCinematic ? (
        !isWhiteReturnPhase ? (
          <StariaxAbyssExecutionCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isMidasGoldenCinematic ? (
        !isWhiteReturnPhase ? (
          <MidasGoldenSoulCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
            shieldAmount={shieldAmount}
            cleansedDebuffs={cleansedDebuffs}
          />
        ) : null
      ) : isSmurphDracoCinematic ? (
        !isWhiteReturnPhase ? (
          <SmurphDracoStormCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isGiovaniShadowCinematic ? (
        !isWhiteReturnPhase ? (
          <GiovaniShadowFeathersCinematic
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : isRosterBespokeCinematic && rosterBespokeSpec ? (
        !isWhiteReturnPhase ? (
          <HeroRosterBespokeCinematic
            spec={rosterBespokeSpec}
            phase={phase}
            config={config}
            ultimateLevel={ultimateLevel}
            hitCount={hitCount}
            damageTally={damageTally}
            lastHitDamage={lastHitDamage}
            targetEnemySpriteUrl={targetEnemySpriteUrl}
            targetEnemyName={targetEnemyName}
          />
        ) : null
      ) : (
      <div className="relative z-20 flex-1 w-full flex flex-col items-center justify-center overflow-hidden">
        {/* BEAT 1: PER-HERO SIGNATURE ANIME CUT-IN */}
        {phase === 'cutin' && (
          <CutinStage
            config={config}
            displayArt={displayArt}
            displayName={displayName}
            displayEpithet={displayEpithet}
            cardMeta={cardMeta}
          />
        )}

        {/* BEAT 2: TRUE NAME RELEASE (真名解放) */}
        {phase === 'truename' && (
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            <div className="relative w-[340px] h-[395px] flex items-center justify-center -mt-12 fgo-hero-stage-zoom">
              {/* Rich hero-magic jewel aura behind hero (never white-clipped) */}
              <div
                className="absolute w-[310px] h-[310px] rounded-full animate-[celestialRingPulse_1.15s_ease-in-out_infinite]"
                style={{
                  background: `radial-gradient(circle, ${palette.primary}88 0%, ${palette.deep}66 44%, transparent 72%)`,
                }}
              />
              <img
                src={displayArt}
                alt={displayName}
                referrerPolicy="no-referrer"
                className={`relative w-[315px] h-[355px] object-contain ${
                  levitates ? 'animate-[heroIdleFloat_2.2s_ease-in-out_infinite]' : ''
                }`}
                style={{
                  filter: `drop-shadow(0 0 22px ${palette.primary}) drop-shadow(0 0 8px ${palette.deep})`,
                }}
              />
            </div>

            {/* Unboxed FGO True Name Release Calligraphy Veil */}
            <div className="absolute inset-x-0 bottom-[38px] z-30 flex flex-col items-center text-center px-5 py-4 fgo-truename-veil">
              <div
                className="absolute inset-0 -z-10"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.78) 18%, rgba(0,0,0,0.88) 50%, rgba(0,0,0,0.78) 82%, transparent 100%)',
                }}
              />
              <div
                className="w-[82%] h-[1.5px] mb-2.5"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 28%, ${palette.secondary} 50%, ${palette.primary} 72%, transparent 100%)`,
                  boxShadow: `0 0 12px ${palette.primary}`,
                }}
              />

              <div className="flex items-center justify-center gap-2 text-[10px] tracking-[0.26em] uppercase font-semibold">
                <span style={{ color: palette.secondary }}>{displayEpithet}</span>
                <span className="text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/80">{config.npClassification}</span>
              </div>

              <h2
                className="mt-1 text-[27px] leading-[1.08] font-serif font-black tracking-[0.06em] text-balance"
                style={{
                  backgroundImage: `linear-gradient(180deg, ${palette.accent} 8%, ${palette.secondary} 52%, ${palette.primary} 98%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: `drop-shadow(0 2px 0 rgba(0,0,0,0.96)) drop-shadow(0 0 16px ${palette.glowRgba})`,
                }}
              >
                {displayTrueName}
              </h2>

              <div
                className="w-[68%] h-[1.5px] mt-2.5 fgo-truename-shine"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.deep} 20%, ${palette.secondary} 50%, ${palette.deep} 80%, transparent 100%)`,
                }}
              />
              {!isEnemyNp && (
                <div
                  className="mt-1.5 text-[10px] tracking-[0.22em] uppercase tabular-nums"
                  style={{ color: palette.accent }}
                >
                  Overcharge {overchargePct}%
                </div>
              )}
            </div>
          </div>
        )}

        {/* BEAT 3: HIGH-CONTRAST HERO-COLORED ANIME SMASH-CUT IMPACT FREEZE-FRAME */}
        {phase === 'smashcut' && (
          <div className="relative w-full h-full flex items-center justify-center fgo-smashcut-flash">
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${palette.secondary} 0%, ${palette.primary} 42%, ${palette.deep} 78%, #040108 100%)`,
              }}
            />
            <img
              src={displayArt}
              alt=""
              referrerPolicy="no-referrer"
              className="relative w-[360px] h-[360px] object-contain scale-[1.22]"
              style={{
                filter: `brightness(0.05) contrast(2.4) drop-shadow(0 0 20px ${palette.secondary})`,
              }}
            />
            <img
              src={vfxSlashPng}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain opacity-90"
              style={{
                filter: 'brightness(0.04) contrast(2.5)',
              }}
            />
          </div>
        )}

        {/* BEAT 4 & 5: 4 DISTINCT STAGE LAYOUTS + 12 GPU WEBGL SHADER CHOREOGRAPHIES */}
        {(phase === 'barrage' || phase === 'climax') && (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* HERO POSITIONING PER STAGE LAYOUT */}
            {config.stageLayout === 'left_strike' && (
              <img
                src={displayArt}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute -left-10 bottom-2 w-[210px] h-[230px] object-contain opacity-95 pointer-events-none z-10"
                style={{
                  filter: `drop-shadow(0 0 22px ${palette.primary}) drop-shadow(0 0 8px ${palette.deep})`,
                }}
              />
            )}

            {config.stageLayout === 'sky_descent' && (
              <img
                src={displayArt}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute top-1 left-1/2 -translate-x-1/2 w-[215px] h-[215px] object-contain opacity-95 pointer-events-none z-10 fgo-sky-hover"
                style={{
                  filter: `drop-shadow(0 0 24px ${palette.primary}) drop-shadow(0 0 10px ${palette.secondary})`,
                }}
              />
            )}

            {config.stageLayout === 'encircle' && (
              <>
                <img
                  key={`clone-l-${hitCount}`}
                  src={displayArt}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute -left-6 top-[28%] w-[195px] h-[210px] object-contain pointer-events-none z-10 fgo-clone-left"
                  style={{
                    filter: `drop-shadow(0 0 20px ${palette.primary}) saturate(1.25)`,
                  }}
                />
                <img
                  key={`clone-r-${hitCount}`}
                  src={displayArt}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute -right-6 bottom-[12%] w-[195px] h-[210px] object-contain pointer-events-none z-10 fgo-clone-right"
                  style={{
                    filter: `drop-shadow(0 0 20px ${palette.secondary}) saturate(1.25)`,
                  }}
                />
              </>
            )}

            {config.stageLayout === 'center_stage' && (
              <img
                src={displayArt}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute bottom-[-8px] left-1/2 -translate-x-1/2 w-[230px] h-[230px] object-contain opacity-95 pointer-events-none z-10"
                style={{
                  filter: `drop-shadow(0 0 24px ${palette.primary}) drop-shadow(0 0 10px ${palette.deep})`,
                }}
              />
            )}

            {/* TARGET ENEMY RECOILING AT STAGE-MATCHED IMPACT POSITION */}
            {targetEnemySpriteUrl && !isEnemyNp && (
              <div
                key={`enemy-recoil-${hitCount}`}
                className={`relative z-10 w-[215px] h-[215px] flex items-center justify-center ${
                  config.stageLayout === 'sky_descent'
                    ? 'translate-y-20 fgo-enemy-flinch-center'
                    : config.stageLayout === 'center_stage'
                      ? '-translate-y-20 fgo-enemy-flinch-center'
                      : config.stageLayout === 'encircle'
                        ? 'translate-x-2 -translate-y-2 fgo-enemy-flinch-center'
                        : 'translate-x-10 -translate-y-4 fgo-enemy-flinch'
                }`}
              >
                <img
                  src={targetEnemySpriteUrl}
                  alt={targetEnemyName || 'Enemigo'}
                  referrerPolicy="no-referrer"
                  className="relative w-full h-full object-contain"
                  style={{
                    filter: `brightness(1.16) saturate(1.15) drop-shadow(0 0 24px ${palette.primary}) drop-shadow(0 0 10px ${palette.secondary})`,
                  }}
                />
                {hitCount > 0 && lastHitDamage > 0 && (
                  <div
                    key={`enemy-hit-pop-${hitCount}`}
                    className="absolute z-40 pointer-events-none fgo-hit-punch"
                    style={{
                      top: `${14 + ((hitCount * 17) % 34)}%`,
                      left: `${16 + ((hitCount * 23) % 44)}%`,
                    }}
                  >
                    <span
                      className="block text-[30px] leading-none font-black italic tabular-nums"
                      style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        backgroundImage:
                          hitCount === totalHits
                            ? `linear-gradient(180deg, ${palette.accent} 8%, ${palette.secondary} 48%, ${palette.primary} 95%)`
                            : `linear-gradient(180deg, ${palette.accent} 12%, ${palette.secondary} 60%, ${palette.primary} 98%)`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: `drop-shadow(0 2px 0 rgba(0,0,0,0.98)) drop-shadow(0 0 14px ${palette.glowRgba})`,
                      }}
                    >
                      {lastHitDamage.toLocaleString('es-ES')}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Authentic FGO Top-Right HITS + TOTAL DAMAGE Counter */}
            {hitCount > 0 && (
              <div
                key={`fgo-counter-${hitCount}`}
                className="absolute top-4 right-4 z-40 text-right fgo-hit-punch"
              >
                <div className="flex items-baseline justify-end gap-1.5">
                  <span
                    className="text-[36px] leading-none font-black italic tabular-nums"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      backgroundImage: `linear-gradient(180deg, ${palette.accent} 10%, ${palette.secondary} 58%, ${palette.primary} 95%)`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: `drop-shadow(0 2px 0 rgba(0,0,0,0.95)) drop-shadow(0 0 14px ${palette.glowRgba})`,
                    }}
                  >
                    {hitCount}
                  </span>
                  <span
                    className="text-[13px] font-black italic uppercase tracking-wider"
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      color: palette.accent,
                      textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                    }}
                  >
                    {hitCount === 1 ? 'HIT' : 'HITS'}
                  </span>
                </div>

                <div
                  className="ml-auto w-[142px] h-[2px] my-1 -skew-x-12"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 35%, ${palette.secondary} 100%)`,
                  }}
                />

                <div className="text-[9px] font-bold tracking-[0.24em] uppercase text-white/75">
                  TOTAL DAMAGE
                </div>
                <div
                  className="text-[32px] leading-none font-black italic tabular-nums mt-0.5"
                  style={{
                    fontFamily: "'Barlow Condensed', sans-serif",
                    backgroundImage: `linear-gradient(180deg, ${palette.accent} 10%, ${palette.secondary} 54%, ${palette.primary} 95%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: `drop-shadow(0 2px 0 rgba(0,0,0,0.98)) drop-shadow(0 0 14px ${palette.glowRgba})`,
                  }}
                >
                  {damageTally.toLocaleString('es-ES')}
                </div>
                {lastHitDamage > 0 && (
                  <div
                    className="text-[11px] font-bold italic tabular-nums mt-0.5"
                    style={{ color: palette.secondary }}
                  >
                    +{lastHitDamage.toLocaleString('es-ES')}
                  </div>
                )}
              </div>
            )}

            {/* Climax Hero-Colored Magic Detonation Bloom (Zero White Blowout!) */}
            {phase === 'climax' && (
              <div
                className="absolute inset-0 z-50 fgo-climax-flash"
                style={{
                  background: `radial-gradient(circle at ${climaxCenter}, ${palette.secondary}b8 0%, ${palette.primary}88 36%, ${palette.deep}52 68%, transparent 100%)`,
                }}
              />
            )}
          </div>
        )}

        {/* BEAT 6: FINAL FGO TOTAL DAMAGE & REAL OVERKILL STAMP */}
        {phase === 'total' && (
          <div className="relative z-40 flex flex-col items-center justify-center text-center px-6 fgo-total-reveal">
            {/* Rich hero-colored halo behind total damage */}
            <div
              className="absolute w-[310px] h-[310px] rounded-full -z-10 opacity-85"
              style={{
                background: `radial-gradient(circle, ${palette.primary}66 0%, ${palette.deep}44 48%, transparent 72%)`,
              }}
            />

            {isOverkill && (
              <div
                className="mb-1 text-[16px] font-black italic tracking-[0.26em] uppercase"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#fca5a5',
                  textShadow:
                    '0 2px 0 #7f1d1d, 0 0 18px rgba(239,68,68,0.95), 0 0 32px rgba(251,191,36,0.7)',
                }}
              >
                OVERKILL
              </div>
            )}

            <div
              className="text-[11px] font-bold tracking-[0.32em] uppercase"
              style={{ color: palette.secondary }}
            >
              {displayTrueName}
            </div>

            <div
              className="w-[210px] h-[2px] my-2"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${palette.primary} 25%, ${palette.secondary} 50%, ${palette.primary} 75%, transparent 100%)`,
              }}
            />

            <div
              className="text-[10px] font-bold tracking-[0.28em] uppercase"
              style={{ color: palette.accent }}
            >
              TOTAL DAMAGE · {totalHits} HITS
            </div>
            <div
              className="text-[54px] leading-none font-black italic tabular-nums mt-1"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                backgroundImage: `linear-gradient(180deg, ${palette.accent} 8%, ${palette.secondary} 48%, ${palette.primary} 92%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: `drop-shadow(0 3px 0 rgba(0,0,0,0.98)) drop-shadow(0 0 24px ${palette.glowRgba})`,
              }}
            >
              {finalTotalDamage.toLocaleString('es-ES')}
            </div>
          </div>
        )}
      </div>
      )}

      {/* FOREGROUND GPU WEBGL VOLUMETRIC SHADER PASS + 60FPS AAA ENGINE (standard heroes) */}
      {!isBespokeStageCinematic && (
        <>
          <FgoVfxShaderCanvas
            layer="foreground"
            heroId={config.heroId}
            phase={phase}
            choreography={config.choreography}
            cutinStyle={config.cutinStyle}
            stageLayout={config.stageLayout}
            palette={palette}
            hitCount={hitCount}
            className="absolute inset-0 w-full h-full z-[32]"
          />

          <FgoAaaVfxCanvas
            heroId={config.heroId}
            phase={phase}
            stageLayout={config.stageLayout}
            hitCount={hitCount}
            className="absolute inset-0 w-full h-full z-[34]"
          />
        </>
      )}

      {/* 4. BOTTOM CINEMA LETTERBOX BAR (hidden behind bespoke fading white flash) */}
      {!isWhiteReturnPhase && (
        <div
          className="relative z-40 w-full min-h-[68px] bg-black flex items-center justify-center px-5 py-2.5 text-center fgo-bar-bottom-in"
          style={{
            borderTop: `1px solid ${palette.primary}99`,
            boxShadow: `0 -6px 26px ${palette.glowRgba}`,
          }}
        >
          <p
            className="text-[12.5px] leading-snug font-serif italic tracking-wide text-balance"
            style={{ color: palette.accent }}
          >
            {displayChant}
          </p>
        </div>
      )}

      {/* 5. BESPOKE FULL-SCREEN PURE WHITE IMPACT FLASH + DAMAGE -> FADES DIRECTLY INTO NORMAL COMBAT */}
      {isWhiteImpactVisible && (
        <div
          className={`absolute inset-0 z-[60] pointer-events-none flex flex-col items-center justify-center text-center px-6 bg-white ${
            phase === 'total'
              ? 'perseo-white-flash-fadeout'
              : isRaxxarHexbladeCinematic
                ? 'raxxar-white-impact-in'
                : isKaironEdoCinematic ||
                    isArlemFertonCinematic ||
                    isPepeEreborCinematic ||
                    isEdacornDragonCinematic ||
                    isRagnavaldrHorseCinematic ||
                    isChispoCathedralCinematic ||
                    isRoxanneNocturneCinematic ||
                    isBarledSymphonyCinematic ||
                    isMongraalColosseumCinematic ||
                    isStariaxAbyssCinematic ||
                    isMidasGoldenCinematic ||
                    isSmurphDracoCinematic ||
                    isGiovaniShadowCinematic ||
                    isRosterBespokeCinematic
                  ? 'kairon-white-impact-in'
                  : 'perseo-white-impact-in'
          }`}
        >
          {/* Subtle hero-themed radial accent behind the damage readout */}
          <div
            className="absolute w-[340px] h-[340px] rounded-full pointer-events-none"
            style={{
              background: isSmurphDracoCinematic
                ? 'radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(249,115,22,0.18) 48%, transparent 72%)'
                : isGiovaniShadowCinematic
                  ? 'radial-gradient(circle, rgba(192,132,252,0.34) 0%, rgba(232,121,249,0.16) 48%, transparent 72%)'
                  : rosterBespokeSpec
                    ? rosterBespokeSpec.colors.whiteFlashGlow
                    : isStariaxAbyssCinematic
                      ? 'radial-gradient(circle, rgba(225,29,72,0.3) 0%, rgba(217,70,239,0.16) 48%, transparent 72%)'
                      : isMidasGoldenCinematic
                        ? 'radial-gradient(circle, rgba(250,204,21,0.34) 0%, rgba(234,179,8,0.16) 48%, transparent 72%)'
                        : isRagnavaldrHorseCinematic
                          ? 'radial-gradient(circle, rgba(34,211,238,0.28) 0%, rgba(220,38,38,0.14) 48%, transparent 72%)'
                          : isEdacornDragonCinematic
                            ? 'radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(5,150,105,0.12) 46%, transparent 72%)'
                            : isPepeEreborCinematic
                              ? 'radial-gradient(circle, rgba(250,204,21,0.3) 0%, rgba(217,119,6,0.13) 46%, transparent 72%)'
                              : isPrometeoVillageCinematic || isArlemFertonCinematic
                                ? 'radial-gradient(circle, rgba(249,115,22,0.26) 0%, rgba(220,38,38,0.11) 46%, transparent 72%)'
                                : isMagorditoRiftCinematic
                                  ? 'radial-gradient(circle, rgba(45,212,191,0.28) 0%, rgba(13,148,136,0.12) 46%, transparent 72%)'
                                  : isKaironEdoCinematic
                                    ? 'radial-gradient(circle, rgba(251,113,133,0.26) 0%, rgba(249,115,22,0.12) 46%, transparent 72%)'
                                    : 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(14,165,233,0.08) 46%, transparent 72%)',
            }}
          />

          <div
            className={`relative z-10 flex flex-col items-center ${
              phase === 'climax'
                ? isRaxxarHexbladeCinematic
                  ? 'raxxar-white-damage-pop'
                  : isKaironEdoCinematic ||
                      isArlemFertonCinematic ||
                      isPepeEreborCinematic ||
                      isEdacornDragonCinematic ||
                      isRagnavaldrHorseCinematic ||
                      isChispoCathedralCinematic ||
                      isRoxanneNocturneCinematic ||
                      isBarledSymphonyCinematic ||
                      isMongraalColosseumCinematic ||
                      isStariaxAbyssCinematic ||
                      isMidasGoldenCinematic ||
                      isSmurphDracoCinematic ||
                      isGiovaniShadowCinematic ||
                      isRosterBespokeCinematic
                    ? 'kairon-white-damage-pop'
                    : 'perseo-white-damage-pop'
                : ''
            }`}
          >
            {isOverkill && !isSupportUlt && !isMidasGoldenCinematic && (
              <div
                className="mb-1 text-[17px] font-black italic tracking-[0.28em] uppercase"
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  color: '#dc2626',
                  textShadow: '0 2px 10px rgba(220,38,38,0.28)',
                }}
              >
                OVERKILL
              </div>
            )}

            <div
              className="text-[11px] font-extrabold tracking-[0.32em] uppercase"
              style={{
                color: isSmurphDracoCinematic
                  ? '#0284c7'
                  : isGiovaniShadowCinematic
                    ? '#7e22ce'
                    : rosterBespokeSpec
                      ? rosterBespokeSpec.colors.whiteFlashTitle
                      : isStariaxAbyssCinematic
                        ? '#9f1239'
                        : isMidasGoldenCinematic
                          ? '#a16207'
                          : isRagnavaldrHorseCinematic
                            ? '#b91c1c'
                            : isEdacornDragonCinematic
                              ? '#047857'
                              : isPepeEreborCinematic
                                ? '#b45309'
                                : isPrometeoVillageCinematic || isArlemFertonCinematic
                                  ? '#c2410c'
                                  : isMagorditoRiftCinematic
                                    ? '#0f766e'
                                    : isKaironEdoCinematic
                                      ? '#be123c'
                                      : '#0369a1',
              }}
            >
              {displayTrueName}
            </div>

            <div
              className="w-[220px] h-[2px] my-2"
              style={{
                background: isSmurphDracoCinematic
                  ? 'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #ea580c 50%, #38bdf8 76%, transparent 100%)'
                  : isGiovaniShadowCinematic
                    ? 'linear-gradient(90deg, transparent 0%, #c084fc 24%, #6b21a8 50%, #eab308 76%, transparent 100%)'
                    : rosterBespokeSpec
                      ? rosterBespokeSpec.colors.whiteFlashBar
                      : isStariaxAbyssCinematic
                        ? 'linear-gradient(90deg, transparent 0%, #e11d48 24%, #a21caf 50%, #e11d48 76%, transparent 100%)'
                        : isMidasGoldenCinematic
                          ? 'linear-gradient(90deg, transparent 0%, #eab308 24%, #854d0e 50%, #f59e0b 76%, transparent 100%)'
                          : isRagnavaldrHorseCinematic
                            ? 'linear-gradient(90deg, transparent 0%, #22d3ee 24%, #991b1b 50%, #0891b2 76%, transparent 100%)'
                            : isEdacornDragonCinematic
                              ? 'linear-gradient(90deg, transparent 0%, #34d399 24%, #065f46 50%, #10b981 76%, transparent 100%)'
                              : isPepeEreborCinematic
                                ? 'linear-gradient(90deg, transparent 0%, #f59e0b 24%, #92400e 50%, #facc15 76%, transparent 100%)'
                                : isPrometeoVillageCinematic || isArlemFertonCinematic
                                  ? 'linear-gradient(90deg, transparent 0%, #f97316 24%, #9a3412 50%, #f59e0b 76%, transparent 100%)'
                                  : isMagorditoRiftCinematic
                                    ? 'linear-gradient(90deg, transparent 0%, #2dd4bf 24%, #115e59 50%, #2dd4bf 76%, transparent 100%)'
                                    : isKaironEdoCinematic
                                      ? 'linear-gradient(90deg, transparent 0%, #fb7185 24%, #9f1239 50%, #f97316 76%, transparent 100%)'
                                      : 'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #0c4a6e 50%, #38bdf8 76%, transparent 100%)',
              }}
            />

            <div
              className="text-[10px] font-extrabold tracking-[0.28em] uppercase"
              style={{
                color: isSmurphDracoCinematic
                  ? '#9a3412'
                  : isGiovaniShadowCinematic
                    ? '#581c87'
                    : rosterBespokeSpec
                      ? rosterBespokeSpec.colors.whiteFlashSub
                      : isStariaxAbyssCinematic
                        ? '#881337'
                        : isMidasGoldenCinematic
                          ? '#713f12'
                          : isRagnavaldrHorseCinematic
                            ? '#155e75'
                            : isEdacornDragonCinematic
                              ? '#065f46'
                              : isPepeEreborCinematic
                                ? '#78350f'
                                : isPrometeoVillageCinematic || isArlemFertonCinematic
                                  ? '#7c2d12'
                                  : isMagorditoRiftCinematic
                                    ? '#115e59'
                                    : isKaironEdoCinematic
                                      ? '#881337'
                                      : '#0c4a6e',
              }}
            >
              {isSmurphDracoCinematic
                ? `DAÑO DE RAYO · ${totalHits} HITS`
                : isGiovaniShadowCinematic
                  ? `DAÑO NECRÓTICO · ${totalHits} HITS`
                  : rosterBespokeSpec
                    ? `${rosterBespokeSpec.damageLabel} · ${totalHits} HITS`
                    : isStariaxAbyssCinematic
                      ? `DAÑO CORTANTE · ${totalHits} HITS`
                      : isMidasGoldenCinematic || isSupportUlt
                        ? `${cleansedDebuffs > 0 ? `PURIFICACIÓN TOTAL (-${cleansedDebuffs}) · ` : 'PURIFICACIÓN TOTAL · '}ESCUDO ÁUREO (${5 + (npLv - 1)}x DEF EQUIPO)`
                        : isArlemFertonCinematic
                          ? `DAÑO DE FUEGO · ${totalHits} HITS`
                          : `DAÑO TOTAL · ${totalHits} HITS`}
            </div>

            <div
              className="text-[64px] leading-none font-black italic tabular-nums mt-1"
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: isSmurphDracoCinematic
                  ? '#082f49'
                  : isGiovaniShadowCinematic
                    ? '#24073c'
                    : rosterBespokeSpec
                      ? rosterBespokeSpec.colors.whiteFlashNum
                      : isStariaxAbyssCinematic
                        ? '#2a0516'
                        : isMidasGoldenCinematic
                          ? '#291504'
                          : isRagnavaldrHorseCinematic
                            ? '#082f49'
                            : isEdacornDragonCinematic
                              ? '#022c22'
                              : isPepeEreborCinematic
                                ? '#291504'
                                : isPrometeoVillageCinematic || isArlemFertonCinematic
                                  ? '#1c0704'
                                  : isMagorditoRiftCinematic
                                    ? '#042f2e'
                                    : isKaironEdoCinematic
                                      ? '#240710'
                                      : '#071324',
                textShadow: isSmurphDracoCinematic
                  ? '0 3px 0 rgba(56,189,248,0.52), 0 0 26px rgba(249,115,22,0.44)'
                  : isGiovaniShadowCinematic
                    ? '0 3px 0 rgba(192,132,252,0.52), 0 0 26px rgba(234,179,8,0.42)'
                    : rosterBespokeSpec
                      ? rosterBespokeSpec.colors.whiteFlashShadow
                      : isStariaxAbyssCinematic
                        ? '0 3px 0 rgba(225,29,72,0.48), 0 0 26px rgba(217,70,239,0.42)'
                        : isMidasGoldenCinematic
                          ? '0 3px 0 rgba(234,179,8,0.58), 0 0 26px rgba(250,204,21,0.48)'
                          : isRagnavaldrHorseCinematic
                            ? '0 3px 0 rgba(239,68,68,0.48), 0 0 26px rgba(34,211,238,0.42)'
                            : isEdacornDragonCinematic
                              ? '0 3px 0 rgba(52,211,153,0.52), 0 0 26px rgba(16,185,129,0.4)'
                              : isPepeEreborCinematic
                                ? '0 3px 0 rgba(245,158,11,0.56), 0 0 26px rgba(217,119,6,0.42)'
                                : isPrometeoVillageCinematic || isArlemFertonCinematic
                                  ? '0 3px 0 rgba(249,115,22,0.52), 0 0 26px rgba(234,88,12,0.4)'
                                  : isMagorditoRiftCinematic
                                    ? '0 3px 0 rgba(45,212,191,0.52), 0 0 26px rgba(13,148,136,0.38)'
                                    : isKaironEdoCinematic
                                      ? '0 3px 0 rgba(251,113,133,0.52), 0 0 26px rgba(249,115,22,0.36)'
                                      : '0 3px 0 rgba(56,189,248,0.45), 0 0 26px rgba(14,165,233,0.35)',
              }}
            >
              {isMidasGoldenCinematic || isSupportUlt
                ? `+${shieldAmount.toLocaleString('es-ES')}`
                : finalTotalDamage.toLocaleString('es-ES')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
