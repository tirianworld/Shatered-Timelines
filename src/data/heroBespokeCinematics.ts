import chispoCathedralBg from '../assets/images/chispo_cathedral_bg_1795873673358.jpg';
import cryovainCavernaBg from '../assets/images/cryovain_caverna_espaciosa_1794919200004.jpg';
import prometeoCharredBg from '../assets/images/prometeo_charred_village_bg_1795856509132.jpg';
import edacornMoonlitBg from '../assets/images/edacorn_emerald_sky_bg_1795867835101.jpg';
import sanctumGateBg from '../assets/images/sanctum_gate_chamber_1795780370738.jpg';
import arlemTimberBg from '../assets/images/arlem_ferton_stable_bg_1795863948177.jpg';
import perseoTundraBg from '../assets/images/perseo_tundra_bg_1795853175461.jpg';
import kaironMoonlitBg from '../assets/images/kairon_edo_village_bg_1795862419629.jpg';
import ragnavaldrAshRuinsBg from '../assets/images/ragnavaldr_ash_desert_bg_1795872546539.jpg';
import sanctumRevealBg from '../assets/images/sanctum_hero_reveal_bg_1795780376278.jpg';
import magorditoAbyssBg from '../assets/images/magordito_black_desert_bg_1795858917440.jpg';
import pepeForgeMinesBg from '../assets/images/pepe_erebor_mines_bg_1795866535285.jpg';
import roxanneNocturneBg from '../assets/images/roxanne_nocturne_bg_1795885079621.jpg';
import raxxarArenaBg from '../assets/images/raxxar_arena_bg_1795885894747.jpg';
import barledStageBg from '../assets/images/barled_frontier_stage_bg_1795886660986.jpg';
import mongraalColosseumBg from '../assets/images/mongraal_dwarven_colosseum_bg_1795887219619.jpg';
import stariaxAbyssBg from '../assets/images/stariax_abyss_sanctuary_bg_1795888730469.jpg';
import midasSanctuaryBg from '../assets/images/midas_golden_sanctuary_bg_1795888734016.jpg';

// Real transparent cartoon poses for all 14 roster heroes
import equipChispo from '../assets/images/hero_equip_chispo_deez.webp';
import ultChispo from '../assets/images/hero_ult_chispo_deez.webp';
import vfxChispo from '../assets/images/vfx_np_chispo_deez.webp';

import equipKurogame from '../assets/images/hero_equip_kurogame.webp';
import ultKurogame from '../assets/images/hero_ult_kurogame.webp';
import vfxKurogame from '../assets/images/vfx_np_kurogame.webp';

import equipGromock from '../assets/images/hero_equip_gromock.webp';
import ultGromock from '../assets/images/hero_ult_gromock.webp';
import vfxGromock from '../assets/images/vfx_np_gromock.webp';

import equipGiovani from '../assets/images/hero_equip_giovani.webp';
import ultGiovani from '../assets/images/hero_ult_giovani.webp';
import vfxGiovani from '../assets/images/vfx_np_giovani.webp';

import equipElBaron from '../assets/images/hero_equip_el_baron.webp';
import ultElBaron from '../assets/images/hero_ult_el_baron.webp';
import vfxElBaron from '../assets/images/vfx_np_el_baron.webp';

import equipWidow from '../assets/images/hero_equip_widow.webp';
import ultWidow from '../assets/images/hero_ult_widow.webp';
import vfxWidow from '../assets/images/vfx_np_widow.webp';

import equipBarled from '../assets/images/hero_equip_barled.webp';
import ultBarled from '../assets/images/hero_ult_barled.webp';
import vfxBarled from '../assets/images/vfx_np_barled.webp';

import equipSmurph from '../assets/images/hero_equip_smurph_draco.webp';
import ultSmurph from '../assets/images/hero_ult_smurph_draco.webp';
import vfxSmurph from '../assets/images/vfx_np_smurph_draco.webp';

import equipAlma from '../assets/images/hero_equip_alma_fellas.webp';
import ultAlma from '../assets/images/hero_ult_alma_fellas.webp';
import vfxAlma from '../assets/images/vfx_np_alma_fellas.webp';

import equipRoxanne from '../assets/images/hero_equip_roxanne.webp';
import ultRoxanne from '../assets/images/hero_ult_roxanne.webp';
import vfxRoxanne from '../assets/images/vfx_np_roxanne.webp';

import equipRaxxar from '../assets/images/hero_equip_raxxar.webp';
import ultRaxxar from '../assets/images/hero_ult_raxxar.webp';

import equipMidas from '../assets/images/hero_equip_midas_nina.webp';
import ultMidas from '../assets/images/hero_ult_midas_nina.webp';
import vfxMidas from '../assets/images/vfx_np_midas_nina.webp';

