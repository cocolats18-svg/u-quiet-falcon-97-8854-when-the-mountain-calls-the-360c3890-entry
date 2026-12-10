// The run itself: one @ adventurer, keyboard turns, encounters with a real
// choice, gear that gates danger, a pass that changes on the way back, and
// death ending the run with its outcome reported.
import { COLS, ROWS, PLAYER, MONSTERS } from './config.js';
import { generateWorld, regionOf, regionName, canEnter, changePass } from './world.js';
import { rollInt, pick } from './rng.js';

export const PHASE_PLAY = 'play';
export const PHASE_ENCOUNTER = 'encounter';
export const PHASE_DEAD = 'dead';
export const PHASE_WON = 'won';

/** A fresh run for a seed. */
export function newGame(seed) {
  const world = generateWorld(seed);
  const [sx, sy] = world.trailhead;
  const state = {
    seed,
    world,
    player: { x: sx, y: sy, hp: PLAYER.maxHp, gear: [] },
    turns: 0,
    kills: 0,
    phase: PHASE_PLAY,
    encounter: null,
    log: [],
    outcome: null,
    lastMove: null,
  };
  for (const m of world.monsters) {
    const base = MONSTERS[m.kind] || { hp: 12, dmg: 4 };
    m.hp = base.hp;
    m.maxHp = base.hp;
  }
  say(state, `Seed ${seed}. ${world.quest.title}.`);
  say(state, `Clue: ${world.quest.clue}`);
  say(state, 'Arrows / WASD to move. . to wait, R to rest. Bump a creature to meet it.');
  return state;
}

/** Append a line to the run's log, newest last, capped at the last few. */
export function say(state, text) {
  state.log.push(text);
  if (state.log.length > 200) state.log.splice(0, state.log.length - 200);
}

export function region(state) {
  return regionOf(state.player.x, state.player.y);
}

export function gearNames(state) {
  return state.player.gear.length === 0 ? 'none' : state.player.gear.join(', ');
}

function monsterAt(state, x, y) {
  return state.world.monsters.find((m) => m.x === x && m.y === y && m.hp > 0);
}

function statsOf(monster) {
  if (monster.kind === 'beast') return { glyph: 'B', name: 'the Grey Beast', hp: monster.maxHp, dmg: 4 };
  return MONSTERS[monster.kind];
}

/** Move the player one step, or open an encounter when bumping a creature. */
export function movePlayer(state, dx, dy) {
  if (state.phase !== PHASE_PLAY) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const foe = monsterAt(state, nx, ny);
  if (foe) {
    openEncounter(state, foe, dx, dy);
    return;
  }
  const check = canEnter(state.world, nx, ny, state.player.gear);
  if (!check.ok) {
    say(state, check.why);
    return;
  }
  state.player.x = nx;
  state.player.y = ny;
  state.lastMove = [dx, dy];
  afterPlayerStep(state);
}

/** Wait a turn, or rest to recover 1 HP. */
export function waitTurn(state, rest) {
  if (state.phase !== PHASE_PLAY) return;
  if (rest && state.player.hp < PLAYER.maxHp) {
    state.player.hp = Math.min(PLAYER.maxHp, state.player.hp + PLAYER.restHeal);
    say(state, 'You rest a moment and catch your breath. (+1 HP)');
  } else if (rest) {
    say(state, 'You are already hale. You wait.');
  } else {
    say(state, 'You wait, listening to the mountain.');
  }
  afterPlayerStep(state);
}

/** Everything that follows a player turn: pickups, the quest site, monsters. */
function afterPlayerStep(state) {
  state.turns++;
  const p = state.player;
  // Gear on the ground.
  for (const g of state.world.gear) {
    if (!g.taken && g.x === p.x && g.y === p.y) {
      g.taken = true;
      p.gear.push(g.kind);
      state.world.grid[p.y][p.x] = '.';
      say(state, `You pick up the ${g.kind}. (${g.kind === 'rope' ? 'The chasm can be crossed.' : g.kind === 'lantern' ? 'The dark cave can be entered.' : 'It will turn the Grey Beast.'})`);
    }
  }
  // The quest site.
  const [qx, qy] = state.world.quest.site;
  if (!state.world.quest.done && p.x === qx && p.y === qy) {
    completeQuest(state);
  }
  // The way home: the Trailhead, quest done, ends the run in victory.
  if (state.world.quest.done && p.x === state.world.trailhead[0] && p.y === state.world.trailhead[1] && state.turns > 1) {
    winRun(state);
    return;
  }
  monstersAct(state);
}

