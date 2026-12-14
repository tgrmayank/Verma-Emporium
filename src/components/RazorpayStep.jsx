import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { payApi, loadRazorpay } from '../lib/payments'
import { Band, Icon, useBar } from './ui'
import { money } from '../lib/format'

/* Razorpay payment. The server decides the amount and whether it was really paid. */
export default function RazorpayStep({ o, upiOn, manual }) {
  const { t, c } = useSite()
  const { refreshOrders, profile } = useAuth()
  const [state, setState] = useState('checking') // checking | ready | busy | pending | review
  const [err, setErr] = useState(''), [last, setLast] = useState('none')
  const lock = useRef(false) // blocks double tap

  const done = async (s) => {
    setLast(s); await refreshOrders() // a paid order leaves this page on its own
    setState(s === 'pending' ? 'pending' : s === 'review' ? 'review' : 'ready')
  }
  const check = async () => {
    setErr(''); setState('checking')
    try { await done((await payApi('rzp-status', { orderId: o.id })).state) } catch (x) { setErr(x.message); setState('ready') }
  }
  useEffect(() => { check() }, [o.id]) // eslint-disable-line
  useEffect(() => {
    if (state !== 'pending') return
    const id = setTimeout(check, 8000); return () => clearTimeout(id)
  }, [state]) // eslint-disable-line

  const pay = async () => {
    if (lock.current) return
    lock.current = true; setErr(''); setState('busy')
    const free = (s = 'ready') => { lock.current = false; setState(s) }
    try {
      await loadRazorpay()
      const d = await payApi('rzp-create', { orderId: o.id })
      if (!d.rzpOrderId) { await done(d.state); lock.current = false; return }
      const box = new window.Razorpay({
        key: d.keyId, order_id: d.rzpOrderId, amount: d.amount, currency: 'INR',
        name: c('brand', {}).name, description: 'Order ' + o.id,
        prefill: { name: profile?.name, email: profile?.email, contact: d.phone || profile?.phone },
        handler: async (res) => {
          setState('checking')
          try { await done((await payApi('rzp-verify', { orderId: o.id, ...res })).state); lock.current = false } catch { lock.current = false; check() }
        },
        modal: { ondismiss: () => { lock.current = false; check() }, confirm_close: true },
      })
      box.open()
    } catch (x) { setErr(x.message); free() }
  }

  const failed = o.payStatus === 'failed' || last === 'failed'
  const can = state === 'ready' && !manual
  useBar([
    { t: t('pay.back_order', 'My order'), i: <Icon n="ck.back" s={18} />, to: '/order/' + encodeURIComponent(o.id), cls: 'gl' },
    { t: failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now'), i: <Icon n="ck.lock" s={18} />, pri: 1, fn: pay, disabled: !can },
  ])
  const title = state === 'pending' ? t('pay.pending', 'Payment pending') : state === 'review' ? t('pay.review', 'We are checking your payment')
    : manual ? t('pay.verifying', 'Payment verification pending') : failed ? t('pay.failed_online', 'Payment failed') : t('pay.online_title', 'Pay securely')
  const text = state === 'checking' ? t('pay.checking', 'Checking your payment… please do not pay again.')
    : state === 'pending' ? t('pay.pending_bank', 'Your bank has not confirmed the payment yet. Please do not pay again. This page updates on its own.')
    : state === 'review' ? t('pay.review_sub', 'Please do not pay again. Contact us on WhatsApp with your order ID.')
    : manual ? t('pay.verifying_sub', 'We are checking your payment. Your payment status is updated within 24 hours to 7 days.')
    : failed ? t('pay.failed_online_sub', 'The payment did not go through. You can try again. If money was deducted, your bank returns it.')
    : t('pay.online_sub', 'UPI, cards, net banking and wallets through Razorpay.')
  return (
    <>
      <Band cpt k={t('pay.k', 'Payment')} title={title} sub={text} />
      <div className="w vxw"><div className="vxc qrw">
        <div className="qra">{money(o.total)}</div>
        <div className="qri"><span>{t('pay.order_id', 'Order ID')}: <b>{o.id}</b></span></div>
        <p className="vxe" role="alert">{err}</p>
        {!manual && (state === 'ready' || state === 'busy') ? <button type="button" className="btn s mv" disabled={!can} onClick={pay}>{state === 'busy' ? t('pay.opening', 'Please wait…') : failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now')}</button> : null}
        {state === 'pending' ? <button type="button" className="btn" onClick={check}>{t('pay.check_again', 'Check status')}</button> : null}
        {can && upiOn ? <Link className="qrc" to={`/pay/${o.id}?m=upi`}>{t('pay.use_qr', 'Pay by UPI QR and upload screenshot instead')}</Link> : null}
      </div></div>
    </>
  )
}
