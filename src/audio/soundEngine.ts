import type { GameSettings, VoiceProfileId } from '../types/game';
import { VOICE_PROFILES } from '../data/customization';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private tensionGain: GainNode | null = null;
  private ambientStarted = false;
  private lastFootstepAt = 0;
  private lastHeartbeatAt = 0;
  private settings: GameSettings = {
    masterVolume: 0.72,
    musicVolume: 0.5,
    sfxVolume: 0.75,
    textSpeed: 'normal',
    mouseSensitivity: 1.0,
    invertY: false,
    showControlsHint: true,
    graphicsQuality: 'high',
    brightness: 1,
    fovOffset: 0,
    showFps: false,
  };

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, now, 0.08);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.25, now, 0.12);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume * 0.5, now, 0.08);
  }

  public ensureInit(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.masterGain.gain.value = this.settings.masterVolume;
    this.musicGain.gain.value = this.settings.musicVolume * 0.25;
    this.sfxGain.gain.value = this.settings.sfxVolume * 0.5;

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    this.startAmbient();
  }

  private startAmbient(): void {
    if (!this.ctx || !this.musicGain || this.ambientStarted) return;
    this.ambientStarted = true;

    // Gentle haunting Japanese minor-interval pad
    const freqs = [146.83, 220.0, 261.63]; // D3, A3, C4
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(this.musicGain);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = f === 146.83 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = f === 146.83 ? 0.16 : 0.06;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.ambientOscs.push(osc);
    }

    // Tension dissonant bowed layer (volume controlled dynamically by proximity & chapter)
    this.tensionGain = this.ctx.createGain();
    this.tensionGain.gain.value = 0.0001;
    const tFilter = this.ctx.createBiquadFilter();
    tFilter.type = 'bandpass';
    tFilter.frequency.value = 540;
    tFilter.Q.value = 2.4;
    this.tensionGain.connect(tFilter);
    tFilter.connect(this.musicGain);

    const tOsc1 = this.ctx.createOscillator();
    tOsc1.type = 'sawtooth';
    tOsc1.frequency.value = 138.59; // C#3 subtle dissonance against D3
    const tOsc2 = this.ctx.createOscillator();
    tOsc2.type = 'sawtooth';
    tOsc2.frequency.value = 277.18;
    const tSub = this.ctx.createGain();
    tSub.gain.value = 0.12;
    tOsc1.connect(tSub);
    tOsc2.connect(tSub);
    tSub.connect(this.tensionGain);
    tOsc1.start();
    tOsc2.start();
    this.ambientOscs.push(tOsc1, tOsc2);
  }

  public updateTension(tensionLevel: number): void {
    // tensionLevel: 0 (calm) to 1 (intense stalking / late chapter)
    if (!this.ctx || !this.tensionGain) return;
    const clamped = Math.max(0, Math.min(1, tensionLevel));
    this.tensionGain.gain.setTargetAtTime(0.0001 + clamped * 0.42, this.ctx.currentTime, 0.35);

    if (clamped > 0.45) {
      const nowMs = performance.now();
      const beatInterval = 1150 - clamped * 520;
      if (nowMs - this.lastHeartbeatAt > beatInterval) {
        this.lastHeartbeatAt = nowMs;
        this.playHeartbeat(clamped * 0.55);
      }
    }
  }

  public playHeartbeat(intensity = 0.4): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const beat = (offset: number, peak: number) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.16);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak * intensity, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.25);
    };
    beat(0, 0.42);
    beat(0.19, 0.26);
  }

  public playFootstep(indoor = false): void {
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 380) return;
    this.lastFootstepAt = nowMs;
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.06);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = indoor ? 420 : 680 + Math.random() * 140;
    filter.Q.value = indoor ? 1.8 : 1.0;

    const gain = this.ctx.createGain();
    gain.gain.value = indoor ? 0.14 : 0.11;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playNotification(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const tones = [880, 1174.66];
    tones.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + idx * 0.095;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playRingtone(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.42;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.setValueAtTime(523.25, t + 0.14);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    }
  }

  public playDoor(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.24);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playClue(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.08;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playVoiceBlip(profileId: VoiceProfileId = 'soft', eerie = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const profile = VOICE_PROFILES.find((v) => v.id === profileId) ?? VOICE_PROFILES[0];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = eerie ? 'triangle' : 'sine';
    const base = profile.freq * (eerie ? 0.88 : 1.0);
    osc.frequency.setValueAtTime(base + (Math.random() - 0.5) * 42, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(eerie ? 0.05 : 0.036, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playCoin(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [2240, 2980].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + i * 0.055 + 0.25);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.22, now + i * 0.055 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.32);
    });
  }

  public playFlashStun(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.38);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playCameraShutter(): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.045);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.16));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.28;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  public playLockClick(success = false): void {
    this.ensureInit();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = success ? [520, 780, 1040] : [260];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playWhisperChime(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [311.13, 329.63].forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 1.2);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.35);
    });
  }

  public playPanicStatic(duration = 0.28): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize) * 0.45;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.22;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }
}

export const soundEngine = new SoundEngine();
