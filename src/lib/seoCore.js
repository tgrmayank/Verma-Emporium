/* ------------------------------------------------------------------------------------------------
   Shared SEO / AEO / GEO engine.
   Pure JavaScript (no React, no imports) so the SAME code runs
     - in the browser  (src/components/Seo.jsx)   -> updates <head> on every page change
     - on Vercel       (api/seo.js, sitemap, robots, llms) -> crawlers, WhatsApp/Facebook previews and
                         AI/LLM bots get a complete page without running JavaScript.
   Everything is read from the site's own data (Supabase / defaults.json). Nothing to edit by hand.
   ------------------------------------------------------------------------------------------------ */

export const SITE_URL = 'https://vermasemporium.com' // main domain
export const THEME = '#F9F3EB'
const GEO = { lat: 29.2104, lng: 78.9619 } // Kashipur (city centre, approximate)
const PRIVATE = ['cart', 'wishlist', 'checkout', 'pay', 'account', 'orders', 'order', 'track']
const PRIVATE_TITLE = { cart: 'Your cart', wishlist: 'Your wishlist', checkout: 'Checkout', pay: 'Payment', account: 'Your account', orders: 'Your orders', order: 'Order details', track: 'Track your order' }
const NEEDS_DATA = new Set(['product', 'category', 'policy'])
export const OG_IMAGE = '/og-image.jpg'

/* Areas the store serves / is searched from. Mixed with the brand name to build location keywords. */
export const AREAS = [
  'Kashipur', 'Jaspur', 'Bazpur', 'Rudrapur', 'Haldwani', 'Ramnagar', 'Kichha', 'Pantnagar', 'Sitarganj', 'Kathgodam',
  'Nainital', 'Dehradun', 'Haridwar', 'Roorkee', 'Moradabad', 'Rampur', 'Bareilly', 'Bijnor', 'Delhi', 'Lucknow',
  'Udham Singh Nagar', 'Uttarakhand', 'Uttar Pradesh', 'India',
]

/* AI / search crawlers that are explicitly allowed in robots.txt */
export const AI_BOTS = [
  'Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Meta-ExternalAgent', 'FacebookBot',
  'Amazonbot', 'DuckAssistBot', 'MistralAI-User', 'cohere-ai', 'YouBot', 'CCBot', 'Bytespider',
]
export const PRIVATE_PATHS = ['/api/', '/cart', '/wishlist', '/checkout', '/pay/', '/account', '/orders', '/order/', '/track']

/* ---------- small helpers ---------- */
export const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const strip = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
export const clip = (s, n) => {
  s = strip(s); if (s.length <= n) return s
  const cut = s.slice(0, n - 1), sp = cut.lastIndexOf(' ')
  return (sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, '') + '…'
}
export const absUrl = (u, origin) => (!u ? '' : /^https?:\/\//i.test(u) ? u : u.startsWith('//') ? 'https:' + u : origin + (u.startsWith('/') ? u : '/' + u))
const uniq = (a) => [...new Set(a.filter(Boolean))]
const nums = (label) => (String(label || '').match(/₹\s?[\d,]+/g) || []).map((x) => +x.replace(/[^\d]/g, '')).filter(Boolean)
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
const to24 = (s) => { const m = String(s).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i); if (!m) return ''; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return String(h).padStart(2, '0') + ':' + (m[2] || '00') }
const money = (n) => '₹' + Number(n).toLocaleString('en-IN')

/* normalise raw product rows exactly like src/lib/content.jsx does (used on the server) */
export function normalizeProducts(rows, categories) {
  const catById = Object.fromEntries((categories || []).map((x) => [x.id, x]))
  return (rows || []).filter((p) => p.active !== false).map((p) => {
    const cat = catById[p.category_id] || null
    const sizes = p.sizes != null ? p.sizes : cat?.sizes || []
    return {
      ...p, cat, sizes, sizeLabel: cat?.size_label || 'Size', imgs: p.images || [],
      priceLabel: p.price_label || (p.price != null ? money(p.price) : cat?.price_label || ''),
      catSlugs: [cat?.slug, ...(p.extra_category_ids || []).map((i) => catById[i]?.slug)].filter(Boolean),
    }
  })
}

