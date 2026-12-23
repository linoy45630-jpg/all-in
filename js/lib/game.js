// Game rules with no screen and no database, so they can be tested on their own.

export const COLOR_KEYS = ['RED', 'BLUE', 'YELLOW', 'WHITE', 'PURPLE', 'BLACK', 'PINK'];
export const MIN_CATEGORIES = 4;
export const MAX_CATEGORIES = 7;

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Game codes and table ids: English letters and digits, upper case. */
export const cleanCode = (text) =>
  String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

export const tableKey = (code, id) => `${code}-${id}`;

/**
 * The colour a scanned code stands for, or null.
 * The printed board says ALLIN:RED. A web address ending in #card-RED works
 * too, so a future board can open the site straight from the phone's camera.
 */
export function colorFromScan(text) {
  const match = /^ALLIN:([A-Z]+)$/.exec(text ?? '') || /#card-([A-Z]+)$/.exec(text ?? '');
  return match && COLOR_KEYS.includes(match[1]) ? match[1] : null;
}

export const filledQuestions = (category) => category.questions.filter((q) => q.q.trim());

export const freeColors = (categories) =>
  COLOR_KEYS.filter((key) => !categories.some((c) => c.color === key));

/**
 * The question for a scanned colour. A colour with no category is a joker and
 * draws from a random one. Questions asked least at this table come first, and
 * the last question shown is not repeated straight away when there is a choice.
 */
export function pickQuestion(game, color, answers, lastId = null, random = Math.random) {
  const any = (list) => list[Math.floor(random() * list.length)];
  const own = game.cats.find((c) => c.color === color);
  const category = own ?? any(game.cats);
  const asked = {};
  for (const a of answers) asked[a.q] = (asked[a.q] ?? 0) + 1;
  const times = (q) => asked[q.id] ?? 0;
  const least = Math.min(...category.questions.map(times));
  const pool = category.questions.filter((q) => times(q) === least);
  const fresh = pool.filter((q) => q.id !== lastId);
  const others = category.questions.filter((q) => q.id !== lastId);
  const question = any(fresh.length ? fresh : others.length ? others : pool);
  return { category, question, joker: !own };
}

const emptyQuestion = () => ({ id: newId(), q: '', a: '' });

export const newCategory = (color) => ({ color, name: '', questions: [emptyQuestion()] });

export function newDraft(random = Math.random) {
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  return {
    isNew: true,
    code: Array.from({ length: 5 }, () => letters[Math.floor(random() * letters.length)]).join(''),
    tableId: '1',
    topic: '',
    selected: 0,
    spare: [], // categories taken away with the minus button, so plus brings them back
    cats: COLOR_KEYS.slice(0, MIN_CATEGORIES).map(newCategory),
  };
}

/** One question per line; text after | is the answer hint. */
export const parseBulk = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [q, ...rest] = line.split('|');
      return { id: newId(), q: q.trim(), a: rest.join('|').trim() };
    })
    .filter((item) => item.q);

/** What stops a draft from being saved: [{ type, category }], in screen order. */
export function problems(draft) {
  const list = [];
  if (!draft.topic.trim()) list.push({ type: 'topic' });
  if (draft.code.length < 3) list.push({ type: 'code' });
  if (draft.isNew && !draft.tableId) list.push({ type: 'table' });
  draft.cats.forEach((c, category) => {
    if (!c.name.trim()) list.push({ type: 'name', category });
    else if (!filledQuestions(c).length) list.push({ type: 'questions', category });
  });
  return list;
}

/** The document that is stored: trimmed, without empty questions or screen state. */
export const toGame = (draft, now = Date.now()) => ({
  topic: draft.topic.trim(),
  at: now,
  cats: draft.cats.map((c) => ({
    color: c.color,
    name: c.name.trim(),
    questions: filledQuestions(c).map((q) => ({ id: q.id, q: q.q.trim(), a: (q.a ?? '').trim() })),
  })),
});
