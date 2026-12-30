import type { CSSProperties } from 'react'
import { cn } from '../../utils/cn'
import './PartnersRing.css'

export interface RingPartner {
  /** Names the logo's own sizing rule in PartnersRing.css (`partners-ring-logo-<id>`). */
  id: string
  name: string
  logo: string
}

interface PartnersRingProps {
  partners: readonly RingPartner[]
  className?: string
}

/** Cards around the ring: the partners repeated so it stays full, every partner coming round in turn. */
const RING = 8

/**
 * The partners' logos on cards around a slowly turning ring (PartnersRing.css), the nearest card facing the visitor and the ones beside
 * it turned away. Each partner is named once; the repeats are hidden from assistive technology. The ring stops under the pointer; with
 * reduced motion it stands still as a row of one card per partner. Shown under "Powered By" on the Home page and under Technology
 * Partners on the About page.
 */
export default function PartnersRing({ partners, className }: PartnersRingProps) {
  if (!partners.length) return null
  const cards = Array.from({ length: RING }, (_, slot) => ({ partner: partners[slot % partners.length], slot }))
  return (
    <div className={cn('partners-ring', className)} style={{ '--ring-cards': RING } as CSSProperties}>
      <div className="partners-ring-stage">
        <ul className="partners-ring-track">
          {cards.map(({ partner, slot }) => {
            const named = slot < partners.length
            return (
              <li key={slot} className="partners-ring-card" style={{ '--slot': slot } as CSSProperties} aria-hidden={named ? undefined : true}>
                <img src={partner.logo} alt={named ? `${partner.name} logo` : ''} loading="lazy" decoding="async" className={`partners-ring-logo partners-ring-logo-${partner.id}`} />
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
