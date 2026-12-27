// The games on this page. The ready ones come from data/games.json. Whatever is built or
// edited is kept only while the page is open, and a refresh starts over.
//
//   games/{code}  { topic, at,
//                   cats: [{ color, name, questions: [{ id, q, right, wrong: [], why, talk }] }],
//                   surprises: [{ id, q, look }] }
export function createStore(ready) {
  const data = structuredClone(ready);
  return {
    /** Whether this game opens on every device, not only on this page. */
    isReady: (code) => `games/${code}` in ready,
    games: () =>
      Object.entries(data)
        .map(([path, game]) => ({ ...structuredClone(game), key: path.slice('games/'.length) }))
        .sort((a, b) => b.at - a.at),
    getGame: (code) => structuredClone(data[`games/${code}`] ?? null),
    saveGame(code, game) {
      data[`games/${code}`] = structuredClone(game);
    },
  };
}
