import { createTransporter } from './send-order.js'

/** Where messages from the Contact page arrive. */
export const CONTACT_EMAIL = 'info@ems-me.com'

/** The form's required fields and the most each may hold. The form on the Contact page carries the same limits (Contact.data.ts). */
const FIELD_LIMITS = { name: 120, email: 254, phone: 40, service: 80, message: 5000 }
/** Fields that may be empty or left out: a visitor without a company, or a copy of the page from before these were asked for. */
const OPTIONAL_LIMITS = { company: 120, country: 80 }

export async function readBody(req) {
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let raw = ''
  for await (const chunk of req) raw += chunk
  return JSON.parse(raw)
}

/** The submitted fields, tidied, or null if a required one is missing, one is too long or the email address could not be answered. */
function readFields(body) {
  const fields = {}
  for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
    const value = typeof body?.[field] === 'string' ? body[field].trim() : ''
    if (!value || value.length > limit) return null
    // Everything but the message is a single line, whatever was sent.
    fields[field] = field === 'message' ? value : value.replace(/\s+/g, ' ')
  }
  for (const [field, limit] of Object.entries(OPTIONAL_LIMITS)) {
    const given = body?.[field] ?? ''
    if (typeof given !== 'string') return null
    const value = given.trim().replace(/\s+/g, ' ')
    if (value.length > limit) return null
    fields[field] = value
  }
  return /^[^\s@,;<>"]+@[^\s@,;<>"]+$/.test(fields.email) ? fields : null
}

export const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)

/** Colours text in a way that survives Gmail's dark mode, as the order email does. */
export const color = (value) => `color: ${value} !important; -webkit-text-fill-color: ${value} !important;`
export const LIGHT = color('#E0F2FE')
export const MUTED = color('#8FA4BD')
export const ACCENT = color('#38BDF8')
export const MONO = "font-family: 'Courier New', Courier, monospace; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;"
export const CANVAS = 'background-color: #040D1A; background: linear-gradient(180deg, #040D1A 0%, #071426 100%);'
export const PANEL = 'background-color: #061324; background: linear-gradient(180deg, #071528 0%, #051020 100%); border: 1px solid #132D4E; border-radius: 14px; overflow: hidden; table-layout: fixed;'
export const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"'

/**
 * The contact message in the design of the order email (buildHtmlEmail in send-order.js).
 * Every field was typed by a visitor, so each one is escaped before it goes into the page.
 */
