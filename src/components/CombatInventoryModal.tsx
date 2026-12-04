import React, { useMemo, useState } from 'react';
import { useGame, ShelfItem } from '../context/GameContext';
import { sound } from '../services/soundService';
import { DishIcon } from './DishIcon';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import {
  Backpack,
  Sparkles,
  Utensils,
  Wine,
  X,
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
  onApplyFoodBuff: (
    item: ShelfItem,
    def: CombatConsumableDefinition
  ) => { stolenByBoss?: boolean; bossName?: string } | void;
}

type CombatBagFilter = 'all' | 'food' | 'potions';

/** 4 remaches metálicos de latón en las esquinas de las tarjetas de papel (estilo UI nuevo) */
const BrassCornerRivets: React.FC<{ small?: boolean }> = ({ small }) => {
  const size = small ? 'w-[5px] h-[5px]' : 'w-[7px] h-[7px]';
  const base = `pointer-events-none absolute z-20 ${size} rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E] shadow-[0_1px_0_rgba(28,8,3,0.45)]`;
  return (
    <>
      <span aria-hidden="true" className={`${base} ${small ? 'top-1.5 left-1.5' : 'top-2 left-2'}`} />
      <span aria-hidden="true" className={`${base} ${small ? 'top-1.5 right-1.5' : 'top-2 right-2'}`} />
      <span aria-hidden="true" className={`${base} ${small ? 'bottom-1.5 left-1.5' : 'bottom-2 left-2'}`} />
      <span aria-hidden="true" className={`${base} ${small ? 'bottom-1.5 right-1.5' : 'bottom-2 right-2'}`} />
    </>
  );
};

const isPotionLike = (item: { id: string; name: string; icon?: string }): boolean => {
  const l = `${item.id} ${item.name}`.toLowerCase();
  if ((item.icon || '').includes('#potion=') || (item.icon || '').includes('#cocktail=')) return true;
  if (item.id.startsWith('cocktail_ing_')) return true;
  return (
    l.includes('cóctel') ||
    l.includes('coctel') ||
    l.includes('cerveza') ||
    l.includes('sidra') ||
    l.includes('vino') ||
    l.includes('whisky') ||
    l.includes('vodka') ||
    l.includes('ron ') ||
    l.includes('gin ') ||
    l.includes('sake') ||
    l.includes('mezcal') ||
    l.includes('ajenjo') ||
    l.includes('hidromiel') ||
    l.includes('martini') ||
    l.includes('daiquiri') ||
    l.includes('ponche') ||
    l.includes('margarita') ||
    l.includes('highball') ||
    l.includes('tiki') ||
    l.includes('vermú') ||
    l.includes('vermu') ||
    l.includes('stout') ||
    l.includes('pilsner') ||
    l.includes('absenta') ||
    l.includes('sangría') ||
    l.includes('sangria') ||
    l.includes('sour') ||
    l.includes('ambrosía') ||
    l.includes('ambrosia') ||
    l.includes('cicuta') ||
    l.includes('vitriolo') ||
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
    l.includes('tónico')
  );
};

const rarityPillClass = (rarity?: string): string => {
  switch (rarity) {
    case 'UR':
      return 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b]';
    case 'SSR':
      return 'bg-[#fef3c7] border-[#d97706] text-[#92400e]';
    case 'SR':
      return 'bg-[#f3e8ff] border-[#7c3aed] text-[#5b21b6]';
    default:
      return 'bg-[#e0f2fe] border-[#0284c7] text-[#075985]';
  }
};