function completeQuest(state) {
  const q = state.world.quest;
  q.done = true;
  if (q.type === 'relic') say(state, 'You lift the Sun Relic from the high shrine. It is warm as a coal. Now — back down to the Trailhead.');
  if (q.type === 'curse') say(state, 'You ring the Hollow Bell. Its note rolls down the pass and the curse breaks like ice. Now — back down to the Trailhead.');
  if (q.type === 'beast') say(state, 'The Grey Beast is driven from its den. The summit is quiet again. Now — back down to the Trailhead.');
  const lines = changePass(state.world);
  for (const line of lines) say(state, line);
  say(state, 'RETURN: the pass has changed behind you.');
}

/** Each living monster steps toward the player, or wanders, then strikes if close. `skipId` is a monster that already acted this turn (the one just met in an encounter). */
function monstersAct(state, skipId = -1) {
  const rng = state.world.rng;
  const p = state.player;
  for (const m of state.world.monsters) {
    if (m.hp <= 0 || m.id === skipId || state.phase !== PHASE_PLAY) continue;
    const dist = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
    if (dist === 1) {
      hurtPlayer(state, m, statsOf(m).dmg, 'strike');
      if (state.phase !== PHASE_PLAY) return;
      continue;
    }
    let dx = 0;
    let dy = 0;
    if (dist <= 8) {
      dx = Math.sign(p.x - m.x);
      dy = Math.sign(p.y - m.y);
      if (rng() < 0.5) dy = 0;
      else dx = 0;
    } else {
      const step = pick(rng, [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]);
      dx = step[0];
      dy = step[1];
    }
    const nx = m.x + dx;
    const ny = m.y + dy;
    if (dx === 0 && dy === 0) continue;
    if (nx === p.x && ny === p.y) continue;
    if (monsterAt(state, nx, ny)) continue;
    const t = state.world.grid[ny] && state.world.grid[ny][nx];
    if (t === '#' || t === '%' || t === '~' || t === ':') continue;
    m.x = nx;
    m.y = ny;
    if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1) {
      hurtPlayer(state, m, statsOf(m).dmg, 'strike');
      if (state.phase !== PHASE_PLAY) return;
    }
  }
}

/** A monster's hit lands on the player; death ends the run. */
export function hurtPlayer(state, monster, dmg, verb) {
  const s = statsOf(monster);
  state.player.hp -= dmg;
  say(state, `${s.name} ${verb === 'strike' ? 'strikes' : 'hits'} you for ${dmg} HP. (${Math.max(0, state.player.hp)}/${PLAYER.maxHp})`);
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    die(state, s.name);
  }
}

/** Death ends the run and reports its outcome. */
export function die(state, cause) {
  state.phase = PHASE_DEAD;
  state.outcome = {
    result: 'dead',
    cause,
    region: region(state),
    turns: state.turns,
    questDone: state.world.quest.done,
    text: `You died in region ${region(state)} (${regionName(region(state))}), ${state.turns} turns in, slain by ${cause}. ${state.world.quest.done ? 'The quest was done — but the mountain kept you anyway.' : `The quest was unfinished: ${state.world.quest.title}.`}`,
  };
  say(state, `You fall. The mountain keeps you. (${state.outcome.text})`);
}

function winRun(state) {
  state.phase = PHASE_WON;
  state.outcome = {
    result: 'won',
    cause: null,
    region: 1,
    turns: state.turns,
    questDone: true,
    text: `You walk out of the pass alive, ${state.turns} turns after you went in, the quest done: ${state.world.quest.title}. The mountain lets you go.`,
  };
  say(state, state.outcome.text);
}

// ---------------------------------------------------------------- encounters

/** Open the encounter panel for an ordinary creature of the pass. */
export function openEncounter(state, monster, dx = 0, dy = 0) {
  const s = statsOf(monster);
  state.phase = PHASE_ENCOUNTER;
  state.encounter = { monster, id: monster.id, dx, dy };
  say(state, `${s.name} blocks the way! (HP ${monster.hp}) — choose: fight, sneak, use gear, or retreat.`);
}

/**
 * Resolve the open encounter. Each choice is a real tactical trade:
 * fight risks HP for a kill; sneak is free when it works and costly when it
 * fails; gear spends nothing but needs the right tool; retreat is safe but
 * costs ground and a parting blow.
 */
