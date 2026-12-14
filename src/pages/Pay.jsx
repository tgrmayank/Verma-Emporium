import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { Band, Icon, WaIcon, EmptyState, useBar, useToast } from '../components/ui'
import { setAfter } from './Account'
import { usePageTitle } from '../lib/hooks'
import { money, wa } from '../lib/format'
import { throttle } from '../lib/throttle'
import RazorpayStep from '../components/RazorpayStep'
import { useRazorpayOn } from '../lib/payments'

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/* ---------- step 1: QR for the exact amount, valid for 2 minutes ---------- */
function QrStep({ o, cfg }) {
  const { t } = useSite()
  const nav = useNavigate()
  const toast = useToast()
  const secs = Math.max(30, +cfg.qr_seconds || 120)
  const [qr, setQr] = useState(''), [left, setLeft] = useState(secs), [gen, setGen] = useState(0)
  const amount = Number(o.total).toFixed(2)
  const link = `upi://pay?pa=${encodeURIComponent(cfg.upi_id)}&pn=${encodeURIComponent(cfg.payee_name || 'Verma Emporium')}&am=${amount}&cu=INR&tn=${encodeURIComponent('Order ' + o.id)}&tr=${encodeURIComponent(o.id)}`
  useEffect(() => {
    let on = true; const t0 = Date.now()
    setQr(''); setLeft(secs)
    QRCode.toDataURL(link, { width: 320, margin: 1, errorCorrectionLevel: 'M' }).then((u) => on && setQr(u)).catch(() => {})
    const id = setInterval(() => { const l = Math.max(0, secs - Math.floor((Date.now() - t0) / 1000)); setLeft(l); if (!l) clearInterval(id) }, 500)
    return () => { on = false; clearInterval(id) }
  }, [gen, link, secs])
  const expired = left <= 0
  useBar([
    { t: t('pay.back_order', 'My order'), i: <Icon n="ck.back" s={18} />, to: '/order/' + encodeURIComponent(o.id), cls: 'gl' },
    { t: t('pay.done', 'Done, I have paid'), i: <Icon n="ck.check" s={18} />, pri: 1, fn: () => nav(`/pay/${o.id}/proof`) },
  ])
  return (
    <>
      <Band cpt k={t('pay.k', 'Payment')} title={t('pay.scan_title', 'Pay by UPI')} sub={t('pay.scan_sub', 'Scan the QR code with any UPI app and pay the exact amount.')} />
      <div className="w vxw"><div className="vxc qrw">
        <div className="qra">{money(o.total)}</div>
        <div className="qrb">
          <img src={qr || undefined} alt="UPI QR code" style={expired ? { filter: 'blur(7px) grayscale(1)', opacity: 0.4 } : undefined} />
          {expired ? <div className="qrx"><span>{t('pay.expired', 'QR code expired')}</span><button type="button" className="btn s sm" onClick={() => setGen((g) => g + 1)}>{t('pay.regen', 'Generate new QR')}</button></div> : null}
        </div>
        <div className={'qrt' + (left <= 20 ? ' low' : '')}>{expired ? t('pay.expired', 'QR code expired') : `${t('pay.valid_for', 'Valid for')} ${mmss(left)}`}</div>
        <a className="btn s" href={link}>{t('pay.open_app', 'Pay using UPI app')}</a>
        <div className="qri">
          <span>{t('pay.upi_id', 'UPI ID')}: <b>{cfg.upi_id}</b> <button type="button" className="qrc" onClick={async () => { try { await navigator.clipboard.writeText(cfg.upi_id); toast(t('pay.copied', 'UPI ID copied')) } catch { /* */ } }}>{t('pay.copy', 'Copy')}</button></span>
          <span>{t('pay.order_id', 'Order ID')}: <b>{o.id}</b></span>
        </div>
        <p className="vxt2" style={{ maxWidth: 420 }}>{t('pay.steps', 'After paying, tap “Done, I have paid”. Then enter the transaction ID / UTR and upload a screenshot. Your order stays in Payment pending until we verify it (24 hours to 7 days).')}</p>
      </div></div>
    </>
  )
}

