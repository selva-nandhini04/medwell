import { Photo } from './Photo'

/**
 * A photograph that fades in from one side of a section, behind its words: washed in the
 * site's duotone, it dissolves into the page towards the copy and at the top and bottom, so the
 * section keeps a quiet sense of what it is about without a full-bleed picture. Wide screens
 * only; on phones the section stays clean. The section must be `relative`, with its content
 * positioned above (`relative`).
 */
export function SideBackdrop({
  name,
  side = 'right',
  position = 'object-center',
  width = 'w-[46%]',
  opacity = 'opacity-80',
}: {
  name: string
  side?: 'left' | 'right'
  /** object-position of the photo, e.g. object-[60%_30%] */
  position?: string
  width?: string
  opacity?: string
}) {
  const right = side === 'right'
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-y-0 hidden lg:block ${right ? 'right-0' : 'left-0'} ${width}`}>
      <Photo name={name} alt="" duo sizes="46vw" className={`h-full w-full object-cover ${position} ${opacity}`} />
      <div className={`absolute inset-0 ${right ? 'bg-gradient-to-r' : 'bg-gradient-to-l'} from-ink-950 via-ink-950/60 to-transparent`} />
      <div className="absolute inset-0 bg-gradient-to-b from-ink-950 via-transparent to-ink-950" />
    </div>
  )
}
