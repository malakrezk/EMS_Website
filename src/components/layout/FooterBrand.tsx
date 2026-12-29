import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { images } from '../../constants/images'
import { useEntrance } from '../../hooks/useEntrance'
import { cn } from '../../utils/cn'

const wordmark = { '--wordmark': `url("${images.emsWordmark}")` } as CSSProperties

/**
 * The footer's opening: the official EMS wordmark in white over a soft blue glow. When it scrolls into view its two lines draw outwards, the
 * letters surface from the foot up, and a cyan light passes across them once (Footer.css).
 */
export default function FooterBrand() {
  const ref = useRef<HTMLDivElement>(null)
  const entered = useEntrance(ref, .5)

  return <div ref={ref} className={cn('site-footer-brand', entered && 'is-entered')}>
    <span className="site-footer-aura" aria-hidden="true" />
    <Link to="/" aria-label="EMS home" className="site-footer-mark" style={wordmark}>
      <span className="site-footer-mark-word">
        <span className="site-footer-mark-veil"><img src={images.emsWordmark} alt="" width="440" height="94" className="site-footer-mark-image" /></span>
        <span className="site-footer-mark-sweep" aria-hidden="true" />
      </span>
      <span className="site-footer-mark-lines" aria-hidden="true"><span /><span /></span>
    </Link>
  </div>
}
