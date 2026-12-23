// What the screens share while the page is open.
export const state = {
  store: null,
  draft: null, // the game being built
  seat: { code: '', id: '' }, // last game code and table id typed
  table: null, // the table being played: see views/play.js
  leave: [], // things to stop when the screen changes: camera, listeners
};

export const onLeave = (fn) => state.leave.push(fn);

export function leaveScreen() {
  state.leave.splice(0).forEach((fn) => fn());
}

export function go(name) {
  if (location.hash === `#${name}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = name;
}
