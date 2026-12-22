/* pattern.js — patterns: phrases with a gap to fill (我本来想…，可是…), one of the two kinds of
 * phrase (phrases.js draws their pages and keeps them; site/data/phrases.js has them).
 *
 * A lesson on one has three steps:
 *   Meet it   the pattern, two sentences with it, when to use it, what each part means
 *   Swap it   an English sentence, and words to choose for the gaps
 *   Say it    an English sentence, typed in Chinese
 * What you miss in a step comes round once more at its end. It is learned once you have typed a
 * sentence with it right; "I know this one" goes straight to typing one.
 *
 * A pattern is {id: 'pat:KEY', key, level, name, en, use, words: [[zh, en]], pat: ['我本来想',
 * ['your plan'], …], s: [{f: what fills each gap, ex, own, ok}]}: see build/phrases/build.js. */

const pnHref = u => `#/phrases/${u.cat}/${encodeURIComponent(u.key)}`;
/* it in a few characters: 我本来想…，可是… */
const pnText = u => u.pat.map(t => (Array.isArray(t) ? '…' : t)).join('').replace(/[。！]$/, '').replace(/……/g, '…');
/* as chips, for a card: its own words, and its gaps */
const pnChips = u => u.pat.map(t => (Array.isArray(t) ? `<span class="pn-gap">${esc(t[0])}</span>` : t.replace(/[，。？！]/g, ' ').trim())).filter(Boolean)
  .map(t => (t[0] === '<' ? t : `<span class="han">${zhOne(t)}</span>`));
const pnBand = u => `<div class="hero-chips pn-chips">${pnChips(u).map(c => `<span class="hero-chip">${c}</span>`).join('')}</div>`;
/* in a line, with its gaps as boxes */
const pnLine = u => u.pat.map(t => (Array.isArray(t) ? `<span class="pn-box" lang="en">${esc(t[0])}</span>` : zhOne(t))).join('');

/* a sentence with it, the pattern's own words picked out */
function pnEx(x) {
  const ps = x.ex[1].split('|');
  return `<div class="ex-zh">${x.ex[0].split('|').map((w, i) => ([...w].some(isHan)
    ? `<span class="ex-w${x.own[i] === '1' ? ' pn-own' : ''}"><ruby>${zh(w)}<rt>${esc(ps[i] || '')}</rt></ruby></span>`
    : `<span class="ex-p"><ruby>${zh(w)}<rt aria-hidden="true">&nbsp;</rt></ruby></span>`)).join('')}</div><p class="ex-en">${esc(x.ex[2])}</p>`;
}

/* a pattern on its topic's page: the pattern, and a sentence with what fills its gaps picked out.
   The tile opens the lesson; the button says the sentence */
function pnTile(u, next) {
  const on = phLearned(u), x = u.s[0];
  const eg = x.ex[0].split('|').map((w, i) => (x.own[i] === '0' && [...w].some(isHan) ? `<b class="pn-own">${zhOne(w)}</b>` : zhOne(w))).join('');
  return `<article class="pt-tile pn-tile${on ? ' learned' : next ? ' next' : ''}">
    <div class="pt-row"><a class="pn-open" href="${pnHref(u)}">${esc(u.name)}</a>${on ? '<span class="pt-tag done">Learned</span>' : next ? '<span class="pt-tag">Next</span>' : ''}</div>
    <p class="pn-line han">${pnLine(u)}</p>
    <div class="pn-eg"><div><p class="han">${eg}</p><small>${esc(x.ex[2])}</small></div>${phSayBtn(phZh(x.ex))}</div></article>`;
}

/* the next pattern to learn, in a topic or any: ones you can read come first, then the easier,
   then those of the topics you have fewest of. null with none left */
function pnNext(cat) {
  const known = Learn.knownChars(Store.load()), can = s => grHan(s).every(c => known.has(c));
  const all = phUnits().filter(u => u.pat), have = {};
  all.forEach(u => { have[u.cat] = (have[u.cat] || 0) + (phLearned(u) ? 1 : 0); });
  const hard = u => (u.s.filter(x => can(phZh(x.ex))).length >= 3 ? 0 : 1);
  return all.filter(u => (!cat || u.cat === cat) && !phLearned(u)).map(u => [u, hard(u)])
    .sort((a, b) => a[1] - b[1] || a[0].level - b[0].level || have[a[0].cat] - have[b[0].cat]).map(x => x[0])[0] || null;
}
/* was the last phrase learned a pattern? (the daily practice takes turns) */
function pnLast() {
  const last = Object.entries(phStore()).filter(([, v]) => v && v.learned).sort((a, b) => b[1].learned - a[1].learned)[0];
  return !!last && last[0].startsWith('pat:');
}
/* one of its sentences to ask, one you can read if there is one */
function pnPick(u, from = u.s) {
  const known = Learn.knownChars(Store.load()), l = shuffle(from.slice());
  return l.find(x => grHan(phZh(x.ex)).every(c => known.has(c))) || l[0];
}

