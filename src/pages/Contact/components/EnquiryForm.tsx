import { useEffect, useRef, useState, type FormEvent } from 'react'
import { HiOutlineArrowRight, HiOutlineCalendarDays, HiOutlineChevronDown, HiOutlineExclamationCircle } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import AppInput, { inputClassName } from '../../../components/common/AppInput'
import { sendContactMessage, type ContactMessage } from '../../../services/contactService'
import { cn } from '../../../utils/cn'
import { contactEmail, emptyEnquiry, enquiry, enquiryError, enquiryFields, type EnquiryField, type EnquiryFieldName } from '../Contact.data'

type Errors = Partial<Record<EnquiryFieldName, string>>
/** Where the form stands: being filled in, on its way, confirmed by the server, or refused. */
type Status = 'editing' | 'sending' | 'sent' | 'failed'

const fieldId = (name: EnquiryFieldName) => `enquiry-${name}`

interface FieldProps {
  field: EnquiryField
  value: string
  error?: string
  onChange: (name: EnquiryFieldName, value: string) => void
}

/** One field: its label, its control, the line that is drawn under the control while it has focus, and what is wrong with it, if anything. */
function Field({ field, value, error, onChange }: FieldProps) {
  const id = fieldId(field.name)
  const errorId = `${id}-error`
  const control = {
    id,
    name: field.name,
    value,
    required: !field.optional,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  }
  return (
    <div className={cn('contact-field', field.wide && 'is-wide', error && 'is-invalid')}>
      <label htmlFor={id} className="contact-label">{field.label}{field.optional && <span className="contact-optional"> (optional)</span>}</label>
      <div className="contact-control">
        {field.kind === 'text' && <>
          <AppInput
            {...control}
            type={field.type}
            inputMode={field.inputMode}
            autoComplete={field.autoComplete}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            list={field.suggestions ? `${id}-suggestions` : undefined}
            className="contact-input"
            onChange={event => onChange(field.name, event.target.value)}
          />
          {field.suggestions && <datalist id={`${id}-suggestions`}>{field.suggestions.map(option => <option key={option} value={option} />)}</datalist>}
        </>}
        {field.kind === 'select' && <>
          <select {...control} className={cn(inputClassName, 'contact-input')} onChange={event => onChange(field.name, event.target.value)}>
            <option value="" disabled>{field.placeholder}</option>
            {field.options.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
          <HiOutlineChevronDown aria-hidden="true" className="contact-select-arrow" />
        </>}
        {field.kind === 'area' && (
          <textarea
            {...control}
            rows={field.rows}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            className={cn(inputClassName, 'contact-input')}
            onChange={event => onChange(field.name, event.target.value)}
          />
        )}
        <span aria-hidden="true" className="contact-control-line" />
      </div>
      {error && <p id={errorId} className="contact-error"><HiOutlineExclamationCircle aria-hidden="true" />{error}</p>}
    </div>
  )
}

/**
 * The project enquiry form. It checks what was typed before anything is sent, sends once however often the button is pressed, and says
 * that the enquiry has gone only when the server has confirmed it (contactService). If it could not be sent, everything typed stays.
 */
export default function EnquiryForm() {
  const [form, setForm] = useState<ContactMessage>(emptyEnquiry)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>('editing')
  /** The form's height when it was sent, which the confirmation keeps, so that the page below it does not jump. */
  const [sentHeight, setSentHeight] = useState<number>()
  /** Once the visitor has tried to send, each field is checked again as it changes. */
  const attempted = useRef(false)
  /** Set the moment a send begins: a second press finds it set before the button has been redrawn as disabled. */
  const sending = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const sentRef = useRef<HTMLDivElement>(null)
  /** After "Send another enquiry", the first field takes the focus once the form is back. */
  const refocus = useRef(false)

  // The confirmation takes the focus, so that a screen reader reads it and the keyboard carries on from it.
  useEffect(() => {
    if (status === 'sent') sentRef.current?.focus({ preventScroll: true })
    else if (status === 'editing' && refocus.current) {
      refocus.current = false
      formRef.current?.querySelector<HTMLElement>(`#${fieldId(enquiryFields[0].name)}`)?.focus({ preventScroll: true })
    }
  }, [status])

  const change = (name: EnquiryFieldName, value: string) => {
    setForm(current => ({ ...current, [name]: value }))
    if (attempted.current) setErrors(current => ({ ...current, [name]: enquiryError(name, value) }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending.current) return

    attempted.current = true
    const found: Errors = {}
    for (const { name } of enquiryFields) {
      const error = enquiryError(name, form[name])
      if (error) found[name] = error
    }
    setErrors(found)
    const firstInvalid = enquiryFields.find(({ name }) => found[name])
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${fieldId(firstInvalid.name)}`)?.focus()
      return
    }

    sending.current = true
    setStatus('sending')
    const message: ContactMessage = { ...form }
    // The spaces around each answer are dropped.
    for (const { name } of enquiryFields) message[name] = form[name].trim()
    try {
      await sendContactMessage(message)
      setSentHeight(formRef.current?.offsetHeight)
      setStatus('sent')
    } catch {
      setStatus('failed')
    } finally {
      sending.current = false
    }
  }

  const startAgain = () => {
    attempted.current = false
    refocus.current = true
    setForm(emptyEnquiry)
    setErrors({})
    setStatus('editing')
  }

  if (status === 'sent') {
    const { success } = enquiry
    return (
      <div ref={sentRef} role="status" tabIndex={-1} className="contact-sent" style={{ minHeight: sentHeight }}>
        <svg viewBox="0 0 56 56" aria-hidden="true" className="contact-sent-mark">
          <circle cx="28" cy="28" r="26" pathLength={1} />
          <path d="M17.5 28.5l7.5 7.5 13.5-15" pathLength={1} />
        </svg>
        <h3 className="contact-h3">{success.title}</h3>
        <p className="contact-copy">{success.text}</p>
        <AppButton variant="outline" onClick={startAgain}>{success.again}</AppButton>
      </div>
    )
  }

  const isSending = status === 'sending'
  const invalid = Object.values(errors).some(Boolean)
  return (
    <form ref={formRef} noValidate aria-label={enquiry.formTitle} aria-busy={isSending} className="contact-form" onSubmit={submit}>
      <div className="contact-fields">
        {enquiryFields.map(field => <Field key={field.name} field={field} value={form[field.name]} error={errors[field.name]} onChange={change} />)}
      </div>

      <div className="contact-form-foot">
        {invalid && <p role="alert" className="contact-form-alert">{enquiry.invalid}</p>}
        {status === 'failed' && !invalid && (
          <p role="alert" className="contact-form-alert">
            {enquiry.failure} <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
          </p>
        )}
        {/* The two ways on: send the enquiry, or book a consultation instead. */}
        <div className="contact-form-actions">
          <AppButton type="submit" disabled={isSending} className="contact-submit">
            {isSending ? <><span aria-hidden="true" className="contact-spinner" />{enquiry.sending}</> : <>{enquiry.submit}<HiOutlineArrowRight aria-hidden="true" /></>}
          </AppButton>
          <AppButton variant="outline" to={enquiry.booking.to} className="contact-book"><HiOutlineCalendarDays aria-hidden="true" />{enquiry.booking.label}</AppButton>
        </div>
        <p className="contact-form-note">{enquiry.privacy.before} <Link to={enquiry.privacy.to}>{enquiry.privacy.label}</Link>.</p>
      </div>
    </form>
  )
}
