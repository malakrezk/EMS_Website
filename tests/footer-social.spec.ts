import { expect, test } from '@playwright/test'
import { socialProfiles, type SocialPlatform } from '../src/config/socialConfig'

/** Each logo's own colour, which it reveals under the pointer and on keyboard focus. */
const brandColours: Record<SocialPlatform, string> = {
  linkedin: 'rgb(10, 102, 194)',
  facebook: 'rgb(24, 119, 242)',
  instagram: 'rgb(228, 64, 95)',
  youtube: 'rgb(255, 0, 0)',
  email: 'rgb(35, 199, 255)',
}
/** Every logo's colour at rest. */
const silver = 'rgba(222, 234, 246, 0.8)'

for (const width of [1440, 390]) {
  test(`footer shows the social logos in silver, their colours on hover, and links only EMS's confirmed accounts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer.getByRole('heading', { name: 'Connect with us' })).toBeVisible()
    const items = footer.getByRole('list', { name: 'Connect with us' }).getByRole('listitem')
    await expect(items).toHaveCount(socialProfiles.length)
    expect(socialProfiles.map(({ platform }) => platform)).toEqual(['linkedin', 'facebook', 'instagram', 'youtube', 'email'])
    for (const [index, { platform, label, href }] of socialProfiles.entries()) {
      const item = items.nth(index)
      const button = item.locator('.site-footer-social')
      await expect(button).toHaveAttribute('data-platform', platform)
      await expect(button).toHaveCSS('color', silver)
      const box = await button.boundingBox()
      expect(Math.round(box?.width ?? 0)).toBe(44)
      expect(Math.round(box?.height ?? 0)).toBe(44)
      // Its name shows in a tooltip under the pointer.
      const tip = button.locator('.site-footer-social-tip')
      await expect(tip).toHaveText(label)
      await expect(tip).toHaveCSS('opacity', '0')
      await button.hover()
      await expect(tip).toHaveCSS('opacity', '1')
      await expect(button).toHaveCSS('color', brandColours[platform])
      await page.mouse.move(0, 0)
      await expect(button).toHaveCSS('color', silver)
      if (!href) {
        // No confirmed account yet: the logo is named, but it is not a link to anywhere.
        await expect(item.getByRole('link')).toHaveCount(0)
        await expect(item.getByRole('img', { name: label, exact: true })).toBeVisible()
        continue
      }
      const link = item.getByRole('link')
      await expect(link).toHaveAttribute('href', href)
      if (platform === 'email') {
        await expect(link).toHaveAttribute('href', 'mailto:info@ems-me.com')
        await expect(link).not.toHaveAttribute('target', /.+/)
        await expect(link).toHaveAccessibleName('Email EMS at info@ems-me.com')
      } else {
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
        await expect(link).toHaveAccessibleName(`EMS on ${label} (opens in a new tab)`)
      }
      // On keyboard focus the round button shows its colour and its name.
      await link.focus()
      await expect(tip).toHaveCSS('opacity', '1')
      await expect(link).toHaveCSS('color', brandColours[platform])
      await expect(link).toHaveCSS('border-radius', '50%')
      await link.blur()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
