/** The types of consultationRules.js, for the booking page. */

export interface ConsultationService {
  id: string
  label: string
}

export interface ConsultationOffice {
  id: 'egypt'
  country: string
  city: string
  /** The street address, as src/config/officesConfig.ts writes it. */
  address: string
  /** The IANA name of the clock the office works by. */
  timeZone: string
}

export interface ConsultationSchedule {
  durations: number[]
  defaultDuration: number
  slotStep: number
  workingDays: number[]
  opens: number
  closes: number
  minNoticeHours: number
  maxDaysAhead: number
}

export interface ZonedParts {
  year: number
  /** From 1. */
  month: number
  day: number
  hour: number
  minute: number
  second: number
  /** From Sunday, 0. */
  weekday: number
}

export const consultationServices: ConsultationService[]
/** The id of the service whose subject the customer writes. */
export const OTHER_SERVICE: string
export const consultationOffices: ConsultationOffice[]
export const consultationSchedule: ConsultationSchedule

export function zonedParts(timeZone: string, ms: number): ZonedParts
export function zonedToUtc(timeZone: string, year: number, month: number, day: number, minutes?: number): number
export function dateKey(year: number, month: number, day: number): string
export function dateKeyIn(timeZone: string, ms: number): string
export function findOffice(officeId: string): ConsultationOffice | undefined
export function findService(serviceId: string): ConsultationService | undefined
export function durationLabel(minutes: number): string
export function officePlace(office: Pick<ConsultationOffice, 'address' | 'city' | 'country'>): string
export function zoneCity(timeZone: string): string
export function requestWindow(now: number): { from: number; until: number }
export function officeDaySlots(officeId: string, year: number, month: number, day: number, duration?: number): number[]
export function isRequestable(officeId: string, start: number, duration: number, now: number): boolean
export function monthSlots(officeId: string, year: number, month: number, duration: number, now: number): Map<string, number[]>
