// Procedural Web Audio API sound engine for Majlis Hookah Lounge
// Synthesizes ambient lo-fi lounge chords and tactile stage SFX with zero external audio assets.

class LoungeSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicPlaying = false;
  private musicTimer: number | null = null;
  private chordStep = 0;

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
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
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
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public isMusicActive(): boolean {
    return this.musicPlaying;
  }

  public toggleMusic(): boolean {
    if (this.musicPlaying) {
      this.stopMusic();
    } else {
      this.startMusic();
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

  private scheduleChordCycle(): void {
    if (!this.musicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    // Warm nocturnal D-Dorian / Hijaz-tinged lo-fi lounge progression
    const chords = [
      [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
      [130.81, 196.0, 246.94, 293.66, 349.23], // Cmaj9
      [116.54, 174.61, 220.0, 261.63, 329.63], // Bbmaj9
      [110.0, 164.81, 207.65, 261.63, 329.63], // A7alt/warm
    ];

    const chord = chords[this.chordStep % chords.length];
    this.chordStep++;

    const now = ctx.currentTime;
    const duration = 3.8;

    // Warm Rhodes-like electric piano pad
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const subGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + duration);

      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.065, now + 0.35);
      subGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(filter);
      filter.connect(subGain);
      subGain.connect(this.musicGain!);

      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    // Subtle oud/kalimba plucked harmonic accent
    const pluckDelay = 1.45;
    const melodyFreq = chord[2 + (this.chordStep % 3)] * 2;
    const pluckOsc = ctx.createOscillator();
    const pluckGain = ctx.createGain();
    pluckOsc.type = 'triangle';
    pluckOsc.frequency.setValueAtTime(melodyFreq, now + pluckDelay);
    pluckGain.gain.setValueAtTime(0.0001, now + pluckDelay);
    pluckGain.gain.linearRampToValueAtTime(0.045, now + pluckDelay + 0.02);
    pluckGain.gain.exponentialRampToValueAtTime(0.0005, now + pluckDelay + 1.4);
    pluckOsc.connect(pluckGain);
    pluckGain.connect(this.musicGain);
    pluckOsc.start(now + pluckDelay);
    pluckOsc.stop(now + pluckDelay + 1.45);

    this.musicTimer = window.setTimeout(() => this.scheduleChordCycle(), 3500);
  }

  public playGlassClink(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [1680, 2540, 3890].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + Math.random() * 40, now);
      gain.gain.setValueAtTime(0.09 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.38 - i * 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  }

  public playWaterFill(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // Gentle liquid cascade
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.9);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.05);

    // Bubble pops
    for (let i = 0; i < 6; i++) {
      const t = now + 0.12 + i * 0.13;
      const osc = ctx.createOscillator();
      const bGain = ctx.createGain();
      osc.type = 'sine';
      const baseF = 280 + i * 55 + Math.random() * 60;
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.9, t + 0.07);
      bGain.gain.setValueAtTime(0.06, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(bGain);
      bGain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  public playGrommetSnap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Rubber pop + ceramic resonance
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.11);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    const ring = ctx.createOscillator();
    const rGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(760, now + 0.03);
    rGain.gain.setValueAtTime(0.08, now + 0.03);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    ring.connect(rGain);
    rGain.connect(this.sfxGain);
    ring.start(now + 0.03);
    ring.stop(now + 0.35);
  }

  public playTobaccoPinch(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200 + Math.random() * 400, now);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.5, 0.2);
  }

  public playFoilCrinkle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.045;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800 + Math.random() * 1400, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t, Math.random() * 0.8, 0.11);
    }
  }

  public playNeedlePoke(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCoalClack(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCoalSizzle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.setValueAtTime(3400, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.4, 0.5);
  }

  public startInhaleBubble(): void {
    if (this.inhaleNodes) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, now);
    filter.Q.value = 4.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);

    const bubbleTimer = window.setInterval(() => {
      if (!this.ctx || !this.sfxGain) return;
      const t = this.ctx.currentTime;
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      const startF = 160 + Math.random() * 180;
      bOsc.frequency.setValueAtTime(startF, t);
      bOsc.frequency.exponentialRampToValueAtTime(startF * 2.1, t + 0.065);
      bGain.gain.setValueAtTime(0.09, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      bOsc.connect(bGain);
      bGain.connect(this.sfxGain);
      bOsc.start(t);
      bOsc.stop(t + 0.08);
    }, 85);

    this.inhaleNodes = { source: src, filter, gain, bubbleTimer };
  }

  public stopInhaleBubble(): void {
    if (!this.inhaleNodes || !this.ctx) return;
    const { source, gain, bubbleTimer } = this.inhaleNodes;
    window.clearInterval(bubbleTimer);
    const now = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    try {
      source.stop(now + 0.14);
    } catch {
      // Ignore already stopped
    }
    this.inhaleNodes = null;
  }

  public playExhaleWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.85);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, 0, 1.0);
  }

  public playPurgeWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(500, now + 0.35);
    bp.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, 0.2, 0.45);
  }
}

export const soundEngine = new LoungeSoundEngine();
