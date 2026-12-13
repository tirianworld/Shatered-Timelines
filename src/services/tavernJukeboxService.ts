import { safeGetJSON, safeStorage } from '../utils/storage';
import { sound } from './soundService';

export type JukeboxInstrument = 'lute' | 'lyre' | 'piano' | 'flute';

export type JukeboxTrackKind = 'none' | 'preset_audio' | 'preset_mml' | 'custom_mml';

export interface JukeboxTrack {
  id: string;
  kind: JukeboxTrackKind;
  title: string;
  subtitle: string;
  instrument?: JukeboxInstrument;
  audioSrc?: string;
  mml?: string;
  updatedAt?: number;
}

export interface CustomSheetMusic {
  id: string;
  title: string;
  instrument: JukeboxInstrument;
  mml: string;
  updatedAt: number;
}

export interface MmlNoteEvent {
  startSec: number;
  durationSec: number;
  midi: number;
  volume: number; // 0..1
}

export interface MmlParseResult {
  valid: boolean;
  error?: string;
  channels: MmlNoteEvent[][];
  totalDurationSec: number;
  noteCount: number;
  bpm: number;
  channelCount: number;
}

const ASSIGNED_TRACK_KEY = 'cdd_tavern_jukebox_assigned_v1';
const JUKEBOX_VOLUME_KEY = 'cdd_tavern_jukebox_volume_v1';
const CUSTOM_SHEETS_KEY = 'cdd_tavern_jukebox_custom_sheets_v1';

export const MAX_CUSTOM_SHEETS = 8;
export const MAX_MML_CHARS = 100000;
export const MAX_MML_CHANNELS = 16;
export const DEFAULT_ASSIGNED_TRACK_ID = 'preset_mml_boar_hat';

export const INSTRUMENT_META: Record<
  JukeboxInstrument,
  { label: string; shortLabel: string; description: string }
> = {
  lute: {
    label: 'Laúd Medieval',
    shortLabel: 'Laúd',
    description: 'Cuerda pulsada cálida ideal para tonadas de taberna',
  },
  lyre: {
    label: 'Lira de Taberna',
    shortLabel: 'Lira',
    description: 'Arpegios brillantes y cristalinos tipo balada',
  },
  piano: {
    label: 'Piano Clásico',
    shortLabel: 'Piano',
    description: 'Teclas suaves y expresivas con cuerpo armónico',
  },
  flute: {
    label: 'Flauta del Alba',
    shortLabel: 'Flauta',
    description: 'Melodía de viento dulce y aireada',
  },
};

export const PRESET_JUKEBOX_TRACKS: readonly JukeboxTrack[] = [
  {
    id: 'preset_mml_boar_hat',
    kind: 'preset_mml',
    title: 'Taberna del Jabalí',
    subtitle: 'Tonada alegre de posada · 3 voces',
    instrument: 'lute',
    mml: 'MML@t124l8o4d4fga4gfe4cdef4d4d4fga4>c4<a4gfe4d4r4d4fga4gfe4cdef4d4d4fga4>c4<a4gfed2,t124l4o3d<a>d<a>c<g>d<a>d<a>d<a>c<g>d2d<a>d<a>c<g>d<a>d<a>f<c>c<g>d2,t124l8o4r1r1r1r1f4efg4fed4c<bab4>d4r4<f4efg4fed4c<ba2;',
  },
  {
    id: 'preset_mml_icespear_toast',
    kind: 'preset_mml',
    title: 'Brindis de Icespear',
    subtitle: 'Jiga festiva de hidromiel · 3 voces',
    instrument: 'lute',
    mml: 'MML@t132l8o4g4ab>d4<bg>c4<afg4d4g4ab>d4<bg>e4d<bg2g4ab>d4<bg>c4<afg4d4e4f#ga4f#dg4b4g2,t132l4o3gbdgcagbdgb>d<c<g>g2gbdgcagbd<c>d<d>g2,t132l8o4r2.r2.r2.r2.b4>cd<b4gd>e4c<ab4g4c4de>c4<afg4>d4<b2;',
  },
  {
    id: 'preset_mml_altillo_ballad',
    kind: 'preset_mml',
    title: 'Balada del Altillo',
    subtitle: 'Lira reposada junto al hogar · 3 voces',
    instrument: 'lyre',
    mml: 'MML@t94l4o4a>ced2c<ba2g4a2.e4a>ced2c<b16>c16<a2g4a2.,t94l8o3aea>c<eae<g>dgbdgd<f>cfacfc<e>be>e<ebe<a>ea>c<eae<g>dgbdgd<f>cfacfc<a>ea>c<a2,t94l2o4c<bgabg>c<a;',
  },
  {
    id: 'preset_mml_moonhaven_nocturne',
    kind: 'preset_mml',
    title: 'Nocturno de Moonhaven',
    subtitle: 'Melodía serena de piano · 2 voces',
    instrument: 'piano',
    mml: 'MML@t88l8o4e4g>c<b4g4a4>c<bg4e4f4age4c4d2e4g>c<b4g4a4>d<cb4g4f4edc4d4c2.,t88l8o3cgegcgegf>c<f>c<eg>c<gdafacgegcgb>d<g2cgegcgegf>c<f>c<eg>c<gf>d<g>d<cgegc2.;',
  },
  {
    id: 'preset_audio_adventure',
    kind: 'preset_audio',
    title: 'Travesía Astral',
    subtitle: 'Pista orquestal de aventura',
    audioSrc: '/assets/audio/cinematic_adventure.mp3',
  },
  {
    id: 'preset_audio_astral',
    kind: 'preset_audio',
    title: 'Filos del Portal',
    subtitle: 'Tema principal instrumental',
    audioSrc: '/assets/audio/blades_of_the_astral_gate.mp3',
  },
  {
    id: 'preset_audio_ignivrax',
    kind: 'preset_audio',
    title: 'Ecos de Ignivrax',
    subtitle: 'Pista épica de combate',
    audioSrc: '/assets/audio/ignivrax_boss_theme.mp3',
  },
];

