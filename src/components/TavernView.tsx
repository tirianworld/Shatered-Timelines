import React, { Suspense, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
const TavernKitchenView = React.lazy(() =>
  import('./TavernKitchenView').then((m) => ({ default: m.TavernKitchenView }))
);
import { AlertCircle, Beer, CheckCircle2, UtensilsCrossed, X } from 'lucide-react';

type TavernSpeakerId = 'magordito' | 'arlem' | 'pepe_loux';

const TAVERN_SPEAKERS: Record<
  TavernSpeakerId,
  { name: string; lines: readonly string[] }
> = {
  magordito: {
    name: 'Magordito · Nigromante Colosal',
    lines: [
      "¿'Magordito'? Un viejo apodo irónico para despistar a los incautos antes de que prueben mis artes oscuras.",
      'La nigromancia exige una voluntad inquebrantable. Dominar la energía de la muerte no es un juego de niños.',
      'Si los bandidos o los orcos causan problemas en las afueras, avísame. Mis rayos necróticos tienen hambre.',
      '¡Sirve otra jarra bien fría! Nada como un buen trago tras doblegar el vacío oscuro.',
      '¡El fogón de piedra está al rojo vivo! Si traes ingredientes, podemos cocinar banquetes que otorgan bufos brutales en combate.',
    ],
  },
  arlem: {
    name: 'Arlem Díaz · Bardo Errante',
    lines: [
      'Una buena balada junto al fuego cura más rápido que cualquier pócima de alquimista.',
      'He afinado el laúd toda la tarde. Cuando quieras volver al combate, mi Inspiración está lista.',
      '¿Oyes crujir esa puerta del fondo? Dicen que conduce directo a los tratos oscuros del Santuario Subterráneo.',
      'Si pasas por el fogón, prepara algo caliente antes de adentrarnos en las mazmorras de Icespear.',
    ],
  },
  pepe_loux: {
    name: 'Pepe Loux · Maestro de la Forja',
    lines: [
      '¡Bwahaha! Esta cerveza de Icespear está tan fría que templa el acero mejor que el agua de Erebor.',
      'Un enano no pelea con el estómago vacío. ¡Toca la chimenea y echa algo bueno al caldero!',
      'Mi hacha está afilada y el crisol de oro fundido listo para la próxima batalla. ¡Salud!',
      'Si te sobran cincuenta monedas, pide una ronda en la barra. La moral del escuadrón lo agradece.',
    ],
  },
};

export const TavernView: React.FC = () => {
  const { gold, addGold, navigateTo, setActiveSanctuary } = useGame();
  const [activeSpeaker, setActiveSpeaker] = useState<TavernSpeakerId | null>(null);
  const [dialogueIndices, setDialogueIndices] = useState<Record<TavernSpeakerId, number>>({
    magordito: 0,
    arlem: 0,
    pepe_loux: 0,
  });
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

  const handleTalkHero = (speaker: TavernSpeakerId) => {
    sound.playSFX('click');
    setDialogueIndices((prev) => ({
      ...prev,
      [speaker]: (prev[speaker] + 1) % TAVERN_SPEAKERS[speaker].lines.length,
    }));
    setActiveSpeaker(speaker);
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

  const currentSpeakerData = activeSpeaker ? TAVERN_SPEAKERS[activeSpeaker] : null;
  const currentSpeakerLine =
    activeSpeaker && currentSpeakerData
      ? currentSpeakerData.lines[dialogueIndices[activeSpeaker]]
      : '';

  return (
    <div className="relative w-full h-full min-h-[580px] flex-1 flex flex-col justify-between overflow-hidden select-none bg-[#1a0904]">
      <style>{`
        @keyframes tavernHearthGlow {
          0%, 100% { opacity: 0.42; transform: scale(0.98); }
          50% { opacity: 0.68; transform: scale(1.04); }
        }
        @keyframes tavernHeroBreath {
          0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
          50% { transform: translate3d(0, 0.8px, 0) scaleY(0.992); }
        }
      `}</style>

      {/* ===================================================================== */}
      {/* ESCENA MODULAR DE LA TABERNA (Montada por capas limpias, sin Giovani) */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 overflow-hidden">
        {/* 1. Sala vacía de madera de la Taberna de Icespear (paredes, suelo, barriles y puerta secreta) */}
        <img
          src="/assets/backgrounds/fondo_itaverna_cespear_2.webp"
          alt="Interior de la Taberna de Icespear"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          style={{ filter: 'saturate(0.82) brightness(0.94)' }}
        />

        {/* Resplandor cálido animado del fuego de la chimenea */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-6%] top-[34%] w-[64%] h-[42%] rounded-full mix-blend-screen z-[4]"
          style={{
            background:
              'radial-gradient(circle, rgba(255,168,58,0.58) 0%, rgba(234,88,12,0.28) 46%, transparent 74%)',
            animation: 'tavernHearthGlow 3.2s ease-in-out infinite',
          }}
        />

        {/* 2. Chimenea / Fogón de piedra con candelabro (lado izquierdo) */}
        <img
          src="/assets/backgrounds/hogera_taverna.webp"
          alt="Chimenea de la Taberna"
          draggable={false}
          className="absolute left-[-1%] top-[11%] w-[46%] h-auto object-contain pointer-events-none z-[7] drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
        />

        {/* 3. Barra de madera con grifo de cerveza y taburetes (lado derecho) */}
        <img
          src="/assets/backgrounds/barra_taverna.webp"
          alt="Barra de la Taberna"
          draggable={false}
          className="absolute left-[31%] top-[26%] w-[84%] h-auto object-contain pointer-events-none z-[8] drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
        />

        {/* 4. Arlem Díaz descansando en un taburete de la barra */}
        <img
          src="/assets/backgrounds/arlem_taverna.webp"
          alt="Arlem Díaz en la Taberna"
          draggable={false}
          className="absolute left-[48%] top-[49%] w-[36%] h-auto object-contain pointer-events-none z-[11] drop-shadow-[0_8px_12px_rgba(0,0,0,0.72)]"
          style={{
            transformOrigin: 'bottom center',
            animation: 'tavernHeroBreath 3.9s ease-in-out infinite',
          }}
        />

        {/* 5. Pepe Loux brindando con jarra de cerveza en el taburete derecho */}
        <img
          src="/assets/items/pepe_loux_taburete.webp"
          alt="Pepe Loux bebiendo en la Taberna"
          draggable={false}
          className="absolute left-[68%] top-[57%] w-[33%] h-auto object-contain pointer-events-none z-[13] drop-shadow-[0_10px_14px_rgba(0,0,0,0.78)]"
          style={{
            transformOrigin: 'bottom center',
            animation: 'tavernHeroBreath 3.4s ease-in-out 0.6s infinite',
          }}
        />

        {/* 6. Mesa redonda de madera en primer plano izquierdo */}
        <img
          src="/assets/backgrounds/mesa_taverna.webp"
          alt="Mesa de la Taberna"
          draggable={false}
          className="absolute left-[-14%] top-[61%] w-[60%] h-auto object-contain pointer-events-none z-[14] drop-shadow-[0_12px_18px_rgba(0,0,0,0.78)]"
        />

        {/* 7. Magordito sentado pensativo junto a la mesa principal */}
        <img
          src="/assets/backgrounds/magordito_sentado_taverna.webp"
          alt="Magordito sentado en la Taberna"
          draggable={false}
          className="absolute left-[19%] top-[55%] w-[44%] h-auto object-contain pointer-events-none z-[16] drop-shadow-[0_12px_16px_rgba(0,0,0,0.82)]"
          style={{
            transformOrigin: 'bottom center',
            animation: 'tavernHeroBreath 4.2s ease-in-out 0.2s infinite',
          }}
        />

        {/* Zonas táctiles precisas (sin solapamientos de márgenes transparentes) */}
        <button
          type="button"
          onClick={handleOpenSecretDoor}
          className="absolute top-[33%] left-[57%] w-[21%] h-[23%] z-[17] rounded-t-full cursor-pointer focus:outline-none hover:bg-amber-300/10 transition-colors"
          title="Puerta al Santuario Subterráneo"
          aria-label="Puerta al Santuario Subterráneo"
        />
        <button
          type="button"
          onClick={handleOpenKitchen}
          className="absolute left-[0%] top-[36%] w-[40%] h-[33%] z-[17] rounded-t-full cursor-pointer focus:outline-none hover:bg-orange-400/10 transition-colors"
          title="Horno de la Taberna · Toca para Cocinar Platos"
          aria-label="Abrir Menú de Cocina del Horno"
        />
        <button
          type="button"
          onClick={handleDrinkBeer}
          className="absolute left-[76%] top-[53%] w-[24%] h-[14%] z-[17] cursor-pointer focus:outline-none"
          title="Barra de la Taberna · Toca para Pedir Cerveza (50 Oro)"
          aria-label="Barra de la Taberna"
        />
        <button
          type="button"
          onClick={() => handleTalkHero('arlem')}
          className="absolute left-[53%] top-[51%] w-[23%] h-[24%] z-[18] rounded-full cursor-pointer focus:outline-none"
          title="Hablar con Arlem Díaz"
          aria-label="Hablar con Arlem Díaz"
        />
        <button
          type="button"
          onClick={() => handleTalkHero('pepe_loux')}
          className="absolute left-[69%] top-[61%] w-[29%] h-[27%] z-[19] rounded-full cursor-pointer focus:outline-none"
          title="Hablar con Pepe Loux"
          aria-label="Hablar con Pepe Loux"
        />
        <button
          type="button"
          onClick={() => handleTalkHero('magordito')}
          className="absolute left-[22%] top-[57%] w-[38%] h-[36%] z-[19] rounded-full cursor-pointer focus:outline-none"
          title="Hablar con Magordito (Nigromante Colosal)"
          aria-label="Hablar con Magordito"
        />

        {/* Viñeta cálida sutil en los bordes para profundidad atmosférica */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15]"
          style={{
            background:
              'radial-gradient(ellipse 88% 82% at 50% 48%, transparent 56%, rgba(12,4,2,0.52) 100%)',
          }}
        />
      </div>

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

      {/* Interactive Hero Speech Bubble (Magordito / Arlem / Pepe Loux) */}
      {currentSpeakerData && (
        <div className="absolute bottom-[20%] left-[5%] right-[5%] z-30 px-5 py-4 text-[#281004] text-xs leading-relaxed font-serif animate-fade-in drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]">
          <img
            src="/src/assets/images/forge_wide_plaque_parchment.png"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
          />
          <div className="relative z-10 flex items-center justify-between pb-1 border-b border-[#7a3e1a]/30 mb-1.5">
            <span className="font-black text-[#4c240c]">{currentSpeakerData.name}</span>
            <button
              type="button"
              onClick={() => setActiveSpeaker(null)}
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
          <p className="relative z-10 font-bold text-[#2d1204]">{currentSpeakerLine}</p>
        </div>
      )}

      {/* Tavern Action Buttons Row (Top Right) */}
      <div className="relative z-20 pointer-events-none flex-1 w-full">
        <div className="pointer-events-auto absolute top-3.5 right-3 flex flex-col items-stretch gap-2">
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
