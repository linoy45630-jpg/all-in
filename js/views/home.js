import { signPicture } from '../lib/look.js';
import { root } from '../lib/ui.js';
import { bindJoinForm, joinForm } from './join.js';

export function showHome() {
  root().innerHTML = `
    <section class="hero">
      <div class="intro">
        <div class="art">${signPicture()}</div>
        <h1>עונים נכון, קונים מגרש</h1>
        <p class="lead">משחק לוח לקבוצות: נוחתים על מגרש, סורקים, מתייעצים ועונים.
          השלמתם שלושה מגרשים באותו נושא? ניצחתם!</p>
        <p class="actions"><a class="btn line" href="#build">בונים משחק משלכם</a>
          <a class="btn line" href="#print">מדפיסים את הלוח</a></p>
      </div>
      ${joinForm()}
    </section>`;
  bindJoinForm();
}
