import { TILE } from './sprites.js';
import { ALL_CORE_TOPICS, generateTaskBatch, generateTask } from './mathEngine.js';

export const CANVAS_W = 960;
export const CANVAS_H = 540;
export const GROUND_Y = CANVAS_H - TILE * 2; // 476
export const STATION_COUNT = 8;

export const LEVEL_ORDER = ['1-1', '1-2', '1-3', '1-4'];

export const LEVEL_THEMES = {
  '1-1': { theme: 'overworld', hasCeiling: false, goalType: 'flagpole' },
  '1-2': { theme: 'underground', hasCeiling: true, goalType: 'flagpole' },
  '1-3': { theme: 'sky', hasCeiling: false, goalType: 'flagpole' },
  '1-4': { theme: 'castle', hasCeiling: true, goalType: 'axe' },
};

export function getNextLevelId(levelId) {
  const idx = LEVEL_ORDER.indexOf(levelId);
  if (idx === -1 || idx >= LEVEL_ORDER.length - 1) return null;
  return LEVEL_ORDER[idx + 1];
}

export function buildWorldLevel(topic, difficulty, levelId = '1-1') {
  const meta = LEVEL_THEMES[levelId] || LEVEL_THEMES['1-1'];
  const theme = meta.theme;
  const tasks = generateTaskBatch(topic, difficulty, STATION_COUNT);

  const stations = [];
  const pipes = [];
  const bricks = [];
  const bushes = [];
  const bridges = [];
  const lavaPits = [];
  const torches = [];
  const worldCoins = [];
  const groundSpans = [];

  let cursorX = 320;
  let spawnX = 72;
  let spawnY = GROUND_Y - 32;

  if (theme === 'overworld') {
    bushes.push({ x: 96, puffs: 3 });
  } else if (theme === 'sky') {
    bridges.push({ x: 24, y: 444, w: 230, h: 24, withPillars: true });
    spawnX = 76;
    spawnY = 444 - 32;
  } else if (theme === 'castle') {
    groundSpans.push({ x: 0, w: 288 });
    torches.push({ x: 110, y: 290 }, { x: 240, y: 290 });
  }

  for (let i = 0; i < STATION_COUNT; i++) {
    const task = tasks[i];
    const stationCenterX = cursorX + 160;
    const spacing = 124;

    let floorY = GROUND_Y;
    if (theme === 'sky') {
      const heights = [432, 404, 424, 392, 420, 396, 428, 408];
      floorY = heights[i % heights.length];
      bridges.push({ x: cursorX - 36, y: floorY, w: 440, h: 24, withPillars: true });
    } else if (theme === 'castle') {
      const pitX = cursorX - 16;
      const pitW = 384;
      lavaPits.push({ x: pitX, y: GROUND_Y + 8, w: pitW, h: 56 });
      bridges.push({ x: pitX - 8, y: GROUND_Y - 12, w: pitW + 16, h: 18, withPillars: false });
      floorY = GROUND_Y - 12;
      torches.push({ x: stationCenterX, y: 184 });
    }

    // Alternate stations: even stations = ?-blocks, odd stations (1, 3, 5) = roaming Answer Critters!
    // In 1-4 Castle, final 3 stations (5, 6, 7) are Bowser Boss Battle stations!
    const isBossStation = theme === 'castle' && i >= STATION_COUNT - 3;
    const isCritterStation = !isBossStation && (i === 1 || i === 3 || i === 5);

    const blockY = floorY - 122;
    const blocks = isCritterStation
      ? []
      : task.choices.map((choice, idx) => ({
          x: stationCenterX + (idx - 1) * spacing - TILE / 2,
          y: blockY,
          w: TILE,
          h: TILE,
          choice,
          isCorrect: choice === task.correctAnswer,
          state: 'idle',
          bumpY: 0,
          bumpVel: 0,
        }));

    const cloudPlatforms = isCritterStation
      ? task.choices.map((_, idx) => {
          const laneCenter = stationCenterX + (idx - 1) * spacing;
          return {
            x: laneCenter - 36,
            y: floorY - 76,
            w: 72,
            h: 18,
          };
        })
      : [];

    const critters = isCritterStation
      ? task.choices.map((choice, idx) => {
          const laneCenter = stationCenterX + (idx - 1) * spacing;
          const kind = (i + idx) % 2 === 0 ? 'goomba' : 'koopa';
          const h = kind === 'koopa' ? 22 : 24;
          const cloudY = floorY - 76;
          return {
            kind,
            x: laneCenter - 16,
            y: cloudY - h,
            w: 32,
            h,
            facing: -1,
            choice,
            isCorrect: choice === task.correctAnswer,
            state: 'idle', // 'idle' | 'wrong' | 'defeated'
            emote: 'normal', // 'normal' | 'huge_eyes' | 'wiggle' | 'mini_hop' | 'peek_turn'
            emoteTimer: 0,
            nextEmoteIn: 1.0 + idx * 0.9 + Math.random() * 1.4,
            hopY: 0,
          };
        })
      : [];

    const gateX = stationCenterX + 216;

    stations.push({
      index: i,
      mode: isCritterStation ? 'critters' : 'blocks',
      isBossStation,
      startX: cursorX - 24,
      floorY,
      centerX: stationCenterX,
      gateX,
      task,
      solved: false,
      wrongAttempts: 0,
      blocks,
      cloudPlatforms,
      critters,
    });

    if (theme === 'overworld') {
      bushes.push({ x: stationCenterX - 180, puffs: 2 });
      const pipeX = gateX + 74;
      const pipeH = i % 2 === 0 ? 54 : 68;
      pipes.push({ x: pipeX, y: GROUND_Y - pipeH, w: 48, h: pipeH, isBonus: false, bonusUsed: false });
      worldCoins.push(
        { x: pipeX - 14, y: GROUND_Y - pipeH - 46, collected: false },
        { x: pipeX + 15, y: GROUND_Y - pipeH - 64, collected: false },
        { x: pipeX + 44, y: GROUND_Y - pipeH - 46, collected: false }
      );
      if (i % 2 === 1 && i < STATION_COUNT - 1) {
        const shelfX = pipeX + 106;
        const shelfY = GROUND_Y - 96;
        bricks.push(
          { x: shelfX, y: shelfY, w: TILE, h: TILE },
          { x: shelfX + TILE, y: shelfY, w: TILE, h: TILE },
          { x: shelfX + TILE * 2, y: shelfY, w: TILE, h: TILE }
        );
        worldCoins.push({ x: shelfX + TILE + 7, y: shelfY - 32, collected: false });
      }
      cursorX = gateX + 260;
    } else if (theme === 'underground') {
      const shelfX = gateX + 44;
      const shelfY = GROUND_Y - 88;
      bricks.push(
        { x: shelfX, y: shelfY, w: TILE, h: TILE },
        { x: shelfX + TILE, y: shelfY, w: TILE, h: TILE },
        { x: shelfX + TILE * 2, y: shelfY, w: TILE, h: TILE }
      );
      worldCoins.push(
        { x: shelfX + 7, y: shelfY - 32, collected: false },
        { x: shelfX + TILE + 7, y: shelfY - 32, collected: false },
        { x: shelfX + TILE * 2 + 7, y: shelfY - 32, collected: false }
      );
      const pipeX = gateX + 170;
      const pipeH = i % 2 === 0 ? 64 : 50;
      pipes.push({ x: pipeX, y: GROUND_Y - pipeH, w: 48, h: pipeH, isBonus: false, bonusUsed: false });
      cursorX = gateX + 280;
    } else if (theme === 'sky') {
      const stepX = gateX + 54;
      const stepY = floorY - (i % 2 === 0 ? 22 : -14);
      bridges.push({ x: stepX, y: stepY, w: 128, h: 20, withPillars: true });
      worldCoins.push(
        { x: stepX + 20, y: stepY - 36, collected: false },
        { x: stepX + 56, y: stepY - 52, collected: false },
        { x: stepX + 92, y: stepY - 36, collected: false }
      );
      cursorX = gateX + 264;
    } else if (theme === 'castle') {
      const walkStart = gateX - 24;
      groundSpans.push({ x: walkStart, w: 120 });
      const miniPitX = walkStart + 120;
      lavaPits.push({ x: miniPitX, y: GROUND_Y + 8, w: 72, h: 56 });
      bricks.push({ x: miniPitX + 20, y: GROUND_Y - 40, w: TILE, h: TILE });
      worldCoins.push(
        { x: miniPitX + 12, y: GROUND_Y - 82, collected: false },
        { x: miniPitX + 42, y: GROUND_Y - 82, collected: false }
      );
      groundSpans.push({ x: miniPitX + 72, w: 120 });
      torches.push({ x: miniPitX + 124, y: 290 });
      cursorX = gateX + 288;
    }
  }

  const flagpoleX = cursorX + 136;
  const worldWidth = flagpoleX + 340;
  let goalFloorY = GROUND_Y;
  let bowser = null;

  if (theme === 'overworld' || theme === 'underground') {
    groundSpans.push({ x: 0, w: worldWidth + 64 });
  } else if (theme === 'sky') {
    goalFloorY = 436;
    bridges.push({ x: cursorX - 28, y: goalFloorY, w: 420, h: 26, withPillars: true });
  } else if (theme === 'castle') {
    groundSpans.push({ x: cursorX - 24, w: worldWidth - cursorX + 120 });
    torches.push({ x: flagpoleX - 60, y: 270 }, { x: flagpoleX + 56, y: 270 });
    // World 1-4 Bowser Boss guarding the Castle Axe!
    bowser = {
      x: flagpoleX - 108,
      yBase: GROUND_Y,
      hp: 3,
      maxHp: 3,
      hurtTimer: 0,
      defeated: false,
    };
  }

  return {
    levelId,
    theme,
    hasCeiling: meta.hasCeiling,
    goalType: meta.goalType,
    topic,
    difficulty,
    worldWidth,
    groundY: GROUND_Y,
    goalFloorY,
    spawnX,
    spawnY,
    flagpoleX,
    bowser,
    groundSpans,
    stations,
    pipes,
    bricks,
    bushes,
    bridges,
    lavaPits,
    torches,
    worldCoins,
  };
}

export function updateUnsolvedStationsDifficulty(level, newDifficulty) {
  level.difficulty = newDifficulty;
  const used = new Set();
  for (const station of level.stations) {
    if (station.solved) continue;
    const targetTopic = (level.topic === 'mixed' || level.topic === 'custom')
      ? ALL_CORE_TOPICS[station.index % ALL_CORE_TOPICS.length]
      : level.topic;
    let fresh = generateTask(targetTopic, newDifficulty);
    let tries = 0;
    while (used.has(fresh.prompt.de) && tries < 8) {
      fresh = generateTask(targetTopic, newDifficulty);
      tries++;
    }
    used.add(fresh.prompt.de);
    station.task = fresh;
    station.blocks.forEach((b, idx) => {
      b.choice = fresh.choices[idx];
      b.isCorrect = fresh.choices[idx] === fresh.correctAnswer;
      b.state = 'idle';
      b.bumpY = 0;
      b.bumpVel = 0;
    });
    station.critters.forEach((cr, idx) => {
      cr.choice = fresh.choices[idx];
      cr.isCorrect = fresh.choices[idx] === fresh.correctAnswer;
      cr.state = 'idle';
    });
  }
}
