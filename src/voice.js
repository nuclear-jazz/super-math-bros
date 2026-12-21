/**
 * Rosalina Neural Voice Engine + Cosmic Shimmer Reverb (v0.3.0).
 * - Uses pre-generated human neural MP3 clips (de-DE-SeraphinaMultilingualNeural / en-US-AvaMultilingualNeural)
 *   for instant offline celebrations, greetings, and world-clear lines.
 * - Uses local cached /api/tts endpoint for natural human-spoken math tasks (with prefetching).
 * - Routes all voice audio through a gentle Web Audio starry reverb + warm vocal EQ inspired by Super Mario Galaxy.
 * - Falls back cleanly to un-pitched browser speechSynthesis (pitch = 1.0) only if offline & uncached.
 */

import { music } from './music.js';

const FALLBACK_CELEBRATIONS = {
  de: [
    'Wunderbar! Das strahlt wie ein Stern!',
    'Fantastisch gerechnet, kleiner Sternenheld!',
    'Bravo! Die Sterne leuchten für dich!',
    'Super gemacht! Weiter zum nächsten Abenteuer!',
    'Genau richtig! Du bist ein echtes Mathe-Talent!',
    'Herrlich! Ein neuer Stern funkelt am Himmel!',
    'Klasse gelöst! Ich bin so stolz auf dich!',
    'Perfekt! Die Galaxie jubelt dir zu!',
    'Spitze! Das war sternenstark gerechnet!',
  ],
  en: [
    'Wonderful! That shines like a star!',
    'Fantastic math work, little star hero!',
    'Bravo! The stars are glowing for you!',
    'Great job! Onward to the next adventure!',
    'Exactly right! You are a true math star!',
    'Marvelous! A new star sparkles in the sky!',
    'Brilliant answer! I am so proud of you!',
    'Perfect! The galaxy is cheering for you!',
    'Amazing! That was truly out of this world!',
  ],
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Converts a math expression into clear, natural spoken text in DE or EN.
 */
export function mathPromptToSpeech(prompt, lang = 'de') {
  let text = String(prompt || '').trim();
  if (!text) return '';

  if (lang === 'de') {
    text = text
      .replace(/(\d+(?:\.\d+)?)\s*m\s*=\s*\?\s*cm/gi, 'Wie viel Zentimeter sind $1 Meter?')
      .replace(/(\d+(?:\.\d+)?)\s*m\s*=\s*\?\s*mm/gi, 'Wie viel Millimeter sind $1 Meter?')
      .replace(/(\d+(?:\.\d+)?)\s*cm\s*=\s*\?\s*mm/gi, 'Wie viel Millimeter sind $1 Zentimeter?')
      .replace(/(\d+(?:\.\d+)?)\s*cm\s*=\s*\?\s*m/gi, 'Wie viel Meter sind $1 Zentimeter?')
      .replace(/(\d+(?:\.\d+)?)\s*mm\s*=\s*\?\s*cm/gi, 'Wie viel Zentimeter sind $1 Millimeter?')
      .replace(/=\s*\?\s*cm/gi, 'ist gleich wie viel Zentimeter?')
      .replace(/=\s*\?\s*mm/gi, 'ist gleich wie viel Millimeter?')
      .replace(/=\s*\?\s*m\b/gi, 'ist gleich wie viel Meter?')
      .replace(/=\s*\?/g, 'ist gleich?')
      .replace(/\b1\s+1\/2\b/g, 'eineinhalb')
      .replace(/\b1\/2\b/g, 'ein Halb')
      .replace(/\b1\/4\b/g, 'ein Viertel')
      .replace(/\b2\/4\b/g, 'zwei Viertel')
      .replace(/\b3\/4\b/g, 'drei Viertel')
      .replace(/\b1\/3\b/g, 'ein Drittel')
      .replace(/\b2\/3\b/g, 'zwei Drittel')
      .replace(/\b1\/5\b/g, 'ein Fünftel')
      .replace(/\b2\/5\b/g, 'zwei Fünftel')
      .replace(/\b3\/5\b/g, 'drei Fünftel')
      .replace(/\b4\/5\b/g, 'vier Fünftel')
      .replace(/(\d+)\.(\d+)/g, (_, a, b) => `${a} Komma ${b.split('').join(' ')}`)
      .replace(/\+/g, ' plus ')
      .replace(/×/g, ' mal ')
      .replace(/:/g, ' geteilt durch ')
      .replace(/\s-\s/g, ' minus ')
      .replace(/\bmm\b/g, 'Millimeter')
      .replace(/\bcm\b/g, 'Zentimeter')
      .replace(/\bm\b/g, 'Meter');
  } else {
    text = text
      .replace(/(\d+(?:\.\d+)?)\s*m\s*=\s*\?\s*cm/gi, 'How many centimeters is $1 meter?')
      .replace(/(\d+(?:\.\d+)?)\s*m\s*=\s*\?\s*mm/gi, 'How many millimeters is $1 meter?')
      .replace(/(\d+(?:\.\d+)?)\s*cm\s*=\s*\?\s*mm/gi, 'How many millimeters is $1 centimeters?')
      .replace(/(\d+(?:\.\d+)?)\s*cm\s*=\s*\?\s*m/gi, 'How many meters is $1 centimeters?')
      .replace(/(\d+(?:\.\d+)?)\s*mm\s*=\s*\?\s*cm/gi, 'How many centimeters is $1 millimeters?')
      .replace(/=\s*\?\s*cm/gi, 'equals how many centimeters?')
      .replace(/=\s*\?\s*mm/gi, 'equals how many millimeters?')
      .replace(/=\s*\?\s*m\b/gi, 'equals how many meters?')
      .replace(/=\s*\?/g, 'equals what?')
      .replace(/\b1\s+1\/2\b/g, 'one and a half')
      .replace(/\b1\/2\b/g, 'one half')
      .replace(/\b1\/4\b/g, 'one quarter')
      .replace(/\b2\/4\b/g, 'two quarters')
      .replace(/\b3\/4\b/g, 'three quarters')
      .replace(/\b1\/3\b/g, 'one third')
      .replace(/\b2\/3\b/g, 'two thirds')
      .replace(/\b1\/5\b/g, 'one fifth')
      .replace(/\b2\/5\b/g, 'two fifths')
      .replace(/\b3\/5\b/g, 'three fifths')
      .replace(/\b4\/5\b/g, 'four fifths')
      .replace(/(\d+)\.(\d+)/g, (_, a, b) => `${a} point ${b.split('').join(' ')}`)
      .replace(/\+/g, ' plus ')
      .replace(/×/g, ' times ')
      .replace(/:/g, ' divided by ')
      .replace(/\s-\s/g, ' minus ')
      .replace(/\bmm\b/g, 'millimeters')
      .replace(/\bcm\b/g, 'centimeters')
      .replace(/\bm\b/g, 'meters');
  }

  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Generates a dreamy, smooth stereo cosmic hall impulse response for Rosalina's ethereal voice.
 */
function createCosmicImpulse(audioCtx, duration = 1.35, decay = 2.8) {
  const sampleRate = audioCtx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = audioCtx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Soft pre-delay fade-in (first 18ms) so consonants remain super crisp!
      const envIn = Math.min(1, i / (sampleRate * 0.018));
      const envOut = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle low-pass smoothing for warm, velvety starry tail (zero harsh hiss)
      lp = lp * 0.68 + white * 0.32;
      data[i] = lp * envIn * envOut * 0.65;
    }
  }
  return impulse;
}

