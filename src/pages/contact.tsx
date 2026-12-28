import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { Contact } from '../components/Contact'
import { Appointment } from '../components/Appointment'
import { BookingForm } from '../components/BookingForm'
import { CLINIC } from '../data/clinic'
import { mount } from './mount'

mount(
  <Layout page="contact">
    <PageHero
      crumb="Contact"
      title={'Contact\n*& visit.*'}
      intro="Call, message us on WhatsApp, book online, or visit the clinic in Thanjavur. We are open Monday to Saturday."
      photo={{ name: 'phone-call', alt: '', position: 'object-[50%_40%]' }}
      chips={[CLINIC.phoneDisplay, 'Mon – Sat', 'Thanjavur']}
    />
    <Contact />
    <BookingForm />
    <Appointment />
  </Layout>,
)
