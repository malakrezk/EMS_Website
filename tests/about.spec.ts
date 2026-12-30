import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/about', { waitUntil: 'domcontentloaded' })
})

test('the About page opens with what EMS is, since when and where', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Engineering the systems behind\s+buildings and infrastructure\./)
  const facts = page.locator('.about-fact')
  await expect(facts).toHaveCount(4)
  await expect(facts.nth(0)).toContainText('2016')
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

test('the About page names the three offices in the order EMS grew', async ({ page }) => {
  const steps = page.locator('.about-route-step')
  await expect(steps.locator('h3')).toHaveText(['Established in Egypt', 'Expanded in Saudi Arabia', 'Expanded in Oman'])
  await expect(steps.locator('.about-address-place')).toHaveText(['New Cairo, Egypt', 'Riyadh, Saudi Arabia', 'Muscat, Oman'])
})

test('the About page dates the history EMS gives', async ({ page }) => {
  const history = page.getByRole('list', { name: 'Our history' }).getByRole('listitem')
  await expect(history.locator('.about-history-year')).toHaveText(['2010', '2016', '2020'])
  await expect(history.nth(0)).toContainText('Dubai')
  await expect(history.nth(2)).toContainText('Siemens becomes an EMS technology partner')
  await expect(page.locator('main')).toContainText('over 15 years of experience')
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
  await expect(page.getByRole('img', { name: 'Ahmed El-Zayat, Founder & CEO of EMS' })).toBeVisible()
  // The partners' logos are fetched as their section comes near.
  await page.locator('#about-technology-title').scrollIntoViewIfNeeded()
  await expect(page.getByRole('img', { name: 'Siemens' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Oracle' })).toBeVisible()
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
