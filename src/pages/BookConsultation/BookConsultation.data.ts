import { OTHER_SERVICE, consultationOffices, consultationSchedule, consultationServices, durationLabel } from '../../../api/_lib/consultationRules.js'
import { workingDaysLabel, workingHoursLabel } from '../../components/booking/bookingTime'
import { directionsLink, offices as officeList } from '../../config/officesConfig'
import { images } from '../../constants/images'

/** The booking page's own address, which the Contact page's buttons lead to. */
export const bookingPath = '/book-consultation'

/** Where questions about a request go: the address its emails come to (api/send-contact.js). */
export const bookingEmail = 'info@ems-me.com'

/**
 * Where consultations are held: the office of the booking rules, with its flag, its address and a map search for it
 * from the site's own list of offices (src/config/officesConfig.ts).
 */
const office = consultationOffices[0]
const listed = officeList.find(({ id }) => id === office.id)
export const place = {
  officeId: office.id,
  name: 'EMS office',
  city: `${office.city}, ${office.country}`,
  address: listed?.address ?? office.address,
  flag: listed?.flag,
  directions: listed && { href: directionsLink(listed), label: 'Get Directions' },
}

export const durations = consultationSchedule.durations
const lengths = durations.map(durationLabel).join(' or ')
const hours = `${workingDaysLabel()}, ${workingHoursLabel()}`

export const pageMeta = {
  title: 'Book a Consultation | EMS Engineering Management Systems',
  description: `Ask for a consultation with the EMS engineering team at our office in ${place.city}: tell us what you need, choose ${lengths}, and pick a day and a time, ${hours}.`,
  url: `https://www.ems-me.com${bookingPath}`,
}

export const hero = {
  trail: [{ label: 'Home', to: '/' }, { label: 'Contact', to: '/contact' }],
  crumb: 'Book a Consultation',
  eyebrow: 'Office consultation',
  title: "Let's Discuss Your Project.",
  lead: `Schedule a consultation with our engineering specialists at the EMS office in ${office.city} to discover the right solution for your infrastructure.`,
  facts: [
    { label: 'Where', value: `${place.name}, ${office.city}` },
    { label: 'Length', value: lengths },
    { label: 'When', value: hours },
    { label: 'Confirmation', value: 'By email, from the EMS team' },
  ],
  image: { src: images.heroControlRoom04, width: 2880, height: 1620, alt: 'Operator desk with two monitors and keyboards beneath a wall screen showing a building dashboard' },
}

export { OTHER_SERVICE }
/** The services to choose from, by their names in the booking rules; the last stands for any other, which the visitor then names. */
export const services = consultationServices.map(({ id, label }) => ({ id, label: id === OTHER_SERVICE ? 'Other (type your own)' : label }))

export type PartId = 'customer' | 'consultation' | 'schedule'

/** The three parts of the form, in order, each under its own heading. */
export const parts: Record<PartId, { number: string; title: string; text: string }> = {
  customer: { number: '01', title: 'Your details', text: 'So that the right engineer can prepare before meeting you.' },
  consultation: { number: '02', title: 'Your consultation', text: 'What you would like to discuss, and for how long.' },
  schedule: { number: '03', title: 'Date and time', text: 'Pick a day, then a time. Our team confirms the time you ask for by email.' },
}

export const copy = {
  formLabel: 'Consultation request',
  service: {
    label: 'Service',
    placeholder: 'Select a service',
    missing: 'Choose a service, or choose Other and type your own.',
    otherLabel: 'Your Service',
    otherPlaceholder: 'Name the service or system you need',
    /** The most a service in the visitor's own words may hold, and the fewest; api/_lib/consultationMail.js refuses anything else. */
    otherMax: 80,
    otherMin: 2,
    otherMissing: 'Tell us the service you need, in at least 2 characters.',
  },
  durationLegend: 'Length',
  placeLabel: 'Where',
  placeNote: 'Consultations are held in person, at our office.',
  scheduleMissing: 'Choose a date and a time.',
  timeGone: 'That time can no longer be requested. Please choose another.',
  invalid: 'Please check the highlighted fields.',
  notice: 'Confirming sends this request to the EMS engineering team. Your consultation is booked only when the team replies by email to confirm the time.',
  submit: 'Confirm Consultation',
  sending: 'Sending…',
  privacy: { before: 'How we handle the details you send is set out in our', label: 'Privacy Policy', to: '/privacy-policy' },
  failure: 'Your request could not be sent. Please try again, or email us at',
  summary: { title: 'Your request', empty: 'Not chosen yet', note: 'A request, not yet an appointment: the EMS team confirms the time by email.' },
  sent: {
    eyebrow: 'Awaiting confirmation',
    title: 'Request received.',
    text: 'Thank you. Your request has reached the EMS engineering team. It is not a confirmed appointment yet: the team will confirm this time, or propose another, by email.',
    reference: 'Reference',
    nextTitle: 'What happens next',
    next: [
      'Our engineers review your request and the time you asked for.',
      'You receive an email that confirms the time or proposes another.',
      `Once the time is confirmed, we meet you at our office in ${office.city}.`,
    ],
    acknowledged: (email: string) => `We have emailed a copy to ${email}, with links to ask for another time or to cancel.`,
    unacknowledged: (email: string) => `We could not email a copy to ${email}. Your request has still reached the team. To change it, write to ${bookingEmail} and quote your reference.`,
    again: 'Book another consultation',
    contact: 'Back to Contact',
  },
}

