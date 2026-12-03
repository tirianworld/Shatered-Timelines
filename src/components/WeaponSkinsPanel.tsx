import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { getWeaponSkin, getWeaponSkinsForHero } from '../data/weaponSkins';

/**
 * Armería de aspectos: skins de arma cosméticas.
 * Comparte el lenguaje visual de la sastrería (fondo, orlas, marco dorado) y
 * permite comprar un aspecto y equiparlo por héroe sin tocar el arma real.
 */

const ASSETS = {
  panel: '/assets/skinshop/panel_bg.jpg',
  stage: '/assets/skinshop/stage_bg.jpg',
  cardFrame: '/assets/skinshop/card_frame.svg?v=3',
  cardBg: '/assets/skinshop/card_bg.svg?v=3',
  button: '/assets/skinshop/btn_gold.svg',
  gem: '/assets/skinshop/gem_crystal.svg',
  titlePlate: '/assets/skinshop/title_plate.svg',
  ring: '/assets/skinshop/ring_frame.svg',
  corner: '/assets/skinshop/corner_ornament.svg',
  diamond: '/assets/skinshop/diamond_gold.svg',
};

const SALE_PERCENT = 40;

const pad2 = (value: number) => String(value).padStart(2, '0');

const msToMidnight = () => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return Math.max(0, end.getTime() - now.getTime());
};

const formatCountdown = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
};

const discountedPrice = (base: number) =>
  Math.max(1, Math.round(base * (1 - SALE_PERCENT / 100)));

