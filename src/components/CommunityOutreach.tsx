import { HeartHandshake, GraduationCap, Presentation, Stethoscope } from 'lucide-react'
import { Kicker, Reveal, StaggerText } from './fx/Text'

const PROGRAMS = [
  {
    icon: Presentation,
    title: 'Health Awareness Talks & Workshops',
    body: 'Regular sessions in simple language on menstrual hygiene, PCOS, cancer screening, and menopause.',
    img: '/img/watercolor/svc-gynae.webp',
    alt: 'Doctor speaking warmly with a patient',
  },
  {
    icon: GraduationCap,
    title: 'School & College Programs',
    body: 'Replacing fear and shame with knowledge and confidence for young girls from an early age.',
    img: '/img/watercolor/care-adolescent.webp',
    alt: 'Smiling adolescent girl ready for school',
  },
  {
    icon: HeartHandshake,
    title: 'Support Circles for Women',
    body: 'Confidential group meetings for women dealing with infertility, pregnancy loss, and other sensitive issues, so they know they are not alone.',
    img: '/img/watercolor/why-5.webp',
    alt: 'Two women sharing a warm conversation together',
  },
  {
    icon: Stethoscope,
    title: 'Screening & Health Camps',
    body: 'Organizing periodic camps to help detect problems early and encourage women to take the first step towards their health.',
    img: '/img/watercolor/svc-maternity.webp',
    alt: 'Doctor consulting attentively during a checkup',
  },
] as const

/**
 * "Health Beyond the Clinic Walls" — community outreach programmes from Medwell's Sanctuary of Care guide.
 */
export function CommunityOutreach() {
  return (
    <section aria-labelledby="outreach-title" className="relative bg-ink-950 py-14 md:py-20">
      <div className="relative mx-auto max-w-[1320px] px-6 md:px-12">
        <div className="mx-auto max-w-3xl text-center [&_.kicker]:justify-center">
          <Kicker>In the community</Kicker>
          <StaggerText
            as="h2"
            className="display mt-3 text-[2rem] min-[400px]:text-[2.2rem] sm:text-[2.7rem] lg:text-[3.2rem]"
            text={'Health beyond the *clinic walls.*'}
          />
          <span id="outreach-title" className="sr-only">
            Health Beyond the Clinic Walls
          </span>
          <p className="mx-auto mt-4 max-w-[38rem] leading-relaxed text-muted">
            Women’s health doesn’t start and end at the clinic door. Medwell is actively involved in creating awareness,
            starting conversations, and building safe spaces for women in the community.
          </p>
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:mt-12">
          {PROGRAMS.map((p, i) => {
            const Icon = p.icon
            return (
              <Reveal as="li" key={p.title} delay={(i % 2) * 0.08} className="flex">
                <article className="group flex w-full flex-col gap-5 overflow-hidden rounded-[1.75rem] border border-line bg-[#ffffff] p-5 shadow-[0_20px_48px_-30px_rgba(33,18,80,0.28)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_28px_64px_-28px_rgba(65,32,169,0.38)] sm:flex-row sm:items-center">
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-[#f8f5fc] sm:w-[11.5rem]">
                    <img
                      src={p.img}
                      alt={p.alt}
                      loading="lazy"
                      className="h-full w-full object-contain object-bottom p-2 mix-blend-multiply transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-plum/80 text-brand">
                      <Icon size={18} aria-hidden />
                    </span>
                    <h3 className="display mt-3 text-[1.2rem] font-semibold leading-snug text-text group-hover:text-brand">
                      {p.title}
                    </h3>
                    <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{p.body}</p>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
