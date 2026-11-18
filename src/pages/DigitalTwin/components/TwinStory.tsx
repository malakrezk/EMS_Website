import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import type { IconType } from 'react-icons'
import { HiOutlineArrowRight, HiOutlineArrowUturnLeft, HiOutlineArrowUturnRight } from 'react-icons/hi2'
import { TbAccessPoint, TbAirConditioning, TbAlertTriangle, TbBolt, TbBulb, TbDeviceDesktopAnalytics, TbDroplet, TbEngine, TbLeaf, TbLock, TbShieldCheck, TbSnowflake, TbUsers, TbWindow } from 'react-icons/tb'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import { images } from '../../../constants/images'
import { forecastMoments, twinCallouts, twinChapters, type TwinIcon } from '../DigitalTwin.data'
import { createTwinScene, TWIN_CHAPTER_COUNT, type TwinScene } from './twinScene'

gsap.registerPlugin(ScrollTrigger)

const calloutIcons: Record<TwinIcon, IconType> = {
  hvac: TbAirConditioning, energy: TbBolt, monitoring: TbDeviceDesktopAnalytics,
  security: TbShieldCheck, lighting: TbBulb, curtains: TbWindow, climate: TbSnowflake, access: TbLock,
  pump: TbEngine, water: TbDroplet, signal: TbAccessPoint, alert: TbAlertTriangle, people: TbUsers, air: TbLeaf,
}

/** The small trend chart on each label card: seven bars, the same for a label on every visit. */
const barsFor = (id: string) => {
  let seed = [...id].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) >>> 0
  return Array.from({ length: 7 }, (_, index) => {
    seed = (seed * 1103515245 + 12345) >>> 0
    return Math.round(30 + (seed % 50) + index * 3)
  })
}

const LAST = twinChapters.length - 1
/** Scroll distance per chapter, as a share of the screen's height. */
const CHAPTER_SCROLL = .9
const chapterOf = (id: string) => twinChapters.findIndex(chapter => chapter.id === id)
const MONITOR = chapterOf('monitor')
const PREDICT = chapterOf('predict')
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

type Mode = 'scroll' | 'still' | 'fallback'

/**
 * The pinned 3D story. The stage holds the twin, the chapter text, the labels pinned to the model and the chapter rail; scrolling
 * through the section moves one number, the story's progress, which the scene eases towards. The scene reports the eased value
 * after every frame, and the text and labels are placed from it directly in the DOM, so React does not re-render while scrolling.
 * With reduced motion the stage is not pinned: the twin rests on the monitoring view and the chapters follow it as a plain list.
 */
