import { expect, test, type Page, type Route } from '@playwright/test'
import { consultationOffices } from '../api/_lib/consultationRules.js'
import { offices } from '../src/config/officesConfig'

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
const ADDRESS = 'Bayram El-Tunsi St., El Nargis 2, Fifth Settlement'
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
const day = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) })
const time = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const service = (page: Page) => page.getByLabel('Service', { exact: true })
const send = (page: Page) => page.getByRole('button', { name: 'Confirm Consultation' }).click()
const summary = (page: Page) => page.getByRole('complementary', { name: 'Your request' })

async function fillCustomer(page: Page, details: Partial<typeof customer> = customer) {
  for (const [field, value] of Object.entries(details)) await page.getByLabel(labels[field as keyof typeof customer]).fill(value)
}
async function chooseTime(page: Page, date = 'Sunday, 10 January 2027', at = '10:00 AM') {
  await day(page, date).click()
  await time(page, at).click()
}
/** Everything a request needs: the visitor's details, a listed service and a time. */
async function fillAll(page: Page) {
  await fillCustomer(page)
  await service(page).selectOption('scada')
  await chooseTime(page)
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
  const instead = form.getByRole('link', { name: 'Book Office Consultation Instead' })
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

test('the page opens with its introduction and one form of glass: the visitor\'s details, the consultation, and its date and time', async ({ page }) => {
  await open(page)
  await expect(page.getByText('Schedule a consultation with our engineering specialists at the EMS office in New Cairo to discover the right solution for your infrastructure.')).toBeVisible()
  for (const fact of ['EMS office, New Cairo', '30 minutes or 1 hour', 'Sunday to Thursday, 10:00 AM to 5:00 PM', 'By email, from the EMS team']) await expect(page.locator('.booking-hero-facts')).toContainText(fact)

  // One form, in three parts, with no steps to go through.
  const form = page.getByRole('form', { name: 'Consultation request' })
  await expect(form.getByRole('heading', { level: 2 })).toHaveText(['Your details', 'Your consultation', 'Date and time'])
  await expect(page.getByRole('button', { name: /continue|back$/i })).toHaveCount(0)
  await expect(form.getByRole('button', { name: 'Confirm Consultation' })).toBeVisible()
  // The form begins on the first screen, under a short opening.
  expect((await form.boundingBox())!.y).toBeLessThan(720)

  // The service is chosen from a list, whose last entry is for any other.
  await expect(service(page)).toHaveValue('')
  await expect(service(page).locator('option')).toHaveText([
    'Select a service', 'Building Management Systems (BMS)', 'SCADA', 'Data Center', 'Internet of Things (IoT)', 'Artificial Intelligence', 'Digital Twin',
    'Robotics & Automation', 'ZETA Platform', 'Industrial Hardware', 'General Engineering Consultation', 'Other (type your own)',
  ])
  // Half an hour, unless an hour is chosen.
  const lengths = page.getByRole('radiogroup', { name: 'Length' })
  await expect(lengths.getByRole('radio')).toHaveCount(2)
  await expect(lengths.getByRole('radio', { name: '30 minutes' })).toBeChecked()
  await expect(lengths.getByRole('radio', { name: '1 hour' })).not.toBeChecked()

  // The place is stated, not chosen: the Egypt office, at the address the rest of the site gives for it.
  const egypt = offices.find(({ id }) => id === 'egypt')
  expect(consultationOffices.map(({ id, address }) => [id, address])).toEqual([['egypt', egypt?.address]])
  expect(egypt?.address).toBe(ADDRESS)
  const place = form.locator('.booking-place')
  await expect(place).toContainText('EMS office, New Cairo, Egypt')
  await expect(place.locator('address')).toHaveText(ADDRESS)
  await expect(page.locator('footer')).toContainText(ADDRESS)
  const directions = place.getByRole('link', { name: 'Get Directions (opens in a new tab)' })
  await expect(directions).toHaveAttribute('href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ADDRESS}, New Cairo, Egypt`)}`)
  await expect(directions).toHaveAttribute('target', '_blank')
  await expect(directions).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(form.getByRole('radio')).toHaveCount(2)
  await expect(form).not.toContainText(/Riyadh|Muscat|Saudi Arabia|Oman/)

  // The form is a pane of frosted glass: what is behind it shows through, blurred.
  expect(await form.evaluate(element => getComputedStyle(element).backdropFilter)).toContain('blur(22px)')
  expect(await form.evaluate(element => getComputedStyle(element).backgroundImage)).toContain('gradient')

  // On a wide screen what has been chosen stands beside the form, on glass as well; a narrower one keeps to the form.
  await page.setViewportSize({ width: 1024, height: 800 })
  await expect(summary(page)).toBeHidden()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(summary(page)).toBeVisible()
  expect(await summary(page).evaluate(element => getComputedStyle(element).backdropFilter)).toContain('blur(22px)')
  await expect(summary(page).locator('dd')).toHaveText(['Not chosen yet', 'EMS office, New Cairo, Egypt', '30 minutes', 'Not chosen yet', 'Not chosen yet'])
})

test('the calendar offers Sunday to Thursday from 10:00 AM to 5:00 PM on the office\'s clock, from a day\'s notice to 90 days ahead', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('group', { name: 'January 2027' })).toBeVisible()
  await expect(page.getByLabel('Month', { exact: true })).toHaveValue('1')
  await expect(page.getByLabel('Year')).toHaveValue('2027')
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled()
  // Days gone, today, and the weekend cannot be chosen; a day says how many times it has.
  for (const closed of ['Monday, 4 January 2027', 'Tuesday, 5 January 2027', 'Friday, 8 January 2027', 'Saturday, 9 January 2027']) {
    await expect(day(page, closed)).toBeDisabled()
    await expect(day(page, closed)).toHaveAccessibleName(`${closed}, not available`)
  }
  // Tomorrow from 10:00, a day after now, is the first time of all: every working day has its 14 half hours.
  await expect(day(page, 'Wednesday, 6 January 2027')).toHaveAccessibleName('Wednesday, 6 January 2027, 14 times')
  await expect(day(page, 'Sunday, 10 January 2027')).toHaveAccessibleName('Sunday, 10 January 2027, 14 times')

  // The times are the office's own, and no other clock is offered.
  await expect(page.getByText('Times are shown in Cairo (GMT+2) time.')).toBeVisible()
  await expect(page.getByLabel('Time zone')).toHaveCount(0)
  await expect(page.getByText('Select a date to see the times you can request.')).toBeVisible()
  await day(page, 'Sunday, 10 January 2027').click()
  const times = page.getByRole('group', { name: 'Times on Sunday, 10 January 2027' }).getByRole('button')
  await expect(times).toHaveCount(14)
  await expect(times.first()).toHaveText('10:00 AM')
  await expect(times.last()).toHaveText('4:30 PM')
  await expect(page.getByText('30 minutes at the EMS office in New Cairo. Consultations are held Sunday to Thursday, 10:00 AM to 5:00 PM. Every time is a request that the EMS team confirms by email.')).toBeVisible()

  // Months are stepped through and chosen by name, to the last one that holds a time: 90 days ahead is 5 April, at 10:00.
  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page.getByRole('group', { name: 'February 2027' })).toBeVisible()
  await expect(page.getByLabel('Month', { exact: true }).locator('option')).toHaveText(['January', 'February', 'March', 'April'])
  await expect(page.getByLabel('Year').locator('option')).toHaveText(['2027'])
  await page.getByLabel('Month', { exact: true }).selectOption('4')
  await expect(page.getByRole('group', { name: 'April 2027' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
  await expect(day(page, 'Monday, 5 April 2027')).toHaveAccessibleName('Monday, 5 April 2027, 1 time')
  await expect(day(page, 'Tuesday, 6 April 2027')).toBeDisabled()
  // Another day lets go of the time chosen on the first.
  await page.getByLabel('Month', { exact: true }).selectOption('1')
  await day(page, 'Sunday, 10 January 2027').click()
  await time(page, '10:00 AM').click()
  await expect(time(page, '10:00 AM')).toHaveAttribute('aria-pressed', 'true')
  await day(page, 'Monday, 11 January 2027').click()
  await expect(time(page, '10:00 AM')).toHaveAttribute('aria-pressed', 'false')
})

test('an hour is offered until 4:00 PM, and a time it would carry past closing is let go', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await chooseTime(page, 'Sunday, 10 January 2027', '4:30 PM')
  await expect(summary(page)).toContainText('4:30 PM to 5:00 PM, Cairo (GMT+2)')
  await page.getByRole('radio', { name: '1 hour' }).check()
  const times = page.getByRole('group', { name: 'Times on Sunday, 10 January 2027' }).getByRole('button')
  await expect(times).toHaveCount(13)
  await expect(times.last()).toHaveText('4:00 PM')
  await expect(page.locator('.booking-slot[aria-pressed="true"]')).toHaveCount(0)
  await expect(page.getByText('1 hour at the EMS office in New Cairo.')).toBeVisible()
  await expect(summary(page).locator('dd')).toHaveText(['Not chosen yet', 'EMS office, New Cairo, Egypt', '1 hour', 'Not chosen yet', 'Not chosen yet'])
  await expect(day(page, 'Sunday, 10 January 2027')).toHaveAccessibleName('Sunday, 10 January 2027, 13 times')

  // A time that either length fits is kept when the length changes.
  await time(page, '2:00 PM').click()
  await expect(summary(page)).toContainText('2:00 PM to 3:00 PM, Cairo (GMT+2)')
  await page.getByRole('radio', { name: '30 minutes' }).check()
  await expect(time(page, '2:00 PM')).toHaveAttribute('aria-pressed', 'true')
  await expect(summary(page)).toContainText('2:00 PM to 2:30 PM, Cairo (GMT+2)')
})

test('the calendar is worked with the keyboard', async ({ page }) => {
  await open(page)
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
  // Enter chooses the day, and does not send the form it stands in.
  await page.keyboard.press('Enter')
  await expect(day(page, 'Thursday, 14 January 2027')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('.booking-day[tabindex="0"]')).toHaveAccessibleName(/^Thursday, 14 January 2027/)
  await page.keyboard.press('PageDown')
  await expect(page.getByRole('group', { name: 'February 2027' })).toBeVisible()
  // A time shows a ring when the keyboard reaches it.
  await page.getByLabel('Month', { exact: true }).selectOption('1')
  await time(page, '10:00 AM').focus()
  await page.keyboard.press('Tab')
  const outline = await time(page, '10:30 AM').evaluate(element => getComputedStyle(element).outlineStyle)
  expect(outline).toBe('solid')
  // The lengths are one group for the keyboard: the arrows move between them.
  await page.getByRole('radio', { name: '30 minutes' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: '1 hour' })).toBeChecked()
})

