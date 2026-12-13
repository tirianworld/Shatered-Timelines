import { sound } from '../services/soundService';

export const MIDAS_V2_ROBOTIC_LINE =
  'INTEGRIDAD COMPROMETIDA DE LAS DEFENSAS PRINCIPALES, CREACIÓN INCOMPLETA, CARGANDO V2';

export const MIDAS_CAP2_GOLEMS_ROBOTIC_LINE =
  'CARGA CONFIRMADA ACTIVANDO GOLEMS ÁUREOS';

export const MIDAS_V3_ROBOTIC_LINE =
  'DEFENSAS CONTINUAN COMPROMETIDAS, CAPACIDAD MÁGICA INSUFICIENTE, ANALIZANDO Y DESPLEGANDO V3';

export const MIDAS_CAP3_ERROR_ROBOTIC_LINE =
  'DATOS ERRONEOS, NO SUFICIENTE POTENCIA EN LAS REFERENCIAS, POTENCIA RECARGANDOSE';

export const MIDAS_CAP4_FEYWILD_ROBOTIC_LINE =
  'INSUFICIENTE INSUFICIENTE, ABSORVIENDO ENERGÍA DE LA FUENTE, NUEVA FUENTE DE INFORMACIÓN ENCONTRADA, ANALIZANDO PLANOS FUERA DEL MATERIAL';

export const MIDAS_CAP5_EXTRACTION_ROBOTIC_LINE =
  'PROTOCOLO DE EXTRACCIÓN COMPLETADO, PREPARANDO LA FASE FIINAL';

export const MIDAS_CAP5_SURPRISE_ROBOTIC_LINE =
  'SUFICIENTE, ANALIZANDO DATOS PARA SORPRESA FINAL';

export const MIDAS_CAP5_FINAL_PHASE_ROBOTIC_LINE =
  'EXTRAODINARIO, SOPRPRESA LISTA, INICIANDO FASE FINAL';

export const MIDAS_CAP6_SURPRISE_START_ROBOTIC_LINE = 'INICIANDO SORPRESA';

const MIDAS_V2_SPOKEN_TEXT =
  'Integridad comprometida de las defensas principales. Creación incompleta. Cargando V2.';

const MIDAS_CAP2_GOLEMS_SPOKEN_TEXT =
  'Carga confirmada. Activando gólems áureos.';

const MIDAS_V3_SPOKEN_TEXT =
  'Defensas continúan comprometidas. Capacidad mágica insuficiente. Analizando y desplegando V3.';

const MIDAS_CAP3_ERROR_SPOKEN_TEXT =
  'Datos erróneos. No suficiente potencia en las referencias. Potencia recargándose.';

const MIDAS_CAP4_FEYWILD_SPOKEN_TEXT =
  'Insuficiente, insuficiente. Absorbiendo energía de la fuente. Nueva fuente de información encontrada. Analizando planos fuera del material.';

const MIDAS_CAP5_EXTRACTION_SPOKEN_TEXT =
  'Protocolo de extracción completado. Preparando la fase final.';

const MIDAS_CAP5_SURPRISE_SPOKEN_TEXT =
  'Suficiente. Analizando datos para sorpresa final.';

const MIDAS_CAP5_FINAL_PHASE_SPOKEN_TEXT =
  'Extraordinario. Sorpresa lista. Iniciando fase final.';

const MIDAS_CAP6_SURPRISE_START_SPOKEN_TEXT = 'Iniciando sorpresa.';

let activeAudioCtx: AudioContext | null = null;
let activeTimerIds: number[] = [];

const clearActiveTimers = () => {
  activeTimerIds.forEach((id) => window.clearTimeout(id));
  activeTimerIds = [];
};

const closeActiveAudioCtx = () => {
  if (activeAudioCtx) {
    try {
      activeAudioCtx.close();
    } catch {
      // ignore close errors
    }
    activeAudioCtx = null;
  }
};

const createAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
};

const pickSpanishVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang.toLowerCase() === 'es-es' && /google|monica|jorge|pablo|helena|laura/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es')) ||
    null
  );
};

/**
 * Detiene cualquier locución robótica o zumbido de sistema activo.
 */
export const stopRoboticMidasAlert = () => {
  clearActiveTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore synthesis cancel failures
    }
  }
  closeActiveAudioCtx();
};

interface RoboticBroadcastConfig {
  spokenText: string;
  pitch?: number;
  rate?: number;
  carrierFreqStart: number;
  carrierFreqMid: number;
  carrierFreqEnd: number;
  carrierDuration: number;
  beepOffsets: number[];
  beepStartFreq: number;
  beepEndFreq: number;
  pulseAtSeconds?: number;
  pulseStartFreq?: number;
  pulseEndFreq?: number;
  boundaryKeywords?: string[];
  fallbackTriggerMs?: number;
  fallbackEndMs: number;
  onPhaseTrigger?: () => void;
  onEnd?: () => void;
}

