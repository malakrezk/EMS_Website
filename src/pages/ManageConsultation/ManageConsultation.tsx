import { useEffect, useRef, useState } from 'react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { useSearchParams } from 'react-router-dom'
import { findOffice, findService, isRequestable } from '../../../api/_lib/consultationRules.js'
import '../../components/booking/Booking.css'
import SchedulePicker from '../../components/booking/SchedulePicker'
import { formatLongDay, formatTimeRange, useNow, zoneLabel } from '../../components/booking/bookingTime'
import AppButton from '../../components/common/AppButton'
import Container from '../../components/layout/Container'
import { usePageMeta } from '../../hooks/usePageMeta'
import { cancelConsultation, ConsultationError, rescheduleConsultation, viewConsultation, type ConsultationProblem, type ManagedConsultation } from '../../services/consultationService'
import './ManageConsultation.css'
import { bookingEmail, bookingPath, copy, pageMeta } from './ManageConsultation.data'

/** Where the page stands: reading the link, showing the request, choosing a new time, asking whether to cancel, or done. */
type View = 'loading' | 'ready' | 'choosing' | 'cancelling' | 'cancelled' | 'rescheduled' | ConsultationProblem

/**
 * The page a customer reaches from the links in their acknowledgement email: it shows the request the link was made for
 * and passes a cancellation or a new time to the EMS team. The link holds the request, sealed by the server
 * (api/manage-consultation.js); nothing is shown or changed unless the server accepts it.
 */
