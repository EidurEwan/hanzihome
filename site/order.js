/* order.js — what you will learn next (#/queue): the character order and the word order. Tap
 * one to prioritise it (it is learnt before the rest of the queue) or skip it (it is never
 * taught). Today's queue shows the first ten of this.
 *
 *   #/queue/chars | #/queue/words, /N for how many hundred to show
 *
 * The order is what is queued (Learn.plan's order, prioritised first), then what the learning
 * path would choose after that, worked out afresh from what you know.
 */

'use strict';

const ORDER_STEP = 300;
/* how far ahead the characters are worked out, to place the words after them */
const ORDER_WORD_HORIZON = 800;

const skipList = () => Store.load().study.skip || [];

/* the characters the path would choose next, after what is queued */
function pathChars(n, withSkipped) {
  const cfg = Store.cfg(), d = Store.load();
  if (!cfg.path || cfg.path === 'off' || n <= 0) return [];
  const skipped = new Set(withSkipped ? [] : skipList());
  // (as if nothing were skipped, what the path put in the queue counts as still to choose:
  // a skipped one was taken out of the queue, so only the path's order says where it was)
  const taken = c => !!d.items[c] && !(withSkipped && pathQueued(d.items[c]));
  const skip = c => !!(taken(c) || d.status[c] || skipped.has(c));
  if (cfg.path === 'mix' && HZ.charorder) {
    return Learn.pickChars(HZ.charorder, n, p => !!(d.items['c:' + p] || (d.items[p] && taken(p)) || Store.compKnown(p)), skip);
  }
  const all = cfg.path === 'hsk'
    ? Object.keys(HZ.hskChars || {}).sort((a, b) => a - b).flatMap(lv => HZ.hskChars[lv])
    : byRank();
  const out = [];
  for (const c of all) {
    if (out.length >= n) break;
    if (HZ.index[c] && !skip(c)) out.push(c);
  }
  return out;
}

/* put in the queue by the path, and not started or asked for */
const pathQueued = it => !!(it.path && it.stage === 0 && !it.learnt && !it.prio);

/* what is queued, in order, of one kind (but for what the path put there, withSkipped) */
const queuedOf = (kind, withSkipped) => {
  const d = Store.load();
  return Store.plan().waiting.filter(k => d.items[k] && d.items[k].kind === kind && !(withSkipped && pathQueued(d.items[k])));
};

/* Today's queue: the next ten characters and words, nothing else */
function nextUp(n = 10) {
  const d = Store.load();
  // today's lessons in the order they come, then what is waiting behind them
  const p = Store.plan(), whole = k => d.items[k] && (d.items[k].kind === 'char' || d.items[k].kind === 'word');
  const today = p.lessons.filter(whole), queued = today.concat(p.waiting.filter(k => whole(k) && !today.includes(k)));
  return queued.slice(0, n).concat(pathChars(Math.max(0, n - queued.length)));
}

function upcomingChars(n, withSkipped) {
  const queued = queuedOf('char', withSkipped);
  return queued.concat(pathChars(Math.max(0, n - queued.length), withSkipped)).slice(0, n);
}

/* the words to come: queued, then each just after the last of its characters */
function upcomingWords(n, withSkipped) {
  const d = Store.load(), queued = queuedOf('word', withSkipped), cfg = Store.cfg();
  if (!HZ.wordorder || !cfg.path || cfg.path === 'off') return queued.slice(0, n);
  const pos = new Map(upcomingChars(ORDER_WORD_HORIZON, withSkipped).map((c, i) => [c, i + 1]));
  const env = learnEnv();
  const charPos = c => ((env.level(c) || 0) >= 1 ? 0 : pos.get(c));
  const skipped = new Set(withSkipped ? [] : skipList());
  // (nor a word with a character you have chosen to skip: charPos has none for it)
  const rest = Learn.wordOrder(HZ.wordorder, charPos, w => (!!d.items[w] && !(withSkipped && pathQueued(d.items[w]))) || skipped.has(w) || d.wstatus[w] === 'learned');
  return queued.concat(rest).slice(0, n);
}

