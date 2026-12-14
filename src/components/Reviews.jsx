import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSite } from '../lib/content'
import { useAuth } from '../lib/auth'
import { Icon, Stars, useToast } from './ui'
import { fmtD } from '../lib/format'

const STARP = '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/>'
export const RvStar = ({ z = 20 }) => <svg width={z} height={z} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STARP }} />

export function useReviews(productId) {
  const [list, setList] = useState([])
  const load = useCallback(async () => {
    if (!supabase || !productId) return
    const { data } = await supabase.from('reviews').select('*').eq('product_id', productId).order('created_at', { ascending: false })
    setList(data || [])
  }, [productId])
  useEffect(() => { load() }, [load])
  return [list, load]
}

export default function Reviews({ p, autoOpen }) {
  const { t, reload } = useSite()
  const { complete, session, profile, orders } = useAuth()
  const toast = useToast()
  const [list, load] = useReviews(p.id)
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const [rate, setRate] = useState(0), [hov, setHov] = useState(0)
  const [title, setTitle] = useState(''), [body, setBody] = useState('')
  const [name, setName] = useState('')
  const [eR, setER] = useState(''), [eX, setEX] = useState('')
  const [busy, setBusy] = useState(false)
  const [delArm, setDelArm] = useState('')
  const RVL = ['', t('rv.poor', 'Poor'), t('rv.fair', 'Fair'), t('rv.good', 'Good'), t('rv.vgood', 'Very good'), t('rv.excellent', 'Excellent')]

  const cnt = list.length, b = [0, 0, 0, 0, 0, 0]; list.forEach((r) => b[r.rating]++)
  const avg = cnt ? list.reduce((s, r) => s + r.rating, 0) / cnt : 0
  const mine = session && list.find((r) => r.user_id === session.user.id)
  const okOrder = orders.find((o) => o.status === 'delivered' && o.items.some((i) => i.pid === p.id))
  const st = !complete ? 'guest' : mine ? 'done' : okOrder ? 'ok' : 'none'
  const defName = (() => { const a = (profile?.name || '').trim().split(/\s+/); return a[0] ? a[0] + (a[1] ? ' ' + a[1][0] + '.' : '') : '' })()
  useEffect(() => { setName(defName) }, [defName])
  useEffect(() => { if (autoOpen && st === 'ok') setTimeout(() => setOpen(true), 250) }, [autoOpen, st])

  const submit = async (e) => {
    e.preventDefault()
    const x = body.trim().replace(/\n{3,}/g, '\n\n'); let bad = 0
    if (!rate) { setER(t('rv.err_rate', 'Please tap a star to rate this product.')); bad = 1 } else setER('')
    if (x.length < 10) { setEX(t('rv.err_text', 'Please write at least 10 characters about your experience.')); bad = bad || 2 } else setEX('')
    if (bad || st !== 'ok') return
    setBusy(true)
    const { error } = await supabase.from('reviews').insert({ product_id: p.id, user_id: session.user.id, order_id: okOrder.id, rating: rate, title: title.trim() || null, body: x, display_name: name.trim() || defName || 'Customer' })
    setBusy(false)
    if (error) { toast(t('rv.err_save', 'Could not save your review. Please try again.')); return }
    toast(t('rv.thanks_toast', 'Thank you! Your review is live.')); setOpen(false); setRate(0); setTitle(''); setBody('')
    await load(); reload()
  }
  const del = async (id) => {
    if (delArm !== id) { setDelArm(id); setTimeout(() => setDelArm((v) => (v === id ? '' : v)), 3000); return }
    await supabase.from('reviews').delete().eq('id', id); toast(t('rv.deleted', 'Review deleted')); setDelArm(''); await load(); reload()
  }

  const bars = [5, 4, 3, 2, 1].map((k) => (
    <div className="rv-b" key={k}><span>{k}</span><RvStar z={13} /><i><u style={{ width: `${cnt ? (b[k] / cnt) * 100 : 0}%` }} /></i><em>{b[k]}</em></div>))
  const shown = all ? list : list.slice(0, 5)
  return (
    <section className="rv" id="reviews">
      <div className="w">
        <div className="hd"><h2 className="it">{t('rv.title', 'Customer reviews')}</h2></div>
        <div className="rv-top">
          <div className="rv-card">
            {cnt ? (
              <div className="rv-sc">
                <div className="rv-avg"><b>{avg.toFixed(1)}</b><Stars v={avg} cls="lg" /><span>{cnt} {cnt === 1 ? t('rv.review', 'review') : t('rv.reviews', 'reviews')}</span></div>
                <div className="rv-bs">{bars}</div>
              </div>
            ) : (
              <div className="rv-em"><span className="rv-ei"><RvStar z={30} /></span><b>{t('rv.none_title', 'No reviews yet')}</b><span>{t('rv.none_text', 'Reviews are written by customers whose order has been delivered.')}</span></div>
            )}
          </div>
          <div className="rv-card rv-cta">
            {st === 'guest' ? <><span className="rv-ci"><Icon n="ck.lock" s={22} /></span><b>{t('rv.guest_title', 'Bought this product?')}</b><p>{t('rv.guest_text', 'Sign in to review it once your order has been delivered.')}</p><Link className="btn" to="/account">{t('rv.signin', 'Sign in')}</Link></> : null}
            {st === 'none' ? <><span className="rv-ci"><Icon n="ck.truck" s={22} /></span><b>{t('rv.after_title', 'Review after delivery')}</b><p>{t('rv.after_text', 'You can rate this product once your order has been delivered.')}</p></> : null}
            {st === 'done' ? <><span className="rv-ci ok"><Icon n="ck.check" s={22} /></span><b>{t('rv.done_title', 'Thank you for your review')}</b><p>{t('rv.done_text', 'You reviewed this product on {d}.', { d: mine ? fmtD(mine.created_at) : '' })}</p></> : null}
            {st === 'ok' ? <>
              <span className="rv-ci"><RvStar z={22} /></span><b>{t('rv.ok_title', 'How did you like it?')}</b>
              <p>{t('rv.ok_text', 'Your order {id} was delivered. Share your experience to help other customers.', { id: okOrder.id })}</p>
              {!open ? <button type="button" className="btn s" onClick={() => setOpen(true)}>{t('rv.write', 'Write a review')}</button> : null}
              <form className="rv-f" hidden={!open} noValidate onSubmit={submit}>
                <span className="ck-lb">{t('rv.your_rating', 'Your rating')}</span>
                <div className="rv-pick" role="radiogroup" aria-label="Your rating">
                  {[1, 2, 3, 4, 5].map((k) => (
                    <button key={k} type="button" className={k <= (hov || rate) ? 'on' : ''} role="radio" aria-checked={k === rate} aria-label={`${k} star${k > 1 ? 's' : ''}`}
                      onClick={() => { setRate(k); setER('') }} onMouseEnter={() => matchMedia('(hover:hover)').matches && setHov(k)} onMouseLeave={() => setHov(0)}><RvStar z={34} /></button>))}
                </div>
                <span className="rv-pl" id="rvl">{(hov || rate) ? RVL[hov || rate] : t('rv.tap_star', 'Tap a star to rate')}</span>
                <span className="ck-e" role="alert">{eR}</span>
                <div className="ck-f"><label htmlFor="rvt">{t('rv.f_title', 'Title')} <em>({t('common.optional', 'optional')})</em></label><input id="rvt" maxLength={60} placeholder={t('rv.f_title_ph', 'Sum it up in a few words')} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
                <div className="ck-f"><label htmlFor="rvx">{t('rv.f_review', 'Your review')}</label><textarea id="rvx" rows={4} maxLength={600} placeholder={t('rv.f_review_ph', 'How are the fabric, fit, colour and finish?')} value={body} onChange={(e) => { setBody(e.target.value); setEX('') }} /><span className="ck-e" role="alert">{eX}</span><small className="rv-cn">{body.length} / 600</small></div>
                <div className="ck-f"><label htmlFor="rvn">{t('rv.f_name', 'Name shown with your review')}</label><input id="rvn" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></div>
                <div className="rv-fb"><button type="submit" className="btn s" disabled={busy}>{t('rv.submit', 'Submit review')}</button><button type="button" className="btn" onClick={() => setOpen(false)}>{t('common.cancel', 'Cancel')}</button></div>
              </form></> : null}
          </div>
        </div>
        {cnt ? <>
          <div className="rv-list">
            {shown.map((r) => (
              <article className="rv-i" key={r.id}>
                <div className="rv-h"><span className="rv-av">{(r.display_name || 'C').charAt(0).toUpperCase()}</span><div><b>{r.display_name || t('rv.customer', 'Customer')}</b><span className="rv-vp"><Icon n="ck.check" s={13} />{t('rv.verified', 'Verified purchase')}</span></div><time>{fmtD(r.created_at)}</time></div>
                <Stars v={r.rating} cls="sm" />{r.title ? <h3>{r.title}</h3> : null}<p>{r.body}</p>
                {session && r.user_id === session.user.id ? <button type="button" className="rv-del" onClick={() => del(r.id)}>{delArm === r.id ? t('rv.tap_again', 'Tap again to delete') : t('rv.delete', 'Delete my review')}</button> : null}
              </article>))}
          </div>
          {cnt > 5 && !all ? <button type="button" className="btn rv-more" onClick={() => setAll(true)}>{t('rv.show_all', 'Show all {n} reviews', { n: cnt })}</button> : null}
        </> : null}
      </div>
    </section>
  )
}
