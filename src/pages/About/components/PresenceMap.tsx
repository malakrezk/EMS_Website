import type { CSSProperties } from 'react'
import { cn } from '../../../utils/cn'
import { presence, type PresenceStep } from '../About.data'
import { regionMap } from '../regionMap.data'

interface PresenceMapProps {
  steps: readonly PresenceStep[]
  /** The place, among the steps, of the country whose office is shown. */
  active: number
  onSelect: (index: number) => void
}

type Point = { x: number, y: number }

const { width, height, land, countries, cities } = regionMap

/** A shallow arc from one city to the next, bowed to the north. */
const arc = (from: Point, to: Point) => {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * .2
  return `M${from.x} ${from.y}Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 - lift} ${to.x} ${to.y}`
}

/**
 * The three countries on a dark map, the land around them left unnamed. A line of light runs from office to office, drawn as the map
 * comes into view; each office is a marker that can be pressed to show that country's office, and the chosen country is lit (About.css).
 */
export default function PresenceMap({ steps, active, onSelect }: PresenceMapProps) {
  const points = steps.map(({ city }) => cities[city])
  return (
    <div className="about-map" style={{ aspectRatio: `${width} / ${height}` }}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={presence.mapAlt} className="about-map-art">
        <path d={land} className="about-map-land" />
        {steps.map(({ country }, index) => <path key={country} d={countries[country]} className={cn('about-map-country', index === active && 'is-active')} />)}
      </svg>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="about-map-links">
        {points.slice(1).map((point, index) => {
          const path = arc(points[index], point)
          return (
            <g key={path} style={{ '--link': index } as CSSProperties}>
              <path d={path} pathLength={1} className="about-map-halo" />
              <path d={path} pathLength={1} className="about-map-link" />
              <path d={path} pathLength={1} className="about-map-pulse" />
            </g>
          )
        })}
      </svg>
      {steps.map(({ city, office, nameSide }, index) => (
        <button
          key={city} type="button" aria-pressed={index === active} aria-label={`${office.place}: show this office`} onClick={() => onSelect(index)}
          className={cn('about-map-marker', `is-named-${nameSide}`, index === active && 'is-active')}
          style={{ left: `${points[index].x / width * 100}%`, top: `${points[index].y / height * 100}%`, '--marker': index } as CSSProperties}
        >
          <span aria-hidden="true" className="about-map-dot" />
          <span aria-hidden="true" className="about-map-label">{city}</span>
        </button>
      ))}
    </div>
  )
}
