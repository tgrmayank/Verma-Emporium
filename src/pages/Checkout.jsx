import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { useCoupons } from '../lib/coupons'
import { supabase } from '../lib/supabase'
import { Icon, Img, Sheet, WaIcon, useBar } from '../components/ui'
import { INF } from '../components/brand'
import { setAfter } from './Account'
import { usePageTitle } from '../lib/hooks'
import { cleanPh, wa } from '../lib/format'
import { safeSvg } from '../lib/safe'
import { throttle } from '../lib/throttle'

const StIco = ({ body }) => <svg className="stx" viewBox="0 0 48 48" aria-hidden="true" dangerouslySetInnerHTML={{ __html: safeSvg(body) }} />

function Steps({ cur }) {
  const { t } = useSite()
  const S = [[t('ck.s_cart', 'Cart'), 'bag', '/cart'], [t('ck.s_address', 'Address'), 'pin', '/checkout'], [t('ck.s_payment', 'Payment'), 'card', ''], [t('ck.s_done', 'Done'), 'check', '']]
  return (
    <ol className="ck-st" aria-label="Checkout progress">
      {S.map((x, i) => {
        const st = i < cur ? 'done' : i === cur ? 'on' : ''
        const inner = <><i><Icon n={'ck.' + (i < cur ? 'check' : x[1])} s={17} /></i><span>{x[0]}</span></>
        return <li key={i} className={st} aria-current={i === cur ? 'step' : undefined}>{i < cur && cur < 3 && x[2] ? <Link to={x[2]}>{inner}</Link> : inner}</li>
      })}
    </ol>)
}

function Summary() {
  const { t, byId, P } = useSite()
  const { cart } = useStore()
  const { applied } = useCoupons()
  const rows = cart.map((x) => ({ x, p: byId[x.id] })).filter((r) => r.p)
  const n = rows.reduce((a, r) => a + r.x.q, 0)
  return (
    <details className="ck-sum" open={typeof innerWidth !== 'undefined' && innerWidth >= 900 ? true : undefined}>
      <summary><span><Icon n="ck.bag" s={20} />{t('ck.summary', 'Order summary')} <em>{n} {n === 1 ? t('cart.piece', 'piece') : t('cart.pieces', 'pieces')}</em></span><Icon n="ck.chev" s={18} /></summary>
      <ul className="ck-li">{rows.map(({ x, p }, i) => (
        <li key={i}><Link className="ck-th" to={'/product/' + p.slug} aria-label={p.name}><Img src={p.imgs[0]} i={P.indexOf(p)} alt={p.name} /></Link>
          <div><b>{p.name}</b><small>{x.s ? `${p.sizeLabel} ${x.s} · ` : ''}Qty {x.q}</small></div></li>))}</ul>
      <div className="ck-rw"><span>{t('cart.delivery', 'Delivery')}</span><b className="fr">{t('cart.delivery_val', 'Free across India')}</b></div>
      <div className="ck-rw"><span>{t('cart.payment', 'Payment')}</span><b>{t('ck.prepaid_only', 'Prepaid only')}</b></div>
      {applied ? <div className="ck-rw"><span>{t('cart.coupon', 'Coupon')} {applied.code}</span><b className="fr">{applied.title}</b></div> : null}
      <p className="ck-nt"><Icon n="ck.shield" s={16} /><span>{t('ck.total_note', 'The final amount is confirmed with you on WhatsApp before payment.')}</span></p>
    </details>)
}
const Trust = () => { const { t } = useSite(); return <div className="ck-tr"><span><Icon n="ck.lock" s={20} />{t('ck.t1', 'Secure Razorpay payments')}</span><span><Icon n="ck.truck" s={20} />{t('ck.t2', 'Free delivery in India')}</span><span><Icon n="ck.shield" s={20} />{t('ck.t3', 'No COD, prepaid only')}</span></div> }

