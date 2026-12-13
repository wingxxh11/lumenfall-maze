// Rendering: a zoomed scene with the fox large at centre on the left,
// the filling map board on the right, and a huge timed/counted HUD on
// top, so one still shows the whole game at thumbnail size.

import { WALL_E, WALL_N, WALL_S, WALL_W, cellXY } from './maze.js';

export const VIEW = {
  width: 1280,
  height: 720,
  hudHeight: 66,
  scene: { x: 8, y: 74, w: 816, h: 638 },
  panel: { x: 832, y: 74, w: 440, h: 638 },
  cellPx: 68,
};

const COLOURS = {
  bg: '#07131f',
  panel: '#0b2136',
  panelEdge: '#2b5a7d',
  floorA: '#123a4d',
  floorB: '#0f3245',
  wall: '#d9a441',
  wallDark: '#8a5a1d',
  wallTop: '#f2c96b',
  ink: '#f4ead2',
  dim: '#9fc3d8',
  mint: '#7fe7c4',
  coral: '#ff6b5e',
  gold: '#ffd94d',
  violet: '#b78cff',
  explored: '#e8b64c',
  unexplored: '#10283d',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#0a1e33';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LUMENFALL', 18, 34);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`LEVEL ${state.level}`, 300, 34);
  const taken = state.keys.filter((k) => k.taken).length;
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText(`KEYS ${taken}/${state.keys.length}`, 500, 34);
  for (let i = 0; i < state.keys.length; i++) {
    drawKeyIcon(ctx, 680 + i * 42, 34, 15, i < taken ? COLOURS.gold : '#43586b');
  }
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(formatTime(state.seconds), 860, 34);
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(`${state.steps} STEPS`, 1010, 34);
}

function drawKeyIcon(ctx, x, y, r, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(3, r * 0.32);
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.1, y);
  ctx.lineTo(x + r * 1.15, y);
  ctx.moveTo(x + r * 0.8, y);
  ctx.lineTo(x + r * 0.8, y + r * 0.55);
  ctx.moveTo(x + r * 1.15, y);
  ctx.lineTo(x + r * 1.15, y + r * 0.7);
  ctx.stroke();
}

function cameraFor(state) {
  const { scene, cellPx } = VIEW;
  const viewCols = scene.w / cellPx;
  const viewRows = scene.h / cellPx;
  const fox = cellXY(state.size, state.fox.cell);
  const camX = Math.min(Math.max(fox.x + 0.5 - viewCols / 2, 0), Math.max(0, state.size - viewCols));
  const camY = Math.min(Math.max(fox.y + 0.5 - viewRows / 2, 0), Math.max(0, state.size - viewRows));
  return { camX, camY, viewCols, viewRows };
}

export function sceneCellAt(state, px, py) {
  const { scene, cellPx } = VIEW;
  if (px < scene.x || py < scene.y || px > scene.x + scene.w || py > scene.y + scene.h) return -1;
  const { camX, camY } = cameraFor(state);
  const cx = Math.floor(camX + (px - scene.x) / cellPx);
  const cy = Math.floor(camY + (py - scene.y) / cellPx);
  if (cx < 0 || cy < 0 || cx >= state.size || cy >= state.size) return -1;
  return cy * state.size + cx;
}

