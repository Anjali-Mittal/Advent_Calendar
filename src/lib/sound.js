import { BG_MUSIC } from '../data/defaultGifts';

const MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 523.25, 440.00, 523.25, 587.33, 0,
  659.25, 783.99, 880.00, 783.99, 1046.50, 880.00, 783.99, 659.25,
  587.33, 659.25, 587.33, 523.25, 493.88, 523.25, 0, 0,
];

class SoundEngine {
  constructor() {
    this.enabled = false;
    this.duckCount = 0;
    this.ctx = null;
    this.interval = null;
    this.noteIdx = 0;
    this.audioEl = null;
  }

  ensureCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) this.ctx = new Ctx();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  playTone(freq, duration = 1.15, gainPeak = 0.07, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx || !freq) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 2, t);
    overGain.gain.setValueAtTime(0.16, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    over.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    over.start(t);
    osc.stop(t + duration + 0.05);
    over.stop(t + duration + 0.05);
  }

  startMusic() {
    const src = (BG_MUSIC || '').trim();
    if (src) {
      if (!this.audioEl) {
        this.audioEl = new Audio(src);
        this.audioEl.loop = true;
        this.audioEl.volume = 0.35;
      }
      this.audioEl.play().catch(() => {});
      return;
    }

    this.ensureCtx();
    if (this.interval) return;
    this.playTone(MELODY[this.noteIdx % MELODY.length]);
    this.noteIdx++;
    this.interval = setInterval(() => {
      if (!this.enabled || this.duckCount > 0 || document.hidden) return;
      this.playTone(MELODY[this.noteIdx % MELODY.length]);
      this.noteIdx++;
    }, 520);
  }

  stopMusic() {
    if (this.audioEl) this.audioEl.pause();
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.enabled && this.duckCount === 0) this.startMusic();
    else this.stopMusic();
  }

  duck(isPlayingMedia) {
    this.duckCount = Math.max(0, this.duckCount + (isPlayingMedia ? 1 : -1));
    if (this.enabled) {
      if (this.duckCount > 0) this.stopMusic();
      else this.startMusic();
    }
  }

  resetDuck() {
    this.duckCount = 0;
    if (this.enabled) this.startMusic();
  }

  playOpenChime() {
    if (!this.enabled) return;
    this.playTone(659.25, 0.55, 0.06, 0);
    this.playTone(880.0, 0.7, 0.065, 0.09);
    this.playTone(1046.5, 0.9, 0.06, 0.18);
  }

  playPeekKnock() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [0, 0.11].forEach(offset => {
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.exponentialRampToValueAtTime(85, t + 0.07);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();
