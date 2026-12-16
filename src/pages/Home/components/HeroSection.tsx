import { useRef, useState } from 'react'
import {
  HiOutlinePlay,
  HiOutlineSpeakerWave, HiOutlineSpeakerXMark
} from 'react-icons/hi2'
import Container from '../../../components/layout/Container'
import { images } from '../../../constants/images'
import '../Home.css'
import HeroIntro from './HeroIntro'

export default function HeroSection() {
  const heroVideoRef = useRef<HTMLVideoElement>(null)
  const [heroMuted, setHeroMuted] = useState(true)

  return (
    <section id="home-hero" className="home-hero-bg relative min-h-[100svh] scroll-mt-20 overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 z-[1] overflow-hidden">
        <video
          ref={heroVideoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          style={{ willChange: 'transform' }}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain object-right"
        >
          <source src={images.alNamaHero} type="video/mp4" />
        </video>
        <div className="home-hero-video-shade" />
        <div className="absolute inset-0 z-10 bg-[linear-gradient(180deg,var(--paint-hero)_0%,rgba(0,8,22,.7)_5%,rgba(0,8,22,.25)_12%,transparent_20%)]" />
        {/* Bottom vignette */}
        <div className="absolute inset-0 z-10 bg-[linear-gradient(0deg,rgba(1,11,31,.6)_0%,rgba(1,11,31,.2)_8%,transparent_18%)]" />
      </div>

      <Container className="home-hero-content relative z-10 flex min-h-[100svh] items-center pt-28">
        <div className="home-hero-column relative">
          <HeroIntro />
        </div>
      </Container>

      <div className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 sm:flex"><span className="font-mono text-[8px] uppercase tracking-[.28em] text-white/50">Scroll to explore</span><span className="home-scroll-line relative h-10 w-px overflow-hidden bg-white/15" /></div>
      <div className="absolute bottom-8 right-[max(1.5rem,4vw)] z-10 flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            const video = heroVideoRef.current
            if (!video) return
            video.muted = !video.muted
            setHeroMuted(video.muted)
          }}
          aria-label={heroMuted ? 'Unmute video' : 'Mute video'}
          className="group flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-paint-navy/60 text-white/70 backdrop-blur-md transition-all duration-300 hover:border-paint-accent/60 hover:bg-paint-navy/80 hover:text-white hover:shadow-[0_0_20px_rgba(50,169,245,.15)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-paint-accent"
        >
          {heroMuted
            ? <HiOutlineSpeakerXMark className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
            : <HiOutlineSpeakerWave className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
          }
        </button>
        <span className="hidden font-mono text-[9px] uppercase tracking-[.2em] text-white/45 lg:flex lg:items-center lg:gap-3"><HiOutlinePlay className="text-paint-primary" /> Cinematic infrastructure</span>
      </div>
    </section>
  )
}
