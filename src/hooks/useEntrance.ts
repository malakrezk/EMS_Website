import { useEffect, useState, type RefObject } from 'react'

/**
 * Whether an element has come into view, for an entrance that plays once. While a page's own content is still loading, the footer is on screen
 * for a moment; if it leaves again before anyone has scrolled, the entrance is made ready anew instead of being spent unseen.
 */
export function useEntrance(ref: RefObject<Element>, share = .2) {
  const [entered, setEntered] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const observer = new IntersectionObserver(entries => {
      const { isIntersecting, intersectionRatio } = entries[entries.length - 1]
      const scrolled = window.scrollY > 2
      if (isIntersecting && intersectionRatio >= share) {
        setEntered(true)
        if (scrolled) observer.disconnect()
      } else if (!isIntersecting && !scrolled) setEntered(false)
    }, { threshold: [0, share, Math.min(1, share + .1)] })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, share])
  return entered
}
