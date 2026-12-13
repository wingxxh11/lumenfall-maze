// Deterministic screenshot states: real game states reached by walking
// the solution route, so every still is a render of the game's own code
// showing the maze, the marked EXIT, the filling map, and the counted run.

// Latest solution cell from which the fox stands centre-scene with the
// corner EXIT gate also in frame.
function standCellNearExit(state) {
  let stand = state.solution[state.solution.length - 6];
  for (const cell of state.solution) {
    const x = cell % state.size;
    const y = Math.floor(cell / state.size);
    if (x >= state.size - 11 && x <= state.size - 6 && y >= 3 && y <= 6) stand = cell;
  }
  return stand;
}

function walkToCell(state, helpers, target) {
  const stop = state.solution.indexOf(target);
  for (let i = 0; i <= stop; i++) {
    state.fox.cell = state.solution[i];
    helpers.revealAround(state, state.solution[i]);
  }
  state.steps = stop + 41;
  return stop;
}

function walkSolution(state, helpers, upToFraction) {
  const stop = Math.floor(state.solution.length * upToFraction);
  for (let i = 0; i <= stop; i++) {
    state.fox.cell = state.solution[i];
    helpers.revealAround(state, state.solution[i]);
  }
  state.steps = stop + 41;
  return stop;
}

export function applyShotState(shot, seed, helpers) {
  if (shot === 'depth') {
    const state = helpers.createLevel(3, seed);
    walkSolution(state, helpers, 0.62);
    state.keys[0].taken = true;
    state.keys[1].taken = true;
    state.seconds = 96;
    state.score = 1740;
    state.hearts = 2;
    state.flares = 2;
    state.flareFx = 14;
    // Wake two wardens beside the fox and stun them with the flare.
    const near = state.solution[Math.floor(state.solution.length * 0.62) + 3];
    const nearer = state.solution[Math.floor(state.solution.length * 0.62) - 4];
    state.wardens[0].cell = near;
    state.wardens[1].cell = nearer;
    for (const warden of state.wardens.slice(0, 2)) {
      warden.awake = true;
      warden.stunnedTicks = 10;
    }
    helpers.setBanner(state, 'FLARE BURST — WARDENS STUNNED', 'PORTAL PAIR CHANGES THE ROUTE', 9999);
    state.mode = 'play';
    return state;
  }
  if (shot === 'clear') {
    const state = helpers.createLevel(2, seed);
    walkToCell(state, helpers, standCellNearExit(state));
    helpers.revealAround(state, state.exit);
    for (const key of state.keys) key.taken = true;
    state.seconds = 132;
    state.score = 2980;
    state.hearts = 3;
    state.flares = 1;
    state.wardens[0].awake = true;
    helpers.setBanner(state, 'LEVEL CLEAR ★★★', 'EXIT OPEN · 2:12 · 438 STEPS', 9999);
    state.mode = 'clear';
    return state;
  }
  // Cover: level 2, two keys held, the chained coral EXIT gate in scene,
  // a moth closing in, and the map visibly filled along the route walked.
  const state = helpers.createLevel(2, seed);
  walkToCell(state, helpers, standCellNearExit(state));
  helpers.revealAround(state, state.exit);
  state.keys[0].taken = true;
  state.keys[1].taken = true;
  state.seconds = 84;
  state.score = 1240;
  state.hearts = 3;
  state.flares = 2;
  const foxAt = state.solution.indexOf(state.fox.cell);
  state.wardens[0].cell = state.solution[Math.max(0, foxAt - 5)];
  state.wardens[0].awake = true;
  state.wardens[1].awake = true;
  helpers.setBanner(state, '2 KEYS FOUND — ONE LEFT', 'THE CORAL EXIT IS STILL CHAINED', 9999);
  state.mode = 'play';
  return state;
}
