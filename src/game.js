import { audio } from './audio.js';
import { t } from './i18n.js';
import {
  TILE,
  drawSky,
  drawBush,
  drawGroundTile,
  drawBrick,
  drawQuestionBlock,
  drawPipe,
  drawFlagpoleAndCastle,
  drawHero,
  drawCoin,
} from './sprites.js';
import {
  CANVAS_W,
  CANVAS_H,
  GROUND_Y,
  STATION_COUNT,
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
    this.cameraX = 0;
    this.hearts = 3;
    this.coins = 0;
    this.score = 0;
    this.totalAttempts = 0;
    this.correctCount = 0;
    this.activeStationIndex = 0;

    this.particles = [];
    this.floatingTexts = [];
    this.bannerMessage = null; // { text, type: 'info'|'hint'|'good', timer }
    this.victoryState = null; // null | { flagProgress, done }
  }

  setLanguage(lang) {
    this.lang = lang;
    this._syncHud();
  }

  startRun(topic, difficulty, lang) {
    this.lang = lang;
    this.level = buildWorldLevel(topic, difficulty);
    this.player = {
      x: 72,
      y: GROUND_Y - 32,
      w: 24,
      h: 32,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      hurtTimer: 0,
    };
    this.cameraX = 0;
    this.hearts = 3;
    this.coins = 0;
    this.score = 0;
    this.totalAttempts = 0;
    this.correctCount = 0;
    this.activeStationIndex = 0;
    this.particles = [];
    this.floatingTexts = [];
    this.bannerMessage = null;
    this.victoryState = null;
    this.paused = false;
    this.running = true;

    this._syncHud();
    this.lastTime = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Live difficulty switching while playing!
   */
  setDifficultyLive(newDifficulty) {
    if (!this.level || this.level.difficulty === newDifficulty) return;
    updateUnsolvedStationsDifficulty(this.level, newDifficulty);
    audio.playSwitch();
    const strings = t(this.lang);
    this._showBanner(strings.hud.difficultyChanged(strings.difficulty[newDifficulty]), 'info', 2.6);
    this._syncHud();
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
    // Pipes
    for (const p of this.level.pipes) {
      solids.push({ x: p.x, y: p.y, w: p.w, h: p.h, kind: 'pipe' });
    }
    // Decorative bricks
    for (const b of this.level.bricks) {
      solids.push({ x: b.x, y: b.y, w: b.w, h: b.h, kind: 'brick' });
    }
    // Question blocks
    for (const st of this.level.stations) {
      for (const blk of st.blocks) {
        solids.push({ x: blk.x, y: blk.y, w: blk.w, h: blk.h, kind: 'qblock', block: blk, station: st });
      }
      // Unsolved station gate barrier so kid solves station in order
      if (!st.solved) {
        solids.push({ x: st.gateX, y: 0, w: 12, h: GROUND_Y, kind: 'gate', station: st });
      }
    }
    return solids;
  }

  _update(dt) {
    const p = this.player;

    // Banner countdown
    if (this.bannerMessage) {
      this.bannerMessage.timer -= dt;
      if (this.bannerMessage.timer <= 0) {
        this.bannerMessage = null;
        if (this.callbacks.onBanner) this.callbacks.onBanner(null);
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

    // Update particles & floating texts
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

    // Victory flagpole sequence
    if (this.victoryState) {
      if (this.victoryState.flagProgress < 1) {
        this.victoryState.flagProgress = Math.min(1, this.victoryState.flagProgress + dt * 1.15);
        p.y = Math.min(GROUND_Y - p.h, p.y + 180 * dt);
      } else if (!this.victoryState.done) {
        this.victoryState.done = true;
        const accuracy = this.totalAttempts > 0
          ? Math.round((this.correctCount / this.totalAttempts) * 100)
          : 100;
        if (this.callbacks.onVictory) {
          this.callbacks.onVictory({
            score: this.score,
            coins: this.coins,
            accuracy,
            solved: this.correctCount,
            total: STATION_COUNT,
          });
        }
      }
      return;
    }

    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);

    // Horizontal movement
    if (this.keys.left && !this.keys.right) {
      p.vx = Math.max(-MAX_SPEED, p.vx - MOVE_ACCEL * dt);
      p.facing = -1;
    } else if (this.keys.right && !this.keys.left) {
      p.vx = Math.min(MAX_SPEED, p.vx + MOVE_ACCEL * dt);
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
    }

    // Variable jump cut when releasing jump early
    if (!this.keys.jump && p.vy < -240) {
      p.vy += GRAVITY * 1.4 * dt;
    }

    // Gravity
    p.vy = Math.min(820, p.vy + GRAVITY * dt);

    const solids = this._getSolidRects();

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

    if (p.y + p.h >= GROUND_Y) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    let bonkedQBlock = null;
    let bestBonkDist = Infinity;

    for (const s of solids) {
      if (s.kind === 'gate') continue;
      if (this._overlaps(p, s)) {
        if (p.vy > 0) {
          // Landed on top
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          // Head bonk from underneath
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

    if (bonkedQBlock) {
      this._handleQuestionBlockHit(bonkedQBlock.station, bonkedQBlock.block);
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

    // Check flagpole finish!
    if (p.x + p.w >= this.level.flagpoleX - 8 && this.activeStationIndex >= STATION_COUNT) {
      this.score += 500;
      audio.playVictory();
      this._spawnCoinSparkles(this.level.flagpoleX, GROUND_Y - 120, 26);
      this.victoryState = { flagProgress: 0, done: false };
      this._syncHud();
    }

    // Smooth horizontal camera follow
    const targetCam = Math.max(0, Math.min(this.level.worldWidth - CANVAS_W, p.x - CANVAS_W * 0.36));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 8);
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

      this._spawnCoinSparkles(block.x + TILE / 2, block.y - 6, 16);
      this.floatingTexts.push({ x: block.x + TILE / 2, y: block.y - 34, text: '+100', color: '#78ff98', life: 1.0 });

      // Advance active station to the next unsolved one
      const nextIdx = this.level.stations.findIndex((st) => !st.solved);
      this.activeStationIndex = nextIdx === -1 ? STATION_COUNT : nextIdx;

      if (this.activeStationIndex >= STATION_COUNT) {
        this._showBanner(strings.hud.reachFlag, 'good', 4.5);
      } else {
        this._showBanner(strings.hud.correctBurst, 'good', 2.0);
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
        // Kid-friendly checkpoint recovery!
        this.hearts = 3;
        this.player.x = Math.max(24, station.startX);
        this.player.y = GROUND_Y - this.player.h;
        this.player.vx = 0;
        this.player.vy = 0;
        audio.playCheckpoint();
        this._showBanner(`${strings.hud.checkpointReset}  •  ${hintText}`, 'hint', 5.0);
      } else {
        this._showBanner(`${strings.hud.wrongTryAgain}  💡 ${hintText}`, 'hint', 4.5);
      }
      this._syncHud();
    }
  }

  _spawnCoinSparkles(x, y, count = 12) {
    const palette = ['#fcd844', '#ffffff', '#78ff98', '#ff9838'];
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

  _render() {
    const ctx = this.ctx;
    const camX = Math.round(this.cameraX);

    drawSky(ctx, CANVAS_W, CANVAS_H, camX);

    ctx.save();
    ctx.translate(-camX, 0);

    // Bushes
    for (const bush of this.level.bushes) {
      if (bush.x + 120 < camX || bush.x - 40 > camX + CANVAS_W) continue;
      drawBush(ctx, bush.x, GROUND_Y, bush.puffs);
    }

    // Ground floor (only visible tiles)
    const startCol = Math.max(0, Math.floor(camX / TILE) - 1);
    const endCol = Math.ceil((camX + CANVAS_W) / TILE) + 1;
    for (let col = startCol; col <= endCol; col++) {
      const gx = col * TILE;
      drawGroundTile(ctx, gx, GROUND_Y, true);
      drawGroundTile(ctx, gx, GROUND_Y + TILE, false);
    }

    // Decorative bricks
    for (const b of this.level.bricks) {
      if (b.x + TILE < camX || b.x > camX + CANVAS_W) continue;
      drawBrick(ctx, b.x, b.y);
    }

    // Pipes
    for (const pipe of this.level.pipes) {
      if (pipe.x + 60 < camX || pipe.x - 10 > camX + CANVAS_W) continue;
      drawPipe(ctx, pipe.x, GROUND_Y, pipe.h);
    }

    // Floating coins
    for (const c of this.level.worldCoins) {
      if (c.collected) continue;
      if (c.x + 24 < camX || c.x - 24 > camX + CANVAS_W) continue;
      const bob = Math.round(Math.sin(this.animTime * 5 + c.x * 0.05) * 4);
      drawCoin(ctx, c.x, c.y + bob, 16);
    }

    // Math Stations (marker sign, ?-blocks, and gate if unsolved)
    for (const st of this.level.stations) {
      if (st.gateX + 60 < camX || st.startX - 80 > camX + CANVAS_W) continue;

      // Retro Station Milestone Signpost on the ground
      const signX = st.startX + 10;
      ctx.fillStyle = '#583010';
      ctx.fillRect(signX + 14, GROUND_Y - 34, 6, 34);
      ctx.fillStyle = '#141d42';
      ctx.fillRect(signX, GROUND_Y - 52, 34, 20);
      ctx.strokeStyle = st.solved ? '#78ff98' : '#fcd844';
      ctx.lineWidth = 2;
      ctx.strokeRect(signX + 1, GROUND_Y - 51, 32, 18);
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.solved ? '#78ff98' : '#fcd844';
      ctx.fillText(`${st.index + 1}/${STATION_COUNT}`, signX + 17, GROUND_Y - 42);

      // Question blocks
      for (const blk of st.blocks) {
        drawQuestionBlock(ctx, blk.x, Math.round(blk.y + blk.bumpY), this.animTime, blk.state, blk.choice);
      }

      // Glowing lock gate to the right until station is solved
      if (!st.solved) {
        const pulseAlpha = 0.45 + 0.25 * Math.sin(this.animTime * 5);
        ctx.fillStyle = `rgba(252, 216, 68, ${pulseAlpha.toFixed(2)})`;
        ctx.fillRect(st.gateX + 2, 140, 8, GROUND_Y - 140);
        ctx.fillStyle = '#141d42';
        ctx.fillRect(st.gateX - 4, GROUND_Y - 48, 20, 22);
        ctx.strokeStyle = '#fcd844';
        ctx.strokeRect(st.gateX - 4, GROUND_Y - 48, 20, 22);
        ctx.fillStyle = '#fcd844';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText('?', st.gateX + 6, GROUND_Y - 36);
      }
    }

    // Flagpole & Castle
    drawFlagpoleAndCastle(
      ctx,
      this.level.flagpoleX,
      GROUND_Y,
      this.victoryState ? this.victoryState.flagProgress : 0
    );

    // Hero
    const p = this.player;
    const heroState = !p.onGround ? 'jump' : Math.abs(p.vx) > 12 ? 'run' : 'idle';
    drawHero(ctx, p.x - 4, p.y, p.facing, heroState, this.animTime, p.hurtTimer > 0);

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
  }
}
