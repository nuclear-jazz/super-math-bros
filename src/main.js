import { DEFAULT_LANG, t } from './i18n.js';
import { audio } from './audio.js';
import { rosalinaVoice } from './voice.js';
import { MathBrosGame } from './game.js';
import { StartScreenScene } from './startScene.js';

let currentLang = DEFAULT_LANG;
let selectedTopic = 'mixed';
let selectedDifficulty = 'medium';
let currentLevelId = '1-1';
let touchVisible = false;
let lastHudState = null;
let lastVictorySummary = null;

// Elements
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const canvas = document.getElementById('game-canvas');
const startSceneCanvas = document.getElementById('start-scene-canvas');
const startScene = startSceneCanvas ? new StartScreenScene(startSceneCanvas) : null;

const uiTitle = document.getElementById('ui-title');
const uiSubtitle = document.getElementById('ui-subtitle');
const uiChooseTarget = document.getElementById('ui-choose-target');
const uiChooseDifficulty = document.getElementById('ui-choose-difficulty');
const uiCampaignNote = document.getElementById('ui-campaign-note');
const btnStartGame = document.getElementById('btn-start-game');
const btnTestVoice = document.getElementById('btn-test-voice');
const uiControlsFooter = document.getElementById('ui-controls-footer');

const hudHearts = document.getElementById('hud-hearts');
const hudCoins = document.getElementById('hud-coins');
const hudScore = document.getElementById('hud-score');
const hudWorld = document.getElementById('hud-world');
const hudStation = document.getElementById('hud-station');
const hudTaskLabel = document.getElementById('hud-task-label');
const hudTaskPrompt = document.getElementById('hud-task-prompt');
const hudDiffLabel = document.getElementById('hud-diff-label');
const btnHudRead = document.getElementById('btn-hud-read');
const btnHudVoice = document.getElementById('btn-hud-voice');
const btnHudEcho = document.getElementById('btn-hud-echo');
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
const btnNextWorld = document.getElementById('btn-next-world');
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
    lastVictorySummary = summary;
    renderVictory(summary);
    victoryOverlay.classList.remove('hidden');
  },
});

function renderVictory(summary) {
  const s = t(currentLang);
  const wMeta = s.worlds[summary.levelId] || s.worlds['1-1'];
  const hasNext = Boolean(summary.nextLevelId);

  vicTitle.textContent = hasNext ? s.victory.levelTitle(wMeta.code) : s.victory.campaignTitle;
  vicSubtitle.textContent = hasNext ? s.victory.subtitle : s.victory.campaignSubtitle;
  vicScoreLbl.textContent = s.victory.score;
  vicCoinsLbl.textContent = s.victory.coins;
  vicAccLbl.textContent = s.victory.accuracy;
  vicSolvedLbl.textContent = s.victory.solved;
  vicScoreVal.textContent = String(summary.score);
  vicCoinsVal.textContent = String(summary.coins);
  vicAccVal.textContent = `${summary.accuracy}%`;
  vicSolvedVal.textContent = String(summary.solved);

  if (hasNext) {
    const nextMeta = s.worlds[summary.nextLevelId];
    btnNextWorld.textContent = s.victory.nextWorld(nextMeta.code, nextMeta.name);
    btnNextWorld.classList.remove('hidden');
    btnPlayAgain.classList.add('hidden');
  } else {
    btnNextWorld.classList.add('hidden');
    btnPlayAgain.textContent = s.victory.playAgain;
    btnPlayAgain.classList.remove('hidden');
  }
  btnBackMenu.textContent = s.victory.backToMenu;
}

function applyTranslations() {
  const s = t(currentLang);
  document.documentElement.lang = currentLang;
  document.title = `${s.gameTitle} — v0.4.0`;

  uiTitle.textContent = s.gameTitle;
  uiSubtitle.textContent = s.subtitle;
  uiChooseTarget.textContent = s.chooseTarget;
  uiChooseDifficulty.textContent = s.chooseDifficulty;
  uiCampaignNote.textContent = s.campaignNote;
  btnStartGame.textContent = s.startGame;
  btnTestVoice.textContent = s.testVoiceBtn;
  uiControlsFooter.textContent = s.controlsFooter;

  document.querySelectorAll('.topic-btn[data-topic]').forEach((btn) => {
    const key = btn.dataset.topic;
    btn.textContent = s.topics[key] || key;
    btn.classList.toggle('selected', key === selectedTopic);
  });

  document.querySelectorAll('.diff-btn[data-diff]').forEach((btn) => {
    const d = btn.dataset.diff;
    const isSel = d === selectedDifficulty;
    btn.textContent = isSel ? `▶ ${s.difficulty[d]}` : s.difficulty[d];
    btn.classList.toggle('selected', isSel);
  });

  document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  hudDiffLabel.textContent = s.hud.difficultyLabel;
  btnHudRead.textContent = s.hud.readBtn;
  btnHudVoice.textContent = rosalinaVoice.isEnabled() ? s.hud.voiceOn : s.hud.voiceOff;
  btnHudVoice.classList.toggle('active', rosalinaVoice.isEnabled());
  btnHudEcho.textContent = rosalinaVoice.isEchoEnabled() ? s.hud.echoOn : s.hud.echoOff;
  btnHudEcho.classList.toggle('active', rosalinaVoice.isEchoEnabled());
  btnHudLang.textContent = currentLang === 'de' ? 'DE / EN' : 'EN / DE';
  btnHudTouch.textContent = s.hud.touch;
  btnHudSound.textContent = audio.isMuted() ? s.hud.soundOff : s.hud.soundOn;
  btnHudMenu.textContent = s.hud.menu;
  touchJump.textContent = s.hud.jumpBtn;

  document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
    const d = pill.dataset.liveDiff;
    pill.textContent = s.difficulty[d];
  });

  if (lastHudState) renderHud(lastHudState);
  if (lastVictorySummary && !victoryOverlay.classList.contains('hidden')) {
    renderVictory(lastVictorySummary);
  }
}

