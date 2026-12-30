import { expect, test, type Page } from '@playwright/test'

// The Home page's first section (OpeningFilmHero): its text arrives over the film, the scroll draws the text and the shading away together and
// brings them back (openingReveal.ts), and the film plays on throughout. The film's own playing and sound: tests/home-hero.spec.ts.

/** What is left of the text and the shading, from 0 (gone) to 1, and how much of the film can be seen. */
const read = (page: Page) => page.evaluate(() => {
  const opening = document.getElementById('home-opening') as HTMLElement
  const stage = opening.querySelector('.home-opening-stage') as HTMLElement
  const seen = (element: Element | null) => {
    if (!element) return 0
    const { display, opacity, visibility } = getComputedStyle(element)
    return display === 'none' || visibility === 'hidden' ? 0 : Number(opacity)
  }
  const film = (opening.querySelector('.home-opening-media') as HTMLElement).getBoundingClientRect()
  const box = stage.getBoundingClientRect()
  return {
    view: stage.dataset.view,
    text: [...opening.querySelectorAll('[data-exit]')].map(seen),
    title: [...opening.querySelectorAll('[data-exit="title"]')].map(line => Math.round(line.getBoundingClientRect().top - (line.parentElement as HTMLElement).getBoundingClientRect().top) || 0),
    cue: seen(opening.querySelector('.home-opening-cue')),
    shade: seen(opening.querySelector('.home-opening-shade')),
    foot: seen(opening.querySelector('.home-opening-foot')),
    stageTop: Math.round(box.top) || 0,
    covers: film.left <= 0 && film.top <= 0 && film.right >= innerWidth && film.bottom >= innerHeight,
  }
})

/** How far the page scrolls while the opening section's stage stays on screen, in px. */
const heldFor = (page: Page) => page.locator('#home-opening').evaluate(section => section.getBoundingClientRect().height - (section.querySelector('.home-opening-stage') as HTMLElement).offsetHeight)

/** Puts the page a share of the way through that stretch, and lets the text catch up with it. */
const holdAt = async (page: Page, share: number) => {
  const top = Math.round(await heldFor(page) * share)
  await page.evaluate(to => window.scrollTo({ top: to, behavior: 'instant' }), top)
  let last = ''
  await expect.poll(async () => {
    const now = JSON.stringify(await read(page))
    const still = now === last
    last = now
    return still
  }, { timeout: 5000, intervals: [120] }).toBe(true)
}

const open = async (page: Page, size = { width: 1440, height: 900 }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize(size)
  await page.goto('/')
  await expect(page.locator('#home-opening video.is-on')).toHaveCount(1, { timeout: 20000 })
  // The entrance has played.
  await expect.poll(() => page.locator('#home-opening').evaluate(section => section.getAnimations({ subtree: true }).filter(animation => animation.effect?.getComputedTiming().iterations === 1 && animation.playState !== 'finished').length), { timeout: 10000 }).toBe(0)
}

test('the opening text arrives line by line and stays until the visitor scrolls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#home-opening h1').waitFor({ state: 'attached' })
  // The eyebrow first, then the title's two lines, the technologies, the actions and the partners.
  const delays = await page.locator('#home-opening').evaluate(section => ['[data-exit="eyebrow"] > *', '[data-exit="title"] > *', '.home-hero-word + .home-hero-word [data-exit] > *', '[data-exit="technologies"] > *', '[data-exit="actions"] > *', '[data-exit="partners"] > *']
    .map(line => parseFloat(getComputedStyle(section.querySelector(line) as Element).animationDelay)))
  expect(delays).toEqual([...delays].sort((one, other) => one - other))
  expect(new Set(delays).size).toBe(delays.length)
  await page.waitForTimeout(4500)
  expect(await read(page)).toMatchObject({ view: 'text', text: [1, 1, 1, 1, 1, 1], title: [0, 0].map(() => expect.any(Number)), cue: 1, shade: 1, stageTop: 0, covers: true })
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

