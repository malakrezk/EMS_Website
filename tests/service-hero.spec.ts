import { expect, test } from '@playwright/test'

// Every service page opens in the layout of the Home tower film's service text: the full name after a blue line, the title, five checked
// points with no line under the title, and "Explore Solution" on into the page. Digital Twin sets the same words over its 3D model.
const openings = [
  { route: '/services/building-management', label: 'Building Management Systems', title: 'Intelligent Buildings. Smarter Performance.', next: '#bms-overview', crumb: 'BMS' },
  { route: '/services/scada', label: 'Supervisory Control & Data Acquisition', title: 'Critical Infrastructure. Connected.', next: '#service-overview', crumb: 'SCADA' },
  { route: '/services/iot', label: 'Internet of Things', title: 'Every Device. Connected.', next: '#iot-overview', crumb: 'IoT' },
  { route: '/services/artificial-intelligence', label: 'Artificial Intelligence', title: 'Predictive Intelligence. Before It Happens.', next: '#service-overview', crumb: 'AI' },
  { route: '/services/robotics-iot', label: 'Robotics & IoT', title: 'Intelligent Robotics. Automated Operations.', next: '#service-overview', crumb: 'Robotics' },
  { route: '/services/digital-twin', label: 'Digital Twin', title: 'One Unified Digital Ecosystem.', next: '#twin-copy' },
]

for (const width of [1440, 390]) {
  for (const { route, label, title, next, crumb } of openings) {
    test(`${route} opens with its name, title, points and way on at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(route)
      const copy = page.locator('.service-hero-copy')
      await expect(copy.locator('.service-hero-label')).toHaveText(label)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(copy.getByRole('list', { name: `${label}: what it covers` }).getByRole('listitem')).toHaveCount(5)
      await expect(copy.locator('.service-hero-points svg[aria-hidden="true"]')).toHaveCount(5)
      // Only the label stands as a paragraph: no line under the title.
      await expect(copy.locator(':scope > p')).toHaveCount(1)
      if (crumb) {
        const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
        await expect(breadcrumb.getByRole('link', { name: 'Solutions' })).toHaveAttribute('href', '/solutions')
        await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(crumb)
      }
      const box = await copy.boundingBox()
      expect(box && box.x >= 0 && box.x + box.width <= width).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
      const explore = copy.getByRole('link', { name: 'Explore Solution' })
      await expect(explore).toHaveAttribute('href', next)
      await explore.click()
      await expect.poll(() => page.locator(next).evaluate(node => node.getBoundingClientRect().top)).toBeLessThan(200)
      await expect.poll(() => page.locator(next).evaluate(node => node.getBoundingClientRect().top)).toBeGreaterThan(-200)
      expect(errors).toEqual([])
    })
  }
}

test('Digital Twin "Explore Solution" carries the 3D story on to its next chapter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/services/digital-twin')
  const opening = page.locator('.twin-panel.is-intro')
  await expect(opening.getByRole('heading', { level: 1 })).toHaveText('One Unified Digital Ecosystem.')
  await expect.poll(() => opening.locator('.service-hero-copy').evaluate(node => [...node.children].map(line => getComputedStyle(line).opacity).join()), { timeout: 15000 }).toBe('1,1,1,1')
  await opening.getByRole('link', { name: 'Explore Solution' }).click()
  await expect.poll(() => page.locator('.twin-panel.is-copy').evaluate(node => parseFloat(getComputedStyle(node).opacity)), { timeout: 15000 }).toBeGreaterThan(.9)
  await expect.poll(() => opening.evaluate(node => parseFloat(getComputedStyle(node).opacity))).toBeLessThan(.1)
})

test('A service picture placed at the right keeps clear of the words on wide screens and covers the screen on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/services/robotics-iot')
  const image = page.locator('.service-hero-image')
  await expect(page.locator('.service-hero')).toHaveClass(/is-picture-right/)
  expect(await image.evaluate(node => node.getBoundingClientRect().left)).toBeCloseTo(1440 * .3, 0)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(() => image.evaluate(node => node.getBoundingClientRect().left)).toBe(0)
})
