import { motion, useReducedMotion, useScroll, useTransform, type Variants } from 'framer-motion'
import { useRef } from 'react'
import type { IconType } from 'react-icons'
import { FaFacebookF, FaLinkedinIn } from 'react-icons/fa6'
import YouTubeVideo from '../../../components/common/YouTubeVideo'
import { founderInterview } from '../../../config/interviewConfig'
import { ease, founder, type FounderProfileId } from '../Home.data'

const profileIcons: Record<FounderProfileId, IconType> = { facebook: FaFacebookF, linkedin: FaLinkedinIn }
const { interview, portrait } = founder

/** The founder's name, title, biography and profiles arrive one after another. */
const profileMotion: Variants = { hidden: {}, shown: { transition: { staggerChildren: .11, delayChildren: .15 } } }
const lineMotion: Variants = { hidden: { opacity: 0, y: 18 }, shown: { opacity: 1, y: 0, transition: { duration: .8, ease } } }
const inView = { once: true, margin: '-12% 0px' } as const

/** Text in which a hyphenated word, such as the founder's surname, is never broken at its hyphen. */
const unbroken = (text: string) => text.split(/(\S+-\S+)/).map((part, index) => index % 2 ? <span key={part} className="whitespace-nowrap">{part}</span> : part)

/**
 * "Our leadership", one compact band of the site's dark navy under a centred introduction: the founder's portrait, then his name, title,
 * short biography and profiles, then his featured interview. On a wide screen the portrait, four wide to five high, and the interview's
 * picture share one top and one bottom, and the words stand at their middle. The pictures stand bare, without mats, borders or corner
 * marks. As the block comes into view a mask draws down from the portrait, which then travels a little in its frame as the page is
 * scrolled; the words arrive one after another, and a mask draws back across the interview's picture. With reduced motion everything
 * stands in place.
 *
 * The interview is the video on EMS's YouTube channel (components/common/YouTubeVideo): until play is pressed its picture is the website's
 * own copy of a frame of it and nothing is asked of YouTube; play then brings YouTube's own player, with its controls and full screen.
 */
export default function FounderSection() {
  const reducedMotion = useReducedMotion()
  const frame = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'end start'] })
  // The photograph has little room above his hair, so it only ever travels up by less than that room: the top of his head is never cut.
  const drift = useTransform(scrollYProgress, [0, 1], ['-2.2%', '0%'])

  return (
    <section className="home-leader" aria-labelledby="home-leader-title">
      <motion.div className="home-leader-head" initial={reducedMotion ? false : 'hidden'} whileInView="shown" viewport={inView} variants={profileMotion}>
        <motion.p className="section-eyebrow home-leader-eyebrow" variants={lineMotion}>{founder.eyebrow}</motion.p>
        <motion.h3 id="home-leader-title" className="home-leader-title" variants={lineMotion}>{founder.title}</motion.h3>
      </motion.div>

      <div className="home-leader-grid">
        <div className="home-leader-founder">
          <motion.figure
            ref={frame}
            className="home-leader-portrait"
            initial={reducedMotion ? false : { clipPath: 'inset(0% 0% 100% 0%)' }}
            whileInView={reducedMotion ? undefined : { clipPath: 'inset(0% 0% 0% 0%)' }}
            viewport={inView}
            transition={{ duration: 1.25, ease }}
          >
            <motion.img src={portrait.src} alt={portrait.alt} width={portrait.width} height={portrait.height} loading="lazy" decoding="async" style={reducedMotion ? undefined : { y: drift }} />
          </motion.figure>

          <motion.div className="home-leader-profile" initial={reducedMotion ? false : 'hidden'} whileInView="shown" viewport={inView} variants={profileMotion}>
            {/* Each word of the name stays whole, so a narrow column never breaks it at its hyphen. */}
            <motion.h4 className="home-leader-name" variants={lineMotion}>
              {founder.name.split(' ').map((word, index) => <span key={word}>{index > 0 && ' '}<span className="whitespace-nowrap">{word}</span></span>)}
            </motion.h4>
            <motion.p className="home-leader-role" variants={lineMotion}>{founder.role}</motion.p>
            <motion.p className="home-leader-bio" variants={lineMotion}>{unbroken(founder.biography)}</motion.p>
            <motion.ul className="home-leader-links" aria-label={`${founder.name} profiles`} variants={lineMotion}>
              {founder.profiles.map(({ id, label, href }) => {
                const Icon = profileIcons[id]
                return (
                  <li key={id}>
                    <a href={href} target="_blank" rel="noreferrer" className="home-leader-link" aria-label={`${founder.name} on ${label} (opens in a new tab)`} title={label}>
                      <Icon aria-hidden="true" />
                    </a>
                  </li>
                )
              })}
            </motion.ul>
          </motion.div>
        </div>

        <div className="home-leader-interview">
          <motion.div
            className="home-leader-media"
            initial={reducedMotion ? false : { opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' }}
            whileInView={reducedMotion ? undefined : { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
            viewport={inView}
            transition={{ duration: 1.2, delay: .1, ease }}
          >
            <YouTubeVideo
              videoId={founderInterview.youtubeId}
              poster={founderInterview.poster}
              playLabel={`Play interview: ${interview.title}`}
              hint="Play interview"
              frameTitle={`${founder.name} featured interview: ${interview.title}`}
              control="centre"
            />
          </motion.div>
          <motion.div className="home-leader-caption" initial={reducedMotion ? false : 'hidden'} whileInView="shown" viewport={inView} variants={profileMotion}>
            <motion.p className="home-leader-tag" variants={lineMotion}>{interview.label}</motion.p>
            <motion.h4 className="home-leader-interview-title" variants={lineMotion}>{interview.title}</motion.h4>
            <motion.ul className="home-leader-meta" aria-label="About this interview" variants={lineMotion}>
              {interview.facts.map(fact => <li key={fact}>{fact}</li>)}
            </motion.ul>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
