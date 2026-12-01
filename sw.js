/* POCUS simulator offline worker (active only when served over http(s)). Cache-first for the app; clips are served
   from the cache with HTTP Range support so iOS Safari can play them offline. Nothing is sent anywhere. */
const CACHE = 'pocus-sim-v5-20261201';
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(['./', './index.html', './manifest.webmanifest']).catch(() => {});
    try { // precache every script and stylesheet named in index.html (the file list differs between editions)
      const html = await (await fetch('./index.html', { cache: 'no-store' })).text();
      const urls = Array.from(html.matchAll(/(?:src|href)="(assets\/[^"#?]+)"/g), m => m[1]);
      await Promise.all(urls.map(u => c.add(u).catch(() => {})));
    } catch (err) {}
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k); await self.clients.claim(); })()); });
async function ranged(req, res) {
  const range = req.headers.get('range'); if (!range || !res) return res;
  const buf = await res.arrayBuffer(); const m = /bytes=(\d*)-(\d*)/.exec(range); const size = buf.byteLength;
  let a = m && m[1] ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1; b = Math.min(b, size - 1);
  if (a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(a, b + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE); const key = req.url.split('#')[0];
    let hit = await c.match(key, { ignoreSearch: true });
    if (!hit) {
      try { const net = await fetch(key); if (net.ok && net.status === 200) { await c.put(key, net.clone()); hit = net; } else return net; }
      catch (err) { return (await c.match('./index.html')) || Response.error(); }
    }
    return req.headers.get('range') ? ranged(req, hit.clone()) : hit;
  })());
});
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'cacheAll') return;
  e.waitUntil((async () => { const c = await caches.open(CACHE); let n = 0;
    await Promise.all((e.data.urls || []).map(async u => { try { if (!(await c.match(u))) await c.add(u); n++; } catch (err) {} }));
    const cl = await self.clients.matchAll(); cl.forEach(x => x.postMessage({ type: 'cached', n })); })());
});
