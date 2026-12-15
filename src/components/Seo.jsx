import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSite } from '../lib/content'
import { buildSeo, SITE_URL } from '../lib/seoCore'

/* Keeps <head> (title, description, share image, canonical, structured data…) correct on every page while people browse.
   Crawlers get the same tags from the server (api/seo.js). Renders nothing. */
export default function Seo() {
  const { pathname } = useLocation()
  const { content, categories, pages, P, ratings, ready } = useSite()
  useEffect(() => {
    const seo = buildSeo({ path: pathname, origin: SITE_URL, site: { content, categories, pages, products: P, ratings }, ready })
    if (!seo || seo.redirect) return
    const head = document.head
    head.querySelectorAll('[data-seo]').forEach((n) => n.remove())
    head.querySelectorAll('meta[name="description"]:not([data-seo])').forEach((n) => n.remove())
    if (seo.managesTitle) document.title = seo.title
    seo.tags.forEach((t) => {
      const el = document.createElement(t.json ? 'script' : t.tag)
      if (t.json) { el.type = 'application/ld+json'; el.textContent = JSON.stringify(t.json) } else Object.entries(t.attrs).forEach(([k, v]) => el.setAttribute(k, v))
      el.setAttribute('data-seo', '1')
      head.appendChild(el)
    })
  }, [pathname, content, categories, pages, P, ratings, ready])
  return null
}
