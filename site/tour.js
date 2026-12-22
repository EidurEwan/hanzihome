/* tour.js — the tutorials: a few slides each, in a dialog.
 *
 * intro: how learning Mandarin works and how HanziHome teaches it, in four slides, then
 * a walk-through of the app itself (spotlight: each place ringed in turn). It opens by
 * itself once, on a newcomer's first visit (nothing in their lessons, nothing
 * marked); someone who already has progress here never gets it unasked, but Settings
 * offers it again. Whether it has been seen is kept on this device only (localStorage).
 * Its last slide asks a newcomer to choose a learning path, so the tutorial ends with
 * lessons ready.
 * pictures: how the picture names in the mnemonics work (a component's name; a sound's
 * figure, place and spot). It opens by itself before the very first lesson (picturesFirst).
 * sync: setting up sync with a Google Sheet, step by step.
 * api: getting a free Google AI Studio key for the translator, and adding it.
 *
 * The sync and translator cards have a
 * "show me how" for theirs (any element with data-guide="sync" or "api"). Needs
 * Store and Motion. */

'use strict';

const TOUR_KEY = 'hanzihome.tour';

const TOUR_INTRO = [
  {
    art: '<div class="tu-tiles"><b>汉</b><b>字</b></div>',
    title: 'Welcome to HanziHome',
    body: `<p>Learn to read Chinese characters, a few a day, with lessons, reviews, a reader and a translator, all in
      your browser.</p>
      <p>Three slides on how learning works here, then a quick look around the app.</p>`,
  },
  {
    art: `<div class="tu-tiles"><b>好</b><em>=</em><b class="comp">女</b><em>+</em><b class="comp">子</b></div>
      <div class="tu-tiles tu-tones"><b class="sound"><span>妈</span>mā</b><b class="sound"><span>麻</span>má</b>
      <b class="sound"><span>马</span>mǎ</b><b class="sound"><span>骂</span>mà</b></div>`,
    title: 'Parts and tones',
    body: `<p>Most characters are a few <b>components</b> put together: 好 <i>good</i> is 女 <i>woman</i> + 子
      <i>child</i>. Learn the parts first, and new characters stop being random strokes.</p>
      <p>Every syllable has a <b>tone</b>, and the tone changes the word: mā is <i>mother</i>, mǎ is <i>horse</i>. You
      type pinyin with tone numbers: ma3.</p>`,
  },
  {
    art: `<div class="tu-bars">${[[1, 'Today'], [0.55, 'Tomorrow'], [0.3, 'In 3 days'], [0.15, 'In a week'], [0.07, 'In a month']]
      .map(([w, d]) => `<div><span>${d}</span><i style="width:${w * 100}%"></i></div>`).join('')}</div>`,
    title: 'Lessons, then reviews',
    body: `<p><b>Lessons</b> teach a few new items at a time. Each one then comes back in <b>reviews</b>, just before
      you would forget it: soon at first, then weeks apart as you remember.</p>
      <p><b>20–30 minutes every day</b> beats hours at the weekend. Do your reviews first, then lessons.</p>`,
  },
  {
    art: '<div class="tu-tiles"><b class="word">加油</b></div>',
    title: 'Ready?',
    body: `<p>Your first lessons are waiting: a handful of sounds, components and characters. First, a quick look at
      where everything is. 加油 <i>jiāyóu</i>: you can do it!</p>`,
    // (for someone with no learning path and nothing queued: the slide below, in its place)
    choose: {
      title: 'Choose your path',
      body: `<p>Each day HanziHome fills your lessons with the next characters to learn, their components and sounds
        first. Which order would you like? You can change it at any time in Settings.</p>`,
    },
    last: true,
  },
];

