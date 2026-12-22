/**
 * Crisp 8-bit NES-inspired pixel-art Canvas renderer for Super Mathe Bros v0.2.0.
 * Supports 4 distinct World 1 themes (1-1 Overworld, 1-2 Underground, 1-3 Sky Bridges, 1-4 Castle)
 * and a natural multi-frame Mario walk/run/skid/jump/fall animation suite + Rosalina portrait.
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
  ugBgTop: '#0b1024',
  ugBgBottom: '#141e3d',
  ugBrick: '#245c96',
  ugBrickHi: '#6cb4ec',
  ugBrickDark: '#102c52',
  sky13Top: '#5c4ca8',
  sky13Mid: '#d67878',
  sky13Bottom: '#fca868',
  bridge: '#d88830',
  bridgeHi: '#f8cc78',
  bridgeDark: '#884414',
  castleTop: '#160e1c',
  castleBottom: '#261420',
  stone: '#7a7e92',
  stoneHi: '#babed2',
  stoneDark: '#424456',
  lava: '#f04414',
  lavaHi: '#fcc434',
  qBlock: '#f8a828',
  qBlockHi: '#fce078',
  qBlockShade: '#b44808',
  qBlockSolved: '#28a848',
  qBlockSolvedHi: '#78e890',
  qBlockWrong: '#886858',
  pipeMid: '#00a800',
  pipeHi: '#80d820',
  pipeDark: '#005800',
  pipeUgMid: '#1898b0',
  pipeUgHi: '#70e4f0',
  pipeUgDark: '#0c5264',
  gold: '#fcd844',
  goldDark: '#c88410',
  black: '#141420',
  white: '#fcfcfc',
};

export function drawWorldBackdrop(ctx, theme, width, height, cameraX, animTime) {
  if (theme === 'underground') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, COLORS.ugBgTop);
    grad.addColorStop(1, COLORS.ugBgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle cavern depth bricks / glowing dust motes
    for (let i = 0; i < 24; i++) {
      const mx = ((i * 197 - Math.floor(cameraX * 0.2)) % (width + 80) + (width + 80)) % (width + 80) - 40;
      const my = 70 + ((i * 89) % (height - 160));
      const twinkle = 0.25 + 0.35 * Math.sin(animTime * 2.5 + i);
      ctx.fillStyle = `rgba(112, 228, 240, ${twinkle.toFixed(2)})`;
      ctx.fillRect(mx, my, 4, 4);
    }
    return;
  }

  if (theme === 'sky') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, COLORS.sky13Top);
    grad.addColorStop(0.55, COLORS.sky13Mid);
    grad.addColorStop(1, COLORS.sky13Bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Twinkling twilight stars near top
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 173 - Math.floor(cameraX * 0.15)) % (width + 60) + (width + 60)) % (width + 60) - 30;
      const sy = 20 + ((i * 53) % 150);
      const alpha = 0.4 + 0.55 * Math.abs(Math.sin(animTime * 3 + i));
      ctx.fillStyle = `rgba(255, 248, 200, ${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, 3, 3);
    }

    // Drifting golden-hour clouds
    const spacing = 260;
    const startC = Math.floor((cameraX * 0.3) / spacing) - 1;
    for (let i = startC; i < startC + 6; i++) {
      const cx = Math.floor(i * spacing - cameraX * 0.3 + ((i * 59) % 50));
      const cy = 62 + (Math.abs(i * 47) % 120);
      drawCloud(ctx, cx, cy, (Math.abs(i) % 2) + 2);
    }
    return;
  }

  if (theme === 'castle') {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, COLORS.castleTop);
    grad.addColorStop(1, COLORS.castleBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle stone castle wall background columns & arched windows
    const colSpace = 220;
    const startCol = Math.floor((cameraX * 0.4) / colSpace) - 1;
    for (let i = startCol; i < startCol + 7; i++) {
      const wx = Math.floor(i * colSpace - cameraX * 0.4);
      ctx.fillStyle = '#2d1c2b';
      ctx.fillRect(wx, 40, 28, height - 100);
      // Warm arched castle window
      ctx.fillStyle = '#3d2224';
      ctx.fillRect(wx + 90, 120, 44, 68);
      ctx.fillStyle = '#f87828';
      const glow = 0.18 + 0.08 * Math.sin(animTime * 5 + i);
      ctx.fillStyle = `rgba(248, 128, 40, ${glow.toFixed(2)})`;
      ctx.fillRect(wx + 94, 124, 36, 60);
    }
    return;
  }

  // Default 1-1 Overworld
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const cloudSpacing = 280;
  const startCloud = Math.floor((cameraX * 0.35) / cloudSpacing) - 1;
  for (let i = startCloud; i < startCloud + 6; i++) {
    const cx = Math.floor(i * cloudSpacing - cameraX * 0.35 + ((i * 73) % 60));
    const cy = 56 + (Math.abs(i * 41) % 72);
    drawCloud(ctx, cx, cy, (Math.abs(i) % 2) + 2);
  }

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

export function drawGroundTile(ctx, x, y, isTopRow = true, theme = 'overworld') {
  if (theme === 'underground') {
    drawUndergroundBrick(ctx, x, y);
    return;
  }
  if (theme === 'castle') {
    drawStoneTile(ctx, x, y);
    return;
  }
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = COLORS.groundHi;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillRect(x, y, 2, TILE);
  ctx.fillStyle = COLORS.groundDark;
  ctx.fillRect(x, y + TILE - 2, TILE, 2);
  ctx.fillRect(x + TILE - 2, y, 2, TILE);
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

export function drawUndergroundBrick(ctx, x, y) {
  ctx.fillStyle = COLORS.ugBrick;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = COLORS.ugBrickHi;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y + 14, TILE, 2);
  ctx.fillRect(x, y + TILE - 2, TILE, 2);
  ctx.fillRect(x + 14, y, 2, 14);
  ctx.fillRect(x + 6, y + 16, 2, 14);
  ctx.fillRect(x + 24, y + 16, 2, 14);
}

export function drawStoneTile(ctx, x, y) {
  ctx.fillStyle = COLORS.stone;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = COLORS.stoneHi;
  ctx.fillRect(x, y, TILE, 2);
  ctx.fillRect(x, y, 2, TILE);
  ctx.fillStyle = COLORS.stoneDark;
  ctx.fillRect(x, y + TILE - 2, TILE, 2);
  ctx.fillRect(x + TILE - 2, y, 2, TILE);
  ctx.fillRect(x + 15, y + 2, 2, 14);
  ctx.fillRect(x + 2, y + 16, TILE - 4, 2);
  ctx.fillRect(x + 7, y + 18, 2, 12);
}

export function drawBrick(ctx, x, y, theme = 'overworld') {
  if (theme === 'underground') {
    drawUndergroundBrick(ctx, x, y);
    return;
  }
  if (theme === 'castle') {
    drawStoneTile(ctx, x, y);
    return;
  }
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

export function drawBridgePlatform(ctx, x, y, w, h, groundY, withPillars = true) {
  if (withPillars) {
    ctx.fillStyle = COLORS.bridgeDark;
    ctx.fillRect(x + 18, y + h, 14, groundY - (y + h) + 64);
    ctx.fillRect(x + w - 32, y + h, 14, groundY - (y + h) + 64);
    ctx.fillStyle = '#5c2a0c';
    ctx.fillRect(x + 28, y + h, 4, groundY - (y + h) + 64);
    ctx.fillRect(x + w - 22, y + h, 4, groundY - (y + h) + 64);
  }
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = COLORS.bridge;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = COLORS.bridgeHi;
  ctx.fillRect(x + 2, y + 2, w - 4, 4);
  ctx.fillStyle = COLORS.bridgeDark;
  ctx.fillRect(x + 2, y + h - 5, w - 4, 3);
  for (let px = x + 16; px < x + w - 8; px += 16) {
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(px, y + 2, 2, h - 4);
  }
}

export function drawLava(ctx, x, y, w, h, animTime) {
  ctx.fillStyle = COLORS.lava;
  ctx.fillRect(x, y + 6, w, h - 6);
  // Bubbling glowing wave top
  for (let lx = 0; lx < w; lx += 16) {
    const wave = Math.round(Math.sin(animTime * 5 + (x + lx) * 0.08) * 3);
    ctx.fillStyle = COLORS.lava;
    ctx.fillRect(x + lx, y + 4 + wave, 16, 8);
    ctx.fillStyle = COLORS.lavaHi;
    ctx.fillRect(x + lx + 2, y + 3 + wave, 10, 4);
  }
}

export function drawTorch(ctx, x, y, animTime) {
  ctx.fillStyle = '#583010';
  ctx.fillRect(x - 3, y, 6, 18);
  const flicker = Math.sin(animTime * 16 + x) > 0;
  ctx.fillStyle = '#f85818';
  ctx.fillRect(x - 6, y - 12, 12, 12);
  ctx.fillStyle = flicker ? '#fce858' : '#fca830';
  ctx.fillRect(x - 4, y - 10, 8, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 2, y - 7, 4, 4);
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

  // Chunky 40x40 crisp visual block centered on 32x32 physics tile for great mobile readability!
  const s = 40;
  const rx = Math.round(x - 4);
  const ry = Math.round(y - 4);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(rx, ry, s, s);
  ctx.fillStyle = fill;
  ctx.fillRect(rx + 3, ry + 3, s - 6, s - 6);
  ctx.fillStyle = hi;
  ctx.fillRect(rx + 3, ry + 3, s - 6, 3);
  ctx.fillRect(rx + 3, ry + 3, 3, s - 6);
  ctx.fillStyle = shade;
  ctx.fillRect(rx + 3, ry + s - 6, s - 6, 3);
  ctx.fillRect(rx + s - 6, ry + 3, 3, s - 6);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(rx + 6, ry + 6, 3, 3);
  ctx.fillRect(rx + s - 9, ry + 6, 3, 3);
  ctx.fillRect(rx + 6, ry + s - 9, 3, 3);
  ctx.fillRect(rx + s - 9, ry + s - 9, 3, 3);

  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.black;
  ctx.fillText(symbol, rx + s / 2 + 2, ry + s / 2 + 2);
  ctx.fillStyle = COLORS.white;
  ctx.fillText(symbol, rx + s / 2, ry + s / 2 + 1);

  if (label) {
    const fontSize = label.length > 6 ? 19 : 23;
    ctx.font = `900 ${fontSize}px "Courier New", monospace`;
    const textW = Math.min(118, Math.max(72, Math.ceil(ctx.measureText(label).width) + 20));
    const bx = Math.round(x + TILE / 2 - textW / 2);
    const by = Math.round(ry - 42);
    const bh = 36;

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx + 3, by + 3, textW, bh);

    const borderC = state === 'correct' ? '#78ff98' : state === 'wrong' ? '#ff7878' : COLORS.gold;
    const bgC = state === 'correct' ? '#167830' : state === 'wrong' ? '#7a2020' : '#0f183a';
    ctx.fillStyle = borderC;
    ctx.fillRect(bx, by, textW, bh);
    ctx.fillStyle = bgC;
    ctx.fillRect(bx + 3, by + 3, textW - 6, bh - 6);

    ctx.fillStyle = borderC;
    ctx.fillRect(x + TILE / 2 - 4, by + bh, 8, 4);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#080c1c';
    ctx.fillText(label, x + TILE / 2 + 1, by + bh / 2 + 2, textW - 10);
    ctx.fillStyle = COLORS.white;
    ctx.fillText(label, x + TILE / 2, by + bh / 2 + 1, textW - 10);
  }
}

export function drawPipe(ctx, x, yBase, height = 64, theme = 'overworld') {
  const y = yBase - height;
  const w = 48;
  const mid = theme === 'underground' ? COLORS.pipeUgMid : COLORS.pipeMid;
  const hi = theme === 'underground' ? COLORS.pipeUgHi : COLORS.pipeHi;
  const dark = theme === 'underground' ? COLORS.pipeUgDark : COLORS.pipeDark;

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 4, y, w + 8, 18);
  ctx.fillStyle = mid;
  ctx.fillRect(x - 2, y + 2, w + 4, 14);
  ctx.fillStyle = hi;
  ctx.fillRect(x + 2, y + 2, 8, 14);
  ctx.fillRect(x + 14, y + 2, 3, 14);
  ctx.fillStyle = dark;
  ctx.fillRect(x + w - 12, y + 2, 12, 14);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y + 18, w, height - 18);
  ctx.fillStyle = mid;
  ctx.fillRect(x + 2, y + 18, w - 4, height - 18);
  ctx.fillStyle = hi;
  ctx.fillRect(x + 6, y + 18, 8, height - 18);
  ctx.fillRect(x + 18, y + 18, 2, height - 18);
  ctx.fillStyle = dark;
  ctx.fillRect(x + w - 12, y + 18, 10, height - 18);
}

export function drawFlagpoleAndCastle(ctx, x, yBase, flagProgress = 0, theme = 'overworld') {
  // Base pedestal
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 10, yBase - 16, 20, 16);
  ctx.fillStyle = theme === 'underground' ? COLORS.ugBrick : COLORS.brick;
  ctx.fillRect(x - 8, yBase - 14, 16, 12);

  const poleH = 210;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 3, yBase - poleH - 16, 6, poleH);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(x - 1, yBase - poleH - 16, 2, poleH);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 7, yBase - poleH - 28, 14, 14);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 5, yBase - poleH - 26, 10, 10);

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
  const wallColor = theme === 'underground' ? COLORS.ugBrick : COLORS.brick;
  const wallHi = theme === 'underground' ? COLORS.ugBrickHi : COLORS.brickHi;

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx - 2, yBase - ch - 2, cw + 4, ch + 2);
  ctx.fillStyle = wallColor;
  ctx.fillRect(cx, yBase - ch, cw, ch);
  for (let bx = 0; bx < cw; bx += 20) {
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(cx + bx - 1, yBase - ch - 18, 14, 18);
    ctx.fillStyle = wallColor;
    ctx.fillRect(cx + bx + 1, yBase - ch - 16, 10, 16);
    ctx.fillStyle = wallHi;
    ctx.fillRect(cx + bx + 1, yBase - ch - 16, 10, 2);
  }
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx + 24, yBase - ch - 44, 72, 44);
  ctx.fillStyle = wallColor;
  ctx.fillRect(cx + 26, yBase - ch - 42, 68, 42);
  for (let bx = 26; bx < 92; bx += 18) {
    ctx.fillStyle = wallColor;
    ctx.fillRect(cx + bx, yBase - ch - 54, 12, 12);
  }
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(cx + 42, yBase - 56, 36, 56);
  ctx.fillRect(cx + 48, yBase - 64, 24, 10);
  ctx.fillRect(cx + 16, yBase - 96, 16, 22);
  ctx.fillRect(cx + 88, yBase - 96, 16, 22);
  ctx.fillRect(cx + 52, yBase - ch - 30, 16, 20);
}

export function drawCastleAxe(ctx, x, yBase, animTime, claimed = false) {
  // Glowing golden pedestal & classic NES Castle Axe!
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 12, yBase - 14, 24, 14);
  ctx.fillStyle = COLORS.stoneHi;
  ctx.fillRect(x - 10, yBase - 12, 20, 10);

  if (claimed) return;
  const bob = Math.round(Math.sin(animTime * 6) * 4);
  const ay = yBase - 58 + bob;

  // Handle
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 4, ay + 6, 8, 36);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 2, ay + 8, 4, 32);

  // Double-sided shining axe blade
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 16, ay, 32, 18);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillRect(x - 14, ay + 2, 12, 14);
  ctx.fillRect(x + 2, ay + 2, 12, 14);
  ctx.fillStyle = '#ff4030';
  ctx.fillRect(x - 2, ay + 2, 4, 14);

  // Glowing golden star orb at top of shrine
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(x - 3, ay - 10, 6, 6);
}

// ==================== NATURAL MULTI-FRAME MARIO SPRITES ====================

const HERO_FRAMES = {
  idle: [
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
  ],
  // Wide stride: left foot back, right foot forward, opposite arm swing
  walk1: [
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
    '..HHH....BBBB...',
    '.HHHH.....HHH...',
    '..........HHHH..',
    '................',
  ],
  // Mid-contact passing frame (1px lower natural weight shift!)
  walk2: [
    '................',
    '....RRRRRR......',
    '...RRRRRRRRR....',
    '...HHHSSSH......',
    '..HSHSSSHSS.....',
    '..HSHHSSSHSS....',
    '..HHSSSSHHHH....',
    '....SSSSSSS.....',
    '...RRBRRRR......',
    '..RRRBBBBBR.....',
    '..SSBYBBYBSS....',
    '...BBBBBBBB.....',
    '....BBBBBB......',
    '....BB..BB......',
    '...HHH..HHH.....',
    '...HHH..HHH.....',
  ],
  // Opposite stride: right foot back, left foot forward, arms reversed
  walk3: [
    '....RRRRRR......',
    '...RRRRRRRRR....',
    '...HHHSSSH......',
    '..HSHSSSHSS.....',
    '..HSHHSSSHSS....',
    '..HHSSSSHHHH....',
    '....SSSSSSS.....',
    '...RRBRRRR......',
    '..RRRBBBBBRSS...',
    '..SSBYBBYB.SS...',
    '....BBBBBBBB....',
    '...BBB..BBBB....',
    '..BBBB...HHH....',
    '..HHH....HHHH...',
    '.HHHH...........',
    '................',
  ],
  // Turnaround skid / braking lean
  skid: [
    '....RRRRRR......',
    '...RRRRRRRRR....',
    '...HHHSSSH......',
    '..HSHSSSHSS.....',
    '..HSHHSSSHSS....',
    '..HHSSSSHHHH....',
    '....SSSSSSS.....',
    '.SSRRRBRRR......',
    '.SSRRBBBBBR.....',
    '....BYBBYBSS....',
    '...BBBBBBBB.....',
    '..BBBB..BBB.....',
    '..HHH...BBBB....',
    '.HHHH....HHH....',
    '.........HHHH...',
    '................',
  ],
  // Jump rising: classic NES fist-pump up
  jump: [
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
  ],
  // Descending / falling balance pose
  fall: [
    '....RRRRRR......',
    '...RRRRRRRRR....',
    '...HHHSSSH......',
    '..HSHSSSHSS.....',
    '..HSHHSSSHSS....',
    '..HHSSSSHHHH....',
    '....SSSSSSS.....',
    '.SS.RRBRRR.SS...',
    '.SSRRRBBBBRSS...',
    '...RBYBBYBR.....',
    '....BBBBBB......',
    '...BBBBBBBB.....',
    '..BBBB..BBBB....',
    '..HHH....HHH....',
    '.HHH......HHH...',
    '................',
  ],
  // Cheer pose on victory
  cheer: [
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
  ],
};

const HERO_PALETTE = {
  R: '#e02818',
  H: '#783c10',
  S: '#fcb878',
  B: '#2860d8',
  Y: '#fcd844',
};

const WALK_SEQUENCE = ['walk1', 'walk2', 'walk3', 'walk2'];

export function drawHero(ctx, x, y, facing = 1, state = 'idle', stridePhase = 0, animTime = 0, blink = false, paletteOverride = null, starMode = false) {
  if (blink && Math.floor(animTime * 16) % 2 === 0) return;

  let frameKey = 'idle';
  if (state === 'jump') {
    frameKey = 'jump';
  } else if (state === 'fall') {
    frameKey = 'fall';
  } else if (state === 'skid') {
    frameKey = 'skid';
  } else if (state === 'cheer') {
    frameKey = 'cheer';
  } else if (state === 'walk') {
    const idx = Math.floor(stridePhase) % WALK_SEQUENCE.length;
    frameKey = WALK_SEQUENCE[idx];
  }

  let palette = paletteOverride || HERO_PALETTE;
  if (starMode) {
    const starCycle = [
      { R: '#fcd844', H: '#f88818', S: '#fff8c8', B: '#40e8ff', Y: '#ffffff' },
      { R: '#ff5088', H: '#c82058', S: '#ffe8d8', B: '#fcd844', Y: '#ffffff' },
      { R: '#48f078', H: '#189840', S: '#f0ffd8', B: '#ff70c8', Y: '#ffffff' },
    ];
    palette = starCycle[Math.floor(animTime * 14) % starCycle.length];
  }

  const sprite = HERO_FRAMES[frameKey];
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
        ctx.fillStyle = palette[ch] || HERO_PALETTE[ch];
        ctx.fillRect(sx * scale, sy * scale, scale, scale);
      }
    }
  }
  ctx.restore();
}

const ROSALINA_SPRITE = [
  '......YYYY......',
  '.....YWWWWY.....',
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHHSSSSHHH...',
  '..HHHHSSKSSHHH..',
  '..HHHSSSSSSHHH..',
  '..HHHHSSSSHHHH..',
  '...HHHHSSHHHH...',
  '....DDCCCCDD....',
  '...DDDCCCCDDD...',
  '..DDDCCCCCCDDD..',
  '..DDCCCCCCCCDD..',
  '..DDCCCCCCCCDD..',
  '...CCCCCCCCCC...',
  '................',
];

const ROSALINA_PALETTE = {
  Y: '#fcd844',
  W: '#ffffff',
  H: '#f8e890',
  S: '#fcb878',
  K: '#2470bc',
  D: '#b0f4fc',
  C: '#68d4e0',
};

export function drawRosalinaPortrait(ctx, x, y, scale = 2) {
  for (let sy = 0; sy < 16; sy++) {
    const row = ROSALINA_SPRITE[sy];
    for (let sx = 0; sx < 16; sx++) {
      const ch = row[sx];
      if (ch !== '.') {
        ctx.fillStyle = ROSALINA_PALETTE[ch];
        ctx.fillRect(x + sx * scale, y + sy * scale, scale, scale);
      }
    }
  }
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

// ==================== ICONIC GREEN YOSHI COMPANION SPRITES ====================

const YOSHI_COMPANION_PALETTE = {
  K: '#141420',
  G: '#32c838',
  H: '#78f068',
  D: '#1a8824',
  W: '#fcfcfc',
  C: '#dce8dc',
  R: '#e42820',
  O: '#f88c1c',
};

const YOSHI_COMPANION_FRAMES = {
  idle: [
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
  ],
  walk1: [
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
    '....KKDDDDDGGGKK........',
    '...KOOOK...KOOOK........',
    '..KOOOOK....KOOOOK......',
    '..KKKKK.....KKKKK.......',
  ],
  walk2: [
    '........................',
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
    '......KKKKKKKKKK........',
  ],
  jump: [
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
    '....KKDDDDGGKK..........',
    '...KOOOK..KOOOK.........',
    '...KKKK...KOOOOK........',
    '..........KKKKK.........',
  ],
  cheer: [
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
  ],
};

export const YOSHI_COMPANION_W = 24 * 1.8; // ~43px
export const YOSHI_COMPANION_H = 22 * 1.8; // ~40px

export function drawYoshiCompanion(ctx, x, footY, facing = 1, state = 'idle', stridePhase = 0, animTime = 0, paletteOverride = null) {
  let frameKey = 'idle';
  if (state === 'cheer') {
    frameKey = 'cheer';
  } else if (state === 'jump') {
    frameKey = 'jump';
  } else if (state === 'walk') {
    frameKey = Math.floor(stridePhase) % 2 === 0 ? 'walk1' : 'walk2';
  }

  const pal = paletteOverride || YOSHI_COMPANION_PALETTE;
  const sprite = YOSHI_COMPANION_FRAMES[frameKey];
  const scale = 1.8;
  const idleBob = state === 'idle' ? Math.round(Math.sin(animTime * 4) * 1) : 0;
  const drawX = Math.round(x);
  const drawY = Math.round(footY - 22 * scale + idleBob);

  ctx.save();
  ctx.translate(drawX, drawY);
  if (facing < 0) {
    ctx.translate(24 * scale, 0);
    ctx.scale(-1, 1);
  }
  for (let sy = 0; sy < sprite.length; sy++) {
    const row = sprite[sy];
    for (let sx = 0; sx < row.length; sx++) {
      const ch = row[sx];
      if (ch !== '.' && pal[ch]) {
        ctx.fillStyle = pal[ch];
        ctx.fillRect(Math.floor(sx * scale), Math.floor(sy * scale), Math.ceil(scale), Math.ceil(scale));
      }
    }
  }
  ctx.restore();
}

// ==================== ANSWER CRITTERS, POWER-UPS, BONUS PIPE & BOWSER ====================

const CRITTER_GOOMBA = [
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
];

const CRITTER_GOOMBA_HUGE_EYES = [
  '..WWWW..WWWW....',
  '.WWKKWWWWKKWW...',
  '.WWKKWWWWKKWW...',
  '.WWWWWWWWWWWW...',
  '..WWWWBBBBWW....',
  'BBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBB..',
  '.BBBBLLLLBBBB...',
  '...LLPPPPPL.....',
  '...LLLLLLLL.....',
  '..KKKK..KKKK....',
  '.KKKKK..KKKKK...',
];

const CRITTER_GOOMBA_WIGGLE = [
  '................',
  '................',
  '..BBBBBBBBBB....',
  '.BBBBBBBBBBBB...',
  'BBKWWBBBBWWKBB..',
  'BBBWWBBBBWWBBB..',
  'BBBBBBBBBBBBBB..',
  'BBBBBLLLLBBBBB..',
  '..LLLLLLLLLL....',
  '..LLLLLLLLLL....',
  '.KKKKK..KKKKK...',
  '.KKKKK..KKKKK...',
];

const CRITTER_KOOPA = [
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
];

const CRITTER_KOOPA_HUGE_EYES = [
  'WWWWWW..........',
  'WWKKWW..........',
  'WWKKWW...SSSS...',
  'WWWWWW..SSHHSS..',
  '..YYYY.SSWWWWSS.',
  '...YYY.SSWWWWSS.',
  '....YY.SSSSSSSS.',
  '....YYYYSSSSSS..',
  '.....YYYYYYYY...',
  '...OO.....OO....',
  '..OOO....OOO....',
];

export function drawCloudPlatform(ctx, x, y, w = 72, h = 18, theme = 'overworld') {
  let body = '#fcfcfc';
  let shade = '#b8e4fc';
  let border = '#141420';
  if (theme === 'underground') {
    body = '#b8f0ff';
    shade = '#4ca4cc';
  } else if (theme === 'castle') {
    body = '#ffe8c8';
    shade = '#d88858';
  }

  const rx = Math.round(x);
  const ry = Math.round(y);
  // Crisp 8-bit rounded cloud outline
  ctx.fillStyle = border;
  ctx.fillRect(rx + 4, ry, w - 8, h);
  ctx.fillRect(rx, ry + 4, w, h - 6);
  // Fluffy bright body
  ctx.fillStyle = body;
  ctx.fillRect(rx + 6, ry + 2, w - 12, h - 4);
  ctx.fillRect(rx + 2, ry + 5, w - 4, h - 9);
  // Soft underside cloud shade
  ctx.fillStyle = shade;
  ctx.fillRect(rx + 6, ry + h - 6, w - 12, 4);
  // Cute pixel puff accents
  ctx.fillRect(rx + 14, ry + 7, 4, 3);
  ctx.fillRect(rx + w - 18, ry + 7, 4, 3);
}

export function drawAnswerCritter(ctx, x, y, kind = 'goomba', facing = -1, animTime = 0, state = 'idle', label = '', emote = 'normal', hopY = 0) {
  if (state === 'defeated') return;
  const isKoopa = kind === 'koopa';
  let spr = isKoopa ? CRITTER_KOOPA : CRITTER_GOOMBA;
  if (emote === 'huge_eyes') {
    spr = isKoopa ? CRITTER_KOOPA_HUGE_EYES : CRITTER_GOOMBA_HUGE_EYES;
  } else if (emote === 'wiggle' && !isKoopa && Math.floor(animTime * 10) % 2 === 0) {
    spr = CRITTER_GOOMBA_WIGGLE;
  }

  const pal = isKoopa
    ? { Y: '#fcd844', W: '#fcfcfc', K: '#141420', S: '#20b430', H: '#78e880', O: '#f88c1c' }
    : { B: '#a45418', L: '#e8bc84', K: '#141420', W: '#fcfcfc', P: '#f87094' };
  const scale = 2;
  const w = spr[0].length * scale;
  const h = spr.length * scale;

  // Silly in-place wiggle shimmy & stationary mini-hop (X position never drifts away!)
  const wiggleX = emote === 'wiggle' ? Math.round(Math.sin(animTime * 22) * 3) : 0;
  const squashY = emote === 'wiggle' ? Math.round(Math.abs(Math.sin(animTime * 12)) * 2) : 0;
  const drawX = Math.round(x + wiggleX);
  const drawY = Math.round(y - hopY + squashY);

  ctx.save();
  ctx.globalAlpha = state === 'wrong' ? 0.55 : 1;
  ctx.translate(drawX, drawY);
  if (facing > 0) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  for (let sy = 0; sy < spr.length; sy++) {
    for (let sx = 0; sx < spr[sy].length; sx++) {
      const ch = spr[sy][sx];
      if (ch !== '.' && pal[ch]) {
        ctx.fillStyle = pal[ch];
        ctx.fillRect(sx * scale, sy * scale, scale, scale);
      }
    }
  }
  ctx.restore();

  // Funny "!!" comic pop next to Huge Eyes!
  if (emote === 'huge_eyes' && state === 'idle') {
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141420';
    ctx.fillText('!!', drawX + w + 2, drawY - 1);
    ctx.fillStyle = '#fcd844';
    ctx.fillText('!!', drawX + w + 1, drawY - 2);
  }

  // Large, crisp Floating Answer Plaque cleanly anchored above the standing monster!
  if (label && state !== 'defeated') {
    const fontSize = label.length > 6 ? 19 : 23;
    ctx.font = `900 ${fontSize}px "Courier New", monospace`;
    const textW = Math.min(118, Math.max(72, Math.ceil(ctx.measureText(label).width) + 20));
    const bx = Math.round(x + w / 2 - textW / 2);
    const by = Math.round(y - 46);
    const bh = 36;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx + 3, by + 3, textW, bh);
    const borderC = state === 'wrong' ? '#ff7878' : '#78f098';
    const bgC = state === 'wrong' ? '#7a2020' : '#0f203d';
    ctx.fillStyle = borderC;
    ctx.fillRect(bx, by, textW, bh);
    ctx.fillStyle = bgC;
    ctx.fillRect(bx + 3, by + 3, textW - 6, bh - 6);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#080c1c';
    ctx.fillText(label, x + w / 2 + 1, by + bh / 2 + 2, textW - 10);
    ctx.fillStyle = COLORS.white;
    ctx.fillText(label, x + w / 2, by + bh / 2 + 1, textW - 10);
  }
}

export function drawPowerup(ctx, x, y, kind = 'mushroom', animTime = 0) {
  const bob = Math.round(Math.sin(animTime * 6) * 3);
  const py = Math.round(y + bob);
  const px = Math.round(x);
  if (kind === 'star') {
    const pulse = Math.sin(animTime * 12) > 0 ? '#fff068' : '#fcd844';
    const star = [
      '.....YY.....',
      '....YYYY....',
      'YYYYYYYYYYYY',
      '.YYYYYYYYYY.',
      '..YYKYYKYY..',
      '..YYYYYYYY..',
      '.YYYY..YYYY.',
      'YYY......YYY',
    ];
    for (let sy = 0; sy < star.length; sy++) {
      for (let sx = 0; sx < star[sy].length; sx++) {
        const ch = star[sy][sx];
        if (ch === 'Y') {
          ctx.fillStyle = pulse;
          ctx.fillRect(px + sx * 2, py + sy * 2, 2, 2);
        } else if (ch === 'K') {
          ctx.fillStyle = '#141420';
          ctx.fillRect(px + sx * 2, py + sy * 2, 2, 2);
        }
      }
    }
    return;
  }
  // Super Mushroom
  const mush = [
    '...RRRRRR...',
    '.RRWWRRWWRR.',
    'RRWWWRRWWWRR',
    'RRRRRRRRRRRR',
    'RRRRRRRRRRRR',
    '..SSKSSKSS..',
    '..SSSSSSSS..',
    '...SSSSSS...',
  ];
  const mpal = { R: '#e42820', W: '#ffffff', S: '#fce0b0', K: '#141420' };
  for (let sy = 0; sy < mush.length; sy++) {
    for (let sx = 0; sx < mush[sy].length; sx++) {
      const ch = mush[sy][sx];
      if (ch !== '.' && mpal[ch]) {
        ctx.fillStyle = mpal[ch];
        ctx.fillRect(px + sx * 2, py + sy * 2, 2, 2);
      }
    }
  }
}

export function drawBonusPipe(ctx, x, yBase, height = 64, animTime = 0) {
  const y = yBase - height;
  const w = 48;
  const glow = Math.sin(animTime * 7) > 0;
  const mid = glow ? '#f8c828' : '#e0a018';
  const hi = '#fff4a0';
  const dark = '#9c6008';

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x - 4, y, w + 8, 18);
  ctx.fillStyle = mid;
  ctx.fillRect(x - 2, y + 2, w + 4, 14);
  ctx.fillStyle = hi;
  ctx.fillRect(x + 2, y + 2, 8, 14);
  ctx.fillStyle = dark;
  ctx.fillRect(x + w - 12, y + 2, 12, 14);

  ctx.fillStyle = COLORS.black;
  ctx.fillRect(x, y + 18, w, height - 18);
  ctx.fillStyle = mid;
  ctx.fillRect(x + 2, y + 18, w - 4, height - 18);
  ctx.fillStyle = hi;
  ctx.fillRect(x + 6, y + 18, 8, height - 18);
  ctx.fillStyle = dark;
  ctx.fillRect(x + w - 12, y + 18, 10, height - 18);

  // Floating bouncing "↓ BONUS!" sign
  const bob = Math.round(Math.sin(animTime * 6) * 4);
  ctx.fillStyle = '#141d42';
  ctx.fillRect(x - 16, y - 30 + bob, 80, 20);
  ctx.strokeStyle = '#fcd844';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 16, y - 30 + bob, 80, 20);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#fcd844';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('↓ BONUS!', x + w / 2, y - 20 + bob);
}

const BOWSER_SPRITE = [
  '......WW..RR..........',
  '.....WWKRRRRR.........',
  '....GGGGGRRRR.........',
  '...GGWWKGGGRRR..W.....',
  '..GGGWKKGGGGR.WGGW....',
  '..GGGGGGGGGGRGGGGGG...',
  '.GGYYYYYYGGGRGGGGGWW..',
  '.GYYYYYYYYGGRGGGGGWW..',
  '..YYYYYYYYGGGRGGGGGG..',
  '...YYYYYYGGGGGRGGGW...',
  '....YYYYGGGGGGGRGG....',
  '...GGYYYYGGGGGGGRG....',
  '..GGGYYYYGGGGGGG......',
  '..GGG.GGGGGGGG........',
  '.WWGG..GG...GG........',
  '.WWGG..GG...GGWW......',
];

export function drawBowser(ctx, x, yBase, hp = 3, maxHp = 3, animTime = 0, hurtTimer = 0, defeated = false) {
  if (defeated) return;
  if (hurtTimer > 0 && Math.floor(animTime * 18) % 2 === 0) return;

  const scale = 3; // 22x16 * 3 = 66x48px mighty boss!
  const bob = Math.round(Math.sin(animTime * 4) * 3);
  const bx = Math.round(x);
  const by = Math.round(yBase - 16 * scale + bob);
  const pal = {
    G: '#289830',
    R: '#e03020',
    Y: '#f8c848',
    W: '#fcfcfc',
    K: '#141420',
  };

  for (let sy = 0; sy < BOWSER_SPRITE.length; sy++) {
    for (let sx = 0; sx < BOWSER_SPRITE[sy].length; sx++) {
      const ch = BOWSER_SPRITE[sy][sx];
      if (ch !== '.' && pal[ch]) {
        ctx.fillStyle = pal[ch];
        ctx.fillRect(bx + sx * scale, by + sy * scale, scale, scale);
      }
    }
  }

  // Boss HP Bar above Bowser!
  const barW = 76;
  const barX = bx - 4;
  const barY = by - 26;
  ctx.fillStyle = '#141420';
  ctx.fillRect(barX, barY, barW, 18);
  ctx.strokeStyle = '#ff5838';
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barW, 18);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff4058';
  ctx.fillText(`BOWSER ${'♥'.repeat(Math.max(0, hp))}`, barX + barW / 2, barY + 9);
}

export function drawFireball(ctx, x, y, animTime = 0) {
  const pulse = Math.sin(animTime * 22) > 0;
  ctx.fillStyle = '#ff4818';
  ctx.fillRect(Math.round(x) - 8, Math.round(y) - 8, 16, 16);
  ctx.fillStyle = pulse ? '#fff078' : '#fcd844';
  ctx.fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
}
