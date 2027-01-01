/* recall.js — reviews the other way round (#/recall): the English is shown, and you give the
 * Chinese, in characters or pinyin. Extra study: nothing here moves a review or counts towards
 * the day's lessons, limits or streak. When each one comes back is prac.js's (r:ITEM).
 *
 *   #/recall      how to ask, a way in, and your words
 *   #/recall/go   one after another, until you stop
 *   #/recall/done the last run's summary (so that Back, from an item's page, finds it again)
 *
 * It asks for the characters and words you have learned. English is often shared (知道 and 认识
 * are both "to know"), so the question gives the other senses and how many characters it has,
 * and another word that fits isn't marked wrong: you get a second go.
 * Each is asked by itself, or inside a Chinese sentence with its English in its place, whichever
 * you chose (rcHow; the sentences are recallex.js's). In sentences, only those that have one are asked.
 * In the daily practice its question is drawn by grDrawTyped, in grammarstudy.js (rcQuestion).
 * Store.data.prac._recall = {best}, the most right in a row. */

'use strict';

const RC_MIN = 4;
// characters whose English says nothing on its own: they are Grammar's to practise
const RC_SKIP = new Set('的地得了着们么吗呢吧啊呀个之其而且被把');

/* an item's senses, to ask with: the main one first, up to three; none that give the answer
   away (used in 娓娓[wei3 wei3]) or that nobody could answer from (a grammar particle) */
function rcSenses(it) {
  const no = /\bpr\.|[\u3400-\u9fff[\]…]|\b(particle|classifier|measure word|variant of|surname|prefix|suffix|abbr|radical)\b/i;
  const first = String(it.mean).split(';')[0].trim();
  // (a note after it says which: "to know (a person)" is 认识, not 知道)
  const main = /^[^(]+\([^)]{2,24}\)$/.test(first) ? first : primary(it);
  if (!main || no.test(main) || no.test(first)) return [];
  const rest = String(it.mean).split(';').map(x => x.trim()).filter(x => x && !no.test(x) && x !== first && x !== main);
  return [...new Set([main, ...rest])].slice(0, 3);
}
/* what there is to ask: [key], words first (they have the clearer meanings), the commonest first */
function rcPool() {
  const items = Store.load().items, rank = k => (items[k].kind === 'word' ? 0 : 1e6) + ((HZ.index[k] || [])[0] || 1e5) + [...k].length;
  return Object.keys(items).filter(k => ['char', 'word'].includes(items[k].kind || 'char') && items[k].stage >= 1 && items[k].pin && !RC_SKIP.has(k) && rcSenses(items[k]).length)
    .sort((a, b) => rank(a) - rank(b));
}
const rcReady = pool => pool.length >= RC_MIN;

/* how it asks: in a sentence, unless you chose the word by itself */
const RC_HOW = 'hanzihome.recall';
const rcHow = () => (lsRead(RC_HOW, '') === 'word' ? 'word' : 'sentence');
const rcHowHtml = () => `<span class="ph-speed" role="group" aria-label="How to ask">${[['word', 'Word'], ['sentence', 'In a sentence']].map(([v, name]) =>
  `<button type="button" data-rc-how="${v}" aria-pressed="${rcHow() === v}">${name}</button>`).join('')}</span>`;
function rcWireHow(then) {
  app.querySelectorAll('[data-rc-how]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.rcHow === rcHow()) return;
    lsWrite(RC_HOW, b.dataset.rcHow);
    then();
  }));
}
const rcNeed = () => (rcHow() === 'sentence' ? Promise.all([need.winfo(), need.charex(), need.gpoints(), need.phrases()].map(optional)) : Promise.resolve());

/* what there is to ask that way: all of them, or those with a sentence */
function rcAskable(pool = rcPool()) {
  if (rcHow() !== 'sentence' || !RecallEx.ready()) return pool;
  const items = Store.load().items, known = new Set(), has = pool.filter(k => RecallEx.all(k, items[k].pin, rcSenses(items[k]), known).length);
  return rcReady(has) ? has : pool;
}

