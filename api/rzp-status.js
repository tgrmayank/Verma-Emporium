import { db, json, handle, gateway, ownOrder, attemptsFor, reconcile, expireOrder } from './_lib.js'

export const POST = handle(async (request) => {
  const sb = db()
  const { order } = await ownOrder(sb, request)
  if (order.payment_status === 'paid') return json({ state: 'paid' })
  if (order.status === 'cancelled') return json({ state: 'expired' })
  const g = await gateway(sb)
  const ex = await expireOrder(sb, g, order) // cancels after 30 min if still unpaid
  if (ex !== 'open') return json({ state: ex })
  if (!g?.key_id || !g.key_secret) return json({ state: 'none' })
  return json({ state: await reconcile(sb, g, await attemptsFor(sb, order.id)) })
})
