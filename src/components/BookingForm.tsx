import { MessageCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CLINIC, VISIT_REASONS } from '../data/clinic'
import { Kicker, Reveal } from './fx/Text'

const WA_NUMBER = CLINIC.whatsappHref.replace(/^.*wa\.me\//, '')

/**
 * Appointment request, as on the live Contact page (name, phone, reason, preferred date).
 * There is no server: submitting opens WhatsApp with the request written out, addressed to
 * the clinic, so nothing is stored by the website and the patient sees exactly what is sent.
 */
export function BookingForm() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [reason, setReason] = useState(VISIT_REASONS[0])
  const [date, setDate] = useState('')
  const today = new Date().toISOString().slice(0, 10)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const lines = [
      'Hello Medwell, I would like to book an appointment.',
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Reason for visit: ${reason}`,
      date ? `Preferred date: ${new Date(date + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}` : '',
      '(Sent from the Medwell website)',
    ].filter(Boolean)
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  }

  const field =
    'mt-2 w-full rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-[0.98rem] text-text outline-none transition-colors placeholder:text-text/35 focus:border-glow/70 focus:bg-white/[0.08]'

  return (
    <section aria-labelledby="booking-title" className="relative overflow-hidden bg-ink-950 pb-28 md:pb-40">
      <div aria-hidden className="absolute -right-[10%] top-0 h-[50vmax] w-[50vmax] rounded-full bg-[radial-gradient(circle,rgb(214_92_246/0.2),transparent_65%)] blur-2xl" />
      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-6 md:grid-cols-12 md:px-12">
        <div className="md:col-span-5">
          <Kicker>Appointment booking</Kicker>
          <h2 id="booking-title" className="display mt-6 text-[2rem] sm:text-[2.6rem]">
            Book my <em className="stroke-text">visit today.</em>
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-muted">
            Whether it’s a routine checkup or a specific health concern, we’re here to walk beside you. Send your request on
            WhatsApp and our team will confirm a time with you.
          </p>
          <p className="glass mt-8 max-w-md p-5 text-[0.95rem] leading-relaxed text-text/85">
            <span className="label !text-glow block">Welcome offer</span>
            <span className="mt-2 block">First-time patient? Mention this website for a special discounted wellness checkup.</span>
          </p>
        </div>

        <Reveal className="md:col-span-6 md:col-start-7">
          <form onSubmit={onSubmit} className="glass grid gap-5 p-6 md:p-9">
            <label className="block">
              <span className="label">Name</span>
              <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Your full name" />
            </label>
            <label className="block">
              <span className="label">Phone</span>
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                pattern="[0-9+ \-]{10,15}"
                title="A 10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={field}
                placeholder="10-digit mobile number"
              />
            </label>
            <fieldset>
              <legend className="label">Reason for visit</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {VISIT_REASONS.map((r) => (
                  <label key={r} className={`chip cursor-pointer transition-colors ${reason === r ? '!border-glow/70 !bg-violet/30 !text-text' : 'hover:border-white/25'}`}>
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
                    {r}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className="label">Preferred date</span>
              <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} [color-scheme:dark]`} />
            </label>
            <button type="submit" className="cta mt-2 justify-between">
              <span>Send request on WhatsApp</span>
              <span className="cta__disc" aria-hidden>
                <MessageCircle size={17} strokeWidth={1.75} />
              </span>
            </button>
            <p className="text-xs leading-snug text-text/50">
              Opens WhatsApp with your request filled in. Nothing is stored on this website. For emergencies, please call{' '}
              {CLINIC.phoneDisplay} or go to the nearest hospital.
            </p>
          </form>
        </Reveal>
      </div>
    </section>
  )
}
