import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { payApi, loadRazorpay, takePay, PAY_MS } from '../lib/payments'
import { OrderBill } from './Bill'
import { Band, Icon, WaIcon, useBar } from './ui'
import { money, wa } from '../lib/format'

/* Payment gateway opening: text-free animation in the same style as the 404 page (gold + ink, floating card, spinning ring, sparkles). */
const CSS = `
.pyx{display:flex;justify-content:center;margin:2px auto 8px}
.pyx svg{width:min(100%,280px);display:block;overflow:visible}
.pyx .blob{fill:var(--gold,#C9A24B);opacity:.12}
.pyx .ring{fill:none;stroke:var(--gold,#C9A24B);stroke-width:1.3;stroke-dasharray:2 8;stroke-linecap:round;opacity:.6;transform-box:fill-box;transform-origin:center;animation:pyspin 9s linear infinite}
.pyx .ring2{stroke-dasharray:1 12;opacity:.4;animation-duration:14s;animation-direction:reverse}
.pyx .sh{fill:var(--ink,#4A3728);opacity:.1;transform-box:fill-box;transform-origin:center;animation:pysh 2.6s ease-in-out infinite}
.pyx .cg{animation:pyfl 2.6s ease-in-out infinite}
.pyx .cd{fill:var(--gold,#C9A24B);stroke:var(--ink,#4A3728);stroke-width:2.6;stroke-linejoin:round}
.pyx .st{fill:var(--ink,#4A3728)}
.pyx .cp{fill:var(--bg,#F9F3EB);stroke:var(--ink,#4A3728);stroke-width:2.2}
.pyx .dl{fill:none;stroke:var(--bg,#F9F3EB);stroke-width:2.2;stroke-linecap:round;stroke-dasharray:1 7}
.pyx .shm{fill:#fff;opacity:.38;animation:pysm 2.2s ease-in-out infinite}
.pyx .lk{fill:var(--ink,#4A3728)}
.pyx .lb{fill:var(--gold,#C9A24B)}
.pyx .ls{fill:none;stroke:var(--gold,#C9A24B);stroke-width:2.6;stroke-linecap:round}
.pyx .pl{fill:none;stroke:var(--gold,#C9A24B);stroke-width:2;transform-box:fill-box;transform-origin:center;animation:pypl 1.8s ease-out infinite}
.pyx .sp{fill:var(--gold,#C9A24B);transform-box:fill-box;transform-origin:center;animation:pytw 2.4s ease-in-out infinite}
.pyx .dt{fill:var(--ink,#4A3728);transform-box:fill-box;transform-origin:center;animation:pydt 1.1s ease-in-out infinite}
@keyframes pyspin{to{transform:rotate(360deg)}}
@keyframes pyfl{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
@keyframes pysh{0%,100%{transform:scale(1);opacity:.1}50%{transform:scale(.82);opacity:.05}}
@keyframes pysm{0%{transform:translateX(-70px) skewX(-20deg)}100%{transform:translateX(230px) skewX(-20deg)}}
@keyframes pypl{0%{transform:scale(1);opacity:.9}100%{transform:scale(1.9);opacity:0}}
@keyframes pytw{0%,100%{transform:scale(.55);opacity:.45}50%{transform:scale(1.1);opacity:1}}
@keyframes pydt{0%,100%{transform:translateY(0);opacity:.35}50%{transform:translateY(-7px);opacity:1}}
@media(prefers-reduced-motion:reduce){.pyx *{animation:none!important}}
`

const Spark = ({ x, y, s = 1, d = 0 }) => (
  <path className="sp" style={{ animationDelay: d + 's' }} transform={`translate(${x} ${y}) scale(${s})`} d="M0-9C1.2-3 3-1.2 9 0 3 1.2 1.2 3 0 9-1.2 3-3 1.2-9 0-3-1.2-1.2-3 0-9Z" />
)

function PayArt() {
  return (
    <div className="pyx" role="status" aria-label="Opening payment">
      <style>{CSS}</style>
      <svg viewBox="0 0 320 210" aria-hidden="true">
        <defs><clipPath id="pyclip"><rect x="84" y="52" width="152" height="96" rx="12" /></clipPath></defs>
        <circle className="blob" cx="160" cy="100" r="92" />
        <circle className="ring" cx="160" cy="100" r="82" />
        <circle className="ring ring2" cx="160" cy="100" r="64" />
        <ellipse className="sh" cx="160" cy="166" rx="66" ry="7" />
        <g className="cg">
          <rect className="cd" x="84" y="52" width="152" height="96" rx="12" />
          <rect className="st" x="84" y="68" width="152" height="14" clipPath="url(#pyclip)" />
          <rect className="cp" x="98" y="94" width="26" height="20" rx="4" />
          <path className="dl" d="M98 130h62M172 130h40" />
          <g clipPath="url(#pyclip)"><rect className="shm" x="60" y="40" width="26" height="120" /></g>
          <g transform="translate(232 140)">
            <circle className="pl" r="17" />
            <circle className="lk" r="17" />
            <path className="ls" d="M-5 -3v-4a5 5 0 0 1 10 0v4" />
            <rect className="lb" x="-8" y="-3" width="16" height="12" rx="3" />
          </g>
        </g>
        <Spark x={52} y={52} s={0.9} d={0} /><Spark x={272} y={44} s={1.1} d={0.6} /><Spark x={290} y={120} s={0.7} d={1.2} /><Spark x={36} y={128} s={0.8} d={1.7} /><Spark x={160} y={22} s={0.6} d={0.3} />
        <circle className="dt" cx="142" cy="192" r="4" /><circle className="dt" cx="160" cy="192" r="4" style={{ animationDelay: '.18s' }} /><circle className="dt" cx="178" cy="192" r="4" style={{ animationDelay: '.36s' }} />
      </svg>
    </div>
  )
}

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
  useEffect(() => {
    if (autoRef.current) { // just placed: a new order has no payment yet, so open Razorpay at once (rzp-create also checks for earlier payments)
      autoRef.current = false
      try { history.replaceState({ ...history.state, usr: null }, '') } catch { /* ignore */ }
      pay(); return
    }
    check()
  }, [o.id]) // eslint-disable-line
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
      const [, d] = await Promise.all([loadRazorpay(), takePay(o.id)]) // in parallel: faster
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
        {state === 'busy' || state === 'checking' ? <PayArt /> : null}
        <OrderBill o={o} />
        <p className="vxe" role="alert">{err}</p>
        {(state === 'ready' || state === 'busy') && !over ? <button type="button" className="btn s mv" disabled={!can} onClick={pay}>{state === 'busy' ? t('pay.opening', 'Please wait…') : failed ? t('pay.retry', 'Try again') : t('pay.pay_now', 'Pay now')}</button> : null}
        {state === 'pending' ? <button type="button" className="btn" onClick={check}>{t('pay.check_again', 'Check status')}</button> : null}
        <a className="btn wgn" target="_blank" rel="noopener" href={help}><WaIcon s={16} />{t('pay.help_wa', 'Need help? WhatsApp us')}</a>
      </div></div>
    </>
  )
}
