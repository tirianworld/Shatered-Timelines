import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Compass,
  Gem,
  Hammer,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  useGame,
  ShelfItem,
  isWeaponShelfItem,
  isUpgradableShelfEquipment,
  getDefaultEquipmentStats,
} from '../context/GameContext';
import { sound } from '../services/soundService';
import { NormalizedItemIcon } from './NormalizedItemIcon';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';

export type { ShelfItem };

type CategoryId = 'all' | 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
type SortMode = 'default' | 'rarity' | 'count' | 'value';

interface CategoryConfig {
  id: CategoryId;
  shortLabel: string;
  name: string;
  iconSrc: string;
}

const CATEGORIES: readonly CategoryConfig[] = [
  {
    id: 'all',
    shortLabel: 'Todos',
    name: 'Toda la Estantería',
    iconSrc: '/assets/items/moneda_de_moonhaven.webp',
  },
  {
    id: 'materials',
    shortLabel: 'Mat.',
    name: 'Materiales',
    iconSrc: '/assets/items/escamas_de_cryovain.webp',
  },
  {
    id: 'food',
    shortLabel: 'Cons.',
    name: 'Consumibles',
    iconSrc: '/assets/items/hamburguesa.webp',
  },
  {
    id: 'tools',
    shortLabel: 'Forja',
    name: 'Herramientas',
    iconSrc: '/assets/items/kit_de_herreria_app.webp',
  },
  {
    id: 'cards',
    shortLabel: 'Cartas',
    name: 'Cartas',
    iconSrc: '/assets/items/Cartas Tribunal app.webp',
  },
  {
    id: 'equipment',
    shortLabel: 'Equipo',
    name: 'Equipamiento',
    iconSrc: '/src/assets/images/forge_icon_anillos.webp',
  },
];

const CategoryTabIcon: React.FC<{
  categoryId: CategoryId;
  src: string;
  isActive: boolean;
}> = ({ categoryId, src, isActive }) => {
  const [errored, setErrored] = useState(false);

  if (errored) {
    const cls = `w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#240F04]' : 'text-[#FDE68A]'}`;
    switch (categoryId) {
      case 'materials':
        return <Gem className={cls} />;
      case 'food':
        return <Utensils className={cls} />;
      case 'tools':
        return <Hammer className={cls} />;
      case 'cards':
        return <BookOpen className={cls} />;
      case 'equipment':
        return <Shield className={cls} />;
      default:
        return <Package className={cls} />;
    }
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setErrored(true)}
      className="w-3.5 h-3.5 object-contain shrink-0"
    />
  );
};

const CATEGORY_LABELS: Record<ShelfItem['category'], string> = {
  materials: 'Material',
  food: 'Consumible',
  tools: 'Herramienta',
  cards: 'Grimorio / Carta',
  equipment: 'Equipamiento',
};

const RARITY_RANK: Record<string, number> = {
  UR: 4,
  SSR: 3,
  SR: 2,
  R: 1,
};

const SORT_ORDER: SortMode[] = ['default', 'rarity', 'count', 'value'];

const SORT_LABELS: Record<SortMode, string> = {
  default: 'Orden',
  rarity: 'Rareza',
  count: 'Cant.',
  value: 'Valor',
};

const ITEMS_PER_SHELF = 5;
const MIN_SHELVES = 4;

const getRarityRingBorder = (rarity?: string): string => {
  switch (rarity) {
    case 'UR':
      return 'border-[#FACC15] text-[#FEF08A]';
    case 'SSR':
      return 'border-[#F59E0B] text-[#FDE68A]';
    case 'SR':
      return 'border-[#C084FC] text-[#F3E8FF]';
    default:
      return 'border-[#C88D32] text-[#FEF3C7]';
  }
};

const getRarityAccentDot = (rarity?: string): string => {
  switch (rarity) {
    case 'UR':
      return 'bg-[#FACC15]/20 border-[#FACC15]';
    case 'SSR':
      return 'bg-[#F59E0B]/15 border-[#F59E0B]';
    case 'SR':
      return 'bg-[#A855F7]/15 border-[#C084FC]';
    default:
      return 'bg-transparent border-transparent';
  }
};

