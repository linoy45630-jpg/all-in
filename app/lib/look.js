// How the seven colours, the lots, the deeds and the board look.
import { BANKER, HOUSE, SYMBOLS } from './art.js';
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
export const bankerPicture = () => svg('-150 -330 370 400', BANKER, 'banker');

/** The first picture: the banker behind a street of seven lots. */
export function streetPicture() {
  const heights = [150, 215, 120, 185, 105, 165, 130];
  const lots = heights.map((h, i) => `
    <path d="M${i * 100} 700V${722 - h}a22 22 0 0 1 22 -22h56a22 22 0 0 1 22 22V700z" fill="${COLORS[[1, 3, 5, 4, 6, 7, 1][i]].bg}"/>`);
  return svg('0 0 700 700', `<g transform="translate(330 560) scale(1.62)">${BANKER}</g>${lots.join('')}`, 'street');
}

/** A small square of the board: its colour, whose symbol is on it, and whether it has a house. */
export function lot(color, { owner = null, house = false } = {}) {
  const tag = owner === null ? '' : `
    <circle cx="50" cy="64" r="27" fill="#fff"/>
    <g transform="translate(32 46) scale(.36)">${SYMBOLS[owner].art}</g>`;
  return svg('0 0 100 100', `<rect width="100" height="100" rx="20" fill="#e4e7ec"/>
    <path d="M0 26V20A20 20 0 0 1 20 0H80A20 20 0 0 1 100 20V26z" fill="${COLORS[color].bg}"/>${tag}
    ${house ? `<g transform="translate(47 42) scale(.56)">${HOUSE}</g>` : ''}`, 'lot');
}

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
