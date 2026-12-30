import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { HiOutlineCheck, HiOutlineExclamationCircle } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import { consultationSchedule, isRequestable } from '../../../../api/_lib/consultationRules.js'
import SchedulePicker from '../../../components/booking/SchedulePicker'
import { useNow } from '../../../components/booking/bookingTime'
import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import { ConsultationError, requestConsultation, type ConsultationReceipt } from '../../../services/consultationService'
import { OTHER_SERVICE, bookingEmail, copy, customerError, customerFields, emptyCustomer, parts, place, type CustomerFieldName, type PartId } from '../BookConsultation.data'
import BookingSummary from './BookingSummary'
import ConsultationFields, { otherServiceFieldId, serviceFieldId } from './ConsultationFields'
import CustomerFields, { customerFieldId } from './CustomerFields'
import RequestSent from './RequestSent'
import { tidy, type Booking } from './bookingDetails'

/** Everything that can be wrong with a request: each of the customer's fields, the service, its name in the visitor's words, and the time. */
type ErrorKey = CustomerFieldName | 'service' | 'otherService' | 'schedule'
type Errors = Partial<Record<ErrorKey, string>>

const newBooking = (): Booking => ({ serviceId: '', otherService: '', duration: consultationSchedule.defaultDuration, start: null, customer: emptyCustomer, website: '' })
const partHeadingId = (id: PartId) => `booking-part-${id}`

/** What keeps a request from being sent, in the order the form asks for it; nothing when it can go. */
function findErrors(booking: Booking, now: number): Errors {
  const found: Errors = {}
  for (const { name } of customerFields) {
    const error = customerError(name, booking.customer[name])
    if (error) found[name] = error
  }
  if (!booking.serviceId) found.service = copy.service.missing
  else if (booking.serviceId === OTHER_SERVICE && tidy(booking.otherService).length < copy.service.otherMin) found.otherService = copy.service.otherMissing
  if (booking.start === null || !isRequestable(place.officeId, booking.start, booking.duration, now)) found.schedule = copy.scheduleMissing
  return found
}

interface FormPartProps {
  id: PartId
  /** What is wrong with the part as a whole, when that belongs to no single field. */
  error?: string
  /** Whether the error is news from the server, to be read out at once, and not the answer to a press of the button. */
  urgent?: boolean
  children: ReactNode
}

/** One part of the form under its number and heading. */
function FormPart({ id, error, urgent, children }: FormPartProps) {
  const { number, title, text } = parts[id]
  const headingId = partHeadingId(id)
  const errorId = `${headingId}-error`
  return (
    <section className="booking-part" data-part={id} aria-labelledby={headingId} aria-describedby={error ? errorId : undefined}>
      <header className="booking-part-head">
        <span aria-hidden="true" className="booking-part-number">{number}</span>
        <div>
          <h2 id={headingId} tabIndex={-1} className="booking-part-title">{title}</h2>
          <p className="booking-part-text">{text}</p>
        </div>
      </header>
      {error && <p id={errorId} role={urgent ? 'alert' : undefined} className="booking-error is-part"><HiOutlineExclamationCircle aria-hidden="true" />{error}</p>}
      {children}
    </section>
  )
}

/**
 * A consultation request, as one form: who is asking, what about and for how long, and when. Everything is checked when
 * the button is pressed, and again by the server. The page says the request was received only when the server has
 * confirmed it (consultationService), and never calls it an appointment: that is the EMS team's to confirm.
 */
