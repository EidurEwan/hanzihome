'use strict';
/* The HSK journey: what the level pill opens (the profile header's level, in the top bar or
 * the menu). First a quick menu: every level with a ring for how far through it you are; a
 * level there leads to its own list (#/hsk-N), and a button opens the full journey.
 *
 * The full journey is a dialog: the seven levels as stations on one line, each stretch as long
 * as the characters (or words) it holds, so HSK 7–9 takes about a third of the road. You are a
 * marker on it. A station picked shows that level up close; a pace (new a day, a what-if that
 * starts at your daily lessons and changes no setting) dates every station still ahead.
 *
 * Uses app.js and study.js: hskStanding, hskName, partKind, Store, Learn, need, optional, esc, num,
 * navWide, setNav. */
const Journey = (() => {
  const pill = document.getElementById('pf-level');
  if (!pill) return {};
  pill.setAttribute('aria-haspopup', 'dialog');
  pill.setAttribute('aria-expanded', 'false');
  let menu = null, dlg = null;
  const st = { measure: 'chars', picked: null, pace: null };   // pace: a what-if of new items a day (null: yours)
  const RING = 2 * Math.PI * 14;

  /* ---------------------------------------------------------------- the numbers */

  /* each level: {level, name, short, chars: {total, done}, words: {total, done}, sample} */
  function standing() {
    const chars = hskStanding();
    return chars.map(p => {
      const list = (HZ.hsk && HZ.hsk[String(p.level)]) || [];
      const left = new Set(p.left);
      return {
        level: p.level, name: hskName(p.level), short: p.level === 7 ? '7–9' : String(p.level),
        chars: { total: p.total, done: p.done, left: p.left },
        words: HZ.hsk ? { total: list.length, done: list.filter(w => Store.wstatus(w[0]) === 'learned').length } : null,
        sample: (HZ.hskChars[String(p.level)] || []).slice(0, 8).map(c => ({ c, known: !left.has(c) })),
      };
    });
  }
  const m = () => st.measure;
  const tot = l => l[m()].total, dn = l => Math.min(l[m()].done, l[m()].total);
  const firstOpen = (L, key = m()) => { const i = L.findIndex(l => l[key].done < l[key].total); return i < 0 ? L.length - 1 : i; };
  const allDone = L => L.every(l => dn(l) >= tot(l));

  /* The pace is the lessons' own number: new items a day, split into words and characters as
     Settings splits it (your own number of words kept as a share of the total, or the
     recommended share). Characters' slots also take their components, so the characters'
     dates are a little hopeful. */
  function ownTotal() {
    try { const t = Learn.dailySplit(Store.cfg()).total; return isFinite(t) && t > 0 ? t : null; } catch (e) { return null; }
  }
  const paceTotal = () => st.pace || ownTotal() || 15;
  function split(total) {
    let share = Learn.WORD_SHARE;
    try {
      const s = Learn.dailySplit(Store.cfg());
      if (!s.recommended && isFinite(s.total) && s.total > 0) share = s.words / s.total;
    } catch (e) { /* the recommended share */ }
    const words = Math.max(0, Math.min(total, Math.round(total * share)));
    return { total, words, chars: total - words };
  }
  // what a day brings of the kind on show
  const pace = () => split(paceTotal())[m() === 'words' ? 'words' : 'chars'];

  /* the day you would reach the end of level i at this pace */
  /* What the characters still to learn cost in lesson slots: each one, plus each component and
     sound it brings that you haven't learned yet (the first character to need one teaches it,
     so the next is cheaper), as the lessons add them with "Teach components and sounds first"
     on. Walked level by level, in each level's order. Each level's entry is the running total
     to its end. Without the data it needs, just the characters. */
  function charSlots(L) {
    const d = Store.load(), teach = Store.cfg().autoComps !== false;
    const have = new Set(Object.keys(d.items).filter(k => partKind(k) && (d.items[k].stage >= 1)));
    const named = c => HZ.cnames && HZ.cnames[c];
    const partsOf = c => {
      if (!teach) return [];
      const row = HZ.charorder && HZ.charorder[c], out = [];
      if (named(c)) out.push('c:' + c);
      else if (row) for (const x of row[3] || '') if (!Store.compKnown(x)) out.push('c:' + x);
      const pin = ((HZ.index || {})[c] || [])[2];
      if (pin && HZ.sounds) {
        const sd = Learn.soundOf(pin);
        if (HZ.sounds.initials[sd.initial] && HZ.sounds.finals[sd.final]) out.push('i:' + sd.initial, 'f:' + sd.final, 't:' + sd.tone);
      }
      return out;
    };
    let run = 0, parts = 0;
    const ends = L.map(l => {
      for (const c of l.chars.left || []) {
        run++;
        for (const p of partsOf(c)) if (!have.has(p)) { have.add(p); run++; parts++; }
      }
      return run;
    });
    return { ends, parts };
  }

  function etaDays(L, i) {
    let rem = 0;
    if (m() === 'chars' && L._slots) rem = L._slots.ends[i];
    else for (let j = 0; j <= i; j++) rem += tot(L[j]) - dn(L[j]);
    return pace() > 0 ? Math.ceil(rem / pace()) : Infinity;
  }
  function dateIn(days) {
    if (!isFinite(days)) return 'not at this split';
    const d = new Date(Date.now() + days * 864e5), o = { day: 'numeric', month: 'short' };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleDateString(undefined, o);
  }
  const unit = () => (m() === 'words' ? 'words' : 'characters');

  /* ---------------------------------------------------------------- the quick menu */

  function ring(l, cls) {
    const pct = l.chars.total ? l.chars.done / l.chars.total : 0;
    return `<svg class="jm-ring ${cls}" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14"/>
      <circle class="on" cx="18" cy="18" r="14" stroke-dasharray="${(RING * pct).toFixed(1)} ${RING.toFixed(1)}" transform="rotate(-90 18 18)"/>
      <text x="18" y="22" text-anchor="middle"${l.short.length > 1 ? ' class="long"' : ''}>${l.short}</text></svg>`;
  }

  function menuHtml(L) {
    const cur = firstOpen(L, 'chars');
    const known = L.reduce((a, l) => a + l.chars.done, 0), all = L.reduce((a, l) => a + l.chars.total, 0);
    const rows = L.map((l, i) => {
      const done = l.chars.done >= l.chars.total, here = i === cur && !done;
      const cls = done ? 'done' : here ? 'cur' : '';
      const status = done ? 'Done' : here ? 'You are here' : l.chars.done ? `${num(l.chars.done)} known` : 'Ahead';
      return `<li><a class="jm-row ${cls}" href="#/hsk-${l.level}"${here ? ' aria-current="step"' : ''}>${ring(l, cls)}
        <span class="jm-row-t"><b>${l.name}</b><span>${num(l.chars.done)} / ${num(l.chars.total)} characters</span></span>
        <span class="jm-row-s">${status}</span></a></li>`;
    }).join('');
    return `<div class="jm-caret" aria-hidden="true"></div>
      <div class="jm-menu-head"><h2 id="jm-menu-t">Your HSK levels</h2><span>${num(known)} / ${num(all)} characters</span></div>
      <ul class="jm-rows">${rows}</ul>
      <div class="jm-menu-foot"><button type="button" class="btn jm-open">Open the full journey</button></div>`;
  }

  function placeMenu() {
    const w = menu.offsetWidth, vw = document.documentElement.clientWidth;
    const r = pill.getBoundingClientRect(), bar = document.querySelector('.topbar');
    let top, left, caret = null;
    if (r.width && navWide.matches) {
      top = r.bottom + 10;
      left = Math.max(12, Math.min(r.right - w, vw - w - 12));
      caret = r.left + r.width / 2 - left;
    } else {
      top = (bar ? bar.getBoundingClientRect().bottom : 0) + 8;
      left = Math.max(12, (vw - w) / 2);
    }
    menu.style.top = top + 'px';
    menu.style.left = left + 'px';
    menu.classList.toggle('no-caret', caret == null);
    if (caret != null) menu.style.setProperty('--caret', Math.max(20, Math.min(w - 20, caret)) + 'px');
  }

  async function openMenu() {
    await need.hskChars();
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'jm-menu';
      menu.setAttribute('role', 'dialog');
      menu.setAttribute('aria-labelledby', 'jm-menu-t');
      menu.hidden = true;
      document.body.appendChild(menu);
      menu.addEventListener('click', e => {
        if (e.target.closest('.jm-open')) { closeMenu(); openMap(); }
        else if (e.target.closest('a')) closeMenu();
      });
      menu.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); pill.focus(); }
      });
    }
    menu.innerHTML = menuHtml(standing());
    menu.hidden = false;
    placeMenu();
    pill.setAttribute('aria-expanded', 'true');
    pill.classList.add('open');
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', closeMenu);
    (menu.querySelector('.jm-row.cur') || menu.querySelector('.jm-row')).focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    pill.setAttribute('aria-expanded', 'false');
    pill.classList.remove('open');
    document.removeEventListener('pointerdown', outside, true);
    window.removeEventListener('resize', closeMenu);
  }
  function outside(e) {
    if (!menu.contains(e.target) && !pill.contains(e.target)) closeMenu();
  }

  pill.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   // (a new tab: the list)
    e.preventDefault();
    e.stopPropagation();                // (the menu's own handler would close the drawer first)
    if (menu && !menu.hidden) { closeMenu(); return; }
    if (!navWide.matches) setNav(false);
    openMenu();
  });
  window.addEventListener('hashchange', () => { closeMenu(); if (dlg && dlg.open) closeMap(); });

  /* ---------------------------------------------------------------- the full journey */

  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  function mapHtml(L) {
    const stations = L.map((l, i) => `<div class="jm-st ${i % 2 ? 'up' : 'down'}" data-i="${i}">
        <span class="jm-st-l"><b>${l.name}</b><span class="jm-st-c"></span></span>
        <button type="button" class="jm-dot" data-pick="${i}"></button></div>`).join('');
    const words = !!L[0].words;
    return `<div class="jm-top">
        <div class="jm-title"><h2 id="jm-map-t">Your HSK journey</h2>
          <p>Each stretch is as long as what it holds. Pick a station, change your pace, and watch the dates move.</p></div>
        <div class="jm-seg" role="group" aria-label="Measure the road by">
          <button type="button" data-measure="chars">Characters</button>
          <button type="button" data-measure="words"${words ? '' : ' disabled title="The word lists could not be loaded"'}>Words</button></div>
        <button type="button" class="jm-icon" data-a="close" aria-label="Close">${ICON.close}</button>
      </div>
      <div class="jm-line-wrap"><div class="jm-line">
        <i class="jm-track"></i><i class="jm-fill"></i><i class="jm-start"></i>
        ${stations}
        <span class="jm-you" aria-hidden="true">You</span>
      </div></div>
      <div class="jm-cards">
        <section class="jm-pick" aria-live="polite">
          <div class="jm-pick-head"><div class="jm-pick-name"></div>
            <button type="button" class="jm-icon raised" data-a="prev" aria-label="Previous level">${ICON.back}</button>
            <button type="button" class="jm-icon raised" data-a="next" aria-label="Next level">${ICON.next}</button></div>
          <div class="jm-pick-body"></div>
        </section>
        <section class="jm-pace" aria-labelledby="jm-pace-t">
          <h3 id="jm-pace-t">Your pace</h3>
          <div class="jm-paces" role="group" aria-label="New a day"></div>
          <div class="jm-pace-body" aria-live="polite"></div>
        </section>
      </div>`;
  }

  function paceButtons() {
    const own = ownTotal(), set = new Set([5, 10, 15, 20, 30]);
    if (own) set.add(own);
    dlg.querySelector('.jm-paces').innerHTML = [...set].sort((a, b) => a - b).map(n =>
      `<button type="button" data-pace="${n}"><b>${n}</b><span>${n === own ? "yours" : "items a day"}</span></button>`).join('');
  }

  function update() {
    const L = dlg._L, cur = firstOpen(L), done = allDone(L), p = pace(), sp = split(paceTotal());
    const grand = L.reduce((a, l) => a + tot(l), 0) || 1;
    let acc = 0, you = 0;
    L.forEach((l, i) => { if (i < cur || done) you += tot(l); else if (i === cur) you += dn(l); });
    const youPct = you / grand * 100;
    dlg.querySelector('.jm-fill').style.width = youPct + '%';
    const youEl = dlg.querySelector('.jm-you');
    youEl.style.left = youPct + '%';
    L.forEach((l, i) => {
      acc += tot(l);
      const el = dlg.querySelector(`.jm-st[data-i="${i}"]`), complete = dn(l) >= tot(l), here = i === cur && !complete;
      el.style.left = (acc / grand * 100) + '%';
      el.className = `jm-st ${i % 2 ? 'up' : 'down'}${complete ? ' done' : here ? ' cur' : ''}${i === st.picked ? ' sel' : ''}`;
      const when = complete ? 'Done' : dateIn(etaDays(L, i));
      el.querySelector('.jm-st-c').textContent = when;
      const b = el.querySelector('.jm-dot');
      b.setAttribute('aria-pressed', String(i === st.picked));
      b.setAttribute('aria-label', `${l.name}: ${num(dn(l))} of ${num(tot(l))} ${unit()}${complete ? ', done' : `, finished by ${when} at this pace`}`);
    });
    // (where the line is wider than the dialog: the station picked in the middle of it)
    const wrap = dlg.querySelector('.jm-line-wrap'), road = dlg.querySelector('.jm-line');
    if (wrap.scrollWidth > wrap.clientWidth) {
      let at = 0;
      for (let i = 0; i <= st.picked; i++) at += tot(L[i]);
      wrap.scrollLeft = road.offsetLeft + road.offsetWidth * at / grand - wrap.clientWidth / 2;
    }
    dlg.querySelectorAll('[data-measure]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.measure === m())));
    dlg.querySelectorAll('[data-pace]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.pace === sp.total)));
    dlg.querySelector('[data-a="prev"]').disabled = st.picked === 0;
    dlg.querySelector('[data-a="next"]').disabled = st.picked === L.length - 1;

    // the station picked
    const s = L[st.picked], sDone = dn(s) >= tot(s), sHere = st.picked === cur && !sDone;
    let kicker = 'Ahead', kcls = '', line;
    if (sDone) {
      kicker = 'Done'; kcls = 'done';
      const wLeft = s.words && s.words.total - s.words.done;
      line = m() === 'words' ? 'Every word on this stretch is yours.'
        : wLeft > 0 ? `Every character is yours. ${num(wLeft)} of its words are still new.` : 'Every character here is yours.';
    } else if (sHere) {
      kicker = 'You are here'; kcls = 'cur';
      line = `${num(tot(s) - dn(s))} ${unit()} to go. At ${p} ${m() === 'chars' ? 'character slots' : 'words'} a day you finish it on ${dateIn(etaDays(L, st.picked))}.`;
    } else {
      line = `At ${p} ${m() === 'chars' ? 'character slots' : 'words'} a day you reach the end of ${s.name} on ${dateIn(etaDays(L, st.picked))}`
        + (dn(s) ? `, and you already know ${num(dn(s))} of its ${unit()}.` : '.');
    }
    const bar = (label, v, cls) => v ? `<div class="jm-bar"><span>${label}</span><span><b>${num(v.done)}</b> / ${num(v.total)}</span>
        <i class="${cls}"><i style="width:${v.total ? Math.round(v.done / v.total * 100) : 0}%"></i></i></div>` : '';
    dlg.querySelector('.jm-pick-name').innerHTML = `<span class="jm-kick ${kcls}">${kicker}</span><b>${s.name}</b>`;
    dlg.querySelector('.jm-pick-body').innerHTML = `<div class="jm-pick-main">
        <div class="jm-bars">${bar('Characters', s.chars, sDone && m() === 'chars' ? 'done' : '')}${bar('Words', s.words, 'words')}</div>
        <p>${line}</p></div>
      <div class="jm-pick-side"><span class="small muted">Its first characters</span>
        <div class="jm-tiles">${s.sample.map(t => `<a class="jm-tile han${t.known ? ' known' : ''}" href="#/character/${encodeURIComponent(t.c)}" title="${t.known ? 'Known' : 'New'}">${esc(t.c)}</a>`).join('')}</div>
        ${sHere ? `<a class="btn" href="#/study">Study now</a><a class="jm-link" href="#/hsk-${s.level}">Open the ${s.name} list</a>`
          : `<a class="btn" href="#/hsk-${s.level}">Open the ${s.name} list</a>`}</div>`;

    // the pace's forecast
    const left = L.reduce((a, l) => a + tot(l) - dn(l), 0);
    const slots = m() === 'chars' && L._slots ? L._slots.ends[L.length - 1] : left;
    const days = p > 0 ? Math.ceil(slots / p) : Infinity;
    const n = (x, one) => `${num(x)} ${one}${x === 1 ? '' : 's'}`;
    const extra = m() === 'chars' && L._slots && L._slots.parts
      ? ` plus about ${num(L._slots.parts)} components and sounds they need first` : '';
    dlg.querySelector('.jm-pace-body').innerHTML = done
      ? `<p>You have learned every ${m() === 'words' ? 'word' : 'character'} on the road.</p>`
      : `<p class="small muted">${sp.total} new items a day: ${n(sp.words, 'word')}, and ${n(sp.chars, 'slot')} for characters and
          what they need first. At that, if you keep it up:</p>
        <dl><div><dt>${cur < L.length - 1 ? `Reach ${L[cur + 1].name}` : `Finish ${L[cur].name}`}</dt><dd>${dateIn(etaDays(L, cur))}</dd></div>
          <div><dt>The whole road</dt><dd>${dateIn(etaDays(L, L.length - 1))}</dd></div></dl>
        <p class="jm-note">${num(left)} ${unit()} left${extra}${isFinite(days) ? ` · ${n(days, 'day')}` : ''}.
          ${st.pace
            ? `A what-if: your lessons stay at ${ownTotal() || 'their'} a day until you change them in <a href="#/settings">Settings</a>.`
            : `Change your daily lessons in <a href="#/settings">Settings</a>.`}</p>`;
  }

  /* The dialog keeps one size: switching between characters and words, or the pace, changes
     how long the lines are, so it is drawn both ways once, and held at the taller. */
  function holdSize() {
    const was = { measure: st.measure, pace: st.pace, picked: st.picked }, kinds = dlg._L[0].words ? ['chars', 'words'] : ['chars'];
    const own = ownTotal(), whatIf = own === 30 ? 5 : 30;      // (a what-if adds a line)
    let tall = 0;
    for (const k of kinds) for (const pc of [null, whatIf]) {
      st.measure = k; st.pace = pc; update(); tall = Math.max(tall, dlg.offsetHeight);
    }
    Object.assign(st, was);
    update();
    dlg.style.minHeight = tall + 'px';
  }
  // (and grows, never shrinks, if a later line is longer still)
  const keepTall = () => { if (dlg && dlg.open && dlg.offsetHeight > parseFloat(dlg.style.minHeight || 0)) dlg.style.minHeight = dlg.offsetHeight + 'px'; };
  window.addEventListener('resize', () => { if (dlg && dlg.open) { dlg.style.minHeight = ''; holdSize(); } });

  /* closing fades it out first (Esc too); with reduced motion, at once */
  function closeMap() {
    if (!dlg || !dlg.open || dlg.classList.contains('closing')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dlg.close(); return; }
    dlg.classList.add('closing');
    let done = false;
    const end = () => { if (done) return; done = true; dlg.classList.remove('closing'); dlg.close(); };
    const onEnd = e => { if (e.target === dlg) { dlg.removeEventListener('animationend', onEnd); end(); } };
    dlg.addEventListener('animationend', onEnd);
    setTimeout(end, 250);                          // (in case the animation never runs)
  }

  async function openMap(level) {
    await Promise.all([need.hskChars(), optional(need.hsk()), optional(need.charorder()), optional(need.cnames()), optional(need.sounds())]);
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'jm-map';
      dlg.setAttribute('aria-labelledby', 'jm-map-t');
      document.body.appendChild(dlg);
      dlg.addEventListener('cancel', e => { e.preventDefault(); closeMap(); });   // (Esc)
      // (back to the pill, unless the menu took the focus: the button that opened this is hidden)
      dlg.addEventListener('close', () => setTimeout(() => {
        if (document.activeElement === document.body || !document.activeElement) pill.focus({ preventScroll: true });
      }));
      dlg.addEventListener('click', e => {
        if (e.target === dlg) { closeMap(); return; }          // (the backdrop)
        const t = e.target.closest('button, a');
        if (!t) return;
        if (t.tagName === 'A') { closeMap(); return; }
        const L = dlg._L;
        if (t.dataset.pick) st.picked = +t.dataset.pick;
        else if (t.dataset.measure) { st.measure = t.dataset.measure; paceButtons(); }
        else if (t.dataset.pace) st.pace = +t.dataset.pace === ownTotal() ? null : +t.dataset.pace;
        else if (t.dataset.a === 'prev') st.picked = Math.max(0, st.picked - 1);
        else if (t.dataset.a === 'next') st.picked = Math.min(L.length - 1, st.picked + 1);
        else if (t.dataset.a === 'close') { closeMap(); return; }
        else return;
        update();
        keepTall();
      });
    }
    const L = standing();
    if (!L.length) return;
    if (!L[0].words && st.measure === 'words') st.measure = 'chars';
    L._slots = charSlots(L);
    dlg._L = L;
    st.picked = level != null ? L.findIndex(l => l.level === level) : firstOpen(L, 'chars');
    if (st.picked < 0) st.picked = 0;
    dlg.innerHTML = mapHtml(L);
    paceButtons();
    dlg.classList.add('still');                 // (no sliding in from nowhere on the first paint)
    dlg.style.minHeight = '';
    update();
    dlg.showModal();
    holdSize();
    requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.remove('still')));
    dlg.querySelector(`.jm-st[data-i="${st.picked}"] .jm-dot`).focus({ preventScroll: true });
  }

  return { openMenu, closeMenu, openMap };
})();
