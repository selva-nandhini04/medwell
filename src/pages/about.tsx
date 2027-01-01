import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { LogoParticles } from '../components/fx/LogoParticles'
import { Journey } from '../components/Journey'
import { Philosophy } from '../components/Philosophy'
import { WhyMedwell } from '../components/WhyMedwell'
import { CommunityOutreach } from '../components/CommunityOutreach'
import { Doctors } from '../components/Doctors'
import { Appointment } from '../components/Appointment'
import { mount } from './mount'

mount(
  <Layout page="about">
    <div data-rail="About">
      <PageHero
        crumb="About"
        title={'Where care\nbecomes *new life.*'}
        intro="Medwell began with one purpose: a place where specialist care for women feels like home. Everything we do leads to one moment: a mother, safe and well cared for, holding her baby for the first time."
        visual={<LogoParticles className="h-full w-full" flyTo="journey" />}
        chips={['Thanjavur', 'Obstetrics & Gynaecology']}
      />
    </div>
    <div data-rail="Our story">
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
    </div>
    <div data-rail="Philosophy">
      <Philosophy />
    </div>
    <div data-rail="Why Medwell">
      <WhyMedwell />
    </div>
    <div data-rail="Community">
      <CommunityOutreach />
    </div>
    <div data-rail="Our doctors">
      <Doctors />
    </div>
    <div data-rail="Book a visit">
      <Appointment />
    </div>
  </Layout>,
)
