import { expect, test } from '@playwright/test'

const sectors = ['Data Center', 'Water Infrastructure', 'Hospital', 'Residential Compounds', 'Industrial Facilities', 'Mobile Applications']

test('every sector card on the Home page shows its own picture before its video has arrived', async ({ page }) => {
  // No video is let through: the cards are seen as they stand on a slow connection, before any video has arrived.
  await page.route(url => /\.mp4$/i.test(url.pathname), route => route.abort())
  await page.goto('/')
  const cards = page.locator('#home-case-studies .home-case-card')
  await expect(cards.locator('h3')).toHaveText(sectors)

  for (const [index, sector] of sectors.entries()) {
    const card = cards.nth(index)
    await card.scrollIntoViewIfNeeded()
    // The card's picture is a file of the website's own, there at once: not a frame waited for from the video, and not another site's.
    const poster = await card.locator('video').getAttribute('poster')
    expect(poster, `${sector} has a picture of its own`).toMatch(/^\/[^/].*\.(webp|jpe?g|png)$/)
    const width = await page.evaluate(source => new Promise<number>(resolve => {
      const image = new Image()
      image.onload = () => resolve(image.naturalWidth)
      image.onerror = () => resolve(0)
      image.src = source
    }), poster as string)
    expect(width, `${sector}'s picture loads`).toBeGreaterThan(0)
    // The blurred picture that fills the card behind it is the website's own as well.
    const backdrop = card.locator('.home-case-backdrop')
    await expect(backdrop).toHaveAttribute('src', /^\/[^/]/)
    await expect.poll(() => backdrop.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0), { message: `${sector}'s backdrop loads` }).toBe(true)
    // The play button waits on the picture.
    await expect(card.getByRole('button', { name: `Play ${sector} video` })).toBeVisible()
  }

  // The two cards that used to wait for their video: each now has a frame of that video, kept as a picture.
  await expect(cards.nth(2).locator('video')).toHaveAttribute('poster', '/smart-hospital-monitoring-poster.webp')
  await expect(cards.nth(2).locator('.home-case-backdrop')).toHaveAttribute('src', '/smart-hospital-monitoring-poster.webp')
  await expect(cards.nth(5).locator('video')).toHaveAttribute('poster', '/mobile-app-video-poster.webp')
})

test('a sector card that has its own picture still plays its video under the pointer and returns to the picture after', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('#home-case-studies .home-case-card').nth(2)
  await card.scrollIntoViewIfNeeded()
  const video = card.locator('video')
  await expect(video).toHaveAttribute('src', '/smart-hospital-monitoring.mp4')
  await expect(video).toHaveAttribute('poster', '/smart-hospital-monitoring-poster.webp')
  // The pointer over the card plays its video.
  await page.mouse.move(0, 0)
  await card.getByRole('button', { name: 'Play Hospital video' }).hover()
  await expect.poll(() => video.evaluate(node => node instanceof HTMLVideoElement && !node.paused && node.currentTime > 0), { timeout: 30000 }).toBe(true)
  await expect(card.getByRole('button', { name: 'Pause Hospital video' })).toBeVisible()
  // The pointer gone, the picture is back: the video is stopped at its start, where its poster shows.
  await page.mouse.move(0, 0)
  await expect.poll(() => video.evaluate(node => node instanceof HTMLVideoElement && node.paused && node.currentTime === 0)).toBe(true)
  await expect(card.getByRole('button', { name: 'Play Hospital video' })).toBeVisible()
})