function Field({ id, label, val, set, err, o = {}, hint }) {
  const { t } = useSite()
  return (
    <div className={'ck-f' + (err ? ' bad' : '')} id={id + '-w'}>
      <label htmlFor={id}>{label}{o.opt ? <> <em>({t('common.optional', 'optional')})</em></> : null}</label>
      {o.ph2
        ? <div className="ck-ph"><span>{INF}+91</span><input id={id} type="tel" inputMode="numeric" autoComplete={o.ac || 'off'} maxLength={14} value={val} onChange={(e) => set(e.target.value)} placeholder={o.p || ''} /></div>
        : <input id={id} inputMode={o.im} autoComplete={o.ac || 'off'} maxLength={o.ml || 80} value={val} onChange={(e) => set(e.target.value)} placeholder={o.p || ''} />}
      {hint ? <span className={'ck-hint' + (hint.cls ? ' ' + hint.cls : '')} id={id + '-h'}>{hint.text}</span> : null}
      <span className="ck-e" role="alert">{err}</span>
    </div>)
}

const normSt = (x, states) => {
  const k = String(x || '').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim()
  const al = { orissa: 'odisha', uttaranchal: 'uttarakhand', pondicherry: 'puducherry', 'dadra and nagar haveli': 'dadra and nagar haveli and daman and diu', 'daman and diu': 'dadra and nagar haveli and daman and diu', 'nct of delhi': 'delhi', 'andaman and nicobar': 'andaman and nicobar islands' }
  const m = states.find((y) => y.name.toLowerCase() === (al[k] || k)); return m ? m.name : ''
}
async function pinLookup(v, p2, p3) {
  const get = async (u) => { const c = new AbortController(), tm = setTimeout(() => c.abort(), 6000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw 0; return await r.json() } finally { clearTimeout(tm) } }
  try { const d = await get('https://api.postalpincode.in/pincode/' + v), o = d && d[0] && d[0].PostOffice && d[0].PostOffice[0]; if (o) return { city: o.District || o.Block || o.Name || '', state: o.State || '' }; if (d && d[0] && String(d[0].Status).toLowerCase() === 'error') return { none: 1 } } catch { /* try next */ }
  try { const d = await get('https://api.zippopotam.us/in/' + v), q = d && d.places && d.places[0]; if (q) return { city: q['place name'] || '', state: q.state || '' } } catch { /* try next */ }
  const st = p3[v.slice(0, 3)] || p2[v.slice(0, 2)]; return st ? { state: st, offline: 1 } : { fail: 1 }
}

function StateSheet({ cur, onPick, onClose }) {
  const { states, t } = useSite()
  const [q, setQ] = useState('')
  const list = states.filter((s) => !q.trim() || (s.name + ' ' + (s.landmark || '')).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Sheet title={t('ck.select_state', 'Select state')} onClose={onClose}>
      <div className="stsr"><input type="search" placeholder={t('ck.search_state', 'Search your state')} autoComplete="off" aria-label="Search state" value={q} onChange={(e) => setQ(e.target.value)} autoFocus /></div>
      <div className="stl" role="listbox">
        {list.map((s) => (
          <button key={s.name} type="button" className={'sto' + (s.name === cur ? ' on' : '')} role="option" aria-selected={s.name === cur} onClick={() => onPick(s.name)}>
            <span className="sti2"><StIco body={s.icon_body} /></span><span className="stt"><b>{s.name}</b><small>{s.landmark}</small></span>
            <span className="stc">{s.name === cur ? <Icon n="ck.check" s={20} /> : null}</span></button>))}
        {!list.length ? <div className="stne">{t('ck.no_state', 'No state found')}</div> : null}
      </div>
    </Sheet>)
}

