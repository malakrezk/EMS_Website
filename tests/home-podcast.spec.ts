import { expect, test, type Page } from '@playwright/test'
import { founderInterview } from '../src/config/interviewConfig'

const youtube = /(youtube(-nocookie)?\.com|ytimg\.com)$/

/** The page's requests to YouTube, none of which are let through to it. */
async function watchYouTube(page: Page) {
  const requests: string[] = []
  await page.context().route(url => youtube.test(url.hostname), route => {
    requests.push(route.request().url())
    return route.request().resourceType() === 'image' ? route.abort() : route.fulfill({ contentType: 'text/html', body: '<title>Video</title>' })
  })
  return requests
}

const play = (page: Page) => page.locator('#home-about').getByRole('button', { name: 'Play the featured podcast: Eng. Ahmed El-Zayat on artificial intelligence' })

test('the Home page plays its featured podcast from EMS\'s YouTube channel, and only once play is pressed', async ({ page }) => {
  const requests = await watchYouTube(page)
  await page.goto('/')
  const section = page.locator('#home-about')
  await play(page).scrollIntoViewIfNeeded()
  await expect(section.getByRole('heading', { name: 'Featured Podcast' })).toBeVisible()

  // Before play there is the website's own picture of the episode: no video file of the site's, and nothing from YouTube.
  expect(founderInterview.youtubeId).toBe('_xLHsVvXjvE')
  await expect(play(page).locator('img')).toHaveAttribute('src', '/about-interview-poster.jpg')
  await expect.poll(() => play(page).locator('img').evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  await expect(section.locator('video, iframe')).toHaveCount(0)
  expect(requests).toEqual([])
  const box = await play(page).boundingBox()
  expect((box?.width ?? 0) / (box?.height ?? 1)).toBeCloseTo(16 / 9, 1)

  // Play, by keyboard, brings YouTube's player for that video in its privacy-enhanced form, and the keyboard's focus moves on to it.
  await play(page).focus()
  await page.keyboard.press('Enter')
  const player = section.locator('iframe')
  await expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/_xLHsVvXjvE?autoplay=1&rel=0')
  await expect(player).toHaveAttribute('title', 'Eng. Ahmed El-Zayat featured podcast about artificial intelligence')
  await expect(player).toBeFocused()
  expect(requests.length).toBeGreaterThan(0)

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test.describe('on a first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('the Home page\'s podcast asks before anything is fetched from YouTube', async ({ page }) => {
    const requests = await watchYouTube(page)
    await page.goto('/')
    await play(page).scrollIntoViewIfNeeded()
    await play(page).click()
    const allow = page.locator('#home-about').getByRole('button', { name: 'Allow YouTube videos' })
    await expect(allow).toBeFocused()
    await expect(page.locator('#home-about iframe')).toHaveCount(0)
    expect(requests).toEqual([])
    // The request for permission fits the place the video stands in, down to a small phone.
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const gate = page.locator('#home-about .consent-gate')
      expect(await gate.evaluate(node => node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1), `the request fits at ${width}px`).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }

    await allow.click()
    await expect(page.locator('#home-about iframe[src*="youtube-nocookie.com/embed/_xLHsVvXjvE"]')).toBeFocused()
    expect(requests.length).toBeGreaterThan(0)
  })
})
