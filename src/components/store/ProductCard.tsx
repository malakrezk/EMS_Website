import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { forwardRef, useEffect, useRef, useState } from 'react'
import { HiOutlineArrowRight, HiOutlineCheck, HiOutlinePlus } from 'react-icons/hi2'
import { useCart } from '../../context/CartContext'
import { transitions } from '../../theme/transitions'
import type { Product } from '../../types/store.types'
import { orderCodeMatch, PRODUCT_MANUFACTURER } from '../../utils/productCatalog'
import AppButton from '../common/AppButton'
import ProductImage from './ProductImage'
import './ProductCatalog.css'

interface ProductCardProps {
  product: Product
  /** Its place among the cards shown, which staggers its arrival. */
  index?: number
  /** The search in force; the part of the order code that answers it is marked. */
  query?: string
  onViewDetails: (product: Product) => void
  /** Opens the quote list. With it, the card's "In quote" mark is a button that leads there. */
  onOpenQuote?: () => void
}

/** An order code as it is printed, the part that answers the search marked. */
export function OrderCode({ code, query = '' }: { code: string; query?: string }) {
  const match = orderCodeMatch(code, query)
  if (!match) return <>{code}</>
  return <>{code.slice(0, match[0])}<mark>{code.slice(match[0], match[1])}</mark>{code.slice(match[1])}</>
}

/**
 * One product of the catalogue: its photograph, maker, name, order code and availability, with the way into its details and onto the
 * quote list. It forwards its ref so the grid can take it out of the flow while it leaves.
 */
const ProductCard = forwardRef<HTMLElement, ProductCardProps>(function ProductCard({ product, index = 0, query, onViewDetails, onOpenQuote }, ref) {
  const { items, addToCart } = useCart()
  const [added, setAdded] = useState(false)
  const addedTimer = useRef<number>()
  const reducedMotion = useReducedMotion()
  const isPresent = useIsPresent()
  const inQuote = items.find(item => item.id === product.id)?.quantity ?? 0

  useEffect(() => () => window.clearTimeout(addedTimer.current), [])

  const handleAdd = () => {
    addToCart(product)
    setAdded(true)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(false), 1400)
  }

  return (
    <motion.article
      ref={ref}
      layout={reducedMotion ? false : 'position'}
      initial={reducedMotion ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reducedMotion ? 1 : .96, transition: { duration: .18, ease: 'easeOut' } }}
      // A card on its way out is no longer part of the catalogue: it cannot be pressed and is not read out.
      aria-hidden={isPresent ? undefined : true}
      style={isPresent ? undefined : { pointerEvents: 'none' }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{
        layout: { duration: .45, ease: transitions.reveal },
        opacity: { duration: .5, delay: reducedMotion ? 0 : (index % 4) * .06, ease: transitions.reveal },
        y: { duration: .6, delay: reducedMotion ? 0 : (index % 4) * .06, ease: transitions.reveal },
      }}
      className="product-card-slot"
    >
      <span aria-hidden="true" className="product-card-glow" />
      <div className="product-card group">
        <span aria-hidden="true" className="product-card-sweep" />
        <div className="product-card-media">
          <ProductImage src={product.image} alt={`${product.name} — ${product.partNumber}`} className="product-card-photo" />
          <span className="product-card-brand">{PRODUCT_MANUFACTURER}</span>
          {/* The photograph opens the details too, for the pointer; the keyboard and screen readers have "View Details" below. */}
          <button type="button" tabIndex={-1} aria-hidden="true" className="product-card-open" onClick={() => onViewDetails(product)} />
          {inQuote > 0 && (onOpenQuote ? (
            <button type="button" onClick={onOpenQuote} className="product-card-count">
              <span className="sr-only">Open the quote list: </span>In quote · {inQuote}
            </button>
          ) : <span className="product-card-count">In quote · {inQuote}</span>)}
        </div>

        <div className="product-card-body">
          <p className="product-card-category">{product.category}</p>
          <h3 className="product-card-name">{product.name}</h3>
          <p className="product-card-code">
            <span className="sr-only">Order code </span>
            <OrderCode code={product.partNumber} query={query} />
          </p>
          <p className="product-card-text">{product.shortDescription}</p>

          <p className="product-card-stock">
            <span aria-hidden="true" className="product-card-stock-dot" />
            {product.stock}
          </p>

          <div className="product-card-actions">
            <button type="button" onClick={() => onViewDetails(product)} className="product-card-details">
              View Details
              <HiOutlineArrowRight aria-hidden="true" />
            </button>
            <AppButton variant="brand" type="button" onClick={handleAdd} className="product-card-add">
              {added ? <HiOutlineCheck aria-hidden="true" /> : <HiOutlinePlus aria-hidden="true" />}
              {added ? 'Added' : 'Add to Quote'}
            </AppButton>
          </div>
        </div>
      </div>
    </motion.article>
  )
})

export default ProductCard