export const MML_TEMPLATE_SNIPPETS: readonly {
  name: string;
  instrument: JukeboxInstrument;
  mml: string;
}[] = [
  {
    name: 'Marcha del Aventurero',
    instrument: 'lute',
    mml: 'MML@t126l8o4cdefg4e4f4d4e4c4cdefg4>c4<b4g4a2g4e4f4d4e4c4d4g4c2,t126l4o3cgfgegcgcefafdgfc2;',
  },
  {
    name: 'Canción de Cuna Élfica',
    instrument: 'flute',
    mml: 'MML@t90l4o4e.f8g2a.g8f2d.e8f2g.f8e2e.g8>c2<b.a8g2f.e8d2c1,t90l2o3cgdafgce<a4>e4<g4>d4c1;',
  },
  {
    name: 'Danza de la Jarra Llena',
    instrument: 'piano',
    mml: 'MML@t138l8o4d4f#aa4f#d>d4<baf#4d4g4bba4f#de4f#ge2d4f#aa4f#d>d4<baf#4d4e4f#ga4c#4d2.,t138l4o3d<a>d<a>gda<a>d<a>d<a><a>e<a2;',
  },
];

const DEFAULT_CUSTOM_SHEETS: CustomSheetMusic[] = [
  {
    id: 'custom_1',
    title: 'Tonada del Viajero',
    instrument: 'lute',
    mml: MML_TEMPLATE_SNIPPETS[0].mml,
    updatedAt: 1700000000000,
  },
];

// ============================================================================
// PARSER & VALIDADOR MML COMPATIBLE CON 7DS GRAND CROSS / ARCHAGE / MABINOGI
// ============================================================================

const NOTE_BASE_SEMITONE: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

interface RawBeatNote {
  startBeat: number;
  durationBeats: number;
  midi: number;
  volume: number;
}

interface TempoChange {
  beat: number;
  bpm: number;
}

function readDigits(src: string, startIdx: number): { value: number | null; nextIdx: number } {
  let i = startIdx;
  while (i < src.length && src[i] >= '0' && src[i] <= '9') {
    i += 1;
  }
  if (i === startIdx) return { value: null, nextIdx: startIdx };
  const parsed = parseInt(src.slice(startIdx, i), 10);
  return { value: Number.isFinite(parsed) ? parsed : null, nextIdx: i };
}

function readDots(src: string, startIdx: number): { multiplier: number; nextIdx: number } {
  let i = startIdx;
  let multiplier = 1;
  let add = 0.5;
  while (i < src.length && src[i] === '.') {
    multiplier += add;
    add *= 0.5;
    i += 1;
  }
  return { multiplier, nextIdx: i };
}

function beatsToSeconds(beat: number, tempoMap: TempoChange[]): number {
  if (beat <= 0) return 0;
  let sec = 0;
  let prevBeat = 0;
  let curBpm = tempoMap[0]?.bpm ?? 120;

  for (let i = 0; i < tempoMap.length; i += 1) {
    const tc = tempoMap[i];
    if (tc.beat <= prevBeat) {
      curBpm = tc.bpm;
      continue;
    }
    if (tc.beat >= beat) {
      break;
    }
    sec += ((tc.beat - prevBeat) * 60) / curBpm;
    prevBeat = tc.beat;
    curBpm = tc.bpm;
  }

  sec += ((beat - prevBeat) * 60) / curBpm;
  return sec;
}

