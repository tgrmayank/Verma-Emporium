import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'
import { Icon, Html, Stars, WaIcon, useBar, useToast, fly, bump } from '../components/ui'
import Gallery from '../components/Gallery'
import Reviews from '../components/Reviews'
import { ProductCard } from '../components/Cards'
import { usePageTitle } from '../lib/hooks'
import NotFound from './NotFound'

function ShareSheet({ p, onClose }) {
  const { t, c } = useSite()
  const [copied, setCopied] = useState('')
  const url = location.href, text = `${p.name} (${p.priceLabel}) at ${c('brand', {}).name}`
  const u = encodeURIComponent(url), tx = encodeURIComponent(text), all = encodeURIComponent(text + '\n' + url)
  const A = ({ cls, href, icon, label }) => <a className={cls} href={href} target="_blank" rel="noopener" onClick={() => setTimeout(onClose, 0)}><i>{icon}</i>{label}</a>
  return (
    <div id="shs" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="shb" role="dialog" aria-modal="true" aria-label="Share product">
        <div className="sht"><b>{t('share.title', 'Share')}</b><button type="button" id="shx" aria-label="Close" onClick={onClose}><Icon n="sh.x" s={24} bare /></button></div>
        <p>{p.name}</p>
        <div className="shg">
          <A cls="w" href={`https://wa.me/?text=${all}`} icon={<WaIcon s={26} />} label="WhatsApp" />
          <A cls="t" href={`https://t.me/share/url?url=${u}&text=${tx}`} icon={<Icon n="sh.telegram-logo" s={24} bare />} label="Telegram" />
          <A cls="f" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} icon={<Icon n="sh.facebook-logo" s={24} bare />} label="Facebook" />
          <A cls="m" href={`mailto:?subject=${encodeURIComponent(p.name)}&body=${all}`} icon={<Icon n="sh.envelope-simple" s={24} bare />} label={t('share.email', 'Email')} />
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(t('share.copied', 'Copied')) } catch { setCopied(t('share.not_allowed', 'Not allowed')) } }}><i><Icon n="sh.link" s={24} bare /></i><span>{copied || t('share.copy', 'Copy link')}</span></button>
        </div>
      </div>
    </div>
  )
}

