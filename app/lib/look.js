// How the seven colours, the lots and the board look.
import { BANKER, HOUSE, ROOF, SYMBOLS } from './art.js';
import { boardSquares } from './game.js';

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

/** A small square of the board: its colour, and the house of the group that owns it, if any. */
export function lot(color, owner = null) {
  const house = owner === null ? '' : `
    <g transform="translate(50 62) scale(.62)">${HOUSE}<g transform="translate(-36 -31) scale(.72)">${SYMBOLS[owner].art}</g>${ROOF}</g>`;
  return svg('0 0 100 100', `<rect width="100" height="100" rx="20" fill="#e4e7ec"/>
    <path d="M0 26V20A20 20 0 0 1 20 0H80A20 20 0 0 1 100 20V26z" fill="${COLORS[color].bg}"/>${house}`, 'lot');
}

let parts;
const loadParts = () =>
  (parts ??= fetch('data/board.json', { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`board.json: ${r.status}`);
    return r.json();
  }).catch((error) => {
    parts = null;
    throw error;
  }));

/** The whole board as SVG, with lots only in the colours given. It names no topics. */
export async function boardPicture(colors) {
  const { size, middle, frame, squares, places } = await loadParts();
  const all = boardSquares(colors).map((kind, i) => `<g transform="${places[i]}">${squares[kind]}</g>`);
  return `<svg viewBox="0 0 ${size} ${size}" direction="ltr" font-family="Rubik, Arial, sans-serif">${middle}${all.join('')}${frame}</svg>`;
}