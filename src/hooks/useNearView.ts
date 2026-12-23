import { useEffect, useState, type RefObject } from 'react'

/**
 * Whether an element has come within a screen of being seen since the page was first scrolled; stays true from then on. For media further
 * down a page that opens on something heavy of its own, so it does not take the connection from it before anyone is on their way there.
 */
export function useNearView(ref: RefObject<Element>) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (near || !element) return undefined
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) setNear(true) }, { rootMargin: '100% 0px' })
    const begin = () => {
      if (window.scrollY <= 2) return
      window.removeEventListener('scroll', begin)
      observer.observe(element)
    }
    window.addEventListener('scroll', begin, { passive: true })
    begin()
    return () => { window.removeEventListener('scroll', begin); observer.disconnect() }
  }, [near, ref])
  return near
}
