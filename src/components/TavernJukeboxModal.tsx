import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ClipboardPaste,
  Disc3,
  FileMusic,
  Music,
  Pause,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameHeader } from './GameHeader';
import { sound } from '../services/soundService';
import {
  INSTRUMENT_META,
  MAX_CUSTOM_SHEETS,
  MAX_MML_CHARS,
  MML_TEMPLATE_SNIPPETS,
  PRESET_JUKEBOX_TRACKS,
  parseMml,
  tavernJukebox,
  type CustomSheetMusic,
  type JukeboxInstrument,
  type JukeboxTrack,
  type TavernJukeboxSnapshot,
} from '../services/tavernJukeboxService';

interface TavernJukeboxModalProps {
  onClose: () => void;
  onAssignedFeedback?: (message: string) => void;
}

type JukeboxTab = 'presets' | 'sheets';

const INSTRUMENTS: JukeboxInstrument[] = ['lute', 'lyre', 'piano', 'flute'];

function formatDuration(sec: number): string {
  const rounded = Math.max(1, Math.round(sec));
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
}

export const TavernJukeboxModal: React.FC<TavernJukeboxModalProps> = ({
  onClose,
  onAssignedFeedback,
}) => {
  const [scale, setScale] = useState(1);
  const [snap, setSnap] = useState<TavernJukeboxSnapshot>(() => tavernJukebox.getSnapshot());
  const [activeTab, setActiveTab] = useState<JukeboxTab>('presets');
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const [isDraftPreviewing, setIsDraftPreviewing] = useState(false);

  // Editor state for "Mis Partituras"
  const [selectedSheetId, setSelectedSheetId] = useState<string | null>(
    () => tavernJukebox.getSnapshot().customSheets[0]?.id ?? null
  );
  const [draftTitle, setDraftTitle] = useState<string>(
    () => tavernJukebox.getSnapshot().customSheets[0]?.title ?? 'Nueva Partitura'
  );
  const [draftInstrument, setDraftInstrument] = useState<JukeboxInstrument>(
    () => tavernJukebox.getSnapshot().customSheets[0]?.instrument ?? 'lute'
  );
  const [draftMml, setDraftMml] = useState<string>(
    () =>
      tavernJukebox.getSnapshot().customSheets[0]?.mml ?? MML_TEMPLATE_SNIPPETS[0].mml
  );
  const [editorHint, setEditorHint] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const hintTimerRef = useRef<number | null>(null);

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
    const unsub = tavernJukebox.subscribe((next) => {
      setSnap(next);
      if (!next.isPreviewing) {
        setPreviewTrackId(null);
        setIsDraftPreviewing(false);
      }
    });
    return () => {
      unsub();
      if (hintTimerRef.current) {
        window.clearTimeout(hintTimerRef.current);
      }
      tavernJukebox.stopPreview(true);
    };
  }, []);

  const showEditorHint = (msg: string) => {
    setEditorHint(msg);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => {
      setEditorHint(null);
    }, 2800);
  };

  const assignedTrack = useMemo(
    () => tavernJukebox.getTrackById(snap.assignedTrackId),
    [snap.assignedTrackId, snap.customSheets]
  );

  const presetMetaMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const track of PRESET_JUKEBOX_TRACKS) {
      if (track.kind === 'preset_mml' && track.mml) {
        const res = parseMml(track.mml);
        const inst = INSTRUMENT_META[track.instrument ?? 'lute'].shortLabel;
        map.set(
          track.id,
          res.valid
            ? `${inst} · ${res.channelCount} voces · ${res.bpm} BPM · ${formatDuration(res.totalDurationSec)}`
            : track.subtitle
        );
      } else {
        map.set(track.id, track.subtitle);
      }
    }
    return map;
  }, []);

  const parsedDraft = useMemo(() => parseMml(draftMml), [draftMml]);

  const loadSheetIntoEditor = (sheet: CustomSheetMusic) => {
    tavernJukebox.stopPreview(true);
    setSelectedSheetId(sheet.id);
    setDraftTitle(sheet.title);
    setDraftInstrument(sheet.instrument);
    setDraftMml(sheet.mml);
    setShowTemplates(false);
  };

  const handleCreateNewSheet = () => {
    sound.playSFX('click');
    tavernJukebox.stopPreview(true);
    setSelectedSheetId(null);
    setDraftTitle(`Partitura ${snap.customSheets.length + 1}`);
    setDraftInstrument('lute');
    setDraftMml('');
    setShowTemplates(false);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  };

  const handleClose = () => {
    sound.playSFX('click');
    tavernJukebox.stopPreview(true);
    onClose();
  };

  const handlePreviewTrack = (track: JukeboxTrack) => {
    sound.playSFX('click');
    if (snap.isPreviewing && previewTrackId === track.id) {
      tavernJukebox.stopPreview(true);
      setPreviewTrackId(null);
      setIsDraftPreviewing(false);
    } else {
      setIsDraftPreviewing(false);
      setPreviewTrackId(track.id);
      tavernJukebox.previewTrack(track);
    }
  };

  const handleAssignTrack = (track: JukeboxTrack) => {
    sound.playSFX('coin');
    setPreviewTrackId(null);
    setIsDraftPreviewing(false);
    tavernJukebox.assignTrack(track.id);
    const msg =
      track.kind === 'none'
        ? 'Taberna silenciada: no sonará música ambiental.'
        : `Música asignada: "${track.title}" sonará en la taberna.`;
    onAssignedFeedback?.(msg);
  };

  const handlePasteCode = async () => {
    sound.playSFX('click');
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setDraftMml(text.trim().slice(0, MAX_MML_CHARS));
          showEditorHint('Código MML pegado desde el portapapeles.');
          return;
        }
      }
    } catch {
      // Bloqueado en iframe sin permiso de portapapeles: enfocar textarea
    }
    textareaRef.current?.focus();
    showEditorHint('Pulsa Ctrl+V (o mantener pulsado) en el recuadro para pegar.');
  };

  const handlePreviewDraft = () => {
    sound.playSFX('click');
    if (snap.isPreviewing && isDraftPreviewing) {
      tavernJukebox.stopPreview(true);
      setIsDraftPreviewing(false);
      return;
    }
    if (!parsedDraft.valid) {
      sound.playSFX('hurt');
      showEditorHint(parsedDraft.error || 'Revisa la sintaxis MML antes de probar.');
      return;
    }
    setPreviewTrackId(null);
    setIsDraftPreviewing(true);
    tavernJukebox.previewDraftMml(draftTitle, draftMml, draftInstrument);
  };

  const handleSaveDraft = (andAssign: boolean): CustomSheetMusic | null => {
    if (!parsedDraft.valid) {
      sound.playSFX('hurt');
      showEditorHint(parsedDraft.error || 'Código MML inválido.');
      return null;
    }
    const saved = tavernJukebox.saveCustomSheet({
      id: selectedSheetId ?? undefined,
      title: draftTitle,
      instrument: draftInstrument,
      mml: draftMml,
    });
    setSelectedSheetId(saved.id);
    setDraftTitle(saved.title);

    if (andAssign) {
      sound.playSFX('powerup');
      setPreviewTrackId(null);
      setIsDraftPreviewing(false);
      tavernJukebox.assignTrack(saved.id);
      onAssignedFeedback?.(`Partitura "${saved.title}" guardada y asignada a la taberna.`);
    } else {
      sound.playSFX('coin');
      showEditorHint(`Partitura "${saved.title}" guardada.`);
    }
    return saved;
  };

  const handleDeleteSheet = (sheet: CustomSheetMusic) => {
    sound.playSFX('click');
    tavernJukebox.deleteCustomSheet(sheet.id);
    const remaining = tavernJukebox.getSnapshot().customSheets;
    if (selectedSheetId === sheet.id) {
      if (remaining.length > 0) {
        loadSheetIntoEditor(remaining[0]);
      } else {
        setSelectedSheetId(null);
        setDraftTitle('Nueva Partitura');
        setDraftMml('');
      }
    }
    showEditorHint(`"${sheet.title}" eliminada.`);
  };

  const globalMuted = sound.getIsMuted();
  const isSilenceAssigned = snap.assignedTrackId === 'none';

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Jukebox de la Taberna"
      style={{
        width: 407,
        height: 792,
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
      }}
      className="relative flex flex-col bg-[#1c0803] shadow-2xl overflow-hidden shrink-0 select-none"
    >
      <GameHeader onBack={handleClose} />

      {/* Fondo de pergamino y madera estilo 7DS */}
      <div
        className="relative flex-1 min-h-0 flex flex-col overflow-hidden text-[#2B1003]"
        style={{
          background:
            'radial-gradient(ellipse 95% 80% at 50% 35%, #F7EAD0 0%, #EAD6B2 58%, #D6BC92 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-[6px] border border-[#9E7748]/35 z-0"
        />

        {/* Cabecera del Jukebox */}
        <div className="relative z-10 shrink-0 px-4 pt-3 pb-2 flex items-center justify-between border-b border-[#8C5B2E]/25">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[9px] border-2 border-[#2A1407] mat-wood-oak bg-[#5C2D0C] text-[#FDE68A] shadow-[inset_0_1.5px_0_rgba(253,230,138,0.28),0_2px_0_#160702] flex items-center justify-center shrink-0">
              <Disc3
                className={`w-5 h-5 ${
                  snap.isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '5s' }}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif font-black text-[17px] leading-tight text-[#2B1508] truncate">
                Jukebox de la Taberna
              </h2>
              <p className="text-[11px] font-bold text-[#6E492A] truncate">
                {snap.isPreviewing
                  ? `Vista previa · ${snap.activePlayingTitle ?? ''}`
                  : isSilenceAssigned
                  ? 'Asignada · Sin música'
                  : `Asignada · ${assignedTrack?.title ?? 'Taberna del Jabalí'}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar Jukebox"
            className="w-8 h-8 rounded-[8px] mat-crimson bg-[#B93829] hover:bg-[#D14332] border-2 border-[#2A0B07] text-white shadow-[0_2px_0_#2A0B07] flex items-center justify-center shrink-0 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <X className="w-4 h-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Barra de reproducción activa y volumen */}
        <div className="relative z-10 shrink-0 mx-3.5 mt-2.5 px-3 py-2 rounded-[10px] border-2 border-[#2A1407] bg-[#FFFAF0]/90 shadow-[inset_0_1px_0_#FFFFFF,0_2px_0_rgba(42,20,7,0.3)] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C5B2E]">
                {snap.isPreviewing ? 'Escuchando muestra' : 'Música de la taberna'}
              </div>
              <div className="font-serif font-black text-[13px] text-[#240F04] truncate">
                {snap.isPreviewing
                  ? snap.activePlayingTitle
                  : assignedTrack?.title ?? 'Sin asignar'}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {snap.isPreviewing ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    tavernJukebox.stopPreview(true);
                  }}
                  className="h-8 px-2.5 rounded-[7px] border-2 border-[#2A0B07] mat-crimson bg-[#B93829] text-white font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Detener</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSilenceAssigned || globalMuted}
                  onClick={() => {
                    sound.playSFX('click');
                    tavernJukebox.toggleTavernPlayback();
                  }}
                  className="h-8 px-2.5 rounded-[7px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-105 disabled:opacity-45 text-[#240F04] font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap shrink-0"
                >
                  {snap.isPlaying ? (
                    <>
                      <Pause className="w-3 h-3 fill-current" />
                      <span>Pausar</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>Sonar</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                tavernJukebox.setVolume(snap.volume > 0 ? 0 : 0.7);
              }}
              aria-label={snap.volume === 0 ? 'Subir volumen' : 'Bajar volumen a cero'}
              className="w-7 h-7 rounded-[6px] border border-[#8C5B2E]/50 bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#3B1805] flex items-center justify-center cursor-pointer shrink-0"
            >
              {snap.volume === 0 || globalMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(snap.volume * 100)}
              onChange={(e) => tavernJukebox.setVolume(Number(e.target.value) / 100)}
              aria-label="Volumen de música de taberna"
              className="flex-1 accent-[#B45309] cursor-pointer h-1.5"
            />
            <span className="w-9 text-right text-[11px] font-black tabular-nums text-[#5C3A1E]">
              {Math.round(snap.volume * 100)}%
            </span>
          </div>

          {globalMuted && (
            <p className="text-[10.5px] font-bold text-[#B93829]">
              El audio general está silenciado; actívalo para escuchar la música.
            </p>
          )}
        </div>

        {/* Selector de pestañas (Repertorio / Mis Partituras) */}
        <div className="relative z-10 shrink-0 mx-3.5 mt-2.5 p-1 rounded-[9px] border-2 border-[#2A1407] bg-[#3E1D0B] flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveTab('presets');
            }}
            className={`flex-1 h-8 rounded-[6px] font-serif font-black text-[11.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'presets'
                ? 'bg-[#E5A93B] text-[#240F04] shadow-[inset_0_1px_0_#FEF08A]'
                : 'text-[#FDE68A]/85 hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span>Repertorio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setActiveTab('sheets');
            }}
            className={`flex-1 h-8 rounded-[6px] font-serif font-black text-[11.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'sheets'
                ? 'bg-[#E5A93B] text-[#240F04] shadow-[inset_0_1px_0_#FEF08A]'
                : 'text-[#FDE68A]/85 hover:text-white'
            }`}
          >
            <FileMusic className="w-3.5 h-3.5 shrink-0" />
            <span>Mis Partituras ({snap.customSheets.length})</span>
          </button>
        </div>

        {/* Contenido principal con scroll */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3.5 py-2.5 space-y-2">
          {activeTab === 'presets' ? (
            <>
              {/* Pistas incluidas */}
              {PRESET_JUKEBOX_TRACKS.map((track) => {
                const isAssigned = snap.assignedTrackId === track.id;
                const isThisPreviewing = snap.isPreviewing && previewTrackId === track.id;
                const metaText = presetMetaMap.get(track.id) ?? track.subtitle;

                return (
                  <div
                    key={track.id}
                    className={`rounded-[10px] border-2 px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                      isAssigned
                        ? 'border-[#103824] bg-[#ECFDF5]/90 shadow-[0_2px_0_rgba(16,56,36,0.25)]'
                        : 'border-[#2A1407] bg-[#FFFAF0]/90 shadow-[0_2px_0_rgba(42,20,7,0.2)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-serif font-black text-[13px] text-[#240F04] truncate">
                        {track.title}
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#6E492A] truncate">
                        {metaText}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePreviewTrack(track)}
                        aria-label={isThisPreviewing ? `Detener ${track.title}` : `Probar ${track.title}`}
                        title={isThisPreviewing ? 'Detener vista previa' : 'Probar canción'}
                        className={`w-8 h-8 rounded-[7px] border-2 flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform shrink-0 ${
                          isThisPreviewing
                            ? 'border-[#2A0B07] bg-[#B93829] text-white'
                            : 'border-[#2A1407] bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#240F04]'
                        }`}
                      >
                        {isThisPreviewing ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAssignTrack(track)}
                        className={`h-8 px-2.5 rounded-[7px] border-2 font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 ${
                          isAssigned
                            ? 'border-[#103824] mat-emerald bg-[#1D8A5A] text-white'
                            : 'border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-105 text-[#240F04]'
                        }`}
                      >
                        {isAssigned ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                            <span>Asignada</span>
                          </>
                        ) : (
                          <span>Asignar</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Partituras personalizadas guardadas (acceso rápido en repertorio) */}
              {snap.customSheets.length > 0 && (
                <div className="pt-1.5">
                  <div className="text-[10.5px] font-serif font-black uppercase tracking-wider text-[#5C3A1E] px-1 mb-1.5">
                    Partituras guardadas
                  </div>
                  <div className="space-y-2">
                    {snap.customSheets.map((sheet) => {
                      const trackObj: JukeboxTrack = {
                        id: sheet.id,
                        kind: 'custom_mml',
                        title: sheet.title,
                        subtitle: `${INSTRUMENT_META[sheet.instrument].shortLabel} · Partitura propia`,
                        instrument: sheet.instrument,
                        mml: sheet.mml,
                      };
                      const isAssigned = snap.assignedTrackId === sheet.id;
                      const isThisPreviewing = snap.isPreviewing && previewTrackId === sheet.id;

                      return (
                        <div
                          key={sheet.id}
                          className={`rounded-[10px] border-2 px-3 py-2 flex items-center justify-between gap-2 ${
                            isAssigned
                              ? 'border-[#103824] bg-[#ECFDF5]/90'
                              : 'border-[#2A1407] bg-[#FFFAF0]/90'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-serif font-black text-[12.5px] text-[#240F04] truncate">
                              {sheet.title}
                            </div>
                            <div className="text-[10.5px] font-semibold text-[#6E492A] truncate">
                              {INSTRUMENT_META[sheet.instrument].label} · MML propia
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handlePreviewTrack(trackObj)}
                              aria-label={isThisPreviewing ? `Detener ${sheet.title}` : `Probar ${sheet.title}`}
                              className={`w-8 h-8 rounded-[7px] border-2 flex items-center justify-center cursor-pointer shrink-0 ${
                                isThisPreviewing
                                  ? 'border-[#2A0B07] bg-[#B93829] text-white'
                                  : 'border-[#2A1407] bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#240F04]'
                              }`}
                            >
                              {isThisPreviewing ? (
                                <Square className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Play className="w-3.5 h-3.5 fill-current" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleAssignTrack(trackObj)}
                              className={`h-8 px-2.5 rounded-[7px] border-2 font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                                isAssigned
                                  ? 'border-[#103824] mat-emerald bg-[#1D8A5A] text-white'
                                  : 'border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-105 text-[#240F04]'
                              }`}
                            >
                              {isAssigned ? (
                                <>
                                  <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                                  <span>Asignada</span>
                                </>
                              ) : (
                                <span>Asignar</span>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Opción de dejar la taberna en silencio */}
              <div className="pt-1">
                <div className="rounded-[10px] border-2 border-[#2A1407]/75 bg-[#E7D3B0]/80 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-serif font-black text-[12.5px] text-[#240F04]">
                      Sin música en la taberna
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#6E492A]">
                      Deja solo los efectos de ambiente
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleAssignTrack({
                        id: 'none',
                        kind: 'none',
                        title: 'Silencio',
                        subtitle: 'Sin música',
                      })
                    }
                    className={`h-8 px-2.5 rounded-[7px] border-2 font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      isSilenceAssigned
                        ? 'border-[#2A0B07] mat-crimson bg-[#B93829] text-white'
                        : 'border-[#2A1407] bg-[#FFFAF0] hover:bg-white text-[#240F04]'
                    }`}
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>{isSilenceAssigned ? 'Silenciada' : 'Silenciar'}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* ============================================================= */
            /* PESTAÑA: MIS PARTITURAS MML (ESTILO 7DS GRAND CROSS JUKEBOX)  */
            /* ============================================================= */
            <div className="space-y-2.5 pb-2">
              {/* Ranuras guardadas */}
              <div className="rounded-[10px] border-2 border-[#2A1407] bg-[#FFFAF0]/90 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif font-black text-[12px] text-[#240F04]">
                    Ranuras guardadas ({snap.customSheets.length}/{MAX_CUSTOM_SHEETS})
                  </span>
                  {snap.customSheets.length < MAX_CUSTOM_SHEETS && (
                    <button
                      type="button"
                      onClick={handleCreateNewSheet}
                      className="h-7 px-2.5 rounded-[7px] border-2 border-[#2A1407] mat-brass bg-[#E5A93B] hover:brightness-105 text-[#240F04] font-serif font-black text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
                      <span>Nueva</span>
                    </button>
                  )}
                </div>

                {snap.customSheets.length === 0 ? (
                  <p className="text-[11px] font-semibold text-[#6E492A]">
                    No tienes partituras guardadas. Escribe o pega un código MML abajo para crear la primera.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5">
                    {snap.customSheets.map((sheet) => {
                      const isEditing = selectedSheetId === sheet.id;
                      const isAssigned = snap.assignedTrackId === sheet.id;
                      return (
                        <div
                          key={sheet.id}
                          className={`rounded-[8px] border px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isEditing
                              ? 'border-[#B45309] bg-[#FEF3C7]'
                              : 'border-[#C6A274] bg-[#FDF7EB] hover:bg-[#F7EBD2]'
                          }`}
                          onClick={() => {
                            sound.playSFX('click');
                            loadSheetIntoEditor(sheet);
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-serif font-black text-[12px] text-[#240F04] truncate">
                              {sheet.title}
                            </div>
                            <div className="text-[10px] font-semibold text-[#6E492A] truncate">
                              {INSTRUMENT_META[sheet.instrument].shortLabel}
                              {isAssigned ? ' · Asignada a la taberna' : ''}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSheet(sheet);
                            }}
                            aria-label={`Eliminar ${sheet.title}`}
                            title="Eliminar partitura"
                            className="w-7 h-7 rounded-[6px] border border-[#2A0B07]/40 bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Editor de partitura MML */}
              <div className="rounded-[10px] border-2 border-[#2A1407] bg-[#FFFAF0]/95 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif font-black text-[12.5px] text-[#240F04]">
                    {selectedSheetId ? 'Editar partitura' : 'Crear partitura MML'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSFX('click');
                        setShowTemplates((v) => !v);
                      }}
                      className="h-7 px-2 rounded-[6px] border border-[#8C5B2E] bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#240F04] font-serif font-black text-[10px] cursor-pointer whitespace-nowrap"
                    >
                      Ejemplos
                    </button>
                    <button
                      type="button"
                      onClick={handlePasteCode}
                      className="h-7 px-2 rounded-[6px] border border-[#8C5B2E] bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#240F04] font-serif font-black text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <ClipboardPaste className="w-3 h-3" />
                      <span>Pegar</span>
                    </button>
                  </div>
                </div>

                {showTemplates && (
                  <div className="rounded-[8px] border border-[#C6A274] bg-[#F7EAD0] p-2 space-y-1.5">
                    <div className="text-[10px] font-bold text-[#5C3A1E]">
                      Cargar melodía de ejemplo en el editor:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MML_TEMPLATE_SNIPPETS.map((tpl) => (
                        <button
                          key={tpl.name}
                          type="button"
                          onClick={() => {
                            sound.playSFX('click');
                            setDraftTitle(tpl.name);
                            setDraftInstrument(tpl.instrument);
                            setDraftMml(tpl.mml);
                            setShowTemplates(false);
                            showEditorHint(`Ejemplo "${tpl.name}" cargado.`);
                          }}
                          className="px-2 py-1 rounded-[6px] border border-[#2A1407] bg-[#FFFAF0] hover:bg-white text-[10px] font-serif font-black text-[#240F04] cursor-pointer"
                        >
                          {tpl.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Título de partitura */}
                <div>
                  <label
                    htmlFor="mml-sheet-title"
                    className="block text-[10.5px] font-bold text-[#5C3A1E] mb-1"
                  >
                    Título de la pieza
                  </label>
                  <input
                    id="mml-sheet-title"
                    type="text"
                    maxLength={36}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Ej: Balada de Meliodas"
                    className="w-full h-8 px-2.5 rounded-[7px] border border-[#8C5B2E] bg-white text-[12px] font-bold text-[#240F04] focus:outline-none focus:border-[#B45309]"
                  />
                </div>

                {/* Selector de instrumento */}
                <div>
                  <div className="text-[10.5px] font-bold text-[#5C3A1E] mb-1">
                    Instrumento principal
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {INSTRUMENTS.map((inst) => (
                      <button
                        key={inst}
                        type="button"
                        onClick={() => {
                          sound.playSFX('click');
                          setDraftInstrument(inst);
                        }}
                        className={`h-8 rounded-[7px] border-2 font-serif font-black text-[10.5px] cursor-pointer transition-colors whitespace-nowrap ${
                          draftInstrument === inst
                            ? 'border-[#2A1407] mat-brass bg-[#E5A93B] text-[#240F04]'
                            : 'border-[#C6A274] bg-[#FDF7EB] hover:bg-[#F7EBD2] text-[#5C3A1E]'
                        }`}
                      >
                        {INSTRUMENT_META[inst].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Área de código MML */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="mml-sheet-code"
                      className="text-[10.5px] font-bold text-[#5C3A1E]"
                    >
                      Código de partitura (MML)
                    </label>
                    <span className="text-[10px] font-bold tabular-nums text-[#6E492A]">
                      {draftMml.length.toLocaleString('es-ES')} /{' '}
                      {MAX_MML_CHARS.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="mml-sheet-code"
                    value={draftMml}
                    maxLength={MAX_MML_CHARS}
                    onChange={(e) => setDraftMml(e.target.value)}
                    placeholder="7ML@T160>L8FDN57D...,<<D2&D8.&D32R32...;"
                    rows={4}
                    spellCheck={false}
                    className="w-full p-2 rounded-[7px] border border-[#8C5B2E] bg-white font-mono text-[11px] leading-snug text-[#240F04] focus:outline-none focus:border-[#B45309] resize-y"
                  />
                </div>

                {/* Validación / Estado MML en texto limpio */}
                <div
                  className={`text-[10.5px] font-bold leading-snug ${
                    parsedDraft.valid ? 'text-[#166534]' : 'text-[#B91C1C]'
                  }`}
                >
                  {parsedDraft.valid
                    ? `Válida · ${parsedDraft.noteCount} notas · ${parsedDraft.channelCount} ${
                        parsedDraft.channelCount === 1 ? 'voz' : 'voces'
                      } · ${parsedDraft.bpm} BPM · ${formatDuration(parsedDraft.totalDurationSec)}`
                    : parsedDraft.error}
                </div>

                {editorHint && (
                  <div className="rounded-[7px] border border-[#B45309]/40 bg-[#FEF3C7] px-2.5 py-1.5 text-[10.5px] font-bold text-[#78350F]">
                    {editorHint}
                  </div>
                )}

                {/* Botones de acción */}
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={handlePreviewDraft}
                    className={`h-9 rounded-[8px] border-2 font-serif font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap ${
                      snap.isPreviewing && isDraftPreviewing
                        ? 'border-[#2A0B07] mat-crimson bg-[#B93829] text-white'
                        : 'border-[#2A1407] bg-[#F3E2C3] hover:bg-[#EAD2A8] text-[#240F04]'
                    }`}
                  >
                    {snap.isPreviewing && isDraftPreviewing ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Probar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveDraft(false)}
                    className="h-9 rounded-[8px] border-2 border-[#2A1407] mat-wood-oak bg-[#5C2D0C] hover:brightness-110 text-[#FEF3C7] font-serif font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveDraft(true)}
                    className="h-9 rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] hover:brightness-110 text-white font-serif font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                    <span>Asignar</span>
                  </button>
                </div>

                {/* Ayuda de sintaxis */}
                <p className="text-[10px] leading-snug text-[#6E492A]">
                  Compatible con partituras 7DS Grand Cross y SpiritHaste (7ML@ / MML@, hasta 16
                  voces): T tempo, L duración, O octava, &lt;/&gt; subir/bajar octava, A–G (#/+/-),
                  N## nota absoluta, R silencio, V volumen y &amp; ligadura.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[85] w-full h-full bg-[#0a0402] flex items-center justify-center p-0 select-none overflow-hidden animate-fade-in">
      {content}
    </div>,
    document.body
  );
};
