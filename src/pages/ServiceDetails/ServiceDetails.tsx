import PageBackground from '../../components/common/PageBackground'
import ServiceHero from '../../components/ui/ServiceHero'
import ArchitectureSection from './components/ArchitectureSection'
import CapabilitiesSection from './components/CapabilitiesSection'
import ContactSection from './components/ContactSection'
import GallerySection from './components/GallerySection'
import IndustriesSection from './components/IndustriesSection'
import OverviewSection from './components/OverviewSection'
import ProcessSection from './components/ProcessSection'
import RelatedWorkSection from './components/RelatedWorkSection'
import TrustSection from './components/TrustSection'
import { hiddenServiceSections, projectByService, relatedWorkOverrides, serviceHeroes, type ServiceSectionId } from './ServiceDetails.data'

import { Navigate, useParams } from 'react-router-dom'
import { projects } from '../../data/projects'
import { services } from '../../data/services'

export default function ServiceDetails() {
  const { serviceId } = useParams()
  const service = services.find((item) => item.id === serviceId)
  const hero = service && serviceHeroes[service.id]
  if (!service || !hero) return <Navigate to="/solutions" replace />
  const relatedProject = projects.find(project => project.id === projectByService[service.id]) || projects[0]
  const relatedServices = services.filter(item => item.id !== service.id).slice(0, 3)
  const architecture = [service.capabilities[0], 'Controllers & gateways', service.label, 'ZETA platform', 'Operations dashboard']
  const shows = (section: ServiceSectionId) => !hiddenServiceSections[service.id]?.includes(section)

  return (
    <div className="service-detail-page engineering-page-background overflow-hidden text-white">
      <PageBackground />
      <ServiceHero content={hero} titleId="service-title" next="service-overview" />

      <OverviewSection service={service} />

      <CapabilitiesSection service={service} />

      {shows('architecture') && <ArchitectureSection architecture={architecture} />}

      {shows('industries') && <IndustriesSection />}

      <ProcessSection />

      {shows('gallery') && <GallerySection service={service} />}

      {shows('trust') && <TrustSection />}

      <RelatedWorkSection relatedProject={relatedProject} relatedServices={relatedServices} moreServices={shows('more-services')} picture={relatedWorkOverrides[service.id]} />

      <ContactSection service={service} />
    </div>
  )
}
