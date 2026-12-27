// The board of one game, in its number of topics and their colours, and the parts, ready to print.
import { boardSquares } from '../lib/game.js';
import { COLORS, boardPicture, esc, paint } from '../lib/look.js';
import { $, root } from '../lib/ui.js';
import { state } from '../state.js';

export function showPrint() {
  const games = state.store.games();
  if (!games.some((g) => g.key === state.printing)) state.printing = games[0].key;
  root().innerHTML = `
    <div class="top"><h1>מדפיסים את המשחק</h1></div>
    <div class="print">
      <div class="stack">
        <section class="panel"><h2>1. הלוח</h2>
          <div><label for="print-game">לאיזה משחק?</label>
            <select id="print-game">${games.map((g) => `
              <option value="${esc(g.key)}" ${g.key === state.printing ? 'selected' : ''}>${esc(g.topic)}</option>`).join('')}</select></div>
          <div id="board-of" aria-live="polite"></div>
          <p>הגודל הוא 50 על 50 ס״מ, ומתאים לבית דפוס.</p>
          <button class="btn" id="print-board" disabled>הדפסה או שמירה כ־PDF</button></section>
        <section class="panel"><h2>2. החלקים וההוראות</h2>
          <p>הוראות, בתים, חיילים וקובייה, על דפי A4. הם אותם חלקים בכל משחק.</p>
          <a class="btn" href="files/knowledge-tycoon-parts.pdf" target="_blank" rel="noopener">פתיחת החלקים</a></section>
      </div>
      <div class="board-sheet" id="board" role="img" aria-label="לוח המשחק"></div>
    </div>`;
  $('print-board').onclick = () => window.print();
  $('print-game').onchange = ({ target }) => {
    state.printing = target.value;
    showBoard();
  };
  return showBoard();
}

async function showBoard() {
  const { cats, key } = state.store.games().find((g) => g.key === state.printing);
  const colors = cats.map((c) => c.color);
  const lots = boardSquares(colors).filter((square) => square === colors[0]).length;
  $('board-of').innerHTML = `
    <p>${cats.length} תחומים, ${lots} מגרשים לכל תחום:</p>
    <ul class="legend">${cats.map((c) => `<li style="${paint(c.color)}">${esc(c.name)}</li>`).join('')}</ul>
    <p class="note">שמות התחומים לא מודפסים על הלוח, ולכן הוא מתאים לכל משחק עם אותם צבעים.</p>`;
  try {
    const picture = await boardPicture(colors);
    if (!$('board') || state.printing !== key) return;
    $('board').innerHTML = picture;
    $('board').setAttribute('aria-label', `לוח עם ${cats.length} צבעים: ${cats.map((c) => COLORS[c.color].name).join(', ')}`);
    $('print-board').disabled = false;
  } catch (error) {
    console.error(error);
    if ($('board')) $('board').textContent = 'הלוח לא נטען. בדקו את האינטרנט ורעננו את הדף.';
  }
}
