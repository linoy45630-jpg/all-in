// What the screens share while the page is open.
export const state = {
  store: null,
  draft: null, // the game being built
  seat: { code: '', group: null }, // last game code and group symbol chosen
  turn: null, // the game being played: see views/play.js
  printCode: null, // the game whose board is on the print screen
  leave: [], // things to stop when the screen changes, such as the camera
};

export const onLeave = (fn) => state.leave.push(fn);

export function leaveScreen() {
  state.leave.splice(0).forEach((fn) => fn());
}

export function go(name) {
  if (location.hash === `#${name}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = name;
}
