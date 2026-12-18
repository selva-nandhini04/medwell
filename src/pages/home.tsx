import { useState } from 'react'
import { Layout } from '../components/Layout'
import { Preloader } from '../components/Preloader'
import { Journey } from '../components/Journey'
import { ImageBridge } from '../components/ImageBridge'
import { PregnancyWeeks } from '../components/PregnancyWeeks'
import { Explore } from '../components/Explore'
import { GoogleReviews } from '../components/GoogleReviews'
import { Appointment } from '../components/Appointment'
import { usePrefersReducedMotion } from '../lib/hooks'
import { mount } from './mount'

function Home() {
  const reduced = usePrefersReducedMotion()
  const [ready, setReady] = useState(false)
  return (
    <Layout page="home">
      <Preloader reduced={reduced} onDone={() => setReady(true)} />
      <Journey ready={ready} />
      <ImageBridge />
      <PregnancyWeeks />
      <Explore />
      <GoogleReviews />
      <Appointment />
    </Layout>
  )
}

mount(<Home />)
