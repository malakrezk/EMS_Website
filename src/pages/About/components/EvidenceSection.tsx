import { useReducedMotion } from 'framer-motion'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import useCountUp from '../../../hooks/useCountUp'
import { evidence, type EvidenceStat } from '../About.data'
import MaskedFigure from './MaskedFigure'
import SectionHeading from './SectionHeading'

/** One figure, counted up to as it comes into view. A screen reader is given the figure itself, not the count. */
function Stat({ value, label }: EvidenceStat) {
  const reducedMotion = useReducedMotion()
  const { ref, value: counted } = useCountUp(value, 1400)
  return (
    <div ref={ref} className="about-stat">
      <dt>{label}</dt>
      <dd><span className="sr-only">{value}</span><span aria-hidden="true">{reducedMotion ? value : counted}</span></dd>
    </div>
  )
}

/** EMS at work: a few figures the site itself bears out, and the operating dashboards of its projects. */
export default function EvidenceSection() {
  return (
    <section className="about-section about-band" aria-labelledby="about-evidence-title">
      <Container>
        <SectionHeading id="about-evidence-title" label={evidence.label} titleLines={evidence.titleLines} intro={evidence.intro} />

        <dl className="about-stats">
          {evidence.stats.map(stat => <Stat key={stat.label} {...stat} />)}
        </dl>

        <ul className="about-proof" aria-label={evidence.dashboardsTitle}>
          {evidence.dashboards.map(({ id, name, category, image, imageAlt, to, linkLabel }, index) => (
            <li key={id} className="about-proof-item">
              <MaskedFigure picture={{ src: image, alt: imageAlt, ...evidence.dashboardSize }} from={index % 2 ? 'right' : 'left'} drift={false} className="about-proof-figure" />
              <div className="about-proof-caption">
                <span className="about-tag">{category}</span>
                <h3 className="about-h3">{name}</h3>
                <Link to={to} className="about-text-link">{linkLabel}<HiOutlineArrowRight aria-hidden="true" /></Link>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
