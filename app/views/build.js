// The builder: all the games, and the editor of one game with a sample question beside it.
import {
  COLOR_KEYS, MAX_TOPICS, MAX_WRONG, MIN_TOPICS, SURPRISE, cleanCode, freeColors, fullQuestions,
  fullSurprises, newDraft, newQuestion, newSurprise, newTopic, parseQuestions, parseSurprises,
  problems, toGame,
} from '../lib/game.js';
import { COLORS, esc, paint, questionPicture } from '../lib/look.js';
import { $, each, root, toast } from '../lib/ui.js';
import { go, state } from '../state.js';

export function showBuilder() {
  if (state.draft) showEditor();
  else showShelf();
}

const startEditing = (draft) => {
  state.draft = draft;
  scrollTo(0, 0);
  showBuilder();
};

const demoNote = '<p class="demo-note">זו הדגמה: אפשר לבנות ולשחק מיד, אבל המשחק לא נשמר אחרי סגירה או רענון של הדף.</p>';

/* ---------- all games ---------- */

function showShelf() {
  const games = state.store.games();
  root().innerHTML = `
    <div class="top"><h1>בונים משחק</h1><button class="btn" id="new">משחק חדש</button></div>
    ${demoNote}
    <div class="shelf">${games.map((g) => `
      <article class="panel game">
        <div class="dots">${g.cats.map((c) => `<i style="background:${COLORS[c.color].bg}"></i>`).join('')}</div>
        <h2>${esc(g.topic)}</h2>
        <p>${g.cats.length} נושאים, ${g.cats.reduce((n, c) => n + c.questions.length, 0)} שאלות, ${g.surprises.length} דילמות<br>
          קוד <b dir="ltr">${esc(g.key)}</b></p>
        <div class="actions"><button class="btn" data-edit="${esc(g.key)}">עריכה</button>
          <button class="btn line" data-copy="${esc(g.key)}">שכפול</button></div>
      </article>`).join('')}</div>`;
  const find = (key) => games.find((g) => g.key === key);
  $('new').onclick = () => startEditing(newDraft());
  each('[data-edit]', (b) => (b.onclick = () => {
    const { key, topic, cats, surprises } = find(b.dataset.edit);
    startEditing({ isNew: false, code: key, topic, cats, surprises, selected: 0, spare: [] });
  }));
  each('[data-copy]', (b) => (b.onclick = () => {
    const { topic, cats, surprises } = find(b.dataset.copy);
    startEditing({ ...newDraft(), topic: `${topic} (עותק)`.slice(0, 60), cats, surprises });
  }));
}

/* ---------- one game ---------- */

const basics = (d) => `
  <div class="panel basics">
    <div><label for="topic">שם המשחק</label>
      <input id="topic" maxlength="60" value="${esc(d.topic)}" placeholder="למשל: שירות לקוחות"></div>
    <div><label for="game-code">קוד משחק</label>
      <input class="code" id="game-code" maxlength="10" value="${esc(d.code)}" ${d.isNew ? '' : 'disabled'}>
      <p class="note">${d.isNew ? 'אותיות באנגלית וספרות' : 'הקוד נקבע ולא משתנה'}</p></div>
  </div>`;

const topicTab = (c, i, selected) => `
  <button class="tab" role="tab" aria-selected="${i === selected}" data-tab="${i}" style="${paint(c.color)}">
    <span>${esc(c.name || 'בלי שם')}</span><small>${fullQuestions(c).length}</small></button>`;

const topics = (d) => `
  <div class="rail">
    <div class="count">
      <button class="step" id="less" aria-label="פחות נושאים" ${d.cats.length <= MIN_TOPICS ? 'disabled' : ''}>−</button>
      <span aria-live="polite">${d.cats.length} נושאים</span>
      <button class="step" id="more" aria-label="עוד נושא" ${d.cats.length >= MAX_TOPICS ? 'disabled' : ''}>+</button>
    </div>
    <div class="tabs" role="tablist">${d.cats.map((c, i) => topicTab(c, i, d.selected)).join('')}
      <button class="tab surprise" role="tab" aria-selected="${d.selected === SURPRISE}" data-tab="${SURPRISE}">
        <span>הפתעות</span><small>${fullSurprises(d).length}</small></button></div>
    ${d.cats.length < MAX_TOPICS ? '<p class="note">יש פחות משבעה נושאים, ולכן חלקם יופיעו בשני צבעים.</p>' : ''}
  </div>`;