export function buildContactHtml({ name, email, phone, service, message, company = '', country = '' }, receivedAt = new Date()) {
  const cairo = (options) => receivedAt.toLocaleString('en-US', { timeZone: 'Africa/Cairo', ...options })
  const date = cairo({ year: 'numeric', month: 'short', day: 'numeric' })
  const time = cairo({ hour: 'numeric', minute: '2-digit' })
  const mailto = `mailto:${encodeURIComponent(email).replace('%40', '@')}`
  const replySubject = encodeURIComponent(`Re: Your message to EMS about ${service}`)
  // A long address wraps before its @ rather than in the middle of a word.
  const shownEmail = escapeHtml(email).replace('@', '<wbr>@')
  // Only a plain number can be dialled; "ask for Sara" or two numbers in one field stay as text.
  const shownPhone = /^\+?[\d\s().-]{5,20}$/.test(phone)
    ? `<a href="tel:${phone.replace(/[^\d+]/g, '')}" style="${LIGHT} text-decoration: none;">${phone}</a>`
    : escapeHtml(phone)

  // The company and the country are listed only when the visitor gave them.
  const details = [
    ['Full Name', `<span dir="auto">${escapeHtml(name)}</span>`],
    ...(company ? [['Company', `<span dir="auto">${escapeHtml(company)}</span>`]] : []),
    ['Email', `<a href="${mailto}" style="${ACCENT} font-size: 13px; text-decoration: none;">${shownEmail}</a>`],
    ['Phone / WhatsApp', shownPhone],
    ...(country ? [['Country', `<span dir="auto">${escapeHtml(country)}</span>`]] : []),
    ['Service Required', escapeHtml(service)],
  ].map(([label, value], index, rows) => {
    const border = index < rows.length - 1 ? 'border-bottom: 1px solid #0E2442;' : ''
    return `
                <tr>
                  <td width="30%" style="width: 30%; padding: 13px 8px 13px 16px; ${border} ${MUTED} font-size: 13px; font-weight: 500; line-height: 1.4;">${label}</td>
                  <td style="padding: 13px 12px 13px 0; ${border} ${LIGHT} font-size: 14px; font-weight: 700; line-height: 1.4; word-wrap: break-word;">${value}</td>
                </tr>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="only dark">
  <meta name="supported-color-schemes" content="only dark">
  <title>New message from the EMS website</title>
  <style type="text/css">
    :root { color-scheme: only dark; supported-color-schemes: only dark; }
    html, body { margin: 0 !important; padding: 0 !important; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    u + .body { ${CANVAS} }
    a { color: #38BDF8; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
  </style>
</head>
<body class="body" bgcolor="#040D1A" style="margin: 0; padding: 0; ${CANVAS} font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #E0F2FE; -webkit-font-smoothing: antialiased;">
  <!-- The line the inbox shows beside the subject -->
  <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">${escapeHtml([...message].slice(0, 140).join(''))}</div>
  <table ${TABLE} bgcolor="#040D1A" style="${CANVAS} padding: 24px 10px;">
    <tr>
      <td align="center">
        <table ${TABLE} bgcolor="#08182E" style="table-layout: fixed; max-width: 600px; width: 100%; background-color: #08182E; background: linear-gradient(180deg, #091C34 0%, #061426 100%); border: 1.5px solid #143254; border-radius: 18px; overflow: hidden; box-shadow: 0 25px 60px rgba(0, 0, 0, 0.75);">

          <!-- Brand header -->
          <tr>
            <td bgcolor="#0A2244" style="background-color: #0A2244; background: linear-gradient(90deg, #071B36 0%, #0F325E 50%, #071B36 100%); padding: 24px 26px; border-bottom: 2px solid #0099FF;">
              <div style="${MONO} ${ACCENT}">EMS Engineering Management Systems</div>
              <div style="margin-top: 6px; font-size: 22px; font-weight: 800; ${LIGHT} letter-spacing: -0.5px; line-height: 1.25;">New Contact Message</div>
            </td>
          </tr>

          <!-- When it arrived -->
          <tr>
            <td bgcolor="#041021" style="padding: 13px 26px; background-color: #041021; background: linear-gradient(90deg, #030D1B 0%, #071A33 100%); border-bottom: 1px solid #0F2644;">
              <table ${TABLE}>
                <tr>
                  <td style="font-size: 12px; ${MUTED} font-weight: 500;">Date: <span style="${LIGHT} font-weight: 700;">${date}</span></td>
                  <td align="right" style="font-size: 12px; ${MUTED} font-weight: 500;">Cairo time: <span style="${LIGHT} font-weight: 700;">${time}</span></td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Who wrote -->
          <tr>
            <td style="padding: 24px 24px 10px 24px;">
              <div style="${MONO} ${ACCENT} margin-bottom: 12px;">Contact Details</div>
              <table ${TABLE} bgcolor="#061324" style="${PANEL}">${details}
              </table>
            </td>
          </tr>

          <!-- What they wrote -->
          <tr>
            <td style="padding: 18px 24px 24px 24px;">
              <div style="${MONO} ${ACCENT} margin-bottom: 12px;">Message</div>
              <table ${TABLE} bgcolor="#061324" style="${PANEL}">
                <tr>
                  <td style="padding: 16px; ${LIGHT} font-size: 15px; line-height: 1.6; word-wrap: break-word;">
                    <div dir="auto">${escapeHtml(message).replace(/\r\n?|\n/g, '<br>')}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Reply -->
          <tr>
            <td align="center" style="padding: 0 24px 26px 24px;">
              <a href="${mailto}?subject=${replySubject}" style="display: block; box-sizing: border-box; background-color: #0284C7; background: linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%); ${color('#FFFFFF')} text-decoration: none; font-size: 15px; font-weight: 800; line-height: 1.4; padding: 16px 24px; border-radius: 12px; text-align: center; border: 1.5px solid #38BDF8; box-shadow: 0 10px 25px rgba(2, 132, 199, 0.45); word-wrap: break-word;">
                Reply to <span dir="auto">${escapeHtml(name)}</span><br>
                <span style="font-size: 12px; font-weight: 600; ${LIGHT}">(${shownEmail})</span>
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td bgcolor="#040D1A" align="center" style="padding: 20px 24px; background-color: #040D1A; background: linear-gradient(180deg, #051020 0%, #02070E 100%); border-top: 1px solid #0D1F34; text-align: center; font-size: 11px; ${MUTED} line-height: 1.6;">
              <strong style="font-size: 12px;">EMS Engineering Management Systems</strong><br>
              Siemens Certified Automation &amp; Digitalization Partner<br>
              Cairo, Egypt &middot; Riyadh, KSA &middot; London, UK<br>
              <span style="display: inline-block; margin-top: 8px; font-size: 10px;">Sent from the Contact form on the EMS website.</span>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export async function sendContactEmail({ name, email, phone, service, message, company = '', country = '' }) {
  return createTransporter().sendMail({
    from: { name: 'EMS Website', address: process.env.SMTP_USER },
    to: CONTACT_EMAIL,
    // Replying to the message answers the visitor.
    replyTo: { name, address: email },
    subject: `[EMS Website] ${service}: ${name}`,
    text: `New message from the Contact page

Name: ${name}${company ? `\nCompany: ${company}` : ''}
Email: ${email}
Phone / WhatsApp: ${phone}${country ? `\nCountry: ${country}` : ''}
Service required: ${service}

Message:
${message}

--
Reply to this email to answer ${name} directly.
`,
    html: buildContactHtml({ name, email, phone, service, message, company, country }),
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