/* a sentence with the English standing where the word goes; the pinyin over what you haven't learned */
function rcSentence(x, known) {
  const zs = x.ex[0].split('|'), ps = x.ex[1].split('|');
  return zs.map((z, i) => i === x.at ? `<b class="rc-gap" id="rc-gap">${esc(x.sense)}</b>`
    : [...z].every(c => !isHan(c) || known.has(c)) ? `<span>${zhOne(z)}</span>` : `<ruby>${zhOne(z)}<rt>${esc(ps[i] || '')}</rt></ruby>`).join('');
}

/* {ok}; {again: why} for another of your words that means it too; {ask: what} for an answer to
   finish or put right first, which isn't an answer yet (pinyin without its tones); near: only
   the tones were wrong. Tones are checked as in reviews. */
const RC_TONES = 'Pinyin needs its tones, like ni3 hao3.';
function rcCheck(k, it, typed, sense = primary(it)) {
  const han = grHan(typed).join('');
  if (han ? han === k || han === toTrad(k) : Learn.checkPinyin(typed, it.pin)) return { ok: true };
  // (asked whatever the letters are, so that it gives nothing away)
  if (!han && !Learn.parsePinyin(typed).tones.length) return { ok: false, ask: RC_TONES };
  if (!han && !Learn.validPinyin(typed)) return { ok: false, ask: 'That isn\'t pinyin yet. Check the spelling.' };
  const items = Store.load().items, fits = o => Learn.checkMeaning(sense, o, () => true);
  const other = han ? (items[han] || ([...han].length === 1 && HZ.index[han] ? charInfo(han) : null))
    : Object.values(items).find(o => o !== it && ['char', 'word'].includes(o.kind) && Learn.checkPinyin(typed, o.pin) && fits(o));
  if (other && fits(other)) return { ok: false, again: 'That can mean it too, but it\'s another one here. Try once more.' };
  return { ok: false, near: !han && Learn.parsePinyin(typed).letters === Learn.parsePinyin(it.pin).letters };
}

/* what a wrong answer does say: {k, pin, mean}, one of your own items if there is one, or else the
   commonest in the dictionary; {k, none} for characters that aren't a word; null when there is
   nothing to tell (pinyin that is no word, or the dictionary isn't here yet) */
function rcMeant(k, typed) {
  const items = Store.load().items, mine = x => items[x] && ['char', 'word'].includes(items[x].kind || 'char') && items[x].mean;
  const tell = (x, o) => ({ k: x, pin: o.pin, mean: primary(o) });
  const entry = e => tell(e[0], { pin: e[2], mean: plainMeaning(e[3]) });
  const han = grHan(typed).join('');
  if (han) {
    if (mine(han)) return tell(han, items[han]);
    if ([...han].length === 1) return HZ.index[han] ? tell(han, charInfo(han)) : { k: han, none: true };
    if (!HZ.words) return null;
    const e = wordEntries(han)[0];
    return e ? entry(e) : { k: han, none: true };
  }
  const same = (x, pin) => x !== k && pin && Learn.checkPinyin(typed, pin), rank = x => (HZ.index[x] || [])[0] || 1e5;
  const own = Object.keys(items).filter(x => mine(x) && same(x, items[x].pin)).sort((a, b) => rank(a) - rank(b))[0];
  if (own) return tell(own, items[own]);
  const want = Learn.parsePinyin(typed).letters, letters = p => p.toLowerCase().replace(/u:/g, 'v').replace(/[^a-z]/g, '');
  const e = (HZ.words || []).find(w => letters(w[4]) === want && same(w[0], w[2]));
  if (e) return entry(e);
  const c = Object.keys(HZ.index).filter(x => same(x, HZ.index[x][2]) && HZ.index[x][3]).sort((a, b) => rank(a) - rank(b))[0];
  return c ? tell(c, charInfo(c)) : null;
}

