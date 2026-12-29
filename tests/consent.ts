import { acceptAll, CONSENT_VERSION } from '../src/config/consentConfig'
import type { ConsentRecord } from '../src/types/consent.types'

export { CONSENT_STORAGE_KEY } from '../src/services/consentStorage'

/** The saved choice of a visitor who accepted everything on an earlier visit. */
export const returningVisitor: ConsentRecord = { version: CONSENT_VERSION, decidedAt: '2026-12-29T00:00:00.000Z', choices: acceptAll }
