import { offices, type Office } from '../../config/officesConfig'
import { socialProfiles } from '../../config/socialConfig'
import { images as media } from '../../constants/images'
import { platformLayers, regionalMarkets } from '../../data/zeta'
import { transitions } from '../../theme/transitions'
import { sectors as solutionSectors } from '../Solutions/Solutions.data'

export const ease = transitions.reveal

export const pageMeta = {
  title: 'About EMS | Engineering Management Systems',
  description: 'EMS delivers integrated MEP, automation and smart infrastructure solutions that connect buildings, operations and technology across Egypt, Saudi Arabia and Oman.',
  url: 'https://www.ems-me.com/about',
}

export interface TextItem {
  title: string
  text: string
}

export interface LinkItem {
  label: string
  to: string
}

export const hero = {
  eyebrow: 'About EMS',
  titleLines: ['Engineering the systems behind', 'buildings and infrastructure.'],
  lead: 'EMS delivers integrated MEP, automation and smart infrastructure solutions that connect buildings, operations and technology across Egypt, Saudi Arabia and Oman.',
  image: media.heroControlRoom02,
  imageAlt: 'Control room with the Engineering Management Systems name on the wall, server racks, an operator desk and a wall screen showing a station dashboard',
  primary: { label: 'Talk to our team', to: '/contact' },
  secondary: { label: 'Explore our solutions', to: '/solutions' },
  facts: [
    { label: 'Since', value: '2016' },
    { label: 'Offices', value: offices.map(({ place }) => place.split(',')[0]).join(' · ') },
    { label: 'Core work', value: 'MEP · BMS · SCADA · IoT · AI' },
    { label: 'Technology Partners', value: 'Siemens · Oracle' },
  ],
}

export const story = {
  label: 'Who we are',
  titleLines: ['Built around engineering.', 'Driven by innovation.'],
  lead: 'EMS connects MEP engineering, automation, SCADA and digital operations to make modern infrastructure safer, more efficient and easier to understand.',
  body: `Since 2016, EMS has engineered the systems behind buildings and infrastructure across ${regionalMarkets.slice(0, -1).join(', ')} and ${regionalMarkets[regionalMarkets.length - 1]}, and connects them on its ZETA platform.`,
  principles: [
    { title: 'Our Mission', text: 'Analyze customer needs without compromising satisfaction, delivering economical, fast and high-quality solutions through full-scope MEP works and modern technologies.' },
    { title: 'Our Vision', text: 'Be a distinctive and independent MEP provider delivering modern, highly professional services across complete MEP requirements and the latest technologies.' },
  ] satisfies TextItem[],
  historyTitle: 'Our history',
  history: [
    { year: '2010', text: 'EMS starts in Dubai as a general contractor for diversified projects.' },
    { year: '2016', text: 'EMS expands into Egypt as an MEP contracting firm, specializing in BMS and SCADA solutions.' },
    { year: '2020', text: 'Siemens becomes an EMS technology partner for Building Management Systems (BMS) in Egypt.' },
  ],
  image: media.heroControlRoom05,
  imageAlt: 'The words Engineering Management Systems on a control room wall, above two server racks',
  caption: { label: 'Integrated engineering', text: 'From physical systems to operational clarity.' },
}

export const work = {
  label: 'What we do',
  titleLines: ['From MEP engineering', 'to connected operations.'],
  intro: 'EMS combines practical engineering delivery with the control and digital capabilities required for intelligent operation.',
  disciplines: [
    { title: 'Integrated MEP Engineering', text: 'Mechanical, electrical and life-safety systems coordinated around reliability, efficiency and maintainability.' },
    { title: 'Automation & Control', text: 'BMS, SCADA and intelligent control systems that make complex infrastructure easier to operate.' },
    { title: 'Connected Operations', text: 'ZETA brings live systems, data, dashboards and digital context into one clear operating environment.' },
  ] satisfies TextItem[],
  solutionsTitle: 'Our solutions',
  solutions: platformLayers.map(({ id, title, summary, icon }) => ({ id, title, summary, icon, to: `/services/${id}` })),
  sectorsTitle: 'Sectors we serve',
  sectors: solutionSectors.map(({ name, route }): LinkItem => ({ label: name, to: route })),
}

/** The countries EMS works in, in the order it reached them. Each step is shown with that country's office. */
const growth = [
  { country: 'Egypt', title: 'Established in Egypt', text: 'In Egypt since 2016 as an MEP contracting firm.' },
  { country: 'Saudi Arabia', title: 'Expanded in Saudi Arabia', text: 'Expanded operations in Saudi Arabia to serve the wider regional market.' },
  { country: 'Oman', title: 'Expanded in Oman', text: 'Expanded operations in Oman to support projects across the Sultanate.' },
]

