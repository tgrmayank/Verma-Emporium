import { createContext, useContext, useEffect, useId, useRef, useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { safeSvg } from '../lib/safe'

/* ---------- Icon (icons are loaded from the database so the admin can change them) ---------- */
export function Icon({ n, s = 20, bare, className }) {
  const { icons } = useSite()
  const d = icons[n]
  if (!d) return null
  const common = { width: s, height: s, viewBox: d.vb, 'aria-hidden': true, dangerouslySetInnerHTML: { __html: safeSvg(d.body) } }
  const cls = bare ? undefined : className || (n.startsWith('ck.') ? 'cki' : 'ic')
  if (d.mode === 'stroke' || d.mode === 'stroke17')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth={d.sw || 1.5} strokeLinecap="round" strokeLinejoin="round" {...common} />
  return <svg className={cls} fill="currentColor" {...common} />
}
export const WaIcon = ({ s = 16 }) => <Icon n="wa" s={s} />

/* ---------- Image or the elegant placeholder ---------- */
const COL = [['#7A2E3A', '#3B1220'], ['#2F4A4A', '#14262A'], ['#5B4A3A', '#2B2112'], ['#4A1F4A', '#1F0B24'], ['#8C6B4A', '#4A3728'], ['#9A4B2A', '#4A200F'], ['#8A2F5A', '#3A1030'], ['#3F5A3A', '#1A2A1A'], ['#B0673A', '#5A2E14'], ['#3A5A8A', '#142440'], ['#A8322E', '#4A1010'], ['#C47B1E', '#5A3308']]
export function Img({ src, i = 0, alt = '' }) {
  const id = 'g' + useId().replace(/:/g, '')
  if (src) return <div className="ph"><img src={src} alt={alt} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" {...(i === 0 ? { fetchpriority: 'high' } : null)} /></div>
  const c = COL[Math.abs(i) % COL.length]
  return (
    <div className="ph">
      <svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={alt}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient></defs>
        <rect width="240" height="300" fill={`url(#${id})`} />
        <g fill="none" stroke="#F5E6D0" strokeWidth="1" opacity=".5"><path d="M120 60c30 40 30 90 0 150-30-60-30-110 0-150z" /><path d="M120 210V80M120 175c-18-12-26-26-30-44M120 175c18-12 26-26 30-44" /><circle cx="120" cy="140" r="92" strokeDasharray="2 7" /></g>
      </svg>
    </div>
  )
}

export const Band = ({ k, title, sub, ico, cpt }) => (
  <div className={'cth' + (cpt ? ' cpt' : '')}>
    {ico ? <div className="bi">{ico}</div> : null}
    <span className="k">{k}</span><h1>{title}</h1>{sub ? <p>{sub}</p> : null}
  </div>
)

export function EmptyState({ k = 'box', title, text = '', children }) {
  const { icons } = useSite()
  const body = (icons['emi.' + k] || icons['emi.box'] || {}).body || ''
  return (
    <div className="emp2">
      <svg className="emi" viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="80" cy="80" r="72" className="bgc" /><circle cx="80" cy="80" r="72" className="rg" />
        <g dangerouslySetInnerHTML={{ __html: safeSvg(body) }} />
      </svg>
      <h3>{title}</h3><p>{text}</p>
      {children ? <div className="emb">{children}</div> : null}
    </div>
  )
}

export const Stars = ({ v, cls = '' }) => <span className={'stars ' + cls} style={{ '--v': v }} role="img" aria-label={`${(+v).toFixed(1)} out of 5 stars`} />

/* ---------- Toast ---------- */
const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [t, setT] = useState({ on: false, msg: '' })
  const timer = useRef()
  const toast = useCallback((msg, action) => {
    setT({ on: true, msg, action }); clearTimeout(timer.current)
    timer.current = setTimeout(() => setT((s) => ({ ...s, on: false })), 2600)
  }, [])
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div id="toast" role="status" className={t.on ? 'on' : ''}>
        <span>{t.msg}</span>
        {t.action ? (t.action.to
          ? <Link to={t.action.to}>{t.action.label}</Link>
          : <a href="#undo" onClick={(e) => { e.preventDefault(); setT((s) => ({ ...s, on: false })); t.action.fn && t.action.fn() }}>{t.action.label}</a>) : null}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- Bottom action bar (shown on every page, like the original) ---------- */
const BarSetCtx = createContext(() => {})
const BarValCtx = createContext(null)
export function BarProvider({ children }) {
  const [items, setItems] = useState(null)
  return <BarSetCtx.Provider value={setItems}><BarValCtx.Provider value={items}>{children}</BarValCtx.Provider></BarSetCtx.Provider>
}
/** useBar(items) – items = [{t,i,to,href,ext,fn,cls,pri,badge,dim,id,pressed}] ; pass null for no bar */
export function useBar(items) {
  const set = useContext(BarSetCtx)
  useEffect(() => { set(items) })
  useEffect(() => () => set(null), []) // eslint-disable-line
}
export function BottomBar() {
  const items = useContext(BarValCtx)
  useEffect(() => { document.body.classList.toggle('bar', !!(items && items.length)) }, [items])
  useEffect(() => () => document.body.classList.remove('bar'), [])
  if (!items || !items.length) return null
  const custom = items.some((x) => x.id)
  return (
    <div id="bar" style={custom ? undefined : { gridTemplateColumns: items.map((x) => (x.pri && items.length > 1 ? 'minmax(0,1.5fr)' : 'minmax(0,1fr)')).join(' ') }}>
      {items.map((x, i) => {
        const cl = ((x.pri ? 'pri ' : '') + (x.cls || '') + (x.dim ? ' dim' : '')).trim()
        const inner = <>{x.i || null}<span>{x.t}</span>{x.badge ? <b className="bn">{x.badge}</b> : null}</>
        if (x.to) return <Link key={i} className={cl} to={x.to}>{inner}</Link>
        if (x.href) return <a key={i} className={cl} href={x.href} {...(x.ext ? { target: '_blank', rel: 'noopener' } : {})}>{inner}</a>
        return <button key={i} id={x.id} type="button" className={cl} aria-pressed={x.pressed} onClick={(e) => x.fn && x.fn(e.currentTarget)} disabled={x.disabled}>{inner}</button>
      })}
    </div>
  )
}

/* ---------- Bottom sheet ---------- */
export function Sheet({ title, onClose, foot, children }) {
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden'
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => { document.documentElement.style.overflow = ''; removeEventListener('keydown', k) }
  }, [onClose])
  const { t } = useSite()
  return (
    <div id="sx" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sxb" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sxh"><b dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(title || '') }} /><button type="button" aria-label={t('common.close', 'Close')} onClick={onClose}><Icon n="ic.x" s={22} /></button></div>
        <div className="sxl">{children}</div>
        {foot ? <div className="sxf">{foot}</div> : null}
      </div>
    </div>
  )
}

