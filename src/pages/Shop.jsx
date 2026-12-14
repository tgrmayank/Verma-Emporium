import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Icon, EmptyState, Sheet, useBar } from '../components/ui'
import { ProductCard } from '../components/Cards'
import { CatDropdown, useMenuCats } from '../components/Layout'
import { usePageTitle } from '../lib/hooks'

export default function Shop() {
  const { cat } = useParams()
  const { c, t, P, catBySlug } = useSite()
  const menuCats = useMenuCats()
  const f = cat && catBySlug[cat] ? cat : 'all'
  const info = f === 'all' ? { name: c('home.all_collection', {}).title, desc: c('home.all_collection', {}).sub } : { name: catBySlug[f].name, desc: catBySlug[f].description }
  usePageTitle(f === 'all' ? '' : info.name)
  const [sel, setSel] = useState([])
  const [sort, setSort] = useState('n')
  const [sheet, setSheet] = useState(null) // 'sort' | 'filter'
  const [tmp, setTmp] = useState([])
  const base = useMemo(() => P.map((p, i) => [p, i]).filter((x) => f === 'all' || x[0].catSlugs.includes(f)), [P, f])
  const kf = (x) => (f === 'all' ? x[0].catSlugs[0] : x[0].tag)
  const opts = [...new Set(base.map(kf).filter(Boolean))]
  const lab = (o) => catBySlug[o]?.filter_label || o
  const count = (s) => base.filter((x) => !s.length || s.includes(kf(x))).length
  const list = base.filter((x) => !sel.length || sel.includes(kf(x)))
  if (sort === 'a') list.sort((a, b) => a[0].name.localeCompare(b[0].name))
  if (sort === 'z') list.sort((a, b) => b[0].name.localeCompare(a[0].name))
  const SORTS = [['n', t('shop.sort_new', 'Newest First')], ['a', t('shop.sort_az', 'Name: A to Z')], ['z', t('shop.sort_za', 'Name: Z to A')]]
  const cur = menuCats.find((x) => x.slug === (f === 'all' ? '' : f)) || menuCats[0]

  useBar([
    { t: t('shop.sort', 'Sort'), i: <Icon n="ic.sort" s={18} />, cls: 'gl', fn: () => setSheet('sort') },
    opts.length > 1
      ? { t: t('shop.filters', 'Filters'), i: <Icon n="ic.sliders" s={18} />, badge: sel.length || 0, pri: 1, fn: () => { setTmp(sel); setSheet('filter') } }
      : { t: t('shop.all_styles', 'All styles'), i: <Icon n="ic.bag" s={18} />, to: '/shop', pri: 1 },
  ])
  const toggle = (o) => setTmp((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]))
  const wa = c('contact', {}).wa

  return (
    <>
      <div className="cth"><span className="k">{t('shop.kicker', 'Curated Collection')}</span><h1>{info.name}</h1><p>{info.desc}</p></div>
      <div className="w pgm" id="sp" data-c={f}>
        <nav className="bc" aria-label="Breadcrumb"><Link to="/">{t('common.home', 'Home')}</Link><span>/</span><b>{info.name}</b></nav>
        <CatDropdown pick cur={f === 'all' ? '' : f} trigger={({ toggle: tg }) => (
          <button type="button" className="cmb" aria-label={t('shop.choose_cat', 'Choose category')} onClick={tg}>
            <Icon n={cur.icon} s={18} /><span>{cur.name}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>)} />
        <div className="tb"><span id="cn">{t('shop.count', '{n} styles', { n: list.length })}</span></div>
        <div className="fp" id="fp" hidden={!sel.length}>
          {sel.map((o) => <button key={o} type="button" aria-pressed="true" aria-label={`Remove filter ${lab(o)}`} onClick={() => setSel(sel.filter((x) => x !== o))}>{lab(o)}<Icon n="ic.x" s={14} /></button>)}
          {sel.length > 1 ? <button type="button" className="cl" onClick={() => setSel([])}>{t('shop.clear_all', 'Clear all')}</button> : null}
        </div>
        <div className="gr" id="sg">
          {list.length ? list.map((x) => <ProductCard key={x[0].id} p={x[0]} i={x[1]} />) : (
            <div style={{ gridColumn: '1/-1' }}>
              <EmptyState k="hanger" title={t('shop.empty_title', 'No styles here right now')} text={t('shop.empty_text', 'New designs arrive often. Ask us on WhatsApp and we will share what is available.')}>
                <a className="btn s" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">{t('common.ask_whatsapp', 'Ask on WhatsApp')}</a>
                <Link className="btn" to="/shop">{t('shop.view_all_styles', 'View all styles')}</Link>
              </EmptyState>
            </div>
          )}
        </div>
      </div>

      {sheet === 'sort' ? (
        <Sheet title={t('shop.sort_by', 'Sort by')} onClose={() => setSheet(null)}>
          <div role="radiogroup">{SORTS.map(([k, label]) => (
            <button key={k} type="button" className="op" role="radio" aria-checked={k === sort} onClick={() => { setSort(k); setSheet(null) }}><span>{label}</span><Icon n="ic.check" s={20} /></button>))}</div>
        </Sheet>
      ) : null}
      {sheet === 'filter' ? (
        <Sheet title={t('shop.filters', 'Filters')} onClose={() => setSheet(null)} foot={<>
          <button type="button" className="btn" onClick={() => setTmp([])}>{t('shop.clear_all', 'Clear all')}</button>
          <button type="button" className="btn s" onClick={() => { setSel(tmp); setSheet(null) }}>{t('shop.show_n', 'Show {n} styles', { n: count(tmp) })}</button></>}>
          <div className="sxc">{opts.map((o) => <button key={o} type="button" aria-pressed={tmp.includes(o)} onClick={() => toggle(o)}>{lab(o)}</button>)}</div>
        </Sheet>
      ) : null}
    </>
  )
}
