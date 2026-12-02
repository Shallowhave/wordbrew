// Wordbrew's rules, kept free of the DOM so the same logic runs in the
// browser and in a plain Node check. A game is nine letter tiles in a
// cauldron, a word built from them, and one twist: every brew after the
// first must carry the last letter of the brew before it, so each
// potion hands a letter to the next.
import { LETTER_BAG, RECIPES, POTION_COLORS, isWord, wordPoints } from './words.js';
import { mulberry32, pickWeighted, shuffleInPlace } from './random.js';

export const TILE_COUNT = 9;
export const ROUND_SECONDS = 150;
export const MIN_WORD = 3;

export function comboMultiplier(streak) {
  return Math.min(2.5, 1 + 0.25 * streak);
}

export function createGame(seed) {
  const rand = mulberry32(seed >>> 0);
  const tiles = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    tiles.push({ letter: pickWeighted(LETTER_BAG, rand), fresh: false });
  }
  const recipes = shuffleInPlace([...RECIPES], rand).slice(0, 3).map((r) => ({
    id: r.id,
    label: r.label,
    detail: r.detail,
    bonus: r.bonus,
    done: false,
  }));
  return {
    seed: seed >>> 0,
    rand,
    tiles,
    picked: [],
    brewed: [],
    recipes,
    score: 0,
    streak: 0,
    best: null,
    requiredStart: null,
    timeLeft: ROUND_SECONDS,
    phase: 'howto',
    message: '',
    messageKind: '',
    lastBrew: null,
    justBrewedAt: 0,
  };
}

export function currentWord(game) {
  return game.picked.map((i) => game.tiles[i].letter).join('');
}

export function pickTile(game, index) {
  if (game.phase !== 'playing') return false;
  if (game.picked.includes(index)) return false;
  game.picked.push(index);
  game.message = '';
  return true;
}

export function unpickTile(game, index) {
  const at = game.picked.indexOf(index);
  if (at < 0) return false;
  game.picked.splice(at, 1);
  return true;
}

export function clearWord(game) {
  game.picked = [];
  game.message = '';
}

export function swirlTiles(game) {
  if (game.phase !== 'playing') return;
  // Swirling does more than reorder: three fresh letters bubble up in
  // place of three unpicked ones, so a stuck chain can always be freed.
  const free = game.tiles.map((t, i) => i).filter((i) => !game.picked.includes(i));
  shuffleInPlace(free, game.rand);
  for (const i of free.slice(0, 3)) {
    game.tiles[i] = { letter: drawFreshLetter(game), fresh: true };
  }
  // A swirl never takes the chain letter away: if it is missing from the
  // board, one fresh tile carries it back in.
  if (game.requiredStart && !game.tiles.some((t) => t.letter === game.requiredStart)) {
    const at = free[0];
    game.tiles[at] = { letter: game.requiredStart, fresh: true };
  }
  game.message = 'The cauldron swirls — three fresh letters bubble up!';
  game.messageKind = 'info';
}

function drawFreshLetter(game) {
  return pickWeighted(LETTER_BAG, game.rand);
}

// Brew the word on the line. Returns { ok, points } and updates the game:
// points, streak, shelf, recipes, the chain letter and fresh tiles.
export function brewWord(game) {
  const word = currentWord(game);
  if (game.phase !== 'playing') return { ok: false, reason: 'not-playing' };
  if (word.length < MIN_WORD) {
    game.streak = 0;
    game.message = `Too short — brew at least ${MIN_WORD} letters.`;
    game.messageKind = 'bad';
    return { ok: false, reason: 'short' };
  }
  if (game.requiredStart && !word.includes(game.requiredStart)) {
    game.streak = 0;
    game.message = `The chain breaks! This brew must use the letter ${game.requiredStart}.`;
    game.messageKind = 'bad';
    return { ok: false, reason: 'chain' };
  }
  if (!isWord(word)) {
    game.streak = 0;
    game.message = `"${word}" is not in the lexicon — the cauldron fizzles.`;
    game.messageKind = 'bad';
    return { ok: false, reason: 'lexicon' };
  }
  const base = wordPoints(word);
  const lengthBonus = 1 + 0.1 * (word.length - MIN_WORD);
  const points = Math.max(1, Math.round(base * lengthBonus * comboMultiplier(game.streak)));
  const color = POTION_COLORS[game.brewed.length % POTION_COLORS.length];
  const brew = {
    word,
    points,
    color: color.name,
    liquid: color.liquid,
    glow: color.glow,
    at: ROUND_SECONDS - game.timeLeft,
  };
  game.brewed.push(brew);
  game.score += points;
  game.streak += 1;
  if (!game.best || points > game.best.points) game.best = brew;
  game.requiredStart = word[word.length - 1].toUpperCase();
  const used = [...game.picked];
  game.picked = [];
  // The cauldron always keeps the chain letter in play: the first fresh
  // tile is the letter the next brew must use, so the chain can never
  // strand the player on a board without it.
  used.forEach((i, k) => {
    game.tiles[i] = {
      letter: k === 0 ? game.requiredStart : drawFreshLetter(game),
      fresh: true,
    };
  });
  game.lastBrew = brew;
  game.justBrewedAt = Date.now();
  const finished = [];
  for (const recipe of game.recipes) {
    if (recipe.done) continue;
    const def = RECIPES.find((r) => r.id === recipe.id);
    if (def && def.test(brew, game)) {
      recipe.done = true;
      game.score += recipe.bonus;
      finished.push(recipe);
    }
  }
  game.message = finished.length > 0
    ? `+${points} — ${brew.word}! Recipe done: ${finished.map((r) => r.label).join(', ')} (+${finished.reduce((s, r) => s + r.bonus, 0)})`
    : `+${points} — ${brew.word} brewed! Next brew must use the letter ${game.requiredStart}.`;
  game.messageKind = 'good';
  return { ok: true, points, brew, finished };
}

export function tick(game, seconds) {
  if (game.phase !== 'playing') return;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) {
    game.phase = 'over';
    game.message = '';
  }
}

export function startRound(game) {
  game.phase = 'playing';
  game.message = 'Brew your first word — any 3 letters or more!';
  game.messageKind = 'info';
}
