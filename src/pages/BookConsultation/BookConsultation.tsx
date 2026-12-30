import '../../components/booking/Booking.css'
import { usePageMeta } from '../../hooks/usePageMeta'
import './BookConsultation.css'
import { pageMeta } from './BookConsultation.data'
import BookingFlow from './components/BookingFlow'
import HeroSection from './components/HeroSection'

/** Book a Consultation: a short opening, then the request itself, in four steps. */
export default function BookConsultation() {
  usePageMeta(pageMeta)
  return (
    <div className="booking-page">
      <HeroSection />
      <BookingFlow />
    </div>
  )
}
