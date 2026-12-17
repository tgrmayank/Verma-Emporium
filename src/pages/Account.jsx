import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/store'
import { Band, Icon, EmptyState, Html, WaIcon, useBar, useToast } from '../components/ui'
import { OrderCard, ReturnPanel } from '../components/Orders'
import { INF, GLOGO } from '../components/brand'
import { usePageTitle } from '../lib/hooks'
import { cleanPh, fmtD, wa } from '../lib/format'
import { throttle } from '../lib/throttle'

const AFTER = 've-after', PENDING = 've-consent-pending'
export const setAfter = (p) => { try { sessionStorage.setItem(AFTER, p) } catch { /* */ } }

function ProfileForm({ initial, label, onDone }) {
  const { t } = useSite()
  const { saveProfile } = useAuth()
  const [n, setN] = useState(initial.name || ''), [ph, setPh] = useState(initial.phone || ''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e) => {
    e && e.preventDefault(); setErr('')
    const name = n.trim().replace(/\s+/g, ' '), phone = cleanPh(ph)
    if (name.length < 2) return setErr(t('acc.e_name', 'Please enter your full name.'))
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr(t('acc.e_phone', 'Please enter a valid 10-digit Indian mobile number.'))
    setBusy(true)
    try { await saveProfile({ name, phone, consent: !!sessionStorage.getItem(PENDING) }); sessionStorage.removeItem(PENDING); onDone() }
    catch (x) { setErr(t('acc.e_save', 'Could not save. Please try again.') + ' (' + ((x && x.message) || 'error') + ')') }
    setBusy(false)
  }
  return (
    <form className="vxf" id="pf" noValidate onSubmit={go}>
      <label>{t('acc.full_name', 'Full name')}<input id="pn" autoComplete="name" value={n} onChange={(e) => setN(e.target.value)} maxLength={60} required /></label>
      <label>{t('acc.mobile', 'Mobile number')}<div className="ph2"><span>{INF}+91</span><input id="pp" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} value={ph} onChange={(e) => setPh(e.target.value)} placeholder={t('acc.ten_digit', '10-digit number')} required /></div></label>
      <p className="vxe" id="pe" role="alert">{err}</p>
      <button className="btn s mv" type="submit" disabled={busy}>{label}</button>
      <span data-submit style={{ display: 'none' }} ref={(el) => { if (el) el.closest('form')._go = go }} />
    </form>
  )
}
const submitForm = (id) => { const f = document.getElementById(id); if (f) f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })) }