for (const size of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`scrolling leaves the film clear of text and shading, and back again, at ${size.width}x${size.height}`, async ({ page }) => {
    await open(page, size)
    const before = await read(page)
    expect(before).toMatchObject({ view: 'text', text: [1, 1, 1, 1, 1, 1], cue: 1, shade: 1, stageTop: 0 })
    // Not a long empty stretch: a little over a screen in all.
    expect(await heldFor(page) / size.height).toBeLessThan(1.25)

    // The way there and the way back pass through the same states.
    const shares = [.1, .2, .3, .4, .5, .6]
    const there = []
    for (const share of shares) { await holdAt(page, share); there.push(await read(page)) }
    const text = there.map(state => Math.max(...state.text))
    const shade = there.map(state => state.shade)
    for (const state of there) expect(state).toMatchObject({ view: 'leaving', stageTop: 0 })
    expect(shade).toEqual([...shade].sort((one, other) => other - one))
    // The shading is there as long as any of the text is, and no longer.
    expect(Math.min(...text)).toBeGreaterThan(0)
    expect(Math.min(...shade)).toBeGreaterThan(0)
    // The small print goes before the title.
    expect(there[2].text.at(-1)).toBeLessThan(.2)
    expect(there[2].text.slice(1, 3)).toEqual([1, 1])

    for (const share of [.68, .84, 1]) {
      await holdAt(page, share)
      expect(await read(page)).toMatchObject({ view: 'clear', text: [0, 0, 0, 0, 0, 0], cue: 0, shade: 0, foot: 0, stageTop: 0, covers: true })
    }
    // Only the navigation and the film's own controls are left to press: where the buttons stood, there is the film.
    await expect(page.locator('header.fixed')).toBeVisible()
    for (const control of ['Pause the film', /ute the film$/]) await expect(page.locator('#home-opening').getByRole('button', { name: control })).toBeInViewport()
    const pressed = await page.locator('#home-opening .home-hero-primary').evaluate(link => { const box = link.getBoundingClientRect(); return !!document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.closest('a') })
    expect(pressed).toBe(false)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    const back = []
    for (const share of [...shares].reverse()) { await holdAt(page, share); back.push(await read(page)) }
    expect(back.reverse()).toEqual(there)
    await holdAt(page, 0)
    expect(await read(page)).toEqual(before)
  })
}

test('the film plays on, with its sound, while the text goes and comes back', async ({ page }) => {
  await open(page)
  const film = page.locator('#home-opening video.is-on')
  await film.evaluate(element => {
    const breaks: string[] = []
    for (const type of ['pause', 'seeking', 'emptied', 'loadstart', 'volumechange']) element.addEventListener(type, () => breaks.push(type))
    Object.assign(window, { breaks, film: element })
  })
  const at = () => film.evaluate(video => (video as HTMLVideoElement).currentTime)
  const before = await at()
  await page.mouse.move(720, 450)
  for (const direction of [1, -1]) {
    for (let notch = 0; notch < 10; notch++) { await page.mouse.wheel(0, 110 * direction); await page.waitForTimeout(90) }
    await expect(page.locator('.home-opening-stage')).toHaveAttribute('data-view', direction > 0 ? 'clear' : 'text', { timeout: 20000 })
    // Its controls work with the text gone as they do with it there.
    expect(await film.evaluate(video => (video as HTMLVideoElement).muted)).toBe(false)
  }
  expect(await at()).toBeGreaterThan(before + 1)
  expect(await page.evaluate(() => { const { breaks, film: first } = window as unknown as { breaks: string[]; film: Element }; return { breaks, same: first === document.querySelector('#home-opening video.is-on') } })).toEqual({ breaks: [], same: true })

  await holdAt(page, .8)
  await page.locator('#home-opening').getByRole('button', { name: 'Mute the film', exact: true }).click()
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).muted)).toBe(true)
  await page.locator('#home-opening').getByRole('button', { name: 'Pause the film' }).click()
  await expect.poll(() => film.evaluate(video => (video as HTMLVideoElement).paused)).toBe(true)
})

test('the cue leads to the clear film, and the page goes on to the tower from there', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Scroll to Explore' }).click()
  await expect(page.locator('.home-opening-stage')).toHaveAttribute('data-view', 'clear', { timeout: 8000 })
  await page.waitForTimeout(900)
  expect(await read(page)).toMatchObject({ view: 'clear', stageTop: 0 })
  await page.mouse.move(720, 450)
  for (let notch = 0; notch < 16; notch++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60) }
  await expect.poll(() => page.locator('#home-hero .home-film-stage').evaluate(stage => Math.round(stage.getBoundingClientRect().top)), { timeout: 8000 }).toBe(0)
})

test('a link reached with the keyboard brings the text back', async ({ page }) => {
  await open(page)
  await holdAt(page, .8)
  await page.locator('#home-opening').getByRole('button', { name: 'Pause the film' }).focus()
  // Back from the controls, past the cue that has gone, to the last link of the text.
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('link', { name: 'View Sectors' })).toBeFocused()
  await expect(page.locator('.home-opening-stage')).toHaveAttribute('data-view', 'text', { timeout: 5000 })
  await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(0)
})

test('with reduced motion the opening section is held nowhere and its text stands still', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.locator('#home-opening h1').waitFor()
  expect(await heldFor(page)).toBe(0)
  expect(await read(page)).toMatchObject({ view: 'text', text: [1, 1, 1, 1, 1, 1], shade: 1, stageTop: 0, covers: true })
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }))
  await expect.poll(async () => (await read(page)).stageTop).toBe(-200)
  expect((await read(page)).title).toEqual([0, 0])
})