function AddressStep() {
  const { t, states, c } = useSite()
  const { addr, setAddr, setChk } = useStore()
  const { profile } = useAuth()
  const nav = useNavigate()
  const a = addr || {}
  const [v, setV] = useState({ name: a.name || profile?.name || '', phone: a.phone || profile?.phone || '', alt: a.alt || '', pin: a.pin || '', city: a.city || '', state: a.state || '', house: a.house || '', area: a.area || '', landmark: a.landmark || '', type: a.type || 'home', save: a.save !== false })
  const [er, setEr] = useState({})
  const [hint, setHint] = useState(null)
  const [sheet, setSheet] = useState(false)
  const auto = useRef({ c: '', s: '' }), seq = useRef(0)
  usePageTitle(t('ck.delivery_address', 'Delivery address'), 'short')
  const set = (k) => (val) => { setV((o) => ({ ...o, [k]: val })); setEr((e) => ({ ...e, [k]: '' })) }
  const onPin = (val) => {
    const d = val.replace(/\D/g, ''); set('pin')(d); setHint(null)
    if (d.length !== 6) return
    const my = ++seq.current; setHint({ text: t('ck.checking_pin', 'Checking pincode…') })
    pinLookup(d, c('pin.prefix2', {}), c('pin.prefix3', {})).then((r) => {
      if (my !== seq.current) return
      if (r.none) return setHint({ cls: 'bad', text: t('ck.pin_none', 'We could not find this pincode. Please check it.') })
      if (r.fail) return setHint({ cls: 'warn', text: t('ck.pin_fail', 'Could not check the pincode right now. Please select your state and type your city.') })
      const dn = r.city || '', m = normSt(r.state, states)
      setV((o) => ({ ...o, city: dn && (!o.city.trim() || o.city === auto.current.c) ? (auto.current.c = dn) : o.city, state: m && (!o.state || o.state === auto.current.s) ? (auto.current.s = m) : o.state }))
      setHint({ text: r.offline ? `✓ ${m} · ${t('ck.type_city', 'please type your city')}` : '✓ ' + (dn ? dn + ', ' : '') + (m || r.state) })
    })
  }
  const next = (e) => {
    e && e.preventDefault()
    const E = {}, name = v.name.trim().replace(/\s+/g, ' '), ph = cleanPh(v.phone), alt = cleanPh(v.alt)
    if (name.length < 2) E.name = t('ck.e_name', 'Please enter the full name.')
    if (!/^[6-9]\d{9}$/.test(ph)) E.phone = t('ck.e_phone', 'Please enter a valid 10-digit mobile number.')
    if (alt && !/^[6-9]\d{9}$/.test(alt)) E.alt = t('ck.e_alt', 'Please enter a valid 10-digit number or leave it empty.')
    if (!/^[1-9]\d{5}$/.test(v.pin)) E.pin = t('ck.e_pin', 'Please enter a valid 6-digit pincode.')
    if (v.city.trim().length < 2) E.city = t('ck.e_city', 'Please enter your city or district.')
    if (!v.state) E.state = t('ck.e_state', 'Please select your state.')
    if (!v.house.trim()) E.house = t('ck.e_house', 'Please enter your house or flat number.')
    if (v.area.trim().length < 3) E.area = t('ck.e_area', 'Please enter your area or street.')
    setEr(E); const first = Object.keys(E)[0]
    if (first) { const el = document.getElementById({ name: 'an', phone: 'ap', alt: 'aq', pin: 'ak', city: 'ac', state: 'asb', house: 'ah', area: 'ar' }[first]); el && el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
    const d = { ...v, name, phone: ph, alt, city: v.city.trim(), house: v.house.trim(), area: v.area.trim(), landmark: v.landmark.trim() }
    setAddr(d, v.save); setChk((s) => ({ ...s, ok: true })); nav('/checkout/payment')
  }
  useBar([{ t: t('ck.back_cart', 'Back to cart'), i: <Icon n="ck.back" s={18} />, to: '/cart', cls: 'gl' }, { t: t('ck.continue_pay', 'Continue to payment'), i: <Icon n="ck.next" s={18} />, pri: 1, fn: next }])
  const st = states.find((s) => s.name === v.state)
  return (
    <div className="w ck"><Steps cur={1} />
      <div className="ck-grid">
        <form id="af" className="ck-form" noValidate autoComplete="on" onSubmit={next}>
          <section className="ck-card"><h2><Icon n="ck.user" s={22} />{t('ck.contact', 'Contact details')}</h2>
            <div className="ck-g2"><Field id="an" label={t('acc.full_name', 'Full name')} val={v.name} set={set('name')} err={er.name} o={{ ac: 'name', ml: 60, p: t('ck.name_ph', 'Name of the person receiving the order') }} />
              <Field id="ap" label={t('acc.mobile', 'Mobile number')} val={v.phone} set={set('phone')} err={er.phone} o={{ ph2: 1, ac: 'tel-national', p: t('acc.ten_digit', '10-digit number') }} /></div>
            <Field id="aq" label={t('ck.alt', 'Alternate mobile')} val={v.alt} set={set('alt')} err={er.alt} o={{ ph2: 1, opt: 1, p: t('common.optional_cap', 'Optional') }} /></section>
          <section className="ck-card"><h2><Icon n="ck.pin" s={22} />{t('ck.delivery_address', 'Delivery address')}</h2>
            <div className="ck-g2"><Field id="ak" label={t('ck.pincode', 'Pincode')} val={v.pin} set={onPin} err={er.pin} hint={hint || { text: '' }} o={{ im: 'numeric', ml: 6, ac: 'postal-code', p: t('ck.pin_ph', '6-digit pincode') }} />
              <Field id="ac" label={t('ck.city', 'City / District')} val={v.city} set={set('city')} err={er.city} o={{ ac: 'address-level2', ml: 50 }} /></div>
            <div className={'ck-f' + (er.state ? ' bad' : '')} id="as-w"><label htmlFor="asb">{t('ck.state', 'State')}</label>
              <button type="button" className={'stb' + (v.state ? ' on' : '')} id="asb" aria-haspopup="dialog" onClick={() => setSheet(true)}>
                <span className="sti" id="asi">{st ? <StIco body={st.icon_body} /> : <Icon n="ic.pin" s={18} />}</span><span className="stn" id="asn">{v.state || t('ck.select_state', 'Select state')}</span><Icon n="ck.chev" s={18} /></button>
              <span className="ck-e" role="alert">{er.state}</span></div>
            <Field id="ah" label={t('ck.house', 'House / Flat / Building no.')} val={v.house} set={set('house')} err={er.house} o={{ ac: 'address-line1', ml: 80, p: t('ck.house_ph', 'e.g. 12, Shanti Apartments') }} />
            <Field id="ar" label={t('ck.area', 'Area / Street / Locality')} val={v.area} set={set('area')} err={er.area} o={{ ac: 'address-line2', ml: 100, p: t('ck.area_ph', 'e.g. Old Avas Vikas Colony') }} />
            <Field id="al" label={t('ck.landmark', 'Landmark')} val={v.landmark} set={set('landmark')} o={{ opt: 1, ml: 80, p: t('ck.landmark_ph', 'e.g. Near Thukral Confectionery') }} />
            <div className="ck-f"><span className="ck-lb">{t('ck.addr_type', 'Address type')}</span>
              <div className="ck-ty" role="radiogroup" aria-label="Address type">{[['home', t('ck.home', 'Home')], ['work', t('ck.work', 'Work')], ['other', t('ck.other', 'Other')]].map(([k, l]) => (
                <label key={k}><input type="radio" name="at" value={k} checked={v.type === k} onChange={() => setV((o) => ({ ...o, type: k }))} /><span><Icon n={'ck.' + k} s={18} />{l}</span></label>))}</div></div>
            <label className="ck-sv"><input type="checkbox" checked={v.save} onChange={(e) => setV((o) => ({ ...o, save: e.target.checked }))} /><span>{t('ck.save_addr', 'Save this address on this device for next time')}</span></label></section>
        </form>
        <Summary />
      </div>
      {sheet ? <StateSheet cur={v.state} onClose={() => setSheet(false)} onPick={(n) => { set('state')(n); setSheet(false) }} /> : null}
    </div>)
}

const AddrHtml = ({ a }) => <><b>{a.name}</b><span>+91 {a.phone}{a.alt ? ` · +91 ${a.alt}` : ''}</span><span>{a.house}, {a.area}{a.landmark ? ', ' + a.landmark : ''}</span><span>{a.city}, {a.state} – {a.pin}</span></>

function PaymentStep() {
  const { t, pay, c } = useSite()
  const { cart, setCart, addr, chk, setChk, setLast, setCoupon } = useStore()
  const { refreshOrders } = useAuth()
  const { applied } = useCoupons()
  const nav = useNavigate()
  const [agree, setAgree] = useState(false), [err, setErr] = useState(''), [shake, setShake] = useState(false), [busy, setBusy] = useState(false)
  const m = pay.find((x) => x.id === chk.pay) || pay[0]
  usePageTitle(t('ck.payment', 'Payment'), 'short')
  const place = async () => {
    if (!agree) { setErr(t('ck.e_agree', 'Please tick the box to agree, then place your order.')); setShake(true); setTimeout(() => setShake(false), 700); return }
    if (!cart.length || !addr || busy) return
    if (!throttle('place', 3, 60000)) return setErr(t('ck.e_rate', 'Too many attempts. Please wait a minute and try again.'))
    setBusy(true); setErr('')
    const { data: id, error } = await supabase.rpc('place_order', { p_items: cart.map((x) => ({ id: x.id, s: x.s, q: x.q })), p_addr: addr, p_coupon: applied ? applied.code : '', p_pay: m.title })
    setBusy(false)
    if (error) return setErr(error.message)
    const names = Object.fromEntries(idNames(cart))
    setLast({ id, items: cart.map((x) => ({ n: names[x.id] || '', q: x.q, s: x.s || '' })), addr, pay: m.title, coupon: applied ? { code: applied.code, t: applied.title } : null })
    setCart([]); setCoupon(''); setChk((s) => ({ ...s, ok: false })); refreshOrders(); nav('/checkout/done')
  }
  const { byId } = useSite()
  const idNames = (cc) => cc.map((x) => [x.id, byId[x.id]?.name])
  useBar([{ t: t('common.back', 'Back'), i: <Icon n="ck.back" s={18} />, to: '/checkout', cls: 'gl' }, { t: t('ck.place', 'Place order'), i: <Icon n="ck.lock" s={18} />, pri: 1, fn: place, disabled: busy }])
  return (
    <div className="w ck"><Steps cur={2} />
      <div className="ck-grid">
        <div className="ck-form">
          <section className="ck-card"><h2><Icon n="ck.pin" s={22} />{t('ck.delivering_to', 'Delivering to')}</h2><div className="ck-ad"><div><AddrHtml a={addr} /></div><Link className="ck-ch" to="/checkout"><Icon n="ck.edit" s={16} />{t('ck.change', 'Change')}</Link></div></section>
          <section className="ck-card"><h2><Icon n="ck.card" s={22} />{t('ck.select_pay', 'Select payment method')}</h2>
            <div role="radiogroup" aria-label="Payment method">
              {pay.map((x) => (
                <label className="ck-pm" key={x.id}><input type="radio" name="pm" value={x.id} checked={x.id === m.id} onChange={() => setChk((s) => ({ ...s, pay: x.id }))} />
                  <span className="ck-pi"><Icon n={x.icon} s={24} /></span><span className="ck-pt"><b>{x.title}{x.tag ? <i className="ck-tg">{x.tag}</i> : null}</b><small>{x.description}</small></span><span className="ck-rd" aria-hidden="true" /></label>))}
              <div className="ck-pm off" aria-disabled="true"><span className="ck-pi"><Icon n="ck.ban" s={24} /></span><span className="ck-pt"><b>{t('ck.cod', 'Cash on Delivery')}<i className="ck-tg no">{t('ck.cod_na', 'Not available')}</i></b><small>{t('ck.cod_note', 'All orders are prepaid')}</small></span></div>
            </div>
            <p className="ck-mh" aria-live="polite"><Icon n="ck.lock" s={18} /><span>{m.hint}</span></p></section>
          <section className="ck-card"><label className={'ck-tm' + (shake ? ' bad' : '')}><input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErr('') }} />
            <span>{t('ck.agree_a', 'I agree to the')} <Link to="/terms" target="_blank">{t('acc.terms', 'Terms')}</Link>, <Link to="/payment" target="_blank">{t('ck.pay_policy', 'Payment Policy')}</Link> {t('acc.and', 'and')} <Link to="/returns" target="_blank">{t('ck.ret_policy', 'Returns & Exchange Policy')}</Link>. {t('ck.agree_b', 'I understand a full unboxing video is needed for any return claim.')}</span></label>
            <p className="ck-e" role="alert">{err}</p></section>
          <Trust />
        </div>
        <Summary />
      </div>
    </div>)
}

