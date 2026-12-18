import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { PointerEvent } from 'react'
import { DOCTOR } from '../data/clinic'
import { Kicker, Reveal, StaggerText } from './fx/Text'

/** Gentle pointer-driven depth on the photograph (cf. React Bits "Depth Image" / "Depth Card"). */
function DepthPhoto() {
  const reduce = useReducedMotion()
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 120, damping: 20 })
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), { stiffness: 120, damping: 20 })
  const ix = useSpring(useTransform(mx, [-0.5, 0.5], [12, -12]), { stiffness: 120, damping: 20 })
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  return (
    <div style={{ perspective: 1200 }} onPointerMove={onMove} onPointerLeave={() => (mx.set(0), my.set(0))}>
      <motion.figure
        style={{ rotateX: rx, rotateY: ry }}
        className="relative overflow-hidden rounded-[2rem] bg-ink-900"
      >
        <div className="relative aspect-[4/5] overflow-hidden sm:aspect-[16/12]">
          <motion.picture style={{ x: ix, scale: 1.06 }} className="absolute inset-0 block">
            <source srcSet="/img/clinic-photo-sm.webp" type="image/webp" media="(max-width: 900px)" />
            <img
              src="/img/clinic-photo.jpg"
              alt="The Medwell care team standing together at the clinic in Thanjavur"
              loading="lazy"
              decoding="async"
              width={1800}
              height={1027}
              className="h-full w-full object-cover object-[50%_30%]"
            />
          </motion.picture>
          {/* tone the warm photo into the brand's night palette without hiding the people */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
          <div aria-hidden className="absolute inset-0 bg-plum/20 mix-blend-multiply" />
        </div>
        <figcaption className="flex items-center justify-between gap-4 px-5 py-4 text-sm text-muted">
          <span>The Medwell team, Thanjavur</span>
          <span className="chip">Since 2021</span>
        </figcaption>
      </motion.figure>
    </div>
  )
}

export function Doctors() {
  return (
    <section id="doctors" aria-labelledby="doctors-title" className="relative bg-ink-950 py-28 md:py-44">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        <Kicker>Meet our doctor</Kicker>
        <div className="mt-10 grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="label mt-2">A letter from our founder</p>
            <StaggerText
              as="h2"
              className="display mt-6 text-[2.1rem] min-[400px]:text-[2.4rem] sm:text-6xl lg:text-[3.6rem]"
              text={`${DOCTOR.letterTitle[0]}\n*${DOCTOR.letterTitle[1].split(' ').join(' *')}*`}
            />
            <div className="mt-10 space-y-5 text-[1.05rem] font-light leading-relaxed text-text/85">
              {DOCTOR.letter.map((p) => (
                <Reveal key={p}>
                  <p>{p}</p>
                </Reveal>
              ))}
            </div>

            <Reveal className="mt-12 flex items-center gap-5 border-t border-white/10 pt-8">
              {/* PLACEHOLDER: replace with a verified portrait of Dr. Anusuya V. (DOCTOR.portrait in src/data/clinic.ts) */}
              {DOCTOR.portrait ? (
                <img src={DOCTOR.portrait} alt={DOCTOR.name} className="h-20 w-20 rounded-full object-cover" />
              ) : (
                <div
                  data-placeholder="doctor-portrait"
                  title="Portrait placeholder — awaiting a verified photograph"
                  className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-dashed border-lavender/40 bg-plum/40 text-center text-[0.6rem] uppercase leading-tight tracking-[0.12em] text-lavender/80"
                >
                  Photo
                  <br />
                  pending
                </div>
              )}
              <div>
                <h3 id="doctors-title" className="display text-2xl">
                  {DOCTOR.name}
                </h3>
                <p className="mt-1 text-sm text-lavender">{DOCTOR.qualifications}</p>
                <p className="mt-1 text-sm text-muted">{DOCTOR.role}</p>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-7 lg:pl-6">
            <Reveal>
              <DepthPhoto />
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-8 max-w-xl leading-relaxed text-muted">
                {DOCTOR.origin} {DOCTOR.legacy} A dedicated team of experts walking beside you.
              </p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}
