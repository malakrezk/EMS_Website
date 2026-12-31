import { expect, test, type Page } from '@playwright/test'
import { images } from '../src/constants/images'
import towerFilm from '../src/pages/Home/towerFilm.json' with { type: 'json' }

// The tower film's chapters (towerChapters in src/pages/Home/Home.data.ts): 0 is the arrival at the tower, 1 to 6 the services, 7 the
// closing view.
const services = ['Building Management Systems', 'SCADA', 'Data Center', 'Internet of Things', 'Artificial Intelligence', 'Digital Twin']
/** The words on the index's buttons along the foot of the film. */
const buttonWords = ['BMS', 'SCADA', 'Data Center', 'IoT', 'AI', 'Digital Twin']
/** Each service's heading, and where its link leads. */
const serviceTitles = ['Intelligent Buildings. Smarter Performance.', 'Critical Infrastructure. Connected.', 'Digital Infrastructure. Always On.', 'Every Device. Connected.', 'Predictive Intelligence. Before It Happens.', 'One Unified Digital Ecosystem.']
const serviceRoutes = ['/services/building-management', '/services/scada', '/industries/data-centers', '/services/iot', '/services/artificial-intelligence', '/services/digital-twin']
const SERVICES = services.length
const LAST = SERVICES + 1
/**
 * The longest stretch of a move, in its seconds, over which the camera all but stands still: the film it shows (its map, one film time
 * every mapStep seconds) moving on at under a twentieth of its own pace.
 */
const longestStill = (map: readonly number[]) => {
  let longest = 0
  let still = 0
  for (let index = 1; index < map.length; index++) {
    still = map[index] - map[index - 1] < towerFilm.mapStep / 20 ? still + 1 : 0
    longest = Math.max(longest, still)
  }
  return longest * towerFilm.mapStep
}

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

/** How far the page is past the point where the tower film fills the screen (0: just there). */
const pastTower = (page: Page) => page.evaluate(() => Math.round(scrollY - (document.querySelector('.home-film-hold')!.getBoundingClientRect().top + scrollY)))
/** The stage fills the screen: the page is somewhere in the stretch over which it stays there. */
const stageTop = (page: Page) => page.locator('#home-hero .home-film-stage').evaluate(stage => Math.round(stage.getBoundingClientRect().top))
/** From the opening film at the top of the page down to the tower film: by the opening film's own cue as far as the film clear of its text
 * (tests/home-opening.spec.ts), and on from there once the page has come to rest. */
const toTower = async (page: Page) => {
  await page.getByRole('button', { name: 'Scroll to Explore' }).click()
  await expect(page.locator('.home-opening-stage')).toHaveAttribute('data-view', 'clear', { timeout: 8000 })
  let last = -1
  await expect.poll(async () => { const now = await page.evaluate(() => scrollY); const still = now === last; last = now; return still }, { timeout: 5000, intervals: [150] }).toBe(true)
  await page.evaluate(() => window.scrollTo({ top: Math.round(document.querySelector('.home-film-hold')!.getBoundingClientRect().top + scrollY), behavior: 'smooth' }))
  await expect.poll(() => pastTower(page), { timeout: 8000 }).toBe(0)
}
/** Where the page stands with the opening film clear across the screen, just above the tower film. */
const aboveTower = (page: Page) => page.evaluate(() => Math.round(document.querySelector('.home-film-hold')!.getBoundingClientRect().top + scrollY - innerHeight))

/** Every piece of text that takes up room on screen within an element (what is there for screen readers or the keyboard alone does not). */
const wordsShown = (root: Element) => [...root.querySelectorAll('*')].filter(element => {
  const box = element.getBoundingClientRect()
  return box.width > 2 && box.height > 2 && [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
}).map(element => element.textContent)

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
    /** A service's view: its button lit on the index and its text up beside it, the only text up, whole on screen and clear of the
     * index. The opening view has the section's introduction instead, and the closing view no text at all. */
    shows: async (chapter: number) => {
      const service = chapter >= 1 && chapter <= SERVICES
      const intro = hero.locator('.home-film-intro')
      if (chapter === 0) {
        await expect(intro).toHaveClass(/is-shown/)
        await expect(intro).toHaveJSProperty('inert', false)
        await expect(intro.getByRole('heading', { level: 2, name: 'Artificial Intelligence. At Every Level.' })).toBeVisible()
      } else {
        await expect(intro).not.toHaveClass(/is-shown/)
        await expect(intro).toHaveJSProperty('inert', true)
      }
      const panel = hero.locator('.home-film-panel.is-shown')
      await expect(index.locator('[aria-current="step"]')).toHaveCount(service ? 1 : 0)
      await expect(panel).toHaveCount(service ? 1 : 0)
      await expect(hero.locator('.home-film-panel:not(.is-shown)')).toHaveCount(service ? SERVICES - 1 : SERVICES)
      for (const other of await hero.locator('.home-film-panel:not(.is-shown)').all()) await expect(other).toHaveJSProperty('inert', true)
      if (!service) return
      await expect(index.getByRole('button', { name: services[chapter - 1] })).toHaveAttribute('aria-current', 'step')
      await expect(panel.getByRole('heading', { level: 2, name: serviceTitles[chapter - 1] })).toBeVisible()
      // The service's name after a short line, with no number.
      await expect(panel.locator('.home-film-label')).toHaveText(services[chapter - 1])
      // What it covers: five points, each after a check that is not read out.
      await expect(panel.locator('.home-film-points li')).toHaveCount(5)
      await expect(panel.locator('.home-film-points li > svg[aria-hidden="true"]')).toHaveCount(5)
      await expect(panel.getByRole('link', { name: /^Explore Solution/ })).toHaveAttribute('href', serviceRoutes[chapter - 1])
      await expect.poll(() => panel.evaluate(element => [...element.children].map(line => getComputedStyle(line).opacity).join())).toBe('1,1,1,1')
      const box = await panel.boundingBox()
      const bar = await index.boundingBox()
      const view = page.viewportSize()
      expect(box && view && box.y >= 0 && box.y + box.height <= view.height && box.x >= 0 && box.x + box.width <= view.width).toBe(true)
      expect(await panel.evaluate(element => element.scrollHeight <= element.clientHeight + 1 && element.scrollWidth <= element.clientWidth + 1)).toBe(true)
      const overlaps = !!box && !!bar && box.x < bar.x + bar.width && bar.x < box.x + box.width && box.y < bar.y + bar.height && bar.y < box.y + box.height
      expect(overlaps).toBe(false)
    },
  }
}

