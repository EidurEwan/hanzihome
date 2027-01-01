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
 * The page has today's session at the top and a card for every kind of practice under it
 * (pictures: practiceart.js). A card opens to fill the screen (#/practice/recall), and starts from there.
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
  return `<div class="dp-head"><a class="rv-icon" href="#/practice" aria-label="Leave. What you've done is kept" title="Leave. What you've done is kept">${mi('close')}</a>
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
    // (something from the reviews: on the card the reviews ask it on)
    const item = q.key[0] === 'k' ? Store.load().items[q.key.slice(2)] : null;
    const foot = dpDay().learned.includes(q.key) ? 'From today’s lesson'
      : days === null ? 'New to your practice' : days < 1 ? 'Seen earlier today' : days === 1 ? 'Last seen yesterday' : `Last seen ${days} days ago`;
    // (some bring a card of their own)
    grRun([x], '', right => end(right > 0), x.card ? { head, last: 'Next' } : {
      head, last: 'Next',
      top: () => `<div class="grl dp-card">${item ? deck(band(q.key.slice(2), item, false), '', miAsk('book', 'Meaning'), `<span class="dk-stage">${K.name}</span>`, 'rk')
        : deck(`<div class="lx-band ${K.band}"><div class="grl-q"></div><span class="lx-kind">${K.name}</span></div>`, '',
          `<span class="dp-foot">${foot}</span>`, `<span class="dk-stage">${tag}</span>`, 'rk')}</div>`,
      drawn: () => item ? app.querySelectorAll('.gr-ex :is(.gr-en, .gr-sentence)').forEach(el => el.remove()) : app.querySelector('.grl-q').append(...app.querySelectorAll('.gr-ex :is(.gr-en, .gr-sentence, .grd-what, .grd-frame)')),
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
    ${grExplain(p, { eyebrow: `New today · ${grPlace(p)}`, act: grGo(s.use.length ? 'Now use it' : 'Got it', { id: 'dp-use' }) })}`;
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
  else if (key[0] === 's') body = `${mi('listen')}Listen`;       // (neither shows the Chinese: that would give it away)
  else body = `<span class="han">${itemHtml(id)}</span>`;
  return `<span class="dp-chip k-${key[0]}">${body}</span>`;
}

