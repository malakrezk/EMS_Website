import { HiOutlineArrowUp, HiOutlineArrowUpRight, HiOutlineEnvelope, HiOutlinePhone } from 'react-icons/hi2'
import { Link, NavLink } from 'react-router-dom'
import { navigation as links } from '../../config/navigationConfig'
import { images } from '../../constants/images'
import { regionalMarkets } from '../../data/zeta'
import Container from './Container'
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

export default function Footer() {
  return <footer className="site-footer">
    <Container>
      <div className="site-footer-main">
        <div className="site-footer-brand">
          <Link to="/" aria-label="EMS home" className="site-footer-logo"><img src={images.emsLogo} alt="EMS Engineering Management Systems" width="331" height="101" /></Link>
          <p>Connected building and infrastructure operations through BMS, SCADA, IoT, AI, digital twins and robotics.</p>
          <a href="https://www.ems-me.com" className="site-footer-site">www.ems-me.com <HiOutlineArrowUpRight aria-hidden="true" /></a>
          <SocialLinks />
          <h3 className="site-footer-heading site-footer-presence-heading">Regional presence</h3>
          <ul className="site-footer-markets">{regionalMarkets.map(market => <li key={market}>{market}</li>)}</ul>
        </div>

        <nav className="site-footer-nav" aria-labelledby="site-footer-navigate">
          <h3 id="site-footer-navigate" className="site-footer-heading">Navigate</h3>
          <ul className="site-footer-links">{links.map(({ to, label }) => <li key={to}><NavLink to={to} end={to === '/'}>{label}</NavLink></li>)}</ul>
        </nav>

        <nav className="site-footer-capabilities" aria-labelledby="site-footer-capabilities">
          <h3 id="site-footer-capabilities" className="site-footer-heading">Our Solutions</h3>
          <ul className="site-footer-links">{solutions.map(({ label, to }) => <li key={to}><NavLink to={to}>{label}</NavLink></li>)}</ul>
        </nav>

        <div className="site-footer-contact">
          <h3 className="site-footer-heading">Contact</h3>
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
          <a href="mailto:info@ems-me.com" className="site-footer-email">
            <span className="site-footer-email-icon" aria-hidden="true"><HiOutlineEnvelope /></span>
            <span><span className="site-footer-email-label">Email</span><span className="site-footer-email-value">info@ems-me.com</span></span>
          </a>
        </div>
      </div>
    </Container>

    <div className="site-footer-bar">
      <Container className="site-footer-bar-inner">
        <p>© {new Date().getFullYear()} EMS Engineering Management Systems.</p>
        <p className="site-footer-platform">ZETA connected operations platform.</p>
        <button type="button" className="site-footer-top" onClick={backToTop}>Back to top <HiOutlineArrowUp aria-hidden="true" /></button>
      </Container>
    </div>
  </footer>
}
