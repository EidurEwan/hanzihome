/* listen.js — whole sentences by ear (#/listen). Extra study: nothing here counts towards the
 * day's lessons, reviews, limits or streak. When each sentence comes back is prac.js's.
 *
 *   #/listen      how much of it you catch, the speed, and what you missed last time
 *   #/listen/go   a round of eight
 *
 * It only says sentences you could understand if you saw them: the phrases you have learned and
 * their replies, then the grammar points' sentences whose characters you all know, the points you
 * have practised first. A sentence is asked for its meaning the first time; once you have had it
 * right it is put together from its words, with two among them that weren't said.
 * The rounds are drawn by grRun in grammarstudy.js. */

'use strict';

const LS_ROUND = 8, LS_MIN = 4;
const lsZh = ex => grJoin(ex[0]);
const lsWords = ex => { const ps = ex[1].split('|'); return ex[0].split('|').map((w, i) => [w, ps[i] || '']).filter(([w]) => grHan(w).length); };

/* the sentences there are to hear: [{id, ex, tier}], the ones to start with first */
function lsPool() {
  const known = Learn.knownChars(Store.load()), got = new Map();
  const add = (ex, tier) => { const id = lsZh(ex); if (!got.has(id) && lsWords(ex).length > 1) got.set(id, { id, ex, tier }); };
  if (HZ.phrases) for (const u of phUnits().filter(phLearned)) [u.ex, ...(u.answers || []), ...(u.s || []).map(x => x.ex)].forEach(ex => add(ex, 0));
  for (const p of HZ.gpoints || []) {
    const tier = dpSeen(p) ? 1 : 2;
    for (const ex of [...p.ex, ...p.gap.map(x => x.full), ...p.order.map(x => x.full), ...(p.write || []).map(x => x.full)]) {
      if (grHan(lsZh(ex)).every(c => known.has(c))) add(ex, tier);
    }
  }
  // (short ones first: they are the easier to catch)
  return [...got.values()].sort((a, b) => a.tier - b.tier || a.id.length - b.id.length);
}
const lsReady = pool => Sound.canSay() && pool.length >= LS_MIN;

/* Say a sentence: the browser's Chinese voice, which reads it as one; without one, the
   recordings of its words one after another, a word nobody recorded syllable by syllable */
function lsSay(ex, slow = !!phSpeed()) {
  const cfg = { ...Store.cfg(), slow }, text = lsZh(ex);
  if (Sound.voices().length || cfg.audio === 'browser') return Sound.speak(text, cfg);
  need.audio().then(() => {
    const own = new Set(HZ.audio.w.split('|')), cut = new Set((HZ.audio.c || '').split('|')), made = Sound.genWords();
    Sound.playFiles(lsWords(ex).flatMap(([w, pin]) => {
      // (的, 吗: few syllables are recorded in the neutral tone, but the words are)
      const whole = [...w].length > 1 || (!Learn.parsePinyin(pin).tones.length && pin === (HZ.index[w] || [])[2]);
      if (whole && own.has(w) && !cut.has(w)) return [`audio/w/${w}.mp3`];
      if (whole && made.has(w) && cfg.audio !== 'speakers') return [`audio/g/${w}.mp3`];
      return pin.trim().split(/\s+/).map(s => { const x = Learn.parsePinyin(s); return `audio/s/${x.letters}${x.tones[0] || 5}.mp3`; });
    }), '', cfg);
  }, () => Sound.speak(text, cfg));
}

/* the question for a sentence. build: put it together, not say what it means */
function lsQuestion(s, pool, build) {
  const mine = new Set(grHan(s.id)), words = lsWords(s.ex);
  const base = { card: 'listen', point: PH_POINT, full: s.ex, prac: 's:' + s.id, play: () => lsSay(s.ex), slow: () => lsSay(s.ex, true) };
  // the others most like it: sharing its characters, and about as long
  const like = shuffle(pool.filter(o => o.id !== s.id)).map(o => [o, new Set(grHan(o.id).filter(c => mine.has(c))).size - Math.abs(o.id.length - s.id.length) / 3])
    .sort((a, b) => b[1] - a[1]).map(x => x[0]);
  if (build && words.length > 2) {
    const has = new Set(words.map(w => w[0])), extra = [];
    for (const [w, pin] of shuffle(like.slice(0, 12)).flatMap(o => lsWords(o.ex))) {
      if (extra.length < 2 && !has.has(w)) { has.add(w); extra.push([w, pin]); }
    }
    return { ...base, kind: 'order', en: 'Put together what you hear', a: s.ex[0], alt: [], extra };
  }
  const wrong = phOthers(shuffle(like.slice(0, 8)).concat(like.slice(8)).map(o => o.ex[2]), s.ex[2], 3);
  return wrong.length < 2 ? null : { ...base, kind: 'choose', en: 'What did you hear?', options: [{ text: s.ex[2], ok: true }, ...wrong.map(text => ({ text }))] };
}
/* what the daily practice asks for its key */
function lsAsk(id) {
  const pool = lsPool(), s = pool.find(x => x.id === id), e = Store.load().prac['s:' + id];
  return s && lsReady(pool) ? lsQuestion(s, pool, !!e && e.n > 0) : null;
}

