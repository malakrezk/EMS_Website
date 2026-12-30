import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import { contactEmail, enquiry, sectionIds } from '../Contact.data'
import ContactHeading from './ContactHeading'
import EnquiryForm from './EnquiryForm'

/** "Let's Build Something Intelligent": what to tell EMS, beside the form that sends it. */
export default function EnquirySection() {
  const { image } = enquiry
  return (
    <section id={sectionIds.enquiry} className="contact-section contact-enquiry" aria-labelledby="contact-enquiry-title">
      <Container className="contact-enquiry-grid">
        <div className="contact-enquiry-intro">
          <ContactHeading id="contact-enquiry-title" eyebrow={enquiry.eyebrow} titleLines={enquiry.titleLines} />
          <p className="contact-copy contact-enquiry-text" data-reveal="up">{enquiry.text}</p>
          <p className="contact-enquiry-email" data-reveal="up">{enquiry.emailNote} <a href={`mailto:${contactEmail}`}>{contactEmail}</a></p>
          <p className="contact-enquiry-email" data-reveal="up">{enquiry.bookingNote.before} <Link to={enquiry.bookingNote.to}>{enquiry.bookingNote.label}</Link></p>
          <figure className="contact-enquiry-figure" data-reveal="mask">
            <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
          </figure>
        </div>

        <div className="contact-enquiry-panel" data-reveal="up">
          <EnquiryForm />
        </div>
      </Container>
    </section>
  )
}
