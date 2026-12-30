import { expect, test, type Page } from '@playwright/test'
import { founderInterview } from '../src/config/interviewConfig'
import { CONSENT_STORAGE_KEY } from './consent'

const youtube = /(youtube(-nocookie)?\.com|ytimg\.com)$/
const cyan = 'rgb(35, 199, 255)'
const quietCyan = 'rgba(35, 199, 255, 0.9)'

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
const savedChoice = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) || 'null')?.choices ?? null, CONSENT_STORAGE_KEY)
const banner = (page: Page) => page.getByRole('region', { name: 'Your privacy choices' })
const play = (page: Page) => leadership(page).getByRole('button', { name: 'Play interview: How Artificial Intelligence Is Improving Our Lives' })
/** Where a part of the block stands on the screen. */
const box = (page: Page, part: string) => leadership(page).locator(part).evaluate(node => {
  const { top, right, bottom, left, width, height } = node.getBoundingClientRect()
  return { top, right, bottom, left, width, height }
})

test('the Home page presents its leadership as one compact band: the founder\'s portrait, his words and his interview level with one another', async ({ page }) => {
  await page.goto('/')
  const section = leadership(page)
  await section.scrollIntoViewIfNeeded()
  await expect(section.locator('.home-leader-eyebrow')).toHaveText('Our Leadership')
  await expect(section.getByRole('heading', { level: 3 })).toHaveText('The Vision Behind EMS.')
  await expect(section.getByRole('heading', { level: 3 })).toHaveCSS('font-family', /Playfair Display/)
  // The introduction stands in the middle of the page, over a band of the site's dark navy that runs from edge to edge.
  await expect(section.locator('.home-leader-head')).toHaveCSS('text-align', 'center')
  const heading = await box(page, '.home-leader-title')
  expect(Math.abs((heading.left + heading.right) / 2 - (page.viewportSize()?.width ?? 0) / 2)).toBeLessThanOrEqual(8)
  const band = await section.evaluate(node => {
    const style = getComputedStyle(node, '::before')
    return { paint: style.backgroundImage, wide: Math.round(parseFloat(style.width)) >= document.documentElement.clientWidth, own: getComputedStyle(node).backgroundImage }
  })
  expect(band.paint).toContain('rgb(3, 8, 22)')
  expect(band.paint).toContain('rgb(7, 23, 51)')
  expect(band).toMatchObject({ wide: true, own: 'none' })

  // The genuine photograph, in an upright rectangle with nearly square corners: no circle and no badge over it.
  const portrait = section.getByRole('img', { name: 'Eng. Ahmed El-Zayat, CEO and Founder of EMS' })
  await expect(portrait).toHaveAttribute('src', '/ahmed-elzayat.jpeg')
  await expect.poll(() => portrait.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  const frame = await section.locator('.home-leader-portrait').evaluate(figure => {
    const { width, height } = figure.getBoundingClientRect()
    const style = getComputedStyle(figure)
    return { upright: height > width * 1.15, radius: parseFloat(style.borderRadius), words: figure.textContent }
  })
  expect(frame).toEqual({ upright: true, radius: 4, words: '' })
  // The frame is four wide to five high at every width, and the photograph is not cut close: its whole width shows, so nothing is taken
  // from the sides of his face, and no more than a fortieth of it is hidden above the frame, which is less than the room over his hair.
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const shown = await portrait.evaluate(image => {
      const picture = image as HTMLImageElement
      const [own, place] = [picture.getBoundingClientRect(), (picture.parentElement as Element).getBoundingClientRect()]
      // How much of the photograph's own width the picture's box shows, and how much of its height stands above the frame.
      const scale = Math.max(own.width / picture.naturalWidth, own.height / picture.naturalHeight)
      return { shape: place.width / place.height, widthShown: Math.min(1, own.width / (picture.naturalWidth * scale)), above: (place.top - own.top) / own.height, covered: own.top <= place.top + .5 && own.bottom >= place.bottom - .5 }
    })
    expect(shown.shape, `four to five at ${width}px`).toBeCloseTo(.8, 2)
    expect(shown.widthShown, `the whole width of the photograph at ${width}px`).toBeGreaterThanOrEqual(.995)
    expect(shown.above, `his hair is not cut at ${width}px`).toBeLessThanOrEqual(.025)
    expect(shown.covered, `the photograph fills its frame at ${width}px`).toBe(true)
  }
  // The pictures stand bare: no mat, no border, no corner marks, no shadow or glow.
  await expect(section.locator('.home-leader-frame')).toHaveCount(0)
  const bare = await section.locator('.home-leader-portrait, .home-leader-media').evaluateAll(all => all.map(node => {
    const style = getComputedStyle(node)
    return [style.borderTopWidth, style.paddingTop, style.boxShadow, getComputedStyle(node, '::before').content, getComputedStyle(node, '::after').content, getComputedStyle(node.parentElement as Element, '::before').content].join(' ')
  }))
  expect(bare).toEqual(['0px 0px none none none none', '0px 0px none none none none'])
  for (const gone of ['Meet the visionary', 'CEO & Founder', 'View Facebook Profile', 'Connect on LinkedIn', 'Featured Podcast']) await expect(page.locator('#home-about')).not.toContainText(gone)

  // His name in the heading face, his title in cyan under it, and the biography as one short paragraph of what the site already said.
  const name = section.getByRole('heading', { name: 'Eng. Ahmed El-Zayat', exact: true })
  await expect(name).toHaveCSS('font-family', /Playfair Display/)
  const role = section.locator('.home-leader-role')
  await expect(role).toHaveText('Founder & Chief Executive Officer')
  await expect(role).toHaveCSS('color', quietCyan)
  expect(await name.evaluate((heading, title) => parseFloat(getComputedStyle(heading).fontSize) / parseFloat(getComputedStyle(document.querySelector(title) as Element).fontSize), '.home-leader-role')).toBeGreaterThan(2)
  const biography = section.locator('.home-leader-bio')
  await expect(biography).toHaveCount(1)
  await expect(biography).toHaveText('With over 15 years of experience in AI and IoT, Eng. Ahmed El-Zayat leads EMS in shaping the future of intelligent infrastructure through engineering and innovation.')
  // One sentence, shorter than the 36 words the block began with, and on a wide screen no more than four lines.
  expect(((await biography.textContent()) ?? '').trim().split(/\s+/).length).toBeLessThan(30)
  await page.setViewportSize({ width: 1440, height: 900 })
  expect(await biography.evaluate(text => Math.round(text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight)))).toBeLessThanOrEqual(4)
  // The name is never broken at its hyphen, in the heading or in the sentence under it.
  await expect(biography.locator('.whitespace-nowrap')).toHaveText(['El-Zayat'])
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await name.locator('.whitespace-nowrap').evaluateAll(words => words.map(word => word.getClientRects().length)), `the name's words stay whole at ${width}px`).toEqual([1, 1, 1])
    expect(await biography.locator('.whitespace-nowrap').evaluate(word => word.getClientRects().length), `the surname stays whole in the sentence at ${width}px`).toBe(1)
  }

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

  // On a wide screen one row, read from the left: portrait, words, interview. The portrait and the interview's picture are one height
  // and share a top and a bottom, with the interview's words under its picture. The founder's words are spread between the two
  // pictures over their height: the name a little under their top, the title, the biography and the profiles each further from the one
  // before, and the profiles' logos standing on the line of the pictures' foot. Where the column is narrow and the words are the
  // taller, the spaces close up and the words carry on below. The video is the larger picture without being the whole block. On a
  // tablet there are two rows, the photograph on the left of the first and the video on the right of the second; on a phone everything
  // stands one under another. The page never grows wider than the screen.
  const parts = async () => ({ block: await section.evaluate(node => node.getBoundingClientRect().height), portrait: await box(page, '.home-leader-portrait'), profile: await box(page, '.home-leader-profile'), name: await box(page, '.home-leader-name'), role: await box(page, '.home-leader-role'), bio: await box(page, '.home-leader-bio'), links: await box(page, '.home-leader-links'), logo: await box(page, '.home-leader-links li:first-child svg'), founder: await box(page, '.home-leader-founder'), interview: await box(page, '.home-leader-interview'), video: await box(page, '.home-leader-media'), caption: await box(page, '.home-leader-caption') })
  /** The space above the name, and between the name, the title, the biography and the profiles. */
  const spaces = (at: Awaited<ReturnType<typeof parts>>) => [at.name.top - at.portrait.top, at.role.top - at.name.bottom, at.bio.top - at.role.bottom, at.links.top - at.bio.bottom]
  for (const width of [1920, 1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    const at = await parts()
    expect(at.portrait.right, `the portrait is on the left at ${width}px`).toBeLessThan(at.profile.left)
    expect(at.profile.right, `the interview is on the right at ${width}px`).toBeLessThan(at.video.left)
    expect(Math.abs(at.portrait.top - at.video.top), `one top at ${width}px`).toBeLessThanOrEqual(1)
    expect(Math.abs(at.portrait.bottom - at.video.bottom), `one bottom at ${width}px`).toBeLessThanOrEqual(1)
    expect(at.caption.top).toBeGreaterThan(at.video.bottom)
    expect(Math.abs(at.caption.left - at.video.left)).toBeLessThanOrEqual(1)
    const [above, afterName, afterTitle, afterBiography] = spaces(at)
    expect(above, `the name starts under the pictures' top at ${width}px`).toBeGreaterThanOrEqual(0)
    expect(afterName, `each space is wider than the one before at ${width}px`).toBeLessThan(afterTitle)
    expect(afterTitle).toBeLessThan(afterBiography)
    // The name, the title, the biography and the profiles' rings keep one left edge.
    for (const part of [at.role, at.bio, at.links]) expect(Math.abs(part.left - at.name.left)).toBeLessThanOrEqual(.5)
    if (width >= 1280) expect(Math.abs(at.logo.bottom - at.portrait.bottom), `the logos stand on the line of the pictures' foot at ${width}px`).toBeLessThanOrEqual(1.5)
    else expect(at.logo.bottom, `the taller words carry on below the pictures at ${width}px`).toBeGreaterThan(at.portrait.bottom)
    expect(at.links.bottom, `the words do not run past the interview's at ${width}px`).toBeLessThanOrEqual(at.caption.bottom + 1)
    expect(at.video.width, `the video is the larger picture at ${width}px`).toBeGreaterThan(at.portrait.width * 1.8)
  }
  // The spaces are those of EMS's own drawing of the block, made 1478px wide: 21px above the name, then 26, 38 and 65px.
  await page.setViewportSize({ width: 1478, height: 900 })
  const drawn = spaces(await parts())
  for (const [index, space] of [21, 26, 38, 65].entries()) expect(Math.abs(drawn[index] - space), `space ${index + 1} of the drawing`).toBeLessThanOrEqual(2)
  // At 1440px the video was 738px wide at first; it is between 15 and 20% narrower. The portrait was 295 by 436px there; it is now about
  // 15% smaller, taking its two sides together, and the whole block is still shorter than the 724px it was.
  await page.setViewportSize({ width: 1440, height: 900 })
  const wide = await parts()
  expect(wide.video.width).toBeGreaterThanOrEqual(738 * .8)
  expect(wide.video.width).toBeLessThanOrEqual(738 * .85)
  expect(wide.portrait.width).toBeLessThan(295 * .93)
  const smaller = 1 - Math.sqrt((wide.portrait.width * wide.portrait.height) / (295 * 436))
  expect(smaller).toBeGreaterThanOrEqual(.12)
  expect(smaller).toBeLessThanOrEqual(.2)
  expect(wide.block).toBeLessThan(724)
  // The heading has air under it: a clear space before the portrait, the words and the interview, on every screen.
  for (const [width, least] of [[1440, 64], [1024, 48], [768, 38], [390, 38]]) {
    await page.setViewportSize({ width, height: 900 })
    const [title, picture] = [await box(page, '.home-leader-title'), await box(page, '.home-leader-portrait')]
    expect(picture.top - title.bottom, `the space under the heading at ${width}px`).toBeGreaterThanOrEqual(least)
  }
  await page.setViewportSize({ width: 768, height: 1024 })
  let at = await parts()
  expect(at.portrait.right).toBeLessThan(at.profile.left)
  expect(at.interview.top).toBeGreaterThan(at.founder.bottom)
  expect(at.caption.right).toBeLessThan(at.video.left)
  expect(at.portrait.left).toBeCloseTo(at.caption.left, 0)
  expect(at.video.right).toBeCloseTo(at.founder.right, 0)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    at = await parts()
    expect(at.profile.top).toBeGreaterThan(at.portrait.bottom)
    expect(at.interview.top).toBeGreaterThan(at.profile.bottom)
    expect(at.caption.top).toBeGreaterThan(at.video.bottom)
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
  // What it is called is what its publisher says of it: an interview, eleven minutes, in Arabic, on YouTube. Nothing calls it television.
  await expect(section.locator('.home-leader-tag')).toHaveText('Featured Interview')
  await expect(section.getByRole('heading', { level: 4, name: 'How Artificial Intelligence Is Improving Our Lives' })).toBeVisible()
  await expect(section.getByRole('list', { name: 'About this interview' }).getByRole('listitem')).toHaveText(['11 min', 'In Arabic', 'On YouTube'])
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

  test('the founder\'s interview is there to see and plays at once, with no question and no message, and nothing is fetched from YouTube before play', async ({ page }) => {
    const requests = await watchYouTube(page)
    await page.goto('/')
    await expect(banner(page)).toBeVisible()
    await play(page).scrollIntoViewIfNeeded()
    const picture = play(page).locator('img')
    await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
    expect(requests).toEqual([])
    expect(await savedChoice(page)).toBeNull()

    // Play brings the player itself, straight away: no request for permission, no notice, no dialog.
    await play(page).click()
    const player = leadership(page).locator('iframe[src*="youtube-nocookie.com/embed/_xLHsVvXjvE"]')
    await expect(player).toBeFocused()
    await expect(page.locator('.consent-gate')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Allow YouTube videos' })).toHaveCount(0)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(leadership(page)).not.toContainText(/cookie|permission|hosted by/i)
    expect(requests.length).toBeGreaterThan(0)
    // Pressing play is the visitor's permission for YouTube videos: it is kept, so the banner has nothing left to ask.
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
    await expect(banner(page)).toBeHidden()

    // It is the same for a visitor who refused earlier: play still plays, and their choice says so afterwards.
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({ version: 1, decidedAt: '2026-12-29T00:00:00.000Z', choices: { externalMedia: false } })), CONSENT_STORAGE_KEY)
    await page.reload()
    await expect(leadership(page)).toBeAttached()
    await expect(leadership(page).locator('iframe')).toHaveCount(0)
    await play(page).scrollIntoViewIfNeeded()
    await play(page).click()
    await expect(player).toBeVisible()
    await expect(page.locator('.consent-gate')).toHaveCount(0)
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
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

  // The photograph travels in its frame by a little, only ever upward and by less than the room above his hair, and is never scaled.
  const drift = await section.locator('.home-leader-portrait img').evaluate(image => {
    const matrix = new DOMMatrix(getComputedStyle(image).transform)
    return { share: -matrix.m42 / image.getBoundingClientRect().height, scale: [matrix.a, matrix.d], sideways: matrix.m41 }
  })
  expect(drift.share).toBeGreaterThanOrEqual(0)
  expect(drift.share).toBeLessThanOrEqual(.025)
  expect(drift).toMatchObject({ scale: [1, 1], sideways: 0 })

  // Under the pointer the play button grows a little while a ring leaves it, and a profile button lifts and takes the accent colour
  // while its icon grows by a touch.
  await page.mouse.move(0, 0)
  await play(page).hover()
  const button = section.locator('.youtube-video-play')
  await expect.poll(() => button.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).a)).toBeCloseTo(1.06, 2)
  expect(await button.evaluate(node => getComputedStyle(node, '::after').animationName)).toBe('youtube-video-ring')
  await linkedin.hover()
  await expect.poll(() => linkedin.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m42)).toBeCloseTo(-2, 1)
  await expect(linkedin).toHaveCSS('color', cyan)
  await expect.poll(() => linkedin.locator('svg').evaluate(icon => new DOMMatrix(getComputedStyle(icon).transform).a)).toBeCloseTo(1.12, 2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
