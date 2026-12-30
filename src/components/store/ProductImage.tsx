import { cn } from '../../utils/cn'
import './ProductCatalog.css'

interface ProductImageProps {
  src: string
  alt: string
  className?: string
  /** Load at once instead of when it nears the screen; for a photograph the visitor has just asked to see. */
  eager?: boolean
}

/**
 * A product photograph on the catalogue's lit studio panel. The catalogue's photographs come on white or on nothing; laid over the panel
 * with a multiply blend, both sit in the same light. A photograph is never enlarged past its own size, so the small ones stay sharp.
 */
export default function ProductImage({ src, alt, className, eager = false }: ProductImageProps) {
  return (
    <span className={cn('product-photo', className)}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
    </span>
  )
}
