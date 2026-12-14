import { useEffect, useRef, useState } from 'react'
import INDIA from '../data/indiaMap.json'
import { useSite } from '../lib/content'
import { safeSvg } from '../lib/safe'

const FULL = [-8, -8, 628, 686]
export default function IndiaMap() {
  const { markets, c, t } = useSite()
  const box = useRef(), svgRef = useRef(), outRef = useRef()
  const cur = useRef(FULL.slice()), raf = useRef(0)
  const [sel, setSel] = useState(-1)
  const names = markets.map((m) => m.name).join(', ')

  useEffect(() => {
    const svg = svgRef.current; if (!svg) return
    const pins = [...svg.querySelectorAll('.mk')], lands = [...svg.querySelectorAll('.land')], ring = svg.querySelector('.mring')
    const size = (w) => {
      const k = Math.max(w / 628, 0.36)
      pins.forEach((g) => {
        const m = markets[+g.dataset.i]; if (!m) return
        g.querySelector('path').setAttribute('transform', `translate(${m.x} ${m.y}) scale(${0.95 * k})`)
        const ci = g.querySelector('circle'), tx = g.querySelector('text')
        ci.setAttribute('cy', m.y - 16 * k); ci.setAttribute('r', 3.2 * k)
        tx.setAttribute('x', +m.x + +m.dx * k); tx.setAttribute('y', +m.y + +m.dy * k)
        tx.style.fontSize = 21 * k + 'px'; tx.style.strokeWidth = 5 * k + 'px'
      })
    }
    const paint = () => { svg.setAttribute('viewBox', cur.current.join(' ')); size(cur.current[2]) }
    const fly = (to) => {
      cancelAnimationFrame(raf.current)
      const from = cur.current.slice(), t0 = performance.now()
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) { cur.current = to.slice(); paint(); return }
      const c0 = [from[0] + from[2] / 2, from[1] + from[3] / 2], c1 = [to[0] + to[2] / 2, to[1] + to[3] / 2], dist = Math.hypot(c1[0] - c0[0], c1[1] - c0[1])
      const hop = from[2] < 400 && to[2] < 400 ? Math.min(1, dist / 260) : 0, dur = 900 + hop * 500
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur)), e = p * p * p * (p * (p * 6 - 15) + 10)
        const w = Math.exp(Math.log(from[2]) + (Math.log(to[2]) - Math.log(from[2])) * e + hop * Math.sin(Math.PI * e) * 0.65), hh = (w * 686) / 628
        const q = Math.abs(from[2] - to[2]) > 1 && !hop ? (from[2] - w) / (from[2] - to[2]) : e
        cur.current = [c0[0] + (c1[0] - c0[0]) * q - w / 2, c0[1] + (c1[1] - c0[1]) * q - hh / 2, w, hh]
        paint(); if (p < 1) raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    }
    lands.forEach((l) => l.classList.remove('on'))
    const m = sel < 0 ? null : markets[sel]
    if (m) {
      const pt = svg.createSVGPoint(); pt.x = m.x; pt.y = m.y
      const st = lands.find((l) => l.isPointInFill && l.isPointInFill(pt)); if (st) st.classList.add('on')
      ring.setAttribute('transform', `translate(${m.x} ${m.y}) scale(.4)`)
      fly([m.x - 115, m.y - 125, 230, (230 * 686) / 628])
      const tm = setTimeout(() => outRef.current && outRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 1100)
      return () => { clearTimeout(tm); cancelAnimationFrame(raf.current) }
    }
    fly(FULL)
    return () => cancelAnimationFrame(raf.current)
  }, [sel, markets])

  const m = sel < 0 ? null : markets[sel]
  return (
    <>
      <h2 className="mh2">{c('home.map', {}).title}</h2>
      <div id="mpx" ref={box} className={sel >= 0 ? 'zoomed' : ''}>
        <svg className="map" ref={svgRef} viewBox="-8 -8 628 686" role="group" aria-label={`Map of India showing ${names}`}>
          {INDIA.map((d, i) => <path key={i} className="land" d={d} />)}
          <g className="mring"><circle r="9" /><circle r="9" /></g>
          {markets.map((mk, i) => (
            <g key={mk.name} className={'mk' + (sel === i ? ' sel' : '')} data-i={i} role="button" tabIndex={0} aria-label={`Show items from ${mk.name}`}
              onClick={() => setSel(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i) } }}>
              <path transform={`translate(${mk.x} ${mk.y}) scale(.95)`} d="M0 0C-3-7-9-11-9-17a9 9 0 1 1 18 0C9-11 3-7 0 0z" />
              <circle cx={mk.x} cy={mk.y - 16} r="3.2" className="dot" />
              <text x={+mk.x + +mk.dx} y={+mk.y + +mk.dy} textAnchor={mk.anchor}>{mk.name}</text>
            </g>
          ))}
        </svg>
        <div className="mpc">
          {markets.map((mk, i) => (
            <button key={mk.name} type="button" aria-pressed={sel === i}
              onClick={() => { if (svgRef.current.getBoundingClientRect().top < 60) svgRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); setSel(i) }}>{mk.name}</button>
          ))}
        </div>
        <div id="mpi" aria-live="polite" ref={outRef}>
          {!m ? <p className="mph">{t('home.map_hint', 'Tap a city to see what comes to our shop from there.')}</p> : (
            <div className="mpk">
              <div className="mpt"><b>{t('home.map_from', 'From {city}', { city: m.name })}</b><button type="button" className="mpb" onClick={() => setSel(-1)}>{t('home.map_full', 'Full map')}</button></div>
              <ul>{(m.items || []).map((it, j) => (
                <li key={it.label + j} style={{ '--d': `${0.45 + j * 0.12}s` }}>
                  <svg className="stx" viewBox="0 0 48 48" aria-hidden="true" dangerouslySetInnerHTML={{ __html: safeSvg(it.icon_body) }} /><span>{it.label}</span>
                </li>))}</ul>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