/* how the picture names work: before the first lesson, whose first page is a list of them */
const TOUR_PICTURES = [
  {
    art: '<div class="tu-tiles"><b class="comp">一</b><em>=</em><b class="word">plank</b></div>',
    title: 'Every part has a picture',
    body: `<p>You remember a character through a little story about its parts. So each <b>component</b> gets a
      picture name: 一 is a <i>plank</i>, 氵 is <i>water drops</i>, 女 is a <i>woman</i>.</p>
      <p>Your first lessons teach these names, a few at a time, before the characters that use them.</p>`,
  },
  {
    art: `<div class="tu-tiles tu-path"><b class="sound">b-</b><em>+</em><b class="sound">-an</b><em>+</em><b class="sound">4</b></div>`,
    title: 'Sounds have pictures too',
    body: `<p>A syllable has a beginning, an ending and a tone, and each is a picture:</p>
      <ul class="tu-list"><li>the beginning is a <b>figure</b>: b- is Batman, y- is Yoshi</li>
        <li>the ending is a <b>place</b>: -an is the Mansion, -i is the Beach</li>
        <li>the tone is <b>where at that place</b>: 1 in Front, 2 Inside, 3 the Basement, 4 the Bathroom, and the
          neutral tone on the Roof</li></ul>`,
  },
  {
    art: '<div class="tu-tiles"><b>半</b><em>=</em><b class="sound">bàn</b></div>',
    title: 'One scene holds it all',
    body: `<p>半 <i>bàn</i>, half: <b>Batman</b> (b-) is in the <b>Bathroom</b> (tone 4) of the <b>Mansion</b> (-an), doing
      something with the character's parts. Picture the scene and the meaning, the sound and the tone come back together.</p>
      <p>There are only a few dozen sounds, and each is learned once. They are quick, and don't count towards your
      daily lesson limit, which is why your first days have more lessons than later ones.</p>`,
    last: true,
  },
];

const SYNC_SCRIPT = 'https://raw.githubusercontent.com/EidurEwan/hanzihome/main/sync/Code.gs';
const SYNC_SCRIPT_PAGE = 'https://github.com/EidurEwan/hanzihome/blob/main/sync/Code.gs';

/* little pictures of the screens the steps happen on */
const mock = (title, body) => `<div class="tu-win"><div class="tu-bar"><i></i><i></i><i></i><span>${title}</span></div>${body}</div>`;

