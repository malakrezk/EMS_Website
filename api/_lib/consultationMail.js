import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt } from 'node:crypto'
import { ACCENT, CANVAS, CONTACT_EMAIL, LIGHT, MONO, MUTED, PANEL, TABLE, color, escapeHtml } from '../send-contact.js'
import { createTransporter } from '../send-order.js'
import { OTHER_SERVICE, consultationSchedule, durationLabel, findOffice, findService, isRequestable, officePlace, zoneCity } from './consultationRules.js'

/**
 * Consultation requests, as the server handles them: what a request must hold, the emails that carry it, and the sealed
 * links with which a customer cancels a request or asks for another time.
 *
 * The website keeps no record of requests. Everything a link needs is sealed inside the link itself, with a key that only
 * the server holds, so a link can be neither read nor altered by anyone else.
 */

const MINUTE = 60_000
/** The website's own address, for the links in emails. It is never taken from the request, which a sender could forge. */
const siteUrl = () => (process.env.SITE_URL || 'https://www.ems-me.com').replace(/\/+$/, '')

// A name is letters, spaces and the marks names carry: it is printed in an email to the address given, so it may hold no link.
// A full stop is allowed ("Eng. Ahmed") and is always followed by a space, so that no name reads as a web address.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’.\- ]{1,79}$/u
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]+$/
const PHONE = /^\+?[\d\s().-]{7,40}$/
/** The most a project description may hold. It may be left empty. */
const MESSAGE_MAX = 2000
/** The fewest and the most characters of a service named in the customer's own words. */
const OTHER_SERVICE_LIMITS = { min: 2, max: 80 }

/** One line of text from the request: trimmed, its runs of space made single, or null when it is not text, too long, or missing though required. */
function line(body, field, max, required = true) {
  const given = body[field] ?? ''
  if (typeof given !== 'string') return null
  const value = given.trim().replace(/\s+/g, ' ')
  return value.length > max || (required && !value) ? null : value
}

/** The instant a request names, from its ISO date, or null. */
function readStart(value) {
  if (typeof value !== 'string' || value.length > 40) return null
  const start = Date.parse(value)
  return Number.isInteger(start) ? start : null
}

/**
 * A consultation request as the booking page sends it, checked and tidied.
 * Returns { fields }, or { problem: 'details' } when something is missing or malformed, or { problem: 'time' } when
 * everything else is in order but the time can no longer be asked for.
 */
export function readRequest(body, now) {
  if (!body || typeof body !== 'object') return { problem: 'details' }
  // A field no person sees or fills in. Software that fills in every field gives itself away.
  if (body.website) return { problem: 'details' }

  const fields = {
    name: line(body, 'name', 80),
    company: line(body, 'company', 120),
    jobTitle: line(body, 'jobTitle', 120, false),
    email: line(body, 'email', 254),
    phone: line(body, 'phone', 40),
    country: line(body, 'country', 80),
  }
  if (Object.values(fields).some(value => value === null)) return { problem: 'details' }
  if (!NAME.test(fields.name) || !EMAIL.test(fields.email) || !PHONE.test(fields.phone) || fields.phone.replace(/\D/g, '').length < 7) return { problem: 'details' }

  if (body.message !== undefined && typeof body.message !== 'string') return { problem: 'details' }
  const message = (body.message ?? '').trim()
  if (message.length > MESSAGE_MAX) return { problem: 'details' }

  const service = findService(body.serviceId)
  const office = findOffice(body.officeId)
  const start = readStart(body.start)
  const duration = body.duration
  if (!service || !office || start === null || !consultationSchedule.durations.includes(duration)) return { problem: 'details' }
  // A subject in the customer's own words is asked for with the service that stands for any other, and taken with no other one.
  const otherService = service.id === OTHER_SERVICE ? line(body, 'otherService', OTHER_SERVICE_LIMITS.max) : ''
  if (otherService === null || (service.id === OTHER_SERVICE && otherService.length < OTHER_SERVICE_LIMITS.min)) return { problem: 'details' }
  if (!isRequestable(office.id, start, duration, now)) return { problem: 'time' }

  fields.name = fields.name.replace(/\.(?=\S)/g, '. ')
  return { fields: { ...fields, message, serviceId: service.id, otherService, officeId: office.id, start, duration } }
}

