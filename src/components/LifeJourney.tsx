import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'

/** A woman's life with Medwell, one stage at a time: a thread loops left to right through the
 *  stage icons along the bottom, the current icon glows, and its picture (black and white, on a
 *  pastel watercolour wash) comes in on the right. Wording follows the clinic's own services. */
const STAGES = [
  {
    id: 'teen',
    label: 'Growing up',
    title: 'First periods, first questions',
    body: 'Puberty and young adulthood, met with patience. Gentle, private answers for girls and for the mothers who bring them.',
    alt: 'A smiling teenage girl',
  },
  {
    id: 'family',
    label: 'Planning',
    title: 'Ready for a family',
    body: 'Pre-conception planning and fertility guidance for couples getting ready, so the journey starts on firm ground.',
    alt: 'A young couple in wedding clothes',
  },
  {
    id: 'pregnancy',
    label: 'Pregnancy',
    title: 'Nine months, cared for',
    body: 'Antenatal care through every trimester, with scans and every step explained, by the same doctor each visit.',
    alt: 'An expectant mother in a silk sari and flower garlands',
  },
  {
    id: 'birth',
    label: 'Birth',
    title: 'The moment you meet',
    body: 'Natural delivery preparation and painless labour support, with a calm team beside you all the way.',
    alt: 'A mother nose to nose with her newborn',
  },
  {
    id: 'newmother',
    label: 'New mother',
    title: 'The first weeks home',
    body: 'Postnatal recovery, breastfeeding guidance and emotional support while you and your baby find your rhythm.',
    alt: 'A mother holding her smiling baby',
  },
  {
    id: 'midlife',
    label: 'Midlife',
    title: 'Menopause and beyond',
    body: 'Personalised menopause care and preventive check-ups that keep you strong for the years ahead.',
    alt: 'A smiling woman in midlife',
  },
] as const

const N = STAGES.length

function Icon({ id }: { id: (typeof STAGES)[number]['id'] }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  switch (id) {
    case 'teen': // a sprout
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 21v-9" />
          <path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6Z" />
          <path d="M12 14c0-3 2.5-5 6-5 0 3-2.5 5-6 5Z" />
        </svg>
      )
    case 'family': // two rings
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <circle cx="9" cy="13" r="5" />
          <circle cx="15" cy="13" r="5" />
          <path d="M10.5 5.5 12 4l1.5 1.5" />
        </svg>
      )
    case 'pregnancy': // a mother's profile and bump
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <circle cx="10" cy="4.5" r="2" />
          <path d="M9 21v-5c-1.5-1-2-3-1-5l1-3h2l1 2c3 .5 4.5 2.5 4 5-.4 2-2 3-4 3v3" />
        </svg>
      )
    case 'birth': // a swaddled baby
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <circle cx="12" cy="7" r="3" />
          <path d="M7 13c0-2 2-3 5-3s5 1 5 3v4c0 2-2 4-5 4s-5-2-5-4Z" />
          <path d="M9 15c2 1 4 1 6 0" />
        </svg>
      )
    case 'newmother': // a heart held in a hand
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 11.5S8 9 8 6.5A2 2 0 0 1 12 6a2 2 0 0 1 4 .5c0 2.5-4 5-4 5Z" />
          <path d="M3 15h3l3 2h4a1.5 1.5 0 0 0 0-3h-2" />
          <path d="M14 15.5l4.5-2a1.6 1.6 0 0 1 1.5 2.8L14 20H6l-3-1.5" />
        </svg>
      )
    case 'midlife': // a lotus
      return (
        <svg viewBox="0 0 24 24" {...p}>
          <path d="M12 19c-3-2-4-5-4-8 2 1 3.5 3 4 5 .5-2 2-4 4-5 0 3-1 6-4 8Z" />
          <path d="M12 16c0-4 0-8 0-11 1.5 2 2 4 2 6" />
          <path d="M8 11c-2-.5-4 0-5 1 1 3 4 5 9 7M16 11c2-.5 4 0 5 1-1 3-4 5-9 7" />
        </svg>
      )
  }
}

/** the thread in the strip's own units: straight runs, and a round loop between every two stages */
const VW = 1200
const VH = 120
const Y = 76
const xs = STAGES.map((_, i) => 60 + (i * (VW - 120)) / (N - 1))
function threadPath() {
  let d = `M 0 ${Y} L ${xs[0]} ${Y}`
  for (let i = 0; i < N - 1; i++) {
    const a = xs[i]
    const b = xs[i + 1]
    const m = (a + b) / 2
    const r = 26
    d += ` C ${a + (m - a) * 0.6} ${Y} ${m + r} ${Y + 4} ${m + r} ${Y - r}`
    d += ` C ${m + r} ${Y - 2.3 * r} ${m - r} ${Y - 2.3 * r} ${m - r} ${Y - r}`
    d += ` C ${m - r} ${Y + 4} ${b - (b - m) * 0.6} ${Y} ${b} ${Y}`
  }
  return d + ` L ${VW} ${Y}`
}
const D = threadPath()

