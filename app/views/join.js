// Choosing a game and the group's symbol. Used on the first screen and on the play screen.
import { SYMBOLS } from '../lib/art.js';
import { cleanCode } from '../lib/game.js';
import { esc, symbol } from '../lib/look.js';
import { $, each } from '../lib/ui.js';
import { state } from '../state.js';
import { sitDown } from './play.js';

export const joinForm = () => `
  <form class="deed join" id="join">
    <h2 class="band blue">נכנסים למשחק</h2>
    <div class="deed-body">
      <label for="join-code">קוד משחק</label>
      <input class="code" id="join-code" autocomplete="off" maxlength="10" value="${esc(state.seat.code)}">
      <p class="note">אין לכם קוד? בחרו משחק מוכן:</p>
      <div class="ready">${state.store.games().map((g) => `
        <button type="button" data-ready="${esc(g.key)}">${esc(g.topic)}</button>`).join('')}</div>
      <fieldset><legend>הסמל של הקבוצה שלכם</legend>
        <div class="symbols">${SYMBOLS.map((s, i) => `
          <button type="button" data-symbol="${i}">${symbol(i)}<span>${s.name}</span></button>`).join('')}</div>
      </fieldset>
      <p id="join-error" class="err" role="alert"></p>
      <button class="btn">מתחילים לשחק</button>
    </div>
  </form>`;

export function bindJoinForm() {
  let { group } = state.seat;
  const mark = () => {
    const code = cleanCode($('join-code').value);
    each('[data-ready]', (b) => b.setAttribute('aria-pressed', b.dataset.ready === code));
    each('[data-symbol]', (b) => b.setAttribute('aria-pressed', Number(b.dataset.symbol) === group));
    $('join-error').textContent = '';
  };
  mark();
  $('join-code').oninput = mark;
  each('[data-ready]', (b) => (b.onclick = () => {
    $('join-code').value = b.dataset.ready;
    mark();
  }));
  each('[data-symbol]', (b) => (b.onclick = () => {
    group = Number(b.dataset.symbol);
    mark();
  }));
  $('join').onsubmit = (event) => {
    event.preventDefault();
    const code = cleanCode($('join-code').value);
    $('join-code').value = code;
    const say = (message) => ($('join-error').textContent = message);
    if (!code) return say('חסר קוד משחק. אפשר גם לבחור משחק מוכן.');
    if (!state.store.getGame(code)) return say('אין משחק עם הקוד הזה. בדקו את האותיות.');
    if (group === null) return say('בחרו את הסמל של הקבוצה.');
    sitDown(code, group);
  };
}
