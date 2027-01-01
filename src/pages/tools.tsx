import { Layout } from '../components/Layout'
import { Appointment } from '../components/Appointment'
import { StaggerText } from '../components/fx/Text'
import { mount } from './mount'

const TOOLS = [
  {
    href: '/tools/cycle/',
    kicker: 'Periods & family planning',
    title: 'Ovulation Calculator',
    body: 'See your estimated fertile window on a cycle wheel and calendar, learn the four phases, and compare birth-control options.',
    img: '/img/watercolor/tool-cycle.webp',
    alt: 'A smiling young woman in soft pink',
    cta: 'Explore my cycle',
  },
  {
    href: '/tools/pregnancy/',
    kicker: 'Pregnancy',
    title: 'Due Date Calculator',
    body: 'Find your expected date of delivery (EDD) from your last period, a known due date, an ultrasound or an IVF transfer, and explore the weeks ahead.',
    img: '/img/watercolor/tool-pregnancy.webp',
    alt: 'A joyful expectant mother cradling her bump',
    cta: 'Calculate my due date',
  },
]

const CHIPS = ['Free to use', 'Nothing saved or sent', 'Estimates only']

mount(
  <Layout page="tools">
    <section data-rail="Tools" className="relative bg-ink-950 pt-24 pb-12 md:pt-28 md:pb-16">
      <div className="mx-auto w-full max-w-[1120px] px-6 md:px-12">
        <div className="grid gap-8 md:grid-cols-2">
          {TOOLS.map((t) => (
            <a
              key={t.href}
              href={t.href}
              className="group flex flex-col overflow-hidden rounded-[2rem] bg-[#fff] ring-1 ring-brand/8 shadow-[0_24px_60px_-30px_rgba(65,32,169,0.3)] transition duration-500 hover:-translate-y-1.5"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[#f8f5fc]">
                <img
                  src={t.img}
                  alt={t.alt}
                  className="h-full w-full object-contain object-bottom p-2 mix-blend-multiply transition duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 md:p-8">
                <p className="text-xs font-semibold tracking-[0.16em] text-brand uppercase">{t.kicker}</p>
                <h2 className="mt-2 text-[clamp(1.5rem,2.2vw,1.9rem)] font-semibold">{t.title}</h2>
                <p className="mt-3 flex-1 leading-relaxed text-text/70">{t.body}</p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-brand">
                  {t.cta} <span className="transition group-hover:translate-x-1">→</span>
                </span>
              </div>
            </a>
          ))}
        </div>

        <div data-rail="About tools" className="mx-auto mt-12 max-w-[44rem] text-center md:mt-16">
          <p className="kicker justify-center">Tools</p>
          <StaggerText
            as="h1"
            animateOnMount
            delay={0.08}
            className="display mt-3 text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.05]"
            text={'Tools that *help.*'}
          />
          <p className="mx-auto mt-4 max-w-[38rem] text-[1.02rem] leading-relaxed text-text/70">
            Two gentle, private tools from Medwell: understand your cycle, or follow your pregnancy week by week. Your dates never leave your device.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {CHIPS.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
          <p className="mx-auto mt-6 max-w-[40rem] text-sm leading-relaxed text-text/55">
            These tools give estimates for education only. They do not diagnose, confirm a pregnancy or work as contraception. Please discuss your own situation with Dr. Anusuya.
          </p>
        </div>
      </div>
    </section>
    <div data-rail="Book a visit">
      <Appointment />
    </div>
  </Layout>,
)
