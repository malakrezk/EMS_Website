import Container from '../../../components/layout/Container'
import Reveal from '../../../components/ui/Reveal'
import { twinDataPath, twinDelivery, twinProtocols } from '../DigitalTwin.data'

/** How live data reaches the model, then how EMS delivers a twin, as a row the visitor pulls sideways. */
export default function TwinPlatform() {
  return (
    <>
      <section className="twin-section" aria-labelledby="twin-path-title">
        <Container>
          <Reveal><h2 id="twin-path-title" className="twin-section-title">From the plant room to the model</h2></Reveal>
          <ol className="twin-path">
            {twinDataPath.map((step, index) => (
              <li key={step.title}>
                <Reveal delay={index * .07}>
                  <h3 className="twin-step-title">{step.title}</h3>
                  <p className="twin-body">{step.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
          <Reveal><p className="twin-body twin-protocols">{twinProtocols}</p></Reveal>
        </Container>
      </section>

      <section className="twin-section" aria-labelledby="twin-delivery-title">
        <Container>
          <Reveal><h2 id="twin-delivery-title" className="twin-section-title">How EMS delivers a twin</h2></Reveal>
          <ol className="twin-delivery">
            {twinDelivery.map((stage, index) => (
              <li key={stage.title}>
                <Reveal delay={(index % 3) * .08}>
                  <h3 className="twin-subheading">{stage.title}</h3>
                  <p className="twin-body">{stage.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  )
}
