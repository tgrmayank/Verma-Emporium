/* Browser-side speed limit (extra layer – the real limits are enforced in the database, see supabase/security.sql). */
const hits = {}
export function throttle(key, max, ms) {
  const now = Date.now()
  const a = (hits[key] || []).filter((t) => now - t < ms)
  if (a.length >= max) { hits[key] = a; return false }
  a.push(now); hits[key] = a; return true
}
