import type { IconType } from 'react-icons'
import { HiOutlineBuildingOffice2, HiOutlineGlobeAlt, HiOutlineMapPin } from 'react-icons/hi2'
import { images } from '../../constants/images'
import { partners } from '../../data/partners'
import { projects } from '../../data/projects'
import { transitions } from '../../theme/transitions'
import type { ServiceShowcaseItem } from '../../types/content.types'
import { sectors } from '../Solutions/Solutions.data'

export const solutionCards = [
  { id: 'building-management', title: 'BMS', label: 'Intelligent buildings', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=88', text: 'Centralized building management for intelligent monitoring, control and energy efficiency.', to: '/services/building-management' },
  { id: 'scada', title: 'SCADA', label: 'Infrastructure control', image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1800&q=88', text: 'Real-time supervision and control for industrial systems and critical infrastructure.', to: '/services/scada' },
  { id: 'iot', title: 'IoT', label: 'Connected operations', image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1800&q=88', text: 'Connected sensors, devices and infrastructure that turn operational data into intelligent action.', to: '/services/iot' },
  { id: 'artificial-intelligence', title: 'Artificial Intelligence', label: 'Operational intelligence', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1800&q=88', text: 'AI-powered automation, prediction and decision support for smarter operations.', to: '/services/artificial-intelligence' },
  { id: 'digital-twin', title: 'Digital Twin', label: 'Virtual operations', image: images.heroControlRoom04, text: 'Virtual representations of physical systems for monitoring, simulation and optimization.', to: '/services/digital-twin' },
  { id: 'robotics-iot', title: 'Robotics & IoT', label: 'Smart automation', image: 'https://images.unsplash.com/photo-1561557944-6e7860d1a7eb?auto=format&fit=crop&w=1800&q=88', text: 'Connected robotic automation combining intelligent machines, sensors and real-time control.', to: '/services/robotics-iot' },
]

export const homeCaseStudyOrder: [string, string, string | undefined, string | undefined, string, string, string[]][] = [
  ['data-center-operations', 'Data Center', undefined, images.geminiGeneratedImage1ujzed1ujzed1ujz, 'Connected Digital Infrastructure', 'Centralized monitoring and intelligent control for resilient data-center operations.', ['24/7 Infrastructure Visibility', 'Integrated Critical Systems']],
  ['water-treatment-plant-automation', 'Water Infrastructure', images.investorsWater, images.industryWaterDashboard, 'Smart Water Management', 'Connected monitoring and intelligent control for safer, more efficient water operations.', ['Real-Time Monitoring', 'Predictive Maintenance']],
  ['smart-hospital', 'Hospital', undefined, images.smartHospitalMonitoringPoster, 'Integrated Healthcare Infrastructure', 'Connected facility systems provide clear, real-time oversight across healthcare operations.', ['Integrated Building Management', 'Real-Time Monitoring']],
  ['wadi-zaha-project', 'Residential Compounds', images.parkLaneCompoundsReel, images.parkLaneCompoundsPoster, 'Connected Residential Infrastructure', 'Integrated MEP and automation systems support connected residential communities.', ['Integrated MEP Systems', 'Smart Residential Automation']],
  ['industrial-scada-system', 'Industrial Facilities', images.abdellatefIndustrial, images.industrialAbdellatefPoster, 'Integrated Industrial Automation', 'Integrated PLC and SCADA control supports reliable manufacturing operations.', ['Live Process Visibility', 'Integrated PLC & SCADA']],
]

export const homeCaseStudies = homeCaseStudyOrder
  .map(([id, name, videoSrc, poster, subtitle, description, highlights]) => {
    const project = projects.find(item => item.id === id)
    return project
      ? {
        ...project,
        name,
        location: subtitle,
        description,
        highlights,
        ...(videoSrc ? { videoSrc } : {}),
        ...(poster ? { poster } : {}),
      }
      : null
  })
  .filter((project): project is NonNullable<typeof project> => project !== null)

export const ease = transitions.reveal

/**
 * The founder, as the "Our leadership" block presents him (components/FounderSection). The biography is the sentence EMS gave for it;
 * the profiles are his own, where the buttons led before.
 */
export const founder = {
  eyebrow: 'Our Leadership',
  title: 'The Vision Behind EMS.',
  name: 'Eng. Ahmed El-Zayat',
  role: 'Founder & Chief Executive Officer',
  portrait: { src: images.ahmedElzayat, alt: 'Eng. Ahmed El-Zayat, CEO and Founder of EMS', width: 718, height: 952 },
  biography: 'With over 15 years of experience in AI and IoT, Eng. Ahmed El-Zayat leads EMS in shaping the future of intelligent infrastructure through engineering and innovation.',
  profiles: [
    { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/share/1LkNgGndZa/?mibextid=wwXIfr' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://eg.linkedin.com/in/ahmed-elzayat-a8325b41' },
  ],
  /**
   * The video itself is config/interviewConfig. Its publisher, EMS's channel, titles it as an episode of a programme in which he discusses
   * the effect of artificial intelligence on improving our lives; it runs eleven minutes, in Arabic. Nothing says it was broadcast on
   * television, so the page does not say so either.
   */
  interview: {
    label: 'Featured Interview',
    title: 'How Artificial Intelligence Is Improving Our Lives',
    facts: ['11 min', 'In Arabic', 'On YouTube'],
  },
} as const

export type FounderProfileId = typeof founder.profiles[number]['id']

/** The button under each project's video: every project leads to the Contact page, to discuss the visitor's own. */
export const homeCaseStudyCta = { label: 'Discuss your project', to: '/contact' }

export const homeMobileApplicationService = {
  title: 'Mobile Applications',
  subtitle: 'Connected Operations, Wherever You Are',
  description: 'Custom mobile applications that bring your dashboards, alerts, and operational workflows together in one accessible experience.',
  image: images.parkLaneMobileApp,
  videoSrc: images.mobileAppVideo,
  poster: images.mobileAppVideoPoster,
  highlights: ['Mobile Dashboards & Alerts', 'Connected Operational Workflows'],
  cta: 'Discuss your mobile application',
  to: '/mobile-app',
}

export interface AboutMilestone {
  id: string
  title: string
  text: string
  icon: IconType
}

// In the order EMS grew; the About timeline draws from one to the next.
export const aboutMilestones: AboutMilestone[] = [
  { id: 'egypt', title: 'Established in Egypt', text: 'In Egypt since 2016 as an MEP contracting firm.', icon: HiOutlineBuildingOffice2 },
  { id: 'saudi-arabia', title: 'Expanded in Saudi Arabia', text: 'Expanded operations in Saudi Arabia to serve the wider regional market.', icon: HiOutlineGlobeAlt },
  { id: 'oman', title: 'Expanded in Oman', text: 'Expanded operations in Oman to support projects across the Sultanate.', icon: HiOutlineMapPin },
]

/** The services showcase heading. The services it covers are named on the pills under the cards, in the order the cards follow. */
export const homeShowcaseHeading = {
  title: 'Engineering Solutions',
}

export const homeServiceShowcase: ServiceShowcaseItem[] = [
  {
    id: 'bms',
    title: 'BMS',
    heading: 'Building Management Systems',
    description: 'Unified building management for HVAC, power, lighting, security and life-safety systems.',
    points: [
      { title: 'Centralized Building Management', text: 'Integrating building systems into one intelligent monitoring and control platform.' },
      { title: 'Smart Automation & Energy Efficiency', text: 'Optimizing HVAC, lighting, and power systems for efficient building operations.' },
      { title: 'Intelligent Building Integration', text: 'Connecting BMS with IoT, AI analytics, and Digital Twin technologies.' },
      { title: 'BMS Modernization & Digital Transformation', text: 'Modernizing existing BMS through data integration, analytics, and Digital Twin capabilities.' },
    ],
    to: '/services/building-management',
    ctaLabel: 'Explore BMS Solutions',
    cardAlt: 'CN-05 Tower building management dashboard, with energy, water tank, chiller, parking, occupancy and security panels around the tower',
    // The strip shows the clip's first frame; the large card plays the CN-05 Tower BMS clip, which is 16:9, so it fills the card whole.
    background: images.homeServiceBmsVideoPoster,
    video: images.homeServiceBmsVideo,
  },
  {
    id: 'scada',
    title: 'SCADA',
    description: 'Real-time supervisory control, alarms and operational visibility across distributed infrastructure.',
    points: [
      { title: 'Water & Wastewater Automation', text: 'Monitoring and controlling pumping operations, equipment status, alarms, and field instrumentation.' },
      { title: 'Centralized Monitoring & Control', text: 'Bringing operational data from multiple stations into one coordinated monitoring and control environment.' },
      { title: 'PLC & SCADA Integration', text: 'Integrating controllers, operator interfaces, communication networks, and supervisory software.' },
      { title: 'SCADA Modernization & Digital Operations', text: 'Upgrading existing systems and enabling integration with IoT platforms, AI analytics, and Digital Twin applications.' },
    ],
    to: '/services/scada',
    ctaLabel: 'Explore SCADA Solutions',
    cardAlt: 'SCADA dashboard of the Investors-Ext sewage lifting station, with energy, electrical, pump and flow panels around a 3D model of the station',
    // The Investors-Ext sewage lifting station dashboard, shown on the large card. It is 16:9, so it shows whole.
    background: images.homeServiceDigitalTwin,
  },
  {
    id: 'iot',
    title: 'IoT',
    description: 'Connected sensors and devices that transform facility data into clear, actionable insight.',
    points: [
      { title: 'Connected Assets & Sensors', text: 'Connecting compatible devices, sensors, and equipment to collect and exchange operational data.' },
      { title: 'Remote Asset Monitoring', text: 'Providing authorized teams with remote access to asset status, measurements, and alerts.' },
      { title: 'IoT Dashboards & Operational Insights', text: 'Turning connected data into clear dashboards, trends, and reports for informed decision-making.' },
      { title: 'BMS & SCADA Integration', text: 'Integrating IoT data with compatible building and infrastructure platforms for coordinated operations.' },
    ],
    to: '/services/iot',
    ctaLabel: 'Explore IoT Solutions',
    cardAlt: 'IoT dashboard of the Investors-Ext station, with live camera feeds, people counts, detection alerts and the EMS assistant',
    // The EMS live cameras dashboard, shown on the large card. It is 1.7:1, so the 16:9 card trims a sliver from its top and bottom.
    background: images.iotDashboard,
  },
  {
    id: 'ai',
    title: 'AI',
    heading: 'Artificial Intelligence',
    description: 'AI-powered analytics for smarter decisions, predictive maintenance and efficient operations.',
    points: [
      { title: 'Predictive Maintenance & Fault Detection', text: 'Analyzing equipment data to identify potential failure indicators and support maintenance prioritization.' },
      { title: 'Intelligent Energy Management', text: 'Analyzing consumption patterns and operating schedules to identify potential energy-saving opportunities.' },
      { title: 'Operational Analytics & Anomaly Detection', text: 'Interpreting BMS and SCADA data to recognize unusual conditions and assess system performance.' },
      { title: 'AI & Digital Twin Integration', text: 'Combining AI analytics with digital asset environments to support operational analysis and informed decisions.' },
    ],
    to: '/services/artificial-intelligence',
    ctaLabel: 'Explore AI Solutions',
    cardAlt: 'AI-powered EMS security monitoring dashboard, with office camera feeds, smoke and intrusion alerts, detection trends and an event timeline',
    // 16:9, so it shows whole on the large card.
    background: images.homeServiceAi,
  },
  {
    id: 'digital-twin',
    title: 'Digital Twin',
    description: 'A connected digital representation of physical systems for simulation, monitoring and remote insight.',
    points: [
      { title: 'Connected Digital Asset Representation', text: 'Combining asset information, system relationships, and operational data in one coordinated digital view.' },
      { title: 'Operational Status & Performance Visualization', text: 'Visualizing equipment conditions, measurements, and historical trends within the context of each asset.' },
      { title: 'Maintenance & Energy Analysis', text: 'Using equipment records and operational history to support maintenance planning and identify performance improvements.' },
      { title: 'BMS, SCADA & AI Integration', text: 'Connecting compatible monitoring systems and AI analytics to support anomaly detection and informed operational decisions.' },
    ],
    to: '/services/digital-twin',
    ctaLabel: 'Explore Digital Twin Solutions',
    cardAlt: 'Digital twin of the Investors-Ext sewage lifting station: a 3D model of the station surrounded by its live energy, pump and flow panels',
    // The strip shows the station dashboard; the large card plays the digital twin clip, which is 16:9, so it fills the card whole.
    background: images.solutionsApproachDashboard,
    video: images.homeServiceDigitalTwinVideo,
  },
  {
    id: 'robotics',
    title: 'Robotics',
    description: 'Connected robotic automation engineered to improve precision, throughput and workplace safety.',
    points: [
      { title: 'Interactive Virtual Assistant', text: 'Helping users navigate dashboards and access relevant facility information through a digital assistant.' },
      { title: 'Voice & Text Interaction', text: 'Enabling users to ask questions and request operational information through voice or text.' },
      { title: 'Operational Data Assistance', text: 'Presenting equipment status, alarms, and performance summaries from connected systems.' },
      { title: 'Integrated Platform Support', text: 'Connecting the assistant with compatible BMS, SCADA, and IoT platforms to support daily operational tasks.' },
    ],
    to: '/services/robotics-iot',
    ctaLabel: 'Explore Robotics Solutions',
    cardAlt: 'EMS AI assistant robot surrounded by holographic panels for live feeds, AI detections, incidents and camera health',
    // The strip shows the assistant image; the large card plays the robotics clip, which is 16:9, so it fills the card whole.
    background: images.homeServiceRobotics,
    video: images.homeServiceRoboticsVideo,
  },
  {
    id: 'mobile-applications',
    title: 'Mobile Applications',
    description: homeMobileApplicationService.description,
    points: [
      { title: 'Mobile Monitoring & Dashboards', text: 'Giving authorized teams mobile access to equipment status, operational data, and facility dashboards.' },
      { title: 'Alarms & Event Notifications', text: 'Keeping teams informed through configurable notifications for operational events and equipment alerts.' },
      { title: 'Maintenance & Work Order Management', text: 'Enabling teams to receive tasks, update work status, and document inspections and completed maintenance.' },
      { title: 'Connected Multi-Site Operations', text: 'Bringing selected BMS, SCADA, and IoT information from multiple facilities into one mobile interface.' },
    ],
    to: homeMobileApplicationService.to,
    ctaLabel: 'Explore Mobile App Solutions',
    cardAlt: 'EMS mobile application for a connected residential compound shown on a smartphone',
    // The strip shows the phone screen; the large card plays the app clip, which is 16:9, so it fills the card whole.
    background: images.parkLaneMobileApp,
    video: images.homeServiceMobileAppVideo,
  },
]

export const featuredPartners = partners.filter(partner => ['siemens', 'oracle'].includes(partner.id))
/** The heading over the partners' logos at the end of the page, and the line under it. */
export const partnersIntro = { title: 'Powered By', text: 'Advanced technologies behind our intelligent engineering solutions.' }

export const industryGroups: { id: string; title: string; image: string; description: string; to: string; video?: string }[] = [
  {
    id: 'towers',
    title: 'TOWERS',
    image: images.industryTowersDashboard,
    description: 'Intelligent building systems that coordinate comfort, safety, energy and vertical transportation.',
    to: '/industries/commercial-buildings',
  },
  {
    id: 'hospitals',
    title: 'HOSPITALS',
    image: images.suezMedicalComplex,
    description: 'Resilient, clinically safe infrastructure supporting uninterrupted patient care and critical operations.',
    to: '/industries/hospitals',
  },
  {
    id: 'malls',
    title: 'COMPOUNDS',
    image: images.industryMallsDashboard,
    description: 'Smart retail environments balancing visitor comfort, asset performance and energy efficiency.',
    to: '/industries/commercial-buildings',
  },
  {
    id: 'factories',
    title: 'FACTORIES',
    image: images.abdellatifJameelFactory,
    description: 'Integrated industrial automation, process visibility and energy control for efficient factory operations.',
    to: '/industries/industrial',
  },
  {
    id: 'water',
    title: 'WATER',
    image: images.industryWaterDashboard,
    description: 'Real-time automation, telemetry and energy control across treatment and distribution networks.',
    to: '/industries/water-systems',
  },
]

// ---------- Inside intelligent infrastructure: the scroll story through the 3D building ----------
export type StoryIcon = 'hvac' | 'lighting' | 'energy' | 'security' | 'monitoring' | 'climate' | 'access' | 'curtains' | 'pump' | 'water' | 'signal' | 'alert' | 'people' | 'air'

export interface StoryChapter {
  id: string
  title: string
  text: string
  /** The chapter's name on the rail beside the story; the opening has none. */
  rail?: string
}

/** A label pinned to a point of the model while its chapter is in view. Its readings are illustrative. */
export interface StoryCallout {
  id: string
  chapter: string
  anchor: string
  icon: StoryIcon
  title: string
  rows: [label: string, value: string][]
  /** Opens to the left of its point on wide screens, to clear a neighbour. */
  side?: 'left'
  alert?: boolean
  /** The one label of its chapter that phones show; the others would crowd a narrow screen. */
  phone?: boolean
}

/** In the order the building is explored. Each chapter is one resting view of the model (see InfrastructureStory). */
export const storyChapters: StoryChapter[] = [
  { id: 'intro', title: 'Inside Intelligent Infrastructure', text: 'Follow one connected building from the street to its digital twin: the systems EMS integrates, the sensors that report on them and the data that ties them together.' },
  { id: 'automation', rail: 'Smart Building Automation', title: 'Smart Building Automation', text: 'Climate, lighting, access and security on every floor, run from one building management platform.' },
  { id: 'infrastructure', rail: 'Connected Infrastructure', title: 'Connected Infrastructure', text: 'Pumps, tanks and the pipe network under the site report to the same supervisory control as the building above.' },
  { id: 'monitoring', rail: 'Intelligent Monitoring', title: 'Intelligent Monitoring', text: 'Sensors across the facade, the plant rooms and the roof report conditions the moment they change.' },
  { id: 'data', rail: 'Real-Time Data', title: 'Real-Time Data', text: 'Every reading travels over one data network, so load, occupancy and alarms are visible floor by floor as they happen.' },
  { id: 'predictive', rail: 'Predictive Intelligence', title: 'Predictive Intelligence', text: 'AI compares each system with its own history, flags the air handler that has started to drift and forecasts tomorrow’s demand.' },
  { id: 'twin', rail: 'Digital Twin', title: 'One Synchronized Digital Twin', text: 'The whole site mirrored in a navigable 3D model, connected to real equipment and live operations.' },
]

export const storyCallouts: StoryCallout[] = [
  { id: 'intro-ventilation', chapter: 'intro', anchor: 'sysHvac', icon: 'hvac', title: 'Ventilation', rows: [['Airflow', '1,250 CFM'], ['Status', 'Normal']], side: 'left' },
  { id: 'intro-temperature', chapter: 'intro', anchor: 'upperFloor', icon: 'climate', title: 'Temperature control', rows: [['Coolant', '7.2 °C'], ['Status', 'Normal']] },
  { id: 'intro-elevators', chapter: 'intro', anchor: 'midFloor', icon: 'access', title: 'Elevator control', rows: [['Elevators', '6 in service'], ['Status', 'Normal']] },
  { id: 'intro-energy', chapter: 'intro', anchor: 'sysEnergy', icon: 'energy', title: 'Energy', rows: [['Consumption', '247 kW'], ['Trend', '−8%']], side: 'left', phone: true },
  { id: 'automation-climate', chapter: 'automation', anchor: 'roomClimate', icon: 'climate', title: 'Climate control', rows: [['Set point', '22.5 °C']], phone: true },
  { id: 'automation-lighting', chapter: 'automation', anchor: 'roomLighting', icon: 'lighting', title: 'Lighting scene', rows: [['Daylight', '64%']], side: 'left' },
  { id: 'automation-curtains', chapter: 'automation', anchor: 'roomCurtains', icon: 'curtains', title: 'Smart curtains', rows: [['Close at', '17:30']] },
  { id: 'automation-access', chapter: 'automation', anchor: 'roomAccess', icon: 'access', title: 'Access control', rows: [['Doors locked', '4 of 4']], side: 'left' },
  { id: 'infrastructure-pumps', chapter: 'infrastructure', anchor: 'pumpStation', icon: 'pump', title: 'Pump station', rows: [['Running', '3 of 4'], ['Flow', '6,960 m³/h']], phone: true },
  { id: 'infrastructure-tank', chapter: 'infrastructure', anchor: 'tank', icon: 'water', title: 'Storage tank', rows: [['Level', '62%']] },
  { id: 'monitoring-gateway', chapter: 'monitoring', anchor: 'gateway', icon: 'signal', title: 'IoT gateway', rows: [['Sensors online', '96'], ['Protocols', 'BACnet, Modbus']], phone: true },
  { id: 'monitoring-air', chapter: 'monitoring', anchor: 'midFloor', icon: 'air', title: 'Air quality, floor 8', rows: [['CO₂', '620 ppm']] },
  { id: 'data-upper', chapter: 'data', anchor: 'upperFloor', icon: 'people', title: 'Floors 10 to 14', rows: [['Occupancy', '38%']] },
  { id: 'data-mid', chapter: 'data', anchor: 'midFloor', icon: 'people', title: 'Floors 5 to 9', rows: [['Occupancy', '81%']], phone: true },
  { id: 'data-podium', chapter: 'data', anchor: 'entrance', icon: 'monitoring', title: 'Podium', rows: [['Alarms', 'None']], side: 'left' },
  { id: 'predictive-ahu', chapter: 'predictive', anchor: 'anomalyFloor', icon: 'alert', title: 'Floor 7 air handler', rows: [['Fan current', '+14% vs normal'], ['Action', 'Inspect this week']], alert: true, phone: true },
]

// ---------- The second section of the Home page: the chapter film around and through the tower, one gesture per chapter ----------
/**
 * One chapter of the film. The camera rests on one view per chapter and a gesture flies it to the next (CinematicTowerHero).
 *
 * The chapters' pictures come from the film cut by scripts/tower-film/build.mjs, which fixes where each chapter rests and how long the
 * camera takes to reach it, and lists both in towerFilm.json (read through components/towerFilm.ts). The two are joined by position and
 * checked by id. The first is the arrival at the tower, the last the closing view, the six between them the services.
 */
/** A service's text, which comes in beside its scene as the camera lands there. */
export interface TowerChapterCopy {
  /** The heading's first line, in white, and its second, in the same type in blue under it, as in a magazine title. */
  title: string
  accent: string
  /** What EMS covers in the service, as its own page and the platform describe it: five short points, each with a check. */
  points: string[]
  /** Where the service's link leads, and the words on it. */
  to: string
  cta: string
  /**
   * The stretch of the film, in its seconds (24 fps, as towerFilm.json counts them), over which the scene can be recognised. As the
   * camera flies in, from either side, the label comes in once the film is inside this stretch (and the camera is within TEXT_LEAD of
   * settling) and the rest of the text follows line by line, the last landing as the camera settles. It goes as the camera leaves.
   */
  scene: [from: number, to: number]
  /** Where the text stands on wide screens, in the free space at the left of the scene. */
  align: 'top' | 'center' | 'bottom'
}

export interface TowerChapter {
  id: string
  /** What the view shows: it names the chapter for screen readers and over a service's text (its full name). */
  label: string
  /** The service's name on its button in the index along the foot of the film; the opening and the closing views have none. */
  rail?: string
  copy?: TowerChapterCopy
  layout: {
    /** The subject of the scene, as a share of the picture's width and height: the film is cropped around it where the screen's shape is not the film's. */
    focus: [x: number, y: number]
  }
}

/**
 * The words over the opening view, at the left of the tower: what the section is, the sectors it serves (named with their icons, from
 * the Solutions page's own list, and not links), and how to go through it. The label is set in capitals by Home.css; the headline as a
 * service's, its second line in blue.
 */
export const towerIntro = {
  label: 'Our Solutions',
  title: 'Artificial Intelligence.',
  accent: 'At Every Level.',
  text: 'Integrated technologies for smarter buildings, connected infrastructure and intelligent operations.',
  sectorsLabel: 'Sectors',
  sectors: sectors.map(({ id, name, icon }) => ({ id, name, icon })),
  hint: 'Select a solution below to explore.',
}

/**
 * The way past the tower film, for a visitor who would rather go on: a button at the far right of the film's foot (under the navigation
 * where the index leaves no room beside it), from the moment the film has arrived. It leads to the section after the film, by the name
 * that section gives itself; where room is short the button shows that name and the arrow only, and still reads the whole label out.
 */
export const towerSkip = { lead: 'Explore', name: 'Sectors', to: '#home-case-studies' }

const exploreSolution = 'Explore Solution'

export const towerChapters: TowerChapter[] = [
  { id: 'intro', label: 'The smart tower at dusk', layout: { focus: [.5, .35] } },
  // The facade opens on the cutaway of the whole building, which the camera passes without stopping, with no text over it, on its way up
  // to the rooftop plant, where the text comes in.
  {
    id: 'bms', label: 'Building Management Systems', rail: 'BMS', layout: { focus: [.68, .45] },
    copy: {
      title: 'Intelligent Buildings.', accent: 'Smarter Performance.',
      points: [
        'Centralized monitoring & control', 'HVAC, lighting & power automation', 'Security & life-safety integration', 'Real-time energy optimization',
        'Advanced analytics & Digital Twin integration',
      ],
      to: '/services/building-management', cta: exploreSolution, scene: [2.4, 12.4], align: 'center',
    },
  },
  // Down into the pump room.
  {
    id: 'scada', label: 'SCADA', rail: 'SCADA', layout: { focus: [.61, .5] },
    copy: {
      title: 'Critical Infrastructure.', accent: 'Connected.',
      points: [
        'Real-time supervisory control & alarms', 'Pumping stations & wastewater networks', 'PLC controllers & industrial networks',
        'Electricity rooms & irrigation control', 'Centralized multi-station operations',
      ],
      to: '/services/scada', cta: exploreSolution, scene: [12.9, 16.9], align: 'center',
    },
  },
  // Through the wall into the data hall.
  {
    id: 'data-center', label: 'Data Center', rail: 'Data Center', layout: { focus: [.58, .5] },
    copy: {
      title: 'Digital Infrastructure.', accent: 'Always On.',
      points: [
        'DCIM & BMS integration', 'Power quality monitoring', 'Precision cooling control', 'Fire suppression integration',
        'Always-on resilience engineering',
      ],
      to: '/industries/data-centers', cta: exploreSolution, scene: [17.9, 21.1], align: 'center',
    },
  },
  // Out through the glass and up to the connected apartment.
  {
    id: 'iot', label: 'Internet of Things', rail: 'IoT', layout: { focus: [.57, .5] },
    copy: {
      title: 'Every Device.', accent: 'Connected.',
      points: [
        'Connected assets & sensors', 'Device management & data collection', 'Remote status monitoring & alerts', 'Live dashboards & trends',
        'Integration with BMS & SCADA',
      ],
      to: '/services/iot', cta: exploreSolution, scene: [22.4, 26.3], align: 'center',
    },
  },
  // Around the tower to the AI floors on its far side (they come into view at film 31.1 s) and into the AI control room. The scene ends as
  // the camera backs out through the room's glass (film 38.0 s), before the digital twin can be seen, so the two chapters' text never
  // shares the screen. It stands low at the left, over the room's dark flank and floor, clear of the screens.
  {
    id: 'ai', label: 'Artificial Intelligence', rail: 'AI', layout: { focus: [.56, .5] },
    copy: {
      title: 'Predictive Intelligence.', accent: 'Before It Happens.',
      points: [
        'Predictive maintenance & fault detection', 'Energy consumption analysis', 'Operational anomaly detection',
        'Cost & performance optimization', 'Analytics across BMS & SCADA data',
      ],
      to: '/services/artificial-intelligence', cta: exploreSolution, scene: [31.1, 38], align: 'bottom',
    },
  },
  // Out of the control room, over the roof and back to the whole tower, now showing its digital twin: recognisable from film 39.0 s.
  {
    id: 'twin', label: 'Digital Twin', rail: 'Digital Twin', layout: { focus: [.5, .37] },
    copy: {
      title: 'One Unified', accent: 'Digital Ecosystem.',
      points: [
        'Live 3D view of every asset', 'Real-time performance monitoring', 'Operational simulation', 'Remote system insight',
        'Maintenance & energy planning',
      ],
      to: '/services/digital-twin', cta: exploreSolution, scene: [39, 47.2], align: 'center',
    },
  },
  // The twin fades and the original tower stands as it did on arrival; the next gesture carries the page on to the projects.
  { id: 'future', label: 'The smart tower, as it stands', layout: { focus: [.5, .35] } },
]

/**
 * The tower in the opening view, as shares of the film's height: where its crown is and where the ground at its foot ends. On wide
 * screens the opening picture stands back just far enough to show the tower whole, from the crown, clear of the navigation, to the ground.
 */
export const towerMaster = { top: .07, ground: .93 }
