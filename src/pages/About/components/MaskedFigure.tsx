import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import { cn } from '../../../utils/cn'
import { ease, type Picture } from '../About.data'

type Side = 'left' | 'right'

interface MaskedFigureProps {
  picture: Picture
  /** The side the picture is uncovered from as it comes into view. */
  from?: Side
  delay?: number
  /** Whether the picture drifts in its frame as the page is scrolled. A picture that must be seen whole stays still. */
  drift?: boolean
  className?: string
  /** A caption, laid over the foot of the picture. */
  children?: ReactNode
}

const covered: Record<Side, string> = { left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)' }
const uncovered = 'inset(0% 0% 0% 0%)'

/**
 * A picture that a mask draws back from as it comes into view, and that drifts a little against the page as it is scrolled past.
 * With reduced motion it simply stands in place.
 */
export default function MaskedFigure({ picture, from = 'left', delay = 0, drift = true, className, children }: MaskedFigureProps) {
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const offset = useTransform(scrollYProgress, [0, 1], ['-4%', '4%'])
  const still = reducedMotion || !drift

  return (
    <motion.figure
      ref={ref}
      className={cn('about-masked', !drift && 'is-still', className)}
      initial={reducedMotion ? false : { clipPath: covered[from] }}
      whileInView={reducedMotion ? undefined : { clipPath: uncovered }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 1.15, delay, ease }}
    >
      <motion.img src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} loading="lazy" decoding="async" style={still ? undefined : { y: offset }} />
      {children}
    </motion.figure>
  )
}
