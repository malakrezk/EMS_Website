import { expect, test } from '@playwright/test'
import nodemailer from 'nodemailer'
import { Readable } from 'node:stream'
import handler, { buildContactHtml } from '../api/send-contact.js'

const message = { name: 'Ada Lovelace', email: 'ada@example.com', phone: '+201000000000', service: 'SCADA', message: 'A water plant,\nwith two pump stations.' }
const settings = ['SMTP_USER', 'SMTP_PASS', 'RECIPIENT_EMAIL']
const original = { createTransport: nodemailer.createTransport, env: settings.map(name => process.env[name]) }
let sent

test.beforeEach(() => {
  sent = []
  Object.assign(process.env, { SMTP_USER: 'sender@example.com', SMTP_PASS: 'not-a-real-password' })
  delete process.env.RECIPIENT_EMAIL
  // Stands in for the mail server: no email leaves this test.
  nodemailer.createTransport = () => ({ sendMail: async mail => { sent.push(mail); return { messageId: 'test' } } })
})
test.afterEach(() => {
  nodemailer.createTransport = original.createTransport
  settings.forEach((name, index) => { if (original.env[index] === undefined) delete process.env[name]; else process.env[name] = original.env[index] })
})

/** Calls the endpoint with a raw request, as the local server does, or with one already parsed, as Vercel does. */
async function call(body, { method = 'POST', parsed = false } = {}) {
  const req = parsed ? { method, body } : Object.assign(Readable.from(body === undefined ? [] : [typeof body === 'string' ? body : JSON.stringify(body)]), { method })
  const res = { setHeader() {}, end(text) { this.text = text } }
  await handler(req, res)
  return { status: res.statusCode, body: JSON.parse(res.text) }
}

for (const parsed of [false, true]) {
  test(`a contact message goes to info@ems-me.com and replies go to the visitor (${parsed ? 'parsed' : 'raw'} request)`, async () => {
    expect(await call(message, { parsed })).toEqual({ status: 200, body: { success: true } })
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({
      from: { address: 'sender@example.com' }, to: 'info@ems-me.com',
      replyTo: { name: 'Ada Lovelace', address: 'ada@example.com' }, subject: '[EMS Website] SCADA: Ada Lovelace',
    })
    for (const value of Object.values(message)) expect(sent[0].text).toContain(value)
    for (const value of ['Ada Lovelace', 'mailto:ada@example.com', 'tel:+201000000000', 'SCADA', 'A water plant,<br>with two pump stations.']) expect(sent[0].html).toContain(value)
  })
}

test('the company and the country are told in the email when the visitor gave them, and left out when not', async ({ page }) => {
  const enquiry = { ...message, company: 'Analytical  Engines Ltd', country: ' Egypt ', service: 'Building Management Systems (BMS)' }
  expect(await call(enquiry)).toEqual({ status: 200, body: { success: true } })
  expect(sent[0].subject).toBe('[EMS Website] Building Management Systems (BMS): Ada Lovelace')
  expect(sent[0].text).toContain('Company: Analytical Engines Ltd')
  expect(sent[0].text).toContain('Country: Egypt')
  await page.setContent(sent[0].html)
  for (const [label, value] of [['Company', 'Analytical Engines Ltd'], ['Country', 'Egypt'], ['Service Required', 'Building Management Systems (BMS)']]) {
    await expect(page.locator('tr').filter({ has: page.getByText(label, { exact: true }) }).last()).toContainText(value)
  }

  // Without them (a visitor with no company, or a copy of the page from before they were asked for) the email has no empty rows.
  for (const body of [message, { ...message, company: '', country: '  ' }]) {
    expect((await call(body)).status).toBe(200)
    const mail = sent.at(-1)
    expect(mail.text).not.toMatch(/Company|Country/)
    await page.setContent(mail.html)
    await expect(page.getByText('Company', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Country', { exact: true })).toHaveCount(0)
  }
})

test('what a visitor types is shown in the designed email as text, never run as HTML', async ({ page }) => {
  const markup = '<img src=x alt="a"><a href="https://example.com">Click</a> & \'more\''
  await page.setContent(buildContactHtml({ name: markup, company: markup, email: 'a?bcc=b&"c@example.com', phone: markup, country: markup, service: markup, message: markup }))
  await expect(page.locator('img, a[href*="https:"], a[href^="tel:"]')).toHaveCount(0)
  await expect(page.getByText(markup)).toHaveCount(8) // Inbox preview line, name, company, phone, country, service, message and reply button.
  // The address stays one recipient: nothing in it can add a bcc.
  expect(await page.locator('a').first().getAttribute('href')).toBe('mailto:a%3Fbcc%3Db%26%22c@example.com')
})

test('the designed email fits a phone, with its time in Cairo', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const long = 'x'.repeat(100)
  await page.setContent(buildContactHtml({ name: long, email: `${long}@${long}.com`, phone: '0100', service: long, message: `https://example.com/${long}` }, new Date('2026-12-29T22:30:00Z')))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await expect(page.getByText('Dec 30, 2026')).toBeVisible()
  await expect(page.getByText(/12:30\sAM/)).toBeVisible()
})

test('incomplete, oversized or malformed contact messages are refused and not sent', async () => {
  const refused = [undefined, 'not json', {}, { ...message, name: ' ' }, { ...message, phone: 5 }, { ...message, message: 'x'.repeat(5001) },
    { ...message, company: 5 }, { ...message, company: 'x'.repeat(121) }, { ...message, country: ['Egypt'] }, { ...message, country: 'x'.repeat(81) },
    { ...message, email: 'ada' }, { ...message, email: 'ada@example.com, other@example.com' }]
  for (const body of refused) expect((await call(body)).status).toBe(400)
  expect((await call(undefined, { method: 'GET' })).status).toBe(405)
  expect(sent).toHaveLength(0)
})

test('a line break in a name cannot add lines to the email headers', async () => {
  await call({ ...message, name: 'Ada\r\nBcc: other@example.com' })
  expect(sent[0].subject).toBe('[EMS Website] SCADA: Ada Bcc: other@example.com')
})

test('a mail server failure, or missing settings, is reported as a failure without its details', async () => {
  const error = console.error
  console.error = () => {}
  try {
    nodemailer.createTransport = () => ({ sendMail: async () => { throw new Error('535 secret detail') } })
    expect(await call(message)).toEqual({ status: 500, body: { error: 'Failed to send email.' } })
    delete process.env.SMTP_PASS
    expect((await call(message)).status).toBe(500)
  } finally { console.error = error }
})