/* ---------- “fly to cart” animation ---------- */
export function fly(from, to, done) {
  if (!from || !to || matchMedia('(prefers-reduced-motion:reduce)').matches || !from.animate) { done(); return }
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = from.cloneNode(true), w = Math.min(a.width, 150), h = (w * 4) / 3
  const sx = a.left + a.width / 2 - w / 2, sy = Math.max(80, Math.min(a.top + a.height / 2 - h / 2, innerHeight - h - 90))
  g.removeAttribute('id'); g.className = 'ph fly'; g.style.cssText = `left:${sx}px;top:${sy}px;width:${w}px;height:${h}px`; document.body.appendChild(g)
  const dx = b.left + b.width / 2 - (sx + w / 2), dy = b.top + b.height / 2 - (sy + h / 2)
  g.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, { transform: 'translate(0,-14px) scale(1)', opacity: 1, offset: 0.2 }, { transform: `translate(${dx * 0.35}px,${dy * 0.75}px) scale(.55) rotate(-8deg)`, opacity: 1, offset: 0.65 }, { transform: `translate(${dx}px,${dy}px) scale(.08) rotate(8deg)`, opacity: 0.5 }], { duration: 850, easing: 'cubic-bezier(.45,.05,.3,1)' }).onfinish = () => { g.remove(); done() }
}
export const bump = (e) => { if (!e) return; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') }

/* HTML coming from the database (admin-edited) is sanitised before it is shown */
import DOMPurify from 'dompurify'
export const Html = ({ html, as: T = 'span', ...p }) => <T {...p} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html || '', { ADD_ATTR: ['target', 'rel'] }) }} />
