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
    currentTab,
    navigateTo,
    goBack,
    mailItems,
    openItemSource,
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

  const formattedSummonCrystals = summonCrystals.toLocaleString();
  const formattedGold = gold.toLocaleString();
  const formattedAstralShards = astralShards.toLocaleString();

  const getCurrencyTextClass = (formatted: string) => {
    const len = formatted.length;
    if (len <= 5) return 'text-[14px] tracking-normal';
    if (len <= 7) return 'text-[13px] tracking-normal';
    if (len <= 10) return 'text-[11.5px] tracking-tight';
    return 'text-[10.5px] tracking-tight';
  };

  return (
    <header className="relative z-30 select-none bg-[#240e06] border-b-2 border-[#3d1405] w-full overflow-hidden">
      {/* 1366x250 cartoony wood banner layout */}
      <div className="relative w-full max-w-[407px] mx-auto aspect-[1366/250] overflow-hidden">
        {/* Cartoony wood banner sprite: wood frame, central wheel, arrow button, mail button, pill frames & gem/coin icons */}
        <img
          src="/assets/items/banner_superior_base.webp"
          alt="Barra Superior"
          referrerPolicy="no-referrer"
          className="w-full h-full object-fill pointer-events-none select-none"
        />

        {/* 1. Left Back Button (strictly inside recessed dark wood socket) */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            if (onBack) onBack();
            else goBack();
          }}
          className="absolute left-[3.1%] top-[17%] w-[10%] h-[65.5%] rounded-[5px] overflow-hidden cursor-pointer group transition-transform active:scale-95 focus-visible:outline-none"
          title="Volver"
          aria-label="Volver"
        >
          <div className="w-full h-full rounded-[5px] opacity-0 group-hover:opacity-100 bg-amber-300/10 transition-opacity" />
        </button>

        {/* 2. Top-Left Pill: Player Name */}
        <div
          className="absolute left-[17.3%] top-[16%] w-[22.4%] h-[30%] rounded-[4px] overflow-hidden flex items-center justify-center cursor-pointer group"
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

        {/* 3. Bottom-Left Pill: Fragmentos Astrales / Teal Fragment (Interactive) */}
        <button
          type="button"
          onClick={() =>
            openItemSource({
              id: 'currency_summon_crystals',
              name: 'Fragmentos Astrales',
              categoryHint: 'currency',
            })
          }
          title="Fragmentos Astrales · Pulsa para ver dónde conseguirlos"
          aria-label="Dónde conseguir Fragmentos Astrales"
          className="absolute left-[17.3%] top-[56.8%] w-[22.4%] h-[30.6%] rounded-[4px] overflow-hidden flex items-center justify-end cursor-pointer group transition-transform active:scale-95 hover:bg-amber-200/10 focus-visible:outline-none"
        >
          <span
            className={`${getCurrencyTextClass(formattedSummonCrystals)} w-[75%] ml-auto pr-1 text-right font-sans tabular-nums font-semibold text-white truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]`}
          >
            {formattedSummonCrystals}
          </span>
        </button>

        {/* 4. Top-Right Pill: Gold Coins (Interactive) */}
        <button
          type="button"
          onClick={() =>
            openItemSource({
              id: 'currency_gold',
              name: 'Monedas de Oro',
              categoryHint: 'currency',
            })
          }
          title="Monedas de Oro · Pulsa para ver dónde conseguirlas"
          aria-label="Dónde conseguir Monedas de Oro"
          className="absolute left-[60.3%] top-[16%] w-[22.4%] h-[30%] rounded-[4px] overflow-hidden flex items-center justify-end cursor-pointer group transition-transform active:scale-95 hover:bg-amber-200/10 focus-visible:outline-none"
        >
          <span
            className={`${getCurrencyTextClass(formattedGold)} w-[75%] ml-auto pr-1 text-right font-sans tabular-nums font-semibold text-white truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]`}
          >
            {formattedGold}
          </span>
        </button>

        {/* 5. Bottom-Right Pill: Astral Shards / Cristales del Recuerdo (Interactive) */}
        <button
          type="button"
          onClick={() =>
            openItemSource({
              id: 'currency_astral_shards',
              name: 'Cristales del Recuerdo',
              categoryHint: 'currency',
            })
          }
          title="Cristales del Recuerdo · Pulsa para ver dónde conseguirlos"
          aria-label="Dónde conseguir Cristales del Recuerdo"
          className="absolute left-[60.3%] top-[57.6%] w-[22.4%] h-[30%] rounded-[4px] overflow-hidden flex items-center justify-end cursor-pointer group transition-transform active:scale-95 hover:bg-amber-200/10 focus-visible:outline-none"
        >
          <span
            className={`${getCurrencyTextClass(formattedAstralShards)} w-[75%] ml-auto pr-1 text-right font-sans tabular-nums font-semibold text-white truncate leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]`}
          >
            {formattedAstralShards}
          </span>
        </button>

        {/* 6. Right Mail Button (strictly inside recessed dark wood socket) */}
        <button
          type="button"
          data-header-mailbox-btn="true"
          onClick={() => {
            sound.playSFX('click');
            if (currentTab === 'mailbox') {
              goBack();
            } else {
              navigateTo('mailbox');
            }
          }}
          className="absolute left-[85.8%] top-[18.4%] w-[10.7%] h-[64.4%] rounded-[5px] cursor-pointer group transition-transform active:scale-95 focus-visible:outline-none"
          title="Buzón de Mensajes"
          aria-label="Buzón de Mensajes"
        >
          <div className="w-full h-full rounded-[5px] overflow-hidden opacity-0 group-hover:opacity-100 bg-amber-300/10 transition-opacity" />

          {/* Unread Mail Bubble */}
          {unreadMailCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-[9px] font-black text-white flex items-center justify-center shadow-[0_2px_0_#160702]">
              {unreadMailCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
