import { expect, test, type Page } from '@playwright/test'
import { founderInterview } from '../src/config/interviewConfig'

const youtube = /(youtube(-nocookie)?\.com|ytimg\.com)$/
const cyan = 'rgb(35, 199, 255)'

/** The page's requests to YouTube, none of which are let through to it. */
async function watchYouTube(page: Page) {
  const requests: string[] = []
  await page.context().route(url => youtube.test(url.hostname), route => {
    requests.push(route.request().url())
    return route.request().resourceType() === 'image' ? route.abort() : route.fulfill({ contentType: 'text/html', body: '<title>Video</title><script>window.heard = []; addEventListener("message", event => window.heard.push(JSON.parse(event.data)))</script>' })
  })
  return requests
}

const leadership = (page: Page) => page.getByRole('region', { name: 'The Vision Behind EMS.' })
/** What the page has told the player standing in for YouTube's, in order. */
const heard = (page: Page) => page.frames().find(frame => frame.url().includes('youtube-nocookie.com'))?.evaluate(() => (window as unknown as { heard: { event: string, func?: string, args?: unknown[] }[] }).heard) ?? Promise.resolve([])
const play = (page: Page) => leadership(page).getByRole('button', { name: 'Play interview: How Artificial Intelligence Is Improving Our Lives' })
/** Where a part of the block stands on the screen. */
const box = (page: Page, part: string) => leadership(page).locator(part).evaluate(node => {
  const { top, right, bottom, left, width, height } = node.getBoundingClientRect()
  return { top, right, bottom, left, width, height }
})

