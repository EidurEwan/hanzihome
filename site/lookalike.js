/* lookalike.js — practice telling look-alike characters apart (#/lookalikes).
 *
 * The look-alikes come from data/lookalike.js (build/export_lookalikes.js): for each
 * common character, the common characters that look like it, 请 情 清 晴 睛, 未 末,
 * 己 已 巳. A round is twelve questions, using only characters you have learned
 * (Learn.knownChars), each set beside up to three of its look-alikes you have learned too:
 *   pick: "Which is qíng, feelings?", choosing among the characters;
 *   mean: a character, choosing its meaning among theirs.
 * After each answer the set is shown side by side, each with its pinyin, meaning and
 * parts, the parts that tell them apart marked.
 *
 * #/lookalikes is every set of learned look-alikes and how you do on each; #/lookalikes/go a round.
 * #/lookalikes/<characters> practises those characters and their look-alikes, the learned
 * ones again (the character page's "Looks like" links there). Practice doesn't touch the review
 * schedule: when each comes back in the daily practice is prac.js's, and how often you mix it up
 * is kept on this device (localStorage), so the ones you miss come up more. Needs app.js and study.js. */

'use strict';

const LA_STATS = 'hanzihome.lookalike';   // {char: [right, wrong, last time]}
const LA_ROUND = 12;
let laState = null;

const laNeed = () => Promise.all([
  HZ.lookalike ? null : loadScript('data/lookalike.js'),
  optional(need.comps()),
]);
const laStats = () => { try { return JSON.parse(localStorage.getItem(LA_STATS) || '{}'); } catch (e) { return {}; } };
function laLog(c, ok) {
  pracLog('l:' + c, ok);
  const s = laStats(), x = s[c] || [0, 0, 0];
  x[ok ? 0 : 1]++;
  x[2] = Date.now();
  s[c] = x;
  try { localStorage.setItem(LA_STATS, JSON.stringify(s)); } catch (e) { /* private mode */ }
}