/* one question, for the daily practice */
function rcQuestion(k) {
  const it = Store.load().items[k], senses = it ? rcSenses(it) : [];
  if (!senses.length) return null;
  const n = [...k].length, long = `${n} character${n > 1 ? 's' : ''}`;
  return { kind: 'custom', point: PH_POINT, prac: 'r:' + k, en: senses[0], full: [k, it.pin, senses.join('; ')],
    frame: `${senses.length > 1 ? `Also: ${esc(senses.slice(1).join('; '))} · ` : ''}${long}`, label: 'Your answer, in characters or pinyin', typed: RC_TONES,
    // (each syllable's first letter)
    hint: it.pin.trim().split(/\s+/).map(s => tnLetters(Learn.parsePinyin(s).letters)[0] + '…').join(' '),
    check: v => rcCheck(k, it, v), meant: v => rcMeant(k, v),
    draw(head, answered) { optional(need.words()); grDrawTyped(this, head, (...a) => { answered(...a); Sound.say(k, false, it.pin); }, answered); } };
}

/* ---- the endless run ---- */

let rcRun = null;   // {pool, queue: [key], seen, res: [ok], log: [{k, ok, fresh, senses, said}], run, best, missed, on}

/* keeps the queue eight long: what is due, then ones not asked yet with some of the older ones
   among them, and once all have come up, round again from the one left longest */
function rcFill(s) {
  const prac = Store.load().prac, e = k => prac['r:' + k], now = Date.now();
  while (s.queue.length < 8) {
    let left = s.pool.filter(k => !s.seen.has(k));
    if (!left.length) {
      s.seen = new Set(s.queue.concat(s.on || []));
      left = s.pool.filter(k => !s.seen.has(k));
      if (!left.length) return;
    }
    const due = left.filter(k => e(k) && e(k).due <= now).sort((a, b) => e(a).due - e(b).due);
    const fresh = left.filter(k => !e(k)).slice(0, 20), old = left.filter(k => e(k)).sort((a, b) => e(a).t - e(b).t);
    const from = due.length ? due.slice(0, 5) : fresh.length && (!old.length || Math.random() < 0.75) ? fresh : old.slice(0, 8);
    const k = from[Math.floor(Math.random() * from.length)];
    s.seen.add(k); s.queue.push(k);
  }
}

let rcLast = null;  // the run last wrapped up
/* the address, without drawing the page again */
const rcAt = sub => history.replaceState(history.state, '', '#/recall/' + sub);
/* first: what to begin with (the ones just missed) */
function rcGo(first = []) {
  rcAt('go');
  const pool = rcAskable();
  if (!rcReady(pool)) return rcHome();
  rcRun = { pool, queue: first.filter(k => pool.includes(k)), seen: new Set(first), res: [], log: [], run: 0, best: 0, missed: new Map(), on: null };
  rcFill(rcRun);
  rcNext();
}