/** The link the navigation marks as where the visitor is: the one with the line under it. */
const navMarked = (page: Page) => page.locator('header.fixed nav a:has(span.bg-cyan-300)')

interface Departure { introGone?: number; setOff?: number }
/** From now on, notes when the film's introduction starts to go and when the camera next sets off (performance.now, in ms). */
const watchDeparture = (page: Page) => page.evaluate(() => {
  const stage = document.querySelector('#home-hero .home-film-stage') as HTMLElement
  const intro = document.querySelector('#home-hero .home-film-intro') as HTMLElement
  const times: { introGone?: number; setOff?: number } = {}
  new MutationObserver(() => {
    if (times.introGone === undefined && !intro.classList.contains('is-shown')) times.introGone = performance.now()
    if (times.setOff === undefined && stage.dataset.state === 'transitioning') times.setOff = performance.now()
  }).observe(stage, { attributes: true, subtree: true, attributeFilter: ['class', 'data-state'] })
  Object.assign(window, { departure: times })
})
/** How long the camera waited for the introduction, in ms, once it has set off. */
const introLead = async (page: Page) => {
  const read = () => page.evaluate(() => (window as unknown as { departure: Departure }).departure)
  await expect.poll(async () => (await read()).setOff ?? 0, { timeout: 10000 }).toBeGreaterThan(0)
  const { introGone, setOff } = await read()
  return (setOff ?? 0) - (introGone ?? Infinity)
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
  expect(blocks).toEqual(['home-opening', 'home-hero'])
  // While the visitor is on the first section the flight waits, and the navigation marks Home.
  await page.waitForTimeout(2500)
  await expect(stage).not.toHaveAttribute('data-state')
  await expect(navMarked(page)).toHaveText('Home')
  await toTower(page)
  await settledOn(0)
  await shows(0)
  // No service's text and no hero text stands over the tower: the page's own hero text is in the section above. The section's
  // introduction stands at the left of the tower, in the sky above the skyline, and the navigation marks Solutions while it is here.
  await expect(hero.locator('.home-film-panel.is-shown')).toHaveCount(0)
  await expect(hero.getByRole('heading', { level: 1 })).toHaveCount(0)
  await expect(hero.getByRole('link', { name: /Explore Solutions|View Sectors/ })).toHaveCount(0)
  const intro = hero.locator('.home-film-intro')
  // A small label in capitals, the headline in the services' serif, its first line whole, well over the line on the section; and the way on.
  const label = intro.locator('.home-film-intro-label')
  await expect(label).toHaveText('Our Solutions')
  await expect(label).toHaveCSS('text-transform', 'uppercase')
  const headline = intro.getByRole('heading', { level: 2, name: 'Artificial Intelligence. At Every Level.' })
  const text = intro.getByText('Integrated technologies for smarter buildings, connected infrastructure and intelligent operations.')
  await expect(headline).toBeVisible()
  await expect(text).toBeVisible()
  await expect(intro.getByText('Select a solution below to explore.')).toBeVisible()
  await expect(intro.locator('.home-film-intro-hint svg')).toHaveAttribute('aria-hidden', 'true')
  // Under the line, the sectors the section serves, one under another, each after its icon in a badge: words only, none of them a link.
  const sectors = intro.getByRole('list', { name: 'Sectors' })
  await expect(sectors.getByRole('listitem')).toHaveText(['Towers', 'Compounds', 'Hospitals', 'Factories', 'Water', 'Data Center'])
  await expect(sectors.getByRole('link')).toHaveCount(0)
  await expect(sectors.locator('li > .home-film-intro-sector-badge[aria-hidden="true"] > svg')).toHaveCount(6)
  await expect.poll(() => sectors.getByRole('listitem').evaluateAll(items => items.map(item => getComputedStyle(item).opacity).join())).toBe('1,1,1,1,1,1')
  const sectorBoxes = await sectors.getByRole('listitem').evaluateAll(items => items.map(item => item.getBoundingClientRect()).map(({ left, top, bottom }) => ({ left, top, bottom })))
  for (const [at, box] of sectorBoxes.entries()) {
    if (!at) continue
    expect(Math.abs(box.left - sectorBoxes[0].left)).toBeLessThan(1)
    expect(box.top).toBeGreaterThanOrEqual(sectorBoxes[at - 1].bottom)
  }
  const sizes = await Promise.all([label, headline, text].map(line => line.evaluate(element => parseFloat(getComputedStyle(element).fontSize))))
  expect(sizes[0]).toBeLessThanOrEqual(14)
  expect(sizes[1]).toBeGreaterThanOrEqual(42)
  expect(sizes[2]).toBeGreaterThanOrEqual(16)
  expect(await headline.evaluate(element => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)))).toBe(2)
  await expect.poll(() => intro.evaluate(element => [...element.children].map(line => getComputedStyle(line).opacity).join())).toBe('1,1,1,1,1')
  // 5% in from the left edge, centred about halfway down and clear of the index, its words clear of the tower (which starts 39% across).
  const introBox = await intro.boundingBox()
  expect(introBox && Math.abs(introBox.x - 1440 * .05) <= 2 && introBox.y >= 82).toBe(true)
  const middle = introBox ? (introBox.y + introBox.height / 2) / 900 : 0
  expect(middle).toBeGreaterThanOrEqual(.45)
  expect(middle).toBeLessThanOrEqual(.55)
  const indexTop = (await index.boundingBox())?.y ?? 0
  expect(introBox && introBox.y + introBox.height).toBeLessThan(indexTop - 48)
  const wordsEnd = await intro.evaluate(element => Math.max(...[...element.children].map(line => { const range = document.createRange(); range.selectNodeContents(line); return range.getBoundingClientRect().right })))
  expect(wordsEnd).toBeLessThanOrEqual(1440 * .39)
  await expect(navMarked(page)).toHaveText('Solutions')
  // The services' buttons are up once the camera has landed, in one row along the foot of the film; the navigation stays clear over it.
  await expect(index).toBeVisible()
  await expect(index.getByRole('button')).toHaveCount(SERVICES)
  for (const words of buttonWords) await expect(index.getByRole('button', { name: words })).toBeVisible()
  const row = await index.getByRole('button').evaluateAll(buttons => buttons.map(button => Math.round(button.getBoundingClientRect().top)))
  expect(new Set(row).size).toBe(1)
  expect(await index.evaluate(nav => Math.round(innerHeight - nav.getBoundingClientRect().bottom))).toBeLessThan(80)
  const header = page.locator('header.fixed')
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(header).toHaveCSS('background-image', 'none')
  // The view at rest is the sharp still, not the video.
  await expect(stage.locator('img.home-film-still.is-on')).toHaveCount(1)
  await expect(stage.locator('video.is-on')).toHaveCount(0)
  // Left alone, nothing moves on.
  await page.waitForTimeout(2500)
  await settledOn(0)
  expect(await pastTower(page)).toBe(0)
})

