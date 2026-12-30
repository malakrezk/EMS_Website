import { motion, useReducedMotion } from 'framer-motion'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import { ease, hero } from '../About.data'

export default function HeroSection() {
  const reducedMotion = useReducedMotion()
  const enter = (delay: number) => reducedMotion ? {} : {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: .8, delay, ease },
  }

  return (
    <section className="about-hero" aria-labelledby="about-hero-title">
      <img src={hero.image} alt={hero.imageAlt} width={2880} height={1620} fetchPriority="high" decoding="async" className="about-hero-image" />
      <div aria-hidden="true" className="about-hero-shade" />

      <Container className="about-hero-inner">
        <div className="about-hero-copy">
          <motion.nav aria-label="Breadcrumb" className="about-breadcrumb" {...enter(0)}>
            <Link to="/" className="touch-target">Home</Link><span aria-hidden="true">/</span><span aria-current="page">About</span>
          </motion.nav>
          <motion.p className="eyebrow about-eyebrow" {...enter(.08)}><span aria-hidden="true" className="about-eyebrow-rule" />{hero.eyebrow}</motion.p>
          <motion.h1 id="about-hero-title" className="about-hero-title" {...enter(.16)}>
            {hero.titleLines.map((line, index) => <span key={line} className={index ? 'is-accent' : undefined}>{line} </span>)}
          </motion.h1>
          <motion.p className="about-hero-lead" {...enter(.26)}>{hero.lead}</motion.p>
          <motion.div className="about-hero-actions" {...enter(.34)}>
            <AppButton to={hero.primary.to}>{hero.primary.label}<HiOutlineArrowRight aria-hidden="true" /></AppButton>
            <AppButton variant="outline" to={hero.secondary.to}>{hero.secondary.label}</AppButton>
          </motion.div>
        </div>

        <motion.dl className="about-facts" {...enter(.44)}>
          {hero.facts.map(({ label, value }) => (
            <div key={label} className="about-fact">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </motion.dl>
      </Container>
    </section>
  )
}
