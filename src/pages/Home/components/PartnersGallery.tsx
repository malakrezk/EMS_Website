import type { CSSProperties } from 'react'
import { featuredPartners } from '../Home.data'

/** Cards around the ring: the partners repeated so it stays full, every partner coming round in turn. */
const RING = 8
const cards = Array.from({ length: RING }, (_, slot) => ({ partner: featuredPartners[slot % featuredPartners.length], slot }))

/**
 * "Powered By": the partners' logos on cards around a slowly turning ring (the home-partners-* rules in Home.css), the nearest card
 * facing the visitor and the ones beside it turned away. Each partner is named once; the repeats are hidden from assistive technology.
 * The ring stops under the pointer; with reduced motion it stands still as a row of one card per partner.
 */
export default function PartnersGallery() {
  return (
    <div className="home-partners-gallery" style={{ '--ring-cards': RING } as CSSProperties}>
      <div className="home-partners-stage">
        <ul className="home-partners-ring">
          {cards.map(({ partner, slot }) => {
            const named = slot < featuredPartners.length
            return (
              <li key={slot} className="home-partner-logo-card" style={{ '--slot': slot } as CSSProperties} aria-hidden={named ? undefined : true}>
                <img src={partner.logo} alt={named ? `${partner.name} logo` : ''} loading="lazy" decoding="async" className={`home-partner-logo home-partner-logo-${partner.id}`} />
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
