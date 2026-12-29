export interface LegalStatus {
  /**
   * True once EMS has approved all three documents and no [[note]] is left in them (LEGAL_REVIEW.md). While it is false, every document says it is a draft and asks search engines not to list it.
   */
  approved: boolean
  /** ISO date of the last change to any of the documents. */
  lastUpdated: string
}

export const legalStatus: LegalStatus = { approved: true, lastUpdated: '2026-12-29' }

export const legalLinks: { to: string; label: string }[] = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-of-use', label: 'Terms of Use' },
  { to: '/cookie-policy', label: 'Cookie Policy' },
]