const playRoboticMidasBroadcast = (config: RoboticBroadcastConfig) => {
  stopRoboticMidasAlert();

  let phaseTriggered = false;
  const triggerPhase = () => {
    if (phaseTriggered) return;
    phaseTriggered = true;
    config.onPhaseTrigger?.();
  };

  if (config.onPhaseTrigger && config.fallbackTriggerMs) {
    const fallbackMorphTimer = window.setTimeout(() => {
      triggerPhase();
    }, config.fallbackTriggerMs);
    activeTimerIds.push(fallbackMorphTimer);
  }

  const fallbackEndTimer = window.setTimeout(() => {
    config.onEnd?.();
  }, config.fallbackEndMs);
  activeTimerIds.push(fallbackEndTimer);

  if (sound.getIsMuted()) {
    return;
  }

  // Capa Web Audio: alarma de telemetría + zumbido robótico modulado
  const ctx = createAudioContext();
  if (ctx) {
    activeAudioCtx = ctx;
    const now = ctx.currentTime;

    const carrier = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(config.carrierFreqStart, now);
    carrier.frequency.setValueAtTime(config.carrierFreqMid, now + config.carrierDuration * 0.38);
    carrier.frequency.linearRampToValueAtTime(config.carrierFreqEnd, now + config.carrierDuration * 0.75);

    lfo.type = 'square';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(30, now);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(660, now);
    filter.Q.setValueAtTime(3.2, now);

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.065, now + 0.14);
    masterGain.gain.setValueAtTime(0.055, now + Math.max(0.4, config.carrierDuration - 1.2));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + config.carrierDuration);

    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);
    carrier.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    carrier.start(now);
    lfo.start(now);
    carrier.stop(now + config.carrierDuration + 0.1);
    lfo.stop(now + config.carrierDuration + 0.1);

    config.beepOffsets.forEach((offset) => {
      const beepOsc = ctx.createOscillator();
      const beepGain = ctx.createGain();
      beepOsc.type = 'square';
      beepOsc.frequency.setValueAtTime(config.beepStartFreq, now + offset);
      beepOsc.frequency.exponentialRampToValueAtTime(config.beepEndFreq, now + offset + 0.22);

      beepGain.gain.setValueAtTime(0.0001, now + offset);
      beepGain.gain.exponentialRampToValueAtTime(0.075, now + offset + 0.02);
      beepGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.23);

      beepOsc.connect(beepGain);
      beepGain.connect(ctx.destination);
      beepOsc.start(now + offset);
      beepOsc.stop(now + offset + 0.25);
    });

    if (
      typeof config.pulseAtSeconds === 'number' &&
      typeof config.pulseStartFreq === 'number' &&
      typeof config.pulseEndFreq === 'number'
    ) {
      const pulseOsc = ctx.createOscillator();
      const pulseGain = ctx.createGain();
      const startAt = now + config.pulseAtSeconds;
      pulseOsc.type = 'sawtooth';
      pulseOsc.frequency.setValueAtTime(config.pulseStartFreq, startAt);
      pulseOsc.frequency.exponentialRampToValueAtTime(config.pulseEndFreq, startAt + 0.72);
      pulseGain.gain.setValueAtTime(0.0001, startAt);
      pulseGain.gain.exponentialRampToValueAtTime(0.082, startAt + 0.1);
      pulseGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.8);
      pulseOsc.connect(pulseGain);
      pulseGain.connect(ctx.destination);
      pulseOsc.start(startAt);
      pulseOsc.stop(startAt + 0.85);
    }
  }

  // Capa de Voz Sintética (Web Speech API) en español con tono grave robótico
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const synth = window.speechSynthesis;
      const startSpeech = () => {
        const utterance = new SpeechSynthesisUtterance(config.spokenText);
        utterance.lang = 'es-ES';
        utterance.pitch = config.pitch ?? 0.35;
        utterance.rate = config.rate ?? 0.88;
        utterance.volume = 1;

        const spanishVoice = pickSpanishVoice(synth.getVoices());
        if (spanishVoice) {
          utterance.voice = spanishVoice;
        }

        if (config.boundaryKeywords && config.boundaryKeywords.length > 0 && config.onPhaseTrigger) {
          utterance.onboundary = (event) => {
            const slice = config.spokenText.slice(Math.max(0, event.charIndex)).toLowerCase();
            if (config.boundaryKeywords!.some((kw) => slice.startsWith(kw))) {
              triggerPhase();
            }
          };
        }

        utterance.onend = () => {
          triggerPhase();
          config.onEnd?.();
        };

        utterance.onerror = () => {
          // El fallback timer se encarga si falla la síntesis
        };

        synth.speak(utterance);
      };

      const voices = synth.getVoices();
      if (voices.length > 0) {
        startSpeech();
      } else {
        let spoken = false;
        const onVoices = () => {
          if (spoken) return;
          spoken = true;
          synth.removeEventListener?.('voiceschanged', onVoices);
          startSpeech();
        };
        synth.addEventListener?.('voiceschanged', onVoices);
        const quickTimer = window.setTimeout(() => {
          if (!spoken) {
            spoken = true;
            synth.removeEventListener?.('voiceschanged', onVoices);
            startSpeech();
          }
        }, 120);
        activeTimerIds.push(quickTimer);
      }
    } catch {
      // Fallback gracefully if speechSynthesis is restricted
    }
  }
};

