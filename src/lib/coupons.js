import { useSite } from './content'
import { useStore } from './store'
import { useAuth } from './auth'

/** Coupons come from the `coupons` table (active ones only). Rules are re-checked again on the server in place_order(). */
export function useCoupons() {
  const { coupons: all, t } = useSite()
  const coupons = all.filter((c) => !c.expires_at || new Date(c.expires_at) > new Date())
  const { cart, couponCode, setCoupon } = useStore()
  const { orders } = useAuth()
  const pieces = cart.reduce((a, x) => a + x.q, 0)
  const check = (cp) => {
    if (cp.first_order_only && orders.length) return t('coupon.first_only', 'Valid on your first order only.')
    if (cp.min_pieces && pieces < cp.min_pieces) { const m = cp.min_pieces - pieces; return t('coupon.add_more', 'Add {m} more piece(s) to use this.', { m }) }
    return ''
  }
  const current = couponCode ? coupons.find((x) => x.code === couponCode) || null : null
  const applied = current && !check(current) ? current : null
  const apply = (raw) => {
    const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!code) return t('coupon.enter', 'Please enter a coupon code.')
    const cp = coupons.find((x) => x.code === code)
    if (!cp) return t('coupon.invalid', '“{raw}” is not a valid coupon code. Check the spelling or view all coupons.', { raw: String(raw).trim() })
    const why = check(cp); if (why) return cp.code + ': ' + why
    setCoupon(cp.code); return null
  }
  return { list: coupons, current, applied, check, apply, remove: () => setCoupon('') }
}