/* ---------- Sealed links ---------- */

function linkKey() {
  const secret = process.env.CONSULTATION_SECRET || process.env.SMTP_PASS
  if (!secret) throw new Error('Consultation links are not configured')
  return createHash('sha256').update(`ems-consultation-link:${secret}`).digest()
}

/** What a link holds is written in this order, after this number. A link written in any other way is not read. */
const LINK_FORM = 2

/** Seals what a link needs to know about a request (AES-256-GCM): unreadable, and refused if a single character is changed. */
export function sealBooking({ reference, name, email, serviceId, otherService = '', officeId, start, duration }) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', linkKey(), iv)
  const sealed = Buffer.concat([cipher.update(JSON.stringify([LINK_FORM, reference, name, email, serviceId, otherService, officeId, start, duration]), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url')
}

/** The request a link was made for, or null when the link is not one of ours, was altered, or names something no longer offered. */
export function openBooking(token) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 2000 || !/^[\w-]+$/.test(token)) return null
  try {
    const bytes = Buffer.from(token, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', linkKey(), bytes.subarray(0, 12))
    decipher.setAuthTag(bytes.subarray(12, 28))
    const [form, reference, name, email, serviceId, otherService, officeId, start, duration] = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'))
    if (form !== LINK_FORM || !findService(serviceId) || typeof otherService !== 'string' || !findOffice(officeId) || !Number.isInteger(start) || !Number.isInteger(duration)) return null
    return { reference, name, email, serviceId, otherService, officeId, start, duration }
  } catch {
    return null
  }
}

export const manageLink = (booking) => `${siteUrl()}/book-consultation/manage?token=${sealBooking(booking)}`

/** A reference for a new request, such as EMS-C-270110-K7QM: the day it was made (UTC) and four characters that are hard to misread. */
export function newReference(now) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const day = new Date(now).toISOString().slice(2, 10).replaceAll('-', '')
  return `EMS-C-${day}-${Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')}`
}

/* ---------- Words for a time ---------- */

/** "Sunday, 10 January 2027, 10:00 AM to 10:30 AM (GMT+2)", on a clock in the time zone. */
export function describeTime(start, duration, timeZone) {
  const day = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(start)
  const clock = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' })
  const offset = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(start).find(({ type }) => type === 'timeZoneName')?.value ?? 'GMT'
  return `${day}, ${clock.format(start)} to ${clock.format(start + duration * MINUTE)} (${offset})`
}

/** A requested time on the office's own clock, which every email tells it by: "…, 10:00 AM to 10:30 AM (GMT+2), Cairo time". */
const officeTime = ({ officeId, start, duration }) => {
  const { timeZone } = findOffice(officeId)
  return `${describeTime(start, duration, timeZone)}, ${zoneCity(timeZone)} time`
}

/** The subject of a request in words for the team: the customer's own, where they wrote them. Never for an email to the customer. */
const teamService = ({ serviceId, otherService }) => otherService || findService(serviceId).label

/**
 * The rows that say what was asked for. The team reads the subject the customer wrote, where they wrote one; an email
 * to the customer names the service by its listed name only, as it carries nothing that was typed but the name.
 */
function requestRows(booking, forCustomer) {
  const service = findService(booking.serviceId).label
  return [
    ['Service', booking.otherService && !forCustomer ? `${service}: ${booking.otherService}` : service],
    ['Where', officePlace(findOffice(booking.officeId))],
    [forCustomer ? 'Requested time' : 'Time', officeTime(booking)],
    ['Length', durationLabel(booking.duration)],
  ]
}

