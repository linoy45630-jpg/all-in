// A group's turn: scan a square, answer together, and see what to do on the board.
import { SYMBOLS, TEAM } from '../lib/art.js';
import {
  SURPRISE, isOpen, pickLeast, shuffled, squareFromScan, topicOf,
} from '../lib/game.js';
import { COLORS, bankerPicture, esc, lot, paint, symbol } from '../lib/look.js';
import { readPhoto, watchCamera } from '../lib/scanner.js';
import { $, each, memory, paintPage, root } from '../lib/ui.js';
import { go, leaveScreen, onLeave, state } from '../state.js';
import { bindJoinForm, joinForm } from './join.js';

/* ---------- coming and going ---------- */

function takeSeat(code, group) {
  state.seat = { code, group };
  memory.set('knowledge-tycoon-seat', { code, group, seated: true });
  state.turn = { game: state.store.getGame(code), asked: [], meeting: 0, screen: 'board', drawn: null };
}

export function sitDown(code, group) {
  takeSeat(code, group);
  go('play');
}

function standUp() {
  state.turn = null;
  state.seat = { ...state.seat, seated: false };
  memory.set('knowledge-tycoon-seat', state.seat);
  go('home');
}

/** Back to the game remembered on this device, for example after the page was reloaded. */
function returnToSeat() {
  const { code, group, seated } = state.seat;
  if (state.turn) return true;
  if (!seated || !SYMBOLS[group] || !state.store.getGame(code)) return false;
  takeSeat(code, group);
  return true;
}

/* ---------- moves ---------- */

function show(screen) {
  leaveScreen();
  state.turn.screen = screen;
  scrollTo(0, 0);
  screens[screen]();
}

function open(square) {
  const { turn } = state;
  if (square === SURPRISE) {
    openMeeting(turn.meeting);
    return;
  }
  const topic = topicOf(turn.game, square);
  const item = pickLeast(topic.questions, turn.asked, turn.drawn?.item.id);
  turn.asked.push(item.id);
  turn.drawn = {
    square, topic, item, chosen: null,
    options: !isOpen(turn.game) && shuffled([item.right, ...item.wrong]),
  };
  show(isOpen(turn.game) ? 'aloud' : 'question');
}

/**
 * A team meeting: one question for all the groups. The questions come in a fixed order, so
 * every phone shows the same one, and its number lets a group that fell behind catch up.
 */
function openMeeting(number) {
  const { turn } = state;
  const { surprises } = turn.game;
  const at = (number + surprises.length) % surprises.length;
  turn.meeting = at + 1;
  turn.drawn = { square: SURPRISE, item: surprises[at], at };
  show('surprise');
}

/* ---------- screens ---------- */

const bar = () => `
  <div class="group-bar">${symbol(state.seat.group)}
    <div><b>קבוצת ה${SYMBOLS[state.seat.group].name}</b><small>${esc(state.turn.game.topic)}</small></div>
    <button class="link" id="leave">יציאה</button></div>`;

const SURPRISE_PAGE = ['#e8212b', '#fff'];
const GOOD_PAGE = ['#c9f2d6', '#141414'];
const BAD_PAGE = ['#ffd9d4', '#141414'];

function draw(html, className = '', page = []) {
  paintPage(...page);
  root().innerHTML = `<section class="play ${className}">${bar()}${html}</section>`;
  $('leave').onclick = standUp;
}

const step = (picture, title, text) => `<li>${picture}<div><b>${title}</b><p>${text}</p></div></li>`;
const talk = (text) => (text ? `<div class="talk"><b>לדבר על זה בקבוצה</b><p>${esc(text)}</p></div>` : '');

