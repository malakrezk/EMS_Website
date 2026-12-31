import { founderInterview } from '../../config/interviewConfig'
import { offices, type Office } from '../../config/officesConfig'
import { socialProfiles } from '../../config/socialConfig'
import { images as media } from '../../constants/images'
import { platformLayers, regionalMarkets } from '../../data/zeta'
import { transitions } from '../../theme/transitions'
import { galleryItems } from '../Projects/Projects.data'
import { sectors as solutionSectors } from '../Solutions/Solutions.data'
import type { regionMap } from './regionMap.data'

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

/** A picture with its description and its size in pixels. */
export interface Picture {
  src: string
  alt: string
  width: number
  height: number
}

/** The year EMS gives for its start, in Dubai, and the year it began work in Egypt. */
const established = 2010
const inEgyptSince = 2016

/** The Solutions page (the navigation's "Solutions"): the hero's second button and every card under "Our solutions" lead there, not to a solution's own page. */
const solutionsPage = '/solutions'

const officeCities = offices.map(({ place }) => place.split(',')[0])
const listed = (names: readonly string[]) => `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

export const hero = {
  eyebrow: 'About EMS',
  titleLines: ['Engineering the systems behind', 'buildings and infrastructure.'],
  lead: 'EMS delivers integrated MEP, automation and smart infrastructure solutions that connect buildings, operations and technology across Egypt, Saudi Arabia and Oman.',
  image: media.heroControlRoom02,
  imageAlt: 'Control room with the Engineering Management Systems name on the wall, server racks, an operator desk and a wall screen showing a station dashboard',
  primary: { label: 'Talk to our team', to: '/contact' },
  secondary: { label: 'Explore our solutions', to: solutionsPage },
  facts: [
    { label: 'Established', value: `${established} in Dubai · Egypt since ${inEgyptSince}` },
    { label: 'Offices', value: officeCities.join(' · ') },
    { label: 'Core work', value: 'MEP · BMS · SCADA · IoT · AI' },
    { label: 'Technology Partners', value: 'Siemens · Oracle' },
  ],
}

/** The history section's id, which the "Who we are" section's link leads to. */
export const historyId = 'about-history'

/** A figure the section counts up to, or a name it simply shows. */
export type StoryHighlight =
  | { label: string, value: number, /** Where the count begins: a year is counted from near itself, not from nought. */ countFrom?: number, /** The fewest digits shown, as in "03". */ digits?: number }
  | { label: string, word: string }

export const story = {
  label: 'Who we are',
  titleLines: ['Driven by Engineering.', 'Defined by Innovation.'],
  lead: 'We integrate engineering, automation and digital intelligence to create smarter, safer and more efficient infrastructure.',
  /** The way on to the company's history, further down this page. */
  link: { label: 'Discover Our Story', to: `#${historyId}` },
  /**
   * A real EMS project screen, the one the Projects page shows for Park Lane: a whole development with its energy, occupancy, parking and
   * building systems on one display. EMS has supplied no photograph of its engineers, a site or a control room.
   */
  picture: { src: media.bmsExpertiseParkLane, alt: 'EMS operating dashboard for the Park Lane development: its buildings at night, with occupancy, energy use, operating costs, carbon footprint, parking and the state of each building system', width: 1672, height: 941 } satisfies Picture,
  /** Each is told again, with its detail, further down the page: the year in the history, the offices on the map, ZETA under "What we do". */
  highlights: [
    { label: 'Established', value: established, countFrom: established - 10 },
    { label: 'Regional Offices', value: offices.length, digits: 2 },
    { label: 'Connected Operations', word: 'ZETA' },
  ] satisfies StoryHighlight[],
  principles: [
    { title: 'Our Mission', text: 'Analyze customer needs without compromising satisfaction, delivering economical, fast and high-quality solutions through full-scope MEP works and modern technologies.' },
    { title: 'Our Vision', text: 'Be a distinctive and independent MEP provider delivering modern, highly professional services across complete MEP requirements and the latest technologies.' },
  ] satisfies TextItem[],
  valuesTitle: 'What guides us',
  values: [
    { title: 'Innovation', text: 'Apply technology where it creates meaningful operational value.' },
    { title: 'Reliability', text: 'Engineer systems and relationships for dependable long-term performance.' },
    { title: 'Excellence', text: 'Bring technical depth and disciplined execution to every stage.' },
    { title: 'Partnership', text: 'Work alongside clients to understand the outcome behind every requirement.' },
  ] satisfies TextItem[],
}

export type MapCity = keyof typeof regionMap.cities
export type MapCountry = keyof typeof regionMap.countries

/** What stands beside a date of the history: a photograph, the map with one city marked on it, or a partner's own mark. */
export type HistoryPlate = { kind: 'picture', picture: Picture } | { kind: 'map', city: MapCity, alt: string } | { kind: 'mark', picture: Picture }

export interface HistoryEntry extends TextItem {
  year: string
  plate: HistoryPlate
}

