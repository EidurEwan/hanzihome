/* practice.js — the Practice page (#/practice) and the daily practice (#/practice/today).
 *
 * The daily practice is one short session, as long as you choose (5, 10 or 15 minutes):
 *   Bring back  things you practised before, mixed together: grammar, phrases, look-alikes,
 *               word sets, sentences by ear, English to Chinese, tones, and a character or word you keep missing in reviews. What is
 *               due comes first (prac.js).
 *   Learn       one new grammar point, or a few phrases, by turns.
 *   Use         sentences to write: with what you just learned, then with older points.
 * The questions are the exercises of each kind's own page, asked one at a time.
 *
 * The page has today's session at the top and every kind of practice under it, by skill.
 *
 * Today's session so far is Store.data.prac._day = {day, kind, b, u, keys, learned, part, miss,
 * secs, fin}: b and u are [right first time, asked] in Bring back and Use; kind is what was
 * learned last, g or p; part, the phrases learned so far when you left in the middle.
 * Needs prac.js, and the files of each kind of practice. */

'use strict';

/* ---- the schedule, kept in the store ---- */

/* one practised before there was a schedule: worked out from what its own page noted */
function pracGuess(key) {
  const d = Store.load(), id = key.slice(2);
  if (key[0] === 'g') { const g = d.grammar[id]; return g && g.runs ? Prac.guess(g.best, g.of, g.last) : null; }
  if (key[0] === 'p') { const p = d.phrases[id]; return p && p.learned ? Prac.start(p.learned) : null; }
  if (key[0] === 'l' || key[0] === 'w') { const x = (key[0] === 'l' ? laStats() : nsStats())[id]; return x ? Prac.guess(x[0], x[0] + x[1], x[2]) : null; }
  if (key[0] === 't') {
    const e = d.tones['ear:' + id];
    return e && e[1] ? Prac.guess(e[0], e[1], Math.max(0, ...Object.keys(TN_KINDS).map(k => (d.tones[k] && d.tones[k].last) || 0))) : null;
  }
  return null;
}
const pracGet = key => Store.load().prac[key] || pracGuess(key);
/* an answer: moves when it comes back. Returns how it was, for pracPut to put back */
function pracLog(key, ok) {
  const d = Store.load(), was = d.prac[key];
  d.prac[key] = Prac.next(was || pracGuess(key), ok, Date.now());
  Store.save();
  return was;
}
function pracPut(key, was) {
  const d = Store.load();
  if (was) d.prac[key] = was; else delete d.prac[key];
}
const pracWhen = key => {
  const e = Store.load().prac[key];
  return e ? `<p class="small muted prac-when">Comes back ${Prac.when(e.due, Date.now())}</p>` : '';
};

/* ---- today's session ---- */

const DP_SIZE = { 5: [5, 2, 2], 10: [9, 5, 3], 15: [14, 8, 5] };   // minutes: [bring back, use, new phrases]
const DP_LEN = 'hanzihome.practiceLen';
const dpLen = () => (DP_SIZE[ls.get(DP_LEN)] ? ls.get(DP_LEN) : 10);
const DP_KIND = {
  g: { name: 'Grammar', band: 'grammar' }, p: { name: 'Phrases', band: 'phrase' }, l: { name: 'Look-alikes', band: 'char' },
  w: { name: 'Choose the word', band: 'sound' }, s: { name: 'Listening', band: 'sound' }, r: { name: 'Recall', band: 'word' },
  b: { name: 'Sentences', band: 'grammar' }, m: { name: 'Sentences', band: 'grammar' }, t: { name: 'Tones', band: 'sound' }, k: { name: 'From reviews', band: 'word' },
};
let dpState = null;       // the session on screen: {back: [key], learn, use: [{key, x}], again}

const dpNeed = () => Promise.all([optional(need.gpoints()), optional(need.phrases()), optional(need.structures()), optional(laNeed()), optional(nsNeed()),
  optional(need.tones()), optional(need.audio())]);

function dpDay() {
  const r = Store.load().prac._day || {};
  return r.day === today() ? r : { day: today(), kind: r.kind, b: [0, 0], u: [0, 0], keys: [], learned: [], part: [], miss: [], secs: 0 };
}
function dpSave(r) { Store.load().prac._day = r; Store.save(); }

/* the grammar points you have practised, that have a question you can read */
const dpSeen = p => { const d = Store.load(); return !!(d.prac['g:' + p.id] || (d.grammar[p.id] && d.grammar[p.id].runs)); };
const dpPoints = () => (HZ.gpoints || []).filter(p => dpSeen(p) && grReady(p).length);

