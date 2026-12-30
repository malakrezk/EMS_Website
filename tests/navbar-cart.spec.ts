import { expect, test, type Page } from '@playwright/test'

const cart = (page: Page) => page.getByRole('banner').getByRole('link', { name: /^Open (products page|cart with \d+ items)$/ })

/** What the tile does to the header behind it, and how solid its own tint is (1 hides what is behind). */
const glass = (page: Page) => cart(page).evaluate(node => {
  const { backdropFilter, backgroundColor } = getComputedStyle(node)
  const alpha = /^rgba\(.+,\s*([\d.]+)\)$/.exec(backgroundColor)
  return { backdropFilter, opacity: alpha ? Number(alpha[1]) : 1 }
})

for (const width of [1440, 390]) {
  test(`the header's cart button is a glass tile that counts what is added at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/store')
    const button = cart(page)
    await expect(button).toHaveAccessibleName('Open products page')
    await expect(button).toHaveText('')
    // A 44px tile, large enough for a finger, that blurs what is behind it under a see-through tint.
    const box = await button.boundingBox()
    expect(Math.round(box?.width ?? 0)).toBe(44)
    expect(Math.round(box?.height ?? 0)).toBe(44)
    const frosted = await glass(page)
    expect(frosted.backdropFilter).toMatch(/blur\(\d+px\)/)
    expect(frosted.opacity).toBeLessThan(.6)
    // Keyboard focus turns its edge cyan and keeps its corners, against the site-wide focus radius.
    await button.focus()
    await expect(button).toHaveCSS('border-top-color', 'rgba(56, 189, 248, 0.75)')
    await expect(button).toHaveCSS('border-radius', '12px')
    await button.blur()
    // Each product added shows in the bead on its corner, and the button then leads to the cart.
    const add = page.getByRole('button', { name: 'Add to Quote', exact: true })
    await add.first().click()
    await expect(button).toHaveAccessibleName('Open cart with 1 items')
    await expect(button).toHaveText('1')
    await add.first().click()
    await expect(button).toHaveAccessibleName('Open cart with 2 items')
    await expect(button).toHaveText('2')
    await expect(button).toHaveAttribute('href', '/cart')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('the cart tile is solid where less transparency is asked for', async ({ page }) => {
  await page.goto('/store')
  await expect(cart(page)).toBeVisible()
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await expect.poll(() => glass(page)).toEqual({ backdropFilter: 'none', opacity: 1 })
})
