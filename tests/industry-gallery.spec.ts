import { expect, test, type Page } from '@playwright/test'

const cards = (page: Page) => page.locator('section', { has: page.getByRole('heading', { name: 'Engineering in context' }) }).locator('article img')

test('the Data Centers page shows data center pictures in Engineering in context', async ({ page }) => {
  await page.goto('/industries/data-centers')
  const images = cards(page)
  await expect(images).toHaveCount(3)
  await expect(images.nth(1)).toHaveAttribute('src', '/data-center-network-switch.webp')
  await expect(images.nth(1)).toHaveAttribute('alt', /data center rack/)
  await expect(images.nth(2)).toHaveAttribute('src', '/data-center-server-room.webp')
  await expect(images.nth(2)).toHaveAttribute('alt', /server racks in a data center/)
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate(element => element instanceof HTMLImageElement && element.complete && element.naturalWidth > 0)).toBe(true)
  }
})

test('other sector pages keep the shared Engineering in context pictures', async ({ page }) => {
  await page.goto('/industries/hospitals')
  const images = cards(page)
  await expect(images).toHaveCount(3)
  await expect(images.nth(1)).toHaveAttribute('src', /images\.unsplash\.com\/photo-1497366754035/)
  await expect(images.nth(2)).toHaveAttribute('src', /images\.unsplash\.com\/photo-1581092918056/)
})