test('Home hero introduction goes before the camera sets off for a service, and comes back with the opening view', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await toTower(page)
  const { index, settledOn, shows } = filmChecks(page)
  const intro = page.locator('#home-hero .home-film-intro')
  await settledOn(0)
  await shows(0)
  // Chosen: the button lights at once and the introduction fades, and only then does the camera set off.
  await watchDeparture(page)
  await index.getByRole('button', { name: 'BMS' }).click()
  await expect(index.locator('button.is-current')).toHaveText('BMS')
  await expect(intro).toHaveJSProperty('inert', true)
  expect(await introLead(page)).toBeGreaterThan(300)
  expect(await intro.evaluate(element => Math.max(...[...element.children].map(line => Number(getComputedStyle(line).opacity))))).toBeLessThan(.35)
  await settledOn(1)
  await shows(1)
  await expect(navMarked(page)).toHaveText('Solutions')
  // Back to the opening view, the introduction comes back with it.
  await page.waitForTimeout(600)
  await page.keyboard.press('ArrowUp')
  await settledOn(0)
  await shows(0)
  // A gesture on from the opening view sends the introduction away first too.
  await page.waitForTimeout(600)
  await watchDeparture(page)
  await page.keyboard.press('ArrowDown')
  expect(await introLead(page)).toBeGreaterThan(300)
  await settledOn(1)
  // Up and out of the film to the opening film: the navigation marks Home again.
  await page.waitForTimeout(600)
  await page.keyboard.press('ArrowUp')
  await settledOn(0)
  await page.waitForTimeout(600)
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => await page.evaluate(() => Math.round(scrollY)) - await aboveTower(page), { timeout: 5000 }).toBe(0)
  await expect(page.locator('.home-opening-stage')).toHaveAttribute('data-view', 'clear')
  await expect(navMarked(page)).toHaveText('Home')
})

test('Home hero BMS button always takes the flight from the opening view, past the cutaway without stopping, to the roof', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await toTower(page)
  const { index, settledOn, shows } = filmChecks(page)
  await settledOn(0)
  await index.getByRole('button', { name: /^AI/ }).click()
  await settledOn(5)
  // From AI, far off: back to the opening view (a cross-fade), then the BMS flight from there, played as a video; its button lit
  // throughout and the introduction not brought in on the way.
  await page.evaluate(() => {
    const stage = document.querySelector('#home-hero .home-film-stage') as HTMLElement
    const intro = document.querySelector('#home-hero .home-film-intro') as HTMLElement
    const bms = document.querySelector('#home-hero .home-film-index button') as HTMLElement
    const log = { states: [] as string[], flewFromOpening: false, introSeen: false, unlit: false, flight: [] as number[] }
    // Where the flight's video is, frame by frame of the page.
    const watch = () => {
      const video = stage.querySelector('video.is-on') as HTMLVideoElement | null
      if (video && stage.dataset.state === 'transitioning' && stage.dataset.chapter === '0') log.flight.push(video.currentTime)
      if (stage.dataset.state !== 'settled' || stage.dataset.chapter !== '1') requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
    new MutationObserver(() => {
      const state = `${stage.dataset.state}:${stage.dataset.chapter}`
      if (log.states[log.states.length - 1] !== state) log.states.push(state)
      if (state === 'transitioning:0' && stage.querySelector('video.is-on')) log.flewFromOpening = true
      if (intro.classList.contains('is-shown')) log.introSeen = true
      if (!bms.classList.contains('is-current')) log.unlit = true
    }).observe(stage, { attributes: true, subtree: true, attributeFilter: ['class', 'data-state'] })
    Object.assign(window, { bmsLog: log })
  })
  await index.getByRole('button', { name: /^BMS/ }).click()
  await settledOn(1)
  await shows(1)
  const log = await page.evaluate(() => (window as unknown as { bmsLog: { states: string[]; flewFromOpening: boolean; introSeen: boolean; unlit: boolean; flight: number[] } }).bmsLog)
  // (The button lights on the click itself, before the camera leaves AI.)
  expect(log.states.filter(state => state !== 'settled:5')).toEqual(['transitioning:5', 'settled:0', 'transitioning:0', 'settled:1'])
  expect(log.flewFromOpening).toBe(true)
  expect(log.introSeen).toBe(false)
  expect(log.unlit).toBe(false)
  // Its video is played whole, with no jump, and the camera never stands still on it: past the cutaway and straight on up to the roof.
  const flight = log.flight.filter(time => time > 0)
  expect(Math.max(...flight.slice(1).map((time, at) => time - flight[at]))).toBeLessThan(.5)
  expect(Math.max(...flight)).toBeGreaterThan(towerFilm.transitions[0].seconds - .8)
  expect(longestStill(towerFilm.transitions[0].forward)).toBeLessThan(.2)
  // The way back has no stop on it and is played whole, with no jump.
  await page.waitForTimeout(600)
  await page.evaluate(() => {
    const stage = document.querySelector('#home-hero .home-film-stage') as HTMLElement
    const back: number[] = []
    const watch = () => {
      const video = stage.querySelector('video.is-on') as HTMLVideoElement | null
      if (video && stage.dataset.state === 'transitioning' && stage.dataset.chapter === '1') back.push(video.currentTime)
      if (stage.dataset.state !== 'settled' || stage.dataset.chapter !== '0') requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
    Object.assign(window, { bmsBack: back })
  })
  await page.keyboard.press('ArrowUp')
  await settledOn(0)
  const back = await page.evaluate(() => (window as unknown as { bmsBack: number[] }).bmsBack.filter(time => time > 0))
  expect(Math.max(...back.slice(1).map((time, at) => time - back[at]))).toBeLessThan(.5)
  expect(Math.max(...back)).toBeGreaterThan(3.5)
})

test('service buttons open on one click starting with SCADA', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await toTower(page)
  const { index, settledOn, shows } = filmChecks(page)
  await settledOn(0)
  for (const chapter of [2, 1, 3, 5, 4, 6]) {
    await index.getByRole('button').nth(chapter - 1).click()
    await settledOn(chapter)
    await shows(chapter)
  }
})

