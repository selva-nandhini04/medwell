import { motion } from 'motion/react'
import { StaggerText } from './fx/Text'
import { Cta } from './fx/Cta'
import { Photo } from './fx/Photo'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * The home page's opening: the headline on the left and, on the right, an arch-framed
 * photograph that the Living Thread paints with its fibres (see ThreadStory).
 */
export function ThreadHero({ ready }: { ready: boolean }) {
  return (
    <section id="home" aria-label="Introduction" className="relative overflow-hidden bg-ink-950">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: 'radial-gradient(70% 70% at 78% 40%, #f1ebf9 0%, #f7f4fa 45%, #fbfaf8 80%)' }}
      />
      <div className="relative mx-auto grid min-h-svh max-w-[1400px] content-center gap-12 px-6 pb-16 pt-[calc(5.5rem+4vh)] wide:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] wide:items-center wide:gap-16 wide:px-12 wide:pb-[8vh] wide:pt-[6.5rem]">
        <div data-thread="hero-copy" className="max-w-[40rem]">
          <motion.p
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : {}}
            transition={{ duration: 1.2, delay: 0.1 }}
            className="kicker mb-[clamp(0.8rem,3vh,2rem)]"
          >
            Women's Speciality Clinic · Thanjavur
          </motion.p>
          {ready ? (
            <StaggerText
              as="h1"
              animateOnMount
              delay={0.25}
              stagger={0.07}
              className="display t-hero"
              text={'Every beautiful\n*beginning* deserves\nextraordinary *care.*'}
            />
          ) : (
            <h1 className="display t-hero opacity-0">Every beautiful beginning deserves extraordinary care.</h1>
          )}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 1.1, ease: EASE }}
            className="mt-[clamp(1rem,3.4vh,2rem)] max-w-[28rem] text-[clamp(0.92rem,2.1vh,1.05rem)] font-light leading-relaxed text-text/70"
          >
            Compassionate women's healthcare, guided by expertise and dedicated to every stage of your journey.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 1.3, ease: EASE }}
            className="mt-[clamp(1.25rem,4.4vh,3rem)] flex flex-wrap items-center gap-x-6 gap-y-3"
          >
            <Cta href="#appointment">Book an appointment</Cta>
            <a href="/services/" className="link-draw px-2 text-text/90">
              Explore our care
            </a>
          </motion.div>
        </div>

        {/* the arch: the thread's first transformation. Its shadow is its own layer, so it can settle
            in as the thread finishes painting the photograph. */}
        <div className="relative mx-auto w-[min(78vw,22rem)] wide:w-[min(100%,28rem,calc((100svh-12rem)*0.8))]">
          <div
            aria-hidden
            data-thread="hero-arch-shadow"
            className="absolute inset-0 rounded-b-[1.75rem] [border-top-left-radius:50%_40%] [border-top-right-radius:50%_40%] shadow-[0_40px_80px_-40px_rgba(33,18,80,0.35)]"
          />
          <div
            data-thread="hero-arch"
            className="relative aspect-[4/5] w-full overflow-hidden rounded-b-[1.75rem] [border-top-left-radius:50%_40%] [border-top-right-radius:50%_40%] bg-ink-850"
          >
            <Photo
              name="bump-light"
              alt="An expectant mother in soft window light, hands resting on her belly"
              eager
              sizes="(max-width: 768px) 78vw, 28rem"
              className="h-full w-full object-cover object-[30%_50%]"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
