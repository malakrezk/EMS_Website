import { expect, test, type Page } from '@playwright/test'
import { industries } from '../src/data/industries'
import { services } from '../src/data/services'

const routes = ['/', '/about', '/services/scada', '/industries/hospitals', '/solutions', '/case-studies', '/case-studies/data-center-operations', '/partners', '/mobile-app', '/contact', '/store', '/cart', '/missing-page']

for (const width of [1440, 768, 390]) {
  test(`pages render without runtime errors or horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator('h1:visible').first()).toBeVisible()
      await expect(page.locator('main')).toHaveCount(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true)
    }
    expect(errors).toEqual([])
  })
}

test('legacy and invalid detail routes retain their redirects', async ({ page }) => {
  for (const [from, to] of [
    ['/case-studies', '/projects'], ['/case-studies/data-center-operations', '/projects'], ['/projects/data-center-operations', '/projects'],
    ['/digital-twin', '/solutions#digital-twin'], ['/services', '/solutions'], ['/services/unknown', '/solutions'], ['/industries/unknown', '/'],
    ['/case-studies/unknown', '/projects'],
  ]) {
    await page.goto(from)
    await expect(page).toHaveURL(new RegExp(to.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'))
  }
})

test('home project buttons lead to the Contact page, the mobile application card to its own page', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#home-case-studies')
  await section.scrollIntoViewIfNeeded()
  const discuss = section.getByRole('link', { name: 'Discuss your project', exact: true })
  // The cards come in as the section nears the screen.
  await expect(discuss.first()).toBeAttached({ timeout: 15000 })
  for (const link of await discuss.all()) await expect(link).toHaveAttribute('href', '/contact')
  await expect(section.getByRole('link', { name: 'Discuss your mobile application' })).toHaveAttribute('href', '/mobile-app')
  // No project detail pages are left to link to, anywhere on the page.
  await expect(page.locator('a[href^="/projects/"]')).toHaveCount(0)
  await discuss.first().click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('service and sector pages carry no technology ecosystem grid', async ({ page }) => {
  for (const route of ['/services/scada', '/services/artificial-intelligence', '/industries/hospitals']) {
    await page.goto(route)
    await expect(page.locator('h1:visible').first()).toBeVisible()
    await expect(page.getByText(/Technology ecosystem/i)).toHaveCount(0)
    await expect(page.getByText(/Platform independent|Open platforms\. Reliable integration/)).toHaveCount(0)
  }
})

test('the SCADA page goes without how it works, industries served, engineering in action, why EMS and more services; other service pages keep them', async ({ page }) => {
  const headings = ['One connected path from field system to operating insight.', 'Built around the realities of your operation', 'Engineering in action', 'Confidence at every stage', 'Continue through the system.']
  for (const [route, count] of [['/services/scada', 0], ['/services/artificial-intelligence', 1]] as const) {
    await page.goto(route)
    await expect(page.locator('h1:visible').first()).toBeVisible()
    for (const name of headings) await expect(page.getByRole('heading', { name }), `${route}: ${name}`).toHaveCount(count)
    await expect(page.getByText('See it in action', { exact: true })).toHaveCount(1)
  }
})

test('mobile navigation opens and closes after choosing a page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
  await page.locator('header').getByRole('link', { name: 'Products', exact: true }).last().click()
  await expect(page).toHaveURL(/\/store$/)
  await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false')
})

test('catalog search, empty state, category filter and pagination', async ({ page }) => {
  await page.goto('/store')
  const search = page.getByRole('searchbox')
  await search.fill('nonexistent-part-number')
  await expect(page.getByText('No products found')).toBeVisible()
  await search.fill('6ES7510-1DJ01-0AB0')
  await expect(page.getByRole('heading', { name: 'CPU 1510', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add to Quote', exact: true })).toHaveCount(1)
  await search.fill('')
  await page.getByRole('button', { name: 'HMI', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'HMI', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'All Products', exact: true }).click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Go to products page 2' })).toHaveAttribute('aria-current', 'page')
})

test('product dialog traps focus, closes on Escape and restores focus', async ({ page }) => {
  await page.goto('/store')
  const trigger = page.getByRole('button', { name: 'View Details' }).first()
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Shift+Tab')
  expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

async function addProduct(page: Page) {
  await page.goto('/store')
  await page.getByRole('button', { name: 'Add to Quote', exact: true }).first().click()
  await page.locator('header').getByRole('link', { name: /Open cart with/ }).click()
  await expect(page.getByRole('heading', { name: 'Request Order', exact: true })).toBeVisible()
}
async function fillCustomer(page: Page) {
  const inputs = page.locator('form input')
  for (const [index, value] of ['Ada', 'Lovelace', 'ada@example.com', '+201000000000', 'Example Engineering'].entries()) {
    await inputs.nth(index).fill(value)
  }
  await page.locator('#order-address').fill('Cairo, Egypt')
}

test('cart persists and failed order submission keeps items; success clears them', async ({ page }) => {
  await addProduct(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'CPU 1510', exact: true })).toBeVisible()
  await page.route('**/api/send-order', route => route.fulfill({ status: 500, json: { error: 'Test failure' } }))
  await fillCustomer(page)
  await page.locator('form button[type="submit"]').click()
  await expect(page.getByRole('alert')).toContainText('could not be sent')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ems-store-cart') || '[]').length)).toBe(1)
  await page.unroute('**/api/send-order')
  await page.route('**/api/send-order', async route => {
    const payload = route.request().postDataJSON()
    expect(payload.customer.firstName).toBe('Ada')
    expect(payload.items[0].partNumber).toBe('6ES7510-1DJ01-0AB0')
    await route.fulfill({ json: { success: true, messageId: 'test-only' } })
  })
  await page.locator('form button[type="submit"]').click()
  await expect(page.getByRole('heading', { name: /Thank You, Ada/ })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ems-store-cart') || '[]').length)).toBe(0)
})

test('malformed persisted cart does not crash the application', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ems-store-cart', '{"quantity":"broken"}'))
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Your Cart is Empty' })).toBeVisible()
})

test('quotation drawer displays server failure instead of false confirmation', async ({ page }) => {
  await page.route('**/api/send-order', route => route.fulfill({ status: 500, json: { error: 'Test failure' } }))
  await page.goto('/store')
  await page.getByRole('button', { name: 'View Details' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Request Quotation', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Review your quote list' })
  await dialog.getByRole('button', { name: 'Continue' }).click()
  for (const [field, value] of [['firstName', 'Ada'], ['lastName', 'Lovelace'], ['email', 'ada@example.com'], ['phone', '+201000000000'], ['address', 'Cairo, Egypt']]) await page.locator(`#modal-${field}`).fill(value)
  await page.getByRole('dialog').locator('button[type="submit"]').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('could not be sent')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ems-store-cart') || '[]').length)).toBe(1)
})

