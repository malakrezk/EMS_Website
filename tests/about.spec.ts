import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/about', { waitUntil: 'domcontentloaded' })
})

test('the About page opens with what EMS is, since when and where', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Engineering the systems behind\s+buildings and infrastructure\./)
  const facts = page.locator('.about-fact')
  await expect(facts).toHaveCount(4)
  // The company's start, in Dubai, and its start in Egypt are two dates, and both are given.
  await expect(facts.nth(0)).toHaveText(/Established\s*2010 in Dubai · Egypt since 2016/)
  await expect(facts.nth(1)).toContainText('New Cairo · Riyadh · Muscat')
  await expect(facts.nth(3)).toContainText('Technology Partners')
  await expect(facts.nth(3)).toContainText('Siemens · Oracle')
  await expect(page.getByRole('link', { name: 'Talk to our team' })).toHaveAttribute('href', '/contact')
})

test('the About page uses the site heading typeface', async ({ page }) => {
  for (const heading of [page.getByRole('heading', { level: 1 }), page.locator('#about-story-title'), page.locator('#about-closing-title')]) {
    await expect(heading).toHaveCSS('font-family', /Playfair Display/)
  }
})

test('the About page shows the three offices on a map, one office open at a time', async ({ page }) => {
  const steps = page.locator('.about-route-step')
  await steps.first().scrollIntoViewIfNeeded()
  await expect(steps.locator('.about-route-title')).toHaveText(['Established in Egypt', 'Expanded in Saudi Arabia', 'Expanded in Oman'])
  await expect(steps.locator('.about-address-place')).toHaveText(['New Cairo, Egypt', 'Riyadh, Saudi Arabia', 'Muscat, Oman'])
  await expect(page.getByRole('img', { name: 'Map of Egypt, Saudi Arabia and Oman, with the EMS offices in New Cairo, Riyadh and Muscat joined by a line' })).toBeVisible()

  const toggles = steps.getByRole('button')
  const markers = page.locator('.about-map-marker')
  /** Which office is open, by the list's buttons and by the map's markers, and which country is lit on the map. */
  const chosen = async () => ({
    open: await toggles.evaluateAll(all => all.map(toggle => toggle.getAttribute('aria-expanded'))),
    pressed: await markers.evaluateAll(all => all.map(marker => marker.getAttribute('aria-pressed'))),
    lit: await page.locator('.about-map-country').evaluateAll(all => all.map(country => country.classList.contains('is-active'))),
  })
  // Egypt's office is open first; the others are closed, out of sight and out of a screen reader's reach.
  expect(await chosen()).toEqual({ open: ['true', 'false', 'false'], pressed: ['true', 'false', 'false'], lit: [true, false, false] })
  await expect(steps.nth(0).locator('.about-address')).toBeVisible()
  await expect(steps.nth(0).locator('.about-address')).toContainText('Bayram El-Tunsi St., El Nargis 2, Fifth Settlement')
  await expect(steps.nth(1).locator('.about-address')).toBeHidden()
  await expect(page.getByRole('region', { name: 'Expanded in Saudi Arabia' })).toHaveCount(0)

  // Pressing a city on the map opens that country's office and lights the country.
  await page.getByRole('button', { name: 'Riyadh, Saudi Arabia: show this office' }).click()
  expect(await chosen()).toEqual({ open: ['false', 'true', 'false'], pressed: ['false', 'true', 'false'], lit: [false, true, false] })
  await expect(page.getByRole('region', { name: 'Expanded in Saudi Arabia' })).toContainText('Ibn Katheer, King Abdulaziz Dist.')
  await expect(steps.nth(0).locator('.about-address')).toBeHidden()

  // So does choosing a country in the list, with the keyboard.
  await toggles.nth(2).focus()
  await page.keyboard.press('Enter')
  expect(await chosen()).toEqual({ open: ['false', 'false', 'true'], pressed: ['false', 'false', 'true'], lit: [false, false, true] })
  await expect(page.getByRole('region', { name: 'Expanded in Oman' })).toContainText('18 November Street, Authaiba')

  // The markers stand on the map from west to east, each large enough for a finger, and telephone numbers are left to the Contact page.
  const boxes = await markers.evaluateAll(all => all.map(marker => marker.getBoundingClientRect()).map(({ x, width, height }) => ({ x, width, height })))
  expect(boxes[0].x).toBeLessThan(boxes[1].x)
  expect(boxes[1].x).toBeLessThan(boxes[2].x)
  for (const box of boxes) expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await expect(page.locator('.about-presence')).not.toContainText('+')
  await expect(page.getByRole('link', { name: 'Phone numbers and enquiries' })).toHaveAttribute('href', '/contact')

  // With motion the line from office to office is drawn as the map comes into view, and an office opens by its own height.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('.about-presence').scrollIntoViewIfNeeded()
  await expect(page.locator('.about-presence')).toHaveClass(/is-entered/)
  await expect.poll(() => page.locator('.about-map-link').evaluateAll(all => all.map(link => getComputedStyle(link).strokeDashoffset)), { timeout: 8000 }).toEqual(['0px', '0px'])
  await toggles.nth(0).click()
  await expect(steps.nth(0).locator('.about-address')).toBeVisible()
  await expect.poll(() => steps.nth(2).locator('.about-route-panel').evaluate(panel => panel.getBoundingClientRect().height)).toBe(0)

  // On a phone the map still fits the screen.
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the About page dates the history EMS gives', async ({ page }) => {
  const history = page.getByRole('list', { name: 'Our history' }).getByRole('listitem')
  await expect(history.locator('.about-history-year')).toHaveText(['2010', '2016', '2020'])
  await expect(history.locator('h3')).toHaveText(['Established in Dubai', 'Operations begin in Egypt', 'Siemens technology partnership'])
  await expect(history.nth(0)).toContainText('EMS starts in Dubai as a general contractor')
  await expect(history.nth(1)).toContainText('EMS expands into Egypt as an MEP contracting firm')
  await expect(history.nth(2)).toContainText('Siemens becomes an EMS technology partner')
  await expect(page.locator('main')).toContainText('over 15 years of experience')
  // The heading over the timeline tells the two starts apart, and the page nowhere says that EMS began in Egypt.
  await expect(page.locator('#about-history-title')).toHaveText(/Established in 2010\.\s*In Egypt since 2016\./)
  for (const absent of ['Founded in Egypt', 'began in Egypt', 'Since 2016, EMS']) await expect(page.locator('main')).not.toContainText(absent)
  // Each date has its picture: the map with Dubai marked, then an EMS dashboard and a smart building.
  await history.first().scrollIntoViewIfNeeded()
  await expect(history.nth(0).getByRole('img', { name: 'Map of the Gulf with Dubai marked' })).toBeVisible()
  for (const [place, name] of [[1, /EMS SCADA dashboard/], [2, /A smart building at dusk with its lighting, energy, security and elevator systems/]] as const) {
    const picture = history.nth(place).getByRole('img', { name })
    await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  }
})

