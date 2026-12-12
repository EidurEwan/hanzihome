/* Checks for the grammar points (site/data/gpoints.js), their drills, and how a typed drill
 * answer is checked (site/grammarstudy.js grCheckTyped).
 *
 *   node test/gpoints.js
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

global.HZ = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'site', 'data', 'gpoints.js'), 'utf8'));

let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const sorted = s => s.split('|').slice().sort().join('|');
const isHan = s => /[一-鿿]/.test(s);
const fulls = p => [...p.ex, ...p.gap.map(x => x.full), ...p.order.map(x => x.full), ...p.spot.map(x => x.full), ...p.drill.map(d => d.full), ...p.write.map(x => x.full)];

check('every point has its parts', () => {
  assert(HZ.gpoints.length >= 10);
  assert.strictEqual(new Set(HZ.gpoints.map(p => p.id)).size, HZ.gpoints.length);
  assert(!HZ.gpoints.some(p => p.id === 'daily' || p.id === '_daily'), 'those names are taken');
  for (const p of HZ.gpoints) {
    for (const k of ['title', 'pattern', 'why']) assert(p[k], `${p.id}: ${k}`);
    assert.strictEqual(p.ex.length, 3, p.id);
    assert.strictEqual(p.mistake.length, 3, p.id);
    assert.notStrictEqual(p.mistake[0], p.mistake[1], p.id);
    assert(p.gap.length + p.order.length >= 6, `${p.id}: enough for a round`);
    assert(p.spot.length >= 2, `${p.id}: spot`);
    assert([1, 2, 3, 4, 5, 6].includes(p.level), `${p.id}: level`);
  }
});

check('every other right order uses exactly the same tiles', () => {
  for (const p of HZ.gpoints) for (const x of p.order) for (const alt of x.alt) {
    assert.strictEqual(sorted(alt), sorted(x.a), `${p.id}: ${alt}`);
    assert.notStrictEqual(alt, x.a, `${p.id}: ${alt}`);
  }
});

check('an order has at least two tiles, and no two answers alike', () => {
  for (const p of HZ.gpoints) for (const x of p.order) {
    assert(x.a.split('|').filter(isHan).length >= 2, `${p.id}: ${x.a}`);
    assert.strictEqual(new Set([x.a, ...x.alt]).size, x.alt.length + 1, `${p.id}: ${x.a}`);
  }
});

check('a gap has one answer among different options, each with pinyin', () => {
  for (const p of HZ.gpoints) for (const x of p.gap) {
    const opts = [x.a, ...x.wrong];
    assert.strictEqual(new Set(opts).size, opts.length, `${p.id}: ${x.before}___${x.after}`);
    assert(opts.length >= 3, `${p.id}: ${x.before}`);
    for (const o of opts) assert(x.pins[o], `${p.id}: no pinyin for ${o}`);
    assert(x.before.length + x.after.length > 0, p.id);
  }
});

check('a spot has two different sentences', () => {
  for (const p of HZ.gpoints) for (const x of p.spot) {
    assert.notStrictEqual(x.right, x.wrong, p.id);
    assert.strictEqual(x.full[0].split('|').join(''), x.right, `${p.id}: ${x.right}`);
  }
});

check('the levels run in order, and the wrong sentence in a mistake differs from every right one', () => {
  HZ.gpoints.reduce((was, p) => { assert(p.level >= was, `${p.id} is out of order`); return p.level; }, 1);
  for (const p of HZ.gpoints) {
    const right = new Set(fulls(p).map(ex => ex[0].split('|').join('')));
    assert(!right.has(p.mistake[0]), `${p.id}: ${p.mistake[0]}`);
    for (const x of p.spot) assert(!right.has(x.wrong), `${p.id}: ${x.wrong} is taught as right too`);
  }
});

check('each sentence has its pinyin and English, and shows its pattern', () => {
  for (const p of HZ.gpoints) {
    for (const ex of fulls(p)) {
      const zs = ex[0].split('|'), ps = ex[1].split('|');
      assert.strictEqual(zs.length, ps.length, ex[0]);
      zs.forEach((z, i) => { if (isHan(z)) assert(ps[i], `${p.id}: no pinyin for ${z} in ${ex[0]}`); });
      assert(/[a-z]/i.test(ex[2]), `${p.id}: ${ex[0]}`);
    }
    for (const ex of p.ex) assert(p.mark.some(m => ex[0].split('|').join('').includes(m)), `${p.id}: ${ex[0]} doesn't show the pattern`);
  }
});

const han = s => [...s].filter(c => isHan(c)).join('');
const words = s => s.split('|').filter(isHan);
const drills = HZ.gpoints.flatMap(p => p.drill.map(d => ({ id: p.id, ...d })));

check('the drills: enough of them, each point with them ending in saying it yourself', () => {
  assert(HZ.gpoints.filter(p => p.drill.length).length >= 10);
  for (const p of HZ.gpoints) if (p.drill.length) {
    assert(p.drill.length >= 3, p.id);
    assert(p.drill.some(d => d.k === 'say'), `${p.id}: no say drill`);
  }
});

check('a drill has what its kind asks for', () => {
  for (const d of drills) {
    const at = `${d.id}: ${d.ok[0][0]}`;
    assert(['sub', 'add', 'change', 'say'].includes(d.k), at);
    assert(/[a-z]/i.test(d.en), at);
    if (d.k === 'say') assert(!d.from, at);
    else assert(d.from && d.cue, at);
    if (d.k === 'sub' || d.k === 'add') {
      assert(d.cueEn && d.cuePin, `${at}: the cue's meaning and pinyin`);
      assert(han(d.ok[0][0]).includes(han(d.cue)), `${at}: the answer has no ${d.cue}`);
    }
    if (d.from) assert.notStrictEqual(han(d.from[0]), han(d.ok[0][0]), `${at}: the same as its model`);
  }
});

check('every drill answer and tile has its pinyin, and no wrong tile is in the answer', () => {
  for (const d of drills) {
    for (const [w, pin] of d.ok) {
      const zs = w.split('|'), ps = pin.split('|');
      assert.strictEqual(zs.length, ps.length, w);
      zs.forEach((z, i) => { if (isHan(z)) assert(ps[i], `${d.id}: no pinyin for ${z}`); });
    }
    for (const w of [...words(d.ok[0][0]), ...d.extra]) assert(d.pins[w], `${d.id}: no pinyin for tile ${w}`);
    for (const w of d.extra) assert(!words(d.ok[0][0]).includes(w), `${d.id}: ${w} is in the answer`);
    assert(d.extra.length <= 3, d.id);
    assert.strictEqual(new Set(d.ok.map(o => o[0])).size, d.ok.length, `${d.id}: the same answer twice`);
  }
});

/* the page's own checking, without a page */
const SITE = path.join(__dirname, '..', 'site');
const page = { HZ, Learn: require(path.join(SITE, 'learn.js')), toTrad: s => s, document: undefined, shuffle: a => a,
  isHan: c => { const k = c.codePointAt(0); return (k >= 0x3400 && k <= 0x9fff) || k >= 0x20000 || k === 0x3007; } };
