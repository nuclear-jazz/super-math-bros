import { audio } from './audio.js';
import { t } from './i18n.js';
import { rosalinaVoice } from './voice.js';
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
  drawFlagpoleAndCastle,
  drawCastleAxe,
  drawHero,
  drawYoshiCompanion,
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

    this.keys = { left: false, right: false, jump: false };
    this.jumpBuffer = 0;
    this.coyoteTime = 0;

    this.level = null;
    this.player = null;
    this.yoshi = null;
    this.marioTrail = [];
    this.cameraX = 0;
    this.hearts = 3;
    this.coins = 0;
    this.score = 0;
    this.totalAttempts = 0;
    this.correctCount = 0;
    this.activeStationIndex = 0;
    this.lastReadStationIndex = -1;

    this.particles = [];
    this.floatingTexts = [];
    this.bannerMessage = null;
    this.rosalinaSpeech = null; // { text, mode, timer }
    this.victoryState = null;
    this.pendingReadTimeout = null;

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
    };
    this.marioTrail = [{ x: this.player.x, footY: startFootY, facing: 1, onGround: true }];

    this.cameraX = 0;
    this.hearts = 3;
    this.coins = carryStats ? carryStats.coins : 0;
    this.score = carryStats ? carryStats.score : 0;
    this.totalAttempts = carryStats ? carryStats.totalAttempts : 0;
    this.correctCount = carryStats ? carryStats.correctCount : 0;
    this.activeStationIndex = 0;
    this.lastReadStationIndex = -1;

    this.particles = [];
    this.floatingTexts = [];
    this.bannerMessage = null;
    this.rosalinaSpeech = null;
    this.victoryState = null;
    this.paused = false;
    this.running = true;

    this._syncHud();
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));

    // Have Rosalina read the opening task gently after launch & prefetch Station 2
    if (this.level.stations[0]) {
      rosalinaVoice.prefetchTask(this.level.stations[0].task, this.lang);
    }
    if (this.level.stations[1]) {
      rosalinaVoice.prefetchTask(this.level.stations[1].task, this.lang);
    }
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
    if (chime && rosalinaVoice.isEnabled()) {
      audio.playStarChime();
    }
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

  setInput(control, pressed) {
    if (control === 'jump') {
      if (pressed && !this.keys.jump) {
        this.jumpBuffer = 0.12;
      }
      this.keys.jump = pressed;
    } else {
      this.keys[control] = pressed;
    }
  }

  _showBanner(text, type = 'info', duration = 3.2) {
    this.bannerMessage = { text, type, timer: duration };
    if (this.callbacks.onBanner) {
      this.callbacks.onBanner(this.bannerMessage);
    }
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
      difficulty: this.level.difficulty,
      topic: this.level.topic,
      stationIndex: Math.min(this.activeStationIndex + 1, STATION_COUNT),
      stationTotal: STATION_COUNT,
      allSolved: this.activeStationIndex >= STATION_COUNT,
      currentTask: station ? station.task : null,
    });
  }

  _loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
    this.lastTime = ts;
    this.animTime += dt;

    if (!this.paused) {
      this._update(dt);
    }
    this._render();
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }

  _getSolidRects() {
    const solids = [];

    // Ground spans (solid floor segments)
    for (const span of this.level.groundSpans) {
      solids.push({ x: span.x, y: GROUND_Y, w: span.w, h: CANVAS_H - GROUND_Y + 40, kind: 'ground' });
    }

    // Ceiling solid strip in 1-2 Underground & 1-4 Castle
    if (this.level.hasCeiling) {
      solids.push({ x: 0, y: 0, w: this.level.worldWidth, h: TILE, kind: 'ceiling' });
    }

    // Wooden bridges (1-3 Sky Bridges & 1-4 Castle Lava Bridges)
    for (const br of this.level.bridges) {
      solids.push({ x: br.x, y: br.y, w: br.w, h: br.h, kind: 'bridge' });
    }

    // Pipes
    for (const p of this.level.pipes) {
      solids.push({ x: p.x, y: p.y, w: p.w, h: p.h, kind: 'pipe' });
    }

    // Bricks
    for (const b of this.level.bricks) {
      solids.push({ x: b.x, y: b.y, w: b.w, h: b.h, kind: 'brick' });
    }

    // Question blocks & unsolved station gates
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

  _update(dt) {
    const p = this.player;

    if (this.bannerMessage) {
      this.bannerMessage.timer -= dt;
      if (this.bannerMessage.timer <= 0) {
        this.bannerMessage = null;
        if (this.callbacks.onBanner) this.callbacks.onBanner(null);
      }
    }

    if (this.rosalinaSpeech) {
      this.rosalinaSpeech.timer -= dt;
      if (this.rosalinaSpeech.timer <= 0) {
        this.rosalinaSpeech = null;
      }
    }

    // Block bump animations
    for (const st of this.level.stations) {
      for (const blk of st.blocks) {
        if (blk.bumpY < 0 || blk.bumpVel !== 0) {
          blk.bumpY += blk.bumpVel * dt;
          blk.bumpVel += 900 * dt;
          if (blk.bumpY >= 0) {
            blk.bumpY = 0;
            blk.bumpVel = 0;
          }
        }
      }
    }

    // Particles & floating texts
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

    // Victory sequence
    if (this.victoryState) {
      if (this.victoryState.flagProgress < 1) {
        this.victoryState.flagProgress = Math.min(1, this.victoryState.flagProgress + dt * 1.15);
        p.y = Math.min(this.level.goalFloorY - p.h, p.y + 180 * dt);
        this._updateYoshiVictory(dt);
      } else if (!this.victoryState.done) {
        this.victoryState.done = true;
        const accuracy = this.totalAttempts > 0
          ? Math.round((this.correctCount / this.totalAttempts) * 100)
          : 100;
        rosalinaVoice.celebrateLevelClear(this.level.levelId, this.lang);
        if (this.callbacks.onVictory) {
          this.callbacks.onVictory({
            levelId: this.level.levelId,
            nextLevelId: getNextLevelId(this.level.levelId),
            score: this.score,
            coins: this.coins,
            accuracy,
            solved: this.correctCount,
            totalAttempts: this.totalAttempts,
            levelStations: STATION_COUNT,
          });
        }
      } else {
        this._updateYoshiVictory(dt);
      }
      return;
    }

    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.skidCooldown > 0) p.skidCooldown = Math.max(0, p.skidCooldown - dt);

    // Horizontal movement & turnaround skid detection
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
      if (Math.abs(p.vx) <= FRICTION * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * FRICTION * dt;
      }
    }

    // Coyote time & jump buffer
    if (p.onGround) {
      this.coyoteTime = 0.1;
    } else {
      this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    }
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    if (this.jumpBuffer > 0 && this.coyoteTime > 0) {
      p.vy = JUMP_VEL;
      p.onGround = false;
      this.coyoteTime = 0;
      this.jumpBuffer = 0;
      audio.playJump();
      this._spawnDustPuffs(p.x + p.w / 2, p.y + p.h, 0, 4);
    }

    if (!this.keys.jump && p.vy < -240) {
      p.vy += GRAVITY * 1.4 * dt;
    }

    p.vy = Math.min(820, p.vy + GRAVITY * dt);

    const solids = this._getSolidRects();
    p.wasOnGround = p.onGround;

    // Move X & resolve collisions
    p.x += p.vx * dt;
    if (p.x < 8) {
      p.x = 8;
      p.vx = 0;
    }
    if (p.x > this.level.worldWidth - p.w - 8) {
      p.x = this.level.worldWidth - p.w - 8;
      p.vx = 0;
    }
    for (const s of solids) {
      if (this._overlaps(p, s)) {
        if (p.vx > 0) {
          p.x = s.x - p.w;
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = s.x + s.w;
          p.vx = 0;
        }
      }
    }

    // Move Y & resolve collisions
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
            if (dist < bestBonkDist) {
              bestBonkDist = dist;
              bonkedQBlock = s;
            }
          } else {
            audio.playBump();
          }
        }
      }
    }

    // Landing dust puff!
    if (p.onGround && !p.wasOnGround) {
      this._spawnDustPuffs(p.x + p.w / 2, p.y + p.h, 0, 5);
    }

    // Velocity-coupled natural walking stride cycle!
    if (p.onGround && !p.isSkidding && Math.abs(p.vx) > 14) {
      // Stride speed smoothly scales with actual speed!
      p.stridePhase += (Math.abs(p.vx) * 0.046 + 1.8) * dt;
    } else if (p.onGround) {
      p.stridePhase = 0;
    }

    if (bonkedQBlock) {
      this._handleQuestionBlockHit(bonkedQBlock.station, bonkedQBlock.block);
    }

    // Kid-friendly Star Rescue for 1-3 Sky falls & 1-4 Lava touches!
    const fellOffSky = p.y > CANVAS_H + 14;
    const hitLava = this.level.lavaPits.some((pit) => this._overlaps(p, pit));
    if (fellOffSky || hitLava) {
      this._performStarRescue();
    }

    // Automatically read next station's task aloud when Mario approaches it!
    if (this.activeStationIndex < STATION_COUNT && this.activeStationIndex !== this.lastReadStationIndex) {
      const nextSt = this.level.stations[this.activeStationIndex];
      if (nextSt && p.x >= nextSt.startX - 45) {
        this._readStationTask(this.activeStationIndex, true);
      }
    }

    // Collect floating world coins
    for (const c of this.level.worldCoins) {
      if (c.collected) continue;
      if (this._overlaps(p, { x: c.x, y: c.y, w: 18, h: 22 })) {
        c.collected = true;
        this.coins += 1;
        this.score += 25;
        audio.playCoin();
        this._spawnCoinSparkles(c.x + 9, c.y + 9, 6);
        this.floatingTexts.push({ x: c.x + 9, y: c.y, text: '+25', color: '#fcd844', life: 0.75 });
        this._syncHud();
      }
    }

    // Check Flagpole / Castle Axe finish!
    if (p.x + p.w >= this.level.flagpoleX - 10 && this.activeStationIndex >= STATION_COUNT) {
      this.score += 500;
      audio.playVictory();
      this._spawnCoinSparkles(this.level.flagpoleX, this.level.goalFloorY - 90, 28);
      this.victoryState = { flagProgress: 0, done: false };
      this._syncHud();
    }

    // Smoothly update Yoshi companion trailing behind Mario!
    this._updateYoshiFollower(dt);

    const targetCam = Math.max(0, Math.min(this.level.worldWidth - CANVAS_W, p.x - CANVAS_W * 0.36));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 8);
  }

  _updateYoshiFollower(dt) {
    const p = this.player;
    const y = this.yoshi;
    if (!y) return;

    const marioFootY = p.y + p.h;
    const lastPt = this.marioTrail[this.marioTrail.length - 1];
    // Record breadcrumb whenever Mario moves horizontally (or lands cleanly at a new spot)
    if (!lastPt || Math.abs(p.x - lastPt.x) >= 3 || (p.onGround && Math.abs(marioFootY - lastPt.footY) >= 4)) {
      this.marioTrail.push({
        x: p.x,
        footY: marioFootY,
        facing: p.facing,
        onGround: p.onGround,
      });
      if (this.marioTrail.length > 90) {
        this.marioTrail.shift();
      }
    }

    // Find target breadcrumb ~44px horizontally behind Mario along his recent path
    const followDist = 44;
    let target = this.marioTrail[0];
    let accum = 0;
    for (let i = this.marioTrail.length - 1; i > 0; i--) {
      const a = this.marioTrail[i];
      const b = this.marioTrail[i - 1];
      accum += Math.hypot(a.x - b.x, (a.footY - b.footY) * 0.35);
      if (accum >= followDist) {
        target = b;
        break;
      }
    }

    // If Mario hasn't moved far yet from spawn, keep Yoshi politely behind Mario
    if (accum < followDist * 0.65) {
      target = {
        x: Math.max(8, p.x - p.facing * followDist),
        footY: p.onGround ? marioFootY : y.footY,
        facing: p.facing,
        onGround: true,
      };
    }

    // Smoothly move Yoshi toward target spot
    const dx = target.x - y.x;
    const dy = target.footY - y.footY;
    const followSpeed = Math.min(1, dt * 9.5);
    const prevX = y.x;
    y.x += dx * followSpeed;
    y.footY += dy * Math.min(1, dt * 11.5);

    const movedX = y.x - prevX;
    const speedX = dt > 0 ? Math.abs(movedX) / dt : 0;

    if (Math.abs(dx) > 4) {
      y.facing = dx > 0 ? 1 : -1;
    } else {
      y.facing = p.facing;
    }

    // Celebratory cheer hop on correct math answers!
    if (y.cheerTimer > 0) {
      y.cheerTimer = Math.max(0, y.cheerTimer - dt);
      const progress = 1 - y.cheerTimer / 1.1;
      y.hopOffset = Math.abs(Math.sin(progress * Math.PI * 2)) * 16;
      y.state = 'cheer';
      return;
    }
    y.hopOffset = 0;

    // Determine Yoshi's natural animation pose (jump / walk / idle)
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
    const targetX = Math.max(8, p.x - 44);
    const targetFootY = this.level.goalFloorY;
    y.x += (targetX - y.x) * Math.min(1, dt * 6);
    y.footY += (targetFootY - y.footY) * Math.min(1, dt * 6);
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
    const safeX = st ? Math.max(24, st.startX + 6) : this.level.spawnX;
    const safeY = st ? st.floorY - p.h - 24 : this.level.spawnY - 24;
    p.x = safeX;
    p.y = safeY;
    p.vx = 0;
    p.vy = -180;
    p.hurtTimer = 1.0;
    this._resetYoshiBesideMario();
    audio.playRescue();
    this._spawnCoinSparkles(p.x + p.w / 2, p.y + p.h, 14);
    this._showBanner(t(this.lang).hud.rescueBounce, 'info', 2.4);
  }

  _handleQuestionBlockHit(station, block) {
    block.bumpVel = -165;
    block.bumpY = -2;

    if (station.solved || block.state === 'wrong') {
      audio.playBump();
      return;
    }

    const strings = t(this.lang);
    this.totalAttempts += 1;

    if (block.isCorrect) {
      station.solved = true;
      block.state = 'correct';
      station.blocks.forEach((b) => {
        if (b !== block && b.state === 'idle') b.state = 'dimmed';
      });
      this.correctCount += 1;
      this.coins += 5;
      this.score += 100;
      audio.playCorrect();
      setTimeout(() => audio.playCoin(), 140);
      setTimeout(() => audio.playStarChime(), 220);

      // Rosalina celebrates with a mixed cosmic phrase!
      const phrase = rosalinaVoice.celebrate(this.lang);

      this._spawnCoinSparkles(block.x + TILE / 2, block.y - 6, 16);
      if (this.yoshi) {
        this.yoshi.cheerTimer = 1.1;
        this._spawnCoinSparkles(this.yoshi.x + 22, this.yoshi.footY - 26, 8);
      }
      this.floatingTexts.push({ x: block.x + TILE / 2, y: block.y - 34, text: '+100', color: '#78ff98', life: 1.0 });

      const nextIdx = this.level.stations.findIndex((st) => !st.solved);
      this.activeStationIndex = nextIdx === -1 ? STATION_COUNT : nextIdx;

      // Prefetch upcoming task's neural voice while Mario runs over!
      if (this.activeStationIndex < STATION_COUNT && this.level.stations[this.activeStationIndex]) {
        rosalinaVoice.prefetchTask(this.level.stations[this.activeStationIndex].task, this.lang);
      }

      if (this.activeStationIndex >= STATION_COUNT) {
        const goalMsg = this.level.goalType === 'axe' ? strings.hud.reachAxe : strings.hud.reachFlag;
        this._showBanner(goalMsg, 'good', 4.5);
      } else {
        this._showBanner(`★ ${phrase}`, 'good', 2.8);
      }
      this._syncHud();
    } else {
      block.state = 'wrong';
      station.wrongAttempts += 1;
      this.hearts = Math.max(0, this.hearts - 1);
      this.player.hurtTimer = 1.1;
      audio.playWrong();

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
    const boxW = Math.min(CANVAS_W - 40, Math.max(250, Math.ceil(textW) + 86));
    const boxH = 54;
    const bx = 16;
    const by = this.level.hasCeiling ? 44 : 16;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(bx + 4, by + 4, boxW, boxH);

    // Cosmic cyan border & navy box
    ctx.fillStyle = '#78e8fc';
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = 'rgba(18, 28, 66, 0.96)';
    ctx.fillRect(bx + 3, by + 3, boxW - 6, boxH - 6);

    // Portrait frame
    ctx.fillStyle = '#fcd844';
    ctx.fillRect(bx + 9, by + 9, 36, 36);
    ctx.fillStyle = '#10183c';
    ctx.fillRect(bx + 11, by + 11, 32, 32);
    drawRosalinaPortrait(ctx, bx + 11, by + 11, 2);

    // Text
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#78e8fc';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText(`★ ${name}:`, bx + 54, by + 9);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText(text, bx + 54, by + 26, boxW - 66);

    // Twinkling pixel stars next to bubble
    const pulse = Math.sin(this.animTime * 8) > 0;
    ctx.fillStyle = pulse ? '#fcd844' : '#ffffff';
    ctx.fillRect(bx + boxW + 6, by + 8, 6, 6);
    ctx.fillStyle = pulse ? '#ffffff' : '#78e8fc';
    ctx.fillRect(bx + boxW + 14, by + 24, 5, 5);
    ctx.restore();
  }

  _render() {
    const ctx = this.ctx;
    const camX = Math.round(this.cameraX);
    const theme = this.level.theme;

    drawWorldBackdrop(ctx, theme, CANVAS_W, CANVAS_H, camX, this.animTime);

    ctx.save();
    ctx.translate(-camX, 0);

    // Castle wall torches
    for (const torch of this.level.torches) {
      if (torch.x + 40 < camX || torch.x - 40 > camX + CANVAS_W) continue;
      drawTorch(ctx, torch.x, torch.y, this.animTime);
    }

    // Bushes (1-1 Overworld)
    for (const bush of this.level.bushes) {
      if (bush.x + 120 < camX || bush.x - 40 > camX + CANVAS_W) continue;
      drawBush(ctx, bush.x, GROUND_Y, bush.puffs);
    }

    // Ceiling tiles (1-2 Underground & 1-4 Castle)
    if (this.level.hasCeiling) {
      const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
      const endCol = Math.ceil((camX + CANVAS_W) / TILE) + 1;
      for (let col = startCol; col <= endCol; col++) {
        drawGroundTile(ctx, col * TILE, 0, false, theme);
      }
    }

    // Ground spans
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

    // Glowing Lava Pits (1-4 Castle)
    for (const pit of this.level.lavaPits) {
      if (pit.x + pit.w < camX || pit.x > camX + CANVAS_W) continue;
      drawLava(ctx, pit.x, pit.y, pit.w, pit.h, this.animTime);
    }

    // Wooden Bridges (1-3 Sky Bridges & 1-4 Castle Lava Bridges)
    for (const br of this.level.bridges) {
      if (br.x + br.w < camX || br.x > camX + CANVAS_W) continue;
      drawBridgePlatform(ctx, br.x, br.y, br.w, br.h, GROUND_Y, br.withPillars);
    }

    // Decorative / Stepping Bricks
    for (const b of this.level.bricks) {
      if (b.x + TILE < camX || b.x > camX + CANVAS_W) continue;
      drawBrick(ctx, b.x, b.y, theme);
    }

    // Pipes
    for (const pipe of this.level.pipes) {
      if (pipe.x + 60 < camX || pipe.x - 10 > camX + CANVAS_W) continue;
      drawPipe(ctx, pipe.x, GROUND_Y, pipe.h, theme);
    }

    // Floating coins
    for (const c of this.level.worldCoins) {
      if (c.collected) continue;
      if (c.x + 24 < camX || c.x - 24 > camX + CANVAS_W) continue;
      const bob = Math.round(Math.sin(this.animTime * 5 + c.x * 0.05) * 4);
      drawCoin(ctx, c.x, c.y + bob, 16);
    }

    // Math Stations
    for (const st of this.level.stations) {
      if (st.gateX + 60 < camX || st.startX - 80 > camX + CANVAS_W) continue;

      const signX = st.startX + 10;
      ctx.fillStyle = '#583010';
      ctx.fillRect(signX + 14, st.floorY - 34, 6, 34);
      ctx.fillStyle = '#141d42';
      ctx.fillRect(signX, st.floorY - 52, 34, 20);
      ctx.strokeStyle = st.solved ? '#78ff98' : '#fcd844';
      ctx.lineWidth = 2;
      ctx.strokeRect(signX + 1, st.floorY - 51, 32, 18);
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.solved ? '#78ff98' : '#fcd844';
      ctx.fillText(`${st.index + 1}/${STATION_COUNT}`, signX + 17, st.floorY - 42);

      for (const blk of st.blocks) {
        drawQuestionBlock(ctx, blk.x, Math.round(blk.y + blk.bumpY), this.animTime, blk.state, blk.choice);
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

    // Level Goal: Flagpole + Castle (1-1, 1-2, 1-3) OR Castle Axe (1-4)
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

    // Iconic Green Yoshi Companion following behind Mario!
    if (this.yoshi) {
      drawYoshiCompanion(
        ctx,
        this.yoshi.x,
        this.yoshi.footY - this.yoshi.hopOffset,
        this.yoshi.facing,
        this.yoshi.state,
        this.yoshi.stridePhase,
        this.animTime
      );
    }

    // Natural Multi-Frame Hero!
    const p = this.player;
    let heroState = 'idle';
    if (this.victoryState) {
      heroState = 'cheer';
    } else if (!p.onGround) {
      heroState = p.vy > 45 ? 'fall' : 'jump';
    } else if (p.isSkidding) {
      heroState = 'skid';
    } else if (Math.abs(p.vx) > 14) {
      heroState = 'walk';
    }
    drawHero(ctx, p.x - 4, p.y, p.facing, heroState, p.stridePhase, this.animTime, p.hurtTimer > 0);

    // Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // Floating score texts
    for (const ft of this.floatingTexts) {
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141420';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }

    ctx.restore();

    // Screen-space Rosalina Speech Bubble Overlay
    this._renderRosalinaBubble(ctx);
  }
}