/**
 * Reproduce la voz robótica del núcleo de Midas junto con tonos de alarma arcanomecánica:
 * "INTEGRIDAD COMPROMETIDA DE LAS DEFENSAS PRINCIPALES, CREACIÓN INCOMPLETA, CARGANDO V2"
 */
export const speakRoboticMidasAlert = (options?: {
  onLoadingV2Start?: () => void;
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_V2_SPOKEN_TEXT,
    pitch: 0.35,
    rate: 0.88,
    carrierFreqStart: 108,
    carrierFreqMid: 98,
    carrierFreqEnd: 142,
    carrierDuration: 4.8,
    beepOffsets: [0, 0.34, 0.68],
    beepStartFreq: 880,
    beepEndFreq: 420,
    pulseAtSeconds: 3.45,
    pulseStartFreq: 240,
    pulseEndFreq: 1120,
    boundaryKeywords: ['cargando', 'v2'],
    fallbackTriggerMs: 3550,
    fallbackEndMs: 6400,
    onPhaseTrigger: options?.onLoadingV2Start,
    onEnd: options?.onEnd,
  });
};

/**
 * Reproduce la voz robótica del núcleo de Midas al entrar en el Capítulo II:
 * "CARGA CONFIRMADA ACTIVANDO GOLEMS ÁUREOS"
 */
export const speakRoboticMidasGolemsAlert = (options?: {
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP2_GOLEMS_SPOKEN_TEXT,
    pitch: 0.32,
    rate: 0.9,
    carrierFreqStart: 118,
    carrierFreqMid: 132,
    carrierFreqEnd: 176,
    carrierDuration: 3.2,
    beepOffsets: [0, 0.24],
    beepStartFreq: 740,
    beepEndFreq: 1240,
    pulseAtSeconds: 1.55,
    pulseStartFreq: 310,
    pulseEndFreq: 1380,
    fallbackEndMs: 3800,
    onEnd: options?.onEnd,
  });
};

/**
 * Reproduce la voz robótica del núcleo de Midas al derrotar al jefe del Capítulo II:
 * "DEFENSAS CONTINUAN COMPROMETIDAS, CAPACIDAD MÁGICA INSUFICIENTE, ANALIZANDO Y DESPLEGANDO V3"
 */
export const speakRoboticMidasV3Alert = (options?: {
  onLoadingV3Start?: () => void;
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_V3_SPOKEN_TEXT,
    pitch: 0.33,
    rate: 0.88,
    carrierFreqStart: 102,
    carrierFreqMid: 92,
    carrierFreqEnd: 158,
    carrierDuration: 5.5,
    beepOffsets: [0, 0.32, 0.64, 1.85],
    beepStartFreq: 960,
    beepEndFreq: 440,
    pulseAtSeconds: 4.0,
    pulseStartFreq: 220,
    pulseEndFreq: 1340,
    boundaryKeywords: ['analizando', 'desplegando', 'v3'],
    fallbackTriggerMs: 4100,
    fallbackEndMs: 7000,
    onPhaseTrigger: options?.onLoadingV3Start,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro de transformación violenta de la mazmorra hacia el Capítulo II (Tundra de Escarcha).
 */
export const playDungeonMorphV2Sfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('cataclysm', { volume: 0.9, rate: 0.9 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('frost', { volume: 0.95, rate: 0.85 });
      sound.playSFX('shatter', { volume: 0.75, rate: 0.92 });
    }
  }, 160);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(165, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.75);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.9);

    const iceOsc = ctx.createOscillator();
    const iceGain = ctx.createGain();
    iceOsc.type = 'triangle';
    iceOsc.frequency.setValueAtTime(520, now + 0.12);
    iceOsc.frequency.exponentialRampToValueAtTime(2200, now + 0.95);
    iceGain.gain.setValueAtTime(0.0001, now + 0.12);
    iceGain.gain.exponentialRampToValueAtTime(0.08, now + 0.25);
    iceGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    iceOsc.connect(iceGain);
    iceGain.connect(ctx.destination);
    iceOsc.start(now + 0.12);
    iceOsc.stop(now + 1.1);

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1300);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Efecto sonoro de transformación térmica de la mazmorra hacia el Capítulo III (Savana Ardiente).
 */
