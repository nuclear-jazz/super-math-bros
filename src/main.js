import { DEFAULT_LANG, t } from './i18n.js';
import { audio } from './audio.js';
import { music } from './music.js';
import { rosalinaVoice } from './voice.js';
import { MathBrosGame } from './game.js';
import { StartScreenScene } from './startScene.js';
import {
  HERO_SKINS,
  YOSHI_COLORS,
  getSave,
  buyOrEquipHeroSkin,
  buyOrEquipYoshiColor,
  getCustomTasks,
  upsertCustomTask,
  deleteCustomTask,
  resetCustomTasksToDefaults,
  exportCustomTasksJSON,
  exportCustomTasksCSV,
  importCustomTasksText,
} from './storage.js';

let currentLang = DEFAULT_LANG;
let selectedTopic = 'mixed';
let selectedDifficulty = 'medium';
let currentLevelId = '1-1';
let touchVisible = false;
let lastHudState = null;
let lastVictorySummary = null;
let editorDiffFilter = 'all';

// Main Elements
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
const startCoinBank = document.getElementById('start-coin-bank');
const worldStarsStrip = document.getElementById('world-stars-strip');
const btnStartGame = document.getElementById('btn-start-game');
const btnOpenShop = document.getElementById('btn-open-shop');
const btnOpenEditor = document.getElementById('btn-open-editor');
const btnTestVoice = document.getElementById('btn-test-voice');
const uiControlsFooter = document.getElementById('ui-controls-footer');

// HUD Elements
const hudHearts = document.getElementById('hud-hearts');
const hudCoins = document.getElementById('hud-coins');
const hudScore = document.getElementById('hud-score');
const hudStreak = document.getElementById('hud-streak');
const hudWorld = document.getElementById('hud-world');
const hudStation = document.getElementById('hud-station');
const hudTaskLabel = document.getElementById('hud-task-label');
const hudTaskPrompt = document.getElementById('hud-task-prompt');
const hudDiffLabel = document.getElementById('hud-diff-label');
const btnHudYoshi = document.getElementById('btn-hud-yoshi');
const btnHudRead = document.getElementById('btn-hud-read');
const btnHudVoice = document.getElementById('btn-hud-voice');
const btnHudEcho = document.getElementById('btn-hud-echo');
const btnHudMusic = document.getElementById('btn-hud-music');
const btnHudLang = document.getElementById('btn-hud-lang');
const btnHudTouch = document.getElementById('btn-hud-touch');
const btnHudSound = document.getElementById('btn-hud-sound');
const btnHudMenu = document.getElementById('btn-hud-menu');
const hudOptionsDrawer = document.getElementById('hud-options-drawer');
const drawerTitle = document.getElementById('drawer-title');
const btnDrawerClose = document.getElementById('btn-drawer-close');
const btnMobileRead = document.getElementById('btn-mobile-read');
const btnMobileOpts = document.getElementById('btn-mobile-opts');

const feedbackBanner = document.getElementById('feedback-banner');
const touchControls = document.getElementById('touch-controls');
const touchJump = document.getElementById('touch-jump');

// Victory Elements
const victoryOverlay = document.getElementById('victory-overlay');
const vicStars = document.getElementById('vic-stars');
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

// Coin Shop Elements
const shopModal = document.getElementById('shop-modal');
const shopTitle = document.getElementById('shop-title');
const shopCoinBank = document.getElementById('shop-coin-bank');
const shopNotice = document.getElementById('shop-notice');
const shopHeroesTitle = document.getElementById('shop-heroes-title');
const shopYoshisTitle = document.getElementById('shop-yoshis-title');
const shopHeroesGrid = document.getElementById('shop-heroes-grid');
const shopYoshisGrid = document.getElementById('shop-yoshis-grid');
const btnCloseShop = document.getElementById('btn-close-shop');

