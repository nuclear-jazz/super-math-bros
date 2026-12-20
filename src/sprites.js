/**
 * Crisp 8-bit NES-inspired pixel-art Canvas renderer for Super Mathe Bros.
 * Works on a 32px tile grid for crisp retro charm and high readability.
 */

export const TILE = 32;

const COLORS = {
  skyTop: '#4e8df7',
  skyBottom: '#6ca4ff',
  cloud: '#fcfcfc',
  cloudShade: '#b8e4fc',
  hill: '#00a828',
  hillDark: '#00741c',
  bush: '#38c028',
  bushHi: '#80e858',
  grassTop: '#38c828',
  grassEdge: '#007c18',
  ground: '#c85018',
  groundHi: '#f4a878',
  groundDark: '#742400',
  brick: '#c84c0c',
  brickHi: '#fcbcb0',
  brickMortar: '#181418',
  qBlock: '#f8a828',
  qBlockHi: '#fce078',
  qBlockShade: '#b44808',
  qBlockSolved: '#28a848',
  qBlockSolvedHi: '#78e890',
  qBlockWrong: '#886858',
  pipeMid: '#00a800',
  pipeHi: '#80d820',
  pipeDark: '#005800',
  gold: '#fcd844',
  goldDark: '#c88410',
  black: '#141420',
  white: '#fcfcfc',
};

export function drawSky(ctx, width, height, cameraX) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Parallax clouds
  const cloudSpacing = 280;
  const startCloud = Math.floor((cameraX * 0.35) / cloudSpacing) - 1;
  for (let i = startCloud; i < startCloud + 6; i++) {
    const cx = Math.floor(i * cloudSpacing - cameraX * 0.35 + ((i * 73) % 60));
    const cy = 56 + (Math.abs(i * 41) % 72);
    drawCloud(ctx, cx, cy, (Math.abs(i) % 2) + 2);
  }

  // Parallax hills
  const hillSpacing = 360;
  const groundY = height - TILE * 2;
  const startHill = Math.floor((cameraX * 0.55) / hillSpacing) - 1;
  for (let i = startHill; i < startHill + 5; i++) {
    const hx = Math.floor(i * hillSpacing - cameraX * 0.55);
    const hw = i % 2 === 0 ? 150 : 108;
    const hh = i % 2 === 0 ? 74 : 50;
    drawHill(ctx, hx, groundY, hw, hh);
  }
}

export function drawCloud(ctx, x, y, puffs = 3) {
  const w = puffs * 24;
  ctx.fillStyle = COLORS.cloud;
  ctx.fillRect(x + 8, y + 8, w - 16, 20);
  ctx.fillRect(x, y + 14, w, 14);
  for (let i = 0; i < puffs; i++) {
    ctx.fillRect(x + 10 + i * 22, y + 2, 16, 10);
  }
  ctx.fillStyle = COLORS.cloudShade;
  ctx.fillRect(x + 4, y + 26, w - 8, 4);
}

export function drawHill(ctx, x, yBase, w, h) {
  ctx.fillStyle = COLORS.hill;
  for (let row = 0; row < h; row += 4) {
    const inset = Math.floor((row / h) * (w / 2));
    ctx.fillRect(x + inset, yBase - row - 4, w - inset * 2, 4);
  }
  ctx.fillStyle = COLORS.hillDark;
  ctx.fillRect(x + Math.floor(w * 0.45), yBase - Math.floor(h * 0.55), 8, 10);
  ctx.fillRect(x + Math.floor(w * 0.58), yBase - Math.floor(h * 0.35), 8, 10);
}

export function drawBush(ctx, x, yBase, puffs = 2) {
  const w = puffs * 28;
  ctx.fillStyle = COLORS.bush;
  ctx.fillRect(x + 4, yBase - 16, w - 8, 16);
  ctx.fillRect(x, yBase - 10, w, 10);
  for (let i = 0; i < puffs; i++) {
    ctx.fillRect(x + 8 + i * 24, yBase - 22, 16, 8);
    ctx.fillStyle = COLORS.bushHi;
    ctx.fillRect(x + 10 + i * 24, yBase - 20, 8, 4);
    ctx.fillStyle = COLORS.bush;
  }
}

export function drawGroundTile(ctx, x, y, isTopRow = true) {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = COLORS.groundHi;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillRect(x, y, 2, TILE);
  ctx.fillStyle = COLORS.groundDark;
  ctx.fillRect(x, y + TILE - 2, TILE, 2);
  ctx.fillRect(x + TILE - 2, y, 2, TILE);
  // Retro cracked stone pattern
  ctx.fillStyle = COLORS.brickMortar;
  ctx.fillRect(x + 10, y + 2, 2, 16);
  ctx.fillRect(x + 2, y + 16, TILE - 4, 2);
  ctx.fillRect(x + 20, y + 18, 2, 12);

  if (isTopRow) {
    ctx.fillStyle = COLORS.grassTop;
    ctx.fillRect(x, y, TILE, 6);
    ctx.fillStyle = COLORS.grassEdge;
    ctx.fillRect(x, y + 6, TILE, 2);
  }
}

