import React, { useEffect, useState } from 'react';
import { HeroJmoCfxrCombatOverlay } from './HeroJmoCfxrCombatOverlay';
import { MagorditoSkillVfxOverlay } from './MagorditoSkillVfxOverlay';
import { preloadJmoCfxrBundle } from '../vfx/JmoCfxrWebGL2Engine';

interface DemoSkill {
  id: string;
  label: string;
  iceShield?: boolean;
  stealth?: boolean;
}

interface HeroDemoGroup {
  hero: string;
  skills: DemoSkill[];
}

const HERO_DEMO_GROUPS: HeroDemoGroup[] = [
  {
    hero: 'Kairon',
    skills: [
      { id: 'kairon_disparo_dual', label: 'Disparo Dual (Balas + Muzzle)' },
      { id: 'kairon_tiro_doble', label: 'Tiro Doble Perforante' },
      { id: 'kairon_espadazo_largo', label: 'Espadazo Largo Tech' },
    ],
  },
  {
    hero: 'Mongraal',
    skills: [
      { id: 'mongraal_tiro_normal', label: 'Tiro Normal (Rifle + Casquillo)' },
      { id: 'mongraal_cargar_y_disparar', label: 'Cargar y Disparar (Barrera + Plasma)' },
    ],
  },
  {
    hero: 'Magordito',
    skills: [
      { id: 'rayo_necrotico', label: 'Rayo Necrótico Aqua' },
      { id: 'drenar_maldiciones', label: 'Drenar Maldiciones (Enemigo→Héroe)' },
      { id: 'fortalecer_marioneta', label: 'Fortalecer Marioneta (Aura)' },
    ],
  },
  {
    hero: 'Arlem Díaz',
    skills: [
      { id: 'arlem_fuego', label: 'Estocada Solar Dorada' },
      { id: 'arlem_curacion', label: 'Curación Bárdica' },
      { id: 'arlem_rankup', label: 'Aura Rúnica + Estrellas' },
    ],
  },
  {
    hero: 'Pepe Loux',
    skills: [
      { id: 'pepe_ataque', label: 'Hachazo Pesado + Pow' },
      { id: 'pepe_remo', label: 'Remo Oceánico + Splash' },
      { id: 'pepe_escudo', label: 'Escudo Baluarte' },
    ],
  },
  {
    hero: 'Edacorn',
    skills: [
      { id: 'ataque_furtivo', label: 'Poison Sword Slash (Verde)' },
      { id: 'contraataque', label: 'Contraataque Espectral' },
      { id: 'sigilo', label: 'Sigilo Sombra', stealth: true },
    ],
  },
  {
    hero: 'Chispo Deez',
    skills: [
      { id: 'chispo_martillo', label: 'Martillo del Paladín' },
      { id: 'chispo_luz_divina', label: 'Luz Divina (Rayos + Aura)' },
      { id: 'chispo_castigo_divino', label: 'Castigo Divino (Smite)' },
      { id: 'chispo_dagas', label: 'Dagas de Luz' },
    ],
  },
  {
    hero: 'Giovani',
    skills: [
      { id: 'giovani_plumas', label: 'Plumas Sombrías' },
      { id: 'giovani_treta', label: 'Treta de Naipes' },
      { id: 'giovani_tomo', label: 'Tomo Oscuro + Almas' },
    ],
  },
  {
    hero: 'Prometeo',
    skills: [
      { id: 'prometeo_fire_bolt', label: 'Fire Bolt (PNG + NoSmoke Impact)' },
      { id: 'prometeo_espada_verde', label: 'Espada de Fuego Vil' },
      { id: 'prometeo_bola_fuego', label: 'Bola de Fuego (Fireball B No Smoke)' },
    ],
  },
  {
    hero: 'Barled',
    skills: [
      { id: 'barled_fuego_feerico', label: 'Fuego Feérico' },
      { id: 'barled_curacion', label: 'Curación + Escudo de Hojas 3D' },
      { id: 'barled_inspiracion', label: 'Inspiración Feérica' },
    ],
  },
  {
    hero: 'Raxxar',
    skills: [
      { id: 'raxxar_espada', label: 'Espadón de Fuego Carmesí' },
      { id: 'raxxar_lanza', label: 'Lanza Sangrienta' },
      { id: 'raxxar_escudo', label: 'Escudo de Fuego 3D' },
    ],
  },
  {
    hero: 'Ragnavaldr',
    skills: [
      { id: 'ragnavaldr_doble_lanza', label: 'Doble Lanza Glacial' },
      { id: 'ragnavaldr_cuchillo_hielo', label: 'Cuchillo de Hielo' },
      { id: 'ragnavaldr_furia', label: 'Furia Glacial (Ice Shield 3D)' },
    ],
  },
  {
    hero: 'Smurph Draco',
    skills: [
      { id: 'smurph_bolas_fuego', label: 'Bolas de Fuego (No Smoke)' },
      { id: 'smurph_aliento_rayo', label: 'Aliento de Rayo' },
      { id: 'smurph_aterrizaje_heroico', label: 'Aterrizaje Heroico' },
    ],
  },
  {
    hero: 'Roxanne',
    skills: [
      { id: 'roxanne_estocada', label: 'Estocada Rosa Carmesí' },
      { id: 'roxanne_velada', label: 'Velada de Pétalos' },
      { id: 'roxanne_inspiracion', label: 'Inspiración Carmesí' },
    ],
  },
  {
    hero: 'Midas Niña',
    skills: [
      { id: 'midas_toque_dorado', label: 'Toque Dorado' },
      { id: 'midas_polvo_dorado', label: 'Polvo Dorado + Estrellas' },
      { id: 'midas_espada_aurea', label: 'Espada Áurea' },
    ],
  },
  {
    hero: 'Stariax',
    skills: [
      { id: 'stariax_dagas_dobles', label: 'Dagas Dobles Venenosas' },
      { id: 'stariax_pirueta', label: 'Pirueta Tóxica 360' },
      { id: 'stariax_escupitajo', label: 'Escupitajo Cáustico' },
    ],
  },
  {
    hero: 'Perseo',
    skills: [
      { id: 'perseo_proyectil_hielo', label: 'Proyectiles de Hielo' },
      { id: 'perseo_espada_hielo', label: 'Espada de Hielo' },
      { id: 'perseo_bola_hielo', label: 'Bola de Hielo + CFXR3 Ice Shield', iceShield: true },
    ],
  },
  {
    hero: 'Lymeir',
    skills: [
      { id: 'lymeir_saeta_farol', label: 'Saeta del Farol' },
      { id: 'lymeir_grimorio_tricolor', label: 'Grimorio Tricolor' },
      { id: 'lymeir_luz_vigilante', label: 'Luz Vigilante' },
    ],
  },
  {
    hero: 'Otros / Arquetipos',
    skills: [
      { id: 'estocada_sombra', label: 'Estocada Sombra' },
      { id: 'estallido_sonico', label: 'Estallido Sónico / Pulso Mental' },
      { id: 'cataclismo_astral', label: 'Cataclismo Astral / Dios Oscuro' },
    ],
  },
];