test('the About page links to every solution and sector', async ({ page }) => {
  const solutions = page.getByRole('list', { name: 'Our solutions' }).getByRole('link')
  await expect(solutions).toHaveCount(6)
  for (const path of ['building-management', 'scada', 'iot', 'artificial-intelligence', 'digital-twin', 'robotics-iot']) {
    await expect(page.locator(`.about-solution[href="/services/${path}"]`)).toHaveCount(1)
  }
  await expect(page.getByRole('list', { name: 'Sectors we serve' }).getByRole('link')).toHaveText(['Towers', 'Compounds', 'Hospitals', 'Factories', 'Water', 'Data Center'])
})

test('the About page claims only what EMS has confirmed', async ({ page }) => {
  const main = page.locator('main')
  await expect(page.getByRole('heading', { name: 'Eng. Ahmed El-Zayat' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Eng. Ahmed El-Zayat, Founder & CEO of EMS' })).toBeVisible()
  // The partners' logos are fetched as their section comes near.
  await page.locator('#about-technology-title').scrollIntoViewIfNeeded()
  await expect(page.getByRole('img', { name: 'Siemens logo' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Oracle logo' })).toBeVisible()
  for (const absent of ['Certified', 'vendor partner', 'Elzayat', 'AWS', 'Cisco', 'Python', 'Technology platforms', 'Connected layers']) await expect(main).not.toContainText(absent)
})

test('the About page shows its technology partners on the ring the Home page shows them on', async ({ page }) => {
  const section = page.locator('section[aria-labelledby="about-technology-title"]')
  await section.scrollIntoViewIfNeeded()
  // With reduced motion (the project's default here) the ring stands still as one card per partner.
  await expect(section.locator('.partners-ring-card:not([aria-hidden="true"])')).toHaveCount(2)
  for (const name of ['Siemens', 'Oracle']) {
    const logo = section.getByAltText(`${name} logo`)
    await expect(logo).toHaveAttribute('src', `/${name.toLowerCase()}.png`)
    await expect.poll(() => logo.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  }
  // Under the ring, what each partner stands for in EMS's work, and nothing about what EMS sells.
  await expect(section.locator('.about-brand')).toHaveText([/Siemens\s*Industrial automation & control/, /Oracle\s*Databases & enterprise data/])
  await expect(section).not.toContainText('supplies')
  await expect(section.getByRole('link')).toHaveCount(0)
  // A short section: its heading and text are a step smaller than the other sections'.
  const size = (selector: string) => page.locator(selector).first().evaluate(element => parseFloat(getComputedStyle(element).fontSize))
  expect(await size('#about-technology-title')).toBeLessThan(await size('#about-story-title'))
  expect(await size('#about-technology-title')).toBeGreaterThanOrEqual(26)
  for (const text of ['.about-technology .about-head-intro', '.about-technology .about-brand .about-copy']) expect(await size(text)).toBeGreaterThanOrEqual(15)
  // With motion the ring turns, as on the Home page, and stays within the page.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const ring = section.locator('.partners-ring-track')
  await expect(ring.locator('.partners-ring-card')).toHaveCount(8)
  await expect(ring).toHaveCSS('animation-name', 'partnersRingTurn')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the About page shows its history as a timeline, the years in large numerals that roll in', async ({ page }) => {
  const steps = page.getByRole('list', { name: 'Our history' }).getByRole('listitem')
  // To a screen reader each year is one picture of numerals, named by the year, and no digit is read by itself.
  await expect(steps.locator('.about-history-year')).toHaveCount(3)
  for (const [place, year] of ['2010', '2016', '2020'].entries()) await expect(steps.nth(place).getByRole('img', { name: year, exact: true })).toHaveCount(1)
  await expect(steps.locator('.about-history-digit:not([aria-hidden="true"])')).toHaveCount(0)
  // Numerals, not a line of text: at least three times the size of the text they stand over.
  const [numerals, text] = await steps.first().evaluate(step => ['.about-history-year', '.about-copy'].map(part => parseFloat(getComputedStyle(step.querySelector(part) as Element).fontSize)))
  expect(numerals).toBeGreaterThanOrEqual(text * 3)

  /** How much of each step shows: all of it (its digits, its point, its text, the rail drawn through it), none of it, or part. */
  const state = () => steps.evaluateAll(all => all.map(step => {
    const look = (part: string, pseudo?: string) => getComputedStyle(step.querySelector(part) as Element, pseudo)
    const digits = [...step.querySelectorAll('.about-history-digit > span')].map(digit => getComputedStyle(digit))
    const shown = [...digits.map(digit => digit.opacity), look('.about-history-point').opacity, look('.about-copy').opacity]
    const rail = look('.about-history-rail', '::before').transform
    if (shown.every(opacity => opacity === '1') && rail === 'none' && digits.every(digit => digit.transform === 'none')) return 'drawn'
    return shown.every(opacity => opacity === '0') && rail !== 'none' ? 'hidden' : 'arriving'
  }))
  // With reduced motion (the project's default here) the whole timeline stands in place, seen or not.
  expect(await state()).toEqual(['drawn', 'drawn', 'drawn'])

  // With motion nothing of a step shows until it comes into view. Side by side, the rail is then drawn through one step after another.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(state).toEqual(['hidden', 'hidden', 'hidden'])
  expect(await steps.evaluateAll(all => all.map(step => getComputedStyle(step.querySelector('.about-history-rail') as Element, '::before').transitionDelay))).toEqual(['0s', '0.45s', '0.9s'])
  await page.locator('.about-history').scrollIntoViewIfNeeded()
  await expect.poll(state, { timeout: 8000 }).toEqual(['drawn', 'drawn', 'drawn'])
  await expect(steps.locator('.about-history-year')).toHaveText(['2010', '2016', '2020'])

  // On a phone the steps stand one under another, the rail down their left, and the page keeps to the screen.
  await page.setViewportSize({ width: 390, height: 844 })
  const boxes = await steps.evaluateAll(all => all.map(step => {
    const left = (part: string) => (step.querySelector(part) as Element).getBoundingClientRect().left
    return { top: step.getBoundingClientRect().top, railBeforeYear: left('.about-history-point') < left('.about-history-year') }
  }))
  expect(boxes.map(box => box.railBeforeYear)).toEqual([true, true, true])
  expect(boxes[0].top).toBeLessThan(boxes[1].top)
  expect(boxes[1].top).toBeLessThan(boxes[2].top)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('one line joins the offices and runs on after the last', async ({ page }) => {
  const steps = page.locator('.about-route-step')
  await steps.last().scrollIntoViewIfNeeded()
  const lines = await steps.evaluateAll(all => all.map(step => {
    const line = getComputedStyle(step, '::before')
    return { drawn: line.content !== 'none', top: parseFloat(line.top), length: parseFloat(line.height), colours: line.backgroundImage, step: step.getBoundingClientRect().height }
  }))
  // Every office has its stretch of the line, in the same colours: the last one too.
  expect(lines.map(line => line.drawn)).toEqual([true, true, true])
  expect(new Set(lines.map(line => line.colours)).size).toBe(1)
  // Each stretch runs from under its own marker to the end of its step, where the next marker stands; the last runs on as far.
  for (const line of lines) {
    expect(line.length).toBeGreaterThan(10)
    expect(line.top + line.length).toBeCloseTo(line.step, 0)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('the About page counts only what the site itself shows, and shows EMS dashboards by name', async ({ page }) => {
  const section = page.locator('section[aria-labelledby="about-evidence-title"]')
  await section.scrollIntoViewIfNeeded()
  const stats = section.locator('.about-stat')
  // To a screen reader each figure is the figure itself; the count is only for the eye.
  const years = new Date().getFullYear() - 2010
  await expect(stats.locator('dd .sr-only')).toHaveText([String(years), '3', '6', '6'])
  await expect(stats.locator('dt')).toHaveText(['Years since EMS was established in 2010', 'Countries: Egypt, Saudi Arabia and Oman', 'Solution areas, from BMS to robotics', 'Sectors served'])
  // With reduced motion (the project's default here) the figures stand as they are.
  await expect(stats.locator('dd [aria-hidden="true"]')).toHaveText([String(years), '3', '6', '6'])

  const dashboards = section.getByRole('list', { name: 'Project dashboards' }).getByRole('listitem')
  await expect(dashboards.locator('h3')).toHaveText(['Suez Medical Complex', 'Park Lane', 'CN-05 Tower', 'Investors-Ext Sewage Lifting Station'])
  await expect(dashboards.getByRole('link')).toHaveText(['Explore Hospitals', 'Explore Compounds', 'Explore Towers', 'Explore Water'])
  for (const place of [0, 1, 2, 3]) {
    const picture = dashboards.nth(place).getByRole('img')
    await picture.scrollIntoViewIfNeeded()
    await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  }
  // Nothing here is a count of projects, clients or staff: EMS has not given those.
  for (const absent of ['clients', 'employees', 'projects delivered', '%']) await expect(section).not.toContainText(absent)

  // With motion the figures count up to the same values as they come into view.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await section.locator('.about-stats').scrollIntoViewIfNeeded()
  await expect(stats.locator('dd [aria-hidden="true"]')).toHaveText([String(years), '3', '6', '6'], { timeout: 8000 })
})

test('the About page opens and closes as designed', async ({ page }) => {
  // The headline stands in two masked lines, the second in the accent colour; with reduced motion both are in place at once.
  const lines = page.locator('.about-hero-line')
  await expect(lines).toHaveCount(2)
  await expect(lines.nth(1)).toHaveClass(/is-accent/)
  for (const line of await lines.all()) await expect(line).toHaveCSS('overflow', 'hidden')
  expect(await page.locator('.about-hero-line-text').evaluateAll(all => all.map(text => getComputedStyle(text).transform))).toEqual(['none', 'none'])
  await expect(page.locator('.about-hero-light')).toHaveCSS('animation-name', 'none')
  const hero = page.getByRole('img', { name: /Control room with the Engineering Management Systems name on the wall/ })
  await expect.poll(() => hero.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)

  // The closing band keeps its headline, and its first button leads to the engineering team.
  const closing = page.locator('.about-closing')
  await closing.scrollIntoViewIfNeeded()
  await expect(closing.getByRole('heading', { level: 2 })).toHaveText("Let's Engineer What's Next.")
  await expect(closing.getByRole('link', { name: 'Talk to Our Engineering Team' })).toHaveAttribute('href', '/contact')
  await expect(closing.getByRole('link', { name: 'Explore Our Projects' })).toHaveAttribute('href', '/projects')

  // With motion the headline rises into place, the light over the room moves, and the page never grows wider than the screen.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('.about-hero-light')).toHaveCSS('animation-name', 'about-hero-light')
  await expect.poll(() => page.locator('.about-hero-line-text').evaluateAll(all => all.every(text => ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(text).transform))), { timeout: 8000 }).toBe(true)
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
