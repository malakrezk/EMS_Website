import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { approach } from '../About.data'
import SectionHeading from './SectionHeading'

const number = (index: number) => String(index + 1).padStart(2, '0')

export default function ApproachSection() {
  return (
    <section className="about-section about-band" aria-labelledby="about-approach-title">
      <Container>
        <SectionHeading id="about-approach-title" label={approach.label} titleLines={approach.titleLines} />

        <ol className="about-stages">
          {approach.stages.map(({ title, text }, index) => (
            <li key={title} className="about-stage">
              <Reveal delay={index * .08}>
                <span aria-hidden="true" className="about-stage-marker">{number(index)}</span>
                <h3 className="about-stage-title"><span className="sr-only">Stage {index + 1}: </span>{title}</h3>
                <p className="about-copy">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal className="about-values">
          <h3 id="about-values-title" className="about-tag">{approach.valuesTitle}</h3>
          <ul className="about-value-list" aria-labelledby="about-values-title">
            {approach.values.map(({ title, text }) => (
              <li key={title}>
                <h4 className="about-h4">{title}</h4>
                <p className="about-copy">{text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  )
}
