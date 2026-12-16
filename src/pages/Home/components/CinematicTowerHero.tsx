import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import { towerChapters, towerMaster, type TowerChapter } from '../Home.data'
import HeroIntro from './HeroIntro'
import { filmPosterUrl, filmStillUrl, filmSurroundUrl, LAST_CHAPTER, pickFilmQuality, TowerFilm, towerFilm, type FilmMove } from './towerFilm'
import { listenForTowerGestures } from './towerGestures'

gsap.registerPlugin(ScrollTrigger)

const ASPECT = towerFilm.aspect
/** The services, between the opening and the closing views: the chapters the index at the right lists. */
const services = towerChapters.flatMap((chapter, index) => (chapter.rail ? [{ chapter, index }] : []))
const SERVICES = services.length
/** The film has the gestures while the page is within this many px of its top. */
const AT_TOP = 2
/** How long the page takes to carry on to the services when a key asks to go on after the last view, in seconds. */
const RELEASE_SECONDS = 1.4
/**
 * A chapter's text starts coming in once its scene can be recognised, and no earlier than this long before the camera settles, in
 * seconds, so its last line lands as the camera does rather than while it is still on its way.
 */
const TEXT_LEAD = 1.6
/** The opening's text (the original hero's) starts coming in this long after the fly-in sets off, in seconds, and is all in well before
 * the camera lands. */
const OPENING_TEXT_DELAY = .45
/** The beat between one line of a chapter's text and the next as it comes in, in seconds (fitted to the time left before the camera
 * settles, within these bounds; the opening's lines, fewer and larger, take a longer beat), and how long each line takes. */
const LINE_BEAT = { min: .07, max: .2 }
const OPENING_BEAT = .3
const LINE_IN = .7
/** How long a chapter's text takes to fade and drift away as the camera leaves it, in ms (Home.css times it; the script then lets it drop
 * back, out of sight, ready to come in again). */
const TEXT_OUT = 650
/** How the crop and the index's line move with the camera: slow out, slow in, as the film's own course. */
const CAMERA_EASE = 'cubic-bezier(.42, 0, .25, 1)'
/** How long the picture takes to stand back into the opening view as the camera comes to rest on it, in seconds. */
const OPEN_SECONDS = 1.6
/** Leaving it, the picture closes in over the camera's own push towards the tower, so the two read as one move. */
const CLOSE_SECONDS = 3.2

if (import.meta.env.DEV) {
  towerChapters.forEach((chapter, index) => {
    if (towerFilm.chapters[index]?.id !== chapter.id) console.error(`Home hero: chapter ${index} is "${chapter.id}" here but "${towerFilm.chapters[index]?.id}" in towerFilm.json`)
  })
}

const pad = (value: number) => String(value).padStart(2, '0')
/** Keeps an edge of the film within `slack` of the screen's edge: covering the screen when the film is larger, inside it when smaller. */
const within = (value: number, slack: number) => Math.min(Math.max(value, Math.min(0, slack)), Math.max(0, slack))
/** Whether a film time lies in the stretch over which a chapter's scene can be recognised. */
const inScene = (index: number, time: number) => {
  const [from, to] = towerChapters[index].scene
  return time >= from - .02 && time <= to + .02
}

/** A chapter's heading: its first line upright and, when it has one, the second in italic beneath it. */
function ChapterHeading({ chapter }: { chapter: TowerChapter }) {
  return (
    <h2 className="home-film-heading">
      {chapter.title}
      {chapter.accent && <>{' '}<span className="home-film-heading-accent">{chapter.accent}</span></>}
    </h2>
  )
}

/** A service's text: label, heading, description, three capabilities and the way to the service. */
function ServiceText({ chapter, number }: { chapter: TowerChapter; number?: number }) {
  return (
    <>
      <p className="home-film-label">{number !== undefined && <span aria-hidden="true">{pad(number)}</span>}{chapter.label}</p>
      <ChapterHeading chapter={chapter} />
      {chapter.text && <p className="home-film-text">{chapter.text}</p>}
      {chapter.capabilities && (
        <ul className="home-film-capabilities" aria-label={`${chapter.label}: what it covers`}>
          {chapter.capabilities.map(([name, detail]) => <li key={name}><span>{name}</span>{detail}</li>)}
        </ul>
      )}
      {chapter.to && (
        <Link to={chapter.to} className="home-film-explore" aria-label={`${chapter.cta}: ${chapter.label}`}>
          {chapter.cta}<HiOutlineArrowRight aria-hidden="true" />
        </Link>
      )}
    </>
  )
}

type Mode = 'film' | 'still'
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

