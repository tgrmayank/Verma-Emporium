/* Server only (file starts with "_" so it is not a public URL). Loads the same public data the website uses. */
import { readFileSync } from 'node:fs'
import { normalizeProducts, tagsToHtml, esc, SITE_URL } from '../src/lib/seoCore.js'

let DEF = { content: {}, categories: [], pages: [] }
try { DEF = JSON.parse(readFileSync(new URL('../src/data/defaults.json', import.meta.url), 'utf8')) } catch (e) { console.error('defaults.json not found', e) }

const SB = () => process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const KEY = () => process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY // public (anon) key only – RLS protected
const rest = async (table, q = 'select=*') => {
  const r = await fetch(`${SB()}/rest/v1/${table}?${q}`, { headers: { apikey: KEY(), authorization: 'Bearer ' + KEY() }, signal: AbortSignal.timeout(5000) })
  if (!r.ok) throw new Error(table + ' ' + r.status)
  return r.json()
}
const safe = (p) => p.then((x) => (Array.isArray(x) ? x : null), () => null)

let cache = null
/** same merge rules as src/lib/content.jsx: database first, defaults.json as fallback */
export async function getSite() {
  if (cache && Date.now() - cache.t < 60000) return cache.v
  let content = null, cats = null, pages = null, prods = null, rat = null
  if (SB() && KEY()) {
    ;[content, cats, pages, prods, rat] = await Promise.all([
      safe(rest('site_content')), safe(rest('categories', 'select=*&order=sort_order')), safe(rest('pages', 'select=*&order=sort_order')),
      safe(rest('products', 'select=*&order=sort_order.asc,created_at.desc')), safe(rest('product_ratings')),
    ])
  }
  if (SB() && KEY() && !prods && cache) return cache.v // database hiccup: last good copy is better than a wrong 404
  const c = { ...DEF.content, ...Object.fromEntries((content || []).map((r) => [r.key, r.value])) }
  const categories = (cats && cats.length ? cats : DEF.categories).filter((x) => x.active !== false).map((x) => ({ ...x, sizes: x.sizes || [] }))
  const v = {
    content: c, categories, pages: pages && pages.length ? pages : DEF.pages,
    products: normalizeProducts(prods || [], categories),
    ratings: Object.fromEntries((rat || []).map((r) => [r.product_id, { avg: +r.avg_rating, cnt: r.review_count }])),
  }
  cache = { t: Date.now(), v }
  return v
}

/** public address of the site (canonical links, sitemap, robots). Set in src/lib/seoCore.js; SITE_URL env in Vercel can override. */
export function siteOrigin() {
  const env = (process.env.SITE_URL || '').trim().replace(/\/+$/, '')
  return env ? (/^https?:\/\//.test(env) ? env : 'https://' + env) : SITE_URL
}

let tpl = null
/** the built index.html (contains the hashed JS/CSS file names) */
export async function getTemplate(request, origin) {
  if (tpl && Date.now() - tpl.t < 300000) return tpl.v
  const hosts = [...new Set([process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : '', origin, new URL(request.url).origin].filter(Boolean))]
  for (const h of hosts) {
    try {
      const r = await fetch(h + '/index.html', { signal: AbortSignal.timeout(4000), headers: { 'x-seo-fetch': '1' } })
      const t = r.ok ? await r.text() : ''
      if (t.includes('id="root"')) { tpl = { t: Date.now(), v: t }; return t }
    } catch { /* try next */ }
  }
  if (tpl) return tpl.v // old copy is better than nothing
  for (const f of ['../dist/index.html', '../index.html']) { try { const t = readFileSync(new URL(f, import.meta.url), 'utf8'); if (t.includes('id="root"')) return t } catch { /* next */ } }
  return null
}

/** put the page's own head tags and readable content into index.html */
export function inject(html, seo) {
  const verify = [process.env.GOOGLE_SITE_VERIFICATION && `<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}" data-seo="1">`, process.env.BING_SITE_VERIFICATION && `<meta name="msvalidate.01" content="${esc(process.env.BING_SITE_VERIFICATION)}" data-seo="1">`].filter(Boolean).join('\n')
  const head = `<title data-seo="1">${esc(seo.title)}</title>\n${tagsToHtml(seo.tags)}\n${verify}\n`
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/i, '')
    .replace(/<html lang="[^"]*"/i, '<html lang="en-IN"')
    .replace('</head>', head + '</head>')
    .replace(/<div id="root">\s*<\/div>/, `<div id="root">${seo.body}</div>`)
}
