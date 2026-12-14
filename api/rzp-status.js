import { db, json, handle, gateway, ownOrder, attemptsFor, reconcile } from './_lib.js'

export const POST = handle(async (request) => {
  const sb = db()
  const { order } = await ownOrder(sb, request)
  if (order.payment_status === 'paid') return json({ state: 'paid' })
  const g = await gateway(sb)
  if (!g?.key_id || !g.key_secret) return json({ state: 'none' })
  return json({ state: await reconcile(sb, g, await attemptsFor(sb, order.id)) })
})
