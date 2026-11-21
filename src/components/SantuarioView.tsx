import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { X, Swords, FlaskConical, Castle } from 'lucide-react';
import { AuctionHouseModal } from './AuctionHouseModal';

export const SantuarioView: React.FC = () => {
  const {
    navigateTo,
    activeSanctuary,
    setActiveSanctuary,
  } = useGame();

  const [showAuctionHouseModal, setShowAuctionHouseModal] = useState(false);
  const [undergroundNotice, setUndergroundNotice] = useState<{
    title: string;
    subtitle: string;
    desc: string;
    iconType: 'swords' | 'potion' | 'castle';
  } | null>(null);

  const handleUndergroundElementClick = (type: 'pozos' | 'subastas' | 'pociones' | 'baron') => {
    sound.playSFX('click');
    switch (type) {
      case 'pozos':
        sound.playSFX('attack');
        // Arena PvP real: duelos 1v1 por turnos contra otros jugadores.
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

  // ----------------------------------------------------------------------
  // UNDERGROUND SANCTUARY (MERCADO NEGRO) VIEW
  // ----------------------------------------------------------------------
  if (activeSanctuary === 'mercado_negro') {
    return (
      <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none">
        {/* Full Cavern Black Market Sanctuary Illustrated Artwork */}
        <img
          src="/assets/aistudio/image_159218c1.webp"
          alt="Santuario Subterráneo del Mercado Negro"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* Top Header - Inventory button only */}
        <div className="relative z-10 p-2.5 sm:p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {/* Inventory Button */}
            <button
              onClick={() => {
                sound.playSFX('click');
                navigateTo('inventory');
              }}
              className="h-8 w-22 cursor-pointer hover:scale-106 active:scale-95 transition-transform"
              title="Inventario"
            >
              <img
                src="/assets/items/Inventary_Button.webp"
                alt="Inventario"
                className="w-full h-full object-contain filter drop-shadow-xl"
              />
            </button>
          </div>
        </div>

        {/* Interactive Invisible Hotspots over the Buildings & Elements - No visual indicators or overlays */}
        <div className="relative z-10 flex-1 w-full pointer-events-auto">
          {/* 1. Mazmorra de la mansión del Barón (arriba del todo) */}
          <button
            onClick={() => handleUndergroundElementClick('baron')}
            className="absolute top-[2%] left-[44%] w-[52%] h-[24%] cursor-pointer focus:outline-none"
            title="Mansión del Barón"
            aria-label="Mazmorra de la Mansión del Barón"
          />

          {/* 2. Casa de subastas con mazo en el techo (arriba izquierda) */}
          <button
            onClick={() => handleUndergroundElementClick('subastas')}
            className="absolute top-[22%] left-[0%] w-[42%] h-[26%] cursor-pointer focus:outline-none"
            title="Casa de Subastas"
            aria-label="Casa de Subastas"
          />

          {/* 3. Tienda de pociones y encantamientos con sello arcano (abajo derecha) */}
          <button
            onClick={() => handleUndergroundElementClick('pociones')}
            className="absolute top-[58%] right-[0%] w-[50%] h-[32%] cursor-pointer focus:outline-none"
            title="Tienda de Pociones y Encantamientos"
            aria-label="Tienda de Pociones y Encantamientos"
          />

          {/* 4. Pozos de pelea (centro). Va después y con z-10 porque su área se solapa con
              la tienda de pociones y debe recibir el clic en la zona de la arena. */}
          <button
            onClick={() => handleUndergroundElementClick('pozos')}
            className="absolute top-[50%] left-[18%] w-[64%] h-[21%] rounded-full cursor-pointer focus:outline-none z-10"
            title="Pozos de Pelea"
            aria-label="Pozos de Pelea"
          />
        </div>

        {/* Bottom Right: Button to return to Santuario (using the Santuario button from WorldMapView instead of World button) */}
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

        {/* Underground Feature Detail Modal (No logic yet) */}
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

              <div className="text-[10px] text-amber-400/80 font-mono tracking-wider uppercase">
                ✦ En construcción ✦
              </div>

              <button
                onClick={() => setUndergroundNotice(null)}
                className="w-full py-2 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-bold text-xs rounded-lg shadow-md cursor-pointer transition-all"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* Auction House Modal */}
        <AuctionHouseModal
          isOpen={showAuctionHouseModal}
          onClose={() => setShowAuctionHouseModal(false)}
        />
      </div>
    );
  }

  // ----------------------------------------------------------------------
  // SURFACE ICESPEAR SANCTUARY VIEW
  // ----------------------------------------------------------------------
  return (
    <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none">
      {/* Village Hub Illustrated Artwork with Lights */}
      <img
        src="/assets/backgrounds/icespear_luces.webp"
        alt="Santuario de Icespear Iluminado"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
      />

      {/* Atmospheric Cozy Warm Glows on Windows & Hearth */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-5">
        {/* Forge Fireplace Glow */}
        <div className="absolute top-[62%] left-[17%] w-16 h-12 bg-amber-500/25 rounded-full blur-md animate-pulse" />
        {/* Inn Main Windows Glow */}
        <div className="absolute top-[42%] right-[28%] w-14 h-12 bg-yellow-400/20 rounded-full blur-md animate-pulse" />
        {/* Cottage Windows Glow */}
        <div className="absolute top-[69%] right-[28%] w-16 h-14 bg-amber-400/20 rounded-full blur-md animate-pulse" />
        {/* Castle Windows Glow */}
        <div className="absolute top-[17%] right-[25%] w-10 h-8 bg-amber-300/20 rounded-full blur-sm" />
        {/* Street Lantern Glows */}
        <div className="absolute bottom-[11%] left-[20%] w-8 h-8 bg-yellow-300/30 rounded-full blur-sm animate-ping opacity-60" style={{ animationDuration: '3s' }} />
        <div className="absolute bottom-[9%] right-[32%] w-8 h-8 bg-yellow-300/30 rounded-full blur-sm animate-ping opacity-60" style={{ animationDuration: '4s' }} />
      </div>

      {/* Interactive Hotspots over Buildings */}
      <div className="relative z-10 flex-1 w-full pointer-events-auto">
        {/* Castle Hotspot (Upper Left) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('quest');
          }}
          className="absolute top-[14%] left-[4%] w-[38%] h-[24%] rounded-2xl cursor-pointer group flex flex-col items-center justify-center focus:outline-none"
          title="Castillo de Icespear (Misiones)"
        />

        {/* Forge Hotspot (Bottom Left) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('forge');
          }}
          className="absolute bottom-[22%] left-[4%] w-[42%] h-[26%] rounded-2xl cursor-pointer group flex flex-col items-center justify-center focus:outline-none"
          title="Herrería de Icespear (Forja y Armas)"
        />

        {/* Order / Clan Lodge Hotspot (Mountain Lodge under Waterfall - image_6578a593.png) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('order');
          }}
          className="absolute top-[35%] right-[4%] w-[46%] h-[24%] rounded-2xl cursor-pointer group flex flex-col items-center justify-center focus:outline-none"
          title="Sede de la Orden de Icespear"
        />

        {/* Botica & Tienda de Pociones Hotspot (Center-Right village area) */}
        <button
          onClick={() => {
            sound.playSFX('skill');
            navigateTo('potions');
          }}
          className="absolute top-[48%] left-[38%] w-[26%] h-[22%] rounded-2xl cursor-pointer group flex flex-col items-center justify-center focus:outline-none"
          title="Botica de Pociones & Alquimia de Icespear"
        />

        {/* Tavern Hotspot (Bottom Right) */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('tavern');
          }}
          className="absolute bottom-[16%] right-[6%] w-[44%] h-[26%] rounded-2xl cursor-pointer group flex flex-col items-center justify-center focus:outline-none"
          title="Taberna de Icespear (Arlem & Magordito)"
        />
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

    </div>
  );
};
