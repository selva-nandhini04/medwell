import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { CutoutPortrait } from '../components/fx/CutoutPortrait'
import { PregnancyCalc } from '../components/tools/PregnancyCalc'
import { mount } from './mount'

mount(
  <Layout page="tools">
    <PageHero
      crumb="Tools · The Miracle Within"
      title={'The miracle\n*within.*'}
      intro="Every week, a little more wonder. Find your estimated due date, see how far along you are, and explore the milestones ahead."
      visual={<CutoutPortrait name="tool-pregnancy" />}
      chips={['Due date', 'Week by week', 'Private']}
    />
    <PregnancyCalc />
  </Layout>,
)
