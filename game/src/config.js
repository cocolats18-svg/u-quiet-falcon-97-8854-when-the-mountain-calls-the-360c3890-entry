// Every tuning number and colour for When the Mountain Calls, in one place.
// The map is a fixed grid of characters; the renderer scales the text, so no
// rule below depends on the window size.
export const COLS = 64;
export const ROWS = 30;

// The pass is nine regions in a 3x3 grid. Sector borders sit at these lines.
export const SECTOR_X = [21, 42];
export const SECTOR_Y = [10, 20];

export const REGION_NAMES = [
  'Trailhead', 'Pine Steps', 'Goat Track',
  'The Chasm', 'Lantern Cave', 'Scree Field',
  'Old Shrine', 'Wind Gap', 'The Summit',
];

export const PLAYER = { maxHp: 20, minHit: 3, maxHit: 6, restHeal: 1 };

export const MONSTERS = {
  goat: { glyph: 'g', name: 'a mountain goat', hp: 4, dmg: 1, xp: 1 },
  wolf: { glyph: 'w', name: 'a grey wolf', hp: 6, dmg: 2, xp: 2 },
  brigand: { glyph: 'b', name: 'a pass brigand', hp: 8, dmg: 3, xp: 3 },
};

export const GEAR = {
  rope: { glyph: '!', name: 'rope', blurb: 'Rope — cross the chasm' },
  lantern: { glyph: '!', name: 'lantern', blurb: 'Lantern — enter the dark cave' },
  charm: { glyph: '!', name: 'charm', blurb: 'Charm — turn the beast' },
};

export const PALETTE = {
  bg: '#141210',
  panel: '#1e1a16',
  panelEdge: '#4a3f30',
  text: '#e8dcc3',
  muted: '#9a8d74',
  accent: '#e0a83c',
  rock: '#7d7468',
  trail: '#b39b6d',
  scree: '#8f8578',
  pine: '#5d8a4a',
  chasm: '#4a7fa5',
  dark: '#3a3340',
  shrine: '#e0a83c',
  player: '#ffd23f',
  monster: '#e5534b',
  beast: '#ff7a3c',
  gear: '#4fc3f7',
  rubble: '#a05a3c',
  good: '#7bc96f',
  bad: '#e5534b',
};

export const FONT = '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';
