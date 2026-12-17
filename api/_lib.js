/* Server only. Files starting with "_" are not public URLs on Vercel. */
import { createClient } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'node:crypto'

export const db = () => {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
export class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status } }
export const handle = (fn) => async (request) => {
  try { return await fn(request) } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, e.status)
    console.error(e); return json({ error: 'Something went wrong. If money was deducted, do not pay again. Check My Orders in a few minutes.' }, 500)
  }
}
const must = ({ data, error }) => { if (error) throw error; return data }

export const hmacOk = (secret, text, sig) => {
  const a = Buffer.from(createHmac('sha256', secret).update(text).digest('hex')), b = Buffer.from(String(sig || ''))
  return a.length === b.length && timingSafeEqual(a, b)
}
export const gateway = async (sb) => must(await sb.from('payment_gateway').select('*').eq('id', 1).maybeSingle())

export async function rzp(g, path, body) {
  const r = await fetch('https://api.razorpay.com/v1' + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(10000),
    headers: { authorization: 'Basic ' + Buffer.from(`${g.key_id}:${g.key_secret}`).toString('base64'), 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error('Razorpay: ' + (d.error?.description || r.status))
  return d
}

/** logged-in user + their own order (never trust ids or amounts from the browser) */
export async function ownOrder(sb, request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '')
  const { data } = token ? await sb.auth.getUser(token) : { data: null }
  if (!data?.user) throw new Bad('Please login again.', 401)
  const { data: allowed } = await sb.rpc('ve_rate_ok', { p_key: 'pay:' + data.user.id, p_max: 30, p_secs: 60 })
  if (allowed === false) throw new Bad('Too many attempts. Please wait a minute.', 429)
  const body = await request.json().catch(() => ({}))
  const order = body.orderId ? must(await sb.from('orders').select('*').eq('id', String(body.orderId)).eq('user_id', data.user.id).maybeSingle()) : null
  if (!order) throw new Bad('Order not found.', 404)
  return { user: data.user, order, body }
}
export const PAY_MINUTES = 30
export const ageMin = (o) => (Date.now() - new Date(o.created_at).getTime()) / 60000
export const attemptsFor = async (sb, orderId) => must(await sb.from('razorpay_orders').select('*').eq('order_id', String(orderId))) || []

/** record one Razorpay payment on the order. Captures it first if Razorpay has only authorised it. */
export async function applyPayment(sb, g, attempt, p) {
  if (p.order_id !== attempt.rzp_order_id || p.currency !== 'INR') return 'unknown'
  if (p.status === 'authorized' && p.amount === attempt.amount) {
    try { p = await rzp(g, `/payments/${p.id}/capture`, { amount: p.amount, currency: 'INR' }) } catch (e) { console.error(e); p = await rzp(g, `/payments/${p.id}`) }
  }
  const state = { captured: 'paid', authorized: 'pending', failed: 'failed' }[p.status]
  if (!state) return 'none'
  const out = must(await sb.rpc('ve_apply_payment', { p_rzp_order: attempt.rzp_order_id, p_payment_id: p.id, p_state: state, p_amount: p.amount }))
  if (out === 'error') throw new Error('order update failed for ' + p.id)
  return out
}

/** ask Razorpay what really happened (covers: user closed the page, network lost, webhook late) */
export async function reconcile(sb, g, attempts) {
  let seen = 'none'
  for (const a of attempts) {
    if (a.key_id !== g.key_id) continue
    const { items = [] } = await rzp(g, `/orders/${a.rzp_order_id}/payments`)
    const rank = { captured: 0, authorized: 1, failed: 2 }
    const best = items.filter((p) => p.status in rank).sort((x, y) => rank[x.status] - rank[y.status] || y.created_at - x.created_at)[0]
    if (!best) continue
    const out = await applyPayment(sb, g, a, best)
    if (out === 'paid' || out === 'review') return out
    if (out === 'pending' || (out === 'failed' && seen === 'none')) seen = out
  }
  return seen
}

/** Order older than 30 min and still unpaid: ask Razorpay one last time, then cancel. Never cancels if money was received or is in process. */
export async function expireOrder(sb, g, order) {
  if (order.status !== 'payment_pending' || order.payment_status === 'paid' || ageMin(order) <= PAY_MINUTES) return 'open'
  const seen = g?.key_id && g.key_secret ? await reconcile(sb, g, await attemptsFor(sb, order.id)) : 'none' // Razorpay error throws, so nothing is cancelled by mistake
  if (['paid', 'pending', 'review'].includes(seen)) return seen
  return must(await sb.rpc('ve_cancel_unpaid', { p_order: String(order.id) })) ? 'expired' : 'open'
}
