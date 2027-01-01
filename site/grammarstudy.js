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
function grReady(p, known = Learn.knownChars(Store.load())) {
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


/* ---- the page: the next lesson, then the points of one level at a time ---- */

const grSeen = p => { const did = Store.load().grammar[p.id]; return !!(did && (did.read || did.runs)); };

/* a sentence or a pattern with the point's own words picked out */
function grLit(p, text) {
  const words = p.mark.filter(m => m && !m.includes('|')).sort((a, b) => b.length - a.length);
  if (!words.length) return zhOne(text);
  const split = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return text.split(split).filter(Boolean).map(t => words.includes(t) ? `<b class="gpl-key">${zhOne(t)}</b>` : zhOne(t)).join('');
}

/* the pattern, large: each way of saying it, and under it what it means where the pattern
   says so ("不 + verb (isn't, won't)"). A bracket that is a part of the pattern stays in it. */
function grPatternBig(p) {
  return p.pattern.split(/\s+·\s+/).map(way => {
    const m = way.match(/^(.*[^+\s])\s*\(([^+)][^)]*)\)$/);
    return `<div class="gpl-way">${grFormula(m ? m[1] : way)}${m ? `<p>${esc(m[2])}</p>` : ''}</div>`;
  }).join('');
}

/* what the card at the top leads to. With enough characters for questions it is the daily
   lesson, on the point the daily lesson will pick; until then, the next point to read, and
   the characters its questions wait for.
   {p, eyebrow, go, href, more: [href, label], note, lock: [characters]} */
function grUpNext(known) {
  const unread = HZ.gpoints.find(p => !grSeen(p)), pick = grDailyPick();
  if (pick) {
    const { p } = pick, day = Store.load().grammar._daily || {}, on = day.curDay === today() && day.cur === p.id;
    return { p, eyebrow: on ? 'Carry on' : pick.fresh ? 'Up next' : 'Left longest', go: on ? 'Carry on' : 'Start lesson', href: '#/grammar/daily',
      more: !grSeen(p) ? [`#/grammar/${p.id}`, 'Just read it'] : unread ? [`#/grammar/${unread.id}`, 'Read the next point'] : null,
      note: 'A short read, then questions and sentences to make.' };
  }
  const p = unread || HZ.gpoints[0], lock = grLocked(p, known);
  return { p, eyebrow: !unread ? 'Read again' : HZ.gpoints.some(grSeen) ? 'Up next' : 'Start here', go: 'Read', href: `#/grammar/${p.id}`, lock: lock ? lock.chars : [] };
}

/* the next lesson, across the top of the page, its words as pieces of a puzzle */
function grNextCard(n) {
  const { p } = n, ex = p.ex[0], words = ex[0].split('|').filter(w => grHan(w).length), mark = grMarked(p, ex);
  const at = Math.max(0, words.findIndex(w => w.includes(mark) || mark.includes(w)));
  // (what stands on each side, as many whole words as there is room for)
  const near = (ws, most) => { let s = ''; for (const w of ws) { if (s && [...s + w].length > most) break; s = ws.back ? w + s : s + w; } return s; };
  const before = words.slice(0, at).reverse();
  before.back = true;
  const lead = { 'Carry on': 'Carry on with', 'Left longest': 'Bring back', 'Read again': 'Read again:' }[n.eyebrow] || 'Next:';
  const lock = n.lock && n.lock.length ? `<p class="pp-small">To practise it too, learn <span class="han">${zhOne(n.lock.slice(0, 5).join(' '))}</span>${n.lock.length > 5 ? '…' : ''}</p>` : '';
  return ppHero('grammar', { title: 'Grammar', line: `${lead} <span class="han">${esc(p.title.replace(': ', ', '))}</span>`,
    acts: `${ppGo(n.href.slice(1), n.go)}${n.more ? `<a class="pp-soft" href="${n.more[0]}">${n.more[1]}</a>` : ''}`, under: lock,
    art: prArt.own('next', near(before, 2), words[at], near(words.slice(at + 1), 3)) }).replace('</p>', `</p><p class="pp-eg"><span class="han" lang="zh">${zhOne(grJoin(ex[0]))}</span><small>${esc(ex[2])}</small></p>`);
}

