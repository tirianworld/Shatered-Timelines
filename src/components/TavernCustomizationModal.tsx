import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Armchair,
  ArrowUpRight,
  Beer,
  BrickWall,
  Check,
  Flame,
  Gem,
  Lamp,
  Layers,
  Leaf,
  Paintbrush,
  Sparkles,
  X,
} from 'lucide-react';
import { GameHeader } from './GameHeader';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { useModularPropCutout } from '../utils/modularPropCutout';
import {
  TAVERN_CUSTOM_ITEMS,
  TAVERN_CUSTOM_SLOTS,
  TAVERN_THEMES,
  loadTavernCustomization,
  saveTavernCustomization,
  subscribeTavernCustomization,
  type TavernCustomItem,
  type TavernCustomSlotId,
  type TavernCustomizationState,
  type TavernThemeId,
} from '../data/tavernCustomizationData';

interface TavernCustomizationModalProps {
  onClose: () => void;
  onFeedback?: (message: string) => void;
}

const SOLID_PROP_OPTIONS = { punchInteriorPockets: false } as const;

const SLOT_ICONS: Record<TavernCustomSlotId, React.FC<{ className?: string }>> = {
  suelo: Layers,
  paredes: BrickWall,
  horno: Flame,
  barra: Beer,
  escalera: ArrowUpRight,
  mesas: Armchair,
  lamparas: Lamp,
  hojas: Leaf,
};

