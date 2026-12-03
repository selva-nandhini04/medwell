// Visual check: screenshots of the journey at several scroll points + each section.
// usage: node scripts/shoot.mjs <url> <outdir> <vw> <vh> [j]
import { chromium } from 'playwright'
const [,, url, out, vw='1440', vh='900', mode] = process.argv
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: +vw, height: +vh } })
const errs = []
p.on('console', m => { if (m.type()==='error' || m.type()==='warning') errs.push(m.type()+': '+m.text()) })
p.on('pageerror', e => errs.push('pageerror: '+e.message))
await p.goto(url, { waitUntil: 'networkidle' })
await p.waitForTimeout(6000)
const H = await p.evaluate(() => document.getElementById('home').offsetHeight - innerHeight)
const go = async (y) => { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(1700) }
for (const s of [0, 0.2, 0.36, 0.5, 0.62, 0.78]) {
  await go(Math.round(H * s))
  await p.screenshot({ timeout: 90000, path: `${out}/j-${vw}-${String(s).replace('.','')}.png` })
}
if (mode !== 'j') {
  // sticky scroll sections: sample inside them
  for (const [sel, fr] of [['section[aria-label]:nth-of-type(2)', [0.1, 0.4, 0.75]], ['#gallery-title', [0.2, 0.6]]]) {
    const top = await p.evaluate(s => { let el = document.querySelector(s); while (el && el.tagName !== 'SECTION') el = el.parentElement; const r = el.getBoundingClientRect(); return [r.top + scrollY, el.offsetHeight - innerHeight] }, sel)
    for (const f of fr) { await go(Math.round(top[0] + top[1] * f)); await p.screenshot({ timeout: 90000, path: `${out}/b-${vw}-${sel.slice(0,8).replace(/\W/g,'')}-${String(f).replace('.','')}.png` }) }
  }
  for (const id of ['about','services','why','doctors','stories','appointment','contact']) {
    await p.evaluate(id => document.getElementById(id).scrollIntoView(), id)
    await p.waitForTimeout(1600)
    await p.screenshot({ timeout: 90000, path: `${out}/s-${vw}-${id}.png` })
  }
  await go(await p.evaluate(() => document.body.scrollHeight))
  await p.screenshot({ timeout: 90000, path: `${out}/s-${vw}-footer.png` })
}
const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('horizontal overflow px:', overflow)
console.log(errs.join('\n') || 'no console errors')
await b.close()
