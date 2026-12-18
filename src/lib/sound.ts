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
  // a context that is still resuming from this very tap will play the sound a moment later
  return !muted && ctx && master && ctx.state !== 'closed' ? { ctx, out: master } : null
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

/**
 * A soft, muffled thump, like a kick felt from inside: a low tone that drops in pitch through a
 * gentle low-pass, with a breath of noise for the knock. Pitched high enough to be heard on a
 * phone's small speaker.
 */
function thump(at: number, strength: number) {
  const a = ready()
  if (!a) return
  const c = a.ctx
  const t = c.currentTime + at
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(900, t)
  lp.Q.value = 0.7
  lp.connect(a.out)

  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(230, t)
  osc.frequency.exponentialRampToValueAtTime(85, t + 0.16)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.5 * strength, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26)
  osc.connect(g).connect(lp)
  osc.start(t)
  osc.stop(t + 0.3)

  const len = Math.floor(c.sampleRate * 0.05)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  const noise = c.createBufferSource()
  const ng = c.createGain()
  noise.buffer = buf
  ng.gain.value = 0.16 * strength
  noise.connect(ng).connect(lp)
  noise.start(t)
}

/** a kick's sound, one thump per buzz of the vibration pattern, the first the firmest */
export function kickSound(pattern: number[]) {
  let t = 0
  let k = 0
  pattern.forEach((ms, i) => {
    if (i % 2 === 0) thump(t / 1000, k++ === 0 ? 1 : 0.6)
    t += ms
  })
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
