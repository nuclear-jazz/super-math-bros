/**
 * Persistent browser storage (localStorage) for Super Mathe Bros v0.6.0:
 * - Coin Bank & Unlockable Hero Skins / Yoshi Colors
 * - 3-Star World Ratings (1-1 to 1-4)
 * - Customizable Math Task List (Aufgaben-Editor) + JSON/CSV Import & Export
 */

const STORAGE_KEY = 'super_mathe_bros_save_v060';

export const HERO_SKINS = [
  { id: 'mario', name: { de: 'Klassisch Mario', en: 'Classic Mario' }, cost: 0, palette: { R: '#e02818', H: '#783c10', S: '#fcb878', B: '#2860d8', Y: '#fcd844' } },
  { id: 'luigi', name: { de: 'Luigi Grün', en: 'Luigi Green' }, cost: 15, palette: { R: '#24b438', H: '#583010', S: '#fcb878', B: '#2244b8', Y: '#fcd844' } },
  { id: 'fire', name: { de: 'Feuer-Mario', en: 'Fire Mario' }, cost: 30, palette: { R: '#fcfcfc', H: '#783c10', S: '#fcb878', B: '#e02818', Y: '#fcd844' } },
  { id: 'star', name: { de: 'Sternen-Mario', en: 'Star Mario' }, cost: 50, palette: { R: '#fcd844', H: '#d87810', S: '#fff0c0', B: '#40c8f8', Y: '#ffffff' } },
];

export const YOSHI_COLORS = [
  { id: 'green', name: { de: 'Grüner Yoshi', en: 'Green Yoshi' }, cost: 0, palette: { K: '#141420', G: '#32c838', H: '#78f068', D: '#1a8824', W: '#fcfcfc', C: '#dce8dc', R: '#e42820', O: '#f88c1c', P: '#f46890' } },
  { id: 'blue', name: { de: 'Blauer Yoshi', en: 'Blue Yoshi' }, cost: 15, palette: { K: '#141420', G: '#2890f0', H: '#78d4ff', D: '#1854a8', W: '#fcfcfc', C: '#d8e8f8', R: '#f84888', O: '#fcd844', P: '#f46890' } },
  { id: 'red', name: { de: 'Roter Yoshi', en: 'Red Yoshi' }, cost: 25, palette: { K: '#141420', G: '#e03028', H: '#ff7c70', D: '#981414', W: '#fcfcfc', C: '#f8dcd8', R: '#2860d8', O: '#fcd844', P: '#f46890' } },
  { id: 'yellow', name: { de: 'Gelber Yoshi', en: 'Yellow Yoshi' }, cost: 35, palette: { K: '#141420', G: '#f8c820', H: '#fff078', D: '#b88408', W: '#fcfcfc', C: '#f8f0d0', R: '#28b848', O: '#e85020', P: '#f46890' } },
  { id: 'pink', name: { de: 'Rosa Yoshi', en: 'Pink Yoshi' }, cost: 45, palette: { K: '#141420', G: '#f068a8', H: '#ffb0d8', D: '#a82868', W: '#fcfcfc', C: '#f8dce8', R: '#fcd844', O: '#48c8f8', P: '#f46890' } },
];

export const DEFAULT_CUSTOM_TASKS = [
  { id: 'c1', topic: 'units', difficulty: 'easy', prompt: '1 m = ? cm', answer: '100 cm', wrong1: '10 cm', wrong2: '1000 cm', hint: '1 m = 100 cm' },
  { id: 'c2', topic: 'fractions', difficulty: 'easy', prompt: '1/2 von 16 = ?', answer: '8', wrong1: '6', wrong2: '10', hint: '16 : 2 = 8' },
  { id: 'c3', topic: 'decimals', difficulty: 'medium', prompt: '2.25 + 1.5 = ?', answer: '3.75', wrong1: '3.25', wrong2: '4.25', hint: '0.25 + 0.50 = 0.75' },
  { id: 'c4', topic: 'div', difficulty: 'medium', prompt: '56 : 7 = ?', answer: '8', wrong1: '7', wrong2: '9', hint: '8 × 7 = 56' },
  { id: 'c5', topic: 'units', difficulty: 'hard', prompt: '3 cm - 8 mm = ? mm', answer: '22 mm', wrong1: '28 mm', wrong2: '12 mm', hint: '3 cm = 30 mm → 30 - 8 = 22' },
  { id: 'c6', topic: 'decimals', difficulty: 'hard', prompt: '2.25 × 2 = ?', answer: '4.5', wrong1: '4.25', wrong2: '5.5', hint: '2 × 2 = 4 und 2 × 0.25 = 0.5' },
];

function defaultSave() {
  return {
    coinBank: 20, // Small starter welcome coins so kids can see the Coin Shop right away!
    unlockedHeroSkins: ['mario'],
    equippedHeroSkin: 'mario',
    unlockedYoshiColors: ['green'],
    equippedYoshiColor: 'green',
    worldStars: { '1-1': 0, '1-2': 0, '1-3': 0, '1-4': 0 },
    customTasks: DEFAULT_CUSTOM_TASKS.map((t) => ({ ...t })),
  };
}

let state = loadSave();

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      worldStars: { ...base.worldStars, ...(parsed.worldStars || {}) },
      unlockedHeroSkins: Array.isArray(parsed.unlockedHeroSkins) && parsed.unlockedHeroSkins.length
        ? parsed.unlockedHeroSkins : ['mario'],
      unlockedYoshiColors: Array.isArray(parsed.unlockedYoshiColors) && parsed.unlockedYoshiColors.length
        ? parsed.unlockedYoshiColors : ['green'],
      customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : base.customTasks,
    };
  } catch (_) {
    return defaultSave();
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // Ignore private-mode quota errors
  }
}

