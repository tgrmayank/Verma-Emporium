import { useEffect } from 'react'
import { useSite } from '../lib/content'
import { Icon, WaIcon } from '../components/ui'
import { wa } from '../lib/format'
import { safeUrl } from '../lib/safe'

/* "Coming soon" page. Shown instead of the whole website while the switch in the admin panel
   (Home and settings -> Website switches -> Coming soon) is ON. Every text comes from site_content key "site.coming_soon". */
export const CS_DEFAULT = {
  enabled: false,
  badge: 'Coming soon',
  title: 'Our website is coming soon',
  text: 'We are putting the finishing touches on something special. Please visit us again shortly.',
  note: 'Thank you for your patience.',
  show_whatsapp: true, whatsapp_label: 'Chat on WhatsApp',
  show_call: true, call_label: 'Call us',
}

const CSS = `
.csx{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column;align-items:center;padding:0 22px;text-align:center;background:radial-gradient(ellipse at 50% 0%,rgba(196,123,30,.13),transparent 62%),var(--bg,#F9F3EB);overflow:hidden}
.csx .cst{width:100%;max-width:640px;display:flex;align-items:center;justify-content:center;gap:12px;padding:26px 0 0}
.csx .cst img{width:38px;height:38px;object-fit:contain}
.csx .cst b{font:400 20px 'Cormorant Garamond',serif;letter-spacing:.2em;text-transform:uppercase;color:var(--ink,#1F1B15)}
.csx .cst small{display:block;font:700 10px 'Jost',sans-serif;letter-spacing:.32em;text-transform:uppercase;color:var(--gd,#AB721E);margin-top:2px;text-align:left}
.csx .csm{flex:1;width:100%;max-width:640px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 0 30px}
.csx .csa{width:min(100%,400px);display:block;overflow:visible;margin:0 auto 4px}
.csx .csa .blob{fill:var(--gold,#C47B1E);opacity:.11}
.csx .csa .ring{fill:none;stroke:var(--gold,#C47B1E);stroke-width:1.2;stroke-dasharray:2 8;stroke-linecap:round;opacity:.55;transform-origin:160px 128px;animation:csspin 60s linear infinite}
.csx .csa .ln{fill:none;stroke:var(--ink,#1F1B15);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.csx .csa .ln2{fill:none;stroke:var(--ink,#1F1B15);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.csx .csa .bd{fill:var(--bg,#F9F3EB);stroke:var(--ink,#1F1B15);stroke-width:3;stroke-linejoin:round}
.csx .csa .glow{fill:var(--gold,#C47B1E);opacity:.3}
.csx .csa .aw1{fill:var(--gold,#C47B1E);stroke:var(--ink,#1F1B15);stroke-width:2.4;stroke-linejoin:round}
.csx .csa .aw2{fill:var(--bg,#F9F3EB);stroke:var(--ink,#1F1B15);stroke-width:2.4;stroke-linejoin:round}
.csx .csa .sc{animation:csaw 2.6s ease-in-out infinite}
.csx .csa .gl{fill:var(--gold,#C47B1E);stroke:var(--ink,#1F1B15);stroke-width:2.2;stroke-linejoin:round}
.csx .csa .dk{fill:var(--ink,#1F1B15)}
.csx .csa .sh{fill:var(--ink,#1F1B15);opacity:.09}
.csx .csa .shut{fill:var(--deep,#2B2112);stroke:var(--ink,#1F1B15);stroke-width:2;transform-origin:160px 148px;animation:csrise 6.5s cubic-bezier(.6,0,.3,1) infinite}
.csx .csa .shl{fill:none;stroke:var(--tan,#C4A882);stroke-width:1.4;stroke-linecap:round;transform-origin:160px 148px;animation:csrise 6.5s cubic-bezier(.6,0,.3,1) infinite}
.csx .csa .tg{fill:var(--bg,#F9F3EB);stroke:var(--ink,#1F1B15);stroke-width:2.4;stroke-linejoin:round}
.csx .csa .tt{font:700 12.5px 'Jost',sans-serif;fill:var(--ink,#1F1B15);letter-spacing:.2em}
.csx .csa .swg{transform-origin:160px 44px;animation:cssw 4.4s ease-in-out infinite}
.csx .csa .sp{fill:var(--gold,#C47B1E);transform-box:fill-box;transform-origin:center;animation:cstw 2.8s ease-in-out infinite}
.csx .in{opacity:0;transform:translateY(12px);animation:csin .55s cubic-bezier(.2,.7,.3,1) forwards}
.csx .csk{display:inline-flex;align-items:center;gap:8px;margin:10px 0 12px;padding:7px 16px;border:1px solid var(--hair,#E8DDD0);border-radius:999px;font:600 11px 'Jost',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:var(--gd,#AB721E);background:rgba(196,123,30,.08)}
.csx .csk i{width:7px;height:7px;border-radius:50%;background:var(--gold,#C47B1E);animation:csdot 1.6s ease-in-out infinite}
.csx h1{font:400 clamp(30px,8vw,48px)/1.15 'Cormorant Garamond',serif;color:var(--ink,#1F1B15);margin:0 0 14px}
.csx .csp{margin:0 auto 12px;max-width:460px;color:var(--mut,#7A6A57);line-height:1.7;font-size:16px}
.csx .csn{margin:6px auto 0;font:600 11px 'Jost',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--gd,#AB721E)}
.csx .csbar{position:relative;width:168px;height:3px;margin:24px auto 26px;border-radius:3px;background:var(--hair,#E8DDD0);overflow:hidden}
.csx .csbar:after{content:"";position:absolute;top:0;bottom:0;width:42%;border-radius:3px;background:linear-gradient(90deg,transparent,var(--gold,#C47B1E),transparent);animation:csbar 1.9s ease-in-out infinite}
.csx .csb{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.csx .csb .btn{min-width:170px}
.csx .csb .wgn{background:#1B8A4B;border-color:#1B8A4B;color:#fff}
.csx .csb .wgn:hover{background:#146a39;border-color:#146a39}
.csx .csf{width:100%;max-width:640px;padding:16px 0 22px;border-top:1px solid var(--hair,#E8DDD0);font:400 11px 'Jost',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--mut,#7A6A57)}
@keyframes csin{to{opacity:1;transform:none}}
@keyframes cssw{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}
@keyframes cstw{0%,100%{transform:scale(.55);opacity:.45}50%{transform:scale(1.1);opacity:1}}
@keyframes csspin{to{transform:rotate(360deg)}}
@keyframes csaw{0%,100%{transform:translateY(0)}50%{transform:translateY(2.2px)}}
@keyframes csrise{0%,12%{transform:scaleY(1)}38%,62%{transform:scaleY(.2)}88%,100%{transform:scaleY(1)}}
@keyframes csdot{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
@keyframes csbar{0%{left:-45%}100%{left:105%}}
@media(prefers-reduced-motion:reduce){.csx .in{animation:none;opacity:1;transform:none}.csx .csa *,.csx .csk i,.csx .csbar:after{animation:none!important}}
`