vm.createContext(page);
vm.runInContext(fs.readFileSync(path.join(SITE, 'grammarstudy.js'), 'utf8'), page);
const typed = (id, answer, text) => page.grCheckTyped(drills.find(d => d.id === id && d.ok[0][0] === answer), text);

check('a typed answer: characters or pinyin, any spacing, tones or not, punctuation ignored', () => {
  for (const t of ['我比他忙。', '我比他忙', ' 我 比 他 忙 ', 'wo bi ta mang', 'wobitamang', 'Wǒ bǐ tā máng.', 'wo3 bi3 ta1 mang2']) {
    assert(typed('bi', '我|比|他|忙|。', t), t);
  }
  for (const t of ['我比他很忙。', '他比我忙', 'wo bi ta hen mang', 'wo ta bi mang', 'x']) assert(!typed('bi', '我|比|他|忙|。', t), t);
});

check('a typed answer may be any of the right ones, in characters or pinyin', () => {
  for (const t of ['我明天去北京', '明天我去北京', 'mingtian wo qu beijing']) assert(typed('time', '我|明天|去|北京|。', t), t);
  for (const t of ['ta qu nar', 'ta qu nali', '他去哪里？']) assert(typed('qwords', '他|去|哪儿|？', t), t);
});

check('sentences to type: five or more a point, each taking its own answer in characters and pinyin', () => {
  for (const p of HZ.gpoints) {
    const all = page.grWriteAll(p);
    for (const x of p.write) for (const [w] of x.ok.slice(0, 1)) assert(p.mark.some(m => w.split('|').join('').includes(m)), `${p.id}: ${w} doesn't show the pattern`);
    assert(all.length >= 5, `${p.id}: ${all.length}`);
    for (const x of all) for (const [w, pin] of x.drill.ok) {
      w.split('|').forEach((z, i) => { if (isHan(z)) assert(pin.split('|')[i], `${p.id}: no pinyin for ${z} in ${w}`); });
      assert(page.grCheckTyped(x.drill, w.split('|').join('')), `${p.id}: ${w}`);
      assert(page.grCheckTyped(x.drill, pin.split('|').join(' ')), `${p.id}: ${pin}`);
    }
  }
});

console.log(`\n${n} checks passed`);
