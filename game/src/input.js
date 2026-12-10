// Keyboard turns: arrows or WASD to move, . to wait, R to rest, 1-4 to
// answer an encounter, R to climb again after the run ends.
import { movePlayer, waitTurn, resolveEncounter, newGame, PHASE_ENCOUNTER, PHASE_DEAD, PHASE_WON } from './game.js';

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

const CHOICES = { 1: 'fight', 2: 'sneak', 3: 'gear', 4: 'retreat' };

/**
 * Wire the keyboard to a state object. `onChange` runs after every handled
 * key so the caller can redraw. Returns a function that swaps in a fresh
 * state (used by the restart key).
 */
export function bindInput(getState, setState, onChange) {
  document.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (state.phase === PHASE_ENCOUNTER) {
      const choice = CHOICES[key];
      if (choice) {
        event.preventDefault();
        resolveEncounter(state, choice);
        onChange();
      }
      return;
    }
    if (state.phase === PHASE_DEAD || state.phase === PHASE_WON) {
      if (key === 'r' || key === 'R') {
        event.preventDefault();
        setState(newGame(state.seed));
        onChange();
      }
      return;
    }
    const move = MOVES[key];
    if (move) {
      event.preventDefault();
      movePlayer(state, move[0], move[1]);
      onChange();
      return;
    }
    if (key === '.' || key === ' ') {
      event.preventDefault();
      waitTurn(state, false);
      onChange();
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      waitTurn(state, true);
      onChange();
    }
  });

  // The encounter panel is clickable too: each choice is a button.
  document.getElementById('encounter').addEventListener('click', (event) => {
    const state = getState();
    if (state.phase !== PHASE_ENCOUNTER) return;
    const choiceEl = event.target.closest('[data-choice]');
    if (!choiceEl) return;
    resolveEncounter(state, choiceEl.dataset.choice);
    onChange();
  });
}
