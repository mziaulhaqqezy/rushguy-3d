import type { EmoteType, RedLightPhase } from '../../shared/types';

type MusicMood = 'none' | 'menu' | 'race' | 'survival' | 'podium';

class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public muted = false;
  private masterVol = 0.85;
  private musicVol = 0.55;
  private sfxVol = 0.8;
  private currentMood: MusicMood = 'none';
  private desiredMood: MusicMood = 'menu';
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private unlocked = false;

  constructor() {
    const unlock = () => {
      if (this.unlocked) return;
      this.unlocked = true;
      this.ensureContext();
      if (!this.muted && this.desiredMood !== 'none') {
        this.startMusicLoop(this.desiredMood);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.42;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol * 0.9;
      this.sfxGain.connect(this.masterGain);

      // Reusable white noise buffer for whooshes & percussion
      const length = this.ctx.sampleRate * 0.6;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public applyVolumes(masterPct: number, musicPct: number, sfxPct: number): void {
    this.masterVol = Math.max(0, Math.min(1, masterPct / 100));
    this.musicVol = Math.max(0, Math.min(1, musicPct / 100));
    this.sfxVol = Math.max(0, Math.min(1, sfxPct / 100));
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, now, 0.03);
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this.musicVol * 0.42, now, 0.03);
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.9, now, 0.03);
      }
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusicLoop();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      }
    } else {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.masterVol, ctx.currentTime, 0.03);
      }
      if (this.desiredMood !== 'none') {
        this.startMusicLoop(this.desiredMood);
      }
    }
    return this.muted;
  }

  public setMusicMood(mood: MusicMood): void {
    this.desiredMood = mood;
    if (this.muted || !this.unlocked) return;
    if (mood === 'none') {
      this.stopMusicLoop();
      return;
    }
    if (this.currentMood !== mood) {
      this.startMusicLoop(mood);
    }
  }

  private stopMusicLoop(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentMood = 'none';
  }

  private startMusicLoop(mood: MusicMood): void {
    this.stopMusicLoop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.currentMood = mood;
    this.stepIndex = 0;

    // Tempo & patterns per game phase
    const bpm = mood === 'race' ? 136 : mood === 'survival' ? 148 : mood === 'podium' ? 124 : 110;
    const stepMs = (60 / bpm / 2) * 1000; // eighth notes

    // Frequencies (Hz)
    const menuLead = [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25, 440, 0, 523.25, 587.33, 659.25, 0, 587.33, 0];
    const menuBass = [130.81, 0, 0, 130.81, 146.83, 0, 0, 146.83, 110.0, 0, 0, 110.0, 196.0, 0, 146.83, 0];

    const raceLead = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 1046.5, 0, 783.99, 659.25];
    const raceBass = [130.81, 0, 196.0, 0, 174.61, 0, 130.81, 0, 146.83, 0, 196.0, 0, 130.81, 146.83, 164.81, 196.0];

    const survLead = [587.33, 0, 698.46, 880, 783.99, 0, 698.46, 659.25, 587.33, 659.25, 698.46, 880, 987.77, 880, 783.99, 698.46];
    const survBass = [146.83, 146.83, 0, 146.83, 174.61, 0, 164.81, 0, 146.83, 0, 110.0, 0, 130.81, 146.83, 164.81, 174.61];

    const podiumLead = [523.25, 659.25, 783.99, 1046.5, 0, 783.99, 880, 1046.5, 783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0];
    const podiumBass = [130.81, 0, 196.0, 0, 174.61, 0, 220.0, 0, 196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0];

    const lead = mood === 'race' ? raceLead : mood === 'survival' ? survLead : mood === 'podium' ? podiumLead : menuLead;
    const bass = mood === 'race' ? raceBass : mood === 'survival' ? survBass : mood === 'podium' ? podiumBass : menuBass;

    const tick = () => {
      if (this.muted || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.stepIndex % lead.length;
      const note = lead[idx];
      const bassNote = bass[idx];

      if (note > 0) {
        this.playMusicVoice(note, now, 0.14, 'triangle', mood === 'menu' ? 0.18 : 0.24);
      }
      if (bassNote > 0) {
        this.playMusicVoice(bassNote, now, 0.18, 'sine', 0.34);
      }

      // Light kick on beats 0, 4, 8, 12 and hi-hat offbeats in gameplay
      if (idx % 4 === 0) {
        this.playKick(now, mood === 'menu' ? 0.14 : 0.24);
      } else if (mood !== 'menu' && idx % 2 === 1) {
        this.playHat(now, 0.055);
      }

      this.stepIndex++;
    };

    tick();
    this.stepTimer = window.setInterval(tick, stepMs);
  }

  private playMusicVoice(freq: number, startAt: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(vol, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  }

  private playKick(startAt: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, startAt);
    osc.frequency.exponentialRampToValueAtTime(42, startAt + 0.09);
    gain.gain.setValueAtTime(vol, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.11);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startAt);
    osc.stop(startAt + 0.12);
  }

  private playHat(startAt: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(startAt);
    src.stop(startAt + 0.05);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.16,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, freqEnd), start + duration);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, filterType: BiquadFilterType, vol: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public footstep(): void {
    const pitch = 150 + Math.random() * 45;
    this.playTone(pitch, pitch * 0.65, 0.045, 'triangle', 0.055);
  }

  public land(): void {
    this.playTone(130, 52, 0.09, 'sine', 0.16);
    this.playNoise(0.06, 650, 'lowpass', 0.08);
  }

  public jump(): void {
    this.playTone(250, 620, 0.16, 'triangle', 0.2);
    this.playTone(380, 760, 0.12, 'sine', 0.1, 0.02);
  }

  public dive(): void {
    this.playTone(520, 175, 0.22, 'sawtooth', 0.12);
    this.playNoise(0.22, 1600, 'bandpass', 0.16);
  }

  public bump(): void {
    this.playTone(220, 78, 0.16, 'triangle', 0.25);
    this.playTone(440, 260, 0.14, 'sine', 0.16, 0.02);
  }

  public hexStep(): void {
    const pitch = 740 + Math.random() * 120;
    this.playTone(pitch, pitch * 0.85, 0.075, 'triangle', 0.11);
  }

  public checkpoint(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.18, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.18, 0.07);
    this.playTone(783.99, 783.99, 0.22, 'triangle', 0.2, 0.14);
  }

  public arenaReveal(): void {
    this.playNoise(0.26, 900, 'bandpass', 0.12);
    this.playTone(261.63, 261.63, 0.35, 'triangle', 0.14, 0.04);
    this.playTone(329.63, 329.63, 0.35, 'triangle', 0.14, 0.08);
    this.playTone(392.0, 392.0, 0.42, 'triangle', 0.16, 0.12);
    this.playTone(523.25, 523.25, 0.48, 'sine', 0.15, 0.16);
  }

  public countdown(go = false): void {
    if (go) {
      this.playTone(523.25, 523.25, 0.28, 'triangle', 0.22, 0);
      this.playTone(659.25, 659.25, 0.28, 'triangle', 0.2, 0);
      this.playTone(1046.5, 1046.5, 0.36, 'sine', 0.22, 0.02);
    } else {
      this.playTone(440, 440, 0.13, 'triangle', 0.18);
    }
  }

  public qualified(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.2, 'triangle', 0.2, idx * 0.075);
    });
  }

  public eliminated(): void {
    this.playTone(340, 140, 0.28, 'sawtooth', 0.14, 0);
    this.playTone(210, 95, 0.34, 'triangle', 0.16, 0.12);
  }

  public win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.24, 'triangle', 0.2, idx * 0.095);
    });
  }

  public click(): void {
    this.playTone(540, 680, 0.045, 'triangle', 0.09);
  }

  public boing(): void {
    this.playTone(190, 740, 0.28, 'sine', 0.24, 0);
    this.playTone(280, 920, 0.22, 'triangle', 0.14, 0.03);
  }

  public glassBreak(): void {
    this.playNoise(0.24, 3400, 'highpass', 0.22);
    this.playTone(1650, 980, 0.09, 'triangle', 0.14, 0);
    this.playTone(2150, 1280, 0.11, 'sine', 0.12, 0.04);
    this.playTone(1380, 720, 0.12, 'triangle', 0.1, 0.08);
  }

  public nitro(): void {
    this.playNoise(0.38, 1200, 'bandpass', 0.2);
    this.playTone(220, 880, 0.34, 'sawtooth', 0.13, 0);
    this.playTone(440, 1180, 0.3, 'triangle', 0.12, 0.04);
  }

  public zap(): void {
    this.playTone(720, 140, 0.24, 'sawtooth', 0.18, 0);
    this.playNoise(0.18, 2200, 'bandpass', 0.18);
  }

  public redLightCue(phase: RedLightPhase): void {
    if (phase === 'green') {
      this.playTone(523.25, 783.99, 0.18, 'triangle', 0.2, 0);
      this.playTone(783.99, 1046.5, 0.22, 'sine', 0.18, 0.08);
    } else if (phase === 'yellow') {
      this.playTone(620, 620, 0.1, 'triangle', 0.16, 0);
      this.playTone(620, 620, 0.1, 'triangle', 0.16, 0.16);
    } else {
      this.playTone(310, 185, 0.34, 'sawtooth', 0.2, 0);
      this.playTone(220, 145, 0.34, 'square', 0.12, 0.04);
    }
  }

  public emote(type: EmoteType, volumeScale = 1): void {
    const v = Math.max(0.2, Math.min(1, volumeScale));
    if (type === 'wave') {
      this.playTone(523.25, 659.25, 0.12, 'triangle', 0.16 * v, 0);
      this.playTone(659.25, 880, 0.16, 'sine', 0.18 * v, 0.09);
    } else if (type === 'taunt') {
      // Cheeky teasing staccato laugh motif
      const notes = [622.25, 523.25, 622.25, 783.99];
      notes.forEach((f, i) => {
        this.playTone(f, f * 0.96, 0.09, 'sawtooth', 0.11 * v, i * 0.085);
      });
    } else if (type === 'dance') {
      // Upbeat funky groove arpeggio
      const notes = [440, 554.37, 659.25, 880, 659.25];
      notes.forEach((f, i) => {
        this.playTone(f, f * 1.02, 0.1, 'triangle', 0.15 * v, i * 0.08);
      });
    } else if (type === 'flex') {
      // Bold heroic power chord fanfare
      this.playTone(392, 523.25, 0.16, 'sawtooth', 0.11 * v, 0);
      this.playTone(523.25, 783.99, 0.28, 'triangle', 0.18 * v, 0.1);
      this.playTone(659.25, 1046.5, 0.28, 'sine', 0.14 * v, 0.12);
    } else if (type === 'cry') {
      // Comedic descending wah-wah
      this.playTone(466.16, 415.3, 0.18, 'triangle', 0.14 * v, 0);
      this.playTone(415.3, 349.23, 0.22, 'triangle', 0.14 * v, 0.17);
      this.playTone(349.23, 277.18, 0.32, 'sine', 0.14 * v, 0.35);
    } else if (type === 'clap') {
      // Crisp triple applause
      const ctx = this.ensureContext();
      if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
      [0, 0.12, 0.24].forEach((delay) => {
        const start = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer!;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, start);
        filter.Q.value = 1.6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.22 * v, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain!);
        src.start(start);
        src.stop(start + 0.1);
      });
    }
  }
}

export const soundFX = new SoundFX();
