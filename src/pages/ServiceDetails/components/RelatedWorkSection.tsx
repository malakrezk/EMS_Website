import {
  HiOutlineArrowRight
} from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import type { Project, Service } from '../../../types/content.types'
import type { ServicePicture } from '../ServiceDetails.data'

interface RelatedWorkSectionProps {
  relatedProject: Project
  relatedServices: Service[]
  /** The row of other services under the project; on unless a service's page leaves it out. */
  moreServices?: boolean
  /** A picture of the service's own work to show in place of the project's photo. */
  picture?: ServicePicture
}
export default function RelatedWorkSection({ relatedProject, relatedServices, moreServices = true, picture }: RelatedWorkSectionProps) {
  return (
    <section className="section-padding"><Container className=""><p className="eyebrow">See it in action</p><div className="group relative mt-8 min-h-[480px] overflow-hidden rounded-[1.4rem] border border-white/10"><img src={picture?.image ?? relatedProject.image} alt={picture?.alt ?? ''} className="absolute inset-0 h-full w-full object-cover transition duration-1000 group-hover:scale-105" style={{ objectPosition: picture?.position }} /><div className="absolute inset-0 bg-gradient-to-t from-paint-navy from-20% via-paint-navy/75 via-55% to-transparent to-85%" /><div className="absolute inset-x-0 bottom-0 p-6 sm:p-9"><p className="font-mono text-[10px] uppercase tracking-[.22em] text-cyan-300">Related project / {relatedProject.industry}</p><h2 className="type-section-title mt-4 max-w-3xl font-serif">{relatedProject.name}</h2><p className="type-body mt-4 max-w-xl text-slate-300">{relatedProject.description}</p><AppButton variant="outline" to="/contact" className="mt-6">Discuss your project <HiOutlineArrowRight /></AppButton></div></div>{moreServices && <><div className="mt-14 flex items-end justify-between gap-6"><div><p className="eyebrow">Explore more services</p><h2 className="type-subheading mt-4 font-serif">Continue through the system.</h2></div><Link to="/solutions" className="touch-target hidden text-xs font-semibold text-cyan-300 sm:inline-flex">All solutions <HiOutlineArrowRight className="ml-2" /></Link></div><div className="mt-7 grid gap-4 md:grid-cols-3">{relatedServices.map((item, i) => { const RelatedIcon = item.icon; return <Link key={item.id} to={`/services/${item.id}`} className="group rounded-xl border border-white/10 bg-paint-panel p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/45"><span className="font-mono text-[10px] text-cyan-300">0{i + 1}</span><RelatedIcon className="mt-5 h-6 w-6 text-cyan-300" /><h3 className="type-card-title mt-5 font-serif">{item.title}</h3><span className="mt-5 inline-flex items-center gap-2 text-xs text-slate-300 transition group-hover:gap-3 group-hover:text-cyan-200">Explore <HiOutlineArrowRight /></span></Link> })}</div></>}</Container></section>
  )
}
