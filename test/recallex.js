/* test/recallex.js — Recall's sentences (site/recallex.js): node test/recallex.js
   A sentence never gives its word away, and says the sense that stands in for it. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
global.window = global; global.HZ = {};
for (const f of ['index', 'charex', 'winfo', 'gpoints', 'phrases']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../site/data', f + '.js'), 'utf8'), { filename: f });
const R = require('../site/recallex.js');
let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const none = new Set(), zh = x => x.ex[0].split('|').join('');

check('says: the English has the sense, in any of its forms', () => {
  for (const [en, sense] of [['I like you.', 'to like'], ['She bought a book.', 'to buy'], ['He stopped.', 'to stop'], ['It\'s raining.', 'to rain'], ['Three people came.', 'person'], ['I don\'t know.', 'not'], ['He is at home.', 'to be at']])
    assert(R.says(en, sense), `${en} / ${sense}`);
  for (const [en, sense] of [['You can take this book home.', 'root'], ['There is a cart.', 'car'], ['He lives there.', 'to be at'], ['I like tea.', 'to like milk']]) assert(!R.says(en, sense), `${en} / ${sense}`);
});
check('喜欢 is asked in a sentence about liking', () => {
  const l = R.all('喜欢', 'xǐ huan', ['to like', 'to be fond of'], none);
  assert(l.length > 3);
  for (const x of l) assert(x.said && x.ex[0].split('|')[x.at] === '喜欢');
});
check('the sense shown is the one the sentence has', () => {
  const l = R.all('要', 'yào', ['important', 'will', 'to want'], none);
  for (const s of ['will', 'to want']) assert(l.some(x => x.sense === s), s);
  for (const x of l) assert(R.says(x.ex[2], x.sense), zh(x));
});
check('no sentence has its word in it twice, and each is read as learned', () => {
  for (const k of Object.keys(HZ.winfo).slice(0, 2500)) for (const x of R.all(k, x0(k), ['one'], none)) assert.strictEqual(zh(x).split(k).length, 2, `${k}: ${zh(x)}`);
  // 长 zhǎng is never asked with a cháng sentence
  for (const x of R.all('长', 'zhǎng', ['to grow', 'chief', 'long'], none)) assert.strictEqual(x.ex[1].split('|')[x.at], 'zhǎng');
});
function x0(k) { const ex = HZ.winfo[k][2][0]; return ex ? ex[1].split('|')[ex[0].split('|').indexOf(k)] || '' : ''; }
check('a character is asked on its own when no sentence has its sense', () => {
  assert.strictEqual(R.pick('经', 'jīng', ['to pass through', 'classics'], none), null);
  for (const c of Object.keys(HZ.index).slice(0, 1500)) for (const x of R.all(c, HZ.index[c][2], String(HZ.index[c][3]).split('; '), none)) assert(x.said, c);
});
check('the easiest come first, and not the same one twice running', () => {
  const known = new Set('我你他她们很不是的人吃饭'), l = R.all('喜欢', 'xǐ huan', ['to like'], known);
  assert(l.every((x, i) => !i || l[i - 1].hard <= x.hard));
  let was = null;
  for (let i = 0; i < 40; i++) { const x = R.pick('喜欢', 'xǐ huan', ['to like'], known); assert(x.ex[0] !== was); was = x.ex[0]; }
});
console.log(`\n${n} checks passed`);