import equipStariax from '../assets/images/hero_equip_stariax.webp';
import ultStariax from '../assets/images/hero_ult_stariax.webp';

import equipMongraal from '../assets/images/hero_equip_mongraal.webp';
import ultMongraal from '../assets/images/hero_ult_mongraal.webp';

import equipLymeir from '../assets/images/hero_equip_lymeir.webp';
import ultLymeir from '../assets/images/hero_ult_lymeir.webp';
import vfxLymeir from '../assets/images/vfx_np_lymeir.webp';

export type RosterBespokeChoreography =
  | 'sky_hammer_judgment'
  | 'glacier_claw_blitz'
  | 'chieftain_toxic_cleave'
  | 'shadow_feather_barrage'
  | 'debt_vortex_execution'
  | 'venom_web_ambush'
  | 'neon_oud_crescendo'
  | 'dragon_storm_breath'
  | 'blizzard_twin_daggers'
  | 'rose_lyre_estocada'
  | 'hexblade_chains_verdict'
  | 'golden_soul_blade'
  | 'abyss_pirouette_flurry'
  | 'heavy_lead_barrage';

export interface HeroBespokeCinematicSpec {
  heroId: string;
  stageAlt: string;
  cutinTag: string;
  truenameSubTag: string;
  barrageTag: string;
  damageLabel: string;
  choreography: RosterBespokeChoreography;
  backgroundImg: string;
  /** Static background color grading so every hero's stage matches their world & magic color */
  bgFilter?: string;
  poseReady: string;
  poseUlt: string;
  poseAction: string;
  /** Primary painted VFX sprite (optional when pure 60fps canvas ritual is used, e.g., Raxxar Hexblade) */
  vfxSprite?: string;
  secondaryVfxSprite?: string;
  projectileSprite?: string;
  levitates?: boolean;
  /** Close-up crop focal point inside the smashcut frame */
  closeupObjectPosition: string;
  washCutin: string;
  washSmashcut: string;
  washBarrage: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    deep: string;
    particleA: string;
    particleB: string;
    particleC: string;
    smashBand: string;
    whiteFlashGlow: string;
    whiteFlashBar: string;
    whiteFlashTitle: string;
    whiteFlashSub: string;
    whiteFlashNum: string;
    whiteFlashShadow: string;
  };
}

