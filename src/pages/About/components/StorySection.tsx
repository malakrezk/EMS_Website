import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { story } from '../About.data'
import MaskedFigure from './MaskedFigure'
import SectionHeading from './SectionHeading'

const number = (index: number) => String(index + 1).padStart(2, '0')

/** Who EMS is, told in two rows that change sides: the company beside its control room, then its mission and vision; under them, its values. */
export default function StorySection() {
  return (
    <section id="about-story" className="about-section" aria-labelledby="about-story-title">
      <Container>
        <div className="about-editorial">
          <div>
            <SectionHeading id="about-story-title" label={story.label} titleLines={story.titleLines} />
            <Reveal delay={.06}>
              <p className="about-lead">{story.lead}</p>
              <p className="about-copy">{story.body}</p>
            </Reveal>
          </div>
          <MaskedFigure picture={story.picture} from="right" className="about-figure">
            <figcaption>
              <span className="about-tag">{story.caption.label}</span>
              <span>{story.caption.text}</span>
            </figcaption>
          </MaskedFigure>
        </div>

        <div className="about-editorial is-reversed">
          <MaskedFigure picture={story.purposePicture} from="left" />
          <div className="about-principles">
            {story.principles.map(({ title, text }, index) => (
              <Reveal key={title} delay={index * .14} className="about-principle">
                <span aria-hidden="true" className="about-number">{number(index)}</span>
                <h3 className="about-h3">{title}</h3>
                <p className="about-copy">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="about-values">
          <Reveal>
            <h3 id="about-values-title" className="about-tag">{story.valuesTitle}</h3>
          </Reveal>
          <ul className="about-value-list" aria-labelledby="about-values-title">
            {story.values.map(({ title, text }, index) => (
              <li key={title}>
                <Reveal delay={index * .1}>
                  <h4 className="about-h4">{title}</h4>
                  <p className="about-copy">{text}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}