/* ---------- context ---------- */
function ctx(site, origin) {
  const content = site.content || {}
  const c = (k, d) => (content[k] !== undefined ? content[k] : d)
  const brand = c('brand', {}), contact = c('contact', {}), social = c('social', {}), seoc = c('seo', {})
  return {
    origin, c, brand, contact, social, seoc,
    name: brand.name || 'Verma Emporium', city: brand.sub || 'Kashipur',
    cats: site.categories || [], pages: site.pages || [], P: site.products || [], ratings: site.ratings || {},
    about: c('about', {}), acc: c('product.accordions', []), tagline: brand.tagline || 'Complete Fashion for Her and Little Ones.',
  }
}
const accBody = (S, word, fb) => { const a = (S.acc || []).find((x) => String(x.title).toLowerCase().includes(word)); return strip(a ? a.body : fb) }
const phone = (S) => S.contact.phone || '9762310106'

/* ---------- routing ---------- */
export function matchRoute(path, S) {
  let p = String(path || '/').split('?')[0].split('#')[0]
  if (p.length > 1) p = p.replace(/\/+$/, '')
  const s = p.split('/').filter(Boolean)
  if (!s.length) return { kind: 'home', path: '/' }
  const [a, b, d] = s
  if (a === 'shop' && s.length === 1) return { kind: 'shop', path: '/shop' }
  if (a === 'shop' && s.length === 2) { const cat = S.cats.find((x) => x.slug === b); return cat ? { kind: 'category', cat, path: '/shop/' + cat.slug } : { kind: 'notfound', path: p } }
  if (a === 'product' && (s.length === 2 || (s.length === 3 && d === 'review'))) {
    const pr = S.P.find((x) => x.slug === b)
    return pr ? { kind: 'product', product: pr, review: s.length === 3, path: '/product/' + pr.slug } : { kind: 'notfound', path: p }
  }
  if (s.length === 1 && a === 'about') return { kind: 'about', path: '/about' }
  if (s.length === 1 && a === 'contact') return { kind: 'contact', path: '/contact' }
  if (s.length === 1 && a === 'delivery') return { kind: 'redirect', to: '/shipping' }
  if (PRIVATE.includes(a)) return { kind: 'private', key: a, path: p }
  if (s.length === 1) { const pg = S.pages.find((x) => x.slug === a); if (pg) return { kind: 'policy', page: pg, path: '/' + pg.slug } }
  return { kind: 'notfound', path: p }
}

/* ---------- 20 keywords per page: brand name  x  area names  x  product words ---------- */
export function keywordsFor(S, r) {
  const brand = S.name, city = S.city
  let topics
  if (r.kind === 'product') topics = uniq([r.product.name, r.product.cat?.name, r.product.tag])
  else if (r.kind === 'category') topics = uniq([r.cat.name, r.cat.filter_label, ...String(r.cat.tagline || '').split('·').map((x) => x.trim())])
  else topics = uniq(['ladies suits', 'sarees', 'kids wear', 'artificial jewellery', 'readymade kurtis', 'winter wear', 'designer suits', 'banarasi saree'])
  const rot = hash(r.path || '/') % AREAS.length
  const areas = [...AREAS.slice(rot), ...AREAS.slice(0, rot)].filter((a) => !['India'].includes(a))
  const out = [brand, `${brand} ${city}`, `${brand} online shopping`, `${brand} ${areas[0]}`, `${brand} ${city} Uttarakhand`]
  const T = [
    (t, a) => `${t} in ${a}`, (t, a) => `buy ${t} online ${a}`, (t, a) => `${brand} ${t} ${a}`, (t, a) => `best ${t} shop ${a}`,
    (t, a) => `${t} near ${a}`, (t, a) => `${brand} ${a}`, (t) => `${t} online India free delivery`, (t, a) => `${t} ${a} price`,
  ]
  let i = 0
  while (uniq(out).length < 20 && i < 400) { out.push(T[i % T.length](topics[i % topics.length] || 'ladies suits', areas[(i * 3 + Math.floor(i / T.length)) % areas.length])); i++ }
  return uniq(out).slice(0, 20)
}

