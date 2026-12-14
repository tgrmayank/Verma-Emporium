import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { useStore } from '../lib/store'
import { Icon, EmptyState, useBar, WaIcon } from '../components/ui'
import { ProductCard } from '../components/Cards'
import { usePageTitle } from '../lib/hooks'
import { wa } from '../lib/format'

export default function Wishlist() {
  const { t, c, byId, P } = useSite()
  const { wish, setWish } = useStore()
  usePageTitle(t('wishlist.title', 'Your wishlist'))
  const items = wish.map((id) => byId[id]).filter(Boolean)
  const num = c('contact', {}).wa
  useBar(!items.length
    ? [{ t: t('common.browse', 'Browse collection'), i: <Icon n="ic.bag" s={18} />, to: '/shop', pri: 1 }]
    : [{ t: t('common.shop_more', 'Shop more'), i: <Icon n="ph.arrow-left" s={18} />, to: '/shop', cls: 'gl' },
       { t: t('common.ask_whatsapp', 'Ask on WhatsApp'), i: <WaIcon s={18} />, href: wa(num, t('wishlist.wa_intro', 'Hello Verma Emporium, I like these styles:') + '\n' + items.map((p, i) => `${i + 1}. ${p.name}`).join('\n') + '\n' + t('wishlist.wa_outro', 'Please share photos, price and availability.')), ext: 1, cls: 'wgn', pri: 1 }])
  return (
    <div className="w lp">
      <h1>{t('wishlist.title', 'Your wishlist')}</h1>
      {items.length ? (
        <div className="gr">{items.map((p) => (
          <div className="wc" key={p.id}>
            <ProductCard p={p} i={P.indexOf(p)} />
            <button className="rm" onClick={() => setWish(wish.filter((x) => x !== p.id))}><Icon n="ph.trash" s={18} />{t('common.remove', 'Remove')}</button>
          </div>))}</div>
      ) : (
        <EmptyState k="heart" title={t('wishlist.empty_title', 'No saved styles yet')} text={t('wishlist.empty_text', 'Tap the heart on any style to keep it here for later.')}>
          <Link className="btn s" to="/shop">{t('common.browse', 'Browse collection')}</Link>
        </EmptyState>
      )}
    </div>
  )
}
