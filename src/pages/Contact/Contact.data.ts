import { offices, type OfficeId } from '../../config/officesConfig'
import { images } from '../../constants/images'
import type { ContactMessage } from '../../services/contactService'

export const pageMeta = {
  title: 'Contact EMS | Engineering Management Systems',
  description: 'Talk to the EMS engineering team in Egypt, Saudi Arabia and Oman about your next building, infrastructure or automation project.',
  url: 'https://www.ems-me.com/contact',
}

/** Where the form's enquiries arrive (api/send-contact.js), and the one address the page gives. */
export const contactEmail = 'info@ems-me.com'

/** The page's sections, by the ids its buttons lead to. "contact" is the form's, the address the old page gave it. */
export const sectionIds = { presence: 'presence', offices: 'offices', enquiry: 'contact' } as const

export const hero = {
  crumb: 'Contact',
  eyebrow: 'Talk to EMS',
  /** The heading, one entry per line. An accent is the part of the line drawn in cyan, over a line of light. */
  titleLines: [
    { text: 'Great Engineering Starts' },
    { text: 'With', accent: 'a Conversation.' },
  ],
  lead: 'Connect with our engineering experts across Egypt, Saudi Arabia, and Oman to bring your next project to life.',
  primary: { label: 'Discuss Your Project', href: `#${sectionIds.enquiry}` },
  secondary: { label: 'Explore Our Offices', href: `#${sectionIds.presence}` },
  /** The way to the booking page (src/pages/BookConsultation), beside the button that leads to the enquiry form. */
  booking: { label: 'Book a Consultation', to: '/book-consultation' },
  image: {
    src: images.heroControlRoom02,
    /** The same picture at 1280px, for smaller screens. */
    compact: images.heroControlRoom02Compact,
    width: 2880,
    height: 1620,
    alt: 'EMS engineering showroom with connected building control systems',
  },
}

export const presence = {
  eyebrow: 'Regional presence',
  titleLines: ['Connected Across', 'the Middle East.'],
  intro: `EMS works from offices in ${offices.map(({ city }) => city).join(', ').replace(/, ([^,]+)$/, ' and $1')}. Choose a country to see where to find us and how to reach that office.`,
  tabsLabel: 'Choose an office',
  mapLabel: 'Map of Egypt, Saudi Arabia and Oman with the EMS offices in New Cairo, Riyadh and Muscat joined by lines.',
  call: 'Call Office',
  directions: 'Get Directions',
}

/** The lines the map draws between the offices: the two they join, and how high each one arcs, as a share of its length. */
export const connections: readonly { from: OfficeId; to: OfficeId; lift: number }[] = [
  { from: 'egypt', to: 'saudi-arabia', lift: .2 },
  { from: 'saudi-arabia', to: 'oman', lift: .24 },
  { from: 'egypt', to: 'oman', lift: .3 },
]

export const officesSection = {
  eyebrow: 'Where to find us',
  titleLines: ['Our Regional Offices.'],
  intro: 'Visit or call the office nearest to your project.',
  listLabel: 'Our offices',
  directions: 'Get directions',
}

export const enquiry = {
  eyebrow: 'Project enquiry',
  titleLines: ["Let's Build", 'Something Intelligent.'],
  text: 'Tell us about your facility, the systems you run and what you want to achieve. The EMS engineering team will review your enquiry and help you find the right next step.',
  emailNote: 'Prefer email? Write to us at',
  bookingNote: { before: 'Prefer to talk it through first?', label: 'Book a consultation', to: '/book-consultation' },
  image: { src: images.heroControlRoom05, width: 2880, height: 1620, alt: 'The EMS showroom: equipment racks beside a wall screen showing a station dashboard' },
  formTitle: 'Project enquiry form',
  submit: 'Start the Conversation',
  sending: 'Sending…',
  privacy: { before: 'How we handle the details you send is set out in our', label: 'Privacy Policy', to: '/privacy-policy' },
  invalid: 'Please check the highlighted fields.',
  failure: 'Your enquiry could not be sent. Please try again, or email us at',
  success: {
    title: 'Enquiry sent',
    text: 'Thank you. Your enquiry has been sent to the EMS team, and a member of our team will be in touch shortly.',
    again: 'Send another enquiry',
  },
}

