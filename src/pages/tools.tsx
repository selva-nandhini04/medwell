import { Layout } from '../components/Layout'
import { PageHero } from '../components/PageHero'
import { Appointment } from '../components/Appointment'
import { mount } from './mount'

const TOOLS = [
  {
    href: '/tools/cycle/',
    kicker: 'Periods & family planning',
    title: 'Ovulation Calculator',
    body: 'See your estimated fertile window on a cycle wheel and calendar, learn the four phases, and compare birth-control options.',
    img: 'tool-card-cycle',
    alt: 'A smiling young woman in a sari',
    cta: 'Explore my cycle',
  },
  {
    href: '/tools/pregnancy/',
    kicker: 'Pregnancy',
    title: 'Due Date Calculator',
    body: 'Find your expected date of delivery (EDD) from your last period, a known due date, an ultrasound or an IVF transfer, and explore the weeks ahead.',
    img: 'tool-card-pregnancy',
    alt: 'An expectant mother in a cream sari and flower garlands',
    cta: 'Calculate my due date',
  },
]

mount(
  <Layout page="tools">
    <PageHero
      crumb="Tools"
      title={'Tools that\n*help.*'}
      intro="Two gentle, private tools from Medwell: understand your cycle, or follow your pregnancy week by week. Your dates never leave your device."
      chips={['Free to use', 'Nothing saved or sent', 'Estimates only']}
    />
    <section className="bg-ink-950 pb-24 md:pb-36">
      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-6 md:grid-cols-2 md:gap-8 md:px-12">
        {TOOLS.map((t) => (
          <a key={t.href} href={t.href} className="group flex flex-col overflow-hidden rounded-[2rem] bg-[#fff] ring-1 ring-brand/8 shadow-[0_24px_60px_-30px_rgba(65,32,169,0.3)] transition duration-500 hover:-translate-y-1.5">
            <div className="relative aspect-[16/10] overflow-hidden bg-[#f3eefb]">
              <img src={`/img/stages-v2/${t.img}.webp`} alt={t.alt} loading="lazy" className="h-full w-full object-cover object-[50%_22%] transition duration-700 group-hover:scale-[1.03]" />
            </div>
            <div className="flex flex-1 flex-col p-7 md:p-9">
              <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{t.kicker}</p>
              <h2 className="mt-2 text-[clamp(1.6rem,2.4vw,2rem)] font-semibold">{t.title}</h2>
              <p className="mt-4 flex-1 leading-relaxed text-text/70">{t.body}</p>
              <span className="mt-6 inline-flex items-center gap-2 font-semibold text-brand">
                {t.cta} <span className="transition group-hover:translate-x-1">→</span>
              </span>
            </div>
          </a>
        ))}
      </div>
      <p className="mx-auto mt-12 max-w-[1240px] px-6 text-sm leading-relaxed text-text/55 md:px-12">
        These tools give estimates for education only. They do not diagnose, confirm a pregnancy or work as contraception. Please discuss your own situation with Dr. Anusuya.
      </p>
    </section>
    <Appointment />
  </Layout>,
)
