import { motion, useReducedMotion } from 'framer-motion'
import { Fragment, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import { about, ease } from '../MobileApp.data'
import type { ApartmentScene } from './apartmentScene'

const pad = (value: number) => String(value).padStart(2, '0')

// What the app is and how EMS delivers it, beside a 3D smart apartment. The model assembles as it comes into view, then its smart devices
// are labelled one after another; each label follows its point on the model as the model floats and leans toward the pointer.
export default function AboutSection() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ApartmentScene | null>(null)
  const spotRefs = useRef(new Map<string, HTMLLIElement>())
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const reducedMotion = useReducedMotion()
  const reveal = (delay = 0) => reducedMotion ? {} : {
    initial: { opacity: 0, y: 32 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-80px' },
    transition: { duration: .9, delay, ease },
  }

  // The 3D code loads with this section rather than with the page.
  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return undefined
    let disposed = false
    let visibility: IntersectionObserver | undefined
    let sizing: ResizeObserver | undefined
    void import('./apartmentScene').then(({ createApartmentScene }) => {
      if (disposed) return
      let scene: ApartmentScene
      try {
        scene = createApartmentScene(canvas, {
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          lite: window.matchMedia('(max-width: 767px)').matches,
          onFrame: points => {
            for (const [id, point] of Object.entries(points)) {
              const spot = spotRefs.current.get(id)
              spot?.style.setProperty('--sx', `${point.x.toFixed(1)}px`)
              spot?.style.setProperty('--sy', `${point.y.toFixed(1)}px`)
            }
          },
          onReady: () => setReady(true),
        })
      } catch {
        setFailed(true)
        return
      }
      sceneRef.current = scene
      const box = stage.getBoundingClientRect()
      scene.resize(box.width, box.height)
      sizing = new ResizeObserver(([entry]) => scene.resize(entry.contentRect.width, entry.contentRect.height))
      sizing.observe(stage)
      // It draws only while on screen, and assembles once a third of it is in view.
      let played = false
      visibility = new IntersectionObserver(([entry]) => {
        scene.setActive(entry.isIntersecting)
        if (!played && entry.intersectionRatio >= .35) {
          played = true
          scene.play()
        }
      }, { threshold: [0, .35] })
      visibility.observe(stage)
    }).catch(() => setFailed(true))
    return () => {
      disposed = true
      visibility?.disconnect()
      sizing?.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    sceneRef.current?.setPointer((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2)
  }

  return (
    <section className="app-section app-about" aria-labelledby="app-about-title">
      <Container className="app-about-grid">
        <div className="app-about-copy">
          <motion.p className="app-label" {...reveal()}>{about.label}</motion.p>
          <motion.h2 id="app-about-title" {...reveal(.06)}>
            {/* The space keeps the two lines apart in the heading's text; each line is a block, so it does not show. */}
            {about.titleLines.map((line, index) => <Fragment key={line}>{index > 0 && ' '}<span>{line}</span></Fragment>)}
          </motion.h2>
          <motion.p className="app-about-text" {...reveal(.12)}>{about.text}</motion.p>
          <ol className="app-about-steps">
            {about.steps.map((step, index) => (
              <motion.li key={step.title} {...reveal(.16 + index * .08)}>
                <span className="app-about-step-number" aria-hidden="true">{pad(index + 1)}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
          <motion.p className="app-about-note" {...reveal(.2)}>{about.note}</motion.p>
          <motion.div className="app-about-action" {...reveal(.24)}>
            <Link to={about.cta.to} className="brand-gradient-button app-button">{about.cta.label}<HiOutlineArrowRight aria-hidden="true" /></Link>
          </motion.div>
        </div>

        <div className="app-about-visual" data-ready={ready || undefined} onPointerMove={lean} onPointerLeave={() => sceneRef.current?.setPointer(0, 0)}>
          <span className="app-about-glow" aria-hidden="true" />
          <div ref={stageRef} className="app-about-stage">
            {failed
              ? <img className="app-about-fallback" src={about.fallback.src} alt={about.fallback.alt} width={about.fallback.width} height={about.fallback.height} loading="lazy" decoding="async" />
              : <canvas ref={canvasRef} className="app-about-canvas" role="img" aria-label={about.model} />}
            {!failed && (
              <ul className="app-about-spots" aria-label="Smart devices in the apartment">
                {about.spots.map(({ id, label, icon: Icon, side, reach = 2.5 }, index) => (
                  <li
                    key={id}
                    ref={element => { if (element) spotRefs.current.set(id, element); else spotRefs.current.delete(id) }}
                    className={`app-about-spot${side === 'left' ? ' is-left' : ''}`}
                    style={{ '--reach': `${reach}rem`, '--i': index } as CSSProperties}
                  >
                    <span className="app-about-spot-dot" aria-hidden="true" />
                    <span className="app-about-spot-line" aria-hidden="true" />
                    <span className="app-about-spot-badge">
                      <span className="app-about-spot-icon" aria-hidden="true"><Icon /></span>
                      <span className="app-about-spot-label">{label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Container>
    </section>
  )
}
