import { AnimatePresence } from 'framer-motion'
import type { Product } from '../../types/store.types'
import ProductCard from './ProductCard'
import './ProductCatalog.css'

interface ProductGridProps {
  products: Product[]
  /** The search in force, passed to the cards to mark the matching part of each order code. */
  query?: string
  onViewDetails: (product: Product) => void
  /** Opens the quote list from a card that is on it. */
  onOpenQuote?: () => void
}

/**
 * The catalogue's cards. When a search, a category or a page changes what is shown, the cards that go fade out where they stand, the ones
 * that stay glide to their new places and the new ones rise in.
 */
export default function ProductGrid({ products, query, onViewDetails, onOpenQuote }: ProductGridProps) {
  return (
    <div className="product-grid">
      <AnimatePresence mode="popLayout">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} query={query} onViewDetails={onViewDetails} onOpenQuote={onOpenQuote} />
        ))}
      </AnimatePresence>
    </div>
  )
}
