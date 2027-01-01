import { Layout } from '../components/Layout'
import { RingHero } from '../components/RingHero'
import { Stories } from '../components/Stories'
import { GoogleReviews } from '../components/GoogleReviews'
import { CurvedGallery } from '../components/CurvedGallery'
import { Appointment } from '../components/Appointment'
import { Faq, SupportCircles } from '../components/Community'
import { usePrefersReducedMotion } from '../lib/hooks'
import { mount } from './mount'

function StoriesPage() {
  const reduced = usePrefersReducedMotion()
  return (
    <Layout page="stories">
      <div data-rail="Patient stories">
        <RingHero
          title={'Patient\n*stories.*'}
          intro="Nothing speaks louder than lived experiences. Here are a few reflections from the women who visit us, and a glimpse of the care behind them."
        />
      </div>
      <div data-rail="Stories">
        <Stories />
      </div>
      <div data-rail="Reviews">
        <GoogleReviews />
      </div>
      <div data-rail="Support">
        <SupportCircles />
      </div>
      <div data-rail="FAQ">
        <Faq />
      </div>
      <div data-rail="Gallery">
        <CurvedGallery reduced={reduced} />
      </div>
      <div data-rail="Book a visit">
        <Appointment />
      </div>
    </Layout>
  )
}

mount(<StoriesPage />)
