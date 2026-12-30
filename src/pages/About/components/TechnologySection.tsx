import PartnersRing from '../../../components/common/PartnersRing'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { technology } from '../About.data'
import SectionHeading from './SectionHeading'

/**
 * Technology Partners: the partners' logos on the ring the Home page shows them on (PartnersRing), and under it what each one stands
 * for in EMS's work. The section's type is a step smaller than the page's other sections (About.css).
 */
export default function TechnologySection() {
  return (
    <section className="about-section about-band about-technology" aria-labelledby="about-technology-title">
      <Container>
        <SectionHeading id="about-technology-title" label={technology.label} titleLines={technology.titleLines} intro={technology.intro} />

        <Reveal>
          <PartnersRing partners={technology.brands} />
          <ul className="about-brands">
            {technology.brands.map(({ id, name, domain }) => (
              <li key={id} className="about-brand">
                <span className="about-tag">{name}</span>
                <span className="about-copy">{domain}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  )
}
