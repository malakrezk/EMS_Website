import { useState } from 'react'
import { createPortal } from 'react-dom'
import { HiOutlineXMark } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import { acceptAll, essentialCategory, optionalCategories, rejectNonEssential } from '../../config/consentConfig'
import { useConsent } from '../../context/ConsentContext'
import { useModal } from '../../hooks/useModal'
import { cn } from '../../utils/cn'
import './Consent.css'

function SettingsPanel() {
  const { choices, decide, closeSettings } = useConsent()
  const [draft, setDraft] = useState(choices)
  const ref = useModal(closeSettings)

  return createPortal(
    <div className="consent-overlay" onClick={closeSettings}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="consent-settings-title" className="consent-dialog" onClick={event => event.stopPropagation()}>
        <button type="button" className="consent-close" aria-label="Close cookie settings" onClick={closeSettings}><HiOutlineXMark aria-hidden="true" /></button>
        <h2 id="consent-settings-title" className="consent-title">Cookie Settings</h2>
        <p className="consent-text">Choose what this website may load. You can change this at any time from the footer. <Link to="/cookie-policy" onClick={closeSettings}>Cookie Policy</Link></p>

        <ul className="consent-categories">
          <li className="consent-category is-on">
            <div className="consent-category-head"><h3>{essentialCategory.title}</h3><span className="consent-always">Always on</span></div>
            <p>{essentialCategory.text}</p>
          </li>
          {optionalCategories.map(({ id, title, text }) => <li key={id} className={cn('consent-category', draft[id] && 'is-on')}>
            <div className="consent-category-head">
              <h3 id={`consent-${id}`}>{title}</h3>
              <span className="consent-control">
                <span aria-hidden="true">{draft[id] ? 'On' : 'Off'}</span>
                <input type="checkbox" role="switch" className="consent-switch" checked={draft[id]} aria-labelledby={`consent-${id}`} aria-describedby={`consent-${id}-text`}
                  onChange={event => setDraft(current => ({ ...current, [id]: event.target.checked }))} />
              </span>
            </div>
            <p id={`consent-${id}-text`}>{text}</p>
          </li>)}
        </ul>

        <div className="consent-actions">
          <button type="button" className="consent-button brand-gradient-button" onClick={() => decide(acceptAll)}>Accept All</button>
          <button type="button" className="consent-button brand-gradient-button" onClick={() => decide(rejectNonEssential)}>Reject Non-Essential</button>
          <button type="button" className="consent-button" onClick={() => decide(draft)}>Save Preferences</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Opened from the banner, the footer, the Cookie Policy and any video that is waiting for permission. */
export default function CookieSettingsDialog() {
  const { settingsOpen } = useConsent()
  return settingsOpen ? <SettingsPanel /> : null
}