/** What the Service Required list offers. Each is at most 80 characters, the most the server takes. */
export const services = [
  'Building Management Systems (BMS)',
  'SCADA',
  'Data Center',
  'Internet of Things (IoT)',
  'Artificial Intelligence (AI)',
  'Digital Twin',
  'Robotics & Automation',
  'ZETA Platform',
  'Industrial Hardware & Product Quotations',
  'Other',
] as const

export type EnquiryFieldName = keyof ContactMessage

interface EnquiryFieldBase {
  name: EnquiryFieldName
  label: string
  /** Fields the visitor may leave empty say so beside their label. */
  optional?: boolean
  /** The most the field may hold; api/send-contact.js refuses more. */
  maxLength: number
  placeholder: string
  /** Takes the full width of the form where it has two columns. */
  wide?: boolean
}
interface EnquiryTextField extends EnquiryFieldBase {
  kind: 'text'
  type: 'text' | 'email' | 'tel'
  autoComplete: string
  inputMode?: 'email' | 'tel'
  /** Values offered as the visitor types; any other may be typed. */
  suggestions?: readonly string[]
}
interface EnquirySelectField extends EnquiryFieldBase { kind: 'select'; options: readonly string[] }
interface EnquiryAreaField extends EnquiryFieldBase { kind: 'area'; rows: number }
export type EnquiryField = EnquiryTextField | EnquirySelectField | EnquiryAreaField

/** The form's fields, in the order they are asked. The country is typed, with the countries EMS has offices in offered first. */
export const enquiryFields: readonly EnquiryField[] = [
  { kind: 'text', name: 'name', label: 'Full Name', type: 'text', autoComplete: 'name', maxLength: 120, placeholder: 'Your full name' },
  { kind: 'text', name: 'company', label: 'Company Name', optional: true, type: 'text', autoComplete: 'organization', maxLength: 120, placeholder: 'Your company or organization' },
  { kind: 'text', name: 'email', label: 'Business Email', type: 'email', inputMode: 'email', autoComplete: 'email', maxLength: 254, placeholder: 'name@company.com' },
  { kind: 'text', name: 'phone', label: 'Phone / WhatsApp', type: 'tel', inputMode: 'tel', autoComplete: 'tel', maxLength: 40, placeholder: '+20 1XX XXX XXXX' },
  { kind: 'text', name: 'country', label: 'Country', type: 'text', autoComplete: 'country-name', maxLength: 80, placeholder: 'Where your project is', suggestions: offices.map(({ country }) => country) },
  { kind: 'select', name: 'service', label: 'Service Required', maxLength: 80, placeholder: 'Select a service', options: services },
  { kind: 'area', name: 'message', label: 'Project Description', maxLength: 5000, placeholder: 'Describe your facility, the systems involved and what you want to achieve.', rows: 6, wide: true },
]

export const emptyEnquiry: ContactMessage = { name: '', company: '', email: '', phone: '', country: '', service: '', message: '' }

/** An address the server will take (the same test as api/send-contact.js), with a dot in its domain. */
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]+$/
/** A number that can be dialled: digits with the usual separators, and at least seven digits. */
const PHONE = /^\+?[\d\s().-]+$/

/** What is wrong with a field as it stands, in words for the visitor; nothing when it can be sent. */
export function enquiryError(name: EnquiryFieldName, value: string): string | undefined {
  const text = value.trim()
  switch (name) {
    case 'name': return text.length < 2 ? 'Enter your full name.' : undefined
    case 'company': return undefined
    case 'email': return EMAIL.test(text) ? undefined : 'Enter a business email address, such as name@company.com.'
    case 'phone': return PHONE.test(text) && text.replace(/\D/g, '').length >= 7 ? undefined : 'Enter a phone or WhatsApp number with its country code.'
    case 'country': return text.length < 2 ? 'Enter the country your project is in.' : undefined
    case 'service': return text ? undefined : 'Choose the service you need.'
    case 'message': return text.length < 10 ? 'Tell us a little about your project, in at least 10 characters.' : undefined
  }
}

