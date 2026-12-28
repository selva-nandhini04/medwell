import type { CSSProperties } from 'react'

/**
 * Responsive photo from public/img/photos (see scripts/prepare-photos.mjs). The light theme
 * shows every photo in colour; `duo` is accepted for compatibility and ignored.
 */
export function Photo({
  name,
  alt,
  duo = false,
  className = '',
  style,
  eager = false,
  sizes = '(max-width: 768px) 100vw, 60vw',
}: {
  name: string
  alt: string
  duo?: boolean
  className?: string
  style?: CSSProperties
  eager?: boolean
  sizes?: string
}) {
  void duo
  const base = `/img/photos/${name}`
  return (
    <img
      src={`${base}.webp`}
      srcSet={`${base}-sm.webp 1200w, ${base}.webp 2400w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={className}
      style={style}
    />
  )
}

/** URL of a photo; the duotone grade is still used by LiquidReveal's colour-reveal effect. */
export const photoUrl = (name: string, duo = false, small = false) =>
  `/img/photos/${name}${duo ? '-duo' : ''}${small ? '-sm' : ''}.webp`