const Spark = ({ x, y, s = 1, d = 0 }) => (
  <path className="sp" style={{ animationDelay: d + 's' }} transform={`translate(${x} ${y}) scale(${s})`} d="M0-9C1.2-3 3-1.2 9 0 3 1.2 1.2 3 0 9-1.2 3-3 1.2-9 0-3-1.2-1.2-3 0-9Z" />
)

/* a little boutique: striped awning, dress form, dress on a hanger, a shutter that slowly lifts, a swinging "SOON" sign */
function Art({ label }) {
  const W = 192 / 7
  return (
    <svg className="csa in" viewBox="0 0 320 250" role="img" aria-label={label}>
      <circle className="blob" cx="160" cy="128" r="106" />
      <circle className="ring" cx="160" cy="128" r="94" />
      <ellipse className="sh" cx="160" cy="216" rx="116" ry="8" />
      {/* shop */}
      <rect className="bd" x="76" y="108" width="168" height="102" />
      <rect className="glow" x="86" y="134" width="54" height="60" />
      <rect className="glow" x="180" y="134" width="54" height="60" />
      <rect className="ln2" x="86" y="134" width="54" height="60" fill="none" />
      <rect className="ln2" x="180" y="134" width="54" height="60" fill="none" />
      {/* dress form */}
      <path className="gl" d="M103 148c6-4 14-4 20 0l3 16c-4 5-5 9-3 12h-20c2-3 1-7-3-12z" />
      <path className="ln2" d="M113 176v14M104 190h18" />
      {/* dress on hanger */}
      <path className="ln2" d="M207 138v5M207 143c-2.5-1.5-2.5-4.5 0-5.5" />
      <path className="ln2" d="M207 147 193 156h28Z" />
      <path className="gl" d="M198 156h18l-3 10c-3 4-3 10 0 16l5 9H196l5-9c3-6 3-12 0-16z" />
      {/* door with a shutter that lifts */}
      <rect className="glow" x="148" y="148" width="24" height="62" />
      <rect className="shut" x="148" y="148" width="24" height="62" />
      <path className="shl" d="M148 160h24M148 172h24M148 184h24M148 196h24" />
      <rect className="ln2" x="148" y="148" width="24" height="62" fill="none" />
      {/* striped awning */}
      {Array.from({ length: 7 }, (_, i) => {
        const x = 64 + i * W
        return <path key={i} className={'sc ' + (i % 2 ? 'aw2' : 'aw1')} style={{ animationDelay: i * 0.17 + 's' }} d={`M${x} 94H${x + W}V112a${W / 2} ${W / 2} 0 0 1 ${-W} 0Z`} />
      })}
      <path className="ln" d="M64 94 76 78H244L256 94Z" fill="var(--bg,#F9F3EB)" />
      {/* swinging sign */}
      <path className="ln" d="M120 44H200" />
      <circle className="dk" cx="120" cy="44" r="3.4" /><circle className="dk" cx="200" cy="44" r="3.4" />
      <g className="swg">
        <path className="ln2" d="M134 44V54M186 44V54" />
        <rect className="tg" x="116" y="54" width="88" height="20" rx="4" />
        <circle className="dk" cx="134" cy="54" r="2" /><circle className="dk" cx="186" cy="54" r="2" />
        <text className="tt" x="160" y="68.5" textAnchor="middle">SOON</text>
      </g>
      <Spark x={52} y={52} s={0.9} d={0} /><Spark x={272} y={60} s={1.1} d={0.7} /><Spark x={288} y={160} s={0.7} d={1.3} /><Spark x={32} y={150} s={0.8} d={1.9} /><Spark x={226} y={26} s={0.6} d={0.4} />
    </svg>
  )
}

