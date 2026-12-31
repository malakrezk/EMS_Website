import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { HiMiniCheck, HiOutlineArrowDown, HiOutlineArrowRight, HiOutlineCursorArrowRays } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import { towerChapters, towerIntro, towerMaster, towerSkip, type TowerChapter, type TowerChapterCopy } from '../Home.data'
import { filmPosterUrl, filmStillUrl, filmSurroundUrl, LAST_CHAPTER, pickFilmQuality, TowerFilm, towerFilm, type FilmMove } from './towerFilm'
import { listenForTowerGestures } from './towerGestures'

gsap.registerPlugin(ScrollTrigger)

const ASPECT = towerFilm.aspect
/** The services, between the opening and the closing views: the chapters the index along the foot of the film goes to. */
const services = towerChapters.slice(1, -1)
const SERVICES = services.length
/**
 * A chapter's text starts coming in once its scene can be recognised, and no earlier than this long before the camera settles, in
 * seconds, so its last line lands as the camera does rather than while it is still on its way.
 */
const TEXT_LEAD = 1.6
/** The beat between one line of a chapter's text and the next as it comes in, in seconds (fitted to the time left before the camera
 * settles, within these bounds), and how long each line takes. */
const LINE_BEAT = { min: .07, max: .2 }
const LINE_IN = .7
/** How long a chapter's text takes to fade and drift away as the camera leaves it, in ms (Home.css times it; the script then lets it drop
 * back, out of sight, ready to come in again). */
const TEXT_OUT = 650
/** Leaving the opening view for a service, the camera waits this long, in ms, for the introduction to fade (Home.css) before it sets off. */
const INTRO_OUT = 400
/** The film has the gestures while it fills the screen, to within this many px. */
const AT_EDGE = 2
/** How much of the screen the film must fill, scrolled to from the section above, before its flight in sets off. */
const BEGIN_AT = .6
/** A scroll that comes to rest this close to the film, as a share of the screen's height, on its way there, is carried the rest of the way. */
const NEARLY = .12
/** How long the page takes to carry on when a key asks to go on after the last view, or back before the first, in seconds. */
const RELEASE_SECONDS = 1.4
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

/** Keeps an edge of the film within `slack` of the screen's edge: covering the screen when the film is larger, inside it when smaller. */
const within = (value: number, slack: number) => Math.min(Math.max(value, Math.min(0, slack)), Math.max(0, slack))
/** Whether a film time lies in the stretch over which a chapter's scene can be recognised. */
const inScene = (index: number, time: number) => {
  const scene = towerChapters[index].copy?.scene
  return !!scene && time >= scene[0] - .02 && time <= scene[1] + .02
}

/** A service's text: its name after a short line, the heading, what it covers point by point and the way to the service. */
function ServiceText({ chapter, copy }: { chapter: TowerChapter; copy: TowerChapterCopy }) {
  return (
    <>
      <p className="home-film-label">{chapter.label}</p>
      <h2 className="home-film-heading">{copy.title}{' '}<span className="home-film-heading-accent">{copy.accent}</span></h2>
      <ul className="home-film-points" aria-label={`${chapter.label}: what it covers`}>
        {copy.points.map(point => <li key={point}><HiMiniCheck aria-hidden="true" />{point}</li>)}
      </ul>
      <Link to={copy.to} className="home-film-explore" aria-label={`${copy.cta}: ${chapter.label}`}>
        {copy.cta}<HiOutlineArrowRight aria-hidden="true" />
      </Link>
    </>
  )
}

/** A sector's place in its list, for Home.css to bring the sectors in one after another. */
type SectorStyle = CSSProperties & { '--order': number }

/**
 * The opening view's introduction: a small label, the headline in the serif of the services' headings, a line on the section, the sectors
 * it serves (one under another, each after its icon in a lit badge, as words only) and how to go through it, one block to a line as it
 * comes in; the sectors one after another, in their order.
 */