export function getSave() {
  return state;
}

export function addCoinsToBank(amount) {
  if (amount <= 0) return state.coinBank;
  state.coinBank += amount;
  persist();
  return state.coinBank;
}

export function recordWorldStars(levelId, stars) {
  const prev = state.worldStars[levelId] || 0;
  if (stars > prev) {
    state.worldStars[levelId] = stars;
    persist();
  }
  return state.worldStars[levelId];
}

export function getHeroSkinPalette(skinId = state.equippedHeroSkin) {
  const found = HERO_SKINS.find((s) => s.id === skinId) || HERO_SKINS[0];
  return found.palette;
}

export function getYoshiPalette(colorId = state.equippedYoshiColor) {
  const found = YOSHI_COLORS.find((c) => c.id === colorId) || YOSHI_COLORS[0];
  return found.palette;
}

export function buyOrEquipHeroSkin(skinId) {
  const skin = HERO_SKINS.find((s) => s.id === skinId);
  if (!skin) return { ok: false, reason: 'not_found' };
  if (state.unlockedHeroSkins.includes(skinId)) {
    state.equippedHeroSkin = skinId;
    persist();
    return { ok: true, action: 'equipped' };
  }
  if (state.coinBank < skin.cost) {
    return { ok: false, reason: 'coins' };
  }
  state.coinBank -= skin.cost;
  state.unlockedHeroSkins.push(skinId);
  state.equippedHeroSkin = skinId;
  persist();
  return { ok: true, action: 'bought' };
}

export function buyOrEquipYoshiColor(colorId) {
  const col = YOSHI_COLORS.find((c) => c.id === colorId);
  if (!col) return { ok: false, reason: 'not_found' };
  if (state.unlockedYoshiColors.includes(colorId)) {
    state.equippedYoshiColor = colorId;
    persist();
    return { ok: true, action: 'equipped' };
  }
  if (state.coinBank < col.cost) {
    return { ok: false, reason: 'coins' };
  }
  state.coinBank -= col.cost;
  state.unlockedYoshiColors.push(colorId);
  state.equippedYoshiColor = colorId;
  persist();
  return { ok: true, action: 'bought' };
}

// ==================== CUSTOM TASKS CRUD + JSON / CSV ====================

export function getCustomTasks() {
  return state.customTasks;
}

export function upsertCustomTask(taskObj) {
  const clean = {
    id: taskObj.id || `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    topic: taskObj.topic || 'mixed',
    difficulty: taskObj.difficulty || 'medium',
    prompt: String(taskObj.prompt || '').trim(),
    answer: String(taskObj.answer || '').trim(),
    wrong1: String(taskObj.wrong1 || '').trim(),
    wrong2: String(taskObj.wrong2 || '').trim(),
    hint: String(taskObj.hint || '').trim(),
  };
  if (!clean.prompt || !clean.answer) return null;

  // Auto-fill plausible distractors if parent left wrong1/wrong2 empty
  const numAns = parseFloat(clean.answer.replace(',', '.'));
  if (!clean.wrong1) {
    clean.wrong1 = !Number.isNaN(numAns) ? String(Math.round((numAns + 1) * 100) / 100) : `${clean.answer}?`;
  }
  if (!clean.wrong2) {
    clean.wrong2 = !Number.isNaN(numAns) ? String(Math.max(0, Math.round((numAns + 2) * 100) / 100)) : `0`;
  }
  if (clean.wrong2 === clean.wrong1 || clean.wrong2 === clean.answer) {
    clean.wrong2 = !Number.isNaN(numAns) ? String(Math.round((numAns + 10) * 100) / 100) : '—';
  }

  const idx = state.customTasks.findIndex((t) => t.id === clean.id);
  if (idx >= 0) {
    state.customTasks[idx] = clean;
  } else {
    state.customTasks.unshift(clean);
  }
  persist();
  return clean;
}

export function deleteCustomTask(id) {
  state.customTasks = state.customTasks.filter((t) => t.id !== id);
  persist();
}

export function resetCustomTasksToDefaults() {
  state.customTasks = DEFAULT_CUSTOM_TASKS.map((t) => ({ ...t }));
  persist();
}

export function exportCustomTasksJSON() {
  return JSON.stringify(state.customTasks, null, 2);
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCustomTasksCSV() {
  const header = 'topic,difficulty,prompt,answer,wrong1,wrong2,hint';
  const rows = state.customTasks.map((t) =>
    [t.topic, t.difficulty, t.prompt, t.answer, t.wrong1, t.wrong2, t.hint].map(csvEscape).join(',')
  );
  return [header, ...rows].join('\n');
}

function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function importCustomTasksText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { imported: 0 };
  let items = [];

  if (text.startsWith('[') || text.startsWith('{')) {
    const parsed = JSON.parse(text);
    items = Array.isArray(parsed) ? parsed : (parsed.tasks || [parsed]);
  } else {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const startIdx = lines[0] && lines[0].toLowerCase().includes('prompt') ? 1 : 0;
    for (let i = startIdx; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      if (cols.length >= 4) {
        items.push({
          topic: cols[0] || 'mixed',
          difficulty: cols[1] || 'medium',
          prompt: cols[2],
          answer: cols[3],
          wrong1: cols[4] || '',
          wrong2: cols[5] || '',
          hint: cols[6] || '',
        });
      }
    }
  }

  let count = 0;
  for (const it of items) {
    if (it && it.prompt && it.answer) {
      upsertCustomTask({ ...it, id: null });
      count++;
    }
  }
  return { imported: count };
}
