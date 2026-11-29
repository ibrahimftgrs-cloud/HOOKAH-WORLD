// Procedural Web Audio API sound engine for Royal Majlis 3D Hookah Lounge
// Synthesizes ambient lo-fi lounge music, spatial ASMR stage SFX, and rain/room ambience.

import { AudioSettings, WeatherModeId } from '../types/hookah';

class LoungeSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;

  private settings: AudioSettings = {
    master: 0.85,
    music: 0.55,
    sfx: 0.85,
    ambience: 0.5,
  };

  private musicPlaying = false;
  private musicTimer: number | null = null;
  private chordStep = 0;

  private weatherMode: WeatherModeId = 'clear';
  private roomAmbienceEnabled = false;
  private rainNodes: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    dropTimer: number;
  } | null = null;
  private roomNodes: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;

  private inhaleNodes: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
    bubbleTimer: number;
  } | null = null;

  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.master;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.music * 0.36;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfx * 0.92;
      this.sfxGain.connect(this.masterGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.settings.ambience * 0.42;
      this.ambienceGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 3.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Subtle pink-ish warmth blended with crisp white noise
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = white * 0.65 + lastOut * 1.4;
    }
    return buffer;
  }

  private connectWithPan(node: AudioNode, pan = 0): void {
    if (!this.ctx || !this.sfxGain) return;
    const clampedPan = Math.max(-0.95, Math.min(0.95, pan));
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(clampedPan) > 0.02) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = clampedPan;
      node.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      node.connect(this.sfxGain);
    }
  }

  public getVolumes(): AudioSettings {
    return { ...this.settings };
  }

  public setVolumes(next: AudioSettings): void {
    this.settings = { ...next };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(next.master, now, 0.04);
    this.musicGain?.gain.setTargetAtTime(next.music * 0.36, now, 0.05);
    this.sfxGain?.gain.setTargetAtTime(next.sfx * 0.92, now, 0.04);
    this.ambienceGain?.gain.setTargetAtTime(next.ambience * 0.42, now, 0.06);
  }

  public isMusicActive(): boolean {
    return this.musicPlaying;
  }

  public toggleMusic(): boolean {
    if (this.musicPlaying) {
      this.stopMusic();
      this.setRoomAmbience(false);
    } else {
      this.startMusic();
      this.setRoomAmbience(true);
    }
    return this.musicPlaying;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicPlaying) return;
    this.musicPlaying = true;
    this.scheduleChordCycle();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public setRoomAmbience(enabled: boolean): void {
    this.roomAmbienceEnabled = enabled;
    if (!enabled) {
      if (this.roomNodes && this.ctx) {
        const { source, gain } = this.roomNodes;
        const now = this.ctx.currentTime;
        gain.gain.setTargetAtTime(0.0001, now, 0.15);
        try {
          source.stop(now + 0.45);
        } catch {
          // ignore
        }
        this.roomNodes = null;
      }
      return;
    }

    if (this.roomNodes) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now);

    this.roomNodes = { source: src, filter, gain };
  }

  public syncWeatherAmbience(weather: WeatherModeId, userInteracted = false): void {
    const prev = this.weatherMode;
    this.weatherMode = weather;
    if (weather === 'clear') {
      if (this.rainNodes && this.ctx) {
        const { source, gain, dropTimer } = this.rainNodes;
        window.clearInterval(dropTimer);
        const now = this.ctx.currentTime;
        gain.gain.setTargetAtTime(0.0001, now, 0.15);
        try {
          source.stop(now + 0.5);
        } catch {
          // ignore
        }
        this.rainNodes = null;
      }
      return;
    }

    // Avoid creating AudioContext before user gesture unless already running
    if (!this.ctx && !userInteracted && !this.musicPlaying && !this.roomAmbienceEnabled) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || !this.noiseBuffer) return;

    const targetGain = weather === 'storm' ? 0.34 : 0.2;
    const targetCutoff = weather === 'storm' ? 1650 : 1180;

    if (this.rainNodes) {
      const now = ctx.currentTime;
      this.rainNodes.filter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
      this.rainNodes.gain.gain.setTargetAtTime(targetGain, now, 0.25);
      return;
    }

    if (prev !== weather || !this.rainNodes) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(targetCutoff, now);
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.5);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambienceGain);
      src.start(now);

      const dropTimer = window.setInterval(() => {
        if (!this.ctx || !this.ambienceGain || this.weatherMode === 'clear') return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        osc.type = 'sine';
        const f = 900 + Math.random() * 1400;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.04);
        dGain.gain.setValueAtTime(0.025, t);
        dGain.gain.exponentialRampToValueAtTime(0.0004, t + 0.045);

        if (typeof this.ctx.createStereoPanner === 'function') {
          const panner = this.ctx.createStereoPanner();
          panner.pan.value = (Math.random() - 0.5) * 1.5;
          osc.connect(dGain);
          dGain.connect(panner);
          panner.connect(this.ambienceGain);
        } else {
          osc.connect(dGain);
          dGain.connect(this.ambienceGain);
        }
        osc.start(t);
        osc.stop(t + 0.05);
      }, 280);

      this.rainNodes = { source: src, filter, gain, dropTimer };
    }
  }

  public playDistantThunder(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 2.2);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.ambienceGain);
    src.start(now, 0, 2.45);
  }

  private scheduleChordCycle(): void {
    if (!this.musicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    const chords = [
      [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
      [130.81, 196.0, 246.94, 293.66, 349.23], // Cmaj9
      [116.54, 174.61, 220.0, 261.63, 329.63], // Bbmaj9
      [110.0, 164.81, 207.65, 261.63, 329.63], // A7alt
    ];

    const chord = chords[this.chordStep % chords.length];
    this.chordStep++;

    const now = ctx.currentTime;
    const duration = 3.8;

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const subGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(400, now + duration);

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.06, now + 0.35);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(filter);
      filter.connect(subGain);
      subGain.connect(this.musicGain!);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    // Soft Oud-like plucked shimmer
    const pluckDelay = 1.4;
    const melodyFreq = chord[2 + (this.chordStep % 3)] * 2;
    const pluckOsc = ctx.createOscillator();
    const pluckGain = ctx.createGain();
    pluckOsc.type = 'triangle';
    pluckOsc.frequency.setValueAtTime(melodyFreq, now + pluckDelay);
    pluckGain.gain.setValueAtTime(0.0001, now + pluckDelay);
    pluckGain.gain.linearRampToValueAtTime(0.04, now + pluckDelay + 0.02);
    pluckGain.gain.exponentialRampToValueAtTime(0.0005, now + pluckDelay + 1.3);
    pluckOsc.connect(pluckGain);
    pluckGain.connect(this.musicGain);
    pluckOsc.start(now + pluckDelay);
    pluckOsc.stop(now + pluckDelay + 1.35);

    this.musicTimer = window.setTimeout(() => this.scheduleChordCycle(), 3500);
  }

  public playGlassClink(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [1720, 2610, 3940].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + Math.random() * 40, now);
      gain.gain.setValueAtTime(0.09 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36 - i * 0.06);
      osc.connect(gain);
      this.connectWithPan(gain, pan);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  public playWaterFill(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(1180, now + 0.9);
    filter.Q.value = 3.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    src.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan);
    src.start(now);
    src.stop(now + 1.0);

    for (let i = 0; i < 6; i++) {
      const t = now + 0.1 + i * 0.13;
      const osc = ctx.createOscillator();
      const bGain = ctx.createGain();
      osc.type = 'sine';
      const baseF = 260 + i * 55 + Math.random() * 60;
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.9, t + 0.07);
      bGain.gain.setValueAtTime(0.06, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(bGain);
      this.connectWithPan(bGain, pan);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  public playGrommetSnap(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.11);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    this.connectWithPan(gain, pan);
    osc.start(now);
    osc.stop(now + 0.15);

    const ring = ctx.createOscillator();
    const rGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(820, now + 0.03);
    rGain.gain.setValueAtTime(0.08, now + 0.03);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    ring.connect(rGain);
    this.connectWithPan(rGain, pan);
    ring.start(now + 0.03);
    ring.stop(now + 0.32);
  }

  public playTobaccoPinch(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150 + Math.random() * 450, now);
    filter.Q.value = 1.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan);
    src.start(now, Math.random() * 0.5, 0.2);
  }

  public playFoilCrinkle(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.04;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2900 + Math.random() * 1400, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      src.connect(hp);
      hp.connect(gain);
      this.connectWithPan(gain, pan);
      src.start(t, Math.random() * 0.8, 0.1);
    }
  }

  public playNeedlePoke(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1520 + Math.random() * 260, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.04);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    this.connectWithPan(gain, pan);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCoalClack(pan = -0.35): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(940, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.05);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    this.connectWithPan(gain, pan);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCoalSizzle(quickLight = false, pan = -0.45): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.setValueAtTime(quickLight ? 2400 : 3500, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(quickLight ? 0.22 : 0.13, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (quickLight ? 0.7 : 0.45));

    src.connect(bp);
    bp.connect(gain);
    this.connectWithPan(gain, pan);
    src.start(now, Math.random() * 0.4, 0.75);
  }

  public startInhaleBubble(pan = 0.08): void {
    if (this.inhaleNodes) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(410, now);
    filter.Q.value = 4.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.08);

    src.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan);
    src.start(now);

    const bubbleTimer = window.setInterval(() => {
      if (!this.ctx || !this.sfxGain) return;
      const t = this.ctx.currentTime;
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      const startF = 175 + Math.random() * 210;
      bOsc.frequency.setValueAtTime(startF, t);
      bOsc.frequency.exponentialRampToValueAtTime(startF * 2.2, t + 0.055);
      bGain.gain.setValueAtTime(0.11, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      bOsc.connect(bGain);
      this.connectWithPan(bGain, (Math.random() - 0.5) * 0.15);
      bOsc.start(t);
      bOsc.stop(t + 0.07);
    }, 62);

    this.inhaleNodes = { source: src, filter, gain, bubbleTimer };
  }

  public stopInhaleBubble(): void {
    if (!this.inhaleNodes || !this.ctx) return;
    const { source, gain, bubbleTimer } = this.inhaleNodes;
    window.clearInterval(bubbleTimer);
    const now = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    try {
      source.stop(now + 0.11);
    } catch {
      // Ignore already stopped
    }
    this.inhaleNodes = null;
  }

  public playExhaleWhoosh(pan = 0.42): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1050, now);
    lp.frequency.exponentialRampToValueAtTime(210, now + 1.1);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    src.connect(lp);
    lp.connect(gain);
    this.connectWithPan(gain, pan);
    src.start(now, 0, 1.3);
  }

  public playPurgeWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    [-0.35, 0.35].forEach((panSide) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750, now);
      bp.frequency.exponentialRampToValueAtTime(540, now + 0.42);
      bp.Q.value = 1.7;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      src.connect(bp);
      bp.connect(gain);
      this.connectWithPan(gain, panSide);
      src.start(now, 0.2, 0.5);
    });
  }

  public playDiscoveryChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66]; // Dmaj7 shimmer
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0006, t + 0.65);
      osc.connect(gain);
      this.connectWithPan(gain, (idx - 1.5) * 0.18);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playRingPop(pan = 0.36): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165 + i * 25, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.055);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      this.connectWithPan(gain, pan);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playDropSplash(pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    this.connectWithPan(gain, pan);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export const soundEngine = new LoungeSoundEngine();
