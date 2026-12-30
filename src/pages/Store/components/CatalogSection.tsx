import { useMemo, useRef, useState } from 'react'
import {
  HiOutlineAdjustmentsHorizontal,
  HiOutlineClipboardDocumentList,
  HiOutlineMagnifyingGlass,
} from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import CategoryFilter from '../../../components/store/CategoryFilter'
import ProductGrid from '../../../components/store/ProductGrid'
import Reveal from '../../../components/ui/Reveal'
import { useCart } from '../../../context/CartContext'
import { categories, products } from '../../../data/products'
import type { Product } from '../../../types/store.types'
import { searchProducts } from '../../../utils/productCatalog'
import { ALL_PRODUCTS, PRODUCTS_PER_PAGE, sortOptions, type SortOrder } from '../Store.data'

const isSortOrder = (value: string): value is SortOrder => sortOptions.some(option => option.value === value)

/**
 * The catalogue: a search by product name or order code, the categories, the sort order, and the cards a page at a time. The search and
 * the category work together. A search puts the closest order code or name first until another order is asked for. While the quote list
 * holds something, the line above the cards carries the way to it.
 */
export default function CatalogSection({ onViewDetails, onOpenQuote }: { onViewDetails: (product: Product) => void; onOpenQuote: () => void }) {
  const { items, itemCount } = useCart()
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>(ALL_PRODUCTS)
  const [sortBy, setSortBy] = useState<SortOrder>('featured')
  const [currentPage, setCurrentPage] = useState(1)
  const searchInput = useRef<HTMLInputElement>(null)
  const productGridRef = useRef<HTMLDivElement>(null)

  const found = useMemo(() => searchProducts(products, search), [search])
  const filteredProducts = useMemo(() => {
    const next = activeCategory === ALL_PRODUCTS ? found : found.filter(product => product.category === activeCategory)
    if (sortBy === 'name-asc') return [...next].sort((a, b) => a.name.localeCompare(b.name))
    if (sortBy === 'name-desc') return [...next].sort((a, b) => b.name.localeCompare(a.name))
    return next
  }, [found, activeCategory, sortBy])
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  const paginatedProducts = useMemo(() => {
    const firstProductIndex = (currentPage - 1) * PRODUCTS_PER_PAGE
    return filteredProducts.slice(firstProductIndex, firstProductIndex + PRODUCTS_PER_PAGE)
  }, [filteredProducts, currentPage])

  const query = search.trim()
  const isFiltered = Boolean(query) || activeCategory !== ALL_PRODUCTS
  const productCount = `${filteredProducts.length} ${filteredProducts.length === 1 ? 'product' : 'products'}`

  const handlePageChange = (page: number) => {
    if (page === currentPage || page < 1 || page > totalPages) return

    setCurrentPage(page)
    window.requestAnimationFrame(() => {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      productGridRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    })
  }
  const handleSearch = (value: string) => {
    setSearch(value)
    setCurrentPage(1)
  }
  const handleCategoryChange = (category: string) => {
    setActiveCategory(category)
    setCurrentPage(1)
  }
  const resetFilters = () => {
    setSearch('')
    setActiveCategory(ALL_PRODUCTS)
    setSortBy('featured')
    setCurrentPage(1)
  }

  return (
    <section id="product-catalog" aria-labelledby="product-catalog-title" className="store-catalog">
      <h2 id="product-catalog-title" className="sr-only">Product Catalogue</h2>

      {/* The search comes up first and the categories a moment after it. */}
      <div className="border-b border-white/10 pb-6">
        <Reveal distance={18}>
          {/* Results follow every keystroke; submitting only puts the on-screen keyboard away. */}
          <form
            role="search"
            onSubmit={event => { event.preventDefault(); searchInput.current?.blur() }}
            className="mx-auto grid max-w-5xl gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto]"
          >
            <label className="relative block">
              <span className="sr-only">Search products</span>
              <HiOutlineMagnifyingGlass aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-paint-blue-62" />
              <input
                ref={searchInput}
                id="store-search-input"
                type="search"
                value={search}
                onChange={event => handleSearch(event.target.value)}
                placeholder="Search by product name, order code or ID..."
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                className="store-search-input h-12 w-full rounded-xl border border-paint-blue-38/80 bg-paint-blue-16/70 pl-14 pr-5 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-paint-blue-44 focus:border-paint-accent focus:shadow-[0_0_0_3px_rgba(50,169,245,0.08)] sm:h-14"
              />
            </label>

            <AppButton
              variant="brand"
              type="submit"
              className="h-12 rounded-xl px-8 text-xs font-bold shadow-[0_10px_25px_rgba(50,169,245,0.18)] focus:outline-none focus:ring-2 focus:ring-paint-blue-60 focus:ring-offset-2 focus:ring-offset-paint-navy active:scale-[0.98] sm:h-14"
            >
              Search
            </AppButton>
          </form>
        </Reveal>

        <Reveal distance={18} delay={.14}>
          <div className="mx-auto mt-4 flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-center">
            <div className="min-w-0 overflow-x-auto pb-1 lg:pb-0">
              <CategoryFilter categories={categories} activeCategory={activeCategory} onChange={handleCategoryChange} />
            </div>

            <div className="flex shrink-0 items-center justify-center gap-2">
              <label>
                <span className="sr-only">Sort products</span>
                <select
                  value={sortBy}
                  onChange={event => {
                    if (isSortOrder(event.target.value)) setSortBy(event.target.value)
                    setCurrentPage(1)
                  }}
                  className="h-[34px] rounded-full border border-paint-blue-41 bg-paint-blue-16/65 pl-4 pr-8 text-[11px] font-medium text-slate-300 outline-none transition hover:border-paint-accent/70 focus:border-paint-accent"
                >
                  {sortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>

              <button
                type="button"
                onClick={resetFilters}
                aria-label="Reset product filters"
                title="Reset filters"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-full border border-paint-blue-41 bg-paint-blue-16/65 text-slate-300 transition hover:border-paint-accent/70 hover:text-paint-blue-59"
              >
                <HiOutlineAdjustmentsHorizontal aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="store-catalog-status">
        <p role="status" className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
          {productCount}{query && <span className="normal-case tracking-normal text-slate-500"> for &ldquo;{query}&rdquo;</span>}
        </p>
        <div className="store-catalog-tools">
          {isFiltered && (
            <button type="button" onClick={resetFilters} className="touch-target text-xs font-semibold text-paint-blue-48 transition hover:text-white">
              Clear filters
            </button>
          )}
          {itemCount > 0 && (
            <button
              type="button"
              onClick={onOpenQuote}
              aria-label={`Review quote list: ${items.length} ${items.length === 1 ? 'product' : 'products'}, ${itemCount} ${itemCount === 1 ? 'unit' : 'units'}`}
              className="store-quote-link"
            >
              <HiOutlineClipboardDocumentList aria-hidden="true" />
              <span className="store-quote-link-text">Quote list</span>
              <span key={itemCount} className="store-quote-link-count">{itemCount}</span>
            </button>
          )}
        </div>
      </div>

      <div ref={productGridRef} className="scroll-mt-28">
        {filteredProducts.length === 0 ? (
          <div className="store-empty">
            <p className="text-xl font-semibold text-white">No products found</p>
            <p className="mt-3 text-slate-400">Try another part number or select a different category.</p>
            <p className="mt-1 text-sm text-slate-500">Special-order items are available on request.</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={resetFilters} className="store-empty-action">Clear filters</button>
              <Link to="/contact" className="store-empty-action is-quiet">Contact EMS</Link>
            </div>
          </div>
        ) : (
          <ProductGrid products={paginatedProducts} query={query} onViewDetails={onViewDetails} onOpenQuote={onOpenQuote} />
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Product pagination" className="mt-10 flex justify-center">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-paint-panel/80 p-1.5 shadow-[0_14px_35px_rgba(0,0,0,0.18)] sm:gap-1.5 sm:p-2">
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent sm:px-4"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => {
              const page = index + 1
              const isCurrentPage = page === currentPage

              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageChange(page)}
                  aria-label={`Go to products page ${page}`}
                  aria-current={isCurrentPage ? 'page' : undefined}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition sm:h-10 sm:w-10 ${isCurrentPage
                    ? 'bg-paint-cyan text-paint-navy shadow-[0_0_20px_rgba(35,199,255,0.28)]'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                >
                  {page}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent sm:px-4"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  )
}
