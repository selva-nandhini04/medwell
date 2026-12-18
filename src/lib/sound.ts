/**
 * Small interface sounds, synthesised with Web Audio (no audio files to download).
 *
 * Browsers only let a page make sound after the visitor has tapped, clicked or pressed a key,
 * so nothing plays until then; the first such gesture anywhere on the page unlocks it.
 * Visitors can mute it; the choice is remembered on this device.
 */

const KEY = 'mw-sound'
let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === 'off'
  } catch {
    return false
  }
})()
const listeners = new Set<(m: boolean) => void>()

function unlock() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const)
    window.addEventListener(ev, unlock, { capture: true, passive: true })
}

function ready() {
  return !muted && ctx && master && ctx.state === 'running' ? { ctx, out: master } : null
}

/** one soft pluck: a sine with a quick attack and an exponential fade */
function pluck(freq: number, at: number, dur: number, gain: number) {
  const a = ready()
  if (!a) return
  const t = a.ctx.currentTime + at
  const osc = a.ctx.createOscillator()
  const g = a.ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(a.out)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** a glassy tick for each week the ring turns; pitch rises gently through the pregnancy */
export function tickSound(progress: number) {
  const f = 880 + progress * 660
  pluck(f, 0, 0.09, 0.07)
  pluck(f * 2, 0, 0.05, 0.02)
}

/** a two-note chime when the ring crosses into a new trimester */
export function chimeSound() {
  pluck(1046.5, 0, 0.5, 0.08) // C6
  pluck(1568, 0.09, 0.6, 0.06) // G6
}

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem(KEY, m ? 'off' : 'on')
  } catch {
    /* private mode: keep it for this visit */
  }
  listeners.forEach((fn) => fn(m))
}
export function onMutedChange(fn: (m: boolean) => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}
