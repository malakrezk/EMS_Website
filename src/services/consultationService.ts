import { findOffice, type ConsultationOffice } from '../../api/_lib/consultationRules.js'

/** A consultation request as the booking page sends it to api/send-consultation.js. */
export interface ConsultationRequest {
  name: string
  company: string
  /** Empty when none was given. */
  jobTitle: string
  email: string
  phone: string
  country: string
  /** Empty when none was given. */
  message: string
  serviceId: string
  /** The service in the customer's own words, when they chose to name it themselves; empty otherwise. */
  otherService: string
  officeId: ConsultationOffice['id']
  /** The requested start, as an ISO date in UTC. */
  start: string
  /** In minutes. */
  duration: number
  /** Left empty by people: a field that only software fills in. */
  website: string
}

/** What the server says of a request it has passed to the EMS team. */
export interface ConsultationReceipt {
  reference: string
  /** Whether the acknowledgement email to the customer went as well. */
  acknowledged: boolean
}

/** A request as its link in the acknowledgement email holds it. */
export interface ManagedConsultation {
  reference: string
  serviceId: string
  officeId: ConsultationOffice['id']
  /** The requested start, in milliseconds. */
  start: number
  duration: number
  /** Whether the requested time has already come. */
  past: boolean
}

/**
 * Why the server refused: the time can no longer be asked for ("time"), the link is not valid ("link"), the requested
 * time has passed ("past"), or the request could not be sent ("failed").
 */
export type ConsultationProblem = 'time' | 'link' | 'past' | 'failed'

export class ConsultationError extends Error {
  constructor(readonly problem: ConsultationProblem) {
    super(`The consultation request was refused: ${problem}.`)
    this.name = 'ConsultationError'
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Posts to one of the consultation endpoints. Rejects unless the server confirms that it did what was asked. */
async function post(path: string, payload: object): Promise<Record<string, unknown>> {
  let response: Response
  try {
    response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  } catch {
    throw new ConsultationError('failed')
  }
  const result: unknown = await response.json().catch(() => null)
  if (response.ok && isRecord(result) && result.success === true) return result
  const code = isRecord(result) ? result.code : undefined
  throw new ConsultationError(code === 'time' || code === 'link' || code === 'past' ? code : 'failed')
}

/** Sends a consultation request to the EMS team. Rejects unless the server confirms that the team has been told. */
export async function requestConsultation(payload: ConsultationRequest): Promise<ConsultationReceipt> {
  const result = await post('/api/send-consultation', payload)
  if (typeof result.reference !== 'string' || !result.reference) throw new ConsultationError('failed')
  return { reference: result.reference, acknowledged: result.acknowledged === true }
}

/** The request a link from an acknowledgement email was made for. */
export async function viewConsultation(token: string): Promise<ManagedConsultation> {
  const { booking } = await post('/api/manage-consultation', { action: 'view', token })
  if (!isRecord(booking)) throw new ConsultationError('failed')
  const { reference, serviceId, officeId, start, duration, past } = booking
  const startsAt = typeof start === 'string' ? Date.parse(start) : NaN
  const office = typeof officeId === 'string' ? findOffice(officeId) : undefined
  if (typeof reference !== 'string' || typeof serviceId !== 'string' || !office || !Number.isInteger(startsAt) || typeof duration !== 'number') throw new ConsultationError('failed')
  return { reference, serviceId, officeId: office.id, start: startsAt, duration, past: past === true }
}

/** Tells the EMS team that the customer withdraws the request. Resolves with whether the customer was emailed as well. */
export async function cancelConsultation(token: string): Promise<{ acknowledged: boolean }> {
  const result = await post('/api/manage-consultation', { action: 'cancel', token })
  return { acknowledged: result.acknowledged === true }
}

/** Asks the EMS team for another time. Resolves with whether the customer was emailed as well. */
export async function rescheduleConsultation(token: string, start: number): Promise<{ acknowledged: boolean }> {
  const result = await post('/api/manage-consultation', { action: 'reschedule', token, start: new Date(start).toISOString() })
  return { acknowledged: result.acknowledged === true }
}
