import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Icon, Img, EmptyState } from '../components/ui'
import { ProductCard, NewCard } from '../components/Cards'
import IndiaMap from '../components/IndiaMap'
import CustomSection, { SmartLink } from '../components/HomeSections'
import { usePageTitle } from '../lib/hooks'

/* endless drag slider for “New Arrivals” (same behaviour as the original) */
function useEndless(trackRef, boxRef, dep) {
  useEffect(() => {
    const t = boxRef.current, k = trackRef.current; if (!t || !k) return
    const SPEED = 42, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, half = () => (k.scrollWidth + 16) / 2
    let pos = 0, v = reduce ? 0 : SPEED, drag = false, moved = false, sx = 0, sp = 0, lx = 0, lt = 0, pid = null, vis = true, last = performance.now(), raf = 0
    const wrap = () => { const h = half() || 1; pos = ((pos % h) + h) % h }, draw = () => { k.style.transform = 'translate3d(' + -pos + 'px,0,0)' }
    let io; if ('IntersectionObserver' in window) { io = new IntersectionObserver((e) => { vis = e[0].isIntersecting }); io.observe(t) }
    const down = (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; pid = e.pointerId; sx = lx = e.clientX; sp = pos; lt = performance.now(); moved = false; drag = false }
    const move = (e) => {
      if (e.pointerId !== pid) return; const dx = e.clientX - sx
      if (!drag) { if (Math.abs(dx) < 6) return; drag = true; moved = true; t.classList.add('drag'); try { t.setPointerCapture(pid) } catch { /* */ } }
      const now = performance.now(), dt = Math.max(1, now - lt); pos = sp - dx; wrap(); draw(); v = v * 0.6 + (-(e.clientX - lx) / dt * 1000) * 0.4; lx = e.clientX; lt = now
    }
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; if (drag) { drag = false; t.classList.remove('drag'); try { t.releasePointerCapture(e.pointerId) } catch { /* */ } if (performance.now() - lt > 90) v = reduce ? 0 : SPEED } last = performance.now() }
    const click = (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }
    const ds = (e) => e.preventDefault()
    t.addEventListener('pointerdown', down); t.addEventListener('pointermove', move); t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end)
    t.addEventListener('click', click, true); t.addEventListener('dragstart', ds)
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (!drag && vis) { const base = reduce ? 0 : SPEED; v += (base - v) * Math.min(1, dt * 2.5); pos += v * dt; wrap(); draw() }
      raf = requestAnimationFrame(tick)
    }
    draw(); raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); io && io.disconnect(); t.removeEventListener('pointerdown', down); t.removeEventListener('pointermove', move); t.removeEventListener('pointerup', end); t.removeEventListener('pointercancel', end); t.removeEventListener('click', click, true); t.removeEventListener('dragstart', ds) }
  }, [dep]) // eslint-disable-line
}

const SECTIONS = ['hero', 'new_arrivals', 'collections', 'banner', 'featured', 'map', 'why']

