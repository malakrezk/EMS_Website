import { expect, test, type Page } from '@playwright/test'

const message = {
  name: 'Ada Lovelace', company: 'Analytical Engines Ltd', email: 'ada@example.com', phone: '+20 100 000 0000', country: 'Egypt',
  service: 'SCADA', message: 'A water plant,\nwith two pump stations.',
}
const description = (page: Page) => page.getByRole('textbox', { name: 'Project Description', exact: true })
const sendButton = (page: Page) => page.getByRole('button', { name: 'Start the Conversation' })

async function fillForm(page: Page, values: Partial<typeof message> = message) {
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  const form = page.getByRole('form', { name: 'Project enquiry form' })
  if (values.name !== undefined) await form.getByLabel('Full Name').fill(values.name)
  if (values.company !== undefined) await form.getByLabel('Company Name').fill(values.company)
  if (values.email !== undefined) await form.getByLabel('Business Email').fill(values.email)
  if (values.phone !== undefined) await form.getByLabel('Phone / WhatsApp').fill(values.phone)
  if (values.country !== undefined) await form.getByLabel('Country').fill(values.country)
  if (values.service !== undefined) await form.getByLabel('Service Required').selectOption(values.service)
  if (values.message !== undefined) await description(page).fill(values.message)
}

test('the enquiry form sends the enquiry once, and says so only once the server has confirmed it', async ({ page }) => {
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
  // Two presses before the page has redrawn, then Enter in a field: one enquiry is sent.
  await sendButton(page).evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
  await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled()
  await page.getByRole('form', { name: 'Project enquiry form' }).evaluate((form: HTMLFormElement) => form.requestSubmit())
  await expect(page.getByText('Enquiry sent')).toHaveCount(0)
  send()
  const sent = page.getByRole('status').filter({ hasText: 'Enquiry sent' })
  await expect(sent).toBeVisible()
  await expect(sent).toBeFocused()
  expect(requests).toBe(1)

  // The form comes back empty for another enquiry.
  await sent.getByRole('button', { name: 'Send another enquiry' }).click()
  await expect(page.getByLabel('Full Name')).toBeFocused()
  await expect(page.getByLabel('Full Name')).toHaveValue('')
  await expect(description(page)).toHaveValue('')
})

for (const [failure, answer] of [
  ['the server fails', { status: 500, json: { error: 'Test failure' } }],
  ['the answer is not from the mail service', { status: 200, contentType: 'text/html', body: '<!doctype html>' }],
] as const) {
  test(`the enquiry form keeps the enquiry and says it was not sent when ${failure}`, async ({ page }) => {
    await page.route('**/api/send-contact', route => route.fulfill(answer))
    await fillForm(page)
    await sendButton(page).click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toContainText('could not be sent')
    await expect(alert.getByRole('link', { name: 'info@ems-me.com' })).toHaveAttribute('href', 'mailto:info@ems-me.com')
    await expect(page.getByText('Enquiry sent')).toHaveCount(0)
    await expect(description(page)).toHaveValue(message.message)
    await expect(page.getByLabel('Company Name')).toHaveValue(message.company)
    await expect(sendButton(page)).toBeEnabled()
  })
}

