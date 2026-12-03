import { chromium } from 'playwright'
const url = process.argv[2]
const b = await chromium.launch()
const out = []
// 1. reduced motion: no errors, fetus rendered immediately
{
  const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } })
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()))
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
  await p.screenshot({ path: process.argv[3] + '/reduced.png' })
  out.push('reduced-motion errors: ' + (errs.join(' | ') || 'none'))
  await ctx.close()
}
// 2. mobile menu + anchors + links
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', e => errs.push(e.message))
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000)
  await p.click('button[aria-controls="mobile-menu"]'); await p.waitForTimeout(900)
  out.push('menu open: ' + await p.isVisible('#mobile-menu'))
  await p.click('#mobile-menu a[href="#services"]'); await p.waitForTimeout(1500)
  out.push('menu closed after nav: ' + !(await p.isVisible('#mobile-menu')))
  const top = await p.evaluate(() => Math.round(document.getElementById('services').getBoundingClientRect().top))
  out.push('services top after nav (px): ' + top)
  const anchors = await p.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.querySelector(h)))
  out.push('broken anchors: ' + (anchors.join(',') || 'none'))
  const ext = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => !h.startsWith(location.origin)))])
  out.push('external/tel links:\n  ' + ext.join('\n  '))
  // service expand
  await p.evaluate(() => document.getElementById('services').scrollIntoView())
  await p.waitForTimeout(800)
  const btn = p.locator('#services button[aria-expanded]').first()
  await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(800)
  out.push('service expanded: ' + await btn.getAttribute('aria-expanded') + ', items: ' + await p.locator('#services ul li').count())
  // story carousel
  const q1 = await p.textContent('#stories blockquote')
  await p.click('button[aria-label="Next story"]'); await p.waitForTimeout(1200)
  out.push('carousel advanced: ' + (q1 !== await p.textContent('#stories blockquote')))
  out.push('mobile errors: ' + (errs.join(' | ') || 'none'))
  await ctx.close()
}
console.log(out.join('\n'))
await b.close()
