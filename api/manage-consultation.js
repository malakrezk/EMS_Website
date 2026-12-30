import { readBody } from './send-contact.js'
import { openBooking, sendCancellationEmails, sendRescheduleEmails } from './_lib/consultationMail.js'
import { isRequestable, isTimeZone } from './_lib/consultationRules.js'

/**
 * Acts on the link in a customer's acknowledgement email: shows the request it was made for, cancels it, or asks for
 * another time. The link itself holds the request, sealed (_lib/consultationMail.js); the website keeps no record, so a
 * cancellation or a new time is passed to the EMS team by email, as the request was.
 */
export default async function handler(req, res) {
  const answer = (status, body) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }

  if (req.method !== 'POST') return answer(405, { error: 'Method not allowed. Use POST.' })

  let body = null
  try {
    body = await readBody(req)
  } catch { /* Not JSON: refused below. */ }
  const action = body?.action
  if (!body || typeof body !== 'object' || !['view', 'cancel', 'reschedule'].includes(action)) return answer(400, { error: 'Missing or invalid request.', code: 'details' })

  let booking = null
  try {
    booking = openBooking(body.token)
  } catch (error) {
    console.error('Consultation links cannot be read:', error)
    return answer(500, { error: 'The request could not be read.', code: 'failed' })
  }
  if (!booking) return answer(400, { error: 'This link is not valid.', code: 'link' })

  const now = Date.now()
  const { reference, serviceId, officeId, start, duration, timeZone } = booking
  const shown = { reference, serviceId, officeId, start: new Date(start).toISOString(), duration, timeZone, past: start <= now }
  if (action === 'view') return answer(200, { success: true, booking: shown })
  // Once the time has come there is nothing left to cancel or to move.
  if (start <= now) return answer(409, { error: 'The requested time has passed.', code: 'past' })

  try {
    if (action === 'cancel') {
      const { acknowledged } = await sendCancellationEmails(booking)
      return answer(200, { success: true, acknowledged })
    }

    const next = typeof body.start === 'string' && body.start.length <= 40 ? Date.parse(body.start) : NaN
    if (!isTimeZone(body.timeZone) || !Number.isInteger(next)) return answer(400, { error: 'Missing or invalid request.', code: 'details' })
    if (next === start || !isRequestable(officeId, next, duration, now)) return answer(409, { error: 'That time can no longer be requested.', code: 'time' })
    const { acknowledged } = await sendRescheduleEmails(booking, next, body.timeZone, now)
    return answer(200, { success: true, acknowledged, start: new Date(next).toISOString() })
  } catch (error) {
    console.error('Failed to send consultation change:', error)
    return answer(500, { error: 'Failed to send the request.', code: 'failed' })
  }
}
