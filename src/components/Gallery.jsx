import { useEffect, useRef, useState } from 'react'
import { Img } from './ui'
import { useSite } from '../lib/content'

/* ---------- full screen zoom (pinch, wheel, drag, swipe) ---------- */
function Zoom({ slides, start, onSync, onClose, pi, name }) {
  const { t } = useSite()
  const [i, setI] = useState(start)
  const s = useRef(), h = useRef(), hint = useRef()
  const S = useRef({ k: 1, x: 0, y: 0, pts: new Map(), base: null, start: null, multi: false })
  const n = slides.length

  const paint = () => {
    const st = S.current, el = h.current, box = s.current; if (!el || !box) return
    const mx = ((st.k - 1) * el.offsetWidth) / 2, my = Math.max(0, (st.k * el.offsetHeight - box.clientHeight) / 2)
    st.x = Math.max(-mx, Math.min(mx, st.x)); st.y = Math.max(-my, Math.min(my, st.y))
    el.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.k})`
    if (hint.current) hint.current.textContent = st.k > 1 ? t('zoom.drag', 'Drag to move · Tap to zoom out') : t('zoom.tap', 'Tap to zoom') + (n > 1 ? ' · ' + t('zoom.swipe', 'Swipe for more') : '')
    el.classList.toggle('ez', !st.pts.size)
  }
  const zoom = (nk, cx, cy) => {
    const st = S.current, r = s.current.getBoundingClientRect()
    const px = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, py = (cy ?? r.top + r.height / 2) - r.top - r.height / 2
    nk = Math.max(1, Math.min(4, nk)); st.x = px - ((px - st.x) * nk) / st.k; st.y = py - ((py - st.y) * nk) / st.k; st.k = nk
    if (st.k === 1) st.x = st.y = 0; paint()
  }
  const set = (k) => setI((k + n) % n)
  useEffect(() => { S.current.k = 1; S.current.x = S.current.y = 0; paint(); onSync(i) }, [i]) // eslint-disable-line
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden'
    const key = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setI((v) => (v + 1) % n); if (e.key === 'ArrowLeft') setI((v) => (v - 1 + n) % n) }
    addEventListener('keydown', key)
    const box = s.current, wheel = (e) => { e.preventDefault(); zoom(S.current.k * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY) }
    box.addEventListener('wheel', wheel, { passive: false })
    return () => { document.documentElement.style.overflow = ''; removeEventListener('keydown', key); box.removeEventListener('wheel', wheel) }
  }, []) // eslint-disable-line
  const mid = () => { const [a, b] = [...S.current.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  const down = (e) => { const st = S.current; s.current.setPointerCapture(e.pointerId); st.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (st.pts.size === 1) { st.start = { x: e.clientX, y: e.clientY }; st.multi = false } if (st.pts.size === 2) { st.multi = true; st.base = mid() } }
  const move = (e) => {
    const st = S.current, o = st.pts.get(e.pointerId); if (!o) return
    const dx = e.clientX - o.x, dy = e.clientY - o.y; st.pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (st.pts.size === 2) { const m = mid(); st.x += m.x - st.base.x; st.y += m.y - st.base.y; zoom((st.k * m.d) / (st.base.d || 1), m.x, m.y); st.base = m }
    else if (st.pts.size === 1 && st.k > 1) { st.x += dx; st.y += dy; paint() }
  }
  const up = (e) => {
    const st = S.current
    if (!st.pts.delete(e.pointerId) || st.pts.size || st.multi || e.type === 'pointercancel') return
    const dx = e.clientX - st.start.x, dy = e.clientY - st.start.y
    if (Math.hypot(dx, dy) < 10) zoom(st.k > 1 ? 1 : 2.5, e.clientX, e.clientY)
    else if (st.k === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && n > 1) set(i + (dx < 0 ? 1 : -1))
  }
  const src = slides[i]
  return (
    <div id="zm" role="dialog" aria-modal="true" aria-label="Zoom photo">
      <div className="zt"><button type="button" id="zx" aria-label="Close" onClick={onClose}>✕</button></div>
      <div className="zs" ref={s} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="zi" ref={h}><Img src={src} i={pi} alt={name} /></div>
      </div>
      <div className="zb"><span className="zh" ref={hint} /><span className="zd">{n > 1 ? slides.map((_, j) => <i key={j} className={j === i ? 'on' : ''} />) : null}</span></div>
    </div>
  )
}

/* ---------- swipe gallery ---------- */
export default function Gallery({ p, pi }) {
  const { t } = useSite()
  const slides = p.imgs.length ? p.imgs : [null, null, null]
  const n = slides.length, m = n > 1
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(false)
  const tr = useRef()
  const go = (k) => { k = (k + n) % n; tr.current.scrollTo({ left: k * tr.current.clientWidth, behavior: 'smooth' }); setI(k) }
  const onScroll = () => { const k = Math.round(tr.current.scrollLeft / tr.current.clientWidth); if (k !== i) setI(k) }
  return (
    <>
      <div className="gv">
        <div className="gt" id="gt" tabIndex={0} aria-label={t('product.photos', 'Product photos, swipe to see more')} ref={tr} onScroll={onScroll} onClick={() => setZoom(true)}
          onKeyDown={(e) => { if (e.key === 'Enter') setZoom(true); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) }}>
          {slides.map((u, k) => <Img key={k} src={u} i={pi} alt={u ? `${p.name} photo ${k + 1}` : p.name} />)}
        </div>
        {m ? <>
          <button type="button" className="ga gp" aria-label="Previous photo" onClick={() => go(i - 1)}>‹</button>
          <button type="button" className="ga gn" aria-label="Next photo" onClick={() => go(i + 1)}>›</button>
          <span className="gc" id="gc">{i + 1} / {n}</span></> : null}
        <span className="gh">{t('product.tap_zoom', 'Tap to zoom')}</span>
      </div>
      {m ? <div className="th">{slides.map((u, k) => <button key={k} type="button" aria-pressed={k === i} aria-label={`Photo ${k + 1}`} onClick={() => go(k)}><Img src={u} i={pi} alt="" /></button>)}</div> : null}
      {zoom ? <Zoom slides={slides} start={i} pi={pi} name={p.name} onSync={(k) => { if (tr.current) { tr.current.scrollTo({ left: k * tr.current.clientWidth }); setI(k) } }} onClose={() => setZoom(false)} /> : null}
    </>
  )
}