export interface PresenceStep extends TextItem {
  country: string
  office: Office
}

export const presence = {
  label: 'Where we work',
  titleLines: ['Three countries.', 'Three offices.'],
  intro: `EMS began in Egypt and now works from offices in ${offices.map(({ place }) => place.split(',')[0]).join(', ').replace(/, ([^,]+)$/, ' and $1')}.`,
  steps: growth.flatMap((step): PresenceStep[] => {
    const office = offices.find(({ place }) => place.endsWith(step.country))
    return office ? [{ ...step, office }] : []
  }),
  link: { label: 'Phone numbers and enquiries', to: '/contact' },
}

export const approach = {
  label: 'How we work',
  titleLines: ['Understand. Engineer.', 'Connect. Evolve.'],
  stages: [
    { title: 'Understand', text: 'Identify operational requirements and engineering challenges.' },
    { title: 'Engineer', text: 'Develop an integrated architecture around the project objectives.' },
    { title: 'Connect', text: 'Integrate compatible field devices, systems, networks, and platforms.' },
    { title: 'Evolve', text: 'Support operational visibility, modernization, and future integration opportunities.' },
  ] satisfies TextItem[],
  valuesTitle: 'What guides us',
  values: [
    { title: 'Innovation', text: 'Apply technology where it creates meaningful operational value.' },
    { title: 'Reliability', text: 'Engineer systems and relationships for dependable long-term performance.' },
    { title: 'Excellence', text: 'Bring technical depth and disciplined execution to every stage.' },
    { title: 'Partnership', text: 'Work alongside clients to understand the outcome behind every requirement.' },
  ] satisfies TextItem[],
}

export const leadership = {
  label: 'Leadership',
  titleLines: ['Led by its founder.'],
  /** Shown before the name where it is a heading. */
  honorific: 'Eng.',
  name: 'Ahmed El-Zayat',
  role: 'Founder & CEO',
  portrait: media.ahmedElzayat,
  biography: 'A mechanical power engineer and business leader with over 15 years of experience across Egypt and GCC markets, connecting rigorous engineering delivery with intelligent automation and digital transformation.',
  vision: 'His vision is to transform how organizations operate through innovative technology integration.',
  links: [
    { id: 'profile', label: 'Enterprise profile', href: 'https://enterpriseam.com/egypt/2024/10/31/my-morning-routine-ahmed-elzayat-founder-and-ceo-of-engineering-management-systems/' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://eg.linkedin.com/in/ahmed-elzayat-a8325b41' },
    { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/share/1LkNgGndZa/?mibextid=wwXIfr' },
  ],
  interview: {
    youtubeId: '_xLHsVvXjvE',
    /** The video's preview picture, copied from EMS's own channel so that showing it asks nothing of YouTube. */
    poster: media.aboutInterviewPoster,
    eyebrow: 'Featured interview',
    title: 'Artificial intelligence and the future of daily life',
  },
} as const

export type LeadershipLinkId = typeof leadership.links[number]['id']

export const technology = {
  label: 'Technology Partners',
  titleLines: ['The platforms', 'behind our systems.'],
  intro: 'EMS projects draw on technologies from established global vendors across industrial automation and enterprise data.',
  brands: [
    { id: 'siemens', name: 'Siemens', logo: media.siemens, domain: 'Industrial automation & control' },
    { id: 'oracle', name: 'Oracle', logo: media.oracle, domain: 'Databases & enterprise data' },
  ],
}

export const closing = {
  title: "Let's Engineer What's Next.",
  text: 'Discover how EMS can support your next engineering, automation, or intelligent infrastructure project.',
  primary: { label: 'Contact EMS', to: '/contact' },
  secondary: { label: 'Explore Our Projects', to: '/projects' },
}

const founderProfiles: LeadershipLinkId[] = ['linkedin', 'facebook']

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Engineering Management Systems (EMS)',
  alternateName: 'EMS',
  url: 'https://www.ems-me.com',
  logo: `https://www.ems-me.com${media.emsLogo}`,
  email: 'info@ems-me.com',
  foundingDate: '2016',
  areaServed: regionalMarkets,
  sameAs: socialProfiles.flatMap(({ platform, href }) => platform !== 'email' && href ? [href] : []),
  founder: { '@type': 'Person', honorificPrefix: leadership.honorific, name: leadership.name, jobTitle: leadership.role, sameAs: leadership.links.filter(({ id }) => founderProfiles.includes(id)).map(({ href }) => href) },
}
