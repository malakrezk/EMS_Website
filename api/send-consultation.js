import { readBody } from './send-contact.js'
import { readRequest, sendRequestEmails } from './_lib/consultationMail.js'

/**
 * Takes a consultation request from the booking page: emails it to the EMS team and acknowledges it to the customer.
 * The request is checked again here against the rules the page's calendar is built from (_lib/consultationRules.js).
 * Nothing is stored and no calendar is written to, so the answer is "received", never "booked".
 */
export default async function handler(req, res) {
  const answer = (status, body) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }

  if (req.method !== 'POST') return answer(405, { error: 'Method not allowed. Use POST.' })

  let request = { problem: 'details' }
  const now = Date.now()
  try {
    request = readRequest(await readBody(req), now)
  } catch { /* Not JSON: refused below. */ }
  if (request.problem === 'time') return answer(409, { error: 'That time can no longer be requested.', code: 'time' })
  if (!request.fields) return answer(400, { error: 'Missing or invalid consultation details.', code: 'details' })

  try {
    const { reference, acknowledged } = await sendRequestEmails(request.fields, now)
    return answer(200, { success: true, reference, acknowledged })
  } catch (error) {
    console.error('Failed to send consultation request:', error)
    return answer(500, { error: 'Failed to send the request.', code: 'failed' })
  }
}