const RC_X = mi('close');
/* the best run is kept however you leave */
function rcBest(s) {
  const d = Store.load(), before = (d.prac._recall || {}).best || 0;
  if (s.best > before) { d.prac._recall = { best: s.best }; Store.save(); }
  return before;
}
/* the cross leaves; Wrap up shows how it went */
function rcWireHead() {
  document.getElementById('rc-wrap').addEventListener('click', rcDone);
  document.getElementById('rc-stop').addEventListener('click', () => { rcBest(rcRun); rcRun = null; go('/practice'); });
}
function rcHead(s) {
  const right = s.res.filter(Boolean).length, wrong = s.res.length - right;
  return `<div class="rv-head"><button type="button" class="rv-icon" id="rc-stop" aria-label="Leave. Your answers are kept" title="Leave. Your answers are kept">${RC_X}</button><span class="rv-title rc-title">Recall</span>
      <span class="rv-flex"></span>${s.run > 1 ? `<span class="rc-run">${s.run} in a row</span>` : ''}
      <span class="rv-dot ok">${right}<span class="sr-only"> right</span></span><span class="rv-dot bad">${wrong}<span class="sr-only"> missed</span></span>
      <button type="button" class="btn quiet small" id="rc-wrap"${s.res.length ? '' : ' disabled'}>Wrap up</button></div>
    <div class="rc-trail" aria-hidden="true">${s.res.slice(-30).map(ok => `<i class="${ok ? 'ok' : 'bad'}"></i>`).join('')}<i class="now"></i></div>`;
}
/* a square for each character: empty, then with its first letter, then filled in */
function rcSlots(k, pin, how) {
  const cs = [...k], ps = pin.trim().split(/\s+/), each = ps.length === cs.length;
  return `<div class="rc-slots${cs.length > 4 ? ' many' : cs.length === 4 ? ' four' : ''}${how ? ' ' + how : ''}" role="img" aria-label="${how === 'full' ? esc(`${k}, ${pin}`) : `${cs.length} character${cs.length > 1 ? 's' : ''}`}">${cs.map((c, i) => `<span class="rc-slot" style="--i:${i}">
      <b class="han">${how === 'full' ? zhOne(c) : how && each ? tnLetters(Learn.parsePinyin(ps[i]).letters)[0] + '…' : ''}</b><small>${how === 'full' && each ? esc(ps[i]) : ''}</small></span>`).join('')}</div>
    ${each || !how ? '' : `<p class="rc-pin">${how === 'full' ? esc(pin) : ps.map(p => tnLetters(Learn.parsePinyin(p).letters)[0] + '…').join(' ')}</p>`}`;
}