/* ---------- step 2: UTR + screenshot ---------- */
function ProofStep({ o }) {
  const { t } = useSite()
  const { session, refreshOrders } = useAuth()
  const nav = useNavigate()
  const [utr, setUtr] = useState(''), [file, setFile] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e && e.preventDefault(); setErr('')
    const u = utr.trim().toUpperCase()
    if (!/^[A-Z0-9]{8,22}$/.test(u)) return setErr(t('pay.e_utr', 'Please enter a valid transaction ID / UTR number (letters and numbers only).'))
    if (!file) return setErr(t('pay.e_shot', 'Please upload the payment screenshot.'))
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setErr(t('pay.e_type', 'Screenshot must be a JPG, PNG or WebP image.'))
    if (file.size > 5 * 1024 * 1024) return setErr(t('pay.e_size', 'Screenshot is larger than 5 MB.'))
    if (!throttle('pay', 4, 60000)) return setErr(t('ck.e_rate', 'Too many attempts. Please wait a minute and try again.'))
    setBusy(true)
    try {
      const path = `${session.user.id}/${o.id}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, '_')}`
      const up = await supabase.storage.from('payment-proofs').upload(path, file, { contentType: file.type })
      if (up.error) throw up.error
      const { error } = await supabase.rpc('submit_payment', { p_order: o.id, p_utr: u, p_screenshot: path })
      if (error) throw error
      await refreshOrders(); nav(`/pay/${o.id}/submitted`, { replace: true })
    } catch (x) { setErr((x && x.message) || t('pay.e_fail', 'Could not submit. Please try again.')) }
    setBusy(false)
  }
  useBar([
    { t: t('common.back', 'Back'), i: <Icon n="ck.back" s={18} />, to: `/pay/${o.id}?m=upi`, cls: 'gl' },
    { t: t('pay.submit', 'Submit'), i: <Icon n="ck.check" s={18} />, pri: 1, fn: submit, disabled: busy },
  ])
  return (
    <>
      <Band cpt k={t('pay.k', 'Payment')} title={t('pay.proof_title', 'Confirm your payment')} sub={t('pay.proof_sub', 'Enter the transaction ID and upload the screenshot of your successful payment.')} />
      <div className="w vxw"><div className="vxc">
        <p className="vxt2" style={{ marginBottom: 12 }}>{t('pay.order_id', 'Order ID')}: <b>{o.id}</b> · {t('pay.amount', 'Amount')}: <b>{money(o.total)}</b></p>
        <form className="vxf pgf" noValidate onSubmit={submit}>
          <label>{t('pay.utr', 'Transaction ID / UTR number')}<input value={utr} onChange={(e) => setUtr(e.target.value)} autoComplete="off" autoCapitalize="characters" maxLength={22} placeholder={t('pay.utr_ph', 'e.g. 412345678901')} /></label>
          <label>{t('pay.screenshot', 'Payment screenshot')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
          <p className="vxt2">{t('pay.proof_note', 'The transaction ID is shown in your UPI app under payment details. Wrong or reused details will be rejected.')}</p>
          <p className="vxe" role="alert">{err}</p>
          <button className="btn s mv" type="submit" disabled={busy}>{busy ? t('ret.uploading', 'Uploading…') : t('pay.submit', 'Submit')}</button>
        </form>
      </div></div>
    </>
  )
}

