
/* /sitemap.xml – page URLs only: home, shop, categories, products, and policy pages. No image entries. */
import { esc } from '../src/lib/seoCore.js'
import { getSite, siteOrigin } from './_seo.js'

const day = (d) => { try { return new Date(d).toISOString().slice(0, 10) } catch { return '' } }

export const GET = async (request) => {
  const o = siteOrigin(request), s = await getSite()
  const newest = s.products.map((p) => p.updated_at || p.created_at).filter(Boolean).sort().pop()
  const u = (loc, last) => `<url><loc>${esc(o + loc)}</loc>${last ? `<lastmod>${day(last)}</lastmod>` : ''}</url>`

  const rows = [
    u('/', newest),
    u('/shop', newest),
    ...s.categories.map((c) => u('/shop/' + c.slug)),
    ...s.products.map((p) => u('/product/' + p.slug, p.updated_at || p.created_at)),
    u('/about'),
    u('/contact'),
    ...s.pages.map((p) => u('/' + p.slug)),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' } })
}

export const HEAD = GET