/* everything there is to bring back, a list a kind: [{key, e}] (e null: never asked) */
function dpKinds() {
  const d = Store.load(), row = key => ({ key, e: pracGet(key) }), known = laKnown();
  const rank = c => (HZ.index[c] || [])[0] || 1e9;
  const looks = HZ.lookalike ? [...known].filter(c => laKnownLike(c, known).length).sort((a, b) => rank(a) - rank(b)) : [];
  const recall = rcPool(), heard = lsPool(), lsKeys = lsReady(heard) ? heard.map(s => 's:' + s.id) : [];
  return {
    g: dpPoints().map(p => row('g:' + p.id)),
    p: HZ.phrases ? phUnits().filter(phLearned).map(u => row('p:' + u.id)) : [],
    s: lsKeys.map(row),
    b: stKeys().map(row),
    m: stKeys(true).map(row),
    r: rcReady(recall) ? recall.map(k => row('r:' + k)) : [],
    l: looks.map(c => row('l:' + c)),
    w: (HZ.nearsyn || []).filter(s => s.w.every(([w]) => [...w].every(c => known.has(c)))).map(s => row('w:' + s.id)),
    t: HZ.tones ? [1, 2, 3, 4].map(t => row('t:' + t)) : [],
    // what you keep missing in reviews (not what you got right here lately)
    k: wkItems().filter(k => ['char', 'word'].includes(d.items[k].kind || 'char') && !(Date.now() - d.weak[k] < Learn.WEAK_REST))
      .map((k, i) => ({ key: 'k:' + k, e: { n: 0, t: 0, due: i } })),
  };
}

/* what to learn: a grammar point or a few phrases, whichever it wasn't last time.
   {point}, {pattern, cat} or {units, cat}, or null with nothing left. The patterns and the
   phrases said whole take turns */
function dpLearnPick(r, len) {
  const point = (HZ.gpoints || []).find(p => {
    if (dpSeen(p) || !grReady(p).length) return false;
    const s = grLessonSets(p);
    return s.choose.length + s.write.length >= 3 && s.write.length;
  });
  const left = c => c.units.filter(u => !phLearned(u));
  const cats = (HZ.phrases || []).filter(c => left(c).length), cat = cats.find(c => left(c).length < c.units.length) || cats[0];
  const units = cat ? left(cat).slice(0, Math.max(0, DP_SIZE[len][2] - r.part.length)).map(u => ({ ...u, cat: cat.id })) : [];
  const byPhrase = units.length && (r.part.length || r.kind === 'g' || !point);
  const pattern = !r.part.length && (r.kind === 'g' || !point) && !pnLast() && pnNext();
  if (pattern) return { pattern, cat: HZ.phrases.find(c => c.id === pattern.cat) };
  return byPhrase ? { units, cat } : point ? { point } : null;
}

/* the sentences to use: up to three in five with what is learned today, the rest with older
   points, those left longest first; then phrases to put together, if there are too few */
function dpUse(n, keys, back) {
  if (n <= 0) return [];
  const known = Learn.knownChars(Store.load()), out = [], used = new Set();
  const add = (key, x) => {
    const zh = x && x.full && grZh(x);
    if (!x || used.has(zh) || out.length >= n) return false;
    used.add(zh); out.push({ key, x: { ...x, prac: key } });
    return true;
  };
  const writes = p => grWriteAll(p).filter(x => grHan(grZh(x)).every(c => known.has(c)));
  const together = u => (u.pat ? pnSay(u, pnPick(u)) : phExercises(u, phUnits()).find(x => x.kind === 'order'));
  const most = Math.ceil(n * 0.6), fresh = [];
  for (const key of keys) {
    const id = key.slice(2);
    if (key[0] === 'g') { const p = HZ.gpoints.find(x => x.id === id); if (p) writes(p).slice(0, most).forEach(x => fresh.push([key, x])); }
    else { const u = phUnits().find(x => x.id === id); if (u) fresh.push([key, together(u)]); }
  }
  fresh.slice(0, most).forEach(f => add(...f));
  const lastAsked = p => (back.includes('g:' + p.id) ? 1e15 : 0) + ((pracGet('g:' + p.id) || {}).t || 0);
  const older = dpPoints().filter(p => !keys.includes('g:' + p.id)).sort((a, b) => lastAsked(a) - lastAsked(b));
  for (let pass = 0; pass < 3 && out.length < n; pass++) for (const p of older) {
    if (out.length >= n) break;
    const x = shuffle(writes(p)).find(y => !used.has(grZh(y)));
    if (x) add('g:' + p.id, x);
  }
  fresh.slice(most).forEach(f => add(...f));
  if (HZ.phrases && out.length < n) for (const u of shuffle(phUnits().filter(phLearned))) add('p:' + u.id, together(u));
  return out;
}