/* a point in the list: its name and pattern, an example, and how you stand with it */
function grRow(p, { ready, next, known, level }) {
  const did = Store.load().grammar[p.id] || {}, seen = grSeen(p), n = ready.get(p), lock = n ? null : grLocked(p, known);
  const note = did.runs && did.of ? `Best ${did.best} of ${did.of}` : n ? `${n} ${n === 1 ? 'sentence' : 'sentences'}${seen ? '' : ' ready'}` : '';
  return `<li class="gpl-row${seen ? ' seen' : ''}${p === next ? ' next' : ''}">
    <span class="gpl-num">${HZ.gpoints.indexOf(p) + 1}${seen ? '<span class="sr-only">, read.</span>' : ''}</span>
    <div class="gpl-name"><a class="han" href="#/grammar/${p.id}">${esc(p.title)}</a>${p === next ? ' <span class="gpl-tag">Up next</span>' : ''}
      <p class="han">${level ? `HSK ${p.level} · ` : ''}${esc(p.pattern.replace(/ \([^+)][^)]*\)(?= ·|$)/g, ''))}</p></div>
    <div class="gpl-ex"><p class="han" lang="zh">${grLit(p, grJoin(p.ex[0][0]))}</p><p>${esc(p.ex[0][2])}</p></div>
    <div class="gpl-end">${note ? `<span>${note}</span>` : ''}${
      lock ? `<span>To practise, learn <span class="gpl-need han" lang="zh">${zhOne(lock.chars.slice(0, 4).join(''))}${lock.chars.length > 4 ? '…' : ''}</span></span>` : ''}${
      seen && n ? `<a class="gpl-do" href="#/grammar/${p.id}/practice">Practise<span class="sr-only han"> ${esc(p.title)}</span></a>` : ''}</div></li>`;
}

/* which points the list shows. Kept while the app is open, so coming back from a point finds
   the list as you left it; level null is the next point's */
const grView = { level: null, show: 'all', q: '' };
const GR_SHOW = [['all', 'All'], ['unread', 'To read'], ['ready', 'Ready', ' to practise'], ['read', 'Read']];

/* a point's text to search: its name, pattern and examples, their pinyin without tones or spaces */
const grPlain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const grFindIn = p => grPlain([p.title, p.pattern, ...p.ex.flatMap(ex => [grJoin(ex[0]), toTrad(grJoin(ex[0])), ex[2]])].join('\n'))
  + '\n' + p.ex.map(ex => grPlain(ex[1]).replace(/[^a-z]/g, '')).join('\n');
