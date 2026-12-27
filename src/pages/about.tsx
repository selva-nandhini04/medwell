import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { LogoParticles } from '../components/fx/LogoParticles'
import { Journey } from '../components/Journey'
import { Philosophy } from '../components/Philosophy'
import { WhyMedwell } from '../components/WhyMedwell'
import { Doctors } from '../components/Doctors'
import { Appointment } from '../components/Appointment'
import { PHILOSOPHY } from '../data/clinic'
import { mount } from './mount'

mount(
  <Layout page="about">
    <PageHero
      crumb="About"
      title={'About\n*Medwell.*'}
      intro={PHILOSOPHY.origin}
      visual={<LogoParticles className="h-full w-full" />}
      chips={['Thanjavur', 'Since 2021', 'Obstetrics & Gynaecology']}
    />
    <Journey
      ready
      id="journey"
      label="Our story"
      heading="h2"
      kicker="Our story"
      title={'Where every woman’s\n*story* matters.'}
      intro="From the first heartbeat to the first cry, and every season of a woman’s life after it."
    />
    <Philosophy />
    <WhyMedwell />
    <Doctors />
    <Appointment />
  </Layout>,
)