function TowerIntro() {
  return (
    <>
      <p className="home-film-intro-label">{towerIntro.label}</p>
      <h2 className="home-film-heading home-film-intro-heading">{towerIntro.title}{' '}<span className="home-film-heading-accent">{towerIntro.accent}</span></h2>
      <p className="home-film-text">{towerIntro.text}</p>
      <ul className="home-film-intro-sectors" aria-label={towerIntro.sectorsLabel}>
        {towerIntro.sectors.map(({ id, name, icon: Icon }, order) => {
          const style: SectorStyle = { '--order': order }
          return <li key={id} style={style}><span className="home-film-intro-sector-badge" aria-hidden="true"><Icon /></span>{name}</li>
        })}
      </ul>
      <p className="home-film-intro-hint"><HiOutlineCursorArrowRays aria-hidden="true" />{towerIntro.hint}</p>
    </>
  )
}

type Mode = 'film' | 'still'
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

interface CinematicTowerHeroProps {
  /** Scrolls the page to a position over `duration` seconds (0: at once), through the page's smooth scrolling when it has one. */
  scrollTo?: (top: number, duration?: number) => void
  /** Keeps the page's smooth scrolling, when it has one, from gliding on past a position in the direction it is going. */
  stopAt?: (top: number, direction: 1 | -1) => void
  /** Set when the flight in may be fetched, before the visitor gets here (the section above has what it needs): the connection's speed in
   * bytes a second, or 0 if it is not known. */
  prepare?: number | null
}

/**
 * The second section of the Home page: a film around and through the EMS tower, one chapter per service. Each service's text stands
 * beside its scene, and a row of buttons along the foot of the film, one per service, lights the one on screen. Over the opening view a
 * short introduction stands at the left of the tower (TowerIntro), and goes before the camera sets off for a service.
 *
 * As it comes into view under the opening film (OpeningFilmHero) it begins with the flight in to the tower, which plays by itself and slows
 * as the camera arrives. From there one gesture (a turn of the wheel, a trackpad swipe however long its glide, a swipe on a touch screen,
 * an arrow key) flies the camera on to the next service, or back to the one before; the buttons go straight to any of them. The text of a
 * service leaves as the camera does, and the next one's comes in line by line once its scene can be recognised, landing as the camera
 * settles. The
 * film plays from short videos and rests on sharp stills (towerFilm.ts). It holds the page meanwhile: it stays on screen (position: sticky)
 * over a stretch of the page, .home-film-hold, so a fast scroll comes to rest on it from either side. After the closing view the next
 * gesture scrolls on to the projects, before the opening view back up to the section above, and scrolling back gives the gestures back to
 * the film where it was left. Text, index and crop are set straight in the DOM, so React does not re-render while the film plays.
 * With reduced motion nothing plays: the tower stands in the section and the chapters follow as a list, each with a still from its scene.
 */
