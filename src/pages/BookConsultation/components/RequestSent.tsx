import { useEffect, useRef } from 'react'
import AppButton from '../../../components/common/AppButton'
import type { ConsultationReceipt } from '../../../services/consultationService'
import { copy } from '../BookConsultation.data'
import { describeBooking, type Booking } from './bookingDetails'

interface RequestSentProps {
  booking: Booking
  receipt: ConsultationReceipt
  onAgain: () => void
}

/**
 * What the visitor sees once the server has confirmed that the request reached the team. It says "received", never
 * "booked": no appointment exists until the team answers.
 */
export default function RequestSent({ booking, receipt, onAgain }: RequestSentProps) {
  const panel = useRef<HTMLElement>(null)
  // The confirmation takes the focus, so that a screen reader reads it and the keyboard carries on from it.
  useEffect(() => panel.current?.focus({ preventScroll: true }), [])
  const { sent } = copy
  const { service, address, length, date, time } = describeBooking(booking)
  const rows = [['Service', service], ['Where', address], ['Length', length], ['Requested date', date], ['Requested time', time]] as const

  return (
    <section ref={panel} role="status" tabIndex={-1} className="booking-sent booking-glass" aria-labelledby="booking-sent-title">
      <svg viewBox="0 0 56 56" aria-hidden="true" className="booking-sent-mark">
        <circle cx="28" cy="28" r="26" pathLength={1} />
        <path d="M17.5 28.5l7.5 7.5 13.5-15" pathLength={1} />
      </svg>
      <p className="booking-tag">{sent.eyebrow}</p>
      <h2 id="booking-sent-title" className="booking-h2">{sent.title}</h2>
      <p className="booking-copy">{sent.text}</p>

      <dl className="booking-sent-details">
        <div className="is-reference"><dt>{sent.reference}</dt><dd>{receipt.reference}</dd></div>
        {rows.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd dir="auto">{value}</dd></div>)}
      </dl>
      <p className="booking-sent-mail">{receipt.acknowledged ? sent.acknowledged(booking.customer.email.trim()) : sent.unacknowledged(booking.customer.email.trim())}</p>

      <div className="booking-sent-next">
        <h3 className="booking-tag">{sent.nextTitle}</h3>
        <ol>{sent.next.map((line, index) => <li key={line}><span aria-hidden="true">{index + 1}</span>{line}</li>)}</ol>
      </div>

      <div className="booking-sent-actions">
        <AppButton to="/contact">{sent.contact}</AppButton>
        <AppButton variant="outline" onClick={onAgain}>{sent.again}</AppButton>
      </div>
    </section>
  )
}