const TOUR_SYNC = [
  {
    art: `<div class="tu-devices"><span class="tu-dev phone">字</span><span class="tu-link"></span>
      <span class="tu-dev sheet"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="tu-link"></span>
      <span class="tu-dev laptop">字</span></div>`,
    title: 'Sync your progress',
    body: `<p>Sync keeps your lessons, reviews, marked characters, lists and notes the same on every device: your phone,
      laptop and the desktop app.</p>
      <p>It is free and private: your progress is saved in a <b>Google Sheet you own</b>, through a small script in your
      own Google account. Setting it up takes about 5 minutes, once. After that each device only needs a link.</p>`,
  },
  {
    art: mock('sheets.new', `<div class="tu-menu"><b>Extensions</b><span class="on">Apps Script</span><span>Add-ons</span></div>
      <div class="tu-grid">${'<i></i>'.repeat(12)}</div>`),
    title: '1. Make a Google Sheet',
    body: `<p>Open a new, empty Google Sheet (sign in to Google if it asks) and name it, for example
      <i>HanziHome</i>.</p>
      <p>Then, in the Sheet's menu, choose <b>Extensions → Apps Script</b>. A script editor opens in a new tab.</p>
      <p><a class="btn" href="https://sheets.new" target="_blank" rel="noopener">Open a new Sheet</a></p>`,
  },
  {
    art: mock('Apps Script · Code.gs', `<div class="tu-code"><span class="k">/** HanziHome sync */</span><span>function doGet(e) {</span>
      <span>&nbsp;&nbsp;…</span><span>}</span></div>`),
    title: '2. Paste in the script',
    body: `<p>Copy HanziHome's sync script, then in the editor select everything in <b>Code.gs</b>, delete it, and
      paste the script in its place. Save with <b>Ctrl+S</b> (<b>⌘S</b> on a Mac) or the disk icon.</p>
      <p class="row"><button class="btn" data-tour-act="copy-script">Copy the script</button>
        <a class="small" href="${SYNC_SCRIPT_PAGE}" target="_blank" rel="noopener">or open it on GitHub</a></p>
      <p class="small tour-note" id="tour-copied" aria-live="polite"></p>`,
  },
  {
    art: mock('Deploy → New deployment', `<div class="tu-form"><span>Type <b>Web app ⚙</b></span>
      <span>Execute as <b>Me</b></span><span>Who has access <b>Anyone</b></span><em>Deploy</em></div>`),
    title: '3. Deploy it as a web app',
    body: `<p>Click the blue <b>Deploy</b> button, top right, then <b>New deployment</b>. Click the gear ⚙ next to
      "Select type" and choose <b>Web app</b>. Set:</p>
      <ul><li><b>Execute as:</b> Me</li><li><b>Who has access:</b> Anyone</li></ul>
      <p>Then click <b>Deploy</b>. "Anyone" lets your devices reach it without signing in; the script can only open
      this one Sheet.</p>`,
  },
  {
    art: mock('Google', `<div class="tu-form"><span>Google hasn't verified this app</span>
      <span class="tu-sub">Advanced ›</span><span class="tu-sub">Go to HanziHome (unsafe)</span><em>Allow</em></div>`),
    title: '4. Allow it',
    body: `<p>Google asks you to <b>Authorize access</b>. Choose your account. Because the script is yours and not
      published, Google warns that it "hasn't verified this app": click <b>Advanced</b>, then <b>Go to … (unsafe)</b>,
      then <b>Allow</b>.</p>
      <p>That lets the script read and write the Sheet it is attached to, and nothing else.</p>`,
  },
  {
    art: mock('New deployment', `<div class="tu-form"><span>Web app</span>
      <span class="tu-url">https://script.google.com/macros/s/AKfy…/exec</span><em>Copy</em></div>`),
    title: '5. Copy the link and connect',
    body: `<p>Google shows the <b>Web app URL</b>, ending in <code>/exec</code>. Copy it, paste it into
      <b>Settings → Sync with Google Sheets</b>, and click <b>Connect</b>.</p>
      <p>On each of your other devices, paste the same link there. Keep the link private: anyone who has it can change
      your progress. Once connected, you can lock it with a passphrase.</p>`,
    last: 'sync',
  },
];

const TOUR_API = [
  {
    art: `<div class="tu-tiles"><b class="word">你好</b><em>→</em><b class="sound tu-en">Hello</b></div>`,
    title: 'Translate with Gemini',
    body: `<p>With a free key from <b>Google AI Studio</b>, the translator uses Google's Gemini: it translates whole
      sentences either way, turns pinyin into characters and explains the grammar.</p>
      <p>Without one it still works offline, word by word. Getting a key takes about 2 minutes and needs a Google
      account.</p>`,
  },
  {
    art: mock('aistudio.google.com', `<div class="tu-form"><span>Sign in with Google</span>
      <span class="tu-sub">Accept the terms (first time only)</span><em>Continue</em></div>`),
    title: '1. Open Google AI Studio',
    body: `<p>Open Google AI Studio's API keys page and sign in with your Google account. The first time, it asks you to
      accept its terms.</p>
      <p><a class="btn" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">Open AI Studio</a></p>`,
  },
  {
    art: mock('API keys', `<div class="tu-form"><em>Create API key</em>
      <span class="tu-url">AQ.Ab8R••••••••••••••••</span><span class="tu-sub">Copy</span></div>`),
    title: '2. Create a key',
    body: `<p>Click <b>Create API key</b>. If it asks for a project, the one it suggests is fine. Then <b>copy</b> the
      key: a long code starting with <code>AQ.</code> or <code>AIza</code>.</p>
      <p>The free tier needs no card: it allows a number of translations a minute and a day.</p>`,
  },
  {
    art: mock('HanziHome · Settings', `<div class="tu-form"><span>Translator</span>
      <span class="tu-url">AQ.Ab8R••••••••</span><em>Save</em></div>`),
    title: '3. Paste it into HanziHome',
    body: `<p>Paste the key into <b>Settings → Translator</b> and click <b>Save</b>. It is kept in this browser only,
      so add it on each device you translate on.</p>
      <p><b>Keep it to yourself.</b> Don't post it or put it in public code: Google switches off keys it finds published.
      On the free tier Google may use what you translate to improve its products.</p>`,
    last: 'api',
  },
];

