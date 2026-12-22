/* phrases.js — common phrases, questions and answers, by category (#/phrases). Extra study:
 * nothing here counts towards the day's lessons, reviews, limits or streak. When each phrase
 * comes back in the daily practice is prac.js's.
 * A phrase is taught first, and counts as learned once you have typed it from its English.
 * Practice only uses the ones you have learned, whatever characters are in them. Two kinds:
 * patterns, with a gap to fill (pattern.js), and set phrases, learned whole.
 * (Store.data.phrases = {phrase: {learned}, '#category': {runs, best, of, last}})
 *
 *   #/phrases              the categories
 *   #/phrases/ID           one category: everything in it
 *   #/phrases/ID/learn     the next few set phrases: met one at a time, then typed
 *   #/phrases/ID/check     the ones you say you know: typed, to be marked learned
 *   #/phrases/ID/KEY       the lesson on a pattern
 *   #/phrases/ID/practice  a round on what you have learned in it
 *   #/phrases/all/practice a round on everything you have learned
 *
 * Content: data/phrases.js, from build/phrases/phrases.json (build/phrases/build.js).
 * The rounds are drawn by grRun in grammarstudy.js. */

const PH_BATCH = 5, PH_ROUND = 8;
const PH_POINT = { mark: [''] };             // a round's sentences have nothing to highlight
const phStore = () => Store.load().phrases;
const phLearned = u => !!(phStore()[u.id] && phStore()[u.id].learned);
const phUnits = () => HZ.phrases.flatMap(c => [...c.units, ...c.patterns.map(p => ({ ...p, ex: p.s[0].ex }))].map(u => ({ ...u, cat: c.id })));
const phAll = c => [...c.units, ...c.patterns];
const phZh = ex => ex[0].split('|').join('');
function phMark(u, on) {
  const d = Store.load();
  if (on) d.phrases[u.id] = { learned: Date.now() }; else { delete d.phrases[u.id]; delete d.prac['p:' + u.id]; }
  Store.save();
}
/* the speed phrases are said at here: normal, or slow (this device only) */
const PH_SPEED = 'hanzihome.phraseSpeed';
const phSpeed = () => { try { return localStorage.getItem(PH_SPEED) === 'slow' ? 'slow' : ''; } catch (e) { return ''; } };
function phSay(text) {
  const cfg = { ...Store.cfg(), slow: !!phSpeed() };
  if (Sound.voices().length || cfg.audio === 'browser') return Sound.speak(text, cfg);
  need.audio().then(() => Sound.recorded(text, null, cfg) || Sound.speak(text, cfg), () => Sound.speak(text, cfg));
}
/* is anything still being said: the browser's voice, or a recording */
const phSpeaking = () => !!((window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending))
  || (Sound.el && !Sound.el.paused && !Sound.el.ended));
const phSayBtn = text => (Sound.canSay() ? `<button type="button" class="btn quiet ph-say" data-say-text="${esc(text)}" aria-label="Hear ${esc(text)}">▶</button>` : '');
function phWireSay(at = app) {
  at.querySelectorAll('[data-say-text]').forEach(b => b.addEventListener('click', () => { phStopAll(); phSay(b.dataset.sayText); }));
}

/* Play all: every phrase in the category, and each question's replies, one after another,
   the one being said lit up and kept in view */
