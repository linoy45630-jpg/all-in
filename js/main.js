import { colorFromScan } from './lib/game.js';
import { hideToast, memory, root } from './lib/ui.js';
import { leaveScreen, state } from './state.js';
import { createStore } from './store.js';
import { showBuilder } from './views/build.js';
import { showCodes } from './views/codes.js';
import { showHome } from './views/home.js';
import { joinFromLink, openCard, showPlay } from './views/play.js';

const screens = { home: showHome, play: showPlay, build: showBuilder, codes: showCodes };

function route() {
  hideToast();
  leaveScreen();
  scrollTo(0, 0);

  const color = colorFromScan(location.hash);
  if (color) return openCard(color);
  const invite = /^#join-([A-Z0-9]+)-([A-Z0-9]+)$/i.exec(location.hash);
  if (invite) return joinFromLink(invite[1], invite[2]);

  const name = location.hash.slice(1);
  const screen = Object.hasOwn(screens, name) ? name : 'home';
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === screen) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  return screens[screen]();
}

async function start() {
  state.seat = memory.get('allin-seat') ?? state.seat;
  try {
    const response = await fetch('data/demo.json');
    if (!response.ok) throw new Error(`demo.json: ${response.status}`);
    state.store = createStore(await response.json());
  } catch (error) {
    console.error(error);
    root().innerHTML = '<p>המשחקים לא נטענו. בדקו את האינטרנט ורעננו את הדף.</p>';
    return;
  }
  addEventListener('hashchange', route);
  route();
}

start();
