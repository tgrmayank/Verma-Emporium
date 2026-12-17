export const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const cleanPh = (v) => String(v || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
export const fmtD = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const money = (n) => '₹' + Number(n).toLocaleString('en-IN')
export const fill = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : '')) : s)
export const wa = (num, text) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`
export const STAGES = ['payment_pending', 'confirmed', 'packed', 'shipped', 'delivered']
export const fmtDT = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const rowToOrder = (o) => ({
  id: o.id, phone: o.phone, acct: o.acct_phone, date: o.created_at, status: o.status, total: o.total, subtotal: o.subtotal, discount: o.discount,
  courier: o.courier, awb: o.awb, eta: o.eta, deliveredAt: o.delivered_at, pay: o.pay_method, addr: o.address,
  coupon: o.coupon_code ? { code: o.coupon_code, t: o.coupon_title } : null,
  items: (o.order_items || []).map((i) => ({ n: i.name, q: i.qty, s: i.size || '', pid: i.product_id, price: i.price ?? i.unit_price ?? null })),
  own: true, payStatus: o.payment_status, location: o.current_location, message: o.status_message,
  events: (o.order_events || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
  returns: (o.return_requests || []).map((r) => ({ ...r, events: (r.return_events || []).slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at)) })).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
})