const laPin = c => (HZ.index[c] || [])[2] || '';
const laMean = c => String((HZ.index[c] || [])[3] || '').split(/;\s*/)[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();
const laLike = c => [...((HZ.lookalike || {})[c] || '')];

const laKnown = () => Learn.knownChars(Store.load());
/* the look-alikes of a character that you have learned */
const laKnownLike = (c, known) => laLike(c).filter(x => known.has(x));

/* one question: the character among its look-alikes, or its meaning among theirs */
function laQuestion(t, known) {
  const opts = shuffle([t, ...laKnownLike(t, known).slice(0, 3)]);   // the most alike first
  const kind = new Set(opts.map(laMean)).size === opts.length && Math.random() < 0.4 ? 'mean' : 'pick';
  return { t, opts, kind };
}

/* a round: which characters to ask, the ones mixed up most (and not seen lately)
   first, then a little at random */
function laRound(only) {
  const known = laKnown(), stats = laStats(), now = Date.now();
  const pool = (only ? [...new Set([...only].flatMap(c => [c, ...laLike(c)]))] : [...known])
    .filter(c => known.has(c) && laKnownLike(c, known).length);
  const weight = c => {
    const [r, w, t] = stats[c] || [0, 0, 0];
    const fresh = Math.min(1, (now - t) / 864e5);              // seen today: less likely
    return (1 + 3 * w / (r + w + 1)) * (0.4 + 0.6 * fresh) * (0.5 + Math.random());
  };
  const picks = pool.map(c => [c, weight(c)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const qs = [];
  for (let i = 0; qs.length < LA_ROUND && picks.length; i++) {
    qs.push(laQuestion(picks[i % picks.length], known));
    if (i >= picks.length * 3) break;
  }
  return { qs, i: 0, right: 0, missed: [], answered: null, only };
}

/* the learned characters in the sets they are mixed up in, two or three to a set:
   [{cs, right, of, how}], how: n new, l still mixed up, k told apart */
function laSets() {
  const known = laKnown(), stats = laStats(), rank = c => (HZ.index[c] || [])[0] || 1e5, used = new Set(), sets = [];
  for (const c of [...known].sort((a, b) => rank(a) - rank(b))) {
    if (used.has(c)) continue;
    const like = laKnownLike(c, known), free = like.filter(x => !used.has(x));
    if (!like.length) continue;
    const cs = [c, ...(free.length ? free.slice(0, 2) : like.slice(0, 1))];
    cs.forEach(x => used.add(x));
    const right = cs.reduce((n, x) => n + (stats[x] || [0])[0], 0), of = right + cs.reduce((n, x) => n + (stats[x] || [0, 0])[1], 0);
    sets.push({ cs, right, of, how: !of ? 'n' : right / of < .8 ? 'l' : 'k' });
  }
  const at = { l: 0, n: 1, k: 2 };
  return sets.sort((a, b) => at[a.how] - at[b.how] || (a.how === 'l' ? a.right / a.of - b.right / b.of : 0));
}

/* the page: the set you mix up most, then every set, each to practise on its own */
const LA_SHOWN = 24;
function laHome() {
  const sets = laSets(), top = sets[0], n = h => sets.filter(s => s.how === h).length, ch = c => `<span class="han">${zhOne(c)}</span>`;
  const two = top && `${ch(top.cs[0])} and ${ch(top.cs[1])}`;
  app.innerHTML = `${ppHero('look', { title: 'Look-alikes', line: !top ? 'Learn two characters that look alike first' : top.how === 'l' ? `You mix up ${two} the most` : `Can you tell ${two} apart?`,
      acts: top ? `${ppGo('/lookalikes/go')}<span>${LA_ROUND} questions</span>` : ppGo('/study', 'Go to Today') })}
    ${top ? `<section class="pp-sec">${ppHead('Tell them apart', 'Tap a set to practise just that one')}<div id="la-show"></div><div class="la-sets" id="la-sets"></div><div id="la-more"></div></section>` : ''}`;
  if (!top) return;
  const el = id => document.getElementById(id);
  let show = 'all', many = LA_SHOWN;
  const draw = () => {
    const list = sets.filter(s => show === 'all' || s.how === show);
    el('la-show').innerHTML = ppPills([['all', 'All', sets.length], ['l', 'Mixed up', n('l')], ['k', 'Told apart', n('k')], ['n', 'New', n('n')]], show, 'Show');
    el('la-sets').innerHTML = list.slice(0, many).map(s => `<a class="pp-tile pp-${s.how}" href="#/lookalikes/${encodeURIComponent(s.cs.join(''))}" aria-label="Practise ${s.cs.join(' and ')}">
      <span class="la-split n${s.cs.length}">${s.cs.map(c => `<span class="han">${zhOne(c)}</span>`).join('')}</span><span class="la-say"><span>${s.cs.map(c => esc(laMean(c).split(',')[0])).join(', ')}</span>
      <small>${s.of ? `${s.right} of ${s.of} right` : 'New'}</small></span></a>`).join('') || '<p class="empty">None yet.</p>';
    el('la-more').innerHTML = ppMore(list.length - many);
  };
  el('la-show').addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    show = b.dataset.v; many = LA_SHOWN;
    draw();
    app.querySelector(`#la-show [data-v="${show}"]`).focus({ preventScroll: true });
  });
  el('la-more').addEventListener('click', e => { if (e.target.closest('button')) { many += LA_SHOWN * 2; draw(); } });
  draw();
}

/* sub: nothing for the page, 'go' for a round, or the characters to practise */
async function pageLookalikes(sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await laNeed();
  if (!_live()) return;
  if (!HZ.lookalike) { app.innerHTML = '<div class="card"><p class="empty">The look-alike list didn\'t load. Try again.</p></div>'; return; }
  laState = null;
  if (!sub) return laHome();
  laState = laRound(sub === 'go' ? null : sub);
  drawLookalike();
}

/* the parts each character has that the others in its set don't */
function laParts(opts) {
  const parts = c => (HZ.comps && HZ.comps[c]) || [];
  const out = opts.map(c => {
    const mine = parts(c);
    const elsewhere = opts.filter(o => o !== c).map(parts);
    return mine.map(p => ({ p, own: !elsewhere.every(o => o.includes(p)) }));
  });
  // nothing shared (买 卖 are split differently): no part to set the others against
  if (out.every(ps => ps.every(x => x.own))) out.forEach(ps => ps.forEach(x => { x.own = false; }));
  return out;
}

function drawLookalike() {
  const s = laState;
  if (!s || !s.qs.length) {
    app.innerHTML = '<h1 class="page-title">Look-alikes</h1>' + withRail(`<section class="card">
      <p class="empty">Nothing to practise yet. Learn two characters that look alike first.</p><p><a class="btn quiet" href="#/lookalikes">All look-alikes</a></p></section>`, true);
    return;
  }
  if (s.i >= s.qs.length) return s.onDone ? s.onDone(s) : laDone();
  const q = s.qs[s.i], a = s.answered;
  const head = s.head || practiceHead(`Look-alikes${s.only ? `: ${zhOne(s.only)}` : ''}`, s.i, s.qs.length, s.res || [], s.onDone ? null : '#/lookalikes');
  const state = c => !a ? '' : c === q.t ? ' right' : c === a.choice ? ' wrong' : ' dim';
  const card = (face, foot) => deck(`<div class="lx-band char">${face}<span class="lx-kind">Look-alikes</span></div>`, '', foot, '', 'rk');
  let ask;
  if (q.kind === 'pick') {
    ask = `${card(`<div class="la-cue"><b>${esc(laPin(q.t))}</b><span>${esc(laMean(q.t))}</span></div>`, miAsk('apart', 'Character'))}
      <div class="la-opts">${q.opts.map((c, n) => `<button class="la-opt${state(c)}" data-c="${esc(c)}" ${a ? 'disabled' : ''}
        aria-label="Option ${n + 1}"><span class="han">${zhOne(c)}</span><small>${n + 1}</small></button>`).join('')}</div>`;
  } else {
    ask = `${card(`<div class="lx-glyph han">${zhOne(q.t)}</div>`, miAsk('book', 'Meaning'))}
      <div class="la-means">${q.opts.map((c, n) => `<button class="la-mean${state(c)}" data-c="${esc(c)}" ${a ? 'disabled' : ''}>
        <small>${n + 1}</small><b>${esc(laPin(c))}</b> ${esc(laMean(c))}</button>`).join('')}</div>`;
  }
  const parts = laParts(q.opts);
  const compare = a ? `<section class="card la-compare">
      <p class="la-verdict ${a.ok ? 'ok' : 'bad'}">${a.ok ? 'Right!' : `That was ${zhOne(a.choice)}. This one is ${zhOne(q.t)}.`}</p>${pracWhen('l:' + q.t)}
      <div class="la-set">${q.opts.map((c, n) => `<a class="la-card${c === q.t ? ' target' : ''}" href="#/character/${encodeURIComponent(c)}" target="_blank">
        <span class="han">${zhOne(c)}</span><b>${esc(laPin(c))}</b><span class="m">${esc(laMean(c))}</span>
        ${parts[n].length ? `<span class="la-parts">${parts[n].map(x => `<i class="${x.own ? 'own' : ''}">${esc(x.p)}</i>`).join('+')}</span>` : ''}</a>`).join('')}</div>
      ${parts.some(ps => ps.some(x => x.own)) ? '<p class="small muted">The highlighted parts are what tell them apart.</p>' : ''}
      <p class="row"><button class="btn" id="la-next">${s.head || s.i + 1 < s.qs.length ? 'Next' : 'See how you did'}</button>
        <span class="small muted">or press Enter</span></p></section>` : '';
  app.innerHTML = head + `<section class="la-q">${ask}</section>` + compare;
  if (!a) Motion.play(app.querySelector('.la-q'), 'm-deal');
  else {
    const right = app.querySelector('.la-opt.right, .la-mean.right'), wrong = app.querySelector('.la-opt.wrong, .la-mean.wrong');
    Motion.play(right, 'm-pop');
    Motion.play(wrong, 'm-shake');
    Motion.play(app.querySelector('.la-compare'), 'm-rise');
    document.getElementById('la-next').focus();
  }
  app.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => laAnswer(b.dataset.c)));
  const next = document.getElementById('la-next');
  if (next) next.addEventListener('click', laNext);
}

