import { expect, test, type Page } from '@playwright/test'

const banner = (page: Page) => page.getByRole('region', { name: 'Your privacy choices' })

/** What the banner does to the page behind it, and how solid its own tint is (1 hides the page). */
const glass = (page: Page) => banner(page).evaluate(node => {
  const { backdropFilter, backgroundColor } = getComputedStyle(node)
  const alpha = /^rgba\(.+,\s*([\d.]+)\)$/.exec(backgroundColor)
  return { backdropFilter, opacity: alpha ? Number(alpha[1]) : 1 }
})

// A first visit: no choice is saved yet, so the banner is up.
test.use({ storageState: { cookies: [], origins: [] } })

test('the cookie banner is frosted glass, and solid where less transparency is asked for', async ({ page }) => {
  await page.goto('/store')
  await expect(banner(page)).toBeVisible()
  const frosted = await glass(page)
  expect(frosted.backdropFilter).toMatch(/blur\(\d+px\)/)
  // The page behind is dimmed as well as blurred, so the words stay clear over a white product card.
  expect(frosted.backdropFilter).toMatch(/brightness\(0?\.\d+\)/)
  expect(frosted.opacity).toBeGreaterThan(.5)
  expect(frosted.opacity).toBeLessThan(.8)

  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await expect.poll(() => glass(page)).toEqual({ backdropFilter: 'none', opacity: 1 })
})
