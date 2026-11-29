import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { realtime } from '../services/realtimeService';
import { apiUrl } from '../utils/api';
import {
  directBuyAuction,
  directCancelAuction,
  directClaimAuction,
  directListAuction,
  directLoadAuctions,
  shouldUseDirectGitHub,
} from '../services/directGitHubClient';
import { launchConfetti } from '../utils/confetti';
import {
  RefreshCw,
  Search,
  ShoppingBag,
  PackagePlus,
  History,
  CheckCircle2,
  AlertCircle,
  Tag,
  Gavel,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import { NormalizedItemIcon } from './NormalizedItemIcon';

export interface AuctionListing {
  id: string;
  sellerId: string;
  sellerName: string;
  item: {
    id: string;
    name: string;
    icon: string;
    category: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
    rarity: 'R' | 'SR' | 'SSR' | 'UR';
    count: number;
    description: string;
    stats?: Record<string, number>;
  };
  price: number;
  mode: 'buyout' | 'auction';
  status: 'active' | 'sold' | 'cancelled';
  buyerName?: string | null;
  buyerId?: string | null;
  claimedBySeller?: boolean;
  createdAt: number;
  soldAt?: number;
}

interface AuctionHouseModalProps {
  isOpen: boolean;
  onClose?: () => void;
}

interface InventorySellCandidate {
  id: string;
  name: string;
  icon: string;
  category: 'materials' | 'food' | 'tools' | 'cards' | 'equipment';
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  count: number;
  description: string;
  priceGold?: number;
}

const CATEGORY_FILTERS = [
  { key: 'all', label: 'Todos', fullLabel: 'Todos los lotes' },
  { key: 'materials', label: 'Mat.', fullLabel: 'Materiales' },
  { key: 'equipment', label: 'Equipo', fullLabel: 'Equipamiento' },
  { key: 'food', label: 'Cons.', fullLabel: 'Consumibles' },
  { key: 'tools', label: 'Herr.', fullLabel: 'Herramientas' },
] as const;

const CATEGORY_LABEL_MAP: Record<string, string> = {
  materials: 'Materiales',
  equipment: 'Equipamiento',
  food: 'Consumibles',
  tools: 'Herramientas',
  cards: 'Cartas',
};

const getRarityTextColor = (rarity: string) => {
  switch (rarity) {
    case 'UR':
      return 'text-[#fde047]';
    case 'SSR':
      return 'text-[#fbbf24]';
    case 'SR':
      return 'text-[#d8b4fe]';
    default:
      return 'text-[#e7dcc8]';
  }
};

export const AuctionHouseModal: React.FC<AuctionHouseModalProps> = ({ isOpen }) => {
  const {
    gold,
    addGold,
    playerName,
    shelfInventory,
    addShelfItem,
    removeShelfItem,
  } = useGame();

  const [activeTab, setActiveTab] = useState<'browse' | 'sell' | 'my_listings'>('browse');
  const [auctions, setAuctions] = useState<AuctionListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modales estilo pergamino de La Forja
  const [inspectAuction, setInspectAuction] = useState<AuctionListing | null>(null);
  const [selectedItemToSell, setSelectedItemToSell] = useState<InventorySellCandidate | null>(null);
  const [sellCount, setSellCount] = useState<number>(1);
  const [sellPrice, setSellPrice] = useState<number>(250);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => setStatusMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  useEffect(() => {
    if (!inspectAuction && !selectedItemToSell) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sound.playSFX('click');
        setInspectAuction(null);
        setSelectedItemToSell(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectAuction, selectedItemToSell]);

  // Fetch live auctions from server / GitHub
  const fetchAuctions = useCallback(async () => {
    setIsLoading(true);
    try {
      if (shouldUseDirectGitHub()) {
        const data = await directLoadAuctions();
        if (data.success && Array.isArray(data.auctions)) {
          setAuctions(data.auctions as AuctionListing[]);
        }
        return;
      }
      const res = await fetch(apiUrl('/api/auctions'));
      const data = await res.json();
      if (data.success && Array.isArray(data.auctions)) {
        setAuctions(data.auctions);
      }
    } catch {
      try {
        const fallback = await directLoadAuctions();
        if (fallback.success && Array.isArray(fallback.auctions)) {
          setAuctions(fallback.auctions as AuctionListing[]);
        }
      } catch (err) {
        console.error('Error al cargar subastas:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sincronización en tiempo real
  useEffect(() => {
    if (!isOpen) return;

    void fetchAuctions();
    setStatusMessage(null);

    const unsubscribe = realtime.subscribe('auctions', () => {
      void fetchAuctions();
    });

    const pollInterval = setInterval(() => {
      void fetchAuctions();
    }, 20000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [isOpen, fetchAuctions]);

  const filteredAuctions = useMemo(() => {
    return auctions.filter((a) => {
      if (a.status !== 'active') return false;
      if (selectedCategory !== 'all' && a.item.category !== selectedCategory) return false;
      if (
        searchQuery.trim() &&
        !a.item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !a.sellerName.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [auctions, selectedCategory, searchQuery]);

  const myListings = useMemo(() => {
    return auctions.filter(
      (a) => a.sellerName.toLowerCase() === playerName.toLowerCase() || a.sellerId === playerName
    );
  }, [auctions, playerName]);

  const unclaimedSoldCount = useMemo(
    () => myListings.filter((a) => a.status === 'sold' && !a.claimedBySeller).length,
    [myListings]
  );

  if (!isOpen) return null;

  // Handle buying an auction item
  const handleBuy = async (auction: AuctionListing) => {
    if (auction.status !== 'active') {
      showToast('error', '¡Este lote ya ha sido adquirido por otro jugador!');
      return;
    }

    if (auction.sellerName.toLowerCase() === playerName.toLowerCase()) {
      showToast('error', 'No puedes comprar tu propio lote.');
      return;
    }

    if (gold < auction.price) {
      sound.playSFX('hurt');
      showToast('error', `¡Oro insuficiente! Necesitas ${auction.price.toLocaleString('en-US')} Oro.`);
      return;
    }

    setIsSubmitting(true);
    sound.playSFX('click');

    try {
      let data: any;
      if (shouldUseDirectGitHub()) {
        data = await directBuyAuction({
          auctionId: auction.id,
          buyerId: playerName,
          buyerName: playerName,
        });
      } else {
        try {
          const res = await fetch(apiUrl('/api/auctions/buy'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              auctionId: auction.id,
              buyerId: playerName,
              buyerName: playerName,
            }),
          });
          data = await res.json();
          if (!res.ok) data.success = false;
        } catch {
          data = await directBuyAuction({
            auctionId: auction.id,
            buyerId: playerName,
            buyerName: playerName,
          });
        }
      }

      if (!data?.success) {
        sound.playSFX('hurt');
        showToast('error', data?.error || 'Error al procesar la compra en la casa de subastas.');
        await fetchAuctions();
        return;
      }

      addGold(-auction.price);

      addShelfItem({
        id: data.item.id,
        name: data.item.name,
        category: data.item.category,
        count: data.item.count || 1,
        icon: data.item.icon,
        rarity: data.item.rarity,
        description: data.item.description,
        priceGold: Math.round(auction.price * 0.7),
      });

      sound.playSFX('coin');
      launchConfetti();
      setInspectAuction(null);

      showToast(
        'success',
        data.syncedWithGitHub
          ? `¡Comprado y guardado en la nube! ${data.item.name} (${data.item.count || 1}x) por ${auction.price.toLocaleString('en-US')} Oro.`
          : `¡Comprado! ${data.item.name} (${data.item.count || 1}x) por ${auction.price.toLocaleString('en-US')} Oro.`
      );

      await fetchAuctions();
    } catch (err: unknown) {
      sound.playSFX('hurt');
      const msg = err instanceof Error ? err.message : 'Error de conexión con el servidor.';
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle putting an item up for sale
  const handleCreateListing = async () => {
    if (!selectedItemToSell) {
      showToast('error', 'Selecciona un objeto de tu inventario para vender.');
      return;
    }

    if (sellPrice < 1) {
      showToast('error', 'El precio debe ser al menos 1 Oro.');
      return;
    }

    if (sellCount < 1 || sellCount > selectedItemToSell.count) {
      showToast('error', 'Cantidad inválida para poner en subasta.');
      return;
    }

    setIsSubmitting(true);
    sound.playSFX('click');

    const removed = removeShelfItem(selectedItemToSell.id, sellCount);
    if (!removed) {
      setIsSubmitting(false);
      showToast('error', 'No dispones de suficientes unidades en tu inventario.');
      return;
    }

    try {
      const payload = {
        sellerId: playerName,
        sellerName: playerName,
        item: {
          id: selectedItemToSell.id,
          name: selectedItemToSell.name,
          icon: selectedItemToSell.icon,
          category: selectedItemToSell.category,
          rarity: selectedItemToSell.rarity,
          count: sellCount,
          description: selectedItemToSell.description,
        },
        price: sellPrice,
        mode: 'buyout' as const,
      };

      let data: any;
      if (shouldUseDirectGitHub()) {
        data = await directListAuction(payload);
      } else {
        try {
          const res = await fetch(apiUrl('/api/auctions/list'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          data = await res.json();
          if (!res.ok) data.success = false;
        } catch {
          data = await directListAuction(payload);
        }
      }

      if (!data?.success) {
        addShelfItem({
          id: selectedItemToSell.id,
          name: selectedItemToSell.name,
          category: selectedItemToSell.category,
          count: sellCount,
          icon: selectedItemToSell.icon,
          rarity: selectedItemToSell.rarity,
          description: selectedItemToSell.description,
        });

        sound.playSFX('hurt');
        showToast('error', data?.error || 'Error al guardar en la casa de subastas.');
        return;
      }

      sound.playSFX('coin');
      launchConfetti();
      showToast(
        'success',
        data.syncedWithGitHub
          ? `¡Lote publicado en la nube! "${selectedItemToSell.name}" (${sellCount}x) ya está en la lonja.`
          : `¡Lote publicado! "${selectedItemToSell.name}" (${sellCount}x) está en la lonja (pendiente de token GitHub en servidor).`
      );

      setSelectedItemToSell(null);
      setSellCount(1);
      setSellPrice(250);
      await fetchAuctions();
      setActiveTab('my_listings');
    } catch (err: unknown) {
      addShelfItem({
        id: selectedItemToSell.id,
        name: selectedItemToSell.name,
        category: selectedItemToSell.category,
        count: sellCount,
        icon: selectedItemToSell.icon,
        rarity: selectedItemToSell.rarity,
        description: selectedItemToSell.description,
      });

      sound.playSFX('hurt');
      const msg = err instanceof Error ? err.message : 'Error de conexión.';
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle canceling an active listing
  const handleCancelListing = async (auction: AuctionListing) => {
    setIsSubmitting(true);
    sound.playSFX('click');

    try {
      let data: any;
      if (shouldUseDirectGitHub()) {
        data = await directCancelAuction({
          auctionId: auction.id,
          sellerId: playerName,
          sellerName: playerName,
        });
      } else {
        try {
          const res = await fetch(apiUrl('/api/auctions/cancel'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              auctionId: auction.id,
              sellerId: playerName,
              sellerName: playerName,
            }),
          });
          data = await res.json();
          if (!res.ok) data.success = false;
        } catch {
          data = await directCancelAuction({
            auctionId: auction.id,
            sellerId: playerName,
            sellerName: playerName,
          });
        }
      }
      if (!data?.success) {
        showToast('error', data?.error || 'No se pudo retirar el lote.');
        return;
      }

      addShelfItem({
        id: data.item.id,
        name: data.item.name,
        category: data.item.category,
        count: data.item.count || 1,
        icon: data.item.icon,
        rarity: data.item.rarity,
        description: data.item.description,
      });

      sound.playSFX('sparkle');
      setInspectAuction(null);
      showToast(
        'success',
        `Has recuperado ${data.item.name} (${data.item.count || 1}x) en tu inventario.`
      );

      await fetchAuctions();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al conectar con el servidor.';
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle claiming gold from a sold listing
  const handleClaimProceeds = async (auction: AuctionListing) => {
    setIsSubmitting(true);
    sound.playSFX('click');

    try {
      let data: any;
      if (shouldUseDirectGitHub()) {
        data = await directClaimAuction({
          auctionId: auction.id,
          sellerId: playerName,
          sellerName: playerName,
        });
      } else {
        try {
          const res = await fetch(apiUrl('/api/auctions/claim'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              auctionId: auction.id,
              sellerId: playerName,
              sellerName: playerName,
            }),
          });
          data = await res.json();
          if (!res.ok) data.success = false;
        } catch {
          data = await directClaimAuction({
            auctionId: auction.id,
            sellerId: playerName,
            sellerName: playerName,
          });
        }
      }
      if (!data?.success) {
        showToast('error', data?.error || 'No se pudieron cobrar las ganancias.');
        return;
      }

      addGold(data.gold);
      sound.playSFX('coin');
      launchConfetti();

      showToast('success', `¡Cobrado! +${data.gold.toLocaleString('en-US')} Oro añadido a tu tesoro.`);

      await fetchAuctions();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cobrar.';
      showToast('error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;
  const isBodyPortal = typeof document !== 'undefined' && portalTarget === document.body;

  const isErrorToast = statusMessage?.type === 'error';

  const middleBarTitle =
    activeTab === 'browse'
      ? 'Lonja de Subastas'
      : activeTab === 'sell'
      ? 'Inventario para Venta'
      : 'Registro de Tus Lotes';

  const middleBarCount =
    activeTab === 'browse'
      ? `${filteredAuctions.length} ${filteredAuctions.length === 1 ? 'lote' : 'lotes'}`
      : activeTab === 'sell'
      ? `${shelfInventory.length} obj.`
      : `${myListings.length} ${myListings.length === 1 ? 'lote' : 'lotes'}`;

  return (
    <div className="relative w-full h-full flex-1 bg-[#1e0c05] select-none overflow-hidden overscroll-none text-[#2b1003]">
      {/* Tablero ilustrado Cartoony de la Casa de Subastas (fondo intacto) */}
      <img
        src="/src/assets/images/auction_board_cartoony_1795621137358.jpg"
        alt="Tablero de Casa de Subastas"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none z-0"
      />

      {/* 1. CARTEL COLGANTE SUPERIOR */}
      <div className="absolute left-[27.2%] right-[27.2%] top-[10.5%] h-[7.5%] z-20 flex items-center justify-center px-2 overflow-hidden">
        <div className="text-center leading-tight">
          <h1 className="font-serif font-black text-[13px] text-[#FEF3C7] tracking-tight [text-shadow:0_2px_0_#160702] truncate">
            Casa de Subastas
          </h1>
          <p className="text-[8px] font-bold uppercase tracking-widest text-[#FDE68A] [text-shadow:0_1.5px_0_#160702] leading-none mt-0.5 truncate">
            Lonja de Icespear
          </p>
        </div>
      </div>

      {/* BOTÓN CIRCULAR FLOTANTE DE MIS LOTES (ESTILO FORJA / BOTICA) */}
      <button
        type="button"
        onClick={() => {
          sound.playSFX('click');
          if (activeTab === 'my_listings') {
            void fetchAuctions();
          } else {
            setActiveTab('my_listings');
          }
        }}
        title={
          unclaimedSoldCount > 0
            ? `Tienes ${unclaimedSoldCount} venta(s) por cobrar · Ir a Mis Lotes`
            : 'Ir a Mis Lotes y Caja de Subastas'
        }
        aria-label="Mis Lotes y Caja de Subastas"
        className="group absolute top-[2.5%] left-[3.2%] z-30 w-[50px] h-[50px] rounded-full mat-iron bg-[#3A3539] hover:bg-[#494348] border-2 border-[#E5A93B] shadow-[inset_0_2px_0_#6B646A,0_3px_0_#160702] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform"
      >
        <Gavel className="w-5 h-5 text-[#FDE68A]" />
        {unclaimedSoldCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full mat-crimson bg-[#B93829] border-2 border-[#2A0B07] text-white font-mono tabular-nums font-black text-[10px] leading-none flex items-center justify-center shadow-[0_2px_0_#160702]">
            {unclaimedSoldCount}
          </span>
        )}
      </button>

      {/* AVISO / NOTIFICACIÓN CON PERGAMINO CARTOONY PLANO */}
      {statusMessage && (
        <div
          role="status"
          className="absolute left-[10.5%] right-[10.5%] top-[19.8%] z-30 min-h-[50px] px-3 py-2 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                isErrorToast
                  ? 'mat-crimson bg-[#B93829] border-[#2A0B07] text-white'
                  : 'mat-emerald bg-[#1D8A5A] border-[#103824] text-white'
              }`}
            >
              {isErrorToast ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
            </span>
            <span className="font-serif font-black text-[10px] text-[#281004] leading-tight line-clamp-2">
              {statusMessage.text}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setStatusMessage(null);
            }}
            aria-label="Cerrar aviso"
            className="w-6 h-6 rounded-md mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* 2. MINICARTEL INTEGRADO EN EL FONDO (TÍTULO DE SECCIÓN, CONTADOR Y ACTUALIZAR) */}
      <div className="absolute left-[13.5%] right-[13.5%] top-[35.5%] h-[5.4%] z-20 px-2.5 flex items-center justify-between gap-2 overflow-hidden">
        <span className="font-serif font-black text-[11.5px] text-[#FEF3C7] [text-shadow:0_1.5px_0_#160702] truncate">
          {middleBarTitle}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[9.5px] font-mono tabular-nums font-black text-[#FDE68A] [text-shadow:0_1.5px_0_#160702] whitespace-nowrap">
            {middleBarCount}
          </span>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              void fetchAuctions();
            }}
            disabled={isLoading}
            title="Actualizar registro de subastas"
            aria-label="Actualizar subastas"
            className="w-[26px] h-[24px] rounded-[6px] mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-2 border-[#2A1407] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#160702] text-[#FDE68A] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 3. CÁMARA CENTRAL DEL TABLÓN DE SUBASTAS (MATERIALES PLANOS CARTOONY) */}
      <div className="absolute left-[12.8%] right-[12.8%] top-[43.0%] bottom-[10.2%] z-10 overflow-hidden flex flex-col px-1.5 py-1">
        {/* PESTAÑAS DE NAVEGACIÓN: LATÓN ACTIVO / ROBLE OSCURO INACTIVO */}
        <div className="grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveTab('browse');
            }}
            className={`h-[32px] px-2 rounded-[7px] border-2 flex items-center justify-center gap-1 font-serif text-[10px] whitespace-nowrap cursor-pointer transition-transform active:translate-y-0.5 ${
              activeTab === 'browse'
                ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#2A1407] text-[#FDE68A] font-bold shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#160702]'
            }`}
          >
            <ShoppingBag className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            <span className="truncate">Explorar ({filteredAuctions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveTab('sell');
            }}
            className={`h-[32px] px-2 rounded-[7px] border-2 flex items-center justify-center gap-1 font-serif text-[10px] whitespace-nowrap cursor-pointer transition-transform active:translate-y-0.5 ${
              activeTab === 'sell'
                ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#2A1407] text-[#FDE68A] font-bold shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#160702]'
            }`}
          >
            <PackagePlus className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            <span className="truncate">Vender</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveTab('my_listings');
            }}
            className={`h-[32px] px-2 rounded-[7px] border-2 flex items-center justify-center gap-1 font-serif text-[10px] whitespace-nowrap cursor-pointer transition-transform active:translate-y-0.5 ${
              activeTab === 'my_listings'
                ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#2A1407] text-[#FDE68A] font-bold shadow-[inset_0_1px_0_#6B3A1E,0_3px_0_#160702]'
            }`}
          >
            <History className="w-3 h-3 shrink-0" strokeWidth={2.5} />
            <span className="truncate">Lotes ({myListings.length})</span>
          </button>
        </div>

        {/* Barra separadora de hierro forjado con remaches */}
        <div
          aria-hidden="true"
          className="w-full h-[9px] my-1.5 px-1 rounded-[3px] mat-iron bg-[#3A3539] border-2 border-[#181517] shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702] flex items-center justify-between shrink-0"
        >
          <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
          <span className="w-1 h-1 rounded-full bg-[#C88D32]" />
        </div>

        {/* ================================================================= */}
        {/* TAB 1: EXPLORAR LOTES                                             */}
        {/* ================================================================= */}
        {activeTab === 'browse' && (
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            {/* Buscador tallado en roble oscuro */}
            <div className="w-full h-[32px] px-2.5 rounded-[7px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E0B03,0_2px_0_#160702] flex items-center gap-1.5 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar objeto o vendedor..."
                className="w-full bg-transparent text-[10.5px] font-serif font-bold text-[#FEF3C7] placeholder:text-[#D6B283]/70 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="w-4 h-4 rounded-[4px] mat-crimson bg-[#B93829] border border-[#2A0B07] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5 stroke-[3]" />
                </button>
              )}
            </div>

            {/* Filtros de categoría estilo placas de latón e hierro */}
            <div className="grid grid-cols-5 gap-1 shrink-0">
              {CATEGORY_FILTERS.map(({ key, label, fullLabel }) => {
                const isSelected = selectedCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={fullLabel}
                    onClick={() => {
                      sound.playSFX('click');
                      setSelectedCategory(key);
                    }}
                    className={`h-[25px] px-1 rounded-[5px] border-2 flex items-center justify-center font-serif text-[8.5px] whitespace-nowrap cursor-pointer transition-transform active:translate-y-0.5 ${
                      isSelected
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-iron bg-[#3A3539] hover:bg-[#494348] border-[#181517] text-[#FDE68A] font-bold shadow-[inset_0_1px_0_#6B646A,0_2px_0_#140702]'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Listado desplazable de tarjetas de pergamino cartoony */}
            <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="space-y-1.5 pb-1 pt-0.5">
              {isLoading && auctions.length === 0 ? (
                <div className="w-full py-10 px-4 rounded-[10px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E0B03,0_3px_0_#160702] flex flex-col items-center justify-center text-center gap-2">
                  <RefreshCw className="w-7 h-7 text-[#FDE68A] animate-spin" />
                  <p className="font-serif font-bold text-[11px] text-[#FEF3C7] [text-shadow:0_1.5px_0_#160702]">
                    Consultando el registro de subastas...
                  </p>
                </div>
              ) : filteredAuctions.length === 0 ? (
                <div className="w-full py-5 px-4 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center text-center gap-1.5">
                  <Tag className="w-6 h-6 text-[#6E3E1B]" />
                  <p className="font-serif font-black text-[11.5px] text-[#281004] leading-tight">
                    No hay lotes con estos filtros
                  </p>
                  <p className="text-[9px] font-bold text-[#5A3114] leading-snug max-w-[220px]">
                    Sé el primero en ofrecer materiales o equipo en la pestaña Vender.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setActiveTab('sell');
                    }}
                    className="mt-1 px-4 py-1.5 rounded-[7px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] font-serif font-black text-[9.5px] text-white [text-shadow:0_1px_0_#103824] cursor-pointer active:translate-y-0.5 transition-transform"
                  >
                    Poner en Subasta
                  </button>
                </div>
              ) : (
                filteredAuctions.map((auction) => {
                  const isOwner = auction.sellerName.toLowerCase() === playerName.toLowerCase();
                  const canAfford = gold >= auction.price;

                  return (
                    <div
                      key={auction.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        sound.playSFX('click');
                        setInspectAuction(auction);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          sound.playSFX('click');
                          setInspectAuction(auction);
                        }
                      }}
                      className="group w-full min-h-[66px] px-2.5 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] text-left flex items-center gap-2 transition-transform duration-150 cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5"
                      title={`${auction.item.name} · Pulsa para inspeccionar el lote`}
                    >
                      {/* Casquillo de hierro forjado */}
                      <div className="relative w-[46px] h-[46px] rounded-[8px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                        <NormalizedItemIcon
                          src={auction.item.icon}
                          alt={auction.item.name}
                          boxClassName="w-[30px] h-[30px]"
                          imgClassName=""
                        />
                        <span
                          className={`absolute top-0.5 left-1 font-mono font-black text-[7px] [text-shadow:0_1px_0_#160702] leading-none ${getRarityTextColor(
                            auction.item.rarity
                          )}`}
                        >
                          {auction.item.rarity}
                        </span>
                        {auction.item.count > 1 && (
                          <span className="absolute bottom-0.5 right-1 font-mono tabular-nums font-black text-[7.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702] leading-none">
                            x{auction.item.count}
                          </span>
                        )}
                      </div>

                      {/* Datos del lote */}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-serif font-black text-[10.5px] text-[#281004] leading-tight truncate">
                          {auction.item.name}
                        </div>
                        <p className="text-[8px] font-bold text-[#5A3114] leading-tight truncate">
                          {auction.item.description || CATEGORY_LABEL_MAP[auction.item.category] || 'Lote de Subasta'}
                        </p>
                        <div className="flex items-center gap-1 text-[8px] font-bold text-[#4C240C] leading-none pt-0.5 truncate">
                          <span>Vendedor:</span>
                          <span className="font-serif font-black text-[#281004] truncate">
                            {isOwner ? 'Tú' : auction.sellerName}
                          </span>
                        </div>
                      </div>

                      {/* Precio en oro + botón de compra */}
                      <div className="flex flex-col items-end justify-center gap-1 shrink-0 pl-0.5">
                        <div className="flex items-center gap-0.5 font-mono tabular-nums font-black text-[9.5px]">
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt="Oro"
                            referrerPolicy="no-referrer"
                            className="w-3 h-3 object-contain"
                          />
                          <span className={canAfford || isOwner ? 'text-[#2B1003]' : 'text-[#991B1B]'}>
                            {auction.price.toLocaleString('en-US')}
                          </span>
                        </div>

                        {isOwner ? (
                          <span className="px-2.5 py-0.5 rounded-[5px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] shadow-[0_2px_0_#241005] font-serif font-black text-[8.5px] text-[#240F04] whitespace-nowrap">
                            Tuyo
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleBuy(auction);
                            }}
                            className={`px-2.5 py-0.5 rounded-[5px] border-2 font-serif font-black text-[8.5px] whitespace-nowrap cursor-pointer transition-transform active:translate-y-0.5 ${
                              canAfford
                                ? 'border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white [text-shadow:0_1px_0_#103824] shadow-[0_2px_0_#103824]'
                                : 'border-[#181517] mat-iron bg-[#3A3539] text-[#FCA5A5] shadow-[0_2px_0_#140702]'
                            }`}
                          >
                            {canAfford ? 'Comprar' : 'Falta Oro'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </ForgeMaskedSlider>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: VENDER (ELEGIR OBJETO DEL INVENTARIO Y CONFIGURAR EN PERGAMINO) */}
        {/* ================================================================= */}
        {activeTab === 'sell' && (
          <div className="flex-1 min-h-0 flex flex-col gap-1.5">
            <div className="w-full min-h-[38px] px-3 py-1.5 rounded-[8px] mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#160702] flex items-center justify-between gap-2 shrink-0">
              <span className="font-serif font-bold text-[9.5px] text-[#FDE68A] leading-tight [text-shadow:0_1.5px_0_#160702]">
                Toca un objeto de tu inventario para fijar precio y subastarlo.
              </span>
              <Gavel className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
            </div>

            <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="pb-1 pt-0.5">
              {shelfInventory.length === 0 ? (
                <div className="w-full py-6 px-4 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center text-center gap-1.5">
                  <PackagePlus className="w-6 h-6 text-[#6E3E1B]" />
                  <p className="font-serif font-black text-[11.5px] text-[#281004]">
                    Tu inventario está vacío
                  </p>
                  <p className="text-[9px] font-bold text-[#5A3114] max-w-[210px]">
                    Forja equipo o consigue materiales en misiones para venderlos aquí.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {shelfInventory.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setSelectedItemToSell(item as InventorySellCandidate);
                        setSellCount(1);
                        setSellPrice(Math.max(100, (item.priceGold || 100) * 2));
                      }}
                      title={`${item.name} (x${item.count}) · Pulsa para subastar`}
                      className="group aspect-square p-1.5 rounded-[8px] mat-iron bg-[#3A3539] hover:bg-[#494348] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#1E1B1E,0_3px_0_#160702] flex flex-col items-center justify-between cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 transition-transform"
                    >
                      <div className="w-full flex items-center justify-between leading-none">
                        <span
                          className={`font-mono font-black text-[7px] [text-shadow:0_1px_0_#160702] ${getRarityTextColor(
                            item.rarity
                          )}`}
                        >
                          {item.rarity}
                        </span>
                        <span className="font-mono tabular-nums font-black text-[7.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702]">
                          x{item.count}
                        </span>
                      </div>

                      <NormalizedItemIcon
                        src={item.icon}
                        alt={item.name}
                        boxClassName="w-[28px] h-[28px]"
                        imgClassName="group-hover:scale-105 transition-transform"
                      />

                      <span className="w-full text-center font-serif font-bold text-[7.5px] text-[#FEF3C7] leading-none truncate [text-shadow:0_1px_0_#160702]">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </ForgeMaskedSlider>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: MIS LOTES (GESTIONAR Y COBRAR)                             */}
        {/* ================================================================= */}
        {activeTab === 'my_listings' && (
          <ForgeMaskedSlider hideScrollbar className="flex-1 min-h-0" contentClassName="space-y-1.5 pb-1 pt-0.5">
            {myListings.length === 0 ? (
              <div className="w-full py-5 px-4 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex flex-col items-center justify-center text-center gap-1.5">
                <History className="w-6 h-6 text-[#6E3E1B]" />
                <p className="font-serif font-black text-[11.5px] text-[#281004]">
                  No tienes lotes registrados
                </p>
                <p className="text-[9px] font-bold text-[#5A3114] max-w-[215px]">
                  Publica objetos en la pestaña Vender para ganar oro de otros aventureros.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setActiveTab('sell');
                  }}
                  className="mt-0.5 px-4 py-1.5 rounded-[7px] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] border-2 border-[#103824] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] font-serif font-black text-[9.5px] text-white [text-shadow:0_1px_0_#103824] cursor-pointer active:translate-y-0.5 transition-transform"
                >
                  Ir a Vender
                </button>
              </div>
            ) : (
              myListings.map((auction) => {
                const isSold = auction.status === 'sold';
                const isCancelled = auction.status === 'cancelled';
                const isClaimed = !!auction.claimedBySeller;

                return (
                  <div
                    key={auction.id}
                    className={`w-full min-h-[66px] px-2.5 py-1.5 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] text-left flex items-center gap-2 transition-opacity ${
                      isCancelled ? 'opacity-65' : ''
                    }`}
                  >
                    {/* Casquillo de hierro forjado */}
                    <div className="relative w-[46px] h-[46px] rounded-[8px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                      <NormalizedItemIcon
                        src={auction.item.icon}
                        alt={auction.item.name}
                        boxClassName="w-[30px] h-[30px]"
                        imgClassName=""
                      />
                      {auction.item.count > 1 && (
                        <span className="absolute bottom-0.5 right-1 font-mono tabular-nums font-black text-[7.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702] leading-none">
                          x{auction.item.count}
                        </span>
                      )}
                    </div>

                    {/* Información del lote */}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-serif font-black text-[10.5px] text-[#281004] leading-tight truncate">
                        {auction.item.name}
                      </div>

                      <div className="text-[8.5px] font-black leading-tight flex items-center gap-1">
                        {isSold ? (
                          <span className="text-[#166534] inline-flex items-center gap-0.5 truncate">
                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                            Vendido a {auction.buyerName || 'Otro jugador'}
                          </span>
                        ) : isCancelled ? (
                          <span className="text-[#6E3E1B]">Lote retirado</span>
                        ) : (
                          <span className="text-[#9A530B]">En venta en la lonja</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 text-[9px] font-mono tabular-nums font-black text-[#2B1003]">
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          referrerPolicy="no-referrer"
                          className="w-2.5 h-2.5 object-contain"
                        />
                        <span>{auction.price.toLocaleString('en-US')} Oro</span>
                      </div>
                    </div>

                    {/* Acciones */}
                    <div className="shrink-0">
                      {isSold && !isClaimed && (
                        <button
                          type="button"
                          onClick={() => void handleClaimProceeds(auction)}
                          disabled={isSubmitting}
                          className="px-3 py-1 rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[0_2px_0_#103824] text-white font-serif font-black text-[9px] flex items-center gap-1 cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                        >
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt="Oro"
                            referrerPolicy="no-referrer"
                            className="w-3.5 h-3.5 object-contain shrink-0"
                          />
                          <span className="[text-shadow:0_1px_0_#103824]">Cobrar</span>
                        </button>
                      )}

                      {isSold && isClaimed && (
                        <span className="px-2 py-0.5 rounded-[5px] mat-parchment-inset border border-[#8E6232] font-serif font-black text-[8.5px] text-[#166534] whitespace-nowrap">
                          Cobrado
                        </span>
                      )}

                      {auction.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelListing(auction)}
                          disabled={isSubmitting}
                          title="Retirar lote y devolver al inventario"
                          className="px-3 py-1 rounded-[6px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#241005] text-[#240F04] font-serif font-black text-[9px] cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                        >
                          Retirar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </ForgeMaskedSlider>
        )}
      </div>

      {/* =================================================================== */}
      {/* 4. MODAL PERGAMINO DE INSPECCIÓN Y COMPRA (ESTILO YUNQUE DE FORJA)  */}
      {/* =================================================================== */}
      {inspectAuction &&
        portalTarget &&
        createPortal(
          (() => {
            const isOwner =
              inspectAuction.sellerName.toLowerCase() === playerName.toLowerCase();
            const canAfford = gold >= inspectAuction.price;

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Inspeccionar ${inspectAuction.item.name}`}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    sound.playSFX('click');
                    setInspectAuction(null);
                  }
                }}
                className={`${
                  isBodyPortal ? 'fixed' : 'absolute'
                } inset-0 z-[110] flex items-center justify-center bg-[#140A05]/80 px-3 py-4 select-none`}
              >
                <div
                  className="relative w-full max-w-[366px] h-[min(78%,510px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
                  onClick={(e) => e.stopPropagation()}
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
                      setInspectAuction(null);
                    }}
                    title="Cerrar lote"
                    aria-label="Cerrar lote"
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

                  <div className="absolute inset-x-[9.8%] top-[12.8%] bottom-[13.2%] flex flex-col items-center justify-between gap-1.5 py-1 overflow-y-auto no-scrollbar">
                    {/* Título */}
                    <div className="flex flex-col items-center shrink-0 pt-0.5">
                      <h3 className="font-serif font-black text-[16px] tracking-tight text-[#4C240C] leading-none">
                        Lote de Subasta
                      </h3>
                      <svg
                        viewBox="0 0 110 10"
                        aria-hidden="true"
                        className="mt-1 w-24 h-2.5 text-[#8A6133]/80"
                        fill="currentColor"
                      >
                        <path d="M6 5h36l4-3 4 3h10l4-3 4 3h36v1H68l-4 3-4-3H50l-4 3-4-3H6V5z" />
                        <circle cx="55" cy="5" r="2" />
                      </svg>
                    </div>

                    {/* Pieza + rareza + cantidad */}
                    <div className="flex flex-col items-center text-center shrink-0 px-2">
                      <div className="relative w-[72px] h-[72px] rounded-[10px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E,0_3px_0_#160702] flex items-center justify-center p-2 overflow-hidden">
                        <NormalizedItemIcon
                          src={inspectAuction.item.icon}
                          alt={inspectAuction.item.name}
                          boxClassName="w-[46px] h-[46px]"
                          imgClassName=""
                        />
                        <span
                          className={`absolute top-1 left-1.5 font-mono font-black text-[8.5px] [text-shadow:0_1px_0_#160702] leading-none ${getRarityTextColor(
                            inspectAuction.item.rarity
                          )}`}
                        >
                          {inspectAuction.item.rarity}
                        </span>
                        <span className="absolute bottom-1 right-1.5 font-mono tabular-nums font-black text-[8.5px] text-[#FEF3C7] [text-shadow:0_1px_0_#160702] leading-none">
                          x{inspectAuction.item.count}
                        </span>
                      </div>

                      <h4 className="mt-2 font-serif font-black text-[15px] text-[#281004] leading-tight">
                        {inspectAuction.item.name}
                      </h4>
                      <p className="mt-0.5 text-[10.5px] font-bold text-[#6E3E1B] leading-none">
                        {CATEGORY_LABEL_MAP[inspectAuction.item.category] || inspectAuction.item.category} · Vendedor:{' '}
                        {isOwner ? 'Tú' : inspectAuction.sellerName}
                      </p>
                    </div>

                    {/* Descripción en franja */}
                    <div className="w-full px-3 py-2 rounded-[8px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] text-center shrink-0">
                      <p className="text-[10.5px] font-semibold text-[#3F1D08] leading-snug line-clamp-3">
                        {inspectAuction.item.description ||
                          'Artículo certificado por el Gremio de Mercaderes de Icespear.'}
                      </p>
                    </div>

                    {/* Precio en oro */}
                    <div className="flex flex-col items-center justify-center shrink-0">
                      <div className="flex items-center justify-center gap-1.5 px-3 py-1 rounded-[6px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232]">
                        <img
                          src="/assets/items/moneda_de_moonhaven.webp"
                          alt="Oro"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-4 h-4 object-contain"
                        />
                        <span
                          className={`font-mono tabular-nums font-black text-[16px] leading-none ${
                            canAfford || isOwner ? 'text-[#281004]' : 'text-[#991B1B]'
                          }`}
                        >
                          {inspectAuction.price.toLocaleString('en-US')}
                        </span>
                      </div>
                      {!isOwner && !canAfford && (
                        <span className="mt-1 text-[9px] font-extrabold text-[#991B1B] leading-none">
                          Oro insuficiente (tienes {gold.toLocaleString('en-US')})
                        </span>
                      )}
                    </div>

                    {/* Botón principal */}
                    <div className="w-full px-3 pt-0.5 shrink-0 flex justify-center">
                      {isOwner ? (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => void handleCancelListing(inspectAuction)}
                          className="w-full h-[40px] rounded-[8px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#241005] flex items-center justify-center gap-2 font-serif font-black text-[13.5px] text-[#240F04] cursor-pointer active:translate-y-0.5 disabled:opacity-50"
                        >
                          <span>{isSubmitting ? 'Retirando...' : 'Retirar Lote'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford || isSubmitting}
                          onClick={() => void handleBuy(inspectAuction)}
                          className={`w-full h-[40px] rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] flex items-center justify-center gap-2 transition-transform ${
                            canAfford && !isSubmitting
                              ? 'cursor-pointer active:translate-y-0.5'
                              : 'opacity-50 grayscale cursor-not-allowed'
                          }`}
                        >
                          <Gavel className="w-4 h-4 text-[#FEF08A]" />
                          <span className="font-serif font-black text-[14px] tracking-wide text-white [text-shadow:0_1.5px_0_#103824]">
                            {isSubmitting ? 'Comprando...' : canAfford ? 'Comprar Lote' : 'Oro Insuficiente'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          portalTarget
        )}

      {/* =================================================================== */}
      {/* 5. MODAL PERGAMINO PARA PUBLICAR LOTE EN SUBASTA                    */}
      {/* =================================================================== */}
      {selectedItemToSell &&
        portalTarget &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Subastar ${selectedItemToSell.name}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sound.playSFX('click');
                setSelectedItemToSell(null);
              }
            }}
            className={`${
              isBodyPortal ? 'fixed' : 'absolute'
            } inset-0 z-[110] flex items-center justify-center bg-[#140A05]/80 px-3 py-4 select-none`}
          >
            <div
              className="relative w-full max-w-[366px] h-[min(84%,545px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
              onClick={(e) => e.stopPropagation()}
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
                  setSelectedItemToSell(null);
                }}
                title="Cerrar publicación"
                aria-label="Cerrar publicación"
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

              <div className="absolute inset-x-[9.8%] top-[12.8%] bottom-[13.2%] flex flex-col items-center justify-between gap-1.5 py-1 overflow-y-auto no-scrollbar">
                {/* Título */}
                <div className="flex flex-col items-center shrink-0 pt-0.5">
                  <h3 className="font-serif font-black text-[16px] tracking-tight text-[#4C240C] leading-none">
                    Poner en Subasta
                  </h3>
                  <svg
                    viewBox="0 0 110 10"
                    aria-hidden="true"
                    className="mt-1 w-24 h-2.5 text-[#8A6133]/80"
                    fill="currentColor"
                  >
                    <path d="M6 5h36l4-3 4 3h10l4-3 4 3h36v1H68l-4 3-4-3H50l-4 3-4-3H6V5z" />
                    <circle cx="55" cy="5" r="2" />
                  </svg>
                </div>

                {/* Pieza seleccionada */}
                <div className="flex items-center gap-2.5 w-full px-3 py-2 rounded-[8px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] shrink-0">
                  <div className="w-[56px] h-[56px] rounded-[9px] border-2 border-[#2A1407] mat-iron bg-[#3A3539] shadow-[inset_0_2px_0_#1E1B1E,0_2px_0_#160702] flex items-center justify-center p-1.5 shrink-0">
                    <NormalizedItemIcon
                      src={selectedItemToSell.icon}
                      alt={selectedItemToSell.name}
                      boxClassName="w-[38px] h-[38px]"
                      imgClassName=""
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-serif font-black text-[13.5px] text-[#281004] leading-tight truncate">
                      {selectedItemToSell.name}
                    </h4>
                    <p className="text-[10px] font-bold text-[#5A3114] leading-snug">
                      Disponibles en alforja:{' '}
                      <span className="font-mono tabular-nums font-black text-[#281004]">
                        {selectedItemToSell.count}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Selector de cantidad */}
                <div className="w-full px-1 space-y-1 shrink-0">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#4C240C]">
                    <span>Cantidad a subastar</span>
                    <span className="font-mono tabular-nums font-black text-[#281004]">
                      {sellCount} / {selectedItemToSell.count}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setSellCount((c) => Math.max(1, c - 1));
                      }}
                      disabled={sellCount <= 1}
                      aria-label="Restar cantidad"
                      className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white flex items-center justify-center shadow-[0_2px_0_#103824] transition-transform ${
                        sellCount > 1
                          ? 'cursor-pointer active:translate-y-0.5'
                          : 'opacity-40 grayscale cursor-not-allowed'
                      }`}
                    >
                      <Minus className="w-4 h-4 stroke-[3]" />
                    </button>
                    <input
                      type="range"
                      min={1}
                      max={selectedItemToSell.count}
                      value={sellCount}
                      onChange={(e) => setSellCount(parseInt(e.target.value, 10))}
                      className="flex-1 accent-[#B45309] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setSellCount((c) => Math.min(selectedItemToSell.count, c + 1));
                      }}
                      disabled={sellCount >= selectedItemToSell.count}
                      aria-label="Sumar cantidad"
                      className={`w-[30px] h-[30px] rounded-[6px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] text-white flex items-center justify-center shadow-[0_2px_0_#103824] transition-transform ${
                        sellCount < selectedItemToSell.count
                          ? 'cursor-pointer active:translate-y-0.5'
                          : 'opacity-40 grayscale cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                </div>

                {/* Selector de precio en oro */}
                <div className="w-full px-1 space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#4C240C]">
                    <span>Precio total en Oro</span>
                    <span className="font-mono tabular-nums font-black text-[#281004]">
                      {sellPrice.toLocaleString('en-US')} Oro
                    </span>
                  </div>
                  <div className="h-[34px] px-2.5 rounded-[6px] mat-parchment-inset bg-[#E8CE9F]/90 border-2 border-[#8E6232] flex items-center gap-2">
                    <img
                      src="/assets/items/moneda_de_moonhaven.webp"
                      alt="Oro"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 object-contain pointer-events-none shrink-0"
                    />
                    <input
                      type="number"
                      min={1}
                      step={50}
                      value={sellPrice}
                      onChange={(e) =>
                        setSellPrice(Math.max(1, parseInt(e.target.value, 10) || 0))
                      }
                      className="w-full bg-transparent font-mono tabular-nums font-black text-[14px] text-[#281004] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[100, 500, 1000, 2500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setSellPrice((prev) => prev + amt);
                        }}
                        className="h-[28px] rounded-[6px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:bg-[#F3B94C] font-mono tabular-nums font-black text-[10px] text-[#240F04] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#241005] cursor-pointer active:translate-y-0.5 transition-transform"
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Botón Publicar Lote */}
                <div className="w-full px-3 pt-0.5 shrink-0 flex justify-center">
                  <button
                    type="button"
                    onClick={() => void handleCreateListing()}
                    disabled={isSubmitting}
                    className="w-full h-[40px] rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:bg-[#239D68] shadow-[inset_0_2px_0_#6EE7B7/35,0_3px_0_#103824] flex items-center justify-center gap-2 transition-transform cursor-pointer active:translate-y-0.5 disabled:opacity-55"
                  >
                    <Gavel className="w-4 h-4 text-[#FEF08A]" />
                    <span className="font-serif font-black text-[13px] tracking-wide text-white [text-shadow:0_1.5px_0_#103824] truncate">
                      {isSubmitting
                        ? 'Publicando...'
                        : `Publicar (${sellPrice.toLocaleString('en-US')} Oro)`}
                    </span>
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
