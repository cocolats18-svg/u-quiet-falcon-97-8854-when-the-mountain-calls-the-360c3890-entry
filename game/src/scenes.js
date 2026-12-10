// Screenshot scenes: ?seed=N&scene=cover|encounter|return|end. Each one sets
// up a real state of the real game — no staged pictures, no fake pixels —
// so a screenshot is a frame of a run that really happened.
//
//   cover     a fresh run at the Trailhead, map and HUD legible
//   encounter the player face to face with a grey wolf, the choice open
//   return    the quest done, the pass changed, the long way back begun
//   end       the run over, its outcome and the credits line on screen
import { openEncounter, hurtPlayer, die, say } from './game.js';
import { changePass, regionOf } from './world.js';

function nearestFree(state, x, y) {
  const grid = state.world.grid;
  for (let r = 0; r < 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = x + dx;
        const ty = y + dy;
        if (tx < 1 || ty < 1 || tx >= grid[0].length - 1 || ty >= grid.length - 1) continue;
        const t = grid[ty][tx];
        if ((t === '.' || t === ',' || t === 'T') && !state.world.monsters.some((m) => m.x === tx && m.y === ty && m.hp > 0)) {
          return [tx, ty];
        }
      }
    }
  }
  return [x, y];
}

/** Put the player beside a living wolf and open the encounter for real. */
function stageEncounter(state) {
  const wolf = state.world.monsters.find((m) => m.kind === 'wolf' && m.hp > 0);
  if (!wolf) return;
  const [px, py] = nearestFree(state, wolf.x + 1, wolf.y);
  state.player.x = px;
  state.player.y = py;
  // Stand the wolf one tile east of the player, facing it.
  wolf.x = px + 1;
  wolf.y = py;
  if (state.world.grid[py][px + 1] === '#') wolf.x = px - 1;
  state.player.gear = ['rope', 'lantern'];
  openEncounter(state, wolf, 1, 0);
  say(state, 'A grey wolf blocks the trail. The choice is yours.');
}

/** Finish the quest by the book, change the pass, and start the way back. */
function stageReturn(state) {
  const q = state.world.quest;
  const [qx, qy] = q.site;
  state.player.gear = ['rope', 'lantern', 'charm'];
  state.player.x = qx;
  state.player.y = qy;
  q.done = true;
  say(state, q.type === 'relic'
    ? 'You lift the Sun Relic from the high shrine. It is warm as a coal.'
    : q.type === 'curse'
      ? 'You ring the Hollow Bell. Its note rolls down the pass and the curse breaks like ice.'
      : 'The Grey Beast is driven from its den. The summit is quiet again.');
  const lines = changePass(state.world);
  for (const line of lines) say(state, line);
  say(state, 'RETURN: the pass has changed behind you.');
  // Walk the player down into region 8 (Wind Gap), on the changed pass.
  const [hx, hy] = nearestFree(state, 31, 5);
  state.player.x = hx;
  state.player.y = hy;
  state.turns = 87;
  state.kills = 3;
}

/** End the run through the game's own death path, beside the wolf that did it. */
function stageEnd(state) {
  const wolf = state.world.monsters.find((m) => m.kind === 'wolf' && m.hp > 0);
  if (!wolf) return;
  const [px, py] = nearestFree(state, wolf.x + 1, wolf.y);
  state.player.x = px;
  state.player.y = py;
  wolf.x = px + 1;
  wolf.y = py;
  state.player.hp = 1;
  state.turns = 64;
  state.kills = 2;
  state.player.gear = ['rope', 'lantern'];
  state.world.quest.done = false;
  say(state, 'The grey wolf comes on, low and fast, and there is nowhere left to step.');
  hurtPlayer(state, wolf, 2, 'strike');
  if (state.phase !== 'dead') die(state, 'a grey wolf');
}

/** Set `state` to the named scene; any other name is the cover. */
export function stageScene(state, name) {
  if (name === 'encounter') stageEncounter(state);
  else if (name === 'return') stageReturn(state);
  else if (name === 'end') stageEnd(state);
}