/* what is left of today's session, from what is noted of it */
function dpPlan(len = dpLen()) {
  const r = dpDay(), size = DP_SIZE[len], learnt = r.learned.length > 0;
  // (the kinds left longest first, so that a short session doesn't always leave out the same ones)
  const lastOf = l => Math.max(0, ...l.map(x => (x.e && x.e.t) || 0));
  const back = learnt || r.u[1] ? [] : Prac.pick(Object.entries(dpKinds()).sort((a, b) => lastOf(a[1]) - lastOf(b[1])).map(([k, l]) => (k === 'k' ? l.slice(0, len === 5 ? 1 : len === 10 ? 2 : 3) : l)),
    size[0] - r.b[1], Date.now(), new Set(r.keys));
  const learn = learnt || r.u[1] ? null : dpLearnPick(r, len);
  const keys = learn ? (learn.point ? ['g:' + learn.point.id] : learn.pattern ? ['p:' + learn.pattern.id] : learn.units.map(u => 'p:' + u.id)) : r.learned;
  return { len, back, learn, use: dpUse(size[1] - r.u[1], keys, back) };
}

/* the question for a key, as its own kind of practice asks it: {key, x} for grRun, or
   {key, la}, {key, ns}, {key, tn}. null when there is none to ask */
function dpQuestion(key) {
  const id = key.slice(2), known = laKnown(), any = l => l[Math.floor(Math.random() * l.length)];
  if (key[0] === 'g') {
    const p = HZ.gpoints.find(x => x.id === id), e = pracGet(key);
    if (!p) return null;
    const choose = grReady(p).filter(x => x.kind), write = grWriteAll(p).filter(x => grHan(grZh(x)).every(c => known.has(c)));
    // (picking a word at first; once it has stuck a while, the whole sentence)
    const x = any(!write.length || (choose.length && (!e || e.n < 2)) ? choose : write);
    return x ? { key, x: { ...x, prac: key } } : null;
  }
  if (key[0] === 'p') {
    const u = phUnits().find(x => x.id === id), learned = phUnits().filter(phLearned);
    const x = u && any(phExercises(u, learned.length > 3 ? learned : phUnits()));
    return x ? { key, x } : null;
  }
  if (key[0] === 'r') { const x = rcQuestion(id); return x ? { key, x } : null; }
  if (key[0] === 's') { const x = lsAsk(id); return x ? { key, x } : null; }
  if (key[0] === 'b' || key[0] === 'm') { const x = stAsk(key); return x ? { key, x } : null; }
  if (key[0] === 'l') return HZ.lookalike && known.has(id) && laKnownLike(id, known).length ? { key, la: laQuestion(id, known) } : null;
  if (key[0] === 'w') {
    const set = nsSet(id);
    return set ? { key, ns: { set, q: any(set.q), opts: shuffle(set.w.map(x => x[0])) } } : null;
  }
  if (key[0] === 't') return HZ.tones ? { key, tn: tnRoundFocus(1, [+id], HZ.tones.syl)[0] } : null;
  const items = Store.load().items, it = items[id];
  if (!it) return null;
  const mean = primary(it), wrong = phOthers(shuffle(Object.values(items).filter(o => o !== it && o.stage >= 1 && o.kind === it.kind).map(primary)).filter(Boolean), mean, 3);
  if (!mean || wrong.length < 2) return null;
  return { key, x: { kind: 'choose', point: PH_POINT, full: [itemText(id), it.pin || '', mean], en: 'What does this mean?', big: itemText(id),
    options: [{ text: mean, ok: true }, ...wrong.map(text => ({ text }))],
    noted(ok) {
      if (dpState && dpState.again) return;
      const d = Store.load();
      if (ok) d.weak[id] = Date.now(); else delete d.weak[id];     // (as Weak spots does)
      Store.save();
    } } };
}

/* what a missed question was about, for the list at the end */
function dpAbout({ key, x, la, ns, tn }) {
  if (x) return { key, zh: grZh(x), en: x.full[2] };
  if (la) return { key, zh: la.t, en: `${laPin(la.t)}, ${laMean(la.t)}` };
  if (ns) return { key, zh: ns.q[0].replace('_', ns.q[1]), en: ns.q[2] };
  return { key, pin: tnWrite(tn.lets, tn.tones), en: `${TN_NAMES[tn.tones[0]].replace(/^./, c => c.toUpperCase())} tone` };
}

/* the top of every step: a way out, and how far through each part */
function dpHead(stage) {
  const r = dpDay(), s = dpState;
  if (s.again) return practiceHead('The ones you missed', s.at, s.of, s.res, '#/practice');
  const parts = [['Bring back', r.b[1], r.b[1] + s.back.length], ['Learn', stage > 1 ? 1 : 0, s.learn || r.learned.length ? 1 : 0], ['Use', r.u[1], r.u[1] + s.use.length]];
  const all = parts.reduce((n, p) => n + p[2], 0), at = parts.reduce((n, p) => n + p[1], 0);
  return `<div class="dp-head"><a class="rv-icon" href="#/practice" aria-label="Leave. What you've done is kept" title="Leave. What you've done is kept"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>
    <div class="dp-parts" role="img" aria-label="${parts[stage][0]}. Step ${Math.min(all, at + 1)} of ${all}">${parts.map(([name, done, of], i) => !of ? '' : `<div class="dp-part${i === stage ? ' on' : ''}" style="--n:${of === 1 ? 1.8 : of}">
      <div>${Array.from({ length: of }, (_, k) => `<i class="${k < done ? 'done' : k === done && i === stage ? 'now' : ''}"></i>`).join('')}</div><span>${name}</span></div>`).join('')}</div></div>`;
}

