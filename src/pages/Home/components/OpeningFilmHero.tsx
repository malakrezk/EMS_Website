import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef, useState } from 'react'
import { HiOutlinePause, HiOutlinePlay, HiOutlineSpeakerWave, HiOutlineSpeakerXMark } from 'react-icons/hi2'
import HeroIntro from './HeroIntro'
import { OpeningFilm, openingPoster } from './openingFilm'

gsap.registerPlugin(ScrollTrigger)

/** The film plays while at least this much of the section can be seen; past that the tower film below has the screen, and the decoder. */
const PLAYS_FROM = .42
/** Its sound goes earlier, while this much is still in view, so it has faded out by the time the film stops. */
const HEARD_FROM = .75

// Remember mute across client-side navigation. A fresh page load requests sound again.
let soundEnabled = true

interface OpeningFilmHeroProps {
  /** The film has what it needs, or the visitor is moving on: the section below may fetch its own. With the connection's speed, in bytes a
   * second, if the film has found it. */
  onAhead: (speed?: number) => void
  /** Carries the page down to the next section. */
  onExplore: () => void
}

/**
 * The first section of the Home page: the Park Lane film across the whole screen (openingFilm.ts), with the Home hero's text
 * (HeroIntro) at its left and the film's own sound: on by default. Where the browser holds the sound back until the visitor has touched the
 * page, the film plays muted and the sound comes on at the first click or key press anywhere on the page. Muting holds until reload. It takes no part in the scrolling: the page scrolls off it to the tower film as it does anywhere else. On
 * upright screens the film fills the upper part and fades into the navy the text stands on, as in the section below. With reduced motion
 * the film's first picture stands still until the visitor plays it.
 */
export default function OpeningFilmHero({ onAhead, onExplore }: OpeningFilmHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const firstRef = useRef<HTMLVideoElement>(null)
  const secondRef = useRef<HTMLVideoElement>(null)
  const filmRef = useRef<OpeningFilm | null>(null)
  const onAheadRef = useRef(onAhead)
  useEffect(() => { onAheadRef.current = onAhead }, [onAhead])
  const [playing, setPlaying] = useState(true)
  const [sound, setSound] = useState(soundEnabled)
  const [poster] = useState(() => openingPoster(window.matchMedia('(max-width: 767px)').matches))

  useEffect(() => {
    const section = sectionRef.current
    const players = [firstRef.current, secondRef.current].filter((video): video is HTMLVideoElement => video !== null)
    if (!section || players.length < 2) return undefined
    const film = new OpeningFilm(players, { playing: setPlaying, sound: setSound, ahead: speed => onAheadRef.current(speed) })
    filmRef.current = film
    film.setSound(soundEnabled)
    const retrySound = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.home-opening-controls button')) return
      film.retrySound()
    }
    const activateSound = (event: PointerEvent) => {
      // Mouse activation starts on press, touch and pen activation on release.
      if ((event.pointerType === 'mouse') === (event.type === 'pointerdown')) retrySound(event)
    }
    window.addEventListener('pointerdown', activateSound, true)
    window.addEventListener('pointerup', activateSound, true)
    window.addEventListener('click', retrySound)
    window.addEventListener('keydown', retrySound)
    film.want(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    let ratio = 1
    // A page in a tab behind another is not seen either.
    const see = () => film.see(ratio >= PLAYS_FROM && !document.hidden, ratio >= HEARD_FROM)
    const watcher = new IntersectionObserver(entries => { ratio = entries[entries.length - 1].intersectionRatio; see() }, { threshold: [PLAYS_FROM, HEARD_FROM] })
    watcher.observe(section)
    document.addEventListener('visibilitychange', see)
    // Scrolling away, the text clears before it would run under the navigation (--leave, 0 to 1; Home.css).
    const leave = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom top',
      onUpdate: self => section.style.setProperty('--leave', self.progress.toFixed(3)),
      onRefresh: self => section.style.setProperty('--leave', self.progress.toFixed(3)),
    })
    const onScroll = () => onAheadRef.current()
    window.addEventListener('scroll', onScroll, { passive: true, once: true })
    return () => {
      window.removeEventListener('pointerdown', activateSound, true)
      window.removeEventListener('pointerup', activateSound, true)
      window.removeEventListener('click', retrySound)
      window.removeEventListener('keydown', retrySound)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', see)
      watcher.disconnect()
      leave.kill()
      section.style.removeProperty('--leave')
      film.dispose()
      filmRef.current = null
    }
  }, [])

  const toggleSound = () => {
    soundEnabled = !sound
    filmRef.current?.setSound(!sound)
  }

  return (
    <section ref={sectionRef} id="home-opening" className="home-opening" aria-labelledby="home-hero-title">
      <div className="home-opening-media" aria-hidden="true">
        <img src={poster.src} alt="" width={poster.width} height={poster.height} decoding="async" fetchPriority="high" />
        <video ref={firstRef} playsInline preload="auto" disablePictureInPicture tabIndex={-1} />
        <video ref={secondRef} playsInline preload="auto" disablePictureInPicture tabIndex={-1} />
      </div>
      <div className="home-opening-shade" aria-hidden="true" />

      <div className="home-opening-content container-ems">
        <div className="home-film-panel is-intro home-hero-column"><HeroIntro /></div>
      </div>

      <button type="button" className="home-opening-cue" onClick={onExplore}>
        <span>Scroll to Explore</span>
        <span className="home-scroll-line relative h-10 w-px overflow-hidden bg-white/15" aria-hidden="true" />
      </button>
      <div className="home-opening-controls">
        <button type="button" onClick={() => filmRef.current?.want(!playing)} aria-label={playing ? 'Pause the film' : 'Play the film'}>
          {playing ? <HiOutlinePause aria-hidden="true" /> : <HiOutlinePlay aria-hidden="true" />}
        </button>
        <button type="button" className={sound ? 'is-on' : undefined} onClick={toggleSound} aria-label={sound ? 'Mute the film' : 'Unmute the film'}>
          {sound ? <HiOutlineSpeakerWave aria-hidden="true" /> : <HiOutlineSpeakerXMark aria-hidden="true" />}
        </button>
      </div>
    </section>
  )
}
