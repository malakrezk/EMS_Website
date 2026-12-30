import { useLayoutEffect, useRef } from 'react'
import PageBackground from '../../components/common/PageBackground'
import { usePageMeta } from '../../hooks/usePageMeta'
import './Contact.css'
import { pageMeta } from './Contact.data'
import { createContactMotion } from './components/contactMotion'
import EnquirySection from './components/EnquirySection'
import HeroSection from './components/HeroSection'
import PresenceSection from './components/PresenceSection'

export default function Contact() {
  usePageMeta(pageMeta)
  const page = useRef<HTMLDivElement>(null)
  // Before the first paint, so that nothing is seen in place before its entrance begins.
  useLayoutEffect(() => page.current ? createContactMotion(page.current) : undefined, [])

  return (
    <div ref={page} className="contact-page engineering-page-background">
      {/* The site's shared background, the one the About, Solutions and Products pages stand on. */}
      <PageBackground />
      <HeroSection />
      <PresenceSection />
      <EnquirySection />
    </div>
  )
}
