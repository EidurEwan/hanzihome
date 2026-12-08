/* weak.js — Weak spots (#/weak): one short round on what you keep missing, whatever kind of
 * thing it is. Extra study: nothing here changes when reviews come back, or counts towards the
 * day's lessons, reviews, limits or streak.
 *
 * It finds, and asks in this order, each only if there is something to ask:
 *   items   characters, words, components and sounds you keep missing (Learn.weakItems), in the
 *           reviews' own practice mode
 *   looks   characters you mix up with their look-alikes (lookalike.js), both of them learned
 *   tones   the tone your ear is worst at, with the one it hears it as (tones.js)
 *
 * Mixed practice (#/weak/mix) also asks a few Choose the word sentences (writing.js).
 *
 * An item you get right here steps back for a few days, so the next round isn't the same one
 * (Store.data.weak = {key: when}); a look-alike or a tone improves as its own record does.
 *
 *   #/weak        what is weak, and the button to start
 *   #/weak/next   carries on after the part played on the reviews' page */

'use strict';

const WK_ITEMS = 5, WK_LOOKS = 5, WK_TONES = 6;
const WK_LABEL = { items: 'Characters', words: 'Choose the word', looks: 'Look-alikes', tones: 'Tones' };
let wkState = null;

/* look-alikes you mix up at least one time in three (the record is kept on this device) */
function wkLooks() {
  const stats = laStats(), known = laKnown();
  if (!HZ.lookalike && Object.keys(stats).length) laNeed().catch(() => {});   // (for the next count)
  return Object.keys(stats).filter(c => {
    const [r, w] = stats[c];
    // (until the look-alikes are loaded none counts, or Today would promise a round the page hasn't)
    return w >= 1 && w / (r + w) >= 1 / 3 && known.has(c) && !!HZ.lookalike && laKnownLike(c, known).length;
  }).sort((a, b) => stats[b][1] - stats[a][1]).slice(0, 3);
}
const wkItems = () => {
  const d = Store.load();
  return Learn.weakItems(d.items, Date.now(), d.weak);
};
const wkTones = () => tnWeak(Store.load().tones);
/* how much there is to work on, for the tile on Today */
// (a round takes WK_ITEMS of the weak items, so that is what there is to work on now)
const wkCount = () => Math.min(wkItems().length, WK_ITEMS) + wkLooks().length + (wkTones() ? 1 : 0);

const wkTile = (k, kind) => `<a class="ls-tile ${kind} han" href="${itemHref(k)}" target="_blank" rel="noopener" aria-label="${esc(itemText(k))}, opens in a new tab">${itemHtml(k)}</a>`;

