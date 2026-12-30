import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { HiOutlineChevronDown, HiOutlineChevronLeft, HiOutlineChevronRight, HiOutlineGlobeAlt } from 'react-icons/hi2'
import { consultationSchedule, dateKey, dateKeyIn, findOffice, monthSlots, requestWindow, zonedParts, type ConsultationOffice } from '../../../api/_lib/consultationRules.js'
import { cn } from '../../utils/cn'
import { formatDayKey, formatTime, monthName, timeZoneGroups, visitorTimeZone, workingDaysLabel, zoneLabel } from './bookingTime'
import './Booking.css'

interface SchedulePickerProps {
  officeId: ConsultationOffice['id']
  /** In minutes. */
  duration: number
  /** The time zone the calendar and the times are read in. */
  timeZone: string
  /** The chosen start, in milliseconds; null until one is chosen. */
  start: number | null
  /** The present moment, in milliseconds. */
  now: number
  onTimeZoneChange: (timeZone: string) => void
  onStartChange: (start: number | null) => void
  /** A time that is shown but cannot be chosen: the one a request already has. */
  taken?: number
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** A month as one number, so that months can be compared and stepped through. */
const monthIndex = (year: number, month: number) => year * 12 + month - 1
const fromIndex = (index: number) => ({ year: Math.floor(index / 12), month: index % 12 + 1 })
const hourLabel = (minutes: number) => formatTime(Date.UTC(2024, 0, 1, 0, minutes), 'UTC')
/** How many days each arrow key moves by. */
const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/**
 * The calendar of a consultation: a month of days, the times that can be asked for on the chosen day, and the time zone
 * both are read in. Days and times come from the office's working hours (consultationRules.js); a day or time that is
 * past, too near, too far off or outside those hours cannot be chosen.
 */
export default function SchedulePicker({ officeId, duration, timeZone, start, now, onTimeZoneChange, onStartChange, taken }: SchedulePickerProps) {
  const id = useId()
  const reduced = useReducedMotion()
  const grid = useRef<HTMLDivElement>(null)
  const office = findOffice(officeId)
  const zoneGroups = useMemo(() => timeZoneGroups(visitorTimeZone()), [])

  // The months that hold a time that can be asked for, from this one to the last.
  const { first, last } = useMemo(() => {
    const today = zonedParts(timeZone, now)
    const end = zonedParts(timeZone, requestWindow(now).until)
    return { first: monthIndex(today.year, today.month), last: monthIndex(end.year, end.month) }
  }, [timeZone, now])

  /** The first month with a time in it: where the calendar opens. */
  const opening = () => {
    if (start !== null) {
      const { year, month } = zonedParts(timeZone, start)
      return monthIndex(year, month)
    }
    for (let index = first; index <= last; index += 1) {
      const { year, month } = fromIndex(index)
      if (monthSlots(officeId, timeZone, year, month, duration, now).size) return index
    }
    return first
  }

  const [view, setView] = useState(opening)
  const [day, setDay] = useState(() => start === null ? null : dateKeyIn(timeZone, start))
  /** Which way the last change of month went: the new month comes in from that side. */
  const [direction, setDirection] = useState(1)

  // Another office or time zone moves every time: the calendar goes to the chosen time, if there is one, or starts again.
  const frame = `${officeId}|${timeZone}`
  const [shownFrame, setShownFrame] = useState(frame)
  if (shownFrame !== frame) {
    setShownFrame(frame)
    setView(opening())
    setDay(start === null ? null : dateKeyIn(timeZone, start))
  }

  const shown = Math.min(Math.max(view, first), last)
  const { year, month } = fromIndex(shown)
  const days = useMemo(() => monthSlots(officeId, timeZone, year, month, duration, now), [officeId, timeZone, year, month, duration, now])
  const today = dateKeyIn(timeZone, now)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const leading = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const keys = Array.from({ length: daysInMonth }, (_, index) => dateKey(year, month, index + 1))
  const open = keys.filter(key => days.has(key))
  // The one day the Tab key stops at: the chosen one if it is in this month, or the first that can be chosen.
  const tabStop = day && days.has(day) ? day : open[0]
  const times = day ? days.get(day) ?? [] : []
  const years = Array.from({ length: fromIndex(last).year - fromIndex(first).year + 1 }, (_, index) => fromIndex(first).year + index)
  const months = Array.from({ length: last - first + 1 }, (_, index) => fromIndex(first + index)).filter(entry => entry.year === year)

  const goTo = (index: number) => {
    const next = Math.min(Math.max(index, first), last)
    if (next === shown) return
    setDirection(next > shown ? 1 : -1)
    setView(next)
  }
  const chooseDay = (key: string) => {
    if (key === day) return
    setDay(key)
    // A time belongs to its day: another day starts the choice of time again.
    if (start !== null) onStartChange(null)
  }
  /** The arrow keys move among the days that can be chosen; Page Up and Page Down change the month. */
  const onDayKey = (event: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const step = KEY_STEPS[event.key]
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      goTo(shown + (event.key === 'PageDown' ? 1 : -1))
      return
    }
    if (!step) return
    event.preventDefault()
    // Where the day aimed at cannot be chosen, the next one beyond it that can.
    const position = keys.indexOf(key)
    let target = position + step
    while (target >= 0 && target < keys.length && !days.has(keys[target])) target += Math.sign(step)
    if (target >= 0 && target < keys.length) grid.current?.querySelector<HTMLElement>(`[data-day="${keys[target]}"]`)?.focus()
  }