const TOURS = { intro: TOUR_INTRO, sync: TOUR_SYNC, api: TOUR_API, pictures: TOUR_PICTURES };
// the last slide's button: what it says, and where it goes (nowhere: the page under the guide)
const TOUR_END = {
  intro: ['Show me around', '#/study', null],            // (then the walk-through: spotlight)
  pictures: ['Got it', null, null],
  sync: ['Open sync settings', '#/settings', 'sync-card'],
  api: ['Add my key', '#/settings', 'translate-card'],
};

async function copySyncScript(btn) {
  const note = document.getElementById('tour-copied');
  btn.disabled = true;
  try {
    const res = await fetch(SYNC_SCRIPT, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    await navigator.clipboard.writeText(await res.text());
    if (note) note.textContent = 'Copied. Now paste it into Code.gs.';
  } catch (e) {
    if (note) note.innerHTML = `Couldn't copy it here. <a href="${SYNC_SCRIPT_PAGE}" target="_blank" rel="noopener">Open it on GitHub</a>
      and copy it from there (the copy icon above the code).`;
  } finally { btn.disabled = false; }
}

/* go to a Settings card, after a guide */
function goToCard(hash, id) {
  const show = () => {
    const el = id && document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const input = el.querySelector('input');
    if (input) setTimeout(() => input.focus({ preventScroll: true }), 400);
    Motion.play(el, 'm-pop');
  };
  if (location.hash === hash) show();
  else { location.hash = hash; setTimeout(show, 450); }
}

function tourSeen() {
  try { return !!localStorage.getItem(TOUR_KEY); } catch (e) { return true; }   // no storage: never pester
}
function tourDone() {
  try { localStorage.setItem(TOUR_KEY, String(Date.now())); } catch (e) { /* this visit only */ }
}

/* a guide, by name (intro, sync, api), from its first slide or another */
function showGuide(name, at = 0) { showTour(at, name); }

/* the dialog */
function showTour(at = 0, name = 'intro') {
  const TOUR = TOURS[name] || TOUR_INTRO;
  let dlg = document.getElementById('tour');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'tour';
    dlg.setAttribute('aria-labelledby', 'tour-title');
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => {
      if (dlg._name === 'intro') tourDone();
      if (dlg._name === 'pictures') picturesSeen();
    });
    dlg.addEventListener('click', e => {
      if (e.target === dlg) dlg.close();                       // the backdrop
      const act = e.target.closest('[data-tour-act]');
      if (act && act.dataset.tourAct === 'copy-script') copySyncScript(act);
      const b = e.target.closest('[data-tour]');
      if (!b) return;
      const go = b.dataset.tour;
      if (go === 'next') dlg._draw(dlg._at + 1);
      else if (go === 'back') dlg._draw(dlg._at - 1);
      else if (go === 'skip') dlg.close();
      else if (go === 'end') {
        const [, hash, card] = TOUR_END[dlg._name];
        dlg.close();
        if (dlg._name === 'intro') spotlight();
        else if (hash) goToCard(hash, card);
      }
      else if (go === 'path') choosePath(dlg, b);
      else dlg._draw(+go);
    });
    dlg.addEventListener('keydown', e => {
      if (e.target.closest('input, textarea, select')) return;
      const n = TOURS[dlg._name].length;
      if (e.key === 'ArrowRight' && dlg._at < n - 1) { e.preventDefault(); dlg._draw(dlg._at + 1); }
      if (e.key === 'ArrowLeft' && dlg._at > 0) { e.preventDefault(); dlg._draw(dlg._at - 1); }
    });
    // a swipe, on a phone
    let x0 = null;
    dlg.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (dx < -50 && dlg._at < TOURS[dlg._name].length - 1) dlg._draw(dlg._at + 1);
      if (dx > 50 && dlg._at > 0) dlg._draw(dlg._at - 1);
    });
  }
  if (dlg._name !== name) dlg._at = undefined;           // (another guide: no slide to turn from)
  dlg._name = name;
  dlg._draw = draw;
  function draw(i) {
    const from = dlg._at;
    // the introduction's last slide, for someone with nothing to learn yet: choose a path
    const choosing = !!TOUR[i].choose && needsPath();
    const s = choosing ? { ...TOUR[i], ...TOUR[i].choose } : TOUR[i];
    dlg._at = i;
    dlg.innerHTML = `<div class="tour-card">
      <button class="tour-x" data-tour="skip" aria-label="Close the guide">×</button>
      <div class="tour-art" aria-hidden="true">${s.art}</div>
      <div class="tour-body">
        <p class="tour-n">${i + 1} of ${TOUR.length}</p>
        <h2 id="tour-title">${s.title}</h2>
        ${s.body}
        ${choosing ? pathPick().replace(/data-path=/g, 'data-tour="path" data-path=') : ''}
      </div>
      <div class="tour-dots">${TOUR.map((_, j) => `<button data-tour="${j}" class="${j === i ? 'on' : ''}"
        aria-label="Slide ${j + 1}"${j === i ? ' aria-current="step"' : ''}></button>`).join('')}</div>
      <div class="tour-nav">
        ${i ? '<button class="btn quiet" data-tour="back">Back</button>' : '<button class="btn quiet" data-tour="skip">Skip</button>'}
        ${choosing ? '<button class="btn quiet" data-tour="skip">Decide later</button>'
          : s.last ? `<button class="btn" data-tour="end">${TOUR_END[name][0]}</button>`
          : `<button class="btn" data-tour="next">${i ? 'Next' : 'Show me'}</button>`}
      </div></div>`;
    // the first slide rises in with the card; the others slide in from the side they are on
    if (dlg.open && from !== undefined && from !== i) {
      dlg.querySelector('.tour-card').classList.add('turning');
      for (const el of dlg.querySelectorAll('.tour-art > *, .tour-body')) Motion.play(el, i > from ? 'm-next' : 'm-prev');
    }
    if (dlg.open) focusNext();
  }
  function focusNext() {
    const b = dlg.querySelector('[data-tour="next"], [data-tour="end"], [data-tour="path"]');
    if (b) b.focus();
  }
  draw(Math.max(0, Math.min(TOUR.length - 1, at)));
  if (!dlg.open) dlg.showModal();
  focusNext();
}

