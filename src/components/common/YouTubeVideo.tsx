import { useEffect, useRef, useState } from 'react'
import { HiPlay } from 'react-icons/hi2'
import { useConsent } from '../../context/ConsentContext'
import { cn } from '../../utils/cn'
import './YouTubeVideo.css'

/** YouTube's privacy-enhanced address for its player. */
const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com'

/** Asks YouTube's player, in its frame, to do something: its own way of being told from the page it stands on. */
const tell = (frame: HTMLIFrameElement, func: string, args: unknown[] = []) =>
  frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), PLAYER_ORIGIN)

/**
 * The visitor pressed play, so the video plays with its sound on. YouTube keeps a visitor's last mute in their browser and would start
 * muted again; the player is told otherwise.
 */
function playWithSound(frame: HTMLIFrameElement) {
  tell(frame, 'unMute')
  tell(frame, 'setVolume', [100])
  tell(frame, 'playVideo')
}

interface YouTubeVideoProps {
  /** The video's id on YouTube: the part after "watch?v=". */
  videoId: string
  /** The preview picture: the website's own copy, so that showing it asks nothing of YouTube. */
  poster: string
  /** The play button's name for a screen reader, such as "Play interview: its title". */
  playLabel: string
  /** The words shown beside the play button. */
  hint: string
  /** The player's own title, once it has loaded. */
  frameTitle: string
  /** Where the play button stands on the picture: in its corner with the hint beside it, or alone in its centre. */
  control?: 'corner' | 'centre'
  className?: string
}

/**
 * A video hosted by YouTube. Its preview picture is the website's own copy, so it is there for every visitor and showing it asks nothing of
 * YouTube. Play brings the video itself, which does come from YouTube, at once and with no question asked: pressing play is the visitor's
 * permission for YouTube videos, kept with their other privacy choices. If they withdraw it in Cookie Settings the player leaves and the
 * picture stands again.
 */
export default function YouTubeVideo({ videoId, poster, playLabel, hint, frameTitle, control = 'corner', className }: YouTubeVideoProps) {
  const { choices, decide } = useConsent()
  const [started, setStarted] = useState(false)
  const frameRef = useRef<HTMLIFrameElement>(null)
  // Permission withdrawn while the video is there takes it away, and it does not come back by itself if permission is given again.
  if (started && !choices.externalMedia) setStarted(false)

  const play = () => {
    if (!choices.externalMedia) decide({ ...choices, externalMedia: true })
    setStarted(true)
  }

  // The play button is gone once pressed, so focus carries on to the video.
  useEffect(() => {
    if (started) frameRef.current?.focus({ preventScroll: true })
  }, [started])

  // The player says when it is ready to be told anything; it is asked to say so as its frame loads (below), and then told to play aloud.
  useEffect(() => {
    if (!started) return
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current
      if (!frame || event.origin !== PLAYER_ORIGIN || event.source !== frame.contentWindow || typeof event.data !== 'string') return
      if (/"event":"onReady"/.test(event.data)) playWithSound(frame)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [started])

  if (!started) {
    return (
      <div className={cn('youtube-video', control === 'centre' && 'is-centred', className)}>
        <button type="button" onClick={play} className="youtube-video-poster" aria-label={playLabel}>
          <img src={poster} alt="" loading="lazy" decoding="async" width={1280} height={720} />
          <span aria-hidden="true" className="youtube-video-control">
            <span className="youtube-video-play"><HiPlay /></span>
            <span className="youtube-video-hint">{hint}</span>
          </span>
        </button>
      </div>
    )
  }
  return (
    <div className={cn('youtube-video', className)}>
      <iframe
        ref={frameRef}
        title={frameTitle}
        src={`${PLAYER_ORIGIN}/embed/${videoId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={event => {
          const frame = event.currentTarget
          frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: videoId, channel: 'widget' }), PLAYER_ORIGIN)
          playWithSound(frame)
        }}
      />
    </div>
  )
}
