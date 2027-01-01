/* todayart.js — the pictures on Today (study.js drawStudy): the gift (lessons: open while there are
 * some, shut and green once they're done), the hourglass (reviews), the blocks (practice), sorting,
 * a cracked tile with a plaster on (weak spots), and the star (an HSK level). Flat shapes; only character tiles are raised, on a solid darker edge.
 *
 * tdArt(key) gives one as markup; the CSS sets its size. */

'use strict';

const tdArt = (() => {
const EYE = '#3f3f3f', Y = '#fde24d', YD = '#f8ca28', INK = '#14202c';
const B = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"></rect>`;
const F = (d, f) => `<path d="${d}" fill="${f}"></path>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"></path>`;
const han = (x, y, s, size) => `<text class="han" x="${x}" y="${y}" font-size="${size}" fill="${INK}">${zhOne(s)}</text>`;
const eye = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(18 ${x} ${y})" fill="${EYE}"></ellipse>`;
const tile = (cx, cy, w, h, s, size, face, edge, rot = 0) => G(`rotate(${rot} ${cx} ${cy})`,
  B(cx - w / 2, cy - h / 2 + 8, w, h, 17, edge) + B(cx - w / 2, cy - h / 2, w, h, 17, face) + han(cx, cy, s, size));

const ART = {
  gift: ['64 30 180 204', () => G('rotate(-9 154 90)', B(74, 76, 160, 30, 9, '#ff9cc2') + B(180, 76, 19, 30, 0, Y)
      + F('M190 76C175 76 161 69 163 58 165 47 181 49 190 76z', Y) + F('M190 76C205 76 219 69 217 58 215 47 199 49 190 76z', YD) + `<circle cx="190" cy="74" r="8" fill="${YD}"></circle>`)
    + F('M82 128H226V216a14 14 0 0 1-14 14H96a14 14 0 0 1-14-14z', '#ff7eb0') + F('M226 168V216a14 14 0 0 1-14 14H96a14 14 0 0 1-14-14V208C132 224 192 210 226 168z', '#e85490')
    + B(82, 128, 144, 11, 0, '#a81d50') + B(180, 128, 19, 102, 0, Y) + B(193, 128, 6, 102, 0, YD) + eye(114, 176, 6.6, 11.8) + eye(138.8, 176, 6.6, 11.8)],
  shut: ['60 58 180 180', () => F('M88 128H212V214a14 14 0 0 1-14 14H102a14 14 0 0 1-14-14z', '#7fe0b6') + F('M212 166V214a14 14 0 0 1-14 14H102a14 14 0 0 1-14-14V206C136 222 186 206 212 166z', '#52c795')
    + B(80, 100, 140, 30, 9, '#a9f0d0') + B(172, 100, 17, 128, 0, Y) + B(184, 100, 5, 128, 0, YD)
    + F('M180 100C166 100 153 93 155 82 157 71 172 73 180 100z', Y) + F('M180 100C194 100 207 93 205 82 203 71 188 73 180 100z', YD) + `<circle cx="180" cy="98" r="8" fill="${YD}"></circle>`
    + L('M112 176q6-9 12 0M136 176q6-9 12 0', EYE, 5)],
  glass: ['3 0 82 86', () => F('M15 12H73C73 32 53 37 50.5 43 53 49 73 54 73 74H15C15 54 35 49 37.500 43 35 37 15 32 15 12z', '#a9cbff')
    + F('M73 74C73 54 53 49 50.500 43 55 51 62 58 61 74z', '#7fb0fb') + F('M20 15.500C21.500 14.500 23.500 15.500 23 18.500 22.500 21.500 21 23.500 20 22 19 20.500 19 16.500 20 15.500z', '#ffffff')
    + B(42.8, 43, 2.4, 22, 1.2, Y) + F('M23 74C27 64 37 62 44 62S61 64 65 74z', Y) + F('M50 63C56 64.500 62 68 65 74H58C57.500 69 54 65.500 50 63z', YD)
    + B(8, 3, 72, 10, 5, '#1f4c9c') + B(8, 73, 72, 10, 5, '#1f4c9c') + eye(35.9, 24, 4.24, 7.64) + eye(52.1, 24, 4.24, 7.64)],
  blocks: ['60 38 180 188', () => [[105, 175, '说'], [195, 175, '写'], [150, 84, '听']].map(([x, y, s]) => tile(x, y, 84, 82, s, 50, '#ffc53d', '#b07c08')).join('')],
  weak: ['68 36 176 176', () => tile(150, 120, 128, 124, '月', 80, '#ff9a9c', '#b8474d', -8) + L('M190 62 178 82 189 93 175 108', INK, 5)
    + G('translate(186 86) rotate(38)', B(-46, -14, 92, 28, 14, Y) + B(-17, -14, 34, 28, 0, '#fff0a8') + [-8, 0, 8].map(x => `<circle cx="${x}" cy="-5" r="2.2" fill="${YD}"></circle><circle cx="${x}" cy="5" r="2.2" fill="${YD}"></circle>`).join(''))],
  sort: ['50 30 196 190', () => tile(105, 84, 92, 88, '字', 54, '#6db8ff', '#3a86d4', -8)
    + G('rotate(6 188 160)', B(142, 124, 92, 88, 17, '#1c7d58') + B(142, 116, 92, 88, 17, '#2ea87a') + L('M167 161L183 177L211 146', '#ffffff', 11))],
};
return key => key === 'star' ? '<img class="td-art" src="img/star.svg" alt="">'
  : `<svg class="td-art" viewBox="${ART[key][0]}" aria-hidden="true">${ART[key][1]()}</svg>`;
})();
