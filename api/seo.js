/* Every page URL goes through here (see vercel.json). Returns the normal website HTML, but with that page's own
   title, description, social-share image, structured data and readable content already inside it,
   so Google, WhatsApp/Facebook previews and AI/LLM crawlers see everything without running JavaScript. */
import { buildSeo } from '../src/lib/seoCore.js'
import { getSite, getTemplate, inject, siteOrigin } from './_seo.js'

export const GET = async (request) => {
  const u = new URL(request.url), origin = siteOrigin(request)
  let path = u.searchParams.get('p') || u.pathname
  if (!path.startsWith('/')) path = '/' + path
  const tpl = await getTemplate(request, origin)
  if (!tpl) return new Response('Temporarily unavailable', { status: 503, headers: { 'retry-after': '30' } })
  /* SAFETY: if anything in the SEO step fails, the normal website still opens (without the extra tags) */
  let seo
  try {
    seo = buildSeo({ path, origin, site: await getSite(), ready: true })
    if (seo.redirect) return new Response(null, { status: 301, headers: { location: origin + seo.redirect, 'cache-control': 'public, s-maxage=86400' } })
    var out = inject(tpl, seo)
  } catch (e) {
    console.error('seo fallback', e)
    return new Response(tpl, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=30' } })
  }
  const headers = {
    'content-type': 'text/html; charset=utf-8', 'content-language': 'en-IN',
    'cache-control': seo.status === 200 ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400' : 'public, max-age=0, s-maxage=60',
  }
  if (!seo.indexable) headers['x-robots-tag'] = seo.robots
  return new Response(out, { status: seo.status, headers })
}
export const HEAD = GET
