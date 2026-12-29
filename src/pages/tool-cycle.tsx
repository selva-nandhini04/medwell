import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { CutoutPortrait } from '../components/fx/CutoutPortrait'
import { CycleTool } from '../components/tools/CycleTool'
import { mount } from './mount'

mount(
  <Layout page="tools">
    <PageHero
      crumb="Tools · The Rhythm Within"
      title={'The rhythm\n*within.*'}
      intro="Understand your cycle and make choices with confidence. Explore the days of your cycle, learn when pregnancy may be more likely, and discover contraception options at your own pace."
      visual={<CutoutPortrait name="tool-cycle" />}
      chips={['Ovulation calendar', 'Birth control', 'Private']}
    />
    <CycleTool />
  </Layout>,
)
