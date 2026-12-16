import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Clock, Color, CurvePath,
  CylinderGeometry, DirectionalLight, EdgesGeometry, Float32BufferAttribute, Fog, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, LineBasicMaterial, LineCurve3, LineSegments, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshStandardMaterial, Object3D, PerspectiveCamera, Plane, PlaneGeometry, PMREMGenerator, PointLight, Points, PointsMaterial,
  RingGeometry, Scene, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
  type Material, type MeshBasicMaterialParameters, type MeshStandardMaterialParameters,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/**
 * The digital twin: an office tower on its site at night, built procedurally, changed by one number, the story's progress (0 at the first
 * chapter, one more for each chapter after it). The opening shows the tower as a drawing of light; the real building then materialises
 * floor by floor (glass, lit offices, mullions, rooftop plant, the street around it). Each later chapter adds a layer over it: one floor
 * opened to its rooms, the pipe network under the site, sensors, the AI scan, a heat map laid over the floors, the forecast, the city.
 * Between two chapters the model holds at each end and changes in the middle, so every chapter has a resting view, and scrolling back
 * plays the story backwards.
 */

export interface TwinSceneOptions {
  /** Fewer trees, cars, sensors and buildings and a lower pixel ratio, for phones. */
  lite: boolean
  /** No idle motion (pulses, flow, the AI scan): the model only moves when the story or the visitor moves it. */
  still: boolean
  /** Called after every rendered frame with the eased progress, for the page to place its text and labels. */
  onFrame?: (progress: number) => void
  /** A story of its own: one camera stop and one set of layers per chapter. Without it the model tells the Digital Twin page's story. */
  story?: TwinStoryPath
}

/** One camera stop: distance, turn and height above the horizon (degrees), and the height the camera looks at. */
export interface TwinShot { r: number; az: number; el: number; ty: number }
/** How far each layer of the model is shown, from 0 (hidden) to 1. */
export interface TwinLayers { edges: number; fill: number; overlay: number; network: number; cut: number; scada: number; iot: number; ai: number; heat: number; predict: number; city: number }
export interface TwinStoryPath {
  shots: readonly TwinShot[]
  states: readonly TwinLayers[]
  /** The chapter at which the heat map moves on to its forecast. */
  forecastAt: number
}
/** Every layer hidden: the starting point for a story's states. */
export const TWIN_LAYERS_OFF: Readonly<TwinLayers> = { edges: 0, fill: 0, overlay: 0, network: 0, cut: 0, scada: 0, iot: 0, ai: 0, heat: 0, predict: 0, city: 0 }
export interface TwinScene {
  setProgress: (progress: number) => void
  /** Turns the model by the given angle, in radians, on top of the story's camera path. */
  turn: (radians: number) => void
  /** Moves the model off the centre of the canvas, as fractions of its size: x > 0 to the right, y > 0 upwards. */
  setFraming: (x: number, y: number) => void
  setActive: (active: boolean) => void
  resize: (width: number, height: number) => void
  /** Where an anchor of the model is on the canvas, in CSS pixels, and whether it faces the camera. */
  project: (anchor: string) => { x: number; y: number; visible: boolean }
  dispose: () => void
}

// ---------- Palette ----------
const NAVY = new Color('#071733')
const LINE = new Color('#7dd3fc')
const DATA = new Color('#38bdf8')
const GLASS = new Color('#1d5fae')
const ICE = new Color('#e0f4ff')
const AMBER = new Color('#f59e0b')
const BLACK = new Color('#000000')
const HEAT = [new Color('#1d4ed8'), new Color('#22d3ee'), new Color('#34d399'), new Color('#f59e0b')]

// ---------- The building ----------
const FLOORS = 14
const FLOOR_H = .62
const PODIUM_H = 1.1
const BASE: [number, number] = [4.4, 3.2]
const SETBACK: [number, number] = [3.4, 2.4]
const SETBACK_FROM = FLOORS - 3
const TOWER_TOP = PODIUM_H + FLOORS * FLOOR_H
const PODIUM: [number, number] = [7.2, 5.6]
const floorY = (i: number) => PODIUM_H + i * FLOOR_H
const floorSize = (i: number) => (i >= SETBACK_FROM ? SETBACK : BASE)
const ANOMALY_FLOOR = 6
/** The floor the BMS chapter opens up; everything above it lifts away by LIFT. */
const CUT = 6
const LIFT = 7.5
/** The height of the floor the model opens to its rooms, for a story's camera to look into. */
export const TWIN_OPEN_FLOOR_Y = floorY(CUT)

// Sample occupancy by floor for the heat map, now and in the forecast.
const OCCUPANCY_NOW = [.55, .62, .7, .78, .85, .82, .88, .8, .74, .4, .36, .33, .3, .42]
const OCCUPANCY_LATER = [.3, .34, .4, .46, .5, .55, .52, .6, .66, .72, .78, .7, .64, .58]

// ---------- The story: one camera stop and one set of layers per chapter ----------
type Shot = TwinShot
type Layers = TwinLayers

const SHOTS: Shot[] = [
  { r: 27, az: 38, el: 15, ty: 5.2 }, // the opening: the tower as a drawing
  { r: 31, az: 40, el: 19, ty: 4.9 }, // the real building and its systems
  { r: 14.5, az: 32, el: 44, ty: floorY(CUT) + .3 }, // BMS: down into the opened floor
  { r: 26, az: 12, el: 15, ty: .6 }, // SCADA, over the site to show the network under it
  { r: 19, az: -72, el: 12, ty: 7 }, // IoT, along the facade up to the roof gateway
  { r: 17, az: -112, el: 6, ty: 4.6 }, // AI
  { r: 21, az: -152, el: 12, ty: 5.4 }, // real-time monitoring
  { r: 23, az: -192, el: 19, ty: 5 }, // predictive analytics
  { r: 44, az: -220, el: 29, ty: 3.2 }, // EMS: the twin among the city
]

const off: Layers = { ...TWIN_LAYERS_OFF }
const STATES: Layers[] = [
  { ...off, edges: 1 },
  { ...off, edges: .06, fill: 1, network: 1 },
  { ...off, edges: .04, fill: 1, cut: 1 },
  { ...off, edges: .18, fill: 1, network: .3, scada: 1 },
  { ...off, edges: .12, fill: 1, overlay: .22, iot: 1 },
  { ...off, edges: .12, fill: 1, overlay: .3, ai: 1 },
  { ...off, edges: .1, fill: 1, overlay: .6, network: .5, heat: 1 },
  { ...off, edges: .1, fill: 1, overlay: .6, network: .5, heat: 1, predict: 1 },
  { ...off, edges: .45, fill: 1, overlay: .12, network: 1, city: 1 },
]
export const TWIN_CHAPTER_COUNT = STATES.length
const DEFAULT_STORY: TwinStoryPath = { shots: SHOTS, states: STATES, forecastAt: 7 }

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A small seeded random generator, so the twin is laid out the same way on every visit. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The edges of a box as pairs of points; without its top, only the base and the four corner posts. */
function boxEdges(out: number[], cx: number, y0: number, cz: number, w: number, h: number, d: number, top = true) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y0 + h
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  for (let k = 0; k < 4; k++) {
    const [ax, az] = corners[k]
    const [bx, bz] = corners[(k + 1) % 4]
    out.push(ax, y0, az, bx, y0, bz, ax, y0, az, ax, y1, az)
    if (top) out.push(ax, y1, az, bx, y1, bz)
  }
}

