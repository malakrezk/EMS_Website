import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { technology } from '../About.data'
import SectionHeading from './SectionHeading'

export default function TechnologySection() {
  return (
    <section className="about-section about-band" aria-labelledby="about-technology-title">
      <Container>
        <SectionHeading id="about-technology-title" label={technology.label} titleLines={technology.titleLines} intro={technology.intro} />

        <ul className="about-brands">
          {technology.brands.map(({ id, name, logo, domain }, index) => (
            <li key={id}>
              <Reveal delay={index * .08} className="about-panel about-brand">
                <span className="about-brand-mark"><img src={logo} alt={name} loading="lazy" decoding="async" className={`about-brand-logo is-${id}`} /></span>
                <span className="about-copy">{domain}</span>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal className="about-store">
          <p className="about-copy">{technology.store.text}</p>
          <Link to={technology.store.to} className="about-text-link">{technology.store.label}<HiOutlineArrowRight aria-hidden="true" /></Link>
        </Reveal>
      </Container>
    </section>
  )
}
