import { expect, test } from '@playwright/test'
import { socialProfiles } from '../src/config/socialConfig'

for (const width of [1440, 390]) {
  test(`footer connects to EMS's own accounts only at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer.getByRole('heading', { name: 'Connect with us' })).toBeVisible()
    const links = footer.getByRole('list', { name: 'Connect with us' }).getByRole('link')
    await expect(links).toHaveCount(socialProfiles.length)
    for (const [index, { platform, label, href }] of socialProfiles.entries()) {
      const link = links.nth(index)
      await expect(link).toHaveAttribute('href', href)
      await expect(link).toHaveAttribute('data-platform', platform)
      if (platform === 'email') {
        await expect(link).toHaveAttribute('href', 'mailto:info@ems-me.com')
        await expect(link).not.toHaveAttribute('target', /.+/)
        await expect(link).toHaveAccessibleName('Email EMS at info@ems-me.com')
      } else {
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
        await expect(link).toHaveAccessibleName(`EMS on ${label} (opens in a new tab)`)
      }
      const box = await link.boundingBox()
      expect(Math.round(box?.width ?? 0)).toBe(44)
      expect(Math.round(box?.height ?? 0)).toBe(44)
      // Its name shows in a tooltip under the pointer and on keyboard focus.
      const tip = link.locator('.site-footer-social-tip')
      await expect(tip).toHaveText(label)
      await expect(tip).toHaveCSS('opacity', '0')
      await link.hover()
      await expect(tip).toHaveCSS('opacity', '1')
      if (platform === 'email') await expect(link).toHaveCSS('color', 'rgb(35, 199, 255)')
      await page.mouse.move(0, 0)
      await link.focus()
      await expect(tip).toHaveCSS('opacity', '1')
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
