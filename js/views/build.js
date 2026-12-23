// The builder: the shelf of games, the editor, and the tables of a saved game.
import {
  COLOR_KEYS, MAX_CATEGORIES, MIN_CATEGORIES, cleanCode, filledQuestions, freeColors,
  newCategory, newDraft, newId, parseBulk, problems, toGame,
} from '../lib/game.js';
import { COLORS, card, esc, paint } from '../lib/theme.js';
import { $, each, root, toast } from '../lib/ui.js';
import { onLeave, leaveScreen, state } from '../state.js';
import { sitDown } from './play.js';

export function showBuilder() {
  leaveScreen();
  if (state.draft) showEditor();
  else showShelf();
}

const startEditing = (draft) => {
  state.draft = draft;
  scrollTo(0, 0);
  showBuilder();
};

const editDraft = ({ key, topic, cats }) =>
  ({ isNew: false, code: key, topic, cats, selected: 0, spare: [] });

const demoNote = '<p class="demo-note">זו הדגמה: אפשר לבנות משחק ולשחק בו מיד, אבל הוא לא נשמר אחרי סגירה או רענון של הדף.</p>';

/* ---------- all games ---------- */

function showShelf() {
  const games = state.store.games();
  const one = (g) => `
    <article class="panel game">
      <h2>${esc(g.topic)}</h2>
      <div class="dots">${g.cats.map((c) => `<i style="background:${COLORS[c.color]?.bg}"></i>`).join('')}</div>
      <p>${g.cats.length} קטגוריות, ${g.cats.reduce((n, c) => n + c.questions.length, 0)} שאלות<br>קוד <b>${esc(g.key)}</b></p>
      <div class="actions"><button class="btn ox" data-edit="${esc(g.key)}">עריכה ושולחנות</button>
        <button class="btn line" data-copy="${esc(g.key)}">שכפול</button></div>
    </article>`;
  root().innerHTML = `
    <div class="top"><h1>המשחקים</h1><button class="btn" id="new">משחק חדש</button></div>
    ${demoNote}
    <div class="shelf">${games.map(one).join('')}</div>`;

  const find = (key) => games.find((g) => g.key === key);
  $('new').onclick = () => startEditing(newDraft());
  each('[data-edit]', (b) => (b.onclick = () => startEditing(editDraft(find(b.dataset.edit)))));
  each('[data-copy]', (b) => (b.onclick = () => {
    const { topic, cats } = find(b.dataset.copy);
    startEditing({ ...newDraft(), topic: `${topic} (עותק)`.slice(0, 60), cats });
  }));
}

/* ---------- one game ---------- */

const basics = (d) => `
  <div class="panel basics">
    <div><label for="topic">נושא המשחק</label>
      <input id="topic" maxlength="60" value="${esc(d.topic)}" placeholder="למשל: שירות לקוחות"></div>
    <div><label for="game-code">קוד משחק</label>
      <input class="code" id="game-code" maxlength="10" value="${esc(d.code)}" ${d.isNew ? '' : 'disabled'}>
      <p class="note">${d.isNew ? 'אותיות באנגלית וספרות' : 'הקוד נקבע ולא משתנה'}</p></div>
    ${d.isNew
      ? `<div><label for="first-table">מזהה שולחן ראשון</label>
          <input class="code" id="first-table" maxlength="10" value="${esc(d.tableId)}">
          <p class="note">אפשר להוסיף עוד אחרי השמירה</p></div>`
      : `<div><span class="label">שולחנות</span>
          <button class="link" id="to-tables">ניהול מזהי השולחנות למטה</button></div>`}
  </div>`;

const tab = (c, i, selected) => `
  <button class="tab" role="tab" aria-selected="${i === selected}" data-tab="${i}" style="${paint(c.color)}"><span>${esc(c.name || 'בלי שם')}</span><small>${filledQuestions(c).length}</small></button>`;

function categories(d) {
  const free = freeColors(d.cats);
  const n = d.cats.length;
  return `
    <div class="rail">
      <div class="count">
        <button class="step" id="less" aria-label="פחות קטגוריות" ${n <= MIN_CATEGORIES ? 'disabled' : ''}>−</button>
        <span aria-live="polite">${n} קטגוריות</span>
        <button class="step" id="more" aria-label="עוד קטגוריה" ${n >= MAX_CATEGORIES ? 'disabled' : ''}>+</button>
      </div>
      <div class="tabs" role="tablist">${d.cats.map((c, i) => tab(c, i, d.selected)).join('')}</div>
      ${free.length ? `<p class="jokers">הצבעים שנשארו (${free.map((k) => COLORS[k].name).join(', ')}) הם ג׳וקר: השאלה תגיע מקטגוריה אקראית.</p>` : ''}
    </div>`;
}

const questionRow = (q, i) => `
  <li data-question="${esc(q.id)}">
    <div><label for="q-${esc(q.id)}">שאלה ${i + 1}</label>
      <textarea id="q-${esc(q.id)}" rows="2" maxlength="220">${esc(q.q)}</textarea></div>
    <button class="remove" aria-label="מחיקת שאלה ${i + 1}">×</button>
    <div><label for="a-${esc(q.id)}">כיוון לתשובה <span class="note">(לא חובה)</span></label>
      <textarea id="a-${esc(q.id)}" rows="1" maxlength="260">${esc(q.a)}</textarea></div>
  </li>`;

