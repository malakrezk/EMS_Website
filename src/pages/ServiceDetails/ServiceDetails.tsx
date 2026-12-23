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
import TechnologySection from './components/TechnologySection'
import TrustSection from './components/TrustSection'
import { projectByService, serviceHeroes } from './ServiceDetails.data'

import { Navigate, useParams } from 'react-router-dom'
import { projects } from '../../data/projects'
import { services } from '../../data/services'

export default function ServiceDetails() {
  const { serviceId } = useParams()
  const service = services.find((item) => item.id === serviceId)
  const hero = service && serviceHeroes[service.id]
  if (!service || !hero) return <Navigate to="/services" replace />
  const relatedProject = projects.find(project => project.id === projectByService[service.id]) || projects[0]
  const relatedServices = services.filter(item => item.id !== service.id).slice(0, 3)
  const architecture = [service.capabilities[0], 'Controllers & gateways', service.label, 'ZETA platform', 'Operations dashboard']

  return (
    <div className="service-detail-page engineering-page-background overflow-hidden text-white">
      <PageBackground />
      <ServiceHero content={hero} titleId="service-title" next="service-overview" />

      <OverviewSection service={service} />

      <CapabilitiesSection service={service} />

      <ArchitectureSection architecture={architecture} />

      <TechnologySection />

      <IndustriesSection />

      <ProcessSection />

      <GallerySection service={service} />

      <TrustSection />

      <RelatedWorkSection relatedProject={relatedProject} relatedServices={relatedServices} />

      <ContactSection service={service} />
    </div>
  )
}
