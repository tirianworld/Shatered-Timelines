/**
 * Sonidos sintetizados al estilo de los mobs de bloques: gruñidos de zombi y
 * arcos/huesos de esqueleto.
 *
 * No se usan muestras de audio del juego original: el sonido se genera con
 * WebAudio (osciladores, filtros de formante y soplo de ruido), lo que da el
 * mismo carácter sin añadir ficheros al proyecto.
 */

const ZOMBIE_SFX = new Set(['mc_zombie_groan', 'mc_zombie_hurt', 'mc_zombie_death']);
const VILLAGER_SFX = new Set(['mc_villager_hmm']);
const ENDERMAN_SFX = new Set([
  'mc_enderman_scream',
  'mc_enderman_teleport',
  'mc_enderman_hurt',
]);
const SKELETON_SFX = new Set([
  'mc_skeleton_shoot',
  'mc_skeleton_volley',
  'mc_skeleton_hurt',
  'mc_skeleton_death',
]);

type AudioCtor = typeof AudioContext;

let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;
  const Ctor: AudioCtor | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioContext = new Ctor();
  } catch {
    return null;
  }
  return audioContext;
};

const makeNoiseBuffer = (ac: AudioContext, seconds: number): AudioBuffer => {
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.7;
  }
  return buffer;
};

const playZombieGroan = (name: string, volume: number): boolean => {
  const ac = getAudioContext();
  if (!ac) return false;
  if (ac.state === 'suspended') void ac.resume();

  const isDeath = name === 'mc_zombie_death';
  const isHurt = name === 'mc_zombie_hurt';
  const duration = isDeath ? 0.9 : isHurt ? 0.34 : 0.62;
  const basePitch = isDeath ? 82 : isHurt ? 138 : 104;
  const level = Math.max(0, Math.min(1, volume * 0.55));
  const start = ac.currentTime + 0.01;

  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, start);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.045);
  master.gain.exponentialRampToValueAtTime(0.0006, start + duration);
  master.connect(ac.destination);

  // Formante: banda estrecha que baja de tono, como una garganta cerrándose.
  const formant = ac.createBiquadFilter();
  formant.type = 'bandpass';
  formant.Q.value = 5;
  formant.frequency.setValueAtTime(isHurt ? 900 : 640, start);
  formant.frequency.linearRampToValueAtTime(isHurt ? 520 : 320, start + duration);
  formant.connect(master);

  // Dos dientes de sierra desafinados: la voz ronca de fondo.
  [0, isHurt ? 9 : 14].forEach((detune, index) => {
    const osc = ac.createOscillator();
    osc.type = index === 0 ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(basePitch * (index === 0 ? 1 : 0.5), start);
    osc.frequency.linearRampToValueAtTime(
      basePitch * (index === 0 ? 0.72 : 0.36),
      start + duration
    );
    osc.detune.setValueAtTime(detune, start);

    const vibrato = ac.createOscillator();
    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(6.5, start);
    const vibratoGain = ac.createGain();
    vibratoGain.gain.setValueAtTime(9, start);
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);

    const oscGain = ac.createGain();
    oscGain.gain.setValueAtTime(index === 0 ? 0.7 : 0.35, start);
    osc.connect(oscGain);
    oscGain.connect(formant);

    osc.start(start);
    osc.stop(start + duration + 0.05);
    vibrato.start(start);
    vibrato.stop(start + duration + 0.05);
  });

  // Soplo de aire: el "hhhrrr" que acompaña al gruñido.
  const noise = ac.createBufferSource();
  noise.buffer = makeNoiseBuffer(ac, duration);
  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.Q.value = 1.2;
  noiseFilter.frequency.setValueAtTime(1100, start);
  noiseFilter.frequency.linearRampToValueAtTime(420, start + duration);
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.0001, start);
  noiseGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.5), start + 0.07);
  noiseGain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(start);
  noise.stop(start + duration);

  return true;
};