/* ---- a typed answer ---- */

/* is it one of these, [words, pinyin]? In characters, or pinyin with or without tones; with or
   without the 我 it starts with, and with or without 儿 */
function pnTyped(ok, typed) {
  const han = grHan(typed).join('');
  const bare = s => s.replace(/^我/, '').replace(/([点这那哪会画])儿/g, '$1');
  if (han) return ok.some(([w]) => { const s = grHan(w).join(''); return bare(s) === bare(han) || bare(toTrad(s)) === han.replace(/^我/, '').replace(/([點這那哪會畫])兒/g, '$1') || toTrad(s) === han; });
  const letters = s => Learn.parsePinyin(s).letters, mine = letters(typed);
  const forms = py => {
    const t = py.split('|').join(' ').replace(/\s+/g, ' ').trim(), short = t.replace(/(diǎn|zhè|nà|nǎ) ?r\b/g, '$1');
    return [t, short, t.replace(/(diǎn|zhè|nà|nǎ) ?r\b/g, '$1 er')].flatMap(s => [s, s.replace(/^wǒ /, '')]).map(letters);
  };
  return !!mine && ok.some(([, py]) => forms(py).includes(mine));
}
/* why an answer with a pattern is wrong: which of its parts isn't there */
function pnWhy(u, x, typed) {
  const han = grHan(typed).length > 0, text = han ? grHan(typed).join('') : Learn.parsePinyin(typed).letters;
  if (!text) return '';
  const ws = x.ex[0].split('|'), ps = x.ex[1].split('|');
  /* the letters of a run of the sentence's words */
  const letters = part => {
    for (let i = 0; i < ws.length; i++) for (let j = i + 1, s = ''; j <= ws.length; j++) {
      s += ws[j - 1];
      if (s === part) return Learn.parsePinyin(ps.slice(i, j).join(' ')).letters;
      if (!part.startsWith(s)) break;
    }
    return '';
  };
  const parts = [...u.words.map(([w, en]) => ({ w: grHan(w).join(''), en })), ...x.f.map(([w]) => ({ w: grJoin(w) }))];
  const lost = parts.filter(p => { const t = han ? grHan(p.w).join('') : letters(p.w); return t && !text.includes(t); });
  if (lost.length === parts.length) return '';
  if (!lost.length) return 'The parts are all there, but not in this order, or with something added.';
  return `${lost.length === 1 ? 'This part is' : 'These parts are'} missing or written another way: ${lost.map(p => p.w + (p.en ? ` (${p.en.replace(/^děi: /, '')})` : '')).join(', ')}.`;
}
/* draw a typed question, and its result as the Sentences practice shows one. why(typed): what went wrong */
function pnDraw(x, head, answered, why) {
  grDrawTyped(x, head, (ok, note = '') => {
    const said = document.getElementById('grd-input').value, w = ok || !why ? '' : why(said);
    answered(ok, `${note}${w ? `<div class="sf-no-why"><b>What went wrong</b><p>${stText(w)}</p></div>` : ''}`);
    stVerdict(ok ? 'ok' : 'no', ok ? 'Right' : 'Not quite');
    if (ok) Sound.ding();
    if (Sound.canSay()) phSay(phZh(x.full));
  }, answered);
}

/* ---- its questions ---- */

/* say one of its sentences */
function pnSay(u, x) {
  return { kind: 'custom', stage: 'say', tag: 'Say it', point: PH_POINT, full: x.ex, en: x.ex[2], frame: 'Say it in Chinese.',
    hintName: 'The pattern', hint: pnText(u), check: v => ({ ok: pnTyped([x.ex, ...x.ok], v) }),
    draw(head, answered) { pnDraw(this, head, answered, v => pnWhy(u, x, v)); } };
}

