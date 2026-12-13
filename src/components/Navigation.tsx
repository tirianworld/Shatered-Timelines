import React from 'react';
import { sound } from '../services/soundService';
import {
  Flame,
  Sparkles,
  Swords,
  Shield,
  Compass,
  Anvil,
  Briefcase,
  Store
} from 'lucide-react';

export type TabType =
  | 'taberna'
  | 'gacha'
  | 'combate'
  | 'heroes'
  | 'patrullas'
  | 'herreria'
  | 'inventario'
  | 'tienda';

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ currentTab, onSelectTab }) => {
  const tabs = [
    { id: 'taberna' as TabType, label: 'Taberna', icon: Flame, badge: 'Hub' },
    { id: 'gacha' as TabType, label: 'Invocaciones', icon: Sparkles, highlight: true },
    { id: 'combate' as TabType, label: 'Combate', icon: Swords, badge: '4v4' },
    { id: 'heroes' as TabType, label: 'Héroes', icon: Shield },
    { id: 'patrullas' as TabType, label: 'Patrullas', icon: Compass },
    { id: 'herreria' as TabType, label: 'Forja', icon: Anvil },
    { id: 'inventario' as TabType, label: 'Mochila', icon: Briefcase },
    { id: 'tienda' as TabType, label: 'Mercado', icon: Store }
  ];

  const handleTabClick = (tab: TabType) => {
    sound.playSFX('click');
    onSelectTab(tab);
  };

  return (
    <nav className="bg-stone-950/95 border-b border-amber-950/80 sticky top-[57px] z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-2 overflow-x-auto scrollbar-none flex items-center justify-start sm:justify-center gap-1 sm:gap-2 py-1.5">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium text-xs sm:text-sm whitespace-nowrap transition-transform duration-150 relative border-2 ${
                isActive
                  ? 'mat-wood-oak text-[#FDE68A] border-[#E5A93B] shadow-[0_2px_0_#160702] font-bold scale-[1.02]'
                  : tab.highlight
                  ? 'mat-wood-dark border-[#78350F] text-amber-200 hover:brightness-110'
                  : 'text-stone-400 hover:text-stone-200 hover:bg-[#2A1407]/50 border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#FDE68A]' : tab.highlight ? 'text-amber-300' : 'text-stone-400'}`} />
              <span>{tab.label}</span>
              {tab.badge && !isActive && (
                <span className="text-[9px] px-1 py-0.2 mat-wood-dark text-stone-300 rounded font-semibold border border-[#2A1407]">
                  {tab.badge}
                </span>
              )}
              {tab.highlight && !isActive && (
                <span className="w-2 h-2 rounded-xs bg-cyan-400 absolute -top-0.5 -right-0.5 border border-[#140A05]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
