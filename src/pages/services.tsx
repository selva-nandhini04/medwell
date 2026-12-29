import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { CutoutPortrait } from '../components/fx/CutoutPortrait'
import { Specialities } from '../components/Specialities'
import { LifeStages } from '../components/LifeStages'
import { Appointment } from '../components/Appointment'
import { Reassurance } from '../components/Reassurance'
import { SERVICES } from '../data/clinic'
import { mount } from './mount'

mount(
  <Layout page="services">
    <PageHero
      crumb="Our services"
      title={'Our\n*services.*'}
      intro="Five areas of practice under one roof, from a first gynaecology visit to pregnancy, fertility, menopause and lifelong preventive care."
      visual={<CutoutPortrait name="consult-doctor" />}
      chips={SERVICES.map((s) => ({ label: s.badge, href: `#${s.id}` }))}
    />
    <Specialities />
    <LifeStages />
    <Reassurance />
    <Appointment />
  </Layout>,
)
