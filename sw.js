// 离线缓存。带指纹的文件内容不会变，先用缓存；网页本身先问网络，断网或太慢时用缓存
const CACHE = 'yuanshui', ROOT = new URL('./', self.registration.scope).href, put = async (k, r) => { if (r.ok && r.status === 200) await (await caches.open(CACHE)).put(k, r); };
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()));
// 音频按片段请求：从缓存的整个文件里切一段给它
async function part(r, range) { const m = /bytes=(\d+)-(\d*)/.exec(range), b = await r.blob(), s = m ? +m[1] : 0, t = m && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return s >= b.size ? new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } }) : new Response(b.slice(s, t + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mp4', 'Content-Length': t - s + 1, 'Content-Range': `bytes ${s}-${t}/${b.size}`, 'Accept-Ranges': 'bytes' } }); }
async function page(e) {
  const c = await caches.open(CACHE), old = await c.match(ROOT), net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(put(ROOT, r.clone())); return r; }); if (!old) return net; e.waitUntil(net.catch(() => {})); return Promise.race([net.catch(() => old), new Promise(r => setTimeout(r, 4000, old))]);
}
async function file(e) {
  const q = e.request, range = q.headers.get('range'), c = await caches.open(CACHE), old = await c.match(q.url); if (range) return old ? part(old, range) : fetch(q); const fixed = /[?&]v=|\/assets\//.test(q.url); if (old && fixed) return old;
  const net = fetch(q).then(r => { if (r.ok) e.waitUntil(put(q.url, r.clone())); return r; }); if (!old) return net; e.waitUntil(net.catch(() => {})); return old;
}
addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(ROOT) || q.url.endsWith('/sw.js')) return; e.respondWith(q.mode === 'navigate' ? page(e) : file(e)); });
