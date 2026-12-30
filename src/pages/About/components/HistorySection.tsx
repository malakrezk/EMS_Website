import Container from '../../../components/layout/Container'
import { history, historyId } from '../About.data'
import HistoryTimeline from './HistoryTimeline'
import SectionHeading from './SectionHeading'

/** EMS's history: the heading tells the company's start in Dubai from its start in Egypt, and the timeline dates each step. */
export default function HistorySection() {
  return (
    <section id={historyId} className="about-section about-band" aria-labelledby="about-history-title">
      <Container>
        <SectionHeading id="about-history-title" label={history.label} titleLines={history.titleLines} intro={history.intro} />
        <HistoryTimeline />
      </Container>
    </section>
  )
}