test('all data-backed detail routes resolve', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const paths = [
    ...services.map(item => `/services/${item.id}`),
    ...industries.map(item => `/industries/${item.id}`),
  ]
  for (const route of paths) {
    await page.goto(route, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1:visible')).toBeVisible()
    expect(new URL(page.url()).pathname).toBe(route)
  }
  expect(errors).toEqual([])
})

test('home service cards switch on hover without clicking', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home-service-card.is-active h3')).toContainText('BMS')

  const nextCard = page.locator('.home-service-card').nth(1)
  await nextCard.hover()

  await expect(page.locator('.home-service-card.is-active h3')).toContainText('SCADA', { timeout: 2000 })
})

for (const width of [1920, 768, 390]) {
  test(`home service card stays centered after dragging at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 834 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const stage = page.locator('.home-carousel-stage')
    const card = page.locator('.home-service-card.is-active')
    await stage.scrollIntoViewIfNeeded()
    const expectCentered = async () => {
      await expect.poll(async () => {
        const stageBox = await stage.boundingBox()
        const cardBox = await card.boundingBox()
        if (!stageBox || !cardBox) return Infinity
        return Math.abs(cardBox.x + cardBox.width / 2 - stageBox.x - stageBox.width / 2)
      }).toBeLessThan(2)
    }
    await expectCentered()
    for (const distance of [30, -120]) {
      const box = await card.boundingBox()
      if (!box) throw new Error('Active service card is missing')
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + distance, y, { steps: 15 })
      await page.waitForTimeout(150)
      await page.mouse.up()
      await expect(card.locator('h3')).toHaveText(distance === 30 ? 'BMS' : 'SCADA')
      await expectCentered()
    }
  })
}

test('home carousels and video preview work with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const scada = page.getByRole('group', { name: 'Choose a service' }).getByRole('button', { name: 'SCADA', exact: true })
  await scada.click()
  await expect(scada).toHaveAttribute('aria-pressed', 'true')
  // While the titles crossfade the leaving one is still in the page; the arriving one comes last.
  await expect(page.locator('.home-showcase-text .home-showcase-title:not(.is-sizer)').last()).toHaveText('SCADA')
  await page.locator('[aria-label^="Preview Data Center video"]').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: /Preview Data Center video/ }).click()
  await expect(page.getByRole('dialog', { name: /Data Center video player/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

// The low-poly smart building story (components/InfrastructureStory.tsx) is kept but not rendered; the hero's tower film replaced it.
// Re-enable this test if <InfrastructureStory /> is brought back in Home.tsx.
test.skip('home smart building story follows the scroll and leads on to the services', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  // It is the second block, between the hero and the services showcase.
  await expect(page.locator('#home-story')).toBeAttached()
  const blocks = await page.locator('.home-page-shell > section').evaluateAll(sections => sections.slice(0, 3).map(section => section.id))
  expect(blocks).toEqual(['home-hero', 'home-story', 'home-services'])
  const story = page.locator('#home-story')
  await expect(story.getByRole('heading', { name: 'Inside Intelligent Infrastructure', level: 2 })).toBeVisible()
  await expect(story.getByRole('link', { name: 'View Solutions' }).first()).toHaveAttribute('href', '/solutions')
  // The rail takes the visitor along the pinned scroll to a chapter.
  await story.getByRole('navigation', { name: 'Inside intelligent infrastructure' }).getByRole('button', { name: 'Real-Time Data' }).click()
  await expect(story.getByRole('heading', { name: 'Real-Time Data', level: 3 })).toBeVisible()
})

test('sector switching remains functional', async ({ page }) => {
  await page.goto('/solutions')
  await page.locator('.solutions-sector-rail button').nth(1).click()
  await expect(page.locator('.solutions-sector-rail button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'Explore Compounds', exact: true }).first()).toBeVisible()
})

test('the Solutions sector cards lead to the Contact page, not to a sector page', async ({ page }) => {
  await page.goto('/solutions')
  const cards = page.locator('a.solutions-sector-card')
  await expect(cards).toHaveCount(6)
  expect(await cards.evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(Array(6).fill('/contact'))
  await expect(cards.first().locator('.solutions-sector-cta')).toHaveText('Discuss your project')
  await cards.first().click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(page.getByRole('combobox', { name: 'Service Required' })).toBeVisible()
})

test('cart quantity changes and removal update shared navigation state', async ({ page }) => {
  await addProduct(page)
  await page.getByRole('button', { name: 'Increase CPU 1510' }).click()
  await expect(page.locator('header').getByRole('link', { name: 'Open cart with 2 items' })).toBeVisible()
  await page.getByRole('button', { name: 'Decrease CPU 1510' }).click()
  await expect(page.locator('header').getByRole('link', { name: 'Open cart with 1 items' })).toBeVisible()
  await page.getByRole('button', { name: 'Remove CPU 1510' }).click()
  await expect(page.getByRole('heading', { name: 'Your Cart is Empty' })).toBeVisible()
})
