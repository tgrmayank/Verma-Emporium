import { Link } from 'react-router-dom'
import { useSite } from '../lib/content'
import { Icon, WaIcon } from '../components/ui'
import { usePageTitle } from '../lib/hooks'
import { wa } from '../lib/format'

/* 404 page: boutique clothes-rack illustration (inline SVG, uses the site's own colours), message, buttons and quick category links. */
const CSS = `
.nfx{max-width:640px;padding:36px 22px 80px}
.nfx .nfa{width:min(100%,380px);margin:0 auto 6px;display:block;overflow:visible}
.nfx .nfa .gl{fill:var(--gold,#C9A24B)}
.nfx .nfa .blob{fill:var(--gold,#C9A24B);opacity:.11}
.nfx .nfa .ring{fill:none;stroke:var(--gold,#C9A24B);stroke-width:1.2;stroke-dasharray:2 8;stroke-linecap:round;opacity:.55;transform-origin:160px 128px;animation:nfspin 60s linear infinite}
.nfx .nfa .big{font:300 128px 'Cormorant Garamond',Georgia,serif;fill:none;stroke:var(--gold,#C9A24B);stroke-width:1.4;opacity:.38;letter-spacing:.02em}
.nfx .nfa .rk{fill:none;stroke:var(--ink,#4A3728);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
.nfx .nfa .hg{fill:none;stroke:var(--ink,#4A3728);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.nfx .nfa .dr{fill:var(--gold,#C9A24B);stroke:var(--ink,#4A3728);stroke-width:2.4;stroke-linejoin:round}
.nfx .nfa .dl{fill:none;stroke:var(--bg,#F9F3EB);stroke-width:1.6;stroke-linecap:round;stroke-dasharray:1 6}
.nfx .nfa .dk{fill:var(--ink,#4A3728)}
.nfx .nfa .tg{fill:var(--bg,#F9F3EB);stroke:var(--ink,#4A3728);stroke-width:2.2;stroke-linejoin:round}
.nfx .nfa .tt{font:700 13px 'Jost',system-ui,sans-serif;fill:var(--ink,#4A3728);letter-spacing:.08em}
.nfx .nfa .sh{fill:var(--ink,#4A3728);opacity:.09}
.nfx .nfa .sp{fill:var(--gold,#C9A24B);transform-box:fill-box;transform-origin:center;animation:nftw 2.8s ease-in-out infinite}
.nfx .nfa .sw1{transform-origin:128px 64px;animation:nfsw 4.2s ease-in-out infinite}
.nfx .nfa .sw2{transform-origin:214px 64px;animation:nfsw 3.6s ease-in-out -1.4s infinite reverse}
.nfx .in{opacity:0;transform:translateY(10px);animation:nfin .45s cubic-bezier(.2,.7,.3,1) forwards}
.nfx .nfk{display:inline-flex;align-items:center;gap:8px;margin:6px 0 10px;padding:6px 14px;border:1px solid var(--hair,rgba(0,0,0,.14));border-radius:999px;font:600 11px 'Jost',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--gd,#8C6B2A);background:rgba(201,162,75,.08)}
.nfx h1{margin-bottom:12px}
.nfx .nfp{margin-top:34px;padding-top:24px;border-top:1px solid var(--hair,rgba(0,0,0,.12))}
.nfx .nfp b{display:block;margin-bottom:14px;font:600 11px 'Jost',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--mut,#7a6a5a)}
.nfx .nfc{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.nfx .nfc a{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid var(--hair,rgba(0,0,0,.16));border-radius:999px;background:#fff;color:var(--ink,#4A3728);font:500 14px 'Jost',sans-serif;text-decoration:none;transition:transform .2s,border-color .2s,box-shadow .2s}
.nfx .nfc a .ic{color:var(--gd,#8C6B2A)}
.nfx .nfc a:hover,.nfx .nfc a:focus-visible{transform:translateY(-2px);border-color:var(--gold,#C9A24B);box-shadow:0 6px 16px rgba(74,55,40,.12)}
@keyframes nfin{to{opacity:1;transform:none}}
@keyframes nfsw{0%,100%{transform:rotate(-3.2deg)}50%{transform:rotate(3.2deg)}}
@keyframes nftw{0%,100%{transform:scale(.55);opacity:.45}50%{transform:scale(1.1);opacity:1}}
@keyframes nfspin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.nfx .in{animation:none;opacity:1;transform:none}.nfx .nfa .sw1,.nfx .nfa .sw2,.nfx .nfa .sp,.nfx .nfa .ring{animation:none}}
`

