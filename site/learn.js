/* learn.js — lessons, and spaced repetition with FSRS.
 *
 * You add characters and words you meet to a lesson queue. A lesson shows the
 * item's parts, your mnemonic and an example, then checks you can type its
 * pinyin and its meaning. From then on it comes back for review when FSRS, the
 * Free Spaced Repetition Scheduler (version 5, github.com/open-spaced-repetition),
 * expects you to be about to forget it.
 *
 * FSRS keeps three numbers for each item's memory:
 *   D  difficulty, 1 to 10: how hard the item is for you
 *   S  stability, in days: how long until the chance of recalling it falls to 90%
 *   R  retrievability: the chance of recalling it now, from S and the days since
 *      the last review (retrievability())
 * A review rates the recall 1 to 4 (again, hard, good, easy) and FSRS moves D and S
 * by the rating. The rating is never asked for: gradeFrom() works it out from the
 * answers (right or wrong, a slip of tone, how long before you started to type).
 * The next review is due when R will have fallen to the retention you want (90%
 * unless set otherwise).
 *
 * The stages (Novice I … Master) are bands of stability, so they
 * say how long you would remember an item; Adept, a month and more, counts as
 * learned on the rest of the site.
 *
 * An item, kept in the store under its characters (Store.data.items):
 *   {kind: 'char' | 'word', pin: 'rèn shi', mean: 'to know', alts: [...meanings],
 *    syn: [your synonyms], mnemonic, ex: {text, t} (where you met it), added,
 *    stage (0: waiting for its lesson), D, S, last (the last review), due,
 *    hist (right or not, lately), grades (the ratings, lately), reps, lapses,
 *    log (every rating it has had: see logged())}
 *
 * Pure functions, no DOM: site/study.js draws the pages, test/learn.js checks this
 * (the FSRS numbers against the reference implementation's). Works in the browser
 * (window.Learn) and in Node (require). */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Learn = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAY = 864e5;
  // [name, the stability in days at which an item reaches this stage]
  const STAGES = [
    ['Lesson', 0],
    ['Novice I', 0], ['Novice II', 4],
    ['Apprentice I', 7], ['Apprentice II', 14],
    ['Adept I', 30], ['Adept II', 60],
    ['Expert I', 120], ['Expert II', 240], ['Expert III', 365],
    ['Master', 730],
  ];
  const MASTER = STAGES.length - 1;
  const LEARNED_FROM = 5;      // Adept and up (a Known item, marked without a lesson, joins at Novice and climbs)
  const GROUPS = ['Lesson', 'Novice', 'Novice', 'Apprentice', 'Apprentice', 'Adept', 'Adept',
    'Expert', 'Expert', 'Expert', 'Master'];

  const stageName = s => (STAGES[s] || STAGES[0])[0];
  const group = s => GROUPS[s] || 'Lesson';

  // ---------------------------------------------------------------- FSRS-5

  // the default weights, fitted by FSRS on a great many reviews
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
    1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const DECAY = -0.5, FACTOR = 19 / 81;       // R(S days later) = 90%
  const S_MIN = 0.01, MAX_DAYS = 36500, RETENTION = 0.9;
  const AGAIN = 1, HARD = 2, GOOD = 3, EASY = 4;

  const clampG = g => Math.max(1, Math.min(4, Math.round(g) || 1));
  const clampD = d => Math.min(10, Math.max(1, d));
  const clampS = s => Math.min(MAX_DAYS, Math.max(S_MIN, s));
  const initD = g => clampD(W[4] - Math.exp((g - 1) * W[5]) + 1);
  const initS = g => Math.max(W[g - 1], 0.1);

  /* the chance of recalling it t days after the last review */
  const retrievability = (t, S) => Math.pow(1 + FACTOR * t / S, DECAY);

  function nextD(D, g) {
    const d = D + (-W[6] * (g - 3)) * (10 - D) / 9;      // a move, damped near 10
    return clampD(W[7] * initD(EASY) + (1 - W[7]) * d);  // and a pull back to the mean
  }
  // recalled: stability grows, the more the less likely recall had become
  const recallS = (D, S, R, g) => clampS(S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9])
    * (Math.exp((1 - R) * W[10]) - 1) * (g === HARD ? W[15] : 1) * (g === EASY ? W[16] : 1)));
  // forgotten: stability falls (never above what it was, less the short-term boost)
  const forgetS = (D, S, R) => Math.min(
    clampS(W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp((1 - R) * W[14])),
    Math.max(S_MIN, S / Math.exp(W[17] * W[18])));
  // reviewed again the same day
  const shortS = (S, g) => clampS(S * Math.exp(W[17] * (g - 3 + W[18])));

  /* whole days between two times, by the calendar (as FSRS counts them) */
  const days = (from, to) => Math.max(0, Math.round((dayStart(to) - dayStart(from)) / DAY));
  const dayStart = now => { const d = new Date(now); d.setHours(0, 0, 0, 0); return +d; };
  /* the midnight `days` days on from the day of `now` (by the calendar, so a day of 23 or 25
     hours is still one day) */
  const midnightIn = (now, days) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + days); return +d; };
  /* Reviews come at midnight: a time from now, moved back to the midnight that starts its day,
     but never before tonight's (no wait: due now) */
  const atMidnight = (now, wait) => wait <= 0 ? now : Math.max(midnightIn(now, 1), dayStart(now + wait));

  /* days until R falls to the retention wanted, a little spread (FSRS's fuzz ranges)
     so a day's reviews don't all come back on one day */
  function intervalFor(S, retention, rnd, elapsed = 0) {
    const r = Math.min(0.99, Math.max(0.7, retention || RETENTION));
    const ivl = Math.min(Math.max(1, Math.round(S * (Math.pow(r, 1 / DECAY) - 1) / FACTOR)), MAX_DAYS);
    if (!rnd || ivl < 2.5) return ivl;
    let delta = 1;
    for (const [start, end, factor] of [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]]) {
      delta += factor * Math.max(Math.min(ivl, end) - start, 0);
    }
    const hi = Math.min(Math.round(ivl + delta), MAX_DAYS);
    let lo = Math.max(2, Math.round(ivl - delta));
    if (ivl > elapsed) lo = Math.max(lo, elapsed + 1);
    lo = Math.min(lo, hi);
    return Math.floor(rnd() * (hi - lo + 1) + lo);
  }

  /* the stage an item's stability puts it at */
  function stageFor(S) {
    let s = 1;
    for (let k = 2; k <= MASTER; k++) if (S >= STAGES[k][1]) s = k;
    return s;
  }

  /* schedule the next review from the item's stability, and set its stage */
  function schedule(item, now, retention, rnd, elapsed = 0) {
    item.stage = stageFor(item.S);
    item.due = midnightIn(now, intervalFor(item.S, retention, rnd, elapsed));   // (at midnight, so a day's reviews are all there in the morning)
    return item;
  }

  /* An item from before FSRS: its stability from the stage it had reached (the wait
     that stage gave), its difficulty higher for each recent miss */
  function adopt(item) {
    if (item.S != null || !(item.stage >= 1)) return item;
    item.S = Math.max(1, STAGES[Math.min(item.stage, MASTER)][1]) || 1;
    if (item.stage === 1) item.S = 1;
    const misses = (item.hist || []).slice(-5).filter(r => !r).length;
    item.D = clampD(initD(GOOD) + misses);
    return item;
  }

  /* The review log: every change to an item's memory, kept on the item (so it syncs and
     merges with the schedule it explains), oldest first, a few bytes each:
       [minute, grade, R]       a review: the time (minutes since 1970), the rating it got,
                                and the chance of recall FSRS gave it then, in percent
       [minute, grade, 'l']     a lesson's first rating
       [minute, grade, 'c']     a calibration test's rating (taken as if due: no R)
       [minute, 0, 'k']         joined, or said to be known, at a month's stability
     An again is followed by relearning in the same session (review()), which isn't a
     line of its own. A hundred reviews a day come to about 400 KB a year. With the
     ratings and times, FSRS's weights can be fitted to you (reviewLogCsv()), and R
     against what happened says how well it predicts you (predictionCheck()). */
  const LOG_TAGS = { lesson: 'l', cal: 'c', known: 'k' };
  function logged(item, now, grade, R) {
    (item.log = item.log || []).push([Math.round(now / 6e4), grade,
      typeof R === 'number' ? Math.round(R * 100) : LOG_TAGS[R]]);
  }

  /* R now, and the rest of an item's memory, for showing */
  function memory(item, now) {
    adopt(item);
    if (item.S == null) return null;
    const since = item.last || item.learnt || item.joined || item.added || now;
    return { D: item.D, S: item.S, R: retrievability(Math.max(0, (now - since) / DAY), item.S) };
  }

  function newItem(kind, info, now) {
    return {
      kind, pin: info.pin || '', mean: info.mean || '', alts: info.alts || [], syn: [],
      mnemonic: '', ex: info.ex || null, added: now, stage: 0, due: 0, hist: [],
    };
  }

  /* A lesson done: its quiz is the item's first rating (good when both answers were
     right first time), which sets its first difficulty and stability. */
  function finishLesson(item, now, grade = GOOD, opts = {}) {
    const g = clampG(grade);
    item.D = initD(g);
    item.S = initS(g);
    item.learnt = now;
    item.last = now;
    item.reps = 1;
    item.lapses = 0;
    item.grades = [g];
    item.hist = [];                         // (learnt again: a leech starts afresh)
    logged(item, now, g, 'lesson');
    return schedule(item, now, opts.retention, opts.rnd);
  }

  /* A review. grade: 1 again (forgotten), 2 hard, 3 good, 4 easy (true and false stand
     for good and again). A lapse is relearned before the session ends (the question
     comes back until it is right), which FSRS counts as a same-day review.
     opts: retention; rnd (spreads the next due date); assumeDue: rate it as if it
     were reviewed right when due (a calibration test: how long it has really been is
     unknown). */
  function review(item, grade, now, rnd, opts = {}) {
    const g = clampG(grade === true ? GOOD : grade === false ? AGAIN : grade);
    adopt(item);
    if (item.S == null) { item.D = initD(g); item.S = initS(g); }
    const since = item.last || item.learnt || item.joined || item.added || now;
    const t = opts.assumeDue ? intervalFor(item.S, opts.retention) : days(since, now);
    const R = retrievability(t, item.S);
    let S, D = item.D;
    if (t === 0 && !opts.assumeDue) S = shortS(item.S, g);
    else if (g === AGAIN) S = forgetS(D, item.S, R);
    else S = recallS(D, item.S, R, g);
    D = nextD(D, g);
    if (g === AGAIN) {                      // relearned in the session: a same-day good
      S = shortS(S, GOOD);
      D = nextD(D, GOOD);
      item.lapses = (item.lapses || 0) + 1;
    }
    item.S = S;
    item.D = D;
    item.last = now;
    item.reps = (item.reps || 0) + 1;
    item.hist = (item.hist || []).concat(g > AGAIN).slice(-10);
    item.grades = (item.grades || []).concat(g).slice(-10);
    if (!opts.assumeDue) logged(item, now, g, R);
    return schedule(item, now, opts.retention, rnd, t);
  }

  /* The rating a review earned, worked out from the answers: one per question, each
     {ok, near (a slip: the right syllables with a wrong tone), ms (from the question
     showing to the first key typed)}. Wrong: again. A slip: hard. Otherwise good.
     How fast you answered counts only when `timed` (a calibration test, sorting what you
     marked as known by how well you know it): there a long think is hard too, and right
     at once on every question easy. Given the item (as it was before this review), easy
     also needs it to have been remembered a month (Adept), or to be marked Known and not
     yet checked (it was known before HanziHome saw it), and its last rating not
     to have been again or hard: a quick answer on a young item says more about having
     seen it lately than about knowing it, and FSRS's easy multiplies the next wait by
     three. (A lesson's quiz, before any memory, is good at best.) */
  const QUICK = 3000, SLOW = 15000, EASY_FROM = STAGES[LEARNED_FROM][1];
  function gradeFrom(answers, item, timed) {
    if (!answers.length) return GOOD;
    if (answers.some(a => !a.ok && !a.near)) return AGAIN;
    if (answers.some(a => a.near || (timed && a.ms > SLOW))) return HARD;
    if (!timed || !answers.every(a => a.ms <= QUICK)) return GOOD;
    if (item) {
      adopt(item);
      const last = (item.grades || []).slice(-1)[0];
      if (!(item.S >= EASY_FROM || uncalibrated(item)) || last < GOOD) return GOOD;
    }
    return EASY;
  }
  const GRADE_NAMES = [null, 'Again', 'Hard', 'Good', 'Easy'];

  const isDue = (item, now) => item.stage >= 1 && item.due <= now && !(item.rest > now);

  /* Leeches: items that keep slipping. Four lapses (forgotten after being known), or
     four misses in the last eight reviews. */
  const isLeech = item => item.stage >= 1 && ((item.lapses || 0) >= 4
    || (item.hist || []).slice(-8).filter(r => !r).length >= 4);
  const waiting = item => item.stage === 0;

  /* What you keep missing, worst first, for Weak spots: a leech, recent misses, lapses, and
     above all a last answer that was wrong. Something you just got right in Weak spots
     (practised: {key: when}) steps back for WEAK_REST, so the next round isn't the same one. */
  const WEAK_REST = 3 * DAY;
  function weakItems(items, now, practised = {}) {
    const scored = [];
    for (const k of Object.keys(items)) {
      const it = items[k], h = it.hist || [];
      if (!(it.stage >= 1) || it.rest > now) continue;
      const misses = h.slice(-5).filter(r => !r).length, lastMissed = h.length > 0 && !h[h.length - 1];
      if (!isLeech(it) && !lastMissed && misses < 2) continue;
      const score = (isLeech(it) ? 6 : 0) + misses * 2 + (lastMissed ? 3 : 0) + Math.min(it.lapses || 0, 5);
      const stepped = practised[k] && now - practised[k] < WEAK_REST ? 1 : 0;
      scored.push([k, score, it.last || 0, stepped]);
    }
    return scored.sort((a, b) => a[3] - b[3] || b[1] - a[1] || b[2] - a[2]).map(x => x[0]);
  }

  /* how many reviews fall due on each of the next `days` days (index 0 = today, from now) */
  function forecast(items, now, n = 7) {
    const start = dayStart(now);
    const out = new Array(n).fill(0);
    for (const it of items) {
      if (it.stage < 1) continue;
      const k = Math.max(0, Math.floor((it.due - start) / DAY));
      if (k < n) out[k]++;
    }
    return out;
  }

  /* what a character's stage means for the rest of the site: Known ('learned') once its
     lesson is done */
  const statusFor = item => item.stage >= 1 ? 'learned' : null;

  /* A character you already know (marked Known on the rest of the site) joins the
     reviews at Novice without a lesson, as if its lesson had gone well (FSRS's first
     stability and difficulty for good), and climbs from there as its reviews go; its
     first review comes `wait` ms from now (KNOWN_WAIT: when that first stability says).
     It has no `learnt` time, so it doesn't count against the day's lessons. */
  const KNOWN_S = initS(GOOD);
  const KNOWN_WAIT = Math.round(KNOWN_S) * DAY;
  function known(kind, info, now, wait = KNOWN_WAIT) {
    const item = newItem(kind, info, now);
    item.S = KNOWN_S;
    item.D = initD(GOOD);
    item.stage = stageFor(item.S);
    item.joined = now;
    item.due = atMidnight(now, wait);
    logged(item, now, 0, 'known');
    return item;
  }

  /* An item waiting for its lesson that you say you know (marked Known): in the reviews
     at Novice as known() puts it, first checked `wait` ms from now */
  function sayKnown(item, now, wait = KNOWN_WAIT) {
    adopt(item);
    item.S = Math.max(item.S || 0, KNOWN_S);
    item.D = item.D || initD(GOOD);
    item.stage = stageFor(item.S);
    item.due = atMidnight(now, wait);
    if (!item.learnt) item.joined = now;
    logged(item, now, 0, 'known');
    return item;
  }

  /* A calibration test sorts items (above all the characters marked learned, which
     joined at Novice I unchecked) by how well you really know them: a review,
     rated from the answers like any other, taken as if it came right when due. */
  function calibrate(item, grade, now, rnd, opts = {}) {
    review(item, grade, now, rnd, Object.assign({}, opts, { assumeDue: true }));
    logged(item, now, item.grades[item.grades.length - 1], 'cal');
    item.cal = now;
    return item;
  }

  /* joined as a known character and never checked since: what calibration is for */
  const uncalibrated = item => !!item.joined && !item.cal && !(item.hist || []).length && item.stage >= 1;

  /* back from vacation: every review waits as long again as you were away */
  function resume(items, since, now) {
    const away = Math.max(0, now - since);
    for (const it of Object.values(items)) if (it.stage >= 1) it.due = dayStart(it.due + away + DAY / 2);   // (still at a midnight)
  }

  /* How well FSRS predicts you: every logged review, grouped by the chance of recall FSRS
     gave it, against how many of them you did recall (anything but again). Calibrated,
     the two agree in every group; "since" (a time) leaves out older reviews.
     -> {n, predicted, actual, groups: [{from, to, n, predicted, actual}]} (shares, 0 to 1) */
  const R_GROUPS = [0, 70, 80, 85, 90, 95, 101];
  function predictionCheck(items, since = 0) {
    const groups = R_GROUPS.slice(0, -1).map((from, i) => ({ from, to: R_GROUPS[i + 1], n: 0, p: 0, ok: 0 }));
    const all = { n: 0, p: 0, ok: 0 }, from = since / 6e4;
    for (const it of Object.values(items)) {
      for (const [t, g, R] of it.log || []) {
        if (typeof R !== 'number' || t < from) continue;
        const grp = groups.find(x => R < x.to);
        for (const x of [grp, all]) { x.n++; x.p += R / 100; x.ok += g > AGAIN ? 1 : 0; }
      }
    }
    const share = x => ({ n: x.n, predicted: x.n ? x.p / x.n : 0, actual: x.n ? x.ok / x.n : 0 });
    return Object.assign(share(all), {
      groups: groups.filter(x => x.n).map(x => Object.assign({ from: x.from / 100, to: Math.min(1, x.to / 100) }, share(x))),
    });
  }

  /* How many items you had learned on each day, for the chart on the study page: an
     item counts from its first lesson (its log's first 'l'), or from when you said you
     knew it without one: a character or word marked Known counts as learned, with its own
     kind. From the first day anything was learned to today, `most` days at most.
     -> {days: [day starts], series: {sound, comp, char, word: [running totals]}} */
  /* What had its lesson today, by kind, in the order learned. An item sent back to lessons since
     (stage 0) doesn't count until it is learned again. */
  function learnedOn(items, now) {
    const from = dayStart(now), out = { char: [], word: [], comp: [], sound: [] };
    const today = Object.keys(items).filter(k => items[k].stage >= 1 && items[k].learnt >= from);
    for (const k of today.sort((a, b) => items[a].learnt - items[b].learnt)) {
      const kind = items[k].kind || 'char';
      if (out[kind]) out[kind].push(k);
    }
    return out;
  }

  const LEARNED_KINDS = ['sound', 'comp', 'char', 'word'];
  function learnedByDay(items, now, most = 365) {
    const when = [];
    for (const it of Object.values(items)) {
      if (!(it.stage >= 1)) continue;
      const first = (it.log || []).find(r => r[2] === 'l' || r[2] === 'k');
      const t = first ? first[0] * 6e4 : it.learnt || it.joined;
      if (!t) continue;
      if (LEARNED_KINDS.includes(it.kind || 'char')) when.push([t, it.kind || 'char']);
    }
    const today = dayStart(now), from = when.length ? Math.max(dayStart(Math.min(...when.map(x => x[0]))), today - (most - 1) * DAY) : today;
    const days = [];
    for (let d = from; d <= today; d = dayStart(d + DAY * 1.5)) days.push(d);   // (1.5: a day of 23 or 25 hours)
    const series = {};
    for (const k of LEARNED_KINDS) series[k] = days.map(() => 0);
    for (const [t, k] of when) {
      series[k][days.findIndex((d, j) => j === days.length - 1 || days[j + 1] > t)]++;   // (before the first day: on it)
    }
    for (const k of LEARNED_KINDS) for (let i = 1; i < days.length; i++) series[k][i] += series[k][i - 1];
    return { days, series };
  }

  /* The log as the FSRS optimizer reads it (github.com/open-spaced-repetition/fsrs-optimizer:
     a revlog.csv of card_id, review_time in ms, review_rating). A card's lines start at its
     last lesson, its first rating; an item with no lesson since it was said to be known
     (or calibrated) has none, as FSRS's own fitting leaves out cards it didn't see from
     the start. An again is followed by the relearning good it had in the session, a minute
     on. -> {csv, items: [the keys, in card_id order]} */
  function reviewLogCsv(items) {
    const lines = ['card_id,review_time,review_rating'], keys = [];
    for (const [k, it] of Object.entries(items)) {
      const log = it.log || [];
      let start = -1;
      log.forEach((e, i) => { if (e[2] === 'l') start = i; else if (e[2] === 'k' || e[2] === 'c') start = -1; });
      if (start < 0) continue;
      const id = keys.push(k);
      for (const [t, g, R] of log.slice(start)) {
        lines.push(`${id},${t * 6e4},${g}`);
        if (g === AGAIN && R !== 'l') lines.push(`${id},${(t + 1) * 6e4},${GOOD}`);
      }
    }
    return { csv: lines.join('\n') + '\n', items: keys };
  }

  // ------------------------------------------------------------ settings

  const FAMILIAR = 3;          // HanziHero: familiar = reached the third stage (Apprentice I)

  /* HanziHero's application settings, as far as they apply here (every item here is
     one you added yourself, so there is no course, dictionary queue or skipping) */
  const DEFAULTS = {
    lessonLimit: 15,           // new items a day: words, characters and components (0: no limit; sounds don't count)
    lessonWords: null,         // how many of those are words (null: the recommended share, WORD_SHARE of them);
                               // characters and their components fill the rest
    reviewLimit: 0,            // a soft limit on reviews a day (0: none)
    retention: 0.9,            // FSRS: review when the chance of recall has fallen to this
    charUnlock: 'now',         // a character waits for its components: 'now' | 'learned' | 'familiar'
    wordWait: true,            // a word waits for its characters...
    wordUnlock: 'learned',     // ...until they have all had their lessons ('familiar': reviewed too), on an earlier day
    autoChars: true,           // adding a word adds its characters too, prioritized
    autoComps: true,           // adding a character adds its new components too, learnt first
    path: 'off',               // a learning path that fills the lessons: 'off' | 'mix' | 'common' | 'hsk'
    questionOrder: 'pinyin',   // 'pinyin': pronunciation then meaning, in pairs; 'random': shuffled
    lessonOrder: 'chars',      // 'chars' first | 'words' first | 'mix'
    prioRespect: true,         // prioritized items keep to the limits and the lesson order
    reviewOrder: 'random',     // 'random' | 'type' | 'oldest' | 'newest' | 'easiest' | 'lowest'
    showPct: true, showCount: true,
    validate: false,           // shake at answers that aren't pinyin, instead of marking them wrong
    sentences: false,          // word reviews show the word in a sentence
    script: 'simp',            // characters shown 'simp' | 'trad' | 'both' (app.js zh)
    listen: false,             // also ask an item's meaning from its sound alone, first
    write: false,              // also ask to write a character, last (hanzi-writer)
    voice: 'female', muteSfx: false, muteVoice: false,
    audio: 'recorded',         // 'recorded': people's recordings (site/audio/), the generated voice
                               // for the rest; 'speakers': people's only; 'generated': that voice
                               // first; 'browser': its voice
    vacation: 0,               // when vacation mode began (0: not on vacation)
  };
  const settings = s => Object.assign({}, DEFAULTS, s || {});

  /* The recommended share of the day's new items that are words: 65%. It is the default, and
     follows the total until you choose a number of words yourself. */
  const WORD_SHARE = 0.65;
  const recommendedWords = total => Math.round(total * WORD_SHARE);

  /* The day's new items, split: {total, words, chars, recommended}. total is lessonLimit
     (Infinity: no limit); words is lessonWords, or the recommended share when it isn't set
     (recommended: true), never more than the total; chars is what that leaves for characters
     and their components (they also take any share the words can't use). */
  function dailySplit(cfg) {
    const c = settings(cfg), total = c.lessonLimit > 0 ? c.lessonLimit : Infinity;
    if (total === Infinity) return { total, words: Infinity, chars: Infinity, recommended: false };
    const own = c.lessonWords != null && c.lessonWords !== '' && isFinite(c.lessonWords);
    const words = Math.max(0, Math.min(own ? Number(c.lessonWords) : recommendedWords(total), total));
    return { total, words, chars: total - words, recommended: !own };
  }

  /* Old lesson settings to the two numbers there are now (the study settings, changed in
     place): the daily limit stays the total (no limit becomes 50). Words: none if the path's
     words were off; what a path's characters a day, chosen yourself, used to leave of the
     total; otherwise the recommended share (left unset, so it follows the total). True if
     anything changed. */
  function migrateLessonCfg(study) {
    if (!study || typeof study !== 'object') return false;
    let changed = false;
    if (study.lessonLimit === 0) { study.lessonLimit = 50; changed = true; }
    const path = study.path && study.path !== 'off';
    if (study.lessonWords === undefined && path && (study.pathWords === false || study.pathDaily > 0)) {
      const total = study.lessonLimit > 0 ? study.lessonLimit : DEFAULTS.lessonLimit;
      study.lessonWords = study.pathWords === false ? 0 : Math.max(0, Math.min(total, total - study.pathDaily));
      changed = true;
    }
    for (const k of ['pathDaily', 'pathWords', 'wordLimit']) if (k in study) { delete study[k]; changed = true; }
    return changed;
  }

  const isHan = c => { const n = c.codePointAt(0); return (n >= 0x3400 && n <= 0x9fff) || n >= 0x20000 || n === 0x3007; };   // (〇, the zero in 一九〇〇)

  /* The beginnings were once jobs, then a first cast of figures; a sound's item keeps the
     name its lesson teaches, so items made back then still ask for an old one.
     [sound's key]: [old names, name now] */
  const OLD_CAST = {
    'i:': [['Ghost','Casper'], 'Invisible Man'], 'i:b': [['Baker'], 'Batman'], 'i:p': [['Pirate','Pikachu'], 'Pac-Man'],
    'i:m': [['Magician','Mario'], 'Madonna'], 'i:f': [['Firefighter','Frodo'], 'Fred Flintstone'], 'i:d': [['Dentist'], 'Darth Vader'],
    'i:t': [['Tailor','Tarzan'], 'Tony Stark'], 'i:n': [['Ninja','Naruto'], 'Nadal'], 'i:l': [['Lifeguard'], 'Lara Croft'],
    'i:g': [['Gardener','Gandalf'], 'Garfield'], 'i:k': [['King','Kermit'], 'King Kong'], 'i:h': [['Hunter','Homer'], 'Homer Simpson'],
    'i:zh': [['Jockey'], 'Joker'], 'i:ch': [['Chef','Charlie Brown'], 'Charlie Chaplin'], 'i:sh': [['Sheriff','Sherlock'], 'Shakira'],
    'i:r': [['Robot','Robocop'], 'Rocky'], 'i:z': [['Zookeeper'], 'Zorro'], 'i:c': [['Tsar'], 'Cookie Monster'],
    'i:s': [['Sailor','Sailor Moon'], 'Sonic'], 'i:y': [['Yogi','Yoshi'], 'Yoda'], 'i:w': [['Wizard','Walter White'], 'Wonder Woman'],
  };
  /* sounds the present cast no longer has: the beginnings j q x (now ji- ju- qi- …) and the
     endings that began with a glide (-ian is now bi- + -an) or were a lone vowel (-i, -u, ü) */
  const RETIRED_SOUNDS = new Set(['i:j', 'i:q', 'i:x', ...['i', 'ih', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing',
    'iong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'v', 've', 'van', 'vn'].map(f => 'f:' + f)]);
  /* brings items made under an old cast up to the present one: renamed sounds take their
     name now, retired sounds go, and a character learnt from a retired sound forgets its
     parts so they are looked up again. How many items it changed. */
  function recastSounds(items) {
    let changed = 0;
    for (const [k, [was, now]] of Object.entries(OLD_CAST)) {
      if (items[k] && was.includes(items[k].mean)) { items[k].mean = now; changed++; }
    }
    for (const k of Object.keys(items)) {
      if (RETIRED_SOUNDS.has(k)) { delete items[k]; changed++; }
      else if (items[k].parts && items[k].parts.some(p => RETIRED_SOUNDS.has(p))) { delete items[k].parts; changed++; }
    }
    return changed;
  }

  /* Components renamed to match their look (or their meaning, when it is a thing, an
     adjective or a direction): a component's item keeps the name its lesson taught, so
     items made before ask for the old one. {component: [old name, name now]} */
  const RENAMED_COMPS = {
    '白': ["white dove","white"], '甘': ["candy","sweet"], '音': ["music","loudspeaker"], '青': ["moss","green"],
    '艮': ["glare","stubborn"], '正': ["goal line","correct"], '上': ["upstairs","up"], '齐': ["trimmed hedge","neat"],
    '亚': ["silver medal","second"], '少': ["pinch","few"], '良': ["good meal","good"], '黄': ["yolk","yellow"],
    '赤': ["red cheeks","red"], '下': ["downstairs","down"], '西': ["bird nest","west"], '丕': ["plinth","grand"],
    '古': ["antique","ancient"], '肰': ["moon dog","dog meat"], '早': ["early bird","early"], '半': ["half","TV antenna"],
    '只': ["lone bird","kettle"], '次': ["queue","next"], '吉': ["lucky charm","lucky"], '先': ["front runner","first"],
    '内': ["inner room","inside"], '公': ["town square","public"], '专': ["spindle","special"], '全': ["treasure chest","whole"],
    '亢': ["high collar","high"], '呆': ["blank stare","dull"], '卑': ["fan","low"], '孝': ["dutiful son","filial"],
    '尧': ["emperor","Emperor Yao"], '奇': ["oddball","strange"], '直': ["plumb line","straight"], '右': ["feeding hand","right"],
    '另': ["spare part","other"], '多': ["many moons","many"], '真': ["magnifying glass","true"], '番': ["footprint field","foreign"],
    '同': ["matching cup","same"], '罙': ["deep cave","deep"], '昭': ["spotlight","bright"], '壮': ["strongman","strong"],
    '洛': ["riverbank","Luo River"], '向': ["weathervane","towards"], '竟': ["finale","unexpected"], '匹': ["matching pair","pair of socks"],
    '单': ["racket","single"], '寅': ["temple arrow","reverent"], '间': ["gap","sunlit gate"], '邦': ["country","farmland"],
    '空': ["empty room","empty"], '奂': ["makeover","brilliant"], '卓': ["beacon","outstanding"], '贵': ["price tag","expensive"],
    '匀': ["even shares","even"], '昏': ["twilight","dusk sky"], '急': ["racing heart","urgent"], '曲': ["song","music box"],
    '秀': ["blossom","elegant"], '替': ["substitute","bench player"], '苟': ["scruffy dog","careless"], '異': ["strange mask","different"],
    '步': ["step","footprints"], '暴': ["heatwave","violent"], '乔': ["stilts","tall"], '敏': ["acrobat","quick"],
    '闰': ["leap month","gate king"], '帝': ["sky god","emperor"], '溥': ["floodplain","vast"], '夜': ["night","night sky"],
    '奄': ["sudden flash","sudden"], '诸': ["headcount","various"], '焦': ["barbecue","scorched"], '堇': ["violet","clay"],
    '府': ["mansion","government office"], '旬': ["ten days","calendar"], '光': ["light","torchbearer"], '重': ["heavy weight","heavy"],
    '武': ["warrior","martial"], '会': ["meeting","meeting room"], '征': ["march","marching boots"], '逢': ["chance meeting","handshake"],
    '利': ["sickle","sharp"], '肃': ["stern face","solemn"], '亶': ["silo","sincere"], '宛': ["rice bowl","winding"],
    '旁': ["roadside","side"], '亨': ["shrine hall","smooth"], '危': ["teetering man","dangerous"], '聚': ["gathering","huddle"],
    '难': ["caught bird","difficult"], '秋': ["autumn","autumn leaves"], '舜': ["eyeblink","Emperor Shun"], '庶': ["kitchen","common"],
    '宜': ["cozy room","suitable"], '新': ["firewood","new"], '春': ["springtime","cherry blossom"], '便': ["shortcut","convenient"],
    '夏': ["summer","sunburn"], '普': ["broad daylight","universal"], '如': ["echo","parrot"], '浦': ["cattail","riverbank"],
    '累': ["yarn pile","tired"], '息': ["breath","nostrils"], '欣': ["grin","glad"], '迷': ["lost traveller","lost"],
    '华': ["fireworks","magnificent"], '凶': ["booby trap","fierce"], '考': ["exam","exam paper"], '乐': ["joy bells","happy"],
    '臭': ["stink","sniffer dog"], '妥': ["soothing hand","settled"], '柔': ["springy twig","soft"], '戛': ["clank","clanging helmet"],
    '怱': ["hurry","hasty"], '恣': ["runaway heart","unrestrained"], '康': ["rice husk","healthy"], '贱': ["bargain bin","cheap"],
    '虚': ["ruins","hollow"],
  };
  /* gives component items their new names (only where the item still has the old one,
     so a name of your own stays), and puts a character's main meaning now (index: HZ.index)
     first in its item's meaning, keeping the old ones so past answers still count. Only
     where the item has the reading the index has. How many items it changed. */
  function refreshNames(items, index) {
    let changed = 0;
    for (const [c, [was, now]] of Object.entries(RENAMED_COMPS)) {
      const it = items['c:' + c];
      if (it && it.mean === was) { it.mean = now; changed++; }
    }
    for (const [k, it] of Object.entries(items)) {
      const e = index && index[k];
      if ((it.kind || 'char') !== 'char' || !e || !e[3] || (it.pin && it.pin !== e[2])) continue;
      const main = String(e[3]).split(/;s*/)[0].trim(), mean = String(it.mean || '');
      if (!main || mean.split(/;s*/)[0].trim().toLowerCase() === main.toLowerCase()) continue;
      const rest = mean.split(/;s*/).filter(x => x && x.trim().toLowerCase() !== main.toLowerCase());
      it.mean = [main, ...rest].join('; ');
      changed++;
    }
    return changed;
  }

  /* the characters extra practice may use (d is the store): those whose lesson is done or
     marked Known, and those of a word that is. Not one still waiting for its lesson. */
  function knownChars(d) {
    const known = new Set();
    const addWord = w => { for (const c of w) if (isHan(c)) known.add(c); };
    for (const [k, it] of Object.entries(d.items || {})) {
      if (!(it.stage >= 1)) continue;
      const kind = it.kind || 'char';
      if (kind === 'char') known.add(k);
      else if (kind === 'word') addWord(k);
    }
    for (const [c, s] of Object.entries(d.status || {})) if (s) known.add(c);
    for (const [w, s] of Object.entries(d.wstatus || {})) if (s) addWord(w);
    return known;
  }

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* what an item is learnt from, to be learnt before it: a word's characters; a
     character's components and sounds (kept on its item once looked up: it.parts) */
  const partsOf = (k, item) => item.kind === 'word' ? [...new Set([...k].filter(isHan))] : item.parts || [];

  /* due reviews in the order the settings ask for */
  function reviewOrder(keys, items, how, now, rnd = Math.random) {
    const ks = keys.slice(), it = k => items[k];
    const since = x => x.learnt || x.joined || x.added || 0;
    switch (how) {
      case 'type': return ks.sort((a, b) => (it(a).kind === 'word') - (it(b).kind === 'word') || it(a).due - it(b).due);
      case 'oldest': return ks.sort((a, b) => since(it(a)) - since(it(b)));
      case 'newest': return ks.sort((a, b) => since(it(b)) - since(it(a)));
      case 'lowest': return ks.sort((a, b) => it(a).stage - it(b).stage || (it(a).S || 0) - (it(b).S || 0));
      case 'easiest': {
        // most likely still remembered: the highest retrievability now
        const R = x => { const m = memory(x, now); return m ? m.R : 0; };
        return ks.sort((a, b) => R(it(b)) - R(it(a)));
      }
      default: return shuffle(ks, rnd);
    }
  }

  /* What there is to study now.
     env.level(c): how far along a character is, as a stage (null: nothing to wait for);
     env.comps(k): a character's components (null: not known yet);
     env.compOk(c, stage): whether a component counts as known at that stage.
     -> {lessons: ready now in order, waiting: every queued key in order, locked: {key:
        [what it waits for]}, lessonsToday, wordsToday, due, reviews (due, in order),
        reviewsToday, reviewsLeft (under the soft limit), vacation, tomorrow: the locked words
        held back only by characters learned today, so they open tomorrow} */
  function plan(items, cfg, now, env, rnd = Math.random) {
    cfg = settings(cfg);
    const start = dayStart(now), keys = Object.keys(items), it = k => items[k];
    const today = keys.filter(k => it(k).learnt >= start);
    const out = {
      lessons: [], waiting: [], locked: {}, tomorrow: [],
      // (a sound is no lesson to count: there are few, and each is learnt once)
      lessonsToday: today.filter(k => it(k).kind !== 'sound').length, wordsToday: today.filter(k => it(k).kind === 'word').length,
      // (an item whose last time was its lesson was learnt today, not reviewed)
      due: [], reviews: [], reviewsToday: keys.filter(k => it(k).last >= start && it(k).last !== it(k).learnt).length,
      reviewsLeft: 0,
      vacation: !!cfg.vacation,
    };

    const need = { learned: 1, familiar: FAMILIAR };
    const queued = keys.filter(k => it(k).stage === 0);
    for (const k of queued) {
      let wait = [];
      if (it(k).kind === 'word' && cfg.wordWait) {
        const chars = [...new Set([...k].filter(isHan))];
        wait = chars.filter(c => {
          const l = env.level(c);
          return l != null && l < need[cfg.wordUnlock];
        });
        // nor is a word learned the day its characters are: that waits for the next day's lessons
        const newToday = chars.filter(c => items[c] && items[c].learnt >= start);
        if (newToday.length && !wait.length) out.tomorrow.push(k);
        wait = [...new Set([...wait, ...newToday])];
      } else if (it(k).kind !== 'word' && need[cfg.charUnlock]) {
        wait = (env.comps(k) || []).filter(c => !env.compOk(c, need[cfg.charUnlock]));
      }
      if (wait.length) out.locked[k] = wait;
    }

    const first = (a, b) => (it(b).prio ? 1 : 0) - (it(a).prio ? 1 : 0) || it(a).added - it(b).added;
    const order = ks => {
      const w = ks.filter(k => it(k).kind === 'word').sort(first);
      const c = ks.filter(k => it(k).kind !== 'word').sort(first);
      if (cfg.lessonOrder === 'words') return w.concat(c);
      if (cfg.lessonOrder === 'chars') return c.concat(w);
      const mixed = [];                            // 'mix': each kind in proportion
      let i = 0, j = 0;
      while (i < w.length || j < c.length) {
        if (j < c.length && (i >= w.length || j / c.length <= i / w.length)) mixed.push(c[j++]);
        else mixed.push(w[i++]);
      }
      return mixed;
    };
    // prioritized items go before everything else, whichever the lesson order puts first
    out.waiting = order(queued.filter(k => it(k).prio)).concat(order(queued.filter(k => !it(k).prio)));
    // then in a sensible order: what an item is made of (a character's components, a
    // word's characters) comes just before it when that is waiting for its lesson too
    const inQueue = new Set(queued), placed = new Set(), seq = [];
    const put = (k, depth) => {
      if (placed.has(k)) return;
      placed.add(k);
      if (depth < 4) for (const p of partsOf(k, it(k))) if (p !== k && inQueue.has(p)) put(p, depth + 1);
      seq.push(k);
    };
    // (a component or sound waiting for its lesson comes with its character, not on its own)
    const isPart = new Set();
    for (const k of queued) for (const p of partsOf(k, it(k))) {
      if (p !== k && inQueue.has(p) && (it(p).kind === 'comp' || it(p).kind === 'sound')) isPart.add(p);
    }
    out.waiting.forEach(k => { if (!isPart.has(k)) put(k, 0); });
    out.waiting.forEach(k => put(k, 0));            // (anything left: a loop of parts)
    out.waiting = seq;

    // The day's new items: so many words, and characters (with the new components each
    // brings) for the rest. Prioritised items come first and count too (unless they are
    // set to ignore the limits); the words' share goes to characters when there aren't
    // that many words ready.
    const split = dailySplit(cfg);
    const charsToday = today.filter(k => it(k).kind === 'char').length;
    let left = Math.max(0, split.total - out.lessonsToday);
    let words = Math.max(0, Math.min(split.words - out.wordsToday, left));
    const offered = new Set(), costed = new Set();
    const lesson = k => !out.locked[k] && !isPart.has(k) && it(k).kind !== 'comp' && it(k).kind !== 'sound';
    const isWord = k => it(k).kind === 'word';
    const cost = k => isWord(k) ? 1
      : 1 + partsOf(k, it(k)).filter(p => p !== k && inQueue.has(p) && it(p).kind === 'comp' && !costed.has(p)).length;
    const take = k => {
      const c = cost(k);
      if (!isWord(k)) partsOf(k, it(k)).forEach(p => { if (inQueue.has(p) && it(p).kind === 'comp') costed.add(p); });
      left = Math.max(0, left - c);
      if (isWord(k)) words = Math.max(0, words - 1);
      offered.add(k);
    };
    // a character that doesn't fit ends the characters for the day, unless it is the day's
    // first: a big one mustn't hold everything up for ever (it may go over the limit)
    let charsDone = false, anyChar = charsToday > 0;
    const tryChar = (k, budget) => {
      if (charsDone) return false;
      if (cost(k) > budget && (anyChar || budget <= 0)) { charsDone = true; return false; }
      take(k);
      anyChar = true;
      return true;
    };
    // 1. what you prioritised, in its order
    for (const k of out.waiting) {
      if (!lesson(k) || !it(k).prio) continue;
      if (!cfg.prioRespect) { offered.add(k); continue; }
      if (isWord(k)) { if (words > 0 && left > 0) take(k); }
      else tryChar(k, left);
    }
    // 2. characters, leaving room for the words that are ready
    const readyWords = out.waiting.filter(k => lesson(k) && isWord(k) && !offered.has(k));
    for (const k of out.waiting) {
      if (!lesson(k) || isWord(k) || offered.has(k)) continue;
      if (!tryChar(k, left - Math.min(words, readyWords.length, left))) break;
    }
    // 3. the words, with their share (or what the characters left of it)
    for (const k of readyWords) {
      if (words <= 0 || left <= 0) break;
      take(k);
    }
    // ...and the components and sounds of those (small lessons on the way to a character:
    // they don't count), or of nothing waiting; not the parts of a character held back
    // for another day
    const needers = {};
    for (const k of queued) for (const p of partsOf(k, it(k))) (needers[p] = needers[p] || []).push(k);
    out.lessons = out.waiting.filter(k => offered.has(k)
      || (!out.locked[k] && (it(k).kind === 'comp' || it(k).kind === 'sound')
        && (!needers[k] || needers[k].some(n => offered.has(n)))));

    // The limit fills with characters first, but the lessons themselves go: what you
    // prioritised, then words, then characters, each with the parts it brings just before it.
    // (A word whose characters are in today's lessons too stays after them.)
    {
      const inToday = new Set(out.lessons), groups = [];
      let parts = [];
      for (const k of out.lessons) {
        if (it(k).kind === 'comp' || it(k).kind === 'sound') { parts.push(k); continue; }
        groups.push({ k, keys: [...parts, k] });
        parts = [];
      }
      const rank = g => {
        if (it(g.k).prio) return 0;
        const word = it(g.k).kind === 'word' && !partsOf(g.k, it(g.k)).some(p => inToday.has(p));
        return word ? 1 : 2;
      };
      out.lessons = [0, 1, 2].flatMap(r => groups.filter(g => rank(g) === r).flatMap(g => g.keys)).concat(parts);
    }

    out.due = keys.filter(k => isDue(it(k), now));
    out.reviews = reviewOrder(out.due, items, cfg.reviewOrder, now, rnd);
    out.reviewsLeft = cfg.reviewLimit ? Math.min(out.due.length, Math.max(0, cfg.reviewLimit - out.reviewsToday))
      : out.due.length;
    if (out.vacation) { out.lessons = []; out.reviews = []; out.reviewsLeft = 0; }
    return out;
  }

  // ------------------------------------------------------------ the balanced and HSK paths

  /* How much each thing counts in choosing the balanced path's next character. Each score is
     0 to 1. (After a change, PATH_FACTS, Settings' pathCompare and the README have to follow.) */
  const PICK_WEIGHTS = { common: 0.45, hsk: 0.6, simple: 0.05, known: 0.05 };
  const PICK_MAX_RANK = 10000, PICK_MAX_STROKES = 25;

  /* row [rank, HSK level or 0, strokes, 'components'] -> the scores of a character:
     common by rank on a log scale (the first hundred count far apart, the last thousand
     hardly), HSK 1 most, HSK 7-9 less and none least, fewer strokes more, and known the share of its
     components already known (a character with none needs nothing first: all of it) */
  function pickScores(row, isKnown) {
    const [rank, hsk, strokes, comps] = row, list = [...(comps || '')];
    return {
      common: rank ? Math.max(0, 1 - Math.log(rank) / Math.log(PICK_MAX_RANK)) : 0,
      hsk: hsk ? (8 - hsk) / 7 : 0,                      // (HSK 3.0: 1 to 6, then 7 for the 7-9 band)
      simple: strokes ? Math.max(0, 1 - (strokes - 1) / (PICK_MAX_STROKES - 1)) : 0,
      known: list.length ? list.filter(isKnown).length / list.length : 1,
    };
  }
  const pickScore = (row, isKnown) => {
    const s = pickScores(row, isKnown);
    return Object.keys(PICK_WEIGHTS).reduce((sum, k) => sum + PICK_WEIGHTS[k] * s[k], 0);
  };

  /* The HSK path: one level at a time, and in a level the characters with the largest share
     of their components known first. (-1, never chosen, for one outside the HSK.) */
  const hskScore = (row, isKnown) => (row[1] ? 2 * (8 - row[1]) + pickScores(row, isKnown).known : -1);

  /* The next n characters for the balanced path ('mix') or the HSK one ('hsk'), from rows
     ({char: row}), skipping what skip(c) says. Each one chosen counts as known for the next,
     so 女 and 子 lift 好 in the same day's choice; each character also counts as a component
     once chosen. */
  function pickChars(rows, n, isKnown, skip, path = 'mix') {
    const scoreOf = path === 'hsk' ? hskScore : pickScore;
    // (a component learnt on the way isn't the character itself: 女 can still be chosen after 好)
    const learnt = new Set(), known = c => learnt.has(c) || isKnown(c), out = [];
    const open = Object.keys(rows).filter(c => !skip || !skip(c));
    // each one's score, worked out again only when one of its components is learnt: doing
    // them all for every choice took seconds on the Upcoming page
    const scores = open.map(c => scoreOf(rows[c], known)), ranks = open.map(c => rows[c][0] || 1e9), madeOf = new Map();
    open.forEach((c, i) => { for (const p of rows[c][3] || '') { if (madeOf.has(p)) madeOf.get(p).push(i); else madeOf.set(p, [i]); } });
    const learn = p => {
      if (known(p)) return;
      learnt.add(p);
      for (const i of madeOf.get(p) || []) if (scores[i] >= 0) scores[i] = scoreOf(rows[open[i]], known);
    };
    while (out.length < n) {
      let best = -1, top = -1;
      for (let i = 0; i < scores.length; i++) {
        // (a tie goes to the commoner)
        if (scores[i] > top || (best >= 0 && scores[i] === top && ranks[i] < ranks[best])) { top = scores[i]; best = i; }
      }
      if (best < 0) break;
      const c = open[best];
      scores[best] = -1;                              // (chosen)
      out.push(c);
      learn(c);
      for (const p of rows[c][3] || '') learn(p);     // its components come with it
    }
    return out;
  }

  /* What the settings ask of the queue. Only what the path put there follows them: anything
     you added, starred or pushed to finish an HSK level stays, and so does a lesson being
     taken again. -> {drop: the keys that no longer belong, want: how many the path should add} */
  function pathSync(items, cfg, kind = 'char') {
    // (enough characters for the whole day, as they fill what the words don't use; the words' share of words)
    const split = dailySplit(cfg), daily = kind === 'word' ? split.words : split.total;
    const active = !!(cfg.path && cfg.path !== 'off' && daily > 0 && isFinite(daily));
    const keys = Object.keys(items).filter(k => (items[k].kind || 'char') === kind);
    const auto = k => { const it = items[k]; return it.path && it.stage === 0 && !it.learnt && !it.prio && !it.hskPush; };
    const drop = keys.filter(k => auto(k) && (!active || items[k].path !== cfg.path));
    if (!active) return { drop, want: 0 };
    const gone = new Set(drop);
    const waiting = keys.filter(k => {
      const it = items[k];
      return !gone.has(k) && it.stage === 0 && !it.learnt && (it.path || it.hskPush);
    });
    // too many for the number chosen: the last the path added go first
    const extra = waiting.length - daily;
    if (extra > 0) {
      const newest = waiting.filter(auto).map((k, i) => [k, i])
        .sort((a, b) => items[b[0]].added - items[a[0]].added || b[1] - a[1]).slice(0, extra).map(x => x[0]);
      drop.push(...newest);
      return { drop, want: Math.max(0, daily - (waiting.length - newest.length)) };
    }
    return { drop, want: daily - waiting.length };
  }

  /* The order words will be learnt in. A word can't come before its characters, so each
     comes just after the last of them: charPos(c) is where a character comes in the
     character order (0: known already; undefined: never, which rules the word out). Among
     words waiting on the same character, the commonest and earliest in the HSK go first.
     rows {word: [rank, HSK level or 0, …]} -> [words in order] */
  function wordOrder(rows, charPos, skip) {
    const score = ([rank, hsk]) => 0.55 * (rank ? Math.max(0, 1 - Math.log(rank) / Math.log(100000)) : 0) + 0.4 * (hsk ? (8 - hsk) / 7 : 0);   // (as pickScores: 7 is the 7-9 band)
    const out = [];
    for (const w of Object.keys(rows)) {
      if (skip && skip(w)) continue;
      let pos = 0;
      for (const c of w) {
        const p = charPos(c);
        if (p === undefined) { pos = -1; break; }
        if (p > pos) pos = p;
      }
      if (pos >= 0) out.push([w, pos, score(rows[w])]);
    }
    return out.sort((a, b) => a[1] - b[1] || b[2] - a[2]).map(x => x[0]);
  }

  /* What each learning path does, measured on the data (test/learn.js checks them):
     hsk: the character each HSK level is complete at (Infinity: never). cover: how much of
     running text the characters so far make up, by character. newComps: new components
     needed per character over the first 1,000. */
  const PATH_FACTS = {
    // (HSK 3.0, the 2026 syllabus: levels 1 to 6, then the 7-9 band; test/learn.js checks these against the data)
    mix: { hsk: [339, 544, 871, 1269, 1576, 1968, 3005], cover: { 500: 69.7, 1000: 86.8 }, newComps: 0.32 },
    common: { hsk: [3147, 2498, 3506, 3184, 3068, 3795, 5054], cover: { 500: 78.3, 1000: 91.6 }, newComps: 0.33 },
    hsk: { hsk: [248, 371, 653, 1092, 1524, 1928, 2966], cover: { 500: 67.7, 1000: 84.5 }, newComps: 0.28 },
  };

  /* An HSK level counts as nearly done with at least this share learned and at most this
     many left: enough to be worth a push, and few enough to be over soon */
  const HSK_NEAR_SHARE = 0.75, HSK_NEAR_LEFT = 50;

  /* {level: [characters]}, isDone(c) -> [{level, total, done, left: [characters]}], by level */
  function hskProgress(lists, isDone) {
    return Object.keys(lists || {}).sort((a, b) => a - b).map(level => {
      const chars = [...new Set(lists[level])], left = chars.filter(c => !isDone(c));
      return { level: +level, total: chars.length, done: chars.length - left.length, left };
    });
  }
  const hskIsNear = p => p.left.length > 0 && p.left.length <= HSK_NEAR_LEFT && p.done / p.total >= HSK_NEAR_SHARE;
  /* the first level close to complete, or null */
  const hskNearlyDone = progress => progress.find(hskIsNear) || null;

  // ------------------------------------------------------------ answers

  const MARKS = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };

  /* pinyin -> {letters, tones}: tones are the syllables' tone numbers in order, 5 for
     none. Takes tone marks (rèn shi), tone numbers (ren4shi5, ren4 shi) or both */
  function parsePinyin(s) {
    // ü, u: and v are all the same letter: v
    // (lue and nue, as input methods spell them, are lüe and nüe)
    const t = String(s || '').toLowerCase().replace(/u:/g, 'v').normalize('NFD').replace(/u\u0308/g, 'v')
      .replace(/(^|[^a-z])([ln])u(?=[\u0300-\u036f]*e)/g, '$1$2v');
    let letters = '';
    const tones = [], at = [];                     // at: the letter each tone came after
    for (const ch of t) {
      if (MARKS[ch]) { tones.push(MARKS[ch]); at.push(letters.length - 1); }
      else if (/[1-5]/.test(ch)) { tones.push(+ch); at.push(letters.length - 1); }
      else if (/[a-z]/.test(ch)) letters += ch === 'ü' ? 'v' : ch;
    }
    return { letters: letters.replace(/ü/g, 'v'), tones, at };
  }

  /* A syllable's sound as HanziHome teaches it (site/data/sounds.js, built from
     build/mnemonics/cast2.js, whose split() this mirrors): {initial, final, tone}, where
     the "initial" is the beginning, the consonant with the glide after it (bàn b + an,
     biàn bi + an, guì gu + ei, nǚ nv + nothing), and the "final" is the ending, what is
     left: "" when nothing is (yī, wǔ, shì, bù, jí). After a glide, -iu -ui -in -un -ing are
     the endings -ou -ei -en -en -eng. y and w are beginnings of their own (yu- too).
     The first syllable only; ng, hm and the like come out as {'', '', tone}. */
  const AFTER = { '': '', i: 'ei', u: 'ou', n: 'en', ng: 'eng' };
  const after = r => (r in AFTER ? AFTER[r] : r);
  function soundOf(pin) {
    const p = parsePinyin(String(pin || '').trim().split(/\s+/)[0]);
    const tone = p.tones[0] || 5;
    const m = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(.*)$/.exec(p.letters);
    const ini = m[1] || '', rest = m[2];
    let b = ini, e = rest;
    if (!/[aeiouv]/.test(rest)) return { initial: '', final: '', tone };
    if (ini === 'y') {
      if (rest[0] === 'u') { b = 'yu'; e = after(rest.slice(1)); }
      else e = rest === 'i' ? '' : rest[0] === 'i' ? after(rest.slice(1)) : rest;
    } else if (ini === 'w') e = rest === 'u' ? '' : rest;
    else if (/^[jqx]$/.test(ini)) { b = ini + (rest[0] === 'i' ? 'i' : 'u'); e = after(rest.slice(1)); }
    else if (/^[nl]$/.test(ini) && rest[0] === 'v') { b = ini + 'v'; e = after(rest.slice(1)); }
    else if (/^(zh|ch|sh|r|z|c|s)$/.test(ini) && rest === 'i') e = '';
    else if (/^[bpmdtnl]$/.test(ini) && rest[0] === 'i') { b = ini + 'i'; e = after(rest.slice(1)); }
    else if (ini && rest[0] === 'u') { b = ini + 'u'; e = after(rest.slice(1)); }
    return { initial: b, final: e, tone };
  }

  /* the expected pinyin's syllables, each with its tone (5 = neutral) */
  function syllableTones(pin) {
    return String(pin || '').toLowerCase().split(/\s+/).filter(Boolean).map(syl => {
      const p = parsePinyin(syl);
      return p.tones.length ? p.tones[0] : 5;
    });
  }

  /* Right when the letters match and the tones typed match the syllables' tones in
     order. A neutral syllable may be typed with any tone or none (认识 ren4shi,
     ren4shi5 and ren4shi4 all pass): that is a matter of style, not of knowing it. */
  function checkPinyin(answer, expected) {
    const a = parsePinyin(answer), e = parsePinyin(expected);
    if (!a.letters || a.letters !== e.letters) return false;
    const want = syllableTones(expected);
    // each tone typed belongs to the syllable its letter is in: a tone typed on a neutral
    // syllable doesn't stand in for the one missing from its neighbour (hao ma3 for hǎo ma)
    const ends = [];
    let n = 0;
    for (const syl of String(expected || '').toLowerCase().split(/\s+/).filter(Boolean)) ends.push(n += parsePinyin(syl).letters.length);
    if (ends.length === want.length && n === a.letters.length) {
      const typed = want.map(() => []);
      for (let i = 0; i < a.tones.length; i++) {
        const k = ends.findIndex(end => a.at[i] < end);
        if (a.at[i] < 0 || k < 0) return false;
        typed[k].push(a.tones[i]);
      }
      return want.every((w, k) => {
        const t = typed[k].filter(x => x !== 5);
        return w === 5 ? t.length <= 1 : t.length === 1 && t[0] === w;
      });
    }
    const got = a.tones.filter(t => t !== 5);
    const fit = (i, j) => {
      if (j === want.length) return i === got.length;
      if (want[j] === 5) return fit(i, j + 1) || (i < got.length && fit(i + 1, j + 1));
      return i < got.length && got[i] === want[j] && fit(i + 1, j + 1);
    };
    return fit(0, 0);
  }

  const norm = s => String(s || '').toLowerCase()
    .replace(/\([^)]*\)/g, ' ').replace(/\b(sb|sth|someone|something|one's)\b/g, ' ')
    .replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(to|a|an|the) /, '').trim();

  /* typing distance: a letter added, dropped or wrong, or two neighbours swapped (knwo) */
  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  /* every meaning an item accepts, one sense each */
  function meanings(item) {
    const out = [];
    for (const m of [item.mean].concat(item.alts || [], item.syn || [])) {
      for (const part of String(m || '').split(/;|\//)) {
        // a sense written as a list ("in, at"; "dog, hound") takes any one of them too
        for (const x of [part].concat(part.includes(',') ? part.split(',') : [])) {
          const n = norm(x);
          if (n && !out.includes(n)) out.push(n);
        }
      }
    }
    return out;
  }

  /* British and American spellings of one word are the same answer, not a typo
     (colour color, centre center, recognise recognize, grey gray, travelling traveling) */
  const american = s => s.replace(/\b(\w{3,})our\b/g, '$1or').replace(/\b(\w{2,}[^aeiou\s])re\b/g, '$1er')
    .replace(/\b(\w{3,})is(e|ed|es|ing|ation)\b/g, '$1iz$2').replace(/\b(\w{2,})ys(e|ed|es|ing)\b/g, '$1yz$2')
    .replace(/\bgrey/g, 'gray').replace(/\b(\w{2,}[aeiou])ll(ed|ing|er)\b/g, '$1l$2');

  /* Right when the answer is one of the item's meanings, give or take "to", "a",
     brackets, spelling, and a typo (one letter wrong from 4 letters, two from 8).
     isWord(a), if given, says the answer is a real meaning of its own (another
     character's: sell and tell, mouth and month), which is then no typo but wrong. */
  function checkMeaning(answer, item, isWord) {
    const a = norm(answer);
    if (!a) return false;
    const ms = meanings(item), us = american(a);
    if (ms.some(m => m === a || american(m) === us)) return true;
    if (a.length < 4 || (isWord && isWord(a))) return false;
    return ms.some(m => distance(a, m) <= (a.length >= 8 ? 2 : 1));
  }

  /* Pinyin answer validation: is this pinyin at all? Every syllable has to be a real one
     (an erhua r allowed), and a tone number has to follow a syllable (not "yi22" or
     "jeu4"). A typo that lands on another real syllable (yi as yu) can't be caught. */
  const SYLLABLES = new Set(('a ai an ang ao ba bai ban bang bao bei ben beng bi bia bian biang biao bie bin bing bo bu ca '
    + ' cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua '
    + ' chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei '
    + ' den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan '
    + ' fang fei fen feng fiao fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai '
    + ' guan guang gui gun guo ha hai han hang hao he hei hen heng hm hng hong hou hu hua huai huan '
    + ' huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan '
    + ' kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le '
    + ' lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lue lun luo lv lve m ma mai '
    + ' man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu n na nai nan nang nao '
    + ' ne nei nen neng ng ni nian niang niao nie nin ning niu nong nou nu nuan nue nun nuo nv nve o ou '
    + ' pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao '
    + ' qie qin qing qiong qiu qu quan que qun r ran rang rao re ren reng ri rong rou ru rua ruan '
    + ' rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi '
    + ' shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan '
    + ' tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei '
    + ' wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao '
    + ' ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan '
    + ' zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi '
    + ' zong zou zu zuan zui zun zuo').split(/\s+/));

  function syllables(x) {                          // can x be cut into syllables?
    const ok = [true];
    for (let i = 1; i <= x.length; i++) {
      ok[i] = false;
      for (let j = Math.max(0, i - 7); j < i && !ok[i]; j++) {
        const s = x.slice(j, i);
        if (ok[j] && (SYLLABLES.has(s) || (s.length > 1 && s.endsWith('r') && SYLLABLES.has(s.slice(0, -1))))) ok[i] = true;
      }
    }
    return ok[x.length];
  }

  /* toneless pinyin letters cut into syllables, the fewest that fit (xian is one syllable,
     xi'an needs its apostrophe), or null: 'tushuguan' -> ['tu', 'shu', 'guan'] */
  function splitPinyin(x) {
    const best = [[]];
    for (let i = 1; i <= x.length; i++) {
      best[i] = null;
      for (let j = Math.max(0, i - 6); j < i; j++) {
        const s = x.slice(j, i);
        if (best[j] && SYLLABLES.has(s) && (!best[i] || best[j].length + 1 < best[i].length)) best[i] = best[j].concat(s);
      }
    }
    return best[x.length];
  }

  function validPinyin(answer) {
    const s = String(answer || '').toLowerCase().replace(/u:/g, 'v').normalize('NFD')
      .replace(/u\u0308/g, 'v').replace(/[\u0300-\u036f]/g, '').trim();
    if (!/[a-z]/.test(s) || /[^a-z1-5\s'’-]/.test(s)) return false;
    if (/\d\d/.test(s) || /(^|[\s'’-])\d/.test(s)) return false;
    return s.split(/[\s'’-]+|(?<=\d)/).filter(Boolean).every(chunk => syllables(chunk.replace(/\d$/, '')));
  }

  return {
    STAGES, MASTER, LEARNED_FROM, FAMILIAR, DAY, DEFAULTS, stageName, group, newItem, finishLesson, partsOf,
    pickChars, pickScores, pathSync, wordOrder, PATH_FACTS, hskProgress, hskIsNear, hskNearlyDone,
    review, known, KNOWN_S, KNOWN_WAIT, knownChars, recastSounds, OLD_CAST, refreshNames, RENAMED_COMPS, sayKnown, resume, predictionCheck, reviewLogCsv, learnedByDay, learnedOn, LEARNED_KINDS, isDue, isLeech, weakItems, WEAK_REST, waiting, forecast, statusFor, settings, midnightIn, atMidnight, dailySplit, migrateLessonCfg, WORD_SHARE, recommendedWords, dayStart, plan, reviewOrder,
    calibrate, uncalibrated, adopt, memory, retrievability, stageFor, gradeFrom, GRADE_NAMES, QUICK, SLOW,
    W, initD, initS, intervalFor,
    checkPinyin, checkMeaning, validPinyin, splitPinyin, meanings, american, parsePinyin, soundOf,
  };
});
