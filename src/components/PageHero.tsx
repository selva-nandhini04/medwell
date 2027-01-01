import { motion, useScroll, useTransform } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { Photo } from './fx/Photo'
import { Reveal, StaggerText } from './fx/Text'

/**
 * Opening of an inner page: a large solid-and-outline title, a short intro on a
 * frosted panel, and a duotone photograph melting into the violet night.
 */
export function PageHero({
  title,
  intro,
  photo,
  visual,
}: {
  /** no longer shown (the breadcrumb was removed); kept so the pages need no change */
  crumb?: string
  title: string
  intro: string
  photo?: { name: string; alt: string; position?: string }
  /** no longer shown (pill tags read as template); kept so the pages need no change */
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
      className={`relative flex min-h-[72svh] items-end overflow-hidden bg-ink-950 pb-12 md:min-h-[78svh] md:pb-16 md:pt-28 ${visual ? 'pt-[42svh]' : 'pt-28'}`}
    >
      <motion.div aria-hidden style={{ y: imgY, opacity: fade }} className="absolute inset-0">
        {visual ??
          (photo && (
          <Photo
            name={photo.name}
            alt=""
            eager
            sizes="100vw"
            className={`h-full w-full object-cover ${photo.position ?? 'object-center'}`}
          />
          ))}
      </motion.div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${visual ? 'from-ink-950 via-transparent to-transparent' : 'from-ink-950 via-ink-950/10 to-transparent'}`}
      />
      {/* behind the title only: a soft light veil on the left, so the words read over the photo */}
      {!visual && (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--veil)/0.92)_0%,rgb(var(--veil)/0.75)_32%,rgb(var(--veil)/0.15)_62%,transparent_80%)]" style={{ ['--veil' as string]: '251 250 248' }} />
      )}
      {!visual && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink-950/85 to-transparent" />
      )}

      <div className="relative mx-auto w-full max-w-[1400px] px-6 md:px-12">
        <StaggerText
          as="h1"
          animateOnMount
          delay={0.1}
          className="display max-w-[16ch] text-[2.3rem] min-[400px]:text-[2.6rem] sm:text-[3.4rem] lg:text-[4.4rem]"
          text={title}
        />
        <Reveal delay={0.35} className="mt-10 grid gap-6 md:mt-14 md:grid-cols-12 md:items-end">
          <p className="glass p-6 text-[1.02rem] font-light leading-relaxed text-text/90 md:col-span-6 md:p-7 md:text-lg">{intro}</p>
        </Reveal>
      </div>
    </section>
  )
}