// Task Editor Elements
const editorModal = document.getElementById('editor-modal');
const editorTitle = document.getElementById('editor-title');
const btnCloseEditor = document.getElementById('btn-close-editor');
const editorNotice = document.getElementById('editor-notice');
const editorForm = document.getElementById('editor-form');
const edFormTitle = document.getElementById('ed-form-title');
const edId = document.getElementById('ed-id');
const edPrompt = document.getElementById('ed-prompt');
const edAnswer = document.getElementById('ed-answer');
const edW1 = document.getElementById('ed-w1');
const edW2 = document.getElementById('ed-w2');
const edHint = document.getElementById('ed-hint');
const edTopic = document.getElementById('ed-topic');
const edDiff = document.getElementById('ed-diff');
const btnEdSave = document.getElementById('btn-ed-save');
const btnEdCancel = document.getElementById('btn-ed-cancel');
const edListTitle = document.getElementById('ed-list-title');
const editorList = document.getElementById('editor-list');
const editorFileInput = document.getElementById('editor-file-input');
const btnEdImport = document.getElementById('btn-ed-import');
const btnEdExportJson = document.getElementById('btn-ed-export-json');
const btnEdExportCsv = document.getElementById('btn-ed-export-csv');
const btnEdReset = document.getElementById('btn-ed-reset');

const game = new MathBrosGame(canvas, {
  onHudUpdate: (state) => {
    lastHudState = state;
    renderHud(state);
    refreshCoinBankAndStars();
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
    refreshCoinBankAndStars();
    victoryOverlay.classList.remove('hidden');
  },
});

function refreshCoinBankAndStars() {
  const save = getSave();
  startCoinBank.textContent = `🪙 ${save.coinBank}`;
  shopCoinBank.textContent = `🪙 ${save.coinBank}`;

  const worlds = ['1-1', '1-2', '1-3', '1-4'];
  worldStarsStrip.innerHTML = worlds
    .map((w) => {
      const n = save.worldStars[w] || 0;
      const stars = '★'.repeat(n) + '☆'.repeat(3 - n);
      return `<span class="world-star-item">${w}<strong>${stars}</strong></span>`;
    })
    .join('');
}

function renderVictory(summary) {
  const s = t(currentLang);
  const wMeta = s.worlds[summary.levelId] || s.worlds['1-1'];
  const hasNext = Boolean(summary.nextLevelId);
  const starCount = summary.stars || 3;

  vicStars.textContent = '★'.repeat(starCount) + '☆'.repeat(3 - starCount);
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
  document.title = `${s.gameTitle} — v0.9.0`;

  uiTitle.textContent = s.gameTitle;
  uiSubtitle.textContent = s.subtitle;
  uiChooseTarget.textContent = s.chooseTarget;
  uiChooseDifficulty.textContent = s.chooseDifficulty;
  uiCampaignNote.textContent = s.campaignNote;
  btnStartGame.textContent = s.startGame;
  btnOpenShop.textContent = s.shopBtn;
  btnOpenEditor.textContent = s.editorBtn;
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
  btnHudYoshi.textContent = s.hud.yoshiBtn;
  btnHudRead.textContent = s.hud.readBtn;
  btnHudVoice.textContent = rosalinaVoice.isEnabled() ? s.hud.voiceOn : s.hud.voiceOff;
  btnHudVoice.classList.toggle('active', rosalinaVoice.isEnabled());
  btnHudEcho.textContent = rosalinaVoice.isEchoEnabled() ? s.hud.echoOn : s.hud.echoOff;
  btnHudEcho.classList.toggle('active', rosalinaVoice.isEchoEnabled());
  btnHudMusic.textContent = music.isEnabled() ? s.hud.musicOn : s.hud.musicOff;
  btnHudMusic.classList.toggle('active', music.isEnabled());
  btnHudLang.textContent = currentLang === 'de' ? 'DE / EN' : 'EN / DE';
  btnHudTouch.textContent = s.hud.touch;
  btnHudSound.textContent = audio.isMuted() ? s.hud.soundOff : s.hud.soundOn;
  btnHudMenu.textContent = s.hud.menu;
  if (drawerTitle) drawerTitle.textContent = currentLang === 'de' ? 'OPTIONEN' : 'OPTIONS';
  touchJump.textContent = s.hud.jumpBtn;

  document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
    const d = pill.dataset.liveDiff;
    pill.textContent = s.difficulty[d];
  });

  // Shop & Editor labels
  shopTitle.textContent = s.shop.title;
  btnCloseShop.textContent = s.shop.close;
  shopHeroesTitle.textContent = s.shop.heroesTitle;
  shopYoshisTitle.textContent = s.shop.yoshisTitle;

  editorTitle.textContent = s.editor.title;
  btnCloseEditor.textContent = s.editor.close;
  edFormTitle.textContent = s.editor.newTask;
  document.getElementById('ed-lbl-prompt').textContent = s.editor.promptLbl;
  document.getElementById('ed-lbl-answer').textContent = s.editor.answerLbl;
  document.getElementById('ed-lbl-w1').textContent = s.editor.wrong1Lbl;
  document.getElementById('ed-lbl-w2').textContent = s.editor.wrong2Lbl;
  document.getElementById('ed-lbl-hint').textContent = s.editor.hintLbl;
  document.getElementById('ed-lbl-topic').textContent = s.editor.topicLbl;
  document.getElementById('ed-lbl-diff').textContent = s.editor.diffLbl;
  btnEdSave.textContent = s.editor.saveBtn;
  btnEdCancel.textContent = s.editor.cancelEdit;
  btnEdImport.textContent = s.editor.importBtn;
  btnEdExportJson.textContent = s.editor.exportJsonBtn;
  btnEdExportCsv.textContent = s.editor.exportCsvBtn;
  btnEdReset.textContent = s.editor.resetBtn;

  refreshCoinBankAndStars();
  if (!shopModal.classList.contains('hidden')) renderShop();
  if (!editorModal.classList.contains('hidden')) renderEditorList();
  if (lastHudState) renderHud(lastHudState);
  if (lastVictorySummary && !victoryOverlay.classList.contains('hidden')) {
    renderVictory(lastVictorySummary);
  }
}

