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
  test(`the footer's EMS wordmark is unveiled once, when it is reached, at ${width}px`, async ({ page }) => {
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
    const word = brand.locator('.site-footer-mark-image')
    await expect(brand).not.toHaveClass(/is-entered/)
    await expect(word).toHaveCSS('opacity', '0')
    const before = await plays()

    await word.scrollIntoViewIfNeeded()
    await expect(brand).toHaveClass(/is-entered/)
    await expect(word).toHaveCSS('opacity', '1')
    expect(await plays()).toBe(before + 1)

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
    expect(await plays()).toBe(before + 1)

    // The rest of the footer has risen into place by the end of the page.
    for (const part of await page.locator('.site-footer-rise').all()) {
      await part.scrollIntoViewIfNeeded()
      await expect(part).toHaveCSS('opacity', '1')
    }
  })
}

test('the footer stands complete, without its entrance, when motion is reduced', async ({ page }) => {
  await page.goto('/store')
  await expect(page.locator('h1').first()).toBeVisible()
  await expect(page.locator('.site-footer-mark-image')).toHaveCSS('opacity', '1')
  await expect(page.locator('.site-footer-mark-sweep')).toBeHidden()
  for (const part of await page.locator('.site-footer-rise').all()) await expect(part).toHaveCSS('opacity', '1')
  await page.locator('.site-footer-mark').scrollIntoViewIfNeeded()
  await expect(page.locator('.site-footer-brand')).toHaveClass(/is-entered/)
  await expect(page.locator('.site-footer-mark-image')).toHaveCSS('animation-name', 'none')
})

test('the footer sets its headline in the homepage serif, its logo lines as hairlines and its columns evenly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/about')
  const footer = page.locator('footer.site-footer')
  await footer.scrollIntoViewIfNeeded()
  await expect(footer.locator('.site-footer-statement')).toHaveText('Built around engineering. Driven by innovation.')
  await expect(footer.locator('.site-footer-statement')).toHaveCSS('font-family', /^"?Playfair Display/)
  await expect(footer.locator('.site-footer-heading')).toHaveText(['Connect with us', 'Navigate', 'Our Solutions', 'Our Offices'])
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
