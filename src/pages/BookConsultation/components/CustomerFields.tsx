import AppInput, { inputClassName } from '../../../components/common/AppInput'
import { cn } from '../../../utils/cn'
import { customerFields, type CustomerDetails, type CustomerFieldName } from '../BookConsultation.data'
import BookingField, { invalidProps } from './BookingField'

export type CustomerErrors = Partial<Record<CustomerFieldName, string>>
export const customerFieldId = (name: CustomerFieldName) => `booking-${name}`

interface CustomerFieldsProps {
  values: CustomerDetails
  errors: CustomerErrors
  /** What the field no person sees holds. */
  website: string
  onChange: (name: CustomerFieldName, value: string) => void
  onTrap: (value: string) => void
}

/** The first part of the form: who is asking, and, if they wish, what the project is. */
export default function CustomerFields({ values, errors, website, onChange, onTrap }: CustomerFieldsProps) {
  return (
    <div className="booking-fields">
      {customerFields.map(field => {
        const id = customerFieldId(field.name)
        const error = errors[field.name]
        const control = { id, name: field.name, value: values[field.name], required: !field.optional, maxLength: field.maxLength, placeholder: field.placeholder, ...invalidProps(id, error) }
        return (
          <BookingField key={field.name} id={id} label={field.label} optional={field.optional} wide={field.wide} error={error}>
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
          </BookingField>
        )
      })}
      {/* Out of sight and out of the keyboard's way: only software that fills in every field writes here, and the server refuses it. */}
      <div className="booking-trap" aria-hidden="true">
        <label htmlFor="booking-website">Website</label>
        <input id="booking-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={event => onTrap(event.target.value)} />
      </div>
    </div>
  )
}
