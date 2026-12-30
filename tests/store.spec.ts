import { expect, test, type Page } from '@playwright/test'
import { products } from '../src/data/products'

const storedCart = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ems-store-cart') || '[]') as { partNumber: string; quantity: number }[])
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)

for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [375, 667]]) {
  test(`the Products hero is short enough for the catalogue to start on the first screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/store')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Industrial Automation. Delivered.')
    await expect(page.getByText('Precision-engineered hardware for intelligent infrastructure and industrial control.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Explore Products', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Request a Quotation', exact: true })).toBeVisible()
    // The hardware is the catalogue's own: every piece on the stage is one of its products, in that product's photograph, undistorted.
    const pieces = page.locator('.store-stage-piece')
    await expect(pieces).toHaveCount(6)
    for (const piece of await pieces.all()) {
      const { source, natural, drawn } = await piece.locator('img').evaluate((image: HTMLImageElement) => image.decode().then(() => ({
        source: decodeURIComponent(new URL(image.src).pathname), natural: image.naturalWidth / image.naturalHeight, drawn: image.clientWidth / image.clientHeight,
      })))
      expect(products.some(product => product.image === source)).toBe(true)
      expect(Math.abs(drawn / natural - 1)).toBeLessThan(.02)
    }
    const catalogueTop = await page.locator('#product-catalog').evaluate(node => node.getBoundingClientRect().top)
    expect(catalogueTop).toBeLessThan(height)
    expect(await fits(page)).toBe(true)
  })
}

test('the Products hero stands its hardware between the words and the two actions on a phone, and beside them from a tablet up', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/store')
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!
  const places = async () => ({ text: await box('.store-hero-text'), stage: await box('.store-hero-stage'), actions: await box('.store-hero-actions'), partner: await box('.store-hero-partner') })
  await expect(page.locator('.store-stage-piece')).toHaveCount(6)
  // A phone: the words, the hardware under them, then the two actions and the partner line.
  let { text, stage, actions, partner } = await places()
  expect(stage.y).toBeGreaterThanOrEqual(text.y + text.height)
  expect(actions.y).toBeGreaterThanOrEqual(stage.y + stage.height - 1)
  expect(partner.y).toBeGreaterThanOrEqual(actions.y + actions.height)
  expect(await fits(page)).toBe(true)
  // A tablet and a desktop: the actions follow the words in the left column, the hardware at their right.
  for (const [width, height] of [[768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    ({ text, stage, actions, partner } = await places())
    expect(actions.y).toBeGreaterThanOrEqual(text.y + text.height)
    expect(actions.y - text.y - text.height).toBeLessThan(40)
    expect(partner.y).toBeGreaterThanOrEqual(actions.y + actions.height)
    expect(stage.x).toBeGreaterThanOrEqual(text.x + text.width - 1)
    expect(stage.y).toBeLessThan(actions.y)
    expect(await fits(page)).toBe(true)
  }
})

test('the Products page fits a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/store')
  await expect(page.locator('.product-card')).toHaveCount(12)
  expect(await fits(page)).toBe(true)
  const title = await page.getByRole('heading', { level: 1 }).evaluate(node => { const box = node.getBoundingClientRect(); return [...node.querySelectorAll('.store-hero-line > span')].every(line => line.getBoundingClientRect().right <= box.right + 1) })
  expect(title).toBe(true)
})

test('the hero leads to the catalogue, to the quotation request and to its own hardware', async ({ page }) => {
  await page.goto('/store')
  await page.getByRole('button', { name: 'Explore Products', exact: true }).click()
  await expect.poll(() => page.locator('#product-catalog').evaluate(node => Math.round(node.getBoundingClientRect().top))).toBeLessThan(140)

  const request = page.getByRole('button', { name: 'Request a Quotation', exact: true })
  await request.click()
  const drawer = page.getByRole('dialog', { name: 'Review your quote list' })
  await expect(drawer.getByText('Your quote list is empty')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
  await expect(request).toBeFocused()

  await page.getByRole('button', { name: 'Show CPU 1200 G2 1214, order code 6ES7214-1AH50-0XB0' }).click()
  await expect(page.getByRole('dialog', { name: 'CPU 1200 G2 1214 details' })).toBeVisible()
})

test('without motion the hero stands still and complete', async ({ page }) => {
  await page.goto('/store')
  const art = page.locator('.store-stage-art').first()
  await expect(art).toBeVisible()
  const animations = await page.locator('.store-stage-art, .store-hero-line > span, .store-hero-rise').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).animationName))
  expect(animations).toHaveLength(12)
  expect(new Set(animations)).toEqual(new Set(['none']))
  // The pointer is not followed either.
  await page.mouse.move(100, 200)
  await page.mouse.move(1100, 600)
  expect(await page.locator('.store-stage').evaluate(node => getComputedStyle(node).getPropertyValue('--look-x').trim())).toBe('0')
})

test('search reads an order code however it is typed and works together with the categories', async ({ page }) => {
  await page.goto('/store')
  const search = page.getByRole('searchbox', { name: 'Search products' })
  const cards = page.locator('.product-card')
  await expect(search).toHaveAttribute('placeholder', 'Search by product name, order code or ID...')

  for (const typed of ['6ES7510-1DJ01-0AB0', '6es75101dj010ab0', '6ES7 510 1DJ01']) {
    await search.fill(typed)
    await expect(cards).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'CPU 1510', exact: true })).toBeVisible()
  }
  // The part of the code that was typed is marked on the card.
  await expect(cards.locator('mark')).toHaveText('6ES7510-1DJ01')

  // A name is found word by word, the product named exactly coming first.
  await search.fill('cpu 1200')
  await expect(cards.first().getByRole('heading')).toHaveText('CPU 1200')
  await expect(page.locator('.store-catalog-status p')).toHaveText('3 products for “cpu 1200”')

  // The search and a category work together, and "All Products" widens the search instead of dropping it.
  await page.getByRole('button', { name: 'CPUs & PLCs', exact: true }).click()
  await expect(cards).toHaveCount(3)
  await page.getByRole('button', { name: 'I/O Modules', exact: true }).click()
  await expect(page.getByText('No products found')).toBeVisible()
  await page.getByRole('button', { name: 'All Products', exact: true }).click()
  await expect(search).toHaveValue('cpu 1200')
  await expect(cards).toHaveCount(3)

  // The Search button sends nothing anywhere: the results are already there.
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/store$/)
  await expect(cards).toHaveCount(3)

  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await expect(page.locator('.store-catalog-status p')).toHaveText('38 products')
})

test('the search bar sits above one row of category pills, the sort order and the reset', async ({ page }) => {
  await page.goto('/store')
  const group = page.getByRole('group', { name: 'Product categories' })
  await expect(group.getByRole('button')).toHaveCount(8)
  // Plain pills: a name each and nothing else.
  await expect(group.locator('img, svg')).toHaveCount(0)
  await expect(group.getByRole('button', { name: 'All Products', exact: true })).toHaveAttribute('aria-pressed', 'true')

  const box = async (name: string, role: 'button' | 'combobox' | 'searchbox' = 'button') => (await page.getByRole(role, { name, exact: true }).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
  const [search, submit, first, last, sort, reset] = [await box('Search products', 'searchbox'), await box('Search'), await box('All Products'), await box('Accessories'), await box('Sort products', 'combobox'), await box('Reset product filters')]
  // The Search button stands beside the field, and both are centred on the page.
  expect(Math.abs(submit.y - search.y)).toBeLessThan(2)
  expect(submit.x).toBeGreaterThan(search.x + search.width)
  expect(Math.abs((search.x + submit.x + submit.width) / 2 - (page.viewportSize()?.width ?? 1280) / 2)).toBeLessThan(12)
  // Under it, the pills, the sort order and the reset share one row.
  for (const item of [last, sort, reset]) expect(Math.abs(item.y + item.height / 2 - first.y - first.height / 2)).toBeLessThan(3)
  expect(first.y).toBeGreaterThan(search.y + search.height)
  expect(sort.x).toBeGreaterThan(last.x + last.width)

  await group.getByRole('button', { name: 'Instrumentation', exact: true }).click()
  await expect(group.getByRole('button', { name: 'Instrumentation', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(group.getByRole('button', { name: 'All Products', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.product-card')).toHaveCount(4)
  await page.getByRole('combobox', { name: 'Sort products' }).selectOption('name-desc')
  await expect(page.locator('.product-card').first().getByRole('heading')).toHaveText('Ultrasonic flowmeter FST020')
  await page.getByRole('button', { name: 'Reset product filters' }).click()
  await expect(page.locator('.product-card')).toHaveCount(12)
})

test('on a phone the categories are swiped in one row inside the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/store')
  const group = page.getByRole('group', { name: 'Product categories' })
  const row = group.locator('..')
  expect(await row.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true)
  // The row that is swiped stays inside the page's margins.
  const edges = await row.evaluate(node => { const box = node.getBoundingClientRect(); return [box.left, innerWidth - box.right] })
  expect(Math.min(...edges)).toBeGreaterThan(4)
  const tops = await group.getByRole('button').evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)
  await page.getByRole('button', { name: 'Accessories', exact: true }).click()
  await expect(page.locator('.product-card')).toHaveCount(4)
  // Two cards to a row, each with its photograph in a square panel.
  await page.getByRole('button', { name: 'All Products', exact: true }).click()
  const [first, second] = await page.locator('.product-card-media').evaluateAll(nodes => nodes.slice(0, 2).map(node => { const box = node.getBoundingClientRect(); return { top: Math.round(box.top), ratio: box.width / box.height } }))
  expect(first.top).toBe(second.top)
  expect(Math.abs(first.ratio - 1)).toBeLessThan(.02)
  expect(await fits(page)).toBe(true)
})

test('every card shows the maker, name, order code and availability on a panel of one proportion', async ({ page }) => {
  await page.goto('/store')
  const cards = page.locator('.product-card')
  await expect(cards).toHaveCount(12)
  const first = cards.first()
  await expect(first.locator('.product-card-brand')).toHaveText('Siemens')
  await expect(first.getByRole('heading', { name: 'CPU 1510', exact: true })).toBeVisible()
  await expect(first.locator('.product-card-code')).toHaveText('Order code 6ES7510-1DJ01-0AB0')
  await expect(first.getByText('Available on request')).toBeVisible()
  await expect(first.getByRole('img')).toHaveAttribute('alt', 'CPU 1510 — 6ES7510-1DJ01-0AB0')
  const ratios = await page.locator('.product-card-media').evaluateAll(nodes => nodes.map(node => { const box = node.getBoundingClientRect(); return Math.round(box.width / box.height * 100) }))
  expect(new Set(ratios).size).toBe(1)
  // No photograph is drawn larger than it is, so the small ones stay sharp.
  const fit = await page.locator('.product-card-photo img').evaluateAll(images => images.map(image => getComputedStyle(image).objectFit))
  expect(new Set(fit)).toEqual(new Set(['scale-down']))
})

test('the product dialog gives the specifications, what the description says it fits, and related products', async ({ page }) => {
  await page.goto('/store')
  await page.getByRole('searchbox').fill('6ES7132-6BH01-0BA0')
  await page.getByRole('button', { name: 'View Details' }).click()
  const dialog = page.getByRole('dialog', { name: 'DO 1500 details' })
  await expect(dialog.getByRole('heading', { name: 'DO 1500', exact: true })).toBeVisible()
  // The description is the catalogue's own, word for word.
  await expect(dialog.getByText(products.find(product => product.name === 'DO 1500')?.shortDescription ?? 'missing')).toBeVisible()
  const spec = (label: string) => dialog.locator('.product-specs > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) }).locator('dd')
  await expect(spec('Order code')).toHaveText('6ES7132-6BH01-0BA0')
  await expect(spec('Manufacturer')).toHaveText('Siemens')
  await expect(spec('Product family')).toHaveText('SIMATIC ET 200SP')
  await expect(spec('BaseUnit type')).toHaveText('A0')
  await expect(spec('Colour code')).toHaveText('CC00')
  await expect(spec('Availability')).toHaveText('Available on request')
  // Compatibility is quoted from the description and lists only the BaseUnits described as that type.
  const compatibility = dialog.getByRole('region', { name: 'Compatibility' })
  await expect(compatibility).toContainText('fits to BU-type A0')
  await expect(compatibility.getByRole('button')).toHaveText([/BaseUnit \[A0 White\]/, /BaseUnit \[A0 Black\]/])
  await expect(dialog.getByRole('region', { name: 'Related products' }).getByRole('button')).toHaveCount(4)
  // No datasheet file is held for the product, so none is offered; nothing here pretends to be 3D.
  await expect(dialog.getByRole('link', { name: /datasheet/i })).toHaveCount(0)
  await expect(dialog.locator('canvas, model-viewer')).toHaveCount(0)

  // A product named in the dialog is shown in its place, and the dialog still closes back to where it was opened.
  await compatibility.getByRole('button', { name: /BaseUnit \[A0 White\]/ }).click()
  const next = page.getByRole('dialog', { name: 'BaseUnit [A0 White] details' })
  await expect(next.getByRole('heading', { name: 'BaseUnit [A0 White]', exact: true })).toBeVisible()
  await expect(next.getByRole('region', { name: 'Compatibility' })).toContainText('BU type A0')
  await expect(next).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'View Details' })).toBeFocused()
})

test('a product with nothing stated about what it fits shows no compatibility section', async ({ page }) => {
  await page.goto('/store')
  await page.getByRole('button', { name: 'HMI', exact: true }).click()
  await page.getByRole('button', { name: 'View Details' }).click()
  const dialog = page.getByRole('dialog', { name: 'HMI details' })
  await expect(dialog.getByRole('region', { name: 'Specifications' })).toContainText('12" TFT display, 65536 colors')
  await expect(dialog.getByRole('region', { name: 'Compatibility' })).toHaveCount(0)
  await expect(dialog.getByRole('region', { name: 'Related products' })).toHaveCount(0)
})

test('a quotation for several products is reviewed, survives a failed send and is cleared only once it is sent', async ({ page }) => {
  let payload: { orderNumber: string; date: string; totalQuantity: number; customer: Record<string, string>; items: { partNumber: string; quantity: number }[] } | undefined
  let fail = true
  // The order endpoint is intercepted: nothing here sends mail.
  await page.route('**/api/send-order', async route => {
    if (fail) return route.fulfill({ status: 500, json: { error: 'Test failure' } })
    payload = route.request().postDataJSON()
    await route.fulfill({ json: { success: true, messageId: 'test-only' } })
  })
  await page.goto('/store')

  // Three of one product from its dialog, one of another from its card.
  await page.getByRole('button', { name: 'View Details' }).nth(1).click()
  const details = page.getByRole('dialog', { name: 'CPU 1516 details' })
  await details.getByRole('button', { name: 'Increase CPU 1516' }).click()
  await details.getByRole('spinbutton', { name: 'Quantity of CPU 1516' }).fill('3')
  await details.getByRole('button', { name: 'Add to Quote', exact: true }).click()
  await expect(details.getByRole('button', { name: 'Added to quote' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Add to Quote', exact: true }).first().click()
  await expect(page.locator('.product-card').first().getByText('In quote · 1')).toBeVisible()
  await expect(page.locator('header').getByRole('link', { name: 'Open cart with 4 items' })).toBeVisible()

  // No bar floats over the page; the list is reached from the card's mark and from the catalogue's toolbar.
  await expect(page.locator('.quote-dock')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open the quote list: In quote · 1' }).click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Review your quote list')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Review quote list: 2 products, 4 units' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer).toHaveAccessibleName('Review your quote list')
  await expect(drawer.locator('.quote-item')).toHaveCount(2)
  // The list can be changed before anything is asked for.
  await drawer.getByRole('button', { name: 'Decrease CPU 1516' }).click()
  await expect(drawer.getByRole('spinbutton', { name: 'Quantity of CPU 1516' })).toHaveValue('2')
  await expect(drawer.locator('.quote-total')).toContainText('3 units')
  await drawer.getByRole('button', { name: 'Continue' }).click()
  await expect(drawer).toHaveAccessibleName('Where should we send the quotation?')
  await expect(drawer.getByRole('heading', { level: 2 })).toBeFocused()

  // Required details are asked for by the browser before anything is sent.
  await drawer.getByRole('button', { name: 'Send Quotation Request' }).click()
  expect(await drawer.locator('#modal-firstName').evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true)
  for (const [field, value] of [['firstName', 'Ada'], ['lastName', 'Lovelace'], ['email', 'ada@example.com'], ['phone', '+201000000000'], ['company', 'Example Engineering'], ['address', 'Cairo, Egypt'], ['notes', 'Tender 42']]) await drawer.locator(`#modal-${field}`).fill(value)

  // A failed send says so, confirms nothing and keeps the list and the details.
  await drawer.getByRole('button', { name: 'Send Quotation Request' }).click()
  await expect(drawer.getByRole('alert')).toContainText('could not be sent')
  await expect(drawer.getByText('Quotation Request Received!')).toHaveCount(0)
  expect(await storedCart(page)).toHaveLength(2)
  await expect(drawer.locator('#modal-email')).toHaveValue('ada@example.com')

  // Sent again, it goes out in the order endpoint's own shape, and only then is the list cleared.
  fail = false
  await drawer.getByRole('button', { name: 'Send Quotation Request' }).click()
  await expect(drawer).toHaveAccessibleName('Quotation Request Received!')
  expect(Object.keys(payload ?? {}).sort()).toEqual(['customer', 'date', 'items', 'orderNumber', 'totalQuantity'])
  expect(payload?.orderNumber).toMatch(/^EMS-\d{6}$/)
  expect(payload?.customer).toEqual({ firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', phone: '+201000000000', company: 'Example Engineering', address: 'Cairo, Egypt', notes: 'Tender 42' })
  expect(payload?.items.map(item => [item.partNumber, item.quantity])).toEqual([['6ES7516-3AN02-0AB0', 2], ['6ES7510-1DJ01-0AB0', 1]])
  expect(payload?.totalQuantity).toBe(3)
  await expect(drawer.getByText(payload?.orderNumber ?? 'missing')).toBeVisible()
  await expect(drawer.getByText('× 2')).toBeVisible()
  expect(await storedCart(page)).toHaveLength(0)
  await expect(page.locator('header').getByRole('link', { name: 'Open products page' })).toBeVisible()

  // Done with, the drawer opens next on a fresh list.
  await drawer.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Review quote list/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Request a Quotation', exact: true }).click()
  await expect(page.getByRole('dialog').getByText('Your quote list is empty')).toBeVisible()
})

test('asking for a quotation from a product takes it, at its quantity, straight to the request', async ({ page }) => {
  await page.goto('/store')
  const trigger = page.getByRole('button', { name: 'View Details' }).first()
  await trigger.click()
  const details = page.getByRole('dialog', { name: 'CPU 1510 details' })
  await details.getByRole('button', { name: 'Increase CPU 1510' }).click()
  await details.getByRole('button', { name: 'Request Quotation', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Review your quote list' })
  await expect(drawer.getByRole('spinbutton', { name: 'Quantity of CPU 1510' })).toHaveValue('2')
  await expect(page.getByRole('dialog')).toHaveCount(1)
  // The keyboard stays inside the drawer, and closing it returns to the card the product was opened from.
  await page.keyboard.press('Shift+Tab')
  expect(await drawer.evaluate(node => node.contains(document.activeElement))).toBe(true)
  await drawer.getByRole('button', { name: 'Remove CPU 1510' }).click()
  await expect(drawer.getByText('Your quote list is empty')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('the quotation drawer and the product dialog fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/store')
  await page.getByRole('button', { name: 'View Details' }).first().click()
  const details = page.getByRole('dialog', { name: 'CPU 1510 details' })
  expect(await details.evaluate(node => node.scrollWidth <= node.clientWidth && node.getBoundingClientRect().right <= innerWidth)).toBe(true)
  await details.getByRole('button', { name: 'Request Quotation', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: 'Review your quote list' })
  await expect(drawer.locator('.quote-item')).toHaveCount(1)
  expect(await drawer.evaluate(node => { const box = node.getBoundingClientRect(); return box.left >= 0 && Math.round(box.width) === innerWidth && node.scrollWidth <= node.clientWidth })).toBe(true)
  await drawer.getByRole('button', { name: 'Continue' }).click()
  // The send button stays on screen under the form.
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Send Quotation Request' })).toBeInViewport()
  expect(await fits(page)).toBe(true)
})
