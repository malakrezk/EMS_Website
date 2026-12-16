import { expect, test, type Page } from '@playwright/test'
import { images } from '../src/constants/images'

// The film's chapters (towerChapters in src/pages/Home/Home.data.ts): 0 is the arrival at the tower, with the original hero's text, 1 to 6
// the services, 7 the closing view.
const chapterTitles = ['Artificial Intelligence Automation & Digitalization','Intelligent Buildings. Smarter Performance.', 'Critical Infrastructure. Connected.', 'Digital Infrastructure. Always On.', 'Every Device. Connected.', 'Predictive Intelligence. Before It Happens.', 'One Unified Digital Ecosystem.', 'Engineering the Future. Together.']
// Where each service chapter's link leads.
const serviceRoutes = ['/services/building-management', '/services/scada', '/industries/data-centers', '/services/iot', '/services/artificial-intelligence', '/services/digital-twin']
const LAST = chapterTitles.length - 1
const SERVICES = serviceRoutes.length

// The original video hero (components/HeroSection.tsx) is kept but not rendered; the cinematic tower film took its place.
// Re-enable this test if <HeroSection /> is brought back in Home.tsx.
test.skip('Home retains its original video hero and audio controls', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('#home-hero')
  await expect(hero.locator('video source')).toHaveAttribute('src', images.alNamaHero)
  await expect(hero.locator('.home-hero-scene')).toHaveCount(0)
  await expect(hero).toHaveCSS('position', 'relative')
  await page.getByRole('button', { name: 'Unmute video' }).click()
  await expect(page.getByRole('button', { name: 'Mute video', exact: true })).toBeVisible()
  await expect(page.locator('header.fixed')).not.toHaveCSS('background-image', 'none')
})

/** Where the film is and what it shows there, read from the page. */
const filmChecks = (page: Page) => {
  const hero = page.locator('#home-hero')
  const stage = hero.locator('.home-film-stage')
  const index = hero.getByRole('navigation', { name: 'Services in the film' })
  const state = () => stage.evaluate(element => `${(element as HTMLElement).dataset.state}:${(element as HTMLElement).dataset.chapter}`)
  return {
    hero,
    stage,
    index,
    state,
    /** The camera has come to rest on a chapter. */
    settledOn: (chapter: number) => expect.poll(state, { timeout: 25000 }).toBe(`settled:${chapter}`),
    /** A chapter's text is the only text up, its service lit on the index and counted; a service's text has its capabilities and link. */
    shows: async (chapter: number) => {
      const panel = hero.locator('.home-film-panel.is-shown')
      await expect(panel).toHaveCount(1)
      await expect(index.locator('.home-film-count > span').first()).toHaveText(String(Math.min(chapter, SERVICES)).padStart(2, '0'))
      await expect(index.locator('[aria-current="step"]')).toHaveCount(chapter >= 1 && chapter <= SERVICES ? 1 : 0)
      if (chapter === 0) {
        await expect(hero.getByRole('heading', { level: 1, name: chapterTitles[0] })).toBeVisible()
        return
      }
      await expect(hero.getByRole('heading', { level: 2, name: chapterTitles[chapter] })).toBeVisible()
      // The opening's text (the original hero's) stays laid out but has gone, all of it, buttons and logos too: transparent, and out of
      // reach of the keyboard and screen readers.
      const intro = hero.locator('.home-film-panel.is-intro')
      await expect(intro).toHaveJSProperty('inert', true)
      await expect.poll(() => intro.evaluate(panel => [...panel.children].map(line => getComputedStyle(line).opacity).join())).toBe('0,0,0,0')
      if (chapter <= SERVICES) {
        await expect(index.getByRole('button').nth(chapter - 1)).toHaveAttribute('aria-current', 'step')
        await expect(panel.locator('.home-film-capabilities li')).toHaveCount(3)
        await expect(panel.getByRole('link', { name: /^Explore Solution/ })).toHaveAttribute('href', serviceRoutes[chapter - 1])
      } else {
        await expect(panel.getByRole('link', { name: 'Explore Our Solutions' })).toHaveAttribute('href', '/solutions')
        await expect(panel.getByRole('link', { name: 'Talk to Our Engineers' })).toHaveAttribute('href', '/contact')
      }
      // The text shown is whole: inside the screen, with nothing cut off or scrolling inside it.
      const box = await panel.boundingBox()
      const view = page.viewportSize()
      expect(box && view && box.y >= 0 && box.y + box.height <= view.height && box.x >= 0 && box.x + box.width <= view.width).toBe(true)
      expect(await panel.evaluate(element => element.scrollHeight <= element.clientHeight + 1 && element.scrollWidth <= element.clientWidth + 1)).toBe(true)
    },
  }
}

