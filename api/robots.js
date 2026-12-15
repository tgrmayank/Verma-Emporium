/* /robots.txt – search engines AND AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot…) are allowed to read the whole shop.
   Only private pages (cart, checkout, account, orders, API) are blocked. */
import { AI_BOTS, PRIVATE_PATHS } from '../src/lib/seoCore.js'
import { siteOrigin } from './_seo.js'

export const GET = async (request) => {
  const o = siteOrigin(request)
  const rules = ['Allow: /', ...PRIVATE_PATHS.map((p) => 'Disallow: ' + p)].join('\n')
  const txt = `# ${o} – robots.txt\n# Public shop pages are open to search engines and AI assistants. Summary for AI: ${o}/llms.txt\n\nUser-agent: *\n${rules}\n\n${AI_BOTS.map((b) => `User-agent: ${b}\n${rules}\n`).join('\n')}\nSitemap: ${o}/sitemap.xml\n`
  return new Response(txt, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600' } })
}
export const HEAD = GET