/* a round: what is due, then new ones, then those left longest */
function lsRound(pool) {
  const now = Date.now(), prac = Store.load().prac, e = s => prac['s:' + s.id];
  const old = pool.filter(e).sort((a, b) => e(a).due - e(b).due), due = old.filter(s => e(s).due <= now).slice(0, 5);
  const fresh = shuffle(pool.filter(s => !e(s)).slice(0, 24)), rest = old.filter(s => !due.includes(s)).sort((a, b) => e(a).t - e(b).t);
  return shuffle([...due, ...fresh, ...rest].slice(0, LS_ROUND)).map(s => lsQuestion(s, pool, !!e(s) && e(s).n > 0)).filter(Boolean);
}

function lsGo() {
  const pool = lsPool(), round = lsReady(pool) ? lsRound(pool) : [];
  if (!round.length) return lsHome();
  const crumb = '<a href="#/listen">Listening</a> / What did you hear?', head = (at, res, of) => practiceHead('Listening', at, of, res, '#/listen');
  grRun(round, crumb, (right, missed) => {
    app.innerHTML = `<p class="crumb">${crumb}</p>
      <section class="card gr-done"><h1>${right} of ${round.length}</h1>
        <p class="muted">${right === round.length ? 'You caught all of them.' : 'Go again whenever you like.'}</p>
        ${grMissesHtml(missed)}
        <p class="gr-actions"><button type="button" class="btn${missed.length ? ' quiet' : ''}" id="gr-again">Another round</button>
          <a class="btn quiet" href="#/practice">All practice</a></p></section>`;
    document.getElementById('gr-again').addEventListener('click', lsGo);
    phWireMissSay();
    const just = document.getElementById('gr-misses');
    if (just) just.addEventListener('click', () => grRetry(missed, crumb,
      '<a class="btn" href="#/listen">Listening</a> <a class="btn quiet" href="#/practice">All practice</a>', { head }));
    window.scrollTo(0, 0);
  }, { head });
}

/* the page: how much of it you catch, and what got away last time */
function lsHome() {
  const all = lsPool(), prac = Store.load().prac, can = Sound.canSay(), ready = lsReady(all), e = s => prac['s:' + s.id];
  // (right once: you understand it. After that you are asked to build it)
  const build = all.filter(s => e(s) && e(s).n > 1).length, got = all.filter(s => e(s) && e(s).n === 1).length, rest = all.length - build - got;
  const again = can ? all.filter(s => e(s) && e(s).m && e(s).m === Prac.day(e(s).t)).sort((a, b) => e(b).t - e(a).t).slice(0, 6) : [];
  const key = [[build, 'k', 'you can build'], [got, 'l', 'you understand'], [rest, 'n', 'to hear']];
  app.innerHTML = `${ppHero('listen', !can ? { title: 'Listening', line: 'This device has no Chinese voice. Recordings do it too', acts: ppGo('/settings', 'Open Settings') }
      : ready ? { title: 'Listening', line: 'Whole sentences you know, by ear', acts: ppGo('/listen/go') + phSpeedHtml() }
        : { title: 'Listening', line: 'Learn a few phrases first, then catch them by ear', acts: ppGo('/phrases', 'Learn phrases') })}
    ${all.length ? `<section class="pp-sheet">${ppHead(`${num(build + got)} of ${num(all.length)} understood`)}
      <div class="ls-far" aria-hidden="true">${key.filter(x => x[0]).map(([n, c]) => `<i class="pp-${c}" style="flex-grow:${n}"></i>`).join('')}</div>
      <p class="ls-key">${key.map(([n, c, t]) => `<span><i class="pp-${c}" aria-hidden="true"></i><b>${num(n)}</b> ${t}</span>`).join('')}</p></section>` : ''}
    ${again.length ? `<section class="pp-sec">${ppHead('Hear these again', 'You missed them last time')}<div class="ls-again">${again.map((s, i) => `<div class="pp-sheet" data-i="${i}">
      <button type="button" class="ls-play" aria-label="Play sentence ${i + 1}">${mi('play')}</button>
      <div class="ls-said"><div class="ls-hid">${ppWave(44, i * 1.7 + 1)}</div><div class="ls-seen" hidden><span class="han">${zhOne(s.id)}</span><small>${esc(lsWords(s.ex).map(w => w[1].trim()).join(' '))}</small><span>${esc(s.ex[2])}</span></div></div>
      <button type="button" class="ls-show" aria-expanded="false">Show</button></div>`).join('')}</div></section>` : ''}`;
  phWirePlay();
  app.querySelectorAll('.ls-again > div').forEach(box => {
    const seen = box.querySelector('.ls-seen'), b = box.querySelector('.ls-show');
    box.querySelector('.ls-play').addEventListener('click', () => lsSay(again[+box.dataset.i].ex));
    b.addEventListener('click', () => {
      seen.hidden = !seen.hidden;
      box.querySelector('.ls-hid').hidden = !seen.hidden;
      b.textContent = seen.hidden ? 'Show' : 'Hide';
      b.setAttribute('aria-expanded', String(!seen.hidden));
    });
  });
}

async function pageListen(sub) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  app.innerHTML = LOADING;
  await Promise.all([need.phrases(), need.gpoints(), optional(need.audio())]);
  if (_live()) (sub === 'go' ? lsGo : lsHome)();
}
