import type { ConsultationOffice } from '../../../../api/_lib/consultationRules.js'
import { cn } from '../../../utils/cn'
import { copy, durations, offices, services } from '../BookConsultation.data'
import type { Booking } from './bookingDetails'

interface DetailsStepProps {
  booking: Booking
  onService: (serviceId: string) => void
  onOffice: (officeId: ConsultationOffice['id']) => void
  onDuration: (duration: number) => void
}

/** Step one: what the consultation is about, which office it is with and how long it lasts. */
export default function DetailsStep({ booking, onService, onOffice, onDuration }: DetailsStepProps) {
  return (
    <div className="booking-details">
      <fieldset className="booking-group">
        <legend className="booking-label">{copy.serviceLegend}</legend>
        <div className="booking-options is-services">
          {services.map(({ id, label, icon: Icon }, index) => (
            <label key={id} className={cn('booking-option', booking.serviceId === id && 'is-selected')} style={{ animationDelay: `${index * 30}ms` }}>
              <input type="radio" name="booking-service" value={id} checked={booking.serviceId === id} onChange={() => onService(id)} />
              <Icon aria-hidden="true" className="booking-option-icon" />
              <span className="booking-option-name">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="booking-group">
        <legend className="booking-label">{copy.officeLegend}</legend>
        <div className="booking-options is-offices">
          {offices.map(({ id, country, city, flag }) => (
            <label key={id} className={cn('booking-option', booking.officeId === id && 'is-selected')}>
              <input type="radio" name="booking-office" value={id} checked={booking.officeId === id} onChange={() => onOffice(id)} />
              {flag && <img src={flag} alt="" width={28} height={19} className="booking-option-flag" />}
              <span className="booking-option-name">{country}<span className="booking-option-note">{city}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="booking-group">
        <legend className="booking-label">{copy.durationLegend}</legend>
        <div className="booking-options is-durations">
          {durations.map(duration => (
            <label key={duration} className={cn('booking-option', booking.duration === duration && 'is-selected')}>
              <input type="radio" name="booking-duration" value={duration} checked={booking.duration === duration} onChange={() => onDuration(duration)} />
              <span className="booking-option-name">{copy.minutes(duration)}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
