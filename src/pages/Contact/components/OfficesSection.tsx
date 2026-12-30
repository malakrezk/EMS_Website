import type { CSSProperties } from 'react'
import { HiOutlineArrowUpRight, HiOutlinePhone } from 'react-icons/hi2'
import Container from '../../../components/layout/Container'
import { directionsLink, offices, phoneLink } from '../../../config/officesConfig'
import { officesSection, sectionIds } from '../Contact.data'
import { projectToRegionMap, regionMap } from '../Contact.map'
import ContactHeading from './ContactHeading'

/**
 * The three offices side by side, each told the same way: its flag, the country and the city, the address, its numbers and the way there.
 * EMS has given no photographs of its offices, so each one carries the outline of its country instead, with the city marked on it; under
 * the pointer the outline is traced in cyan.
 */
export default function OfficesSection() {
  return (
    <section id={sectionIds.offices} className="contact-section contact-offices" aria-labelledby="contact-offices-title">
      <Container>
        <ContactHeading id="contact-offices-title" eyebrow={officesSection.eyebrow} titleLines={officesSection.titleLines} intro={officesSection.intro} />

        <ul className="contact-office-list" aria-label={officesSection.listLabel} data-reveal="stagger">
          {offices.map((office, index) => {
            const [x, y, side] = regionMap.frames[office.id]
            const city = projectToRegionMap(office.coordinates)
            const numbers = [office.phone, office.landline].filter((number): number is string => number !== undefined)
            return (
              <li key={office.id}>
                <article className="contact-office">
                  {/* Drawn in the map's own units: --unit is one screen pixel in them, so every outline has the same weight of line. */}
                  <svg viewBox={`${x} ${y} ${side} ${side}`} aria-hidden="true" className="contact-office-shape" style={{ '--unit': side / 132 } as CSSProperties}>
                    <path d={regionMap.countries[office.id]} />
                    <path d={regionMap.countries[office.id]} pathLength={1} className="contact-office-trace" />
                    <circle cx={city.x} cy={city.y} r={side / 44} />
                  </svg>
                  <p className="contact-office-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</p>
                  {/* The heading beside it names the country, so the flag itself stays silent. */}
                  <img src={office.flag} alt="" width={42} height={28} className="contact-office-flag" />
                  <h3 className="contact-h3">{office.country}</h3>
                  <p className="contact-office-city">{office.city}</p>
                  <address className="contact-office-address">{office.address}</address>
                  <p className="contact-office-phones">
                    {numbers.map(number => <a key={number} href={phoneLink(number)}><HiOutlinePhone aria-hidden="true" />{number}</a>)}
                  </p>
                  <a href={directionsLink(office)} target="_blank" rel="noopener noreferrer" className="contact-text-link">
                    {officesSection.directions}<HiOutlineArrowUpRight aria-hidden="true" /><span className="sr-only"> to the {office.city} office (opens a map in a new tab)</span>
                  </a>
                </article>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
