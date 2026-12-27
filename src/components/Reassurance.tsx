import { REASSURANCE, WELCOME_OFFER } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Reveal, StaggerText } from './fx/Text'

/** "You don't need a big problem to come to us." A gentle nudge before the booking section. */
export function Reassurance() {
  return (
    <section aria-label="You don’t need a big problem to come to us" className="relative overflow-hidden bg-ink-950 py-28 md:py-40">
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[70vmax] w-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(123_53_238/0.25),transparent_60%)]" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12">
        <StaggerText
          as="h2"
          className="display max-w-[20ch] text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.2rem]"
          text={REASSURANCE.title}
        />
        <div className="mt-12 grid gap-6 md:mt-16 md:grid-cols-12">
          <Reveal className="md:col-span-6">
            <p className="statement text-[1.4rem] text-text/90 md:text-[1.9rem]">{REASSURANCE.body}</p>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-5 md:col-start-8">
            <ul className="glass grid gap-2.5 p-5 md:p-6">
              {[REASSURANCE.points[0], ...WELCOME_OFFER, REASSURANCE.points[1]].map((pt) => (
                <li key={pt} className="glass-tile flex items-start gap-3 px-4 py-3 text-[0.95rem] leading-snug text-text/90">
                  <span aria-hidden className="mt-[0.1em] text-orchid">
                    ✦
                  </span>
                  {pt}
                </li>
              ))}
              <li className="pt-3">
                <Cta href="/contact/">Book your annual checkup</Cta>
              </li>
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
