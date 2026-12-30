import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { HiOutlineArrowLeft, HiOutlineArrowRight, HiOutlineCheck } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import { consultationSchedule, isRequestable, type ConsultationOffice } from '../../../../api/_lib/consultationRules.js'
import SchedulePicker from '../../../components/booking/SchedulePicker'
import { useNow, visitorTimeZone } from '../../../components/booking/bookingTime'
import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import { ConsultationError, requestConsultation, type ConsultationReceipt } from '../../../services/consultationService'
import { bookingEmail, copy, customerError, customerFields, emptyCustomer, steps, type CustomerFieldName, type StepId } from '../BookConsultation.data'
import BookingProgress from './BookingProgress'
import BookingSummary from './BookingSummary'
import CustomerStep, { customerFieldId, type CustomerErrors } from './CustomerStep'
import DetailsStep from './DetailsStep'
import RequestSent from './RequestSent'
import ReviewStep from './ReviewStep'
import type { Booking } from './bookingDetails'

const newBooking = (): Booking => ({
  serviceId: '', officeId: '', duration: consultationSchedule.defaultDuration, timeZone: visitorTimeZone(), start: null, customer: emptyCustomer, website: '',
})
const stepIndex = (id: StepId) => steps.findIndex(step => step.id === id)

interface StepHeadProps {
  index: number
  /** Whether the heading takes the focus as it appears: every step but the one the page opens with. */
  takeFocus: boolean
  onShown: () => void
}

/** A step's heading. It appears once the step before has left, and then takes the focus, so that a screen reader and the keyboard carry on from it. */
function StepHead({ index, takeFocus, onShown }: StepHeadProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { title, text } = steps[index]
  const shown = useRef(false)
  useEffect(() => {
    // Once, as the step appears.
    if (shown.current || !takeFocus) return
    shown.current = true
    heading.current?.focus({ preventScroll: true })
    onShown()
  }, [takeFocus, onShown])
  return (
    <header className="booking-step-head">
      <p className="booking-tag">Step {index + 1} of {steps.length}</p>
      <h2 ref={heading} tabIndex={-1} className="booking-h2">{title}</h2>
      <p className="booking-copy">{text}</p>
    </header>
  )
}

/**
 * A consultation request, from the first choice to the server's answer. Each step is checked before the next opens, and
 * everything is checked again before it is sent. The page says the request was received only when the server has
 * confirmed it (consultationService), and never calls it an appointment: that is the EMS team's to confirm.
 */
