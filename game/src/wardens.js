// Moth wardens: they sleep until the fox comes near, then hunt along
// shortest paths. A flare burst stuns them; a catch costs a heart.

import { cellIndex, openNeighbours, shortestPath } from './maze.js';

export function createWardens(config, size, solution, walls) {
  const spots = [0.45, 0.65, 0.82, 0.55];
  const wardens = [];
  const onSolution = new Set(solution);
  for (let i = 0; i < config.wardens; i++) {
    const anchor = solution[Math.floor(solution.length * spots[i % spots.length])];
    // Sleep just off the solution route: they hunt when woken, but the
    // route itself is never a guaranteed head-on collision.
    const at = openNeighbours(walls, size, anchor).find((c) => !onSolution.has(c)) ?? anchor;
    wardens.push({
      cell: at,
      home: at,
      awake: false,
      stunnedTicks: 0,
      moveBudget: 0,
      phase: i * 1.7,
    });
  }
  return wardens;
}

export function stunWardens(wardens, ticks) {
  let stunned = 0;
  for (const warden of wardens) {
    if (warden.awake) {
      warden.stunnedTicks = Math.max(warden.stunnedTicks, ticks);
      stunned++;
    }
  }
  return stunned;
}

export function banishWarden(warden) {
  warden.cell = warden.home;
  warden.awake = false;
  warden.stunnedTicks = 0;
  warden.moveBudget = 0;
}

// One simulation tick. Returns wardens that caught the fox this tick.
export function tickWardens(state) {
  const { config, walls, size, fox, wardens } = state;
  const caught = [];
  for (const warden of wardens) {
    if (warden.stunnedTicks > 0) {
      warden.stunnedTicks--;
      continue;
    }
    const path = shortestPath(walls, size, warden.cell, fox.cell);
    const distance = path.length - 1;
    if (!warden.awake && distance <= config.wakeRadius) warden.awake = true;
    if (!warden.awake) continue;
    warden.moveBudget += config.wardenSpeed;
    while (warden.moveBudget >= 1 && path.length > 1) {
      warden.moveBudget -= 1;
      warden.cell = path[1];
      if (warden.cell === fox.cell) caught.push(warden);
      break;
    }
    if (warden.cell === fox.cell && !caught.includes(warden)) caught.push(warden);
  }
  return caught;
}

export function wardenHomeCell(size) {
  return cellIndex(size, size - 1, size - 1);
}
