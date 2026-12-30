import {
  HiOutlineShieldCheck,
  HiOutlineUserGroup,
  HiOutlineWrenchScrewdriver
} from 'react-icons/hi2'
import { categories } from '../../data/products'

export const PRODUCTS_PER_PAGE = 12

/** The category that shows the whole catalogue. */
export const ALL_PRODUCTS = categories[0]

export const storePerks = ['30-Day Warranty on Foreign Used Items', 'Nationwide Shipping', 'Secure Payment']

export const storeHero = {
  title: ['Industrial Automation.', 'Delivered.'],
  text: 'Precision-engineered hardware for intelligent infrastructure and industrial control.',
  primaryAction: 'Explore Products',
  secondaryAction: 'Request a Quotation',
  partnerLabel: 'Technology Partner',
} as const

/** How a piece of hardware comes onto the hero's stage: rising from the floor, sliding along the rail into its neighbour, or fading up at the back. */
export type HeroEntrance = 'rise' | 'dock' | 'fade'

export interface HeroHardware {
  /** The catalogue product the photograph is of; choosing it on the stage opens that product. */
  productId: string
  /** Where it stands, as shares of the stage: its left edge, its foot above the floor, and its height. Its width follows from its photograph. */
  left: number
  bottom: number
  height: number
  /** The photograph's own width over its height, so it is never stretched. */
  aspect: number
  /** How near the camera it stands: the nearer, the further it moves as the pointer does. Pieces mounted together share one depth. */
  depth: number
  entrance: HeroEntrance
  /** Its turn in the entrance. */
  order: number
  /** Where it is in its slow rise and fall when it starts, in seconds: pieces mounted together share one, and so move as one. */
  drift: number
  /** A photograph taken square-on with its own white ground, trimmed to the panel's edge instead of cut out. */
  framed?: boolean
}

/**
 * The hero's hardware, back to front: every piece a catalogue product in its own catalogue photograph. The S7-1200 G2 controller and its
 * two signal modules stand as they mount on a rail, each module against its neighbour's side; the plug-in boards stand in front of them,
 * a clear step apart, and the operator panel behind.
 */
export const heroHardware: HeroHardware[] = [
  { productId: '6av2123-2mb03-0ax0', left: 0, bottom: 40, height: 55, aspect: 1000 / 825, depth: .3, entrance: 'fade', order: 0, drift: 2.6, framed: true },
  { productId: '6es7214-1ah50-0xb0', left: 33, bottom: 8, height: 66, aspect: 739 / 1000, depth: .7, entrance: 'rise', order: 1, drift: 0 },
  { productId: '6es7222-5bh50-0xb0', left: 59.2, bottom: 7.3, height: 66, aspect: 438 / 1000, depth: .7, entrance: 'dock', order: 2, drift: 0 },
  { productId: '6es7231-4hf50-0xb0', left: 69.6, bottom: 6.6, height: 66, aspect: 438 / 1000, depth: .7, entrance: 'dock', order: 3, drift: 0 },
  { productId: '6es7241-1ca50-0xb0', left: 3.5, bottom: 5, height: 31, aspect: 411 / 1000, depth: 1.25, entrance: 'rise', order: 4, drift: 4.4 },
  { productId: '6es7231-4hd50-0xb0', left: 17.5, bottom: 2.5, height: 27, aspect: 359 / 862, depth: 1.25, entrance: 'rise', order: 5, drift: 1.3 },
]

export const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
] as const

export type SortOrder = typeof sortOptions[number]['value']

export const storeBenefits = [
  {
    icon: HiOutlineShieldCheck,
    title: 'Quality Products',
    description: 'Genuine industrial hardware from trusted manufacturers, selected for dependable performance.',
  },
  {
    icon: HiOutlineWrenchScrewdriver,
    title: 'Expert Support',
    description: 'Practical product selection and integration guidance from experienced EMS engineers.',
  },
  {
    icon: HiOutlineUserGroup,
    title: 'Trusted Since 2016',
    description: 'Proven engineering experience supporting connected facilities across Egypt and GCC markets.',
  },
]