export function LifeJourney() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [i, setI] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setI(Math.min(N - 1, Math.max(0, Math.floor(v * N * 0.999)))))
  // the thread reaches each icon as its stage begins, and runs out to the edge at the end
  const draw = useTransform(scrollYProgress, [0, 1], [xs[0] / VW, 1])
  const s = STAGES[i]

  return (
    <section ref={ref} aria-label="Care for every stage of life" className="relative h-[560svh] bg-ink-950">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div className="mx-auto w-full max-w-[1400px] px-6 md:px-12 flex min-h-0 flex-1 flex-col gap-6 pt-[calc(4.5rem+3svh)] lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-20">
          <div className="lg:col-span-5">
            <p className="kicker">One thread, every stage</p>
            <h2 className="mt-3 text-[clamp(1.9rem,min(4.2vw,6svh),3.4rem)] leading-[1.05] font-semibold">
              Care for every <em className="text-brand not-italic">stage of life.</em>
            </h2>
            <div className="relative mt-[clamp(1rem,4svh,2.5rem)] min-h-[11rem]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="index-num text-xs tracking-[0.2em] text-brand uppercase">
                    Stage {String(i + 1).padStart(2, '0')} of {String(N).padStart(2, '0')}
                  </p>
                  <h3 className="mt-2 text-[clamp(1.4rem,min(2.6vw,4svh),2.1rem)] font-semibold">{s.title}</h3>
                  <p className="mt-3 max-w-[34rem] text-[clamp(0.95rem,2.2svh,1.1rem)] leading-relaxed text-text/75">{s.body}</p>
                  <a href="/services/" className="mt-4 inline-block text-sm font-semibold text-brand hover:underline">
                    How we care for you →
                  </a>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <div className="relative min-h-0 flex-1 lg:col-span-6 lg:col-start-7 lg:h-[min(62svh,40rem)] lg:flex-none">
            <AnimatePresence initial={false}>
              <motion.img
                key={s.id}
                src={`/img/stages-v2/${s.id}.webp`}
                alt={s.alt}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 h-full w-full object-contain object-bottom [mask-image:radial-gradient(closest-side,#000_72%,transparent)]"
              />
            </AnimatePresence>
          </div>
        </div>

        {/* the thread and its stops */}
        <div className="mx-auto w-full max-w-[1400px] px-6 md:px-12 relative shrink-0 pb-[calc(env(safe-area-inset-bottom)+9rem)] md:pb-8">
          <div className="relative">
            <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" className="block h-[clamp(4.5rem,13svh,7.5rem)] w-full" aria-hidden>
              <path d={D} fill="none" stroke="rgba(65,32,169,0.18)" strokeWidth={2} strokeDasharray="6 7" vectorEffect="non-scaling-stroke" />
              <motion.path d={D} fill="none" stroke="#4120a9" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ pathLength: draw }} />
            </svg>
            <ol className="absolute inset-0">
              {STAGES.map((st, k) => {
                const on = k === i
                const past = k < i
                return (
                  <li
                    key={st.id}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                    style={{ left: `${(xs[k] / VW) * 100}%`, top: `${(Y / VH) * 100}%` }}
                  >
                    <span
                      className={`grid size-[clamp(2.25rem,5.5svh,3.25rem)] place-items-center rounded-full border transition-all duration-500 ${
                        on
                          ? 'scale-110 border-brand bg-brand text-[#fff] shadow-[0_0_0_6px_rgba(123,53,238,0.16),0_0_28px_8px_rgba(123,53,238,0.45)]'
                          : past
                            ? 'border-brand bg-[#fff] text-brand'
                            : 'border-brand/25 bg-[#fff] text-brand/40'
                      }`}
                    >
                      <span className="size-[55%]">
                        <Icon id={st.id} />
                      </span>
                    </span>
                    <span
                      className={`absolute top-full mt-2 hidden text-[0.7rem] tracking-[0.16em] whitespace-nowrap uppercase transition-colors sm:block ${
                        on ? 'font-semibold text-brand' : 'text-text/45'
                      }`}
                    >
                      {String(k + 1).padStart(2, '0')} {st.label}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
