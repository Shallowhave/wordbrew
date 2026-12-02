// Wordbrew's face: everything the player sees, drawn from the game
// state. The render is a pure function of state plus a clock for the
// timer, so a screenshot preset and a live game paint through the same
// code. All art is CSS and text — no images, no network.
import { currentWord, comboMultiplier } from './state.js';
import { brewerTitle, LETTER_VALUES } from './words.js';

function el(id) {
  return document.getElementById(id);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function tileButton(game, tile, index) {
  const pickedAt = game.picked.indexOf(index);
  const button = document.createElement('button');
  button.className = 'tile' + (pickedAt >= 0 ? ' picked' : '') + (tile.fresh ? ' fresh' : '');
  button.type = 'button';
  button.dataset.index = String(index);
  button.setAttribute('aria-label', `Letter ${tile.letter}`);
  const letter = document.createElement('span');
  letter.className = 'tile-letter';
  letter.textContent = tile.letter;
  const value = document.createElement('span');
  value.className = 'tile-value';
  value.textContent = String(LETTER_VALUES[tile.letter] || 1);
  const order = document.createElement('span');
  order.className = 'tile-order';
  order.textContent = pickedAt >= 0 ? String(pickedAt + 1) : '';
  button.append(letter, value, order);
  return button;
}

function potionBottle(brew) {
  const bottle = document.createElement('div');
  bottle.className = 'bottle';
  bottle.style.setProperty('--liquid', brew.liquid);
  bottle.style.setProperty('--glow', brew.glow);
  const liquid = document.createElement('div');
  liquid.className = 'bottle-liquid';
  const label = document.createElement('div');
  label.className = 'bottle-label';
  label.textContent = brew.word;
  const points = document.createElement('div');
  points.className = 'bottle-points';
  points.textContent = `+${brew.points}`;
  bottle.append(liquid, label, points);
  return bottle;
}

export function render(game) {
  const word = currentWord(game);
  el('score-value').textContent = String(game.score);
  el('timer-value').textContent = formatTime(game.timeLeft);
  el('timer-bar').style.width = `${(game.timeLeft / 150) * 100}%`;
  el('timer-bar').classList.toggle('low', game.timeLeft <= 30);
  el('combo-value').textContent = `x${comboMultiplier(game.streak).toFixed(2).replace(/0$/, '')}`;
  el('streak-value').textContent = game.streak > 0 ? `${game.streak} in a row` : '—';

  const chain = el('chain-hint');
  if (game.phase === 'playing' && game.requiredStart) {
    chain.textContent = `Next brew must use the letter ${game.requiredStart} — swirl if it is missing`;
    chain.classList.add('on');
  } else if (game.phase === 'playing') {
    chain.textContent = 'First brew: any word of 3 letters or more';
    chain.classList.add('on');
  } else {
    chain.textContent = '';
    chain.classList.remove('on');
  }

  const brewLine = el('brew-word');
  brewLine.textContent = word || '—';
  brewLine.classList.toggle('empty', word === '');
  el('brew-button').disabled = game.phase !== 'playing' || word.length < 3;
  el('clear-button').disabled = game.phase !== 'playing' || word.length === 0;
  el('swirl-button').disabled = game.phase !== 'playing';

  const grid = el('tile-grid');
  grid.replaceChildren(...game.tiles.map((tile, i) => tileButton(game, tile, i)));

  const message = el('message');
  message.textContent = game.message;
  message.className = `message ${game.messageKind || ''}`;

  const shelf = el('shelf');
  if (game.brewed.length === 0) {
    shelf.replaceChildren();
    const empty = document.createElement('p');
    empty.className = 'shelf-empty';
    empty.textContent = 'Your potions will line up here.';
    shelf.append(empty);
  } else {
    shelf.replaceChildren(...game.brewed.slice(-8).map(potionBottle));
  }
  el('brew-count').textContent = String(game.brewed.length);

  const recipes = el('recipe-list');
  recipes.replaceChildren(...game.recipes.map((recipe) => {
    const card = document.createElement('li');
    card.className = 'recipe' + (recipe.done ? ' done' : '');
    const star = document.createElement('span');
    star.className = 'recipe-star';
    star.textContent = recipe.done ? '★' : '☆';
    const text = document.createElement('span');
    text.className = 'recipe-text';
    const label = document.createElement('strong');
    label.textContent = recipe.label;
    const detail = document.createElement('small');
    detail.textContent = recipe.done ? `Done! +${recipe.bonus}` : `${recipe.detail} (+${recipe.bonus})`;
    text.append(label, detail);
    card.append(star, text);
    return card;
  }));

  const log = el('brew-log');
  if (game.brewed.length === 0) {
    log.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'log-empty';
    empty.textContent = 'No brews yet — pick letters and press BREW.';
    log.append(empty);
  } else {
    log.replaceChildren(...game.brewed.slice(-6).reverse().map((brew) => {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = brew.word;
      const points = document.createElement('span');
      points.textContent = `+${brew.points} · ${brew.color} potion`;
      item.append(name, points);
      return item;
    }));
  }
  el('best-word').textContent = game.best ? `${game.best.word} (+${game.best.points})` : '—';

  el('howto-overlay').classList.toggle('hidden', game.phase !== 'howto');
  el('end-overlay').classList.toggle('hidden', game.phase !== 'over');
  if (game.phase === 'over') {
    el('final-score').textContent = String(game.score);
    el('final-count').textContent = String(game.brewed.length);
    el('final-best').textContent = game.best ? `${game.best.word} (+${game.best.points})` : '—';
    el('final-recipes').textContent = `${game.recipes.filter((r) => r.done).length} of ${game.recipes.length}`;
    el('final-title').textContent = brewerTitle(game.score);
  }
}