/* ---------- The calendar file ---------- */

const icsText = (value) => value.replace(/([\\;,])/g, '\\$1').replace(/\r\n?|\n/g, '\\n')
const icsTime = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')
/** Lines of a calendar file are at most 75 characters; a longer one continues on the next line after a space. */
const icsFold = (text) => text.match(/.{1,73}/gu).join('\r\n ')

/**
 * The requested time as a calendar file, marked tentative and named as awaiting confirmation: something to hold the time
 * with, not an invitation. Its place is the office the consultation is held at; it carries no link.
 */
export function buildCalendarFile({ reference, serviceId, officeId, start, duration }, now) {
  const office = findOffice(officeId)
  const service = findService(serviceId)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EMS Engineering Management Systems//Consultation request//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reference}@ems-me.com`,
    // A later file for the same request (another time asked for) replaces the earlier one.
    `SEQUENCE:${Math.floor(now / 1000)}`,
    `DTSTAMP:${icsTime(now)}`,
    `DTSTART:${icsTime(start)}`,
    `DTEND:${icsTime(start + duration * MINUTE)}`,
    `SUMMARY:${icsText(`Requested: EMS consultation, ${service.label} (awaiting confirmation)`)}`,
    `DESCRIPTION:${icsText(`Consultation request ${reference} at the EMS office in ${office.city}.\nThis time has been requested and is not confirmed yet. The EMS team confirms it, or proposes another, by email.`)}`,
    `LOCATION:${icsText(officePlace(office))}`,
    'STATUS:TENTATIVE',
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
  ].map(icsFold).join('\r\n') + '\r\n'
}

const calendarAttachment = (booking, now) => ({
  filename: `EMS-consultation-request-${booking.reference}.ics`,
  content: buildCalendarFile(booking, now),
  contentType: 'text/calendar; charset=utf-8; method=PUBLISH',
})

/* ---------- The emails ---------- */

const mailto = (email) => `mailto:${encodeURIComponent(email).replace('%40', '@')}`
const BUTTON = `display: block; box-sizing: border-box; text-decoration: none; font-size: 15px; font-weight: 800; line-height: 1.4; padding: 15px 24px; border-radius: 12px; text-align: center;`

/**
 * An email in the design of the website's other emails (buildContactHtml in send-contact.js).
 * `rows` and `lead` are plain text and are escaped here; `message` is what a visitor typed and is escaped too.
 */
