import { HiOutlineArrowUpRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { work } from '../About.data'
import SectionHeading from './SectionHeading'

const number = (index: number) => String(index + 1).padStart(2, '0')

export default function WorkSection() {
  return (
    <section className="about-section about-band" aria-labelledby="about-work-title">
      <Container>
        <SectionHeading id="about-work-title" label={work.label} titleLines={work.titleLines} intro={work.intro} />

        <ol className="about-disciplines">
          {work.disciplines.map(({ title, text }, index) => (
            <li key={title}>
              <Reveal delay={index * .07} className="about-panel about-discipline">
                <span aria-hidden="true" className="about-number">{number(index)}</span>
                <h3 className="about-h3">{title}</h3>
                <p className="about-copy">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        <Reveal className="about-solutions">
          <h3 id="about-solutions-title" className="about-tag">{work.solutionsTitle}</h3>
          <ul className="about-solution-list" aria-labelledby="about-solutions-title">
            {work.solutions.map(({ id, title, summary, icon: Icon, to }) => (
              <li key={id}>
                <Link to={to} className="about-solution">
                  <Icon aria-hidden="true" className="about-solution-icon" />
                  <span className="about-solution-text">
                    <span className="about-solution-title">{title}</span>
                    <span className="about-solution-summary">{summary}</span>
                  </span>
                  <HiOutlineArrowUpRight aria-hidden="true" className="about-solution-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="about-sectors">
          <h3 id="about-sectors-title" className="about-tag">{work.sectorsTitle}</h3>
          <ul className="about-sector-list" aria-labelledby="about-sectors-title">
            {work.sectors.map(({ label, to }) => <li key={to}><Link to={to} className="about-chip">{label}</Link></li>)}
          </ul>
        </Reveal>
      </Container>
    </section>
  )
}
