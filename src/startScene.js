/**
 * Animated 8-bit Start Screen scene for Super Mathe Bros v0.4.0.
 * Features Mario alongside an iconic Green Yoshi on the left grass stage,
 * eating randomized anti-Mario villains (strictly max 1 on screen at a time)
 * at CLOSE RANGE after they exit the right warp pipe or fall from the right sky.
 */
import { TILE, drawCloud, drawHill, drawBush, drawGroundTile, drawPipe } from './sprites.js';
import { getHeroSkinPalette, getYoshiPalette } from './storage.js';

const DESKTOP_W = 1088;
const DESKTOP_H = 660;
const PORTRAIT_W = 480;
const PORTRAIT_H = 196;

const VILLAIN_TYPES = [
  'goomba',
  'koopa_green',
  'koopa_red',
  'buzzy',
  'spiny',
  'shyguy',
  'boo',
];

function drawPixelSprite(ctx, x, y, rows, palette, scale = 3, flipX = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flipX) {
    const width = rows[0].length * scale;
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  for (let sy = 0; sy < rows.length; sy++) {
    const row = rows[sy];
    for (let sx = 0; sx < row.length; sx++) {
      const ch = row[sx];
      if (ch !== '.' && palette[ch]) {
        ctx.fillStyle = palette[ch];
        ctx.fillRect(sx * scale, sy * scale, scale, scale);
      }
    }
  }
  ctx.restore();
}

// Classic Mario standing beside Yoshi (watches & cheers when Yoshi gulps!)
const MARIO_PALETTE = {
  R: '#e02818',
  H: '#783c10',
  S: '#fcb878',
  B: '#2860d8',
  Y: '#fcd844',
};

const MARIO_STAND = [
  '....RRRRRR......',
  '...RRRRRRRRR....',
  '...HHHSSSH......',
  '..HSHSSSHSS.....',
  '..HSHHSSSHSS....',
  '..HHSSSSHHHH....',
  '....SSSSSSS.....',
  '...RRBRRRR......',
  '..RRRBRRBRRR....',
  '..RRRBBBBBBB....',
  '..SSBYBBYBSS....',
  '..SSBBBBBBSS....',
  '...BBBBBBBB.....',
  '...BBB..BBB.....',
  '..HHH....HHH....',
  '.HHHH....HHHH...',
];

const MARIO_CHEER = [
  '.SS........SS...',
  '.SS.RRRRRR.SS...',
  '..RRRRRRRRRR....',
  '...HHHSSSH......',
  '..HSHSSSHSS.....',
  '..HSHHSSSHSS....',
  '..HHSSSSHHHH....',
  '....SSSSSSS.....',
  '..RRRRBRRRR.....',
  '...RRBBBBBB.....',
  '....BYBBYB......',
  '...BBBBBBBB.....',
  '...BBB..BBB.....',
  '..HHH....HHH....',
  '.HHHH....HHHH...',
  '................',
];

// Iconic 24x22 Pixel-Art Green Yoshi:
// Big round green snout, tall white eyes, 3 red/orange crests, white cheek & belly,
// red saddle shell with white trim, pointed green tail, orange boots!
const YOSHI_PALETTE = {
  K: '#141420', // Crisp dark outline
  G: '#32c838', // Signature Yoshi bright green
  H: '#78f068', // Highlight green on snout & brow
  D: '#1a8824', // Shaded green
  W: '#fcfcfc', // White eyes, cheek, belly & saddle rim
  C: '#dce8dc', // Soft cheek/belly shade
  R: '#e42820', // Red spikes & red saddle
  O: '#f88c1c', // Orange boots & spike highlights
  Y: '#fcd844', // Boot highlight / sole
  P: '#f46890', // Inside mouth pink
};