const screens = {
  board() {
    draw(`
      <div class="sides">
        <div class="ask-scan">
          <h1>על מה נחתתם?</h1>
          <p>סרקו את הקוד שעל המשבצת, והשאלה תיפתח.</p>
          <button class="btn scan" id="scan">סריקת המשבצת</button>
          <p class="note">יש על המגרש בית שלכם? לא סורקים, והתור עובר.<br>מישהו נחת על ישיבת צוות? כל הקבוצות סורקות.</p>
        </div>
        <div>
          <h2 class="small-title">בלי מצלמה? בחרו את המשבצת</h2>
          <div class="squares">${state.turn.game.cats.map((c) => `
            <button data-square="${c.color}" style="${paint(c.color)}">${esc(c.name)}</button>`).join('')}
            <button data-square="${SURPRISE}" class="surprise"><svg viewBox="0 0 100 62" aria-hidden="true">${TEAM}</svg> ישיבת צוות</button></div>
        </div>
      </div>`);
    $('scan').onclick = () => show('scan');
    each('[data-square]', (b) => (b.onclick = () => open(b.dataset.square)));
  },

  scan() {
    draw(`
      <div class="sides">
        <div class="camera"><video id="video" playsinline muted></video><i></i></div>
        <div class="stack">
          <p id="scan-message" role="status">מפעילים את המצלמה…</p>
          <label class="btn line photo">צילום או תמונה של הקוד
            <input type="file" id="photo" accept="image/*" capture="environment"></label>
          <button class="btn line" id="back">חזרה</button>
        </div>
      </div>`);
    const say = (message) => {
      if ($('scan-message')) $('scan-message').textContent = message;
    };
    const found = (text) => {
      const square = squareFromScan(text);
      if (square) open(square);
      else say('הקוד הזה לא מהלוח של טייקון הידע. נסו קוד אחר.');
      return Boolean(square);
    };
    $('back').onclick = () => show('board');
    $('photo').onchange = async ({ target }) => {
      const [file] = target.files;
      target.value = '';
      if (!file) return;
      say('קוראים את התמונה…');
      try {
        const text = await readPhoto(file);
        if (!$('scan-message')) return;
        if (text) found(text);
        else say('לא נמצא קוד בתמונה. צלמו מקרוב משבצת אחת בלבד.');
      } catch (error) {
        console.error(error);
        say('אי אפשר לקרוא את התמונה הזו.');
      }
    };
    const camera = watchCamera($('video'), found);
    onLeave(camera.stop);
    camera.ready.then(
      () => say('כוונו את המצלמה אל הקוד שעל המשבצת'),
      () => {
        const box = root().querySelector('.camera');
        if (!box) return;
        box.hidden = true;
        say('המצלמה לא זמינה כאן. אפשר לצלם את הקוד בכפתור שלמטה, או לחזור ולבחור את המשבצת.');
      },
    );
  },

  question() {
    const { drawn } = state.turn;
    draw(`
      <h1 class="topic">${esc(drawn.topic.name)}</h1>
      <p class="ask">${esc(drawn.item.q)}</p>
      <div class="options">${drawn.options.map((text, i) => `
        <button data-option="${i}">${esc(text)}</button>`).join('')}</div>
      <button class="btn" id="answer">זו התשובה שלנו</button>`, 'one', [COLORS[drawn.square].bg, COLORS[drawn.square].ink]);
    const mark = () => {
      each('[data-option]', (b) => b.setAttribute('aria-pressed', drawn.options[b.dataset.option] === drawn.chosen));
      $('answer').disabled = drawn.chosen === null;
    };
    mark();
    each('[data-option]', (b) => (b.onclick = () => {
      drawn.chosen = drawn.options[b.dataset.option];
      mark();
    }));
    $('answer').onclick = () => show(drawn.chosen === drawn.item.right ? 'right' : 'wrong');
  },

  aloud() {
    const { drawn } = state.turn;
    draw(`
      <h1 class="topic">${esc(drawn.topic.name)}</h1>
      <p class="ask">${esc(drawn.item.q)}</p>
      <p>התייעצו וענו למנחה בעל פה.</p>
      <button class="btn" id="answer">ענינו</button>`, 'one', [COLORS[drawn.square].bg, COLORS[drawn.square].ink]);
    $('answer').onclick = () => show('answered');
  },

  answered() {
    const { square } = state.turn.drawn;
    draw(`
      <h1 class="asked">המנחה קיבל את התשובה?</h1>
      <div class="stack">
        <ul class="panel steps">
          ${step(lot(square, state.seat.group), 'כן, והמגרש פנוי', 'בנו עליו בית שלכם.')}
          ${step(lot(square, state.seat.group), 'כן, והמגרש תפוס', 'הנכס עובר אליכם. החליפו את הבית שלהם בשלכם.')}
          ${step(lot(square), 'לא', 'הלוח לא משתנה, והתור עובר.')}</ul>
        ${buttons(true)}
        <button class="btn line" id="undo">חזרה לשאלה</button></div>`, 'one');
    bindEnd('aloud');
  },

  right() {
    const { square, item } = state.turn.drawn;
    outcome('נכון!', 'good', item, `
      ${step(lot(square, state.seat.group), 'המגרש פנוי?', 'בנו עליו בית שלכם.')}
      ${step(lot(square, state.seat.group), 'המגרש תפוס?', 'הנכס עובר אליכם. החליפו את הבית שלהם בשלכם.')}`, true);
  },

  wrong() {
    const { square, item } = state.turn.drawn;
    const other = (state.seat.group + 1) % SYMBOLS.length;
    outcome('לא הפעם', 'bad', item, `
      ${step(lot(square), 'המגרש פנוי?', 'הוא נשאר פנוי.')}
      ${step(lot(square, other), 'המגרש תפוס?', 'הבית שלהם נשאר.')}`, false);
  },

  surprise() {
    const { item, at } = state.turn.drawn;
    const many = state.turn.game.surprises.length;
    draw(`
      <h1 class="topic">ישיבת צוות: שאלה לכל הקבוצות</h1>
        <p class="ask">${esc(item.q)}</p>
        <p>התייעצו, וכשמגיע תורכם הסבירו לכולם מה תעשו ולמה. אין תשובה אחת נכונה, והנימוק המשכנע ביותר זוכה בנכס.</p>
        ${many > 1 ? `<div class="same"><button id="before" aria-label="השאלה הקודמת">−</button>
          <p>שאלה ${at + 1} מתוך ${many}<small>אותו מספר אצל כל הקבוצות</small></p>
          <button id="after" aria-label="השאלה הבאה">+</button></div>` : ''}
        <div class="panel host"><b>המנחה בוחר: של מי הנימוק המשכנע ביותר?</b>
          ${item.look ? `<details><summary>למנחה: מה לחפש בנימוק</summary><p>${esc(item.look)}</p></details>` : ''}
          <div class="actions"><button class="btn green" id="yes">שלנו</button>
            <button class="btn soft" id="no">קבוצה אחרת</button></div></div>
      `, 'one', SURPRISE_PAGE);
    if (many > 1) {
      $('before').onclick = () => openMeeting(at - 1);
      $('after').onclick = () => openMeeting(at + 1);
    }
    $('yes').onclick = () => show('gift');
    $('no').onclick = () => show('noGift');
  },

  gift() {
    meetingEnd('זכיתם בנכס!', 'good', 'הנימוק שלכם היה המשכנע ביותר. בחרו מגרש פנוי ובנו עליו בית.', true);
  },

  noGift() {
    meetingEnd('לא הפעם', 'bad', 'קבוצה אחרת זכתה בנכס, והיא בונה את הבית. אצלכם הלוח לא משתנה.', false);
  },

  win() {
    draw(`<div class="win">${bankerPicture()}
      <h1>ניצחתם!</h1>
      <p>קבוצת ה${SYMBOLS[state.seat.group].name} בנתה נכס בכל תחום. אתם טייקוני הידע!</p>
      <div class="actions"><button class="btn" id="again">משחק נוסף</button>
        <button class="btn line" id="back">טעות, חוזרים למשחק</button></div></div>`, '', ['#ffd90f', '#141414']);
    $('again').onclick = standUp;
    $('back').onclick = () => show('board');
  },
};

