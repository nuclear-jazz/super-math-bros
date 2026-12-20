import { TILE } from './sprites.js';
import { ALL_CORE_TOPICS, generateTaskBatch, generateTask } from './mathEngine.js';

export const CANVAS_W = 960;
export const CANVAS_H = 540;
export const GROUND_Y = CANVAS_H - TILE * 2; // 476
export const STATION_COUNT = 8;

export function buildWorldLevel(topic, difficulty) {
  const tasks = generateTaskBatch(topic, difficulty, STATION_COUNT);
  const stations = [];
  const pipes = [];
  const bricks = [];
  const bushes = [];
  const worldCoins = [];

  let cursorX = 320;

  // Decorative opening bush
  bushes.push({ x: 96, puffs: 3 });

  for (let i = 0; i < STATION_COUNT; i++) {
    const task = tasks[i];
    const stationCenterX = cursorX + 160;
    const blockY = GROUND_Y - 122; // Easy jump height to bonk from ground
    const spacing = 124; // Wide spacing so hero never hits two blocks at once

    const blocks = task.choices.map((choice, idx) => ({
      x: stationCenterX + (idx - 1) * spacing - TILE / 2,
      y: blockY,
      w: TILE,
      h: TILE,
      choice,
      isCorrect: choice === task.correctAnswer,
      state: 'idle', // 'idle' | 'correct' | 'wrong' | 'dimmed'
      bumpY: 0,
      bumpVel: 0,
    }));

    // Gate sits just after the 3 blocks and lowers/opens once solved
    const gateX = stationCenterX + 216;

    stations.push({
      index: i,
      startX: cursorX - 30,
      centerX: stationCenterX,
      gateX,
      task,
      solved: false,
      wrongAttempts: 0,
      blocks,
    });

    // Decorative ground bush beneath station
    bushes.push({ x: stationCenterX - 180, puffs: 2 });

    // Add a fun retro pipe + optional brick platform + collectible coins between stations
    const pipeX = gateX + 74;
    const pipeH = i % 2 === 0 ? 54 : 68;
    pipes.push({
      x: pipeX,
      y: GROUND_Y - pipeH,
      w: 48,
      h: pipeH,
    });

    // Collectible floating coins arcing over the pipe
    worldCoins.push(
      { x: pipeX - 14, y: GROUND_Y - pipeH - 46, collected: false },
      { x: pipeX + 15, y: GROUND_Y - pipeH - 64, collected: false },
      { x: pipeX + 44, y: GROUND_Y - pipeH - 46, collected: false }
    );

    // Occasional elevated brick shelf between stations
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
  }

  const flagpoleX = cursorX + 120;
  const worldWidth = flagpoleX + 340;

  return {
    topic,
    difficulty,
    worldWidth,
    groundY: GROUND_Y,
    flagpoleX,
    stations,
    pipes,
    bricks,
    bushes,
    worldCoins,
  };
}

/**
 * Updates all unsolved stations immediately when the player switches difficulty live in-game.
 */
export function updateUnsolvedStationsDifficulty(level, newDifficulty) {
  level.difficulty = newDifficulty;
  const used = new Set();
  for (const station of level.stations) {
    if (station.solved) continue;
    const targetTopic = level.topic === 'mixed'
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
  }
}
