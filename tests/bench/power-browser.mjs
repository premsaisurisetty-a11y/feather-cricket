/* global document, performance, requestAnimationFrame, console, Event */
import { chromium } from '@playwright/test'
import { argv } from 'node:process'

const mode = argv[2] === 'on' ? 'on' : 'off'
const matchesPerMode = Number(argv[3] ?? 3)
if (!Number.isSafeInteger(matchesPerMode) || matchesPerMode < 1)
  throw Error('Enter a positive match count')
const browser = await chromium.launch({ headless: false, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
  const cdp = await page.context().newCDPSession(page)
  await page.goto('http://127.0.0.1:4175')
  await page.waitForSelector('#name:not(:empty)')
  async function report() {
    await cdp.send('HeapProfiler.collectGarbage')
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    await page.keyboard.press('i')
    await page.waitForTimeout(300)
    const stats = await page.locator('pre').innerText()
    await page.keyboard.press('i')
    return { usedSize, stats }
  }
  await page.click('#quick')
  const hasPower = await page.locator('#powerMode').count()
  if (hasPower) await page.selectOption('#powerMode', mode)
  if (!hasPower && mode === 'on') throw Error('This build has no Feather Power')
  const venue = argv[4]
  const quality = argv[5]
  if (venue) {
    await page.click('#venueOpen')
    await page.click(`[data-venue="${venue}"]`)
    if (quality) await page.selectOption('#venueQuality', quality)
    await page.click('#useVenue')
  }
  await page.selectOption('#side', 'royals')
  await page.selectOption('#rival', 'strikers')
  await page.selectOption('#format', 'Quick Cricket')
  await page.selectOption('#difficulty', 'Hard')
  const matches = []
  for (let i = 0; i < matchesPerMode; i++) {
    await page.click('#toss')
    await page.locator('#bowlFirst:visible,#acceptToss:visible').click()
    const data = await page.evaluate(async () => {
      const get = (id) => document.getElementById(id)
      const root = get('match'),
        go = get('go')
      const start = performance.now()
      const samples = [],
        active = []
      let balls = 0,
        activations = 0
      while (root.dataset.phase !== 'Result' && performance.now() - start < 180000) {
        const phase = root.dataset.phase
        const visible = !get('window').hidden
        const mark = parseFloat(document.querySelector('#window i').style.left)
        if (phase === 'Prepare') {
          balls++
          if (!get('defend').hidden) {
            const select = get('ballType')
            select.value = 'Yorker'
            select.dispatchEvent(new Event('change'))
          }
        }
        if (phase === 'Run-up' && get('featherReason')?.textContent?.startsWith('Ready')) {
          get('feather').click()
          activations++
        }
        if (
          ['Prepare', 'Review', 'Break'].includes(phase) ||
          (visible && mark >= 46 && !go.hidden && !go.disabled)
        )
          go.click()
        const at = performance.now()
        const powered = get('featherHUD')?.dataset.state === 'active'
        await new Promise(requestAnimationFrame)
        if (['Run-up', 'Batting', 'Fielding'].includes(phase)) {
          const elapsed = performance.now() - at
          samples.push(elapsed)
          if (powered) active.push(elapsed)
        }
      }
      if (root.dataset.phase !== 'Result') throw Error('Match timed out')
      const summarize = (values) => {
        const sorted = values.slice().sort((a, b) => a - b)
        return {
          frames: sorted.length,
          ms: sorted.reduce((a, b) => a + b, 0),
          p95: sorted[Math.floor(0.95 * (sorted.length - 1))] ?? 0
        }
      }
      return { balls, activations, flight: summarize(samples), powered: summarize(active) }
    })
    matches.push({ ...data, ...(await report()) })
    if (i + 1 < matchesPerMode) {
      await page.click('#go')
      await page.click('#again')
    }
  }
  await page.click('#leave')
  console.log(JSON.stringify({ mode, matches, exit: await report() }, null, 2))
} finally {
  await browser.close()
}
