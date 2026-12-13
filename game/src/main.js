import { cellIndex, openNeighbours, shortestPath } from './maze.js';
import { banishWarden, stunWardens, tickWardens } from './wardens.js';
import { drawGame, sceneCellAt } from './render.js';
import { bindInput } from './input.js';
import { playClear, playFlare, playHurt, playKey, playPortal, playStep } from './audio.js';
import { applyShotState } from './shots.js';
import { createLevel, revealAround, setBanner } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get('seed') || 20261213) >>> 0;

let state = createLevel(1, baseSeed);
const shot = params.get('shot');
if (shot) {
  state = applyShotState(shot, baseSeed, { createLevel, revealAround, setBanner });
} else {
  state.mode = 'title';
}

function moveFoxTo(next) {
  state.fox.cell = next;
  state.steps++;
  state.score += 2;
  revealAround(state, next);
  playStep();

  for (const key of state.keys) {
    if (!key.taken && key.cell === next) {
      key.taken = true;
      state.score += 300;
      playKey();
      const left = state.keys.filter((k) => !k.taken).length;
      setBanner(
        state,
        left ? `KEY FOUND — ${left} TO GO` : 'ALL KEYS — EXIT OPEN!',
        left ? 'THE CORAL GATE IS STILL CHAINED' : 'RUN FOR THE CORAL GATE',
      );
    }
  }

  if (state.portalCooldown > 0) state.portalCooldown--;
  const portalAt = state.portals.indexOf(next);
  if (portalAt >= 0 && state.portalCooldown === 0 && state.portals.length === 2) {
    const other = state.portals[1 - portalAt];
    state.fox.cell = other;
    state.portalCooldown = 4;
    revealAround(state, other);
    playPortal();
    setBanner(state, 'PORTAL!', 'THE ROUTE JUST CHANGED');
  }

  if (state.invuln > 0) state.invuln--;
  const caught = tickWardens(state);
  if (caught.length && state.invuln === 0 && state.mode === 'play') {
    state.hearts--;
    state.invuln = 12;
    playHurt();
    banishWarden(caught[0]);
    if (state.hearts <= 0) {
      state.mode = 'over';
      setBanner(state, 'THE MOTHS WIN', 'PRESS R TO TRY THE GARDEN AGAIN', 9999);
    } else {
      setBanner(state, 'CAUGHT! −1 HEART', 'A WRONG TURN COSTS — FLARE WITH SPACE');
    }
  }

  if (state.fox.cell === state.exit && state.keys.every((k) => k.taken) && state.mode === 'play') {
    state.mode = 'clear';
    const bonus = Math.max(0, 1200 - state.steps * 2 - Math.floor(state.seconds) * 3) + state.hearts * 200;
    state.score += bonus;
    playClear();
    setBanner(
      state,
      state.level >= 3 ? 'LUMENFALL SAVED ★★★' : 'LEVEL CLEAR ★★★',
      `TIME ${Math.floor(state.seconds)}s · ${state.steps} STEPS · ENTER FOR NEXT GARDEN`,
      9999,
    );
  }
}

function tryDirection({ dx, dy }) {
  if (state.mode !== 'play') return;
  const x = state.fox.cell % state.size;
  const y = Math.floor(state.fox.cell / state.size);
  const nx = x + dx;
  const ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= state.size || ny >= state.size) return;
  const next = cellIndex(state.size, nx, ny);
  if (!openNeighbours(state.walls, state.size, state.fox.cell).includes(next)) return;
  state.walkQueue = [];
  moveFoxTo(next);
}

function useFlare() {
  if (state.mode !== 'play' || state.flares <= 0) return;
  state.flares--;
  state.flareFx = 18;
  const stunned = stunWardens(state.wardens, 14);
  playFlare();
  setBanner(state, 'FLARE BURST!', stunned ? `${stunned} WARDEN${stunned === 1 ? '' : 'S'} STUNNED — RUN` : 'THE GARDEN LIGHTS UP');
}

function confirm() {
  if (state.mode === 'title') {
    state.mode = 'play';
  } else if (state.mode === 'clear') {
    const nextLevel = state.level >= 3 ? 1 : state.level + 1;
    const score = nextLevel === 1 ? 0 : state.score;
    state = createLevel(nextLevel, baseSeed);
    state.score = score;
  } else if (state.mode === 'over') {
    state = createLevel(state.level, baseSeed);
  }
}

bindInput(canvas, {
  onDirection: tryDirection,
  onFlare: useFlare,
  onRestart: () => { state = createLevel(state.level, baseSeed); },
  onPause: () => {
    if (state.mode === 'play') { state.mode = 'paused'; setBanner(state, 'PAUSED', 'PRESS P TO KEEP RUNNING', 9999); }
    else if (state.mode === 'paused') { state.mode = 'play'; state.banner = ''; }
  },
  onConfirm: confirm,
  onClick: (px, py) => {
    if (state.mode !== 'play') { confirm(); return; }
    const target = sceneCellAt(state, px, py);
    if (target < 0) return;
    const path = shortestPath(state.walls, state.size, state.fox.cell, target);
    state.walkQueue = path.slice(1);
  },
});

setInterval(() => {
  if (state.mode !== 'play') return;
  state.seconds += 0.25;
  if (state.bannerTicks > 0 && --state.bannerTicks === 0 && state.mode === 'play') {
    state.banner = '';
    state.bannerSub = '';
  }
  if (state.flareFx > 0) state.flareFx--;
}, 250);

setInterval(() => {
  if (state.mode !== 'play' || !state.walkQueue.length) return;
  moveFoxTo(state.walkQueue.shift());
}, 170);

function frame(nowMs) {
  drawGame(ctx, state, shot ? 1200 : nowMs);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
