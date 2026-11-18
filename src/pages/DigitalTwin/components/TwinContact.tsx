import AppButton from '../../../components/common/AppButton'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'

/** The service page's closing invitation, with its two routes to the contact page. */
export default function TwinContact() {
  return (
    <section className="twin-contact" aria-labelledby="twin-contact-title">
      <Container>
        <Reveal>
          <h2 id="twin-contact-title" className="twin-section-title">Ready to engineer your next system?</h2>
          <p className="twin-body">Talk with our specialists about requirements, constraints, timelines, and the right path forward.</p>
          <div className="twin-actions">
            <AppButton to="/contact">Request Consultation</AppButton>
            <AppButton variant="outline" to="/contact">Talk to an Engineer</AppButton>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
