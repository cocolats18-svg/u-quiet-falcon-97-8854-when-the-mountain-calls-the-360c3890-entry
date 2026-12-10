// Boot: read ?seed=N&scene=cover|encounter|return|end, start the run,
// stage the scene, draw it, and wire the keyboard.
import { newGame } from './game.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { stageScene } from './scenes.js';

const params = new URLSearchParams(location.search);
const seedText = params.get('seed');
const seed = seedText === null || seedText === '' ? 20261211 : Number(seedText) >>> 0;
const scene = params.get('scene') || 'cover';

let state = newGame(Number.isFinite(seed) ? seed : 20261211);
stageScene(state, scene);
render(state);
bindInput(
  () => state,
  (next) => { state = next; },
  () => render(state),
);

// The page's own state, for the screenshot driver and for anyone testing:
// window.__mountain is the live run, so a key press can be checked.
window.__mountain = {
  get state() { return state; },
  get scene() { return scene; },
};