function laAnswer(c) {
  const s = laState, q = s.qs[s.i];
  if (!q || s.answered) return;
  const ok = c === q.t;
  s.answered = { choice: c, ok };
  (s.res = s.res || []).push(ok);
  if (ok) { s.right++; Sound.ding(); } else s.missed.push([q.t, c]);
  laLog(q.t, ok);
  drawLookalike();
}

function laNext() {
  laState.i++;
  laState.answered = null;
  drawLookalike();
}

function laDone() {
  const s = laState, n = s.qs.length, pct = Math.round((100 * s.right) / n);
  const pairs = [...new Map(s.missed.map(([t, c]) => [[t, c].sort().join(''), [t, c]])).values()];
  app.innerHTML = '<h1 class="page-title">Look-alikes</h1>' + withRail(`
    <section class="card rs-head">
      <div class="rs-ring" style="--p:${pct}"><div><b>${pct}%</b><span>told apart</span></div></div>
      <div>
        <div class="rs-stats">
          <div><b>${n}</b><span>questions</span></div>
          <div class="ok"><b>${s.right}</b><span>right</span></div>
          <div class="bad"><b>${n - s.right}</b><span>mixed up</span></div>
        </div>
        <div class="rs-actions"><button class="btn" id="la-again">Another round</button>
          <a class="btn quiet" href="#/lookalikes">All look-alikes</a></div>
      </div>
    </section>
    ${pairs.length ? `<section class="card"><h2 class="caps">Mixed up</h2>
      <div class="la-pairs">${pairs.map(([t, c]) => `<div>${[t, c].map(x => `<a href="#/character/${encodeURIComponent(x)}">
        <span class="han">${zhOne(x)}</span><b>${esc(laPin(x))}</b><span>${esc(laMean(x))}</span></a>`).join('<em>≠</em>')}
        <button class="btn quiet" data-again="${esc(t + c)}">Practise these</button></div>`).join('')}</div></section>` : ''}`, true);
  Motion.countUp(app);
  if (pct >= 80) Motion.confetti(app.querySelector('.rs-ring'));
  document.getElementById('la-again').addEventListener('click', () => { laState = laRound(s.only); drawLookalike(); });
  app.querySelectorAll('[data-again]').forEach(b => b.addEventListener('click', () => {
    location.hash = '#/lookalikes/' + encodeURIComponent(b.dataset.again);
  }));
  laState = null;
}

