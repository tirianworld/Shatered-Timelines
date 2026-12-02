import vfxMagordito from '../assets/images/vfx_np_magordito.webp';
import vfxArlemDiaz from '../assets/images/vfx_np_arlem_diaz.webp';
import vfxKairon from '../assets/images/vfx_np_kairon.webp';
import vfxElBaron from '../assets/images/vfx_np_el_baron.webp';
import vfxPepeLoux from '../assets/images/vfx_np_pepe_loux.webp';
import vfxAeliana from '../assets/images/vfx_np_aeliana.webp';
import vfxPrometeo from '../assets/images/vfx_np_prometeo.webp';
import vfxEdacorn from '../assets/images/vfx_np_edacorn.webp';
import vfxRoxanne from '../assets/images/vfx_np_roxanne.webp';
import vfxRagnavaldr from '../assets/images/vfx_np_ragnavaldr.webp';
import vfxSmurphDraco from '../assets/images/vfx_np_smurph_draco.webp';
import vfxArthorius from '../assets/images/vfx_np_arthorius.webp';
import vfxBorroco from '../assets/images/vfx_np_borroco.webp';
import vfxChispoDeez from '../assets/images/vfx_np_chispo_deez.webp';
import vfxGiovani from '../assets/images/vfx_np_giovani.webp';
import vfxGromock from '../assets/images/vfx_np_gromock.webp';
import vfxWidow from '../assets/images/vfx_np_widow.webp';
import vfxSven from '../assets/images/vfx_np_sven.webp';
import vfxOnan from '../assets/images/vfx_np_onan.webp';
import vfxKurogame from '../assets/images/vfx_np_kurogame.webp';
import vfxKaladin from '../assets/images/vfx_np_kaladin.webp';
import vfxAlmaFellas from '../assets/images/vfx_np_alma_fellas.webp';
import vfxWhisky from '../assets/images/vfx_np_whisky.webp';
import vfxRaxxar from '../assets/images/vfx_np_raxxar.webp';
import vfxBarled from '../assets/images/vfx_np_barled.webp';
import vfxMidasNina from '../assets/images/vfx_np_midas_nina.webp';
import vfxPerseo from '../assets/images/vfx_np_perseo.webp';

export type HeroVfxMotionMode =
  | 'vortex_spin'
  | 'diagonal_volley'
  | 'explosive_burst'
  | 'rising_erupt'
  | 'slam_down'
  | 'cross_cleave'
  | 'harmonic_pulse'
  | 'dragon_surge'
  | 'shockwave_radiate';

export interface HeroNpVfxProfile {
  /** Unique hand-crafted transparent VFX illustration dedicated to this hero */
  textureUrl: string;
  /** GPU WebGL shader motion style tailored to this hero's artwork geometry */
  motionMode: HeroVfxMotionMode;
  /** Visual display scale inside the WebGL stage (1.0 = standard full-impact) */
  scale: number;
  /** Optional subtle heat/energy UV warp strength (0 = crisp comic lines, 1 = billowing fire/souls) */
  warpStrength: number;
}

