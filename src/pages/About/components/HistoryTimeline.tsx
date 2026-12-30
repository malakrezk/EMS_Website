import { useRef, type CSSProperties } from 'react'
import Reveal from '../../../components/ui/Reveal'
import { useEntrance } from '../../../hooks/useEntrance'
import { cn } from '../../../utils/cn'
import { story } from '../About.data'

type HistoryEntry = typeof story.history[number]

/**
 * One date of the history: the year in large numerals, a point of light on the timeline's rail, and what happened then. To a screen reader
 * the numerals are one picture, named by the year; each digit stands in its own mask, to roll up out of it as the step comes into view
 * (About.css, `is-entered`). `order` is the step's place along the rail: side by side, the steps arrive one after another.
 */
function HistoryStep({ year, text, order }: HistoryEntry & { order: number }) {
  const ref = useRef<HTMLLIElement>(null)
  const entered = useEntrance(ref, .5)
  return (
    <li ref={ref} className={cn('about-history-step', entered && 'is-entered')} style={{ '--order': order } as CSSProperties}>
      <span className="about-history-year" role="img" aria-label={year}>
        {[...year].map((digit, place) => (
          <span key={place} className="about-history-digit" style={{ '--place': place } as CSSProperties} aria-hidden="true"><span>{digit}</span></span>
        ))}
      </span>
      <span className="about-history-rail" aria-hidden="true"><span className="about-history-point" /></span>
      <p className="about-copy">{text}</p>
    </li>
  )
}

/** The dates EMS gives for its history, as a timeline: the years are its landmarks, drawn large along one rail. */
export default function HistoryTimeline() {
  return (
    <div className="about-history">
      <Reveal>
        <h3 id="about-history-title" className="about-tag">{story.historyTitle}</h3>
      </Reveal>
      <ol className="about-history-list" aria-labelledby="about-history-title">
        {story.history.map((entry, order) => <HistoryStep key={entry.year} {...entry} order={order} />)}
      </ol>
    </div>
  )
}
