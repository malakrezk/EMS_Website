import { useState } from 'react'
import { HiOutlineMinus, HiOutlinePlus } from 'react-icons/hi2'
import { cn } from '../../utils/cn'
import './ProductCatalog.css'

interface QuantityStepperProps {
  value: number
  onChange: (value: number) => void
  /** What is being counted, for the controls' labels: "Increase CPU 1510". */
  label: string
  min?: number
  max?: number
  className?: string
}

/** A quantity that can be stepped or typed. A typed figure counts once it is a whole number within range; until then the last one stands. */
export default function QuantityStepper({ value, onChange, label, min = 1, max = 9999, className }: QuantityStepperProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const set = (next: number) => { if (Number.isSafeInteger(next) && next >= min && next <= max) onChange(next) }

  return (
    <div className={cn('quantity-stepper', className)}>
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>
        <HiOutlineMinus aria-hidden="true" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        aria-label={`Quantity of ${label}`}
        value={draft ?? value}
        onChange={event => { setDraft(event.target.value); set(Number(event.target.value)) }}
        onBlur={() => setDraft(null)}
      />
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => set(value + 1)}>
        <HiOutlinePlus aria-hidden="true" />
      </button>
    </div>
  )
}