/* no learning path on and nothing waiting for a lesson: nothing to study until one is chosen */
function needsPath() {
  const cfg = Store.cfg();
  return (!cfg.path || cfg.path === 'off') && !Store.plan().waiting.length;
}

/* the path chosen on the introduction's last slide: turn it on, fill the lessons, and show Today */
async function choosePath(dlg, btn) {
  dlg.querySelectorAll('[data-path]').forEach(x => { x.disabled = true; });
  Store.setCfg({ path: btn.dataset.path });
  await fillPath();
  await fillParts();
  dlg.close();
  if (currentPath() === '/study') render(); else location.hash = '#/study';
  spotlight();
}

/* Before the very first lessons, when they start with picture names to learn (a component or a
   sound in the batch, and no lesson ever finished): the pictures guide, once on this device. */
const PICTURES_KEY = 'hanzihome.pictures';
function picturesFirst(batch) {
  try { if (localStorage.getItem(PICTURES_KEY)) return; } catch (e) { return; }
  const items = Store.load().items;
  if (Object.values(items).some(it => it.stage >= 1)) { picturesSeen(); return; }     // not a newcomer
  if (!batch.some(k => items[k] && (items[k].kind === 'sound' || items[k].kind === 'comp'))) return;
  showGuide('pictures');
}
function picturesSeen() {
  try { localStorage.setItem(PICTURES_KEY, String(Date.now())); } catch (e) { /* this visit only */ }
}

