import { useEffect, useRef } from 'react'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { twinExhibits, twinShowcase, type TwinExhibit } from '../DigitalTwin.data'

/** A muted loop that plays only while it is on screen, and not at all with reduced motion. */
function ExhibitVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => undefined)
      else video.pause()
    }, { threshold: .25 })
    watcher.observe(video)
    return () => watcher.disconnect()
  }, [])
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} width={1600} height={1000} />
}

function ExhibitMedia({ media }: { media: TwinExhibit['media'] }) {
  if (media.kind === 'video') return <ExhibitVideo src={media.src} poster={media.poster} label={media.label} />
  return <img src={media.src} alt={media.alt} loading="lazy" decoding="async" width={1600} height={1000} style={{ objectPosition: media.position, aspectRatio: media.ratio }} />
}

/**
 * The platform's four capabilities, after one large picture of a building and its systems. Each picture sits in a lit frame with its
 * caption on it, beside its words, alternating sides.
 */
export default function TwinExhibits() {
  return (
    <section className="twin-section" aria-labelledby="twin-exhibits-title">
      <Container>
        <Reveal><h2 id="twin-exhibits-title" className="twin-section-title">What the twin gives your team</h2></Reveal>
        <Reveal delay={.08}>
          <figure className="twin-frame twin-showcase">
            <img src={twinShowcase.src} alt={twinShowcase.alt} loading="lazy" decoding="async" width={1600} height={1090} />
            <figcaption>{twinShowcase.caption}</figcaption>
          </figure>
        </Reveal>
        <div className="twin-exhibits">
          {twinExhibits.map((exhibit, index) => (
            <article key={exhibit.title} className={`twin-exhibit${index % 2 ? ' is-flipped' : ''}`}>
              <Reveal className="twin-exhibit-media" delay={.08}>
                <figure className="twin-frame">
                  <ExhibitMedia media={exhibit.media} />
                  <figcaption>{exhibit.caption}</figcaption>
                </figure>
              </Reveal>
              <Reveal className="twin-exhibit-copy">
                <h3 className="twin-subheading">{exhibit.title}</h3>
                <p className="twin-body">{exhibit.text}</p>
              </Reveal>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}