export default function BookingForm() {
  const reduced = useReducedMotion()
  const now = useNow()
  const [booking, setBooking] = useState(newBooking)
  /** Once the visitor has tried to send the form, what is wrong with it is shown, and kept up to date as they put it right. */
  const [attempted, setAttempted] = useState(false)
  /** The server has refused the chosen time: it is let go, and the calendar says why. */
  const [timeGone, setTimeGone] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [receipt, setReceipt] = useState<ConsultationReceipt>()
  /** Set the moment a send begins: a second press finds it set before the button has been redrawn as disabled. */
  const busy = useRef(false)
  const top = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)

  const errors = useMemo<Errors>(() => attempted ? findErrors(booking, now) : {}, [attempted, booking, now])
  const invalid = Object.keys(errors).length > 0

  /** Takes the focus, and the page, to the control an error belongs to: for the time, the calendar's own stop for the Tab key. */
  const focusOn = useCallback((key: ErrorKey) => {
    const target = key === 'schedule'
      ? form.current?.querySelector<HTMLElement>('.booking-day[tabindex="0"]') ?? document.getElementById(partHeadingId('schedule'))
      : document.getElementById(key === 'service' ? serviceFieldId : key === 'otherService' ? otherServiceFieldId : customerFieldId(key))
    if (!target) return
    target.focus({ preventScroll: true })
    // To the middle of the screen, clear of the fixed header.
    target.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
  }, [reduced])

  // A time the server refused: back to the calendar, once it shows that the time has been let go.
  useEffect(() => { if (timeGone) focusOn('schedule') }, [timeGone, focusOn])
  // The confirmation replaces the form: the page comes back up to it if its top has gone out of sight.
  useEffect(() => {
    if (receipt && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
  }, [receipt, reduced])

  const setCustomer = (name: CustomerFieldName, value: string) => setBooking(held => ({ ...held, customer: { ...held.customer, [name]: value } }))
  /** A time that another length would carry past closing is let go with the change of length. */
  const setDuration = (duration: number) => setBooking(held => ({
    ...held, duration, start: held.start !== null && isRequestable(place.officeId, held.start, duration, now) ? held.start : null,
  }))
  const setStart = (start: number | null) => {
    setBooking(held => ({ ...held, start }))
    if (start !== null) setTimeGone(false)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy.current) return
    setAttempted(true)
    setFailed(false)
    setTimeGone(false)
    const [first] = Object.keys(findErrors(booking, now)) as ErrorKey[]
    if (first || booking.start === null) {
      if (first) focusOn(first)
      return
    }
    busy.current = true
    setSending(true)
    const customer = { ...booking.customer }
    // The spaces around each answer are dropped.
    for (const { name } of customerFields) customer[name] = customer[name].trim()
    try {
      setReceipt(await requestConsultation({
        ...customer, serviceId: booking.serviceId, otherService: booking.serviceId === OTHER_SERVICE ? tidy(booking.otherService) : '',
        officeId: place.officeId, start: new Date(booking.start).toISOString(), duration: booking.duration, website: booking.website,
      }))
    } catch (error) {
      if (error instanceof ConsultationError && error.problem === 'time') {
        // The form was in order: only the time is asked for again.
        setBooking(held => ({ ...held, start: null }))
        setAttempted(false)
        setTimeGone(true)
      } else setFailed(true)
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  const startAgain = () => {
    setBooking(newBooking())
    setAttempted(false)
    setTimeGone(false)
    setFailed(false)
    setReceipt(undefined)
  }

  return (
    <div className="booking-stage">
      <Container>
        <div ref={top} className="booking-top">
          {receipt ? <RequestSent booking={booking} receipt={receipt} onAgain={startAgain} /> : (
            <div className="booking-layout">
              <form ref={form} className="booking-form booking-glass" aria-label={copy.formLabel} aria-busy={sending} noValidate onSubmit={submit}>
                <FormPart id="customer">
                  <CustomerFields
                    values={booking.customer}
                    errors={errors}
                    website={booking.website}
                    onChange={setCustomer}
                    onTrap={website => setBooking(held => ({ ...held, website }))}
                  />
                </FormPart>

                <FormPart id="consultation">
                  <ConsultationFields
                    booking={booking}
                    errors={errors}
                    onService={serviceId => setBooking(held => ({ ...held, serviceId }))}
                    onOtherService={otherService => setBooking(held => ({ ...held, otherService }))}
                    onDuration={setDuration}
                  />
                </FormPart>

                <FormPart id="schedule" error={timeGone ? copy.timeGone : errors.schedule} urgent={timeGone}>
                  <SchedulePicker officeId={place.officeId} duration={booking.duration} start={booking.start} now={now} onStartChange={setStart} />
                </FormPart>

                <div className="booking-foot">
                  <p className="booking-notice">{copy.notice}</p>
                  {invalid && <p role="alert" className="booking-alert">{copy.invalid}</p>}
                  {failed && <p role="alert" className="booking-alert">{copy.failure} <a href={`mailto:${bookingEmail}`}>{bookingEmail}</a>.</p>}
                  <div className="booking-send">
                    <AppButton type="submit" className="booking-submit" disabled={sending}>
                      {sending ? <><span aria-hidden="true" className="booking-spinner" />{copy.sending}</> : <>{copy.submit}<HiOutlineCheck aria-hidden="true" /></>}
                    </AppButton>
                    <p className="booking-note">{copy.privacy.before} <Link to={copy.privacy.to}>{copy.privacy.label}</Link>.</p>
                  </div>
                </div>
              </form>

              <BookingSummary booking={booking} />
            </div>
          )}
        </div>
      </Container>
    </div>
  )
}
