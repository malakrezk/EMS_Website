import { expect, test, type Page, type Route } from '@playwright/test'

// The booking is tried on a fixed day, Tuesday 5 January 2027 at 10:00 in Cairo, by a visitor whose device keeps Cairo time.
// Its endpoints are intercepted in every test: no request reaches a server and no email is sent.
const NOW = new Date('2027-01-05T08:00:00Z')
test.use({ timezoneId: 'Africa/Cairo' })

const customer = {
  name: 'Ada Lovelace', company: 'Analytical Engines Ltd', jobTitle: 'Chief Engineer', email: 'ada@example.com', phone: '+20 100 000 0000', country: 'Egypt',
  message: 'A water plant with two pump stations.',
}
const labels: Record<keyof typeof customer, string> = {
  name: 'Full Name', company: 'Company Name', jobTitle: 'Job Title', email: 'Business Email', phone: 'Phone / WhatsApp', country: 'Country', message: 'Brief Project Description',
}
type Posted = Record<string, unknown>

/** Answers the booking endpoint as the test says, and keeps what the page sent. */
async function intercept(page: Page, answer: (route: Route, count: number) => Promise<void> | void = route => route.fulfill({ json: { success: true, reference: 'EMS-C-270105-K7QM', acknowledged: true } })) {
  const posted: Posted[] = []
  await page.route('**/api/send-consultation', async route => {
    posted.push(route.request().postDataJSON() as Posted)
    await answer(route, posted.length)
  })
  return posted
}

async function open(page: Page, path = '/book-consultation') {
  await page.clock.setFixedTime(NOW)
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}
const next = (page: Page) => page.getByRole('button', { name: 'Continue' }).click()
const day = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) })

async function chooseDetails(page: Page, service = 'SCADA', office = /Egypt/) {
  await page.getByRole('radio', { name: service, exact: true }).check()
  await page.getByRole('radio', { name: office }).check()
  await next(page)
  await expect(page.getByRole('heading', { name: 'Choose a date and time.' })).toBeFocused()
}
async function chooseTime(page: Page, date = 'Sunday, 10 January 2027', time = '10:00 AM') {
  await day(page, date).click()
  await page.getByRole('button', { name: time, exact: true }).click()
  await next(page)
  await expect(page.getByRole('heading', { name: 'Tell us about you and your project.' })).toBeFocused()
}
async function fillCustomer(page: Page, details: Partial<typeof customer> = customer) {
  for (const [field, value] of Object.entries(details)) await page.getByLabel(labels[field as keyof typeof customer]).fill(value)
}
async function toReview(page: Page) {
  await chooseDetails(page)
  await chooseTime(page)
  await fillCustomer(page)
  await next(page)
  await expect(page.getByRole('heading', { name: 'Review your request.' })).toBeFocused()
}

test('the Contact page leads to the booking page from its opening and from its enquiry form', async ({ page }) => {
  await page.goto('/contact')
  const hero = page.locator('.contact-hero')
  const link = hero.getByRole('link', { name: 'Book a Consultation' })
  await expect(link).toHaveAttribute('href', '/book-consultation')
  // Beside the button that leads to the enquiry form, with a calendar beside its name and a cyan edge.
  await expect(hero.locator('.contact-hero-action')).toHaveText(['Discuss Your Project', 'Book a Consultation'])
  await expect(link.locator('svg')).toHaveCount(1)
  expect(await link.evaluate(element => getComputedStyle(element).borderTopColor)).toBe('rgba(35, 199, 255, 0.5)')
  // Nothing was added to the header, and the enquiry form is where it was.
  await expect(page.getByRole('banner').getByRole('link', { name: /consultation/i })).toHaveCount(0)
  const form = page.getByRole('form', { name: 'Project enquiry form' })
  await expect(form).toBeVisible()

  // In the form's foot the send button and the way to the booking page share one row, at its two ends.
  const send = form.getByRole('button', { name: 'Start the Conversation' })
  const instead = form.getByRole('link', { name: 'Book Live Consultation Instead' })
  await expect(instead).toHaveAttribute('href', '/book-consultation')
  await expect(instead.locator('svg')).toHaveCount(1)
  await instead.scrollIntoViewIfNeeded()
  const [sendBox, insteadBox, footBox] = await Promise.all([send.boundingBox(), instead.boundingBox(), form.locator('.contact-form-foot').boundingBox()])
  expect(Math.abs(sendBox!.y - insteadBox!.y)).toBeLessThan(1)
  expect(Math.abs(sendBox!.x - footBox!.x)).toBeLessThan(1)
  expect(Math.abs(insteadBox!.x + insteadBox!.width - (footBox!.x + footBox!.width))).toBeLessThan(1)
  // On a phone each takes the form's full width, one above the other.
  await page.setViewportSize({ width: 390, height: 844 })
  const [narrowSend, narrowInstead] = await Promise.all([send.boundingBox(), instead.boundingBox()])
  expect(narrowInstead!.y).toBeGreaterThan(narrowSend!.y + narrowSend!.height)
  expect(Math.abs(narrowInstead!.width - narrowSend!.width)).toBeLessThan(1)
  expect(narrowInstead!.height).toBeGreaterThanOrEqual(44)
  await page.setViewportSize({ width: 1280, height: 720 })
  // It leaves the form without sending anything.
  await instead.click()
  await expect(page).toHaveURL(/\/book-consultation$/)
  await page.goBack()

  await link.click()
  await expect(page).toHaveURL(/\/book-consultation$/)
  await expect(page.getByRole('heading', { level: 1, name: "Let's Discuss Your Project." })).toBeVisible()
  await expect(page).toHaveTitle('Book a Consultation | EMS Engineering Management Systems')
})