export function buildConsultationHtml({ title, preheader, lead, rowsTitle, rows, contactRows, message, notice, actions = [], footerNote }) {
  const table = (list) => list.map(([label, value, href], index) => {
    const border = index < list.length - 1 ? 'border-bottom: 1px solid #0E2442;' : ''
    const shown = href ? `<a href="${escapeHtml(href)}" style="${ACCENT} text-decoration: none;">${escapeHtml(value).replace('@', '<wbr>@')}</a>` : `<span dir="auto">${escapeHtml(value)}</span>`
    return `
                <tr>
                  <td width="32%" style="width: 32%; padding: 13px 8px 13px 16px; ${border} ${MUTED} font-size: 13px; font-weight: 500; line-height: 1.4;">${escapeHtml(label)}</td>
                  <td style="padding: 13px 12px 13px 0; ${border} ${LIGHT} font-size: 14px; font-weight: 700; line-height: 1.45; word-wrap: break-word;">${shown}</td>
                </tr>`
  }).join('')
  const section = (heading, inner) => `
          <tr>
            <td style="padding: 20px 24px 6px 24px;">
              <div style="${MONO} ${ACCENT} margin-bottom: 12px;">${escapeHtml(heading)}</div>
              <table ${TABLE} bgcolor="#061324" style="${PANEL}">${inner}
              </table>
            </td>
          </tr>`

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="only dark">
  <meta name="supported-color-schemes" content="only dark">
  <title>${escapeHtml(title)}</title>
  <style type="text/css">
    :root { color-scheme: only dark; supported-color-schemes: only dark; }
    html, body { margin: 0 !important; padding: 0 !important; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    u + .body { ${CANVAS} }
    a { color: #38BDF8; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
  </style>
</head>
<body class="body" bgcolor="#040D1A" style="margin: 0; padding: 0; ${CANVAS} font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #E0F2FE; -webkit-font-smoothing: antialiased;">
  <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">${escapeHtml(preheader)}</div>
  <table ${TABLE} bgcolor="#040D1A" style="${CANVAS} padding: 24px 10px;">
    <tr>
      <td align="center">
        <table ${TABLE} bgcolor="#08182E" style="table-layout: fixed; max-width: 600px; width: 100%; background-color: #08182E; background: linear-gradient(180deg, #091C34 0%, #061426 100%); border: 1.5px solid #143254; border-radius: 18px; overflow: hidden; box-shadow: 0 25px 60px rgba(0, 0, 0, 0.75);">
          <tr>
            <td bgcolor="#0A2244" style="background-color: #0A2244; background: linear-gradient(90deg, #071B36 0%, #0F325E 50%, #071B36 100%); padding: 24px 26px; border-bottom: 2px solid #0099FF;">
              <div style="${MONO} ${ACCENT}">EMS Engineering Management Systems</div>
              <div style="margin-top: 6px; font-size: 22px; font-weight: 800; ${LIGHT} letter-spacing: -0.5px; line-height: 1.25;">${escapeHtml(title)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding: 22px 26px 4px 26px; ${LIGHT} font-size: 15px; line-height: 1.65;"><span dir="auto">${escapeHtml(lead)}</span></td>
          </tr>${section(rowsTitle, table(rows))}${contactRows ? section('Contact Details', table(contactRows)) : ''}${message ? section('Project Description', `
                <tr>
                  <td style="padding: 16px; ${LIGHT} font-size: 15px; line-height: 1.6; word-wrap: break-word;"><div dir="auto">${escapeHtml(message).replace(/\r\n?|\n/g, '<br>')}</div></td>
                </tr>`) : ''}
          <tr>
            <td style="padding: 18px 26px 6px 26px; ${MUTED} font-size: 13px; line-height: 1.65;">${escapeHtml(notice)}</td>
          </tr>${actions.map(({ href, label, primary }) => `
          <tr>
            <td align="center" style="padding: 12px 24px 0 24px;">
              <a href="${escapeHtml(href)}" style="${BUTTON} ${primary ? `background-color: #0284C7; background: linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%); ${color('#FFFFFF')}` : `border: 1px solid #1D4B7A; ${ACCENT}`}">${escapeHtml(label)}</a>
            </td>
          </tr>`).join('')}
          <tr><td style="height: 26px; line-height: 26px; font-size: 0;">&nbsp;</td></tr>
          <tr>
            <td bgcolor="#040D1A" align="center" style="padding: 20px 24px; background-color: #040D1A; background: linear-gradient(180deg, #051020 0%, #02070E 100%); border-top: 1px solid #0D1F34; text-align: center; font-size: 11px; ${MUTED} line-height: 1.6;">
              <strong style="font-size: 12px;">EMS Engineering Management Systems</strong><br>
              Egypt &middot; Saudi Arabia &middot; Oman<br>
              <span style="display: inline-block; margin-top: 8px; font-size: 10px;">${escapeHtml(footerNote)}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/** The same email as plain text, for the clients that show nothing else. */
function buildText({ title, lead, rowsTitle, rows, contactRows, message, notice, actions = [], footerNote }) {
  const list = (items) => items.map(([label, value]) => `${label}: ${value}`).join('\n')
  return [
    title,
    lead,
    `${rowsTitle}\n${list(rows)}`,
    contactRows && `Contact details\n${list(contactRows)}`,
    message && `Project description\n${message}`,
    notice,
    ...actions.map(({ href, label }) => `${label}: ${href}`),
    `--\nEMS Engineering Management Systems\n${footerNote}`,
  ].filter(Boolean).join('\n\n') + '\n'
}

const TEAM_FOOTER = 'Sent from the consultation page of the EMS website.'
const CUSTOMER_FOOTER = 'You are receiving this because a consultation was requested on www.ems-me.com with this email address. If that was not you, please ignore this email.'
const sender = () => ({ name: 'EMS Website', address: process.env.SMTP_USER })

/** Sends one email in both forms. */
function send({ to, replyTo, subject, attachments, ...content }) {
  return createTransporter().sendMail({ from: sender(), to, replyTo, subject, text: buildText(content), html: buildConsultationHtml(content), attachments })
}

const teamMail = (booking, content) => send({
  to: CONTACT_EMAIL,
  // Replying answers the customer.
  replyTo: { name: booking.name, address: booking.email },
  footerNote: TEAM_FOOTER,
  ...content,
})

/** An email to the customer. It carries what they chose and their own name, and nothing else that was typed. */
const customerMail = (booking, content) => send({
  to: { name: booking.name, address: booking.email },
  // Replying reaches the team, not the mailbox the website sends from.
  replyTo: { name: 'EMS Engineering Management Systems', address: CONTACT_EMAIL },
  footerNote: CUSTOMER_FOOTER,
  ...content,
})

/** Sends an email to the customer and says whether it went: the request stands either way, and the page tells the customer which. */
async function acknowledge(booking, content) {
  try {
    await customerMail(booking, content)
    return true
  } catch (error) {
    console.error('Failed to send the consultation acknowledgement:', error)
    return false
  }
}

const manageActions = (booking) => {
  const link = manageLink(booking)
  return [
    { href: `${link}&change=time`, label: 'Request a different time', primary: true },
    { href: link, label: 'Cancel this request' },
  ]
}

/**
 * A new request: tells the team, then acknowledges it to the customer.
 * Rejects if the team could not be told. Resolves with the request's reference and whether the acknowledgement went.
 */
export async function sendRequestEmails(fields, now) {
  const booking = { ...fields, reference: newReference(now) }
  const { reference, name, company, jobTitle, email, phone, country, message } = booking
  const service = teamService(booking)
  const attachments = [calendarAttachment(booking, now)]

  await teamMail(booking, {
    subject: `[EMS Website] Consultation request ${reference}: ${service}, ${name}`,
    title: 'New Consultation Request',
    preheader: `${name} of ${company} asks for a consultation about ${service}.`,
    lead: `${name} of ${company} has asked for a consultation at the office. The time below is a request: nothing has been booked or promised.`,
    rowsTitle: 'Requested Consultation',
    rows: [['Reference', reference], ...requestRows(booking, false)],
    contactRows: [
      ['Full Name', name],
      ['Company', company],
      ...(jobTitle ? [['Job Title', jobTitle]] : []),
      ['Business Email', email, mailto(email)],
      ['Phone / WhatsApp', phone],
      ['Country', country],
    ],
    message,
    notice: 'Reply to this email to confirm the time or to propose another. The customer has been told that the time awaits your confirmation, and to wait for it before coming to the office. The attached calendar file holds the time as tentative.',
    actions: [{ href: `${mailto(email)}?subject=${encodeURIComponent(`Your EMS consultation request ${reference}`)}`, label: `Reply to ${name}`, primary: true }],
    attachments,
  })

  const acknowledged = await acknowledge(booking, {
    subject: `We received your consultation request ${reference}`,
    title: 'Consultation Request Received',
    preheader: 'Our engineering team will confirm your time, or propose another, by email.',
    lead: `Dear ${name}, thank you for your request. Our engineering team will review it and confirm the time, or propose another, by email.`,
    rowsTitle: 'Your Request',
    rows: [['Reference', reference], ...requestRows(booking, true), ['Status', 'Awaiting confirmation by the EMS team']],
    notice: 'This is not a confirmed appointment yet. Please wait for our team to confirm the time by email before you come to the office. The attached calendar file marks the time as tentative, so that you can hold it.',
    actions: manageActions(booking),
    attachments,
  })
  return { reference, acknowledged }
}

/** A request withdrawn by the customer: tells the team, then confirms it to the customer. */
export async function sendCancellationEmails(booking) {
  const service = teamService(booking)
  await teamMail(booking, {
    subject: `[EMS Website] Consultation request ${booking.reference} cancelled: ${booking.name}`,
    title: 'Consultation Request Cancelled',
    preheader: `${booking.name} has cancelled the request for ${service}.`,
    lead: `${booking.name} has cancelled the consultation request below. If you had already confirmed the time, please release it.`,
    rowsTitle: 'Cancelled Request',
    rows: [['Reference', booking.reference], ['Full Name', booking.name], ['Business Email', booking.email, mailto(booking.email)], ...requestRows(booking, false)],
    notice: 'The customer cancelled from the link in their acknowledgement email.',
  })
  const acknowledged = await acknowledge(booking, {
    subject: `Your consultation request ${booking.reference} has been cancelled`,
    title: 'Consultation Request Cancelled',
    preheader: 'We have told the EMS team that you cancelled your request.',
    lead: `Dear ${booking.name}, your consultation request has been cancelled and our team has been told.`,
    rowsTitle: 'Cancelled Request',
    rows: [['Reference', booking.reference], ...requestRows(booking, true)],
    notice: 'You can ask for a new consultation at any time.',
    actions: [{ href: `${siteUrl()}/book-consultation`, label: 'Book a Consultation', primary: true }],
  })
  return { acknowledged }
}

/** Another time asked for by the customer: tells the team, then acknowledges it to the customer with links for the new time. */
export async function sendRescheduleEmails(previous, start, now) {
  const booking = { ...previous, start }
  const service = teamService(booking)
  const attachments = [calendarAttachment(booking, now)]

  await teamMail(booking, {
    subject: `[EMS Website] Consultation request ${booking.reference}: new time requested, ${booking.name}`,
    title: 'New Time Requested',
    preheader: `${booking.name} asks to move the consultation about ${service}.`,
    lead: `${booking.name} has asked for a different time for the consultation below. The new time is a request: nothing has been booked or promised.`,
    rowsTitle: 'Requested Consultation',
    rows: [['Reference', booking.reference], ['Full Name', booking.name], ['Business Email', booking.email, mailto(booking.email)], ...requestRows(booking, false), ['Earlier request', officeTime(previous)]],
    notice: 'Reply to this email to confirm the new time or to propose another. The attached calendar file replaces the earlier one.',
    actions: [{ href: `${mailto(booking.email)}?subject=${encodeURIComponent(`Your EMS consultation request ${booking.reference}`)}`, label: `Reply to ${booking.name}`, primary: true }],
    attachments,
  })
  const acknowledged = await acknowledge(booking, {
    subject: `We received your new time for consultation request ${booking.reference}`,
    title: 'New Time Requested',
    preheader: 'Our engineering team will confirm your new time, or propose another, by email.',
    lead: `Dear ${booking.name}, we have passed your new time to our engineering team, who will confirm it, or propose another, by email.`,
    rowsTitle: 'Your Request',
    rows: [['Reference', booking.reference], ...requestRows(booking, true), ['Status', 'Awaiting confirmation by the EMS team']],
    notice: 'This is not a confirmed appointment yet. The links in earlier emails about this request still show the earlier time; use the ones below from now on.',
    actions: manageActions(booking),
    attachments,
  })
  return { acknowledged }
}
