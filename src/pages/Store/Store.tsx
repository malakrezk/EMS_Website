import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import PageBackground from '../../components/common/PageBackground'
import Container from '../../components/layout/Container'
import ProductDetailsModal from '../../components/store/ProductDetailsModal'
import { useCart } from '../../context/CartContext'
import { products } from '../../data/products'
import type { Product } from '../../types/store.types'
import BenefitsSection from './components/BenefitsSection'
import CatalogSection from './components/CatalogSection'
import HeroSection from './components/HeroSection'
import QuoteDrawer from './components/QuoteDrawer'
import './Store.css'

/**
 * The Products page: the hero, the catalogue and the reasons to buy from EMS. The product dialog and the quotation drawer are opened
 * from several places (the hero's hardware and its button, the cards, each other), so which of them is open is kept here.
 */
export default function Store() {
  const { items, addToCart } = useCart()
  const [details, setDetails] = useState<Product | null>(null)
  const [quoteOpen, setQuoteOpen] = useState(false)

  // Asking for a quotation from a product puts it on the list at the chosen quantity, unless it is there already, and opens the request.
  const requestQuote = (product: Product, quantity: number) => {
    if (!items.some(item => item.id === product.id)) addToCart(product, quantity)
    setDetails(null)
    setQuoteOpen(true)
  }
  const browse = () => {
    setQuoteOpen(false)
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('product-catalog')?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  }

  return (
    <div className="store-page engineering-page-background relative min-h-screen overflow-hidden pb-24 text-white">
      <PageBackground />

      <Container className="relative mx-auto max-w-[1400px]">
        <HeroSection onRequestQuote={() => setQuoteOpen(true)} onViewProduct={setDetails} />
        <CatalogSection onViewDetails={setDetails} onOpenQuote={() => setQuoteOpen(true)} />
        <BenefitsSection />
      </Container>

      <AnimatePresence>
        {details && (
          <ProductDetailsModal
            key="details"
            product={details}
            catalog={products}
            onClose={() => setDetails(null)}
            onAddToQuote={addToCart}
            onRequestQuote={requestQuote}
            onSelectProduct={setDetails}
          />
        )}
      </AnimatePresence>

      <QuoteDrawer open={quoteOpen} onClose={() => setQuoteOpen(false)} onBrowse={browse} />
    </div>
  )
}
