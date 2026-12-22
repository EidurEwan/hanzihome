/* Turns build/phrases/phrases.json into site/data/phrases.js, giving each sentence its words
 * and pinyin with the reader's own segmenter, as build/grammar/build.js does.
 *
 * In phrases.json a category is {id, glyph, colour, title, blurb,
 *   phrases: [[zh, en, note?], …], qa: [[question, en, [[answer, en], …], note?], …]}
 * A sentence comes out as ['我|饿|了|。', 'wǒ|è|le|', "I'm hungry."].
 * The patterns, phrases with a gap to fill, are in patterns.js: each comes out as {id, key, level,
 *   name, en, use, words, pat: ['我本来想', ['your plan'], …] (a gap is an array), s: [{f: what fills
 *   each gap, [words, pinyin], ex: the sentence, own: 1 for each word of ex the pattern brings, ok:
 *   every way to say it, [words, pinyin]}]}
 * Usage: node build/phrases/build.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), D = path.join(ROOT, 'site', 'data');
global.HZ = {};
for (const f of ['index.js', 'readings.js', 'readerwords.js']) require(path.join(D, f));
const TextStory = require(path.join(ROOT, 'site', 'textstory.js'));

/* what the segmenter reads otherwise here: the way each is said in these phrases */
const AS_USED = { 得: 'de', 地: 'de', 着: 'zhe', 过: 'guo', 上: 'shang', 里: 'li', 空: 'kòng' };
function cut(zh, en) {
  const st = TextStory.textToStory(zh, HZ), words = [], pins = [];
  for (const par of st.seg) for (const tk of par) {
    if (tk.br) continue;
    if (typeof tk !== 'string') { words.push(tk.s); pins.push(''); continue; }
    const g = st.g[tk];
    words.push(g[0]); pins.push(AS_USED[g[0]] || g[1]);
  }
  return [words.join('|'), pins.join('|'), en];
}

/* a pattern's sentences: put together from its parts, so that each word is known to be its own or a gap's */
const gapped = pat => pat.split(/(\{[^}]*\})/).filter(Boolean).map(t => (t[0] === '{' ? [t.slice(1, -1)] : t));
const fill = (pat, f) => { let i = 0; return gapped(pat).map(t => (Array.isArray(t) ? f[/^\d$/.test(t[0]) ? +t[0] : i++] : t)); };
/* what is read otherwise in these: 得 as "have to", 睡不着, 吓死, and the days without a capital */
const read = ([w, py]) => {
  const ps = py.split('|');
  return [w, w.split('|').map((x, i, a) => (x === '得' && a[i + 1] === '先' ? 'děi' : x === '着' && a[i - 1] === '不' ? 'zháo'
    : x === '吓' ? 'xià' : /^(星期|周)/.test(x) ? ps[i].toLowerCase() : ps[i])).join('|')];
};
const bare = s => s.replace(/[，。？！、\s]/g, '');
function pattern(p) {
  /* the pattern's own words changed for others that do as well, every way */
  const swap = (t, also) => {
    let all = [t];
    for (const [w, others] of Object.entries(also)) all = all.flatMap(a => (a.includes(w) ? [a, ...others.map(o => a.replace(w, o))] : [a]));
    return all;
  };
  const ways = [p.pat, ...p.more].flatMap(pat => {
    let all = [''];
    for (const t of gapped(pat)) all = Array.isArray(t) ? all.map(a => a + `{${t[0]}}`) : all.flatMap(a => swap(t, p.also).map(x => a + x));
    return all;
  });
  const s = p.s.map(([f, en, ...others]) => {
    const parts = f.split('|'), chunks = fill(p.pat, parts), words = [], pins = [], own = [];
    chunks.forEach((c, i) => {
      const [w, py] = read(cut(c, ''));
      const ws = w.split('|'), ps = py.split('|');
      words.push(...ws); pins.push(...ps); own.push(...ws.map(() => (Array.isArray(gapped(p.pat)[i]) ? 0 : 1)));
    });
    const ex = [words.join('|'), pins.join('|'), en], first = bare(words.join('')), ok = new Map();
    for (const way of ways) for (const o of [f, ...others]) {
      const zh = fill(way, o.split('|')).join('');
      if (bare(zh) !== first && !ok.has(bare(zh))) ok.set(bare(zh), read(cut(bare(zh), '')));
    }
    // (only the pinyin's letters are looked at, so the words needn't be told apart)
    return { f: parts.map(x => read(cut(x, '')).slice(0, 2)), ex, own: own.join(''), ok: [...ok.values()].map(([w, py]) => [w.replace(/\|/g, ''), py.replace(/\|/g, ' ')]) };
  });
  return { id: 'pat:' + p.key, key: p.key, level: p.level, name: p.name, en: p.en, use: p.use, words: Object.entries(p.words), pat: gapped(p.pat), s };
}
const pats = require('./patterns.js');
const cats = JSON.parse(fs.readFileSync(path.join(__dirname, 'phrases.json'), 'utf8'));
const out = cats.map(c => ({
  id: c.id, glyph: c.glyph, colour: c.colour, title: c.title, blurb: c.blurb,
  patterns: pats.filter(p => p.cat === c.id).map(pattern),
  units: [
    ...c.phrases.map(([zh, en, note]) => ({ id: zh, ex: cut(zh, en), note: note || '' })),
    ...c.qa.map(([zh, en, answers, note]) => ({ id: zh, ex: cut(zh, en), note: note || '', answers: answers.map(([a, ae]) => cut(a, ae)) })),
  ],
}));
fs.writeFileSync(path.join(D, 'phrases.js'), `HZ.phrases=${JSON.stringify(out)};\n`);
const n = out.reduce((s, c) => s + c.units.length, 0), q = out.reduce((s, c) => s + c.units.filter(u => u.answers).length, 0);
console.log(`site/data/phrases.js: ${out.length} categories, ${n} to learn (${q} questions) and ${pats.length} patterns, ${(fs.statSync(path.join(D, 'phrases.js')).size / 1024).toFixed(0)} KB`);
