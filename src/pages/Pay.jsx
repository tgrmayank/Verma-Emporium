import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { EmptyState, WaIcon } from '../components/ui'
import { setAfter } from './Account'
import { usePageTitle } from '../lib/hooks'
import { wa } from '../lib/format'
import RazorpayStep from '../components/RazorpayStep'
import { useRazorpayOn } from '../lib/payments'

/* Payment page. Only Razorpay: the server checks the payment, nobody can mark an order paid from the browser. */
export default function Pay() {
  const { id: raw } = useParams()
  const id = decodeURIComponent(raw || '')
  const { t, c } = useSite()
  const { orders, complete, loading, refreshOrders } = useAuth()
  const [ready, setReady] = useState(false)
  const rzpOn = useRazorpayOn()
  const seen = useRef('')
  usePageTitle(t('pay.title', 'Payment'), 'short')
  useEffect(() => { if (seen.current === id) return; seen.current = id; Promise.resolve(refreshOrders()).finally(() => setReady(true)) }) // eslint-disable-line
  const num = c('contact', {}).wa
  if (loading || rzpOn === null) return null
  if (!complete) { setAfter('/pay/' + id); return <Navigate to="/account" replace /> }
  const o = orders.find((x) => x.id === id)
  if (!o) return ready ? (
    <div className="w vxw"><EmptyState k="find" title={t('order.nf', 'Order not found')} text={t('order.nf_text', 'We could not find this order in your account.')}><Link className="btn s" to="/orders">{t('order.back', 'My orders')}</Link></EmptyState></div>) : null
  if (o.status === 'cancelled' || o.payStatus === 'paid' || o.status !== 'payment_pending') return <Navigate to={'/order/' + encodeURIComponent(id)} replace />
  if (!rzpOn || o.total == null) return (
    <div className="w vxw"><EmptyState k="find" title={!rzpOn ? t('pay.off_title', 'Payment is not available right now') : t('pay.tbc_title', 'Your order amount is being confirmed')}
      text={!rzpOn ? t('pay.off_text', 'Please contact us on WhatsApp to complete your payment.') : t('pay.tbc_text', 'We will confirm the amount with you on WhatsApp. Your order is saved in My Orders.')}>
      <a className="btn s" target="_blank" rel="noopener" href={wa(num, `${t('pay.wa_msg2', 'Hello Verma Emporium, I need help with the payment for order')} ${o.id}.`)}><WaIcon s={16} />{t('pay.wa', 'WhatsApp us')}</a>
      <Link className="btn" to="/orders">{t('menu.my_orders', 'My Orders')}</Link></EmptyState></div>)
  return <RazorpayStep o={o} num={num} />
}
