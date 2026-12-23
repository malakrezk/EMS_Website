import { expect, test } from '@playwright/test'

for (const width of [1440, 1366, 1024, 768, 390, 375]) {
  test(`home partners remain balanced at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    const section = page.getByRole('region', { name: 'Powered By', exact: true })
    await section.scrollIntoViewIfNeeded()
    // With reduced motion (the project's default here) the ring stands still as one card per partner; its repeats are not shown.
    const cards = section.locator('.home-partner-logo-card:not([aria-hidden="true"])')
    await expect(cards).toHaveCount(2)
    await expect(section.locator('.home-partner-logo-card[aria-hidden="true"]').first()).toBeHidden()
    await expect(section.getByRole('button', { name: 'Pause partner logos' })).toBeHidden()
    for (const name of ['Siemens', 'Oracle']) {
      const logo = section.getByAltText(`${name} logo`)
      await expect(logo).toHaveAttribute('src', `/${name.toLowerCase()}.png`)
      await expect.poll(() => logo.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
      await expect(logo).toHaveCSS('object-fit', 'contain')
      await expect(logo).toHaveCSS('filter', 'none')
      await expect(logo).toHaveCSS('opacity', '1')
    }
    await expect(section.getByAltText('AWS logo')).toHaveCount(0)
    await expect(section.getByAltText('Cisco logo')).toHaveCount(0)
    const boxes = await cards.evaluateAll(elements => elements.map(element => {
      const { width, height, x, right } = element.getBoundingClientRect()
      return { width, height, x, right }
    }))
    for (const box of boxes) {
      expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1)
      expect(box.height).toBe(boxes[0].height)
      expect(box.height).toBeLessThanOrEqual(112)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.right).toBeLessThanOrEqual(width)
    }
    await expect(section).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(section).toHaveCSS('background-image', 'none')
    await expect(section.getByRole('heading', { name: 'Powered By' })).toBeVisible()
    // A line on the partners under the heading, centred over the logos.
    const line = section.getByText('Advanced technologies behind our intelligent engineering solutions.')
    await expect(line).toBeVisible()
    await expect(line).toHaveCSS('text-align', 'center')
    await expect(section.locator('.home-partners-grid')).toHaveCount(0)
    await expect(page.locator('.home-page-shell > .projects-bg > .projects-bg-floor')).toBeHidden()
    expect(await section.locator('.home-partners-gallery').evaluate(element => parseFloat(getComputedStyle(element).marginTop))).toBe(40)
    if (width >= 768) {
      const tops = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top))
      expect(new Set(tops).size).toBe(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
    await page.screenshot({ path: `artifacts/partners/partners-${width}.png` })
  })
}

for (const width of [1440, 390]) {
  test(`home partners turn on a ring that stops under the pointer and by its button at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const section = page.getByRole('region', { name: 'Powered By', exact: true })
    await section.scrollIntoViewIfNeeded()
    const ring = section.locator('.home-partners-ring')
    // Eight cards round the ring, the partners in turn; each partner is named once, its repeats hidden from assistive technology.
    await expect(ring.locator('.home-partner-logo-card')).toHaveCount(8)
    await expect(ring.locator('.home-partner-logo-card:not([aria-hidden="true"])')).toHaveCount(2)
    for (const name of ['Siemens', 'Oracle']) await expect(section.getByAltText(`${name} logo`)).toHaveCount(1)
    await expect(ring).toHaveCSS('animation-name', 'homePartnersTurn')
    await expect(ring).toHaveCSS('animation-play-state', 'running')
    const angle = () => ring.evaluate(element => getComputedStyle(element).transform)
    const before = await angle()
    await expect.poll(angle).not.toBe(before)
    // Under the pointer it stops, and its button stops and starts it for the keyboard and touch.
    await section.locator('.home-partners-stage').hover()
    await expect(ring).toHaveCSS('animation-play-state', 'paused')
    await page.mouse.move(0, 0)
    await expect(ring).toHaveCSS('animation-play-state', 'running')
    await section.getByRole('button', { name: 'Pause partner logos' }).click()
    await page.mouse.move(0, 0)
    await expect(ring).toHaveCSS('animation-play-state', 'paused')
    await section.getByRole('button', { name: 'Play partner logos' }).click()
    await page.mouse.move(0, 0)
    await expect(ring).toHaveCSS('animation-play-state', 'running')
    // The ring stays within the page.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // With reduced motion it stands still, without the button.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(ring).toHaveCSS('animation-name', 'none')
    await expect(ring).toHaveCSS('transform', 'none')
    await expect(section.getByRole('button', { name: /partner logos/ })).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Powered By', exact: true })).toBeVisible()
  })
}
