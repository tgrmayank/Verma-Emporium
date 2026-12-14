/* Daily safety net (Vercel Cron): checks unpaid orders of the last 7 days with Razorpay. */
import { db, json, Bad, handle, gateway, reconcile } from './_lib.js'

export const GET = handle(async (request) => {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) throw new Bad('not allowed', 401)
  const sb = db()
  const g = await gateway(sb)
  if (!g?.key_id || !g.key_secret) return json({ checked: 0 })
  const since = new Date(Date.now() - 7 * 864e5).toISOString()
  const { data, error } = await sb.from('razorpay_orders').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(200)
  if (error) throw error
  const { data: paid, error: e2 } = await sb.from('razorpay_payments').select('order_id').eq('state', 'paid').gte('created_at', since)
  if (e2) throw e2
  const done = new Set((paid || []).map((x) => x.order_id))
  let checked = 0, failed = 0
  for (const a of data || []) {
    if (done.has(a.order_id)) continue
    try { await reconcile(sb, g, [a]); checked++ } catch (e) { failed++; console.error(a.order_id, e) }
  }
  return json({ checked, failed })
})