test('the form says what is wrong with each field and takes the focus to the first', async ({ page }) => {
  const posted = await intercept(page)
  await open(page)
  const errors = page.locator('.booking-error')
  const wrong = {
    name: 'Enter your full name, in letters only.', company: 'Enter the name of your company or organization.', email: 'Enter a business email address, such as name@company.com.',
    phone: 'Enter a phone or WhatsApp number with its country code.', country: 'Enter the country your project is in.',
    service: 'Choose a service, or choose Other and type your own.', own: 'Tell us the service you need, in at least 2 characters.', schedule: 'Choose a date and a time.',
  }
  await expect(errors).toHaveCount(0)
  await send(page)
  await expect(page.getByLabel('Full Name')).toBeFocused()
  await expect(page.getByLabel('Full Name')).toHaveAttribute('aria-invalid', 'true')
  await expect(errors).toHaveText([wrong.name, wrong.company, wrong.email, wrong.phone, wrong.country, wrong.service, wrong.schedule])
  // The job title and the project description may be left empty.
  for (const optional of ['Job Title', 'Brief Project Description']) await expect(page.getByLabel(optional)).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert')).toHaveText('Please check the highlighted fields.')

  // Each field is cleared of its message as it is put right.
  await fillCustomer(page, { ...customer, name: 'Ada 2000', email: 'ada@example', phone: '12345' })
  await expect(errors).toHaveText([wrong.name, wrong.email, wrong.phone, wrong.service, wrong.schedule])
  await send(page)
  await expect(page.getByLabel('Full Name')).toBeFocused()
  await fillCustomer(page)
  await expect(errors).toHaveText([wrong.service, wrong.schedule])
  await send(page)
  await expect(service(page)).toBeFocused()
  await expect(service(page)).toHaveAttribute('aria-invalid', 'true')

  // A service of the visitor's own must be named.
  await service(page).selectOption('other')
  await expect(errors).toHaveText([wrong.own, wrong.schedule])
  await send(page)
  await expect(page.getByLabel('Your Service')).toBeFocused()
  await page.getByLabel('Your Service').fill(' F ')
  await expect(errors).toHaveText([wrong.own, wrong.schedule])
  await page.getByLabel('Your Service').fill('Fire alarm system')
  await expect(errors).toHaveText([wrong.schedule])

  // With only the time missing, the focus goes to the calendar; a day alone is not enough.
  await send(page)
  await expect(day(page, 'Wednesday, 6 January 2027')).toBeFocused()
  await expect(page.getByRole('region', { name: 'Date and time' })).toHaveAccessibleDescription(wrong.schedule)
  await day(page, 'Sunday, 10 January 2027').click()
  await expect(errors).toHaveText([wrong.schedule])
  await time(page, '10:00 AM').click()
  await expect(errors).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  // Nothing was sent while anything was wrong.
  expect(posted).toHaveLength(0)
  await expect(page.getByRole('form', { name: 'Consultation request' }).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy-policy')
})

test('a request is sent once, as a request that awaits confirmation', async ({ page }) => {
  const posted = await intercept(page, async route => {
    await new Promise(resolve => setTimeout(resolve, 400))
    await route.fulfill({ json: { success: true, reference: 'EMS-C-270105-K7QM', acknowledged: true } })
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await fillCustomer(page, { ...customer, company: '  Analytical Engines Group ' })
  await service(page).selectOption('scada')
  await page.getByRole('radio', { name: '1 hour' }).check()
  await chooseTime(page, 'Sunday, 10 January 2027', '11:30 AM')
  await expect(summary(page).locator('dd')).toHaveText(['SCADA', 'EMS office, New Cairo, Egypt', '1 hour', 'Sunday, 10 January 2027', '11:30 AM to 12:30 PM, Cairo (GMT+2)'])
  await expect(page.locator('.booking-notice')).toHaveText('Confirming sends this request to the EMS engineering team. Your consultation is booked only when the team replies by email to confirm the time.')

  // Pressed twice, sent once.
  await page.getByRole('button', { name: 'Confirm Consultation' }).dblclick()
  await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled()
  const sent = page.getByRole('status')
  await expect(sent.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await expect(sent).toBeFocused()
  expect(posted).toEqual([{
    ...customer, company: 'Analytical Engines Group', serviceId: 'scada', otherService: '', officeId: 'egypt', start: '2027-01-10T09:30:00.000Z', duration: 60, website: '',
  }])

  // What is shown is a request received, with its reference and the office it is for: not an appointment, and no meeting link.
  await expect(sent).toContainText('Awaiting confirmation')
  await expect(sent).toContainText('It is not a confirmed appointment yet: the team will confirm this time, or propose another, by email.')
  await expect(sent.locator('.booking-sent-details dd')).toHaveText(['EMS-C-270105-K7QM', 'SCADA', `EMS office, ${ADDRESS}, New Cairo, Egypt`, '1 hour', 'Sunday, 10 January 2027', '11:30 AM to 12:30 PM, Cairo (GMT+2)'])
  await expect(sent).toContainText('We have emailed a copy to ada@example.com, with links to ask for another time or to cancel.')
  await expect(sent.getByRole('listitem')).toHaveText([/review your request/, /confirms the time or proposes another/, 'Once the time is confirmed, we meet you at our office in New Cairo.'].map(line => typeof line === 'string' ? new RegExp(line.replace(/[.]/g, '\\.')) : line))
  await expect(sent.getByRole('link')).toHaveText(['Back to Contact'])
  await expect(sent.getByRole('link', { name: 'Back to Contact' })).toHaveAttribute('href', '/contact')
  await expect(page.locator('main')).not.toContainText(/your (consultation|appointment|meeting) (is|has been) (booked|confirmed)|join the meeting/i)
  expect(await sent.evaluate(element => getComputedStyle(element).backdropFilter)).toContain('blur(22px)')

  // Another request starts from an empty form.
  await sent.getByRole('button', { name: 'Book another consultation' }).click()
  await expect(page.getByLabel('Full Name')).toHaveValue('')
  await expect(service(page)).toHaveValue('')
  await expect(page.getByRole('radio', { name: '30 minutes' })).toBeChecked()
  await expect(page.locator('.booking-day[aria-pressed="true"], .booking-slot[aria-pressed="true"]')).toHaveCount(0)
})

test('a service that is not on the list is written in the visitor\'s own words', async ({ page }) => {
  const posted = await intercept(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await fillCustomer(page)
  await expect(page.getByLabel('Your Service')).toHaveCount(0)
  await service(page).selectOption({ label: 'Other (type your own)' })
  const own = page.getByLabel('Your Service')
  await expect(own).toHaveAttribute('maxlength', '80')
  // Until it is named, the request has no service to show.
  await expect(summary(page).locator('dd').first()).toHaveText('Not chosen yet')
  await own.fill('  Fire   alarm system ')
  await expect(summary(page).locator('dd').first()).toHaveText('Fire alarm system')
  await chooseTime(page)
  await send(page)
  await expect(page.getByRole('status').locator('.booking-sent-details')).toContainText('Fire alarm system')
  expect(posted[0]).toMatchObject({ serviceId: 'other', otherService: 'Fire alarm system' })

  // A listed service is sent without any words of the visitor's, even where some were typed first.
  await page.getByRole('button', { name: 'Book another consultation' }).click()
  await fillCustomer(page)
  await service(page).selectOption('other')
  await page.getByLabel('Your Service').fill('Fire alarm system')
  await service(page).selectOption('zeta')
  await expect(page.getByLabel('Your Service')).toHaveCount(0)
  await expect(summary(page).locator('dd').first()).toHaveText('ZETA Platform')
  await chooseTime(page)
  await send(page)
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  expect(posted[1]).toMatchObject({ serviceId: 'zeta', otherService: '' })
})

test('a request that could not be sent is not reported as sent, and can be tried again', async ({ page }) => {
  const posted = await intercept(page, (route, count) => count === 1
    ? route.fulfill({ status: 500, json: { error: 'Failed to send the request.', code: 'failed' } })
    : count === 2 ? route.abort() : route.fulfill({ json: { success: true, reference: 'EMS-C-270105-K7QM', acknowledged: false } }))
  await open(page)
  await fillAll(page)
  for (const attempt of [1, 2]) {
    await send(page)
    await expect(page.getByRole('alert')).toHaveText('Your request could not be sent. Please try again, or email us at info@ems-me.com.')
    await expect(page.getByRole('heading', { name: 'Request received.' })).toHaveCount(0)
    // What was entered is kept.
    await expect(page.getByLabel('Brief Project Description')).toHaveValue(customer.message)
    await expect(time(page, '10:00 AM')).toHaveAttribute('aria-pressed', 'true')
    expect(posted).toHaveLength(attempt)
  }
  await expect(page.getByRole('alert').getByRole('link')).toHaveAttribute('href', 'mailto:info@ems-me.com')

  // The third try reaches the team, but the copy to the customer could not be sent: the page says so.
  await send(page)
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('We could not email a copy to ada@example.com. Your request has still reached the team. To change it, write to info@ems-me.com and quote your reference.')
})

test('a time the server no longer accepts sends the visitor back to the calendar', async ({ page }) => {
  await intercept(page, route => route.fulfill({ status: 409, json: { error: 'That time can no longer be requested.', code: 'time' } }))
  await open(page)
  await fillAll(page)
  await send(page)
  await expect(page.getByRole('alert')).toHaveText('That time can no longer be requested. Please choose another.')
  await expect(page.locator('.booking-slot[aria-pressed="true"]')).toHaveCount(0)
  // The focus is in the calendar, on the day whose time was refused, and the rest of the form is as it was.
  await expect(day(page, 'Sunday, 10 January 2027')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Request received.' })).toHaveCount(0)
  await expect(page.getByLabel('Full Name')).toHaveValue(customer.name)
  await expect(service(page)).toHaveValue('scada')
  await expect(page.locator('.booking-error')).toHaveText(['That time can no longer be requested. Please choose another.'])
  // Another time answers it.
  await day(page, 'Monday, 11 January 2027').click()
  await time(page, '2:00 PM').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.locator('.booking-error')).toHaveCount(0)
})

test('on a phone the form fits the screen and its controls are large enough to press', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await intercept(page)
  await open(page)
  const fits = async (state: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${state} overflows`).toBeLessThanOrEqual(0)
    const controls = page.locator('.booking-stage :is(button, .booking-choice, .booking-place-link, .btn-primary, .btn-outline, select, input:not([type="radio"]):not([tabindex="-1"]), textarea):visible')
    expect(await controls.count(), `${state}: controls`).toBeGreaterThan(1)
    for (const box of await controls.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height))) {
      expect(box, `${state}: a control ${box}px high`).toBeGreaterThanOrEqual(43.5)
    }
  }
  await fits('empty')
  // The two lengths share the form's width; the send button takes all of it.
  const [half, hour, button, form] = await Promise.all([page.locator('.booking-choice').first(), page.locator('.booking-choice').last(), page.getByRole('button', { name: 'Confirm Consultation' }), page.locator('.booking-part').first()].map(part => part.boundingBox()))
  expect(Math.abs(half!.y - hour!.y)).toBeLessThan(1)
  expect(Math.abs(button!.width - form!.width)).toBeLessThan(1)
  await send(page)
  await fits('with what is wrong')
  await fillCustomer(page)
  await service(page).selectOption('other')
  await page.getByLabel('Your Service').fill('Fire alarm system')
  await page.getByRole('radio', { name: '1 hour' }).check()
  await day(page, 'Sunday, 10 January 2027').click()
  await fits('filled in')
  await time(page, '10:00 AM').click()
  await send(page)
  await expect(page.getByRole('heading', { name: 'Request received.' })).toBeVisible()
  await fits('sent')
})

test.describe('for a visitor in another part of the world', () => {
  test.use({ timezoneId: 'Pacific/Auckland' })

  test('the days and times are still the office\'s own', async ({ page }) => {
    const posted = await intercept(page)
    await open(page)
    // In Auckland it is already the evening of the 5th, and Cairo's Thursday afternoon is Friday morning: the calendar keeps Cairo's days.
    await expect(day(page, 'Tuesday, 5 January 2027')).toBeDisabled()
    await expect(day(page, 'Friday, 15 January 2027')).toBeDisabled()
    await expect(day(page, 'Thursday, 14 January 2027')).toHaveAccessibleName('Thursday, 14 January 2027, 14 times')
    await expect(page.getByText('Times are shown in Cairo (GMT+2) time.')).toBeVisible()
    await fillAll(page)
    await expect(page.getByRole('group', { name: 'Times on Sunday, 10 January 2027' }).getByRole('button').first()).toHaveText('10:00 AM')
    await send(page)
    await expect(page.getByRole('status')).toContainText('10:00 AM to 10:30 AM, Cairo (GMT+2)')
    expect(posted[0]).toMatchObject({ start: '2027-01-10T08:00:00.000Z', duration: 30 })
  })
})

test.describe('the page a request is managed from', () => {
  const held = { reference: 'EMS-C-270105-K7QM', serviceId: 'scada', officeId: 'egypt', start: '2027-01-10T08:00:00.000Z', duration: 30, past: false }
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
    await expect(page.locator('.booking-sent-details dd')).toHaveText(['EMS-C-270105-K7QM', 'SCADA', `EMS office, ${ADDRESS}, New Cairo, Egypt`, 'Sunday, 10 January 2027', '10:00 AM to 10:30 AM, Cairo (GMT+2)'])
    await expect(page.locator('.booking-manage-panel')).toContainText('Awaiting confirmation by the EMS team')
    expect(await page.locator('.booking-manage-panel').evaluate(element => getComputedStyle(element).backdropFilter)).toContain('blur(22px)')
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

  test('asks for another time from the same calendar, on the office\'s clock, with the time already requested struck out', async ({ page }) => {
    const posted = await manage(page, (body, route) => body.start === '2027-01-11T08:00:00.000Z'
      ? route.fulfill({ status: 409, json: { error: 'That time can no longer be requested.', code: 'time' } })
      : route.fulfill({ json: { success: true, acknowledged: true, start: body.start } }))
    // The link in the email for another time opens the calendar straight away.
    await open(page, `/book-consultation/manage?token=${token}&change=time`)
    await expect(page.getByRole('heading', { name: 'Choose a new time.' })).toBeVisible()
    await expect(page.getByText('Times are shown in Cairo (GMT+2) time.')).toBeVisible()
    await expect(page.getByLabel('Time zone')).toHaveCount(0)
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
    expect(posted.at(-1)).toEqual({ action: 'reschedule', token, start: '2027-01-11T11:30:00.000Z' })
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
