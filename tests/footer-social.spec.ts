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
/** Where each platform's link may lead: EMS's own page on that platform, never a personal profile. */
const officialPages: Record<Exclude<SocialPlatform, 'email'>, RegExp> = {
  linkedin: /^https:\/\/www\.linkedin\.com\/company\/[\w-]+\/$/,
  facebook: /^https:\/\/www\.facebook\.com\/[\w.-]+\/?$/,
  instagram: /^https:\/\/www\.instagram\.com\/[\w.-]+\/?$/,
  youtube: /^https:\/\/www\.youtube\.com\/@[\w.-]+\/?$/,
}

for (const width of [1440, 390]) {
  test(`footer shows the social logos in silver, their colours on hover, and links only EMS's confirmed accounts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer.getByRole('heading', { name: 'Follow us' })).toBeVisible()
    const items = footer.getByRole('list', { name: 'Follow us' }).getByRole('listitem')
    await expect(items).toHaveCount(socialProfiles.length)
    expect(socialProfiles.map(({ platform }) => platform)).toEqual(['linkedin', 'facebook', 'instagram', 'youtube', 'email'])
    // EMS's LinkedIn company page, which EMS gave on 29 December 2026.
    await expect(footer.getByRole('link', { name: 'EMS on LinkedIn (opens in a new tab)', exact: true }))
      .toHaveAttribute('href', 'https://www.linkedin.com/company/engineering-management-system-ems/')
    // EMS's YouTube channel: the one that publishes the founder's interview the site shows.
    await expect(footer.getByRole('link', { name: 'EMS on YouTube (opens in a new tab)', exact: true })).toHaveAttribute('href', 'https://www.youtube.com/@EMS-Technology')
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
      // Points again if the page's smooth scroll was still carrying the button when the pointer arrived.
      await expect(async () => {
        await button.hover()
        await expect(tip).toHaveCSS('opacity', '1', { timeout: 1000 })
      }).toPass()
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
        expect(href).toMatch(officialPages[platform])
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