export const playDungeonMorphV3Sfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('cataclysm', { volume: 0.92, rate: 0.88 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('fire', { volume: 0.95, rate: 0.9 });
      sound.playSFX('shatter', { volume: 0.78, rate: 0.95 });
    }
  }, 150);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(175, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.78);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.24, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.92);

    // Barrido ígneo-dorado de reconstrucción V3 (Savana Ardiente)
    const heatOsc = ctx.createOscillator();
    const heatGain = ctx.createGain();
    heatOsc.type = 'sawtooth';
    heatOsc.frequency.setValueAtTime(180, now + 0.1);
    heatOsc.frequency.exponentialRampToValueAtTime(1480, now + 0.92);
    heatGain.gain.setValueAtTime(0.0001, now + 0.1);
    heatGain.gain.exponentialRampToValueAtTime(0.075, now + 0.28);
    heatGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    heatOsc.connect(heatGain);
    heatGain.connect(ctx.destination);
    heatOsc.start(now + 0.1);
    heatOsc.stop(now + 1.1);

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1300);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Reproduce la voz robótica del núcleo de Midas al derrotar al jefe del Capítulo III:
 * "DATOS ERRONEOS, NO SUFICIENTE POTENCIA EN LAS REFERENCIAS, POTENCIA RECARGANDOSE"
 */
export const speakRoboticMidasCap3ErrorAlert = (options?: {
  onRechargeStart?: () => void;
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP3_ERROR_SPOKEN_TEXT,
    pitch: 0.31,
    rate: 0.87,
    carrierFreqStart: 96,
    carrierFreqMid: 84,
    carrierFreqEnd: 168,
    carrierDuration: 5.6,
    beepOffsets: [0, 0.28, 0.56, 2.05],
    beepStartFreq: 1020,
    beepEndFreq: 380,
    pulseAtSeconds: 4.05,
    pulseStartFreq: 210,
    pulseEndFreq: 1520,
    boundaryKeywords: ['recargándose', 'recargandose'],
    fallbackTriggerMs: 4100,
    fallbackEndMs: 6900,
    onPhaseTrigger: options?.onRechargeStart,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro de recarga eléctrica y transformación de la mazmorra hacia el Capítulo IV (Jungla de Trueno).
 */
export const playDungeonMorphV4Sfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('cataclysm', { volume: 0.92, rate: 0.88 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('storm', { volume: 0.95, rate: 0.92 });
      sound.playSFX('charge', { volume: 0.85, rate: 0.95 });
    }
  }, 150);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(185, now);
    subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.82);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.24, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.95);

    // Barrido electromagnético de recarga V4 (Jungla de Trueno)
    const thunderOsc = ctx.createOscillator();
    const thunderGain = ctx.createGain();
    thunderOsc.type = 'sawtooth';
    thunderOsc.frequency.setValueAtTime(220, now + 0.1);
    thunderOsc.frequency.exponentialRampToValueAtTime(1950, now + 0.95);
    thunderGain.gain.setValueAtTime(0.0001, now + 0.1);
    thunderGain.gain.exponentialRampToValueAtTime(0.08, now + 0.28);
    thunderGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);
    thunderOsc.connect(thunderGain);
    thunderGain.connect(ctx.destination);
    thunderOsc.start(now + 0.1);
    thunderOsc.stop(now + 1.12);

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1300);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Reproduce la voz robótica del núcleo de Midas al derrotar al jefe del Capítulo IV:
 * "INSUFICIENTE INSUFICIENTE, ABSORVIENDO ENERGÍA DE LA FUENTE, NUEVA FUENTE DE INFORMACIÓN ENCONTRADA, ANALIZANDO PLANOS FUERA DEL MATERIAL"
 */
