import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export const PAY_MS = 30 * 60 * 1000 // unpaid orders are cancelled after 30 minutes (the server enforces it)

/** is Razorpay switched on from the admin panel? null = still checking */
export function useRazorpayOn() {
  const [on, setOn] = useState(supabase ? null : false)
  useEffect(() => {
    let live = true
    if (supabase) supabase.rpc('payment_options').then(({ data }) => live && setOn(!!data?.razorpay), () => live && setOn(false))
    return () => { live = false }
  }, [])
  return on
}

export async function payApi(name, body) {
  const { data } = await supabase.auth.getSession()
  const r = await fetch('/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (data.session?.access_token || '') }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Could not reach the payment server. If money was deducted, do not pay again.')
  return d
}

export const loadRazorpay = () => new Promise((ok, no) => {
  if (window.Razorpay) return ok()
  const s = document.createElement('script')
  s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => ok()
  s.onerror = () => { s.remove(); no(new Error('Could not load the payment window. Check your internet and try again.')) }
  document.body.appendChild(s)
})

/* start creating the Razorpay order as soon as the shop order is saved, so the gateway opens faster */
const early = {}
export const prefetchPay = (id) => { early[id] = payApi('rzp-create', { orderId: id }); early[id].catch(() => {}) }
export const takePay = (id) => { const p = early[id]; delete early[id]; return p || payApi('rzp-create', { orderId: id }) }
