import { expect, test } from '@playwright/test'
import { industries } from '../src/data/industries'
import { images } from '../src/constants/images'

for (const width of [1440, 768, 390]) {
  test(`BMS page navigation, interactions and layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/services', { waitUntil: 'domcontentloaded' })
    const bmsLink = width >= 1024
      ? page.getByRole('link', { name: 'Explore Building Management Systems', exact: true })
      : page.locator('section[class*="lg:hidden"]').getByRole('link', { name: 'Explore Building Management Systems', exact: true })
    await bmsLink.click()
    await expect(page).toHaveURL(/\/services\/building-management$/)
    await expect(page).toHaveTitle('BMS System Integration & Building Automation | EMS')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Intelligent Buildings. Smarter Performance.')
    await expect(page.locator('.service-hero-label')).toHaveText('Building Management Systems')
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5)
    await expect(page.locator('.bms-page section')).toHaveCount(7)
    await expect(page.locator('.service-hero-image')).toHaveAttribute('src', images.serviceHeroBmsHd)
    await expect(page.locator('.service-hero-image')).toHaveAttribute('srcset', new RegExp(images.serviceHeroBmsQhd.replaceAll('.', '\\.')))
    await expect(page.locator('.bms-page a[href="/contact"]')).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /BMS system integration/)
    await page.getByRole('link', { name: 'Explore Solution' }).click()
    await expect.poll(() => page.locator('#bms-overview').evaluate(node => node.getBoundingClientRect().top)).toBeLessThan(160)
    await page.locator('#bms-services').scrollIntoViewIfNeeded()
    const scopeButton = page.getByRole('button', { name: 'Explore scope: BMS System Integration' })
    await scopeButton.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#bms-scope-integration')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Close scope: BMS System Integration' })).toHaveAttribute('aria-expanded', 'true')
    const tech = page.getByRole('button', { name: /Digital Twin/ })
    await tech.focus()
    await page.keyboard.press('Enter')
    await expect(tech).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#bms-tech-description')).toContainText('Digital representations and simulation capabilities')
    await expect(page.getByText('not a mandatory sequential architecture', { exact: false })).toBeVisible()
    for (const link of await page.locator('.bms-industry-card').all()) {
      const to = await link.getAttribute('href')
      expect(industries.some(item => to === `/industries/${item.id}`)).toBe(true)
    }
    for (const image of await page.locator('.bms-page img').all()) {
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth), { timeout: 20000 }).toBeGreaterThan(0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    // Expertise uses a 12-column asymmetric grid on desktop, two columns on tablet and one on phones.
    expect(await page.locator('.bms-xp-grid').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(width >= 1024 ? 12 : width >= 768 ? 2 : 1)
    expect(errors).toEqual([])
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `artifacts/bms/${width}-full.png`, fullPage: true, animations: 'disabled' })
    await page.getByRole('link', { name: 'Request a BMS Project Consultation' }).click()
    await expect(page).toHaveURL(/\/contact$/)
  })
}

test('BMS page supports motion without runtime errors and leaves other service routes intact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/services/building-management', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.service-hero-copy')).toBeVisible()
  await page.getByRole('link', { name: 'Explore Solution' }).click()
  await expect.poll(() => page.locator('#bms-overview').evaluate(node => node.getBoundingClientRect().top)).toBeLessThan(160)
  await page.goto('/services/scada', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toHaveText('Critical Infrastructure. Connected.')
  await expect(page.locator('.bms-page')).toHaveCount(0)
  expect(errors).toEqual([])
})

for (const width of [1440, 1366, 1024, 768, 390, 375]) {
  test(`BMS opens on the tower film's rooftop scene, its words in view and the navigation clear over it at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/services/building-management')
    const hero = page.locator('.service-hero')
    const image = hero.locator('.service-hero-image')
    await expect.poll(() => image.evaluate(node => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0), { timeout: 20000 }).toBe(true)
    expect(await image.evaluate(node => (node as HTMLImageElement).currentSrc)).toMatch(/\/animations\/tower-film\/stills\/(sd|hd|qhd)\/chapter-1\.webp/)
    expect(await hero.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(899)
    await expect(page.locator('header.fixed')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.locator('header.fixed')).toHaveCSS('background-image', 'none')
    // The service's full name in blue after a short blue line, over the title; the title's second line in blue as well.
    const label = hero.locator('.service-hero-label')
    const title = hero.getByRole('heading', { level: 1 })
    await expect(label).toHaveText('Building Management Systems')
    await expect(label).toHaveCSS('color', 'rgb(35, 199, 255)')
    expect(await label.evaluate(node => parseFloat(getComputedStyle(node, '::before').width))).toBeGreaterThanOrEqual(40)
    expect(await label.evaluate(node => getComputedStyle(node, '::before').backgroundColor)).toBe('rgb(35, 199, 255)')
    await expect(title.locator('span')).toHaveCSS('color', 'rgb(50, 169, 245)')
    const [labelBox, titleBox] = await Promise.all([label.boundingBox(), title.boundingBox()])
    expect(labelBox && titleBox && labelBox.y + labelBox.height <= titleBox.y).toBe(true)
    // Five points, each after a check that is not read out, with room between one line and the next; no line under the title.
    const points = hero.getByRole('list', { name: 'Building Management Systems: what it covers' }).getByRole('listitem')
    await expect(points).toHaveText([
      'Centralized monitoring & control', 'HVAC, lighting & power automation', 'Security & life-safety integration', 'Real-time energy optimization',
      'Advanced analytics & Digital Twin integration',
    ])
    await expect(hero.locator('.service-hero-points svg[aria-hidden="true"]')).toHaveCount(5)
    expect(parseFloat(await hero.locator('.service-hero-points').evaluate(node => getComputedStyle(node).rowGap))).toBeGreaterThanOrEqual(9)
    await expect(hero.locator('.service-hero-copy > p')).toHaveCount(1)
    // Everything comes in and stands on the screen.
    const explore = hero.getByRole('link', { name: 'Explore Solution' })
    await expect(explore).toBeVisible()
    await expect.poll(() => hero.locator('.service-hero-copy').evaluate(node => [...node.children].map(line => getComputedStyle(line).opacity).join())).toBe('1,1,1,1')
    const copy = await hero.locator('.service-hero-copy').boundingBox()
    expect(copy && copy.x >= 0 && copy.x + copy.width <= width && copy.y >= 82 && copy.y + copy.height <= 900).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    await page.screenshot({ path: `artifacts/bms/hero-${width}.png` })
    if (width < 1024) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(page.locator('header.fixed')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await page.getByRole('button', { name: 'Close menu' }).click()
    }
    // Past the scene the navigation takes its bar again.
    await page.locator('#bms-overview').evaluate(node => window.scrollTo({ top: scrollY + node.getBoundingClientRect().top, behavior: 'instant' }))
    await expect(page.locator('header.fixed')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    expect(errors).toEqual([])
  })
}

test('BMS opening stands still with reduced motion', async ({ page }) => {
  await page.goto('/services/building-management')
  await expect(page.locator('.service-hero-image')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.service-hero-title')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.service-hero-title')).toHaveCSS('opacity', '1')
  await expect(page.getByRole('link', { name: 'Explore Solution' })).toBeVisible()
})

test('Home BMS service destination opens the dedicated canonical page', async ({ page }) => {
  await page.goto('/services/building-management-systems', { waitUntil: 'domcontentloaded' })
  await expect(page).toHaveURL(/\/services\/building-management$/)
  await expect(page.locator('.bms-page h1')).toContainText('Intelligent Buildings.')
})
