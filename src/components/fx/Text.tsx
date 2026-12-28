import { motion, useReducedMotion } from 'motion/react'
import type { ElementType, ReactNode } from 'react'

const EASE = [0.22, 1, 0.36, 1] as const

// motion components must be created once, not per render
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tagCache = new Map<ElementType, any>()
function motionTag(tag: ElementType): typeof motion.div {
  let c = tagCache.get(tag)
  if (!c) {
    c = motion.create(tag as 'div') as typeof motion.div
    tagCache.set(tag, c)
  }
  return c
}

/**
 * Line-by-line masked reveal: each line rises out of its own mask, with a slight blur.
 * Words wrapped in *asterisks* render as hollow, outlined capitals (the headline's second voice).
 */
export function StaggerText({
  text,
  as: Tag = 'h2',
  className = '',
  delay = 0,
  stagger = 0.09,
  animateOnMount = false,
}: {
  text: string
  as?: ElementType
  className?: string
  delay?: number
  stagger?: number
  animateOnMount?: boolean
}) {
  const reduce = useReducedMotion()
  const MotionTag = motionTag(Tag)
  const lines = text.split('\n')
  const state = animateOnMount ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.45 } }
  return (
    <MotionTag className={className} initial={reduce ? 'show' : 'hidden'} {...state} aria-label={text.replace(/\*/g, '').replace(/\n/g, ' ')}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden className="-mx-[0.12em] -mb-[0.2em] -mt-[0.18em] block overflow-hidden px-[0.12em] pb-[0.2em] pt-[0.18em]">
          <motion.span
            className="block"
            variants={{
              hidden: { y: '105%', rotate: 2.5, filter: 'blur(6px)' },
              show: {
                y: 0,
                rotate: 0,
                filter: 'blur(0px)',
                transition: { duration: 1.15, ease: EASE, delay: delay + li * stagger },
              },
            }}
            style={{ transformOrigin: '0% 100%' }}
          >
            {line.split(/(\*[^*]+\*)/g).map((part, pi) =>
              part.startsWith('*') ? (
                <em key={pi} className="stroke-text">
                  {part.slice(1, -1)}
                </em>
              ) : (
                <span key={pi}>{part}</span>
              ),
            )}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  )
}

/** Generic fade/rise/unblur reveal wrapper. */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 28,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  as?: 'div' | 'li' | 'p' | 'figure' | 'article'
}) {
  const reduce = useReducedMotion()
  const M = motion[as]
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      {children}
    </M>
  )
}

/** Wide-tracked capitals behind a short gradient rule: opens a section. */
export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`kicker ${className}`}>{children}</p>
}
