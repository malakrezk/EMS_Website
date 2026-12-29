import { expect, test } from '@playwright/test'

for (const width of [1440, 768, 390]) {
  test(`footer keeps its links and contact details at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer.site-footer')
    await footer.scrollIntoViewIfNeeded()

    const navigate = footer.getByRole('navigation', { name: 'Navigate' })
    for (const [label, href] of [['Home', '/'], ['Solutions', '/solutions'], ['Sectors', '/projects'], ['Products', '/store'], ['About', '/about']]) {
      await expect(navigate.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href)
    }
    await expect(navigate.getByRole('link', { name: 'About', exact: true })).toHaveAttribute('aria-current', 'page')
    const solutions = footer.getByRole('navigation', { name: 'Our Solutions' }).getByRole('link')
    await expect(solutions).toHaveText(['BMS', 'SCADA', 'IoT', 'AI', 'Digital Twin', 'Data Center'])
    await expect(solutions.nth(4)).toHaveAttribute('href', '/services/digital-twin')
    await expect(solutions.nth(5)).toHaveAttribute('href', '/industries/data-centers')
    for (const [place, address, tel, flag] of [
      ['New Cairo, Egypt', 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', '+201202542095', '/flags/egypt.svg'],
      ['Riyadh, Saudi Arabia', 'Ibn Katheer, King Abdulaziz Dist.', '+966534305367', '/flags/saudi-arabia.svg'],
      ['Muscat, Oman', '18 November Street, Authaiba', '+966534305367', '/flags/oman.svg'],
    ]) {
      const office = footer.getByRole('listitem').filter({ has: page.getByRole('heading', { name: place, exact: true }) })
      await expect(office.getByText(address, { exact: true })).toBeVisible()
      await expect(office.locator(`a[href="tel:${tel}"]`)).toBeVisible()
      await expect(office.locator('img')).toHaveAttribute('src', flag)
    }
    // The contact column's email; the social row has its own email button too.
    await expect(footer.getByRole('link', { name: 'Email us info@ems-me.com', exact: true })).toHaveAttribute('href', 'mailto:info@ems-me.com')
    await expect(footer.getByRole('link', { name: 'Email us info@ems-me.com', exact: true })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'www.ems-me.com' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await footer.getByRole('button', { name: 'Back to top' }).click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })
}

for (const width of [1440, 390]) {
  test(`the footer's EMS letters are each unveiled once, when they are reached, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(() => {
      const plays: string[] = []
      Object.assign(window, { footerPlays: plays })
      document.addEventListener('animationstart', event => { if (event.animationName === 'site-footer-word') plays.push(event.animationName) })
    })
    const plays = () => page.evaluate(() => (window as unknown as { footerPlays: string[] }).footerPlays.length)
    await page.goto('/store')
    await expect(page.locator('h1').first()).toBeVisible()
    // Loading put the footer on screen for a moment at most; it waits, unplayed, for the visitor.
    const brand = page.locator('.site-footer-brand')
    const images = brand.locator('.site-footer-mark-image')
    const word = images.first()
    await expect(images).toHaveCount(3)
    await expect(brand).not.toHaveClass(/is-entered/)
    await expect(word).toHaveCSS('opacity', '0')
    const before = await plays()

    await word.scrollIntoViewIfNeeded()
    await expect(brand).toHaveClass(/is-entered/)
    for (const image of await images.all()) await expect(image).toHaveCSS('opacity', '1')
    expect(await plays()).toBe(before + 3)

    // The official wordmark, centred and in its own proportions.
    await expect(word).toHaveAttribute('src', '/ems-wordmark.svg')
    await expect.poll(() => word.evaluate(node => {
      const image = node as HTMLImageElement
      const box = image.getBoundingClientRect()
      return { shape: Math.abs(box.width / box.height - image.naturalWidth / image.naturalHeight) < .03, centred: Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2) < 1.5 }
    })).toEqual({ shape: true, centred: true })

    // Leaving and coming back does not play it again.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await expect(word).not.toBeInViewport()
    await word.scrollIntoViewIfNeeded()
    await expect(word).toBeInViewport()
    expect(await plays()).toBe(before + 3)

    // The rest of the footer has risen into place by the end of the page.
    for (const part of await page.locator('.site-footer-rise').all()) {
      await part.scrollIntoViewIfNeeded()
      await expect(part).toHaveCSS('opacity', '1')
    }
  })
}