export default function Account({ ordersView }) {
  const { t, c } = useSite()
  const A = useAuth(), S = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [view, setView] = useState(ordersView ? 'orders' : 'profile')
  const [edit, setEdit] = useState(false)
  const [note, setNote] = useState('')
  const [agree, setAgree] = useState(false), [bad, setBad] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const num = c('contact', {}).wa, k = c('contact', {})
  usePageTitle(A.complete ? t('acc.band_account', 'Your Account') : t('acc.band_login', 'Login to Your Account'))
  useEffect(() => { setView(ordersView && A.complete ? 'orders' : 'profile'); setEdit(false) }, [ordersView, A.complete])
  useEffect(() => {
    if (A.complete) { const a = sessionStorage.getItem(AFTER); if (a) { sessionStorage.removeItem(AFTER); nav(a, { replace: true }) } }
  }, [A.complete, nav])

  const p = A.profile || {}
  const band = !A.signedIn ? <Band cpt k={t('acc.k_login', 'Login')} title={t('acc.band_login', 'Login to Your Account')} sub={t('acc.band_login_sub', 'Sign in with Google to see your profile and orders.')} />
    : !A.complete ? <Band cpt k={t('acc.k_almost', 'Almost done')} title={t('acc.band_complete', 'Complete Your Profile')} sub={t('acc.band_complete_sub', 'Add your name and mobile number to finish.')} />
    : view === 'orders' ? <Band cpt k={t('acc.k_orders', 'Orders')} title={t('acc.band_orders', 'My Orders')} sub={t('acc.band_orders_sub', 'Track and review everything you have ordered.')} />
    : <Band cpt k={t('acc.k_account', 'My Account')} title={t('acc.band_account', 'Your Account')} sub={t('acc.band_account_sub', 'Manage your details and see your orders.')} />

  const orderTabs = (
    <nav className="vxs" aria-label="Account menu">
      <Link to="/account" aria-current={view !== 'orders'}><Icon n="ph.user" s={18} />{t('acc.my_profile', 'My profile')}</Link>
      <Link to="/orders" aria-current={view === 'orders'}><Icon n="ph.file-text" s={18} />{t('menu.my_orders', 'My Orders')}</Link>
    </nav>)

  /* bottom bar mirrors each screen's main action (same as original) */
  let bar = null
  if (!A.signedIn) bar = null
  else if (!A.complete) bar = [{ t: t('acc.save_continue', 'Save and continue'), i: <Icon n="ph.check" s={18} />, pri: 1, fn: () => submitForm('pf') }]
  else if (view === 'del') bar = [{ t: t('common.cancel', 'Cancel'), cls: 'gl', fn: () => setView('profile') }, { t: t('acc.yes_delete', 'Yes, delete my data'), cls: 'dgr', pri: 1, fn: () => doDelete() }]
  else if (view === 'orders') bar = [{ t: t('acc.wa_help', 'WhatsApp help'), i: <WaIcon s={18} />, href: wa(num, t('acc.wa_help_msg', 'Hello Verma Emporium, I need help with my order.')), ext: 1, cls: 'gl' }, { t: t('common.shop_collection', 'Shop collection'), i: <Icon n="ic.arrow" s={18} />, to: '/shop', pri: 1 }]
  else if (edit) bar = [{ t: t('common.cancel', 'Cancel'), cls: 'gl', fn: () => setEdit(false) }, { t: t('acc.save_changes', 'Save changes'), i: <Icon n="ph.check" s={18} />, pri: 1, fn: () => submitForm('pf') }]
  else bar = [{ t: t('menu.my_orders', 'My Orders'), i: <Icon n="ph.file-text" s={18} />, to: '/orders', cls: 'gl' }, { t: t('acc.edit_details', 'Edit details'), i: <Icon n="ph.user" s={18} />, pri: 1, fn: () => setEdit(true) }]
  useBar(bar)

  const google = async () => {
    if (!agree) { setErr(t('acc.e_tick', 'Please tick the box above to agree, then continue.')); setBad(true); setTimeout(() => setBad(false), 600); return }
    if (!throttle('login', 5, 60000)) { setErr(t('acc.e_rate', 'Too many attempts. Please wait a minute and try again.')); return }
    setBusy(true); try { sessionStorage.setItem(PENDING, String(Date.now())) } catch { /* */ }
    const { error } = await A.signInGoogle(); if (error) { setErr(error.message); setBusy(false) }
  }
  const doDelete = async () => { try { await A.deleteAccount() } catch { toast('Could not delete your account. Please try again.'); return } S.wipe(); setView('profile'); toast(t('acc.deleted', 'Your data has been deleted')) }

  let body
  if (A.loading) body = null
  else if (!A.signedIn) {
    const agreeText = <>{t('acc.agree_a', 'I agree to the')} <Link to="/privacy" target="_blank">{t('acc.privacy', 'Privacy Policy')}</Link>, <Link to="/terms" target="_blank">{t('acc.terms', 'Terms')}</Link> {t('acc.and', 'and')} <Link to="/cookies" target="_blank">{t('acc.cookie', 'Cookie Policy')}</Link>, {t('acc.agree_b', 'and to my name, email and mobile being stored for my account and orders.')}</>
    body = (
      <div className="vxc vxsi">
        <span className="gl-g">{GLOGO}</span><h2>{t('acc.signin', 'Sign in')}</h2>
        <p>{sessionStorage.getItem(AFTER) ? t('acc.signin_continue', 'Login to continue with your order.') : t('acc.signin_sub', 'Login to see your profile and orders.')}</p>
        <label className={'vxk' + (bad ? ' bad' : '')}><input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErr('') }} /><span>{agreeText}</span></label>
        <p className="vxe" id="ve" role="alert">{err}</p>
        <button className="vxgb" id="vg" type="button" disabled={busy} onClick={google}>{GLOGO}<span>{busy ? t('acc.signing', 'Signing in…') : t('acc.continue_google', 'Continue with Google')}</span></button>
        <p className="vxn">{t('acc.no_password', 'We never see your Google password.')}</p>
        <details className="vxdp"><summary>{t('acc.dpdp_title', 'How we use your data (DPDP Act, 2023)')}</summary>
          <Html as="p" html={t('acc.dpdp1', '<b>What we collect:</b> your name and mobile number, and the email address linked to your Google account.')} />
          <Html as="p" html={t('acc.dpdp2', '<b>Why:</b> to create and run your account, and to contact you about your orders on WhatsApp or phone.')} />
          <Html as="p" html={t('acc.dpdp3', '<b>Where it is kept:</b> securely on our servers, until you delete it.')} />
          <Html as="p" html={t('acc.dpdp4', '<b>Your rights:</b> to know, correct and delete your data, to make a complaint, and to withdraw consent at any time using <i>Delete my data</i> in your account. Contact Himanshu Verma on WhatsApp 9762310106 or email <a href="mailto:kamlesh@vermasemporium.com">kamlesh@vermasemporium.com</a>. You may also complain to the Data Protection Board of India.')} />
        </details>
      </div>)
  } else if (!A.complete) {
    body = (
      <div className="vxc vxst"><h2>{t('acc.last_step', 'One last step')}</h2>
        <p>{t('acc.signed_as', 'Signed in with Google as')} <b>{p.email}</b>. {t('acc.enter_details', 'Please enter your name and mobile number.')}</p>
        <ProfileForm initial={p} label={t('acc.save_continue', 'Save and continue')} onDone={() => { setNote(t('acc.created', 'Account created. Welcome!')); toast(t('acc.created_toast', 'Account created')); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
        <p className="vxn">{t('acc.use_note', 'We use your name and mobile number only to run your account and to contact you about your orders, as you agreed at sign-in.')} <Link to="/privacy" target="_blank">{t('acc.privacy', 'Privacy Policy')}</Link>.</p>
      </div>)
  } else if (view === 'orders') {
    const L = A.orders
    body = (
      <div className="vxgrid">{orderTabs}
        <section className="vxm vxom" aria-live="polite">
          {L.length ? <>
            <div className="vxoth"><div><h2>{t('acc.your_orders', 'Your orders')}</h2><p>{t('acc.orders_with', 'Orders placed with +91 {ph}', { ph: p.phone })}</p></div><span className="vxcnt">{L.length}</span></div>
            <div className="vxol2">{L.map((o) => <OrderCard key={o.id} o={o} />)}</div>
            <div className="vxhelp"><div><b>{t('acc.need_help', 'Need help with an order?')}</b><span>{t('acc.team_replies', 'Our team replies on WhatsApp during store hours.')}</span></div><a className="btn sm" href={`https://wa.me/${num}`} target="_blank" rel="noopener">{t('order.wa_us', 'WhatsApp us')}</a></div></>
            : <EmptyState k="box" title={t('acc.no_orders', 'No orders yet')} text={t('acc.no_orders_text', 'When you place an order, it will appear here with its order ID and live status.')}><Link className="btn s" to="/shop">{t('common.browse', 'Browse collection')}</Link></EmptyState>}
        </section></div>)
  } else {
    const V = view === 'del' ? (
      <><h2>{t('acc.del_title', 'Delete my data')}</h2><p>{t('acc.del_intro', 'This will permanently delete your account data from our systems:')}</p>
        <ul><li>{t('acc.del1', 'Your name, email address and mobile number')}</li><li>{t('acc.del2', 'Your sign-in')}</li><li>{t('acc.del3', 'Your reviews and return requests')}</li></ul>
        <p>{t('acc.del_note', 'This cannot be undone. We may keep order, payment and invoice records that the law requires us to keep. Your cookie choice is kept.')}</p>
        <div className="vxbt"><button className="btn dg mv" type="button" onClick={doDelete}>{t('acc.yes_delete', 'Yes, delete my data')}</button><button className="btn mv" type="button" onClick={() => setView('profile')}>{t('common.cancel', 'Cancel')}</button></div></>
    ) : (
      <><h2>{t('acc.my_profile', 'My profile')}</h2><p>{t('acc.saved_details', 'These details are saved in your account.')}</p>
        <div className="vxrs"><div className="vxr"><span>{t('acc.name', 'Name')}</span><b>{p.name}</b></div><div className="vxr"><span>{t('acc.mobile', 'Mobile number')}</span><b>+91 {p.phone}</b></div><div className="vxr"><span>{t('acc.signed_with', 'Signed in with')}</span><b>Google · {p.email}</b></div></div>
        {edit ? <div className="vxed"><h3>{t('acc.edit_title', 'Edit details')}</h3><p>{t('acc.edit_sub', 'Update your name or mobile number.')}</p>
          <ProfileForm initial={p} label={t('acc.save_changes', 'Save changes')} onDone={() => { setEdit(false); setNote(t('acc.saved_note', 'Your details have been saved.')); toast(t('acc.updated', 'Profile updated')); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          <button type="button" className="btn mv" onClick={() => setEdit(false)} style={{ width: '100%', marginTop: 10 }}>{t('common.cancel', 'Cancel')}</button></div>
          : <button type="button" className="btn s mv" onClick={() => setEdit(true)} style={{ width: '100%', margin: '0 0 20px' }}><Icon n="ph.user" s={16} />&nbsp; {t('acc.edit_details', 'Edit details')}</button>}
        <p className="vxn">{t('acc.consent_note', 'To withdraw your consent, use')} <i>{t('acc.del_title', 'Delete my data')}</i>. <Link to="/privacy" target="_blank">{t('acc.privacy', 'Privacy Policy')}</Link>, <Link to="/terms" target="_blank">{t('acc.terms', 'Terms')}</Link>, <Link to="/cookies" target="_blank">{t('acc.cookie', 'Cookie Policy')}</Link>.</p></>
    )
    body = (
      <div className="vxgrid">
        {note ? <p className="vxok" role="status">{note}</p> : null}
        <div className="vxu"><span className="vxav" aria-hidden="true">{(p.name || '?').trim().charAt(0).toUpperCase()}</span><div><b>{p.name}</b><span>{p.email}</span></div></div>
        {orderTabs}
        <section className="vxm" aria-live="polite">{V}</section>
        <div className="vxz"><div className="vxh">{t('acc.session', 'Session and privacy')}</div>
          <div className="vxzr"><div><b>{t('acc.logout', 'Log out')}</b><span>{t('acc.logout_sub', 'Sign out on this device. Your account stays saved.')}</span></div><button type="button" className="btn sm" onClick={async () => { await A.signOut(); S.wipe(); toast(t('acc.logged_out', 'You are logged out')) }}>{t('acc.logout', 'Log out')}</button></div>
          <div className="vxzr"><div><b>{t('acc.del_title', 'Delete my data')}</b><span>{t('acc.del_sub', 'Permanently remove your account data from our systems.')}</span></div><button type="button" className="btn sm dgo" onClick={() => setView('del')}>{t('acc.del_title', 'Delete my data')}</button></div></div>
      </div>)
  }
  return <><div id="ach">{band}</div><div className="w vxw" id="acc">{body}</div></>
}

/* ---------- single order ---------- */
export function OrderDetail() {
  const { id: raw } = useParams()
  const id = decodeURIComponent(raw || '')
  const { t, c } = useSite()
  const { complete, orders, loading } = useAuth()
  const num = c('contact', {}).wa
  const o = orders.find((x) => x.id === id)
  usePageTitle(t('order.details', 'Order Details'))
  useBar(null)
  const back = <Link className="vxbk" to="/orders"><Icon n="ph.arrow-left" s={16} /> {t('order.back', 'My orders')}</Link>
  if (loading) return null
  if (!complete) return <><Band k={t('order.order', 'Order')} title={t('order.details', 'Order Details')} sub={t('order.login_to_see', 'Login to see your order.')} ico={<Icon n="ic.file" s={34} />} />
    <div className="w vxw"><div className="vxgrid"><EmptyState k="find" title={t('order.please_login', 'Please login')} text={t('order.login_text', 'Login with Google to see your orders.')}><Link className="btn s" to="/account">{t('menu.login', 'Login')}</Link><Link className="btn" to="/track">{t('order.track_id', 'Track with order ID')}</Link></EmptyState></div></div></>
  if (!o) return <><Band k={t('order.order', 'Order')} title={t('order.details', 'Order Details')} ico={<Icon n="ic.file" s={34} />} />
    <div className="w vxw"><div className="vxgrid">{back}<EmptyState k="find" title={t('order.nf', 'Order not found')} text={t('order.nf_text', 'We could not find this order in your account.')}><Link className="btn s" to="/orders">{t('order.back', 'My orders')}</Link></EmptyState></div></div></>
  return (
    <>
      <Band k={t('order.order', 'Order')} title={o.id} sub={t('order.placed_on', 'Placed on {d}', { d: fmtD(o.date) })} ico={<Icon n="ic.file" s={34} />} />
      <div className="w vxw"><div className="vxgrid">{back}<OrderCard o={o} full /><ReturnPanel o={o} />
        <div className="vxhelp"><div><b>{t('order.help', 'Need help with this order?')}</b><span>{t('acc.team_replies', 'Our team replies on WhatsApp during store hours.')}</span></div><a className="btn sm" href={wa(num, `${t('order.help_msg', 'Hello Verma Emporium, I need help with my order')} ${o.id}.`)} target="_blank" rel="noopener">{t('order.wa_us', 'WhatsApp us')}</a></div></div></div>
    </>
  )
}

/* ---------- track with order id + mobile ---------- */
export function Track() {
  const { t, c } = useSite()
  const { complete, profile } = useAuth()
  const nav = useNavigate()
  const [id, setId] = useState(''), [ph, setPh] = useState(''), [err, setErr] = useState(''), [res, setRes] = useState(undefined), [busy, setBusy] = useState(false)
  const num = c('contact', {}).wa
  const out = useRef()
  const [cap, setCap] = useState(null), [code, setCode] = useState('')
  const newCaptcha = () => { setCode(''); setCap(null); fetch('/api/track').then((r) => (r.ok ? r.json() : null)).then(setCap, () => setCap(null)) }
  useEffect(() => { newCaptcha() }, [])
  const ST = { payment_pending: 'Payment pending', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }
  usePageTitle(t('track.title', 'Track Your Order'))
  useEffect(() => { if (complete) nav('/orders', { replace: true }) }, [complete, nav])
  useEffect(() => { if (profile?.phone) setPh(profile.phone) }, [profile])
  const go = async (e) => {
    e && e.preventDefault()
    const phone = cleanPh(ph)
    if (id.trim().length < 3) return setErr(t('track.e_id', 'Please enter your order ID.'))
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr(t('track.e_phone', 'Please enter the 10-digit mobile number used for the order.'))
    if (!throttle('track', 5, 60000)) return setErr(t('track.e_rate', 'Too many attempts. Please wait a few minutes and try again.'))
    if (!/^\d{5}$/.test(code.trim())) return setErr(t('track.e_captcha', 'Please enter the 5-digit captcha.'))
    setErr(''); setBusy(true); setRes(undefined)
    try {
      const r = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId: id.trim(), phone, captchaId: cap?.id, captcha: code.trim() }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      setRes(d.order)
    } catch (x) { setErr(x.message || t('track.e_fail', 'Could not check right now. Please try again.')) }
    setBusy(false); newCaptcha()
    setTimeout(() => out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  useBar([{ t: 'WhatsApp', i: <WaIcon s={18} />, href: wa(num, t('track.wa_msg', 'Hello Verma Emporium, I need help with my order.')), ext: 1, cls: 'gl' }, { t: t('track.btn', 'Track order'), i: <Icon n="ic.truck" s={18} />, pri: 1, fn: () => go() }])
  return (
    <>
      <Band k={t('track.k', 'Track order')} title={t('track.title', 'Track Your Order')} sub={t('track.sub', 'Enter your order ID and the mobile number used for the order.')} ico={<Icon n="ic.truck" s={34} />} />
      <div className="w vxw">
        <div className="vxc"><h2>{t('track.find', 'Find your order')}</h2><p>{t('track.find_sub', 'Your order ID is shown on your order confirmation page.')}</p>
          <form className="vxf" id="tf" noValidate onSubmit={go}>
            <label>{t('track.order_id', 'Order ID')}<input value={id} onChange={(e) => setId(e.target.value)} autoComplete="off" autoCapitalize="characters" maxLength={24} placeholder="e.g. VE240101-1001" required /></label>
            <label>{t('acc.mobile', 'Mobile number')}<div className="ph2"><span>{INF}+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} value={ph} onChange={(e) => setPh(e.target.value)} placeholder={t('acc.ten_digit', '10-digit number')} required /></div></label>
            <label>{t('track.captcha', 'Enter the code shown')}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>{cap ? <img src={cap.image} alt="Captcha" width="190" height="60" /> : <span>…</span>}<button type="button" className="btn sm" onClick={newCaptcha}>{t('track.new_code', 'New code')}</button></div>
              <input inputMode="numeric" autoComplete="off" maxLength={5} value={code} onChange={(e) => setCode(e.target.value)} required /></label>
            <p className="vxe" role="alert">{err}</p>
            <button className="btn s mv" type="submit" disabled={busy}>{t('track.btn', 'Track order')}</button>
          </form></div>
        <div className="vxres" ref={out} aria-live="polite">
          {res ? (
            <div className="vxc">
              <p><b>{fmtD(res.date)}</b></p>
              <p><b>{ST[res.status] || res.status}</b></p>
              {res.items.map((x, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, textAlign: 'left' }}>
                  {x.image ? <img src={x.image} alt={x.name} width="64" height="80" style={{ objectFit: 'cover' }} /> : null}<span>{x.name}</span>
                </div>))}
            </div>) : null}
          {res === null ? <EmptyState k="find" title={t('order.nf', 'Order not found')} text={t('track.nf_text', 'We could not find an order with these details. Please check your order ID and mobile number, or ask us on WhatsApp.')}><a className="btn s" href={`https://wa.me/${num}`} target="_blank" rel="noopener">{t('common.chat_whatsapp', 'Chat on WhatsApp')}</a></EmptyState> : null}
        </div>
      </div>
    </>
  )
}