function renderHud(state) {
  const s = t(currentLang);
  const wMeta = s.worlds[state.levelId] || s.worlds['1-1'];
  hudWorld.textContent = `${wMeta.code} • ${wMeta.name}`;
  const maxShown = Math.max(3, state.hearts);
  hudHearts.textContent = '♥'.repeat(state.hearts) + '♡'.repeat(Math.max(0, maxShown - state.hearts));
  hudCoins.textContent = String(state.coins);
  hudScore.textContent = String(state.score).padStart(5, '0');
  hudStation.textContent = `${s.hud.station} ${state.stationIndex}/${state.stationTotal}`;

  if (state.streak >= 2) {
    hudStreak.textContent = `🔥 ${s.hud.streakBadge(state.streak)}`;
    hudStreak.classList.remove('hidden');
  } else {
    hudStreak.classList.add('hidden');
  }

  if (state.inBonusRoom) {
    hudTaskLabel.textContent = '🪙 COIN RUSH BONUS';
    hudTaskPrompt.textContent = `${state.bonusTimer}s`;
  } else if (state.allSolved) {
    hudTaskLabel.textContent = wMeta.code;
    hudTaskPrompt.textContent = state.goalType === 'axe'
      ? ('🪓 ' + (currentLang === 'de' ? 'HOL DIE BURG-AXT!' : 'GRAB THE CASTLE AXE!'))
      : ('🏁 ' + (currentLang === 'de' ? 'AB ZUR FAHNE!' : 'TO THE FLAGPOLE!'));
  } else if (state.currentTask) {
    const topicLabel = s.topicShort[state.currentTask.topic] || state.currentTask.topic.toUpperCase();
    const modeTag = state.stationMode === 'critters' ? ' • 👅' : '';
    hudTaskLabel.textContent = `${s.hud.task} (${topicLabel}${modeTag}):`;
    hudTaskPrompt.textContent = state.currentTask.prompt[currentLang] || state.currentTask.prompt.de;
  }

  document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.liveDiff === state.difficulty);
  });
}

// ==================== COIN SHOP RENDERING ====================