test('Home hero moves one chapter per gesture, back and forth, then hands the page on to the services', async ({ page }) => {
  test.setTimeout(180000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { hero, stage, index, state, settledOn, shows } = filmChecks(page)
  await toTower(page)
  await settledOn(0)
  await page.mouse.move(720, 450)

  // A trackpad swipe, glide and all, is one gesture: one chapter on. The page itself holds still.
  // The film's states are noted in the page itself, so that a slow test runner misses none of them.
  await stage.evaluate(element => {
    const states: string[] = []
    Object.assign(window, { states })
    new MutationObserver(() => states.push(`${element.dataset.state}:${element.dataset.chapter}`)).observe(element, { attributes: true, attributeFilter: ['data-state', 'data-chapter'] })
  })
  await trackpadSwipe(page, 1)
  await expect.poll(() => page.evaluate(() => (window as unknown as { states: string[] }).states)).toContain('transitioning:0')
  await settledOn(1)
  await shows(1)
  await expect(hero.locator('.home-film-cue')).toBeHidden()
  await page.waitForTimeout(800)
  await settledOn(1)
  expect(await stageTop(page)).toBe(0)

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
  expect(await stageTop(page)).toBe(0)
  await page.waitForTimeout(700)
  for (let notch = 0; notch < 4; notch++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60) }
  await expect.poll(() => stageTop(page), { timeout: 5000 }).toBeLessThan(-200)
  for (let notch = 0; notch < 8; notch++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(60) }
  await expect.poll(() => page.locator('#home-case-studies').evaluate(section => Math.round(section.getBoundingClientRect().top))).toBeLessThan(500)
  await expect(page.locator('header.fixed')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await settledOn(LAST)

  // Scrolled back up to the top, the film has the gestures again, on the view it was left at; the scroll that came up is spent.
  for (let step = 0; step < 40; step++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(16) }
  await expect.poll(() => stageTop(page), { timeout: 5000 }).toBe(0)
  await page.waitForTimeout(900)
  await settledOn(LAST)
  await page.keyboard.press('ArrowUp')
  await settledOn(6)
  await shows(6)
  // From the closing view, the keyboard carries the page on too.
  await page.keyboard.press('ArrowDown')
  await settledOn(LAST)
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => stageTop(page), { timeout: 5000 }).toBeLessThan(-800)
  await expect(stage).toHaveAttribute('data-state', 'settled')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Home hero moves one chapter per swipe, the film across the whole screen', async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const { hero, stage, settledOn, shows } = filmChecks(page)
    await expect(hero.locator('.home-film-poster')).toHaveAttribute('src', /\/animations\/tower-film\/opening-poster-phone\.webp\?v=/)
    await toTower(page)
    await settledOn(0)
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
    expect(await stageTop(page)).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // The picture covers the screen, and the marks have room for a thumb.
    const covers = await stage.locator('.home-film-media').evaluate(media => { const box = media.getBoundingClientRect(); return box.left <= 0 && box.top <= 0 && box.right >= innerWidth && box.bottom >= innerHeight })
    expect(covers).toBe(true)
    expect((await hero.locator('.home-film-index button').first().boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await swipe(1)
    await settledOn(2)
    await shows(2)
    // Swiped back down, it returns.
    await swipe(-1)
    await settledOn(1)
    await swipe(-1)
    await settledOn(0)
    await shows(0)
    expect(await stageTop(page)).toBe(0)
    // One more swipe back leaves the film for the section above.
    await swipe(-1)
    await expect.poll(() => stageTop(page), { timeout: 5000 }).toBeGreaterThan(150)
    await settledOn(0)
  })

  test('Home, chosen from the menu on the tower film, closes the menu and goes back up to the opening film', async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const { settledOn } = filmChecks(page)
    await toTower(page)
    await settledOn(0)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.locator('header.fixed').getByRole('link', { name: 'Home', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false')
    await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBe(0)
  })
})

/** Where the section after the film stands on the screen: under the navigation once the skip button has taken the page to it. */
const sectorsTop = (page: Page) => page.locator('#home-case-studies').evaluate(section => Math.round(section.getBoundingClientRect().top))
const apart = (a: { x: number; y: number; width: number; height: number } | null, b: { x: number; y: number; width: number; height: number } | null) =>
  !!a && !!b && (a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y)

test('Home hero has a way past the film in view, at the far right of its foot, on to the sectors', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { hero, stage, index, settledOn, shows } = filmChecks(page)
  const skip = hero.getByRole('link', { name: 'Explore Sectors', exact: true })
  await expect(skip).toHaveAttribute('href', '#home-case-studies')
  await toTower(page)
  await settledOn(0)
  // Up with the index once the film has arrived: on its line and as tall, at the right edge of the page's column, clear of the text.
  await expect(stage).toHaveClass(/is-arrived/)
  await expect(skip).toBeVisible()
  await expect.poll(() => skip.evaluate(link => getComputedStyle(link).opacity)).toBe('1')
  await expect(skip.locator('svg[aria-hidden="true"]')).toHaveCount(1)
  const button = (await skip.boundingBox())!
  const bar = (await index.locator('.home-film-index-body').boundingBox())!
  expect(Math.abs(button.y - bar.y)).toBeLessThanOrEqual(1)
  expect(Math.abs(button.height - bar.height)).toBeLessThanOrEqual(1)
  expect(button.x).toBeGreaterThan(bar.x + bar.width + 16)
  expect(button.x + button.width).toBeLessThanOrEqual(1440 - 16)
  expect(button.x + button.width).toBeGreaterThan(1440 - 80)
  expect(apart(button, await hero.locator('.home-film-intro').boundingBox())).toBe(true)
  // It stays through the services, clear of their text.
  await index.getByRole('button', { name: 'SCADA' }).click()
  await settledOn(2)
  await shows(2)
  await expect(skip).toBeVisible()
  expect(apart(await skip.boundingBox(), await hero.locator('.home-film-panel.is-shown').boundingBox())).toBe(true)
  // From the keyboard as by a click: the page goes on to the sectors, under the navigation, and the film is left behind.
  await skip.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => sectorsTop(page), { timeout: 8000 }).toBe(80)
  expect(await stageTop(page)).toBeLessThan(-200)
  await expect(page.locator('#home-case-studies').getByRole('heading', { name: 'Complex Systems. Clear Results.' })).toBeVisible()
})