export const speakRoboticMidasCap4FeywildAlert = (options?: {
  onPlanarScanStart?: () => void;
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP4_FEYWILD_SPOKEN_TEXT,
    pitch: 0.29,
    rate: 0.89,
    carrierFreqStart: 88,
    carrierFreqMid: 112,
    carrierFreqEnd: 196,
    carrierDuration: 6.8,
    beepOffsets: [0, 0.25, 0.5, 2.25, 4.45],
    beepStartFreq: 1120,
    beepEndFreq: 420,
    pulseAtSeconds: 5.1,
    pulseStartFreq: 260,
    pulseEndFreq: 1760,
    boundaryKeywords: ['analizando', 'planos', 'fuera'],
    fallbackTriggerMs: 5300,
    fallbackEndMs: 8400,
    onPhaseTrigger: options?.onPlanarScanStart,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro dramático cuando la mazmorra drena la fuente y Midas pega un grito y se desmaya.
 */
export const playMidasScreamCollapseSfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('drain', { volume: 0.9, rate: 0.85 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('shatter', { volume: 0.8, rate: 0.78 });
    }
  }, 240);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Agudo descendente de grito/descarga divina al colapsar Midas
    const shriekOsc = ctx.createOscillator();
    const shriekGain = ctx.createGain();
    shriekOsc.type = 'sawtooth';
    shriekOsc.frequency.setValueAtTime(780, now);
    shriekOsc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
    shriekOsc.frequency.exponentialRampToValueAtTime(160, now + 0.92);
    shriekGain.gain.setValueAtTime(0.0001, now);
    shriekGain.gain.exponentialRampToValueAtTime(0.11, now + 0.06);
    shriekGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
    shriekOsc.connect(shriekGain);
    shriekGain.connect(ctx.destination);
    shriekOsc.start(now);
    shriekOsc.stop(now + 1.02);

    // Golpe grave de caída al desmayarse
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(120, now + 0.52);
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.95);
    thudGain.gain.setValueAtTime(0.0001, now + 0.52);
    thudGain.gain.exponentialRampToValueAtTime(0.22, now + 0.56);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now + 0.52);
    thudOsc.stop(now + 1.05);

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1250);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Efecto sonoro planar al cargar el Capítulo V: Bosque Feérico (Feywild).
 */
export const playDungeonMorphV5FeywildSfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('portal', { volume: 0.95, rate: 0.9 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('cataclysm', { volume: 0.82, rate: 0.95 });
      sound.playSFX('celestial', { volume: 0.9, rate: 1.0 });
    }
  }, 160);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(160, now);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.85);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.96);

    // Acorde iridiscente de grieta planar hacia el Feywild
    [440, 554.37, 659.25].forEach((freq, idx) => {
      const shimmerOsc = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmerOsc.type = 'triangle';
      shimmerOsc.frequency.setValueAtTime(freq, now + 0.08 + idx * 0.06);
      shimmerOsc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.05);
      shimmerGain.gain.setValueAtTime(0.0001, now + 0.08 + idx * 0.06);
      shimmerGain.gain.exponentialRampToValueAtTime(0.06, now + 0.24 + idx * 0.06);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);
      shimmerOsc.start(now + 0.08 + idx * 0.06);
      shimmerOsc.stop(now + 1.2);
    });

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1400);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Reproduce la voz robótica del núcleo al comienzo del Capítulo V (Bosque Feérico):
 * "PROTOCOLO DE EXTRACCIÓN COMPLETADO, PREPARANDO LA FASE FIINAL"
 */
export const speakRoboticMidasCap5ExtractionAlert = (options?: {
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP5_EXTRACTION_SPOKEN_TEXT,
    pitch: 0.3,
    rate: 0.9,
    carrierFreqStart: 120,
    carrierFreqMid: 150,
    carrierFreqEnd: 210,
    carrierDuration: 4.3,
    beepOffsets: [0, 0.28, 2.2],
    beepStartFreq: 980,
    beepEndFreq: 660,
    pulseAtSeconds: 2.9,
    pulseStartFreq: 440,
    pulseEndFreq: 1320,
    boundaryKeywords: ['preparando', 'fase', 'final'],
    fallbackTriggerMs: 2800,
    fallbackEndMs: 5000,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro luminoso y arcano cuando un haz de polvo dorado rodea a Midas y la hace desaparecer.
 */
export const playMidasGoldenExtractionSfx = () => {
  if (sound.getIsMuted()) return;

  sound.playSFX('celestial', { volume: 0.9, rate: 1.08 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('portal', { volume: 0.85, rate: 1.18 });
      sound.playSFX('sparkle', { volume: 0.9, rate: 1.05 });
    }
  }, 240);

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Arpegio ascendente dorado mientras el polvo envuelve a Midas
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 1.1 + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.08 + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25 + idx * 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + 1.3 + idx * 0.14);
    });

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1850);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Reproduce la segunda voz robótica del inicio del Capítulo V:
 * "SUFICIENTE, ANALIZANDO DATOS PARA SORPRESA FINAL"
 */
export const speakRoboticMidasCap5SurpriseAlert = (options?: {
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP5_SURPRISE_SPOKEN_TEXT,
    pitch: 0.27,
    rate: 0.88,
    carrierFreqStart: 105,
    carrierFreqMid: 138,
    carrierFreqEnd: 220,
    carrierDuration: 4.0,
    beepOffsets: [0, 0.24, 1.85],
    beepStartFreq: 1180,
    beepEndFreq: 520,
    pulseAtSeconds: 2.4,
    pulseStartFreq: 380,
    pulseEndFreq: 1580,
    boundaryKeywords: ['analizando', 'sorpresa', 'final'],
    fallbackTriggerMs: 2400,
    fallbackEndMs: 4500,
    onEnd: options?.onEnd,
  });
};

