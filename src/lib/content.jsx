import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { supabase } from './supabase'
import DEF from '../data/defaults.json'
import ICONS from '../data/icons.json'
import { fill } from './format'

const Ctx = createContext(null)
export const useSite = () => useContext(Ctx)

const byKey = (rows, f = (r) => r.value) => Object.fromEntries((rows || []).map((r) => [r.key, f(r)]))
const ok = (r) => (r && !r.error && Array.isArray(r.data) ? r.data : null)

export function SiteProvider({ children }) {
  const [db, setDb] = useState({})
  const [products, setProducts] = useState([])
  const [ratings, setRatings] = useState({})
  const [ready, setReady] = useState(!supabase)

  const load = useCallback(async () => {
    if (!supabase) return
    const q = (t, f = (x) => x) => f(supabase.from(t).select('*')).then((r) => r, () => null)
    const [content, texts, icons, cats, pages, coupons, pay, states, markets, mitems, prods, rat] = await Promise.all([
      q('site_content'), q('site_texts'), q('site_icons'),
      q('categories', (x) => x.order('sort_order')), q('pages', (x) => x.order('sort_order')),
      q('coupons'), q('payment_methods', (x) => x.order('sort_order')), q('states', (x) => x.order('sort_order')),
      q('markets', (x) => x.order('sort_order')), q('market_items', (x) => x.order('sort_order')),
      q('products', (x) => x.order('sort_order').order('created_at', { ascending: false })),
      q('product_ratings'),
    ])
    const d = {}
    if (ok(content)) d.content = byKey(ok(content))
    if (ok(texts)) d.texts = byKey(ok(texts))
    if (ok(icons)) d.icons = byKey(ok(icons), (r) => ({ mode: r.mode, vb: r.view_box, sw: r.stroke_width, body: r.body }))
    if (ok(cats)?.length) d.categories = ok(cats)
    if (ok(pages)?.length) d.pages = ok(pages)
    if (ok(coupons)) d.coupons = ok(coupons)
    if (ok(pay)?.length) d.pay = ok(pay)
    if (ok(states)?.length) d.states = ok(states)
    if (ok(markets)?.length) d.markets = ok(markets).map((m) => ({ ...m, items: (ok(mitems) || []).filter((i) => i.market_id === m.id) }))
    setDb(d)
    setProducts(ok(prods) || [])
    setRatings(Object.fromEntries((ok(rat) || []).map((r) => [r.product_id, { avg: +r.avg_rating, cnt: r.review_count }])))
    setReady(true)
  }, [])
  useEffect(() => { load() }, [load])

  const value = useMemo(() => {
    const content = { ...DEF.content, ...(db.content || {}) }
    const texts = db.texts || {}
    const icons = { ...ICONS, ...(db.icons || {}) }
    const categories = (db.categories || DEF.categories).filter((c) => c.active !== false).map((c) => ({ ...c, sizes: c.sizes || [] }))
    const pages = db.pages || DEF.pages
    const coupons = (db.coupons || []).filter((c) => c.active !== false)
    const pay = db.pay || DEF.paymentMethods
    const states = db.states || DEF.states
    const markets = db.markets || DEF.markets
    const c = (k, d) => (content[k] !== undefined ? content[k] : d)
    const t = (k, fb, vars) => fill(texts[k] != null ? texts[k] : fb, vars)
    const catBySlug = Object.fromEntries(categories.map((x) => [x.slug, x]))
    const catById = Object.fromEntries(categories.map((x) => [x.id, x]))
    // normalised products (same shape the original site used)
    const P = products.filter((p) => p.active !== false).map((p) => {
      const cat = catById[p.category_id] || null
      const sizes = p.sizes != null ? p.sizes : cat?.sizes || []
      return {
        ...p, cat, sizes, sizeLabel: cat?.size_label || 'Size', imgs: p.images || [],
        priceLabel: p.price_label || (p.price != null ? '₹' + Number(p.price).toLocaleString('en-IN') : cat?.price_label || ''),
        catSlugs: [cat?.slug, ...(p.extra_category_ids || []).map((i) => catById[i]?.slug)].filter(Boolean),
      }
    })
    const byId = Object.fromEntries(P.map((p) => [p.id, p]))
    const bySlug = Object.fromEntries(P.map((p) => [p.slug, p]))
    return { content, c, t, icons, categories, pages, coupons, pay, states, markets, P, byId, bySlug, catBySlug, catById, ratings, ready, reload: load }
  }, [db, products, ratings, ready, load])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
