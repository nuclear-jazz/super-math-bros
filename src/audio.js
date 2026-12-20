/**
 * 8-bit NES-style Web Audio API synthesizer for Super Mathe Bros v0.2.0.
 * Zero external audio files required.
 */

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  isMuted() {
    return this.muted;
  }

  _tone({ type = 'square', freq = 440, endFreq = null, duration = 0.12, delay = 0, volume = 0.12 }) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playJump() {
    this._tone({ type: 'square', freq: 240, endFreq: 640, duration: 0.14, volume: 0.08 });
  }

  playSkid() {
    this._tone({ type: 'triangle', freq: 320, endFreq: 190, duration: 0.06, volume: 0.06 });
  }

  playRescue() {
    this._tone({ type: 'sine', freq: 392, endFreq: 880, duration: 0.22, volume: 0.12 });
    this._tone({ type: 'triangle', freq: 587.33, endFreq: 1174.66, duration: 0.2, delay: 0.06, volume: 0.09 });
  }

  playStarChime() {
    const sparkle = [1046.5, 1318.5, 1567.98, 2093];
    sparkle.forEach((f, idx) => {
      this._tone({ type: 'sine', freq: f, duration: 0.14, delay: idx * 0.045, volume: 0.06 });
    });
  }

  playBump() {
    this._tone({ type: 'triangle', freq: 150, endFreq: 75, duration: 0.08, volume: 0.14 });
  }

  playCoin() {
    this._tone({ type: 'square', freq: 988, duration: 0.07, delay: 0, volume: 0.08 });
    this._tone({ type: 'square', freq: 1319, duration: 0.2, delay: 0.065, volume: 0.08 });
  }

  playCorrect() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({ type: 'square', freq: f, duration: idx === 3 ? 0.22 : 0.075, delay: idx * 0.06, volume: 0.08 });
    });
  }

  playWrong() {
    this._tone({ type: 'sawtooth', freq: 220, endFreq: 165, duration: 0.14, delay: 0, volume: 0.08 });
    this._tone({ type: 'sawtooth', freq: 165, endFreq: 115, duration: 0.22, delay: 0.13, volume: 0.08 });
  }

  playSwitch() {
    this._tone({ type: 'square', freq: 660, duration: 0.05, delay: 0, volume: 0.06 });
    this._tone({ type: 'square', freq: 880, duration: 0.08, delay: 0.05, volume: 0.06 });
  }

  playCheckpoint() {
    const notes = [440, 554.37, 659.25];
    notes.forEach((f, i) => {
      this._tone({ type: 'triangle', freq: f, duration: 0.14, delay: i * 0.08, volume: 0.12 });
    });
  }

  playVictory() {
    const melody = [
      [523.25, 0.11, 0.0],
      [659.25, 0.11, 0.11],
      [783.99, 0.11, 0.22],
      [1046.5, 0.18, 0.33],
      [783.99, 0.11, 0.54],
      [1046.5, 0.42, 0.66],
    ];
    melody.forEach(([f, dur, delay]) => {
      this._tone({ type: 'square', freq: f, duration: dur, delay, volume: 0.09 });
    });
  }

  playPowerup() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => {
      this._tone({ type: 'square', freq: f, duration: 0.07, delay: i * 0.055, volume: 0.09 });
    });
  }

  playStomp() {
    this._tone({ type: 'triangle', freq: 340, endFreq: 110, duration: 0.1, volume: 0.14 });
    this._tone({ type: 'square', freq: 520, endFreq: 780, duration: 0.08, delay: 0.04, volume: 0.08 });
  }

  playYoshiTongue() {
    this._tone({ type: 'triangle', freq: 290, endFreq: 560, duration: 0.09, volume: 0.12 });
    this._tone({ type: 'sine', freq: 620, endFreq: 380, duration: 0.09, delay: 0.09, volume: 0.1 });
  }

  playFireball() {
    this._tone({ type: 'sawtooth', freq: 680, endFreq: 210, duration: 0.16, volume: 0.09 });
  }

  playBowserHit() {
    this._tone({ type: 'sawtooth', freq: 180, endFreq: 65, duration: 0.24, volume: 0.14 });
    this._tone({ type: 'square', freq: 520, endFreq: 880, duration: 0.14, delay: 0.1, volume: 0.09 });
  }

  playPipeWarp() {
    [520, 420, 320, 220].forEach((f, i) => {
      this._tone({ type: 'square', freq: f, duration: 0.075, delay: i * 0.07, volume: 0.08 });
    });
  }

  playPurchase() {
    this._tone({ type: 'square', freq: 784, duration: 0.07, delay: 0, volume: 0.09 });
    this._tone({ type: 'square', freq: 1046.5, duration: 0.07, delay: 0.07, volume: 0.09 });
    this._tone({ type: 'square', freq: 1568, duration: 0.2, delay: 0.14, volume: 0.09 });
  }
}

export const audio = new RetroAudio();