/* ---------- step 3: payment pending status page ---------- */
function SubmittedStep({ o, num }) {
  const { t } = useSite()
  useBar([{ t: t('common.shop_more', 'Shop more'), i: <Icon n="ic.bag" s={18} />, to: '/shop', cls: 'gl' }, { t: t('pay.view_order', 'View my order'), i: <Icon n="ic.arrow" s={18} />, to: '/order/' + encodeURIComponent(o.id), pri: 1 }])
  return (
    <div className="w ck"><div className="ck-ok">
      <svg className="ck-tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l8 8 14-16" /></svg>
      <span className="k">{t('pay.pending', 'Payment pending')}</span><h1>{t('pay.received_title', 'We have received your payment details')}</h1>
      <p>{t('pay.received_text', 'Your order is in Payment pending while we verify your payment. Your payment status is updated within 24 hours to 7 days. You can follow every update in My Orders.')}</p>
      <div className="ck-id"><span>{t('pay.order_id', 'Order ID')}</span><b>{o.id}</b></div>
      <div className="ck-cta"><Link className="btn s" to={'/order/' + encodeURIComponent(o.id)}>{t('pay.view_order', 'View my order')}</Link>
        <a className="btn wgn" target="_blank" rel="noopener" href={wa(num, `${t('pay.wa_msg', 'Hello Verma Emporium, I have paid for order')} ${o.id}.`)}><WaIcon s={16} />{t('pay.wa', 'WhatsApp us')}</a></div>
    </div></div>
  )
}

export default function Pay() {
  const { id: raw, step } = useParams()
  const id = decodeURIComponent(raw || '')
  const { t, c } = useSite()
  const { orders, complete, loading, refreshOrders } = useAuth()
  const [ready, setReady] = useState(false)
  const rzpOn = useRazorpayOn()
  const [query] = useSearchParams()
  const seen = useRef('')
  usePageTitle(t('pay.title', 'Payment'), 'short')
  useEffect(() => { if (seen.current === id) return; seen.current = id; Promise.resolve(refreshOrders()).finally(() => setReady(true)) }) // eslint-disable-line
  const num = c('contact', {}).wa, cfg = c('payment.upi', {})
  if (loading || rzpOn === null) return null
  if (!complete) { setAfter('/pay/' + id); return <Navigate to="/account" replace /> }
  const o = orders.find((x) => x.id === id)
  if (!o) return ready ? (
    <div className="w vxw"><EmptyState k="find" title={t('order.nf', 'Order not found')} text={t('order.nf_text', 'We could not find this order in your account.')}><Link className="btn s" to="/orders">{t('order.back', 'My orders')}</Link></EmptyState></div>) : null
  if (o.status === 'cancelled' || o.payStatus === 'paid' || o.status !== 'payment_pending') return <Navigate to={'/order/' + encodeURIComponent(id)} replace />
  const upiOn = !!(cfg.enabled && cfg.upi_id)
  const useUpi = upiOn && (step === 'proof' || query.get('m') === 'upi')
  if (rzpOn && !useUpi && step !== 'submitted' && o.total != null) return <RazorpayStep o={o} upiOn={upiOn && o.payStatus !== 'submitted'} manual={o.payStatus === 'submitted'} />
  if (o.payStatus === 'submitted') return step === 'submitted' ? <SubmittedStep o={o} num={num} /> : <Navigate to={`/pay/${id}/submitted`} replace />
  if (step === 'submitted') return <Navigate to={`/pay/${id}`} replace />
  const off = !cfg.enabled || !cfg.upi_id
  if (off || o.total == null) return (
    <div className="w vxw"><EmptyState k="find" title={off ? t('pay.off_title', 'Payment is not available right now') : t('pay.tbc_title', 'Your order amount is being confirmed')}
      text={off ? t('pay.off_text', 'Please contact us on WhatsApp to complete your payment.') : t('pay.tbc_text', 'We will confirm the amount with you on WhatsApp. Your order is saved in My Orders.')}>
      <a className="btn s" target="_blank" rel="noopener" href={wa(num, `${t('pay.wa_msg2', 'Hello Verma Emporium, I need help with the payment for order')} ${o.id}.`)}>{t('pay.wa', 'WhatsApp us')}</a>
      <Link className="btn" to="/orders">{t('menu.my_orders', 'My Orders')}</Link></EmptyState></div>)
  return step === 'proof' ? <ProofStep o={o} /> : <QrStep o={o} cfg={cfg} />
}
