import { expect, test } from '@playwright/test'
import nodemailer from 'nodemailer'
import { createCipheriv, createHash, randomBytes } from 'node:crypto'
import { Readable } from 'node:stream'
import manage from '../api/manage-consultation.js'
import request from '../api/send-consultation.js'
import { buildCalendarFile, openBooking, sealBooking } from '../api/_lib/consultationMail.js'
import { consultationOffices, consultationSchedule, durationLabel, isRequestable, monthSlots, officeDaySlots, requestWindow } from '../api/_lib/consultationRules.js'

// The endpoints read the present from the clock, so the times asked for here are reckoned from today: the first
// working day at least a week ahead, at 10:00 in Cairo, when the office opens.
const DAY = 86_400_000
const HOUR = 3_600_000
const now = Date.now()
function workingDay(from) {
  for (let day = from; ; day += DAY) {
    const date = new Date(day)
    const slots = officeDaySlots('egypt', date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
    if (slots.length) return slots
  }
}
const slots = workingDay(now + 7 * DAY)
const start = slots[0]
const iso = (ms) => new Date(ms).toISOString()
const stamp = (ms) => iso(ms).replace(/[-:]|\.\d{3}/g, '')
/** A calendar file with its long lines joined again. */
const unfolded = (file) => file.replace(/\r\n /g, '')
const PLACE = 'EMS office, Bayram El-Tunsi St., El Nargis 2, Fifth Settlement, New Cairo, Egypt'

const booking = {
  name: 'Ada Lovelace', company: 'Analytical Engines Ltd', jobTitle: 'Chief Engineer', email: 'ada@example.com', phone: '+20 100 000 0000', country: 'Egypt',
  message: 'A water plant,\nwith two pump stations.', serviceId: 'scada', officeId: 'egypt', start: iso(start), duration: 30, website: '',
}
const settings = ['SMTP_USER', 'SMTP_PASS', 'CONSULTATION_SECRET', 'SITE_URL']
const original = { createTransport: nodemailer.createTransport, env: settings.map(name => process.env[name]) }
let sent
/** Which emails the stand-in mail server refuses, by their place in the order they are sent. */
let refuse

test.beforeEach(() => {
  sent = []
  refuse = []
  Object.assign(process.env, { SMTP_USER: 'sender@example.com', SMTP_PASS: 'not-a-real-password' })
  delete process.env.CONSULTATION_SECRET
  delete process.env.SITE_URL
  // Stands in for the mail server: no email leaves this test.
  let count = 0
  nodemailer.createTransport = () => ({
    sendMail: async mail => {
      count += 1
      if (refuse.includes(count)) throw new Error('refused by the stand-in mail server')
      sent.push(mail)
      return { messageId: 'test' }
    },
  })
})
test.afterEach(() => {
  nodemailer.createTransport = original.createTransport
  settings.forEach((name, index) => { if (original.env[index] === undefined) delete process.env[name]; else process.env[name] = original.env[index] })
})

/** Calls an endpoint with a raw request, as the local server does, or with one already parsed, as Vercel does. */
async function call(handler, body, { method = 'POST', parsed = false } = {}) {
  const req = parsed ? { method, body } : Object.assign(Readable.from(body === undefined ? [] : [typeof body === 'string' ? body : JSON.stringify(body)]), { method })
  const res = { setHeader() {}, end(text) { this.text = text } }
  await handler(req, res)
  return { status: res.statusCode, body: JSON.parse(res.text) }
}
const tokenIn = (mail) => mail.text.match(/token=([\w-]+)/)[1]

test.describe('the rules a time is offered by', () => {
  test('consultations are held at the one office, Sunday to Thursday from 10:00 to 17:00 on its own clock, whatever the season', () => {
    expect(consultationOffices.map(({ id, timeZone }) => [id, timeZone])).toEqual([['egypt', 'Africa/Cairo']])
    expect(consultationSchedule).toMatchObject({ durations: [30, 60], workingDays: [0, 1, 2, 3, 4], opens: 10 * 60, closes: 17 * 60 })
    expect(consultationSchedule.durations).toContain(consultationSchedule.defaultDuration)
    expect(consultationSchedule.durations.map(durationLabel)).toEqual(['30 minutes', '1 hour'])
    // 10 January 2027 is a Sunday, in Cairo's winter (UTC+2); 4 July 2027 is a Sunday in its summer (UTC+3).
    expect(officeDaySlots('egypt', 2027, 1, 10).map(iso).slice(0, 2)).toEqual(['2027-01-10T08:00:00.000Z', '2027-01-10T08:30:00.000Z'])
    expect(iso(officeDaySlots('egypt', 2027, 7, 4)[0])).toBe('2027-07-04T07:00:00.000Z')
    // In half hours: the last half-hour consultation starts at 16:30, and the last one of an hour at 16:00.
    expect(officeDaySlots('egypt', 2027, 1, 10)).toHaveLength(14)
    expect(iso(officeDaySlots('egypt', 2027, 1, 10).at(-1))).toBe('2027-01-10T14:30:00.000Z')
    expect(officeDaySlots('egypt', 2027, 1, 10, 60)).toHaveLength(13)
    expect(iso(officeDaySlots('egypt', 2027, 1, 10, 60).at(-1))).toBe('2027-01-10T14:00:00.000Z')
    // Friday and Saturday.
    expect(officeDaySlots('egypt', 2027, 1, 8)).toEqual([])
    expect(officeDaySlots('egypt', 2027, 1, 9)).toEqual([])
    // No other office holds consultations.
    for (const other of ['saudi-arabia', 'oman', 'kuwait']) expect(officeDaySlots(other, 2027, 1, 10)).toEqual([])
  })

  test('a time is refused when it is past, too near, too far off, off the half hour, outside the working week or too long for the day', () => {
    const at = Date.parse('2027-01-05T08:00:00Z')
    const ok = (time, office = 'egypt', duration = 30) => isRequestable(office, Date.parse(time), duration, at)
    expect(ok('2027-01-10T08:00:00Z')).toBe(true) // 10:00, as the office opens
    expect(ok('2027-01-10T14:30:00Z')).toBe(true) // 16:30, half an hour before it closes
    expect(ok('2027-01-10T15:00:00Z')).toBe(false) // would end after 17:00
    expect(ok('2027-01-10T07:30:00Z')).toBe(false) // 9:30, before it opens
    expect(ok('2027-01-10T08:10:00Z')).toBe(false)
    expect(ok('2027-01-08T09:00:00Z')).toBe(false) // a Friday
    expect(ok('2027-01-04T09:00:00Z')).toBe(false) // yesterday
    expect(ok('2027-01-05T12:00:00Z')).toBe(false) // inside the notice
    expect(ok('2027-01-06T08:00:00Z')).toBe(true) // exactly the notice
    expect(ok('2027-06-06T08:00:00Z')).toBe(false) // beyond the furthest day
    // An hour must end by 17:00 as well.
    expect(ok('2027-01-10T14:00:00Z', 'egypt', 60)).toBe(true)
    expect(ok('2027-01-10T14:30:00Z', 'egypt', 60)).toBe(false)
    expect(ok('2027-01-10T08:00:00Z', 'oman')).toBe(false)
    expect(ok('2027-01-10T08:00:00Z', 'egypt', 45)).toBe(false)
    expect(isRequestable('egypt', Date.parse('2027-01-10T08:00:00Z') + 1, 30, at)).toBe(false)
  })

  test('a month of the calendar holds the office\'s working days, each with the times left on it', () => {
    const at = Date.parse('2027-01-05T08:00:00Z')
    const january = monthSlots('egypt', 2027, 1, 30, at)
    // Nothing before the notice has run out, and nothing on a Friday or a Saturday.
    expect([...january.keys()].slice(0, 4)).toEqual(['2027-01-06', '2027-01-07', '2027-01-10', '2027-01-11'])
    expect(iso(january.get('2027-01-06')[0])).toBe('2027-01-06T08:00:00.000Z')
    expect(january.get('2027-01-10')).toHaveLength(14)
    expect(monthSlots('egypt', 2027, 1, 60, at).get('2027-01-10')).toHaveLength(13)
    // Asked at 13:00 in Cairo, tomorrow offers only what is a day away.
    expect(monthSlots('egypt', 2027, 1, 30, at + 3 * HOUR).get('2027-01-06').map(iso)[0]).toBe('2027-01-06T11:00:00.000Z')
    // Every time a month offers is one the server accepts.
    for (const duration of consultationSchedule.durations) {
      for (const month of [1, 2, 3, 4]) {
        for (const times of monthSlots('egypt', 2027, month, duration, at).values()) for (const time of times) expect(isRequestable('egypt', time, duration, at)).toBe(true)
      }
    }
    // The furthest month ends at the furthest day.
    const { until } = requestWindow(at)
    const last = new Date(until)
    const final = [...monthSlots('egypt', last.getUTCFullYear(), last.getUTCMonth() + 1, 30, at).values()].flat()
    expect(Math.max(...final)).toBeLessThanOrEqual(until)
    expect(monthSlots('oman', 2027, 1, 30, at).size).toBe(0)
  })
})

test.describe('a request', () => {
  for (const parsed of [false, true]) {
    test(`reaches the team and is acknowledged to the customer as awaiting confirmation (${parsed ? 'parsed' : 'raw'} request)`, async () => {
      const answer = await call(request, booking, { parsed })
      expect(answer.status).toBe(200)
      expect(answer.body).toMatchObject({ success: true, acknowledged: true })
      expect(answer.body.reference).toMatch(/^EMS-C-\d{6}-[A-Z2-9]{4}$/)
      const { reference } = answer.body
      expect(sent).toHaveLength(2)
      const [team, customer] = sent

      expect(team).toMatchObject({
        from: { address: 'sender@example.com' }, to: 'info@ems-me.com', replyTo: { name: 'Ada Lovelace', address: 'ada@example.com' },
        subject: `[EMS Website] Consultation request ${reference}: SCADA, Ada Lovelace`,
      })
      for (const value of ['Ada Lovelace', 'Analytical Engines Ltd', 'Chief Engineer', 'ada@example.com', '+20 100 000 0000', 'A water plant,\nwith two pump stations.', 'Service: SCADA', `Where: ${PLACE}`, '10:00 AM to 10:30 AM (GMT+', ', Cairo time', 'Length: 30 minutes']) {
        expect(team.text).toContain(value)
      }
      expect(team.html).toContain('A water plant,<br>with two pump stations.')

      expect(customer).toMatchObject({
        to: { name: 'Ada Lovelace', address: 'ada@example.com' }, replyTo: { address: 'info@ems-me.com' },
        subject: `We received your consultation request ${reference}`,
      })
      for (const value of ['Service: SCADA', `Where: ${PLACE}`, '10:00 AM to 10:30 AM (GMT+', 'Length: 30 minutes', 'Status: Awaiting confirmation by the EMS team', 'This is not a confirmed appointment yet.', 'before you come to the office', 'https://www.ems-me.com/book-consultation/manage?token=']) {
        expect(customer.text).toContain(value)
      }
      // The customer's copy carries what they chose and their name, and nothing else that was typed.
      for (const typed of ['Analytical Engines', 'Chief Engineer', 'water plant', '+20 100']) expect(customer.text + customer.html).not.toContain(typed)
      // Neither email calls the time booked or gives a meeting link.
      for (const mail of sent) expect(mail.text + mail.html).not.toMatch(/your (consultation|appointment|meeting) (is|has been) (booked|confirmed)|meet\.google|teams\.microsoft|zoom\.us/i)

      // Both carry the time as a tentative calendar entry, at the office.
      for (const mail of sent) {
        expect(mail.attachments).toHaveLength(1)
        const file = unfolded(mail.attachments[0].content)
        expect(file).toContain('STATUS:TENTATIVE')
        expect(file).toContain(`DTSTART:${stamp(start)}`)
        expect(file).toContain(`DTEND:${stamp(start + HOUR / 2)}`)
        expect(file).toContain(`UID:${reference}@ems-me.com`)
        expect(file).toContain('awaiting confirmation')
        expect(file).toContain('LOCATION:EMS office\\, Bayram El-Tunsi St.\\, El Nargis 2\\, Fifth Settlement\\, New Cairo\\, Egypt')
      }
    })
  }

  test('can be for an hour, which must end by the time the office closes', async () => {
    expect((await call(request, { ...booking, duration: 60 })).status).toBe(200)
    for (const mail of sent) {
      expect(mail.text).toContain('10:00 AM to 11:00 AM (GMT+')
      expect(mail.text).toContain('Length: 1 hour')
      expect(mail.attachments[0].content).toContain(`DTEND:${stamp(start + HOUR)}`)
    }
    sent.length = 0
    // 16:30 is the last half hour, and half an hour too late for an hour.
    expect(await call(request, { ...booking, start: iso(slots.at(-1)), duration: 60 })).toMatchObject({ status: 409, body: { code: 'time' } })
    expect(sent).toHaveLength(0)
    expect((await call(request, { ...booking, start: iso(slots.at(-1)) })).status).toBe(200)
  })

  test('can name its service in the customer\'s own words, which only the team reads', async () => {
    const answer = await call(request, { ...booking, serviceId: 'other', otherService: '  Fire   alarm system ' })
    expect(answer.status).toBe(200)
    const [team, customer] = sent
    expect(team.subject).toBe(`[EMS Website] Consultation request ${answer.body.reference}: Fire alarm system, Ada Lovelace`)
    expect(team.text).toContain('Service: Other service: Fire alarm system')
    expect(customer.text).toContain('Service: Other service\n')
    expect(customer.text + customer.html + customer.attachments[0].content + team.attachments[0].content).not.toContain('Fire alarm')
    // The link keeps the words, sealed, so that the team reads them again when the request is changed.
    const token = tokenIn(customer)
    expect(openBooking(token)).toMatchObject({ serviceId: 'other', otherService: 'Fire alarm system' })
    expect(Buffer.from(token, 'base64url').toString('latin1')).not.toContain('Fire alarm')
    sent.length = 0
    expect((await call(manage, { action: 'cancel', token })).status).toBe(200)
    expect(sent[0].text).toContain('Service: Other service: Fire alarm system')
    expect(sent[1].text + sent[1].html).not.toContain('Fire alarm')

    // The words are asked for with that service, and taken with no other.
    sent.length = 0
    for (const otherService of [undefined, '', ' ', 'x', 'x'.repeat(81), 7]) {
      expect(await call(request, { ...booking, serviceId: 'other', otherService }), String(otherService)).toMatchObject({ status: 400, body: { code: 'details' } })
    }
    expect(sent).toHaveLength(0)
    expect((await call(request, { ...booking, otherService: 'Fire alarm system' })).status).toBe(200)
    expect(sent[0].text).toContain('Service: SCADA\n')
    expect(sent[0].text + sent[0].html).not.toContain('Fire alarm')
  })

  test('needs no project description', async () => {
    for (const message of ['', '   ', undefined]) expect((await call(request, { ...booking, message })).status, String(message)).toBe(200)
    for (const mail of sent) expect(mail.text + mail.html).not.toMatch(/project description/i)
  })

  test('is refused when a detail is missing or malformed, and nothing is sent', async () => {
    const broken = [
      { ...booking, name: '' }, { ...booking, name: 'Visit https://example.com' }, { ...booking, name: 'Ada <b>' }, { ...booking, company: ' ' },
      { ...booking, email: 'ada@example' }, { ...booking, email: 'ada@example.com, eve@example.com' }, { ...booking, phone: 'call me' },
      { ...booking, country: '' }, { ...booking, message: 'x'.repeat(2001) }, { ...booking, message: 7 }, { ...booking, serviceId: 'plumbing' },
      { ...booking, officeId: 'kuwait' }, { ...booking, officeId: 'saudi-arabia' }, { ...booking, officeId: 'oman' }, { ...booking, duration: 45 }, { ...booking, duration: '30' },
      { ...booking, start: 'tomorrow' }, { ...booking, start: undefined }, { ...booking, jobTitle: 7 }, { ...booking, website: 'https://example.com' }, 'not json', undefined,
    ]
    for (const body of broken) {
      const answer = await call(request, body)
      expect(answer, JSON.stringify(body)).toMatchObject({ status: 400, body: { code: 'details' } })
    }
    expect(sent).toHaveLength(0)
    expect(await call(request, booking, { method: 'GET' })).toMatchObject({ status: 405 })
  })

  test('is refused when its time is not one that can be asked for', async () => {
    const date = new Date(start)
    // Yesterday, in an hour, off the half hour, half an hour before the office opens, in the small hours, and too far off.
    for (const time of [now - DAY, now + HOUR, start + 600_000, start - HOUR / 2, Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 1), now + 200 * DAY]) {
      expect(await call(request, { ...booking, start: iso(time) })).toMatchObject({ status: 409, body: { code: 'time' } })
    }
    expect(sent).toHaveLength(0)
  })

  test('prints a name in the customer\'s email so that it cannot read as a web address', async () => {
    expect((await call(request, { ...booking, name: 'Eng.Ahmed www.example.com' })).status).toBe(200)
    expect(sent[1].text).toContain('Dear Eng. Ahmed www. example. com,')
    expect(sent[1].text + sent[1].html).not.toContain('www.example.com')
  })

  test('is not reported as sent when the team could not be told', async () => {
    refuse = [1]
    expect(await call(request, booking)).toMatchObject({ status: 500, body: { code: 'failed' } })
    expect(sent).toHaveLength(0)
  })

  test('stands, and says so, when only the acknowledgement could not be sent', async () => {
    refuse = [2]
    const answer = await call(request, booking)
    expect(answer).toMatchObject({ status: 200, body: { success: true, acknowledged: false } })
    expect(sent.map(mail => mail.to)).toEqual(['info@ems-me.com'])
  })

  test('escapes what was typed before it goes into the team\'s email', async ({ page }) => {
    await call(request, { ...booking, company: '<img src=x onerror=alert(1)>', message: 'Pumps <script>alert(1)</script> and valves', serviceId: 'other', otherService: '<b>Fire</b> alarms' })
    expect(sent[0].html).not.toContain('<script>')
    expect(sent[0].html).not.toContain('<img src=x')
    expect(sent[0].html).not.toContain('<b>Fire')
    await page.setContent(sent[0].html)
    await expect(page.getByText('Pumps <script>alert(1)</script> and valves')).toBeVisible()
    await expect(page.getByText('Other service: <b>Fire</b> alarms')).toBeVisible()
  })
})

