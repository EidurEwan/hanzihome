/* grammarstudy.js — the Grammar page (#/grammar): short explanations of the patterns a
 * beginner needs, and practice at putting sentences together. It is extra study, to dip
 * into whenever you like: nothing here counts towards the day's lessons, reviews, limits or
 * streak. When a point comes back in the daily practice is prac.js's; what you did is noted here
 * (Store.data.grammar = {point id: {read, runs, best, of, last}, _daily: {day, newDay, cur, curDay}}).
 *
 * Practice only uses what you have learned (Learn.knownChars): a sentence with any other
 * character is left out, and so is a gap's option. The explanations show their examples anyway.
 *
 * Practice is a lesson in three stages, the same on a point's page and in the daily lesson
 * (grLesson): Grammar, the explanation; Multiple choice, the word that fits a gap; and
 * Sentences, an English sentence typed in Chinese, in characters or pinyin (checked without
 * tones).
 *
 *   #/grammar            the points
 *   #/grammar/ID         one point: its lesson, from the explanation
 *   #/grammar/ID/practice   the same, straight to the questions
 *   #/grammar/daily      the daily lesson: today's point (one new a day, then the one left
 *                        longest)
 *
 * Content: data/gpoints.js, from build/grammar/points.json (build/grammar/build.js).
 * site/grammar.js is another thing: it finds patterns in a sentence for the translator. */

const grHan = s => [...s].filter(isHan);
const grZh = x => x.full[0].split('|').join('');
const grJoin = s => s.split('|').join('');
/* the exercises you can do: every character in them learned. A gap keeps the wrong options
   you know, and needs one at least. */
function grReady(p) {
  const known = Learn.knownChars(Store.load());
  const can = s => grHan(s).every(c => known.has(c));
  return [
    ...p.gap.filter(x => can(grZh(x))).map(x => ({ kind: 'gap', stage: 'gap', point: p, ...x, wrong: x.wrong.filter(can) })).filter(x => x.wrong.length),
    ...p.order.filter(x => can(grZh(x))).map(x => ({ kind: 'order', stage: 'order', point: p, ...x })),
    ...p.spot.filter(x => can(x.right) && can(x.wrong)).map(x => ({ kind: 'spot', stage: 'spot', point: p, ...x })),
    ...p.drill.filter(d => can(grJoin(d.ok[0][0])) && (!d.from || can(grJoin(d.from[0])))).map(d => ({ stage: d.k, point: p, full: d.full })),
  ];
}

/* ---- typing a sentence ---- */

/* a typed answer: characters, or pinyin with or without tones; punctuation and spaces don't count */
function grCheckTyped(d, typed) {
  const han = [...typed].filter(isHan).join('');
  if (han) return d.ok.some(([w]) => { const s = [...grJoin(w)].filter(isHan).join(''); return s === han || toTrad(s) === han; });
  const letters = s => Learn.parsePinyin(s).letters;
  const mine = letters(typed);
  return !!mine && d.ok.some(([, pin]) => letters(pin.split('|').join(' ')) === mine);
}
/* (x of another kind of practice, recall.js: frame, the line under the question; check(typed) ->
   {ok, again, ask}, again for a second go, ask for an answer that isn't finished; hint; label and typed, the notes. recount: answered's) */
function grDrawTyped(x, head, answered, { recount } = answered) {
  const d = x.drill;
  app.innerHTML = `${head}<section class="card gr-ex">
    <p class="grd-what"><span class="grd-say">${esc(x.en)}</span></p>
    <p class="grd-frame small muted">${x.frame || `Use <span class="han">${esc(x.point.pattern)}</span>`}</p>
    <form class="grd-type" id="grd-form" autocomplete="off">
      <input id="grd-input" class="han" type="text" lang="zh" enterkeyhint="done" spellcheck="false" autocorrect="off" autocapitalize="off"
        placeholder="Characters or pinyin" aria-label="${x.label || 'Your sentence, in characters or pinyin'}">
      <button type="submit" class="btn" id="grd-go">Check</button>
      ${x.hint ? '<button type="button" class="btn quiet" id="grd-hint">Hint</button>' : ''}
      <button type="button" class="btn quiet" id="grd-show">Show me</button>
    </form>
    <p class="small muted grd-type-note" id="grd-note" aria-live="polite">${x.typed || "Pinyin is checked without tones. Punctuation doesn't matter."}</p>
    <div id="gr-result" hidden aria-live="polite"></div></section>`;
  const form = document.getElementById('grd-form'), input = document.getElementById('grd-input'), note = document.getElementById('grd-note');
  let again = false;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v || input.disabled) return;
    const res = x.check ? x.check(v) : { ok: grCheckTyped(d, v) };
    if (res.ask || (res.again && !again)) {
      if (!res.ask) again = true;
      note.textContent = res.ask || res.again;
      note.classList.add('again');
      return res.ask ? input.focus() : input.select();
    }
    settle(res.ok, v);
  });
  const settle = (ok, v) => {
    const said = !ok && v && x.meant ? x.meant(v) : null;
    form.querySelectorAll('input, button').forEach(b => { b.disabled = true; });
    input.classList.add(ok ? 'ok' : 'no');
    answered(ok, ok || !v ? '' : `<p class="small muted grd-yours">You wrote <span class="han">${esc(v)}</span>${!said ? '' : said.none ? ', which isn\'t a word in the dictionary.' : `: <span class="han">${zhOne(said.k)}</span> ${esc(said.pin)}, ${esc(said.mean)}.`}
      <button type="button" class="grd-mode" id="grd-mine">Mine was right too</button></p>`);
    // (only the answers written down here can be checked: another good one is yours to judge)
    const mine = document.getElementById('grd-mine');
    if (mine) mine.addEventListener('click', () => {
      recount();
      input.classList.replace('no', 'ok');
      document.getElementById('gr-result').className = 'gr-result ok';
      app.querySelector('.gr-verdict').textContent = 'Counted as right. Another way:';
      mine.remove();
      document.getElementById('gr-next').focus({ preventScroll: true });
    });
  };
  const hint = document.getElementById('grd-hint');
  if (hint) hint.addEventListener('click', () => {
    note.innerHTML = `${x.hintName || 'Starts'}: <b>${esc(x.hint)}</b>`;
    hint.disabled = true;
    input.focus({ preventScroll: true });
  });
  document.getElementById('grd-show').addEventListener('click', () => settle(false, ''));
  input.focus({ preventScroll: true });
}

