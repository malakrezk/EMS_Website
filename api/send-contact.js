import { createTransporter } from './send-order.js'

/** Where messages from the Contact page arrive. */
const CONTACT_EMAIL = 'info@ems-me.com'

/** The form's fields, all required, and the most each may hold. The inputs in ContactSection.tsx carry the same limits. */
const FIELD_LIMITS = { name: 120, email: 254, phone: 40, service: 80, message: 5000 }

async function readBody(req) {
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let raw = ''
  for await (const chunk of req) raw += chunk
  return JSON.parse(raw)
}

/** The submitted fields, tidied, or null if one is missing or too long or the email address could not be answered. */
function readFields(body) {
  const fields = {}
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = typeof body?.[field] === 'string' ? body[field].trim() : ''
    if (!value || value.length > limit) return null
    // Everything but the message is a single line, whatever was sent.
    fields[field] = field === 'message' ? value : value.replace(/\s+/g, ' ')
  }
  return /^[^\s@,;<>"]+@[^\s@,;<>"]+$/.test(fields.email) ? fields : null
}

export async function sendContactEmail({ name, email, phone, service, message }) {
  return createTransporter().sendMail({
    from: { name: 'EMS Website', address: process.env.SMTP_USER },
    to: CONTACT_EMAIL,
    // Replying to the message answers the visitor.
    replyTo: { name, address: email },
    subject: `[EMS Website] ${service}: ${name}`,
    text: `New message from the Contact page

Name: ${name}
Email: ${email}
Phone / WhatsApp: ${phone}
Service needed: ${service}

Message:
${message}

--
Reply to this email to answer ${name} directly.
`,
  })
}

export default async function handler(req, res) {
  const answer = (status, body) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }

  if (req.method !== 'POST') return answer(405, { error: 'Method not allowed. Use POST.' })

  let fields = null
  try {
    fields = readFields(await readBody(req))
  } catch { /* Not JSON: refused below. */ }
  if (!fields) return answer(400, { error: 'Missing or invalid contact details.' })

  try {
    await sendContactEmail(fields)
  } catch (error) {
    console.error('Failed to send contact email:', error)
    return answer(500, { error: 'Failed to send email.' })
  }
  return answer(200, { success: true })
}
