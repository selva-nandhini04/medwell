import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

/** Primary call to action: ivory pill whose purple disc floods the button on hover. */
export function Cta({
  href,
  children,
  external = false,
  className = '',
}: {
  href: string
  children: ReactNode
  external?: boolean
  className?: string
}) {
  return (
    <a
      href={href}
      className={`cta ${className}`}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span>{children}</span>
      <span className="cta__disc" aria-hidden>
        <ArrowUpRight size={18} strokeWidth={1.75} />
      </span>
    </a>
  )
}