/* ---------- FAQ (AEO). Answers come from the site's own policy texts, so they are always correct ---------- */
export function faqsFor(kind, S, cat) {
  const addr = S.contact.address_footer || S.contact.address || '', hours = S.contact.hours || ''
  const delivery = accBody(S, 'deliver', 'Free delivery across India. Delivered within 7 to 30 days, depending on your location and courier.')
  const pay = accBody(S, 'pay', 'Prepaid orders only. Cash on Delivery is not available.')
  const ret = accBody(S, 'return', 'Report any issue within 24 hours of delivery with a full unboxing video.')
  const what = S.cats.filter((x) => x.show_in_menu !== false).map((x) => x.name + (x.price_label && !/ask/i.test(x.price_label) ? ' (' + x.price_label + ')' : '')).join(', ')
  const F = {
    where: { q: `Where is ${S.name} located?`, a: `${S.name} is a fashion store at ${addr}. Store timing: ${hours}.` },
    sell: { q: `What does ${S.name} sell?`, a: `${S.name} sells ${what}. ${S.tagline}` },
    deliver: { q: `Does ${S.name} deliver across India?`, a: delivery },
    cod: { q: 'Is Cash on Delivery (COD) available?', a: `${pay} Payments are processed securely by Razorpay (UPI, cards, net banking, wallets).` },
    ret: { q: `What is the return and exchange policy of ${S.name}?`, a: ret },
    contact: { q: `How can I order or contact ${S.name}?`, a: `Message or call ${S.name} on WhatsApp ${phone(S)}, email ${S.contact.email || ''}, or order directly on this website. Visit the store at ${addr}.` },
    price: { q: 'Are the prices on the website final?', a: `Prices shown are indicative and vary by design, material and availability. Please confirm the latest price on WhatsApp ${phone(S)} before ordering.` },
  }
  if (kind === 'category' && cat) {
    return [
      { q: `What is the price range of ${cat.name} at ${S.name}?`, a: `${cat.name} at ${S.name}${cat.price_label && !/ask/i.test(cat.price_label) ? ' are priced ' + cat.price_label : ''}. ${strip(cat.description || '')} Prices vary by design and material.`.replace(/\s+/g, ' ').trim() },
      F.price, F.deliver, F.cod, F.ret,
    ]
  }
  if (kind === 'home') return [F.where, F.sell, F.deliver, F.cod, F.ret, F.contact]
  if (kind === 'shop') return [F.sell, F.price, F.deliver, F.cod, F.ret]
  if (kind === 'about') return [F.where, F.sell, F.contact]
  if (kind === 'contact') return [F.where, F.contact, F.deliver, F.cod]
  return []
}

