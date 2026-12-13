import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import {
  Check,
  CheckCheck,
  Feather,
  Gift,
  Inbox,
  Mail,
  MailOpen,
  ScrollText,
  Trash2,
  Users,
} from 'lucide-react';

type MailboxFilter = 'all' | 'pending' | 'social';

/** Sello de lacre rojo 3D para cartas sin abrir */
const WaxSealStamp: React.FC<{ small?: boolean }> = ({ small }) => (
  <span
    aria-hidden="true"
    className={`inline-flex items-center justify-center rounded-full border-[1.5px] border-[#2A0B07] bg-gradient-to-b from-[#ef4444] via-[#b91c1c] to-[#7f1d1d] shadow-[inset_0_1px_0_rgba(255,220,220,0.48),0_2px_0_#1c0803] shrink-0 ${
      small ? 'w-4 h-4' : 'w-5 h-5'
    }`}
  >
    <span
      className={`rounded-full border border-[#fca5a5]/60 ${
        small ? 'w-2 h-2' : 'w-2.5 h-2.5'
      }`}
    />
  </span>
);

/** 4 remaches metálicos de latón en las esquinas de cada sobre/tarjeta de papel */
const PaperCornerRivets: React.FC = () => (
  <>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1.5 left-1.5 z-20 w-[6px] h-[6px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E] shadow-[0_1px_0_rgba(28,8,3,0.45)]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-[6px] h-[6px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E] shadow-[0_1px_0_rgba(28,8,3,0.45)]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1.5 left-1.5 z-20 w-[6px] h-[6px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E] shadow-[0_1px_0_rgba(28,8,3,0.45)]"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 w-[6px] h-[6px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E] shadow-[0_1px_0_rgba(28,8,3,0.45)]"
    />
  </>
);

