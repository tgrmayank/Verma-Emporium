/* Image cache. Product / banner / logo images are saved in the visitor's browser the first time they load,
   so every later visit (or page change) shows them instantly with no download.
   Only images are touched – pages, API calls, login and payments always go straight to the network. */
const CACHE = 've-img-v1', MAX_ITEMS = 600, MAX_AGE = 30 * 864e5

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ve-img-') && k !== CACHE) await caches.delete(k)
  await self.clients.claim()
})()))

const allowed = (u) => (u.origin === self.location.origin && !u.pathname.startsWith('/api/')) || /(^|\.)supabase\.co$/.test(u.hostname)

self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || r.destination !== 'image' || r.headers.has('range')) return
  const u = new URL(r.url)
  if (!allowed(u)) return
  e.respondWith(serve(r, u))
})

async function serve(r, u) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(u.href)
  if (hit) {
    const t = +hit.headers.get('x-sw-t') || 0
    if (Date.now() - t < MAX_AGE) return hit
  }
  let res = null
  try {
    if (u.origin !== self.location.origin) res = await fetch(u.href, { mode: 'cors', credentials: 'omit' }).catch(() => null) // readable, so errors are never cached
    if (!res) res = await fetch(r)
  } catch { return hit || Response.error() }
  if (res && res.ok && res.status === 200 && res.type !== 'opaque') {
    try {
      const h = new Headers(res.headers); h.set('x-sw-t', String(Date.now()))
      const copy = new Response(await res.clone().blob(), { status: 200, headers: h })
      await cache.put(u.href, copy)
      trim(cache)
    } catch { /* cache full – the image is still shown */ }
  }
  return res
}

async function trim(cache) {
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - MAX_ITEMS; i++) await cache.delete(keys[i])
}
