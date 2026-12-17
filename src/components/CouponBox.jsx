import { useEffect, useState } from 'react'
import { useSite } from '../lib/content'
import { useCoupons } from '../lib/coupons'
import { Icon, Sheet, useToast } from './ui'

export default function CouponBox() {
  const { t, reload } = useSite()
  const cp = useCoupons()
  const toast = useToast()
  const [err, setErr] = useState('')
  const [val, setVal] = useState('')
  const [sheet, setSheet] = useState(false)
  useEffect(() => { if (!cp.list.length) reload() }, []) // eslint-disable-line  // cached list is empty: ask the server again
  const go = (raw) => { const e = cp.apply(raw); setErr(e || ''); if (!e) { setSheet(false); setVal(''); toast(t('coupon.applied_toast', 'Coupon {code} applied', { code: String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '') })) } }
  const c = cp.applied
  const msg = err || (cp.current && !c ? t('coupon.cant_use', "{code} can't be used right now.", { code: cp.current.code }) + ' ' + cp.check(cp.current) : '')
  return (
    <>
      {c ? (
        <div className="cpx" id="cpbox">
          <div className="cpok"><span className="cpic"><Icon n="ph.seal-check" s={22} /></span>
            <div><b>{t('coupon.applied', '{code} applied', { code: c.code })}</b><span>{c.title} · {c.description}</span><small>{t('coupon.note', 'The discount is applied to your order.')}</small></div></div>
          <div className="cpbt">
            <button type="button" className="cpl2" onClick={() => setSheet(true)}>{t('coupon.view_all', 'View all coupons')}</button>
            <button type="button" className="cpl2" onClick={() => { cp.remove(); toast(t('coupon.removed', 'Coupon removed')) }}>{t('coupon.remove', 'Remove')}</button>
          </div>
        </div>
      ) : (
        <div className="cpx" id="cpbox">
          <label className="cpl" htmlFor="cpin">{t('coupon.have', 'Have a coupon code?')}</label>
          <div className="cpf">
            <input id="cpin" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={20} placeholder={t('coupon.placeholder', 'Enter coupon code')} value={val}
              onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(val) } }} />
            <button type="button" className="btn s sm" onClick={() => go(val)}>{t('coupon.apply', 'Apply')}</button>
          </div>
          <p className="cpe" role="alert">{msg}</p>
          {cp.list.length ? <div className="cpbt"><button type="button" className="cpl2" onClick={() => setSheet(true)}>{t('coupon.view_all_n', 'View all coupons ({n})', { n: cp.list.length })}</button></div> : null}
        </div>
      )}
      {sheet ? (
        <Sheet title={t('coupon.sheet_title', 'Coupons &amp; offers')} onClose={() => setSheet(false)}>
          <div className="cpli">
            {cp.list.map((x) => {
              const why = cp.check(x), on = c && c.code === x.code
              return (
                <div key={x.code} className={'cpi' + (why ? ' off' : '')}>
                  <div className="cpt"><b className="cpc">{x.code}</b><strong>{x.title}</strong><span>{x.description}</span>{why ? <small className="cpr">{why}</small> : null}</div>
                  <button type="button" className={'btn sm' + (on ? '' : ' s')} disabled={!!(why || on)} onClick={() => go(x.code)}>{on ? t('coupon.applied_short', 'Applied') : t('coupon.apply', 'Apply')}</button>
                </div>)
            })}
          </div>
        </Sheet>
      ) : null}
    </>
  )
}
