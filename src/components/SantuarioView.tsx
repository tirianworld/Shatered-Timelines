import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import {
  Heart,
  Sparkles,
  X,
  Swords,
  FlaskConical,
  Castle,
  Sprout,
  Skull,
  Moon,
} from 'lucide-react';
import { AuctionHouseModal } from './AuctionHouseModal';

export const SantuarioView: React.FC = () => {
  const {
    navigateTo,
    idleEarningsAvailable,
    claimIdleEarnings,
    activeSanctuary,
    setActiveSanctuary,
    setActiveQuestTome,
  } = useGame();

  const [showBondModal, setShowBondModal] = useState(false);
  const [showBlessingModal, setShowBlessingModal] = useState(false);
  const [showAuctionHouseModal, setShowAuctionHouseModal] = useState(false);
  const [claimedNotice, setClaimedNotice] = useState<string | null>(null);
  const [undergroundNotice, setUndergroundNotice] = useState<{
    title: string;
    subtitle: string;
    desc: string;
    iconType: 'swords' | 'potion' | 'castle';
  } | null>(null);

  const handleClaimTribute = () => {
    if (idleEarningsAvailable > 0) {
      const amt = claimIdleEarnings();
      setClaimedNotice(`¡Has reclamado +${amt.toLocaleString()} Oro de tributo!`);
      setTimeout(() => setClaimedNotice(null), 3000);
    }
  };

  const handleOpenMidas = () => {
    sound.playSFX('click');
    safeStorage.setItem('cdd_midas_open_chapter_menu_on_return', 'true');
    navigateTo('quest');
    setActiveQuestTome('training_bastion');
  };

  const handleUndergroundElementClick = (type: 'pozos' | 'subastas' | 'pociones' | 'baron') => {
    sound.playSFX('click');
    switch (type) {
      case 'pozos':
        sound.playSFX('attack');
        navigateTo('pits');
        break;
      case 'subastas':
        sound.playSFX('coin');
        navigateTo('auction');
        break;
      case 'pociones':
        sound.playSFX('skill');
        navigateTo('potions');
        break;
      case 'baron':
        sound.playSFX('baron');
        setUndergroundNotice({
          title: 'Mazmorra de la Mansión del Barón',
          subtitle: 'Fortaleza Cavernosa del Tirano',
          desc: 'En lo más alto de la caverna subterránea se erige la opulenta mansión del Barón. En sus calabozos húmedos y criptas secretas se custodian los secretos de su linaje.',
          iconType: 'castle',
        });
        break;
    }
  };

  const renderCommonModals = () => (
    <>
      {showBondModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4">
          <div className="wood-frame max-w-sm w-full p-5 rounded-2xl space-y-4 text-center border-2 border-amber-700 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-amber-900/60">
              <div className="flex items-center gap-2 text-amber-200 font-serif font-black text-sm">
                <Heart className="w-4 h-4 text-red-500 fill-current" />
                <span>Vínculos de Compañerismo</span>
              </div>
              <button
                onClick={() => setShowBondModal(false)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              Pasa tiempo con tus héroes en la taberna y completa misiones conjuntas para desbloquear diálogos especiales y estadísticas pasivas de combate.
            </p>
            <div className="bg-[#1b0a04] border border-[#521c08] rounded-xl p-3 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between text-stone-300">
                <span>Magordito (Afecto Lv.4)</span>
                <span className="text-cyan-400 font-bold">+8% Daño Necrótico</span>
              </div>
              <div className="flex items-center justify-between text-stone-300">
                <span>Pepe Loux (Afecto Lv.3)</span>
                <span className="text-amber-400 font-bold">+8% Defensa</span>
              </div>
              <div className="flex items-center justify-between text-stone-300">
                <span>Kairon (Afecto Lv.5)</span>
                <span className="text-amber-400 font-bold">+10% Daño Sagrado</span>
              </div>
            </div>
            <button
              onClick={() => setShowBondModal(false)}
              className="w-full py-2 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-bold text-xs rounded-lg shadow-md cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {showBlessingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4">
          <div className="wood-frame max-w-sm w-full p-5 rounded-2xl space-y-4 text-center border-2 border-amber-700 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-amber-900/60">
              <div className="flex items-center gap-2 text-amber-200 font-serif font-black text-sm">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Tributo del Santuario</span>
              </div>
              <button
                onClick={() => setShowBlessingModal(false)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              El Santuario de Icespear acumula tributo de oro de manera pasiva mientras exploras o descansas.
            </p>
            <div className="bg-[#1b0a04] border border-[#521c08] rounded-xl p-4 text-center space-y-2">
              <span className="text-xs text-stone-400 uppercase tracking-widest">Tributo Acumulado</span>
              <div className="text-2xl font-mono font-black text-amber-300">
                +{idleEarningsAvailable.toLocaleString()} Oro
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  handleClaimTribute();
                  setShowBlessingModal(false);
                }}
                disabled={idleEarningsAvailable <= 0}
                className={`flex-1 py-2 font-bold text-xs rounded-lg shadow-md transition-all ${
                  idleEarningsAvailable > 0
                    ? 'bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-black cursor-pointer'
                    : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                }`}
              >
                Reclamar Tributo
              </button>
              <button
                onClick={() => setShowBlessingModal(false)}
                className="py-2 px-4 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <AuctionHouseModal
        isOpen={showAuctionHouseModal}
        onClose={() => setShowAuctionHouseModal(false)}
      />
    </>
  );

  // ----------------------------------------------------------------------
  // UNDERGROUND SANCTUARY (MERCADO NEGRO) VIEW
  // ----------------------------------------------------------------------
  if (activeSanctuary === 'mercado_negro') {
    return (
      <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none">
        <img
          src="/assets/aistudio/image_159218c1.webp"
          alt="Santuario Subterráneo del Mercado Negro"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Top Header */}
        <div className="relative z-10 p-2.5 sm:p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.playSFX('click');
                setShowBondModal(true);
              }}
              className="w-10 h-10 rounded-full bg-gradient-to-b from-[#8f280a] to-[#3a0d02] border-2 border-[#d97706] shadow-xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform"
              title="Vínculos y Afecto de Héroes"
            >
              <Heart className="w-4 h-4 text-rose-300 fill-current" />
            </button>

            <button
              onClick={() => {
                sound.playSFX('click');
                setShowBlessingModal(true);
              }}
              className="relative w-10 h-10 rounded-full cursor-pointer hover:scale-105 active:scale-95 transition-transform"
              title="Tributo del Santuario"
            >
              <img
                src="/assets/items/Insignia Mercado Negro app.webp"
                alt="Insignia"
                className="w-full h-full object-contain filter drop-shadow-xl"
              />
              {idleEarningsAvailable > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 border border-white text-[7px] font-black text-black flex items-center justify-center animate-bounce shadow">
                  !
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Underground Interactive Hotspots */}
        <div className="relative z-10 flex-1 w-full pointer-events-auto">
          <button
            onClick={() => handleUndergroundElementClick('baron')}
            className="absolute top-[6%] left-[26%] w-[48%] h-[22%] rounded-2xl cursor-pointer focus:outline-none"
            title="Mazmorra de la Mansión del Barón"
            aria-label="Mazmorra de la Mansión del Barón"
          />

          <button
            onClick={() => handleUndergroundElementClick('subastas')}
            className="absolute top-[33%] left-[2%] w-[42%] h-[30%] cursor-pointer focus:outline-none"
            title="Casa de Subastas"
            aria-label="Casa de Subastas"
          />

          <button
            onClick={() => handleUndergroundElementClick('pociones')}
            className="absolute top-[58%] right-[0%] w-[50%] h-[32%] cursor-pointer focus:outline-none"
            title="Tienda de Pociones y Encantamientos"
            aria-label="Tienda de Pociones y Encantamientos"
          />

          <button
            onClick={() => handleUndergroundElementClick('pozos')}
            className="absolute top-[50%] left-[18%] w-[64%] h-[21%] rounded-full cursor-pointer focus:outline-none z-10"
            title="Pozos de Pelea"
            aria-label="Pozos de Pelea"
          />
        </div>

        {/* Bottom Right: Return to Icespear Sanctuary */}
        <div className="relative z-20 self-end mb-20 mr-2 sm:mb-22 sm:mr-3 pointer-events-auto">
          <button
            onClick={() => {
              sound.playSFX('click');
              setActiveSanctuary('icespear');
            }}
            className="group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
            title="Volver al Santuario de Icespear"
          >
            <img
              src="/assets/backgrounds/icespear SANTUARIO BUTTON.webp"
              alt="Volver al Santuario"
              className="w-16 h-16 sm:w-18 sm:h-18 object-contain filter drop-shadow-2xl"
            />
          </button>
        </div>

        {undergroundNotice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 animate-fade-in">
            <div className="wood-frame max-w-sm w-full p-5 rounded-2xl space-y-4 text-center border-2 border-amber-600 shadow-2xl">
              <div className="flex items-center justify-between pb-2 border-b border-amber-900/60">
                <div className="flex items-center gap-2 text-amber-200 font-serif font-black text-sm">
                  {undergroundNotice.iconType === 'swords' && <Swords className="w-5 h-5 text-red-400" />}
                  {undergroundNotice.iconType === 'potion' && <FlaskConical className="w-5 h-5 text-purple-400" />}
                  {undergroundNotice.iconType === 'castle' && <Castle className="w-5 h-5 text-amber-400" />}
                  <span>{undergroundNotice.title}</span>
                </div>
                <button
                  onClick={() => setUndergroundNotice(null)}
                  className="text-stone-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
                {undergroundNotice.subtitle}
              </div>
              <p className="text-xs text-stone-300 leading-relaxed text-left bg-[#1b0a04] p-3 rounded-xl border border-[#521c08]">
                {undergroundNotice.desc}
              </p>
              <button
                onClick={() => setUndergroundNotice(null)}
                className="w-full py-2 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-bold text-xs rounded-lg shadow-md cursor-pointer transition-all"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {renderCommonModals()}
      </div>
    );
  }

  // ----------------------------------------------------------------------
  // SURFACE ICESPEAR VERTICAL SANCTUARY VIEW
  // ----------------------------------------------------------------------
  return (
    <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none">
      {/* Vertical Village Hub Illustrated Artwork with Lights */}
      <img
        src="/assets/backgrounds/icespear_luces.webp"
        alt="Santuario de Icespear Iluminado"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />

      {/* Atmospheric Cozy Warm Glows on Windows & Hearth */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-5">
        <div className="absolute top-[62%] left-[17%] w-16 h-12 bg-amber-500/25 rounded-full blur-md animate-pulse" />
        <div className="absolute top-[42%] right-[28%] w-14 h-12 bg-yellow-400/20 rounded-full blur-md animate-pulse" />
        <div className="absolute top-[69%] right-[28%] w-16 h-14 bg-amber-400/20 rounded-full blur-md animate-pulse" />
        <div className="absolute top-[17%] right-[25%] w-10 h-8 bg-amber-300/20 rounded-full blur-sm" />
        <div
          className="absolute bottom-[11%] left-[20%] w-8 h-8 bg-yellow-300/30 rounded-full blur-sm animate-ping opacity-60"
          style={{ animationDuration: '3s' }}
        />
        <div
          className="absolute bottom-[9%] right-[32%] w-8 h-8 bg-yellow-300/30 rounded-full blur-sm animate-ping opacity-60"
          style={{ animationDuration: '4s' }}
        />
      </div>

      {/* Top Header - Badges + Quick Sanctuary Access Pills */}
      <div className="relative z-10 p-2.5 sm:p-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 ml-12">
          {/* Vínculos Badge */}
          <button
            onClick={() => {
              sound.playSFX('click');
              setShowBondModal(true);
            }}
            className="w-10 h-10 rounded-full bg-gradient-to-b from-[#8f280a] to-[#3a0d02] border-2 border-[#d97706] shadow-xl flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            title="Vínculos y Afecto de Héroes"
          >
            <Heart className="w-4 h-4 text-rose-300 fill-current" />
          </button>

          {/* Tributo Badge */}
          <button
            onClick={() => {
              sound.playSFX('click');
              setShowBlessingModal(true);
            }}
            className="relative w-10 h-10 rounded-full cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            title="Tributo del Santuario"
          >
            <img
              src="/assets/items/Insignia Mercado Negro app.webp"
              alt="Insignia"
              className="w-full h-full object-contain filter drop-shadow-xl"
            />
            {idleEarningsAvailable > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 border border-white text-[7px] font-black text-black flex items-center justify-center animate-bounce shadow">
                !
              </span>
            )}
          </button>
        </div>

        {/* Compact Top-Right Pills for Granja, Mazmorra de Midas & Mercado Negro */}
        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              navigateTo('farm');
            }}
            className="px-2.5 py-1 rounded-[9px] border-2 border-[#240F04] bg-[#2D5016]/95 hover:bg-[#3A681C] text-[#ECFCCB] text-[10.5px] font-serif font-black shadow-[0_3px_0_#142409] flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-all"
            title="Entrar en la Granja (Smurph Draco & Giovani)"
          >
            <Sprout className="w-3.5 h-3.5 text-[#BEF264]" />
            <span>Granja</span>
          </button>

          <button
            type="button"
            onClick={handleOpenMidas}
            className="px-2.5 py-1 rounded-[9px] border-2 border-[#240F04] bg-[#4A2511]/95 hover:bg-[#5E3219] text-[#FDE68A] text-[10.5px] font-serif font-black shadow-[0_3px_0_#160702] flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-all"
            title="Entrar en la Mazmorra de Midas"
          >
            <Skull className="w-3.5 h-3.5 text-[#FBBF24]" />
            <span>Midas</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveSanctuary('mercado_negro');
            }}
            className="px-2.5 py-1 rounded-[9px] border-2 border-[#1E1B4B] bg-[#312E81]/95 hover:bg-[#3730A3] text-[#E0E7FF] text-[10.5px] font-serif font-black shadow-[0_3px_0_#0F0D2E] flex items-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-all"
            title="Bajar al Mercado Negro Subterráneo"
          >
            <Moon className="w-3.5 h-3.5 text-[#C7D2FE]" />
            <span>Mercado Negro</span>
          </button>
        </div>
      </div>

      {/* Floating Notice Banner */}
      {claimedNotice && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-[#3b170c] border-2 border-amber-400 text-amber-200 px-4 py-1.5 rounded-lg text-xs font-bold shadow-2xl animate-fade-in pointer-events-none">
          {claimedNotice}
        </div>
      )}

      {/* Interactive Hotspots over Illustrated Buildings */}
      <div className="relative z-10 flex-1 w-full pointer-events-auto">
        {/* Castle Hotspot (Upper Left) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('quest');
          }}
          className="group absolute top-[14%] left-[4%] w-[38%] h-[24%] rounded-2xl cursor-pointer flex flex-col items-center justify-end pb-1 focus:outline-none"
          title="Castillo de Icespear (Misiones)"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-[#240F04]/90 border border-[#D97706] text-[#FDE68A] text-[10px] font-serif font-black shadow">
            Castillo · Misiones
          </span>
        </button>

        {/* Order / Clan Lodge Hotspot (Upper-Mid Right) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('order');
          }}
          className="group absolute top-[35%] right-[4%] w-[46%] h-[24%] rounded-2xl cursor-pointer flex flex-col items-center justify-end pb-1 focus:outline-none"
          title="Sede de la Orden de Icespear"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-[#240F04]/90 border border-[#D97706] text-[#FDE68A] text-[10px] font-serif font-black shadow">
            Sede de la Orden
          </span>
        </button>

        {/* Botica & Tienda de Pociones Hotspot (Center) */}
        <button
          onClick={() => {
            sound.playSFX('skill');
            navigateTo('potions');
          }}
          className="group absolute top-[48%] left-[38%] w-[26%] h-[22%] rounded-2xl cursor-pointer flex flex-col items-center justify-end pb-1 focus:outline-none"
          title="Botica de Pociones & Alquimia de Icespear"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-[#240F04]/90 border border-[#D97706] text-[#FDE68A] text-[10px] font-serif font-black shadow">
            Botica
          </span>
        </button>

        {/* Forge Hotspot (Bottom Left) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('forge');
          }}
          className="group absolute bottom-[22%] left-[4%] w-[42%] h-[26%] rounded-2xl cursor-pointer flex flex-col items-center justify-end pb-1 focus:outline-none"
          title="Herrería de Icespear (Forja y Armas)"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-[#240F04]/90 border border-[#D97706] text-[#FDE68A] text-[10px] font-serif font-black shadow">
            La Herrería
          </span>
        </button>

        {/* Tavern Hotspot (Bottom Right) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('tavern');
          }}
          className="group absolute bottom-[16%] right-[6%] w-[44%] h-[26%] rounded-2xl cursor-pointer flex flex-col items-center justify-end pb-1 focus:outline-none"
          title="Taberna de Icespear (Arlem & Magordito)"
        >
          <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded bg-[#240F04]/90 border border-[#D97706] text-[#FDE68A] text-[10px] font-serif font-black shadow">
            La Taberna
          </span>
        </button>
      </div>

      {/* Bottom Right: Authentic Circular WORLD Globe Button */}
      <div className="relative z-20 self-end mb-20 mr-2 sm:mb-22 sm:mr-3 pointer-events-auto">
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('world');
          }}
          className="group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
          title="Abrir Mapa del Mundo"
        >
          <img
            src="/assets/items/WORLD BUTTON.webp"
            alt="WORLD"
            className="w-16 h-16 sm:w-18 sm:h-18 object-contain filter drop-shadow-2xl"
          />
        </button>
      </div>

      {renderCommonModals()}
    </div>
  );
};