/**
 * Reproduce la voz robótica del final del Capítulo V (Feywild):
 * "EXTRAODINARIO, SOPRPRESA LISTA, INICIANDO FASE FINAL"
 */
export const speakRoboticMidasCap5FinalPhaseAlert = (options?: {
  onFinalPhaseStart?: () => void;
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP5_FINAL_PHASE_SPOKEN_TEXT,
    pitch: 0.25,
    rate: 0.87,
    carrierFreqStart: 112,
    carrierFreqMid: 156,
    carrierFreqEnd: 248,
    carrierDuration: 4.7,
    beepOffsets: [0, 0.28, 2.35],
    beepStartFreq: 1320,
    beepEndFreq: 660,
    pulseAtSeconds: 2.95,
    pulseStartFreq: 420,
    pulseEndFreq: 1760,
    boundaryKeywords: ['iniciando', 'fase', 'final'],
    fallbackTriggerMs: 3100,
    fallbackEndMs: 4800,
    onPhaseTrigger: options?.onFinalPhaseStart,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro de la tormenta de oro en polvo y el salto al Núcleo (Capítulo VI).
 */
export const playDungeonMorphV6NucleoSfx = () => {
  sound.playSFX('portal');
  sound.playSFX('cataclysm');
  sound.playSFX('magic');

  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Resplandor áureo ascendente de la tormenta de polvo de oro
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.95 + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.06 + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1 + idx * 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + 1.15 + idx * 0.08);
    });

    // Pulso grave al materializarse dentro del Corazón del Semiplano (Núcleo)
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.setValueAtTime(145, now);
    bassOsc.frequency.exponentialRampToValueAtTime(48, now + 0.85);
    bassGain.gain.setValueAtTime(0.14, now);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 0.95);

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1500);
  } catch {
    // ignore Web Audio errors
  }
};

/**
 * Reproduce la última línea robótica de la IA antes de meterse en el cuerpo de Midas:
 * "INICIANDO SORPRESA"
 */
export const speakRoboticMidasCap6SurpriseStartAlert = (options?: {
  onEnd?: () => void;
}) => {
  playRoboticMidasBroadcast({
    spokenText: MIDAS_CAP6_SURPRISE_START_SPOKEN_TEXT,
    pitch: 0.24,
    rate: 0.85,
    carrierFreqStart: 108,
    carrierFreqMid: 152,
    carrierFreqEnd: 240,
    carrierDuration: 2.3,
    beepOffsets: [0, 0.22, 1.15],
    beepStartFreq: 1240,
    beepEndFreq: 620,
    pulseAtSeconds: 1.45,
    pulseStartFreq: 420,
    pulseEndFreq: 1680,
    boundaryKeywords: ['sorpresa'],
    fallbackTriggerMs: 1400,
    fallbackEndMs: 2600,
    onEnd: options?.onEnd,
  });
};

/**
 * Efecto sonoro (sin voz) de la IA introduciéndose en el cuerpo de Midas y corrompiéndolo.
 */
export const playMidasCorruptionMergeSfx = () => {
  if (sound.getIsMuted()) return;
  sound.playSFX('cataclysm', { volume: 0.85, rate: 0.96 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('dark', { volume: 0.85, rate: 0.92 });
    }
  }, 180);
};

/**
 * Efecto sonoro (sin voz) de la liberación del alma dorada y reencarnación de Midas niña.
 */
export const playMidasSoulReincarnationSfx = () => {
  if (sound.getIsMuted()) return;
  sound.playSFX('celestial', { volume: 0.9, rate: 1.1 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('sparkle', { volume: 0.9, rate: 1.15 });
    }
  }, 220);
};

/**
 * Efecto sonoro (sin voz) del círculo dorado y el destierro de Midas Nega a los infiernos.
 */
export const playMidasHellBanishSfx = () => {
  if (sound.getIsMuted()) return;
  sound.playSFX('portal', { volume: 0.9, rate: 0.88 });
  window.setTimeout(() => {
    if (!sound.getIsMuted()) {
      sound.playSFX('cataclysm', { volume: 0.85, rate: 0.85 });
    }
  }, 250);
};

/**
 * Pulso digital corto de la IA de la Mazmorra al mutar de capítulo en Fase 3 (sin voz TTS para no pisarse en turnos frenéticos).
 */
export const playMidasRealityGlitchSfx = (frenzyIndex = 0) => {
  if (sound.getIsMuted()) return;
  const rateBoost = Math.min(1.45, 0.96 + frenzyIndex * 0.1);
  sound.playSFX('laser', { volume: 0.65, rate: rateBoost });
  try {
    const ctx = createAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    const fStart = 320 + frenzyIndex * 90;
    const fEnd = 1180 + frenzyIndex * 140;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    osc2.frequency.setValueAtTime(fStart * 1.5, now);
    osc2.frequency.linearRampToValueAtTime(fEnd * 0.65, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.22);
    osc2.stop(now + 0.22);
    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 320);
  } catch {
    // ignore Web Audio errors
  }
};

