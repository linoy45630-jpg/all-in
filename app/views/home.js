import { COLORS, streetPicture } from '../lib/look.js';
import { paintPage, root } from '../lib/ui.js';
import { bindJoinForm, joinForm } from './join.js';

export function showHome() {
  paintPage(COLORS[2].bg, '#fff');
  root().innerHTML = `
    <section class="hero">
      <div class="intro">
        <h1>עונים נכון, בונים בית</h1>
        <p class="lead">משחק לוח לקבוצות: נוחתים על מגרש, סורקים, מתייעצים ועונים.
          יש לכם בית בכל אחד משבעת הצבעים? ניצחתם!</p>
        <p class="actions"><a class="btn line" href="#build">בונים משחק משלכם</a>
          <a class="btn line" href="#print">מדפיסים את הלוח</a></p>
        <div class="art">${streetPicture()}</div>
      </div>
      ${joinForm()}
    </section>`;
  bindJoinForm();
}
