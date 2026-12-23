import { tablePicture } from '../lib/theme.js';
import { root } from '../lib/ui.js';
import { bindJoinForm, joinForm } from './join.js';
import { sitDown } from './play.js';

export function showHome() {
  root().innerHTML = `
    <section class="hero">
      <div>
        <h1>אול אין</h1>
        <p class="lead">סורקים קלף מהלוח, עונים על השאלה ולוקחים ג׳יטון. את השאלות כותבים אתם.</p>
        ${joinForm()}
        <p class="after-join"><a class="btn line" href="#build">בונים משחק חדש</a></p>
      </div>
      <div class="art">${tablePicture()}</div>
    </section>`;
  bindJoinForm(sitDown);
}
