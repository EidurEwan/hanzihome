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
 * An item you get right here steps back for a few days, so the next round isn't the same one
 * (Store.data.weak = {key: when}); a look-alike or a tone improves as its own record does.
 *
 *   #/weak        what is weak, and the button to start
 *   #/weak/next   carries on after the part played on the reviews' page */

'use strict';

const WK_ITEMS = 5, WK_LOOKS = 5, WK_TONES = 6;
const WK_LABEL = { items: 'Characters', looks: 'Look-alikes', tones: 'Tones' };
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
/* the page: what this round mends */
function wkOverview() {
  const d = Store.load(), items = wkItems().slice(0, WK_ITEMS), looks = wkLooks(), tones = wkTones(), known = laKnown();
  const n = items.length + looks.length + (tones ? 1 : 0), mins = Math.max(1, Math.round(n * 0.4));
  const missed = k => (d.items[k].hist || []).slice(-5).filter(r => !r).length;
  // (one that mixes up with another on the list is one pair)
  const pairs = [...new Map(looks.map(c => [c, laKnownLike(c, known)[0]]).map(p => [p.slice().sort().join(''), p])).values()];
  app.innerHTML = `${ppHero('weak', n ? { title: 'Weak spots', line: `${n} ${n === 1 ? 'thing keeps' : 'things keep'} slipping. Patch ${n === 1 ? 'it' : 'them'} up in ${mins} ${mins === 1 ? 'minute' : 'minutes'}`, acts: ppGo('wk-start') }
      : { title: 'Weak spots', line: 'Nothing keeps slipping. What you miss again and again shows up here', acts: ppGo('/practice', 'All practice') })}
    ${n ? `<section class="pp-sec">${ppHead('In this round', 'Your review dates stay as they are')}<div class="wk-parts">
      ${items.length ? `<section class="pp-sheet wk-items"><h3>Keep missing</h3><div>${items.map(k => `<a class="pp-tile pp-l" href="${itemHref(k)}"><span class="han n${[...itemText(k)].length}">${itemHtml(k)}</span>
        ${d.items[k].pin && d.items[k].kind !== 'sound' ? `<small>${esc(d.items[k].pin)}</small>` : ''}<span>${missed(k) ? `<i>Missed </i>${missed(k)}×` : 'Slipped'}</span></a>`).join('')}</div></section>` : ''}
      ${pairs.length ? `<section class="pp-sheet wk-looks"><h3>Look-alikes</h3><div>${pairs.map(p => `<a class="pp-tile pp-l" href="#/lookalikes/${encodeURIComponent(p.join(''))}">${p.map(c => `<span class="han">${zhOne(c)}</span>`).join('')}
        <span>${p.map(c => esc(laMean(c).split(',')[0])).join(', ')}</span></a>`).join('')}</div></section>` : ''}
      ${tones ? `<section class="pp-sheet wk-tones"><h3>Tones</h3><div>${tones.tones.map(t => tnFace(t)).join('')}</div></section>` : ''}</div></section>` : ''}`;
  const start = document.getElementById('wk-start');
  if (start) start.addEventListener('click', wkStart);
}

function wkStart() {
  const items = wkItems().slice(0, WK_ITEMS), looks = wkLooks(), tones = wkTones();
  const queue = [items.length ? 'items' : null, looks.length ? 'looks' : null, tones ? 'tones' : null].filter(Boolean);
  wkState = { queue, at: 0, items, looks, tones, score: {} };
  wkNext();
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
  if (part === 'looks') return wkLookPart();
  return wkTonePart();
}

async function wkLookPart() {
  const s = wkState;
  app.innerHTML = LOADING;
  await laNeed();
  const round = HZ.lookalike ? laRound(s.looks.length ? s.looks.join('') : null) : null;
  if (!round || !round.qs.length) { s.at++; return wkNext(); }
  round.qs = round.qs.slice(0, WK_LOOKS);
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
  const round = tnRoundFocus(WK_TONES, s.tones.tones, HZ.tones.syl);
  tnRun('single', round, '<a href="#/weak">Weak spots</a> / Tones', right => {
    wkScored('tones', right, round.length);
    wkNext();
  });
}

function wkDone() {
  const s = wkState;
  wkState = null;
  app.innerHTML = `<h1 class="page-title">Weak spots</h1>` + withRail(`
    <section class="card wk-done">
      <div class="rs-stats">${s.queue.map(p => `<div><b>${s.score[p] ? s.score[p][0] : 0} / ${s.score[p] ? s.score[p][1] : 0}</b><span>${WK_LABEL[p]}</span></div>`).join('')}</div>
      <div class="rs-actions"><a class="btn" href="#/practice">Back to Practice</a>
        <button class="btn quiet" id="wk-again">Another round</button></div>
    </section>`, true);
  document.getElementById('wk-again').addEventListener('click', () => { wkOverview(); window.scrollTo(0, 0); });
  window.scrollTo(0, 0);
  paintRail();
}

async function pageWeak(sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await Promise.all([optional(laNeed()), optional(need.tones())]);
  if (!_live()) return;
  if (sub === 'next' && wkState) return wkNext();
  wkState = null;
  wkOverview();
}
