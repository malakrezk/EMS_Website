import { expect, test } from '@playwright/test'

test('footer description ends with digital twins and data centers, not robotics', async ({ page }) => {
  await page.goto('/about')
  const footer = page.locator('footer')
  await footer.scrollIntoViewIfNeeded()
  await expect(footer.getByText('Connected building and infrastructure operations through BMS, SCADA, IoT, AI, digital twins and data centers.', { exact: true })).toBeVisible()
  await expect(footer).not.toContainText('robotics')
})
