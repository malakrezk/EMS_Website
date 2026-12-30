import { motion, useReducedMotion } from 'framer-motion'
import { useRef, useState, type KeyboardEvent } from 'react'
import { HiOutlineArrowUpRight, HiOutlinePhone } from 'react-icons/hi2'
import Container from '../../../components/layout/Container'
import { directionsLink, offices, phoneLink, type Office, type OfficeId } from '../../../config/officesConfig'
import { transitions } from '../../../theme/transitions'
import { contactEmail, presence, sectionIds } from '../Contact.data'
import ContactHeading from './ContactHeading'
import RegionMap from './RegionMap'

const PANEL_ID = 'contact-office-panel'
const tabId = (id: OfficeId) => `contact-office-tab-${id}`

/** What the chosen office's panel shows: where it is, how to reach it, and the two things to do next. */
function OfficeDetails({ office, position }: { office: Office; position: number }) {
  const numbers = [office.phone, office.landline].filter((number): number is string => number !== undefined)
  return (
    <div className="contact-panel-body">
      <p className="contact-panel-count" aria-hidden="true">{String(position + 1).padStart(2, '0')}<span> / {String(offices.length).padStart(2, '0')}</span></p>
      <div className="contact-panel-place">
        {/* The country is written beside it, so the flag itself stays silent. */}
        <img src={office.flag} alt="" width={48} height={32} />
        <div>
          <h3 className="contact-h3">{office.city}</h3>
          <p className="contact-panel-country">{office.country}</p>
        </div>
      </div>
      <dl className="contact-panel-facts">
        <div>
          <dt className="contact-tag">Address</dt>
          <dd><address>{office.address}<br />{office.place}</address></dd>
        </div>
        <div>
          <dt className="contact-tag">Telephone</dt>
          <dd className="contact-panel-numbers">{numbers.map(number => <a key={number} href={phoneLink(number)}>{number}</a>)}</dd>
        </div>
        <div>
          <dt className="contact-tag">Email</dt>
          <dd><a href={`mailto:${contactEmail}`}>{contactEmail}</a></dd>
        </div>
      </dl>
      <div className="contact-panel-actions">
        <a href={phoneLink(office.phone)} className="btn-primary"><HiOutlinePhone aria-hidden="true" />{presence.call}</a>
        <a href={directionsLink(office)} target="_blank" rel="noopener noreferrer" className="btn-outline">
          {presence.directions}<HiOutlineArrowUpRight aria-hidden="true" /><span className="sr-only"> to the {office.city} office (opens a map in a new tab)</span>
        </a>
      </div>
    </div>
  )
}

/**
 * "Connected Across the Middle East": the regional map beside the office the visitor has chosen. The countries are tabs, so the arrow keys
 * move between them, and the map's own countries and points choose the same way for the pointer.
 */
export default function PresenceSection() {
  const reducedMotion = useReducedMotion()
  const [selected, setSelected] = useState<OfficeId>(offices[0].id)
  const tabs = useRef(new Map<OfficeId, HTMLButtonElement>())
  const position = Math.max(0, offices.findIndex(({ id }) => id === selected))

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = offices.length - 1
    const moves: Partial<Record<string, number>> = { ArrowRight: position === last ? 0 : position + 1, ArrowLeft: position === 0 ? last : position - 1, Home: 0, End: last }
    const target = moves[event.key]
    if (target === undefined) return
    event.preventDefault()
    const { id } = offices[target]
    setSelected(id)
    tabs.current.get(id)?.focus()
  }

  return (
    <section id={sectionIds.presence} className="contact-section contact-presence" aria-labelledby="contact-presence-title">
      <Container>
        <ContactHeading id="contact-presence-title" eyebrow={presence.eyebrow} titleLines={presence.titleLines} intro={presence.intro} />

        <div className="contact-presence-stage">
          <div role="tablist" aria-label={presence.tabsLabel} className="contact-tabs" onKeyDown={onKeyDown} data-reveal="up">
            {offices.map(({ id, flag, country }) => (
              <button
                key={id}
                ref={node => { if (node) tabs.current.set(id, node); else tabs.current.delete(id) }}
                type="button"
                role="tab"
                id={tabId(id)}
                aria-selected={id === selected}
                aria-controls={PANEL_ID}
                tabIndex={id === selected ? 0 : -1}
                className="contact-tab"
                onClick={() => setSelected(id)}
              >
                {/* The light behind the chosen country slides from one tab to the next. */}
                {id === selected && <motion.span layoutId="contact-tab-light" className="contact-tab-light" transition={reducedMotion ? { duration: 0 } : { duration: .5, ease: transitions.reveal }} />}
                <img src={flag} alt="" width={24} height={16} />
                <span>{country}</span>
              </button>
            ))}
          </div>

          <RegionMap selected={selected} onSelect={setSelected} />

          <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(selected)} className="contact-office-panel" data-reveal="up">
            {/* Keyed by the office, so each one arrives with the panel's own short entrance (Contact.css). */}
            <OfficeDetails key={selected} office={offices[position]} position={position} />
          </div>
        </div>
      </Container>
    </section>
  )
}
