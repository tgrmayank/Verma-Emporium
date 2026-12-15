/* /llms.txt (short) and /llms-full.txt (every product in detail) – plain-text guide written for AI assistants / LLM search. */
import { strip, keywordsFor, faqsFor, absUrl } from '../src/lib/seoCore.js'
import { getSite, siteOrigin } from './_seo.js'

export const GET = async (request) => {
  const o = siteOrigin(request), full = new URL(request.url).searchParams.get('full') === '1', s = await getSite()
  const c = (k, d) => (s.content[k] !== undefined ? s.content[k] : d)
  const b = c('brand', {}), k = c('contact', {}), soc = c('social', {}), name = b.name || 'Verma Emporium', city = b.sub || 'Kashipur'
  const S = { name, city, contact: k, cats: s.categories, acc: c('product.accordions', []), tagline: b.tagline || '', about: c('about', {}) }
  const L = []
  L.push(`# ${name} ${city}`, '', `> ${name} is a fashion store in ${city}, Uttarakhand, India selling ladies' suits, readymade kurtis and cord sets, sarees (including Banarasi silk), winter wear, kids' wear and artificial jewellery. ${b.tagline || ''} Free delivery across India. Prepaid orders only (no Cash on Delivery).`, '')
  L.push('## Business details', `- Name: ${name}`, `- Address: ${k.address_footer || k.address}`, `- Phone / WhatsApp: +91 ${k.phone}`, `- Email: ${k.email}`, `- Store hours: ${k.hours}`, `- Website: ${o}/`, ...(soc.instagram ? [`- Instagram: https://www.instagram.com/${soc.instagram}/`] : []), `- Map: ${k.map_url || ''}`, '')
  L.push('## Delivery, payment and returns', ...(c('product.accordions', []).map((a) => `- ${a.title}: ${strip(a.body)}`)), '')
  L.push('## Collections', ...s.categories.map((x) => `- [${x.name}](${o}/shop/${x.slug}): ${strip(x.description || '')}${x.price_label ? ' Price: ' + x.price_label + '.' : ''}`), '')
  L.push('## Main pages', `- [Home](${o}/)`, `- [Shop all](${o}/shop)`, `- [About](${o}/about)`, `- [Contact](${o}/contact)`, ...s.pages.map((p) => `- [${p.title}](${o}/${p.slug})`), '')
  L.push(`## Products (${s.products.length})`)
  for (const p of s.products) {
    const line = `- [${p.name}](${o}/product/${p.slug}): ${p.priceLabel || 'price on request'}${p.cat ? ' | ' + p.cat.name : ''}${p.tag ? ' | ' + p.tag : ''}`
    L.push(line)
    if (full) {
      if (p.description) L.push(`  - Description: ${strip(p.description)}`)
      if (p.sizes && p.sizes.length) L.push(`  - ${p.sizeLabel}: ${p.sizes.join(', ')}`)
      if (p.imgs.length) L.push(`  - Photos: ${p.imgs.slice(0, 6).map((i) => absUrl(i, o)).join(' , ')}`)
    }
  }
  L.push('')
  if (full) {
    L.push('## Frequently asked questions', ...faqsFor('home', S).flatMap((f) => [`**${f.q}**`, f.a, '']))
    L.push('## Policies in full', ...s.pages.flatMap((p) => [`### ${p.title}`, ...(p.sections || []).map((x) => `- ${x.h}: ${strip(String(x.p).replace(/\[OWNER:([^\]]*)\]/g, '$1'))}`), '']))
    L.push('## Areas and searches', `People search for ${name} as: ${keywordsFor({ ...S, city }, { kind: 'home', path: '/' }).join('; ')}.`, '')
  }
  L.push('## Optional', `- [Sitemap](${o}/sitemap.xml)`, full ? `- [Short version](${o}/llms.txt)` : `- [Full version with every product detail](${o}/llms-full.txt)`)
  return new Response(L.join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' } })
}
export const HEAD = GET