export function drawBrick(ctx, x, y) {
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = COLORS.brickHi;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillStyle = COLORS.brickMortar;
  for (let r = 8; r <= TILE; r += 8) {
    ctx.fillRect(x, y + r - 2, TILE, 2);
  }
  ctx.fillRect(x + 14, y, 2, 8);
  ctx.fillRect(x + 6, y + 8, 2, 8);
  ctx.fillRect(x + 22, y + 8, 2, 8);
  ctx.fillRect(x + 14, y + 16, 2, 8);
  ctx.fillRect(x + 6, y + 24, 2, 8);
  ctx.fillRect(x + 22, y + 24, 2, 8);
}

export function drawQuestionBlock(ctx, x, y, animTime, state = 'idle', label = '') {
  const pulse = Math.sin(animTime * 6) > 0;
  let fill = pulse ? '#fcb838' : COLORS.qBlock;
  let hi = COLORS.qBlockHi;
  let shade = COLORS.qBlockShade;
  let symbol = '?';

  if (state === 'correct') {
    fill = COLORS.qBlockSolved;
    hi = COLORS.qBlockSolvedHi;
    shade = '#146828';
    symbol = '✓';
  } else if (state === 'wrong') {
    fill = COLORS.qBlockWrong;
    hi = '#aa8878';
    shade = '#503830';
    symbol = '×';
  } else if (state === 'dimmed') {
    fill = '#9a7848';
    hi = '#b89868';
    shade = '#584428';
    symbol = '•';
  }

  // Outer border
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = hi;
  ctx.fillRect(x + 2, y + 2, TILE - 4, 3);
  ctx.fillRect(x + 2, y + 2, 3, TILE - 4);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 2, y + TILE - 5, TILE - 4, 3);
  ctx.fillRect(x + TILE - 5, y + 2, 3, TILE - 4);

  // Corner rivets
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x + 5, y + 5, 2, 2);
  ctx.fillRect(x + TILE - 7, y + 5, 2, 2);
  ctx.fillRect(x + 5, y + TILE - 7, 2, 2);
  ctx.fillRect(x + TILE - 7, y + TILE - 7, 2, 2);

  // Symbol
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.black;
  ctx.fillText(symbol, x + TILE / 2 + 1, y + TILE / 2 + 2);
  ctx.fillStyle = COLORS.white;
  ctx.fillText(symbol, x + TILE / 2, y + TILE / 2 + 1);

  // Floating Answer Plaque above block
  if (label) {
    ctx.font = 'bold 13px "Courier New", monospace';
    const textW = Math.max(54, Math.ceil(ctx.measureText(label).width) + 14);
    const bx = Math.round(x + TILE / 2 - textW / 2);
    const by = Math.round(y - 28);
    const bh = 22;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(bx + 2, by + 2, textW, bh);

    // Border & background
    const borderC = state === 'correct' ? '#78ff98' : state === 'wrong' ? '#ff7878' : COLORS.gold;
    const bgC = state === 'correct' ? '#167830' : state === 'wrong' ? '#7a2020' : '#141d42';
    ctx.fillStyle = borderC;
    ctx.fillRect(bx, by, textW, bh);
    ctx.fillStyle = bgC;
    ctx.fillRect(bx + 2, by + 2, textW - 4, bh - 4);

    // Tiny pointer triangle
    ctx.fillStyle = borderC;
    ctx.fillRect(x + TILE / 2 - 3, by + bh, 6, 3);

    // Label text
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + TILE / 2, by + bh / 2 + 1);
  }
}

export function drawPipe(ctx, x, yBase, height = 64) {
  const y = yBase - height;
  const w = 48;
  // Top rim
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 4, y, w + 8, 18);
  ctx.fillStyle = COLORS.pipeMid;
  ctx.fillRect(x - 2, y + 2, w + 4, 14);
  ctx.fillStyle = COLORS.pipeHi;
  ctx.fillRect(x + 2, y + 2, 8, 14);
  ctx.fillRect(x + 14, y + 2, 3, 14);
  ctx.fillStyle = COLORS.pipeDark;
  ctx.fillRect(x + w - 12, y + 2, 12, 14);

  // Body
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y + 18, w, height - 18);
  ctx.fillStyle = COLORS.pipeMid;
  ctx.fillRect(x + 2, y + 18, w - 4, height - 18);
  ctx.fillStyle = COLORS.pipeHi;
  ctx.fillRect(x + 6, y + 18, 8, height - 18);
  ctx.fillRect(x + 18, y + 18, 2, height - 18);
  ctx.fillStyle = COLORS.pipeDark;
  ctx.fillRect(x + w - 12, y + 18, 10, height - 18);
}

