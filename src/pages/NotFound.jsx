import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Icon, WaIcon } from '../components/ui'
import { usePageTitle } from '../lib/hooks'
import { wa } from '../lib/format'

export default function NotFound() {
  const { t, c, settled } = useSite()
  usePageTitle(settled ? t('nf.kicker', 'Page not found') : '', 'short')
  /* while products / pages are still loading the page may simply not be there yet -> show nothing instead of flashing a 404 */
  if (!settled) return null
  return (
    <div className="nf">
      <div className="nf4" aria-hidden="true">404</div><span className="k">{t('nf.kicker', 'Page not found')}</span>
      <h1>{t('nf.title', 'This page has wandered off')}</h1>
      <p>{t('nf.text', 'The link may be broken, or the page may have moved. Let us get you back to something beautiful.')}</p>
      <div className="nfb">
        <Link className="btn s" to="/"><Icon n="ic.arrow" s={16} />{t('nf.home', 'Back to home')}</Link>
        <Link className="btn" to="/shop">{t('common.browse', 'Browse collection')}</Link>
        <a className="btn wgn" target="_blank" rel="noopener" href={wa(c('contact', {}).wa, t('nf.wa_msg', 'Hello Verma Emporium, I could not find a page on your website.'))}><WaIcon s={16} />{t('nf.wa', 'WhatsApp us')}</a>
      </div>
    </div>
  )
}
