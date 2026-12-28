import { REASSURANCE, WELCOME_OFFER } from '../data/clinic'
import { Cta } from './fx/Cta'
import { Reveal, StaggerText } from './fx/Text'
import { SideBackdrop } from './fx/SideBackdrop'

/** "You don't need a big problem to come to us." A gentle nudge before the booking section. */
export function Reassurance() {
  return (
    <section aria-label="You don’t need a big problem to come to us" className="relative overflow-hidden bg-ink-950 py-28 md:py-40">
      <SideBackdrop name="consult" side="right" position="object-[40%_35%]" width="w-[42%]" opacity="opacity-70" />
      <div className="relative mx-auto max-w-[1240px] px-6 md:px-12">
        {/* the words and the card side by side, centred on each other */}
        <div className="grid gap-10 md:grid-cols-12 md:items-center md:gap-8">
          <div className="md:col-span-6">
            <StaggerText
              as="h2"
              className="display max-w-[20ch] text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.2rem]"
              text={REASSURANCE.title}
            />
            <Reveal className="mt-8 md:mt-10">
              <p className="statement text-[1.4rem] text-text/90 md:text-[1.6rem] lg:text-[1.75rem]">{REASSURANCE.body}</p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="md:col-span-6 lg:col-span-5 lg:col-start-8">
            <ul className="glass grid gap-2.5 p-5 md:p-6">
              {[REASSURANCE.points[0], ...WELCOME_OFFER, REASSURANCE.points[1]].map((pt) => (
                <li key={pt} className="glass-tile flex items-start gap-3 px-4 py-3 text-[0.95rem] leading-snug text-text/90">
                  <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className="mt-[0.28em] h-[0.8em] w-[0.8em] shrink-0 text-orchid">
                    <path d="M8 0c.5 4.2 3.3 7.4 8 8-4.7.6-7.5 3.8-8 8-.5-4.2-3.3-7.4-8-8 4.7-.6 7.5-3.8 8-8Z" />
                  </svg>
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
