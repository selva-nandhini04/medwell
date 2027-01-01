import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { Specialities } from '../components/Specialities'
import { LifeStages } from '../components/LifeStages'
import { WellnessCorner } from '../components/WellnessCorner'
import { Appointment } from '../components/Appointment'
import { Reassurance } from '../components/Reassurance'
import { SERVICES } from '../data/clinic'
import { mount } from './mount'

mount(
  <Layout page="services">
    <div data-rail="Our services">
      <PageHero
        crumb="Our services"
        title={'Our\n*services.*'}
        intro="Five areas of practice under one roof, from a first gynaecology visit to pregnancy, fertility, menopause and lifelong preventive care."
        visual={
          <img
            src="/img/watercolor/services-hero.webp"
            alt="Doctor consulting warmly with a patient"
            className="h-full w-full select-none object-contain object-bottom mix-blend-multiply"
          />
        }
        chips={SERVICES.map((s) => ({ label: s.badge, href: `#${s.id}` }))}
      />
    </div>
    <div data-rail="Specialities">
      <Specialities />
    </div>
    <div data-rail="Life stages">
      <LifeStages />
    </div>
    <div data-rail="Wellness">
      <WellnessCorner />
    </div>
    <div data-rail="Reassurance">
      <Reassurance />
    </div>
    <div data-rail="Book a visit">
      <Appointment />
    </div>
  </Layout>,
)
