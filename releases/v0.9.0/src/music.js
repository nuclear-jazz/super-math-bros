/**
 * World-specific 8-bit NES-inspired chiptune music sequencer (v0.6.0).
 * Features 4 original looping melodies (overworld, underground, sky, castle) + bonus room tune,
 * with smooth automatic volume ducking whenever Rosalina speaks!
 */

const NOTE_FREQ = {
  R: 0,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, Bb5: 932.33, B5: 987.77, C6: 1046.5,
};

const TRACKS = {
  // 1-1: Bouncy upbeat classic overworld theme
  overworld: {
    stepMs: 175,
    lead: [
      'E5', 'G5', 'R', 'E5', 'C5', 'D5', 'E5', 'R',
      'G5', 'A5', 'G5', 'E5', 'D5', 'R', 'C5', 'R',
      'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5',
      'E5', 'G5', 'A5', 'B5', 'C6', 'R', 'G5', 'R',
    ],
    bass: [
      'C3', 'R', 'G3', 'R', 'C3', 'R', 'G3', 'R',
      'F3', 'R', 'C4', 'R', 'G3', 'R', 'D3', 'R',
      'A3', 'R', 'E3', 'R', 'F3', 'R', 'G3', 'R',
      'C3', 'R', 'G3', 'R', 'C3', 'G3', 'C3', 'R',
    ],
  },
  // 1-2: Groovy mysterious underground cavern bassline
  underground: {
    stepMs: 185,
    lead: [
      'C4', 'C5', 'A3', 'A4', 'Bb3', 'Bb4', 'R', 'R',
      'R', 'R', 'R', 'R', 'C4', 'C5', 'A3', 'A4',
      'F3', 'F4', 'D3', 'D4', 'Eb3', 'Eb4', 'R', 'R',
      'Eb4', 'D4', 'Cs4', 'C4', 'R', 'G4', 'R', 'R',
    ],
    bass: [
      'C3', 'R', 'A3', 'R', 'Bb3', 'R', 'G3', 'R',
      'C3', 'R', 'G3', 'R', 'C3', 'R', 'A3', 'R',
      'F3', 'R', 'D3', 'R', 'Eb3', 'R', 'C3', 'R',
      'G3', 'R', 'F3', 'Eb3', 'D3', 'R', 'G3', 'R',
    ],
  },
  // 1-3: Airy, cheerful twilight sky melody
  sky: {
    stepMs: 190,
    lead: [
      'G4', 'B4', 'D5', 'G5', 'Fs5', 'D5', 'B4', 'R',
      'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'R', 'R',
      'C5', 'E5', 'G5', 'B5', 'A5', 'G5', 'Fs5', 'D5',
      'G5', 'D5', 'B4', 'D5', 'G5', 'R', 'R', 'R',
    ],
    bass: [
      'G3', 'D3', 'B3', 'D3', 'G3', 'D3', 'B3', 'D3',
      'C3', 'G3', 'E3', 'G3', 'D3', 'A3', 'Fs3', 'A3',
      'C3', 'G3', 'E3', 'G3', 'D3', 'A3', 'Fs3', 'D3',
      'G3', 'B3', 'D3', 'G3', 'G3', 'R', 'D3', 'R',
    ],
  },
  // 1-4: Dramatic Castle Finale & Bowser boss pulse
  castle: {
    stepMs: 145,
    lead: [
      'D4', 'F4', 'Ab4', 'G4', 'D4', 'F4', 'A4', 'G4',
      'D4', 'F4', 'Bb4', 'A4', 'Ab4', 'G4', 'F4', 'E4',
      'A4', 'G4', 'F4', 'E4', 'D4', 'E4', 'F4', 'Ab4',
      'A4', 'R', 'D5', 'R', 'Cs5', 'R', 'A4', 'R',
    ],
    bass: [
      'D3', 'D3', 'A3', 'D3', 'D3', 'D3', 'A3', 'D3',
      'Bb3', 'Bb3', 'F3', 'Bb3', 'A3', 'A3', 'E3', 'A3',
      'D3', 'F3', 'G3', 'Ab3', 'A3', 'G3', 'F3', 'E3',
      'D3', 'A3', 'D3', 'A3', 'A3', 'E3', 'A3', 'R',
    ],
  },
  // Secret Coin Rush Bonus Room track!
  bonus: {
    stepMs: 125,
    lead: [
      'C5', 'E5', 'G5', 'C6', 'G5', 'E5', 'C5', 'E5',
      'F5', 'A5', 'C6', 'A5', 'G5', 'B5', 'D5', 'G5',
      'E5', 'G5', 'C6', 'G5', 'A5', 'F5', 'D5', 'B4',
      'C5', 'G5', 'E5', 'C6', 'C6', 'R', 'G5', 'R',
    ],
    bass: [
      'C3', 'G3', 'C3', 'G3', 'C3', 'G3', 'C3', 'G3',
      'F3', 'C4', 'F3', 'C4', 'G3', 'D3', 'G3', 'D3',
      'A3', 'E3', 'A3', 'E3', 'F3', 'C4', 'G3', 'D3',
      'C3', 'G3', 'C3', 'G3', 'C3', 'R', 'G3', 'R',
    ],
  },
};

class ChiptuneMusic {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = true;
    this.ducked = false;
    this.currentTheme = null;
    this.stepIndex = 0;
    this.timerId = null;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.ducked ? 0.015 : 0.055;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this._clearTimer();
    } else if (this.currentTheme) {
      this._startTimer();
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setDucked(ducked) {
    this.ducked = ducked;
    if (this.masterGain && this.ctx) {
      const target = ducked ? 0.014 : 0.055;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  playTheme(theme) {
    if (!TRACKS[theme]) theme = 'overworld';
    if (this.currentTheme === theme && this.timerId) return;
    this.currentTheme = theme;
    this.stepIndex = 0;
    this._clearTimer();
    if (this.enabled) {
      this._startTimer();
    }
  }

  stop() {
    this.currentTheme = null;
    this._clearTimer();
  }

  _clearTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  _startTimer() {
    this._clearTimer();
    const track = TRACKS[this.currentTheme];
    if (!track) return;
    this._tick();
    this.timerId = setInterval(() => this._tick(), track.stepMs);
  }

  _tick() {
    if (!this.enabled || !this.currentTheme) return;
    const track = TRACKS[this.currentTheme];
    if (!track) return;
    const ctx = this._ensureCtx();
    if (!ctx || ctx.state !== 'running') return;

    const idx = this.stepIndex % track.lead.length;
    this.stepIndex += 1;
    const dur = (track.stepMs / 1000) * 0.82;
    const now = ctx.currentTime;

    const leadFreq = NOTE_FREQ[track.lead[idx]] || 0;
    if (leadFreq > 0) {
      this._voice(ctx, 'square', leadFreq, now, dur, 0.55);
    }

    const bassFreq = NOTE_FREQ[track.bass[idx]] || 0;
    if (bassFreq > 0) {
      this._voice(ctx, 'triangle', bassFreq, now, dur * 1.08, 0.9);
    }
  }

  _voice(ctx, type, freq, startTime, duration, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(vol, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const music = new ChiptuneMusic();
