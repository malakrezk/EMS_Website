import type { ReactNode } from 'react'
import { HiOutlineExclamationCircle } from 'react-icons/hi2'
import { cn } from '../../../utils/cn'

const errorId = (id: string) => `${id}-error`

/** What a control says of itself while something is wrong with it: that it is, and where the reason is written. */
export const invalidProps = (id: string, error?: string) => ({ 'aria-invalid': error ? true as const : undefined, 'aria-describedby': error ? errorId(id) : undefined })

interface BookingFieldProps {
  /** The id of the control the label is for. */
  id: string
  label: string
  /** A field the visitor may leave empty says so beside its label. */
  optional?: boolean
  error?: string
  /** Takes the full width of the form where it has two columns. */
  wide?: boolean
  /** The control itself: an input, a list or a text area. */
  children: ReactNode
}

/** One field of the form: its label, its control, the line of light drawn under the control while it has the focus, and what is wrong with it, if anything. */
export default function BookingField({ id, label, optional, error, wide, children }: BookingFieldProps) {
  return (
    <div className={cn('booking-field', wide && 'is-wide', error && 'is-invalid')}>
      <label htmlFor={id} className="booking-label">{label}{optional && <span className="booking-optional"> (optional)</span>}</label>
      <div className="booking-control">
        {children}
        <span aria-hidden="true" className="booking-control-line" />
      </div>
      {error && <p id={errorId(id)} className="booking-error"><HiOutlineExclamationCircle aria-hidden="true" />{error}</p>}
    </div>
  )
}
