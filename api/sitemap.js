/* /sitemap.xml – built from the live database: home, shop, every category, every product (with photos), policy pages. */
import { esc, absUrl } from '../src/lib/seoCore.js'
import { getSite, siteOrigin } from './_seo.js'

const day = (d) => { try { return new Date(d).toISOString().slice(0, 10) } catch { return '' } }
export const GET = async (request) => {
  const o = siteOrigin(request), s = await getSite()
  const newest = s.products.map((p) => p.updated_at || p.created_at).filter(Boolean).sort().pop()
  const u = (loc, { last, imgs = [] } = {}) => `<url><loc>${esc(o + loc)}</loc>${last ? `<lastmod>${day(last)}</lastmod>` : ''}${imgs.filter((x) => x && x[0]).slice(0, 8).map(([src, t]) => `<image:image><image:loc>${esc(absUrl(src, o))}</image:loc>${t ? `<image:title>${esc(t)}</image:title>` : ''}</image:image>`).join('')}</url>`
  const rows = [
    u('/', { last: newest, imgs: [['/og-image.jpg', s.content.brand?.name || 'Verma Emporium']] }), u('/shop', { last: newest }),
    ...s.categories.map((c) => u('/shop/' + c.slug, { imgs: [[c.image_url, c.name]] })),
    ...s.products.map((p) => u('/product/' + p.slug, { last: p.updated_at || p.created_at, imgs: p.imgs.map((i) => [i, p.name]) })),
    u('/about'), u('/contact'), ...s.pages.map((p) => u('/' + p.slug)),
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' } })
}
export const HEAD = GET
