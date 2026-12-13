export type HeroAaaVfxMode =
  | 'soul_tempest'          // Magordito: swirling aquamarine screaming souls, wavy ectoplasm tails, skulls & chains
  | 'gunfire_barrage'       // Kairon: blazing revolver bullets, tracer beams, brass casings, muzzle flashes + final steel slash
  | 'heavy_gatling'         // Mongraal: heavy-caliber molten slugs, red tactical lock reticles, craters & shell blasts
  | 'dual_inferno'          // Prometeo: roaring crimson-orange & cursed emerald-green curling flames, fireballs & twin embers
  | 'glacial_shatter'       // Perseo: erupting faceted cyan ice spikes, spinning snowflakes & 360 crystal shatters
  | 'musical_symphony'      // Barled: undulating glowing neon staves, launching notes/clefs & equalizer pulse rings
  | 'musical_rapier'        // Arlem Diaz: turquoise-gold musical staves & notes + blindingly fast rapier thrust streaks
  | 'musical_rose'          // Roxanne: golden lyre waves, pink notes, hypnotic charm rings & swirling rose petals
  | 'dragon_lightning_fire' // Smurph Draco: recursive forked cyan lightning bolts + roaring orange dragonfire plumes
  | 'nordic_thunder'        // Sven: massive vertical sky-blue thunderbolts + expanding golden Viking rune rings
  | 'beast_claw_thunder'    // Kurogame: ferocious triple electric lion-claw ribbons + golden seismic impact cracks
  | 'starfall_cosmos'       // Aeliana: diagonal blazing sapphire shooting stars, zodiac rings & constellation bursts
  | 'arcane_codex'          // Whisky: orbiting golden grimoire pages, layered astrolabe rings & indigo star beams
  | 'divine_hammer_wings'   // Chispo Deez: vertical golden heavenly light shafts, soaring golden angel feathers & cross flares
  | 'liquid_gold_rain'      // Midas Nina: flowing molten gold ribbons, descending golden sword beams & diamond dust
  | 'royal_bastion'         // Arthorius: expanding hexagonal royal gold-blue shield barriers & holy shockwaves
  | 'cursed_chains'         // El Baron: lashing purple spectral chains, burning violet contract sparks & crimson soul drain
  | 'shadow_feathers'       // Giovani: razor-sharp dark-violet feather storm, shadow dagger slashes & spinning gold coins
  | 'venom_web'             // Widow: snapping neon-emerald spider-web laser strands, poison darts & toxic droplets
  | 'alchemy_hexblade'      // Raxxar: bubbling corrosive emerald acid clouds, shattering vials & crimson hexblade slashes
  | 'toxic_war_roar'        // Gromock: jagged crimson sonic war-roar waves, flying bone spikes & splashing lime acid
  | 'volcanic_cleave'       // Pepe Loux: fiery battle-axe shockwave arcs, erupting lava geysers & flying magma chunks
  | 'quarry_landslide'      // Borroco: crashing comic boulders, shattering rock debris & glowing molten fissures
  | 'frost_greatsword'      // Edacorn: heavy sweeping steel-blue greatsword crescents & shattering winter frost shards
  | 'twin_ice_rage_spears'  // Ragnavaldr: crossing turquoise ice-spear impales + roaring crimson blood-rage flames
  | 'crimson_blade_dance'   // Stariax: hyper-fast crimson-magenta acrobatic spiral ribbons & rapid multi-angle X-slashes
  | 'blizzard_daggers'      // Alma Fellas: swift mint-teal twin dagger slashes, swirling snow-owl feathers & gale streaks
  | 'stormlight_cyclone'    // Kaladin: 3D spiraling cyan tornado wind-ribbons, piercing wind-spear lances & wind-spren
  | 'shadow_bastion';       // Onan: rising twilight-indigo monolith pillars, heavy shadow-mace gravity waves & dark chains

export interface HeroAaaVfxRecipe {
  mode: HeroAaaVfxMode;
  /** Primary saturated magic hex */
  c1: string;
  /** Secondary contrasting magic hex */
  c2: string;
  /** Deep jewel shadow / ink-glow hex */
  c3: string;
  /** Luminous tinted highlight hex (never flat pure white) */
  hi: string;
  /** Dark comic outline stroke hex */
  ink: string;
}