export function parseMml(rawInput: string): MmlParseResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Pega o escribe un código MML (por ejemplo: 7ML@t120l4o4cdefgab>c;).',
      channels: [],
      totalDurationSec: 0,
      noteCount: 0,
      bpm: 120,
      channelCount: 0,
    };
  }

  if (trimmed.length > MAX_MML_CHARS) {
    return {
      valid: false,
      error: `La partitura supera el límite de ${MAX_MML_CHARS.toLocaleString('es-ES')} caracteres.`,
      channels: [],
      totalDurationSec: 0,
      noteCount: 0,
      bpm: 120,
      channelCount: 0,
    };
  }

  let body = trimmed.replace(/\s+/g, '');
  const prefixMatch = body.match(/(?:7ml|mml|7ds)@/i);
  if (prefixMatch && prefixMatch.index !== undefined) {
    body = body.slice(prefixMatch.index + prefixMatch[0].length);
  }
  if (body.endsWith(';')) {
    body = body.slice(0, -1);
  }

  const rawChannels = body.split(',').slice(0, MAX_MML_CHANNELS);
  const parsedBeatChannels: RawBeatNote[][] = [];
  const allTempoMaps: TempoChange[][] = [];
  let maxObservedVolume = 15;

  for (let chIdx = 0; chIdx < rawChannels.length; chIdx += 1) {
    const chStr = rawChannels[chIdx].toLowerCase();
    const notes: RawBeatNote[] = [];
    const tempos: TempoChange[] = [];

    // En 7ML@ / Mabinogi / 3MLE las octavas pueden bajar o subir temporalmente con <<< / >>>
    // sin quedar recortadas en los extremos; el recorte MIDI se aplica solo al sonar la nota.
    let octave = 4;
    let defaultLength = 4;
    let defaultDots = 1;
    let volume = 10; // 0..15 (o 0..127 si el código usa escala MIDI)
    let curBeat = 0;

    let pendingTie: { startBeat: number; endBeat: number; midi: number; volume: number } | null =
      null;

    const flushTie = () => {
      if (pendingTie) {
        notes.push({
          startBeat: pendingTie.startBeat,
          durationBeats: Math.max(0.03, pendingTie.endBeat - pendingTie.startBeat),
          midi: pendingTie.midi,
          volume: pendingTie.volume,
        });
        pendingTie = null;
      }
    };

    let i = 0;
    while (i < chStr.length) {
      const ch = chStr[i];

      if (ch === 't') {
        flushTie();
        const { value, nextIdx } = readDigits(chStr, i + 1);
        if (value === null) {
          return {
            valid: false,
            error: `Canal ${chIdx + 1}: falta el número de tempo tras "T" (ej: T120).`,
            channels: [],
            totalDurationSec: 0,
            noteCount: 0,
            bpm: 120,
            channelCount: 0,
          };
        }
        const bpm = Math.max(32, Math.min(255, value));
        tempos.push({ beat: curBeat, bpm });
        i = nextIdx;
        continue;
      }

      if (ch === 'o') {
        const { value, nextIdx } = readDigits(chStr, i + 1);
        if (value === null) {
          return {
            valid: false,
            error: `Canal ${chIdx + 1}: falta la octava tras "O" (0–8).`,
            channels: [],
            totalDurationSec: 0,
            noteCount: 0,
            bpm: 120,
            channelCount: 0,
          };
        }
        octave = Math.max(-1, Math.min(9, value));
        i = nextIdx;
        continue;
      }

      if (ch === '>') {
        octave += 1;
        i += 1;
        continue;
      }

      if (ch === '<') {
        octave -= 1;
        i += 1;
        continue;
      }

      if (ch === 'l') {
        const { value, nextIdx } = readDigits(chStr, i + 1);
        if (value === null || value <= 0) {
          return {
            valid: false,
            error: `Canal ${chIdx + 1}: duración inválida tras "L" (ej: L4, L8, L16).`,
            channels: [],
            totalDurationSec: 0,
            noteCount: 0,
            bpm: 120,
            channelCount: 0,
          };
        }
        defaultLength = Math.max(1, Math.min(64, value));
        const dots = readDots(chStr, nextIdx);
        defaultDots = dots.multiplier;
        i = dots.nextIdx;
        continue;
      }

      if (ch === 'v') {
        const { value, nextIdx } = readDigits(chStr, i + 1);
        if (value !== null) {
          volume = Math.max(0, Math.min(127, value));
          if (volume > 15) maxObservedVolume = Math.max(maxObservedVolume, volume);
          i = nextIdx;
        } else {
          i += 1;
        }
        continue;
      }

      // Comando opcional de articulación/puerta en algunos exportadores MML (Q1..Q8)
      if (ch === 'q') {
        const { nextIdx } = readDigits(chStr, i + 1);
        i = nextIdx;
        continue;
      }

      if (ch === 'r') {
        flushTie();
        const { value, nextIdx } = readDigits(chStr, i + 1);
        const dots = readDots(chStr, nextIdx);
        const len = value && value > 0 ? Math.min(64, value) : defaultLength;
        const mult = value ? dots.multiplier : dots.multiplier > 1 ? dots.multiplier : defaultDots;
        const durBeats = (4 / len) * mult;
        curBeat += durBeats;
        i = dots.nextIdx;
        continue;
      }

      if (ch === 'n') {
        const { value, nextIdx } = readDigits(chStr, i + 1);
        if (value === null) {
          return {
            valid: false,
            error: `Canal ${chIdx + 1}: falta número de nota tras "N" (ej: N57).`,
            channels: [],
            totalDurationSec: 0,
            noteCount: 0,
            bpm: 120,
            channelCount: 0,
          };
        }
        // En 7ML@ / Mabinogi / 3MLE, N0 = O0C (= MIDI 12), N48 = O4C (= MIDI 60), N57 = O4A (= MIDI 69)
        const midi = Math.max(12, Math.min(119, value + 12));
        const dots = readDots(chStr, nextIdx);
        const mult = dots.multiplier > 1 ? dots.multiplier : defaultDots;
        const durBeats = (4 / defaultLength) * mult;
        i = dots.nextIdx;

        const hasTieAfter = i < chStr.length && chStr[i] === '&';
        if (hasTieAfter) i += 1;

        if (pendingTie && pendingTie.midi === midi) {
          pendingTie.endBeat = curBeat + durBeats;
        } else {
          flushTie();
          if (hasTieAfter) {
            pendingTie = {
              startBeat: curBeat,
              endBeat: curBeat + durBeats,
              midi,
              volume,
            };
          } else {
            notes.push({
              startBeat: curBeat,
              durationBeats: durBeats,
              midi,
              volume,
            });
          }
        }
        if (!hasTieAfter && pendingTie) {
          flushTie();
        }
        curBeat += durBeats;
        continue;
      }

      if (ch in NOTE_BASE_SEMITONE) {
        let j = i + 1;
        let accidental = 0;
        if (j < chStr.length && (chStr[j] === '#' || chStr[j] === '+')) {
          accidental = 1;
          j += 1;
        } else if (j < chStr.length && chStr[j] === '-') {
          accidental = -1;
          j += 1;
        }

        const { value, nextIdx } = readDigits(chStr, j);
        const dots = readDots(chStr, nextIdx);
        const len = value && value > 0 ? Math.min(64, value) : defaultLength;
        const mult = value ? dots.multiplier : dots.multiplier > 1 ? dots.multiplier : defaultDots;
        const durBeats = (4 / len) * mult;
        const midi = Math.max(
          12,
          Math.min(119, (octave + 1) * 12 + NOTE_BASE_SEMITONE[ch] + accidental)
        );
        i = dots.nextIdx;

        const hasTieAfter = i < chStr.length && chStr[i] === '&';
        if (hasTieAfter) i += 1;

        if (pendingTie && pendingTie.midi === midi) {
          pendingTie.endBeat = curBeat + durBeats;
        } else {
          flushTie();
          if (hasTieAfter) {
            pendingTie = {
              startBeat: curBeat,
              endBeat: curBeat + durBeats,
              midi,
              volume,
            };
          } else {
            notes.push({
              startBeat: curBeat,
              durationBeats: durBeats,
              midi,
              volume,
            });
          }
        }
        if (!hasTieAfter && pendingTie) {
          flushTie();
        }
        curBeat += durBeats;
        continue;
      }

      if (ch === '&') {
        i += 1;
        continue;
      }

      // Ignorar delimitadores benignos de MML
      if (/[;[\]|_]/.test(ch)) {
        i += 1;
        continue;
      }

      return {
        valid: false,
        error: `Canal ${chIdx + 1}: símbolo no reconocido "${chStr[i]}". Usa notas A–G, N, R, T, L, O, <, >, V o &.`,
        channels: [],
        totalDurationSec: 0,
        noteCount: 0,
        bpm: 120,
        channelCount: 0,
      };
    }

    flushTie();
    allTempoMaps.push(tempos);
    if (notes.length > 0) {
      parsedBeatChannels.push(notes);
    }
  }

  if (parsedBeatChannels.length === 0) {
    return {
      valid: false,
      error: 'La partitura no contiene notas reproducibles (usa A–G, ej: 7ML@T120L4O4cdefgab>c).',
      channels: [],
      totalDurationSec: 0,
      noteCount: 0,
      bpm: 120,
      channelCount: 0,
    };
  }

  // Mapa unificado de tempo (usa el canal principal que tenga cambios de tempo)
  let unifiedTempoMap: TempoChange[] =
    allTempoMaps.find((tm) => tm.length > 0) ?? [{ beat: 0, bpm: 120 }];
  if (unifiedTempoMap[0].beat > 0) {
    unifiedTempoMap = [{ beat: 0, bpm: unifiedTempoMap[0].bpm }, ...unifiedTempoMap];
  }

  const volumeScale = maxObservedVolume > 15 ? 127 : 15;
  let totalDurationSec = 0;
  let noteCount = 0;
  const channels: MmlNoteEvent[][] = parsedBeatChannels.map((chNotes) =>
    chNotes.map((ev) => {
      const startSec = beatsToSeconds(ev.startBeat, unifiedTempoMap);
      const endSec = beatsToSeconds(ev.startBeat + ev.durationBeats, unifiedTempoMap);
      const durationSec = Math.max(0.04, endSec - startSec);
      totalDurationSec = Math.max(totalDurationSec, endSec);
      noteCount += 1;
      return {
        startSec,
        durationSec,
        midi: ev.midi,
        volume: Math.max(0.05, Math.min(1, ev.volume / volumeScale)),
      };
    })
  );

  return {
    valid: true,
    channels,
    totalDurationSec: Math.max(0.5, totalDurationSec),
    noteCount,
    bpm: unifiedTempoMap[0]?.bpm ?? 120,
    channelCount: channels.length,
  };
}

