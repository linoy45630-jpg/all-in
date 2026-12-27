// Game rules with no screen and no storage, so they can be tested on their own.

/** The seven colours of the board, in the order of the printed codes. */
export const COLOR_KEYS = ['1', '2', '3', '4', '5', '6', '7'];
export const SURPRISE = 'S';
export const MIN_TOPICS = 4;
export const MAX_TOPICS = 7;
export const MAX_WRONG = 3;

/** Two kinds of games: the phone checks the answer, or the group answers out loud. */
export const CHOICE = 'choice';
export const OPEN = 'open';
export const isOpen = (game) => game.kind === OPEN;

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Game codes: English letters and digits, upper case. */
export const cleanCode = (text) =>
  String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

/** What a scanned code stands for: a colour, a surprise, or null when it is not from the board. */
export function squareFromScan(text) {
  const match = /^(?:TYC|HSK):([1-7S])$/.exec(text ?? '');
  return match ? match[1] : null;
}

const isFull = (q, open) => Boolean(q.q.trim() && (open || (q.right.trim() && q.wrong.some((w) => w.trim()))));
const isEmpty = (q) => ![q.q, q.right, q.why, q.talk, ...q.wrong].some((text) => text.trim());
export const fullQuestions = (topic, open) => topic.questions.filter((q) => isFull(q, open));
export const fullSurprises = (game) => game.surprises.filter((s) => s.q.trim());

export const freeColors = (cats) => COLOR_KEYS.filter((key) => !cats.some((c) => c.color === key));

/**
 * The topic that stands on a colour of the board. A game with fewer topics has a board of its
 * own colours. If it is played on a fuller board, the other colours repeat its topics in order.
 */
export function topicOf(game, color) {
  const own = game.cats.find((c) => c.color === color);
  return own ?? game.cats[freeColors(game.cats).indexOf(color) % game.cats.length];
}

const BOARD_SQUARES = 28;
export const BUS = 'U';
// Where the surprises and the buses stand, by the number of colours. The other squares divide
// evenly between the colours: 5, 4, 3 or 3 lots for each.
const SPECIALS = {
  4: { S: [2, 9, 13, 19, 23], U: [6, 16, 26] },
  5: { S: [2, 9, 13, 19, 23], U: [6, 16, 26] },
  6: { S: [1, 7, 10, 15, 18, 24], U: [4, 12, 21, 26] },
  7: { S: [2, 9, 19, 23], U: [6, 16, 26] },
};

/** The squares of the board between the corners, for a game that uses these colours. */
export function boardSquares(colors) {
  const special = SPECIALS[colors.length];
  const lots = BOARD_SQUARES - special.S.length - special.U.length;
  const each = lots / colors.length;
  const inOrder = COLOR_KEYS.filter((key) => colors.includes(key));
  let next = 0;
  return Array.from({ length: BOARD_SQUARES }, (_, i) => {
    if (special.S.includes(i)) return SURPRISE;
    if (special.U.includes(i)) return BUS;
    next += 1;
    return inOrder[Math.floor((next - 1) / each)];
  });
}

/** One of the items asked least so far, and not the last one again when there is a choice. */
export function pickLeast(items, asked, lastId = null, random = Math.random) {
  const times = (item) => asked.filter((id) => id === item.id).length;
  const others = items.filter((item) => item.id !== lastId);
  const from = others.length ? others : items;
  const least = Math.min(...from.map(times));
  const pool = from.filter((item) => times(item) === least);
  return pool[Math.floor(random() * pool.length)];
}

export function shuffled(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const newQuestion = () => ({ id: newId(), q: '', right: '', wrong: ['', ''], why: '', talk: '' });
export const newSurprise = () => ({ id: newId(), q: '', look: '' });
export const newTopic = (color) => ({ color, name: '', questions: [newQuestion()] });

export function newDraft(kind = CHOICE, random = Math.random) {
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  return {
    isNew: true,
    kind,
    code: Array.from({ length: 5 }, () => letters[Math.floor(random() * letters.length)]).join(''),
    topic: '',
    selected: 0, // the topic being edited, or SURPRISE
    spare: [], // topics taken away with the minus button, so plus brings them back
    cats: COLOR_KEYS.map(newTopic),
    surprises: [newSurprise()],
  };
}

/** What stops a draft from being saved: [{ type, at }], in screen order. */
export function problems(draft) {
  const list = [];
  const open = isOpen(draft);
  if (!draft.topic.trim()) list.push({ type: 'topic' });
  if (draft.code.length < 3) list.push({ type: 'code' });
  draft.cats.forEach((c, at) => {
    const half = !open && c.questions.find((q) => !isEmpty(q) && !isFull(q));
    if (!c.name.trim()) list.push({ type: 'name', at });
    else if (half) list.push({ type: 'half', at, id: half.id });
    else if (!fullQuestions(c, open).length) list.push({ type: 'questions', at });
  });
  if (!fullSurprises(draft).length) list.push({ type: 'surprises', at: SURPRISE });
  return list;
}

/** The game that is kept: trimmed, without empty questions or screen state. */
export const toGame = (draft, now = Date.now()) => ({
  kind: draft.kind ?? CHOICE,
  topic: draft.topic.trim(),
  at: now,
  cats: draft.cats.map((c) => ({
    color: c.color,
    name: c.name.trim(),
    questions: fullQuestions(c, isOpen(draft)).map((q) => (isOpen(draft) ? { id: q.id, q: q.q.trim() } : {
      id: q.id, q: q.q.trim(), right: q.right.trim(), wrong: q.wrong.map((w) => w.trim()).filter(Boolean),
      why: q.why.trim(), talk: q.talk.trim(),
    })),
  })),
  surprises: fullSurprises(draft).map((s) => ({ id: s.id, q: s.q.trim(), look: s.look.trim() })),
});
