import React from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Swords, Sparkles, Compass, Shield, Flame, ChevronRight, Trophy, FlaskConical } from 'lucide-react';

export const CampView: React.FC = () => {
  const {
    gold,
    summonCrystals,
    heroes,
    team,
    setCurrentTab,
    idleEarningsAvailable,
    claimIdleEarnings,
  } = useGame();

  const activeHeroes = team
    .map((id) => heroes.find((h) => h.id === id))
    .filter(Boolean);

  const totalTeamPower = activeHeroes.reduce(
    (acc, h) => acc + (h ? h.stats.attack + h.stats.defense + Math.round(h.stats.hp / 5) : 0),
    0
  );

  return (
    <div className="relative min-h-[calc(100vh-100px)] text-stone-100">
      {/* Background Graphic */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity filter blur-[1px] pointer-events-none"
        style={{ backgroundImage: `url('/assets/backgrounds/taverna_fondo.webp')` }}
      />
      <div className="absolute inset-0 bg-[#140A05]/80 pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Hero Banner / Welcome Header */}
        <div className="relative overflow-hidden rounded-[14px] border-2 border-[#2A1407] mat-wood-oak bg-[#4A2511] p-6 sm:p-8 shadow-[inset_0_2px_0_#7C4623,0_4px_0_#160702]">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[7px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] text-[#FDE68A] text-xs font-serif font-black">
              <Flame className="w-3.5 h-3.5 text-[#E5A93B]" />
              <span>Bastión de la Guardia Helada</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-black text-[#FDE68A] tracking-tight">
              Campamento de Icespear
            </h2>
            <p className="text-sm text-[#F5DEB3] leading-relaxed">
              Los vientos aulladores del norte golpean las almenas. Reúne a los campeones de las casas nobles,
              despierta los cristales de invocación astral y defiende la frontera de las monstruosidades que acechan en la nieve.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                onClick={() => {
                  sound.playSFX('click');
                  setCurrentTab('combat');
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-[9px] mat-crimson bg-[#B93829] hover:bg-[#CE4130] text-white font-serif font-black text-sm shadow-[inset_0_2px_0_#FCA5A5,0_3px_0_#2A0B07] border-2 border-[#2A0B07] cursor-pointer active:translate-y-0.5 transition-transform"
              >
                <Swords className="w-4 h-4" />
                <span>Entrar en Combate</span>
              </button>

              <button
                onClick={() => {
                  sound.playSFX('click');
                  setCurrentTab('gacha');
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-[9px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] text-[#240F04] font-serif font-black text-sm border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] cursor-pointer active:translate-y-0.5 transition-transform"
              >
                <Sparkles className="w-4 h-4 text-[#240F04]" />
                <span>Invocar Héroes</span>
              </button>
            </div>
          </div>

          {/* Quick Idle Chest widget */}
          <div className="mt-6 sm:mt-0 sm:absolute sm:right-6 sm:top-1/2 sm:-translate-y-1/2 mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] rounded-[12px] p-4 text-center max-w-xs w-full shadow-[0_4px_0_#160702]">
            <div className="w-12 h-12 mx-auto rounded-full mat-brass bg-[#E5A93B] border-2 border-[#2A1407] flex items-center justify-center mb-2">
              <img
                src="/assets/items/moneda_de_moonhaven.webp"
                alt="Oro"
                referrerPolicy="no-referrer"
                className="w-7 h-7 object-contain shrink-0"
              />
            </div>
            <h4 className="text-xs font-serif font-black text-[#6E3E1B] uppercase tracking-wider">Tributo de la Ciudad</h4>
            <div className="text-xl font-mono font-black text-[#281004] my-1">
              +{idleEarningsAvailable} <span className="text-xs text-[#6E3E1B]">Oro</span>
            </div>
            <button
              disabled={idleEarningsAvailable <= 0}
              onClick={() => claimIdleEarnings()}
              className={`w-full py-2 rounded-[8px] border-2 text-xs font-serif font-black transition-transform ${
                idleEarningsAvailable > 0
                  ? 'mat-emerald bg-[#1D8A5A] hover:bg-[#23A36B] border-[#103824] text-white shadow-[inset_0_2px_0_#6EE7B7,0_2px_0_#0A2416] active:translate-y-0.5 cursor-pointer'
                  : 'mat-wood-dark bg-[#36190A] border-[#2A1407] text-[#B08A5E] opacity-75 cursor-not-allowed'
              }`}
            >
              {idleEarningsAvailable > 0 ? '¡Reclamar Oro!' : 'Acumulando...'}
            </button>
          </div>
        </div>

        {/* Current Active Team Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#E5A93B]" />
              <h3 className="text-xl font-serif font-black text-[#FDE68A]">Escuadrón de Vanguardia</h3>
              <span className="text-xs text-[#E8CE9F] font-mono">
                (Poder Total: <span className="text-[#FDE68A] font-black">{totalTeamPower}</span>)
              </span>
            </div>

            <button
              onClick={() => {
                sound.playSFX('click');
                setCurrentTab('heroes');
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-[7px] mat-wood-oak bg-[#4A2511] hover:bg-[#5E3219] border-2 border-[#2A1407] text-xs font-serif font-black text-[#FDE68A] shadow-[0_2px_0_#160702] cursor-pointer active:translate-y-0.5 transition-transform"
            >
              <span>Gestionar Formación</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((slotIdx) => {
              const heroId = team[slotIdx];
              const hero = heroes.find((h) => h.id === heroId);
              const posTitles = ['Posición 1: Vanguardia', 'Posición 2: Asalto', 'Posición 3: Apoyo', 'Posición 4: Retaguardia'];

              return (
                <div
                  key={slotIdx}
                  onClick={() => {
                    sound.playSFX('click');
                    setCurrentTab('heroes');
                  }}
                  className={`group relative overflow-hidden rounded-[11px] border-2 p-4 transition-transform cursor-pointer ${
                    hero
                      ? 'mat-parchment-inset bg-[#E8CE9F] border-[#2A1407] hover:-translate-y-0.5 shadow-[0_3px_0_#160702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#2A1407] border-dashed hover:border-[#8E6232]'
                  }`}
                >
                  <div className={`text-[10px] font-serif font-black uppercase tracking-wider mb-2 ${hero ? 'text-[#6E3E1B]' : 'text-[#E8CE9F]'}`}>
                    {posTitles[slotIdx]}
                  </div>

                  {hero ? (
                    <div className="flex items-center gap-3">
                      <div className="relative w-16 h-16 rounded-[8px] overflow-hidden border-2 border-[#2A1407] bg-[#1B0A03] shrink-0">
                        <img
                          src={hero.portrait}
                          alt={hero.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-all"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/assets/portraits/aeliana.webp';
                          }}
                        />
                        <span
                          className={`absolute bottom-0 right-0 px-1 text-[9px] font-black rounded-tl border-t border-l border-[#2A1407] ${
                            hero.rarity === 'UR'
                              ? 'bg-[#B93829] text-white'
                              : hero.rarity === 'SSR'
                              ? 'bg-[#E5A93B] text-[#240F04]'
                              : 'bg-[#4A2511] text-[#FDE68A]'
                          }`}
                        >
                          {hero.rarity}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-black text-sm text-[#281004] truncate">{hero.name}</h4>
                        <p className="text-[11px] font-semibold text-[#5A3114] truncate">{hero.heroClass} &bull; {hero.attribute}</p>
                        <div className="mt-1 flex items-center gap-2 text-[10px] font-mono font-bold text-[#281004]">
                          <span>Nvl. {hero.level}</span>
                          <span className="text-[#991B1B] font-black">{hero.stats.hp} HP</span>
                          <span className="text-[#92400E] font-black">{hero.stats.attack} ATK</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 text-center">
                      <p className="text-xs text-[#E8CE9F]">Ranura vacía</p>
                      <span className="text-[11px] font-bold text-[#FDE68A] group-hover:underline">+ Asignar Héroe</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Nav Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            onClick={() => {
              sound.playSFX('click');
              setCurrentTab('patrol');
            }}
            className="group relative overflow-hidden rounded-[11px] border-2 border-[#2A1407] mat-wood-oak bg-[#4A2511] p-5 hover:border-[#E5A93B] shadow-[inset_0_2px_0_#7C4623,0_3px_0_#160702] active:translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] mat-emerald bg-[#1D8A5A] border-2 border-[#103824] flex items-center justify-center text-white">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-black text-[#FDE68A] group-hover:text-white transition-colors">
                  Expediciones & Patrullas
                </h4>
                <p className="text-xs text-[#F5DEB3]">Envía héroes a patrullar por botín pasivo y minerales.</p>
              </div>
            </div>
          </div>

          <div
            onClick={() => {
              sound.playSFX('click');
              setCurrentTab('tavern');
            }}
            className="group relative overflow-hidden rounded-[11px] border-2 border-[#2A1407] mat-wood-oak bg-[#4A2511] p-5 hover:border-[#E5A93B] shadow-[inset_0_2px_0_#7C4623,0_3px_0_#160702] active:translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] mat-brass bg-[#E5A93B] border-2 border-[#2A1407] flex items-center justify-center text-[#240F04]">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-black text-[#FDE68A] group-hover:text-white transition-colors">
                  Taberna & Ganzúas
                </h4>
                <p className="text-xs text-[#F5DEB3]">Charla con aventureros, bebe hidromiel y fuerza cerraduras.</p>
              </div>
            </div>
          </div>

          <div
            onClick={() => {
              sound.playSFX('click');
              setCurrentTab('forge');
            }}
            className="group relative overflow-hidden rounded-[11px] border-2 border-[#2A1407] mat-wood-oak bg-[#4A2511] p-5 hover:border-[#E5A93B] shadow-[inset_0_2px_0_#7C4623,0_3px_0_#160702] active:translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] mat-terracotta bg-[#D46224] border-2 border-[#2A1407] flex items-center justify-center text-white">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-black text-[#FDE68A] group-hover:text-white transition-colors">
                  Herrería de Acero Gélido
                </h4>
                <p className="text-xs text-[#F5DEB3]">Forja espadas, corazas y anillos legendarios.</p>
              </div>
            </div>
          </div>

          <div
            onClick={() => {
              sound.playSFX('skill');
              setCurrentTab('potions');
            }}
            className="group relative overflow-hidden rounded-[11px] border-2 border-[#2A1407] mat-wood-oak bg-[#4A2511] p-5 hover:border-[#E5A93B] shadow-[inset_0_2px_0_#7C4623,0_3px_0_#160702] active:translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] mat-emerald bg-[#1D8A5A] border-2 border-[#103824] flex items-center justify-center text-white">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif font-black text-[#FDE68A] group-hover:text-white transition-colors">
                  Botica & Laboratorio de Pociones
                </h4>
                <p className="text-xs text-[#F5DEB3]">Destila elixires de vida, frascos de éter y aceites alquímicos.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
