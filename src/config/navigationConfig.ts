import type { NavigationItem } from '../types/content.types'
export const navigation: NavigationItem[] = [
  { to: '/', label: 'Home' },
  { to: '/solutions', label: 'Solutions' },
  { to: '/projects', label: 'Sectors' },
  { to: '/store', label: 'Products' },
  { to: '/about', label: 'About' },
]

/** The Contact page: the header shows it after the links, as a button. The footer's own list of pages stays as it is. */
export const contactNavigation: NavigationItem = { to: '/contact', label: 'Contact Us' }
