import { expect, test } from '@playwright/test'

test('the footer and the About page name the three countries EMS works in', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('footer .site-footer-office-place')).toHaveText(['New Cairo, Egypt', 'Riyadh, Saudi Arabia', 'Muscat, Oman'])
  await page.goto('/about')
  const main = page.locator('main')
  await expect(main).toContainText('Oman')
  await expect(main).not.toContainText('Kuwait')
  await expect(main).not.toContainText('United Arab Emirates')
})
