import { expect, test } from '@playwright/test'

for (const width of [1440, 768, 390]) {
  test(`the Contact page lists the same three offices as the footer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/contact', { waitUntil: 'domcontentloaded' })
    const list = page.getByRole('main').getByRole('list', { name: 'Our offices' })
    await list.scrollIntoViewIfNeeded()
    await expect(list.getByRole('listitem')).toHaveCount(3)
    for (const [place, address, tel, flag] of [
      ['New Cairo, Egypt', 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', '+201202542095', '/flags/egypt.svg'],
      ['Riyadh, Saudi Arabia', 'Ibn Katheer, King Abdulaziz Dist.', '+966534305367', '/flags/saudi-arabia.svg'],
      ['Muscat, Oman', '18 November Street, Authaiba', '+966534305367', '/flags/oman.svg'],
    ]) {
      // The footer lists its offices in the same way, so one check serves both.
      for (const area of [list, page.locator('.site-footer-offices')]) {
        const office = area.getByRole('listitem').filter({ has: page.getByRole('heading', { name: place, exact: true }) })
        await expect(office.getByText(address, { exact: true })).toBeVisible()
        await expect(office.locator(`a[href="tel:${tel}"]`)).toBeVisible()
        await expect(office.locator('img')).toHaveAttribute('src', flag)
      }
      await expect(page.locator('aside').getByText(place, { exact: true })).toBeVisible()
    }
    await expect(page.locator('body')).not.toContainText('Villa 17')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
