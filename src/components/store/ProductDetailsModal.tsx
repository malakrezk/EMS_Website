import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  HiOutlineArrowDownTray,
  HiOutlineCheck,
  HiOutlineCheckCircle,
  HiOutlineClipboardDocument,
  HiOutlineMagnifyingGlassMinus,
  HiOutlineMagnifyingGlassPlus,
  HiOutlinePlus,
  HiOutlineShieldCheck,
  HiOutlineTruck,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { DELIVERY_TERMS, WARRANTY_TERMS } from '../../data/storePolicies'
import { useModal } from '../../hooks/useModal'
import { transitions } from '../../theme/transitions'
import type { Product } from '../../types/store.types'
import { cn } from '../../utils/cn'
import { PRODUCT_MANUFACTURER, productCompatibility, productSpecs, relatedProducts } from '../../utils/productCatalog'
import AppButton from '../common/AppButton'
import ProductImage from './ProductImage'
import QuantityStepper from './QuantityStepper'
import './ProductCatalog.css'

interface ProductDetailsModalProps {
  product: Product
  /** The whole catalogue, searched for the products this one works with and the ones that go beside it. */
  catalog: Product[]
  onClose: () => void
  onAddToQuote: (product: Product, quantity: number) => void
  /** Put the product on the quote list and go straight to the request. */
  onRequestQuote: (product: Product, quantity: number) => void
  /** Show another product in this one's place. */
  onSelectProduct: (product: Product) => void
}

/**
 * The product's photographs. One is shown large; where a product has several, the rest stand below and change the large one with a
 * cross-fade. A photograph with more detail than the panel can show may be enlarged, up to its own size and no further, and followed with
 * the pointer.
 */
