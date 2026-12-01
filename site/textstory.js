/* textstory.js — turn any Chinese text into what the story reader draws.
 *
 * The graded stories carry a hand-written glossary: every word has the reading
 * and meaning it has in that sentence. textToStory() builds the same thing for
 * text nobody glossed, from the dictionary alone, offline:
 *
 *   1. split the text into words: every way of cutting a run of characters into
 *      dictionary words is scored and the most probable one wins, as jieba does;
 *   2. regroup the way the stories do (一 个, not 一个; 二十八 as one number);
 *   3. give each word its reading and meaning. A word of two or more characters
 *      brings its own pinyin, which settles polyphones (银行 háng, 进行 xíng).
 *      A character standing alone is where context matters (了, 还, 得, 只 …):
 *      those go through the rules in SINGLE, which look at the words around it,
 *      and name a second sense when they cannot tell.
 *
 * The output has the shape of an entry in stories.js — {seg, g, v, c, n} — so
 * the reader's drawing code works on it unchanged. Each glossary entry may carry
 * a fifth element {alt, s}: other likely senses, and the simplified form of a
 * word written in traditional characters.
 *
 * Needs HZ.index, HZ.readings (data/readings.js) and HZ.rwords
 * (data/readerwords.js), both written by build/export_reader.py. Works in the
 * browser (window.TextStory) and in Node (require), which is how
 * test/accuracy.js scores it against the hand-glossed stories. */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TextStory = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const isHan = c => { const n = c.codePointAt(0); return (n >= 0x3400 && n <= 0x9fff) || n >= 0x20000 || n === 0x3007; };   // (〇, the zero in 一九〇〇)

  /* Scoring, as jieba does it: a word's log probability is its log frequency in
     jieba's corpus. A character on its own counts its uses as a word by itself
     (jieba counts 的 alone, not inside 目的), scaled by CHAR_ALONE. A dictionary
     word jieba never saw counts MIN_FREQ; a character jieba never saw on its own
     scores UNKNOWN. Tuned with test/accuracy.js --tune. */
  const P = { CHAR_ALONE: 2, MIN_FREQ: 1, UNKNOWN: -22 };
  const MAX_WORD = 8;

  const NUMERAL = '零〇一二三四五六七八九十百千万亿两';
  const DIGIT = { '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  const UNIT = { '十': 10, '百': 100, '千': 1000 };
  const BIG = { '万': 1e4, '亿': 1e8 };
  // words that count or point at something: a measure word follows them
  const COUNTER = NUMERAL + '几这那哪每半某整';
  const PRONOUN = new Set('我 你 您 他 她 它 我们 你们 他们 她们 它们 咱们 大家 自己 别人 人家'.split(' '));
  const VEHICLE = /^(车|公交车|公共汽车|汽车|出租车|地铁|火车|飞机|船|高铁|电车|车子)$/;
  // one-character verbs that take 为 wéi "as" (选为, 评为, 改为)
  const WEI_AFTER = /^(选|评|列|定|译|誉|划|转|改|分|变|化|视|称|推|封|立|尊|奉|聘|任|升|降|拜|认|作|成|当选)$/;
  // degree words: 很好学, 非常好客
  const DEGREE = /^(很|非常|十分|特别|挺|太|最|更|真|多么|比较|不)$/;

  /* ---------------------------------------------------------------- data */

  const _prepared = new WeakMap();

  function prepare(HZ) {
    let D = _prepared.get(HZ);
    if (D && D.lex === HZ.rwords) return D;
    D = { HZ, lex: HZ.rwords, logTotal: Math.log(HZ.rwordsTotal), wt2s: HZ.rwordsT2S || {},
          readings: HZ.readings || {}, t2s: HZ.t2s || {},
          lexicon: HZ.lexicon || {}, charGloss: HZ.charGloss || {} };
    _prepared.set(HZ, D);
    return D;
  }

  const simp = (D, c) => D.t2s[c] || c;
  const readingsOf = (D, c) => D.readings[c] || D.readings[simp(D, c)] || [];

  /* a word written in either script -> [frequency, tag, readings]; a single
     character has no readings here (those are in HZ.readings) */
  function entry(D, w) {
    const e = D.lex[w];
    if (e) return e;
    const s = D.wt2s[w] || [...w].map(c => simp(D, c)).join('');
    return s !== w ? D.lex[s] : undefined;
  }
  const isWord = (D, w) => { const e = entry(D, w); return !!(e && e[2]); };
  const tagOf = (D, w) => { const e = w && entry(D, w); return e ? e[1] : ''; };

  function charLogP(D, c) {
    const e = entry(D, c);
    return e && e[0] ? Math.log(e[0] * P.CHAR_ALONE) - D.logTotal : P.UNKNOWN;
  }
  const wordLogP = (D, e) => Math.log(Math.max(e[0], P.MIN_FREQ)) - D.logTotal;

  /* ------------------------------------------------------------ segmenting */

  /* the most probable way to cut one run of Chinese characters into words */
  function bestPath(D, cs) {
    const n = cs.length, best = new Array(n + 1);
    best[n] = [0, n];
    for (let i = n - 1; i >= 0; i--) {
      best[i] = [charLogP(D, cs[i]) + best[i + 1][0], i + 1];
      for (let L = 2; L <= MAX_WORD && i + L <= n; L++) {
        const e = entry(D, cs.slice(i, i + L).join(''));
        if (!e || !e[2]) continue;
        const s = wordLogP(D, e) + best[i + L][0];
        if (s > best[i][0]) best[i] = [s, i + L];
      }
    }
    return best;
  }
  function cutRun(D, cs) {
    const best = bestPath(D, cs), out = [];
    for (let i = 0; i < cs.length; i = best[i][1]) out.push(cs.slice(i, best[i][1]).join(''));
    return out;
  }

  /* How much a text looks like real Chinese: the log probability of its likeliest
     split into words, over its runs of characters. The desktop app's OCR repair
     (desktop/src/ocrfix.js) compares candidate readings with it. */
  function logProb(D, text) {
    let total = 0, run = [];
    const flush = () => { if (run.length) { total += bestPath(D, run)[0][0]; run = []; } };
    for (const c of text) { if (isHan(c)) run.push(c); else flush(); }
    flush();
    return total;
  }

  const isNumeral = w => w.length > 0 && [...w].every(c => NUMERAL.includes(c));
  const isCounter = w => !!w && [...w].every(c => COUNTER.includes(c));

  function classifierSense(D, c) {
    for (const [p, ms] of readingsOf(D, c)) {
      const m = ms.find(x => /^\(?classifier\b/i.test(x));
      if (m) return [p, m];
    }
    return null;
  }

  /* Regroup to match the stories: a number or 这/那 is its own word before a
     measure word (一 个, 这 只, 每 天), 不 is its own word before a verb (不 是,
     不 会), a number written out in characters is one word (十一, 二十八,
     一九五二), and a doubled character is one word (看看, 慢慢). */
  function regroup(D, words) {
    const out = [];
    for (const w of words) {
      const cs = [...w], prev = out[out.length - 1];
      // a number + 个人 is the number, 个 and 人 (三个人 "three people"), not 个人 "an individual"
      if (w === '个人' && prev && (isCounter(prev) || isNumeral(prev) || prev === '多')) { out.push('个', '人'); continue; }
      if (cs.length === 2 && !KEEP_WHOLE.has(w)
          && (isCounter(cs[0]) && (classifierSense(D, cs[1]) || cs[1] === '天' || cs[1] === '年')
              || cs[0] === '不' && NOT_BEFORE.includes(cs[1]))) {
        out.push(cs[0], cs[1]);
      } else out.push(w);
    }
    const merged = [];
    for (const w of out) {
      const last = merged[merged.length - 1];
      if (last && isNumeral(last) && isNumeral(w) && !(last === '一' && w === '一')) merged[merged.length - 1] = last + w;
      else if (last && w.length === 1 && last === w && !isNumeral(w) && isHan(w)) merged[merged.length - 1] = last + w;
      else if (last && w === '儿' && isWord(D, last + w)) merged[merged.length - 1] = last + w;
      else if (last && JOIN.has(last + w)) merged[merged.length - 1] = last + w;
      else merged.push(w);
    }
    return merged;
  }
  // counter + measure word pairs that are words in their own right
  const KEEP_WHOLE = new Set(('一些 一点 一下 一切 一样 一起 一直 一定 一般 一边 一面 一会 一口 一时 一度 一头 一旦 一番 一阵 一身 一手 一路 一眼 这些 那些 哪些 这样 那样 这么 那么 这里 那里 哪里 这边 那边 这儿 那儿 哪儿 这种 那种 半天 整天 几乎 两边 整个 一块 一个个 今天 明天 昨天 天天 今年 明年 去年 '
    + '某些 某种 整顿 一一 四处 一并 一如 一来 一则 一等 一气 二等 四季 四面 两面 万能 万岁').split(' '));
  // words the frequency model cuts in two, as each half is far more common alone (万能 is
  // 万 + 能 by the counts): put back together after the cut
  const JOIN = new Set('万能'.split(' '));
  // 不 + one of these is two words; 不过, 不同, 不错, 不用 … stay whole
  const NOT_BEFORE = '是会能要怕想敢肯在去来说看';

  /* text -> paragraphs of tokens: a Chinese word (string) or {s: other text} */
  function segment(D, text) {
    const paras = [];
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const toks = [];
      let run = [];
      const flush = () => { if (run.length) { toks.push(...regroup(D, cutRun(D, run))); run = []; } };
      for (const c of line) {
        if (isHan(c)) { run.push(c); continue; }
        flush();
        toks.push({ s: c });
      }
      flush();
      paras.push(toks);
    }
    return paras;
  }

  /* ------------------------------------------------------------- meanings */

  const XREF = /^((old|unofficial|archaic|Japanese)\s+)*(variant of|see |used in|abbr\. for|CL:|Taiwan pr\.|surname |also written)/i;

  // register labels say how a word is used, not what it means: "(coll.) father" -> "father"
  const REGISTER = /^\((coll\.|colloquial|formal|dialect|literary|old|written|archaic|onom\.|slang|polite|humble|honorific|informal)\)\s*/i;

  /* a dictionary definition -> its senses, cleaned, cross-references dropped */
  function senses(def) {
    const out = [];
    for (let d of String(def || '').split(/;\s*(?![^(]*\))/)) {
      d = d.replace('(bound form) ', '').replace(/\s*\(?CL:[^)]*\)?/g, '')
        .replace(/\S*\|\S*\[[^\]]*\]|\[[^\]]*\]/g, '').replace(/…$/, '').trim().replace(/^[;,\s]+|[;,\s]+$/g, '');
      const bare = d.replace(REGISTER, '');
      if (bare) d = bare;
      if (d && !XREF.test(d) && !out.includes(d)) out.push(d);
    }
    return out;
  }
  const clip = (s, limit) => s.length <= limit ? s : s.slice(0, limit - 1).trimEnd() + '…';

  /* a dictionary definition -> a meaning short enough for a popup line */
  const shortGloss = (def, limit = 40) => clip(senses(def)[0] || '', limit);

  /* first sense, plus the second when both fit on a short line */
  function joinMeanings(ms, limit = 34) {
    const all = [].concat(...ms.map(senses));
    if (!all.length) return '';
    return all[1] && (all[0] + '; ' + all[1]).length <= limit ? all[0] + '; ' + all[1] : clip(all[0], limit);
  }

  const toneless = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').toLowerCase();
  // drop the tone mark but keep ü: 了 liǎo -> liao, 绿 lǜ -> lü (neutral tone)
  const neutral = s => s.normalize('NFD').replace(/[\u0300-\u0307\u0309-\u036f]/g, '').normalize('NFC').toLowerCase();

  /* what one character contributes to a longer word, given its syllable there.
     The hand-written chars.txt wins, looked up as build_stories.py does: this
     character in this word, then with this reading, then on its own. */
  function charInWord(D, c, syl, word) {
    const G = D.charGloss, same = h => h && toneless(h[0]) === toneless(syl);
    const hand = G[c + '@' + word] || [G[c + ' ' + syl], G[c]].find(same);
    if (hand) return [syl, hand[1]];
    const rs = readingsOf(D, c);
    const low = syl.toLowerCase();
    const row = rs.find(r => r[0].toLowerCase() === low)
      || rs.find(r => toneless(r[0]) === toneless(syl)) || rs[0];
    const g = row ? joinMeanings(row[1], 30) : '';
    const e = D.HZ.index[c] || D.HZ.index[simp(D, c)];
    return [syl, g || (e ? shortGloss(e[3], 30) : '')];
  }

  /* the pinyin of a dictionary word, one syllable per character */
  function syllables(pin, n) {
    let s = pin.split(/\s+/).filter(Boolean);
    // erhua: 这儿 is written zhèr, one syllable for two characters
    if (s.length === n - 1 && s.length && /r$/.test(s[s.length - 1])) s = [...s.slice(0, -1), s[s.length - 1].slice(0, -1), 'r'];
    return (s.concat(new Array(n).fill(''))).slice(0, n);
  }

  function numberValue(w) {
    const cs = [...w];
    // 三四 "three or four"; 一九五二 is a year read digit by digit
    if (cs.length === 2 && cs.every(c => c in DIGIT)) return DIGIT[cs[0]] + ' or ' + DIGIT[cs[1]];
    if (cs.length > 2 && cs.every(c => c in DIGIT)) return cs.map(c => DIGIT[c]).join('');
    let total = 0, section = 0, digit = 0;
    for (const c of cs) {
      if (c in DIGIT) digit = DIGIT[c];
      else if (c in UNIT) { section += (digit || 1) * UNIT[c]; digit = 0; }
      else if (c in BIG) { total += (section + digit) * BIG[c]; section = 0; digit = 0; }
    }
    return String(total + section + digit);
  }

  /* ---- context: what is around a single character ---- */

  /* a name, or a noun that means a person (奶奶, 朋友, 老师) */
  const PERSON = /\b(person|people|man|men|woman|women|mother|mum|mom|father|dad|grand\w*|friend|teacher|wife|husband|son|daughter|brother|sister|family|parents?|student|classmate|colleague|boss|doctor|child|children|kid|uncle|aunt|Mr|Mrs|Miss|master|tutor|supervisor|neighbou?r|guest|customer)\b/i;
  function isPerson(D, w) {
    if (!w) return false;
    const t = tagOf(D, w);
    if (t === 'nr') return true;
    if (t && t[0] !== 'n') return false;
    const lex = D.lexicon[w], e = entry(D, w);
    const gloss = lex ? lex[1] : e && e[2] ? e[2][0][1] : '';
    return PERSON.test(gloss.split(';')[0]);
  }

  /* ---- which reading, from the neighbours ----
     A character with several readings standing alone as a word (了 le or liǎo,
     着 zhe or zháo, 空 kōng or kòng): the dictionary shows how it is read beside
     other characters inside its words. 受不了, 免不了, 大不了: after 不, 了 is liǎo.
     睡着, 睡不着, 用不着: 着 is zháo. 有空, 没空: 空 is kòng. Counting, over every
     dictionary word, which reading each such character has next to each
     neighbour (weighted by the word's log frequency) gives evidence for text no
     dictionary lists: 走不了 is no word, but 了 after 不 still reads liǎo.
     "Starts a word" (^) and "ends a word" ($) count as neighbours too. */
  const NB = {
    EDGE: 0.3,        // ^ / $ evidence, against a real neighbour's 1
    OTHER_WORD: 0.6,  // a neighbour that belongs to a longer word of its own
    SATURATE: 4,      // a side with this much evidence has half its full say
    MIN: 1,           // real-neighbour evidence needed to decide (^ / $ alone never do) ...
    SHARE: 0.6,       // ... and this share of the vote for one reading. Tuned by test/polyphones.js --tune
  };

  function polyReadings(D, c) {
    if (!D.poly) D.poly = new Map();
    if (!D.poly.has(c)) {
      const rs = readingsOf(D, c).filter(r => r[1].length);
      D.poly.set(c, rs.length > 1 ? rs : null);
    }
    return D.poly.get(c);
  }

  /* the reading of a character that its syllable in some word stands for, if clear */
  function readingFor(rs, syl) {
    const exact = rs.find(r => r[0].toLowerCase() === syl.toLowerCase());
    if (exact) return exact[0];
    const loose = rs.filter(r => toneless(r[0]) === toneless(syl));
    return loose.length === 1 ? loose[0][0] : null;     // 好 hao in 好好: hǎo or hào? leave it
  }

  /* what one dictionary word says: [character + neighbour, side, reading, weight] */
  function wordEvidence(D, w, e) {
    const out = [];
    if (!e || !e[2]) return out;
    const cs = [...w];
    if (cs.length < 2) return out;
    const sy = syllables(e[2][0][0], cs.length);
    const weight = Math.log2(2 + e[0]);
    cs.forEach((c, i) => {
      const rs = polyReadings(D, c);
      const r = rs && readingFor(rs, sy[i]);
      if (!r) return;
      out.push([c + (cs[i - 1] || '^'), 'left', r, weight], [c + (cs[i + 1] || '$'), 'right', r, weight]);
    });
    return out;
  }

  function neighbourModel(D) {
    if (D.nb) return D.nb;
    const nb = { left: new Map(), right: new Map() };
    for (const w in D.lex) {
      for (const [key, side, r, weight] of wordEvidence(D, w, D.lex[w])) {
        let o = nb[side].get(key);
        if (!o) nb[side].set(key, o = {});
        o[r] = (o[r] || 0) + weight;
      }
    }
    return (D.nb = nb);
  }

  /* the reading c's neighbours point to: {reading, share, weight}, or null. Each side
     votes with its own share of readings, its say growing with its evidence (so the
     many words ending in 着 zhe don't drown the few with 不着 zháo); weight is the
     evidence from real neighbours, not word edges. lw / rw scale each side;
     `without` leaves one word's own evidence out (for testing) */
  function neighbourReading(D, c, left, right, lw = 1, rw = 1, without = null) {
    if (!polyReadings(D, c)) return null;
    const nb = neighbourModel(D), score = {};
    const minus = without ? wordEvidence(D, without, entry(D, without)) : [];
    let total = 0, real = 0;
    const side = (name, key, k, edge) => {
      const o = nb[name].get(key);
      if (!o) return;
      const d = {};
      let sum = 0;
      for (const r in o) {
        let v = o[r];
        for (const m of minus) if (m[0] === key && m[1] === name && m[2] === r) v -= m[3];
        if (v > 0) { d[r] = v; sum += v; }
      }
      if (!sum) return;
      const say = k * sum / (sum + NB.SATURATE);
      for (const r in d) score[r] = (score[r] || 0) + say * d[r] / sum;
      total += say;
      if (!edge) real += sum;
    };
    side('left', c + left, left === '^' ? NB.EDGE * lw : lw, left === '^');
    side('right', c + right, right === '$' ? NB.EDGE * rw : rw, right === '$');
    if (!total) return null;
    const best = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
    return { reading: best, share: score[best] / total, weight: real };
  }
  const decides = r => !!r && r.weight >= NB.MIN && r.share >= NB.SHARE;

  /* jieba's part-of-speech tag, or failing that, a meaning that starts "to …" */
  function looksVerb(D, w) {
    if (!w) return false;
    const t = tagOf(D, w);
    if (t) return t[0] === 'v';
    const e = entry(D, w);
    if (e && e[2]) return /^to /.test(e[2][0][1]);
    const rs = readingsOf(D, w);
    return !!(rs[0] && rs[0][1][0] && /^to /.test(rs[0][1][0]));
  }

  /* One rule per character that means different things in different places.
     Each gets the context and returns [pinyin, meaning] or [pinyin, meaning, alt]
     (alt: another sense worth showing), or nothing to fall back to the dictionary.
     Meanings are written for a learner, in the stories' style. */
  const SINGLE = {
    '了': x => {
      // V不了 / V得了: "can't / can manage to" (走不了多远, 吃得了吗). Not 他得了第一名,
      // where 得 is the verb "to get" and 了 marks it done.
      if (x.prev === '不' || x.prev === '得' && x.verb(x.prev2)) return ['liǎo', '(can / can\'t manage it)'];
      if (x.end && x.before.includes('太')) return ['le', '(太…了: too …!)'];
      if (x.end && x.before.some(w => w === '不' || w === '没' || w === '没有' || w === '再')) return ['le', '(a new situation: no longer)'];
      if (x.end && !x.verb(x.prev)) return ['le', '(a new situation: now)'];
      return ['le', '(the action is done)', [['le', '(a new situation: now)']]];
    },
    '的': x => {
      if (x.end && x.before.includes('是')) return ['de', '(是…的: stresses who / when / how)'];
      if (x.end) return ['de', '(…的: the one / the thing that …)'];
      // a person's thing: 我的, 奶奶的, 朋友的 (a place or thing before 的 describes)
      if (PRONOUN.has(x.prev) || x.person(x.prev)) return ['de', '\'s; of (belonging to)'];
      return ['de', '(links the description before it to the noun)'];
    },
    '地': x => (x.next && x.verb(x.next) && x.prev && !PRONOUN.has(x.prev))
      ? ['de', '(links a description to the verb: …ly)'] : ['dì', 'ground; floor; land'],
    '得': x => {
      // after a verb or adjective it links to how (跑得快, 大得让人吃惊, 高兴得跳起来)
      const after = x.prev && (x.verb(x.prev) || x.tag(x.prev)[0] === 'a'
        || ([...x.prev].length === 1 && !PRONOUN.has(x.prev) && !'就还也都总可又才'.includes(x.prev)));
      if (after) return ['de', '(links a verb to how, or how much)'];
      // otherwise it is a verb: dé "to get" when something is got (得了第一名, 得奖),
      // děi "must" when a verb soon follows (我明天得早点起床, 我们得走了)
      if (x.next === '了') return ['dé', 'to get; to obtain'];
      if (x.verb(x.next) || x.verb(x.next2)) return ['děi', 'to have to; must'];
      return ['dé', 'to get; to obtain'];
    },
    '着': x => {
      // V不着 / V得着 "can't / can manage to" (睡不着, 找不着, 用不着), and the words
      // the dictionary reads zháo (睡着了: the neighbours say so)
      const heard = x.heard();
      if ((x.prev === '不' || x.prev === '得') && x.verb(x.prev2)
          || (x.prev === '睡' || x.prev === '找' || x.prev === '猜') && (x.end || x.next === '了')
          || decides(heard) && heard.reading === 'zháo')
        return ['zháo', '(succeed in: 睡着 = fall asleep; 找不着 = can\'t find)'];
      return ['zhe', '(ongoing: …ing / is …ed)'];
    },
    '过': x => x.verb(x.prev) ? ['guo', '(have …ed before)'] : ['guò', 'to pass; to cross'],
    '把': x => isCounter(x.prev) ? ['bǎ', '(measure word for things with handles)'] : ['bǎ', '(把 moves the object before the verb)'],
    '被': x => x.verb(x.next) ? ['bèi', '(passive: to be …ed)'] : ['bèi', '(passive: by)'],
    '吧': x => x.nextText === '？' || x.nextText === '?'
      ? ['ba', '(…, right? checking a guess)'] : ['ba', '(suggestion: let\'s …)'],
    '吗': () => ['ma', '(turns it into a yes/no question)'],
    '呢': x => x.before.length <= 2 ? ['ne', '(what about …?)'] : ['ne', '(softens a question; is still …)'],
    '啊': () => ['a', '(adds feeling: ah; oh)'],
    '呀': () => ['ya', '(adds feeling: ah; oh)'],
    '嘛': () => ['ma', '(it\'s obvious: …, you know)'],
    '还': x => {
      const heard = x.heard();
      // hái ("still, also") always leads into something, so a clause ending in 还 gives
      // back (还没还, 要按时还); so does 还 after 不 / 没, or where the neighbours say so
      if (x.next === '给' || x.end || x.prev === '不' || x.prev === '没'
          || decides(heard) && heard.reading === 'huán'
          || /^(钱|书|债|账|东西)$/.test(x.next || '')
          || PRONOUN.has(x.next) && x.next2 && !x.verb(x.next2) && !/^(还|也|都|就|不|没|在)/.test(x.next2))
        return ['huán', 'to give back'];
      if (/^(没|没有|在|是)$/.test(x.next || '')) return ['hái', 'still', [['hái', 'also']]];
      return ['hái', 'also; still', [['huán', 'to give back']]];
    },
    '只': x => isCounter(x.prev) ? ['zhī', '(measure word for animals)'] : ['zhǐ', 'only'],
    '长': x => /^(大|高|出|成|得)$/.test(x.next || '')
      ? ['zhǎng', x.next === '得' ? 'to grow; to look (长得像 = looks like)' : 'to grow'] : ['cháng', 'long'],
    '上': x => {
      if (/^(个|次|周|星期|月|半年|回)$/.test(x.next || '')) return ['shàng', 'last (上个月 = last month)'];
      if (/^(大学|中学|小学|学|班|课|网)$/.test(x.next || '')) return ['shàng', 'to attend; to go to (school, work)'];
      if (x.prev && !x.verb(x.prev) && !isCounter(x.prev) && !PRONOUN.has(x.prev)) return ['shang', 'on; in'];
      if (x.verb(x.prev)) return ['shang', '(after a verb) up; on'];
      return ['shàng', 'to go up; to get on'];
    },
    '下': x => {
      if (/^(个|次|周|星期|月|半年|回)$/.test(x.next || '')) return ['xià', 'next (下个月 = next month)'];
      if (/^(雨|雪)$/.test(x.next || '')) return ['xià', 'to fall (of rain, snow)'];
      if (x.prev && !x.verb(x.prev) && !isCounter(x.prev) && !PRONOUN.has(x.prev)) return ['xià', 'under; below'];
      if (x.verb(x.prev)) return ['xià', '(after a verb) down'];
      return ['xià', 'down; to go down'];
    },
    '里': x => x.prev ? ['li', 'in; inside'] : ['lǐ', 'inside'],
    '在': x => x.verb(x.next) && !/^(家|这|那|哪)/.test(x.next) ? ['zài', '(in the middle of) -ing'] : ['zài', 'at; in; on'],
    '会': x => x.prev === '开' || isCounter(x.prev) ? ['huì', 'meeting'] : ['huì', 'can; will'],
    '要': x => {
      if (x.next && COUNTER.includes([...x.next][0])) return ['yào', 'to take (time); to need'];
      return x.verb(x.next) ? ['yào', 'to want to; to be going to'] : ['yào', 'to want; to need'];
    },
    '给': x => {
      if (x.verb(x.prev)) return ['gěi', 'to (someone)'];
      if (x.next && x.next2 && x.verb(x.next2)) return ['gěi', 'for; to (someone)'];
      return ['gěi', 'to give'];
    },
    '对': x => (x.end || /^(不|很|都|也|就)$/.test(x.prev || '')) ? ['duì', 'right; correct'] : ['duì', 'to; towards'],
    '和': x => x.next === '面' ? ['huó', 'to knead (dough)'] : ['hé', 'and; with'],
    '跟': x => x.verb(x.prev) ? ['gēn', 'to follow'] : ['gēn', 'with; and'],
    '没': x => x.verb(x.next) ? ['méi', 'not (did not)'] : ['méi', 'to not have; there is no'],
    '个': () => ['gè', '(general measure word)'],
    '一': () => ['yī', 'one; a'],
    '点': x => isNumeral(x.prev || '') && x.prev !== '一' ? ['diǎn', 'o\'clock'] : ['diǎn', 'a little; point'],
    '多': x => {
      if (isNumeral(x.prev || '')) return ['duō', 'more than (二十多 = twenty-odd)'];
      if (x.next && /^(大|远|久|长|高|少)$/.test(x.next)) return ['duō', 'how (多远 = how far)'];
      return ['duō', 'many; much; more'];
    },
    '家': x => isCounter(x.prev) ? ['jiā', '(measure word for shops, companies)'] : ['jiā', 'home; family'],
    '天': x => isCounter(x.prev) ? ['tiān', 'day'] : ['tiān', 'day; sky'],
    '去': x => x.verb(x.prev) ? ['qù', '(after a verb) away; there'] : ['qù', 'to go'],
    '来': x => x.verb(x.prev) ? ['lái', '(after a verb) here; toward me'] : ['lái', 'to come'],
    '到': x => x.verb(x.prev) ? ['dào', '(after a verb) to; reaching'] : ['dào', 'to arrive; to; until'],
    '好': x => {
      // 很好学 "eager to learn", 非常好客 "hospitable": hào, fond of, after a degree word
      if (/^(学|客|动|胜|奇)$/.test(x.next || '') && DEGREE.test(x.prev || '')) return ['hào', 'to be fond of; keen on'];
      if (x.verb(x.prev)) return ['hǎo', '(after a verb) done; properly'];
      if (!x.prev && x.end) return ['hǎo', 'OK; all right'];
      return ['hǎo', 'good; well'];
    },
    '打': x => {
      if (/^(电话|手机)$/.test(x.next || '')) return ['dǎ', 'to make (a phone call)'];
      if (/^(车|的|出租车)$/.test(x.next || '')) return ['dǎ', 'to take (a taxi)'];
      if (/球$/.test(x.next || '')) return ['dǎ', 'to play (a ball game)'];
      return ['dǎ', 'to hit; to strike'];
    },
    '开': x => {
      if (VEHICLE.test(x.next || '')) return ['kāi', 'to drive'];
      if (x.verb(x.prev)) return ['kāi', '(after a verb) open; away'];
      return ['kāi', 'to open'];
    },
    '坐': x => VEHICLE.test(x.next || '') ? ['zuò', 'to take; to ride (a bus, train …)'] : ['zuò', 'to sit'],
    '叫': x => x.next && x.next2 && PRONOUN.has(x.next) && x.verb(x.next2)
      ? ['jiào', 'to tell (someone to do something)'] : ['jiào', 'to be called; to call'],
    '想': x => x.verb(x.next) ? ['xiǎng', 'to want to'] : ['xiǎng', 'to think; to miss'],
    '行': x => x.end && (!x.prev || x.prev === '不' || x.prev === '也') ? ['xíng', 'OK; all right'] : undefined,
    '种': x => isCounter(x.prev) ? ['zhǒng', 'kind; type'] : ['zhòng', 'to plant; to grow'],
    '数': x => isCounter(x.prev) ? ['shù', 'number'] : ['shǔ', 'to count'],
    '分': x => isNumeral(x.prev || '') ? ['fēn', 'minute; cent; point'] : undefined,
    '干': x => x.end || /^(什么|活|吗|嘛)$/.test(x.next || '') ? ['gàn', 'to do'] : undefined,
    '背': x => {
      if (/^(着|起|上|包|书包|背包|孩子)$/.test(x.next || '') || /包$/.test(x.next || ''))
        return ['bēi', 'to carry on one\'s back'];
      if (x.prev === '的' || x.prev === '后') return ['bèi', 'back (of the body)'];
      return ['bèi', 'to learn by heart; back', [['bēi', 'to carry on one\'s back']]];
    },
    // wéi after a verb (选为 "chosen as", 改为, 分为: jieba's tags miss some of these
    // verbs) and in 以 … 为 "to take … as"; otherwise wèi "for" (是为了, 是为你)
    '为': x => (x.verb(x.prev) && x.prev !== '是') || WEI_AFTER.test(x.prev || '') || x.before.slice(-4).includes('以')
      ? ['wéi', 'as; to be'] : ['wèi', 'for; because of'],
    // 考中, 猜中, 射中: after a one-character verb it means hitting the mark
    '中': x => x.prev && [...x.prev].length === 1 && x.verb(x.prev)
      ? ['zhòng', '(after a verb) to hit; to get it (猜中 = guess right)']
      : x.prev ? ['zhōng', 'in; among; during'] : undefined,
    // 重 before a verb does it again (重写, 重做); otherwise heavy
    '重': x => x.verb(x.next) ? ['chóng', 'again; anew'] : ['zhòng', 'heavy; serious'],
    // 觉 ending a clause is a sleep (睡一觉, 睡个好觉); jué "to feel" goes on to something
    '觉': x => x.end || isCounter(x.prev) || x.prev === '个' ? ['jiào', 'a sleep; a nap'] : ['jué', 'to feel; to find that'],
    '教': () => ['jiāo', 'to teach'],
    '倒': x => {
      if (x.verb(x.prev)) return ['dǎo', 'to fall; to topple (吹倒 = blow over)'];
      if (x.next && COUNTER.includes([...x.next][0]) || /^(水|茶|酒|咖啡|垃圾)$/.test(x.next || ''))
        return ['dào', 'to pour'];
      if (x.next && (x.verb(x.next) || x.tag(x.next)[0] === 'a')) return ['dào', 'but; actually (not what you\'d expect)'];
      return ['dǎo', 'to fall; to topple'];
    },
    '转': x => /^(了|着|过|圈|一圈)$/.test(x.next || '') || x.before.some(w => /^(绕|围|绕着|围着)$/.test(w))
      ? ['zhuàn', 'to turn round; to go around'] : ['zhuǎn', 'to turn; to change'],
    '看': x => [x.next, x.next2].some(w => /^(孩子|门|家|病人|小孩|店)$/.test(w || ''))
      ? ['kān', 'to look after; to mind'] : ['kàn', 'to look (at); to see'],
    '量': x => x.next && (x.next === '一下' || x.verb(x.prev) === false && !x.end && (PRONOUN.has(x.prev) || x.prev === '请'))
      ? ['liáng', 'to measure'] : ['liàng', 'amount; capacity'],
    // 待 "to stay" (待了一天, 待在家里); dài "to treat; to wait"
    '待': x => x.end || /^(了|着|在|过|一)$/.test(x.next || '') ? ['dāi', 'to stay'] : ['dài', 'to treat; to wait for'],
    '脏': () => ['zāng', 'dirty'],
    '薄': () => ['báo', 'thin'],
    '次': () => ['cì', 'time(s); occurrence'],
    '年': () => ['nián', 'year'],
    '是': () => ['shì', 'to be (is, am, are)'],
    '有': () => ['yǒu', 'to have; there is / there are'],
    '就': () => ['jiù', 'then; right away'],
    '才': () => ['cái', 'only then; just'],
    '都': () => ['dōu', 'all; both'],
    '也': () => ['yě', 'also; too'],
    '又': () => ['yòu', 'again; also'],
    '再': () => ['zài', 'again; then'],
    '比': () => ['bǐ', 'than; compared with'],
    '从': () => ['cóng', 'from'],
    '很': () => ['hěn', 'very'],
    '不': () => ['bù', 'not; no'],
    '这': () => ['zhè', 'this'],
    '那': x => x.end || !x.next ? ['nà', 'then; in that case'] : ['nà', 'that'],
    '每': () => ['měi', 'every; each'],
    '两': () => ['liǎng', 'two'],
    '却': () => ['què', 'but; yet'],
    '能': () => ['néng', 'can; to be able to'],
    '我': () => ['wǒ', 'I; me'],
    '你': () => ['nǐ', 'you'],
    '您': () => ['nín', 'you (polite)'],
    '他': () => ['tā', 'he; him'],
    '她': () => ['tā', 'she; her'],
    '它': () => ['tā', 'it'],
    '太': () => ['tài', 'too (much); very'],
    '最': () => ['zuì', 'most; -est'],
    '刚': () => ['gāng', 'just (a moment ago)'],
    '让': () => ['ràng', 'to let; to make (someone do)'],
    '带': x => isCounter(x.prev) ? undefined : ['dài', 'to bring; to take along'],
    '快': x => /^(要|到)$/.test(x.next || '') ? ['kuài', 'soon; about to'] : ['kuài', 'fast; quick'],
    '老': () => ['lǎo', 'old'],
    '与': () => ['yǔ', 'and; with'],
    '块': x => isNumeral(x.prev || '') ? ['kuài', '(measure word: yuan, or a piece of)'] : undefined,
    // erhua: 儿 after a word adds an -r sound (这儿, 一会儿, 玩儿)
    '儿': x => x.prev ? ['r', '(-r ending on the word before)'] : ['ér', 'child; son'],
  };

  /* the same for words of two or more characters whose sense turns on the sentence */
  const MULTI = {
    '没有': x => x.prev === '还' ? ['méi yǒu', 'not yet'] : x.verb(x.next) ? ['méi yǒu', 'did not; have not'] : ['méi yǒu', 'there is no; not to have'],
    '一边': x => x.verb(x.next) ? ['yī biān', '(一边…一边: while)'] : undefined,
    '什么': x => x.before.some(w => /^(不|没|没有|都|也)$/.test(w)) || /^(都|也)$/.test(x.next || '')
      ? ['shén me', 'anything; whatever'] : undefined,
  };

  /* Unstressed endings, as the stories write them: place words (家里 jiā li, 前面
     qián mian, 南边 nán bian, 网上 wǎng shang) and a direction after a verb
     (回来 huí lai; 站 起来 zhàn qi lai). CC-CEDICT often gives these full tones. */
  const DIRECTION = '前后外里上下左右东南西北';
  function unstress(w, sy, def, x) {
    const cs = [...w];
    if (cs.length !== 2) return sy;
    const [a, b] = cs, out = sy.slice();
    if (b === '里' && !/mile|kilomet|\bli\b/i.test(def)) out[1] = 'li';
    else if (b === '面' && DIRECTION.includes(a)) out[1] = 'mian';
    else if (b === '边' && (DIRECTION.includes(a) || '这那哪'.includes(a))) out[1] = 'bian';
    else if (b === '上' && !/^to /.test(def) && !'马以之向往而至'.includes(a)) out[1] = 'shang';
    else if ((b === '来' || b === '去') && '出进回上下过起开'.includes(a)) {
      if (w === '过去' && !x.verb(x.prev)) return sy;       // guòqù "the past"
      out[1] = neutral(out[1]);
      if (x.verb(x.prev)) out[0] = neutral(out[0]);
    }
    return out;
  }

  /* ---- the reading and meaning of one word ---- */

  function glossWord(D, w, x) {
    const cs = [...w];
    const han = cs.filter(isHan);
    if (han.length === 1) {
      const c = han[0];
      const cls = isCounter(x.prev) && !isNumeral(c) ? classifierSense(D, c) : null;
      const rule = SINGLE[c] || SINGLE[simp(D, c)];
      const hit = rule && rule(x);
      if (hit) return { pin: hit[0], gloss: hit[1], alt: hit[2] || null, parts: [[hit[0], hit[1]]] };
      if (cls) {
        const what = cls[1].replace(/^\(?classifier (used )?(for|of)\s*/i, '').replace(/[,;].*$/, '').replace(/\)$/, '');
        const g = what ? '(measure word for ' + what + ')' : '(measure word)';
        return { pin: cls[0], gloss: g, alt: null, parts: [[cls[0], g]] };
      }
      const lex = D.lexicon[c] || D.lexicon[simp(D, c)];
      if (lex) return { pin: lex[0], gloss: lex[1], alt: null, parts: [[lex[0], lex[1]]] };
      const rs = readingsOf(D, c);
      let row = rs[0];
      // the neighbours, when they clearly point to one reading, choose it
      const heard = x.heard && x.heard();
      const chosen = decides(heard) && rs.find(r => r[0] === heard.reading);
      if (chosen) row = chosen;
      // jieba's tag says how the character is used on its own. A verb wants a
      // "to …" sense, a noun or adjective one that is not (累: lèi "tired", not
      // lěi "to accumulate"); when the first reading opens with the wrong kind,
      // take the reading that opens with the right one (unless the neighbours chose),
      // then its fitting senses first
      const t = tagOf(D, c)[0];
      if (row && (t === 'v' || t === 'a' || t === 'n')) {
        const fits = m => /^to /.test(m) === (t === 'v');
        if (!chosen && row[1][0] && !fits(row[1][0])) row = rs.find(r => r[1][0] && fits(r[1][0])) || row;
        row = [row[0], row[1].filter(fits).concat(row[1].filter(m => !fits(m)))];
      }
      const pin = row ? row[0] : ((D.HZ.index[c] || [])[2] || '');
      const e = D.HZ.index[c] || D.HZ.index[simp(D, c)];
      const g = (row && joinMeanings(row[1])) || (e ? shortGloss(e[3]) : '');
      const alt = rs.filter(r => r[0] !== pin && r[1].length).slice(0, 1).map(r => [r[0], joinMeanings(r[1])]);
      return { pin, gloss: g, alt: alt.length ? alt : null, parts: [[pin, g]] };
    }

    const withParts = (pin, gloss) =>
      ({ pin, gloss, alt: null, parts: han.map((c, i) => charInWord(D, c, syllables(pin, han.length)[i], w)) });

    const hit = MULTI[w] && MULTI[w](x);
    if (hit) return withParts(hit[0], hit[1]);
    const sw = [...w].map(c => simp(D, c)).join('');
    const lex = D.lexicon[w] || D.lexicon[sw];
    if (lex) return withParts(lex[0], lex[1]);

    const e = entry(D, w);
    if (e && e[2]) {
      const [[dictPin, def], ...others] = e[2];
      const base = syllables(dictPin, han.length), sy = unstress(w, base, def, x);
      // keep the dictionary's own spelling (zhèr, Zhōng guó) unless a syllable changed
      const out = withParts(sy.some((s, i) => s !== base[i]) ? sy.join(' ') : dictPin, joinMeanings([def]));
      // the next everyday reading, if any (东西 dōng xī "east and west")
      const alt = others.filter(r => r[0][0] === r[0][0].toLowerCase()).slice(0, 1).map(r => [r[0], joinMeanings([r[1]])]);
      if (alt.length) out.alt = alt;
      return out;
    }
    if (isNumeral(w)) return withParts(han.map(c => (readingsOf(D, c)[0] || [''])[0]).join(' '), numberValue(w));
    if (han.length === 2 && han[0] === han[1]) {
      // a doubled character: 看看 "have a look", 厚厚 "thick"; a doubled noun is
      // more often a pet name (米米, 花花) than anything else
      const one = glossWord(D, han[0], x);
      const verb = /^to /.test(one.gloss);
      return withParts(one.pin + ' ' + neutral(one.pin), one.gloss + (verb ? ' (a little, briefly)' : ' (doubled; may be a name)'));
    }
    const parts = han.map(c => charInWord(D, c, (readingsOf(D, c)[0] || [''])[0], w));
    return { pin: parts.map(p => p[0]).join(' '), gloss: parts.map(p => p[1]).join(' + '), alt: null, parts };
  }

  /* ------------------------------------------------------------- dialogue */

  const END = new Set(['。', '！', '？', '…', '!', '?']);

  /* Which tokens start a new line, so each speaker's turn gets its own line.
     A port of dialogue_lines() in build/build_stories.py. */
  function dialogueBreaks(toks) {
    const t = toks.map(k => typeof k === 'string' ? k : k.s);
    const sents = [];
    let cur = [], depth = 0;
    t.forEach((x, i) => {
      cur.push(i);
      if (x === '“') depth++;
      else if (x === '”') {
        depth = Math.max(0, depth - 1);
        if (depth === 0 && i && END.has(t[i - 1])) { sents.push(cur); cur = []; }
      } else if (END.has(x) && depth === 0 && !(t[i + 1] && END.has(t[i + 1]))) { sents.push(cur); cur = []; }
    });
    if (cur.length) sents.push(cur);

    const isSpeech = sent => sent.some((i, n) => {
      if (t[i] !== '“') return false;
      const prev = i ? t[i - 1] : '';
      const close = sent.slice(n + 1).find(j => t[j] === '”');
      const last = close ? t[close - 1] : '';
      return n === 0 || prev === '：' || prev === ':' || (prev === '，' && (END.has(last) || last === '，'));
    });

    const starts = new Set();
    let prevSpeech = null, prevQuoteFirst = false;
    for (const sent of sents) {
      const speech = isSpeech(sent), first = t[sent[0]];
      if (prevSpeech === null) { /* first sentence */ }
      else if (speech) {
        const q = sent.findIndex(i => t[i] === '“');
        const lead = sent.slice(0, Math.max(q, 0)).map(i => t[i]);
        const sameSpeaker = prevSpeech && prevQuoteFirst && first !== '“'
          && lead.length > 0 && lead.length <= 6 && lead[lead.length - 1] === '，';
        if (!sameSpeaker) starts.add(sent[0]);
      } else if (prevSpeech) starts.add(sent[0]);
      prevSpeech = speech; prevQuoteFirst = first === '“';
    }
    return starts;
  }

  /* ------------------------------------------------------------ the story */

  function textToStory(text, HZ) {
    const D = prepare(HZ);
    const paras = segment(D, text);
    const g = {}, seg = [], v = [], senses = {};
    let n = 0;

    for (const toks of paras) {
      const breaks = dialogueBreaks(toks);
      const row = [];
      const words = toks.map(k => typeof k === 'string' ? k : null);
      toks.forEach((tk, i) => {
        if (breaks.has(i)) row.push({ br: 1 });
        if (typeof tk !== 'string') {
          const last = row[row.length - 1];
          if (last && typeof last === 'object' && 's' in last) last.s += tk.s;   // keep runs of punctuation together
          else row.push({ s: tk.s });
          return;
        }
        // the clause around this word: words since the last punctuation mark
        let a = i;
        while (a > 0 && words[a - 1]) a--;
        const nextTok = toks[i + 1];
        const prev = words[i - 1] || null, next = words[i + 1] || null;
        let heard;
        const x = {
          prev, next, next2: next && words[i + 2] || null, prev2: prev && words[i - 2] || null,
          nextText: nextTok && typeof nextTok === 'object' ? nextTok.s : '',
          end: !next, before: words.slice(a, i),
          verb: w => looksVerb(D, w), person: w => isPerson(D, w), tag: w => tagOf(D, w),
          // what the neighbouring characters say about this one's reading (single characters)
          heard: () => heard !== undefined ? heard : (heard = neighbourReading(D, simp(D, tk),
            prev ? simp(D, [...prev].pop()) : '^', next ? simp(D, [...next][0]) : '$',
            prev && [...prev].length > 1 ? NB.OTHER_WORD : 1, next && [...next].length > 1 ? NB.OTHER_WORD : 1)),
        };
        const w = tk, han = [...w].filter(isHan);
        n += han.length;
        const r = glossWord(D, w, x);

        // one key per distinct sense, like 还@huan in the story sources
        let key = w;
        for (let k = 2; g[key] && (g[key][1] !== r.pin || g[key][2] !== r.gloss); k++) key = w + '@' + k;
        if (!g[key]) {
          const extra = {};
          if (r.alt) extra.alt = r.alt;
          const s = [...w].map(c => simp(D, c)).join('');
          if (s !== w) extra.s = s;
          g[key] = Object.keys(extra).length ? [w, r.pin, r.gloss, r.parts, extra] : [w, r.pin, r.gloss, r.parts];
          if (han.length > 1 && !v.some(e => e[0] === w)) v.push([w, r.pin, r.gloss]);
        }
        han.forEach((c, j) => {
          const slot = senses[c] || (senses[c] = { alone: [], inside: [] });
          const bucket = han.length === 1 ? slot.alone : slot.inside;
          const p = r.parts[j] || ['', ''];
          if (!bucket.some(b => b[0] === p[0] && b[1] === p[1])) bucket.push(p);
        });
        row.push(key);
      });
      seg.push(row);
    }

    const c = Object.keys(senses).map(ch => {
      const s = senses[ch].alone.length ? senses[ch].alone : senses[ch].inside;
      const pins = [...new Set(s.map(x => x[0]))];
      const glosses = [];
      s.forEach(x => x[1].split('; ').forEach(part => { if (part && !glosses.includes(part)) glosses.push(part); }));
      return [ch, pins.join(' / '), glosses.join('; ')];
    });
    return { id: 'text', l: 0, tag: '', zh: '', en: '', n, g, seg, v, c };
  }

  return {
    textToStory,
    segment: (text, HZ) => segment(prepare(HZ), text),
    logProb: (text, HZ) => logProb(prepare(HZ), text),
    // for tests: what a character's neighbours say about its reading
    neighbours: (HZ, c, left, right, without) => neighbourReading(prepare(HZ), c, left, right, 1, 1, without),
    neighbourParams: NB,
    params: P,
  };
});