function renderHud(state) {
  const s = t(currentLang);
  const wMeta = s.worlds[state.levelId] || s.worlds['1-1'];
  hudWorld.textContent = `${wMeta.code} • ${wMeta.name}`;
  hudHearts.textContent = '♥'.repeat(state.hearts) + '♡'.repeat(Math.max(0, 3 - state.hearts));
  hudCoins.textContent = String(state.coins);
  hudScore.textContent = String(state.score).padStart(5, '0');
  hudStation.textContent = `${s.hud.station} ${state.stationIndex}/${state.stationTotal}`;

  if (state.allSolved) {
    hudTaskLabel.textContent = wMeta.code;
    if (state.goalType === 'axe') {
      hudTaskPrompt.textContent = '🪓 ' + (currentLang === 'de' ? 'HOL DIE BURG-AXT!' : 'GRAB THE CASTLE AXE!');
    } else {
      hudTaskPrompt.textContent = '🏁 ' + (currentLang === 'de' ? 'AB ZUR FAHNE!' : 'TO THE FLAGPOLE!');
    }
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
  if (startScene) startScene.setLanguage(lang);
  applyTranslations();
  audio.playSwitch();
}

// Always starts cleanly from World 1-1!
function launchFreshAdventure() {
  if (startScene) startScene.stop();
  currentLevelId = '1-1';
  lastVictorySummary = null;
  victoryOverlay.classList.add('hidden');
  feedbackBanner.classList.add('hidden');
  startScreen.classList.remove('active');
  gameScreen.classList.add('active');
  game.startRun(selectedTopic, selectedDifficulty, currentLang, '1-1', null);
  audio.playSwitch();
}

// Progress seamlessly to the next world (1-1 -> 1-2 -> 1-3 -> 1-4) carrying score & coins!
function launchNextWorld() {
  if (!lastVictorySummary || !lastVictorySummary.nextLevelId) {
    launchFreshAdventure();
    return;
  }
  currentLevelId = lastVictorySummary.nextLevelId;
  const carryStats = {
    score: lastVictorySummary.score,
    coins: lastVictorySummary.coins,
    totalAttempts: lastVictorySummary.totalAttempts,
    correctCount: lastVictorySummary.solved,
  };
  lastVictorySummary = null;
  victoryOverlay.classList.add('hidden');
  feedbackBanner.classList.add('hidden');
  game.startRun(selectedTopic, selectedDifficulty, currentLang, currentLevelId, carryStats);
  audio.playSwitch();
}

function returnToMenu() {
  game.stop();
  lastVictorySummary = null;
  victoryOverlay.classList.add('hidden');
  gameScreen.classList.remove('active');
  startScreen.classList.add('active');
  if (startScene) startScene.start();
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

btnStartGame.addEventListener('click', launchFreshAdventure);
btnTestVoice.addEventListener('click', () => {
  audio.playStarChime();
  rosalinaVoice.greet(currentLang);
});

// Live HUD bindings
document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
  pill.addEventListener('click', () => {
    const nextDiff = pill.dataset.liveDiff;
    selectedDifficulty = nextDiff;
    game.setDifficultyLive(nextDiff);
    pill.blur();
  });
});

btnHudRead.addEventListener('click', () => {
  game.readCurrentTask();
  btnHudRead.blur();
});

btnHudVoice.addEventListener('click', () => {
  rosalinaVoice.setEnabled(!rosalinaVoice.isEnabled());
  applyTranslations();
  btnHudVoice.blur();
});

btnHudEcho.addEventListener('click', () => {
  rosalinaVoice.setEchoEnabled(!rosalinaVoice.isEchoEnabled());
  applyTranslations();
  btnHudEcho.blur();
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
btnNextWorld.addEventListener('click', launchNextWorld);
btnPlayAgain.addEventListener('click', launchFreshAdventure);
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
  if (!gameScreen.classList.contains('active')) return;
  if (e.code === 'KeyR') {
    e.preventDefault();
    game.readCurrentTask();
    return;
  }
  const action = KEY_MAP[e.code];
  if (action) {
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

if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  touchVisible = true;
  touchControls.classList.remove('hidden');
  btnHudTouch.classList.add('active');
}

applyTranslations();
if (startScene) {
  startScene.setLanguage(currentLang);
  startScene.start();
}