  const slide = reduced ? 0 : 22
  return (
    <div className="booking-schedule">
      <div className="booking-calendar">
        <div className="booking-calendar-head">
          <button type="button" className="booking-calendar-step" aria-label="Previous month" disabled={shown <= first} onClick={() => goTo(shown - 1)}>
            <HiOutlineChevronLeft aria-hidden="true" />
          </button>
          <div className="booking-calendar-pickers">
            <span className="booking-select is-plain">
              <select aria-label="Month" value={month} onChange={event => goTo(monthIndex(year, Number(event.target.value)))}>
                {months.map(entry => <option key={entry.month} value={entry.month}>{monthName(entry.month)}</option>)}
              </select>
              <HiOutlineChevronDown aria-hidden="true" />
            </span>
            <span className="booking-select is-plain">
              {/* Another year opens at the month of that year nearest to the one shown. */}
              <select aria-label="Year" value={year} onChange={event => goTo(monthIndex(Number(event.target.value), month))}>
                {years.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
              <HiOutlineChevronDown aria-hidden="true" />
            </span>
          </div>
          <button type="button" className="booking-calendar-step" aria-label="Next month" disabled={shown >= last} onClick={() => goTo(shown + 1)}>
            <HiOutlineChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className="booking-weekdays" aria-hidden="true">{WEEKDAYS.map(name => <span key={name}>{name}</span>)}</div>
        <div className="booking-month">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={`${frame}|${shown}`}
              ref={grid}
              role="group"
              aria-label={`${monthName(month)} ${year}`}
              className="booking-days"
              custom={direction}
              variants={{
                enter: (side: number) => ({ opacity: 0, x: side * slide }),
                shown: { opacity: 1, x: 0 },
                exit: (side: number) => ({ opacity: 0, x: side * -slide }),
              }}
              initial="enter"
              animate="shown"
              exit="exit"
              transition={{ duration: reduced ? 0 : .22, ease: [.22, 1, .36, 1] }}
            >
              {Array.from({ length: leading }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
              {keys.map((key, index) => {
                const count = days.get(key)?.length ?? 0
                const selected = key === day
                return (
                  <button
                    key={key}
                    type="button"
                    data-day={key}
                    className={cn('booking-day', key === today && 'is-today', selected && 'is-selected')}
                    disabled={!count}
                    aria-pressed={count ? selected : undefined}
                    aria-label={`${formatDayKey(key)}, ${count ? `${count} ${count === 1 ? 'time' : 'times'}` : 'not available'}`}
                    tabIndex={key === tabStop ? 0 : -1}
                    onClick={() => chooseDay(key)}
                    onKeyDown={event => onDayKey(event, key)}
                  >
                    <span>{index + 1}</span>
                  </button>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="booking-legend" aria-hidden="true">
          <span className="booking-legend-key is-open" />Can be requested
          <span className="booking-legend-key" />Not available
        </p>
      </div>

      <div className="booking-times">
        <div className="booking-zone">
          <label htmlFor={`${id}-zone`} className="booking-label">Time zone</label>
          <span className="booking-select">
            <HiOutlineGlobeAlt aria-hidden="true" className="booking-select-icon" />
            <select id={`${id}-zone`} value={timeZone} onChange={event => onTimeZoneChange(event.target.value)}>
              {/* A zone the lists do not hold, such as one a link was made in, is still shown as the chosen one. */}
              {!zoneGroups.some(({ zones }) => zones.includes(timeZone)) && <option value={timeZone}>{zoneLabel(timeZone, now)}</option>}
              {zoneGroups.map(({ label, zones }) => (
                <optgroup key={label} label={label}>
                  {zones.map(zone => <option key={zone} value={zone}>{zoneLabel(zone, now)}</option>)}
                </optgroup>
              ))}
            </select>
            <HiOutlineChevronDown aria-hidden="true" />
          </span>
        </div>

        <div className="booking-times-body" aria-live="polite">
          {day && times.length ? <>
            <p className="booking-times-day">{formatDayKey(day, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <div key={`${frame}|${day}`} role="group" aria-label={`Times on ${formatDayKey(day)}`} className="booking-slots">
              {times.map((time, index) => (
                <button
                  key={time}
                  type="button"
                  className={cn('booking-slot', time === start && 'is-selected')}
                  style={{ animationDelay: `${Math.min(index, 16) * 22}ms` }}
                  disabled={time === taken}
                  aria-pressed={time === taken ? undefined : time === start}
                  aria-label={time === taken ? `${formatTime(time, timeZone)}, your current request` : undefined}
                  onClick={() => onStartChange(time)}
                >
                  {formatTime(time, timeZone)}
                </button>
              ))}
            </div>
          </> : (
            <p className="booking-times-empty">{open.length ? 'Select a date to see the times you can request.' : 'No times can be requested in this month. Try the next one.'}</p>
          )}
        </div>

        {office && (
          <p className="booking-times-note">
            {duration}-minute consultation with the {office.city} office, which holds consultations {workingDaysLabel()}, {hourLabel(consultationSchedule.opens)} to {hourLabel(consultationSchedule.closes)} {office.city} time. Every time is a request that the EMS team confirms by email.
          </p>
        )}
      </div>
    </div>
  )
}
