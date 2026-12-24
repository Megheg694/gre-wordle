/* No requests or backend: words.js also works when index.html is opened directly. */
'use strict';
let currentWord = null;
let guessCount = 0;
let won = false;
function getRandomWord(words = WORDS, previous = currentWord?.word) {
  const candidates = words.filter(entry => entry.word !== previous);
  const pool = candidates.length ? candidates : words;
  if (!pool.length) throw new Error('No vocabulary entries available.');
  return pool[Math.floor(Math.random() * pool.length)];
}
function scoreGuess(guess, answer) {
  guess = guess.toLowerCase(); answer = answer.toLowerCase();
  if (!/^[a-z]+$/.test(guess) || !/^[a-z]+$/.test(answer) || guess.length !== answer.length) {
    throw new Error('Guess and answer must contain the same number of alphabetic letters.');
  }
  const remaining = {};
  const scores = [...guess].map((letter, index) => {
    const correct = letter === answer[index];
    if (!correct) remaining[answer[index]] = (remaining[answer[index]] || 0) + 1;
    return { letter, status: correct ? 'correct' : 'absent' };
  });
  for (const tile of scores) {
    if (tile.status !== 'correct' && remaining[tile.letter] > 0) {
      tile.status = 'present'; remaining[tile.letter]--;
    }
  }
  return scores;
}
let finished = false;
let playing = false;
const selectedLetters = new Set();
let hintPositions = [];
let typedGuess = '';
let history = [];
const keyStates = {};
function drawBoard() {
  const board = document.getElementById('board');
  board.replaceChildren();
  const length = currentWord.word.length;
  board.style.setProperty('--letters', length);
  board.style.setProperty('--board-width', `${Math.min(728, length * 64 + (length - 1) * 7)}px`);
  const rows = length;
  for (let i = 0; i < rows; i++) {
    const row = document.createElement('div'); row.className = 'guess-row';
    const scores = history[i];
    const active = !scores && i === history.length && !finished;
    row.setAttribute('role','img');
    row.setAttribute('aria-label', scores ? `Guess ${i+1}: ` + scores.map(t => `${t.letter} ${t.status}`).join(', ') : active ? `Current guess: ${typedGuess || 'empty'}` : 'Empty row');
    for (let j = 0; j < length; j++) {
      const tile = document.createElement('span');
      const letter = scores ? scores[j].letter : active ? typedGuess[j] || '' : '';
      tile.textContent = letter; tile.setAttribute('aria-hidden','true');
      tile.className = 'tile' + (scores ? ` ${scores[j].status}` : letter ? ' filled' : '');
      row.append(tile);
    }
    board.append(row);
  }
}
function renderTiles(scoreArray) {
  history.push(scoreArray);
  const rank = {absent:1,present:2,correct:3};
  scoreArray.forEach(({letter,status}) => {
    if ((rank[keyStates[letter]] || 0) < rank[status]) keyStates[letter] = status;
  });
  document.querySelectorAll('.key').forEach(key => {
    key.className = 'key' + (key.dataset.key.length > 1 ? ' wide' : '') + (keyStates[key.dataset.key] ? ` ${keyStates[key.dataset.key]}` : '');
    key.setAttribute('aria-label', `${key.dataset.key}${keyStates[key.dataset.key] ? ': '+keyStates[key.dataset.key] : ''}`);
  });
  drawBoard();
}
function startNewRound() {
  const pool = WORDS.filter(entry => selectedLetters.has(entry.word[0]));
  if (!pool.length) return;
  currentWord = getRandomWord(pool); guessCount = 0; won = false; finished = false; playing = true; hintPositions = [];
  document.getElementById('setup').hidden = true;
  document.getElementById('play').hidden = false;
  document.getElementById('new-word').hidden = false;
  document.getElementById('change-letters').hidden = false;
  document.getElementById('hints').textContent = '';
  document.getElementById('hint-button').disabled = false;
  document.getElementById('hint-button').textContent = 'Hint (2 left)'; typedGuess = ''; history = [];
  Object.keys(keyStates).forEach(key => delete keyStates[key]);
  document.getElementById('definition').textContent = currentWord.definition;
  document.getElementById('length').textContent = `${currentWord.word.length} letters`;
  document.getElementById('message').textContent = '';
  updateRemaining();
  document.querySelectorAll('.key').forEach(key => {key.className = 'key' + (key.dataset.key.length > 1 ? ' wide' : '');key.disabled = false;key.setAttribute('aria-label',key.dataset.key);});
  drawBoard();
  document.getElementById('board').focus({preventScroll:true});
}
function handleKey(key) {
  if (!playing || finished || document.getElementById('help').open) return;
  const message = document.getElementById('message');
  if (key === 'Enter') {
    if (typedGuess.length !== currentWord.word.length) {message.textContent = `Enter ${currentWord.word.length} letters before submitting.`;return;}
    if (!VALID_GUESSES.has(typedGuess.toLowerCase())) {
      message.textContent = 'Word not recognized. Try a real word — no guess used.';
      return;
    }
    guessCount++;
    const guess = typedGuess;
    won = guess === currentWord.word;
    finished = won || guessCount >= currentWord.word.length;
    updateRemaining();
    renderTiles(scoreGuess(guess, currentWord.word));
    typedGuess = ''; drawBoard();
    message.textContent = won ? `Correct! ${currentWord.word.toUpperCase()} — ${guessCount} ${guessCount===1?'guess':'guesses'}.` : finished ? `Out of guesses. The word was ${currentWord.word.toUpperCase()}.` : '';
    if (finished) {
      document.getElementById('hint-button').disabled = true;
      document.querySelectorAll('.key').forEach(k => k.disabled = true);
      document.getElementById('new-word').focus({preventScroll:true});
    } else {
      document.getElementById('board').children[history.length].scrollIntoView({block:'nearest'});
    }
  } else if (key === 'Backspace') {
    typedGuess = typedGuess.slice(0,-1); message.textContent = ''; drawBoard();
  } else if (/^[a-z]$/i.test(key)) {
    if (typedGuess.length < currentWord.word.length) typedGuess += key.toLowerCase();
    message.textContent = ''; drawBoard();
  }
}
function updateRemaining() {
  const remaining = currentWord.word.length - guessCount;
  document.getElementById('remaining').textContent = `${remaining} ${remaining === 1 ? 'guess' : 'guesses'} left`;
}
function updateSelection() {
  document.querySelectorAll('[data-letter]').forEach(button => button.setAttribute('aria-pressed', String(selectedLetters.has(button.dataset.letter))));
  const count = WORDS.filter(entry => selectedLetters.has(entry.word[0])).length;
  document.getElementById('selection-summary').textContent = selectedLetters.size ? `${selectedLetters.size} letters selected · ${count} words available` : 'Select at least one letter to begin.';
  document.getElementById('start-practice').disabled = !count;
}
function giveHint() {
  if (!playing || finished || hintPositions.length >= 2) return;
  const available = [...currentWord.word].map((_,index) => index).filter(index => !hintPositions.includes(index));
  const position = available[Math.floor(Math.random()*available.length)];
  hintPositions.push(position);
  document.getElementById('hints').textContent = hintPositions.map(index => `${currentWord.word[index].toUpperCase()}, ${index+1}`).join(' · ');
  const button = document.getElementById('hint-button');
  button.textContent = `Hint (${2-hintPositions.length} left)`;
  button.disabled = hintPositions.length >= 2;
}
if (typeof document !== 'undefined') {
  ['qwertyuiop','asdfghjkl',['Enter',...'zxcvbnm','Backspace']].forEach(letters => {
    const row = document.createElement('div');row.className = 'keyboard-row';
    [...letters].forEach(letter => {
      const key = document.createElement('button');key.type='button';key.className='key';key.dataset.key = letter;
      key.textContent = letter === 'Enter' ? 'ENTER' : letter.toUpperCase();
      if (letter === 'Backspace') key.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 4h13v16H8L2 12z"/><path d="m11 8 7 8m0-8-7 8"/></svg>';
      key.addEventListener('click', () => {handleKey(letter); if (!finished) document.getElementById('board').focus({preventScroll:true});});row.append(key);
    });document.getElementById('keyboard').append(row);
  });
  document.addEventListener('keydown', event => {
    if (!playing || finished || event.ctrlKey || event.metaKey || event.altKey || document.getElementById('help').open) return;
    if (event.key === 'Enter' && event.target.closest('button')) return;
    if (/^[a-z]$/i.test(event.key) || ['Enter','Backspace'].includes(event.key)) {event.preventDefault();handleKey(event.key);}
  });
  document.getElementById('new-word').addEventListener('click',startNewRound);
  document.getElementById('help-button').addEventListener('click',()=>document.getElementById('help').showModal());
  document.getElementById('close-help').addEventListener('click',()=>document.getElementById('help').close());
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    const button = document.createElement('button');
    button.textContent = letter.toUpperCase(); button.dataset.letter = letter;
    button.setAttribute('aria-pressed','false');
    button.addEventListener('click', () => {
      if (selectedLetters.has(letter)) selectedLetters.delete(letter); else selectedLetters.add(letter);
      updateSelection();
    });
    document.getElementById('letter-picker').append(button);
  }
  document.querySelectorAll('[data-preset]').forEach(button => button.addEventListener('click', () => {
    selectedLetters.clear();
    const letters = button.dataset.preset === 'am' ? 'abcdefghijklm' : button.dataset.preset === 'nz' ? 'nopqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
    for (const letter of letters) selectedLetters.add(letter);
    updateSelection();
  }));
  document.getElementById('start-practice').addEventListener('click',startNewRound);
  document.getElementById('change-letters').addEventListener('click', () => {
    playing = false;
    document.getElementById('setup').hidden = false;
    document.getElementById('play').hidden = true;
    document.getElementById('new-word').hidden = true;
    document.getElementById('change-letters').hidden = true;
    document.getElementById('start-practice').focus();
  });
  document.getElementById('hint-button').addEventListener('click',giveHint);
  updateSelection();
}
if (typeof module !== 'undefined') module.exports = {scoreGuess, getRandomWord};



