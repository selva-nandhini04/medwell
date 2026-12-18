import { motion, useScroll, useTransform } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Photo } from './fx/Photo'
import { Reveal, StaggerText } from './fx/Text'

/**
 * Opening of an inner page: breadcrumb, a large solid-and-outline title, a short intro on a
 * frosted panel, and a duotone photograph melting into the violet night.
 */
export function PageHero({
  crumb,
  title,
  intro,
  photo,
  chips = [],
  visual,
}: {
  crumb: string
  title: string
  intro: string
  photo?: { name: string; alt: string; position?: string }
  chips?: (string | { label: string; href: string })[]
  /** replaces the photograph, e.g. a particle mark */
  visual?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0.2])

  return (
    <section
      ref={ref}
      className={`relative flex min-h-[86svh] items-end overflow-hidden bg-ink-950 pb-16 md:min-h-[92svh] md:pb-24 md:pt-32 ${visual ? 'pt-[50svh]' : 'pt-32'}`}
    >
      <motion.div aria-hidden style={{ y: imgY, opacity: fade }} className="absolute inset-0">
        {visual ??
          (photo && (
          <Photo
            name={photo.name}
            alt=""
            duo
            eager
            sizes="100vw"
            className={`h-full w-full object-cover opacity-55 ${photo.position ?? 'object-center'}`}
          />
          ))}
      </motion.div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${visual ? 'from-ink-950 via-transparent to-transparent' : 'from-ink-950 via-ink-950/55 to-ink-950/70'}`}
      />
      <div aria-hidden className="absolute -left-[15%] bottom-[-20%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgb(123_53_238/0.35),transparent_65%)] blur-2xl" />
      <div aria-hidden className="absolute -right-[10%] top-[5%] h-[45vmax] w-[45vmax] rounded-full bg-[radial-gradient(circle,rgb(214_92_246/0.22),transparent_65%)] blur-2xl" />

      <div className="relative mx-auto w-full max-w-[1400px] px-6 md:px-12">
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-text/60">
            <li>
              <a href="/" className="hover:text-glow">
                Home
              </a>
            </li>
            <li aria-hidden>
              <ChevronRight size={13} />
            </li>
            <li aria-current="page" className="text-glow">
              {crumb}
            </li>
          </ol>
        </nav>
        <StaggerText
          as="h1"
          animateOnMount
          delay={0.1}
          className="display max-w-[16ch] text-[2.6rem] min-[400px]:text-[3rem] sm:text-7xl lg:text-[6.6rem]"
          text={title}
        />
        <Reveal delay={0.35} className="mt-10 grid gap-6 md:mt-14 md:grid-cols-12 md:items-end">
          <p className="glass p-6 text-[1.02rem] font-light leading-relaxed text-text/90 md:col-span-6 md:p-7 md:text-lg">{intro}</p>
          {chips.length > 0 && (
            <ul className="flex flex-wrap gap-2.5 md:col-span-5 md:col-start-8 md:justify-end">
              {chips.map((c) =>
                typeof c === 'string' ? (
                  <li key={c} className="chip backdrop-blur-md">
                    {c}
                  </li>
                ) : (
                  <li key={c.label}>
                    <a href={c.href} className="chip backdrop-blur-md transition-colors hover:border-glow/60 hover:text-text">
                      {c.label}
                    </a>
                  </li>
                ),
              )}
            </ul>
          )}
        </Reveal>
      </div>
    </section>
  )
}