export default function Home() {
  const { c, t, P, categories, content } = useSite()
  usePageTitle('')
  const hero = c('home.hero', {}), ban = c('home.banner', {}), why = c('home.why', [])
  const naCfg = c('home.new_arrivals', { mode: 'flagged', count: 8 })
  const order = (c('home.sections', null) || SECTIONS.map((key) => ({ key, enabled: true }))).filter((x) => x.enabled !== false)
  const flagged = P.filter((p) => p.is_new_arrival).sort((a, b) => a.new_arrival_order - b.new_arrival_order)
  const latest = [...P].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, naCfg.count || 8)
  const na = naCfg.mode === 'latest' || !flagged.length ? (naCfg.mode === 'flagged' && flagged.length ? flagged : latest) : flagged
  const feat = P.filter((p) => p.is_featured).sort((a, b) => a.featured_order - b.featured_order)
  const idx = (p) => P.indexOf(p)
  const tRef = useRef(), kRef = useRef()
  useEndless(kRef, tRef, na.length)
  const tiles = categories.filter((x) => x.show_in_home)
  const reps = na.length ? Math.ceil(8 / na.length) : 1
  const half = Array.from({ length: reps }, () => na).flat()
  const wa = c('contact', {}).wa
  const mapOff = [false, 'false', 0].includes(c('home.map_visible', true)) // admin panel -> Website switches -> India map

  const S = {
    hero: (
      <SmartLink key="hero" className="hero" to={hero.link} aria-label={t('home.hero_label', 'Shop the collection')}><Img src={hero.image} i={0} alt={hero.alt} /></SmartLink>
    ),
    new_arrivals: (
      <section key="na" className="na">
        <div className="w"><div className="nh"><div><span className="cap">{t('home.na_cap', 'Just arrived')}</span><h2 className="it">{t('home.na_title', 'New Arrivals')}</h2></div></div></div>
        {na.length ? (
          <div className="nt" id="nt" ref={tRef} aria-label={t('home.na_title', 'New Arrivals')}>
            <div className="ntk" id="ntk" ref={kRef}>
              {half.map((p, i) => <NewCard key={'a' + i} p={p} i={idx(p)} />)}
              {half.map((p, i) => <NewCard key={'b' + i} p={p} i={idx(p)} hidden />)}
            </div>
          </div>
        ) : (
          <div className="w">
            <EmptyState k="hanger" title={t('home.na_empty_title', 'New styles arriving soon')} text={t('home.na_empty_text', 'Ask us on WhatsApp to see what is new in the store.')}>
              <a className="btn s" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">{t('common.ask_whatsapp', 'Ask on WhatsApp')}</a>
            </EmptyState>
          </div>
        )}
      </section>
    ),
    collections: tiles.length ? (
      <section key="col">
        <div className="w">
          <div className="hd"><span className="cap">{t('home.col_cap', 'Explore')}</span><h2 className="it">{t('home.col_title', 'Curated Collections')}</h2></div>
          <div className="cg">
            {tiles.map((x, i) => (
              <SmartLink key={x.slug} className="cc" to={x.link_url || '/shop/' + x.slug}>
                <Img src={x.image_url} i={i + 1} alt={x.name} />
                <div className="tx"><h3>{x.name}</h3><i className="ln" /><span className="sn">{t('home.shop_now', 'Shop now')} <Icon n="ic.arrow" s={16} /></span></div>
              </SmartLink>
            ))}
          </div>
        </div>
      </section>
    ) : null,
    banner: (
      <div key="ban" className="ban">
        <Img src={ban.image} i={10} alt={ban.title} />
        <div className="tx"><span className="cap">{ban.caption}</span><h2 className="sp">{ban.title}</h2><SmartLink className="btn s" to={ban.link}>{ban.button}<Icon n="ic.arrow" s={16} /></SmartLink></div>
      </div>
    ),
    featured: feat.length ? (
      <section key="feat">
        <div className="w">
          <div className="hd"><span className="cap">{t('home.feat_cap', 'Popular right now')}</span><h2 className="sp">{t('home.feat_title', 'Featured pieces')}</h2></div>
          <div className="gr">{feat.map((p) => <ProductCard key={p.id} p={p} i={idx(p)} />)}</div>
          <p style={{ textAlign: 'center', marginTop: 30 }}><Link className="btn" to="/shop">{t('home.view_all', 'View all')}<Icon n="ic.arrow" s={16} /></Link></p>
        </div>
      </section>
    ) : null,
    map: mapOff ? null : <section key="map" className="dk ms" aria-label={t('home.map_label', 'Our sourcing markets across India')}><IndiaMap /></section>,
    why: (
      <section key="why" className="why" aria-label={t('home.why_label', 'Why shop with us')}>
        <div className="w"><h2>{t('home.why_title', 'Why shop with us')}</h2>
          <ul>{why.map((w, i) => <li key={i}><Icon n={w.icon} s={w.icon === 'wa' ? 24 : 26} /><span>{w.text}</span></li>)}</ul>
        </div>
      </section>
    ),
  }
  return <>{order.map((x, i) => (x.type ? <CustomSection key={x.key || 'c' + i} s={x} /> : S[x.key] || null))}</>
}
