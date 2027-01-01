import { Reveal } from './fx/Text'

/**
 * Not only pregnancy: every kind of care the clinic gives, as six cards hung on the page's one
 * thread. The thread (ThreadStory) runs along above each row and loops through every card's ring.
 */
const CARE = [
  { id: 'adolescent', title: 'Adolescent health', body: 'Menstrual health, puberty-related concerns and confidential guidance.' },
  { id: 'reproductive', title: 'Reproductive health', body: 'Gynaecological consultations, fertility concerns and preconception care.' },
  { id: 'pregnancy', title: 'Pregnancy care', body: 'Antenatal consultations, ultrasound and support for expectant mothers.' },
  { id: 'postnatal', title: 'Postnatal wellbeing', body: 'Attention to maternal recovery and the transition into motherhood.' },
  { id: 'menopause', title: 'Menopause care', body: 'Guidance for the physical and emotional changes of midlife.' },
  { id: 'ageing', title: 'Healthy ageing', body: 'Ongoing women’s health consultations and support with later-life concerns.' },
]

export function CareRange() {
  return (
    <section data-thread-anchor="services" aria-labelledby="care-title" className="relative bg-ink-950 py-14 md:py-20">
      <div className="mx-auto max-w-[1120px] px-6 md:px-12">
        <header className="mx-auto max-w-[40rem] text-center">
          <p className="kicker">More than pregnancy</p>
          <h2 id="care-title" className="display mt-4 text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.05]">
            Care for <em className="text-brand">every woman.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-[30rem] leading-relaxed text-text/60">
            From a girl’s first questions to the years after menopause, one clinic that knows you.
          </p>
        </header>

        <ul className="mt-20 grid grid-cols-2 gap-x-3 gap-y-16 sm:gap-x-8 sm:gap-y-24 lg:grid-cols-3">
          {CARE.map((c, i) => (
            <Reveal as="li" key={c.id} delay={(i % 3) * 0.08} className="relative">
              {/* the ring the thread passes through */}
              <span aria-hidden className="absolute -top-[5px] left-1/2 z-[2] size-2.5 -translate-x-1/2 rounded-full border-2 border-brand/70 bg-ink-950" />
              <a
                href="/services/"
                className="group block origin-top rounded-[1.2rem] bg-[#fff] p-3 pt-5 sm:rounded-[1.6rem] sm:p-6 sm:pt-8 shadow-[0_24px_60px_-34px_rgba(65,32,169,0.35)] ring-1 ring-brand/8 transition-transform duration-500 hover:-rotate-[1.2deg]"
              >
                <img
                  src={`/img/watercolor/care-${c.id}.webp`}
                  alt=""
                  loading="lazy"
                  className="mx-auto aspect-square w-full sm:aspect-[16/10] object-contain mix-blend-multiply"
                />
                <h3 className="mt-3 font-display text-[0.98rem] leading-snug sm:mt-5 sm:text-[1.2rem] text-brand">{c.title}</h3>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-text/60 sm:mt-2 sm:text-[0.95rem]">{c.body}</p>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
