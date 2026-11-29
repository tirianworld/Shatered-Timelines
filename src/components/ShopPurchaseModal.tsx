import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, Compass } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { TIEFLING_TICKET_ICON } from '../data/gameContent';
import { TieflingTicketIcon } from '../utils/ticketIcon';
import { NormalizedItemIcon } from './NormalizedItemIcon';
import type { ShopItem } from './ShopView';

interface ShopPurchaseModalProps {
  item: ShopItem;
  gold: number;
  ownedCount: number;
  onConfirm: (item: ShopItem, quantity: number) => void;
  onClose: () => void;
  portalTarget?: HTMLElement | null;
}

const MAX_TRANSACTION_QTY = 99;

const getItemSubtitle = (item: ShopItem): string => {
  if (item.givesTieflingTickets) return 'Tiquet';
  if (item.category === 'comida') return 'Comida';
  if (item.category === 'fabricacion') {
    const isTool = item.id.includes('kit') || item.name.toLowerCase().includes('kit');
    if (isTool) return 'Herramienta';
    const isMetal =
      item.id.includes('ingot') ||
      item.id.includes('hierro') ||
      item.id.includes('netherita');
    return isMetal ? 'Metal' : 'Material';
  }
  const isGem =
    item.id.includes('gem') ||
    ['rot_amatista', 'rot_esmeralda', 'rot_zafiro', 'rot_gema_recuerdo', 'rot_arcano_gema', 'rot_divino_gema'].includes(
      item.id
    );
  return isGem ? 'Gema' : 'Objeto';
};