test('Home hero keeps the way past the film on the index\'s line for as long as the index leaves room beside it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { hero, index, settledOn } = filmChecks(page)
  await toTower(page)
  await settledOn(0)
  /** The screen takes another size, and the page is put back where the film fills it. */
  const resize = async (width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.scrollTo({ top: Math.round(document.querySelector('.home-film-hold')!.getBoundingClientRect().top + scrollY), behavior: 'instant' }))
    await expect.poll(() => stageTop(page)).toBe(0)
  }
  // A folding phone opened out, on its side.
  await resize(890, 590)
  const skip = hero.getByRole('link', { name: 'Explore Sectors', exact: true })
  const lead = skip.locator('.home-film-skip-lead')
  const bar = index.locator('.home-film-index-body')
  /** Where the button stands against the index: how far to its right, how far off its line, and how far from the screen's right edge. */
  const place = async () => {
    const [button, pill] = [(await skip.boundingBox())!, (await bar.boundingBox())!]
    return { gap: Math.round(button.x - pill.x - pill.width), offLine: Math.round(Math.abs(button.y - pill.y)), fromEdge: Math.round(page.viewportSize()!.width - button.x - button.width), top: Math.round(button.y) }
  }
  await expect(skip).toBeVisible()
  // With its whole label, at the right of the index and on its line, inside the page.
  await expect.poll(async () => (await place()).offLine).toBeLessThanOrEqual(1)
  expect((await place()).gap).toBeGreaterThanOrEqual(8)
  expect((await place()).fromEdge).toBeGreaterThanOrEqual(16)
  expect(await lead.evaluate(part => part.getBoundingClientRect().width)).toBeGreaterThan(20)
  // A little narrower, the section's name and the arrow keep the place.
  await resize(820, 590)
  await expect.poll(() => lead.evaluate(part => part.getBoundingClientRect().width)).toBeLessThanOrEqual(1)
  await expect.poll(async () => (await place()).offLine).toBeLessThanOrEqual(1)
  expect((await place()).gap).toBeGreaterThanOrEqual(8)
  expect((await place()).fromEdge).toBeGreaterThanOrEqual(16)
  // Narrower still there is no room beside the index: the button goes up under the navigation, at the right, whole again.
  await resize(780, 590)
  await expect.poll(async () => (await place()).top).toBeLessThan(150)
  expect((await place()).top).toBeGreaterThan(Math.round((await page.locator('header.fixed').boundingBox())!.height))
  expect((await place()).fromEdge).toBeGreaterThanOrEqual(16)
  expect(await lead.evaluate(part => part.getBoundingClientRect().width)).toBeGreaterThan(20)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('Home hero keeps all its text, down to each way on, between the navigation and the index on low landscape screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { settledOn } = filmChecks(page)
  await toTower(page)
  await settledOn(0)
  /**
   * The least room, in px, left over the film's text under the navigation, and under it over the index: for the introduction and for
   * every service's text, the way on included. Each is laid out in its place whether it is the one shown or not, so all are measured at
   * once, by where their lines are set (a line still waiting to rise into place is read where it will stand).
   */
  const room = () => page.evaluate(() => {
    const hero = document.querySelector('#home-hero')!
    const navigation = document.querySelector('header.fixed')!.getBoundingClientRect().bottom
    const index = hero.querySelector('.home-film-index-body')!.getBoundingClientRect().top
    const blocks = [hero.querySelector<HTMLElement>('.home-film-intro')!, ...hero.querySelectorAll<HTMLElement>('.home-film-panel')]
    return blocks.reduce((least, block) => {
      const lines = ([...block.children] as HTMLElement[]).filter(line => line.offsetHeight > 0)
      const top = block.getBoundingClientRect().top
      const first = top + Math.min(...lines.map(line => line.offsetTop - block.offsetTop))
      const last = top + Math.max(...lines.map(line => line.offsetTop - block.offsetTop + line.offsetHeight))
      return { above: Math.min(least.above, Math.round(first - navigation)), below: Math.min(least.below, Math.round(index - last)), blocks: least.blocks + 1 }
    }, { above: Infinity, below: Infinity, blocks: 0 })
  })
  // A folding phone opened out, on its side (every service's way on had been under the index there, out of view); a small tablet and
  // a netbook; a laptop with the browser's bars showing; and the wide screen the spaces were set on, which keeps them.
  for (const [width, height] of [[890, 570], [720, 540], [1024, 600], [1280, 600], [1366, 657], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.scrollTo({ top: Math.round(document.querySelector('.home-film-hold')!.getBoundingClientRect().top + scrollY), behavior: 'instant' }))
    await expect.poll(() => stageTop(page)).toBe(0)
    const { above, below, blocks } = await room()
    expect(blocks, `${width}x${height}`).toBe(SERVICES + 1)
    expect(above, `${width}x${height}: room under the navigation`).toBeGreaterThanOrEqual(8)
    expect(below, `${width}x${height}: room over the index`).toBeGreaterThanOrEqual(8)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('a service button shows that its press was taken while its flight is still on its way', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // The flight to BMS is held back, as a slow connection holds it; the camera waits for it.
  let release = () => {}
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(/tower-film\/[^/]+\/t0-1\.mp4/, async route => { await held; await route.continue() })
  await page.goto('/')
  const { index, settledOn, stage } = filmChecks(page)
  await toTower(page)
  await settledOn(0)
  const bms = index.getByRole('button').nth(0)
  await expect(bms).not.toHaveAttribute('aria-busy', 'true')
  await bms.click()
  // Lit at once, and marked busy with a light passing across it, while the picture has yet to move.
  await expect(bms).toHaveAttribute('aria-current', 'step')
  await expect(bms).toHaveAttribute('aria-busy', 'true')
  expect(await bms.evaluate(button => getComputedStyle(button, '::after').animationName)).toBe('home-film-waiting')
  await expect(stage).toHaveAttribute('data-state', 'settled')
  await expect(index.locator('[aria-busy="true"]')).toHaveCount(1)
  // The video arrives: the camera sets off, and the mark goes.
  release()
  await expect(stage).toHaveAttribute('data-state', 'transitioning', { timeout: 15000 })
  await expect(index.locator('[aria-busy="true"]')).toHaveCount(0)
  await settledOn(1)
  await expect(index.locator('[aria-busy="true"]')).toHaveCount(0)
  // A press on the service already on screen asks for nothing, and marks nothing.
  await bms.click()
  await expect(index.locator('[aria-busy="true"]')).toHaveCount(0)
  // A press made mid-flight on the very service the camera is flying to is taken, and leaves no mark once the camera rests there.
  const scada = index.getByRole('button').nth(1)
  await scada.click()
  await expect(stage).toHaveAttribute('data-state', 'transitioning', { timeout: 15000 })
  await scada.evaluate((button: HTMLElement) => button.click())
  await expect(scada).toHaveAttribute('aria-busy', 'true')
  await settledOn(2)
  await expect(index.locator('[aria-busy="true"]')).toHaveCount(0)
})

test.describe('on a phone, the way past the film', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Home hero keeps the way past the film under the navigation, at the right, with room for a thumb', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const { hero, index, settledOn } = filmChecks(page)
    await toTower(page)
    await settledOn(0)
    // The section's name and the arrow are what a narrow phone shows; the whole label is still what is read out.
    const skip = hero.getByRole('link', { name: 'Explore Sectors', exact: true })
    await expect(skip).toBeVisible()
    await expect.poll(() => skip.evaluate(link => getComputedStyle(link).opacity)).toBe('1')
    expect(await skip.locator('.home-film-skip-lead').evaluate(lead => lead.getBoundingClientRect().width)).toBeLessThanOrEqual(1)
    const button = (await skip.boundingBox())!
    expect(button.height).toBeGreaterThanOrEqual(44)
    expect(button.x + button.width).toBeLessThanOrEqual(390 - 16)
    expect(button.x).toBeGreaterThan(195)
    expect(button.y).toBeGreaterThan((await page.locator('header.fixed').boundingBox())!.height)
    expect(apart(button, await hero.locator('.home-film-intro').boundingBox())).toBe(true)
    expect(apart(button, await index.boundingBox())).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await skip.tap()
    await expect.poll(() => sectorsTop(page), { timeout: 8000 }).toBe(80)
  })
})

