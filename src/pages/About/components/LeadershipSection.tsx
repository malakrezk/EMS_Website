import type { IconType } from 'react-icons'
import { FaFacebookF, FaLinkedinIn } from 'react-icons/fa6'
import { HiOutlineArrowUpRight } from 'react-icons/hi2'
import YouTubeVideo from '../../../components/common/YouTubeVideo'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { leadership, type LeadershipLinkId } from '../About.data'
import SectionHeading from './SectionHeading'

const linkIcons: Record<LeadershipLinkId, IconType> = { profile: HiOutlineArrowUpRight, linkedin: FaLinkedinIn, facebook: FaFacebookF }
const { interview } = leadership
/** The founder as EMS writes his name: with his title, wherever the name is shown or read aloud. */
const founderName = `${leadership.honorific} ${leadership.name}`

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
              {/* The same video as the Home page's featured podcast (components/common/YouTubeVideo). */}
              <YouTubeVideo
                videoId={interview.youtubeId}
                poster={interview.poster}
                playLabel={`Play interview: ${interview.title}`}
                hint="Play interview"
                frameTitle={`${founderName} featured interview: ${interview.title}`}
                className="about-video"
              />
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
