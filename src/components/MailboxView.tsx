import React, { useMemo, useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { ForgeMaskedSlider } from './ForgeMaskedSlider';
import {
  Check,
  CheckCheck,
  Feather,
  Gift,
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
    className={`inline-flex items-center justify-center rounded-full border-[1.5px] border-[#2A0B07] bg-gradient-to-b from-[#ef4444] via-[#b91c1c] to-[#7f1d1d] shadow-[inset_0_1px_0_rgba(255,220,220,0.45),0_2px_0_#1c0803] shrink-0 ${
      small ? 'w-4 h-4' : 'w-6 h-6'
    }`}
  >
    <span
      className={`rounded-full border border-[#fca5a5]/55 ${
        small ? 'w-2 h-2' : 'w-3.5 h-3.5'
      }`}
    />
  </span>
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

  return (
    <div className="relative w-full h-full select-none overflow-hidden text-[#2d1204]">
      {/* FONDO EXCLUSIVO DE BUZÓN MEDIEVAL DE CARTAS */}
      <img
        src="/assets/backgrounds/mailbox_postbox_bg.webp"
        alt="Buzón de Cartas de Icespear"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 1. PLACA SUPERIOR DEL TEJADO DEL BUZÓN */}
      <div className="absolute top-[5.4%] h-[7.6%] left-[18%] right-[18%] z-20 flex flex-col items-center justify-center overflow-hidden">
        <h1 className="font-serif font-black text-[16px] sm:text-[18px] text-[#FEF3C7] tracking-wide leading-tight text-center truncate [text-shadow:0_2px_0_#140702]">
          Buzón de Cartas
        </h1>
        <span className="text-[8.5px] font-mono uppercase tracking-[0.18em] text-[#fde68a]/85 leading-none mt-0.5">
          Correo Real de Icespear
        </span>
      </div>

      {/* 2. INTERIOR DEL CASILLERO DE MADERA DEL BUZÓN (con pestañas tipo etiqueta de casillero + sobres reales) */}
      <div className="absolute top-[19.4%] bottom-[10.8%] left-[12.2%] right-[12.2%] z-10 flex flex-col overflow-hidden">
        {/* Barra superior de etiquetas de casillero + sello "Abrir Todo" */}
        <div className="relative z-20 flex items-center justify-between gap-1 pl-1.5 pr-2.5 pt-1 pb-2 border-b-2 border-[#2a1207]/80 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            {(
              [
                { key: 'all' as const, label: 'Todas', count: mailItems.length },
                { key: 'pending' as const, label: 'Sin abrir', count: unclaimedCount },
                { key: 'social' as const, label: 'Social', count: socialCount },
              ]
            ).map(({ key, label, count }) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  data-mailbox-tab={key}
                  aria-pressed={active}
                  onClick={() => {
                    sound.playSFX('click');
                    setFilter(key);
                  }}
                  className={`relative h-[28px] px-2 rounded-t-[7px] rounded-b-[3px] border-[1.5px] font-serif text-[9.5px] flex items-center gap-1 cursor-pointer transition-all active:translate-y-[1px] whitespace-nowrap ${
                    active
                      ? 'bg-[#FDF5E2] border-[#2A1407] text-[#240F04] font-black shadow-[inset_0_2px_0_#FFFFFF,0_2px_0_#140702]'
                      : 'bg-[#3B1C0E]/90 border-[#1E0C04] text-[#FDE68A] font-bold hover:bg-[#4e2512]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`px-1 py-[0.5px] rounded text-[8px] font-mono font-black ${
                      active
                        ? 'bg-[#b91c1c] text-white'
                        : 'bg-[#241007] text-[#fde68a]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-mailbox-claim-all="true"
            onClick={handleClaimAll}
            disabled={unclaimedCount === 0}
            className={`h-[28px] px-2 rounded-full border-[1.5px] font-serif font-black text-[9px] flex items-center gap-1 shrink-0 transition-all active:translate-y-[1px] ${
              unclaimedCount > 0
                ? 'bg-gradient-to-b from-[#dc2626] to-[#991b1b] border-[#2A0B07] text-[#FEF3C7] shadow-[inset_0_1px_0_rgba(255,220,220,0.4),0_2px_0_#140702] hover:brightness-110 cursor-pointer'
                : 'bg-[#36190A]/80 border-[#1B0A03] text-[#a88d70] opacity-60 cursor-not-allowed'
            }`}
            title="Abrir y recoger todas las cartas pendientes"
          >
            <CheckCheck className="w-3 h-3 shrink-0" />
            <span>Abrir Todo</span>
          </button>
        </div>

        {/* Lista de sobres enmascarada dentro del casillero de madera */}
        <div
          className="relative z-10 flex-1 min-h-0 w-full overflow-hidden"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 12px), transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0px, black 8px, black calc(100% - 12px), transparent 100%)',
          }}
        >
          <ForgeMaskedSlider className="w-full h-full" contentClassName="px-1.5 py-2 space-y-2.5">
            {visibleItems.length === 0 ? (
              <div className="relative text-center py-10 px-4 rounded-[12px] bg-[#FDF5E2] border-2 border-[#2A1407] shadow-[0_4px_0_#160702] space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#b91c1c]/15 border-2 border-[#b91c1c]/40 flex items-center justify-center mx-auto">
                  <MailOpen className="w-6 h-6 text-[#991b1b]" />
                </div>
                <p className="font-serif font-black text-[13px] text-[#2d1204]">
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
                        ? 'bg-[#FDF5E2] shadow-[0_4px_0_#160702,0_6px_12px_rgba(0,0,0,0.35)] hover:-translate-y-0.5'
                        : 'bg-[#E5D3B3]/92 opacity-90 shadow-[0_2px_0_#160702]'
                    }`}
                  >
                    {/* Solapa triangular superior de sobre postal */}
                    {isUnread && (
                      <svg
                        viewBox="0 0 300 28"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="w-full h-[22px] block pointer-events-none select-none"
                      >
                        <polygon points="0,0 300,0 150,26" fill="#F2E2BF" />
                        <polyline
                          points="0,0 150,25 300,0"
                          fill="none"
                          stroke="#B88E56"
                          strokeWidth="2"
                        />
                      </svg>
                    )}

                    {/* Sello de lacre rojo centrado sobre la punta de la solapa */}
                    {isUnread && (
                      <div className="absolute top-[11px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                        <WaxSealStamp small />
                      </div>
                    )}

                    {/* Sello postal (estampilla) en esquina superior derecha */}
                    <div
                      aria-hidden="true"
                      className={`absolute ${
                        isUnread ? 'top-2' : 'top-2'
                      } right-2 z-10 w-7 h-8 rounded-[3px] border border-dashed flex flex-col items-center justify-center ${
                        isSocial
                          ? 'border-[#1d4ed8]/60 bg-[#dbeafe]/75 text-[#1e40af]'
                          : hasRewards
                          ? 'border-[#b45309]/60 bg-[#fef3c7]/80 text-[#92400e]'
                          : 'border-[#991b1b]/55 bg-[#fee2e2]/75 text-[#991b1b]'
                      }`}
                    >
                      {isSocial ? (
                        <Users className="w-3.5 h-3.5" />
                      ) : hasRewards ? (
                        <Gift className="w-3.5 h-3.5" />
                      ) : (
                        <ScrollText className="w-3.5 h-3.5" />
                      )}
                      <span className="text-[6px] font-mono font-black uppercase leading-none mt-0.5">
                        POST
                      </span>
                    </div>

                    {/* Contenido de la carta */}
                    <div className={`relative z-10 px-3 ${isUnread ? 'pt-3 pb-2.5' : 'py-2.5'} space-y-1.5`}>
                      {/* Remitente + fecha */}
                      <div className="flex items-center gap-1.5 pr-9 text-[9px] font-mono text-[#7a4b25]">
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
                      <h4 className="font-serif font-black text-[12px] text-[#2d1204] leading-snug pr-8">
                        {mail.title}
                      </h4>

                      {/* Cuerpo */}
                      <p
                        className={`text-[10px] text-[#5a3114] leading-snug ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {mail.body}
                      </p>

                      {/* Pie de sobre: recompensas + acción */}
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-[#C89F68]">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          {mail.rewardGold ? (
                            <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-black text-[#8c4b07] bg-[#fef3c7] border border-[#d99b38]/70 px-1.5 py-0.5 rounded">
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
                            <span className="inline-flex items-center gap-1 text-[9.5px] font-mono font-black text-[#1d4ed8] bg-[#dbeafe] border border-[#60a5fa]/70 px-1.5 py-0.5 rounded">
                              💎 +{mail.rewardCrystals.toLocaleString()}
                            </span>
                          ) : null}
                          {!hasRewards && (
                            <span className="inline-flex items-center gap-1 text-[8.5px] font-serif italic text-[#7a4b25]">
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
                            className="h-[25px] px-2.5 rounded-full border-[1.5px] border-[#103824] mat-emerald text-white font-serif font-black text-[9px] shadow-[0_2px_0_#103824] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center gap-1 shrink-0"
                          >
                            <Check className="w-3 h-3" />
                            <span>{hasRewards ? 'Abrir y Reclamar' : 'Marcar leída'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('click');
                              deleteMailItem(mail.id);
                            }}
                            className="h-[24px] px-2 rounded-full border border-[#8E6232]/70 bg-[#FDF5E2]/80 text-[#6e3e1b] hover:bg-[#b91c1c] hover:text-white hover:border-[#2A0B07] transition-colors cursor-pointer flex items-center gap-1 text-[8.5px] font-serif font-bold shrink-0"
                            title="Descartar carta"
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

      {/* 3. CONTADOR EN LA REPISA INFERIOR DE MADERA ENTRE EL LACRE Y LA PLUMA */}
      <div className="absolute bottom-[1.8%] h-[5.2%] left-[24%] right-[24%] z-20 flex items-center justify-center pointer-events-none">
        <span className="text-[9.5px] font-mono font-bold text-[#FEF3C7]/90 [text-shadow:0_1px_0_#140702] truncate">
          {mailItems.length} cartas · {unclaimedCount} sin abrir
        </span>
      </div>
    </div>
  );
};