const area = (id, label, value, max, rows = 1) => `
  <div><label for="${id}">${label}</label>
    <textarea id="${id}" rows="${rows}" maxlength="${max}">${esc(value)}</textarea></div>`;

const questionRow = (q, i, open) => `
  <li><details data-item="${esc(q.id)}" ${open ? 'open' : ''}>
    <summary><b>${i + 1}</b><span>${esc(q.q || 'שאלה חדשה')}</span></summary>
    <div class="fields">
      ${area(`q-${esc(q.id)}`, 'השאלה', q.q, 200, 2)}
      ${area(`right-${esc(q.id)}`, 'התשובה הנכונה', q.right, 90)}
      ${Array.from({ length: Math.max(2, q.wrong.length) }, (_, n) =>
        area(`wrong${n}-${esc(q.id)}`, `תשובה שגויה ${n + 1}`, q.wrong[n] ?? '', 90)).join('')}
      ${area(`why-${esc(q.id)}`, 'ההסבר שמופיע אחרי התשובה', q.why, 240, 2)}
      ${area(`talk-${esc(q.id)}`, 'שאלה לשיחה בקבוצה <span class="note">(לא חובה)</span>', q.talk, 160)}
      <div class="actions">${q.wrong.length < MAX_WRONG ? '<button class="link" data-more>עוד תשובה שגויה</button>' : ''}
        <button class="link remove" data-remove>מחיקת השאלה</button></div>
    </div></details></li>`;

const surpriseRow = (s, i, open) => `
  <li><details data-item="${esc(s.id)}" ${open ? 'open' : ''}>
    <summary><b>${i + 1}</b><span>${esc(s.q || 'דילמה חדשה')}</span></summary>
    <div class="fields">
      ${area(`q-${esc(s.id)}`, 'הדילמה', s.q, 240, 3)}
      ${area(`look-${esc(s.id)}`, 'למנחה: מה יש בנימוק טוב <span class="note">(לא חובה)</span>', s.look, 200, 2)}
      <div class="actions"><button class="link remove" data-remove>מחיקת הדילמה</button></div>
    </div></details></li>`;

const paste = (help) => `
  <details class="paste"><summary>הדבקה של כמה יחד</summary>
    <label for="bulk">${help}</label><textarea id="bulk" rows="4"></textarea>
    <button class="btn line" id="add-bulk">הוספת השורות</button></details>`;

const topicEditor = (d, c) => `
  <section class="panel edit">
    <div class="topic-row"><div><label for="topic-name">שם הנושא</label>
      <input id="topic-name" maxlength="24" value="${esc(c.name)}" placeholder="למשל: הקשבה"></div>
    <div><span class="label">הצבע על הלוח</span>
      <div class="swatches">${COLOR_KEYS.map((key) => `
        <button data-swatch="${key}" style="background:${COLORS[key].bg}" aria-label="${COLORS[key].name}" aria-pressed="${key === c.color}"></button>`).join('')}</div></div></div>
    <h2>השאלות</h2>
    <ul class="questions">${c.questions.map((q, i) => questionRow(q, i, q.id === d.open)).join('')}</ul>
    <button class="btn" id="add">הוספת שאלה</button>
    ${paste('כל שאלה בשורה: שאלה | תשובה נכונה | תשובה שגויה | תשובה שגויה')}
  </section>`;

const surpriseEditor = (d) => `
  <section class="panel edit">
    <h2>הפתעות</h2>
    <p>דילמות בלי תשובה אחת נכונה. הקבוצה מסבירה מה תעשה, והמנחה מאשר את הנימוק.</p>
    <ul class="questions">${d.surprises.map((s, i) => surpriseRow(s, i, s.id === d.open)).join('')}</ul>
    <button class="btn" id="add">הוספת דילמה</button>
    ${paste('כל דילמה בשורה: דילמה | מה יש בנימוק טוב')}
  </section>`;

const readyPanel = (d) => `
  <section class="panel made" id="made"><h2>המשחק מוכן</h2>
    <p>קוד המשחק: <b dir="ltr">${esc(d.code)}</b></p>
    <div class="actions"><button class="btn" id="play-it">משחקים בו</button>
      ${state.store.isReady(d.code) ? '<button class="btn line" id="invite">העתקת הזמנה לקבוצות</button>' : ''}</div>
  </section>`;

