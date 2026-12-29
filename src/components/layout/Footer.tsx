import { HiOutlineArrowUp, HiOutlineArrowUpRight, HiOutlinePhone } from 'react-icons/hi2'
import { useRef, type CSSProperties, type PropsWithChildren } from 'react'
import { NavLink } from 'react-router-dom'
import { navigation as links } from '../../config/navigationConfig'
import { images } from '../../constants/images'
import { useEntrance } from '../../hooks/useEntrance'
import { cn } from '../../utils/cn'
import Container from './Container'
import FooterBrand from './FooterBrand'
import SocialLinks from './SocialLinks'
import './Footer.css'

const solutions: { label: string; to: string }[] = [
  { label: 'BMS', to: '/services/building-management' },
  { label: 'SCADA', to: '/services/scada' },
  { label: 'IoT', to: '/services/iot' },
  { label: 'AI', to: '/services/artificial-intelligence' },
  { label: 'Digital Twin', to: '/services/digital-twin' },
  { label: 'Data Center', to: '/industries/data-centers' },
]

const offices: { place: string; flag: string; address: string; phone: string }[] = [
  { place: 'New Cairo, Egypt', flag: images.egypt, address: 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', phone: '+20 120 254 2095' },
  { place: 'Riyadh, Saudi Arabia', flag: images.saudiArabia, address: 'Ibn Katheer, King Abdulaziz Dist.', phone: '+966 53 430 5367' },
  { place: 'Muscat, Oman', flag: images.oman, address: '18 November Street, Authaiba', phone: '+966 53 430 5367' },
]

function backToTop() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
  // Keyboard users carry on from the start of the page, not from the footer.
  document.querySelector<HTMLElement>('header a')?.focus({ preventScroll: true })
}

/** One part of the panel, rising softly into place the first time it is seen; `order` staggers the parts that arrive together. */
function Rise({ className, order = 0, children }: PropsWithChildren<{ className: string; order?: number }>) {
  const ref = useRef<HTMLDivElement>(null)
  const entered = useEntrance(ref)
  return <div ref={ref} className={cn('site-footer-rise', entered && 'is-entered', className)} style={{ '--order': order } as CSSProperties}>{children}</div>
}

export default function Footer() {
  return <footer className="site-footer">
    <FooterBrand />

    <Container className="site-footer-main">
      <Rise className="site-footer-intro">
        <p className="site-footer-statement"><span>Built around engineering.</span> <span>Driven by innovation.</span></p>
        <p className="site-footer-summary">Connected building and infrastructure operations through BMS, SCADA, IoT, AI, digital twins and data centers.</p>
        <a href="mailto:info@ems-me.com" className="site-footer-email">
          <span className="site-footer-email-label">Email us</span>
          <span className="site-footer-email-value">info@ems-me.com <HiOutlineArrowUpRight aria-hidden="true" /></span>
        </a>
        <SocialLinks />
      </Rise>

      <Rise className="site-footer-nav" order={1}>
        <nav aria-labelledby="site-footer-navigate">
          <h3 id="site-footer-navigate" className="site-footer-heading">Navigate</h3>
          <ul className="site-footer-links">{links.map(({ to, label }) => <li key={to}><NavLink to={to} end={to === '/'}>{label}</NavLink></li>)}</ul>
        </nav>
      </Rise>

      <Rise className="site-footer-solutions" order={2}>
        <nav aria-labelledby="site-footer-solutions">
          <h3 id="site-footer-solutions" className="site-footer-heading">Our Solutions</h3>
          <ul className="site-footer-links">{solutions.map(({ label, to }) => <li key={to}><NavLink to={to}>{label}</NavLink></li>)}</ul>
        </nav>
      </Rise>

      <Rise className="site-footer-contact" order={3}>
        <h3 className="site-footer-heading">Our Offices</h3>
        <ul className="site-footer-offices">
          {offices.map(({ place, flag, address, phone }) => <li key={place} className="site-footer-office">
            {/* The heading beside it names the country, so the flag itself stays silent. */}
            <img src={flag} alt="" width="36" height="24" className="site-footer-office-flag" />
            <div>
              <h4 className="site-footer-office-place">{place}</h4>
              <p className="site-footer-office-address">{address}</p>
              <a href={`tel:${phone.replaceAll(' ', '')}`} className="site-footer-office-phone"><HiOutlinePhone aria-hidden="true" />{phone}</a>
            </div>
          </li>)}
        </ul>
      </Rise>
    </Container>

    <Container>
      <div className="site-footer-bar">
        <p>© {new Date().getFullYear()} EMS Engineering Management Systems.</p>
        <a href="https://www.ems-me.com" className="site-footer-site">www.ems-me.com</a>
        <button type="button" className="site-footer-top" onClick={backToTop}>Back to top <HiOutlineArrowUp aria-hidden="true" /></button>
      </div>
    </Container>
  </footer>
}