interface CinematicTowerHeroProps {
  /** Scrolls the page to a position over `duration` seconds, through the page's smooth scrolling when it has one. */
  scrollTo?: (top: number, duration?: number) => void
}

/**
 * The Home hero: a film around and through the EMS tower, one chapter per service.
 *
 * The page opens with the flight in to the tower, which plays by itself and slows as the camera arrives, and the opening text comes in as
 * it lands. From there one gesture (a turn of the wheel, a trackpad swipe however long its glide, a swipe on a touch screen, an arrow
 * key) flies the camera on to the next service, or back to the one before; the index at the right goes straight to any of them. The
 * text of a chapter leaves as the camera does, and the next chapter's comes in line by line once its scene can be recognised, landing as
 * the camera settles. The film plays from short videos and rests on sharp stills (towerFilm.ts). The hero holds the page at its top
 * meanwhile; after the closing view the next gesture scrolls on to the services, and scrolling back to the top gives the gestures back to
 * the film where it was left. Text, index and crop are set straight in the DOM, so React does not re-render while the film plays.
 * With reduced motion nothing plays: the tower stands as the hero and the chapters follow as a list, each with a still from its scene.
 */
export default function CinematicTowerHero({ scrollTo }: CinematicTowerHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const surroundRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const indexRefs = useRef<(HTMLButtonElement | null)[]>([])
  const countRef = useRef<HTMLSpanElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const announceRef = useRef<HTMLParagraphElement>(null)
  const filmRef = useRef<TowerFilm | null>(null)
  const scrollToRef = useRef(scrollTo)
  useEffect(() => { scrollToRef.current = scrollTo }, [scrollTo])
  const [mode, setMode] = useState<Mode>(() => (window.matchMedia(reducedMotionQuery).matches ? 'still' : 'film'))
  const [phone] = useState(() => window.matchMedia('(max-width: 767px)').matches)

  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery)
    const update = () => setMode(query.matches ? 'still' : 'film')
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const media = mediaRef.current
    if (mode !== 'film' || !section || !stage || !media) return undefined

    // ---------- The picture's frame ----------
    // The film covers the stage on landscape screens. On portrait screens covering would leave a sliver of it, so it fills the upper
    // part of the screen and fades into the navy, and the text stands under it. Either way it is cropped around the scene's subject.
    const box = { width: 0, height: 0, mediaWidth: 0, mediaHeight: 0, portrait: false, top: 0, open: { scale: 1, left: 0, top: 0 } }
    let framed = 0
    /** Whether the picture stands back, as in the opening view at rest (the fly-in fills the screen until it lands). */
    let stoodBack = false
    const measure = () => {
      const { width, height } = stage.getBoundingClientRect()
      const portrait = width / height < .95
      const mediaHeight = portrait ? Math.max(width / ASPECT, height * .6) : Math.max(height, width / ASPECT)
      Object.assign(box, { width, height, portrait, mediaHeight, mediaWidth: mediaHeight * ASPECT, top: portrait ? Math.max(48, height * .06) : 0 })
      media.style.width = `${box.mediaWidth.toFixed(1)}px`
      media.style.height = `${box.mediaHeight.toFixed(1)}px`
      stage.classList.toggle('is-portrait', portrait)
      // On wide screens the opening picture stands back (never enlarged, so it stays sharp) until the tower shows whole: its crown just
      // under the navigation, whose links then stand on plain sky, and the ground at its foot above the screen's edge. What that leaves
      // bare at the top and the sides is filled by a soft continuation of the same picture (.home-film-surround, set out here).
      const bar = document.querySelector('header.fixed')?.getBoundingClientRect().bottom ?? 0
      const clear = bar + 14
      const scale = portrait ? 1 : Math.min(1, Math.max(.78, (height - clear) / ((towerMaster.ground - towerMaster.top) * mediaHeight)))
      const natural = (height - mediaHeight) * (mediaHeight > height ? towerChapters[0].layout.focus[1] : .5)
      box.open = {
        scale,
        left: (width - scale * box.mediaWidth) / 2,
        top: portrait ? box.top : Math.max(natural, Math.min(height * .14, clear - towerMaster.top * scale * mediaHeight)),
      }
      const surround = surroundRef.current
      if (surround) {
        const [side, top] = [box.open.left, portrait ? 0 : box.open.top]
        surround.style.setProperty('--side', `${side > 1 ? Math.round(side) : -80}px`)
        surround.style.setProperty('--top', `${top > 1 ? Math.round(top) : -80}px`)
        surround.hidden = side <= 1 && top <= 1
      }
      // On wide screens the opening text (the original hero's) keeps to the room between the column's edge and the tower (Home.css caps
      // its width with this), so it never runs into the building. Portrait screens set it under the film, where it has the full width.
      const intro = panelRefs.current[0]
      if (portrait || !intro) stage.style.removeProperty('--intro-room')
      else {
        const towerLeft = width / 2 - towerMaster.halfWidth * box.mediaWidth * scale
        stage.style.setProperty('--intro-room', `${Math.max(0, Math.round(towerLeft - intro.getBoundingClientRect().left - 16))}px`)
      }
    }
    /** Crops the film around a chapter's subject, moving with the camera over `seconds`. */
    const frameOn = (chapter: number, seconds: number, back = chapter === 0) => {
      // The opening view's standing back is taken up briefly as the camera leaves it, and found again as it comes back to rest, so the
      // views between keep their own size (the BMS cutaway is held still).
      const opens = back !== stoodBack && seconds > 0
      const span = opens ? Math.min(seconds, back ? OPEN_SECONDS : CLOSE_SECONDS) : seconds
      const delay = opens && back ? seconds - span : 0
      framed = chapter
      stoodBack = back
      const [x, y] = towerChapters[chapter].layout.focus
      const open = back && !box.portrait
      const scale = open ? box.open.scale : 1
      const left = open ? box.open.left : within(box.width / 2 - x * box.mediaWidth, box.width - box.mediaWidth)
      const top = box.portrait ? box.top : open ? box.open.top : (box.height - box.mediaHeight) * (box.mediaHeight > box.height ? y : .5)
      media.style.transition = seconds ? `transform ${span}s ${CAMERA_EASE} ${delay}s` : 'none'
      media.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
      const surround = surroundRef.current
      if (surround) {
        surround.style.transition = seconds ? `opacity ${span}s ease ${delay}s` : 'none'
        surround.style.opacity = back ? '1' : '0'
      }
    }
    measure()

    // ---------- Text ----------
    // One chapter's text shows at a time (is-shown; Home.css brings its lines in one after another, a beat apart, and takes them away
    // together). The beat is fitted to the time left before the camera settles, so the last line lands with it.
    let shown = -2
    const leaving = new Map<HTMLElement, number>()
    const showText = (chapter: number, remaining: number) => {
      if (chapter === shown) return
      shown = chapter
      panelRefs.current.forEach((panel, index) => {
        if (!panel) return
        if (index === chapter) {
          const lines = Math.max(1, panel.childElementCount - 1)
          const most = index === 0 ? OPENING_BEAT : LINE_BEAT.max
          const beat = Math.min(most, Math.max(LINE_BEAT.min, (remaining - LINE_IN * .6) / lines))
          panel.style.setProperty('--beat', `${beat.toFixed(3)}s`)
        }
        // The text being left fades and drifts up, all of it together, then drops back out of sight.
        window.clearTimeout(leaving.get(panel))
        const leaves = index !== chapter && panel.classList.contains('is-shown')
        panel.classList.toggle('is-leaving', leaves)
        if (leaves) leaving.set(panel, window.setTimeout(() => panel.classList.remove('is-leaving'), TEXT_OUT))
        panel.classList.toggle('is-shown', index === chapter)
        // The others are laid out but invisible (Home.css): out of reach of the keyboard and screen readers.
        panel.inert = index !== chapter
      })
      stage.classList.toggle('has-text', chapter >= 0)
      // The pool of navy behind the text is fitted to the scene it stands on (Home.css, by the chapter's id).
      if (chapter >= 0) stage.dataset.text = towerChapters[chapter].id
    }

    // ---------- The index ----------
    const markIndex = (chapter: number, seconds: number) => {
      const service = Math.min(SERVICES, Math.max(0, chapter))
      indexRefs.current.forEach((button, index) => {
        if (!button) return
        const on = services[index].index === chapter
        button.classList.toggle('is-current', on)
        if (on) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      })
      if (countRef.current) countRef.current.textContent = pad(service)
      if (nameRef.current) nameRef.current.textContent = towerChapters[chapter].rail ?? ''
      const bar = barRef.current
      if (bar) {
        bar.style.transition = seconds ? `transform ${seconds}s ${CAMERA_EASE}` : 'none'
        bar.style.setProperty('--progress', (service / SERVICES).toFixed(4))
      }
    }

    // ---------- The film ----------
    let gestures: ReturnType<typeof listenForTowerGestures> | null = null
    let heading: 1 | -1 = 1
    const film = new TowerFilm(media, pickFilmQuality(box.mediaWidth), {
      state: (state, chapter, move: FilmMove | null) => {
        // Where the film is, for anything that wants to know without reading the picture (the tests, the profiler).
        stage.dataset.state = state
        stage.dataset.chapter = String(chapter)
        if (state === 'transitioning' && move) {
          heading = move.to >= move.from ? 1 : -1
          if (move.kind !== 'opening') {
            // The text of the chapter being left goes as the camera leaves; the cue goes for good once the visitor sets off.
            showText(-1, 0)
            stage.classList.add('is-exploring')
          }
          // The fly-in fills the screen; the picture stands back only as it lands (see the frames below).
          if (move.kind !== 'opening') frameOn(move.to, move.seconds)
          markIndex(move.to, move.kind === 'opening' ? 0 : move.seconds)
        }
        if (state === 'settled') {
          // Whatever is left of the scroll that brought the camera here (more turns of the wheel, a trackpad's glide, a finger still down)
          // is used up: only a new gesture, made on this view, moves on.
          gestures?.spend(heading)
          stage.classList.add('is-arrived')
          showText(chapter, 0)
          markIndex(chapter, 0)
          if (framed !== chapter) frameOn(chapter, 0)
          else if (chapter === 0 && !stoodBack) frameOn(0, OPEN_SECONDS)
          const current = towerChapters[chapter]
          if (announceRef.current) {
            announceRef.current.textContent = current.rail ? `${current.label}, ${chapter} of ${SERVICES}` : `${current.title} ${current.accent ?? ''}`.trim()
          }
        }
      },
      frame: (filmTime, remaining, move) => {
        if (move.kind === 'opening') {
          if (move.seconds - remaining >= OPENING_TEXT_DELAY) showText(0, remaining)
          if (!stoodBack && remaining <= OPEN_SECONDS) frameOn(0, Math.max(.4, remaining))
          return
        }
        if (move.kind === 'cut') { if (remaining <= move.seconds / 2 + .01) showText(move.to, remaining); return }
        if (remaining <= TEXT_LEAD && inScene(move.to, filmTime)) showText(move.to, remaining)
      },
    })
    filmRef.current = film
    showText(-1, 0)
    // Opened further down the page (a reload, a link back), the film waits on its closing view, as if the visitor had come through it.
    const startedBelow = window.scrollY > AT_TOP
    frameOn(startedBelow ? LAST_CHAPTER : 0, 0, false)
    markIndex(startedBelow ? LAST_CHAPTER : 0, 0)
    film.start(!startedBelow, LAST_CHAPTER)

    // ---------- The page around the film ----------
    // While the page is at its top the film has the gestures and the page holds still. After the closing view the next gesture scrolls
    // on; scrolling back to the top gives the gestures back to the film.
    let releasing = false
    let releaseTimer = 0
    const inside = () => !releasing && window.scrollY <= AT_TOP
    const release = () => {
      releasing = true
      window.clearTimeout(releaseTimer)
      releaseTimer = window.setTimeout(() => { releasing = false }, RELEASE_SECONDS * 1000 + 1000)
      const top = stage.offsetHeight
      if (scrollToRef.current) scrollToRef.current(top, RELEASE_SECONDS)
      else window.scrollTo({ top, behavior: 'smooth' })
    }
    const input = new AbortController()
    gestures = listenForTowerGestures({
      owns: inside,
      passes: direction => direction > 0 && film.state === 'settled' && film.chapter === LAST_CHAPTER,
      step: direction => film.step(direction),
      release,
    }, input.signal)
    window.addEventListener('scroll', () => { if (releasing && window.scrollY > AT_TOP) releasing = false }, { passive: true, signal: input.signal })

    // The handover: as the hero scrolls away after the film, its text clears and the picture sinks into the page's navy, so the next
    // section arrives on a calm ground instead of against a bright frame.
    const leave = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${Math.round(stage.offsetHeight * .9)}`,
      invalidateOnRefresh: true,
      onUpdate: self => stage.style.setProperty('--leave', self.progress.toFixed(3)),
      onRefresh: self => stage.style.setProperty('--leave', self.progress.toFixed(3)),
    })

    const resizer = new ResizeObserver(() => { measure(); frameOn(framed, 0, stoodBack) })
    resizer.observe(stage)
    let alive = true
    void document.fonts.ready.then(() => { if (alive) ScrollTrigger.refresh() })

    return () => {
      alive = false
      filmRef.current = null
      film.dispose()
      window.clearTimeout(releaseTimer)
      input.abort()
      resizer.disconnect()
      leave.kill()
      stage.style.removeProperty('--leave')
      stage.style.removeProperty('--intro-room')
      stage.classList.remove('is-portrait', 'is-arrived', 'is-exploring', 'has-text')
      delete stage.dataset.state
      delete stage.dataset.chapter
      delete stage.dataset.text
      leaving.forEach(timer => window.clearTimeout(timer))
      panelRefs.current.forEach(panel => {
        if (!panel) return
        panel.classList.remove('is-shown', 'is-leaving')
        panel.inert = false
      })
      media.removeAttribute('style')
    }
  }, [mode])

  const closing = towerChapters[towerChapters.length - 1]
  const poster = mode === 'still' ? filmStillUrl('hd', 0) : filmPosterUrl(phone)
  const posterSize = mode === 'still' || !phone ? towerFilm.stills.hd : { width: 960, height: 540 }
  const listStill = towerFilm.stills.sd

  return (
    <section ref={sectionRef} id="home-hero" className={`home-film is-${mode}`} aria-labelledby="home-hero-title">
      <div ref={stageRef} className="home-film-stage">
        <div ref={mediaRef} className="home-film-media" role="img" aria-label="A smart tower at dusk; the film flies the camera around and through it: its plant floors and rooftop plant, pump room, data center, connected apartment, AI control room and its digital twin">
          <img className="home-film-poster" src={poster} alt="" width={posterSize.width} height={posterSize.height} decoding="async" fetchPriority="high" />
        </div>
        <div className="home-film-scrim" aria-hidden="true" />
        <div className="home-film-shade" aria-hidden="true" />
        {mode === 'film' && <div ref={surroundRef} className="home-film-surround" aria-hidden="true"><span style={{ backgroundImage: `url("${filmSurroundUrl()}")` }} /><i /></div>}
        {mode === 'film' && <div className="home-film-veil" aria-hidden="true" />}

        <div className="home-film-panels container-ems">
          {/* The original hero's text, as it was, in the free space at the left of the tower: it comes in line by line as the camera flies in. */}
          <article ref={element => { panelRefs.current[0] = element }} className="home-film-panel is-intro home-hero-column">
            <HeroIntro technologies={false} />
          </article>
          {mode === 'film' && towerChapters.slice(1).map((chapter, offset) => {
            const index = offset + 1
            const ref = (element: HTMLElement | null) => { panelRefs.current[index] = element }
            if (chapter === closing) return (
              <article key={chapter.id} ref={ref} className={`home-film-panel is-${chapter.layout.align} is-closing`}>
                <p className="home-film-label">{chapter.label}</p>
                <ChapterHeading chapter={chapter} />
                {chapter.text && <p className="home-film-text">{chapter.text}</p>}
                <div className="home-film-actions">
                  {chapter.to && <AppButton to={chapter.to} className="home-film-action">{chapter.cta}<HiOutlineArrowRight aria-hidden="true" /></AppButton>}
                  {chapter.also && <Link to={chapter.also.to} className="home-film-explore">{chapter.also.cta}<HiOutlineArrowRight aria-hidden="true" /></Link>}
                </div>
              </article>
            )
            return (
              <article key={chapter.id} ref={ref} className={`home-film-panel is-${chapter.layout.align}`}>
                <ServiceText chapter={chapter} number={index} />
              </article>
            )
          })}
        </div>

        {mode === 'film' && (
          <>
            <nav className="home-film-index" aria-label="Services in the film">
              <p className="home-film-count" aria-hidden="true">
                <span ref={countRef}>00</span><span className="home-film-count-total"> / {pad(SERVICES)}</span>
                <span ref={nameRef} className="home-film-count-name" />
              </p>
              <div className="home-film-index-body">
                <span className="home-film-track" aria-hidden="true"><span ref={barRef} /></span>
                <ol>
                  {services.map(({ chapter, index }, position) => (
                    <li key={chapter.id}>
                      <button type="button" ref={element => { indexRefs.current[position] = element }} onClick={() => filmRef.current?.goTo(index)} aria-label={chapter.label}>
                        <span className="home-film-index-name">{chapter.rail}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
              <a href="#home-case-studies" className="home-film-skip">Skip the film</a>
            </nav>
            <div className="home-film-cue" aria-hidden="true">
              <span className="home-film-cue-text">Scroll to explore</span>
              <span className="home-scroll-line relative h-10 w-px overflow-hidden bg-white/15" />
            </div>
            <p ref={announceRef} className="sr-only" aria-live="polite" />
          </>
        )}
      </div>

      {mode === 'still' && (
        <div className="home-film-chapters container-ems">
          {towerChapters.slice(1).map((chapter, offset) => (
            <article key={chapter.id} className="home-film-chapter">
              <img src={filmStillUrl('sd', offset + 1)} alt="" width={listStill.width} height={listStill.height} loading="lazy" decoding="async" />
              <ServiceText chapter={chapter} />
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