export default function TwinStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([])
  const railRefs = useRef<(HTMLButtonElement | null)[]>([])
  const progressRef = useRef<HTMLSpanElement>(null)
  const forecastFillRef = useRef<HTMLSpanElement>(null)
  const momentRefs = useRef<(HTMLLIElement | null)[]>([])
  const sceneRef = useRef<TwinScene | null>(null)
  const triggerRef = useRef<ScrollTrigger | null>(null)
  const drag = useRef<{ id: number; x: number } | null>(null)
  const [mode, setMode] = useState<Mode>('scroll')

  // Places the chapter text, the labels, the rail and the forecast for the eased progress the scene has just drawn.
  const placeFrame = useCallback((progress: number, pinned: boolean) => {
    const scene = sceneRef.current
    if (pinned) {
      panelRefs.current.forEach((panel, index) => {
        if (!panel) return
        const distance = progress - index
        const opacity = 1 - smooth(.26, .44, Math.abs(distance))
        panel.style.opacity = opacity.toFixed(3)
        panel.style.transform = `translate3d(0, ${(-distance * 48).toFixed(1)}px, 0)`
        panel.style.visibility = opacity < .01 ? 'hidden' : 'visible'
      })
      const current = Math.round(progress)
      railRefs.current.forEach((button, index) => {
        if (!button) return
        const on = index === current
        if (on !== button.classList.contains('is-current')) {
          button.classList.toggle('is-current', on)
          if (on) button.setAttribute('aria-current', 'step')
          else button.removeAttribute('aria-current')
        }
      })
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${(progress / LAST).toFixed(4)})`
      const forecast = smooth(PREDICT - .45, PREDICT + .45, progress)
      if (forecastFillRef.current) forecastFillRef.current.style.transform = `scaleX(${forecast.toFixed(4)})`
      const moment = Math.round(forecast * (forecastMoments.length - 1))
      momentRefs.current.forEach((item, index) => item?.classList.toggle('is-current', index === moment))
    }
    if (!scene) return
    // Labels near the right edge open to the left of their badge, so they stay on screen; some do on wide screens to clear a neighbour.
    const viewportWidth = viewportRef.current?.clientWidth ?? 0
    // Below 1400px the labels show their titles only (see DigitalTwin.css), so they need less room.
    const fullCard = viewportWidth >= 1400 ? 330 : 190
    const wide = viewportWidth >= 768
    twinCallouts.forEach((callout, index) => {
      const element = calloutRefs.current[index]
      if (!element) return
      const opacity = 1 - smooth(.2, .38, Math.abs(progress - chapterOf(callout.chapter)))
      const point = scene.project(callout.anchor)
      const shown = opacity > .01 && point.visible
      element.style.visibility = shown ? 'visible' : 'hidden'
      if (!shown) return
      element.style.opacity = opacity.toFixed(3)
      element.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
      element.classList.toggle('is-left', point.x > viewportWidth - (callout.compact ? 210 : fullCard) || (wide && callout.side === 'left'))
    })
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const viewport = viewportRef.current
    const canvas = canvasRef.current
    if (!section || !stage || !viewport || !canvas) return undefined
    const media = gsap.matchMedia()

    const start = (still: boolean) => {
      let scene: TwinScene
      try {
        scene = createTwinScene(canvas, { lite: window.innerWidth < 768, still, onFrame: progress => placeFrame(progress, !still) })
      } catch {
        setMode('fallback')
        return undefined
      }
      sceneRef.current = scene
      setMode(still ? 'still' : 'scroll')

      // While pinned the model sits beside the text on wide screens and above it on narrow ones; over the plain list it is centred.
      const frame = () => {
        const { width, height } = viewport.getBoundingClientRect()
        scene.resize(width, height)
        const side = width >= 1024 && width / height > 1.15
        if (still) scene.setFraming(0, 0)
        else scene.setFraming(side ? .17 : 0, side ? -.02 : .17)
      }
      frame()
      const resizer = new ResizeObserver(frame)
      resizer.observe(viewport)
      const watcher = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting), { rootMargin: '120px' })
      watcher.observe(section)

      let trigger: ScrollTrigger | null = null
      if (still) scene.setProgress(MONITOR)
      else {
        trigger = ScrollTrigger.create({
          trigger: stage,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * CHAPTER_SCROLL * LAST)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: self => scene.setProgress(self.progress * (TWIN_CHAPTER_COUNT - 1)),
        })
        scene.setProgress(trigger.progress * (TWIN_CHAPTER_COUNT - 1))
        triggerRef.current = trigger
        void document.fonts.ready.then(() => ScrollTrigger.refresh())
      }

      return () => {
        trigger?.kill()
        triggerRef.current = null
        resizer.disconnect()
        watcher.disconnect()
        scene.dispose()
        sceneRef.current = null
        panelRefs.current.forEach(panel => panel?.removeAttribute('style'))
      }
    }

    media.add('(prefers-reduced-motion: no-preference)', () => start(false))
    media.add('(prefers-reduced-motion: reduce)', () => start(true))
    return () => media.revert()
  }, [placeFrame])

  // Takes the visitor to a chapter: along the pinned scroll, or to its text when the chapters are a plain list.
  const goTo = (index: number) => {
    const trigger = triggerRef.current
    if (trigger) {
      window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * (index / LAST) + 2, behavior: 'smooth' })
      return
    }
    panelRefs.current[index]?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }

  // Dragging sideways turns the model; vertical movement is left to the page (touch-action: pan-y on the canvas).
  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    drag.current = { id: event.pointerId, x: event.clientX }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drag.current || drag.current.id !== event.pointerId) return
    sceneRef.current?.turn((event.clientX - drag.current.x) * -.006)
    drag.current.x = event.clientX
  }
  const endDrag = () => { drag.current = null }

  const railChapters = twinChapters.map((chapter, index) => ({ ...chapter, index })).filter(chapter => chapter.rail)

  return (
    <section ref={sectionRef} className={`twin-story is-${mode}`} aria-labelledby="twin-title">
      <div ref={stageRef} className="twin-stage">
        {/* The 3D view: the whole stage while pinned, a block above the chapter list otherwise. */}
        <div ref={viewportRef} className="twin-viewport">
          {mode === 'fallback'
            ? <img className="twin-fallback" src={images.serviceDigitalTwinDashboard} alt="The EMS Station 5 dashboard: energy, electrical and pump panels around a 3D model of the station" />
            : <canvas
              ref={canvasRef}
              className="twin-canvas"
              aria-hidden="true"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />}

          <div className="twin-callouts" aria-hidden="true">
            {twinCallouts.map((callout, index) => {
              const Icon = calloutIcons[callout.icon]
              return (
                <div key={callout.id} ref={element => { calloutRefs.current[index] = element }} className={`twin-callout${callout.alert ? ' is-alert' : ''}${callout.compact ? ' is-compact' : ''}`} style={callout.stem ? { '--stem': `${callout.stem}px` } as CSSProperties : undefined}>
                  <span className="twin-callout-dot" />
                  <span className="twin-callout-stem" />
                  <span className="twin-callout-tag">
                    <span className="twin-callout-icon"><Icon /></span>
                    <span className="twin-callout-label"><strong>{callout.title}</strong><span>{callout.text}</span></span>
                    <span className="twin-callout-bars">{barsFor(callout.id).map((bar, item) => <i key={item} style={{ height: `${bar}%` }} />)}</span>
                  </span>
                </div>
              )
            })}
          </div>

          {mode !== 'fallback' && (
            <div className="twin-turn">
              <button type="button" onClick={() => sceneRef.current?.turn(-Math.PI / 6)} aria-label="Turn the model left"><HiOutlineArrowUturnLeft aria-hidden="true" /></button>
              <span>Turn the model</span>
              <button type="button" onClick={() => sceneRef.current?.turn(Math.PI / 6)} aria-label="Turn the model right"><HiOutlineArrowUturnRight aria-hidden="true" /></button>
            </div>
          )}
        </div>

        {mode === 'scroll' && (
          <nav className="twin-rail" aria-label="Digital twin capabilities">
            <ol>
              {railChapters.map(chapter => (
                <li key={chapter.id}>
                  <button type="button" ref={element => { railRefs.current[chapter.index] = element }} onClick={() => goTo(chapter.index)}>{chapter.rail}</button>
                </li>
              ))}
            </ol>
          </nav>
        )}
        {mode === 'scroll' && <span className="twin-progress" aria-hidden="true"><span ref={progressRef} /></span>}

        <div className="twin-panels">
          {twinChapters.map((chapter, index) => (
            <article key={chapter.id} ref={element => { panelRefs.current[index] = element }} className={`twin-panel is-${chapter.id}`} aria-labelledby={index === 0 ? 'twin-title' : `twin-${chapter.id}`}>
              {index === 0
                ? <h1 id="twin-title" className="twin-display">{chapter.title}</h1>
                : <h2 id={`twin-${chapter.id}`} className="twin-heading">{chapter.title}</h2>}
              <p className={index === 0 ? 'twin-intro' : 'twin-text'}>{chapter.text}</p>
              {chapter.id === 'intro' && (
                <div className="twin-actions">
                  <AppButton to="/contact">Plan your digital twin<HiOutlineArrowRight aria-hidden="true" /></AppButton>
                  <button type="button" className="twin-link" onClick={() => goTo(chapterOf('bms'))}>See the systems</button>
                </div>
              )}
              {chapter.id === 'monitor' && <p className="twin-note">The building and its readings are illustrative.</p>}
              {chapter.id === 'predict' && (
                <div className="twin-forecast">
                  <ol>{forecastMoments.map((moment, item) => <li key={moment} ref={element => { momentRefs.current[item] = element }}>{moment}</li>)}</ol>
                  <span className="twin-forecast-bar" aria-hidden="true"><span ref={forecastFillRef} /></span>
                </div>
              )}
              {chapter.id === 'ems' && (
                <div className="twin-actions">
                  <AppButton to="/contact">Talk to our engineers<HiOutlineArrowRight aria-hidden="true" /></AppButton>
                  <Link to="/projects" className="twin-link">See our projects</Link>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
