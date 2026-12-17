import { payApi, PAY_MS } from '../lib/payments'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { Icon, Img, useToast } from './ui'
import { OrderBill } from './Bill'
import { RvStar } from './Reviews'
import { fmtD, fmtDT, money, STAGES } from '../lib/format'

export const statusLabels = (t) => ({
  payment_pending: t('order.l_pay_pending', 'Payment pending'), placed: t('order.l_placed', 'Order placed'), confirmed: t('order.l_confirmed', 'Order confirmed'),
  packed: t('order.l_packed', 'Packed'), shipped: t('order.l_shipped', 'Shipped'), out_for_delivery: t('order.l_ofd', 'Out for delivery'),
  delivered: t('order.l_delivered', 'Delivered'), cancelled: t('order.l_cancelled', 'Cancelled'),
})

export function Stepper({ o }) {
  const { t } = useSite()
  if (o.status === 'cancelled') return <p className="vxcn">{t('order.cancelled_note', 'This order was cancelled.')}</p>
  const at = o.status === 'out_for_delivery' ? 'shipped' : o.status === 'placed' ? 'payment_pending' : o.status
  const i = Math.max(0, STAGES.indexOf(at))
  const L = { payment_pending: t('order.s_payment', 'Payment'), confirmed: t('order.s_confirmed', 'Confirmed'), packed: t('order.s_packed', 'Packed'), shipped: t('order.s_shipped', 'Shipped'), delivered: t('order.s_delivered', 'Delivered') }
  return <ol className="vxsp" aria-label="Order progress">{STAGES.map((k, j) => <li key={k} className={j < i ? 'd' : j === i ? 'c' : ''}><i /><span>{L[k]}</span></li>)}</ol>
}

function Item({ x, full }) {
  const { byId, P } = useSite()
  const p = x.pid ? byId[x.pid] : null
  const to = p ? '/product/' + p.slug : ''
  const nm = to ? <Link className="vxin" to={to}>{x.n}</Link> : <span className="vxin">{x.n}</span>
  return (
    <li className={'vxit' + (full ? ' big' : '')}>
      {to ? <Link className="vxim" to={to} aria-label={x.n}><Img src={p.imgs[0]} i={P.indexOf(p)} alt={x.n} /></Link> : <span className="vxim" />}
      <div className="vxib">{nm}{x.s ? <small>Size: {x.s}</small> : null}<span className="vxiq">Qty {+x.q || 1}</span></div>
      {to && full ? <Link className="vxgo" to={to} aria-label="Open product"><Icon n="ic.arrow" s={18} /></Link> : null}
    </li>
  )
}

