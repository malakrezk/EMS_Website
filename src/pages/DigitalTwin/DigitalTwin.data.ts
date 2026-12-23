import { images } from '../../constants/images'
import type { ServiceHeroText } from '../../types/content.types'

/** Which systems a chapter of the story switches on in the 3D twin. */
export type TwinLayer = 'intro' | 'copy' | 'bms' | 'scada' | 'iot' | 'ai' | 'monitor' | 'predict' | 'ems'

/** The opening chapter: the page's opening words, set over the twin the way every service page opens (ServiceHeroCopy). */
interface TwinOpening {
  id: 'intro'
  hero: ServiceHeroText
  rail?: undefined
}

/** A stop of the camera, with its heading and text. */
interface TwinStop {
  id: Exclude<TwinLayer, 'intro'>
  /** Short name for the chapter rail; chapters without one are not listed there. */
  rail?: string
  title: string
  text: string
}

export type TwinChapter = TwinOpening | TwinStop

/**
 * The scroll story, in order. Each chapter is one stop of the camera around the twin; the model changes between stops.
 * The first and last chapters carry the page's opening and closing actions.
 */
export const twinChapters: TwinChapter[] = [
  {
    id: 'intro',
    // In the layout of the Digital Twin text in the Home page's tower film.
    hero: {
      label: 'Digital Twin',
      title: 'One Unified',
      accent: 'Digital Ecosystem.',
      points: [
        'Live 3D view of every asset', 'Real-time performance monitoring', 'Operational simulation', 'Remote system insight',
        'Maintenance & energy planning',
      ],
    },
  },
  {
    id: 'copy',
    title: 'A living copy of every system',
    text: 'The platform links a digital world to physical devices, so teams can understand systems remotely, simulate conditions and improve operations and maintenance.',
  },
  {
    id: 'bms',
    rail: 'BMS',
    title: 'BMS, one view of every floor',
    text: 'Open any floor of the twin and its rooms are live: climate, lighting, curtains, access and security, each run from one building management system.',
  },
  {
    id: 'scada',
    rail: 'SCADA',
    title: 'SCADA, the network made visible',
    text: 'Pumps, tanks and pipe networks join the same model, the way the EMS twin of the Investors-Ext lifting station shows energy, pumps and flow side by side.',
  },
  {
    id: 'iot',
    rail: 'IoT',
    title: 'IoT, every sensor in its room',
    text: 'Connected sensors and meters are pinned to the rooms and equipment they measure, so a reading always arrives with its place.',
  },
  {
    id: 'ai',
    rail: 'AI',
    title: 'AI, faults flagged early',
    text: 'AI compares each system with its own history and points to the one floor, pump or air handler that has started to behave differently.',
  },
  {
    id: 'monitor',
    rail: 'Real-time monitoring',
    title: 'Real-time monitoring, floor by floor',
    text: 'Occupancy, temperature and energy update on the model itself, so the control room and the site team read the same building.',
  },
  {
    id: 'predict',
    rail: 'Predictive analytics',
    title: 'Predictive analytics: tomorrow, today',
    text: 'Run a schedule, a season or a failure on the twin before it happens, and plan maintenance and energy from what the model predicts.',
  },
  {
    id: 'ems',
    title: 'Engineering Management Systems',
    text: 'Since 2016, EMS has engineered the systems behind buildings and infrastructure across Egypt, Saudi Arabia and Oman, and connects them on its ZETA platform.',
  },
]

/** The icon in a label's badge. */
export type TwinIcon = 'hvac' | 'energy' | 'monitoring' | 'security' | 'lighting' | 'curtains' | 'climate' | 'access' | 'pump' | 'water' | 'signal' | 'alert' | 'people' | 'air'