export default function ComingSoon({ cfg }) {
  const { c, t } = useSite()
  const s = { ...CS_DEFAULT, ...(cfg || {}) }
  const brand = c('brand', {}), contact = c('contact', {})
  const paras = String(s.text || '').split(/\n+/).map((x) => x.trim()).filter(Boolean)
  useEffect(() => {
    const prev = document.title
    document.title = (s.badge || 'Coming soon') + ' | ' + (brand.name || 'Verma Emporium')
    return () => { document.title = prev }
  }, [s.badge, brand.name])
  const d = (n) => ({ animationDelay: n + 's' })
  const showWa = s.show_whatsapp !== false && contact.wa, showCall = s.show_call !== false && contact.phone
  return (
    <div className="csx">
      <style>{CSS}</style>
      <div className="cst in">
        {brand.logo ? <img src={safeUrl(brand.logo, '/logo.png')} alt="" width="38" height="38" /> : null}
        <span><b>{brand.name || 'Verma Emporium'}</b>{brand.sub ? <small>{brand.sub}</small> : null}</span>
      </div>
      <div className="csm" role="main">
        <Art label={s.title || 'Coming soon'} />
        {s.badge ? <span className="csk in" style={d(0.1)}><i />{s.badge}</span> : null}
        <h1 className="in" style={d(0.18)}>{s.title}</h1>
        {paras.map((p, i) => <p key={i} className="csp in" style={d(0.26 + i * 0.05)}>{p}</p>)}
        {s.note ? <p className="csn in" style={d(0.34)}>{s.note}</p> : null}
        <div className="csbar in" style={d(0.4)} aria-hidden="true" />
        {showWa || showCall ? (
          <div className="csb in" style={d(0.46)}>
            {showWa ? <a className="btn wgn" target="_blank" rel="noopener" href={wa(contact.wa, t('cs.wa_msg', 'Hello ' + (brand.name || 'Verma Emporium') + ', I would like to know more.'))}><WaIcon s={16} />{s.whatsapp_label || 'Chat on WhatsApp'}</a> : null}
            {showCall ? <a className="btn" href={`tel:+91${contact.phone}`}><Icon n="ic.phone" s={16} />{s.call_label || 'Call us'}</a> : null}
          </div>
        ) : null}
      </div>
      <div className="csf">&copy; {new Date().getFullYear()} {brand.name || 'Verma Emporium'}</div>
    </div>
  )
}
