import { DEFAULT_LANG, t } from './i18n.js';
import { audio } from './audio.js';
import { MathBrosGame } from './game.js';

let currentLang = DEFAULT_LANG;
let selectedTopic = 'mixed';
let selectedDifficulty = 'medium';
let touchVisible = false;
let lastHudState = null;

// Elements
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const canvas = document.getElementById('game-canvas');

const uiTitle = document.getElementById('ui-title');
const uiSubtitle = document.getElementById('ui-subtitle');
const uiChooseTarget = document.getElementById('ui-choose-target');
const uiChooseDifficulty = document.getElementById('ui-choose-difficulty');
const btnStartGame = document.getElementById('btn-start-game');
const uiControlsFooter = document.getElementById('ui-controls-footer');

const hudHearts = document.getElementById('hud-hearts');
const hudCoins = document.getElementById('hud-coins');
const hudScore = document.getElementById('hud-score');
const hudWorld = document.getElementById('hud-world');
const hudStation = document.getElementById('hud-station');
const hudTaskLabel = document.getElementById('hud-task-label');
const hudTaskPrompt = document.getElementById('hud-task-prompt');
const hudDiffLabel = document.getElementById('hud-diff-label');
const btnHudLang = document.getElementById('btn-hud-lang');
const btnHudTouch = document.getElementById('btn-hud-touch');
const btnHudSound = document.getElementById('btn-hud-sound');
const btnHudMenu = document.getElementById('btn-hud-menu');

const feedbackBanner = document.getElementById('feedback-banner');
const touchControls = document.getElementById('touch-controls');
const touchJump = document.getElementById('touch-jump');

const victoryOverlay = document.getElementById('victory-overlay');
const vicTitle = document.getElementById('vic-title');
const vicSubtitle = document.getElementById('vic-subtitle');
const vicScoreLbl = document.getElementById('vic-score-lbl');
const vicCoinsLbl = document.getElementById('vic-coins-lbl');
const vicAccLbl = document.getElementById('vic-acc-lbl');
const vicSolvedLbl = document.getElementById('vic-solved-lbl');
const vicScoreVal = document.getElementById('vic-score-val');
const vicCoinsVal = document.getElementById('vic-coins-val');
const vicAccVal = document.getElementById('vic-acc-val');
const vicSolvedVal = document.getElementById('vic-solved-val');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnBackMenu = document.getElementById('btn-back-menu');

const game = new MathBrosGame(canvas, {
  onHudUpdate: (state) => {
    lastHudState = state;
    renderHud(state);
  },
  onBanner: (banner) => {
    if (!banner) {
      feedbackBanner.classList.add('hidden');
      return;
    }
    feedbackBanner.textContent = banner.text;
    feedbackBanner.className = `feedback-banner ${banner.type}`;
  },
  onVictory: (summary) => {
    vicScoreVal.textContent = String(summary.score);
    vicCoinsVal.textContent = String(summary.coins);
    vicAccVal.textContent = `${summary.accuracy}%`;
    vicSolvedVal.textContent = `${summary.solved}/${summary.total}`;
    victoryOverlay.classList.remove('hidden');
  },
});

function applyTranslations() {
  const s = t(currentLang);
  document.documentElement.lang = currentLang;
  document.title = `${s.gameTitle} — v0.1.0`;

  uiTitle.textContent = s.gameTitle;
  uiSubtitle.textContent = s.subtitle;
  uiChooseTarget.textContent = s.chooseTarget;
  uiChooseDifficulty.textContent = s.chooseDifficulty;
  btnStartGame.textContent = s.startGame;
  uiControlsFooter.textContent = s.controlsFooter;

  // Topic buttons
  document.querySelectorAll('.topic-btn[data-topic]').forEach((btn) => {
    const key = btn.dataset.topic;
    btn.textContent = s.topics[key] || key;
    btn.classList.toggle('selected', key === selectedTopic);
  });

  // Start difficulty buttons
  document.querySelectorAll('.diff-btn[data-diff]').forEach((btn) => {
    const d = btn.dataset.diff;
    const isSel = d === selectedDifficulty;
    btn.textContent = isSel ? `▶ ${s.difficulty[d]}` : s.difficulty[d];
    btn.classList.toggle('selected', isSel);
  });

  // Language switcher active button
  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  // HUD static labels
  hudWorld.textContent = s.hud.world;
  hudDiffLabel.textContent = s.hud.difficultyLabel;
  btnHudLang.textContent = currentLang === 'de' ? 'DE / EN' : 'EN / DE';
  btnHudTouch.textContent = s.hud.touch;
  btnHudSound.textContent = audio.isMuted() ? s.hud.soundOff : s.hud.soundOn;
  btnHudMenu.textContent = s.hud.menu;
  touchJump.textContent = s.hud.jumpBtn;

  // Live difficulty pills
  document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
    const d = pill.dataset.liveDiff;
    pill.textContent = s.difficulty[d];
  });

  // Victory screen labels
  vicTitle.textContent = s.victory.title;
  vicSubtitle.textContent = s.victory.subtitle;
  vicScoreLbl.textContent = s.victory.score;
  vicCoinsLbl.textContent = s.victory.coins;
  vicAccLbl.textContent = s.victory.accuracy;
  vicSolvedLbl.textContent = s.victory.solved;
  btnPlayAgain.textContent = s.victory.playAgain;
  btnBackMenu.textContent = s.victory.backToMenu;

  if (lastHudState) {
    renderHud(lastHudState);
  }
}