function wkOverview() {
  const d = Store.load(), items = wkItems().slice(0, WK_ITEMS), looks = wkLooks(), tones = wkTones();
  const parts = (items.length ? 1 : 0) + (looks.length ? 1 : 0) + (tones ? 1 : 0), n = items.length + looks.length + (tones ? 1 : 0);
  app.innerHTML = '<h1 class="page-title">Weak spots</h1>' + withRail(!parts ? `<section class="card">
      <p class="empty">Nothing to work on yet.</p>
      <p class="small muted">What you keep missing in reviews, look-alikes and tones will show up here.</p>
      <p><a class="btn quiet" href="#/study">Back to Today</a></p></section>` : `
    ${heroCard({ kind: 'char', eyebrow: `${n} you keep missing`,
      chips: [...items.slice(0, 4).map(k => `<span class="han">${itemHtml(k)}</span>`), ...looks.slice(0, Math.max(0, 4 - items.length)).map(c => `<span class="han">${zhOne(c)}</span>`),
        ...(tones && items.length + looks.length < 4 ? tones.tones.map(t => tnShape(t)) : [])],
      title: `Clear ${n} weak spot${n > 1 ? 's' : ''}`, sub: `A short round · about ${Math.max(1, Math.round(n * 0.4))} minute${Math.round(n * 0.4) > 1 ? 's' : ''}`, go: 'Start', id: 'wk-start' })}
    <div class="pt-grid three">
      ${ptTile('Keep missing', `${items.length ? `<div class="ls-tiles">${items.map(k => wkTile(k, d.items[k].kind || 'char')).join('')}</div>` : ''}
        ${looks.length ? `<h3>Mix up</h3><div class="ls-tiles">${looks.map(c => `<a class="ls-tile char han" href="#/character/${encodeURIComponent(c)}" target="_blank" rel="noopener" aria-label="${esc(c)}, opens in a new tab">${zhOne(c)}</a>`).join('')}</div>` : ''}
        ${tones ? `<h3>Tones</h3><div class="ls-tiles">${tones.tones.map(t => `<a class="ls-tile wk-tone" href="#/tones" target="_blank" rel="noopener" aria-label="Tone ${t}, opens in a new tab">${tnShape(t)}</a>`).join('')}</div>` : ''}`, 'span2')}
      ${ptTile('This round', `<b class="pt-big">~${Math.max(1, Math.round(n * 0.4))} min</b><span class="pt-note">${[items.length && 'Pronunciation and meaning', looks.length && 'telling look-alikes apart', tones && 'a few tones'].filter(Boolean).join(', ')}. It doesn't change when your reviews come back.</span>`)}
    </div>
    <p class="hero-note"><a href="#/study">Back to Today</a></p>`, true);
  const start = document.getElementById('wk-start');
  if (start) start.addEventListener('click', wkStart);
  paintRail();
}

function wkStart() {
  const items = wkItems().slice(0, WK_ITEMS), looks = wkLooks(), tones = wkTones();
  const queue = [items.length ? 'items' : null, looks.length ? 'looks' : null, tones ? 'tones' : null].filter(Boolean);
  wkState = { queue, at: 0, items, looks, tones, score: {} };
  wkNext();
}

/* Mixed practice (#/weak/mix, from Practice): a little of everything in one round, for when you
   don't want to choose. A few of what you keep missing, if anything; a few Choose the word
   sentences (near synonyms in context, always some to ask); a few look-alikes among what you've
   learned, if there are any; and a few tones, any of the four. Kinds take turns, so it never
   settles into one drill. About four minutes. */
const MIX_ITEMS = 3, MIX_WORDS = 4, MIX_LOOKS = 4, MIX_TONES = 5;
function wkMix() {
  const items = wkItems().slice(0, MIX_ITEMS);
  const known = laKnown();
  const looks = HZ.lookalike && [...known].some(c => laKnownLike(c, known).length);
  const words = !!(HZ.nearsyn && HZ.nearsyn.length);
  const queue = [items.length ? 'items' : null, words ? 'words' : null, looks ? 'looks' : null, 'tones'];
  wkState = { mix: true, queue: queue.filter(Boolean), at: 0, items, looks: [], tones: { tones: [1, 2, 3, 4] }, score: {} };
  wkNext();
}

/* the mix's Choose the word part: the drill's own page, a short round, then back here */
async function wkWordPart() {
  const s = wkState;
  app.innerHTML = LOADING;
  await optional(nsNeed());
  const round = HZ.nearsyn ? nsRound() : null;
  if (!round || !round.qs.length) { s.at++; return wkNext(); }
  round.qs = round.qs.slice(0, MIX_WORDS);
  round.title = 'Mixed practice: choose the word';
  round.back = '#/practice';
  round.onDone = r => {
    nsState = null;
    wkScored('words', r.right, r.qs.length);
    wkNext();
  };
  nsState = round;
  drawChoose();
}

/* one part done: on to the next */
function wkScored(part, right, of) {
  wkState.score[part] = [right, of];
  wkState.at++;
}

function wkNext() {
  const s = wkState;
  if (!s) return wkOverview();
  const part = s.queue[s.at];
  if (!part) return wkDone();
  if (part === 'items') {
    reviewState = newSession(shuffle(s.items.slice()), 'practice');
    reviewState.onDone = r => {
      // right: it steps back for a few days. Missed: it stays at the front
      const d = Store.load(), now = Date.now();
      for (const k of r.right) d.weak[k] = now;
      for (const k of r.wrong) delete d.weak[k];
      for (const k of Object.keys(d.weak)) if (now - d.weak[k] > Learn.WEAK_REST) delete d.weak[k];
      Store.save();
      wkScored('items', r.right.length, r.right.length + r.wrong.length);
      go('/weak/next');
    };
    return go('/reviews');
  }
  if (part === 'words') return wkWordPart();
  if (part === 'looks') return wkLookPart();
  return wkTonePart();
}

async function wkLookPart() {
  const s = wkState;
  app.innerHTML = LOADING;
  await laNeed();
  const round = HZ.lookalike ? laRound(s.looks.length ? s.looks.join('') : null) : null;
  if (!round || !round.qs.length) { s.at++; return wkNext(); }
  round.qs = round.qs.slice(0, s.mix ? MIX_LOOKS : WK_LOOKS);
  round.onDone = r => {
    laState = null;
    wkScored('looks', r.right, r.qs.length);
    wkNext();
  };
  laState = round;
  drawLookalike();
}

async function wkTonePart() {
  const s = wkState;
  app.innerHTML = LOADING;
  await need.tones();
  const round = tnRoundFocus(s.mix ? MIX_TONES : WK_TONES, s.tones.tones, HZ.tones.syl);
  tnRun('single', round, s.mix ? '<a href="#/practice">Practice</a> / Mixed practice: tones' : '<a href="#/weak">Weak spots</a> / Tones', right => {
    wkScored('tones', right, round.length);
    wkNext();
  });
}

function wkDone() {
  const s = wkState;
  wkState = null;
  if (s.mix) {    // the last round's score, for the tile on Practice
    const parts = Object.values(s.score);
    ls.set('hanzihome.mix', { t: Date.now(), right: parts.reduce((n, p) => n + p[0], 0), of: parts.reduce((n, p) => n + p[1], 0) });
  }
  app.innerHTML = `<h1 class="page-title">${s.mix ? 'Mixed practice' : 'Weak spots'}</h1>` + withRail(`
    <section class="card wk-done">
      <div class="rs-stats">${s.queue.map(p => `<div><b>${s.score[p] ? s.score[p][0] : 0} / ${s.score[p] ? s.score[p][1] : 0}</b><span>${WK_LABEL[p]}</span></div>`).join('')}</div>
      <div class="rs-actions"><a class="btn" href="${s.mix ? '#/practice' : '#/study'}">${s.mix ? 'Back to Practice' : 'Back to Today'}</a>
        <button class="btn quiet" id="wk-again">Another round</button></div>
    </section>`, true);
  document.getElementById('wk-again').addEventListener('click', () => { if (s.mix) wkMix(); else wkOverview(); window.scrollTo(0, 0); });
  window.scrollTo(0, 0);
  paintRail();
}

async function pageWeak(sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await Promise.all([optional(laNeed()), optional(need.tones()), sub === 'mix' ? optional(nsNeed()) : null]);
  if (!_live()) return;
  if (sub === 'next' && wkState) return wkNext();
  if (sub === 'mix') return wkMix();
  wkState = null;
  wkOverview();
}
