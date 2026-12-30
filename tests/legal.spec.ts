import { expect, test, type Page } from '@playwright/test'
import { legalLinks, legalStatus } from '../src/config/legalConfig'
import { cookiePolicy } from '../src/pages/CookiePolicy/CookiePolicy.data'
import { privacyPolicy } from '../src/pages/PrivacyPolicy/PrivacyPolicy.data'
import { termsOfUse } from '../src/pages/TermsOfUse/TermsOfUse.data'
import { CONSENT_STORAGE_KEY } from './consent'

const documents = [privacyPolicy, termsOfUse, cookiePolicy]
const youtube = /(youtube(-nocookie)?\.com|ytimg\.com)$/

/** The pages' requests to YouTube, none of which are let through to it. */
async function watchYouTube(page: Page) {
  const requests: string[] = []
  await page.context().route(url => youtube.test(url.hostname), route => {
    requests.push(route.request().url())
    return route.request().resourceType() === 'image' ? route.abort() : route.fulfill({ contentType: 'text/html', body: '<title>Video</title>' })
  })
  return requests
}
const savedChoice = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) || 'null')?.choices ?? null, CONSENT_STORAGE_KEY)
const banner = (page: Page) => page.getByRole('region', { name: 'Your privacy choices' })
const settings = (page: Page) => page.getByRole('dialog', { name: 'Cookie Settings' })
const externalMedia = (page: Page) => settings(page).getByRole('switch', { name: 'External media (YouTube)' })
const topOf = (page: Page, id: string) => page.locator(`#${id}`).evaluate(node => Math.round(node.getBoundingClientRect().top))

