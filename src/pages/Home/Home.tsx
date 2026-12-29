import PageBackground from '../../components/common/PageBackground'
import { useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import './Home.css'
import AboutSection from './components/AboutSection'
import CaseStudiesSection from './components/CaseStudiesSection'
import CinematicTowerHero from './components/CinematicTowerHero'
import OpeningFilmHero from './components/OpeningFilmHero'

gsap.registerPlugin(ScrollTrigger)

/** Gentle at both ends: for a way back the visitor asked for, rather than a glide they set off themselves. */
const easeInOut = (progress: number) => progress < .5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null)
  const smoothScroll = useRef<Lenis | null>(null)
  /** Set once the opening film has what it needs, and the tower film below may fetch its flight in: the connection's speed, 0 if not known. */
  const [prepareTower, setPrepareTower] = useState<number | null>(null)

  const reducedMotion = useReducedMotion()

  // Smooth scrolling for wheel and trackpad around the tower film, so the page glides instead of stepping with each wheel notch (the same
  // set-up as the Projects page; the film catches the wheel before it while it has the page). Touch keeps the device's own scrolling; reduced motion keeps the browser's.
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add('(min-width: 768px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ lerp: .055, smoothWheel: true, wheelMultiplier: .85, syncTouch: false, anchors: true })
      smoothScroll.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      return () => {
        gsap.ticker.remove(tick)
        lenis.stop()
        lenis.destroy()
        smoothScroll.current = null
      }
    })
    return () => media.revert()
  }, [])

  const scrollTo = useCallback((top: number, duration = 1.8) => {
    if (smoothScroll.current) smoothScroll.current.scrollTo(top, duration ? { duration } : { immediate: true, force: true })
    else window.scrollTo({ top, behavior: duration ? 'smooth' : 'instant' })
  }, [])
  // A wheel's glide that would carry the page on past the tower film ends at it instead, slowing as any other scroll does.
  const stopAt = useCallback((top: number, direction: 1 | -1) => {
    const lenis = smoothScroll.current
    if (lenis && (lenis.targetScroll - top) * direction > 1) lenis.scrollTo(top, { programmatic: false, lerp: lenis.options.lerp })
  }, [])
  // From the opening film's own cue the text goes as slowly as for a visitor who scrolls; back to the text, from the keyboard, it is quicker.
  const goInOpening = useCallback((top: number, to: 'film' | 'text') => {
    const lenis = smoothScroll.current
    if (lenis) lenis.scrollTo(top, { duration: to === 'film' ? 2.6 : 1, easing: easeInOut })
    else window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [])
  const onAhead = useCallback((speed = 0) => setPrepareTower(current => current ?? speed), [])

  // Home chosen again while on the home page (the navigation's link or the logo), from the tower film or anywhere further down: the page
  // glides back up to the opening film, easing in and out, for longer the further it has to go. Reduced motion goes straight there.
  const { key, hash } = useLocation()
  const arrivedBy = useRef(key)
  useEffect(() => {
    if (key === arrivedBy.current) return undefined
    arrivedBy.current = key
    if (hash || window.scrollY < 1) return undefined
    // A frame later, once the menu (on a phone) has let the page go.
    const frame = requestAnimationFrame(() => {
      const lenis = smoothScroll.current
      if (lenis) lenis.scrollTo(0, { duration: Math.min(2.4, 1 + .3 * window.scrollY / window.innerHeight), easing: easeInOut, force: true })
      else window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [key, hash])

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const context = gsap.context(() => {
      // The original video hero's entrance, for its opening text (components/HeroIntro). The opening film brings the same text in by itself
      // (Home.css), so it is left alone here.
      if (!reducedMotion && rootRef.current?.querySelector('#home-hero:not(.home-film) .home-hero-word')) {
        gsap.fromTo('.home-hero-word > span', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .85, stagger: .1, delay: .2, ease: 'power3.out' })
        gsap.fromTo('.home-hero-support', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .85, stagger: .1, delay: .72, ease: 'power3.out' })
      }
      if (!reducedMotion) {
        gsap.utils.toArray<HTMLElement>('.home-reveal').forEach(element => gsap.fromTo(element, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 88%', once: true } }))
        gsap.utils.toArray<HTMLElement>('.home-parallax-image').forEach(image => gsap.fromTo(image, { yPercent: -7, scale: 1.08 }, { yPercent: 7, scale: 1, ease: 'none', scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1.2 } }))
      }
    }, rootRef)

    ScrollTrigger.refresh()
    return () => {
      context.revert()
    }
  }, [])

  return <div ref={rootRef} className="home-page-shell engineering-page-background bg-paint-hero text-white">
    <PageBackground />

    {/* The page opens on the Park Lane film with the hero's text (components/OpeningFilmHero). Scrolling draws the text and its shading away and
        leaves the film clear for a while, before it scrolls away like any section. */}
    <OpeningFilmHero onAhead={onAhead} onGo={goInOpening} />

    {/* The second section: the cinematic tower film, one gesture per chapter through BMS, SCADA, the data center, IoT, AI and the digital twin, after
        a flight in to the tower, with only a row of service buttons over the picture. The original video hero is kept in components/HeroSection.tsx;
        to bring it back, import HeroSection from './components/HeroSection' and render <HeroSection /> here in place of <CinematicTowerHero />. */}
    <CinematicTowerHero scrollTo={scrollTo} stopAt={stopAt} prepare={prepareTower} />

    {/* The scroll-controlled low-poly 3D building (components/InfrastructureStory.tsx, "Inside Intelligent Infrastructure") was the second
        block; the film above replaces it. It is kept unchanged: import it and render <InfrastructureStory /> here to bring it back. */}

    {/* ServicesShowcase is kept in components/ServicesShowcase.tsx for future use. */}

    {/* The Solutions section ("Where Engineering Meets Intelligence." and its industries carousel, components/SolutionsSection) is hidden for now at the client's request.
        It is kept unchanged so it can come back as it was: import it and render <SolutionsSection /> here. */}

    <CaseStudiesSection reducedMotion={reducedMotion} />

    <AboutSection />
  </div>
}
