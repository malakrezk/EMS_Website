import { HiCheck } from 'react-icons/hi2'
import { cn } from '../../../utils/cn'
import { copy, steps } from '../BookConsultation.data'

interface BookingProgressProps {
  /** The step that is open, counted from 0. */
  current: number
  /** Whether a step can be opened from here: one already passed, or one reached before with everything before it still in order. */
  canOpen: (index: number) => boolean
  onOpen: (index: number) => void
}

/** The four steps of a request as a line that fills as they are passed. A step already reached is a button back to it. */
export default function BookingProgress({ current, canOpen, onOpen }: BookingProgressProps) {
  return (
    <nav aria-label={copy.progressLabel} className="booking-progress">
      <span aria-hidden="true" className="booking-progress-track"><span style={{ transform: `scaleX(${current / (steps.length - 1)})` }} /></span>
      <ol>
        {steps.map(({ id, label }, index) => {
          const done = index < current
          const body = <>
            <span className="booking-progress-mark">{done ? <HiCheck aria-hidden="true" /> : index + 1}</span>
            <span className="booking-progress-label">{label}</span>
            {done && <span className="sr-only"> (completed)</span>}
          </>
          return (
            <li key={id} className={cn('booking-progress-step', done && 'is-done', index === current && 'is-current')}>
              {index !== current && canOpen(index)
                ? <button type="button" onClick={() => onOpen(index)}>{body}</button>
                : <span aria-current={index === current ? 'step' : undefined}>{body}</span>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
