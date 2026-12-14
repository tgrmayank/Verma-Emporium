import { db, json, Bad, handle, gateway, rzp, ownOrder, attemptsFor, applyPayment, hmacOk } from './_lib.js'

export const POST = handle(async (request) => {
  const sb = db()
  const { order, body } = await ownOrder(sb, request)
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = body
  const g = await gateway(sb)
  const a = (await attemptsFor(sb, order.id)).find((x) => x.rzp_order_id === oid)
  if (!g || !a || !/^pay_\w+$/.test(pid || '') || !hmacOk(g.key_secret, `${oid}|${pid}`, sig)) throw new Bad('Payment could not be verified.')
  return json({ state: await applyPayment(sb, g, a, await rzp(g, `/payments/${pid}`)) })
})
