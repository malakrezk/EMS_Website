import { Fragment } from 'react'
import { HiOutlineChevronDown, HiOutlineExclamationCircle } from 'react-icons/hi2'
import AppInput, { inputClassName } from '../../../components/common/AppInput'
import { cn } from '../../../utils/cn'
import { customerFields, serviceFieldAfter, serviceFieldLabel, services, type CustomerField, type CustomerFieldName } from '../BookConsultation.data'
import type { Booking } from './bookingDetails'

export type CustomerErrors = Partial<Record<CustomerFieldName, string>>
export const customerFieldId = (name: CustomerFieldName) => `booking-${name}`

interface FieldProps {
  field: CustomerField
  index: number
  value: string
  error?: string
  onChange: (name: CustomerFieldName, value: string) => void
}

/** One field: its label, its control, the line drawn under the control while it has focus, and what is wrong with it, if anything. */
function Field({ field, index, value, error, onChange }: FieldProps) {
  const id = customerFieldId(field.name)
  const errorId = `${id}-error`
  const control = {
    id,
    name: field.name,
    value,
    required: !field.optional,
    maxLength: field.maxLength,
    placeholder: field.placeholder,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  }
  return (
    <div className={cn('booking-field', field.wide && 'is-wide', error && 'is-invalid')} style={{ animationDelay: `${index * 45}ms` }}>
      <label htmlFor={id} className="booking-label">{field.label}{field.optional && <span className="booking-optional"> (optional)</span>}</label>
      <div className="booking-control">
        {field.kind === 'text' ? <>
          <AppInput
            {...control}
            type={field.type}
            inputMode={field.inputMode}
            autoComplete={field.autoComplete}
            list={field.suggestions ? `${id}-suggestions` : undefined}
            className="booking-input"
            onChange={event => onChange(field.name, event.target.value)}
          />
          {field.suggestions && <datalist id={`${id}-suggestions`}>{field.suggestions.map(option => <option key={option} value={option} />)}</datalist>}
        </> : (
          <textarea {...control} rows={field.rows} className={cn(inputClassName, 'booking-input')} onChange={event => onChange(field.name, event.target.value)} />
        )}
        <span aria-hidden="true" className="booking-control-line" />
      </div>
      {error && <p id={errorId} className="booking-error"><HiOutlineExclamationCircle aria-hidden="true" />{error}</p>}
    </div>
  )
}

interface CustomerStepProps {
  booking: Booking
  errors: CustomerErrors
  onChange: (name: CustomerFieldName, value: string) => void
  onService: (serviceId: string) => void
  onTrap: (value: string) => void
}

/** Step three: who is asking, and what the project is. The service chosen in step one is shown here and can still be changed. */
export default function CustomerStep({ booking, errors, onChange, onService, onTrap }: CustomerStepProps) {
  return (
    <div className="booking-fields">
      {customerFields.map((field, index) => (
        <Fragment key={field.name}>
          <Field field={field} index={index} value={booking.customer[field.name]} error={errors[field.name]} onChange={onChange} />
          {field.name === serviceFieldAfter && (
            <div className="booking-field" style={{ animationDelay: `${(index + 1) * 45}ms` }}>
              <label htmlFor="booking-service-field" className="booking-label">{serviceFieldLabel}</label>
              <div className="booking-control">
                <select id="booking-service-field" value={booking.serviceId} className={cn(inputClassName, 'booking-input')} onChange={event => onService(event.target.value)}>
                  {services.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select>
                <HiOutlineChevronDown aria-hidden="true" className="booking-select-arrow" />
                <span aria-hidden="true" className="booking-control-line" />
              </div>
            </div>
          )}
        </Fragment>
      ))}
      {/* Out of sight and out of the keyboard's way: only software that fills in every field writes here, and the server refuses it. */}
      <div className="booking-trap" aria-hidden="true">
        <label htmlFor="booking-website">Website</label>
        <input id="booking-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={booking.website} onChange={event => onTrap(event.target.value)} />
      </div>
    </div>
  )
}
