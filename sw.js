/* VC School Fee Structure: always the newest fee page when there is internet, the last saved one when there is none.
   Nobody has to reinstall anything: a new upload to the website reaches every phone the next time the app is opened. */
const NAME = 'vc-fee-3', CORE = ['./', 'img/logo.webp', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || /\/version\.json$/.test(u.pathname) || (r.mode === 'navigate' && !/\/(index\.html)?$/.test(u.pathname))) return;      // only the fee page is kept on a phone, never the dashboard or the counter page
  const own = u.origin === location.origin, font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !font) return;
  const key = r.mode === 'navigate' ? './' : r;
  e.respondWith((async () => {
    const store = await caches.open(NAME), saved = await store.match(key);
    if (font && saved) return saved;
    const net = fetch(own ? new Request(r.url, { cache: 'no-cache' }) : r).then(x => {
      if (x.ok) { const copy = x.clone(); e.waitUntil(store.put(key, copy)); }
      return x;
    });
    if (!saved) return net;
    net.catch(() => {});
    /* slow network: after 6 seconds show the saved page rather than a blank screen */
    return Promise.race([net.then(x => x.ok ? x : saved, () => saved), new Promise(k => setTimeout(k, 6000, saved))]);
  })());
});