function orderInfo(k, kind) {
  const it = Store.item(k);
  if (kind === 'word') {
    const r = (HZ.wordorder || {})[k];
    return { pin: (it && it.pin) || (r && r[2]) || '', mean: (it && it.mean) || (r && r[3]) || '' };
  }
  const cm = HZ.cmnem && HZ.cmnem[k], e = HZ.index[k] || [];
  return { pin: (it && it.pin) || (cm && cm[2]) || e[2] || '', mean: (cm && cm[0]) || (it && it.mean) || String(e[3] || '').split(/;|…/)[0] };
}

/* The order with what you skipped left in, where it would have come (with its icon): the order as if nothing were skipped says where each skipped one goes, just after
   the last one before it that is still coming. */
function withSkips(list, ghost) {
  const skips = new Set(skipList()), out = list.map(k => ({ k })), at = new Map(list.map((k, i) => [k, i]));
  const after = new Map();      // index in list (-1: before all) → skipped ones that follow it
  let prev = -1;
  for (const k of ghost) {
    if (skips.has(k)) after.set(prev, [...(after.get(prev) || []), k]);
    else if (at.has(k)) prev = at.get(k);
  }
  const res = (after.get(-1) || []).map(k => ({ k, skip: true }));
  out.forEach((o, i) => { res.push(o); for (const k of after.get(i) || []) res.push({ k, skip: true }); });
  return res;
}

/* a new item for what you prioritised */
function orderAdd(k, kind) {
  if (kind === 'char') return Store.learnAdd(k, 'char', charInfo(k));
  const r = (HZ.wordorder || {})[k] || [];
  const means = String(r[3] || '').split(/;\s*/).filter(Boolean);
  return Store.learnAdd(k, 'word', { pin: r[2] || '', mean: means.slice(0, 2).join('; '), alts: means });
}

function orderPrioritise(k, kind) {
  const d = Store.load();
  d.study.skip = skipList().filter(x => x !== k);
  let it = d.items[k];
  if (!it) { it = orderAdd(k, kind); it.prioAdded = true; }
  it.prio = true;
  Store.save();
}
function orderUnprioritise(k) {
  const d = Store.load(), it = d.items[k];
  if (!it) return;
  if (it.prioAdded && it.stage === 0 && !it.learnt) dropQueued([k]);
  else { delete it.prio; delete it.prioAdded; }
  Store.save();
}
function orderSkip(k) {
  const d = Store.load();
  d.study.skip = [...new Set([...skipList(), k])];
  if (d.items[k] && d.items[k].stage === 0) dropQueued([k]);
  Store.save();
}
function orderUnskip(k) {
  const d = Store.load();
  d.study.skip = skipList().filter(x => x !== k);
  Store.save();
}