function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// CONTROLADOR DEL JUKEBOX DE TABERNA (AUDIO + SINTETIZADOR POLIFÓNICO MML)
// ============================================================================

export interface TavernJukeboxSnapshot {
  assignedTrackId: string;
  volume: number;
  customSheets: CustomSheetMusic[];
  isPlaying: boolean;
  isPreviewing: boolean;
  activePlayingTitle: string | null;
  activeMode: 'none' | 'tavern' | 'preview';
}

class TavernJukeboxService {
  private assignedTrackId: string = DEFAULT_ASSIGNED_TRACK_ID;
  private volume: number = 0.7;
  private customSheets: CustomSheetMusic[] = DEFAULT_CUSTOM_SHEETS;
  private isInTavern: boolean = false;
  private hasUserInteracted: boolean = false;

  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;

  private mmlTimerId: number | null = null;
  private mmlPlaybackActive: boolean = false;
  private activeParsedMml: MmlParseResult | null = null;
  private activeMmlInstrument: JukeboxInstrument = 'lute';
  private activeMmlLoopStartCtxTime: number = 0;
  private activeMmlLoopsCompleted: number = 0;
  private activeMmlChannelCursors: number[] = [];

  private isPreviewing: boolean = false;
  private activePlayingTitle: string | null = null;
  private listeners = new Set<(snap: TavernJukeboxSnapshot) => void>();