/** 4 remaches metálicos con relieve para esquinas de madera o placas */
const WoodCornerRivets: React.FC<{
  variant?: 'brass' | 'iron';
  offsetClass?: string;
  sizeClass?: string;
}> = ({ variant = 'brass', offsetClass = 'inset-[4px]', sizeClass = 'w-[6px] h-[6px]' }) => {
  const toneClass =
    variant === 'brass'
      ? 'bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#854D0E] border-[#240F04] shadow-[0_1px_1px_rgba(0,0,0,0.75)]'
      : 'bg-gradient-to-br from-[#E2E8F0] via-[#94A3B8] to-[#334155] border-[#0F172A] shadow-[0_1px_1px_rgba(0,0,0,0.85)]';

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${offsetClass} z-20`}>
      <span className={`absolute top-0 left-0 ${sizeClass} rounded-full border ${toneClass}`} />
      <span className={`absolute top-0 right-0 ${sizeClass} rounded-full border ${toneClass}`} />
      <span className={`absolute bottom-0 left-0 ${sizeClass} rounded-full border ${toneClass}`} />
      <span className={`absolute bottom-0 right-0 ${sizeClass} rounded-full border ${toneClass}`} />
    </div>
  );
};

interface CustomItemPreviewProps {
  item: TavernCustomItem;
}

const CROP_STARTER_LANTERN_LARGE = { x: 260, y: 0, w: 306, h: 515 } as const;
const CROP_STARTER_LANTERN_TALL = { x: 700, y: 0, w: 245, h: 712 } as const;
const CROP_STARTER_HERB_THREE = { x: 912, y: 135, w: 218, h: 213 } as const;
const CROP_STARTER_HERB_GARLAND = { x: 100, y: 512, w: 228, h: 194 } as const;
const CROP_STARTER_HERB_SKILLET = { x: 478, y: 540, w: 164, h: 198 } as const;

const CustomItemPreview: React.FC<CustomItemPreviewProps> = ({ item }) => {
  const isStarterLamps = item.slot === 'lamparas' && item.needsWhiteCutout;
  const isStarterHerbs = item.slot === 'hojas' && item.needsWhiteCutout;

  const starterLampLarge = useModularPropCutout(
    isStarterLamps ? item.assetSrc : '',
    CROP_STARTER_LANTERN_LARGE
  );
  const starterLampTall = useModularPropCutout(
    isStarterLamps ? item.assetSrc : '',
    CROP_STARTER_LANTERN_TALL
  );
  const starterHerbA = useModularPropCutout(
    isStarterHerbs ? item.assetSrc : '',
    CROP_STARTER_HERB_THREE
  );
  const starterHerbB = useModularPropCutout(
    isStarterHerbs ? item.assetSrc : '',
    CROP_STARTER_HERB_GARLAND
  );
  const starterHerbC = useModularPropCutout(
    isStarterHerbs ? item.assetSrc : '',
    CROP_STARTER_HERB_SKILLET
  );

  const singleCutout = useModularPropCutout(
    item.needsWhiteCutout && item.slot !== 'lamparas' && item.slot !== 'hojas'
      ? item.assetSrc
      : '',
    undefined,
    item.slot === 'mesas' || item.slot === 'escalera' ? undefined : SOLID_PROP_OPTIONS
  );

  if (item.slot === 'suelo' || item.slot === 'paredes') {
    return (
      <img
        src={item.assetSrc}
        alt={item.name}
        draggable={false}
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover ${
          item.slot === 'suelo' ? 'object-bottom scale-[1.18]' : 'object-top scale-[1.06]'
        }`}
      />
    );
  }

  if (item.slot === 'lamparas' && item.lampAssets) {
    const leftUrl = isStarterLamps ? starterLampLarge.url : item.lampAssets.largeSrc;
    const rightUrl = isStarterLamps ? starterLampTall.url : item.lampAssets.tallSrc;
    const ready = isStarterLamps ? starterLampLarge.ready && starterLampTall.ready : true;
    return ready ? (
      <div className="w-full h-full flex items-center justify-center gap-6 px-4 py-1.5">
        <img
          src={leftUrl}
          alt={item.name}
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.8)]"
        />
        <img
          src={rightUrl}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.8)]"
        />
      </div>
    ) : (
      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#FDE68A]/70">
        Cargando...
      </div>
    );
  }

  if (item.slot === 'hojas' && item.hangingAssets) {
    const srcA = isStarterHerbs ? starterHerbA.url : item.hangingAssets.threeSrc;
    const srcB = isStarterHerbs ? starterHerbB.url : item.hangingAssets.garlandSrc;
    const srcC = isStarterHerbs ? starterHerbC.url : item.hangingAssets.skilletSrc;
    const ready = isStarterHerbs
      ? starterHerbA.ready && starterHerbB.ready && starterHerbC.ready
      : true;
    return ready ? (
      <div className="w-full h-full flex items-center justify-center gap-4 px-4 py-2">
        <img
          src={srcA}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-[88%] w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        />
        <img
          src={srcB}
          alt={item.name}
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-[88%] w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        />
        <img
          src={srcC}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-[88%] w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        />
      </div>
    ) : (
      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#FDE68A]/70">
        Cargando...
      </div>
    );
  }

  const resolvedSrc = item.needsWhiteCutout
    ? singleCutout.ready
      ? singleCutout.url
      : ''
    : item.assetSrc;

  return resolvedSrc ? (
    <img
      src={resolvedSrc}
      alt={item.name}
      draggable={false}
      referrerPolicy="no-referrer"
      className="w-full h-full object-contain p-1.5 drop-shadow-[0_6px_10px_rgba(0,0,0,0.8)]"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#FDE68A]/70">
      Cargando...
    </div>
  );
};

