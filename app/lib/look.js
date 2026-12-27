// How the seven colours, the lots, the deeds and the board look.
import { BANKER, BUS, HOUSE, SIGN, SYMBOLS } from './art.js';
import { COLOR_KEYS, topicOf } from './game.js';

export const COLORS = {
  1: { name: 'כתום', bg: '#ff8a1c', ink: '#141414' },
  2: { name: 'כחול', bg: '#1450c8', ink: '#fff' },
  3: { name: 'צהוב', bg: '#ffd90f', ink: '#141414' },
  4: { name: 'ירוק', bg: '#14a04a', ink: '#141414' },
  5: { name: 'ורוד', bg: '#ec3d96', ink: '#141414' },
  6: { name: 'תכלת', bg: '#7fd3f7', ink: '#141414' },
  7: { name: 'אדום', bg: '#e8212b', ink: '#fff' },
};

/** Text from people always goes through this before it joins HTML. */
export const esc = (text) =>
  String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const paint = (color) => `background:${COLORS[color].bg};color:${COLORS[color].ink}`;

const svg = (box, body, className = '') =>
  `<svg class="${className}" viewBox="${box}" direction="ltr" aria-hidden="true">${body}</svg>`;

export const symbol = (i) => svg('0 0 100 100', SYMBOLS[i].art, 'symbol');
export const signPicture = () => svg('-410 -430 820 545', SIGN, 'sign');
export const bankerPicture = () => svg('-150 -330 370 400', BANKER, 'banker');
export const busPicture = () => svg('0 0 100 100', BUS);

/** A small square of the board: its colour, whose symbol is on it, and whether it has a house. */
export function lot(color, { owner = null, house = false } = {}) {
  const tag = owner === null ? '' : `
    <rect x="28" y="34" width="44" height="44" rx="8" fill="#fff" stroke="#141414" stroke-width="3"/>
    <g transform="translate(34 40) scale(.32)">${SYMBOLS[owner].art}</g>`;
  return svg('0 0 100 110', `
    <rect x="2" y="2" width="96" height="106" fill="#d5efdf"/>
    <rect x="2" y="2" width="96" height="26" fill="${COLORS[color].bg}"/>
    <path d="M2 28H98M2 2H98V108H2Z" fill="none" stroke="#141414" stroke-width="4"/>${tag}
    ${house ? `<g transform="translate(50 56) scale(.5)">${HOUSE}</g>` : ''}`, 'lot');
}

/** A title deed: a white card with a coloured band. The shape of everything that is asked. */
export const deed = (color, title, body) => `
  <article class="deed"><h2 class="band" style="${paint(color)}">${esc(title)}</h2>
    <div class="deed-body">${body}</div></article>`;

let pen;
function widthOf(text) {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = '700 16px Rubik, Arial, sans-serif';
  return pen.measureText(text).width;
}

/** A topic name in the space a lot has for it: one or two lines, smaller only when it must be. */
function nameOnLot(name, x, y) {
  const room = 108;
  const words = name.trim().split(/\s+/);
  let lines = [name.trim()];
  if (words.length > 1 && widthOf(name) > 84) {
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    const widest = (pair) => Math.max(...pair.map(widthOf));
    lines = cuts.sort((a, b) => widest(a) - widest(b))[0];
  }
  const size = Math.min(16.5, (16 * room) / Math.max(1, ...lines.map(widthOf)));
  return lines.map((line, i) => `<text x="${x}" y="${y + (lines.length > 1 ? i * 16 - 10 : 0)}" text-anchor="middle"
    direction="rtl" font-size="${size.toFixed(1)}" font-weight="700" fill="#141414">${esc(line)}</text>`).join('');
}

let drawing;
/** The whole board as SVG, with the topics of this game on its lots. */
export async function boardPicture(game) {
  drawing ??= fetch('data/board.svg').then((r) => {
    if (!r.ok) throw new Error(`board.svg: ${r.status}`);
    return r.text();
  }).catch((error) => {
    drawing = null;
    throw error;
  });
  const [text] = await Promise.all([drawing, document.fonts?.load('700 16px Rubik', 'אב').catch(() => {})]);
  const names = Object.fromEntries(COLOR_KEYS.map((key) => [key, topicOf(game, key).name || 'נושא']));
  return text.replace(/\[\[(\d)\|([\d.]+)\|([\d.]+)\]\]/g, (_, key, x, y) => nameOnLot(names[key], Number(x), Number(y)));
}
