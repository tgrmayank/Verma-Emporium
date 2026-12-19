import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'

/* Real visitor counter (footer). Numbers come from the database (supabase/visitors.sql): one visitor = one device.
   If the database part is not installed yet, or anything fails, nothing is shown at all (no error, no fake number).
   Look: quiet and editorial, in the shop's own serif. The number rolls into place like a shop-counter odometer. */
const CSS = `
.vcn{margin-top:30px;max-width:300px}
.vcn .vr{display:block;width:0;height:1px;background:var(--tan,#C4A882);transition:width 1.1s cubic-bezier(.2,.7,.3,1)}
.vcn.on .vr{width:44px}
.vcn .vl{margin:14px 0 4px;font:700 11px 'Jost',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--tan,#C4A882);opacity:0;transition:opacity .8s .2s}
.vcn.on .vl{opacity:1}
.vcn .vn{display:flex;align-items:flex-end;font:300 clamp(44px,5.4vw,56px)/1 'Cormorant Garamond',Georgia,serif;color:#fff;font-variant-numeric:lining-nums;letter-spacing:.01em}
.vcn .od{display:block;width:.56em;height:1.1em;overflow:hidden;text-align:center}
.vcn .oc{display:block;transform:translateY(0);transition:transform 2.1s cubic-bezier(.12,.8,.2,1)}
.vcn .oc i{display:block;height:1.1em;line-height:1.1em;font-style:normal}
.vcn .cm{display:block;height:1.1em;line-height:1.1em;width:.3em;text-align:center;color:var(--tan,#C4A882)}
.vcn .vs{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin-top:10px;font:400 13px 'Jost',sans-serif;letter-spacing:.03em;color:var(--tan,#C4A882);opacity:0;transition:opacity .8s 1.1s}
.vcn.on .vs{opacity:1}
.vcn .vs b{font-weight:600;color:var(--soft,#F0E8DC)}
.vcn .vs i{width:3px;height:3px;border-radius:50%;background:var(--tan,#C4A882);opacity:.7}
@media(prefers-reduced-motion:reduce){.vcn .vr,.vcn .vl,.vcn .vs,.vcn .oc{transition:none}}
`
const nf = new Intl.NumberFormat('en-IN')
const vidOf = (persist) => {
  const st = persist ? localStorage : sessionStorage
  try {
    let v = st.getItem('ve-vid')
    if (!v || !/^[A-Za-z0-9_-]{16,64}$/.test(v)) {
      v = (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''))
      st.setItem('ve-vid', v)
    }
    return v
  } catch { return null }
}
const since = (iso) => { try { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) } catch { return '' } }

export default function VisitorCounter() {
  const { t } = useSite()
  const { consent } = useStore()
  const [stats, setStats] = useState(null), [on, setOn] = useState(false), [go, setGo] = useState(false), [dbg, setDbg] = useState('')
  const debug = /[?&]vc=debug/.test(window.location.search) // owner check: open the site with ?vc=debug to see why the counter is hidden
  const box = useRef(), done = useRef(false)

  useEffect(() => {
    if (!supabase || done.current) return
    done.current = true
    let dead = false
    ;(async () => {
      try {
        // counted once per browser session; later page changes only read the number
        const first = !sessionStorage.getItem('ve-vc')
        const vid = first ? vidOf(!!(consent && consent.fn)) : null // saved on the device only if "Saved data" cookies are accepted, otherwise for this tab only
        const { data, error } = vid ? await supabase.rpc('ve_track_visit', { p_vid: vid }) : await supabase.rpc('ve_visitor_stats')
        if (vid && !error) { try { sessionStorage.setItem('ve-vc', '1') } catch { /* ignore */ } }
        if (dead) return
        if (error || !data || typeof data.total !== 'number') { if (debug) setDbg(error ? error.message || String(error.code) : 'Unexpected answer from the database') ; return }
        setStats({ total: data.total, today: Number(data.today) || 0, since: data.since ? since(data.since) : '' })
      } catch (e) { if (debug && !dead) setDbg(String(e && e.message || e)) /* silent for visitors: no counter is better than an error */ }
    })()
    return () => { dead = true; done.current = false }
  }, []) // eslint-disable-line

  // when the counter scrolls into view: draw the line, fade the texts in, roll the digits
  useEffect(() => {
    if (!stats || !box.current) return
    let io, raf = 0
    const run = () => { setOn(true); raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setGo(true)) }) }
    if ('IntersectionObserver' in window) { io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); run() } }, { threshold: 0.4 }); io.observe(box.current) } else run()
    return () => { cancelAnimationFrame(raf); io && io.disconnect() }
  }, [stats])

  if (!stats) return debug ? <p style={{ marginTop: 24, color: '#f5a', fontSize: 13 }}>Visitor counter is hidden: {dbg || (supabase ? 'waiting for the database…' : 'the website has no Supabase connection')}</p> : null
  const str = nf.format(stats.total), n = str.replace(/,/g, '').length
  let di = 0
  return (
    <div className={'vcn' + (on ? ' on' : '')} ref={box} role="group" aria-label={t('footer.visitors', 'Visitors') + ': ' + str}>
      <style>{CSS}</style>
      <i className="vr" aria-hidden="true" />
      <p className="vl">{t('footer.visitors', 'Visitors')}</p>
      <div className="vn" aria-hidden="true">
        {str.split('').map((ch, k) => {
          if (ch === ',') return <span key={k} className="cm">,</span>
          const idx = di++, d = +ch
          return (
            <span key={k} className="od"><span className="oc" style={{ transform: `translateY(${go ? -d * 10 : 0}%)`, transitionDelay: (n - 1 - idx) * 0.09 + 's' }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => <i key={x}>{x}</i>)}</span></span>
          )
        })}
      </div>
      {stats.since || stats.today > 0 ? (
        <p className="vs">
          {stats.since ? <span>{t('footer.visitors_since', 'Since {when}', { when: stats.since })}</span> : null}
          {stats.since && stats.today > 0 ? <i aria-hidden="true" /> : null}
          {stats.today > 0 ? <span><b>{nf.format(stats.today)}</b> {t('footer.visitors_today', 'today')}</span> : null}
        </p>
      ) : null}
    </div>
  )
}