/** Cuerda del arco: chasquido de aire que cae de tono y un golpe de madera. */
const bowRelease = (ac: AudioContext, start: number, level: number, pitch: number) => {
  const noise = ac.createBufferSource();
  noise.buffer = makeNoiseBuffer(ac, 0.26);
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 2.2;
  band.frequency.setValueAtTime(3400 * pitch, start);
  band.frequency.exponentialRampToValueAtTime(680 * pitch, start + 0.2);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.24);
  noise.connect(band);
  band.connect(gain);
  gain.connect(ac.destination);
  noise.start(start);
  noise.stop(start + 0.26);

  const twang = ac.createOscillator();
  twang.type = 'triangle';
  twang.frequency.setValueAtTime(260 * pitch, start);
  twang.frequency.exponentialRampToValueAtTime(95, start + 0.17);
  const twangGain = ac.createGain();
  twangGain.gain.setValueAtTime(0.0001, start);
  twangGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.5), start + 0.008);
  twangGain.gain.exponentialRampToValueAtTime(0.0004, start + 0.19);
  twang.connect(twangGain);
  twangGain.connect(ac.destination);
  twang.start(start);
  twang.stop(start + 0.21);
};

/** Golpe de hueso: crujido agudo y un toque hueco de madera seca. */
const boneClick = (ac: AudioContext, start: number, level: number, pitch: number) => {
  const noise = ac.createBufferSource();
  noise.buffer = makeNoiseBuffer(ac, 0.09);
  const high = ac.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.setValueAtTime(600 * pitch, start);
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 3.5;
  band.frequency.setValueAtTime(2400 * pitch, start);
  band.frequency.exponentialRampToValueAtTime(1200 * pitch, start + 0.06);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.07);
  noise.connect(high);
  high.connect(band);
  band.connect(gain);
  gain.connect(ac.destination);
  noise.start(start);
  noise.stop(start + 0.09);

  const knock = ac.createOscillator();
  knock.type = 'square';
  knock.frequency.setValueAtTime(420 * pitch, start);
  knock.frequency.exponentialRampToValueAtTime(150 * pitch, start + 0.05);
  const knockGain = ac.createGain();
  knockGain.gain.setValueAtTime(0.0001, start);
  knockGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.35), start + 0.004);
  knockGain.gain.exponentialRampToValueAtTime(0.0004, start + 0.055);
  knock.connect(knockGain);
  knockGain.connect(ac.destination);
  knock.start(start);
  knock.stop(start + 0.07);
};

const playSkeletonSfx = (name: string, volume: number): boolean => {
  const ac = getAudioContext();
  if (!ac) return false;
  if (ac.state === 'suspended') void ac.resume();

  const level = Math.max(0, Math.min(1, volume * 0.6));
  const start = ac.currentTime + 0.01;

  if (name === 'mc_skeleton_shoot') {
    bowRelease(ac, start, level, 1);
    return true;
  }

  if (name === 'mc_skeleton_volley') {
    bowRelease(ac, start, level, 1);
    bowRelease(ac, start + 0.11, level * 0.92, 1.07);
    bowRelease(ac, start + 0.22, level * 0.86, 0.93);
    return true;
  }

  if (name === 'mc_skeleton_hurt') {
    boneClick(ac, start, level * 0.75, 1.05);
    boneClick(ac, start + 0.065, level * 0.6, 0.95);
    return true;
  }

  // Muerte: los huesos se desmontan en cadena hasta el golpe final en el suelo.
  for (let i = 0; i < 6; i += 1) {
    boneClick(ac, start + i * 0.07, level * (0.8 - i * 0.09), 1.05 - i * 0.05);
  }
  boneClick(ac, start + 0.5, level * 0.9, 0.7);
  return true;
};

/** El "hrmm" nasal del aldeano: boca cerrada, dos voces graves y algo de aire. */
const playVillagerHmm = (volume: number): boolean => {
  const ac = getAudioContext();
  if (!ac) return false;
  if (ac.state === 'suspended') void ac.resume();

  const level = Math.max(0, Math.min(1, volume * 0.55));
  const start = ac.currentTime + 0.01;
  const duration = 0.44;

  const master = ac.createGain();
  master.gain.setValueAtTime(0.0001, start);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + 0.05);
  master.gain.setValueAtTime(Math.max(0.0002, level * 0.82), start + 0.22);
  master.gain.exponentialRampToValueAtTime(0.0005, start + duration);
  master.connect(ac.destination);

  // Formante nasal: sube al empezar el "hrr" y se cierra en el "mm".
  const nasal = ac.createBiquadFilter();
  nasal.type = 'bandpass';
  nasal.Q.value = 6;
  nasal.frequency.setValueAtTime(560, start);
  nasal.frequency.linearRampToValueAtTime(780, start + 0.12);
  nasal.frequency.linearRampToValueAtTime(430, start + duration);
  nasal.connect(master);

  [130, 195].forEach((freq, index) => {
    const osc = ac.createOscillator();
    osc.type = index === 0 ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.linearRampToValueAtTime(freq * 0.82, start + duration);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(index === 0 ? 0.7 : 0.24, start);
    osc.connect(gain);
    gain.connect(nasal);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  });

  const noise = ac.createBufferSource();
  noise.buffer = makeNoiseBuffer(ac, duration);
  const noiseFilter = ac.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.Q.value = 3;
  noiseFilter.frequency.setValueAtTime(1500, start);
  noiseFilter.frequency.linearRampToValueAtTime(860, start + duration);
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.0001, start);
  noiseGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.35), start + 0.06);
  noiseGain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(master);
  noise.start(start);
  noise.stop(start + duration);

  return true;
};


