import {
  ACESFilmicToneMapping, Box3, BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry, MathUtils, Mesh,
  MeshStandardMaterial, OrthographicCamera, PCFSoftShadowMap, PlaneGeometry, PointLight, Scene, ShadowMaterial, SRGBColorSpace, Vector3,
  WebGLRenderer, type BufferGeometry, type Material, type MeshStandardMaterialParameters, type Object3D,
} from 'three'

/**
 * A smart apartment as a cut-away 3D model on a floating floor plate: living room, kitchen, dining, bedroom, bathroom, entrance and balcony,
 * lit warm inside, on the page's navy. When it first comes into view it assembles: the plate rises and turns into place, the walls grow up,
 * the furniture drops in and the lights come on. After that it floats gently and leans toward the pointer. The page labels a few points on it;
 * after every frame the scene reports where those points are on the canvas.
 */

/** Points on the model the page labels, in metres: x to the right of the plan, y up from the floor, z towards the front. */
export const apartmentAnchors = {
  security: [-5.5, 2.48, 2.2],
  curtains: [-4.1, 2.3, -4.2],
  lighting: [0, 1.9, -2.25],
  climate: [3.85, 2.3, -4.08],
  access: [6.04, 1.12, 4.15],
} as const satisfies Record<string, readonly [number, number, number]>

export type ApartmentAnchor = keyof typeof apartmentAnchors

export interface ApartmentSceneOptions {
  /** Reduced motion: the finished model, still, with no assembly, float or lean. */
  still: boolean
  /** Phones: a lower pixel ratio and a smaller shadow map. */
  lite: boolean
  /** Called after every rendered frame with each anchor's position on the canvas, in CSS pixels. */
  onFrame: (points: Record<ApartmentAnchor, { x: number; y: number }>) => void
  /** Called once the model has assembled (at once when still). */
  onReady: () => void
}

export interface ApartmentScene {
  /** Starts the assembly. */
  play: () => void
  /** Renders only while the canvas is on screen. */
  setActive: (active: boolean) => void
  /** The pointer over the model, from -1 to 1 on each axis (y > 0 upwards). */
  setPointer: (x: number, y: number) => void
  resize: (width: number, height: number) => void
  dispose: () => void
}

// ---------- Palette: dark outer shell and floor plate, warm light interiors, the site's cyan for the smart devices ----------
const P = {
  slab: '#131c29', slabTop: '#202b3b', wallOut: '#27313f', wallCap: '#3b4655', wallIn: '#ebe5da',
  wood: '#b98d64', woodMid: '#9c7350', woodDark: '#6a4831', tile: '#dcd6cc', bathTile: '#e7e3dd', deck: '#5f4a39',
  rug: '#8e8478', rugWarm: '#a3907e', fabric: '#d9d2c6', accent: '#8d5434', cushion: '#c9a27a', white: '#f4f1eb', stone: '#e8e3da',
  black: '#1e2228', counter: '#2b3039', steel: '#d6dbe0', metal: '#9aa4ae', leaf: '#4f7d3b', leafDark: '#3b6230', pot: '#3a3e44',
  curtain: '#d3c9ba', water: '#9fd2ec', glass: '#a9d9ff', cyan: '#38bdf8', warm: '#ffcf8a', screen: '#2563a8',
}

// ---------- Plan: a 12 × 9 m apartment centred on the origin ----------
const X0 = -6
const X1 = 6
const Z0 = -4.5
const Z1 = 4.5
/** Outer walls and partitions. */
const H = 2.6
const IH = 2.3
/** The walls nearest the camera are cut low, so the rooms behind them show. */
const LOW = .9
const T = .22
const PT = .12
/** Top of the floor finish, where the furniture stands. */
const FLOOR = .04
const BACK = Z0 + T / 2
const LEFT = X0 + T / 2
const FRONT = Z1 - T / 2
const RIGHT = X1 - T / 2

