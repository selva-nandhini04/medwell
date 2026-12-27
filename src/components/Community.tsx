import { MessageCircle, Phone, Plus } from 'lucide-react'
import { CLINIC, FAQ, SUPPORT_CIRCLES } from '../data/clinic'
import { Kicker, Reveal, StaggerText } from './fx/Text'

/** Confidential support circles: topics, a participant's words, and a way to register interest. */
export function SupportCircles() {
  return (
    <section aria-labelledby="circles-title" className="relative overflow-hidden bg-ink-950 py-28 md:py-40">
      <div aria-hidden className="absolute -left-[10%] top-1/4 h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgb(123_53_238/0.3),transparent_65%)] blur-2xl" />
      <div aria-hidden className="absolute -right-[10%] bottom-0 h-[45vmax] w-[45vmax] rounded-full bg-[radial-gradient(circle,rgb(214_92_246/0.22),transparent_65%)] blur-2xl" />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-6 md:grid-cols-12 md:items-center md:px-12">
        <div className="md:col-span-6">
          <Kicker>{SUPPORT_CIRCLES.kicker}</Kicker>
          <StaggerText
            as="h2"
            className="display mt-6 text-[1.9rem] min-[400px]:text-[2.1rem] sm:text-[2.6rem] lg:text-[3.4rem]"
            text={'You are\n*not alone.*'}
          />
          <span id="circles-title" className="sr-only">
            {SUPPORT_CIRCLES.title}
          </span>
          <Reveal>
            <p className="mt-8 max-w-lg text-lg font-light leading-relaxed text-text/85">{SUPPORT_CIRCLES.body}</p>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="md:col-span-5 md:col-start-8">
          <div className="glass p-7 md:p-9">
            <p className="label !text-glow">Circles we host</p>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {SUPPORT_CIRCLES.topics.map((t) => (
                <li key={t} className="chip">
                  {t}
                </li>
              ))}
            </ul>
            <figure className="mt-8 border-t border-white/10 pt-7">
              <blockquote className="statement text-2xl md:text-[1.7rem]">“{SUPPORT_CIRCLES.quote}”</blockquote>
              <figcaption className="label mt-4">{SUPPORT_CIRCLES.quoteBy}</figcaption>
            </figure>
            <a href={CLINIC.whatsappHref} target="_blank" rel="noreferrer" className="cta mt-8">
              <span>Register your interest</span>
              <span className="cta__disc" aria-hidden>
                <MessageCircle size={17} strokeWidth={1.75} />
              </span>
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/** "Patient FAQ": answering common hesitations, as frosted accordions. */
export function Faq() {
  return (
    <section aria-labelledby="faq-title" className="relative bg-ink-950 pb-28 md:pb-40">
      <div className="mx-auto grid max-w-[1400px] gap-12 px-6 lg:grid-cols-12 md:px-12">
        <div className="lg:col-span-4">
          <Kicker>Patient FAQ</Kicker>
          <h2 id="faq-title" className="display mt-6 text-[2rem] sm:text-[2.4rem] lg:text-[clamp(2.4rem,3.6vw,3rem)]">
            Questions, <em className="stroke-text">answered.</em>
          </h2>
          <p className="mt-6 max-w-sm leading-relaxed text-muted">Answering common hesitations with clarity and warmth.</p>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <ul className="grid gap-3">
            {FAQ.map((f, i) => (
              <Reveal as="li" key={f.q} delay={i * 0.05}>
                <details className="glass group/faq p-0 [&_summary::-webkit-details-marker]:hidden" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-[1.05rem] font-semibold md:px-7">
                    {f.q}
                    <span aria-hidden className="orb h-9 w-9 group-open/faq:rotate-45">
                      <Plus size={16} />
                    </span>
                  </summary>
                  <p className="px-6 pb-6 leading-relaxed text-text/80 md:px-7">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-white/10 px-6 py-5">
            <div>
              <p className="font-semibold">Still have questions?</p>
              <p className="text-sm text-muted">No problem is too small. We are here for you.</p>
            </div>
            <a href={CLINIC.phoneHref} className="ghost-btn">
              <Phone size={15} aria-hidden /> Speak with our team
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