function rcNext() {
  const s = rcRun, was = deckState();
  s.on = null;
  let k, it, senses;
  // (an item can have gone since the run began)
  do { k = s.queue.shift(); it = k && Store.load().items[k]; senses = it ? rcSenses(it) : []; } while (k && !senses.length);
  if (!k) return rcDone();
  s.on = k;
  rcFill(s);
  const kind = x => (Store.load().items[x] || {}).kind || 'char', n = [...k].length;
  // (the same sentence if it is only drawn again)
  const known = laKnown(), x = rcHow() !== 'sentence' || !RecallEx.ready() ? null : s.ask && s.ask.k === k ? s.ask.x : RecallEx.pick(k, it.pin, senses, known);
  s.ask = x && { k, x };
  const behind = `<div class="dk-behind dk-next" aria-hidden="true">${s.queue.slice(0, 2).map((x, i) => `<span class="dk-b b${i + 1} ${kind(x)}"></span>`).reverse().join('')}</div>`;
  app.innerHTML = `${rcHead(s)}
    <section class="rc" aria-label="Question ${s.res.length + 1}">
      ${deck(`<div class="lx-band ${kind(k)} rc-band${x ? ' rc-in-s' : ''}">${x ? `<h1 class="rc-sent han" lang="zh">${rcSentence(x, known)}</h1><p class="rc-also" id="rc-means"${x.said ? ' hidden' : ''}>${esc(x.ex[2])}</p>`
            : `<h1 class="rc-en${senses[0].length > 22 ? ' long' : ''}">${esc(senses[0])}</h1>`}
          ${!x && senses.length > 1 ? `<p class="rc-also">${esc(senses.slice(1).join(' · '))}</p>` : ''}<div id="rc-slots">${rcSlots(k, it.pin, '')}</div><span class="lx-kind">${kindName(it)}</span></div>`,
        behind, `<span id="rc-foot">${miAsk('words', 'Chinese')}</span>`, `<span class="dk-stage">${n === 1 ? '1 character' : `${n} characters`}</span>`, 'rk')}
      <form class="rc-form" id="rc-form" autocomplete="off">
        <input id="rc-in" class="rv-input" type="text" lang="zh" enterkeyhint="go" spellcheck="false" autocorrect="off" autocapitalize="off" placeholder="Characters or pinyin" aria-label="Your answer, in characters or pinyin">
        <p class="rc-note" id="rc-note" aria-live="polite">${RC_TONES}</p><div id="rc-said" aria-live="polite"></div>
        <div class="rc-acts" id="rc-acts"><button type="button" class="btn quiet" id="rc-hint">Hint</button><button type="button" class="btn quiet" id="rc-show">Show me</button><button type="submit" class="btn">Check</button></div>
      </form>${s.res.length ? '' : `<div class="rc-how-at">${rcHowHtml()}</div>`}</section>`;
  const el = id => document.getElementById(id), input = el('rc-in'), note = el('rc-note');
  let over = false, again = false;
  const head = () => {
    app.querySelector('.rv-head').remove();
    app.querySelector('.rc-trail').outerHTML = rcHead(s);
    rcWireHead();
  };
  const say = () => (x ? lsSay(x.ex) : Sound.say(k, true, it.pin));
  const paint = ok => {
    input.classList.toggle('ok', ok);
    input.classList.toggle('bad', !ok);
    el('rc-foot').textContent = `Comes back ${Prac.when(Store.load().prac['r:' + k].due, Date.now())}`;
  };
  /* what you did say, under a wrong answer */
  const tell = v => {
    const m = rcMeant(k, v), box = el('rc-said');
    s.log[s.log.length - 1].said = m;
    box.innerHTML = !m ? '' : m.none ? `<p class="rc-said"><span class="han">${esc(m.k)}</span><span>isn't a word in the dictionary</span></p>`
      : `<button type="button" class="rc-said" aria-label="You said ${esc(`${m.k}, ${m.pin}, ${m.mean}`)}. Hear it"><small>You said</small><span class="han">${zhOne(m.k)}</span><span><b>${esc(m.pin)}</b> ${esc(m.mean)}</span></button>`;
    if (m && !m.none) box.firstElementChild.addEventListener('click', () => { Sound.say(m.k, true, m.pin); input.focus({ preventScroll: true }); });
  };
  const settle = (ok, v, near) => {
    over = true;
    const fresh = !Store.load().prac['r:' + k];
    const log = pracLog('r:' + k, ok), run = s.run, best = s.best, had = s.missed.has(k);
    s.ask = null;
    s.res.push(ok);
    s.log.push({ k, ok, fresh, senses });
    s.run = ok ? s.run + 1 : 0;
    s.best = Math.max(s.best, s.run);
    // (one you missed comes round again soon, while you still half remember it)
    if (!ok) { s.missed.set(k, senses); s.queue = s.queue.filter(x => x !== k); s.queue.splice(4, 0, k); }
    head();
    el('rc-slots').innerHTML = rcSlots(k, it.pin, 'full');
    if (x) { el('rc-gap').textContent = zhOne(k); el('rc-gap').classList.add('full'); el('rc-means').hidden = false; }
    const how = app.querySelector('.rc-how-at');
    if (how) how.remove();
    input.readOnly = true;
    if (!v) input.value = k;
    paint(ok);
    note.textContent = ok ? '' : near ? 'Right sounds, wrong tones. It comes round again soon.' : v ? 'Not that one. It comes round again soon.' : 'It comes round again soon.';
    note.className = `rc-note${near ? ' near' : ''}`;
    el('rc-acts').innerHTML = `<button type="button" class="btn quiet" id="rc-hear" aria-label="Hear it">${mi('play', 'at lead')}Hear it</button>
      ${!ok && v ? '<button type="button" class="btn quiet" id="rc-mine">Mine was right too</button>' : ''}<button type="submit" class="btn">Next</button>`;
    el('rc-hear').addEventListener('click', say);
    const mine = el('rc-mine');
    if (mine) mine.addEventListener('click', () => {
      pracPut('r:' + k, log);          // (as if it had not been missed)
      pracLog('r:' + k, true);
      s.res[s.res.length - 1] = true;
      Object.assign(s.log[s.log.length - 1], { ok: true, said: null });
      el('rc-said').innerHTML = '';
      s.run = run + 1;
      s.best = Math.max(best, s.run);
      if (!had) s.missed.delete(k);
      s.queue.splice(s.queue.indexOf(k), 1);
      head(); paint(true);
      note.textContent = 'Counted as right.';
      mine.remove();
      input.focus({ preventScroll: true });
    });
    if (!ok && v) {
      tell(v);
      // (the dictionary may still be on its way)
      if (!HZ.words) need.words().then(() => { if (rcRun === s && s.on === k && !s.res[s.res.length - 1]) tell(v); }).catch(() => {});
    }
    if (ok) Sound.ding();
    Sound.say(k, false, it.pin);
    // (the keyboard stays up on a phone, and Enter goes on)
    input.focus({ preventScroll: true });
  };
  el('rc-form').addEventListener('submit', e => {
    e.preventDefault();
    if (over) return rcNext();
    const v = input.value.trim();
    if (!v) return;
    const res = rcCheck(k, it, v, x ? x.sense : undefined);
    if (res.ask || (res.again && !again)) {
      if (!res.ask) again = true;
      note.textContent = res.ask || res.again;
      note.classList.add('on');
      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');
      // (to finish it, the cursor stays where it was; another word is typed over)
      return res.ask ? input.focus() : input.select();
    }
    settle(res.ok, v, res.near);
  });
  el('rc-hint').addEventListener('click', () => {
    el('rc-slots').innerHTML = rcSlots(k, it.pin, 'hint');
    if (x) el('rc-means').hidden = false;
    el('rc-hint').disabled = true;
    input.focus({ preventScroll: true });
  });
  el('rc-show').addEventListener('click', () => settle(false, ''));
  rcWireHead();
  // (the same word asked the other way, or another if it has no sentence)
  rcWireHow(async () => { await rcNeed(); if (rcRun === s && s.on === k && !over) rcGo(rcAskable().includes(k) ? [k] : []); });
  input.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  stackForward(was);
}