const YOSHI_IDLE = [
  '........KKKK............',
  '.......KWWWWKK..........',
  '......KWWKWKWWK.........',
  '.....KKWWKWKWWKKK.......',
  '....KRRKWWWWWWGGGGK.....',
  '...KRRKGGWWWWGGHHGGK....',
  '....KKGGGGGGGGGHHHGGK...',
  '...KRRKGGGGGGGGGGGGGGK..',
  '....KKGGGWWWWWWWWGGGGK..',
  '...KRRKGGWWWWWWWWWWKK...',
  '....KKKGGWWWWWWWWWCK....',
  '....KWWKGGWWWWWWWK......',
  '...KRRRRKGGGGWWWK.......',
  '..KRRRRRKGGGGWWWK.......',
  '..KWWWWWGGGGGGWWK.......',
  '.KGGGGGGGGGGGGWWK.......',
  'KGGGGGDDGGGGGGWWK.......',
  '.KKKKDDDGGGGGGCK........',
  '.....KKDDDDGGKK.........',
  '......KOOOKKOOOK........',
  '.....KOOOOKKOOOOK.......',
  '.....KKKKK..KKKKK.......',
];

const YOSHI_OPEN = [
  '........KKKK............',
  '.......KWWWWKK..........',
  '......KWWKWKWWK.........',
  '.....KKWWKWKWWKKK.......',
  '....KRRKWWWWWWGGGGK.....',
  '...KRRKGGWWWWGGHHGGK....',
  '....KKGGGGGGGGGHHHGGK...',
  '...KRRKGGGGGGGGGGGGGGK..',
  '....KKGGGWWWWGGGGGGKK...',
  '...KRRKGGWWPPPPPPPK.....',
  '....KKKGGWWPPPPK........',
  '....KWWKGGWWWWWWWWK.....',
  '...KRRRRKGGGGWWWWWK.....',
  '..KRRRRRKGGGGWWKKK......',
  '..KWWWWWGGGGGGWWK.......',
  '.KGGGGGGGGGGGGWWK.......',
  'KGGGGGDDGGGGGGWWK.......',
  '.KKKKDDDGGGGGGCK........',
  '.....KKDDDDGGKK.........',
  '......KOOOKKOOOK........',
  '.....KOOOOKKOOOOK.......',
  '.....KKKKK..KKKKK.......',
];

const YOSHI_GULP = [
  '........KKKK............',
  '.......KWWWWKK..........',
  '......KWWKKKWWK.........',
  '.....KKWKWKWKWKKK.......',
  '....KRRKWWWWWWGGGGK.....',
  '...KRRKGGWWWWGGHHGGK....',
  '....KKGGGGGGGGGHHHGGK...',
  '...KRRKGGGGGGGGGGGGGGK..',
  '....KKGGGWWWWWWWWWGGGK..',
  '...KRRKGGWWWWWWWWWWWK...',
  '....KKKGGWWWWWWWWWWCK...',
  '....KWWKGGWWWWWWWWCK....',
  '...KRRRRKGGGGWWWWWK.....',
  '..KRRRRRKGGGGWWWWK......',
  '..KWWWWWGGGGGGWWK.......',
  '.KGGGGGGGGGGGGWWK.......',
  'KGGGGGDDGGGGGGWWK.......',
  '.KKKKDDDGGGGGGCK........',
  '.....KKDDDDGGKK.........',
  '......KOOOKKOOOK........',
  '.....KOOOOKKOOOOK.......',
  '.....KKKKK..KKKKK.......',
];