export default function CinematicTowerHero({ scrollTo, stopAt, prepare = null }: CinematicTowerHeroProps) {
  const holdRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const surroundRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  /** The services' text, by chapter. */
  const panelRefs = useRef<(HTMLElement | null)[]>([])
  const indexRefs = useRef<(HTMLButtonElement | null)[]>([])
  const barRef = useRef<HTMLSpanElement>(null)
  const announceRef = useRef<HTMLParagraphElement>(null)
  const filmRef = useRef<TowerFilm | null>(null)
  /** A service chosen on the index (set up with the film, which it sets off). */
  const selectRef = useRef<(chapter: number) => void>(() => undefined)
  const pageRef = useRef({ scrollTo, stopAt })
  useEffect(() => { pageRef.current = { scrollTo, stopAt } }, [scrollTo, stopAt])
  const [mode, setMode] = useState<Mode>(() => (window.matchMedia(reducedMotionQuery).matches ? 'still' : 'film'))
  const [phone] = useState(() => window.matchMedia('(max-width: 767px)').matches)

  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery)
    const update = () => setMode(query.matches ? 'still' : 'film')
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    const hold = holdRef.current
    const stage = stageRef.current
    const media = mediaRef.current
    if (mode !== 'film' || !hold || !stage || !media) return undefined

    // ---------- The picture's frame ----------
    // The film covers the stage, cropped around the scene's subject: its top and bottom on very wide screens, its sides on upright ones.
    const box = { width: 0, height: 0, mediaWidth: 0, mediaHeight: 0, open: { scale: 1, left: 0, top: 0 } }
    let framed = 0
    /** Whether the picture stands back, as in the opening view (the fly-in included). */
    let stoodBack = false
    const measure = () => {
      const { width, height } = stage.getBoundingClientRect()
      const mediaHeight = Math.max(height, width / ASPECT)
      Object.assign(box, { width, height, mediaHeight, mediaWidth: mediaHeight * ASPECT })
      media.style.width = `${box.mediaWidth.toFixed(1)}px`
      media.style.height = `${box.mediaHeight.toFixed(1)}px`
      // On wide screens the opening picture stands back (never enlarged, so it stays sharp) until the tower shows whole: its crown just
      // under the navigation, whose links then stand on plain sky, and the ground at its foot above the screen's edge. What that leaves
      // bare at the top and the sides is filled by a soft continuation of the same picture (.home-film-surround, set out here).
      const bar = document.querySelector('header.fixed')?.getBoundingClientRect().bottom ?? 0
      const clear = bar + 14
      const scale = Math.min(1, Math.max(.78, (height - clear) / ((towerMaster.ground - towerMaster.top) * mediaHeight)))
      const natural = (height - mediaHeight) * (mediaHeight > height ? towerChapters[0].layout.focus[1] : .5)
      box.open = {
        scale,
        left: (width - scale * box.mediaWidth) / 2,
        top: Math.max(natural, Math.min(height * .14, clear - towerMaster.top * scale * mediaHeight)),
      }
      const surround = surroundRef.current
      if (surround) {
        const { left: side, top } = box.open
        surround.style.setProperty('--side', `${side > 1 ? Math.round(side) : -80}px`)
        surround.style.setProperty('--top', `${top > 1 ? Math.round(top) : -80}px`)
        surround.hidden = side <= 1 && top <= 1
      }
    }
    /** Crops the film around a chapter's subject, moving with the camera over `seconds`. */
    const frameOn = (chapter: number, seconds: number, back = chapter === 0) => {
      // The opening view's standing back is taken up briefly as the camera leaves it, and found again as it comes back to rest, so the
      // views between keep their own size.
      const opens = back !== stoodBack && seconds > 0
      const span = opens ? Math.min(seconds, back ? OPEN_SECONDS : CLOSE_SECONDS) : seconds
      const delay = opens && back ? seconds - span : 0
      framed = chapter
      stoodBack = back
      const [x, y] = towerChapters[chapter].layout.focus
      const scale = back ? box.open.scale : 1
      const left = back ? box.open.left : within(box.width / 2 - x * box.mediaWidth, box.width - box.mediaWidth)
      const top = back ? box.open.top : (box.height - box.mediaHeight) * (box.mediaHeight > box.height ? y : .5)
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
    // One service's text shows at a time (is-shown; Home.css brings its lines in one after another, a beat apart, and takes them away
    // together). The beat is fitted to the time left before the camera settles, so the last line lands with it. The opening view's text is
    // the introduction (below); the closing view has none.
    let shown = -2
    const leaving = new Map<HTMLElement, number>()
    const showText = (chapter: number, remaining: number) => {
      if (chapter === shown) return
      shown = chapter
      panelRefs.current.forEach((panel, index) => {
        if (!panel) return
        if (index === chapter) {
          const lines = Math.max(1, panel.childElementCount - 1)
          const beat = Math.min(LINE_BEAT.max, Math.max(LINE_BEAT.min, (remaining - LINE_IN * .6) / lines))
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
      const hasText = !!panelRefs.current[chapter]
      stage.classList.toggle('has-text', hasText)
      // The pool of navy behind the text is fitted to the scene it stands on (Home.css, by the chapter's id).
      if (hasText) stage.dataset.text = towerChapters[chapter].id
    }

    // ---------- The index ----------
    /** The service picked from the index that the camera goes on to as soon as it lands, if any (TowerFilm.goTo). */
    const picked = () => filmRef.current?.next ?? null
    /** Lights a chapter's button: the one on screen, or the one just chosen. */
    const lightIndex = (chapter: number) => {
      indexRefs.current.forEach((button, index) => {
        if (!button) return
        const on = index + 1 === chapter
        button.classList.toggle('is-current', on)
        if (on) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
      })
    }
    /**
     * Marks the button of a service chosen as busy until the camera sets off for it, or clears the mark (null): on a slow connection the
     * flight's video may still be on its way, and the button shows meanwhile that the press was taken (Home.css).
     */
    const markWaiting = (chapter: number | null) => {
      indexRefs.current.forEach((button, index) => {
        if (!button) return
        if (index + 1 === chapter) button.setAttribute('aria-busy', 'true')
        else button.removeAttribute('aria-busy')
      })
    }
    const markIndex = (chapter: number, seconds: number) => {
      const service = Math.min(SERVICES, Math.max(0, chapter))
      // The service picked stays lit on the way there, through a view passed on the way (BMS goes by the opening view).
      lightIndex(picked() ?? chapter)
      const bar = barRef.current
      if (bar) {
        bar.style.transition = seconds ? `transform ${seconds}s ${CAMERA_EASE}` : 'none'
        bar.style.setProperty('--progress', (service / SERVICES).toFixed(4))
      }
    }

    // ---------- The introduction ----------
    // Over the opening view, a few words on the section stand at the left of the tower: the opening view's text (panelRefs[0]), shown and
    // taken away as a service's is. It comes in as the camera lands on the view, and goes before the camera sets off from it for a service,
    // however that is asked for: the camera waits INTRO_OUT for it, the button of the service chosen lit at once.
    /** The move waiting for the introduction to go, and its timer. */
    let departing: (() => void) | null = null
    let departure = 0
    /**
     * The text to show for a chapter: the opening view's introduction stays away while the camera is about to leave the view, or only
     * passes it on the way to a service picked (chosen mid-flight, or BMS from further on).
     */
    const textFor = (chapter: number) => (chapter === 0 && (departing || picked() !== null) ? -1 : chapter)
    /** Sets the camera off for chapter `to` by `go`: at once, or once the introduction has gone. A later choice made meanwhile goes instead. */
    const leaveIntro = (to: number, go: () => void) => {
      if (!departing && shown !== 0) { go(); return }
      lightIndex(to)
      const waiting = !!departing
      departing = go
      if (waiting) return
      showText(-1, 0)
      departure = window.setTimeout(() => {
        const move = departing
        departing = null
        move?.()
      }, INTRO_OUT)
    }
    /** The page is leaving the film instead (back up to the section above): the move waiting on the introduction is called off. */
    const stay = () => {
      if (!departing) return
      window.clearTimeout(departure)
      departing = null
      markWaiting(null)
      markIndex(0, 0)
      showText(textFor(0), 0)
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
          // The picture is moving: nothing is waited for any more.
          markWaiting(null)
          heading = move.to >= move.from ? 1 : -1
          if (move.kind !== 'opening') {
            // The text of the chapter being left goes as the camera leaves; the cue goes for good once the visitor sets off.
            showText(-1, 0)
            stage.classList.add('is-exploring')
          }
          // The fly-in plays in the opening view's own frame (set below), so only the moves between views reframe the picture.
          if (move.kind !== 'opening') frameOn(move.to, move.seconds)
          markIndex(move.to, move.kind === 'opening' ? 0 : move.seconds)
        }
        if (state === 'settled') {
          // Whatever is left of the scroll that brought the camera here (more turns of the wheel, a trackpad's glide, a finger still down)
          // is used up: only a new gesture, made on this view, moves on.
          gestures?.spend(heading)
          // Arrived. A service picked mid-flight is set off for next and waited for meanwhile, so its button says so; with nothing more
          // picked, or here at the very service picked, nothing is waited for.
          const awaited = picked()
          markWaiting(awaited !== null && awaited !== chapter ? awaited : null)
          stage.classList.add('is-arrived')
          showText(textFor(chapter), 0)
          markIndex(chapter, 0)
          if (chapter === 0 || chapter === LAST_CHAPTER) rest()
          rewindAbove()
          if (framed !== chapter) frameOn(chapter, 0)
          else if (chapter === 0 && !stoodBack) frameOn(0, OPEN_SECONDS)
          if (announceRef.current) announceRef.current.textContent = chapter >= 1 && chapter <= SERVICES ? `${towerChapters[chapter].label}, ${chapter} of ${SERVICES}` : towerChapters[chapter].label
        }
      },
      frame: (filmTime, remaining, move) => {
        // The introduction comes in as the flight in lands.
        if (move.kind === 'opening') {
          if (remaining <= TEXT_LEAD) showText(textFor(0), remaining)
          return
        }
        // A service's text comes in as its scene can be recognised; across several chapters, halfway through the cross-fade. The
        // introduction comes back as the camera lands on the opening view.
        if (move.kind === 'cut') { if (remaining <= move.seconds / 2 + .01) showText(textFor(move.to), remaining); return }
        if (remaining <= TEXT_LEAD && (move.to === 0 || inScene(move.to, filmTime))) showText(textFor(move.to), remaining)
      },
    })
    filmRef.current = film
    showText(-1, 0)
    // The flight in plays where the opening view rests, standing back on a wide screen from its first frame. Filling the screen and standing
    // back only as it landed, the picture shrank and slid while the camera still flew in, and seemed to pull back against it with a jolt.
    frameOn(0, 0)
    markIndex(0, 0)

    // ---------- The page around the film ----------
    // The stage stays on screen over a stretch of the page (hold), between `first` and `last`. Anywhere in it the film has the gestures and
    // the page holds still; where in it makes no difference to the eye, so the page is put at its first edge when the film is at its
    // beginning, and at its last when it is at its end, ready to scroll out of it that way without a dead stretch.
    const edges = () => {
      const first = Math.round(hold.getBoundingClientRect().top + window.scrollY)
      return { first, last: first + hold.offsetHeight - stage.offsetHeight }
    }
    const jump = (top: number) => {
      if (Math.abs(window.scrollY - top) < 1) return
      if (pageRef.current.scrollTo) pageRef.current.scrollTo(top, 0)
      else window.scrollTo({ top, behavior: 'instant' })
    }
    const glide = (top: number, seconds: number) => {
      if (pageRef.current.scrollTo) pageRef.current.scrollTo(top, seconds)
      else window.scrollTo({ top, behavior: 'smooth' })
    }
    let releasing = false
    let releaseTimer = 0
    const onFilm = (y: number, { first, last }: ReturnType<typeof edges>) => y >= first - AT_EDGE && y <= last + AT_EDGE
    const inside = () => !releasing && onFilm(window.scrollY, edges())
    const rest = () => {
      if (!inside()) return
      const { first, last } = edges()
      jump(film.chapter === LAST_CHAPTER ? last : first)
    }
    const release = (direction: 1 | -1) => {
      releasing = true
      window.clearTimeout(releaseTimer)
      releaseTimer = window.setTimeout(() => { releasing = false }, RELEASE_SECONDS * 1000 + 1000)
      const { first, last } = edges()
      glide(direction > 0 ? last + stage.offsetHeight : Math.max(0, first - stage.offsetHeight), RELEASE_SECONDS)
    }
    /** Gone up past the film, out of sight above it, while it rests on another view: it goes back to its opening view (TowerFilm.rewind). */
    const rewindAbove = () => { if (window.scrollY <= edges().first - stage.offsetHeight + AT_EDGE) film.rewind() }
    /** A scroll this way goes on past the film: after its last view, or back before its first. */
    const passes = (direction: 1 | -1) => (direction > 0 ? film.state === 'settled' && film.chapter === LAST_CHAPTER : film.atStart)
    const input = new AbortController()
    gestures = listenForTowerGestures({
      owns: inside,
      passes,
      // On from the opening view, the introduction goes first.
      step: direction => {
        if (direction > 0 && film.state === 'settled' && film.chapter === 0) leaveIntro(1, () => film.step(1))
        else film.step(direction)
      },
      release: direction => {
        stay()
        release(direction)
      },
    }, input.signal)
    // The button chosen lights at once; the camera goes there now, or from wherever it lands if it is on its way (TowerFilm.goTo).
    selectRef.current = chapter => {
      lightIndex(chapter)
      // Until the camera sets off, the button shows that the press was taken; a press on the service already on screen asks for nothing.
      if (film.state !== 'settled' || film.chapter !== chapter) markWaiting(chapter)
      leaveIntro(chapter, () => film.goTo(chapter))
    }

    // Scrolled to from either side, the page comes to rest on the film and goes no further. Only a wheel or a finger is held so: the
    // keyboard, the scrollbar and links (the way past the film, Explore Sectors) go where they are sent.
    let scrolledBy: 'hand' | 'other' = 'other'
    let touching = false
    let touched = false
    let lastY = window.scrollY
    let idleTimer = 0
    const byHand = () => { scrolledBy = 'hand' }
    const byOther = () => { scrolledBy = 'other' }
    /** Ends a touch screen's own glide, which runs on whatever the page is told: for a moment there is nothing to scroll. */
    const settle = () => {
      const root = document.documentElement
      if (!touched || root.style.overflow) return
      root.style.overflowY = 'hidden'
      requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowY = '' }))
    }
    const listen = { capture: true, passive: true, signal: input.signal }
    window.addEventListener('wheel', () => { touched = false; byHand() }, listen)
    window.addEventListener('touchmove', () => { touching = touched = true; byHand() }, listen)
    window.addEventListener('touchend', () => { touching = false }, listen)
    window.addEventListener('touchcancel', () => { touching = false }, listen)
    for (const type of ['keydown', 'click', 'mousedown']) window.addEventListener(type, byOther, listen)
    window.addEventListener('scroll', () => {
      const y = window.scrollY
      const from = lastY
      lastY = y
      const bounds = edges()
      const { first, last } = bounds
      const wasIn = onFilm(from, bounds)
      const isIn = onFilm(y, bounds)
      if (y < from) rewindAbove()
      if (releasing) { if (!isIn) releasing = false; return }
      window.clearTimeout(idleTimer)
      // Once it has stopped, the page is put at the film's edge, ready to leave it.
      if (isIn) idleTimer = window.setTimeout(() => { if (!touching) rest() }, 260)
      if (scrolledBy !== 'hand') return
      const direction = y >= from ? 1 : -1
      // Thrown on past the film by a swipe made while the page was still on its way to it.
      if (wasIn) {
        if (isIn || passes(direction)) return
        jump(direction > 0 ? last : first)
        settle()
        rest()
        lastY = window.scrollY
        return
      }
      const edge = direction > 0 ? first : last
      // Arrived, or thrown clean over it in one frame.
      if (isIn) { settle(); rest(); return }
      if ((from < first && y > last) || (from > last && y < first)) { jump(edge); settle(); rest(); return }
      if ((edge - y) * direction <= 0) return
      pageRef.current.stopAt?.(edge, direction)
      // All but there, and the scroll has died down.
      if (Math.abs(edge - y) < stage.offsetHeight * NEARLY) idleTimer = window.setTimeout(() => { if (!touching) glide(edge, .8) }, 260)
    }, { passive: true, signal: input.signal })

    // The flight in sets off once the film has most of the screen. First seen from further down the page (a link, the End key), it waits on
    // its closing view instead, as if the visitor had come through it.
    const beginning = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.intersectionRatio >= BEGIN_AT)) return
      beginning.disconnect()
      const below = window.scrollY > edges().last + AT_EDGE
      if (below) { frameOn(LAST_CHAPTER, 0, false); markIndex(LAST_CHAPTER, 0) }
      film.start(!below, LAST_CHAPTER)
    }, { threshold: BEGIN_AT })
    beginning.observe(stage)

    // The handover: as the hero scrolls away after the film, the picture sinks into the page's navy, so the next
    // section arrives on a calm ground instead of against a bright frame.
    const leave = ScrollTrigger.create({
      trigger: hold,
      start: () => `top+=${hold.offsetHeight - stage.offsetHeight} top`,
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
      selectRef.current = () => undefined
      film.dispose()
      window.clearTimeout(releaseTimer)
      window.clearTimeout(idleTimer)
      window.clearTimeout(departure)
      beginning.disconnect()
      input.abort()
      resizer.disconnect()
      leave.kill()
      stage.style.removeProperty('--leave')
      stage.classList.remove('is-arrived', 'is-exploring', 'has-text')
      indexRefs.current.forEach(button => button?.removeAttribute('aria-busy'))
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

  useEffect(() => { if (prepare !== null) filmRef.current?.prepareOpening(prepare) }, [prepare, mode])

  const poster = mode === 'still' ? filmStillUrl('hd', 0) : filmPosterUrl(phone)
  const posterSize = mode === 'still' || !phone ? towerFilm.stills.hd : { width: 960, height: 540 }
  const listStill = towerFilm.stills.sd

  return (
    <section id="home-hero" className={`home-film is-${mode}`} aria-label="Inside the EMS smart tower">
      <div ref={holdRef} className="home-film-hold">
        <div ref={stageRef} className="home-film-stage">
          <div ref={mediaRef} className="home-film-media" role="img" aria-label="A smart tower at dusk; the film flies the camera around and through it: its plant floors and rooftop plant, pump room, data center, connected apartment, AI control room and its digital twin">
            <img className="home-film-poster" src={poster} alt="" width={posterSize.width} height={posterSize.height} decoding="async" />
          </div>
          <div className="home-film-scrim" aria-hidden="true" />
          {mode === 'film' && <div className="home-film-shade" aria-hidden="true" />}
          {mode === 'film' && <div ref={surroundRef} className="home-film-surround" aria-hidden="true"><span style={{ backgroundImage: `url("${filmSurroundUrl()}")` }} /><i /></div>}
          {mode === 'film' && <div className="home-film-veil" aria-hidden="true" />}

          {/* The opening view's introduction, at the left of the tower: the film shows it as the opening view's text; with reduced motion it stands. */}
          <div className="home-film-intro-frame container-ems">
            <div ref={element => { panelRefs.current[0] = element }} className="home-film-intro">
              <TowerIntro />
            </div>
          </div>

          {mode === 'film' && (
            <>
              {/* Every service's text stands in the same column, one shown at a time as the camera lands on its scene. */}
              <div className="home-film-panels container-ems">
                {towerChapters.map((chapter, index) => chapter.copy && (
                  <article key={chapter.id} ref={element => { panelRefs.current[index] = element }} className={`home-film-panel is-${chapter.copy.align}`}>
                    <ServiceText chapter={chapter} copy={chapter.copy} />
                  </article>
                ))}
              </div>
              <nav className="home-film-index" aria-label="Services in the film">
                <div className="home-film-index-body">
                  <span className="home-film-track" aria-hidden="true"><span ref={barRef} /></span>
                  <ol>
                    {services.map(({ id, label, rail = label }, position) => (
                      <li key={id}>
                        <button type="button" ref={element => { indexRefs.current[position] = element }} onClick={() => selectRef.current(position + 1)} aria-label={rail === label ? undefined : `${rail}, ${label}`}>{rail}</button>
                      </li>
                    ))}
                  </ol>
                </div>
              </nav>
              {/* The way past the film, in view from the moment it has arrived: on to the section after it. */}
              <a href={towerSkip.to} className="home-film-skip"><span><span className="home-film-skip-lead">{towerSkip.lead} </span>{towerSkip.name}</span><HiOutlineArrowDown aria-hidden="true" /></a>
              <div className="home-film-cue" aria-hidden="true"><span className="home-scroll-line relative h-10 w-px overflow-hidden bg-white/15" /></div>
              <p ref={announceRef} className="sr-only" aria-live="polite" />
            </>
          )}
        </div>
      </div>

      {mode === 'still' && (
        <div className="home-film-chapters container-ems">
          {towerChapters.slice(1).map((chapter, offset) => (
            <article key={chapter.id} className="home-film-chapter">
              <img src={filmStillUrl('sd', offset + 1)} alt={chapter.copy ? '' : chapter.label} width={listStill.width} height={listStill.height} loading="lazy" decoding="async" />
              {chapter.copy && <ServiceText chapter={chapter} copy={chapter.copy} />}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