/* ---------- JSON-LD building blocks ---------- */
function storeNode(S) {
  const o = S.origin, ct = S.contact, soc = S.social
  const street = String(ct.address || '').replace(/[,–-]?\s*Kashipur.*$/i, '').trim()
  const pin = (String(ct.address || '').match(/\b\d{6}\b/) || [''])[0]
  const [op, cl] = String(ct.hours || '10:30 AM – 8:00 PM').split(/[–-]/).map((x) => to24(x))
  const prices = S.cats.flatMap((x) => nums(x.price_label))
  const sameAs = uniq([soc.instagram ? `https://www.instagram.com/${soc.instagram}/` : '', soc.facebook_url])
  return {
    '@type': ['ClothingStore', 'LocalBusiness'], '@id': o + '/#store', name: S.name, alternateName: [`${S.name} ${S.city}`, `${S.name} Online`],
    url: o + '/', slogan: S.tagline, description: S.seoc.description || S.tagline,
    logo: { '@type': 'ImageObject', url: absUrl(S.brand.logo || '/logo.png', o), width: 420, height: 245 },
    image: [absUrl(OG_IMAGE, o), absUrl(S.brand.logo || '/logo.png', o)],
    telephone: '+91' + phone(S), email: ct.email || undefined,
    ...(prices.length ? { priceRange: `${money(Math.min(...prices))} - ${money(Math.max(...prices))}` } : {}),
    address: { '@type': 'PostalAddress', streetAddress: street, addressLocality: S.city, addressRegion: 'Uttarakhand', postalCode: pin, addressCountry: 'IN' },
    geo: { '@type': 'GeoCoordinates', latitude: GEO.lat, longitude: GEO.lng },
    hasMap: ct.map_url || undefined,
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: op || '10:30', closes: cl || '20:00' }],
    areaServed: [{ '@type': 'Country', name: 'India' }, ...['Kashipur', 'Rudrapur', 'Haldwani', 'Dehradun', 'Moradabad', 'Bareilly', 'Delhi'].map((n) => ({ '@type': 'City', name: n }))],
    currenciesAccepted: 'INR', paymentAccepted: 'UPI, Credit Card, Debit Card, Net Banking, Wallets (via Razorpay)',
    contactPoint: [{ '@type': 'ContactPoint', telephone: '+91' + phone(S), contactType: 'customer service', areaServed: 'IN', availableLanguage: ['en', 'hi'] }],
    knowsAbout: S.cats.map((x) => x.name),
    hasOfferCatalog: { '@type': 'OfferCatalog', name: `${S.name} collections`, itemListElement: S.cats.filter((x) => x.show_in_menu !== false).map((x) => ({ '@type': 'OfferCatalog', name: x.name, url: o + '/shop/' + x.slug })) },
    ...(sameAs.length ? { sameAs } : {}),
  }
}
const websiteNode = (S) => ({ '@type': 'WebSite', '@id': S.origin + '/#website', url: S.origin + '/', name: S.name, inLanguage: 'en-IN', publisher: { '@id': S.origin + '/#store' } })
const crumbs = (S, items) => ({ '@type': 'BreadcrumbList', '@id': S.origin + items[items.length - 1][1] + '#breadcrumb', itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: S.origin + p })) })
const itemList = (S, list, id) => ({ '@type': 'ItemList', '@id': id, numberOfItems: list.length, itemListElement: list.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: S.origin + '/product/' + p.slug, name: p.name, ...(p.imgs[0] ? { image: absUrl(p.imgs[0], S.origin) } : {}) })) })

function productNode(S, p) {
  const o = S.origin, url = o + '/product/' + p.slug, r = S.ratings[p.id]
  const n = nums(p.priceLabel), one = p.price != null ? Number(p.price) : null
  const common = {
    priceCurrency: 'INR', url, availability: (p.out_of_stock || (p.stock != null && Number(p.stock) <= 0)) ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', seller: { '@id': o + '/#store' },
    shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
      deliveryTime: { '@type': 'ShippingDeliveryTime', transitTime: { '@type': 'QuantitativeValue', minValue: 7, maxValue: 30, unitCode: 'DAY' } } },
    hasMerchantReturnPolicy: p.cat && p.cat.return_allowed === false
      ? { '@type': 'MerchantReturnPolicy', applicableCountry: 'IN', returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted' }
      : { '@type': 'MerchantReturnPolicy', applicableCountry: 'IN', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 1, returnMethod: 'https://schema.org/ReturnByMail', merchantReturnLink: o + '/returns' },
  }
  let offers
  if (one != null) offers = { '@type': 'Offer', price: one, ...common }
  else if (n.length) offers = n.length > 1 && Math.min(...n) !== Math.max(...n) ? { '@type': 'AggregateOffer', lowPrice: Math.min(...n), highPrice: Math.max(...n), offerCount: 1, ...common } : { '@type': 'Offer', price: n[0], ...common }
  return {
    '@type': 'Product', '@id': url + '#product', name: p.name, url, sku: String(p.sku || p.slug), mpn: String(p.sku || p.slug),
    description: productDesc(S, p), image: p.imgs.map((i) => absUrl(i, o)).slice(0, 8),
    brand: { '@type': 'Brand', name: S.name }, category: p.cat?.name || undefined,
    ...(p.sizes && p.sizes.length ? { additionalProperty: [{ '@type': 'PropertyValue', name: p.sizeLabel || 'Size', value: p.sizes.join(', ') }] } : {}),
    ...(offers ? { offers } : {}),
    ...(r && r.cnt ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: +Number(r.avg).toFixed(1), reviewCount: r.cnt, bestRating: 5, worstRating: 1 } } : {}),
  }
}
function productDesc(S, p) {
  const own = strip(p.description || '')
  const price = p.priceLabel ? ` Price ${p.priceLabel}.` : ''
  const base = own || `${p.name}${p.cat ? ' – ' + p.cat.name : ''} from ${S.name}, ${S.city}, Uttarakhand.`
  return `${base}${price} Free delivery across India. WhatsApp ${phone(S)}.`.replace(/\s+/g, ' ').trim()
}

