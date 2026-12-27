import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { CODES, SYMBOLS } from '../app/lib/art.js';
import {
  COLOR_KEYS, OPEN, boardSquares, cleanCode, isOpen, newDraft, pickLeast, problems, shuffled,
  squareFromScan, toGame, topicOf,
} from '../app/lib/game.js';
import { createStore } from '../app/store.js';

const read = (name) => readFile(new URL(`../data/${name}`, import.meta.url), 'utf8');
const ready = JSON.parse(await read('games.json'));

test('codes keep only English letters and digits', () => {
  assert.equal(cleanCode(' ab-12 שלום'), 'AB12');
  assert.equal(cleanCode('abcdefghijklmnop'), 'ABCDEFGHIJ');
});

test('a scan opens a square only for the board codes', () => {
  assert.equal(squareFromScan('HSK:1'), '1');
  assert.equal(squareFromScan('HSK:S'), 'S');
  for (const text of ['HSK:8', 'HSK:', 'https://example.com', null]) assert.equal(squareFromScan(text), null);
});

test('on a fuller board the colours left over repeat the topics', () => {
  const game = ready['games/SERVICE'];
  assert.equal(topicOf(game, '2').name, game.cats[1].name);
  assert.deepEqual(['5', '6', '7'].map((c) => topicOf(game, c).name), game.cats.slice(0, 3).map((c) => c.name));
});

test('the least asked question comes first, and never twice in a row', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(pickLeast(items, ['a', 'b'], 'b').id, 'c');
  assert.notEqual(pickLeast(items, ['a', 'b', 'c', 'a', 'b'], 'c').id, 'c');
  assert.equal(pickLeast([{ id: 'a' }], ['a'], 'a').id, 'a');
});

test('shuffling keeps every answer', () => {
  assert.deepEqual(shuffled([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test('a draft is saved only when it is full', () => {
  const draft = newDraft();
  assert.equal(problems(draft)[0].type, 'topic');
  draft.topic = 'נושא';
  draft.cats.forEach((c) => {
    c.name = 'שם';
    Object.assign(c.questions[0], { q: 'שאלה?', right: 'כן' });
  });
  draft.surprises[0].q = 'דילמה';
  assert.equal(problems(draft)[0].type, 'half');
  draft.cats.forEach((c) => (c.questions[0].wrong = ['לא', '']));
  assert.deepEqual(problems(draft), []);
  assert.deepEqual(toGame(draft).cats[0].questions[0].wrong, ['לא']);
});

test('the ready games are complete', () => {
  const ids = new Set();
  const fresh = (id) => assert.ok(!ids.has(id) && ids.add(id), id);
  for (const game of createStore(ready).games()) {
    const { topic, cats, key, surprises } = game;
    assert.ok(topic && /^[A-Z0-9]{3,10}$/.test(key) && surprises.length >= 4);
    assert.deepEqual(problems({ ...game, code: key }), []);
    assert.equal(new Set(cats.map((c) => c.color)).size, cats.length);
    surprises.forEach((s) => fresh(s.id));
    for (const c of cats) {
      assert.ok(COLOR_KEYS.includes(c.color) && c.name.length <= 24 && c.questions.length >= 3);
      for (const q of c.questions) {
        fresh(q.id);
        if (!isOpen(game)) assert.ok(q.why && q.talk && !q.wrong.includes(q.right), q.id);
      }
    }
  }
});

test('an open game needs only the questions', () => {
  const draft = newDraft(OPEN);
  draft.topic = 'נושא';
  draft.cats.forEach((c) => (c.name = 'שם'));
  draft.surprises[0].q = 'דילמה';
  assert.equal(problems(draft)[0].type, 'questions');
  draft.cats.forEach((c) => (c.questions[0].q = 'שאלה?'));
  assert.deepEqual(problems(draft), []);
  const game = toGame(draft);
  assert.equal(game.kind, OPEN);
  assert.deepEqual(Object.keys(game.cats[0].questions[0]), ['id', 'q']);
});

test('every board has 28 squares and the same number of lots in each of its colours', () => {
  for (const [colors, lots] of [[['2', '3', '5', '7'], 5], [['1', '2', '3', '4', '6'], 4], [['1', '2', '3', '4', '5', '7'], 3], [COLOR_KEYS, 3]]) {
    const squares = boardSquares(colors);
    assert.equal(squares.length, 28);
    const count = (key) => squares.filter((square) => square === key).length;
    for (const key of COLOR_KEYS) assert.equal(count(key), colors.includes(key) ? lots : 0, key);
    assert.ok(count('S') >= 4 && count('U') >= 3);
  }
});

test('the board has a picture and a code for every kind of square, and names no topic', async () => {
  const text = await read('board.json');
  const { places, squares } = JSON.parse(text);
  assert.equal(places.length, 28);
  assert.deepEqual(Object.keys(squares).sort(), [...COLOR_KEYS, 'S', 'U']);
  for (const { cats } of Object.values(ready)) for (const c of cats) assert.ok(!text.includes(c.name), c.name);
  assert.deepEqual(Object.keys(CODES).sort(), [...COLOR_KEYS, 'S']);
  assert.equal(SYMBOLS.length, 8);
});

test('changes stay in the page and do not touch the ready games', () => {
  const store = createStore(ready);
  store.saveGame('SERVICE', { ...store.getGame('SERVICE'), topic: 'אחר' });
  assert.equal(store.getGame('SERVICE').topic, 'אחר');
  assert.equal(createStore(ready).getGame('SERVICE').topic, 'שירות לקוחות');
});

test('the page points to the current files (npm run stamp)', async () => {
  const { stamped } = await import('../tools/stamp.js');
  assert.equal(await readFile(new URL('../index.html', import.meta.url), 'utf8'), await stamped());
});
