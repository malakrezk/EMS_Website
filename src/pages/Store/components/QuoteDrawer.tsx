import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineCheckCircle,
  HiOutlineClipboardDocumentList,
  HiOutlineTrash,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import CustomerField from '../../../components/store/CustomerField'
import ProductImage from '../../../components/store/ProductImage'
import QuantityStepper from '../../../components/store/QuantityStepper'
import { useCart } from '../../../context/CartContext'
import { quoteFields } from '../../../data/customerFields'
import { useModal } from '../../../hooks/useModal'
import { sendOrder } from '../../../services/orderService'
import { transitions } from '../../../theme/transitions'
import type { OrderRequest } from '../../../types/store.types'
import { cn } from '../../../utils/cn'

interface QuoteDrawerProps {
  open: boolean
  onClose: () => void
  /** Close the drawer and take the visitor to the catalogue. */
  onBrowse: () => void
}

type Step = 'items' | 'details' | 'sent'

const steps: { id: Step; label: string }[] = [
  { id: 'items', label: 'Items' },
  { id: 'details', label: 'Your details' },
  { id: 'sent', label: 'Sent' },
]
const titles: Record<Step, string> = {
  items: 'Review your quote list',
  details: 'Where should we send the quotation?',
  sent: 'Quotation Request Received!',
}
const blankCustomer = { firstName: '', lastName: '', email: '', phone: '', company: '', address: '', notes: '' }
const units = (count: number) => `${count} ${count === 1 ? 'unit' : 'units'}`
const productsOf = (count: number) => `${count} ${count === 1 ? 'product' : 'products'}`

/**
 * The quotation request, in a drawer over the catalogue. The visitor reviews what is on the quote list and sets each quantity, gives the
 * details the quotation goes to, and sends one request for everything. It goes out through the same order service as the order page, so
 * the list is cleared only once the service confirms it; a failure is said plainly and everything stays as it was, ready to send again.
 */