for (const document of documents) {
  test(`${document.title} has its title, breadcrumb, date and every section, and says whether it is approved`, async ({ page }) => {
    await page.goto(document.path)
    await expect(page.getByRole('heading', { level: 1, name: document.title })).toBeVisible()
    await expect(page).toHaveTitle(`${document.title} | EMS Engineering Management Systems`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.ems-me.com${document.path}`)
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(breadcrumb.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(document.title)
    await expect(page.locator('.legal-updated time')).toHaveAttribute('datetime', legalStatus.lastUpdated)

    const contents = page.getByRole('navigation', { name: 'On this page' })
    await expect(contents.getByRole('link')).toHaveText(document.sections.map(({ title }) => title))
    await expect(page.locator('.legal-body section h2')).toHaveText(document.sections.map(({ title }, index) => `${index + 1}. ${title}`))

    // A draft says so and stays out of search results. An approved document has nothing left to confirm.
    if (legalStatus.approved) {
      await expect(page.locator('.legal-draft, .legal-pending')).toHaveCount(0)
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
    } else {
      await expect(page.getByRole('note')).toContainText('Draft for review.')
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    }
    // No mark of the text's own notation is left on the page, and links inside the documents lead somewhere.
    await expect(page.locator('.legal-body')).not.toContainText(/\[\[|\]\]|\]\(/)
    const sectionIds = documents.flatMap(({ path, sections }) => [path, ...sections.map(({ id }) => `${path}#${id}`)])
    for (const href of await page.locator('.legal-body a[href^="/"]').evaluateAll(links => links.map(link => link.getAttribute('href')))) expect(sectionIds).toContain(href)
  })
}

test('legal pages leave no robots rule or title behind on the next page', async ({ page }) => {
  await page.goto('/terms-of-use')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms of Use')
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await expect(page).not.toHaveTitle(/Terms of Use/)
})

for (const width of [1440, 768, 390]) {
  test(`contents lead to their sections at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/privacy-policy')
    const contents = page.getByRole('navigation', { name: 'On this page' })
    const toggle = contents.getByRole('button', { name: 'On this page' })
    const link = contents.getByRole('link', { name: 'Your rights' })
    if (width < 1024) {
      await expect(link).toBeHidden()
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    } else await expect(toggle).toBeHidden()

    await link.click()
    await expect(page).toHaveURL(/#your-rights$/)
    // Clear of the header, and near the top of the screen.
    await expect.poll(() => topOf(page, 'your-rights')).toBeGreaterThanOrEqual(68)
    expect(await topOf(page, 'your-rights')).toBeLessThan(130)
    if (width < 1024) await expect(link).toBeHidden()
    else {
      await expect(link).toHaveAttribute('aria-current', 'location')
      // The contents stay in view beside the text.
      await expect(contents.getByRole('link').first()).toBeInViewport()
    }
    // Tables keep their meaning when each row turns into a card.
    await expect(page.getByRole('table', { name: 'Providers this website uses' }).getByRole('row')).toHaveCount(6)

    await page.goBack()
    await expect(page).toHaveURL(/\/privacy-policy$/)
  })
}

test('an address with a section opens the page at that section', async ({ page }) => {
  await page.goto('/cookie-policy#your-choices')
  await expect(page.getByRole('heading', { name: 'Your choices' })).toBeInViewport()
  await expect.poll(() => topOf(page, 'your-choices')).toBeLessThan(130)
})

for (const { width, height } of [{ width: 1440, height: 900 }, { width: 1480, height: 698 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
  test(`the footer carries the legal links at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/about')
    await expect(page.locator('h1').first()).toBeAttached()
    const legal = page.locator('footer').getByRole('navigation', { name: 'Legal' })
    await legal.scrollIntoViewIfNeeded()
    await expect(legal.getByRole('listitem')).toHaveText(['Privacy Policy', 'Terms of Use', 'Cookie Policy', 'Cookie Settings'])
    for (const { to, label } of legalLinks) {
      await legal.getByRole('link', { name: label }).click()
      await expect(page).toHaveURL(new RegExp(`${to}$`))
      await expect(page.getByRole('heading', { level: 1, name: label })).toBeInViewport()
      await legal.scrollIntoViewIfNeeded()
      await expect(legal.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
    }
    // On short laptop screens the wordmark still clears the header at the end of the page.
    if (width === 1480) {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      expect(await page.locator('.site-footer-mark').evaluate(mark => mark.getBoundingClientRect().top > document.querySelector('header')!.getBoundingClientRect().bottom)).toBe(true)
    }
    const button = legal.getByRole('button', { name: 'Cookie Settings' })
    await button.click()
    await expect(settings(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(settings(page)).toBeHidden()
    await expect(button).toBeFocused()
  })
}

test.describe('on a first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('nothing is asked of YouTube before play, a refusal is kept, and pressing play is itself the permission', async ({ page }) => {
    const requests = await watchYouTube(page)
    await page.goto('/about')
    await expect(banner(page).getByRole('button')).toHaveText(['Accept All', 'Reject Non-Essential', 'Manage Preferences'])
    expect(await savedChoice(page)).toBeNull()
    // The interview is there to see: its picture is the website's own copy, and nothing is fetched from YouTube for it.
    const play = page.getByRole('button', { name: /^Play interview/ })
    const allow = page.getByRole('button', { name: 'Allow YouTube videos' })
    const player = page.locator('iframe[src*="youtube-nocookie.com"]')
    await play.scrollIntoViewIfNeeded()
    await expect(play.locator('img')).toHaveAttribute('src', '/about-interview-poster.jpg')
    await expect.poll(() => play.locator('img').evaluate(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0)).toBe(true)
    await expect(page.locator('iframe, img[src*="youtube"]')).toHaveCount(0)

    // Refusing is kept, and by itself brings nothing from YouTube on a later visit either.
    await banner(page).getByRole('button', { name: 'Reject Non-Essential' }).click()
    await expect(banner(page)).toBeHidden()
    expect(await savedChoice(page)).toEqual({ externalMedia: false })
    await page.reload()
    await expect(page.locator('h1').first()).toBeAttached()
    await expect(banner(page)).toBeHidden()
    await play.scrollIntoViewIfNeeded()
    await expect(page.locator('iframe, img[src*="youtube"]')).toHaveCount(0)
    expect(requests).toEqual([])

    // Play is the visitor asking for the video: it comes at once, with no question in its place, and the kept choice now allows it.
    await play.click()
    await expect(player).toBeFocused()
    await expect(allow).toHaveCount(0)
    await expect(page.locator('.consent-gate')).toHaveCount(0)
    expect(requests.length).toBeGreaterThan(0)
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
  })

  test('accepting shows the video, and withdrawing in the footer removes it at once', async ({ page }) => {
    const requests = await watchYouTube(page)
    await page.goto('/about')
    await banner(page).getByRole('button', { name: 'Accept All' }).click()
    await expect(banner(page)).toBeHidden()
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
    await page.reload()
    await expect(page.locator('h1').first()).toBeAttached()
    await expect(banner(page)).toBeHidden()
    const play = page.getByRole('button', { name: /^Play interview/ })
    await play.scrollIntoViewIfNeeded()
    await play.click()
    await expect(page.locator('iframe[src*="youtube-nocookie.com"]')).toBeVisible()
    expect(requests.length).toBeGreaterThan(0)

    await page.locator('footer').getByRole('button', { name: 'Cookie Settings' }).click()
    await expect(externalMedia(page)).toBeChecked()
    await externalMedia(page).uncheck()
    await settings(page).getByRole('button', { name: 'Save Preferences' }).click()
    await expect(settings(page)).toBeHidden()
    await expect(page.locator('iframe')).toHaveCount(0)
    expect(await savedChoice(page)).toEqual({ externalMedia: false })
    // The picture stands again in the video's place, and the video does not come back by itself if permission is given again.
    await expect(play).toBeVisible()
    await page.locator('footer').getByRole('button', { name: 'Cookie Settings' }).click()
    await externalMedia(page).check()
    await settings(page).getByRole('button', { name: 'Save Preferences' }).click()
    await expect(settings(page)).toBeHidden()
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
    await expect(play).toBeVisible()
    await expect(page.locator('iframe')).toHaveCount(0)
  })

  test('preferences start switched off, change nothing until saved, and can be saved from the banner', async ({ page }) => {
    await page.goto('/store')
    await banner(page).getByRole('button', { name: 'Manage Preferences' }).click()
    await expect(externalMedia(page)).not.toBeChecked()
    // The keyboard stays inside the dialog.
    await page.keyboard.press('Shift+Tab')
    expect(await settings(page).evaluate(node => node.contains(document.activeElement))).toBe(true)
    await externalMedia(page).check()
    await page.keyboard.press('Escape')
    await expect(settings(page)).toBeHidden()
    expect(await savedChoice(page)).toBeNull()
    await expect(banner(page)).toBeVisible()

    await banner(page).getByRole('button', { name: 'Manage Preferences' }).click()
    await expect(externalMedia(page)).not.toBeChecked()
    await externalMedia(page).check()
    await settings(page).getByRole('button', { name: 'Save Preferences' }).click()
    await expect(banner(page)).toBeHidden()
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
  })

  test('a video plays where it stands on a first visit, and focus moves on to it', async ({ page }) => {
    await watchYouTube(page)
    await page.goto('/about')
    const play = page.getByRole('button', { name: /^Play interview/ })
    await play.scrollIntoViewIfNeeded()
    await play.click()
    await expect(page.locator('iframe[src*="youtube-nocookie.com"]')).toBeFocused()
    await expect(page.getByRole('button', { name: 'Allow YouTube videos' })).toHaveCount(0)
    await expect(banner(page)).toBeHidden()
    expect(await savedChoice(page)).toEqual({ externalMedia: true })
  })

  test('a choice from an older version, or one that cannot be read, is asked for again', async ({ page }) => {
    for (const saved of ['{"version":0,"decidedAt":"2025-01-01T00:00:00.000Z","choices":{"externalMedia":true}}', '{"choices":', '{"version":1,"decidedAt":"x","choices":{}}']) {
      await page.goto('/contact')
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [CONSENT_STORAGE_KEY, saved])
      await page.reload()
      await expect(banner(page)).toBeVisible()
    }
  })

  test('a choice made in one tab closes the banner in another', async ({ page, context }) => {
    await page.goto('/contact')
    const other = await context.newPage()
    await other.goto('/store')
    await expect(banner(other)).toBeVisible()
    await banner(page).getByRole('button', { name: 'Reject Non-Essential' }).click()
    await expect(banner(other)).toBeHidden()
  })

  for (const { width, height } of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
    test(`the banner fits and leaves the page usable at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/store')
      const box = await banner(page).boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(width)
      expect(box!.y + box!.height).toBeLessThanOrEqual(height)
      expect(box!.height).toBeLessThan(height * .5)
      // Accepting and refusing carry the same weight.
      const [accept, reject] = await Promise.all(['Accept All', 'Reject Non-Essential'].map(name => banner(page).getByRole('button', { name }).evaluate(node => {
        const { backgroundColor, color, fontSize, fontWeight } = getComputedStyle(node)
        return { backgroundColor, color, fontSize, fontWeight, height: node.getBoundingClientRect().height }
      })))
      expect(reject).toEqual(accept)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      // The page behind still answers: a product can be added to the cart without choosing first.
      await page.getByRole('button', { name: 'Add to Quote', exact: true }).first().click()
      await expect(page.locator('header').getByRole('link', { name: /Open cart with/ })).toBeVisible()
      await expect(banner(page)).toBeVisible()
    })
  }
})
