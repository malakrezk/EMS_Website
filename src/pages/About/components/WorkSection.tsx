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

        {/* The sectors are read, not pressed: each is its icon, its place in the list, its name and the systems EMS brings to it. */}
        <div className="about-sectors">
          <Reveal>
            <h3 id="about-sectors-title" className="about-tag">{work.sectorsTitle}</h3>
          </Reveal>
          <ul className="about-sector-list" aria-labelledby="about-sectors-title">
            {work.sectors.map(({ id, name, icon: Icon, tags }, index) => (
              <li key={id}>
                <Reveal delay={index * .06} distance={16} className="about-sector">
                  <span aria-hidden="true" className="about-sector-badge"><Icon /></span>
                  <span aria-hidden="true" className="about-sector-number">{number(index)}</span>
                  <span className="about-sector-name">{name}</span>
                  {/* The space after each system keeps them apart when read out; on screen a dot stands between them. */}
                  <span className="about-sector-tags">{tags.map(tag => <span key={tag}>{tag} </span>)}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  )
}