test('Home, chosen again on the home page, glides back up from the tower film to the opening film, which the film starts from again', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await toTower(page)
  const { index, settledOn, shows } = filmChecks(page)
  await settledOn(0)
  await index.getByRole('button', { name: /^AI/ }).click()
  await settledOn(5)
  await expect(navMarked(page)).toHaveText('Solutions')
  const from = await page.evaluate(() => Math.round(scrollY))
  // Where the page stands on each frame of the way up, read in the page itself so that a slow test runner misses none of it.
  await page.evaluate(() => {
    const seen: number[] = []
    Object.assign(window, { seen })
    const note = () => { seen.push(Math.round(scrollY)); if (scrollY > 0) requestAnimationFrame(note) }
    requestAnimationFrame(note)
  })
  await page.locator('header.fixed nav').getByRole('link', { name: 'Home', exact: true }).click()
  await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 8000 }).toBe(0)
  // A glide, not a jump: it passes through many places on the way, never going back down.
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen)
  expect(new Set(seen.filter(top => top > 2 && top < from - 2)).size).toBeGreaterThan(12)
  expect(seen.every((top, frame) => frame === 0 || top <= seen[frame - 1] + 1)).toBe(true)
  await expect(navMarked(page)).toHaveText('Home')
  // Out of sight, the film has gone back to its opening view, and the way down starts there again, with the introduction.
  await settledOn(0)
  await toTower(page)
  await shows(0)
})

// The site returns to the top on every load (useScrollToTop), so a reload always flies in to the tower again.
test('Home hero flies in to the tower again after a reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const { settledOn } = filmChecks(page)
  await toTower(page)
  await settledOn(0)
  await page.mouse.move(720, 450)
  await page.keyboard.press('ArrowDown')
  await settledOn(1)
  await page.reload()
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await toTower(page)
  await settledOn(0)
})

