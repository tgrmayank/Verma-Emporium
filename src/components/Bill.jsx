import { money } from '../lib/format'
import { useSite } from '../lib/content'

/* Price breakdown. rows: [{ name, q, price }]; price null = not fixed yet */
export default function Bill({ rows, subtotal, discount, total, code }) {
  const show = (n) => (n == null ? 'To be confirmed' : money(n))
  return (
    <div style={{ width: '100%', textAlign: 'left' }}>
      {rows.map((r, i) => (
        <div className="ck-rw" key={i}><span>{r.name} × {r.q}</span><b>{show(r.price == null ? null : r.price * r.q)}</b></div>))}
      <div className="ck-rw t"><span>Subtotal</span><b>{show(subtotal)}</b></div>
      {discount > 0 ? <div className="ck-rw"><span>Coupon discount{code ? ` (${code})` : ''}</span><b className="fr">− {money(discount)}</b></div> : null}
      <div className="ck-rw"><span>Delivery</span><b className="fr">Free</b></div>
      <div className="ck-rw t"><span><strong>Total payable</strong></span><b style={{ fontSize: 18 }}>{show(total)}</b></div>
    </div>)
}

/* bill of a saved order: totals come from the server */
export function OrderBill({ o }) {
  const { byId } = useSite()
  const rows = o.items.map((x) => { const p = x.price ?? byId[x.pid]?.price; return { name: x.n, q: +x.q || 1, price: p == null ? null : Number(p) } })
  return <Bill rows={rows} subtotal={o.subtotal} discount={Number(o.discount) || 0} total={o.total} code={o.coupon?.code} />
}
