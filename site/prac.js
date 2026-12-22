/* prac.js — when practice comes back. Practice (grammar, phrases, look-alikes, word sets,
 * listening, recall and tones) has a schedule of its own, apart from the reviews: each time you get a thing right it
 * waits longer before the daily practice asks it again, and a miss brings it back tomorrow.
 * It never adds to the reviews, and it is no debt: a session is as long as you choose, and
 * takes what has waited longest (practice.js).
 *
 * Store.data.prac = {key: {n, t, due, m}}, synced entry by entry:
 *   n    how many steps of GAPS it has climbed
 *   t    when it was last asked
 *   due  the midnight it is due from
 *   m    the day it was last missed (its midnight), if it was
 * Keys: g:POINT a grammar point, p:UNIT a phrase, l:CHAR a look-alike, w:SET a word set,
 * r:ITEM a character or word from its English (recall.js), s:SENTENCE one heard (listen.js),
 * b:STRUCTURE a sentence structure read and m:STRUCTURE one made (structure.js), t:1 to t:4 a tone. Keys that start with _ are the page's own notes.
 *
 * No page or store in here, so test/prac.js can check it alone. */

'use strict';

const Prac = (() => {
  /* days until it comes back, by step: just learned, then after each time it was right */
  const GAPS = [1, 3, 7, 16, 35, 80, 180];
  const day = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
  /* the midnight n days on, by the calendar (a day can have 23 or 25 hours) */
  const inDays = (now, n) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
  const daysTo = (due, now) => Math.round((day(due) - day(now)) / 864e5);

  /* just learned: asked again tomorrow */
  const start = now => ({ n: 0, t: now, due: inDays(now, 1) });

  /* an entry after an answer. e: how it was, or null */
  function next(e, ok, now) {
    const today = day(now), n = e ? e.n : 0;
    // missed today: tomorrow it is, however often it is gone over again meanwhile
    if (e && e.m === today) return { ...e, t: now };
    if (!ok) return { n: Math.max(0, n - 2), t: now, due: inDays(now, 1), m: today };
    // asked before it was due (practice of your own choosing): that is no test of the longer
    // gap, so it keeps its step, and only waits that gap again from now
    if (e && e.due > now) return { n, t: now, due: Math.max(e.due, inDays(now, GAPS[n])) };
    const up = Math.min(GAPS.length - 1, n + 1);
    return { n: up, t: now, due: inDays(now, GAPS[up]) };
  }

  /* one practised before there was a schedule: right / asked, and when last */
  function guess(right, asked, t) {
    const n = asked && right / asked >= 0.8 ? 1 : 0;
    return { n, t: t || 0, due: t ? inDays(t, GAPS[n]) : 0 };
  }

  function when(due, now) {
    const n = daysTo(due, now);
    if (n <= 1) return 'tomorrow';
    if (n <= 20) return `in ${n} days`;
    if (n < 60) return `in ${Math.round(n / 7)} weeks`;
    return `in ${Math.round(n / 30)} months`;
  }

  /* up to n from several lists, taking turns, so that kinds are mixed and none crowds out
     the rest. The lists keep their order. */
  function turns(lists, n) {
    const qs = lists.map(l => l.slice()), out = [];
    while (out.length < n && qs.some(q => q.length)) for (const q of qs) if (q.length && out.length < n) out.push(q.shift());
    return out;
  }

  /* what to bring back. kinds: [[{key, e}]], one list a kind, e null when never asked.
     First one never asked from each kind with nothing due, so that no kind is crowded out for
     long; then what is due, longest overdue first; then a few more never asked; then, so that a session
     is as long as you chose, what is due soonest; then more never asked. Never one in `not`. */
  const FRESH = 3;
  function pick(kinds, n, now, not = new Set()) {
    const ks = kinds.map(l => l.filter(x => !not.has(x.key)));
    const seen = l => l.filter(x => x.e).sort((a, b) => a.e.due - b.e.due), fresh = l => l.filter(x => !x.e);
    const got = new Set(), take = (lists, most) => {
      for (const x of turns(lists.map(l => l.filter(y => !got.has(y.key))), Math.min(most, n - got.size))) got.add(x.key);
    };
    const due = l => seen(l).filter(x => x.e.due <= now);
    take(ks.filter(l => !due(l).length).map(l => fresh(l).slice(0, 1)), FRESH);
    const early = got.size;
    take(ks.map(due), n);
    take(ks.map(fresh), FRESH - early);
    // (not one already asked today)
    take(ks.map(l => seen(l).filter(x => day(x.e.t) < day(now))), n);
    take(ks.map(fresh), n);
    // and in an order that goes round the kinds
    return turns(ks.map(l => l.filter(x => got.has(x.key)).map(x => x.key)), n);
  }

  /* how many of these come back when: [[label, count]], without the empty ones */
  function spread(dues, now) {
    const rows = [['Tomorrow', 1], ['In a few days', 6], ['In a week or so', 13], ['In 2 to 3 weeks', 27], ['In a month or more', Infinity]].map(r => [...r, 0]);
    for (const due of dues) rows.find(r => daysTo(due, now) <= r[1])[2]++;
    return rows.filter(r => r[2]).map(r => [r[0], r[2]]);
  }

  return { GAPS, day, inDays, daysTo, start, next, guess, when, turns, pick, spread };
})();
if (typeof module !== 'undefined') module.exports = Prac;
