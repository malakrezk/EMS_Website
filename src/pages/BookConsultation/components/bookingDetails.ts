import { OTHER_SERVICE, durationLabel, findOffice, findService } from '../../../../api/_lib/consultationRules.js'
import { formatLongDay, formatTimeRange, zoneLabel } from '../../../components/booking/bookingTime'
import { place, type CustomerDetails } from '../BookConsultation.data'

/** A consultation request as it is being put together. */
export interface Booking {
  /** Empty until a service is chosen. */
  serviceId: string
  /** The service in the visitor's own words, which is asked for when they choose to name it themselves. */
  otherService: string
  /** In minutes. */
  duration: number
  /** The requested start, in milliseconds; null until a time is chosen. */
  start: number | null
  customer: CustomerDetails
  /** A field that people never see: anything in it marks the request as sent by software. */
  website: string
}

/** A line of text as it is sent: without the spaces around it, its runs of space made single. */
export const tidy = (text: string) => text.trim().replace(/\s+/g, ' ')

/** What has been chosen so far, in words: for the summary beside the form and for the confirmation. Times are on the office's clock. */
export function describeBooking({ serviceId, otherService, duration, start }: Pick<Booking, 'serviceId' | 'otherService' | 'duration' | 'start'>) {
  const timeZone = findOffice(place.officeId)?.timeZone
  const chosen = start !== null && timeZone ? { start, timeZone } : undefined
  return {
    service: serviceId === OTHER_SERVICE ? tidy(otherService) || undefined : findService(serviceId)?.label,
    where: `${place.name}, ${place.city}`,
    /** The same place with its street, for the confirmation. */
    address: `${place.name}, ${place.address}, ${place.city}`,
    length: durationLabel(duration),
    date: chosen && formatLongDay(chosen.start, chosen.timeZone),
    time: chosen && `${formatTimeRange(chosen.start, duration, chosen.timeZone)}, ${zoneLabel(chosen.timeZone, chosen.start)}`,
  }
}
