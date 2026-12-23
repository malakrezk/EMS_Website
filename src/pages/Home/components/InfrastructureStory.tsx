import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { IconType } from 'react-icons'
import { HiOutlineArrowRight, HiOutlineArrowUturnLeft, HiOutlineArrowUturnRight } from 'react-icons/hi2'
import { TbAccessPoint, TbAirConditioning, TbAlertTriangle, TbBolt, TbBulb, TbDeviceDesktopAnalytics, TbDroplet, TbEngine, TbLeaf, TbLock, TbShieldCheck, TbSnowflake, TbUsers, TbWindow } from 'react-icons/tb'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import type { TwinScene, TwinStoryPath } from '../../DigitalTwin/components/twinScene'
import { images } from '../../../constants/images'
import { storyCallouts, storyChapters, type StoryIcon } from '../Home.data'

gsap.registerPlugin(ScrollTrigger)

const calloutIcons: Record<StoryIcon, IconType> = {
  hvac: TbAirConditioning, lighting: TbBulb, energy: TbBolt, security: TbShieldCheck, monitoring: TbDeviceDesktopAnalytics,
  climate: TbSnowflake, access: TbLock, curtains: TbWindow, pump: TbEngine, water: TbDroplet, signal: TbAccessPoint, alert: TbAlertTriangle,
  people: TbUsers, air: TbLeaf,
}

/** Scroll distance per chapter while the story is pinned, as a share of the screen's height. */
const CHAPTER_SCROLL = .85
const LAST = storyChapters.length - 1
/** The chapter the model rests on when motion is reduced: the data layer, with the building and its readings in one view. */
const STILL_CHAPTER = storyChapters.findIndex(chapter => chapter.id === 'data')
const chapterIndex = new Map(storyChapters.map((chapter, index) => [chapter.id, index]))
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/**
 * The model's path for the homepage, built once the scene module has loaded. Chapter k rests on view k + 1; view 0 is the approach:
 * the tower seen low from the street, which the camera rises from to the whole building as the section scrolls into place.
 */
async function loadScene() {
  const module = await import('../../DigitalTwin/components/twinScene')
  const { TWIN_LAYERS_OFF: off, TWIN_OPEN_FLOOR_Y: openFloor } = module
  const story: TwinStoryPath = {
    shots: [
      { r: 34, az: 82, el: 5, ty: 7.8 }, // the approach, from the street
      { r: 29, az: 40, el: 16, ty: 5 }, // the whole building and its systems
      { r: 14.5, az: 32, el: 44, ty: openFloor + .3 }, // automation, down into the opened floor
      { r: 26, az: 12, el: 15, ty: .6 }, // infrastructure, over the site to the network under it
      { r: 19, az: -72, el: 12, ty: 7 }, // monitoring, along the facade to the roof gateway
      { r: 21, az: -132, el: 13, ty: 5.4 }, // real-time data
      { r: 18, az: -170, el: 8, ty: 4.6 }, // predictive intelligence
      { r: 44, az: -220, el: 29, ty: 3.2 }, // the twin among the city
    ],
    states: [
      { ...off, edges: .06, fill: 1 },
      { ...off, edges: .06, fill: 1, network: .45 },
      { ...off, edges: .04, fill: 1, cut: 1 },
      { ...off, edges: .18, fill: 1, network: .3, scada: 1 },
      { ...off, edges: .12, fill: 1, overlay: .22, iot: 1 },
      { ...off, edges: .1, fill: 1, overlay: .6, network: 1, heat: 1 },
      { ...off, edges: .1, fill: 1, overlay: .5, network: .4, heat: 1, ai: 1, predict: 1 },
      { ...off, edges: .45, fill: 1, overlay: .12, network: 1, city: 1 },
    ],
    forecastAt: 6,
  }
  return { create: module.createTwinScene, story }
}

type Mode = 'scroll' | 'still' | 'fallback'

/**
 * Inside intelligent infrastructure: a pinned scroll story through one building, from the street to its digital twin.
 * The text, the labels pinned to the model and the rail are placed from one number, the story's progress, straight in the DOM, so React
 * does not re-render while scrolling. The pin and the text work from the start; the 3D model loads as the section approaches and then
 * takes over the easing. Scrolling back plays the story backwards. With reduced motion the stage is not pinned: the model rests on one
 * view and the chapters follow it as a plain list. Without WebGL a picture takes the model's place.
 */
