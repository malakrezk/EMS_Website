import { useRef, useState } from 'react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { useEntrance } from '../../../hooks/useEntrance'
import { cn } from '../../../utils/cn'
import { presence } from '../About.data'
import PresenceMap from './PresenceMap'
import SectionHeading from './SectionHeading'

/**
 * Where EMS works: the three countries on a map, and beside it the countries in the order EMS reached them, joined by one line. One
 * country's office is open at a time; choosing a country, on the map or in the list, lights it on the map and opens its office.
 */
export default function PresenceSection() {
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const entered = useEntrance(ref, .25)

  return (
    <section className="about-section" aria-labelledby="about-presence-title">
      <Container>
        <SectionHeading id="about-presence-title" label={presence.label} titleLines={presence.titleLines} intro={presence.intro} />

        <div ref={ref} className={cn('about-presence', entered && 'is-entered')}>
          <PresenceMap steps={presence.steps} active={active} onSelect={setActive} />

          <ol className="about-route">
            {presence.steps.map(({ country, title, text, office }, index) => {
              const open = index === active
              return (
                <li key={country} className={cn('about-route-step', open && 'is-open')}>
                  <h3 className="about-route-heading">
                    <button type="button" id={`about-office-${index}-toggle`} className="about-route-toggle" aria-expanded={open} aria-controls={`about-office-${index}`} onClick={() => setActive(index)}>
                      <span aria-hidden="true" className="about-route-marker"><img src={office.flag} alt="" width={36} height={24} /></span>
                      <span className="about-route-title">{title}</span>
                    </button>
                  </h3>
                  <div id={`about-office-${index}`} role="region" aria-labelledby={`about-office-${index}-toggle`} aria-hidden={!open} className="about-route-panel">
                    <div className="about-route-panel-inner">
                      <p className="about-copy">{text}</p>
                      <address className="about-address">
                        <span className="about-tag">Office</span>
                        <span className="about-address-place">{office.place}</span>
                        <span>{office.address}</span>
                      </address>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <Reveal className="about-route-more">
          <Link to={presence.link.to} className="about-text-link">{presence.link.label}<HiOutlineArrowRight aria-hidden="true" /></Link>
        </Reveal>
      </Container>
    </section>
  )
}
