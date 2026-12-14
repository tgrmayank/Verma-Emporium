/* Razorpay calls this even if the customer has closed the website. */
import { db, json, Bad, handle, gateway, rzp, applyPayment, hmacOk } from './_lib.js'

export const POST = handle(async (request) => {
  const raw = await request.text()
  const sb = db()
  const g = await gateway(sb) // works even when the gateway is switched off, so late payments are not lost
  if (!g?.webhook_secret || !hmacOk(g.webhook_secret, raw, request.headers.get('x-razorpay-signature'))) throw new Bad('bad signature', 401)
  const p = JSON.parse(raw).payload?.payment?.entity
  if (!p?.id || !p.order_id) return json({ ok: true })
  const { data: a, error } = await sb.from('razorpay_orders').select('*').eq('rzp_order_id', p.order_id).maybeSingle()
  if (error) throw error
  if (!a) return json({ ok: true })
  // read the latest state from Razorpay: events can arrive twice or out of order
  await applyPayment(sb, g, a, await rzp(g, `/payments/${p.id}`))
  return json({ ok: true }) // any error above returns 500, so Razorpay sends the event again
})
