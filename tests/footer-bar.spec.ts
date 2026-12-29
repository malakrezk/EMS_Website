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
    // Plain text and an arrow, with no outline drawn round it; the text turns cyan under the pointer.
    await expect(top).toHaveCSS('border-top-width', '0px')
    await expect(top).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    // Points again if the page's smooth scroll was still carrying the button when the pointer arrived.
    await expect(async () => {
      await top.hover()
      await expect(top).toHaveCSS('color', 'rgb(35, 199, 255)', { timeout: 1000 })
    }).toPass()
    await page.mouse.move(0, 0)
    // On wide screens the button still closes the bar at its right-hand end.
    if (width >= 640) {
      const box = await top.boundingBox()
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeGreaterThan(width * .85)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