const EmeraldButtonOrnament: React.FC = () => (
  <>
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[2px] rounded-[2px] border border-[#f0d07a]/55"
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-4 h-7 text-[#f5da8b]/45 -scale-x-100"
      fill="currentColor"
    >
      <path d="M2 2c6 2 10 6 10 10S8 20 2 22c3-4 4-7 4-10S5 6 2 2zm9 7c2 1 3 2 3 3s-1 2-3 3c1-2 1-4 0-6z" />
    </svg>
  </>
);

export const ShopPurchaseModal: React.FC<ShopPurchaseModalProps> = ({
  item,
  gold,
  ownedCount,
  onConfirm,
  onClose,
  portalTarget,
}) => {
  const { openItemSource } = useGame();
  const maxAffordable = Math.floor(gold / item.cost);
  const maxSelectable = Math.max(1, Math.min(MAX_TRANSACTION_QTY, maxAffordable));
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    setQuantity(1);
  }, [item.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const totalCost = item.cost * quantity;
  const canAfford = gold >= totalCost;
  const canIncrease = maxAffordable >= 1 && quantity < maxSelectable;
  const canDecrease = quantity > 1;
  const canMax = maxAffordable > 1 && quantity < maxSelectable;

  const handleAdjust = (nextQty: number) => {
    const clamped = Math.max(1, Math.min(maxSelectable, nextQty));
    if (clamped !== quantity) {
      sound.playSFX('click');
      setQuantity(clamped);
    }
  };

  const handleBuy = () => {
    if (!canAfford) {
      sound.playSFX('hurt');
      return;
    }
    onConfirm(item, quantity);
  };

  const targetContainer =
    portalTarget ??
    (typeof document !== 'undefined' ? document.getElementById('game-canvas') || document.body : null);

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Comprar ${item.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className={`${
        isBodyPortal ? 'fixed' : 'absolute'
      } inset-0 z-[110] flex items-center justify-center bg-[#140A05]/80 px-3 py-4 select-none`}
    >
      {/* Pergamino medieval */}
      <div className="relative w-full max-w-[356px] h-[min(74%,492px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
        <img
          src="/assets/ui/rates_parchment_scroll.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />

        {/* Sello de lacre rojo X en esquina superior derecha */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          aria-label="Cerrar ventana de compra"
          className="absolute top-[11.8%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.55)]"
          />
        </button>

        {/* Área interior contenida dentro del pergamino */}
        <div className="absolute inset-x-[9.2%] top-[12.6%] bottom-[13.2%] flex flex-col items-center justify-between py-1">
          {/* 1. Título superior con floritura */}
          <div className="flex flex-col items-center shrink-0">
            <h3 className="font-serif font-black text-[17px] tracking-tight text-[#4c240c] leading-none drop-shadow-[0_1px_0_rgba(255,250,235,0.65)]">
              Comprar
            </h3>
            <svg
              viewBox="0 0 110 10"
              aria-hidden="true"
              className="mt-1 w-24 h-2.5 text-[#8a6133]/75"
              fill="currentColor"
            >
              <path d="M6 5h36l4-3 4 3h10l4-3 4 3h36v1H68l-4 3-4-3H50l-4 3-4-3H6V5z" />
              <circle cx="55" cy="5" r="2" />
            </svg>
          </div>

          {/* 2. Marco del artículo + Nombre + Subtítulo */}
          <div className="flex flex-col items-center text-center shrink-0 px-2">
            <button
              type="button"
              onClick={() =>
                openItemSource({
                  id: item.givesTieflingTickets ? 'currency_tiefling_tickets' : item.id,
                  name: item.givesTieflingTickets ? 'Tiquet Tiefling' : item.name,
                  icon: item.icon,
                  description: item.description,
                  categoryHint: item.givesTieflingTickets
                    ? 'ticket'
                    : item.category === 'comida'
                      ? 'food'
                      : 'materials',
                  ownedCountOverride: ownedCount,
                  onNavigate: onClose,
                })
              }
              title={`Pulsa para ver dónde conseguir ${item.name}`}
              aria-label={`Dónde conseguir ${item.name}`}
              className="group relative w-[74px] h-[74px] rounded-[10px] border-2 border-[#2A1407] mat-wood-dark shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_3px_0_#160702] flex items-center justify-center p-2 cursor-pointer transition-transform hover:scale-105 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[2px] rounded-[7px] border border-[#b4833e]/60"
              />
              {item.isDaily && (
                <span className="absolute -top-1.5 -right-1.5 z-20 px-1.5 py-[2px] bg-[#b45309] border border-[#f5d08a] text-[#fff8e7] font-black text-[7px] tracking-wide leading-none rounded-[3px] shadow">
                  HOY
                </span>
              )}
              {item.icon === TIEFLING_TICKET_ICON ? (
                <TieflingTicketIcon
                  src={item.icon}
                  alt={item.name}
                  className="w-[52px] h-[52px] object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
                />
              ) : (
                <NormalizedItemIcon
                  src={item.icon}
                  alt={item.name}
                  boxClassName="w-[50px] h-[50px]"
                  imgClassName="filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
                />
              )}
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 -right-1.5 z-20 w-5 h-5 rounded-md mat-emerald border border-[#103824] text-[#fef3c7] flex items-center justify-center shadow-[0_2px_0_#103824] group-hover:scale-110 transition-transform"
              >
                <Compass className="w-3 h-3" />
              </span>
            </button>

            <h4 className="mt-2 font-serif font-black text-[16px] text-[#2d1204] leading-tight drop-shadow-[0_1px_0_rgba(255,248,225,0.6)]">
              {item.name}
            </h4>
            <p className="mt-0.5 text-[11px] font-bold text-[#6e3e1b] leading-none">
              {getItemSubtitle(item)}
              <span className="text-[#8a5a32]/85"> · En posesión: </span>
              <span className="font-mono tabular-nums font-extrabold text-[#4c240c]">
                {ownedCount.toLocaleString('en-US')}
              </span>
            </p>
          </div>

          {/* 3. Franja sombreada central con descripción */}
          <div className="w-full px-4 py-2 rounded-lg mat-parchment-inset border-2 border-[#C8A471] flex flex-col items-center justify-center text-center shrink-0">
            <p className="text-[11px] font-semibold text-[#3f1d08] leading-[1.36] line-clamp-3">
              {item.description}
            </p>
            {item.givesCrystals && (
              <p className="mt-1 text-[10px] font-extrabold text-[#0e5a6b] leading-none">
                Incluye +{(item.givesCrystals * quantity).toLocaleString('en-US')} Cristales del Recuerdo
              </p>
            )}
          </div>

          {/* 4. Precio total con moneda (pulsable para ver dónde conseguir oro) */}
          <div className="flex flex-col items-center justify-center shrink-0">
            <button
              type="button"
              onClick={() =>
                openItemSource({
                  id: 'currency_gold',
                  name: 'Monedas de Oro',
                  categoryHint: 'currency',
                  onNavigate: onClose,
                })
              }
              title="Pulsa para ver dónde conseguir más Oro"
              className="flex items-center justify-center gap-1.5 px-2 py-0.5 rounded hover:bg-[#8e6232]/20 active:scale-95 transition-transform cursor-pointer"
            >
              <img
                src="/assets/items/moneda_de_moonhaven.webp"
                alt="Oro"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-5 h-5 object-contain drop-shadow-[0_1px_2px_rgba(32,12,2,0.5)]"
              />
              <span
                className={`font-mono tabular-nums font-black text-[19px] leading-none drop-shadow-[0_1px_0_rgba(255,248,225,0.65)] ${
                  canAfford ? 'text-[#2b1003]' : 'text-[#991b1b]'
                }`}
              >
                {totalCost.toLocaleString('en-US')}
              </span>
            </button>
            {!canAfford && (
              <span className="mt-0.5 text-[9.5px] font-extrabold text-[#991b1b] leading-none">
                Oro insuficiente (tienes {gold.toLocaleString('en-US')})
              </span>
            )}
          </div>

          {/* 5. Selector de cantidad (- | xN | + | MÁX) */}
          <div className="w-full px-3 flex items-center justify-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleAdjust(quantity - 1)}
              disabled={!canDecrease}
              aria-label="Disminuir cantidad"
              className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald text-white flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] transition-all ${
                canDecrease
                  ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                  : 'opacity-40 grayscale cursor-not-allowed'
              }`}
            >
              <Minus className="w-4 h-4 stroke-[3]" />
            </button>

            <div className="min-w-[82px] h-[28px] px-3 rounded-[6px] mat-parchment-inset border-2 border-[#C8A471] flex items-center justify-center">
              <span className="font-mono tabular-nums font-black text-[13.5px] text-[#2b1003] leading-none">
                x{quantity}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleAdjust(quantity + 1)}
              disabled={!canIncrease}
              aria-label="Aumentar cantidad"
              className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald text-white flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] transition-all ${
                canIncrease
                  ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                  : 'opacity-40 grayscale cursor-not-allowed'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
            </button>

            <button
              type="button"
              onClick={() => handleAdjust(maxSelectable)}
              disabled={!canMax}
              title={
                maxAffordable > 1
                  ? `Seleccionar el máximo posible (${maxSelectable})`
                  : 'Cantidad máxima seleccionada'
              }
              className={`ml-1 px-2.5 h-[28px] rounded-[6px] border-2 border-[#2A1407] mat-brass font-serif font-black text-[10.5px] tracking-wide text-[#2b1003] shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_2px_0_#160702] transition-all ${
                canMax
                  ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                  : 'opacity-45 grayscale cursor-not-allowed'
              }`}
            >
              MÁX
            </button>
          </div>

          {/* 6. Botón principal de confirmación ("Comprar") */}
          <div className="w-full px-6 pt-0.5 shrink-0 flex justify-center">
            <button
              type="button"
              onClick={handleBuy}
              disabled={!canAfford}
              className={`relative w-full h-[40px] rounded-[8px] border-2 border-[#103824] mat-emerald shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216] flex items-center justify-center transition-all ${
                canAfford
                  ? 'cursor-pointer hover:brightness-110 active:translate-y-0.5'
                  : 'opacity-50 grayscale cursor-not-allowed'
              }`}
            >
              <EmeraldButtonOrnament />
              <span className="relative z-10 font-serif font-black text-[14px] tracking-wide text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.8)]">
                Comprar
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    targetContainer
  );
};
