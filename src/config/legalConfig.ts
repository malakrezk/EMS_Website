export interface LegalStatus {
  /**
   * Set to true only once EMS and its legal counsel have approved all three documents and no [[note]] is left in them (LEGAL_REVIEW.md).
   * Until then every document says it is a draft and asks search engines not to list it.
   */
  approved: boolean
  /** ISO date of the last change to any of the documents. */
  lastUpdated: string
}

export const legalStatus: LegalStatus = { approved: false, lastUpdated: '2026-12-29' }

export const legalLinks: { to: string; label: string }[] = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-of-use', label: 'Terms of Use' },
  { to: '/cookie-policy', label: 'Cookie Policy' },
]