test('the Home page presents the founder on the left as a framed portrait, with his profiles as small icons, and his interview on the right', async ({ page }) => {
  await page.goto('/')
  const section = leadership(page)
  await section.scrollIntoViewIfNeeded()
  await expect(section.locator('.home-leader-eyebrow')).toHaveText('Our Leadership')
  await expect(section.getByRole('heading', { level: 3 })).toHaveText('The Vision Behind EMS.')
  await expect(section.getByRole('heading', { level: 3 })).toHaveCSS('font-family', /Playfair Display/)

  // The genuine photograph, in an upright rectangle with nearly square corners: no circle and no badge over it.
  const portrait = section.getByRole('img', { name: 'Eng. Ahmed El-Zayat, CEO and Founder of EMS' })
  await expect(portrait).toHaveAttribute('src', '/ahmed-elzayat.jpeg')
  await expect.poll(() => portrait.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  const frame = await section.locator('.home-leader-portrait').evaluate(figure => {
    const { width, height } = figure.getBoundingClientRect()
    const style = getComputedStyle(figure)
    return { upright: height > width * 1.15, radius: parseFloat(style.borderRadius), words: figure.textContent }
  })
  expect(frame).toEqual({ upright: true, radius: 2, words: '' })
  // The portrait and the interview stand in the same frame: a narrow mat inside a hairline, two opposite corners marked in cyan.
  const frames = await section.locator('.home-leader-frame').evaluateAll(all => all.map(node => {
    const style = getComputedStyle(node), first = getComputedStyle(node, '::before'), last = getComputedStyle(node, '::after')
    return { mat: style.paddingTop, line: style.borderTopWidth, radius: style.borderRadius, corners: [first.borderTopColor, first.borderLeftWidth, last.borderBottomColor, last.borderRightWidth].join(' ') }
  }))
  expect(frames).toHaveLength(2)
  expect(frames[0]).toEqual({ mat: '8px', line: '1px', radius: '6px', corners: `${cyan} 2px ${cyan} 2px` })
  expect(frames[1]).toEqual(frames[0])
  for (const gone of ['Meet the visionary', 'CEO & Founder', 'View Facebook Profile', 'Connect on LinkedIn', 'Featured Podcast']) await expect(page.locator('#home-about')).not.toContainText(gone)

  // His name in the heading face, his title in cyan under it, and the biography as one short paragraph of what the site already said.
  const name = section.getByRole('heading', { name: 'Eng. Ahmed El-Zayat', exact: true })
  await expect(name).toHaveCSS('font-family', /Playfair Display/)
  const role = section.locator('.home-leader-role')
  await expect(role).toHaveText('Founder & Chief Executive Officer')
  await expect(role).toHaveCSS('color', cyan)
  expect(await name.evaluate((heading, title) => parseFloat(getComputedStyle(heading).fontSize) / parseFloat(getComputedStyle(document.querySelector(title) as Element).fontSize), '.home-leader-role')).toBeGreaterThan(2)
  const biography = section.locator('.home-leader-bio')
  await expect(biography).toHaveCount(1)
  for (const kept of ['over 15 years of experience in IoT and AI technologies', 'led EMS to become a pioneer in smart infrastructure', 'transform how organizations operate through innovative technology integration']) await expect(biography).toContainText(kept)
  // Shorter than the 36 words it was.
  expect(((await biography.textContent()) ?? '').trim().split(/\s+/).length).toBeLessThan(36)

  // His two profiles, where the large buttons led, now as round icons a finger can still press.
  const profiles = section.getByRole('list', { name: 'Eng. Ahmed El-Zayat profiles' }).getByRole('link')
  await expect(profiles).toHaveCount(2)
  await expect(section.getByRole('link', { name: 'Eng. Ahmed El-Zayat on Facebook (opens in a new tab)' })).toHaveAttribute('href', 'https://www.facebook.com/share/1LkNgGndZa/?mibextid=wwXIfr')
  await expect(section.getByRole('link', { name: 'Eng. Ahmed El-Zayat on LinkedIn (opens in a new tab)' })).toHaveAttribute('href', 'https://eg.linkedin.com/in/ahmed-elzayat-a8325b41')
  for (const profile of await profiles.all()) {
    await expect(profile).toHaveAttribute('target', '_blank')
    await expect(profile).toHaveAttribute('rel', 'noreferrer')
    await expect(profile).toHaveText('')
    const size = await profile.boundingBox()
    expect([Math.round(size?.width ?? 0), Math.round(size?.height ?? 0)]).toEqual([44, 44])
    expect(await profile.locator('svg').evaluate(icon => icon.getBoundingClientRect().width)).toBeLessThanOrEqual(18)
  }

  // On a wide screen the founder stands on the left, his portrait over his words, and the interview on the right, the larger of the two
  // and level with him. On a tablet the portrait stands beside the words and the interview runs across under both; on a phone they stand
  // one under another. The page never grows wider than the screen.
  const parts = async () => ({ portrait: await box(page, '.home-leader-frame.is-portrait'), profile: await box(page, '.home-leader-profile'), founder: await box(page, '.home-leader-founder'), interview: await box(page, '.home-leader-interview'), video: await box(page, '.home-leader-media') })
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    const at = await parts()
    expect(at.founder.right, `the founder is on the left at ${width}px`).toBeLessThan(at.interview.left)
    expect(at.profile.top).toBeGreaterThan(at.portrait.bottom)
    expect(at.portrait.left).toBeCloseTo(at.profile.left, 0)
    expect(at.video.width, `the video is the larger picture at ${width}px`).toBeGreaterThan(at.portrait.width * 2)
    expect(at.interview.width).toBeGreaterThan(at.founder.width)
    expect(Math.abs((at.founder.top + at.founder.bottom) / 2 - (at.interview.top + at.interview.bottom) / 2)).toBeLessThanOrEqual(2)
  }
  await page.setViewportSize({ width: 768, height: 1024 })
  let at = await parts()
  expect(at.portrait.right).toBeLessThan(at.profile.left)
  expect(at.interview.left).toBeCloseTo(at.founder.left, 0)
  expect(at.interview.top).toBeGreaterThan(at.founder.bottom)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    at = await parts()
    expect(at.profile.top).toBeGreaterThan(at.portrait.bottom)
    expect(at.interview.top).toBeGreaterThan(at.profile.bottom)
    expect(at.video.width).toBeGreaterThan(at.portrait.width)
  }
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `fits at ${width}px`).toBe(true)
  }
})