test('the page opens with its introduction and the first step: ten services, three offices and a 30-minute length', async ({ page }) => {
  await open(page)
  await expect(page.getByText('Schedule a consultation with our engineering specialists to discover the right solution for your infrastructure.')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Steps of your consultation request' }).getByRole('listitem')).toHaveText([/Consultation/, /Date & time/, /Your details/, /Review/])
  await expect(page.locator('[aria-current="step"]')).toContainText('Consultation')
  await expect(page.getByRole('group', { name: 'Service' }).getByRole('radio')).toHaveCount(10)
  for (const service of ['Building Management Systems (BMS)', 'SCADA', 'Data Center', 'Internet of Things (IoT)', 'Artificial Intelligence', 'Digital Twin', 'Robotics & Automation', 'ZETA Platform', 'Industrial Hardware', 'General Engineering Consultation']) {
    await expect(page.getByRole('radio', { name: service, exact: true })).not.toBeChecked()
  }
  await expect(page.getByRole('group', { name: 'Regional office' }).locator('label')).toHaveText([/Egypt\s*New Cairo/, /Saudi Arabia\s*Riyadh/, /Oman\s*Muscat/])
  await expect(page.getByRole('radio', { name: '30 minutes' })).toBeChecked()
  // The booking begins on the first screen, under a short opening.
  expect((await page.locator('.booking-progress').boundingBox())!.y).toBeLessThan(720)
})

test('a step opens only when the one before it is complete', async ({ page }) => {
  await open(page)
  await next(page)
  await expect(page.getByRole('alert')).toHaveText('Choose a service and an office to continue.')
  await page.getByRole('radio', { name: 'Digital Twin' }).check()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await next(page)
  await expect(page.getByRole('alert')).toHaveText('Choose a service and an office to continue.')
  await page.getByRole('radio', { name: /Oman/ }).check()
  await next(page)
  await expect(page.getByRole('heading', { name: 'Choose a date and time.' })).toBeFocused()

  await next(page)
  await expect(page.getByRole('alert')).toHaveText('Choose a date and a time to continue.')
  // A day alone is not enough.
  await day(page, 'Sunday, 10 January 2027').click()
  await next(page)
  await expect(page.getByRole('alert')).toHaveText('Choose a date and a time to continue.')
  // The steps passed are a way back; the ones ahead are not yet a way on.
  const steps = page.getByRole('navigation', { name: 'Steps of your consultation request' })
  await expect(steps.getByRole('button')).toHaveText([/Consultation/])
  await steps.getByRole('button', { name: /Consultation/ }).click()
  await expect(page.getByRole('radio', { name: 'Digital Twin' })).toBeChecked()
  await expect(page.getByRole('radio', { name: /Oman/ })).toBeChecked()
})

test('the calendar offers the office\'s working days from tomorrow\'s notice to 90 days ahead, and nothing else', async ({ page }) => {
  await open(page)
  await chooseDetails(page)
  await expect(page.getByRole('group', { name: 'January 2027' })).toBeVisible()
  await expect(page.getByLabel('Month', { exact: true })).toHaveValue('1')
  await expect(page.getByLabel('Year')).toHaveValue('2027')
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled()
  // Days gone, today, and the weekend cannot be chosen; a day says how many times it has.
  for (const closed of ['Monday, 4 January 2027', 'Tuesday, 5 January 2027', 'Friday, 8 January 2027', 'Saturday, 9 January 2027']) {
    await expect(day(page, closed)).toBeDisabled()
    await expect(day(page, closed)).toHaveAccessibleName(`${closed}, not available`)
  }
  // Tomorrow from 10:00, a day after now: 14 of its 16 times are left.
  await expect(day(page, 'Wednesday, 6 January 2027')).toHaveAccessibleName('Wednesday, 6 January 2027, 14 times')
  await expect(day(page, 'Sunday, 10 January 2027')).toHaveAccessibleName('Sunday, 10 January 2027, 16 times')

  await expect(page.getByText('Select a date to see the times you can request.')).toBeVisible()
  await day(page, 'Sunday, 10 January 2027').click()
  const times = page.getByRole('group', { name: 'Times on Sunday, 10 January 2027' }).getByRole('button')
  await expect(times).toHaveCount(16)
  await expect(times.first()).toHaveText('9:00 AM')
  await expect(times.last()).toHaveText('4:30 PM')
  await expect(page.getByText('30-minute consultation with the New Cairo office, which holds consultations Sunday to Thursday, 9:00 AM to 5:00 PM New Cairo time.')).toBeVisible()

  // Months are stepped through and chosen by name, to the last one that holds a time: 90 days ahead is 5 April.
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page.getByRole('group', { name: 'February 2027' })).toBeVisible()
  await expect(page.getByLabel('Month', { exact: true }).locator('option')).toHaveText(['January', 'February', 'March', 'April'])
  await expect(page.getByLabel('Year').locator('option')).toHaveText(['2027'])
  await page.getByLabel('Month', { exact: true }).selectOption('4')
  await expect(page.getByRole('group', { name: 'April 2027' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
  await expect(day(page, 'Monday, 5 April 2027')).toBeEnabled()
  await expect(day(page, 'Tuesday, 6 April 2027')).toBeDisabled()
  // Another day lets go of the time chosen on the first.
  await page.getByLabel('Month', { exact: true }).selectOption('1')
  await day(page, 'Sunday, 10 January 2027').click()
  await page.getByRole('button', { name: '10:00 AM', exact: true }).click()
  await expect(page.getByRole('button', { name: '10:00 AM', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await day(page, 'Monday, 11 January 2027').click()
  await expect(page.getByRole('button', { name: '10:00 AM', exact: true })).toHaveAttribute('aria-pressed', 'false')
})

test('another time zone shows the same moments on that zone\'s clock and days', async ({ page }) => {
  const posted = await intercept(page)
  await open(page)
  await chooseDetails(page)
  const zone = page.getByLabel('Time zone')
  await expect(zone).toHaveValue('Africa/Cairo')
  await expect(zone.locator('optgroup').first()).toHaveAttribute('label', 'Your time zone')
  await day(page, 'Sunday, 10 January 2027').click()
  await page.getByRole('button', { name: '10:00 AM', exact: true }).click()

  // Muscat is two hours ahead of Cairo in January: the chosen time stays chosen, under its Muscat name.
  await zone.selectOption('Asia/Muscat')
  await expect(page.getByRole('group', { name: 'Times on Sunday, 10 January 2027' }).getByRole('button').first()).toHaveText('11:00 AM')
  await expect(page.getByRole('button', { name: '12:00 PM', exact: true })).toHaveAttribute('aria-pressed', 'true')
  // In Auckland, eleven hours ahead of Cairo, the office's day runs from the evening into the small hours: its Thursday
  // afternoon is Friday morning, so a day closed in Cairo has times there, and its Sunday holds only that day's first half.
  await zone.selectOption('Pacific/Auckland')
  await expect(day(page, 'Friday, 15 January 2027')).toHaveAccessibleName('Friday, 15 January 2027, 8 times')
  await expect(day(page, 'Saturday, 16 January 2027')).toHaveAccessibleName('Saturday, 16 January 2027, not available')
  await expect(day(page, 'Sunday, 10 January 2027')).toHaveAccessibleName('Sunday, 10 January 2027, 8 times')
  await expect(day(page, 'Monday, 11 January 2027')).toHaveAccessibleName('Monday, 11 January 2027, 16 times')
  await expect(page.getByRole('button', { name: '9:00 PM', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await next(page)
  await fillCustomer(page)
  await next(page)
  const review = page.getByRole('region', { name: 'Date & time' })
  await expect(review).toContainText('Sunday, 10 January 2027')
  await expect(review).toContainText('9:00 PM to 9:30 PM')
  await expect(review).toContainText('Auckland (GMT+13)')
  await expect(review).toContainText('Sunday, 10 January 2027, 10:00 AM to 10:30 AM, New Cairo time')
  await page.getByRole('button', { name: 'Confirm Consultation' }).click()
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  expect(posted[0]).toMatchObject({ start: '2027-01-10T08:00:00.000Z', timeZone: 'Pacific/Auckland' })
})

test('the calendar is worked with the keyboard', async ({ page }) => {
  await open(page)
  await chooseDetails(page)
  // One day of the month is a tab stop: the first that can be chosen.
  await expect(page.locator('.booking-day[tabindex="0"]')).toHaveAccessibleName(/^Wednesday, 6 January 2027/)
  await day(page, 'Wednesday, 6 January 2027').focus()
  await page.keyboard.press('ArrowRight')
  await expect(day(page, 'Thursday, 7 January 2027')).toBeFocused()
  // Past the weekend to the next day that can be chosen.
  await page.keyboard.press('ArrowRight')
  await expect(day(page, 'Sunday, 10 January 2027')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(day(page, 'Sunday, 17 January 2027')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(day(page, 'Thursday, 14 January 2027')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(day(page, 'Thursday, 14 January 2027')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.booking-day[tabindex="0"]')).toHaveAccessibleName(/^Thursday, 14 January 2027/)
  await page.keyboard.press('PageDown')
  await expect(page.getByRole('group', { name: 'February 2027' })).toBeVisible()
  // A time shows a ring when the keyboard reaches it.
  await page.getByLabel('Month', { exact: true }).selectOption('1')
  await page.getByRole('button', { name: '9:00 AM', exact: true }).focus()
  await page.keyboard.press('Tab')
  const outline = await page.getByRole('button', { name: '9:30 AM', exact: true }).evaluate(element => getComputedStyle(element).outlineStyle)
  expect(outline).toBe('solid')
})

test('the form says what is wrong with each field and takes the focus to the first', async ({ page }) => {
  await open(page)
  await chooseDetails(page)
  await chooseTime(page)
  await expect(page.getByLabel('Selected Service')).toHaveValue('scada')
  await next(page)
  await expect(page.getByLabel('Full Name')).toBeFocused()
  await expect(page.getByLabel('Full Name')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('.booking-error')).toHaveCount(6)
  await expect(page.getByLabel('Job Title')).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('.booking-foot').getByRole('alert')).toHaveText('Please check the highlighted fields.')

  await fillCustomer(page, { ...customer, name: 'Ada 2000', email: 'ada@example', phone: '12345', message: 'Too short' })
  await expect(page.locator('.booking-error')).toHaveText([
    'Enter your full name, in letters only.', 'Enter a business email address, such as name@company.com.',
    'Enter a phone or WhatsApp number with its country code.', 'Tell us a little about your project, in at least 10 characters.',
  ])
  await next(page)
  await expect(page.getByLabel('Full Name')).toBeFocused()
  // Each field is cleared of its message as it is put right.
  await fillCustomer(page)
  await expect(page.locator('.booking-error')).toHaveCount(0)
  // The service can still be changed here.
  await page.getByLabel('Selected Service').selectOption('zeta')
  await next(page)
  await expect(page.getByRole('region', { name: 'Consultation', exact: true })).toContainText('ZETA Platform')
  await expect(page.getByRole('link', { name: 'Privacy Policy' }).first()).toHaveAttribute('href', '/privacy-policy')
})

test('a request is reviewed, can be edited, and is sent once as a request that awaits confirmation', async ({ page }) => {
  const posted = await intercept(page, async route => {
    await new Promise(resolve => setTimeout(resolve, 400))
    await route.fulfill({ json: { success: true, reference: 'EMS-C-270105-K7QM', acknowledged: true } })
  })
  await open(page)
  await toReview(page)
  for (const value of ['SCADA', 'New Cairo, Egypt', '30 minutes', 'Sunday, 10 January 2027', '10:00 AM to 10:30 AM', 'Cairo (GMT+2)', ...Object.values(customer)]) {
    await expect(page.locator('.booking-review')).toContainText(value)
  }
  // The visitor's clock is the office's: the office time is not said twice.
  await expect(page.locator('.booking-review')).not.toContainText('Office time')
  await expect(page.locator('.booking-notice')).toHaveText('Confirming sends this request to the EMS engineering team. Your consultation is booked only when the team replies by email to confirm the time and send the meeting details.')

  // Each part leads back to its step, with what was entered still there.
  await page.getByRole('button', { name: 'Edit: Your details' }).click()
  await expect(page.getByLabel('Company Name')).toHaveValue(customer.company)
  await page.getByLabel('Company Name').fill('  Analytical Engines Group ')
  await next(page)
  await page.getByRole('button', { name: 'Edit: Date & time' }).click()
  await expect(day(page, 'Sunday, 10 January 2027')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '11:30 AM', exact: true }).click()
  await page.getByRole('navigation', { name: 'Steps of your consultation request' }).getByRole('button', { name: /Review/ }).click()
  await expect(page.locator('.booking-review')).toContainText('11:30 AM to 12:00 PM')

  // Pressed twice, sent once.
  await page.getByRole('button', { name: 'Confirm Consultation' }).dblclick()
  await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled()
  const sent = page.getByRole('status')
  await expect(sent.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await expect(sent).toBeFocused()
  expect(posted).toEqual([{
    ...customer, company: 'Analytical Engines Group', serviceId: 'scada', officeId: 'egypt', start: '2027-01-10T09:30:00.000Z', duration: 30, timeZone: 'Africa/Cairo', website: '',
  }])

  // What is shown is a request received, with its reference: not an appointment, and no meeting link.
  await expect(sent).toContainText('Awaiting confirmation')
  await expect(sent).toContainText('It is not a confirmed appointment yet: the team will confirm this time, or propose another, by email.')
  await expect(sent).toContainText('EMS-C-270105-K7QM')
  await expect(sent).toContainText('11:30 AM to 12:00 PM, Cairo (GMT+2)')
  await expect(sent).toContainText('We have emailed a copy to ada@example.com, with links to ask for another time or to cancel.')
  await expect(sent.getByRole('listitem')).toHaveCount(3)
  await expect(sent.getByRole('link')).toHaveText(['Back to Contact'])
  await expect(sent.getByRole('link', { name: 'Back to Contact' })).toHaveAttribute('href', '/contact')
  await expect(page.locator('main')).not.toContainText(/your (consultation|appointment|meeting) (is|has been) (booked|confirmed)|join the meeting/i)

  await sent.getByRole('button', { name: 'Book another consultation' }).click()
  await expect(page.getByRole('heading', { name: 'What would you like to discuss?' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'SCADA', exact: true })).not.toBeChecked()
})

test('a request that could not be sent is not reported as sent, and can be tried again', async ({ page }) => {
  const posted = await intercept(page, (route, count) => count === 1
    ? route.fulfill({ status: 500, json: { error: 'Failed to send the request.', code: 'failed' } })
    : count === 2 ? route.abort() : route.fulfill({ json: { success: true, reference: 'EMS-C-270105-K7QM', acknowledged: false } }))
  await open(page)
  await toReview(page)
  for (const attempt of [1, 2]) {
    await page.getByRole('button', { name: 'Confirm Consultation' }).click()
    await expect(page.getByRole('alert')).toHaveText('Your request could not be sent. Please try again, or email us at info@ems-me.com.')
    await expect(page.getByRole('heading', { name: 'Request received.' })).toHaveCount(0)
    await expect(page.locator('.booking-review')).toContainText(customer.message)
    expect(posted).toHaveLength(attempt)
  }
  await expect(page.getByRole('alert').getByRole('link')).toHaveAttribute('href', 'mailto:info@ems-me.com')

  // The third try reaches the team, but the copy to the customer could not be sent: the page says so.
  await page.getByRole('button', { name: 'Confirm Consultation' }).click()
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('We could not email a copy to ada@example.com. Your request has still reached the team. To change it, write to info@ems-me.com and quote your reference.')
})

test('a time the server no longer accepts sends the visitor back to the calendar', async ({ page }) => {
  await intercept(page, route => route.fulfill({ status: 409, json: { error: 'That time can no longer be requested.', code: 'time' } }))
  await open(page)
  await toReview(page)
  await page.getByRole('button', { name: 'Confirm Consultation' }).click()
  await expect(page.getByRole('heading', { name: 'Choose a date and time.' })).toBeFocused()
  await expect(page.getByRole('alert')).toHaveText('That time can no longer be requested. Please choose another.')
  await expect(page.locator('.booking-slot[aria-pressed="true"]')).toHaveCount(0)
  // What was typed is kept.
  await day(page, 'Monday, 11 January 2027').click()
  await page.getByRole('button', { name: '2:00 PM', exact: true }).click()
  await next(page)
  await expect(page.getByLabel('Full Name')).toHaveValue(customer.name)
})

test('a time the other office does not work at is let go when the office is changed', async ({ page }) => {
  await open(page)
  await chooseDetails(page)
  // 4:30 PM in Cairo is 6:30 PM in Muscat, after the Muscat office has closed; 10:00 AM is within both.
  await day(page, 'Sunday, 10 January 2027').click()
  await page.getByRole('button', { name: '4:30 PM', exact: true }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('radio', { name: /Oman/ }).check()
  await next(page)
  await expect(page.locator('.booking-slot[aria-pressed="true"]')).toHaveCount(0)
  await expect(page.getByText('consultation with the Muscat office')).toBeVisible()
  await next(page)
  await expect(page.getByRole('alert')).toHaveText('Choose a date and a time to continue.')
})

test('on a phone every step fits the screen and its controls are large enough to press', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await intercept(page)
  await open(page)
  const fits = async (step: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${step} overflows`).toBeLessThanOrEqual(0)
    for (const box of await page.locator('.booking-stage :is(button, .booking-option, select, input:not([type="radio"]):not([tabindex="-1"]), textarea):visible').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height))) {
      expect(box, `${step}: a control ${box}px high`).toBeGreaterThanOrEqual(43.5)
    }
  }
  await fits('details')
  await chooseDetails(page)
  await day(page, 'Sunday, 10 January 2027').click()
  await fits('schedule')
  await page.getByRole('button', { name: '10:00 AM', exact: true }).click()
  await next(page)
  await fillCustomer(page)
  await fits('customer')
  await next(page)
  await fits('review')
  await page.getByRole('button', { name: 'Confirm Consultation' }).click()
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await fits('sent')
})

test.describe('the page a request is managed from', () => {
  const held = { reference: 'EMS-C-270105-K7QM', serviceId: 'scada', officeId: 'egypt', start: '2027-01-10T08:00:00.000Z', duration: 30, timeZone: 'Africa/Cairo', past: false }
  const token = 'k'.repeat(120)

  async function manage(page: Page, answer: (body: Posted, route: Route) => Promise<void> | void) {
    const posted: Posted[] = []
    await page.route('**/api/manage-consultation', async route => {
      const body = route.request().postDataJSON() as Posted
      posted.push(body)
      if (body.action === 'view') await route.fulfill({ json: { success: true, booking: held } })
      else await answer(body, route)
    })
    return posted
  }

  test('shows the request its link holds, and is kept out of search results', async ({ page }) => {
    const posted = await manage(page, (_, route) => route.fulfill({ json: { success: true, acknowledged: true } }))
    await open(page, `/book-consultation/manage?token=${token}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Manage your request.' })).toBeVisible()
    for (const value of ['EMS-C-270105-K7QM', 'SCADA', 'New Cairo, Egypt', 'Sunday, 10 January 2027', '10:00 AM to 10:30 AM, Cairo (GMT+2)', 'Awaiting confirmation by the EMS team']) await expect(page.locator('.booking-manage-panel')).toContainText(value)
    expect(posted).toEqual([{ action: 'view', token }])
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  })

  test('cancels the request only after asking, and says the team has been told', async ({ page }) => {
    const posted = await manage(page, (_, route) => route.fulfill({ json: { success: true, acknowledged: true } }))
    await open(page, `/book-consultation/manage?token=${token}`)
    await page.getByRole('button', { name: 'Cancel this request' }).click()
    await expect(page.getByRole('heading', { name: 'Cancel this request?' })).toBeVisible()
    await page.getByRole('button', { name: 'Keep my request' }).click()
    await expect(page.getByRole('heading', { name: 'Manage your request.' })).toBeVisible()
    expect(posted).toHaveLength(1)

    await page.getByRole('button', { name: 'Cancel this request' }).click()
    await page.getByRole('button', { name: 'Yes, cancel it' }).click()
    await expect(page.getByRole('heading', { name: 'Request cancelled.' })).toBeVisible()
    await expect(page.locator('.booking-manage-panel')).toBeFocused()
    await expect(page.locator('.booking-manage-panel')).toContainText('A copy is on its way to your email address.')
    expect(posted.at(-1)).toEqual({ action: 'cancel', token })
    await expect(page.getByRole('link', { name: 'Book a Consultation' })).toHaveAttribute('href', '/book-consultation')
  })

  test('asks for another time from the same calendar, with the time already requested struck out', async ({ page }) => {
    const posted = await manage(page, (body, route) => body.start === '2027-01-11T08:00:00.000Z'
      ? route.fulfill({ status: 409, json: { error: 'That time can no longer be requested.', code: 'time' } })
      : route.fulfill({ json: { success: true, acknowledged: true, start: body.start } }))
    // The link in the email for another time opens the calendar straight away.
    await open(page, `/book-consultation/manage?token=${token}&change=time`)
    await expect(page.getByRole('heading', { name: 'Choose a new time.' })).toBeVisible()
    await page.getByRole('button', { name: 'Send the new time' }).click()
    await expect(page.getByRole('alert')).toHaveText('Choose a date and a time first.')
    await day(page, 'Sunday, 10 January 2027').click()
    await expect(page.getByRole('button', { name: '10:00 AM, your current request' })).toBeDisabled()

    await day(page, 'Monday, 11 January 2027').click()
    await page.getByRole('button', { name: '10:00 AM', exact: true }).click()
    await page.getByRole('button', { name: 'Send the new time' }).click()
    await expect(page.getByRole('alert')).toHaveText('That time can no longer be requested. Please choose another.')
    await page.getByRole('button', { name: '1:30 PM', exact: true }).click()
    await page.getByRole('button', { name: 'Send the new time' }).click()
    await expect(page.getByRole('heading', { name: 'New time requested.' })).toBeVisible()
    await expect(page.locator('.booking-manage-panel')).toContainText('It is not a confirmed appointment yet')
    await expect(page.locator('.booking-manage-panel')).toContainText('Monday, 11 January 2027')
    await expect(page.locator('.booking-manage-panel')).toContainText('1:30 PM to 2:00 PM, Cairo (GMT+2)')
    expect(posted.at(-1)).toEqual({ action: 'reschedule', token, start: '2027-01-11T11:30:00.000Z', timeZone: 'Africa/Cairo' })
  })

  test('says so when the link is missing, refused, out of date or cannot be read just now', async ({ page }) => {
    await open(page, '/book-consultation/manage')
    await expect(page.getByRole('heading', { level: 1, name: 'This link cannot be used.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'info@ems-me.com' }).first()).toHaveAttribute('href', 'mailto:info@ems-me.com')

    let answer: { status: number; json: object } = { status: 400, json: { error: 'This link is not valid.', code: 'link' } }
    await page.route('**/api/manage-consultation', route => route.fulfill(answer))
    await page.goto(`/book-consultation/manage?token=${token}`)
    await expect(page.getByRole('heading', { level: 1, name: 'This link cannot be used.' })).toBeVisible()

    answer = { status: 200, json: { success: true, booking: { ...held, start: '2027-01-04T08:00:00.000Z', past: true } } }
    await page.goto(`/book-consultation/manage?token=${token}&change=time`)
    await expect(page.getByRole('heading', { level: 1, name: 'This consultation time has passed.' })).toBeVisible()
    await expect(page.getByRole('button', { name: /cancel|different time/i })).toHaveCount(0)

    answer = { status: 500, json: { error: 'The request could not be read.', code: 'failed' } }
    await page.goto(`/book-consultation/manage?token=${token}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Your request could not be opened.' })).toBeVisible()
    answer = { status: 200, json: { success: true, booking: held } }
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Manage your request.' })).toBeVisible()
  })
})