/** A trackpad swipe: a short rise and a long dwindling glide, one gesture. */
const trackpadSwipe = async (page: Page, direction: 1 | -1) => {
  const deltas = [3, 9, 24, 46, 58, 52, 44, 36, 29, 23, 18, 14, 11, 9, 7, 5, 4, 3, 3, 2, 2, 1, 1, 1]
  for (const delta of deltas) {
    await page.mouse.wheel(0, delta * direction)
    await page.waitForTimeout(16)
  }
}

test('Home hero flies in to the tower by itself, then waits for the visitor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { hero, stage, index, settledOn, shows } = filmChecks(page)
  // The flight's first frame is painted at once, before its video plays; the film is the first block, the projects follow it.
  await expect(hero.locator('.home-film-poster')).toHaveAttribute('src', /\/animations\/tower-film\/opening-poster-hd\.webp\?v=/)
  const blocks = await page.locator('.home-page-shell > section').evaluateAll(sections => sections.slice(0, 2).map(section => section.id))
  expect(blocks).toEqual(['home-hero', 'home-case-studies'])
  await settledOn(0)
  await shows(0)
  // The original hero's text, all of it in by the time the camera lands: the eyebrow, the title, its two buttons and the
  // certified partners' logos.
  const intro = hero.locator('.home-film-panel.is-intro')
  await expect(intro.getByText('Engineering Management Systems · Since 2016')).toBeVisible()
  await expect(hero.getByRole('link', { name: 'Explore Solutions' })).toHaveAttribute('href', '/solutions')
  await expect(hero.getByRole('link', { name: 'View Projects' })).toHaveAttribute('href', '/projects')
  for (const partner of ['Siemens', 'Oracle']) await expect(hero.getByRole('img', { name: partner })).toBeVisible()
  await expect(hero.getByRole('img', { name: 'Cisco' })).toHaveCount(0)
  await expect.poll(() => intro.evaluate(panel => [...panel.children].map(line => getComputedStyle(line).opacity).join())).toBe('1,1,1,1')
  // The index of the services and the cue to scroll are up once the camera has landed; the navigation stays clear over the film.
  await expect(index).toBeVisible()
  await expect(index.getByRole('button')).toHaveCount(SERVICES)
  await expect(hero.getByText('Scroll to explore')).toBeVisible()
  const header = page.locator('header.fixed')
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(header).toHaveCSS('background-image', 'none')
  // The view at rest is the sharp still, not the video.
  await expect(stage.locator('img.home-film-still.is-on')).toHaveCount(1)
  await expect(stage.locator('video.is-on')).toHaveCount(0)
  // Left alone, nothing moves on.
  await page.waitForTimeout(2500)
  await settledOn(0)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('Home hero moves one chapter per gesture, back and forth, then hands the page on to the services', async ({ page }) => {
  test.setTimeout(180000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { hero, stage, index, state, settledOn, shows } = filmChecks(page)
  await settledOn(0)
  await page.mouse.move(720, 450)

  // A trackpad swipe, glide and all, is one gesture: one chapter on. The page itself holds still.
  await trackpadSwipe(page, 1)
  await expect.poll(state).toBe('transitioning:0')
  await settledOn(1)
  await shows(1)
  await expect(hero.getByText('Scroll to explore')).toBeHidden()
  await page.waitForTimeout(800)
  await settledOn(1)
  expect(await page.evaluate(() => scrollY)).toBe(0)

  // A turn of a mouse wheel, and an arrow key, are one chapter each.
  await page.mouse.wheel(0, 100)
  await settledOn(2)
  await shows(2)
  await page.keyboard.press('ArrowDown')
  await settledOn(3)
  await shows(3)

  // Wheel turns made while the camera flies carry no further: the film stops on the next service and stays until a new scroll.
  await page.mouse.wheel(0, 100)
  await expect.poll(state).toBe('transitioning:3')
  for (let turn = 0; turn < 6; turn++) { await page.waitForTimeout(260); await page.mouse.wheel(0, 100) }
  await settledOn(4)
  await page.waitForTimeout(2500)
  await settledOn(4)
  await shows(4)
  await page.mouse.wheel(0, 100)
  await settledOn(5)
  await shows(5)

  // Back the way it came, by wheel and by key.
  await page.mouse.wheel(0, -100)
  await settledOn(4)
  await shows(4)
  await trackpadSwipe(page, -1)
  await settledOn(3)
  await shows(3)

  // The index goes straight to a service: across several through a cross-fade, to a neighbour by the camera.
  await index.getByRole('button', { name: 'Digital Twin' }).click()
  await settledOn(6)
  await shows(6)
  await index.getByRole('button', { name: 'Artificial Intelligence' }).click()
  await settledOn(5)
  await shows(5)

  // On to the closing view, which holds; the next gesture scrolls on to the services and the navigation takes its background again.
  await page.keyboard.press('ArrowDown')
  await settledOn(6)
  await page.keyboard.press('ArrowDown')
  await settledOn(LAST)
  await shows(LAST)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.waitForTimeout(700)
  for (let notch = 0; notch < 4; notch++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60) }
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBeGreaterThan(200)
  for (let notch = 0; notch < 8; notch++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(60) }
  await expect.poll(() => page.locator('#home-case-studies').evaluate(section => Math.round(section.getBoundingClientRect().top))).toBeLessThan(500)
  await expect(page.locator('header.fixed')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await settledOn(LAST)

  // Scrolled back up to the top, the film has the gestures again, on the view it was left at; the scroll that came up is spent.
  for (let step = 0; step < 40; step++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(16) }
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBe(0)
  await page.waitForTimeout(900)
  await settledOn(LAST)
  await page.keyboard.press('ArrowUp')
  await settledOn(6)
  await shows(6)
  // From the closing view, the keyboard carries the page on too.
  await page.keyboard.press('ArrowDown')
  await settledOn(LAST)
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBeGreaterThan(800)
  await expect(stage).toHaveAttribute('data-state', 'settled')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Home hero moves one chapter per swipe, the text under the film', async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const { hero, stage, settledOn, shows } = filmChecks(page)
    await expect(hero.locator('.home-film-poster')).toHaveAttribute('src', /\/animations\/tower-film\/opening-poster-phone\.webp\?v=/)
    await settledOn(0)
    await expect(stage).toHaveClass(/is-portrait/)
    const swipe = async (direction: 1 | -1) => {
      const session = await page.context().newCDPSession(page)
      const [from, to] = direction > 0 ? [600, 250] : [250, 600]
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: from }] })
      for (let move = 1; move <= 8; move++) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: from + (to - from) * move / 8 }] })
        await page.waitForTimeout(16)
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await session.detach()
    }
    // One swipe, one chapter; the page holds still and nothing spills sideways.
    await swipe(1)
    await settledOn(1)
    await shows(1)
    expect(await page.evaluate(() => scrollY)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // The text stands under the picture.
    const panelTop = await hero.locator('.home-film-panel.is-shown').evaluate(panel => panel.getBoundingClientRect().top)
    expect(panelTop).toBeGreaterThan(844 * .45)
    await swipe(1)
    await settledOn(2)
    await shows(2)
    // Swiped back down, it returns.
    await swipe(-1)
    await settledOn(1)
    await swipe(-1)
    await settledOn(0)
    await shows(0)
    expect(await page.evaluate(() => scrollY)).toBe(0)
  })
})

