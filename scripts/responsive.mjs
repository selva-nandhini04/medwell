// Responsive audit: at many viewports, scroll the whole page and report
// (a) page-level horizontal overflow and (b) any visible text box that falls outside the screen.
// usage: node scripts/responsive.mjs <url> [shotDir]
import { chromium } from 'playwright'
const [, , url, shots] = process.argv
// Devices, plus the CSS viewports that browser zoom produces on common laptop/desktop screens
// (e.g. a 1920×1080 screen at 150% OS scaling shows ~1280×550 CSS px; 200% zoom halves it again).
const VIEWPORTS = [
  [320, 568], [360, 740], [390, 844], [430, 932], [844, 390], [768, 1024],
  [820, 1180], [1024, 768], [1280, 800], [1440, 900], [1920, 1080],
  [1280, 550], [1366, 657], [1536, 730], [1097, 470], [960, 430], [823, 400],
  [2560, 1240], [3840, 1860], [1920, 870],
]
const b = await chromium.launch()
let problems = 0
async function audit([w, h]) {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  const total = await p.evaluate(() => document.documentElement.scrollHeight)
  const bad = new Map()
  for (let y = 0; y < total; y += Math.round(h * 0.45)) {
    await p.evaluate((y) => scrollTo(0, y), y)
    await p.waitForTimeout(450)
    const measure = () => p.evaluate(() => {
      const out = []
      const W = innerWidth
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const n = walker.currentNode
        if (!n.textContent.trim()) continue
        const el = n.parentElement
        if (el.closest('[aria-hidden="true"], .sr-only, figure figcaption, [data-strip]')) continue
        const cs = getComputedStyle(el)
        if (cs.visibility === 'hidden' || +cs.opacity === 0) continue
        const r = document.createRange()
        r.selectNodeContents(n)
        for (const rect of r.getClientRects()) {
          if (rect.width < 1 || rect.bottom < 0 || rect.top > innerHeight) continue
          if (rect.left < -1 || rect.right > W + 1) out.push(`${n.textContent.trim().slice(0, 40)} [${Math.round(rect.left)}..${Math.round(rect.right)}]`)
        }
      }
      // full-screen pinned panels: their copy must sit between the nav and the bottom edge
      const nav = document.querySelector('header')?.getBoundingClientRect()
      const navBottom = nav ? nav.bottom : 0
      for (const panel of document.querySelectorAll('.sticky.h-svh')) {
        const pr = panel.getBoundingClientRect()
        if (pr.top > 1 || pr.bottom < innerHeight - 1) continue // only while pinned
        for (const el of panel.querySelectorAll('h1, h2, p, a, blockquote')) {
          if (el.closest('[aria-hidden="true"], .sr-only, [data-strip]')) continue
          const cs = getComputedStyle(el)
          let hidden = cs.visibility === 'hidden' || cs.display === 'none'
          for (let a = el; a && a !== panel && !hidden; a = a.parentElement) if (+getComputedStyle(a).opacity < 0.5) hidden = true
          if (hidden) continue
          const r = el.getBoundingClientRect()
          if (r.width < 1 || r.height < 1) continue
          const label = (el.textContent || '').trim().slice(0, 40)
          if (r.top < navBottom - 2) out.push(`${label} [under nav: top ${Math.round(r.top)} < ${Math.round(navBottom)}]`)
          if (r.bottom > innerHeight + 1) out.push(`${label} [cut off: bottom ${Math.round(r.bottom)} > ${innerHeight}]`)
        }
      }
      return out
    })
    let found = await measure()
    if (found.length) {
      // re-measure once animations (carousel slides, reveals) have settled; keep only what persists
      await p.waitForTimeout(1200)
      const again = new Set((await measure()).map((f) => f.replace(/ \[.*/, '')))
      found = found.filter((f) => again.has(f.replace(/ \[.*/, '')))
    }
    for (const f of found) bad.set(f.replace(/ \[.*/, ''), f)
  }
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const line = `${w}x${h}: page overflow ${overflow}px, text outside screen: ${bad.size}`
  const report = [line, ...[...bad.values()].map((v) => '   - ' + v)].join(String.fromCharCode(10))
  problems += bad.size + (overflow > 0 ? 1 : 0)
  if (shots) {
    for (const id of ['home', 'services', 'why', 'appointment', 'contact']) {
      await p.evaluate((id) => document.getElementById(id)?.scrollIntoView(), id)
      await p.waitForTimeout(900)
      await p.screenshot({ path: `${shots}/r-${w}x${h}-${id}.png` })
    }
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await p.waitForTimeout(900)
    await p.screenshot({ path: `${shots}/r-${w}x${h}-footer.png` })
  }
  await p.close()
  return report
}
// run in parallel batches; print in viewport order
const reports = []
for (let i = 0; i < VIEWPORTS.length; i += 5) reports.push(...(await Promise.all(VIEWPORTS.slice(i, i + 5).map(audit))))
console.log(reports.join(String.fromCharCode(10)))
console.log(problems ? `${problems} problem(s)` : 'all viewports clean')
await b.close()