export default function ManageConsultation() {
  usePageMeta({ ...pageMeta, noindex: true })
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const wantsNewTime = params.get('change') === 'time'
  const now = useNow()
  const [view, setView] = useState<View>(token ? 'loading' : 'link')
  const [booking, setBooking] = useState<ManagedConsultation>()
  const [timeZone, setTimeZone] = useState('')
  const [start, setStart] = useState<number | null>(null)
  const [alert, setAlert] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState(false)
  const [mailed, setMailed] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const busy = useRef(false)
  const panel = useRef<HTMLDivElement>(null)
  const settled = useRef(false)

  useEffect(() => {
    if (!token) return
    let current = true
    setView('loading')
    viewConsultation(token).then(found => {
      if (!current) return
      setBooking(found)
      setTimeZone(found.timeZone)
      setView(found.past ? 'past' : wantsNewTime ? 'choosing' : 'ready')
    }, (error: unknown) => {
      if (current) setView(error instanceof ConsultationError ? error.problem : 'failed')
    })
    return () => { current = false }
  }, [token, wantsNewTime, attempt])

  // Each new state after the first is read out and takes the focus.
  useEffect(() => {
    if (view === 'loading') return
    if (settled.current) panel.current?.focus({ preventScroll: true })
    settled.current = true
  }, [view])

  /** Sends a change to the server once, however often the button is pressed, and says what became of it. */
  const send = async (change: () => Promise<{ acknowledged: boolean }>, done: View) => {
    if (busy.current) return
    busy.current = true
    setSending(true)
    setFailed(false)
    setAlert(undefined)
    try {
      const { acknowledged } = await change()
      setMailed(acknowledged)
      setView(done)
    } catch (error) {
      const problem = error instanceof ConsultationError ? error.problem : 'failed'
      if (problem === 'time') {
        setStart(null)
        setAlert(copy.timeGone)
      } else if (problem === 'failed') setFailed(true)
      else setView(problem)
    } finally {
      busy.current = false
      setSending(false)
    }
  }
  const sendNewTime = () => {
    if (!booking || start === null || !isRequestable(booking.officeId, start, booking.duration, now)) {
      setAlert(copy.missing)
      return
    }
    void send(() => rescheduleConsultation(token, start, timeZone), 'rescheduled')
  }

  const office = booking && findOffice(booking.officeId)
  const shownStart = view === 'rescheduled' && start !== null ? start : booking?.start
  const shownZone = view === 'rescheduled' ? timeZone : booking?.timeZone
  const details = booking && shownStart !== undefined && shownZone && (
    <dl className="booking-sent-details">
      <div className="is-reference"><dt>Reference</dt><dd>{booking.reference}</dd></div>
      <div><dt>Service</dt><dd>{findService(booking.serviceId)?.label}</dd></div>
      {office && <div><dt>Office</dt><dd>{office.city}, {office.country}</dd></div>}
      <div><dt>Requested date</dt><dd>{formatLongDay(shownStart, shownZone)}</dd></div>
      <div><dt>Requested time</dt><dd>{formatTimeRange(shownStart, booking.duration, shownZone)}, {zoneLabel(shownZone, shownStart)}</dd></div>
    </dl>
  )
  const failure = failed && <p role="alert" className="booking-alert">{copy.failure} <a href={`mailto:${bookingEmail}`}>{bookingEmail}</a>.</p>
  const message = (title: string, text: string) => <>
    <h1 className="booking-h2">{title}</h1>
    <p className="booking-copy">{text}</p>
  </>
  const wayOn = (
    <div className="booking-sent-actions">
      <AppButton to={bookingPath}>{copy.book}<HiOutlineArrowRight aria-hidden="true" /></AppButton>
      <AppButton variant="outline" to="/contact">{copy.contact}</AppButton>
    </div>
  )

  return (
    <div className="booking-page booking-manage">
      <Container>
        <div ref={panel} tabIndex={-1} className="booking-manage-panel" aria-busy={view === 'loading' || sending}>
          <p className="booking-tag">{copy.eyebrow}</p>

          {view === 'loading' && <p role="status" className="booking-copy">{copy.loading}</p>}

          {view === 'link' && <>{message(copy.invalid.title, copy.invalid.text)}<p className="booking-copy"><a href={`mailto:${bookingEmail}`} className="booking-link">{bookingEmail}</a></p>{wayOn}</>}
          {view === 'past' && <>{message(copy.past.title, copy.past.text)}{details}{wayOn}</>}
          {view === 'failed' && <>
            {message(copy.unavailable.title, copy.unavailable.text)}
            <p className="booking-copy"><a href={`mailto:${bookingEmail}`} className="booking-link">{bookingEmail}</a></p>
            <div className="booking-sent-actions"><AppButton onClick={() => setAttempt(count => count + 1)}>{copy.unavailable.retry}</AppButton></div>
          </>}

          {view === 'ready' && <>
            {message(copy.title, copy.text)}
            {details}
            <p className="booking-sent-mail">{copy.status}</p>
            {failure}
            <div className="booking-sent-actions">
              <AppButton onClick={() => { setAlert(undefined); setFailed(false); setView('choosing') }}>{copy.reschedule}</AppButton>
              <AppButton variant="outline" onClick={() => { setFailed(false); setView('cancelling') }}>{copy.cancel}</AppButton>
            </div>
          </>}

          {view === 'cancelling' && <>
            {message(copy.confirmCancel.title, copy.confirmCancel.text)}
            {details}
            {failure}
            <div className="booking-sent-actions">
              <AppButton disabled={sending} onClick={() => void send(() => cancelConsultation(token), 'cancelled')}>
                {sending ? <><span aria-hidden="true" className="booking-spinner" />{copy.sending}</> : copy.confirmCancel.yes}
              </AppButton>
              <AppButton variant="outline" disabled={sending} onClick={() => setView('ready')}>{copy.keep}</AppButton>
            </div>
          </>}

          {view === 'choosing' && booking && <>
            {message(copy.chooseTitle, copy.chooseText)}
            <div className="booking-manage-picker">
              <SchedulePicker
                officeId={booking.officeId}
                duration={booking.duration}
                timeZone={timeZone}
                start={start}
                now={now}
                taken={booking.start}
                onTimeZoneChange={setTimeZone}
                onStartChange={chosen => { setStart(chosen); setAlert(undefined) }}
              />
            </div>
            {alert && <p role="alert" className="booking-alert">{alert}</p>}
            {failure}
            <div className="booking-sent-actions">
              <AppButton disabled={sending} onClick={sendNewTime}>
                {sending ? <><span aria-hidden="true" className="booking-spinner" />{copy.sending}</> : <>{copy.send}<HiOutlineArrowRight aria-hidden="true" /></>}
              </AppButton>
              <AppButton variant="outline" disabled={sending} onClick={() => setView('ready')}>{copy.keep}</AppButton>
            </div>
          </>}

          {(view === 'cancelled' || view === 'rescheduled') && <>
            <svg viewBox="0 0 56 56" aria-hidden="true" className="booking-sent-mark">
              <circle cx="28" cy="28" r="26" pathLength={1} />
              <path d="M17.5 28.5l7.5 7.5 13.5-15" pathLength={1} />
            </svg>
            {message(copy[view].title, copy[view].text)}
            {details}
            <p className="booking-sent-mail">{mailed ? copy.mailed : copy.notMailed}</p>
            {wayOn}
          </>}
        </div>
      </Container>
    </div>
  )
}