/* The walk-through after the introduction: the page dims, and one place at a time is ringed,
   with a small card beside it saying what it is for. Beside the rail (a wide screen) it goes
   round the rail and the top bar; on a phone, where those are in the menu, it points at the
   menu button instead. A step whose place isn't on the page (Today with nothing left to do)
   is left out. Esc, Skip or the last step's Done ends it. */
const SPOT_WIDE = '(min-width: 901px)';
const SPOT_STEPS = [
  { at: ['#app .lx-hub'], title: 'Start here, every day',
    text: 'Today has your lessons and your reviews. Reviews first, then lessons if you have time.' },
  { at: ['#sidebar nav a[data-nav="/practice"]'], wide: true, title: 'Practice',
    text: 'A few minutes a day on what your reviews don’t cover: grammar, phrases, listening, look-alikes, and saying it from the English. It never adds to your reviews.' },
  { at: ['#sidebar nav a[data-nav="/reader"]'], wide: true, title: 'Reader',
    text: 'Short stories already written for each HSK level. Tap any word for its meaning, then add it to your lessons or mark it Known.' },
  { at: ['#sidebar nav a[data-nav="/words"]', '#sidebar nav a[data-nav="/explore"]', '#sidebar nav a[data-nav="/translate"]'],
    wide: true, title: 'Words, characters, translate',
    text: 'A dictionary with stroke order, the HSK and frequency lists, and a translator that turns English, pinyin or characters into word cards.' },
  { at: ['#sidebar-toggle'], wide: false, title: 'The menu',
    text: 'Practice, the Reader, Words, Characters, Translate, your lists, Statistics and Settings are all in here, with your streak and progress at the top.' },
  { at: ['#search-form'], title: 'Search',
    text: 'Look up any character or word: type it, its pinyin (with tones or without) or its English.' },
  { at: ['.topbar .player'], wide: true, title: 'Your progress',
    text: 'Your week streak, the characters and words you know, and how far through your HSK level you are.' },
  { at: ['#sidebar nav a[data-nav="/settings"]'], wide: true, title: 'Settings',
    text: 'Your learning path and daily limits, the voice, colours, sync between devices and the translator key. You can take this tour again from there.' },
];

