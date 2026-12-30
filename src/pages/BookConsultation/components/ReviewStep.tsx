import { HiOutlinePencilSquare } from 'react-icons/hi2'
import { copy, customerFields, steps, type StepId } from '../BookConsultation.data'
import { describeBooking, type Booking } from './bookingDetails'

interface ReviewStepProps {
  booking: Booking
  /** Opens one of the earlier steps, to change what it holds. */
  onEdit: (step: StepId) => void
}

/** Step four: everything that will be sent, each part with a way back to change it. */
export default function ReviewStep({ booking, onEdit }: ReviewStepProps) {
  const { service, office, date, time, zone, officeTime } = describeBooking(booking)
  const sections: { id: keyof typeof copy.review.sections; rows: (readonly [string, string | undefined])[] }[] = [
    { id: 'details', rows: [['Service', service], ['Office', office], ['Length', copy.minutes(booking.duration)]] },
    { id: 'schedule', rows: [['Date', date], ['Time', time], ['Time zone', zone], [copy.review.officeTime, officeTime]] },
    { id: 'customer', rows: customerFields.map(({ name, label }) => [label, booking.customer[name].trim() || undefined] as const) },
  ]
  return (
    <div className="booking-review">
      {sections.map(({ id, rows }) => {
        const title = copy.review.sections[id]
        return (
          <section key={id} className="booking-review-part" aria-label={title}>
            <header>
              <h3 className="booking-tag">{title}</h3>
              <button type="button" className="booking-edit" onClick={() => onEdit(id)} aria-label={`${copy.edit}: ${steps.find(step => step.id === id)?.label}`}>
                <HiOutlinePencilSquare aria-hidden="true" />{copy.edit}
              </button>
            </header>
            <dl>
              {rows.map(([label, value]) => value && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )
      })}
      <p className="booking-notice">{copy.review.notice}</p>
    </div>
  )
}
