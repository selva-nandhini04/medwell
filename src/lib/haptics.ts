/**
 * A tiny "baby kick" haptic for phones.
 *
 * Android (Chrome, Firefox, Samsung Internet): the Vibration API plays a real pattern.
 * iPhone: Safari has no Vibration API. From iOS 18, toggling a native <input type="checkbox"
 * switch> plays a system haptic tick, so a hidden one is toggled instead. That only works
 * inside a user gesture (call kick() from a click handler); later pulses in the pattern may be
 * dropped there, so an iPhone feels at least the first thump.
 * Anywhere else (desktop, older iOS) this does nothing.
 */

// [buzz, pause, buzz, …] in ms: a firm thump, then a smaller nudge, as a kick feels.
// Long enough that a phone's motor spins up fully and the kick is felt in the hand
// (very short pulses under ~50 ms are too faint on many Android phones).
const PATTERNS: number[][] = [
  [120, 90, 60],
  [100, 70, 45, 130, 70],
  [140, 110, 55],
]

let iosLabel: HTMLLabelElement | null = null
function iosTick() {
  if (!iosLabel) {
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('switch', '')
    input.id = 'mw-haptic-switch'
    input.tabIndex = -1
    input.setAttribute('aria-hidden', 'true')
    iosLabel = document.createElement('label')
    iosLabel.htmlFor = input.id
    iosLabel.setAttribute('aria-hidden', 'true')
    iosLabel.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
    iosLabel.append(input)
    document.body.append(iosLabel)
  }
  iosLabel.click()
}

/** Plays a kick on the phone's vibration motor and returns the pattern used, so a sound can follow it. */
export function kick(): number[] {
  const pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)]
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
    return pattern
  }
  // iOS fallback: one tick per buzz in the pattern
  let t = 0
  pattern.forEach((ms, i) => {
    if (i % 2 === 0) {
      if (t === 0) iosTick()
      else window.setTimeout(iosTick, t)
    }
    t += ms
  })
  return pattern
}

/**
 * A light detent tick, like a dial clicking into place: one per week as the ring turns.
 * Android vibrates after the visitor's first tap on the page; on iPhone the tick only
 * comes while a finger is dragging the ring (Safari allows it only inside a gesture).
 */
export function tick(strong = false) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(strong ? [28, 50, 28] : 14)
    return
  }
  iosTick()
}