test('the Home page shows the founder\'s interview under one central play button, and plays it from YouTube, aloud, only once that is pressed', async ({ page }) => {
  const requests = await watchYouTube(page)
  await page.goto('/')
  const section = leadership(page)
  await play(page).scrollIntoViewIfNeeded()
  // What it is called is what its publisher says of it: an interview, eleven minutes, in Arabic. Nothing calls it television.
  await expect(section.locator('.home-leader-tag')).toHaveText('Featured Interview')
  await expect(section.getByRole('heading', { level: 4, name: 'How Artificial Intelligence Is Improving Our Lives' })).toBeVisible()
  await expect(section.getByRole('list', { name: 'About this interview' }).getByRole('listitem')).toHaveText(['11 min', 'In Arabic'])
  await expect(section).not.toContainText(/television|TV\b/i)

  // Before play there is one picture, the website's own copy of a frame of the interview: no player, no controls, nothing from YouTube.
  expect(founderInterview.youtubeId).toBe('_xLHsVvXjvE')
  const picture = play(page).locator('img')
  await expect(picture).toHaveAttribute('src', '/about-interview-poster.jpg')
  await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth >= 1280)).toBe(true)
  await expect(section.locator('video, iframe')).toHaveCount(0)
  expect(requests).toEqual([])
  const poster = await play(page).boundingBox()
  expect((poster?.width ?? 0) / (poster?.height ?? 1)).toBeCloseTo(16 / 9, 1)
  // The play button stands alone in the middle of the picture, large enough for a finger, and with reduced motion it keeps still.
  const button = await box(page, '.youtube-video-play')
  expect(Math.abs((button.left + button.right) / 2 - ((poster?.x ?? 0) + (poster?.width ?? 0) / 2))).toBeLessThanOrEqual(1)
  expect(Math.abs((button.top + button.bottom) / 2 - ((poster?.y ?? 0) + (poster?.height ?? 0) / 2))).toBeLessThanOrEqual(1)
  expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(48)
  await expect(section.locator('.youtube-video-hint')).toBeHidden()
  await play(page).hover()
  await expect(section.locator('.youtube-video-play')).toHaveCSS('transform', 'none')

  // Play, by keyboard, brings YouTube's player for that video, with its own playback and sound controls, and focus moves on to it.
  await play(page).focus()
  await page.keyboard.press('Enter')
  const player = section.locator('iframe')
  await expect(player).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/_xLHsVvXjvE?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(new URL(page.url()).origin)}`)
  await expect(player).toHaveAttribute('title', 'Eng. Ahmed El-Zayat featured interview: How Artificial Intelligence Is Improving Our Lives')
  await expect(player).toHaveAttribute('allowfullscreen', '')
  await expect(player).toBeFocused()
  expect(await player.getAttribute('src')).not.toMatch(/controls=0|mute=1/)
  expect(requests.length).toBeGreaterThan(0)
  // Play was pressed, so the player is told to play with its sound on, whatever mute YouTube remembers from before: as its frame loads,
  // and again when it says that it is ready.
  const aloud = [{ event: 'command', func: 'unMute', args: [] }, { event: 'command', func: 'setVolume', args: [100] }, { event: 'command', func: 'playVideo', args: [] }]
  await expect.poll(() => heard(page)).toEqual([{ event: 'listening', id: '_xLHsVvXjvE', channel: 'widget' }, ...aloud])
  await page.frames().find(frame => frame.url().includes('youtube-nocookie.com'))?.evaluate(() => parent.postMessage(JSON.stringify({ event: 'onReady', id: '_xLHsVvXjvE' }), '*'))
  await expect.poll(async () => (await heard(page)).slice(4)).toEqual(aloud)
  // The player stands where the picture stood, at its size.
  const playing = await player.boundingBox()
  expect(Math.round(playing?.width ?? 0)).toBe(Math.round(poster?.width ?? 1))
  expect(Math.round(playing?.height ?? 0)).toBe(Math.round(poster?.height ?? 1))
})

test.describe('on a first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('the founder\'s interview asks before anything is fetched from YouTube', async ({ page }) => {
    const requests = await watchYouTube(page)
    await page.goto('/')
    await play(page).scrollIntoViewIfNeeded()
    await play(page).click()
    const allow = leadership(page).getByRole('button', { name: 'Allow YouTube videos' })
    await expect(allow).toBeFocused()
    await expect(leadership(page).locator('iframe')).toHaveCount(0)
    expect(requests).toEqual([])
    // The request for permission fits the place the video stands in, at every layout.
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const gate = leadership(page).locator('.consent-gate')
      expect(await gate.evaluate(node => node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1), `the request fits at ${width}px`).toBe(true)
      expect(await gate.getByRole('button').evaluateAll(all => all.every(button => button.getBoundingClientRect().height >= 40))).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }

    await allow.click()
    await expect(leadership(page).locator('iframe[src*="youtube-nocookie.com/embed/_xLHsVvXjvE"]')).toBeFocused()
    expect(requests.length).toBeGreaterThan(0)
  })
})

test('with motion, the founder\'s portrait is unmasked, the words arrive in turn and the buttons answer the pointer', async ({ page }) => {
  await watchYouTube(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const section = leadership(page)
  await expect(section).toBeAttached()
  const covering = (part: string) => section.locator(part).evaluate(node => getComputedStyle(node).clipPath)
  const shown = () => section.locator('.home-leader-eyebrow, .home-leader-title, .home-leader-name, .home-leader-role, .home-leader-bio, .home-leader-links, .home-leader-media, .home-leader-tag, .home-leader-interview-title, .home-leader-meta').evaluateAll(all => all.map(node => getComputedStyle(node).opacity))

  // Far below the first screen nothing of it shows yet: the portrait is masked from the top down, the interview's picture from the side.
  expect(await covering('.home-leader-portrait')).toMatch(/^inset\(0(%|px)? 0(%|px)? 100%( 0(%|px)?)?\)$/)
  expect(await covering('.home-leader-media')).toMatch(/^inset\(0(%|px)? 100% 0(%|px)?( 0(%|px)?)?\)$/)
  expect(new Set(await shown())).toEqual(new Set(['0']))

  // What has not arrived is only unseen: a profile link takes the keyboard's focus, which brings the block into view.
  const linkedin = section.getByRole('link', { name: 'Eng. Ahmed El-Zayat on LinkedIn (opens in a new tab)' })
  await linkedin.focus()
  await expect(linkedin).toBeFocused()
  // Each part arrives as it comes into view, so the block is read from its heading down to the interview. The sections above are still
  // taking their places as they load, so it is read again until everything has arrived.
  await expect(async () => {
    for (const part of ['.home-leader-head', '.home-leader-founder', '.home-leader-interview']) {
      await section.locator(part).evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await page.waitForTimeout(200)
    }
    for (const part of ['.home-leader-portrait', '.home-leader-media']) expect(await covering(part)).toMatch(/^(none|inset\(0(%|px)?( 0(%|px)?){0,3}\))$/)
    expect(new Set(await shown())).toEqual(new Set(['1']))
  }).toPass({ timeout: 20000 })

  // The photograph travels in its frame by a little, and is never scaled.
  const drift = await section.locator('.home-leader-portrait img').evaluate(image => {
    const matrix = new DOMMatrix(getComputedStyle(image).transform)
    return { share: Math.abs(matrix.m42) / image.getBoundingClientRect().height, scale: [matrix.a, matrix.d], sideways: matrix.m41 }
  })
  expect(drift.share).toBeLessThanOrEqual(.03)
  expect(drift).toMatchObject({ scale: [1, 1], sideways: 0 })

  // Under the pointer the play button grows a little while a ring leaves it, and a profile icon lifts and takes the accent colour.
  await page.mouse.move(0, 0)
  await play(page).hover()
  const button = section.locator('.youtube-video-play')
  await expect.poll(() => button.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).a)).toBeCloseTo(1.06, 2)
  expect(await button.evaluate(node => getComputedStyle(node, '::after').animationName)).toBe('youtube-video-ring')
  await linkedin.hover()
  await expect.poll(() => linkedin.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42)).toBeCloseTo(-2, 1)
  await expect(linkedin).toHaveCSS('color', cyan)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
