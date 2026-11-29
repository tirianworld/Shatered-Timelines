import React, { Suspense, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
const TavernKitchenView = React.lazy(() =>
  import('./TavernKitchenView').then((m) => ({ default: m.TavernKitchenView }))
);
import { AlertCircle, Beer, CheckCircle2, UtensilsCrossed, X } from 'lucide-react';

const MAGORDITO_LINES = [
  "¿'Magordito'? Un viejo apodo irónico para despistar a los incautos antes de que prueben mis artes oscuras.",
  "La nigromancia exige una voluntad inquebrantable. Dominar la energía de la muerte no es un juego de niños.",
  "¿Ves ese reloj con ojos? Perteneció a un brujo que creyó que podía medir mi poder. Ahora solo cuenta mis victorias.",
  "Si los bandidos o los orcos causan problemas en las afueras, avísame. Mis rayos necróticos tienen hambre.",
  "¡Sirve otra jarra bien fría! Nada como un buen trago tras doblegar el vacío oscuro.",
  "¡El fogón de piedra está al rojo vivo! Si traes ingredientes, podemos cocinar banquetes que otorgan bufos brutales en combate.",
];

export const TavernView: React.FC = () => {
  const { gold, addGold, navigateTo, activeSanctuary, setActiveSanctuary } = useGame();
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [showSpeechBubble, setShowSpeechBubble] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCookingOpen, setIsCookingOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string, durationMs = 3000) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const isErrorToast = Boolean(
    toastMessage && (toastMessage.includes('No tienes') || toastMessage.includes('insuficiente'))
  );

  const handleTalkMagordito = () => {
    sound.playSFX('click');
    setDialogueIndex((prev) => (prev + 1) % MAGORDITO_LINES.length);
    setShowSpeechBubble(true);
  };

  const handleDrinkBeer = () => {
    if (gold >= 50) {
      sound.playSFX('coin');
      addGold(-50);
      showToast('¡Has bebido cerveza de Icespear! (+10% Moral para el próximo combate)', 3000);
    } else {
      sound.playSFX('hurt');
      showToast('¡No tienes suficiente oro para una jarra!', 2500);
    }
  };

  const handleOpenSecretDoor = () => {
    sound.playSFX('lockpick');
    showToast('Cruzando la puerta secreta hacia el Santuario Subterráneo...', 1500);
    setTimeout(() => {
      setActiveSanctuary('mercado_negro');
      navigateTo('santuario');
    }, 350);
  };

  const handleOpenKitchen = () => {
    sound.playSFX('powerup');
    navigateTo('cooking');
  };

  if (isCookingOpen) {
    return (
      <Suspense fallback={null}>
        <TavernKitchenView onClose={() => setIsCookingOpen(false)} />
      </Suspense>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none">
      {/* Tavern Interior Illustration */}
      <img
        src="/assets/aistudio/image_14e93a8e.webp"
        alt="Interior de la Taberna"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Toast Alert Notice (Cartoony Parchment Plaque) */}
      {toastMessage && (
        <div
          role="status"
          className="absolute top-3.5 left-1/2 -translate-x-1/2 z-40 w-[min(92%,344px)] min-h-[48px] px-3 py-2 rounded-[10px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center justify-between gap-2 animate-fade-in"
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
              {toastMessage}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              if (toastTimerRef.current) {
                window.clearTimeout(toastTimerRef.current);
                toastTimerRef.current = null;
              }
              setToastMessage(null);
            }}
            aria-label="Cerrar aviso"
            className="w-6 h-6 rounded-md mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* Interactive Magordito Speech Bubble (Cartoony Parchment Plaque) */}
      {showSpeechBubble && (
        <div className="absolute bottom-[23%] left-[5%] right-[5%] z-30 px-5 py-4 text-[#281004] text-xs leading-relaxed font-serif animate-fade-in drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]">
          <img
            src="/src/assets/images/forge_wide_plaque_parchment.png"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
          />
          <div className="relative z-10 flex items-center justify-between pb-1 border-b border-[#7a3e1a]/30 mb-1.5">
            <span className="font-black text-[#4c240c]">Magordito · Nigromante Colosal</span>
            <button
              type="button"
              onClick={() => setShowSpeechBubble(false)}
              aria-label="Cerrar diálogo"
              className="w-6 h-6 cursor-pointer hover:scale-110 active:scale-90 transition-transform"
            >
              <img
                src="/src/assets/images/ui_wax_seal_close.png"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow"
              />
            </button>
          </div>
          <p className="relative z-10 font-bold text-[#2d1204]">{MAGORDITO_LINES[dialogueIndex]}</p>
        </div>
      )}

      {/* Tavern Interactive Zones */}
      <div className="relative z-10 flex-1 w-full">
        {/* ============================================================== */}
        {/* HORNO / FOGÓN DE LA TABERNA (Interactive Hearth / Cooking Oven) */}
        {/* ============================================================== */}
        <div className="absolute top-[40%] left-[2%] w-[42%] h-[35%] z-20">
          {/* Hotspot Button on the Chimney Hearth */}
          <button
            onClick={handleOpenKitchen}
            className="w-full h-full cursor-pointer focus:outline-none flex flex-col items-center justify-end pb-3"
            title="Horno de la Taberna • Toca para Cocinar Platos (Estilo 7DS Grand Cross)"
            aria-label="Abrir Menú de Cocina del Horno"
          >
          </button>
        </div>

        {/* Magordito Hotspot (Colossal Necromancer at table) */}
        <button
          onClick={handleTalkMagordito}
          className="absolute bottom-[2%] left-[24%] w-[52%] h-[40%] rounded-full cursor-pointer focus:outline-none"
          title="Hablar con Magordito (Nigromante Colosal)"
        />

        {/* Secret Door to Underground Sanctuary (Right wall behind bar) */}
        <button
          onClick={handleOpenSecretDoor}
          className="absolute top-[28%] right-[2%] w-[29%] h-[42%] rounded-t-full cursor-pointer focus:outline-none"
          title="Puerta"
          aria-label="Puerta al Santuario Subterráneo"
        />

        {/* Tavern Action Buttons Row (Top Right) */}
        <div className="absolute top-3.5 right-3 z-20 flex flex-col items-stretch gap-2">
          {/* Quick Cook Button */}
          <button
            type="button"
            onClick={handleOpenKitchen}
            className="relative h-[36px] px-3.5 rounded-[9px] border-2 border-[#2A1004] mat-terracotta bg-[#D46224] hover:brightness-110 text-white shadow-[inset_0_2px_0_rgba(253,186,116,0.45),0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[11px] uppercase tracking-tight cursor-pointer active:translate-y-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542]"
            title="Abrir Horno de Cocina"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
            <span className="[text-shadow:0_1px_0_#240F04] whitespace-nowrap">
              Cocinar Platos
            </span>
          </button>

          {/* Tavern Drink Beer Button */}
          <button
            type="button"
            onClick={handleDrinkBeer}
            className="relative h-[36px] px-3.5 rounded-[9px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-110 text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702] flex items-center justify-center gap-1.5 font-serif font-black text-[11px] tracking-tight cursor-pointer active:translate-y-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C542]"
            title="Pedir Cerveza Helada (50 Oro)"
          >
            <Beer className="w-3.5 h-3.5 text-[#7C2D12] shrink-0" />
            <span className="whitespace-nowrap">Pedir Trago (50$)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
