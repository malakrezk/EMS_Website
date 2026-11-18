import { HiOutlineArrowUpRight } from 'react-icons/hi2'
import { Link } from 'react-router-dom'
import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { projects } from '../../../data/projects'
import { projectByService } from '../../ServiceDetails/ServiceDetails.data'
import { twinIndustries } from '../DigitalTwin.data'

/** The industries EMS twins serve, beside the project the site pairs with this service. */
export default function TwinWhere() {
  const project = projects.find(item => item.id === projectByService['digital-twin']) ?? projects[0]
  return (
    <section className="twin-section" aria-labelledby="twin-where-title">
      <Container>
        <Reveal><h2 id="twin-where-title" className="twin-section-title">Where EMS twins run</h2></Reveal>
        <div className="twin-where">
          <Reveal>
            <ul className="twin-industries">
              {twinIndustries.map(industry => <li key={industry}>{industry}</li>)}
            </ul>
          </Reveal>
          <Reveal delay={.08} className="twin-project">
            <figure>
              <img src={project.image} alt={`${project.name}: ${project.location}`} loading="lazy" decoding="async" width={1600} height={1000} />
              <figcaption>{project.location}</figcaption>
            </figure>
            <h3 className="twin-subheading">{project.name}</h3>
            <p className="twin-body">{project.description}</p>
            <Link to={`/projects/${project.id}`} className="twin-link">Read the project<HiOutlineArrowUpRight aria-hidden="true" /></Link>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