let phPlaying = null;
function phStopAll() {
  if (!phPlaying) return;
  phPlaying.stop = true;
  phPlaying = null;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (Sound.el) Sound.el.pause();
  document.querySelectorAll('.ph-playing').forEach(el => el.classList.remove('ph-playing'));
  phPaintPlay();
}
function phPaintPlay() {
  document.querySelectorAll('[data-play-all]').forEach(b => {
    b.classList.toggle('on', !!phPlaying);
    b.setAttribute('aria-pressed', String(!!phPlaying));
    b.innerHTML = phPlaying ? '<span aria-hidden="true">■</span> Stop' : '<span aria-hidden="true">▶</span> Play all';
  });
}
async function phPlayAll() {
  if (phPlaying) return phStopAll();
  const run = phPlaying = { stop: false };
  phPaintPlay();
  const items = [...app.querySelectorAll(':is(.ph-row, .pn-tile) [data-say-text]')].map(b => ({ text: b.dataset.sayText, el: b.closest('.ph-bub, .ph-row, .pn-tile') }));
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  const alive = () => !run.stop && items.length && items[0].el.isConnected;
  for (const it of items) {
    if (!alive()) break;
    document.querySelectorAll('.ph-playing').forEach(el => el.classList.remove('ph-playing'));
    it.el.classList.add('ph-playing');
    it.el.scrollIntoView({ block: 'center', behavior: Motion.reduced() ? 'auto' : 'smooth' });
    phSay(it.text);
    // (a moment for it to start, then until it has finished, at most 12 s)
    await wait(350);
    for (let t = 0; t < 100 && alive() && phSpeaking(); t++) await wait(120);
    await wait(phSpeed() ? 900 : 600);
  }
  if (phPlaying === run) phStopAll();
}
const phSpeedHtml = () => `<span class="ph-speed" role="group" aria-label="Speed">
  <button type="button" data-speed="" aria-pressed="${!phSpeed()}">Normal</button><button type="button" data-speed="slow" aria-pressed="${!!phSpeed()}">Slow</button></span>`;
function phWirePlay() {
  app.querySelectorAll('[data-play-all]').forEach(b => b.addEventListener('click', phPlayAll));
  app.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    try { if (b.dataset.speed) localStorage.setItem(PH_SPEED, 'slow'); else localStorage.removeItem(PH_SPEED); } catch (e) { /* private mode */ }
    app.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.speed === phSpeed())));
  }));
  phPaintPlay();
}

/* the done screen's missed sentences can be heard too */
function phWireMissSay() {
  if (!Sound.canSay()) return;
  app.querySelectorAll('.gr-miss').forEach(m => {
    const zh = m.querySelector('.ex-zh');
    if (!zh) return;
    const bare = zh.cloneNode(true);
    bare.querySelectorAll('rt').forEach(r => r.remove());
    m.classList.add('ph-miss');
    m.insertAdjacentHTML('beforeend', phSayBtn(bare.textContent.replace(/\s+/g, '')));
  });
  phWireSay();
}

/* a question and its replies, as a short chat: you ask (on the right), they answer */
function phChatHtml(u, big = false) {
  return `<div class="ph-chat${big ? ' big' : ''}">
    <div class="ph-bub me"><div class="example${big ? ' ph-big' : ''}">${exampleHtml(u.ex, '')}</div>${phSayBtn(phZh(u.ex))}</div>
    ${u.note ? `<p class="small muted ph-note me">${esc(u.note)}</p>` : ''}
    <p class="ph-chat-lbl">You might hear</p>
    ${u.answers.map(a => `<div class="ph-bub them"><div class="example">${exampleHtml(a, '')}</div>${phSayBtn(phZh(a))}</div>`).join('')}
  </div>`;
}

