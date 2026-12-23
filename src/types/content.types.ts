import type { IconType } from 'react-icons'

export interface Project {
  id: string
  name: string
  location: string
  industry: string
  categories: string[]
  accent: string
  image: string
  videoSrc?: string
  videoId?: string
  poster?: string
  description: string
  challenge: string
  solution: string
  services: string[]
  technologies: string[]
  highlights: string[]
  results: { value: string; label: string }[]
  gallery: number
}

export interface PlatformLayer {
  id: string
  title: string
  label: string
  icon: IconType
  summary: string
  description: string
  capabilities: string[]
}

export interface Service extends PlatformLayer {
  image: string
  short: string
}

/** The words that open a service page, laid out like a service's text in the Home page's tower film. */
export interface ServiceHeroText {
  /** The service's full name, in small blue capitals after a short blue line, above the title. */
  label: string
  /** The title's first line, in white, and its second, in the same type in blue beneath it. */
  title: string
  accent: string
  /** What the service covers: short points, one to a line, each after a check. */
  points: readonly string[]
}

/** The picture behind a service page's opening words. */
export interface ServiceHeroImage {
  src: string
  /** Other widths of the same picture, as a srcset; the browser picks one for the size the picture is drawn at. */
  srcSet?: string
  width: number
  height: number
  alt: string
  /** The picture's subject, as an object-position: it stays in view where the screen's shape crops the picture. */
  focus: string
  /**
   * 'right' draws the picture in the right part of a wide screen, its left edge fading into the navy behind the words: for artwork with
   * its subject in the middle and detail at its edges, which the words would cover. By default it covers the whole hero.
   */
  place?: 'right'
}

export interface ServiceHeroContent extends ServiceHeroText {
  image: ServiceHeroImage
  /** The service's short name, last in the breadcrumb at the top of the opening. */
  crumb: string
}

export interface ShowcaseService {
  id: string
  title: string
  icon: IconType
  image: string
  description: string
  features: string[]
  to?: string
}

/** One key point of a showcase service: a short title and a line of text. */
export interface ShowcasePoint { title: string; text: string }

/** One service in the homepage showcase. Its photo, a landscape `background`, shows whole on its large card and cropped on the narrow strip it waits in. */
export interface ServiceShowcaseItem {
  id: string
  title: string
  /** Optional heading over the service text in place of the title, e.g. the full name when the title is an acronym. */
  heading?: string
  description: string
  /** Optional key points, shown as a numbered list in place of the description. */
  points?: ShowcasePoint[]
  to: string
  ctaLabel?: string
  /** Text alternative for the photo. */
  cardAlt: string
  background: string
  /** Image for the card while it is shown large and wide. Defaults to the background. */
  wide?: string
  /** How that image sits on the large card: 'contain' shows all of it, smaller, e.g. a tall phone screen; by default it fills the card. */
  cardFit?: 'contain'
  /** Optional muted, looping clip that plays on the large card in place of the image; the image still shows on the strip. */
  video?: string
}

/** Video shown in the homepage large player: any project or service clip. */
export interface VideoClip { name: string; location: string; videoSrc?: string; poster?: string }

export interface NavigationItem { to: string; label: string }

export interface Industry {
  id: string; icon: IconType; title: string; image: string; description: string; services: string[]
}