function orderItem(k, kind, n, extra = '') {
  const it = Store.item(k), skipped = skipList().includes(k), info = orderInfo(k, kind);
  const mark = skipped ? 'skip' : it && it.prio ? 'prio' : '';
  const label = `${k}, ${info.pin}${mark === 'prio' ? ', prioritised' : mark === 'skip' ? ', skipped' : ''}`;
  // the quick actions: learn it next (or not), skip it (or bring it back)
  const acts = skipped
    ? `<button type="button" class="ord-act back" data-a="unskip" title="Bring it back" aria-label="Bring ${esc(k)} back">${ORD_ICO.back}</button>`
    : `${mark === 'prio'
        ? `<button type="button" class="ord-act up on" data-a="unprio" title="Stop prioritising" aria-label="Stop prioritising ${esc(k)}">${ORD_ICO.up}</button>`
        : `<button type="button" class="ord-act up" data-a="prio" title="Learn it next" aria-label="Learn ${esc(k)} next">${ORD_ICO.up}</button>`}
      <button type="button" class="ord-act skip" data-a="skip" title="Skip it" aria-label="Skip ${esc(k)}">${ORD_ICO.skip}</button>`;
  return `<div class="ord-item ${kind} ${mark}${extra}" data-k="${esc(k)}" data-kind="${kind}">
    <button type="button" class="ord-main" aria-label="${esc(label)}">
      ${n ? `<small class="ord-n">${n}</small>` : ''}
      <span class="ord-face"><span class="han">${zh(k)}</span><small class="ord-pin">${esc(info.pin)}</small></span>${ordMean(info.mean)}</button>
    ${mark ? `<i class="ord-mark ${mark}" aria-hidden="true">${mark === 'prio' ? ORD_ICO.up : ORD_ICO.skip}</i>` : ''}
    <span class="ord-acts">${acts}</span></div>`;
}
/* a tile's meaning: its first sense, short */
const ordMean = m => {
  const first = String(m || '').split(/[;；]|\s\(/)[0].trim();
  return `<small class="ord-mean"${first ? ` title="${esc(m)}"` : ''}>${esc(first) || '&nbsp;'}</small>`;
};
const ORD_ICO = {
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
  skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h11a5 5 0 0 1 0 10H9"/><path d="M8 5 4 9l4 4"/></svg>',
};

/* an action on one item, from its popup or its tile. The tile stays where it is and only
   gains (or loses) its icon; the order is worked out again the next time the page opens. */
async function orderDo(a, k, kind) {
  if (a === 'prio') orderPrioritise(k, kind);
  if (a === 'unprio') orderUnprioritise(k);
  if (a === 'skip') orderSkip(k);
  if (a === 'unskip') orderUnskip(k);
  const el = [...app.querySelectorAll('.ord-item[data-k]')].find(x => x.dataset.k === k && x.dataset.kind === kind);
  if (el) {
    const n = el.querySelector('.ord-n'), keys = el.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    const extra = [...el.classList].filter(c => /^(far|hsk\d+)$/.test(c)).map(c => ' ' + c).join('');
    el.insertAdjacentHTML('afterend', orderItem(k, kind, n && n.textContent, extra));
    const now = el.nextElementSibling;
    el.remove();
    orderWire(now);
    if (keys) now.querySelector('.ord-act').focus();
  }
  await fillPath();
  await fillParts();
  markNav(currentPath());
}
function orderWire(el) {
  const k = el.dataset.k, kind = el.dataset.kind;
  el.querySelector('.ord-main').addEventListener('click', () => orderPopup(k, kind));
  el.querySelectorAll('.ord-act').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    orderDo(b.dataset.a, k, kind);
  }));
}

function orderPopup(k, kind) {
  let dlg = document.getElementById('ord-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'ord-dlg';
    dlg.className = 'ord-dlg';
    document.body.appendChild(dlg);
    // a click on the backdrop lands on the dialog itself
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }
  const it = Store.item(k), info = orderInfo(k, kind);
  const skipped = skipList().includes(k), prio = !!(it && it.prio);
  const href = kind === 'word' ? '#/word/' + encodeURIComponent(k) : '#/character/' + encodeURIComponent(k);
  dlg.innerHTML = `<p class="ord-dlg-g han">${zh(k)}</p>
    <p class="ord-dlg-p"><b>${esc(info.pin)}</b></p>
    <p class="muted ord-dlg-m">${esc(info.mean)}</p>
    ${skipped ? '<p class="small muted">Skipped: you won\'t learn this.</p>' : prio ? '<p class="small muted">Prioritised: you\'ll learn this before the rest of the queue.</p>' : ''}
    <div class="ord-dlg-acts">
      ${prio ? '<button class="btn quiet" data-a="unprio">Stop prioritising</button>' : '<button class="btn" data-a="prio">★ Prioritise</button>'}
      ${skipped ? '<button class="btn quiet" data-a="unskip">Don\'t skip</button>' : '<button class="btn quiet" data-a="skip">Skip</button>'}
    </div>
    <p class="ord-dlg-foot"><a class="small" href="${href}">Open its page</a>
      <button class="btn quiet" data-a="close">Close</button></p>`;
  const act = a => {
    dlg.close();
    if (a !== 'close') orderDo(a, k, kind);
  };
  dlg.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => act(b.dataset.a)));
  dlg.querySelector('a').addEventListener('click', () => dlg.close());
  dlg.showModal();
}