export const HERO_NP_VFX_PROFILES: Record<string, HeroNpVfxProfile> = {
  magordito: {
    textureUrl: vfxMagordito,
    motionMode: 'vortex_spin',
    scale: 1.08,
    warpStrength: 0.72,
  },
  arlem_diaz: {
    textureUrl: vfxArlemDiaz,
    motionMode: 'harmonic_pulse',
    scale: 1.06,
    warpStrength: 0.35,
  },
  kairon: {
    textureUrl: vfxKairon,
    motionMode: 'diagonal_volley',
    scale: 1.12,
    warpStrength: 0.25,
  },
  el_baron: {
    textureUrl: vfxElBaron,
    motionMode: 'vortex_spin',
    scale: 1.08,
    warpStrength: 0.65,
  },
  pepe_loux: {
    textureUrl: vfxPepeLoux,
    motionMode: 'rising_erupt',
    scale: 1.1,
    warpStrength: 0.55,
  },
  aeliana: {
    textureUrl: vfxAeliana,
    motionMode: 'diagonal_volley',
    scale: 1.12,
    warpStrength: 0.38,
  },
  prometeo: {
    textureUrl: vfxPrometeo,
    motionMode: 'explosive_burst',
    scale: 1.14,
    warpStrength: 0.85,
  },
  edacorn: {
    textureUrl: vfxEdacorn,
    motionMode: 'cross_cleave',
    scale: 1.08,
    warpStrength: 0.3,
  },
  roxanne: {
    textureUrl: vfxRoxanne,
    motionMode: 'harmonic_pulse',
    scale: 1.08,
    warpStrength: 0.32,
  },
  ragnavaldr: {
    textureUrl: vfxRagnavaldr,
    motionMode: 'cross_cleave',
    scale: 1.08,
    warpStrength: 0.42,
  },
  smurph_draco: {
    textureUrl: vfxSmurphDraco,
    motionMode: 'dragon_surge',
    scale: 1.06,
    warpStrength: 0.58,
  },
  arthorius: {
    textureUrl: vfxArthorius,
    motionMode: 'shockwave_radiate',
    scale: 1.08,
    warpStrength: 0.24,
  },
  borroco: {
    textureUrl: vfxBorroco,
    motionMode: 'rising_erupt',
    scale: 1.1,
    warpStrength: 0.48,
  },
  chispo_deez: {
    textureUrl: vfxChispoDeez,
    motionMode: 'slam_down',
    scale: 1.12,
    warpStrength: 0.28,
  },
  giovani: {
    textureUrl: vfxGiovani,
    motionMode: 'cross_cleave',
    scale: 1.08,
    warpStrength: 0.45,
  },
  gromock: {
    textureUrl: vfxGromock,
    motionMode: 'explosive_burst',
    scale: 1.1,
    warpStrength: 0.5,
  },
  widow: {
    textureUrl: vfxWidow,
    motionMode: 'cross_cleave',
    scale: 1.06,
    warpStrength: 0.38,
  },
  sven: {
    textureUrl: vfxSven,
    motionMode: 'slam_down',
    scale: 1.08,
    warpStrength: 0.42,
  },
  onan: {
    textureUrl: vfxOnan,
    motionMode: 'slam_down',
    scale: 1.08,
    warpStrength: 0.35,
  },
  kurogame: {
    textureUrl: vfxKurogame,
    motionMode: 'cross_cleave',
    scale: 1.1,
    warpStrength: 0.4,
  },
  kaladin: {
    textureUrl: vfxKaladin,
    motionMode: 'vortex_spin',
    scale: 1.08,
    warpStrength: 0.62,
  },
  alma_fellas: {
    textureUrl: vfxAlmaFellas,
    motionMode: 'cross_cleave',
    scale: 1.08,
    warpStrength: 0.36,
  },
  whisky: {
    textureUrl: vfxWhisky,
    motionMode: 'shockwave_radiate',
    scale: 1.08,
    warpStrength: 0.42,
  },
  raxxar: {
    textureUrl: vfxRaxxar,
    motionMode: 'explosive_burst',
    scale: 1.08,
    warpStrength: 0.52,
  },
  barled: {
    textureUrl: vfxBarled,
    motionMode: 'harmonic_pulse',
    scale: 1.08,
    warpStrength: 0.36,
  },
  midas_nina: {
    textureUrl: vfxMidasNina,
    motionMode: 'slam_down',
    scale: 1.1,
    warpStrength: 0.32,
  },
  stariax: {
    textureUrl: '/assets/combat/stariax_vfx_pirueta.webp',
    motionMode: 'vortex_spin',
    scale: 1.12,
    warpStrength: 0.48,
  },
  perseo: {
    textureUrl: vfxPerseo,
    motionMode: 'rising_erupt',
    scale: 1.12,
    warpStrength: 0.36,
  },
  mongraal: {
    textureUrl: '/assets/combat/mongraal_vfx_bang.webp',
    motionMode: 'diagonal_volley',
    scale: 1.06,
    warpStrength: 0.22,
  },
};

export function getHeroNpVfxProfile(heroId: string): HeroNpVfxProfile {
  return HERO_NP_VFX_PROFILES[heroId] || HERO_NP_VFX_PROFILES.magordito;
}