/* the word to highlight in an example */
const grMarked = (p, ex) => p.mark.find(m => ex[0].includes(m)) || p.mark[0];


/* a point in the list: only what is its own (read, practised, ready), not what every
   point would say */
function grPointCard(p, can) {
  const i = HZ.gpoints.indexOf(p);
  const did = Store.load().grammar[p.id] || {};
  const times = n => `${n} ${n === 1 ? 'time' : 'times'}`;
  const note = did.runs ? `Practised ${times(did.runs)}${did.of ? ` · best ${did.best} of ${did.of}` : ''}`
    : can ? `${can} ${can === 1 ? 'sentence' : 'sentences'} ready to practise` : '';
  const tag = did.runs ? '' : did.read ? '<span class="gr-tag read">Read</span>' : can ? '<span class="gr-tag new">New</span>' : '';
  return `<a class="card gr-card${did.read || did.runs ? ' seen' : ''}" href="#/grammar/${p.id}">
    <span class="gr-num">${did.read || did.runs ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span class="sr-only">Read. </span>' : i + 1}</span>
    <span class="gr-card-text"><b class="han">${esc(p.title)}</b>
      <span class="gr-pattern han">${esc(p.pattern)}</span>
      ${note ? `<span class="gr-note">${note}</span>` : ''}
    </span>${tag}</a>`;
}

/* where to carry on: a point you can practise and haven't read, then the first you haven't
   read, then the one you have left longest */
function grNextPoint(ready) {
  const g = Store.load().grammar, seen = p => g[p.id] && (g[p.id].read || g[p.id].runs);
  const unread = HZ.gpoints.filter(p => !seen(p));
  const fresh = unread.find(p => ready.get(p)) || unread[0];
  if (fresh) return { p: fresh, eyebrow: HZ.gpoints.some(seen) ? 'Up next' : 'Start here', go: 'Read' };
  const practisable = HZ.gpoints.filter(p => ready.get(p));
  if (!practisable.length) return null;
  const last = p => (g[p.id] && g[p.id].last) || 0;
  const p = practisable.slice().sort((a, b) => last(a) - last(b))[0];
  return { p, eyebrow: 'Left longest', go: 'Practise', href: `#/grammar/${p.id}/practice` };
}

/* a point's pattern, as a few chips for its card: the short parts of its first way of saying it
   (A + 是 + B), or just its number when the parts are long */
function grChips(p, n) {
  const parts = p.pattern.split('·')[0].split('+').map(x => x.trim().replace(/[？?。]$/, '')).filter(Boolean);
  if (parts.length < 2 || parts.length > 4 || parts.some(x => [...x].length > 4)) return [String(n)];
  return parts.flatMap((x, i) => [...(i ? ['+'] : []), /[㐀-鿿]/.test(x) ? `<span class="han">${esc(x)}</span>` : esc(x)]);
}