/** Labels pinned to points of the model; each shows while its chapter is on screen. Readings are sample values for the illustrative building. */
export interface TwinCallout {
  id: string
  chapter: TwinLayer
  /** Name of the anchor point in the 3D scene. */
  anchor: string
  icon: TwinIcon
  title: string
  text: string
  /** Height of the stem from the point to the badge, in pixels, to stagger labels that would overlap. Defaults to 46. */
  stem?: number
  /** Opens the label to the left of its badge on wide screens, where it would run into a neighbour. */
  side?: 'left'
  /** Shows the icon and the name only, where several labels share a close view. */
  compact?: boolean
  /** Shown in the warning colour, for the anomaly. */
  alert?: boolean
}

export const twinCallouts: TwinCallout[] = [
  // The building and the systems it runs, as the real tower first appears.
  { id: 'sys-hvac', chapter: 'copy', anchor: 'sysHvac', icon: 'hvac', title: 'HVAC', text: 'Climate control and air quality management', stem: 40 },
  { id: 'sys-lighting', chapter: 'copy', anchor: 'sysLighting', icon: 'lighting', title: 'Lighting', text: 'Intelligent lighting control and optimisation', stem: 30 },
  { id: 'sys-energy', chapter: 'copy', anchor: 'sysEnergy', icon: 'energy', title: 'Energy', text: 'Real-time monitoring and energy management', stem: 26, side: 'left' },
  { id: 'sys-security', chapter: 'copy', anchor: 'sysSecurity', icon: 'security', title: 'Security', text: 'Integrated security and access control', stem: 34, side: 'left' },
  { id: 'sys-monitoring', chapter: 'copy', anchor: 'sysMonitoring', icon: 'monitoring', title: 'Central monitoring', text: 'Unified control and operational visibility', stem: 24, side: 'left' },
  // The floor the BMS chapter opens up, room by room.
  { id: 'bms-security', chapter: 'bms', anchor: 'roomSecurity', icon: 'security', title: 'Security', text: 'CCTV and intrusion alarms', compact: true },
  { id: 'bms-lighting', chapter: 'bms', anchor: 'roomLighting', icon: 'lighting', title: 'Smart lighting', text: 'Scenes by room and daylight', stem: 110, side: 'left', compact: true },
  { id: 'bms-curtains', chapter: 'bms', anchor: 'roomCurtains', icon: 'curtains', title: 'Smart curtains', text: 'Open and close on schedule', stem: 24, compact: true },
  { id: 'bms-climate', chapter: 'bms', anchor: 'roomClimate', icon: 'climate', title: 'Climate control', text: 'Each room at its own set point', stem: 70, compact: true },
  { id: 'bms-access', chapter: 'bms', anchor: 'roomAccess', icon: 'access', title: 'Smart access', text: 'Doors opened by credential', stem: 20, compact: true },
  { id: 'scada-pumps', chapter: 'scada', anchor: 'pumpStation', icon: 'pump', title: 'Pump station', text: 'Pumps, run hours and alarms' },
  { id: 'scada-tank', chapter: 'scada', anchor: 'tank', icon: 'water', title: 'Storage tank', text: 'Level and flow, live' },
  { id: 'iot-gateway', chapter: 'iot', anchor: 'gateway', icon: 'signal', title: 'Gateway', text: 'Sensors report over BACnet, Modbus and OPC UA' },
  { id: 'ai-anomaly', chapter: 'ai', anchor: 'anomalyFloor', icon: 'alert', title: 'Floor 7 air handler', text: 'Drifting from its normal pattern', alert: true },
  { id: 'monitor-top', chapter: 'monitor', anchor: 'upperFloor', icon: 'people', title: 'Floors 10 to 14', text: 'Occupancy 38%' },
  { id: 'monitor-mid', chapter: 'monitor', anchor: 'midFloor', icon: 'people', title: 'Floors 5 to 9', text: 'Occupancy 81%' },
  { id: 'monitor-podium', chapter: 'monitor', anchor: 'entrance', icon: 'air', title: 'Podium', text: 'Air quality good' },
]

/** The predictive chapter scrubs through these moments as it is scrolled. */
export const forecastMoments = ['Now', 'In 6 hours', 'Tomorrow', 'Next week']

