// The seeded mountain pass: nine connected regions, one quest per seed, the
// gear that gates its dangers, and the pass as it changes behind you.
//
// Terrain glyphs: '#' rock, '.' trail, ',' scree, 'T' pine, '~' chasm,
// ':' dark cave floor, '*' the quest shrine, '%' rubble from a collapse.
import { COLS, ROWS, SECTOR_X, SECTOR_Y, REGION_NAMES, GEAR } from './config.js';
import { makeRng, rollInt, pick, shuffle } from './rng.js';

/** Which of the nine regions a tile belongs to (1-9). Row 1 is the bottom
 * row — the Trailhead is region 1, the Summit region 9 — so the numbers
 * climb as the player climbs. */
export function regionOf(x, y) {
  const cx = x < SECTOR_X[0] ? 0 : x < SECTOR_X[1] ? 1 : 2;
  const cy = y < SECTOR_Y[0] ? 2 : y < SECTOR_Y[1] ? 1 : 0;
  return cy * 3 + cx + 1;
}

export function regionName(n) {
  return REGION_NAMES[n - 1];
}

/** Tiles of one region, in reading order, for placement. */
function regionTiles(region) {
  const x0 = region % 3 === 1 ? 1 : region % 3 === 2 ? SECTOR_X[0] + 1 : SECTOR_X[1] + 1;
  const x1 = region % 3 === 1 ? SECTOR_X[0] - 1 : region % 3 === 2 ? SECTOR_X[1] - 1 : COLS - 2;
  const y0 = region >= 7 ? 1 : region >= 4 ? SECTOR_Y[0] + 1 : SECTOR_Y[1] + 1;
  const y1 = region >= 7 ? SECTOR_Y[0] - 1 : region >= 4 ? SECTOR_Y[1] - 1 : ROWS - 2;
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
}

const QUESTS = [
  {
    type: 'relic',
    title: 'Recover the Sun Relic',
    goal: 'Take the Sun Relic from the high shrine, then walk back to the Trailhead.',
    clue: 'The Sun Relic rests in the high shrine, region 9. The dark cave below it swallows light — carry a lantern. The chasm cuts the middle of the pass — carry a rope.',
    needs: ['lantern', 'rope'],
  },
  {
    type: 'curse',
    title: 'Break the Curse of the Hollow Bell',
    goal: 'Ring the Hollow Bell in the dark cave, then walk back to the Trailhead.',
    clue: 'The Hollow Bell hangs in the dark cave, region 5. No light reaches it — carry a lantern. The chasm cuts the middle of the pass — carry a rope.',
    needs: ['lantern', 'rope'],
  },
  {
    type: 'beast',
    title: 'Drive Out the Grey Beast',
    goal: 'Drive the Grey Beast from its den on the summit, then walk back to the Trailhead.',
    clue: 'The Grey Beast dens on the summit, region 9. A charm turns it — carry one. The chasm cuts the middle of the pass — carry a rope.',
    needs: ['charm', 'rope'],
  },
];

/**
 * Build the pass for a seed. Returns the world: the tile grid, the quest,
 * the gear caches, the quest site, the monsters, and the trailhead.
 */
