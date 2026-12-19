import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Img, Stars } from './ui'

export function ProductCard({ p, i }) {
  const { ratings, t } = useSite()
  const r = ratings[p.id]
  const to = '/product/' + p.slug
  return (
    <article className={'cd' + (p.soldOut ? ' so' : '')}>
      {p.badge && !p.soldOut ? <span className="b">{p.badge}</span> : null}
      <Link className="ph" to={to} aria-label={p.name + (p.soldOut ? ' – ' + t('product.sold_out', 'Sold out') : '')}><Img src={p.imgs[0]} i={i} alt={p.name} />{p.soldOut ? <span className="sot">{t('product.sold_out', 'Sold out')}</span> : null}</Link>
      <div className="in">
        <span className="c">{p.tag}</span>
        <h3><Link to={to}>{p.name}</Link></h3>
        {r ? <div className="cd-r"><Stars v={r.avg} cls="sm" /><span>{r.avg.toFixed(1)} ({r.cnt})</span></div> : null}
        <div className="p">{p.priceLabel}</div>
      </div>
    </article>
  )
}

export function NewCard({ p, i, hidden }) {
  const { t } = useSite()
  const to = '/product/' + p.slug
  return (
    <article className={'nc' + (p.soldOut ? ' so' : '')} aria-hidden={hidden ? 'true' : undefined}>
      <Link to={to} tabIndex={hidden ? -1 : undefined}><Img src={p.imgs[0]} i={i} alt={p.name} />{p.soldOut ? <span className="sot">{t('product.sold_out', 'Sold out')}</span> : null}</Link>
      <h3><Link to={to} tabIndex={hidden ? -1 : undefined}>{p.name}</Link></h3>
      <div className="p">{p.priceLabel}</div>
    </article>
  )
}
