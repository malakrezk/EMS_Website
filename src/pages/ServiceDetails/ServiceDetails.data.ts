import { images } from '../../constants/images'
import type { ServiceHeroContent } from '../../types/content.types'
import { filmStill } from '../../utils/filmStill'
import type { IconType } from 'react-icons'
import {
  HiOutlineCheckBadge, HiOutlineClock,
  HiOutlineShieldCheck, HiOutlineUserGroup
} from 'react-icons/hi2'

export const process = ['Consultation', 'System Design', 'Engineering', 'Installation', 'Commissioning', 'Lifecycle Support']

export const industries = ['Oil & Gas', 'Commercial Buildings', 'Hospitals', 'Factories', 'Airports', 'Utilities', 'Water Treatment', 'Data Centers']

export const gallery = [
  'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=1200&q=80',
]

export const proof: [IconType, string, string][] = [
  [HiOutlineUserGroup, 'Specialist Engineers', 'Multidisciplinary teams with deep field and control-room experience.'],
  [HiOutlineCheckBadge, 'Certified Delivery', 'Quality-controlled engineering aligned with international standards.'],
  [HiOutlineClock, 'Lifecycle Support', 'Technical assistance structured around the system lifecycle.'],
  [HiOutlineShieldCheck, 'Built for Reliability', 'Secure, resilient architectures designed for critical operations.'],
]

export const reveal = { hidden: { opacity: 0, y: 28 }, show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: .65, delay: i * .08, ease: [0.22, 1, 0.36, 1] } }) }

export const projectByService: Record<string, string> = {
  'building-management': 'zia-building-complex',
  scada: 'industrial-scada-system',
  iot: 'water-treatment-plant-automation',
  'artificial-intelligence': 'water-treatment-plant-automation',
  'digital-twin': 'data-center-operations',
  'robotics-iot': 'industrial-scada-system',
}

/** Sections of the shared service page a service goes without. */
export type ServiceSectionId = 'architecture' | 'industries' | 'gallery' | 'trust' | 'more-services'
export const hiddenServiceSections: Partial<Record<string, ServiceSectionId[]>> = {
  scada: ['architecture', 'industries', 'gallery', 'trust', 'more-services'],
}

export const overviewStats: [string, string][] = [['Unified', 'Visibility'], ['Live', 'System data'], ['Connected', 'Operations']]

/** A picture a service shows in place of the shared one. `position` sets where it is cropped. */
export interface ServicePicture { image: string; alt: string; position?: string }

/** Per-service overview pictures; other services show the shared engineering photo. */
export const overviewOverrides: Partial<Record<string, ServicePicture>> = {
  scada: { image: images.serviceScadaStationDashboard, alt: 'EMS SCADA dashboard for the Choueifat sewage lifting station: its valves, sump levels and pumps around a 3D model of the site' },
  'robotics-iot': { image: images.serviceRoboticsCommandHub, alt: 'EMS AI robotics assistant surrounded by dashboards, a live factory feed and robotic arm schematics', position: 'center 22%' },
}

/** Per-service pictures for the related project under See it in action; other services show the project's own photo. */
export const relatedWorkOverrides: Partial<Record<string, ServicePicture>> = {
  scada: { image: images.serviceScadaGeneratorDashboard, alt: 'EMS SCADA dashboard for the Choueifat station generator room: electrical parameters, fleet status and fuel tanks around a 3D model of the generator' },
}

/**
 * Each service's opening, in the layout of its text in the Home page's tower film and, where the film has the service, over the same scene.
 * Services with a page of their own (BMS, IoT, Digital Twin) open there.
 */
export const serviceHeroes: Partial<Record<string, ServiceHeroContent>> = {
  scada: {
    label: 'Supervisory Control & Data Acquisition',
    title: 'Critical Infrastructure.',
    accent: 'Connected.',
    points: [
      'Real-time supervisory control & alarms', 'Pumping stations & wastewater networks', 'PLC controllers & industrial networks',
      'Electricity rooms & irrigation control', 'Centralized multi-station operations',
    ],
    crumb: 'SCADA',
    image: filmStill(
      [images.serviceHeroScadaSd, images.serviceHeroScadaHd, images.serviceHeroScadaQhd],
      'A pump room with blue water and red fire pumps, their control panels linked by glowing lines', '61% 50%',
    ),
  },
  'artificial-intelligence': {
    label: 'Artificial Intelligence',
    title: 'Predictive Intelligence.',
    accent: 'Before It Happens.',
    points: [
      'Predictive maintenance & fault detection', 'Energy consumption analysis', 'Operational anomaly detection', 'Cost & performance optimization',
      'Analytics across BMS & SCADA data',
    ],
    crumb: 'AI',
    image: filmStill(
      [images.serviceHeroAiSd, images.serviceHeroAiHd, images.serviceHeroAiQhd],
      'An AI control room: a wall of screens with a 3D model of the tower, thermal views and live readings over an operator desk', '56% 50%',
    ),
  },
  // The film has no robotics scene: the page keeps its own picture, the assistant at the centre of its panels.
  'robotics-iot': {
    label: 'Robotics & IoT',
    title: 'Intelligent Robotics.',
    accent: 'Automated Operations.',
    points: [
      'Interactive virtual assistant', 'Voice & text interaction', 'Automated cleaning & building inspection', 'Internal transport of items',
      'Integration with BMS, SCADA & IoT',
    ],
    crumb: 'Robotics',
    image: {
      src: images.serviceRoboticsHero, width: 1916, height: 821, focus: '50% 40%', place: 'right',
      alt: 'The EMS AI assistant, a robot at the centre of holographic panels for dashboards, live feeds, detections and incidents',
    },
  },
}
