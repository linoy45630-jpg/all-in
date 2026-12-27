import { hideToast, memory, paintPage, root } from './lib/ui.js';
import { leaveScreen, state } from './state.js';
import { createStore } from './store.js';
import { showBuilder } from './views/build.js';
import { showHome } from './views/home.js';
import { showPlay } from './views/play.js';
import { showPrint } from './views/print.js';

const screens = { home: showHome, play: showPlay, build: showBuilder, print: showPrint };

function route() {
  hideToast();
  leaveScreen();
  scrollTo(0, 0);
  paintPage();
  const invite = /^#join-([A-Z0-9]+)$/i.exec(location.hash);
  if (invite) {
    state.seat = { code: invite[1].toUpperCase(), group: null };
    state.turn = null;
    history.replaceState(null, '', '#home');
  }
  const name = location.hash.slice(1);
  const screen = Object.hasOwn(screens, name) ? name : 'home';
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === screen) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  return screens[screen]();
}

async function start() {
  state.seat = memory.get('knowledge-tycoon-seat') ?? state.seat;
  try {
    const response = await fetch('data/games.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`games.json: ${response.status}`);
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