// The site returns to the top on every load (useScrollToTop), so a reload always flies in to the tower again.
test('Home hero flies in to the tower again after a reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { settledOn } = filmChecks(page)
  await settledOn(0)
  await page.mouse.move(720, 450)
  await page.keyboard.press('ArrowDown')
  await settledOn(1)
  await page.reload()
  await settledOn(0)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('Home hero rests on the tower with reduced motion, the chapters following as a list', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('#home-hero')
  await expect(hero).toHaveClass(/is-still/)
  await expect(hero.locator('video')).toHaveCount(0)
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText(/Artificial Intelligence\s*Automation & Digitalization/)
  await expect(hero.getByRole('heading', { level: 1 })).toBeVisible()
  for (const title of chapterTitles.slice(1)) await expect(hero.getByRole('heading', { level: 2, name: title })).toBeAttached()
  for (const route of serviceRoutes) await expect(hero.locator(`.home-film-chapters a[href="${route}"]`)).toHaveCount(1)
  await expect(hero.locator('.home-film-chapters img')).toHaveCount(LAST)
  await expect(hero.locator('.home-film-chapters img').first()).toHaveAttribute('src', /\/animations\/tower-film\/stills\/sd\/chapter-1\.webp/)
  await expect(hero.getByRole('link', { name: 'Explore Solutions' })).toHaveAttribute('href', '/solutions')
  await expect(hero.getByRole('link', { name: 'View Projects' })).toHaveAttribute('href', '/projects')
})