function showShopNotice(msg, isWarn = false) {
  shopNotice.textContent = msg;
  shopNotice.className = isWarn ? 'modal-notice warn' : 'modal-notice';
  setTimeout(() => shopNotice.classList.add('hidden'), 2400);
}

function renderShop() {
  const s = t(currentLang);
  const save = getSave();
  refreshCoinBankAndStars();

  shopHeroesGrid.innerHTML = '';
  for (const skin of HERO_SKINS) {
    const unlocked = save.unlockedHeroSkins.includes(skin.id);
    const equipped = save.equippedHeroSkin === skin.id;
    const card = document.createElement('div');
    card.className = `shop-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div class="shop-swatch" style="background: linear-gradient(135deg, ${skin.palette.R} 50%, ${skin.palette.B} 50%);">🧢</div>
      <div class="shop-name">${skin.name[currentLang] || skin.name.de}</div>
      <button class="pixel-btn shop-action ${equipped ? 'diff-btn medium selected' : unlocked ? 'topic-btn' : 'cta-btn'}">
        ${equipped ? s.shop.equipped : unlocked ? s.shop.equip : s.shop.buy(skin.cost)}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      const res = buyOrEquipHeroSkin(skin.id);
      if (!res.ok) {
        audio.playWrong();
        showShopNotice(s.shop.needCoins, true);
      } else {
        res.action === 'bought' ? audio.playPurchase() : audio.playSwitch();
        renderShop();
      }
    });
    shopHeroesGrid.appendChild(card);
  }

  shopYoshisGrid.innerHTML = '';
  for (const yc of YOSHI_COLORS) {
    const unlocked = save.unlockedYoshiColors.includes(yc.id);
    const equipped = save.equippedYoshiColor === yc.id;
    const card = document.createElement('div');
    card.className = `shop-card${equipped ? ' equipped' : ''}`;
    card.innerHTML = `
      <div class="shop-swatch" style="background: linear-gradient(135deg, ${yc.palette.G} 55%, ${yc.palette.R} 55%);">🦖</div>
      <div class="shop-name">${yc.name[currentLang] || yc.name.de}</div>
      <button class="pixel-btn shop-action ${equipped ? 'diff-btn medium selected' : unlocked ? 'topic-btn' : 'cta-btn'}">
        ${equipped ? s.shop.equipped : unlocked ? s.shop.equip : s.shop.buy(yc.cost)}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      const res = buyOrEquipYoshiColor(yc.id);
      if (!res.ok) {
        audio.playWrong();
        showShopNotice(s.shop.needCoins, true);
      } else {
        res.action === 'bought' ? audio.playPurchase() : audio.playSwitch();
        renderShop();
      }
    });
    shopYoshisGrid.appendChild(card);
  }
}

// ==================== CUSTOM TASK EDITOR RENDERING ====================

function showEditorNotice(msg, isWarn = false) {
  editorNotice.textContent = msg;
  editorNotice.className = isWarn ? 'modal-notice warn' : 'modal-notice';
  setTimeout(() => editorNotice.classList.add('hidden'), 2600);
}

function clearEditorForm() {
  edId.value = '';
  edPrompt.value = '';
  edAnswer.value = '';
  edW1.value = '';
  edW2.value = '';
  edHint.value = '';
  btnEdCancel.classList.add('hidden');
}

