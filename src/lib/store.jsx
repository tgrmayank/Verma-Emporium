import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'

/* Cart / wishlist / coupon / checkout draft. Saved on the device only if the visitor accepts "Saved data" cookies (DPDP). */
const CK = 've-consent', CKD = 365 * 864e5
const readConsent = () => { try { const c = JSON.parse(localStorage.getItem(CK)); return c && c.v === 1 && Date.now() - c.ts < CKD ? c : null } catch { return null } }
const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [consent, setConsentState] = useState(readConsent)
  const mem = useRef({})
  const fnOk = !!(consent && consent.fn)
  // Saved-data cookies accepted -> localStorage (stays after closing). Otherwise -> sessionStorage (survives refresh, cleared when the tab closes).
  // Cart + wishlist are essential shop functions -> always kept in localStorage (stay after the browser/tab is closed).
  const ALWAYS = ['ve-cart', 've-wish']
  const rd = (st, k) => { try { return JSON.parse(st.getItem(k)) } catch { return null } }
  const load = (k, d) => {
    if (ALWAYS.includes(k)) { const v = rd(localStorage, k) ?? rd(sessionStorage, k); return Array.isArray(v) ? v : (mem.current[k] ?? d) }
    try { return JSON.parse((fnOk ? localStorage : sessionStorage).getItem(k)) ?? mem.current[k] ?? d } catch { return mem.current[k] ?? d }
  }
  const [cart, setCartS] = useState(() => load('ve-cart', []))
  const [wish, setWishS] = useState(() => load('ve-wish', []))
  const [couponCode, setCouponS] = useState(() => (load('ve-coupon', {}) || {}).code || '')
  const [addr, setAddrS] = useState(() => { const a = load('ve-addr', null); return a && !Array.isArray(a) ? a : null })
  const [chk, setChk] = useState({ ok: false, pay: 'upi', last: (() => { const l = load('ve-last', null); return l && !Array.isArray(l) ? l : null })() })

  const save = useCallback((k, v) => { mem.current[k] = v; try { (fnOk || ALWAYS.includes(k) ? localStorage : sessionStorage).setItem(k, JSON.stringify(v)) } catch { /* ignore */ } }, [fnOk])
  const setCart = (v) => { setCartS(v); save('ve-cart', v) }
  const setWish = (v) => { setWishS(v); save('ve-wish', v) }
  const setCoupon = (code) => { setCouponS(code); save('ve-coupon', code ? { code } : []) }
  const setAddr = (a, persist) => { setAddrS(a); save('ve-addr', persist ? a : []) }
  const setLast = (o) => { setChk((s) => ({ ...s, last: o })); save('ve-last', o || []) }

  const setConsent = (fn) => {
    const c = { v: 1, fn: !!fn, ts: Date.now() }
    try { localStorage.setItem(CK, JSON.stringify(c)) } catch { /* ignore */ }
    setConsentState(c)
    if (fn) { try { localStorage.setItem('ve-cart', JSON.stringify(cart)); localStorage.setItem('ve-wish', JSON.stringify(wish)) } catch { /* ignore */ } }
    else { try { ['ve-addr', 've-last', 've-coupon', 've-orders', 've-reviews'].forEach((k) => localStorage.removeItem(k)) } catch { /* ignore */ } }
  }
  const wipe = () => {
    setCartS([]); setWishS([]); setCouponS(''); setAddrS(null); setChk({ ok: false, pay: 'upi', last: null }); mem.current = {}
    try { ['ve-cart', 've-wish', 've-addr', 've-last', 've-coupon'].forEach((k) => { localStorage.removeItem(k); sessionStorage.removeItem(k) }) } catch { /* ignore */ }
  }
  useEffect(() => { document.body.classList.toggle('ckon', !consent); if (consent) document.documentElement.style.removeProperty('--ckh') }, [consent])

  const value = useMemo(() => ({
    consent, fnOk, setConsent, cart, setCart, wish, setWish, couponCode, setCoupon, addr, setAddr, chk, setChk, setLast, wipe,
    pieces: cart.reduce((a, x) => a + x.q, 0),
  }), [consent, cart, wish, couponCode, addr, chk]) // eslint-disable-line
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
