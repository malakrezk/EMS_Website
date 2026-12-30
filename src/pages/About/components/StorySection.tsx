import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { story } from '../About.data'
import SectionHeading from './SectionHeading'

export default function StorySection() {
  return (
    <section id="about-story" className="about-section" aria-labelledby="about-story-title">
      <Container>
        <div className="about-story">
        <div>
          <SectionHeading id="about-story-title" label={story.label} titleLines={story.titleLines} />
          <Reveal delay={.06}>
            <p className="about-lead">{story.lead}</p>
            <p className="about-copy">{story.body}</p>
          </Reveal>
          <div className="about-principles">
            {story.principles.map(({ title, text }, index) => (
              <Reveal key={title} delay={.1 + index * .06} className="about-panel">
                <h3 className="about-h3">{title}</h3>
                <p className="about-copy">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={.1}>
          <figure className="about-figure">
            <img src={story.image} alt={story.imageAlt} loading="lazy" decoding="async" width={2880} height={1620} />
            <figcaption>
              <span className="about-tag">{story.caption.label}</span>
              <span>{story.caption.text}</span>
            </figcaption>
          </figure>
        </Reveal>
        </div>

        <Reveal className="about-history">
          <h3 id="about-history-title" className="about-tag">{story.historyTitle}</h3>
          <ol className="about-history-list" aria-labelledby="about-history-title">
            {story.history.map(({ year, text }) => (
              <li key={year}>
                <span className="about-history-year">{year}</span>
                <p className="about-copy">{text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </section>
  )
}
