import { ArrowRight } from 'lucide-react'
import { Photo } from './fx/Photo'
import { Kicker, Reveal, StaggerText } from './fx/Text'

const PAGES = [
  {
    href: '/about/',
    title: 'About Medwell',
    body: 'Our philosophy, our doctor, and why women in Thanjavur trust us.',
    photo: { name: 'bump-light', alt: 'An expectant mother in soft window light' },
  },
  {
    href: '/services/',
    title: 'Our services',
    body: 'Gynaecology, maternity, fertility, menopause and preventive care.',
    photo: { name: 'hands-navy', alt: 'Hands resting on a pregnant belly' },
  },
  {
    href: '/stories/',
    title: 'Patient stories',
    body: 'Journeys of hope and healing, in the words of the women we care for.',
    photo: { name: 'couple', alt: 'A couple embracing with a positive pregnancy test' },
  },
  {
    href: '/contact/',
    title: 'Contact & visit',
    body: 'Find us in Thanjavur, see clinic hours, call or book online.',
    photo: { name: 'meditate', alt: 'A woman meditating at sunrise' },
  },
]

/** Home page index of the other pages: frosted glass cards over their photographs. */
export function Explore() {
  return (
    <section aria-labelledby="explore-title" data-thread-anchor="explore" className="relative overflow-hidden bg-ink-950 py-28 md:py-40">
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[70vmax] w-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(123_53_238/0.07),transparent_60%)]" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <Kicker>Explore Medwell</Kicker>
        <StaggerText
          as="h2"
          className="display mt-6 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
          text={'Everything you need,\n*one step away.*'}
        />
        <span id="explore-title" className="sr-only">
          Explore Medwell
        </span>

        <ul className="mt-14 grid gap-5 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
          {PAGES.map((pg, i) => (
            <Reveal as="li" key={pg.href} delay={i * 0.08}>
              <a href={pg.href} className="group relative block aspect-[3/4] overflow-hidden rounded-[1.75rem] sm:aspect-[4/5]">
                <Photo
                  name={pg.photo.name}
                  alt={pg.photo.alt}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
                />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950/50 via-transparent to-transparent" />
                <span className="index-num absolute left-5 top-5 text-sm">{String(i + 1).padStart(2, '0')}</span>
                <div className="glass absolute inset-x-3 bottom-3 p-5 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="display text-[1.3rem] leading-[1.05]">{pg.title}</h3>
                    <span aria-hidden className="orb h-10 w-10">
                      <ArrowRight size={16} strokeWidth={1.75} />
                    </span>
                  </div>
                  <p className="mt-2 text-[0.88rem] leading-snug text-text/75">{pg.body}</p>
                </div>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