/* the HSK level each character is first in */
let ordHskOf = null;
const charHsk = c => {
  if (!ordHskOf) {
    ordHskOf = {};
    Object.keys(HZ.hskChars || {}).sort((x, y) => x - y).forEach(l => HZ.hskChars[l].forEach(ch => { if (!ordHskOf[ch]) ordHskOf[ch] = +l; }));
  }
  return ordHskOf[c] || 0;
};

/* when a day from now is, in words: by the day this week, then by the week, then by the month */
function ordWhen(day) {
  if (day <= 0) return 'Today';
  if (day === 1) return 'Tomorrow';
  if (day < 7) return new Date(Date.now() + day * 864e5).toLocaleDateString(undefined, { weekday: 'long' });
  if (day < 14) return 'Next week';
  if (day < 28) return `In ${Math.floor(day / 7)} weeks`;
  const m = Math.max(1, Math.round(day / 30.4));
  return `In about ${m} month${m === 1 ? '' : 's'}`;
}

/* the HSK levels of one kind: a character's (hskchars.js) or a word's (hsk.js, words of two
   characters or more), each counted at the lowest level it is in */
const ordLevelOf = (kind, k) => kind === 'char' ? charHsk(k) : hskOf(k);
function ordLevels(kind) {
  const src = kind === 'char' ? HZ.hskChars || {} : HZ.hsk || {};
  return Object.keys(src).sort((x, y) => x - y).map(l => [l, (kind === 'char' ? src[l] : src[l].map(x => x[0]))
    .filter(k => (kind === 'char' || [...k].length > 1) && ordLevelOf(kind, k) === +l)]);
}
/* what you know of one kind: learned in lessons, or marked */
function ordKnown(kind) {
  const d = Store.load();
  const known = new Set(Object.keys(d.items).filter(k => d.items[k].kind === kind && d.items[k].stage >= 1));
  if (kind === 'char') Object.keys(d.status || {}).forEach(c => { if ([...c].length === 1) known.add(c); });
  else Object.keys(d.wstatus || {}).forEach(w => { if (d.wstatus[w] === 'learned') known.add(w); });
  return known;
}

/* how far along: what you know, against the HSK characters or words, a bar a level */
function ordProgress(kind) {
  const known = ordKnown(kind), levels = ordLevels(kind), name = kind === 'char' ? 'character' : 'word';
  const per = levels.map(([l, all]) => [l, all.filter(c => known.has(c)).length, all.length]);
  const total = per.reduce((n, [, , a]) => n + a, 0), have = per.reduce((n, [, h]) => n + h, 0);
  return `<div class="ord-prog">
    <p class="ord-prog-h"><b>${known.size.toLocaleString()}</b> ${name}${known.size === 1 ? '' : 's'} learned${total
      ? `<span>· ${(total - have).toLocaleString()} to go in HSK 1–${+levels[levels.length - 1][0] >= 7 ? 9 : levels[levels.length - 1][0]}</span>` : ''}
      <a href="#/queue/learned">See them</a></p>
    ${total ? `<div class="ord-bars" role="list" aria-label="By HSK level">${per.map(([l, h, a]) => `<div class="ord-bar" role="listitem"
        aria-label="${hskName(l)}: ${h} of ${a}" title="${hskName(l)}: ${h} of ${a} ${name}s"><span>${hskName(l)}</span>
        <i style="--w:${a ? Math.max(h ? 3 : 0, Math.round(100 * h / a)) : 0}%"></i><small>${h}/${a}</small></div>`).join('')}</div>` : ''}
  </div>`;
}

/* what you've learned already: the other side of the queue */
function ordLearnedHtml() {
  const d = Store.load();
  const of = kind => Object.keys(d.items).filter(k => d.items[k].kind === kind && d.items[k].stage >= 1)
    .sort((a, b) => (d.items[a].learnt || d.items[a].added || 0) - (d.items[b].learnt || d.items[b].added || 0));
  const tiles = (ks, kind) => ks.map(k => {
    const it = d.items[k];
    return `<a class="ord-item ${kind} learned" href="${kind === 'word' ? '#/word/' : '#/character/'}${encodeURIComponent(k)}">
      <span class="ord-main"><span class="ord-face"><span class="han">${zh(k)}</span><small class="ord-pin">${esc(it.pin || '')}</small></span>${ordMean(orderInfo(k, kind).mean)}</span></a>`;
  }).join('');
  const chars = of('char'), words = of('word');
  return !chars.length && !words.length ? '<p class="empty">Nothing learned yet. Your first lessons are on Today.</p>'
    : `${chars.length ? `<h2 class="sec-h">Characters <span class="muted">${chars.length}</span></h2><div class="ord-items">${tiles(chars, 'char')}</div>` : ''}
       ${words.length ? `<h2 class="sec-h">Words <span class="muted">${words.length}</span></h2><div class="ord-items">${tiles(words, 'word')}</div>` : ''}`;
}

