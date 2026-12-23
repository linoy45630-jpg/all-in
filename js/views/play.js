// The table: choose or scan a card, see the question, mark it right or wrong.
import { COLOR_KEYS, cleanCode, colorFromScan, pickQuestion } from '../lib/game.js';
import { readPhoto, watchCamera } from '../lib/scanner.js';
import { COLORS, card, cardNumber, chip, esc, paint, rightChip, wrongChip } from '../lib/theme.js';
import { $, each, memory, root, toast } from '../lib/ui.js';
import { go, leaveScreen, onLeave, state } from '../state.js';
import { bindJoinForm, joinForm } from './join.js';

/* ---------- coming and going ---------- */

function takeSeat(code, id, game) {
  state.table?.stop();
  const table = { code, id, game, answers: [], screen: 'table', drawn: null, answerKey: null };
  state.table = table;
  state.seat = { code, id };
  memory.set('allin-seat', { code, id, seated: true });
  state.store.openTable(code, id);
  table.stop = state.store.watchAnswers(code, id, (answers) => {
    table.answers = answers;
    if (state.table === table && $('score')) $('score').textContent = score();
  });
}

export function sitDown(code, id, game) {
  takeSeat(code, id, game);
  go('play');
}

function standUp() {
  state.table.stop();
  state.table = null;
  memory.set('allin-seat', { ...state.seat, seated: false });
  showPlay();
}

/** Back to the seat remembered on this device, for example after the page was reloaded. */
function returnToSeat() {
  const { code, id, seated } = state.seat;
  if (state.table) return true;
  const game = seated && state.store.getGame(code);
  if (!game) return false;
  takeSeat(code, id, game);
  return true;
}

/** An invitation link: #join-CODE-TABLE. */
export function joinFromLink(rawCode, rawId) {
  const code = cleanCode(rawCode);
  const id = cleanCode(rawId);
  const game = state.store.getGame(code);
  if (game) {
    takeSeat(code, id, game);
    return location.replace('#play');
  }
  location.replace('#home');
  setTimeout(() => toast('אין משחק עם הקוד שבקישור.'), 100);
}

/** A board code that opened the site from the phone's own camera: #card-RED. */
export function openCard(color) {
  if (returnToSeat()) draw(color);
  history.replaceState(null, '', '#play');
  showPlay();
}

/* ---------- moves ---------- */

function draw(color) {
  const { table } = state;
  const picked = pickQuestion(table.game, color, table.answers, table.drawn?.question.id);
  table.drawn = { ...picked, color, suit: Math.floor(Math.random() * 4) };
  table.screen = 'question';
}

function show(screen) {
  leaveScreen();
  state.table.screen = screen;
  scrollTo(0, 0);
  screens[screen]();
}

function drawAndShow(color) {
  draw(color);
  show('question');
}

function answer(ok) {
  const { code, id, drawn } = state.table;
  state.table.answerKey = state.store.addAnswer(code, id, {
    q: drawn.question.id, color: drawn.color, ok, at: Date.now(),
  });
  show(ok ? 'right' : 'wrong');
}

function undoAnswer() {
  const { code, id, answerKey } = state.table;
  state.store.removeAnswer(code, id, answerKey);
  show('question');
}

/* ---------- screens ---------- */

function score() {
  const { answers } = state.table;
  if (!answers.length) return 'עוד לא נענו שאלות';
  return `${answers.filter((a) => a.ok).length} נכונות מתוך ${answers.length}`;
}

const strip = () => `
  <div class="strip">
    <div><b>${esc(state.table.game.topic)}</b>
      <small>משחק <bdi>${esc(state.table.code)}</bdi>, שולחן <bdi>${esc(state.table.id)}</bdi></small></div>
    <small id="score">${score()}</small>
  </div>`;

