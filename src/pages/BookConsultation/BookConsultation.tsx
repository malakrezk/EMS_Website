import '../../components/booking/Booking.css'
import { usePageMeta } from '../../hooks/usePageMeta'
import './BookConsultation.css'
import { pageMeta } from './BookConsultation.data'
import BookingForm from './components/BookingForm'
import HeroSection from './components/HeroSection'

/** Book a Consultation: a short opening, then the request itself, as one form. */
export default function BookConsultation() {
  usePageMeta(pageMeta)
  return (
    <div className="booking-page">
      <HeroSection />
      <BookingForm />
    </div>
  )
}