async function spotlight() {
  // (on Today, with the menu shut, once the page has drawn)
  if (typeof setNav === 'function') setNav(false);
  // (coming from another page, wait for Today itself, not the page still showing)
  const was = document.querySelector('#app > *');
  const moved = currentPath() !== '/study';
  if (moved) location.hash = '#/study';
  const ready = () => currentPath() === '/study' && (!moved || !was || !was.isConnected)
    && document.querySelector('#app .lx-hub, #app h1');
  for (let i = 0; i < 40 && !ready(); i++) {
    await new Promise(r => setTimeout(r, 75));
  }
  const wide = matchMedia(SPOT_WIDE).matches;
  const visible = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const steps = SPOT_STEPS.filter(s => s.wide === undefined || s.wide === wide)
    .map(s => ({ ...s, els: s.at.map(q => document.querySelector(q)).filter(visible) }))
    .filter(s => s.els.length);
  if (!steps.length) return;

  const old = document.getElementById('spot');
  if (old) old.remove();
  const box = document.createElement('div');
  box.id = 'spot';
  box.innerHTML = `<div class="spot-ring" aria-hidden="true"></div>
    <div class="spot-card" role="dialog" aria-modal="true" aria-labelledby="spot-title"></div>`;
  document.body.appendChild(box);
  const ring = box.querySelector('.spot-ring'), card = box.querySelector('.spot-card');
  const back = document.activeElement;
  let at = 0;

  const place = () => {
    const rs = steps[at].els.map(el => el.getBoundingClientRect());
    const pad = 6, r = {
      left: Math.min(...rs.map(x => x.left)) - pad, top: Math.min(...rs.map(x => x.top)) - pad,
      right: Math.max(...rs.map(x => x.right)) + pad, bottom: Math.max(...rs.map(x => x.bottom)) + pad };
    Object.assign(ring.style, { left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
    // the card beside a place in the rail, else under it (over it, without room below)
    const cw = card.offsetWidth, ch = card.offsetHeight, gap = 14, W = innerWidth, H = innerHeight;
    let x, y;
    if (r.right < 160 && r.right + gap + cw < W) { x = r.right + gap; y = r.top; }
    else {
      x = (r.left + r.right) / 2 - cw / 2;
      y = r.bottom + gap + ch < H ? r.bottom + gap : r.top - gap - ch;
    }
    card.style.left = Math.max(12, Math.min(W - cw - 12, x)) + 'px';
    card.style.top = Math.max(12, Math.min(H - ch - 12, y)) + 'px';
  };
  const draw = i => {
    at = i;
    const s = steps[i], last = i === steps.length - 1;
    const el = s.els[0], r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: 'center' });
    card.innerHTML = `<p class="spot-n">${i + 1} of ${steps.length}</p>
      <h3 id="spot-title">${s.title}</h3><p>${s.text}</p>
      <div class="spot-nav">${i ? '<button class="btn quiet" data-spot="back">Back</button>' : '<button class="btn quiet" data-spot="skip">Skip</button>'}
        <button class="btn" data-spot="${last ? 'done' : 'next'}">${last ? 'Done' : 'Next'}</button></div>`;
    place();
    Motion.play(card, 'm-pop');
    card.querySelector('[data-spot="next"], [data-spot="done"]').focus({ preventScroll: true });
  };
  const end = () => {
    box.remove();
    removeEventListener('resize', place);
    removeEventListener('scroll', place, true);
    if (back && back.focus) back.focus({ preventScroll: true });
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-spot]');
    if (!b) return;
    const go = b.dataset.spot;
    if (go === 'next') draw(at + 1);
    else if (go === 'back') draw(at - 1);
    else end();
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
    else if (e.key === 'ArrowRight' && at < steps.length - 1) draw(at + 1);
    else if (e.key === 'ArrowLeft' && at > 0) draw(at - 1);
    else if (e.key === 'Tab') {            // (round the card's buttons, not out to the page)
      const bs = [...card.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
  });
  addEventListener('resize', place);
  addEventListener('scroll', place, true);
  draw(0);
}

/* "show me how" anywhere: a button or link with data-guide="intro", "sync", "api" or "pictures" */
document.addEventListener('click', e => {
  const g = e.target.closest('[data-guide]');
  if (!g || !TOURS[g.dataset.guide]) return;
  e.preventDefault();
  showGuide(g.dataset.guide);
});

/* on load: a newcomer's first visit gets the tour; anyone with progress is marked
   as having seen it */
(function firstVisit() {
  if (tourSeen()) return;
  const d = Store.load();
  if (Object.keys(d.items || {}).length || Object.keys(d.status || {}).length) { tourDone(); return; }
  setTimeout(() => { if (!tourSeen()) showTour(0); }, 400);
})();
