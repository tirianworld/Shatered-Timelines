import React, { useEffect, useState } from 'react';
import { PlayGamesAchievement } from '../types/playGames';
import { playGames } from '../services/playGamesService';
import { Trophy, X } from 'lucide-react';

export const PlayGamesAchievementBanner: React.FC = () => {
  const [currentAchievement, setCurrentAchievement] = useState<PlayGamesAchievement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const unsubscribe = playGames.subscribeToAchievements((ach) => {
      setCurrentAchievement(ach);
      setIsVisible(true);

      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 4500);

      return () => clearTimeout(timer);
    });

    return () => unsubscribe();
  }, []);

  if (!currentAchievement || !isVisible) return null;

  return (
    <div
      onClick={() => setIsVisible(false)}
      className="fixed top-2 inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[180] max-w-sm w-full mx-auto cursor-pointer animate-in fade-in slide-in-from-top-6 duration-300 select-none"
    >
      <div className="mat-emerald border-2 border-[#103824] shadow-[0_4px_0_#103824] rounded-xl p-2.5 flex items-center justify-between gap-3 text-white">
        <div className="relative w-10 h-10 rounded-lg mat-brass flex items-center justify-center shrink-0 border-2 border-[#2A1407] shadow-[0_2px_0_#2A1407]">
          <Trophy className="w-5 h-5 text-[#240F04]" />
        </div>

        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">Logro desbloqueado</span>
            <span className="w-1.5 h-1.5 rounded-[2px] bg-[#E5A93B]" />
            <span className="text-[10px] text-emerald-100 font-mono">
              {currentAchievement.syncState === 'synced'
                ? 'Google Play'
                : currentAchievement.syncState === 'pending'
                ? 'Enviando a Play…'
                : 'Solo local'}
            </span>
          </div>
          <div className="text-xs font-black text-white truncate tracking-wide">{currentAchievement.title}</div>
          <div className="text-[10.5px] text-emerald-100 truncate">{currentAchievement.description}</div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsVisible(false);
          }}
          className="w-7 h-7 rounded-md mat-wood-dark border border-[#2A1407] text-amber-200 hover:text-white flex items-center justify-center cursor-pointer"
          aria-label="Cerrar notificación"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
