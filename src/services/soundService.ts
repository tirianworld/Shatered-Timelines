// Sound service for CDD Gacha 2
// Todos los efectos vienen del pack cartoon CC0 de /public/assets/audio/cartoon.
// Ya no hay motor de síntesis ni archivos de audio antiguos: si un sonido no existe,
// simplemente no suena.

/**
 * Los navegadores conservan el tono por defecto al cambiar `playbackRate`, así que el rate
 * solo aceleraría el sonido. Desactivando la preservación el rate cambia el tono de verdad
 * (lo que da a cada héroe su voz propia). Se cubren también los prefijos de Safari.
 */
const disablePitchPreservation = (audio: HTMLAudioElement) => {
  const el = audio as HTMLAudioElement & {
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  el.preservesPitch = false;
  el.mozPreservesPitch = false;
  el.webkitPreservesPitch = false;
};

type SfxOptions = {
  /** Multiplicador de velocidad/tono (1 = original). */
  rate?: number;
  /** Multiplicador de volumen (1 = original). */
  volume?: number;
};

class SoundService {
  private bgm: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.65;
  private currentBgmTrack: string = '/assets/audio/blades_of_the_astral_gate.mp3';
  private hasInteracted: boolean = false;
  private shouldPlayBgm: boolean = false;
  private audioCtx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muteListeners = new Set<(muted: boolean) => void>();

  /**
   * SFX cartoon de cada acción (mp3 en /public/assets/audio/cartoon).
   * Pack CC0 1.0 de spritepilot.com/free-game-assets/sound-effects: uso libre, incluso comercial.
   * Cada acción tiene sus archivos propios y variantes aleatorias para que no suene repetitivo.
   */
  private readonly ASSET_SFX: Record<string, string[]> = {
    // Interfaz, cartas y selección
    click: ['click.mp3'],
    card: ['tap.mp3', 'click.mp3'],
    tap: ['tap.mp3'],
    toggle: ['toggle.mp3'],
    blip: ['tap.mp3', 'click.mp3'],
    draw: ['tap.mp3', 'menu-open.mp3'],
    notification: ['notification.mp3'],
    chime: ['notification.mp3'],
    lockpick: ['key.mp3'],
    // Golpes y armas
    attack: ['sword-swing.mp3'],
    critical: ['sword-clash.mp3', 'glass-shatter.mp3'],
    hurt: ['punch.mp3', 'kick.mp3'],
    enemy_attack: ['kick.mp3', 'punch.mp3'],
    impact: ['metal-impact.mp3', 'heavy-thud.mp3'],
    explosion: ['explosion-small.mp3', 'explosion-big.mp3'],
    // Habilidades y magia
    skill: ['spell-cast.mp3'],
    fire: ['fireball.mp3'],
    ice: ['ice.mp3'],
    lightning: ['lightning.mp3'],
    laser: ['laser-shot.mp3', 'ray-gun.mp3'],
    laser1: ['laser-shot.mp3'],
    laser2: ['laser-heavy.mp3', 'ray-gun.mp3'],
    drain: ['teleport.mp3'],
    necrotic: ['lightning.mp3', 'laser-shot.mp3'],
    dark_god: ['explosion-big.mp3'],
    ultimate: ['energy-charge.mp3'],
    enemy_ultimate: ['laser-heavy.mp3', 'dragon-roar.mp3'],
    gacha_pull: ['portal.mp3', 'energy-charge.mp3'],
    // Curación, buffs y escudos
    heal: ['heal.mp3', 'health.mp3'],
    buff: ['gem.mp3', 'power-up.mp3'],
    powerup: ['power-up.mp3', 'gem.mp3'],
    upgrade: ['power-up.mp3', 'gem.mp3'],
    merge: ['power-up.mp3', 'gem.mp3'],
    sparkle: ['gem.mp3'],
    shield: ['shield-block.mp3', 'force-field.mp3'],
    // Debuffs y esquivas
    debuff: ['monster-growl.mp3', 'error.mp3'],
    whistle: ['whistle_1.wav', 'whistle_2.wav'],
    miss: ['dash.mp3'],
    // Botín
    coin: ['coin-bell.mp3', 'coin-glockenspiel.mp3', 'coin-drop.mp3'],
    loot: ['chest-open.mp3', 'coin-drop.mp3'],
    // Resultado del combate
    victory: ['victory.mp3', 'level-complete.mp3'],
    defeat: ['game-over.mp3'],
    // Cortina de escena y transición de menús
    baron: ['levelup.mp3'],
    curtain_close: ['dash.mp3'],
    curtain_clasp: ['tap.mp3'],
    curtain_open: ['menu-open.mp3', 'dash.mp3'],

    // Nombres individuales del pack: dan a cada héroe y a cada ataque su propio sonido
    sword: ['sword-swing.mp3'],
    slash: ['sword-swing.mp3', 'sword-clash.mp3'],
    clash: ['sword-clash.mp3'],
    punch: ['punch.mp3'],
    kick: ['kick.mp3'],
    bow: ['bow-shot.mp3'],
    arrow: ['arrow-hit.mp3'],
    thud: ['heavy-thud.mp3'],
    metal: ['metal-impact.mp3'],
    spear: ['heavy-thud.mp3', 'metal-impact.mp3'],
    shatter: ['glass-shatter.mp3'],
    pop: ['explosion-small.mp3'],
    boom: ['explosion-big.mp3'],
    zap: ['laser-shot.mp3'],
    beam: ['laser-heavy.mp3'],
    raygun: ['ray-gun.mp3'],
    charge: ['energy-charge.mp3'],
    field: ['force-field.mp3'],
    block: ['shield-block.mp3'],
    fall: ['body-fall.mp3'],
    bell: ['coin-bell.mp3'],
    gong: ['coin-glockenspiel.mp3'],
    crystal: ['gem.mp3'],
    hp: ['health.mp3'],
    potion: ['potion.mp3'],
    teleport: ['teleport.mp3'],
    portal: ['portal.mp3'],
    spell: ['spell-cast.mp3'],
    flame: ['fireball.mp3'],
    flame2: ['fireball.mp3', 'explosion-small.mp3'],
    frost: ['ice.mp3'],
    storm: ['lightning.mp3'],
    mend: ['heal.mp3'],
    growl: ['monster-growl.mp3'],
    roar: ['dragon-roar.mp3'],
    slime: ['slime.mp3'],
    jump: ['jump.mp3'],
    land: ['land.mp3'],
    dash: ['dash.mp3'],
    key: ['key.mp3'],
    chest: ['chest-open.mp3'],
    levelup: ['level-complete.mp3'],

    // Golpes de arma añadidos para el combate (CC0: spritepilot + bigsoundbank)
    airslash: ['sword-air.mp3'],
    draw_blade: ['sword-draw.mp3'],
    parry: ['parry.mp3'],
    armor: ['armor-hit.mp3'],
    axe: ['axe-hit.mp3'],
    dagger: ['dagger-stab.mp3'],
    combo: ['punch-combo.mp3'],
    hammer: ['hammer-smash.mp3'],
    whip: ['whip-crack.mp3'],
    cataclysm: ['explosion-big.mp3', 'laser-heavy.mp3'],
    fireball_cast: ['fireball.mp3', 'explosion-small.mp3'],
    // Fusión de cartas: campanilla celestial (Pixabay, licencia libre). El arpa es
    // más larga, así que sale de vez en cuando para no encadenar glissandos.
    celestial: ['celestial_twinkle.mp3', 'celestial_twinkle.mp3', 'celestial_harp.mp3'],

    // Araña Acorazada: cortes del diseño de sonido del Armored Spider de Demon's Souls
    // (chirrido, barrido, telaraña, bola de fuego, aliento, aterrizaje, daño y patas).
    arana_screech: ['arana/arana_screech.wav'],
    arana_web: ['arana/arana_web.wav'],
    arana_sweep: ['arana/arana_sweep.wav'],
    arana_fireball: ['arana/arana_fireball.wav'],
    arana_breath: ['arana/arana_breath.wav'],
    arana_fall_slam: ['arana/arana_fall_slam.wav'],
    arana_hurt: ['arana/arana_hurt.wav'],
    arana_climb: ['arana/arana_climb.wav'],
  };

  constructor() {
    if (typeof window !== 'undefined') {
      const handleFirstInteraction = () => {
        this.hasInteracted = true;
        this.ensureAudioCtx();
        if (this.shouldPlayBgm && this.bgm && !this.isMuted && this.bgm.paused) {
          this.bgm.play().catch(() => {});
        }
        window.removeEventListener('click', handleFirstInteraction);
        window.removeEventListener('pointerdown', handleFirstInteraction);
        window.removeEventListener('keydown', handleFirstInteraction);
        window.removeEventListener('touchstart', handleFirstInteraction);
      };
      window.addEventListener('click', handleFirstInteraction);
      window.addEventListener('pointerdown', handleFirstInteraction);
      window.addEventListener('keydown', handleFirstInteraction);
      window.addEventListener('touchstart', handleFirstInteraction);
    }
  }

  private ensureAudioCtx(): AudioContext | null {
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
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Initializes and plays the combat instrumental soundtrack:
   * "Blades of the Astral Gate" (/assets/audio/blades_of_the_astral_gate.mp3)
   */
  public initBGM(src: string = '/assets/audio/blades_of_the_astral_gate.mp3') {
    if (typeof window === 'undefined') return;
    try {
      this.currentBgmTrack = src;
      if (!this.bgm) {
        this.bgm = new Audio(src);
        this.bgm.loop = true;
        this.bgm.volume = this.isMuted ? 0 : this.volume * 0.45;
      } else if (this.bgm.src !== src && !this.bgm.src.endsWith(src)) {
        this.bgm.src = src;
        this.bgm.loop = true;
        this.bgm.volume = this.isMuted ? 0 : this.volume * 0.45;
      }
    } catch {
      // Audio instantiation restricted
    }
  }

  public playBGM() {
    this.shouldPlayBgm = true;
    if (!this.bgm) {
      this.initBGM(this.currentBgmTrack);
    }
    if (this.bgm && !this.isMuted) {
      this.bgm.volume = this.volume * 0.45;
      const promise = this.bgm.play();
      if (promise !== undefined) {
        promise.catch(() => {
          // Autoplay policy prevented playback before interaction; handled by user click listeners
        });
      }
    }
  }

  public pauseBGM() {
    this.shouldPlayBgm = false;
    if (this.bgm) {
      this.bgm.pause();
    }
  }

  public stopBGM() {
    this.shouldPlayBgm = false;
    if (this.bgm) {
      try {
        this.bgm.pause();
        this.bgm.currentTime = 0;
      } catch {}
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.bgm) {
      this.bgm.volume = this.isMuted ? 0 : this.volume * 0.45;
      if (this.isMuted) {
        this.bgm.pause();
      } else if (this.shouldPlayBgm) {
        this.bgm.play().catch(() => {});
      }
    }
    for (const listener of this.muteListeners) {
      try {
        listener(this.isMuted);
      } catch {
        // Ignorar errores de oyentes externos
      }
    }
    return this.isMuted;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public subscribeMute(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.bgm) {
      this.bgm.volume = this.isMuted ? 0 : this.volume * 0.45;
    }
  }

  /** Reproduce el efecto cartoon de una acción. Si el nombre no existe, no suena nada. */
  public playSFX(name: string, options?: SfxOptions) {
    if (this.isMuted) return;
    const variants = this.ASSET_SFX[name];
    if (!variants || variants.length === 0) return;
    const file = variants[Math.floor(Math.random() * variants.length)];
    const audioPath = file.includes('/') ? `/assets/audio/${file}` : `/assets/audio/cartoon/${file}`;
    this.playAssetAudio(audioPath, options);
  }

  /** Efecto táctil de sellado con cera azul hielo sobre pergamino (Web Audio API). */
  public playWaxSealStamp() {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.1, this.volume * 0.78), now);
    masterGain.connect(ctx.destination);

    // 1. Golpe grave de impacto del sello contra el pergamino y la mesa
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(195, now);
    thudOsc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.7, now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thudOsc.connect(thudGain);
    thudGain.connect(masterGain);
    thudOsc.start(now);
    thudOsc.stop(now + 0.15);

    // 2. Chasquido seco del mango del sello al presionar la cera
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(420, now + 0.008);
    popOsc.frequency.exponentialRampToValueAtTime(125, now + 0.065);
    popGain.gain.setValueAtTime(0.001, now + 0.008);
    popGain.gain.linearRampToValueAtTime(0.32, now + 0.015);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    popOsc.connect(popGain);
    popGain.connect(masterGain);
    popOsc.start(now + 0.008);
    popOsc.stop(now + 0.08);

    // 3. Textura cálida de papel/cera aplastada (ruido filtrado paso bajo)
    const squashSrc = ctx.createBufferSource();
    squashSrc.buffer = this.getNoiseBuffer(ctx);
    const squashFilter = ctx.createBiquadFilter();
    squashFilter.type = 'bandpass';
    squashFilter.frequency.setValueAtTime(650, now);
    squashFilter.Q.setValueAtTime(1.1, now);
    const squashGain = ctx.createGain();
    squashGain.gain.setValueAtTime(0.001, now);
    squashGain.gain.linearRampToValueAtTime(0.34, now + 0.012);
    squashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    squashSrc.connect(squashFilter);
    squashFilter.connect(squashGain);
    squashGain.connect(masterGain);
    squashSrc.start(now);
    squashSrc.stop(now + 0.1);

    // 4. Destello cristalino sutil por la cera azul hielo
    const chimes = [
      { freq: 1318.5, delay: 0.025, peak: 0.11, dur: 0.2 },
      { freq: 1975.5, delay: 0.045, peak: 0.075, dur: 0.24 },
    ];
    for (const c of chimes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.freq, now + c.delay);
      gain.gain.setValueAtTime(0.001, now + c.delay);
      gain.gain.linearRampToValueAtTime(c.peak, now + c.delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + c.delay + c.dur);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + c.delay);
      osc.stop(now + c.delay + c.dur + 0.02);
    }
  }

  /** Roce suave de pergamino al desplegarse o enrollarse (Web Audio API). */
  public playScrollSwipe(direction: 'unroll' | 'roll') {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, now);
    if (direction === 'unroll') {
      filter.frequency.setValueAtTime(750, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.19);
    } else {
      filter.frequency.setValueAtTime(1550, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.24);
    }

    const gain = ctx.createGain();
    const peak = Math.max(0.04, this.volume * 0.18);
    const dur = direction === 'unroll' ? 0.2 : 0.26;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private createWarmOverdriveCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const k = Math.max(1, amount);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
  }

  /** Efecto etéreo del Portal del Santuario al entrar en Draw (Web Audio API). */
  public playSanctumPortal(stage: 'close' | 'ignite' | 'enter', isHighTier = false) {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.06, this.volume * (isHighTier ? 0.56 : 0.42)), now);

    // Filtro paso bajo suave para evitar cualquier brillo estridente
    const warmLpf = ctx.createBiquadFilter();
    warmLpf.type = 'lowpass';
    warmLpf.frequency.setValueAtTime(isHighTier ? 2400 : 2100, now);
    masterGain.connect(warmLpf);
    warmLpf.connect(ctx.destination);

    if (stage === 'close') {
      // Resonancia grave de cámara + brisa mística
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(132, now);
      subOsc.frequency.exponentialRampToValueAtTime(52, now + 0.3);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.48, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      subOsc.connect(subGain);
      subGain.connect(masterGain);
      subOsc.start(now);
      subOsc.stop(now + 0.34);

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.getNoiseBuffer(ctx);
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(380, now);
      windFilter.frequency.exponentialRampToValueAtTime(860, now + 0.24);
      windFilter.Q.setValueAtTime(2.0, now);
      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.001, now);
      windGain.gain.linearRampToValueAtTime(0.22, now + 0.06);
      windGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start(now);
      windSrc.stop(now + 0.28);
      return;
    }

    if (stage === 'ignite') {
      // Cascada cristalina cálida (+ sobrecarga de reactor en SSR/UR)
      const freqs = isHighTier
        ? [220.0, 329.63, 440.0, 523.25, 659.25, 880.0, 1046.5]
        : [293.66, 392.0, 493.88, 659.25, 783.99, 987.77];
      freqs.forEach((freq, idx) => {
        const delay = idx * 0.024;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx < 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.001, now + delay);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.14, now + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + (isHighTier ? 0.52 : 0.36));
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now + delay);
        osc.stop(now + delay + (isHighTier ? 0.54 : 0.38));
      });

      if (isHighTier) {
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.createWarmOverdriveCurve(14);
        const rumbleOsc = ctx.createOscillator();
        const rumbleGain = ctx.createGain();
        rumbleOsc.type = 'sawtooth';
        rumbleOsc.frequency.setValueAtTime(78, now);
        rumbleOsc.frequency.exponentialRampToValueAtTime(148, now + 0.54);
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(420, now);
        rumbleGain.gain.setValueAtTime(0.001, now);
        rumbleGain.gain.linearRampToValueAtTime(0.36, now + 0.07);
        rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        rumbleOsc.connect(shaper);
        shaper.connect(lpf);
        lpf.connect(rumbleGain);
        rumbleGain.connect(masterGain);
        rumbleOsc.start(now);
        rumbleOsc.stop(now + 0.6);
      }
      return;
    }

    // stage === 'enter': destello de paso a través del portal luminoso
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = this.getNoiseBuffer(ctx);
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(isHighTier ? 380 : 520, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(isHighTier ? 1650 : 1450, now + 0.34);
    sweepFilter.Q.setValueAtTime(1.4, now);
    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(isHighTier ? 0.34 : 0.24, now + 0.04);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sweepSrc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(masterGain);
    sweepSrc.start(now);
    sweepSrc.stop(now + 0.38);

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(392.0, now);
    shimmer.frequency.exponentialRampToValueAtTime(isHighTier ? 880.0 : 783.99, now + 0.3);
    shimmerGain.gain.setValueAtTime(0.001, now);
    shimmerGain.gain.linearRampToValueAtTime(isHighTier ? 0.24 : 0.16, now + 0.03);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(masterGain);
    shimmer.start(now);
    shimmer.stop(now + 0.38);

    if (isHighTier) {
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(150, now);
      boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      boomGain.gain.setValueAtTime(0.001, now);
      boomGain.gain.linearRampToValueAtTime(0.62, now + 0.014);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      boomOsc.connect(boomGain);
      boomGain.connect(masterGain);
      boomOsc.start(now);
      boomOsc.stop(now + 0.46);
    }
  }

  /** Destello armónico cálido y limpio para cada luz del portal en invocaciones normales (R/SR). */
  public playSummonOrbStep(stepIndex: number) {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    // Escala pentatónica cálida sin agudos estridentes
    const notes = [
      261.63, // C4
      293.66, // D4
      329.63, // E4
      392.0,  // G4
      440.0,  // A4
      523.25, // C5
      587.33, // D5
      659.25, // E5
      783.99, // G5
      880.0,  // A5
      987.77, // B5
      1046.5, // C6
    ];
    const freq = notes[Math.max(0, Math.min(notes.length - 1, stepIndex))];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const peak = Math.max(0.03, this.volume * 0.13);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 0.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.32, now);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.27);
    overtone.stop(now + 0.27);
  }

  /** Pulso eléctrico sobrecargado por cada orbe en tiradas SSR/UR (sub-golpe + descarga + zumbido ascendente). */
  public playSummonOrbOverload(stepIndex: number, totalOrbs = 11) {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const progress = Math.max(0, Math.min(1, stepIndex / Math.max(1, totalOrbs - 1)));

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.08, this.volume * 0.52), now);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(1950, now);
    masterGain.connect(lpf);
    lpf.connect(ctx.destination);

    // 1. Golpe sub-grave sísmico al encenderse el orbe
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(125 + progress * 22, now);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.68, now + 0.014);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    subOsc.connect(subGain);
    subGain.connect(masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.4);

    // 2. Zumbido de reactor sobrecargado con saturación cálida durante la pausa de ~1s
    const baseFreq = 146.83 * Math.pow(1.06, stepIndex); // sube progresivamente de D3 a C4
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createWarmOverdriveCurve(16);

    const surgeOscA = ctx.createOscillator();
    const surgeOscB = ctx.createOscillator();
    const surgeFilter = ctx.createBiquadFilter();
    const surgeGain = ctx.createGain();

    surgeOscA.type = 'sawtooth';
    surgeOscA.frequency.setValueAtTime(baseFreq, now);
    surgeOscA.frequency.linearRampToValueAtTime(baseFreq * 1.12, now + 0.68);

    surgeOscB.type = 'triangle';
    surgeOscB.frequency.setValueAtTime(baseFreq * 1.498, now);
    surgeOscB.frequency.linearRampToValueAtTime(baseFreq * 1.65, now + 0.68);

    surgeFilter.type = 'lowpass';
    surgeFilter.frequency.setValueAtTime(520 + progress * 480, now);
    surgeFilter.frequency.exponentialRampToValueAtTime(1250 + progress * 420, now + 0.32);
    surgeFilter.frequency.exponentialRampToValueAtTime(380, now + 0.78);
    surgeFilter.Q.setValueAtTime(3.2, now);

    surgeGain.gain.setValueAtTime(0.001, now);
    surgeGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    surgeGain.gain.setValueAtTime(0.26, now + 0.35);
    surgeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    surgeOscA.connect(shaper);
    surgeOscB.connect(shaper);
    shaper.connect(surgeFilter);
    surgeFilter.connect(surgeGain);
    surgeGain.connect(masterGain);

    surgeOscA.start(now);
    surgeOscB.start(now);
    surgeOscA.stop(now + 0.82);
    surgeOscB.stop(now + 0.82);

    // 3. Crepitación de relámpago / arco eléctrico (2 chispazos filtrados sin agudos molestos)
    [0.01, 0.24].forEach((offset, bIdx) => {
      const arcSrc = ctx.createBufferSource();
      arcSrc.buffer = this.getNoiseBuffer(ctx);
      const arcFilter = ctx.createBiquadFilter();
      arcFilter.type = 'bandpass';
      arcFilter.frequency.setValueAtTime(bIdx === 0 ? 780 : 960, now + offset);
      arcFilter.frequency.exponentialRampToValueAtTime(340, now + offset + 0.22);
      arcFilter.Q.setValueAtTime(2.6, now + offset);
      const arcGain = ctx.createGain();
      arcGain.gain.setValueAtTime(0.001, now + offset);
      arcGain.gain.linearRampToValueAtTime(bIdx === 0 ? 0.38 : 0.22, now + offset + 0.012);
      arcGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
      arcSrc.connect(arcFilter);
      arcFilter.connect(arcGain);
      arcGain.connect(masterGain);
      arcSrc.start(now + offset);
      arcSrc.stop(now + offset + 0.26);
    });
  }

  /** Efecto sonoro AAA de giro 3D de carta, barrido ascendente cálido y acorde final sin estridencias. */
  public playCardRevealSweep(rarity: string) {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;

    const isHighTier = rarity === 'UR' || rarity === 'SSR';
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.05, this.volume * (isHighTier ? 0.46 : 0.32)), now);

    // Paso bajo maestro suave para eliminar frecuencias metálicas/estridentes
    const warmLpf = ctx.createBiquadFilter();
    warmLpf.type = 'lowpass';
    warmLpf.frequency.setValueAtTime(isHighTier ? 2200 : 1850, now);
    masterGain.connect(warmLpf);
    warmLpf.connect(ctx.destination);

    // 1. Giro rápido de carta (0.00s - 0.45s): brisa cálida + impacto grave en SSR/UR
    const spinSrc = ctx.createBufferSource();
    spinSrc.buffer = this.getNoiseBuffer(ctx);
    const spinFilter = ctx.createBiquadFilter();
    spinFilter.type = 'bandpass';
    spinFilter.frequency.setValueAtTime(380, now);
    spinFilter.frequency.exponentialRampToValueAtTime(isHighTier ? 1350 : 1120, now + 0.38);
    spinFilter.Q.setValueAtTime(1.5, now);
    const spinGain = ctx.createGain();
    spinGain.gain.setValueAtTime(0.001, now);
    spinGain.gain.linearRampToValueAtTime(isHighTier ? 0.28 : 0.2, now + 0.06);
    spinGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    spinSrc.connect(spinFilter);
    spinFilter.connect(spinGain);
    spinGain.connect(masterGain);
    spinSrc.start(now);
    spinSrc.stop(now + 0.45);

    if (isHighTier) {
      const entryDrop = ctx.createOscillator();
      const entryGain = ctx.createGain();
      entryDrop.type = 'sine';
      entryDrop.frequency.setValueAtTime(145, now);
      entryDrop.frequency.exponentialRampToValueAtTime(38, now + 0.3);
      entryGain.gain.setValueAtTime(0.001, now);
      entryGain.gain.linearRampToValueAtTime(0.54, now + 0.015);
      entryGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      entryDrop.connect(entryGain);
      entryGain.connect(masterGain);
      entryDrop.start(now);
      entryDrop.stop(now + 0.34);
    }

    // 2. Barrido ascendente de energía (0.56s - 1.18s)
    const burnStart = now + 0.56;
    const burnOsc = ctx.createOscillator();
    const burnGain = ctx.createGain();
    burnOsc.type = 'sine';
    burnOsc.frequency.setValueAtTime(220.0, burnStart);
    burnOsc.frequency.exponentialRampToValueAtTime(
      isHighTier ? 783.99 : 587.33,
      burnStart + 0.6
    );
    burnGain.gain.setValueAtTime(0.001, burnStart);
    burnGain.gain.linearRampToValueAtTime(isHighTier ? 0.24 : 0.18, burnStart + 0.16);
    burnGain.gain.exponentialRampToValueAtTime(0.001, burnStart + 0.64);
    burnOsc.connect(burnGain);
    burnGain.connect(masterGain);
    burnOsc.start(burnStart);
    burnOsc.stop(burnStart + 0.66);

    // 3. Acorde cálido de revelación al completar el barrido (1.18s)
    const hitStart = now + 1.18;
    if (isHighTier) {
      const hitSub = ctx.createOscillator();
      const hitSubGain = ctx.createGain();
      hitSub.type = 'sine';
      hitSub.frequency.setValueAtTime(132, hitStart);
      hitSub.frequency.exponentialRampToValueAtTime(35, hitStart + 0.45);
      hitSubGain.gain.setValueAtTime(0.001, hitStart);
      hitSubGain.gain.linearRampToValueAtTime(0.58, hitStart + 0.014);
      hitSubGain.gain.exponentialRampToValueAtTime(0.001, hitStart + 0.48);
      hitSub.connect(hitSubGain);
      hitSubGain.connect(masterGain);
      hitSub.start(hitStart);
      hitSub.stop(hitStart + 0.5);
    }

    const chord =
      rarity === 'UR'
        ? [293.66, 440.0, 587.33, 880.0, 1174.66]
        : rarity === 'SSR'
          ? [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5]
          : rarity === 'SR'
            ? [293.66, 440.0, 587.33, 739.99]
            : [261.63, 392.0, 523.25];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, hitStart + idx * 0.022);
      gain.gain.setValueAtTime(0.001, hitStart + idx * 0.022);
      gain.gain.linearRampToValueAtTime(
        Math.max(0.06, (isHighTier ? 0.2 : 0.14) - idx * 0.02),
        hitStart + idx * 0.022 + 0.022
      );
      gain.gain.exponentialRampToValueAtTime(0.001, hitStart + idx * 0.022 + (isHighTier ? 0.68 : 0.44));
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(hitStart + idx * 0.022);
      osc.stop(hitStart + idx * 0.022 + (isHighTier ? 0.72 : 0.46));
    });
  }

  /**
   * Intro Sombrior: sonido "shift!" rápido y orgánico cuando la pupila del ojo se desplaza.
   */
  public playSombriorPupilShift(direction: 'left' | 'right' | 'center' = 'left') {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const vol = Math.max(0.08, this.volume * 0.65);

    const master = ctx.createGain();
    master.gain.setValueAtTime(vol, now);
    master.connect(ctx.destination);

    // 1. Capa "shfft!" de aire/fricción filtrada con barrido rápido de frecuencia
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(3.2, now);
    if (direction === 'left') {
      bp.frequency.setValueAtTime(950, now);
      bp.frequency.exponentialRampToValueAtTime(2600, now + 0.095);
    } else if (direction === 'right') {
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(3100, now + 0.095);
    } else {
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(1050, now + 0.11);
    }

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.75, now + 0.018);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noiseSrc.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(master);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.14);

    // 2. Micro-deslizamiento tonal sutil que da cuerpo al movimiento de la pupila
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    if (direction === 'center') {
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
    } else {
      const base = direction === 'left' ? 460 : 540;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.085);
    }
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.22, now + 0.014);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.105);
    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.115);
  }

  /**
   * Intro Sombrior: sonido cristalino "¡clin!" al parpadear el ojo del logo.
   */
  public playSombriorBlinkClin(isFinal: boolean = false) {
    if (this.isMuted) return;
    const ctx = this.ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const vol = Math.max(0.08, this.volume * (isFinal ? 0.58 : 0.46));

    const master = ctx.createGain();
    master.gain.setValueAtTime(vol, now);
    master.connect(ctx.destination);

    // Armónicos cristalinos de campana/destello ("¡clin!")
    const partials = isFinal
      ? [
          { freq: 1760.0, amp: 0.34, dur: 0.54, delay: 0 },
          { freq: 2637.02, amp: 0.46, dur: 0.48, delay: 0.008 },
          { freq: 3520.0, amp: 0.28, dur: 0.42, delay: 0.015 },
          { freq: 5274.04, amp: 0.14, dur: 0.24, delay: 0.004 },
        ]
      : [
          { freq: 2093.0, amp: 0.42, dur: 0.34, delay: 0 },
          { freq: 3135.96, amp: 0.32, dur: 0.28, delay: 0.006 },
          { freq: 4186.01, amp: 0.16, dur: 0.18, delay: 0.002 },
        ];

    partials.forEach(({ freq, amp, dur, delay }) => {
      const start = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  /**
   * SFX de combate: aplica el tono propio del personaje y un pequeño desvío aleatorio
   * para que dos golpes seguidos del mismo ataque no suenen idénticos.
   */
  public playCombatSFX(name: string, options?: SfxOptions) {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playSFX(name, {
      rate: (options?.rate ?? 1) * jitter,
      volume: options?.volume,
    });
  }

  private playAssetAudio(src: string, options?: SfxOptions) {
    try {
      const audio = new Audio(src);
      const rate = Math.max(0.5, Math.min(2, options?.rate ?? 1));
      if (Math.abs(rate - 1) > 0.001) {
        audio.playbackRate = rate;
        disablePitchPreservation(audio);
      }
      audio.volume = Math.min(1, this.volume * 0.85 * (options?.volume ?? 1));
      const promise = audio.play();
      if (promise !== undefined) {
        promise.catch(() => {
          // Sin respaldo sintetizado: el navegador bloqueó el audio o el archivo no cargó
        });
      }
    } catch {
      // Audio restringido
    }
  }
}

export const sound = new SoundService();