const editor = (c) => `
  <section class="panel edit">
    <div><label for="category-name">שם הקטגוריה</label>
      <input id="category-name" maxlength="40" value="${esc(c.name)}" placeholder="למשל: הקשבה ללקוח"></div>
    <div><span class="label">הצבע שלה בלוח</span>
      <div class="swatches">${COLOR_KEYS.map((key) => `
        <button data-swatch="${key}" style="background:${COLORS[key].bg}" aria-label="${COLORS[key].name}" aria-pressed="${key === c.color}"></button>`).join('')}</div></div>
    <h2>השאלות</h2>
    <ul class="questions">${c.questions.map(questionRow).join('')}</ul>
    <button class="btn ox" id="add-question">הוספת שאלה</button>
    <details><summary>הדבקה של כמה שאלות יחד</summary>
      <label for="bulk">שאלה בכל שורה. אפשר להוסיף | ואחריו כיוון לתשובה</label>
      <textarea id="bulk" rows="4"></textarea>
      <button class="btn line" id="add-bulk">הוספת השורות</button></details>
  </section>`;

const tablesPanel = `
  <section class="panel tables" id="tables"><h2>שולחנות</h2>
    <p>לכל לוח נותנים מזהה משלו. כך כמה קבוצות משחקות באותו משחק בלי להתנגש.</p>
    <form class="open" id="open-form"><div><label for="table-id">מזהה חדש</label>
      <input class="code" id="table-id" maxlength="10"></div><button class="btn ox">פתיחת שולחן</button></form>
    <ul id="table-list"></ul>
  </section>`;