function grFound(q) {
  const plain = grPlain(q.trim()), pin = plain.replace(/[\s'’]/g, '');
  return HZ.gpoints.filter(p => { const t = grFindIn(p); return t.includes(plain) || t.includes(pin); });
}

function grList() {
  const pts = HZ.gpoints, known = Learn.knownChars(Store.load());
  const ready = new Map(pts.map(p => [p, grReady(p, known).length]));
  const up = grUpNext(known), levels = [...new Set(pts.map(p => p.level))];
  const tests = { all: () => true, unread: p => !grSeen(p), ready: p => ready.get(p) > 0, read: grSeen };
  app.innerHTML = `${grNextCard(up)}
    <div class="gpl-levels" role="group" aria-label="Level">${levels.map(l => {
      const here = pts.filter(p => p.level === l);
      return `<button type="button" data-level="${l}"><b>HSK ${l}</b> <span>${here.filter(grSeen).length}/${here.length}<span class="sr-only"> read</span></span>${ppBar(here.filter(grSeen).length / here.length)}</button>`;
    }).join('')}</div>
    <div class="gpl-bar"><div class="gpl-show" role="group" aria-label="Show">${GR_SHOW.map(([k, name, more]) =>
      `<button type="button" data-show="${k}">${name}${more ? `<span class="gpl-long">${more}</span>` : ''} <span data-n></span></button>`).join('')}</div>
      <label class="wd-q">${mi('search')}
        <input type="search" id="gpl-q" placeholder="Find a pattern, all levels" aria-label="Find a pattern in all levels" value="${esc(grView.q)}" autocomplete="off"></label></div>
    <div class="gpl-list" id="gpl-list"></div>`;

  const list = document.getElementById('gpl-list'), q = document.getElementById('gpl-q');
  const draw = () => {
    const level = grView.level || up.p.level, finding = !!grView.q.trim();
    const here = finding ? grFound(grView.q) : pts.filter(p => p.level === level), rows = here.filter(tests[grView.show]);
    app.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', !finding && +b.dataset.level === level));
    app.querySelectorAll('[data-show]').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.show === grView.show);
      b.querySelector('[data-n]').textContent = here.filter(tests[b.dataset.show]).length;
    });
    const after = finding ? null : levels[levels.indexOf(level) + 1];
    const none = finding && !here.length ? 'Nothing matches that. Try a character, or a word from its meaning.'
      : grView.show === 'ready' ? 'Nothing here is ready yet. Each point opens once you know the characters in one of its sentences.'
        : grView.show === 'unread' ? 'You have read every point here.' : 'You haven’t read any of these yet.';
    list.innerHTML = `${rows.length ? `<ul>${rows.map(p => grRow(p, { ready, next: up.p, known, level: finding })).join('')}</ul>` : `<p class="empty">${none}</p>`}
      ${after ? `<button type="button" class="gpl-after" data-after="${after}">Go to HSK ${after}</button>` : ''}`;
    return rows.length;
  };
  const tell = n => announce(`${n} ${n === 1 ? 'point' : 'points'}`);
  const toLevel = l => { grView.level = l; grView.q = q.value = ''; return draw(); };
  app.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => tell(toLevel(+b.dataset.level))));
  app.querySelectorAll('[data-show]').forEach(b => b.addEventListener('click', () => { grView.show = b.dataset.show; tell(draw()); }));
  q.addEventListener('input', () => { grView.q = q.value; draw(); });
  q.addEventListener('change', () => tell(draw()));
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-after]');
    if (!b) return;
    grView.show = 'all';
    tell(toLevel(+b.dataset.after));
    const on = app.querySelector('.gpl-levels [aria-pressed="true"]');
    on.focus({ preventScroll: true });
    on.scrollIntoView({ block: 'start' });
  });
  draw();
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
  const pureHan = s => /[㐀-鿿]/.test(s) && /^[㐀-鿿？/…\s]+$/.test(s);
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
    // (a + goes with the part after it, so a line never ends on one)
    const plus = i => i > 0 && /^\s*\+\s*$/.test(bits[i]);
    return bits.map((b, i) => plus(i) ? '' : b === '，' ? '<span class="gr-comma">，</span>'
      : plus(i - 1) ? `<span class="gr-join"><span class="gr-plus" aria-hidden="true">+</span>${part(b)}</span>` : part(b)).join('');
  };
  return `<div class="gr-formula han" aria-label="${esc(pattern)}">${pattern.split(/\s+·\s+/)
    .map(w => `<div class="gr-way">${way(w)}</div>`).join('')}</div>`;
}

/* an example's sentence, said: on the recordings, syllable by syllable, or the browser's voice */
const grSayBtn = ex => Sound.canSay()
  ? `<button type="button" class="btn quiet gr-say" data-gr-say="${esc(ex[0].split('|').join(''))}" data-pin="${esc(ex[1].split('|').join(' ').trim())}" aria-label="Hear it">${mi('play', 'at')}</button>` : '';
