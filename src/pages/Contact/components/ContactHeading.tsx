import { cn } from '../../../utils/cn'

interface ContactHeadingProps {
  id: string
  eyebrow: string
  /** The heading, one entry per line. Each line rises out of a mask of its own as the heading comes into view. */
  titleLines: readonly string[]
  intro?: string
  className?: string
}

/** A section's heading: a small label, the heading itself and, where there is one, a line of introduction beside it. */
export default function ContactHeading({ id, eyebrow, titleLines, intro, className }: ContactHeadingProps) {
  return (
    <div className={cn('contact-head', intro && 'has-intro', className)}>
      <div>
        <p className="eyebrow contact-eyebrow" data-reveal="up"><span aria-hidden="true" className="contact-eyebrow-rule" />{eyebrow}</p>
        <h2 id={id} className="contact-h2" data-reveal="lines">
          {titleLines.map(line => <span key={line} className="contact-line"><span className="contact-line-inner">{line} </span></span>)}
        </h2>
      </div>
      {intro && <p className="contact-head-intro" data-reveal="up">{intro}</p>}
    </div>
  )
}