function PayBox({ o }) {
  const { t } = useSite()
  if (!o.payStatus || o.status === 'cancelled') return null
  const amt = o.total != null ? money(o.total) : null
  if (o.payStatus === 'paid') return <div className="pbx ok"><b>{t('pay.received', 'Payment received')}</b><span>{t('pay.received_sub', 'Thank you. Your payment has been verified.')}</span></div>
  const failed = o.payStatus === 'failed'
  return (
    <div className={'pbx ' + (failed ? 'bad' : 'due')}>
      <b>{failed ? t('pay.failed_online', 'Payment failed') : t('pay.pending', 'Payment pending')}</b>
      <span>{failed ? t('pay.failed_online_sub', 'The payment did not go through. You can try again. If money was deducted, your bank returns it.') : t('pay.pending_online_sub', 'Complete the payment to confirm your order.')} {t('pay.window_note', 'Pay within 30 minutes, otherwise the order is cancelled automatically.')}{amt ? ` ${t('pay.amount', 'Amount')}: ${amt}.` : ''}</span>
      {o.own && o.total != null ? <Link className="btn s sm" to={`/pay/${o.id}`}>{failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now')}</Link> : null}
    </div>
  )
}

const REFUND_NOTE = 'If you have already made the payment for this order, the amount will be refunded to your original payment method by Razorpay, usually within 5-7 working days.'

/* 30 minute payment timer. At zero the server checks the payment once more, then cancels the order. */
function PayTimer({ o }) {
  const { refreshOrders } = useAuth()
  const waiting = o.status === 'payment_pending' && o.payStatus !== 'paid'
  const [now, setNow] = useState(Date.now())
  const left = new Date(o.date).getTime() + PAY_MS - now
  const over = left <= -3000 // small margin for phone clock differences
  useEffect(() => { if (!waiting) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [waiting])
  useEffect(() => { if (waiting && over && o.own) payApi('rzp-status', { orderId: o.id }).then(() => refreshOrders()).catch(() => {}) }, [waiting, over, o.id]) // eslint-disable-line
  if (o.status === 'cancelled' && o.payStatus !== 'paid') return <p className="vxcn">{REFUND_NOTE}</p>
  if (!waiting) return null
  const s = Math.max(0, Math.ceil(left / 1000))
  return left > 0
    ? <p className="vxeta" role="timer"><Icon n="ck.card" s={16} /><span>Complete your payment within <b>{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</b>, or this order will be cancelled.</span></p>
    : <p className="vxcn">The 30-minute payment window has expired and this order is being cancelled. {REFUND_NOTE}</p>
}

export function OrderCard({ o, full }) {
  const { t, byId } = useSite()
  const { session } = useAuth()
  const nav = useNavigate()
  const n = o.items.reduce((a, x) => a + (+x.q || 0), 0)
  const tot = o.total == null ? t('order.tbc', 'To be confirmed') : money(o.total)
  const ST = statusLabels(t)
  const head = (
    <div className="vxoh"><div><span className="vxol">{t('order.order', 'Order')}</span><b>{o.id}</b><span>{t('order.placed_on', 'Placed on {d}', { d: fmtD(o.date) })}</span></div><em className={'vxp ' + o.status}>{ST[o.status] || o.status}</em></div>
  )
  const items = (big) => o.items.map((x, i) => <Item key={i} x={x} full={big} />)
  const noun = n === 1 ? t('order.item', 'item') : t('order.items', 'items')
  if (!full) return (
    <article className="vxo tap" tabIndex={0} role="link" aria-label={`Order ${o.id}, view details`} onClick={(e) => { if (!e.target.closest('a')) nav('/order/' + encodeURIComponent(o.id)) }}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); nav('/order/' + encodeURIComponent(o.id)) } }}>
      {head}<ul className="vxi">{items(false)}</ul>
      <PayTimer o={o} />
      {o.payStatus && o.payStatus !== 'paid' && o.status === 'payment_pending' ? <p className="vxeta"><Icon n="ck.card" s={16} /><span>{o.payStatus === 'failed' ? t('pay.failed_online', 'Payment failed') : t('pay.pending', 'Payment pending')}</span></p> : null}
      <div className="vxof"><div><span>{n} {noun}</span><b>{tot}</b></div><span className="vxmore">{t('order.view_details', 'View order details')} <Icon n="ic.arrow" s={16} /></span></div>
    </article>
  )
  return (
    <article className="vxo">
      {head}<Stepper o={o} />
      <PayTimer o={o} />
      <OrderBill o={o} />
      <PayBox o={o} />
      {o.status !== 'cancelled' && o.status !== 'delivered' && o.eta ? <p className="vxeta"><Icon n="ph.truck" s={16} /><span>{t('order.expected', 'Expected by')} <b>{fmtD(o.eta)}</b></span></p> : null}
      {o.location || o.message ? <p className="vxeta"><Icon n="ic.pin" s={16} /><span>{o.location ? <b>{o.location}</b> : null}{o.location && o.message ? ' · ' : ''}{o.message}</span></p> : null}
      <h3 className="vxsh">{t('order.items_in', 'Items in this order')}</h3>
      <ul className="vxi">{items(true)}</ul>
      {o.status === 'delivered' && session ? (
        <div className="vxrv">{o.items.filter((x) => x.pid && byId[x.pid]).map((x, i) => (
          <Link key={i} className="rv-rate" to={`/product/${byId[x.pid].slug}/review`}><RvStar z={14} />{t('order.rate', 'Rate & review')}: {x.n}</Link>))}</div>) : null}
      <div className="vxof">
        <div><span>{n} {noun}</span><b>{tot}</b></div>
        {o.coupon ? <p><Icon n="ph.seal-check" s={15} /><span>{t('order.coupon', 'Coupon')} <b>{o.coupon.code}</b> · {o.coupon.t}</span></p> : null}
        {+o.discount > 0 ? <p><Icon n="ph.seal-check" s={15} /><span>{t('order.saved', 'You saved')} <b>{money(o.discount)}</b></span></p> : null}
        {o.courier ? <p><Icon n="ph.truck" s={15} /><span>{o.courier}{o.awb ? ` · ${t('order.tracking_no', 'Tracking no.')} ${o.awb}` : ''}</span></p> : null}
      </div>
      {o.events && o.events.length ? (
        <>
          <h3 className="vxsh">{t('order.updates', 'Order updates')}</h3>
          <ol className="otl">{o.events.map((e) => (
            <li key={e.id || e.created_at}><i /><div><b>{ST[e.status] || e.status}</b><small>{fmtDT(e.created_at)}{e.location ? ` · ${e.location}` : ''}</small>{e.message ? <p>{e.message}</p> : null}</div></li>))}</ol>
        </>) : null}
    </article>
  )
}

