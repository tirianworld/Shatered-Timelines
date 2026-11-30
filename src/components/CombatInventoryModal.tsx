import React, { useState } from 'react';
import { useGame, ShelfItem } from '../context/GameContext';
import { sound } from '../services/soundService';
import { DishIcon } from './DishIcon';
import {
  X,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  ActiveCombatFoodBuff,
  CombatConsumableDefinition,
  getCombatConsumableDefinition,
} from '../types/combatConsumables';

interface CombatInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeFoodBuff: ActiveCombatFoodBuff | null;
  onApplyFoodBuff: (item: ShelfItem, def: CombatConsumableDefinition) => { stolenByBoss?: boolean; bossName?: string } | void;
}

export const CombatInventoryModal: React.FC<CombatInventoryModalProps> = ({
  isOpen,
  onClose,
  activeFoodBuff,
  onApplyFoodBuff,
}) => {
  const { shelfInventory, inventory, consumeShelfItem, addShelfItem } = useGame();
  const [selectedItem, setSelectedItem] = useState<ShelfItem | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filter ONLY consumable items (Food, Potions, Elixirs, etc.)
  // Consolidating items from shelfInventory + inventory
  // Exclude all XP potions/items and any estofado
  const isConsumable = (it: { category?: string; name: string; id: string; type?: string; icon?: string }) => {
    const l = `${it.id} ${it.name}`.toLowerCase();
    if (
      l.includes('xp') ||
      /\bexp\b/.test(l) ||
      l.includes('experiencia') ||
      (l.includes('estofado') && !l.includes('catarina')) ||
      Boolean((it as any).effect?.xpAmount)
    ) {
      return false;
    }
    if (it.category === 'food') return true;
    if (it.type === 'consumable') return true;
    if ((it.icon || '').includes('#potion=')) return true;
    return (
      l.includes('ramen') ||
      l.includes('pizza') ||
      l.includes('hamburguesa') ||
      l.includes('pan') ||
      l.includes('quesarito') ||
      l.includes('kebab') ||
      l.includes('tortilla') ||
      l.includes('arepa') ||
      l.includes('mcbites') ||
      l.includes('tortita') ||
      l.includes('sushi') ||
      l.includes('dorito') ||
      l.includes('pocion') ||
      l.includes('poción') ||
      l.includes('elixir') ||
      l.includes('encantamiento') ||
      l.includes('runa') ||
      l.includes('sello') ||
      l.includes('glifo') ||
      l.includes('aceite') ||
      l.includes('unguento') ||
      l.includes('ungüento') ||
      l.includes('balsamo') ||
      l.includes('bálsamo') ||
      l.includes('veneno') ||
      l.includes('toxina') ||
      l.includes('ponzona') ||
      l.includes('ponzoña') ||
      l.includes('esencia') ||
      l.includes('tintura') ||
      l.includes('brebaje') ||
      l.includes('infusion') ||
      l.includes('infusión') ||
      l.includes('tonico') ||
      l.includes('tónico') ||
      l.includes('comida')
    );
  };

  const shelfConsumables = shelfInventory.filter(isConsumable);

  // If there are consumables in normal inventory not in shelfInventory, adapt them
  const extraConsumables: ShelfItem[] = inventory
    .filter(isConsumable)
    .filter((inv) => !shelfConsumables.some((sh) => sh.id === inv.id || sh.name === inv.name))
    .map((inv) => ({
      id: inv.id,
      name: inv.name,
      category: 'food',
      count: inv.count,
      icon: inv.icon,
      rarity: inv.rarity || 'SR',
      description: inv.description,
      priceGold: 150,
    }));

  const allConsumables = [...shelfConsumables, ...extraConsumables];

  // 4 Shelves matching standard Inventory layout
  const SHELF_ROWS = [0, 1, 2, 3];
  const SLOTS_PER_ROW = 5;

  const handleUseFoodInBattle = (item: ShelfItem) => {
    const def = getCombatConsumableDefinition(item.id, item.name);
    sound.playSFX('powerup');
    sound.playSFX('coin');

    // Apply the buff & effects in combat
    const result = onApplyFoodBuff(item, def);

    // Consume 1 unit from inventory
    consumeShelfItem(item.id);

    if (result && result.stolenByBoss) {
      setActionNotice(`¡${item.name} consumido... pero ${result.bossName || 'el Jefe'} se lo zampó de un bocado! 🍖`);
    } else {
      setActionNotice(`¡${item.name} consumido! Efecto [${def.foodEffectBadge}] activado.`);
    }
    setSelectedItem(null);
    setTimeout(() => {
      setActionNotice(null);
      onClose();
    }, 1100);
  };

  const handleGrantEmergencyRations = () => {
    sound.playSFX('coin');
    addShelfItem({
      id: 'food_hamburguesa',
      name: 'Hamburguesa Artesanal',
      category: 'food',
      count: 3,
      icon: '/assets/items/hamburguesa.webp',
      rarity: 'SR',
      description: 'Hamburguesa de las colinas de Icespear. Otorga +25% Ataque Total en combate.',
    });
    addShelfItem({
      id: 'food_pizza',
      name: 'Pizza Fundida',
      category: 'food',
      count: 3,
      icon: '/assets/items/pizza.webp',
      rarity: 'SR',
      description: 'Queso fundido al horno de leña. Otorga +30% Defensa y Escudo Protector de 30 PV.',
    });
    addShelfItem({
      id: 'food_ramen',
      name: 'Ramen Humeante',
      category: 'food',
      count: 3,
      icon: '/assets/items/ramen.webp',
      rarity: 'SR',
      description: 'Caldo caliente y reconfortante. Restaura 40 PV y regenera +8 PV por turno.',
    });
    addShelfItem({
      id: 'food_pan_ajo',
      name: 'Panes de Ajo Dorados',
      category: 'food',
      count: 4,
      icon: '/assets/items/panes_de_ajo.webp',
      rarity: 'R',
      description: 'Crujientes con ajo y mantequilla. Otorga +2 Cargas Definitivas al instante.',
    });
    setActionNotice('¡Raciones de combate añadidas a tus estanterías!');
    setTimeout(() => setActionNotice(null), 2000);
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-start select-none bg-[#1d0b04] overflow-hidden animate-fade-in">
      {/* Background: Exact same vertical wood planks as main inventory */}
      <img
        src="/assets/backgrounds/fondo inventario app.webp"
        alt="Fondo Estanterías"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0 brightness-90 contrast-105"
      />

      {/* Subtle flat dark vignette */}
      <div className="absolute inset-0 bg-[#140A05]/45 pointer-events-none z-0" />

      {/* Floating Action Notice Banner */}
      {actionNotice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 mat-brass border-2 border-[#2A1407] rounded-lg shadow-[0_3px_0_#160702] text-[#2B1204] text-xs sm:text-sm font-black flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#7c3d13]" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Top Header: Single Wood Hanging Sign for Consumables */}
      <div className="relative z-20 w-full pt-1 px-3 flex items-start justify-between pointer-events-auto">
        {/* Left Spacer for symmetry */}
        <div className="w-9" />

        {/* Center: Single hanging wooden sign (identical to InventoryView) */}
        <div className="flex flex-col items-center">
          <div className="relative w-[68px] h-[86px] sm:w-[74px] sm:h-[94px] flex items-center justify-center">
            {/* Hanging sign asset with chains */}
            <img
              src="/assets/items/cartel shop.webp"
              alt="Consumibles"
              className="w-full h-full object-contain pointer-events-none filter drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)] brightness-105"
            />
            {/* Category Emblem inside lower square carved box */}
            <div className="absolute bottom-3 sm:bottom-3.5 inset-x-0 flex items-center justify-center pointer-events-none">
              <img
                src="/assets/items/hamburguesa.webp"
                alt="Comida"
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain filter drop-shadow-[0_0_8px_rgba(255,255,255,0.9)] brightness-110"
              />
            </div>
          </div>
          <span className="mt-1 font-serif font-black text-[11px] sm:text-[12px] text-[#FDE68A] tracking-wider uppercase mat-wood-dark px-3 py-0.5 rounded-lg border-2 border-[#E5A93B] shadow-[0_2px_0_#160702]">
            Consumibles
          </span>
        </div>

        {/* Top-Right Close Button: Returns directly to combat */}
        <button
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          className="mt-2 w-9 h-9 rounded-lg mat-crimson border-2 border-[#2A0B07] text-white flex items-center justify-center shadow-[0_2px_0_#2A0B07] active:translate-y-0.5 transition-transform cursor-pointer z-30"
          title="Volver al combate"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Food Buff Banner */}
      <div className="relative z-20 w-full px-3 mt-1.5 flex justify-center">
        {activeFoodBuff ? (
          <div className="w-full max-w-[370px] mat-wood-oak border-2 border-[#E5A93B] rounded-xl px-3 py-1.5 flex items-center justify-between shadow-[0_3px_0_#160702]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative w-7 h-7 shrink-0 rounded-lg mat-wood-dark border border-[#E5A93B] p-0.5 flex items-center justify-center">
                <DishIcon
                  src={activeFoodBuff.icon}
                  alt={activeFoodBuff.name}
                  className="w-full h-full object-contain filter drop-shadow"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] uppercase font-black tracking-wider text-amber-300 leading-none flex items-center gap-1 min-w-0">
                  <span className="shrink-0">Plato Activo</span>
                  <span className="text-[9px] px-1 py-0.2 mat-brass border border-[#2A1407] text-[#2B1204] font-black rounded truncate max-w-[140px]">
                    {activeFoodBuff.foodEffectBadge}
                  </span>
                </span>
                <span className="text-[11px] font-bold text-stone-100 truncate leading-tight">
                  {activeFoodBuff.name}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0 pl-2">
              <span className="text-[9px] text-amber-300 font-mono font-bold block">
                {activeFoodBuff.shieldHp ? `Escudo: ${activeFoodBuff.shieldHp} PV` : 'Activo todo el combate'}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[370px] mat-wood-dark border-2 border-[#2A1407] rounded-xl px-3 py-1 flex items-center justify-center gap-2 text-center text-[10px] text-[#F4E1C1] shadow-[0_2px_0_#160702]">
            <Utensils className="w-3.5 h-3.5 text-amber-400" />
            <span>Sin ración activa: ¡Elige una provisión para potenciar al equipo!</span>
          </div>
        )}
      </div>

      {/* 4 Wooden Shelves: Matching InventoryView geometry */}
      <div className="relative z-10 w-full flex-1 flex flex-col justify-start pt-6 sm:pt-8 overflow-hidden pointer-events-auto">
        {SHELF_ROWS.map((rowIndex) => {
          const shelfStartIndex = rowIndex * SLOTS_PER_ROW;
          const shelfItems = allConsumables.slice(shelfStartIndex, shelfStartIndex + SLOTS_PER_ROW);
          const hasItemsOnShelf = shelfItems.length > 0;

          return (
            <div
              key={rowIndex}
              className="relative w-full mb-8 sm:mb-9 flex flex-col items-center overflow-visible"
            >
              {/* If items exist on this shelf, render their wooden plates and item sprites */}
              {hasItemsOnShelf ? (
                <div className="absolute bottom-[58px] sm:bottom-[64px] inset-x-0 w-full px-2 sm:px-3 flex items-end justify-between z-10 pointer-events-auto">
                  {Array.from({ length: SLOTS_PER_ROW }).map((_, slotIdx) => {
                    const item = shelfItems[slotIdx];
                    if (!item) {
                      return <div key={slotIdx} className="flex-1 max-w-[70px] h-[56px]" />;
                    }

                    const isCurrentlyActive = activeFoodBuff?.id === item.id;

                    return (
                      <div
                        key={slotIdx}
                        className="relative flex-1 flex flex-col items-center justify-end max-w-[72px]"
                      >
                        {/* Round wooden plate resting directly on the top surface plane */}
                        <div className="relative w-[62px] sm:w-[68px] aspect-[1/0.46] flex items-center justify-center">
                          <img
                            src="/assets/items/base item app.webp"
                            alt=""
                            className="w-full h-full object-contain pointer-events-none filter drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
                          />
                        </div>

                        {/* Item seated upright on the plate */}
                        <button
                          onClick={() => {
                            sound.playSFX('click');
                            setSelectedItem(item);
                          }}
                          className={`absolute bottom-2.5 sm:bottom-3 inset-x-0 mx-auto w-12 h-12 sm:w-13 sm:h-13 flex items-center justify-center group cursor-pointer transition-transform hover:scale-115 active:scale-95 z-10 ${
                            isCurrentlyActive ? 'ring-2 ring-[#F5C542] rounded-lg' : ''
                          }`}
                          title={`${item.name} (${item.count})`}
                        >
                          <DishIcon
                            src={item.icon}
                            alt={item.name}
                            className="w-full h-full object-contain filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)] group-hover:brightness-110"
                          />
                        </button>

                        {/* Active Badge on top */}
                        {isCurrentlyActive && (
                          <span className="absolute -top-2 inset-x-0 mx-auto w-max px-1 py-0.2 bg-amber-500 text-stone-950 text-[7px] font-black uppercase tracking-tight rounded shadow z-30 animate-bounce">
                            ACTIVO
                          </span>
                        )}

                        {/* Quantity Number positioned at bottom right of plate */}
                        <span className="absolute bottom-0 right-0 sm:right-0.5 text-xs sm:text-[13px] font-black font-sans text-white leading-none tracking-tight drop-shadow-[0_2px_2px_rgba(0,0,0,1)] pointer-events-none select-none z-20">
                          {item.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Wooden Shelf Plank: adjusted 15% to the left (-40% translate) matching InventoryView */}
              <div className="relative z-0 w-[126%] left-1/2 -translate-x-[40%] max-w-none h-[103px] sm:h-[113px]">
                <img
                  src="/assets/items/baldas.webp"
                  alt="Estantería"
                  className="w-full h-full object-fill pointer-events-none drop-shadow-[0_10px_20px_rgba(0,0,0,0.95)]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State Banner if player has 0 consumables */}
      {allConsumables.length === 0 && (
        <div className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center text-center px-4 py-3 mat-wood-oak border-2 border-[#E5A93B] rounded-2xl shadow-[0_4px_0_#160702] max-w-[280px] pointer-events-auto">
          <Utensils className="w-7 h-7 text-amber-300 mb-1" />
          <span className="font-serif font-black text-amber-200 text-sm">Sin Comida de Combate</span>
          <p className="text-[11px] text-[#F4E1C1] mt-1 leading-snug">
            No tienes platos en la mochila. Puedes solicitar una cesta de provisiones para tus héroes en combate.
          </p>
          <button
            onClick={handleGrantEmergencyRations}
            className="mt-3 px-4 py-1.5 mat-brass border-2 border-[#2A1407] text-[#2B1204] font-serif font-black text-xs rounded-lg shadow-[0_2px_0_#2A1407] cursor-pointer flex items-center gap-1.5 active:translate-y-0.5 transition-transform"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2B1204]" />
            <span>Recibir Raciones de Combate</span>
          </button>
        </div>
      )}

      {/* Bottom Bar: Back to Combat */}
      <div className="relative z-20 w-full p-2.5 bg-[#120703] border-t-2 border-[#2A1407] flex items-center justify-between">
        <span className="text-[10px] text-[#F4E1C1]">
          En mochila: <strong className="text-[#FDE68A]">{allConsumables.length}</strong> tipos de consumibles
        </span>
        <button
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          className="px-4 py-1.5 mat-wood-oak border-2 border-[#E5A93B] text-[#F4E1C1] font-serif font-black text-xs rounded-lg cursor-pointer active:translate-y-0.5 transition-transform shadow-[0_2px_0_#160702]"
        >
          Volver al Combate
        </button>
      </div>

      {/* Item Detail & Action Inspector Modal */}
      {selectedItem && (() => {
        const def = getCombatConsumableDefinition(selectedItem.id, selectedItem.name);
        const isCurrentlyActive = activeFoodBuff?.id === selectedItem.id;

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedItem(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-3 select-none animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[368px] h-[min(86vh,520px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                  setSelectedItem(null);
                }}
                aria-label="Cerrar detalle"
                className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
              >
                <img
                  src="/assets/ui/sello_cerrar.webp"
                  alt="Cerrar"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                />
              </button>

              <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col justify-between overflow-y-auto no-scrollbar">
                {/* Modal Header */}
                <div className="flex items-center justify-center gap-2 pb-2 border-b border-[#8A5A2B]/40">
                  <span className="px-1.5 py-0.5 mat-brass border border-[#2A1407] text-[#2B1204] text-[10px] font-black rounded uppercase">
                    {selectedItem.rarity || 'SR'}
                  </span>
                  <span className="font-serif font-black text-[#2d1204] text-sm truncate max-w-[200px]">
                    {selectedItem.name}
                  </span>
                </div>

                {/* Item Showcase Card */}
                <div className="mat-parchment-inset border border-[#8A5A2B]/60 rounded-lg p-3 flex flex-col items-center space-y-2 my-2">
                  <div className="relative w-18 h-18 flex items-center justify-center">
                    <img
                      src="/assets/items/base item app.webp"
                      alt=""
                      className="absolute bottom-0 w-20 object-contain pointer-events-none"
                    />
                    <DishIcon
                      src={selectedItem.icon}
                      alt={selectedItem.name}
                      className="w-15 h-15 object-contain relative z-10 filter drop-shadow-md"
                    />
                  </div>

                  <div className="text-xs text-[#4c240c] font-bold">
                    Disponibles: <span className="text-[#2d1204] font-mono font-black">{selectedItem.count}</span> unidades
                  </div>

                  {/* Effect Banner Card */}
                  <div className="w-full p-2.5 rounded-lg mat-wood-dark border-2 border-[#2A1407]">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider flex items-center gap-1 shrink-0 pt-0.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Banquete</span>
                      </span>
                      <span className="px-2 py-0.5 mat-brass border border-[#2A1407] text-[#2B1204] text-[9.5px] font-black rounded uppercase text-right leading-tight">
                        {def.foodEffectBadge}
                      </span>
                    </div>
                    <h4 className="font-serif font-bold text-xs text-amber-100 mb-0.5">
                      {def.foodEffectTitle}
                    </h4>
                    <p className="text-[10.5px] text-stone-200 leading-snug">
                      {def.detailedEffect}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-1.5 pt-1">
                  <button
                    onClick={() => handleUseFoodInBattle(selectedItem)}
                    className="w-full py-2 mat-emerald border-2 border-[#103824] text-white font-serif font-black text-xs rounded-lg shadow-[0_3px_0_#103824] cursor-pointer flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform uppercase tracking-wider"
                  >
                    <Utensils className="w-4 h-4 text-[#FEF08A]" />
                    <span>
                      {isCurrentlyActive ? 'Renovar Banquete (1)' : 'Comer / Usar (1)'}
                    </span>
                  </button>

                  <button
                    onClick={() => setSelectedItem(null)}
                    className="w-full py-1.5 mat-wood-oak border-2 border-[#2A1407] text-[#F4E1C1] font-serif font-bold text-xs rounded-lg shadow-[0_2px_0_#160702] cursor-pointer active:translate-y-0.5"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