function renderEditorList() {
  const s = t(currentLang);
  const all = getCustomTasks();
  const filtered = editorDiffFilter === 'all' ? all : all.filter((item) => item.difficulty === editorDiffFilter);
  edListTitle.textContent = s.editor.savedListTitle(filtered.length);

  editorList.innerHTML = '';
  if (!filtered.length) {
    editorList.innerHTML = `<p style="color:#b4c4e8;font-size:12px;">${s.editor.emptyList}</p>`;
    return;
  }

  for (const item of filtered) {
    const row = document.createElement('div');
    row.className = 'ed-task-row';
    const dLabel = s.difficulty[item.difficulty] || item.difficulty;
    const tLabel = s.topicShort[item.topic] || item.topic;
    row.innerHTML = `
      <div class="ed-task-main">
        <div class="ed-task-q">${item.prompt}</div>
        <div class="ed-task-meta">✓ ${item.answer}  |  × ${item.wrong1}, ${item.wrong2}  •  ${tLabel}</div>
      </div>
      <div class="ed-task-btns">
        <span class="ed-diff-tag ${item.difficulty}">${dLabel[0]}</span>
        <button class="hud-tool-btn" data-act="edit">✎</button>
        <button class="hud-tool-btn" style="background:#a82018;" data-act="del">×</button>
      </div>
    `;
    row.querySelector('[data-act="edit"]').addEventListener('click', () => {
      edId.value = item.id;
      edPrompt.value = item.prompt;
      edAnswer.value = item.answer;
      edW1.value = item.wrong1;
      edW2.value = item.wrong2;
      edHint.value = item.hint || '';
      edTopic.value = item.topic || 'mixed';
      edDiff.value = item.difficulty || 'medium';
      btnEdCancel.classList.remove('hidden');
    });
    row.querySelector('[data-act="del"]').addEventListener('click', () => {
      deleteCustomTask(item.id);
      audio.playSwitch();
      renderEditorList();
    });
    editorList.appendChild(row);
  }
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ==================== NAVIGATION & CONTROLS ====================

function switchLanguage(lang) {
  currentLang = lang;
  game.setLanguage(lang);
  if (startScene) startScene.setLanguage(lang);
  applyTranslations();
  audio.playSwitch();
}

function setMobileDrawerOpen(open) {
  if (!hudOptionsDrawer) return;
  hudOptionsDrawer.classList.toggle('drawer-open', open);
  game.paused = open;
}

function launchFreshAdventure() {
  if (startScene) startScene.stop();
  setMobileDrawerOpen(false);
  currentLevelId = '1-1';
  lastVictorySummary = null;
  victoryOverlay.classList.add('hidden');
  feedbackBanner.classList.add('hidden');
  startScreen.classList.remove('active');
  gameScreen.classList.add('active');
  game.startRun(selectedTopic, selectedDifficulty, currentLang, '1-1', null);
  audio.playSwitch();
}

function launchNextWorld() {
  if (!lastVictorySummary || !lastVictorySummary.nextLevelId) {
    launchFreshAdventure();
    return;
  }
  currentLevelId = lastVictorySummary.nextLevelId;
  const carryStats = {
    score: lastVictorySummary.score,
    coins: lastVictorySummary.coins,
    streak: lastVictorySummary.streak || 0,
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
  setMobileDrawerOpen(false);
  game.stop();
  lastVictorySummary = null;
  victoryOverlay.classList.add('hidden');
  gameScreen.classList.remove('active');
  startScreen.classList.add('active');
  if (startScene) startScene.start();
  applyTranslations();
}

// Start Screen listeners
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

btnOpenShop.addEventListener('click', () => {
  audio.playSwitch();
  renderShop();
  shopModal.classList.remove('hidden');
});
btnCloseShop.addEventListener('click', () => {
  audio.playSwitch();
  shopModal.classList.add('hidden');
});

btnOpenEditor.addEventListener('click', () => {
  audio.playSwitch();
  renderEditorList();
  editorModal.classList.remove('hidden');
});
btnCloseEditor.addEventListener('click', () => {
  audio.playSwitch();
  editorModal.classList.add('hidden');
});

// Editor listeners
document.querySelectorAll('#editor-filters [data-ed-diff]').forEach((btn) => {
  btn.addEventListener('click', () => {
    editorDiffFilter = btn.dataset.edDiff;
    document.querySelectorAll('#editor-filters [data-ed-diff]').forEach((b) =>
      b.classList.toggle('active', b === btn)
    );
    renderEditorList();
  });
});

editorForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const saved = upsertCustomTask({
    id: edId.value || null,
    prompt: edPrompt.value,
    answer: edAnswer.value,
    wrong1: edW1.value,
    wrong2: edW2.value,
    hint: edHint.value,
    topic: edTopic.value,
    difficulty: edDiff.value,
  });
  if (saved) {
    audio.playCoin();
    clearEditorForm();
    renderEditorList();
  }
});
btnEdCancel.addEventListener('click', clearEditorForm);