export const JmoCfxrShowcase: React.FC = () => {
  const [heroIdx, setHeroIdx] = useState(0);
  const [skillIdx, setSkillIdx] = useState(0);
  const [tier, setTier] = useState<1 | 2 | 3>(3);
  const [vfxKey, setVfxKey] = useState(1);
  const [prefabCount, setPrefabCount] = useState(0);
  const [castPhase, setCastPhase] = useState<'charge' | 'release' | 'idle'>('charge');

  useEffect(() => {
    preloadJmoCfxrBundle().then((b) => setPrefabCount(Object.keys(b.prefabs).length));
  }, []);

  const currentHero = HERO_DEMO_GROUPS[heroIdx] ?? HERO_DEMO_GROUPS[0];
  const current = currentHero.skills[skillIdx] ?? currentHero.skills[0];

  useEffect(() => {
    setCastPhase('charge');
    const releaseMs =
      current.id === 'prometeo_bola_fuego' || current.id === 'perseo_bola_hielo' ? 200 : 120;
    const t1 = window.setTimeout(() => setCastPhase('release'), releaseMs);
    const t2 = window.setTimeout(() => setCastPhase('idle'), 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [current.id, vfxKey]);

  const demoHeroSprite =
    currentHero.hero === 'Prometeo'
      ? current.id === 'prometeo_espada_verde'
        ? '/assets/combat/prometeo_attack.webp'
        : castPhase === 'charge'
        ? '/assets/combat/prometeo_cast.webp'
        : castPhase === 'release'
        ? '/assets/combat/prometeo_cast_release_v2.webp'
        : '/assets/combat/prometeo_idle.webp'
      : currentHero.hero === 'Perseo'
      ? current.id === 'perseo_espada_hielo'
        ? '/assets/combat/perseo_attack.webp'
        : castPhase === 'charge'
        ? '/assets/combat/perseo_cast.webp'
        : castPhase === 'release'
        ? '/assets/combat/perseo_cast_release_v2.webp'
        : '/assets/combat/perseo_idle.webp'
      : null;

  const selectHero = (hIdx: number) => {
    setHeroIdx(hIdx);
    setSkillIdx(0);
    setVfxKey((k) => k + 1);
  };

  const triggerSkill = (sIdx: number) => {
    setSkillIdx(sIdx);
    setVfxKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-amber-100 flex flex-col items-center justify-center p-4 gap-3">
      <div className="text-center">
        <h1 className="text-lg font-bold tracking-wide text-amber-300">
          Unity JMO Cartoon FX Remaster · WebGL2 HDR Engine ({prefabCount} Prefabs)
        </h1>
        <p className="text-xs text-amber-200/70">
          Todos los Héroes · Hero (LEFT x=25%) → Enemy (RIGHT x=77%) · Real Unity Prefabs & CFXR Ubershader
        </p>
      </div>

      <div
        className="relative w-[420px] h-[380px] rounded-xl overflow-hidden border border-amber-500/30 shadow-2xl"
        style={{
          background: 'radial-gradient(circle at 50% 42%, #29221d 0%, #141110 70%, #090807 100%)',
        }}
      >
        <div
          className="absolute inset-x-0 bottom-0 h-[36%] opacity-35"
          style={{
            background: 'linear-gradient(to bottom, rgba(120,90,60,0.22), rgba(20,15,12,0.9))',
            borderTop: '1px solid rgba(251,191,36,0.25)',
          }}
        />
        <div className="absolute left-[25%] top-[62%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          {demoHeroSprite ? (
            <img
              src={demoHeroSprite}
              alt={currentHero.hero}
              className="h-[195px] w-auto object-contain select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.7)]"
            />
          ) : (
            <div className="w-12 h-24 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-[10px] font-bold text-amber-200">
              HÉROE
            </div>
          )}
        </div>
        <div className="absolute left-[77%] top-[62%] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div className="w-14 h-28 rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-[10px] font-bold text-rose-200">
            ENEMIGO
          </div>
        </div>

        <MagorditoSkillVfxOverlay
          skillType={current.id === 'drenar_maldiciones' ? 'drenar_maldiciones' : null}
          tier={tier}
          enemySpriteUrl="/assets/combat/arlem_orco_idle.webp"
          vfxKey={vfxKey}
        />

        <HeroJmoCfxrCombatOverlay
          skillType={current.id}
          tier={tier}
          vfxKey={vfxKey}
          isPerseoIceShielded={Boolean(current.iceShield)}
          isEdacornStealthed={Boolean(current.stealth)}
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap justify-center gap-2 max-w-[740px]">
        <button
          onClick={() => triggerSkill(skillIdx)}
          className="px-3 py-1.5 rounded-lg bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
        >
          ▶ Replay ({currentHero.hero} · {current.label})
        </button>
        {([1, 2, 3] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setTier(t);
              setVfxKey((k) => k + 1);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tier === t ? 'bg-amber-300 text-stone-950' : 'bg-stone-800 text-amber-200'
            }`}
          >
            Tier {t}
          </button>
        ))}
      </div>

      {/* Skills for selected Hero */}
      <div className="flex flex-wrap justify-center gap-2 max-w-[740px]">
        {currentHero.skills.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => triggerSkill(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              idx === skillIdx
                ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500/50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* All 18 Heroes + Archetypes Selector */}
      <div className="flex flex-wrap justify-center gap-1.5 max-w-[780px] pt-1 border-t border-stone-800">
        {HERO_DEMO_GROUPS.map((g, idx) => (
          <button
            key={g.hero}
            onClick={() => selectHero(idx)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
              idx === heroIdx
                ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                : 'bg-stone-950 border-stone-800 text-stone-400 hover:border-amber-500/40 hover:text-amber-100'
            }`}
          >
            {g.hero}
          </button>
        ))}
      </div>
    </div>
  );
};