/* a few short phrases, to show on a card: without their punctuation, and only short ones */
function phChips(units, glyph) {
  const out = units.map(u => phZh(u.ex).replace(/[，。！？、；：,.!?;:…“”"'（）()\s]/g, '')).filter(t => t && t.length <= 4).slice(0, 3);
  return out.length ? out : [glyph];
}
/* where to carry on: a category you have started and not finished, then the first you
   haven't started; with everything learned, a round on all of it */
function phNext() {
  const left = c => c.units.filter(u => !phLearned(u)).length;
  const started = HZ.phrases.find(c => left(c) && left(c) < c.units.length);
  const c = started || HZ.phrases.find(c => left(c));
  if (!c) return { href: '#/phrases/all/practice', colour: 'mint', glyph: '练', eyebrow: 'All learned', title: 'Practise everything',
    why: 'Every phrase is learned. A mixed round keeps them fresh.', go: 'Practise' };
  const n = Math.min(PH_BATCH, left(c));
  return { chips: phChips(c.units.filter(u => !phLearned(u)), c.glyph), href: `#/phrases/${c.id}/learn`, colour: c.colour, glyph: c.glyph, eyebrow: started ? 'Carry on' : 'Start here',
    title: c.title, why: `${n} new ${n === 1 ? 'phrase' : 'phrases'}, one at a time. ${esc(c.blurb)}`, go: `Learn ${n}` };
}

function phList() {
  const units = phUnits(), learned = units.filter(phLearned), pattern = pnNext(), next = pattern ? null : phNext(), now = Date.now();
  const due = learned.filter(u => (pracGet('p:' + u.id) || { due: 0 }).due <= now).length, open = learned.length >= 3, n = open ? Math.min(due || PH_ROUND, PH_ROUND) : 0;
  const topic = pattern && HZ.phrases.find(c => c.id === pattern.cat);
  const learn = pattern ? { kind: 'phrase', eyebrow: `New pattern · ${esc(topic.title)}`, chips: pnChips(pattern), title: esc(pattern.name), sub: esc(pattern.en), go: 'Learn it', href: pnHref(pattern) }
    : { kind: 'phrase', eyebrow: next.eyebrow, chips: (next.chips || [next.glyph]).map(t => `<span class="han">${zhOne(t)}</span>`), title: esc(next.title), sub: next.why.replace(/^\d+ new phrases?, one at a time\. /, ''), go: next.go, href: next.href };
  app.innerHTML = `<h1 class="page-title">Phrases</h1>
    <p class="lede">Learn a pattern once, then say hundreds of things with it.</p>
    <div class="sf-two">${heroCard(learn)}
      ${heroCard(open ? { kind: 'word', eyebrow: 'Practice', chips: due ? [`<b>${due}</b>`] : [`<b>${learned.length}</b>`, '<span>learned</span>'], title: due ? 'Ready to practise' : 'Nothing due', sub: due ? 'What you learned before, coming back' : `A round on the ${learned.length} you have learned keeps them fresh`, go: due ? `Practise ${n}` : 'Practise anyway', href: '#/phrases/all/practice' }
        : { kind: 'word', eyebrow: 'Practice', chips: [`<b>${learned.length}</b>`, '<span>of 3</span>'], title: 'Opens soon', sub: 'Learn three phrases or patterns first', go: 'See the first topic', href: `#/phrases/${HZ.phrases[0].id}` })}</div>
    <div class="pt-label pn-topics"><h2>Topics</h2><span>${learned.length} of ${units.length} learned</span></div>
    <div class="pt-grid ph-cats">${HZ.phrases.map(c => {
      const of = phAll(c), n = of.filter(phLearned).length, all = n === of.length, eg = c.patterns.find(p => !phLearned(p)) || c.patterns[0];
      return `<a class="pt-tile pt-item ph-cat${all ? ' all' : ''}" href="#/phrases/${c.id}"><span class="ico ${c.colour} han" aria-hidden="true">${esc(c.glyph)}</span>
        <span class="pt-text"><span class="pt-row"><b>${esc(c.title)}</b>${all ? '<span class="pt-tag done">All learned</span>' : ''}</span>
          <span class="pt-eg han">${zhOne(pnText(eg))}</span>
          <span class="pt-prog">${ptBar(n / of.length, 'phrase')}<small>${n} of ${of.length}</small></span></span></a>`;
    }).join('')}</div>`;
}

/* a phrase: learned ones get a tick and a tint; the toggle is a small round button */
const PH_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function phRow(u) {
  const on = phLearned(u);
  return `<div class="ph-row${on ? ' learned' : ''}" data-row="${esc(u.id)}">
    <div class="ph-main">${u.answers ? phChatHtml(u) : `<div class="example">${exampleHtml(u.ex, '')}</div>
      ${u.note ? `<p class="small muted ph-note">${esc(u.note)}</p>` : ''}`}</div>
    <div class="ph-acts">${u.answers ? '' : phSayBtn(phZh(u.ex))}
      <button type="button" class="ph-toggle${on ? ' on' : ''}" data-unit="${esc(u.id)}" aria-pressed="${on}"
        aria-label="${on ? 'Learned. Unmark it' : 'I know this one: type it'}" data-tip="${on ? 'Learned · unmark' : 'I know this one'}">${PH_TICK}</button></div>
  </div>`;
}

/* a topic: what to do next, then its patterns, set phrases and questions, one of the three at a time */
let phTab = { cat: '', tab: 'patterns' };
function phCat(c) {
  phStopAll();
  if (phTab.cat !== c.id) phTab = { cat: c.id, tab: 'patterns' };
  const all = phAll(c), learned = all.filter(phLearned), have = learned.length, of = all.length, left = c.units.filter(u => !phLearned(u)), pattern = pnNext(c.id);
  const open = phUnits().filter(phLearned).length >= 3, canPractise = have >= 1 && open;
  const due = learned.filter(u => (pracGet('p:' + u.id) || { due: 0 }).due <= Date.now()).length, n = Math.min(PH_BATCH, left.length);
  const TABS = [['patterns', 'Patterns', c.patterns], ['phrases', 'Set phrases', c.units.filter(u => !u.answers)], ['questions', 'Questions', c.units.filter(u => u.answers)]];
  const next = [
    pattern && { kind: 'phrase', eyebrow: 'Next pattern', chips: pnChips(pattern), title: esc(pattern.name), sub: esc(pattern.en), go: 'Learn it', href: pnHref(pattern) },
    canPractise && { kind: 'word', eyebrow: 'Practice', chips: due ? [`<b>${due}</b>`] : [`<b>${have}</b>`, '<span>learned</span>'], title: due ? 'Ready to practise' : 'Nothing due',
      sub: due ? 'What you learned here, coming back' : 'Another round keeps them fresh', go: due ? 'Practise' : 'Practise anyway', href: `#/phrases/${c.id}/practice` },
    left.length && { kind: 'grammar', eyebrow: 'Set phrases', chips: phChips(left, c.glyph).map(t => `<span class="han">${zhOne(t)}</span>`), title: `${n} new ${n === 1 ? 'phrase' : 'phrases'}`,
      sub: 'Said whole, just as they are', go: `Learn ${n}`, href: `#/phrases/${c.id}/learn` },
  ].filter(Boolean).slice(0, 2);
  app.innerHTML = `<p class="crumb"><a href="#/phrases">Phrases</a> / ${esc(c.title)}</p>
    <div class="pn-head"><span class="ico ${c.colour} han" aria-hidden="true">${esc(c.glyph)}</span>
      <div><h1>${esc(c.title)}</h1><span class="pt-prog">${ptBar(have / of, 'phrase')}<small>${have} of ${of} learned</small></span></div></div>
    <div class="sf-two" id="ph-head">${next.map(heroCard).join('')}</div>
    <div class="ph-bar-wrap"><div class="ph-bar" id="ph-bar" aria-hidden="true">
      <span class="ph-bar-t"><span class="ico ${c.colour} han">${esc(c.glyph)}</span><b>${esc(c.title)}</b><small>${have} / ${of}</small></span>
      <span class="ph-bar-acts">${next.map((h, i) => `<a class="btn small${i ? ' quiet' : ''}" href="${h.href}">${h.go}</a>`).join('')}</span></div></div>
    <div class="pn-tools"><div class="pn-tabs" role="tablist" aria-label="${esc(c.title)}">${TABS.map(([id, name, l]) =>
      `<button type="button" role="tab" id="pn-tab-${id}" data-tab="${id}" aria-controls="pn-panel">${name} <small>${l.filter(phLearned).length}/${l.length}</small></button>`).join('')}</div>
      ${Sound.canSay() ? `<span class="pn-listen"><button type="button" class="btn quiet ph-play" data-play-all aria-pressed="false">▶ Play all</button>${phSpeedHtml()}</span>` : ''}</div>
    <div id="pn-panel" role="tabpanel"></div>`;
  const panel = document.getElementById('pn-panel'), tabs = [...app.querySelectorAll('[data-tab]')];
  const show = id => {
    phStopAll();
    phTab.tab = id;
    tabs.forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'pn-tab-' + id);
    const list = TABS.find(t => t[0] === id)[2], fresh = list.filter(u => !phLearned(u)).length, k = id[0] === 'q' ? 'q' : 'p';
    panel.innerHTML = id === 'patterns' ? `<div class="pt-grid pn-tiles">${c.patterns.map(p => pnTile({ ...p, cat: c.id }, pattern && p.id === pattern.id)).join('')}</div>`
      : `<div class="pn-sub"><p class="muted">${k === 'q' ? 'Learn to ask the question, and to recognise the replies.' : 'Short things people say, learned whole.'}</p>
          ${fresh ? `<span class="pn-batch"><a class="btn quiet" href="#/phrases/${c.id}/check-${k}">I know some of these</a><a class="btn" href="#/phrases/${c.id}/learn-${k}">Learn ${Math.min(PH_BATCH, fresh)}</a></span>` : ''}</div>
        <div class="pt-grid ph-tiles${k === 'q' ? ' one ph-qa' : ''}">${list.map(phRow).join('')}</div>`;
    phWireSay(panel);
    wireToggles();
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => show(b.dataset.tab));
    b.addEventListener('keydown', e => {
      const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9;
      if (to === -9) return;
      const t = tabs[(to + tabs.length) % tabs.length];
      show(t.dataset.tab); t.focus();
    });
  });
  phWirePlay();
  /* the buttons stay at hand once the card with them has scrolled away */
  const bar = document.getElementById('ph-bar'), head = document.getElementById('ph-head');
  if (bar) {
    const top = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h'), 10) || 60;
    let queued = false, shown = null;
    const check = () => {
      queued = false;
      if (!bar.isConnected) return window.removeEventListener('scroll', onScroll);
      const away = head.getBoundingClientRect().bottom < top;
      if (away === shown) return;
      shown = away;
      bar.classList.toggle('on', away);
      bar.setAttribute('aria-hidden', String(!away));
      bar.querySelectorAll('a, button').forEach(a => { a.tabIndex = away ? 0 : -1; });
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    check();
  }
  const wireToggles = () => panel.querySelectorAll('.ph-toggle').forEach(b => b.addEventListener('click', () => {
    const y = window.scrollY, u = c.units.find(x => x.id === b.dataset.unit);
    // (to mark it learned, say it)
    if (!phLearned(u)) return phProve(c, [u], { title: 'Do you know it?', done: () => { phCat(c); window.scrollTo(0, y); } });
    phMark(u, false);
    phCat(c);
    window.scrollTo(0, y);
    const row = app.querySelector(`.ph-row[data-row="${CSS.escape(u.id)}"]`);
    if (row && phLearned(u) && typeof Motion !== 'undefined') Motion.play(row, 'just-learned', 900);
    const again = row && row.querySelector('.ph-toggle');
    if (again) again.focus({ preventScroll: true });
  }));
  show(phTab.tab);
}
/* the ✕ over a phrase asked from its tick: its topic is the address already, so draw it again */
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('.pq-head a.rv-icon'), id = (location.hash.match(/^#\/phrases\/([^/]+)$/) || [])[1];
  const c = a && id && a.getAttribute('href') === location.hash && HZ.phrases && HZ.phrases.find(x => x.id === id);
  if (c) { e.preventDefault(); phCat(c); window.scrollTo(0, 0); }
});