export function resolveEncounter(state, choice) {
  if (state.phase !== PHASE_ENCOUNTER || !state.encounter) return;
  const rng = state.world.rng;
  const m = state.encounter.monster;
  const s = statsOf(m);
  const p = state.player;

  if (choice === 'fight') {
    const hit = rollInt(rng, PLAYER.minHit, PLAYER.maxHit);
    m.hp -= hit;
    say(state, `You strike ${s.name} for ${hit} damage.`);
    if (m.hp <= 0) {
      state.kills++;
      say(state, `${s.name} falls. The way is open.`);
      closeEncounter(state);
      afterPlayerStep(state);
      return;
    }
    say(state, `${s.name} has ${m.hp} HP left and lashes back.`);
    hurtPlayer(state, m, s.dmg, 'strike');
    if (state.phase === PHASE_DEAD) return;
    closeEncounter(state);
    monstersAct(state, m.id);
    return;
  }

  if (choice === 'sneak') {
    if (rng() < 0.65) {
      // Slip past: the player takes the monster's tile and the monster
      // sidesteps to free ground, so the sneak really is free.
      const mx = m.x;
      const my = m.y;
      let sidestep = null;
      for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const tx = mx + sx;
        const ty = my + sy;
        if ((tx === state.player.x && ty === state.player.y) || monsterAt(state, tx, ty)) continue;
        const t = state.world.grid[ty] && state.world.grid[ty][tx];
        if (t === '.' || t === ',' || t === 'T') {
          sidestep = [tx, ty];
          break;
        }
      }
      if (sidestep) {
        m.x = sidestep[0];
        m.y = sidestep[1];
        state.player.x = mx;
        state.player.y = my;
        state.lastMove = [state.encounter.dx, state.encounter.dy];
        say(state, `You slip past ${s.name} in the scree, unseen. No blood, no noise.`);
      } else {
        say(state, `You slip past ${s.name}, unseen — but there is nowhere to step, so you hold still.`);
      }
      closeEncounter(state);
      state.turns++;
      monstersAct(state, m.id);
    } else {
      say(state, `You step on loose stone — ${s.name} hears you and strikes as you stumble past.`);
      hurtPlayer(state, m, s.dmg, 'strike');
      if (state.phase === PHASE_DEAD) return;
      closeEncounter(state);
      state.turns++;
      monstersAct(state, m.id);
    }
    return;
  }

  if (choice === 'gear') {
    if (m.kind === 'beast' && p.gear.includes('charm')) {
      say(state, 'You hold up the charm. The Grey Beast snorts, turns, and pads away into the mist. The den is yours.');
      m.hp = 0;
      state.kills++;
      closeEncounter(state);
      afterPlayerStep(state);
      return;
    }
    if (p.gear.includes('lantern')) {
      say(state, `You swing the lantern into ${s.name}'s eyes. Blinded, it yelps and bolts down the slope.`);
      m.hp = 0;
      state.kills++;
      closeEncounter(state);
      afterPlayerStep(state);
      return;
    }
    if (p.gear.includes('rope')) {
      say(state, `You snare ${s.name}'s leg with the rope and it crashes into the scree, winded. You step around it.`);
      m.hp = Math.max(1, m.hp - 2);
      closeEncounter(state);
      afterPlayerStep(state);
      return;
    }
    say(state, 'You carry no gear that helps here. The choice is wasted — the creature closes in.');
    hurtPlayer(state, m, s.dmg, 'strike');
    if (state.phase === PHASE_DEAD) return;
    closeEncounter(state);
    state.turns++;
    monstersAct(state, m.id);
    return;
  }

  if (choice === 'retreat') {
    // Step back the way you came, if you can; a parting blow may land.
    const [bx, by] = state.lastMove ? [-state.lastMove[0], -state.lastMove[1]] : [0, 1];
    const nx = p.x + bx;
    const ny = p.y + by;
    const back = canEnter(state.world, nx, ny, p.gear);
    if (back.ok && !monsterAt(state, nx, ny)) {
      p.x = nx;
      p.y = ny;
      say(state, 'You give ground and step back down the trail.');
    } else {
      say(state, 'No room to step back — you hold your ground instead.');
    }
    if (rng() < 0.5) {
      hurtPlayer(state, m, 1, 'strike');
      if (state.phase === PHASE_DEAD) return;
      say(state, 'A parting blow catches you as you pull away. (-1 HP)');
    }
    closeEncounter(state);
    state.turns++;
    monstersAct(state, m.id);
    return;
  }
}

function closeEncounter(state) {
  state.phase = PHASE_PLAY;
  state.encounter = null;
}