function DoneStep() {
  const { t, c } = useSite()
  const { chk } = useStore()
  const o = chk.last
  usePageTitle(t('ck.order_placed', 'Order placed'), 'short')
  useBar(null)
  if (!o) return <Navigate to="/" replace />
  const a = o.addr, n = o.items.reduce((s, x) => s + (+x.q || 0), 0), num = c('contact', {}).wa
  const msg = `${t('ck.wa_hello', 'Hello Verma Emporium, I want to place this order.')}\nOrder ID: ${o.id}\n\nItems:\n${o.items.map((x, i) => `${i + 1}. ${x.n}${x.s ? ' | Size: ' + x.s : ''} | Qty: ${x.q}`).join('\n')}\n\nDeliver to:\n${a.name}, +91 ${a.phone}\n${a.house}, ${a.area}${a.landmark ? ', ' + a.landmark : ''}\n${a.city}, ${a.state} - ${a.pin}${o.coupon ? `\n\nCoupon: ${o.coupon.code} (${o.coupon.t})` : ''}\n\nPayment preference: ${o.pay}`
  return (
    <div className="w ck"><Steps cur={3} />
      <div className="ck-ok">
        <svg className="ck-tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l8 8 14-16" /></svg>
        <span className="k">{t('ck.one_last', 'One last step')}</span><h1>{t('ck.thanks', 'Thank you, {name}!', { name: a.name.split(' ')[0] })}</h1>
        <p>{t('ck.done_text', 'Please send your order to us on WhatsApp using the button below. It is confirmed only after we reply and payment is received. Keep your order ID safe to track your order.')}</p>
        <div className="ck-id"><span>{t('track.order_id', 'Order ID')}</span><b>{o.id}</b></div>
        <div className="ck-cta"><a className="btn s" target="_blank" rel="noopener" href={wa(num, msg)}><WaIcon s={16} />{t('ck.send_wa', 'Send order on WhatsApp')}</a><Link className="btn" to="/shop">{t('ck.continue', 'Continue shopping')}</Link></div>
      </div>
      <div className="ck-dg">
        <section className="ck-card"><h2><Icon n="ck.bag" s={22} />{t('ck.your_items', 'Your items')} <em>{n}</em></h2><ul className="ck-li">{o.items.map((x, i) => <li key={i}><div><b>{x.n}</b><small>{x.s ? `Size ${x.s} · ` : ''}Qty {x.q}</small></div></li>)}</ul></section>
        <section className="ck-card"><h2><Icon n="ck.pin" s={22} />{t('ck.delivery_address', 'Delivery address')}</h2><div className="ck-ad"><div><AddrHtml a={a} /></div></div>
          <p className="ck-mh"><Icon n="ck.card" s={18} /><span>{t('ck.pay_method', 'Payment method:')} <b>{o.pay}</b>. {t('ck.prepaid_only', 'Prepaid only')}.</span></p></section>
      </div>
    </div>)
}

export default function Checkout() {
  const { step } = useParams()
  const { cart, chk, addr } = useStore()
  const { complete, loading } = useAuth()
  if (step === 'done') return <DoneStep />
  if (!cart.length) return <Navigate to="/cart" replace />
  if (loading) return null
  if (!complete) { setAfter('/checkout'); return <Navigate to="/account" replace /> }
  if (step === 'payment') return chk.ok && addr ? <PaymentStep /> : <Navigate to="/checkout" replace />
  return <AddressStep />
}
