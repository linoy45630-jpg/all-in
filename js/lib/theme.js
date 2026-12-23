// How the seven colours, the cards and the chips look.
import { COLOR_KEYS } from './game.js';

export const COLORS = {
  RED: { name: 'אדום', feminine: 'האדומה', bg: '#c4161c', ink: '#fff' },
  BLUE: { name: 'כחול', feminine: 'הכחולה', bg: '#1b4da8', ink: '#fff' },
  YELLOW: { name: 'צהוב', feminine: 'הצהובה', bg: '#f2b21b', ink: '#17171a' },
  WHITE: { name: 'לבן', feminine: 'הלבנה', bg: '#f7f4ec', ink: '#17171a' },
  PURPLE: { name: 'סגול', feminine: 'הסגולה', bg: '#6a2a9b', ink: '#fff' },
  BLACK: { name: 'שחור', feminine: 'השחורה', bg: '#17171a', ink: '#fff' },
  PINK: { name: 'ורוד', feminine: 'הורודה', bg: '#f090b2', ink: '#17171a' },
};

const SUITS = [
  'M12 2C9 7 3 10 3 15a4.5 4.5 0 0 0 8 2.8C11 20 10 21.5 8.5 22h7C14 21.5 13 20 13 17.8A4.5 4.5 0 0 0 21 15C21 10 15 7 12 2z',
  'M12 21.5C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13.5z',
  'M12 1.5l8 10.5-8 10.5-8-10.5z',
  'M12 2a4.5 4.5 0 0 0-4 6.6A4.5 4.5 0 1 0 11 16.3C11 19 10 21 8.5 22h7C14 21 13 19 13 16.3a4.5 4.5 0 1 0 3-7.7A4.5 4.5 0 0 0 12 2z',
];

/** Text from people always goes through this before it joins HTML. */
export const esc = (text) =>
  String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The number printed on a colour's card, 1 to 7. */
export const cardNumber = (color) => String(COLOR_KEYS.indexOf(color) + 1);

export const paint = (color) => `background:${COLORS[color].bg};color:${COLORS[color].ink}`;

export function card(color, title, text, { small = false, suit = 0 } = {}) {
  const index = (turn) => `
    <div class="index ${turn}"><span>${cardNumber(color)}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${SUITS[suit]}"/></svg></div>`;
  return `<div class="card ${small ? 'small' : ''}" style="${paint(color)}">
    ${index('')}<div><h2>${esc(title)}</h2><p>${esc(text)}</p></div>${index('turned')}</div>`;
}

const chipShapes = (fill, spots, inner) => `
  <circle cy="6" r="70" fill="#0b1f18"/><circle r="70" fill="${fill}"/>
  <circle r="61" fill="none" stroke="${spots}" stroke-width="16" stroke-dasharray="32 31.88"/>
  <circle r="48" fill="none" stroke="${spots}" stroke-width="2.5"/>
  ${inner ?? `<circle r="41" fill="none" stroke="${spots}" stroke-width="5" stroke-dasharray="3 8"/>`}`;

const chipSvg = (shapes, className = '') =>
  `<svg class="${className}" viewBox="-74 -72 148 152" aria-hidden="true">${shapes}</svg>`;

const chipOf = (color) => chipShapes(COLORS[color].bg, color === 'WHITE' ? '#c4161c' : '#fff');

export const chip = (color, className) => chipSvg(chipOf(color), className);

const stroke = (d) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
export const rightChip = () => chipSvg(chipShapes('#14733f', '#fff', stroke('M-21 2L-6 17L22 -14')));
export const wrongChip = () => chipSvg(chipShapes('#c4161c', '#fff', stroke('M-17 -17L17 17M17 -17L-17 17')));

/** The picture on the first screen: a hand of seven cards and four stacks of chips. */
export function tablePicture() {
  const hand = ['PINK', 'BLACK', 'YELLOW', 'WHITE', 'BLUE', 'PURPLE', 'RED'].map((key, i) => `
    <g transform="translate(280 390) rotate(${(i - 3) * 15}) translate(-66 -330)">
      <rect width="132" height="200" rx="13" fill="${COLORS[key].bg}" stroke="#fff" stroke-width="5"/>
      <text x="15" y="44" font-family="Frank Ruhl Libre,serif" font-weight="900" font-size="40" fill="${COLORS[key].ink}">${cardNumber(key)}</text>
      <path transform="translate(14 53) scale(1.15)" d="${SUITS[i % 4]}" fill="${COLORS[key].ink}"/></g>`);
  const stacks = [['BLUE', 120, 392], ['RED', 210, 430], ['YELLOW', 318, 420], ['BLACK', 420, 396]].map(
    ([key, x, y]) => [0, 1, 2].map((n) => `<g transform="translate(${x + n} ${y - n * 9}) scale(.68)">${chipOf(key)}</g>`).join(''));
  return `<svg class="picture" viewBox="0 0 560 500" direction="ltr" aria-hidden="true">
    <ellipse cx="280" cy="300" rx="270" ry="190" fill="#0a4430" stroke="#d9b25f" stroke-width="5"/>
    ${hand.join('')}${stacks.join('')}</svg>`;
}
