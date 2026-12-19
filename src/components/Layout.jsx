import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Seo from './Seo'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { Icon, WaIcon, BottomBar, useToast } from './ui'
import { safeUrl } from '../lib/safe'
import VisitorCounter from './VisitorCounter'

const CookieCtx = createContext(() => {})
export const useCookiePrefs = () => useContext(CookieCtx)

/* ---------- category dropdown (desktop "Shop" hover + Shop page picker) ---------- */
export function useMenuCats() {
  const { categories, t } = useSite()
  return [{ slug: '', name: t('menu.shop_all', 'Shop All'), icon: 'ph.squares-four' }, ...categories.filter((c) => c.show_in_menu).map((c) => ({ slug: c.slug, name: c.name, icon: c.menu_icon || 'ph.tag' }))]
}
export function CatDropdown({ cur, pick, trigger }) {
  const cats = useMenuCats()
  const [open, setOpen] = useState(false)
  const box = useRef(), timer = useRef()
  useEffect(() => {
    const f = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f)
  }, [])
  useEffect(() => { setOpen(false) }, [cur])
  return (
    <div className={'cm' + (pick ? ' pick' : '')} ref={box}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { clearTimeout(timer.current); setOpen(true) } }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') timer.current = setTimeout(() => setOpen(false), 180) }}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open ? (
        <div className="cml">
          {cats.map((c) => (
            <Link key={c.slug} to={'/shop' + (c.slug ? '/' + c.slug : '')} className={c.slug === (cur || '') ? 'on' : ''} onClick={() => setOpen(false)}>
              <Icon n={c.icon} s={20} /><span>{c.name}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- announcement strip ---------- */
function Announce() {
  const { c } = useSite()
  const items = c('announce', [])
  const one = items.map((m, i) => <span key={i}><Icon n={m.icon} s={14} />{m.text}</span>)
  return (
    <div className="ann" role="marquee" aria-label={items.map((m) => m.text).join(', ')}>
      <div className="tr" id="mq" aria-hidden="true">{one}{one}{one}{one}</div>
    </div>
  )
}

/* ---------- header + slide-in menu ---------- */
function Header({ onMenu, menuOpen }) {
  const { c, t } = useSite()
  const { pieces, wish } = useStore()
  const { complete } = useAuth()
  const { pathname } = useLocation()
  const brand = c('brand', {}), contact = c('contact', {})
  const first = '/' + (pathname.split('/')[1] || '')
  const acct = complete ? t('menu.my_account', 'My Account') : t('menu.login', 'Login')
  return (
    <header>
      <div className="w nav">
        <Link to="/" className="logo" aria-label={`${brand.name} home`}>
          <img className="lm" src={brand.logo} alt="" width="68" height="40" />
          <span>{brand.name}<small>{brand.sub}</small></span>
        </Link>
        <nav className="lk" id="lk">
          {c('nav', []).map((n) => {
            const link = <Link key={n.to} to={n.to} className={first === n.to ? 'on' : ''}><Icon n={n.icon} s={17} />{n.label}</Link>
            return n.to === '/shop'
              ? <CatDropdown key={n.to} cur={null} trigger={() => link} />
              : link
          })}
        </nav>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <a className="ib tel" href={`tel:+91${contact.phone}`} aria-label={t('header.call', 'Call us')}><Icon n="ic.phone" s={18} /></a>
          <Link className="ib" id="ac0" to="/account" aria-label={acct} title={acct}><Icon n="ic.user" s={19} /></Link>
          <Link className="ib hb" id="wl" to="/wishlist" aria-label={t('header.wishlist', 'Wishlist')}><Icon n="ph.heart" s={19} /><b id="wc0" hidden={!wish.length}>{wish.length}</b></Link>
          <Link className="ib hb" id="cl" to="/cart" aria-label={t('header.cart', 'Cart')}><Icon n="ph.cart" s={19} /><b id="cc0" hidden={!pieces}>{pieces}</b></Link>
          <button className="ib bur" id="bur" aria-label={t('header.menu', 'Menu')} aria-expanded={menuOpen} onClick={() => onMenu(true)}><Icon n="ic.burger" s={18} /></button>
        </div>
      </div>
    </header>
  )
}

function MenuDrawer({ open, onClose }) {
  const { c, t, pages } = useSite()
  const { complete } = useAuth()
  const { pathname } = useLocation()
  const cats = useMenuCats()
  const contact = c('contact', {})
  const acct = complete ? t('menu.my_account', 'My Account') : t('menu.login', 'Login')
  useEffect(() => { document.documentElement.style.overflow = open ? 'hidden' : ''; return () => { document.documentElement.style.overflow = '' } }, [open])
  useEffect(() => { onClose() }, [pathname]) // eslint-disable-line
  useEffect(() => { const k = (e) => e.key === 'Escape' && open && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open, onClose])
  const Row = ({ to, label, icon }) => <Link to={to} className={to === pathname ? 'on' : ''} onClick={onClose}><Icon n={icon} s={22} /><span>{label}</span><Icon n="ph.caret-right" s={16} /></Link>
  const Group = ({ title, icon, rows }) => {
    const hasOn = rows.some((r) => r.to === pathname)
    const [o, setO] = useState(hasOn)
    const touch = useRef(false)
    return (
      <div className="acc"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setO(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !hasOn && setO(false)}>
        <button type="button" className="acb" aria-expanded={o}
          onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse' }}
          onClick={(e) => setO(touch.current || e.detail === 0 ? !o : true)}>
          <Icon n={icon} s={22} /><span>{title}</span><Icon n="ph.caret-right" s={16} />
        </button>
        <div className="acp" hidden={!o}>{rows.map((r) => <Row key={r.to} {...r} />)}</div>
      </div>
    )
  }
  return (
    <>
      <div id="mbg" className={open ? 'o' : ''} onClick={onClose} />
      <aside className={'mn' + (open ? ' o' : '')} id="mn" aria-label="Menu" inert={open ? undefined : ''}>
        <div className="mt"><b>{t('menu.title', 'Menu')}</b><button type="button" id="mx" aria-label={t('menu.close', 'Close menu')} onClick={onClose}><Icon n="ph.x" s={24} /></button></div>
        <div className="ml">
          <Row to="/" label={t('menu.home', 'Home')} icon="ph.house" />
          <Group title={t('menu.categories', 'Categories')} icon="ph.squares-four" rows={cats.map((x) => ({ to: '/shop' + (x.slug ? '/' + x.slug : ''), label: x.name, icon: x.icon }))} />
          <Group title={t('menu.account_orders', 'Account & Orders')} icon="ph.user" rows={[
            { to: '/account', label: acct, icon: 'ph.user' },
            ...(complete ? [{ to: '/orders', label: t('menu.my_orders', 'My Orders'), icon: 'ph.file-text' }] : [{ to: '/track', label: t('menu.track', 'Track Order'), icon: 'ph.truck' }]),
          ]} />
          <Group title={t('menu.policies', 'Policies')} icon="ph.file-text" rows={pages.map((p) => ({ to: '/' + p.slug, label: p.footer_label || p.title, icon: PAGE_MENU_ICON[p.slug] || 'ph.file-text' }))} />
          <Group title={t('menu.help', 'Help')} icon="ph.info" rows={[{ to: '/about', label: t('menu.about', 'About Us'), icon: 'ph.info' }, { to: '/contact', label: t('menu.contact', 'Contact'), icon: 'ph.phone' }]} />
          <a href={`https://wa.me/${contact.wa}`} target="_blank" rel="noopener"><WaIcon s={22} /><span>{t('menu.whatsapp', 'Chat on WhatsApp')}</span></a>
        </div>
      </aside>
    </>
  )
}
const PAGE_MENU_ICON = { shipping: 'ph.truck', payment: 'ph.credit-card', returns: 'ph.arrow-counter-clockwise', privacy: 'ph.lock-simple', terms: 'ph.file-text', cookies: 'ph.info' }

/* ---------- social row + footer ---------- */
const IGI = <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>
const MPI = <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21.5s-7-6.1-7-11.5a7 7 0 0114 0c0 5.4-7 11.5-7 11.5z" /><circle cx="12" cy="10" r="2.6" /></svg>
const MLI = <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7.5l8 6 8-6" /></svg>

function Footer() {
  const { c, t, categories, pages } = useSite()
  const { complete } = useAuth()
  const { openPrefs } = { openPrefs: useCookiePrefs() }
  const brand = c('brand', {}), contact = c('contact', {}), soc = c('social', {}), fi = c('footer.icons', {})
  const fb = safeUrl(soc.facebook_url) !== '#' && soc.facebook_url || 'https://www.facebook.com/search/top?q=' + encodeURIComponent(soc.facebook_name || '')
  const L = [
    soc.instagram && [`Instagram @${soc.instagram}`, `https://www.instagram.com/${soc.instagram}/`, IGI],
    [`Facebook ${soc.facebook_name || ''}`, fb, <Icon n="sh.facebook-logo" s={28} bare />],
    contact.email && [`Email ${contact.email}`, `mailto:${contact.email}`, MLI],
    [`WhatsApp ${contact.phone}`, `https://wa.me/${contact.wa}`, <WaIcon s={28} />],
    [t('footer.maps', 'Open shop location in Google Maps'), safeUrl(contact.map_url), MPI],
  ].filter(Boolean)
  const acct = complete ? t('menu.my_account', 'My Account') : t('menu.login', 'Login')
  return (
    <footer>
      <div className="w">
        <div className="fg">
          <div>
            <div className="logo"><img className="lm" src={brand.logo} alt="" width="68" height="40" /><span>{brand.name}</span></div>
            <p style={{ color: 'var(--tan)', marginTop: 14 }}>{brand.tagline}</p>
            <VisitorCounter />
          </div>
          <div>
            <h4>{t('footer.shop', 'Shop')}</h4>
            {categories.filter((x) => x.show_in_footer).map((x) => <Link key={x.slug} className="ci" to={'/shop/' + x.slug}><Icon n={fi[x.slug] || x.menu_icon || fi.default || 'ic.tag'} s={15} />{x.footer_label || x.name}</Link>)}
            {!complete ? <Link className="ci" to="/track"><Icon n="ic.truck" s={15} />{t('menu.track', 'Track Order')}</Link> : null}
            <Link className="ci" to="/account" id="fal"><Icon n="ic.user" s={15} />{acct}</Link>
          </div>
          <div>
            <h4>{t('footer.policies', 'Policies')}</h4>
            {pages.filter((p) => p.show_in_footer).map((p) => <Link key={p.slug} className="ci" to={'/' + p.slug}><Icon n={p.icon || 'ic.file'} s={15} />{p.footer_label || p.title}</Link>)}
            <a href="#cookie-settings" onClick={(e) => { e.preventDefault(); openPrefs() }}>{t('footer.cookie_settings', 'Cookie Settings')}</a>
          </div>
          <div>
            <h4>{t('footer.visit', 'Visit & Contact')}</h4>
            <div id="fct">
              <p className="ci"><Icon n="ic.pin" s={17} /><span>{contact.address_footer}</span></p>
              <a className="ci" target="_blank" rel="noopener" href={`https://wa.me/${contact.wa}`}><Icon n="ic.chat" s={17} /><span>{t('footer.whatsapp', 'WhatsApp:')} {contact.phone}</span></a>
              <a className="ci" href={`mailto:${contact.email}`}><Icon n="ic.mail" s={17} /><span>{contact.email}</span></a>
              <a className="ci" href={`tel:+91${contact.phone}`}><Icon n="ic.phone" s={17} /><span>{t('footer.call', 'Call:')} {contact.phone}</span></a>
              <p className="ci"><Icon n="ic.clock" s={17} /><span>{contact.hours}</span></p>
              <div className="soc" aria-label={t('footer.follow', 'Follow and contact us')}>
                {L.map((x, i) => <a key={i} href={x[1]} target="_blank" rel="noopener" aria-label={x[0]} title={x[0]}>{x[2]}</a>)}
              </div>
            </div>
          </div>
        </div>
        <div className="cp"><span>© {new Date().getFullYear()} {brand.name}. {t('footer.rights', 'All rights reserved.')}</span><span>{t('footer.right_text', 'Free delivery across India · Prepaid only')}</span></div>
      </div>
    </footer>
  )
}

/* ---------- cookie banner (DPDP) ---------- */
function Cookies({ prefsOpen, setPrefsOpen }) {
  const { c, t } = useSite()
  const { consent, setConsent, fnOk } = useStore()
  const toast = useToast()
  const [lang, setLang] = useState('en')
  const [fn, setFn] = useState(fnOk)
  const box = useRef()
  const T = c('cookie.' + lang, c('cookie.en', {}))
  useEffect(() => { if (prefsOpen) setFn(fnOk) }, [prefsOpen, fnOk])
  useEffect(() => {
    if (consent || !box.current || !window.ResizeObserver) return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--ckh', box.current.offsetHeight + 'px'))
    ro.observe(box.current); return () => ro.disconnect()
  }, [consent])
  useEffect(() => { const k = (e) => e.key === 'Escape' && setPrefsOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [setPrefsOpen])
  const done = (v) => { setConsent(v); setPrefsOpen(false); toast(v ? t('cookie.saved', 'Cookie choice saved') : t('cookie.off', 'Optional cookies are off')) }
  return (
    <>
      <div id="ck" role="region" aria-label="Cookie notice" aria-labelledby="ckt" hidden={!!consent} ref={box}>
        <div className="cxb">
          <div className="cxh"><b id="ckt">{T.t}</b><button type="button" id="ckl" lang={lang === 'en' ? 'hi' : 'en'} onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>{T.l}</button></div>
          <p>{T.p}</p>
          <div className="cxa">
            <button type="button" onClick={() => done(false)}>{T.rej}</button>
            <button type="button" onClick={() => done(true)}>{T.acc}</button>
            <button type="button" className="o" onClick={() => setPrefsOpen(true)}>{T.cus}</button>
          </div>
          <p className="cxl"><Link to="/cookies">{T.pol}</Link> · <Link to="/privacy">{T.pv}</Link></p>
        </div>
      </div>
      <div id="cm" hidden={!prefsOpen} role="dialog" aria-modal="true" aria-labelledby="cmt" onClick={(e) => e.target === e.currentTarget && setPrefsOpen(false)}>
        <div className="cxm" role="document">
          <h2 id="cmt">{T.mt}</h2><p>{T.mp}</p>
          <div className="cxt"><div><b>{T.n1}</b><span>{T.n2}</span></div><label><input type="checkbox" checked disabled readOnly /> {T.al}</label></div>
          <div className="cxt"><div><b>{T.f1}</b><span>{T.f2}</span></div><label><input type="checkbox" checked={fn} onChange={(e) => setFn(e.target.checked)} /> {T.on}</label></div>
          <div className="cxa">
            <button type="button" onClick={() => done(fn)}>{T.sv}</button>
            <button type="button" className="o" onClick={() => done(true)}>{T.acc}</button>
            <button type="button" className="o" onClick={() => done(false)}>{T.rej}</button>
          </div>
          <p className="cxl"><Link to="/cookies" onClick={() => setPrefsOpen(false)}>{T.pol}</Link> · <Link to="/privacy" onClick={() => setPrefsOpen(false)}>{T.pv}</Link></p>
        </div>
      </div>
    </>
  )
}

export default function Layout() {
  const { c, t } = useSite()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const [prefs, setPrefs] = useState(false)
  const contact = c('contact', {}), brand = c('brand', {})
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const l = document.querySelector('link[rel="icon"]'); if (l && brand.favicon) l.href = brand.favicon
  }, [brand.favicon])
  return (
    <CookieCtx.Provider value={() => setPrefs(true)}>
      <Seo />
      <Announce />
      <Header onMenu={setMenu} menuOpen={menu} />
      <MenuDrawer open={menu} onClose={() => setMenu(false)} />
      <main id="app"><Outlet /><BottomBar /></main>
      <Footer />
      <a className="wa" id="fl" href={`https://wa.me/${contact.wa}`} target="_blank" rel="noopener" aria-label={t('common.chat_whatsapp', 'Chat on WhatsApp')}><WaIcon s={32} /></a>
      <Cookies prefsOpen={prefs} setPrefsOpen={setPrefs} />
    </CookieCtx.Provider>
  )
}