/* ask one question; done(right) once you go on from it */
function dpAsk(q, stage, done) {
  const head = dpHead(stage), K = DP_KIND[q.key[0]], shown = Date.now();
  const e = pracGet(q.key), days = e && e.t ? -Prac.daysTo(e.t, shown) : null;
  const end = ok => done(ok, Math.min(90, (Date.now() - shown) / 1000));
  if (q.la) {
    laState = { qs: [q.la], i: 0, right: 0, missed: [], answered: null, head, onDone: s => { laState = null; end(s.right > 0); } };
    drawLookalike();
  } else if (q.ns) {
    nsState = { qs: [q.ns], i: 0, right: 0, missed: [], answered: null, res: [], head, onDone: s => { nsState = null; end(s.right > 0); } };
    drawChoose();
  } else if (q.tn) {
    tnRun('single', [q.tn], '', right => end(right > 0), { head, last: 'Next' });
  } else {
    const x = q.x, tag = x.tag ? x.tag : x.play ? 'Listen' : x.kind === 'choose' ? ( x.han ? 'Choose the reply' : 'Choose the meaning')
      : { gap: 'Fill the gap', spot: 'Which is right?', order: 'Put it in order', custom: 'Say it in Chinese' }[x.kind];
    const foot = q.key[0] === 'k' ? 'You keep missing this in reviews' : dpDay().learned.includes(q.key) ? 'From today’s lesson'
      : days === null ? 'New to your practice' : days < 1 ? 'Seen earlier today' : days === 1 ? 'Last seen yesterday' : `Last seen ${days} days ago`;
    grRun([x], '', right => end(right > 0), {
      head, last: 'Next',
      top: () => `<div class="grl dp-card">${deck(`<div class="lx-band ${K.band}"><div class="grl-q"></div><span class="lx-kind">${K.name}</span></div>`, '',
        `<span class="dp-foot">${foot}</span>`, `<span class="dk-stage">${tag}</span>`)}</div>`,
      drawn: () => app.querySelector('.grl-q').append(...app.querySelectorAll('.gr-ex :is(.gr-en, .gr-sentence, .grd-what, .grd-frame)')),
    });
  }
  window.scrollTo(0, 0);
}

/* on to whatever comes next: a question to bring back, the new thing, a sentence, the end */
function dpNext() {
  const s = dpState;
  if (s.again) {
    const q = s.back.shift();
    if (!q) { dpState = null; return dpDone(); }
    return dpAsk(q, 0, ok => { s.at++; s.res.push(ok); dpNext(); });
  }
  const part = s.back.length ? 'b' : s.learn ? null : s.use.length ? 'u' : '';
  if (part === null) return dpLearn();
  if (!part) {
    const r = dpDay();
    r.fin = Date.now();
    dpSave(r); dpState = null;
    return dpDone();
  }
  const list = part === 'b' ? s.back : s.use, q = part === 'b' ? dpQuestion(list[0]) : list[0];
  if (!q) { list.shift(); return dpNext(); }
  dpAsk(q, part === 'b' ? 0 : 2, (ok, secs) => {
    const r = dpDay();
    list.shift();
    r[part] = [r[part][0] + (ok ? 1 : 0), r[part][1] + 1];
    r.keys = [...new Set([...r.keys, q.key])];
    if (!ok) r.miss = [...r.miss.filter(m => m.key !== q.key), dpAbout(q)];
    r.secs += secs;
    dpSave(r);
    dpNext();
  });
}

