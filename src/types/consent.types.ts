/** The categories a visitor can refuse. Essential storage is always on, so it is not one of them. */
export type OptionalCategory = 'externalMedia'

export type ConsentChoices = Record<OptionalCategory, boolean>

/** What is kept in the visitor's own browser, and nowhere else. */
export interface ConsentRecord {
  version: number
  /** ISO date and time of the visitor's choice. */
  decidedAt: string
  choices: ConsentChoices
}