/** The four capabilities from the platform's description, each shown with an EMS twin of its own. */
export interface TwinExhibit {
  title: string
  text: string
  media: { kind: 'image'; src: string; alt: string; position?: string; ratio?: string } | { kind: 'video'; src: string; poster: string; label: string }
  caption: string
}

export const twinExhibits: TwinExhibit[] = [
  {
    title: 'Live 3D context',
    text: 'Move through the facility in 3D, with every asset tied to its live status, so a fault is seen where it happens rather than read off a list.',
    media: { kind: 'image', src: images.bmsControlHub, alt: 'A smart office building at night with its HVAC, lighting, energy, security and central monitoring systems traced to their places in the building' },
    caption: 'Every building system on one live model',
  },
  {
    title: 'Remote understanding',
    text: 'Engineers off site see what the people standing in the plant room see: the same model, the same readings, the same alarms.',
    media: { kind: 'image', src: images.serviceDigitalTwinDashboard, alt: 'The EMS Station 5 dashboard on a showroom screen: energy, electrical and pump panels around a 3D model of the station' },
    caption: 'Station 5 operations dashboard',
  },
  {
    title: 'Operational simulation',
    text: 'Test a schedule, a set point or a failure on the twin first, and change the real system only once the model shows the result.',
    media: { kind: 'video', src: images.homeServiceDigitalTwinVideo, poster: images.solutionsApproachDashboard, label: 'EMS digital twin in motion' },
    caption: 'An EMS digital twin in motion',
  },
  {
    title: 'Maintenance support',
    text: 'Each pump, panel and air handler opens with its history, run hours and open work, so maintenance is planned from facts.',
    media: { kind: 'image', src: images.twinAiCommandCenter, ratio: '2 / 1', alt: 'AI command centre dashboard: operational insights, trend analytics, event classification and predictive maintenance for HVAC, elevators, generator and fire systems' },
    caption: 'Predictive maintenance from live equipment data',
  },
]

/** The large picture that opens the exhibits: a lit office tower with its systems shown where they run. */
export const twinShowcase = {
  src: images.twinBuildingPhotoreal,
  alt: 'A glass office tower at dusk, every floor lit, with panels for lighting, energy, security access and elevator control pointing to the systems inside it',
  caption: 'A building and its systems, seen as one',
}

/** How live data travels from the equipment to the model. */
export const twinDataPath = [
  { title: 'Equipment and sensors', text: 'Chillers, pumps, panels and meters in the field.' },
  { title: 'Controllers and gateways', text: 'PLCs and gateways collect each signal.' },
  { title: '3D operations', text: 'Signals are bound to their place in the model.' },
  { title: 'ZETA platform', text: 'One data layer for every site and system.' },
  { title: 'Operations dashboard', text: 'Teams act on the live twin.' },
]

export const twinProtocols = 'Works with BACnet, Modbus and OPC UA, alongside BMS, SCADA, IoT and AI.'

/** EMS delivery, from the first meeting to the years after handover. */
export const twinDelivery = [
  { title: 'Consultation', text: 'We walk the site and agree what the twin must answer.' },
  { title: 'System design', text: 'Points, protocols and the model’s level of detail are fixed.' },
  { title: 'Engineering', text: 'Controllers, integration and the 3D model are built together.' },
  { title: 'Installation', text: 'Field devices and gateways go in with minimal disruption.' },
  { title: 'Commissioning', text: 'Every live point is tested against the model.' },
  { title: 'Lifecycle support', text: 'The twin is kept true as the building changes.' },
]

export const twinIndustries = ['Oil & Gas', 'Commercial Buildings', 'Hospitals', 'Factories', 'Airports', 'Utilities', 'Water Treatment', 'Data Centers']

export const twinMeta = {
  title: 'Digital Twin | EMS Engineering Management Systems',
  description: 'Explore EMS digital twins: a live 3D model of your building or plant connected to BMS, SCADA, IoT and AI, for real-time monitoring and predictive analytics.',
  url: 'https://www.ems-me.com/services/digital-twin',
}