/* keys: 1 to 4 answer, Enter goes on */
document.addEventListener('keydown', e => {
  const s = laState;
  if (!s || !/^\/(lookalikes|weak|practice\/today)/.test(currentPath()) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input, textarea, select')) return;
  const q = s.qs[s.i];
  if (!q) return;
  if (!s.answered && /^[1-4]$/.test(e.key) && q.opts[+e.key - 1]) { e.preventDefault(); laAnswer(q.opts[+e.key - 1]); }
  else if (s.answered && e.key === 'Enter') { e.preventDefault(); laNext(); }
});

/* the character page's "Looks like": its look-alikes, and a way to practise them */
function lookalikeSection(ch) {
  const like = laLike(ch);
  if (!like.length) return '';
  return `<h3 class="sub-h">Looks like</h3>
    <div class="decomp-box pad">
      <p class="muted small">Characters easily mixed up with ${zhOne(ch)}:</p>
      <div class="chips">${like.map(c => chip(c)).join('')}</div>
      ${laKnownLike(ch, laKnown()).length && laKnown().has(ch)
        ? `<p style="margin-top:12px"><a class="btn quiet" href="#/lookalikes/${encodeURIComponent(ch)}">Practise telling them apart</a></p>`
        : '<p class="small muted" style="margin-top:12px">Learn this and one of them to practise the pair.</p>'}
    </div>`;
}