export const TavernCustomizationModal: React.FC<TavernCustomizationModalProps> = ({
  onClose,
  onFeedback,
}) => {
  const { gold, astralShards, addGold, addAstralShards } = useGame();
  const [scale, setScale] = useState(1);
  const [activeSlot, setActiveSlot] = useState<TavernCustomSlotId>('suelo');
  const [customState, setCustomState] = useState<TavernCustomizationState>(() =>
    loadTavernCustomization()
  );
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setScale(Math.min(window.innerWidth / 407, window.innerHeight / 792));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  useEffect(() => {
    return subscribeTavernCustomization(setCustomState);
  }, []);

  const ownedSet = useMemo(() => new Set(customState.ownedIds), [customState.ownedIds]);

  const showNotice = (text: string, isError = false) => {
    setNotice({ text, isError });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 2600);
  };

  const slotItems = useMemo(
    () => TAVERN_CUSTOM_ITEMS.filter((item) => item.slot === activeSlot),
    [activeSlot]
  );

  const themeProgress = useMemo(() => {
    return TAVERN_THEMES.map((theme) => {
      const items = TAVERN_CUSTOM_ITEMS.filter((i) => i.theme === theme.id);
      const ownedItems = items.filter((i) => ownedSet.has(i.id));
      const allEquipped = items.every((i) => customState.equipped[i.slot] === i.id);
      return {
        theme,
        totalCount: items.length,
        ownedCount: ownedItems.length,
        ownedItems,
        allEquipped,
      };
    });
  }, [ownedSet, customState.equipped]);

  const handleClose = () => {
    sound.playSFX('click');
    onClose();
  };

  const handleEquip = (item: TavernCustomItem) => {
    if (!ownedSet.has(item.id)) return;
    sound.playSFX('tap');
    const next: TavernCustomizationState = {
      ...customState,
      equipped: {
        ...customState.equipped,
        [item.slot]: item.id,
      },
    };
    saveTavernCustomization(next);
    setCustomState(next);
    showNotice(`Equipado: ${item.name}`);
  };

  const handleBuyWithGold = (item: TavernCustomItem) => {
    if (ownedSet.has(item.id)) {
      handleEquip(item);
      return;
    }
    if (gold < item.priceGold) {
      sound.playSFX('hurt');
      showNotice(
        `No tienes suficiente Oro (necesitas ${item.priceGold.toLocaleString('es-ES')}).`,
        true
      );
      return;
    }

    addGold(-item.priceGold);
    sound.playSFX('victory');
    const next: TavernCustomizationState = {
      ownedIds: [...customState.ownedIds, item.id],
      equipped: {
        ...customState.equipped,
        [item.slot]: item.id,
      },
    };
    saveTavernCustomization(next);
    setCustomState(next);
    const msg = `¡Comprado y equipado: ${item.name}!`;
    showNotice(msg);
    onFeedback?.(msg);
  };

  const handleBuyWithDiamonds = (item: TavernCustomItem) => {
    if (ownedSet.has(item.id)) {
      handleEquip(item);
      return;
    }
    if (astralShards < item.priceDiamonds) {
      sound.playSFX('hurt');
      showNotice(
        `No tienes suficientes Diamantes (necesitas ${item.priceDiamonds.toLocaleString('es-ES')}).`,
        true
      );
      return;
    }

    addAstralShards(-item.priceDiamonds);
    sound.playSFX('victory');
    const next: TavernCustomizationState = {
      ownedIds: [...customState.ownedIds, item.id],
      equipped: {
        ...customState.equipped,
        [item.slot]: item.id,
      },
    };
    saveTavernCustomization(next);
    setCustomState(next);
    const msg = `¡Comprado y equipado: ${item.name}!`;
    showNotice(msg);
    onFeedback?.(msg);
  };

  const handleApplyOwnedTheme = (themeId: TavernThemeId) => {
    const ownedThemeItems = TAVERN_CUSTOM_ITEMS.filter(
      (i) => i.theme === themeId && ownedSet.has(i.id)
    );
    if (ownedThemeItems.length === 0) {
      sound.playSFX('hurt');
      showNotice('Desbloquea al menos una pieza de este estilo primero.', true);
      return;
    }
    sound.playSFX('powerup');
    const nextEquipped = { ...customState.equipped };
    for (const item of ownedThemeItems) {
      nextEquipped[item.slot] = item.id;
    }
    const next: TavernCustomizationState = {
      ...customState,
      equipped: nextEquipped,
    };
    saveTavernCustomization(next);
    setCustomState(next);
    const themeName = TAVERN_THEMES.find((t) => t.id === themeId)?.name ?? themeId;
    showNotice(`Aplicadas ${ownedThemeItems.length} piezas de ${themeName}`);
  };

  if (typeof document === 'undefined') return null;

  const activeSlotMeta = TAVERN_CUSTOM_SLOTS.find((s) => s.id === activeSlot);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Personalización de la Taberna"
        style={{
          width: 407,
          height: 792,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="relative flex flex-col bg-[#1c0803] shadow-2xl overflow-hidden shrink-0 select-none"
      >
        <GameHeader onBack={handleClose} />

        {/* Tablón tallado en madera y remaches estilo 7DS (fondo generado dedicado) */}
        <div className="relative flex-1 min-h-0 overflow-hidden bg-[#3a1a0a]">
          <img
            src="/assets/tavern/ui_custom_board.webp"
            alt=""
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
          />

          {/* 1. CABECERA SUPERIOR ENCAJADA EN LA VIGA DE MADERA CON REMACHES */}
          <div className="absolute left-[11.2%] right-[11.2%] top-[4.2%] h-[9.6%] z-20 flex items-center justify-between gap-2 px-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="relative w-9 h-9 rounded-[8px] border-2 border-[#240F04] mat-brass bg-[#E5A93B] text-[#240F04] shadow-[inset_0_1.5px_0_#FEF3C7,0_2.5px_0_#160702] flex items-center justify-center shrink-0">
                <WoodCornerRivets variant="iron" offsetClass="inset-[2px]" sizeClass="w-[4px] h-[4px]" />
                <Paintbrush className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-serif font-black text-[15px] leading-tight text-[#FEF3C7] truncate [text-shadow:0_2px_0_#160702]">
                  Personalizar Taberna
                </h2>
                <p className="text-[9.5px] font-bold text-[#FDE68A]/85 truncate [text-shadow:0_1px_0_#160702]">
                  {activeSlotMeta?.description ?? 'Combina madera, decoración y estilos'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar personalización"
              className="relative w-8 h-8 rounded-[7px] mat-crimson bg-[#B93829] hover:brightness-110 border-2 border-[#2A0B07] text-[#FFF7ED] shadow-[inset_0_1.5px_0_rgba(255,220,210,0.4),0_2.5px_0_#160702] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-all"
            >
              <WoodCornerRivets variant="brass" offsetClass="inset-[2px]" sizeClass="w-[3.5px] h-[3.5px]" />
              <X className="w-4 h-4 stroke-[2.8]" />
            </button>
          </div>

          {/* Aviso flotante remachado sobre el travesaño */}
          {notice && (
            <div
              role="status"
              className={`absolute left-[11.5%] right-[11.5%] top-[15.0%] z-30 px-3 py-1 rounded-[7px] border-2 text-[10px] font-serif font-black flex items-center justify-center gap-1.5 shadow-[0_3px_6px_rgba(0,0,0,0.85)] ${
                notice.isError
                  ? 'mat-crimson border-[#2A0B07] text-[#FEF2F2]'
                  : 'mat-emerald border-[#052E16] text-[#ECFDF5]'
              }`}
            >
              <WoodCornerRivets variant="brass" offsetClass="inset-[3px]" sizeClass="w-[4px] h-[4px]" />
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{notice.text}</span>
            </div>
          )}

          {/* 2. PANEL CENTRAL REMACHADO (PESTAÑAS DE MADERA + TARJETAS DE PERGAMINO Y ROBLE) */}
          <div className="absolute left-[11.5%] right-[11.5%] top-[20.4%] bottom-[19.8%] z-10 flex flex-col overflow-hidden rounded-[4px] px-1.5 pt-1.5 pb-1 shadow-[inset_0_6px_12px_rgba(10,4,1,0.55)]">
            {/* Pestañas de Categoría estilo placas de madera con remaches */}
            <div className="shrink-0 grid grid-cols-4 gap-1 pb-1.5">
              {TAVERN_CUSTOM_SLOTS.map((slot) => {
                const Icon = SLOT_ICONS[slot.id];
                const isActive = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      sound.playSFX('tap');
                      setActiveSlot(slot.id);
                    }}
                    className={`relative h-[38px] w-full flex flex-col items-center justify-center px-1 cursor-pointer transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded-[4px] group ${
                      isActive
                        ? 'scale-[1.03] brightness-105 drop-shadow-[0_2px_2px_rgba(18,6,1,0.9)]'
                        : 'opacity-85 hover:opacity-100 hover:scale-[1.01] drop-shadow-[0_2px_2px_rgba(18,6,1,0.7)]'
                    }`}
                    title={slot.label}
                  >
                    <img
                      src="/assets/items/shop_tab_plaque_v9.webp"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                    />
                    {isActive && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-[9%] inset-y-[14%] rounded-[2px] bg-[#FEF08A]/30 border border-[#F59E0B] z-10"
                      />
                    )}
                    <div className="relative z-20 flex flex-col items-center justify-center gap-0.5 max-w-[82%]">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          isActive
                            ? 'text-[#3B1203] scale-105'
                            : 'text-[#5C260B] group-hover:scale-105'
                        }`}
                      />
                      <span
                        className={`text-[7px] font-serif font-black uppercase tracking-tight leading-none whitespace-nowrap truncate drop-shadow-[0_1px_0_rgba(255,245,220,0.5)] ${
                          isActive ? 'text-[#240B02]' : 'text-[#4A1E09]'
                        }`}
                      >
                        {slot.shortLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Separador forjado en hierro con remaches de latón */}
            <div className="relative flex items-center justify-center gap-1.5 pb-1.5 shrink-0">
              <div
                aria-hidden="true"
                className="h-[6px] flex-1 px-1 rounded-[3px] mat-iron bg-[#3A3539] border border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_1.5px_0_#140702] flex items-center"
              >
                <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
              </div>
              <div className="rounded-[5px] border-2 border-[#181517] mat-iron bg-[#3A3539] px-2.5 py-[2px] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
                <span className="font-serif text-[8px] font-black uppercase tracking-[0.14em] text-[#FEF3C7] leading-none whitespace-nowrap">
                  {activeSlotMeta?.label}
                </span>
                <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
              </div>
              <div
                aria-hidden="true"
                className="h-[6px] flex-1 px-1 rounded-[3px] mat-iron bg-[#3A3539] border border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_1.5px_0_#140702] flex items-center justify-end"
              >
                <span className="w-1 h-1 rounded-full bg-[#E5A93B]" />
              </div>
            </div>

            {/* Listado scrollable dentro del cajón de madera */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-1.5 space-y-2.5">
              {slotItems.map((item) => {
                const isOwned = ownedSet.has(item.id);
                const isEquipped = customState.equipped[item.slot] === item.id;
                const themeMeta = TAVERN_THEMES.find((t) => t.id === item.theme);
                const canAffordGold = gold >= item.priceGold;
                const canAffordDiamonds = astralShards >= item.priceDiamonds;

                return (
                  <div
                    key={item.id}
                    className={`relative rounded-[10px] p-[5px] border-2 shadow-[inset_0_1.5px_0_rgba(253,230,138,0.22),0_3px_0_#160702] transition-all ${
                      isEquipped
                        ? 'mat-wood-oak border-[#F59E0B] ring-1 ring-[#FDE68A]/55'
                        : 'mat-wood-oak border-[#240F04]'
                    }`}
                  >
                    <WoodCornerRivets variant="brass" offsetClass="inset-[3px]" sizeClass="w-[5px] h-[5px]" />

                    {/* Marco interno de pergamino y diorama de madera */}
                    <div className="relative rounded-[6px] overflow-hidden border-2 border-[#240F04] bg-[#241007]">
                      {/* Diorama con foco cálido de taberna */}
                      <div
                        className="relative h-[98px] w-full overflow-hidden border-b-2 border-[#240F04]"
                        style={{
                          background:
                            'radial-gradient(ellipse 85% 75% at 50% 48%, #47210D 0%, #240F05 70%, #140702 100%)',
                        }}
                      >
                        <CustomItemPreview item={item} />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25"
                        />

                        {themeMeta && (
                          <span
                            className={`absolute top-1.5 left-1.5 px-1.5 py-[2px] rounded-[4px] border text-[8.5px] font-serif font-black tracking-tight shadow-[0_1.5px_0_#140702] ${themeMeta.badgeColorClass}`}
                          >
                            {themeMeta.shortLabel}
                          </span>
                        )}

                        {isEquipped ? (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-[2px] rounded-[4px] border border-[#052E16] mat-emerald text-white text-[8.5px] font-serif font-black flex items-center gap-0.5 shadow-[0_1.5px_0_#052E16]">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                            Equipado
                          </span>
                        ) : isOwned ? (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-[2px] rounded-[4px] border border-[#78350F] mat-parchment text-[#4A1E09] text-[8.5px] font-serif font-black shadow-[0_1.5px_0_#240F04]">
                            En propiedad
                          </span>
                        ) : null}
                      </div>

                      {/* Placa de pergamino con marco y remaches */}
                      <div className="relative mat-parchment p-2.5 space-y-2 text-[#240F04]">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-[3px] rounded-[4px] border border-[#B88D56]/60 z-0"
                        />
                        <WoodCornerRivets variant="iron" offsetClass="inset-[4px]" sizeClass="w-[4.5px] h-[4.5px]" />

                        <div className="relative z-10 px-0.5">
                          <h3 className="font-serif font-black text-[12.5px] text-[#240F04] leading-tight">
                            {item.name}
                          </h3>
                          <p className="text-[10px] font-bold text-[#5E3818] leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>

                        <div className="relative z-10">
                          {isEquipped ? (
                            <div className="relative w-full h-[31px] rounded-[6px] border-2 border-[#052E16] mat-emerald text-[#ECFDF5] font-serif font-black text-[10.5px] flex items-center justify-center gap-1.5 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.25),0_2px_0_#052E16]">
                              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                              <span>Equipado en la Taberna</span>
                            </div>
                          ) : isOwned ? (
                            <button
                              type="button"
                              onClick={() => handleEquip(item)}
                              className="relative w-full h-[33px] rounded-[6px] border-2 border-[#2A1407] mat-brass hover:brightness-110 text-[#240F04] shadow-[inset_0_1.5px_0_#FEF3C7,0_2.5px_0_#160702] font-serif font-black text-[11px] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5 transition-all"
                            >
                              <WoodCornerRivets variant="iron" offsetClass="inset-[3px]" sizeClass="w-[4px] h-[4px]" />
                              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                              <span>Equipar {activeSlotMeta?.shortLabel}</span>
                            </button>
                          ) : (
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleBuyWithGold(item)}
                                title={`Comprar con ${item.priceGold.toLocaleString('es-ES')} Oro`}
                                className={`relative h-[33px] px-2 rounded-[6px] border-2 font-serif font-black text-[10px] flex items-center justify-center gap-1 transition-all cursor-pointer active:translate-y-0.5 ${
                                  canAffordGold
                                    ? 'mat-brass border-[#2A1407] hover:brightness-110 text-[#240F04] shadow-[inset_0_1.5px_0_#FEF3C7,0_2px_0_#160702]'
                                    : 'mat-parchment-inset border-[#7C4E24] text-[#6E492A] opacity-80'
                                }`}
                              >
                                <WoodCornerRivets variant="iron" offsetClass="inset-[2.5px]" sizeClass="w-[3.5px] h-[3.5px]" />
                                <img
                                  src="/assets/items/moneda_de_moonhaven.webp"
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-3.5 h-3.5 object-contain shrink-0"
                                />
                                <span className="tabular-nums whitespace-nowrap">
                                  {item.priceGold.toLocaleString('es-ES')} Oro
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleBuyWithDiamonds(item)}
                                title={`Comprar con ${item.priceDiamonds.toLocaleString('es-ES')} Diamantes`}
                                className={`relative h-[33px] px-2 rounded-[6px] border-2 font-serif font-black text-[10px] flex items-center justify-center gap-1 transition-all cursor-pointer active:translate-y-0.5 ${
                                  canAffordDiamonds
                                    ? 'mat-sapphire border-[#0F172A] text-[#EFF6FF] hover:brightness-110 shadow-[inset_0_1.5px_0_rgba(191,219,254,0.4),0_2px_0_#091224]'
                                    : 'mat-iron border-[#181517] text-[#CBD5E1] opacity-80'
                                }`}
                              >
                                <WoodCornerRivets variant="brass" offsetClass="inset-[2.5px]" sizeClass="w-[3.5px] h-[3.5px]" />
                                <Gem className="w-3.5 h-3.5 shrink-0 text-[#93C5FD]" />
                                <span className="tabular-nums whitespace-nowrap">
                                  {item.priceDiamonds.toLocaleString('es-ES')} Diam.
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. BARRA INFERIOR EN LA VIGA DE BASE (APLICACIÓN RÁPIDA DE ESTILOS CON REMACHES) */}
          <div className="absolute left-[11.2%] right-[11.2%] top-[82.5%] bottom-[2.2%] z-20 flex flex-col justify-center px-1.5 py-1">
            <div className="relative rounded-[8px] border-2 border-[#240F04] mat-wood-dark p-1.5 shadow-[inset_0_1.5px_0_rgba(253,230,138,0.16),0_3px_0_#140602] flex flex-col justify-between h-full">
              <WoodCornerRivets variant="brass" offsetClass="inset-[3px]" sizeClass="w-[4.5px] h-[4.5px]" />

              <div className="flex items-center justify-between px-1.5">
                <span className="font-serif font-black text-[8.5px] uppercase tracking-wider text-[#FDE68A]">
                  Estilos Completos · Aplicación rápida
                </span>
                <span className="font-mono tabular-nums text-[8.5px] font-black text-[#F59E0B]">
                  {ownedSet.size}/{TAVERN_CUSTOM_ITEMS.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 px-0.5">
                {themeProgress.map(({ theme, totalCount, ownedCount, allEquipped }) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleApplyOwnedTheme(theme.id)}
                    className={`relative px-1.5 py-1 rounded-[5px] border-2 text-left transition-all cursor-pointer active:scale-95 ${
                      allEquipped
                        ? 'mat-emerald border-[#052E16] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                        : ownedCount > 0
                        ? 'mat-parchment border-[#240F04] hover:brightness-105 text-[#240F04] shadow-[inset_0_1px_0_#FFFFFF]'
                        : 'mat-wood-oak border-[#1C0B04] text-[#E8CE9F]/75'
                    }`}
                    title={
                      ownedCount > 0
                        ? `Equipar las ${ownedCount} piezas que tienes de ${theme.name}`
                        : `Compra piezas de ${theme.name} arriba`
                    }
                  >
                    <div className="flex items-center justify-between gap-0.5">
                      <span className="font-serif font-black text-[8.5px] leading-tight truncate">
                        {theme.shortLabel}
                      </span>
                      <span className="text-[7.5px] font-mono font-black tabular-nums opacity-90 shrink-0">
                        {ownedCount}/{totalCount}
                      </span>
                    </div>
                    <div className="text-[7px] font-bold opacity-85 leading-none mt-0.5 truncate">
                      {allEquipped ? 'Activo' : ownedCount > 0 ? 'Aplicar' : 'Bloqueado'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