function dpLearn() {
  const s = dpState, { point: p, pattern, units, cat } = s.learn, shown = Date.now(), head = dpHead(1);
  const learned = (keys, kind) => {
    const r = dpDay();
    Object.assign(r, { learned: keys, part: [], kind, secs: r.secs + Math.min(240, (Date.now() - shown) / 1000) });
    dpSave(r);
    s.learn = null;
    dpNext();
  };
  if (pattern) return pnLesson(pattern, { head, done: ok => learned(ok ? ['p:' + pattern.id] : [], 'p') });
  if (!p) {
    const before = dpDay().part;
    return phLearn(cat, { batch: units, head, done: us => learned([...before, ...us.map(u => 'p:' + u.id)], 'p'),
      each: u => { const r = dpDay(); r.part = [...r.part, 'p:' + u.id]; dpSave(r); } });
  }
  app.innerHTML = `${head}
    <div class="grl">${deck(`<div class="lx-band grammar">${grTitle(p)}<span class="lx-kind">Grammar</span></div>`, '',
      `<span class="dp-foot">Point ${HZ.gpoints.indexOf(p) + 1} of ${HZ.gpoints.length}</span>`, '<span class="dk-stage">New today</span>')}</div>
    <div class="lx-body"><div class="lx-main lt-tiles">${grTiles(p)}
      <p class="gr-actions lt-after"><button type="button" class="btn" id="dp-use">${s.use.length ? 'Now use it' : 'Got it'} ›</button></p></div></div>`;
  grWireSay();
  const on = document.getElementById('dp-use');
  on.addEventListener('click', () => {
    grMarkRead(p);
    Store.load().prac['g:' + p.id] = Prac.start(Date.now());
    learned(['g:' + p.id], 'g');
  });
  on.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

const dpMins = secs => { const n = Math.max(1, Math.round(secs / 60)); return `${n} minute${n > 1 ? 's' : ''}`; };
const dpCount = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][n] || String(n);
const PR_SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PR_ICO = {
  back: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.500h4.500"/>', learn: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  write: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', build: '<path d="M4 7h7v4H4zM13 7h7v4h-7zM8 15h8v4H8z"/>',
  listen: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
  apart: '<rect x="3.5" y="3.5" width="11" height="11" rx="2"/><path d="M9.5 18.5v.5a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 19 9.500h-.5"/>',
  sentence: '<path d="M4 6h16M8 12h12M12 18h8"/><path d="M4 6v6h4M8 12v6h4"/>',
  recall: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  go: '<path d="m9 5 7 7-7 7"/>',
};
const prIco = (name, colour) => `<span class="ico ${colour}">${PR_SVG(PR_ICO[name])}</span>`;

/* what a key is, in a few characters, for a chip */
function dpChip(key) {
  const id = key.slice(2);
  const han = t => `<span class="han">${zhOne(t)}</span>`;
  let body = '';
  if (key[0] === 'g') body = han((HZ.gpoints.find(p => p.id === id) || { mark: [''] }).mark[0]);
  else if (key[0] === 'p') {
    const u = phUnits().find(x => x.id === id), t = u && u.pat ? pnText(u) : u ? phZh(u.ex).replace(/[，。！？、\s]/g, ' ').trim() : '';
    body = han([...t].length > (u && u.pat ? 9 : 7) ? [...t].slice(0, 6).join('') + '…' : t);
  } else if (key[0] === 'l') body = `${han(id)} ${han(laKnownLike(id, laKnown())[0] || '')}`;
  else if (key[0] === 'w') body = (nsSet(id) || { w: [] }).w.slice(0, 2).map(x => han(x[0])).join(' ');
  else if (key[0] === 't') body = tnShape(+id);
  else if (key[0] === 'r') { const m = primary(Store.load().items[id] || {}); body = esc(m.length > 16 ? m.slice(0, 15).trim() + '…' : m); }
  else if (key[0] === 'b' || key[0] === 'm') body = esc((stFrame(id) || {}).short || '');
  else if (key[0] === 's') body = `${PR_SVG(PR_ICO.listen)}Listen`;       // (neither shows the Chinese: that would give it away)
  else body = `<span class="han">${itemHtml(id)}</span>`;
  return `<span class="dp-chip k-${key[0]}">${body}</span>`;
}

