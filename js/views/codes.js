import { BOARD_CODES } from '../lib/board-codes.js';
import { COLOR_KEYS } from '../lib/game.js';
import { COLORS, paint } from '../lib/theme.js';
import { root } from '../lib/ui.js';

export function showCodes() {
  root().innerHTML = `
    <div class="top"><h1>הקודים שעל הלוח</h1></div>
    <p class="intro">שבעה קודים קבועים, אחד לכל צבע. הם לא משתנים בין משחקים, ולכן הלוח מודפס פעם אחת.
      כדי לנסות סריקה, פתחו את הדף הזה במחשב וסרקו מהטלפון.</p>
    <div class="sheet">${COLOR_KEYS.map((key) => `
      <div class="board-code" style="${paint(key)}">
        <svg viewBox="-4 -4 29 29" shape-rendering="crispEdges" role="img" aria-label="קוד ${COLORS[key].name}">
          <path fill="#17171a" d="${BOARD_CODES[key]}"/></svg>${COLORS[key].name}</div>`).join('')}
    </div>`;
}
