import { useEffect, useState } from 'react'
import { Layout } from '../components/Layout'
import { ThreadHero } from '../components/ThreadHero'
import { ThreadStory } from '../components/ThreadStory'
import { ImageBridge } from '../components/ImageBridge'
import { PregnancyWeeks } from '../components/PregnancyWeeks'
import { Explore } from '../components/Explore'
import { GoogleReviews } from '../components/GoogleReviews'
import { Appointment } from '../components/Appointment'
import { LifeJourney } from '../components/LifeJourney'
import { SectionRail } from '../components/SectionRail'
import { usePrefersReducedMotion } from '../lib/hooks'
import { mount } from './mount'

function Home() {
  const reduced = usePrefersReducedMotion()
  // the page's type is in, so the words are set in their final lines
  const [ready, setReady] = useState(false)
  // the thread has formed the logo and handed it to the bar: the words come in
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    let done = false
    const go = () => {
      if (done) return
      done = true
      setReady(true)
    }
    document.fonts?.ready.then(go, go)
    const t = window.setTimeout(go, 1600)
    // whatever happens to the opening, the words are never kept from the reader
    const failsafe = window.setTimeout(() => setRevealed(true), 9000)
    return () => {
      window.clearTimeout(t)
      window.clearTimeout(failsafe)
    }
  }, [])
  return (
    <Layout page="home">
      <div data-rail="Welcome">
        <ThreadHero revealed={revealed || reduced} />
      </div>
      <div data-rail="Our promise">
        <ImageBridge />
      </div>
      <div data-rail="Week by week">
        <PregnancyWeeks />
      </div>
      <div data-rail="Every stage">
        <LifeJourney />
      </div>
      <div data-rail="Explore">
        <Explore />
      </div>
      <div data-rail="Reviews">
        <GoogleReviews />
      </div>
      <div data-rail="Book a visit">
        <Appointment />
      </div>
      <SectionRail />
      {/* the Living Thread, drawn through all of the above and into the footer */}
      <ThreadStory ready={ready} onReveal={() => setRevealed(true)} />
    </Layout>
  )
}

mount(<Home />)
