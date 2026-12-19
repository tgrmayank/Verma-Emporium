import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'
import { Icon, Img, EmptyState, useBar, useToast } from '../components/ui'
import { usePageTitle } from '../lib/hooks'

export default function Cart() {
  const { t, byId, P, refreshStock } = useSite()
  const { cart, setCart, wish, setWish } = useStore()
  const toast = useToast()
  usePageTitle(t('cart.title', 'Your cart'))
  const rows = cart.map((x, k) => ({ x, k, p: byId[x.id] })).filter((r) => r.p)
  const n = rows.reduce((a, r) => a + r.x.q, 0)
  useEffect(() => { refreshStock() }, []) // eslint-disable-line
  /* stock is counted per product (all sizes together) */
  const tot = {}; rows.forEach((r) => { tot[r.p.id] = (tot[r.p.id] || 0) + r.x.q })
  const bad = (p) => p.soldOut ? t('cart.sold_out', 'Sold out. Please remove it to continue.') : p.left != null && tot[p.id] > p.left ? t('cart.only_left', 'Only {n} left. Please reduce the quantity.', { n: p.left }) : ''
  const blocked = rows.some((r) => bad(r.p))
  const stop = () => toast(t('cart.fix_stock', 'Some items are not available in the chosen quantity. Please update your cart.'))
  useBar(!rows.length
    ? [{ t: t('common.browse', 'Browse collection'), i: <Icon n="ic.bag" s={18} />, to: '/shop', pri: 1 }]
    : [{ t: t('common.shop_more', 'Shop more'), i: <Icon n="ph.arrow-left" s={18} />, to: '/shop', cls: 'gl' }, blocked ? { t: t('cart.checkout', 'Checkout'), i: <Icon n="ck.next" s={18} />, fn: stop, pri: 1 } : { t: t('cart.checkout', 'Checkout'), i: <Icon n="ck.next" s={18} />, to: '/checkout', pri: 1 }])

  if (!rows.length) return (
    <div className="w kt"><div className="kt-hd"><div><span className="cap">{t('cart.cap', 'Shopping cart')}</span><h1>{t('cart.title', 'Your cart')}</h1></div></div>
      <EmptyState k="bag" title={t('cart.empty_title', 'Your cart is empty')} text={t('cart.empty_text', 'Add something you love and it will wait for you here.')}><Link className="btn s" to="/shop">{t('common.browse', 'Browse collection')}</Link></EmptyState></div>
  )
  const setQ = (k, d) => setCart(cart.map((x, i) => (i === k ? { ...x, q: Math.max(1, Math.min(20, x.q + d)) } : x)))
  const remove = (k) => { const old = cart; setCart(cart.filter((_, i) => i !== k)); toast(t('cart.removed', 'Removed from cart'), { label: t('common.undo', 'Undo'), fn: () => setCart(old) }) }
  const later = (k) => { const it = cart[k]; setCart(cart.filter((_, i) => i !== k)); if (!wish.includes(it.id)) setWish([...wish, it.id]); toast(t('cart.saved_wish', 'Saved to wishlist'), { to: '/wishlist', label: t('common.view', 'View') }) }
  const clear = () => { const old = cart; setCart([]); toast(t('cart.cleared', 'Cart cleared'), { label: t('common.undo', 'Undo'), fn: () => setCart(old) }) }
  return (
    <div className="w kt">
      <div className="kt-hd">
        <div><span className="cap">{t('cart.cap', 'Shopping cart')}</span><h1>{t('cart.title', 'Your cart')}</h1></div>
        <div className="kt-hr"><span className="kt-n">{n} {n === 1 ? t('cart.piece', 'piece') : t('cart.pieces', 'pieces')}</span><button type="button" className="kt-clr" onClick={clear}>{t('cart.clear', 'Clear cart')}</button></div>
      </div>
      <div className="kt-grid">
        <div className="kt-list">
          <p className="kt-note"><Icon n="ph.truck" s={20} /><span>{t('cart.note', 'Free delivery across India. Prepaid orders only.')}</span></p>
          {rows.map(({ x, k, p }) => (
            <article className={'kt-it' + (p.soldOut ? ' so' : '')} key={k}>
              <Link className="kt-img" to={'/product/' + p.slug} aria-label={p.name}><Img src={p.imgs[0]} i={P.indexOf(p)} alt={p.name} /></Link>
              <div className="kt-b">
                <span className="kt-c">{p.tag}</span>
                <h3><Link to={'/product/' + p.slug}>{p.name}</Link></h3>
                {x.s ? <div><span className="kt-pill">{p.sizeLabel} {x.s}</span></div> : null}
                <p className="kt-p">{p.priceLabel}</p>
                {bad(p) ? <span className="kt-bad" role="alert">{bad(p)}</span> : null}
                <div className="kt-r">
                  <div className="kq" role="group" aria-label="Quantity">
                    <button type="button" aria-label="Decrease quantity" disabled={x.q <= 1} onClick={() => setQ(k, -1)}><Icon n="ph.minus" s={16} /></button>
                    <output aria-live="polite">{x.q}</output>
                    <button type="button" aria-label="Increase quantity" disabled={x.q >= 20 || (p.left != null && tot[p.id] >= p.left)} onClick={() => setQ(k, 1)}><Icon n="ph.plus" s={16} /></button>
                  </div>
                  <div className="kt-act">
                    <button type="button" onClick={() => later(k)}><Icon n="ph.heart" s={18} /><span>{t('cart.save_later', 'Save for later')}</span></button>
                    <button type="button" className="dl" aria-label={`Remove ${p.name}`} onClick={() => remove(k)}><Icon n="ph.trash" s={18} /><span>{t('common.remove', 'Remove')}</span></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
        <aside className="kt-sum" aria-label="Order summary">
          <h2>{t('cart.summary', 'Order summary')}</h2>
          <div className="kt-row"><span>{t('cart.styles', 'Styles')}</span><b>{rows.length}</b></div>
          <div className="kt-row"><span>{t('cart.pieces_label', 'Pieces')}</span><b>{n}</b></div>
          <div className="kt-row"><span>{t('cart.delivery', 'Delivery')}</span><b className="fr">{t('cart.delivery_val', 'Free across India')}</b></div>
          <div className="kt-row"><span>{t('cart.payment', 'Payment')}</span><b>{t('cart.payment_val', 'Prepaid by UPI')}</b></div>
          {blocked ? <button type="button" className="btn s kt-go off" onClick={stop}>{t('cart.proceed', 'Proceed to checkout')}</button> : <Link className="btn s kt-go" to="/checkout">{t('cart.proceed', 'Proceed to checkout')}</Link>}
          <div className="kt-trust">
            <Link to="/shipping"><Icon n="ph.truck" s={22} /><span>{t('cart.trust1', 'Free delivery')}</span></Link>
            <Link to="/payment"><Icon n="ph.seal-check" s={22} /><span>{t('cart.trust2', 'Secure payment')}</span></Link>
            <Link to="/returns"><Icon n="ph.arrow-counter-clockwise" s={22} /><span>{t('cart.trust3', 'Returns policy')}</span></Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
