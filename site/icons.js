/* HanziHome's own icons, drawn after the logo: ink on paper, with a character tile, a brush or
 * an abacus where another app would have a stock picture. The menu's are in index.html, in the
 * same hand; every other icon in the app is here.
 *
 *   mi('play')              the drawing, in the colour of the text around it
 *   mi('play', 'at')        the same, standing in a line of text, at its size
 *   miPic('listen', 'sky')  a picture in one of the app's colours (style.css .ico)
 *
 * All on a 24 grid. The parts' classes (style.css .mi): p paper, k solid ink, b a bead,
 * l a tile's raised edge, t fine strokes, g a practice square's guides. LINE's are the small
 * ones for buttons and rows: a heavier line, and little inside them, as they are drawn at 12 to
 * 20 pixels.
 */

'use strict';

/* a character tile: its raised edge, then its face */
const miTile = (x, y, w, h, r, d) => {
  const f = n => +n.toFixed(2), b = y + h;
  return `<path class="l" d="M${x} ${f(b - r)}v${d}a${r} ${r} 0 0 0 ${r} ${r}h${f(w - 2 * r)}a${r} ${r} 0 0 0 ${r}-${r}v-${d}a${r} ${r} 0 0 1-${r} ${r}h-${f(w - 2 * r)}a${r} ${r} 0 0 1-${r}-${r}z"/>`
    + `<rect class="p" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
};
const MI_TILE = miTile(3.4, 2.4, 17.2, 16.4, 4, 2);
const MI_PAIR = `${miTile(1.5, 4.8, 9.3, 12.6, 2.6, 1.5)}${miTile(13.2, 4.8, 9.3, 12.6, 2.6, 1.5)}`;
const MI_BOOK = '<path class="p" d="M12 6.4C10 4.7 7 4 2.6 4.2v13.6c4.4-.2 7.4.5 9.4 2.2 2-1.7 5-2.4 9.4-2.2V4.2C17 4 14 4.7 12 6.4z"/><path d="M12 6.4V20"/>';
const MI_BARS = '<rect class="k" x="2.8" y="2.8" width="4.8" height="18.4" rx="1.8"/><rect class="p" x="9.6" y="8.4" width="4.8" height="12.8" rx="1.8"/><rect class="p" x="16.4" y="13.4" width="4.8" height="7.8" rx="1.8"/>';
const MI_STEPS = '<path class="p" d="M2.6 21v-4.2a1.2 1.2 0 0 1 1.2-1.2h4.8v-4.2a1.2 1.2 0 0 1 1.2-1.2h4.8V6a1.2 1.2 0 0 1 1.2-1.2h4.4A1.2 1.2 0 0 1 21.4 6v15z"/>';
const MI_BRUSH = '<path class="p" d="M18.9 2.9a1.63 1.63 0 0 1 2.3 2.3l-7.7 7.7-2.3-2.3z"/><path class="k" d="m10.6 11.3 2.2 2.2c.8 2.5-1.4 5-6.4 5.3 1.3-1.2 1-2.2 1.3-4 .3-1.9 1.4-3.2 2.9-3.5z"/>';

/* pictures: what a page, a skill or a choice is about */
const MI_PICTURE = {
  // 回, "to return": a square come back round to
  back: '<path class="p" d="M3.5 12.2a8.6 8.6 0 1 0 2.6-6.3L3.7 8.2"/><path d="M3.4 3.4v5h5"/><rect class="k" x="9.5" y="9.6" width="5.2" height="5.2" rx="1.3"/>',
  learn: `${MI_TILE}<path d="M12 6.6v8M8 10.6h8"/>`,
  check: `${MI_TILE}<path d="m7.7 10.9 3 3 5.8-6.3"/>`,
  // a brush, and the 一 it has written
  write: `${MI_BRUSH}<path d="M3.2 21.2h10.4"/>`,
  build: '<rect class="p" x="2.6" y="12.8" width="8.8" height="8.6" rx="2.2"/><rect class="p" x="12.6" y="12.8" width="8.8" height="8.6" rx="2.2"/><rect class="k" x="7.6" y="2.9" width="8.8" height="8.3" rx="2.2"/>',
  listen: '<path d="M3.7 14.6V12a8.3 8.3 0 0 1 16.6 0v2.6"/><rect class="p" x="2.6" y="13" width="5.2" height="8" rx="2.3"/><rect class="p" x="16.2" y="13" width="5.2" height="8" rx="2.3"/><path class="t" d="M12 14.6v4.8"/>',
  // 人 and 入, the pair everyone mixes up
  apart: '<g class="t"><g transform="rotate(-8 6.5 12)"><rect class="p" x="2" y="5.4" width="9" height="13" rx="2.6"/><path d="M6.4 8.6c0 2.9-.7 4.9-2.2 6.3M6.5 11.3c.3 1.5 1 2.7 2.2 3.6"/></g><g transform="rotate(8 17.5 12)"><rect class="p" x="13" y="5.4" width="9" height="13" rx="2.6"/><path d="M16 8.6h1.3c.1 2.9-.8 4.9-2.5 6.3M17.5 10.4c.3 2 1.1 3.5 2.5 4.5"/></g></g>',
  // two parts, joined into one long sentence
  sentence: '<rect class="p" x="2.4" y="3" width="8.2" height="6.2" rx="2"/><rect class="k" x="13.4" y="3" width="8.2" height="6.2" rx="2"/><path d="M6.5 9.2v2.6h11V9.2M12 11.8v2.6"/><rect class="p" x="2.4" y="14.6" width="19.2" height="6.4" rx="2"/><path class="t" d="M6.2 17.8h7"/>',
  // the Chinese, called to mind
  recall: '<path class="p" d="M7.3 15.6a4.7 4.7 0 0 1-.8-9.3 6.1 6.1 0 0 1 11.3-.2 4.8 4.8 0 0 1-.4 9.5z"/><path class="t" d="M9 8.3h6v3.4H9zM12 6.2v7.6"/><circle class="k" cx="7.2" cy="18.7" r="1.3"/><circle class="k" cx="4.1" cy="21.3" r=".7"/>',
  // the four tone marks
  tones: `${miTile(2.6, 2.6, 18.8, 16.6, 4, 1.8)}<path class="t" d="M6.2 7.2h3.8M14.2 8.6l3.5-2.8M6.2 12.6l1.9 2.8 1.9-2.8M14.2 12.7l3.5 2.8"/>`,
  tone: `${MI_TILE}<path class="t" d="m8.7 5.3 3.3 2.5 3.3-2.5M15 10.2v5.4"/><circle class="t" cx="12" cy="12.9" r="2.7"/>`,
  tonepair: `<g class="t">${MI_PAIR}<path d="m4.2 13.2 3.9-4.4M15.9 8.8l3.9 4.4"/></g>`,
  tonechange: '<g class="t"><rect class="p" x="1.9" y="3" width="8.8" height="9.6" rx="2.4"/><rect class="p" x="13.3" y="3" width="8.8" height="9.6" rx="2.4"/><path d="m4.3 6.3 2 3 2-3M15.9 9.4l3.6-3.2"/></g><path d="M6.3 16.2c1.8 4.4 9 5 11.4.6M14.2 16.3l3.6-.2.7 3.6"/>',
  sort: '<rect class="p" x="3.4" y="2.8" width="17.2" height="18.4" rx="3.4"/><path class="t" d="m6.9 8.3 1.5 1.5L11 6.9M14 8.4h3M6.9 14.5l1.5 1.5 2.6-2.9M14 14.6h3"/>',
  // a sentence with a word missing, and two that might fit
  gap: '<path d="M2.4 7.2h3M18.6 7.2h3"/><rect class="p dash" x="8" y="2.9" width="8" height="8.4" rx="2.2"/><rect class="p" x="2.8" y="14.2" width="8" height="7" rx="2.2"/><rect class="k" x="13.2" y="14.2" width="8" height="7" rx="2.2"/>',
  page: '<rect class="p" x="2.8" y="4.8" width="15.6" height="16.6" rx="3.4"/><path class="t" d="M6.6 9.6h4M6.6 13.3h2.2"/><path class="k" d="M9.9 15.4l.8-3.3 7.9-7.9a1 1 0 0 1 1.4 0l1.1 1.1a1 1 0 0 1 0 1.4l-7.9 7.9z"/><path d="M6.6 17.8h6"/>',
  talk: '<path class="p" d="M6 3.4h12A3.6 3.6 0 0 1 21.6 7v6.6A3.6 3.6 0 0 1 18 17.2h-6L7 21.2v-4H6a3.6 3.6 0 0 1-3.6-3.6V7A3.6 3.6 0 0 1 6 3.4z"/><circle class="k" cx="7.6" cy="10.3" r=".9"/><circle class="k" cx="12" cy="10.3" r=".9"/><circle class="k" cx="16.4" cy="10.3" r=".9"/>',
  balance: '<path d="M12 3.2v17.4M7.6 20.8h8.8M4.9 6.4h14.2"/><path class="p" d="M4.9 6.6 2.1 13.4a2.95 2.95 0 0 0 5.6 0zM19.1 6.6l-2.8 6.8a2.95 2.95 0 0 0 5.6 0z"/>',
  common: MI_BARS,
  levels: MI_STEPS,
  story: `${MI_BOOK}<path class="t" d="M6 8v5.6M9 8.6v3.6M15 8.6v5.6M18 8v3.6"/>`,
};

/* the small ones: buttons, rows and lines of text */
const MI_LINE = {
  search: '<circle class="p" cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.6 4.6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  tick: '<path d="m4.8 12.8 4.7 4.7L19.4 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
  up: '<path d="M12 19.5v-15M5.5 11 12 4.5l6.5 6.5"/>',
  play: '<path class="k" d="M7.2 5v14a1.2 1.2 0 0 0 1.8 1l11.6-7a1.2 1.2 0 0 0 0-2L9 4a1.2 1.2 0 0 0-1.8 1z"/>',
  stop: '<rect class="k" x="5.2" y="5.2" width="13.6" height="13.6" rx="3"/>',
  skip: '<path class="k" d="M4.4 5.8v12.4a1 1 0 0 0 1.6.8l8.2-6.2a1 1 0 0 0 0-1.6L6 5a1 1 0 0 0-1.6.8z"/><path d="M19 5v14"/>',
  sound: '<path class="p" d="M3.2 9.3h3.6l5.2-4.5v14.4l-5.2-4.5H3.2z"/><path d="M15.8 9.2a4.2 4.2 0 0 1 0 5.6M18.7 6.4a8 8 0 0 1 0 11.2"/>',
  wave: '<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>',
  mic: '<rect class="p" x="8.4" y="2.6" width="7.2" height="11.8" rx="3.6"/><path d="M5 11.4a7 7 0 0 0 14 0M12 18.4v3"/>',
  pencil: '<path class="p" d="m3.8 20.2 1-4.4L15.7 4.9a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.2 19.2z"/><path d="m13.8 7 3.2 3.2"/>',
  undo: '<path d="M8.6 4 3.8 8.8l4.8 4.8M4.4 8.8h10a5.6 5.6 0 0 1 0 11.2H9.6"/>',
  star: '<path class="k" d="m12 3.4 2.5 5.3 5.8.8-4.2 4 1 5.8-5.1-2.8-5.1 2.8 1-5.8-4.2-4 5.8-.8z"/>',
  info: '<rect class="p" x="3.2" y="3.2" width="17.6" height="17.6" rx="5"/><path d="M12 11.6v4.6M12 7.7v.1"/>',
  // the menu's Settings: the abacus's two rods, without its frame
  set: '<path d="M3 7.6h18M3 16.4h18"/><rect class="b" x="6" y="5" width="4" height="5.2" rx="1.9"/><rect class="b" x="14" y="13.8" width="4" height="5.2" rx="1.9"/>',
  eye: '<path class="p" d="M2.2 12c2.4-4.3 5.7-6.4 9.8-6.4s7.4 2.1 9.8 6.4c-2.4 4.3-5.7 6.4-9.8 6.4S4.6 16.3 2.2 12z"/><circle class="k" cx="12" cy="12" r="2.4"/>',
  open: '<path class="p" d="M11.6 4.2H7.4A3.6 3.6 0 0 0 3.8 7.8v8.8a3.6 3.6 0 0 0 3.6 3.6h8.8a3.6 3.6 0 0 0 3.6-3.6v-4.2"/><path d="M15.4 3.6h5v5M20 4l-8.4 8.4"/>',
  flag: '<path class="p" d="M5.2 4.2h13.4l-2.8 4.5 2.8 4.5H5.2z"/><path d="M5.2 3v18.2"/>',
  clock: '<circle class="p" cx="12" cy="12" r="8.9"/><path d="M12 7v5.2l3.4 2"/>',
  book: MI_BOOK,
  copy: '<path d="M15.4 5.6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8.4a2 2 0 0 0 2 2h.6"/><rect class="p" x="8.6" y="8.6" width="12.4" height="12.4" rx="2.6"/>',
  // what a note says (miNotes)
  lock: '<path d="M7.6 10.4V7.6a4.4 4.4 0 0 1 8.8 0v2.8"/><rect class="p" x="4.4" y="10.4" width="15.2" height="10.4" rx="3"/><path d="M12 14.4v2.4"/>',
  device: '<path d="M10.8 15.6H4.6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11.8a2 2 0 0 1 2 2v.4M2.6 19.8h8.2"/><rect class="p" x="14" y="9.6" width="7.4" height="11.4" rx="2"/>',
  sync: '<path d="M19.8 9.4A8.2 8.2 0 0 0 5 8M4.2 14.6A8.2 8.2 0 0 0 19 16M4.6 3.8v4.4H9M19.4 20.2v-4.4H15"/>',
  day: '<rect class="p" x="3.6" y="5" width="16.8" height="15.8" rx="3.4"/><path d="M3.6 10.4h16.8M8.2 3v3.6M15.8 3v3.6"/>',
  cards: '<rect class="p" x="3.4" y="9" width="17.2" height="11.8" rx="3"/><path d="M5.8 5.8h12.4M8.2 2.8h7.6"/>',
  tap: '<path class="p" d="M5 4.2l14.2 6.4-6 2.2-2.4 6z"/><path d="m14 13.6 5 5.2"/>',
  person: '<circle class="p" cx="12" cy="7.6" r="4.2"/><path class="p" d="M4.2 20.6a7.8 7.8 0 0 1 15.6 0z"/>',
  house: '<path class="p" d="M4.4 11 12 4.2l7.6 6.8v9.4H4.4z"/><path d="M10 20.4v-5h4v5"/>',
  door: '<path class="p" d="M6.4 20.6V5.4a2 2 0 0 1 2-2h7.2a2 2 0 0 1 2 2v15.2"/><path d="M3.4 20.6h17.2M14 12v.6"/>',
  pause: '<rect class="k" x="5.6" y="4.8" width="4.2" height="14.4" rx="1.4"/><rect class="k" x="14.2" y="4.8" width="4.2" height="14.4" rx="1.4"/>',
  warn: '<path class="p" d="M10.3 4.6 2.9 17.4a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0z"/><path d="M12 9.6v4.2M12 17v.1"/>',
  // what is known about a character (app.js, the fact list)
  rank: MI_BARS,
  share: '<circle class="p" cx="12" cy="12" r="8.9"/><path class="k" d="M12 12V3.1a8.9 8.9 0 0 1 8.9 8.9z"/>',
  swap: '<path d="M3.6 8h15.4M15 4l4 4-4 4M20.4 16H5M9 12l-4 4 4 4"/>',
  bolt: '<path class="k" d="M13 2.8 5 13.5h6l-1 7.7 8-10.7h-6z"/>',
  pin: '<path class="p" d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle class="k" cx="12" cy="9.5" r="2"/>',
  dice: '<rect class="p" x="4" y="4" width="16" height="16" rx="4"/><circle class="k" cx="9" cy="9" r="1"/><circle class="k" cx="15" cy="15" r="1"/><circle class="k" cx="15" cy="9" r="1"/><circle class="k" cx="9" cy="15" r="1"/>',
  tip: '<path class="p" d="M4 5.5h16V16h-9l-4 3.5V16H4z"/>',
  words: '<path class="p" d="M6 4h12a3 3 0 0 1 3 3v6.4a3 3 0 0 1-3 3h-6.4L7 20.4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/>',
  piece: '<path class="p" d="M4 7.6h4.3a2.5 2.5 0 1 1 4.8 0h4.3v4.3a2.5 2.5 0 1 1 0 4.8V21H4z"/>',
  stroke: `${MI_BRUSH}<path d="M3.2 21.2h9"/>`,
  // a character with its left part, where most radicals are, inked in
  radical: '<rect class="p" x="3.2" y="3.2" width="17.6" height="17.6" rx="4"/><path class="k" d="M10.6 3.2H7.2a4 4 0 0 0-4 4v9.6a4 4 0 0 0 4 4h3.4z"/>',
  hsk: MI_STEPS,
  // a tone's curve, and two of them, as on the answers (tones.js)
  curve: '<path d="M4 7.4c2.6 6.6 5.3 9.6 8 9.6s5.4-4 8-12"/>',
  curves: '<path d="M2.6 16.6 9.6 7.4M13 8.4c1.4 5.4 2.9 8.2 4.4 8.2s2.8-3.4 4-9.6"/>',
};

const mi = (name, cls = '') => `<svg class="mi${MI_LINE[name] ? ' ln' : ''}${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${MI_LINE[name] || MI_PICTURE[name]}</svg>`;
const miPic = (name, colour) => `<span class="ico ${colour}" aria-hidden="true">${mi(name)}</span>`;

/* a card's question, under it: an icon and the one word that is asked for ("Meaning?") */
const miAsk = (icon, word) => `<span class="dk-ask">${mi(icon)}<b>${word}?</b></span>`;

/* what a page needs said, as a line of short notes with an icon each, in place of a paragraph:
 *   miNotes([['sound', 'Sounds only'], ['lock', 'Separate from your reviews']])
 * and, for a detail few people need, the rest of it folded away */
const miNotes = (items, cls = '') => `<ul class="notes${cls ? ` ${cls}` : ''}">${items.filter(Boolean).map(([i, html]) => `<li>${mi(i)}<span>${html}</span></li>`).join('')}</ul>`;
const miMore = html => `<details class="note-more"><summary>More${mi('down', 'at')}</summary><div>${html}</div></details>`;
