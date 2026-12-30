import type { ConsentChoices, OptionalCategory } from '../types/consent.types'

/** Raise this when a category is added or its purpose changes: every visitor is then asked again. */
export const CONSENT_VERSION = 1

export const acceptAll: ConsentChoices = { externalMedia: true }
export const rejectNonEssential: ConsentChoices = { externalMedia: false }

export const essentialCategory = {
  title: 'Essential',
  text: 'Keeps the products in your cart and remembers the choice you make here. Both stay in your browser. The website cannot offer these functions without them.',
}

export const optionalCategories: { id: OptionalCategory; title: string; text: string }[] = [
  {
    id: 'externalMedia',
    title: 'External media (YouTube)',
    text: 'Shows videos hosted by YouTube, a Google service. YouTube then receives your IP address and may store data on your device. Nothing is loaded from YouTube until you allow it here or press play on a video, which switches this on.',
  },
]
