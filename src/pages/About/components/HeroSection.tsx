import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import { ease, hero } from '../About.data'

/**
 * The page opens on EMS's control room. The picture settles into place and then drifts a little slower than the page as it is scrolled,
 * under a light that moves slowly across it; the headline rises line by line out of a mask, and a light passes once along its coloured line
 * (About.css). With reduced motion everything stands in place.
 */
export default function HeroSection() {
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const drift = useTransform(scrollYProgress, [0, 1], ['0%', '7%'])
  const enter = (delay: number) => reducedMotion ? {} : {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: .8, delay, ease },
  }

  return (
    <section ref={ref} className="about-hero" aria-labelledby="about-hero-title">
      <motion.img
        src={hero.image} alt={hero.imageAlt} width={2880} height={1620} fetchPriority="high" decoding="async" className="about-hero-image"
        style={reducedMotion ? undefined : { y: drift }}
        initial={reducedMotion ? false : { scale: 1.06, opacity: .5 }}
        animate={reducedMotion ? undefined : { scale: 1, opacity: 1 }}
        transition={{ duration: 2.2, ease }}
      />
      <div aria-hidden="true" className="about-hero-shade" />
      <div aria-hidden="true" className="about-hero-light" />

      <Container className="about-hero-inner">
        <div className="about-hero-copy">
          <motion.nav aria-label="Breadcrumb" className="about-breadcrumb" {...enter(0)}>
            <Link to="/" className="touch-target">Home</Link><span aria-hidden="true">/</span><span aria-current="page">About</span>
          </motion.nav>
          <motion.p className="eyebrow about-eyebrow" {...enter(.08)}><span aria-hidden="true" className="about-eyebrow-rule" />{hero.eyebrow}</motion.p>
          <h1 id="about-hero-title" className="about-hero-title">
            {hero.titleLines.map((line, index) => (
              <span key={line} className={index ? 'about-hero-line is-accent' : 'about-hero-line'}>
                <motion.span
                  className="about-hero-line-text"
                  initial={reducedMotion ? false : { y: '110%' }}
                  animate={reducedMotion ? undefined : { y: '0%' }}
                  transition={{ duration: 1.05, delay: .2 + index * .14, ease }}
                >{line} </motion.span>
              </span>
            ))}
          </h1>
          <motion.p className="about-hero-lead" {...enter(.55)}>{hero.lead}</motion.p>
          <motion.div className="about-hero-actions" {...enter(.65)}>
            <AppButton to={hero.primary.to}>{hero.primary.label}<HiOutlineArrowRight aria-hidden="true" /></AppButton>
            <AppButton variant="outline" to={hero.secondary.to}>{hero.secondary.label}</AppButton>
          </motion.div>
        </div>

        <dl className="about-facts">
          {hero.facts.map(({ label, value }, index) => (
            <motion.div key={label} className="about-fact" {...enter(.8 + index * .08)}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </motion.div>
          ))}
        </dl>
      </Container>
    </section>
  )
}
