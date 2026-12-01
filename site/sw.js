/* HanziHome's service worker: the site keeps working without a connection once
 * installed from a web address (GitHub Pages; not from file://, and not in the
 * desktop app, which has everything on disk).
 *
 * Every file is kept in one cache as it is first used, so whatever you have opened
 * opens again offline. The page itself (index.html) is asked for over the network
 * first, so a new version shows as soon as there is one; everything else carries a
 * ?v= version in its address (app.js DATA_VERSION, index.html's script tags) and is
 * served from the cache, where a newer version of a file replaces the older one.
 */

'use strict';

const CACHE = 'hanzihome';
// (the same ?v= as index.html asks for, or the copy kept is never the one used)
const SHELL = ['./', 'index.html', 'logo.svg?v=3', 'favicon.svg?v=4', 'manifest.webmanifest?v=3', 'icons/apple-touch-icon.png?v=3',
  'fonts/poppins-400.woff2', 'fonts/poppins-500.woff2', 'fonts/poppins-600.woff2',
  'img/flame.svg', 'img/gift.svg', 'img/hourglass.svg', 'img/star.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(dropOldShell)
    .then(() => self.clients.claim()));
});

/* the shell's files at an older ?v= than SHELL's (addAll keeps both) */
async function dropOldShell() {
  const cache = await caches.open(CACHE), want = new Map();
  for (const f of SHELL) { const u = new URL(f, self.registration.scope); if (u.search) want.set(u.pathname, u.search); }
  for (const r of await cache.keys()) {
    const u = new URL(r.url);
    if (want.has(u.pathname) && u.search !== want.get(u.pathname)) await cache.delete(r);
  }
}

/* keeping a copy can fail (storage full, a quota): the answer still goes to the page */
const quietly = p => p.catch(err => console.warn('offline copy not kept:', err));
const NAV_WAIT = 4000;     // ms the network gets for the page before the kept copy is shown

/* one copy per file: a newer ?v= of it replaces the older */
async function keep(cache, req, res) {
  const url = new URL(req.url);
  await cache.put(req, res);                       // (first: should it fail, the older copy stays)
  if (url.search) {
    for (const old of await cache.keys()) {
      const o = new URL(old.url);
      if (o.pathname === url.pathname && o.search !== url.search) await cache.delete(old);
    }
  }
}

/* the part of a whole response that a Range header asks for, as a 206 */
async function ranged(res, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((range || '').trim());
  if (!m || (!m[1] && !m[2])) return res;
  const body = await res.arrayBuffer(), size = body.byteLength;
  let from = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size || from > to) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(body.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Length': String(to - from + 1),
      'Content-Range': `bytes ${from}-${to}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

/* Sound asks for its file in ranges, and Safari won't play it unless it gets 206s. A
   206 can't be cached (cache.put throws, which used to fail the request), so the whole
   file is fetched and kept, and each range is cut from that. */
async function media(cache, req) {
  const whole = new Request(req.url);
  let res = await cache.match(whole);
  if (!res) {
    res = await fetch(whole);
    if (!res.ok) return res;
    // kept in the background: sound shouldn't wait for it, and a recording's ?v hardly
    // ever changes, so the whole cache isn't looked through for an older copy (one left
    // at an older ?v, as the generated voice's at ?v=1, just takes up room)
    cache.put(whole, res.clone()).catch(() => {});
  }
  return ranged(res, req.headers.get('range'));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;     // sync goes straight through
  if (req.headers.has('range') || req.destination === 'audio' || req.destination === 'video') {
    e.respondWith(caches.open(CACHE).then(cache => media(cache, req)));
    return;
  }
  const page = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  e.respondWith(caches.open(CACHE).then(async cache => {
    if (page) {
      // the network's page, so a new version shows at once; the kept one when there is
      // no connection, or when the network has been stuck NAV_WAIT (it is still kept then)
      const net = fetch(req).then(res => {
        if (res.ok) e.waitUntil(quietly(cache.put('index.html', res.clone())));
        return res;
      });
      const kept = await cache.match('index.html');
      if (!kept) return net.catch(() => Response.error());
      return Promise.race([net.catch(() => kept), new Promise(ok => setTimeout(() => ok(kept), NAV_WAIT))]);
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) e.waitUntil(quietly(keep(cache, req, res.clone())));
    return res;
  }));
});