/* ---------- Return / Exchange / Refund ---------- */
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/
const maskUpi = (u) => (u ? u.replace(/^(.{2}).*(@.*)$/, '$1***$2') : '')

function ReturnCard({ r, onDone }) {
  const { t } = useSite()
  const toast = useToast()
  const [res, setRes] = useState('refund'), [upi, setUpi] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const L = { pending: t('ret.s_pending', 'Under review'), approved: t('ret.s_approved', 'Accepted – choose next step'), rejected: t('ret.s_rejected', 'Rejected'),
    processing: r.resolution === 'exchange' ? t('ret.s_exchange', 'Exchange processing') : t('ret.s_refund', 'Payment processing'), completed: t('ret.s_completed', 'Completed') }
  const RF = { processing: t('ret.rf_processing', 'Payment processing'), paid: t('ret.rf_paid', 'Refunded'), failed: t('ret.rf_failed', 'Refund failed – please contact us') }
  const go = async () => {
    setErr('')
    if (res === 'refund' && !UPI_RE.test(upi.trim())) return setErr(t('ret.e_upi', 'Please enter a valid UPI ID, for example name@bank.'))
    setBusy(true)
    const { error } = await supabase.rpc('choose_return_resolution', { p_id: r.id, p_resolution: res, p_upi: upi.trim() })
    setBusy(false)
    if (error) return setErr(error.message)
    toast(t('ret.saved', 'Your choice has been saved')); onDone()
  }
  return (
    <div className="rtc">
      <div className="rh"><span className="rr">{t('ret.reference', 'Reference')}: {r.reference}</span><em className={'vxp ' + r.status}>{L[r.status] || r.status}</em></div>
      <p className="vxt2" style={{ margin: '8px 0 0' }}>{(r.items || []).map((i) => `${i.name}${i.size ? ' · ' + i.size : ''} × ${i.qty}`).join(', ')}</p>
      {r.status === 'rejected' && r.admin_note ? <p className="vxcn">{r.admin_note}</p> : null}
      {r.status === 'approved' ? (
        <div className="ch">
          <b style={{ font: "600 15px 'Jost'" }}>{t('ret.choose_next', 'Your request is accepted. What would you like?')}</b>
          <label className="pick"><input type="radio" name={'rs' + r.id} checked={res === 'refund'} onChange={() => setRes('refund')} /><span><b>{t('ret.opt_refund', 'Refund to my UPI ID')}</b>{t('ret.opt_refund_sub', 'Payment processing: it reaches you within 24 hours to 7 days.')}</span></label>
          <label className="pick"><input type="radio" name={'rs' + r.id} checked={res === 'exchange'} onChange={() => setRes('exchange')} /><span><b>{t('ret.opt_exchange', 'Exchange')}</b>{t('ret.opt_exchange_sub', 'We will contact you on WhatsApp to arrange the replacement.')}</span></label>
          {res === 'refund' ? (
            <div className="vxf"><label>{t('ret.your_upi', 'Your UPI ID for the refund')}<input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@bank" autoComplete="off" autoCapitalize="none" maxLength={80} /></label>
              <small className="vxt2">{t('ret.upi_note', 'Please check your UPI ID carefully. We cannot recover money sent to a wrong UPI ID.')}</small></div>) : null}
          <p className="vxe" role="alert">{err}</p>
          <button type="button" className="btn s" disabled={busy} onClick={go}>{t('ret.confirm', 'Confirm')}</button>
        </div>) : null}
      {r.resolution === 'refund' && r.status !== 'pending' && r.status !== 'approved' && r.status !== 'rejected' ? (
        <div className={'pbx ' + (r.refund_status === 'paid' ? 'ok' : r.refund_status === 'failed' ? 'bad' : 'wait')} style={{ marginTop: 12 }}>
          <b>{RF[r.refund_status] || r.refund_status}</b>
          <span>{r.refund_amount != null ? `${t('pay.amount', 'Amount')}: ${money(r.refund_amount)} · ` : ''}{t('ret.to_upi', 'To UPI ID')}: {maskUpi(r.refund_upi)}</span>
          <span>{t('ret.reference', 'Reference')}: {r.reference}{r.refund_reference ? ` · UTR ${r.refund_reference}` : ''}</span>
          {r.refund_status === 'processing' ? <span>{t('ret.timeline', 'The refund reaches your UPI ID within 24 hours to 7 days.')}</span> : null}
        </div>) : null}
      {r.events && r.events.length ? <ol className="otl" style={{ marginTop: 14 }}>{r.events.map((e) => <li key={e.id}><i /><div><b>{L[e.status] || e.status}</b><small>{fmtDT(e.created_at)}</small>{e.message ? <p>{e.message}</p> : null}</div></li>)}</ol> : null}
    </div>
  )
}

