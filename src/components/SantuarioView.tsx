import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { Swords, FlaskConical, Castle, Users, Crown } from 'lucide-react';
import { AuctionHouseModal } from './AuctionHouseModal';
import { socialService } from '../services/socialService';

export const SantuarioView: React.FC = () => {
  const {
    navigateTo,
    activeSanctuary,
    setActiveSanctuary,
  } = useGame();

  const [showAuctionHouseModal, setShowAuctionHouseModal] = useState(false);
  const pendingSocialRequests = socialService.getState().incomingRequestIds.length;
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

        {/* Underground Feature Detail Modal */}
        {undergroundNotice && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setUndergroundNotice(null);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[356px] h-[min(78%,440px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
            >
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
                  setUndergroundNotice(null);
                }}
                aria-label="Cerrar"
                className="absolute top-[11.6%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
              >
                <img
                  src="/assets/ui/sello_cerrar.webp"
                  alt="Cerrar"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
                />
              </button>

              <div className="absolute inset-x-[9.8%] top-[13%] bottom-[13.2%] flex flex-col justify-between gap-2.5 py-1 text-center overflow-y-auto no-scrollbar">
                <div className="flex items-center gap-2.5 pb-2 border-b-2 border-[#8E6232]/50 pr-8 text-left shrink-0">
                  <div className="w-9 h-9 rounded-[8px] mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] flex items-center justify-center shrink-0">
                    {undergroundNotice.iconType === 'swords' && <Swords className="w-5 h-5 text-[#FECACA]" />}
                    {undergroundNotice.iconType === 'potion' && <FlaskConical className="w-5 h-5 text-[#A7F3D0]" />}
                    {undergroundNotice.iconType === 'castle' && <Castle className="w-5 h-5 text-[#FDE68A]" />}
                  </div>
                  <h3 className="font-serif font-black text-[13.5px] text-[#281004] leading-tight">
                    {undergroundNotice.title}
                  </h3>
                </div>

                <div className="inline-block mx-auto px-3 py-1 rounded-[7px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] text-[#FDE68A] text-[10.5px] font-serif font-black shrink-0">
                  {undergroundNotice.subtitle}
                </div>

                <p className="text-[11.5px] font-semibold text-[#281004] leading-relaxed text-left mat-parchment-inset bg-[#E8CE9F] p-3 rounded-[9px] border-2 border-[#8E6232]">
                  {undergroundNotice.desc}
                </p>

                <div className="text-[10px] text-[#6E3E1B] font-mono font-bold tracking-wider uppercase shrink-0">
                  ✦ En construcción ✦
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setUndergroundNotice(null);
                  }}
                  className="w-full py-2.5 rounded-[8px] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] border-2 border-[#2A1407] text-[#240F04] font-serif font-black text-[12px] uppercase tracking-wide shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] cursor-pointer active:translate-y-0.5 transition-transform shrink-0"
                >
                  Entendido
                </button>
              </div>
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

      {/* Bottom Row: Social Hall (Amigos & Top) Icon on Left + WORLD Globe Button on Right */}
      <div className="relative z-20 w-full flex items-end justify-between px-2.5 sm:px-3.5 mb-20 sm:mb-22 pointer-events-none">
        {/* Bottom Left: Ornate Circular Social Hall (Amigos, Jugadores & Top) Button */}
        <button
          type="button"
          data-santuario-social-btn="true"
          onClick={() => {
            sound.playSFX('chime');
            navigateTo('social');
          }}
          className="pointer-events-auto group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform focus-visible:outline-none"
          title="Salón de Aventureros (Amigos, Jugadores y Top)"
        >
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full border-[3px] border-[#2A1407] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400e] p-[4px] shadow-[0_5px_0_rgba(28,8,3,0.65),0_8px_16px_rgba(0,0,0,0.55)]">
            <div className="w-full h-full rounded-full border-[2px] border-[#2A1407] bg-gradient-to-b from-[#1e40af] via-[#1d4ed8] to-[#0f172a] flex items-center justify-center relative overflow-hidden shadow-[inset_0_2px_4px_rgba(255,255,255,0.28)]">
              <div className="absolute -top-2 inset-x-1 h-5 rounded-full bg-white/18 blur-[1px] pointer-events-none" />
              <Users className="w-6 h-6 sm:w-7 sm:h-7 text-[#FEF3C7] drop-shadow-[0_2px_0_#140702]" />
              <Crown className="w-3 h-3 text-[#FACC15] absolute top-1.5 right-2 drop-shadow-[0_1px_0_#140702]" />
            </div>
            {pendingSocialRequests > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#dc2626] border-2 border-[#2A1407] text-white font-mono font-black text-[10px] flex items-center justify-center shadow-[0_2px_0_#160702] animate-bounce">
                {pendingSocialRequests}
              </span>
            )}
          </div>
          <span className="-mt-2 px-2 py-[2px] rounded-md border-2 border-[#2A1407] mat-brass bg-[#E5A93B] text-[#240F04] font-serif font-black text-[9px] uppercase tracking-wider shadow-[0_2px_0_#160702]">
            Amigos
          </span>
        </button>

        {/* Bottom Right: Authentic Circular WORLD Globe Button */}
        <button
          onClick={() => {
            sound.playSFX('click');
            navigateTo('world');
          }}
          className="pointer-events-auto group relative flex flex-col items-center cursor-pointer hover:scale-106 active:scale-95 transition-transform"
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
