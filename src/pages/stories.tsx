import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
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
      <PageHero
        crumb="Patient stories"
        title={'Patient\n*stories.*'}
        intro="Nothing speaks louder than lived experiences. Here are a few reflections from the women who visit us, and a glimpse of the care behind them."
        photo={{ name: 'couple', alt: '', position: 'object-[50%_35%]' }}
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
