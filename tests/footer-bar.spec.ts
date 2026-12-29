import { expect, test } from '@playwright/test'

for (const width of [1440, 390]) {
  test(`footer bar keeps the copyright and Back to top without the ZETA line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer.getByText(/^© \d{4} EMS Engineering Management Systems\.$/)).toBeVisible()
    await expect(footer).not.toContainText('ZETA connected operations platform')
    const top = footer.getByRole('button', { name: 'Back to top' })
    await expect(top).toBeVisible()
    // On wide screens the button still closes the bar at its right-hand end.
    if (width >= 640) {
      const box = await top.boundingBox()
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeGreaterThan(width * .85)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
