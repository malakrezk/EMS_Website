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
  // Each date has its picture: the map with Dubai marked, then an EMS dashboard and the Siemens mark.
  await history.first().scrollIntoViewIfNeeded()
  await expect(history.nth(0).getByRole('img', { name: 'Map of the Gulf with Dubai marked' })).toBeVisible()
  for (const [place, name] of [[1, /EMS SCADA dashboard/], [2, 'Siemens']] as const) {
    const picture = history.nth(place).getByRole('img', { name })
    await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  }
})

test('the About page names every solution, each leading to the Solutions page, and names every sector without linking it', async ({ page }) => {
  const solutions = page.getByRole('list', { name: 'Our solutions' }).getByRole('link')
  await expect(solutions.locator('.about-solution-title')).toHaveText([
    'Building Management Systems', 'SCADA & Infrastructure Control', 'Internet of Things', 'Artificial Intelligence', 'Digital Twin', 'Robotics & IoT',
  ])
  // Each leads to the Solutions page, where the solutions are together, not to a page of its own.
  for (const link of await solutions.all()) await expect(link).toHaveAttribute('href', '/solutions')
  // The sectors are named, each with its icon and the systems EMS brings to it; choosing one leads nowhere.
  const sectors = page.getByRole('list', { name: 'Sectors we serve' })
  await expect(sectors.locator('li .about-sector-name')).toHaveText(['Towers', 'Compounds', 'Hospitals', 'Factories', 'Water', 'Data Center'])
  await expect(sectors.locator('li .about-sector-badge[aria-hidden="true"] > svg')).toHaveCount(6)
  await expect(sectors.locator('li .about-sector-tags').first()).toHaveText('BMS ENERGY IoT AI')
  await expect(sectors.locator('a, button, [role="link"], [tabindex]')).toHaveCount(0)
  await sectors.locator('li').nth(2).click()
  await expect(page).toHaveURL(/\/about$/)
  // A solution, chosen, opens the Solutions page.
  await solutions.nth(3).click()
  await expect(page).toHaveURL(/\/solutions$/)
  await expect(page.locator('h1:visible')).toBeVisible()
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
  // Each leads to the Sectors page, where all the sectors are together, not to a page of its own sector.
  for (const link of await dashboards.getByRole('link').all()) await expect(link).toHaveAttribute('href', '/projects')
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

test('the About page says who EMS is in two lines, one picture and three facts', async ({ page }) => {
  const section = page.locator('#about-story')
  await section.scrollIntoViewIfNeeded()
  await expect(section.locator('.about-eyebrow')).toHaveText('Who we are')
  await expect(page.locator('#about-story-title')).toHaveText(/Driven by Engineering\.\s+Defined by Innovation\./)
  await expect(section.locator('.about-story-lead')).toHaveText('We integrate engineering, automation and digital intelligence to create smarter, safer and more efficient infrastructure.')
  // The heading stands in two masked lines; with reduced motion (the project's default here) both are in place at once.
  const lines = section.locator('.about-story-line')
  await expect(lines).toHaveCount(2)
  for (const line of await lines.all()) await expect(line).toHaveCSS('overflow', 'hidden')
  expect(await section.locator('.about-story-line-text').evaluateAll(all => all.map(line => getComputedStyle(line).transform))).toEqual(['none', 'none'])
  // The long paragraphs and the words laid over the picture are gone from here.
  for (const absent of ['Built around engineering', 'EMS connects MEP engineering', 'Integrated engineering', 'From physical systems to operational clarity']) await expect(section).not.toContainText(absent)

  // One picture: an EMS project's own screen, seen whole, in a plain hairline frame with nothing written over it.
  const picture = section.getByRole('img')
  await expect(picture).toHaveCount(1)
  await expect(picture).toHaveAttribute('alt', /^EMS operating dashboard for the Park Lane development/)
  await expect.poll(() => picture.evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
  await expect(section.locator('figcaption')).toHaveCount(0)
  const frame = await section.locator('.about-story-figure').evaluate(figure => {
    const { width, height } = figure.getBoundingClientRect()
    const style = getComputedStyle(figure)
    return { ratio: width / height, radius: parseFloat(style.borderRadius), shadow: style.boxShadow, covered: getComputedStyle(figure, '::after').content }
  })
  expect(frame.ratio).toBeCloseTo(1672 / 941, 1)
  expect(frame.radius).toBeLessThanOrEqual(4)
  expect(frame).toMatchObject({ shadow: 'none', covered: 'none' })

  // Three facts, each of which the page bears out further down: the first year of the history, the offices on the map, and ZETA.
  const facts = section.locator('.about-highlight')
  await expect(facts.locator('dt')).toHaveText(['Established', 'Regional Offices', 'Connected Operations'])
  await expect(facts.locator('dd')).toHaveText([/2010/, /03/, 'ZETA'])
  // To a screen reader each figure is the figure itself; the count is only for the eye.
  await expect(facts.locator('dd .sr-only')).toHaveText(['2010', '3'])
  await expect(facts.locator('dd [aria-hidden="true"]')).toHaveText(['2010', '03'])
  await expect(page.getByRole('list', { name: 'Our history' }).locator('.about-history-year').first()).toHaveText('2010')
  await expect(page.locator('.about-route-step')).toHaveCount(3)
  await expect(page.locator('main')).toContainText('ZETA brings live systems, data, dashboards and digital context into one clear operating environment.')

  // The company's mission, vision and values still stand in the section.
  await expect(section.locator('.about-principle h3')).toHaveText(['Our Mission', 'Our Vision'])
  await expect(section.locator('.about-value-list h4')).toHaveText(['Innovation', 'Reliability', 'Excellence', 'Partnership'])

  // The facts stand abreast at every width, parted by hairlines and not set in cards, and nothing runs past its column or the screen.
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const row = await facts.evaluateAll(all => all.map(fact => {
      const style = getComputedStyle(fact)
      return {
        top: Math.round(fact.getBoundingClientRect().top),
        card: style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.boxShadow !== 'none' || parseFloat(style.borderTopWidth) > 0,
        divider: getComputedStyle(fact, '::before').content === 'none' ? 0 : parseFloat(getComputedStyle(fact, '::before').width),
        fits: [...fact.querySelectorAll('dt, dd')].every(part => part.scrollWidth <= part.clientWidth + 1),
      }
    }))
    expect(new Set(row.map(fact => fact.top)).size, `one row at ${width}px`).toBe(1)
    expect(row.map(fact => fact.card)).toEqual([false, false, false])
    expect(row.map(fact => fact.divider)).toEqual([0, 1, 1])
    expect(row.map(fact => fact.fits), `fits at ${width}px`).toEqual([true, true, true])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }

  // "Discover Our Story" leads, by keyboard too, to the history below; its first line stops clear of the fixed header, on a phone as well.
  const link = section.getByRole('link', { name: 'Discover Our Story' })
  await expect(link).toHaveAttribute('href', '#about-history')
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/about#about-history$/)
  const history = page.locator('#about-history')
  await expect(history).toHaveAttribute('aria-labelledby', 'about-history-title')
  await expect.poll(() => history.evaluate(target => Math.abs(target.getBoundingClientRect().top - 40))).toBeLessThanOrEqual(2)
  const clearance = await history.evaluate(target => (target.querySelector('.about-eyebrow') as Element).getBoundingClientRect().top - (document.querySelector('header') as Element).getBoundingClientRect().bottom)
  expect(clearance).toBeGreaterThan(8)
})

test('with motion, who EMS is arrives in turn and can be reached before it does', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload({ waitUntil: 'domcontentloaded' })
  const section = page.locator('#about-story')
  const facts = section.locator('.about-highlight')
  await expect(facts).toHaveCount(3)
  /** How far each line of the heading still has to rise, in pixels. */
  const sunk = () => section.locator('.about-story-line-text').evaluateAll(all => all.map(line => new DOMMatrix(getComputedStyle(line).transform).m42))
  const covering = () => section.locator('.about-story-figure').evaluate(figure => getComputedStyle(figure).clipPath)

  // Below the first screen nothing of it shows yet: the lines wait under their masks, the picture is covered, the figures have not counted.
  for (const depth of await sunk()) expect(depth).toBeGreaterThan(20)
  expect(await covering()).toMatch(/^inset\(0(%|px)? 0(%|px)? 0(%|px)? 100%\)$/)
  await expect(facts.locator('dd [aria-hidden="true"]')).toHaveText(['2000', '00'])
  await expect(facts.locator('dd .sr-only')).toHaveText(['2010', '3'])

  // What has not arrived is only unseen, not removed: the link takes the keyboard's focus, and that brings the section into view.
  const link = section.getByRole('link', { name: 'Discover Our Story' })
  await link.focus()
  await expect(link).toBeFocused()
  await section.evaluate(target => target.scrollIntoView({ behavior: 'instant', block: 'start' }))

  // Then the lines rise into place, the mask draws back from the picture, and the figures count up, once, to what they are.
  await expect.poll(async () => (await sunk()).every(depth => Math.abs(depth) < .5), { timeout: 8000 }).toBe(true)
  await expect.poll(covering, { timeout: 8000 }).toMatch(/^(none|inset\(0(%|px)?( 0(%|px)?){0,3}\))$/)
  await expect(facts.locator('dd [aria-hidden="true"]')).toHaveText(['2010', '03'], { timeout: 8000 })
  for (const part of ['.about-story-lead', '.about-story-more']) await expect(section.locator(part)).toHaveCSS('opacity', '1')
  for (const fact of await facts.all()) await expect(fact).toHaveCSS('opacity', '1')

  // The picture travels against the page by a few pixels only, and is never scaled.
  for (const top of [0, 200, 500]) {
    await section.evaluate((target, by) => window.scrollTo({ top: target.getBoundingClientRect().top + scrollY + by, behavior: 'instant' }), top)
    const drift = await section.locator('.about-story-picture').evaluate(picture => new DOMMatrix(getComputedStyle(picture).transform))
    expect(Math.abs(drift.m42)).toBeLessThanOrEqual(14.5)
    expect([drift.a, drift.d, drift.m41]).toEqual([1, 1, 0])
  }
  // Scrolling away and back does not start the count again.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await section.evaluate(target => target.scrollIntoView({ behavior: 'instant', block: 'start' }))
  await expect(facts.locator('dd [aria-hidden="true"]')).toHaveText(['2010', '03'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