function renderHud(state) {
  const s = t(currentLang);
  hudHearts.textContent = '♥'.repeat(state.hearts) + '♡'.repeat(Math.max(0, 3 - state.hearts));
  hudCoins.textContent = String(state.coins);
  hudScore.textContent = String(state.score).padStart(5, '0');
  hudStation.textContent = `${s.hud.station} ${state.stationIndex}/${state.stationTotal}`;

  if (state.allSolved) {
    hudTaskLabel.textContent = s.hud.world;
    hudTaskPrompt.textContent = '🏁 ' + (currentLang === 'de' ? 'AB ZUR FAHNE!' : 'TO THE FLAGPOLE!');
  } else if (state.currentTask) {
    const topicLabel = s.topicShort[state.currentTask.topic] || state.currentTask.topic.toUpperCase();
    hudTaskLabel.textContent = `${s.hud.task} (${topicLabel}):`;
    hudTaskPrompt.textContent = state.currentTask.prompt[currentLang] || state.currentTask.prompt.de;
  }

  document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.liveDiff === state.difficulty);
  });
}

function switchLanguage(lang) {
  currentLang = lang;
  game.setLanguage(lang);
  applyTranslations();
  audio.playSwitch();
}

function launchLevel() {
  victoryOverlay.classList.add('hidden');
  feedbackBanner.classList.add('hidden');
  startScreen.classList.remove('active');
  gameScreen.classList.add('active');
  game.startRun(selectedTopic, selectedDifficulty, currentLang);
  audio.playSwitch();
}

function returnToMenu() {
  game.stop();
  victoryOverlay.classList.add('hidden');
  gameScreen.classList.remove('active');
  startScreen.classList.add('active');
  applyTranslations();
}

// Start Screen bindings
document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => switchLanguage(btn.dataset.lang));
});

document.querySelectorAll('.topic-btn[data-topic]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedTopic = btn.dataset.topic;
    applyTranslations();
    audio.playSwitch();
  });
});

document.querySelectorAll('.diff-btn[data-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedDifficulty = btn.dataset.diff;
    applyTranslations();
    audio.playSwitch();
  });
});

btnStartGame.addEventListener('click', launchLevel);

// Live HUD bindings
document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
  pill.addEventListener('click', () => {
    const nextDiff = pill.dataset.liveDiff;
    selectedDifficulty = nextDiff;
    game.setDifficultyLive(nextDiff);
    pill.blur();
  });
});

btnHudLang.addEventListener('click', () => {
  switchLanguage(currentLang === 'de' ? 'en' : 'de');
  btnHudLang.blur();
});

btnHudTouch.addEventListener('click', () => {
  touchVisible = !touchVisible;
  touchControls.classList.toggle('hidden', !touchVisible);
  btnHudTouch.classList.toggle('active', touchVisible);
  btnHudTouch.blur();
});

btnHudSound.addEventListener('click', () => {
  audio.setMuted(!audio.isMuted());
  applyTranslations();
  btnHudSound.blur();
});

btnHudMenu.addEventListener('click', returnToMenu);
btnPlayAgain.addEventListener('click', launchLevel);
btnBackMenu.addEventListener('click', returnToMenu);

// Keyboard Controls
const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
};

window.addEventListener('keydown', (e) => {
  const action = KEY_MAP[e.code];
  if (action && gameScreen.classList.contains('active')) {
    e.preventDefault();
    game.setInput(action, true);
  }
});

window.addEventListener('keyup', (e) => {
  const action = KEY_MAP[e.code];
  if (action) {
    game.setInput(action, false);
  }
});

window.addEventListener('blur', () => {
  game.setInput('left', false);
  game.setInput('right', false);
  game.setInput('jump', false);
});

// Touch Controls bindings
function bindTouchButton(el, action) {
  const onDown = (e) => {
    e.preventDefault();
    game.setInput(action, true);
  };
  const onUp = (e) => {
    e.preventDefault();
    game.setInput(action, false);
  };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onUp);
}

bindTouchButton(document.getElementById('touch-left'), 'left');
bindTouchButton(document.getElementById('touch-right'), 'right');
bindTouchButton(touchJump, 'jump');

// Auto-enable touch buttons on coarse pointer devices (tablets/phones)
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  touchVisible = true;
  touchControls.classList.remove('hidden');
  btnHudTouch.classList.add('active');
}

// Initial render
applyTranslations();
