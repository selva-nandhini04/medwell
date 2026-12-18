import type Lenis from 'lenis'

/** The page's smooth-scroll instance (null when the user prefers reduced motion). */
let lenis: Lenis | null = null
export const setLenis = (l: Lenis | null) => {
  lenis = l
}

/** Scroll the page to y, through Lenis when it is running so the two never disagree. */
export function scrollToY(y: number, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, force: true })
  else window.scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' })
}