/* the end of the session (and what #/practice/today shows for the rest of the day) */
function dpDone() {
  const r = dpDay(), now = Date.now(), right = r.b[0] + r.u[0], of = r.b[1] + r.u[1];
  const dues = [...new Set([...r.keys, ...r.learned])].map(pracGet).filter(Boolean).map(e => e.due), rows = Prac.spread(dues, now), top = Math.max(...rows.map(x => x[1]));
  const part = (ico, colour, big, small) => `<div class="dp-tile dp-sum">${prIco(ico, colour)}<span><b>${big}</b><small>${small}</small></span></div>`;
  const kind = r.learned[0] && r.learned[0][0], point = kind === 'g' && HZ.gpoints.find(p => p.id === r.learned[0].slice(2));
  app.innerHTML = `<div class="dp-wrap"><div class="dp-title"><h1>That's today's practice</h1>
      <p>${of ? `${right} of ${of} right first time, in ${dpMins(r.secs)}` : 'All done'}</p></div>
    <div class="dp-row">
      ${r.b[1] ? part('back', 'sky', `${r.b[0]} of ${r.b[1]}`, 'Brought back') : ''}
      ${r.learned.length ? part('learn', 'mint', `${r.learned.length} new`, point ? `Learned: <span class="han">${esc(point.mark[0])}</span>` : `Phrase${r.learned.length > 1 ? 's' : ''} learned`) : ''}
      ${r.u[1] ? part('write', 'pink', `${r.u[0]} of ${r.u[1]}`, 'Sentences used') : ''}</div>
    <div class="dp-row">
      ${r.miss.length ? `<section class="dp-tile"><h2>${dpCount(r.miss.length)} to see again</h2><ul class="dp-miss">${r.miss.map(m => `<li><div>
        ${m.zh ? `<p class="han">${zhOne(m.zh)}</p>` : `<p>${esc(m.pin)}</p>`}<small>${esc(m.en)}</small></div><span class="dp-chip k-${m.key[0]}">${DP_KIND[m.key[0]].name}</span></li>`).join('')}</ul></section>` : ''}
      ${rows.length ? `<section class="dp-tile"><h2>When ${dues.length === 1 ? 'it comes' : `these ${dues.length} come`} back</h2><dl class="dp-when">${rows.map(([label, n]) =>
        `<dt>${label}</dt><dd class="bar" aria-hidden="true"><i style="width:${Math.round(100 * n / top)}%"></i></dd><dd>${n}</dd>`).join('')}</dl></section>` : ''}</div>
    <p class="dp-acts"><a class="btn" href="#/practice">Back to Practice</a>
      ${r.miss.length ? `<button type="button" class="btn quiet" id="dp-miss">Practise the ${r.miss.length === 1 ? 'one' : dpCount(r.miss.length).toLowerCase()} I missed</button>` : ''}</p></div>`;
  const again = document.getElementById('dp-miss');
  if (again) again.addEventListener('click', () => {
    const qs = r.miss.map(m => dpQuestion(m.key)).filter(Boolean);
    if (!qs.length) return;
    dpState = { again: true, back: qs, at: 0, of: qs.length, res: [] };
    dpNext();
  });
  window.scrollTo(0, 0);
}

async function pageDaily() {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await dpNeed();
  if (!_live()) return;
  nsState = null;
  if (dpDay().fin) { dpState = null; return dpDone(); }
  dpState = dpPlan();
  dpNext();
}

/* ---- the page ---- */

async function pagePractice() {
  const _live = stillHere();
  app.innerHTML = LOADING;
  await dpNeed();
  if (_live()) drawPractice();
}

/* the days this week you practised anything: from when each thing was last asked, a point
   read, a phrase learned, a sentence written */
function practiceWeek() {
  const d = Store.load(), now = new Date(), dow = (now.getDay() + 6) % 7, monday = Prac.inDays(+now, -dow), week = Array(7).fill(false);
  const times = [...Object.entries(d.prac).filter(([k]) => k[0] !== '_').map(([, e]) => e.t),
    ...Object.entries(d.grammar).filter(([k]) => k[0] !== '_').flatMap(([, v]) => [v.last, v.read]),
    ...Object.values(d.phrases).flatMap(v => [v.last, v.learned]), ...Object.values(d.tones).map(v => v && v.last), ...Object.values(d.weak),
    ...Object.values(laStats()).map(x => x[2]), ...Object.values(nsStats()).map(x => x[2]), ...wrLog().map(x => x.at)];
  for (const t of times) { const i = t ? Prac.daysTo(t, monday) : -1; if (i >= 0 && i < 7) week[i] = true; }
  return { week, dow, days: week.filter(Boolean).length };
}

