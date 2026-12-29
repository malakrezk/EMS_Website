import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { CONSENT_VERSION, rejectNonEssential } from '../config/consentConfig'
import { CONSENT_STORAGE_KEY, readConsent, saveConsent } from '../services/consentStorage'
import type { ConsentChoices, ConsentRecord } from '../types/consent.types'

interface ConsentContextValue {
  /** Whether the visitor has made a choice; until then the banner asks. */
  decided: boolean
  /** What may load now. Everything optional is off until the visitor allows it. */
  choices: ConsentChoices
  decide: (choices: ConsentChoices) => void
  settingsOpen: boolean
  openSettings: () => void
  closeSettings: () => void
}

const ConsentContext = createContext<ConsentContextValue | undefined>(undefined)

export function ConsentProvider({ children }: PropsWithChildren) {
  const [record, setRecord] = useState<ConsentRecord | null>(readConsent)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const decide = useCallback((choices: ConsentChoices) => {
    const next = { version: CONSENT_VERSION, decidedAt: new Date().toISOString(), choices }
    saveConsent(next)
    setRecord(next)
    setSettingsOpen(false)
  }, [])
  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  // A choice made, changed or cleared in one tab holds in the others too. A null key means the whole storage was cleared.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_STORAGE_KEY || event.key === null) setRecord(readConsent())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => ({
    decided: record !== null, choices: record?.choices ?? rejectNonEssential, decide, settingsOpen, openSettings, closeSettings,
  }), [record, decide, settingsOpen, openSettings, closeSettings])
  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
}

export function useConsent() {
  const context = useContext(ConsentContext)
  if (!context) throw new Error('useConsent must be used within ConsentProvider')
  return context
}
