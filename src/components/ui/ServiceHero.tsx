import type { MouseEvent } from 'react'
import { HiMiniCheck, HiOutlineArrowRight, HiOutlineChevronRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import type { ServiceHeroContent, ServiceHeroText } from '../../types/content.types'
import Container from '../layout/Container'
import './ServiceHero.css'

interface ServiceHeroCopyProps {
  text: ServiceHeroText
  /** The title's id, which names the section it opens. */
  titleId: string
  /** The id of the section "Explore Solution" leads to: the next one on the page. */
  next: string
  /** Replaces scrolling to that section, for a page that moves through its own story. */
  onExplore?: () => void
}

/**
 * A service's opening words: its name after a blue line, the title with its second line in blue, what it covers point by point, and
 * the way on into the page. The lines rise in one after another (ServiceHero.css).
 */
export function ServiceHeroCopy({ text, titleId, next, onExplore }: ServiceHeroCopyProps) {
  const explore = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    if (onExplore) return onExplore()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(next)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
  }

  return (
    <div className="service-hero-copy">
      <p className="service-hero-label">{text.label}</p>
      <h1 id={titleId} className="service-hero-title">{text.title}{' '}<span>{text.accent}</span></h1>
      <ul className="service-hero-points" aria-label={`${text.label}: what it covers`}>
        {text.points.map(point => <li key={point}><HiMiniCheck aria-hidden="true" />{point}</li>)}
      </ul>
      <a href={`#${next}`} className="service-hero-explore" onClick={explore}>Explore Solution<HiOutlineArrowRight aria-hidden="true" /></a>
    </div>
  )
}

interface ServiceHeroProps extends Omit<ServiceHeroCopyProps, 'text'> {
  content: ServiceHeroContent
}

/** A service page's opening: the service's scene across the screen, a breadcrumb under the navigation, and the words over the scene's left. */
export default function ServiceHero({ content, ...copy }: ServiceHeroProps) {
  const { image } = content
  // Covering the screen, the picture is drawn as wide as the screen, or wider where the screen is narrower than the picture.
  const sizes = `(max-aspect-ratio: ${image.width}/${image.height}) ${Math.ceil(100 * image.width / image.height)}vh, 100vw`

  return (
    <section className={image.place ? `service-hero is-picture-${image.place}` : 'service-hero'} aria-labelledby={copy.titleId}>
      <img
        className="service-hero-image" src={image.src} srcSet={image.srcSet} sizes={image.srcSet ? sizes : undefined} width={image.width} height={image.height}
        alt={image.alt} style={{ objectPosition: image.focus }} fetchPriority="high" decoding="async"
      />
      <div className="service-hero-shade" aria-hidden="true" />
      <Container className="service-hero-layout">
        <nav aria-label="Breadcrumb" className="service-hero-breadcrumb">
          <Link to="/">Home</Link><HiOutlineChevronRight aria-hidden="true" />
          <Link to="/solutions">Solutions</Link><HiOutlineChevronRight aria-hidden="true" />
          <span aria-current="page">{content.crumb}</span>
        </nav>
        <ServiceHeroCopy text={content} {...copy} />
      </Container>
    </section>
  )
}