/** The dates EMS gives for its history. The company's start, in Dubai, and its start in Egypt are two different years. */
export const history = {
  label: 'Our history',
  titleLines: [`Established in ${established}.`, `In Egypt since ${inEgyptSince}.`],
  intro: `EMS began in Dubai as a general contractor. Its work in Egypt, as an MEP contracting firm specializing in BMS and SCADA, dates from ${inEgyptSince}.`,
  entries: [
    {
      year: String(established), title: 'Established in Dubai', text: 'EMS starts in Dubai as a general contractor for diversified projects.',
      plate: { kind: 'map', city: 'Dubai', alt: 'Map of the Gulf with Dubai marked' },
    },
    {
      year: String(inEgyptSince), title: 'Operations begin in Egypt', text: 'EMS expands into Egypt as an MEP contracting firm, specializing in BMS and SCADA solutions.',
      plate: { kind: 'picture', picture: { src: media.serviceScadaStationDashboard, alt: 'EMS SCADA dashboard for the Choueifat sewage lifting station: its valves, sump levels and pumps around a 3D model of the site', width: 1600, height: 900 } },
    },
    {
      year: '2020', title: 'Siemens technology partnership', text: 'Siemens becomes an EMS technology partner for Building Management Systems (BMS) in Egypt.',
      plate: { kind: 'mark', picture: { src: media.siemens, alt: 'Siemens', width: 724, height: 124 } },
    },
  ] satisfies HistoryEntry[],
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
  solutions: platformLayers.map(({ id, title, summary, icon }) => ({ id, title, summary, icon, to: solutionsPage })),
  sectorsTitle: 'Sectors we serve',
  /** Each sector with its icon and the systems EMS brings to it, as the Solutions page gives them. They are named here, not linked. */
  sectors: solutionSectors.map(({ id, name, icon, tags }) => ({ id, name, icon, tags })),
}

/** Where a city's name stands by its marker on the map: clear of the line that joins the offices. */
export type NameSide = 'left' | 'below'

/** The countries EMS works in, in the order it reached them. Each step is shown with that country's office, at its city on the map. */
const growth: (TextItem & { country: MapCountry, city: MapCity, nameSide: NameSide })[] = [
  { country: 'Egypt', city: 'New Cairo', nameSide: 'left', title: 'Established in Egypt', text: `In Egypt since ${inEgyptSince} as an MEP contracting firm.` },
  { country: 'Saudi Arabia', city: 'Riyadh', nameSide: 'below', title: 'Expanded in Saudi Arabia', text: 'Expanded operations in Saudi Arabia to serve the wider regional market.' },
  { country: 'Oman', city: 'Muscat', nameSide: 'below', title: 'Expanded in Oman', text: 'Expanded operations in Oman to support projects across the Sultanate.' },
]

export interface PresenceStep extends TextItem {
  country: MapCountry
  city: MapCity
  nameSide: NameSide
  office: Office
}

export const presence = {
  label: 'Where we work',
  titleLines: ['Three countries.', 'Three offices.'],
  intro: `EMS works from offices in ${listed(officeCities)}. Select a country to see its office.`,
  mapAlt: `Map of ${listed(regionalMarkets)}, with the EMS offices in ${listed(officeCities)} joined by a line`,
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
}

export interface EvidenceStat {
  value: number
  label: string
}

/** The EMS dashboards the Projects page shows, by the same names and descriptions. */
const dashboards = ['suez-medical-complex', 'park-lane', 'cn-05-tower', 'investors-ext']
/** The Sectors page (the navigation's "Sectors"), which shows every sector together: each dashboard's link leads there, not to its sector's own page. */
const sectorsPage = '/projects'

/**
 * EMS at work. The figures are only those this site itself shows to be true: the years since the company's start, and counts of the
 * countries, solutions and sectors listed on this page. Counts of projects, clients or staff belong here once EMS supplies them.
 */
export const evidence = {
  label: 'In operation',
  titleLines: ['Engineering you can see', 'at work.'],
  intro: 'Operating dashboards from EMS projects across hospitals, compounds, towers and water infrastructure.',
  stats: [
    { value: new Date().getFullYear() - established, label: `Years since EMS was established in ${established}` },
    { value: regionalMarkets.length, label: `Countries: ${listed(regionalMarkets)}` },
    { value: platformLayers.length, label: 'Solution areas, from BMS to robotics' },
    { value: solutionSectors.length, label: 'Sectors served' },
  ] satisfies EvidenceStat[],
  dashboardsTitle: 'Project dashboards',
  dashboards: galleryItems.filter(({ id }) => dashboards.includes(id)).map(item => ({ ...item, to: sectorsPage })),
  /** The dashboard pictures' size in pixels: they are fitted to one 16:9 frame. */
  dashboardSize: { width: 1672, height: 941 },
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
    ...founderInterview,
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

/** The closing band, which the Projects and Solutions pages show too. */
export const closing = {
  title: "Let's Engineer What's Next.",
  text: 'Discover how EMS can support your next engineering, automation, or intelligent infrastructure project.',
  primary: { label: 'Contact EMS', to: '/contact' },
  secondary: { label: 'Explore Our Projects', to: '/projects' },
}

/** How the closing band reads on the About page itself. */
export const aboutClosing = {
  eyebrow: 'Your next project',
  primaryLabel: 'Talk to Our Engineering Team',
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
  foundingDate: String(established),
  areaServed: regionalMarkets,
  sameAs: socialProfiles.flatMap(({ platform, href }) => platform !== 'email' && href ? [href] : []),
  founder: { '@type': 'Person', honorificPrefix: leadership.honorific, name: leadership.name, jobTitle: leadership.role, sameAs: leadership.links.filter(({ id }) => founderProfiles.includes(id)).map(({ href }) => href) },
}
