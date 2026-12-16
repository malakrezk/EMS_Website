import PageBackground from '../../components/common/PageBackground'
import { useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useCallback, useLayoutEffect, useRef } from 'react'
import './Home.css'
import AboutSection from './components/AboutSection'
import CaseStudiesSection from './components/CaseStudiesSection'
import CinematicTowerHero from './components/CinematicTowerHero'

gsap.registerPlugin(ScrollTrigger)

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null)
  const smoothScroll = useRef<Lenis | null>(null)

  const reducedMotion = useReducedMotion()

  // Smooth scrolling for wheel and trackpad below the hero, so the page glides instead of stepping with each wheel notch (the same
  // set-up as the Projects page; the hero catches the wheel before it while it has the page). Touch keeps the device's own scrolling; reduced motion keeps the browser's.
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
    if (smoothScroll.current) smoothScroll.current.scrollTo(top, { duration })
    else window.scrollTo({ top, behavior: 'smooth' })
  }, [])

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const context = gsap.context(() => {
      // The original video hero's entrance, for its opening text (components/HeroIntro). The film brings the same text in with its fly-in
      // (Home.css, in step with the camera), so it is left alone here.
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

  return <div ref={rootRef} className="home-page-shell engineering-page-background overflow-hidden bg-paint-hero text-white">
    <PageBackground />

    {/* The hero: the cinematic tower film, one gesture per chapter through BMS, SCADA, the data center, IoT, AI and the digital twin, after
        a flight in to the tower that brings in the original hero's opening text (components/HeroIntro). The original video hero is kept in components/HeroSection.tsx;
        to bring it back, import HeroSection from './components/HeroSection' and render <HeroSection /> here in place of <CinematicTowerHero />. */}
    <CinematicTowerHero scrollTo={scrollTo} />

    {/* The scroll-controlled low-poly 3D building (components/InfrastructureStory.tsx, "Inside Intelligent Infrastructure") was the second
        block; the film above replaces it. It is kept unchanged: import it and render <InfrastructureStory /> here to bring it back. */}

    {/* ServicesShowcase is kept in components/ServicesShowcase.tsx for future use. */}

    {/* The Solutions section ("Where Engineering Meets Intelligence." and its industries carousel, components/SolutionsSection) is hidden for now at the client's request.
        It is kept unchanged so it can come back as it was: import it and render <SolutionsSection /> here. */}

    <CaseStudiesSection reducedMotion={reducedMotion} />

    <AboutSection />
  </div>
}
