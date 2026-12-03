// Responsive audit: at many viewports, scroll the whole page and report
// (a) page-level horizontal overflow and (b) any visible text box that falls outside the screen.
// usage: node scripts/responsive.mjs <url> [shotDir]
import { chromium } from 'playwright'
const [, , url, shots] = process.argv
const VIEWPORTS = [
  [320, 568], [360, 740], [390, 844], [430, 932], [844, 390], [768, 1024],
  [820, 1180], [1024, 768], [1280, 800], [1440, 900], [1920, 1080],
]
const b = await chromium.launch()
let problems = 0
for (const [w, h] of VIEWPORTS) {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  const total = await p.evaluate(() => document.documentElement.scrollHeight)
  const bad = new Map()
  for (let y = 0; y < total; y += Math.round(h * 0.8)) {
    await p.evaluate((y) => scrollTo(0, y), y)
    await p.waitForTimeout(350)
    const found = await p.evaluate(() => {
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
      return out
    })
    for (const f of found) bad.set(f.replace(/ \[.*/, ''), f)
  }
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const line = `${w}x${h}: page overflow ${overflow}px, text outside screen: ${bad.size}`
  console.log(line)
  for (const v of bad.values()) console.log('   - ' + v)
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
}
console.log(problems ? `${problems} problem(s)` : 'all viewports clean')
await b.close()
