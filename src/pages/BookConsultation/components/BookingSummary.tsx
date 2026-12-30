import { copy } from '../BookConsultation.data'
import { describeBooking, type Booking } from './bookingDetails'

/** What has been chosen so far, beside the steps on a wide screen. */
export default function BookingSummary({ booking }: { booking: Booking }) {
  const { service, office, date, time, zone } = describeBooking(booking)
  const rows = [
    ['Service', service],
    ['Office', office],
    ['Length', copy.minutes(booking.duration)],
    ['Date', date],
    ['Time', time && `${time}, ${zone}`],
  ] as const
  return (
    <aside className="booking-summary" aria-label={copy.summary.title}>
      <p className="booking-tag">{copy.summary.title}</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className={value ? 'is-set' : undefined}>
            <dt>{label}</dt>
            <dd>{value ?? copy.summary.empty}</dd>
          </div>
        ))}
      </dl>
      <p className="booking-summary-note">{copy.summary.note}</p>
    </aside>
  )
}