btnEdExportJson.addEventListener('click', () => {
  downloadFile('super-mathe-bros-tasks.json', exportCustomTasksJSON(), 'application/json');
});
btnEdExportCsv.addEventListener('click', () => {
  downloadFile('super-mathe-bros-tasks.csv', exportCustomTasksCSV(), 'text/csv');
});
btnEdImport.addEventListener('click', () => editorFileInput.click());
editorFileInput.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const { imported } = importCustomTasksText(text);
    audio.playCoin();
    renderEditorList();
    showEditorNotice(t(currentLang).editor.importedMsg(imported));
  } catch (_) {
    audio.playWrong();
    showEditorNotice('Import Error', true);
  }
  editorFileInput.value = '';
});
btnEdReset.addEventListener('click', () => {
  resetCustomTasksToDefaults();
  audio.playSwitch();
  renderEditorList();
});

// Live HUD listeners
document.querySelectorAll('.diff-pill[data-live-diff]').forEach((pill) => {
  pill.addEventListener('click', () => {
    selectedDifficulty = pill.dataset.liveDiff;
    game.setDifficultyLive(selectedDifficulty);
    pill.blur();
  });
});

btnHudYoshi.addEventListener('click', () => {
  game.triggerYoshiTongue();
  btnHudYoshi.blur();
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
btnHudMusic.addEventListener('click', () => {
  music.setEnabled(!music.isEnabled());
  applyTranslations();
  btnHudMusic.blur();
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
if (btnMobileRead) {
  btnMobileRead.addEventListener('click', () => {
    game.readCurrentTask();
    btnMobileRead.blur();
  });
}
if (btnMobileOpts) {
  btnMobileOpts.addEventListener('click', () => {
    const isOpen = hudOptionsDrawer && hudOptionsDrawer.classList.contains('drawer-open');
    setMobileDrawerOpen(!isOpen);
    btnMobileOpts.blur();
  });
}
if (btnDrawerClose) {
  btnDrawerClose.addEventListener('click', () => setMobileDrawerOpen(false));
}
btnNextWorld.addEventListener('click', launchNextWorld);
btnPlayAgain.addEventListener('click', launchFreshAdventure);
btnBackMenu.addEventListener('click', returnToMenu);

// Keyboard Controls
const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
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
  if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    e.preventDefault();
    game.triggerYoshiTongue();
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
  if (action) game.setInput(action, false);
});

window.addEventListener('blur', () => {
  game.setInput('left', false);
  game.setInput('right', false);
  game.setInput('down', false);
  game.setInput('jump', false);
});

// Touch Controls
function bindTouchButton(el, action) {
  if (!el) return;
  const onDown = (e) => { e.preventDefault(); game.setInput(action, true); };
  const onUp = (e) => { e.preventDefault(); game.setInput(action, false); };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onUp);
}
bindTouchButton(document.getElementById('touch-left'), 'left');
bindTouchButton(document.getElementById('touch-down'), 'down');
bindTouchButton(document.getElementById('touch-right'), 'right');
bindTouchButton(touchJump, 'jump');
const touchYoshi = document.getElementById('touch-yoshi');
if (touchYoshi) {
  touchYoshi.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.triggerYoshiTongue();
  });
}

function syncAutoTouchControls() {
  const isTouchOrPhone = (window.matchMedia && (
    window.matchMedia('(pointer: coarse)').matches
    || window.matchMedia('(max-width: 900px)').matches
    || window.matchMedia('(max-height: 540px)').matches
  ));
  if (isTouchOrPhone && !touchVisible) {
    touchVisible = true;
    touchControls.classList.remove('hidden');
    btnHudTouch.classList.add('active');
  }
}

syncAutoTouchControls();
window.addEventListener('resize', () => {
  if (window.innerWidth > 900 && window.innerHeight > 540) {
    setMobileDrawerOpen(false);
  } else {
    syncAutoTouchControls();
  }
});

applyTranslations();
if (startScene) {
  startScene.setLanguage(currentLang);
  startScene.start();
}
