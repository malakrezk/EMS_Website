import type { ServiceHeroImage } from '../types/content.types'

/** A still of the Home page's tower film, at its three widths (1280, 1920 and 2560 px, all 16:9), as the picture behind a service page's opening. */
export const filmStill = ([sd, hd, qhd]: readonly [sd: string, hd: string, qhd: string], alt: string, focus: string): ServiceHeroImage => ({
  src: hd, srcSet: `${sd} 1280w, ${hd} 1920w, ${qhd} 2560w`, width: 1920, height: 1080, alt, focus,
})
