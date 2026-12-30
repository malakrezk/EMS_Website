/**
 * What a consultation may be asked for, where it is held, and when. The booking page builds its calendar from these rules and the server
 * (api/send-consultation.js, api/manage-consultation.js) checks every request against the same ones, so the page never
 * offers a time that the server refuses.
 *
 * Nothing here knows which times are already taken: the website keeps no record of bookings and is connected to no
 * calendar. Every time is therefore a request, which the EMS team confirms or moves by email.
 */

/** The subjects a consultation can be about. The id is what the page sends; the label is what people read. */
export const consultationServices = [
  { id: 'bms', label: 'Building Management Systems (BMS)' },
  { id: 'scada', label: 'SCADA' },
  { id: 'data-center', label: 'Data Center' },
  { id: 'iot', label: 'Internet of Things (IoT)' },
  { id: 'ai', label: 'Artificial Intelligence' },
  { id: 'digital-twin', label: 'Digital Twin' },
  { id: 'robotics', label: 'Robotics & Automation' },
  { id: 'zeta', label: 'ZETA Platform' },
  { id: 'hardware', label: 'Industrial Hardware' },
  { id: 'general', label: 'General Engineering Consultation' },
  // Any other subject, which the customer names in their own words.
  { id: 'other', label: 'Other service' },
]

/** The service whose subject the customer writes: a request for it carries that subject as `otherService`. */
export const OTHER_SERVICE = 'other'

/**
 * Where consultations are held: in person, at the EMS office in New Cairo. The id and the address are those of
 * src/config/officesConfig.ts (tests/book-consultation.spec.ts holds the two together); the clock is the office's own.
 */
export const consultationOffices = [
  { id: 'egypt', country: 'Egypt', city: 'New Cairo', address: 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', timeZone: 'Africa/Cairo' },
]

/**
 * When consultations are held, on the office's own clock: Sunday to Thursday, 10:00 to 17:00, for half an hour or an hour.
 * These are the days, hours and lengths EMS gave. Public holidays are not known here; a request that falls on one is moved by the team.
 */
export const consultationSchedule = {
  /** The lengths a consultation can have, in minutes. Add a length here and the page offers it. */
  durations: [30, 60],
  defaultDuration: 30,
  /** Minutes between one start time and the next. */
  slotStep: 30,
  /** Days of the week, Sunday being 0. */
  workingDays: [0, 1, 2, 3, 4],
  /** The first start time and the latest end time, in minutes after midnight. */
  opens: 10 * 60,
  closes: 17 * 60,
  /** How far ahead a time must be, so that the team can answer before it comes. */
  minNoticeHours: 24,
  /** How far ahead a time may be. */
  maxDaysAhead: 90,
}

const MINUTE = 60_000
const DAY = 86_400_000
const formatters = new Map()

function partsFormatter(timeZone) {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** The date and time a clock in the time zone shows at an instant. Months count from 1; weekdays from Sunday, 0. */
export function zonedParts(timeZone, ms) {
  const read = {}
  for (const { type, value } of partsFormatter(timeZone).formatToParts(ms)) read[type] = Number(value)
  return {
    year: read.year, month: read.month, day: read.day, hour: read.hour % 24, minute: read.minute, second: read.second,
    weekday: new Date(Date.UTC(read.year, read.month - 1, read.day)).getUTCDay(),
  }
}

/** How far the time zone's clock is ahead of UTC at an instant, in milliseconds. */
function offsetAt(timeZone, ms) {
  const { year, month, day, hour, minute, second } = zonedParts(timeZone, ms)
  return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(ms / 1000) * 1000
}

/** The instant at which a clock in the time zone shows the given date and minutes after midnight. */
export function zonedToUtc(timeZone, year, month, day, minutes = 0) {
  const wall = Date.UTC(year, month - 1, day, 0, minutes)
  // The second pass corrects a first guess that fell on the other side of a clock change.
  const guess = wall - offsetAt(timeZone, wall)
  return wall - offsetAt(timeZone, guess)
}

const two = (value) => String(value).padStart(2, '0')

/** A calendar day as YYYY-MM-DD. */
export const dateKey = (year, month, day) => `${year}-${two(month)}-${two(day)}`

/** The calendar day an instant falls on, on a clock in the time zone. */
export function dateKeyIn(timeZone, ms) {
  const { year, month, day } = zonedParts(timeZone, ms)
  return dateKey(year, month, day)
}

export const findOffice = (officeId) => consultationOffices.find(({ id }) => id === officeId)
export const findService = (serviceId) => consultationServices.find(({ id }) => id === serviceId)

/** A length in words: "30 minutes", "1 hour", "1 hour 30 minutes". */
export function durationLabel(minutes) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours && `${hours} ${hours === 1 ? 'hour' : 'hours'}`, rest && `${rest} minutes`].filter(Boolean).join(' ')
}

/** Where an office is, in one line: "EMS office, Bayram El-Tunsi St., El Nargis 2, Fifth Settlement, New Cairo, Egypt". */
export const officePlace = ({ address, city, country }) => `EMS office, ${address}, ${city}, ${country}`

/** The city an office's clock is named after: "Cairo", from "Africa/Cairo". */
export const zoneCity = (timeZone) => (timeZone.split('/').pop() ?? timeZone).replaceAll('_', ' ')

/** The earliest and latest instants a consultation may start at, asked for now. */
export function requestWindow(now) {
  return { from: now + consultationSchedule.minNoticeHours * 60 * MINUTE, until: now + consultationSchedule.maxDaysAhead * DAY }
}

/** Every start time an office works on one of its own calendar days, earliest first; none on a day it does not work. */
export function officeDaySlots(officeId, year, month, day, duration = consultationSchedule.defaultDuration) {
  const office = findOffice(officeId)
  const { workingDays, opens, closes, slotStep } = consultationSchedule
  if (!office || !workingDays.includes(new Date(Date.UTC(year, month - 1, day)).getUTCDay())) return []
  const slots = []
  for (let minutes = opens; minutes + duration <= closes; minutes += slotStep) slots.push(zonedToUtc(office.timeZone, year, month, day, minutes))
  return slots
}

/** Whether a consultation at the office may be asked for at this instant: inside its working hours, and neither too soon nor too far off. */
export function isRequestable(officeId, start, duration, now) {
  const office = findOffice(officeId)
  const { durations, workingDays, opens, closes, slotStep } = consultationSchedule
  if (!office || !durations.includes(duration) || !Number.isInteger(start) || start % MINUTE !== 0) return false
  const { from, until } = requestWindow(now)
  if (start < from || start > until) return false
  const { hour, minute, weekday } = zonedParts(office.timeZone, start)
  const minutes = hour * 60 + minute
  return workingDays.includes(weekday) && minutes >= opens && minutes + duration <= closes && (minutes - opens) % slotStep === 0
}

/**
 * The times that can be asked for in one month of the office's own calendar: each of its days (YYYY-MM-DD) with the start
 * times on it, earliest first. A day without times is left out.
 */
export function monthSlots(officeId, year, month, duration, now) {
  const days = new Map()
  const { from, until } = requestWindow(now)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  for (let day = 1; day <= daysInMonth; day += 1) {
    const slots = officeDaySlots(officeId, year, month, day, duration).filter(start => start >= from && start <= until)
    if (slots.length) days.set(dateKey(year, month, day), slots)
  }
  return days
}
