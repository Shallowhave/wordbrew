// Wordbrew's wiring: build the game, bind clicks and keys, run the
// timer, and paint through render(). A screenshot preset (?shot=) plays
// the real rules into a fixed state before the first paint.
import {
  brewWord,
  clearWord,
  createGame,
  pickTile,
  startRound,
  swirlTiles,
  tick,
  unpickTile,
} from './state.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { soundBrew, soundDud, soundPick, soundRecipe, toggleMute } from './sounds.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam)
  ? seedParam
  : Math.floor(Math.random() * 2147483647);
const game = createGame(seed);
applyShot(game, params.get('shot') || 'start');

let lastTick = Date.now();
setInterval(() => {
  if (game.phase !== 'playing') return;
  const now = Date.now();
  tick(game, (now - lastTick) / 1000);
  lastTick = now;
  render(game);
}, 250);

function afterBrew(result) {
  if (result.ok) {
    soundBrew();
    if (result.finished && result.finished.length > 0) soundRecipe();
  } else if (result.reason === 'lexicon' || result.reason === 'chain' || result.reason === 'short') {
    soundDud();
  }
  render(game);
}

document.getElementById('tile-grid').addEventListener('click', (event) => {
  const button = event.target.closest('.tile');
  if (!button) return;
  const index = Number(button.dataset.index);
  if (game.picked.includes(index)) {
    unpickTile(game, index);
  } else if (pickTile(game, index)) {
    soundPick();
  }
  render(game);
});

document.getElementById('brew-button').addEventListener('click', () => {
  afterBrew(brewWord(game));
});

document.getElementById('clear-button').addEventListener('click', () => {
  clearWord(game);
  render(game);
});

document.getElementById('swirl-button').addEventListener('click', () => {
  swirlTiles(game);
  render(game);
});

document.getElementById('start-button').addEventListener('click', () => {
  startRound(game);
  lastTick = Date.now();
  render(game);
});

document.getElementById('again-button').addEventListener('click', () => {
  window.location.href = window.location.pathname;
});

document.getElementById('mute-button').addEventListener('click', (event) => {
  const muted = toggleMute();
  event.currentTarget.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  event.currentTarget.setAttribute('aria-pressed', String(!muted));
});

document.addEventListener('keydown', (event) => {
  if (game.phase !== 'playing') return;
  if (event.key === 'Enter') {
    afterBrew(brewWord(game));
    return;
  }
  if (event.key === 'Backspace') {
    const last = game.picked[game.picked.length - 1];
    if (last !== undefined) unpickTile(game, last);
    render(game);
    return;
  }
  if (event.key === 'Escape') {
    clearWord(game);
    render(game);
    return;
  }
  if (/^[a-zA-Z]$/.test(event.key)) {
    const letter = event.key.toUpperCase();
    const index = game.tiles.findIndex(
      (tile, i) => tile.letter === letter && !game.picked.includes(i),
    );
    if (index >= 0 && pickTile(game, index)) soundPick();
    render(game);
  }
});

render(game);
