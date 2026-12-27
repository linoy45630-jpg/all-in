// Small helpers shared by the screens.
export const $ = (id) => document.getElementById(id);
export const root = () => $('app');
export const each = (selector, fn) => root().querySelectorAll(selector).forEach(fn);

/** The colour of the whole screen, and of what is written straight on it. */
export function paintPage(background = '#f3f4f7', ink = '#141414') {
  document.body.style.setProperty('--page', background);
  document.body.style.setProperty('--on', ink);
  document.querySelector('meta[name=theme-color]').content = background;
}

let timer;

/** A short message at the bottom of the screen, with an undo button when undo is given. */
export function toast(message, undo) {
  clearTimeout(timer);
  const box = $('toast');
  box.replaceChildren(message);
  if (undo) {
    const button = document.createElement('button');
    button.textContent = 'ביטול';
    button.onclick = () => {
      box.hidden = true;
      undo();
    };
    box.append(button);
  }
  box.hidden = false;
  timer = setTimeout(hideToast, undo ? 7000 : 4000);
}

export function hideToast() {
  $('toast').hidden = true;
}

/** Remembered on this device only. Works without it when the browser blocks storage. */
export const memory = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private window or full storage */
    }
  },
};
