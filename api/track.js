/* Order tracking with captcha. GET = new captcha, POST = check captcha, then return only date, status, product names and images. */
import { createHash, randomInt } from 'node:crypto'
import { db, json, Bad, handle } from './_lib.js'

// 7-segment digits drawn as lines, so the code is not plain text in the image
const SEG = [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 1, 2], [0, 2, 1, 2], [0, 1, 0, 2], [0, 0, 0, 1], [0, 1, 1, 1]]
const ON = ['012345', '12', '01643', '01623', '5612', '05623', '056234', '012', '0123456', '012356']
const hash = (id, code) => createHash('sha256').update(id + ':' + code).digest('hex')
const j = () => randomInt(-25, 26) / 10
const line = (a, b, c, d, color, w) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`

function draw(code) {
  let s = ''
  ;[...code].forEach((n, i) => {
    const x = 16 + i * 34 + j(), y = 13 + j() * 2
    for (const k of ON[+n]) { const [a, b, c, d] = SEG[+k]; s += line(x + a * 19 + j(), y + b * 17 + j(), x + c * 19 + j(), y + d * 17 + j(), '#3a2a1e', 3) }
  })
  for (let i = 0; i < 5; i++) s += line(randomInt(0, 190), randomInt(0, 60), randomInt(0, 190), randomInt(0, 60), '#b08d57', 1)
  return 'data:image/svg+xml;base64,' + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60" viewBox="0 0 190 60"><rect width="190" height="60" fill="#fff"/>${s}</svg>`).toString('base64')
}

const limit = async (sb, request, name, max) => {
  const ip = (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()
  const { data } = await sb.rpc('ve_rate_ok', { p_key: `${name}:${ip}`, p_max: max, p_secs: 600 })
  if (data === false) throw new Bad('Too many attempts. Please wait a few minutes and try again.', 429)
}

export const GET = handle(async (request) => {
  const sb = db()
  await limit(sb, request, 'captcha', 40)
  const code = String(randomInt(0, 100000)).padStart(5, '0'), id = crypto.randomUUID()
  await sb.from('ve_captcha').delete().lt('expires_at', new Date().toISOString())
  const { error } = await sb.from('ve_captcha').insert({ id, answer: hash(id, code), expires_at: new Date(Date.now() + 5 * 60000).toISOString() })
  if (error) throw error
  return json({ id, image: draw(code) })
})

export const POST = handle(async (request) => {
  const sb = db()
  await limit(sb, request, 'track', 15)
  const b = (await request.json().catch(() => null)) || {}
  const cid = String(b.captchaId || ''), orderId = String(b.orderId || '').trim().slice(0, 40), phone = String(b.phone || '')

  // deleted on first use: one captcha = one try
  const { data: cap, error: e1 } = /^[0-9a-f-]{36}$/.test(cid) ? await sb.from('ve_captcha').delete().eq('id', cid).select() : { data: [] }
  if (e1) throw e1
  const c = cap?.[0]
  if (!c || new Date(c.expires_at) < new Date() || c.answer !== hash(cid, String(b.captcha || '').trim())) throw new Bad('The captcha is wrong or has expired. Please try the new one.')
  if (orderId.length < 3 || !/^[6-9]\d{9}$/.test(phone)) return json({ order: null })
  // per-order limit, so one order id cannot be tried with many phone numbers from many IPs
  const { data: allowed } = await sb.rpc('ve_rate_ok', { p_key: 'trackid:' + orderId.toUpperCase(), p_max: 8, p_secs: 900 })
  if (allowed === false) throw new Bad('Too many attempts for this order. Please wait 15 minutes.', 429)

  const { data: rows, error } = await sb.from('orders').select('*, order_items(*)').in('id', [orderId, orderId.toUpperCase()]).limit(1)
  if (error) throw error
  const o = rows?.[0]
  const last10 = (v) => String(v || '').replace(/\D/g, '').slice(-10)
  if (!o || ![o.phone, o.acct_phone, o.address?.phone].some((v) => last10(v) === phone)) return json({ order: null })

  const ids = [...new Set((o.order_items || []).map((i) => i.product_id).filter(Boolean))]
  const { data: prods, error: e2 } = ids.length ? await sb.from('products').select('id, images').in('id', ids) : { data: [] }
  if (e2) throw e2
  const img = Object.fromEntries((prods || []).map((p) => [p.id, p.images?.[0] || '']))
  return json({ order: { date: o.created_at, status: o.status, items: (o.order_items || []).map((i) => ({ name: i.name, image: img[i.product_id] || '' })) } })
})
