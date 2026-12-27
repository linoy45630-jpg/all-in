import { COLORS, streetPicture } from '../lib/look.js';
import { paintPage, root } from '../lib/ui.js';
import { bindJoinForm, joinForm } from './join.js';

export function showHome() {
  paintPage(COLORS[2].bg, '#fff');
  root().innerHTML = `
    <section class="hero">
      <div class="intro">
        <h1>עונים נכון, בונים נכס</h1>
        <p class="lead">משחק לוח לקבוצות: סורקים, מתייעצים ועונים. כל צבע הוא תחום,
          וכל בית שבניתם הוא נכס. יש לכם נכס בכל תחום? ניצחתם!</p>
        <p class="actions"><a class="btn line" href="#build">בונים משחק משלכם</a>
          <a class="btn line" href="#print">מדפיסים את הלוח</a></p>
        <div class="art">${streetPicture()}</div>
      </div>
      ${joinForm()}
    </section>`;
  bindJoinForm();
}