/* wrapped up: how it went, what to see again (with what you said instead), and what you can say */
function rcDone() {
  const s = rcRun || rcLast, right = s.res.filter(Boolean).length, of = s.res.length;
  rcRun = null;
  if (!of) return go('/recall');
  rcLast = s;
  rcAt('done');
  if (s.before === undefined) s.before = rcBest(s);
  const d = Store.load(), before = s.before, missed = [...s.missed.keys()], pct = Math.round(100 * right / of);
  const last = k => s.log.filter(x => x.k === k).pop(), item = k => d.items[k] || {};
  const good = [...new Set(s.log.filter(x => x.ok).map(x => x.k))].filter(k => !s.missed.has(k));
  const fresh = s.log.filter(x => x.fresh && x.ok).length, record = s.best > before && s.best > 1;
  const stat = (ico, colour, big, small) => `<div class="dp-tile dp-sum">${miPic(ico, colour)}<span><b>${big}</b><small>${small}</small></span></div>`;
  /* the one pressed: what it is, each try, and what you said instead */
  const detail = k => {
    const x = last(k), it = item(k), log = s.log.filter(y => y.k === k), e = d.prac['r:' + k];
    const said = [...new Map(log.filter(y => y.said).map(y => [y.said.k, y.said])).values()], word = (it.kind || 'char') === 'word';
    return `<div class="rc-d"><div class="rc-d-top${word ? ' is-word' : ''}"><b class="han${[...k].length > 3 ? ' long' : ''}">${zhOne(k)}</b><span>${esc(it.pin || '')}</span></div>
      <div class="rc-d-text"><h3>${esc(x.senses[0])}</h3>${x.senses.length > 1 ? `<p>${esc(x.senses.slice(1).join('; '))}</p>` : ''}
        ${said.map(m => `<p class="rc-d-said">You said <span class="han">${m.none ? esc(m.k) : zhOne(m.k)}</span>${m.none ? '' : ` ${esc(m.pin)}, ${esc(m.mean)}`}</p>`).join('')}
        <p class="rc-d-tries">${log.map(y => `<i class="${y.ok ? 'ok' : 'bad'}">${y.ok ? 'Right' : 'Missed'}</i>`).join('')}${e ? `<span>Back ${Prac.when(e.due, Date.now())}</span>` : ''}</p></div>
      <div class="rc-d-acts"><button type="button" class="btn quiet" data-rc="${esc(k)}">${mi('play', 'at lead')}Hear it</button><a class="btn quiet" href="${itemHref(k)}">Open its page</a></div></div>`;
  };
  const asked = [...new Set(s.log.map(x => x.k))].filter(k => d.items[k]), gone = missed.filter(k => d.items[k]);
  const since = gone.filter(k => last(k).ok), still = gone.filter(k => !last(k).ok), can = good.filter(k => d.items[k]);
  const items = asked.length ? itemsCard(asked, { id: 'rc-items', title: 'Items', big: true, detail, first: still[0] || since[0] || asked[0], pick: new Set(gone),
    count: `<b>${asked.length}</b> asked`, dueAt: k => (d.prac['r:' + k] || {}).due,
    mark: k => !s.missed.has(k) ? '' : last(k).ok ? 'mk-since' : 'mk-miss',
    tabs: [['all', 'Result'], ['type', 'By type'], ['next', 'Comes back']],
    views: [['result', 'Result', [['Missed', still, still.length], ['Missed, then right', since, since.length], ['Right', can, can.length]]]] }) : '';
  app.innerHTML = `<div class="dp-wrap rc-end">
    <section class="rc-score"><div class="rc-ring" style="--p:${pct}" role="img" aria-label="${pct}% right"><b>${pct}<small>%</small></b></div>
      <div class="rc-how"><h1>${right} of ${of} right</h1>
        <p>${record ? 'Your longest run without a miss yet.' : missed.length ? 'The ones you missed come back soon.' : of > 4 ? 'You didn\'t miss a single one.' : 'Stop and start whenever you like.'}</p>
        <div class="rc-marks" aria-hidden="true">${s.res.slice(-60).map(ok => `<i${ok ? '' : ' class="bad"'}></i>`).join('')}</div></div></section>
    <div class="rc-stats">${stat('recall', 'sky', s.best, 'in a row at best')}${stat('learn', 'mint', fresh, 'right first time asked')}${stat('back', 'yellow', missed.length, 'to see again')}</div>
    ${items}
    <p class="dp-acts">${missed.length ? '<button type="button" class="btn" id="rc-redo">Go over the misses</button>' : ''}<button type="button" class="btn${missed.length ? ' quiet' : ''}" id="rc-more">Keep going</button><a class="btn quiet" href="#/practice">Back to Practice</a></p></div>`;
  const card = document.getElementById('rc-items');
  wireItemsCard(card, detail);
  if (card) card.addEventListener('click', e => { const b = e.target.closest('[data-rc]'); if (b) Sound.say(b.dataset.rc, true, item(b.dataset.rc).pin); });
  document.getElementById('rc-more').addEventListener('click', () => rcGo());
  const redo = document.getElementById('rc-redo');
  if (redo) {
    redo.addEventListener('click', () => rcGo(missed));
    // (pointing at it lights up the ones it goes over)
    for (const [ev, on] of [['pointerenter', true], ['pointerleave', false]]) redo.addEventListener(ev, () => card && card.classList.toggle('preview', on));
  }
  (redo || document.getElementById('rc-more')).focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

/* the page: how many you can say, and the items themselves, in English; tap one to turn it over */
const RC_SHOWN = 60;
function rcHome() {
  const pool = rcPool(), { items, prac } = Store.load(), best = (prac._recall || {}).best || 0;
  const how = k => { const e = prac['r:' + k]; return !e ? 'n' : e.n > 0 ? 'k' : 'l'; };
  const of = { all: pool, k: [], l: [], n: [] };
  for (const k of pool) of[how(k)].push(k);
  const due = rcAskable(pool).filter(k => prac['r:' + k] && prac['r:' + k].due <= Date.now()).length, ready = rcReady(pool);
  app.innerHTML = `${ppHero('recall', { title: 'Recall', line: ready ? (rcHow() === 'sentence' ? 'Say the word the sentence is missing' : 'See the English, say the Chinese') : 'Learn a few characters or words first',
      acts: ready ? ppGo('/recall/go') + rcHowHtml() : ppGo('/study', 'Go to Today'),
      under: pool.length ? `<div class="pp-far"><p><span><b>${num(of.k.length)}</b> of ${num(pool.length)} you can say</span>${due ? `<span>${num(due)} due</span>` : ''}${best ? `<span>Best run ${num(best)}</span>` : ''}</p>${ppBar(of.k.length / pool.length)}</div>` : '' })}
    ${pool.length ? `<section class="pp-sec">${ppHead('Your words', 'Tap one to turn it over')}
      <div id="rc-show"></div><div class="rc-tiles" id="rc-tiles"></div><div id="rc-more"></div></section>` : ''}`;
  rcWireHow(async () => {
    await rcNeed();
    if (!app.querySelector('.k-recall [data-rc-how]')) return;
    rcHome();
    app.querySelector(`[data-rc-how="${rcHow()}"]`).focus({ preventScroll: true });
  });
  if (!pool.length) return;
  const el = id => document.getElementById(id);
  let show = 'all', many = RC_SHOWN;
  const tile = k => `<button type="button" class="pp-tile pp-${how(k)}" data-k="${esc(k)}"><b>${esc(rcSenses(items[k])[0])}</b></button>`;
  const draw = () => {
    el('rc-show').innerHTML = ppPills([['all', 'All', pool.length], ['k', 'Can say', of.k.length], ['l', 'Learning', of.l.length], ['n', 'Not yet', of.n.length]], show, 'Show');
    el('rc-tiles').innerHTML = of[show].slice(0, many).map(tile).join('') || '<p class="empty">None yet.</p>';
    el('rc-more').innerHTML = ppMore(of[show].length - many);
  };
  el('rc-show').addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    show = b.dataset.v; many = RC_SHOWN;
    draw();
    app.querySelector(`#rc-show [data-v="${show}"]`).focus({ preventScroll: true });
  });
  el('rc-more').addEventListener('click', e => { if (e.target.closest('button')) { many += RC_SHOWN * 2; draw(); } });
  el('rc-tiles').addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k, up = b.classList.toggle('up');
    b.innerHTML = up ? `<span class="han">${itemHtml(k)}</span><small>${esc(items[k].pin)}</small>` : `<b>${esc(rcSenses(items[k])[0])}</b>`;
  });
  draw();
}

async function pageRecall(sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  // drawn again in the middle of a run (the theme changed): carry on with it, the same question if not answered yet
  const was = sub === 'go' && rcRun && document.getElementById('rc-in');
  if (was) { if (!was.readOnly && rcRun.on) rcRun.queue.unshift(rcRun.on); return rcNext(); }
  app.innerHTML = LOADING;
  await Promise.all([optional(need.audio()), rcNeed()]);
  if (!_live()) return;
  optional(need.words());   // (to say what a wrong answer means; not waited for)
  if (sub === 'go') rcGo();
  else if (sub === 'done' && rcLast) { rcRun = null; rcDone(); } else rcHome();
}
