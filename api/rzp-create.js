import { db, json, Bad, handle, gateway, rzp, ownOrder, attemptsFor, reconcile, expireOrder, ageMin, PAY_MINUTES } from './_lib.js'

export const POST = handle(async (request) => {
  const sb = db()
  const { order } = await ownOrder(sb, request)
  const g = await gateway(sb)
  if (order.payment_status === 'paid') return json({ state: 'paid' })
  if (order.status !== 'payment_pending') throw new Bad('This order cannot be paid.', 409)

  // 30 minute rule: late and unpaid orders are cancelled here (after asking Razorpay once more)
  const ex = await expireOrder(sb, g, order)
  if (ex === 'expired') throw new Bad('The 30 minute payment time is over, so this order was cancelled. Please place a new order.', 409)
  if (ex !== 'open') return json({ state: ex })
  if (ageMin(order) > PAY_MINUTES - 3) throw new Bad('Payment time is almost over. Please place a new order.', 409) // no payment can start right before the cancel time
  if (!g?.enabled || !g.key_id || !g.key_secret) throw new Bad('Online payment is switched off right now. Please contact us on WhatsApp.', 409)

  // 1) already paid or in process? then never open a second payment
  const attempts = await attemptsFor(sb, order.id)
  const seen = await reconcile(sb, g, attempts)
  if (['paid', 'pending', 'review'].includes(seen)) return json({ state: seen })

  // 2) amount comes only from the database
  const amount = Math.round(Number(order.total) * 100)
  if (!Number.isFinite(amount) || amount < 100) throw new Bad('Your order amount is not confirmed yet.', 409)

  // 3) one Razorpay order per shop order (Razorpay accepts only one successful payment on it)
  let a = attempts.find((x) => x.active)
  if (a && (a.amount !== amount || a.key_id !== g.key_id)) {
    const { error } = await sb.from('razorpay_orders').update({ active: false }).eq('rzp_order_id', a.rzp_order_id)
    if (error) throw error
    a = null
  }
  if (!a) {
    const r = await rzp(g, '/orders', { amount, currency: 'INR', receipt: String(order.id).slice(0, 40), notes: { order_id: String(order.id) }, payment_capture: 1 })
    a = { rzp_order_id: r.id, order_id: String(order.id), key_id: g.key_id, amount }
    const { error } = await sb.from('razorpay_orders').insert(a)
    if (error) { // second tap won the race: use that one
      a = (await attemptsFor(sb, order.id)).find((x) => x.active)
      if (!a) throw error
    }
  }
  return json({ state: seen, keyId: g.key_id, rzpOrderId: a.rzp_order_id, amount: a.amount, phone: order.phone || '' })
})
