// The board of a chosen game, ready to print, and the parts that suit every game.
import { boardPicture, esc } from '../lib/look.js';
import { $, root } from '../lib/ui.js';
import { state } from '../state.js';

export function showPrint() {
  const games = state.store.games();
  const chosen = games.find((g) => g.key === (state.printCode ?? state.seat.code)) ?? games[0];
  root().innerHTML = `
    <div class="top"><h1>מדפיסים את המשחק</h1></div>
    <div class="print">
      <div class="stack">
        <section class="panel"><h2>1. הלוח</h2>
          <label for="print-game">הלוח של איזה משחק?</label>
          <select id="print-game">${games.map((g) => `
            <option value="${esc(g.key)}" ${g === chosen ? 'selected' : ''}>${esc(g.topic)}</option>`).join('')}</select>
          <p>שמות הנושאים על הלוח מתחלפים לפי המשחק. הגודל הוא 50 על 50 ס״מ, ומתאים לבית דפוס.</p>
          <button class="btn" id="print-board">הדפסה או שמירה כ־PDF</button></section>
        <section class="panel"><h2>2. החלקים וההוראות</h2>
          <p>הוראות, סימני בעלות, חיילים, בתים וקובייה, על דפי A4. הם מתאימים לכל המשחקים.</p>
          <a class="btn" href="files/hashkalopol-parts.pdf" target="_blank" rel="noopener">פתיחת החלקים</a></section>
      </div>
      <div class="board-sheet" id="board" role="img" aria-label="לוח המשחק"></div>
    </div>`;
  const show = async (key) => {
    state.printCode = key;
    $('print-board').disabled = true;
    try {
      const picture = await boardPicture(state.store.getGame(key));
      if (!$('board') || state.printCode !== key) return;
      $('board').innerHTML = picture;
      $('print-board').disabled = false;
    } catch (error) {
      console.error(error);
      if ($('board')) $('board').textContent = 'הלוח לא נטען. בדקו את האינטרנט ורעננו את הדף.';
    }
  };
  $('print-game').onchange = (e) => show(e.target.value);
  $('print-board').onclick = () => window.print();
  return show(chosen.key);
}
