// Level table: each garden is bigger, holds more keys, and wakes its
// moth wardens sooner, so difficulty rises for a readable reason.

export const LEVELS = [
  {
    name: 'LEVEL 1 · FIRST GARDEN',
    size: 21,
    braid: 14,
    keys: 2,
    wardens: 2,
    wardenSpeed: 0.55, // cells per player step budget tick
    wakeRadius: 7,
    hearts: 3,
    flares: 2,
    portals: true,
  },
  {
    name: 'LEVEL 2 · SUNKEN GARDEN',
    size: 27,
    braid: 20,
    keys: 3,
    wardens: 3,
    wardenSpeed: 0.6,
    wakeRadius: 9,
    hearts: 3,
    flares: 2,
    portals: true,
  },
  {
    name: 'LEVEL 3 · LUMENFALL DEEP',
    size: 33,
    braid: 26,
    keys: 3,
    wardens: 3,
    wardenSpeed: 0.62,
    wakeRadius: 10,
    hearts: 3,
    flares: 3,
    portals: true,
  },
];

export function levelConfig(levelNumber) {
  return LEVELS[Math.min(LEVELS.length, Math.max(1, levelNumber)) - 1];
}

// Keys sit along the solution route at these fractions, so collecting
// them is the run, not a detour away from it.
export function keyFractions(keyCount) {
  if (keyCount <= 2) return [0.3, 0.62];
  return [0.24, 0.5, 0.76];
}