function grList() {
  const g = Store.load().grammar, pts = HZ.gpoints;
  const ready = new Map(pts.map(p => [p, grReady(p).length]));
  const seen = p => !!(g[p.id] && (g[p.id].read || g[p.id].runs));
  const nRead = pts.filter(seen).length, nReady = pts.filter(p => ready.get(p)).length;
  const next = grNextPoint(ready);
  const levels = [...new Set(pts.map(p => p.level))];
  app.innerHTML = `<h1 class="page-title">Grammar</h1>
    <p class="lede">Short explanations, and practice at building sentences. It never adds to your reviews.</p>
    ${next ? heroCard({ kind: 'grammar', eyebrow: `${next.eyebrow} · point ${pts.indexOf(next.p) + 1}`, chips: grChips(next.p, pts.indexOf(next.p) + 1),
      title: `<span class="han">${esc(next.p.title)}</span>`, sub: `<span class="han">${esc(next.p.pattern)}</span> · ${next.go === 'Read' ? 'a short read, then practice' : 'multiple choice, then five sentences'}`,
      go: next.go, href: next.href || `#/grammar/${next.p.id}` }) : ''}
    <div class="pt-grid three">
      ${ptTile('Read', `<b class="pt-big">${nRead} <small>of ${pts.length}</small></b>${ptBar(nRead / pts.length, 'grammar')}`)}
      ${ptTile('Ready to practise', `<b class="pt-big">${nReady}</b><span class="pt-note">Each opens once you know the characters in its sentences</span>`)}
      ${ptTile('Daily lesson', `<a class="pt-link" href="#/grammar/daily">Learn one point →</a><span class="pt-note">then make five sentences with it</span>`)}
    </div>
    ${levels.map(l => {
      const here = pts.filter(p => p.level === l), done = here.filter(seen).length;
      return `<div class="pt-label"><h2>Around HSK ${l}</h2><span>${done} / ${here.length} read</span></div>
      <div class="gr-list">${here.map(p => grPointCard(p, ready.get(p))).join('')}</div>`;
    }).join('')}`;
}

/* you have read a point's explanation */
function grMarkRead(p) {
  const d = Store.load();
  if (d.grammar[p.id] && d.grammar[p.id].read) return;
  d.grammar[p.id] = { ...d.grammar[p.id], read: Date.now() };
  Store.save();
}

/* the pattern as its parts: the grammar's own words in the colour they are marked in the
   examples, the slots you fill in as quieter chips, the + between them. "A · B" is two
   ways of saying it, one under the other. */
function grFormula(pattern) {
  const hanRun = /([㐀-鿿]+(?:\/[㐀-鿿]+)*)/g;
  const pureHan = s => /^[㐀-鿿？/]+$/.test(s);
  const part = s => {
    s = s.trim();
    if (!s) return '';
    if (pureHan(s)) return `<span class="gr-chip key">${esc(s)}</span>`;
    const inner = esc(s).replace(hanRun, '<b class="gr-k">$1</b>');
    return `<span class="gr-chip slot">${inner}</span>`;
  };
  const way = w => {
    const bits = w.split(/(\s*\+\s*|，)/);
    // (one without a + is a sentence about where things go, not a formula)
    if (bits.length === 1 && !/[㐀-鿿]/.test(w)) return `<span class="gr-say">${esc(w)}</span>`;
    return bits.map(b => /^\s*\+\s*$/.test(b) ? '<span class="gr-plus" aria-hidden="true">+</span>'
      : b === '，' ? '<span class="gr-comma">，</span>' : part(b)).join('');
  };
  return `<div class="gr-formula han" aria-label="${esc(pattern)}">${pattern.split(/\s+·\s+/)
    .map(w => `<div class="gr-way">${way(w)}</div>`).join('')}</div>`;
}

/* an example's sentence, said: on the recordings, syllable by syllable, or the browser's voice */
const grSayBtn = ex => Sound.canSay()
  ? `<button type="button" class="btn quiet gr-say" data-gr-say="${esc(ex[0].split('|').join(''))}" data-pin="${esc(ex[1].split('|').join(' ').trim())}" aria-label="Hear it">▶</button>` : '';
function grWireSay(root = app) {
  root.querySelectorAll('[data-gr-say]').forEach(b => b.addEventListener('click', () => {
    const text = b.dataset.grSay, han = [...text].filter(isHan).join('');
    if (Store.cfg().audio === 'browser') Sound.speak(text, Store.cfg());
    else Sound.say(han, true, b.dataset.pin);
  }));
}

/* what practice on a point is waiting for: the fewest characters that would open a
   sentence, and how many sentences there are. {chars: [...], opens: n} or null */
function grLocked(p) {
  const known = Learn.knownChars(Store.load());
  const missing = s => [...new Set(grHan(s).filter(c => !known.has(c)))];
  const needs = [
    ...p.gap.map(x => missing(grZh(x))), ...p.order.map(x => missing(grZh(x))),
    ...p.spot.map(x => missing(x.right + x.wrong)),
    ...p.drill.map(d => missing(grJoin(d.ok[0][0]) + (d.from ? grJoin(d.from[0]) : ''))),
  ].filter(m => m.length).sort((a, b) => a.length - b.length);
  if (!needs.length) return null;
  const chars = needs[0];
  // (every sentence those characters would open, not just the one)
  const opens = needs.filter(m => m.every(c => chars.includes(c))).length;
  return { chars, opens };
}

/* a point's own page: its lesson, with the ones before and after it */
function grPoint(p, start) {
  grMarkRead(p);
  grLesson(p, { start });
}
/* under its explanation: what the questions are waiting for, if you can't read any yet, and
   the points either side */
function grPointFoot(p, ready) {
  const i = HZ.gpoints.indexOf(p), prev = HZ.gpoints[i - 1], next = HZ.gpoints[i + 1], lock = ready ? null : grLocked(p);
  const it = lock && lock.chars.length === 1 ? 'it' : 'them';
  return `${lock ? `<div class="gr-need"><span class="gr-need-lock" aria-hidden="true">🔒</span>
        <p><b>The questions are waiting on ${it === 'it' ? 'one character' : `${lock.chars.length} characters`}</b>
        <span class="small muted">Learn ${it} in lessons, or mark ${it} Known, to open ${lock.opens === 1 ? 'the first practice sentence' : `${lock.opens} practice sentences`}.</span></p>
        <div class="gr-need-cs">${lock.chars.map(c => `<a class="gr-need-c han" href="#/character/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div></div>`
      : ready ? '' : '<p class="muted small">The questions open once you have learned the characters in its sentences.</p>'}
    <nav class="gr-pager" aria-label="Grammar points">
      ${prev ? `<a class="gr-page prev" href="#/grammar/${prev.id}"><small>← Previous</small><b class="han">${esc(prev.title)}</b></a>` : '<span></span>'}
      ${next ? `<a class="gr-page next" href="#/grammar/${next.id}"><small>Next →</small><b class="han">${esc(next.title)}</b></a>` : ''}
    </nav>`;
}

/* ---- a lesson on one point, as the character lessons go ----
   Grammar (the pattern, why, examples, the common mistake), Multiple choice (the word that
   fits the gap), Sentences (an English sentence, typed in Chinese with the pattern). What you
   miss in a step comes round once more at its end; the score is what was right first time. */
const GR_CHOOSE = 4, GR_WRITE = 5;

/* a sentence to type in Chinese from its English. ok: the right answers, [words, pinyin] */
function grWriteItem(p, full, ok = [full]) {
  const d = { en: full[2], ok };
  return { kind: 'custom', stage: 'say', point: p, drill: d, en: d.en, full,
    draw(head, answered) { grDrawTyped(this, head, answered); } };
}
/* every sentence of a point's that can be typed, the ones made for it first, then the
   examples (just read in its Grammar step), then the gaps' */
function grWriteAll(p) {
  // (the other right orders have the same words, so the same pinyin)
  const alts = x => { const w = x.a.split('|'), py = x.full[1].split('|');
    return [x.a, ...x.alt].map(a => [a, a.split('|').map(z => py[w.indexOf(z)] || '').join('|')]); };
  const shows = full => p.mark.some(m => grJoin(full[0]).includes(m));
  const all = [
    ...shuffle([...p.order.map(x => grWriteItem(p, x.full, alts(x))),
      ...[...p.drill.filter(d => d.k === 'say'), ...(p.write || [])].map(d => grWriteItem(p, d.full, d.ok))]),
    ...shuffle(p.drill.filter(d => d.k !== 'say').map(d => grWriteItem(p, d.full, d.ok))),
    ...shuffle(p.spot.filter(x => shows(x.full)).map(x => grWriteItem(p, x.full))),
    ...shuffle(p.ex.map(x => grWriteItem(p, x))),
    ...shuffle(p.gap.map(x => grWriteItem(p, x.full))),
  ];
  const seen = new Set();
  return all.filter(x => { const z = grJoin(x.full[0]); return !seen.has(z) && seen.add(z); });
}

/* a lesson's questions on a point, picked anew each time: {choose, write} */
function grLessonSets(p) {
  const known = Learn.knownChars(Store.load()), can = s => grHan(s).every(c => known.has(c));
  const ready = shuffle(grReady(p)), of = stage => ready.filter(x => x.stage === stage);
  const choose = of('gap').slice(0, GR_CHOOSE);
  // (few gaps you can read yet: which of two sentences is right, to make up the number)
  if (choose.length < 3) choose.push(...of('spot').slice(0, 3 - choose.length));
  const seen = new Set(choose.map(x => grJoin(x.full[0])));
  // (the ones just chosen in come last: only when there are too few others)
  const all = grWriteAll(p).filter(x => can(grZh(x)));
  const write = [...all.filter(x => !seen.has(grZh(x))), ...all.filter(x => seen.has(grZh(x)))].slice(0, GR_WRITE);
  return { choose, write };
}

/* today's point: the one you are part-way through, else a new one (one a day, the first with
   enough you can read), else the one left longest. {p, fresh} or null */
function grDailyPick() {
  const g = Store.load().grammar, day = g._daily || {}, ready = HZ.gpoints.filter(p => grReady(p).length);
  if (!ready.length) return null;
  const isRead = p => !!(g[p.id] && g[p.id].read);
  const on = day.curDay === today() && ready.find(p => p.id === day.cur);
  if (on) return { p: on, fresh: false };
  const full = p => { const s = grLessonSets(p); return s.choose.length >= 2 && s.write.length >= 3; };
  const unread = ready.filter(p => !isRead(p));
  const lastOf = p => (g[p.id] && g[p.id].last) || 0, midnight = new Date().setHours(0, 0, 0, 0);
  const old = ready.filter(isRead).sort((a, b) => lastOf(a) - lastOf(b));
  // (asking for more with every point you've read done today: another new one, not the same again)
  const more = old.every(p => lastOf(p) >= midnight);
  const fresh = day.newDay === today() && !more ? null : unread.find(full) || null;
  if (fresh) return { p: fresh, fresh: true };
  const p = old.find(full) || old[0] || unread[0];
  return { p, fresh: !isRead(p) };
}

function grDaily() {
  const pick = grDailyPick();
  if (!pick) {
    app.innerHTML = `<p class="crumb"><a href="#/practice">Practice</a> / Daily grammar</p>
      <section class="card"><h1>Daily grammar</h1>
        <p class="empty">Nothing to practise yet. It opens once you have learned the characters in a grammar point's sentences, in lessons or marked Known.</p>
        <p class="gr-actions"><a class="btn" href="#/study">Back to Today</a>
          <a class="btn quiet" href="#/grammar">Read the grammar</a></p></section>`;
    return;
  }
  grLesson(pick.p, { daily: true, fresh: pick.fresh });
}

/* a point's explanation, as a lesson's tiles; and its name and pattern, for the card above them */
const grTiles = p => `${lxTile('How it works', `<p>${esc(p.why)}</p>`, 'wide')}
  ${lxTile('Examples', p.ex.map(ex => `<div class="example gr-example"><div>${exampleHtml(ex, grMarked(p, ex))}</div>${grSayBtn(ex)}</div>`).join(''), 'span2')}
  ${lxTile('The common mistake', `<div class="gr-mistake">
    <p class="gr-wrong han"><span aria-hidden="true">✗</span> <span class="sr-only">Wrong:</span> ${zh(p.mistake[0])}</p>
    <p class="gr-right han"><span aria-hidden="true">✓</span> <span class="sr-only">Right:</span> ${zh(p.mistake[1])}</p>
    <p class="muted">${esc(p.mistake[2])}</p></div>`)}`;
const grTitle = p => `<div class="grl-title han" role="heading" aria-level="1">${esc(p.title)}</div>${grFormula(p.pattern)}`;

/* daily: as today's lesson (fresh: a point not read before); else from the point's own page.
   start: the step to open at, 1 for straight to the questions */
function grLesson(p, { daily = false, fresh = false, start = 0 } = {}) {
  const ready = grReady(p).length, sets = ready ? grLessonSets(p) : { choose: [], write: [] };
  const crumb = daily ? '<a href="#/practice">Practice</a> / Daily grammar'
    : `<a href="#/grammar">Grammar</a> / <span class="han">${esc(p.title)}</span>`;
  const steps = [{ name: 'Grammar' }, { name: 'Multiple choice', round: sets.choose }, { name: 'Sentences', round: sets.write }]
    .filter(s => !s.round || s.round.length);
  const missedAll = new Set();

  /* the card at the top of every step, the steps in its foot, as a lesson has */
  const card = (at, band, tag) => `<div class="grl">${deck(`<div class="lx-band grammar">${band}<span class="lx-kind">Grammar</span></div>`, '',
    `<nav class="lx-tabs" aria-label="Lesson steps">${steps.map((s, i) => `<button type="button" data-step="${i}" class="${i === at ? 'on' : ''}"${
      i === at ? ' aria-current="step"' : ''}>${s.done ? '<span aria-hidden="true">✓ </span><span class="sr-only">Done: </span>' : ''}${s.name}</button>`).join('')}</nav>`,
    `<span class="dk-stage">${tag}</span>`)}</div>`;
  const wireSteps = at => app.querySelectorAll('.grl [data-step]').forEach(b => b.addEventListener('click', () => { if (+b.dataset.step !== at) go(+b.dataset.step); }));

  /* past the explanation: it is read, and this is today's point until it is finished */
  const begun = () => {
    if (!daily) return;
    grMarkRead(p);
    const d = Store.load();
    d.grammar._daily = { ...d.grammar._daily, cur: p.id, curDay: today(), ...(fresh ? { newDay: today() } : {}) };
    Store.save();
  };

  const learn = () => {
    const next = steps[1];
    app.innerHTML = `<p class="crumb">${crumb}</p>
      ${card(0, grTitle(p), !daily ? `Point ${HZ.gpoints.indexOf(p) + 1} of ${HZ.gpoints.length}` : fresh ? 'New today' : 'Again')}
      <div class="lx-body"><div class="lx-main lt-tiles">
        ${grTiles(p)}
        ${next ? `<p class="gr-actions lt-after"><button type="button" class="btn" id="gr-start">${next.name} ›</button></p>` : ''}
      </div></div>
      ${daily ? '' : grPointFoot(p, ready)}`;
    grWireSay();
    wireSteps(0);
    window.scrollTo(0, 0);
    const on = document.getElementById('gr-start');
    if (!on) return;
    on.addEventListener('click', () => go(1));
    if (daily) on.focus({ preventScroll: true });
  };

  /* a step of questions: the question on the card, its answers under it */
  const ask = (at, round, again) => {
    const tags = { gap: 'Fill the gap', spot: 'Which is right?', say: 'Say it in Chinese' };
    grRun(round, crumb, (right, missed) => {
      if (!again) {
        steps[at].score = [right, round.length];
        missed.forEach(x => missedAll.add(x));
        if (missed.length) return ask(at, missed, true);
      }
      steps[at].done = true;
      if (at + 1 < steps.length) go(at + 1); else done();
    }, {
      top: x => card(at, '<div class="grl-q"></div>', (again ? 'Once more · ' : '') + tags[x.stage]),
      drawn: () => {
        app.querySelector('.grl-q').append(...app.querySelectorAll('.gr-ex :is(.gr-en, .gr-sentence, .grd-what, .grd-frame)'));
        wireSteps(at);
      },
      last: 'Next',
    });
  };

  const go = at => {
    if (!at) return learn();
    begun();
    ask(at, steps[at].round, false);
  };

  const done = () => {
    const scored = steps.filter(s => s.score), right = scored.reduce((n, s) => n + s.score[0], 0), of = scored.reduce((n, s) => n + s.score[1], 0);
    const missed = [...missedAll];
    pracLog('g:' + p.id, right / of >= 0.8);
    const d = Store.load(), was = { runs: 0, best: 0, ...d.grammar[p.id] }, better = !was.of || right / of >= was.best / was.of;
    d.grammar[p.id] = { ...was, runs: was.runs + 1, best: better ? right : was.best, of: better ? of : was.of, last: Date.now() };
    if (daily) d.grammar._daily = { ...d.grammar._daily, day: today(), cur: null };
    Store.save();
    const back = daily ? ['#/practice', 'Back to Practice'] : ['#/grammar', 'All grammar'];
    app.innerHTML = `<p class="crumb">${crumb}</p>
      <section class="card gr-done"><h1>${right} of ${of}</h1>
        <p class="muted">right first time on <span class="han">${esc(p.title)}</span></p>
        <div class="grl-scores">${scored.map(s => `<span>${s.name} <b>${s.score[0]} / ${s.score[1]}</b></span>`).join('')}</div>
        ${grMissesHtml(missed)}
        <p class="gr-actions"><a class="btn${missed.length ? ' quiet' : ''}" href="${back[0]}">${back[1]}</a>
          <button type="button" class="btn quiet" id="gr-again">${daily ? 'Another lesson' : 'Practise again'}</button>
          <button type="button" class="btn quiet" id="gr-explain">The explanation</button></p></section>`;
    document.getElementById('gr-again').addEventListener('click', () => daily ? grDaily() : grPoint(p, 1));
    // (a button: the page's address may be the point's already)
    document.getElementById('gr-explain').addEventListener('click', () => grPoint(p));
    const just = document.getElementById('gr-misses');
    if (just) just.addEventListener('click', () => grRetry(missed, crumb, `<a class="btn" href="${back[0]}">${back[1]}</a>`));
    window.scrollTo(0, 0);
  };

  go(steps[start] ? start : 0);
}

/* a round: for each exercise the English, its own part, and what happens once it is answered.
   crumb: the trail above it; finish(number right, the ones missed) draws what comes after.
   Besides the kinds above (choose, spot, gap, order) there is 'custom', which
   x.draw(head, answered) draws itself (typing the answer).
   An exercise with a prac key (prac.js) moves when that thing comes back, and says when; one
   with noted(ok) is told how it went.
   opts: head (or head(at)) is drawn in place of the trail and the bar, top(x) above the exercise, drawn() is called once it is, last names the
   last button.
   Keys: 1–9 pick an answer (a word, in the order the tiles are in), Backspace takes the last
   word back, Enter checks and goes on. */
function grRun(round, crumb, finish, opts = {}) {
  let at = 0, right = 0;
  const missed = [];
  const reduced = () => typeof Motion !== 'undefined' && Motion.reduced();

  /* the keys, while a round is on screen; gone once it isn't */
  if (grRun.keys) document.removeEventListener('keydown', grRun.keys);
  grRun.keys = e => {
    if (!app.querySelector('.gr-ex')) { document.removeEventListener('keydown', grRun.keys); grRun.keys = null; return; }
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    const next = document.getElementById('gr-next');
    if (e.key === 'Enter') {
      const check = document.getElementById('gr-check');
      const go = next || (check && !check.disabled ? check : null);
      if (go && e.target !== go) { e.preventDefault(); go.click(); }
      return;
    }
    // (heard again once it is answered too, with the words there to read)
    if (/^[rs]$/i.test(e.key)) {
      const hear = document.getElementById(/r/i.test(e.key) ? 'gr-listen' : 'gr-slow');
      if (hear) { e.preventDefault(); hear.click(); }
      return;
    }
    if (next) return;
    if (e.key === 'Backspace') {
      const last = app.querySelectorAll('#gr-line .gr-tile:not(:disabled)');
      if (last.length) { e.preventDefault(); last[last.length - 1].click(); }
      return;
    }
    if (/^[1-9]$/.test(e.key)) {
      const b = app.querySelectorAll('#gr-opts > button:not(:disabled), #gr-pool > button:not(:disabled)')[+e.key - 1];
      if (b) { e.preventDefault(); b.click(); }
    }
  };
  document.addEventListener('keydown', grRun.keys);

  const show = () => {
    const x = round[at];
    if (!x) return finish(right, missed);
    const p = x.point;
    const head = `${(typeof opts.head === 'function' ? opts.head(at) : opts.head) || `<p class="crumb">${crumb}</p>
      <div class="gr-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${round.length}" aria-valuenow="${at}" aria-label="Question ${at + 1} of ${round.length}">
        <span class="gr-prog-bar"><i style="--w:${(100 * at) / round.length}%"></i></span><span class="gr-prog-n">${at + 1} / ${round.length}</span></div>`}${opts.top ? opts.top(x) : ''}`;
    const key = i => `<kbd class="gr-key" aria-hidden="true">${i + 1}</kbd>`;
    const tile = (w, pin, attrs, k = '') => `<button type="button" class="gr-tile han" ${attrs}>${k}<span>${zhOne(w)}</span>${pin ? `<small>${esc(pin)}</small>` : ''}</button>`;
    /* it is answered: say so, show the sentence in full, on to the next */
    let was;
    const log = ok => { if (x.prac) was = pracLog(x.prac, ok); if (x.noted) x.noted(ok); };
    const answered = (ok, note = '') => {
      log(ok);
      if (ok) right++; else missed.push(x);
      const bar = app.querySelector('.gr-prog-bar i');
      if (bar) bar.style.setProperty('--w', `${(100 * (at + 1)) / round.length}%`);
      const box = document.getElementById('gr-result');
      box.hidden = false;
      box.className = 'gr-result ' + (ok ? 'ok' : 'no');
      box.innerHTML = `<p class="gr-verdict">${ok ? 'Right' : 'Not quite. It goes:'}</p>${x.prac ? pracWhen(x.prac) : ''}${note}
        ${x.full ? `<div class="example">${exampleHtml(x.full, grMarked(p, x.full))}</div>` : ''}
        <p><button type="button" class="btn" id="gr-next">${at + 1 < round.length ? 'Next' : opts.last || 'Finish'} <kbd class="gr-key in-btn" aria-hidden="true">Enter</kbd></button></p>`;
      const nextBtn = document.getElementById('gr-next');
      nextBtn.addEventListener('click', () => { at++; show(); });
      nextBtn.focus({ preventScroll: true });
    };
    // (a typed answer you say was right after all)
    answered.recount = () => {
      missed.splice(missed.indexOf(x), 1); right++;
      if (x.prac) pracPut(x.prac, was);        // (as if it had not been missed)
      log(true);
      const when = app.querySelector('#gr-result .prac-when');
      if (when) when.outerHTML = pracWhen(x.prac);
    };

    /* a listening question: said as it comes up, and again on a press; x.slow says it slowly */
    const listenRow = then => `<div class="gr-listen-row"><button type="button" class="gr-listen" id="gr-listen" aria-label="Play it again">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg></button>
            ${x.slow ? '<button type="button" class="btn quiet" id="gr-slow">Slowly <kbd class="gr-key in-btn" aria-hidden="true">S</kbd></button>' : ''}
            <span class="small muted">Listen${then}. <span class="ph-keys"><kbd class="gr-key">R</kbd> plays it again</span></span></div>`;
    const wireListen = () => {
      const hear = document.getElementById('gr-listen'), slow = document.getElementById('gr-slow');
      if (!hear) return;
      const say = how => { hear.classList.remove('playing'); void hear.offsetWidth; hear.classList.add('playing'); how(); };
      hear.addEventListener('click', () => say(x.play));
      if (slow) slow.addEventListener('click', () => say(x.slow));
      setTimeout(() => { if (hear.isConnected) say(x.play); }, 250);
    };

    if (x.kind === 'custom') {
      x.draw(head, answered);
    } else if (x.kind === 'choose') {
      /* a question with its options: x.big and bigPin above them if it has them */
      const opts = shuffle(x.options.slice());
      app.innerHTML = `${head}<section class="card gr-ex">
        <p class="gr-en">${esc(x.en)}</p>
        ${x.play ? listenRow(x.ask ? '' : ', then choose') : x.big ? `<p class="gr-sentence han ph-prompt">${zhOne(x.big)}${x.bigPin ? `<small>${esc(x.bigPin)}</small>` : ''}</p>` : ''}
        ${x.ask ? `<p class="muted">${esc(x.ask)}</p>` : ''}
        <div class="gr-spots" id="gr-opts">${opts.map((o, i) => `<button type="button" class="gr-spot${x.han ? ' han' : ' ph-en'}" data-i="${i}">${key(i)}${x.han ? zhOne(o.text) : esc(o.text)}</button>`).join('')}</div>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const box = document.getElementById('gr-opts');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('button').forEach(o => { o.disabled = true; o.classList.add(opts[+o.dataset.i].ok ? 'ok' : 'no'); });
        answered(!!opts[+b.dataset.i].ok);
      }));
      wireListen();
    } else if (x.kind === 'spot') {
      const opts = shuffle([x.right, x.wrong]);
      app.innerHTML = `${head}<section class="card gr-ex">
        <p class="gr-en">${esc(x.en)}</p>
        <p class="muted">Which one is correct?</p>
        <div class="gr-spots" id="gr-opts">${opts.map((s, i) => `<button type="button" class="gr-spot han" data-s="${esc(s)}">${key(i)}${zhOne(s)}</button>`).join('')}</div>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const box = document.getElementById('gr-opts');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('button').forEach(o => { o.disabled = true; o.classList.add(o.dataset.s === x.right ? 'ok' : 'no'); });
        answered(b.dataset.s === x.right);
      }));
    } else if (x.kind === 'gap') {
      const opts = shuffle([x.a, ...x.wrong]);
      app.innerHTML = `${head}<section class="card gr-ex">
        <p class="gr-en">${esc(x.en)}</p>
        <p class="gr-sentence han">${zhOne(x.before)}<span class="gr-blank" id="gr-blank">&nbsp;</span>${zhOne(x.after)}</p>
        <div class="gr-tiles" id="gr-opts">${opts.map((w, i) => tile(w, x.pins[w], `data-w="${esc(w)}"`, key(i))).join('')}</div>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const box = document.getElementById('gr-opts');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('button').forEach(o => { o.disabled = true; });
        const ok = b.dataset.w === x.a;
        b.classList.add(ok ? 'ok' : 'no');
        const blank = document.getElementById('gr-blank');
        blank.innerHTML = zhOne(x.a);
        blank.classList.add('filled', ok ? 'ok' : 'no');
        answered(ok);
      }));
    } else {
      /* the tiles: all but the closing punctuation, which drops in once it is right (a comma is a tile) */
      const parts = x.a.split('|'), pins = x.full[1].split('|');
      const isWord = w => grHan(w).length > 0;
      const noEnd = s => { const w = s.split('|'); return isWord(w[w.length - 1]) ? w : w.slice(0, -1); };
      const end = isWord(parts[parts.length - 1]) ? '' : parts[parts.length - 1];
      // (x.extra: words among the tiles that aren't in it, [[word, pinyin]])
      const tiles = [...noEnd(x.a).map((w, i) => [w, pins[i]]), ...(x.extra || [])].map(([w, pin], i) => ({ w, pin, i }));
      const answers = [x.a, ...x.alt].map(s => noEnd(s).join('|'));
      let pool;
      do { pool = shuffle(tiles.slice()); } while (answers.includes(pool.map(t => t.w).join('|')) && tiles.length > 1);
      const placed = [];
      app.innerHTML = `${head}<section class="card gr-ex">
        <p class="gr-en">${esc(x.en)}</p>${x.play ? listenRow('') : ''}
        <div class="gr-line han" id="gr-line"></div>
        <div class="gr-tiles" id="gr-pool"></div>
        <p class="gr-actions"><button type="button" class="btn" id="gr-check" disabled>Check <kbd class="gr-key in-btn" aria-hidden="true">Enter</kbd></button></p>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const line = document.getElementById('gr-line'), box = document.getElementById('gr-pool'), check = document.getElementById('gr-check');
      let locked = false, dragged = false;

      /* where every tile was, so that after drawing each one glides from there (FLIP) */
      const where = () => new Map([...app.querySelectorAll('.gr-ex .gr-tile[data-i]')].map(b => [b.dataset.i, localRect(b)]));
      const glide = was => {
        if (reduced() || !was) return;
        app.querySelectorAll('.gr-ex .gr-tile[data-i]').forEach(b => {
          const a = was.get(b.dataset.i), n = localRect(b);
          if (!a) return;
          const dx = a.left - n.left, dy = a.top - n.top;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
          b.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
            { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
        });
      };

      const draw = (animate = true) => {
        const was = animate ? where() : null;
        line.innerHTML = placed.length ? placed.map(t => tile(t.w, t.pin, `data-i="${t.i}" aria-label="Take back ${esc(t.w)}"`)).join('')
          : `<span class="muted small gr-hint">Tap the words in order</span>`;
        box.innerHTML = pool.map((t, n) => tile(t.w, t.pin, `data-i="${t.i}"`, key(n))).join('');
        check.disabled = locked || (x.extra ? !placed.length : placed.length !== tiles.length);
        glide(was);
        if (locked) { app.querySelectorAll('.gr-ex .gr-tile').forEach(b => { b.disabled = true; }); return; }
        line.querySelectorAll('button').forEach(b => {
          b.addEventListener('click', () => {
            if (dragged) { dragged = false; return; }
            const n = placed.findIndex(t => t.i === +b.dataset.i);
            pool.push(placed.splice(n, 1)[0]); draw();
          });
          b.addEventListener('pointerdown', e => drag(e, b));
        });
        box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
          const n = pool.findIndex(t => t.i === +b.dataset.i);
          placed.push(pool.splice(n, 1)[0]); draw();
        }));
      };

      /* dragging a placed word to another place in the line */
      const drag = (e, b) => {
        if (e.button !== 0 || locked) return;
        const x0 = e.clientX, y0 = e.clientY, me = placed.find(t => t.i === +b.dataset.i);
        let on = false;
        const others = () => [...line.querySelectorAll('.gr-tile')].filter(o => o !== b);
        const move = ev => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!on && Math.hypot(dx, dy) < 6) return;
          if (!on) { on = true; b.classList.add('dragging'); try { b.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } }
          const z = uiZoom();
          b.style.transform = `translate(${dx / z}px, ${dy / z}px) scale(1.06)`;
          // where it would go: before the first tile whose middle it hasn't passed (in reading order)
          const rest = others();
          let to = rest.length;
          for (let k = 0; k < rest.length; k++) {
            const r = rest[k].getBoundingClientRect();
            if (ev.clientY < r.top || (ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2)) { to = k; break; }
          }
          line.querySelectorAll('.gr-tile').forEach(o => o.classList.remove('drop-before', 'drop-after'));
          if (rest[to]) rest[to].classList.add('drop-before'); else if (rest.length) rest[rest.length - 1].classList.add('drop-after');
          b.dataset.to = to;
        };
        const up = () => {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          if (!on) return;
          dragged = true;
          setTimeout(() => { dragged = false; }, 0);
          const to = +b.dataset.to;
          const was = where();
          placed.splice(placed.indexOf(me), 1);
          placed.splice(to, 0, me);
          b.style.transform = '';
          draw(false);
          glide(was);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      };

      check.addEventListener('click', () => {
        if (check.disabled) return;
        const ok = answers.includes(placed.map(t => t.w).join('|'));
        locked = true; draw(false);
        line.classList.add(ok ? 'ok' : 'no');
        if (ok && end) line.insertAdjacentHTML('beforeend', `<span class="gr-end">${zhOne(end)}</span>`);
        answered(ok);
      });
      draw(false);
      wireListen();
    }
    if (opts.drawn) opts.drawn();
    window.scrollTo(0, 0);
  };
  show();
}

/* what you missed in a round, each with how it goes, and a way to go over just those */
function grMissesHtml(missed) {
  const withFull = missed.filter(x => x.full);
  if (!withFull.length) return '';
  return `<div class="gr-misses"><h2 class="sec-h">${withFull.length === 1 ? 'The one you missed' : `The ${withFull.length} you missed`}</h2>
    ${withFull.map(x => `<div class="example gr-miss">${exampleHtml(x.full, grMarked(x.point, x.full))}</div>`).join('')}
    <p class="gr-actions"><button type="button" class="btn" id="gr-misses">Practise just ${withFull.length === 1 ? 'that one' : 'these'}</button></p></div>`;
}
/* going over the missed ones again: not counted, as many times as you like */
function grRetry(missed, crumb, back) {
  grRun(shuffle(missed.slice()), `${crumb} / Again`, (right, still) => {
    app.innerHTML = `<p class="crumb">${crumb} / Again</p>
      <section class="card gr-done"><h1>${right} of ${missed.length}</h1>
        <p class="muted">${still.length ? 'Nearly there.' : missed.length === 1 ? 'Right this time.' : 'All of them right this time.'}</p>
        ${grMissesHtml(still)}
        <p class="gr-actions">${back}</p></section>`;
    const again = document.getElementById('gr-misses');
    if (again) again.addEventListener('click', () => grRetry(still, crumb, back));
    window.scrollTo(0, 0);
  });
}

async function pageGrammar(id, sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await need.gpoints();
  if (!_live()) return;
  if (!id) return grList();
  if (id === 'daily') return grDaily();
  const p = HZ.gpoints.find(x => x.id === id);
  if (!p) {
    app.innerHTML = `<div class="card"><h1>Not found</h1><p class="empty">No such grammar point.</p><p><a href="#/grammar">All grammar</a></p></div>`;
    return;
  }
  return grPoint(p, sub === 'practice' ? 1 : 0);
}
