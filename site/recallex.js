/* recallex.js — sentences for Recall: the word is taken out of a Chinese sentence and its
 * English stands in its place (我很[to like]你), for recall.js.
 *
 * The sentences are the ones written for words, characters, grammar and phrases. One is used
 * only if the word stands in it once, by itself, read as it was learned, and nowhere else gives
 * it away. Its English has to say one of the word's own senses, and that is the sense shown:
 * 要 is "to want" in one sentence and "will" in another. A word of several characters may go
 * without (全国, "whole nation", in a sentence about the whole country); a single character means
 * too many things for that, and is asked on its own instead. */

'use strict';

const RecallEx = (() => {
  let index = null;             // {word: [[ex, where it stands]]}
  const ready = () => !!(HZ.winfo && HZ.charex);
  function build() {
    index = new Map();
    const seen = new Set();
    const add = ex => {
      if (!ex || seen.has(ex[0])) return;
      seen.add(ex[0]);
      ex[0].split('|').forEach((w, i) => { if (/[\u3400-\u9fff]/.test(w)) { const l = index.get(w); if (l) l.push([ex, i]); else index.set(w, [[ex, i]]); } });
    };
    for (const w of Object.values(HZ.winfo)) (w[2] || []).forEach(add);
    Object.values(HZ.charex).forEach(l => l.forEach(add));
    for (const p of HZ.gpoints || []) p.ex.forEach(add);
    for (const c of HZ.phrases || []) { c.units.forEach(u => add(u.ex)); c.patterns.forEach(p => p.s.forEach(s => add(s.ex))); }
  }

  // ---- does the English say this sense?
  const IRR = { go: 'went gone', buy: 'bought', eat: 'ate eaten', see: 'saw seen', come: 'came', take: 'took taken', give: 'gave given', say: 'said', tell: 'told', think: 'thought',
    know: 'knew known', write: 'wrote written', speak: 'spoke spoken', be: 'is are was were am been', have: 'has had', do: 'did does done', make: 'made', find: 'found', get: 'got',
    leave: 'left', lose: 'lost', meet: 'met', sit: 'sat', stand: 'stood', wear: 'wore worn', sell: 'sold', send: 'sent', run: 'ran', drink: 'drank', sing: 'sang', feel: 'felt',
    bring: 'brought', teach: 'taught', sleep: 'slept', hear: 'heard', person: 'people', child: 'children', man: 'men', woman: 'women', begin: 'began begun', forget: 'forgot forgotten',
    drive: 'drove driven', fly: 'flew flown', fall: 'fell fallen', grow: 'grew grown', hold: 'held', keep: 'kept', pay: 'paid', read: 'read', rise: 'rose risen', spend: 'spent',
    understand: 'understood', win: 'won', break: 'broke broken', choose: 'chose chosen', lie: 'lay', i: 'me', he: 'him', we: 'us', they: 'them' };
  const SMALL = new Set(['to', 'a', 'an', 'the', 'of', 'sth', 'sb', 'something', 'somebody', 'be', 'one', 'for', 'in', 'on', 'at']);
  const words = s => s.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/n't\b/g, ' not').replace(/'(m|re|s|ll|ve)\b/g, (x, e) => ({ m: ' am', re: ' are', s: ' is', ll: ' will', ve: ' have' })[e]).match(/[a-z]+/g) || [];
  const ENDS = /^(s|es|d|ed|ing|er|r|ies|ied|ier|ly|y)$/;
  const same = (want, word) => {
    if (want === word || (IRR[want] || '').split(' ').includes(word)) return true;
    if (want.length < 3) return false;
    for (const stem of [want, want.replace(/[ey]$/, ''), want + want.slice(-1)]) if (word.startsWith(stem) && ENDS.test(word.slice(stem.length))) return true;
    return false;
  };
  function says(english, sense) {
    const all = words(sense), main = all.filter(w => !SMALL.has(w)), want = main.length ? main : all.filter(w => w !== 'to');
    const have = words(english);
    return want.length > 0 && want.every(w => have.some(h => same(w, h)));
  }

  const plain = pin => pin.toLowerCase().replace(/[\s'’-]/g, '');
  // (a word's last syllable may have lost its tone: 女人 is nǚ rén and nǚ ren)
  const bare = pin => plain(pin).normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '');
  /* every sentence that will do: [{ex, at, sense, hard: characters in it you haven't learned}], the
     easiest first; known: a set of characters */
  function all(k, pin, senses, known) {
    if (!index) build();
    const one = [...k].length === 1, out = [];
    for (const [ex, at] of index.get(k) || []) {
      const zs = ex[0].split('|'), han = [...ex[0]].filter(c => /[\u3400-\u9fff]/.test(c));
      if (han.length < [...k].length + 2 || han.length > 18) continue;
      if (zs.some((z, i) => i !== at && z.includes(k)) || (one ? plain : bare)(ex[1].split('|')[at] || '') !== (one ? plain : bare)(pin)) continue;
      const sense = senses.find(s => says(ex[2], s));
      if (!sense && one) continue;
      out.push({ ex, at, sense: sense || senses[0], said: !!sense, hard: new Set(han.filter(c => !k.includes(c) && !known.has(c))).size });
    }
    const fit = out.filter(x => x.said);
    return (fit.length ? fit : out).sort((a, b) => a.hard - b.hard);
  }
  /* one of the easiest, not the one it was asked with last if there is another; null without any */
  const last = new Map();
  function pick(k, pin, senses, known) {
    const l = all(k, pin, senses, known);
    if (!l.length) return null;
    const near = l.filter(x => x.hard <= l[0].hard + 1).slice(0, 6), others = near.filter(x => x.ex[0] !== last.get(k)), from = others.length ? others : near;
    const x = from[Math.floor(Math.random() * from.length)];
    last.set(k, x.ex[0]);
    return x;
  }
  return { ready, all, pick, says };
})();

if (typeof module !== 'undefined') module.exports = RecallEx;
