import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import { hero } from '../BookConsultation.data'

/** The page's opening, kept short so that the booking itself begins on the first screen. */
export default function HeroSection() {
  const { image } = hero
  return (
    <section className="booking-hero" aria-labelledby="booking-hero-title">
      <div className="booking-hero-media">
        <img src={image.src} alt={image.alt} width={image.width} height={image.height} fetchPriority="high" decoding="async" className="booking-hero-image" />
        <span aria-hidden="true" className="booking-hero-shade" />
        <span aria-hidden="true" className="booking-hero-light" />
      </div>

      <Container className="booking-hero-inner">
        <nav aria-label="Breadcrumb" className="booking-breadcrumb">
          {hero.trail.map(({ label, to }) => <Fragment key={to}><Link to={to} className="touch-target">{label}</Link><span aria-hidden="true">/</span></Fragment>)}
          <span aria-current="page">{hero.crumb}</span>
        </nav>
        <p className="eyebrow booking-eyebrow"><span aria-hidden="true" className="booking-eyebrow-rule" />{hero.eyebrow}</p>
        <h1 id="booking-hero-title" className="booking-hero-title"><span className="booking-hero-line"><span>{hero.title}</span></span></h1>
        <p className="booking-hero-lead">{hero.lead}</p>
        <dl className="booking-hero-facts">
          {hero.facts.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </Container>
    </section>
  )
}