export function ReturnPanel({ o }) {
  const { t } = useSite()
  const { refreshOrders, session } = useAuth()
  const toast = useToast()
  const [el, setEl] = useState(null)
  const [open, setOpen] = useState(false)
  const [ids, setIds] = useState([]), [reason, setReason] = useState(''), [details, setDetails] = useState('')
  const [video, setVideo] = useState(null), [photos, setPhotos] = useState([]), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const reasons = [t('ret.r_damaged', 'Damaged item'), t('ret.r_wrong', 'Wrong item'), t('ret.r_missing', 'Missing item'), t('ret.r_defect', 'Defect / quality issue')]
  const sig = o.returns.map((r) => r.status + r.refund_status).join()
  useEffect(() => { if (supabase && o.status === 'delivered') supabase.rpc('return_eligibility', { p_order: o.id }).then(({ data }) => setEl(data)) }, [o.id, o.status, sig])
  if (o.status !== 'delivered' && !o.returns.length) return null
  const toggle = (id) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (!ids.length) return setErr(t('ret.e_items', 'Please select at least one item.'))
    if (!reason) return setErr(t('ret.e_reason', 'Please choose a reason.'))
    if (!video) return setErr(t('ret.e_video', 'The full unboxing video is compulsory.'))
    if (video.size > 50 * 1024 * 1024) return setErr(t('ret.e_size', 'Video is larger than 50 MB. Please upload a shorter / compressed video.'))
    setBusy(true)
    try {
      const base = `${session.user.id}/${o.id}/${Date.now()}`
      const up = async (f, tag) => { const path = `${base}-${tag}-${f.name.replace(/[^\w.\-]+/g, '_')}`; const { error } = await supabase.storage.from('return-proofs').upload(path, f, { contentType: f.type }); if (error) throw error; return path }
      const vp = await up(video, 'video')
      const pp = []; for (const f of photos.slice(0, 5)) pp.push(await up(f, 'photo'))
      const { error } = await supabase.rpc('create_return_request', { p_order: o.id, p_reason: reason, p_details: details, p_item_ids: ids, p_video: vp, p_photos: pp })
      if (error) throw error
      toast(t('ret.sent', 'Your request has been sent')); setOpen(false); setIds([]); setReason(''); setDetails(''); setVideo(null); setPhotos([]); await refreshOrders()
    } catch (x) { setErr((x && x.message) || t('ret.e_fail', 'Could not send the request. Please try again.')) }
    setBusy(false)
  }
  return (
    <div className="vxo" style={{ marginTop: 14 }}>
      <h3 className="vxsh" style={{ marginTop: 0 }}>{t('ret.title', 'Return / Exchange')}</h3>
      {o.returns.map((r) => <ReturnCard key={r.id} r={r} onDone={refreshOrders} />)}
      {el && el.eligible && !open ? (
        <>
          <p className="vxt2" style={{ marginTop: 12 }}>{t('ret.window', 'You can request a return or exchange until {d}. A full, uncut unboxing video is compulsory.', { d: fmtDT(el.deadline) })}</p>
          <button type="button" className="btn s" onClick={() => setOpen(true)}>{t('ret.start', 'Request return / exchange')}</button>
        </>) : null}
      {el && !el.eligible && !o.returns.length ? <p className="vxt2" style={{ marginTop: 12 }}>{({ window_closed: t('ret.closed', 'The 24-hour window for return / exchange has ended.'), not_returnable: t('ret.not_returnable', 'These items are not eligible for return or exchange (artificial jewellery).') })[el.reason] || ''}</p> : null}
      {open && el ? (
        <form className="vxf" noValidate onSubmit={submit} style={{ marginTop: 14 }}>
          <div className="lb">{t('ret.items', 'Items')}
            {el.items.map((i) => <label key={i.id} className="vxk"><input type="checkbox" checked={ids.includes(i.id)} onChange={() => toggle(i.id)} /><span>{i.name}{i.size ? ` · ${i.size}` : ''} · Qty {i.qty}</span></label>)}</div>
          <label>{t('ret.reason', 'Reason')}
            <select value={reason} onChange={(e) => setReason(e.target.value)}><option value="">{t('ret.choose', 'Choose a reason')}</option>{reasons.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>{t('ret.details', 'Details')} <em>({t('common.optional', 'optional')})</em><textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} /></label>
          <label>{t('ret.video', 'Unboxing video (compulsory)')}<input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files[0] || null)} /></label>
          <label>{t('ret.photos', 'Clear photos of the problem')} <em>({t('common.optional', 'optional')})</em><input type="file" accept="image/*" multiple onChange={(e) => setPhotos([...e.target.files])} /></label>
          <p className="vxt2">{t('ret.after_note', 'After you send this, our team reviews your video. If accepted, you can choose a refund or an exchange here.')}</p>
          <p className="vxe" role="alert">{err}</p>
          <button className="btn s" type="submit" disabled={busy}>{busy ? t('ret.uploading', 'Uploading…') : t('ret.submit', 'Send request')}</button>
          <button className="btn" type="button" onClick={() => setOpen(false)}>{t('common.cancel', 'Cancel')}</button>
        </form>) : null}
    </div>
  )
}