const VILLAIN_SPRITES = {
  goomba: {
    palette: { B: '#a45418', L: '#e8bc84', K: '#141420', W: '#fcfcfc' },
    frames: [
      [
        '....BBBBBB......',
        '...BBBBBBBB.....',
        '..BBBBBBBBBB....',
        '.BBKBBBBBBKBB...',
        '.BBKWBBBBWKBB...',
        'BBBWWBBBBWWBBB..',
        'BBBBBBBBBBBBBB..',
        '.BBBBLLLLBBBB...',
        '...LLLLLLLL.....',
        '...LLLLLLLL.....',
        '..KKKK...KKK....',
        '.KKKKK....KKK...',
      ],
      [
        '....BBBBBB......',
        '...BBBBBBBB.....',
        '..BBBBBBBBBB....',
        '.BBKBBBBBBKBB...',
        '.BBKWBBBBWKBB...',
        'BBBWWBBBBWWBBB..',
        'BBBBBBBBBBBBBB..',
        '.BBBBLLLLBBBB...',
        '...LLLLLLLL.....',
        '...LLLLLLLL.....',
        '...KKK...KKKK...',
        '..KKK....KKKKK..',
      ],
    ],
  },
  koopa_green: {
    palette: { Y: '#fcd844', W: '#fcfcfc', K: '#141420', S: '#20b430', H: '#78e880', O: '#f88c1c' },
    frames: [
      [
        '..YYYY..........',
        '.YWKYYY.........',
        '.YYYYYY..SSSS...',
        '..YYYY..SSHHSS..',
        '...YYY.SSWWWWSS.',
        '....YY.SSWWWWSS.',
        '....YY.SSSSSSSS.',
        '....YYYYSSSSSS..',
        '.....YYYYYYYY...',
        '...OO.....OO....',
        '..OOO....OOO....',
      ],
      [
        '..YYYY..........',
        '.YWKYYY.........',
        '.YYYYYY..SSSS...',
        '..YYYY..SSHHSS..',
        '...YYY.SSWWWWSS.',
        '....YY.SSWWWWSS.',
        '....YY.SSSSSSSS.',
        '....YYYYSSSSSS..',
        '.....YYYYYYYY...',
        '.....OO..OO.....',
        '....OOO..OOO....',
      ],
    ],
  },
  koopa_red: {
    palette: { Y: '#fcd844', W: '#fcfcfc', K: '#141420', S: '#e03024', H: '#ff8878', O: '#f88c1c' },
    frames: [
      [
        '..YYYY..........',
        '.YWKYYY.........',
        '.YYYYYY..SSSS...',
        '..YYYY..SSHHSS..',
        '...YYY.SSWWWWSS.',
        '....YY.SSWWWWSS.',
        '....YY.SSSSSSSS.',
        '....YYYYSSSSSS..',
        '.....YYYYYYYY...',
        '...OO.....OO....',
        '..OOO....OOO....',
      ],
      [
        '..YYYY..........',
        '.YWKYYY.........',
        '.YYYYYY..SSSS...',
        '..YYYY..SSHHSS..',
        '...YYY.SSWWWWSS.',
        '....YY.SSWWWWSS.',
        '....YY.SSSSSSSS.',
        '....YYYYSSSSSS..',
        '.....YYYYYYYY...',
        '.....OO..OO.....',
        '....OOO..OOO....',
      ],
    ],
  },
  buzzy: {
    palette: { B: '#244498', W: '#68a0fc', Y: '#fcd844', K: '#141420' },
    frames: [
      [
        '....BBBBBB......',
        '..BBWWWWWWBB....',
        '.BBWBBBBBBWBB...',
        'BBBBBBBBBBBBBB..',
        'BBBBBBBBBBBBBB..',
        'BBBBBBBBBBBBBB..',
        '.YYYYKYYKYYYY...',
        '..YYYYYYYYYY....',
        '..KKK....KKK....',
      ],
      [
        '....BBBBBB......',
        '..BBWWWWWWBB....',
        '.BBWBBBBBBWBB...',
        'BBBBBBBBBBBBBB..',
        'BBBBBBBBBBBBBB..',
        'BBBBBBBBBBBBBB..',
        '.YYYYKYYKYYYY...',
        '..YYYYYYYYYY....',
        '...KKK..KKK.....',
      ],
    ],
  },
  spiny: {
    palette: { W: '#fcfcfc', R: '#e02820', Y: '#fcd844', K: '#141420' },
    frames: [
      [
        '..W...WW...W....',
        '..WR.WRRW.RW....',
        '.RRRRRRRRRRRR...',
        'WRRRRRRRRRRRRW..',
        '.RRRRRRRRRRRR...',
        '..YYKYYYYKYY....',
        '..YYYYYYYYYY....',
        '..KKK....KKK....',
      ],
      [
        '..W...WW...W....',
        '..WR.WRRW.RW....',
        '.RRRRRRRRRRRR...',
        'WRRRRRRRRRRRRW..',
        '.RRRRRRRRRRRR...',
        '..YYKYYYYKYY....',
        '..YYYYYYYYYY....',
        '...KKK..KKK.....',
      ],
    ],
  },
  shyguy: {
    palette: { R: '#dc2820', W: '#fcfcfc', K: '#141420', B: '#2860d8' },
    frames: [
      [
        '....RRRRRR......',
        '...RRRRRRRR.....',
        '..RRWWWWWWWR....',
        '..RRWKWWKWWR....',
        '..RRWWKKWWWR....',
        '..RRWWWWWWWR....',
        '..RRRRRRRRRR....',
        '..RRRRBBRRRR....',
        '...RRRRRRRR.....',
        '..BBB....BBB....',
      ],
      [
        '....RRRRRR......',
        '...RRRRRRRR.....',
        '..RRWWWWWWWR....',
        '..RRWKWWKWWR....',
        '..RRWWKKWWWR....',
        '..RRWWWWWWWR....',
        '..RRRRRRRRRR....',
        '..RRRRBBRRRR....',
        '...RRRRRRRR.....',
        '....BBB.BBB.....',
      ],
    ],
  },
  boo: {
    palette: { W: '#fcfcfc', S: '#d4e2f8', K: '#141420', R: '#e03048' },
    frames: [
      [
        '....WWWWWW......',
        '..WWWWWWWWWW....',
        '.WWWWWWWWWWWW...',
        '.WWKWWWWWKWWW...',
        'WWWKWWWWWKWWWW..',
        'WWWWWWWWWWWWWW..',
        'WWWWWRRRRWWWWW..',
        'WWWWWRWWWRWWWW..',
        '.SWWWWWWWWWWS...',
        '..SSWWWWWWSS....',
        '....SSSSSS......',
      ],
      [
        '....WWWWWW......',
        '..WWWWWWWWWW....',
        '.WWWWWWWWWWWW...',
        '.WWKWWWWWKWWW...',
        'WWWKWWWWWKWWWW..',
        'WWWWWWWWWWWWWW..',
        'WWWWWWRRWWWWWW..',
        'WWWWWRRRRWWWWW..',
        '.SWWWWWWWWWWS...',
        '..SSWWWWWWSS....',
        '....SSSSSS......',
      ],
    ],
  },
};

