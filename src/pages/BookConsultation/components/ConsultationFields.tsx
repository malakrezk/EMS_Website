import { useId } from 'react'
import { HiOutlineArrowTopRightOnSquare, HiOutlineChevronDown, HiOutlineMapPin } from 'react-icons/hi2'
import { durationLabel } from '../../../../api/_lib/consultationRules.js'
import AppInput, { inputClassName } from '../../../components/common/AppInput'
import { cn } from '../../../utils/cn'
import { OTHER_SERVICE, copy, durations, place, services } from '../BookConsultation.data'
import BookingField, { invalidProps } from './BookingField'
import type { Booking } from './bookingDetails'

export const serviceFieldId = 'booking-service'
export const otherServiceFieldId = 'booking-other-service'

interface ConsultationFieldsProps {
  booking: Booking
  errors: { service?: string; otherService?: string }
  onService: (serviceId: string) => void
  onOtherService: (text: string) => void
  onDuration: (duration: number) => void
}

/**
 * The second part of the form: what the consultation is about, chosen from the list or written in the visitor's own
 * words, how long it lasts, and where it is held. The place is not a choice: consultations are held at one office.
 */
export default function ConsultationFields({ booking, errors, onService, onOtherService, onDuration }: ConsultationFieldsProps) {
  const lengthId = useId()
  const { service } = copy
  return (
    <div className="booking-consultation">
      <div className="booking-fields">
        <div className="booking-service">
          <BookingField id={serviceFieldId} label={service.label} error={errors.service}>
            <select
              id={serviceFieldId}
              name="service"
              required
              value={booking.serviceId}
              className={cn(inputClassName, 'booking-input', !booking.serviceId && 'is-empty')}
              onChange={event => onService(event.target.value)}
              {...invalidProps(serviceFieldId, errors.service)}
            >
              <option value="" disabled>{service.placeholder}</option>
              {services.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
            <HiOutlineChevronDown aria-hidden="true" className="booking-select-arrow" />
          </BookingField>

          {/* Asked for only when none of the listed services is the one. */}
          {booking.serviceId === OTHER_SERVICE && (
            <BookingField id={otherServiceFieldId} label={service.otherLabel} error={errors.otherService}>
              <AppInput
                id={otherServiceFieldId}
                name="otherService"
                type="text"
                required
                autoComplete="off"
                maxLength={service.otherMax}
                placeholder={service.otherPlaceholder}
                value={booking.otherService}
                className="booking-input"
                onChange={event => onOtherService(event.target.value)}
                {...invalidProps(otherServiceFieldId, errors.otherService)}
              />
            </BookingField>
          )}
        </div>

        <div className="booking-field">
          <p id={lengthId} className="booking-label">{copy.durationLegend}</p>
          <div role="radiogroup" aria-labelledby={lengthId} className="booking-choices">
            {durations.map(duration => (
              <label key={duration} className={cn('booking-choice', booking.duration === duration && 'is-selected')}>
                <input type="radio" name="booking-duration" value={duration} checked={booking.duration === duration} onChange={() => onDuration(duration)} />
                <span>{durationLabel(duration)}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="booking-place">
        <span aria-hidden="true" className="booking-place-pin"><HiOutlineMapPin /></span>
        <div className="booking-place-text">
          <p className="booking-label">{copy.placeLabel}</p>
          <p className="booking-place-name">
            {place.flag && <img src={place.flag} alt="" width={28} height={19} />}
            {place.name}, {place.city}
          </p>
          <address className="booking-place-address">{place.address}</address>
          <p className="booking-place-note">{copy.placeNote}</p>
        </div>
        {place.directions && (
          <a href={place.directions.href} target="_blank" rel="noopener noreferrer" className="booking-place-link">
            {place.directions.label}<HiOutlineArrowTopRightOnSquare aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </div>
  )
}
