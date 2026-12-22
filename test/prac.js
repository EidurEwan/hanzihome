/* Checks for the practice schedule (site/prac.js).
 *
 *   node test/prac.js
 */

'use strict';

const assert = require('assert');
const path = require('path');
const P = require(path.join(__dirname, '..', 'site', 'prac.js'));

let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const at = (d, h = 10) => +new Date(2026, 2, d, h);      // March 2026: the clocks change in it, in many places
const left = (e, now) => P.daysTo(e.due, now);

check('right on the day it is due: each gap is longer than the last', () => {
  let e = P.start(at(1)), now = at(1);
  assert.strictEqual(left(e, now), 1);
  for (const gap of P.GAPS.slice(1)) {
    now = e.due + 36e5;
    e = P.next(e, true, now);
    assert.strictEqual(left(e, now), gap);
  }
  now = e.due; e = P.next(e, true, now);
  assert.strictEqual(left(e, now), P.GAPS[P.GAPS.length - 1]);
});
check('due at midnight, so any time that day will do', () => {
  const e = P.start(at(1, 23));
  assert.strictEqual(e.due, +new Date(2026, 2, 2));
});
check('missed: tomorrow, two steps down, and not below the first', () => {
  const e = P.next({ n: 4, t: at(1), due: at(9) }, false, at(9));
  assert.strictEqual(e.n, 2);
  assert.strictEqual(left(e, at(9)), 1);
  assert.strictEqual(P.next(null, false, at(9)).n, 0);
});
check('missed, then right the same day: still tomorrow; missed twice counts once', () => {
  const e = P.next({ n: 5, t: at(1), due: at(9) }, false, at(9, 9));
  for (const ok of [true, false]) {
    const f = P.next(e, ok, at(9, 12));
    assert.strictEqual(f.n, 3);
    assert.strictEqual(left(f, at(9)), 1);
  }
  assert.strictEqual(P.next(e, true, at(10)).n, 4);     // (the day after, it climbs again)
});
check('right before it is due: no step up, never sooner than it was', () => {
  const e = { n: 3, t: at(1), due: P.inDays(at(1), 16) };
  const f = P.next(e, true, at(5));
  assert.strictEqual(f.n, 3);
  assert.strictEqual(left(f, at(5)), 16);
  const again = P.next(P.next(f, true, at(5, 11)), true, at(5, 12));
  assert.strictEqual(again.due, f.due);
});
check('never asked, and right: three days', () => assert.strictEqual(left(P.next(null, true, at(3)), at(3)), 3));
check('guess: from how it went before the schedule', () => {
  assert.strictEqual(P.guess(9, 10, at(1)).n, 1);
  assert.strictEqual(P.guess(1, 10, at(1)).n, 0);
  assert.strictEqual(P.guess(0, 0, 0).due, 0);
});
check('when', () => {
  const say = d => P.when(P.inDays(at(1), d), at(1));
  assert.deepStrictEqual([0, 1, 3, 16, 35, 80, 180].map(say), ['tomorrow', 'tomorrow', 'in 3 days', 'in 16 days', 'in 5 weeks', 'in 3 months', 'in 6 months']);
});

const list = (k, len, e) => Array.from({ length: len }, (_, i) => ({ key: `${k}:${i}`, e: e && { n: 1, t: at(1), due: at(1) + e(i) * 864e5 } }));
check('pick: as many as asked for, none twice, kinds mixed', () => {
  const kinds = [list('g', 30, i => i), list('p', 30, i => i), list('t', 2, i => i)];
  const got = P.pick(kinds, 9, at(28));
  assert.strictEqual(got.length, 9);
  assert.strictEqual(new Set(got).size, 9);
  assert.strictEqual(got.filter(k => k[0] === 't').length, 2);
  for (let i = 1; i < got.length; i++) assert.notStrictEqual(got[i][0], got[i - 1][0]);
});
check('pick: longest overdue first', () => {
  const got = P.pick([list('g', 10, i => 9 - i)], 3, at(28));
  assert.deepStrictEqual([...got].sort(), ['g:7', 'g:8', 'g:9']);
});
check('pick: a few never asked, then what is due soonest, to make up the number', () => {
  const kinds = [list('g', 2, i => i), list('p', 10, () => 90), list('l', 10)];
  const got = P.pick(kinds, 9, at(5)), of = k => got.filter(x => x[0] === k).length;
  assert.deepStrictEqual([of('g'), of('l'), of('p')], [2, 3, 4]);
});
check('pick: a kind with nothing due gets one, however much else is', () => {
  const got = P.pick([list('p', 40, i => i / 9), list('l', 10), list('w', 10)], 9, at(28));
  assert.deepStrictEqual(['p', 'l', 'w'].map(k => got.filter(x => x[0] === k).length), [7, 1, 1]);
});
check('pick: not those already done, and all there is when there is too little', () => {
  assert.deepStrictEqual(P.pick([list('t', 4)], 9, at(5), new Set(['t:1'])), ['t:0', 't:2', 't:3']);
  assert.deepStrictEqual(P.pick([[], []], 9, at(5)), []);
});
check('spread: every one counted once, no empty rows', () => {
  const rows = P.spread([0, 1, 3, 7, 16, 35, 180].map(d => P.inDays(at(1), d)), at(1));
  assert.deepStrictEqual(rows.map(r => r[1]), [2, 1, 1, 1, 2]);
  assert.deepStrictEqual(P.spread([], at(1)), []);
});

console.log(`\n${n} checks passed`);
