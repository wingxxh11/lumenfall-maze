// Level state construction: maze, keys on the solution route, wardens,
// the portal pair, and the explored set the map fills from.

import { braidMaze, cellIndex, generateMaze, openNeighbours, pathFraction, shortestPath, visibleCells } from './maze.js';
import { keyFractions, levelConfig } from './levels.js';
import { createWardens } from './wardens.js';

export function findPortalCells(walls, size, solution) {
  const onSolution = new Set(solution);
  const portals = [];
  for (const fraction of [0.34, 0.8]) {
    const anchor = pathFraction(solution, fraction);
    const offPath = openNeighbours(walls, size, anchor).find((c) => !onSolution.has(c));
    portals.push(offPath ?? anchor);
  }
  return portals;
}

export function revealAround(state, cell) {
  for (const seen of visibleCells(state.walls, state.size, cell, 4)) {
    state.explored.add(seen);
  }
}

export function setBanner(state, banner, bannerSub = '', ticks = 26) {
  state.banner = banner;
  state.bannerSub = bannerSub;
  state.bannerTicks = ticks;
}

export function createLevel(level, seed) {
  const config = levelConfig(level);
  const size = config.size;
  const walls = braidMaze(generateMaze(size, seed + level * 7919), size, config.braid, seed + level);
  const start = cellIndex(size, 0, size - 1);
  const exit = cellIndex(size, size - 2, 1);
  const solution = shortestPath(walls, size, start, exit);
  const state = {
    level,
    config,
    size,
    walls,
    solution,
    start,
    exit,
    fox: { cell: start },
    keys: keyFractions(config.keys).map((f) => ({ cell: pathFraction(solution, f), taken: false })),
    wardens: createWardens(config, size, solution, walls),
    portals: config.portals ? findPortalCells(walls, size, solution) : [],
    explored: new Set(),
    steps: 0,
    seconds: 0,
    hearts: config.hearts,
    flares: config.flares,
    score: 0,
    banner: '',
    bannerSub: '',
    bannerTicks: 0,
    flareFx: 0,
    invuln: 0,
    mode: 'play',
    walkQueue: [],
    portalCooldown: 0,
  };
  revealAround(state, start);
  return state;
}
