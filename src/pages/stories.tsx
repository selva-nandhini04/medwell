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
      <RingHero
        title={'Patient\n*stories.*'}
        intro="Nothing speaks louder than lived experiences. Here are a few reflections from the women who visit us, and a glimpse of the care behind them."
      />
      <Stories />
      <GoogleReviews />
      <SupportCircles />
      <Faq />
      <CurvedGallery reduced={reduced} />
      <Appointment />
    </Layout>
  )
}

mount(<StoriesPage />)
