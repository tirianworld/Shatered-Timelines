import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { Check, Edit3 } from 'lucide-react';
import { sound } from '../services/soundService';

export const GameHeader: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const {
    gold,
    summonCrystals,
    astralShards,
    playerName,
    setPlayerName,
    goBack,
    setIsMailboxOpen,
    mailItems,
  } = useGame();

  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(playerName);

  const unreadMailCount = mailItems.filter((m) => !m.claimed).length;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      setPlayerName(tempName.trim());
    }
    setIsEditingName(false);
  };

  return (
    <header className="relative z-30 select-none bg-[#240e06] border-b-2 border-[#3d1405] shadow-xl w-full">
      {/* 1366x250 cartoony wood banner layout */}
      <div className="relative w-full max-w-[407px] mx-auto aspect-[1366/250] overflow-hidden">
        {/* Cartoony wood banner sprite: wood frame, central wheel, arrow button, mail button, pill frames & gem/coin icons */}
        <img
          src="/assets/items/banner_superior_base.webp"
          alt="Barra Superior"
          referrerPolicy="no-referrer"
          className="w-full h-full object-fill pointer-events-none select-none"
        />

        {/* 1. Left Back Button (Interactive Overlay) */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            if (onBack) onBack();
            else goBack();
          }}
          className="absolute left-[2.6%] top-[10%] w-[12.8%] h-[80%] rounded-lg cursor-pointer group transition-transform active:scale-95"
          title="Volver"
          aria-label="Volver"
        >
          {/* Subtle highlight sheen on hover */}
          <div className="w-full h-full rounded-lg opacity-0 group-hover:opacity-100 bg-white/10 transition-opacity" />
        </button>

        {/* 2. Top-Left Pill: Player Name */}
        <div
          className="absolute left-[17.3%] top-[15.6%] w-[22.5%] h-[30.4%] flex items-center justify-center cursor-pointer group"
          onClick={() => {
            if (!isEditingName) {
              setTempName(playerName);
              setIsEditingName(true);
            }
          }}
          title="Haz clic para editar tu nombre"
        >
          {isEditingName ? (
            <form onSubmit={handleSaveName} className="flex items-center justify-center w-full h-full px-1">
              <input
                type="text"
                value={tempName}
                maxLength={12}
                autoFocus
                onChange={(e) => setTempName(e.target.value)}
                onBlur={handleSaveName}
                className="w-full bg-transparent text-[11px] sm:text-xs text-white font-bold text-center outline-none"
              />
              <button type="submit" className="text-emerald-300">
                <Check className="w-2.5 h-2.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-1 w-full px-1.5">
              <span className="text-[11px] sm:text-xs font-bold text-white tracking-wide truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                {playerName}
              </span>
              <Edit3 className="w-2 h-2 text-stone-300 opacity-0 group-hover:opacity-75 transition-opacity shrink-0" />
            </div>
          )}
        </div>

        {/* 3. Bottom-Left Pill: Summon Crystals / Cyan Crystal Number */}
        <div className="absolute left-[23.2%] top-[57.2%] w-[16.6%] h-[30.4%] flex items-center justify-end pr-2 pointer-events-none">
          <span className="text-[11px] sm:text-xs font-mono font-bold text-white tracking-tight truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
            {summonCrystals.toLocaleString()}
          </span>
        </div>

        {/* 4. Top-Right Pill: Gold Coins Number */}
        <div className="absolute left-[66.2%] top-[15.6%] w-[16.8%] h-[30.4%] flex items-center justify-end pr-2 pointer-events-none">
          <span className="text-[11px] sm:text-xs font-mono font-bold text-white tracking-tight truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
            {gold.toLocaleString()}
          </span>
        </div>

        {/* 5. Bottom-Right Pill: Astral Shards / Blue Diamond Number */}
        <div className="absolute left-[65.7%] top-[57.2%] w-[17.3%] h-[30.8%] flex items-center justify-end pr-2 pointer-events-none">
          <span className="text-[11px] sm:text-xs font-mono font-bold text-white tracking-tight truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
            {astralShards.toLocaleString()}
          </span>
        </div>

        {/* 6. Right Mail Button (Interactive Overlay) */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsMailboxOpen(true);
          }}
          className="absolute left-[84.6%] top-[10%] w-[12.8%] h-[80%] rounded-lg cursor-pointer group transition-transform active:scale-95"
          title="Buzón de Mensajes"
          aria-label="Buzón de Mensajes"
        >
          {/* Subtle highlight sheen on hover */}
          <div className="w-full h-full rounded-lg opacity-0 group-hover:opacity-100 bg-white/10 transition-opacity" />

          {/* Unread Mail Bubble */}
          {unreadMailCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 border border-white text-[9px] font-black text-white flex items-center justify-center animate-bounce shadow">
              {unreadMailCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
