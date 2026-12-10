// What the player sees: the ASCII map, the HUD panel naming the seed, the
// region, the quest, the clue and the gear, the log, the encounter panel and
// the run's end. Everything is plain DOM text — no canvas, no network.
import { COLS, ROWS, PALETTE, MONSTERS, REGION_NAMES } from './config.js';
import { regionOf, regionName, seenTile } from './world.js';
import { region, gearNames, PHASE_ENCOUNTER, PHASE_DEAD, PHASE_WON } from './game.js';

const TILE_CLASS = {
  '#': 'rock', '.': 'trail', ',': 'scree', T: 'pine', '~': 'chasm',
  ':': 'dark', '*': 'shrine', '%': 'rubble', ' ': 'dark',
};

function esc(ch) {
  return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch;
}

/** The map as coloured spans, one line per row. */
function mapHtml(state) {
  const world = state.world;
  const p = state.player;
  const monsters = new Map();
  for (const m of world.monsters) {
    if (m.hp > 0) monsters.set(`${m.x},${m.y}`, m);
  }
  const gear = new Map();
  for (const g of world.gear) {
    if (!g.taken) gear.set(`${g.x},${g.y}`, g);
  }
  const [qx, qy] = world.quest.site;
  const lines = [];
  for (let y = 0; y < ROWS; y++) {
    let line = '';
    for (let x = 0; x < COLS; x++) {
      let ch = seenTile(world, x, y, p.gear);
      let cls = TILE_CLASS[ch] || 'trail';
      if (x === qx && y === qy && !world.quest.done) {
        ch = '*';
        cls = 'shrine';
      }
      const g = gear.get(`${x},${y}`);
      if (g) {
        ch = '!';
        cls = 'gear';
      }
      const m = monsters.get(`${x},${y}`);
      if (m) {
        ch = m.kind === 'beast' ? 'B' : MONSTERS[m.kind].glyph;
        cls = m.kind === 'beast' ? 'beast' : 'monster';
      }
      if (x === p.x && y === p.y) {
        ch = '@';
        cls = 'player';
      }
      line += `<span class="${cls}">${esc(ch)}</span>`;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

/** The 3x3 region minimap, with the player's region lit. The top row is
 * regions 7-9 (the climb), the bottom row 1-3 (the Trailhead). */
function minimap(state) {
  const here = region(state);
  const rows = [];
  for (let r = 2; r >= 0; r--) {
    let row = '';
    for (let c = 0; c < 3; c++) {
      const n = r * 3 + c + 1;
      row += n === here ? `[${n}]` : ` ${n} `;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

function gearLine(state) {
  if (state.player.gear.length === 0) return 'Gear: none yet — the pass hides a rope, a lantern and a charm.';
  return `Gear: ${state.player.gear.join(' · ')}`;
}

/** The encounter panel's four choices, each with its honest cost. */
function encounterHtml(state) {
  const enc = state.encounter;
  if (!enc) return '';
  const m = enc.monster;
  const s = m.kind === 'beast'
    ? { name: 'the Grey Beast', hp: m.maxHp, dmg: 4 }
    : MONSTERS[m.kind];
  const hasCharm = state.player.gear.includes('charm');
  const hasLantern = state.player.gear.includes('lantern');
  const hasRope = state.player.gear.includes('rope');
  const gearHelp = m.kind === 'beast' && hasCharm
    ? 'Charm: turn the beast away, unharmed.'
    : hasLantern
      ? 'Lantern: blind it with light — it flees.'
      : hasRope
        ? 'Rope: snare its leg and step around it.'
        : 'Gear: you carry nothing that helps here — a wasted turn and a free hit.';
  return `
<div class="enc-title">ENCOUNTER — ${s.name.toUpperCase()} (HP ${m.hp}/${s.hp})</div>
<div class="enc-sub">An ordinary creature of the pass blocks the trail. Choose — each choice costs something different.</div>
<div class="enc-choice" data-choice="fight"><b>1 — FIGHT</b> <span>Strike for 3–6 damage. It hits back for ${s.dmg} if it lives.</span></div>
<div class="enc-choice" data-choice="sneak"><b>2 — SNEAK</b> <span>65% to slip past free. Fail, and it strikes you as you stumble.</span></div>
<div class="enc-choice" data-choice="gear"><b>3 — USE GEAR</b> <span>${gearHelp}</span></div>
<div class="enc-choice" data-choice="retreat"><b>4 — RETREAT</b> <span>Give ground, step back. Half the time it lands a parting blow (-1 HP).</span></div>
<div class="enc-keys">Press 1 / 2 / 3 / 4 — or click a choice.</div>`;
}

/** The run's end: its outcome, plainly, with the credits line. */
function endHtml(state) {
  const o = state.outcome;
  if (!o) return '';
  const title = o.result === 'won' ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN CLAIMS YOU';
  return `
<div class="end-title">${title}</div>
<div class="end-text">${o.text}</div>
<div class="end-stats">Turns ${o.turns} · Kills ${state.kills} · Region ${o.region} (${regionName(o.region)}) · Seed ${state.seed}</div>
<div class="end-credits">When the Mountain Calls — an original ASCII roguelike by Ziggy (cocolats). All art is original ASCII; no itch.io art used.</div>
<div class="end-keys">Press R to climb again (same seed, a fresh run).</div>`;
}

/** Redraw everything from the state. */
export function render(state) {
  const world = state.world;
  const r = region(state);
  document.getElementById('map').innerHTML = mapHtml(state);
  document.getElementById('hud-seed').textContent = `Seed: ${state.seed}`;
  document.getElementById('hud-region').textContent = `Region: ${r} / 9 — ${regionName(r)}`;
  document.getElementById('hud-quest').textContent = `Quest: ${world.quest.title}${world.quest.done ? ' — DONE, head home!' : ''}`;
  document.getElementById('hud-clue').textContent = `Clue: ${world.quest.clue}`;
  document.getElementById('hud-gear').textContent = gearLine(state);
  document.getElementById('hud-hp').textContent = `HP: ${state.player.hp} / 20`;
  document.getElementById('hud-turns').textContent = `Turns: ${state.turns} · Kills: ${state.kills}`;
  document.getElementById('hud-minimap').textContent = minimap(state);
  document.getElementById('hud-return').textContent = world.passChanged
    ? 'RETURN: the pass has changed behind you — the old trail collapsed, a rockfall blocks the east cut, a goat-track opened west.'
    : 'The pass waits. The way back will not be the way up.';
  const logEl = document.getElementById('log');
  logEl.textContent = state.log.slice(-6).join('\n');
  const encEl = document.getElementById('encounter');
  if (state.phase === PHASE_ENCOUNTER) {
    encEl.innerHTML = encounterHtml(state);
    encEl.classList.remove('hidden');
  } else {
    encEl.classList.add('hidden');
    encEl.innerHTML = '';
  }
  const endEl = document.getElementById('endscreen');
  if (state.phase === PHASE_DEAD || state.phase === PHASE_WON) {
    endEl.innerHTML = endHtml(state);
    endEl.classList.remove('hidden');
  } else {
    endEl.classList.add('hidden');
    endEl.innerHTML = '';
  }
  document.getElementById('status').textContent =
    `Region ${r} of 9, ${regionName(r)}. HP ${state.player.hp}. ${world.quest.title}. ${gearNames(state)}.`;
}
