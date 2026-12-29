import { expect, test } from '@playwright/test'

for (const width of [1440, 768, 390]) {
  test(`footer keeps its links and contact details at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/about')
    const footer = page.locator('footer.site-footer')
    await footer.scrollIntoViewIfNeeded()

    const navigate = footer.getByRole('navigation', { name: 'Navigate' })
    for (const [label, href] of [['Home', '/'], ['Solutions', '/solutions'], ['Sectors', '/projects'], ['Products', '/store'], ['About', '/about']]) {
      await expect(navigate.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href)
    }
    await expect(navigate.getByRole('link', { name: 'About', exact: true })).toHaveAttribute('aria-current', 'page')
    const solutions = footer.getByRole('navigation', { name: 'Our Solutions' }).getByRole('link')
    await expect(solutions).toHaveText(['BMS', 'SCADA', 'IoT', 'AI', 'Digital Twin', 'Data Center'])
    await expect(solutions.nth(4)).toHaveAttribute('href', '/services/digital-twin')
    await expect(solutions.nth(5)).toHaveAttribute('href', '/industries/data-centers')
    for (const [place, address, tel, flag] of [
      ['New Cairo, Egypt', 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement', '+201202542095', '/flags/egypt.svg'],
      ['Riyadh, Saudi Arabia', 'Ibn Katheer, King Abdulaziz Dist.', '+966534305367', '/flags/saudi-arabia.svg'],
      ['Muscat, Oman', '18 November Street, Authaiba', '+966534305367', '/flags/oman.svg'],
    ]) {
      const office = footer.getByRole('listitem').filter({ has: page.getByRole('heading', { name: place, exact: true }) })
      await expect(office.getByText(address, { exact: true })).toBeVisible()
      await expect(office.locator(`a[href="tel:${tel}"]`)).toBeVisible()
      await expect(office.locator('img')).toHaveAttribute('src', flag)
    }
    // The contact column's email; the social row has its own email button too.
    await expect(footer.getByRole('link', { name: 'Email info@ems-me.com', exact: true })).toHaveAttribute('href', 'mailto:info@ems-me.com')
    await expect(footer.getByRole('link', { name: 'Email info@ems-me.com', exact: true })).toBeVisible()
    await expect(footer.getByText('Saudi Arabia', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    await footer.getByRole('button', { name: 'Back to top' }).click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })
}