function grWireSay(root = app) {
  root.querySelectorAll('[data-gr-say]').forEach(b => b.addEventListener('click', () => {
    const text = b.dataset.grSay, han = [...text].filter(isHan).join('');
    if (Store.cfg().audio === 'browser') Sound.speak(text, Store.cfg());
    else Sound.say(han, true, b.dataset.pin);
  }));
}

/* what practice on a point is waiting for: the fewest characters that would open a
   sentence, and how many sentences there are. {chars: [...], opens: n} or null */
function grLocked(p, known = Learn.knownChars(Store.load())) {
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
/* under its explanation: the points either side */
function grPager(p) {
  const i = HZ.gpoints.indexOf(p), prev = HZ.gpoints[i - 1], next = HZ.gpoints[i + 1];
  return `<nav class="gr-pager" aria-label="Grammar points">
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
        <p class="empty">Nothing to practise yet. Learn the characters in a grammar point's sentences first.</p>
        <p class="gr-actions"><a class="btn" href="#/study">Back to Today</a>
          <a class="btn quiet" href="#/grammar">Read the grammar</a></p></section>`;
    return;
  }
  grLesson(pick.p, { daily: true, fresh: pick.fresh });
}

/* a point's explanation, here and in the daily practice (practice.js): the pattern and why
   across the top, as on the Grammar page, with what to do next (act, note); then its examples,
   and the common mistake, wrong and right side by side */
function grExplain(p, { eyebrow, act = '', note = '' }) {
  return `<section class="gpl-next" aria-labelledby="gpx-h">
      <div class="gpl-field">${grPatternBig(p)}</div>
      <div class="gpl-say">
        <div><p class="gpl-eyebrow">${eyebrow}</p><h1 id="gpx-h" class="han">${esc(p.title)}</h1></div>
        <p class="gpl-why gpx-why">${esc(p.why)}</p>
        ${act ? `<div class="gpl-go">${act}</div>` : ''}${note ? `<p class="gpl-note">${note}</p>` : ''}
      </div></section>
    <section class="gpx-part" aria-labelledby="gpx-eg"><h2 id="gpx-eg">Examples</h2>
      <ul class="gpl-list">${p.ex.map(ex => `<li class="gpx-eg">${grSayBtn(ex)}<div>${exampleHtml(ex, p.mark)}</div></li>`).join('')}</ul></section>
    <section class="gpx-part" aria-labelledby="gpx-no"><h2 id="gpx-no">The common mistake</h2>
      <div class="gpl-list gpx-pair">
        <div class="no"><b>${mi('close', 'at lead')}Not this</b><p class="han" lang="zh">${zhOne(p.mistake[0])}</p></div>
        <div class="ok"><b>${mi('tick', 'at lead')}Say this</b><p class="han" lang="zh">${zhOne(p.mistake[1])}</p></div>
        <p>${esc(p.mistake[2])}</p></div></section>`;
}
const grPlace = p => `Point ${HZ.gpoints.indexOf(p) + 1} of ${HZ.gpoints.length}`;
const grGo = (label, at) => at.href ? `<a class="hero-go" href="${at.href}">${label}<span class="hero-key" aria-hidden="true">· Enter</span></a>`
  : `<button type="button" class="hero-go" id="${at.id}">${label}<span class="hero-key" aria-hidden="true">· Enter</span></button>`;
/* the characters to learn first, as tiles to their own pages (the first few, when a point needs many) */
const GR_TILES = 6;
const grLockTiles = (chars, says) => `<div class="gpl-lock"><span>${says}</span>${chars.slice(0, chars.length > GR_TILES + 1 ? GR_TILES : chars.length).map(c =>
  `<a class="han" lang="zh" href="#/character/${encodeURIComponent(c)}" aria-label="Learn ${esc(c)}">${zhOne(c)}</a>`).join('')}${chars.length > GR_TILES + 1 ? `<span>and ${chars.length - GR_TILES} more</span>` : ''}</div>`;

