import { useInView } from 'framer-motion'
import { useRef, type CSSProperties } from 'react'
import { offices, type OfficeId } from '../../../config/officesConfig'
import { cn } from '../../../utils/cn'
import { connections, presence } from '../Contact.data'
import { projectToRegionMap, regionMap } from '../Contact.map'

const { width, height } = regionMap
const points = Object.fromEntries(offices.map(({ id, coordinates }) => [id, projectToRegionMap(coordinates)])) as Record<OfficeId, { x: number; y: number }>

/** The line between two offices: an arc that bows to the north, as high as `lift` times its length. */
function arc(from: OfficeId, to: OfficeId, lift: number) {
  const a = points[from]
  const b = points[to]
  const round = (value: number) => Math.round(value * 10) / 10
  return `M${round(a.x)} ${round(a.y)}Q${round((a.x + b.x) / 2 + (b.y - a.y) * lift)} ${round((a.y + b.y) / 2 - (b.x - a.x) * lift)} ${round(b.x)} ${round(b.y)}`
}
const links = connections.map(({ from, to, lift }) => ({ from, to, d: arc(from, to, lift) }))

/** The length of the glint that runs along a line, as a share of the line. */
const GLINT = .12

interface RegionMapProps {
  selected: OfficeId
  onSelect: (id: OfficeId) => void
}

/**
 * The regional map, on one flat pane of deep navy: the land around the Red Sea and the Gulf as one silhouette (Contact.map.ts, from real
 * coastlines), the three countries EMS has offices in, the offices themselves and the lines that join them. The chosen country and its office are lit, the lines that leave
 * that office brighten and a glint runs out along each of them. How the map arrives is in contactMotion.ts.
 *
 * A country or an office can be pressed to choose it. That is a shortcut for the pointer: the tabs beside the map do the same for the
 * keyboard and for screen readers, so the points here stay out of both.
 */
export default function RegionMap({ selected, onSelect }: RegionMapProps) {
  const ref = useRef<HTMLDivElement>(null)
  // The points pulse only while the map is on screen.
  const onScreen = useInView(ref)

  return (
    <div ref={ref} className={cn('contact-map', onScreen && 'is-on-screen')}>
      <span aria-hidden="true" className="contact-map-pane" />
      <div className="contact-map-art">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={presence.mapLabel} className="contact-map-svg">
          <defs>
            <pattern id="contact-map-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="1.4" cy="1.4" r=".95" /></pattern>
          </defs>
          <path className="contact-map-grid" d={regionMap.graticule} />
          <path className="contact-map-land" d={regionMap.land} />
          <path className="contact-map-texture" d={regionMap.land} fill="url(#contact-map-dots)" />
          {offices.map(({ id }) => (
            <path key={id} className={cn('contact-map-country', id === selected && 'is-selected')} d={regionMap.countries[id]} onClick={() => onSelect(id)} />
          ))}
          {links.map(({ from, to, d }) => {
            const active = from === selected || to === selected
            // The glint leaves the chosen office: forwards along a line that starts there, backwards along one that ends there.
            const glint = (from === selected ? { '--from': GLINT, '--to': -1 } : { '--from': -1, '--to': GLINT }) as CSSProperties
            return (
              <g key={`${from}-${to}`}>
                <path className={cn('contact-map-link', active && 'is-active')} d={d} pathLength={1} />
                {active && <path key={selected} className="contact-map-glint" d={d} pathLength={1} style={glint} />}
              </g>
            )
          })}
        </svg>
      </div>

      {offices.map(({ id, city }, index) => (
        <button
          key={id}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className={cn('contact-map-marker', id === selected && 'is-selected')}
          style={{ left: `${points[id].x / width * 100}%`, top: `${points[id].y / height * 100}%`, '--delay': `${index * .9}s` } as CSSProperties}
          onClick={() => onSelect(id)}
        >
          <span className="contact-map-pin">
            <span className="contact-map-pulse" />
            <span className="contact-map-ring" />
            <span className="contact-map-dot" />
          </span>
          <span className="contact-map-label"><span>{city}</span></span>
        </button>
      ))}
    </div>
  )
}