/** El Enderman: grito roto, chispas de teletransporte y un golpe seco al recibir. */
const playEndermanSfx = (name: string, volume: number): boolean => {
  const ac = getAudioContext();
  if (!ac) return false;
  if (ac.state === 'suspended') void ac.resume();

  const level = Math.max(0, Math.min(1, volume * 0.6));
  const start = ac.currentTime + 0.01;

  if (name === 'mc_enderman_teleport') {
    for (let i = 0; i < 3; i += 1) {
      const t = start + i * 0.045;
      const noise = ac.createBufferSource();
      noise.buffer = makeNoiseBuffer(ac, 0.16);
      const band = ac.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 4;
      band.frequency.setValueAtTime(2600 - i * 500, t);
      band.frequency.exponentialRampToValueAtTime(420, t + 0.14);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * (0.5 - i * 0.1)), t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.15);
      noise.connect(band);
      band.connect(gain);
      gain.connect(ac.destination);
      noise.start(t);
      noise.stop(t + 0.16);
    }
    const warp = ac.createOscillator();
    warp.type = 'sine';
    warp.frequency.setValueAtTime(180, start);
    warp.frequency.exponentialRampToValueAtTime(1400, start + 0.22);
    const warpGain = ac.createGain();
    warpGain.gain.setValueAtTime(0.0001, start);
    warpGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.35), start + 0.03);
    warpGain.gain.exponentialRampToValueAtTime(0.0004, start + 0.24);
    warp.connect(warpGain);
    warpGain.connect(ac.destination);
    warp.start(start);
    warp.stop(start + 0.26);
    return true;
  }

  const isHurt = name === 'mc_enderman_hurt';
  const duration = isHurt ? 0.34 : 1.15;
  const levelOut = isHurt ? level * 0.8 : level;

  // Voz del vacío: dos dientes desafinados que suben de tono y se rompen.
  [0, 17].forEach((detune, index) => {
    const osc = ac.createOscillator();
    osc.type = index === 0 ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(isHurt ? 240 : 160, start);
    osc.frequency.linearRampToValueAtTime(isHurt ? 120 : 520, start + duration);
    osc.detune.setValueAtTime(detune, start);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(index === 0 ? 0.45 : 0.22, start);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
    const drive = ac.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i += 1) {
      const v = (i / 255) * 2 - 1;
      curve[i] = Math.tanh(v * 4);
    }
    drive.curve = curve;
    osc.connect(drive);
    drive.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  });

  const noise = ac.createBufferSource();
  noise.buffer = makeNoiseBuffer(ac, duration);
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 2.4;
  band.frequency.setValueAtTime(isHurt ? 1600 : 900, start);
  band.frequency.exponentialRampToValueAtTime(isHurt ? 700 : 2400, start + duration);
  const noiseGain = ac.createGain();
  noiseGain.gain.setValueAtTime(0.0001, start);
  noiseGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, levelOut * 0.4), start + 0.05);
  noiseGain.gain.exponentialRampToValueAtTime(0.0005, start + duration);
  noise.connect(band);
  band.connect(noiseGain);
  noiseGain.connect(ac.destination);
  noise.start(start);
  noise.stop(start + duration);

  return true;
};

/**
 * Devuelve true si el nombre corresponde a un sonido sintetizado aquí, para que
 * `sound.playSFX` no intente buscar un fichero inexistente.
 */
export function playMinecraftSfx(name: string, volume = 1): boolean {
  if (ZOMBIE_SFX.has(name)) return playZombieGroan(name, volume);
  if (SKELETON_SFX.has(name)) return playSkeletonSfx(name, volume);
  if (VILLAGER_SFX.has(name)) return playVillagerHmm(volume);
  if (ENDERMAN_SFX.has(name)) return playEndermanSfx(name, volume);
  return false;
}
