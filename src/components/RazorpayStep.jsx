import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { payApi, loadRazorpay, PAY_MS } from '../lib/payments'
import { Band, Icon, WaIcon, useBar } from './ui'
import { money, wa } from '../lib/format'

const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }

/* Razorpay payment. The server decides the amount, the 30 minute limit and whether it was really paid. */
export default function RazorpayStep({ o, num }) {
  const { t, c } = useSite()
  const { refreshOrders, profile } = useAuth()
  const [state, setState] = useState('checking') // checking | ready | busy | pending | review
  const [err, setErr] = useState(''), [last, setLast] = useState('none')
  const [now, setNow] = useState(Date.now())
  const lock = useRef(false) // blocks double tap
  const loc = useLocation(), autoRef = useRef(!!(loc.state && loc.state.auto)) // true only right after "Place order"
  const left = new Date(o.date).getTime() + PAY_MS - now

  const done = async (s) => {
    setLast(s); await refreshOrders() // a paid or cancelled order leaves this page on its own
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
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const over = left <= 0
  useEffect(() => { if (over && state === 'ready') check() }, [over]) // eslint-disable-line  // time is up: the server cancels the order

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
    } catch (x) { setErr(x.message); free(); refreshOrders() }
  }

  // right after "Place order": open the Razorpay window by itself (once). Later visits from My Orders show the normal Pay now page.
  useEffect(() => {
    if (!autoRef.current || state !== 'ready' || over || left <= 3 * 60000) return
    autoRef.current = false
    try { history.replaceState({ ...history.state, usr: null }, '') } catch { /* ignore */ }
    pay()
  }, [state]) // eslint-disable-line
  const failed = o.payStatus === 'failed' || last === 'failed'
  const can = state === 'ready' && !over && left > 3 * 60000
  useBar([
    { t: t('pay.back_order', 'My order'), i: <Icon n="ck.back" s={18} />, to: '/order/' + encodeURIComponent(o.id), cls: 'gl' },
    { t: failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now'), i: <Icon n="ck.lock" s={18} />, pri: 1, fn: pay, disabled: !can },
  ])
  const title = state === 'pending' ? t('pay.pending', 'Payment pending') : state === 'review' ? t('pay.review', 'We are checking your payment')
    : failed ? t('pay.failed_online', 'Payment failed') : t('pay.online_title', 'Pay securely')
  const text = state === 'checking' ? t('pay.checking', 'Checking your payment… please do not pay again.')
    : state === 'pending' ? t('pay.pending_bank', 'Your bank has not confirmed the payment yet. Please do not pay again. This page updates on its own.')
    : state === 'review' ? t('pay.review_sub', 'Please do not pay again. Contact us on WhatsApp with your order ID.')
    : failed ? t('pay.failed_online_sub', 'The payment did not go through. You can try again. If money was deducted, your bank returns it.')
    : t('pay.online_sub', 'UPI, cards, net banking and wallets through Razorpay.')
  const help = wa(num, `${t('pay.wa_msg2', 'Hello Verma Emporium, I need help with the payment for order')} ${o.id}.`)
  return (
    <>
      <Band cpt k={t('pay.k', 'Payment')} title={title} sub={text} />
      <div className="w vxw"><div className="vxc qrw">
        <div className="qra">{money(o.total)}</div>
        <div className="qri"><span>{t('pay.order_id', 'Order ID')}: <b>{o.id}</b></span></div>
        <div className={'qrt' + (left <= 5 * 60000 ? ' low' : '')}>{over ? t('pay.time_over', 'Payment time is over') : `${t('pay.pay_within', 'Pay within')} ${mmss(left)} ${t('pay.keep_order', 'to keep this order')}`}</div>
        <p className="vxe" role="alert">{err}</p>
        {(state === 'ready' || state === 'busy') && !over ? <button type="button" className="btn s mv" disabled={!can} onClick={pay}>{state === 'busy' ? t('pay.opening', 'Please wait…') : failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now')}</button> : null}
        {state === 'pending' ? <button type="button" className="btn" onClick={check}>{t('pay.check_again', 'Check status')}</button> : null}
        <p className="vxt2" style={{ maxWidth: 420 }}>{t('pay.window_note', 'Pay within 30 minutes, otherwise the order is cancelled automatically.')}</p>
        <a className="btn wgn" target="_blank" rel="noopener" href={help}><WaIcon s={16} />{t('pay.help_wa', 'Need help? WhatsApp us')}</a>
      </div></div>
    </>
  )
}