export default function QuoteDrawer({ open, onClose, onBrowse }: QuoteDrawerProps) {
  const { items, itemCount, updateQuantity, removeFromCart, clearCart } = useCart()
  const [step, setStep] = useState<Step>('items')
  const [customer, setCustomer] = useState(blankCustomer)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sent, setSent] = useState<OrderRequest | null>(null)
  const reducedMotion = useReducedMotion()
  const drawerRef = useModal(onClose, open)
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = useRef<Step>('items')

  // The details cannot be reached, or stayed on, with nothing to ask for.
  const view: Step = step === 'details' && items.length === 0 ? 'items' : step

  // Moving between steps takes the focus to the new step's heading, so it is read out and the keyboard starts from its top.
  useEffect(() => {
    if (shown.current === view) return
    shown.current = view
    if (open) heading.current?.focus({ preventScroll: true })
  }, [view, open])

  // A request that has been sent and seen is finished: the drawer opens next on a fresh list.
  const reset = () => {
    if (step !== 'sent') return
    setStep('items')
    setSent(null)
    setCustomer(blankCustomer)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting || items.length === 0) return
    setIsSubmitting(true)
    setSubmitError('')

    const payload: OrderRequest = {
      orderNumber: `EMS-${Math.floor(100000 + Math.random() * 900000)}`,
      customer,
      items: [...items],
      totalQuantity: itemCount,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    }

    try {
      await sendOrder(payload)
      setSent(payload)
      clearCart()
      setStep('sent')
    } catch {
      setSubmitError('Your request could not be sent. Please try again. Your selected items have been kept.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const field = (name: keyof typeof quoteFields) => (
    <CustomerField variant="quote" field={quoteFields[name]} value={customer[name]} onChange={value => setCustomer(current => ({ ...current, [name]: value }))} />
  )
  const slide = reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }

  return createPortal(
    <AnimatePresence onExitComplete={reset}>
      {open && (
        <motion.div
          key="quote"
          className="quote-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: .25 }}
          onClick={onClose}
        >
          <motion.aside
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-drawer-title"
            onClick={event => event.stopPropagation()}
            initial={reducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: .45, ease: transitions.reveal }}
            className="quote-drawer"
          >
            <header className="quote-drawer-head">
              <button type="button" onClick={onClose} aria-label="Close quotation request" className="quote-drawer-close">
                <HiOutlineXMark aria-hidden="true" />
              </button>
              <p className="store-eyebrow">Quotation request</p>
              <h2 id="quote-drawer-title" ref={heading} tabIndex={-1} className="quote-drawer-title">{titles[view]}</h2>
              <ol className="quote-steps" aria-label="Steps of the request">
                {steps.map((entry, index) => (
                  <li
                    key={entry.id}
                    aria-current={entry.id === view ? 'step' : undefined}
                    className={cn(steps.findIndex(candidate => candidate.id === view) > index && 'is-done')}
                  >
                    <span aria-hidden="true">{index + 1}</span>
                    {entry.label}
                  </li>
                ))}
              </ol>
            </header>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                className="quote-drawer-view"
                initial={slide}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
                transition={{ duration: .22, ease: 'easeOut' }}
              >
                {view === 'items' && items.length === 0 && (
                  <div className="quote-drawer-body">
                    <div className="quote-empty">
                      <span className="quote-empty-mark"><HiOutlineClipboardDocumentList aria-hidden="true" /></span>
                      <p className="mt-5 text-lg font-semibold text-white">Your quote list is empty</p>
                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Add products from the catalogue, set the quantities here, and send one request for all of them.
                      </p>
                      <AppButton variant="brand" type="button" onClick={onBrowse} className="quote-action mt-6">
                        Browse products
                      </AppButton>
                      <p className="mt-5 text-xs leading-5 text-slate-500">
                        Special-order items are available on request. <Link to="/contact" className="font-semibold text-paint-blue-48 hover:text-white">Contact EMS</Link>
                      </p>
                    </div>
                  </div>
                )}

                {view === 'items' && items.length > 0 && (
                  <>
                    <div className="quote-drawer-body">
                      <ul className="quote-items">
                        <AnimatePresence initial={false}>
                          {items.map(item => (
                            <motion.li
                              key={item.id}
                              layout={reducedMotion ? false : 'position'}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
                              transition={{ duration: .25 }}
                              className="quote-item"
                            >
                              <ProductImage src={item.image} alt="" className="quote-item-photo" />
                              <div className="min-w-0">
                                <p className="quote-item-name">{item.name}</p>
                                <p className="quote-item-code">{item.partNumber}</p>
                              </div>
                              <button type="button" onClick={() => removeFromCart(item.id)} aria-label={`Remove ${item.name}`} className="quote-item-remove touch-target">
                                <HiOutlineTrash aria-hidden="true" />
                              </button>
                              <QuantityStepper value={item.quantity} onChange={quantity => updateQuantity(item.id, quantity)} label={item.name} className="quote-item-quantity" />
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                      <div className="quote-list-foot">
                        <button type="button" onClick={clearCart} className="touch-target text-xs font-semibold text-slate-400 transition hover:text-white">Clear list</button>
                        <button type="button" onClick={onBrowse} className="touch-target text-xs font-semibold text-paint-blue-48 transition hover:text-white">Add more products</button>
                      </div>
                      <p className="quote-note">Prices are quoted on request. Our sales engineering team replies with pricing and delivery terms.</p>
                    </div>
                    <footer className="quote-drawer-foot">
                      <p className="quote-total" role="status">
                        <span>{productsOf(items.length)}</span>
                        <strong>{units(itemCount)}</strong>
                      </p>
                      <AppButton variant="brand" type="button" onClick={() => setStep('details')} className="quote-action">
                        Continue
                        <HiOutlineArrowRight aria-hidden="true" />
                      </AppButton>
                    </footer>
                  </>
                )}

                {view === 'details' && (
                  <>
                    <div className="quote-drawer-body">
                      <button type="button" onClick={() => setStep('items')} className="quote-back touch-target">
                        <HiOutlineArrowLeft aria-hidden="true" />
                        Back to items
                      </button>
                      <form id="quote-form" onSubmit={submit} className="mt-4 space-y-3.5">
                        <div className="grid gap-3 sm:grid-cols-2">
                          {field('firstName')}
                          {field('lastName')}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {field('email')}
                          {field('phone')}
                        </div>
                        {field('company')}
                        {field('address')}
                        <div>
                          <label htmlFor="modal-notes" className="mb-1 block text-xs font-medium text-slate-300">
                            Project Notes / PO Details <span className="text-[11px] font-normal text-slate-500">(Optional)</span>
                          </label>
                          <textarea
                            id="modal-notes"
                            rows={3}
                            value={customer.notes}
                            onChange={event => setCustomer(current => ({ ...current, notes: event.target.value }))}
                            placeholder="Target delivery date, technical specs, or tender reference..."
                            className="w-full resize-none rounded-lg border border-white/15 bg-paint-blue-08 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-paint-accent focus:outline-none focus:ring-1 focus:ring-paint-accent"
                          />
                        </div>
                      </form>
                    </div>
                    <footer className="quote-drawer-foot">
                      {submitError && <p role="alert" className="quote-error">{submitError}</p>}
                      <p className="quote-total">
                        <span>{productsOf(items.length)}</span>
                        <strong>{units(itemCount)}</strong>
                      </p>
                      <AppButton variant="brand" type="submit" form="quote-form" disabled={isSubmitting} className="quote-action">
                        {isSubmitting ? (
                          <>
                            <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paint-navy border-t-transparent" />
                            Sending request...
                          </>
                        ) : 'Send Quotation Request'}
                      </AppButton>
                    </footer>
                  </>
                )}

                {view === 'sent' && sent && (
                  <>
                    <div className="quote-drawer-body">
                      <div className="quote-sent">
                        <span className="quote-sent-mark"><HiOutlineCheckCircle aria-hidden="true" /></span>
                        <p className="mt-5 text-sm leading-6 text-slate-300">
                          Thank you, <strong className="text-white">{sent.customer.firstName} {sent.customer.lastName}</strong>. We have received your request for{' '}
                          <strong className="text-paint-accent">{units(sent.totalQuantity)}</strong>.
                        </p>
                        <dl className="quote-sent-facts">
                          <div><dt>Reference</dt><dd>{sent.orderNumber}</dd></div>
                          <div><dt>Date</dt><dd>{sent.date}</dd></div>
                          <div><dt>Email</dt><dd>{sent.customer.email}</dd></div>
                          <div><dt>Phone</dt><dd>{sent.customer.phone}</dd></div>
                        </dl>
                        <ul className="quote-sent-items">
                          {sent.items.map(item => (
                            <li key={item.id}>
                              <span className="min-w-0">
                                <span className="quote-item-name">{item.name}</span>
                                <span className="quote-item-code">{item.partNumber}</span>
                              </span>
                              <strong>× {item.quantity}</strong>
                            </li>
                          ))}
                        </ul>
                        <p className="quote-note">Our sales engineering team will reach out with pricing and delivery terms shortly.</p>
                      </div>
                    </div>
                    <footer className="quote-drawer-foot">
                      <AppButton variant="brand" type="button" onClick={onClose} className="quote-action">Done</AppButton>
                    </footer>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