/** Franja de rebaja compartida por las dos pestañas (trajes y armas). */
export const SaleBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [remaining, setRemaining] = useState(msToMidnight);

  useEffect(() => {
    const timer = setInterval(() => setRemaining(msToMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className={`relative z-10 mx-2.5 h-[22px] shrink-0 overflow-hidden rounded-[6px] border border-[#d8ab55] bg-[linear-gradient(90deg,#3a1c46_0%,#6b2b57_22%,#8c2f4d_50%,#6b2b57_78%,#3a1c46_100%)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[#ffd8f2]/25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#ffeec2]/80 bg-[#ffeec2]/20"
      />
      <div className="relative z-10 flex h-full items-center justify-between gap-2 px-3.5">
        <span className="whitespace-nowrap text-[7.5px] font-black uppercase leading-none tracking-[0.1em] text-[#ffd8f2] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          Rebaja de temporada · -{SALE_PERCENT}%
        </span>
        <span className="whitespace-nowrap font-mono tabular-nums text-[8px] font-black leading-none text-[#f7e7a3] drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]">
          {formatCountdown(remaining)}
        </span>
      </div>
    </div>
  );
};

export type ShopTab = 'trajes' | 'armas';

export interface WeaponShopHeroEntry {
  key: string;
  name: string;
  portrait: string;
}

export const ShopTabBar: React.FC<{ tab: ShopTab; onChange: (tab: ShopTab) => void }> = ({
  tab,
  onChange,
}) => (
  <div className="relative z-10 mx-2.5 mt-1 grid grid-cols-2 gap-1">
    {(['trajes', 'armas'] as ShopTab[]).map((id) => {
      const active = tab === id;
      return (
        <button
          key={id}
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onChange(id);
          }}
          className={`relative h-[26px] rounded-[4px] border text-[8px] font-black uppercase tracking-[0.14em] transition-colors ${
            active
              ? 'border-[#f7e7a3] bg-[linear-gradient(180deg,#f6dfa6,#d9ab55_45%,#a8762c)] text-[#2a1503] shadow-[0_2px_0_#3f2407]'
              : 'border-[#6b5aa8] bg-[#141033]/85 text-[#b9aede]'
          }`}
        >
          {id === 'trajes' ? 'Trajes' : 'Skins de arma'}
        </button>
      );
    })}
  </div>
);

interface WeaponSkinsPanelProps {
  heroEntries: WeaponShopHeroEntry[];
  activeHeroKey: string;
  onSelectHero: (heroKey: string) => void;
  onChangeTab: (tab: ShopTab) => void;
}

export const WeaponSkinsPanel: React.FC<WeaponSkinsPanelProps> = ({
  heroEntries,
  activeHeroKey,
  onSelectHero,
  onChangeTab,
}) => {
  const {
    summonCrystals,
    addCrystals,
    isWeaponSkinUnlocked,
    unlockWeaponSkin,
    equipWeaponSkin,
    getEquippedWeaponSkinId,
  } = useGame();

  const activeHero = useMemo(
    () => heroEntries.find((entry) => entry.key === activeHeroKey) ?? heroEntries[0],
    [heroEntries, activeHeroKey]
  );

  const [activeSkinId, setActiveSkinId] = useState<string>('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Cada héroe solo ve los aspectos de sus tipos de arma más los exclusivos suyos.
  const heroSkins = useMemo(
    () => getWeaponSkinsForHero(activeHero?.key ?? ''),
    [activeHero?.key]
  );
  const activeSkin = heroSkins.find((skin) => skin.id === activeSkinId) ?? heroSkins[0] ?? null;
  const isOwned = activeSkin ? isWeaponSkinUnlocked(activeSkin.id) : false;
  const equippedSkinId = activeHero ? getEquippedWeaponSkinId(activeHero.key) : null;
  const equippedSkin = getWeaponSkin(equippedSkinId);
  const isEquipped = Boolean(activeSkin && equippedSkinId === activeSkin.id);
  const price = discountedPrice(activeSkin?.price ?? 0);
  const canAfford = summonCrystals >= price;

  const handlePrimaryAction = () => {
    if (!activeSkin || !activeHero) return;
    if (isEquipped) {
      sound.playSFX('click');
      return;
    }
    if (isOwned) {
      if (equipWeaponSkin(activeHero.key, activeSkin.id)) sound.playSFX('chime');
      return;
    }
    sound.playSFX('click');
    setIsConfirmOpen(true);
  };

  const handlePurchase = () => {
    if (!activeSkin || !activeHero || isOwned || !canAfford) {
      sound.playSFX('hurt');
      return;
    }
    addCrystals(-price);
    unlockWeaponSkin(activeSkin.id);
    equipWeaponSkin(activeHero.key, activeSkin.id);
    sound.playSFX('coin');
    setIsConfirmOpen(false);
  };

  const primaryLabel = isEquipped
    ? 'ASPECTO EN USO'
    : isOwned
    ? 'EQUIPAR ASPECTO'
    : `ADQUIRIR · ${price}`;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden pb-[54px] text-[#f3e9d2] select-none">
      <img
        src={ASSETS.panel}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-[#070513]/58" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(7,5,19,0.75),transparent)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(0deg,rgba(7,5,19,0.85),transparent)]" />

      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-20 h-[52px] w-[52px]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 z-20 h-[52px] w-[52px] [transform:scaleX(-1)]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[50px] left-0 z-20 h-[52px] w-[52px] [transform:scaleY(-1)]"
      />
      <img
        src={ASSETS.corner}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[50px] right-0 z-20 h-[52px] w-[52px] [transform:scale(-1,-1)]"
      />

      <header className="relative z-10 px-8 pb-1 pt-2">
        <div className="relative h-[44px]">
          <img
            src={ASSETS.titlePlate}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-fill"
          />
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-8 leading-none">
            <p className="font-serif text-[7px] font-black uppercase tracking-[0.22em] text-[#c9a353]">
              Sastrería arcana
            </p>
            <h2 className="mt-[2px] font-serif text-[12.5px] font-black uppercase tracking-[0.06em] text-[#fdf3d9] drop-shadow-[0_1px_0_#0a0718]">
              Skins de arma
            </h2>
          </div>
        </div>
      </header>

      <SaleBanner className="mb-1.5" />

      <ShopTabBar tab="armas" onChange={onChangeTab} />

      {/* Héroe que lucirá el aspecto */}
      <div className="relative z-10 mt-1.5 flex gap-1.5 overflow-x-auto px-2.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {heroEntries.map((entry) => {
          const isActive = entry.key === activeHero?.key;
          const heroEquipped = getWeaponSkin(getEquippedWeaponSkinId(entry.key));
          return (
            <button
              key={entry.key}
              type="button"
              onClick={() => {
                onSelectHero(entry.key);
                setIsConfirmOpen(false);
              }}
              className={`flex w-[44px] shrink-0 flex-col items-center gap-0.5 focus-visible:outline-none ${
                isActive ? '' : 'opacity-75 hover:opacity-100'
              }`}
              title={entry.name}
            >
              <span
                className={`relative h-[34px] w-[34px] transition-transform ${
                  isActive ? 'scale-105 drop-shadow-[0_0_9px_rgba(255,238,194,0.7)]' : ''
                }`}
              >
                <span className="absolute inset-[4px] overflow-hidden rounded-full bg-[#120d2c]">
                  {entry.portrait ? (
                    <img
                      src={entry.portrait}
                      alt={entry.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  ) : null}
                </span>
                <img
                  src={ASSETS.ring}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full"
                />
              </span>
              <span
                className={`w-full truncate text-center text-[6px] font-black uppercase tracking-wide ${
                  isActive ? 'text-[#fff6da]' : 'text-[#b7abd8]'
                }`}
              >
                {entry.name}
              </span>
              <span className="font-mono text-[5.5px] font-black text-[#c9a353]">
                {heroEquipped ? '★' : '·'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Escaparate del aspecto de arma */}
      <div className="relative z-10 mx-3 mt-1 h-[198px] shrink-0">
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={ASSETS.stage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 h-[74%] animate-pulse bg-[linear-gradient(180deg,rgba(228,220,255,0.24)_0%,rgba(180,160,255,0.08)_48%,transparent_100%)] [animation-duration:6.5s] [clip-path:polygon(41%_0,59%_0,88%_100%,12%_100%)]" />

          <div className="pointer-events-none absolute bottom-[1%] left-1/2 h-[58px] w-[62%] -translate-x-1/2 animate-pulse rounded-full bg-[#a98bff]/25 blur-xl [animation-duration:4.5s]" />

          <div className="pointer-events-none absolute bottom-[2px] left-1/2 w-[248px] -translate-x-1/2">
            <div className="relative h-[88px] w-full [transform:scaleY(0.4)]">
              <div className="absolute inset-0 animate-spin rounded-full bg-[conic-gradient(from_0deg,rgba(150,120,255,0)_0deg,rgba(150,120,255,0.5)_38deg,rgba(226,214,255,0.3)_86deg,rgba(150,120,255,0)_150deg,rgba(150,120,255,0)_360deg)] blur-[3px] [animation-duration:16s]" />
              <div className="absolute inset-[6px] animate-spin rounded-full bg-[conic-gradient(from_180deg,rgba(255,238,194,0)_0deg,rgba(255,238,194,0.34)_26deg,rgba(255,238,194,0)_70deg,rgba(255,238,194,0)_360deg)] blur-[2px] [animation-direction:reverse] [animation-duration:9s]" />
              <div className="absolute inset-0 rounded-full border border-[#b79bff]/25" />
            </div>
          </div>

          <span className="pointer-events-none absolute left-[15%] top-[26%] h-[3px] w-[3px] animate-ping rounded-full bg-[#ffeec2] [animation-delay:0.3s] [animation-duration:3.8s]" />
          <span className="pointer-events-none absolute right-[24%] top-[34%] h-[3px] w-[3px] animate-ping rounded-full bg-[#e8c88a] [animation-delay:2.1s] [animation-duration:4.2s]" />
          <span className="pointer-events-none absolute right-[13%] top-[62%] h-[2px] w-[2px] animate-ping rounded-full bg-[#ffeec2] [animation-delay:0.9s] [animation-duration:5.2s]" />

          {/* Aspecto de arma sobre el círculo */}
          {activeSkin ? (
            <div className="pointer-events-none absolute bottom-[44px] left-1/2 -translate-x-1/2">
              <div className="relative h-[132px] w-[132px]">
                <div className="absolute inset-0 animate-pulse rounded-full bg-[radial-gradient(circle,rgba(255,238,194,0.34),transparent_68%)] blur-[6px] [animation-duration:4.2s]" />
                <img
                  src={activeSkin.icon}
                  alt={activeSkin.name}
                  referrerPolicy="no-referrer"
                  className="relative h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]"
                />
              </div>
            </div>
          ) : null}

          {/* Datos del aspecto */}
          <div className="absolute inset-y-0 left-0 z-10 flex w-[46%] flex-col justify-center gap-1 px-2.5 py-2">
            <div className="flex items-center gap-1">
              <span className="bg-[#0d0a20]/75 px-1 py-[1px] text-[6px] font-black uppercase tracking-[0.12em] text-[#f5d98a]">
                Aspecto
              </span>
              <span
                className={`text-[6.5px] font-black uppercase tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] ${
                  isEquipped ? 'text-[#7ee2b8]' : isOwned ? 'text-[#8fe6ff]' : 'text-[#ffa8a8]'
                }`}
              >
                {isEquipped ? 'En uso' : isOwned ? 'En posesión' : 'En venta'}
              </span>
            </div>

            <p className="font-serif text-[13px] font-black leading-[1.05] text-[#fdf3d9] drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
              {activeSkin?.name ?? 'Sin aspectos'}
            </p>
            <p className="text-[7px] font-bold uppercase leading-tight tracking-[0.1em] text-[#e8c88a] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {activeSkin?.subtitle}
            </p>
            <p className="text-[6.5px] font-black uppercase leading-tight tracking-wide text-[#c9a353]">
              {activeSkin ? `Rareza ${activeSkin.rarity}` : ''}
            </p>
            <p className="text-[7.5px] font-semibold leading-snug text-[#e6ddf7] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {activeSkin?.description}
            </p>
            {equippedSkin && !isEquipped ? (
              <p className="truncate text-[6.5px] font-bold leading-snug text-[#9d93c9]">
                Ahora: {equippedSkin.name}
              </p>
            ) : null}
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-[linear-gradient(180deg,rgba(7,5,19,0.55),transparent)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-[linear-gradient(0deg,rgba(7,5,19,0.35),transparent)]" />
        </div>

        <div className="pointer-events-none absolute inset-0 border border-[#c9a353]/75" />
        <div className="pointer-events-none absolute inset-[4px] border border-[#c9a353]/20" />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -left-px -top-px h-8 w-8"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-px -top-px h-8 w-8 [transform:scaleX(-1)]"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px -left-px h-8 w-8 [transform:scaleY(-1)]"
        />
        <img
          src={ASSETS.corner}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px -right-px h-8 w-8 [transform:scale(-1,-1)]"
        />
        <img
          src={ASSETS.diamond}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -top-[10px] left-1/2 h-5 w-5 -translate-x-1/2"
        />
        <img
          src={ASSETS.diamond}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[8px] left-1/2 h-[14px] w-[14px] -translate-x-1/2"
        />
      </div>

      {/* Cuadrícula de aspectos */}
      <div className="relative z-10 mt-2 min-h-0 flex-1 px-2.5">
        <div className="grid h-full grid-cols-3 content-start gap-2 overflow-y-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {heroSkins.map((skin) => {
            const owned = isWeaponSkinUnlocked(skin.id);
            const equipped = equippedSkinId === skin.id;
            const selected = skin.id === activeSkin?.id;

            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setActiveSkinId(skin.id);
                }}
                className={`relative aspect-square overflow-hidden rounded-[10px] shadow-[0_3px_0_rgba(0,0,0,0.55)] transition-transform active:translate-y-[1px] focus-visible:outline-none ${
                  selected ? 'drop-shadow-[0_0_10px_rgba(255,238,194,0.55)]' : ''
                }`}
                title={skin.name}
              >
                <img
                  src={ASSETS.cardBg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
                <span
                  className={`absolute inset-[9px] overflow-hidden rounded-[4px] bg-[radial-gradient(circle_at_50%_32%,#3a2f6e,#0b0820_78%)] ${
                    owned ? 'ring-1 ring-[#5fd0a8]/70' : ''
                  }`}
                >
                  <img
                    src={skin.icon}
                    alt={skin.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 m-auto h-[76%] w-[76%] object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.75)]"
                  />
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(7,5,19,0.95))]" />

                  {equipped ? (
                    <span className="absolute right-1 top-1 rounded-[2px] bg-[#2f855a] px-1 py-[1px] text-[5.5px] font-black leading-none text-white">
                      EN USO
                    </span>
                  ) : owned ? (
                    <span className="absolute right-1 top-1 flex items-center rounded-[2px] bg-[#1d4ed8]/90 px-1 py-[1px] text-white">
                      <Check className="h-2 w-2" strokeWidth={4} />
                    </span>
                  ) : null}

                  <span className="absolute inset-x-0 bottom-[10px] z-10 px-1.5 text-left">
                    <span className="block truncate text-[6px] font-black uppercase leading-tight text-[#fff6da]">
                      {skin.name}
                    </span>
                    {owned ? (
                      <span className="block text-[5.5px] font-black uppercase leading-none text-[#7ee2b8]">
                        En posesión
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5">
                        <img src={ASSETS.gem} alt="" aria-hidden="true" className="h-2 w-2" />
                        <span className="font-mono tabular-nums text-[6.5px] font-black leading-none text-[#d8f6ff]">
                          {discountedPrice(skin.price)}
                        </span>
                        <span className="font-mono tabular-nums text-[5.5px] leading-none text-[#9d93c9] line-through">
                          {skin.price}
                        </span>
                      </span>
                    )}
                  </span>
                </span>

                <img
                  src={ASSETS.cardFrame}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Barra de acción */}
      <div className="relative z-10 mt-1 shrink-0 px-2.5 pb-2 pt-1">
        {isEquipped ? (
          <button
            type="button"
            onClick={() => {
              if (activeHero) {
                equipWeaponSkin(activeHero.key, null);
                sound.playSFX('click');
              }
            }}
            className="mb-1 block w-full text-center text-[7px] font-black uppercase tracking-[0.16em] text-[#c9a353] underline decoration-dotted underline-offset-2"
          >
            Quitar aspecto y volver al arma equipada
          </button>
        ) : null}
        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={isEquipped}
          className="relative h-[40px] w-full transition-transform active:translate-y-[2px] disabled:active:translate-y-0"
        >
          <img
            src={ASSETS.button}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-fill ${
              isEquipped ? 'opacity-60 grayscale-[0.65]' : ''
            }`}
          />
          <span
            className={`relative z-10 flex h-full items-center justify-center px-8 text-[9.5px] font-black uppercase tracking-[0.1em] drop-shadow-[0_1px_0_rgba(255,246,216,0.45)] ${
              isEquipped ? 'text-[#e6dcf5]' : 'text-[#2a1503]'
            }`}
          >
            {primaryLabel}
          </span>
        </button>
      </div>

      {/* Confirmación de compra */}
      {isConfirmOpen && activeSkin && activeHero ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#05030f]/80 px-5 backdrop-blur-[2px]">
          <div className="relative w-full max-w-[300px] overflow-hidden rounded-[12px] border-2 border-[#d8ab55] bg-[linear-gradient(180deg,#2b2260_0%,#171134_58%,#0b0820_100%)] p-3 shadow-[0_0_30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <img
              src={ASSETS.corner}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -left-1 -top-1 h-9 w-9 opacity-80"
            />
            <img
              src={ASSETS.corner}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1 h-9 w-9 opacity-80 [transform:scaleX(-1)]"
            />

            <p className="text-center text-[7.5px] font-black uppercase tracking-[0.22em] text-[#c9a353]">
              Confirmar aspecto
            </p>

            <div className="relative mx-auto mt-2 h-[96px] w-[96px]">
              <span className="absolute inset-0 overflow-hidden rounded-[8px] bg-[radial-gradient(80%_80%_at_50%_20%,#5b4aa8,#0e0a22)]">
                <img
                  src={activeSkin.icon}
                  alt={activeSkin.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain p-2"
                />
              </span>
              <img
                src={ASSETS.cardFrame}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
            </div>

            <p className="mt-2 text-center font-serif text-[12px] font-black leading-tight text-[#fdf3d9]">
              {activeSkin.name}
            </p>
            <p className="text-center text-[7px] font-bold uppercase tracking-[0.1em] text-[#b5aada]">
              Para {activeHero.name}
            </p>

            <div className="mt-2 flex items-center justify-between rounded-[5px] border border-[#c9a353]/40 bg-[#0a0720]/80 px-2 py-1">
              <span className="text-[7.5px] font-black uppercase tracking-wide text-[#9d93c9]">
                Cristales
              </span>
              <span className="flex items-center gap-1">
                <span className="font-mono tabular-nums text-[8px] text-[#9d93c9] line-through">
                  {activeSkin.price}
                </span>
                <img src={ASSETS.gem} alt="" aria-hidden="true" className="h-3.5 w-3.5" />
                <span
                  className={`font-mono tabular-nums text-[10px] font-black ${
                    canAfford ? 'text-[#d8f6ff]' : 'text-[#ff8f8f]'
                  }`}
                >
                  {price}
                </span>
              </span>
            </div>

            <p className="mt-1 text-center text-[6.5px] font-semibold text-[#9d93c9]">
              {canAfford
                ? `Saldo después: ${(summonCrystals - price).toLocaleString('es-ES')}`
                : 'No tienes cristales suficientes.'}
            </p>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setIsConfirmOpen(false);
                }}
                className="rounded-[5px] border-2 border-[#6b5aa8] bg-[#221a49] py-1.5 text-[8px] font-black uppercase tracking-wide text-[#cfc6ee] transition-transform active:translate-y-[1px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handlePurchase}
                disabled={!canAfford}
                className="rounded-[5px] border-2 border-[#f7ebc3] bg-[linear-gradient(180deg,#f6dfa6,#e0b463_45%,#b4832f)] py-1.5 text-[8px] font-black uppercase tracking-wide text-[#2a1503] shadow-[0_2px_0_#4a2a08] transition-transform active:translate-y-[1px] disabled:opacity-45"
              >
                Comprar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
