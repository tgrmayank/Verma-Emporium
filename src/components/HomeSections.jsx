import { Link } from 'react-router-dom'
import { Icon, Img, Html } from './ui'
import { safeUrl } from '../lib/safe'

/* Link set from the admin panel: "/..." opens inside the site, full https / mailto / tel links open outside. */
export function SmartLink({ to, children, ...p }) {
  const u = safeUrl(to || '/shop', '/shop')
  if (u.startsWith('/') && !u.startsWith('//')) return <Link to={u} {...p}>{children}</Link>
  return <a href={u} target="_blank" rel="noopener noreferrer" {...p}>{children}</a>
}

const Button = ({ s }) => (s.button ? <SmartLink className="btn s" to={s.link}>{s.button}<Icon n="ic.arrow" s={16} /></SmartLink> : null)

const Head = ({ s }) => (s.caption || s.title ? (
  <div className="hd">{s.caption ? <span className="cap">{s.caption}</span> : null}{s.title ? <h2 className="sp">{s.title}</h2> : null}</div>
) : null)

/* Sections created in the admin panel (stored in site_content -> "home.sections"). */
export default function CustomSection({ s }) {
  if (s.type === 'image') {
    if (!s.image) return null
    const img = <img src={s.image} alt={s.alt || s.title || ''} loading="lazy" />
    return <div className="bimg">{s.link ? <SmartLink to={s.link}>{img}</SmartLink> : img}</div>
  }
  if (s.type === 'image_text') {
    if (!s.image && !s.title && !s.text) return null
    return (
      <div className={'ban' + (s.image ? '' : ' one') + (s.reverse ? ' rev' : '')}>
        {s.image ? (s.link
          ? <SmartLink className="bph" to={s.link} aria-label={s.title || s.alt}><Img src={s.image} alt={s.alt || s.title} /></SmartLink>
          : <Img src={s.image} alt={s.alt || s.title} />) : null}
        <div className="tx">
          {s.caption ? <span className="cap">{s.caption}</span> : null}
          {s.title ? <h2 className="sp">{s.title}</h2> : null}
          {s.text ? <Html as="p" className="pre" html={s.text} /> : null}
          <Button s={s} />
        </div>
      </div>
    )
  }
  if (s.type === 'cards') {
    const items = (s.items || []).filter((x) => x.enabled !== false && (x.image || x.title))
    if (!items.length) return null
    return (
      <section>
        <div className="w">
          <Head s={s} />
          <div className="cg">
            {items.map((x, i) => (
              <SmartLink key={i} className="cc" to={x.link}>
                {x.image ? <Img src={x.image} alt={x.title} /> : null}
                <div className="tx"><h3>{x.title}</h3><i className="ln" />{x.button ? <span className="sn">{x.button} <Icon n="ic.arrow" s={16} /></span> : null}</div>
              </SmartLink>
            ))}
          </div>
        </div>
      </section>
    )
  }
  if (s.type === 'text') {
    if (!s.title && !s.text) return null
    return (
      <section>
        <div className="w">
          <Head s={s} />
          {s.text ? <Html as="p" className="pre ctr" html={s.text} /> : null}
          {s.button ? <p style={{ textAlign: 'center', marginTop: 24 }}><Button s={s} /></p> : null}
        </div>
      </section>
    )
  }
  return null
}