function drawScene(ctx, state, nowMs) {
  const { scene, cellPx } = VIEW;
  const { camX, camY } = cameraFor(state);
  ctx.save();
  roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 14);
  ctx.clip();
  ctx.fillStyle = COLOURS.floorB;
  ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
  const toPx = (cx, cy) => ({
    x: scene.x + (cx - camX) * cellPx,
    y: scene.y + (cy - camY) * cellPx,
  });
  const x0 = Math.max(0, Math.floor(camX));
  const y0 = Math.max(0, Math.floor(camY));
  const x1 = Math.min(state.size - 1, Math.ceil(camX + scene.w / cellPx));
  const y1 = Math.min(state.size - 1, Math.ceil(camY + scene.h / cellPx));

  // Floor tiles, explored ground glowing warmer than the unknown.
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const cell = cy * state.size + cx;
      const { x, y } = toPx(cx, cy);
      ctx.fillStyle = (cx + cy) % 2 ? COLOURS.floorA : COLOURS.floorB;
      ctx.fillRect(x, y, cellPx, cellPx);
      if (state.explored.has(cell)) {
        ctx.fillStyle = 'rgba(232,182,76,0.16)';
        ctx.fillRect(x, y, cellPx, cellPx);
      }
    }
  }

  // Portals: a violet pair that changes the route.
  for (const portal of state.portals) {
    const { x: cx, y: cy } = cellXY(state.size, portal);
    if (cx < x0 || cx > x1 || cy < y0 || cy > y1) continue;
    const { x, y } = toPx(cx, cy);
    const pulse = 1 + Math.sin(nowMs / 280) * 0.08;
    ctx.strokeStyle = COLOURS.violet;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(x + cellPx / 2, y + cellPx / 2, 24 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e2d4ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + cellPx / 2, y + cellPx / 2, 13 * pulse, 19 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLOURS.violet;
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PORTAL', x + cellPx / 2, y + cellPx - 4);
    ctx.textAlign = 'left';
  }

  // Keys worth finding.
  for (const key of state.keys) {
    if (key.taken) continue;
    const { x: cx, y: cy } = cellXY(state.size, key.cell);
    if (cx < x0 || cx > x1 || cy < y0 || cy > y1) continue;
    const { x, y } = toPx(cx, cy);
    const bob = Math.sin(nowMs / 320 + cx) * 4;
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath();
    ctx.arc(x + cellPx / 2, y + cellPx / 2 + bob, 27, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, x + cellPx / 2, y + cellPx / 2 + bob, 21, COLOURS.gold);
  }

  drawExitGate(ctx, state, toPx, x0, x1, y0, y1, nowMs);

  // Chunky gold walls that read instantly, even shrunk.
  ctx.lineCap = 'round';
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const walls = state.walls[cy * state.size + cx];
      const { x, y } = toPx(cx, cy);
      const segments = [];
      if (walls & WALL_N) segments.push([x, y, x + cellPx, y]);
      if (walls & WALL_S) segments.push([x, y + cellPx, x + cellPx, y + cellPx]);
      if (walls & WALL_W) segments.push([x, y, x, y + cellPx]);
      if (walls & WALL_E) segments.push([x + cellPx, y, x + cellPx, y + cellPx]);
      for (const [sx, sy, ex, ey] of segments) {
        ctx.strokeStyle = COLOURS.wallDark;
        ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = COLOURS.wall;
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = COLOURS.wallTop;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx, sy - 2); ctx.lineTo(ex, ey - 2); ctx.stroke();
      }
    }
  }

  for (const warden of state.wardens) {
    const { x: cx, y: cy } = cellXY(state.size, warden.cell);
    if (cx < x0 || cx > x1 || cy < y0 || cy > y1) continue;
    const { x, y } = toPx(cx, cy);
    drawWarden(ctx, x + cellPx / 2, y + cellPx / 2, warden, nowMs);
  }

  const fox = cellXY(state.size, state.fox.cell);
  const foxPx = toPx(fox.x, fox.y);
  if (state.flareFx > 0) {
    ctx.fillStyle = `rgba(255,240,170,${0.35 * (state.flareFx / 18)})`;
    ctx.beginPath();
    ctx.arc(foxPx.x + cellPx / 2, foxPx.y + cellPx / 2, 150 - state.flareFx * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFox(ctx, foxPx.x + cellPx / 2, foxPx.y + cellPx / 2, state, nowMs);

  // Exit direction arrow when the gate itself is off-scene.
  const exit = cellXY(state.size, state.exit);
  if (exit.x < x0 || exit.x > x1 || exit.y < y0 || exit.y > y1) {
    const angle = Math.atan2(exit.y - fox.y, exit.x - fox.x);
    const ax = scene.x + scene.w / 2 + Math.cos(angle) * (scene.w / 2 - 70);
    const ay = scene.y + scene.h / 2 + Math.sin(angle) * (scene.h / 2 - 60);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = COLOURS.coral;
    ctx.beginPath();
    ctx.moveTo(26, 0); ctx.lineTo(-14, -16); ctx.lineTo(-6, 0); ctx.lineTo(-14, 16);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = COLOURS.coral;
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', ax, ay - 30);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, scene.x, scene.y, scene.w, scene.h, 14);
  ctx.stroke();
}

function drawExitGate(ctx, state, toPx, x0, x1, y0, y1, nowMs) {
  const { cellPx } = VIEW;
  const { x: cx, y: cy } = cellXY(state.size, state.exit);
  if (cx < x0 || cx > x1 || cy < y0 || cy > y1) return;
  const { x, y } = toPx(cx, cy);
  const open = state.keys.every((k) => k.taken);
  const glow = open ? 0.45 + Math.sin(nowMs / 240) * 0.15 : 0.22;
  ctx.fillStyle = `rgba(255,107,94,${glow})`;
  ctx.beginPath();
  ctx.arc(x + cellPx / 2, y + cellPx / 2, 46, 0, Math.PI * 2);
  ctx.fill();
  // Arch gate.
  ctx.fillStyle = open ? '#ffb199' : '#c74a3f';
  roundRect(ctx, x + 10, y + 6, cellPx - 20, cellPx - 6, 20);
  ctx.fill();
  ctx.fillStyle = open ? '#fff3c4' : '#5e211c';
  roundRect(ctx, x + 20, y + 16, cellPx - 40, cellPx - 16, 14);
  ctx.fill();
  drawStar(ctx, x + cellPx / 2, y + 30, 13, COLOURS.gold);
  if (!open) {
    ctx.strokeStyle = '#d7dee8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 34); ctx.lineTo(x + cellPx - 14, y + 50);
    ctx.moveTo(x + cellPx - 14, y + 34); ctx.lineTo(x + 14, y + 50);
    ctx.stroke();
  }
  ctx.fillStyle = COLOURS.coral;
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'EXIT OPEN' : 'EXIT', x + cellPx / 2, cy <= 1 ? y + cellPx + 16 : y - 8);
  ctx.textAlign = 'left';
}

function drawStar(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.45 : r;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFox(ctx, x, y, state, nowMs) {
  const bob = Math.sin(nowMs / 260) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  if (state.invuln > 0 && Math.floor(nowMs / 120) % 2) ctx.globalAlpha = 0.45;
  // Lantern glow: the fox carries the light the map fills by.
  ctx.fillStyle = 'rgba(127,231,196,0.22)';
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
  // Ears.
  ctx.fillStyle = '#e8763a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 10, -18);
    ctx.lineTo(side * 26, -38);
    ctx.lineTo(side * 30, -12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd9b0';
    ctx.beginPath();
    ctx.moveTo(side * 16, -18);
    ctx.lineTo(side * 24, -30);
    ctx.lineTo(side * 26, -15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8763a';
  }
  // Face.
  ctx.fillStyle = '#f28c46';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff1dc';
  ctx.beginPath(); ctx.ellipse(0, 13, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes and nose.
  ctx.fillStyle = '#14202e';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * 10, -4, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(0, 9, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Mint scarf.
  ctx.fillStyle = COLOURS.mint;
  roundRect(ctx, -18, 20, 36, 10, 5); ctx.fill();
  ctx.restore();
}

function drawWarden(ctx, x, y, warden, nowMs) {
  const flap = Math.sin(nowMs / 150 + warden.phase) * 6;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = warden.awake ? '#8b5cf6' : '#5b4a86';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 20, -6 - flap * side * 0.4, 20, 12, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 16, 12, 15, 9, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3b2a63';
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = warden.stunnedTicks > 0 ? COLOURS.gold : '#ff5e5e';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * 5, -8, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (warden.stunnedTicks > 0) {
    drawStar(ctx, -14, -26, 8, COLOURS.gold);
    drawStar(ctx, 14, -30, 8, COLOURS.gold);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STUNNED', 0, 38);
    ctx.textAlign = 'left';
  } else if (!warden.awake) {
    ctx.fillStyle = COLOURS.dim;
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('z', 14, -20);
  }
  ctx.restore();
}

function drawBoard(ctx, state) {
  const { panel } = VIEW;
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.stroke();

  ctx.fillStyle = COLOURS.ink;
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('MAP — FILLS AS YOU GO', panel.x + 20, panel.y + 34);

  const mapSize = 400;
  const mapX = panel.x + 20;
  const mapY = panel.y + 52;
  const cell = mapSize / state.size;
  ctx.fillStyle = COLOURS.unexplored;
  ctx.fillRect(mapX, mapY, mapSize, mapSize);
  for (let cy = 0; cy < state.size; cy++) {
    for (let cx = 0; cx < state.size; cx++) {
      const at = cy * state.size + cx;
      if (!state.explored.has(at)) continue;
      ctx.fillStyle = COLOURS.explored;
      ctx.fillRect(mapX + cx * cell, mapY + cy * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Walls over the explored ground.
  ctx.strokeStyle = 'rgba(20,32,46,0.75)';
  ctx.lineWidth = Math.max(1.4, cell * 0.22);
  ctx.beginPath();
  for (let cy = 0; cy < state.size; cy++) {
    for (let cx = 0; cx < state.size; cx++) {
      const at = cy * state.size + cx;
      if (!state.explored.has(at)) continue;
      const walls = state.walls[at];
      const x = mapX + cx * cell;
      const y = mapY + cy * cell;
      if (walls & WALL_N) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
      if (walls & WALL_W) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
      if (walls & WALL_S) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
      if (walls & WALL_E) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    }
  }
  ctx.stroke();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX, mapY, mapSize, mapSize);

  const mark = (at, draw) => {
    const { x, y } = cellXY(state.size, at);
    draw(mapX + (x + 0.5) * cell, mapY + (y + 0.5) * cell);
  };
  for (const portal of state.portals) {
    mark(portal, (x, y) => {
      ctx.strokeStyle = COLOURS.violet;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, Math.max(6, cell * 0.45), 0, Math.PI * 2); ctx.stroke();
    });
  }
  for (const key of state.keys) {
    if (key.taken) continue;
    mark(key.cell, (x, y) => drawKeyIcon(ctx, x, y, Math.max(7, cell * 0.5), '#fff3c4'));
  }
  mark(state.exit, (x, y) => {
    ctx.fillStyle = 'rgba(255,107,94,0.35)';
    ctx.beginPath(); ctx.arc(x, y, Math.max(13, cell), 0, Math.PI * 2); ctx.fill();
    drawStar(ctx, x, y, Math.max(11, cell * 0.85), COLOURS.coral);
  });
  mark(state.fox.cell, (x, y) => {
    ctx.fillStyle = COLOURS.mint;
    ctx.beginPath(); ctx.arc(x, y, Math.max(7, cell * 0.55), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, Math.max(10, cell * 0.8), 0, Math.PI * 2); ctx.stroke();
  });

  const open = state.keys.every((k) => k.taken);
  const left = state.keys.filter((k) => !k.taken).length;
  let y = mapY + mapSize + 38;
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillStyle = open ? COLOURS.mint : COLOURS.coral;
  ctx.fillText(open ? 'EXIT OPEN — GO!' : `EXIT LOCKED · ${left} KEY${left === 1 ? '' : 'S'} LEFT`, panel.x + 20, y);
  y += 42;
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.ink;
  let hearts = '';
  for (let i = 0; i < state.config.hearts; i++) hearts += i < state.hearts ? '♥ ' : '♡ ';
  ctx.fillStyle = COLOURS.coral;
  ctx.fillText(hearts, panel.x + 20, y);
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText(`FLARE ×${state.flares}`, panel.x + 140, y);
  ctx.fillStyle = COLOURS.violet;
  ctx.fillText('PORTAL PAIR', panel.x + 272, y);
  y += 38;
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText(`SCORE ${state.score}`, panel.x + 20, y);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(state.config.name.split('· ')[1] || state.config.name, panel.x + 215, y);
  y += 34;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('WASD/CLICK · SPACE FLARE · R RETRY', panel.x + 20, y);
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { scene } = VIEW;
  const w = 560;
  const h = state.bannerSub ? 104 : 76;
  const x = scene.x + (scene.w - w) / 2;
  const y = scene.y + scene.h - h - 26;
  ctx.fillStyle = 'rgba(7,19,31,0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = COLOURS.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  let bannerSize = 42;
  ctx.font = `900 ${bannerSize}px system-ui, sans-serif`;
  while (ctx.measureText(state.banner).width > w - 48 && bannerSize > 22) {
    bannerSize -= 2;
    ctx.font = `900 ${bannerSize}px system-ui, sans-serif`;
  }
  ctx.fillText(state.banner, x + w / 2, y + 42);
  if (state.bannerSub) {
    ctx.fillStyle = COLOURS.ink;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(state.bannerSub, x + w / 2, y + 80);
  }
  ctx.textAlign = 'left';
}

export function drawGame(ctx, state, nowMs) {
  ctx.fillStyle = COLOURS.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHud(ctx, state);
  drawScene(ctx, state, nowMs);
  drawBoard(ctx, state);
  drawBanner(ctx, state);
  if (state.mode === 'title') {
    ctx.fillStyle = 'rgba(7,19,31,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.gold;
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText('LUMENFALL', VIEW.width / 2, 300);
    ctx.fillStyle = COLOURS.ink;
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText('Find the keys. Wake no moths. Reach the coral EXIT.', VIEW.width / 2, 356);
    ctx.fillStyle = COLOURS.mint;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.width / 2, 420);
    ctx.textAlign = 'left';
  }
}