  constructor() {
    this.loadPersistedState();

    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        this.hasUserInteracted = true;
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
        if (this.isInTavern && !this.isPreviewing && !this.isActivelyPlaying() && !sound.getIsMuted()) {
          if (this.assignedTrackId !== 'none') {
            this.playAssignedTrack();
          }
        }
      };
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      window.addEventListener('keydown', unlockAudio, { passive: true });
    }

    sound.subscribeMute((muted) => {
      if (muted) {
        this.stopAllAudio(false);
      } else if (this.isInTavern && this.assignedTrackId !== 'none' && !this.isPreviewing) {
        this.playAssignedTrack();
      }
      this.emit();
    });
  }

  private loadPersistedState() {
    const savedAssigned = safeStorage.getItem(ASSIGNED_TRACK_KEY);
    if (savedAssigned && typeof savedAssigned === 'string') {
      this.assignedTrackId = savedAssigned;
    }

    const savedVolRaw = safeStorage.getItem(JUKEBOX_VOLUME_KEY);
    if (savedVolRaw !== null) {
      const parsedVol = Number(savedVolRaw);
      if (Number.isFinite(parsedVol)) {
        this.volume = Math.max(0, Math.min(1, parsedVol));
      }
    }

    const savedSheets = safeGetJSON<CustomSheetMusic[] | null>(CUSTOM_SHEETS_KEY, null);
    if (Array.isArray(savedSheets) && savedSheets.length > 0) {
      this.customSheets = savedSheets
        .filter((s) => s && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.mml === 'string')
        .slice(0, MAX_CUSTOM_SHEETS);
    } else if (Array.isArray(savedSheets) && savedSheets.length === 0) {
      this.customSheets = [];
    }
  }

  private persistCustomSheets() {
    safeStorage.setItem(CUSTOM_SHEETS_KEY, JSON.stringify(this.customSheets));
  }

  public subscribe(listener: (snap: TavernJukeboxSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        // ignore listener error
      }
    });
  }

  public isActivelyPlaying(): boolean {
    const audioPlaying = Boolean(this.audioEl && !this.audioEl.paused);
    return audioPlaying || this.mmlPlaybackActive;
  }

  public getSnapshot(): TavernJukeboxSnapshot {
    const isPlaying = this.isActivelyPlaying();
    return {
      assignedTrackId: this.assignedTrackId,
      volume: this.volume,
      customSheets: [...this.customSheets],
      isPlaying,
      isPreviewing: this.isPreviewing,
      activePlayingTitle: isPlaying ? this.activePlayingTitle : null,
      activeMode: this.isPreviewing ? 'preview' : isPlaying ? 'tavern' : 'none',
    };
  }

  public getAllTracks(): JukeboxTrack[] {
    const customTracks: JukeboxTrack[] = this.customSheets.map((s) => ({
      id: s.id,
      kind: 'custom_mml',
      title: s.title,
      subtitle: `${INSTRUMENT_META[s.instrument]?.shortLabel ?? 'Laúd'} · Partitura propia`,
      instrument: s.instrument,
      mml: s.mml,
      updatedAt: s.updatedAt,
    }));
    return [...PRESET_JUKEBOX_TRACKS, ...customTracks];
  }

  public getTrackById(id: string): JukeboxTrack | null {
    if (id === 'none') {
      return {
        id: 'none',
        kind: 'none',
        title: 'Silencio',
        subtitle: 'Sin música ambiental en la taberna',
      };
    }
    return this.getAllTracks().find((t) => t.id === id) ?? null;
  }

  public enterTavern() {
    this.isInTavern = true;
    this.isPreviewing = false;
    if (this.assignedTrackId !== 'none' && !sound.getIsMuted()) {
      this.playAssignedTrack();
    }
    this.emit();
  }

  public leaveTavern() {
    this.isInTavern = false;
    this.isPreviewing = false;
    this.stopAllAudio(false);
    this.emit();
  }

  public setVolume(nextVol: number) {
    this.volume = Math.max(0, Math.min(1, nextVol));
    safeStorage.setItem(JUKEBOX_VOLUME_KEY, String(this.volume));
    if (this.audioEl) {
      this.audioEl.volume = this.computeEffectiveVolume(0.5);
    }
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(
        this.computeEffectiveVolume(0.52),
        this.audioCtx.currentTime,
        0.04
      );
    }
    this.emit();
  }

  public assignTrack(trackId: string) {
    const resolved = trackId === 'none' ? 'none' : this.getTrackById(trackId)?.id ?? DEFAULT_ASSIGNED_TRACK_ID;
    this.assignedTrackId = resolved;
    safeStorage.setItem(ASSIGNED_TRACK_KEY, resolved);
    this.isPreviewing = false;

    if (resolved === 'none') {
      this.stopAllAudio(false);
    } else if (this.isInTavern && !sound.getIsMuted()) {
      this.playTrackInternal(this.getTrackById(resolved), false);
    }
    this.emit();
  }

  public toggleTavernPlayback() {
    if (this.assignedTrackId === 'none') return;
    if (this.isActivelyPlaying() && !this.isPreviewing) {
      this.stopAllAudio(false);
    } else {
      this.isPreviewing = false;
      this.playAssignedTrack();
    }
    this.emit();
  }

  public previewTrack(track: JukeboxTrack) {
    this.hasUserInteracted = true;
    if (track.kind === 'none') {
      this.stopPreview();
      return;
    }
    this.playTrackInternal(track, true);
    this.emit();
  }

  public previewDraftMml(title: string, mml: string, instrument: JukeboxInstrument): MmlParseResult {
    this.hasUserInteracted = true;
    const parsed = parseMml(mml);
    if (!parsed.valid) return parsed;
    this.stopAllAudio(false);
    this.isPreviewing = true;
    this.activePlayingTitle = title.trim() || 'Vista previa MML';
    this.startParsedMmlPlayback(parsed, instrument);
    this.emit();
    return parsed;
  }

  public stopPreview(resumeTavernAssigned: boolean = true) {
    if (!this.isPreviewing) return;
    this.isPreviewing = false;
    this.stopAllAudio(false);
    if (resumeTavernAssigned && this.isInTavern && this.assignedTrackId !== 'none' && !sound.getIsMuted()) {
      this.playAssignedTrack();
    }
    this.emit();
  }

  public saveCustomSheet(sheet: Omit<CustomSheetMusic, 'id' | 'updatedAt'> & { id?: string }): CustomSheetMusic {
    const now = Date.now();
    const existingIdx = sheet.id
      ? this.customSheets.findIndex((s) => s.id === sheet.id)
      : -1;

    if (existingIdx >= 0) {
      const updated: CustomSheetMusic = {
        id: this.customSheets[existingIdx].id,
        title: sheet.title.trim() || `Partitura ${existingIdx + 1}`,
        instrument: sheet.instrument,
        mml: sheet.mml.trim(),
        updatedAt: now,
      };
      this.customSheets = this.customSheets.map((s, idx) => (idx === existingIdx ? updated : s));
      this.persistCustomSheets();
      if (this.assignedTrackId === updated.id && this.isInTavern && !this.isPreviewing && !sound.getIsMuted()) {
        this.playAssignedTrack();
      }
      this.emit();
      return updated;
    }

    const usedIds = new Set(this.customSheets.map((s) => s.id));
    let nextNum = 1;
    while (usedIds.has(`custom_${nextNum}`)) nextNum += 1;
    const created: CustomSheetMusic = {
      id: sheet.id || `custom_${nextNum}`,
      title: sheet.title.trim() || `Partitura ${this.customSheets.length + 1}`,
      instrument: sheet.instrument,
      mml: sheet.mml.trim(),
      updatedAt: now,
    };

    if (this.customSheets.length < MAX_CUSTOM_SHEETS) {
      this.customSheets = [...this.customSheets, created];
    } else {
      this.customSheets = [...this.customSheets.slice(0, MAX_CUSTOM_SHEETS - 1), created];
    }
    this.persistCustomSheets();
    this.emit();
    return created;
  }

  public deleteCustomSheet(sheetId: string) {
    this.customSheets = this.customSheets.filter((s) => s.id !== sheetId);
    this.persistCustomSheets();
    if (this.assignedTrackId === sheetId) {
      this.assignTrack(DEFAULT_ASSIGNED_TRACK_ID);
    } else {
      this.emit();
    }
  }

  private computeEffectiveVolume(scale: number): number {
    if (sound.getIsMuted()) return 0;
    return Math.max(0, Math.min(1, this.volume * scale));
  }

  private ensureAudioGraph(): { ctx: AudioContext; gain: GainNode } | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.audioCtx) {
        const Ctx =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (!this.masterGain) {
        const compressor = this.audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, this.audioCtx.currentTime);
        compressor.knee.setValueAtTime(18, this.audioCtx.currentTime);
        compressor.ratio.setValueAtTime(4, this.audioCtx.currentTime);
        compressor.attack.setValueAtTime(0.005, this.audioCtx.currentTime);
        compressor.release.setValueAtTime(0.15, this.audioCtx.currentTime);

        const gain = this.audioCtx.createGain();
        gain.gain.setValueAtTime(this.computeEffectiveVolume(0.52), this.audioCtx.currentTime);
        gain.connect(compressor);
        compressor.connect(this.audioCtx.destination);
        this.masterGain = gain;
      }
      return { ctx: this.audioCtx, gain: this.masterGain };
    } catch {
      return null;
    }
  }

  private playAssignedTrack() {
    const track = this.getTrackById(this.assignedTrackId);
    if (!track || track.kind === 'none') {
      this.stopAllAudio(false);
      return;
    }
    this.playTrackInternal(track, false);
  }

  private playTrackInternal(track: JukeboxTrack | null, previewMode: boolean) {
    this.stopAllAudio(false);
    if (!track || track.kind === 'none') return;
    if (!previewMode && sound.getIsMuted()) return;

    this.isPreviewing = previewMode;
    this.activePlayingTitle = track.title;

    if (track.kind === 'preset_audio' && track.audioSrc) {
      this.startAudioElement(track.audioSrc);
      return;
    }

    if ((track.kind === 'preset_mml' || track.kind === 'custom_mml') && track.mml) {
      const parsed = parseMml(track.mml);
      if (parsed.valid) {
        this.startParsedMmlPlayback(parsed, track.instrument ?? 'lute');
      }
    }
  }

  private startAudioElement(src: string) {
    if (typeof window === 'undefined') return;
    try {
      const el = new Audio(src);
      el.loop = true;
      el.volume = this.computeEffectiveVolume(0.5);
      this.audioEl = el;
      const p = el.play();
      if (p !== undefined) {
        p.catch(() => {
          // Si el navegador aún requiere interacción previa, emitimos estado y reintentará en unlockAudio
          this.emit();
        });
      }
    } catch {
      // ignore audio instantiation failure
    }
  }

  private stopAllAudio(clearPreviewFlag: boolean) {
    if (clearPreviewFlag) {
      this.isPreviewing = false;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.audioEl = null;
    }

    if (this.mmlTimerId !== null) {
      window.clearInterval(this.mmlTimerId);
      this.mmlTimerId = null;
    }
    this.mmlPlaybackActive = false;
    this.activeParsedMml = null;
    this.activePlayingTitle = null;

    if (this.masterGain && this.audioCtx) {
      try {
        const now = this.audioCtx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        // Recreate cleanly on next playback so trailing oscillators never bleed
        const oldGain = this.masterGain;
        window.setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {
            // ignore
          }
        }, 70);
        this.masterGain = null;
      } catch {
        this.masterGain = null;
      }
    }
  }

  private startParsedMmlPlayback(parsed: MmlParseResult, instrument: JukeboxInstrument) {
    const graph = this.ensureAudioGraph();
    if (!graph) return;

    const { ctx } = graph;
    this.activeParsedMml = parsed;
    this.activeMmlInstrument = instrument;
    this.mmlPlaybackActive = true;
    this.activeMmlLoopStartCtxTime = ctx.currentTime + 0.05;
    this.activeMmlLoopsCompleted = 0;
    this.activeMmlChannelCursors = parsed.channels.map(() => 0);

    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.computeEffectiveVolume(0.55), ctx.currentTime);
    }

    const tick = () => {
      if (!this.mmlPlaybackActive || !this.activeParsedMml || !this.audioCtx || !this.masterGain) {
        return;
      }
      if (!this.isPreviewing && sound.getIsMuted()) {
        this.stopAllAudio(false);
        this.emit();
        return;
      }
      this.scheduleLookaheadWindow();
    };

    tick();
    this.mmlTimerId = window.setInterval(tick, 55);
  }

  private scheduleLookaheadWindow() {
    if (!this.audioCtx || !this.masterGain || !this.activeParsedMml) return;
    if (this.audioCtx.state === 'suspended' && !this.hasUserInteracted) return;

    const now = this.audioCtx.currentTime;
    const lookaheadSec = 0.28;
    const loopLen = this.activeParsedMml.totalDurationSec + 0.35; // Pausa breve entre vueltas
    const polyScale = 1 / Math.sqrt(Math.max(1, this.activeParsedMml.channels.length));

    while (true) {
      const loopStart = this.activeMmlLoopStartCtxTime + this.activeMmlLoopsCompleted * loopLen;
      const windowEnd = now + lookaheadSec;
      const offsetEnd = windowEnd - loopStart;

      if (offsetEnd < 0) {
        break;
      }

      const clampedEnd = Math.min(loopLen, offsetEnd);
      const channels = this.activeParsedMml.channels;

      for (let c = 0; c < channels.length; c += 1) {
        const ch = channels[c];
        let cursor = this.activeMmlChannelCursors[c] ?? 0;
        while (cursor < ch.length && ch[cursor].startSec <= clampedEnd) {
          const ev = ch[cursor];
          const absTime = loopStart + ev.startSec;
          if (absTime >= now - 0.03) {
            this.triggerInstrumentNote(
              Math.max(now, absTime),
              midiToFrequency(ev.midi),
              ev.durationSec,
              ev.volume * polyScale,
              this.activeMmlInstrument
            );
          }
          cursor += 1;
        }
        this.activeMmlChannelCursors[c] = cursor;
      }

      if (offsetEnd >= loopLen) {
        this.activeMmlLoopsCompleted += 1;
        this.activeMmlChannelCursors = channels.map(() => 0);
      } else {
        break;
      }
    }
  }

  private triggerInstrumentNote(
    when: number,
    freq: number,
    durationSec: number,
    noteVol: number,
    instrument: JukeboxInstrument
  ) {
    if (!this.audioCtx || !this.masterGain) return;
    const ctx = this.audioCtx;
    const amp = Math.max(0.025, Math.min(0.45, 0.32 * noteVol));
    const clampedDur = Math.max(0.05, Math.min(4.0, durationSec));

    if (instrument === 'lute') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4200, freq * 5.5), when);
      filter.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.8), when + clampedDur);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.24, when);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(amp, when + 0.009);
      env.gain.exponentialRampToValueAtTime(amp * 0.42, when + Math.min(0.18, clampedDur * 0.45));
      env.gain.exponentialRampToValueAtTime(0.0001, when + clampedDur + 0.14);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + clampedDur + 0.16);
      osc2.stop(when + clampedDur + 0.16);
      return;
    }

    if (instrument === 'lyre') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const env = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, when);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.2, when);

      const ringDur = Math.max(clampedDur, 0.32) + 0.25;
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(amp * 0.95, when + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, when + ringDur);

      osc1.connect(env);
      osc2.connect(g2);
      g2.connect(env);
      env.connect(this.masterGain);

      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + ringDur + 0.02);
      osc2.stop(when + ringDur + 0.02);
      return;
    }

    if (instrument === 'piano') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, when);
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq, when);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.18, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(5000, freq * 6), when);
      filter.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2), when + clampedDur + 0.15);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(amp, when + 0.006);
      env.gain.exponentialRampToValueAtTime(amp * 0.55, when + Math.min(0.22, clampedDur * 0.5));
      env.gain.exponentialRampToValueAtTime(0.0001, when + clampedDur + 0.2);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc1.start(when);
      osc2.start(when);
      osc1.stop(when + clampedDur + 0.22);
      osc2.stop(when + clampedDur + 0.22);
      return;
    }

    // flute
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, when);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.12, when);

    const attack = Math.min(0.04, clampedDur * 0.25);
    const release = 0.08;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp * 0.9, when + attack);
    env.gain.setValueAtTime(amp * 0.85, when + Math.max(attack, clampedDur - 0.02));
    env.gain.exponentialRampToValueAtTime(0.0001, when + clampedDur + release);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(this.masterGain);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + clampedDur + release + 0.02);
    osc2.stop(when + clampedDur + release + 0.02);
  }
}

export const tavernJukebox = new TavernJukeboxService();
