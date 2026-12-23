import { images } from '../../constants/images'

export const gallery = [
  'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=80',
]

/** The "Engineering in context" pictures after the sector's own photo. A sector may show its own; the rest share `gallery`. */
export const sectorGallery: Partial<Record<string, { src: string; alt: string }[]>> = {
  'data-centers': [
    { src: images.dataCenterNetworkSwitch, alt: 'Network switch in a data center rack, patched with red cables' },
    { src: images.dataCenterServerRoom, alt: 'Engineer with a laptop beside lit server racks in a data center' },
  ],
}

export const overviewStats: [string, string][] = [['24/7', 'Operational resilience'], ['99.9%', 'System availability'], ['One', 'Integrated partner'], ['Full', 'Lifecycle support']]