function ProductGallery({ product }: { product: Product }) {
  const photographs = useMemo(() => [product.image, ...(product.gallery ?? [])], [product])
  const [shown, setShown] = useState(0)
  const [magnification, setMagnification] = useState(1)
  const [zoomed, setZoomed] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const alt = `${product.name} — ${product.partNumber}`

  const measure = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget
    const fit = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight)
    setMagnification(fit < .72 ? Math.min(2.4, 1 / fit) : 1)
  }
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--zoom-x', `${((event.clientX - box.left) / box.width) * 100}%`)
    event.currentTarget.style.setProperty('--zoom-y', `${((event.clientY - box.top) / box.height) * 100}%`)
  }
  const show = (index: number) => { setShown(index); setZoomed(false); setMagnification(1) }
  const canZoom = magnification > 1

  return (
    <div className="product-dialog-gallery">
      <div
        ref={stage}
        className={cn('product-photo product-dialog-stage', canZoom && 'can-zoom', zoomed && 'is-zoomed')}
        style={{ '--zoom': magnification } as CSSProperties}
        onPointerMove={zoomed ? follow : undefined}
        onClick={canZoom ? () => setZoomed(current => !current) : undefined}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={photographs[shown]}
            src={photographs[shown]}
            alt={photographs.length > 1 ? `${alt}, photograph ${shown + 1} of ${photographs.length}` : alt}
            draggable={false}
            onLoad={measure}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: .28, ease: 'easeOut' }}
          />
        </AnimatePresence>
        <span className="product-dialog-maker">{PRODUCT_MANUFACTURER}</span>
        {canZoom && (
          <button
            type="button"
            aria-pressed={zoomed}
            aria-label="Enlarge the photograph"
            className="product-dialog-zoom"
            onClick={event => { event.stopPropagation(); setZoomed(current => !current) }}
          >
            {zoomed ? <HiOutlineMagnifyingGlassMinus aria-hidden="true" /> : <HiOutlineMagnifyingGlassPlus aria-hidden="true" />}
          </button>
        )}
      </div>

      {photographs.length > 1 && (
        <div className="product-dialog-thumbs" role="group" aria-label="Product photographs">
          {photographs.map((photograph, index) => (
            <button
              key={photograph}
              type="button"
              aria-label={`Show photograph ${index + 1} of ${photographs.length}`}
              aria-current={index === shown ? 'true' : undefined}
              onClick={() => show(index)}
            >
              <ProductImage src={photograph} alt="" eager />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** A catalogue product named inside the dialog; choosing it shows that product in the dialog's place. */
function ProductLink({ product, onSelect }: { product: Product; onSelect: (product: Product) => void }) {
  return (
    <button type="button" className="product-dialog-link" onClick={() => onSelect(product)}>
      <ProductImage src={product.image} alt="" className="product-dialog-link-photo" />
      <span className="min-w-0">
        <span className="product-dialog-link-name">{product.name}</span>
        <span className="product-dialog-link-code">{product.partNumber}</span>
      </span>
    </button>
  )
}

/**
 * A product in full: its photographs, order code, the manufacturer's description, a specification table read from that description, what
 * the description says it works with, the warranty and delivery terms, and the products that go beside it. A quantity can be put on the
 * quote list, or taken straight to a quotation request.
 */
export default function ProductDetailsModal({ product, catalog, onClose, onAddToQuote, onRequestQuote, onSelectProduct }: ProductDetailsModalProps) {
  const isPresent = useIsPresent()
  const modalRef = useModal(onClose, isPresent)
  const reducedMotion = useReducedMotion()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [copied, setCopied] = useState(false)
  const timers = useRef<number[]>([])
  const firstProduct = useRef(product.id)

  const specs = useMemo(() => productSpecs(product), [product])
  const compatibility = useMemo(() => productCompatibility(product, catalog), [product, catalog])
  const related = useMemo(() => relatedProducts(product, catalog), [product, catalog])

  useEffect(() => () => timers.current.forEach(timer => window.clearTimeout(timer)), [])

  // Another product shown in the dialog starts from the top with a quantity of one, and the dialog itself takes the focus its link had.
  useEffect(() => {
    setQuantity(1)
    setAdded(false)
    setCopied(false)
    if (firstProduct.current === product.id) return
    firstProduct.current = ''
    modalRef.current?.scrollTo({ top: 0 })
    modalRef.current?.focus({ preventScroll: true })
  }, [product.id, modalRef])

  const after = (delay: number, action: () => void) => { timers.current.push(window.setTimeout(action, delay)) }
  const add = () => {
    onAddToQuote(product, quantity)
    setAdded(true)
    after(1600, () => setAdded(false))
  }
  // The code counts as copied only once the browser has taken it; where it will not, nothing is claimed.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(product.partNumber)
      setCopied(true)
      after(1800, () => setCopied(false))
    } catch {
      setCopied(false)
    }
  }

  return createPortal(
    <motion.div
      className="product-dialog-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: .2 }}
      onClick={onClose}
    >
      <motion.div
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} details`}
        onClick={event => event.stopPropagation()}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: .98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: .98 }}
        transition={{ duration: .3, ease: transitions.reveal }}
        className="product-dialog"
      >
        <button type="button" onClick={onClose} aria-label="Close product details" className="product-dialog-close">
          <HiOutlineXMark aria-hidden="true" />
        </button>

        <motion.div
          key={product.id}
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .35, ease: transitions.reveal }}
        >
          <div className="product-dialog-head">
            <ProductGallery product={product} />

            <div className="product-dialog-summary">
              <p className="product-dialog-category">{product.category}</p>
              <h2 className="product-dialog-name">{product.name}</h2>

              <div className="product-dialog-code">
                <span className="product-dialog-code-label">Order code</span>
                <span className="product-dialog-code-value">{product.partNumber}</span>
                <button type="button" onClick={copy} aria-label={`Copy order code ${product.partNumber}`} className="product-dialog-copy touch-target">
                  {copied ? <HiOutlineCheck aria-hidden="true" /> : <HiOutlineClipboardDocument aria-hidden="true" />}
                </button>
                <span role="status" className="sr-only">{copied ? 'Order code copied' : ''}</span>
              </div>

              <p className="product-dialog-stock">
                <span aria-hidden="true" className="product-card-stock-dot" />
                {product.stock}
              </p>

              <p className="product-dialog-text">{product.shortDescription}</p>

              <div className="product-dialog-buy">
                <div className="product-dialog-quantity">
                  <span className="product-dialog-code-label">Quantity</span>
                  <QuantityStepper value={quantity} onChange={setQuantity} label={product.name} />
                </div>
                <div className="product-dialog-actions">
                  <AppButton variant="brand" type="button" onClick={add} className="product-dialog-add">
                    {added ? <HiOutlineCheck aria-hidden="true" /> : <HiOutlinePlus aria-hidden="true" />}
                    {added ? 'Added to quote' : 'Add to Quote'}
                  </AppButton>
                  <button type="button" onClick={() => onRequestQuote(product, quantity)} className="product-dialog-request">
                    Request Quotation
                  </button>
                </div>
                {product.datasheet && (
                  <a href={product.datasheet} download className="product-dialog-datasheet">
                    <HiOutlineArrowDownTray aria-hidden="true" />
                    Download datasheet
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="product-dialog-sections">
            <section aria-labelledby="product-dialog-specs">
              <h3 id="product-dialog-specs" className="product-dialog-heading">Specifications</h3>
              <dl className="product-specs">
                {specs.map(row => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="product-dialog-note">Figures are those stated in the manufacturer&rsquo;s product description.</p>
            </section>

            {compatibility.length > 0 && (
              <section aria-labelledby="product-dialog-compatibility">
                <h3 id="product-dialog-compatibility" className="product-dialog-heading">Compatibility</h3>
                <ul className="product-compatibility">
                  {compatibility.map(note => (
                    <li key={note.subject}>
                      <p className="product-compatibility-subject">{note.subject}</p>
                      <p className="product-compatibility-statement">&ldquo;{note.statement}&rdquo;</p>
                      {note.matches.length > 0 && (
                        <div className="product-dialog-links">
                          {note.matches.map(match => <ProductLink key={match.id} product={match} onSelect={onSelectProduct} />)}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="product-dialog-note">
                  Quoted from the manufacturer&rsquo;s description of this product; the products listed are the catalogue items whose own descriptions state the match.
                </p>
              </section>
            )}

            <section className="product-dialog-terms">
              <div>
                <h3 className="product-dialog-heading">
                  <HiOutlineShieldCheck aria-hidden="true" />
                  Warranty
                </h3>
                <ul>
                  {WARRANTY_TERMS.map(term => (
                    <li key={term}>
                      <HiOutlineCheckCircle aria-hidden="true" />
                      {term}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="product-dialog-heading">
                  <HiOutlineTruck aria-hidden="true" />
                  Delivery &amp; Shipping
                </h3>
                <ul>
                  {DELIVERY_TERMS.map(term => (
                    <li key={term}>
                      <HiOutlineCheckCircle aria-hidden="true" />
                      {term}
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {related.length > 0 && (
              <section aria-labelledby="product-dialog-related">
                <h3 id="product-dialog-related" className="product-dialog-heading">Related products</h3>
                <div className="product-dialog-links is-related">
                  {related.map(match => <ProductLink key={match.id} product={match} onSelect={onSelectProduct} />)}
                </div>
              </section>
            )}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}
