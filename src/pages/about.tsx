import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { LogoParticles } from '../components/fx/LogoParticles'
import { Journey } from '../components/Journey'
import { Philosophy } from '../components/Philosophy'
import { WhyMedwell } from '../components/WhyMedwell'
import { Doctors } from '../components/Doctors'
import { Appointment } from '../components/Appointment'
import { mount } from './mount'

mount(
  <Layout page="about">
    <PageHero
      crumb="About"
      title={'Where care\nbecomes *new life.*'}
      intro="Medwell began in 2021 with one purpose: a place where specialist care for women feels like home. Everything we do leads to one moment: a mother, safe and well cared for, holding her baby for the first time."
      visual={<LogoParticles className="h-full w-full" flyTo="journey" />}
      chips={['Thanjavur', 'Since 2021', 'Obstetrics & Gynaecology']}
    />
    <Journey
      ready
      fetusLeft
      formOnEnter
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
