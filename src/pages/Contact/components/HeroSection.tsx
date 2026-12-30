import { HiOutlineArrowDown, HiOutlineCalendarDays, HiOutlineMapPin } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import { hero } from '../Contact.data'

/**
 * The page's opening: the heading over the EMS showroom, with the ways on: to the enquiry form, to the booking page and to the offices. Its entrance and
 * what it does with the scroll are in contactMotion.ts.
 */
export default function HeroSection() {
  const { image } = hero
  return (
    <section className="contact-hero" aria-labelledby="contact-hero-title">
      <div className="contact-hero-media">
        <div className="contact-hero-parallax">
          <img
            src={image.src}
            srcSet={`${image.compact} 1280w, ${image.src} ${image.width}w`}
            sizes="100vw"
            alt={image.alt}
            width={image.width}
            height={image.height}
            fetchPriority="high"
            decoding="async"
            className="contact-hero-image"
          />
        </div>
        <span aria-hidden="true" className="contact-hero-shade" />
        <span aria-hidden="true" className="contact-hero-light" />
      </div>

      <Container className="contact-hero-inner">
        <div className="contact-hero-copy">
          <nav aria-label="Breadcrumb" className="contact-breadcrumb" data-hero="meta">
            <Link to="/" className="touch-target">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{hero.crumb}</span>
          </nav>
          <p className="eyebrow contact-eyebrow" data-hero="meta"><span aria-hidden="true" className="contact-eyebrow-rule" />{hero.eyebrow}</p>
          <h1 id="contact-hero-title" className="contact-hero-title">
            {hero.titleLines.map(({ text, accent }) => (
              <span key={text} className="contact-line">
                <span className="contact-line-inner">
                  {text}
                  {accent && <> <span className="contact-hero-accent">{accent}<span aria-hidden="true" className="contact-hero-accent-line"><span /></span></span></>}
                  {' '}
                </span>
              </span>
            ))}
          </h1>
          <p className="contact-hero-lead">{hero.lead}</p>
          <div className="contact-hero-actions">
            <span className="contact-hero-action"><a href={hero.primary.href} className="btn-primary">{hero.primary.label}<HiOutlineArrowDown aria-hidden="true" /></a></span>
            <span className="contact-hero-action"><Link to={hero.booking.to} className="btn-outline contact-book">{hero.booking.label}<HiOutlineCalendarDays aria-hidden="true" /></Link></span>
            <span className="contact-hero-action"><a href={hero.secondary.href} className="btn-outline">{hero.secondary.label}<HiOutlineMapPin aria-hidden="true" /></a></span>
          </div>
        </div>
      </Container>
    </section>
  )
}
