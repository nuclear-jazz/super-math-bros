/**
 * Ages 8–10 Math Task Engine for Super Mathe Bros v0.1.0.
 * Supports: add (+), sub (-), mul (×), div (:), units (mm/cm/m),
 * fractions (1/2, 1/4, 3/4, ...), decimals (2.25, 0.5, ...), and mixed.
 * Difficulties: easy, medium, hard.
 */

import { getCustomTasks } from './storage.js';

export const ALL_CORE_TOPICS = ['add', 'sub', 'mul', 'div', 'units', 'fractions', 'decimals'];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fmtNum(n) {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function uniqueChoices(correctStr, candidates, fallbackFn) {
  const set = new Set([correctStr]);
  for (const c of candidates) {
    if (set.size >= 3) break;
    if (c && c !== correctStr) set.add(c);
  }
  let guard = 0;
  while (set.size < 3 && guard < 40) {
    const fb = fallbackFn(guard++);
    if (fb && fb !== correctStr) set.add(fb);
  }
  return shuffle(Array.from(set).slice(0, 3));
}

function genAdd(difficulty) {
  let a, b, c = 0;
  let promptStr, ans, hintDe, hintEn;
  if (difficulty === 'easy') {
    a = randInt(12, 65);
    b = randInt(10, 99 - a);
    ans = a + b;
    promptStr = `${a} + ${b} = ?`;
    hintDe = `Zehner + Zehner, dann Einer + Einer!`;
    hintEn = `Add the tens first, then the ones!`;
  } else if (difficulty === 'medium') {
    a = randInt(75, 340);
    b = randInt(45, 495 - a);
    ans = a + b;
    promptStr = `${a} + ${b} = ?`;
    hintDe = `Rechne schrittweise: erst Zehner, dann Einer.`;
    hintEn = `Break it into hundreds, tens, and ones.`;
  } else {
    if (Math.random() < 0.35) {
      a = randInt(110, 350);
      b = randInt(45, 220);
      c = randInt(25, 150);
      ans = a + b + c;
      promptStr = `${a} + ${b} + ${c} = ?`;
      hintDe = `Addiere erst ${a} + ${b} = ${a + b}, dann + ${c}.`;
      hintEn = `First add ${a} + ${b} = ${a + b}, then + ${c}.`;
    } else {
      a = randInt(245, 680);
      b = randInt(135, 995 - a);
      ans = a + b;
      promptStr = `${a} + ${b} = ?`;
      hintDe = `Achte auf den Übertrag bei Einern und Zehnern!`;
      hintEn = `Watch the carry-over in ones and tens!`;
    }
  }

  const deltas = difficulty === 'easy'
    ? [-10, 10, -2, 2, -1, 1]
    : [-10, 10, -20, 20, -1, 1, 100, -100];
  const cand = shuffle(deltas)
    .map((d) => ans + d)
    .filter((v) => v > 0)
    .map(String);

  return {
    topic: 'add',
    difficulty,
    prompt: { de: promptStr, en: promptStr },
    correctAnswer: String(ans),
    choices: uniqueChoices(String(ans), cand, (i) => String(ans + i + 3)),
    hint: { de: hintDe, en: hintEn },
  };
}

function genSub(difficulty) {
  let a, b;
  if (difficulty === 'easy') {
    a = randInt(30, 98);
    b = randInt(11, a - 5);
  } else if (difficulty === 'medium') {
    a = randInt(130, 490);
    b = randInt(38, a - 25);
  } else {
    a = randInt(380, 990);
    b = randInt(125, a - 45);
  }
  const ans = a - b;
  const promptStr = `${a} - ${b} = ?`;
  const deltas = difficulty === 'easy'
    ? [-10, 10, -2, 2, -1, 1]
    : [-10, 10, -20, 20, -1, 1, 100];
  const cand = shuffle(deltas)
    .map((d) => ans + d)
    .filter((v) => v >= 0)
    .map(String);

  return {
    topic: 'sub',
    difficulty,
    prompt: { de: promptStr, en: promptStr },
    correctAnswer: String(ans),
    choices: uniqueChoices(String(ans), cand, (i) => String(ans + i + 4)),
    hint: {
      de: `Probe: Ergebnis + ${b} muss ${a} ergeben!`,
      en: `Check: answer + ${b} must equal ${a}!`,
    },
  };
}

function genMul(difficulty) {
  let a, b;
  if (difficulty === 'easy') {
    a = pick([2, 3, 4, 5, 10]);
    b = randInt(2, 9);
  } else if (difficulty === 'medium') {
    a = randInt(3, 10);
    b = randInt(3, 10);
  } else {
    const hardPairs = [
      [12, 6], [12, 7], [12, 8], [12, 9], [12, 12],
      [15, 4], [15, 6], [15, 8], [14, 5], [14, 7],
      [16, 4], [16, 5], [18, 5], [25, 4], [25, 6], [11, 9], [13, 6],
    ];
    [a, b] = pick(hardPairs);
  }
  if (Math.random() < 0.5) [a, b] = [b, a];
  const ans = a * b;
  const promptStr = `${a} × ${b} = ?`;
  const cand = shuffle([
    ans + a,
    ans - a,
    ans + b,
    ans - b,
    ans + 10,
    ans - 10,
  ])
    .filter((v) => v > 0)
    .map(String);

  return {
    topic: 'mul',
    difficulty,
    prompt: { de: promptStr, en: promptStr },
    correctAnswer: String(ans),
    choices: uniqueChoices(String(ans), cand, (i) => String(ans + i + 5)),
    hint: {
      de: `${a} × ${b} bedeutet ${a}-mal die ${b}!`,
      en: `${a} × ${b} means adding ${b} a total of ${a} times!`,
    },
  };
}

function genDiv(difficulty) {
  let divisor, quotient;
  if (difficulty === 'easy') {
    divisor = pick([2, 3, 4, 5, 10]);
    quotient = randInt(2, 9);
  } else if (difficulty === 'medium') {
    divisor = randInt(3, 10);
    quotient = randInt(3, 10);
  } else {
    divisor = pick([4, 6, 7, 8, 9, 12, 15]);
    quotient = randInt(6, 12);
  }
  const dividend = divisor * quotient;
  const promptStr = `${dividend} : ${divisor} = ?`;
  const cand = shuffle([
    quotient + 1,
    quotient - 1,
    quotient + 2,
    quotient - 2,
    divisor === quotient ? quotient + 3 : divisor,
  ])
    .filter((v) => v > 0)
    .map(String);

  return {
    topic: 'div',
    difficulty,
    prompt: { de: promptStr, en: promptStr },
    correctAnswer: String(quotient),
    choices: uniqueChoices(String(quotient), cand, (i) => String(quotient + i + 3)),
    hint: {
      de: `Umkehraufgabe: ? × ${divisor} = ${dividend}`,
      en: `Reverse check: ? × ${divisor} = ${dividend}`,
    },
  };
}

function genUnits(difficulty) {
  const easyPool = [
    { q: '1 m = ? cm', a: '100 cm', d: ['10 cm', '1000 cm'], hDe: 'Merke: 1 m = 100 cm', hEn: 'Remember: 1 m = 100 cm' },
    { q: '2 m = ? cm', a: '200 cm', d: ['20 cm', '2000 cm'], hDe: '1 m = 100 cm → 2 m = 200 cm', hEn: '1 m = 100 cm → 2 m = 200 cm' },
    { q: '3 m = ? cm', a: '300 cm', d: ['30 cm', '3000 cm'], hDe: '1 m = 100 cm → 3 m = 300 cm', hEn: '1 m = 100 cm → 3 m = 300 cm' },
    { q: '5 m = ? cm', a: '500 cm', d: ['50 cm', '5000 cm'], hDe: '1 m = 100 cm → 5 × 100 cm', hEn: '1 m = 100 cm → 5 × 100 cm' },
    { q: '1 cm = ? mm', a: '10 mm', d: ['100 mm', '1 mm'], hDe: 'Merke: 1 cm = 10 mm', hEn: 'Remember: 1 cm = 10 mm' },
    { q: '4 cm = ? mm', a: '40 mm', d: ['400 mm', '14 mm'], hDe: '1 cm = 10 mm → 4 × 10 mm', hEn: '1 cm = 10 mm → 4 × 10 mm' },
    { q: '7 cm = ? mm', a: '70 mm', d: ['700 mm', '17 mm'], hDe: '1 cm = 10 mm → 7 × 10 mm', hEn: '1 cm = 10 mm → 7 × 10 mm' },
    { q: '30 mm = ? cm', a: '3 cm', d: ['30 cm', '0.3 cm'], hDe: '10 mm = 1 cm → 30 : 10 = 3', hEn: '10 mm = 1 cm → 30 : 10 = 3' },
    { q: '60 mm = ? cm', a: '6 cm', d: ['60 cm', '600 cm'], hDe: '10 mm = 1 cm → 60 : 10 = 6', hEn: '10 mm = 1 cm → 60 : 10 = 6' },
    { q: '400 cm = ? m', a: '4 m', d: ['40 m', '400 m'], hDe: '100 cm = 1 m → 400 : 100 = 4', hEn: '100 cm = 1 m → 400 : 100 = 4' },
  ];

  const mediumPool = [
    { q: '1.5 m = ? cm', a: '150 cm', d: ['15 cm', '105 cm'], hDe: '1 m = 100 cm, 0.5 m = 50 cm', hEn: '1 m = 100 cm, 0.5 m = 50 cm' },
    { q: '250 cm = ? m', a: '2.5 m', d: ['25 m', '0.25 m'], hDe: '200 cm = 2 m, 50 cm = 0.5 m', hEn: '200 cm = 2 m, 50 cm = 0.5 m' },
    { q: '35 mm = ? cm', a: '3.5 cm', d: ['35 cm', '0.35 cm'], hDe: '30 mm = 3 cm und 5 mm = 0.5 cm', hEn: '30 mm = 3 cm and 5 mm = 0.5 cm' },
    { q: '4.5 cm = ? mm', a: '45 mm', d: ['450 mm', '4.5 mm'], hDe: '1 cm = 10 mm → 4.5 × 10 = 45', hEn: '1 cm = 10 mm → 4.5 × 10 = 45' },
    { q: '1 m = ? mm', a: '1000 mm', d: ['100 mm', '10 mm'], hDe: '1 m = 100 cm = 1000 mm', hEn: '1 m = 100 cm = 1000 mm' },
    { q: '2.25 m = ? cm', a: '225 cm', d: ['22.5 cm', '2250 cm'], hDe: '2 m = 200 cm + 25 cm = 225 cm', hEn: '2 m = 200 cm + 25 cm = 225 cm' },
    { q: '12 cm = ? mm', a: '120 mm', d: ['1200 mm', '22 mm'], hDe: '12 × 10 mm = 120 mm', hEn: '12 × 10 mm = 120 mm' },
    { q: '350 cm = ? m', a: '3.5 m', d: ['35 m', '3.05 m'], hDe: '350 : 100 = 3.5 m', hEn: '350 : 100 = 3.5 m' },
    { q: '50 cm = ? m', a: '0.5 m', d: ['5 m', '0.05 m'], hDe: '50 cm ist ein halber Meter (0.5 m)', hEn: '50 cm is half a meter (0.5 m)' },
  ];

  const hardPool = [
    { q: '1 m + 45 cm = ? cm', a: '145 cm', d: ['55 cm', '1045 cm'], hDe: '1 m = 100 cm → 100 + 45 = 145 cm', hEn: '1 m = 100 cm → 100 + 45 = 145 cm' },
    { q: '2 cm + 15 mm = ? mm', a: '35 mm', d: ['17 mm', '215 mm'], hDe: '2 cm = 20 mm → 20 + 15 = 35 mm', hEn: '2 cm = 20 mm → 20 + 15 = 35 mm' },
    { q: '1 m - 30 cm = ? cm', a: '70 cm', d: ['60 cm', '700 cm'], hDe: '100 cm - 30 cm = 70 cm', hEn: '100 cm - 30 cm = 70 cm' },
    { q: '3 cm - 8 mm = ? mm', a: '22 mm', d: ['28 mm', '12 mm'], hDe: '3 cm = 30 mm → 30 - 8 = 22 mm', hEn: '3 cm = 30 mm → 30 - 8 = 22 mm' },
    { q: '1.5 m + 50 cm = ? m', a: '2 m', d: ['1.55 m', '2.5 m'], hDe: '50 cm = 0.5 m → 1.5 + 0.5 = 2 m', hEn: '50 cm = 0.5 m → 1.5 + 0.5 = 2 m' },
    { q: '500 mm = ? cm', a: '50 cm', d: ['5 cm', '5000 cm'], hDe: '10 mm = 1 cm → 500 : 10 = 50 cm', hEn: '10 mm = 1 cm → 500 : 10 = 50 cm' },
    { q: '2 m - 75 cm = ? cm', a: '125 cm', d: ['135 cm', '25 cm'], hDe: '2 m = 200 cm → 200 - 75 = 125 cm', hEn: '2 m = 200 cm → 200 - 75 = 125 cm' },
    { q: '2.5 m = ? mm', a: '2500 mm', d: ['250 mm', '25 mm'], hDe: '1 m = 1000 mm → 2.5 × 1000', hEn: '1 m = 1000 mm → 2.5 × 1000' },
  ];

  const pool = difficulty === 'easy' ? easyPool : difficulty === 'medium' ? mediumPool : hardPool;
  const item = pick(pool);
  return {
    topic: 'units',
    difficulty,
    prompt: { de: item.q, en: item.q },
    correctAnswer: item.a,
    choices: shuffle([item.a, ...item.d]),
    hint: { de: item.hDe, en: item.hEn },
  };
}

function genFractions(difficulty) {
  const easyPool = [
    { de: '1/2 von 10 = ?', en: '1/2 of 10 = ?', a: '5', d: ['4', '6'], hDe: 'Die Hälfte von 10 ist 10 : 2 = 5', hEn: 'Half of 10 is 10 : 2 = 5' },
    { de: '1/2 von 12 = ?', en: '1/2 of 12 = ?', a: '6', d: ['4', '8'], hDe: '12 : 2 = 6', hEn: '12 : 2 = 6' },
    { de: '1/2 von 18 = ?', en: '1/2 of 18 = ?', a: '9', d: ['8', '10'], hDe: '18 : 2 = 9', hEn: '18 : 2 = 9' },
    { de: '1/2 von 24 = ?', en: '1/2 of 24 = ?', a: '12', d: ['6', '14'], hDe: '24 : 2 = 12', hEn: '24 : 2 = 12' },
    { de: '1/4 von 12 = ?', en: '1/4 of 12 = ?', a: '3', d: ['4', '6'], hDe: 'Ein Viertel von 12 ist 12 : 4 = 3', hEn: 'One quarter of 12 is 12 : 4 = 3' },
    { de: '1/4 von 16 = ?', en: '1/4 of 16 = ?', a: '4', d: ['8', '2'], hDe: '16 : 4 = 4', hEn: '16 : 4 = 4' },
    { de: '1/4 von 20 = ?', en: '1/4 of 20 = ?', a: '5', d: ['4', '10'], hDe: '20 : 4 = 5', hEn: '20 : 4 = 5' },
    { de: '1/2 + 1/2 = ?', en: '1/2 + 1/2 = ?', a: '1', d: ['1/4', '2'], hDe: 'Zwei Hälften ergeben 1 Ganzes!', hEn: 'Two halves make 1 whole!' },
  ];

  const mediumPool = [
    { de: '1/4 + 2/4 = ?', en: '1/4 + 2/4 = ?', a: '3/4', d: ['3/8', '1/2'], hDe: 'Gleicher Nenner: 1 + 2 = 3 Viertel', hEn: 'Same denominator: 1 + 2 = 3 quarters' },
    { de: '3/4 - 1/4 = ?', en: '3/4 - 1/4 = ?', a: '1/2', d: ['1/4', '2/8'], hDe: '2/4 ist genau so groß wie 1/2!', hEn: '2/4 is the same as 1/2!' },
    { de: '3/4 von 20 = ?', en: '3/4 of 20 = ?', a: '15', d: ['5', '10'], hDe: '1/4 von 20 = 5, also 3/4 = 3 × 5 = 15', hEn: '1/4 of 20 = 5, so 3/4 = 3 × 5 = 15' },
    { de: '3/4 von 16 = ?', en: '3/4 of 16 = ?', a: '12', d: ['4', '8'], hDe: '1/4 von 16 = 4 → 3 × 4 = 12', hEn: '1/4 of 16 = 4 → 3 × 4 = 12' },
    { de: '2/3 von 18 = ?', en: '2/3 of 18 = ?', a: '12', d: ['6', '9'], hDe: '1/3 von 18 = 6 → 2 × 6 = 12', hEn: '1/3 of 18 = 6 → 2 × 6 = 12' },
    { de: '1/5 + 3/5 = ?', en: '1/5 + 3/5 = ?', a: '4/5', d: ['4/10', '2/5'], hDe: 'Zähler addieren: 1 + 3 = 4 Fünftel', hEn: 'Add numerators: 1 + 3 = 4 fifths' },
    { de: '1/3 von 27 = ?', en: '1/3 of 27 = ?', a: '9', d: ['6', '12'], hDe: '27 : 3 = 9', hEn: '27 : 3 = 9' },
    { de: '1/4 + 3/4 = ?', en: '1/4 + 3/4 = ?', a: '1', d: ['4/8', '1/2'], hDe: '4/4 ergibt 1 Ganzes!', hEn: '4/4 equals 1 whole!' },
  ];

  const hardPool = [
    { de: '1/2 + 1/4 = ?', en: '1/2 + 1/4 = ?', a: '3/4', d: ['2/6', '1/4'], hDe: '1/2 = 2/4, also 2/4 + 1/4 = 3/4', hEn: '1/2 = 2/4, so 2/4 + 1/4 = 3/4' },
    { de: '1 - 1/4 = ?', en: '1 - 1/4 = ?', a: '3/4', d: ['1/2', '1/4'], hDe: '1 = 4/4 → 4/4 - 1/4 = 3/4', hEn: '1 = 4/4 → 4/4 - 1/4 = 3/4' },
    { de: '1/2 als Dezimal?', en: '1/2 as decimal?', a: '0.5', d: ['0.2', '0.25'], hDe: 'Die Hälfte von 1 ist 0.5', hEn: 'Half of 1 is 0.5' },
    { de: '1/4 als Dezimal?', en: '1/4 as decimal?', a: '0.25', d: ['0.4', '0.5'], hDe: 'Die Hälfte von 0.5 ist 0.25', hEn: 'Half of 0.5 is 0.25' },
    { de: '3/4 als Dezimal?', en: '3/4 as decimal?', a: '0.75', d: ['0.34', '0.5'], hDe: '3 × 0.25 = 0.75', hEn: '3 × 0.25 = 0.75' },
    { de: '3/4 von 40 = ?', en: '3/4 of 40 = ?', a: '30', d: ['10', '20'], hDe: '1/4 von 40 = 10 → 3 × 10 = 30', hEn: '1/4 of 40 = 10 → 3 × 10 = 30' },
    { de: '2/5 von 50 = ?', en: '2/5 of 50 = ?', a: '20', d: ['10', '25'], hDe: '1/5 von 50 = 10 → 2 × 10 = 20', hEn: '1/5 of 50 = 10 → 2 × 10 = 20' },
    { de: '1 1/2 + 1/2 = ?', en: '1 1/2 + 1/2 = ?', a: '2', d: ['1.5', '2.5'], hDe: '1.5 + 0.5 = 2', hEn: '1.5 + 0.5 = 2' },
  ];

  const pool = difficulty === 'easy' ? easyPool : difficulty === 'medium' ? mediumPool : hardPool;
  const item = pick(pool);
  return {
    topic: 'fractions',
    difficulty,
    prompt: { de: item.de, en: item.en },
    correctAnswer: item.a,
    choices: shuffle([item.a, ...item.d]),
    hint: { de: item.hDe, en: item.hEn },
  };
}

function genDecimals(difficulty) {
  if (difficulty === 'easy') {
    const aInt = randInt(1, 7);
    const bInt = randInt(1, 5);
    const isAdd = Math.random() < 0.6;
    if (isAdd) {
      const a = aInt + 0.5;
      const b = bInt + 0.5;
      const ans = a + b;
      const promptStr = `${fmtNum(a)} + ${fmtNum(b)} = ?`;
      return {
        topic: 'decimals',
        difficulty,
        prompt: { de: promptStr, en: promptStr },
        correctAnswer: fmtNum(ans),
        choices: uniqueChoices(fmtNum(ans), [fmtNum(ans - 0.5), fmtNum(ans + 0.5), fmtNum(ans - 1)], (i) => fmtNum(ans + i + 1)),
        hint: { de: '0.5 + 0.5 = 1! Zähle dann die Ganzen dazu.', en: '0.5 + 0.5 = 1! Then add the whole numbers.' },
      };
    } else {
      const big = randInt(3, 9) + 0.5;
      const small = randInt(1, Math.floor(big) - 1) + 0.5;
      const ans = big - small;
      const promptStr = `${fmtNum(big)} - ${fmtNum(small)} = ?`;
      return {
        topic: 'decimals',
        difficulty,
        prompt: { de: promptStr, en: promptStr },
        correctAnswer: fmtNum(ans),
        choices: uniqueChoices(fmtNum(ans), [fmtNum(ans + 0.5), fmtNum(ans + 1), fmtNum(Math.max(0.5, ans - 0.5))], (i) => fmtNum(ans + i + 1.5)),
        hint: { de: '0.5 - 0.5 = 0! Ziehe dann die Ganzen ab.', en: '0.5 - 0.5 = 0! Then subtract the whole numbers.' },
      };
    }
  }

  if (difficulty === 'medium') {
    const mediumPool = [
      { q: '2.25 + 1.5 = ?', a: '3.75', d: ['3.3', '3.25'], hDe: '2 + 1 = 3 und 0.25 + 0.50 = 0.75', hEn: '2 + 1 = 3 and 0.25 + 0.50 = 0.75' },
      { q: '3.75 - 1.25 = ?', a: '2.5', d: ['2.25', '2.75'], hDe: '3 - 1 = 2 und 0.75 - 0.25 = 0.50', hEn: '3 - 1 = 2 and 0.75 - 0.25 = 0.50' },
      { q: '1.25 + 0.75 = ?', a: '2', d: ['1.9', '2.25'], hDe: '0.25 + 0.75 = 1.00 → 1 + 1 = 2', hEn: '0.25 + 0.75 = 1.00 → 1 + 1 = 2' },
      { q: '4.5 - 2.25 = ?', a: '2.25', d: ['2.75', '2.05'], hDe: '4.50 - 2.25 = 2.25', hEn: '4.50 - 2.25 = 2.25' },
      { q: '2.75 + 1.25 = ?', a: '4', d: ['3.9', '4.25'], hDe: '0.75 + 0.25 = 1 → 2 + 1 + 1 = 4', hEn: '0.75 + 0.25 = 1 → 2 + 1 + 1 = 4' },
      { q: '0.5 + 2.25 = ?', a: '2.75', d: ['2.3', '3.25'], hDe: '0.50 + 0.25 = 0.75', hEn: '0.50 + 0.25 = 0.75' },
      { q: '5 - 1.25 = ?', a: '3.75', d: ['4.25', '3.25'], hDe: '5 - 1 = 4, dann 4 - 0.25 = 3.75', hEn: '5 - 1 = 4, then 4 - 0.25 = 3.75' },
      { q: '3.25 + 2.5 = ?', a: '5.75', d: ['5.3', '6.25'], hDe: '3 + 2 = 5 und 0.25 + 0.50 = 0.75', hEn: '3 + 2 = 5 and 0.25 + 0.50 = 0.75' },
    ];
    const item = pick(mediumPool);
    return {
      topic: 'decimals',
      difficulty,
      prompt: { de: item.q, en: item.q },
      correctAnswer: item.a,
      choices: shuffle([item.a, ...item.d]),
      hint: { de: item.hDe, en: item.hEn },
    };
  }

  const hardPool = [
    { q: '2.25 × 2 = ?', a: '4.5', d: ['4.25', '5.5'], hDe: '2 × 2 = 4 und 2 × 0.25 = 0.5', hEn: '2 × 2 = 4 and 2 × 0.25 = 0.5' },
    { q: '1.25 × 4 = ?', a: '5', d: ['4.5', '5.25'], hDe: '4 × 1 = 4 und 4 × 0.25 = 1', hEn: '4 × 1 = 4 and 4 × 0.25 = 1' },
    { q: '5.25 - 1.75 = ?', a: '3.5', d: ['3.75', '4.5'], hDe: '5.25 - 1 = 4.25, dann - 0.75 = 3.5', hEn: '5.25 - 1 = 4.25, then - 0.75 = 3.5' },
    { q: '2.75 + 3.5 = ?', a: '6.25', d: ['5.75', '6.75'], hDe: '2.75 + 0.25 = 3 → 3 + 3.25 = 6.25', hEn: '2.75 + 0.25 = 3 → 3 + 3.25 = 6.25' },
    { q: '6.5 - 2.75 = ?', a: '3.75', d: ['4.25', '3.25'], hDe: '6.50 - 2.50 = 4, dann - 0.25 = 3.75', hEn: '6.50 - 2.50 = 4, then - 0.25 = 3.75' },
    { q: '4.5 : 2 = ?', a: '2.25', d: ['2.5', '2.15'], hDe: 'Die Hälfte von 4 ist 2, von 0.5 ist 0.25', hEn: 'Half of 4 is 2, half of 0.5 is 0.25' },
    { q: '3.25 + 2.75 = ?', a: '6', d: ['5.5', '6.5'], hDe: '0.25 + 0.75 = 1 → 3 + 2 + 1 = 6', hEn: '0.25 + 0.75 = 1 → 3 + 2 + 1 = 6' },
    { q: '7.5 : 2 = ?', a: '3.75', d: ['3.5', '3.25'], hDe: 'Hälfte von 7 ist 3.5, plus 0.25 = 3.75', hEn: 'Half of 7 is 3.5, plus 0.25 = 3.75' },
  ];
  const item = pick(hardPool);
  return {
    topic: 'decimals',
    difficulty,
    prompt: { de: item.q, en: item.q },
    correctAnswer: item.a,
    choices: shuffle([item.a, ...item.d]),
    hint: { de: item.hDe, en: item.hEn },
  };
}

let taskCounter = 0;

export function generateTask(topic, difficulty) {
  const actualTopic = topic === 'mixed' ? pick(ALL_CORE_TOPICS) : topic;
  let task;
  switch (actualTopic) {
    case 'add': task = genAdd(difficulty); break;
    case 'sub': task = genSub(difficulty); break;
    case 'mul': task = genMul(difficulty); break;
    case 'div': task = genDiv(difficulty); break;
    case 'units': task = genUnits(difficulty); break;
    case 'fractions': task = genFractions(difficulty); break;
    case 'decimals': task = genDecimals(difficulty); break;
    default: task = genAdd(difficulty);
  }
  return {
    ...task,
    id: `t_${++taskCounter}`,
  };
}

function toEngineTask(customItem) {
  const hint = customItem.hint || `${customItem.prompt} → ?`;
  const choices = shuffle([customItem.answer, customItem.wrong1, customItem.wrong2]);
  return {
    id: `ct_${++taskCounter}`,
    topic: customItem.topic || 'mixed',
    difficulty: customItem.difficulty || 'medium',
    prompt: { de: customItem.prompt, en: customItem.prompt },
    correctAnswer: customItem.answer,
    choices,
    hint: { de: hint, en: hint },
    isCustom: true,
  };
}

export function generateTaskBatch(topic, difficulty, count = 8) {
  const results = [];
  const seenPrompts = new Set();

  // Pull matching custom tasks first if playing 'custom' or if user added custom tasks for this topic!
  const allCustom = getCustomTasks();
  let matchingCustom = [];
  if (topic === 'custom') {
    matchingCustom = allCustom.filter((c) => c.difficulty === difficulty);
    if (matchingCustom.length < count) {
      const rest = allCustom.filter((c) => c.difficulty !== difficulty);
      matchingCustom = [...matchingCustom, ...rest];
    }
  } else {
    matchingCustom = allCustom.filter(
      (c) => c.difficulty === difficulty && (topic === 'mixed' || c.topic === topic)
    );
  }

  for (const c of shuffle(matchingCustom)) {
    if (results.length >= count) break;
    if (seenPrompts.has(c.prompt)) continue;
    seenPrompts.add(c.prompt);
    results.push(toEngineTask(c));
  }

  // Fill remaining stations up to count with generated ages 8–10 tasks
  let idx = 0;
  while (results.length < count) {
    const chosenTopic = (topic === 'mixed' || topic === 'custom')
      ? ALL_CORE_TOPICS[idx % ALL_CORE_TOPICS.length]
      : topic;
    let task = generateTask(chosenTopic, difficulty);
    let tries = 0;
    while (seenPrompts.has(task.prompt.de) && tries < 10) {
      task = generateTask(chosenTopic, difficulty);
      tries++;
    }
    seenPrompts.add(task.prompt.de);
    results.push(task);
    idx++;
  }
  return results;
}
