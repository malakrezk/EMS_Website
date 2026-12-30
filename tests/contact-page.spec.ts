import { expect, test, type Page } from '@playwright/test'

const offices = [
  { country: 'Egypt', city: 'New Cairo', address: 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', tel: '+201202542095' },
  { country: 'Saudi Arabia', city: 'Riyadh', address: 'Ibn Katheer, King Abdulaziz Dist.', tel: '+966534305367' },
  { country: 'Oman', city: 'Muscat', address: '18 November Street, Authaiba', tel: '+966534305367' },
]

/** The office the map's panel shows. */
async function expectOffice(page: Page, { country, city, address, tel }: typeof offices[number]) {
  const panel = page.getByRole('tabpanel')
  await expect(page.getByRole('tab', { name: country, exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { selected: true })).toHaveCount(1)
  await expect(panel.getByRole('heading', { name: city, exact: true })).toBeVisible()
  await expect(panel).toContainText(address)
  await expect(panel.getByRole('link', { name: 'Call Office' })).toHaveAttribute('href', `tel:${tel}`)
  const directions = panel.getByRole('link', { name: /^Get Directions/ })
  await expect(directions).toHaveAttribute('target', '_blank')
  await expect(directions).toHaveAttribute('rel', /noopener/)
  const target = new URL(await directions.getAttribute('href') ?? '')
  expect(target.origin + target.pathname).toBe('https://www.google.com/maps/search/')
  expect(target.searchParams.get('query')).toBe(`${address}, ${city}, ${country}`)
}

test('the header leads to the Contact page from every page, after About, and lights its button there', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/about', { waitUntil: 'domcontentloaded' })
  const header = page.locator('header')
  await expect(header.locator('.hidden.lg\\:flex a')).toHaveText(['Home', 'Solutions', 'Sectors', 'Products', 'About', 'Contact Us'])
  const contact = header.getByRole('link', { name: 'Contact Us', exact: true })
  await expect(contact).not.toHaveAttribute('aria-current', 'page')
  // The rest of the header is as it was.
  await expect(header.getByRole('link', { name: 'EMS home' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Open products page' })).toBeVisible()
  await expect(header.getByRole('group', { name: 'EMS regional presence' }).getByRole('img')).toHaveCount(3)

  await contact.click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Great Engineering Starts\s+With a Conversation\./)
  await expect(contact).toHaveAttribute('aria-current', 'page')
  await expect(header.getByRole('link', { name: 'About', exact: true })).not.toHaveAttribute('aria-current', 'page')

  // Reached by the keyboard, it shows where the focus is.
  await header.getByRole('link', { name: 'About', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(contact).toBeFocused()
  expect(await contact.evaluate(link => getComputedStyle(link).outlineStyle)).not.toBe('none')
})

for (const width of [1024, 1280]) {
  test(`the header's links and its Contact Us button fit between the logo and the cart at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/contact', { waitUntil: 'load' })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const header = page.locator('header')
    const logo = await header.getByRole('link', { name: 'EMS home' }).locator('img').boundingBox()
    const first = await header.getByRole('link', { name: 'Home', exact: true }).boundingBox()
    const contact = await header.getByRole('link', { name: 'Contact Us', exact: true }).boundingBox()
    const cart = await header.locator('.navbar-cart').boundingBox()
    if (!logo || !first || !contact || !cart) throw new Error('A part of the header is missing')
    expect(first.x).toBeGreaterThan(logo.x + logo.width + 8)
    expect(cart.x).toBeGreaterThan(contact.x + contact.width + 8)
    // On one line, level with the links beside it.
    expect(contact.height).toBeLessThan(48)
    const about = await header.getByRole('link', { name: 'About', exact: true }).boundingBox()
    expect(Math.abs((about ? about.y + about.height / 2 : 0) - (contact.y + contact.height / 2))).toBeLessThan(3)
  })
}

test('the mobile menu offers Contact Us and marks it on the Contact page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Open menu' }).click()
  const menu = page.locator('#mobile-menu')
  await expect(menu.getByRole('link')).toHaveText(['Home', 'Solutions', 'Sectors', 'Products', 'About', 'Contact Us'])
  const contact = menu.getByRole('link', { name: 'Contact Us', exact: true })
  await expect(contact).toBeInViewport()
  expect((await contact.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await contact.click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(menu).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(menu.getByRole('link', { name: 'Contact Us', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(menu.getByRole('group', { name: 'EMS regional presence' }).getByRole('img')).toHaveCount(3)
})

test('the hero leads on to the enquiry form and to the booking page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  const hero = page.locator('.contact-hero')
  await expect(hero).toContainText('Connect with our engineering experts across Egypt, Saudi Arabia, and Oman to bring your next project to life.')
  // Two buttons: the one to the offices has been taken out, and the map is reached by scrolling.
  await expect(hero.locator('.contact-hero-action')).toHaveText(['Discuss Your Project', 'Book a Consultation'])
  await expect(page.getByRole('link', { name: 'Explore Our Offices' })).toHaveCount(0)
  await expect(hero.getByRole('link', { name: 'Book a Consultation' })).toHaveAttribute('href', '/book-consultation')
  await hero.getByRole('link', { name: 'Discuss Your Project' }).click()
  const heading = page.getByRole('heading', { name: "Let's Build Something Intelligent." })
  await expect(heading).toBeInViewport()
  // The heading stops clear of the fixed header.
  expect((await heading.boundingBox())?.y).toBeGreaterThan(68)
})

test('the map shows one office at a time, chosen by its tab, the keyboard, its country or its point', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  const tabs = page.getByRole('tablist', { name: 'Choose an office' })
  await tabs.scrollIntoViewIfNeeded()
  await expect(tabs.getByRole('tab')).toHaveText(offices.map(({ country }) => country))
  await expect(page.getByRole('img', { name: /Map of Egypt, Saudi Arabia and Oman/ })).toBeVisible()
  await expectOffice(page, offices[0])
  await expect(page.getByRole('tabpanel').locator('a[href="tel:+226418271"]')).toBeVisible()

  // A tab.
  await tabs.getByRole('tab', { name: 'Oman' }).click()
  await expectOffice(page, offices[2])
  await expect(page.locator('.contact-map-country.is-selected')).toHaveCount(1)
  await expect(page.locator('.contact-map-marker.is-selected')).toHaveText('Muscat')
  // Only the two lines that reach Muscat are lit.
  await expect(page.locator('.contact-map-link.is-active')).toHaveCount(2)

  // The keyboard: the arrows go round, Home and End go to the ends, and only the chosen tab is in the tab order.
  await page.keyboard.press('ArrowRight')
  await expectOffice(page, offices[0])
  await expect(tabs.getByRole('tab', { name: 'Egypt' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expectOffice(page, offices[2])
  await page.keyboard.press('Home')
  await expectOffice(page, offices[0])
  await page.keyboard.press('End')
  await expectOffice(page, offices[2])
  await page.keyboard.press('ArrowLeft')
  await expectOffice(page, offices[1])
  expect(await tabs.getByRole('tab').evaluateAll(all => all.map(tab => (tab as HTMLElement).tabIndex))).toEqual([-1, 0, -1])
  await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', await tabs.getByRole('tab', { name: 'Saudi Arabia' }).getAttribute('id') ?? '')

  // The map itself, for the pointer: a point, then a country. Its points stay out of the keyboard's way.
  await page.locator('.contact-map-marker', { hasText: 'New Cairo' }).click()
  await expectOffice(page, offices[0])
  await page.locator('.contact-map-country').nth(1).click({ position: { x: 120, y: 120 } })
  await expectOffice(page, offices[1])
  expect(await page.locator('.contact-map-marker').evaluateAll(all => all.map(marker => [(marker as HTMLElement).tabIndex, marker.getAttribute('aria-hidden')]))).toEqual(Array(3).fill([-1, 'true']))
})

test('the Contact page\'s map stands on one flat pane of a single colour, with no lights behind it', async ({ page }) => {
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  await page.locator('.contact-map').scrollIntoViewIfNeeded()
  // One colour from corner to corner: no gradient, no pool of shade, and no fading edges on the drawing.
  const pane = await page.locator('.contact-map-pane').evaluate(node => {
    const style = getComputedStyle(node), map = (node.parentElement as Element).getBoundingClientRect(), own = node.getBoundingClientRect()
    return { colour: style.backgroundColor, picture: style.backgroundImage, line: style.borderTopWidth, round: parseFloat(style.borderTopLeftRadius) > 0, fills: Math.abs(own.width - map.width) < 1 && Math.abs(own.height - map.height) < 1 }
  })
  expect(pane).toEqual({ colour: 'rgb(5, 20, 49)', picture: 'none', line: '1px', round: true, fills: true })
  expect(await page.locator('.contact-map-art').evaluate(node => getComputedStyle(node).maskImage)).toBe('none')
  await expect(page.locator('.contact-map-glow')).toHaveCount(0)
  // The background's discs of light are left out on this page, and the section has no light of its own behind the map.
  expect(await page.locator('.contact-page .projects-bg-bokeh').evaluateAll(all => all.map(disc => getComputedStyle(disc).display))).toEqual(Array(5).fill('none'))
  expect(await page.locator('.contact-presence').evaluate(node => getComputedStyle(node, '::before').content)).toBe('none')
})

for (const viewport of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test(`the Contact page's map and its points stay inside the screen at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/contact', { waitUntil: 'domcontentloaded' })
    await page.locator('.contact-map').scrollIntoViewIfNeeded()
    for (const label of await page.locator('.contact-map-label > span').all()) {
      const box = await label.boundingBox()
      expect(box && box.x >= 0 && box.x + box.width <= viewport.width, await label.textContent() ?? '').toBe(true)
    }
    // The hero's heading keeps its two lines.
    const lines = page.locator('.contact-hero-title .contact-line')
    await expect(lines).toHaveCount(2)
    for (const line of await lines.all()) {
      expect(await line.evaluate(node => { const inner = node.firstElementChild as HTMLElement; return inner.getClientRects().length === 1 && inner.scrollWidth <= node.clientWidth + 1 })).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('the page runs from the enquiry form straight into the footer, which is unchanged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // The sections, in order: nothing stands between the form and the footer.
  expect(await page.locator('.contact-page > section').evaluateAll(sections => sections.map(section => section.getAttribute('aria-labelledby'))))
    .toEqual(['contact-hero-title', 'contact-presence-title', 'contact-enquiry-title'])
  // The offices are told once, on the map's panel: the separate block that listed them again is gone.
  await expect(page.getByRole('heading', { name: 'Our Regional Offices.' })).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('list', { name: 'Our offices' })).toHaveCount(0)
  const footer = page.locator('footer')
  await expect(footer.getByRole('navigation', { name: 'Navigate' }).getByRole('link')).toHaveText(['Home', 'Solutions', 'Sectors', 'Products', 'About'])
  await expect(footer.getByRole('navigation', { name: 'Legal' }).getByRole('link')).toHaveText(['Privacy Policy', 'Terms of Use', 'Cookie Policy'])
  // Beyond EMS's own site, the page links only to the map search and to the two accounts EMS has confirmed, both in the footer.
  const outbound = await page.locator('a[href^="http"]').evaluateAll(links => [...new Set(links.map(link => new URL((link as HTMLAnchorElement).href).hostname))])
  expect(outbound.sort()).toEqual(['www.ems-me.com', 'www.google.com', 'www.linkedin.com', 'www.youtube.com'])
})

test('with reduced motion the Contact page stands complete, and nothing pulses', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/contact', { waitUntil: 'domcontentloaded' })
  for (const selector of ['.contact-hero-title .contact-line-inner', '.contact-hero-lead', '.contact-hero-action', '.contact-h2 .contact-line-inner', '.contact-office-panel', '.contact-enquiry-panel', '.contact-map-art']) {
    for (const element of await page.locator(selector).all()) {
      expect(await element.evaluate(node => { const style = getComputedStyle(node); return [style.opacity, style.visibility, style.transform, style.clipPath] }), selector).toEqual(['1', 'visible', 'none', 'none'])
    }
  }
  await page.locator('.contact-map').scrollIntoViewIfNeeded()
  await expect(page.locator('.contact-map')).toHaveClass(/is-on-screen/)
  expect(await page.locator('.contact-map-pulse').evaluateAll(all => all.map(pulse => getComputedStyle(pulse).animationName))).toEqual(['none', 'none', 'none'])
})

test('with motion, what has not yet been scrolled to can still be reached with the keyboard', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  await page.goto('/contact', { waitUntil: 'load' })
  await expect(page.locator('.contact-enquiry-panel')).toBeAttached()
  // From the hero's last button, Tab goes on to the map's tabs, far below, and the page follows.
  await page.locator('.contact-hero').getByRole('link', { name: 'Book a Consultation' }).focus()
  await page.keyboard.press('Tab')
  const tab = page.getByRole('tab', { name: 'Egypt' })
  await expect(tab).toBeFocused()
  await expect(tab).toBeInViewport()
  await expect.poll(() => page.locator('.contact-tabs').evaluate(node => getComputedStyle(node).opacity), { timeout: 8000 }).toBe('1')
  // The form's first field takes the focus from the top of the page, before its entrance has played.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await page.getByLabel('Full Name').focus()
  await expect(page.getByLabel('Full Name')).toBeFocused()
  await expect(page.getByLabel('Full Name')).toBeInViewport()
  await expect.poll(() => page.locator('.contact-enquiry-panel').evaluate(node => getComputedStyle(node).opacity), { timeout: 8000 }).toBe('1')
  // Back up the page, the hero's buttons are still there for Shift+Tab.
  await page.getByRole('tab', { name: 'Egypt' }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.locator('.contact-hero').getByRole('link', { name: 'Book a Consultation' })).toBeFocused()
  await context.close()
})

test('with motion the entrances finish, leaving every part of the page in place', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/contact', { waitUntil: 'load' })
  await expect(page.locator('.contact-enquiry-panel')).toBeAttached()
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let top = 0; top < height; top += 450) { await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), top); await page.waitForTimeout(250) }
  // The scroll is the visitor's own: nothing holds or moves the page.
  expect(await page.evaluate(() => Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY))).toBeLessThan(450)
  for (const selector of ['.contact-h2 .contact-line-inner', '.contact-enquiry-panel', '.contact-tabs', '.contact-office-panel']) {
    for (const element of await page.locator(selector).all()) {
      await expect.poll(() => element.evaluate(node => { const style = getComputedStyle(node); return [style.opacity, style.visibility, new DOMMatrix(style.transform).isIdentity] }), { message: selector, timeout: 8000 }).toEqual(['1', 'visible', true])
    }
  }
  await expect.poll(() => page.locator('.contact-map-link').evaluateAll(all => all.map(link => getComputedStyle(link).strokeDashoffset)), { timeout: 8000 }).toEqual(['0px', '0px', '0px'])
  // The form's fields take the focus and what is typed while the page is in motion.
  await page.getByLabel('Full Name').fill('Ada Lovelace')
  await expect(page.getByLabel('Full Name')).toHaveValue('Ada Lovelace')
  expect(errors).toEqual([])
  await context.close()
})
