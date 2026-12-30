import { useEffect, useState } from 'react'
import { consultationSchedule, zoneCity } from '../../../api/_lib/consultationRules.js'

/** Words for the dates and times of a consultation, on the clock of a time zone: the office's own. */

const MINUTE = 60_000
const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(locale: string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}|${timeZone}|${JSON.stringify(options)}`
  let found = formatters.get(key)
  if (!found) {
    found = new Intl.DateTimeFormat(locale, { timeZone, ...options })
    formatters.set(key, found)
  }
  return found
}

/** "10:30 AM" */
export const formatTime = (ms: number, timeZone: string) => formatter('en-US', timeZone, { hour: 'numeric', minute: '2-digit' }).format(ms)

/** "10:30 AM to 11:00 AM" */
export const formatTimeRange = (start: number, duration: number, timeZone: string) => `${formatTime(start, timeZone)} to ${formatTime(start + duration * MINUTE, timeZone)}`

/** "Sunday, 10 January 2027" */
export const formatLongDay = (ms: number, timeZone: string) => formatter('en-GB', timeZone, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(ms)

/** The same, for a calendar day written as YYYY-MM-DD. */
export function formatDayKey(key: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  const [year, month, day] = key.split('-').map(Number)
  return formatter('en-GB', 'UTC', options).format(Date.UTC(year, month - 1, day))
}

/** "January", for a month counted from 1. */
export const monthName = (month: number) => formatter('en-GB', 'UTC', { month: 'long' }).format(Date.UTC(2024, month - 1, 1))

/** The days consultations are held on: "Sunday to Thursday" for a run of days, or each day named. */
export function workingDaysLabel() {
  const days = [...consultationSchedule.workingDays].sort((a, b) => a - b)
  // 4 January 2026 is a Sunday.
  const names = days.map(day => formatter('en-GB', 'UTC', { weekday: 'long' }).format(Date.UTC(2026, 0, 4 + day)))
  const run = days.length > 2 && days.every((day, index) => index === 0 || day === days[index - 1] + 1)
  return run ? `${names[0]} to ${names[names.length - 1]}` : names.join(', ')
}

/** The hours consultations are held between: "10:00 AM to 5:00 PM". */
export function workingHoursLabel() {
  const clock = (minutes: number) => formatTime(Date.UTC(2024, 0, 1, 0, minutes), 'UTC')
  return `${clock(consultationSchedule.opens)} to ${clock(consultationSchedule.closes)}`
}

/** How far the time zone is from Greenwich at an instant, as "GMT+2". */
export function offsetLabel(timeZone: string, ms: number) {
  const part = formatter('en-US', timeZone, { timeZoneName: 'shortOffset' }).formatToParts(ms).find(({ type }) => type === 'timeZoneName')
  return part?.value ?? 'GMT'
}

/** "Cairo (GMT+2)" */
export const zoneLabel = (timeZone: string, ms: number) => `${zoneCity(timeZone)} (${offsetLabel(timeZone, ms)})`

/** The present moment, kept to the minute, so that a time which has just become too near stops being offered. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), MINUTE)
    return () => window.clearInterval(timer)
  }, [])
  return now
}
