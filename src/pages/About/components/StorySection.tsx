import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { HiOutlineArrowDown } from 'react-icons/hi2'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import useCountUp from '../../../hooks/useCountUp'
import { ease, story, type StoryHighlight } from '../About.data'
import MaskedFigure from './MaskedFigure'

const number = (index: number) => String(index + 1).padStart(2, '0')

/** A figure, counted up to once as it comes into view. A screen reader is given the figure itself, not the count. */
function Figure({ value, countFrom = 0, digits = 1 }: Extract<StoryHighlight, { value: number }>) {
  const reducedMotion = useReducedMotion()
  const { ref, value: counted } = useCountUp(value - countFrom, 1500)
  const shown = String(reducedMotion ? value : countFrom + Number(counted)).padStart(digits, '0')
  return <div ref={ref}><span className="sr-only">{value}</span><span aria-hidden="true">{shown}</span></div>
}

/**
 * Who EMS is, said briefly: two lines and a sentence beside one picture, and under them three facts in a ruled row. As the section comes
 * into view the heading rises line by line out of its masks, the sentence and the link follow it up, a mask draws back across the picture,
 * which then travels a few pixels against the page, and the facts arrive one after another, their figures counting up once. With reduced
 * motion everything stands in place.
 *
 * Under it stand the company's mission and vision, side by side, and its values in one ruled row.
 */
export default function StorySection() {
  const reducedMotion = useReducedMotion()
  const copy = useRef<HTMLDivElement>(null)
  const entered = useInView(copy, { once: true, margin: '-70px' })
  const picture = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: picture, offset: ['start end', 'end start'] })
  const drift = useTransform(scrollYProgress, [0, 1], [14, -14])
  /** Rises into place once the words are in view; each later part a little after the one before. */
  const rise = (delay: number) => reducedMotion ? {} : {
    initial: { opacity: 0, y: 20 },
    animate: entered ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: .85, delay, ease },
  }

  return (
    <section id="about-story" className="about-section" aria-labelledby="about-story-title">
      <Container>
        <div className="about-story">
          <div ref={copy} className="about-story-copy">
            <motion.p className="eyebrow about-eyebrow" {...rise(0)}><span aria-hidden="true" className="about-eyebrow-rule" />{story.label}</motion.p>
            <h2 id="about-story-title" className="about-h2">
              {story.titleLines.map((line, index) => (
                <span key={line} className={index ? 'about-story-line is-toned' : 'about-story-line'}>
                  <motion.span
                    className="about-story-line-text"
                    initial={reducedMotion ? false : { y: '110%' }}
                    animate={reducedMotion || !entered ? undefined : { y: '0%' }}
                    transition={{ duration: 1.05, delay: .1 + index * .14, ease }}
                  >{line} </motion.span>
                </span>
              ))}
            </h2>
            <motion.p className="about-lead about-story-lead" {...rise(.45)}>{story.lead}</motion.p>
            <motion.div className="about-story-more" {...rise(.58)}>
              <a href={story.link.to} className="about-story-link">{story.link.label}<HiOutlineArrowDown aria-hidden="true" /></a>
            </motion.div>
          </div>

          <motion.div ref={picture} className="about-story-picture" style={reducedMotion ? undefined : { y: drift }}>
            <MaskedFigure picture={story.picture} from="right" drift={false} className="about-story-figure" />
          </motion.div>
        </div>

        <dl className="about-highlights">
          {story.highlights.map((highlight, index) => (
            <Reveal key={highlight.label} delay={index * .14} className="about-highlight">
              <dt>{highlight.label}</dt>
              <dd>{'word' in highlight ? highlight.word : <Figure {...highlight} />}</dd>
            </Reveal>
          ))}
        </dl>

        <div className="about-principles">
          {story.principles.map(({ title, text }, index) => (
            <Reveal key={title} delay={index * .14} className="about-principle">
              <span aria-hidden="true" className="about-number">{number(index)}</span>
              <h3 className="about-h3">{title}</h3>
              <p className="about-copy">{text}</p>
            </Reveal>
          ))}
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