export default function InfrastructureStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const calloutRefs = useRef<(HTMLDivElement | null)[]>([])
  const railRefs = useRef<(HTMLButtonElement | null)[]>([])
  const barRef = useRef<HTMLSpanElement>(null)
  const sceneRef = useRef<TwinScene | null>(null)
  const pinRef = useRef<ScrollTrigger | null>(null)
  const drag = useRef<{ id: number; x: number } | null>(null)
  const [mode, setMode] = useState<Mode>('scroll')

  // Places the chapter text, labels, rail and progress bar for a progress through the model's views (0 is the approach).
  const placeFrame = useCallback((progress: number, pinned: boolean) => {
    if (pinned) {
      panelRefs.current.forEach((panel, index) => {
        if (!panel) return
        // The opening text is already in place during the approach.
        const distance = index === 0 ? Math.max(0, progress - 1) : progress - (index + 1)
        const opacity = 1 - smooth(.26, .44, Math.abs(distance))
        panel.style.opacity = opacity.toFixed(3)
        panel.style.transform = `translate3d(0, ${(-distance * 48).toFixed(1)}px, 0)`
        panel.style.visibility = opacity < .01 ? 'hidden' : 'visible'
      })
      const current = Math.round(progress) - 1
      railRefs.current.forEach((button, index) => {
        if (!button) return
        const on = index === current
        if (on === button.classList.contains('is-current')) return
        button.classList.toggle('is-current', on)
        if (on) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      })
      if (barRef.current) barRef.current.style.transform = `scaleX(${clamp01((progress - 1) / LAST).toFixed(4)})`
    }
    const scene = sceneRef.current
    const viewport = viewportRef.current
    if (!scene || !viewport) return
    const width = viewport.clientWidth
    const height = viewport.clientHeight
    // Labels keep clear of the chapter text and rail at the foot of the stage: the rail on wide screens, the text on narrow ones.
    const floor = pinned ? height - (width >= 1024 ? 150 : height * .46) : height - 90
    storyCallouts.forEach((callout, index) => {
      const element = calloutRefs.current[index]
      if (!element) return
      const view = (chapterIndex.get(callout.chapter) ?? 0) + 1
      const opacity = 1 - smooth(.2, .38, Math.abs(progress - view))
      const point = scene.project(callout.anchor)
      const shown = opacity > .01 && point.visible && point.y < floor && (width >= 768 || Boolean(callout.phone))
      element.style.visibility = shown ? 'visible' : 'hidden'
      if (!shown) return
      element.style.opacity = opacity.toFixed(3)
      element.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
      // Labels near the right edge open to the left of their point, and labels near the navigation open below it, so they stay in view.
      element.classList.toggle('is-left', point.x > width - 230 || (width >= 768 && callout.side === 'left'))
      element.classList.toggle('is-below', point.y < 190)
    })
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const viewport = viewportRef.current
    if (!section || !stage || !viewport) return undefined
    const media = gsap.matchMedia()

    const start = (still: boolean) => {
      let cancelled = false
      let target = still ? STILL_CHAPTER + 1 : 0
      let cleanupScene: (() => void) | undefined
      setMode(still ? 'still' : 'scroll')
      const setTarget = (value: number) => {
        target = value
        if (sceneRef.current) sceneRef.current.setProgress(value)
        else placeFrame(value, true)
      }

      // The approach plays while the section rises into the screen; then the stage pins and the chapters follow.
      const triggers: ScrollTrigger[] = []
      if (!still) {
        triggers.push(ScrollTrigger.create({
          trigger: stage, start: 'top bottom', end: 'top top',
          onUpdate: self => { if (self.progress < 1) setTarget(self.progress) },
          onLeaveBack: () => setTarget(0),
        }))
        const pin = ScrollTrigger.create({
          trigger: stage,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * CHAPTER_SCROLL * LAST)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: self => setTarget(1 + self.progress * LAST),
        })
        triggers.push(pin)
        pinRef.current = pin
        // The page's other scroll effects were set up before this pin added its length; sorting by position and refreshing places
        // every one of them after it correctly.
        const refresh = () => { ScrollTrigger.sort(); ScrollTrigger.refresh() }
        refresh()
        setTarget(pin.progress > 0 ? 1 + pin.progress * LAST : 0)
        void document.fonts.ready.then(() => { if (!cancelled) refresh() })
      }

      // The model is built once the visitor starts towards it, or once the first screen has finished its entrance, whichever is first,
      // so building it never competes with the hero's opening.
      let requested = false
      const load = () => {
        if (requested || cancelled) return
        requested = true
        loader.disconnect()
        window.clearTimeout(idle)
        void loadScene().then(({ create, story }) => {
          const canvas = canvasRef.current
          if (cancelled || !canvas) return
          let scene: TwinScene
          try {
            scene = create(canvas, { lite: window.innerWidth < 768, still, story, onFrame: progress => placeFrame(progress, !still) })
          } catch {
            setMode('fallback')
            return
          }
          sceneRef.current = scene
          // Pinned, the model stands beside the text on wide screens and above it on narrow ones; over the plain list it is centred.
          const frame = () => {
            const { width, height } = viewport.getBoundingClientRect()
            scene.resize(width, height)
            const side = width >= 1024 && width / height > 1.15
            if (still) scene.setFraming(0, 0)
            else scene.setFraming(side ? .16 : 0, side ? -.02 : .16)
          }
          frame()
          scene.setProgress(target)
          const resizer = new ResizeObserver(frame)
          resizer.observe(viewport)
          const watcher = new IntersectionObserver(([view]) => scene.setActive(view.isIntersecting), { rootMargin: '120px' })
          watcher.observe(section)
          cleanupScene = () => {
            resizer.disconnect()
            watcher.disconnect()
            scene.dispose()
            sceneRef.current = null
          }
        }).catch(() => { if (!cancelled) setMode('fallback') })
      }
      // The story starts right under the first screen; it counts as approached once the visitor has scrolled a little.
      const loader = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load() }, { rootMargin: '0px 0px -40px 0px' })
      loader.observe(section)
      const idle = window.setTimeout(load, 2600)

      return () => {
        cancelled = true
        loader.disconnect()
        window.clearTimeout(idle)
        triggers.forEach(trigger => trigger.kill())
        pinRef.current = null
        cleanupScene?.()
        panelRefs.current.forEach(panel => panel?.removeAttribute('style'))
      }
    }

    media.add('(prefers-reduced-motion: no-preference)', () => start(false))
    media.add('(prefers-reduced-motion: reduce)', () => start(true))
    return () => media.revert()
  }, [placeFrame])

  // Takes the visitor to a chapter along the pinned scroll, or to its text when the chapters are a plain list.
  const goTo = (index: number) => {
    const pin = pinRef.current
    if (pin) {
      window.scrollTo({ top: pin.start + (pin.end - pin.start) * (index / LAST) + 2, behavior: 'smooth' })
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

  return (
    <section ref={sectionRef} id="home-story" className={`home-story is-${mode}`} aria-labelledby="home-story-title">
      <div ref={stageRef} className="home-story-stage">
        <div ref={viewportRef} className="home-story-viewport">
          {mode === 'fallback'
            ? <img className="home-story-fallback" src={images.twinBuildingPhotoreal} alt="A smart building with its HVAC, lighting, energy and security systems marked around it" />
            : <canvas
              ref={canvasRef}
              className="home-story-canvas"
              aria-hidden="true"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />}
          <div className="home-story-scrim" aria-hidden="true" />

          {mode !== 'fallback' && (
            <div className="home-story-callouts" aria-hidden="true">
              {storyCallouts.map((callout, index) => {
                const Icon = calloutIcons[callout.icon]
                return (
                  <div key={callout.id} ref={element => { calloutRefs.current[index] = element }} className={`home-story-callout${callout.alert ? ' is-alert' : ''}`}>
                    <span className="home-story-callout-dot" />
                    <span className="home-story-callout-stem" />
                    <span className="home-story-callout-tag">
                      <span className="home-story-callout-icon"><Icon /></span>
                      <span className="home-story-callout-body">
                        <strong>{callout.title}</strong>
                        {callout.rows.map(([label, value]) => <span key={label} className="home-story-callout-row"><span>{label}</span><span>{value}</span></span>)}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {mode !== 'fallback' && (
            <div className="home-story-tools">
              <span className="home-story-note">Illustrative model and readings</span>
              <div className="home-story-turn">
                <button type="button" onClick={() => sceneRef.current?.turn(-Math.PI / 6)} aria-label="Turn the model left"><HiOutlineArrowUturnLeft aria-hidden="true" /></button>
                <span>Turn the model</span>
                <button type="button" onClick={() => sceneRef.current?.turn(Math.PI / 6)} aria-label="Turn the model right"><HiOutlineArrowUturnRight aria-hidden="true" /></button>
              </div>
            </div>
          )}
        </div>

        {mode === 'scroll' && (
          <nav className="home-story-rail" aria-label="Inside intelligent infrastructure">
            <ol>
              {storyChapters.map((chapter, index) => chapter.rail && (
                <li key={chapter.id}>
                  <button type="button" ref={element => { railRefs.current[index] = element }} onClick={() => goTo(index)}>{chapter.rail}</button>
                </li>
              ))}
            </ol>
            <span className="home-story-bar" aria-hidden="true"><span ref={barRef} /></span>
          </nav>
        )}

        <div className="home-story-panels">
          {storyChapters.map((chapter, index) => (
            <article key={chapter.id} ref={element => { panelRefs.current[index] = element }} className={`home-story-panel is-${chapter.id}`} aria-labelledby={index === 0 ? 'home-story-title' : `home-story-${chapter.id}`}>
              {index === 0
                ? <h2 id="home-story-title" className="home-story-title">{chapter.title}</h2>
                : <h3 id={`home-story-${chapter.id}`} className="home-story-heading">{chapter.title}</h3>}
              <p className="home-story-text">{chapter.text}</p>
              {/* The way on to EMS's solutions opens and closes the story; only one chapter's text shows at a time. */}
              {chapter.id === 'intro' && (
                <div className="home-story-actions">
                  <AppButton to="/solutions" className="home-story-action">View Solutions<HiOutlineArrowRight aria-hidden="true" /></AppButton>
                  <a href="#home-services" className="home-story-skip">Skip to our solutions</a>
                </div>
              )}
              {chapter.id === 'twin' && (
                <div className="home-story-actions">
                  <AppButton to="/solutions" className="home-story-action">View Solutions<HiOutlineArrowRight aria-hidden="true" /></AppButton>
                  <Link to="/services/digital-twin" className="home-story-skip">Explore Digital Twin</Link>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
