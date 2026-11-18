import { useEffect } from 'react'
import PageBackground from '../../components/common/PageBackground'
import TwinContact from './components/TwinContact'
import TwinExhibits from './components/TwinExhibits'
import TwinPlatform from './components/TwinPlatform'
import TwinStory from './components/TwinStory'
import TwinWhere from './components/TwinWhere'
import { twinMeta } from './DigitalTwin.data'
import './DigitalTwin.css'

/** The Digital Twin service page: a pinned 3D story through the twin's systems, then the platform, its delivery and where it runs. */
export default function DigitalTwin() {
  useEffect(() => {
    const previousTitle = document.title
    const existing = document.querySelector('meta[name="description"]')
    const previousDescription = existing?.getAttribute('content')
    const description = existing ?? document.createElement('meta')
    description.setAttribute('name', 'description')
    description.setAttribute('content', twinMeta.description)
    if (!existing) document.head.append(description)
    const canonical = document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = twinMeta.url
    document.head.append(canonical)
    document.title = twinMeta.title
    return () => {
      document.title = previousTitle
      if (!existing) description.remove()
      else if (previousDescription !== null && previousDescription !== undefined) description.setAttribute('content', previousDescription)
      else description.removeAttribute('content')
      canonical.remove()
    }
  }, [])

  return (
    // The same background as the Home page: the site's navy-to-blue gradient with its glows and streaks.
    <div className="twin-page engineering-page-background">
      <PageBackground />
      <TwinStory />
      <TwinExhibits />
      <TwinPlatform />
      <TwinWhere />
      <TwinContact />
    </div>
  )
}
