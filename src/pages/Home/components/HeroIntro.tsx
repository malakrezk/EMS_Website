import { HiOutlineArrowRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Eyebrow from './Eyebrow'
import HeroPartners from './HeroPartners'

/**
 * The Home hero's text: the eyebrow, the title, the technologies, the two actions and the technology partners. It takes its type and
 * spacing from the `home-hero-*` rules in Home.css, so render it inside an element with the `home-hero-column` class within
 * #home-opening or #home-hero. Shown over the opening film (OpeningFilmHero), and by the original video hero (HeroSection). Its blocks
 * come in one after another, so keep them the fragment's direct children.
 */
export default function HeroIntro() {
  return (
    <>
      <div className="home-hero-support"><Eyebrow className="home-hero-eyebrow">Engineering Management Systems · Since 2016</Eyebrow></div>
      <div className="relative">
        <div aria-hidden="true" className="home-hero-title-glow pointer-events-none absolute -inset-x-8 -inset-y-6 -z-10 rounded-[2rem] bg-[linear-gradient(90deg,rgba(2,11,24,.18)_0%,rgba(16,42,67,.15)_100%)] blur-2xl" />
        <h1 id="home-hero-title" className="home-hero-title mt-16">
          <span className="home-hero-word"><span className="home-hero-line-primary">Artificial Intelligence</span></span>
          <span className="home-hero-word">
            <span className="home-hero-line-secondary">
              <span className="home-hero-highlight">Automation</span>{' '}
              <span className="home-hero-ampersand">&amp;</span>{' '}
              <span className="home-hero-digitalization">Digitalization</span>
            </span>
          </span>
        </h1>
      </div>
      <p className="home-hero-technologies home-hero-support mt-20">BMS · SCADA · IoT · AI · Digital Twin · Robotics</p>
      <div className="home-hero-actions home-hero-support mt-12 flex flex-wrap gap-3">
        <Link to="/solutions" className="home-hero-action home-hero-primary gap-2">Explore Solutions <HiOutlineArrowRight aria-hidden="true" /></Link>
        <Link to="/projects" className="home-hero-action home-hero-secondary">View Projects</Link>
      </div>
      <HeroPartners className="relative top-3 mt-10 md:top-5" />
    </>
  )
}
