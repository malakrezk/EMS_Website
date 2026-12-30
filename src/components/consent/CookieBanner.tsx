import { Link } from 'react-router-dom'
import { acceptAll, rejectNonEssential } from '../../config/consentConfig'
import { useConsent } from '../../context/ConsentContext'
import './Consent.css'

/** Asks for a choice until one is made. It never blocks the page, and nothing optional loads while it waits. */
export default function CookieBanner() {
  const { decided, decide, openSettings } = useConsent()
  if (decided) return null
  return <section className="consent-banner" aria-labelledby="consent-banner-title">
    <div>
      <h2 id="consent-banner-title" className="consent-title">Your privacy choices</h2>
      <p className="consent-text">
        Your cart and this choice stay in your browser. YouTube videos may store data on your device, and load only if you allow or play them. We use no
        analytics or advertising cookies. <Link to="/cookie-policy">Cookie Policy</Link>
      </p>
    </div>
    {/* Accepting and refusing look the same and take one click each. */}
    <div className="consent-actions">
      <button type="button" className="consent-button brand-gradient-button" onClick={() => decide(acceptAll)}>Accept All</button>
      <button type="button" className="consent-button brand-gradient-button" onClick={() => decide(rejectNonEssential)}>Reject Non-Essential</button>
      <button type="button" className="consent-button" onClick={openSettings}>Manage Preferences</button>
    </div>
  </section>
}
