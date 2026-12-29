import { useInView } from 'framer-motion'
import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { images } from '../../constants/images'
import { useEntrance } from '../../hooks/useEntrance'
import { cn } from '../../utils/cn'

const wordmark = { '--wordmark': `url("${images.emsWordmark}")` } as CSSProperties

/** The logo's letters: each one's id in the wordmark file, and how much of the wordmark lies to its left and to its right. */
const letters = [
  { id: 'e', left: '0%', right: '67%' },
  { id: 'm', left: '33%', right: '31.8%' },
  { id: 's', left: '68.2%', right: '0%' },
]

/** Tells the light on the letters where the mouse is, measured from the wordmark's top left corner. */
function followPointer({ currentTarget, clientX, clientY, pointerType }: PointerEvent<HTMLElement>) {
  if (pointerType === 'touch') return
  const { left, top } = currentTarget.getBoundingClientRect()
  currentTarget.style.setProperty('--x', `${clientX - left}px`)
  currentTarget.style.setProperty('--y', `${clientY - top}px`)
}

/**
 * The footer's opening: the official EMS wordmark in white over a soft blue glow. When it scrolls into view its two lines draw outwards, each
 * letter in turn is traced in cyan and fills from the foot up, and a light passes across them. From then on, while it is on screen, the light
 * returns every few seconds, the letters lifting as it reaches them. Under the mouse the letters rise and the light follows it (Footer.css).
 */
export default function FooterBrand() {
  const ref = useRef<HTMLDivElement>(null)
  const entered = useEntrance(ref, .5)
  const onScreen = useInView(ref)

  return <div ref={ref} className={cn('site-footer-brand', entered && 'is-entered', onScreen && 'is-on-screen')}>
    <span className="site-footer-aura" aria-hidden="true" />
    <Link to="/" aria-label="EMS home" className="site-footer-mark" style={wordmark} onPointerEnter={followPointer} onPointerMove={followPointer}>
      <span className="site-footer-mark-word">
        {letters.map(({ id, left, right }, index) => <span key={id} className="site-footer-mark-letter" style={{ '--order': index, '--left': left, '--right': right } as CSSProperties}>
          <span className="site-footer-mark-veil"><img src={images.emsWordmark} alt="" width="440" height="94" className="site-footer-mark-image" /></span>
          <span className="site-footer-mark-light" aria-hidden="true" />
          {/* The letter's own path, in the coordinates it has inside the file. */}
          <svg viewBox="-23.8 2.3 220 47" className="site-footer-mark-outline" aria-hidden="true"><use href={`${images.emsWordmark}#${id}`} /></svg>
        </span>)}
      </span>
      <span className="site-footer-mark-lines" aria-hidden="true"><span /><span /></span>
    </Link>
  </div>
}