export const HERO_AAA_VFX_RECIPES: Record<string, HeroAaaVfxRecipe> = {
  magordito: {
    mode: 'soul_tempest',
    c1: '#14b8a6',
    c2: '#00f5c4',
    c3: '#065f46',
    hi: '#99f6e4',
    ink: '#021a17',
  },
  kairon: {
    mode: 'gunfire_barrage',
    c1: '#f97316',
    c2: '#fbbf24',
    c3: '#b91c1c',
    hi: '#fef08a',
    ink: '#1f0903',
  },
  mongraal: {
    mode: 'heavy_gatling',
    c1: '#ea580c',
    c2: '#ef4444',
    c3: '#7c2d12',
    hi: '#fde047',
    ink: '#1c0602',
  },
  prometeo: {
    mode: 'dual_inferno',
    c1: '#ef4444',
    c2: '#10b981',
    c3: '#f97316',
    hi: '#fde047',
    ink: '#1a0404',
  },
  perseo: {
    mode: 'glacial_shatter',
    c1: '#06b6d4',
    c2: '#38bdf8',
    c3: '#0369a1',
    hi: '#cffafe',
    ink: '#031926',
  },
  barled: {
    mode: 'musical_symphony',
    c1: '#d946ef',
    c2: '#22d3ee',
    c3: '#f59e0b',
    hi: '#f5d0fe',
    ink: '#1b0422',
  },
  arlem_diaz: {
    mode: 'musical_rapier',
    c1: '#2dd4bf',
    c2: '#fbbf24',
    c3: '#0f766e',
    hi: '#ccfbf1',
    ink: '#041e1d',
  },
  roxanne: {
    mode: 'musical_rose',
    c1: '#ec4899',
    c2: '#fb7185',
    c3: '#fbbf24',
    hi: '#fbcfe8',
    ink: '#240415',
  },
  smurph_draco: {
    mode: 'dragon_lightning_fire',
    c1: '#0ea5e9',
    c2: '#f97316',
    c3: '#0369a1',
    hi: '#bae6fd',
    ink: '#041526',
  },
  sven: {
    mode: 'nordic_thunder',
    c1: '#38bdf8',
    c2: '#fbbf24',
    c3: '#0284c7',
    hi: '#fef08a',
    ink: '#061524',
  },
  kurogame: {
    mode: 'beast_claw_thunder',
    c1: '#0ea5e9',
    c2: '#fbbf24',
    c3: '#1d4ed8',
    hi: '#bae6fd',
    ink: '#071224',
  },
  aeliana: {
    mode: 'starfall_cosmos',
    c1: '#3b82f6',
    c2: '#6366f1',
    c3: '#38bdf8',
    hi: '#dbeafe',
    ink: '#070a24',
  },
  whisky: {
    mode: 'arcane_codex',
    c1: '#6366f1',
    c2: '#38bdf8',
    c3: '#fbbf24',
    hi: '#e0e7ff',
    ink: '#0b0824',
  },
  chispo_deez: {
    mode: 'divine_hammer_wings',
    c1: '#f59e0b',
    c2: '#fde047',
    c3: '#b45309',
    hi: '#fef9c3',
    ink: '#1f1002',
  },
  midas_nina: {
    mode: 'liquid_gold_rain',
    c1: '#eab308',
    c2: '#fde047',
    c3: '#a16207',
    hi: '#fef9c3',
    ink: '#1c1202',
  },
  arthorius: {
    mode: 'royal_bastion',
    c1: '#f59e0b',
    c2: '#3b82f6',
    c3: '#1d4ed8',
    hi: '#fef08a',
    ink: '#0a1226',
  },
  el_baron: {
    mode: 'cursed_chains',
    c1: '#9333ea',
    c2: '#db2777',
    c3: '#581c87',
    hi: '#f0abfc',
    ink: '#170321',
  },
  giovani: {
    mode: 'shadow_feathers',
    c1: '#7c3aed',
    c2: '#a855f7',
    c3: '#fbbf24',
    hi: '#e9d5ff',
    ink: '#110424',
  },
  widow: {
    mode: 'venom_web',
    c1: '#10b981',
    c2: '#4ade80',
    c3: '#a3e635',
    hi: '#d9f99d',
    ink: '#031a0f',
  },
  raxxar: {
    mode: 'alchemy_hexblade',
    c1: '#10b981',
    c2: '#ef4444',
    c3: '#a3e635',
    hi: '#bbf7d0',
    ink: '#041a10',
  },
  gromock: {
    mode: 'toxic_war_roar',
    c1: '#dc2626',
    c2: '#84cc16',
    c3: '#7f1d1d',
    hi: '#bef264',
    ink: '#1a0404',
  },
  pepe_loux: {
    mode: 'volcanic_cleave',
    c1: '#f97316',
    c2: '#fbbf24',
    c3: '#dc2626',
    hi: '#fed7aa',
    ink: '#1f0702',
  },
  borroco: {
    mode: 'quarry_landslide',
    c1: '#ea580c',
    c2: '#fbbf24',
    c3: '#78716c',
    hi: '#fde68a',
    ink: '#1c0c04',
  },
  edacorn: {
    mode: 'frost_greatsword',
    c1: '#60a5fa',
    c2: '#93c5fd',
    c3: '#1e3a8a',
    hi: '#dbeafe',
    ink: '#061224',
  },
  ragnavaldr: {
    mode: 'twin_ice_rage_spears',
    c1: '#06b6d4',
    c2: '#ef4444',
    c3: '#0e7490',
    hi: '#a5f3fc',
    ink: '#140509',
  },
  stariax: {
    mode: 'crimson_blade_dance',
    c1: '#e11d48',
    c2: '#d946ef',
    c3: '#881337',
    hi: '#fda4af',
    ink: '#1f030d',
  },
  alma_fellas: {
    mode: 'blizzard_daggers',
    c1: '#2dd4bf',
    c2: '#5eead4',
    c3: '#0f766e',
    hi: '#ccfbf1',
    ink: '#041f1e',
  },
  kaladin: {
    mode: 'stormlight_cyclone',
    c1: '#06b6d4',
    c2: '#38bdf8',
    c3: '#0284c7',
    hi: '#cffafe',
    ink: '#031726',
  },
  onan: {
    mode: 'shadow_bastion',
    c1: '#6366f1',
    c2: '#818cf8',
    c3: '#312e81',
    hi: '#c7d2fe',
    ink: '#0a0821',
  },
};

export function getHeroAaaVfxRecipe(heroId: string): HeroAaaVfxRecipe {
  return HERO_AAA_VFX_RECIPES[heroId] || HERO_AAA_VFX_RECIPES.magordito;
}