function showEditor() {
  const d = state.draft;
  const list = d.selected === SURPRISE ? d.surprises : d.cats[d.selected].questions;
  if (!list.some((x) => x.id === d.open) && d.open !== '') d.open = list[0]?.id;
  root().innerHTML = `
    <div class="top"><h1>${d.isNew ? 'משחק חדש' : 'עריכת משחק'}</h1>
      <button class="btn line" id="to-shelf">לכל המשחקים</button>
      <button class="btn" id="save">שמירת המשחק</button></div>
    ${demoNote}
    <div id="save-error" role="alert"></div>
    ${d.isNew ? '' : readyPanel(d)}
    ${basics(d)}
    <div class="work">${topics(d)}${d.selected === SURPRISE ? surpriseEditor(d) : topicEditor(d, d.cats[d.selected])}
      <aside class="preview"><h2 class="small-title">כך זה ייראה בטלפון</h2><div id="preview"></div></aside></div>`;
  updatePreview();
  bindBasics(d);
  bindTopics(d);
  bindItems(d, list);
}

function updatePicture() {
  const d = state.draft;
  if (d.selected === SURPRISE) {
    const item = d.surprises.find((x) => x.id === d.open) ?? d.surprises[0];
    $('preview').innerHTML = questionPicture('7', 'הפתעה: דילמה', item?.q || 'כאן תופיע הדילמה', []);
    return;
  }
  const c = d.cats[d.selected];
  const q = c.questions.find((x) => x.id === d.open) ?? c.questions[0];
  const answers = q ? [q.right, ...q.wrong].filter((text) => text.trim()) : [];
  $('preview').innerHTML = questionPicture(c.color, c.name || 'שם הנושא', q?.q || 'כאן תופיע השאלה',
    answers.length ? answers : ['תשובה', 'תשובה']);
}

/** Refreshes names, counts and the sample question without touching the field being typed in. */
function updatePreview() {
  const d = state.draft;
  each('.tab', (button) => {
    const c = d.cats[button.dataset.tab];
    if (c) button.querySelector('span').textContent = c.name || 'בלי שם';
    button.querySelector('small').textContent = c ? fullQuestions(c).length : fullSurprises(d).length;
  });
  updatePicture();
}

function bindBasics(d) {
  $('to-shelf').onclick = () => startEditing(null);
  $('save').onclick = save;
  $('topic').oninput = (e) => (d.topic = e.target.value);
  if (d.isNew) {
    $('game-code').oninput = (e) => (d.code = cleanCode(e.target.value));
    $('game-code').onchange = (e) => (e.target.value = d.code);
    return;
  }
  $('play-it').onclick = () => {
    state.seat = { code: d.code, group: null };
    state.turn = null;
    go('play');
  };
  if ($('invite')) $('invite').onclick = async () => {
    try {
      await navigator.clipboard.writeText(
        `משחקים חשכלופול!\n${location.origin}${location.pathname}#join-${d.code}\nקוד משחק: ${d.code}`);
      toast('ההזמנה הועתקה');
    } catch {
      toast(`קוד המשחק: ${d.code}`);
    }
  };
}

function bindTopics(d) {
  $('less').onclick = () => {
    d.spare.push(d.cats.pop());
    if (d.selected !== SURPRISE) d.selected = Math.min(d.selected, d.cats.length - 1);
    showEditor();
  };
  $('more').onclick = () => {
    const free = freeColors(d.cats);
    const back = d.spare.pop();
    d.cats.push(back ? { ...back, color: free.includes(back.color) ? back.color : free[0] } : newTopic(free[0]));
    d.selected = d.cats.length - 1;
    showEditor();
    $('topic-name').focus();
  };
  each('[data-tab]', (button) => (button.onclick = () => {
    const { tab } = button.dataset;
    d.selected = tab === SURPRISE ? tab : Number(tab);
    d.open = null;
    const { scrollLeft } = root().querySelector('.tabs');
    showEditor();
    root().querySelector('.tabs').scrollLeft = scrollLeft;
    root().querySelector(`[data-tab="${tab}"]`).focus({ preventScroll: true });
  }));
  if (d.selected === SURPRISE) return;
  const current = d.cats[d.selected];
  each('[data-swatch]', (button) => (button.onclick = () => {
    const color = button.dataset.swatch;
    const other = d.cats.find((c) => c.color === color);
    if (other) other.color = current.color; // the two topics trade colours
    current.color = color;
    showEditor();
    root().querySelector(`[data-swatch="${color}"]`).focus({ preventScroll: true });
  }));
  $('topic-name').oninput = (e) => {
    current.name = e.target.value;
    updatePreview();
  };
}

