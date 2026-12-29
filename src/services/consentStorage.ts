import { CONSENT_VERSION } from '../config/consentConfig'
import type { ConsentRecord } from '../types/consent.types'

export const CONSENT_STORAGE_KEY = 'ems-cookie-consent'

function isConsentRecord(value: unknown): value is ConsentRecord {
  if (!value || typeof value !== 'object') return false
  const { version, decidedAt, choices } = value as Record<string, unknown>
  return version === CONSENT_VERSION && typeof decidedAt === 'string'
    && !!choices && typeof choices === 'object'
    && typeof (choices as Record<string, unknown>).externalMedia === 'boolean'
}

/** The visitor's saved choice, or null when there is none that still applies: they are then asked, and nothing optional loads. */
export function readConsent(): ConsentRecord | null {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) || 'null')
    return isConsentRecord(saved) ? saved : null
  } catch { return null }
}

export function saveConsent(record: ConsentRecord): void {
  // With storage blocked the choice still holds until the page is left.
  try { window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record)) } catch { /* Keep the choice for this visit. */ }
}
