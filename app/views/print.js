// The board and the parts, ready to print. They are the same for every game.
import { boardPicture } from '../lib/look.js';
import { $, root } from '../lib/ui.js';

export async function showPrint() {
  root().innerHTML = `
    <div class="top"><h1>מדפיסים את המשחק</h1></div>
    <p class="demo-note">מדפיסים פעם אחת, ומשחקים בכל נושא. רק השאלות מתחלפות.</p>
    <div class="print">
      <div class="stack">
        <section class="panel"><h2>1. הלוח</h2>
          <p>הגודל הוא 50 על 50 ס״מ, ומתאים לבית דפוס.</p>
          <button class="btn" id="print-board" disabled>הדפסה או שמירה כ־PDF</button></section>
        <section class="panel"><h2>2. החלקים וההוראות</h2>
          <p>הוראות, סימני בעלות, חיילים, בתים וקובייה, על דפי A4.</p>
          <a class="btn" href="files/hashkalopol-parts.pdf" target="_blank" rel="noopener">פתיחת החלקים</a></section>
      </div>
      <div class="board-sheet" id="board" role="img" aria-label="לוח המשחק"></div>
    </div>`;
  $('print-board').onclick = () => window.print();
  try {
    const picture = await boardPicture();
    if (!$('board')) return;
    $('board').innerHTML = picture;
    $('print-board').disabled = false;
  } catch (error) {
    console.error(error);
    if ($('board')) $('board').textContent = 'הלוח לא נטען. בדקו את האינטרנט ורעננו את הדף.';
  }
}
