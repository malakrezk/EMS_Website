// Draws the Contact page's regional map from real geography and writes it to src/pages/Contact/Contact.map.ts.
//
// Source: Natural Earth (naturalearthdata.com, public domain), 1:50m land and country outlines. Download ne_50m_land.geojson and
// ne_50m_admin_0_countries.geojson (github.com/nvkelso/natural-earth-vector, folder "geojson") into one folder, then run:
//   node scripts/contact-map/build.mjs <that folder>
//
// The land is drawn as one silhouette, without the borders of the countries around; only the three countries EMS has offices in are
// drawn as shapes of their own. Egypt's southern border is the 22nd parallel, as Natural Earth draws it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const source = process.argv[2]
if (!source) throw new Error('Give the folder that holds the Natural Earth files.')
const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/pages/Contact/Contact.map.ts')

/** The window of the map, in degrees, and its width in the units of the drawing. Its height follows from the projection. */
const BOUNDS = { west: 21.5, east: 63.5, south: 11.5, north: 35.5 }
const WIDTH = 1000
/** Outlines are cut this far outside the window, so that no cut edge shows inside it. */
const MARGIN = 1.5
/** Points closer than this to the line between their neighbours are dropped, in units of the drawing. */
const TOLERANCE = .45
const COUNTRIES = { egypt: 'EGY', 'saudi-arabia': 'SAU', oman: 'OMN' }

const mercator = latitude => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360))
const top = mercator(BOUNDS.north)
const scale = WIDTH / ((BOUNDS.east - BOUNDS.west) * Math.PI / 180)
const HEIGHT = Math.round((top - mercator(BOUNDS.south)) * scale)
const project = ([longitude, latitude]) => [(longitude - BOUNDS.west) * Math.PI / 180 * scale, (top - mercator(latitude)) * scale]

const read = name => JSON.parse(fs.readFileSync(path.join(source, name), 'utf8'))
const polygons = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates

/** Cuts a closed ring to the window (Sutherland-Hodgman, one edge of the window at a time). */
function clip(ring) {
  const edges = [
    [point => point[0] >= BOUNDS.west - MARGIN, (a, b) => cross(a, b, 0, BOUNDS.west - MARGIN)],
    [point => point[0] <= BOUNDS.east + MARGIN, (a, b) => cross(a, b, 0, BOUNDS.east + MARGIN)],
    [point => point[1] >= BOUNDS.south - MARGIN, (a, b) => cross(a, b, 1, BOUNDS.south - MARGIN)],
    [point => point[1] <= BOUNDS.north + MARGIN, (a, b) => cross(a, b, 1, BOUNDS.north + MARGIN)],
  ]
  let points = ring.slice(0, -1)
  for (const [inside, meet] of edges) {
    const kept = []
    points.forEach((point, index) => {
      const previous = points[(index + points.length - 1) % points.length]
      if (inside(point)) {
        if (!inside(previous)) kept.push(meet(previous, point))
        kept.push(point)
      } else if (inside(previous)) kept.push(meet(previous, point))
    })
    points = kept
    if (points.length < 3) return []
  }
  return points
}
function cross(a, b, axis, value) {
  const share = (value - a[axis]) / (b[axis] - a[axis])
  return axis === 0 ? [value, a[1] + (b[1] - a[1]) * share] : [a[0] + (b[0] - a[0]) * share, value]
}

/** Douglas-Peucker on an open line. */
function simplify(points) {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [first, last] = stack.pop()
    const [ax, ay] = points[first]
    const [bx, by] = points[last]
    const length = Math.hypot(bx - ax, by - ay)
    let far = -1
    let distance = TOLERANCE
    for (let index = first + 1; index < last; index += 1) {
      const [x, y] = points[index]
      const off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay)
      if (off > distance) { distance = off; far = index }
    }
    if (far > 0) { keep[far] = 1; stack.push([first, far], [far, last]) }
  }
  return points.filter((_, index) => keep[index])
}
/** A closed ring, simplified as two lines between the two points that lie furthest apart. */
function simplifyRing(points) {
  let far = 0
  let distance = 0
  points.forEach(([x, y], index) => {
    const off = Math.hypot(x - points[0][0], y - points[0][1])
    if (off > distance) { distance = off; far = index }
  })
  const first = simplify(points.slice(0, far + 1))
  const second = simplify([...points.slice(far), points[0]])
  return [...first, ...second.slice(1, -1)]
}