export class StartScreenScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.lang = 'de';
    this.running = false;
    this.rafId = null;
    this.lastTs = 0;
    this.animTime = 0;

    // Responsive layout metrics (no stretching on portrait phones!)
    this.compact = false;
    this.sceneW = DESKTOP_W;
    this.sceneH = DESKTOP_H;
    this.groundY = DESKTOP_H - TILE * 2;
    this.pipeX = DESKTOP_W - 118;
    this.pipeH = 74;
    this.spriteScale = 3;
    this.marioX = 46;
    this.marioY = this.groundY - 16 * 3;
    this.yoshiX = 114;
    this.yoshiY = this.groundY - 22 * 3;

    // Strictly at most 1 villain on screen at a time!
    this.enemy = null;
    this.lastVillainType = '';
    this.spawnTimer = 1.0;

    // Close-range Yoshi eat state!
    this.yoshi = {
      state: 'idle', // 'idle' | 'extend' | 'retract' | 'gulp'
      tongueLen: 0,
      closeRange: 64,
      gulpTimer: 0,
      hopOffset: 0,
    };

    this.clouds = [
      { x: 44, y: 42, puffs: 3, speed: 12 },
      { x: 370, y: 26, puffs: 2, speed: 9 },
      { x: 740, y: 48, puffs: 3, speed: 14 },
      { x: 960, y: 84, puffs: 2, speed: 10 },
    ];

    this.sparkles = [];
    this.popText = null;
    this._syncLayout();
    window.addEventListener('resize', () => this._syncLayout());
  }

  _syncLayout() {
    const isPortraitPhone = window.innerWidth <= 900 && window.innerHeight > window.innerWidth;
    if (isPortraitPhone === this.compact && this.canvas.width === (isPortraitPhone ? PORTRAIT_W : DESKTOP_W)) {
      return;
    }
    this.compact = isPortraitPhone;
    if (isPortraitPhone) {
      this.sceneW = PORTRAIT_W;
      this.sceneH = PORTRAIT_H;
      this.canvas.width = PORTRAIT_W;
      this.canvas.height = PORTRAIT_H;
      this.groundY = PORTRAIT_H - 42;
      this.pipeX = PORTRAIT_W - 76;
      this.pipeH = 58;
      this.spriteScale = 2;
      this.marioX = 20;
      this.marioY = this.groundY - 16 * 2;
      this.yoshiX = 64;
      this.yoshiY = this.groundY - 22 * 2;
      this.yoshi.closeRange = 46;
      this.clouds = [
        { x: 24, y: 16, puffs: 2, speed: 10 },
        { x: 220, y: 12, puffs: 2, speed: 8 },
        { x: 380, y: 24, puffs: 2, speed: 11 },
      ];
    } else {
      this.sceneW = DESKTOP_W;
      this.sceneH = DESKTOP_H;
      this.canvas.width = DESKTOP_W;
      this.canvas.height = DESKTOP_H;
      this.groundY = DESKTOP_H - TILE * 2;
      this.pipeX = DESKTOP_W - 118;
      this.pipeH = 74;
      this.spriteScale = 3;
      this.marioX = 46;
      this.marioY = this.groundY - 16 * 3;
      this.yoshiX = 114;
      this.yoshiY = this.groundY - 22 * 3;
      this.yoshi.closeRange = 64;
      this.clouds = [
        { x: 44, y: 42, puffs: 3, speed: 12 },
        { x: 370, y: 26, puffs: 2, speed: 9 },
        { x: 740, y: 48, puffs: 3, speed: 14 },
        { x: 960, y: 84, puffs: 2, speed: 10 },
      ];
    }
    this.ctx.imageSmoothingEnabled = false;
    this.enemy = null;
    this.yoshi.state = 'idle';
    this.yoshi.tongueLen = 0;
    this.yoshi.hopOffset = 0;
    this.spawnTimer = 0.9;
  }

  setLanguage(lang) {
    this.lang = lang;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _pickRandomVillainType() {
    const pool = VILLAIN_TYPES.filter((v) => v !== this.lastVillainType);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    this.lastVillainType = chosen;
    return chosen;
  }

  _spawnRandomVillain() {
    const type = this._pickRandomVillainType();
    const spec = VILLAIN_SPRITES[type];
    const sc = this.spriteScale;
    const h = spec.frames[0].length * sc;
    const w = spec.frames[0][0].length * sc;
    const entryMode = Math.random() < 0.55 ? 'pipe' : 'fall';
    const spdScale = this.compact ? 0.72 : 1;

    if (entryMode === 'pipe') {
      this.enemy = {
        type,
        w,
        h,
        phase: 'pipe_rise',
        x: this.pipeX + 24 - w / 2,
        y: this.groundY - this.pipeH + 6,
        targetPipeTopY: this.groundY - this.pipeH - h,
        vx: 0,
        vy: 0,
        speed: (type === 'boo' ? 112 : (96 + Math.random() * 26)) * spdScale,
        floatSeed: Math.random() * 6,
      };
    } else {
      const dropX = this.sceneW - (this.compact ? 140 : 230) + Math.random() * (this.compact ? 60 : 110);
      this.enemy = {
        type,
        w,
        h,
        phase: 'fall',
        x: dropX,
        y: -h - 10,
        vx: -24 * spdScale,
        vy: 0,
        bounces: 0,
        speed: (type === 'boo' ? 112 : (96 + Math.random() * 26)) * spdScale,
        floatSeed: Math.random() * 6,
      };
    }
  }

  _spawnYoshiSparkles(x, y) {
    const colors = ['#fcd844', '#ffffff', '#80f060', '#f86c98'];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
      const spd = 65 + Math.random() * 85;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 50,
        size: 4 + Math.floor(Math.random() * 3),
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  _loop(ts) {
    if (!this.running) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.animTime += dt;
    this._update(dt);
    this._render();
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }

  _update(dt) {
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > this.sceneW + 40) cl.x = -120;
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 260 * dt;
      sp.life -= dt;
      if (sp.life <= 0) this.sparkles.splice(i, 1);
    }
    if (this.popText) {
      this.popText.y -= 28 * dt;
      this.popText.life -= dt;
      if (this.popText.life <= 0) this.popText = null;
    }

    // Spawn timer (strictly max 1 villain on screen at a time!)
    if (!this.enemy && this.yoshi.state === 'idle') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnRandomVillain();
      }
    }

    const sc = this.spriteScale;
    const mouthX = this.yoshiX + 18 * sc;
    const mouthY = this.yoshiY + 10 * sc;
    const e = this.enemy;

    if (e) {
      const floorY = e.type === 'boo' ? this.groundY - e.h - 10 : this.groundY - e.h;

      if (e.phase === 'pipe_rise') {
        e.y -= 64 * dt;
        if (e.y <= e.targetPipeTopY) {
          e.y = e.targetPipeTopY;
          e.phase = 'pipe_hop';
          e.vx = this.compact ? -88 : -128;
          e.vy = -195;
        }
      } else if (e.phase === 'pipe_hop') {
        e.x += e.vx * dt;
        e.vy += 860 * dt;
        e.y += e.vy * dt;
        if (e.y >= floorY) {
          e.y = floorY;
          e.vy = 0;
          e.phase = 'walk';
        }
      } else if (e.phase === 'fall') {
        e.x += e.vx * dt;
        if (e.type === 'boo') {
          e.y += 170 * dt;
          if (e.y >= floorY) {
            e.y = floorY;
            e.phase = 'walk';
          }
        } else {
          e.vy += 760 * dt;
          e.y += e.vy * dt;
          if (e.y >= floorY) {
            e.y = floorY;
            if (e.bounces < 1) {
              e.bounces += 1;
              e.vy = -165;
            } else {
              e.vy = 0;
              e.phase = 'walk';
            }
          }
        }
      } else if (e.phase === 'walk') {
        e.x -= e.speed * dt;
        if (e.type === 'boo') {
          e.y = floorY + Math.sin(this.animTime * 4.5 + e.floatSeed) * 6;
        }
        // Close-range eat trigger ONLY!
        if (this.yoshi.state === 'idle' && e.x <= mouthX + this.yoshi.closeRange && e.x > mouthX - 4) {
          this.yoshi.state = 'extend';
          this.yoshi.tongueLen = 6;
        }
      }
    }

    const y = this.yoshi;
    if (y.state === 'extend') {
      y.tongueLen += 420 * dt;
      if (this.enemy && mouthX + y.tongueLen >= this.enemy.x + 8) {
        y.tongueLen = Math.max(8, this.enemy.x + 8 - mouthX);
        this.enemy.phase = 'caught';
        y.state = 'retract';
      } else if (!this.enemy || y.tongueLen >= y.closeRange + 16) {
        y.state = 'retract';
      }
    } else if (y.state === 'retract') {
      y.tongueLen -= 480 * dt;
      if (this.enemy && this.enemy.phase === 'caught') {
        this.enemy.x = mouthX + y.tongueLen - 6;
        this.enemy.y = mouthY - this.enemy.h * 0.45;
      }
      if (y.tongueLen <= 0) {
        y.tongueLen = 0;
        this.enemy = null;
        y.state = 'gulp';
        y.gulpTimer = 0.68;
        this._spawnYoshiSparkles(mouthX + 6, mouthY - 8);
        this.popText = {
          x: this.yoshiX + 14 * sc,
          y: this.yoshiY - 8,
          text: this.lang === 'de' ? 'MAMPF!' : 'NOM!',
          life: 0.85,
        };
      }
    } else if (y.state === 'gulp') {
      y.gulpTimer -= dt;
      const p = 1 - Math.max(0, y.gulpTimer) / 0.68;
      y.hopOffset = Math.sin(p * Math.PI) * (this.compact ? 10 : 14);
      if (y.gulpTimer <= 0) {
        y.hopOffset = 0;
        y.state = 'idle';
        this.spawnTimer = 1.8 + Math.random() * 2.7;
      }
    }
  }

  _render() {
    const ctx = this.ctx;
    const W = this.sceneW;
    const H = this.sceneH;
    const GY = this.groundY;
    const sc = this.spriteScale;
    ctx.clearRect(0, 0, W, H);

    // Classic NES Blue Sky
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, this.compact ? '#639dff' : '#4e8df7');
    grad.addColorStop(1, '#70a8ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    for (const cl of this.clouds) {
      drawCloud(ctx, Math.round(cl.x), Math.round(cl.y), cl.puffs);
    }

    if (this.compact) {
      drawHill(ctx, 6, GY, 110, 52);
      drawHill(ctx, 250, GY, 90, 42);
      drawBush(ctx, 160, GY, 2);
    } else {
      drawHill(ctx, 18, GY, 170, 82);
      drawHill(ctx, 590, GY, 130, 60);
      drawBush(ctx, 310, GY, 3);
      drawBush(ctx, 760, GY, 2);
    }

    if (this.enemy && this.enemy.phase === 'pipe_rise') {
      this._drawEnemy(ctx, this.enemy);
    }

    drawPipe(ctx, this.pipeX, GY, this.pipeH, 'overworld');

    for (let gx = 0; gx < W + TILE; gx += TILE) {
      drawGroundTile(ctx, gx, GY, true, 'overworld');
      drawGroundTile(ctx, gx, GY + TILE, false, 'overworld');
    }

    const marioCheer = this.yoshi.state === 'gulp';
    const marioHop = marioCheer ? Math.round(this.yoshi.hopOffset * 0.7) : 0;
    drawPixelSprite(
      ctx,
      this.marioX,
      this.marioY - marioHop,
      marioCheer ? MARIO_CHEER : MARIO_STAND,
      getHeroSkinPalette(),
      sc,
      false
    );

    const y = this.yoshi;
    const mouthX = this.yoshiX + 17 * sc;
    const mouthY = this.yoshiY + 9.5 * sc - Math.round(y.hopOffset);
    if (y.tongueLen > 0) {
      ctx.fillStyle = '#141420';
      ctx.fillRect(mouthX, mouthY - 2, Math.round(y.tongueLen) + 6, 10);
      ctx.fillStyle = '#f86c98';
      ctx.fillRect(mouthX, mouthY, Math.round(y.tongueLen) + 4, 6);
      ctx.fillStyle = '#ffb8d0';
      ctx.fillRect(mouthX, mouthY, Math.round(y.tongueLen) + 2, 2);
    }

    const idleBob = y.state === 'idle' ? Math.round(Math.sin(this.animTime * 4) * 1.5) : 0;
    const yoshiFrame = y.state === 'extend' || y.state === 'retract'
      ? YOSHI_OPEN
      : y.state === 'gulp'
        ? YOSHI_GULP
        : YOSHI_IDLE;
    drawPixelSprite(
      ctx,
      this.yoshiX,
      this.yoshiY - Math.round(y.hopOffset) + idleBob,
      yoshiFrame,
      getYoshiPalette(),
      sc,
      false
    );

    if (this.enemy && this.enemy.phase !== 'pipe_rise') {
      this._drawEnemy(ctx, this.enemy);
    }

    for (const sp of this.sparkles) {
      ctx.fillStyle = sp.color;
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
    }

    if (this.popText) {
      ctx.font = `bold ${this.compact ? 14 : 18}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141420';
      ctx.fillText(this.popText.text, Math.round(this.popText.x) + 2, Math.round(this.popText.y) + 2);
      ctx.fillStyle = '#fcd844';
      ctx.fillText(this.popText.text, Math.round(this.popText.x), Math.round(this.popText.y));
    }
  }

  _drawEnemy(ctx, enemy) {
    const spec = VILLAIN_SPRITES[enemy.type];
    const frameIdx = Math.floor(this.animTime * 7) % spec.frames.length;
    drawPixelSprite(ctx, enemy.x, enemy.y, spec.frames[frameIdx], spec.palette, this.spriteScale, false);
  }
}