/* the next few, one at a time, then each typed from its English: the ones you can say are learned. opts, for the daily
   practice: the phrases, the head drawn above each, and what comes after them */
let phKeys = null;          // the Learn page's key handler, while it is open
function phLearn(c, opts = {}) {
  const batch = opts.batch || c.units.filter(u => !phLearned(u)).slice(0, PH_BATCH);
  if (!batch.length) return phCat(c);
  let at = 0;
  const crumb = `<a href="#/phrases">Phrases</a> / <a href="#/phrases/${c.id}">${esc(c.title)}</a>`;
  let shown = false;
  const show = () => {
    const u = batch[at];
    if (!u) return phProve(c, batch, { ...opts, band: true, each: opts.each,
      done: opts.done || (got => phProved(c, batch, got, crumb)) });
    shown = false;
    const ask = `What do you think ${u.answers ? 'they' : 'it'}&nbsp;<b>mean${u.answers ? '' : 's'}</b>?`;
    app.innerHTML = `${opts.head || practiceHead(`Phrases · ${esc(c.title)}`, at, batch.length, [], `#/phrases/${c.id}`)}
      <section class="ph-learn hide-en${u.answers ? ' ph-learn-qa' : ''}" id="ph-card">
        <p class="ph-recall small muted" id="ph-recall" hidden></p>
        ${u.answers ? `<p class="la-band ph-band">${ask}</p><div class="pt-tile">${phChatHtml(u, true)}</div>`
          : `<div class="dk ph-dk"><div class="dk-card"><div class="ph-band-card"><span class="dk-stage">New phrase</span>
            <div class="ph-answer"><div class="example ph-big">${exampleHtml(u.ex, '')}</div>${phSayBtn(phZh(u.ex))}</div></div></div>
            <div class="dk-foot"><span>${ask}</span></div></div>
            ${u.note ? `<p class="muted ph-note">${esc(u.note)}</p>` : ''}`}
        <p class="gr-actions"><button type="button" class="btn" id="ph-next">Show the meaning <kbd class="gr-key in-btn" aria-hidden="true">Enter</kbd></button>
          ${Sound.canSay() ? '<span class="ph-keys small muted"><kbd class="gr-key">Space</kbd> hear it again</span>' : ''}</p>
      </section>`;
    phWireSay();
    const next = document.getElementById('ph-next'), card = document.getElementById('ph-card');
    /* first the meaning (recalled, then seen), then on */
    const reveal = () => {
      if (shown) return;
      shown = true;
      card.classList.remove('hide-en');
      card.classList.add('shown-en');
      document.getElementById('ph-recall').hidden = true;
      next.firstChild.textContent = (at + 1 < batch.length ? 'Next' : 'Now say them') + ' ';
    };
    card.querySelectorAll('.ex-en, .ph-note, .ph-learn > p.muted').forEach(el => el.addEventListener('click', reveal));
    next.addEventListener('click', () => {
      if (!shown) return reveal();
      at++; show();
    });
    next.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    // (said as it comes up, unless the voice is muted in Settings)
    if (Sound.canSay() && !Store.cfg().muteVoice) setTimeout(() => { if (next.isConnected) phSay(phZh(u.ex)); }, 250);
  };
  /* Space says it again, Enter goes on; gone once you have left, and only ever one
     (opening Learn again replaces the last one's, which still had its own batch) */
  if (phKeys) document.removeEventListener('keydown', phKeys);
  const keys = phKeys = e => {
    if (!document.getElementById('ph-next')) { phKeys = null; return document.removeEventListener('keydown', keys); }
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      const u = batch[at];
      if (u) phSay(phZh(u.ex));
    } else if (e.key === 'Enter' && e.target.id !== 'ph-next') {
      e.preventDefault();
      document.getElementById('ph-next').click();
    }
  };
  document.addEventListener('keydown', keys);
  show();
}

/* a set phrase to type from its English. As what it is learned by it moves nothing in the
   schedule: that starts once it is learned */
function phTypeItem(u, noted) {
  const first = u.ex[0].split('|')[0];
  return { kind: 'custom', stage: 'say', tag: 'Say it', point: PH_POINT, full: u.ex, en: u.ex[2], frame: 'Say it in Chinese.', hint: first, noted,
    check: v => ({ ok: pnTyped([u.ex], v) }),
    draw(head, answered) { pnDraw(this, head, answered); } };
}
/* type these from their English: the ones you get right are learned, one you miss comes round
   once more. opts: head(at) above them, each(u) as one is learned, done(the ones learned) */
function phProve(c, units, opts) {
  const got = new Set();
  const item = u => phTypeItem(u, ok => {
    if (!ok || got.has(u)) return;
    got.add(u);
    if (!phLearned(u)) phMark(u, true);
    if (opts.each) opts.each(u);
  });
  const ask = (items, again) => grRun(items, '', (right, missed) => (missed.length && !again ? ask(missed, true) : opts.done(units.filter(u => got.has(u)))), {
    head: at => opts.head || practiceHead(`${opts.title || 'Say them'} · ${esc(c.title)}`, at, items.length, [], `#/phrases/${c.id}`),
    ...pnCard(() => `${again ? 'Once more · ' : ''}Say it`, esc(c.title)),
  });
  ask(units.map(item), false);
}
/* how that went */
function phProved(c, units, got, crumb) {
  const not = units.filter(u => !got.includes(u)), can = phUnits().filter(phLearned).length >= 3, more = c.units.some(u => !phLearned(u));
  app.innerHTML = `<p class="crumb">${crumb}</p>
    <section class="card gr-done"><h1>${got.length ? `${got.length} learned` : 'Not learned yet'}</h1>
      <p class="muted">${!not.length ? (can ? 'They come back tomorrow in your daily practice.' : 'Learn a few more and practice opens.') : `${not.length === 1 ? 'This one stays' : 'These stay'} new until you can say ${not.length === 1 ? 'it' : 'them'}:`}</p>
      ${not.map(u => `<div class="example gr-miss">${exampleHtml(u.ex, '')}</div>`).join('')}
      <p class="gr-actions"><a class="btn" href="#/phrases/${c.id}">${esc(c.title)}</a>
        ${more ? '<button type="button" class="btn quiet" id="ph-more">Learn more</button>' : ''}</p></section>`;
  phWireMissSay();
  const b = document.getElementById('ph-more');
  // (a button: the page's address may be the lesson's already)
  if (b) b.addEventListener('click', () => (location.hash === `#/phrases/${c.id}/learn` ? phLearn(c) : (location.hash = `#/phrases/${c.id}/learn`)));
  window.scrollTo(0, 0);
}