test('the enquiry form checks what was typed before anything is sent', async ({ page }) => {
  let requests = 0
  await page.route('**/api/send-contact', route => { requests += 1; return route.fulfill({ json: { success: true } }) })
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  const form = page.getByRole('form', { name: 'Project enquiry form' })

  // Sent empty: every field but the company is marked, each with its reason, and the first takes the focus.
  await sendButton(page).click()
  await expect(form.getByRole('alert')).toHaveText('Please check the highlighted fields.')
  await expect(form.locator('[aria-invalid="true"]')).toHaveCount(6)
  await expect(form.getByLabel('Company Name')).not.toHaveAttribute('aria-invalid', 'true')
  await expect(form.getByLabel('Full Name')).toBeFocused()
  for (const label of ['Full Name', 'Business Email', 'Phone / WhatsApp', 'Country', 'Service Required']) {
    await expect(form.getByLabel(label), label).toHaveAccessibleDescription(/\S/)
  }
  await expect(description(page)).toHaveAccessibleDescription(/at least 10 characters/)

  // Each field is cleared as it is put right; an address or a number that cannot be used stays marked.
  await form.getByLabel('Full Name').fill(message.name)
  await expect(form.getByLabel('Full Name')).not.toHaveAttribute('aria-invalid', 'true')
  await form.getByLabel('Business Email').fill('ada@example')
  await expect(form.getByLabel('Business Email')).toHaveAttribute('aria-invalid', 'true')
  await form.getByLabel('Business Email').fill(message.email)
  await form.getByLabel('Phone / WhatsApp').fill('call me')
  await expect(form.getByLabel('Phone / WhatsApp')).toHaveAttribute('aria-invalid', 'true')
  await form.getByLabel('Phone / WhatsApp').fill(message.phone)
  await form.getByLabel('Country').fill(message.country)
  await form.getByLabel('Service Required').selectOption(message.service)
  await description(page).fill('Too short')
  await sendButton(page).click()
  await expect(description(page)).toBeFocused()
  expect(requests).toBe(0)

  // Complete, without a company: it goes, with the company left empty.
  await description(page).fill(message.message)
  await expect(form.locator('[aria-invalid="true"]')).toHaveCount(0)
  const request = page.waitForRequest('**/api/send-contact')
  await sendButton(page).click()
  expect((await request).postDataJSON()).toEqual({ ...message, company: '' })
  await expect(page.getByRole('status').filter({ hasText: 'Enquiry sent' })).toBeVisible()
  expect(requests).toBe(1)
})

test('the Service Required list offers the services EMS asked for, in their order', async ({ page }) => {
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  await expect(page.getByLabel('Service Required').locator('option:not([disabled])')).toHaveText([
    'Building Management Systems (BMS)', 'SCADA', 'Data Center', 'Internet of Things (IoT)', 'Artificial Intelligence (AI)', 'Digital Twin',
    'Robotics & Automation', 'ZETA Platform', 'Industrial Hardware & Product Quotations', 'Other',
  ])
})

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
    for (const [country, city, address, tel, flag] of [
      ['Egypt', 'New Cairo', 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', '+201202542095', '/flags/egypt.svg'],
      ['Saudi Arabia', 'Riyadh', 'Ibn Katheer, King Abdulaziz Dist.', '+966534305367', '/flags/saudi-arabia.svg'],
      ['Oman', 'Muscat', '18 November Street, Authaiba', '+966534305367', '/flags/oman.svg'],
    ]) {
      // The page heads each office with its country, the footer with its city and country; the rest is told the same way.
      const offices = [
        list.getByRole('listitem').filter({ has: page.getByRole('heading', { name: country, exact: true }) }),
        page.locator('.site-footer-offices').getByRole('listitem').filter({ has: page.getByRole('heading', { name: `${city}, ${country}`, exact: true }) }),
      ]
      for (const office of offices) {
        await expect(office.getByText(address, { exact: true })).toBeVisible()
        await expect(office.locator(`a[href="tel:${tel}"]`)).toBeVisible()
        await expect(office.locator('img')).toHaveAttribute('src', flag)
      }
      await expect(offices[0].getByText(city, { exact: true })).toBeVisible()
      // The way there is a search for the written address, in a new tab.
      const directions = offices[0].getByRole('link', { name: /^Get directions/ })
      await expect(directions).toHaveAttribute('target', '_blank')
      expect(new URL(await directions.getAttribute('href') ?? '').searchParams.get('query')).toBe(`${address}, ${city}, ${country}`)
    }
    await expect(page.locator('body')).not.toContainText('Villa 17')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
