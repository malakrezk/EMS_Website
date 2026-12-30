import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { HiOutlineArrowDown, HiOutlineCheckBadge, HiOutlineChevronRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import { images } from '../../../constants/images'
import type { Product } from '../../../types/store.types'
import { storeHero } from '../Store.data'
import HeroStage from './HeroStage'

interface HeroSectionProps {
  onRequestQuote: () => void
  /** Open a product chosen from the hardware on the stage. */
  onViewProduct: (product: Product) => void
}

/**
 * The Products page's opening: the headline and its two actions on the left, catalogue hardware on a lit stage on the right; on a phone
 * the hardware stands between the two, under the words and over the actions (Store.css places the three by name). It is kept
 * short so the catalogue starts within the first screen. As the page is scrolled the words lift away and fade while the hardware comes a
 * little nearer before it dims, handing the screen to the catalogue; with motion turned down both simply stay put. Nothing is held in
 * place: the page scrolls at its own pace throughout.
 */
export default function HeroSection({ onRequestQuote, onViewProduct }: HeroSectionProps) {
  const hero = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const stageY = useTransform(scrollYProgress, [0, 1], [0, 26])
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, 1.07])
  const stageOpacity = useTransform(scrollYProgress, [.25, .95], [1, .1])
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -44])
  const copyOpacity = useTransform(scrollYProgress, [0, .8], [1, .12])

  // The words and the actions under them lift away together, in one block or two.
  const lift = reducedMotion ? undefined : { y: copyY, opacity: copyOpacity }

  const explore = () => {
    document.getElementById('product-catalog')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <section ref={hero} aria-labelledby="store-hero-title" className="store-hero">
      <motion.div className="store-hero-copy" style={lift}>
        <nav aria-label="Breadcrumb" className="store-hero-crumbs store-hero-rise">
          <Link to="/" className="touch-target transition hover:text-white">Home</Link>
          <HiOutlineChevronRight aria-hidden="true" className="h-3 w-3 text-slate-600" />
          <span className="font-semibold text-paint-accent">Store</span>
        </nav>

        <h1 id="store-hero-title" className="store-hero-title">
          <span className="store-hero-line"><span>{storeHero.title[0]}</span></span>{' '}
          <span className="store-hero-line is-accent"><span>{storeHero.title[1]}</span></span>
        </h1>

        <p className="store-hero-text store-hero-rise">{storeHero.text}</p>
      </motion.div>

      <motion.div className="store-hero-foot" style={lift}>
        <div className="store-hero-actions store-hero-rise">
          <AppButton variant="brand" type="button" onClick={explore} className="store-hero-action">
            {storeHero.primaryAction}
            <HiOutlineArrowDown aria-hidden="true" />
          </AppButton>
          <button type="button" onClick={onRequestQuote} className="store-hero-action store-hero-secondary">
            {storeHero.secondaryAction}
          </button>
        </div>

        <div className="store-hero-partner store-hero-rise">
          <HiOutlineCheckBadge aria-hidden="true" className="h-[17px] w-[17px] shrink-0 text-paint-accent" />
          <span>{storeHero.partnerLabel}</span>
          <img src={images.siemens} alt="Siemens" className="ml-1 h-3.5 w-auto object-contain" />
        </div>
      </motion.div>

      <motion.div className="store-hero-stage" style={reducedMotion ? undefined : { y: stageY, scale: stageScale, opacity: stageOpacity }}>
        <HeroStage zone={hero} onSelect={onViewProduct} />
      </motion.div>
    </section>
  )
}
