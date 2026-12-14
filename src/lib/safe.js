import DOMPurify from 'dompurify'

/* Anything that comes from the database and is shown as markup is cleaned first (XSS protection). */
const cache = new Map()
export function safeSvg(body) {
  const k = String(body || '')
  if (cache.has(k)) return cache.get(k)
  const out = DOMPurify.sanitize(`<svg xmlns="http://www.w3.org/2000/svg">${k}</svg>`, { USE_PROFILES: { svg: true, svgFilters: true } })
  const m = out.match(/^<svg[^>]*>([\s\S]*)<\/svg>$/)
  const v = m ? m[1] : ''
  cache.set(k, v)
  return v
}
/* Only http(s), mailto and tel links are allowed (blocks javascript: links). */
export function safeUrl(u, fallback = '#') {
  try { const x = new URL(String(u), window.location.origin); return ['http:', 'https:', 'mailto:', 'tel:'].includes(x.protocol) ? String(u) : fallback } catch { return fallback }
}