export function drawFlagpoleAndCastle(ctx, x, yBase, flagProgress = 0) {
  // Base pedestal
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 10, yBase - 16, 20, 16);
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(x - 8, yBase - 14, 16, 12);

  // Pole
  const poleH = 210;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 3, yBase - poleH - 16, 6, poleH);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(x - 1, yBase - poleH - 16, 2, poleH);

  // Top gold orb
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 7, yBase - poleH - 28, 14, 14);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 5, yBase - poleH - 26, 10, 10);

  // Flag
  const flagY = Math.round(yBase - poleH - 10 + flagProgress * 150);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 36, flagY, 34, 24);
  ctx.fillStyle = '#20b848';
  ctx.fillRect(x - 34, flagY + 2, 30, 20);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 24, flagY + 7, 10, 10);

  // Brick Castle
  const cx = x + 46;
  const cw = 120;
  const ch = 128;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx - 2, yBase - ch - 2, cw + 4, ch + 2);
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(cx, yBase - ch, cw, ch);
  // Battlements
  for (let bx = 0; bx < cw; bx += 20) {
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx + bx - 1, yBase - ch - 18, 14, 18);
    ctx.fillStyle = COLORS.brick;
    ctx.fillRect(cx + bx + 1, yBase - ch - 16, 10, 16);
    ctx.fillStyle = COLORS.brickHi;
    ctx.fillRect(cx + bx + 1, yBase - ch - 16, 10, 2);
  }
  // Upper tower
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx + 24, yBase - ch - 44, 72, 44);
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(cx + 26, yBase - ch - 42, 68, 42);
  for (let bx = 26; bx < 92; bx += 18) {
    ctx.fillStyle = COLORS.brick;
    ctx.fillRect(cx + bx, yBase - ch - 54, 12, 12);
  }
  // Arch Door
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx + 42, yBase - 56, 36, 56);
  ctx.fillRect(cx + 48, yBase - 64, 24, 10);
  // Windows
  ctx.fillRect(cx + 16, yBase - 96, 16, 22);
  ctx.fillRect(cx + 88, yBase - 96, 16, 22);
  ctx.fillRect(cx + 52, yBase - ch - 30, 16, 20);
}

const HERO_STAND = [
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

const HERO_RUN = [
  '....RRRRRR......',
  '...RRRRRRRRR....',
  '...HHHSSSH......',
  '..HSHSSSHSS.....',
  '..HSHHSSSHSS....',
  '..HHSSSSHHHH....',
  '....SSSSSSS.....',
  '..RRRRBRRR......',
  '.SSRRBBBBBRR....',
  '.SS.BYBBYBSS....',
  '....BBBBBBBB....',
  '...BBBB..BBB....',
  '..HHH.....BBB...',
  '.HHHH.....HHH...',
  '...........HHH..',
  '................',
];

const HERO_JUMP = [
  '...........SS...',
  '....RRRRRR.SS...',
  '...RRRRRRRRRS...',
  '...HHHSSSH.RR...',
  '..HSHSSSHSSRR...',
  '..HSHHSSSHSR....',
  '..HHSSSSHHHH....',
  '....SSSSSSS.....',
  '..RRRRBRRRR.....',
  '.SSRRBBBBBB.....',
  '.SS.BYBBYB......',
  '....BBBBBBB.....',
  '...BBBB.BBBB....',
  '..HHH....BBBB...',
  '..HHH.....HHH...',
  '..........HHHH..',
];

const HERO_PALETTE = {
  R: '#e02818',
  H: '#783c10',
  S: '#fcb878',
  B: '#2860d8',
  Y: '#fcd844',
};

export function drawHero(ctx, x, y, facing = 1, state = 'idle', animTime = 0, blink = false) {
  if (blink && Math.floor(animTime * 16) % 2 === 0) return;
  let sprite = HERO_STAND;
  if (state === 'jump') {
    sprite = HERO_JUMP;
  } else if (state === 'run') {
    sprite = Math.floor(animTime * 12) % 2 === 0 ? HERO_RUN : HERO_STAND;
  }
  const scale = 2; // 16x16 * 2 = 32x32 crisp pixel art
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (facing < 0) {
    ctx.translate(32, 0);
    ctx.scale(-1, 1);
  }
  for (let sy = 0; sy < 16; sy++) {
    const row = sprite[sy];
    for (let sx = 0; sx < 16; sx++) {
      const ch = row[sx];
      if (ch !== '.') {
        ctx.fillStyle = HERO_PALETTE[ch];
        ctx.fillRect(sx * scale, sy * scale, scale, scale);
      }
    }
  }
  ctx.restore();
}

export function drawCoin(ctx, x, y, size = 18) {
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y, size, size + 4);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x + 2, y + 2, size - 4, size);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(x + 4, y + 4, 3, size - 6);
  ctx.fillStyle = COLORS.goldDark;
  ctx.fillRect(x + size - 5, y + 4, 3, size - 4);
}