export type CustomerFieldName = 'name' | 'company' | 'jobTitle' | 'email' | 'phone' | 'country' | 'message'
export type CustomerDetails = Record<CustomerFieldName, string>

interface CustomerFieldBase {
  name: CustomerFieldName
  label: string
  /** Fields the visitor may leave empty say so beside their label. */
  optional?: boolean
  /** The most the field may hold; api/_lib/consultationMail.js refuses more. */
  maxLength: number
  placeholder: string
  /** Takes the full width of the form where it has two columns. */
  wide?: boolean
}
interface CustomerTextField extends CustomerFieldBase {
  kind: 'text'
  type: 'text' | 'email' | 'tel'
  autoComplete: string
  inputMode?: 'email' | 'tel'
  /** Values offered as the visitor types; any other may be typed. */
  suggestions?: readonly string[]
}
interface CustomerAreaField extends CustomerFieldBase { kind: 'area'; rows: number }
export type CustomerField = CustomerTextField | CustomerAreaField

/** The fields that say who is asking, in the order they are asked. */
export const customerFields: readonly CustomerField[] = [
  { kind: 'text', name: 'name', label: 'Full Name', type: 'text', autoComplete: 'name', maxLength: 80, placeholder: 'Your full name' },
  { kind: 'text', name: 'company', label: 'Company Name', type: 'text', autoComplete: 'organization', maxLength: 120, placeholder: 'Your company or organization' },
  { kind: 'text', name: 'email', label: 'Business Email', type: 'email', inputMode: 'email', autoComplete: 'email', maxLength: 254, placeholder: 'name@company.com' },
  { kind: 'text', name: 'phone', label: 'Phone / WhatsApp', type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 40, placeholder: '+20 1XX XXX XXXX' },
  { kind: 'text', name: 'jobTitle', label: 'Job Title', optional: true, type: 'text', autoComplete: 'organization-title', maxLength: 120, placeholder: 'Your role' },
  { kind: 'text', name: 'country', label: 'Country', type: 'text', autoComplete: 'country-name', maxLength: 80, placeholder: 'Where your project is', suggestions: officeList.map(({ country }) => country) },
  { kind: 'area', name: 'message', label: 'Brief Project Description', optional: true, maxLength: 2000, placeholder: 'Your facility, the systems involved and what you would like to discuss.', rows: 4, wide: true },
]

export const emptyCustomer: CustomerDetails = { name: '', company: '', jobTitle: '', email: '', phone: '', country: '', message: '' }

// The same tests as api/_lib/consultationMail.js, so that the form refuses what the server would.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’.\- ]{1,79}$/u
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]+$/
const PHONE = /^\+?[\d\s().-]{7,40}$/

/** What is wrong with a field as it stands, in words for the visitor; nothing when it can be sent. */
export function customerError(name: CustomerFieldName, value: string): string | undefined {
  const text = value.trim()
  switch (name) {
    case 'name': return NAME.test(text.replace(/\s+/g, ' ')) ? undefined : 'Enter your full name, in letters only.'
    case 'company': return text.length < 2 ? 'Enter the name of your company or organization.' : undefined
    case 'email': return EMAIL.test(text) ? undefined : 'Enter a business email address, such as name@company.com.'
    case 'phone': return PHONE.test(text) && text.replace(/\D/g, '').length >= 7 ? undefined : 'Enter a phone or WhatsApp number with its country code.'
    case 'country': return text.length < 2 ? 'Enter the country your project is in.' : undefined
    case 'jobTitle':
    case 'message': return undefined
  }
}