class RosalinaVoice {
  constructor() {
    this.enabled = true;
    this.echoEnabled = true;
    this.manifest = null;
    this.manifestPromise = null;
    this.neuralApiAvailable = null;
    this.audioCtx = null;
    this.voiceInputNode = null;
    this.dryGain = null;
    this.wetGain = null;
    this.activeSource = null;
    this.playSeq = 0;

    this.bufferCache = new Map();
    this.decks = { de: [], en: [] };
    this.lastPhrase = { de: '', en: '' };
    this.onSpeechEvent = null;

    this._loadManifest();
    this._probeNeuralApi();
  }

  _probeNeuralApi() {
    if (typeof window !== 'undefined' && window.location && window.location.hostname.endsWith('.github.io')) {
      this.neuralApiAvailable = false;
      return;
    }
    fetch('./api/tts/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        this.neuralApiAvailable = Boolean(data && data.neural);
      })
      .catch(() => {
        this.neuralApiAvailable = false;
      });
  }

  _loadManifest() {
    if (this.manifestPromise) return this.manifestPromise;
    this.manifestPromise = fetch('./assets/voice/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        this.manifest = data;
        return data;
      })
      .catch(() => null);
    return this.manifestPromise;
  }

  _ensureAudioGraph() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.audioCtx = new AudioCtx();

      // Warm silky vocal EQ chain -> splits into Dry + Dreamy Cosmic Reverb Wet
      const warmLow = this.audioCtx.createBiquadFilter();
      warmLow.type = 'lowshelf';
      warmLow.frequency.value = 240;
      warmLow.gain.value = 2.0;

      const airyHigh = this.audioCtx.createBiquadFilter();
      airyHigh.type = 'highshelf';
      airyHigh.frequency.value = 6500;
      airyHigh.gain.value = 2.2;

      const convolver = this.audioCtx.createConvolver();
      convolver.buffer = createCosmicImpulse(this.audioCtx, 1.35, 2.7);

      // Gentle reverb damping filter for serene starry warmth
      const wetFilter = this.audioCtx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 4200;

      this.dryGain = this.audioCtx.createGain();
      this.wetGain = this.audioCtx.createGain();
      const masterGain = this.audioCtx.createGain();
      masterGain.gain.value = 1.05;

      warmLow.connect(airyHigh);
      airyHigh.connect(this.dryGain);
      airyHigh.connect(convolver);
      convolver.connect(wetFilter);
      wetFilter.connect(this.wetGain);

      this.dryGain.connect(masterGain);
      this.wetGain.connect(masterGain);
      masterGain.connect(this.audioCtx.destination);

      this.voiceInputNode = warmLow;
      this._applyEchoMix();
    }

    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  _applyEchoMix() {
    if (!this.dryGain || !this.wetGain) return;
    if (this.echoEnabled) {
      this.dryGain.gain.value = 0.88;
      this.wetGain.gain.value = 0.32;
    } else {
      this.dryGain.gain.value = 1.0;
      this.wetGain.gain.value = 0.0;
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.cancel();
  }

  isEnabled() {
    return this.enabled;
  }

  setEchoEnabled(enabled) {
    this.echoEnabled = enabled;
    this._applyEchoMix();
  }

  isEchoEnabled() {
    return this.echoEnabled;
  }

  cancel() {
    this.playSeq += 1;
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch (_) {
        // Ignore already stopped
      }
      this.activeSource = null;
    }
    music.setDucked(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
  }

  async _fetchDecodedBuffer(url) {
    if (this.bufferCache.has(url)) {
      return this.bufferCache.get(url);
    }
    const ctx = this._ensureAudioGraph();
    if (!ctx) return null;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arrBuf = await res.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(arrBuf);
    // Keep cache bounded
    if (this.bufferCache.size > 60) {
      const oldestKey = this.bufferCache.keys().next().value;
      this.bufferCache.delete(oldestKey);
    }
    this.bufferCache.set(url, audioBuf);
    return audioBuf;
  }

  async _playUrlWithCosmicReverb(url, seq) {
    const ctx = this._ensureAudioGraph();
    if (!ctx) return false;
    const buffer = await this._fetchDecodedBuffer(url);
    if (!buffer || seq !== this.playSeq || !this.enabled) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.voiceInputNode);
    music.setDucked(true);
    src.onended = () => {
      if (this.activeSource === src) {
        this.activeSource = null;
        music.setDucked(false);
      }
    };
    this.activeSource = src;
    src.start(0);
    return true;
  }

  _fallbackSpeechSynthesis(spokenText, lang) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      const voices = window.speechSynthesis.getVoices() || [];
      const prefix = lang === 'de' ? 'de' : 'en';
      const matching = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
      const preferred = lang === 'de'
        ? ['petra', 'anna', 'helena', 'google deutsch']
        : ['zoe', 'ava', 'samantha', 'karen', 'google us english'];
      let chosen = null;
      for (const p of preferred) {
        chosen = matching.find((v) => v.name.toLowerCase().includes(p));
        if (chosen) break;
      }
      if (chosen || matching[0]) utter.voice = chosen || matching[0];
      utter.lang = lang === 'de' ? 'de-DE' : 'en-US';
      // Keep natural pitch 1.0 to avoid robotic formant distortion!
      utter.pitch = 1.0;
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  _emitBubble(displayText, mode) {
    if (this.onSpeechEvent) {
      this.onSpeechEvent({
        text: displayText,
        mode,
        duration: mode === 'task' ? 3.8 : 4.2,
      });
    }
  }

  _buildTaskSpeechUrl(task, lang) {
    const rawPrompt = task.prompt[lang] || task.prompt.de;
    const spoken = mathPromptToSpeech(rawPrompt, lang);
    const full = lang === 'de' ? `Aufgabe: ${spoken}` : `Task: ${spoken}`;
    const url = `./api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(full)}`;
    return { rawPrompt, full, url };
  }

  prefetchTask(task, lang = 'de') {
    if (!task || !this.enabled || this.neuralApiAvailable === false) return;
    const { url } = this._buildTaskSpeechUrl(task, lang);
    if (this.bufferCache.has(url)) return;
    fetch(url).catch(() => {});
  }

  async greet(lang = 'de') {
    const key = lang === 'de' ? 'de' : 'en';
    const manifest = this.manifest || (await this._loadManifest());
    const entry = manifest && manifest[key] && manifest[key].greet;
    const text = entry
      ? entry.text
      : (key === 'de'
        ? 'Hallo! Ich bin Rosalina. Lass uns gemeinsam Mathe-Sterne sammeln!'
        : 'Hello! I am Rosalina. Let us collect math stars together!');

    this._emitBubble(text, 'celebrate');
    if (!this.enabled) return text;

    this.cancel();
    const seq = this.playSeq;
    if (entry && entry.url) {
      try {
        await this._playUrlWithCosmicReverb(entry.url, seq);
        return text;
      } catch (_) {}
    }
    this._fallbackSpeechSynthesis(text, key);
    return text;
  }

  async readTask(task, lang = 'de') {
    if (!task) return;
    const key = lang === 'de' ? 'de' : 'en';
    const { rawPrompt, full, url } = this._buildTaskSpeechUrl(task, key);
    this._emitBubble(rawPrompt, 'task');
    if (!this.enabled) return;

    this.cancel();
    const seq = this.playSeq;
    if (this.neuralApiAvailable === false) {
      this._fallbackSpeechSynthesis(full, key);
      return;
    }
    try {
      await this._playUrlWithCosmicReverb(url, seq);
    } catch (_) {
      this.neuralApiAvailable = false;
      if (seq === this.playSeq) {
        this._fallbackSpeechSynthesis(full, key);
      }
    }
  }

  celebrate(lang = 'de') {
    const key = lang === 'de' ? 'de' : 'en';
    const list = (this.manifest && this.manifest[key] && this.manifest[key].celebrations)
      || FALLBACK_CELEBRATIONS[key].map((text) => ({ text, url: null }));

    if (this.decks[key].length === 0) {
      let fresh = shuffleArray(list);
      if (fresh[0].text === this.lastPhrase[key] && fresh.length > 1) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      this.decks[key] = fresh;
    }

    const item = this.decks[key].pop();
    this.lastPhrase[key] = item.text;
    this._emitBubble(item.text, 'celebrate');

    if (this.enabled) {
      this.cancel();
      const seq = this.playSeq;
      if (item.url) {
        this._playUrlWithCosmicReverb(item.url, seq).catch(() => {
          if (seq === this.playSeq) this._fallbackSpeechSynthesis(item.text, key);
        });
      } else {
        this._fallbackSpeechSynthesis(item.text, key);
      }
    }
    return item.text;
  }

  celebrateLevelClear(levelId, lang = 'de') {
    const key = lang === 'de' ? 'de' : 'en';
    const clearObj = this.manifest && this.manifest[key] && this.manifest[key].clears && this.manifest[key].clears[levelId];
    const text = clearObj ? clearObj.text : FALLBACK_CELEBRATIONS[key][0];
    this._emitBubble(text, 'clear');

    if (this.enabled) {
      this.cancel();
      const seq = this.playSeq;
      if (clearObj && clearObj.url) {
        this._playUrlWithCosmicReverb(clearObj.url, seq).catch(() => {
          if (seq === this.playSeq) this._fallbackSpeechSynthesis(text, key);
        });
      } else {
        this._fallbackSpeechSynthesis(text, key);
      }
    }
    return text;
  }
}

export const rosalinaVoice = new RosalinaVoice();
