/* test/structures.js — the Sentences page's structures (site/data/structures.js): node test/structures.js
   Every sentence has what its rounds need, and grows one part at a time. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
global.window = global; global.HZ = {};
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../site', f), 'utf8'), { filename: f });
load('data/structures.js'); load('data/gpoints.js'); load('data/stories.js');
const { stTidy, stFits, stTypedWhy, stAt, stSpots, stOrders, stMax, stInStory, ST_ROLE, ST_FIND } = require('../site/structure.js');
let n = 0;
const check = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const isHan = c => /[一-鿿]/.test(c), all = HZ.structures.flatMap(f => f.s.map(x => [f, x]));
const zh = parts => parts.map(p => p.zh.split('|').join('')).join('');

check('every structure has its parts', () => {
  assert.strictEqual(new Set(HZ.structures.map(f => f.id)).size, HZ.structures.length);
  for (const f of HZ.structures) {
    for (const k of ['title', 'short', 'pattern', 'why', 'own', 'level']) assert(f[k], `${f.id}: ${k}`);
    assert(f.s.length >= 4, f.id);
    assert(f.mistake.length === 2 && f.mistake[0] !== f.mistake[1], f.id);
    assert(!['read', 'make', 'own'].includes(f.id), 'those names are taken');
  }
});
check('one main verb and one who, both there from the start', () => {
  for (const [f, x] of all) for (const r of ['verb', 'who']) {
    const ps = x.parts.filter(p => p.r === r);
    assert(ps.length === 1 && ps[0].s === 0, `${f.id}: ${zh(x.parts)} ${r}`);
  }
});
check('a line of English a stage, with what is new marked', () => {
  for (const [f, x] of all) {
    assert(stMax(x) >= 1, f.id);
    assert.deepStrictEqual([...new Set(x.parts.map(p => p.s))].sort(), x.en.map((_, i) => i), zh(x.parts));
    x.en.forEach((en, i) => assert.strictEqual(/\[[^\]]+\]/.test(en), i > 0, en));
    const right = x.en[stMax(x)].replace(/[[\]]/g, '');
    assert.strictEqual(new Set([right, ...x.wrong]).size, 3, right);
    assert(x.no.length === 2 && x.no.every(w => w && w.length > 20), `why not: ${right}`);
  }
});
check('a typed sentence that is wrong is told what is wrong with it', () => {
  global.isHan = isHan; global.grHan = s => [...s].filter(isHan); global.grJoin = s => s.split('|').join('');
  const why = t => stTypedWhy(HZ.structures.find(f => f.id === 'which').s[0], t);
  assert(/的 is missing after 认识/.test(why('我昨天认识那个朋友很高兴')));
  assert(/missing.*昨天/.test(why('我认识的那个朋友很高兴')));
  assert(/昨天 \(yesterday\) is out of place/.test(why('我认识的那个朋友昨天很高兴')));
  assert(/something else/.test(why('我昨天认识的那个朋友也很高兴')));
  assert.strictEqual(why('不'), '');
  const because = HZ.structures.find(f => f.id === 'if').s[1];
  assert.strictEqual(stTidy(because, '因为路上车太多，所以他迟到了'), '因为路上车太多，他迟到了');
  assert.strictEqual(stTidy(HZ.structures[0].s[0], '所以'), '所以');
});
check('every part has a job, a gloss, and a syllable a character', () => {
  for (const [, x] of all) for (const p of x.parts) {
    assert(ST_ROLE[p.r] && p.en, p.zh);
    const ws = p.zh.split('|'), ps = p.pin.split('|');
    assert.strictEqual(ws.length, ps.length, p.zh);
    ws.forEach((w, i) => assert.strictEqual([...w].filter(isHan).length, ps[i].split(' ').filter(Boolean).length, w));
    assert(['', '<', '>'].includes(p.f), p.zh);
  }
});
check('what joins at a stage stands together, and has a place to go', () => {
  for (const [f, x] of all) for (let s = 1; s <= stMax(x); s++) {
    const at = stAt(x, s).map((p, i) => (p.s === s ? i : -1)).filter(i => i >= 0);
    assert.strictEqual(at[at.length - 1] - at[0], at.length - 1, `${f.id}: ${x.en[s]}`);
    const spots = stSpots(x, s), had = stAt(x, s - 1).length;
    assert(spots.length && spots.every(i => i >= 0 && i <= had) && spots.length <= had, `${f.id}: ${x.en[s]}`);
  }
});
check('other orders are orders of the same parts, none twice', () => {
  for (const [, x] of all) {
    const os = stOrders(x).map(zh);
    assert.strictEqual(os[0], zh(x.parts));
    assert.strictEqual(new Set(os).size, os.length, os.join());
    for (const o of os) assert.strictEqual([...o].sort().join(), [...os[0]].sort().join());
  }
  const x = HZ.structures.find(f => f.id === 'order').s[0];
  assert.deepStrictEqual(stOrders(x).map(zh), ['我昨天在图书馆看了一本书', '昨天我在图书馆看了一本书']);
});
check('every difficulty has enough to make a round, and hard ones are long', () => {
  for (const h of ['easy', 'medium', 'hard']) assert(all.filter(([f, x]) => stFits(f, x, h)).length >= 16, h);
  for (const [f, x] of all) {
    assert.strictEqual(['easy', 'medium', 'hard'].filter(h => stFits(f, x, h)).length, 1, 'one difficulty each');
    if (x.hard) assert(stMax(x) >= 2 && zh(x.parts).length >= 14, zh(x.parts));
  }
  for (const f of HZ.structures) assert(f.s.some(x => x.hard), f.id);
});
check('stories: what is found in them is there', () => {
  global.Store = { load: () => ({ prac: {} }) };
  for (const st of HZ.stories) for (const f of stInStory(st)) assert(ST_FIND[f.id], st.id);
  assert(HZ.stories.filter(s => s.l >= 3).every(s => stInStory(s).length), 'every story from HSK 3 has some');
});
console.log(`${n} checks, ${HZ.structures.length} structures, ${all.length} sentences`);
