// Maze generation and pathfinding: a carved perfect maze, lightly braided
// so a hunted player always has a second way out of a dead end.

import { makeRandom, shuffleWith } from './random.js';

// Wall bits per cell.
export const WALL_N = 1;
export const WALL_E = 2;
export const WALL_S = 4;
export const WALL_W = 8;

export const DIRECTIONS = [
  { dx: 0, dy: -1, wall: WALL_N, opposite: WALL_S, name: 'north' },
  { dx: 1, dy: 0, wall: WALL_E, opposite: WALL_W, name: 'east' },
  { dx: 0, dy: 1, wall: WALL_S, opposite: WALL_N, name: 'south' },
  { dx: -1, dy: 0, wall: WALL_W, opposite: WALL_E, name: 'west' },
];

export function cellIndex(size, x, y) {
  return y * size + x;
}

export function cellXY(size, cell) {
  return { x: cell % size, y: Math.floor(cell / size) };
}

export function generateMaze(size, seed) {
  const random = makeRandom(seed);
  const walls = new Uint8Array(size * size).fill(15);
  const visited = new Uint8Array(size * size);
  const stack = [cellIndex(size, 0, size - 1)];
  visited[stack[0]] = 1;
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const { x, y } = cellXY(size, cell);
    const options = DIRECTIONS.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < size && ny < size &&
        !visited[cellIndex(size, nx, ny)];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(random() * options.length)];
    const next = cellIndex(size, x + dir.dx, y + dir.dy);
    walls[cell] &= ~dir.wall;
    walls[next] &= ~dir.opposite;
    visited[next] = 1;
    stack.push(next);
  }
  return walls;
}

// Knock out a few extra walls so loops exist: wrong turns cost time and
// hearts, never a guaranteed cornering.
export function braidMaze(walls, size, braidCount, seed) {
  const random = makeRandom(seed ^ 0x9e3779b9);
  const candidates = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = cellIndex(size, x, y);
      for (const dir of DIRECTIONS) {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        if (walls[cell] & dir.wall) candidates.push([cell, dir]);
      }
    }
  }
  for (const [cell, dir] of shuffleWith(random, candidates).slice(0, braidCount)) {
    const { x, y } = cellXY(size, cell);
    const next = cellIndex(size, x + dir.dx, y + dir.dy);
    walls[cell] &= ~dir.wall;
    walls[next] &= ~dir.opposite;
  }
  return walls;
}

export function openNeighbours(walls, size, cell) {
  const { x, y } = cellXY(size, cell);
  const out = [];
  for (const dir of DIRECTIONS) {
    if (walls[cell] & dir.wall) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    out.push(cellIndex(size, nx, ny));
  }
  return out;
}

export function shortestPath(walls, size, from, to) {
  if (from === to) return [from];
  const prev = new Int32Array(size * size).fill(-1);
  const queue = [from];
  prev[from] = from;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of openNeighbours(walls, size, cell)) {
      if (prev[next] !== -1) continue;
      prev[next] = cell;
      if (next === to) {
        const path = [to];
        let at = to;
        while (at !== from) {
          at = prev[at];
          path.push(at);
        }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return [];
}

export function pathFraction(path, fraction) {
  const at = Math.min(path.length - 1, Math.max(0, Math.floor(path.length * fraction)));
  return path[at];
}

// Cells a player standing on `cell` can see: a soft radius through open
// corridors, used to fill the map as the run explores.
export function visibleCells(walls, size, cell, radius) {
  const seen = new Set([cell]);
  let frontier = [cell];
  for (let step = 0; step < radius; step++) {
    const nextFrontier = [];
    for (const at of frontier) {
      for (const next of openNeighbours(walls, size, at)) {
        if (seen.has(next)) continue;
        seen.add(next);
        nextFrontier.push(next);
      }
    }
    frontier = nextFrontier;
  }
  return seen;
}
