/* Courier tracking updates (webhook). URL me "shiprocket / sr / kr" nahi hona chahiye, isliye ye naam. */
import { timingSafeEqual } from 'node:crypto'
import { db, json, handle } from './_lib.js'

const RANK = { confirmed: 1, packed: 2, shipped: 3, out_for_delivery: 4, delivered: 5 }
const MAP = {
  'AWB ASSIGNED': 'packed', 'PICKUP SCHEDULED': 'packed', 'PICKUP GENERATED': 'packed', 'MANIFEST GENERATED': 'packed', 'OUT FOR PICKUP': 'packed',
  'PICKED UP': 'shipped', SHIPPED: 'shipped', 'IN TRANSIT': 'shipped', 'REACHED AT DESTINATION HUB': 'shipped',
  'OUT FOR DELIVERY': 'out_for_delivery', DELIVERED: 'delivered',
}
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return y.length > 0 && x.length === y.length && timingSafeEqual(x, y) }
const must = ({ data, error }) => { if (error) throw error; return data }

export const POST = handle(async (request) => {
  const sb = db()
  const g = must(await sb.from('shipping_gateway').select('webhook_token').eq('id', 1).maybeSingle())
  if (!same(request.headers.get('x-api-key'), g?.webhook_token)) return json({ error: 'unauthorized' }, 401)

  const p = await request.json().catch(() => ({}))
  const awb = String(p.awb || ''), srId = String(p.sr_order_id || '')

  // sirf wahi order jo hamare system se bheja gaya, ya jisme ye AWB daala gaya
  let ship = null
  if (awb) ship = must(await sb.from('shipments').select('*').eq('awb', awb).limit(1))[0]
  if (!ship && srId) ship = must(await sb.from('shipments').select('*').eq('sr_order_id', srId).limit(1))[0]
  let order = null
  if (ship) order = must(await sb.from('orders').select('*').eq('id', ship.order_id).maybeSingle())
  else if (awb) order = must(await sb.from('orders').select('*').eq('awb', awb).limit(1))[0]
  if (!order) return json({ ok: true })

  // purane AWB (cancel ho chuka) ka update ignore
  if (ship?.awb && awb && ship.awb !== awb) return json({ ok: true })

  const raw = String(p.current_status || p.shipment_status || '').trim().toUpperCase().replace(/[_-]+/g, ' ')
  if (ship) must(await sb.from('shipments').update({ last_status: raw, awb: awb || ship.awb, courier: p.courier_name || ship.courier, updated_at: new Date().toISOString() }).eq('order_id', ship.order_id))

  // delivered / cancelled lock hain; unpaid order ko chhedna nahi
  if (['delivered', 'cancelled', 'payment_pending'].includes(order.status)) return json({ ok: true })

  const patch = {}
  const next = MAP[raw]
  if (next && RANK[next] > (RANK[order.status] || 0)) patch.status = next
  if (awb) patch.awb = awb
  if (p.courier_name) patch.courier = String(p.courier_name).slice(0, 60)
  const loc = Array.isArray(p.scans) && p.scans.length ? p.scans[p.scans.length - 1].location : ''
  if (loc) patch.current_location = String(loc).slice(0, 80)
  if (/^\d{4}-\d{2}-\d{2}/.test(p.etd || '')) patch.eta = p.etd.slice(0, 10)
  if (raw.startsWith('RTO')) patch.status_message = 'Parcel is being returned to the store. Please contact us.'
  else if (raw === 'UNDELIVERED') patch.status_message = 'Delivery attempt failed. The courier will try again.'

  if (Object.keys(patch).some((k) => String(order[k] ?? '').slice(0, 80) !== String(patch[k]))) must(await sb.from('orders').update(patch).eq('id', order.id))
  return json({ ok: true })
})
