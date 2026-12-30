import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Where on the screen an element's top must be for its entrance to begin. */
const ENTER = 'top 86%'

/**
 * The Contact page's motion. Its signature is the line: headings rise line by line out of their masks, a line of light is drawn under the
 * hero's last words, and the map draws its lines from office to office.
 *
 * Everything is set from here, so without this script, or where the visitor asks for less motion, the page simply stands complete. Only
 * transforms, opacity and, once each, a clip are animated. Nothing takes over the scroll: the hero's picture and words follow it, and
 * every other entrance plays once, when its element comes into view.
 *
 * An element asks for its entrance with data-reveal: "up" (rises into place), "lines" (each .contact-line-inner rises out of its mask),
 * "stagger" (its children rise one after another), "mask" (uncovered from the top, the picture inside settling) or "rule" (drawn from the
 * left). Such an element must not carry a CSS transition on transform or opacity of its own.
 *
 * What has yet to arrive is faded by its opacity alone, never hidden: a link or a field further down the page can still take the keyboard's
 * focus, and the browser's own scroll to it then plays its entrance.
 *
 * Returns a function that undoes all of it.
 */
export function createContactMotion(root: HTMLElement): () => void {
  const media = gsap.matchMedia(root)

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const find = gsap.utils.selector(root)
    const hero = root.querySelector<HTMLElement>('.contact-hero')

    if (hero) {
      // The opening, played once: the picture settles, then the words arrive from the top of the column down.
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.contact-hero-image', { scale: 1.12, opacity: 0, duration: 2.1, ease: 'power2.out' }, 0)
        .from('.contact-hero-light', { opacity: 0, duration: 2.4, ease: 'sine.out' }, .2)
        .from('.contact-hero [data-hero="meta"]', { opacity: 0, y: 14, duration: .8, stagger: .09 }, .15)
        .from('.contact-hero .contact-line-inner', { yPercent: 112, duration: 1.2, ease: 'expo.out', stagger: .15 }, .32)
        .from('.contact-hero-accent-line > span', { xPercent: -101, duration: 1.15, ease: 'power3.inOut' }, .95)
        .from('.contact-hero-lead', { opacity: 0, y: 20, duration: .95 }, .9)
        .from('.contact-hero-action', { opacity: 0, y: 18, duration: .85, stagger: .13 }, 1.1)

      // With the scroll: the picture travels more slowly than the page, and the words lift away as the next section arrives.
      gsap.to('.contact-hero-parallax', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.contact-hero-light', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.contact-hero-copy', { y: -56, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: '42% top', end: '92% top', scrub: true } })
    }

    for (const element of find('[data-reveal="up"]')) {
      gsap.from(element, { opacity: 0, y: 28, duration: .95, ease: 'power3.out', scrollTrigger: { trigger: element, start: ENTER, once: true } })
    }
    for (const element of find('[data-reveal="lines"]')) {
      gsap.from(element.querySelectorAll('.contact-line-inner'), { yPercent: 112, duration: 1.15, ease: 'expo.out', stagger: .13, scrollTrigger: { trigger: element, start: ENTER, once: true } })
    }
    for (const element of find('[data-reveal="stagger"]')) {
      gsap.from(element.children, { opacity: 0, y: 32, duration: .95, ease: 'power3.out', stagger: .13, scrollTrigger: { trigger: element, start: ENTER, once: true } })
    }
    for (const element of find('[data-reveal="rule"]')) {
      gsap.from(element, { scaleX: 0, transformOrigin: 'left center', duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: element, start: ENTER, once: true } })
    }
    for (const element of find('[data-reveal="mask"]')) {
      const picture = element.querySelector('img')
      const uncover = gsap.timeline({ scrollTrigger: { trigger: element, start: ENTER, once: true } })
        .from(element, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.4, ease: 'power3.inOut' }, 0)
      if (picture) {
        uncover.from(picture, { scale: 1.16, duration: 1.8, ease: 'power2.out' }, 0)
        // Inside its frame the picture drifts a little against the scroll.
        gsap.fromTo(picture, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: element, start: 'top bottom', end: 'bottom top', scrub: true } })
      }
    }

    // The map, once: its pane comes up, the land is uncovered from the west, the three countries light in the order EMS reached them, the lines are drawn
    // from office to office and each office's point arrives.
    const map = root.querySelector<HTMLElement>('.contact-map')
    if (map) {
      gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: map, start: 'top 74%', once: true } })
        .from('.contact-map-art', { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.8, ease: 'power2.inOut' }, 0)
        .from('.contact-map-pane', { opacity: 0, duration: 1.2 }, 0)
        .from('.contact-map-country', { opacity: 0, duration: .9, stagger: .3 }, .35)
        .from('.contact-map-link', { strokeDashoffset: 1, duration: 1.15, ease: 'power2.inOut', stagger: .28 }, 1.05)
        .from('.contact-map-pin', { scale: 0, duration: .75, ease: 'back.out(2.2)', stagger: .3 }, .85)
        .from('.contact-map-label', { opacity: 0, duration: .6, stagger: .3 }, 1.05)
    }
  })

  return () => media.revert()
}
