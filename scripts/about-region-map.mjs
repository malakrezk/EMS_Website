// about-region-map.mjs <countries.geojson> <out.ts>: writes src/pages/About/regionMap.data.ts, the outlines of Egypt, Saudi Arabia and Oman
// and the land around them as SVG paths on one flat map (equirectangular, true to scale at 24°N).
// Source: Natural Earth 1:50m admin 0 countries (public domain), geojson/ne_50m_admin_0_countries.geojson of nvkelso/natural-earth-vector.
import { readFileSync, writeFileSync } from 'node:fs'
const [source, out] = process.argv.slice(2)
const world = JSON.parse(readFileSync(source, 'utf8'))
const W = 1000, lon0 = 19.5, lon1 = 65, lat1 = 36.8, lat0 = 11.4
const kx = W / (lon1 - lon0), ky = kx / Math.cos(24 * Math.PI / 180), H = Math.round((lat1 - lat0) * ky)
const project = ([lon, lat]) => [(lon - lon0) * kx, (lat1 - lat) * ky]
const focus = ['Egypt', 'Saudi Arabia', 'Oman']
// Douglas-Peucker on projected points.
const simplify = (points, tolerance) => {
  if (points.length < 4) return points
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop(); let worst = 0, at = -1
    const [ax, ay] = points[a], [bx, by] = points[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1
    for (let i = a + 1; i < b; i++) { const d = Math.abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / len; if (d > worst) { worst = d; at = i } }
    if (worst > tolerance) { keep[at] = 1; stack.push([a, at], [at, b]) }
  }
  return points.filter((_, i) => keep[i])
}
// Sutherland-Hodgman against the frame, a little wider than the picture.
const pad = 40, frame = [[p => p[0] >= -pad, (a, b) => cut(a, b, 0, -pad)], [p => p[0] <= W + pad, (a, b) => cut(a, b, 0, W + pad)], [p => p[1] >= -pad, (a, b) => cut(a, b, 1, -pad)], [p => p[1] <= H + pad, (a, b) => cut(a, b, 1, H + pad)]]
function cut(a, b, axis, value) { const t = (value - a[axis]) / (b[axis] - a[axis]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
const clip = ring => {
  let points = ring
  for (const [inside, cross] of frame) {
    const next = []
    for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length]; if (inside(a)) { next.push(a); if (!inside(b)) next.push(cross(a, b)) } else if (inside(b)) next.push(cross(a, b)) }
    points = next; if (!points.length) break
  }
  return points
}
const area = ring => Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
const path = (feature, tolerance, minArea) => {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
  return polygons.flatMap(rings => rings.map(ring => clip(ring.slice(0, -1).map(project))).filter(ring => ring.length > 2 && area(ring) >= minArea)
    .map(ring => { let far = 0, most = 0; ring.forEach((p, i) => { const d = Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]); if (d > most) { most = d; far = i } }); const s = [...simplify(ring.slice(0, far + 1), tolerance).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], tolerance).slice(0, -1)]; return s.length > 2 ? 'M' + s.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') + 'Z' : '' })).join('')
}
const name = f => f.properties.ADMIN
const countries = Object.fromEntries(focus.map(country => { const f = world.features.find(x => name(x) === country); if (!f) throw new Error(country); return [country, path(f, .45, 3)] }))
const around = world.features.filter(f => !focus.includes(name(f))).map(f => path(f, .9, 6)).filter(Boolean).join('')
const cities = { 'New Cairo': [31.47, 30.03], Riyadh: [46.72, 24.69], Muscat: [58.39, 23.59], Dubai: [55.27, 25.2] }
const lines = [
  '// Made by a script from Natural Earth (public domain, 1:50m countries): Egypt, Saudi Arabia and Oman and the land around them on one',
  `// flat map, true to scale at 24°N, covering ${lon0}°E to ${lon1}°E and ${lat0}°N to ${lat1}°N. Positions are in the map's own units.`,
  `export const regionMap = {`,
  `  width: ${W},`,
  `  height: ${H},`,
  `  /** The surrounding land, as one shape without borders. */`,
  `  land: '${around}',`,
  `  countries: {`,
  ...focus.map(country => `    '${country}': '${countries[country]}',`),
  `  },`,
  `  cities: {`,
  ...Object.entries(cities).map(([city, at]) => { const [x, y] = project(at); return `    '${city}': { x: ${+x.toFixed(1)}, y: ${+y.toFixed(1)} },` }),
  `  },`,
  `} as const`, '',
]
writeFileSync(out, lines.join('\n'))
console.error('size', lines.join('\n').length, 'height', H, Object.entries(countries).map(([c, d]) => `${c} ${d.length}`).join(', '), 'land', around.length)