const Spark = ({ x, y, s = 1, d = 0 }) => (
  <path className="sp" style={{ animationDelay: d + 's' }} transform={`translate(${x} ${y}) scale(${s})`} d="M0-9C1.2-3 3-1.2 9 0 3 1.2 1.2 3 0 9-1.2 3-3 1.2-9 0-3-1.2-1.2-3 0-9Z" />
)

function Art({ label }) {
  return (
    <svg className="nfa in" style={{ animationDelay: '0s' }} viewBox="0 0 320 250" role="img" aria-label={label}>
      <circle className="blob" cx="160" cy="128" r="106" />
      <circle className="ring" cx="160" cy="128" r="90" />
      <text className="big" x="160" y="172" textAnchor="middle" aria-hidden="true">404</text>
      <ellipse className="sh" cx="160" cy="216" rx="112" ry="8" />
      {/* clothes rack */}
      <path className="rk" d="M52 64H268M62 64V210M258 64V210M62 210l-12 8M62 210l12 8M258 210l-12 8M258 210l12 8" />
      <circle className="dk" cx="52" cy="64" r="3.6" /><circle className="dk" cx="268" cy="64" r="3.6" />
      {/* hanging suit */}
      <g className="sw1">
        <path className="hg" d="M128 64v8M128 72c-3-2-3-6 0-8" />
        <path className="hg" d="M128 76L98 96h60Z" />
        <path className="dr" d="M105 96h46l7 15c-7 7-7 19-3 31l17 54H84l17-54c4-12 4-24-3-31Z" />
        <path className="dl" d="M92 186h72M104 150c14 9 34 9 48 0" />
        <circle className="gl" style={{ fill: 'var(--bg,#F9F3EB)' }} cx="128" cy="127" r="3" />
      </g>
      {/* empty hanger with the missing-page tag */}
      <g className="sw2">
        <path className="hg" d="M214 64v8M214 72c-3-2-3-6 0-8" />
        <path className="hg" d="M214 76L186 96h56Z" />
        <path className="hg" d="M214 96v10" />
        <rect className="tg" x="194" y="106" width="40" height="26" rx="5" />
        <circle className="dk" cx="214" cy="112" r="2.2" />
        <text className="tt" x="214" y="126.5" textAnchor="middle">404</text>
      </g>
      <Spark x={66} y={36} s={0.9} d={0} /><Spark x={262} y={40} s={1.1} d={0.7} /><Spark x={284} y={150} s={0.7} d={1.3} /><Spark x={36} y={140} s={0.8} d={1.9} /><Spark x={170} y={32} s={0.6} d={0.4} />
    </svg>
  )
}

export default function NotFound() {
  const { t, c, settled, categories } = useSite()
  usePageTitle(settled ? t('nf.kicker', 'Page not found') : '', 'short')
  /* while products / pages are still loading the page may simply not be there yet -> show nothing instead of flashing a 404 */
  if (!settled) return null
  const cats = categories.filter((x) => x.show_in_menu).slice(0, 6)
  const d = (n) => ({ animationDelay: n + 's' })
  return (
    <div className="nf nfx">
      <style>{CSS}</style>
      <Art label={t('nf.art', '404 – an empty hanger on a clothes rack')} />
      <span className="nfk in" style={d(0.08)}><Icon n="ph.tag" s={14} />{t('nf.kicker', 'Page not found')}</span>
      <h1 className="in" style={d(0.14)}>{t('nf.title', 'This page has wandered off')}</h1>
      <p className="in" style={d(0.2)}>{t('nf.text', 'The link may be broken, or the page may have moved. Let us get you back to something beautiful.')}</p>
      <div className="nfb in" style={d(0.26)}>
        <Link className="btn s" to="/"><Icon n="ic.arrow" s={16} />{t('nf.home', 'Back to home')}</Link>
        <Link className="btn" to="/shop">{t('common.browse', 'Browse collection')}</Link>
        <a className="btn wgn" target="_blank" rel="noopener" href={wa(c('contact', {}).wa, t('nf.wa_msg', 'Hello Verma Emporium, I could not find a page on your website.'))}><WaIcon s={16} />{t('nf.wa', 'WhatsApp us')}</a>
      </div>
      {cats.length ? (
        <nav className="nfp in" style={d(0.34)} aria-label={t('nf.popular', 'Popular collections')}>
          <b>{t('nf.popular', 'Popular collections')}</b>
          <div className="nfc">{cats.map((x) => <Link key={x.slug} to={'/shop/' + x.slug}><Icon n={x.menu_icon || 'ph.tag'} s={18} />{x.name}</Link>)}</div>
        </nav>
      ) : null}
    </div>
  )
}
