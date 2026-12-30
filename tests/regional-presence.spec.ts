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

test('the homepage tells EMS\'s start in Egypt and writes the founder\'s name as the About page does', async ({ page }) => {
  await page.goto('/')
  const about = page.locator('#home-about')
  await about.scrollIntoViewIfNeeded()
  const steps = about.getByRole('list', { name: 'How EMS has grown' }).getByRole('listitem')
  await expect(steps.locator('h3')).toHaveText(['Established in Egypt', 'Expanded in Saudi Arabia', 'Expanded in Oman'])
  await expect(steps.first()).toContainText('In Egypt since 2016 as an MEP contracting firm.')
  await expect(about).not.toContainText('Founded in Egypt')
  await expect(about.getByRole('heading', { name: 'Eng. Ahmed El-Zayat' })).toBeVisible()
  await expect(about.getByRole('img', { name: 'Eng. Ahmed El-Zayat, CEO and Founder of EMS' })).toBeVisible()
  await expect(about).not.toContainText('Engineer Ahmed')
  expect(await about.evaluate(section => /Elzayat/.test(section.innerHTML.replace(/href="[^"]*"|src="[^"]*"/g, '')))).toBe(false)
})