// ---------- Assembly timing, in seconds ----------
const RISE = 1.1
const WALLS_AT = .35
const WALL_STEP = .03
const WALL_TIME = .6
const ITEMS_AT = .9
const ITEM_STEP = .045
const ITEM_TIME = .7
const LIGHTS_AT = 2
const LIGHTS_TIME = .6

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const easeOutCubic = (value: number) => 1 - (1 - value) ** 3
const easeOutBack = (value: number) => 1 + 2.2 * (value - 1) ** 3 + 1.2 * (value - 1) ** 2
const easeInOut = (value: number) => (value < .5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2)

interface Built {
  root: Group
  walls: Mesh[]
  items: Group[]
  lamps: { material: MeshStandardMaterial; intensity: number }[]
  lights: { light: PointLight; intensity: number }[]
}

function buildApartment(lite: boolean): Built {
  const root = new Group()
  const walls: Mesh[] = []
  const items: Group[] = []
  const lamps: Built['lamps'] = []
  const lights: Built['lights'] = []

  const cache = new Map<string, MeshStandardMaterial>()
  const mat = (color: string, params: MeshStandardMaterialParameters = {}) => {
    const key = `${color}|${JSON.stringify(params)}`
    let material = cache.get(key)
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: .82, metalness: 0, ...params })
      cache.set(key, material)
    }
    return material
  }
  // Lamps, screens and LED strips glow once the lights come on.
  const glow = (color: string, intensity: number) => {
    const material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: .4 })
    lamps.push({ material, intensity })
    return material
  }
  const glass = new MeshStandardMaterial({ color: P.glass, transparent: true, opacity: .2, roughness: .08, metalness: .1, depthWrite: false })
  const leafy = mat(P.leaf, { flatShading: true })
  const leafyDark = mat(P.leafDark, { flatShading: true })

  const add = (parent: Object3D, geometry: BufferGeometry, material: Material | Material[], x: number, y: number, z: number, cast = true) => {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  // Boxes and cylinders stand on their y, so walls can grow up from the floor.
  const box = (parent: Object3D, w: number, h: number, d: number, x: number, y: number, z: number, material: Material | Material[], cast = true) => {
    const geometry = new BoxGeometry(w, h, d)
    geometry.translate(0, h / 2, 0)
    return add(parent, geometry, material, x, y, z, cast)
  }
  const cylinder = (parent: Object3D, top: number, bottom: number, h: number, x: number, y: number, z: number, material: Material, segments = 20) => {
    const geometry = new CylinderGeometry(top, bottom, h, segments)
    geometry.translate(0, h / 2, 0)
    return add(parent, geometry, material, x, y, z)
  }
  const blob = (parent: Object3D, radius: number, x: number, y: number, z: number, material: Material) => add(parent, new IcosahedronGeometry(radius, 0), material, x, y, z)

  const item = (x: number, z: number, build: (group: Group) => void, rotation = 0, y = FLOOR) => {
    const group = new Group()
    build(group)
    group.position.set(x, y, z)
    group.rotation.y = rotation
    root.add(group)
    items.push(group)
    return group
  }
  const plant = (size: number) => (group: Group) => {
    cylinder(group, .17 * size, .13 * size, .34 * size, 0, 0, 0, mat(P.pot))
    blob(group, .3 * size, 0, .62 * size, 0, leafy)
    blob(group, .22 * size, .14 * size, .86 * size, .06 * size, leafyDark)
    blob(group, .2 * size, -.13 * size, .8 * size, -.08 * size, leafy)
  }
  const chair = (parent: Object3D, x: number, z: number, rotation: number) => {
    const group = new Group()
    box(group, .42, .05, .42, 0, .43, 0, mat(P.fabric))
    box(group, .42, .46, .05, 0, .48, -.19, mat(P.woodDark))
    for (const [lx, lz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(group, .035, .43, .035, lx, 0, lz, mat(P.woodDark))
    group.position.set(x, 0, z)
    group.rotation.y = rotation
    parent.add(group)
  }

  // Outer walls are dark outside and light on the face towards the rooms; partitions are light all round.
  const outer = mat(P.wallOut)
  const inner = mat(P.wallIn)
  const cap = mat(P.wallCap)
  // Box faces: +x, -x, +y, -y, +z, -z.
  const faces = (innerFace: number): Material[] => {
    const list: Material[] = [outer, outer, cap, outer, outer, outer]
    list[innerFace] = inner
    return list
  }
  const partition: Material[] = [inner, inner, cap, inner, inner, inner]
  const wall = (w: number, h: number, d: number, x: number, z: number, material: Material | Material[], y = 0, cast = true) => {
    const mesh = box(root, w, h, d, x, y, z, material, cast)
    walls.push(mesh)
    return mesh
  }

  // ---------- Floor plate, with a cyan light line round its edge ----------
  const slab = mat(P.slab)
  box(root, 12.5, .5, 9.5, 0, -.5, 0, [slab, slab, mat(P.slabTop), slab, slab, slab])
  const edge = glow(P.cyan, 2.4)
  box(root, 12.54, .035, .02, 0, -.15, 4.76, edge, false)
  box(root, 12.54, .035, .02, 0, -.15, -4.76, edge, false)
  box(root, .02, .035, 9.54, 6.26, -.15, 0, edge, false)
  box(root, .02, .035, 9.54, -6.26, -.15, 0, edge, false)

  // ---------- Floor finishes ----------
  box(root, 12, FLOOR, 9, 0, 0, 0, mat(P.wood), false)
  box(root, 3.1, .046, 3.5, -.05, 0, -2.75, mat(P.tile), false)
  box(root, 2.3, .046, 2.4, 4.68, 0, .72, mat(P.bathTile), false)
  box(root, 7, .046, 2, -2.5, 0, 3.5, mat(P.deck), false)
  box(root, 2.8, .05, 3.2, -3.45, 0, -.8, mat(P.rug), false)
  box(root, 2.5, .05, 1.3, 3.85, 0, -1.5, mat(P.rugWarm), false)
  // A warm light line along the balcony's edge.
  box(root, 6.9, .02, .03, -2.5, .046, 4.36, glow(P.warm, 2.6), false)

  // ---------- Walls ----------
  // Back wall, with a floor-to-ceiling window in the living room.
  wall(.7, H, T, -5.65, BACK, faces(4))
  wall(2.4, .3, T, -4.1, BACK, faces(4), 2.3)
  wall(8.9, H, T, 1.55, BACK, faces(4))
  wall(2.4, 2.26, .04, -4.1, BACK - .02, glass, FLOOR, false)
  // Left wall, which carries the TV.
  wall(T, H, 7, LEFT, -1, faces(0))
  // The near walls, cut low, except at the entrance in the near corner.
  wall(3.4, LOW, T, 2.7, FRONT, faces(5))
  wall(1.6, H, T, 5.2, FRONT, faces(5))
  wall(T, LOW, 6.7, RIGHT, -1.15, faces(1))
  wall(T, H, .7, RIGHT, 2.55, faces(1))
  wall(T, .4, 1, RIGHT, 3.4, faces(1), 2.2)
  wall(T, H, .6, RIGHT, 4.2, faces(1))
  const door = wall(.05, 2.16, .96, X1 - .04, 3.4, mat(P.woodDark), FLOOR)
  box(door, .03, .03, .2, .04, .98, -.32, mat(P.metal, { metalness: .7, roughness: .3 }))
  // Partitions: bedroom from kitchen and bathroom, bathroom from dining and the entrance.
  wall(PT, IH, 2.78, 1.5, -2.89, partition)
  wall(3.28, IH, PT, 4.14, -.5, partition)
  wall(PT, IH, 2.5, 3.5, .75, partition)
  wall(1.38, IH, PT, 5.09, 2, partition)
  // Balcony: glass railing with a steel handrail, and sliding glass doors from the living room.
  const rail = mat(P.metal, { metalness: .6, roughness: .35 })
  wall(7, 1, .04, -2.5, 4.46, glass, FLOOR, false)
  wall(7.04, .05, .07, -2.5, 4.46, rail, 1.04)
  wall(.04, 1, 2, -5.96, 3.5, glass, FLOOR, false)
  wall(.07, .05, 2.04, -5.96, 3.5, rail, 1.04)
  wall(7, 2.3, .03, -2.5, 2.5, glass, FLOOR, false)
  for (const x of [-5.9, -4.2, -2.5, -.8, .95]) wall(.05, 2.3, .06, x, 2.5, mat(P.black), FLOOR)
  wall(7, .05, .06, -2.5, 2.5, mat(P.black), 2.34)

  // ---------- Living room ----------
  // An L-shaped sofa facing the TV.
  item(-2.3, -.85, group => {
    const fabric = mat(P.fabric)
    box(group, .95, .42, 2.9, 0, 0, 0, fabric)
    box(group, .26, .8, 2.9, .35, 0, 0, fabric)
    box(group, .95, .58, .2, 0, 0, -1.45, fabric)
    box(group, 1.9, .42, .95, -.48, 0, 1, fabric)
    box(group, .14, .36, .5, .16, .42, -.75, mat(P.accent))
    box(group, .14, .36, .5, .16, .42, -.15, mat(P.cushion))
    box(group, .14, .36, .5, .16, .42, .45, mat(P.accent))
  })
  item(-3.6, -1.2, group => {
    cylinder(group, .3, .36, .32, 0, 0, 0, mat(P.woodDark))
    cylinder(group, .55, .55, .05, 0, .32, 0, mat(P.stone))
    box(group, .3, .06, .22, -.15, .37, .1, mat(P.accent))
    blob(group, .09, .2, .45, -.1, leafy)
  })
  item(-5.55, -.85, group => {
    box(group, .45, .42, 2.4, 0, 0, 0, mat(P.woodDark))
    box(group, .06, .82, 1.5, -.18, .95, 0, mat(P.black))
    box(group, .012, .74, 1.42, -.144, .99, 0, glow(P.screen, 1.6))
  })
  item(-5.35, 1.85, group => {
    cylinder(group, .18, .2, .03, 0, 0, 0, mat(P.black))
    cylinder(group, .015, .015, 1.45, 0, 0, 0, mat(P.black))
    cylinder(group, .17, .24, .3, 0, 1.38, 0, glow(P.warm, 1.8))
  })
  item(-5.35, -3.85, plant(1.35))
  item(-5.4, .75, plant(.9))
  // Curtains drawn back either side of the window, under a rod.
  item(-4.1, -4.16, group => {
    const curtain = mat(P.curtain)
    box(group, 2.6, .035, .035, 0, 2.22, 0, mat(P.black))
    for (let fold = 0; fold < 4; fold += 1) {
      box(group, .16, 2.14, .06, -1.12 + fold * .13, .04, (fold % 2) * .05, curtain)
      box(group, .16, 2.14, .06, 1.12 - fold * .13, .04, (fold % 2) * .05, curtain)
    }
  })
  // A security camera high on the left wall, watching the balcony doors.
  item(-5.76, 2.2, group => {
    box(group, .08, .14, .14, 0, -.07, 0, mat(P.white))
    const body = box(group, .3, .13, .13, .18, -.07, 0, mat(P.white))
    body.rotation.z = -.35
    blob(group, .03, .34, -.17, .07, glow(P.cyan, 3))
  }, 0, 2.3)

  // ---------- Kitchen ----------
  item(.35, -4, group => {
    box(group, 2.3, .86, .62, 0, 0, 0, mat(P.counter))
    box(group, 2.34, .05, .66, 0, .86, 0, mat(P.stone))
    box(group, .55, .012, .38, .5, .91, 0, mat(P.black))
    box(group, .5, .012, .34, -.5, .91, 0, mat(P.metal, { metalness: .6, roughness: .3 }))
    box(group, 2.3, .66, .34, 0, 1.55, -.14, mat(P.woodMid))
    box(group, 2.2, .02, .04, 0, 1.52, .04, glow(P.warm, 2.2))
  })
  item(-1.2, -4, group => box(group, .78, 2.1, .66, 0, 0, 0, mat(P.steel, { metalness: .35, roughness: .4 })))
  item(0, -2.25, group => {
    box(group, 2, .86, .85, 0, 0, 0, mat(P.woodMid))
    box(group, 2.1, .06, .95, 0, .86, 0, mat(P.stone))
    for (const x of [-.6, 0, .6]) {
      cylinder(group, .025, .025, .62, x, 0, .78, mat(P.metal))
      cylinder(group, .17, .17, .06, x, .62, .78, mat(P.black))
    }
  })
  // Pendant lights over the island.
  item(0, -2.25, group => {
    for (const x of [-.6, 0, .6]) {
      cylinder(group, .006, .006, .6, x, 2.02, 0, mat(P.black), 6)
      cylinder(group, .09, .17, .2, x, 1.82, 0, glow(P.warm, 3.2))
    }
  }, 0, 0)

  // ---------- Dining ----------
  item(1.3, 1.15, group => {
    box(group, 1.9, .06, 1, 0, .7, 0, mat(P.stone))
    box(group, .1, .7, .7, -.7, 0, 0, mat(P.black))
    box(group, .1, .7, .7, .7, 0, 0, mat(P.black))
    blob(group, .12, 0, .86, 0, leafy)
    for (const x of [-.6, 0, .6]) {
      chair(group, x, -.72, 0)
      chair(group, x, .72, Math.PI)
    }
  })
  item(1.3, 1.15, group => {
    cylinder(group, .006, .006, .5, 0, 2.05, 0, mat(P.black), 6)
    cylinder(group, .42, .42, .05, 0, 2, 0, glow(P.warm, 2.4), 32)
  }, 0, 0)

  // ---------- Bedroom ----------
  item(3.85, -3.15, group => {
    box(group, 1.9, .32, 2.15, 0, 0, 0, mat(P.woodDark))
    box(group, 1.8, .22, 2, 0, .32, .02, mat(P.white))
    box(group, 1.84, .07, 1.25, 0, .52, .45, mat(P.accent))
    box(group, .62, .12, .36, -.45, .54, -.72, mat(P.white))
    box(group, .62, .12, .36, .45, .54, -.72, mat(P.white))
    box(group, 2.1, 1.05, .1, 0, 0, -1.12, mat(P.woodMid))
    for (const x of [-1.3, 1.3]) {
      box(group, .45, .48, .4, x, 0, -.8, mat(P.woodDark))
      blob(group, .1, x, .62, -.8, glow(P.warm, 2.4))
    }
  })
  // The air conditioner above the bed.
  item(3.85, -4.18, group => {
    box(group, 1.05, .3, .2, 0, 0, 0, mat(P.white))
    box(group, .92, .015, .012, 0, .07, .105, glow(P.cyan, 2.6))
  }, 0, 2.02)
  item(1.9, -2.55, group => {
    box(group, .6, 2.05, 1.5, 0, 0, 0, mat(P.woodMid))
    box(group, .02, .5, .03, .31, .95, -.06, mat(P.metal))
    box(group, .02, .5, .03, .31, .95, .06, mat(P.metal))
  })
  item(5.45, -1.1, plant(.85))

  // ---------- Bathroom ----------
  item(4.85, -.02, group => {
    box(group, 1.6, .55, .75, 0, 0, 0, mat(P.white))
    box(group, 1.44, .02, .6, 0, .54, 0, mat(P.water, { roughness: .1 }))
  })
  item(3.85, 1.05, group => {
    box(group, .5, .78, .95, 0, 0, 0, mat(P.woodMid))
    box(group, .52, .05, .97, 0, .78, 0, mat(P.stone))
    box(group, .3, .06, .4, 0, .83, 0, mat(P.white))
    box(group, .02, .7, .8, -.27, 1.2, 0, glow('#cfe8ff', .8))
  })
  item(5.35, 1.15, group => {
    box(group, .38, .4, .55, 0, 0, 0, mat(P.white))
    box(group, .36, .45, .16, 0, .2, .22, mat(P.white))
  })

  // ---------- Entrance: the smart lock beside the door, outside ----------
  item(X1 + .02, 4.15, group => {
    box(group, .03, .28, .15, 0, 0, 0, mat(P.black))
    box(group, .012, .2, .1, .016, .04, 0, glow(P.cyan, 2.8))
  }, 0, .98)
  item(4.15, 3.85, plant(.8))

  // ---------- Balcony ----------
  item(-4.6, 3.55, group => {
    box(group, .75, .36, .75, 0, 0, 0, mat(P.fabric))
    box(group, .75, .4, .16, 0, .36, -.3, mat(P.fabric))
    box(group, .3, .3, .3, .05, .2, 0, mat(P.cushion))
  }, .35)
  item(-3.2, 3.55, group => {
    box(group, .75, .36, .75, 0, 0, 0, mat(P.fabric))
    box(group, .75, .4, .16, 0, .36, -.3, mat(P.fabric))
  }, -.35)
  item(-3.9, 3.75, group => {
    cylinder(group, .04, .04, .45, 0, 0, 0, mat(P.black))
    cylinder(group, .28, .28, .04, 0, .45, 0, mat(P.stone))
  })
  item(-5.5, 4.05, plant(1))
  item(-1.7, 4.1, plant(.8))
  item(.5, 4.05, plant(1.05))

  // ---------- Warm lights in the rooms ----------
  const rooms: [number, number, number][] = lite
    ? [[-3.4, 1.9, -1], [.6, 1.8, -.8], [3.85, 1.9, -2.4]]
    : [[-3.4, 1.9, -1], [0, 1.7, -2.25], [1.3, 1.75, 1.15], [3.85, 1.9, -2.4], [4.7, 1.9, .8]]
  for (const [x, y, z] of rooms) {
    const light = new PointLight(P.warm, 0, 6.5, 2)
    light.position.set(x, y, z)
    root.add(light)
    lights.push({ light, intensity: lite ? 9 : 7 })
  }

  return { root, walls, items, lamps, lights }
}

export function createApartmentScene(canvas: HTMLCanvasElement, options: ApartmentSceneOptions): ApartmentScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.lite ? 1.5 : 2))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  // A near-isometric view from the front right, so the entrance is nearest and the living room furthest.
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 200)
  const azimuth = MathUtils.degToRad(45)
  const elevation = MathUtils.degToRad(48)
  camera.position.set(Math.sin(azimuth) * Math.cos(elevation) * 60, Math.sin(elevation) * 60, Math.cos(azimuth) * Math.cos(elevation) * 60)
  camera.lookAt(0, .5, 0)
  camera.updateMatrixWorld()

  scene.add(new HemisphereLight('#c4dcff', '#3a2a1c', 1.15))
  const sun = new DirectionalLight('#fff1dc', 2.1)
  sun.position.set(-7, 14, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(options.lite ? 1024 : 2048, options.lite ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.0005
  sun.shadow.normalBias = .02
  sun.shadow.radius = 4
  scene.add(sun)
  const fill = new DirectionalLight('#8fc4ff', .55)
  fill.position.set(10, 6, -6)
  scene.add(fill)

  // The model floats over a soft shadow of itself.
  const ground = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: .38 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -1.5
  ground.receiveShadow = true
  scene.add(ground)

  // The stage takes the float and the lean toward the pointer; the model inside it takes the assembly.
  const stage = new Group()
  scene.add(stage)
  const built = buildApartment(options.lite)
  const { root, walls, items, lamps, lights } = built
  stage.add(root)

  // Framed on the finished model, measured before the assembly moves anything.
  root.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(root)
  const itemBase = items.map(group => group.position.y)
  const lastItem = ITEMS_AT + (items.length - 1) * ITEM_STEP + ITEM_TIME
  const END = Math.max(lastItem, LIGHTS_AT + LIGHTS_TIME, WALLS_AT + (walls.length - 1) * WALL_STEP + WALL_TIME)

  let width = 0
  let height = 0
  const fit = () => {
    if (!width || !height) return
    const corner = new Vector3()
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      corner.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
      minX = Math.min(minX, corner.x)
      maxX = Math.max(maxX, corner.x)
      minY = Math.min(minY, corner.y)
      maxY = Math.max(maxY, corner.y)
    }
    // Room round the model for its lean, and above it for the labels.
    const spanX = maxX - minX
    const spanY = maxY - minY
    let left = minX - spanX * .04
    let right = maxX + spanX * .04
    let bottom = minY - spanY * .05
    let top = maxY + spanY * .2
    const aspect = width / height
    if ((right - left) / (top - bottom) > aspect) {
      const grow = ((right - left) / aspect - (top - bottom)) / 2
      top += grow
      bottom -= grow
    } else {
      const grow = ((top - bottom) * aspect - (right - left)) / 2
      left -= grow
      right += grow
    }
    Object.assign(camera, { left, right, top, bottom })
    camera.updateProjectionMatrix()
  }

  // The model at a moment of the assembly: t in seconds from its start.
  const assemble = (t: number) => {
    const rise = easeInOut(clamp01(t / RISE))
    root.position.y = -1.6 * (1 - rise)
    root.rotation.y = .55 * (1 - rise)
    root.scale.setScalar(.86 + .14 * rise)
    walls.forEach((mesh, index) => {
      const grow = easeOutCubic(clamp01((t - WALLS_AT - index * WALL_STEP) / WALL_TIME))
      mesh.visible = grow > 0
      mesh.scale.y = Math.max(grow, .001)
    })
    items.forEach((group, index) => {
      const drop = clamp01((t - ITEMS_AT - index * ITEM_STEP) / ITEM_TIME)
      group.visible = drop > 0
      group.position.y = itemBase[index] + 1.4 * (1 - easeOutCubic(drop))
      group.scale.setScalar(Math.max(easeOutBack(drop), .001))
    })
    const on = easeOutCubic(clamp01((t - LIGHTS_AT) / LIGHTS_TIME))
    for (const { material, intensity } of lamps) material.emissiveIntensity = intensity * on
    for (const { light, intensity } of lights) light.intensity = intensity * on
  }

  const projected = new Vector3()
  const anchors = Object.entries(apartmentAnchors) as [ApartmentAnchor, readonly [number, number, number]][]
  const points = Object.fromEntries(anchors.map(([id]) => [id, { x: 0, y: 0 }])) as Record<ApartmentAnchor, { x: number; y: number }>
  const render = () => {
    renderer.render(scene, camera)
    for (const [id, [x, y, z]] of anchors) {
      projected.set(x, y, z)
      root.localToWorld(projected)
      projected.project(camera)
      points[id].x = (projected.x + 1) / 2 * width
      points[id].y = (1 - projected.y) / 2 * height
    }
    options.onFrame(points)
  }

  let playing = false
  let ready = false
  let time = 0
  let idle = 0
  let active = false
  let frame = 0
  let last = 0
  const pointer = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }

  root.visible = false

  const finish = () => {
    if (ready) return
    ready = true
    options.onReady()
  }

  const tick = (now: number) => {
    frame = 0
    const delta = last ? Math.min((now - last) / 1000, .1) : 0
    last = now
    if (!ready) {
      time += delta
      assemble(time)
      if (time >= END) finish()
    }
    idle += delta
    stage.position.y = Math.sin(idle * Math.PI / 3) * .08
    const ease = 1 - Math.exp(-delta * 3.5)
    lean.x += (pointer.x - lean.x) * ease
    lean.y += (pointer.y - lean.y) * ease
    stage.rotation.y = lean.x * .13
    stage.rotation.x = -lean.y * .05
    render()
    if (active) frame = requestAnimationFrame(tick)
  }

  const run = () => {
    if (options.still || !playing || !active || frame) return
    last = 0
    frame = requestAnimationFrame(tick)
  }

  return {
    play() {
      if (playing) return
      playing = true
      root.visible = true
      if (options.still) {
        assemble(END)
        render()
        finish()
        return
      }
      assemble(0)
      run()
    },
    setActive(value) {
      active = value
      if (active) run()
      else if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    },
    setPointer(x, y) {
      pointer.x = MathUtils.clamp(x, -1, 1)
      pointer.y = MathUtils.clamp(y, -1, 1)
    },
    resize(nextWidth, nextHeight) {
      if (!nextWidth || !nextHeight) return
      width = nextWidth
      height = nextHeight
      renderer.setSize(width, height, false)
      fit()
      if (playing && (options.still || !frame)) render()
    },
    dispose() {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      const materials = new Set<Material>()
      scene.traverse(object => {
        if (object instanceof Mesh) {
          object.geometry.dispose()
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
        }
      })
      for (const material of materials) material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
