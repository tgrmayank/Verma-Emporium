/* Safety net. Call every 5 minutes (cron-job.org, header "Authorization: Bearer <CRON_SECRET>") and once a day by Vercel Cron.
   1) cancels unpaid orders older than 30 minutes (after asking Razorpay once more)
   2) re-checks payments of the last 7 days, so a customer who paid and left is never lost. */
import { db, json, Bad, handle, gateway, reconcile, expireOrder, PAY_MINUTES } from './_lib.js'

export const GET = handle(async (request) => {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) throw new Bad('not allowed', 401)
  const sb = db()
  const g = await gateway(sb)

  let expired = 0, kept = 0
  const cutoff = new Date(Date.now() - PAY_MINUTES * 60000).toISOString()
  const { data: stale, error: e0 } = await sb.from('orders').select('*').eq('status', 'payment_pending').lt('created_at', cutoff).order('created_at').limit(100)
  if (e0) throw e0
  for (const o of stale || []) {
    if (o.payment_status === 'paid') continue
    try { (await expireOrder(sb, g, o)) === 'expired' ? expired++ : kept++ } catch (e) { kept++; console.error(o.id, e) }
  }

  if (!g?.key_id || !g.key_secret) return json({ expired, kept, checked: 0 })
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
  return json({ expired, kept, checked, failed })
})