export const CombatInventoryModal: React.FC<CombatInventoryModalProps> = ({
  isOpen,
  onClose,
  activeFoodBuff,
  onApplyFoodBuff,
}) => {
  const { shelfInventory, inventory, consumeShelfItem, addShelfItem } = useGame();
  const [selectedItem, setSelectedItem] = useState<ShelfItem | null>(null);
  const [filter, setFilter] = useState<CombatBagFilter>('all');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Filter ONLY consumable items (Food, Potions, Elixirs, etc.)
  // Consolidating items from shelfInventory + inventory, excluding XP potions and non-Catarina estofados
  const allConsumables = useMemo(() => {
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
      if ((it.icon || '').includes('#potion=') || (it.icon || '').includes('#cocktail=')) return true;
      if (it.id.startsWith('cocktail_ing_')) return true;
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
        l.includes('comida') ||
        isPotionLike(it)
      );
    };

    const shelfConsumables = shelfInventory.filter(isConsumable);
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

    return [...shelfConsumables, ...extraConsumables];
  }, [shelfInventory, inventory]);

  const foodCount = useMemo(
    () => allConsumables.filter((item) => !isPotionLike(item)).length,
    [allConsumables]
  );
  const potionCount = useMemo(
    () => allConsumables.filter((item) => isPotionLike(item)).length,
    [allConsumables]
  );

  const visibleConsumables = useMemo(() => {
    if (filter === 'food') return allConsumables.filter((item) => !isPotionLike(item));
    if (filter === 'potions') return allConsumables.filter((item) => isPotionLike(item));
    return allConsumables;
  }, [allConsumables, filter]);

  if (!isOpen) return null;

  const handleUseFoodInBattle = (item: ShelfItem) => {
    const def = getCombatConsumableDefinition(item.id, item.name);
    sound.playSFX('powerup');
    sound.playSFX('coin');

    const result = onApplyFoodBuff(item, def);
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
    setActionNotice('¡Raciones de combate añadidas a tu mochila!');
    setTimeout(() => setActionNotice(null), 2000);
  };

  const filterTabs: { key: CombatBagFilter; label: string; count: number; icon: React.ReactNode }[] = [
    { key: 'all', label: 'Todos', count: allConsumables.length, icon: <Backpack className="w-3.5 h-3.5 shrink-0" /> },
    { key: 'food', label: 'Comida', count: foodCount, icon: <Utensils className="w-3.5 h-3.5 shrink-0" /> },
    { key: 'potions', label: 'Cócteles', count: potionCount, icon: <Wine className="w-3.5 h-3.5 shrink-0" /> },
  ];

  return (
    <div
      data-combat-inventory-modal="true"
      className="absolute inset-0 z-50 flex flex-col select-none bg-[#180903] overflow-hidden animate-fade-in text-[#240F04]"
    >
      {/* Fondo cálido de madera del inventario con viñeta suave */}
      <img
        src="/assets/backgrounds/fondo inventario app.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0 brightness-[0.62] contrast-105"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#140702]/75 via-[#1c0a04]/45 to-[#120602]/85 pointer-events-none z-0" />

      {/* Aviso flotante al usar un consumible */}
      {actionNotice && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[60] max-w-[90%] px-3.5 py-2 rounded-xl bg-[#FFFAF0] border-2 border-[#2A1407] shadow-[0_4px_0_#160702,0_8px_18px_rgba(0,0,0,0.65)] text-[#240F04] text-[11px] font-serif font-black flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#b45309] shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Contenedor principal enmarcado en roble y latón */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col m-2.5 rounded-2xl border-[3px] border-[#E5A93B] mat-wood-oak shadow-[0_12px_28px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(254,240,138,0.35)] overflow-hidden">
        {/* Cabecera de madera tallada */}
        <div className="relative px-3.5 py-2.5 mat-wood-dark border-b-2 border-[#2A1407] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl border-2 border-[#E5A93B] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400E] p-[2px] shadow-[0_2px_0_#160702] shrink-0">
              <div className="w-full h-full rounded-[9px] bg-[#2c1306] flex items-center justify-center">
                <Backpack className="w-4.5 h-4.5 text-[#FEF3C7]" />
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="font-serif font-black text-[15px] sm:text-[16px] text-[#FEF3C7] tracking-wide leading-tight truncate [text-shadow:0_2px_0_#140702]">
                Mochila de Combate
              </h2>
              <p className="text-[9px] font-mono uppercase tracking-[0.14em] text-[#FDE68A]/85 leading-none mt-0.5 truncate">
                Provisiones · Comida y Cócteles
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              onClose();
            }}
            aria-label="Volver al combate"
            title="Volver al combate"
            className="w-8 h-8 rounded-lg border-2 border-[#2A0B07] bg-gradient-to-b from-[#dc2626] to-[#991b1b] text-[#FEF3C7] flex items-center justify-center shadow-[0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Tarjeta de papel con remaches: Ración / Plato Activo */}
        <div className="px-3 pt-2.5 pb-1.5 shrink-0">
          <div className="relative rounded-xl bg-[#FFFAF0] border-2 border-[#2A1407] shadow-[0_3px_0_#160702] px-3 py-2">
            <BrassCornerRivets small />
            {activeFoodBuff ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-lg border-2 border-[#2A1407] bg-[#F5E6C8] p-1 flex items-center justify-center shrink-0">
                    <DishIcon
                      src={activeFoodBuff.icon}
                      alt={activeFoodBuff.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[8.5px] font-mono font-black uppercase tracking-wider text-[#92400e]">
                        Plato Activo
                      </span>
                      <span className="px-1.5 py-0.2 rounded border border-[#2A1407] mat-brass text-[#240F04] text-[8.5px] font-black uppercase">
                        {activeFoodBuff.foodEffectBadge}
                      </span>
                    </div>
                    <div className="font-serif font-black text-[12px] text-[#240F04] truncate leading-tight mt-0.5">
                      {activeFoodBuff.name}
                    </div>
                  </div>
                </div>
                <span className="text-[9px] font-mono font-bold text-[#7c3d13] shrink-0 text-right">
                  {activeFoodBuff.shieldHp ? `Escudo: ${activeFoodBuff.shieldHp} PV` : 'Todo el combate'}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 py-0.5 text-[10.5px] font-serif font-bold text-[#5a3114]">
                <Utensils className="w-3.5 h-3.5 text-[#b45309] shrink-0" />
                <span>Sin ración activa · Elige una provisión para potenciar a tu héroe</span>
              </div>
            )}
          </div>
        </div>

        {/* Bandeja tallada de pestañas (Todos / Comida / Pociones) */}
        <div className="px-3 pb-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl mat-wood-dark border-2 border-[#2A1407] shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
            {filterTabs.map(({ key, label, count, icon }) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setFilter(key);
                  }}
                  className={`h-[30px] px-2 rounded-lg border-[1.5px] flex items-center justify-center gap-1.5 font-serif text-[10.5px] transition-transform active:translate-y-[1px] cursor-pointer ${
                    active
                      ? 'mat-brass border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_1.5px_0_#FEF08A,0_2px_0_#160702]'
                      : 'bg-[#36190A] hover:bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] font-bold'
                  }`}
                >
                  {icon}
                  <span className="truncate">{label}</span>
                  <span
                    className={`px-1 py-0.2 rounded text-[8.5px] font-mono font-black ${
                      active ? 'bg-[#240F04]/15 text-[#240F04]' : 'bg-black/35 text-[#FEF3C7]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuadrícula desplazable de tarjetas de papel con remaches */}
        <div
          className="relative flex-1 min-h-0 overflow-hidden px-2"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 10px), transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 10px), transparent 100%)',
          }}
        >
          <ForgeMaskedSlider className="w-full h-full" contentClassName="px-1 py-2">
            {visibleConsumables.length === 0 ? (
              <div className="relative mx-auto my-6 max-w-[290px] rounded-xl bg-[#FFFAF0] border-2 border-[#2A1407] shadow-[0_4px_0_#160702] p-5 text-center space-y-2">
                <BrassCornerRivets />
                <div className="w-11 h-11 rounded-full bg-[#fef3c7] border-2 border-[#d97706]/60 flex items-center justify-center mx-auto">
                  <Utensils className="w-5 h-5 text-[#b45309]" />
                </div>
                <p className="font-serif font-black text-[13px] text-[#240F04]">
                  {allConsumables.length === 0 ? 'Sin Provisiones de Combate' : 'Sin objetos en esta categoría'}
                </p>
                <p className="text-[10.5px] text-[#5a3114] leading-snug">
                  {allConsumables.length === 0
                    ? 'No tienes comida ni cócteles en la mochila. Puedes recibir una cesta de raciones de emergencia.'
                    : 'Prueba otra pestaña para ver el resto de tus consumibles disponibles.'}
                </p>
                {allConsumables.length === 0 && (
                  <button
                    type="button"
                    onClick={handleGrantEmergencyRations}
                    className="mt-2 px-4 py-2 mat-brass border-2 border-[#2A1407] text-[#240F04] font-serif font-black text-[11px] rounded-lg shadow-[0_3px_0_#2A1407] cursor-pointer inline-flex items-center gap-1.5 active:translate-y-0.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Recibir Raciones de Combate</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {visibleConsumables.map((item) => {
                  const def = getCombatConsumableDefinition(item.id, item.name);
                  const isCurrentlyActive = activeFoodBuff?.id === item.id;
                  return (
                    <button
                      key={`${item.id}-${item.name}`}
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setSelectedItem(item);
                      }}
                      className={`group relative rounded-xl bg-[#FFFAF0] border-2 p-2.5 flex flex-col items-center text-center cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${
                        isCurrentlyActive
                          ? 'border-[#d97706] ring-2 ring-[#F5C542] shadow-[0_3px_0_#92400e]'
                          : 'border-[#2A1407] shadow-[0_3px_0_#160702]'
                      }`}
                    >
                      <BrassCornerRivets small />

                      {/* Rareza + Cantidad */}
                      <div className="w-full flex items-center justify-between gap-1 mb-1 px-0.5">
                        <span
                          className={`px-1 py-0.2 rounded border text-[7.5px] font-mono font-black uppercase leading-none ${rarityPillClass(
                            item.rarity
                          )}`}
                        >
                          {item.rarity || 'SR'}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-[#240F04] text-[#FEF3C7] text-[8.5px] font-mono font-black leading-none">
                          ×{item.count}
                        </span>
                      </div>

                      {/* Icono sobre platillo sutil */}
                      <div className="relative w-12 h-12 my-0.5 rounded-lg bg-[#F5E6C8]/85 border border-[#C89F68] flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
                        <DishIcon
                          src={item.icon}
                          alt={item.name}
                          className="w-full h-full object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
                        />
                        {isCurrentlyActive && (
                          <span className="absolute -bottom-1.5 inset-x-0 mx-auto w-max px-1 py-[1px] rounded bg-[#d97706] border border-[#2A1407] text-white text-[6.5px] font-black uppercase leading-none">
                            ACTIVO
                          </span>
                        )}
                      </div>

                      {/* Nombre legible en tinta oscura */}
                      <div className="font-serif font-black text-[10.5px] text-[#240F04] leading-tight line-clamp-2 min-h-[26px] flex items-center justify-center mt-1">
                        {item.name}
                      </div>

                      {/* Etiqueta rápida de efecto */}
                      <span className="mt-1 w-full px-1.5 py-0.5 rounded bg-[#fef3c7] border border-[#d99b38]/75 text-[#8c4b07] text-[8px] font-mono font-black truncate">
                        {def.foodEffectBadge}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </ForgeMaskedSlider>
        </div>

        {/* Barra inferior de madera tallada */}
        <div className="px-3.5 py-2.5 mat-wood-dark border-t-2 border-[#2A1407] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10.5px] font-serif font-bold text-[#F4E1C1]">
            En mochila:{' '}
            <strong className="font-mono text-[#FEF08A]">{allConsumables.length}</strong> consumibles
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              onClose();
            }}
            className="px-4 py-1.5 mat-brass border-2 border-[#2A1407] text-[#240F04] font-serif font-black text-[11px] rounded-lg shadow-[0_2px_0_#160702] hover:brightness-105 active:translate-y-0.5 cursor-pointer"
          >
            Volver al Combate
          </button>
        </div>
      </div>

      {/* Modal de detalle y confirmación en papel con remaches (estilo UI nuevo) */}
      {selectedItem && (() => {
        const def = getCombatConsumableDefinition(selectedItem.id, selectedItem.name);
        const isCurrentlyActive = activeFoodBuff?.id === selectedItem.id;

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedItem(null);
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#140A05]/82 p-3 select-none animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[348px] rounded-2xl border-[3px] border-[#E5A93B] mat-wood-oak p-2.5 shadow-[0_14px_30px_rgba(0,0,0,0.88)]"
            >
              <div className="relative rounded-xl bg-[#FFFAF0] border-2 border-[#2A1407] p-4 space-y-3 text-[#240F04] shadow-[inset_0_2px_0_#FFFFFF]">
                <BrassCornerRivets />

                {/* Cabecera del objeto */}
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#C89F68] pb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-13 h-13 rounded-xl bg-[#F5E6C8] border-2 border-[#2A1407] p-1.5 flex items-center justify-center shrink-0 shadow-[0_2px_0_#160702]">
                      <DishIcon
                        src={selectedItem.icon}
                        alt={selectedItem.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-black uppercase leading-none ${rarityPillClass(
                            selectedItem.rarity
                          )}`}
                        >
                          {selectedItem.rarity || 'SR'}
                        </span>
                        <span className="text-[9.5px] font-mono font-bold text-[#7a4b25]">
                          Disponibles: <strong className="text-[#240F04]">{selectedItem.count}</strong>
                        </span>
                      </div>
                      <h3 className="font-serif font-black text-[14px] text-[#240F04] leading-tight">
                        {selectedItem.name}
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setSelectedItem(null);
                    }}
                    aria-label="Cerrar detalle"
                    className="w-7 h-7 rounded-lg border-[1.5px] border-[#2A1407] bg-[#3B1C0E] text-[#FEF3C7] flex items-center justify-center hover:bg-[#5a2914] active:translate-y-0.5 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Caja de efecto en pergamino cálido legible */}
                <div className="rounded-xl bg-[#F5E6C8]/80 border-[1.5px] border-[#B88E56] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-mono font-black uppercase tracking-wider text-[#92400e] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#b45309]" />
                      <span>Efecto en Combate</span>
                    </span>
                    <span className="px-2 py-0.5 rounded border border-[#2A1407] mat-brass text-[#240F04] text-[9px] font-black uppercase">
                      {def.foodEffectBadge}
                    </span>
                  </div>
                  <h4 className="font-serif font-black text-[12.5px] text-[#240F04]">
                    {def.foodEffectTitle}
                  </h4>
                  {def.damageConversion && (
                    <div className="px-2 py-1 rounded-lg bg-[#2c1306] text-[#FEF08A] text-[10.5px] font-mono font-black flex items-center justify-between gap-2">
                      <span>Conversión: {def.damageConversion.label}</span>
                      {def.damageConversion.convertedBonusPct ? (
                        <span className="text-[#4ade80]">
                          +{Math.round(def.damageConversion.convertedBonusPct * 100)}%
                        </span>
                      ) : null}
                    </div>
                  )}
                  <p className="text-[11px] text-[#4E2A12] leading-snug">
                    {def.detailedEffect}
                  </p>
                </div>

                {/* Botones de acción */}
                <div className="flex gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setSelectedItem(null);
                    }}
                    className="flex-1 py-2 rounded-lg border-2 border-[#2A1407] bg-[#3B1C0E] text-[#FDE68A] font-serif font-bold text-[11px] shadow-[0_2px_0_#160702] hover:bg-[#4e2512] active:translate-y-0.5 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUseFoodInBattle(selectedItem)}
                    className="flex-[1.5] py-2 rounded-lg border-2 border-[#103824] mat-emerald text-white font-serif font-black text-[11px] shadow-[0_3px_0_#103824] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wide"
                  >
                    <Utensils className="w-3.5 h-3.5 text-[#FEF08A]" />
                    <span>{isCurrentlyActive ? 'Renovar (1)' : 'Usar (1)'}</span>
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
