import { images } from '../constants/images'

export interface Office {
  place: string
  flag: string
  address: string
  phone: string
  /** A second number, shown on the Contact page only. */
  landline?: string
}

/** EMS's offices, the one list behind both the footer and the Contact page. */
export const offices: Office[] = [
  { place: 'New Cairo, Egypt', flag: images.egypt, address: 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', phone: '+20 120 254 2095', landline: '+226418271' },
  { place: 'Riyadh, Saudi Arabia', flag: images.saudiArabia, address: 'Ibn Katheer, King Abdulaziz Dist.', phone: '+966 53 430 5367' },
  { place: 'Muscat, Oman', flag: images.oman, address: '18 November Street, Authaiba', phone: '+966 53 430 5367' },
]

export const phoneLink = (phone: string) => `tel:${phone.replaceAll(' ', '')}`
