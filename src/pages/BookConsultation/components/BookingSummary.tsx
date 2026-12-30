import { copy } from '../BookConsultation.data'
import { describeBooking, type Booking } from './bookingDetails'

/** What has been chosen so far, beside the form on a wide screen, where it stays in sight as the form is filled in. */
export default function BookingSummary({ booking }: { booking: Booking }) {
  const { service, where, length, date, time } = describeBooking(booking)
  const rows = [['Service', service], ['Where', where], ['Length', length], ['Date', date], ['Time', time]] as const
  return (
    <aside className="booking-summary booking-glass" aria-label={copy.summary.title}>
      <p className="booking-tag">{copy.summary.title}</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className={value ? 'is-set' : undefined}>
            <dt>{label}</dt>
            <dd dir="auto">{value ?? copy.summary.empty}</dd>
          </div>
        ))}
      </dl>
      <p className="booking-summary-note">{copy.summary.note}</p>
    </aside>
  )
}