/* n different things from the list that aren't the same as the answer, the list's own order
   kept: it is shuffled, with the better sources first */
function phOthers(list, not, n) {
  const seen = new Set([not]), out = [];
  for (const x of list) if (!seen.has(x) && out.length < n) { seen.add(x); out.push(x); }
  return out;
}
/* what can be asked of a phrase, using only what you have learned */
function phExercises(u, learned) {
  if (u.pat) return pnExercises(u);
  const out = [], others = shuffle(learned.filter(x => x.id !== u.id));
  const same = others.filter(x => x.cat === u.cat), away = others.filter(x => x.cat !== u.cat);
  // what it means: choosing among the meanings of others you have learned, its own category's first
  const wrong = phOthers([...same, ...away].map(x => x.ex[2]), u.ex[2], 3);
  if (wrong.length >= 2) {
    out.push({ kind: 'choose', point: PH_POINT, full: u.ex, en: 'What does this mean?', big: phZh(u.ex), bigPin: u.ex[1].split('|').filter(Boolean).join(' '),
      options: [{ text: u.ex[2], ok: true }, ...wrong.map(text => ({ text }))] });
  }
  // listening: hear it (not see it) and choose what it means
  if (Sound.canSay() && wrong.length >= 2) {
    out.push({ kind: 'choose', point: PH_POINT, full: u.ex, en: 'What did you hear?', play: () => phSay(phZh(u.ex)),
      options: [{ text: u.ex[2], ok: true }, ...shuffle(wrong.slice()).map(text => ({ text }))] });
  }
  // put it together, from the English
  const noEnd = u.ex[0].split('|');
  if (noEnd.filter(w => [...w].some(isHan)).length >= 2) out.push({ kind: 'order', point: PH_POINT, en: u.ex[2], a: u.ex[0], alt: [], full: u.ex });
  // the reply to a question: others' answers, from other categories first, so they don't fit too
  if (u.answers) {
    const a = shuffle(u.answers)[0], mine = new Set(u.answers.map(phZh));
    const askers = [...away, ...same].filter(x => x.answers).flatMap(x => shuffle(x.answers)).filter(x => !mine.has(phZh(x)));
    const not = phOthers(askers.map(phZh), phZh(a), 2);
    if (not.length) {
      out.push({ kind: 'choose', point: PH_POINT, full: a, en: u.ex[2], big: phZh(u.ex), bigPin: u.ex[1].split('|').filter(Boolean).join(' '), ask: 'Which is the best reply?', han: true,
        options: [{ text: phZh(a), ok: true }, ...not.map(text => ({ text }))] });
      // and by ear: the question said, the replies written
      if (Sound.canSay()) {
        out.push({ kind: 'choose', point: PH_POINT, full: a, en: 'Someone asks you this.', play: () => phSay(phZh(u.ex)), ask: 'Which is the best reply?', han: true,
          options: [{ text: phZh(a), ok: true }, ...not.map(text => ({ text }))] });
      }
    }
  }
  // (each answer moves when the phrase comes back)
  return out.map(x => ({ ...x, prac: 'p:' + u.id }));
}
/* a round: a turn for each phrase in a new order, then round again with what it hasn't been asked */
function phRound(units, learned) {
  const pools = units.map(u => shuffle(phExercises(u, learned))), round = [];
  for (let i = 0; round.length < PH_ROUND && pools.some(q => q.length); i++) {
    const q = pools[i % pools.length];
    if (q.length) round.push(q.pop());
  }
  return round;
}
function phPractice(c) {
  // (what is due first, then what is due soonest)
  const learned = phUnits().filter(phLearned), dueAt = new Map(learned.map(u => [u.id, (pracGet('p:' + u.id) || {}).due || 0]));
  const units = shuffle(c ? learned.filter(u => u.cat === c.id) : learned).sort((a, b) => dueAt.get(a.id) - dueAt.get(b.id));
  const round = learned.length >= 3 ? phRound(units, learned) : [];
  if (!round.length) return c ? phCat(c) : phList();
  const key = '#' + (c ? c.id : 'all');
  const crumb = `<a href="#/phrases">Phrases</a> / ${c ? `<a href="#/phrases/${c.id}">${esc(c.title)}</a>` : 'Everything you have learned'}`;
  grRun(round, crumb, (right, missed) => {
    const d = Store.load(), was = { runs: 0, best: 0, ...d.phrases[key] };
    const better = !was.of || right / round.length >= was.best / was.of;
    d.phrases[key] = { ...was, runs: was.runs + 1, best: better ? right : was.best, of: better ? round.length : was.of, last: Date.now() };
    Store.save();
    app.innerHTML = `<p class="crumb">${crumb}</p>
      <section class="card gr-done"><h1>${right} of ${round.length}</h1>
        <p class="muted">${right === round.length ? 'All of them right.' : 'Go again whenever you like.'}</p>
        ${grMissesHtml(missed)}
        <p class="gr-actions"><button type="button" class="btn${missed.length ? ' quiet' : ''}" id="gr-again">Practise again</button>
          <a class="btn quiet" href="#/phrases${c ? '/' + c.id : ''}">${c ? esc(c.title) : 'All phrases'}</a></p></section>`;
    document.getElementById('gr-again').addEventListener('click', () => phPractice(c));
    phWireMissSay();
    const just = document.getElementById('gr-misses');
    if (just) just.addEventListener('click', () => grRetry(missed, crumb,
      `<a class="btn" href="#/phrases/${c ? c.id : 'all'}/practice">A new round</a> <a class="btn quiet" href="#/phrases${c ? '/' + c.id : ''}">${c ? esc(c.title) : 'All phrases'}</a>`));
    window.scrollTo(0, 0);
  });
}