/* the end of the session (and what #/practice/today shows for the rest of the day) */
function dpDone() {
  const r = dpDay(), now = Date.now(), right = r.b[0] + r.u[0], of = r.b[1] + r.u[1];
  const dues = [...new Set([...r.keys, ...r.learned])].map(pracGet).filter(Boolean).map(e => e.due), rows = Prac.spread(dues, now), top = Math.max(...rows.map(x => x[1]));
  const part = (ico, colour, big, small) => `<div class="dp-tile dp-sum">${miPic(ico, colour)}<span><b>${big}</b><small>${small}</small></span></div>`;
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

/* the wall of cards, or one of them opened (#/practice/recall) */
async function pagePractice(key) {
  const _live = stillHere();
  app.innerHTML = LOADING;
  await dpNeed();
  if (!_live()) return;
  const cards = prCards(), at = cards.findIndex(c => c.key === key);
  if (key && at < 0) {
    app.innerHTML = `<div class="card"><h1>Not found</h1><p class="empty">No such practice.</p><p><a href="#/practice">All practice</a></p></div>`;
    return;
  }
  if (key) drawPrCard(cards, at); else drawPractice(cards);
}

/* today's session, at the top: how long it is, and the steps it goes up */
function prToday() {
  const r = dpDay(), len = dpLen();
  const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const step = (cls, ch, name, line, done) => `<li class="${cls}"><span class="dp-face han" aria-hidden="true">${done ? mi('tick') : zhOne(ch)}</span><b>${name}</b><span>${line}</span></li>`;
  const back = (line, done) => step('back', '回', 'Bring back', line, done), learn = (line, done) => step('learn', '学', 'Learn', line, done), use = (line, done) => step('use', '用', 'Use', line, done);
  const right = ([ok, of]) => `${ok} of ${of} right`;
  if (r.fin) return `<section class="dp-today done" aria-labelledby="dp-h"><div class="dp-main">
      <h2 id="dp-h">Done for today</h2><p>${r.b[0] + r.u[0]} of ${r.b[1] + r.u[1]} right first time</p>
      <a class="dp-start" href="#/practice/today">See how it went</a>
      <button type="button" class="dp-again" id="dp-another">Another round</button></div>
    <ol class="dp-steps">${r.b[1] ? back(right(r.b), true) : ''}${r.learned.length ? learn(`${r.learned.length} new`, true) : ''}${r.u[1] ? use(right(r.u), true) : ''}</ol></section>`;
  const p = dpPlan(len), begun = r.b[1] + r.u[1] || r.learned.length, left = p.back.length + p.use.length;
  // (shorter than chosen when there is too little yet to fill it: then it says how long)
  const size = DP_SIZE[len][0] + DP_SIZE[len][1] + (p.learn ? 2 : 0), mins = Math.max(1, Math.round(len * Math.min(1, (left + (p.learn ? 2 : 0)) / size)));
  return `<section class="dp-today" aria-labelledby="dp-h"><div class="dp-main">
      <h2 id="dp-h">Today's practice</h2>
      <p>${begun ? `${count(left, 'question')} to go` : `${count(left, 'question')}${p.learn ? ' and something new' : ''}${mins < len ? `, about ${dpMins(mins * 60)}` : ''}`}</p>
      <div class="dp-len" role="group" aria-label="How long">${Object.keys(DP_SIZE).map(n => `<button type="button" data-len="${n}" aria-pressed="${+n === len}">${n} min</button>`).join('')}</div>
      <a class="dp-start hero-go" href="#/practice/today">${begun ? 'Carry on' : 'Start'}</a></div>
    <ol class="dp-steps">
      ${p.back.length ? back(count(p.back.length, 'question')) : r.b[1] ? back(right(r.b), true) : ''}
      ${p.learn ? learn(`${p.learn.units ? p.learn.units.length : 1} new`) : r.learned.length ? learn(`${r.learned.length} new`, true) : ''}
      ${p.use.length ? use(count(p.use.length, 'sentence')) : r.u[1] ? use(right(r.u), true) : ''}
    </ol></section>`;
}

/* every kind of practice, a card each, small to large: remember and hear; words and patterns;
   whole sentences (on a phone each row is a pair).
     line   under its name on the wall         about, fact   on the opened card
     due    how many are due                   go            [where Start leads, what it says]
     more   [where, what]: everything of its kind, from the opened card
   One that can't be practised yet says what opens it, and its button leads there. */
function prCards() {
  const d = Store.load(), now = Date.now(), kinds = dpKinds(), known = laKnown(), la = laStats();
  const due = k => kinds[k].filter(x => x.e && x.e.due <= now).length;
  const han = t => `<span class="han">${zhOne(t)}</span>`, TODAY = ['/study', 'Go to Today'];
  let right = 0, heard = 0;
  for (const t of [1, 2, 3, 4]) { const e = d.tones['ear:' + t]; if (e) { right += e[0]; heard += e[1]; } }
  const heard1 = kinds.s.filter(x => x.e).length, said = kinds.r.filter(x => x.e && x.e.n > 0).length;
  const mixed = kinds.l.map(x => x.key.slice(2)).sort((a, b) => ((la[b] || [])[1] || 0) - ((la[a] || [])[1] || 0))[0], other = mixed && laKnownLike(mixed, known)[0];
  const pts = HZ.gpoints || [], seen = pts.filter(p => dpSeen(p) || (d.grammar[p.id] && d.grammar[p.id].read)).length;
  const units = HZ.phrases ? phUnits() : [], got = units.filter(phLearned).length, next = (HZ.phrases || []).find(c => c.units.some(u => !phLearned(u)));
  const words = kinds.w.length ? nsSet(kinds.w[0].key.slice(2)) : (HZ.nearsyn || [])[0], pair = words && words.w.slice(0, 2).map(x => han(x[0])).join(' or ') + '?';
  const soon = (about, go = TODAY) => ({ line: 'Opens soon', about, fact: '', go });
  const list = [
    { key: 'recall', name: 'Recall', kind: 'English to Chinese', wide: true, due: due('r'), about: 'See the English, give the Chinese', more: ['/recall', 'How you are doing'],
      ...(kinds.r.length ? { line: said ? `You can say ${num(said)} of ${num(kinds.r.length)}` : 'See the English, say the Chinese', fact: said ? `${num(said)} of ${num(kinds.r.length)} so far` : '', go: ['/recall/go'] }
        : soon('Opens once you have learned a few items')) },
    { key: 'tones', name: 'Tones', kind: 'Listen', due: due('t'), line: heard >= 6 ? `You hear ${Math.round(100 * right / heard)}% right` : 'All four, by ear',
      about: 'Hear the four tones apart', fact: `${TN_ROUND} to hear, about 2 minutes`, go: [tnNext().href], more: ['/tones', 'All tone practice'] },
    { key: 'listen', name: 'Listening', kind: 'Listen', due: due('s'), about: 'Hear a sentence, say what it means', more: ['/listen', 'Speed and progress'],
      ...(!Sound.canSay() ? soon('This device has no Chinese voice. Choose recordings in Settings instead', ['/settings', 'Open Settings'])
        : kinds.s.length ? { line: heard1 ? `${num(heard1)} heard so far` : 'Whole sentences', fact: heard1 ? `${num(heard1)} heard so far` : '', go: ['/listen/go'] }
          : soon('Opens once you know a few phrases', ['/phrases', 'Learn phrases'])) },
    { key: 'look', name: 'Look-alikes', kind: 'Tell apart', due: due('l'), ...(other ? { line: `${han(mixed)} or ${han(other)}?`,
      about: `${la[mixed] && la[mixed][1] ? 'You mix up' : 'Tell apart'} ${han(mixed)} and ${han(other)}`, fact: '', go: ['/lookalikes/go'], more: ['/lookalikes', 'All look-alikes'] } : soon('Opens once you know two that look alike')) },
    { key: 'choose', name: 'Choose the word', kind: 'Tell apart', due: due('w'), line: pair || 'Close in meaning', about: 'Only one word fits the gap', fact: `${NS_ROUND} questions, about 3 minutes`,
      go: ['/writing/choose'], more: ['/writing', 'All word sets'] },
    { key: 'grammar', name: 'Grammar', kind: 'Build', due: due('g'), line: `${seen} of ${pts.length} points seen`, about: 'Patterns to build with', fact: `${seen} of ${pts.length} points seen`,
      go: ['/grammar/daily'], more: ['/grammar', 'All grammar'] },
    // (what is due, or else the next few to learn)
    { key: 'phrases', name: 'Phrases', kind: 'Build', due: due('p'), line: `${got} of ${units.length} learned`, about: 'Ready-made things to say', fact: `${got} of ${units.length} learned`,
      go: got >= 3 && (due('p') || !next) ? ['/phrases/all'] : next ? [`/phrases/${next.id}/learn`, 'Learn some'] : ['/phrases'], more: ['/phrases', 'All phrases'] },
    { key: 'read', name: 'Read long sentences', kind: 'Sentences', due: due('b'), more: ['/sentences', 'All the structures'],
      ...(kinds.b.length ? { line: 'Take one apart', about: 'Take one apart to see how it works', fact: '', go: ['/sentences/read'] } : soon('Opens once you know more characters')) },
    { key: 'make', name: 'Make long sentences', kind: 'Sentences', due: due('m'), more: ['/sentences', 'All the structures'],
      ...(kinds.b.length ? { line: 'From the English', about: 'From the English, as hard as you like', fact: '', go: ['/sentences/make'] } : soon('Opens once you know more characters')) },
    { key: 'write', name: 'Write a sentence', kind: 'Read and write', due: 0, line: 'Your own words', about: 'Your own, with a word you know', fact: '', go: ['/writing/write'], more: ['/writing', 'All writing'] },
    { key: 'talk', name: 'Talk about a topic', kind: 'Read and write', due: 0, line: 'Write or speak', about: 'Write or speak, as much as you can', fact: '', go: ['/writing/talk', 'Pick a topic'], more: ['/writing', 'All writing'] },
  ];
  return list;
}
const prDue = n => n ? `<span class="pr-due">${n > 9 ? '9+' : n} due</span>` : '';

/* the opened card you came back from: the wall shows it again, not the top of the page */
let prFrom = null;   // {key, gen}: gen is app.js's _renderGen when it was drawn

function drawPractice(cards) {
  app.innerHTML = `<div class="pr-wrap"><h1 class="page-title">Practice</h1>
    ${prToday()}
    <h2 class="pr-h">Pick a skill</h2>
    <div class="pr-wall">${cards.map(c => `<a class="pr-card k-${c.key}${c.wide ? ' wide' : ''}" href="#/practice/${c.key}" data-key="${c.key}">
      <span class="pr-in"><span class="pr-pic">${prArt(c.key)}</span><b>${c.name}</b><small>${c.line}</small>${prDue(c.due)}</span></a>`).join('')}</div></div>`;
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
  const was = prFrom && prFrom.gen === _renderGen - 1 && app.querySelector(`[data-key="${prFrom.key}"]`);
  prFrom = null;
  if (was) { was.scrollIntoView({ block: 'center' }); was.focus({ preventScroll: true }); }
}

/* one card opened: it fills the screen (body.pr-open), with a button to start and
   the cards either side of it. Those take its place in the history, so Back is always the wall. */
function drawPrCard(cards, at) {
  const c = cards[at], side = (step, icon, says) => {
    const o = cards[(at + step + cards.length) % cards.length];
    return `<a class="pr-side" href="#/practice/${o.key}" data-side="${step}" aria-label="${says}: ${o.name}" title="${o.name}">${mi(icon)}</a>`;
  };
  // (from the card beside it: the same place on the page, and the same arrow for the keyboard)
  const step = prFrom && prFrom.gen === _renderGen - 1 ? prFrom : null;
  prFrom = { key: c.key, gen: _renderGen };
  document.body.classList.add('pr-open');   // (no top bar and no menu; app.js render takes it off again)
  app.innerHTML = `<section class="pr-full k-${c.key}${step ? ' step' : ''}" aria-labelledby="pr-name">
    <div class="pr-top"><a class="pr-back" href="#/practice">${mi('prev')}All practice</a>${prDue(c.due)}</div>
    <div class="pr-pic">${prArt(c.key)}</div>
    <p class="pr-kind">${c.kind}</p>
    <h1 id="pr-name">${c.name}</h1>
    <p class="pr-about">${c.about}${c.fact ? `<br>${c.fact}` : ''}</p>
    <div class="pr-go">${side(-1, 'prev', 'Back to')}<a class="pr-start hero-go" href="#${c.go[0]}">${c.go[1] || 'Start'}</a>${side(1, 'next', 'On to')}</div>
    ${c.more ? `<a class="pr-more" href="#${c.more[0]}">${c.more[1]}</a>` : '<span class="pr-more"></span>'}</section>`;
  if (step) {
    app.classList.remove('rising');
    window.scrollTo(0, step.y || 0);
    if (step.side) app.querySelector(`[data-side="${step.side}"]`).focus({ preventScroll: true });
  }
  app.querySelectorAll('.pr-side').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    prFrom.y = window.scrollY;
    prFrom.side = !e.detail && document.activeElement === a ? a.dataset.side : '';
    location.replace(a.getAttribute('href'));
  }));
}
/* the opened card from the keyboard: the arrows go to the cards either side, Escape back to the wall
   (Enter starts it, as every .hero-go) */
document.addEventListener('keydown', e => {
  const card = document.querySelector('#app > .pr-full');
  if (!card || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat || document.querySelector('dialog[open]')) return;
  const to = { ArrowLeft: '[data-side="-1"]', ArrowRight: '[data-side="1"]', Escape: '.pr-back' }[e.key];
  if (to) { e.preventDefault(); card.querySelector(to).click(); }
});

/* a small tile on Today: a picture, a name and a line under it */
const smallTile = (href, art, name, line, title = '') => `<a class="card tb-small" href="${href}"${title ? ` title="${title}"` : ''}>${tdArt(art)}${mi('next')}
  <span><b>${name}</b><small>${line}</small></span></a>`;
/* the daily practice, on Today */
function practiceTile() {
  const r = Store.load().prac._day || {}, on = r.day === today(), done = on && r.fin;
  return smallTile('#/practice/today', 'blocks', 'Practice', done ? `<span class="tb-ok">${mi('tick')}Done</span>`
    : on && (r.keys.length || r.learned.length) ? 'Carry on' : `${dpLen()} min`, 'Grammar, phrases, listening and recall');
}