/** Points along the four faces of a w by d block, every `step` units, for mullions. */
function perimeter(w: number, d: number, step: number) {
  const points: [number, number, boolean][] = []
  const faces: [number, number, number, number, boolean][] = [[-w / 2, -d / 2, w / 2, -d / 2, true], [w / 2, -d / 2, w / 2, d / 2, false], [w / 2, d / 2, -w / 2, d / 2, true], [-w / 2, d / 2, -w / 2, -d / 2, false]]
  for (const [ax, az, bx, bz, alongX] of faces) {
    const count = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 0; k < count; k++) {
      const t = k / count
      points.push([ax + (bx - ax) * t, az + (bz - az) * t, alongX])
    }
  }
  return points
}

function lineMesh(positions: number[], color: Color, opacity: number) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return new LineSegments(geometry, new LineBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false }))
}

function glowMaterial(color: Color, opacity = 0) {
  return new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false })
}

/** Facades of the neighbouring buildings: a dark grid of windows, some lit warm, some cool. */
function windowTexture(random: () => number) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null
  context.fillStyle = '#0b1522'
  context.fillRect(0, 0, 128, 256)
  for (let row = 0; row < 32; row++) {
    for (let column = 0; column < 8; column++) {
      const lit = random() < .34
      context.globalAlpha = lit ? .45 + random() * .55 : 1
      context.fillStyle = lit ? (random() < .72 ? '#ffd59a' : '#bfe2ff') : '#14243a'
      context.fillRect(column * 16 + 3, row * 8 + 2, 10, 5)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A soft round pool of light, for the ground under street lamps. */
function poolTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) return null
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255, 214, 150, .55)')
  gradient.addColorStop(1, 'rgba(255, 214, 150, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

/**
 * One floor of the tower opened up: an apartment in the 4.4 by 3.2 footprint, with walls cut at two thirds of the storey so the rooms
 * read from above. Returns the group (its origin on the floor plate) and the points the page's labels point at, in the group's space.
 */
function buildApartment(box: BoxGeometry) {
  const group = new Group()
  const lambert = (hex: string) => new MeshLambertMaterial({ color: hex })
  const m = {
    floor: lambert('#c7ae88'), wall: lambert('#2a3442'), cap: lambert('#56657a'), rail: new MeshBasicMaterial({ color: '#7fb6dc', transparent: true, opacity: .45 }),
    sofa: lambert('#ddd5c9'), wood: lambert('#7a4a24'), dark: lambert('#20252d'), top: lambert('#e6e8eb'), bed: lambert('#f1ede6'),
    throw: lambert('#a2521e'), rug: lambert('#8c8273'), plant: lambert('#3f7f50'), curtain: lambert('#d9ccb4'), unit: lambert('#eef2f6'),
    lamp: new MeshBasicMaterial({ color: '#ffe2a8' }),
  }
  const block = (material: Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new Mesh(box, material)
    mesh.position.set(x, y + h / 2, z)
    mesh.scale.set(w, h, d)
    group.add(mesh)
  }
  const WALL_H = .42, T = .07
  const wall = (x: number, z: number, w: number, d: number) => {
    block(m.wall, x, 0, z, w, WALL_H, d)
    block(m.cap, x, WALL_H, z, w + .01, .02, d + .01)
  }
  block(m.floor, 0, 0, 0, 4.3, .02, 3.1)
  wall(0, -1.55 + T / 2, 4.3, T)
  wall(2.15 - T / 2, 0, T, 3.1)
  wall(-2.15 + T / 2, -.425, T, 2.25)
  wall(-2.15 + T / 2, 1.375, T, .35)
  wall(1.3, 1.55 - T / 2, 1.7, T)
  block(m.rail, -.85, 0, 1.55 - T / 2, 2.6, .14, .03)
  wall(.45, -1.15, T, .8)
  wall(.45, .1, T, .9)
  wall(.45, 1.25, T, .6)
  wall(1.3, 0, 1.7, T)
  block(m.dark, -1.35, 0, -1.37, 1.4, .26, .3)
  block(m.top, -1.35, .26, -1.37, 1.42, .02, .32)
  block(m.dark, -1.25, 0, -.78, .9, .24, .28)
  block(m.top, -1.25, .24, -.78, .94, .02, .32)
  for (const x of [-1.55, -1.25, -.95]) block(m.wood, x, 0, -.52, .1, .16, .1)
  block(m.wood, -.15, .16, -.15, .45, .03, .78)
  block(m.dark, -.15, 0, -.15, .08, .16, .5)
  for (const z of [-.42, -.15, .12]) for (const x of [-.45, .15]) block(m.dark, x, 0, z, .13, .17, .13)
  block(m.rug, -1.3, .02, .75, 1.3, .01, .95)
  block(m.sofa, -1.3, .02, 1.22, 1.15, .13, .36)
  block(m.sofa, -1.3, .15, 1.36, 1.15, .14, .08)
  block(m.sofa, -1.95, .02, .85, .36, .13, .5)
  block(m.dark, -1.3, .07, .72, .48, .04, .32)
  block(m.dark, -2.08, 0, .2, .06, .2, .8)
  block(m.dark, -2.1, .2, .2, .02, .2, .7)
  block(m.wood, 1.45, 0, -1.48, .82, .3, .05)
  block(m.bed, 1.45, 0, -.98, .76, .15, .95)
  block(m.throw, 1.45, .15, -.68, .78, .02, .34)
  for (const x of [1.3, 1.6]) block(m.bed, x, .15, -1.34, .22, .05, .12)
  for (const x of [.92, 1.98]) block(m.wood, x, 0, -1.4, .14, .14, .14)
  block(m.curtain, 2.09, 0, -.75, .035, .4, .75)
  block(m.unit, 1.45, .3, -1.49, .42, .08, .05)
  block(m.wood, 1.75, .18, 1.28, .72, .03, .32)
  block(m.dark, 1.75, 0, 1.28, .05, .18, .25)
  block(m.dark, 1.75, 0, .98, .16, .17, .16)
  block(m.wood, 2.06, 0, .45, .1, .38, .6)
  const leaves = new IcosahedronGeometry(.11, 0)
  for (const [x, z] of [[-2.0, 1.42], [.32, 1.4], [-2.0, -1.0], [2.0, -.18]] as [number, number][]) {
    block(m.dark, x, 0, z, .1, .08, .1)
    const foliage = new Mesh(leaves, m.plant)
    foliage.position.set(x, .17, z)
    group.add(foliage)
  }
  const lamp = new IcosahedronGeometry(.04, 1)
  for (const [x, z] of [[-.15, -.35], [-.15, .05], [-1.3, .72]] as [number, number][]) {
    const bulb = new Mesh(lamp, m.lamp)
    bulb.position.set(x, .4, z)
    group.add(bulb)
  }
  const points = {
    roomSecurity: new Vector3(-2.08, .42, -.9),
    roomLighting: new Vector3(-.15, .42, -.15),
    roomCurtains: new Vector3(2.09, .4, -.75),
    roomClimate: new Vector3(1.45, .4, -1.49),
    roomAccess: new Vector3(-2.15, .3, .95),
  }
  return { group, points }
}

export function createTwinScene(canvas: HTMLCanvasElement, options: TwinSceneOptions): TwinScene {
  const { lite, still, onFrame } = options
  const { shots, states, forecastAt } = options.story ?? DEFAULT_STORY
  const pixelRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 1.75)
  const renderer = new WebGLRenderer({ canvas, antialias: pixelRatio < 2, powerPreference: 'high-performance', alpha: true })
  renderer.setPixelRatio(pixelRatio)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.localClippingEnabled = true
  // A transparent canvas, so the page's own background shows behind the model.
  renderer.setClearColor(NAVY, 0)

  const scene = new Scene()
  scene.fog = new Fog(NAVY, 32, 84)
  // A neutral studio environment, dimmed, gives the glass and metal something to reflect.
  const pmrem = new PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), .04).texture
  scene.environment = environment
  scene.environmentIntensity = .32
  const camera = new PerspectiveCamera(32, 1, .1, 200)
  const site = new Group()
  scene.add(site)

  // Night light: a cool sky and moon; the offices, lamps and screens carry their own light.
  scene.add(new HemisphereLight('#9ab8ff', '#0a1220', 1.1))
  const moon = new DirectionalLight('#b8d0ff', 1.6)
  moon.position.set(-9, 16, 7)
  scene.add(moon)
  const roomLight = new PointLight('#ffcf8a', 0, 7, 1.2)
  roomLight.position.set(-.4, floorY(CUT) + 1, .2)
  scene.add(roomLight)

  // Everything real appears from the ground up as the story's fill rises, so its materials share one clipping plane.
  const fillPlane = new Plane(new Vector3(0, -1, 0), 0)
  const std = (params: MeshStandardMaterialParameters) => new MeshStandardMaterial({ ...params, clippingPlanes: [fillPlane] })
  const lit = (params: MeshBasicMaterialParameters) => new MeshBasicMaterial({ ...params, clippingPlanes: [fillPlane] })
  const box = new BoxGeometry(1, 1, 1)
  const placer = new Object3D()
  const place = (mesh: InstancedMesh, index: number, x: number, y: number, z: number, w: number, h: number, d: number, rotation = 0) => {
    placer.position.set(x, y, z)
    placer.rotation.set(0, rotation, 0)
    placer.scale.set(w, h, d)
    placer.updateMatrix()
    mesh.setMatrixAt(index, placer.matrix)
  }
  const random = seeded(2016)

  // ---------- The blueprint the story opens on: a platform, its rim and a survey grid ----------
  const platformMaterial = new MeshBasicMaterial({ color: '#0a2142', transparent: true, opacity: 1 })
  const platform = new Mesh(new CylinderGeometry(7.4, 7.4, .14, 96), platformMaterial)
  platform.position.y = -.08
  site.add(platform)
  const rimMaterial = glowMaterial(LINE, .55)
  const rim = new Mesh(new RingGeometry(7.32, 7.46, 128), rimMaterial)
  rim.rotation.x = -Math.PI / 2
  rim.position.y = .006
  site.add(rim)
  const gridPositions: number[] = []
  for (let k = -24; k <= 24; k++) {
    const v = k * 1.2
    gridPositions.push(-28.8, -.1, v, 28.8, -.1, v, v, -.1, -28.8, v, -.1, 28.8)
  }
  const grid = lineMesh(gridPositions, LINE, .08)
  site.add(grid)

  // ---------- The site at night: ground, plaza, roads, trees, street lamps and their pools of light, parked cars, the security gate ----------
  const groundMaterial = std({ color: '#0a1522', roughness: .95, metalness: 0, transparent: true })
  const ground = new Mesh(new PlaneGeometry(80, 80), groundMaterial)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -.02
  site.add(ground)
  const plazaMaterial = std({ color: '#1a2633', roughness: .85, transparent: true })
  const plaza = new Mesh(box, plazaMaterial)
  plaza.scale.set(13.5, .04, 10.5)
  plaza.position.set(0, 0, .6)
  site.add(plaza)
  const roadMaterial = std({ color: '#0c141d', roughness: .9, transparent: true })
  const roads = [new Mesh(box, roadMaterial), new Mesh(box, roadMaterial)]
  roads[0].scale.set(80, .02, 2.6)
  roads[0].position.set(0, .005, 7.4)
  roads[1].scale.set(2.6, .02, 80)
  roads[1].position.set(-8.6, .006, 0)
  site.add(...roads)
  const dashMaterial = lit({ color: '#9aa7b4' })
  const DASHES = 30
  const dashes = new InstancedMesh(box, dashMaterial, DASHES * 2)
  for (let k = 0; k < DASHES; k++) {
    place(dashes, k, -30 + k * 2, .02, 7.4, .9, .01, .06)
    place(dashes, DASHES + k, -8.6, .021, -30 + k * 2, .06, .01, .9)
  }
  site.add(dashes)

  const TREES = lite ? 12 : 22
  const trunks = new InstancedMesh(new CylinderGeometry(.045, .06, .5, 6), std({ color: '#2a2018', roughness: 1 }), TREES)
  const crowns = new InstancedMesh(new IcosahedronGeometry(.42, 1), std({ color: '#1e4030', roughness: .95, flatShading: true }), TREES)
  for (let k = 0; k < TREES; k++) {
    const side = k % 4
    const t = (Math.floor(k / 4) + .5) / Math.ceil(TREES / 4)
    const x = side === 0 ? -6.2 + t * 12.4 : side === 1 ? 6.4 : side === 2 ? -6.2 + t * 12.4 : -6.4
    const z = side === 0 ? 5.6 : side === 1 ? -4.4 + t * 9.6 : side === 2 ? -4.4 : -4.4 + t * 9.6
    const s = .8 + random() * .45
    place(trunks, k, x, .25, z, 1, s, 1)
    place(crowns, k, x, .5 + .4 * s, z, s, s * 1.15, s)
  }
  site.add(trunks, crowns)

  const LAMPS = lite ? 6 : 10
  const poles = new InstancedMesh(new CylinderGeometry(.025, .035, 1.4, 6), std({ color: '#1b232d', metalness: .6, roughness: .4 }), LAMPS)
  const bulbs = new InstancedMesh(new IcosahedronGeometry(.07, 1), lit({ color: '#ffe2a8' }), LAMPS)
  const poolMap = poolTexture()
  const pools = new InstancedMesh(new PlaneGeometry(1, 1), lit({ map: poolMap ?? undefined, transparent: true, blending: AdditiveBlending, depthWrite: false }), LAMPS)
  for (let k = 0; k < LAMPS; k++) {
    const onRoad = k < LAMPS / 2
    const t = ((k % (LAMPS / 2)) + .5) / (LAMPS / 2)
    const x = onRoad ? -13 + t * 26 : -7.2
    const z = onRoad ? 6 : -12 + t * 24
    place(poles, k, x, .7, z, 1, 1, 1)
    place(bulbs, k, x, 1.42, z, 1, 1, 1)
    placer.position.set(x, .03, z)
    placer.rotation.set(-Math.PI / 2, 0, 0)
    placer.scale.set(2.8, 2.8, 1)
    placer.updateMatrix()
    pools.setMatrixAt(k, placer.matrix)
  }
  site.add(poles, bulbs, pools)

  const CARS = lite ? 4 : 8
  const carMaterial = std({ color: '#ffffff', metalness: .5, roughness: .35 })
  const cars = new InstancedMesh(box, carMaterial, CARS)
  const cabins = new InstancedMesh(box, std({ color: '#0d1620', metalness: .3, roughness: .2 }), CARS)
  const carColours = ['#c9ced6', '#1f2a37', '#8a1c1c', '#e7e9ec', '#2c4a6e', '#3a3f45']
  for (let k = 0; k < CARS; k++) {
    const x = -12 + k * 3.1 + random() * .6
    place(cars, k, x, .14, 8.2, .9, .2, .42)
    place(cabins, k, x - .05, .3, 8.2, .5, .14, .38)
    cars.setColorAt(k, new Color(carColours[k % carColours.length]))
  }
  site.add(cars, cabins)

  const gate = new Group()
  gate.position.set(5.6, 0, 6.15)
  const booth = new Mesh(box, std({ color: '#283341', roughness: .7 }))
  booth.scale.set(.6, .55, .5)
  booth.position.y = .28
  const boothWindow = new Mesh(box, lit({ color: '#ffd79e' }))
  boothWindow.scale.set(.5, .18, .52)
  boothWindow.position.y = .36
  const barrier = new Mesh(box, lit({ color: '#e8eef4' }))
  barrier.scale.set(1.8, .05, .05)
  barrier.position.set(-1.25, .42, 0)
  gate.add(booth, boothWindow, barrier)
  site.add(gate)

  // ---------- The tower, in two parts: up to the floor the BMS chapter opens, and above it (which lifts away) ----------
  // Each floor: dark slab edge, reflective glass, lit office interior (floor, ceiling lights, desks, chairs, screens), dark mullions.
  const lower = new Group()
  const upper = new Group()
  const cutFloor = new Group()
  site.add(lower, upper)
  lower.add(cutFloor)
  const materials = {
    glass: std({ color: '#a9c8e6', metalness: 0, roughness: .06, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: 1.4 }),
    slab: std({ color: '#26303c', roughness: .65, metalness: .1 }),
    mullion: std({ color: '#18212b', metalness: .7, roughness: .35 }),
    interior: lit({ color: '#ffffff' }),
    ceiling: lit({ color: '#ffffff' }),
    desk: lit({ color: '#a8977f' }),
    chair: lit({ color: '#262a31' }),
    screen: lit({ color: '#7cc8ff' }),
    core: lit({ color: '#2b241f' }),
  }
  const DESKS: [number, number][] = [[-1.5, -.95], [-.9, -.95], [.9, -.95], [1.5, -.95], [-1.5, .95], [-.9, .95], [.9, .95], [1.5, .95], [-1.55, 0], [1.55, 0]]
  const LIGHTS: [number, number][] = [[-1.3, -.7], [1.3, -.7], [-1.3, .7], [1.3, .7], [0, -1.05], [0, 1.05]]
  const floorBrightness = Array.from({ length: FLOORS }, () => (random() < .18 ? .35 : .7 + random() * .3))
  const overlays: { mesh: InstancedMesh; floors: number[] }[] = []

  /** Builds the given floors into a group, with one draw call per kind of part. */
  const buildFloors = (group: Group, floors: number[]) => {
    const n = floors.length
    const glass = new InstancedMesh(box, materials.glass, n)
    const slabs = new InstancedMesh(box, materials.slab, n)
    const interiors = new InstancedMesh(box, materials.interior, n)
    const cores = new InstancedMesh(box, materials.core, n)
    const ceilings = new InstancedMesh(box, materials.ceiling, n * LIGHTS.length)
    const desks = new InstancedMesh(box, materials.desk, n * DESKS.length)
    const chairs = new InstancedMesh(box, materials.chair, n * DESKS.length)
    const screens = new InstancedMesh(box, materials.screen, n * DESKS.length)
    const fins = floors.flatMap(f => perimeter(...floorSize(f), .55).map(point => ({ f, point })))
    const mullions = new InstancedMesh(box, materials.mullion, fins.length)
    const overlay = new InstancedMesh(box, glowMaterial(new Color('#ffffff')), n)
    floors.forEach((f, k) => {
      const [w, d] = floorSize(f)
      const y = floorY(f)
      const scale = w / BASE[0]
      place(slabs, k, 0, y, 0, w + .12, .1, d + .12)
      place(glass, k, 0, y + FLOOR_H / 2, 0, w - .02, FLOOR_H * .92, d - .02)
      place(interiors, k, 0, y + .06, 0, w - .16, .02, d - .16)
      place(cores, k, 0, y + FLOOR_H / 2, 0, 1.1 * scale, FLOOR_H * .9, .8 * scale)
      place(overlay, k, 0, y + FLOOR_H / 2, 0, w + .02, FLOOR_H * .94, d + .02)
      const glow = floorBrightness[f]
      interiors.setColorAt(k, new Color('#7a6650').multiplyScalar(.6 + glow * .7))
      LIGHTS.forEach(([x, z], j) => {
        place(ceilings, k * LIGHTS.length + j, x * scale, y + FLOOR_H * .86, z * scale, .7 * scale, .015, .1)
        ceilings.setColorAt(k * LIGHTS.length + j, new Color('#fff1d8').multiplyScalar(glow))
      })
      DESKS.forEach(([x, z], j) => {
        const index = k * DESKS.length + j
        const facing = z > 0 ? 1 : -1
        place(desks, index, x * scale, y + .2, z * scale, .46 * scale, .03, .26)
        place(chairs, index, x * scale, y + .12, (z - facing * .26) * scale, .13, .16, .13)
        place(screens, index, x * scale, y + .3, (z + facing * .09) * scale, .2 * scale, .12, .015)
      })
    })
    fins.forEach(({ f, point: [x, z, alongX] }, k) => {
      place(mullions, k, x, floorY(f) + FLOOR_H / 2, z, alongX ? .045 : .07, FLOOR_H, alongX ? .07 : .045)
    })
    for (let k = 0; k < n; k++) overlay.setColorAt(k, GLASS)
    group.add(slabs, interiors, cores, ceilings, desks, chairs, screens, mullions, glass, overlay)
    overlays.push({ mesh: overlay, floors })
  }
  const range = (from: number, to: number) => Array.from({ length: to - from }, (_, k) => from + k)
  buildFloors(lower, range(0, CUT))
  buildFloors(cutFloor, [CUT])
  buildFloors(upper, range(CUT + 1, FLOORS))
  // The plate under the opened floor stays when its offices give way to the apartment.
  const cutSlab = new Mesh(box, materials.slab)
  cutSlab.scale.set(BASE[0] + .12, .1, BASE[1] + .12)
  cutSlab.position.y = floorY(CUT)
  lower.add(cutSlab)

  // The podium: a double-height lobby, lit, under a terrace.
  const lobbyFloor = new Mesh(box, lit({ color: '#9c8466' }))
  lobbyFloor.scale.set(PODIUM[0] - .3, .03, PODIUM[1] - .3)
  lobbyFloor.position.y = .05
  const lobbyGlass = new Mesh(box, materials.glass)
  lobbyGlass.scale.set(PODIUM[0] - .02, PODIUM_H * .92, PODIUM[1] - .02)
  lobbyGlass.position.y = PODIUM_H * .48
  const lobbyLights = new InstancedMesh(box, materials.ceiling, 8)
  for (let k = 0; k < 8; k++) {
    place(lobbyLights, k, -2.7 + (k % 4) * 1.8, PODIUM_H * .9, k < 4 ? -1.3 : 1.3, 1.1, .015, .12)
    lobbyLights.setColorAt(k, new Color('#fff1d8'))
  }
  const terrace = new Mesh(box, materials.slab)
  terrace.scale.set(PODIUM[0] + .12, .12, PODIUM[1] + .12)
  terrace.position.y = PODIUM_H
  const podiumFins = perimeter(PODIUM[0], PODIUM[1], .9)
  const podiumMullions = new InstancedMesh(box, materials.mullion, podiumFins.length)
  podiumFins.forEach(([x, z, alongX], k) => place(podiumMullions, k, x, PODIUM_H / 2, z, alongX ? .05 : .08, PODIUM_H, alongX ? .08 : .05))
  const canopy = new Mesh(box, materials.slab)
  canopy.scale.set(1.9, .06, 1)
  canopy.position.set(0, .72, PODIUM[1] / 2 + .45)
  const canopyLight = new Mesh(box, lit({ color: '#ffe7bf' }))
  canopyLight.scale.set(1.7, .01, .85)
  canopyLight.position.set(0, .685, PODIUM[1] / 2 + .45)
  lower.add(lobbyFloor, lobbyLights, terrace, podiumMullions, canopy, canopyLight, lobbyGlass)

  // The roof: parapet, plant, solar panels, masts and an aviation light.
  const roofMetal = std({ color: '#55606d', metalness: .5, roughness: .45 })
  const roof = new Mesh(box, materials.slab)
  roof.scale.set(SETBACK[0] + .14, .12, SETBACK[1] + .14)
  roof.position.y = TOWER_TOP
  upper.add(roof)
  const roofUnits: [number, number, number, number, number][] = [[.8, .2, 1.1, .5, .8], [-.6, -.3, .8, .4, .7], [.2, -.75, .6, .35, .5]]
  for (const [x, z, w, h, d] of roofUnits) {
    const unit = new Mesh(box, roofMetal)
    unit.scale.set(w, h, d)
    unit.position.set(x, TOWER_TOP + .06 + h / 2, z)
    upper.add(unit)
  }
  const fan = new Mesh(new CylinderGeometry(.18, .18, .03, 20), std({ color: '#1a2027', metalness: .4, roughness: .5 }))
  fan.position.set(.8, TOWER_TOP + .58, .2)
  upper.add(fan)
  const panelMaterial = std({ color: '#142b4c', metalness: .6, roughness: .25 })
  for (let k = 0; k < 4; k++) {
    const panel = new Mesh(box, panelMaterial)
    panel.scale.set(.42, .02, .3)
    panel.position.set(-1.25 + k * .48, TOWER_TOP + .2, .85)
    panel.rotation.x = -.35
    upper.add(panel)
  }
  const mast = new Mesh(new CylinderGeometry(.02, .03, 1.9, 6), roofMetal)
  mast.position.set(-.9, TOWER_TOP + .95, -.4)
  const aviation = new Mesh(new IcosahedronGeometry(.05, 1), lit({ color: '#ff3b3b' }))
  aviation.position.set(-.9, TOWER_TOP + 1.92, -.4)
  const gatewayBox = new Mesh(box, roofMetal)
  gatewayBox.scale.set(.22, .22, .22)
  gatewayBox.position.set(-.9, TOWER_TOP + 1, -.4)
  upper.add(mast, aviation, gatewayBox)

  // ---------- The drawing of light the story opens on, in the same two parts ----------
  const lowerDrawing: number[] = []
  const upperDrawing: number[] = []
  for (let i = 0; i < FLOORS; i++) {
    const [w, d] = floorSize(i)
    boxEdges(i <= CUT ? lowerDrawing : upperDrawing, 0, floorY(i), 0, w, FLOOR_H, d, i !== CUT)
  }
  boxEdges(lowerDrawing, 0, 0, 0, PODIUM[0], PODIUM_H, PODIUM[1])
  boxEdges(lowerDrawing, 0, 0, PODIUM[1] / 2 + .45, 1.8, .7, .9)
  for (const [x, z, w, h, d] of roofUnits) boxEdges(upperDrawing, x, TOWER_TOP + .05, z, w, h, d)
  upperDrawing.push(-.9, TOWER_TOP, -.4, -.9, TOWER_TOP + 1.9, -.4)
  const lowerEdges = lineMesh(lowerDrawing, LINE, 1)
  const upperEdges = lineMesh(upperDrawing, LINE, 1)
  lower.add(lowerEdges)
  upper.add(upperEdges)
  // Mullions for the drawing only, so the opening reads as a facade.
  const drawnMullions: number[] = []
  for (const [x, z] of perimeter(BASE[0], BASE[1], .55)) drawnMullions.push(x, floorY(0), z, x, floorY(SETBACK_FROM), z)
  for (const [x, z] of perimeter(SETBACK[0], SETBACK[1], .55)) drawnMullions.push(x, floorY(SETBACK_FROM), z, x, TOWER_TOP, z)
  const drawnMullionLines = lineMesh(drawnMullions, LINE, 1)
  site.add(drawnMullionLines)

  // The scan ring that rises as the real building materialises.
  const scanMaterial = glowMaterial(ICE)
  const scan = new Mesh(new TorusGeometry(3.3, .03, 6, 120), scanMaterial)
  scan.rotation.x = Math.PI / 2
  site.add(scan)

  // ---------- The data network: glowing conduits from each system to the building's control room, with data moving along them ----------
  const route = (...points: [number, number, number][]) => {
    const path = new CurvePath<Vector3>()
    for (let k = 1; k < points.length; k++) path.add(new LineCurve3(new Vector3(...points[k - 1]), new Vector3(...points[k])))
    return path
  }
  const corner = [BASE[0] / 2 + .08, BASE[1] / 2 + .08] as const
  const routes = [
    route([.8, TOWER_TOP + .3, .6], [1.78, TOWER_TOP + .07, 1.28], [corner[0], TOWER_TOP - .1, corner[1]], [corner[0], PODIUM_H + .1, corner[1]], [corner[0], PODIUM_H + .1, PODIUM[1] / 2 - .2], [0, PODIUM_H + .1, PODIUM[1] / 2 - .2]),
    route([-corner[0], floorY(10) + .3, -corner[1]], [-corner[0], PODIUM_H + .1, -corner[1]], [-corner[0], PODIUM_H + .1, PODIUM[1] / 2 - .2], [0, PODIUM_H + .1, PODIUM[1] / 2 - .2]),
    route([0, .08, PODIUM[1] / 2 + .2], [3.4, .08, PODIUM[1] / 2 + .2], [3.4, .08, 6.15], [5.1, .08, 6.15]),
    route([-PODIUM[0] / 2 - .05, .2, -1.2], [-PODIUM[0] / 2 - .05, .2, 1.6], [-PODIUM[0] / 2 + .4, .2, PODIUM[1] / 2 + .05], [-.6, .2, PODIUM[1] / 2 + .05]),
  ]
  const networkMaterial = glowMaterial(DATA)
  const network = new Group()
  for (const path of routes) network.add(new Mesh(new TubeGeometry(path, 64, .028, 6, false), networkMaterial))
  site.add(network)
  const PACKETS = 8
  const packetGeometry = new BufferGeometry()
  packetGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(routes.length * PACKETS * 3), 3))
  const packetMaterial = new PointsMaterial({ color: ICE, size: .2, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  network.add(new Points(packetGeometry, packetMaterial))

  // ---------- BMS: the opened floor's apartment, whose walls rise out of the plate as the floors above lift ----------
  const apartment = buildApartment(box)
  apartment.group.position.y = floorY(CUT) + .055
  apartment.group.visible = false
  lower.add(apartment.group)

  // ---------- SCADA: a storage tank, a pump station and the pipe network under the site, with water moving through it ----------
  const scada = new Group()
  site.add(scada)
  const tankAt = new Vector3(-5.2, 0, -2.8)
  const pumpsAt = new Vector3(5.1, -1.3, 3.1)
  const curves = [
    new CatmullRomCurve3([new Vector3(-5.2, -.35, -2.8), new Vector3(-3.6, -.95, -2.1), new Vector3(-1.3, -.95, -.6), new Vector3(0, -.5, 0)]),
    new CatmullRomCurve3([new Vector3(0, -.9, .2), new Vector3(1.8, -1.2, 1.4), new Vector3(3.7, -1.3, 2.5), pumpsAt.clone()]),
    new CatmullRomCurve3([pumpsAt.clone(), new Vector3(6.8, -1.4, 3.9), new Vector3(10, -1.4, 5.4)]),
    new CatmullRomCurve3([new Vector3(.4, -.7, -.3), new Vector3(2.6, -.95, -2.3), new Vector3(4.8, -1.05, -3.7)]),
  ]
  const pipeMaterial = glowMaterial(new Color('#2b7fd6'))
  for (const curve of curves) scada.add(new Mesh(new TubeGeometry(curve, 48, .075, 8, false), pipeMaterial))
  const tankMaterial = glowMaterial(LINE)
  const tank = new Mesh(new CylinderGeometry(.75, .75, 1.7, 40, 1, true), tankMaterial)
  tank.position.set(tankAt.x, .85, tankAt.z)
  scada.add(tank)
  const tankLineMaterial = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  const tankEdges = new LineSegments(new EdgesGeometry(new CylinderGeometry(.75, .75, 1.7, 40), 30), tankLineMaterial)
  tankEdges.position.copy(tank.position)
  scada.add(tankEdges)
  const pumpMaterial = glowMaterial(ICE)
  const pumpGeometry = new CylinderGeometry(.22, .22, .5, 16)
  for (let k = 0; k < 3; k++) {
    const pump = new Mesh(pumpGeometry, pumpMaterial)
    pump.position.set(pumpsAt.x + (k - 1) * .6, pumpsAt.y + .25, pumpsAt.z + .3)
    scada.add(pump)
  }
  const housing: number[] = []
  boxEdges(housing, pumpsAt.x, pumpsAt.y - .05, pumpsAt.z + .3, 2.2, .75, 1)
  const housingLines = lineMesh(housing, LINE, 0)
  scada.add(housingLines)
  const FLOW = lite ? 9 : 14
  const flowGeometry = new BufferGeometry()
  flowGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(curves.length * FLOW * 3), 3))
  const flowMaterial = new PointsMaterial({ color: ICE, size: .22, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  scada.add(new Points(flowGeometry, flowMaterial))

  // ---------- IoT: sensors on the facades, each reporting to the gateway on the roof mast ----------
  const SENSORS = lite ? 56 : 96
  const gateway = new Vector3(-.9, TOWER_TOP + 1, -.4)
  const sensorPositions: Vector3[] = []
  for (let k = 0; k < SENSORS; k++) {
    const floor = Math.floor(random() * FLOORS)
    const [w, d] = floorSize(floor)
    const face = Math.floor(random() * 4)
    const along = random() - .5
    const y = floorY(floor) + FLOOR_H * (.3 + random() * .4)
    const x = face === 0 ? along * w : face === 1 ? w / 2 + .06 : face === 2 ? along * w : -w / 2 - .06
    const z = face === 0 ? -d / 2 - .06 : face === 1 ? along * d : face === 2 ? d / 2 + .06 : along * d
    sensorPositions.push(new Vector3(x, y, z))
  }
  const sensorMaterial = glowMaterial(new Color('#67e8f9'))
  const sensors = new InstancedMesh(new BoxGeometry(.1, .1, .1), sensorMaterial, SENSORS)
  site.add(sensors)
  const links: number[] = []
  for (const p of sensorPositions) links.push(p.x, p.y, p.z, gateway.x, gateway.y, gateway.z)
  const linkLines = lineMesh(links, new Color('#67e8f9'), 0)
  site.add(linkLines)
  const sensorPhase = sensorPositions.map(() => random() * Math.PI * 2)

  // ---------- AI: two scanning rings ----------
  const ringMaterial = glowMaterial(new Color('#a5f3fc'))
  const ringGeometry = new TorusGeometry(3.35, .025, 6, 120)
  const rings = [0, 1].map(() => {
    const ring = new Mesh(ringGeometry, ringMaterial)
    ring.rotation.x = Math.PI / 2
    site.add(ring)
    return ring
  })

  // ---------- The neighbourhood: dark buildings with lit windows; in the closing chapter they are drawn in light, connected to the twin ----------
  const BLOCKS = lite ? 12 : 22
  const facade = windowTexture(random)
  const facadeMaterial = lit({ map: facade ?? undefined, color: '#a9b8c8' })
  const roofTop = std({ color: '#121c28', roughness: .8 })
  const blocks = new InstancedMesh(box, [facadeMaterial, facadeMaterial, roofTop, roofTop, facadeMaterial, facadeMaterial], BLOCKS)
  const cityEdges: number[] = []
  const blockData: { x: number; z: number; w: number; h: number; d: number; hidden: boolean }[] = []
  for (let k = 0; k < BLOCKS; k++) {
    const angle = (k / BLOCKS) * Math.PI * 2 + random() * .2
    const radius = 12 + random() * 11
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius
    const w = 1.8 + random() * 2.4, d = 1.8 + random() * 2.4, h = 2 + random() * 7
    place(blocks, k, x, h / 2, z, w, h, d)
    boxEdges(cityEdges, x, 0, z, w, h, d)
    blockData.push({ x, z, w, h, d, hidden: false })
  }
  const cityLines = lineMesh(cityEdges, LINE, 0)
  site.add(blocks, cityLines)

  // ---------- Anchors for the page's labels, in world space ----------
  const anchors: Record<string, Vector3> = {
    sysHvac: new Vector3(.8, TOWER_TOP + .6, .2),
    sysLighting: new Vector3(1.0, floorY(9) + FLOOR_H * .6, BASE[1] / 2),
    sysEnergy: new Vector3(corner[0], floorY(4), corner[1]),
    sysSecurity: new Vector3(gate.position.x, .6, gate.position.z),
    sysMonitoring: new Vector3(-1.2, .5, PODIUM[1] / 2),
    upperFloor: new Vector3(SETBACK[0] / 2, floorY(12) + FLOOR_H / 2, 0),
    midFloor: new Vector3(BASE[0] / 2, floorY(7) + FLOOR_H / 2, 0),
    anomalyFloor: new Vector3(BASE[0] / 2, floorY(ANOMALY_FLOOR) + FLOOR_H / 2, 0),
    entrance: new Vector3(0, .75, PODIUM[1] / 2 + .9),
    pumpStation: pumpsAt.clone().add(new Vector3(0, .3, .3)),
    tank: new Vector3(tankAt.x, 1.7, tankAt.z),
    gateway: gateway.clone(),
  }
  for (const [name, point] of Object.entries(apartment.points)) anchors[name] = point.clone().add(apartment.group.position)

  // ---------- State ----------
  let width = 1
  let height = 1
  let frameX = 0
  let frameY = 0
  let target = 0
  let progress = 0
  let turnTarget = 0
  let turn = 0
  let time = 0
  let active = true
  let dirty = true
  let frame = 0
  const clock = new Clock()
  const color = new Color()
  const heatColor = new Color()
  const matrix = new Matrix4()
  const projected = new Vector3()
  const layers: Layers = { ...off }

  const heatRamp = (value: number, out: Color) => {
    const scaled = MathUtils.clamp(value, 0, 1) * (HEAT.length - 1)
    const k = Math.min(HEAT.length - 2, Math.floor(scaled))
    return out.copy(HEAT[k]).lerp(HEAT[k + 1], scaled - k)
  }

  const applyFraming = () => {
    camera.aspect = width / height
    // A view offset shifts the projection, so the model moves off centre without the camera turning away from it.
    camera.setViewOffset(width, height, -frameX * width, frameY * height, width, height)
    camera.updateProjectionMatrix()
  }

  const update = () => {
    const last = states.length - 1
    const p = MathUtils.clamp(progress, 0, last)
    const i = Math.min(Math.floor(p), last - 1)
    const e = smooth(.18, .82, p - i)
    const a = states[i], b = states[i + 1]
    for (const key of Object.keys(layers) as (keyof Layers)[]) layers[key] = a[key] + (b[key] - a[key]) * e
    const sa = shots[i], sb = shots[i + 1]
    const sway = still ? 0 : Math.sin(time * .22) * 1.2
    const r = MathUtils.lerp(sa.r, sb.r, e) * (width < height ? 1.32 : 1)
    const az = MathUtils.degToRad(MathUtils.lerp(sa.az, sb.az, e) + sway) + turn
    const el = MathUtils.degToRad(MathUtils.lerp(sa.el, sb.el, e))
    const ty = MathUtils.lerp(sa.ty, sb.ty, e)
    camera.position.set(Math.sin(az) * Math.cos(el) * r, ty + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r)
    camera.lookAt(0, ty, 0)

    // Neighbouring buildings standing between the camera and the tower step out of the way, except in the wide closing view,
    // where the ones in front frame it.
    const reach = r * Math.cos(el)
    let moved = false
    for (const [k, block] of blockData.entries()) {
      const along = block.x * Math.sin(az) + block.z * Math.cos(az)
      const across = Math.abs(block.x * Math.cos(az) - block.z * Math.sin(az))
      const hide = reach < 36 && along > 1 && along < reach + 6 && across < Math.max(block.w, block.d) * .75 + 4.2
      if (hide === block.hidden) continue
      block.hidden = hide
      place(blocks, k, block.x, block.h / 2, block.z, hide ? 0 : block.w, hide ? 0 : block.h, hide ? 0 : block.d)
      moved = true
    }
    if (moved) blocks.instanceMatrix.needsUpdate = true

    const { edges, fill, overlay, network: networkLevel, cut, scada: scadaLevel, iot, ai, heat, predict, city } = layers
    // The drawing gives way to the real building, which rises out of the ground behind the scan ring.
    const drawing = .15 + .85 * edges
    ;(lowerEdges.material as LineBasicMaterial).opacity = drawing
    ;(upperEdges.material as LineBasicMaterial).opacity = drawing * (1 - .6 * cut)
    ;(drawnMullionLines.material as LineBasicMaterial).opacity = Math.max(0, edges - .1) * .9
    const revealY = fill > .999 ? 1000 : MathUtils.lerp(-.3, TOWER_TOP + 2.2, fill)
    fillPlane.constant = revealY
    scan.position.y = revealY
    scanMaterial.opacity = fill > .01 && fill < .99 ? .9 : 0
    platformMaterial.opacity = Math.min(1, edges * 1.4)
    rimMaterial.opacity = .55 * Math.min(1, edges * 1.4 + city)
    ;(grid.material as LineBasicMaterial).opacity = .03 + .06 * edges + .05 * scadaLevel
    // SCADA looks through the ground.
    groundMaterial.opacity = 1 - .85 * scadaLevel
    plazaMaterial.opacity = 1 - .8 * scadaLevel
    roadMaterial.opacity = 1 - .8 * scadaLevel
    // BMS opens one floor.
    upper.position.y = LIFT * smooth(0, 1, cut)
    cutFloor.visible = cut < .02
    apartment.group.visible = cut > .01
    apartment.group.scale.y = Math.max(.001, smooth(.25, 1, cut))
    roomLight.intensity = 9 * cut

    // The data layer over the floors: the twin's blue, the heat map for monitoring and the forecast, amber where AI flags a drift.
    const forecast = smooth(forecastAt - .45, forecastAt + .45, p)
    const pulse = .6 + .4 * Math.sin(time * 4.2)
    for (const { mesh, floors } of overlays) {
      ;(mesh.material as MeshBasicMaterial).opacity = overlay
      mesh.visible = overlay > .01
      floors.forEach((f, k) => {
        color.copy(GLASS)
        if (heat > 0) color.lerp(heatRamp(MathUtils.lerp(OCCUPANCY_NOW[f], OCCUPANCY_LATER[f], forecast * predict), heatColor), heat)
        if (ai > 0) color.lerp(f === ANOMALY_FLOOR ? AMBER : BLACK, f === ANOMALY_FLOOR ? ai * pulse : ai * .6)
        if (city > 0) color.lerp(LINE, city * .5)
        mesh.setColorAt(k, color)
      })
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    // The data network.
    network.visible = networkLevel > .01
    networkMaterial.opacity = .85 * networkLevel
    packetMaterial.opacity = networkLevel
    if (network.visible) {
      const points = packetGeometry.getAttribute('position')
      routes.forEach((path, c) => {
        for (let k = 0; k < PACKETS; k++) {
          path.getPointAt(((still ? 0 : time * .07) + k / PACKETS) % 1, projected)
          points.setXYZ(c * PACKETS + k, projected.x, projected.y, projected.z)
        }
      })
      points.needsUpdate = true
    }

    // SCADA.
    scada.visible = scadaLevel > .01
    if (scada.visible) {
      pipeMaterial.opacity = .8 * scadaLevel
      tankMaterial.opacity = .18 * scadaLevel
      tankLineMaterial.opacity = .9 * scadaLevel
      pumpMaterial.opacity = .6 * scadaLevel
      ;(housingLines.material as LineBasicMaterial).opacity = .9 * scadaLevel
      flowMaterial.opacity = scadaLevel
      const points = flowGeometry.getAttribute('position')
      curves.forEach((curve, c) => {
        for (let k = 0; k < FLOW; k++) {
          curve.getPointAt(((still ? 0 : time * .08) + k / FLOW) % 1, projected)
          points.setXYZ(c * FLOW + k, projected.x, projected.y, projected.z)
        }
      })
      points.needsUpdate = true
    }

    // IoT.
    sensors.visible = iot > .01
    sensorMaterial.opacity = iot
    ;(linkLines.material as LineBasicMaterial).opacity = .16 * iot
    if (sensors.visible) {
      sensorPositions.forEach((position, k) => {
        const s = (.6 + .55 * Math.max(0, Math.sin(time * 2.4 + sensorPhase[k]))) * iot
        matrix.makeScale(s, s, s).setPosition(position)
        sensors.setMatrixAt(k, matrix)
      })
      sensors.instanceMatrix.needsUpdate = true
    }

    // AI.
    ringMaterial.opacity = .85 * ai
    rings.forEach((ring, k) => {
      ring.visible = ai > .01
      const travel = still ? .35 + k * .3 : .5 + .5 * Math.sin(time * .85 + k * Math.PI)
      ring.position.y = PODIUM_H + travel * (TOWER_TOP - PODIUM_H)
    })

    // The city, drawn in light for the closing chapter.
    ;(cityLines.material as LineBasicMaterial).opacity = .4 * city
  }

  const render = () => {
    update()
    renderer.render(scene, camera)
    onFrame?.(progress)
    dirty = false
  }

  const tick = () => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(clock.getDelta(), .05)
    if (!active) return
    const settling = Math.abs(target - progress) > .0005 || Math.abs(turnTarget - turn) > .0005
    progress += (target - progress) * (1 - Math.exp(-dt * 5.5))
    turn += (turnTarget - turn) * (1 - Math.exp(-dt * 7))
    if (!still) time += dt
    if (still && !settling && !dirty) return
    render()
  }
  frame = requestAnimationFrame(tick)

  return {
    // With reduced motion the model goes straight to its new state instead of easing there.
    setProgress: value => { target = value; if (still) progress = value; dirty = true },
    turn: radians => { turnTarget += radians; if (still) turn = turnTarget; dirty = true },
    setFraming: (x, y) => { frameX = x; frameY = y; applyFraming(); dirty = true },
    setActive: value => { active = value; clock.getDelta(); dirty = true },
    resize: (w, h) => {
      width = Math.max(1, w)
      height = Math.max(1, h)
      renderer.setSize(width, height, false)
      applyFraming()
      dirty = true
      if (still) render()
    },
    project: name => {
      const anchor = anchors[name]
      if (!anchor) return { x: 0, y: 0, visible: false }
      projected.copy(anchor).project(camera)
      return { x: (projected.x + 1) / 2 * width, y: (1 - projected.y) / 2 * height, visible: projected.z < 1 }
    },
    dispose: () => {
      cancelAnimationFrame(frame)
      scene.traverse(object => {
        const mesh = object as Mesh
        mesh.geometry?.dispose()
        const material = mesh.material as Material | Material[] | undefined
        if (Array.isArray(material)) material.forEach(item => item.dispose())
        else material?.dispose()
      })
      facade?.dispose()
      poolMap?.dispose()
      environment.dispose()
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
