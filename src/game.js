import { audio } from './audio.js';
import { music } from './music.js';
import { t } from './i18n.js';
import { rosalinaVoice } from './voice.js';
import {
  addCoinsToBank,
  recordWorldStars,
  getHeroSkinPalette,
  getYoshiPalette,
} from './storage.js';
import { drawVisualHintCard } from './visualHint.js';
import {
  TILE,
  drawWorldBackdrop,
  drawBush,
  drawGroundTile,
  drawBrick,
  drawBridgePlatform,
  drawLava,
  drawTorch,
  drawQuestionBlock,
  drawPipe,
  drawBonusPipe,
  drawFlagpoleAndCastle,
  drawCastleAxe,
  drawHero,
  drawYoshiCompanion,
  drawCloudPlatform,
  drawAnswerCritter,
  drawPowerup,
  drawBowser,
  drawFireball,
  drawRosalinaPortrait,
  drawCoin,
} from './sprites.js';
import {
  CANVAS_W,
  CANVAS_H,
  GROUND_Y,
  STATION_COUNT,
  getNextLevelId,
  buildWorldLevel,
  updateUnsolvedStationsDifficulty,
} from './level.js';

const GRAVITY = 1580;
const MOVE_ACCEL = 1850;
const MAX_SPEED = 275;
const FRICTION = 1650;
const JUMP_VEL = -660;