const buttons = (canWin) => `
  <button class="btn" id="next">סיימנו, לתור הבא</button>
  ${canWin ? '<button class="btn green" id="won">יש לנו נכס בכל תחום!</button>' : ''}`;

function bindEnd(back) {
  $('next').onclick = () => show('board');
  if ($('won')) $('won').onclick = () => show('win');
  if ($('undo')) $('undo').onclick = () => show(back);
}

function outcome(title, tone, item, steps, canWin) {
  draw(`
    <h1 class="verdict ${tone}">${title}</h1>
    <div class="sides top-align">
      <div class="panel answer">
        ${tone === 'bad' ? '<b>התשובה הנכונה</b>' : ''}<p class="ask">${esc(item.right)}</p>
        ${item.why ? `<p>${esc(item.why)}</p>` : ''}${talk(item.talk)}</div>
      <div class="stack"><h2 class="small-title">עכשיו על הלוח</h2>
        <ul class="steps">${steps}</ul>${buttons(canWin)}</div>
    </div>`, '', tone === 'good' ? GOOD_PAGE : BAD_PAGE);
  bindEnd();
}

function meetingEnd(title, tone, text, canWin) {
  const { item } = state.turn.drawn;
  draw(`
    <h1 class="verdict ${tone}">${title}</h1>
    <div class="panel answer"><p class="ask">${text}</p>
      ${item.look ? `<p>${esc(item.look)}</p>` : ''}</div>
    <div class="stack">${buttons(canWin)}
      <button class="btn line" id="undo">סומן בטעות? חזרה לשאלה</button></div>`, 'one', tone === 'good' ? GOOD_PAGE : BAD_PAGE);
  bindEnd('surprise');
}

export function showPlay() {
  if (returnToSeat()) return show(state.turn.screen);
  root().innerHTML = `<section class="play one">${joinForm()}</section>`;
  bindJoinForm();
}
