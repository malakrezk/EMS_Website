import { useEffect, useRef, useState } from 'react'
import { HiPlay } from 'react-icons/hi2'
import { cn } from '../../utils/cn'
import ExternalVideoGate from '../consent/ExternalVideoGate'
import './YouTubeVideo.css'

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
  className?: string
}

/**
 * A video hosted by YouTube. Its preview picture is the website's own copy, so it is there for every visitor and showing it asks nothing of
 * YouTube. Play brings the video itself, which does come from YouTube: for a visitor who has not allowed external media, the request for
 * that permission (ExternalVideoGate) stands in the video's place until they give it.
 */
export default function YouTubeVideo({ videoId, poster, playLabel, hint, frameTitle, className }: YouTubeVideoProps) {
  const [started, setStarted] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)

  // The play button is gone once pressed, so focus carries on to the video, or to the request for permission standing in for it.
  useEffect(() => {
    if (started) playerRef.current?.querySelector<HTMLElement>('iframe, button')?.focus({ preventScroll: true })
  }, [started])

  if (!started) {
    return (
      <div className={cn('youtube-video', className)}>
        <button type="button" onClick={() => setStarted(true)} className="youtube-video-poster" aria-label={playLabel}>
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
    <div ref={playerRef} className="contents">
      <ExternalVideoGate>
        <div className={cn('youtube-video', className)}>
          <iframe
            title={frameTitle}
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
      </ExternalVideoGate>
    </div>
  )
}