/* the words that go in its gaps, chosen from three each */
function pnSwap(u, x) {
  return { kind: 'custom', stage: 'swap', tag: 'Swap the words', point: PH_POINT, full: x.ex, en: x.ex[2],
    draw(head, answered) {
      const names = u.pat.filter(Array.isArray).map(t => t[0]), right = x.f.map(f => grJoin(f[0]));
      const sets = names.map((_, i) => {
        const others = phOthers(shuffle(u.s.map(y => grJoin(y.f[i][0]))), right[i], 2);
        return shuffle([right[i], ...others]).map(w => ({ w, pin: u.s.map(y => y.f[i]).find(f => grJoin(f[0]) === w)[1].split('|').join(' ') }));
      });
      const picked = names.map(() => null);
      let g = 0, n = 0;
      app.innerHTML = `${head}<section class="card gr-ex">
        <p class="gr-en">${esc(x.ex[2])}</p>
        <p class="gr-sentence han">${u.pat.map(t => (Array.isArray(t) ? `<span class="gr-blank" data-gap="${g++}">&nbsp;</span>` : zhOne(t))).join('')}</p>
        <div class="gr-tiles pn-opts" id="gr-opts">${sets.map((set, i) => `<span class="pn-lbl">${esc(names[i].replace(/^./, c => c.toUpperCase()))}</span>${set.map(o =>
          `<button type="button" class="gr-tile han" data-gap="${i}" data-w="${esc(o.w)}" aria-pressed="false"><kbd class="gr-key" aria-hidden="true">${++n}</kbd><span>${zhOne(o.w)}</span><small>${esc(o.pin)}</small></button>`).join('')}`).join('')}</div>
        <p class="gr-actions"><button type="button" class="btn" id="gr-check" disabled>Check <kbd class="gr-key in-btn" aria-hidden="true">Enter</kbd></button></p>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const box = document.getElementById('gr-opts'), check = document.getElementById('gr-check');
      const blank = i => app.querySelector(`.gr-blank[data-gap="${i}"]`);
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.gap;
        picked[i] = b.dataset.w;
        box.querySelectorAll(`button[data-gap="${i}"]`).forEach(o => { const on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); });
        blank(i).innerHTML = zhOne(picked[i]);
        check.disabled = picked.includes(null);
      }));
      check.addEventListener('click', () => {
        if (check.disabled) return;
        const ok = picked.every((w, i) => w === right[i]);
        box.querySelectorAll('button').forEach(b => {
          const mine = b.classList.contains('on'), is = b.dataset.w === right[+b.dataset.gap];
          b.disabled = true;
          b.classList.remove('on');
          if (is) b.classList.add('ok'); else if (mine) b.classList.add('no');
        });
        picked.forEach((w, i) => { blank(i).innerHTML = zhOne(right[i]); blank(i).classList.add('filled', w === right[i] ? 'ok' : 'no'); });
        check.closest('p').remove();
        answered(ok);
        if (Sound.canSay()) phSay(phZh(x.ex));
      });
    } };
}

/* what practice can ask of a learned pattern */
function pnExercises(u) {
  const x = pnPick(u), en = shuffle(u.s.filter(y => y !== x).map(y => ({ text: y.ex[2] }))).slice(0, 3), options = [{ text: x.ex[2], ok: true }, ...en];
  const out = [pnSwap(u, pnPick(u)), pnSay(u, pnPick(u)),
    { kind: 'choose', point: PH_POINT, full: x.ex, en: 'What does this mean?', big: phZh(x.ex), bigPin: x.ex[1].split('|').filter(Boolean).join(' '), options }];
  if (Sound.canSay()) out.push({ kind: 'choose', point: PH_POINT, full: x.ex, en: 'What did you hear?', play: () => phSay(phZh(x.ex)), options });
  return out.map(q => ({ ...q, prac: 'p:' + u.id }));
}

/* ---- the lesson ---- */

/* grRun's opts for a question on a card of the phrases' colour: tag(x) at its corner, foot under it */
const pnCard = (tag, foot) => ({
  top: x => `<div class="grl dp-card">${deck('<div class="lx-band phrase"><div class="grl-q"></div><span class="lx-kind">Phrases</span></div>', '', `<span class="dp-foot">${foot}</span>`, `<span class="dk-stage">${tag(x)}</span>`)}</div>`,
  drawn: () => app.querySelector('.grl-q').append(...app.querySelectorAll('.gr-ex :is(.gr-en, .gr-sentence, .grd-what, .grd-frame)')),
  last: 'Next',
});

/* opts, for the daily practice: head above it all, and done(learned) in place of the last page */
function pnLesson(u, opts = {}) {
  const topic = HZ.phrases.find(c => c.id === u.cat), back = `#/phrases/${u.cat}`, before = phLearned(u);
  const swap = shuffle(u.s.slice(2)), say = shuffle([pnPick(u, u.s.slice(0, 2)), ...swap.slice(0, 2)]);
  const NAMES = [['Meet it', 1], ['Swap it', swap.length], ['Say it', say.length]], said = new Map();

  const head = (stage, at) => opts.head || `<div class="dp-head"><a class="rv-icon" href="${back}" aria-label="Leave the lesson" title="Leave the lesson"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>
    <div class="dp-parts" role="img" aria-label="${NAMES[stage][0]}, step ${stage + 1} of 3">${NAMES.map(([name, n], i) => `<div class="dp-part${i === stage ? ' on' : ''}" style="--n:${n === 1 ? 1.8 : n}"><div>${
      Array.from({ length: n }, (_, k) => `<i class="${i < stage || (i === stage && k < at) ? 'done' : i === stage && k === at ? 'now' : ''}"></i>`).join('')}</div><span>${name}</span></div>`).join('')}</div></div>`;
  const foot = stage => (opts.head ? `${NAMES[stage][0]}: step ${stage + 1} of 3` : esc(topic.title));

  /* a sentence to say, which notes how it went */
  const sayItem = x => ({ ...pnSay(u, x), noted: ok => said.set(x, ok || said.get(x) === true) });
  const round = (stage, items, then, again) => grRun(items, '', (right, missed) => (missed.length && !again ? round(stage, missed, then, true) : then()), {
    ...pnCard(x => `${again ? 'Once more · ' : ''}${x.tag}`, foot(stage)), head: at => head(stage, again ? NAMES[stage][1] - items.length + at : at),
  });

  const meet = () => {
    app.innerHTML = `${head(0, 0)}
      <div class="grl">${deck(`<div class="lx-band phrase pn-meet"><h1>${esc(u.en)}</h1>${pnBand(u)}<span class="lx-kind">Pattern</span></div>`, '', `<span class="dp-foot">${foot(0)}</span>`, `<span class="dk-stage">${before ? 'Again' : 'New pattern'}</span>`)}</div>
      <div class="lx-body"><div class="lx-main lt-tiles">
        ${lxTile('What people say with it', u.s.slice(0, 2).map(x => `<div class="example gr-example"><div>${pnEx(x)}</div>${phSayBtn(phZh(x.ex))}</div>`).join(''), 'span2')}
        ${lxTile('When to use it', `<p>${esc(u.use)}</p><h3 class="pn-h">Word by word</h3><dl class="pn-words">${u.words.map(([w, en]) => `<dt class="han">${zhOne(w)}</dt><dd>${esc(en)}</dd>`).join('')}</dl>`)}
        <p class="gr-actions lt-after"><button type="button" class="btn" id="pn-go">Try it <kbd class="gr-key in-btn" aria-hidden="true">Enter</kbd></button>
          ${before ? '' : '<button type="button" class="btn quiet" id="pn-know">I know this one</button>'}</p></div></div>`;
    phWireSay();
    const go = document.getElementById('pn-go'), know = document.getElementById('pn-know');
    go.addEventListener('click', swapping);
    if (know) know.addEventListener('click', () => grRun([sayItem(pnPick(u))], '', right => (right ? finish(true) : swapping()), { ...pnCard(() => 'Show that you know it', foot(2)), head: () => head(2, 0) }));
    go.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (Sound.canSay() && !Store.cfg().muteVoice) setTimeout(() => { if (go.isConnected) phSay(phZh(u.s[0].ex)); }, 250);
  };
  const swapping = () => round(1, swap.map(x => pnSwap(u, x)), () => round(2, say.map(sayItem), () => finish(false)));

  const finish = skipped => {
    const rows = [...said], ok = rows.some(([, yes]) => yes);
    if (ok && !before) phMark(u, true);
    if (before) pracLog('p:' + u.id, rows.filter(([, yes]) => yes).length >= 2);
    if (opts.done) return opts.done(ok);
    const next = pnNext();
    app.innerHTML = `<div class="pn-end"><div class="grl">${deck(`<div class="lx-band ${ok ? 'grammar' : 'phrase'} pn-meet"><h1>${ok ? esc(u.name) : 'Not learned yet'}</h1>${pnBand(u)}
          <p>${ok ? `Comes back ${Prac.when(pracGet('p:' + u.id).due, Date.now())} in your daily practice.` : 'It counts once you have typed a sentence with it right.'}</p></div>`, '', `<span class="dp-foot">${esc(topic.title)}</span>`, `<span class="dk-stage">${ok ? before ? 'Practised' : 'Pattern learned' : 'Nearly'}</span>`)}</div>
      <section class="card pn-list"><h2>${skipped ? 'You said' : 'What you said'}</h2>${rows.map(([x, yes]) => `<div class="pn-row"><span class="pn-tick ${yes ? 'ok' : 'no'}">${yes ? PH_TICK : '✕'}<span class="sr-only">${yes ? 'Right' : 'Missed'}</span></span>
        <div class="pn-main"><span class="han">${zhOne(phZh(x.ex))}</span><small>${esc(x.ex[2])}</small></div>${phSayBtn(phZh(x.ex))}</div>`).join('')}</section>
      <p class="gr-actions">${ok ? next ? `<a class="btn" href="${pnHref(next)}">Next pattern</a>` : '' : '<button type="button" class="btn" id="pn-again">Try again</button>'}
        <a class="btn quiet" href="${back}">${esc(topic.title)}</a> <a class="btn quiet" href="#/phrases">All phrases</a></p></div>`;
    phWireSay();
    const again = document.getElementById('pn-again'), on = app.querySelector('.pn-end .btn:not(.ph-say)');
    if (again) again.addEventListener('click', () => pnLesson(u, opts));
    if (on) on.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  meet();
}
