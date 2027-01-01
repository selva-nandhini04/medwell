import { CalendarHeart, HeartPulse, Leaf, Sparkles } from 'lucide-react'
import { Kicker, Reveal, StaggerText } from './fx/Text'

const PILLARS = [
  {
    icon: Leaf,
    title: 'Everyday Nutrition',
    body: 'Ensure enough protein (dal, paneer, eggs) to support hormones. Do not skip meals — steady, nourishing food keeps mood and energy stable.',
  },
  {
    icon: Sparkles,
    title: 'Mind & Emotions',
    body: 'Take a few minutes each day for yourself — even simple deep breathing can calm the mind. Talking is healing; asking for help is a sign of strength.',
  },
  {
    icon: HeartPulse,
    title: 'Movement & Physical Activity',
    body: 'Aim for regular, joyful movement like walking, yoga, or dance. Strength exercises help protect bones and muscles, especially after 30.',
  },
  {
    icon: CalendarHeart,
    title: 'Preventive Checkups',
    body: 'Yearly gynaecological checkups help detect issues early. Do not wait for severe pain to see a doctor.',
  },
] as const

/**
 * "Wellness Corner: Small Steps, Big Changes" — everyday preventive guidance from Medwell's guide.
 */
export function WellnessCorner() {
  return (
    <section aria-labelledby="wellness-title" className="relative bg-ink-950 py-14 md:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #fbfaf8 0%, #f5f1fc 50%, #fbfaf8 100%)' }}
      />
      <div className="relative mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="mx-auto max-w-3xl text-center [&_.kicker]:justify-center">
          <Kicker>Wellness corner</Kicker>
          <StaggerText
            as="h2"
            className="display mt-3 text-[2rem] min-[400px]:text-[2.2rem] sm:text-[2.7rem] lg:text-[3.2rem]"
            text={'Small steps, *big changes.*'}
          />
          <span id="wellness-title" className="sr-only">
            Wellness Corner: Small Steps, Big Changes
          </span>
          <p className="mx-auto mt-4 max-w-[36rem] leading-relaxed text-muted">
            Women often put everyone else first. Medwell encourages you to see your health as a daily act of
            self-respect, not a luxury.
          </p>
        </div>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {PILLARS.map((item, i) => {
            const Icon = item.icon
            return (
              <Reveal as="li" key={item.title} delay={i * 0.06} className="flex">
                <article className="glass flex w-full flex-col rounded-[1.5rem] border border-brand/10 p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_54px_-28px_rgba(65,32,169,0.38)]">
                  <span className="grid size-11 place-items-center rounded-2xl bg-plum/80 text-brand">
                    <Icon size={20} strokeWidth={1.8} aria-hidden />
                  </span>
                  <h3 className="display mt-4 text-[1.15rem] font-semibold text-text">{item.title}</h3>
                  <p className="mt-2.5 text-[0.9rem] leading-relaxed text-muted">{item.body}</p>
                </article>
              </Reveal>
            )
          })}
        </ul>

        <p className="mx-auto mt-10 max-w-2xl text-center text-[0.96rem] font-medium text-brand/90">
          Your body speaks to you through small signals. We help you understand them with care, not fear.
        </p>
      </div>
    </section>
  )
}