/* daily: as today's lesson (fresh: a point not read before); else from the point's own page.
   start: the step to open at, 1 for straight to the questions */
function grLesson(p, { daily = false, fresh = false, start = 0 } = {}) {
  const ready = grReady(p).length, sets = ready ? grLessonSets(p) : { choose: [], write: [] };
  const crumb = daily ? '<a href="#/practice">Practice</a> / Daily grammar'
    : `<a href="#/grammar">Grammar</a> / <span class="han">${esc(p.title)}</span>`;
  const steps = [{ name: 'Grammar' }, { name: 'Multiple choice', round: sets.choose }, { name: 'Sentences', round: sets.write }]
    .filter(s => !s.round || s.round.length);
  const missedAll = new Set();

  const stepNav = (at, cls) => `<nav class="${cls}" aria-label="Lesson steps">${steps.map((s, i) => `<button type="button" data-step="${i}" class="${i === at ? 'on' : ''}"${
      i === at ? ' aria-current="step"' : ''}>${s.done ? mi('tick', 'at lead') + '<span class="sr-only">Done: </span>' : ''}${s.name}</button>`).join('')}</nav>`;
  /* the card a step's questions are asked on, the steps in its foot, as a lesson has */
  const card = (at, band, tag) => `<div class="grl">${deck(`<div class="lx-band grammar">${band}<span class="lx-kind">Grammar</span></div>`, '',
    stepNav(at, 'lx-tabs'), `<span class="dk-stage">${tag}</span>`, 'rk')}</div>`;
  const wireSteps = at => app.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => { if (+b.dataset.step !== at) go(+b.dataset.step); }));

  /* past the explanation: it is read, and this is today's point until it is finished */
  const begun = () => {
    if (!daily) return;
    grMarkRead(p);
    const d = Store.load();
    d.grammar._daily = { ...d.grammar._daily, cur: p.id, curDay: today(), ...(fresh ? { newDay: today() } : {}) };
    Store.save();
  };

  const learn = () => {
    const after = HZ.gpoints[HZ.gpoints.indexOf(p) + 1], lock = ready ? null : grLocked(p);
    const n = (k, one, many) => `${k} ${k === 1 ? one : many}`, them = lock && lock.chars.length === 1 ? 'it' : 'them';
    const what = { 'Multiple choice': k => `${k} multiple choice`, Sentences: k => n(k, 'sentence to write', 'sentences to write') };
    const act = steps[1] ? { act: grGo('Start the questions', { id: 'gr-start' }), note: `${steps.slice(1).map(s => what[s.name](s.round.length)).join(', then ')}.` }
      : { act: `${after && !daily ? grGo('Next point', { href: `#/grammar/${after.id}` }) : ''}${lock ? grLockTiles(lock.chars, 'To practise this, learn') : ''}`,
        note: lock ? `Learn ${them} in lessons, or mark ${them} Known, to open ${n(lock.opens, 'practice sentence', 'practice sentences')}.` : '' };
    app.innerHTML = `<div class="gpx-top"><p class="crumb">${crumb}</p>${steps[1] ? stepNav(0, 'gpx-steps') : ''}</div>
      ${grExplain(p, { eyebrow: `${daily ? (fresh ? 'New today · ' : 'Again · ') : ''}HSK ${p.level} · ${grPlace(p)}`, ...act })}
      ${daily ? '' : grPager(p)}`;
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
  const missed = [], res = [];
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
    const head = `${(typeof opts.head === 'function' ? opts.head(at, res, round.length) : opts.head) || `<p class="crumb">${crumb}</p>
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
      res.push(ok);
      const now = app.querySelector('.pq-head + .rv-segs .now');
      if (now) now.className = ok ? 'ok' : 'bad';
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
      missed.splice(missed.indexOf(x), 1); right++; res[res.length - 1] = true;
      const seg = [...app.querySelectorAll('.pq-head + .rv-segs .bad')].pop();
      if (seg) seg.className = 'ok';
      if (x.prac) pracPut(x.prac, was);        // (as if it had not been missed)
      log(true);
      const when = app.querySelector('#gr-result .prac-when');
      if (when) when.outerHTML = pracWhen(x.prac);
    };

    /* a listening question: said as it comes up, and again on a press; x.slow says it slowly */
    const listenRow = then => `<div class="gr-listen-row"><button type="button" class="gr-listen" id="gr-listen" aria-label="Play it again">
            ${mi('play')}</button>
            ${x.slow ? '<button type="button" class="btn quiet" id="gr-slow">Slowly <kbd class="gr-key in-btn" aria-hidden="true">S</kbd></button>' : ''}
            <span class="small muted">Listen${then}. <span class="ph-keys"><kbd class="gr-key">R</kbd> plays it again</span></span></div>`;
    /* the same on a card of its own (x.card, whole sentences: listen.js): the sound is the question */
    const listenCard = (icon, prompt) => ppAsk('listen', `<div class="pq-sound">${ppWave(24, 2.1)}<button type="button" class="gr-listen" id="gr-listen" aria-label="Play it again">${mi('play')}</button>${ppWave(24, 2.1)}</div>
        ${x.slow ? '<p class="pq-slow"><button type="button" id="gr-slow">Slowly</button></p>' : ''}`, icon, prompt);
    const ex = x.card ? 'gr-ex pq-ex' : 'card gr-ex';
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
      app.innerHTML = `${head}<section class="${ex}">
        ${x.card ? listenCard('book', 'Meaning') : `<p class="gr-en">${esc(x.en)}</p>`}
        ${x.card ? '' : x.play ? listenRow(x.ask ? '' : ', then choose') : x.big ? `<p class="gr-sentence han ph-prompt">${zhOne(x.big)}${x.bigPin ? `<small>${esc(x.bigPin)}</small>` : ''}</p>` : ''}
        ${x.ask ? `<p class="muted">${esc(x.ask)}</p>` : ''}
        <div class="gr-spots" id="gr-opts">${opts.map((o, i) => `<button type="button" class="gr-spot${x.han ? ' han' : ' ph-en'}" data-i="${i}">${key(i)}${x.han ? zhOne(o.text) : esc(o.text)}</button>`).join('')}</div>
        <div id="gr-result" hidden aria-live="polite"></div></section>`;
      const box = document.getElementById('gr-opts');
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        // (the right one, and the one you chose if it isn't: the rest only step back)
        box.querySelectorAll('button').forEach(o => { o.disabled = true; if (opts[+o.dataset.i].ok) o.classList.add('ok'); else if (o === b) o.classList.add('no'); });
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
        box.querySelectorAll('button').forEach(o => { o.disabled = true; if (o.dataset.s === x.right) o.classList.add('ok'); else if (o === b) o.classList.add('no'); });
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
      app.innerHTML = `${head}<section class="${ex}">
        ${x.card ? listenCard('piece', 'Sentence') : `<p class="gr-en">${esc(x.en)}</p>${x.play ? listenRow('') : ''}`}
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
function grRetry(missed, crumb, back, opts) {
  grRun(shuffle(missed.slice()), `${crumb} / Again`, (right, still) => {
    app.innerHTML = `<p class="crumb">${crumb} / Again</p>
      <section class="card gr-done"><h1>${right} of ${missed.length}</h1>
        <p class="muted">${still.length ? 'Nearly there.' : missed.length === 1 ? 'Right this time.' : 'All of them right this time.'}</p>
        ${grMissesHtml(still)}
        <p class="gr-actions">${back}</p></section>`;
    const again = document.getElementById('gr-misses');
    if (again) again.addEventListener('click', () => grRetry(still, crumb, back, opts));
    window.scrollTo(0, 0);
  }, opts);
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