/* ---------- visible-to-crawlers HTML (put inside #root; React replaces it when the app loads) ---------- */
function bodyHtml(S, r, seo) {
  if (r.kind === 'notfound') return '' // nothing visible first: the app decides (and never flashes a 404 while data loads)
  const o = S.origin, L = (p, t) => `<a href="${esc(o + p)}">${esc(t)}</a>`
  const plist = (list) => `<ul>${list.slice(0, 60).map((p) => `<li>${L('/product/' + p.slug, p.name)}${p.priceLabel ? ' – ' + esc(p.priceLabel) : ''}${p.cat ? ' (' + esc(p.cat.name) + ')' : ''}${p.imgs[0] ? `<br><img src="${esc(absUrl(p.imgs[0], o))}" alt="${esc(p.name)}" width="160" loading="lazy">` : ''}</li>`).join('')}</ul>`
  const nav = `<nav aria-label="Main">${[L('/', 'Home'), L('/shop', 'Shop All'), ...S.cats.filter((x) => x.show_in_menu !== false).map((x) => L('/shop/' + x.slug, x.name)), L('/about', 'About'), L('/contact', 'Contact'), ...S.pages.map((x) => L('/' + x.slug, x.footer_label || x.title))].join(' · ')}</nav>`
  const faq = seo.faqs.length ? `<section><h2>Frequently asked questions</h2>${seo.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''
  let main = ''
  if (r.kind === 'home') {
    const feat = S.P.filter((p) => p.is_featured).concat(S.P.filter((p) => p.is_new_arrival)).filter((p, i, a) => a.indexOf(p) === i)
    main = `<h1>${esc(S.name)} ${esc(S.city)} – ${esc(S.tagline)}</h1><p>${esc(seo.description)}</p>
<h2>Collections</h2><ul>${S.cats.filter((x) => x.show_in_menu !== false).map((x) => `<li>${L('/shop/' + x.slug, x.name)} – ${esc(strip(x.description || ''))} ${esc(x.price_label || '')}</li>`).join('')}</ul>
<h2>New &amp; featured styles</h2>${plist(feat.length ? feat : S.P)}${faq}`
  } else if (r.kind === 'shop' || r.kind === 'category') {
    const list = r.kind === 'shop' ? S.P : S.P.filter((p) => p.catSlugs.includes(r.cat.slug))
    main = `<h1>${esc(r.kind === 'shop' ? 'All collections' : r.cat.name)} – ${esc(S.name)}, ${esc(S.city)}</h1><p>${esc(seo.description)}</p><h2>${list.length} styles</h2>${plist(list)}${faq}`
  } else if (r.kind === 'product') {
    const p = r.product, rel = S.P.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 8)
    main = `<h1>${esc(p.name)}</h1>${p.imgs[0] ? `<img src="${esc(absUrl(p.imgs[0], o))}" alt="${esc(p.name)}" width="320">` : ''}
<p><strong>${esc(p.priceLabel)}</strong> · ${esc(p.cat ? p.cat.name : '')}${p.tag ? ' · ' + esc(p.tag) : ''}</p><p>${esc(productDesc(S, p))}</p>
${p.sizes && p.sizes.length ? `<p>${esc(p.sizeLabel)}: ${esc(p.sizes.join(', '))}</p>` : ''}
<h2>Delivery, payment &amp; returns</h2><ul><li>${esc(accBody(S, 'deliver', ''))}</li><li>${esc(accBody(S, 'pay', ''))}</li><li>${esc(accBody(S, 'return', ''))}</li></ul>
${rel.length ? `<h2>You may also like</h2>${plist(rel)}` : ''}`
  } else if (r.kind === 'about') {
    const a = S.about
    main = `<h1>${esc(a.title || S.name)} – ${esc(S.city)}</h1><p>${esc(a.lead || seo.description)}</p><ul>${(a.cards || []).map((x) => `<li><b>${esc(x.title)}:</b> ${esc(x.text)}</li>`).join('')}</ul>${a.who ? `<h2>${esc(a.who_title || 'Who we serve')}</h2><p>${esc((a.who || []).join(', '))}</p>` : ''}${faq}`
  } else if (r.kind === 'contact') {
    main = `<h1>Contact ${esc(S.name)}, ${esc(S.city)}</h1><p>${esc(seo.description)}</p>${faq}`
  } else if (r.kind === 'policy') {
    main = `<h1>${esc(r.page.title)}</h1>${(r.page.sections || []).map((s) => `<h2>${esc(s.h)}</h2><p>${esc(strip(String(s.p).replace(/\[OWNER:([^\]]*)\]/g, '$1')))}</p>`).join('')}`
  } else main = `<h1>${esc(seo.title)}</h1><p>${esc(seo.description)}</p>`
  const nap = `<footer><address>${esc(S.name)}, ${esc(S.contact.address_footer || S.contact.address || '')}. Phone/WhatsApp: <a href="tel:+91${esc(phone(S))}">${esc(phone(S))}</a>. Email: ${esc(S.contact.email || '')}. Hours: ${esc(S.contact.hours || '')}.</address>
<p>Popular searches: ${esc(seo.keywords.join(', '))}.</p></footer>`
  return `<div class="seo-fallback" style="font-family:Georgia,serif;max-width:920px;margin:0 auto;padding:24px;color:#4A3728;background:#F9F3EB"><header><a href="${esc(o)}/"><img src="${esc(absUrl(S.brand.logo || '/logo.png', o))}" alt="${esc(S.name)} logo" width="140" height="82"></a></header>${nav}<main>${main}</main>${nap}</div>`
}

/* ---------- main entry ---------- */
export function buildSeo({ path, origin, site, ready = true }) {
  const S = ctx(site, origin)
  const r = matchRoute(path, S)
  if (r.kind === 'redirect') return { redirect: r.to, status: 301, kind: 'redirect' }
  if (!ready && NEEDS_DATA.has(r.kind)) return null
  const name = S.name, city = S.city, o = origin
  const store = storeNode(S), site_ = websiteNode(S)
  let title, desc, image = absUrl(OG_IMAGE, o), imageAlt = `${name} ${city} – ${S.tagline}`, ogType = 'website', robots = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1', status = 200
  let canonicalPath = r.path || '/', graph = [store, site_], faqs = []
  const pageNode = (type, extra = {}) => ({ '@type': type, '@id': o + canonicalPath + '#webpage', url: o + canonicalPath, name: title, description: desc, inLanguage: 'en-IN', isPartOf: { '@id': o + '/#website' }, about: { '@id': o + '/#store' }, primaryImageOfPage: { '@type': 'ImageObject', url: image }, ...extra })

  switch (r.kind) {
    case 'home': {
      title = `${name} ${city} – Ladies Suits, Sarees & Kids Wear`
      desc = `Shop ladies' suits, sarees, kurtis, kids' wear & artificial jewellery at ${name}, ${city}, Uttarakhand. Free delivery across India. WhatsApp ${phone(S)}.`
      const feat = S.P.filter((p) => p.is_featured || p.is_new_arrival)
      graph.push(pageNode('WebPage'))
      if (feat.length || S.P.length) graph.push(itemList(S, feat.length ? feat : S.P, o + '/#products'))
      break
    }
    case 'shop': {
      title = `Shop Suits, Sarees, Kids Wear & Jewellery | ${name}`
      desc = `Browse every style at ${name}, ${city}: ladies' suits, readymade, sarees, winter wear, kids' wear and artificial jewellery. Free delivery across India.`
      graph.push(pageNode('CollectionPage'), crumbs(S, [['Home', '/'], ['Shop', '/shop']]), itemList(S, S.P, o + '/shop#products'))
      break
    }
    case 'category': {
      const cat = r.cat, list = S.P.filter((p) => p.catSlugs.includes(cat.slug))
      title = `Buy ${cat.name} Online in ${city} | ${name}`
      desc = clip(`${strip(cat.description || '')} ${cat.tagline ? strip(cat.tagline) + '. ' : ''}${cat.price_label && !/ask/i.test(cat.price_label) ? 'Prices ' + cat.price_label + '. ' : ''}Free delivery across India from ${name}, ${city}, Uttarakhand.`, 158)
      if (cat.image_url) image = absUrl(cat.image_url, o); else if (list[0]?.imgs[0]) image = absUrl(list[0].imgs[0], o)
      imageAlt = `${cat.name} – ${name}`
      graph.push(pageNode('CollectionPage'), crumbs(S, [['Home', '/'], ['Shop', '/shop'], [cat.name, '/shop/' + cat.slug]]), itemList(S, list, o + canonicalPath + '#products'))
      break
    }
    case 'product': {
      const p = r.product
      const suffix = ` | ${name}`
      let t = clip(p.name, 48)
      if (p.priceLabel && (t + ' – ' + p.priceLabel + suffix).length <= 64) t += ' – ' + p.priceLabel
      title = t + suffix
      desc = clip(productDesc(S, p), 158)
      if (p.imgs[0]) { image = absUrl(p.imgs[0], o); imageAlt = p.name }
      ogType = 'product'
      if (r.review) robots = 'noindex,follow'
      graph.push(productNode(S, p), crumbs(S, [['Home', '/'], ['Shop', '/shop'], ...(p.cat ? [[p.cat.name, '/shop/' + p.cat.slug]] : []), [p.name, '/product/' + p.slug]]))
      break
    }
    case 'about': {
      title = `About ${name} – Fashion Store in ${city}, Uttarakhand`
      desc = clip(`${S.about.lead || S.tagline} Visit ${name} at ${S.contact.address_footer || city}.`, 158)
      graph.push(pageNode('AboutPage'), crumbs(S, [['Home', '/'], ['About', '/about']]))
      break
    }
    case 'contact': {
      title = `Contact ${name} ${city} – Call & WhatsApp ${phone(S)}`
      desc = clip(`Visit ${name} at ${S.contact.address_footer || S.contact.address}. Open ${S.contact.hours}. Call or WhatsApp ${phone(S)}, email ${S.contact.email}.`, 158)
      graph.push(pageNode('ContactPage'), crumbs(S, [['Home', '/'], ['Contact', '/contact']]))
      break
    }
    case 'policy': {
      const pg = r.page, first = strip(((pg.sections || []).find((s) => s.p && s.h !== 'Last updated') || {}).p || '')
      title = `${pg.title} | ${name}`
      desc = clip(`${pg.title} of ${name}, ${city}. ${first}`, 158)
      graph.push(pageNode('WebPage'), crumbs(S, [['Home', '/'], [pg.title, '/' + pg.slug]]))
      break
    }
    case 'private': {
      title = `${PRIVATE_TITLE[r.key] || 'Account'} | ${name}`; desc = `${name} – ${S.tagline}`; robots = 'noindex,nofollow'; graph = []; canonicalPath = '/' + r.key
      break
    }
    default: {
      title = `Page not found | ${name}`; desc = `This page could not be found. Browse the ${name} collection.`; robots = 'noindex,nofollow'; graph = []; status = 404; canonicalPath = '/'
    }
  }
  const keywords = keywordsFor(S, r.kind === 'private' || r.kind === 'notfound' ? { ...r, kind: 'home', path: r.path || '/' } : r)
  const seo = {
    kind: r.kind, status, title, description: desc, keywords, robots, canonical: o + (canonicalPath === '/' ? '/' : canonicalPath), image, imageAlt, ogType, faqs,
    managesTitle: !['private', 'notfound'].includes(r.kind), indexable: robots.startsWith('index'),
  }
  seo.tags = headTags(S, seo, r, graph)
  seo.body = bodyHtml(S, r, seo)
  return seo
}

/* ---------- <head> tags (30+ per page) ---------- */
function headTags(S, seo, r, graph) {
  const o = S.origin, m = (name, content) => ({ tag: 'meta', attrs: { name, content } }), og = (p, content) => ({ tag: 'meta', attrs: { property: p, content } })
  const T = [
    m('description', seo.description), m('keywords', seo.keywords.join(', ')), m('robots', seo.robots), m('googlebot', seo.robots), m('bingbot', seo.robots),
    { tag: 'link', attrs: { rel: 'canonical', href: seo.canonical } },
    { tag: 'link', attrs: { rel: 'alternate', hreflang: 'en-IN', href: seo.canonical } },
    { tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: seo.canonical } },
    { tag: 'link', attrs: { rel: 'alternate', type: 'text/plain', href: o + '/llms.txt', title: `${S.name} – information for AI assistants` } },
    og('og:type', seo.ogType), og('og:site_name', S.name), og('og:title', seo.title), og('og:description', seo.description), og('og:url', seo.canonical),
    og('og:image', seo.image), og('og:image:secure_url', seo.image), og('og:image:alt', seo.imageAlt), og('og:locale', 'en_IN'),
    m('twitter:card', 'summary_large_image'), m('twitter:title', seo.title), m('twitter:description', seo.description), m('twitter:image', seo.image), m('twitter:image:alt', seo.imageAlt),
    m('geo.region', 'IN-UT'), m('geo.placename', `${S.city}, Uttarakhand, India`), m('geo.position', `${GEO.lat};${GEO.lng}`), m('ICBM', `${GEO.lat}, ${GEO.lng}`),
    m('author', S.name), m('publisher', S.name), m('copyright', S.name), m('application-name', S.name), m('apple-mobile-web-app-title', S.name), m('rating', 'general'), m('language', 'English'), m('distribution', 'global'),
  ]
  if (seo.image === o + OG_IMAGE) T.push(og('og:image:width', '1200'), og('og:image:height', '630'), og('og:image:type', 'image/jpeg'))
  if (r.kind === 'product') {
    const p = r.product, n = nums(p.priceLabel), price = p.price != null ? Number(p.price) : n[0]
    if (price != null) T.push(og('product:price:amount', String(price)), og('product:price:currency', 'INR'), m('twitter:label1', 'Price'), m('twitter:data1', p.priceLabel || money(price)))
    T.push(og('product:availability', (p.out_of_stock || (p.stock != null && Number(p.stock) <= 0)) ? 'out of stock' : 'in stock'), og('product:condition', 'new'), og('product:brand', S.name), og('product:retailer_item_id', String(p.sku || p.slug)), m('twitter:label2', 'Delivery'), m('twitter:data2', 'Free across India'))
    if (p.cat) T.push(og('product:category', p.cat.name))
    if (p.updated_at || p.created_at) T.push(og('og:updated_time', new Date(p.updated_at || p.created_at).toISOString()))
    ;(p.imgs || []).slice(1, 4).forEach((i) => T.push(og('og:image', absUrl(i, o))))
  }
  if (graph.length) T.push({ json: { '@context': 'https://schema.org', '@graph': graph } })
  return T
}

/* ---------- serialise tags for the server ---------- */
export const tagsToHtml = (tags) => tags.map((t) => (t.json
  ? `<script type="application/ld+json" data-seo="1">${JSON.stringify(t.json).replace(/</g, '\\u003c')}</script>`
  : `<${t.tag} ${Object.entries(t.attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')} data-seo="1">`)).join('\n')