export const HERO_BESPOKE_CINEMATICS: Record<string, HeroBespokeCinematicSpec> = {
  chispo_deez: {
    heroId: 'chispo_deez',
    stageAlt: 'Catedral-forja celestial enana de Chispo Deez',
    cutinTag: 'PALADÍN ENANO ALADO · SAGRADO',
    truenameSubTag: 'SENTENCIA RADIANTE',
    barrageTag: 'MARTILLO CELESTIAL · JUICIO',
    damageLabel: 'DAÑO RADIANTE',
    choreography: 'sky_hammer_judgment',
    backgroundImg: chispoCathedralBg,
    poseReady: equipChispo,
    poseUlt: ultChispo,
    poseAction: ultChispo,
    vfxSprite: vfxChispo,
    levitates: true,
    closeupObjectPosition: '50% 24%',
    washCutin:
      'radial-gradient(circle at 50% 38%, rgba(254,240,138,0.16) 0%, rgba(180,83,9,0.22) 58%, rgba(12,7,3,0.72) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(253,224,71,0.34) 0%, rgba(217,119,6,0.3) 50%, rgba(14,8,2,0.82) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 45%, rgba(254,249,195,0.28) 0%, rgba(245,158,11,0.2) 50%, rgba(12,7,3,0.68) 100%)',
    colors: {
      primary: '#f59e0b',
      secondary: '#fef08a',
      accent: '#fffbeb',
      deep: '#78350f',
      particleA: '#fef08a',
      particleB: '#f59e0b',
      particleC: '#ffffff',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.84) 26%, rgba(254,240,138,0.86) 62%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(217,119,6,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #fbbf24 24%, #92400e 50%, #fde047 76%, transparent 100%)',
      whiteFlashTitle: '#b45309',
      whiteFlashSub: '#78350f',
      whiteFlashNum: '#2a1203',
      whiteFlashShadow: '0 3px 0 rgba(251,191,36,0.56), 0 0 26px rgba(245,158,11,0.44)',
    },
  },

  kurogame: {
    heroId: 'kurogame',
    stageAlt: 'Manantiales termales glaciales sagrados de Kurogame',
    cutinTag: 'GUARDIÁN LEONIN · SAGRADO',
    truenameSubTag: 'ZARPAZO DEL GLACIAR',
    barrageTag: 'FURIA PRIMITIVA · RELÁMPAGO',
    damageLabel: 'DAÑO SÍSMICO',
    choreography: 'glacier_claw_blitz',
    backgroundImg: cryovainCavernaBg,
    bgFilter: 'saturate(1.18) contrast(1.06)',
    poseReady: equipKurogame,
    poseUlt: ultKurogame,
    poseAction: ultKurogame,
    vfxSprite: vfxKurogame,
    closeupObjectPosition: '50% 22%',
    washCutin:
      'radial-gradient(circle at 50% 44%, rgba(56,189,248,0.18) 0%, rgba(30,58,138,0.28) 58%, rgba(4,9,20,0.74) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.34) 0%, rgba(250,204,21,0.26) 52%, rgba(4,10,22,0.82) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(56,189,248,0.26) 0%, rgba(234,179,8,0.2) 48%, rgba(4,10,22,0.68) 100%)',
    colors: {
      primary: '#38bdf8',
      secondary: '#fde047',
      accent: '#f0f9ff',
      deep: '#0c4a6e',
      particleA: '#38bdf8',
      particleB: '#fde047',
      particleC: '#e0f2fe',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(14,165,233,0.84) 28%, rgba(253,224,71,0.78) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(56,189,248,0.3) 0%, rgba(234,179,8,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #0369a1 50%, #facc15 76%, transparent 100%)',
      whiteFlashTitle: '#0369a1',
      whiteFlashSub: '#1e3a8a',
      whiteFlashNum: '#082038',
      whiteFlashShadow: '0 3px 0 rgba(250,204,21,0.52), 0 0 26px rgba(56,189,248,0.42)',
    },
  },

  gromock: {
    heroId: 'gromock',
    stageAlt: 'Páramos tribales sangrientos y bruma tóxica de Gromock',
    cutinTag: 'CACIQUE ORCO · BÁRBARO',
    truenameSubTag: 'FURIA DE LA TRIBU',
    barrageTag: 'GRITO DE GUERRA TÓXICO',
    damageLabel: 'DAÑO ÁCIDO',
    choreography: 'chieftain_toxic_cleave',
    backgroundImg: prometeoCharredBg,
    bgFilter: 'hue-rotate(-14deg) saturate(1.1) brightness(0.86)',
    poseReady: equipGromock,
    poseUlt: ultGromock,
    poseAction: ultGromock,
    vfxSprite: vfxGromock,
    closeupObjectPosition: '50% 20%',
    washCutin:
      'radial-gradient(circle at 50% 46%, rgba(220,38,38,0.22) 0%, rgba(101,163,13,0.18) 54%, rgba(12,6,6,0.76) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(239,68,68,0.38) 0%, rgba(132,204,22,0.26) 52%, rgba(12,4,4,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 50%, rgba(132,204,22,0.28) 0%, rgba(220,38,38,0.24) 48%, rgba(12,6,6,0.72) 100%)',
    colors: {
      primary: '#ef4444',
      secondary: '#a3e635',
      accent: '#fef2f2',
      deep: '#7f1d1d',
      particleA: '#84cc16',
      particleB: '#ef4444',
      particleC: '#d9f99d',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.85) 26%, rgba(132,204,22,0.78) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(239,68,68,0.28) 0%, rgba(132,204,22,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #ef4444 24%, #7f1d1d 50%, #84cc16 76%, transparent 100%)',
      whiteFlashTitle: '#b91c1c',
      whiteFlashSub: '#3f6212',
      whiteFlashNum: '#270909',
      whiteFlashShadow: '0 3px 0 rgba(132,204,22,0.52), 0 0 26px rgba(239,68,68,0.42)',
    },
  },

  giovani: {
    heroId: 'giovani',
    stageAlt: 'Tejados góticos bajo la luna violeta de Giovani Vázquez',
    cutinTag: 'ARAKOKRA PÍCARO · GRIMORIO',
    truenameSubTag: 'SOMBRA CON PLUMAS',
    barrageTag: 'TORMENTA DE PLUMAS SOMBRÍAS',
    damageLabel: 'DAÑO NECRÓTICO',
    choreography: 'shadow_feather_barrage',
    backgroundImg: edacornMoonlitBg,
    bgFilter: 'hue-rotate(115deg) saturate(1.25) brightness(0.88)',
    poseReady: equipGiovani,
    poseUlt: ultGiovani,
    poseAction: ultGiovani,
    vfxSprite: vfxGiovani,
    closeupObjectPosition: '50% 24%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(168,85,247,0.22) 0%, rgba(88,28,135,0.34) 56%, rgba(10,4,18,0.78) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(192,132,252,0.36) 0%, rgba(126,34,206,0.34) 52%, rgba(10,3,20,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(192,132,252,0.28) 0%, rgba(107,33,168,0.26) 48%, rgba(10,3,20,0.72) 100%)',
    colors: {
      primary: '#a855f7',
      secondary: '#e879f9',
      accent: '#faf5ff',
      deep: '#581c87',
      particleA: '#c084fc',
      particleB: '#e879f9',
      particleC: '#7e22ce',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(126,34,206,0.86) 28%, rgba(232,121,249,0.78) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(168,85,247,0.3) 0%, rgba(217,70,239,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #a855f7 24%, #581c87 50%, #e879f9 76%, transparent 100%)',
      whiteFlashTitle: '#7e22ce',
      whiteFlashSub: '#581c87',
      whiteFlashNum: '#24073b',
      whiteFlashShadow: '0 3px 0 rgba(232,121,249,0.52), 0 0 26px rgba(168,85,247,0.42)',
    },
  },

  el_baron: {
    heroId: 'el_baron',
    stageAlt: 'Cámara clandestina del Mercado Negro de El Barón',
    cutinTag: 'SEÑOR DEL MERCADO NEGRO · HECHICERO',
    truenameSubTag: 'PACTO DEL UMBRAL',
    barrageTag: 'COBRO DE DEUDAS ETERNAS',
    damageLabel: 'DAÑO NECRÓTICO',
    choreography: 'debt_vortex_execution',
    backgroundImg: sanctumGateBg,
    bgFilter: 'hue-rotate(112deg) saturate(1.35) brightness(0.84)',
    poseReady: equipElBaron,
    poseUlt: ultElBaron,
    poseAction: ultElBaron,
    vfxSprite: vfxElBaron,
    closeupObjectPosition: '50% 20%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(190,24,93,0.22) 0%, rgba(88,28,135,0.34) 56%, rgba(10,3,14,0.8) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(219,39,119,0.34) 0%, rgba(107,33,168,0.36) 52%, rgba(8,2,12,0.86) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(236,72,153,0.28) 0%, rgba(126,34,206,0.28) 48%, rgba(8,2,14,0.74) 100%)',
    colors: {
      primary: '#db2777',
      secondary: '#c084fc',
      accent: '#fdf2f8',
      deep: '#500724',
      particleA: '#c084fc',
      particleB: '#f43f5e',
      particleC: '#fbbf24',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(131,24,67,0.88) 26%, rgba(168,85,247,0.82) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(168,85,247,0.3) 0%, rgba(219,39,119,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #c084fc 24%, #500724 50%, #f43f5e 76%, transparent 100%)',
      whiteFlashTitle: '#9d174d',
      whiteFlashSub: '#581c87',
      whiteFlashNum: '#260418',
      whiteFlashShadow: '0 3px 0 rgba(192,132,252,0.52), 0 0 26px rgba(219,39,119,0.42)',
    },
  },

  widow: {
    heroId: 'widow',
    stageAlt: 'Galerías subterráneas venenosas de la Infraoscuridad de Widow',
    cutinTag: 'ASESINA DROW · VENENO',
    truenameSubTag: 'PONZOÑA DE LAS GALERÍAS',
    barrageTag: 'TELARAÑA PARALIZANTE',
    damageLabel: 'DAÑO DE VENENO',
    choreography: 'venom_web_ambush',
    backgroundImg: sanctumGateBg,
    bgFilter: 'hue-rotate(-24deg) saturate(1.38) brightness(0.82)',
    poseReady: equipWidow,
    poseUlt: ultWidow,
    poseAction: ultWidow,
    vfxSprite: vfxWidow,
    closeupObjectPosition: '50% 22%',
    washCutin:
      'radial-gradient(circle at 50% 44%, rgba(34,197,94,0.2) 0%, rgba(6,78,59,0.36) 56%, rgba(2,12,8,0.8) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(74,222,128,0.34) 0%, rgba(21,128,61,0.34) 52%, rgba(2,10,6,0.86) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(74,222,128,0.28) 0%, rgba(22,163,74,0.22) 48%, rgba(2,12,8,0.74) 100%)',
    colors: {
      primary: '#22c55e',
      secondary: '#86efac',
      accent: '#f0fdf4',
      deep: '#14532d',
      particleA: '#4ade80',
      particleB: '#22c55e',
      particleC: '#bbf7d0',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(21,128,61,0.86) 26%, rgba(74,222,128,0.82) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(34,197,94,0.3) 0%, rgba(16,185,129,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #4ade80 24%, #14532d 50%, #22c55e 76%, transparent 100%)',
      whiteFlashTitle: '#15803d',
      whiteFlashSub: '#14532d',
      whiteFlashNum: '#052e16',
      whiteFlashShadow: '0 3px 0 rgba(74,222,128,0.52), 0 0 26px rgba(34,197,94,0.42)',
    },
  },

  barled: {
    heroId: 'barled',
    stageAlt: 'Escenario nocturno de taberna fronteriza de Barled',
    cutinTag: 'BARDO DE LA FRONTERA · ARCANO',
    truenameSubTag: 'OUD DE LA FRONTERA',
    barrageTag: 'SONRISA DEL DESTINO · NEÓN',
    damageLabel: 'DAÑO DE FUERZA',
    choreography: 'neon_oud_crescendo',
    backgroundImg: barledStageBg,
    poseReady: equipBarled,
    poseUlt: ultBarled,
    poseAction: ultBarled,
    vfxSprite: vfxBarled,
    closeupObjectPosition: '50% 20%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(236,72,153,0.22) 0%, rgba(6,182,212,0.2) 56%, rgba(8,4,18,0.76) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.32) 0%, rgba(34,211,238,0.3) 54%, rgba(8,4,18,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 66% 48%, rgba(236,72,153,0.28) 0%, rgba(34,211,238,0.24) 48%, rgba(8,4,18,0.7) 100%)',
    colors: {
      primary: '#ec4899',
      secondary: '#22d3ee',
      accent: '#fdf4ff',
      deep: '#831843',
      particleA: '#f472b6',
      particleB: '#22d3ee',
      particleC: '#e879f9',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(236,72,153,0.86) 26%, rgba(34,211,238,0.82) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(236,72,153,0.28) 0%, rgba(34,211,238,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #ec4899 24%, #831843 50%, #22d3ee 76%, transparent 100%)',
      whiteFlashTitle: '#be185d',
      whiteFlashSub: '#0e7490',
      whiteFlashNum: '#2d0620',
      whiteFlashShadow: '0 3px 0 rgba(34,211,238,0.52), 0 0 26px rgba(236,72,153,0.42)',
    },
  },

  smurph_draco: {
    heroId: 'smurph_draco',
    stageAlt: 'Picos tormentosos de relámpagos dracónicos de Smurph Draco',
    cutinTag: 'HECHICERO DRACÓNIDO · ARCANO',
    truenameSubTag: 'TEMPESTAD DEL DRAGÓN',
    barrageTag: 'ALIENTO DE RAYO Y FUEGO',
    damageLabel: 'DAÑO DE RAYO',
    choreography: 'dragon_storm_breath',
    backgroundImg: perseoTundraBg,
    bgFilter: 'hue-rotate(12deg) saturate(1.25) contrast(1.1) brightness(0.84)',
    poseReady: equipSmurph,
    poseUlt: ultSmurph,
    poseAction: ultSmurph,
    vfxSprite: vfxSmurph,
    levitates: true,
    closeupObjectPosition: '50% 24%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.22) 0%, rgba(234,88,12,0.18) 54%, rgba(5,10,20,0.76) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.36) 0%, rgba(249,115,22,0.3) 54%, rgba(5,10,22,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(56,189,248,0.28) 0%, rgba(249,115,22,0.26) 48%, rgba(5,10,22,0.7) 100%)',
    colors: {
      primary: '#38bdf8',
      secondary: '#fb923c',
      accent: '#f0f9ff',
      deep: '#0c4a6e',
      particleA: '#38bdf8',
      particleB: '#f97316',
      particleC: '#fef08a',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(14,165,233,0.86) 26%, rgba(249,115,22,0.84) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(56,189,248,0.3) 0%, rgba(249,115,22,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #0369a1 50%, #f97316 76%, transparent 100%)',
      whiteFlashTitle: '#0284c7',
      whiteFlashSub: '#c2410c',
      whiteFlashNum: '#091f36',
      whiteFlashShadow: '0 3px 0 rgba(249,115,22,0.52), 0 0 26px rgba(56,189,248,0.44)',
    },
  },

  alma_fellas: {
    heroId: 'alma_fellas',
    stageAlt: 'Grietas heladas de la ventisca turquesa de Alma Fellas',
    cutinTag: 'ARAKOKRA CAZADORA · VENTISCA',
    truenameSubTag: 'VENTISCA DEL BÚHO',
    barrageTag: 'EMBOSCADA DE DAGAS GEMELAS',
    damageLabel: 'DAÑO CORTANTE',
    choreography: 'blizzard_twin_daggers',
    backgroundImg: perseoTundraBg,
    bgFilter: 'hue-rotate(-28deg) saturate(1.18) brightness(0.92)',
    poseReady: equipAlma,
    poseUlt: ultAlma,
    poseAction: ultAlma,
    vfxSprite: vfxAlma,
    closeupObjectPosition: '50% 28%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(45,212,191,0.2) 0%, rgba(15,118,110,0.26) 56%, rgba(4,14,18,0.74) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(94,234,212,0.34) 0%, rgba(13,148,136,0.32) 52%, rgba(4,14,18,0.82) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(94,234,212,0.28) 0%, rgba(20,184,166,0.22) 48%, rgba(4,14,18,0.68) 100%)',
    colors: {
      primary: '#2dd4bf',
      secondary: '#a7f3d0',
      accent: '#f0fdfa',
      deep: '#115e59',
      particleA: '#5eead4',
      particleB: '#a7f3d0',
      particleC: '#ffffff',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(13,148,136,0.86) 26%, rgba(167,243,208,0.82) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(45,212,191,0.3) 0%, rgba(16,185,129,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #2dd4bf 24%, #115e59 50%, #6ee7b7 76%, transparent 100%)',
      whiteFlashTitle: '#0f766e',
      whiteFlashSub: '#115e59',
      whiteFlashNum: '#042f2e',
      whiteFlashShadow: '0 3px 0 rgba(94,234,212,0.52), 0 0 26px rgba(20,184,166,0.4)',
    },
  },

  roxanne: {
    heroId: 'roxanne',
    stageAlt: 'Salón nocturno encantado de pétalos rosados de Roxanne',
    cutinTag: 'BARDA VULPIN · LIRA Y RAPIER',
    truenameSubTag: 'NOCTURNO CARMÍN',
    barrageTag: 'SINFONÍA RESONANTE · ESTOCADA',
    damageLabel: 'DAÑO PSÍQUICO',
    choreography: 'rose_lyre_estocada',
    backgroundImg: roxanneNocturneBg,
    poseReady: equipRoxanne,
    poseUlt: ultRoxanne,
    poseAction: ultRoxanne,
    vfxSprite: vfxRoxanne,
    closeupObjectPosition: '50% 22%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(244,114,182,0.22) 0%, rgba(157,23,77,0.3) 56%, rgba(14,4,12,0.76) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(244,114,182,0.36) 0%, rgba(250,204,21,0.22) 52%, rgba(14,4,12,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(244,114,182,0.28) 0%, rgba(236,72,153,0.24) 48%, rgba(14,4,12,0.7) 100%)',
    colors: {
      primary: '#ec4899',
      secondary: '#fbcfe8',
      accent: '#fff1f2',
      deep: '#831843',
      particleA: '#f472b6',
      particleB: '#fde047',
      particleC: '#fbcfe8',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(219,39,119,0.86) 26%, rgba(253,224,71,0.76) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(244,114,182,0.3) 0%, rgba(219,39,119,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #f472b6 24%, #831843 50%, #fde047 76%, transparent 100%)',
      whiteFlashTitle: '#be185d',
      whiteFlashSub: '#831843',
      whiteFlashNum: '#30051c',
      whiteFlashShadow: '0 3px 0 rgba(244,114,182,0.52), 0 0 26px rgba(236,72,153,0.42)',
    },
  },

  raxxar: {
    heroId: 'raxxar',
    stageAlt: 'Volcán infernal bajo llamas rojo intenso de Raxxar',
    cutinTag: 'CONTRAATAQUE INFERNAL · JUICIO DEL DEDO',
    truenameSubTag: 'JUICIO DEL DEDO INFERNAL',
    barrageTag: 'CONTRAATAQUE · LLAMAS ROJO INTENSO',
    damageLabel: 'DAÑO DE FUEGO',
    choreography: 'hexblade_chains_verdict',
    backgroundImg: raxxarArenaBg,
    poseReady: equipRaxxar,
    poseUlt: ultRaxxar,
    poseAction: ultRaxxar,
    closeupObjectPosition: '50% 24%',
    washCutin:
      'radial-gradient(circle at 50% 46%, rgba(220,38,38,0.28) 0%, rgba(153,27,27,0.22) 54%, rgba(8,2,2,0.82) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(239,68,68,0.42) 0%, rgba(185,28,28,0.32) 54%, rgba(8,2,2,0.86) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(239,68,68,0.38) 0%, rgba(153,27,27,0.28) 50%, rgba(8,2,2,0.78) 100%)',
    colors: {
      primary: '#ef4444',
      secondary: '#f97316',
      accent: '#fef2f2',
      deep: '#7f1d1d',
      particleA: '#ef4444',
      particleB: '#dc2626',
      particleC: '#fb923c',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.92) 26%, rgba(249,115,22,0.78) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(239,68,68,0.36) 0%, rgba(185,28,28,0.18) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #ef4444 24%, #7f1d1d 50%, #f97316 76%, transparent 100%)',
      whiteFlashTitle: '#b91c1c',
      whiteFlashSub: '#7f1d1d',
      whiteFlashNum: '#270505',
      whiteFlashShadow: '0 3px 0 rgba(249,115,22,0.5), 0 0 26px rgba(239,68,68,0.52)',
    },
  },

  midas_nina: {
    heroId: 'midas_nina',
    stageAlt: 'Santuario celestial de mármol blanco y oro puro de Midas Niña',
    cutinTag: 'DIOSA RENACIDA · ALMA ÁUREA',
    truenameSubTag: 'ESPADA DE ORO DIVINO',
    barrageTag: 'DESPERTAR DEL ALMA ÁUREA',
    damageLabel: 'DAÑO RADIANTE',
    choreography: 'golden_soul_blade',
    backgroundImg: midasSanctuaryBg,
    poseReady: equipMidas,
    poseUlt: ultMidas,
    poseAction: ultMidas,
    vfxSprite: vfxMidas,
    levitates: true,
    closeupObjectPosition: '50% 24%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(254,249,195,0.24) 0%, rgba(234,179,8,0.22) 54%, rgba(14,10,2,0.7) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(254,240,138,0.4) 0%, rgba(217,119,6,0.28) 54%, rgba(16,10,2,0.8) 100%)',
    washBarrage:
      'radial-gradient(circle at 66% 46%, rgba(254,249,195,0.32) 0%, rgba(250,204,21,0.24) 48%, rgba(14,10,2,0.66) 100%)',
    colors: {
      primary: '#eab308',
      secondary: '#fef08a',
      accent: '#fefce8',
      deep: '#854d0e',
      particleA: '#fef08a',
      particleB: '#facc15',
      particleC: '#ffffff',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(234,179,8,0.86) 26%, rgba(254,249,195,0.88) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(250,204,21,0.36) 0%, rgba(234,179,8,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #facc15 24%, #854d0e 50%, #fef08a 76%, transparent 100%)',
      whiteFlashTitle: '#a16207',
      whiteFlashSub: '#713f12',
      whiteFlashNum: '#291702',
      whiteFlashShadow: '0 3px 0 rgba(250,204,21,0.6), 0 0 28px rgba(234,179,8,0.46)',
    },
  },

  stariax: {
    heroId: 'stariax',
    stageAlt: 'Puente gótico suspendido sobre el abismo carmesí bajo luna sangrienta de Stariax',
    cutinTag: 'GUERRERA TIEFLING · FILO DEL ABISMO',
    truenameSubTag: 'PIRUETA DE DAGAS GEMELAS',
    barrageTag: 'EJECUCIÓN DEL ABISMO',
    damageLabel: 'DAÑO CORTANTE',
    choreography: 'abyss_pirouette_flurry',
    backgroundImg: stariaxAbyssBg,
    poseReady: equipStariax,
    poseUlt: ultStariax,
    poseAction: '/assets/combat/stariax_cast_pirueta.webp',
    vfxSprite: '/assets/combat/stariax_vfx_pirueta.webp',
    secondaryVfxSprite: '/assets/combat/stariax_vfx_slash.webp',
    closeupObjectPosition: '50% 20%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(225,29,72,0.22) 0%, rgba(134,25,143,0.3) 56%, rgba(12,3,12,0.78) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(244,63,94,0.36) 0%, rgba(192,38,211,0.32) 52%, rgba(12,3,12,0.84) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(244,63,94,0.28) 0%, rgba(217,70,239,0.24) 48%, rgba(12,3,12,0.72) 100%)',
    colors: {
      primary: '#e11d48',
      secondary: '#f0abfc',
      accent: '#fff1f2',
      deep: '#881337',
      particleA: '#fb7185',
      particleB: '#e879f9',
      particleC: '#fda4af',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(225,29,72,0.88) 26%, rgba(217,70,239,0.8) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(225,29,72,0.3) 0%, rgba(217,70,239,0.14) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #f43f5e 24%, #881337 50%, #e879f9 76%, transparent 100%)',
      whiteFlashTitle: '#be123c',
      whiteFlashSub: '#86198f',
      whiteFlashNum: '#2d0615',
      whiteFlashShadow: '0 3px 0 rgba(232,121,249,0.5), 0 0 26px rgba(225,29,72,0.44)',
    },
  },

  mongraal: {
    heroId: 'mongraal',
    stageAlt: 'Coliseo monumental enano inspirado en Númenor bajo el cielo al atardecer de Mongraal',
    cutinTag: 'TIEFLING GUNSLINGER · PLOMO PESADO',
    truenameSubTag: 'CALIBRE DE EJECUCIÓN',
    barrageTag: 'DESCARGA FINAL · QUEMARROPA',
    damageLabel: 'DAÑO PERFORANTE',
    choreography: 'heavy_lead_barrage',
    backgroundImg: mongraalColosseumBg,
    poseReady: equipMongraal,
    poseUlt: ultMongraal,
    poseAction: '/assets/combat/mongraal_attack.webp',
    vfxSprite: '/assets/combat/mongraal_vfx_bang.webp',
    secondaryVfxSprite: '/assets/combat/mongraal_vfx_muzzle.webp',
    projectileSprite: '/assets/combat/mongraal_vfx_bullet.webp',
    closeupObjectPosition: '50% 22%',
    washCutin:
      'radial-gradient(circle at 50% 44%, rgba(249,115,22,0.22) 0%, rgba(153,27,27,0.32) 56%, rgba(14,5,3,0.78) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(251,146,60,0.38) 0%, rgba(220,38,38,0.34) 52%, rgba(14,4,2,0.86) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(251,146,60,0.3) 0%, rgba(220,38,38,0.24) 48%, rgba(14,5,3,0.74) 100%)',
    colors: {
      primary: '#f97316',
      secondary: '#fde047',
      accent: '#fff7ed',
      deep: '#9a3412',
      particleA: '#fb923c',
      particleB: '#ef4444',
      particleC: '#fef08a',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(220,38,38,0.88) 26%, rgba(249,115,22,0.86) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(249,115,22,0.32) 0%, rgba(220,38,38,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #fb923c 24%, #9a3412 50%, #ef4444 76%, transparent 100%)',
      whiteFlashTitle: '#c2410c',
      whiteFlashSub: '#991b1b',
      whiteFlashNum: '#270903',
      whiteFlashShadow: '0 3px 0 rgba(251,146,60,0.54), 0 0 26px rgba(220,38,38,0.44)',
    },
  },

  lymeir: {
    heroId: 'lymeir',
    stageAlt: 'Santuario astral del Consejo Omega bajo el fulgor del farol de Lymeir',
    cutinTag: 'MAGO ARAKOKRA · GRIMORIO TRICOLOR',
    truenameSubTag: 'FAROL DE TRES GEMAS',
    barrageTag: 'JUICIO DEL FAROL ASTRAL',
    damageLabel: 'DAÑO ARCANO',
    choreography: 'shadow_feather_barrage',
    backgroundImg: sanctumRevealBg,
    bgFilter: 'hue-rotate(155deg) saturate(1.2) brightness(0.86)',
    poseReady: equipLymeir,
    poseUlt: ultLymeir,
    poseAction: '/assets/combat/lymeir_cast.webp',
    vfxSprite: vfxLymeir,
    projectileSprite: '/assets/combat/lymeir_vfx_saeta.webp',
    closeupObjectPosition: '50% 22%',
    washCutin:
      'radial-gradient(circle at 50% 42%, rgba(34,211,238,0.24) 0%, rgba(14,116,144,0.34) 56%, rgba(4,16,24,0.8) 100%)',
    washSmashcut:
      'radial-gradient(circle at 50% 42%, rgba(251,191,36,0.34) 0%, rgba(34,211,238,0.32) 52%, rgba(4,14,22,0.86) 100%)',
    washBarrage:
      'radial-gradient(circle at 68% 48%, rgba(34,211,238,0.28) 0%, rgba(251,191,36,0.22) 48%, rgba(4,14,22,0.74) 100%)',
    colors: {
      primary: '#22d3ee',
      secondary: '#fbbf24',
      accent: '#ecfeff',
      deep: '#0e7490',
      particleA: '#38bdf8',
      particleB: '#fbbf24',
      particleC: '#34d399',
      smashBand:
        'linear-gradient(90deg, transparent 0%, rgba(14,116,144,0.88) 26%, rgba(251,191,36,0.82) 64%, transparent 100%)',
      whiteFlashGlow:
        'radial-gradient(circle, rgba(34,211,238,0.32) 0%, rgba(251,191,36,0.16) 48%, transparent 72%)',
      whiteFlashBar:
        'linear-gradient(90deg, transparent 0%, #22d3ee 24%, #0e7490 50%, #fbbf24 76%, transparent 100%)',
      whiteFlashTitle: '#0e7490',
      whiteFlashSub: '#b45309',
      whiteFlashNum: '#042f2e',
      whiteFlashShadow: '0 3px 0 rgba(251,191,36,0.52), 0 0 26px rgba(34,211,238,0.44)',
    },
  },
};

export const ROSTER_BESPOKE_HERO_IDS = new Set<string>(Object.keys(HERO_BESPOKE_CINEMATICS));
