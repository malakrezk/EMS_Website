/**
 * Text in the legal documents. Two marks are understood, and LegalText renders them:
 * [label](address) is a link, and [[note]] is something EMS or its counsel still has to confirm.
 */
export type LegalText = string

export type LegalBlock =
  | { type: 'text'; text: LegalText }
  | { type: 'list'; items: LegalText[] }
  | { type: 'table'; caption: string; columns: string[]; rows: LegalText[][] }
  /** The button that opens Cookie Settings, beside the text it belongs to. */
  | { type: 'cookie-settings' }

export interface LegalSection {
  /** The section's address on the page (#id): keep it once published, since other pages link to it. */
  id: string
  title: string
  blocks: LegalBlock[]
}

export interface LegalDocument {
  title: string
  summary: string
  path: string
  metaDescription: string
  sections: LegalSection[]
}
