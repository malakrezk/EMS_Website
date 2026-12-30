import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * The opening section's stage stays on screen while the page scrolls the section's extra height under it (Home.css). Over this share of it
 * the text and its shading go; over the rest the film stands clear, before the page carries on to the tower film.
 */
const CLEAR_AT = .66
/** How far the text drifts up as it goes, as a share of the screen's height. */
const DRIFT = .12
/** On upright screens the film's foot runs this far behind the first line of the text, in px. */
const BEHIND_TEXT = 40
/** Upright screens, where the film stands above the text rather than behind it (the same question as in Home.css). */
const UPRIGHT = '(max-aspect-ratio: 19/20)'

/** What stands on the stage: all of the text ('text'), some of it ('leaving'), or nothing but the film ('clear'). */
export type OpeningView = 'text' | 'leaving' | 'clear'

export interface OpeningReveal {
  /** Where the page stands when the film has just come clear, in px from its top; the end of the section with reduced motion. */
  clearTop: () => number
  dispose: () => void
}

/**
 * Ties the opening section's text, its shading and, on upright screens, the size of the film to the scroll, forwards and back.
 *
 * One timeline carries everything, so the last line and the last of the shading go at the same moment whatever the speed of the scroll. The
 * small print goes first and the title last, each line of text drawn up out of its own mask. Only transforms and opacity change, and the
 * film itself is not touched: it plays on throughout.
 */
export function createOpeningReveal(section: HTMLElement, stage: HTMLElement): OpeningReveal {
  const find = gsap.utils.selector(stage)
  const film = stage.querySelector<HTMLElement>('.home-opening-media')
  const text = stage.querySelector<HTMLElement>('.home-hero-column')
  const exit = (name: string) => find(`[data-exit="${name}"]`)
  const top = () => section.getBoundingClientRect().top + window.scrollY
  /** How far the page scrolls while the stage stays on screen. */
  const run = () => section.offsetHeight - stage.offsetHeight

  // On upright screens the film starts in the upper part of the screen, as much of it as the text leaves free, and grows from there.
  let small = 1
  const measure = () => {
    if (!film || !text) return
    const upright = window.matchMedia(UPRIGHT).matches
    const fold = upright ? Math.min(stage.offsetHeight, text.offsetTop + BEHIND_TEXT) : stage.offsetHeight
    small = upright ? Math.min(1, Math.max(fold / film.offsetHeight, stage.offsetWidth / film.offsetWidth)) : 1
    stage.style.setProperty('--fold', `${fold}px`)
    stage.style.setProperty('--film-scale', small.toFixed(4))
  }
  measure()
  ScrollTrigger.addEventListener('refreshInit', measure)

  const show = (view: OpeningView) => { if (stage.dataset.view !== view) stage.dataset.view = view }
  show('text')

  let trigger: ScrollTrigger | undefined
  const media = gsap.matchMedia()
  media.add({ moves: '(prefers-reduced-motion: no-preference)', glides: '(min-width: 768px) and (min-height: 600px)', still: '(prefers-reduced-motion: reduce)' }, context => {
    if (context.conditions?.still || run() < 1) {
      // Nothing is held or moved (nor in an older browser that cannot hold the stage, Home.css): the section scrolls away as it is, its text fading before it would run under the navigation.
      gsap.to(text, { opacity: 0, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: '30% top', scrub: true } })
      return () => show('text')
    }
    // Labelled from where the page stands, and again after a re-measure, which rewinds the timeline and puts it back without an update.
    const label = (progress: number) => show(progress <= .001 ? 'text' : progress >= .999 ? 'clear' : 'leaving')
    const timeline = gsap.timeline({
      onUpdate: () => label(timeline.progress()),
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${run() * CLEAR_AT}`,
        // Where the page has smooth scrolling (Home.tsx) the timeline keeps to it; elsewhere it eases after the finger or the wheel by itself.
        scrub: context.conditions?.glides ? true : .4,
        invalidateOnRefresh: true,
        onRefresh: self => label(self.progress),
      },
    })
    // A line gathers speed as it is drawn up and thins as it passes the edge of its mask, so no sliver of it lingers there.
    const drawAway = (name: string, at: number, duration: number, stagger = 0) => {
      timeline
        .to(exit(name), { yPercent: -150, duration, stagger, ease: 'power2.in' }, at)
        .to(exit(name), { opacity: 0, duration: duration * .4, stagger, ease: 'none' }, at + duration * .6)
    }
    const fadeAway = (name: string, at: number, duration: number) => {
      timeline.to(exit(name), { opacity: 0, y: -14, duration, ease: 'sine.inOut' }, at)
    }
    timeline
      .to(find('.home-opening-shade'), { autoAlpha: 0, duration: 1, ease: 'sine.inOut' }, 0)
      // The film has the whole screen before its feathered foot goes, so its edge never shows on the way.
      .fromTo(film, { scale: () => small }, { scale: 1, duration: .74, ease: 'sine.inOut' }, 0)
      .to(find('.home-opening-foot'), { autoAlpha: 0, duration: .46, ease: 'sine.inOut' }, .54)
      .to(text, { y: () => -stage.offsetHeight * DRIFT, duration: 1, ease: 'sine.in' }, 0)
      .to(find('.home-opening-cue'), { autoAlpha: 0, duration: .16, ease: 'none' }, 0)
    fadeAway('partners', .02, .32)
    fadeAway('actions', .08, .34)
    // All but out of sight, the buttons no longer take a click.
    timeline.set(exit('actions'), { pointerEvents: 'none' }, .3)
    drawAway('technologies', .14, .38)
    drawAway('eyebrow', .2, .38)
    drawAway('title', .34, .52, .14)
    trigger = timeline.scrollTrigger
    return () => {
      trigger = undefined
      show('text')
    }
  })

  // The text's height changes as its fonts arrive, and with it where the film ends on upright screens.
  let height = text?.offsetHeight ?? 0
  const resized = new ResizeObserver(() => {
    if (!text || text.offsetHeight === height) return
    height = text.offsetHeight
    measure()
    trigger?.refresh()
  })
  if (text) resized.observe(text)

  return {
    clearTop: () => Math.round(top() + (trigger ? run() * CLEAR_AT + 2 : section.offsetHeight)),
    dispose: () => {
      resized.disconnect()
      ScrollTrigger.removeEventListener('refreshInit', measure)
      media.revert()
      delete stage.dataset.view
    },
  }
}
