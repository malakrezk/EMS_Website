import Reveal from '../../../components/ui/Reveal'
import { cn } from '../../../utils/cn'

interface SectionHeadingProps {
  id: string
  label: string
  /** The heading, one entry per line; lines after the first are toned down. */
  titleLines: readonly string[]
  intro?: string
  className?: string
}

export default function SectionHeading({ id, label, titleLines, intro, className }: SectionHeadingProps) {
  return (
    <Reveal className={cn('about-head', intro && 'has-intro', className)}>
      <div>
        <p className="eyebrow about-eyebrow"><span aria-hidden="true" className="about-eyebrow-rule" />{label}</p>
        <h2 id={id} className="about-h2">{titleLines.map((line, index) => <span key={line} className={index ? 'is-toned' : undefined}>{line} </span>)}</h2>
      </div>
      {intro && <p className="about-head-intro">{intro}</p>}
    </Reveal>
  )
}