export class MathBrosGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks;

    this.lang = 'de';
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTime = 0;
    this.animTime = 0;

    this.keys = { left: false, right: false, jump: false, down: false };
    this.jumpBuffer = 0;
    this.coyoteTime = 0;

    this.level = null;
    this.player = null;
    this.yoshi = null;
    this.marioTrail = [];
    this.cameraX = 0;

    this.hearts = 3;
    this.maxHearts = 4;
    this.coins = 0;
    this.score = 0;
    this.streak = 0;
    this.starPowerStations = 0;
    this.totalAttempts = 0;
    this.correctCount = 0;
    this.levelAttempts = 0;
    this.levelCorrect = 0;
    this.activeStationIndex = 0;
    this.lastReadStationIndex = -1;

    this.particles = [];
    this.floatingTexts = [];
    this.powerups = [];
    this.fireballs = [];
    this.bonusRoom = null; // null | { timer, coins: [], returnX, returnY }
    this.visualHint = null; // null | { task, timer }
    this.bannerMessage = null;
    this.rosalinaSpeech = null;
    this.victoryState = null;
    this.pendingReadTimeout = null;
    this.screenShake = 0;

    rosalinaVoice.onSpeechEvent = (evt) => {
      this.rosalinaSpeech = {
        text: evt.text,
        mode: evt.mode,
        timer: evt.duration || 3.5,
      };
    };
  }

  setLanguage(lang) {
    this.lang = lang;
    this._syncHud();
  }

  startRun(topic, difficulty, lang, levelId = '1-1', carryStats = null) {
    this.lang = lang;
    this._clearPendingRead();
    rosalinaVoice.cancel();

    this.level = buildWorldLevel(topic, difficulty, levelId);
    this.player = {
      x: this.level.spawnX,
      y: this.level.spawnY,
      w: 24,
      h: 32,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      wasOnGround: true,
      hurtTimer: 0,
      stridePhase: 0,
      skidCooldown: 0,
      isSkidding: false,
    };

    const startFootY = this.level.spawnY + 32;
    this.yoshi = {
      x: Math.max(8, this.level.spawnX - 48),
      footY: startFootY,
      facing: 1,
      state: 'idle',
      stridePhase: 0,
      cheerTimer: 0,
      hopOffset: 0,
      dustTimer: 0,
      tongueTimer: 0,
      tongueLen: 0,
      tongueTarget: null,
    };
    this.marioTrail = [{ x: this.player.x, footY: startFootY, facing: 1, onGround: true }];

    this.cameraX = 0;
    this.hearts = 3;
    this.coins = carryStats ? carryStats.coins : 0;
    this.score = carryStats ? carryStats.score : 0;
    this.streak = carryStats ? (carryStats.streak || 0) : 0;
    this.starPowerStations = 0;
    this.totalAttempts = carryStats ? carryStats.totalAttempts : 0;
    this.correctCount = carryStats ? carryStats.correctCount : 0;
    this.levelAttempts = 0;
    this.levelCorrect = 0;
    this.activeStationIndex = 0;
    this.lastReadStationIndex = -1;

    this.particles = [];
    this.floatingTexts = [];
    this.powerups = [];
    this.fireballs = [];
    this.bonusRoom = null;
    this.visualHint = null;
    this.bannerMessage = null;
    this.rosalinaSpeech = null;
    this.victoryState = null;
    this.screenShake = 0;
    this.paused = false;
    this.running = true;

    music.playTheme(this.level.theme);

    this._syncHud();
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));

    if (this.level.stations[0]) rosalinaVoice.prefetchTask(this.level.stations[0].task, this.lang);
    if (this.level.stations[1]) rosalinaVoice.prefetchTask(this.level.stations[1].task, this.lang);
    this.pendingReadTimeout = setTimeout(() => {
      if (this.running && this.activeStationIndex === 0) {
        this._readStationTask(0, true);
      }
    }, 350);
  }

  stop() {
    this.running = false;
    this._clearPendingRead();
    rosalinaVoice.cancel();
    music.stop();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _clearPendingRead() {
    if (this.pendingReadTimeout) {
      clearTimeout(this.pendingReadTimeout);
      this.pendingReadTimeout = null;
    }
  }

  readCurrentTask() {
    if (!this.level || this.activeStationIndex >= STATION_COUNT) return;
    this._readStationTask(this.activeStationIndex, true);
  }

  _readStationTask(stationIdx, chime = false) {
    if (!this.level || !this.level.stations[stationIdx]) return;
    this.lastReadStationIndex = stationIdx;
    if (chime && rosalinaVoice.isEnabled()) audio.playStarChime();
    rosalinaVoice.readTask(this.level.stations[stationIdx].task, this.lang);
  }

  setDifficultyLive(newDifficulty) {
    if (!this.level || this.level.difficulty === newDifficulty) return;
    updateUnsolvedStationsDifficulty(this.level, newDifficulty);
    audio.playSwitch();
    const strings = t(this.lang);
    this._showBanner(strings.hud.difficultyChanged(strings.difficulty[newDifficulty]), 'info', 2.6);
    this._syncHud();
    if (this.activeStationIndex < STATION_COUNT) {
      this._readStationTask(this.activeStationIndex, false);
    }
  }

  /**
   * Yoshi tongue action (press E / Shift or click 👅 YOSHI! button):
   * Lets Yoshi flick his tongue at a nearby Answer Critter!
   */
  triggerYoshiTongue() {
    if (!this.running || this.bonusRoom || this.victoryState || !this.yoshi || this.yoshi.tongueTimer > 0) return;
    this.yoshi.tongueTimer = 0.28;
    this.yoshi.tongueLen = 84;
    this.yoshi.tongueTarget = null;
    audio.playYoshiTongue();

    // Check if an unsolved critter station has a monster on a cloud above/near Mario or Yoshi!
    const st = this.level.stations[this.activeStationIndex];
    if (!st || st.solved || st.mode !== 'critters') return;

    const refX = (this.player.x + this.player.w / 2);
    let bestCritter = null;
    let bestDist = 140;
    for (const cr of st.critters) {
      if (cr.state === 'defeated' || cr.state === 'wrong') continue;
      const dist = Math.abs((cr.x + cr.w / 2) - refX);
      if (dist < bestDist) {
        bestDist = dist;
        bestCritter = cr;
      }
    }
    if (bestCritter) {
      this.yoshi.facing = (bestCritter.x + bestCritter.w / 2) >= this.yoshi.x + 20 ? 1 : -1;
      this.yoshi.tongueTarget = {
        x: bestCritter.x + bestCritter.w / 2,
        y: bestCritter.y + bestCritter.h / 2,
      };
      this._handleCritterAnswer(st, bestCritter, 'yoshi');
    }
  }

  setInput(control, pressed) {
    if (control === 'jump') {
      if (pressed && !this.keys.jump) this.jumpBuffer = 0.12;
      this.keys.jump = pressed;
    } else {
      this.keys[control] = pressed;
    }
  }

  _showBanner(text, type = 'info', duration = 3.2) {
    this.bannerMessage = { text, type, timer: duration };
    if (this.callbacks.onBanner) this.callbacks.onBanner(this.bannerMessage);
  }

  _syncHud() {
    if (!this.level || !this.callbacks.onHudUpdate) return;
    const station = this.level.stations[this.activeStationIndex] || null;
    this.callbacks.onHudUpdate({
      levelId: this.level.levelId,
      goalType: this.level.goalType,
      hearts: this.hearts,
      coins: this.coins,
      score: this.score,
      streak: this.streak,
      starMode: this.starPowerStations > 0,
      inBonusRoom: Boolean(this.bonusRoom),
      bonusTimer: this.bonusRoom ? Math.ceil(this.bonusRoom.timer) : 0,
      difficulty: this.level.difficulty,
      topic: this.level.topic,
      stationIndex: Math.min(this.activeStationIndex + 1, STATION_COUNT),
      stationTotal: STATION_COUNT,
      allSolved: this.activeStationIndex >= STATION_COUNT,
      currentTask: station ? station.task : null,
      stationMode: station ? station.mode : 'blocks',
    });
  }

  _loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;
    this.animTime += dt;

    if (!this.paused) {
      if (this.bonusRoom) {
        this._updateBonusRoom(dt);
      } else {
        this._update(dt);
      }
    }
    this._render();
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }

  // ==================== SECRET 10-SECOND COIN RUSH BONUS ROOM ====================

  _enterBonusRoom(pipe) {
    pipe.bonusUsed = true;
    pipe.isBonus = false;
    audio.playPipeWarp();
    music.playTheme('bonus');

    const bonusCoins = [];
    // 24 golden coins arranged in fun rows & arches!
    for (let i = 0; i < 10; i++) {
      bonusCoins.push({ x: 160 + i * 68, y: GROUND_Y - 46, collected: false });
    }
    for (let i = 0; i < 8; i++) {
      bonusCoins.push({ x: 220 + i * 74, y: GROUND_Y - 122 - (i % 2) * 26, collected: false });
    }
    for (let i = 0; i < 6; i++) {
      bonusCoins.push({ x: 290 + i * 76, y: GROUND_Y - 196, collected: false });
    }

    this.bonusRoom = {
      timer: 10.0,
      coins: bonusCoins,
      returnX: pipe.x + 12,
      returnY: pipe.y - 36,
    };

    this.player.x = 76;
    this.player.y = GROUND_Y - this.player.h;
    this.player.vx = 0;
    this.player.vy = 0;
    this._resetYoshiBesideMario();
    this._showBanner(t(this.lang).hud.bonusRoomBanner, 'good', 3.5);
    this._syncHud();
  }

  _exitBonusRoom() {
    const br = this.bonusRoom;
    this.bonusRoom = null;
    audio.playPipeWarp();
    music.playTheme(this.level.theme);

    this.player.x = br.returnX;
    this.player.y = br.returnY;
    this.player.vx = 0;
    this.player.vy = -160;
    this._resetYoshiBesideMario();
    this._showBanner(t(this.lang).hud.bonusDone, 'good', 2.4);
    this._syncHud();
  }

  _updateBonusRoom(dt) {
    const br = this.bonusRoom;
    const p = this.player;
    const prevSec = Math.ceil(br.timer);
    br.timer -= dt;
    if (Math.ceil(br.timer) !== prevSec) this._syncHud();
    if (br.timer <= 0) {
      this._exitBonusRoom();
      return;
    }

    this._updateCommonTimers(dt);
    this._updatePlayerPhysics(dt, [
      { x: 0, y: GROUND_Y, w: CANVAS_W, h: 90, kind: 'ground' },
      { x: 0, y: 0, w: CANVAS_W, h: TILE, kind: 'ceiling' },
      { x: 200, y: GROUND_Y - 92, w: 160, h: 24, kind: 'brick' },
      { x: 580, y: GROUND_Y - 92, w: 160, h: 24, kind: 'brick' },
    ], CANVAS_W);

    for (const c of br.coins) {
      if (c.collected) continue;
      if (this._overlaps(p, { x: c.x, y: c.y, w: 20, h: 24 })) {
        c.collected = true;
        this.coins += 1;
        this.score += 30;
        addCoinsToBank(1);
        audio.playCoin();
        this._spawnCoinSparkles(c.x + 9, c.y + 9, 5);
        this.floatingTexts.push({ x: c.x + 9, y: c.y, text: '+1🪙', color: '#fcd844', life: 0.65 });
        this._syncHud();
      }
    }
    this._updateYoshiFollower(dt);
  }

  _updateCommonTimers(dt) {
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.bannerMessage) {
      this.bannerMessage.timer -= dt;
      if (this.bannerMessage.timer <= 0) {
        this.bannerMessage = null;
        if (this.callbacks.onBanner) this.callbacks.onBanner(null);
      }
    }
    if (this.visualHint) {
      this.visualHint.timer -= dt;
      if (this.visualHint.timer <= 0) this.visualHint = null;
    }
    if (this.rosalinaSpeech) {
      this.rosalinaSpeech.timer -= dt;
      if (this.rosalinaSpeech.timer <= 0) this.rosalinaSpeech = null;
    }
    if (this.yoshi && this.yoshi.tongueTimer > 0) {
      this.yoshi.tongueTimer = Math.max(0, this.yoshi.tongueTimer - dt);
      if (this.yoshi.tongueTimer === 0) {
        this.yoshi.tongueLen = 0;
        this.yoshi.tongueTarget = null;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  _getSolidRects() {
    const solids = [];
    for (const span of this.level.groundSpans) {
      solids.push({ x: span.x, y: GROUND_Y, w: span.w, h: CANVAS_H - GROUND_Y + 40, kind: 'ground' });
    }
    if (this.level.hasCeiling) {
      solids.push({ x: 0, y: 0, w: this.level.worldWidth, h: TILE, kind: 'ceiling' });
    }
    for (const br of this.level.bridges) {
      solids.push({ x: br.x, y: br.y, w: br.w, h: br.h, kind: 'bridge' });
    }
    for (const p of this.level.pipes) {
      solids.push({ x: p.x, y: p.y, w: p.w, h: p.h, kind: 'pipe', pipe: p });
    }
    for (const b of this.level.bricks) {
      solids.push({ x: b.x, y: b.y, w: b.w, h: b.h, kind: 'brick' });
    }
    for (const st of this.level.stations) {
      for (const blk of st.blocks) {
        solids.push({ x: blk.x, y: blk.y, w: blk.w, h: blk.h, kind: 'qblock', block: blk, station: st });
      }
      if (!st.solved) {
        solids.push({ x: st.gateX, y: 0, w: 12, h: CANVAS_H, kind: 'gate', station: st });
      }
    }
    return solids;
  }

  _getOneWayClouds() {
    const clouds = [];
    for (const st of this.level.stations) {
      if (st.cloudPlatforms) {
        for (const cl of st.cloudPlatforms) clouds.push(cl);
      }
    }
    return clouds;
  }

  _updatePlayerPhysics(dt, solids, maxWorldW, oneWayClouds = []) {
    const p = this.player;
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.skidCooldown > 0) p.skidCooldown = Math.max(0, p.skidCooldown - dt);

    p.isSkidding = false;
    if (this.keys.left && !this.keys.right) {
      if (p.onGround && p.vx > 95) {
        p.isSkidding = true;
        p.vx -= MOVE_ACCEL * 1.45 * dt;
        if (p.skidCooldown <= 0) {
          audio.playSkid();
          this._spawnDustPuffs(p.x + p.w, p.y + p.h - 2, 1, 3);
          p.skidCooldown = 0.22;
        }
      } else {
        p.vx = Math.max(-MAX_SPEED, p.vx - MOVE_ACCEL * dt);
      }
      p.facing = -1;
    } else if (this.keys.right && !this.keys.left) {
      if (p.onGround && p.vx < -95) {
        p.isSkidding = true;
        p.vx += MOVE_ACCEL * 1.45 * dt;
        if (p.skidCooldown <= 0) {
          audio.playSkid();
          this._spawnDustPuffs(p.x, p.y + p.h - 2, -1, 3);
          p.skidCooldown = 0.22;
        }
      } else {
        p.vx = Math.min(MAX_SPEED, p.vx + MOVE_ACCEL * dt);
      }
      p.facing = 1;
    } else {
      if (Math.abs(p.vx) <= FRICTION * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * FRICTION * dt;
    }

    if (p.onGround) this.coyoteTime = 0.1;
    else this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.jumpBuffer > 0 && this.coyoteTime > 0) {
      p.vy = JUMP_VEL;
      p.onGround = false;
      this.coyoteTime = 0;
      this.jumpBuffer = 0;
      audio.playJump();
      this._spawnDustPuffs(p.x + p.w / 2, p.y + p.h, 0, 4);
    }

    if (!this.keys.jump && p.vy < -240) p.vy += GRAVITY * 1.4 * dt;
    p.vy = Math.min(820, p.vy + GRAVITY * dt);

    p.wasOnGround = p.onGround;

    p.x += p.vx * dt;
    if (p.x < 8) { p.x = 8; p.vx = 0; }
    if (p.x > maxWorldW - p.w - 8) { p.x = maxWorldW - p.w - 8; p.vx = 0; }
    for (const s of solids) {
      if (this._overlaps(p, s)) {
        if (p.vx > 0) { p.x = s.x - p.w; p.vx = 0; }
        else if (p.vx < 0) { p.x = s.x + s.w; p.vx = 0; }
      }
    }

    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    let bonkedQBlock = null;
    let bestBonkDist = Infinity;

    for (const s of solids) {
      if (s.kind === 'gate') continue;
      if (this._overlaps(p, s)) {
        if (p.vy > 0) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          p.y = s.y + s.h;
          p.vy = 40;
          if (s.kind === 'qblock') {
            const dist = Math.abs((p.x + p.w / 2) - (s.x + s.w / 2));
            if (dist < bestBonkDist) { bestBonkDist = dist; bonkedQBlock = s; }
          } else {
            audio.playBump();
          }
        }
      }
    }

    // Classic One-Way Floating Cloud landing (jump freely UP through clouds, land cleanly on top!)
    if (p.vy > 0 && oneWayClouds.length) {
      for (const cl of oneWayClouds) {
        const horizOverlap = p.x + p.w > cl.x + 4 && p.x < cl.x + cl.w - 4;
        if (horizOverlap && prevBottom <= cl.y + 10 && p.y + p.h >= cl.y) {
          p.y = cl.y - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    if (p.onGround && !p.wasOnGround) {
      this._spawnDustPuffs(p.x + p.w / 2, p.y + p.h, 0, 5);
    }
    if (p.onGround && !p.isSkidding && Math.abs(p.vx) > 14) {
      p.stridePhase += (Math.abs(p.vx) * 0.046 + 1.8) * dt;
    } else if (p.onGround) {
      p.stridePhase = 0;
    }
    return bonkedQBlock;
  }

  _update(dt) {
    const p = this.player;
    this._updateCommonTimers(dt);

    // Block bumps
    for (const st of this.level.stations) {
      for (const blk of st.blocks) {
        if (blk.bumpY < 0 || blk.bumpVel !== 0) {
          blk.bumpY += blk.bumpVel * dt;
          blk.bumpVel += 900 * dt;
          if (blk.bumpY >= 0) { blk.bumpY = 0; blk.bumpVel = 0; }
        }
      }
    }

    // Update Star Fireballs flying into World 1-4 Bowser!
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      const dx = fb.targetX - fb.x;
      const dy = fb.targetY - fb.y;
      const dist = Math.hypot(dx, dy);
      const step = 620 * dt;
      if (dist <= step + 8) {
        this.fireballs.splice(i, 1);
        this._hitBowser();
      } else {
        fb.x += (dx / dist) * step;
        fb.y += (dy / dist) * step;
      }
    }
    if (this.level.bowser && this.level.bowser.hurtTimer > 0) {
      this.level.bowser.hurtTimer = Math.max(0, this.level.bowser.hurtTimer - dt);
    }

    // Victory sequence
    if (this.victoryState) {
      if (this.victoryState.flagProgress < 1) {
        this.victoryState.flagProgress = Math.min(1, this.victoryState.flagProgress + dt * 1.15);
        p.y = Math.min(this.level.goalFloorY - p.h, p.y + 180 * dt);
        this._updateYoshiVictory(dt);
      } else if (!this.victoryState.done) {
        this.victoryState.done = true;
        const levelAcc = this.levelAttempts > 0
          ? Math.round((this.levelCorrect / this.levelAttempts) * 100)
          : 100;
        const stars = levelAcc >= 95 ? 3 : levelAcc >= 75 ? 2 : 1;
        recordWorldStars(this.level.levelId, stars);

        const totalAcc = this.totalAttempts > 0
          ? Math.round((this.correctCount / this.totalAttempts) * 100)
          : 100;
        rosalinaVoice.celebrateLevelClear(this.level.levelId, this.lang);
        if (this.callbacks.onVictory) {
          this.callbacks.onVictory({
            levelId: this.level.levelId,
            nextLevelId: getNextLevelId(this.level.levelId),
            score: this.score,
            coins: this.coins,
            streak: this.streak,
            stars,
            accuracy: totalAcc,
            solved: this.correctCount,
            totalAttempts: this.totalAttempts,
          });
        }
      } else {
        this._updateYoshiVictory(dt);
      }
      return;
    }

    const solids = this._getSolidRects();
    const oneWayClouds = this._getOneWayClouds();
    const bonkedQBlock = this._updatePlayerPhysics(dt, solids, this.level.worldWidth, oneWayClouds);
    if (bonkedQBlock) {
      this._handleQuestionBlockHit(bonkedQBlock.station, bonkedQBlock.block);
    }

    // Check Bonus Warp Pipe Entry (standing on glowing gold pipe + pressing Down/S!)
    if (this.keys.down && p.onGround) {
      for (const pipe of this.level.pipes) {
        if (!pipe.isBonus || pipe.bonusUsed) continue;
        const onTop = Math.abs((p.y + p.h) - pipe.y) < 6 && p.x + p.w > pipe.x && p.x < pipe.x + pipe.w;
        if (onTop) {
          this._enterBonusRoom(pipe);
          return;
        }
      }
    }

    // Update Stationary Expressive Answer Monsters & Forgiving Stomp Detection!
    for (const st of this.level.stations) {
      if (st.mode !== 'critters' || st.solved) continue;
      for (const cr of st.critters) {
        if (cr.state === 'defeated') continue;

        // Dynamic surprise: pop HUGE GOOFY EYES when Mario jumps up toward or overhead of this cloud!
        const marioJumpingNear = !p.onGround
          && Math.abs((p.x + p.w / 2) - (cr.x + cr.w / 2)) < 68;

        if (marioJumpingNear && cr.state === 'idle') {
          cr.emote = 'huge_eyes';
          cr.emoteTimer = 0.45;
          cr.hopY = 0;
        } else if (cr.emoteTimer > 0) {
          cr.emoteTimer -= dt;
          if (cr.emote === 'mini_hop') {
            const pHop = 1 - Math.max(0, cr.emoteTimer) / 0.55;
            cr.hopY = Math.sin(pHop * Math.PI) * 12;
          } else if (cr.emote === 'peek_turn') {
            cr.facing = Math.floor(cr.emoteTimer * 5) % 2 === 0 ? 1 : -1;
            cr.hopY = 0;
          } else {
            cr.hopY = 0;
          }
          if (cr.emoteTimer <= 0) {
            cr.emote = 'normal';
            cr.hopY = 0;
            cr.facing = p.x < cr.x ? -1 : 1;
            cr.nextEmoteIn = 1.6 + Math.random() * 2.4;
          }
        } else {
          cr.hopY = 0;
          cr.facing = p.x < cr.x ? -1 : 1;
          cr.nextEmoteIn -= dt;
          if (cr.nextEmoteIn <= 0) {
            const gags = ['huge_eyes', 'wiggle', 'mini_hop', 'peek_turn', 'huge_eyes'];
            cr.emote = gags[Math.floor(Math.random() * gags.length)];
            cr.emoteTimer = cr.emote === 'mini_hop' ? 0.55 : (0.75 + Math.random() * 0.45);
          }
        }

        if (this._overlaps(p, cr) && cr.state !== 'wrong') {
          // While rising UP through a one-way cloud (vy < 0), let Mario pass cleanly up above the monster!
          if (p.vy >= 0) {
            p.vy = -420;
            this._handleCritterAnswer(st, cr, 'stomp');
          }
        }
      }
    }

    // Update Collectible Power-Ups (Super Mushroom / Super Star)
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      pu.vy += 900 * dt;
      pu.y += pu.vy * dt;
      if (pu.y + 20 >= pu.floorY) {
        pu.y = pu.floorY - 20;
        pu.vy = pu.kind === 'star' ? -240 : 0;
      }
      if (this._overlaps(p, { x: pu.x, y: pu.y, w: 24, h: 20 })) {
        this.powerups.splice(i, 1);
        audio.playPowerup();
        this._spawnCoinSparkles(pu.x + 12, pu.y + 10, 18);
        if (pu.kind === 'mushroom') {
          this.hearts = Math.min(this.maxHearts, this.hearts + 1);
          this._showBanner(t(this.lang).hud.powerupMushroom, 'good', 3.0);
        } else {
          this.starPowerStations = 2;
          this._showBanner(t(this.lang).hud.powerupStar, 'good', 3.2);
        }
        this._syncHud();
      }
    }

    // Star Rescue for Sky falls / Lava touches
    const fellOffSky = p.y > CANVAS_H + 14;
    const hitLava = this.level.lavaPits.some((pit) => this._overlaps(p, pit));
    if (fellOffSky || hitLava) this._performStarRescue();

    // Auto-read next station aloud when Mario walks close
    if (this.activeStationIndex < STATION_COUNT && this.activeStationIndex !== this.lastReadStationIndex) {
      const nextSt = this.level.stations[this.activeStationIndex];
      if (nextSt && p.x >= nextSt.startX - 45) {
        this._readStationTask(this.activeStationIndex, true);
      }
    }

    // Collect floating world coins (also banks them persistently!)
    for (const c of this.level.worldCoins) {
      if (c.collected) continue;
      if (this._overlaps(p, { x: c.x, y: c.y, w: 18, h: 22 })) {
        c.collected = true;
        this.coins += 1;
        this.score += 25;
        addCoinsToBank(1);
        audio.playCoin();
        this._spawnCoinSparkles(c.x + 9, c.y + 9, 6);
        this.floatingTexts.push({ x: c.x + 9, y: c.y, text: '+25', color: '#fcd844', life: 0.75 });
        this._syncHud();
      }
    }

    // Check Flagpole / Castle Axe finish (after Bowser defeated if in 1-4!)
    const bowserBlocking = this.level.bowser && !this.level.bowser.defeated;
    if (p.x + p.w >= this.level.flagpoleX - 10 && this.activeStationIndex >= STATION_COUNT && !bowserBlocking) {
      this.score += 500;
      addCoinsToBank(10); // Clear bonus coins!
      this.coins += 10;
      audio.playVictory();
      this._spawnCoinSparkles(this.level.flagpoleX, this.level.goalFloorY - 90, 28);
      this.victoryState = { flagProgress: 0, done: false };
      this._syncHud();
    }

    this._updateYoshiFollower(dt);
    const targetCam = Math.max(0, Math.min(this.level.worldWidth - CANVAS_W, p.x - CANVAS_W * 0.36));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 8);
  }

  _hitBowser() {
    const bw = this.level.bowser;
    if (!bw || bw.defeated) return;
    bw.hp = Math.max(0, bw.hp - 1);
    bw.hurtTimer = 0.8;
    this.screenShake = 0.25;
    audio.playBowserHit();
    this._spawnCoinSparkles(bw.x + 32, bw.yBase - 32, 22);
    if (bw.hp <= 0) {
      bw.defeated = true;
      this.score += 300;
      this._showBanner(t(this.lang).hud.bowserDefeated, 'good', 4.0);
    } else {
      this._showBanner(t(this.lang).hud.bowserHit(bw.hp), 'good', 2.4);
    }
  }

  _handleCorrectStation(station, rewardX, rewardY) {
    const strings = t(this.lang);
    station.solved = true;
    this.correctCount += 1;
    this.levelCorrect += 1;
    this.streak += 1;

    const multiplier = this.starPowerStations > 0 ? 2 : 1;
    if (this.starPowerStations > 0) this.starPowerStations -= 1;

    const gainedScore = 100 * multiplier;
    const gainedCoins = 5 * multiplier;
    this.coins += gainedCoins;
    this.score += gainedScore;
    addCoinsToBank(gainedCoins);

    this.visualHint = null;
    audio.playCorrect();
    setTimeout(() => audio.playCoin(), 140);
    setTimeout(() => audio.playStarChime(), 220);

    const phrase = rosalinaVoice.celebrate(this.lang);
    this._spawnCoinSparkles(rewardX, rewardY, 16);
    if (this.yoshi) {
      this.yoshi.cheerTimer = 1.1;
      this._spawnCoinSparkles(this.yoshi.x + 22, this.yoshi.footY - 26, 8);
    }
    this.floatingTexts.push({
      x: rewardX,
      y: rewardY - 24,
      text: multiplier > 1 ? `+${gainedScore} ★×2` : `+${gainedScore}`,
      color: '#78ff98',
      life: 1.0,
    });

    // World 1-4 Bowser Boss Fireball Blast!
    if (station.isBossStation && this.level.bowser && !this.level.bowser.defeated) {
      audio.playFireball();
      this.fireballs.push({
        x: this.player.x + 20,
        y: this.player.y + 8,
        targetX: this.level.bowser.x + 26,
        targetY: this.level.bowser.yBase - 26,
      });
    }

    // 3-in-a-row Streak Rewards: Power-Up + Golden Bonus Warp Pipe!
    if (this.streak >= 3 && this.streak % 3 === 0) {
      const puKind = this.hearts < this.maxHearts ? 'mushroom' : 'star';
      this.powerups.push({
        kind: puKind,
        x: rewardX - 12,
        y: rewardY - 24,
        vy: -260,
        floorY: station.floorY,
      });
      // Activate the next ahead warp pipe as a glowing Golden Bonus Room pipe!
      const aheadPipe = this.level.pipes.find((pp) => pp.x > station.centerX && !pp.bonusUsed);
      if (aheadPipe) aheadPipe.isBonus = true;
    }

    const nextIdx = this.level.stations.findIndex((st) => !st.solved);
    this.activeStationIndex = nextIdx === -1 ? STATION_COUNT : nextIdx;

    if (this.activeStationIndex < STATION_COUNT && this.level.stations[this.activeStationIndex]) {
      rosalinaVoice.prefetchTask(this.level.stations[this.activeStationIndex].task, this.lang);
    }

    if (this.activeStationIndex >= STATION_COUNT) {
      const goalMsg = this.level.goalType === 'axe' ? strings.hud.reachAxe : strings.hud.reachFlag;
      this._showBanner(goalMsg, 'good', 4.5);
    } else if (this.streak >= 3) {
      this._showBanner(`🔥 ${strings.hud.streakBadge(this.streak)}  •  ★ ${phrase}`, 'good', 3.0);
    } else {
      this._showBanner(`★ ${phrase}`, 'good', 2.8);
    }
    this._syncHud();
  }

  _handleWrongStation(station) {
    const strings = t(this.lang);
    station.wrongAttempts += 1;
    this.streak = 0;
    this.hearts = Math.max(0, this.hearts - 1);
    this.player.hurtTimer = 1.1;
    audio.playWrong();

    // Pop up the crisp Pixel Visual Math Hint Card!
    this.visualHint = { task: station.task, timer: 6.0 };

    const hintText = station.task.hint[this.lang] || station.task.hint.de;
    if (this.hearts <= 0) {
      this.hearts = 3;
      this.player.x = Math.max(24, station.startX);
      this.player.y = station.floorY - this.player.h;
      this.player.vx = 0;
      this.player.vy = 0;
      this._resetYoshiBesideMario();
      audio.playCheckpoint();
      this._showBanner(`${strings.hud.checkpointReset}  •  ${hintText}`, 'hint', 5.0);
    } else {
      this._showBanner(`${strings.hud.wrongTryAgain}  💡 ${hintText}`, 'hint', 4.5);
    }
    this._syncHud();
  }

  _handleQuestionBlockHit(station, block) {
    block.bumpVel = -165;
    block.bumpY = -2;
    if (station.solved || block.state === 'wrong') {
      audio.playBump();
      return;
    }
    this.totalAttempts += 1;
    this.levelAttempts += 1;

    if (block.isCorrect) {
      block.state = 'correct';
      station.blocks.forEach((b) => {
        if (b !== block && b.state === 'idle') b.state = 'dimmed';
      });
      this._handleCorrectStation(station, block.x + TILE / 2, block.y - 6);
    } else {
      block.state = 'wrong';
      this._handleWrongStation(station);
    }
  }

  _handleCritterAnswer(station, critter, method = 'stomp') {
    if (station.solved || critter.state === 'wrong' || critter.state === 'defeated') return;
    this.totalAttempts += 1;
    this.levelAttempts += 1;

    if (critter.isCorrect) {
      if (method === 'stomp') audio.playStomp();
      station.critters.forEach((c) => { c.state = 'defeated'; });
      this._handleCorrectStation(station, critter.x + critter.w / 2, critter.y);
    } else {
      critter.state = 'wrong';
      this._handleWrongStation(station);
    }
  }

  _updateYoshiFollower(dt) {
    const p = this.player;
    const y = this.yoshi;
    if (!y) return;

    const marioFootY = p.y + p.h;
    const lastPt = this.marioTrail[this.marioTrail.length - 1];
    if (!lastPt || Math.abs(p.x - lastPt.x) >= 3 || (p.onGround && Math.abs(marioFootY - lastPt.footY) >= 4)) {
      this.marioTrail.push({ x: p.x, footY: marioFootY, facing: p.facing, onGround: p.onGround });
      if (this.marioTrail.length > 90) this.marioTrail.shift();
    }

    const followDist = 44;
    let target = this.marioTrail[0];
    let accum = 0;
    for (let i = this.marioTrail.length - 1; i > 0; i--) {
      const a = this.marioTrail[i];
      const b = this.marioTrail[i - 1];
      accum += Math.hypot(a.x - b.x, (a.footY - b.footY) * 0.35);
      if (accum >= followDist) { target = b; break; }
    }

    if (accum < followDist * 0.65) {
      target = {
        x: Math.max(8, p.x - p.facing * followDist),
        footY: p.onGround ? marioFootY : y.footY,
        facing: p.facing,
        onGround: true,
      };
    }

    const dx = target.x - y.x;
    const dy = target.footY - y.footY;
    const prevX = y.x;
    y.x += dx * Math.min(1, dt * 9.5);
    y.footY += dy * Math.min(1, dt * 11.5);

    const speedX = dt > 0 ? Math.abs(y.x - prevX) / dt : 0;
    y.facing = Math.abs(dx) > 4 ? (dx > 0 ? 1 : -1) : p.facing;

    if (y.cheerTimer > 0) {
      y.cheerTimer = Math.max(0, y.cheerTimer - dt);
      const progress = 1 - y.cheerTimer / 1.1;
      y.hopOffset = Math.abs(Math.sin(progress * Math.PI * 2)) * 16;
      y.state = 'cheer';
      return;
    }
    y.hopOffset = 0;

    const isAirborne = !target.onGround || Math.abs(dy) > 10;
    if (isAirborne && speedX > 18) {
      y.state = 'jump';
    } else if (speedX > 20) {
      y.state = 'walk';
      y.stridePhase += (speedX * 0.04 + 2.2) * dt;
      y.dustTimer -= dt;
      if (y.dustTimer <= 0) {
        this._spawnDustPuffs(y.x + (y.facing > 0 ? 10 : 32), y.footY, -y.facing, 2);
        y.dustTimer = 0.24;
      }
    } else {
      y.state = 'idle';
      y.stridePhase = 0;
    }
  }

  _updateYoshiVictory(dt) {
    const p = this.player;
    const y = this.yoshi;
    if (!y) return;
    y.x += (Math.max(8, p.x - 44) - y.x) * Math.min(1, dt * 6);
    y.footY += (this.level.goalFloorY - y.footY) * Math.min(1, dt * 6);
    y.facing = 1;
    y.state = 'cheer';
    y.hopOffset = Math.abs(Math.sin(this.animTime * 8)) * 12;
  }

  _resetYoshiBesideMario() {
    const p = this.player;
    const y = this.yoshi;
    if (!y) return;
    y.x = Math.max(8, p.x - 42);
    y.footY = p.y + p.h;
    y.facing = p.facing;
    y.state = 'idle';
    y.hopOffset = 0;
    this.marioTrail = [{ x: p.x, footY: p.y + p.h, facing: p.facing, onGround: true }];
  }

  _performStarRescue() {
    const p = this.player;
    const st = this.level.stations[Math.min(this.activeStationIndex, STATION_COUNT - 1)];
    p.x = st ? Math.max(24, st.startX + 6) : this.level.spawnX;
    p.y = st ? st.floorY - p.h - 24 : this.level.spawnY - 24;
    p.vx = 0;
    p.vy = -180;
    p.hurtTimer = 1.0;
    this._resetYoshiBesideMario();
    audio.playRescue();
    this._spawnCoinSparkles(p.x + p.w / 2, p.y + p.h, 14);
    this._showBanner(t(this.lang).hud.rescueBounce, 'info', 2.4);
  }

  _spawnDustPuffs(x, y, dir = 0, count = 4) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 2 - Math.random() * 4,
        vx: dir * (35 + Math.random() * 45) + (Math.random() - 0.5) * 55,
        vy: -25 - Math.random() * 45,
        gravity: 90,
        size: 3 + Math.floor(Math.random() * 3),
        color: i % 2 === 0 ? '#ffffff' : '#d8e4f8',
        life: 0.24 + Math.random() * 0.16,
      });
    }
  }

  _spawnCoinSparkles(x, y, count = 12) {
    const palette = ['#fcd844', '#ffffff', '#78ff98', '#80ecfc'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 80 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        gravity: 480,
        size: 4 + Math.floor(Math.random() * 4),
        color: palette[i % palette.length],
        life: 0.45 + Math.random() * 0.35,
      });
    }
  }

  _overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  _renderRosalinaBubble(ctx) {
    if (!this.rosalinaSpeech) return;
    const text = this.rosalinaSpeech.text;
    const name = t(this.lang).hud.rosalinaName;

    ctx.save();
    ctx.font = 'bold 13px "Courier New", monospace';
    const textW = ctx.measureText(text).width;
    const boxW = Math.min(CANVAS_W - 360, Math.max(240, Math.ceil(textW) + 86));
    const boxH = 54;
    const bx = 16;
    const by = this.level.hasCeiling || this.bonusRoom ? 44 : 16;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(bx + 4, by + 4, boxW, boxH);
    ctx.fillStyle = '#78e8fc';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = 'rgba(18, 28, 66, 0.96)';
    ctx.fillRect(bx + 3, by + 3, boxW - 6, boxH - 6);

    ctx.fillStyle = '#fcd844';
    ctx.fillRect(bx + 9, by + 9, 36, 36);
    ctx.fillStyle = '#10183c';
    ctx.fillRect(bx + 11, by + 11, 32, 32);
    drawRosalinaPortrait(ctx, bx + 11, by + 11, 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#78e8fc';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText(`★ ${name}:`, bx + 54, by + 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText(text, bx + 54, by + 26, boxW - 66);
    ctx.restore();
  }

  _renderBonusRoom(ctx) {
    drawWorldBackdrop(ctx, 'underground', CANVAS_W, CANVAS_H, 0, this.animTime);
    for (let col = 0; col <= CANVAS_W / TILE; col++) {
      drawGroundTile(ctx, col * TILE, 0, false, 'underground');
      drawGroundTile(ctx, col * TILE, GROUND_Y, true, 'underground');
      drawGroundTile(ctx, col * TILE, GROUND_Y + TILE, false, 'underground');
    }
    for (let x = 200; x < 360; x += TILE) drawBrick(ctx, x, GROUND_Y - 92, 'underground');
    for (let x = 580; x < 740; x += TILE) drawBrick(ctx, x, GROUND_Y - 92, 'underground');

    for (const c of this.bonusRoom.coins) {
      if (c.collected) continue;
      const bob = Math.round(Math.sin(this.animTime * 6 + c.x * 0.04) * 4);
      drawCoin(ctx, c.x, c.y + bob, 18);
    }

    this._renderYoshiAndMario(ctx);
    this._renderParticlesAndTexts(ctx);

    // Big countdown timer pill
    ctx.fillStyle = '#141d42';
    ctx.fillRect(CANVAS_W / 2 - 110, 44, 220, 34);
    ctx.strokeStyle = '#fcd844';
    ctx.lineWidth = 3;
    ctx.strokeRect(CANVAS_W / 2 - 110, 44, 220, 34);
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillStyle = '#fcd844';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🪙 BONUS: ${Math.ceil(this.bonusRoom.timer)}s`, CANVAS_W / 2, 61);
  }

  _renderYoshiAndMario(ctx) {
    const heroPal = getHeroSkinPalette();
    const yoshiPal = getYoshiPalette();

    if (this.yoshi) {
      // Yoshi pink tongue (supports straight OR angled upward catch onto cloud platforms!)
      if (this.yoshi.tongueLen > 0) {
        const mx = Math.round(this.yoshi.x + (this.yoshi.facing > 0 ? 32 : 8));
        const my = Math.round(this.yoshi.footY - 22);
        if (this.yoshi.tongueTarget) {
          ctx.save();
          ctx.strokeStyle = '#141420';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(this.yoshi.tongueTarget.x, this.yoshi.tongueTarget.y);
          ctx.stroke();
          ctx.strokeStyle = '#f86c98';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(this.yoshi.tongueTarget.x, this.yoshi.tongueTarget.y);
          ctx.stroke();
          ctx.restore();
        } else {
          const dir = this.yoshi.facing;
          ctx.fillStyle = '#f86c98';
          ctx.fillRect(dir > 0 ? mx : mx - this.yoshi.tongueLen, my, this.yoshi.tongueLen, 6);
        }
      }
      drawYoshiCompanion(
        ctx,
        this.yoshi.x,
        this.yoshi.footY - this.yoshi.hopOffset,
        this.yoshi.facing,
        this.yoshi.state,
        this.yoshi.stridePhase,
        this.animTime,
        yoshiPal
      );
    }

    const p = this.player;
    let heroState = 'idle';
    if (this.victoryState) heroState = 'cheer';
    else if (!p.onGround) heroState = p.vy > 45 ? 'fall' : 'jump';
    else if (p.isSkidding) heroState = 'skid';
    else if (Math.abs(p.vx) > 14) heroState = 'walk';

    drawHero(
      ctx,
      p.x - 4,
      p.y,
      p.facing,
      heroState,
      p.stridePhase,
      this.animTime,
      p.hurtTimer > 0,
      heroPal,
      this.starPowerStations > 0
    );
  }

  _renderParticlesAndTexts(ctx) {
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    for (const ft of this.floatingTexts) {
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141420';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
  }

  _render() {
    const ctx = this.ctx;
    if (this.bonusRoom) {
      this._renderBonusRoom(ctx);
      return;
    }

    const shakeX = this.screenShake > 0 ? Math.round((Math.random() - 0.5) * 10) : 0;
    const shakeY = this.screenShake > 0 ? Math.round((Math.random() - 0.5) * 8) : 0;
    const camX = Math.round(this.cameraX);
    const theme = this.level.theme;

    drawWorldBackdrop(ctx, theme, CANVAS_W, CANVAS_H, camX, this.animTime);

    ctx.save();
    ctx.translate(-camX + shakeX, shakeY);

    for (const torch of this.level.torches) {
      if (torch.x + 40 < camX || torch.x - 40 > camX + CANVAS_W) continue;
      drawTorch(ctx, torch.x, torch.y, this.animTime);
    }
    for (const bush of this.level.bushes) {
      if (bush.x + 120 < camX || bush.x - 40 > camX + CANVAS_W) continue;
      drawBush(ctx, bush.x, GROUND_Y, bush.puffs);
    }
    if (this.level.hasCeiling) {
      const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
      const endCol = Math.ceil((camX + CANVAS_W) / TILE) + 1;
      for (let col = startCol; col <= endCol; col++) {
        drawGroundTile(ctx, col * TILE, 0, false, theme);
      }
    }
    for (const span of this.level.groundSpans) {
      if (span.x + span.w < camX || span.x > camX + CANVAS_W) continue;
      const startCol = Math.max(0, Math.floor(Math.max(span.x, camX - TILE) / TILE));
      const endCol = Math.ceil(Math.min(span.x + span.w, camX + CANVAS_W + TILE) / TILE);
      for (let col = startCol; col < endCol; col++) {
        const gx = col * TILE;
        if (gx >= span.x && gx < span.x + span.w) {
          drawGroundTile(ctx, gx, GROUND_Y, true, theme);
          drawGroundTile(ctx, gx, GROUND_Y + TILE, false, theme);
        }
      }
    }
    for (const pit of this.level.lavaPits) {
      if (pit.x + pit.w < camX || pit.x > camX + CANVAS_W) continue;
      drawLava(ctx, pit.x, pit.y, pit.w, pit.h, this.animTime);
    }
    for (const br of this.level.bridges) {
      if (br.x + br.w < camX || br.x > camX + CANVAS_W) continue;
      drawBridgePlatform(ctx, br.x, br.y, br.w, br.h, GROUND_Y, br.withPillars);
    }
    for (const b of this.level.bricks) {
      if (b.x + TILE < camX || b.x > camX + CANVAS_W) continue;
      drawBrick(ctx, b.x, b.y, theme);
    }
    for (const pipe of this.level.pipes) {
      if (pipe.x + 60 < camX || pipe.x - 20 > camX + CANVAS_W) continue;
      if (pipe.isBonus) drawBonusPipe(ctx, pipe.x, GROUND_Y, pipe.h, this.animTime);
      else drawPipe(ctx, pipe.x, GROUND_Y, pipe.h, theme);
    }
    for (const c of this.level.worldCoins) {
      if (c.collected) continue;
      if (c.x + 24 < camX || c.x - 24 > camX + CANVAS_W) continue;
      const bob = Math.round(Math.sin(this.animTime * 5 + c.x * 0.05) * 4);
      drawCoin(ctx, c.x, c.y + bob, 16);
    }

    // Math Stations (? blocks OR Roaming Answer Critters)
    for (const st of this.level.stations) {
      if (st.gateX + 60 < camX || st.startX - 80 > camX + CANVAS_W) continue;

      const signX = st.startX + 10;
      ctx.fillStyle = '#583010';
      ctx.fillRect(signX + 14, st.floorY - 34, 6, 34);
      ctx.fillStyle = '#141d42';
      ctx.fillRect(signX, st.floorY - 52, 34, 20);
      ctx.strokeStyle = st.solved ? '#78ff98' : st.isBossStation ? '#ff5838' : '#fcd844';
      ctx.lineWidth = 2;
      ctx.strokeRect(signX + 1, st.floorY - 51, 32, 18);
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.solved ? '#78ff98' : st.isBossStation ? '#ff5838' : '#fcd844';
      ctx.fillText(`${st.index + 1}/${STATION_COUNT}`, signX + 17, st.floorY - 42);

      if (st.cloudPlatforms) {
        for (const cl of st.cloudPlatforms) {
          drawCloudPlatform(ctx, cl.x, cl.y, cl.w, cl.h, theme);
        }
      }
      for (const blk of st.blocks) {
        drawQuestionBlock(ctx, blk.x, Math.round(blk.y + blk.bumpY), this.animTime, blk.state, blk.choice);
      }
      for (const cr of st.critters) {
        drawAnswerCritter(ctx, cr.x, cr.y, cr.kind, cr.facing, this.animTime, cr.state, cr.choice, cr.emote, cr.hopY || 0);
      }

      if (!st.solved) {
        const pulseAlpha = 0.45 + 0.25 * Math.sin(this.animTime * 5);
        ctx.fillStyle = `rgba(252, 216, 68, ${pulseAlpha.toFixed(2)})`;
        ctx.fillRect(st.gateX + 2, this.level.hasCeiling ? TILE : 100, 8, st.floorY - (this.level.hasCeiling ? TILE : 100));
        ctx.fillStyle = '#141d42';
        ctx.fillRect(st.gateX - 4, st.floorY - 48, 20, 22);
        ctx.strokeStyle = '#fcd844';
        ctx.strokeRect(st.gateX - 4, st.floorY - 48, 20, 22);
        ctx.fillStyle = '#fcd844';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText('?', st.gateX + 6, st.floorY - 36);
      }
    }

    // Power-ups & Star Fireballs
    for (const pu of this.powerups) {
      drawPowerup(ctx, pu.x, pu.y, pu.kind, this.animTime);
    }
    for (const fb of this.fireballs) {
      drawFireball(ctx, fb.x, fb.y, this.animTime);
    }

    // World 1-4 Bowser Boss!
    if (this.level.bowser) {
      const bw = this.level.bowser;
      drawBowser(ctx, bw.x, bw.yBase, bw.hp, bw.maxHp, this.animTime, bw.hurtTimer, bw.defeated);
    }

    // Level Goal
    if (this.level.goalType === 'axe') {
      drawCastleAxe(ctx, this.level.flagpoleX, this.level.goalFloorY, this.animTime, Boolean(this.victoryState));
    } else {
      drawFlagpoleAndCastle(
        ctx,
        this.level.flagpoleX,
        this.level.goalFloorY,
        this.victoryState ? this.victoryState.flagProgress : 0,
        theme
      );
    }

    this._renderYoshiAndMario(ctx);
    this._renderParticlesAndTexts(ctx);

    ctx.restore();

    // Screen-space Rosalina Speech Bubble & Pixel Visual Math Hint Card!
    this._renderRosalinaBubble(ctx);
    if (this.visualHint) {
      drawVisualHintCard(ctx, CANVAS_W, this.visualHint, this.lang);
    }
  }
}