test('Home hero rests on the tower with reduced motion, the chapters following as a list', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('#home-hero')
  await expect(hero).toHaveClass(/is-still/)
  await expect(hero.locator('video')).toHaveCount(0)
  await expect(hero.locator('.home-film-chapters img')).toHaveCount(LAST)
  await expect(hero.locator('.home-film-chapters img').first()).toHaveAttribute('src', /\/animations\/tower-film\/stills\/sd\/chapter-1\.webp/)
  // Each service with its still and its text, whole; the closing view a still alone.
  const list = hero.locator('.home-film-chapters')
  for (const [position, title] of serviceTitles.entries()) {
    await expect(list.getByRole('heading', { level: 2, name: title })).toBeAttached()
    await expect(list.locator(`a[href="${serviceRoutes[position]}"]`)).toHaveCount(1)
  }
  await expect(list.locator('.home-film-points li')).toHaveCount(SERVICES * 5)
  // No line under the headings; the BMS text: its five points, in place of the description and the three rows it had.
  await expect(list.locator('.home-film-text')).toHaveCount(0)
  const bms = list.locator('.home-film-chapter').filter({ has: page.getByRole('heading', { level: 2, name: serviceTitles[0] }) })
  await expect(bms.getByRole('list', { name: 'Building Management Systems: what it covers' }).getByRole('listitem')).toHaveText([
    'Centralized monitoring & control', 'HVAC, lighting & power automation', 'Security & life-safety integration', 'Real-time energy optimization',
    'Advanced analytics & Digital Twin integration',
  ])
  await expect(bms.getByText(/Integrate|Optimize|Modernize/)).toHaveCount(0)
  await expect(list.getByRole('img', { name: 'The smart tower, as it stands' })).toHaveCount(1)
  expect(await list.evaluate(wordsShown)).toContain('Intelligent Buildings. Smarter Performance.')
})

