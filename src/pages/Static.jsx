import { Link, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Band, Icon, Html, WaIcon, useBar } from '../components/ui'
import { usePageTitle } from '../lib/hooks'
import { wa } from '../lib/format'
import { safeUrl } from '../lib/safe'
import NotFound from './NotFound'

export function Policy({ slug: fixed }) {
  const params = useParams()
  const slug = fixed || params.slug
  const { pages, t, c, ready } = useSite()
  const pg = pages.find((x) => x.slug === slug)
  usePageTitle(pg ? pg.title : '')
  const num = c('contact', {}).wa
  useBar(pg ? [
    { t: t('common.shop_collection', 'Shop collection'), i: <Icon n="ic.bag" s={18} />, to: '/shop', cls: 'gl' },
    { t: t('common.ask_whatsapp', 'Ask on WhatsApp'), i: <WaIcon s={18} />, href: wa(num, t('policy.wa_msg', 'Hello Verma Emporium, I have a question.')), ext: 1, cls: 'wgn', pri: 1 }] : null)
  if (!pg) return ready ? <NotFound /> : null
  return (
    <>
      <Band k={t('policy.kicker', 'Policy')} title={pg.title} ico={<Icon n={pg.icon} s={34} />} />
      <div className="pg" style={{ paddingTop: 44 }}>
        {(pg.sections || []).map((s, i) => <div key={i}><h2>{s.h}</h2><Html as="p" html={String(s.p).replace(/\[OWNER:([^\]]*)\]/g, '<mark>[To confirm:$1]</mark>')} /></div>)}
        <div className="pl">{pages.map((x) => <Link key={x.slug} to={'/' + x.slug} className={x.slug === slug ? 'on' : ''}><Icon n={x.icon} s={15} />{x.title}</Link>)}</div>
      </div>
    </>
  )
}

export function About() {
  const { c, t } = useSite()
  const a = c('about', {})
  usePageTitle(a.kicker)
  useBar([{ t: t('about.contact', 'Contact us'), i: <Icon n="ic.phone" s={18} />, to: '/contact', cls: 'gl' }, { t: t('common.shop_collection', 'Shop collection'), i: <Icon n="ic.arrow" s={18} />, to: '/shop', pri: 1 }])
  return (
    <>
      <Band k={a.kicker} title={a.title} />
      <div className="w" style={{ padding: '56px var(--px) 80px' }}>
        <p className="lead">{a.lead}</p>
        <div className="g2">{(a.cards || []).map((x, i) => <div className="us" key={i}><Icon n={x.icon} s={28} /><h3>{x.title}</h3><p>{x.text}</p></div>)}</div>
        <div className="hd" style={{ margin: '52px 0 22px' }}><h2 className="it">{a.who_title}</h2></div>
        <div className="chips">{(a.who || []).map((x) => <span key={x}><Icon n={a.who_icon || 'ic.users'} s={16} />{x}</span>)}</div>
      </div>
    </>
  )
}

export function Contact() {
  const { c, t } = useSite()
  const k = c('contact', {}), pg = c('contact.page', {})
  usePageTitle(pg.kicker)
  const [f, setF] = useStateObj({ a: '', b: '', c: (pg.looking_for || [])[0] || '', d: '' })
  const send = (e) => {
    e && e.preventDefault()
    window.open(wa(k.wa, `${t('contact.wa_hello', 'Hello Verma Emporium,')}\nName: ${f.a}\nCity: ${f.b}\nLooking for: ${f.c}\nDetails: ${f.d}`), '_blank')
  }
  useBar([{ t: t('contact.call', 'Call'), i: <Icon n="ic.phone" s={18} />, href: `tel:+91${k.phone}`, cls: 'gl' }, { t: t('contact.send_wa', 'Send on WhatsApp'), i: <WaIcon s={18} />, cls: 'wgn', pri: 1, fn: () => (f.a.trim() ? send() : document.getElementById('a')?.focus()) }])
  const rows = [['ic.pin', t('contact.address', 'Address'), k.address], ['ic.clock', t('contact.hours', 'Hours'), k.hours], ['ic.chat', 'WhatsApp', k.phone],
    ['ic.mail', t('contact.email', 'Email'), `<a href="mailto:${k.email}">${k.email}</a>`], ['ic.truck', t('contact.delivery', 'Delivery'), pg.delivery_text], ['ic.card', t('contact.payment', 'Payment'), pg.payment_text]]
  return (
    <>
      <Band k={pg.kicker} title={pg.title} />
      <div className="w ct2">
        <div>
          {rows.map((r, i) => <div className="ir" key={i}><span className="ib2"><Icon n={r[0]} s={22} /></span><div><b>{r[1]}</b><Html as="p" html={r[2]} /></div></div>)}
          <a className="btn" target="_blank" rel="noopener" href={safeUrl(k.map_url)}><Icon n="ic.pin" s={16} />{t('contact.map', 'Open in Google Maps')}</a>
        </div>
        <div>
          <h2 className="it" style={{ fontSize: 30 }}>{pg.form_title}</h2>
          <form id="f" onSubmit={send}>
            <label>{t('contact.f_name', 'Name')}<input id="a" required value={f.a} onChange={(e) => setF({ a: e.target.value })} /></label>
            <label>{t('contact.f_city', 'City')}<input id="b" value={f.b} onChange={(e) => setF({ b: e.target.value })} /></label>
            <div className="lb">{t('contact.f_looking', 'Looking for')}<select id="c" value={f.c} onChange={(e) => setF({ c: e.target.value })}>{(pg.looking_for || []).map((o) => <option key={o}>{o}</option>)}</select></div>
            <label>{t('contact.f_details', 'Details')}<textarea id="d" placeholder={t('contact.f_details_ph', 'Budget, size, occasion')} value={f.d} onChange={(e) => setF({ d: e.target.value })} /></label>
            <button className="btn s mv" type="submit"><WaIcon s={16} />{t('contact.send_wa', 'Send on WhatsApp')}</button>
          </form>
        </div>
      </div>
    </>
  )
}
import { useState } from 'react'
function useStateObj(init) { const [s, set] = useState(init); return [s, (p) => set((o) => ({ ...o, ...p }))] }
