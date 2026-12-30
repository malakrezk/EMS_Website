import { motion, useInView, useReducedMotion, type Variants } from 'framer-motion'
import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { HiOutlineArrowUpRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import '../Home.css'
import PartnersRing from '../../../components/common/PartnersRing'
import { aboutMilestones, ease, featuredPartners, partnersIntro } from '../Home.data'
import FounderSection from './FounderSection'

const lastMilestone = aboutMilestones.length - 1

// Each market arrives a second after the one before; the line to it draws in that second (timed in Home.css).
const arrival = (index: number) => index

const markerMotion: Variants = {
  hidden: { opacity: 0, scale: .4 },
  shown: (index: number) => ({ opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 17, delay: arrival(index) } }),
}

// A ring spreads from each marker as it arrives; the latest market keeps signalling.
const pingMotion: Variants = {
  hidden: { opacity: 0, scale: 1 },
  shown: (index: number) => ({ opacity: [0, .75, 0], scale: [1, 1, 2.3], transition: { duration: 1.5, times: [0, .05, 1], ease: 'easeOut', delay: arrival(index) + .1, repeat: index === lastMilestone ? Infinity : 0, repeatDelay: 2.2 } }),
}

const cardMotion: Variants = {
  hidden: { opacity: 0, y: 28, filter: 'blur(8px)' },
  shown: (index: number) => ({ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .8, ease, delay: arrival(index) + .15 } }),
}

// Moves the card's glow to sit under the pointer.
const followPointer = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--spot-x', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--spot-y', `${event.clientY - box.top}px`)
}

export default function AboutSection() {
  const routeRef = useRef<HTMLOListElement>(null)
  const drawn = useInView(routeRef, { once: true, amount: .4 })
  const reducedMotion = useReducedMotion()

  return (
    <section id="home-about" className="home-major-section relative scroll-mt-20" aria-labelledby="home-about-title">
      <Container className="relative">
        <div className="home-about-lead">
          <div className="home-reveal home-about-copy">
            {/* The section's heading keeps the site's label style; the statement under it is the lead. */}
            <h2 id="home-about-title" className="section-eyebrow font-mono text-[clamp(.72rem,1vw,.9rem)] font-semibold uppercase tracking-[.3em] text-paint-primary">About EMS</h2>
            <p className="home-about-statement">EMS delivers integrated MEP, automation and smart infrastructure solutions that connect buildings, operations and technology across Egypt, Saudi Arabia and Oman.</p>
          </div>

          {/* The company's expansion in the order it happened. On first sight each market's marker arrives in turn, its card rising under it, and the line draws on to the next; with reduced motion it all simply appears. */}
          <motion.ol ref={routeRef} className="home-about-route" data-drawn={drawn || undefined} aria-label="How EMS has grown" initial={reducedMotion ? false : 'hidden'} animate={drawn || reducedMotion ? 'shown' : 'hidden'}>
            {aboutMilestones.map((milestone, index) => {
              const Icon = milestone.icon
              return <li key={milestone.id} className="home-about-step" style={{ '--step': index } as CSSProperties}>
                <motion.span className="home-about-marker" aria-hidden="true" custom={index} variants={markerMotion}>
                  {!reducedMotion && <motion.span className="home-about-ping" custom={index} variants={pingMotion} />}
                  <Icon />
                </motion.span>
                <span className="home-about-signal" aria-hidden="true" />
                <motion.div className="home-about-card" custom={index} variants={cardMotion} onPointerMove={followPointer}>
                  <h3>{milestone.title}</h3>
                  <p>{milestone.text}</p>
                </motion.div>
              </li>
            })}
          </motion.ol>
        </div>

        <div className="home-about-principles">
          {([['Our Mission', 'Analyze customer needs without compromising satisfaction—delivering economical, fast and high-quality solutions through full-scope MEP works and modern technologies.', 'Read our story'], ['Our Vision', 'Be a distinctive and independent MEP provider delivering modern, highly professional services across complete MEP requirements and the latest technologies.', 'Explore our direction']] as const).map(([title, text, cta], index) => (
            <motion.article key={title} initial={reducedMotion ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: .7, delay: index * .08, ease }}>
              <h3>{title}</h3>
              <p>{text}</p>
              <Link to="/about">{cta} <HiOutlineArrowUpRight aria-hidden="true" /></Link>
            </motion.article>
          ))}
        </div>

        <FounderSection />

        <section id="home-partners" aria-labelledby="home-partners-title">
          <div className="text-center">
            <h2 id="home-partners-title" className="home-partners-heading font-mono font-semibold uppercase text-paint-cyan">
              {partnersIntro.title}
            </h2>
            <span aria-hidden="true" className="mx-auto mt-5 block h-0.5 w-12 rounded-full bg-paint-cyan/60" />
            <p className="home-section-copy section-copy home-partners-copy mx-auto mt-5 text-slate-400">{partnersIntro.text}</p>
          </div>

          <PartnersRing partners={featuredPartners} />
        </section>
      </Container>
    </section>
  )
}
