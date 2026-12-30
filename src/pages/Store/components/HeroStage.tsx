import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { products } from '../../../data/products'
import type { Product } from '../../../types/store.types'
import { cn } from '../../../utils/cn'
import { heroHardware } from '../Store.data'

interface HeroStageProps {
  /** The area the pointer is followed over: the whole hero, so the hardware answers before the pointer reaches it. */
  zone: RefObject<HTMLElement>
  onSelect: (product: Product) => void
}

const pieces = heroHardware.flatMap(piece => {
  const product = products.find(candidate => candidate.id === piece.productId)
  return product ? [{ ...piece, product }] : []
})

const within = (value: number) => Math.max(-1, Math.min(1, value))

/**
 * The hero's hardware: catalogue products in their own catalogue photographs, standing on a lit floor. Each comes in at its turn, a light
 * passes over it once, and from then on the whole group shifts a little against the pointer, the nearer pieces further, as a camera moved
 * by hand would show it, while each piece rises and falls a few pixels at its own slow pace. Every piece is a button that opens its
 * product.
 *
 * The pointer is followed only where there is one that hovers and motion has not been turned down. The photographs are moved, never
 * turned or stretched, so the hardware keeps its true shape.
 */
export default function HeroStage({ zone, onSelect }: HeroStageProps) {
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = stage.current
    const area = zone.current
    if (!node || !area) return undefined
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    let frame = 0
    let x = 0, y = 0, aimX = 0, aimY = 0
    const step = () => {
      x += (aimX - x) * .07
      y += (aimY - y) * .07
      node.style.setProperty('--look-x', x.toFixed(4))
      node.style.setProperty('--look-y', y.toFixed(4))
      frame = Math.abs(aimX - x) + Math.abs(aimY - y) > .002 ? window.requestAnimationFrame(step) : 0
    }
    const aim = (nextX: number, nextY: number) => {
      aimX = nextX
      aimY = nextY
      if (!frame) frame = window.requestAnimationFrame(step)
    }
    const move = (event: PointerEvent) => {
      const box = area.getBoundingClientRect()
      aim(within(((event.clientX - box.left) / box.width) * 2 - 1), within(((event.clientY - box.top) / box.height) * 2 - 1))
    }
    const leave = () => aim(0, 0)
    area.addEventListener('pointermove', move)
    area.addEventListener('pointerleave', leave)
    return () => {
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerleave', leave)
      window.cancelAnimationFrame(frame)
    }
  }, [zone])

  return (
    <div ref={stage} className="store-stage">
      <span aria-hidden="true" className="store-stage-light" />
      <span aria-hidden="true" className="store-stage-floor" />
      <ul className="store-stage-pieces" aria-label="Hardware from the catalogue">
        {pieces.map(({ product, left, bottom, height, aspect, depth, entrance, order, drift, framed }) => (
          <li
            key={product.id}
            className={cn('store-stage-piece', `is-${entrance}`, framed && 'is-framed')}
            style={{
              '--left': left, '--bottom': bottom, '--height': height, '--aspect': aspect, '--depth': depth, '--order': order, '--drift': drift,
              '--photo': `url("${product.image}")`,
            } as CSSProperties}
          >
            <button type="button" onClick={() => onSelect(product)} aria-label={`Show ${product.name}, order code ${product.partNumber}`}>
              <span className="store-stage-art">
                <img src={product.image} alt="" draggable={false} decoding="async" />
              </span>
              <span aria-hidden="true" className="store-stage-tag">
                <b>{product.name}</b>
                {product.partNumber}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