async function pageQueue(tab, count) {
  const _live = stillHere();   // (a newer page drawn meanwhile: this one stops)
  tab = tab === 'words' ? 'words' : tab === 'learned' ? 'learned' : 'chars';
  count = Math.max(1, count || 1);
  if (!document.querySelector('.ord-items')) app.innerHTML = LOADING;
  await fillPath();
  if (!_live()) return;
  await Promise.all([optional(need.cmnem()), optional(need.cnames()), optional(need.charorder()), optional(need.hskChars()),
    tab === 'words' ? optional(need.wordorder()) : null, tab === 'words' ? optional(need.hsk()) : null]);
  if (!_live()) return;
  const tabs = `<div class="tabs">
      <a class="${tab === 'chars' ? 'on' : ''}" href="#/queue/chars">Character order</a>
      <a class="${tab === 'words' ? 'on' : ''}" href="#/queue/words">Word order</a>
      <a class="${tab === 'learned' ? 'on' : ''}" href="#/queue/learned">Learned</a>
    </div>`;
  if (tab === 'learned') {
    app.innerHTML = `<h1 class="page-title">Upcoming</h1>
      <p class="lede">What you've learned so far, in the order you learned it. Tap one for its page.</p>
      ${tabs}${ordProgress('char')}${ordLearnedHtml()}`;
    return;
  }
  const cfg = Store.cfg(), kind = tab === 'words' ? 'word' : 'char', n = count * ORDER_STEP;
  // (asks for one more than it shows, to know if there is more)
  const list = tab === 'words' ? upcomingWords(n + 1) : upcomingChars(n + 1);
  // (with what you skipped where it would have come, out of the count)
  const ghost = !skipList().length ? [] : tab === 'words' ? upcomingWords(n + 1, true) : upcomingChars(n + 1, true);
  const shown = list.slice(0, n), rows = withSkips(shown, ghost);
  const pathName = { mix: 'Balanced', common: 'Most common first', hsk: 'HSK 1 to 9' }[cfg.path];
  const inline = new Set(rows.filter(r => r.skip).map(r => r.k));
  const skipped = skipList().filter(k => (kind === 'word') === ([...k].length > 1) && !inline.has(k));
  const off = !cfg.path || cfg.path === 'off';

  // the characters by when they come: today's still to do, then the day's share of characters
  // (less in fact when they bring components, or more when there are too few words)
  const d = Store.load(), split = Learn.dailySplit(cfg), lessons = Store.plan().lessons;
  const todayOf = kd => lessons.filter(k => d.items[k] && d.items[k].kind === kd).length;
  const perChar = Math.max(1, isFinite(split.chars) ? split.chars : 15), charsToday = off ? 0 : todayOf('char');
  const charDay = i => i < charsToday ? 0 : 1 + Math.floor((i - charsToday) / perChar);
  // the words: the day's share of words, each on a day after its last new character's
  let wordDays = [];
  if (kind === 'word' && !off && split.words > 0) {
    const cd = new Map(upcomingChars(ORDER_WORD_HORIZON).map((c, i) => [c, charDay(i)])), env = learnEnv();
    let day = 0, room = todayOf('word');
    if (!room) { day = 1; room = split.words; }
    wordDays = shown.map(w => {
      const ready = Math.max(0, ...[...w].map(c => (env.level(c) || 0) >= 1 || !cd.has(c) ? 0 : cd.get(c) + 1));
      if (ready > day) { day = ready; room = split.words; }
      const at = day;
      if (--room <= 0) { day++; room = split.words; }
      return at;
    });
  }
  const dated = !off && (kind === 'char' || wordDays.length > 0);
  const dayOf = i => kind === 'char' ? charDay(i) : wordDays[i];
  // an HSK level done: after the last of its characters (or words) still to learn, if that's on the page
  const known = ordKnown(kind), doneAfter = new Map();
  const at = new Map(shown.map((c, i) => [c, i])), skips = new Set(skipList());
  ordLevels(kind).forEach(([l, all]) => {
    const left = all.filter(c => !known.has(c) && !skips.has(c));
    if (!left.length || left.some(c => !at.has(c))) return;
    const i = Math.max(...left.map(c => at.get(c)));
    doneAfter.set(i, [...(doneAfter.get(i) || []), [l, all.length]]);
  });
  // (each one's day in words, and how many share it)
  const said = new Map(), whenOf = dated ? shown.map((_, j) => { const dy = dayOf(j); if (!said.has(dy)) said.set(dy, ordWhen(dy)); return said.get(dy); }) : [];
  const counts = new Map();
  whenOf.forEach(w => counts.set(w, (counts.get(w) || 0) + 1));
  let html = '', last = null, i = -1;
  for (const { k, skip } of rows) {
    if (skip) { html += orderItem(k, kind); continue; }
    i++;
    if (dated) {
      const when = whenOf[i];
      if (when !== last) {
        html += `<p class="ord-day${dayOf(i) >= 28 ? ' far' : ''}"><b>${when}</b><span>${counts.get(when)}</span></p>`;
        last = when;
      }
    }
    const lv = ordLevelOf(kind, k);
    html += orderItem(k, kind, i + 1, `${dated && dayOf(i) >= 28 ? ' far' : ''}${lv ? ` hsk${lv}` : ''}`);
    for (const [l, all] of doneAfter.get(i) || []) {
      html += `<p class="ord-mile"><b>${hskName(l)} complete</b><span>All ${all} of its ${kind === 'char' ? 'characters' : 'words'}${dated ? `, ${ordWhen(dayOf(i)).toLowerCase()}` : ''}</span></p>`;
    }
  }
  app.innerHTML = `<h1 class="page-title">Upcoming</h1>
    <p class="lede">What you'll learn, in order. <span class="ord-hint-hover">Use <span class="ord-key">${ORD_ICO.up}</span> to learn one next, or
      <span class="ord-key">${ORD_ICO.skip}</span> to skip it, so you never learn it. Click one for more.</span><span class="ord-hint-touch">Tap one to learn it
      next, skip it, or open its page.</span></p>
    ${tabs}
    ${ordProgress(kind)}
    <p class="small muted">${off ? 'Your learning path is off, so this shows only what you added.'
      : tab === 'words' ? `Learning path: ${pathName}, ${dailyLine(cfg)}. ${split.words ? `Up to ${split.words} word${split.words === 1 ? '' : 's'} a day.` : 'No words a day: set how many in Settings.'}`
      : `Learning path: ${pathName}, ${dailyLine(cfg)}. Characters bring their new components, which count too.`}
      <a href="#/settings">Change</a>${tab === 'words' && !off ? '<br>Each word comes after you have learned all its characters.' : ''}</p>
    ${shown.length ? `<div class="ord-items${dated ? ' dated' : ''}">${html}</div>`
      : `<p class="empty">${off ? 'Nothing here yet. Turn on a learning path in Settings, or add some yourself.' : 'Nothing to come.'}</p>`}
    ${list.length > n ? `<p class="ord-more"><a class="btn quiet" href="#/queue/${tab}/${count + 1}">Show more</a></p>` : ''}
    ${skipped.length ? `<h2 class="sec-h">${inline.size ? 'Also skipped' : 'Skipped'} (${skipped.length})</h2>
      <p class="small muted">You won't learn these${inline.size ? ' (the ones above stay where they would have come)' : ''}. Use ${ORD_ICO.back.replace('<svg', '<svg class="ord-inline"')} to bring one back.</p>
      <div class="ord-items">${skipped.map(k => orderItem(k, kind)).join('')}</div>` : ''}`;
  app.querySelectorAll('.ord-item').forEach(orderWire);
}
