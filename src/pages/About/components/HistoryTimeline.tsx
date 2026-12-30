import { useRef, type CSSProperties } from 'react'
import { useEntrance } from '../../../hooks/useEntrance'
import { cn } from '../../../utils/cn'
import { history, type HistoryEntry, type HistoryPlate as Plate } from '../About.data'
import { regionMap } from '../regionMap.data'

/** The part of the map shown on a plate, in the map's own units: a third of the map's width, the marked city right of its middle. */
const plateView = { width: 336, height: 210 }

/** What stands under a date: a photograph, a partner's mark on a light panel, or the map with the city of that date marked on it. */
function HistoryPlate({ plate }: { plate: Plate }) {
  if (plate.kind === 'picture') {
    const { src, alt, width, height } = plate.picture
    return <figure className="about-history-plate"><img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" /></figure>
  }
  if (plate.kind === 'mark') {
    const { src, alt, width, height } = plate.picture
    return <figure className="about-history-plate about-plate-mark"><span><img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" /></span></figure>
  }
  const { x, y } = regionMap.cities[plate.city]
  const left = Math.min(regionMap.width - plateView.width, Math.max(0, x - plateView.width * .62))
  const top = Math.min(regionMap.height - plateView.height, Math.max(0, y - plateView.height / 2))
  return (
    <figure className="about-history-plate">
      <svg viewBox={`${left} ${top} ${plateView.width} ${plateView.height}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={plate.alt} className="about-plate-map">
        <path d={regionMap.land} />
        {Object.entries(regionMap.countries).map(([country, outline]) => <path key={country} d={outline} />)}
        <circle cx={x} cy={y} r={12} className="about-plate-ring" />
        <circle cx={x} cy={y} r={4} className="about-plate-dot" />
        <text x={x - 18} y={y + 4} textAnchor="end" className="about-plate-name">{plate.city}</text>
      </svg>
    </figure>
  )
}

/**
 * One date of the history: the year in large numerals, a point of light on the timeline's rail, what happened then, and a picture of it.
 * To a screen reader the numerals are one picture, named by the year; each digit stands in its own mask, to roll up out of it as the step
 * comes into view (About.css, `is-entered`). `order` is the step's place along the rail: side by side, the steps arrive one after another.
 */
function HistoryStep({ year, title, text, plate, order }: HistoryEntry & { order: number }) {
  const ref = useRef<HTMLLIElement>(null)
  const entered = useEntrance(ref, .4)
  return (
    <li ref={ref} className={cn('about-history-step', entered && 'is-entered')} style={{ '--order': order } as CSSProperties}>
      <span className="about-history-year" role="img" aria-label={year}>
        {[...year].map((digit, place) => (
          <span key={place} className="about-history-digit" style={{ '--place': place } as CSSProperties} aria-hidden="true"><span>{digit}</span></span>
        ))}
      </span>
      <span className="about-history-rail" aria-hidden="true"><span className="about-history-point" /></span>
      <h3 className="about-history-title">{title}</h3>
      <p className="about-copy">{text}</p>
      <HistoryPlate plate={plate} />
    </li>
  )
}

/** The dates EMS gives for its history, as a timeline: the years are its landmarks, drawn large along one rail. */
export default function HistoryTimeline() {
  return (
    <div className="about-history">
      <ol className="about-history-list" aria-label={history.label}>
        {history.entries.map((entry, order) => <HistoryStep key={entry.year} {...entry} order={order} />)}
      </ol>
    </div>
  )
}