export default function BookingFlow() {
  const reduced = useReducedMotion()
  const now = useNow()
  const [booking, setBooking] = useState(newBooking)
  const [step, setStep] = useState(0)
  /** The furthest step opened so far: the progress line leads back to any step up to it. */
  const [reached, setReached] = useState(0)
  /** Which way the last move went: the next step comes in from that side. */
  const [direction, setDirection] = useState(1)
  const [alert, setAlert] = useState<string>()
  const [errors, setErrors] = useState<CustomerErrors>({})
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [receipt, setReceipt] = useState<ConsultationReceipt>()
  /** Set the moment a send begins: a second press finds it set before the button has been redrawn as disabled. */
  const busy = useRef(false)
  /** Once the visitor has tried to pass the form, each field is checked again as it changes. */
  const attempted = useRef(false)
  /** Whether a step has been changed yet: the first one opens without taking the focus or moving the page. */
  const moved = useRef(false)
  const top = useRef<HTMLDivElement>(null)

  const current = steps[step]
  /** Brings the page back up to the booking when what it shows has changed and its top has gone out of sight. */
  const rise = useCallback(() => {
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
  }, [reduced])
  useEffect(() => { if (receipt) rise() }, [receipt, rise])

  const customerErrors = () => {
    const found: CustomerErrors = {}
    for (const { name } of customerFields) {
      const error = customerError(name, booking.customer[name])
      if (error) found[name] = error
    }
    return found
  }
  /** What keeps a step from being passed, in words; nothing when it is complete. */
  const problem = (id: StepId): string | undefined => {
    switch (id) {
      case 'details': return booking.serviceId && booking.officeId ? undefined : copy.missing.details
      case 'schedule': return booking.officeId && booking.start !== null && isRequestable(booking.officeId, booking.start, booking.duration, now) ? undefined : copy.missing.schedule
      case 'customer': return Object.keys(customerErrors()).length ? copy.missing.customer : undefined
      case 'review': return undefined
    }
  }

  const open = (index: number, message?: string) => {
    moved.current = true
    setDirection(index >= step ? 1 : -1)
    setStep(index)
    setReached(furthest => Math.max(furthest, index))
    setAlert(message)
    setFailed(false)
  }
  const canOpen = (index: number) => index < step || (index <= reached && steps.slice(0, index).every(({ id }) => !problem(id)))

  /** Shows what is wrong with the form and puts the focus on the first field that needs attention. */
  const showCustomerErrors = () => {
    attempted.current = true
    const found = customerErrors()
    setErrors(found)
    const first = customerFields.find(({ name }) => found[name])
    if (first) document.getElementById(customerFieldId(first.name))?.focus()
  }
  const next = () => {
    const message = problem(current.id)
    if (message) {
      setAlert(message)
      if (current.id === 'customer') showCustomerErrors()
      return
    }
    open(step + 1)
  }

  const setService = (serviceId: string) => {
    setBooking(held => ({ ...held, serviceId }))
    setAlert(undefined)
  }
  const setOffice = (officeId: ConsultationOffice['id']) => {
    setBooking(held => ({
      ...held, officeId,
      // A time the other office does not work at is let go.
      start: held.start !== null && isRequestable(officeId, held.start, held.duration, now) ? held.start : null,
    }))
    setAlert(undefined)
  }
  const setDuration = (duration: number) => setBooking(held => ({
    ...held, duration, start: held.start !== null && held.officeId && isRequestable(held.officeId, held.start, duration, now) ? held.start : null,
  }))
  const setCustomer = (name: CustomerFieldName, value: string) => {
    setBooking(held => ({ ...held, customer: { ...held.customer, [name]: value } }))
    if (attempted.current) setErrors(held => ({ ...held, [name]: customerError(name, value) }))
  }

  const submit = async () => {
    if (busy.current) return
    // Everything is checked once more: time has passed since the steps were filled in.
    const incomplete = steps.find(({ id }) => problem(id))
    if (incomplete || !booking.officeId || booking.start === null) {
      if (incomplete) open(stepIndex(incomplete.id), problem(incomplete.id))
      return
    }
    busy.current = true
    setSending(true)
    setFailed(false)
    const customer = { ...booking.customer }
    // The spaces around each answer are dropped.
    for (const { name } of customerFields) customer[name] = customer[name].trim()
    try {
      const answer = await requestConsultation({
        ...customer, serviceId: booking.serviceId, officeId: booking.officeId, start: new Date(booking.start).toISOString(),
        duration: booking.duration, timeZone: booking.timeZone, website: booking.website,
      })
      moved.current = true
      setReceipt(answer)
    } catch (error) {
      if (error instanceof ConsultationError && error.problem === 'time') {
        setBooking(held => ({ ...held, start: null }))
        open(stepIndex('schedule'), copy.review.timeGone)
      } else setFailed(true)
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  const startAgain = () => {
    attempted.current = false
    setBooking(held => ({ ...newBooking(), timeZone: held.timeZone }))
    setErrors({})
    setReceipt(undefined)
    setStep(0)
    setReached(0)
    setDirection(-1)
    setAlert(undefined)
  }

  const slide = reduced ? 0 : 28
  return (
    <section className="booking-stage" aria-label="Consultation request">
      <Container>
        <div ref={top} className="booking-top">
          {receipt ? <RequestSent booking={booking} receipt={receipt} onAgain={startAgain} /> : (
            <div className="booking-layout">
              <div className="booking-main">
                <BookingProgress current={step} canOpen={canOpen} onOpen={open} />

                <div className="booking-panel" aria-busy={sending}>
                  <AnimatePresence mode="wait" initial={false} custom={direction}>
                    <motion.div
                      key={current.id}
                      className="booking-step"
                      data-step={current.id}
                      custom={direction}
                      variants={{
                        enter: (side: number) => ({ opacity: 0, x: side * slide }),
                        shown: { opacity: 1, x: 0 },
                        exit: (side: number) => ({ opacity: 0, x: side * -slide }),
                      }}
                      initial="enter"
                      animate="shown"
                      exit="exit"
                      transition={{ duration: reduced ? 0 : .3, ease: [.22, 1, .36, 1] }}
                    >
                      <StepHead index={step} takeFocus={moved.current} onShown={rise} />

                      {current.id === 'details' && (
                        <DetailsStep booking={booking} onService={setService} onOffice={setOffice} onDuration={setDuration} />
                      )}
                      {current.id === 'schedule' && booking.officeId && (
                        <SchedulePicker
                          officeId={booking.officeId}
                          duration={booking.duration}
                          timeZone={booking.timeZone}
                          start={booking.start}
                          now={now}
                          onTimeZoneChange={timeZone => setBooking(held => ({ ...held, timeZone }))}
                          onStartChange={start => { setBooking(held => ({ ...held, start })); setAlert(undefined) }}
                        />
                      )}
                      {current.id === 'customer' && (
                        <CustomerStep
                          booking={booking}
                          errors={errors}
                          onChange={setCustomer}
                          onService={setService}
                          onTrap={website => setBooking(held => ({ ...held, website }))}
                        />
                      )}
                      {current.id === 'review' && <ReviewStep booking={booking} onEdit={id => open(stepIndex(id))} />}

                      <div className="booking-foot">
                        {alert && <p role="alert" className="booking-alert">{alert}</p>}
                        {failed && <p role="alert" className="booking-alert">{copy.review.failure} <a href={`mailto:${bookingEmail}`}>{bookingEmail}</a>.</p>}
                        <div className="booking-nav">
                          {step > 0 && (
                            <AppButton variant="outline" className="booking-back" disabled={sending} onClick={() => open(step - 1)}>
                              <HiOutlineArrowLeft aria-hidden="true" />{copy.back}
                            </AppButton>
                          )}
                          {current.id === 'review' ? (
                            <AppButton className="booking-next" disabled={sending} onClick={submit}>
                              {sending ? <><span aria-hidden="true" className="booking-spinner" />{copy.review.sending}</> : <>{copy.review.submit}<HiOutlineCheck aria-hidden="true" /></>}
                            </AppButton>
                          ) : (
                            <AppButton className="booking-next" onClick={next}>{copy.next}<HiOutlineArrowRight aria-hidden="true" /></AppButton>
                          )}
                        </div>
                        {current.id === 'review' && (
                          <p className="booking-note">{copy.review.privacy.before} <Link to={copy.review.privacy.to}>{copy.review.privacy.label}</Link>.</p>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <BookingSummary booking={booking} />
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}
