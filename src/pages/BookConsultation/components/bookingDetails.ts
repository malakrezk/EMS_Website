import { findOffice, findService, type ConsultationOffice } from '../../../../api/_lib/consultationRules.js'
import { formatLongDay, formatTimeRange, zoneLabel } from '../../../components/booking/bookingTime'
import type { CustomerDetails } from '../BookConsultation.data'

/** A consultation request as it is being put together. */
export interface Booking {
  /** Empty until a service is chosen. */
  serviceId: string
  /** Empty until an office is chosen. */
  officeId: ConsultationOffice['id'] | ''
  /** In minutes. */
  duration: number
  /** The time zone the visitor reads the calendar in. */
  timeZone: string
  /** The requested start, in milliseconds; null until a time is chosen. */
  start: number | null
  customer: CustomerDetails
  /** A field that people never see: anything in it marks the request as sent by software. */
  website: string
}

/** What has been chosen so far, in words: for the summary beside the steps, the review and the confirmation. */
export function describeBooking({ serviceId, officeId, duration, timeZone, start }: Pick<Booking, 'serviceId' | 'officeId' | 'duration' | 'timeZone' | 'start'>) {
  const office = findOffice(officeId)
  return {
    service: findService(serviceId)?.label,
    office: office && `${office.city}, ${office.country}`,
    date: start === null ? undefined : formatLongDay(start, timeZone),
    time: start === null ? undefined : formatTimeRange(start, duration, timeZone),
    zone: zoneLabel(timeZone, start ?? Date.now()),
    /** The same time on the office's clock, when that is another one than the visitor's. */
    officeTime: start !== null && office && office.timeZone !== timeZone
      ? `${formatLongDay(start, office.timeZone)}, ${formatTimeRange(start, duration, office.timeZone)}, ${office.city} time`
      : undefined,
  }
}