function bindItems(d, list) {
  const surprise = d.selected === SURPRISE;
  each('[data-item]', (box) => {
    const item = list.find((x) => x.id === box.dataset.item);
    const field = (name, set) => {
      const input = $(`${name}-${item.id}`);
      input.oninput = () => {
        set(input.value);
        if (name === 'q') box.querySelector('summary span').textContent = item.q || (surprise ? 'דילמה חדשה' : 'שאלה חדשה');
        updatePreview();
      };
    };
    field('q', (v) => (item.q = v));
    if (surprise) field('look', (v) => (item.look = v));
    else {
      ['right', 'why', 'talk'].forEach((name) => field(name, (v) => (item[name] = v)));
      box.querySelectorAll('[id^=wrong]').forEach((_, n) => field(`wrong${n}`, (v) => {
        while (item.wrong.length <= n) item.wrong.push('');
        item.wrong[n] = v;
      }));
    }
    box.querySelector('summary').onclick = () => {
      d.open = box.open ? '' : item.id; // '' keeps them all closed
      updatePicture();
      if (!box.open) each('[data-item][open]', (other) => (other.open = false));
    };
    const more = box.querySelector('[data-more]');
    if (more) more.onclick = () => {
      while (item.wrong.length < 2) item.wrong.push('');
      item.wrong.push('');
      showEditor();
      $(`wrong${item.wrong.length - 1}-${item.id}`).focus();
    };
    box.querySelector('[data-remove]').onclick = () => {
      const index = list.indexOf(item);
      list.splice(index, 1);
      showEditor();
      toast(surprise ? 'הדילמה נמחקה' : 'השאלה נמחקה', () => {
        list.splice(index, 0, item);
        if (state.draft === d && location.hash === '#build') showEditor();
      });
    };
  });
  $('add').onclick = () => {
    const item = surprise ? newSurprise() : newQuestion();
    list.push(item);
    d.open = item.id;
    showEditor();
    $(`q-${item.id}`).focus();
  };
  $('add-bulk').onclick = () => {
    const added = (surprise ? parseSurprises : parseQuestions)($('bulk').value);
    if (!added.length) return;
    const kept = list.filter((x) => x.q.trim());
    list.splice(0, list.length, ...kept, ...added);
    d.open = '';
    showEditor();
    toast(added.length === 1 ? 'נוספה שורה אחת' : `נוספו ${added.length} שורות`);
  };
}

/* ---------- saving ---------- */

function describe({ type, at, id }, d) {
  const name = d.cats[at]?.name;
  return {
    topic: ['חסר שם למשחק', 'topic'],
    code: ['קוד המשחק צריך לפחות 3 תווים', 'game-code'],
    name: [`לנושא ב${COLORS[d.cats[at]?.color]?.name} אין שם`, 'topic-name'],
    half: [`ב״${name}״ יש שאלה בלי תשובה נכונה או בלי תשובה שגויה`, `q-${id}`],
    questions: [`אין שאלות ב״${name}״`, 'add'],
    surprises: ['צריך לפחות דילמה אחת להפתעות', 'add'],
  }[type];
}

function saveError(message, field) {
  $('save-error').innerHTML = `<p class="panel err">${esc(message)}</p>`;
  $(field)?.focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: 'smooth' });
}

function save() {
  const d = state.draft;
  const missing = problems(d);
  if (missing.length) {
    const [first] = missing;
    if (first.at !== undefined) d.selected = first.at;
    if (first.id) d.open = first.id;
    showEditor();
    const [message, field] = describe(first, d);
    return saveError(`לפני השמירה: ${message}${missing.length > 1 ? `, ועוד ${missing.length - 1}` : ''}`, field);
  }
  if (d.isNew && state.store.getGame(d.code)) return saveError('הקוד הזה כבר תפוס. בחרו קוד אחר.', 'game-code');
  state.store.saveGame(d.code, toGame(d));
  if (state.seat.code === d.code) state.turn = null;
  d.isNew = false;
  showEditor();
  scrollTo({ top: 0, behavior: 'smooth' });
  toast('המשחק נשמר');
}
