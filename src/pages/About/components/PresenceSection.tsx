import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { presence } from '../About.data'
import SectionHeading from './SectionHeading'

export default function PresenceSection() {
  return (
    <section className="about-section" aria-labelledby="about-presence-title">
      <Container>
        <SectionHeading id="about-presence-title" label={presence.label} titleLines={presence.titleLines} intro={presence.intro} />

        <ol className="about-route">
          {presence.steps.map(({ country, title, text, office }, index) => (
            <li key={country} className="about-route-step">
              <Reveal delay={index * .1}>
                <span aria-hidden="true" className="about-route-marker"><img src={office.flag} alt="" width={36} height={24} /></span>
                <div className="about-panel about-office">
                  <h3 className="about-h3">{title}</h3>
                  <p className="about-copy">{text}</p>
                  <address className="about-address">
                    <span className="about-tag">Office</span>
                    <span className="about-address-place">{office.place}</span>
                    <span>{office.address}</span>
                  </address>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal className="about-route-more">
          <Link to={presence.link.to} className="about-text-link">{presence.link.label}<HiOutlineArrowRight aria-hidden="true" /></Link>
        </Reveal>
      </Container>
    </section>
  )
}
