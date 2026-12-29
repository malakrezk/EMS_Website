import { useEffect, useRef, type PropsWithChildren } from 'react'
import { useConsent } from '../../context/ConsentContext'
import './Consent.css'

/**
 * Holds back a YouTube video, its preview picture included, until the visitor allows external media. The children are not rendered before that,
 * so no request is made, and they are removed again if permission is withdrawn.
 */
export default function ExternalVideoGate({ children }: PropsWithChildren) {
  const { choices, decide, openSettings } = useConsent()
  const ref = useRef<HTMLDivElement>(null)
  const allowedHere = useRef(false)
  const allowed = choices.externalMedia

  // The button that was pressed is gone, so focus carries on to the video that took its place.
  useEffect(() => {
    if (!allowed || !allowedHere.current) return
    allowedHere.current = false
    ref.current?.querySelector<HTMLElement>('button, iframe')?.focus({ preventScroll: true })
  }, [allowed])

  if (allowed) return <div ref={ref} className="contents">{children}</div>
  return <div className="consent-gate">
    <p className="consent-gate-title">This video is hosted by YouTube</p>
    <p>If you allow it, YouTube receives your IP address and may store data on your device.</p>
    <div className="consent-gate-actions">
      <button type="button" className="consent-button brand-gradient-button" onClick={() => { allowedHere.current = true; decide({ ...choices, externalMedia: true }) }}>Allow YouTube videos</button>
      <button type="button" className="consent-button" onClick={openSettings}>Cookie Settings</button>
    </div>
  </div>
}