export default function Product({ review }) {
  const { slug } = useParams()
  const { t, c, bySlug, P, ready, ratings, refreshStock } = useSite()
  const { cart, setCart, wish, setWish } = useStore()
  const toast = useToast()
  const p = bySlug[slug]
  const [size, setSize] = useState('')
  const [q, setQ] = useState(1)
  const [added, setAdded] = useState(false)
  const [share, setShare] = useState(false)
  const busy = useRef(false), szRef = useRef(), pdRef = useRef()
  usePageTitle(p ? p.name : '', 'short')
  useEffect(() => { setSize(''); setQ(1) }, [slug])
  useEffect(() => { refreshStock() }, [slug]) // eslint-disable-line
  useEffect(() => { if (review) setTimeout(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }), 250) }, [review, slug])

  const liked = p ? wish.includes(p.id) : false
  const toggleWish = (btn) => {
    const on = !liked; setWish(on ? [...wish, p.id] : wish.filter((x) => x !== p.id))
    if (on) { bump(btn); bump(document.getElementById('wl')) }
    toast(on ? t('product.saved', 'Saved to wishlist') : t('product.removed', 'Removed from wishlist'), on ? { to: '/wishlist', label: t('common.view', 'View') } : null)
  }
  const addCart = () => {
    if (p.soldOut) { toast(t('product.sold_out_msg', 'Sorry, this product is sold out.')); return }
    const inCart = cart.filter((x) => x.id === p.id).reduce((a, x) => a + x.q, 0)
    if (p.left != null && inCart + q > p.left) { toast(p.left - inCart > 0 ? t('product.only_left', 'Only {n} left in stock', { n: p.left }) : t('product.max_in_cart', 'You already have all available pieces in your cart')); return }
    if (p.sizes.length && !size) { szRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); bump(szRef.current); toast(t('product.pick_size', 'Please choose {what} first', { what: p.sizeLabel === 'Age' ? t('product.an_age', 'an age') : t('product.a_size', 'a size') })); return }
    if (busy.current) return; busy.current = true
    const old = cart.find((x) => x.id === p.id && x.s === size)
    setCart(old ? cart.map((x) => (x === old ? { ...x, q: Math.min(20, x.q + q) } : x)) : [...cart, { id: p.id, s: size, q }])
    setAdded(true)
    fly(pdRef.current?.querySelector('.gt>.ph'), document.getElementById('cl'), () => { bump(document.getElementById('cl')); toast(t('product.added', 'Added to cart'), { to: '/cart', label: t('product.view_cart', 'View cart') }) })
    setTimeout(() => { busy.current = false; setAdded(false) }, 1600)
  }
  useBar(p ? [
    { id: 'bw', t: liked ? t('product.wishlisted', 'Wishlisted') : t('product.wishlist', 'Wishlist'), i: <Icon n={liked ? 'ph.heartf' : 'ph.heart'} s={22} />, pressed: liked, fn: toggleWish },
    { id: 'bc', cls: added ? 'ok' : '', t: p.soldOut ? t('product.sold_out', 'Sold out') : added ? t('product.added_short', 'Added') : t('product.add', 'Add to Cart'), i: <Icon n={added ? 'ph.check' : 'ph.cart'} s={22} />, fn: addCart, disabled: !!p.soldOut },
  ] : null)

  if (!p) return ready ? <NotFound /> : null
  const idx = P.indexOf(p), cat = p.cat
  const rel = P.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 4)
  const r = ratings[p.id]
  const contact = c('contact', {})
  const maxQ = p.left != null ? Math.max(1, Math.min(20, p.left)) : 20
  return (
    <>
      <div className="w">
        <nav className="bc" aria-label="Breadcrumb"><Link to="/">{t('common.home', 'Home')}</Link><span>/</span>{cat ? <Link to={'/shop/' + cat.slug}>{cat.name}</Link> : <Link to="/shop">{t('menu.shop_all', 'Shop All')}</Link>}</nav>
        <div className="pd" id="pd" ref={pdRef}>
          <div className="gal">
            <button type="button" id="psh" aria-label="Share this product" onClick={async () => {
              if (navigator.share) { try { await navigator.share({ title: p.name, text: p.name, url: location.href }); return } catch (e) { if (e.name === 'AbortError') return } }
              setShare(true) }}><Icon n="ph.share" s={18} bare /><span>{t('share.title', 'Share')}</span></button>
            <Gallery p={p} pi={idx} />
          </div>
          <div>
            <span className="cap">{p.tag}</span><h1>{p.name}</h1>
            <button type="button" className={'rt-l' + (r ? '' : ' none')} onClick={() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' })}>
              {r ? <><Stars v={r.avg} /><b>{r.avg.toFixed(1)}</b><span>{r.cnt} {r.cnt === 1 ? t('rv.review', 'review') : t('rv.reviews', 'reviews')}</span></> : <><Stars v={0} /><span>{t('rv.none_title', 'No reviews yet')}</span></>}
            </button>
            <div className="p">{p.priceLabel}</div>
            <p className="nt2">{t('product.price_note', 'Final price depends on design and material.')}</p>
            {p.description ? <p style={{ marginTop: 12 }}>{p.description}</p> : null}
            {p.soldOut ? (
              <div className="sld" role="status"><b>{t('product.sold_out', 'Sold out')}</b><span>{t('product.sold_out_text', 'This piece is not available right now. Ask us on WhatsApp and we will tell you when it is back.')}</span>
                <a className="btn" target="_blank" rel="noopener" href={`https://wa.me/${contact.wa}?text=${encodeURIComponent(t('product.sold_out_wa', 'Hello, is {name} coming back in stock?', { name: p.name }))}`}><WaIcon s={16} />{t('common.ask_whatsapp', 'Ask on WhatsApp')}</a></div>
            ) : null}
            {!p.soldOut && p.left != null && p.left <= 5 ? <span className="lowst" role="status">{t('product.only_left', 'Only {n} left in stock', { n: p.left })}</span> : null}
            {!p.soldOut && p.sizes.length ? (
              <div className="op"><span className="cap">{p.sizeLabel === 'Age' ? t('product.age', 'Age') : t('product.size', 'Size')}</span>
                <div className="sz" id="sz" ref={szRef}>{p.sizes.map((x) => <button key={x} aria-pressed={size === x} onClick={() => setSize(x)}>{x}</button>)}</div></div>) : null}
            {!p.soldOut ? <div className="op"><span className="cap">{t('product.quantity', 'Quantity')}</span><br />
              <div className="qt"><button aria-label="Decrease quantity" onClick={() => setQ(Math.max(1, q - 1))}>−</button><output>{Math.min(q, maxQ)}</output><button aria-label="Increase quantity" onClick={() => setQ(Math.min(maxQ, q + 1))}>+</button></div></div> : null}
            <div className="pbt"><a className="btn" href={`tel:+91${contact.phone}`}><Icon n="ic.phone" s={16} />{t('product.call', 'Call the store')}</a></div>
            {c('product.accordions', []).map((d, i) => <details key={i}><summary><Icon n={d.icon} s={18} />{d.title}</summary><Html as="p" html={d.body} /></details>)}
          </div>
        </div>
      </div>
      <Reviews p={p} autoOpen={review} />
      {rel.length ? <section><div className="w"><div className="hd"><h2 className="it">{t('product.related', 'You may also like')}</h2></div><div className="gr">{rel.map((x) => <ProductCard key={x.id} p={x} i={P.indexOf(x)} />)}</div></div></section> : null}
      {share ? <ShareSheet p={p} onClose={() => setShare(false)} /> : null}
    </>
  )
}
