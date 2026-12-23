// The form that asks for a game code and a table id. Used on two screens.
import { cleanCode } from '../lib/game.js';
import { esc } from '../lib/theme.js';
import { $, each } from '../lib/ui.js';
import { state } from '../state.js';

export const joinForm = () => `
  <form class="panel join" id="join">
    <div class="two">
      <div><label for="join-code">קוד משחק</label>
        <input class="code" id="join-code" autocomplete="off" maxlength="10" value="${esc(state.seat.code)}" placeholder="HABITS"></div>
      <div><label for="join-table">מזהה שולחן</label>
        <input class="code" id="join-table" autocomplete="off" maxlength="10" value="${esc(state.seat.id || '1')}"></div>
    </div>
    <div id="join-error" role="alert"></div>
    <button class="btn ox">נכנסים לשולחן</button>
    <p class="ready-title">או נכנסים ישר למשחק מוכן</p>
    <div class="ready">${state.store.games().map((g) => `
      <button type="button" data-ready="${esc(g.key)}">${esc(g.topic)}</button>`).join('')}</div>
  </form>`;

/** onSit(code, id, game) is called with a game that exists. Any table id opens a table. */
export function bindJoinForm(onSit) {
  const say = (message) => {
    $('join-error').innerHTML = `<p class="err">${esc(message)}</p>`;
  };
  const enter = () => {
    const code = cleanCode($('join-code').value);
    const id = cleanCode($('join-table').value);
    $('join-code').value = code;
    $('join-table').value = id;
    if (!code || !id) return say('צריך גם קוד משחק וגם מזהה שולחן.');
    const game = state.store.getGame(code);
    if (!game) return say('אין משחק עם הקוד הזה. בדקו את האותיות.');
    onSit(code, id, game);
  };
  $('join').onsubmit = (event) => {
    event.preventDefault();
    enter();
  };
  each('[data-ready]', (button) => (button.onclick = () => {
    $('join-code').value = button.dataset.ready;
    if (!$('join-table').value) $('join-table').value = '1';
    enter();
  }));
}