/* today's session, at the top: how long, and what it has in it */
function prToday() {
  const r = dpDay(), len = dpLen();
  if (r.fin) return `<section class="dp-today" aria-labelledby="dp-h"><div class="dp-side"><div class="dp-main done">
      <span class="dp-tick">${PR_SVG(PR_ICO.check)}</span><h2 id="dp-h">Done for today</h2><p>${r.b[0] + r.u[0]} of ${r.b[1] + r.u[1]} right first time</p></div>
      <a class="dp-start" href="#/practice/today">See how it went</a></div>
    <div class="dp-side dp-more"><h3>Fancy more?</h3><p class="muted">Pick a skill below, or do another round, with different things in it.</p>
      <p><button type="button" class="btn quiet" id="dp-another">Another round</button></p></div></section>`;
  const p = dpPlan(len), done = r.b[1] + r.u[1], left = p.back.length + p.use.length, now = Date.now();
  // (shorter than chosen when there is too little yet to fill it)
  const mins = Math.max(1, Math.round(len * Math.min(1, (left + (p.learn ? 2 : 0)) / (DP_SIZE[len][0] + DP_SIZE[len][1] + (p.learn ? 2 : 0)))));
  const due = p.back.filter(k => { const e = pracGet(k); return k[0] === 'k' || (e && e.due <= now); }).length;
  const step = (ico, colour, name, count, line, chips) => `<li>${prIco(ico, colour)}<div><b>${name}<span>${count}</span></b><p>${line}</p>${chips ? `<div class="dp-chips">${chips}</div>` : ''}</div></li>`;
  const L = p.learn && p.learn.pattern ? { ...p.learn, units: [p.learn.pattern] } : p.learn, one = L && L.units && L.units.length === 1;
  // (one of each kind, for the chips)
  const kinds = p.back.filter((k, i) => p.back.findIndex(x => x[0] === k[0]) === i).slice(0, 5);
  return `<section class="dp-today" aria-labelledby="dp-h"><div class="dp-side"><div class="dp-main">
      <h2 id="dp-h">Today's practice</h2>
      <p>${done || r.learned.length ? `${left} question${left === 1 ? '' : 's'} to go` : `${left} questions${L ? ' and something new' : ''}, about ${dpMins(mins * 60)}`}</p>
      <div class="dp-len" role="group" aria-label="How long">${Object.keys(DP_SIZE).map(n => `<button type="button" data-len="${n}" aria-pressed="${+n === len}">${n} min</button>`).join('')}</div></div>
      <a class="dp-start hero-go" href="#/practice/today">${done || r.learned.length ? 'Carry on' : 'Start'}</a></div>
    <ol class="dp-side dp-steps">
      ${p.back.length ? step('back', 'sky', 'Bring back', due === p.back.length ? `${due} due` : `${p.back.length} question${p.back.length > 1 ? 's' : ''}`,
        due ? 'Things you practised before, mixed together' : 'A mix to start your practice off', kinds.map(dpChip).join(''))
        : r.b[1] ? step('check', 'mint', 'Bring back', 'Done', `${r.b[0]} of ${r.b[1]} right`) : ''}
      ${L ? step('learn', 'mint', 'Learn', L.point ? '1 new' : `${L.units.length} new`, L.point ? `<span class="han">${esc(L.point.title)}</span>` : L.pattern ? `Pattern: ${esc(L.pattern.name)}` : `Phrase${one ? '' : 's'}: ${esc(L.cat.title)}`,
        L.point ? `<span class="dp-chip k-g"><span class="han">${zhOne(phZh(L.point.ex[0]))}</span></span>` : L.units.slice(0, 3).map(u => dpChip('p:' + u.id)).join(''))
        : r.learned.length ? step('check', 'mint', 'Learn', 'Done', r.learned[0][0] === 'g' ? 'One grammar point' : `${r.learned.length} phrase${r.learned.length > 1 ? 's' : ''}`) : ''}
      ${p.use.length ? step('write', 'pink', 'Use', `${p.use.length} sentence${p.use.length > 1 ? 's' : ''}`, 'Say it in Chinese, with what you know') : ''}
    </ol></section>`;
}

/* every kind of practice, by skill, with how many are due and where you are in it */
function prSkills() {
  const d = Store.load(), now = Date.now(), kinds = dpKinds(), known = laKnown(), la = laStats();
  const due = k => { const n = kinds[k].filter(x => x.e && x.e.due <= now).length; return n ? `<span class="pr-due">${n > 9 ? '9+' : n} due</span>` : ''; };
  const row = (href, name, line, pill = '') => `<a class="pr-row" href="${href}"><span><b>${name}</b><small>${line}</small></span>${pill}${PR_SVG(PR_ICO.go)}</a>`;
  const skill = (ico, colour, name, what, rows, cls = '') => `<section class="dp-tile pr-skill${cls}" aria-label="${name}"><div class="pr-skill-top">${prIco(ico, colour)}<div><h3>${name}</h3><p>${what}</p></div></div>${rows}</section>`;
  const han = t => `<span class="han">${zhOne(t)}</span>`;
  let right = 0, heard = 0;
  for (const t of [1, 2, 3, 4]) { const e = d.tones['ear:' + t]; if (e) { right += e[0]; heard += e[1]; } }
  const heard1 = kinds.s.filter(x => x.e).length, said = kinds.r.filter(x => x.e && x.e.n > 0).length;
  const mixed = kinds.l.map(x => x.key.slice(2)).sort((a, b) => ((la[b] || [])[1] || 0) - ((la[a] || [])[1] || 0))[0];
  const pts = HZ.gpoints || [], seen = pts.filter(p => dpSeen(p) || (d.grammar[p.id] && d.grammar[p.id].read)).length;
  const units = HZ.phrases ? phUnits() : [], words = kinds.w.length ? nsSet(kinds.w[0].key.slice(2)) : (HZ.nearsyn || [])[0];
  return `<h2 class="pr-h">Pick a skill</h2><p class="muted pr-sub">Whatever you do here counts, so it won't come up again too soon.</p>
    <div class="pr-skills">
    ${skill('recall', 'yellow', 'Recall', 'Reviews the other way round', row('#/recall', 'English to Chinese',
      !kinds.r.length ? 'Opens once you have learned a few items' : said ? `You can say ${said} of ${kinds.r.length}` : 'See the English, give the Chinese', due('r')), ' wide')}
    ${skill('listen', 'sky', 'Listen', 'Catch it by ear', row('#/tones', 'Tones', heard >= 6 ? `You hear ${Math.round(100 * right / heard)}% right` : 'Hear the four tones apart', due('t'))
      + row('#/listen', 'Sentences', kinds.s.length ? (heard1 ? `${heard1} heard so far` : 'Hear one, say what it means') : 'Opens once you know a few phrases', due('s')))}
    ${skill('apart', 'purple', 'Tell apart', 'Things that are easy to mix up',
      row('#/lookalikes', 'Look-alikes', mixed ? `${la[mixed] && la[mixed][1] ? 'You mix up' : 'Tell apart'} ${han(mixed)} and ${han(laKnownLike(mixed, known)[0])}` : 'Opens once you know two that look alike', due('l'))
      + row('#/writing/choose', 'Choose the word', words ? `${words.w.slice(0, 2).map(x => han(x[0])).join(' or ')}?` : 'Words that mean nearly the same', due('w')))}
    ${skill('sentence', 'yellow', 'Sentences', 'How long ones fit together',
      row('#/sentences/read', 'Read long sentences', kinds.b.length ? 'Take one apart to see how it works' : 'Opens once you know more characters', due('b'))
      + row('#/sentences/make', 'Make long sentences', kinds.b.length ? 'From the English, as hard as you like' : 'Opens once you know more characters', due('m')))}
    ${skill('build', 'mint', 'Build', 'Patterns and phrases to use',
      row('#/grammar', 'Grammar', `${seen} of ${pts.length} points seen`, due('g')) + row('#/phrases', 'Phrases', `${units.filter(phLearned).length} of ${units.length} learned`, due('p')))}
    ${skill('write', 'pink', 'Read and write', 'Use it for something real',
      row('#/writing/write', 'Write a sentence', 'Your own, with a word you know') + row('#/writing/talk', 'Talk about a topic', 'Write or speak, as much as you can'), ' wide three')}
    </div>`;
}

