/* Turns build/grammar/points.json into site/data/gpoints.js, giving each sentence its words
 * and pinyin with the reader's own segmenter, as build/mnemonics/merge.js does for examples.
 *
 * In points.json a point is {id, title, pattern, why, mark: [words to highlight],
 *   level: roughly its HSK level, mistake: [wrong, right, why], ex: [[zh, en], …],
 *   gap: [[zh with ___, answer, [wrong options], en], …],
 *   order: [[en, 'words|cut|like|this|。', [other right orders]], …],
 *   spot: [[right, wrong, en], …],
 *   write: [[en, zh, other right answers…], …] (some points): more sentences to type,
 *   drill: [{k, from, cue, cueEn, a, alt, en, trap}, …] (some points)}
 * The drills are pattern practice, making a sentence rather than recognising one. k is the kind:
 *   sub     say the model sentence (from) again with the cue word in it, in place of one of its own
 *   add     say it again with the cue word added, in its place
 *   change  do to it what the cue says (make it negative, a question, turn it round)
 *   say     the English (en) in Chinese
 * a is the answer cut into the words its tiles are ('我|比|他|忙|。'), alt the other right
 * answers (typed, or from the same tiles), trap the wrong words offered among the tiles.
 * A drill comes out as {k, from: [words, pinyin], cue, cueEn, cuePin, en,
 *   ok: [[words, pinyin], …] (the answer, then the others), extra: [wrong tiles],
 *   pins: {tile: pinyin}, full: [words, pinyin, en]}.
 * An example comes out as ['我|是|学生|。', 'wǒ|shì|xué sheng|', 'I am a student.'].
 * Usage: node build/grammar/build.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), D = path.join(ROOT, 'site', 'data');
global.HZ = {};
for (const f of ['index.js', 'readings.js', 'readerwords.js']) require(path.join(D, f));
const TextStory = require(path.join(ROOT, 'site', 'textstory.js'));

/* a sentence -> [words joined by |, their pinyin joined by |] */
function cut(zh) {
  const st = TextStory.textToStory(zh, HZ), words = [], pins = [];
  for (const par of st.seg) for (const tk of par) {
    if (tk.br) continue;
    if (typeof tk !== 'string') { words.push(tk.s); pins.push(''); continue; }
    const g = st.g[tk];
    words.push(g[0]); pins.push(g[1]);
  }
  return [words.join('|'), pins.join('|')];
}
/* what a word cut out alone can't tell the segmenter: 只 as a measure word, the particles,
   上 and 里 after a place */
const AS_USED = { 只: 'zhī', 得: 'de', 地: 'de', 着: 'zhe', 过: 'guo', 上: 'shang', 里: 'li', 星期天: 'xīng qī tiān', 那儿: 'nàr' };
/* the words the author cut a sentence into: each one's pinyin */
function tilesPin(cutWords) {
  return cutWords.map(w => (/[一-鿿]/.test(w) ? AS_USED[w] || cut(w)[1].split('|').join(' ') : ''));
}
/* the same words read the same way when the segmenter cut the sentence */
const fixSaid = ex => {
  const zs = ex[0].split('|'), ps = ex[1].split('|');
  zs.forEach((z, i) => { if (AS_USED[z]) ps[i] = AS_USED[z]; });
  return [ex[0], ps.join('|'), ex[2]];
};
/* the author's words with their pinyin, as an example */
const asEx = (joined, en) => {
  const words = joined.split('|');
  return [joined, tilesPin(words).join('|'), en];
};

/* a drill: the wrong tiles are the trap words, then the model's words the answer has no use
   for (in a substitution, the word the cue replaces), but none that shares a character with
   the answer: 喝茶 beside 喝, or 中国 and 人 beside 中国人, would only puzzle */
const EXTRA = 3;
const KINDS = ['sub', 'add', 'change', 'say'];
const isHan = s => /[一-鿿]/.test(s);
/* readings the segmenter gives a word cut out alone that it doesn't have in these sentences */
const PIN = { 下个月: 'xià ge yuè', 哪儿: 'nǎr' };
const pinsOf = words => tilesPin(words).map((p, i) => PIN[words[i]] || p);
function drill(id, d) {
  if (!KINDS.includes(d.k)) throw new Error(`${id}: kind ${d.k}`);
  const words = d.a.split('|');
  const from = d.from ? fixSaid([...cut(d.from), '']).slice(0, 2) : null;
  const inAnswer = new Set([...d.a].filter(isHan));
  const fromWords = (from ? from[0].split('|').filter(isHan) : []).filter(w => ![...w].some(c => inAnswer.has(c)));
  const extra = [...new Set([...(d.trap || []), ...fromWords])].filter(w => !words.includes(w)).slice(0, EXTRA);
  const tiles = [...new Set([...words.filter(isHan), ...extra])];
  return {
    k: d.k, from, cue: d.cue || '', cueEn: d.cueEn || '',
    cuePin: !d.cueEn || !isHan(d.cue) ? '' : PIN[d.cue] || cut(d.cue)[1].split('|').filter(Boolean).join(' '),
    en: d.en,
    ok: [d.a, ...(d.alt || [])].map(s => [s, pinsOf(s.split('|')).join('|')]),
    extra, pins: Object.fromEntries(tiles.map(w => [w, pinsOf([w])[0]])), full: [d.a, pinsOf(words).join('|'), d.en],
  };
}

const points = JSON.parse(fs.readFileSync(path.join(__dirname, 'points.json'), 'utf8'));
const out = points.map(p => ({
  id: p.id, level: p.level, title: p.title, pattern: p.pattern, why: p.why, mark: p.mark,
  mistake: p.mistake,
  ex: p.ex.map(([zh, en]) => fixSaid([...cut(zh), en])),
  gap: p.gap.map(([zh, a, wrong, en]) => {
    const [before, after] = zh.split('___');
    return { en, before, after, a, wrong, pins: Object.fromEntries([a, ...wrong].map(w => [w, tilesPin([w])[0]])),
      full: fixSaid([...cut(before + a + after), en]) };
  }),
  order: p.order.map(([en, a, alt]) => ({ en, a, alt: alt || [], full: asEx(a, en) })),
  spot: p.spot.map(([right, wrong, en]) => ({ en, right, wrong, full: fixSaid([...cut(right), en]) })),
  drill: (p.drill || []).map(d => drill(p.id, d)),
  write: (p.write || []).map(([en, ...zhs]) => {
    const ok = zhs.map(zh => fixSaid([...cut(zh), '']).slice(0, 2));
    return { en, ok, full: [...ok[0], en] };
  }),
}));
fs.writeFileSync(path.join(D, 'gpoints.js'), `HZ.gpoints=${JSON.stringify(out)};\n`);
console.log(`site/data/gpoints.js: ${out.length} points, ${out.reduce((n, p) => n + p.gap.length + p.order.length + p.spot.length + p.drill.length, 0)} exercises (${out.reduce((n, p) => n + p.drill.length, 0)} drills), ${(fs.statSync(path.join(D, 'gpoints.js')).size / 1024).toFixed(0)} KB`);
