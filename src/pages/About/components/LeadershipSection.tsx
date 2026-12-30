import { useEffect, useRef, useState } from 'react'
import type { IconType } from 'react-icons'
import { FaFacebookF, FaLinkedinIn } from 'react-icons/fa6'
import { HiOutlineArrowUpRight, HiPlay } from 'react-icons/hi2'
import ExternalVideoGate from '../../../components/consent/ExternalVideoGate'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { leadership, type LeadershipLinkId } from '../About.data'
import SectionHeading from './SectionHeading'

const linkIcons: Record<LeadershipLinkId, IconType> = { profile: HiOutlineArrowUpRight, linkedin: FaLinkedinIn, facebook: FaFacebookF }
const { interview } = leadership
/** The founder as EMS writes his name: with his title, wherever the name is shown or read aloud. */
const founderName = `${leadership.honorific} ${leadership.name}`

/**
 * The interview. Its preview picture is the website's own copy, so it is there for every visitor and showing it asks nothing of YouTube.
 * Play brings the video itself, which does come from YouTube: for a visitor who has not allowed external media, the request for that
 * permission (ExternalVideoGate) stands in the video's place until they give it.
 */
function InterviewPlayer() {
  const [started, setStarted] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)

  // The play button is gone once pressed, so focus carries on to the video, or to the request for permission standing in for it.
  useEffect(() => {
    if (started) playerRef.current?.querySelector<HTMLElement>('iframe, button')?.focus({ preventScroll: true })
  }, [started])

  if (!started) {
    return (
      <div className="about-video">
        <button type="button" onClick={() => setStarted(true)} className="about-video-poster" aria-label={`Play interview: ${interview.title}`}>
          <img src={interview.poster} alt="" loading="lazy" decoding="async" width={1280} height={720} />
          <span aria-hidden="true" className="about-video-control">
            <span className="about-video-play"><HiPlay /></span>
            <span className="about-video-hint">Play interview</span>
          </span>
        </button>
      </div>
    )
  }
  return (
    <div ref={playerRef} className="contents">
      <ExternalVideoGate>
        <div className="about-video">
          <iframe
            title={`${founderName} featured interview: ${interview.title}`}
            src={`https://www.youtube-nocookie.com/embed/${interview.youtubeId}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      </ExternalVideoGate>
    </div>
  )
}

export default function LeadershipSection() {
  return (
    <section className="about-section about-band" aria-labelledby="about-leadership-title">
      <Container>
        <SectionHeading id="about-leadership-title" label={leadership.label} titleLines={leadership.titleLines} />

        <div className="about-leadership">
          <Reveal className="about-profile">
            <img src={leadership.portrait} alt={`${founderName}, ${leadership.role} of EMS`} loading="lazy" decoding="async" width={718} height={952} className="about-portrait" />
            <div className="about-profile-body">
              <h3 className="about-profile-name">{founderName}</h3>
              <p className="about-tag">{leadership.role}</p>
              <p className="about-copy">{leadership.biography}</p>
              <p className="about-quote">{leadership.vision}</p>
              <ul className="about-profile-links" aria-label={`${founderName} profiles`}>
                {leadership.links.map(({ id, label, href }) => {
                  const Icon = linkIcons[id]
                  return (
                    <li key={id}>
                      <a href={href} target="_blank" rel="noreferrer" className="about-chip">
                        <Icon aria-hidden="true" />{label}<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={.1}>
            <figure className="about-interview">
              <InterviewPlayer />
              <figcaption>
                <span className="about-tag">{interview.eyebrow}</span>
                <span className="about-interview-title">{interview.title}</span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
