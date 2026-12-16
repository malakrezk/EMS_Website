import { HiOutlineCheckBadge } from 'react-icons/hi2'
import { images } from '../../../constants/images'

/**
 * The certified partners row of the Home hero: Siemens and Oracle. It takes its look from the `home-hero-trust` rules in
 * Home.css, so render it within #home-hero. Used by the tower film's first view and by the original hero's opening text (HeroIntro).
 */
export default function HeroPartners({ className = '' }: { className?: string }) {
  return (
    <div className={`home-hero-trust home-hero-support ${className}`}>
      {/* The logos wrap under the label on narrow phones. Oracle's file is a square with the wordmark across its middle, so it is cropped to the wordmark. */}
      <div className="home-hero-trust-item flex w-fit flex-wrap items-center gap-x-2 gap-y-3 text-[11px] font-semibold text-paint-muted sm:text-xs">
        <HiOutlineCheckBadge aria-hidden="true" className="h-[17px] w-[17px] shrink-0 text-paint-accent" />
        <span>Certified Partners</span>
        <span className="ml-1 flex items-center gap-4">
          <img src={images.siemens} alt="Siemens" width={724} height={124} className="h-3.5 w-auto object-contain" />
          <span className="relative block h-3 w-[90px] shrink-0 overflow-hidden">
            <img src={images.oracle} alt="Oracle" width={320} height={320} className="absolute left-1/2 top-1/2 w-[100px] max-w-none -translate-x-1/2 -translate-y-1/2" />
          </span>
        </span>
      </div>
    </div>
  )
}