const FlatShelfPlank: React.FC = () => (
  <div
    aria-hidden="true"
    className="relative z-20 -mt-[3px] w-full h-[14px] rounded-[3px] mat-wood-oak bg-[#6B3719] border-2 border-[#240F04] shadow-[inset_0_2px_0_#9A562B,0_4px_0_#160702] flex items-center justify-between px-0.5 pointer-events-none select-none overflow-hidden"
  >
    <span className="relative z-10 w-2.5 h-full mat-brass bg-[#C88D32] border-r-2 border-[#240F04] flex items-center justify-center">
      <span className="w-1 h-1 rounded-full bg-[#240F04]" />
    </span>
    {/* Juntas de tablón cartoony */}
    <span className="w-[2px] h-full bg-[#240F04]/55" />
    <span className="w-[2px] h-full bg-[#240F04]/55" />
    <span className="relative z-10 w-2.5 h-full mat-brass bg-[#C88D32] border-l-2 border-[#240F04] flex items-center justify-center">
      <span className="w-1 h-1 rounded-full bg-[#240F04]" />
    </span>
  </div>
);

export const InventoryView: React.FC = () => {
  const {
    shelfInventory,
    consumeShelfItem,
    sellShelfItem,
    openEquipmentUpgradeFromInventory,
    resetInventory,
    navigateTo,
    openItemSource,
  } = useGame();

  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedItem, setSelectedItem] = useState<ShelfItem | null>(null);
  const [sellQuantity, setSellQuantity] = useState<number>(1);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<{
    text: string;
    isError?: boolean;
    icon?: string;
  } | null>(null);

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const activeSelectedItem = useMemo(
    () =>
      selectedItem
        ? shelfInventory.find((it) => it.id === selectedItem.id) ?? selectedItem
        : null,
    [selectedItem, shelfInventory]
  );

  useEffect(() => {
    setSellQuantity(1);
  }, [activeSelectedItem?.id]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!selectedItem && !resetModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setSelectedItem(null);
        setResetModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, resetModalOpen]);

  const showNotice = (text: string, isError = false, icon?: string) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setActionNotice({ text, isError, icon });
    noticeTimerRef.current = setTimeout(() => setActionNotice(null), 2700);
  };

  const totalUnits = useMemo(
    () => shelfInventory.reduce((sum, it) => sum + it.count, 0),
    [shelfInventory]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = shelfInventory.filter((it) => {
      if (activeCategory !== 'all' && it.category !== activeCategory) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        (it.description || '').toLowerCase().includes(q)
      );
    });

    if (sortMode === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortMode === 'rarity') {
        const diff = (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0);
        if (diff !== 0) return diff;
        return b.count - a.count || a.name.localeCompare(b.name);
      }
      if (sortMode === 'count') {
        return b.count - a.count || a.name.localeCompare(b.name);
      }
      return (b.priceGold || 0) - (a.priceGold || 0) || a.name.localeCompare(b.name);
    });
  }, [shelfInventory, activeCategory, searchQuery, sortMode]);

  const totalVaultGold = useMemo(
    () => filteredItems.reduce((sum, it) => sum + (it.priceGold || 0) * it.count, 0),
    [filteredItems]
  );

  const shelfRows = useMemo(() => {
    const rowCount = Math.max(MIN_SHELVES, Math.ceil(filteredItems.length / ITEMS_PER_SHELF));
    const rows: (ShelfItem | null)[][] = [];
    for (let r = 0; r < rowCount; r++) {
      const slice: (ShelfItem | null)[] = [];
      for (let c = 0; c < ITEMS_PER_SHELF; c++) {
        slice.push(filteredItems[r * ITEMS_PER_SHELF + c] ?? null);
      }
      rows.push(slice);
    }
    return rows;
  }, [filteredItems]);

  const activeCategoryMeta =
    CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  const handleCycleSort = () => {
    sound.playSFX('click');
    const idx = SORT_ORDER.indexOf(sortMode);
    setSortMode(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  const handleUseItem = (item: ShelfItem) => {
    const success = consumeShelfItem(item.id);
    if (success) {
      sound.playSFX('powerup');
      const xpSuffix =
        item.effectType === 'xp' && item.effectValue
          ? ` (+${item.effectValue} EXP al equipo)`
          : '';
      showNotice(`¡Has consumido 1× ${item.name}!${xpSuffix}`, false, item.icon);
      setSelectedItem(null);
    } else {
      sound.playSFX('hurt');
      showNotice(`No quedan unidades de ${item.name}.`, true);
    }
  };

  const handleUpgradeItem = (item: ShelfItem) => {
    sound.playSFX('click');
    setSelectedItem(null);
    openEquipmentUpgradeFromInventory(item);
  };

  const handleSellItem = (item: ShelfItem, quantity: number) => {
    const qty = Math.max(1, Math.min(item.count, Math.floor(quantity)));
    const success = sellShelfItem(item.id, qty);
    if (success) {
      const gained = (item.priceGold || 0) * qty;
      showNotice(
        `¡Vendido ${qty}× ${item.name} por +${gained.toLocaleString('en-US')} Oro!`,
        false,
        item.icon
      );
      setSelectedItem(null);
    } else {
      sound.playSFX('hurt');
      showNotice(`No se pudo vender ${item.name}.`, true);
    }
  };

  const handleConfirmReset = () => {
    sound.playSFX('click');
    resetInventory();
    setSelectedItem(null);
    setResetModalOpen(false);
    showNotice('¡Estantería reiniciada a 0!');
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;
  const isBodyPortal = typeof document !== 'undefined' && portalTarget === document.body;

  return (
    <div className="relative w-full h-full flex-1 flex flex-col overflow-hidden select-none text-[#FEF3C7]">
      {/* Fondo intacto de vitrina abierta */}
      <img
        src="/src/assets/images/inventory_shelf_cabinet_bg_1795629994281.jpg"
        alt="Estantería de Inventario"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
      />

      <div className="relative z-10 flex-1 flex flex-col min-h-0 px-[6.4%] pt-2.5 pb-[70px]">
        {/* 1. CABECERA PLANA CON OMBREADO SIMPLE */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-1 pb-1.5">
          <div className="min-w-0">
            <h1 className="font-serif font-black text-[15px] text-[#FEF3C7] tracking-tight leading-none [text-shadow:0_2px_0_#160702] truncate">
              {activeCategoryMeta.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-[9.5px] font-bold text-[#F3DFC1] leading-none tabular-nums [text-shadow:0_1.5px_0_#160702] whitespace-nowrap">
              <span>{filteredItems.length} {activeCategory === 'equipment' ? 'piezas' : 'objetos'}</span>
              <span aria-hidden="true" className="text-[#C88D32]">·</span>
              <span>{totalUnits.toLocaleString('es-ES')} uds</span>
              <span aria-hidden="true" className="text-[#C88D32]">·</span>
              <span className="inline-flex items-center gap-0.5 text-[#FDE047] font-mono font-black">
                <img
                  src="/assets/items/moneda_de_moonhaven.webp"
                  alt="Oro"
                  referrerPolicy="no-referrer"
                  className="w-2.5 h-2.5 object-contain"
                />
                {totalVaultGold.toLocaleString('en-US')}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setSearchOpen((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              title="Buscar objeto"
              aria-label="Buscar objeto"
              className={`w-[28px] h-[28px] rounded-[6px] border-2 flex items-center justify-center cursor-pointer active:translate-y-[1px] transition-transform ${
                searchOpen
                  ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                  : 'mat-wood-oak bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702] hover:bg-[#592D15]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleCycleSort}
              title={`Orden: ${SORT_LABELS[sortMode]}`}
              aria-label={`Cambiar orden (${SORT_LABELS[sortMode]})`}
              className={`h-[28px] px-2 rounded-[6px] border-2 flex items-center justify-center gap-1 cursor-pointer active:translate-y-[1px] transition-transform ${
                sortMode !== 'default'
                  ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                  : 'mat-wood-oak bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702] hover:bg-[#592D15]'
              }`}
            >
              <ArrowUpDown className="w-3 h-3" />
              <span className="font-serif font-black text-[8.5px] whitespace-nowrap">
                {SORT_LABELS[sortMode]}
              </span>
            </button>

            {shelfInventory.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setResetModalOpen(true);
                }}
                title="Reiniciar estantería"
                aria-label="Reiniciar estantería"
                className="w-[28px] h-[28px] rounded-[6px] mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-2 border-[#1B0A03] text-[#FCA5A5] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702] flex items-center justify-center cursor-pointer active:translate-y-[1px] transition-transform"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2. PESTAÑAS PLANAS CON TEXTURA CARTOONY DE MATERIAL */}
        <div className="shrink-0 grid grid-cols-6 gap-1 px-0.5 pb-1.5">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                title={cat.name}
                onClick={() => {
                  sound.playSFX('click');
                  setActiveCategory(cat.id);
                }}
                className={`h-[34px] px-0.5 rounded-[6px] border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform active:translate-y-[1px] ${
                  isActive
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702] hover:bg-[#592D15]'
                }`}
              >
                <CategoryTabIcon
                  categoryId={cat.id}
                  src={cat.iconSrc}
                  isActive={isActive}
                />
                <span className="font-serif font-black text-[7.5px] leading-none whitespace-nowrap truncate max-w-full px-0.5">
                  {cat.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* BARRA DE BÚSQUEDA DESPLEGABLE DE MADERA OSCURA */}
        {searchOpen && (
          <div className="shrink-0 px-0.5 pb-1.5 animate-fade-in">
            <div className="h-[30px] px-2.5 rounded-[6px] mat-wood-dark bg-[#36190A] border-2 border-[#1B0A03] shadow-[inset_0_2px_0_#240F04] flex items-center">
              <Search className="w-3.5 h-3.5 text-[#FDE68A] shrink-0 mr-1.5" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en la estantería..."
                aria-label="Buscar objeto en el inventario"
                className="w-full bg-transparent text-[10.5px] font-serif font-bold text-[#FEF3C7] placeholder:text-[#D6B283]/75 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="text-[#FDE68A] hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* AVISO FLOTANTE DE PERGAMINO CARTOONY */}
        {actionNotice && (
          <div
            role="status"
            className="shrink-0 mx-0.5 mb-1.5 px-3 py-1.5 rounded-[8px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {actionNotice.icon && !actionNotice.isError ? (
                <NormalizedItemIcon
                  src={actionNotice.icon}
                  alt=""
                  boxClassName="w-6 h-6 shrink-0"
                />
              ) : (
                <span
                  className={`w-5 h-5 rounded-full border-2 border-[#2A1407] flex items-center justify-center shrink-0 ${
                    actionNotice.isError
                      ? 'mat-crimson bg-[#B93829] text-white'
                      : 'mat-emerald bg-[#1D8A5A] text-white'
                  }`}
                >
                  {actionNotice.isError ? (
                    <AlertCircle className="w-3 h-3" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3" />
                  )}
                </span>
              )}
              <span className="font-serif font-black text-[10px] text-[#240F04] leading-tight line-clamp-2">
                {actionNotice.text}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setActionNotice(null);
              }}
              aria-label="Cerrar aviso"
              className="w-5 h-5 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#D14332]"
            >
              <X className="w-3 h-3 stroke-[3]" />
            </button>
          </div>
        )}

        {/* 3. ESTANTERÍA DE BALDAS DE ROBLE CON TEXTURA CARTOONY */}
        <ForgeMaskedSlider
          hideScrollbar
          className="flex-1 min-h-0"
          contentClassName="pt-1 pb-2 space-y-2.5"
        >
          {filteredItems.length === 0 ? (
            <div className="space-y-3">
              <div className="mx-2 mt-2 py-4 px-4 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_4px_0_#160702] flex flex-col items-center justify-center text-center gap-1.5">
                <ShoppingBag className="w-6 h-6 text-[#6E3E1B]" />
                <p className="font-serif font-black text-[12px] text-[#240F04] leading-tight">
                  {shelfInventory.length === 0
                    ? 'Tu estantería está vacía'
                    : searchQuery.trim()
                    ? 'Sin coincidencias en la estantería'
                    : `Sin artículos en ${activeCategoryMeta.name}`}
                </p>
                <p className="text-[9.5px] font-bold text-[#5A3114] leading-snug max-w-[230px]">
                  {shelfInventory.length === 0
                    ? 'Los objetos que compres en la Tienda, forjes o destiles aparecerán colocados aquí.'
                    : searchQuery.trim()
                    ? 'Prueba con otro nombre o cambia de categoría.'
                    : 'Explora la Tienda, la Forja o la Botica para llenar estas baldas.'}
                </p>
                {searchQuery.trim() || activeCategory !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="mt-1 px-4 py-1.5 rounded-[6px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] font-serif font-black text-[10px] text-white cursor-pointer active:translate-y-[1px]"
                  >
                    Ver toda la Estantería
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      navigateTo('shop');
                    }}
                    className="mt-1 px-4 py-1.5 rounded-[6px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] font-serif font-black text-[10px] text-white cursor-pointer active:translate-y-[1px]"
                  >
                    Ir a la Tienda
                  </button>
                )}
              </div>

              {[0, 1, 2].map((emptyIdx) => (
                <div key={`empty-plank-${emptyIdx}`} className="pt-8">
                  <FlatShelfPlank />
                </div>
              ))}
            </div>
          ) : (
            shelfRows.map((row, rowIndex) => (
              <section
                key={`shelf-${rowIndex}`}
                aria-label={`Balda ${rowIndex + 1}`}
                className="relative pt-1"
              >
                <div className="relative z-10 grid grid-cols-5 gap-1 items-end px-1.5 min-h-[76px]">
                  {row.map((item, colIndex) => {
                    if (!item) {
                      return (
                        <div
                          key={`empty-${rowIndex}-${colIndex}`}
                          aria-hidden="true"
                          className="h-[68px] flex flex-col items-center justify-end pb-1"
                        >
                          <div className="w-9 h-1.5 rounded-full bg-[#160702]/35" />
                        </div>
                      );
                    }

                    const isWeapon = isWeaponShelfItem(item);
                    const itemLevel = Math.max(1, item.level ?? 1);
                    const badgeLabel = isWeapon ? `Nv.${itemLevel}` : `×${item.count}`;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSelectedItem(item);
                        }}
                        title={
                          isWeapon
                            ? `${item.name} · Nv.${itemLevel}`
                            : `${item.name} · ×${item.count}`
                        }
                        aria-label={
                          isWeapon
                            ? `${item.name}, nivel ${itemLevel}`
                            : `${item.name}, cantidad ${item.count}`
                        }
                        className="group relative flex flex-col items-center justify-end h-[74px] pb-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] rounded"
                      >
                        {/* Halo plano de rareza */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute bottom-2 w-[48px] h-[48px] rounded-full border transition-transform duration-150 group-hover:scale-105 ${getRarityAccentDot(
                            item.rarity
                          )}`}
                        />

                        <div className="relative z-10 flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-1.5 group-hover:scale-105 active:scale-95">
                          <NormalizedItemIcon
                            src={item.icon}
                            alt={item.name}
                            boxClassName="w-[46px] h-[46px]"
                            imgClassName="drop-shadow-[0_3px_0_rgba(18,6,2,0.55)]"
                          />

                          <span
                            className={`absolute -bottom-0.5 -right-1 z-20 px-1 min-w-[18px] h-[14px] rounded-[3px] border-2 font-mono tabular-nums font-black text-[8.5px] leading-none flex items-center justify-center shadow-[0_1.5px_0_#120601] ${
                              isWeapon && itemLevel > 1
                                ? 'bg-[#3B1D06] border-[#F59E0B] text-[#FDE047]'
                                : `bg-[#240F04] ${getRarityRingBorder(item.rarity)}`
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        </div>

                        {/* Sombra de contacto plana simple */}
                        <span
                          aria-hidden="true"
                          className="relative z-0 mt-0.5 w-10 h-[5px] rounded-full bg-[#120601]/70 transition-transform duration-150 group-hover:scale-75 group-hover:opacity-60"
                        />
                      </button>
                    );
                  })}
                </div>

                <FlatShelfPlank />

                <div className="relative z-10 grid grid-cols-5 gap-1 px-1.5 mt-1">
                  {row.map((item, colIndex) => (
                    <div
                      key={`lbl-${rowIndex}-${colIndex}`}
                      className="min-w-0 text-center"
                    >
                      {item ? (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setSelectedItem(item);
                          }}
                          className="w-full truncate font-serif font-bold text-[7.5px] leading-tight text-[#F6E3C2] hover:text-[#FDE047] [text-shadow:0_1.5px_0_#160702] cursor-pointer"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <span className="block h-[10px]" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </ForgeMaskedSlider>
      </div>

      {/* 4. MODAL INSPECTOR DE OBJETO PLANO CON OMBREADO SIMPLE */}
      {activeSelectedItem &&
        portalTarget &&
        (() => {
          const isWeaponSelected = isWeaponShelfItem(activeSelectedItem);
          const isUpgradable = isUpgradableShelfEquipment(activeSelectedItem);
          const currentLevel = Math.max(1, activeSelectedItem.level ?? 1);
          const currentStats =
            activeSelectedItem.stats &&
            (activeSelectedItem.stats.attack ||
              activeSelectedItem.stats.defense ||
              activeSelectedItem.stats.hp ||
              activeSelectedItem.stats.speed ||
              activeSelectedItem.stats.critRate)
              ? activeSelectedItem.stats
              : isUpgradable
                ? getDefaultEquipmentStats({ ...activeSelectedItem, level: currentLevel })
                : undefined;
          const showQuantityStepper = !isWeaponSelected && activeSelectedItem.count > 1;

          return createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Detalle de ${activeSelectedItem.name}`}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  sound.playSFX('click');
                  setSelectedItem(null);
                }
              }}
              className={`${
                isBodyPortal ? 'fixed' : 'absolute'
              } inset-0 z-[115] flex items-center justify-center bg-black/70 px-3 py-4 select-none animate-fade-in`}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[366px] h-[min(86%,565px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
              >
                <img
                  src="/assets/ui/rates_parchment_scroll.webp"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                />

                {/* Sello de lacre rojo X */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setSelectedItem(null);
                  }}
                  aria-label="Cerrar detalle de objeto"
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

                <div className="absolute inset-x-[9.8%] top-[12.8%] bottom-[13.2%] flex flex-col items-center justify-between gap-1.5 py-1 text-center overflow-y-auto no-scrollbar">
                  <div className="w-full pb-1.5 border-b-2 border-[#8E6232]/50 shrink-0 px-6">
                    <h3 className="font-serif font-black text-[15px] tracking-tight text-[#240F04] leading-none">
                      Detalle de Objeto
                    </h3>
                  </div>

                  {actionNotice && (
                    <div
                      role="status"
                      className={`w-full px-2.5 py-1 rounded-[6px] border-2 flex items-center justify-center gap-1.5 shrink-0 animate-fade-in ${
                        actionNotice.isError
                          ? 'mat-crimson bg-[#B93829] border-[#2A0B07] text-white'
                          : 'mat-emerald bg-[#1D8A5A] border-[#103824] text-white'
                      }`}
                    >
                      {actionNotice.isError ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="font-serif font-black text-[10px] leading-tight truncate">
                        {actionNotice.text}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col items-center w-full">
                    <button
                      type="button"
                      onClick={() =>
                        openItemSource({
                          id: activeSelectedItem.id,
                          name: activeSelectedItem.name,
                          icon: activeSelectedItem.icon,
                          description: activeSelectedItem.description,
                          categoryHint: activeSelectedItem.category,
                          ownedCountOverride: activeSelectedItem.count,
                          onNavigate: () => setSelectedItem(null),
                        })
                      }
                      title={`Pulsa para ver dónde conseguir ${activeSelectedItem.name}`}
                      aria-label={`Dónde conseguir ${activeSelectedItem.name}`}
                      className="group relative w-[68px] h-[68px] rounded-[10px] border-2 border-[#2A1407] mat-wood-dark bg-[#36190A] shadow-[inset_0_2px_0_#592D15,0_3px_0_#160702] flex items-center justify-center p-2 cursor-pointer hover:bg-[#4A2511] active:translate-y-[1px] transition-colors"
                    >
                      <NormalizedItemIcon
                        src={activeSelectedItem.icon}
                        alt={activeSelectedItem.name}
                        boxClassName="w-[46px] h-[46px]"
                      />
                      {isUpgradable && (
                        <span className="absolute -top-1.5 -left-1.5 z-20 px-1.5 h-[16px] rounded-[4px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] font-mono tabular-nums font-black text-[9px] text-[#240F04] flex items-center justify-center shadow-[0_1.5px_0_#160702]">
                          Nv.{currentLevel}
                        </span>
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1.5 -right-1.5 z-20 w-5 h-5 rounded-full mat-emerald bg-[#1D8A5A] border-2 border-[#103824] text-white flex items-center justify-center shadow-[0_2px_0_#103824]"
                      >
                        <Compass className="w-3 h-3" />
                      </span>
                    </button>

                    <h4 className="mt-2 font-serif font-black text-[15px] text-[#240F04] leading-tight line-clamp-2">
                      {activeSelectedItem.name}
                    </h4>
                    <p className="mt-1 text-[10.5px] font-bold text-[#6E3E1B] leading-none">
                      <span>{CATEGORY_LABELS[activeSelectedItem.category]}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono font-black text-[#8C2D19]">
                        {activeSelectedItem.rarity}
                      </span>
                      <span aria-hidden="true"> · </span>
                      {isWeaponSelected ? (
                        <>
                          <span>Nivel: </span>
                          <span className="font-mono tabular-nums font-black text-[#240F04]">
                            {currentLevel}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>En estantería: </span>
                          <span className="font-mono tabular-nums font-black text-[#240F04]">
                            {activeSelectedItem.count.toLocaleString('en-US')}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="w-full px-3 py-1.5 rounded-[8px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#C8A679] flex flex-col items-center justify-center text-center">
                    <p className="text-[10.5px] font-semibold text-[#3F1D08] leading-[1.35] line-clamp-3">
                      {activeSelectedItem.description ||
                        'Artículo guardado en la estantería de Icespear.'}
                    </p>
                    {activeSelectedItem.effectType === 'xp' && activeSelectedItem.effectValue && (
                      <p className="mt-1 text-[10px] font-extrabold text-[#103824] leading-none flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>
                          Otorga +{activeSelectedItem.effectValue} EXP al equipo al consumir
                        </span>
                      </p>
                    )}
                  </div>

                  {isUpgradable && currentStats && (
                    <div className="w-full px-3 py-1.5 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_1px_0_#592D15] text-[#FEF3C7] flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                      <span className="font-mono tabular-nums text-[10px] font-black text-[#FDE047]">
                        Nv.{currentLevel}
                      </span>
                      {typeof currentStats.attack === 'number' && (
                        <span className="text-[10px] font-mono tabular-nums font-black text-[#FCA5A5]">
                          ATQ +{currentStats.attack}
                        </span>
                      )}
                      {typeof currentStats.defense === 'number' && (
                        <span className="text-[10px] font-mono tabular-nums font-black text-[#93C5FD]">
                          DEF +{currentStats.defense}
                        </span>
                      )}
                      {typeof currentStats.hp === 'number' && (
                        <span className="text-[10px] font-mono tabular-nums font-black text-[#86EFAC]">
                          PV +{currentStats.hp}
                        </span>
                      )}
                      {typeof currentStats.speed === 'number' && currentStats.speed > 0 && (
                        <span className="text-[10px] font-mono tabular-nums font-black text-[#FDBA74]">
                          ENE +{currentStats.speed}
                        </span>
                      )}
                      {typeof currentStats.critRate === 'number' && currentStats.critRate > 0 && (
                        <span className="text-[10px] font-mono tabular-nums font-black text-[#F9A8D4]">
                          CRIT +{Math.round(currentStats.critRate * 100)}%
                        </span>
                      )}
                    </div>
                  )}

                  {/* Selector de cantidad con textura de esmeralda y latón (solo objetos apilables) */}
                  {showQuantityStepper && (
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSellQuantity((q) => Math.max(1, q - 1));
                        }}
                        disabled={sellQuantity <= 1}
                        aria-label="Disminuir cantidad"
                        className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] text-white shadow-[inset_0_2px_0_#6EE7B7/35,0_2px_0_#103824] flex items-center justify-center transition-colors ${
                          sellQuantity > 1
                            ? 'cursor-pointer hover:bg-[#239D68] active:translate-y-[1px]'
                            : 'opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <Minus className="w-3.5 h-3.5 stroke-[3]" />
                      </button>

                      <div className="min-w-[70px] h-[30px] px-2.5 rounded-[6px] mat-parchment-inset bg-[#E8CE9F] border-2 border-[#2A1407] flex items-center justify-center">
                        <span className="font-mono tabular-nums font-black text-[12.5px] text-[#240F04] leading-none">
                          ×{sellQuantity}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSellQuantity((q) => Math.min(activeSelectedItem.count, q + 1));
                        }}
                        disabled={sellQuantity >= activeSelectedItem.count}
                        aria-label="Aumentar cantidad"
                        className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] text-white shadow-[inset_0_2px_0_#6EE7B7/35,0_2px_0_#103824] flex items-center justify-center transition-colors ${
                          sellQuantity < activeSelectedItem.count
                            ? 'cursor-pointer hover:bg-[#239D68] active:translate-y-[1px]'
                            : 'opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSellQuantity(activeSelectedItem.count);
                        }}
                        disabled={
                          activeSelectedItem.count <= 1 ||
                          sellQuantity >= activeSelectedItem.count
                        }
                        className={`ml-1 px-2.5 h-[30px] rounded-[6px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702] font-serif font-black text-[10px] tracking-wide text-[#240F04] transition-colors ${
                          activeSelectedItem.count > 1 &&
                          sellQuantity < activeSelectedItem.count
                            ? 'cursor-pointer hover:bg-[#F2B84B] active:translate-y-[1px]'
                            : 'opacity-45 cursor-not-allowed'
                        }`}
                      >
                        MÁX
                      </button>
                    </div>
                  )}

                  <div className="w-full space-y-1.5">
                    <div className="flex items-center gap-2">
                      {activeSelectedItem.category === 'food' && (
                        <button
                          type="button"
                          onClick={() => handleUseItem(activeSelectedItem)}
                          className="flex-1 h-[38px] rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#FEF3C7] shrink-0" />
                          <span className="font-serif font-black text-[11px] text-white whitespace-nowrap">
                            Consumir ×1
                          </span>
                        </button>
                      )}

                      {isUpgradable && (
                        <button
                          type="button"
                          onClick={() => handleUpgradeItem(activeSelectedItem)}
                          title="Abrir el menú de Mejorar equipo"
                          className="flex-1 h-[38px] rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-colors"
                        >
                          <Hammer className="w-3.5 h-3.5 text-[#FEF3C7] shrink-0" />
                          <span className="font-serif font-black text-[11px] text-white whitespace-nowrap">
                            Mejorar
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleSellItem(
                            activeSelectedItem,
                            showQuantityStepper ? sellQuantity : 1
                          )
                        }
                        className="flex-1 h-[38px] rounded-[8px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F2B84B] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-colors"
                      >
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 object-contain shrink-0"
                        />
                        <span className="font-serif font-black text-[11px] text-[#240F04] whitespace-nowrap">
                          Vender{' '}
                          <span className="font-mono tabular-nums">
                            +
                            {(
                              (activeSelectedItem.priceGold || 0) *
                              (showQuantityStepper ? sellQuantity : 1)
                            ).toLocaleString('en-US')}
                          </span>
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openItemSource({
                          id: activeSelectedItem.id,
                          name: activeSelectedItem.name,
                          icon: activeSelectedItem.icon,
                          description: activeSelectedItem.description,
                          categoryHint: activeSelectedItem.category,
                          ownedCountOverride: activeSelectedItem.count,
                          onNavigate: () => setSelectedItem(null),
                        })
                      }
                      className="w-full h-[24px] flex items-center justify-center gap-1 text-[10px] font-serif font-extrabold text-[#5A3114] hover:text-[#240F04] cursor-pointer transition-colors"
                    >
                      <Compass className="w-3 h-3" />
                      <span>Ver dónde conseguir más unidades</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            portalTarget
          );
        })()}

      {/* 5. MODAL CONFIRMACIÓN DE REINICIO PLANO */}
      {resetModalOpen &&
        portalTarget &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reiniciar estantería"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setResetModalOpen(false);
              }
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[115] flex items-center justify-center bg-black/70 px-4 py-4 select-none animate-fade-in`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[344px] h-[min(60%,375px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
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
                  setResetModalOpen(false);
                }}
                aria-label="Cancelar reinicio"
                className="absolute top-[11.8%] right-[8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
              >
                <img
                  src="/assets/ui/sello_cerrar.webp"
                  alt="Cerrar"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
                />
              </button>

              <div className="absolute inset-x-[10%] top-[13.5%] bottom-[14%] flex flex-col items-center justify-between text-center gap-2 py-1">
                <div className="w-11 h-11 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] shadow-[0_2px_0_#2A0B07] flex items-center justify-center text-white shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </div>

                <div className="space-y-1 px-2">
                  <h3 className="font-serif font-black text-[15px] text-[#240F04] leading-tight">
                    ¿Vaciar la estantería?
                  </h3>
                  <p className="text-[10.5px] font-semibold text-[#5A3114] leading-snug">
                    Se eliminarán los {totalUnits.toLocaleString('es-ES')} objetos almacenados en las
                    baldas. Esta acción no se puede deshacer.
                  </p>
                </div>

                <div className="w-full flex items-center gap-2 pt-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setResetModalOpen(false);
                    }}
                    className="flex-1 h-[36px] rounded-[8px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F2B84B] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] font-serif font-black text-[11px] text-[#240F04] cursor-pointer active:translate-y-[1px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="flex-1 h-[36px] rounded-[8px] border-2 border-[#2A0B07] mat-crimson bg-[#B93829] hover:bg-[#D14332] shadow-[inset_0_2px_0_#FCA5A5/30,0_3px_0_#2A0B07] font-serif font-black text-[11px] text-white cursor-pointer active:translate-y-[1px]"
                  >
                    Vaciar todo
                  </button>
                </div>
              </div>
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
};
