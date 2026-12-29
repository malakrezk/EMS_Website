import { expect, test, type Page } from '@playwright/test'

const message = { name: 'Ada Lovelace', email: 'ada@example.com', phone: '+201000000000', service: 'SCADA', message: 'A water plant,\nwith two pump stations.' }

async function fillForm(page: Page) {
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('Full Name').fill(message.name)
  await page.getByLabel('Email Address').fill(message.email)
  await page.getByLabel('Phone / WhatsApp').fill(message.phone)
  await page.getByLabel('Service Needed').selectOption(message.service)
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill(message.message)
}

test('the contact form sends the message, and says so only once it has gone', async ({ page }) => {
  let send = () => {}
  const held = new Promise<void>(resolve => { send = resolve })
  let requests = 0
  await page.route('**/api/send-contact', async route => {
    requests += 1
    expect(route.request().method()).toBe('POST')
    expect(route.request().postDataJSON()).toEqual(message)
    await held
    await route.fulfill({ json: { success: true } })
  })
  await fillForm(page)
  await page.getByRole('button', { name: 'Send Message' }).click()
  await expect(page.getByRole('button', { name: 'Sending...' })).toBeDisabled()
  await expect(page.getByText('Message sent')).toHaveCount(0)
  send()
  await expect(page.getByRole('status').filter({ hasText: 'Message sent' })).toBeVisible()
  expect(requests).toBe(1)
})

for (const [failure, answer] of [
  ['the server fails', { status: 500, json: { error: 'Test failure' } }],
  ['the answer is not from the mail service', { status: 200, contentType: 'text/html', body: '<!doctype html>' }],
] as const) {
  test(`the contact form keeps the message and says it was not sent when ${failure}`, async ({ page }) => {
    await page.route('**/api/send-contact', route => route.fulfill(answer))
    await fillForm(page)
    await page.getByRole('button', { name: 'Send Message' }).click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toContainText('could not be sent')
    await expect(alert.getByRole('link', { name: 'info@ems-me.com' })).toHaveAttribute('href', 'mailto:info@ems-me.com')
    await expect(page.getByText('Message sent')).toHaveCount(0)
    await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveValue(message.message)
    await expect(page.getByRole('button', { name: 'Send Message' })).toBeEnabled()
  })
}

test('every email address on the Contact page is the one its form sends to', async ({ page }) => {
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('main').getByRole('link', { name: 'info@ems-me.com' })).toHaveCount(2)
  for (const link of await page.locator('a[href^="mailto:"]').all()) await expect(link).toHaveAttribute('href', 'mailto:info@ems-me.com')
  await expect(page.locator('body')).not.toContainText('@gmail.com')
})

for (const width of [1440, 768, 390]) {
  test(`the Contact page lists the same three offices as the footer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/contact', { waitUntil: 'domcontentloaded' })
    const list = page.getByRole('main').getByRole('list', { name: 'Our offices' })
    await list.scrollIntoViewIfNeeded()
    await expect(list.getByRole('listitem')).toHaveCount(3)
    for (const [place, address, tel, flag] of [
      ['New Cairo, Egypt', 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', '+201202542095', '/flags/egypt.svg'],
      ['Riyadh, Saudi Arabia', 'Ibn Katheer, King Abdulaziz Dist.', '+966534305367', '/flags/saudi-arabia.svg'],
      ['Muscat, Oman', '18 November Street, Authaiba', '+966534305367', '/flags/oman.svg'],
    ]) {
      // The footer lists its offices in the same way, so one check serves both.
      for (const area of [list, page.locator('.site-footer-offices')]) {
        const office = area.getByRole('listitem').filter({ has: page.getByRole('heading', { name: place, exact: true }) })
        await expect(office.getByText(address, { exact: true })).toBeVisible()
        await expect(office.locator(`a[href="tel:${tel}"]`)).toBeVisible()
        await expect(office.locator('img')).toHaveAttribute('src', flag)
      }
      await expect(page.locator('aside').getByText(place, { exact: true })).toBeVisible()
    }
    await expect(page.locator('body')).not.toContainText('Villa 17')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