test.describe('the links in the acknowledgement', () => {
  test('are sealed: readable only by the server, and refused once altered', () => {
    const held = { reference: 'EMS-C-270105-K7QM', name: 'Ada Lovelace', email: 'ada@example.com', serviceId: 'scada', otherService: '', officeId: 'egypt', start, duration: 30 }
    const token = sealBooking(held)
    expect(token).toMatch(/^[\w-]+$/)
    expect(Buffer.from(token, 'base64url').toString('latin1')).not.toContain('ada@example.com')
    expect(openBooking(token)).toEqual(held)
    const flipped = token.slice(0, 40) + (token[40] === 'A' ? 'B' : 'A') + token.slice(41)
    expect(openBooking(flipped)).toBeNull()
    for (const wrong of ['', 'a'.repeat(60), token.slice(0, -4), 12, null]) expect(openBooking(wrong)).toBeNull()

    // A link written the way links were before consultations were held at the one office, sealed with the right key, is not read.
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', createHash('sha256').update('ems-consultation-link:not-a-real-password').digest(), iv)
    const sealed = Buffer.concat([cipher.update(JSON.stringify(['EMS-C-270105-K7QM', 'Ada Lovelace', 'ada@example.com', 'scada', 'egypt', start, 30, 'Europe/London']), 'utf8'), cipher.final()])
    expect(openBooking(Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url'))).toBeNull()

    // A link sealed with another key is not ours.
    process.env.CONSULTATION_SECRET = 'another-key'
    expect(openBooking(token)).toBeNull()
    expect(openBooking(sealBooking(held))).toEqual(held)
  })

  test('show the request they were made for', async () => {
    const { body: { reference } } = await call(request, booking)
    const token = tokenIn(sent[1])
    expect(await call(manage, { action: 'view', token })).toEqual({
      status: 200,
      body: { success: true, booking: { reference, serviceId: 'scada', officeId: 'egypt', start: iso(start), duration: 30, past: false } },
    })
    expect(await call(manage, { action: 'view', token: token.slice(0, -3) + 'abc' })).toMatchObject({ status: 400, body: { code: 'link' } })
    expect(await call(manage, { action: 'view' })).toMatchObject({ status: 400, body: { code: 'link' } })
    expect(await call(manage, { action: 'delete', token })).toMatchObject({ status: 400, body: { code: 'details' } })
    expect(await call(manage, { action: 'view', token }, { method: 'GET' })).toMatchObject({ status: 405 })
  })

  test('cancel the request: the team is told, and the customer too', async () => {
    const { body: { reference } } = await call(request, booking)
    const token = tokenIn(sent[1])
    sent.length = 0
    expect(await call(manage, { action: 'cancel', token }, { parsed: true })).toEqual({ status: 200, body: { success: true, acknowledged: true } })
    expect(sent).toHaveLength(2)
    expect(sent[0]).toMatchObject({ to: 'info@ems-me.com', replyTo: { address: 'ada@example.com' }, subject: `[EMS Website] Consultation request ${reference} cancelled: Ada Lovelace` })
    expect(sent[1]).toMatchObject({ to: { address: 'ada@example.com' }, subject: `Your consultation request ${reference} has been cancelled` })
    for (const mail of sent) expect(mail.attachments).toBeUndefined()
  })

  test('ask for another time: checked like the first, passed to the team, and acknowledged with links for the new time', async () => {
    const { body: { reference } } = await call(request, booking)
    const token = tokenIn(sent[1])
    sent.length = 0
    const next = slots[9]
    // The same time again, a time off the half hour, a malformed one.
    for (const [wrong, code, status] of [[iso(start), 'time', 409], [iso(start + 600_000), 'time', 409], ['soon', 'details', 400], [undefined, 'details', 400]]) {
      expect(await call(manage, { action: 'reschedule', token, start: wrong })).toMatchObject({ status, body: { code } })
    }
    expect(sent).toHaveLength(0)

    expect(await call(manage, { action: 'reschedule', token, start: iso(next) })).toEqual({ status: 200, body: { success: true, acknowledged: true, start: iso(next) } })
    expect(sent).toHaveLength(2)
    expect(sent[0]).toMatchObject({ to: 'info@ems-me.com', subject: `[EMS Website] Consultation request ${reference}: new time requested, Ada Lovelace` })
    expect(sent[0].text).toMatch(/Time: .*2:30 PM to 3:00 PM \(GMT\+\d\), Cairo time/)
    expect(sent[0].text).toMatch(/Earlier request: .*10:00 AM to 10:30 AM \(GMT\+\d\), Cairo time/)
    expect(sent[1].text).toContain('This is not a confirmed appointment yet.')
    expect(sent[1].attachments[0].content).toContain(`DTSTART:${stamp(next)}`)
    // The new links hold the new time, under the same reference.
    expect(openBooking(tokenIn(sent[1]))).toMatchObject({ reference, start: next })
  })

  test('do nothing once the requested time has passed', async () => {
    const token = sealBooking({ reference: 'EMS-C-250105-K7QM', name: 'Ada Lovelace', email: 'ada@example.com', serviceId: 'scada', officeId: 'egypt', start: now - DAY, duration: 30 })
    expect(await call(manage, { action: 'view', token })).toMatchObject({ status: 200, body: { booking: { past: true } } })
    for (const action of ['cancel', 'reschedule']) expect(await call(manage, { action, token, start: iso(slots[5]) })).toMatchObject({ status: 409, body: { code: 'past' } })
    expect(sent).toHaveLength(0)
  })

  test('point at the website\'s own address, never at one the request names', async () => {
    process.env.SITE_URL = 'https://preview.example.test/'
    const req = { method: 'POST', body: booking, headers: { host: 'evil.example', 'x-forwarded-host': 'evil.example' } }
    const res = { setHeader() {}, end(text) { this.text = text } }
    await request(req, res)
    expect(sent[1].text).toContain('https://preview.example.test/book-consultation/manage?token=')
    expect(sent[1].text + sent[1].html).not.toContain('evil.example')
  })
})

test('the calendar file is a tentative entry at the office, with no link', () => {
  const file = buildCalendarFile({ reference: 'EMS-C-270105-K7QM', serviceId: 'bms', officeId: 'egypt', start: Date.parse('2027-01-10T08:00:00Z'), duration: 60 }, Date.parse('2027-01-05T08:00:00Z'))
  expect(file.split('\r\n').every(line => line.length <= 75)).toBe(true)
  for (const line of ['BEGIN:VCALENDAR', 'METHOD:PUBLISH', 'UID:EMS-C-270105-K7QM@ems-me.com', 'DTSTART:20270110T080000Z', 'DTEND:20270110T090000Z', 'STATUS:TENTATIVE', 'LOCATION:EMS office\\, Bayram El-Tunsi St.\\, El Nargis 2\\, Fifth Settlement\\, New Cairo\\, Egypt', 'END:VCALENDAR']) {
    expect(unfolded(file)).toContain(`${line}\r\n`)
  }
  expect(file).not.toMatch(/https?:/)
})