/** The hero's text and partners, over the opening film and nowhere else. */
const showsHeroText = async (page: Page) => {
  const opening = page.locator('#home-opening')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(opening.getByRole('heading', { level: 1, name: 'Artificial Intelligence Automation & Digitalization' })).toBeVisible()
  await expect(opening.getByText('Engineering Management Systems · Since 2016')).toBeVisible()
  await expect(opening.getByText('BMS · SCADA · IoT · AI · Digital Twin · Robotics')).toBeVisible()
  await expect(opening.getByRole('link', { name: 'Explore Solutions' })).toHaveAttribute('href', '/solutions')
  await expect(opening.getByRole('link', { name: 'View Sectors' })).toHaveAttribute('href', '/projects')
  await expect(opening.getByText('Technology Partners')).toBeVisible()
  await expect(page.getByText('Certified Partners')).toHaveCount(0)
  for (const partner of ['Siemens', 'Oracle']) await expect(opening.getByRole('img', { name: partner })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Cisco' })).toHaveCount(0)
}

test.describe('the opening film, above the tower', () => {
  test('plays first, with the hero text, and gives way to the tower film and back', async ({ page }) => {
    test.setTimeout(120000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const opening = page.locator('#home-opening')
    const { settledOn, shows, stage } = filmChecks(page)
    const playing = opening.locator('video.is-on')
    const paused = () => playing.evaluate(video => (video as HTMLVideoElement).paused)
    // It fills the screen and plays inline; the navigation is there once.
    await expect(playing).toHaveCount(1, { timeout: 15000 })
    expect(await paused()).toBe(false)
    expect(await playing.evaluate(video => (video as HTMLVideoElement).playsInline)).toBe(true)
    expect(await opening.locator('.home-opening-stage').evaluate(film => { const box = film.getBoundingClientRect(); return [box.top, box.width >= innerWidth - 20, Math.round(box.height)] })).toEqual([0, true, 900])
    await expect(page.locator('header.fixed')).toHaveCount(1)
    await showsHeroText(page)
    await opening.getByRole('button', { name: 'Pause the film' }).click()
    await expect.poll(paused).toBe(true)
    await opening.getByRole('button', { name: 'Play the film' }).click()
    await expect.poll(paused).toBe(false)

    // The wheel scrolls the page here as anywhere: part of the way, and it stays there, the flight not yet begun.
    await page.mouse.move(720, 450)
    await page.mouse.wheel(0, 200)
    await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBeGreaterThan(120)
    await page.waitForTimeout(900)
    expect(await page.evaluate(() => scrollY)).toBeLessThan(300)
    await expect(stage).not.toHaveAttribute('data-state')
    // However hard the visitor scrolls, the page comes to rest on the tower film, at its first view.
    // (Only until the page is there: a turn made after the camera has landed is a new gesture.)
    // The way there is counted in turns of the wheel, not in time: a slow test runner turns it less often.
    for (let notch = 0; notch < 60 && await pastTower(page) < 0; notch++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(20) }
    await settledOn(0)
    await shows(0)
    expect(await stageTop(page)).toBe(0)
    expect(await paused()).toBe(true)

    // Back from the first view, the page scrolls up and the opening film plays on.
    await page.waitForTimeout(800)
    for (let notch = 0; notch < 26; notch++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(30) }
    await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBe(0)
    await expect.poll(paused).toBe(false)
    // By key, down to the film and back up out of it, to the opening film clear of its text.
    for (let press = 0; press < 3; press++) { await page.keyboard.press('PageDown'); await page.waitForTimeout(700) }
    await expect.poll(() => stageTop(page), { timeout: 5000 }).toBe(0)
    await page.waitForTimeout(600)
    await page.keyboard.press('ArrowUp')
    await expect.poll(async () => await page.evaluate(() => Math.round(scrollY)) - await aboveTower(page), { timeout: 5000 }).toBe(0)
    await expect(opening.locator('.home-opening-stage')).toHaveAttribute('data-view', 'clear')
    await expect.poll(paused).toBe(false)
  })

  test('goes from its first part to its second, and from its end to its beginning', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const playing = page.locator('#home-opening video.is-on')
    const source = () => playing.evaluate(video => (video as HTMLVideoElement).currentSrc.replace(/.*-(\d)\.mp4.*/, '$1'))
    await expect(playing).toHaveCount(1, { timeout: 15000 })
    expect(await source()).toBe('1')
    for (const next of ['2', '1']) {
      await playing.evaluate(video => { (video as HTMLVideoElement).currentTime = (video as HTMLVideoElement).duration - 4 })
      await expect.poll(source, { timeout: 15000 }).toBe(next)
      await expect(playing).toHaveCount(1)
    }
  })

  test('is heard by default when allowed, without a break in the playing, and is silent away from its section', async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    const opening = page.locator('#home-opening')
    const playing = opening.locator('video.is-on')
    await expect(playing).toHaveCount(1, { timeout: 15000 })
    await playing.evaluate(element => {
      const video = element as HTMLVideoElement
      Object.assign(window, { breaks: [] as string[] })
      for (const type of ['pause', 'seeking', 'emptied', 'loadstart', 'waiting']) video.addEventListener(type, () => (window as unknown as { breaks: string[] }).breaks.push(type))
    })
    const sound = () => playing.evaluate(element => { const video = element as HTMLVideoElement; return video.muted ? 0 : video.volume })
    const at = () => playing.evaluate(video => (video as HTMLVideoElement).currentTime)
    const unmute = opening.getByRole('button', { name: 'Unmute the film' })
    const mute = opening.getByRole('button', { name: 'Mute the film', exact: true })
    await expect.poll(sound).toBe(1)
    const before = await at()
    await mute.click()
    await expect.poll(sound).toBe(0)
    await expect(unmute).toBeVisible()
    await unmute.click()
    await expect.poll(sound).toBe(1)
    const after = await at()
    expect(after).toBeGreaterThan(before)
    expect(after - before).toBeLessThan(15)
    expect(await page.evaluate(() => (window as unknown as { breaks: string[] }).breaks)).toEqual([])
    // One player is heard at a time, and the tower film has no sound of its own.
    expect(await page.locator('video').evaluateAll(videos => videos.filter(video => !(video as HTMLVideoElement).muted).length)).toBe(1)

    // Down at the tower it has faded out and stopped; back up it plays on from there, heard again.
    await toTower(page)
    await expect.poll(() => playing.evaluate(video => (video as HTMLVideoElement).paused)).toBe(true)
    expect(await sound()).toBe(0)
    expect(await page.locator('video').evaluateAll(videos => videos.every(video => (video as HTMLVideoElement).muted))).toBe(true)
    const left = await at()
    await filmChecks(page).settledOn(0)
    await page.keyboard.press('ArrowUp')
    await expect.poll(async () => await page.evaluate(() => Math.round(scrollY)) - await aboveTower(page), { timeout: 5000 }).toBe(0)
    await expect.poll(sound).toBe(1)
    expect(await at()).toBeGreaterThanOrEqual(left)

    // The choice holds as the visitor goes around the site and comes back.
    await page.keyboard.press('Home')
    await expect(opening.locator('.home-opening-stage')).toHaveAttribute('data-view', 'text', { timeout: 5000 })
    await opening.getByRole('link', { name: 'View Sectors' }).click()
    await expect(page).toHaveURL(/\/projects/)
    await page.goBack()
    await expect(playing).toHaveCount(1, { timeout: 15000 })
    await expect(mute).toBeVisible()
    await expect.poll(sound).toBe(1)
  })

  /** As Chrome and Safari answer before the visitor has touched the page: no sound until a click (scrolling does not count). */
  const soundHeldBackUntilClick = (page: Page) => page.addInitScript(() => {
    let blocked = true
    window.addEventListener('click', () => { blocked = false }, { capture: true })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { return !blocked || this.muted ? play.call(this) : Promise.reject(new DOMException('Not allowed', 'NotAllowedError')) }
  })

  test('goes on muted where the browser will not let it start with sound', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await soundHeldBackUntilClick(page)
    await page.goto('/')
    const opening = page.locator('#home-opening')
    await expect(opening.locator('video.is-on')).toHaveCount(1, { timeout: 15000 })
    expect(await opening.locator('video.is-on').evaluate(video => (video as HTMLVideoElement).muted && !(video as HTMLVideoElement).paused)).toBe(true)
    // Only the speaker button says so: no prompt over the controls.
    await expect(opening.getByRole('button', { name: 'Unmute the film' })).toBeVisible()
    await expect(opening.getByText('Turn sound on')).toHaveCount(0)
    await opening.getByRole('button', { name: 'Unmute the film' }).click()
    await expect(opening.locator('video.is-on')).toHaveJSProperty('muted', false)
    await expect(opening.getByRole('button', { name: 'Pause the film' })).toBeVisible()
  })

  test('is heard after the first click anywhere, even one made down at the tower film', async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await soundHeldBackUntilClick(page)
    await page.goto('/')
    const opening = page.locator('#home-opening')
    const playing = opening.locator('video.is-on')
    const sound = () => playing.evaluate(element => { const video = element as HTMLVideoElement; return video.muted ? 0 : video.volume })
    const paused = () => playing.evaluate(video => (video as HTMLVideoElement).paused)
    const scrollTop = (top: 'tower' | 0) => page.evaluate(to => {
      window.scrollTo({ top: to === 'tower' ? document.getElementById('home-hero')!.getBoundingClientRect().top + scrollY : to, behavior: 'instant' })
    }, top)
    await expect(playing).toHaveCount(1, { timeout: 15000 })
    await expect(opening.getByRole('button', { name: 'Unmute the film' })).toBeVisible()
    // Down at the tower film without a click or a key (which would let the browser play sound): the opening film is out of sight and stops.
    await scrollTop('tower')
    await expect.poll(paused).toBe(true)
    expect(await sound()).toBe(0)
    // A click there, on the tower's picture: back up, the opening film plays on with its sound.
    await page.mouse.click(720, 450)
    await scrollTop(0)
    await expect.poll(() => page.evaluate(() => Math.round(scrollY)), { timeout: 5000 }).toBe(0)
    await expect.poll(sound).toBe(1)
    expect(await paused()).toBe(false)
    await expect(opening.getByRole('button', { name: 'Mute the film', exact: true })).toBeVisible()
  })

  test('stands still with reduced motion until it is played', async ({ page }) => {
    await page.goto('/')
    const opening = page.locator('#home-opening')
    await showsHeroText(page)
    await page.waitForTimeout(1500)
    await expect(opening.locator('video.is-on')).toHaveCount(0)
    await opening.getByRole('button', { name: 'Play the film' }).click()
    await expect(opening.locator('video.is-on')).toHaveCount(1, { timeout: 15000 })
  })
})
