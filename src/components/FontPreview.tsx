import { useEffect, useState } from 'react'

/* A floating picker that lets visitors change the heading font. Poppins (bundled) is the
   default; the choice is kept in localStorage. */
type Font = { name: string; note: string; family?: string; google?: string }
const FONTS: Font[] = [
  { name: 'Poppins', note: 'default', family: "'Poppins'" },
  { name: 'Plus Jakarta Sans', note: 'reference site', family: "'Plus Jakarta Sans Variable'" },
  { name: 'Varela Round', note: 'closest to “Medwell” in the logo', google: 'Varela+Round' },
  { name: 'Roboto Condensed', note: 'like the logo tagline', google: 'Roboto+Condensed:ital,wght@0,300..800;1,300..800' },
  { name: 'Helvetica', note: 'system (Arial on Windows)', family: "'Helvetica Neue', Helvetica, Arial" },
  { name: 'Gilda Display', note: 'soft high-contrast serif', google: 'Gilda+Display' },
  { name: 'Marcellus', note: 'carved, calm', google: 'Marcellus' },
  { name: 'Lustria', note: 'warm book serif', google: 'Lustria' },
  { name: 'Rosarivo', note: 'gentle, with italic', google: 'Rosarivo:ital@0;1' },
  { name: 'Petrona', note: 'modern serif, with italic', google: 'Petrona:ital,wght@0,300..800;1,300..800' },
  { name: 'Young Serif', note: 'round, friendly', google: 'Young+Serif' },
  { name: 'Italiana', note: 'thin, elegant', google: 'Italiana' },
  { name: 'Belleza', note: 'light humanist sans', google: 'Belleza' },
  { name: 'Tenor Sans', note: 'open, quiet sans', google: 'Tenor+Sans' },
  { name: 'Sorts Mill Goudy', note: 'classic, with italic', google: 'Sorts+Mill+Goudy:ital@0;1' },
  { name: 'Bricolage Grotesque', note: 'bold, characterful sans', google: 'Bricolage+Grotesque:wght@400..800' },
  { name: 'Red Hat Display', note: 'bold, friendly sans', google: 'Red+Hat+Display:ital,wght@0,400..900;1,400..900' },
  { name: 'Literata', note: 'bold, warm serif', google: 'Literata:ital,opsz,wght@0,7..72,400..800;1,7..72,400..800' },
]
const PANEL = { background: '#ffffff', border: '1px solid #e4e0ee', color: '#1f1a2e' }
const KEY = 'medwell-font'

const family = (f: Font) => f.family ?? `'${f.name}'`

function load(f: Font) {
  if (f.google && !document.getElementById(`fp-${f.name}`)) {
    const l = document.createElement('link')
    l.id = `fp-${f.name}`
    l.rel = 'stylesheet'
    l.href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`
    document.head.appendChild(l)
  }
}

function apply(name: string, bold: boolean) {
  const f = FONTS.find((x) => x.name === name) ?? FONTS[0]
  load(f)
  const root = document.documentElement.style
  if (f === FONTS[0]) {
    root.removeProperty('--font-preview')
    root.removeProperty('--display-adjust')
  } else {
    root.setProperty('--font-preview', family(f))
    root.setProperty('--display-adjust', 'none')
  }
  if (bold) root.setProperty('--display-weight', '700')
  else root.removeProperty('--display-weight')
}

export default function FontPreview() {
  const [open, setOpen] = useState(false)
  const [cur, setCur] = useState(() => localStorage.getItem(KEY) ?? FONTS[0].name)
  const [bold, setBold] = useState(() => localStorage.getItem(`${KEY}-bold`) === '1')
  useEffect(() => {
    apply(cur, bold)
    localStorage.setItem(KEY, cur)
    localStorage.setItem(`${KEY}-bold`, bold ? '1' : '0')
  }, [cur, bold])
  useEffect(() => {
    if (open) FONTS.forEach(load)
  }, [open])
  const i = Math.max(0, FONTS.findIndex((f) => f.name === cur))
  const step = (d: number) => setCur(FONTS[(i + d + FONTS.length) % FONTS.length].name)
  const btn = 'rounded-full px-3 py-1.5'

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] left-3 z-[9999] font-sans text-[13px] md:bottom-4 md:left-4" style={{ color: '#1f1a2e' }}>
      {open && (
        <div
          data-lenis-prevent
          className="mb-2 max-h-[70vh] w-72 overflow-auto overscroll-contain rounded-2xl p-2 shadow-xl"
          style={PANEL}
        >
          {FONTS.map((f) => (
            <button
              key={f.name}
              type="button"
              onClick={() => setCur(f.name)}
              onMouseEnter={() => apply(f.name, bold)}
              onMouseLeave={() => apply(cur, bold)}
              className="block w-full rounded-xl px-3 py-2 text-left"
              style={{ background: f.name === cur ? '#efeafc' : 'transparent', color: '#1f1a2e' }}
            >
              <span className="block text-[18px] leading-tight" style={{ fontFamily: family(f), fontWeight: bold ? 700 : 500 }}>
                {f.name}
              </span>
              <span className="text-[11px]" style={{ color: '#7a7390' }}>{f.note}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-1 rounded-full p-1 shadow-lg" style={PANEL}>
        <button type="button" onClick={() => step(-1)} className="h-8 w-8 rounded-full" aria-label="Previous font">‹</button>
        <button type="button" onClick={() => setOpen((o) => !o)} className={btn}>
          Aa · {cur}
        </button>
        <button type="button" onClick={() => step(1)} className="h-8 w-8 rounded-full" aria-label="Next font">›</button>
        <button
          type="button"
          data-fp-bold
          onClick={() => setBold((b) => !b)}
          aria-pressed={bold}
          className={btn}
          style={{ fontWeight: 700, background: bold ? '#4120a9' : '#f3f0fa', color: bold ? '#fff' : '#4120a9' }}
        >
          Bold
        </button>
      </div>
    </div>
  )
}
