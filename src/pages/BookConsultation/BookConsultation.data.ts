import type { IconType } from 'react-icons'
import {
  HiOutlineBuildingOffice2, HiOutlineChartBarSquare, HiOutlineChatBubbleLeftRight, HiOutlineCog6Tooth, HiOutlineCpuChip, HiOutlineCube,
  HiOutlineServerStack, HiOutlineSignal, HiOutlineSquares2X2, HiOutlineWrenchScrewdriver,
} from 'react-icons/hi2'
import { consultationOffices, consultationSchedule, consultationServices } from '../../../api/_lib/consultationRules.js'
import { offices as officeList } from '../../config/officesConfig'
import { images } from '../../constants/images'

/** The booking page's own address, which the Contact page's button leads to. */
export const bookingPath = '/book-consultation'

export const pageMeta = {
  title: 'Book a Consultation | EMS Engineering Management Systems',
  description: 'Ask for a consultation with the EMS engineering team in Egypt, Saudi Arabia or Oman: choose a service, an office and a time that suits you.',
  url: `https://www.ems-me.com${bookingPath}`,
}

/** Where questions about a request go: the address its emails come to (api/send-contact.js). */
export const bookingEmail = 'info@ems-me.com'

export const hero = {
  trail: [{ label: 'Home', to: '/' }, { label: 'Contact', to: '/contact' }],
  crumb: 'Book a Consultation',
  eyebrow: 'Engineering consultation',
  title: "Let's Discuss Your Project.",
  lead: 'Schedule a consultation with our engineering specialists to discover the right solution for your infrastructure.',
  facts: [
    { label: 'Length', value: `${consultationSchedule.defaultDuration} minutes` },
    { label: 'Offices', value: consultationOffices.map(({ country }) => country).join(' · ') },
    { label: 'Confirmation', value: 'By email, from the EMS team' },
  ],
  image: { src: images.heroControlRoom04, width: 2880, height: 1620, alt: 'Operator desk with two monitors and keyboards beneath a wall screen showing a building dashboard' },
}

/** The picture each service is chosen by, beside its name from the shared rules. */
const serviceIcons: Record<string, IconType> = {
  bms: HiOutlineBuildingOffice2,
  scada: HiOutlineChartBarSquare,
  'data-center': HiOutlineServerStack,
  iot: HiOutlineSignal,
  ai: HiOutlineCpuChip,
  'digital-twin': HiOutlineCube,
  robotics: HiOutlineCog6Tooth,
  zeta: HiOutlineSquares2X2,
  hardware: HiOutlineWrenchScrewdriver,
  general: HiOutlineChatBubbleLeftRight,
}
export const services = consultationServices.map(service => ({ ...service, icon: serviceIcons[service.id] ?? HiOutlineChatBubbleLeftRight }))

/** The offices a consultation can be held with: the booking rules' list, with each one's flag from the site's own. */
export const offices = consultationOffices.map(office => ({ ...office, flag: officeList.find(({ id }) => id === office.id)?.flag }))
export const durations = consultationSchedule.durations

export type StepId = 'details' | 'schedule' | 'customer' | 'review'

/** The steps of a request, in order: the short name the progress line gives each, and the heading it opens with. */
export const steps: readonly { id: StepId; label: string; title: string; text: string }[] = [
  { id: 'details', label: 'Consultation', title: 'What would you like to discuss?', text: 'Choose the subject of your consultation and the EMS office you would like to speak with.' },
  { id: 'schedule', label: 'Date & time', title: 'Choose a date and time.', text: 'Pick a day, then a time. Our team confirms the time you ask for by email.' },
  { id: 'customer', label: 'Your details', title: 'Tell us about you and your project.', text: 'So that the right engineer can prepare before speaking with you.' },
  { id: 'review', label: 'Review', title: 'Review your request.', text: 'Check the details below before sending your request to the EMS team.' },
]

export const copy = {
  progressLabel: 'Steps of your consultation request',
  serviceLegend: 'Service',
  officeLegend: 'Regional office',
  durationLegend: 'Length',
  minutes: (duration: number) => `${duration} minutes`,
  next: 'Continue',
  back: 'Back',
  edit: 'Edit',
  missing: {
    details: 'Choose a service and an office to continue.',
    schedule: 'Choose a date and a time to continue.',
    customer: 'Please check the highlighted fields.',
  },
  summary: { title: 'Your request', empty: 'Not chosen yet', note: 'A request, not yet an appointment: the EMS team confirms the time by email.' },
  review: {
    sections: { details: 'Consultation', schedule: 'Date & time', customer: 'Your details' },
    officeTime: 'Office time',
    notice: 'Confirming sends this request to the EMS engineering team. Your consultation is booked only when the team replies by email to confirm the time and send the meeting details.',
    submit: 'Confirm Consultation',
    sending: 'Sending…',
    privacy: { before: 'How we handle the details you send is set out in our', label: 'Privacy Policy', to: '/privacy-policy' },
    failure: 'Your request could not be sent. Please try again, or email us at',
    timeGone: 'That time can no longer be requested. Please choose another.',
  },
  sent: {
    eyebrow: 'Awaiting confirmation',
    title: 'Request received.',
    text: 'Thank you. Your request has reached the EMS engineering team. It is not a confirmed appointment yet: the team will confirm this time, or propose another, by email.',
    reference: 'Reference',
    nextTitle: 'What happens next',
    next: [
      'Our engineers review your request and the time you asked for.',
      'You receive an email that confirms the time or proposes another.',
      'The meeting details come from the EMS team with that confirmation.',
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

/** The form's fields, in the order they are asked. The chosen service is shown among them and can be changed there (CustomerStep). */
export const customerFields: readonly CustomerField[] = [
  { kind: 'text', name: 'name', label: 'Full Name', type: 'text', autoComplete: 'name', maxLength: 80, placeholder: 'Your full name' },
  { kind: 'text', name: 'company', label: 'Company Name', type: 'text', autoComplete: 'organization', maxLength: 120, placeholder: 'Your company or organization' },
  { kind: 'text', name: 'jobTitle', label: 'Job Title', optional: true, type: 'text', autoComplete: 'organization-title', maxLength: 120, placeholder: 'Your role' },
  { kind: 'text', name: 'email', label: 'Business Email', type: 'email', inputMode: 'email', autoComplete: 'email', maxLength: 254, placeholder: 'name@company.com' },
  { kind: 'text', name: 'phone', label: 'Phone / WhatsApp', type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 40, placeholder: '+20 1XX XXX XXXX' },
  { kind: 'text', name: 'country', label: 'Country', type: 'text', autoComplete: 'country-name', maxLength: 80, placeholder: 'Where your project is', suggestions: consultationOffices.map(({ country }) => country) },
  { kind: 'area', name: 'message', label: 'Brief Project Description', maxLength: 2000, placeholder: 'Your facility, the systems involved and what you would like to discuss.', rows: 5, wide: true },
]
/** The field after which the chosen service is shown in the form. */
export const serviceFieldAfter: CustomerFieldName = 'country'
export const serviceFieldLabel = 'Selected Service'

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
    case 'jobTitle': return undefined
    case 'email': return EMAIL.test(text) ? undefined : 'Enter a business email address, such as name@company.com.'
    case 'phone': return PHONE.test(text) && text.replace(/\D/g, '').length >= 7 ? undefined : 'Enter a phone or WhatsApp number with its country code.'
    case 'country': return text.length < 2 ? 'Enter the country your project is in.' : undefined
    case 'message': return text.length < 10 ? 'Tell us a little about your project, in at least 10 characters.' : undefined
  }
}