export const MailboxView: React.FC = () => {
  const { mailItems, claimMailReward, deleteMailItem } = useGame();
  const [filter, setFilter] = useState<MailboxFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const unclaimedCount = useMemo(() => mailItems.filter((m) => !m.claimed).length, [mailItems]);
  const socialCount = useMemo(
    () =>
      mailItems.filter(
        (m) => m.category === 'social' || m.sender.toLowerCase().includes('aventurer')
      ).length,
    [mailItems]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'pending') return mailItems.filter((m) => !m.claimed);
    if (filter === 'social') {
      return mailItems.filter(
        (m) => m.category === 'social' || m.sender.toLowerCase().includes('aventurer')
      );
    }
    return mailItems;
  }, [mailItems, filter]);

  const handleClaimAll = () => {
    if (unclaimedCount === 0) return;
    sound.playSFX('chime');
    mailItems.forEach((m) => {
      if (!m.claimed) {
        claimMailReward(m.id);
      }
    });
  };

  const toggleExpand = (id: string) => {
    sound.playSFX('click');
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filterTabs: {
    key: MailboxFilter;
    label: string;
    icon: React.ReactNode;
    count: number;
    hasAlert?: boolean;
  }[] = [
    { key: 'all', label: 'Todas', icon: <Inbox className="w-3.5 h-3.5 shrink-0" />, count: mailItems.length },
    {
      key: 'pending',
      label: 'Sin abrir',
      icon: <Mail className="w-3.5 h-3.5 shrink-0" />,
      count: unclaimedCount,
      hasAlert: unclaimedCount > 0,
    },
    { key: 'social', label: 'Social', icon: <Users className="w-3.5 h-3.5 shrink-0" />, count: socialCount },
  ];

  return (
    <div className="relative w-full h-full select-none overflow-hidden text-[#2d1204]">
      {/* FONDO DE PARED DE ESTAFETA REAL CUBRIENDO TODA LA PANTALLA DEBAJO DEL BUZÓN */}
      <img
        src="/assets/backgrounds/mailbox_alcove_bg.webp"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
      />

      {/* FONDO DE BUZÓN DE CARTAS ILUSTRADO CON SILUETA ARQUEADA CARMESÍ Y LATÓN */}
      <img
        src="/assets/backgrounds/mailbox_ui_board_v3.webp"
        alt="Buzón de Cartas de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-[1] drop-shadow-[0_12px_22px_rgba(0,0,0,0.78)]"
      />

      {/* 1. SLOT SUPERIOR: TÍTULO CENTRADO EN LA PLACA CARMESÍ DEL BUZÓN */}
      <div className="absolute top-[15.3%] h-[6.0%] left-[21.5%] right-[21.5%] z-20 flex items-center justify-center gap-1.5 overflow-hidden">
        <WaxSealStamp small />
        <h1 className="font-serif font-black text-[14.5px] sm:text-[16px] text-[#FEF3C7] tracking-wide leading-none text-center truncate [text-shadow:0_2px_0_#140702]">
          Buzón de Cartas
        </h1>
        <WaxSealStamp small />
      </div>

      {/* 2. RANURA DE CARTAS DE LATÓN: 3 PESTAÑAS DE FILTRO + ACCIÓN "ABRIR TODO" */}
      <div className="absolute top-[29.4%] h-[6.5%] left-[21.2%] right-[21.2%] z-20 flex items-center justify-center overflow-hidden rounded-[4px] px-[2px] py-[2px]">
        <div className="grid grid-cols-4 gap-[3px] w-full h-full items-center">
          {filterTabs.map(({ key, label, icon, count, hasAlert }) => {
            const isActive = filter === key;
            return (
              <button
                key={key}
                type="button"
                data-mailbox-tab={key}
                aria-pressed={isActive}
                onClick={() => {
                  sound.playSFX('click');
                  setFilter(key);
                }}
                className={`relative h-full w-full min-w-0 px-0.5 rounded-[5px] border-[1.5px] flex flex-col items-center justify-center gap-[1px] cursor-pointer transition-transform duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5C542] ${
                  isActive
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_1.5px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-dark bg-[#36190A] hover:bg-[#4A2511] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_1.5px_0_#140702]'
                }`}
              >
                {hasAlert && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#ef4444] border border-[#2A1407]"
                  />
                )}
                <div className="flex items-center justify-center gap-0.5 leading-none scale-90">
                  {icon}
                  <span
                    className={`text-[8.5px] font-mono tabular-nums font-black leading-none ${
                      isActive ? 'text-[#240F04]' : 'text-[#FEF3C7] [text-shadow:0_1px_0_#160702]'
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <span
                  className={`font-serif text-[7.5px] leading-none truncate max-w-full tracking-tight ${
                    isActive ? 'font-black text-[#240F04]' : 'font-bold text-[#FDE68A]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            data-mailbox-claim-all="true"
            onClick={handleClaimAll}
            disabled={unclaimedCount === 0}
            className={`relative h-full w-full min-w-0 px-0.5 rounded-[5px] border-[1.5px] flex flex-col items-center justify-center gap-[1px] transition-transform duration-150 active:translate-y-[1px] focus-visible:outline-none ${
              unclaimedCount > 0
                ? 'bg-gradient-to-b from-[#dc2626] via-[#b91c1c] to-[#7f1d1d] border-[#2A0B07] text-[#FEF3C7] shadow-[inset_0_1.5px_0_rgba(255,220,220,0.45),0_2px_0_#160702] hover:brightness-110 cursor-pointer'
                : 'mat-wood-dark bg-[#2c1408]/90 border-[#1B0A03] text-[#a88d70] opacity-60 cursor-not-allowed'
            }`}
            title="Abrir y recoger todas las cartas pendientes"
          >
            <CheckCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="font-serif text-[7.5px] font-black leading-none truncate max-w-full tracking-tight">
              Abrir Todo
            </span>
          </button>
        </div>
      </div>

      {/* 3. COMPARTIMENTO INTERIOR DEL BUZÓN CON SOBRES SELLADOS */}
      <div className="absolute top-[43.4%] bottom-[13.6%] left-[19.4%] right-[19.4%] z-10 flex flex-col overflow-hidden">
        <div
          className="relative z-10 flex-1 min-h-0 w-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0px, black 10px, black calc(100% - 12px), transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0px, black 10px, black calc(100% - 12px), transparent 100%)',
          }}
        >
          <ForgeMaskedSlider className="w-full h-full" contentClassName="px-1.5 py-2 space-y-2.5">
            {visibleItems.length === 0 ? (
              <div className="relative text-center py-9 px-4 rounded-[11px] bg-[#FFFAF0] border-2 border-[#2A1407] shadow-[0_3px_0_#160702] space-y-2">
                <PaperCornerRivets />
                <div className="w-11 h-11 rounded-full bg-[#b91c1c]/12 border-2 border-[#b91c1c]/35 flex items-center justify-center mx-auto">
                  <MailOpen className="w-5 h-5 text-[#991b1b]" />
                </div>
                <p className="font-serif font-black text-[12.5px] text-[#2d1204]">
                  {filter === 'pending'
                    ? 'No quedan cartas sin abrir'
                    : filter === 'social'
                    ? 'Sin cartas del Salón'
                    : 'El buzón está vacío'}
                </p>
                <p className="text-[10px] text-[#6e3e1b] leading-snug">
                  Cuando lleguen misivas, suministros o avisos de tus amigos aparecerán aquí como sobres sellados.
                </p>
              </div>
            ) : (
              visibleItems.map((mail) => {
                const hasRewards = Boolean(mail.rewardGold || mail.rewardCrystals);
                const isExpanded = Boolean(expandedIds[mail.id]);
                const isSocial =
                  mail.category === 'social' || mail.sender.toLowerCase().includes('aventurer');
                const isUnread = !mail.claimed;

                return (
                  <article
                    key={mail.id}
                    onClick={() => toggleExpand(mail.id)}
                    className={`relative w-full rounded-[10px] border-2 border-[#2A1407] overflow-hidden cursor-pointer transition-transform ${
                      isUnread
                        ? 'bg-[#FFFAF0] shadow-[0_3px_0_#160702,0_5px_10px_rgba(0,0,0,0.22)] hover:-translate-y-0.5'
                        : 'bg-[#F3E7CF]/95 opacity-92 shadow-[0_2px_0_#160702]'
                    }`}
                  >
                    <PaperCornerRivets />

                    {/* Solapa triangular superior de sobre postal */}
                    {isUnread && (
                      <svg
                        viewBox="0 0 300 26"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-[20px] block pointer-events-none select-none"
                      >
                        <polygon points="0,0 300,0 150,24" fill="#F5E6C8" />
                        <polyline
                          points="0,0 150,23 300,0"
                          fill="none"
                          stroke="#C69C63"
                          strokeWidth="2"
                        />
                      </svg>
                    )}

                    {/* Sello de lacre rojo centrado sobre la punta de la solapa */}
                    {isUnread && (
                      <div className="absolute top-[10px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                        <WaxSealStamp small />
                      </div>
                    )}

                    {/* Estampilla postal en esquina superior derecha */}
                    <div
                      aria-hidden="true"
                      className={`absolute top-2.5 right-3.5 z-10 w-6 h-7 rounded-[3px] border border-dashed flex flex-col items-center justify-center ${
                        isSocial
                          ? 'border-[#1d4ed8]/60 bg-[#dbeafe]/80 text-[#1e40af]'
                          : hasRewards
                          ? 'border-[#b45309]/60 bg-[#fef3c7]/85 text-[#92400e]'
                          : 'border-[#991b1b]/55 bg-[#fee2e2]/80 text-[#991b1b]'
                      }`}
                    >
                      {isSocial ? (
                        <Users className="w-3 h-3" />
                      ) : hasRewards ? (
                        <Gift className="w-3 h-3" />
                      ) : (
                        <ScrollText className="w-3 h-3" />
                      )}
                      <span className="text-[5.5px] font-mono font-black uppercase leading-none mt-0.5">
                        POST
                      </span>
                    </div>

                    {/* Contenido de la carta */}
                    <div className={`relative z-10 px-3.5 ${isUnread ? 'pt-3 pb-2.5' : 'py-2.5'} space-y-1.5`}>
                      {/* Remitente + fecha */}
                      <div className="flex items-center gap-1 pr-8 text-[8.5px] font-mono text-[#7a4b25]">
                        {isUnread ? (
                          <Mail className="w-3 h-3 text-[#b91c1c] shrink-0" />
                        ) : (
                          <MailOpen className="w-3 h-3 text-[#7a4b25] shrink-0" />
                        )}
                        <span className="font-bold truncate">{mail.sender}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{mail.date}</span>
                      </div>

                      {/* Asunto */}
                      <h4 className="font-serif font-black text-[11.5px] text-[#240F04] leading-snug pr-7">
                        {mail.title}
                      </h4>

                      {/* Cuerpo */}
                      <p
                        className={`text-[9.5px] text-[#4E2A12] leading-snug ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {mail.body}
                      </p>

                      {/* Pie de sobre: recompensas + acción */}
                      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-dashed border-[#C89F68]">
                        <div className="flex items-center gap-1 flex-wrap min-w-0">
                          {mail.rewardGold ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-black text-[#8c4b07] bg-[#fef3c7] border border-[#d99b38]/75 px-1.5 py-0.5 rounded">
                              <img
                                src="/assets/items/moneda_de_moonhaven.webp"
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-3 h-3 object-contain"
                              />
                              +{mail.rewardGold.toLocaleString()}
                            </span>
                          ) : null}
                          {mail.rewardCrystals ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-black text-[#1d4ed8] bg-[#dbeafe] border border-[#60a5fa]/75 px-1.5 py-0.5 rounded">
                              💎 +{mail.rewardCrystals.toLocaleString()}
                            </span>
                          ) : null}
                          {!hasRewards && (
                            <span className="inline-flex items-center gap-1 text-[8px] font-serif italic text-[#7a4b25]">
                              <Feather className="w-2.5 h-2.5" />
                              {isSocial ? 'Misiva del Salón' : 'Carta sellada'}
                            </span>
                          )}
                        </div>

                        {isUnread ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              claimMailReward(mail.id);
                            }}
                            className="h-[24px] px-2 rounded-md border-[1.5px] border-[#103824] mat-emerald text-white font-serif font-black text-[8.5px] shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center gap-1 shrink-0"
                          >
                            <Check className="w-3 h-3" />
                            <span>{hasRewards ? 'Reclamar' : 'Leída'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('click');
                              deleteMailItem(mail.id);
                            }}
                            className="h-[24px] px-2 rounded-md border-[1.5px] border-[#2A1407] bg-[#3B1C0E] text-[#FDE68A] hover:bg-[#5a2914] font-serif font-bold text-[8.5px] shadow-[0_2px_0_#140702] active:translate-y-0.5 cursor-pointer flex items-center gap-1 shrink-0"
                            title="Eliminar carta leída"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Borrar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </ForgeMaskedSlider>
        </div>
      </div>
    </div>
  );
};
