/**
 * Rosalina-inspired cosmic voice narrator using the browser Web Speech API.
 * - Reads math tasks aloud with natural German (default) or English phrasing.
 * - Celebrates correct answers using a shuffled deck of warm cosmic phrases (never repeating back-to-back).
 */

const CELEBRATIONS = {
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

const LEVEL_CLEAR_PHRASES = {
  de: {
    '1-1': 'Welt eins eins geschafft! Auf in den geheimnisvollen Untergrund!',
    '1-2': 'Welt eins zwei gemeistert! Hoch hinauf zu den Wolkenbrücken!',
    '1-3': 'Welt eins drei geschafft! Jetzt wartet das große Burg-Finale!',
    '1-4': 'Unglaublich! Du hast alle vier Welten gemeistert, wahrer Sternen-Champion!',
  },
  en: {
    '1-1': 'World one one cleared! Onward into the mysterious underground!',
    '1-2': 'World one two mastered! Up high to the sky bridges!',
    '1-3': 'World one three cleared! Now the grand castle finale awaits!',
    '1-4': 'Incredible! You conquered all four worlds, a true star champion!',
  },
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
    // Handle common unit conversion patterns cleanly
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

class RosalinaVoice {
  constructor() {
    this.enabled = true;
    this.voices = [];
    this.decks = { de: [], en: [] };
    this.lastPhrase = { de: '', en: '' };
    this.onSpeechEvent = null; // callback({ text, mode: 'task'|'celebrate'|'clear', duration })

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const load = () => {
        this.voices = window.speechSynthesis.getVoices() || [];
      };
      load();
      window.speechSynthesis.onvoiceschanged = load;
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.cancel();
  }

  isEnabled() {
    return this.enabled;
  }

  cancel() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {
        // Ignore browser cancel errors
      }
    }
  }

  _pickRosalinaVoice(lang) {
    if (!this.voices.length && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.voices = window.speechSynthesis.getVoices() || [];
    }
    const prefix = lang === 'de' ? 'de' : 'en';
    const matching = this.voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
    if (!matching.length) return null;

    // Prefer calm, gentle female voices (macOS / Chrome / Safari) for Rosalina's serene tone
    const preferredNames = lang === 'de'
      ? ['anna', 'helena', 'petra', 'sandy', 'shelley', 'marlene', 'katja', 'google deutsch']
      : ['samantha', 'karen', 'victoria', 'moira', 'tessa', 'serena', 'google us english', 'google uk english female'];

    for (const pref of preferredNames) {
      const found = matching.find((v) => v.name.toLowerCase().includes(pref));
      if (found) return found;
    }
    return matching[0];
  }

  _speakRaw(spokenText, displayText, lang, mode = 'task', interrupt = true) {
    if (this.onSpeechEvent) {
      this.onSpeechEvent({
        text: displayText,
        mode,
        duration: mode === 'task' ? 3.4 : 3.8,
      });
    }

    if (!this.enabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      if (interrupt) window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      const voice = this._pickRosalinaVoice(lang);
      if (voice) utter.voice = voice;
      utter.lang = lang === 'de' ? 'de-DE' : 'en-US';
      // Serene, warm, slightly bright cosmic tone inspired by Rosalina
      utter.pitch = mode === 'celebrate' ? 1.16 : 1.1;
      utter.rate = mode === 'task' ? 0.94 : 0.98;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch (_) {
      // Gracefully continue if browser blocks speech before user interaction
    }
  }

  readTask(task, lang = 'de') {
    if (!task) return;
    const rawPrompt = task.prompt[lang] || task.prompt.de;
    const spoken = mathPromptToSpeech(rawPrompt, lang);
    const intro = lang === 'de' ? `Aufgabe: ${spoken}` : `Task: ${spoken}`;
    this._speakRaw(intro, rawPrompt, lang, 'task', true);
  }

  celebrate(lang = 'de') {
    const key = lang === 'de' ? 'de' : 'en';
    if (this.decks[key].length === 0) {
      let fresh = shuffleArray(CELEBRATIONS[key]);
      if (fresh[0] === this.lastPhrase[key] && fresh.length > 1) {
        [fresh[0], fresh[1]] = [fresh[1], fresh[0]];
      }
      this.decks[key] = fresh;
    }
    const phrase = this.decks[key].pop();
    this.lastPhrase[key] = phrase;
    this._speakRaw(phrase, phrase, key, 'celebrate', true);
    return phrase;
  }

  celebrateLevelClear(levelId, lang = 'de') {
    const key = lang === 'de' ? 'de' : 'en';
    const phrase = (LEVEL_CLEAR_PHRASES[key] && LEVEL_CLEAR_PHRASES[key][levelId])
      || CELEBRATIONS[key][0];
    this._speakRaw(phrase, phrase, key, 'clear', true);
    return phrase;
  }
}

export const rosalinaVoice = new RosalinaVoice();