async function pagePhrases(id, sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await need.phrases();
  if (!_live()) return;
  if (!id) return phList();
  if (id === 'all') return phPractice(null);
  const c = HZ.phrases.find(x => x.id === id);
  if (!c) {
    app.innerHTML = `<div class="card"><h1>Not found</h1><p class="empty">No such category.</p><p><a href="#/phrases">All phrases</a></p></div>`;
    return;
  }
  const pattern = sub && phUnits().find(u => u.cat === c.id && u.key === sub);
  if (pattern) return pnLesson(pattern);
  /* learn or check: any of its set phrases, or only the phrases (-p) or the questions (-q) */
  const [, what, kind] = /^(learn|check)(-[pq])?$/.exec(sub || '') || [];
  const left = what ? c.units.filter(u => !phLearned(u) && (!kind || !!u.answers === (kind === '-q'))) : [];
  if (what) phTab = { cat: c.id, tab: kind === '-q' ? 'questions' : 'phrases' };
  if (left.length && what === 'learn') return phLearn(c, { batch: left.slice(0, PH_BATCH) });
  if (left.length) {
    const ask = left.slice(0, 10);
    return phProve(c, ask, { title: 'What you know already', done: got => phProved(c, ask, got, `<a href="#/phrases">Phrases</a> / <a href="#/phrases/${c.id}">${esc(c.title)}</a>`) });
  }
  return sub === 'practice' ? phPractice(c) : sub === 'learn' ? phLearn(c) : phCat(c);
}
