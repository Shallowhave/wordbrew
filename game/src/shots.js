// Screenshot presets: deterministic game states for the entry's
// screenshots, reached by playing the real rules (never by faking the
// DOM). ?shot=start shows the how-to screen, ?shot=play a round in
// progress, ?shot=brew the moment after a potion lands, ?shot=end the
// final screen. ?seed= picks the deal; seed 1 is the submitted set.
import { LEXICON } from './words.js';
import { brewWord, pickTile, startRound, swirlTiles, tick } from './state.js';

// Find a word the current tiles can spell, longest first, honouring the
// chain letter and skipping words already brewed. Returns the word and
// the tile index for each of its letters, or null.
function findBrewableWord(game) {
  const counts = {};
  game.tiles.forEach((tile) => {
    counts[tile.letter] = (counts[tile.letter] || 0) + 1;
  });
  const brewed = new Set(game.brewed.map((b) => b.word.toLowerCase()));
  let best = null;
  for (const word of LEXICON) {
    if (word.length < 3 || word.length > 6) continue;
    if (brewed.has(word)) continue;
    if (game.requiredStart && !word.toUpperCase().includes(game.requiredStart)) continue;
    const need = {};
    let fits = true;
    for (const ch of word.toUpperCase()) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) {
        fits = false;
        break;
      }
    }
    if (!fits) continue;
    if (!best || word.length > best.word.length) {
      const used = new Set();
      const indices = [];
      for (const ch of word.toUpperCase()) {
        const at = game.tiles.findIndex((tile, i) => tile.letter === ch && !used.has(i));
        if (at < 0) {
          fits = false;
          break;
        }
        used.add(at);
        indices.push(at);
      }
      if (fits) best = { word, indices };
    }
  }
  return best;
}

function playBrews(game, count) {
  for (let n = 0; n < count; n++) {
    let found = findBrewableWord(game);
    if (!found) {
      swirlTiles(game);
      found = findBrewableWord(game);
    }
    if (!found) return false;
    for (const i of found.indices) pickTile(game, i);
    const result = brewWord(game);
    if (!result.ok) return false;
  }
  return true;
}

export function applyShot(game, shot) {
  if (shot === 'play') {
    startRound(game);
    playBrews(game, 2);
    game.timeLeft = 107;
    const found = findBrewableWord(game);
    if (found) {
      for (const i of found.indices.slice(0, 3)) pickTile(game, i);
      game.message = 'Three letters in — finish the word and BREW!';
      game.messageKind = 'info';
    }
    return;
  }
  if (shot === 'brew') {
    startRound(game);
    playBrews(game, 3);
    game.timeLeft = 89;
    return;
  }
  if (shot === 'end') {
    startRound(game);
    playBrews(game, 4);
    tick(game, 150);
    return;
  }
  // 'start' and anything else: the how-to screen, as a new player sees it.
}
