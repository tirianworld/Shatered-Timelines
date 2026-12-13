import React from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';

interface NavButtonConfig {
  id: string;
  label: string;
  imageSrc: string;
}

export const GameFooter: React.FC = () => {
  const { currentTab, navigateTo, setIsOptionsOpen } = useGame();

  const navButtons: NavButtonConfig[] = [
    { id: 'quest', label: 'QUEST', imageSrc: '/assets/items/quest_nav_btn_v2.webp' },
    { id: 'heroes', label: 'HEROES', imageSrc: '/assets/items/recurso_2_4x_ui.webp' },
    { id: 'santuario', label: 'SANTUARIO', imageSrc: '/assets/items/santuario.webp' },
    { id: 'draw', label: 'DRAW', imageSrc: '/assets/items/draw_nav_btn_v2.webp' },
    { id: 'shop', label: 'SHOP', imageSrc: '/assets/items/recurso_3_4x_ui.webp' },
    { id: 'options', label: 'OPTIONS', imageSrc: '/assets/items/options_nav_btn_v2.webp' },
  ];

  const handleTabClick = (id: string) => {
    sound.playSFX('click');
    if (id === 'options') {
      setIsOptionsOpen(true);
    } else {
      navigateTo(id);
    }
  };

  return (
    <footer className="absolute bottom-0 inset-x-0 z-40 select-none pointer-events-none flex flex-col justify-end">
      {/* Wide Low-Profile Straight Wood Bar Sprite */}
      <div className="absolute -inset-x-1 bottom-0 h-[50px] sm:h-[54px] pointer-events-none overflow-hidden flex items-end">
        <img
          src="/assets/items/baarra_abajo.webp"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-fill object-bottom drop-shadow-[0_-4px_12px_rgba(0,0,0,0.85)]"
        />
        {/* Thin grounding strip at the very bottom edge to guarantee flush contact */}
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-[#290e05]" />
      </div>

      {/* 6 Circular Nav Buttons Row */}
      <div className="relative z-10 w-full max-w-[412px] mx-auto px-1 sm:px-1.5 pt-1 pb-1.5 sm:pb-2 flex items-end justify-between gap-0.5 pointer-events-auto">
        {navButtons.map((btn) => {
          const isActive =
            currentTab === btn.id ||
            (btn.id === 'santuario' && ['santuario', 'camp', 'world', 'planes', 'tavern', 'forge'].includes(currentTab)) ||
            (btn.id === 'quest' && currentTab === 'combat') ||
            (btn.id === 'draw' && currentTab === 'gacha');

          return (
            <button
              key={btn.id}
              onClick={() => handleTabClick(btn.id)}
              className={`group relative flex-1 flex flex-col items-center justify-end cursor-pointer transition-all duration-150 active:scale-95 ${
                isActive
                  ? '-translate-y-2 scale-110 drop-shadow-[0_4px_10px_rgba(251,191,36,0.65)]'
                  : 'hover:-translate-y-0.5 hover:scale-105 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]'
              }`}
              title={btn.label}
            >
              <img
                src={btn.imageSrc}
                alt={btn.label}
                referrerPolicy="no-referrer"
                className="w-13 h-13 sm:w-14 sm:h-14 object-contain filter transition-transform"
              />
            </button>
          );
        })}
      </div>
    </footer>
  );
};
