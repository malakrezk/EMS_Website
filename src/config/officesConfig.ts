import { images } from '../constants/images'

export type OfficeId = 'egypt' | 'saudi-arabia' | 'oman'

export interface Office {
  id: OfficeId
  /** The city and country in one line, as the footer writes them. */
  place: string
  city: string
  country: string
  flag: string
  address: string
  phone: string
  /** A second number, shown on the Contact page only. */
  landline?: string
  /** Where the city lies, as [longitude, latitude] in degrees: for the Contact page's regional map, not the position of the building. */
  coordinates: readonly [number, number]
}

/** EMS's offices, the one list behind both the footer and the Contact page. */
export const offices: Office[] = [
  { id: 'egypt', place: 'New Cairo, Egypt', city: 'New Cairo', country: 'Egypt', flag: images.egypt, address: 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', phone: '+20 120 254 2095', landline: '+226418271', coordinates: [31.47, 30.03] },
  { id: 'saudi-arabia', place: 'Riyadh, Saudi Arabia', city: 'Riyadh', country: 'Saudi Arabia', flag: images.saudiArabia, address: 'Ibn Katheer, King Abdulaziz Dist.', phone: '+966 53 430 5367', coordinates: [46.68, 24.71] },
  // To be confirmed by EMS: this is the Riyadh office's number, and no number of its own has been given for Muscat.
  { id: 'oman', place: 'Muscat, Oman', city: 'Muscat', country: 'Oman', flag: images.oman, address: '18 November Street, Authaiba', phone: '+966 53 430 5367', coordinates: [58.38, 23.59] },
]

export const phoneLink = (phone: string) => `tel:${phone.replaceAll(' ', '')}`

/** A map search for an office's written address. EMS has given no map link for its buildings, so the link claims no exact position. */
export const directionsLink = ({ address, place }: Pick<Office, 'address' | 'place'>) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${place}`)}`