export type MidasAttackSfxKind =
  | 'spears'
  | 'chains'
  | 'planar_genesis'
  | 'colossus_fist'
  | 'crisol'
  | 'cataclysm'
  | 'valkyrie_spear'
  | 'valkyrie_mirror'
  | 'valkyrie_frenzy';

/**
 * Efectos sonoros exclusivos AAA para cada ataque y fase de Midas Poseída
 * (capas metálicas áureas, cadenas malditas, resonancia planar y sintetizador Web Audio).
 */
export const playMidasAttackSfx = (
  phase: 1 | 2 | 3,
  kind: MidasAttackSfxKind,
  options?: { frenzyIndex?: number }
) => {
  if (sound.getIsMuted()) return;

  const schedule = (fn: () => void, ms: number) => {
    window.setTimeout(() => {
      if (!sound.getIsMuted()) fn();
    }, ms);
  };

  // Capas CC0 calibradas por fase y ataque
  if (phase === 1) {
    if (kind === 'spears') {
      sound.playSFX('airslash', { volume: 0.92, rate: 1.16 });
      sound.playSFX('crystal', { volume: 0.55, rate: 1.32 });
      schedule(() => sound.playSFX('clash', { volume: 0.85, rate: 1.24 }), 130);
    } else if (kind === 'chains') {
      sound.playSFX('whip', { volume: 0.95, rate: 0.92 });
      schedule(() => {
        sound.playSFX('metal', { volume: 0.9, rate: 0.84 });
        sound.playSFX('key', { volume: 0.85, rate: 0.72 });
      }, 135);
    } else {
      sound.playSFX('portal', { volume: 0.96, rate: 0.88 });
      sound.playSFX('celestial', { volume: 0.88, rate: 1.05 });
      schedule(() => {
        sound.playSFX('cataclysm', { volume: 0.96, rate: 0.9 });
        sound.playSFX('shatter', { volume: 0.84, rate: 0.84 });
      }, 175);
    }
  } else if (phase === 2) {
    if (kind === 'colossus_fist' || kind === 'spears') {
      sound.playSFX('hammer', { volume: 0.95, rate: 0.68 });
      schedule(() => {
        sound.playSFX('thud', { volume: 1.0, rate: 0.64 });
        sound.playSFX('armor', { volume: 0.88, rate: 0.72 });
      }, 135);
    } else if (kind === 'crisol' || kind === 'chains') {
      sound.playSFX('charge', { volume: 0.92, rate: 0.82 });
      schedule(() => {
        sound.playSFX('laser2', { volume: 0.98, rate: 0.84 });
        sound.playSFX('gong', { volume: 0.78, rate: 0.76 });
      }, 110);
    } else {
      sound.playSFX('roar', { volume: 0.82, rate: 0.72 });
      sound.playSFX('portal', { volume: 0.92, rate: 0.78 });
      schedule(() => {
        sound.playSFX('cataclysm', { volume: 1.0, rate: 0.76 });
        sound.playSFX('shatter', { volume: 0.88, rate: 0.72 });
      }, 165);
    }
  } else {
    const pitchLift = Math.min(0.24, (options?.frenzyIndex ?? 0) * 0.05);
    if (kind === 'valkyrie_spear') {
      sound.playSFX('airslash', { volume: 0.92, rate: 1.24 + pitchLift });
      sound.playSFX('sparkle', { volume: 0.72, rate: 1.3 + pitchLift });
      schedule(() => sound.playSFX('clash', { volume: 0.82, rate: 1.28 + pitchLift }), 100);
    } else if (kind === 'valkyrie_mirror') {
      sound.playSFX('shatter', { volume: 0.92, rate: 1.12 + pitchLift });
      sound.playSFX('celestial', { volume: 0.86, rate: 1.18 + pitchLift });
    } else {
      sound.playSFX('portal', { volume: 0.94, rate: 1.08 + pitchLift });
      sound.playSFX('cataclysm', { volume: 0.94, rate: 1.02 + pitchLift });
      schedule(() => {
        sound.playSFX('shatter', { volume: 0.88, rate: 1.08 + pitchLift });
        sound.playSFX('airslash', { volume: 0.85, rate: 1.3 + pitchLift });
      }, 125);
    }
  }

  // Capa de síntesis Web Audio AAA (timbres metálicos áureos, cadenas y subgraves)
  const ctx = createAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const addNoiseBurst = (startOffset: number, dur: number, filterFreq: number, q: number, peakGain: number) => {
      const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp((-i / sampleCount) * 3.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now + startOffset);
      filter.Q.setValueAtTime(q, now + startOffset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(peakGain, now + startOffset);
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now + startOffset);
      src.stop(now + startOffset + dur + 0.02);
    };

    const addSweep = (
      type: OscillatorType,
      fStart: number,
      fEnd: number,
      startOffset: number,
      dur: number,
      peakGain: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, fStart), now + startOffset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + startOffset + dur);
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + Math.min(0.03, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.03);
    };

    if (phase === 1 && kind === 'spears') {
      addSweep('triangle', 980, 1540, 0, 0.18, 0.08);
      addSweep('sine', 1680, 540, 0.02, 0.24, 0.07);
      addSweep('triangle', 1080, 1660, 0.14, 0.18, 0.075);
      addNoiseBurst(0.01, 0.22, 2400, 1.8, 0.12);
      addNoiseBurst(0.14, 0.22, 2600, 1.8, 0.11);
    } else if (phase === 1 && kind === 'chains') {
      // Chasquidos metálicos encadenados + cierre rúnico grave
      [0, 0.055, 0.11, 0.165].forEach((offset, i) => {
        const base = 1320 + i * 280;
        addSweep('square', base, base * 0.62, offset, 0.08, 0.055);
        addNoiseBurst(offset, 0.09, 3200 + i * 350, 3.0, 0.13);
      });
      addSweep('sawtooth', 165, 58, 0.14, 0.42, 0.11);
    } else if (phase === 1 && kind === 'planar_genesis') {
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        addSweep('triangle', freq, freq * 1.18, i * 0.035, 0.65, 0.055);
      });
      addSweep('sine', 195, 36, 0.16, 0.62, 0.22);
      addNoiseBurst(0.18, 0.38, 1800, 1.2, 0.15);
    } else if (phase === 2 && (kind === 'colossus_fist' || kind === 'spears')) {
      addSweep('sawtooth', 85, 210, 0, 0.14, 0.09);
      addSweep('sine', 142, 28, 0.13, 0.56, 0.28);
      addSweep('triangle', 196, 146, 0.14, 0.45, 0.11);
      addNoiseBurst(0.13, 0.42, 420, 0.9, 0.22);
    } else if (phase === 2 && (kind === 'crisol' || kind === 'chains')) {
      addSweep('sine', 220, 920, 0, 0.13, 0.09);
      addSweep('sawtooth', 110, 88, 0.11, 0.66, 0.12);
      addSweep('triangle', 440, 660, 0.11, 0.58, 0.08);
      addSweep('sine', 880, 1320, 0.12, 0.52, 0.06);
      addNoiseBurst(0.11, 0.55, 1650, 1.5, 0.14);
    } else if (phase === 2 && (kind === 'cataclysm' || kind === 'planar_genesis')) {
      addSweep('sine', 175, 26, 0.08, 0.82, 0.28);
      [146.83, 220, 293.66, 440].forEach((freq, i) => {
        addSweep('triangle', freq, freq * 1.06, 0.12 + i * 0.025, 0.78, 0.07);
      });
      addNoiseBurst(0.14, 0.65, 680, 0.8, 0.2);
    } else if (phase === 3 && kind === 'valkyrie_spear') {
      const mul = 1 + Math.min(0.25, (options?.frenzyIndex ?? 0) * 0.05);
      [659.25, 987.77, 1318.5].forEach((freq, i) => {
        addSweep('triangle', freq * mul, freq * mul * 1.15, i * 0.02, 0.28, 0.055);
      });
      addSweep('sine', 1480 * mul, 380, 0.03, 0.22, 0.09);
      addNoiseBurst(0.02, 0.2, 2800, 1.9, 0.11);
    } else if (phase === 3 && kind === 'valkyrie_mirror') {
      [1567.98, 2093.0, 2637.02].forEach((freq, i) => {
        addSweep('sine', freq, freq * 0.96, i * 0.03, 0.42, 0.055);
      });
      addSweep('sine', 160, 44, 0.05, 0.36, 0.16);
      addNoiseBurst(0.04, 0.28, 3600, 2.2, 0.13);
    } else {
      // valkyrie_frenzy
      const mul = 1 + Math.min(0.22, (options?.frenzyIndex ?? 0) * 0.04);
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        addSweep('triangle', freq * mul, freq * mul * 1.24, i * 0.025, 0.56, 0.06);
      });
      addSweep('sine', 180, 34, 0.06, 0.54, 0.22);
      addNoiseBurst(0.1, 0.36, 2600, 1.5, 0.16);
    }

    window.setTimeout(() => {
      try {
        ctx.close();
      } catch {
        // ignore
      }
    }, 1600);
  } catch {
    // ignore Web Audio errors
  }
};