function prWeek() {
  const w = practiceWeek(), now = Date.now(), names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const next = Object.entries(Store.load().prac).filter(([k, e]) => k[0] !== '_' && Prac.daysTo(e.due, now) === 1).length;
  return `<section class="dp-tile pr-week" aria-labelledby="pr-week-h"><div><h2 id="pr-week-h">This week</h2>
      <p class="muted">${w.days ? `${w.days} day${w.days > 1 ? 's' : ''} so far.` : 'Nothing yet this week.'}${next ? ` ${next} thing${next > 1 ? 's come' : ' comes'} back tomorrow.` : ''}</p></div>
    <ol class="pr-days">${w.week.map((on, i) => `<li class="${on ? 'on' : ''}${i === w.dow ? ' today' : ''}" aria-label="${names[i]}${i === w.dow ? ', today' : ''}: ${on ? 'practised' : i > w.dow ? 'to come' : 'no practice'}">
      <span aria-hidden="true">${on ? PR_SVG(PR_ICO.check) : ''}</span><b aria-hidden="true">${'MTWTFSS'[i]}</b></li>`).join('')}</ol></section>`;
}

function drawPractice() {
  app.innerHTML = `<div class="dp-wrap"><h1 class="page-title">Practice</h1><p class="lede">A few minutes a day on what your reviews don't cover.</p>
    ${prToday()}${prSkills()}${prWeek()}</div>`;
  const lengths = () => app.querySelectorAll('[data-len]').forEach(b => b.addEventListener('click', () => {
    ls.set(DP_LEN, +b.dataset.len);
    app.querySelector('.dp-today').outerHTML = prToday();
    lengths();
    app.querySelector(`[data-len="${b.dataset.len}"]`).focus({ preventScroll: true });
  }));
  lengths();
  const more = document.getElementById('dp-another');
  if (more) more.addEventListener('click', () => {
    const r = dpDay();
    // (what was asked today isn't asked again; what was learned stays with its page)
    dpSave({ day: r.day, kind: r.kind, b: [0, 0], u: [0, 0], keys: [...r.keys, ...r.learned], learned: [], part: [], miss: [], secs: 0 });
    go('/practice/today');
  });
}

/* the daily practice on Today: one tile, quiet while lessons or reviews wait */
function practiceTile(quiet) {
  const r = Store.load().prac._day || {}, on = r.day === today(), done = on && r.fin;
  const line = done ? 'Done for today' : on && (r.keys.length || r.learned.length) ? 'Carry on where you left off' : `About ${dpLen()} minutes: grammar, phrases, listening and recall`;
  return `<section class="xs${quiet ? ' quiet' : ''}" aria-labelledby="xs-h">
    <h2 class="sec-h xs-head" id="xs-h">Practice <a class="small" href="#/practice">All practice →</a></h2>
    <div class="xs-grid"><a class="xs-tile daily${done ? ' done' : ''}" href="#/practice/today"><span class="ico white">${PR_SVG(PR_ICO[done ? 'check' : 'build'])}</span>
      <span class="xs-text"><b>Today's practice</b><small>${line}</small></span></a></div></section>`;
}