const round = value => String(Math.round(value * 10) / 10)
/** The outline of some polygons as one SVG path, with relative steps to keep it short. */
function outline(geometries) {
  let d = ''
  let count = 0
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  for (const geometry of geometries) for (const polygon of polygons(geometry)) for (const ring of polygon) {
    const points = simplifyRing(clip(ring).map(project))
    // Specks smaller than a marker's dot would only be noise.
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    if (points.length < 3 || (Math.max(...xs) - Math.min(...xs) < 3 && Math.max(...ys) - Math.min(...ys) < 3)) continue
    bounds[0] = Math.min(bounds[0], ...xs)
    bounds[1] = Math.min(bounds[1], ...ys)
    bounds[2] = Math.max(bounds[2], ...xs)
    bounds[3] = Math.max(bounds[3], ...ys)
    let [px, py] = points[0].map(value => Math.round(value * 10) / 10)
    d += `M${round(px)} ${round(py)}l`
    const steps = []
    for (const [x, y] of points.slice(1)) {
      const nx = Math.round(x * 10) / 10
      const ny = Math.round(y * 10) / 10
      if (nx === px && ny === py) continue
      steps.push(`${round(nx - px)} ${round(ny - py)}`)
      px = nx
      py = ny
    }
    d += `${steps.join(' ')}z`
    count += points.length
  }
  // The outline's own frame: a square around it with a little air, for drawing the shape by itself.
  const side = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) * 1.08
  const frame = [(bounds[0] + bounds[2] - side) / 2, (bounds[1] + bounds[3] - side) / 2, side, side].map(value => Math.round(value * 10) / 10)
  return { d, count, frame }
}

const land = outline(read('ne_50m_land.geojson').features.map(feature => feature.geometry))
const admin = read('ne_50m_admin_0_countries.geojson').features
const countries = Object.entries(COUNTRIES).map(([id, code]) => {
  const feature = admin.find(({ properties }) => properties.ADM0_A3 === code)
  if (!feature) throw new Error(`No outline for ${code}.`)
  return [id, outline([feature.geometry])]
})

// Lines of longitude and latitude, every five degrees.
let graticule = ''
for (let longitude = Math.ceil(BOUNDS.west / 5) * 5; longitude <= BOUNDS.east; longitude += 5) graticule += `M${round(project([longitude, 0])[0])} 0V${HEIGHT}`
for (let latitude = Math.ceil(BOUNDS.south / 5) * 5; latitude <= BOUNDS.north; latitude += 5) graticule += `M0 ${round(project([0, latitude])[1])}H${WIDTH}`

const key = id => /^[a-z]+$/.test(id) ? id : `'${id}'`
const file = `// Written by scripts/contact-map/build.mjs from Natural Earth (naturalearthdata.com, public domain), 1:50m land and country outlines.
// Do not edit by hand: change the script and run it again.

/** The Contact page's map: the window it shows, in degrees, and the size of its drawing. */
export const regionMap = {
  bounds: ${JSON.stringify(BOUNDS).replaceAll('"', '').replaceAll(':', ': ').replaceAll(',', ', ').replace('{', '{ ').replace('}', ' }')},
  width: ${WIDTH},
  height: ${HEIGHT},
  /** Lines of longitude and latitude, every five degrees. */
  graticule: '${graticule}',
  /** The land inside the window, as one silhouette. */
  land: '${land.d}',
  /** The countries EMS has offices in. */
  countries: {
${countries.map(([id, { d }]) => `    ${key(id)}: '${d}',`).join('\n')}
  },
  /** A square frame around each of those countries, as [x, y, width, height]: the viewBox that shows the country by itself. */
  frames: {
${countries.map(([id, { frame }]) => `    ${key(id)}: [${frame.join(', ')}],`).join('\n')}
  },
} as const

export type RegionMapCountry = keyof typeof regionMap.countries

const mercator = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360))

/** Where a place lies on the drawing (Mercator), from its longitude and latitude in degrees. */
export function projectToRegionMap([longitude, latitude]: readonly [number, number]): { x: number; y: number } {
  const { west, east, south, north } = regionMap.bounds
  return {
    x: (longitude - west) / (east - west) * regionMap.width,
    y: (mercator(north) - mercator(latitude)) / (mercator(north) - mercator(south)) * regionMap.height,
  }
}
`
fs.writeFileSync(output, file)
console.log(`Wrote ${path.relative(process.cwd(), output)}: ${WIDTH} x ${HEIGHT}, land ${land.count} points, ${countries.map(([id, { count }]) => `${id} ${count}`).join(', ')}, ${(file.length / 1024).toFixed(1)} KB`)
