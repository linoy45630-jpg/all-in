import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { COLOR_KEYS, cleanCode, colorFromScan, newDraft, parseBulk, pickQuestion, problems, toGame } from '../js/lib/game.js';
import { createStore } from '../js/store.js';

const demo = JSON.parse(await readFile(new URL('../data/demo.json', import.meta.url)));
const game = demo['games/SERVICE'];

test('codes keep only English letters and digits', () => {
  assert.equal(cleanCode(' ab-12 שלום'), 'AB12');
  assert.equal(cleanCode('abcdefghijklmnop'), 'ABCDEFGHIJ');
});

test('a scan gives a colour only for the board codes', () => {
  assert.equal(colorFromScan('ALLIN:RED'), 'RED');
  assert.equal(colorFromScan('https://example.com/#card-PINK'), 'PINK');
  assert.equal(colorFromScan('ALLIN:GREEN'), null);
  assert.equal(colorFromScan(null), null);
});

test('a colour draws from its own category, and the least asked question first', () => {
  const [category] = game.cats;
  const answers = category.questions.slice(1).map((q) => ({ q: q.id }));
  const drawn = pickQuestion(game, category.color, answers);
  assert.equal(drawn.question.id, category.questions[0].id);
  assert.equal(drawn.joker, false);
});

test('a colour with no category is a joker', () => {
  assert.equal(pickQuestion(game, 'PINK', []).joker, true);
});

test('the same question does not come twice in a row', () => {
  const [category] = game.cats;
  const last = category.questions[0].id;
  const answers = category.questions.slice(1).map((q) => ({ q: q.id }));
  assert.notEqual(pickQuestion(game, category.color, answers, last).question.id, last);
});

test('pasted lines become questions', () => {
  const [a, b] = parseBulk('ראשונה | רמז\n\nשנייה\n| רק רמז');
  assert.deepEqual([a.q, a.a, b.q, b.a], ['ראשונה', 'רמז', 'שנייה', '']);
});

test('a draft is saved only when it is full', () => {
  const draft = newDraft();
  assert.equal(problems(draft)[0].type, 'topic');
  draft.topic = 'נושא';
  draft.cats.forEach((c) => {
    c.name = 'שם';
    c.questions[0].q = 'שאלה?';
    c.questions.push({ id: 'empty', q: ' ', a: '' });
  });
  assert.deepEqual(problems(draft), []);
  assert.equal(toGame(draft).cats[0].questions.length, 1);
});

test('the ready games are complete', () => {
  const ids = new Set();
  for (const { topic, cats, key } of createStore(demo).games()) {
    assert.ok(topic && /^[A-Z0-9]{3,10}$/.test(key));
    assert.ok(cats.length >= 4 && cats.length <= 7);
    assert.equal(new Set(cats.map((c) => c.color)).size, cats.length);
    for (const c of cats) {
      assert.ok(c.name && COLOR_KEYS.includes(c.color) && c.questions.length >= 3);
      for (const q of c.questions) {
        assert.ok(q.q && q.q.length <= 220 && q.a.length <= 260 && !ids.has(q.id), q.id);
        ids.add(q.id);
      }
    }
  }
});

test('changes stay in the page and do not touch the ready games', () => {
  const store = createStore(demo);
  const changed = store.getGame('SERVICE');
  changed.topic = 'אחר';
  store.saveGame('SERVICE', changed);
  assert.equal(store.getGame('SERVICE').topic, 'אחר');
  assert.equal(createStore(demo).getGame('SERVICE').topic, game.topic);
});