const screens = {
  table() {
    root().innerHTML = `
      <section class="play">${strip()}
        <div class="sides">
          <div>
            <h1>נחתם על קלף?</h1>
            <p>סרקו את הקוד שעליו, והשאלה תיפתח.</p>
            <button class="btn scan" id="scan">סריקת קלף</button>
          </div>
          <div class="pick">
            <h2>בלי מצלמה? בחרו את צבע הקלף</h2>
            <div class="minis">${COLOR_KEYS.map((key) => `
              <button data-card="${key}" style="${paint(key)}" aria-label="קלף ${COLORS[key].name}">${cardNumber(key)}</button>`).join('')}
            </div>
          </div>
        </div>
        <p class="leave"><button class="btn line" id="leave">יציאה מהשולחן</button></p>
      </section>`;
    $('scan').onclick = () => show('scan');
    $('leave').onclick = standUp;
    each('[data-card]', (button) => (button.onclick = () => drawAndShow(button.dataset.card)));
  },

  scan() {
    root().innerHTML = `
      <section class="play">${strip()}
        <div class="sides">
          <div class="camera"><video id="video" playsinline muted></video><i></i></div>
          <div class="scan-help">
            <p id="scan-message" role="status">מפעילים את המצלמה…</p>
            <label class="btn line photo">צילום או תמונה של הקוד
              <input type="file" id="photo" accept="image/*" capture="environment"></label>
            <button class="btn line" id="back">חזרה</button>
          </div>
        </div>
      </section>`;
    const say = (message) => {
      if ($('scan-message')) $('scan-message').textContent = message;
    };
    const found = (text) => {
      const color = colorFromScan(text);
      if (color) drawAndShow(color);
      else say('זה לא קלף מהלוח. נסו קוד אחר.');
      return Boolean(color);
    };

    $('back').onclick = () => show('table');
    $('photo').onchange = async ({ target }) => {
      const [file] = target.files;
      target.value = '';
      if (!file) return;
      say('קוראים את התמונה…');
      try {
        const text = await readPhoto(file);
        if (!$('scan-message')) return;
        if (text) found(text);
        else say('לא נמצא קוד בתמונה. צלמו מקרוב, קלף אחד בלבד.');
      } catch (error) {
        console.error(error);
        say('אי אפשר לקרוא את התמונה הזו.');
      }
    };

    const camera = watchCamera($('video'), found);
    onLeave(camera.stop);
    camera.ready.then(
      () => say('כוונו את המצלמה אל הקוד שעל הקלף'),
      () => {
        const box = root().querySelector('.camera');
        if (!box) return;
        box.hidden = true;
        say('המצלמה לא זמינה כאן. אפשר לצלם את הקוד בכפתור שלמטה, או לחזור ולבחור את צבע הקלף.');
      },
    );
  },

  question() {
    const { category, question, joker, color, suit } = state.table.drawn;
    root().innerHTML = `
      <section class="play">${strip()}
        <div class="sides question">
          <div class="deal">${card(color, (joker ? 'ג׳וקר: ' : '') + category.name, question.q, { suit })}</div>
          <div>
            <p class="judge">עניתם? המנחה מסמן</p>
            <div class="marks">
              <button id="right" aria-label="וי, התשובה נכונה">${rightChip()}</button>
              <button id="wrong" aria-label="איקס, התשובה שגויה">${wrongChip()}</button>
            </div>
          </div>
        </div>
      </section>`;
    $('right').onclick = () => answer(true);
    $('wrong').onclick = () => answer(false);
  },

  right() {
    const { color } = state.table.drawn;
    result(`
      <h1>זכיתם בג׳יטון!</h1>${chip(color, 'prize')}
      <p class="say">קחו מהלוח ג׳יטון ${COLORS[color].name}</p>
      <p>השאירו אותו עם הצבע למעלה. את הניקוד מגלים בסוף.</p>`, 'כיוון לתשובה');
  },

  wrong() {
    result(`
      <h1 class="fold">פולד</h1>
      <p class="say">התשובה לא נכונה הפעם</p>
      <p>בלי ג׳יטון, והתור עובר הלאה.</p>`, 'מה היה עובד?');
  },
};

function result(message, hintTitle) {
  const hint = state.table.drawn.question.a;
  root().innerHTML = `
    <section class="play">${strip()}
      <div class="sides">
        <div>${message}</div>
        <div class="then">
          ${hint ? `<div class="hint"><b>${hintTitle}</b><br>${esc(hint)}</div>` : ''}
          <button class="btn" id="next">לתור הבא</button>
          <button class="btn line" id="undo">סומן בטעות? חזרה לשאלה</button>
        </div>
      </div>
    </section>`;
  $('next').onclick = () => show('table');
  $('undo').onclick = undoAnswer;
}

export function showPlay() {
  if (returnToSeat()) return show(state.table.screen);
  root().innerHTML = `
    <section class="play narrow"><h1>נכנסים לשולחן</h1>
      <p>כל שולחן משחק לבד, גם כשכולם באותו משחק.</p>${joinForm()}</section>`;
  bindJoinForm(sitDown);
}