test('the footer logo keeps moving gently while it is on screen, and lights up under the mouse', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/store')
  await expect(page.locator('h1').first()).toBeVisible()
  const brand = page.locator('.site-footer-brand')
  const mark = brand.locator('.site-footer-mark')
  /** The states of the animations that repeat: the light, the glint on each line, each letter's lift and the glow. */
  const round = () => brand.evaluate(node => [...new Set(node.getAnimations({ subtree: true }).filter(({ effect }) => effect?.getTiming().iterations === Infinity).map(({ playState }) => playState))])
  await mark.scrollIntoViewIfNeeded()
  await expect(brand).toHaveClass(/is-entered/)
  await expect.poll(round).toEqual(['running'])

  // Every letter's outline is found in the wordmark file and drawn.
  const outlines = await brand.locator('.site-footer-mark-outline use').evaluateAll(uses => uses.map(use => (use as SVGUseElement).getBBox().width > 0))
  expect(outlines).toEqual([true, true, true])

  // The letters rise and the light comes up beneath the mouse, then follows it.
  const lights = brand.locator('.site-footer-mark-light')
  const pool = (property: string) => lights.first().evaluate((node, name) => getComputedStyle(node, '::after').getPropertyValue(name), property)
  await expect.poll(() => pool('opacity')).toBe('0')
  const box = (await mark.boundingBox())!
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .4)
  await expect.poll(() => pool('opacity')).toBe('1')
  for (const letter of await brand.locator('.site-footer-mark-letter').all()) await expect(letter).toHaveCSS('translate', '0px -5%')
  const across = () => mark.evaluate(node => parseFloat(node.style.getPropertyValue('--x')))
  expect(Math.abs(await across() - box.width * .25)).toBeLessThan(2)
  await page.mouse.move(box.x + box.width * .75, box.y + box.height * .4)
  await expect.poll(async () => Math.abs(await across() - box.width * .75)).toBeLessThan(2)

  // Off screen, the repeating animations are held.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(mark).not.toBeInViewport()
  await expect.poll(round).toEqual(['paused'])
})

test('the footer stands complete, without its entrance, when motion is reduced', async ({ page }) => {
  await page.goto('/store')
  await expect(page.locator('h1').first()).toBeVisible()
  for (const image of await page.locator('.site-footer-mark-image').all()) await expect(image).toHaveCSS('opacity', '1')
  for (const part of await page.locator('.site-footer-mark-light, .site-footer-mark-outline').all()) await expect(part).toBeHidden()
  for (const part of await page.locator('.site-footer-rise').all()) await expect(part).toHaveCSS('opacity', '1')
  await page.locator('.site-footer-mark').scrollIntoViewIfNeeded()
  await expect(page.locator('.site-footer-brand')).toHaveClass(/is-entered/)
  expect(await page.locator('.site-footer-brand').evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0)
})

test('the footer sets its headline in the homepage serif, its logo lines as hairlines and its columns evenly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/about')
  const footer = page.locator('footer.site-footer')
  await footer.scrollIntoViewIfNeeded()
  await expect(footer.locator('.site-footer-statement')).toHaveText('Built around engineering. Driven by innovation.')
  await expect(footer.locator('.site-footer-statement')).toHaveCSS('font-family', /^"?Playfair Display/)
  await expect(footer.locator('.site-footer-heading')).toHaveText(['Follow us', 'Navigate', 'Our Solutions', 'Our Offices'])
  for (const heading of await footer.locator('.site-footer-heading').all()) await expect(heading).toHaveCSS('text-transform', 'uppercase')
  expect(await footer.locator('.site-footer-mark-lines span').evaluateAll(lines => lines.map(line => line.getBoundingClientRect().height))).toEqual([1, 1])

  const columns = await footer.locator('.site-footer-rise').evaluateAll(parts => parts.map(part => { const { left, right } = part.getBoundingClientRect(); return { left, right } }))
  expect(columns).toHaveLength(4)
  const gaps = columns.slice(1).map((column, index) => column.left - columns[index].right)
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1)
  expect(Math.min(...gaps)).toBeGreaterThan(40)
})

test('the footer wordmark leads home', async ({ page }) => {
  await page.goto('/about')
  await page.locator('footer').getByRole('link', { name: 'EMS home' }).click()
  await expect(page).toHaveURL(/\/$/)
})