function showEditor() {
  const d = state.draft;
  root().innerHTML = `
    <div class="top"><h1>${d.isNew ? 'משחק חדש' : 'עריכת משחק'}</h1>
      <button class="btn line" id="to-shelf">לכל המשחקים</button>
      <button class="btn" id="save">שמירת המשחק</button></div>
    ${demoNote}
    <div id="save-error" role="alert"></div>
    ${basics(d)}
    <div class="work">${categories(d)}${editor(d.cats[d.selected])}
      <aside class="preview"><p>כך זה ייראה בסריקה</p><div id="preview"></div></aside></div>
    ${d.isNew ? '' : tablesPanel}`;
  updatePreview();
  root().querySelector('.tab[aria-selected=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  bindBasics(d);
  bindCategories(d);
  bindQuestions(d);
  if (!d.isNew) bindTables(d.code);
}

const redraw = () => showBuilder();

/** Refreshes the names, the counts and the sample card without touching the field being typed in. */
function updatePreview() {
  const d = state.draft;
  const c = d.cats[d.selected];
  const q = c.questions.find((x) => x.id === d.focus) ?? filledQuestions(c)[0];
  each('.tab', (button) => {
    const cat = d.cats[Number(button.dataset.tab)];
    button.querySelector('span').textContent = cat.name || 'בלי שם';
    button.querySelector('small').textContent = filledQuestions(cat).length;
  });
  $('preview').innerHTML = card(c.color, c.name || 'שם הקטגוריה', q?.q || 'כאן תופיע השאלה', { small: true });
}

function bindBasics(d) {
  $('to-shelf').onclick = () => startEditing(null);
  $('save').onclick = save;
  $('topic').oninput = (e) => (d.topic = e.target.value);
  const codeField = (id, field) => {
    $(id).oninput = (e) => (d[field] = cleanCode(e.target.value));
    $(id).onchange = (e) => (e.target.value = d[field]);
  };
  if (d.isNew) {
    codeField('game-code', 'code');
    codeField('first-table', 'tableId');
  } else {
    $('to-tables').onclick = () => $('tables').scrollIntoView({ behavior: 'smooth' });
  }
}

function bindCategories(d) {
  const current = d.cats[d.selected];
  $('less').onclick = () => {
    d.spare.push(d.cats.pop());
    d.selected = Math.min(d.selected, d.cats.length - 1);
    redraw();
  };
  $('more').onclick = () => {
    const free = freeColors(d.cats);
    const back = d.spare.pop();
    d.cats.push(back ? { ...back, color: free.includes(back.color) ? back.color : free[0] } : newCategory(free[0]));
    d.selected = d.cats.length - 1;
    redraw();
    $('category-name').focus();
  };
  each('[data-tab]', (button) => (button.onclick = () => {
    d.selected = Number(button.dataset.tab);
    d.focus = null;
    redraw();
    root().querySelector(`[data-tab="${d.selected}"]`).focus();
  }));
  each('[data-swatch]', (button) => (button.onclick = () => {
    const color = button.dataset.swatch;
    const other = d.cats.find((c) => c.color === color);
    if (other) other.color = current.color; // the two categories trade colours
    current.color = color;
    redraw();
    root().querySelector(`[data-swatch="${color}"]`).focus();
  }));
  $('category-name').oninput = (e) => {
    current.name = e.target.value;
    updatePreview();
  };
}

function bindQuestions(d) {
  const c = d.cats[d.selected];
  each('[data-question]', (row) => {
    const q = c.questions.find((x) => x.id === row.dataset.question);
    const preview = () => {
      d.focus = q.id;
      updatePreview();
    };
    $(`q-${q.id}`).onfocus = preview;
    $(`q-${q.id}`).oninput = (e) => {
      q.q = e.target.value;
      preview();
    };
    $(`a-${q.id}`).oninput = (e) => (q.a = e.target.value);
    row.querySelector('.remove').onclick = () => {
      const index = c.questions.indexOf(q);
      c.questions.splice(index, 1);
      redraw();
      toast('השאלה נמחקה', () => {
        c.questions.splice(index, 0, q);
        if (state.draft === d && location.hash === '#build') redraw();
      });
    };
  });
  $('add-question').onclick = () => {
    const q = { id: newId(), q: '', a: '' };
    c.questions.push(q);
    redraw();
    $(`q-${q.id}`).focus();
  };
  $('add-bulk').onclick = () => {
    const added = parseBulk($('bulk').value);
    if (!added.length) return;
    c.questions = [...filledQuestions(c), ...added];
    redraw();
    toast(added.length === 1 ? 'נוספה שאלה אחת' : `נוספו ${added.length} שאלות`);
  };
}

/* ---------- saving ---------- */

function describe({ type, category }, d) {
  const c = d.cats[category];
  return {
    topic: ['חסר נושא למשחק', 'topic'],
    code: ['קוד המשחק צריך לפחות 3 תווים', 'game-code'],
    table: ['חסר מזהה לשולחן הראשון', 'first-table'],
    name: [`לקטגוריה ${c && COLORS[c.color].feminine} אין שם`, 'category-name'],
    questions: [`אין שאלות ב״${c?.name}״`, 'add-question'],
  }[type];
}

function saveError(message) {
  $('save-error').innerHTML = `<div class="panel"><p class="err">${esc(message)}</p></div>`;
  scrollTo({ top: 0, behavior: 'smooth' });
}

function save() {
  const d = state.draft;
  const missing = problems(d);
  if (missing.length) {
    const [message, field] = describe(missing[0], d);
    if (missing[0].category !== undefined && missing[0].category !== d.selected) {
      d.selected = missing[0].category;
      redraw();
    }
    saveError(`לפני השמירה: ${message}${missing.length > 1 ? `, ועוד ${missing.length - 1}` : ''}`);
    return $(field).focus({ preventScroll: true });
  }
  if (d.isNew && state.store.getGame(d.code)) {
    saveError('הקוד הזה כבר תפוס. בחרו קוד אחר.');
    return $('game-code').focus({ preventScroll: true });
  }
  state.store.saveGame(d.code, toGame(d));
  const first = d.isNew;
  if (first) {
    d.isNew = false;
    state.store.openTable(d.code, d.tableId);
  }
  redraw();
  if (first) $('tables').scrollIntoView({ behavior: 'smooth' });
  toast(`המשחק מוכן. קוד ${d.code}`);
}

/* ---------- tables ---------- */

const inviteLink = (code, id) => `${location.origin}${location.pathname}#join-${code}-${id}`;

function bindTables(code) {
  let tables = [];
  $('open-form').onsubmit = (event) => {
    event.preventDefault();
    const id = cleanCode($('table-id').value);
    if (!id) return $('table-id').focus();
    if (tables.some((t) => t.id === id)) return toast(`שולחן ${id} כבר פתוח`);
    state.store.openTable(code, id);
    toast(`שולחן ${id} נפתח`);
  };
  onLeave(state.store.watchTables(code, (list) => {
    tables = list.sort((a, b) => a.id.localeCompare(b.id, 'he', { numeric: true }));
    if (!$('table-list')) return;
    let next = 1;
    while (tables.some((t) => t.id === String(next))) next += 1;
    if (document.activeElement !== $('table-id')) $('table-id').value = next;
    $('table-list').innerHTML = tables.map((t) => `
      <li><b>${esc(t.id)}</b><span>קוד <bdi>${esc(code)}</bdi>, שולחן <bdi>${esc(t.id)}</bdi></span>
        ${state.store.isReady(code) ? `<button class="btn line" data-invite="${esc(t.id)}">העתקת הזמנה</button>` : ''}
        <button class="btn ox" data-enter="${esc(t.id)}">כניסה</button></li>`).join('') || '<li>עוד אין שולחנות פתוחים.</li>';
    each('[data-invite]', (b) => (b.onclick = async () => {
      const id = b.dataset.invite;
      try {
        await navigator.clipboard.writeText(
          `משחקים אול אין!\n${inviteLink(code, id)}\nקוד משחק: ${code}, מזהה שולחן: ${id}`);
        toast('ההזמנה הועתקה');
      } catch {
        toast(`קוד ${code}, שולחן ${id}`);
      }
    }));
    each('[data-enter]', (b) => (b.onclick = () => sitDown(code, b.dataset.enter, state.store.getGame(code))));
  }));
}