export function generateWorld(seed) {
  const rng = makeRng(seed);
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
      row.push(x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 ? '#' : '.');
    }
    grid.push(row);
  }

  // Rock clusters: the mountain's bones, kept off the trailhead corner.
  for (let i = 0; i < 26; i++) {
    const cx = rollInt(rng, 3, COLS - 4);
    const cy = rollInt(rng, 3, ROWS - 4);
    if (regionOf(cx, cy) === 1) continue;
    const r = rollInt(rng, 1, 3);
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1) continue;
        if (Math.abs(x - cx) + Math.abs(y - cy) <= r && rng() < 0.8) grid[y][x] = '#';
      }
    }
  }

  // Scree and pines, for texture and cover.
  for (let i = 0; i < 90; i++) {
    const x = rollInt(rng, 1, COLS - 2);
    const y = rollInt(rng, 1, ROWS - 2);
    if (grid[y][x] === '.') grid[y][x] = rng() < 0.6 ? ',' : 'T';
  }

  // The winding trail: sector centres from the Trailhead (region 1) to the
  // Summit (region 9), cleared through rock so the nine regions connect.
  const centres = [
    [10, 24], [31, 24], [52, 24],
    [10, 15], [31, 15], [52, 15],
    [10, 5], [31, 5], [52, 5],
  ];
  const trail = [];
  const carve = (x, y) => {
    if (x < 1 || y < 1 || x >= COLS - 1 || y >= ROWS - 1) return;
    if (grid[y][x] !== '*') grid[y][x] = '.';
    trail.push([x, y]);
  };
  const walkTo = (ax, ay, bx, by) => {
    let x = ax;
    let y = ay;
    while (x !== bx) {
      carve(x, y);
      x += bx > x ? 1 : -1;
    }
    while (y !== by) {
      carve(x, y);
      y += by > y ? 1 : -1;
    }
    carve(bx, by);
  };
  // Serpentine order: bottom row left to right, middle right to left, top left to right.
  const order = [centres[0], centres[1], centres[2], centres[5], centres[4], centres[3], centres[6], centres[7], centres[8]];
  for (let i = 0; i < order.length - 1; i++) walkTo(order[i][0], order[i][1], order[i + 1][0], order[i + 1][1]);
  // Spurs: the Trailhead to the trail's start, and the trail to each quest
  // site, so the run is always winnable from where it begins.
  walkTo(5, 25, centres[0][0], centres[0][1]);
  walkTo(centres[8][0], centres[8][1], 56, 4);
  walkTo(centres[4][0], centres[4][1], 36, 14);

  // The chasm: a band of deep water-cut rock across the middle of the pass,
  // crossed only with a rope. The direct trail runs straight through it.
  for (let y = 10; y <= 19; y++) {
    for (let x = 24; x <= 27; x++) {
      if (grid[y][x] === '.') grid[y][x] = '~';
    }
  }

  // The dark cave: region 5's heart, floor of ':' that swallows the light.
  for (let y = 12; y <= 17; y++) {
    for (let x = 33; x <= 40; x++) {
      if (grid[y][x] === '.' || grid[y][x] === ',') grid[y][x] = ':';
    }
  }

  // The quest: one per seed, its site on the summit (or in the cave).
  const quest = QUESTS[seed % 3];
  const site = quest.type === 'curse' ? [36, 14] : [56, 4];
  grid[site[1]][site[0]] = '*';

  // Gear caches, seeded into the early regions so the pass can be crossed.
  const gearSpots = shuffle(rng, regionTiles(2).concat(regionTiles(3), regionTiles(7)));
  const gear = [];
  const gearPlan = [
    { kind: 'rope', region: 2 },
    { kind: 'lantern', region: 3 },
    { kind: 'charm', region: 7 },
  ];
  for (const plan of gearPlan) {
    let spot = null;
    for (const [x, y] of gearSpots) {
      if (regionOf(x, y) === plan.region && grid[y][x] === '.') {
        spot = [x, y];
        break;
      }
    }
    if (spot) {
      gear.push({ kind: plan.kind, x: spot[0], y: spot[1], taken: false });
      grid[spot[1]][spot[0]] = GEAR[plan.kind].glyph;
    }
  }

  // Ordinary monsters of the pass, kept off the trailhead and the trail's start.
  const kinds = ['goat', 'goat', 'wolf', 'wolf', 'wolf', 'brigand', 'brigand', 'goat', 'wolf', 'brigand'];
  const monsters = [];
  for (const kind of kinds) {
    for (let tries = 0; tries < 40; tries++) {
      const x = rollInt(rng, 2, COLS - 3);
      const y = rollInt(rng, 2, ROWS - 3);
      const t = grid[y][x];
      if ((t === '.' || t === ',' || t === 'T') && regionOf(x, y) !== 1 && !monsters.some((m) => m.x === x && m.y === y)) {
        monsters.push({ kind, x, y, hp: 0, id: monsters.length });
        break;
      }
    }
  }
  // The Grey Beast dens beside the shrine when the quest is a beast.
  if (quest.type === 'beast') {
    monsters.push({ kind: 'beast', x: site[0] - 1, y: site[1], hp: 0, id: monsters.length });
  }

  return {
    seed,
    grid,
    trail,
    quest: { ...quest, done: false, site },
    gear,
    monsters,
    trailhead: [5, 25],
    passChanged: false,
    changes: [],
    rng,
  };
}

/** Whether a tile can be stepped on, given the gear carried. */
export function canEnter(world, x, y, gearCarried) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return { ok: false, why: 'The mountain ends there.' };
  const t = world.grid[y][x];
  if (t === '#') return { ok: false, why: 'Rock. No way through.' };
  if (t === '%') return { ok: false, why: 'Rubble from the collapse. No way through.' };
  if (t === '~' && !gearCarried.includes('rope')) {
    return { ok: false, why: 'A chasm. You need a rope to cross.' };
  }
  if (t === ':' && !gearCarried.includes('lantern')) {
    return { ok: false, why: 'Dark cave. You need a lantern to enter.' };
  }
  return { ok: true, why: '' };
}

/** The tile as the player sees it: the cave is black without a lantern. */
export function seenTile(world, x, y, gearCarried) {
  const t = world.grid[y][x];
  if (t === ':' && !gearCarried.includes('lantern')) return ' ';
  return t;
}

/**
 * The pass, changed behind you: once the quest is done and you turn back,
 * the old trail collapses, rockfall blocks a cut, and a goat-track opens
 * where there was rock. Returns the lines that describe what changed.
 */
export function changePass(world) {
  if (world.passChanged) return [];
  world.passChanged = true;
  const rng = world.rng;
  const lines = [];
  // Collapse: three stretches of the old trail become rock and rubble.
  const mid = world.trail.filter(([x, y]) => regionOf(x, y) >= 4 && regionOf(x, y) <= 6);
  const picks = shuffle(rng, mid).slice(0, 9);
  for (const [x, y] of picks) {
    if (world.grid[y][x] === '.') {
      world.grid[y][x] = rng() < 0.5 ? '#' : '%';
    }
  }
  lines.push('The old trail collapsed behind you — rock and rubble where you walked.');
  // Rockfall: a fresh fall blocks the east cut through the Scree Field.
  let falls = 0;
  for (const [x, y] of shuffle(rng, regionTiles(6))) {
    if (falls >= 4) break;
    if (world.grid[y][x] === '.') {
      world.grid[y][x] = '%';
      falls++;
    }
  }
  lines.push('A new rockfall blocks the east cut through the Scree Field.');
  // A goat-track opens: a gap carved through rock on the west side.
  let opened = 0;
  for (let y = 12; y <= 17 && opened < 3; y++) {
    if (world.grid[y][18] === '#') {
      world.grid[y][18] = '.';
      opened++;
    }
  }
  if (opened > 0) lines.push('A goat-track has opened through the rock on the west side — a new way down.');
  world.changes = lines;
  return lines;
}
