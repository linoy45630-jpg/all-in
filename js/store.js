// The games on this page. The ready ones come from data/demo.json. Whatever is built,
// edited or answered is kept only while the page is open, and a refresh starts over.
//
//   games/{code}                    { topic, at, cats: [{ color, name, questions: [{ id, q, a }] }] }
//   tables/{code}-{id}              { code, id }
//   tables/{code}-{id}/answers/{x}  { q, color, ok, at }
import { newId, tableKey } from './lib/game.js';

export function createStore(ready) {
  const data = structuredClone(ready);
  const listeners = new Set();
  const put = (path, value) => {
    data[path] = structuredClone(value);
    listeners.forEach((fn) => fn());
  };
  const list = (collection) =>
    Object.entries(data)
      .filter(([path]) => path.startsWith(`${collection}/`) && !path.slice(collection.length + 1).includes('/'))
      .map(([path, value]) => ({ ...structuredClone(value), key: path.slice(collection.length + 1) }));
  const watch = (collection, fn, keep = () => true) => {
    const tell = () => fn(list(collection).filter(keep));
    listeners.add(tell);
    tell();
    return () => listeners.delete(tell);
  };
  const answers = (code, id) => `tables/${tableKey(code, id)}/answers`;

  return {
    /** Whether this game opens on every device, not only on this page. */
    isReady: (code) => `games/${code}` in ready,
    games: () => list('games').sort((a, b) => b.at - a.at),
    getGame: (code) => structuredClone(data[`games/${code}`] ?? null),
    saveGame: (code, game) => put(`games/${code}`, game),
    openTable: (code, id) => put(`tables/${tableKey(code, id)}`, { code, id }),
    watchTables: (code, fn) => watch('tables', fn, (t) => t.code === code),
    watchAnswers: (code, id, fn) => watch(answers(code, id), fn),
    addAnswer(code, id, answer) {
      const key = newId();
      put(`${answers(code, id)}/${key}`, answer);
      return key;
    },
    removeAnswer(code, id, key) {
      delete data[`${answers(code, id)}/${key}`];
      listeners.forEach((fn) => fn());
    },
  };
}
