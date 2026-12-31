/* motion.js — the app's movement, kept in one place.
 *
 * Most of it is CSS (style.css, "Motion"): bars and rings fill, popups grow out of where
 * they point, what you press goes down quickly and comes back softly.
 * This file does what CSS can't on its own: dissolves one page into the next without a
 * blink, tells the CSS when a page is new (not just redrawn), counts numbers up as a page
 * comes in, replays a one-off animation on an element, and throws confetti when a session
 * is done.
 *
 * Everything stands still with the system's "reduce motion" setting. Needs nothing
 * else; app.js calls Motion.enter() from render(). */

'use strict';

const Motion = (() => {
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = () => document.getElementById('app');
  let lastPath = null, timer = 0, observer = null, dissolving = false;

  /* Going to another page. The old one stays on screen until the new one is drawn (at most
     HOLD ms: past that, a page still loading its data shows that it is), and the new one then
     comes up over it (::view-transition in the CSS), so there is never a blank moment. Where
     browsers can't, or the drawer is closing over the change, the new page just rises in.
     update() draws the page, and may return a promise for when it has. */
  const HOLD = 180;
  function page(update, quiet) {
    // (a dissolve would freeze the drawer part way out, so with the drawer going the page just rises)
    const drawer = document.getElementById('sidebar');
    const drawerMoving = drawer && (drawer.classList.contains('open') || drawer.getAnimations().length > 0);
    const canDissolve = document.startViewTransition && !reduced() && !document.hidden && !drawerMoving;
    if (!canDissolve) return update();
    dissolving = true;
    document.documentElement.classList.toggle('m-quiet', !!quiet);
    const vt = document.startViewTransition(() => {
      // (a page that fails still reaches the app's error page, not just this transition)
      const drawn = Promise.resolve().then(update).catch(e => { Promise.reject(e); });
      return Promise.race([drawn, new Promise(ok => setTimeout(ok, HOLD))]).then(() => { dissolving = false; });
    });
    // (a transition skipped by the next click, or a hidden tab, isn't a failure)
    for (const p of [vt.ready, vt.finished, vt.updateCallbackDone]) p.catch(() => {});
    vt.finished.finally(() => document.documentElement.classList.remove('m-quiet')).catch(() => {});
  }

  /* a new page (not a redraw of this one): what it measures fills (#app.entering, in the
     CSS) and its numbers count up, for those drawn in the next moment too (pages that fill
     in as their data loads); if it isn't dissolving in, it rises in */
  function enter(path) {
    if (path === lastPath) return;
    const first = lastPath === null;
    lastPath = path;
    const app = root();
    if (!app || reduced()) return;
    app.classList.remove('entering', 'rising');
    void app.offsetWidth;                          // (restarts the animations)
    app.classList.add('entering');
    if (first || !dissolving) app.classList.add('rising');
    clearTimeout(timer);
    timer = setTimeout(() => app.classList.remove('entering', 'rising'), 1000);
    watch(app);
    requestAnimationFrame(() => { later(app); countUp(app); });
  }

  /* the cards below the fold wait, and rise in (their numbers counting, their bars
     filling) as they are scrolled to */
  const CARDS = '.dash > div > *, .home > :not(.home-grid), .home-grid > *';
  let io = null;
  function later(app) {
    if (!window.IntersectionObserver) return;
    // (a quarter of the card in view, or most of the screen for a tall one: it comes in
    // as a whole, not as an edge peeking above the fold)
    io = io || new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting || (e.intersectionRatio < .25 && e.intersectionRect.height < innerHeight * .4)) continue;
        io.unobserve(e.target);
        e.target.classList.remove('m-later');
        e.target.classList.add('m-in');
        countUp(e.target);
        setTimeout(() => e.target.classList.remove('m-in'), 1200);
      }
    }, { threshold: [0, .1, .25, .5], rootMargin: '0px 0px -30px 0px' });
    const fold = innerHeight - 20;
    for (const el of app.querySelectorAll(CARDS)) {
      if (el.dataset.seen) continue;
      el.dataset.seen = '1';
      // (a box of cards waits by its cards, not as a whole: one at a time, each one whole)
      if (el.querySelector(CARDS)) continue;
      if (el.getBoundingClientRect().top > fold) { el.classList.add('m-later'); io.observe(el); }
    }
  }

  function watch(app) {
    if (observer || !window.MutationObserver) return;
    let queued = false;
    observer = new MutationObserver(() => {
      if (queued || !app.classList.contains('entering')) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; later(app); countUp(app); });
    });
    observer.observe(app, { childList: true, subtree: true });
  }

  /* numbers count up from nothing: the big ones, on tiles and stat cards */
  const COUNTED = ['.st-tiles b', '.lx-stages b', '.quad b', '.streak .big b',
    '.rs-stats b', '.rs-ring b'].join(', ');
  function countUp(within) {
    if (reduced()) return;
    for (const el of within.querySelectorAll(COUNTED)) {
      if (el.dataset.counted || el.children.length || el.closest('.m-later')) continue;
      el.dataset.counted = '1';
      const m = /^([\d,]+)(%?)$/.exec(el.textContent.trim());
      if (!m) continue;
      const end = +m[1].replace(/,/g, ''), commas = m[1].includes(',');
      if (end < 2) continue;
      const fmt = v => (commas ? v.toLocaleString('en-US') : String(v)) + m[2];
      const start = performance.now(), ms = Math.min(600, 280 + end * 2);
      const tick = t => {
        if (!el.isConnected) return;
        const f = Math.min(1, (t - start) / ms), e = 1 - (1 - f) ** 3;   // ease out
        el.textContent = fmt(Math.round(end * e));
        if (f < 1) requestAnimationFrame(tick);
      };
      el.textContent = fmt(0);
      requestAnimationFrame(tick);
    }
  }

  /* replay a one-off animation (a class in the CSS) on an element, or on its
     children (m-stagger), taking the class off again once it has played */
  function play(el, cls, ms = 1400) {
    if (!el || reduced()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el._motion);
    el._motion = setTimeout(() => el.classList.remove(cls), ms);
  }

  /* confetti, from the top of the screen (or from an element), for a session done */
  const COLORS = ['#fde24d', '#f44285', '#42f4b0', '#4286f4', '#7c5ce0', '#ff9f43'];
  function confetti(from) {
    if (reduced()) return;
    const c = document.createElement('canvas');
    c.className = 'm-confetti';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
    const ctx = c.getContext('2d');
    const r = from ? from.getBoundingClientRect() : null;
    const ox = (r ? r.left + r.width / 2 : innerWidth / 2) * dpr, oy = (r ? r.top + r.height / 3 : innerHeight * 0.3) * dpr;
    const N = innerWidth < 600 ? 90 : 150;
    const bits = Array.from({ length: N }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9, v = (6 + Math.random() * 9) * dpr;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2 * dpr, w: (6 + Math.random() * 6) * dpr,
        h: (8 + Math.random() * 8) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        color: COLORS[Math.floor(Math.random() * COLORS.length)], round: Math.random() < 0.3 };
    });
    const t0 = performance.now(), LIFE = 2200;
    const frame = t => {
      const age = t - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, age - LIFE * 0.6) / (LIFE * 0.4));
      for (const b of bits) {
        b.vy += 0.32 * dpr; b.vx *= 0.985; b.vy *= 0.985;
        b.x += b.vx; b.y += b.vy; b.rot += b.vr;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.scale(1, Math.cos(b.rot * 2));          // (a flutter, as it turns)
        ctx.fillStyle = b.color;
        if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.w / 2, 0, 7); ctx.fill(); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (age < LIFE) requestAnimationFrame(frame); else c.remove();
    };
    requestAnimationFrame(frame);
  }

  /* Practice's picture cards lean towards the mouse (style.css, .m-tilt). Each frame these go a little
     closer to where they are heading, so the CSS needs no transition on them:
       --tx, --ty  where the mouse is on the card, -1 to 1 across and down; level (0) once it leaves
       --gx        the glint, on the same scale: in from the side nearest the mouse, out by it too
       --up        0 to 1, how far the card has lifted (its shadow)
     Not for touch, which has no hover. */
  const LEAN = '.pr-card', OFF = 2.1, tilts = new Map();   // (OFF: clear of the card)
  let over = null, tilting = 0, last = 0, mouse = null, scrolled = 0;
  const side = v => v < 0 ? -OFF : OFF;
  function lean(target) {
    const el = mouse && target && target.closest && !reduced() ? target.closest(LEAN) : null;
    if (over && over !== el) {
      const t = tilts.get(over);
      if (t) Object.assign(t, { gx: side(t.tx), tx: 0, ty: 0, up: 0 });
    }
    over = el;
    if (el) {
      const r = el.getBoundingClientRect(), at = (v, from, size) => Math.max(-1, Math.min(1, (v - from) / size * 2 - 1));
      const tx = at(mouse.x, r.left, r.width), ty = at(mouse.y, r.top, r.height);
      const t = tilts.get(el) || { now: { tx: 0, ty: 0, gx: side(tx), up: 0 } };
      tilts.set(el, Object.assign(t, { tx, ty, gx: tx, up: 1 }));
    }
    if (tilts.size && !tilting) { last = performance.now(); tilting = requestAnimationFrame(settle); }
  }
  function settle(time) {
    const k = 1 - Math.exp(-Math.max(0, Math.min(50, time - last)) / 90);   // (the same speed on any screen)
    last = time;
    let moving = false;
    for (const [el, t] of tilts) {
      let off = 0;
      for (const v in t.now) { t.now[v] += (t[v] - t.now[v]) * k; off = Math.max(off, Math.abs(t[v] - t.now[v])); }
      const still = off < .004;
      if (!el.isConnected || (still && el !== over)) {
        el.classList.remove('m-tilt');
        for (const v in t.now) el.style.removeProperty('--' + v);
        tilts.delete(el);
        continue;
      }
      for (const v in t.now) el.style.setProperty('--' + v, t.now[v].toFixed(3));
      el.classList.add('m-tilt');
      if (!still) moving = true;
    }
    tilting = moving ? requestAnimationFrame(settle) : 0;
  }
  document.addEventListener('pointermove', e => {
    mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
    lean(e.target);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse = null; lean(null); });
  // (scrolling moves the cards under a mouse that stays put, which sends no pointermove)
  addEventListener('scroll', () => {
    if (!mouse || scrolled || !(over || document.querySelector(LEAN))) return;
    scrolled = requestAnimationFrame(() => { scrolled = 0; if (mouse) lean(document.elementFromPoint(mouse.x, mouse.y)); });
  }, { passive: true, capture: true });

  return { page, enter, countUp, play, confetti, reduced };
})();

/* How much larger the page is drawn than its CSS pixels (style.css, "Big screens": 1 on
   most screens). Rects from getBoundingClientRect are in screen pixels; a length set on an
   element inside the page (left, a translate, scrollTop) is in the page's own, so a distance
   measured on screen is divided by this before it is used there. Measured, not read from
   the CSS, so it is right in a browser that draws `zoom` some other way, or not at all. */
function uiZoom() {
  const a = document.getElementById('app');
  const z = a && a.offsetWidth ? a.getBoundingClientRect().width / a.offsetWidth : 1;
  return Math.abs(z - 1) < 0.01 ? 1 : z;
}
/* an element's rect, in the page's own pixels */
function localRect(el) {
  const r = el.getBoundingClientRect(), z = uiZoom();
  return { left: r.left / z, top: r.top / z, right: r.right / z, bottom: r.bottom / z, width: r.width / z, height: r.height / z };
}

/* phones only show :active on a press if something is listening for touches */
document.addEventListener('touchstart', () => {}, { passive: true });
