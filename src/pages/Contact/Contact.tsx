import { useLayoutEffect, useRef } from 'react'
import { usePageMeta } from '../../hooks/usePageMeta'
import './Contact.css'
import { pageMeta } from './Contact.data'
import { createContactMotion } from './components/contactMotion'
import EnquirySection from './components/EnquirySection'
import HeroSection from './components/HeroSection'
import OfficesSection from './components/OfficesSection'
import PresenceSection from './components/PresenceSection'

export default function Contact() {
  usePageMeta(pageMeta)
  const page = useRef<HTMLDivElement>(null)
  // Before the first paint, so that nothing is seen in place before its entrance begins.
  useLayoutEffect(() => page.current ? createContactMotion(page.current) : undefined, [])

  return (
    <div ref={page} className="contact-page">
      <HeroSection />
      <PresenceSection />
      <OfficesSection />
      <EnquirySection />
    </div>
  )
}
